// v544 — Kit « Production atelier » pour le Claude d'une autre personne (même principe que les kits Production turbines et Achats).
// Fabrique un seul fichier React (artifact claude.ai) : le thème du site (theme.js recopié), de petits équivalents de PageHead /
// NavIcon, la page telle qu'elle est dans le site (entre les repères DÉBUT PAGE / FIN PAGE) et un aperçu avec des données
// d'exemple fictives (aucune vraie donnée : le fichier sort de l'entreprise). L'aperçu applique les mêmes garde-fous
// d'enregistrement que le site (src/prodAtelierSafe.js recopié) et le même planning en lecture seule (gelé).
// Usage : npm run kit:production   → kit-production/ProdAtelier-kit.jsx + Consignes-pour-Claude.md + Marche-a-suivre.md
const fs = require("fs");
const path = require("path");
const { pageBody, hashOf, themeFor, START, END, SHARED } = require("./prodturb-kit");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src", "components", "ProdAtelier.js");
const SAFE = path.join(ROOT, "src", "prodAtelierSafe.js");
const THEME = path.join(ROOT, "src", "theme.js");
const OUT = path.join(ROOT, "kit-production");

function build() {
  const body = pageBody(fs.readFileSync(SRC, "utf8"));
  const theme = themeFor(body, THEME);
  const safe = fs.readFileSync(SAFE, "utf8").replace(/^export (const|function) /gm, "$1 ");
  const version = (fs.readFileSync(path.join(ROOT, "src", "App.js"), "utf8").match(/APP_BUILD_VERSION\s*=\s*"([^"]+)"/) || [])[1] || "";
  const kit = `// Kit « Production atelier » — ENOGIA, BU ORC (site ${version || "planning"})
// Fichier unique à ouvrir comme artifact React dans Claude. NE MODIFIER QUE ce qui est entre les repères
// « ===== DÉBUT PAGE » et « ===== FIN PAGE ===== » : le reste reproduit le site (thème, en-tête, icônes, garde-fous) pour l'aperçu.
// Tout ce qui est hors des repères est ignoré au retour : le modifier ne sert à rien.
// Base du kit : ${hashOf(body)} (ne pas modifier cette ligne)
import React, { useEffect, useMemo, useRef, useState } from "react";

/* ---------- Thème du site (copie de src/theme.js — ne pas modifier) ---------- */
${theme}

${SHARED}/* ---------- Garde-fous d'enregistrement du site (copie de src/prodAtelierSafe.js — ne pas modifier) ---------- */
${safe}
${START} (à modifier) =====
${body}${END}

/* ---------- Aperçu du kit : données d'exemple fictives, enregistrement en mémoire (ne pas modifier) ---------- */
const kd = k => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
// Planning (lecture seule dans le site, gelé ici aussi) : PJ fictifs
const DEMO_ROWS = frozenRows([
  { pj: "PJ901", gamme: "180LTV3", etat: "MONTAGE", arrivee: kd(-12), debutProd: kd(-10), finProd: kd(14), tests: kd(16), testsFin: kd(22), depart: kd(30), banc: 1 },
  { pj: "PJ902", gamme: "100LTV3", etat: "ELEC", arrivee: kd(-25), debutProd: kd(-22), finProd: kd(3), tests: kd(5), testsFin: kd(10), depart: kd(18), banc: 2 },
  { pj: "PJ903", gamme: "40LTV2R", etat: "TESTS", arrivee: kd(-40), debutProd: kd(-38), finProd: kd(-6), tests: kd(-4), testsFin: kd(2), depart: kd(8), banc: 1 },
  { pj: "PJ904", gamme: "180MTV3", etat: "PACKAGING", arrivee: kd(-50), depart: kd(3) },
  { pj: "PJ905", gamme: "180LTV3", etat: "En fabrication", arrivee: kd(9), debutProd: kd(11), depart: kd(70) },
  { pj: "PJ906", gamme: "100LTV3", etat: "NOT ORDERED", arrivee: kd(30), depart: kd(95) },
  { pj: "PJ899", gamme: "40LTV2R", etat: "SHIPPED", arrivee: kd(-90), depart: kd(-20) },
], r => ({ nomProjet: "Client " + r.pj.slice(-1), pays: "France" }));
const DEMO = { taches: { t1: { t: "Préparer le châssis du PJ905", pj: "PJ905", done: false, at: kd(-1) + "T08:00:00.000Z", by: "Exemple" }, t2: { t: "Contrôle du câblage", pj: "PJ902", done: true, at: kd(-3) + "T08:00:00.000Z", by: "Exemple" } }, params: {} };
export default function KitPreview() {
  const [dark, setDark] = useState(false), [edit, setEdit] = useState(true), [doc, setDoc] = useState(DEMO), [log, setLog] = useState("");
  setThemeMode(dark, "marine");
  const refuse = e => { setLog("Refusé par le site : " + e); return false; };
  const api = {
    put: async (c, id, data) => { const r = safeItem(c, id, data); if (r.error) return refuse(r.error); setDoc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: r.value } })); setLog(""); return true; },
    del: async (c, id) => { const r = safeItem(c, id, null); if (r.error) return refuse(r.error); setDoc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; },
    setParams: async p => { const r = safeItem("params", null, p); if (r.error) return refuse(r.error); setDoc(o => ({ ...o, params: r.value })); return true; },
  };
  const tb = { border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "3px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.font };
  return (<div style={{ minHeight: "100vh", background: T.surface, color: T.ink900, fontFamily: T.font, padding: 16, boxSizing: "border-box" }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12, fontSize: 12, color: T.ink500 }}>
      <b style={{ color: T.ink700 }}>Aperçu du kit</b> · données d'exemple fictives, rien n'est enregistré
      {log && <span role="alert" style={{ color: T.red600, fontWeight: 600 }}>{log}</span>}
      <span style={{ flex: 1 }} />
      <button type="button" style={tb} onClick={() => setDark(v => !v)}>{dark ? "Mode clair" : "Mode sombre"}</button>
      <button type="button" style={tb} onClick={() => setEdit(v => !v)}>{edit ? "Voir en lecture seule" : "Voir avec modification"}</button>
      <button type="button" style={tb} onClick={() => setDoc(DEMO)}>Réinitialiser les données</button>
    </div>
    <ProdAtelier key={dark ? "d" : "l"} doc={doc} api={api} rows={DEMO_ROWS} canEdit={edit} owner={false} me="Exemple" />
  </div>);
}
`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "ProdAtelier-kit.jsx"), kit);
  fs.copyFileSync(path.join(__dirname, "prodatelier-consignes.md"), path.join(OUT, "Consignes-pour-Claude.md"));
  fs.copyFileSync(path.join(__dirname, "prodatelier-marche-a-suivre.md"), path.join(OUT, "Marche-a-suivre.md"));
  return { lines: kit.split("\n").length, out: OUT };
}

if (require.main === module) {
  const r = build();
  console.log("Kit écrit dans " + r.out + " (" + r.lines + " lignes) : ProdAtelier-kit.jsx + Consignes-pour-Claude.md + Marche-a-suivre.md");
}
module.exports = { build };
