// v585 — Réintègre dans le site la page « Production ORC » renvoyée par le responsable production (kit modifié dans son Claude).
// Strict, comme l'import de Production atelier (V544) :
//  1. seules la page (DÉBUT PAGE / FIN PAGE) et les fichiers prodorc/… (entre leurs repères) sont repris ; le reste est ignoré ;
//  2. chaque fichier est contrôlé : imports permis (react, thème, NavIcon, autres fichiers de la page), rien qui touche au navigateur,
//     à la base ou à l'extérieur directement (tout passe par orcApi / api / ui), exports utilisés par le site gardés, kit à jour ;
//  3. après l'écriture, build et tests ; si l'un échoue, TOUS les fichiers d'avant sont remis.
// Usage : npm run import:orc -- "C:\chemin\ProdOrc-kit.jsx" [--dry] [--force]
const fs = require("fs"), path = require("path");
const { parse } = require("@babel/parser");
const { execSync } = require("child_process");
const L = require("./orc-kit-lib");

const MAX_FILE = 300000, MAX_ALL = 1500000;
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1").replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, m => /^["'`]https?:/.test(m) ? m : m.replace(/\b(window|document|fetch|eval)\b/g, "_"));
const GLOBALS = { window: "navigateur", document: "navigateur", globalThis: "navigateur", self: "navigateur", top: "navigateur", parent: "navigateur", opener: "navigateur", navigator: "navigateur",
  localStorage: "stockage du navigateur (ui.lsGet / ui.lsSet)", sessionStorage: "stockage du navigateur", indexedDB: "stockage du navigateur", caches: "stockage du navigateur",
  fetch: "appel extérieur", XMLHttpRequest: "appel extérieur", WebSocket: "appel extérieur", EventSource: "appel extérieur", importScripts: "appel extérieur",
  eval: "code exécuté à partir de texte", Function: "code exécuté à partir de texte", require: "require()", firebase: "accès direct à la base", process: "variables du serveur" };
const PROPS = { innerHTML: "HTML injecté ou lu", outerHTML: "HTML injecté ou lu", insertAdjacentHTML: "HTML injecté", createContextualFragment: "HTML injecté", postMessage: "message à une autre fenêtre", sendBeacon: "appel extérieur" };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const API_OK = { orcApi: ["put", "del", "get", "list"], api: ["put", "del", "setParams"] };
function astCheck(code, name) {
  const out = new Set(), add = m => out.add(name + " : interdit — " + m); let ast;
  try { ast = parse(code, { sourceType: "module", plugins: ["jsx"], errorRecovery: false }); } catch (e) { return [name + " : code illisible (" + e.message.split("\n")[0] + ")"]; }
  const declared = new Set(), walk = (n, f) => { if (!n || typeof n.type !== "string") return; f(n); for (const k of Object.keys(n)) { if (k === "loc" || k === "start" || k === "end") continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, f)); else if (v && typeof v.type === "string") walk(v, f); } };
  const pat = p => { if (!p) return; if (p.type === "Identifier") declared.add(p.name); else if (p.type === "ObjectPattern") p.properties.forEach(q => pat(q.value || q.argument)); else if (p.type === "ArrayPattern") p.elements.forEach(pat); else if (p.type === "AssignmentPattern") pat(p.left); else if (p.type === "RestElement") pat(p.argument); };
  walk(ast.program, n => { if (n.type === "VariableDeclarator") pat(n.id); else if (/Function/.test(n.type)) { if (n.id) declared.add(n.id.name); (n.params || []).forEach(pat); } else if (n.type === "CatchClause") pat(n.param); else if (n.type === "ImportSpecifier" || n.type === "ImportDefaultSpecifier" || n.type === "ImportNamespaceSpecifier") declared.add(n.local.name); else if (n.type === "ClassDeclaration" && n.id) declared.add(n.id.name); });
  const parents = new Map(); walk(ast.program, n => { for (const k of Object.keys(n)) { const v = n[k]; (Array.isArray(v) ? v : [v]).forEach(x => { if (x && typeof x.type === "string") parents.set(x, { n, k }); }); } });
  walk(ast.program, n => {
    if (n.type === "Identifier" && has(GLOBALS, n.name) && !declared.has(n.name)) { const P = parents.get(n);
      const isKey = P && ((P.n.type === "MemberExpression" || P.n.type === "OptionalMemberExpression") && P.k === "property" && !P.n.computed || (P.n.type === "ObjectProperty" || P.n.type === "ObjectMethod") && P.k === "key" && !P.n.computed || P.n.type === "ClassMethod" && P.k === "key");
      if (!isKey) add(GLOBALS[n.name] + " (« " + n.name + " »)"); }
    if ((n.type === "MemberExpression" || n.type === "OptionalMemberExpression")) { const prop = !n.computed && n.property.type === "Identifier" ? n.property.name : n.property.type === "StringLiteral" ? n.property.value : null;
      if (prop && has(PROPS, prop)) add(PROPS[prop] + " (« ." + prop + " »)");
      if (n.object.type === "Identifier" && has(API_OK, n.object.name) && !(prop && !n.computed && API_OK[n.object.name].includes(prop))) add("« " + n.object.name + " » : seulement " + API_OK[n.object.name].join(", ")); }
    if (n.type === "Import") add("import() dynamique");
    if (n.type === "JSXAttribute" && n.name && n.name.name === "dangerouslySetInnerHTML") add("HTML injecté (dangerouslySetInnerHTML)");
    if (n.type === "JSXOpeningElement" && n.name.type === "JSXIdentifier" && /^(script|iframe|object|embed)$/i.test(n.name.name)) add("balise " + n.name.name);
    if ((n.type === "StringLiteral" || n.type === "JSXText") && /https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(n.value)) add("adresse internet (aucune ressource extérieure)");
    if (n.type === "TemplateElement" && /https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(n.value.raw)) add("adresse internet (aucune ressource extérieure)");
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && /^(setTimeout|setInterval)$/.test(n.callee.name) && n.arguments[0] && /StringLiteral|TemplateLiteral/.test(n.arguments[0].type)) add("code exécuté à partir de texte (" + n.callee.name + ")");
  });
  return [...out];
}
const ALLOWED = [["react", null], ["../theme", null], ["../components/SharedUI", ["NavIcon"]]];
// noms des fichiers de la page utilisés par le site (hors src/prodorc) : ils doivent rester exportés
function siteNeeds() { const need = {}, walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name);
    if (e.isDirectory()) { if (p !== L.DIR && !/node_modules|build/.test(p)) walk(p); return; } if (!/\.js$/.test(e.name)) return;
    let src = L.nl(fs.readFileSync(p, "utf8")); if (p === L.PAGE) { const i = src.indexOf(L.START), j = src.indexOf(L.END); src = src.slice(0, i) + src.slice(j); }
    for (const m of src.matchAll(/import\s+(\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+"(?:\.\.?\/)+(?:src\/)?prodorc\/([A-Za-z0-9]+)"/g)) {
      const b = m[1].match(/^\{([^}]*)\}$/); if (b) b[1].split(",").map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach(n => { (need[m[2] + ".js"] = need[m[2] + ".js"] || new Set()).add(n); });
      else { const alias = m[1].split(/\s+as\s+/)[1]; for (const u of src.matchAll(new RegExp("\\b" + alias + "\\.([A-Za-z_$][\\w$]*)", "g"))) (need[m[2] + ".js"] = need[m[2] + ".js"] || new Set()).add(u[1]); } } });
  walk(path.join(L.ROOT, "src")); return need; }

