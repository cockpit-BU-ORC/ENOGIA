// v713 (audit V690, §7 n° 6) : sauvegarde quotidienne exportée — toute la base Firestore (production et bêta : planning, collections
// orc_*, pjlog…) en un fichier JSON compressé dans le stockage du projet (Cloud Storage), dossier sauvegardes/.
// En plus des sauvegardes de la console : un fichier lisible, qu'on télécharge et qu'on relit sans Firebase (scripts/sauvegarde-lire.js).
// Garde : les 30 derniers jours + le premier fichier de chacun des 12 derniers mois. Le dossier n'est ouvert à aucun compte du site
// (storage.rules ne donne accès qu'à machines/) : seuls la console Firebase et les comptes du projet Google Cloud le voient.
"use strict";
const zlib = require("zlib");

const DIR = "sauvegardes/";
const KEEP_DAYS = 30, KEEP_MONTHS = 12;
const fileName = day => DIR + "cockpit-" + day + ".json.gz";
const dayOf = name => { const m = /cockpit-(\d{4}-\d{2}-\d{2})\.json\.gz$/.exec(name || ""); return m ? m[1] : ""; };

// valeurs Firestore → JSON (dates, références, positions, octets gardent leur type dans une petite étiquette « $t »)
function toPlain(v) {
  if (v == null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  if (Array.isArray(v)) return v.map(toPlain);
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return { $t: "bytes", v: Buffer.from(v).toString("base64") };
  if (typeof v.toDate === "function" && "seconds" in v && "nanoseconds" in v) return { $t: "time", v: v.toDate().toISOString() };
  if (typeof v.path === "string" && v.firestore && typeof v.collection === "function") return { $t: "ref", v: v.path };
  if (typeof v.latitude === "number" && typeof v.longitude === "number" && Object.keys(v).length <= 2) return { $t: "geo", v: [v.latitude, v.longitude] };
  if (typeof v === "object") { const o = {}; Object.keys(v).forEach(k => { o[k] = toPlain(v[k]); }); return o; }
  return String(v);
}

// fichiers à supprimer : hors des KEEP_DAYS derniers jours, sauf le premier fichier de chacun des KEEP_MONTHS derniers mois
function toDelete(names, today) {
  const t = new Date(today + "T12:00:00Z"), lim = new Date(t); lim.setUTCDate(lim.getUTCDate() - (KEEP_DAYS - 1));
  const limDay = lim.toISOString().slice(0, 10);
  const files = names.map(n => ({ n, d: dayOf(n) })).filter(x => x.d).sort((a, b) => a.d.localeCompare(b.d));
  const firstOfMonth = new Map(); files.forEach(x => { const m = x.d.slice(0, 7); if (!firstOfMonth.has(m)) firstOfMonth.set(m, x.n); });
  const months = [...firstOfMonth.keys()].sort().slice(-KEEP_MONTHS), keepM = new Set(months.map(m => firstOfMonth.get(m)));
  return files.filter(x => x.d < limDay && !keepM.has(x.n)).map(x => x.n);
}

// lecture de toute la base (collections de premier niveau ; le site n'utilise pas de sous-collections)
async function dumpAll(db) {
  const out = {}; let docs = 0;
  const cols = await db.listCollections();
  for (const c of cols) {
    const snap = await c.get(); const m = {};
    snap.forEach(d => { m[d.id] = toPlain(d.data()); docs++; });
    out[c.id] = m;
  }
  return { collections: out, docs, cols: cols.length };
}

async function runBackup({ db, bucket, day, project }) {
  const t0 = Date.now();
  const dump = await dumpAll(db);
  const body = { meta: { app: "Cockpit BU ORC", format: 1, project: project || "", at: new Date().toISOString(), day, docs: dump.docs, collections: dump.cols }, collections: dump.collections };
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(body)), { level: 9 });
  const name = fileName(day);
  await bucket.file(name).save(buf, { contentType: "application/gzip", resumable: false, metadata: { cacheControl: "no-store" } });
  const [files] = await bucket.getFiles({ prefix: DIR });
  const del = toDelete(files.map(f => f.name), day);
  for (const n of del) await bucket.file(n).delete({ ignoreNotFound: true });
  return { file: name, bytes: buf.length, docs: dump.docs, collections: dump.cols, deleted: del.length, kept: files.length - del.length, ms: Date.now() - t0 };
}

module.exports = { DIR, KEEP_DAYS, KEEP_MONTHS, fileName, dayOf, toPlain, toDelete, dumpAll, runBackup };
