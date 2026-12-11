// v832 : assistant documentaire — droits, documents choisis, appel à Claude, dépôt et retrait (base, Storage et Claude simulés, données fictives)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { makeAssistant, pdfPages } = require("../assistant");

const DEL = { del: true }, INC = n => ({ inc: n });
const FieldValue = { delete: () => DEL, increment: INC };
const deep = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) { if (v === DEL) delete o[k]; else if (v && v.inc !== undefined) o[k] = (o[k] || 0) + v.inc; else o[k] = v && typeof v === "object" && !Array.isArray(v) ? deep(a[k] && typeof a[k] === "object" ? a[k] : {}, v) : v; } return o; };
const setPath = (o, path, v) => { const k = path.split("."); const out = { ...o }; let cur = out; for (let i = 0; i < k.length - 1; i++) { cur[k[i]] = { ...(cur[k[i]] || {}) }; cur = cur[k[i]]; } if (v === DEL) delete cur[k[k.length - 1]]; else cur[k[k.length - 1]] = v; return out; };
function fakeDb(planning) {
  const store = new Map(Object.entries(planning).map(([k, v]) => ["planning/" + k, v]));
  return { store, collection: c => ({ doc: id => { const key = c + "/" + id; return {
    get: async () => ({ exists: store.has(key), data: () => store.get(key) }),
    set: async (v, o) => { store.set(key, o && o.merge ? deep(store.get(key) || {}, v) : v); },
    update: async v => { let d = store.get(key) || {}; for (const [p, x] of Object.entries(v)) d = p.includes(".") ? setPath(d, p, x) : (x === DEL ? (() => { const n = { ...d }; delete n[p]; return n; })() : { ...d, [p]: x }); store.set(key, d); } }; } }) };
}
const PLANNING = () => ({
  profiles: { byEmail: { "lou_martin@enogia_com": { name: "Lou Martin", role: "testeur" }, "ana_roux@enogia_com": { name: "Ana Roux", role: "atelier" } } },
  access: { levels: { assistant: { testeur: "r", atelier: "a" } } },
  assistant: { docs: {
    pid001: { name: "P&ID fictif.pdf", ext: "pdf", pages: 9, state: "ok", fileId: "file_pid", at: "2026-12-01" },
    tarif01: { name: "Tarifs fictifs.pdf", ext: "pdf", pages: 2, state: "ok", fileId: "file_tarif", readers: ["direction"], at: "2026-12-02" } } },
});
const TOKENS = { lou: { email: "lou.martin@enogia.com", email_verified: true }, ana: { email: "ana.roux@enogia.com", email_verified: true }, x: { email: "x@enogia.com", email_verified: true }, g: { email: "a@gmail.com", email_verified: true } };
function mk(over = {}) {
  const db = fakeDb(PLANNING()), files = new Map(), calls = [], removed = [];
  const bucket = { file: p => ({ save: async b => { files.set(p, Buffer.from(b)); }, download: async () => { if (!files.has(p)) throw new Error("absent"); return [files.get(p)]; }, delete: async () => { files.delete(p); } }) };
  const reply = over.reply || { stop_reason: "end_turn", usage: { input_tokens: 100, cache_read_input_tokens: 4000, output_tokens: 50 },
    content: [{ type: "text", text: "TT03 mesure la température en entrée de turbine.", citations: [{ type: "page_location", document_index: 0, start_page_number: 3, end_page_number: 4, cited_text: "ENO-TT-03A" }] }] };
  const client = { beta: { messages: { stream: p => { calls.push(p); return { finalMessage: async () => { if (over.fail) throw over.fail; return reply; } }; } } },
    files: { upload: async ({ file }) => ({ id: "file_new_" + (calls.length + files.size) }), delete: async id => { removed.push(id); } } };
  const h = makeAssistant({ db, logger: { info() {}, warn() {}, error() {} }, bucket, FieldValue, getClient: () => client, toFile: async (b, n, o) => ({ b, n, o }),
    loadShared: n => import("../shared/" + n + ".mjs"), verifyIdToken: async t => { if (!TOKENS[t]) throw new Error("bad"); return TOKENS[t]; }, now: () => new Date("2026-12-11T09:00:00Z") });
  const call = (tok, body) => new Promise(resolve => { const out = { headers: {} };
    const res = { set: (k, v) => { out.headers[k] = v; return res; }, status: c => { out.code = c; return res; }, json: v => { out.body = v; resolve(out); return res; }, send: v => { out.body = v; resolve(out); return res; } };
    h({ method: "POST", headers: tok ? { authorization: "Bearer " + tok, origin: "https://cockpit-bu-orc.github.io" } : {}, body }, res); });
  return { db, files, calls, removed, call };
}

