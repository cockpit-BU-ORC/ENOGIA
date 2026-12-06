// v713 : relire une sauvegarde quotidienne téléchargée (sauvegardes/cockpit-AAAA-MM-JJ.json.gz) — lecture seule, rien n'est écrit en base.
//   node scripts/sauvegarde-lire.js <fichier.json.gz>                          → résumé (collections, documents, taille)
//   node scripts/sauvegarde-lire.js <fichier.json.gz> planning/current         → un document en clair à l'écran
//   node scripts/sauvegarde-lire.js <fichier.json.gz> planning/current --out f.json → un document dans un fichier
// Le fichier contient de vraies données : le garder hors du dépôt (jamais dans le dossier du projet).
"use strict";
const fs = require("fs");
const zlib = require("zlib");

const [file, path, flag, outFile] = process.argv.slice(2);
if (!file) { console.log("Usage : node scripts/sauvegarde-lire.js <fichier.json.gz> [collection/document] [--out fichier.json]"); process.exit(1); }
const body = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString("utf8"));
const C = body.collections || {};
if (!path) {
  const m = body.meta || {};
  console.log("Sauvegarde du " + (m.day || "?") + " (" + (m.at || "") + ") · " + (m.docs || 0) + " documents · " + (m.collections || 0) + " collections");
  Object.keys(C).sort().forEach(c => {
    const ids = Object.keys(C[c]);
    console.log("  " + c.padEnd(28) + String(ids.length).padStart(5) + " doc." + (c === "planning" || c === "beta_planning" ? "  " + ids.sort().join(", ").slice(0, 200) : ""));
  });
  process.exit(0);
}
const [c, id] = path.split("/");
const d = C[c] && C[c][id];
if (d === undefined) { console.error("Document introuvable : " + path); process.exit(2); }
const txt = JSON.stringify(d, null, 2);
if (flag === "--out" && outFile) { fs.writeFileSync(outFile, txt); console.log("Écrit : " + outFile + " (" + txt.length + " caractères)"); }
else console.log(txt);
