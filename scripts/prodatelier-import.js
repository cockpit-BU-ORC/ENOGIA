// v544 — Réintègre dans le site la page « Production atelier » renvoyée par le responsable production (kit modifié dans son Claude).
// Plus strict que les autres kits (demandé : « que ça le bloque pour rien casser sur le site ») :
//  1. seule la partie entre « ===== DÉBUT PAGE » et « ===== FIN PAGE ===== » est reprise ; le reste du fichier reçu est ignoré ;
//  2. refus de tout ce qui sort du cadre : import / require, accès au navigateur (window, document, stockage), appels extérieurs,
//     HTML injecté, eval, Firebase, autre chose que api.put / api.del / api.setParams, exports du site retirés, kit périmé ;
//  3. après l'écriture, le build et les tests sont lancés ; si l'un échoue, l'ancienne page est remise telle quelle.
// Usage : npm run import:production -- "C:\chemin\ProdAtelier-kit.jsx" [--dry] [--force]
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { pageBody, hashOf, START, END } = require("./prodturb-kit");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src", "components", "ProdAtelier.js");
const EXPORTS = ["ProdAtelier", "atelierRows", "ATELIER_ETATS"]; // utilisés par le site et ses tests (src/prodAtelier.test.js)
const MAX = 400000;
const FORBIDDEN = [
  [/^\s*import[\s{(]/m, "« import » : la page n'utilise que ce que le site lui donne (React, T, FZF, PageHead, NavIcon)"],
  [/\bimport\s*\(/, "import() dynamique"],
  [/\brequire\s*\(/, "require()"],
  [/\bexport\s+default\b/, "« export default » (réservé à l'aperçu du kit)"],
  [/\b(window|document|globalThis|self|top|parent|opener)\s*\./, "accès direct au navigateur (window., document.…)"],
  [/\b(localStorage|sessionStorage|indexedDB|caches)\b/, "stockage du navigateur"],
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|postMessage)\b/, "appel extérieur ou message à une autre fenêtre"],
  [/https?:\/\//, "adresse internet (aucune ressource extérieure)"],
  [/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/, "HTML injecté"],
  [/\beval\s*\(|\bnew\s+Function\b|\bFunction\s*\(/, "code exécuté à partir de texte (eval, Function)"],
  [/\b(firebase|firestore|getFirestore|onSnapshot|setDoc|updateDoc)\b/i, "accès direct à la base (tout passe par « api »)"],
  [/\bprocess\.env\b/, "variables du serveur"],
  [/<\s*(script|iframe|object|embed)\b/i, "balise script / iframe / object"],
  [/\bapi\s*\.\s*(?!put\b|del\b|setParams\b)[A-Za-z_$]+/, "fonction de « api » inconnue (seulement put, del, setParams)"],
  [/\bapi\s*\[/, "accès à « api » par crochets"],
  [/\b(access|updatedAt|updatedBy)\s*:/, "clé réservée au site (access, updatedAt, updatedBy)"],
];
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");

function check(body, cur) {
  const errors = [], warns = [], code = strip(body);
  if (body.length > MAX) errors.push("Page trop grosse (" + Math.round(body.length / 1000) + " ko, 400 ko au plus) : la découper ou alléger les données d'exemple.");
  FORBIDDEN.forEach(([re, why]) => { if (re.test(code)) errors.push("Interdit : " + why + "."); });
  if (!/export function ProdAtelier\s*\(/.test(code)) errors.push("Le composant « export function ProdAtelier(...) » est introuvable.");
  EXPORTS.forEach(n => { if (!new RegExp("export (const|function) " + n + "\\b").test(code)) errors.push("« " + n + " » doit rester exporté (utilisé par le site et ses tests)."); });
  if (/\brows\s*\.\s*(push|pop|splice|shift|unshift|sort|reverse|fill|copyWithin)\s*\(/.test(code)) errors.push("La page modifie le planning (« rows ») : il est en lecture seule ; copier d'abord (rows.slice()).");
  if (/\b(doc)\s*\.\s*[A-Za-z_$]+\s*(\[[^\]]*\])?\s*=[^=]/.test(code)) errors.push("La page modifie « doc » directement : enregistrer par api.put / api.del / api.setParams.");
  const hex = s => new Set((s.match(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g) || []).map(x => x.toUpperCase()));
  const before = hex(cur), added = [...hex(code)].filter(x => !before.has(x));
  if (added.length) warns.push("Couleurs codées en dur ajoutées (à remplacer par les jetons du thème T) : " + added.join(", "));
  const used = new Set((code.match(/api\.(?:put|del)\(\s*["']([A-Za-z0-9]+)["']/g) || []).map(x => x.match(/["']([A-Za-z0-9]+)["']/)[1]));
  if (used.size) warns.push("Collections écrites : " + [...used].join(", ") + " (document planning/prodAtelier seulement).");
  return { errors, warns };
}

function sh(cmd, env) { try { return { ok: true, out: execSync(cmd, { cwd: ROOT, env: { ...process.env, ...env }, stdio: "pipe", maxBuffer: 64 * 1024 * 1024 }).toString() }; } catch (e) { return { ok: false, out: String((e.stdout || "") + (e.stderr || "")) }; } }

function run(file, dry) {
  if (!file || !fs.existsSync(file)) throw new Error("Fichier introuvable : " + file);
  const got = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (got.indexOf(START) < 0 || got.indexOf(END) < 0) throw new Error("Repères « " + START + " » / « " + END + " » absents du fichier reçu : demander le fichier complet.");
  const body = pageBody(got);
  const raw = fs.readFileSync(SRC, "utf8"), cur = raw.replace(/\r\n/g, "\n");
  const i = cur.indexOf(START), j = cur.indexOf(END);
  const head = cur.slice(0, cur.indexOf("\n", i) + 1), oldBody = cur.slice(cur.indexOf("\n", i) + 1, j), tail = cur.slice(j);
  const { errors, warns } = check(body, oldBody);
  const base = (got.match(/Base du kit : ([0-9a-f]{12})/) || [])[1];
  if (!base) errors.push("Kit sans empreinte « Base du kit » : repartir du dernier kit envoyé.");
  else if (base !== hashOf(oldBody) && !process.argv.includes("--force")) errors.push("La page a changé dans le site depuis la fabrication de ce kit. Fusionner à la main avec la version actuelle, ou --force pour écraser la version du site.");
  if (errors.length) { console.error("Refusé :\n- " + errors.join("\n- ")); process.exitCode = 1; return; }
  const next = head + body + tail;
  const a = oldBody.split("\n"), b = body.split("\n"), sa = new Set(a), sb = new Set(b);
  console.log("Lignes : " + a.length + " → " + b.length + " (" + b.filter(x => !sa.has(x)).length + " ajoutées ou modifiées, " + a.filter(x => !sb.has(x)).length + " retirées ou modifiées)");
  warns.forEach(w => console.log("Attention : " + w));
  if (next.replace(/\s+$/, "") === cur.replace(/\s+$/, "")) { console.log("Aucun changement par rapport au site."); return; }
  if (dry) { console.log("(--dry : contrôles passés, rien n'est écrit)"); return; }
  fs.writeFileSync(SRC, raw.includes("\r\n") ? next.split("\n").join("\r\n") : next);
  console.log("Écrit : " + path.relative(ROOT, SRC) + ". Build en cours (1 à 3 min)…");
  const restore = why => { fs.writeFileSync(SRC, raw); console.error("Refusé : " + why + " L'ancienne page est remise."); process.exitCode = 1; };
  const bld = sh("npm run build", { CI: "false" });
  if (!bld.ok || !/Compiled successfully/.test(bld.out)) { console.error(bld.out.split("\n").filter(l => /error|Error|Line \d|warning/i.test(l)).slice(0, 30).join("\n")); return restore("le build échoue ou a des avertissements."); }
  console.log("Build : Compiled successfully. Tests de la page…");
  const tst = sh("npx react-scripts test --watchAll=false src/prodAtelier", { CI: "true" });
  if (!tst.ok) { console.error(tst.out.split("\n").filter(l => /✕|●|Expected|Received|Error/.test(l)).slice(0, 30).join("\n")); return restore("les tests de la page échouent."); }
  console.log("Tests : OK. Reste à faire : tous les tests, npm run check:contrast, vérifier la page (galerie : ?demo&page=prodatelier), committer, puis npm run kit:production pour renvoyer la nouvelle base.");
}

if (require.main === module) {
  try { run(process.argv[2], process.argv.includes("--dry")); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { run, check };
