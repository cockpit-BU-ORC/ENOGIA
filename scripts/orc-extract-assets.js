// v583 — extrait de la page d'origine « Checklist Montage » (index.html) les fichiers qui y étaient intégrés et que sa sauvegarde ne
// contient pas : modèles 3D (window.*_OBJ_NAME / *_OBJ_TEXT, ex. le cycle Lub) et images des mémos (window.PLAN_* = data:image…).
// Usage : node scripts/orc-extract-assets.js "<chemin>/index.html" [dossier]  (par défaut maquettes-design/production-orc/, hors dépôt)
// Les fichiers produits s'importent dans Production ORC › Réglages de la page › Modèles 3D et images des mémos. Rien n'est écrit en base.
const fs = require("fs"), path = require("path");
const src = process.argv[2], out = process.argv[3] || path.join(__dirname, "..", "maquettes-design", "production-orc");
if (!src || !fs.existsSync(src)) { console.error("Indiquez le chemin de index.html"); process.exit(1); }
const html = fs.readFileSync(src, "utf8"); fs.mkdirSync(out, { recursive: true });
const str = re => { const m = html.match(re); if (!m) return null; try { return JSON.parse(m[1].startsWith("'") ? '"' + m[1].slice(1, -1).replace(/"/g, '\\"') + '"' : m[1]); } catch (e) { return null; } };
let n = 0;
for (const m of html.matchAll(/window\.([A-Z0-9_]+)_OBJ_NAME\s*=\s*(['"])(.*?)\2/g)) {
  const key = m[1], name = m[3], text = str(new RegExp("window\\." + key + "_OBJ_TEXT\\s*=\\s*(\"(?:[^\"\\\\]|\\\\.)*\")"));
  if (!text) { console.log("· " + key + " : texte absent (fichier de données séparé ?)"); continue; }
  fs.writeFileSync(path.join(out, name), text); n++; console.log("✓ " + name + " (" + Math.round(text.length / 1024) + " Ko)");
}
const assets = {};
for (const m of html.matchAll(/window\.([A-Z0-9_]+)\s*=\s*'(data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+)'/g)) assets[m[1]] = m[2];
if (Object.keys(assets).length) { fs.writeFileSync(path.join(out, "assets.json"), JSON.stringify(assets)); console.log("✓ assets.json : " + Object.keys(assets).join(", ") + " (" + Math.round(JSON.stringify(assets).length / 1024) + " Ko)"); }
console.log(n + " modèle(s) 3D extrait(s) dans " + out);
