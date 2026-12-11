// v826 : connecteur MCP du Cockpit (note maquettes-design/mcp-cockpit-note.md ; choix de Gabriel A3 · B2 · C1).
// Protocole MCP « Streamable HTTP » sans état : chaque POST porte une requête JSON-RPC (initialize, tools/list, tools/call, ping),
// la réponse est du JSON (pas de flux SSE). Lecture seule : aucun outil n'écrit dans les données du Cockpit (C1).
// Qui demande, deux portes :
//  - v827 : connexion Google (OAuth 2.1 + PKCE, enregistrement dynamique des clients) pour claude.ai, Claude Desktop et Claude Code :
//    /authorize renvoie vers le site (?mcpAuth=…), la personne connectée accepte, le site envoie son jeton Firebase à /consent
//    (vérifié par firebase-admin), le serveur rend un code à Claude, échangé à /token contre un jeton d'accès (1 h) et un jeton de
//    renouvellement (30 j). Clients, demandes, codes et jetons : collection mcpAuth (empreintes SHA-256, refusée aux règles).
//  - v826 : jeton personnel créé par le propriétaire (empreinte dans planning/mcpTokens.byHash).
// Droits et outils : functions/shared/mcpCockpit.mjs (copie de src/mcpCockpit.js, testé).
"use strict";
const crypto = require("crypto");

const DOCS = ["current", "initial", "overrides", "pjMetaSync", "pjMetaOverrides", "delays", "comments", "profiles", "access"];
const CACHE_MS = 60 * 1000, RATE_MAX = 60, RATE_MS = 60 * 60 * 1000;
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MIN = 60 * 1000, REQ_TTL = 10 * MIN, CODE_TTL = 5 * MIN, ACCESS_TTL = 60 * MIN, REFRESH_TTL = 30 * 24 * 60 * MIN;
const SITE_ORIGINS = ["https://cockpit-bu-orc.github.io", "http://localhost:3000"];

const sha = t => crypto.createHash("sha256").update(String(t || ""), "utf8").digest("hex");
const hashToken = sha;
const rnd = (n = 32) => crypto.randomBytes(n).toString("base64url");
const pkceOk = (verifier, challenge) => !!verifier && !!challenge && crypto.createHash("sha256").update(String(verifier), "ascii").digest("base64url") === challenge;
const bearerOf = req => { const h = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || ""); const m = h.match(/^Bearer\s+(\S+)$/i); return m ? m[1] : ""; };
const rpcOk = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } });
// une adresse de retour admise : https, ou http sur la machine même (Claude Code)
const redirectOk = u => { try { const x = new URL(u); return x.protocol === "https:" || (x.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(x.hostname)); } catch (e) { return false; } };
const bodyOf = req => { const b = req.body; if (b && typeof b === "object" && !Buffer.isBuffer(b)) return b; const s = Buffer.isBuffer(b) ? b.toString("utf8") : String(b || "");
  try { return JSON.parse(s); } catch (e) { return Object.fromEntries(new URLSearchParams(s)); } };
const withQuery = (u, q) => u + (u.includes("?") ? "&" : "?") + new URLSearchParams(Object.entries(q).filter(([, v]) => v != null && v !== "")).toString();

