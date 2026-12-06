// v713 : sauvegarde quotidienne — conversion des valeurs, fichiers gardés, export complet (fausse base, faux stockage, sans réseau)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const zlib = require("zlib");
const { toPlain, toDelete, fileName, runBackup } = require("../backup");

test("toPlain : dates, octets, références et positions gardent leur type", () => {
  const ts = { seconds: 1, nanoseconds: 0, toDate: () => new Date("2026-12-06T03:00:00Z") };
  const ref = { path: "planning/current", firestore: {}, collection: () => null };
  const out = toPlain({ a: 1, b: [ts, "x"], c: Buffer.from("hé"), d: ref, e: { latitude: 43.3, longitude: 5.4 }, f: null });
  assert.deepStrictEqual(out, { a: 1, b: [{ $t: "time", v: "2026-12-06T03:00:00.000Z" }, "x"], c: { $t: "bytes", v: Buffer.from("hé").toString("base64") }, d: { $t: "ref", v: "planning/current" }, e: { $t: "geo", v: [43.3, 5.4] }, f: null });
});

test("toDelete : 30 derniers jours + le premier fichier de chacun des 12 derniers mois", () => {
  const days = []; const d = new Date("2025-06-01T12:00:00Z");
  while (d.toISOString().slice(0, 10) <= "2026-12-06") { days.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  const names = days.map(fileName).concat(["sauvegardes/autre.txt"]);
  const del = new Set(toDelete(names, "2026-12-06")), kept = names.filter(n => !del.has(n) && n.endsWith(".gz"));
  assert.ok(!del.has("sauvegardes/autre.txt"));
  assert.ok(kept.includes(fileName("2026-11-07")) && !kept.includes(fileName("2026-11-06")));
  const monthly = kept.filter(n => n < fileName("2026-11-07"));
  assert.deepStrictEqual(monthly.map(n => n.slice(20, 30)), ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"]);
  assert.strictEqual(kept.length, 30 + 11);
});

test("runBackup : toute la base dans un fichier compressé, anciens fichiers retirés", async () => {
  const docs = { planning: { current: { rows: [1] }, beta_current: { rows: [] } }, orc_tasks: { t1: { n: "x" } } };
  const db = { listCollections: async () => Object.keys(docs).map(id => ({ id, get: async () => ({ forEach: f => Object.entries(docs[id]).forEach(([k, v]) => f({ id: k, data: () => v })) }) })) };
  const store = { [fileName("2026-01-15")]: 1 }, deleted = [];
  const bucket = { file: n => ({ save: async b => { store[n] = b; }, delete: async () => { deleted.push(n); delete store[n]; } }), getFiles: async () => [Object.keys(store).map(name => ({ name }))] };
  const r = await runBackup({ db, bucket, day: "2026-12-06", project: "demo" });
  assert.strictEqual(r.file, "sauvegardes/cockpit-2026-12-06.json.gz");
  assert.strictEqual(r.docs, 3); assert.strictEqual(r.collections, 2);
  const body = JSON.parse(zlib.gunzipSync(store[r.file]).toString());
  assert.deepStrictEqual(body.collections, docs);
  assert.strictEqual(body.meta.day, "2026-12-06");
  assert.deepStrictEqual(deleted, []); // seul fichier de janvier : gardé comme premier du mois
});