test("porte : jeton requis, compte ENOGIA, page ouverte au rôle", async () => {
  const { call } = mk();
  assert.equal((await call(null, { action: "ask", q: "?" })).code, 401);
  assert.equal((await call("g", { action: "ask", q: "?" })).code, 403);
  assert.equal((await call("x", { action: "ask", q: "?" })).code, 403); // rôle « autre » sans la page
});

test("question : seuls les documents lisibles partent à Claude, citations et sources", async () => {
  const { call, calls, db } = mk();
  const r = await call("lou", { action: "ask", q: "À quoi sert TT03 ?" });
  assert.equal(r.code, 200);
  assert.equal(r.headers["Access-Control-Allow-Origin"], "https://cockpit-bu-orc.github.io");
  const p = calls[0], docs = p.messages[0].content.filter(c => c.type === "document");
  assert.deepEqual(docs.map(d => d.source.file_id), ["file_pid"]); // les tarifs sont réservés à la direction
  assert.equal(docs[0].citations.enabled, true);
  assert.ok(docs[docs.length - 1].cache_control);
  assert.equal(p.model, "claude-opus-5-5");
  assert.equal(p.fallbacks, "default");
  assert.deepEqual(r.body.answer.sources.map(s => [s.title, s.where]), [["P&ID fictif.pdf", "p. 3"]]);
  assert.equal(db.store.get("planning/assistant").usage["2026-12"].q, 1);
  assert.equal(db.store.get("planning/assistant").unanswered, undefined);
});

test("question sans réponse : gardée pour les admins (sans nom), refus géré", async () => {
  const t = mk({ reply: { stop_reason: "end_turn", usage: {}, content: [{ type: "text", text: "[introuvable] Aucun document ne donne ce couple de serrage." }] } });
  const r = await t.call("lou", { action: "ask", q: "Couple de serrage des brides ?" });
  assert.equal(r.body.answer.found, false);
  const U = Object.values(t.db.store.get("planning/assistant").unanswered);
  assert.deepEqual(U.map(u => [u.q, u.role]), [["Couple de serrage des brides ?", "testeur"]]);
  assert.ok(!JSON.stringify(U).includes("lou"));
  const R = await mk({ reply: { stop_reason: "refusal", content: [] } }).call("lou", { action: "ask", q: "x" });
  assert.equal(R.body.answer.found, false);
  const E = await mk({ fail: Object.assign(new Error("prompt is too long"), { status: 400 }) }).call("lou", { action: "ask", q: "x" });
  assert.equal(E.code, 413);
});

test("documents : seul un admin de la page dépose, renomme, retire ; ouverture selon les lecteurs", async () => {
  const t = mk();
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Page >> 2 0 obj << /Type /Page >> 3 0 obj << /Type /Pages >>");
  assert.equal((await t.call("lou", { action: "add", name: "a.pdf", data: pdf.toString("base64") })).code, 403);
  const a = await t.call("ana", { action: "add", name: "Manuel fictif.pdf", data: pdf.toString("base64"), readers: ["testeur"] });
  assert.equal(a.code, 200);
  assert.equal(a.body.doc.pages, 2);
  assert.ok(t.files.has("assistant/docs/" + a.body.id + ".pdf"));
  const w = await t.call("ana", { action: "add", name: "Note.docx", data: Buffer.from("PK").toString("base64"), text: "Le TT03 est une sonde PT1000." });
  assert.equal(w.body.doc.ext, "docx");
  assert.ok(t.files.has("assistant/docs/" + w.body.id + ".txt"));
  assert.equal((await t.call("ana", { action: "add", name: "photo.jpg", data: "AA==" })).code, 400);
  const o = await t.call("lou", { action: "open", id: a.body.id });
  assert.equal(Buffer.from(o.body.data, "base64").toString("latin1").slice(0, 5), "%PDF-");
  assert.equal((await t.call("lou", { action: "open", id: "tarif01" })).code, 404);
  await t.call("ana", { action: "meta", id: a.body.id, name: "Manuel 180 kW.pdf" });
  assert.equal(t.db.store.get("planning/assistant").docs[a.body.id].name, "Manuel 180 kW.pdf");
  await t.call("ana", { action: "del", id: "pid001" });
  assert.equal(t.db.store.get("planning/assistant").docs.pid001, undefined);
  assert.deepEqual(t.removed, ["file_pid"]);
  assert.equal(pdfPages(Buffer.from("rien")), 1);
});
