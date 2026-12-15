// v435 : npm run check:audit — rejoue l'audit d'écran de la V433 sur la galerie (npm start doit tourner).
// Sort en erreur s'il reste une erreur JavaScript, un texte sous le contraste requis ou une page qui déborde sur ordinateur.
// Options : node scripts/audit/run.js [configurations] [pages]   ex. node scripts/audit/run.js dl,pl sav,table
const { spawnSync } = require("child_process"), fs = require("fs"), path = require("path");
const demo = fs.readFileSync(path.join("src", "demo", "demoPages.js"), "utf8") + fs.readFileSync(path.join("src", "demo", "demoExtra.js"), "utf8");
const all = [...demo.matchAll(/\{ id: "([a-z0-9-]+)", label:/g)].map(m => m[1]).filter(id => !/^(login|cash-full|rep-)/.test(id)); // pages en cadre : mesurées à part
const cfgs = (process.argv[2] || "dl,dd,tl,pl,pd").split(","), pages = process.argv[3] ? process.argv[3].split(",") : all;
const out = path.join(process.cwd(), "audit-out");
for (const c of cfgs) { console.log("— " + c + " : " + pages.length + " pages"); const r = spawnSync(process.execPath, [path.join(__dirname, "crawl.js"), pages.join(","), c], { stdio: ["ignore", "ignore", "inherit"] }); if (r.status) { console.error("Parcours interrompu (" + c + ") : le site tourne-t-il sur http://localhost:3000 ?"); process.exit(2); } }
const NOM = { dl: "ordinateur clair", dd: "ordinateur sombre", tl: "tablette", pl: "téléphone clair", pd: "téléphone sombre", ll: "téléphone couché" };
let bad = 0; const lignes = [];
for (const c of cfgs) { const R = JSON.parse(fs.readFileSync(path.join(out, "mesures-" + c + ".json"), "utf8")).filter(x => x.m && !x.m.none);
  const t = { etats: R.length, erreurs: 0, contraste: 0, debord: 0, petits: 0, cibles: 0, titres: 0 }; const ex = [];
  for (const x of R) { t.erreurs += x.errs.length; t.contraste += x.m.low; t.petits += x.m.small; t.cibles += x.m.tgt; t.titres += x.m.heads.length; const d = x.m.docW > x.m.vw + 1; if (d) t.debord++;
    if (x.errs.length) ex.push("erreur · " + x.page + (x.tab ? " › " + x.tab : "") + " · " + x.errs[0].slice(0, 90));
    if (x.m.low) ex.push("contraste · " + x.page + (x.tab ? " › " + x.tab : "") + " · " + x.m.lowS[0]);
    if (x.m.tall && x.m.tall.length) ex.push("hauteur · " + x.page + (x.tab ? " › " + x.tab : "") + " · " + x.m.tall[0]);
    if (x.m.box && (x.m.box.out || x.m.box.hscroll)) { t.pops = (t.pops || 0) + 1; ex.push("fenêtre · " + x.page + " › " + x.tab + " · " + (x.m.box.out ? "sort de l'écran (" + x.m.box.l + "–" + x.m.box.r + " × " + x.m.box.t + "–" + x.m.box.b + " pour " + x.m.box.vw + " × " + x.m.box.vh + ")" : "défile de côté")); }
    if (d) ex.push("déborde · " + x.page + (x.tab ? " › " + x.tab : "") + " · " + x.m.docW + " px pour " + x.m.vw); }
  lignes.push([NOM[c] || c, t]); if (t.erreurs || t.contraste || ((c === "dl" || c === "dd") && t.debord)) bad++;
  console.log("\n" + (NOM[c] || c) + " — " + t.etats + " états : " + t.erreurs + " erreur(s), " + t.contraste + " texte(s) sous le contraste, " + t.debord + " état(s) qui débordent, " + t.petits + " texte(s) sous 12 px, " + t.cibles + " cible(s) trop petite(s), " + t.titres + " saut(s) de titre");
  [...new Set(ex)].slice(0, 40).forEach(e => console.log("   " + e)); }
console.log("\nCaptures et mesures : " + out);
process.exit(bad ? 1 : 0);
