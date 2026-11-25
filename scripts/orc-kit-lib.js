// v585 — outils communs du kit « Production ORC » (scripts/orc-kit.js et scripts/orc-import.js).
// La page Production ORC = la partie de src/components/ProdOrc.js entre « DÉBUT PAGE » / « FIN PAGE » + les fichiers src/prodorc/*.js
// (hors tests). Le kit les met dans UN fichier ouvrable comme artifact React : chaque fichier y est recopié entre
// « // ===== FICHIER prodorc/x.js ===== » et « // ===== FIN FICHIER prodorc/x.js ===== », dans une fonction (pas de collision de noms),
// avec une transformation qui se défait exactement au retour :
//   import … from "react" / "../theme" / "../components/SharedUI"   →  //@kit: <ligne d'origine>   (fournis par le haut du kit)
//   import * as X from "./y"                                         →  const X = __m("y"); //@kit: <ligne d'origine>
//   import { a, b as c } from "./y"                                  →  const { a, b: c } = __m("y"); //@kit: <ligne d'origine>
//   export function / const / let / class                            →  /*@export*/function …
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { parse } = require("@babel/parser");

const ROOT = path.join(__dirname, "..");
const PAGE = path.join(ROOT, "src", "components", "ProdOrc.js"), DIR = path.join(ROOT, "src", "prodorc");
const START = "// ===== DÉBUT PAGE", END = "// ===== FIN PAGE =====";
const EXTERNAL = ["react", "../theme", "../components/SharedUI"];
const IMPORT_RE = /^import\s+(.+?)\s+from\s+"([^"]+)";?(.*)$/;
const fileHead = n => "// ===== FICHIER prodorc/" + n + " =====", fileEnd = n => "// ===== FIN FICHIER prodorc/" + n + " =====";
const modName = f => f.replace(/\.js$/, "");
const nl = s => s.replace(/\r\n/g, "\n");

// fichiers du kit (src/prodorc, hors tests), triés
const kitFiles = () => fs.readdirSync(DIR).filter(f => /^[A-Za-z][A-Za-z0-9]*\.js$/.test(f) && !/\.test\.js$/.test(f)).sort();
function pageBody(src) { const i = src.indexOf(START), j = src.indexOf(END); if (i < 0 || j < i) throw new Error("Repères DÉBUT PAGE / FIN PAGE introuvables dans ProdOrc.js");
  return src.slice(src.indexOf("\n", i) + 1, j).replace(/\s+$/, "") + "\n"; }
const hashOf = (body, files) => crypto.createHash("sha256").update(body + Object.keys(files).sort().map(k => "\n@@" + k + "\n" + files[k]).join("")).digest("hex").slice(0, 12);
const readSite = () => { const files = {}; kitFiles().forEach(f => { files[f] = nl(fs.readFileSync(path.join(DIR, f), "utf8")); }); return { body: pageBody(nl(fs.readFileSync(PAGE, "utf8"))), files }; };

// noms exportés d'un fichier (et positions des mots « export ») — erreur si une forme non prise en charge est utilisée
function exportsOf(code, name) {
  const ast = parse(code, { sourceType: "module", plugins: ["jsx"] }), names = [], at = [];
  ast.program.body.forEach(n => {
    if (n.type === "ExportDefaultDeclaration" || n.type === "ExportAllDeclaration") throw new Error(name + " : « export default » / « export * » non pris en charge dans le kit");
    if (n.type !== "ExportNamedDeclaration") return;
    if (!n.declaration || n.source) throw new Error(name + " : « export { … } » non pris en charge (écrire export devant la déclaration)");
    const d = n.declaration; at.push(n.start);
    if (d.type === "VariableDeclaration") d.declarations.forEach(x => { if (x.id.type !== "Identifier") throw new Error(name + " : export avec déstructuration non pris en charge"); names.push(x.id.name); });
    else names.push(d.id.name);
  });
  return { names, at };
}
// fichier du site → texte du kit
function toKit(code, name) {
  const { at } = exportsOf(code, name); let s = code;
  at.slice().sort((a, b) => b - a).forEach(p => { if (s.slice(p, p + 7) !== "export ") throw new Error(name + " : export inattendu"); s = s.slice(0, p) + "/*@export*/" + s.slice(p + 7); });
  const hooks = new Set();
  s = s.split("\n").map(line => { const m = line.match(IMPORT_RE); if (!m) return line;
    const [, what, from] = m;
    if (EXTERNAL.includes(from)) { (what.match(/\{([^}]*)\}/) || [, ""])[1].split(",").map(x => x.trim()).filter(Boolean).forEach(h => { if (from === "react") hooks.add(h); }); return "//@kit: " + line; }
    if (!/^\.\/[A-Za-z][A-Za-z0-9]*$/.test(from)) throw new Error(name + " : import non pris en charge : " + from);
    const mod = from.slice(2);
    if (/^\*\s+as\s+\w+$/.test(what)) return "const " + what.split(/\s+as\s+/)[1] + " = __m(" + JSON.stringify(mod) + "); //@kit: " + line;
    const b = what.match(/^\{([^}]*)\}$/); if (!b) throw new Error(name + " : forme d'import non prise en charge : " + line);
    return "const { " + b[1].split(",").map(x => x.trim()).filter(Boolean).map(x => x.replace(/\s+as\s+/, ": ")).join(", ") + " } = __m(" + JSON.stringify(mod) + "); //@kit: " + line; }).join("\n");
  return { text: s, hooks };
}
// texte du kit → fichier du site
const fromKit = text => text.split("\n").map(line => { const k = line.indexOf("//@kit: "); return k < 0 ? line : line.slice(k + 8); }).join("\n").split("/*@export*/").join("export ");
// lecture d'un kit renvoyé : partie page + fichiers
function splitKit(got) {
  got = nl(got); const i = got.indexOf(START), j = got.indexOf(END);
  if (i < 0 || j < i) throw new Error("Repères « " + START + " » / « " + END + " » absents : demander le fichier complet");
  const body = got.slice(got.indexOf("\n", i) + 1, j).replace(/\s+$/, "") + "\n", files = {};
  const re = /^\/\/ ===== FICHIER prodorc\/([A-Za-z][A-Za-z0-9]*\.js) =====$/gm; let m;
  while ((m = re.exec(got))) { const n = m[1], from = m.index + m[0].length + 1, to = got.indexOf("\n" + fileEnd(n), from);
    if (to < 0) throw new Error("Fin du fichier prodorc/" + n + " introuvable"); if (files[n]) throw new Error("prodorc/" + n + " présent deux fois"); files[n] = fromKit(got.slice(from, to + 1)); }
  return { body, files, base: (got.match(/Base du kit : ([0-9a-f]{12})/) || [])[1] || null };
}
// noms des modules kit importés par la page (en-tête de ProdOrc.js, partie du site) : fournis à la page dans le kit
function pageImports(src) { const out = []; nl(src).split("\n").forEach(line => { const m = line.match(IMPORT_RE); if (!m || !/^\.\.\/prodorc\//.test(m[2])) return;
  const b = m[1].match(/^\{([^}]*)\}$/); if (b) out.push({ mod: m[2].replace("../prodorc/", ""), names: b[1].split(",").map(x => x.trim()).filter(Boolean) }); }); return out; }

module.exports = { ROOT, PAGE, DIR, START, END, EXTERNAL, kitFiles, pageBody, hashOf, readSite, exportsOf, toKit, fromKit, splitKit, pageImports, fileHead, fileEnd, modName, nl };
