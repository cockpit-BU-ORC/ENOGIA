// v826 / v827 : connecteur MCP — jeton personnel, connexion OAuth complète, droits, outils (base simulée, données fictives)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { makeMcp, hashToken, redirectOk } = require("../mcp");

const TOK = "jeton-de-test-123", OLD = "jeton-revoque";
const deep = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && a[k] && typeof a[k] === "object" ? deep(a[k], v) : v; return o; }; // fusion profonde, comme Firestore
function fakeDb(planning) {
  const store = new Map(Object.entries(planning).map(([k, v]) => ["planning/" + k, v]));
  return { store, collection: c => ({ doc: id => ({
    get: async () => ({ exists: store.has(c + "/" + id), data: () => store.get(c + "/" + id) }),
    set: async (v, o) => { const k = c + "/" + id; store.set(k, o && o.merge ? deep(store.get(k) || {}, v) : v); },
    delete: async () => { store.delete(c + "/" + id); } }) }) };
}
const PLANNING = () => ({
  mcpTokens: { byHash: { [hashToken(TOK)]: { email: "lou.martin@enogia.com" }, [hashToken(OLD)]: { email: "lou.martin@enogia.com", revoked: true } } },
  current: { rows: [{ pj: "PJ901-1", gamme: "180 LT", depart: "2026-12-20", etat: "TESTS" }] },
  initial: { rows: [{ pj: "PJ901-1", depart: "2026-12-10" }] },
  profiles: { byEmail: { "lou_martin@enogia_com": { name: "Lou Martin", role: "cdp" } } },
  access: { levels: { planning: { cdp: "r" } } },
});
const logger = { info() {}, error() {} };
const ID_TOKENS = { "id-lou": { email: "lou.martin@enogia.com", email_verified: true }, "id-inconnu": { email: "x@enogia.com", email_verified: true }, "id-gmail": { email: "a@gmail.com", email_verified: true } };
const mk = (db = fakeDb(PLANNING())) => makeMcp({ db, logger, appUrl: "https://site.test", today: () => "2026-12-11", loadShared: n => import("../shared/" + n + ".mjs"),
  verifyIdToken: async t => { if (!ID_TOKENS[t]) throw new Error("bad"); return ID_TOKENS[t]; } });
function call(h, { method = "POST", path = "/", body, tok, query, origin } = {}) {
  return new Promise(resolve => { const out = { headers: {} };
    const res = { set: (k, v) => { out.headers[k] = v; return res; }, status: c => { out.code = c; return res; }, type: () => res,
      json: j => { out.body = j; out.code = out.code || 200; resolve(out); }, send: t => { out.text = t; resolve(out); }, end: () => resolve(out),
      redirect: (c, u) => { out.code = c; out.location = u; resolve(out); } };
    const headers = { host: "mcp.test" }; if (tok) headers.authorization = "Bearer " + tok; if (origin) headers.origin = origin;
    h({ method, path, headers, body, query: query || {}, get: k => headers[k.toLowerCase()] }, res); });
}
const rpc = (h, method, params, tok) => call(h, { body: { jsonrpc: "2.0", id: 1, method, params }, tok });

test("jeton personnel : sans jeton 401 (avec l'adresse de découverte), inconnu ou révoqué 401", async () => {
  const h = mk();
  const r = await rpc(h, "ping", {}, "");
  assert.strictEqual(r.code, 401);
  assert.match(r.headers["WWW-Authenticate"], /resource_metadata="https:\/\/mcp\.test\/\.well-known\/oauth-protected-resource"/);
  assert.strictEqual((await rpc(h, "ping", {}, "faux")).code, 401);
  assert.strictEqual((await rpc(h, "ping", {}, OLD)).code, 401);
  assert.strictEqual((await call(h, { method: "GET", tok: TOK })).code, 405);
});

test("jeton personnel : initialize, notification, liste et appel d'un outil", async () => {
  const h = mk();
  const ini = await rpc(h, "initialize", { protocolVersion: "2025-06-18" }, TOK);
  assert.strictEqual(ini.body.result.protocolVersion, "2025-06-18");
  assert.strictEqual((await call(h, { body: { jsonrpc: "2.0", method: "notifications/initialized" }, tok: TOK })).code, 202);
  const list = await rpc(h, "tools/list", {}, TOK);
  assert.deepStrictEqual(list.body.result.tools.map(t => t.name), ["chercher_pj", "fiche_pj", "departs", "retards"]);
  const r = await rpc(h, "tools/call", { name: "fiche_pj", arguments: { pj: "PJ901-1" } }, TOK);
  assert.match(r.body.result.content[0].text, /décalage \+10 j/);
  assert.strictEqual((await rpc(h, "inconnue", {}, TOK)).body.error.code, -32601);
});

test("v827 : découverte OAuth (ressource, serveur, OIDC) sur cloudfunctions.net et à la racine", async () => {
  const h = mk();
  const pr = await call(h, { method: "GET", path: "/.well-known/oauth-protected-resource" });
  assert.deepStrictEqual(pr.body.authorization_servers, ["https://mcp.test"]);
  const as = await call(h, { method: "GET", path: "/.well-known/openid-configuration" });
  assert.strictEqual(as.body.token_endpoint, "https://mcp.test/token");
  assert.deepStrictEqual(as.body.code_challenge_methods_supported, ["S256"]);
  // adresse cloudfunctions.net : le nom de la fonction fait partie de l'adresse publique
  const cf = await new Promise(resolve => { const out = {}; const res = { set: () => res, status: () => res, json: j => { out.body = j; resolve(out); } };
    h({ method: "GET", path: "/mcpCockpit/.well-known/oauth-authorization-server", headers: { host: "europe-west1-x.cloudfunctions.net" }, get: () => "europe-west1-x.cloudfunctions.net" }, res); });
  assert.strictEqual(cf.body.issuer, "https://europe-west1-x.cloudfunctions.net/mcpCockpit");
  assert.ok(redirectOk("https://claude.ai/api/mcp/auth_callback") && redirectOk("http://localhost:33418/callback") && !redirectOk("http://evil.test/cb"));
});