function checkFile(name, text, known) {
  const errors = [], code = strip(text);
  if (text.length > MAX_FILE) errors.push(name + " : trop gros (" + Math.round(text.length / 1000) + " ko, 300 ko au plus)");
  errors.push(...astCheck(text, name));
  L.nl(text).split("\n").forEach(line => { const m = line.match(/^import\s+(.+?)\s+from\s+"([^"]+)"/); if (!m) { if (/^\s*import\b/.test(line)) errors.push(name + " : import non pris en charge : " + line.trim()); return; }
    const a = ALLOWED.find(x => x[0] === m[2]);
    if (a) { if (a[1]) (m[1].match(/\{([^}]*)\}/) || [, ""])[1].split(",").map(x => x.trim()).filter(Boolean).forEach(n => { if (!a[1].includes(n)) errors.push(name + " : « " + n + " » n'est pas fourni par le site (seulement " + a[1].join(", ") + ")"); }); return; }
    if (!/^\.\/[A-Za-z][A-Za-z0-9]*$/.test(m[2]) || !known.has(m[2].slice(2) + ".js")) errors.push(name + " : import refusé : " + m[2] + " (seulement react, ../theme, NavIcon et les fichiers de la page)"); });
  try { L.exportsOf(text, name); } catch (e) { errors.push(e.message.split("\n")[0]); }
  return errors;
}
function checkBody(body) {
  const errors = [], code = strip(body);
  errors.push(...astCheck(body, "page"));
  if (/^\s*import\b/m.test(code)) errors.push("page : pas d'import dans la page (les fichiers de la page sont fournis par le site)");
  if (/\bexport\s+default\b/.test(code)) errors.push("page : « export default » réservé à l'aperçu du kit");
  ["ProdOrc", "atelierRows", "ATELIER_ETATS"].forEach(n => { if (!new RegExp("export (const|function) " + n + "\\b").test(code)) errors.push("page : « " + n + " » doit rester exporté (utilisé par le site)"); });
  if (/\brows\s*\.\s*(push|pop|splice|shift|unshift|sort|reverse|fill|copyWithin)\s*\(/.test(code)) errors.push("page : le planning (« rows ») est en lecture seule ; copier d'abord (rows.slice())");
  return errors;
}
function sh(cmd, env) { try { return { ok: true, out: execSync(cmd, { cwd: L.ROOT, env: { ...process.env, ...env }, stdio: "pipe", maxBuffer: 64 * 1024 * 1024 }).toString() }; } catch (e) { return { ok: false, out: String((e.stdout || "") + (e.stderr || "")) }; } }

function run(file, dry, force) {
  if (!file || !fs.existsSync(file)) throw new Error("Fichier introuvable : " + file);
  const got = L.splitKit(fs.readFileSync(file, "utf8")), site = L.readSite(), errors = [], warns = [];
  if (!got.base) errors.push("Kit sans empreinte « Base du kit » : repartir du dernier kit envoyé");
  else if (got.base !== L.hashOf(site.body, site.files) && !force) errors.push("La page a changé dans le site depuis la fabrication de ce kit : fusionner à la main, ou --force pour écraser la version du site");
  const known = new Set(Object.keys(got.files)), total = got.body.length + Object.values(got.files).reduce((a, t) => a + t.length, 0);
  if (total > MAX_ALL) errors.push("Page trop grosse au total (" + Math.round(total / 1000) + " ko, 1 500 ko au plus)");
  Object.keys(site.files).forEach(f => { if (!known.has(f)) errors.push("prodorc/" + f + " manque dans le kit (retirer un fichier se fait dans le site, pas par le kit)"); });
  Object.keys(got.files).filter(f => !site.files[f]).forEach(f => { if (/test/i.test(f)) errors.push("prodorc/" + f + " : un fichier de test ne passe pas par le kit"); else warns.push("Nouveau fichier : prodorc/" + f); });
  errors.push(...checkBody(got.body)); Object.entries(got.files).forEach(([f, t]) => errors.push(...checkFile(f, t, known)));
  const need = siteNeeds(); Object.entries(need).forEach(([f, names]) => { if (!got.files[f]) return; let ex = []; try { ex = L.exportsOf(got.files[f], f).names; } catch (e) { return; }
    [...names].filter(n => !ex.includes(n)).forEach(n => errors.push("prodorc/" + f + " : « " + n + " » doit rester exporté (utilisé par le site)")); });
  const hex = s => new Set((s.match(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g) || []).map(x => x.toUpperCase()));
  Object.entries(got.files).forEach(([f, t]) => { const before = hex(site.files[f] || ""), added = [...hex(strip(t))].filter(x => !before.has(x)); if (added.length) warns.push("prodorc/" + f + " : couleurs codées en dur ajoutées (utiliser les jetons T) : " + added.join(", ")); });
  if (errors.length) { console.error("Refusé :\n- " + errors.join("\n- ")); process.exitCode = 1; return; }
  const changed = Object.keys(got.files).filter(f => got.files[f] !== site.files[f]), bodyChanged = got.body !== site.body;
  warns.forEach(w => console.log("Attention : " + w));
  if (!changed.length && !bodyChanged) { console.log("Aucun changement par rapport au site."); return; }
  console.log("Changé : " + [bodyChanged ? "page (ProdOrc.js)" : null, ...changed.map(f => "prodorc/" + f)].filter(Boolean).join(", "));
  if (dry) { console.log("(--dry : contrôles passés, rien n'est écrit)"); return; }
  const backup = {}, put = (p, t) => { backup[p] = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; fs.writeFileSync(p, backup[p] && backup[p].includes("\r\n") ? t.split("\n").join("\r\n") : t); };
  if (bodyChanged) { const raw = L.nl(fs.readFileSync(L.PAGE, "utf8")), i = raw.indexOf(L.START), j = raw.indexOf(L.END); put(L.PAGE, raw.slice(0, raw.indexOf("\n", i) + 1) + got.body + raw.slice(j)); }
  changed.forEach(f => put(path.join(L.DIR, f), got.files[f]));
  const restore = why => { Object.entries(backup).forEach(([p, t]) => { if (t === null) fs.unlinkSync(p); else fs.writeFileSync(p, t); }); console.error("Refusé : " + why + " Les fichiers d'avant sont remis."); process.exitCode = 1; };
  console.log("Écrit. Build en cours (1 à 3 min)…");
  const bld = sh("npm run build", { CI: "false" });
  if (!bld.ok || !/Compiled successfully/.test(bld.out)) { console.error(bld.out.split("\n").filter(l => /error|Error|Line \d|warning/i.test(l)).slice(0, 30).join("\n")); return restore("le build échoue ou a des avertissements."); }
  console.log("Build : Compiled successfully. Tests de la page…");
  const tst = sh("npx react-scripts test --watchAll=false src/prodorc src/prodOrc", { CI: "true" });
  if (!tst.ok) { console.error(tst.out.split("\n").filter(l => /✕|●|Expected|Received|Error/.test(l)).slice(0, 30).join("\n")); return restore("les tests de la page échouent."); }
  console.log("Tests : OK. Reste à faire : tous les tests, npm run check:contrast, vérifier la page (galerie : ?demo&page=prodatelier), committer, puis npm run kit:orc pour renvoyer la nouvelle base.");
}

if (require.main === module) { try { run(process.argv[2], process.argv.includes("--dry"), process.argv.includes("--force")); } catch (e) { console.error(e.message); process.exitCode = 1; } }
module.exports = { run, checkFile, checkBody };
