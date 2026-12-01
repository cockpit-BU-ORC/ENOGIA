// v637 — Réintègre dans le site la page Onboarding RH renvoyée par le responsable RH (kit modifié dans son Claude).
// Prend ce qui est entre « ===== DÉBUT PAGE » et « ===== FIN PAGE ===== » du fichier reçu et le remet à la même place dans
// src/components/OnboardingRh.js. Contrôle strict avant d'écrire (règle V544), puis build et tests : en cas d'échec, l'ancienne
// page est remise telle quelle.
// Usage : npm run import:onboarding -- "C:\chemin\OnboardingRh-kit.jsx" [--dry] [--force]
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { pageBody, hashOf, START, END } = require("./prodturb-kit");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src", "components", "OnboardingRh.js");
const EXPORTS = ["OnboardingRh", "EMPTY_ONB", "PHASES", "RESPONSABLES", "CONTRATS", "PARCOURS_DEPART", "tachesOf", "tacheState", "etatArrivee"]; // utilisés par le site et ses tests
const COLLECTIONS = ["arrivees", "taches"];

const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
function check(body, cur) {
  const errors = [], warns = [], code = strip(body);
  if (/^\s*import\s/m.test(body) || /\brequire\s*\(/.test(code) || /\bimport\s*\(/.test(code)) errors.push("La partie renvoyée charge du code (import / require) : seules les dépendances du site sont permises (React, thème, PageHead, NavIcon).");
  if (!/export function OnboardingRh\s*\(/.test(body)) errors.push("Le composant « export function OnboardingRh(...) » est introuvable.");
  EXPORTS.forEach(n => { if (!new RegExp("export (const|function) " + n + "\\b").test(body)) errors.push("« " + n + " » doit rester exporté (utilisé par le site et ses tests)."); });
  if (/window\.claude|localStorage|sessionStorage|indexedDB|document\.cookie/.test(code)) errors.push("La page enregistre ailleurs que par « api » (stockage du navigateur, window.claude) : refusé, les données RH ne passent que par api.put / api.del / api.setParams.");
  if (/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|new Image\s*\(/.test(code)) errors.push("La page appelle un site extérieur (fetch, adresse http, image distante) : refusé, aucune donnée RH ne sort du Cockpit.");
  if (/dangerouslySetInnerHTML|\.innerHTML|document\.write|\beval\s*\(|new Function\s*\(/.test(code)) errors.push("La page écrit du HTML brut ou exécute du texte (innerHTML, eval…) : refusé.");
  if (/api\.setAccess|["']access["']\s*,/.test(code)) errors.push("La page écrit la liste « access » : elle est réglée par le site (propriétaire) seulement.");
  ["api.put", "api.del"].forEach(n => { if (!body.includes(n)) warns.push("« " + n + " » n'est plus utilisé : vérifier l'enregistrement."); });
  const hex = s => new Set((s.match(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g) || []).map(x => x.toUpperCase()));
  const before = hex(cur), added = [...hex(body)].filter(x => !before.has(x));
  if (added.length) warns.push("Couleurs codées en dur ajoutées (à remplacer par les jetons du thème T) : " + added.join(", "));
  const used = new Set((code.match(/api\.(?:put|del)\(\s*["']([a-zA-Z]+)["']/g) || []).map(x => x.match(/["']([a-zA-Z]+)["']/)[1]));
  const extra = [...used].filter(c => !COLLECTIONS.includes(c));
  if (extra.length) warns.push("Nouvelles collections de données : " + extra.join(", ") + " (même document planning/onboarding, mêmes droits : à savoir).");
  return { errors, warns };
}

function run(file, dry) {
  if (!file || !fs.existsSync(file)) throw new Error("Fichier introuvable : " + file);
  const got = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (got.indexOf(START) < 0 || got.indexOf(END) < 0) throw new Error("Repères « " + START + " » / « " + END + " » absents du fichier reçu : demander le fichier complet.");
  const body = pageBody(got);
  const raw = fs.readFileSync(SRC, "utf8"), cur = raw.replace(/\r\n/g, "\n");
  const i = cur.indexOf(START), j = cur.indexOf(END);
  const head = cur.slice(0, cur.indexOf("\n", i) + 1), oldBody = cur.slice(cur.indexOf("\n", i) + 1, j);
  const { errors, warns } = check(body, oldBody);
  const base = (got.match(/Base du kit : ([0-9a-f]{12})/) || [])[1];
  if (!base) warns.push("Kit sans empreinte : vérifier que les changements faits côté site depuis ne sont pas perdus.");
  else if (base !== hashOf(oldBody) && !process.argv.includes("--force")) errors.push("La page a changé dans le site depuis la fabrication de ce kit. Fusionner à la main avec la version actuelle, ou --force pour écraser la version du site.");
  if (errors.length) { console.error("Refusé :\n- " + errors.join("\n- ")); process.exitCode = 1; return; }
  const next = head + body + END + "\n";
  const a = oldBody.split("\n"), b = body.split("\n"); const sa = new Set(a), sb = new Set(b);
  console.log("Lignes : " + a.length + " → " + b.length + " (" + b.filter(x => !sa.has(x)).length + " ajoutées ou modifiées, " + a.filter(x => !sb.has(x)).length + " retirées ou modifiées)");
  warns.forEach(w => console.log("Attention : " + w));
  if (next.replace(/\s+$/, "") === cur.replace(/\s+$/, "")) { console.log("Aucun changement par rapport au site."); return; }
  if (dry) { console.log("(--dry : rien n'est écrit)"); return; }
  fs.writeFileSync(SRC, raw.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next);
  try {
    console.log("Build…"); execSync("npm run build", { cwd: ROOT, stdio: "inherit", env: { ...process.env, CI: "false" } });
    console.log("Tests de la page…"); execSync("npx react-scripts test --watchAll=false src/onboarding", { cwd: ROOT, stdio: "inherit", env: { ...process.env, CI: "true" } });
  } catch (e) {
    fs.writeFileSync(SRC, raw);
    console.error("Échec du build ou des tests : l'ancienne page est remise. Rien n'a changé dans le site.");
    process.exitCode = 1; return;
  }
  console.log("Écrit : " + path.relative(ROOT, SRC) + " — build et tests de la page passés. Lancer ensuite tous les tests et le contraste, puis npm run kit:onboarding pour lui renvoyer la nouvelle base.");
}

if (require.main === module) {
  try { run(process.argv[2], process.argv.includes("--dry")); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { run, check };