test("v827 : parcours complet — enregistrement, accord dans le site, code, jeton, outil, renouvellement", async () => {
  const db = fakeDb(PLANNING()), h = mk(db), CB = "https://claude.ai/api/mcp/auth_callback";
  const reg = await call(h, { path: "/register", body: { redirect_uris: [CB], client_name: "Claude" } });
  assert.strictEqual(reg.code, 201); const cid = reg.body.client_id;
  assert.strictEqual((await call(h, { path: "/register", body: { redirect_uris: ["http://evil.test/cb"] } })).code, 400);
  const verifier = "v".repeat(50), challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const auth = await call(h, { method: "GET", path: "/authorize", query: { response_type: "code", client_id: cid, redirect_uri: CB, code_challenge: challenge, code_challenge_method: "S256", state: "s1" } });
  assert.strictEqual(auth.code, 302); const reqId = new URL(auth.location).searchParams.get("mcpAuth");
  assert.ok(auth.location.startsWith("https://site.test/?mcpAuth="));
  // adresse de retour inconnue : pas de redirection
  assert.strictEqual((await call(h, { method: "GET", path: "/authorize", query: { response_type: "code", client_id: cid, redirect_uri: "https://autre.test/cb", code_challenge: challenge, code_challenge_method: "S256" } })).code, 400);
  // le site : qui demande, puis refus pour un compte hors ENOGIA ou inconnu du Cockpit
  const peek = await call(h, { path: "/consent", body: { id: reqId, peek: true }, origin: "https://cockpit-bu-orc.github.io" });
  assert.deepStrictEqual(peek.body, { client: "Claude", host: "claude.ai" });
  assert.strictEqual(peek.headers["Access-Control-Allow-Origin"], "https://cockpit-bu-orc.github.io");
  assert.strictEqual((await call(h, { path: "/consent", body: { id: reqId, idToken: "id-gmail" } })).code, 401);
  assert.strictEqual((await call(h, { path: "/consent", body: { id: reqId, idToken: "faux" } })).code, 401);
  const ok = await call(h, { path: "/consent", body: JSON.stringify({ id: reqId, idToken: "id-lou" }) }); // corps en texte (text/plain du site)
  const back = new URL(ok.body.redirect); assert.strictEqual(back.searchParams.get("state"), "s1"); const code = back.searchParams.get("code");
  assert.strictEqual((await call(h, { path: "/consent", body: { id: reqId, idToken: "id-lou" } })).code, 400); // demande déjà servie
  // échange du code : mauvais vérificateur refusé (et le code est consommé)
  const form = o => new URLSearchParams(o).toString();
  assert.strictEqual((await call(h, { path: "/token", body: form({ grant_type: "authorization_code", code, client_id: cid, redirect_uri: CB, code_verifier: "w".repeat(50) }) })).code, 400);
  const auth2 = await call(h, { method: "GET", path: "/authorize", query: { response_type: "code", client_id: cid, redirect_uri: CB, code_challenge: challenge, code_challenge_method: "S256" } });
  const ok2 = await call(h, { path: "/consent", body: { id: new URL(auth2.location).searchParams.get("mcpAuth"), idToken: "id-lou" } });
  const code2 = new URL(ok2.body.redirect).searchParams.get("code");
  const tk = await call(h, { path: "/token", body: form({ grant_type: "authorization_code", code: code2, client_id: cid, redirect_uri: CB, code_verifier: verifier }) });
  assert.strictEqual(tk.code, 200); assert.strictEqual(tk.body.token_type, "Bearer");
  const r = await rpc(h, "tools/call", { name: "chercher_pj", arguments: { texte: "PJ901" } }, tk.body.access_token);
  assert.match(r.body.result.content[0].text, /PJ901-1/);
  assert.strictEqual((await call(h, { path: "/token", body: form({ grant_type: "authorization_code", code: code2, client_id: cid, redirect_uri: CB, code_verifier: verifier }) })).code, 400); // code déjà utilisé
  const rf = await call(h, { path: "/token", body: { grant_type: "refresh_token", refresh_token: tk.body.refresh_token, client_id: cid } });
  assert.strictEqual(rf.code, 200); assert.notStrictEqual(rf.body.access_token, tk.body.access_token);
  assert.strictEqual((await call(h, { path: "/token", body: { grant_type: "refresh_token", refresh_token: tk.body.refresh_token } })).code, 400); // tournant
  // compte ENOGIA inconnu du Cockpit : refusé
  const auth3 = await call(h, { method: "GET", path: "/authorize", query: { response_type: "code", client_id: cid, redirect_uri: CB, code_challenge: challenge, code_challenge_method: "S256" } });
  assert.strictEqual((await call(h, { path: "/consent", body: { id: new URL(auth3.location).searchParams.get("mcpAuth"), idToken: "id-inconnu" } })).code, 403);
  // rien n'a été écrit hors de mcpAuth (et du « dernier usage » des jetons personnels)
  assert.ok([...db.store.keys()].every(k => k.startsWith("mcpAuth/") || k.startsWith("planning/")));
  assert.deepStrictEqual(Object.keys(PLANNING()).sort(), [...db.store.keys()].filter(k => k.startsWith("planning/")).map(k => k.slice(9)).sort());
});
