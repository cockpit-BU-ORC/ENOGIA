// Extrait les constantes de données de l'app « Checklist Montage » (index.html de Nordine) en JSON, sans recopie à la main.
// Usage : node scripts/orc-reference.js "<chemin>/index.html" [sortie.json] (par défaut maquettes-design/production-orc/reference.json, hors dépôt)
// v622 : si une constante a disparu du nouvel index.html (ex. STOCK_SEED), elle est reprise de l’ancien reference.json. Rien n’est écrit en base.
"use strict";
const fs = require("fs"), vm = require("vm");
const path = require("path");
const [src, out0] = process.argv.slice(2), out = out0 || path.join(__dirname, "..", "maquettes-design", "production-orc", "reference.json");
if (!src || !fs.existsSync(src)) { console.error("Indiquez le chemin de index.html"); process.exit(1); }
const OLD = fs.existsSync(out) ? (JSON.parse(fs.readFileSync(out, "utf8")).data || {}) : {};
const html = fs.readFileSync(src, "utf8");
const NAMES = ["STEPS_180LTV3", "STEPS_180MTV3", "STEPS_100LTV3", "STEPS_40LTV3", "MODELS", "TURBINE_A_STEP_PARTS", "ORC_ARROW_STEPS",
  "LUB_STEP_RULES", "LUB_ITEM_RULE", "PART_COLOR_DARKGRAY", "PART_COLOR_BEIGE", "PART_COLOR_BLACK", "PART_COLOR_LIGHTGRAY", "PARTS_DARKGRAY",
  "PARTS_BEIGE_TURBINE", "PARTS_BLACK", "PARTS_DARKGRAY_ORC", "PARTS_BLACK_BOUCLECHAUDE", "PARTS_GRAY_BOUCLECHAUDE", "PARTS_DARKGRAY_BOUCLECHAUDE",
  "SMALL_PART_DIAG_THRESHOLD", "NC_TYPES", "STOCK_CAUSES", "NOTIF_TO", "REQ_MAX_PHOTOS", "OHM_EXEMPT_EMAILS", "MOIS", "COND_CHECKLIST", "START_COMPS",
  "VSM_STEPS", "VSM_PAR", "VSM_IFLOWS", "ANDON_L1", "ANDON_L2", "ANDON_DELAY_MIN", "ANDON_REASONS", "ANDON_COL", "ANDON_TXT", "STOCK_COLS",
  "STOCK_CATS", "ST_ORDER", "ST_LBL", "ST_DOT", "TIME_ADMIN", "PLAN_EDITORS", "DEFAULT_TECHS", "RW_TYPES", "L2D", "MANQ_NEED", "MANQ_SEED",
  "CAISSE_BOM", "STOPW", "GRADE", "SYN", "G_SHORT", "ATELIER_H", "SKILLS", "LVL", "LVL_COL", "AUTO_MIN", "REPL_REASONS", "INV_COLLS",
  "MODEL_CHUNK_SIZE", "MODEL_MAX_CHUNKS", "MACHINE_MODEL_CHUNK_SIZE", "MACHINE_MODEL_MAX_CHUNKS", "EMBEDDED_STEP_MODELS", "PERMANENT_MODEL_REFS"];
// fin d'une déclaration : on suit les crochets / accolades / parenthèses en sautant chaînes, gabarits et commentaires
function declEnd(s, i) {
  let depth = 0, q = null, started = false;
  for (; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (q) { if (c === "\\") { i++; continue; } if (c === q) q = null; else if (q === "`" && c === "$" && n === "{") { /* simplifié : pas de gabarit imbriqué attendu */ } continue; }
    if (c === "/" && n === "/") { i = s.indexOf("\n", i); if (i < 0) return s.length; continue; }
    if (c === "/" && n === "*") { i = s.indexOf("*/", i) + 1; continue; }
    if (c === "'" || c === '"' || c === "`") { q = c; continue; }
    if ("[{(".includes(c)) { depth++; started = true; }
    else if ("]})".includes(c)) depth--;
    else if ((c === ";" || c === "\n") && depth === 0 && started) return i;
    else if (c === ";" && depth === 0) return i;
    if (started && depth === 0 && (s[i + 1] === ";" || s[i + 1] === "\n")) return i + 1;
  }
  return s.length;
}
const ctx = { window: {}, console };
vm.createContext(ctx);
const got = {}, miss = [];
for (const name of NAMES) {
  const re = new RegExp("\\n\\s*(const|let|var)\\s+" + name + "\\s*=");
  const m = re.exec(html);
  if (!m) { miss.push(name); continue; }
  const start = m.index + m[0].length, end = declEnd(html, start);
  const expr = html.slice(start, end).trim().replace(/;$/, "");
  try { vm.runInContext("var " + name + " = (" + expr + ");", ctx, { timeout: 2000 }); got[name] = true; }
  catch (e) { miss.push(name + " (" + e.message.slice(0, 80) + ")"); }
}
// sérialise : une fonction (ex. MODELS[x].getSteps) est remplacée par le nom de la constante qu'elle renvoie
const ser = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === "function" ? { fn: String(x).slice(0, 200) } : x));
const data = {};
for (const name of Object.keys(got)) data[name] = ser(ctx[name]);
const kept = Object.keys(OLD).filter(k => !(k in data)); kept.forEach(k => { data[k] = OLD[k]; });
if (fs.existsSync(out)) fs.copyFileSync(out, out.replace(/.json$/, "-avant.json"));
fs.writeFileSync(out, JSON.stringify({ source: "index.html (Checklist Montage)", extractedAt: new Date().toISOString(), data }, null, 1));
console.log("extraites : " + Object.keys(got).length + " / " + NAMES.length + (kept.length ? " · reprises de l’ancien fichier : " + kept.join(", ") : "") + " → " + out);
if (miss.length) console.log("à reprendre : " + miss.join(" · "));
for (const n of ["STEPS_180LTV3", "STEPS_180MTV3", "STEPS_100LTV3", "STEPS_40LTV3"]) if (data[n]) console.log(n + " : " + data[n].length + " étapes, " + data[n].reduce((a, s) => a + (s.items || []).length, 0) + " points, " + data[n].reduce((a, s) => a + (s.items || []).reduce((b, it) => b + (it.actions || []).length, 0), 0) + " actions");
