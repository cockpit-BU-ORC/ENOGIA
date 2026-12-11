// v826 : connecteur MCP — jeton, droits, outils (base Firestore simulée, données fictives)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { makeMcp, hashToken } = require("../mcp");

const TOK = "jeton-de-test-123", OLD = "jeton-revoque";
function fakeDb(docs) {
  const writes = [];
  return { writes, collection: () => ({ doc: id => ({ get: async () => ({ exists: !!docs[id], data: () => docs[id] }), set: async (v, o) => { writes.push([id, v, o]); } }) }) };
}
const DOCS = {
  mcpTokens: { byHash: { [hashToken(TOK)]: { email: "lou.martin@enogia.com" }, [hashToken(OLD)]: { email: "lou.martin@enogia.com", revoked: true } } },
  current: { rows: [{ pj: "PJ901-1", gamme: "180 LT", depart: "2026-12-20", etat: "TESTS" }] },
  initial: { rows: [{ pj: "PJ901-1", depart: "2026-12-10" }] },
  profiles: { byEmail: { "lou_martin@enogia_com": { name: "Lou Martin", role: "cdp" } } },
  access: { levels: { planning: { cdp: "r" } } },
};
const logger = { info() {}, error() {} };
const mk = () => makeMcp({ db: fakeDb(DOCS), logger, today: () => "2026-12-11", loadShared: n => import("../shared/" + n + ".mjs") });
function call(h, body, tok = TOK, method = "POST") {
  return new Promise(resolve => { const out = { headers: {} };
    const res = { set: (k, v) => { out.headers[k] = v; }, status: c => { out.code = c; return res; }, json: j => { out.body = j; resolve(out); }, end: () => resolve(out) };
    h({ method, headers: tok ? { authorization: "Bearer " + tok } : {}, body }, res); });
}

test("sans jeton, jeton inconnu ou révoqué : 401", async () => {
  const h = mk();
  assert.strictEqual((await call(h, { jsonrpc: "2.0", id: 1, method: "ping" }, "")).code, 401);
  assert.strictEqual((await call(h, { jsonrpc: "2.0", id: 1, method: "ping" }, "faux")).code, 401);
  assert.strictEqual((await call(h, { jsonrpc: "2.0", id: 1, method: "ping" }, OLD)).code, 401);
  assert.strictEqual((await call(h, {}, TOK, "GET")).code, 405);
});

test("initialize, notification, liste et appel d'un outil", async () => {
  const h = mk();
  const ini = await call(h, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.strictEqual(ini.body.result.protocolVersion, "2025-06-18");
  assert.ok(ini.body.result.capabilities.tools);
  assert.strictEqual((await call(h, { jsonrpc: "2.0", method: "notifications/initialized" })).code, 202);
  const list = await call(h, { jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepStrictEqual(list.body.result.tools.map(t => t.name), ["chercher_pj", "fiche_pj", "departs", "retards"]);
  const r = await call(h, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "fiche_pj", arguments: { pj: "PJ901-1" } } });
  assert.strictEqual(r.body.result.isError, false);
  assert.match(r.body.result.content[0].text, /décalage \+10 j/);
  const bad = await call(h, { jsonrpc: "2.0", id: 4, method: "inconnue" });
  assert.strictEqual(bad.body.error.code, -32601);
});
