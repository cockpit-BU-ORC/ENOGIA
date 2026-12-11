// v826 : connecteur MCP du Cockpit (note maquettes-design/mcp-cockpit-note.md ; choix de Gabriel A3 · B2 · C1).
// Protocole MCP « Streamable HTTP » sans état : chaque POST porte une requête JSON-RPC (initialize, tools/list, tools/call, ping),
// la réponse est du JSON (pas de flux SSE). Lecture seule : aucun outil n'écrit dans Firestore (C1).
// Qui demande : jeton personnel (« Authorization: Bearer … »), créé par le propriétaire dans Manager › Personnes et accès ;
// seule son empreinte SHA-256 est gardée dans planning/mcpTokens.byHash. Droits et outils : functions/shared/mcpCockpit.mjs
// (copie de src/mcpCockpit.js, testé). V2 (à venir) : connexion Google pour l'ajout dans claude.ai.
"use strict";
const crypto = require("crypto");

const DOCS = ["current", "initial", "overrides", "pjMetaSync", "pjMetaOverrides", "delays", "comments", "profiles", "access"];
const CACHE_MS = 60 * 1000, RATE_MAX = 60, RATE_MS = 60 * 60 * 1000;
const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const hashToken = t => crypto.createHash("sha256").update(String(t || ""), "utf8").digest("hex");
const bearerOf = req => { const h = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || ""); const m = h.match(/^Bearer\s+(\S+)$/i); return m ? m[1] : ""; };
const rpcOk = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } });

// makeMcp({ db, logger, pfx, appUrl, today, loadShared }) → gestionnaire (req, res) d'une fonction onRequest
function makeMcp({ db, logger, pfx = "", appUrl = "", today, loadShared }) {
  const P = () => db.collection("planning");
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

  async function who(req) {
    const tok = bearerOf(req); if (!tok) return null;
    const h = hashToken(tok), ref = P().doc("mcpTokens"), s = await ref.get(), t = s.exists ? ((s.data().byHash || {})[h]) : null;
    if (!t || t.revoked || !t.email) return null;
    ref.set({ byHash: { [h]: { last: new Date().toISOString() } } }, { merge: true }).catch(() => {}); // dernier usage (non bloquant)
    return { email: String(t.email).toLowerCase(), hash: h.slice(0, 8) };
  }

  async function handle(msg, ctx) {
    const { id, method, params } = msg || {};
    if (!msg || msg.jsonrpc !== "2.0" || typeof method !== "string") return rpcErr(id, -32600, "Requête JSON-RPC invalide");
    if (id === undefined || id === null) return null; // notification (notifications/initialized…) : pas de réponse
    if (method === "ping") return rpcOk(id, {});
    if (method === "initialize") {
      const want = params && params.protocolVersion;
      return rpcOk(id, { protocolVersion: PROTOCOLS.includes(want) ? want : PROTOCOLS[0], capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "cockpit-bu-orc" + (pfx ? "-beta" : ""), title: "Cockpit BU ORC" + (pfx ? " (bêta)" : ""), version: "1.0.0" },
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

  return async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "POST") { res.set("Allow", "POST"); res.status(405).json(rpcErr(null, -32000, "Utilisez POST (pas de flux SSE sur ce serveur)")); return; }
    const me = await who(req);
    if (!me) { res.set("WWW-Authenticate", 'Bearer realm="cockpit-bu-orc"'); res.status(401).json(rpcErr(null, -32001, "Jeton du Cockpit absent, inconnu ou révoqué")); return; }
    let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { res.status(400).json(rpcErr(null, -32700, "JSON illisible")); return; } }
    try {
      const batch = Array.isArray(body), out = (await Promise.all((batch ? body : [body]).map(m => handle(m, me)))).filter(Boolean);
      if (!out.length) { res.status(202).end(); return; }
      res.status(200).json(batch ? out : out[0]);
    } catch (e) { logger.error("MCP en erreur", { pfx, message: String(e && e.message || e).slice(0, 300) }); res.status(500).json(rpcErr(null, -32603, "Erreur du serveur Cockpit")); }
  };
}

module.exports = { makeMcp, hashToken, bearerOf };