// makeMcp({ db, logger, pfx, fn, appUrl, today, loadShared, verifyIdToken }) → gestionnaire (req, res) d'une fonction onRequest
function makeMcp({ db, logger, pfx = "", fn = "mcpCockpit", appUrl = "", today, loadShared, verifyIdToken }) {
  const P = () => db.collection("planning"), A = k => db.collection("mcpAuth").doc(pfx + k);
  const getA = async k => { const s = await A(k).get(); return s.exists ? s.data() : null; };
  const putA = (k, v) => A(k).set({ ...v, expireAt: new Date(v.exp || Date.now() + REFRESH_TTL) }); // expireAt : politique TTL possible (console)
  const delA = k => A(k).delete().catch(() => {});
  let cache = null; const hits = new Map();
  const load = async () => {
    if (cache && Date.now() - cache.at < CACHE_MS) return cache.v;
    const snaps = await Promise.all(DOCS.map(id => P().doc(pfx + id).get())), d = {};
    DOCS.forEach((id, i) => { d[id] = snaps[i].exists ? snaps[i].data() : {}; });
    const B = await loadShared("pjMetaBase");
    const v = { d, data: { rows: d.current.rows || [], initial: d.initial.rows || [], base: B.PJ_META || {}, sync: d.pjMetaSync.meta || {}, over: d.pjMetaOverrides.meta || {},
      etat: d.overrides.etatChoice || {}, etatEdits: d.overrides.etatEdits || {}, customEtats: d.overrides.customEtats || [], delays: d.delays.byPj || {}, comments: d.comments.byPj || {}, appUrl } };
    cache = { at: Date.now(), v }; return v;
  };
  const tooMany = email => { const now = Date.now(), L = (hits.get(email) || []).filter(t => now - t < RATE_MS); L.push(now); hits.set(email, L); return L.length > RATE_MAX; };

  // adresse publique de ce serveur, telle que le client l'a appelée (cloudfunctions.net/<fonction> ou run.app à la racine)
  const baseOf = req => { const host = String((req.get && req.get("host")) || (req.headers && req.headers.host) || ""); return "https://" + host + (/cloudfunctions\.net$/.test(host) ? "/" + fn : ""); };
  const pathOf = req => { const p = String(req.path || String(req.url || "/").split("?")[0]).replace(new RegExp("^/" + fn + "(?=/|$)"), ""); return p.replace(/\/+$/, "") || "/"; };

  async function who(req) {
    const tok = bearerOf(req); if (!tok) return null;
    const h = sha(tok);
    const t = await getA("tok_" + h);
    if (t && t.email && t.exp > Date.now()) return { email: String(t.email).toLowerCase(), hash: h.slice(0, 8) };
    const ref = P().doc(pfx + "mcpTokens"), s = await ref.get(), p = s.exists ? ((s.data().byHash || {})[h]) : null;
    if (!p || p.revoked || !p.email) return null;
    ref.set({ byHash: { [h]: { last: new Date().toISOString() } } }, { merge: true }).catch(() => {}); // dernier usage (non bloquant)
    return { email: String(p.email).toLowerCase(), hash: h.slice(0, 8) };
  }

  async function handle(msg, ctx) {
    const { id, method, params } = msg || {};
    if (!msg || msg.jsonrpc !== "2.0" || typeof method !== "string") return rpcErr(id, -32600, "Requête JSON-RPC invalide");
    if (id === undefined || id === null) return null; // notification (notifications/initialized…) : pas de réponse
    if (method === "ping") return rpcOk(id, {});
    if (method === "initialize") {
      const want = params && params.protocolVersion;
      return rpcOk(id, { protocolVersion: PROTOCOLS.includes(want) ? want : PROTOCOLS[1], capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "cockpit-bu-orc" + (pfx ? "-beta" : ""), title: "Cockpit BU ORC" + (pfx ? " (bêta)" : ""), version: "1.1.0" },
        instructions: "Cockpit BU ORC d'ENOGIA : planning des machines ORC (PJ), états, dates d'arrivée, de tests et de départ, retards. Lecture seule ; les réponses ne montrent que ce que la personne voit dans le Cockpit. Répondez en français." });
    }
    const M = await loadShared("mcpCockpit"), { d, data } = await load(), user = M.mcpUser({ email: ctx.email, profiles: d.profiles, access: d.access });
    if (method === "tools/list") return rpcOk(id, { tools: M.toolsFor(user).map(t => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: { readOnlyHint: true } })) });
    if (method === "tools/call") {
      const name = params && params.name;
      if (tooMany(ctx.email)) return rpcOk(id, { content: [{ type: "text", text: "Trop de demandes en une heure : réessayez plus tard." }], isError: true });
      const r = M.callTool(name, (params && params.arguments) || {}, data, user, today());
      logger.info("MCP outil", { pfx, outil: name, jeton: ctx.hash, erreur: r.isError }); // ni adresse ni contenu dans le journal
      return rpcOk(id, { content: [{ type: "text", text: r.text }], isError: r.isError });
    }
    return rpcErr(id, -32601, "Méthode inconnue : " + method);
  }

  // ── OAuth ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const asMeta = base => ({ issuer: base, authorization_endpoint: base + "/authorize", token_endpoint: base + "/token", registration_endpoint: base + "/register",
    response_types_supported: ["code"], response_modes_supported: ["query"], grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], scopes_supported: ["cockpit"] });
  const prMeta = base => ({ resource: base, authorization_servers: [base], bearer_methods_supported: ["header"], scopes_supported: ["cockpit"], resource_name: "Cockpit BU ORC" + (pfx ? " (bêta)" : "") });

  async function register(req, res) {
    const b = bodyOf(req), uris = Array.isArray(b.redirect_uris) ? b.redirect_uris.map(String) : [];
    if (!uris.length || uris.length > 5 || !uris.every(redirectOk)) { res.status(400).json({ error: "invalid_redirect_uri", error_description: "Adresses de retour https (ou localhost) attendues" }); return; }
    const client_id = rnd(18), name = String(b.client_name || "Claude").slice(0, 80);
    await putA("client_" + client_id, { redirect_uris: uris, name, at: Date.now(), exp: Date.now() + 365 * 24 * 60 * MIN });
    res.status(201).json({ client_id, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: name, redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" });
  }

  async function authorize(req, res) {
    const q = req.query || {}, c = q.client_id ? await getA("client_" + String(q.client_id)) : null;
    if (!c || !c.redirect_uris.includes(String(q.redirect_uri || ""))) { res.status(400).type("text/plain; charset=utf-8").send("Demande de connexion invalide (client ou adresse de retour inconnus)."); return; }
    const back = e => res.redirect(302, withQuery(String(q.redirect_uri), { error: e, state: q.state }));
    if (q.response_type !== "code") return back("unsupported_response_type");
    if (!q.code_challenge || q.code_challenge_method !== "S256") return back("invalid_request");
    const id = rnd(18);
    await putA("req_" + id, { client_id: String(q.client_id), redirect_uri: String(q.redirect_uri), challenge: String(q.code_challenge), state: q.state ? String(q.state) : "", name: c.name, exp: Date.now() + REQ_TTL });
    res.redirect(302, withQuery(appUrl + "/", { mcpAuth: id }));
  }

  // appelé par le site (connecté) : peek = qui demande ; sinon accepter ou refuser avec le jeton Firebase de la personne
  async function consent(req, res) {
    const b = bodyOf(req), id = String(b.id || ""), r = id ? await getA("req_" + id) : null;
    if (!r || r.exp < Date.now()) { res.status(400).json({ error: "La demande a expiré : relancez la connexion depuis Claude." }); return; }
    let host = ""; try { host = new URL(r.redirect_uri).host; } catch (e) { host = ""; }
    if (b.peek) { res.json({ client: r.name || "Claude", host }); return; }
    let tok = null; try { tok = await verifyIdToken(String(b.idToken || "")); } catch (e) { tok = null; }
    const email = tok && tok.email ? String(tok.email).toLowerCase() : "";
    if (!email || tok.email_verified === false || !/@enogia\.com$/.test(email)) { res.status(401).json({ error: "Connexion au Cockpit non reconnue : reconnectez-vous avec votre compte ENOGIA." }); return; }
    await delA("req_" + id);
    if (b.deny) { res.json({ redirect: withQuery(r.redirect_uri, { error: "access_denied", state: r.state }) }); return; }
    const M = await loadShared("mcpCockpit"), { d } = await load(), user = M.mcpUser({ email, profiles: d.profiles, access: d.access });
    if (!user.known || user.removed) { res.status(403).json({ error: "Votre compte n'a pas accès au Cockpit." }); return; }
    const code = rnd();
    await putA("code_" + sha(code), { email, client_id: r.client_id, redirect_uri: r.redirect_uri, challenge: r.challenge, exp: Date.now() + CODE_TTL });
    logger.info("MCP connexion acceptée", { pfx, client: r.name });
    res.json({ redirect: withQuery(r.redirect_uri, { code, state: r.state }) });
  }

  async function token(req, res) {
    res.set("Cache-Control", "no-store");
    const b = bodyOf(req), bad = (e, why) => res.status(400).json({ error: e, error_description: why });
    let g = null;
    if (b.grant_type === "authorization_code") {
      const k = "code_" + sha(b.code); g = b.code ? await getA(k) : null; if (g) await delA(k); // un code ne sert qu'une fois
      if (!g || g.exp < Date.now()) return bad("invalid_grant", "Code inconnu ou expiré");
      if (g.client_id !== String(b.client_id || "") || g.redirect_uri !== String(b.redirect_uri || "")) return bad("invalid_grant", "Client ou adresse de retour différents");
      if (!pkceOk(b.code_verifier, g.challenge)) return bad("invalid_grant", "Vérification PKCE refusée");
    } else if (b.grant_type === "refresh_token") {
      const k = "ref_" + sha(b.refresh_token); g = b.refresh_token ? await getA(k) : null; if (g) await delA(k); // renouvellement tournant
      if (!g || g.exp < Date.now()) return bad("invalid_grant", "Jeton de renouvellement inconnu ou expiré");
      if (b.client_id && g.client_id !== String(b.client_id)) return bad("invalid_grant", "Client différent");
    } else return bad("unsupported_grant_type", "authorization_code ou refresh_token");
    const access = rnd(), refresh = rnd(), now = Date.now();
    await Promise.all([putA("tok_" + sha(access), { email: g.email, client_id: g.client_id, exp: now + ACCESS_TTL }), putA("ref_" + sha(refresh), { email: g.email, client_id: g.client_id, exp: now + REFRESH_TTL })]);
    res.status(200).json({ access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL / 1000, refresh_token: refresh, scope: "cockpit" });
  }

  return async (req, res) => {
    const p = pathOf(req), base = baseOf(req), m = req.method;
    try {
      if (p === "/consent") { // seul chemin appelé par le site : CORS limité à ses adresses
        const o = String((req.headers && req.headers.origin) || ""); if (SITE_ORIGINS.includes(o)) { res.set("Access-Control-Allow-Origin", o); res.set("Vary", "Origin"); }
        if (m === "OPTIONS") { res.set("Access-Control-Allow-Methods", "POST"); res.set("Access-Control-Allow-Headers", "Content-Type"); res.status(204).end(); return; }
        if (m !== "POST") { res.status(405).end(); return; }
        return await consent(req, res);
      }
      res.set("Access-Control-Allow-Origin", "*");
      if (m === "OPTIONS") { res.set("Access-Control-Allow-Methods", "GET, POST"); res.set("Access-Control-Allow-Headers", "Authorization, Content-Type, Mcp-Protocol-Version"); res.status(204).end(); return; }
      if (p.includes("/.well-known/oauth-protected-resource")) { res.json(prMeta(base)); return; }
      if (p.includes("/.well-known/oauth-authorization-server") || p.includes("/.well-known/openid-configuration")) { res.json(asMeta(base)); return; }
      if (p === "/register" && m === "POST") return await register(req, res);
      if (p === "/authorize" && m === "GET") return await authorize(req, res);
      if (p === "/token" && m === "POST") return await token(req, res);
      if (p !== "/" && p !== "/mcp") { res.status(404).json({ error: "Chemin inconnu" }); return; }
      res.set("Cache-Control", "no-store");
      const me = await who(req);
      if (!me) { res.set("WWW-Authenticate", 'Bearer realm="cockpit-bu-orc", resource_metadata="' + base + '/.well-known/oauth-protected-resource"'); res.status(401).json(rpcErr(null, -32001, "Connexion au Cockpit requise")); return; }
      if (m !== "POST") { res.set("Allow", "POST"); res.status(405).json(rpcErr(null, -32000, "Utilisez POST (pas de flux SSE sur ce serveur)")); return; }
      let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { res.status(400).json(rpcErr(null, -32700, "JSON illisible")); return; } }
      const batch = Array.isArray(body), out = (await Promise.all((batch ? body : [body]).map(x => handle(x, me)))).filter(Boolean);
      if (!out.length) { res.status(202).end(); return; }
      res.status(200).json(batch ? out : out[0]);
    } catch (e) { logger.error("MCP en erreur", { pfx, chemin: p, message: String(e && e.message || e).slice(0, 300) }); res.status(500).json(rpcErr(null, -32603, "Erreur du serveur Cockpit")); }
  };
}

module.exports = { makeMcp, hashToken, bearerOf, pkceOk, redirectOk };
