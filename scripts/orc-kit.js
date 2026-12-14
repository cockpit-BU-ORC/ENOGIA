// v585 — Kit « Production ORC » pour le Claude du responsable production (même principe que les kits Production turbines / Achats,
// mais la page tient en plusieurs fichiers). Fabrique UN fichier React (artifact claude.ai) : thème du site recopié, petits équivalents de
// PageHead / NavIcon, garde-fous d'enregistrement du site (prodAtelierSafe, prodOrcSafe recopiés), les fichiers src/prodorc/*.js (chacun
// entre ses repères), la page (entre DÉBUT PAGE / FIN PAGE) et un aperçu avec les données FICTIVES de src/prodorc/demoData.js.
// Les services du Cockpit (caméra, impression, QR, 3D, atelier 3D) sont remplacés dans l'aperçu par des équivalents simples ou absents.
// Usage : npm run kit:orc   → kit-orc/ProdOrc-kit.jsx + Consignes-pour-Claude.md + Marche-a-suivre.md (dossier hors dépôt)
const fs = require("fs"), path = require("path");
const L = require("./orc-kit-lib");
const { themeFor, SHARED } = require("./prodturb-kit");
const OUT = path.join(L.ROOT, "kit-orc");

const strip = f => fs.readFileSync(path.join(L.ROOT, "src", f), "utf8").replace(/\r\n/g, "\n").replace(/^import .*$/gm, "").replace(/^export (const|function|let) /gm, "$1 ");
function build() {
  const site = L.readSite(), names = Object.keys(site.files), hooks = new Set(["useEffect", "useMemo", "useRef", "useState", "useCallback"]);
  const mods = names.map(f => { const t = L.toKit(site.files[f], f); t.hooks.forEach(h => hooks.add(h)); const ex = L.exportsOf(site.files[f], f).names;
    return "__defs[" + JSON.stringify(L.modName(f)) + "] = () => {\n" + L.fileHead(f) + "\n" + t.text.replace(/\s+$/, "") + "\n" + L.fileEnd(f) + "\nreturn { " + ex.join(", ") + " };\n};\n"; }).join("\n");
  const pageSrc = fs.readFileSync(L.PAGE, "utf8"), provide = L.pageImports(pageSrc).map(x => "const { " + x.names.join(", ") + " } = __m(" + JSON.stringify(x.mod) + ");").join("\n");
  const theme = themeFor(site.body, path.join(L.ROOT, "src", "theme.js"));
  const version = (fs.readFileSync(path.join(L.ROOT, "src", "App.js"), "utf8").match(/APP_BUILD_VERSION\s*=\s*"([^"]+)"/) || [])[1] || "";
  const kit = `// Kit « Production ORC » — ENOGIA, BU ORC (site ${version || "planning"})
// Fichier unique à ouvrir comme artifact React dans Claude. On ne modifie QUE :
//   • la page, entre « ===== DÉBUT PAGE » et « ===== FIN PAGE ===== » ;
//   • les fichiers de la page, chacun entre « ===== FICHIER prodorc/… » et « ===== FIN FICHIER prodorc/… » (on peut en ajouter un).
// Le reste reproduit le site (thème, en-tête, icônes, garde-fous, services) pour l'aperçu : il est ignoré au retour.
// Dans les fichiers, les lignes terminées par « //@kit: … » et les mots « /*@export*/ » sont la forme kit des import / export : les garder.
// Base du kit : ${L.hashOf(site.body, site.files)} (ne pas modifier cette ligne)
import React, { ${[...hooks].sort().join(", ")} } from "react";

/* ---------- Thème du site (copie de src/theme.js — ne pas modifier) ---------- */
${theme}

${SHARED}/* ---------- Garde-fous d'enregistrement du site (copies de src/prodAtelierSafe.js et src/prodOrcSafe.js — ne pas modifier) ---------- */
${strip("prodAtelierSafe.js")}
const { safeOrc } = (() => {
${strip("prodOrcSafe.js")}
return { safeOrc };
})();

/* ---------- Fichiers de la page (src/prodorc) : chacun dans sa fonction, modifiables entre leurs repères ---------- */
const __defs = {}, __cache = {};
function __m(n) { if (!__defs[n]) throw new Error("Fichier de la page inconnu : prodorc/" + n + ".js"); if (!(n in __cache)) { __cache[n] = undefined; __cache[n] = __defs[n](); } return __cache[n]; }
${mods}
/* ---------- Ce que le site donne à la page (ne pas modifier) ---------- */
${provide}
${L.START} (à modifier) =====
${site.body}${L.END}

/* ---------- Aperçu du kit : données fictives, enregistrement en mémoire, services du Cockpit simplifiés (ne pas modifier) ---------- */
const kd = k => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const DEMO_ROWS = frozenRows([
  { pj: "PJ901", gamme: "180LTV3", etat: "MONTAGE", arrivee: kd(-12), debutProd: kd(-10), finProd: kd(14), tests: kd(16), testsFin: kd(22), depart: kd(30), banc: 1 },
  { pj: "PJ902", gamme: "100LTV3", etat: "ELEC", arrivee: kd(-25), debutProd: kd(-22), finProd: kd(3), tests: kd(5), testsFin: kd(10), depart: kd(18), banc: 2 },
  { pj: "PJ903", gamme: "40LTV2R", etat: "TESTS", arrivee: kd(-40), debutProd: kd(-38), finProd: kd(-6), tests: kd(-4), testsFin: kd(2), depart: kd(8), banc: 1 },
  { pj: "PJ905", gamme: "180LTV3", etat: "En fabrication", arrivee: kd(9), debutProd: kd(11), depart: kd(70) },
], r => ({ nomProjet: "Client " + r.pj.slice(-1), pays: "France" }));
const DEMO_DOC = { taches: { t1: { t: "Préparer le châssis du PJ905", pj: "PJ905", done: false, at: kd(-1) + "T08:00:00.000Z", by: "Exemple" } }, params: {} };
function Toasts({ list }) { return <div role="status" style={{ position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)", zIndex: 99, display: "flex", flexDirection: "column", gap: 6 }}>{list.map(t => <div key={t.id} style={{ background: T.navy900, color: T.onFill, borderRadius: 12, padding: "8px 14px", fontSize: 13, boxShadow: T.shadowCard }}>{t.message}{t.action && <button type="button" onClick={t.action.onClick} style={{ marginLeft: 10, border: "none", background: "transparent", color: T.onFill, textDecoration: "underline", cursor: "pointer" }}>{t.action.label}</button>}</div>)}</div>; }
export default function KitPreview() {
  const [dark, setDark] = useState(false), [owner, setOwner] = useState(true), [doc, setDoc] = useState(DEMO_DOC), [orc, setOrc] = useState(() => __m("demoData").makeDemoOrc()), [toasts, setToasts] = useState([]), [log, setLog] = useState("");
  setThemeMode(dark, "marine");
  const orcRef = useRef(orc); orcRef.current = orc; const mem = useRef({});
  const notify = (message, kind, action) => { const id = Math.random(); setToasts(t => [...t, { id, message: String(message), action }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500); };
  const refuse = e => { setLog("Refusé par le site : " + e); return false; };
  const api = { put: async (c, id, data) => { const r = safeItem(c, id, data); if (r.error) return refuse(r.error); setDoc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: r.value } })); return true; },
    del: async (c, id) => { const r = safeItem(c, id, null); if (r.error) return refuse(r.error); setDoc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; },
    setParams: async p => { const r = safeItem("params", null, p); if (r.error) return refuse(r.error); setDoc(o => ({ ...o, params: r.value })); return true; } };
  const orcApi = { put: async (c, id, v) => { const r = safeOrc(c, id, v); if (r.error) return refuse(r.error); setOrc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: r.value } })); return true; },
    del: async (c, id) => { setOrc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; },
    get: async (c, id) => (orcRef.current[c] || {})[id] || null, list: async c => orcRef.current[c] || {} };
  const ui = { confirm: async o => window.confirm((o.title || "") + (o.message ? "\\n\\n" + o.message : "")), notify, print: () => notify("Impression (aperçu du kit)"),
    lsGet: k => mem.current[k] || "", lsSet: (k, v) => { mem.current[k] = v; }, takeParam: () => null, link: p => "https://cockpit.exemple/?p=prodatelier&" + new URLSearchParams(p).toString(),
    copy: async () => true, downloadCsv: () => notify("Export CSV (aperçu du kit)"), download: () => notify("Téléchargement (aperçu du kit)"), downloadSvg: () => notify("Export SVG (aperçu du kit)"),
    compressImage: f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }),
    qrDataUrl: async () => "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="220" height="220" fill="#eee"/><text x="110" y="115" font-size="16" text-anchor="middle">QR (site)</text></svg>'),
    printBinLabels: async () => notify("Étiquettes (aperçu du kit)"), printMachineLabel: async () => notify("Étiquette machine (aperçu du kit)"), scanQR: async () => null,
    cellAt: (x, y) => { const el = document.elementFromPoint(x, y), c = el && el.closest("[data-cell]"); return c ? c.getAttribute("data-cell") : null; }, fullscreen: () => {},
    isPhone: () => !!(window.matchMedia && window.matchMedia("(max-width: 700px)").matches) }; // v850 (lot 9 téléphone)
  // non fournis dans l'aperçu (fournis par le site) : SerialScan (caméra, lecture du n° de série), Viewer3D (vue 3D), Atelier3D (atelier 3D)
  const tb = { border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "3px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.font };
  return (<div style={{ minHeight: "100vh", background: T.surface, color: T.ink900, fontFamily: T.font, padding: 16, boxSizing: "border-box" }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12, fontSize: 12, color: T.ink500 }}>
      <b style={{ color: T.ink700 }}>Aperçu du kit</b> · données fictives, rien n'est enregistré · caméra, 3D et atelier 3D seulement sur le site
      {log && <span role="alert" style={{ color: T.red600, fontWeight: 600 }}>{log}</span>}
      <span style={{ flex: 1 }} />
      <button type="button" style={tb} onClick={() => setDark(v => !v)}>{dark ? "Mode clair" : "Mode sombre"}</button>
      <button type="button" style={tb} onClick={() => setOwner(v => !v)}>{owner ? "Voir comme technicien" : "Voir comme responsable"}</button>
      <button type="button" style={tb} onClick={() => { setDoc(DEMO_DOC); setOrc(__m("demoData").makeDemoOrc()); setLog(""); }}>Réinitialiser les données</button>
    </div>
    <ProdOrc key={(dark ? "d" : "l") + owner} doc={doc} api={api} rows={DEMO_ROWS} canEdit owner={owner} me="Exemple" orc={orc} orcApi={orcApi} canFix={owner} ui={ui} meMail={owner ? "camille.durand@exemple.fr" : "lou.martin@exemple.fr"} />
    <Toasts list={toasts} />
  </div>);
}
`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "ProdOrc-kit.jsx"), kit);
  fs.copyFileSync(path.join(__dirname, "orc-consignes.md"), path.join(OUT, "Consignes-pour-Claude.md"));
  fs.copyFileSync(path.join(__dirname, "orc-marche-a-suivre.md"), path.join(OUT, "Marche-a-suivre.md"));
  return { lines: kit.split("\n").length, kb: Math.round(kit.length / 1024), files: names.length, out: OUT };
}

if (require.main === module) { const r = build(); console.log("Kit écrit dans " + r.out + " : ProdOrc-kit.jsx (" + r.files + " fichiers, " + r.lines + " lignes, " + r.kb + " Ko) + Consignes-pour-Claude.md + Marche-a-suivre.md"); }
module.exports = { build };
