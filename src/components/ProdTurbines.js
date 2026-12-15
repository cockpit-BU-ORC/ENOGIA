// v226 (demandé : « une nouvelle page, disponible uniquement au directeur de production turbines et à moi ; intégrer son .md en
// gardant tout le design du site ») : reprise de l'outil « Production turbines » du directeur (artifact claude.ai) dans le site —
// Accueil (turbines prêtes, testées sans roue, stocks de roues et d'injecteurs, dates prévisionnelles), Planning (pièces : appro,
// contrôle qualité, non-conformités ; tableau des turbines et des arbres, glisser une carte sur sa ligne pour changer d'étape),
// Stocks roues & injecteurs, Gamme & durées (+ accès, propriétaire). Mêmes règles de calcul que l'original : jours ouvrés
// (lundi–vendredi), durées de la gamme moins le temps déjà passé, un arbre « Disponible » requis pour l'assemblage (affecté
// automatiquement, le premier carter terminé prend le premier arbre prêt), une roue requise pour le banc avec roue.
// Données : document Firestore planning/prodTurbines (préfixe beta_ en bêta), une entrée par élément (écritures fusionnées).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZF, stageSoft, alertSoft } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";

// ===== DÉBUT PAGE (kit Jérémie : tout ce qui suit jusqu’à FIN PAGE est échangé avec son Claude — scripts/prodturb-kit.js / prodturb-import.js) =====

// v594 (demandé : « mets les filtres de colonne … dans les kits ») : filtre par colonne, version kit (sans portail ni document) —
// const fc = useColF(lignes, { col: ligne => valeur }) ; <FTh label col fc style /> dans l'en-tête ; <FBar fc labels /> au-dessus du
// tableau (valeurs de la colonne ouverte, cases à cocher, puis filtres actifs). fc.rows = lignes filtrées ; une valeur liste compte pour chacune.
const CF_EMPTY = "—";
const cfVals = (g, r) => { const v = g(r), L = (Array.isArray(v) ? v : [v]).map(x => (x == null || x === "" ? CF_EMPTY : String(x))); return L.length ? L : [CF_EMPTY]; };
function useColF(rows, getters, sortBy) {
  const [f, setF] = useState({}), [open, setOpen] = useState(null), [q, setQ] = useState(""), [sort, setSortS] = useState({ col: null, dir: null });
  const keep = (r, skip) => Object.keys(f).every(k => k === skip || !getters[k] || cfVals(getters[k], r).some(v => f[k].includes(v)));
  const options = col => { const g = getters[col], n = new Map(); if (!g) return [];
    rows.filter(r => keep(r, col)).forEach(r => cfVals(g, r).forEach(v => n.set(v, (n.get(v) || 0) + 1))); (f[col] || []).forEach(v => { if (!n.has(v)) n.set(v, 0); });
    return [...n.entries()].sort((a, b) => (a[0] === CF_EMPTY) - (b[0] === CF_EMPTY) || a[0].localeCompare(b[0], "fr", { numeric: true })); };
  const setCol = (col, vals) => setF(o => { const x = { ...o }; if (vals && vals.length) x[col] = vals; else delete x[col]; return x; });
  // v595 (demandé : « on doit pouvoir trier en cliquant sur le nom de la colonne ») : tri au clic — croissant, décroissant, ordre d'origine ; vides en bas
  const keyOf = col => { const g = (sortBy && sortBy[col]) || getters[col]; return g ? r => { const v = g(r); return Array.isArray(v) ? v.join(", ") : v; } : null; };
  const kf = sort.col && sort.dir ? keyOf(sort.col) : null, emptyV = v => v == null || v === "";
  const cmp = (a, b) => (emptyV(a) || emptyV(b) ? emptyV(a) - emptyV(b) : typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" }));
  const filt = rows.filter(r => keep(r)), out = kf ? filt.map((r, i) => [r, kf(r), i]).sort((a, b) => { const c = cmp(a[1], b[1]); return (emptyV(a[1]) || emptyV(b[1]) ? c : sort.dir === "desc" ? -c : c) || a[2] - b[2]; }).map(x => x[0]) : filt;
  const setSort = col => setSortS(s => (s.col !== col ? { col, dir: "asc" } : s.dir === "asc" ? { col, dir: "desc" } : { col: null, dir: null }));
  return { rows: out, f, options, setCol, clear: () => setF({}), active: Object.keys(f).length, open, setOpen: c => { setOpen(c); setQ(""); }, q, setQ, sort, setSort, canSort: col => !!keyOf(col) };
}
// bouton ⏷ d'une colonne (dans un en-tête : FTh ; ailleurs, avec son libellé : FBtn)
function FBtn({ label, col, fc, bare }) {
  const n = (fc.f[col] || []).length, on = fc.open === col;
  return <button type="button" onClick={() => fc.setOpen(on ? null : col)} aria-expanded={on} aria-label={"Filtrer la colonne " + label + (n ? " (" + n + " choisi" + (n > 1 ? "s" : "") + ")" : "")} title={"Filtrer : " + label}
    style={{ border: "none", borderRadius: 6, minWidth: 24, minHeight: 24, padding: "0 4px", cursor: "pointer", font: "inherit", fontSize: 12, background: n || on ? T.teal100 : "transparent", color: n || on ? T.teal600 : T.ink500, position: "relative" }}>{bare ? "" : label + " "}⏷{n ? " " + n : ""}</button>;
}
function FBar({ fc, labels }) {
  if (!fc.active && !fc.open) return null;
  const col = fc.open, sel = (col && fc.f[col]) || [], opts = col ? fc.options(col) : [], shown = opts.filter(([v]) => !fc.q || v.toLowerCase().includes(fc.q.toLowerCase()));
  const chip = { border: "1px solid " + T.teal500, background: T.teal100, color: T.teal600, borderRadius: 999, padding: "2px 10px", minHeight: 26, fontSize: FZF.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font };
  const link = { border: "none", background: "transparent", color: T.teal600, fontSize: FZF.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font, minHeight: 24, padding: 0 };
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "8px 0", minWidth: 0 }} onKeyDown={e => { if (e.key === "Escape") fc.setOpen(null); }}>
    {fc.active > 0 && <div role="group" aria-label="Filtres actifs" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {Object.entries(fc.f).map(([k, v]) => <button key={k} type="button" onClick={() => fc.setCol(k, [])} title={"Retirer le filtre " + (labels[k] || k)} style={chip}>{(labels[k] || k) + " : " + (v.length > 2 ? v.slice(0, 2).join(", ") + " +" + (v.length - 2) : v.join(", "))} ×</button>)}
      <button type="button" onClick={fc.clear} style={link}>Tout effacer</button></div>}
    {col && <div role="group" aria-label={"Valeurs de " + (labels[col] || col)} style={{ background: T.card, borderRadius: 12, boxShadow: T.shadowCard, padding: 10, display: "flex", flexDirection: "column", gap: 6, maxWidth: 560 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><b style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900 }}>Filtrer : {labels[col] || col}</b>
        {opts.length > 6 && <input type="search" value={fc.q} onChange={e => fc.setQ(e.target.value)} aria-label="Chercher une valeur" placeholder="Chercher" style={{ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontSize: FZF.sm, padding: "4px 8px", minHeight: 30, fontFamily: T.font }} />}
        <span style={{ flex: 1 }} /><button type="button" onClick={() => fc.setCol(col, opts.map(([v]) => v))} style={link}>Tout cocher</button>
        <button type="button" onClick={() => fc.setCol(col, [])} style={link}>Effacer</button><button type="button" onClick={() => fc.setOpen(null)} style={link}>Fermer</button></div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 14px", maxHeight: 220, overflow: "auto" }}>{shown.map(([v, n]) => <label key={v} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.sm, color: v === CF_EMPTY ? T.ink500 : T.ink900, minHeight: 28, cursor: "pointer" }}>
        <input type="checkbox" checked={sel.includes(v)} onChange={() => fc.setCol(col, sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v])} />{v}<span style={{ fontSize: FZF.xs, color: T.ink500 }}>{n}</span></label>)}
        {!shown.length && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Aucune valeur</span>}</div></div>}
  </div>;
}
// le même filtre sans crochet dans le code appelant (tableau rendu dans une fonction ou une condition) :
//   <WithColF rows={lignes} getters={{ … }}>{fc => <>…<FBar fc={fc} labels={…} /><table>… fc.rows …</table></>}</WithColF>
function WithColF({ rows, getters, sortBy, children }) { const fc = useColF(rows, getters, sortBy); return children(fc); }


// Brique « en-tête de tableau » du site (même signature et mêmes valeurs que tableTh de SharedUI, recopiée ici car la page d'un kit
// n'importe que React, theme, PageHead et NavIcon). Tout en-tête de tableau de cette page passe par elle : tableTh({ num, sticky, bg }).
const tableTh = (o = {}) => ({ textAlign: o.num ? "right" : o.align || "left", fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", verticalAlign: "bottom",
  ...(o.sticky ? { position: "sticky", top: 0, zIndex: 1, background: o.bg || T.surface } : {}) });

/* ---------- Gamme de montage (reprise de l'original) ---------- */
const PHASES = { att: "À lancer", carter: "Montage carter", assy: "Assemblage / finition", tests: "Tests", ok: "Prête", arbre: "Arbre", dispo: "Disponible", stock: "Stock", roue: "Équilibrage des roues", reco: "Contrôle et démontage", recond: "Reconditionnement", fin: "Réintégration" };
export const T_STEPS = [
  { id: "att", ph: "att", l: "À lancer", d: 0 },
  { id: "c1", ph: "carter", l: "Montage génératrice", d: 1 },
  { id: "c2", ph: "carter", l: "Montage chemisage", d: 1 },
  { id: "c3", ph: "carter", l: "Étanchéité chemisage", d: 0.5 },
  { id: "c4", ph: "carter", l: "Montage raccords + liner", d: 1 },
  { id: "c5", ph: "carter", l: "Montage presse-étoupes", d: 0.5 },
  { id: "c6", ph: "carter", l: "Câblage", d: 1 },
  { id: "cc", ph: "stock", l: "Carter câblé", d: 0 },
  { id: "a1", ph: "assy", l: "Assemblage rotor dans stator", d: 1 },
  { id: "a2", ph: "assy", l: "Pose couvercle AR", d: 0.5 },
  { id: "a3", ph: "assy", l: "Pose isolant + ressorts", d: 0.5 },
  { id: "a4", ph: "assy", l: "Précharge", d: 0.5 },
  { id: "a5", ph: "assy", l: "Contrôle faux-rond", d: 0.5 },
  { id: "t1", ph: "tests", l: "Test d'étanchéité", d: 0.5 },
  { id: "tw", ph: "stock", l: "Étanche, attente banc", d: 0 },
  { id: "t2", ph: "tests", l: "Banc d'essai : lubrification", d: 1 },
  { id: "t3", ph: "tests", l: "Banc d'essai : sans roue", d: 1 },
  { id: "s1", ph: "stock", l: "Stock testée sans roue", d: 0 },
  { id: "t4", ph: "tests", l: "Banc d'essai : avec roue", d: 1 },
  { id: "te", ph: "tests", l: "Équilibrage", d: 1 },
  { id: "ok", ph: "ok", l: "Prête", d: 0 },
];
export const A_STEPS = [
  { id: "b0", ph: "att", l: "À lancer", d: 0 },
  { id: "b1", ph: "arbre", l: "Montage aimant", d: 1 },
  { id: "bp", ph: "arbre", l: "Préparation envoi équilibrage", d: 0.5 },
  { id: "b2", ph: "arbre", l: "Équilibrage (SST)", d: 10 },
  { id: "b3", ph: "arbre", l: "Contrôle de l'équilibrage", d: 0.5 },
  { id: "b4", ph: "arbre", l: "Montage roulements", d: 0.5 },
  { id: "b5", ph: "arbre", l: "Montage douille", d: 0.5 },
  { id: "b6", ph: "dispo", l: "Disponible", d: 0 },
];
const TI = Object.fromEntries(T_STEPS.map((s, i) => [s.id, i]));
const AI = Object.fromEntries(A_STEPS.map((s, i) => [s.id, i]));
// Lots de roues à équilibrer (pièces au statut "equil") : après le contrôle qualité, jusqu'au stock de roues équilibrées.
const R_STEPS = [
  { id: "r1", ph: "roue", l: "Préparation envoi équilibrage", d: 0.5 },
  { id: "r2", ph: "roue", l: "Équilibrage (SST)", d: 10 },
  { id: "r3", ph: "dispo", l: "Équilibrées, en stock", d: 0 },
];
const RI = Object.fromEntries(R_STEPS.map((s, i) => [s.id, i]));
// Turbines reconditionnées (pièces au statut "reco") : contrôles OK / NOK à chaque étape, puis réintégration de l'arbre et du carter câblé.
// Q_STEPS : turbine entière (contrôle et démontage) ; à « Dissociée », elle devient un arbre (QA_STEPS) et un carter câblé (QC_STEPS).
const Q_STEPS = [
  { id: "q1", ph: "reco", l: "Contrôle turbine assemblée", d: 0.5 },
  { id: "q2", ph: "reco", l: "Démontage roue", d: 0.5 },
  { id: "q3", ph: "reco", l: "Démontage couvercle AR / isolant", d: 0.5 },
  { id: "q4", ph: "reco", l: "Démontage rotor / stator", d: 0.5 },
  { id: "qd", ph: "fin", l: "Dissociée", d: 0 },
];
const QA_STEPS = [
  { id: "q5", ph: "recond", l: "Reconditionnement arbre", d: 0.5 },
  { id: "qaf", ph: "fin", l: "Terminé", d: 0 },
];
const QC_STEPS = [
  { id: "q6", ph: "recond", l: "Reconditionnement carter câblé", d: 0.5 },
  { id: "q7", ph: "recond", l: "Décâblage", d: 0.5 },
  { id: "qcf", ph: "fin", l: "Terminé", d: 0 },
];
const QI = Object.fromEntries(Q_STEPS.map((s, i) => [s.id, i])), QAI = Object.fromEntries(QA_STEPS.map((s, i) => [s.id, i])), QCI = Object.fromEntries(QC_STEPS.map((s, i) => [s.id, i]));
const recoKind = x => x.part === "arbre" ? "recoA" : x.part === "carter" ? "recoC" : "reco";
const RECO_CHECKS = {
  q1: [{ id: "rot", l: "Rotation manuelle roue" }, { id: "fr3", l: "Faux-rond × 3" }, { id: "jrc", l: "Jeu roue / carter" }, { id: "jri", l: "Jeu roue / isolant" }, { id: "osc", l: "Rotation perceuse, oscilloscope" }, { id: "die", l: "Test diélectrique + résistance sonde" }],
  q2: [{ id: "roue", l: "Roue réutilisable" }, { id: "prech", l: "Test précharge" }, { id: "frb", l: "Faux-rond bout d'arbre" }],
  q3: [{ id: "couv", l: "Couvercle AR réutilisable" }, { id: "iso", l: "Isolant réutilisable" }, { id: "flq", l: "Aspect flasque AR extérieur" }, { id: "ad", l: "Aspect arbre et douille extérieur" }],
  q4: [{ id: "blo", l: "Blocage sortie" }, { id: "flq", l: "Aspect flasque AR" }, { id: "rar", l: "Aspect roulement AR extérieur" }, { id: "rav", l: "Aspect roulement AV extérieur" }, { id: "dou", l: "Aspect douille" }, { id: "arb", l: "Aspect arbre" }],
  q5: [{ id: "dflq", l: "Démontage flasque AR" }, { id: "ddou", l: "Démontage douille" }, { id: "drar", l: "Démontage roulement AR" }, { id: "drav", l: "Démontage roulement AV" }, { id: "equ", l: "Contrôle équilibrage arbre" }],
  q6: [{ id: "eta", l: "Test étanchéité carter câblé" }, { id: "log", l: "Contrôle logement douille" }],
};
const recoAllOk = (x, s) => (RECO_CHECKS[s] || []).every(c => ((x.checks || {})[s] || {})[c.id] === "ok");
// Étapes quittées (de l'étape actuelle jusqu'avant la cible) dont un contrôle n'a pas encore de réponse.
const recoUnanswered = (x, target) => { const k = recoKind(x), steps = KSTEPS[k], I = KI[k], out = [];
  for (let j = I[x.step] ?? 0; j < (I[target] ?? 0); j++) { const s = steps[j].id;
    if ((RECO_CHECKS[s] || []).some(c => !((x.checks || {})[s] || {})[c.id])) out.push(s); } return out; };
const KSTEPS = { turbine: T_STEPS, arbre: A_STEPS, roue: R_STEPS, reco: Q_STEPS, recoA: QA_STEPS, recoC: QC_STEPS }, KI = { turbine: TI, arbre: AI, roue: RI, reco: QI, recoA: QAI, recoC: QCI };
const KLABEL = { turbine: "Turbine", arbre: "Arbre", roue: "Lot de roues", reco: "Turbine reconditionnée", recoA: "Arbre en reconditionnement", recoC: "Carter câblé en reconditionnement" };
const EMPTY_TXT = { turbine: "Aucune turbine en cours. Créez la première avec « Nouvelle turbine ».", arbre: "Aucun arbre en stock ou en cours.", roue: "Aucune roue à équilibrer. Les roues déclarées conformes au contrôle qualité arrivent ici.", reco: "Aucune turbine en reconditionnement. Ajoutez-en une avec « Nouvelle turbine reconditionnée ».", recoA: "Aucun arbre en reconditionnement. Il apparaît ici quand une turbine est dissociée.", recoC: "Aucun carter câblé en reconditionnement. Il apparaît ici quand une turbine est dissociée." };
const STEP = Object.fromEntries([...T_STEPS, ...A_STEPS, ...R_STEPS, ...Q_STEPS, ...QA_STEPS, ...QC_STEPS].map(s => [s.id, s]));
const IA1 = TI.a1, IT4 = TI.t4;
export const EMPTY_PROD = { turbines: {}, arbres: {}, pieces: {}, roues: {}, injecteurs: {}, params: { d: {}, l: {} }, access: [] };

/* ---------- Dates (jours ouvrés lundi–vendredi, comme l'original) ---------- */
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const parseD = s => { if (!s) return null; const d = new Date(s + "T00:00:00"); return isNaN(d) ? null : d; };
const isWork = d => d.getDay() % 6 !== 0;
function nextWork(d) { d = new Date(d); while (!isWork(d)) d.setDate(d.getDate() + 1); return d; }
function addWD(d, n) { d = nextWork(d); while (n > 0) { d.setDate(d.getDate() + 1); if (isWork(d)) n--; } return d; }
function wdBetween(a, b) { a = new Date(a); a.setHours(0, 0, 0, 0); b = new Date(b); b.setHours(0, 0, 0, 0); if (a > b) return -wdBetween(b, a); let n = 0; while (a < b) { if (isWork(a)) n++; a.setDate(a.getDate() + 1); } return n; }
const T0 = () => nextWork(today0());
const offDate = x => x <= 0 ? T0() : addWD(T0(), Math.ceil(x - 1e-9) - 1);
const fmtD = d => d ? d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "—";
const fmtShort = d => d ? d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) : "—";
const fmtDay = d => d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—"; // v763 : « 8 déc. »
const fmtJ = n => (Math.round(n * 10) / 10).toLocaleString("fr-FR") + " j";
const elapsed = it => { const d = parseD(it.since); return d ? Math.max(0, wdBetween(d, today0())) : 0; };
const sortNum = (a, b) => (a.num || "").localeCompare(b.num || "", "fr", { numeric: true });
const byRef = (a, b) => (a.ref || "").localeCompare(b.ref || "", "fr", { numeric: true });
const vars = r => (r.variantes || []).filter(v => (+v.qte || 0) > 0).sort((a, b) => a.bouches - b.bouches);
const injTotal = r => (+r.qte || 0) + vars(r).reduce((s, v) => s + (+v.qte || 0), 0);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Calculs (purs, testables) ---------- */
export function makeModel(S) {
  const dur = id => { const v = S.params && S.params.d && S.params.d[id]; return typeof v === "number" && v >= 0 ? v : STEP[id].d; };
  const lbl = id => (S.params && S.params.l && S.params.l[id]) || STEP[id].l;
  const live = Object.values(S.turbines || {}).filter(t => !t.livree);
  const hasArbre = t => !!(t.arbreId && S.arbres[t.arbreId]);
  const used = new Set(live.map(t => t.arbreId).filter(Boolean));
  const availableArbres = () => Object.values(S.arbres || {}).filter(a => a.step === "b6" && !used.has(a.id) && !a.livree).sort((a, b) => (a.since || "").localeCompare(b.since || "") || sortNum(a, b));
  const arbreReadyOffset = a => {
    const i = AI[a.step] ?? 0, iD = AI.b6; if (i >= iD) return 0; let x = 0;
    if (i === 0) { const L = parseD(a.lancement); x = L ? Math.max(0, wdBetween(T0(), L)) : 0; }
    for (let j = Math.max(i, 1); j < iD; j++) { const id = A_STEPS[j].id;
      if (id === "b2" && j === i) { const r = parseD(a.retour); if (r) { x += Math.max(0, wdBetween(T0(), r)); continue; } }
      x += j === i ? Math.max(0, dur(id) - elapsed(a)) : dur(id); }
    return x;
  };
  const pushSeg = (segs, ph, from, to) => { if (to <= from) return; const last = segs[segs.length - 1]; if (last && last.ph === ph && Math.abs(last.to - from) < 1e-9) last.to = to; else segs.push({ ph, from, to }); };
  // Étapes d'index from..to (incluses) à partir de x : durée restante pour l'étape en cours, durée pleine ensuite.
  const IB = TI.t2;
  const run = (t, from, to, x, segs) => { for (let j = from; j <= to; j++) { const s = T_STEPS[j]; if (s.ph === "att" || s.ph === "stock") continue;
      const d = j === TI[t.step] ? Math.max(0, dur(s.id) - elapsed(t)) : dur(s.id); pushSeg(segs, s.ph, x, x + d); x += d; } return x; };
  // Passage au banc d'essai (lubrification, sans roue, avec roue, puis équilibrage si l'option est choisie : il se fait
  // aussi sur le banc) : sans roue attribuée, il s'arrête après l'essai sans roue.
  const benchLen = t => { const i = TI[t.step] ?? 0; let len = 0;
    for (let j = Math.max(i, IB); j <= IT4; j++) { const s = T_STEPS[j];
      if (s.id === "s1") { if (!t.roue) return { len, noRoue: true }; continue; }
      len += j === i ? Math.max(0, dur(s.id) - elapsed(t)) : dur(s.id); }
    if (t.equilibrage === "oui" && i <= TI.te) len += i === TI.te ? Math.max(0, dur("te") - elapsed(t)) : dur("te");
    return { len, noRoue: false }; };
  const jobs = [], tjobs = [];
  // Poste à capacité 1 (table de montage, banc d'essai) : l'élément déjà sur le poste d'abord ; ensuite, à chaque libération,
  // parmi les éléments prêts, le plus petit rang de passage, sinon le premier arrivé. Renvoie [{ ...job, st }] dans l'ordre de passage.
  const serve = all => { const rk = j => typeof j.rang === "number" ? j.rang : Infinity;
    const pri = (a, b) => rk(a) - rk(b) || a.ready - b.ready || (a.own === b.own ? 0 : a.own ? -1 : 1) || a.ordre - b.ordre;
    const queue = all.filter(j => j.onBench).sort((a, b) => a.ordre - b.ordre); let rest = all.filter(j => !j.onBench), clock = 0;
    queue.forEach(j => { clock += j.len; });
    while (rest.length) { const now0 = clock; let ready = rest.filter(j => j.ready <= now0 + 1e-9);
      if (!ready.length) { const now1 = Math.min(...rest.map(j => j.ready)); clock = now1; ready = rest.filter(j => j.ready <= now1 + 1e-9); }
      const pick = ready.sort(pri)[0]; queue.push(pick); rest = rest.filter(j => j !== pick); clock = Math.max(clock, pick.ready) + pick.len; }
    let free = 0; return queue.map(j => { const st = Math.max(free, j.ready); free = st + j.len; return { ...j, st }; }); };
  // Table de montage (une par gamme) : « Assemblage rotor dans stator » ; le reste de la finition se fait ensuite, hors table.
  const finish = (t, k, x, segs, extra) => { const i = TI[t.step] ?? 0;
    if (i <= IA1) { tjobs.push({ t, ready: x, len: i === IA1 ? Math.max(0, dur("a1") - elapsed(t)) : dur("a1"), onBench: i === IA1, rang: typeof t.rangTable === "number" ? t.rangTable : null, own: true, ordre: t.ordre || 0, segs, extra }); return; }
    afterTable(t, k, x, segs, extra); };
  // Fin de l'assemblage et du test d'étanchéité, puis file d'attente du banc (calculée plus bas).
  const afterTable = (t, k, x, segs, extra) => { const i = TI[t.step] ?? 0;
    if (k < IB) x = run(t, k, IB - 1, x, segs);
    const b = benchLen(t);
    if (b.len <= 0) { sch[t.id] = { segs, end: x, noRoue: b.noRoue, ...extra }; return; }
    jobs.push({ t, ready: x, len: b.len, noRoue: b.noRoue, onBench: i >= IB && i <= TI.te && t.step !== "s1", rang: typeof t.rangBanc === "number" ? t.rangBanc : null, segs, extra }); };
  const progressOf = t => { let total = 0, done = 0; const i = TI[t.step] ?? 0;
    for (let j = 1; j <= IT4; j++) { const d = dur(T_STEPS[j].id); total += d; if (j < i) done += d; else if (j === i) done += Math.min(d, elapsed(t)); }
    if (t.step === "ok") return 1; return total ? done / total : 0; };
  const sch = {}, needs = [], launchAt = {};
  for (const t of live) {
    const i = TI[t.step] ?? 0, segs = [];
    if (t.step === "ok") { sch[t.id] = { segs, end: 0, ready: true }; continue; }
    let x = 0;
    if (i === 0) { const L = parseD(t.lancement); x = L ? Math.max(0, wdBetween(T0(), L)) : 0;
      // Lissage de la charge : S.launch (facultatif) donne un début au plus tôt, en jours ouvrés, pour les turbines à lancer.
      x = Math.max(x, ((S.launch || {})[t.id]) || 0); launchAt[t.id] = x; }
    if (i < IA1) {
      for (let j = Math.max(i, 1); j < IA1; j++) { const d = j === i ? Math.max(0, dur(T_STEPS[j].id) - elapsed(t)) : dur(T_STEPS[j].id); pushSeg(segs, "carter", x, x + d); x += d; }
      if (!hasArbre(t)) { needs.push({ t, x, segs }); continue; }
    }
    finish(t, Math.max(i, IA1), x, segs, {});
  }
  // Affectation prévisionnelle des arbres : premier carter terminé = premier arbre prêt
  const pool = Object.values(S.arbres || {}).filter(a => !used.has(a.id) && !a.livree).map(a => ({ a, r: arbreReadyOffset(a) })).sort((p, q) => p.r - q.r);
  needs.sort((p, q) => p.x - q.x || (p.t.ordre || 0) - (q.t.ordre || 0));
  for (const n of needs) {
    const p = pool.shift();
    if (!p) { n.segs.push({ ph: "missing", from: n.x, to: null }); sch[n.t.id] = { segs: n.segs, end: null, missing: true }; continue; }
    if (p.r > n.x) pushSeg(n.segs, "wait", n.x, p.r);
    finish(n.t, IA1, Math.max(n.x, p.r), n.segs, { arbrePrevu: p.a.num, wait: Math.max(0, p.r - n.x) });
  }
  // Table de montage de la gamme (rang de passage : rangTable), puis suite de la finition et file du banc.
  for (const j of serve(tjobs)) { const st = j.st;
    if (st > j.ready) pushSeg(j.segs, "table", j.ready, st); pushSeg(j.segs, "assy", st, st + j.len);
    afterTable(j.t, IA1 + 1, st + j.len, j.segs, { ...j.extra, tableWait: Math.max(0, st - j.ready) }); }
  // Banc d'essai unique, commun aux gammes 100 kW et 20 kW : S.benchExt apporte les passages de l'autre gamme (rang : rangBanc).
  const benchJobs = jobs.map(j => ({ ready: j.ready, len: j.len, onBench: j.onBench, rang: j.rang, ordre: j.t.ordre || 0 }));
  const all = [...jobs.map(j => ({ ...j, own: true, ordre: j.t.ordre || 0 })), ...(S.benchExt || []).map(j => ({ ...j, own: false }))];
  for (const j of serve(all)) { const st = j.st; if (!j.own) continue;
    if (st > j.ready) pushSeg(j.segs, "banc", j.ready, st); pushSeg(j.segs, "tests", st, st + j.len);
    sch[j.t.id] = { segs: j.segs, end: st + j.len, noRoue: j.noRoue, benchWait: Math.max(0, st - j.ready), ...j.extra }; }
  return { dur, lbl, live, hasArbre, used, availableArbres, arbreReadyOffset, progressOf, sch, benchJobs, launchAt };
}

// Changement d'étape d'une turbine (mêmes garde-fous que l'original) → { turbine, msg } ou { error }
export function moveTurbine(S, M, old, nv) {
  const t = { ...old, ...nv }; const oldI = TI[old.step] ?? 0, newI = TI[t.step] ?? 0; let msg = null;
  if (t.arbreId === "") t.arbreId = null;
  if (newI >= TI.t4 && oldI < TI.t4 && !t.roue) return { error: "Attribuez d'abord une roue à " + t.num + " (fiche turbine) avant le banc d'essai avec roue." };
  if (newI >= IA1 && !(t.arbreId && S.arbres[t.arbreId])) {
    const av = M.availableArbres();
    if (!av.length) return { error: "Impossible de passer en assemblage : aucun arbre équilibré disponible. Faites d'abord avancer un arbre jusqu'à « Disponible »." };
    t.arbreId = av[0].id; msg = "Arbre " + av[0].num + " affecté à " + t.num;
  }
  if (newI < IA1 && oldI >= IA1 && old.arbreId && t.arbreId === old.arbreId) { msg = "Arbre " + ((S.arbres[old.arbreId] || {}).num || "") + " remis en stock"; t.arbreId = null; }
  if (old.step !== t.step || !t.since) t.since = iso(today0());
  return { turbine: t, msg };
}

// v865 : écran de téléphone (≤ 700 px), lu au rendu
const isPhoneW = () => { try { return !!(window.matchMedia && window.matchMedia("(max-width: 700px)").matches); } catch (e) { return false; } };

/* ---------- Pièces consommées par la gamme (stock « pieces » au statut "stock") ---------- */
// k : mots recherchés dans « désignation + référence » de la ligne de stock (sans accents, en minuscules).
const NEEDS = {
  c1: [{ l: "Carter DC005", k: ["dc005"] }, { l: "Stator", k: ["stator"] }],
  c2: [{ l: "Chemisage DC011", k: ["dc011"] }],
  c4: [{ l: "Liner DC037", k: ["dc037"] }],
  a1: [{ l: "Flasque DC027", k: ["dc027"] }],
  a2: [{ l: "Couvercle AR", k: ["couvercle"] }],
  a3: [{ l: "Isolant DC014 (PEEK ; POMC pour LT seulement)", k: ["dc014"], variant: "isolant" }, { l: "Plaque ressort DC047", k: ["dc047"] }],
  b1: [{ l: "Arbre DC019", k: ["dc019"] }, { l: "Rotor", k: ["rotor"] }],
  b5: [{ l: "Douille coulissante DC021", k: ["dc021"] }],
};
/* ---------- Gammes de turbines : 100 kW (par défaut, y compris les données sans champ « gamme ») et 20 kW ---------- */
/* ---------- Heures de travail : les durées sont saisies en heures (journée de 7 h, 35 h par semaine) ---------- */
// Elles restent enregistrées en jours ouvrés dans params.d (heures / 7), comme avant : le calcul des dates est inchangé.
const H_PER_DAY = 7;
const fmtH = d => (Math.round(d * H_PER_DAY * 10) / 10).toLocaleString("fr-FR") + " h";
const NO_LOAD = new Set(["b2", "r2"]); // équilibrage sous-traité : ne compte pas dans la charge de l'équipe
const EQUIPE_DEF = { n: 6, h: 35 };
// Charge restante (en heures) d'une gamme : turbines en cours / à lancer, arbres, roues à préparer, reconditionnement,
// et répartition par semaine (5 jours ouvrés) des étapes de montage, d'assemblage et de tests des turbines.
function workload(S, M, weeks) {
  const h = (it, steps, I, skip) => { let x = 0; const i = I[it.step] ?? 0;
    for (let j = i; j < steps.length; j++) { const s = steps[j]; if (skip(s)) continue; x += j === i ? Math.max(0, M.dur(s.id) - elapsed(it)) : M.dur(s.id); } return x * H_PER_DAY; };
  const tSkip = s => s.ph === "att" || s.ph === "stock" || s.ph === "ok";
  const o = { encours: 0, alancer: 0, autres: 0, week: Array(weeks).fill(0) };
  M.live.forEach(t => { if (t.step === "ok") return; const v = h(t, T_STEPS, TI, s => tSkip(s) || (s.id === "te" && t.equilibrage !== "oui")); if (t.step === "att") o.alancer += v; else o.encours += v; });
  Object.values(S.arbres || {}).forEach(a => { if (!a.livree && a.step !== "b6") o.autres += h(a, A_STEPS, AI, s => s.ph !== "arbre" || NO_LOAD.has(s.id)); });
  Object.values(S.pieces || {}).forEach(p => {
    if (p.statut === "equil") o.autres += h(p, R_STEPS, RI, s => s.ph !== "roue" || NO_LOAD.has(s.id));
    if (p.statut === "reco") { const st = p.part === "arbre" ? QA_STEPS : p.part === "carter" ? QC_STEPS : Q_STEPS; o.autres += h(p, st, Object.fromEntries(st.map((s, i) => [s.id, i])), s => s.ph === "fin"); } });
  Object.values(M.sch || {}).forEach(sc => (sc.segs || []).forEach(g => { if (!["carter", "assy", "tests"].includes(g.ph) || g.to === null) return;
    for (let w = 0; w < weeks; w++) { const ov = Math.min(g.to, (w + 1) * 5) - Math.max(g.from, w * 5); if (ov > 0) o.week[w] += ov * H_PER_DAY; } }));
  return o;
}

// Lissage : les turbines à lancer (les deux gammes, dans l'ordre du planning) démarrent au premier jour où leur charge
// (montage, assemblage, tests : 7 h par jour de travail) tient, jour par jour, dans la capacité restante de l'équipe.
// Les turbines déjà commencées ne sont pas décalées. Renvoie { idTurbine: début au plus tôt en jours ouvrés }.
function levelLaunch(models, capDay) {
  const HZ = 400, load = Array(HZ).fill(0), launch = {}, LAB = ["carter", "assy", "tests"];
  const prof = segs => { const p = {}; (segs || []).forEach(g => { if (!LAB.includes(g.ph) || g.to === null) return;
    for (let d = Math.floor(g.from); d < Math.ceil(g.to); d++) { const ov = Math.min(g.to, d + 1) - Math.max(g.from, d); if (ov > 0) p[d] = (p[d] || 0) + ov * H_PER_DAY; } }); return p; };
  const att = [];
  models.forEach(M => M.live.forEach(t => { const sc = M.sch[t.id]; if (!sc || t.step === "ok") return;
    if (t.step === "att") att.push({ t, p: prof(sc.segs) });
    else Object.entries(prof(sc.segs)).forEach(([d, h]) => { if (+d < HZ) load[+d] += h; }); }));
  att.sort((a, b) => (a.t.ordre || 0) - (b.t.ordre || 0) || (a.t.num || "").localeCompare(b.t.num || "", "fr", { numeric: true }));
  if (!(capDay > 0)) return launch;
  for (const { t, p } of att) { const days = Object.keys(p).map(Number); if (!days.length) continue; const base = Math.min(...days); let dl = 0;
    const fits = k => days.every(d => d + k >= HZ || load[d + k] + p[d] <= capDay + 1e-6 || (load[d + k] === 0 && p[d] > capDay));
    for (; dl < HZ; dl++) if (fits(dl)) break;
    days.forEach(d => { if (d + dl < HZ) load[d + dl] += p[d]; });
    if (dl > 0) launch[t.id] = base + dl; }
  return launch;
}

const GAMMES = [["100", "100 kW", "100N"], ["20", "20 kW", "20N"]];
const gammeOf = x => x && String(x.gamme) === "20" ? "20" : "100";
const gammeL = g => (GAMMES.find(x => x[0] === g) || GAMMES[0])[1];
const gammePrefix = g => (GAMMES.find(x => x[0] === g) || GAMMES[0])[2];
// 20 kW : références propres (DF…), pièces reconnues par leur désignation ; un seul isolant (PEEK), valable pour MT et LT.
const NEEDS20 = {
  c1: [{ l: "Carter", k: ["carter"] }, { l: "Stator", k: ["stator"] }],
  c2: [{ l: "Chemisage", k: ["chemisage"] }],
  c4: [{ l: "Liner", k: ["liner"] }],
  a1: [{ l: "Flasque", k: ["flasque"] }],
  a2: [{ l: "Couvercle AR", k: ["couvercle"] }],
  a3: [{ l: "Isolant PEEK", k: ["isolant"] }, { l: "Plaque ressort", k: ["plaque ressort"] }],
  b1: [{ l: "Arbre", k: ["arbre"] }, { l: "Rotor", k: ["rotor"] }],
  b5: [{ l: "Douille coulissante", k: ["douille"] }],
};
const needsTable = g => g === "20" ? NEEDS20 : NEEDS;
const normTxt = x => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const byPo = (a, b) => (a.po || "").localeCompare(b.po || "", "fr", { numeric: true }) || String(a.id).localeCompare(String(b.id));
// Type de turbine : champ « type » (LT ou MT), sinon déduit de la roue attribuée (« MT EDP », « LT min DC051 »…).
const turbineType = t => { const x = String((t && t.type) || "").toUpperCase(); if (x === "LT" || x === "MT") return x; const r = normTxt(t && t.roue); return r.startsWith("mt") ? "MT" : r.startsWith("lt") ? "LT" : ""; };
// Pièces réellement demandées par une étape pour cet élément (l'isolant DC014 dépend du type de turbine).
function needsFor(s, item, g) {
  return (needsTable(g)[s] || []).map(n => { if (n.variant !== "isolant") return n; const ty = turbineType(item);
    // Ordre de k = ordre de préférence : MT n'accepte pas le POMC, qui est donc pris en premier pour les LT.
    return ty === "MT" ? { l: "Isolant DC014 PEEK", k: ["dc014 peek"] } : ty === "LT" ? { l: "Isolant DC014 POMC ou PEEK", k: ["dc014 pomc", "dc014 peek"] } : { l: "Isolant DC014 (type LT ou MT à préciser sur la fiche turbine)", k: [] }; });
}
const needIdx = (p, n) => n.k.findIndex(k => normTxt((p.designation || "") + " " + (p.ref || "")).includes(k));
const byNeed = n => (a, b) => needIdx(a, n) - needIdx(b, n) || byPo(a, b);
const fitsNeed = (p, n) => p.statut === "stock" && n.k.some(k => normTxt((p.designation || "") + " " + (p.ref || "")).includes(k));
// Passage de item (turbine ou arbre) à newStep : en avançant, chaque étape franchie consomme ses pièces (la plus ancienne PO d'abord) ;
// en reculant, les pièces enregistrées dans item.conso reviennent en stock. Renvoie { missing, conso, qte } sans rien écrire.
function stockPlan(S, kind, item, newStep) {
  const steps = KSTEPS[kind], I = KI[kind];
  const oldI = I[item.step] ?? 0, newI = I[newStep] ?? 0, conso = { ...(item.conso || {}) }, qte = {}, missing = [];
  const q = id => qte[id] ?? (+((S.pieces || {})[id] || {}).qte || 0);
  if (newI > oldI) {
    for (let j = oldI + 1; j <= newI; j++) { const s = steps[j].id; const ns = needsFor(s, item, S.gamme); if (!ns.length || conso[s]) continue; const used = [];
      ns.forEach(n => { const p = Object.values(S.pieces || {}).filter(x => fitsNeed(x, n) && q(x.id) > 0).sort(byNeed(n))[0];
        if (p) { qte[p.id] = q(p.id) - 1; used.push(p.id); } else missing.push(n.l); });
      conso[s] = used; }
  } else {
    for (let j = newI + 1; j <= oldI; j++) { const s = steps[j].id; (conso[s] || []).forEach(id => { if ((S.pieces || {})[id]) qte[id] = q(id) + 1; }); delete conso[s]; }
  }
  return { missing, conso, qte };
}

/* ---------- Couleurs des phases (jetons du thème) ---------- */
function phaseColors() {
  const S = stageSoft(), A = alertSoft();
  const tone = o => ({ c: o.solid || o.ring, bg: o.bg, ink: o.ink });
  return {
    att: { c: T.ink300, bg: T.surfaceAlt, ink: T.ink700 }, stock: { c: T.ink500, bg: T.surfaceAlt, ink: T.ink700 },
    carter: tone(S.production), assy: tone(S.finProd), tests: tone(S.tests), ok: tone(S.depart), arbre: tone(S.arrivee), roue: tone(S.arrivee), reco: tone(S.tests), recond: tone(S.production), fin: tone(S.depart), dispo: tone(S.finProd),
    wait: { c: A.orange.ring, bg: A.orange.bg, ink: A.orange.ink }, missing: { c: A.red.ring, bg: A.red.bg, ink: A.red.ink },
  };
}

/* ---------- Petits éléments communs ---------- */
const LIVR_CY = [["n100", "100 kW nouvelle génération"], ["t100", "100 kW type Trifyl"], ["o20", "20 kW ORC"], ["s20", "20 kW SAV"], ["k10", "10 kW"]];
const LIVR_CM = [["p100", "100 kW"], ["p20", "20 kW"], ["p10", "10 kW"]];
const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MOIS_L = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
// V502 (forme de l'accueil) : carte douce — rayon 20, ombre légère, sans contour
// v763 (audit Turbines, règle V728) : une carte porte un filet, jamais une ombre ; rayon 12
const card = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "14px 16px", minWidth: 0, boxSizing: "border-box" });
// v718 (audit D2) : mêmes valeurs que le bouton commun du site (btn(variante, "sm") de theme.js : 28 px, rayon 8, graisse 600)
const btn = (kind) => ({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, boxSizing: "border-box", border: "1px solid " + (kind === "primary" ? T.ink900 : T.line), background: kind === "primary" ? T.ink900 : T.card, color: kind === "primary" ? T.card : kind === "danger" ? T.red500 : T.ink900, borderRadius: 8, padding: "0 10px", minHeight: 28, fontSize: FZF.sm, fontWeight: 600, cursor: "pointer", fontFamily: T.font, whiteSpace: "nowrap" });
const H2 = ({ children, sub, right }) => (<div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", margin: "4px 0 8px" }}>
  <h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, color: T.ink900 }}>{children}</h2>
  {sub && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{sub}</span>}
  {right && <span style={{ marginLeft: "auto", display: "inline-flex", gap: 6 }}>{right}</span>}
</div>);
const Muted = ({ children }) => <div style={{ fontSize: FZF.sm, color: T.ink500, padding: "6px 0" }}>{children}</div>;

// Fenêtre d'édition générique (mêmes champs que l'original)
function FormDialog({ title, fields, vals, onSave, extra = [], readOnly, onClose, notify }) {
  const [v, setV] = useState(() => { const o = {}; fields.forEach(f => { o[f.k] = vals[f.k] ?? (f.type === "number" ? 0 : ""); }); return o; });
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const val = () => { const o = {}; fields.forEach(f => { let x = v[f.k]; if (f.type === "number") x = Math.max(0, parseInt(x || "0", 10) || 0); o[f.k] = typeof x === "string" ? x.trim() : x; }); return o; };
  const submit = async e => { e.preventDefault(); const r = val(); const isReq = (f, r) => typeof f.req === "function" ? f.req(r) : !!f.req;
    const miss = fields.find(f => isReq(f, r) && (!f.show || f.show(r)) && !r[f.k]); if (miss) { notify("Renseignez le champ « " + miss.l + " ».", true); return; } const ok = await onSave(r); if (ok !== false) onClose(); };
  const inp = { width: "100%", height: 34, border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, padding: "0 10px", fontSize: FZF.sm, fontFamily: T.font, boxSizing: "border-box" };
  const cur = val();
  return (<div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,20,30,.45)", zIndex: 10010, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <form role="dialog" aria-label={title} onSubmit={submit} onClick={e => e.stopPropagation()} style={{ background: T.card, color: T.ink900, border: "none", borderRadius: 16, boxShadow: T.shadowLg, width: "min(460px,100%)", maxHeight: "90vh", overflow: "auto", padding: "16px 18px", fontFamily: T.font }}>
      <div style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 18, marginBottom: 10 }}>{title}</div>
      {fields.filter(f => !f.show || f.show(cur)).map(f => (<label key={f.k} style={{ display: "block", marginBottom: 10 }}>
        <span style={{ display: "block", fontSize: FZF.xs, fontWeight: 600, color: T.ink700, marginBottom: 4 }}>{f.l}{(typeof f.req === "function" ? f.req(cur) : f.req) ? " *" : ""}</span>
        {f.type === "select" ? <select disabled={readOnly} value={v[f.k]} onChange={e => setV({ ...v, [f.k]: e.target.value })} style={inp}>{f.opts.map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}</select>
          : f.type === "multi" ? <div role="group" aria-label={f.l} style={{ display: "flex", flexDirection: "column", gap: 4, border: "1px solid " + T.line, borderRadius: 8, padding: 6 }}>
            {(f.options || []).map(o => { const on = (v[f.k] || []).includes(o.id);
              return (<label key={o.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 28, color: o.ok ? T.ink900 : T.ink500, cursor: o.ok && !readOnly ? "pointer" : "default", fontSize: FZF.sm }}>
                <input type="checkbox" disabled={readOnly || !o.ok} checked={on} onChange={e => setV({ ...v, [f.k]: e.target.checked ? [...(v[f.k] || []), o.id] : (v[f.k] || []).filter(x => x !== o.id) })} style={{ width: 18, height: 18 }} />
                <span><b>{o.label}</b><span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>{o.sub}</span></span></label>); })}
          </div>
          : f.type === "order" ? <ol style={{ listStyle: "none", margin: 0, padding: 0, border: "1px solid " + T.line, borderRadius: 8 }}>
            {(v[f.k] || []).map((it, i, arr) => { const mv = d => { const n = arr.slice(); [n[i], n[i + d]] = [n[i + d], n[i]]; setV({ ...v, [f.k]: n }); };
              const ab = { minWidth: 28, minHeight: 28, border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink700, cursor: "pointer", fontFamily: T.font };
              return (<li key={it.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderTop: i ? "1px solid " + T.line : "none" }}>
                <b style={{ minWidth: 22, fontVariantNumeric: "tabular-nums", color: T.ink500 }}>{i + 1}</b>
                <span style={{ flex: 1, fontSize: FZF.sm }}><span style={{ fontFamily: T.fontMono }}>{it.label}</span>{it.sub ? <span style={{ color: T.ink500, fontSize: FZF.xs }}> {it.sub}</span> : null}</span>
                <button type="button" disabled={readOnly || i === 0} aria-label={"Faire passer " + it.label + " plus tôt"} onClick={() => mv(-1)} style={{ ...ab, opacity: i === 0 ? 0.4 : 1 }}>↑</button>
                <button type="button" disabled={readOnly || i === arr.length - 1} aria-label={"Faire passer " + it.label + " plus tard"} onClick={() => mv(1)} style={{ ...ab, opacity: i === arr.length - 1 ? 0.4 : 1 }}>↓</button>
              </li>); })}
          </ol>
          : f.type === "textarea" ? <textarea disabled={readOnly} value={v[f.k]} onChange={e => setV({ ...v, [f.k]: e.target.value })} style={{ ...inp, height: 70, padding: 8, resize: "vertical" }} />
          : <><input disabled={readOnly} type={f.type || "text"} min={f.type === "number" ? 0 : undefined} value={v[f.k]} list={f.list ? "pt-dl-" + f.k : undefined} onChange={e => setV({ ...v, [f.k]: e.target.value })} style={inp} />
            {f.list && <datalist id={"pt-dl-" + f.k}>{f.list.map(o => <option key={o} value={o} />)}</datalist>}</>}
        {f.hint && <span style={{ display: "block", fontSize: 12, color: T.ink500, marginTop: 3 }}>{f.hint}</span>}
      </label>))}
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
        {!readOnly && extra.map((x, i) => <button key={i} type="button" style={btn(x.danger ? "danger" : "")} onClick={async () => { const ok = await x.fn(val()); if (ok !== false) onClose(); }}>{x.l}</button>)}
        <span style={{ flex: 1 }} />
        <button type="button" style={btn("")} onClick={onClose}>{readOnly ? "Fermer" : "Annuler"}</button>
        {!readOnly && <button type="submit" style={btn("primary")}>Enregistrer</button>}
      </div>
    </form>
  </div>);
}

/* ---------- Page ---------- */
/* ---------- Réservation des ressources de l'équipe par les chefs de projet (fonctions pures, testables) ---------- */
// equipe : { [id]: { nom, fonction, exclu, days: { "AAAA-MM-JJ": { k: "pj" | "voyage" | "nondispo" | "conge", pj, resa } } } } ; jour absent = disponible.
// resas : { [id]: { pj, date, jours, personnes, voyage, lieu, note, by, at, st, motif, prop, who, rep, chg } } ; réglage : params.resa = { lockWeeks, team }.
export const RESA_DEF = { lockWeeks: 2, team: 2 };
const rDate = x => { if (x instanceof Date) { const d = new Date(x); d.setHours(0, 0, 0, 0); return d; } return parseD(x) || today0(); };
const rWorkdays = (from, n) => { const out = []; let d = nextWork(rDate(from)); while (out.length < n) { if (isWork(d)) out.push(iso(d)); d = new Date(d); d.setDate(d.getDate() + 1); } return out; };
const rAddCal = (x, n) => { const d = rDate(x); d.setDate(d.getDate() + n); return d; };
export const resaRule = doc => ({ ...RESA_DEF, ...((((doc || {}).params) || {}).resa || {}) });
const resaSpan = r => (r && r.date && Number(r.jours) > 0 ? rWorkdays(r.date, Number(r.jours)) : []);
export const resaLockDate = (doc, today) => iso(nextWork(rAddCal(today, 7 * (Number(resaRule(doc).lockWeeks) || 0))));
const rHatch = c => "repeating-linear-gradient(135deg," + c + " 0 3px,transparent 3px 7px)";
const shortPj = pj => String(pj || "").split(" - ")[0];
const fmtDs = s => fmtShort(parseD(s));
// PJ des réservations acceptées où cette personne est affectée ce jour-là (sauf la réservation « except »).
const acceptedPjs = (doc, pid, d, except) => { const out = [];
  Object.entries((doc || {}).resas || {}).forEach(([id, r]) => { if (id === except || r.st !== "acceptee" || !(r.who || []).includes(pid)) return;
    if (resaSpan(r).includes(d) && !out.includes(r.pj)) out.push(r.pj); });
  return out; };

// État d'une personne un jour donné.
export function personDay(doc, personId, d) {
  const p = (((doc || {}).equipe) || {})[personId];
  if (!p || p.exclu) return { k: "hors", pj: "" };
  const x = (p.days || {})[d];
  if (!x || !x.k) return { k: "dispo", pj: "" };
  return { k: x.k, pj: x.pj || "", resa: x.resa || "" };
}

// Affectations d'une même personne sur deux PJ (ou plus) le même jour : jours posés au calendrier et réservations acceptées.
export function clashes(doc) {
  const map = {};
  const add = (pid, d, pj) => { if (!pj) return; const k = pid + "|" + d; const m = map[k] = map[k] || { person: pid, d, pjs: [] }; if (!m.pjs.includes(pj)) m.pjs.push(pj); };
  Object.entries((doc || {}).equipe || {}).forEach(([pid, p]) => Object.entries((p && p.days) || {}).forEach(([d, x]) => { if (x && (x.k === "pj" || x.k === "voyage")) add(pid, d, x.pj); }));
  Object.values((doc || {}).resas || {}).forEach(r => { if (r.st !== "acceptee") return; const span = resaSpan(r); (r.who || []).forEach(pid => span.forEach(d => add(pid, d, r.pj))); });
  return Object.values(map).filter(x => x.pjs.length > 1).sort((a, b) => a.d.localeCompare(b.d) || a.person.localeCompare(b.person));
}

// Charge de chaque jour ouvré à partir de today (nDays jours) : capacité = personnes « Disponible » dans les ressources ;
// les demandes en attente (et les changements en attente) prennent leur nombre de personnes, sinon une équipe.
// opt.exclude : identifiant d'une réservation à ignorer (pour vérifier son propre changement).
export function resaDays(doc, today, nDays, opt) {
  const o = opt || {}, rule = resaRule(doc), team = Math.max(1, Number(rule.team) || 1), lock = resaLockDate(doc, today);
  const days = rWorkdays(today, nDays), eq = Object.entries((doc || {}).equipe || {}), used = {}, pend = {};
  const addU = (d, n, pj, id, chg) => { used[d] = (used[d] || 0) + n; (pend[d] = pend[d] || []).push({ id, pj, n, chg: !!chg }); };
  Object.entries((doc || {}).resas || {}).forEach(([id, r]) => { if (id === o.exclude) return;
    if (r.st === "attente") resaSpan(r).forEach(d => addU(d, Number(r.personnes) || team, r.pj, id, false));
    if (r.st === "acceptee" && r.chg && r.chg.st === "attente") { const own = new Set(resaSpan(r)), np = Number(r.chg.personnes) || team, op = Number(r.personnes) || team;
      resaSpan(r.chg).forEach(d => { const n = own.has(d) ? Math.max(0, np - op) : np; if (n > 0) addU(d, n, r.pj, id, true); }); } });
  return days.map(d => { let cap = 0; const pjs = [];
    eq.forEach(([, p]) => { if (!p || p.exclu) return; const x = (p.days || {})[d];
      if (!x || !x.k || (o.exclude && x.resa === o.exclude)) cap++;
      else if ((x.k === "pj" || x.k === "voyage") && x.pj && !pjs.includes(x.pj)) pjs.push(x.pj); });
    const u = used[d] || 0, left = cap - u;
    const state = d < lock ? "lock" : left <= 0 ? "full" : left < team ? "some" : "free";
    return { d, cap, used: u, left, state, pjs, pend: pend[d] || [] }; });
}

// Vérifie une demande { date, jours, personnes, id? } : jours complets ou fermés (refus automatique), jours sous réserve,
// et premier créneau de « jours » jours ouvrés libres pour ce nombre de personnes.
export function resaCheck(doc, demande, today) {
  const rule = resaRule(doc), dem = demande || {}, need = Math.max(1, Number(dem.personnes) || Number(rule.team) || 1), jours = Math.max(1, Number(dem.jours) || 1);
  const span = dem.date ? rWorkdays(dem.date, jours) : [], all = resaDays(doc, today, 320, { exclude: dem.id }), by = {};
  all.forEach(x => { by[x.d] = x; });
  const full = [], lock = [], some = [];
  span.forEach(d => { const x = by[d]; if (!x) { if (!all.length || d < all[0].d) lock.push(d); return; }
    if (x.state === "lock") lock.push(d); else if (x.left <= 0) full.push(d); else if (x.left < need) some.push(d); });
  let firstFree = null;
  for (let i = 0; i + jours <= all.length; i++) { if (all.slice(i, i + jours).every(x => x.state !== "lock" && x.left >= need)) { firstFree = all[i].d; break; } }
  return { ok: span.length > 0 && !full.length && !lock.length, full, lock, some, firstFree, days: span, need, jours };
}

// Explication lisible du contrôle (refus automatique, réserve ou accord possible).
export function resaExplain(chk, doc, today) {
  if (!chk || !chk.days.length) return "";
  const list = a => a.length === 1 ? "le " + fmtDs(a[0]) : "le " + a.slice(0, -1).map(fmtDs).join(", le ") + " et le " + fmtDs(a[a.length - 1]);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const slot = chk.firstFree ? "premier créneau de " + chk.jours + " jour" + (chk.jours > 1 ? "s" : "") + " libre" + (chk.jours > 1 ? "s" : "") + (chk.need > 1 ? " pour " + chk.need + " personnes" : "") + " : à partir du " + fmtDs(chk.firstFree) : "aucun créneau libre dans les 15 prochains mois";
  const parts = [];
  if (chk.lock.length) parts.push("Les réservations sont fermées avant le " + fmtDs(resaLockDate(doc, today)) + " (délai minimum de " + resaRule(doc).lockWeeks + " semaine" + (resaRule(doc).lockWeeks > 1 ? "s" : "") + ")");
  if (chk.full.length) parts.push(cap(list(chk.full)) + (chk.full.length > 1 ? " sont complets" : " est complet"));
  if (!chk.ok) return parts.join(" ; ") + " ; " + slot + ".";
  if (chk.some.length) return "Possible sous réserve : il reste moins de " + chk.need + " personne" + (chk.need > 1 ? "s" : "") + " disponible" + (chk.need > 1 ? "s" : "") + " " + list(chk.some) + ". La demande sera soumise à l'accord du responsable de la production.";
  return "Créneau libre : la demande sera envoyée au responsable de la production, qui l'acceptera ou la refusera.";
}

// Données d'exemple fictives (aperçu tant qu'aucune équipe n'est enregistrée) : quatre techniciens inventés, PJ901 à PJ906.
export const RESA_EX_PJS = ["PJ901 - Atelier exemple", "PJ902 - Client exemple", "PJ903 - Atelier exemple", "PJ904 - Client exemple", "PJ905 - Client exemple", "PJ906 - Atelier exemple"];
export function resaExample(today) {
  const rule = { lockWeeks: 1, team: 2 }, W = rWorkdays(resaLockDate({ params: { resa: rule } }, today), 30), span = (i, n) => W.slice(i, i + n);
  const days = (list, x) => Object.fromEntries(list.map(d => [d, x])), ago = n => rAddCal(today, -n).toISOString(), PJ = RESA_EX_PJS;
  const rep = { by: "Responsable production turbines", at: ago(3) };
  const base = { voyage: false, lieu: "", note: "", motif: "", prop: null, who: [], rep: null, chg: null };
  return {
    resa: rule,
    equipe: {
      exA: { nom: "Technicien A", fonction: "Monteur", exclu: false, days: days(span(0, 3), { k: "pj", pj: PJ[0], resa: "exR1" }) },
      exB: { nom: "Technicien B", fonction: "Monteur", exclu: false, days: days(span(0, 5), { k: "voyage", pj: PJ[1], resa: "exR2" }) },
      exC: { nom: "Technicienne C", fonction: "Essais banc", exclu: false, days: { ...days(span(1, 1), { k: "nondispo" }), [W[3]]: { k: "pj", pj: PJ[2], resa: "" }, ...days(span(5, 5), { k: "conge" }) } },
      exD: { nom: "Technicien D", fonction: "Câbleur", exclu: false, days: days(span(0, 2), { k: "nondispo" }) },
    },
    resas: {
      exR1: { ...base, pj: PJ[0], date: W[0], jours: 3, personnes: 1, note: "Montage du skid à l'atelier", by: "CdP PJ901", at: ago(9), st: "acceptee", who: ["exA"], rep },
      exR2: { ...base, pj: PJ[1], date: W[0], jours: 5, personnes: 1, voyage: true, lieu: "Italie", note: "Mise en service chez le client", by: "CdP PJ902", at: ago(8), st: "acceptee", who: ["exB"], rep,
        chg: { date: W[2], jours: 5, personnes: 1, voyage: true, lieu: "Italie", note: "Mise en service décalée de deux jours", by: "CdP PJ902", at: ago(1), st: "attente", motif: "" } },
      exR4: { ...base, pj: PJ[3], date: W[3], jours: 1, personnes: 1, note: "Assistance au démarrage", by: "CdP PJ904", at: ago(6), st: "acceptee", who: ["exC"], rep },
      exR3: { ...base, pj: PJ[4], date: W[10], jours: 3, personnes: 2, note: "Remplacement de turbine", by: "CdP PJ905", at: ago(2), st: "attente" },
      exR5: { ...base, pj: PJ[5], date: W[12], jours: 2, personnes: 2, by: "CdP PJ906", at: ago(5), st: "refusee", motif: "Équipe en essais banc cette semaine-là.", rep },
    },
  };
}

const TABS = [["accueil", "Accueil"], ["planning", "Planning"], ["stocks", "Stock"], ["parametres", "Gamme & durées"], ["equipe", "Équipe"], ["cdp", "Vue chef de projet"]];

// pjs (facultatif) : PJ du planning proposés dans « Affaire / client » (« PJ479-1 - EDF PEI ») ; la page Turbines › Besoins des ORC
// rattache une turbine au PJ dont le numéro commence ce champ.
// ---------------------------------------------------------------- Essais vibratoires
// Calculs du skill « rapport-vibrations-turbines » refaits dans le navigateur, à l'identique de DigivibeMX :
// lecture des enregistrements .anl (ou des exports ..._FFT.csv), spectre de vitesse sur 262 144 points (fenêtre de Hann,
// intégration par trapèzes, passe-haut de Digivibe), vitesse réelle (pic 1×), balourd, BPFO, BPFI (±0,5 %), RMS spectral,
// harmoniques 2N à 5N et contrôle de stabilité (RMS temporel). Seules les valeurs calculées sont enregistrées (champ « vib »).
const VIB_ROUL = {
  "CEROBEAR WL7005000037": { gamme: "100", bpfo: 5.77, bpfi: 8.23 },
  "CERAMICSPEED Xtreme 025 7005-15° UL/CSB P4A IO HCoat": { gamme: "100", bpfo: 5.93, bpfi: 8.07 },
  "FAG XCB7004-E-T-P4S-UL": { gamme: "20", bpfo: 4.48, bpfi: 6.52 },
  "CERAMICSPEED CORROTECX 020-7004 25° CSB P4S": { gamme: "20", bpfo: 5.29, bpfi: 7.71 },
  "CEROBEAR WL7004000038": { gamme: "20", bpfo: 4.42, bpfi: 6.58 },
};
const VIB_ROUL_DEF = { "100": "CEROBEAR WL7005000037", "20": "" };
const VIB_ESSAIS = [["sans", "Test sans roue"], ["roue", "Test avec roue"], ["equil", "Test avec roue après équilibrage"]];
const VIB_N = 262144, VIB_G = 9806.65, VIB_KRMS = Math.SQRT2 / Math.pow(1.5, 1.5);
const VIB_SEUIL = { rms: 0.9, balourd: 0.9, bpfo: 0.1, bpfi: 0.1, h: 0.1 }, VIB_DEC = { rms: 3, balourd: 3, bpfo: 4, bpfi: 4 };
// Vitesse (rpm), température (°C, facultative) et capteur (1 = côté douille, 2 = côté flasque) lus dans le nom du fichier.
// « C » + chiffre doit être suivi d'un séparateur : un suffixe comme « _c8f364 » n'est pas pris pour le capteur 8.
function vibNom(name) {
  const base = String(name).replace(/\.[^.]*$/, ""), mv = base.match(/^\s*(\d{3,6})/), caps = [...base.matchAll(/(?:^|[_\s])C(\d)(?![0-9a-z])/gi)];
  if (!mv || !caps.length) return null;
  const rest = base.slice(mv[0].length);
  const mt = rest.match(/(\d+(?:[.,]\d+)?)[\s_]*(?:°\s*C|C\s*°|degC|C(?=[_\s]|$))/) || rest.match(/_(\d+(?:[.,]\d+)?)__C\d/);
  return { v: parseInt(mv[1], 10), temp: mt ? parseFloat(mt[1].replace(",", ".")) : null, cap: parseInt(caps[caps.length - 1][1], 10) };
}
// Fichier .anl : en-tête de 43 octets puis accélération brute en entiers 16 bits (les 4 premiers échantillons sont ignorés).
function vibAnl(buf, name) {
  if (buf.byteLength < 43 + 2 * VIB_N) throw new Error(name + " : enregistrement trop court ou format inconnu");
  const dv = new DataView(buf), fs = dv.getUint32(1, true), ech = dv.getFloat64(5, true), sens = dv.getFloat32(13, true);
  if (!(fs >= 1000 && fs <= 200000) || !(sens > 0 && sens < 1e5) || !(ech > 0 && ech < 1e3)) throw new Error(name + " : en-tête .anl non reconnu");
  const n = Math.floor((buf.byteLength - 43) / 2) - 4, k = ech / sens * VIB_G, acc = new Float64Array(n);
  for (let i = 0; i < n; i++) acc[i] = dv.getInt16(43 + 2 * (i + 4), true) * k;
  return { fs, acc };
}
function vibFft(re, im) {
  const n = re.length, cs = new Float64Array(n / 2), sn = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) { cs[k] = Math.cos(2 * Math.PI * k / n); sn[k] = -Math.sin(2 * Math.PI * k / n); }
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, st = n / len;
    for (let i = 0; i < n; i += len) for (let j = 0; j < h; j++) { const a = i + j, b = a + h, wr = cs[j * st], wi = sn[j * st];
      const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
}
// Spectre de vitesse (CPM, mm/s RMS) identique à l'export FFT de Digivibe.
function vibSpectre(acc, fs) {
  const N = VIB_N; let m = 0; for (let i = 0; i < N; i++) m += acc[i]; m /= N;
  const re = new Float64Array(N), im = new Float64Array(N); let ws = 0;
  for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); ws += w; re[i] = (acc[i] - m) * w; }
  vibFft(re, im); const H = N / 2, f = new Float64Array(H), a = new Float64Array(H);
  for (let k = 0; k < H; k++) { const fr = k * fs / N, X = Math.hypot(re[k], im[k]) * 1.5 / ws, om = 2 * Math.PI * fr;
    let v = k ? X / om * ((om / fs / 2) / Math.tan(om / fs / 2)) : 0;
    if (fr < 60) { const x = fr * 4096 / fs; v *= 1 - (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1); }
    f[k] = fr * 60; a[k] = v * Math.min(k / 60, 1); }
  return { f, a };
}
// RMS du signal de vitesse (intégration par trapèzes, moins une moyenne glissante de 4096 points) : contrôle de stabilité.
function vibRmsT(acc, fs) {
  const n = acc.length; let m = 0; for (let i = 0; i < n; i++) m += acc[i]; m /= n;
  const vi = new Float64Array(n); for (let i = 1; i < n; i++) vi[i] = vi[i - 1] + ((acc[i] - m) + (acc[i - 1] - m)) / 2;
  for (let i = 0; i < n; i++) vi[i] /= fs;
  const r = j => vi[j < 0 ? Math.min(-j - 1, n - 1) : j >= n ? Math.max(2 * n - 1 - j, 0) : j];
  let s = 0, q = 0; for (let j = -2048; j <= 2047; j++) s += r(j);
  for (let i = 0; i < n; i++) { if (i) s += r(i + 2047) - r(i - 2049); const d = vi[i] - s / 4096; q += d * d; }
  return Math.sqrt(q / n);
}
function vibCsv(text) {
  const f = [], a = [];
  String(text).split(/\r?\n/).forEach(l => { l = l.trim(); if (!l) return;
    const p = l.includes(";") ? l.split(";").map(x => x.replace(",", ".")) : l.includes("\t") ? l.split("\t").map(x => x.replace(",", ".")) : l.split(",");
    const x = parseFloat(p[0]), y = parseFloat(p[1]); if (isFinite(x) && isFinite(y)) { f.push(x); a.push(y); } });
  return { f: Float64Array.from(f), a: Float64Array.from(a) };
}
// Indicateurs à partir du spectre : pic 1× à ±2 % de la vitesse nominale, BPFO/BPFI à ±0,5 % de coef × vitesse réelle,
// harmoniques kN à ±(k+2) raies, RMS spectral.
function vibAnalyse(sp, vNom, roul, rmsT) {
  const { f, a } = sp, L = f.length, R = VIB_ROUL[roul] || {};
  const ss = x => { let lo = 0, hi = L; while (lo < hi) { const md = (lo + hi) >> 1; if (f[md] < x) lo = md + 1; else hi = md; } return lo; };
  const amax = (lo, hi) => { hi = Math.min(hi, L); let k = Math.min(lo, L - 1); for (let i = lo; i < hi; i++) if (a[i] > a[k]) k = i; return k; };
  const parCpm = (fc, hw) => amax(ss(fc - hw), ss(fc + hw));
  const parRaies = (fc, h) => { let i = ss(fc); if (i >= L || (i > 0 && Math.abs(f[i - 1] - fc) <= Math.abs(f[i] - fc))) i = i - 1; return amax(Math.max(i - h, 0), Math.min(i + h + 1, L)); };
  const k = parCpm(vNom, 0.02 * vNom), vit = f[k], o = { vitesse_reelle: vit, balourd: a[k], f_balourd: f[k] };
  [["bpfo", R.bpfo], ["bpfi", R.bpfi]].forEach(([nm, c]) => { const th = (c || 0) * vit, j = parCpm(th, 0.005 * th); o[nm] = a[j]; o["f_" + nm] = f[j]; o["f_th_" + nm] = th; });
  const dep = []; [2, 3, 4, 5].forEach(h => { const j = parRaies(h * vit, h + 2); o[h + "N"] = a[j]; o["f_" + h + "N"] = f[j]; if (a[j] >= VIB_SEUIL.h) dep.push(h + "N=" + a[j].toFixed(3)); });
  o.verif_harmoniques = dep.length ? "NOK (" + dep.join(", ") + ")" : "OK";
  let q = 0; for (let i = 0; i < L; i++) q += a[i] * a[i]; o.rms = Math.sqrt(q) * VIB_KRMS;
  if (rmsT != null) o.rms_temporel = rmsT;
  Object.keys(o).forEach(x => { if (typeof o[x] === "number") o[x] = Math.round(o[x] * 1e5) / 1e5; });
  return o;
}
const vibFmt = (x, k) => { if (x == null || !isFinite(x)) return "—"; const d = VIB_DEC[k], p = Math.pow(10, -d); return (x < p ? "<" + p.toFixed(d) : x.toFixed(d)).replace(".", ","); };
const vibCol = m => m.vitesse_nominale.toLocaleString("fr-FR") + " rpm" + (m.temperature != null ? " · " + String(m.temperature).replace(".", ",") + " °C" : "");
// Essai proposé à l'ouverture selon l'étape de la turbine.
const vibEssaiDef = t => t.step === "te" || ((t.step === "ok" || t.step === "s1") && t.equilibrage === "oui") ? "equil" : t.step === "t4" || t.step === "ok" ? "roue" : "sans";
// Fenêtre « Essais vibratoires » d'une turbine : dépôt des fichiers, tableaux de suivi, export CSV, fiche imprimable.
function VibDialog({ t, gamme, readOnly, onClose, onSave, notify }) {
  const v0 = t.vib || {};
  const [essai, setEssai] = useState(() => vibEssaiDef(t));
  const [roul, setRoul] = useState(v0.roulement || VIB_ROUL_DEF[gamme] || "");
  const [data, setData] = useState(() => JSON.parse(JSON.stringify(v0.essais || {})));
  const [ordre, setOrdre] = useState(v0.ordre || "temp");
  const [busy, setBusy] = useState(""); const [dirty, setDirty] = useState(false);
  const spRef = useRef({}); const fileRef = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape" && !busy) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, busy]);
  const R = VIB_ROUL[roul];
  const roulOpts = Object.keys(VIB_ROUL).sort((a, b) => (VIB_ROUL[a].gamme === gamme ? 0 : 1) - (VIB_ROUL[b].gamme === gamme ? 0 : 1));
  // Changement de roulement : les mesures déposées dans cette fenêtre sont recalculées ; les autres sont signalées.
  const changeRoul = r => { setRoul(r); setDirty(true);
    setData(d => { const n = {}; Object.entries(d).forEach(([e, list]) => { n[e] = list.map(m => { const s = spRef.current[e + "|" + m.fichier];
      return s && VIB_ROUL[r] ? { ...m, ...vibAnalyse(s.sp, m.vitesse_nominale, r, s.rmsT), roul: r } : m; }); }); return n; }); };
  const onFiles = async e => { const files = [...(e.target.files || [])]; e.target.value = ""; if (!files.length) return;
    if (!R) { notify("Choisissez d'abord le roulement de la turbine.", true); return; }
    // Regroupement : l'enregistrement .anl est préféré à ses exports CSV ; un ..._FFT.csv peut être accompagné du signal temporel <nom>.csv.
    const by = {}; files.forEach(f => { const n = f.name, l = n.toLowerCase();
      if (l.endsWith(".anl")) (by[l.slice(0, -4)] = by[l.slice(0, -4)] || {}).anl = f;
      else if (l.endsWith("_fft.csv")) (by[l.slice(0, -8)] = by[l.slice(0, -8)] || {}).fft = f;
      else if (l.endsWith(".csv")) (by[l.slice(0, -4)] = by[l.slice(0, -4)] || {}).tps = f; });
    const keys = Object.keys(by).filter(k => by[k].anl || by[k].fft).sort(), ign = [], err = [], done = [];
    for (let i = 0; i < keys.length; i++) { const g = by[keys[i]], f = g.anl || g.fft, nm = vibNom(f.name);
      if (!nm) { ign.push(f.name); continue; }
      setBusy("Calcul en cours : " + (i + 1) + " / " + keys.length + " (" + f.name + ")"); await new Promise(r => setTimeout(r, 30));
      try { let sp, rmsT = null;
        if (g.anl) { const { fs, acc } = vibAnl(await f.arrayBuffer(), f.name); if (acc.length < VIB_N) throw new Error(f.name + " : enregistrement trop court"); sp = vibSpectre(acc, fs); rmsT = vibRmsT(acc, fs); }
        else { sp = vibCsv(await f.text()); if (sp.f.length < 100) throw new Error(f.name + " : spectre illisible");
          if (g.tps) { const x = vibCsv(await g.tps.text()).a; let q = 0; x.forEach(y => { q += y * y; }); if (x.length) rmsT = Math.sqrt(q / x.length); } }
        spRef.current[essai + "|" + f.name] = { sp, rmsT };
        done.push({ fichier: f.name, vitesse_nominale: nm.v, temperature: nm.temp, capteur: nm.cap, ...vibAnalyse(sp, nm.v, roul, rmsT), roul, at: iso(today0()) });
      } catch (x) { err.push(x.message || f.name); } }
    setBusy("");
    if (done.length) { setData(d => { const cur = (d[essai] || []).filter(m => !done.some(n => n.fichier === m.fichier)); return { ...d, [essai]: [...cur, ...done] }; }); setDirty(true); }
    const autres = files.length - keys.reduce((n, k) => n + (by[k].anl ? 1 : 0) + (by[k].fft ? 1 : 0) + (by[k].tps ? 1 : 0), 0);
    notify(done.length + " enregistrement" + (done.length > 1 ? "s" : "") + " calculé" + (done.length > 1 ? "s" : "") + (ign.length ? ". Nom non reconnu (vitesse et capteur C1/C2 attendus) : " + ign.join(", ") : "") + (err.length ? ". " + err.join(" ; ") : "") + (autres > 0 ? ". " + autres + " fichier(s) ignoré(s)" : "") + ".", !done.length || err.length > 0 || ign.length > 0);
  };
  const removeM = (e, fichier) => { setData(d => ({ ...d, [e]: (d[e] || []).filter(m => m.fichier !== fichier) })); delete spRef.current[e + "|" + fichier]; setDirty(true); };
  const save = async () => { const ok = await onSave({ roulement: roul, ordre, essais: Object.fromEntries(Object.entries(data).filter(([, l]) => l.length)), maj: iso(today0()) });
    if (ok !== false) { setDirty(false); notify("Essais vibratoires enregistrés sur la turbine " + t.num + "."); } };
  const exportCsv = () => { const cols = ["essai", "fichier", "dossier", "vitesse_nominale", "temperature", "capteur", "vitesse_reelle", "balourd", "f_balourd", "bpfo", "f_bpfo", "f_th_bpfo", "bpfi", "f_bpfi", "f_th_bpfi", "2N", "f_2N", "3N", "f_3N", "4N", "f_4N", "5N", "f_5N", "verif_harmoniques", "rms", "rms_temporel"];
    const cell = x => x == null ? "" : typeof x === "number" ? String(x).replace(".", ",") : /[;"\n]/.test(String(x)) ? '"' + String(x).replace(/"/g, '""') + '"' : String(x);
    const rows = VIB_ESSAIS.flatMap(([e, l]) => (data[e] || []).map(m => cols.map(c => cell(c === "essai" ? l : c === "dossier" ? "" : m[c])).join(";")));
    if (!rows.length) { notify("Aucune mesure à exporter.", true); return; }
    try { const url = URL.createObjectURL(new Blob(["﻿" + [cols.join(";"), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = t.num + "_valeurs_vibrations.csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    catch (x) { notify("Téléchargement impossible dans ce navigateur.", true); } };
  const sortL = list => { const l = list.map((m, i) => ({ m, i }));
    l.sort((a, b) => a.m.vitesse_nominale - b.m.vitesse_nominale || (ordre === "temp" ? ((a.m.temperature == null) - (b.m.temperature == null) || (a.m.temperature || 0) - (b.m.temperature || 0)) : 0) || a.i - b.i); return l.map(x => x.m); };
  const thS = { textAlign: "right", fontWeight: 600, fontSize: FZF.xs, color: T.ink700, padding: "4px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "normal", verticalAlign: "bottom" }; // v675 : en-têtes à la ligne, plus de défilement de côté
  const tdS = { textAlign: "right", padding: "4px 8px", borderBottom: "1px solid " + T.line, fontVariantNumeric: "tabular-nums", color: T.ink900, whiteSpace: "nowrap" };
  const libS = { ...tdS, textAlign: "left", color: T.ink700, whiteSpace: "normal", minWidth: 150 };
  const val = (m, k, seuil) => { const x = m ? m[k] : null, bad = seuil != null && x != null && x >= seuil; return <td key={(m ? m.fichier : "x") + k} style={{ ...tdS, color: bad ? T.red600 : T.ink900, fontWeight: bad ? 700 : 400 }}>{m ? vibFmt(x, k) : ""}</td>; };
  const tbl = (cap, list, titre, lignes, colsOf) => (<div style={{ marginTop: 12, minWidth: 0 }}>
    <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, marginBottom: 4 }}>{titre}</div>
    <div style={{ overflowX: "hidden" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm, fontFamily: T.font }}>
      <thead><tr><th style={{ ...thS, textAlign: "left" }}>N (rpm)</th>{colsOf.map(c => <th key={c.key} style={thS}>{c.label}</th>)}</tr></thead>
      <tbody>{lignes.map(([lib, fn]) => <tr key={lib}><td style={libS}>{lib}</td>{colsOf.map(c => fn(c))}</tr>)}</tbody></table></div></div>);
  // Tableaux d'un essai : suivi côté douille et côté flasque (sans roue) ; un tableau RMS / balourd par côté (avec roue).
  const renderEssai = (e, label) => { const list = sortL(data[e] || []); if (!list.length) return null;
    const stab = m => m.rms_temporel != null && m.rms ? Math.abs(m.rms_temporel / m.rms - 1) : null;
    const ctrl = m => { const s = stab(m), h = m.verif_harmoniques !== "OK", inst = s != null && s > 0.1;
      return <td key={m.fichier + "c"} style={{ ...tdS, whiteSpace: "normal", minWidth: 90, color: h || inst ? P.wait.ink : T.ink500, fontSize: FZF.xs }}>{[h ? "Harmoniques " + m.verif_harmoniques.slice(5, -1).replace(/\./g, ",") : "Harmoniques OK", s == null ? "" : inst ? "Instable (écart " + Math.round(s * 100) + " %)" : "Stable"].filter(Boolean).join(" · ")}</td>; };
    const roueRows = [["RMS côté douille (mm/s) < 0,9", c => val(c.m1, "rms", VIB_SEUIL.rms)], ["Balourd côté douille (mm/s) < 0,9", c => val(c.m1, "balourd", VIB_SEUIL.balourd)],
      ["RMS côté flasque (mm/s) < 0,9", c => val(c.m2, "rms", VIB_SEUIL.rms)], ["Balourd côté flasque (mm/s) < 0,9", c => val(c.m2, "balourd", VIB_SEUIL.balourd)]];
    if (e !== "sans") { const keys = [], map = {}; list.forEach(m => { const k = m.vitesse_nominale + "|" + (m.temperature ?? ""); if (!map[k]) { map[k] = { key: k, label: vibCol(m) }; keys.push(k); } if (!map[k]["m" + m.capteur]) map[k]["m" + m.capteur] = m; });
      return <div key={e}>{tbl(0, list, label, roueRows, keys.map(k => map[k]))}</div>; }
    const rows = [["Mesures RMS (mm/s) < 0,9", c => val(c, "rms", VIB_SEUIL.rms)], ["Fréquence BPFO (CPM)", c => <td key={c.fichier + "fo"} style={{ ...tdS, fontWeight: 600 }}>{Math.round(c.f_th_bpfo).toLocaleString("fr-FR")}</td>],
      ["Mesures BPFO (mm/s) < 0,1", c => val(c, "bpfo", VIB_SEUIL.bpfo)], ["Fréquence BPFI (CPM)", c => <td key={c.fichier + "fi"} style={{ ...tdS, fontWeight: 600 }}>{Math.round(c.f_th_bpfi).toLocaleString("fr-FR")}</td>],
      ["Mesures BPFI (mm/s) < 0,1", c => val(c, "bpfi", VIB_SEUIL.bpfi)], ["Balourd (mm/s) < 0,9", c => val(c, "balourd", VIB_SEUIL.balourd)],
      ["Vitesse mesurée (rpm)", c => <td key={c.fichier + "v"} style={{ ...tdS, color: T.ink500 }}>{Math.round(c.vitesse_reelle).toLocaleString("fr-FR")}</td>], ["Contrôles", ctrl]];
    return <div key={e}><div style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, marginTop: 14 }}>{label}</div>
      {[1, 2].map(cap => { const l = list.filter(m => m.capteur === cap); return l.length ? <React.Fragment key={cap}>{tbl(cap, l, cap === 1 ? "Suivi côté douille (capteur 1)" : "Suivi côté flasque (capteur 2)", rows, l.map(m => ({ ...m, key: m.fichier, label: vibCol(m) })))}</React.Fragment> : null; })}
      {list.some(m => m.capteur !== 1 && m.capteur !== 2) && <div style={{ fontSize: FZF.xs, color: P.wait.ink, marginTop: 4 }}>Capteur autre que C1 ou C2 : mesure listée ci-dessous mais absente des tableaux.</div>}</div>; };
  const P = phaseColors(), all = VIB_ESSAIS.flatMap(([e]) => (data[e] || []).map(m => ({ e, m })));
  const depasse = all.filter(({ e, m }) => m.rms >= VIB_SEUIL.rms || m.balourd >= VIB_SEUIL.balourd || (e === "sans" && (m.bpfo >= VIB_SEUIL.bpfo || m.bpfi >= VIB_SEUIL.bpfi))).length;
  const autreRoul = all.filter(({ m }) => m.roul && m.roul !== roul).length;
  const sel = { minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, maxWidth: "100%" };
  const lab = { display: "flex", flexDirection: "column", gap: 3, fontSize: FZF.xs, fontWeight: 600, color: T.ink700, minWidth: 0 };
  const close = () => { if (busy) return; if (dirty && !readOnly && !window.confirm("Fermer sans enregistrer les mesures sur la turbine ?")) return; onClose(); };
  return (<div style={{ position: "fixed", inset: 0, zIndex: 10010, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} data-vib-wrap="">
    <style>{"@media print{body *:not(:has([data-vib-print])):not([data-vib-print]):not([data-vib-print] *){display:none!important}html,body,body *:has([data-vib-print]){min-height:0!important;height:auto!important;overflow:visible!important}[data-vib-wrap]{position:static!important;display:block!important;padding:0!important}body *{visibility:hidden!important}[data-vib-print],[data-vib-print] *{visibility:visible!important}[data-vib-print]{position:static!important;width:100%!important;max-height:none!important;overflow:visible!important;border:none!important;box-shadow:none!important}[data-vib-noprint]{display:none!important}}"}</style>
    <div aria-hidden="true" onClick={close} style={{ position: "absolute", inset: 0, background: T.ink900, opacity: 0.45 }} data-vib-noprint="" />
    <div role="dialog" aria-modal="true" aria-label={"Essais vibratoires de la turbine " + t.num} data-vib-print="" style={{ position: "relative", background: T.card, color: T.ink900, border: "1px solid " + T.line, borderRadius: 12, boxShadow: T.shadowLg, width: "min(1400px,100%)", maxHeight: "92vh", overflow: "auto", padding: "16px 18px", fontFamily: T.font, boxSizing: "border-box" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 18 }}>Essais vibratoires · turbine <span style={{ fontFamily: T.fontMono }}>{t.num}</span></div>
        <span style={{ fontSize: FZF.sm, color: T.ink500 }}>{gammeL(gamme)}{t.affaire ? " · " + t.affaire : ""}{v0.maj ? " · enregistré le " + new Date(v0.maj + "T00:00:00").toLocaleDateString("fr-FR") : ""}</span>
      </div>
      <div style={{ fontSize: FZF.sm, color: T.ink700, marginTop: 6 }}>Roulement : <b>{roul || "à choisir"}</b>{R ? " · BPFO = " + String(R.bpfo).replace(".", ",") + " × RPM et BPFI = " + String(R.bpfi).replace(".", ",") + " × RPM" : ""}</div>
      <div data-vib-noprint="" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginTop: 12, padding: 10, background: T.surface, border: "1px solid " + T.line, borderRadius: 10 }}>
        <label style={lab}>Roulement<select disabled={readOnly || !!busy} value={roul} onChange={e => changeRoul(e.target.value)} style={sel}><option value="">Choisir…</option>{roulOpts.map(r => <option key={r} value={r}>{r} ({VIB_ROUL[r].gamme} kW)</option>)}</select></label>
        <label style={lab}>Essai des fichiers déposés<select disabled={readOnly || !!busy} value={essai} onChange={e => setEssai(e.target.value)} style={sel}>{VIB_ESSAIS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label style={lab}>Ordre à une même vitesse<select value={ordre} disabled={!!busy} onChange={e => { setOrdre(e.target.value); setDirty(true); }} style={sel}><option value="temp">Températures croissantes</option><option value="depot">Ordre de dépôt (chronologique)</option></select></label>
        {!readOnly && <><input ref={fileRef} type="file" multiple accept=".anl,.ANL,.csv" onChange={onFiles} style={{ display: "none" }} />
          <button type="button" style={btn("primary")} disabled={!!busy} onClick={() => fileRef.current && fileRef.current.click()}>Déposer des enregistrements</button></>}
        <div style={{ flexBasis: "100%", fontSize: FZF.xs, color: T.ink500, fontWeight: 400 }}>Fichiers DigivibeMX .anl, ou exports « …_FFT.csv » (avec leur « .csv » temporel si possible). Le nom donne la vitesse, la température et le capteur, par exemple 14000_45C__C1.anl (C1 = côté douille, C2 = côté flasque). Les fichiers ne sont pas conservés : seules les valeurs calculées le sont.</div>
      </div>
      {busy && <div role="status" style={{ marginTop: 10, fontSize: FZF.sm, color: P.wait.ink, background: P.wait.bg, borderRadius: 8, padding: "6px 10px" }}>{busy}</div>}
      {autreRoul > 0 && <div style={{ marginTop: 10, fontSize: FZF.sm, color: P.wait.ink, background: P.wait.bg, borderRadius: 8, padding: "6px 10px" }}>{autreRoul} mesure{autreRoul > 1 ? "s ont" : " a"} été calculée{autreRoul > 1 ? "s" : ""} avec un autre roulement : déposez de nouveau {autreRoul > 1 ? "leurs" : "son"} fichier{autreRoul > 1 ? "s" : ""} pour recalculer BPFO et BPFI.</div>}
      {!all.length ? <div style={{ fontSize: FZF.sm, color: T.ink500, padding: "18px 0" }}>Aucune mesure pour cette turbine. Choisissez l'essai puis déposez les enregistrements du banc.</div>
        : <>{VIB_ESSAIS.map(([e, l]) => renderEssai(e, l))}
          <div style={{ marginTop: 12, fontSize: FZF.sm, color: depasse ? T.red600 : T.ink700, fontWeight: depasse ? 700 : 400 }}>{depasse ? depasse + " mesure" + (depasse > 1 ? "s dépassent" : " dépasse") + " un critère (en rouge). La validation de la turbine reste à décider dans le rapport." : "Toutes les mesures respectent les critères du rapport."}</div>
          <details data-vib-noprint="" style={{ marginTop: 10 }}><summary style={{ cursor: "pointer", fontSize: FZF.sm, color: T.ink700, minHeight: 24 }}>Fichiers ({all.length})</summary>
            <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>{all.map(({ e, m }) => <li key={e + m.fichier} style={{ display: "flex", alignItems: "center", gap: 8, padding: "3px 0", borderTop: "1px solid " + T.line, fontSize: FZF.xs }}>
              <span style={{ fontFamily: T.fontMono, flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{m.fichier}</span><span style={{ color: T.ink500 }}>{(VIB_ESSAIS.find(x => x[0] === e) || [])[1]} · C{m.capteur}</span>
              {!readOnly && <button type="button" aria-label={"Retirer la mesure " + m.fichier} onClick={() => removeM(e, m.fichier)} style={{ ...btn(""), minHeight: 28, padding: "0 8px" }}>Retirer</button>}</li>)}</ul></details></>}
      <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 10 }}>Calcul identique à DigivibeMX : spectre de vitesse sur 262 144 points (fenêtre de Hann), vitesse réelle au pic 1×, BPFO et BPFI à ±0,5 % de la fréquence théorique, RMS spectral. Contrôles : harmoniques 2N à 5N &lt; 0,1 mm/s et écart RMS temporel / spectral &lt; 10 %.</div>
      <div data-vib-noprint="" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
        <button type="button" style={btn("")} disabled={!all.length} onClick={exportCsv}>Exporter le CSV des valeurs</button>
        <button type="button" style={btn("")} disabled={!all.length} onClick={() => window.print()}>Imprimer la fiche</button>
        <span style={{ flex: 1 }} />
        <button type="button" style={btn("")} onClick={close}>{readOnly ? "Fermer" : "Annuler"}</button>
        {!readOnly && <button type="button" style={btn("primary")} disabled={!!busy || !dirty} onClick={save}>Enregistrer sur la turbine</button>}
      </div>
    </div>
  </div>);
}

export function ProdTurbines({ doc, api, canEdit, owner, pjs }) {
  // Gamme affichée (100 kW ou 20 kW) : préférence d'affichage propre à ce navigateur.
  const [gamme, setGamme] = useState(() => { try { return localStorage.getItem("enogia_prodturb_gamme") === "20" ? "20" : "100"; } catch (e) { return "100"; } });
  useEffect(() => { try { localStorage.setItem("enogia_prodturb_gamme", gamme); } catch (e) { /* stockage indisponible */ } }, [gamme]);
  // Chaque élément reçoit son identifiant depuis sa clé (Firestore enregistre les éléments sans le champ id).
  // Seuls les éléments de la gamme affichée sont gardés : planning, stocks, dates et décomptes restent propres à chaque gamme.
  const buildS = g => { const d = doc || {}, dp = d.params || {};
    const o = { ...EMPTY_PROD, ...d, gamme: g, params: g === "20" ? { d: {}, l: {}, ...(dp.r20 || {}) } : { d: {}, l: {}, ...dp } };
    ["turbines", "arbres", "pieces", "roues", "injecteurs"].forEach(c => { o[c] = Object.fromEntries(Object.entries(d[c] || {}).filter(([, v]) => gammeOf(v) === g).map(([k, v]) => [k, { ...v, id: k }])); }); return o; };
  const S = useMemo(() => buildS(gamme), [doc, gamme]); // eslint-disable-line react-hooks/exhaustive-deps -- buildS ne lit que doc (listé), recréée à chaque rendu
  // Charge de l'équipe (commune aux deux gammes) : capacité = personnes × heures par semaine.
  const equipe = { ...EQUIPE_DEF, ...(((doc && doc.params) || {}).equipe || {}) };
  // Planification des deux gammes : le banc d'essai est commun (les passages de l'autre gamme entrent dans la file),
  // puis les lancements des turbines à lancer sont lissés sur la capacité de l'équipe, et tout est recalculé avec ces débuts.
  const plan = useMemo(() => { const og = gamme === "20" ? "100" : "20", So = buildS(og);
    const Mo1 = makeModel(So), M1 = makeModel({ ...S, benchExt: Mo1.benchJobs }), Mo2 = makeModel({ ...So, benchExt: M1.benchJobs });
    const launch = levelLaunch([M1, Mo2], (equipe.n * equipe.h) / 5);
    const Mo3 = makeModel({ ...So, launch }), Mf = makeModel({ ...S, benchExt: Mo3.benchJobs, launch }), Mof = makeModel({ ...So, benchExt: Mf.benchJobs, launch });
    return { og, So, M: Mf, Mo: Mof, launch }; }, [doc, gamme, S, equipe.n, equipe.h]); // eslint-disable-line react-hooks/exhaustive-deps -- buildS et equipe ne lisent que doc (listé)
  const other = useMemo(() => ({ g: plan.og, waiting: plan.Mo.live.filter(t => t.step === "tw").length }), [plan]);
  const M = plan.M;
  // Retards : éléments restés à une étape plus longtemps que sa durée déclarée (étapes sans durée exclues),
  // en ce moment et dans l'historique des étapes déjà quittées. Gamme affichée.
  const retards = useMemo(() => { const now = [], per = {};
    const bump = (kind, s, h, cur) => { const k = kind + ":" + s, p = per[k] = per[k] || { kind, s, cur: 0, past: 0, h: 0 }; if (cur) p.cur++; else p.past++; p.h += h; };
    const look = (kind, it) => { const d = M.dur(it.step); if (!d) return; const e = elapsed(it); if (e > d) { now.push({ kind, it, s: it.step, e, d }); bump(kind, it.step, (e - d) * H_PER_DAY, true); } };
    M.live.forEach(t => { if (t.step !== "ok") look("turbine", t); });
    Object.values(S.arbres).forEach(a => { if (!a.livree) look("arbre", a); });
    [["turbine", Object.values(S.turbines)], ["arbre", Object.values(S.arbres)]].forEach(([kind, list]) => list.forEach(it => (Array.isArray(it.hist) ? it.hist : []).forEach(h => {
      const d = M.dur(h.s); if (d && h.j > d) bump(kind, h.s, (h.j - d) * H_PER_DAY, false); })));
    now.sort((a, b) => (b.e - b.d) - (a.e - a.d));
    return { now, steps: Object.values(per).sort((a, b) => b.h - a.h || (b.cur + b.past) - (a.cur + a.past)) }; }, [S, M]);
  const lateOf = t => { const d = M.dur(t.step); if (!d || t.step === "ok") return 0; const e = elapsed(t); return e > d ? (e - d) * H_PER_DAY : 0; };
  const charge = useMemo(() => { const So = plan.So, Mo = plan.Mo;
    const a = workload(S, M, 8), b = workload(So, Mo, 8), byG = { [gamme]: a, [other.g]: b };
    return { byG, encours: a.encours + b.encours, alancer: a.alancer + b.alancer, autres: a.autres + b.autres, week100: byG["100"].week, week20: byG["20"].week }; }, [S, M, other, plan, gamme]);
  const P = phaseColors();
  const readOnly = !canEdit;
  const [tab, setTab] = useState(() => { try { const v = localStorage.getItem("enogia_prodturb_tab"); return TABS.some(t => t[0] === v) ? v : "accueil"; } catch (e) { return "accueil"; } });
  useEffect(() => { try { localStorage.setItem("enogia_prodturb_tab", tab); } catch (e) { /* stockage indisponible */ } }, [tab]);
  const [form, setForm] = useState(null); const [vibT, setVibT] = useState(null); const [toast, setToast] = useState(null); const tRef = useRef(null); const fileRef = useRef(null);
  // Annulation : chaque opération (les écritures faites dans la même seconde et demie) garde l'état d'avant, pour pouvoir y revenir.
  const undoRef = useRef({ stack: [], cur: null, timer: null, replay: false }); const exRef = useRef({ exMode: false }), rdRef = useRef({}); const undoFn = useRef(null); const [, setUndoTick] = useState(0);
  const notify = (msg, err) => { if (!err && undoRef.current.cur && !undoRef.current.replay) undoRef.current.cur.label = msg; setToast({ msg, err, undo: !err && !!undoRef.current.cur && !undoRef.current.replay }); clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(null), err ? 5200 : 4500); };
  // Toutes les écritures passent par A : elles sont enregistrées pour l'annulation (20 dernières opérations, en mémoire).
  const recWrite = (kind, c, id) => { const u = undoRef.current; if (u.replay) return;
    if (!u.cur) { u.cur = { label: "", ops: [], seen: {} }; u.stack.push(u.cur); if (u.stack.length > 20) u.stack.shift(); }
    const key = kind === "params" ? "params" : c + "/" + id, d = c === "_exresa" ? { _exresa: { rule: (rdRef.current.ex || {}).resa } } : (c === "equipe" || c === "resas") ? (rdRef.current.RD || doc || {}) : (doc || {});
    if (!u.cur.seen[key]) { u.cur.seen[key] = 1;
      u.cur.ops.push(kind === "params" ? { kind, prev: JSON.parse(JSON.stringify(d.params || { d: {}, l: {} })) } : { kind, c, id, prev: d[c] && d[c][id] ? JSON.parse(JSON.stringify(d[c][id])) : undefined }); }
    clearTimeout(u.timer); u.timer = setTimeout(() => { u.cur = null; setUndoTick(x => x + 1); }, 1500); setUndoTick(x => x + 1); };
  // Écriture brute : dans l'exemple fictif de l'onglet Équipe, « equipe », « resas » et la règle restent dans la page (rien n'est enregistré).
  const exRoute = c => exRef.current.exMode && (c === "equipe" || c === "resas" || c === "_exresa");
  const raw = { put: (c, id, d) => { if (exRoute(c)) { exRef.current.setEx(o => (c === "_exresa" ? { ...o, resa: d } : { ...o, [c]: { ...(o[c] || {}), [id]: d } })); return Promise.resolve(true); } return api.put(c, id, d); },
    del: (c, id) => { if (exRoute(c)) { exRef.current.setEx(o => { const n = { ...(o[c] || {}) }; delete n[id]; return { ...o, [c]: n }; }); return Promise.resolve(true); } return api.del(c, id); } };
  const A = { put: (c, id, d) => { recWrite("doc", c, id); return raw.put(c, id, d); }, del: (c, id) => { recWrite("doc", c, id); return raw.del(c, id); },
    setParams: p => { recWrite("params"); return api.setParams(p); } };
  const COLL_UNDO = { turbines: "turbine", arbres: "arbre", pieces: "pièce", roues: "roue", injecteurs: "injecteur", equipe: "personne", resas: "réservation" };
  const undoLabel = g => { if (!g) return ""; if (g.label) return g.label; const o = g.ops[0]; if (!o) return "dernière modification"; if (o.kind === "params") return "modification de la gamme ou de l'équipe"; if (o.c === "_exresa") return "modification de la règle des réservations";
    const x = o.prev || ((doc || {})[o.c] || {})[o.id] || {}; return "modification " + (COLL_UNDO[o.c] ? "de " + COLL_UNDO[o.c] + " " : "") + (x.num || [x.designation, x.ref].filter(Boolean).join(" ") || o.id) + (g.ops.length > 1 ? " (" + g.ops.length + " éléments)" : ""); };
  const undoLast = async () => { const u = undoRef.current; clearTimeout(u.timer); u.cur = null; const g = u.stack.pop(); setUndoTick(x => x + 1); if (!g) return;
    const label = undoLabel(g); let ok = true; u.replay = true;
    try { for (const o of [...g.ops].reverse()) { if (o.kind === "params") ok = (await api.setParams(o.prev)) !== false && ok; else if (o.prev === undefined) await raw.del(o.c, o.id); else ok = (await raw.put(o.c, o.id, o.prev)) !== false && ok; } }
    finally { u.replay = false; }
    notify(ok ? "Opération annulée : " + label + "." : "Annulation incomplète : vérifiez les données.", !ok); };
  undoFn.current = undoLast;
  // Ctrl+Z (ou Cmd+Z) hors d'un champ de saisie et hors d'une fenêtre ouverte annule aussi la dernière opération.
  useEffect(() => { const h = e => { if (!(e.ctrlKey || e.metaKey) || e.shiftKey || String(e.key).toLowerCase() !== "z") return;
      const el = e.target, tag = el && el.tagName; if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el && el.isContentEditable) || document.querySelector("[role=dialog]")) return;
      if (!undoRef.current.stack.length) return; e.preventDefault(); undoFn.current && undoFn.current(); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  const GCOLL = ["turbines", "arbres", "pieces", "roues", "injecteurs"];
  const put = async (c, id, data) => { const d = { ...data }; delete d.id; if (GCOLL.includes(c) && !d.gamme) d.gamme = gamme; const ok = await A.put(c, id, d); if (!ok) notify("Enregistrement impossible, réessayez dans un instant.", true); return ok; };
  const del = (c, id) => A.del(c, id);
  // Sauvegarde : export de toutes les données (les deux gammes) dans un fichier JSON, et import d'un tel fichier.
  const COLLS_X = ["turbines", "arbres", "pieces", "roues", "injecteurs", "equipe", "resas"];
  const COLL_L = { turbines: "turbines", arbres: "arbres", pieces: "pièces", roues: "références de roues", injecteurs: "références d'injecteurs", equipe: "personnes de l'équipe", resas: "réservations" };
  const exportData = () => { const d = doc || {}, data = {}; let n = 0;
    COLLS_X.forEach(c => { data[c] = d[c] || {}; n += Object.keys(data[c]).length; }); data.params = d.params || { d: {}, l: {} };
    const file = { format: "enogia-production-turbines", version: 1, exporte: new Date().toISOString(), data };
    try { const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "production-turbines-" + iso(today0()) + ".json"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000); notify("Export téléchargé : " + n + " éléments et les paramètres de gamme"); }
    catch (e) { notify("Téléchargement impossible dans ce navigateur.", true); } };
  const onImportFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch (err) { notify("Fichier illisible : ce n'est pas un fichier JSON valide.", true); return; }
    const data = j && typeof j === "object" ? (j.data && typeof j.data === "object" ? j.data : j) : null;
    const isObj = v => v && typeof v === "object" && !Array.isArray(v);
    if (!isObj(data) || !COLLS_X.some(c => isObj(data[c]))) { notify("Ce fichier ne contient pas de données Production turbines.", true); return; }
    // Seules les rubriques présentes dans le fichier sont importées (un ancien fichier sans « equipe » ne vide pas l'équipe).
    const has = c => isObj(data[c]);
    const clean = {}; COLLS_X.forEach(c => { clean[c] = Object.fromEntries(Object.entries(isObj(data[c]) ? data[c] : {}).filter(([k, v]) => k && isObj(v)).map(([k, v]) => { const o = { ...v }; delete o.id; return [k, o]; })); });
    const params = isObj(data.params) ? data.params : null;
    const counts = COLLS_X.filter(has).map(c => Object.keys(clean[c]).length + " " + COLL_L[c]).join(", ");
    setForm({ title: "Importer « " + f.name + " »", vals: { mode: "merge" },
      fields: [{ k: "mode", l: "Mode d'import", type: "select", opts: [["merge", "Ajouter et mettre à jour (les éléments absents du fichier sont gardés)"], ...(owner ? [["replace", "Tout remplacer (les éléments absents du fichier sont supprimés)"]] : [])],
        hint: "Le fichier contient " + counts + (params ? ", et les paramètres de gamme" : "") + ". Les deux gammes (100 kW et 20 kW) sont concernées." + (owner ? "" : " Seul le propriétaire peut tout remplacer.") }],
      onSave: async v => { const replace = owner && v.mode === "replace";
        if (replace && !window.confirm("Tout remplacer ? Dans les rubriques présentes dans le fichier, les éléments absents seront supprimés, dans les deux gammes.")) return false;
        let n = 0, k = 0, ko = 0;
        if (has("equipe") || has("resas")) { exRef.current.exMode = false; setExMode(false); } // vraies données : on quitte l'exemple fictif
        for (const c of COLLS_X.filter(has)) { for (const [id, o] of Object.entries(clean[c])) { if (await A.put(c, id, o)) n++; else ko++; }
          if (replace) for (const id of Object.keys((doc || {})[c] || {})) if (!clean[c][id]) { await A.del(c, id); k++; } }
        if (params) await A.setParams(params);
        const pl = x => x > 1 ? "s" : ""; notify("Import terminé : " + n + " élément" + pl(n) + " enregistré" + pl(n) + (k ? ", " + k + " supprimé" + pl(k) : "") + (ko ? ", " + ko + " en échec" : "") + ".", ko > 0); return true; } }); };
  // Durées et noms d'étapes : ceux du 100 kW à la racine de params (comme avant), ceux du 20 kW dans params.r20.
  // Compteur de départ du bilan : turbines équilibrées (et sorties du banc avec roue) avant la mise en place de l'historique.
  const openBilan0 = () => { const b0 = (S.params && S.params.bilan0) || {};
    setForm({ title: "Équilibrages antérieurs à l'historique (" + gammeL(gamme) + ")", vals: { equil: b0.equil || 0, roue: b0.roue || 0 },
      fields: [{ k: "equil", l: "Turbines ayant nécessité un équilibrage, non enregistrées dans la page", type: "number", hint: "Ne comptez pas celles déjà passées par l'étape « Équilibrage » dans la page : elles sont comptées automatiquement." },
        { k: "roue", l: "Turbines sorties du banc avec roue sur la même période (facultatif)", type: "number", hint: "Sert au pourcentage. Laissez 0 si vous ne le connaissez pas." }],
      onSave: async v => { const dp = (doc && doc.params) || {}, b = { equil: Math.max(0, Number(v.equil) || 0), roue: Math.max(0, Number(v.roue) || 0), date: iso(today0()) };
        const ok = await A.setParams(gamme === "20" ? { ...dp, r20: { ...(dp.r20 || {}), bilan0: b } } : { ...dp, bilan0: b });
        if (ok !== false) notify("Compteur enregistré : " + b.equil + " équilibrage" + (b.equil > 1 ? "s" : "") + " antérieur" + (b.equil > 1 ? "s" : "") + " à l'historique."); return ok; } }); };
  const saveParams = p => { const dp = (doc && doc.params) || {};
    return gamme === "20" ? A.setParams({ ...dp, r20: { ...p, ...(dp.r20 && dp.r20.bilan0 ? { bilan0: dp.r20.bilan0 } : {}) } }) : A.setParams({ ...p, ...(dp.r20 ? { r20: dp.r20 } : {}), ...(dp.equipe ? { equipe: dp.equipe } : {}), ...(dp.resa ? { resa: dp.resa } : {}), ...(dp.bilan0 ? { bilan0: dp.bilan0 } : {}), ...(dp.livr ? { livr: dp.livr } : {}), ...(dp.projets ? { projets: dp.projets } : {}) }); };
  // Pièces : vérifie le stock, le décompte (ou le restitue en reculant) puis renvoie la trace des pièces montées.
  const applyStock = async (kind, item, newStep, skip) => {
    if (skip || item.step === newStep) return { conso: item.conso || {} };
    const r = stockPlan(S, kind, item, newStep);
    if (r.missing.length) return { error: "Stock insuffisant pour « " + M.lbl(newStep) + " » : il manque " + r.missing.join(", ") + "." };
    for (const [id, n] of Object.entries(r.qte)) await put("pieces", id, { ...S.pieces[id], qte: n });
    return { conso: r.conso };
  };
  // Historique des étapes (40 dernières) : étape quittée, dates d'entrée et de sortie, jours ouvrés passés. Sert au suivi des dépassements.
  const withHist = (n, old) => (n.step !== old.step && old.since) ? { ...n, hist: [...(Array.isArray(old.hist) ? old.hist : []), { s: old.step, du: old.since, au: iso(today0()), j: elapsed(old) }].slice(-40) } : n;
  const withConso = (o, conso) => { const n = { ...o }; delete n.deduire; if (conso && Object.keys(conso).length) n.conso = conso; else delete n.conso; return n; };
  // Si le changement d'étape est refusé (arbre, roue ou stock), les autres champs de la fiche sont quand même enregistrés.
  // Banc d'essai commun : turbines (des deux gammes) en attente, dans l'ordre de passage, et turbines déjà au banc.
  const benchQueue = useMemo(() => { const d = (doc && doc.turbines) || {};
    const rk = t => typeof t.rangBanc === "number" ? t.rangBanc : Infinity;
    const wait = Object.entries(d).filter(([, t]) => t.step === "tw" && !t.livree).map(([k, t]) => ({ ...t, id: k }))
      .sort((a, b) => rk(a) - rk(b) || (a.since || "").localeCompare(b.since || "") || sortNum(a, b));
    const onBench = Object.entries(d).filter(([, t]) => ["t2", "t3", "t4", "te"].includes(t.step) && !t.livree).map(([k, t]) => ({ ...t, id: k }));
    return { wait, onBench, pos: Object.fromEntries(wait.map((t, i) => [t.id, i + 1])) }; }, [doc]);
  const openBenchOrder = () => setForm({ title: "Ordre de passage au banc", vals: { file: benchQueue.wait.map(t => ({ id: t.id, label: t.num, sub: gammeL(gammeOf(t)) + (t.affaire ? ", " + t.affaire : "") })) },
    fields: [{ k: "file", l: "Turbines étanches en attente (100 kW et 20 kW, banc commun)", type: "order" }],
    onSave: async v => { const d = (doc && doc.turbines) || {}; let ok = true;
      for (const [i, it] of (v.file || []).entries()) { const t = d[it.id]; if (t && t.rangBanc !== i + 1) ok = (await A.put("turbines", it.id, { ...t, gamme: gammeOf(t), rangBanc: i + 1 })) && ok; }
      notify(ok ? "Ordre de passage au banc enregistré" : "Une partie de l'ordre n'a pas pu être enregistrée.", !ok); return ok; } });
  // Table de montage (une par gamme) : carters câblés en attente, dans l'ordre de passage, et turbine déjà sur la table.
  const tableQueue = useMemo(() => { const rk = t => typeof t.rangTable === "number" ? t.rangTable : Infinity;
    const wait = Object.values(S.turbines).filter(t => t.step === "cc" && !t.livree).sort((a, b) => rk(a) - rk(b) || (a.since || "").localeCompare(b.since || "") || sortNum(a, b));
    const onTable = Object.values(S.turbines).filter(t => t.step === "a1" && !t.livree);
    return { wait, onTable, pos: Object.fromEntries(wait.map((t, i) => [t.id, i + 1])) }; }, [S]);
  const openTableOrder = () => setForm({ title: "Ordre de passage à la table de montage " + gammeL(gamme), vals: { file: tableQueue.wait.map(t => ({ id: t.id, label: t.num, sub: t.affaire || "" })) },
    fields: [{ k: "file", l: "Carters câblés en attente d'assemblage", type: "order" }],
    onSave: async v => { let ok = true;
      for (const [i, it] of (v.file || []).entries()) { const t = S.turbines[it.id]; if (t && t.rangTable !== i + 1) ok = (await put("turbines", it.id, { ...t, rangTable: i + 1 })) && ok; }
      notify(ok ? "Ordre de passage à la table enregistré" : "Une partie de l'ordre n'a pas pu être enregistrée.", !ok); return ok; } });
  // Roue : elle sort du stock de roues équilibrées quand la turbine arrive au banc d'essai avec roue (elle y est montée),
  // et y revient si la turbine repasse avant cette étape. roueSortie garde la référence de roue retirée.
  const roueOf = ref => Object.values(S.roues).find(x => normTxt(x.ref) === normTxt(ref));
  const roueMove = (old, t, skip) => { const oI = TI[old.step] ?? 0, nI = TI[t.step] ?? 0;
    if (!skip && oI < TI.t4 && nI >= TI.t4 && !old.roueSortie) { const rr = roueOf(t.roue);
      if (!rr || (+rr.qte || 0) < 1) return { error: "Aucune roue " + (t.roue || "") + " équilibrée en stock : la turbine ne peut pas passer au banc d'essai avec roue." };
      return { out: rr }; }
    if (oI >= TI.t4 && nI < TI.t4 && old.roueSortie) return { back: old.roueSortie };
    return null; };
  // Sortie du stock des turbines prêtes : uniquement par l'outil de production ORC du site (turbine « marquée installée »,
  // champ sortieOrc écrit par le site). La page ne fait que lire ce champ ; elle ne propose aucune sortie manuelle.
  const installee = t => !!(t && t.sortieOrc);
  const saveTurbine = async (old, nv, isNew) => {
    // Avertissement si la table de montage de la gamme est déjà occupée par une autre turbine.
    const toTable = nv.step === "a1" && old.step !== "a1" && (TI[old.step] ?? 0) < IA1;
    if (toTable) { const occ = tableQueue.onTable.filter(x => x.id !== old.id);
      if (occ.length && !window.confirm("La table de montage " + gammeL(gamme) + " est déjà occupée par " + occ.map(x => x.num).join(", ") + ". Mettre quand même " + (nv.num || old.num) + " en assemblage ?")) return false; }
    if ((TI[nv.step] ?? 0) >= IA1 && (TI[old.step] ?? 0) < IA1 && typeof old.rangTable === "number") nv = { ...nv, rangTable: null };
    // Avertissement si le banc (commun aux deux gammes) est déjà occupé par une autre turbine.
    const toBench = ["t2", "t3", "t4", "te"].includes(nv.step) && !["t2", "t3", "t4", "te"].includes(old.step);
    if (toBench) { const occ = benchQueue.onBench.filter(x => x.id !== old.id);
      if (occ.length && !window.confirm("Le banc d'essai est déjà occupé par " + occ.map(x => x.num).join(", ") + ". Mettre quand même " + (nv.num || old.num) + " au banc ?")) return false; }
    if (toBench && typeof old.rangBanc === "number") { old = { ...old }; nv = { ...nv, rangBanc: null }; }
    const r = moveTurbine(S, M, old, nv);
    const eqErr = !r.error && nv.step && nv.step !== old.step ? equilErr({ ...old, ...nv }, nv.step) : null;
    const rm = r.error || eqErr ? null : roueMove(old, r.turbine, isNew && nv.deduire !== "oui");
    // Le stock se calcule avec les valeurs saisies dans la fiche (type LT / MT notamment), à partir de l'étape actuelle.
    const st = r.error || eqErr || (rm && rm.error) ? null : await applyStock("turbine", { ...r.turbine, step: old.step, conso: old.conso }, r.turbine.step, isNew && nv.deduire !== "oui");
    const err = r.error || eqErr || (rm && rm.error) || st.error;
    if (err) {
      if (!isNew && nv.step && nv.step !== old.step) { const keep = moveTurbine(S, M, old, { ...nv, step: old.step });
        if (!keep.error) { const t = withConso(keep.turbine, old.conso); if (await put("turbines", t.id, t)) { notify(err + " Les autres modifications de la fiche sont enregistrées ; l'étape reste « " + M.lbl(old.step) + " ».", true); return true; } } }
      notify(err, true); return false; }
    if (r.msg) notify(r.msg); let t = withHist(withConso(r.turbine, st.conso), old);
    if (rm && rm.out) { await put("roues", rm.out.id, { ...rm.out, qte: Math.max(0, (+rm.out.qte || 0) - 1) }); t = { ...t, roueSortie: rm.out.id }; }
    if (rm && rm.back) { const rr = S.roues[rm.back]; if (rr) await put("roues", rr.id, { ...rr, qte: (+rr.qte || 0) + 1 }); t = { ...t }; delete t.roueSortie; }
    return put("turbines", t.id, t); };
  const saveArbre = async (a, nv, isNew) => { const n0 = { ...a, ...nv };
    const st = await applyStock("arbre", { ...n0, step: a.step, conso: a.conso }, n0.step, isNew && nv.deduire !== "oui");
    if (st.error) {
      if (!isNew && n0.step !== a.step) { const k = withConso({ ...n0, step: a.step }, a.conso); if (await put("arbres", k.id, k)) { notify(st.error + " Les autres modifications de la fiche sont enregistrées ; l'étape reste « " + M.lbl(a.step) + " ».", true); return true; } }
      notify(st.error, true); return false; }
    const n = withHist(withConso(n0, st.conso), a); if (n.step !== a.step || !n.since) n.since = iso(today0()); return put("arbres", n.id, n); };
  const isRoue = p => normTxt(p.designation).startsWith("roue");
  const lotOffset = x => { const i = RI[x.step] ?? 0; let o = 0;
    for (let j = i; j < RI.r3; j++) { const id = R_STEPS[j].id;
      if (j === i && id === "r2" && parseD(x.retour)) { o += Math.max(0, wdBetween(T0(), parseD(x.retour))); continue; }
      o += j === i ? Math.max(0, M.dur(id) - elapsed(x)) : M.dur(id); }
    return o; };
  // Passage d'un lot de roues : à « Équilibrées, en stock », sa quantité s'ajoute au stock de roues équilibrées de même référence et le lot disparaît.
  const saveLot = async (lot, nv) => { const n = { ...lot, ...nv, statut: "equil" };
    if (n.step === "r3") { const ref = n.ref || n.designation || "Roues"; const r = Object.values(S.roues).find(x => normTxt(x.ref) === normTxt(ref));
      const ok = r ? await put("roues", r.id, { ...r, qte: (+r.qte || 0) + (+n.qte || 0) }) : await put("roues", newId(), { ref, qte: +n.qte || 0 });
      if (!ok) return false; await del("pieces", n.id); notify((+n.qte || 0) + " roues " + ref + " ajoutées au stock de roues équilibrées"); return true; }
    if (n.step !== lot.step || !n.since) n.since = iso(today0()); return put("pieces", n.id, n); };
  const openLot = l => setForm({ title: "Roues " + (l.ref || "") + " à équilibrer", vals: l,
    fields: [{ k: "ref", l: "Référence de roue", req: true, list: Object.values(S.roues).map(r => r.ref).filter(Boolean).sort() }, { k: "qte", l: "Quantité", type: "number", req: true },
      { k: "step", l: "Étape actuelle", type: "select", opts: R_STEPS.map(s => [s.id, M.lbl(s.id)]), hint: "À « Équilibrées, en stock », les roues passent dans le stock de roues équilibrées." },
      { k: "retour", l: "Retour prévu de l'équilibrage", type: "date", show: v => v.step === "r2", hint: "Remplace la durée standard dans le calcul des dates." },
      { k: "po", l: "N° de PO" }, { k: "fournisseur", l: "Fournisseur" }, { k: "note", l: "Note", type: "textarea" }],
    onSave: v => saveLot(l, v), extra: [{ l: "Supprimer", danger: true, fn: () => del("pieces", l.id) }] });
  // Reconditionnement : à « Dissociée », la turbine d'origine devient deux entités : un carter câblé (même numéro que la turbine)
  // et un arbre (numéro et PO, comme les arbres en montage). Arbre conforme → arbres à « Contrôle de l'équilibrage ».
  // Carter conforme → turbines à « Carter câblé » ; sinon décâblage, puis turbines à « Câblage ».
  const recoTurbine = async (n, step) => { if (n.turbineId && S.turbines[n.turbineId]) return true; const id = newId();
    const ok = await put("turbines", id, { num: n.num, affaire: n.affaire ? n.affaire + " (reconditionnée)" : "Reconditionnée", type: n.type || "", roue: "", step, since: iso(today0()), ordre: Math.max(0, ...M.live.map(x => x.ordre || 0)) + 1, arbreId: null });
    if (ok) { n.turbineId = id; notify("Carter câblé " + n.num + " réintégré au flux des turbines, à « " + M.lbl(step) + " »"); } return ok; };
  const saveReco = async (old, nv) => { const n = { ...old, ...nv, statut: "reco" }; const k = recoKind(n), I = KI[k]; const oI = I[old.step] ?? 0, tI = I[n.step] ?? 0;
    if (tI > oI) {
      const miss = recoUnanswered({ ...old, checks: n.checks }, n.step);
      if (miss.length) { notify("Indiquez OK ou NOK pour chaque contrôle de « " + miss.map(s => M.lbl(s)).join(" », « ") + " » avant de passer à la suite.", true); return false; }
      if (k === "reco" && tI >= QI.qd) {
        if (!n.arbreNum || !n.arbrePo) { notify("Renseignez le numéro et la PO de l'arbre dans la fiche avant de dissocier la turbine.", true); return false; }
        const day = iso(today0());
        if (!n.arbreRecoId) { const id = newId(); if (!(await put("pieces", id, { statut: "reco", part: "arbre", num: n.arbreNum, ref: n.arbrePo, origine: n.num, affaire: n.affaire || "", step: "q5", since: day, checks: {} }))) return false; n.arbreRecoId = id; }
        if (!n.carterRecoId) { const id = newId(); if (!(await put("pieces", id, { statut: "reco", part: "carter", num: n.num, affaire: n.affaire || "", type: n.type || "", step: "q6", since: day, checks: {} }))) return false; n.carterRecoId = id; }
        n.step = "qd"; notify("Turbine " + n.num + " dissociée : carter câblé " + n.num + " et arbre " + n.arbreNum + " en reconditionnement");
      }
      if (k === "recoA" && oI <= QAI.q5 && tI > QAI.q5) {
        // Conforme : l'arbre rejoint les arbres à « Contrôle de l'équilibrage » et la ligne de reconditionnement disparaît (statut recofini).
        // Non conforme : on choisit entre un renvoi en équilibrage (arbres à « Préparation envoi équilibrage ») et le rebut.
        if (recoAllOk(n, "q5")) { if (!n.arbreId) { const id = newId(); if (!(await put("arbres", id, { num: n.num, ref: n.ref || "", step: "b3", since: iso(today0()) }))) return false;
          n.arbreId = id; } n.statut = "recofini"; notify("Arbre " + n.num + " conforme : réintégré au flux des arbres, à « " + M.lbl("b3") + " »."); }
        else if (!nv.decision) { const base = { ...old, ...nv }; setForm(null); setTimeout(() => openArbreNc(old, base), 0); return false; }
        else if (nv.decision === "equil") { if (!n.arbreId) { const id = newId(); if (!(await put("arbres", id, { num: n.num, ref: n.ref || "", step: "bp", since: iso(today0()), nbReequil: 1 }))) return false;
            n.arbreId = id; } n.reequil = true; n.statut = "recofini"; notify("Arbre " + n.num + " non conforme : renvoyé aux arbres à « " + M.lbl("bp") + " »."); }
        else { n.arbreNok = true; n.statut = "rebut"; n.rebutAt = iso(today0()); const ok = await put("pieces", n.id, { ...n, step: "qaf", since: iso(today0()), decision: undefined });
          if (ok !== false) notify("Arbre " + n.num + " mis au rebut" + (nv.rebutMotif ? " : " + nv.rebutMotif : "") + "."); return ok; }
        delete n.decision; n.step = "qaf"; }
      if (k === "recoC") {
        if (oI <= QCI.q6 && tI > QCI.q6) {
          if (recoAllOk(n, "q6")) { if (!(await recoTurbine(n, "cc"))) return false; n.step = "qcf"; }
          else if (tI > QCI.q7) { if (!(await recoTurbine(n, "c6"))) return false; n.step = "qcf"; }
          else n.step = "q7"; }
        else if (oI === QCI.q7 && tI > QCI.q7) { if (!(await recoTurbine(n, "c6"))) return false; n.step = "qcf"; }
      }
    }
    if (n.step !== old.step || !n.since) n.since = iso(today0()); return put("pieces", n.id, n); };
  // Arbre reconditionné non conforme : renvoi en équilibrage ou rebut (arbre en banane, portée de roulement endommagée…).
  const openArbreNc = (old, base) => { const nok = RECO_CHECKS.q5.filter(c => ((base.checks || {}).q5 || {})[c.id] === "nok").map(c => c.l);
    setForm({ title: "Arbre " + base.num + " non conforme", vals: { decision: "equil", rebutMotif: "" },
      fields: [{ k: "decision", l: "Que devient l'arbre ?", type: "select", opts: [["equil", "Le renvoyer en équilibrage (préparation envoi équilibrage)"], ["rebut", "Le mettre au rebut"]],
          hint: "Contrôles NOK : " + (nok.join(", ") || "—") + "." },
        { k: "rebutMotif", l: "Motif du rebut", type: "textarea", req: v => v.decision === "rebut", show: v => v.decision === "rebut", hint: "Par exemple : arbre en banane, portée de roulement endommagée." }],
      onSave: v => saveReco(old, { ...base, decision: v.decision, rebutMotif: v.decision === "rebut" ? v.rebutMotif : "" }) }); };
  const openReco = x => { const isNew = !x; x = x || { id: newId(), statut: "reco", num: gammePrefix(gamme), type: "", step: "q1", checks: {}, since: iso(today0()) };
    const k = recoKind(x), steps = KSTEPS[k]; const vals = { ...x, type: turbineType(x) }; const chk = [];
    steps.forEach(st => (RECO_CHECKS[st.id] || []).forEach(c => { const key = "chk_" + st.id + "_" + c.id; vals[key] = ((x.checks || {})[st.id] || {})[c.id] || "";
      chk.push({ k: key, l: c.l, type: "select", opts: [["", "À contrôler"], ["ok", "OK"], ["nok", "NOK"]], show: v => v.step === st.id }); }));
    const stepF = { k: "step", l: "Étape actuelle", type: "select", opts: steps.map(s => [s.id, PHASES[s.ph] + " : " + M.lbl(s.id)]), hint: "Les contrôles affichés dessous sont ceux de l'étape choisie." };
    const proj = { k: "affaire", l: "Projet d'origine", hint: "Par exemple : PJ405 - CDA." };
    const typeF = { k: "type", l: "Type de turbine", type: "select", opts: [["", "Non précisé"], ["LT", "LT"], ["MT", "MT"]] };
    const head = k === "recoA" ? [{ k: "num", l: "Numéro de l'arbre", req: true, hint: "Par exemple : #3/21." }, { k: "ref", l: "N° de PO de l'arbre" }, { k: "origine", l: "Turbine d'origine" }, proj]
      : k === "recoC" ? [{ k: "num", l: "Numéro du carter câblé (turbine d'origine)", req: true }, proj, typeF]
      : [{ k: "num", l: "Numéro de turbine", req: true, hint: "Turbine " + gammeL(gamme) + " : " + gammePrefix(gamme) + "XXXXXXX." }, proj, typeF];
    const split = k === "reco" ? [{ k: "arbreNum", l: "Numéro de l'arbre", show: v => v.step === "q4", hint: "Nécessaire pour dissocier la turbine. Même identification que les arbres en montage, par exemple #3/21." },
      { k: "arbrePo", l: "N° de PO de l'arbre", show: v => v.step === "q4", hint: "Par exemple : PO2026_254." }] : [];
    const title = isNew ? "Nouvelle turbine reconditionnée" : KLABEL[k] + " " + x.num;
    setForm({ title, vals, fields: [...head, stepF, ...chk, ...split, { k: "note", l: "Note", type: "textarea" }],
      onSave: v => { const checks = {}; steps.forEach(st => (RECO_CHECKS[st.id] || []).forEach(c => { const r = v["chk_" + st.id + "_" + c.id]; if (r) { checks[st.id] = checks[st.id] || {}; checks[st.id][c.id] = r; } }));
        const base = { step: v.step, note: v.note, checks }; head.concat(split).forEach(f => { base[f.k] = v[f.k]; });
        return saveReco(isNew ? { ...x, step: v.step } : x, base); },
      extra: isNew ? [] : [{ l: "Supprimer", danger: true, fn: () => del("pieces", x.id) }] }); };
  const itemOf = (kind, id) => kind === "turbine" ? S.turbines[id] : kind === "arbre" ? S.arbres[id] : S.pieces[id];
  const itemName = (kind, x) => !x ? "" : kind === "roue" ? (x.ref || x.designation || "Roues") + " ×" + (+x.qte || 0) : x.num;
  const openItem = (kind, x) => { if (!x) return; if (kind === "turbine") openTurbine(x); else if (kind === "arbre") openArbre(x); else if (kind.startsWith("reco")) openReco(x); else openLot(x); };
  const deduireField = (isNew, first) => ({ k: "deduire", l: "Déduire du stock les pièces des étapes déjà faites", type: "select", opts: [["oui", "Oui, les sortir du stock maintenant"], ["non", "Non, elles sont déjà sorties du stock"]], show: v => isNew && v.step !== first, hint: "Seulement à la création. Ensuite, chaque changement d'étape met le stock à jour." });

  /* ---- fiches ---- */
  const openTurbine = t => {
    const isNew = !t;
    t = t || { id: newId(), num: gammePrefix(gamme), affaire: "", roue: "", step: "att", ordre: Math.max(0, ...M.live.map(x => x.ordre || 0)) + 1, arbreId: null, since: iso(today0()) };
    const roueRefs = Object.values(S.roues).map(r => r.ref).filter(Boolean).sort(); if (t.roue && !roueRefs.includes(t.roue)) roueRefs.push(t.roue);
    const av = M.availableArbres();
    const arbreOpts = [["", "Aucun (affectation automatique)"], ...(t.arbreId && S.arbres[t.arbreId] ? [[t.arbreId, "Arbre " + S.arbres[t.arbreId].num]] : []), ...av.map(a => [a.id, "Arbre " + a.num + " (disponible)"])];
    setForm({ title: isNew ? "Nouvelle turbine" : "Turbine " + t.num, vals: { ...t, type: turbineType(t), arbreId: t.arbreId || "", deduire: "oui" },
      fields: [
        { k: "num", l: "Numéro de turbine", req: true, hint: "Turbine " + gammeL(gamme) + " : " + gammePrefix(gamme) + "XXXXXXX." }, { k: "affaire", l: "Affaire / client", list: pjs && pjs.length ? pjs : undefined, hint: pjs && pjs.length ? "Choisissez le PJ de l'ORC qui recevra la turbine (vide : stock)." : undefined },
        { k: "type", l: "Type de turbine", type: "select", opts: [["", "Non précisé"], ["LT", "LT"], ["MT", "MT"]], hint: "Détermine les isolants DC014 utilisables : PEEK pour MT ; POMC ou PEEK pour LT." },
        { k: "roue", l: "Roue attribuée", type: "select", opts: [["", "Non attribuée"], ...roueRefs.map(r => [r, r])], hint: "Sans roue, la turbine s'arrête en « Stock testée sans roue » après le banc d'essai sans roue." },
        { k: "equilibrage", l: "Équilibrage", type: "select", opts: [["", "Non"], ["oui", "Oui, équilibrage nécessaire"]], show: v => (TI[v.step] ?? 0) >= TI.t4, hint: "Selon le résultat du banc d'essai avec roue. « Oui » ajoute l'étape « Équilibrage » (7 h), sur le banc d'essai, avant que la turbine soit prête." },
        { k: "step", l: "Étape actuelle", type: "select", opts: T_STEPS.map(s => [s.id, PHASES[s.ph] + " : " + M.lbl(s.id)]) },
        { k: "lancement", l: "Lancement prévu", type: "date", show: v => v.step === "att" },
        deduireField(isNew, "att"),
        { k: "arbreId", l: "Arbre", type: "select", opts: arbreOpts, hint: "Obligatoire à partir de l'assemblage : seul un arbre équilibré peut être affecté." },
        { k: "note", l: "Note", type: "textarea" },
      ],
      onSave: v => saveTurbine(t, v, isNew),
      extra: isNew ? [] : [
                { l: "Essais vibratoires" + (t.vib && t.vib.essais && Object.keys(t.vib.essais).length ? " (" + Object.values(t.vib.essais).reduce((n, l) => n + l.length, 0) + ")" : ""), fn: () => { setVibT(t); } },
                { l: "Supprimer", danger: true, fn: async () => { if (!window.confirm("Supprimer la turbine " + t.num + " ? Son arbre éventuel retourne en stock.")) return false; await del("turbines", t.id); notify(t.num + " supprimée"); } },
      ] });
  };
  const openArbre = a => {
    const isNew = !a; a = a || { id: newId(), num: "", ref: "", step: "b0", since: iso(today0()) };
    setForm({ title: isNew ? "Nouvel arbre" : "Arbre " + a.num, vals: { ...a, deduire: "oui" },
      fields: [
        { k: "num", l: "Numéro d'arbre", req: true }, { k: "ref", l: "Référence" },
        { k: "step", l: "Étape actuelle", type: "select", opts: A_STEPS.map(s => [s.id, M.lbl(s.id)]) },
        { k: "lancement", l: "Lancement prévu", type: "date", show: v => v.step === "b0" },
        { k: "retour", l: "Retour prévu de l'équilibrage", type: "date", show: v => v.step === "b2", hint: "Remplace la durée standard dans le calcul des dates." },
        deduireField(isNew, "b0"),
        { k: "note", l: "Note", type: "textarea" },
      ],
      onSave: v => saveArbre(a, v, isNew),
      extra: isNew ? [] : [...(a.step === "b3" ? [{ l: "Équilibrage non conforme", fn: async () => { const ok = await saveArbre(a, { step: "bp", nbReequil: (a.nbReequil || 0) + 1 });
          if (ok) notify("Arbre " + a.num + " renvoyé à « " + M.lbl("bp") + " » pour être rééquilibré"); return ok; } }] : []), { l: "Supprimer", danger: true, fn: async () => { if (!window.confirm("Supprimer l'arbre " + a.num + " ?")) return false; await del("arbres", a.id); } }] });
  };
  const openPiece = (p, statut) => {
    const isNew = !p; p = p || { id: newId(), statut: statut || "appro", designation: "", ref: "", qte: 1, cqEtat: "en attente", since: iso(today0()) };
    setForm({ title: isNew ? "Nouvelle pièce" : (p.designation || "Pièce"), vals: p,
      fields: [
        { k: "designation", l: "Désignation", req: true }, { k: "ref", l: "Référence" }, { k: "qte", l: "Quantité", type: "number" },
        { k: "po", l: "N° de PO", req: v => v.statut === "appro", show: v => v.statut === "appro" || v.statut === "nc" }, { k: "fournisseur", l: "Fournisseur", req: true, show: v => v.statut === "appro" },
        { k: "turbine", l: "Turbine concernée", list: M.live.map(t => t.num).sort() },
        { k: "statut", l: "Statut", type: "select", opts: [["appro", "Appro : pas encore livrée"], ["cq", "Contrôle qualité"], ["nc", "Non conforme"]] },
        { k: "dateLiv", l: "Date de livraison prévue", type: "date", show: v => v.statut === "appro" },
        { k: "cqEtat", l: "État du contrôle", type: "select", opts: [["en attente", "En attente de contrôle"], ["en cours", "Contrôle en cours"]], show: v => v.statut === "cq" },
        { k: "motif", l: "Motif de non-conformité", show: v => v.statut === "nc" }, { k: "note", l: "Note", type: "textarea" },
      ],
      onSave: v => { const n = { ...p, ...v }; if (n.statut !== p.statut) n.since = iso(today0()); return put("pieces", n.id, n); },
      extra: isNew ? [] : [{ l: "Supprimer", danger: true, fn: () => del("pieces", p.id) }] });
  };
  // Non-conformités : retouche (puis acceptée ou rebut après retouche), rebut, ou acceptation en l'état sous dérogation.
  // Une pièce acceptée (après retouche ou sous dérogation) revient en stock ; une partie seulement de la quantité peut être traitée.
  const NC_ISSUE = { retouche: "En retouche", accepteeRetouche: "Acceptée après retouche", rebutRetouche: "Rebut après retouche", rebut: "Rebut", derogation: "Acceptée en l'état sous dérogation" };
  const isInj = p => normTxt(p.designation).startsWith("injecteur");
  const restockOpts = p => [...(isInj(p) ? [["injecteurs", "Stock d'injecteurs (sans bouchage, 0/n)"]] : []), ...(isRoue(p) ? [["roues", "Stock de roues équilibrées"], ["equil", "Roues à équilibrer"]] : []), ["pieces", "Pièces en stock"]];
  const restock = async (p, n, dest) => { const same = (a, b) => normTxt(a) === normTxt(b);
    if (dest === "injecteurs") { const r = Object.values(S.injecteurs).find(x => same(x.ref, p.ref)); return r ? put("injecteurs", r.id, { ...r, qte: (+r.qte || 0) + n }) : put("injecteurs", newId(), { ref: p.ref || p.designation, qte: n, ouvertures: 0, variantes: [] }); }
    if (dest === "roues") { const r = Object.values(S.roues).find(x => same(x.ref, p.ref)); return r ? put("roues", r.id, { ...r, qte: (+r.qte || 0) + n }) : put("roues", newId(), { ref: p.ref || "Roue", qte: n }); }
    if (dest === "equil") return put("pieces", newId(), { statut: "equil", step: R_STEPS[0].id, designation: p.designation, ref: p.ref || "", qte: n, po: p.po || "", fournisseur: p.fournisseur || "", since: iso(today0()) });
    const l = Object.values(S.pieces).find(x => x.statut === "stock" && same(x.designation, p.designation) && same(x.ref, p.ref) && same(x.po, p.po));
    return l ? put("pieces", l.id, { ...l, qte: (+l.qte || 0) + n }) : put("pieces", newId(), { statut: "stock", designation: p.designation, ref: p.ref || "", qte: n, po: p.po || "", fournisseur: p.fournisseur || "" }); };
  const openNcIssue = (p, kind) => { const q = +p.qte || 1, accept = kind === "derogation" || kind === "accepteeRetouche", opts = restockOpts(p);
    setForm({ title: NC_ISSUE[kind] + " : " + (p.designation || "pièce") + (p.ref ? " " + p.ref : ""), vals: { n: q, dest: opts[0][0], note: "" },
      fields: [{ k: "n", l: "Quantité concernée (sur " + q + ")", type: "number", req: true, hint: q > 1 ? "Les autres restent dans les non-conformités." : undefined },
        ...(accept ? [{ k: "dest", l: "Remise en stock", type: "select", opts }] : []),
        { k: "note", l: kind === "derogation" ? "Référence ou commentaire de la dérogation" : "Commentaire", type: "textarea" }],
      onSave: async v => { const n = Math.min(q, Math.max(1, Number(v.n) || q));
        const done = { ...p, qte: n, issue: kind, issueAt: iso(today0()), issueNote: v.note || "", statut: kind === "retouche" ? "nc" : accept ? "ncsolde" : "rebut" };
        if (n < q) { await put("pieces", p.id, { ...p, qte: q - n }); await put("pieces", newId(), done); } else await put("pieces", p.id, done);
        if (accept) await restock(p, n, v.dest);
        const lab = n + " " + (p.designation || "pièce") + (p.ref ? " " + p.ref : "");
        notify(NC_ISSUE[kind] + " : " + lab + (accept ? ", remis en stock (" + (opts.find(o => o[0] === v.dest) || opts[0])[1].toLowerCase() + ")" : "") + "."); return true; } }); };
  const pieceAction = async (id, act) => {
    const p = S.pieces[id]; if (!p) return;
    if (act === "recue") { await put("pieces", id, { ...p, statut: "cq", cqEtat: "en attente", since: iso(today0()) }); notify(p.designation + " passée au contrôle qualité"); }
    if (act === "conforme") {
      if (isRoue(p)) { await put("pieces", id, { ...p, statut: "equil", step: R_STEPS[0].id, since: iso(today0()) }); notify((p.qte || 1) + " " + (p.designation || "roues") + (p.ref ? " " + p.ref : "") + " conformes, à préparer pour l'équilibrage"); }
      else { await del("pieces", id); notify(p.designation + " conforme, retirée de la liste"); } }
    if (act === "nc") openPiece({ ...p, statut: "nc", since: iso(today0()) });
    if (act === "traitee") { await del("pieces", id); notify("NC " + p.designation + " soldée"); }
  };
  const openStock = (c, r) => {
    const isNew = !r; r = r || { id: newId(), ref: "", qte: 0 };
    const fields = [{ k: "ref", l: "Référence", req: true }, { k: "qte", l: c === "roues" ? "Roues équilibrées en stock" : "Injecteurs sans bouchage (0/n) en stock", type: "number" }];
    if (c === "injecteurs") fields.push({ k: "ouvertures", l: "Nombre total d'ouvertures", type: "number", hint: "Par exemple 11 pour MT EDP. Les bouchages se gèrent dans le tableau, avec « Ajouter un bouchage »." });
    setForm({ title: isNew ? "Nouvelle référence" : r.ref, vals: r, fields, onSave: v => put(c, r.id, { ...r, ...v }), extra: isNew ? [] : [{ l: "Supprimer", danger: true, fn: () => del(c, r.id) }] });
  };
  const addVar = r => setForm({ title: r.ref + " : injecteurs avec bouchages", vals: { bouches: "", qte: 1 },
    fields: [{ k: "bouches", l: "Ouvertures bouchées" + (r.ouvertures ? " (sur " + r.ouvertures + ")" : ""), type: "number", req: true }, { k: "qte", l: "Quantité", type: "number", req: true }],
    onSave: f => { if (r.ouvertures && f.bouches >= r.ouvertures) { notify("Un injecteur " + r.ref + " a " + r.ouvertures + " ouvertures : il faut en boucher moins de " + r.ouvertures + ".", true); return false; }
      const v = (r.variantes || []).map(x => ({ ...x })); const x = v.find(y => +y.bouches === f.bouches); if (x) x.qte = (+x.qte || 0) + f.qte; else v.push({ bouches: f.bouches, qte: f.qte });
      return put("injecteurs", r.id, { ...r, variantes: v }); } });
  const bumpQty = (c, r, d) => put(c, r.id, { ...r, qte: Math.max(0, (+r.qte || 0) + d) });
  const openStockPiece = p => {
    const isNew = !p; p = p || { id: newId(), statut: "stock", designation: "", ref: "", qte: 1, numeros: "", po: "", fournisseur: "" };
    setForm({ title: isNew ? "Nouvelle pièce en stock" : (p.designation || "Pièce") + (p.ref ? " " + p.ref : ""), vals: p,
      fields: [{ k: "designation", l: "Désignation", req: true, hint: "Par exemple : Arbres, Rotors, Carters." }, { k: "ref", l: "Référence", hint: "Par exemple : DC019." },
        { k: "qte", l: "Quantité en stock", type: "number" },
        { k: "numeros", l: "Numéros des exemplaires", hint: "Facultatif, séparés par des virgules. Par exemple : #11, #12, #14." },
        { k: "po", l: "N° de PO" }, { k: "fournisseur", l: "Fournisseur" }, { k: "note", l: "Note", type: "textarea" }],
      onSave: v => put("pieces", p.id, { ...p, ...v, statut: "stock" }),
      extra: isNew ? [] : [{ l: "Supprimer", danger: true, fn: () => del("pieces", p.id) }] });
  };
  const bumpVar = (r, b, d) => { const v = (r.variantes || []).map(x => ({ ...x })); const x = v.find(y => +y.bouches === b); if (x) x.qte = Math.max(0, (+x.qte || 0) + d); put("injecteurs", r.id, { ...r, variantes: v.filter(y => (+y.qte || 0) > 0) }); };

  /* ---- glisser une carte sur sa ligne (souris et tactile) ---- */
  const dragRef = useRef(null); const [drag, setDrag] = useState(null);
  // Ordre des encarts (Accueil, Planning et Stock), propre à chaque utilisateur et à ce navigateur : simple préférence d'affichage.
  // Période du bilan des reconditionnés et des rebuts (préférence d'affichage, non enregistrée).
  const [bilanPer, setBilanPer] = useState("annee");
  // Turbines livrées : année affichée pour le détail par mois, et brouillon de saisie (null hors modification).
  const [livrYear, setLivrYear] = useState(() => String(new Date().getFullYear())); const [livrDraft, setLivrDraft] = useState(null);
  const ORDER_DEF = { accueil: ["pretes", "sansroue", "roues", "injecteurs", "vision", "charge", "retards", "bilan", "livr"], planning: ["pieces", "turbines", "reco", "arbres", "roues"], stocks: ["roues", "injecteurs", "stock"] };
  const BLOCK_L = { accueil: { pretes: "Turbines prêtes", sansroue: "Testées sans roue", roues: "Roues équilibrées", injecteurs: "Injecteurs", vision: "Dates prévisionnelles des prochaines turbines", charge: "Charge de l'équipe", retards: "Retards et blocages", bilan: "Reconditionnés et rebuts", livr: "Turbines livrées" }, planning: { pieces: "Appro, contrôle qualité et non-conformités", turbines: "Turbines", reco: "Turbines reconditionnées", arbres: "Arbres", roues: "Roues à équilibrer" },
    stocks: { roues: "Roues équilibrées", injecteurs: "Injecteurs", stock: "Pièces en stock" } };
  const ORDER_KEY = "enogia_prodturb_order";
  const [readyOpen, setReadyOpen] = useState(false); // v865 : au téléphone, les turbines prêtes en une ligne, détail au toucher
  const [arrange, setArrange] = useState(false); // v763 : flèches d'ordre seulement avec « Modifier la page »
  const [blockOrder, setBlockOrder] = useState(() => { try { return JSON.parse(localStorage.getItem(ORDER_KEY) || "{}") || {}; } catch { return {}; } });
  const orderFrom = (o, tb) => { const def = ORDER_DEF[tb], cur = ((o || {})[tb] || []).filter(k => def.includes(k)); return [...cur, ...def.filter(k => !cur.includes(k))]; };
  const saveOrder = no => { try { localStorage.setItem(ORDER_KEY, JSON.stringify(no)); } catch {} return no; };
  const moveBlock = (tb, k, d) => setBlockOrder(o => { const list = orderFrom(o, tb), i = list.indexOf(k), j = i + d; if (j < 0 || j >= list.length) return o;
    const n = list.slice(); [n[i], n[j]] = [n[j], n[i]]; return saveOrder({ ...o, [tb]: n }); });
  const resetOrder = tb => setBlockOrder(o => { const no = { ...o }; delete no[tb]; return saveOrder(no); });
  const orderedBlocks = (tb, blocks, wrapStyle) => { const list = orderFrom(blockOrder, tb), custom = (blockOrder[tb] || []).length > 0;
    const arrow = { ...btn(""), minWidth: 28, minHeight: 28, padding: "0 8px", lineHeight: 1 };
    return list.map((k, i) => (<div key={k} style={{ minWidth: 0, display: "flex", flexDirection: "column", ...(wrapStyle ? wrapStyle(k) : {}) }}>
      {arrange && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 4, marginBottom: 4 }}>
        {custom && i === 0 && <button type="button" style={{ ...btn(""), minHeight: 28, marginRight: "auto" }} onClick={() => resetOrder(tb)}>Ordre par défaut</button>}
        <button type="button" style={{ ...arrow, opacity: i === 0 ? 0.4 : 1 }} disabled={i === 0} aria-label={"Monter l'encart " + BLOCK_L[tb][k]} title="Monter" onClick={() => moveBlock(tb, k, -1)}>↑</button>
        <button type="button" style={{ ...arrow, opacity: i === list.length - 1 ? 0.4 : 1 }} disabled={i === list.length - 1} aria-label={"Descendre l'encart " + BLOCK_L[tb][k]} title="Descendre" onClick={() => moveBlock(tb, k, 1)}>↓</button>
      </div>}
      {blocks[k]}
    </div>)); };
  // Tableaux du planning : hauteur limitée avec en-têtes figés (comme « Figer les volets »), ou toutes les lignes.
  const [fullBoards, setFullBoards] = useState({});
  // Équilibrage : seulement si l'option est choisie ; dans ce cas, la turbine ne peut pas être prête sans y être passée.
  const equilErr = (t, step) => step === "te" && t.equilibrage !== "oui" ? "Équilibrage non prévu pour " + t.num + " : choisissez « Oui » pour l'option Équilibrage dans sa fiche."
    : step === "ok" && t.equilibrage === "oui" && (TI[t.step] ?? 0) < TI.te ? "Équilibrage prévu pour " + t.num + " : passez d'abord par l'étape « " + M.lbl("te") + " »." : null;
  const ruleBlocked = (item, stepId) => !!equilErr(item, stepId) || (TI[stepId] >= IA1 && !M.hasArbre(item) && !M.availableArbres().length) || (TI[stepId] >= TI.t4 && (TI[item.step] ?? 0) < TI.t4 && !item.roue);
  const cellState = (kind, item, stepId) => {
    if (kind === "turbine" && ruleBlocked(item, stepId)) return "blocked";
    if (kind === "turbine" && TI[stepId] >= TI.t4 && (TI[item.step] ?? 0) < TI.t4 && !item.roueSortie && item.roue && !((+(roueOf(item.roue) || {}).qte || 0) > 0)) return "blocked";
    if (kind.startsWith("reco")) return recoUnanswered(item, stepId).length || (kind === "reco" && QI[stepId] >= QI.qd && (!item.arbreNum || !item.arbrePo)) ? "blocked" : "valid";
    return stockPlan(S, kind, item, stepId).missing.length ? "blocked" : "valid";
  };
  // Prochaine étape qui consomme des pièces, pour chaque turbine (ordre du planning) puis chaque arbre (le plus avancé d'abord) :
  // le stock est réparti dans cet ordre, donc une pièce réservée par une turbine ne compte plus pour les suivantes.
  const shortMap = useMemo(() => {
    const rem = {}, out = {}, stock = Object.values(S.pieces).filter(p => p.statut === "stock").sort(byPo);
    stock.forEach(p => { rem[p.id] = +p.qte || 0; });
    const run = (kind, item) => { const steps = KSTEPS[kind], I = KI[kind];
      for (let j = (I[item.step] ?? 0) + 1; j < steps.length; j++) { const s = steps[j].id;
        if (needsTable(S.gamme)[s] && !(item.conso || {})[s]) { const miss = [];
          needsFor(s, item, S.gamme).forEach(n => { const p = stock.filter(x => fitsNeed(x, n) && rem[x.id] > 0).sort(byNeed(n))[0]; if (p) rem[p.id]--; else miss.push(n.l); });
          if (miss.length) out[kind + ":" + item.id] = { step: s, missing: miss }; return; } } };
    M.live.slice().sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || sortNum(a, b)).forEach(t => run("turbine", t));
    Object.values(S.arbres).filter(a => !M.used.has(a.id) && !a.livree).sort((a, b) => (AI[b.step] ?? 0) - (AI[a.step] ?? 0) || sortNum(a, b)).forEach(a => run("arbre", a));
    return out; }, [S, M]);
  const nextShort = (kind, item) => shortMap[kind + ":" + item.id] || null;
  const onCardDown = (e, kind, id) => { if (e.button != null && e.button !== 0) return; dragRef.current = { kind, id, x0: e.clientX, y0: e.clientY, moved: false }; };
  useEffect(() => {
    const move = e => { const d = dragRef.current; if (!d) return;
      if (!d.moved) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6 || readOnly) return; d.moved = true; }
      e.preventDefault();
      const el = document.elementFromPoint(e.clientX, e.clientY); const td = el && el.closest && el.closest("td[data-step]");
      d.target = td && td.getAttribute("data-row") === d.id ? td.getAttribute("data-step") : null;
      setDrag({ kind: d.kind, id: d.id, x: e.clientX, y: e.clientY, target: d.target });
    };
    const up = async () => { const d = dragRef.current; dragRef.current = null; if (!d) return;
      if (!d.moved) { openItem(d.kind, itemOf(d.kind, d.id)); return; }
      setDrag(null); if (!d.target) return;
      if (d.kind === "turbine") { const t = S.turbines[d.id]; if (!t || t.step === d.target) return;
        if (ruleBlocked(t, d.target)) { notify(equilErr(t, d.target) || (TI[d.target] >= TI.t4 && !t.roue ? "Attribuez d'abord une roue à " + t.num + " : cliquez sur sa carte." : "Impossible de passer en assemblage : aucun arbre disponible."), true); return; }
        await saveTurbine(t, { step: d.target }); }
      else if (d.kind === "arbre") { const a = S.arbres[d.id]; if (a && a.step !== d.target) await saveArbre(a, { step: d.target }); }
      else if (d.kind.startsWith("reco")) { const x = S.pieces[d.id]; if (x && x.step !== d.target) await saveReco(x, { step: d.target }); }
      else { const l = S.pieces[d.id]; if (l && l.step !== d.target) await saveLot(l, { step: d.target }); }
    };
    const esc = e => { if (e.key === "Escape" && dragRef.current) { dragRef.current = null; setDrag(null); } };
    window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("keydown", esc); };
  }); // eslint-disable-line react-hooks/exhaustive-deps -- sans liste : les écouteurs se reposent à chaque rendu pour lire S et drag à jour

  /* ---- rendu ---- */
  const kpi = (title, big, body) => (<section aria-label={title} style={{ ...card(), display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
    <h2 style={{ margin: 0, fontSize: FZF.xs, fontWeight: 500, color: T.ink500 }}>{title}</h2>
    <span style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, lineHeight: 1.1, color: T.ink900, fontVariantNumeric: "tabular-nums", marginBottom: 4 }}>{big}</span>
    {body}
  </section>);
  const li = { display: "flex", justifyContent: "space-between", gap: 8, minHeight: 28, alignItems: "center", borderTop: "1px solid " + T.line, fontSize: FZF.sm };

  const renderHome = () => {
    const turbs = M.live, ready = turbs.filter(t => t.step === "ok" && !installee(t)).sort(sortNum), noWheel = turbs.filter(t => t.step === "s1").sort(sortNum);
    const roues = Object.values(S.roues).sort(byRef), injs = Object.values(S.injecteurs).sort(byRef);
    const maxR = Math.max(1, ...roues.map(r => +r.qte || 0)), sumR = roues.reduce((s, r) => s + (+r.qte || 0), 0), sumI = injs.reduce((s, r) => s + injTotal(r), 0);
    const upcoming = turbs.filter(t => t.step !== "ok").map(t => ({ t, s: M.sch[t.id] || { segs: [], end: null } })).sort((p, q) => (p.s.end ?? 1e9) - (q.s.end ?? 1e9) || sortNum(p.t, q.t));
    const H = Math.min(120, Math.ceil(Math.max(10, ...upcoming.map(u => u.s.end ?? 0))) + 2);
    const pct = x => Math.max(0, Math.min(100, (x / H) * 100));
    const ticks = []; for (let k = 0; k < H; k++) { const d = addWD(T0(), k); if (k === 0 || d.getDay() === 1) ticks.push({ k, l: k === 0 ? "aujourd'hui " + fmtDay(d) : fmtDay(d) }); }
    const hatch = c => "repeating-linear-gradient(135deg," + c + " 0 3px,transparent 3px 7px)";
    const blocks = {
      pretes: (kpi("Turbines prêtes en stock", ready.length, ready.length ? (isPhoneW() && !readyOpen && ready.length > 1 ? <button type="button" onClick={() => setReadyOpen(true)} aria-label={"Voir le détail des " + ready.length + " turbines prêtes"} style={{ border: "none", borderTop: "1px solid " + T.line, background: "transparent", padding: "6px 0", minHeight: 32, textAlign: "left", fontFamily: T.font, fontSize: FZF.sm, color: T.ink900, cursor: "pointer" }}>{ready.map(t => t.num + (t.roue ? " (roue " + t.roue + ")" : "")).join(" · ")} <span style={{ color: T.ink500, textDecoration: "underline" }}>voir le détail</span></button> : ready.map(t => <div key={t.id} style={li}><b>{t.num}</b><span style={{ color: T.ink500, fontSize: FZF.xs }}>{t.roue ? "roue " + t.roue : "config. roue à renseigner"}</span></div>)
) : <Muted>Aucune turbine prête en stock.</Muted>)),
      sansroue: (kpi("Testées sans roue", noWheel.length, noWheel.length ? noWheel.map(t => <div key={t.id} style={li}><b>{t.num}</b><span style={{ color: T.ink500, fontSize: FZF.xs }}>{t.roue ? "roue " + t.roue + " attribuée" : (t.since ? "en stock depuis le " + fmtDay(parseD(t.since)) : "roue à attribuer")}</span></div>) : <Muted>Aucune turbine en stock sans roue.</Muted>)),
      roues: (kpi("Roues équilibrées", sumR, roues.length ? roues.map(r => <div key={r.id} style={{ ...li, display: "block", padding: "4px 0" }}><div style={{ display: "flex", justifyContent: "space-between" }}><span>{r.ref}</span><b style={{ fontVariantNumeric: "tabular-nums" }}>{+r.qte || 0}</b></div>
          <div style={{ height: 4, background: T.surfaceAlt, borderRadius: 4, marginTop: 3 }}><div style={{ width: ((+r.qte || 0) / maxR * 100) + "%", height: 4, borderRadius: 4, background: P.arbre.c }} /></div></div>) : <Muted>Ajoutez les références dans l'onglet Stocks.</Muted>)),
      injecteurs: (kpi("Injecteurs", sumI, injs.length ? injs.map(r => <React.Fragment key={r.id}><div style={li}><span>{r.ref} vierge</span><b style={{ fontVariantNumeric: "tabular-nums" }}>{+r.qte || 0}</b></div>{vars(r).map(v => <div key={v.bouches} style={li}><span>{r.ref} · {v.bouches} bouchage{v.bouches > 1 ? "s" : ""} sur {r.ouvertures || "?"}</span><b style={{ fontVariantNumeric: "tabular-nums" }}>{v.qte}</b></div>)}</React.Fragment>) : <Muted>Ajoutez les références dans l'onglet Stocks.</Muted>)),
      retards: (() => { const hr = v => Math.round(v).toLocaleString("fr-FR") + " h", R = retards, top = R.steps.slice(0, 8), mx = Math.max(1, ...top.map(p => p.h));
        const tdR = { padding: "6px 8px", borderTop: "1px solid " + T.line, fontSize: FZF.sm, verticalAlign: "top" };
        return (<section aria-label="Retards et blocages" style={card()}>
          <H2 sub={"gamme " + gammeL(gamme) + ", au-delà des durées déclarées dans Gamme & durées"}>Retards et blocages</H2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 18, alignItems: "start" }}>
            <div>
              <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, marginBottom: 6 }}>Bloqués en ce moment <span style={{ color: R.now.length ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>({R.now.length})</span></div>
              {R.now.length === 0 ? <div style={{ fontSize: FZF.sm, color: T.ink500 }}>Aucune turbine ni aucun arbre au-delà de la durée prévue.</div> :
              <div style={{ overflowX: "auto", maxHeight: 320, overflowY: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
                {["Élément", "Étape", "Passé", "Prévu", "Dépassement"].map(h => <th key={h} style={tableTh({ sticky: true, bg: T.card })}>{h}</th>)}</tr></thead><tbody>
                {R.now.map(x => <tr key={x.kind + x.it.id}>
                  <td style={tdR}><button type="button" onClick={() => openItem(x.kind, x.it)} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.fontMono, fontSize: FZF.sm, color: T.ink900, minHeight: 24, textAlign: "left" }}>{x.it.num}</button>{x.kind === "arbre" ? <span style={{ fontSize: FZF.xs, color: T.ink500 }}> arbre</span> : null}</td>
                  <td style={tdR}>{M.lbl(x.s)}</td>
                  <td style={{ ...tdR, fontVariantNumeric: "tabular-nums" }}>{hr(x.e * H_PER_DAY)}</td>
                  <td style={{ ...tdR, fontVariantNumeric: "tabular-nums", color: T.ink500 }}>{hr(x.d * H_PER_DAY)}</td>
                  <td style={{ ...tdR, fontVariantNumeric: "tabular-nums", color: T.red600, fontWeight: 600 }}>+{hr((x.e - x.d) * H_PER_DAY)}</td></tr>)}
              </tbody></table></div>}
            </div>
            <div>
              <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, marginBottom: 6 }}>Étapes où l'on bloque le plus</div>
              {top.length === 0 ? <div style={{ fontSize: FZF.sm, color: T.ink500 }}>Aucun dépassement enregistré pour l'instant.</div> :
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{top.map((p, i) => (<div key={p.kind + p.s}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: FZF.sm }}><span>{i === 0 ? <b>{M.lbl(p.s)}</b> : M.lbl(p.s)}{p.kind === "arbre" ? <span style={{ color: T.ink500, fontSize: FZF.xs }}> (arbre)</span> : null}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums", color: T.ink700 }}>+{hr(p.h)}</span></div>
                <div aria-hidden="true" style={{ height: 8, background: T.surface, borderRadius: 4, marginTop: 3 }}><div style={{ width: (p.h / mx) * 100 + "%", height: "100%", background: i === 0 ? T.red500 : T.ink500, borderRadius: 4 }} /></div>
                <div style={{ fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{p.cur} en ce moment, {p.past} dépassement{p.past > 1 ? "s" : ""} déjà passé{p.past > 1 ? "s" : ""}</div>
              </div>))}</div>}
              <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>Classement par heures de dépassement cumulées, en cours et passées. Les zones d'attente sans durée (carter câblé, attente banc, stocks) n'en font pas partie : leur nombre de turbines s'affiche dans les en-têtes du planning.</div>
            </div>
          </div>
        </section>); })(),
      bilan: (() => {
        // Bilan de la gamme affichée : arbres et carters câblés reconditionnés, arbres rebutés, issues des pièces non conformes.
        const td = today0(), from = bilanPer === "30j" ? iso(new Date(td.getFullYear(), td.getMonth(), td.getDate() - 30)) : bilanPer === "annee" ? td.getFullYear() + "-01-01" : "";
        const inPer = d => !from || (d || "") >= from, pcs = Object.values(S.pieces), q = p => +p.qte || 1;
        const arb = pcs.filter(p => p.part === "arbre" && (p.statut === "recofini" || p.statut === "rebut" || (p.statut === "reco" && p.step === "qaf")) && inPer(p.rebutAt || p.since));
        const aOk = arb.filter(p => p.statut !== "rebut" && !p.reequil && !p.arbreNok).length, aEq = arb.filter(p => p.statut !== "rebut" && p.reequil).length, aRb = arb.filter(p => p.statut === "rebut" || (p.arbreNok && !p.reequil)).length;
        const car = pcs.filter(p => p.part === "carter" && p.step === "qcf" && inPer(p.since));
        const cDir = car.filter(p => !(p.checks && p.checks.q7) && !Object.values((p.checks || {}).q6 || {}).includes("nok")).length, cDec = car.length - cDir;
        const nc = pcs.filter(p => (p.statut === "rebut" || p.statut === "ncsolde") && p.issue && inPer(p.issueAt));
        const sumBy = f => nc.filter(f).reduce((n, p) => n + q(p), 0);
        const ncRb = sumBy(p => p.statut === "rebut"), ncRt = sumBy(p => p.issue === "accepteeRetouche"), ncDg = sumBy(p => p.issue === "derogation");
        // Turbines : équilibrage au banc terminé dans la période (étape « Équilibrage » quittée), comparé aux turbines sorties du banc avec roue.
        const tAll = Object.values(S.turbines), left = (t, st) => (Array.isArray(t.hist) ? t.hist : []).some(h => h.s === st && inPer(h.au));
        // Équilibrages antérieurs à l'historique (saisis à la main, params.bilan0 de la gamme) : comptés si leur date de saisie est dans la période.
        const b0 = (S.params && S.params.bilan0) || {}, b0in = (+b0.equil || 0) > 0 && inPer(b0.date), b0eq = b0in ? +b0.equil || 0 : 0, b0roue = b0in ? +b0.roue || 0 : 0;
        const tEq = tAll.filter(t => left(t, "te")).length + b0eq, tEqCours = tAll.filter(t => t.step === "te" && !t.livree).length, tRoue = tAll.filter(t => left(t, "t4")).length + b0roue;
        const rbBy = {}; nc.filter(p => p.statut === "rebut").forEach(p => { const k = (p.designation || "Pièce") + (p.ref ? " " + p.ref : ""); rbBy[k] = (rbBy[k] || 0) + q(p); });
        const fig = (l, v, sub, red) => <div style={{ minWidth: 150, flex: "1 1 150px" }}><div style={{ fontSize: FZF.xs, color: T.ink500 }}>{l}</div>
          <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: red && v ? T.red600 : T.ink900 }}>{v}</div>{sub ? <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{sub}</div> : null}</div>;
        const grp = (title, children) => <div style={{ borderTop: "1px solid " + T.line, paddingTop: 8, marginTop: 8 }}><div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink700, marginBottom: 4 }}>{title}</div><div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>{children}</div></div>;
        return (<section aria-label="Reconditionnés et rebuts" style={card()}>
          <H2 sub={"gamme " + gammeL(gamme)} right={<select aria-label="Période du bilan" value={bilanPer} onChange={e => setBilanPer(e.target.value)} style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font }}>
            <option value="30j">30 derniers jours</option><option value="annee">Depuis le 1er janvier</option><option value="tout">Depuis le début</option></select>}>Reconditionnés et rebuts</H2>
          {grp("Turbines", <>{fig("Ayant nécessité un équilibrage", tEq, (tRoue >= tEq && tRoue ? "sur " + tRoue + " sortie" + (tRoue > 1 ? "s" : "") + " du banc avec roue (" + Math.round(tEq / tRoue * 100) + " %)" : "") + (b0eq ? (tRoue >= tEq && tRoue ? ", " : "") + "dont " + b0eq + " antérieur" + (b0eq > 1 ? "s" : "") + " à l'historique" : ""))}{fig("En équilibrage en ce moment", tEqCours)}
            {!readOnly && <div style={{ flex: "0 0 auto", alignSelf: "center" }}><button type="button" style={btn("")} onClick={openBilan0}>Équilibrages antérieurs</button></div>}</>)}
          {grp("Arbres reconditionnés", <>{fig("Conformes, réintégrés", aOk)}{fig("Renvoyés en équilibrage", aEq)}{fig("Rebutés", aRb, null, true)}</>)}
          {grp("Carters câblés reconditionnés", <>{fig("Réintégrés sans décâblage", cDir)}{fig("Réintégrés après décâblage", cDec)}</>)}
          {grp("Pièces non conformes (en quantité)", <>{fig("Acceptées après retouche", ncRt)}{fig("Acceptées sous dérogation", ncDg)}{fig("Rebutées", ncRb, Object.entries(rbBy).map(([k, v]) => v + " " + k).join(", ") || null, true)}</>)}
          <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>Les carters câblés non conformes en attente de décision restent dans la liste des non-conformités du planning.</div>
        </section>); })(),
      livr: (() => {
        // Turbines livrées, toutes gammes : chiffres saisis (params.livr) + turbines passées à l'étape « Prête » après la date de la première saisie.
        // Une turbine compte une seule fois, au mois de son premier passage en « Prête » (une turbine retestée n'est pas recomptée).
        // Celles déjà passées en « Prête » avant cette date, ou listées dans params.livr.dejaComptees, sont dans les chiffres saisis.
        const dp = (doc && doc.params) || {}, L = dp.livr || {}, src = livrDraft || L, ann = src.annees || {}, mois = src.mois || {}, d0 = L.date || "";
        const autoY = {}, autoM = {}, add = (o, k, c) => { o[k] = { ...(o[k] || {}), [c]: ((o[k] || {})[c] || 0) + 1 }; };
        const deja = new Set(String(src.dejaComptees || "").split(/[\s,;]+/).filter(Boolean)), autoList = [];
        Object.values((doc && doc.turbines) || {}).forEach(t => { if (deja.has(String(t.num || "").trim())) return;
          const arr = [...(Array.isArray(t.hist) ? t.hist : []).filter(h => h.s === "ok" && h.du).map(h => h.du), ...(t.step === "ok" && t.since ? [t.since] : [])].sort();
          if (!arr.length || (d0 && arr[0] <= d0)) return; const dt = arr[0], g = gammeOf(t), orc = /^\s*PJ/i.test(t.affaire || "");
          autoList.push(t.num); add(autoY, dt.slice(0, 4), g === "20" ? (orc ? "o20" : "s20") : "n100"); add(autoM, dt.slice(0, 7), g === "20" ? "p20" : "p100"); });
        const man = (o, k, c) => +((o[k] || {})[c]) || 0, au = (o, k, c) => (o[k] || {})[c] || 0;
        const vY = (y, c) => man(ann, y, c) + au(autoY, y, c), vM = (m, c) => man(mois, m, c) + au(autoM, m, c);
        const tY = y => LIVR_CY.reduce((n, [c]) => n + vY(y, c), 0), tM = m => LIVR_CM.reduce((n, [c]) => n + vM(m, c), 0);
        const cy = String(today0().getFullYear());
        const years = [...new Set([cy, ...Object.keys(ann), ...Object.keys(autoY), ...Object.keys(mois).map(k => k.slice(0, 4)), ...Object.keys(autoM).map(k => k.slice(0, 4))])].filter(y => /^\d{4}$/.test(y)).sort();
        const yr = years.includes(livrYear) ? livrYear : cy, mk = i => yr + "-" + String(i + 1).padStart(2, "0");
        const sumM = MOIS_L.reduce((n, _, i) => n + tM(mk(i)), 0), hasM = MOIS_L.some((_, i) => tM(mk(i)) > 0), ecart = hasM && sumM !== tY(yr);
        const setD = (part, k, c, v) => setLivrDraft(o => ({ ...o, [part]: { ...(o[part] || {}), [k]: { ...((o[part] || {})[k] || {}), [c]: Math.max(0, Math.round(Number(v) || 0)) } } }));
        const startEdit = () => setLivrDraft({ annees: JSON.parse(JSON.stringify(L.annees || {})), mois: JSON.parse(JSON.stringify(L.mois || {})), dejaComptees: L.dejaComptees || "" });
        const saveL = async () => { const b = { annees: livrDraft.annees || {}, mois: livrDraft.mois || {}, dejaComptees: String(livrDraft.dejaComptees || "").trim(), date: d0 || iso(today0()) };
          const ok = await A.setParams({ ...dp, livr: b }); if (ok !== false) { setLivrDraft(null); notify("Livraisons enregistrées."); } else notify("Enregistrement impossible, réessayez dans un instant.", true); };
        const addYear = () => { const y = String(Math.min(...years.map(Number)) - 1); setLivrDraft(o => ({ ...o, annees: { ...(o.annees || {}), [y]: (o.annees || {})[y] || {} } })); };
        const P2 = phaseColors(), COLY = [P2.ok.c, P2.carter.c, P2.tests.c, P2.arbre.c, P2.stock.c], COLM = [P2.ok.c, P2.tests.c, P2.stock.c];
        const thS = { textAlign: "right", fontWeight: 600, fontSize: FZF.xs, color: T.ink500, padding: "4px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" };
        const tdS = { textAlign: "right", padding: "3px 8px", borderBottom: "1px solid " + T.line, fontVariantNumeric: "tabular-nums", color: T.ink900, whiteSpace: "nowrap" };
        const inpS = { width: 58, minHeight: 26, boxSizing: "border-box", borderRadius: 6, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, textAlign: "right", fontVariantNumeric: "tabular-nums" };
        const cell = (part, k, c, v, a, label) => livrDraft
          ? <td style={tdS}><input type="number" min="0" aria-label={label} value={man(part === "annees" ? ann : mois, k, c)} onChange={e => setD(part, k, c, e.target.value)} style={inpS} />{a ? <span style={{ fontSize: FZF.xs, color: T.ink500 }}> +{a}</span> : null}</td>
          : <td style={tdS}>{v}</td>;
        // Histogramme empilé (barres en div, couleurs du thème) ; le total est écrit au-dessus de chaque barre.
        const bars = (rows, cats, cols, label) => { const mx = Math.max(1, ...rows.map(r => r.v.reduce((a, b) => a + b, 0)));
          return (<div role="img" aria-label={label + " : " + rows.map(r => r.l + " " + r.v.reduce((a, b) => a + b, 0)).join(", ")} style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 140, borderBottom: "1px solid " + T.line, padding: "0 2px" }}>
              {rows.map(r => { const tot = r.v.reduce((a, b) => a + b, 0); return (<div key={r.l} style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                <div style={{ fontSize: FZF.xs, color: T.ink700, fontVariantNumeric: "tabular-nums", marginBottom: 2 }}>{tot || ""}</div>
                <div style={{ width: "70%", maxWidth: 36, display: "flex", flexDirection: "column-reverse", height: (tot / mx * 112) + "px" }}>
                  {r.v.map((v, i) => v ? <div key={i} title={cats[i][1] + " : " + v} style={{ height: (v / tot * 100) + "%", background: cols[i], borderTop: "1px solid " + T.card }} /> : null)}</div></div>); })}</div>
            <div style={{ display: "flex", gap: 6, padding: "2px 2px 0" }}>{rows.map(r => <div key={r.l} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", fontSize: FZF.xs, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.s || r.l}</div>)}</div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 6 }}>{cats.map(([c, l], i) => <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FZF.xs, color: T.ink700 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: cols[i] }} />{l}</span>)}</div>
          </div>); };
        const yRows = years.map(y => ({ l: y, v: LIVR_CY.map(([c]) => vY(y, c)) })), mRows = MOIS_L.map((l, i) => ({ l, s: MOIS_C[i], v: LIVR_CM.map(([c]) => vM(mk(i), c)) }));
        const grid2 = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))", gap: 16, alignItems: "start", marginTop: 8 };
        return (<section aria-label="Turbines livrées" style={card()}>
          <H2 sub="toutes gammes" right={readOnly ? null : livrDraft
            ? <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}><button type="button" style={btn("")} onClick={addYear}>Ajouter une année</button><button type="button" style={btn("")} onClick={() => setLivrDraft(null)}>Annuler</button><button type="button" style={btn("primary")} onClick={saveL}>Enregistrer</button></span>
            : <button type="button" style={btn("")} onClick={startEdit}>Modifier les chiffres saisis</button>}>Turbines livrées</H2>
          <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink700, marginTop: 4 }}>Par année et par gamme</div>
          <div style={grid2}>
            <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "collapse", fontSize: FZF.sm, fontFamily: T.font, width: "100%" }}>
              <thead><tr><th style={{ ...thS, textAlign: "left" }}>Année</th><th style={thS}>Total</th>{LIVR_CY.map(([c, l]) => <th key={c} style={{ ...thS, whiteSpace: "normal" }}>{l}</th>)}</tr></thead>
              <tbody>{years.map(y => <tr key={y}><td style={{ ...tdS, textAlign: "left" }}>{y}</td><td style={{ ...tdS, fontWeight: 600 }}>{tY(y)}</td>{LIVR_CY.map(([c, l]) => <React.Fragment key={c}>{cell("annees", y, c, vY(y, c), au(autoY, y, c), l + " " + y)}</React.Fragment>)}</tr>)}</tbody></table></div>
            {bars(yRows, LIVR_CY, COLY, "Turbines livrées par année")}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink700 }}>Par mois</div>
            <select aria-label="Année du détail par mois" value={yr} onChange={e => setLivrYear(e.target.value)} style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font }}>{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
            {ecart && <span style={{ fontSize: FZF.xs, color: P2.wait.ink, background: P2.wait.bg, borderRadius: 6, padding: "2px 8px" }}>Les mois totalisent {sumM}, l'année {tY(yr)} : vérifiez les chiffres saisis (une turbine retestée ne compte qu'une fois).</span>}
          </div>
          <div style={grid2}>
            <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "collapse", fontSize: FZF.sm, fontFamily: T.font, width: "100%" }}>
              <thead><tr><th style={{ ...thS, textAlign: "left" }}>{yr}</th><th style={thS}>Total</th>{LIVR_CM.map(([c, l]) => <th key={c} style={thS}>{l}</th>)}</tr></thead>
              <tbody>{MOIS_L.map((l, i) => <tr key={l}><td style={{ ...tdS, textAlign: "left" }}>{l}</td><td style={{ ...tdS, fontWeight: 600 }}>{tM(mk(i))}</td>{LIVR_CM.map(([c, cl]) => <React.Fragment key={c}>{cell("mois", mk(i), c, vM(mk(i), c), au(autoM, mk(i), c), cl + " " + l + " " + yr)}</React.Fragment>)}</tr>)}
                <tr><td style={{ ...tdS, textAlign: "left", fontWeight: 600 }}>Total</td><td style={{ ...tdS, fontWeight: 600 }}>{sumM}</td>{LIVR_CM.map(([c]) => <td key={c} style={{ ...tdS, fontWeight: 600 }}>{MOIS_L.reduce((n, _, i) => n + vM(mk(i), c), 0)}</td>)}</tr></tbody></table></div>
            {bars(mRows, LIVR_CM, COLM, "Turbines livrées par mois en " + yr)}
          </div>
          {livrDraft && <label style={{ display: "block", marginTop: 12, fontSize: FZF.sm, color: T.ink700 }}>Turbines déjà comptées dans les chiffres saisis (numéros séparés par des virgules)
            <input type="text" value={livrDraft.dejaComptees || ""} onChange={e => setLivrDraft(o => ({ ...o, dejaComptees: e.target.value }))} style={{ ...inpS, width: "100%", maxWidth: 520, textAlign: "left", display: "block", marginTop: 4, padding: "0 8px", fontFamily: T.fontMono }} />
            <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, marginTop: 2 }}>Une turbine listée ici ne sera pas recomptée quand elle repassera en « Prête » (par exemple après un retour et un nouveau test).</span></label>}
          <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>{d0 ? "Chiffres saisis jusqu'au " + new Date(d0 + "T00:00:00").toLocaleDateString("fr-FR") + ". Ensuite, chaque turbine s'ajoute toute seule au mois de son premier passage à l'étape « Prête » : 100 kW nouvelle génération, 20 kW ORC si son affaire commence par un PJ, 20 kW SAV sinon. Les 10 kW et les 100 kW type Trifyl se saisissent avec « Modifier les chiffres saisis »." : "Saisissez l'historique avec « Modifier les chiffres saisis ». Ensuite, chaque turbine s'ajoutera toute seule à son premier passage à l'étape « Prête »."}{autoList.length ? " Comptées automatiquement : " + autoList.length + "." : ""}{livrDraft ? " En modification, « +N » indique les turbines comptées automatiquement en plus du chiffre saisi." : ""}</div>
        </section>); })(),
      charge: (() => { const cap = equipe.n * equipe.h, w100 = charge.week100, w20 = charge.week20, tot = charge.encours + charge.alancer + charge.autres;
        const mx = Math.max(cap, ...w100.map((v, i) => v + w20[i])) || 1, hr = v => Math.round(v).toLocaleString("fr-FR") + " h";
        const fig = (l, v, sub) => <div style={{ minWidth: 150 }}><div style={{ fontSize: FZF.xs, color: T.ink500 }}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{hr(v)}</div>{sub ? <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{sub}</div> : null}</div>;
        return (<section aria-label="Charge de l'équipe" style={card()}>
          <H2 sub={equipe.n + " personnes × " + equipe.h + " h = " + cap + " h par semaine, 100 kW et 20 kW"}>Charge de l'équipe</H2>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginBottom: 12 }}>
            {fig("Turbines en cours", charge.encours)}{fig("Turbines à lancer", charge.alancer)}{fig("Arbres, roues, reconditionnement", charge.autres)}
            {fig("Charge totale", tot, cap ? "soit " + (Math.round(tot / cap * 10) / 10).toLocaleString("fr-FR") + " semaine(s) d'équipe" : "équipe à renseigner")}
          </div>
          <div style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600, marginBottom: 4 }}>Charge prévue des turbines par semaine, comparée à la capacité</div>
          <div role="img" aria-label={"Charge par semaine : " + w100.map((v, i) => "semaine du " + fmtShort(addWD(T0(), i * 5)) + " " + hr(v + w20[i])).join(", ") + ". Capacité " + cap + " h."}
            style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6, alignItems: "end", height: 150, borderBottom: "1px solid " + T.line }}>
            <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: (cap / mx) * 130, borderTop: "1px dashed " + T.ink500, pointerEvents: "none" }}>
              <span style={{ position: "absolute", right: 0, top: -16, fontSize: FZF.xs, color: T.ink500, background: T.card, padding: "0 4px" }}>capacité {cap} h</span></div>
            {w100.map((v, i) => { const t = v + w20[i], over = t > cap + 1e-6;
              return (<div key={i} title={hr(v) + " en 100 kW, " + hr(w20[i]) + " en 20 kW"} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 130 }}>
                <span style={{ fontSize: FZF.xs, textAlign: "center", fontVariantNumeric: "tabular-nums", color: over ? T.red600 : T.ink700, fontWeight: over ? 600 : 400 }}>{t > 0 ? hr(t) : ""}</span>
                <div style={{ height: (w20[i] / mx) * 110, background: P.arbre.c }} />
                <div style={{ height: (v / mx) * 110, background: over ? T.red500 : P.carter.c }} />
              </div>); })}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6, fontSize: FZF.xs, color: T.ink500, textAlign: "center", marginTop: 4 }}>{w100.map((v, i) => <span key={i} style={i === 0 ? { color: T.ink900, fontWeight: 600 } : undefined}>{fmtDay(addWD(T0(), i * 5))}</span>)}</div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i style={{ width: 14, height: 9, background: P.carter.c, display: "inline-block", borderRadius: 2 }} />100 kW</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i style={{ width: 14, height: 9, background: P.arbre.c, display: "inline-block", borderRadius: 2 }} />20 kW</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i style={{ width: 14, height: 9, background: T.red500, display: "inline-block", borderRadius: 4 }} />au-dessus de la capacité</span>
            <span>Semaines de 5 jours ouvrés. Le graphique compte les étapes de montage, d'assemblage et de tests des turbines ; les chiffres du haut comptent aussi les arbres, les roues et le reconditionnement. L'équilibrage sous-traité est exclu. Les turbines à lancer démarrent au fur et à mesure que la capacité le permet (lissage, dans l'ordre du planning) : les dates prévisionnelles en tiennent compte.</span>
          </div>
        </section>); })(),
      vision: (
      <section aria-label="Dates prévisionnelles des prochaines turbines" style={card()}>
        <H2 sub="jours ouvrés" right={<span style={{ display: "inline-flex", gap: 10, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink500 }}>
          {[["carter", "Montage carter"], ["assy", "Assemblage / finition"], ["tests", "Tests"], ["wait", "Attente arbre"], ["table", "Attente table"], ["banc", "Attente banc"]].map(([k, l]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i style={{ width: 14, height: 9, borderRadius: 4, background: k === "wait" ? hatch(T.ink300) : k === "table" ? hatch(P.assy.c) : k === "banc" ? hatch(P.tests.c) : P[k].c, display: "inline-block" }} />{l}</span>)}
        </span>}>Dates prévisionnelles des prochaines turbines</H2>
        {upcoming.length === 0 ? <Muted>Aucune turbine en cours. Créez-en une depuis l'onglet Planning.</Muted> : (() => { const manyV = upcoming.length > 6, fullV = !!fullBoards.vision; return (<>
          <div role="region" tabIndex={0} aria-label={"Dates prévisionnelles" + (manyV && !fullV ? ", faire défiler pour voir toutes les turbines" : "")} style={{ overflow: "auto", maxHeight: manyV && !fullV ? "min(62vh, 540px)" : undefined }}>
          <div style={{ minWidth: 640 }}>
            <div style={{ display: "grid", gridTemplateColumns: "210px 1fr 150px", gap: 10, alignItems: "end", fontSize: 12, color: T.ink500, padding: "4px 0", position: "sticky", top: 0, zIndex: 2, background: T.card, borderBottom: "1px solid " + T.line }}>
              <span style={{ position: "sticky", left: 0, background: T.card, zIndex: 1 }}>Turbine et étape actuelle</span>
              <div style={{ position: "relative", height: 16 }}>{ticks.map(t => <span key={t.k} style={{ position: "absolute", left: pct(t.k) + "%", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", ...(t.k === 0 ? { color: T.ink900, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3 } : {}) }}>{t.l}</span>)}</div>
              <span style={{ textAlign: "right" }}>Prête le</span>
            </div>
            {upcoming.map(({ t, s }) => { const st = STEP[t.step] || T_STEPS[0], pc = P[st.ph] || P.att;
              const end = s.missing ? <><b style={{ color: T.red600 }}>Arbre manquant</b><small>pas d'arbre en cours</small></>
                : s.noRoue ? <><b style={{ color: P.wait.ink }}>Roue à attribuer</b><small>{t.step === "s1" ? "en stock, testée sans roue" : "testée sans roue le " + fmtD(offDate(s.end))}</small></>
                : <><b>{fmtD(offDate(s.end))}</b><small>{s.wait || s.tableWait || s.benchWait ? "dont " + [s.wait ? fmtJ(s.wait) + " d'attente arbre" : "", s.tableWait ? fmtJ(s.tableWait) + " d'attente table" : "", s.benchWait ? fmtJ(s.benchWait) + " d'attente banc" : ""].filter(Boolean).join(", ") : t.affaire || " "}</small></>;
              return (<div key={t.id} style={{ display: "grid", gridTemplateColumns: "210px 1fr 150px", gap: 10, alignItems: "center", minHeight: 46, borderTop: "1px solid " + T.line }}>
                <button type="button" onClick={() => openTurbine(t)} style={{ border: "none", background: T.card, textAlign: "left", padding: "4px 0", cursor: "pointer", fontFamily: T.font, color: T.ink900, minWidth: 0, position: "sticky", left: 0, zIndex: 1, alignSelf: "stretch" }}>
                  <b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{t.num}</b>{t.roue ? <span style={{ fontSize: FZF.xs, color: T.ink500 }}> roue {t.roue}</span> : null}
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FZF.xs, color: T.ink700 }}><i style={{ width: 8, height: 8, borderRadius: 4, background: pc.c, display: "inline-block", flexShrink: 0 }} /><span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{M.lbl(st.id)}</span></div>
                  <div style={{ height: 3, background: T.surfaceAlt, borderRadius: 4, marginTop: 3 }}><div style={{ width: Math.round(M.progressOf(t) * 100) + "%", height: 3, borderRadius: 4, background: pc.c }} /></div>
                </button>
                <div style={{ position: "relative", height: 16, background: T.surface, borderRadius: 4 }}>
                  {ticks.slice(1).map(k => <i key={k.k} style={{ position: "absolute", left: pct(k.k) + "%", top: -4, bottom: -4, width: 1, background: T.line }} />)}
                  {s.segs.map((g, i) => <div key={i} title={g.ph === "wait" ? "Attente arbre" : g.ph === "table" ? "Attente de la table de montage" : g.ph === "banc" ? "Attente du banc d'essai" : g.ph === "missing" ? "Aucun arbre prévu" : PHASES[g.ph]} style={{ position: "absolute", top: 2, bottom: 2, left: pct(g.from) + "%", width: (g.to === null ? 100 - pct(g.from) : pct(g.to) - pct(g.from)) + "%", borderRadius: 4, background: g.ph === "wait" ? hatch(T.ink300) : g.ph === "table" ? hatch(P.assy.c) : g.ph === "banc" ? hatch(P.tests.c) : g.ph === "missing" ? hatch(T.ink300) : (P[g.ph] || P.att).c }} />)}
                  <i title="Aujourd'hui" style={{ position: "absolute", left: 0, top: -6, bottom: -6, width: 1, background: T.ink900 }} />
                </div>
                <div style={{ textAlign: "right", fontSize: FZF.sm, display: "flex", flexDirection: "column", lineHeight: 1.25 }}>{end}</div>
              </div>); })}
          </div></div>
          {manyV && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
            {!fullV && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Faites défiler la liste : les en-têtes et la première colonne restent visibles.</span>}
            <button type="button" style={btn("")} aria-expanded={fullV} onClick={() => setFullBoards(o => ({ ...o, vision: !o.vision }))}>{fullV ? "Réduire l'affichage" : "Afficher les " + upcoming.length + " turbines"}</button>
          </div>}
        </>); })()}
        <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>Calcul en jours ouvrés à partir des durées de la gamme, du temps déjà passé à l'étape en cours et de la disponibilité des arbres équilibrés.</div>
      </section>),
    };
    return (<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 12, alignItems: "stretch" }}>{orderedBlocks("accueil", blocks, k => k === "vision" || k === "charge" || k === "retards" || k === "bilan" || k === "livr" ? { gridColumn: "1 / -1" } : undefined)}</div>);
  };

  const board = (kind, steps, lockId, items, nameCell, cardText) => {
    const phone = isPhoneW();
    const groups = []; steps.forEach(s => { const g = groups[groups.length - 1]; if (g && g.ph === s.ph) g.n++; else groups.push({ ph: s.ph, n: 1, first: s.id }); });
    const HEAD1 = 50, full = !!fullBoards[kind], many = items.length > 5;
    const th = { ...tableTh({ sticky: true }), padding: "4px 6px" }; // v458 : en-tête commun du site (marge serrée de la grille)
    const item = drag && drag.kind === kind ? itemOf(kind, drag.id) : null;
    // v594 : filtres (étape, projet, type de turbine) au-dessus de chaque tableau
    const G = { step: x => M.lbl(x.step), affaire: x => x.affaire, ...(kind === "turbine" ? { type: x => turbineType(x) } : {}) }, GL = { step: "Étape", affaire: "Projet", type: "Type" };
    return (<WithColF rows={items} getters={G}>{fc => { const items = fc.rows; return (<div>
      <div role="group" aria-label={"Filtres du tableau " + KLABEL[kind].toLowerCase()} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4, fontSize: FZF.xs, color: T.ink500 }}>Filtrer {Object.keys(G).map(c => <FBtn key={c} label={GL[c]} col={c} fc={fc} />)}</div>
      <FBar fc={fc} labels={GL} />
      {phone ? <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{/* v842 (lot 6 du téléphone) : une carte par ligne ; le glisser d'une étape à l'autre reste à l'ordinateur */}
        {items.length === 0 && <div style={{ padding: 10, color: T.ink500, fontSize: FZF.sm }}>{EMPTY_TXT[kind]}</div>}
        {items.map(x => { const idx = KI[kind][x.step] ?? 0, c = steps[idx] || steps[0], pc = P[c.ph] || P.att;
          return (<div key={x.id} style={{ background: T.card, borderRadius: 14, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}><div style={{ flex: 1, minWidth: 0 }}>{nameCell(x)}</div>
              <span style={{ flexShrink: 0, textAlign: "right", fontSize: 12, color: T.ink700 }}><b style={{ display: "block", fontWeight: 600, color: T.ink900 }}>{M.lbl(c.id)}</b>{cardText(x, c)}</span></div>
            <div aria-label={"Étape " + (idx + 1) + " sur " + steps.length} role="img" style={{ display: "flex", gap: 2 }}>{steps.map((st, j) => <i key={st.id} style={{ flex: 1, height: 6, borderRadius: 2, background: j < idx ? T.ink500 : j === idx ? pc.c : T.line }} />)}</div>
          </div>); })}
      </div> : <>
      <div role="region" tabIndex={0} aria-label={"Tableau " + KLABEL[kind].toLowerCase() + (many && !full ? ", faire défiler pour voir toutes les lignes" : "")}
        style={{ overflow: "auto", maxHeight: many && !full ? "min(62vh, 540px)" : undefined, border: "1px solid " + T.line, borderRadius: 12, background: T.card }}>
      <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "max-content", minWidth: "100%", fontFamily: T.font }}>
        <thead>
          <tr><th rowSpan={2} style={{ ...th, left: 0, zIndex: 3, minWidth: 190, verticalAlign: "bottom" }}>{KLABEL[kind]}</th>
            {groups.map(g => <th key={g.first} colSpan={g.n} style={{ ...th, height: HEAD1, boxSizing: "border-box", verticalAlign: "top", borderTop: "3px solid " + (P[g.ph] || P.att).c, color: T.ink700, fontWeight: 600 }}>{PHASES[g.ph]}{g.first === lockId ? <small style={{ display: "block", fontWeight: 500, color: T.ink500 }}>Arbre disponible requis</small> : null}</th>)}</tr>
          <tr>{steps.map(s => <th key={s.id} style={{ ...th, top: HEAD1, minWidth: 104, whiteSpace: "normal", lineHeight: 1.2, borderLeft: s.id === lockId ? "2px solid " + T.ink500 : undefined }}>{M.lbl(s.id)}{M.dur(s.id) ? <em style={{ display: "block", fontStyle: "normal", color: T.ink300, fontVariantNumeric: "tabular-nums" }}>{fmtH(M.dur(s.id))}</em>
            : s.ph === "stock" ? (() => { const n = items.filter(x => x.step === s.id).length; const o = kind === "turbine" && s.id === "tw" ? other.waiting : 0;
              return <em style={{ display: "block", fontStyle: "normal", fontWeight: n ? 700 : 400, color: n ? T.ink900 : T.ink300, fontVariantNumeric: "tabular-nums" }}>{n ? n + " en attente" : "aucune en attente"}{o ? <span style={{ display: "block", fontWeight: 400, color: T.ink500 }}>+ {o} en {gammeL(other.g)} (banc commun)</span> : null}
                {kind === "turbine" && s.id === "tw" && !readOnly && benchQueue.wait.length > 1 ? <button type="button" onClick={openBenchOrder} style={{ ...btn(""), display: "block", marginTop: 4, minHeight: 26, fontSize: FZF.xs }}>Ordre de passage</button> : null}
                {kind === "turbine" && s.id === "cc" && !readOnly && tableQueue.wait.length > 1 ? <button type="button" onClick={openTableOrder} aria-label="Ordre de passage à la table de montage" style={{ ...btn(""), display: "block", marginTop: 4, minHeight: 26, fontSize: FZF.xs }}>Ordre de passage</button> : null}</em>; })() : null}</th>)}</tr>
        </thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan={steps.length + 1} style={{ padding: 14, color: T.ink500, fontSize: FZF.sm }}>{EMPTY_TXT[kind]}</td></tr>}
          {items.map(x => { const idx = KI[kind][x.step] ?? 0; const dragging = drag && drag.id === x.id;
            return (<tr key={x.id}>
              <td style={{ position: "sticky", left: 0, zIndex: 2, background: T.card, borderTop: "1px solid " + T.line, padding: "6px 8px", verticalAlign: "top", minWidth: 190, maxWidth: 230 }}>{nameCell(x)}</td>
              {steps.map((c, j) => { const pc = P[c.ph] || P.att; const isCur = j === idx; const st = dragging && item ? cellState(kind, item, c.id) : null; const hot = dragging && drag.target === c.id;
                return (<td key={c.id} data-step={c.id} data-row={x.id} style={{ borderTop: "1px solid " + T.line, borderLeft: c.id === lockId ? "2px solid " + T.ink500 : "1px solid " + T.line, padding: 4, verticalAlign: "middle", minWidth: 104, height: 52, boxSizing: "border-box",
                  background: hot ? (st === "blocked" ? P.missing.bg : pc.bg) : st === "blocked" ? "repeating-linear-gradient(135deg," + T.surfaceAlt + " 0 4px,transparent 4px 8px)" : j < idx ? T.surface : "transparent", outline: hot ? "2px solid " + (st === "blocked" ? P.missing.c : pc.c) : "none", outlineOffset: -2 }}>
                  {isCur && <button type="button" aria-label={KLABEL[kind] + " " + itemName(kind, x) + " : " + M.lbl(c.id) + ". Glisser sur la ligne pour changer d'étape, cliquer pour la fiche."} onPointerDown={e => onCardDown(e, kind, x.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openItem(kind, x); } }}
                    style={{ width: "100%", textAlign: "left", border: "1px solid " + pc.c, borderLeft: "4px solid " + pc.c, background: pc.bg, color: pc.ink, borderRadius: 8, padding: "4px 6px", cursor: readOnly ? "pointer" : "grab", fontFamily: T.font, touchAction: "none", opacity: dragging ? 0.45 : 1 }}>
                    <b style={{ display: "block", fontFamily: T.fontMono, fontSize: 12 }}>{itemName(kind, x)}</b><span style={{ fontSize: 12 }}>{cardText(x, c)}</span>
                  </button>}
                </td>); })}
            </tr>); })}
        </tbody>
      </table>
      </div>
      {many && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
        {!full && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Faites défiler le tableau : les en-têtes et la première colonne restent visibles.</span>}
        <button type="button" style={btn("")} aria-expanded={full} onClick={() => setFullBoards(o => ({ ...o, [kind]: !o[kind] }))}>{full ? "Réduire l'affichage" : "Afficher les " + items.length + " lignes"}</button>
      </div>}</>}
    </div>); }}</WithColF>);
  };

  const renderPlanning = () => {
    const pieces = Object.values(S.pieces), t0 = iso(today0());
    const appro = pieces.filter(p => p.statut === "appro").sort((a, b) => (a.dateLiv || "9").localeCompare(b.dateLiv || "9"));
    const cq = pieces.filter(p => p.statut === "cq").sort((a, b) => (a.since || "").localeCompare(b.since || ""));
    const nc = pieces.filter(p => p.statut === "nc").sort((a, b) => (a.since || "").localeCompare(b.since || ""));
    const late = { color: T.red600, fontWeight: 600 };
    const pItem = (p, meta, acts) => (<div key={p.id} style={{ display: "flex", gap: 8, alignItems: "center", borderTop: "1px solid " + T.line, padding: "6px 0", minHeight: 36 }}>
      <button type="button" onClick={() => openPiece(p)} style={{ flex: 1, minWidth: 0, border: "none", background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900, padding: 0 }}>
        <span style={{ fontSize: FZF.sm, fontWeight: 600 }}>{p.designation || "Pièce"}{p.qte > 1 ? <span style={{ color: T.ink500 }}> ×{p.qte}</span> : null}{p.turbine ? <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, background: T.surfaceAlt, color: T.ink700, borderRadius: 999, padding: "0 7px" }}>{p.turbine}</span> : null}</span>
        <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>{meta}</span>
      </button>
      {!readOnly && <span style={{ display: "inline-flex", gap: 4 }}>{acts}</span>}
    </div>);
    const panel = (title, sub, kind, list, empty) => (<section aria-label={title} style={card()}>
      <H2 sub={sub} right={!readOnly && <button type="button" style={btn("")} onClick={() => openPiece(null, kind)}>Ajouter</button>}>{title}</H2>
      {list.length ? list : <Muted>{empty}</Muted>}
    </section>);
    const turbs = M.live.filter(t => !installee(t)).sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || sortNum(a, b));
    const arbres = Object.values(S.arbres).filter(a => !M.used.has(a.id) && !a.livree).sort((a, b) => (AI[b.step] ?? 0) - (AI[a.step] ?? 0) || sortNum(a, b));
    const mounted = Object.values(S.arbres).filter(a => M.used.has(a.id));
    const nAvail = M.availableArbres().length;
    // v763 (règles V726, V727) : un repère = le mot dans la couleur du jugement, losange pour un blocage, sans fond
    const chip = (ok, txt, soft) => <span style={{ display: "block", marginTop: 3, fontSize: 12, fontWeight: soft ? 500 : 600, color: ok ? P.dispo.ink : T.red600 }}>{ok ? "" : "! "}{txt}</span>;
    const blocks = {
      pieces: !appro.length && !cq.length && !nc.length ? (
      <section aria-label="Appro, contrôle qualité et non-conformités" style={{ ...card(), display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap", fontSize: FZF.sm, color: T.ink500 }}>
        <span><b style={{ color: T.ink700, fontWeight: 600 }}>Appro</b> rien en attente</span><span><b style={{ color: T.ink700, fontWeight: 600 }}>Contrôle qualité</b> aucune pièce</span><span><b style={{ color: T.ink700, fontWeight: 600 }}>Non-conformités</b> aucune</span>
        {!readOnly && <span style={{ marginLeft: "auto", display: "inline-flex", flexWrap: "wrap", gap: 6 }}><button type="button" style={btn("")} onClick={() => openPiece(null, "appro")}>Ajouter en appro</button><button type="button" style={btn("")} onClick={() => openPiece(null, "cq")}>Au contrôle</button><button type="button" style={btn("")} onClick={() => openPiece(null, "nc")}>Déclarer une NC</button></span>}
      </section>) : (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 12, alignItems: "start" }}>
        {panel("Appro", "Pièces pas encore livrées", "appro", appro.map(p => pItem(p, <>{p.ref ? p.ref + " — " : ""}{p.po || p.fournisseur ? [p.po, p.fournisseur].filter(Boolean).join(", ") + " — " : <span style={late}>PO et fournisseur à renseigner — </span>}livraison {p.dateLiv ? <span style={p.dateLiv < t0 ? late : undefined}>{fmtD(parseD(p.dateLiv))}</span> : "non datée"}</>,
          <button type="button" style={btn("")} title="Passer en contrôle qualité" onClick={() => pieceAction(p.id, "recue")}>Reçue</button>)), "Rien en attente de livraison.")}
        {panel("Contrôle qualité", "En cours ou en attente de contrôle", "cq", cq.map(p => pItem(p, (p.ref ? p.ref + " — " : "") + (p.cqEtat === "en cours" ? "contrôle en cours" : "en attente de contrôle"),
          <><button type="button" style={btn("")} onClick={() => pieceAction(p.id, "conforme")}>Conforme</button><button type="button" style={btn("danger")} onClick={() => pieceAction(p.id, "nc")}>NC</button></>)), "Aucune pièce au contrôle.")}
        {panel("Non-conformités", "Pièces déclarées NC", "nc", nc.map(p => pItem(p, <>{p.issue === "retouche" ? <b>En retouche — </b> : null}{(p.ref ? p.ref + " — " : "") + (p.po ? p.po + " — " : "") + (p.motif || "motif à préciser")}</>,
          p.issue === "retouche" ? <><button type="button" style={btn("")} onClick={() => openNcIssue(p, "accepteeRetouche")}>Acceptée après retouche</button><button type="button" style={btn("danger")} onClick={() => openNcIssue(p, "rebutRetouche")}>Rebut après retouche</button></>
            : <><button type="button" style={btn("")} onClick={() => openNcIssue(p, "retouche")}>Retouche</button><button type="button" style={btn("")} title="Acceptée en l'état sous dérogation" onClick={() => openNcIssue(p, "derogation")}>Dérogation</button><button type="button" style={btn("danger")} onClick={() => openNcIssue(p, "rebut")}>Rebut</button></>)), "Aucune pièce NC.")}
      </div>),
      turbines: (
      <section aria-label="Turbines">
        <H2 sub={"Glissez une carte sur sa ligne pour changer d'étape · " + nAvail + " arbre" + (nAvail > 1 ? "s" : "") + " prêt" + (nAvail > 1 ? "s" : "") + " à monter"} right={!readOnly && <button type="button" style={btn("primary")} onClick={() => openTurbine(null)}>Nouvelle turbine</button>}>Turbines</H2>
        {board("turbine", T_STEPS, "a1", turbs, t => { const i = TI[t.step] ?? 0, sc = M.sch[t.id] || {};
          return (<button type="button" onClick={() => openTurbine(t)} style={{ border: "none", background: "transparent", textAlign: "left", padding: 0, cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{t.num}</b>{t.affaire ? <span style={{ fontSize: FZF.xs, color: T.ink500 }}> {t.affaire}</span> : null}
            <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{turbineType(t) ? turbineType(t) + " · " : ""}{t.roue ? "Roue " + t.roue : "Roue non attribuée"}</div>
            {M.hasArbre(t) ? chip(true, "Arbre " + S.arbres[t.arbreId].num) : i < IA1 ? (sc.arbrePrevu ? chip(true, "Arbre prévu : " + sc.arbrePrevu, true) : chip(false, "Aucun arbre prévu")) : t.step === "ok" ? null : chip(false, "Arbre à affecter")}
            {(() => { const n = nextShort("turbine", t); return n ? <div>{chip(false, "Manque pour " + M.lbl(n.step) + " : " + n.missing.join(", "))}</div> : null; })()}
            {lateOf(t) > 0 ? <div>{chip(false, "Dépasse de " + Math.round(lateOf(t)) + " h la durée prévue")}</div> : null}
            <div style={{ fontSize: FZF.xs, fontWeight: 600, marginTop: 2, color: t.step === "ok" ? P.dispo.ink : sc.missing ? T.red600 : sc.noRoue ? P.wait.ink : T.ink700 }}>{t.step === "ok" ? "Prête" : sc.missing ? "Date bloquée : arbre manquant" : sc.noRoue ? "Roue à attribuer" : "Prête le " + fmtD(offDate(sc.end))}</div>
          </button>); },
          (t, c) => { const late = M.dur(c.id) && elapsed(t) > M.dur(c.id); const txt = c.id === "ok" ? (t.roue ? "roue " + t.roue : "prête") : c.id === "s1" ? (t.roue ? "roue " + t.roue : "sans roue") : c.id === "cc" ? (tableQueue.pos[t.id] ? "n° " + tableQueue.pos[t.id] + " pour la table" : "attend un arbre") : c.id === "tw" ? (benchQueue.pos[t.id] ? "n° " + benchQueue.pos[t.id] + " pour le banc" : "attend le banc") : c.id === "att" ? ((M.launchAt[t.id] || 0) >= 1 ? "début " + fmtShort(addWD(T0(), Math.floor(M.launchAt[t.id]))) : t.lancement ? "lancement " + fmtShort(parseD(t.lancement)) : "à lancer") : "J" + (elapsed(t) + 1) + " / " + Math.max(1, Math.ceil(M.dur(c.id))); return late ? <b style={{ color: T.red600 }}>{txt}</b> : txt; })}
      </section>),
      reco: (
      <section aria-label="Turbines reconditionnées">
        <H2 sub="Indiquez OK ou NOK pour chaque contrôle dans la fiche. Après le démontage rotor / stator, la turbine est dissociée en un carter câblé et un arbre." right={!readOnly && <button type="button" style={btn("")} onClick={() => openReco(null)}>Nouvelle turbine reconditionnée</button>}>Turbines reconditionnées</H2>
        {(() => { const recos = Object.values(S.pieces).filter(p => p.statut === "reco");
          const of = k => recos.filter(p => recoKind(p) === k).sort((a, b) => (KI[k][a.step] ?? 0) - (KI[k][b.step] ?? 0) || sortNum(a, b));
          const sub = t => <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink700, margin: "14px 0 6px" }}>{t}</div>;
          const okNok = x => { const all = Object.values(x.checks || {}).flatMap(o => Object.values(o)); return all.filter(r => r === "ok").length + " OK, " + all.filter(r => r === "nok").length + " NOK"; };
          const name = (x, lines) => (<button type="button" onClick={() => openReco(x)} style={{ border: "none", background: "transparent", textAlign: "left", padding: 0, cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{x.num}</b>{turbineType(x) && x.part !== "arbre" ? <span style={{ fontSize: FZF.xs, color: T.ink500 }}> {turbineType(x)}</span> : null}
            {lines}<div style={{ fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{okNok(x)}</div></button>);
          const projL = x => <div style={{ fontSize: FZF.xs, color: T.ink700 }}>{x.affaire ? "Projet " + x.affaire : "Projet d'origine à renseigner"}</div>;
          const cardT = fin => (x, c) => { if (c.id === fin) return fin === "qd" ? "dissociée" : "terminé"; const late = M.dur(c.id) && elapsed(x) > M.dur(c.id); const r = ((x.checks || {})[c.id]) || {}, n = (RECO_CHECKS[c.id] || []).length, done = Object.keys(r).length;
            const txt = "J" + (elapsed(x) + 1) + (M.dur(c.id) ? " / " + Math.ceil(M.dur(c.id)) : "") + (n ? " · " + done + "/" + n : ""); return late ? <b style={{ color: T.red600 }}>{txt}</b> : txt; };
          return (<>
            {sub("Contrôle et démontage")}
            {board("reco", Q_STEPS, null, of("reco"), x => name(x, <>{projL(x)}{x.step === "qd" ? <div>{chip(true, "Dissociée : carter " + x.num + ", arbre " + (x.arbreNum || ""))}</div> : null}</>), cardT("qd"))}
            {sub("Arbres en reconditionnement")}
            {board("recoA", QA_STEPS, null, of("recoA"), x => name(x, <><div style={{ fontSize: FZF.xs, color: T.ink500 }}>{[x.ref, x.origine ? "de la turbine " + x.origine : ""].filter(Boolean).join(", ")}</div>{projL(x)}
              {x.arbreId ? <div>{chip(true, x.reequil ? "Renvoyé en équilibrage" : "Réintégré aux arbres")}</div> : x.arbreNok ? <div>{chip(false, "Non conforme")}</div> : null}</>), cardT("qaf"))}
            {sub("Carters câblés en reconditionnement")}
            {board("recoC", QC_STEPS, null, of("recoC"), x => name(x, <>{projL(x)}
              {x.turbineId ? <div>{chip(true, "Réintégré aux turbines")}</div> : x.step === "q7" ? <div>{chip(false, "À décâbler")}</div> : null}</>), cardT("qcf"))}
          </>); })()}
      </section>),
      arbres: (
      <section aria-label="Arbres">
        <H2 sub="Un arbre « Disponible » (contrôlé, roulements et douille montés) est affecté automatiquement à la turbine qui passe en assemblage." right={!readOnly && <button type="button" style={btn("")} onClick={() => openArbre(null)}>Nouvel arbre</button>}>Arbres</H2>
        {board("arbre", A_STEPS, null, arbres, a => (<button type="button" onClick={() => openArbre(a)} style={{ border: "none", background: "transparent", textAlign: "left", padding: 0, cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{a.num}</b><div style={{ fontSize: FZF.xs, color: T.ink500 }}>{a.ref ? a.ref + " · " : ""}{a.step === "b6" ? "Prêt à monter" : "Dispo le " + fmtD(addWD(T0(), Math.ceil(M.arbreReadyOffset(a) - 1e-9)))}</div>
            {(() => { const n = nextShort("arbre", a); return n ? <div>{chip(false, "Manque pour " + M.lbl(n.step) + " : " + n.missing.join(", "))}</div> : null; })()}
          </button>),
          (a, c) => { const late = M.dur(c.id) && elapsed(a) > M.dur(c.id); const txt = c.id === "b6" ? "disponible" : c.id === "b0" ? (a.lancement ? "lancement " + fmtShort(parseD(a.lancement)) : "à lancer") : "J" + (elapsed(a) + 1) + (M.dur(c.id) ? " / " + Math.ceil(M.dur(c.id)) : ""); return late ? <b style={{ color: T.red600 }}>{txt}</b> : txt; })}
        {mounted.length > 0 && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 6 }}>Arbres montés : {mounted.map(a => a.num + " sur " + ((M.live.find(t => t.arbreId === a.id) || {}).num || "")).join(", ")}</div>}
      </section>),
      roues: (
      <section aria-label="Roues à équilibrer">
        <H2 sub="Après le contrôle qualité. À la dernière étape, les roues passent dans le stock de roues équilibrées.">Roues à équilibrer</H2>
        {board("roue", R_STEPS, null, Object.values(S.pieces).filter(p => p.statut === "equil").sort((a, b) => (RI[b.step] ?? 0) - (RI[a.step] ?? 0) || byRef(a, b)), l => (<button type="button" onClick={() => openLot(l)} style={{ border: "none", background: "transparent", textAlign: "left", padding: 0, cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{l.ref || l.designation}</b> <span style={{ fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>×{+l.qte || 0}</span>
            <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{[l.po, l.fournisseur].filter(Boolean).join(", ")}</div>
            <div style={{ fontSize: FZF.xs, fontWeight: 600, color: T.ink700 }}>En stock vers le {fmtD(addWD(T0(), Math.ceil(lotOffset(l) - 1e-9)))}</div>
          </button>),
          (l, c) => { const late = M.dur(c.id) && elapsed(l) > M.dur(c.id); const txt = "J" + (elapsed(l) + 1) + (M.dur(c.id) ? " / " + Math.ceil(M.dur(c.id)) : ""); return late ? <b style={{ color: T.red600 }}>{txt}</b> : txt; })}
      </section>),
    };
    return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{orderedBlocks("planning", blocks)}</div>);
  };

  const qty = (onMinus, n, onPlus, lab) => (<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
    {!readOnly && <button type="button" aria-label={"Retirer " + lab} onClick={onMinus} style={{ ...btn(""), minWidth: 28, padding: 0 }}>−</button>}
    <b style={{ minWidth: 22, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{n}</b>
    {!readOnly && <button type="button" aria-label={"Ajouter " + lab} onClick={onPlus} style={{ ...btn(""), minWidth: 28, padding: 0 }}>+</button>}
  </span>);
  const thS = tableTh(); // v458 : en-tête commun du site
  const tdS = { padding: "6px 8px", borderTop: "1px solid " + T.line, fontSize: FZF.sm, verticalAlign: "top" };
  const renderStocks = () => {
    const roues = Object.values(S.roues).sort(byRef), injs = Object.values(S.injecteurs).sort(byRef);
    const stk = Object.values(S.pieces).filter(p => p.statut === "stock").sort((a, b) => (a.designation || "").localeCompare(b.designation || "", "fr") || byRef(a, b) || (a.po || "").localeCompare(b.po || "", "fr", { numeric: true }));
    const gKey = p => normTxt(p.designation) + "|" + normTxt(p.ref);
    const groups = []; stk.forEach(p => { const g = groups[groups.length - 1]; if (g && g.key === gKey(p)) g.items.push(p); else groups.push({ key: gKey(p), items: [p] }); });
    const mono = { ...tdS, fontFamily: T.fontMono, fontSize: FZF.xs, fontVariantNumeric: "tabular-nums" };
    const blocks = {
      roues: (
      <section aria-label="Roues équilibrées" style={card()}>
        <H2 right={!readOnly && <button type="button" style={btn("")} onClick={() => openStock("roues", null)}>Ajouter une référence</button>}>Roues équilibrées</H2>
        <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={thS}>Référence</th><th style={thS}>Quantité</th><th style={thS} /></tr></thead><tbody>
          {roues.length === 0 && <tr><td colSpan={3} style={{ ...tdS, color: T.ink500 }}>Aucune référence.</td></tr>}
          {roues.map(r => <tr key={r.id}><td style={tdS}>{r.ref}</td><td style={tdS}>{qty(() => bumpQty("roues", r, -1), +r.qte || 0, () => bumpQty("roues", r, 1), "une roue " + r.ref)}</td><td style={{ ...tdS, textAlign: "right" }}>{!readOnly && <button type="button" style={btn("")} onClick={() => openStock("roues", r)}>Modifier</button>}</td></tr>)}
        </tbody></table>
      </section>),
      injecteurs: (
      <section aria-label="Injecteurs" style={card()}>
        <H2 right={!readOnly && <button type="button" style={btn("")} onClick={() => openStock("injecteurs", null)}>Ajouter une référence</button>}>Injecteurs</H2>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={thS}>Référence</th><th style={thS}>Sans bouchage (0/n)</th><th style={thS}>Avec bouchages</th><th style={thS} /></tr></thead><tbody>
          {injs.length === 0 && <tr><td colSpan={4} style={{ ...tdS, color: T.ink500 }}>Aucune référence.</td></tr>}
          {injs.map(r => <tr key={r.id}><td style={tdS}>{r.ref}<br /><span style={{ fontSize: FZF.xs, color: r.ouvertures ? T.ink500 : T.red600 }}>{r.ouvertures ? r.ouvertures + " ouvertures" : "ouvertures à renseigner"}</span></td>
            <td style={tdS}>{qty(() => bumpQty("injecteurs", r, -1), +r.qte || 0, () => bumpQty("injecteurs", r, 1), "un injecteur " + r.ref + " sans bouchage")}</td>
            <td style={tdS}>{vars(r).length === 0 && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Aucun</span>}
              {vars(r).map(v => <div key={v.bouches} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>{qty(() => bumpVar(r, v.bouches, -1), v.qte, () => bumpVar(r, v.bouches, 1), "un injecteur " + v.bouches + " bouchages")}<span style={{ fontSize: FZF.xs, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{v.bouches}/{r.ouvertures || "?"} bouchage{v.bouches > 1 ? "s" : ""}</span></div>)}
              {!readOnly && <button type="button" style={{ ...btn(""), marginTop: 4 }} onClick={() => addVar(r)}>Ajouter un bouchage</button>}</td>
            <td style={{ ...tdS, textAlign: "right" }}>{!readOnly && <button type="button" style={btn("")} onClick={() => openStock("injecteurs", r)}>Modifier</button>}</td></tr>)}
        </tbody></table></div>
      </section>),
      stock: (
      <section aria-label="Pièces en stock" style={card()}>
        <H2 sub={groups.length ? groups.length + " pièce" + (groups.length > 1 ? "s" : "") + ", " + stk.length + " ligne" + (stk.length > 1 ? "s" : "") + " par commande" : undefined} right={!readOnly && <button type="button" style={btn("")} onClick={() => openStockPiece(null)}>Ajouter une pièce</button>}>Pièces en stock</H2>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}><thead><tr><th style={thS}>Pièce</th><th style={thS}>Quantité</th><th style={thS}>Numéros</th><th style={thS}>N° de PO</th><th style={thS}>Fournisseur</th><th style={thS} /></tr></thead><tbody>
          {stk.length === 0 && <tr><td colSpan={6} style={{ ...tdS, color: T.ink500 }}>Aucune pièce en stock.</td></tr>}
          {groups.map(g => [...g.items.map(p => <tr key={p.id}><td style={tdS}>{p.designation}{p.ref ? <span style={{ color: T.ink500 }}> {p.ref}</span> : null}</td>
            <td style={tdS}>{qty(() => bumpQty("pieces", p, -1), +p.qte || 0, () => bumpQty("pieces", p, 1), "une pièce " + [p.designation, p.ref].filter(Boolean).join(" "))}</td>
            <td style={mono}>{p.numeros || "—"}</td>
            <td style={{ ...mono, whiteSpace: "nowrap" }}>{p.po || "—"}</td>
            <td style={tdS}>{p.fournisseur || "—"}</td>
            <td style={{ ...tdS, textAlign: "right" }}>{!readOnly && <button type="button" style={btn("")} onClick={() => openStockPiece(p)}>Modifier</button>}</td></tr>),
            g.items.length > 1 ? <tr key={g.key + "-total"}><td style={{ ...tdS, borderTop: "none", paddingTop: 0, fontSize: FZF.xs, color: T.ink500 }}>Total {g.items[0].designation}{g.items[0].ref ? " " + g.items[0].ref : ""}</td>
              <td style={{ ...tdS, borderTop: "none", paddingTop: 0, fontWeight: 600, fontVariantNumeric: "tabular-nums", paddingLeft: 44 }}>{g.items.reduce((n, p) => n + (+p.qte || 0), 0)}</td><td colSpan={4} style={{ ...tdS, borderTop: "none", paddingTop: 0 }} /></tr> : null])}
        </tbody></table></div>
      </section>),
    };
    return (<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,500px),1fr))", gap: 12, alignItems: "stretch" }}>{orderedBlocks("stocks", blocks, k => k === "stock" ? { gridColumn: "1 / -1" } : undefined)}</div>);
  };

  const [pd, setPd] = useState(null); const [mail, setMail] = useState("");
  const renderParams = () => {
    // Saisie en heures ; enregistrement en jours ouvrés (heures / 7).
    const toH = d => Math.round(d * H_PER_DAY * 100) / 100;
    const cur = pd || { d: Object.fromEntries(Object.entries(S.params.d || {}).map(([k, v]) => [k, toH(v)])), l: { ...S.params.l } };
    const dOf = id => (cur.d[id] != null ? cur.d[id] : toH(STEP[id].d)), lOf = id => cur.l[id] != null ? cur.l[id] : M.lbl(id);
    const inp = { height: 30, border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, padding: "0 8px", fontSize: FZF.sm, fontFamily: T.font, boxSizing: "border-box" };
    const rows = steps => steps.map(s => <tr key={s.id}><td style={tdS}><input aria-label={"Nom de l'étape " + STEP[s.id].l} disabled={readOnly} value={lOf(s.id)} onChange={e => setPd({ ...cur, l: { ...cur.l, [s.id]: e.target.value } })} style={{ ...inp, width: "100%" }} />{needsTable(gamme)[s.id] && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 3 }}>Consomme : {needsTable(gamme)[s.id].map(n => n.l).join(", ")}</div>}{RECO_CHECKS[s.id] && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 3 }}>Contrôles : {RECO_CHECKS[s.id].map(c => c.l).join(", ")}</div>}{s.id === "te" && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 3 }}>Seulement si l'option « Équilibrage » est choisie dans la fiche turbine. Se fait sur le banc d'essai.</div>}</td>
      <td style={{ ...tdS, width: 110 }}><input aria-label={"Durée en heures de " + STEP[s.id].l} disabled={readOnly} type="number" min={0} step={0.5} value={dOf(s.id)} onChange={e => setPd({ ...cur, d: { ...cur.d, [s.id]: e.target.value } })} style={{ ...inp, width: 90, textAlign: "right", fontVariantNumeric: "tabular-nums" }} /></td></tr>);
    const grp = (title, ph, steps) => <><tr><td colSpan={2} style={{ ...tdS, fontWeight: 600, color: T.ink900, borderLeft: "4px solid " + (P[ph] || P.att).c, background: T.surface }}>{title}</td></tr>{rows(steps)}</>;
    const save = async () => { const p = { d: {}, l: {} };
      Object.keys(cur.d).forEach(id => { const v = parseFloat(String(cur.d[id]).replace(",", ".")); if (!isNaN(v) && v >= 0 && Math.abs(v / H_PER_DAY - STEP[id].d) > 1e-9) p.d[id] = v / H_PER_DAY; });
      Object.keys(cur.l).forEach(id => { const v = String(cur.l[id] || "").trim(); if (v && v !== STEP[id].l) p.l[id] = v; });
      if (await saveParams(p)) { setPd(null); notify("Gamme " + gammeL(gamme) + " enregistrée"); } };
    const access = Array.isArray(S.access) ? S.access : [];
    return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: FZF.sm, color: T.ink500, maxWidth: 820 }}>Les durées sont en heures de travail, avec des journées de 7 h du lundi au vendredi (7 h = 1 jour). Elles alimentent les dates prévisionnelles et la charge de l'équipe sur l'accueil. L'équilibrage sous-traité (70 h = 2 semaines) ne compte pas dans la charge ; une date de retour saisie sur l'arbre remplace sa durée standard.</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 12, alignItems: "start" }}>
        <section aria-label="Étapes turbine" style={card()}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={thS}>Étape turbine</th><th style={thS}>Durée (h)</th></tr></thead><tbody>
          {grp("Montage carter", "carter", T_STEPS.filter(s => s.ph === "carter"))}{grp("Assemblage / finition", "assy", T_STEPS.filter(s => s.ph === "assy"))}{grp("Tests", "tests", T_STEPS.filter(s => s.ph === "tests"))}{grp("Turbines reconditionnées", "reco", [...Q_STEPS, ...QA_STEPS, ...QC_STEPS].filter(s => s.ph === "reco" || s.ph === "recond"))}
        </tbody></table></section>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <section aria-label="Étapes arbre" style={card()}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={thS}>Étape arbre et roue</th><th style={thS}>Durée (h)</th></tr></thead><tbody>
            {grp("Arbre", "arbre", A_STEPS.filter(s => s.ph === "arbre"))}{grp("Roues à équilibrer", "roue", R_STEPS.filter(s => s.ph === "roue"))}</tbody></table>
            {!readOnly && <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}><button type="button" style={btn("primary")} onClick={save}>Enregistrer la gamme</button>
              <button type="button" style={btn("")} onClick={async () => { if (window.confirm("Revenir aux durées et noms d'étapes par défaut ?") && await saveParams({ d: {}, l: {} })) { setPd(null); notify("Gamme remise par défaut"); } }}>Revenir aux valeurs par défaut</button></div>}
          </section>
          {owner && <section aria-label="Accès à la page" style={card()}>
            <H2 sub="propriétaire seulement">Accès à la page</H2>
            <div style={{ fontSize: FZF.xs, color: T.ink500, marginBottom: 8 }}>En plus de vous, ces comptes voient et modifient Production turbines (adresse de connexion au site).</div>
            {access.length === 0 && <Muted>Aucun compte ajouté.</Muted>}
            {access.map(m => <div key={m} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 32, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}><span style={{ flex: 1 }}>{m}</span><button type="button" style={btn("danger")} onClick={() => api.setAccess(access.filter(x => x !== m))}>Retirer</button></div>)}
            <form onSubmit={async e => { e.preventDefault(); const m = mail.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { notify("Saisissez une adresse e-mail valide.", true); return; } if (!access.includes(m) && await api.setAccess([...access, m])) { setMail(""); notify(m + " a accès à Production turbines"); } }} style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input type="email" aria-label="Adresse e-mail à ajouter" placeholder="prenom.nom@enogia.com" value={mail} onChange={e => setMail(e.target.value)} style={{ ...inp, flex: 1 }} />
              <button type="submit" style={btn("primary")}>Ajouter</button>
            </form>
          </section>}
          <section aria-label="Équipe de montage" style={card()}>
            <H2 sub="commune aux deux gammes">Équipe de montage</H2>
            {(() => { const eq = pd && pd.eq ? pd.eq : equipe; const setEq = (k, v) => setPd({ ...cur, eq: { ...eq, [k]: v } });
              return (<>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
                  <label style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600 }}>Personnes<br /><input type="number" min={0} step={1} disabled={readOnly} value={eq.n} onChange={e => setEq("n", e.target.value)} style={{ ...inp, width: 90, textAlign: "right", fontVariantNumeric: "tabular-nums" }} /></label>
                  <label style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600 }}>Heures par semaine et par personne<br /><input type="number" min={0} step={0.5} disabled={readOnly} value={eq.h} onChange={e => setEq("h", e.target.value)} style={{ ...inp, width: 90, textAlign: "right", fontVariantNumeric: "tabular-nums" }} /></label>
                  {!readOnly && <button type="button" style={btn("")} onClick={async () => { const n = Math.max(0, parseInt(eq.n, 10) || 0), hh = Math.max(0, parseFloat(String(eq.h).replace(",", ".")) || 0);
                    const dp = (doc && doc.params) || {}; if (await A.setParams({ ...dp, equipe: { n, h: hh } })) { setPd(pd ? { ...pd, eq: undefined } : null); notify("Équipe enregistrée : " + n + " × " + hh + " h = " + (n * hh) + " h par semaine"); } }}>Enregistrer l'équipe</button>}
                </div>
                <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 6 }}>Capacité : {(parseInt(eq.n, 10) || 0) * (parseFloat(String(eq.h).replace(",", ".")) || 0)} h par semaine.</div>
              </>); })()}
          </section>
          <section aria-label="Sauvegarde des données" style={card()}>
            <H2 sub="les deux gammes">Sauvegarde des données</H2>
            <div style={{ fontSize: FZF.xs, color: T.ink500, marginBottom: 8 }}>« Exporter » télécharge un fichier JSON avec les turbines, arbres, pièces, roues, injecteurs et paramètres de gamme. « Importer » relit un tel fichier.</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" style={btn("")} onClick={exportData}>Exporter</button>
              {!readOnly && <button type="button" style={btn("")} onClick={() => fileRef.current && fileRef.current.click()}>Importer</button>}
              {!readOnly && <input ref={fileRef} type="file" accept=".json,application/json" onChange={onImportFile} aria-hidden="true" tabIndex={-1} style={{ display: "none" }} />}
            </div>
          </section>
        </div>
      </div>
    </div>);
  };

  /* ---------- Équipe et réservations des chefs de projet ---------- */
  // Tant qu'aucune personne ni aucune réservation n'est enregistrée, un exemple fictif est montré (rien n'est écrit) :
  // « Démarrer avec mon équipe » passe aux vraies données.
  const resaReal = Object.keys((doc && doc.equipe) || {}).length + Object.keys((doc && doc.resas) || {}).length > 0;
  const [exMode, setExMode] = useState(() => !resaReal);
  useEffect(() => { if (resaReal && exMode) setExMode(false); }, [resaReal]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand de vraies données arrivent, pas quand on rouvre l'exemple
  const [ex, setEx] = useState(() => resaExample(today0()));
  exRef.current = { exMode, setEx };
  const RD = exMode ? { ...(doc || {}), equipe: ex.equipe, resas: ex.resas, params: { ...((doc && doc.params) || {}), resa: ex.resa } } : (doc || {});
  rdRef.current = { RD, ex };
  // Projets prod turbines (params.projets, liste de libellés éditée dans l'onglet Équipe) : proposés en tête des listes de PJ
  // du calendrier et des demandes, avant les PJ du planning fournis par le site (pjs).
  const projLoc = (Array.isArray(doc && doc.params && doc.params.projets) ? doc.params.projets : []).filter(x => typeof x === "string" && x.trim());
  const pjSite = (pjs || []).filter(x => !projLoc.includes(x));
  const rule = resaRule(RD), pjList = exMode ? RESA_EX_PJS : [...projLoc, ...pjSite];
  const [projNew, setProjNew] = useState("");
  const people = Object.entries(RD.equipe || {}).map(([id, p]) => ({ ...p, id })).sort((a, b) => (a.nom || "").localeCompare(b.nom || "", "fr", { numeric: true }));
  const resas = Object.entries(RD.resas || {}).map(([id, r]) => ({ ...r, id }));
  const noId = o => { const n = { ...o }; delete n.id; return n; };
  const pName = id => (people.find(p => p.id === id) || {}).nom || id;
  const [eqStart, setEqStart] = useState(0), [eqWeeks, setEqWeeks] = useState(6), [sel, setSel] = useState(null), [pjSel, setPjSel] = useState("");
  const selDrag = useRef(false);
  useEffect(() => { const up = () => { selDrag.current = false; }; window.addEventListener("mouseup", up); return () => window.removeEventListener("mouseup", up); }, []);
  const [cdpStart, setCdpStart] = useState(0), [cdpWeeks, setCdpWeeks] = useState(10);
  const [dem, setDem] = useState({ pj: "", date: "", jours: 3, personnes: 2, voyage: false, lieu: "", note: "", by: "" });
  const nowIso = () => new Date().toISOString();
  const repNow = () => ({ by: "Responsable production turbines", at: nowIso() });
  const saveRule = r => (exMode ? A.put("_exresa", "rule", r) : A.setParams({ ...((doc && doc.params) || {}), resa: r }));
  const stWord = x => !x ? "disponible" : x.k === "pj" ? "sur " + shortPj(x.pj) : x.k === "voyage" ? "en voyage pour " + shortPj(x.pj) : x.k === "nondispo" ? "non dispo" : x.k === "conge" ? "en congés" : "hors ressources";
  const STATE_L = { dispo: "Disponible", pj: "Disponible pour un PJ", voyage: "Disponible pour un PJ avec voyage", nondispo: "Non dispo", conge: "Congés" };
  const RST = { attente: "en attente", acceptee: "acceptée", refusee: "refusée", proposee: "dates proposées" };
  const period = r => { const s = resaSpan(r); return s.length ? (s.length > 1 ? "du " + fmtDs(s[0]) + " au " + fmtDs(s[s.length - 1]) : "le " + fmtDs(s[0])) + " (" + s.length + " j)" : "—"; };
  const stChip = st => { const m = { attente: { bg: P.carter.bg, ink: P.carter.ink, pat: true }, acceptee: { bg: P.dispo.bg, ink: P.dispo.ink }, refusee: { bg: P.missing.bg, ink: P.missing.ink }, proposee: { bg: P.wait.bg, ink: P.wait.ink } }[st] || { bg: T.surfaceAlt, ink: T.ink700 };
    return <span style={{ display: "inline-block", padding: "2px 4px", borderRadius: 999, fontSize: FZF.xs, fontWeight: 600, color: m.ink, background: m.pat ? rHatch(P.carter.c) + "," + m.bg : m.bg, border: "1px solid " + T.line }}><span style={{ background: m.pat ? T.card : "transparent", color: m.pat ? T.ink900 : m.ink, borderRadius: 999, padding: "0 6px" }}>{RST[st] || st}</span></span>; };
  // Cellule du calendrier : état affiché (conflit prioritaire ; une réservation acceptée sans jour posé s'affiche aussi).
  const cellOf = (p, d, clashSet) => { if (p.exclu) return { k: "hors" };
    if (clashSet.has(p.id + "|" + d)) return { k: "conflit" };
    const x = (p.days || {})[d]; if (x && x.k) return x;
    const acc = resas.find(r => r.st === "acceptee" && (r.who || []).includes(p.id) && resaSpan(r).includes(d));
    return acc ? { k: acc.voyage ? "voyage" : "pj", pj: acc.pj, resa: acc.id } : { k: "dispo" }; };
  const cellStyle = (k, P) => k === "pj" ? { background: P.carter.bg, color: P.carter.ink } : k === "voyage" ? { background: P.tests.bg, color: P.tests.ink }
    : k === "nondispo" ? { background: T.surfaceAlt, color: T.ink700, border: "1px dashed " + T.ink500 } : k === "conge" ? { background: rHatch(T.ink300) + "," + T.surfaceAlt, color: T.ink900 }
    : k === "conflit" ? { background: P.missing.bg, color: P.missing.ink, border: "1px solid " + P.missing.c } : k === "hors" ? { background: T.surface, color: T.ink300 } : { background: T.card, color: T.ink500 };
  const cellText = c => c.k === "pj" ? shortPj(c.pj) : c.k === "voyage" ? <>{shortPj(c.pj)}<br /><span style={{ fontWeight: 400 }}>voyage</span></> : c.k === "nondispo" ? "non dispo" : c.k === "conge" ? <span style={{ background: T.card, color: T.ink900, borderRadius: 3, padding: "0 2px" }}>congés</span> : c.k === "conflit" ? "conflit" : c.k === "hors" ? "—" : "";

  // Poser un état sur les cases sélectionnées (conflit interdit).
  const applyState = async (k, eqDays) => {
    if (!sel) return; const r0 = Math.min(sel.a.r, sel.b.r), r1 = Math.max(sel.a.r, sel.b.r), c0 = Math.min(sel.a.c, sel.b.c), c1 = Math.max(sel.a.c, sel.b.c);
    const rows = people.slice(r0, r1 + 1).filter(p => !p.exclu), cols = eqDays.slice(c0, c1 + 1), pj = pjSel || pjList[0] || "";
    if (!rows.length) { notify("Les personnes hors ressources ne peuvent pas recevoir d'état.", true); return; }
    if ((k === "pj" || k === "voyage") && !pj) { notify("Choisissez d'abord le PJ.", true); return; }
    if (k === "pj" || k === "voyage") { const bad = [];
      rows.forEach(p => cols.forEach(d => { const o = acceptedPjs(RD, p.id, d).filter(x => x !== pj); if (o.length) bad.push(p.nom + " le " + fmtDs(d) + " (déjà sur " + o.map(shortPj).join(", ") + ")"); }));
      if (bad.length) { notify("Affectation refusée : elle créerait un conflit. " + bad.slice(0, 3).join(" ; ") + (bad.length > 3 ? "…" : "") + ". Une personne ne peut pas être sur deux PJ le même jour.", true); return; } }
    for (const p of rows) { const days = { ...(p.days || {}) };
      cols.forEach(d => { if (k === "dispo") delete days[d]; else days[d] = k === "pj" || k === "voyage" ? { k, pj, resa: "" } : { k }; });
      await A.put("equipe", p.id, { ...noId(p), days }); }
    setSel(null); notify("« " + STATE_L[k] + " »" + (k === "pj" || k === "voyage" ? " (" + shortPj(pj) + ")" : "") + " posé sur " + rows.length * cols.length + " case" + (rows.length * cols.length > 1 ? "s" : "") + "."); };
  const openPerson = p => { const isNew = !p; p = p || { id: newId(), nom: "", fonction: "", exclu: false, days: {} };
    setForm({ title: isNew ? "Nouvelle personne" : p.nom, vals: { nom: p.nom, fonction: p.fonction || "", exclu: p.exclu ? "oui" : "" },
      fields: [{ k: "nom", l: "Nom", req: true }, { k: "fonction", l: "Fonction" },
        { k: "exclu", l: "Ressources", type: "select", opts: [["", "Dans les ressources réservables"], ["oui", "Hors ressources (non réservable)"]], hint: "Hors ressources : la personne reste dans le calendrier mais ne compte plus dans la capacité." }],
      onSave: async v => { const ok = await A.put("equipe", p.id, { ...noId(p), nom: v.nom, fonction: v.fonction, exclu: v.exclu === "oui", days: p.days || {} });
        if (ok !== false) notify((isNew ? "Personne ajoutée : " : "Fiche enregistrée : ") + v.nom + (v.exclu === "oui" ? " (hors ressources)" : "") + "."); return ok; },
      extra: isNew ? [] : [{ l: "Supprimer", danger: true, fn: async () => { if (!window.confirm("Supprimer " + p.nom + " du calendrier ? Ses jours posés seront perdus.")) return false;
        await A.del("equipe", p.id); notify(p.nom + " supprimé(e) du calendrier."); return true; } }] }); };

  // File « À traiter » : accepter (choix des personnes), refuser (motif obligatoire), proposer d'autres dates.
  const openAccept = (r, chg) => { const src = chg ? r.chg : r, span = resaSpan(src), need = Number(src.personnes) || rule.team;
    const opts = people.map(p => { if (p.exclu) return { id: p.id, label: p.nom, sub: "hors ressources", ok: false };
      const why = []; span.forEach(d => { const x = (p.days || {})[d]; if (x && x.k && !(chg && x.resa === r.id)) why.push(stWord(x) + " le " + fmtDs(d));
        const o = acceptedPjs(RD, p.id, d, r.id); if (o.length && !(x && x.k)) why.push("sur " + o.map(shortPj).join(", ") + " le " + fmtDs(d)); });
      return { id: p.id, label: p.nom + (p.fonction ? " (" + p.fonction + ")" : ""), sub: why.length ? why.slice(0, 2).join(", ") + (why.length > 2 ? "…" : "") : "disponible sur toute la période", ok: !why.length }; })
      .sort((a, b) => (b.ok ? 1 : 0) - (a.ok ? 1 : 0));
    setForm({ title: (chg ? "Accepter le changement " : "Accepter la demande ") + shortPj(r.pj), vals: { who: opts.filter(o => o.ok).slice(0, need).map(o => o.id) },
      fields: [{ k: "who", l: "Personnes affectées (" + need + " demandée" + (need > 1 ? "s" : "") + ")", type: "multi", options: opts,
        hint: period(src) + (src.voyage ? ", avec voyage" + (src.lieu ? " (" + src.lieu + ")" : "") : ", à l'atelier") + ". Les personnes indisponibles sur une partie de la période ne peuvent pas être choisies." }],
      onSave: async v => { const who = (v.who || []).filter(id => opts.some(o => o.id === id && o.ok));
        if (!who.length) { notify("Choisissez au moins une personne disponible sur toute la période.", true); return false; }
        if (who.length < need && !window.confirm("Accepter avec " + who.length + " personne" + (who.length > 1 ? "s" : "") + " au lieu de " + need + " ?")) return false;
        const k = src.voyage ? "voyage" : "pj";
        for (const p of people) { const days = { ...(p.days || {}) }; let ch = false;
          if (chg) Object.keys(days).forEach(d => { if (days[d] && days[d].resa === r.id) { delete days[d]; ch = true; } });
          if (who.includes(p.id)) { span.forEach(d => { days[d] = { k, pj: r.pj, resa: r.id }; }); ch = true; }
          if (ch) await A.put("equipe", p.id, { ...noId(p), days }); }
        const nr = chg ? { ...noId(r), date: src.date, jours: Number(src.jours), personnes: Number(src.personnes), voyage: !!src.voyage, lieu: src.lieu || "", note: src.note || r.note || "", who, rep: repNow(), chg: { ...r.chg, st: "acceptee" } }
          : { ...noId(r), st: "acceptee", who, rep: repNow(), prop: null };
        await A.put("resas", r.id, nr);
        notify((chg ? "Changement accepté" : "Demande acceptée") + " pour " + shortPj(r.pj) + " : " + who.map(pName).join(", ") + "."); return true; } }); };
  const openRefuse = (r, chg) => setForm({ title: (chg ? "Refuser le changement " : "Refuser la demande ") + shortPj(r.pj), vals: { motif: "" },
    fields: [{ k: "motif", l: "Motif du refus", type: "textarea", req: true, hint: chg ? "La réservation acceptée reste en place." : "Le chef de projet verra ce motif." }],
    onSave: async v => { await A.put("resas", r.id, chg ? { ...noId(r), chg: { ...r.chg, st: "refusee", motif: v.motif } } : { ...noId(r), st: "refusee", motif: v.motif, rep: repNow() });
      notify((chg ? "Changement refusé" : "Demande refusée") + " pour " + shortPj(r.pj) + "."); return true; } });
  const openPropose = r => setForm({ title: "Proposer d'autres dates à " + shortPj(r.pj), vals: { date: "", jours: r.jours, motif: "" },
    fields: [{ k: "date", l: "Nouvelle date de début", type: "date", req: true }, { k: "jours", l: "Nombre de jours ouvrés", type: "number" }, { k: "motif", l: "Message au chef de projet", type: "textarea" }],
    onSave: async v => { await A.put("resas", r.id, { ...noId(r), st: "proposee", prop: { date: v.date, jours: Math.max(1, Number(v.jours) || r.jours) }, motif: v.motif, rep: repNow() });
      notify("Proposition envoyée pour " + shortPj(r.pj) + " : à partir du " + fmtDs(v.date) + "."); return true; } });
  const delResa = async r => { if (!window.confirm("Supprimer la réservation " + shortPj(r.pj) + " " + period(r) + " ? Les jours posés pour elle seront libérés.")) return;
    for (const p of people) { const days = { ...(p.days || {}) }; let ch = false; Object.keys(days).forEach(d => { if (days[d] && days[d].resa === r.id) { delete days[d]; ch = true; } });
      if (ch) await A.put("equipe", p.id, { ...noId(p), days }); }
    await A.del("resas", r.id); notify("Réservation " + shortPj(r.pj) + " supprimée."); };

  const thE = tableTh({ bg: T.card }); /* v654 : en-tête commun (la variable locale masquait tableTh) */
  const tdR = { padding: "6px 8px", borderTop: "1px solid " + T.line, fontSize: FZF.sm, verticalAlign: "top", color: T.ink900 };
  const navBtn = { ...btn(""), minWidth: 32, minHeight: 32 };
  const weekSel = (val, set, opts, label) => <label style={{ fontSize: FZF.xs, color: T.ink700, display: "inline-flex", alignItems: "center", gap: 6 }}>{label}
    <select value={val} onChange={e => set(Number(e.target.value))} style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font }}>{opts.map(n => <option key={n} value={n}>{n} semaines</option>)}</select></label>;
  const dayHead = d => { const x = parseD(d); return <><span style={{ display: "block", fontWeight: 400 }}>{x.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</span>{fmtDs(d)}</>; };
  const exBanner = () => exMode && <div style={{ ...card(), borderStyle: "dashed", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
    <span style={{ fontSize: FZF.sm, color: T.ink700 }}><b>Exemple fictif.</b> Quatre techniciens inventés et des PJ PJ901 à PJ906 montrent le fonctionnement. Les modifications restent dans cette page et ne sont pas enregistrées.</span>
    {!readOnly && <button type="button" style={{ ...btn("primary"), marginLeft: "auto" }} onClick={() => { if (window.confirm("Quitter l'exemple et démarrer avec un calendrier vide ?")) { setExMode(false); setSel(null); } }}>Démarrer avec mon équipe</button>}</div>;
  const pjPicker = (value, onChange, label) => pjList.length ? <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, maxWidth: 260 }}>
      <option value="">Choisir le PJ…</option>{!exMode && projLoc.length ? <><optgroup label="Projets prod turbines">{projLoc.map(x => <option key={"l" + x} value={x}>{x}</option>)}</optgroup>
        {pjSite.length > 0 && <optgroup label="PJ du planning">{pjSite.map(x => <option key={x} value={x}>{x}</option>)}</optgroup>}</> : pjList.map(x => <option key={x} value={x}>{x}</option>)}</select>
    : <input aria-label={label} value={value} onChange={e => onChange(e.target.value)} placeholder="PJ479-1 - Client" style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 8px", fontFamily: T.font }} />;

  const renderEquipe = () => {
    const eqDays = rWorkdays(rAddCal(T0(), eqStart * 7), eqWeeks * 5), cl = clashes(RD), clashSet = new Set(cl.map(x => x.person + "|" + x.d));
    const inSel = (r, c) => sel && r >= Math.min(sel.a.r, sel.b.r) && r <= Math.max(sel.a.r, sel.b.r) && c >= Math.min(sel.a.c, sel.b.c) && c <= Math.max(sel.a.c, sel.b.c);
    const pending = [...resas.filter(r => r.st === "attente").map(r => ({ r, chg: false, at: r.at })), ...resas.filter(r => r.st === "acceptee" && r.chg && r.chg.st === "attente").map(r => ({ r, chg: true, at: r.chg.at }))]
      .sort((a, b) => (a.at || "").localeCompare(b.at || ""));
    const nSel = sel ? (Math.abs(sel.a.r - sel.b.r) + 1) * (Math.abs(sel.a.c - sel.b.c) + 1) : 0;
    return (<div style={{ display: "flex", flexDirection: "column", gap: 12, color: T.ink900 }}>
      {exBanner()}
      {cl.length > 0 && <div role="alert" style={{ ...card(), background: P.missing.bg, borderColor: P.missing.c, color: P.missing.ink, fontSize: FZF.sm }}>
        <b>{cl.length} conflit{cl.length > 1 ? "s" : ""} :</b> {cl.map(x => pName(x.person) + " le " + fmtDs(x.d) + " (" + x.pjs.map(shortPj).join(" et ") + ")").join(" ; ")}. Une personne ne peut pas être sur deux PJ le même jour : corrigez l'une des affectations.</div>}
      <section aria-label="À traiter" style={card()}>
        <H2 sub={pending.length ? pending.length + " demande" + (pending.length > 1 ? "s" : "") + ", la plus ancienne en premier" : "rien en attente"}>À traiter</H2>
        {pending.length === 0 ? <Muted>Aucune demande ni aucun changement en attente.</Muted> :
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}><thead><tr>
          {["Type", "PJ", "Dates", "Personnes", "Lieu", "Commentaire", "Auteur", ""].map(h => <th key={h} style={thE}>{h}</th>)}</tr></thead><tbody>
          {pending.map(({ r, chg }) => { const s = chg ? r.chg : r; return (<tr key={r.id + (chg ? "-chg" : "")}>
            <td style={tdR}>{chg ? <><b>Changement</b><div style={{ fontSize: FZF.xs, color: T.ink500 }}>actuel : {period(r)}, {r.personnes} pers.</div></> : <b>Demande</b>}</td>
            <td style={{ ...tdR, fontFamily: T.fontMono, whiteSpace: "nowrap" }}>{shortPj(r.pj)}</td>
            <td style={{ ...tdR, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{period(s)}</td>
            <td style={{ ...tdR, fontVariantNumeric: "tabular-nums" }}>{s.personnes}</td>
            <td style={tdR}>{s.voyage ? "Voyage" + (s.lieu ? " : " + s.lieu : "") : "Atelier"}</td>
            <td style={{ ...tdR, color: T.ink700 }}>{s.note || "—"}</td>
            <td style={{ ...tdR, fontSize: FZF.xs, color: T.ink500 }}>{s.by || "—"}<br />{s.at ? new Date(s.at).toLocaleDateString("fr-FR") : ""}</td>
            <td style={{ ...tdR, whiteSpace: "nowrap" }}>{readOnly ? null : <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" style={btn("primary")} onClick={() => openAccept(r, chg)}>Accepter</button>
              <button type="button" style={btn("danger")} onClick={() => openRefuse(r, chg)}>Refuser</button>
              {!chg && <button type="button" style={btn("")} onClick={() => openPropose(r)}>Proposer d'autres dates</button>}</span>}</td></tr>); })}
        </tbody></table></div>}
      </section>
      <section aria-label="Calendrier de l'équipe" style={card()}>
        <H2 sub="sélectionnez des cases (glisser, ou clic puis Maj + clic) pour poser un état" right={!readOnly && <button type="button" style={btn("")} onClick={() => openPerson(null)}>Ajouter une personne</button>}>Calendrier de l'équipe</H2>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
          <button type="button" style={navBtn} aria-label="Semaine précédente" onClick={() => { setEqStart(s => s - 1); setSel(null); }}>◀</button>
          <button type="button" style={navBtn} aria-label="Semaine suivante" onClick={() => { setEqStart(s => s + 1); setSel(null); }}>▶</button>
          {eqStart !== 0 && <button type="button" style={btn("")} onClick={() => { setEqStart(0); setSel(null); }}>Aujourd'hui</button>}
          {weekSel(eqWeeks, n => { setEqWeeks(n); setSel(null); }, [4, 6, 8], "Afficher")}
        </div>
        {!readOnly && people.length > 0 && <div role="toolbar" aria-label="États à poser sur la sélection" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", padding: 8, marginBottom: 8, border: "1px solid " + T.line, borderRadius: 10, background: T.surface, minHeight: 46, boxSizing: "border-box" }}>
          <span style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600 }}>{sel ? nSel + " case" + (nSel > 1 ? "s" : "") + " sélectionnée" + (nSel > 1 ? "s" : "") + " :" : "Sélectionnez des cases, puis choisissez un état :"}</span>
          {(() => { const sb = (k, l) => <button key={k} type="button" disabled={!sel} style={{ ...btn(""), opacity: sel ? 1 : 0.5 }} onClick={() => applyState(k, eqDays)}>{l}</button>;
            return [sb("dispo", "Disponible"), <span key="pjpick">{pjPicker(pjSel, setPjSel, "PJ pour la sélection")}</span>, sb("pj", "Pour un PJ"), sb("voyage", "Pour un PJ avec voyage"), sb("nondispo", "Non dispo"), sb("conge", "Congés")]; })()}
          {sel && <button type="button" style={{ ...btn(""), marginLeft: "auto" }} onClick={() => setSel(null)}>Annuler la sélection</button>}</div>}
        {people.length === 0 ? <Muted>Aucune personne dans le calendrier. Ajoutez les membres de l'équipe avec « Ajouter une personne ».</Muted> :
        <div style={{ overflowX: "auto", border: "1px solid " + T.line, borderRadius: 10, userSelect: "none" }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}><thead><tr>
            <th style={{ ...thE, position: "sticky", left: 0, zIndex: 2, minWidth: 170 }}>Personne</th>
            {eqDays.map((d, c) => <th key={d} style={{ ...thE, textAlign: "center", minWidth: 50, padding: "4px 2px", fontVariantNumeric: "tabular-nums", borderLeft: parseD(d).getDay() === 1 ? "2px solid " + T.line : "none" }}>{dayHead(d)}</th>)}</tr></thead>
            <tbody>{people.map((p, r) => (<tr key={p.id}>
              <th scope="row" style={{ ...tdR, position: "sticky", left: 0, zIndex: 1, background: T.card, textAlign: "left" }}>
                <button type="button" onClick={() => openPerson(p)} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", textAlign: "left", fontFamily: T.font, color: p.exclu ? T.ink500 : T.ink900, minHeight: 24 }}>
                  <b>{p.nom}</b><span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, fontWeight: 400 }}>{p.fonction || ""}{p.exclu ? (p.fonction ? ", " : "") + "hors ressources" : ""}</span></button></th>
              {eqDays.map((d, c) => { const x = cellOf(p, d, clashSet), on = inSel(r, c);
                return (<td key={d} style={{ padding: 2, borderTop: "1px solid " + T.line, borderLeft: parseD(d).getDay() === 1 ? "2px solid " + T.line : "none" }}>
                  <button type="button" disabled={readOnly} aria-pressed={!!on} aria-label={p.nom + ", " + parseD(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " : " + (x.k === "conflit" ? "conflit" : x.k === "hors" ? "hors ressources" : STATE_L[x.k] + (x.pj ? " " + shortPj(x.pj) : ""))}
                    title={x.k === "conflit" ? "Conflit : " + (cl.find(y => y.person === p.id && y.d === d) || { pjs: [] }).pjs.map(shortPj).join(" et ") : x.k === "hors" ? "Hors ressources" : STATE_L[x.k] + (x.pj ? " : " + x.pj : "")}
                    onMouseDown={e => { if (readOnly || e.button !== 0) return; e.preventDefault(); selDrag.current = true; setSel(s => (e.shiftKey && s ? { a: s.a, b: { r, c } } : { a: { r, c }, b: { r, c } })); }}
                    onMouseEnter={() => { if (selDrag.current) setSel(s => (s ? { a: s.a, b: { r, c } } : s)); }}
                    onClick={e => { if (e.detail === 0 && !readOnly) setSel(s => (e.shiftKey && s ? { a: s.a, b: { r, c } } : { a: { r, c }, b: { r, c } })); }}
                    style={{ width: "100%", minWidth: 46, minHeight: 34, borderRadius: 6, border: "1px solid " + T.line, fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, lineHeight: 1.15, cursor: readOnly ? "default" : "pointer", padding: "2px", ...cellStyle(x.k, P), outline: on ? "2px solid " + T.ink900 : "none", outlineOffset: -2 }}>{cellText(x)}</button></td>); })}
            </tr>))}</tbody></table></div>}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink700, marginTop: 8 }}>
          {[["dispo", "Disponible"], ["pj", "Pour un PJ (n° écrit)"], ["voyage", "Pour un PJ avec voyage"], ["nondispo", "Non dispo (pointillés)"], ["conge", "Congés (hachures)"], ["conflit", "Conflit"], ["hors", "Hors ressources"]].map(([k, l]) =>
            <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i aria-hidden="true" style={{ display: "inline-block", width: 18, height: 12, borderRadius: 3, border: "1px solid " + T.line, ...cellStyle(k, P) }} />{l}</span>)}
        </div>
      </section>
      <section aria-label="Règle des réservations" style={card()}>
        <H2 sub="enregistrée dès qu'elle change">Règle des réservations</H2>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
          <label style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600 }}>Taille d'une équipe<br />
            <select disabled={readOnly} value={rule.team} onChange={async e => { const r = { lockWeeks: Number(rule.lockWeeks) || 0, team: Number(e.target.value) }; await saveRule(r); notify("Règle enregistrée : équipe de " + r.team + " personne" + (r.team > 1 ? "s" : "") + "."); }}
              style={{ minHeight: 32, minWidth: 140, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font }}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} personne{n > 1 ? "s" : ""}</option>)}</select></label>
          <label style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600 }}>Délai minimum<br />
            <select disabled={readOnly} value={rule.lockWeeks} onChange={async e => { const r = { team: Number(rule.team) || 1, lockWeeks: Number(e.target.value) }; await saveRule(r); notify("Règle enregistrée : réservations fermées pendant " + r.lockWeeks + " semaine" + (r.lockWeeks > 1 ? "s" : "") + "."); }}
              style={{ minHeight: 32, minWidth: 140, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font }}>{[0, 1, 2, 3, 4, 6, 8, 10, 12].map(n => <option key={n} value={n}>{n} semaine{n > 1 ? "s" : ""}</option>)}</select></label>
        </div>
        <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>Capacité d'un jour = personnes dans les ressources et « Disponible » ce jour-là. Libre : au moins {rule.team} personne{rule.team > 1 ? "s" : ""} disponible{rule.team > 1 ? "s" : ""} ; sous réserve : moins ; complet : personne. Une demande en attente prend son nombre de personnes. Réservations fermées avant le {fmtDs(resaLockDate(RD, today0()))}.</div>
      </section>
      <section aria-label="Projets prod turbines" style={card()}>
        <H2 sub={projLoc.length ? projLoc.length + " projet" + (projLoc.length > 1 ? "s" : "") : "aucun pour l'instant"}>Projets prod turbines</H2>
        <div style={{ fontSize: FZF.xs, color: T.ink500, marginBottom: 8 }}>Projets propres à la production turbines, proposés en tête de la liste des PJ du calendrier et des demandes, avant les PJ du planning. Commencez par le numéro s'il y en a un, par exemple « PJ490 - Banc d'essai ».</div>
        {!readOnly && (() => { const addProj = async () => { const v = projNew.trim().replace(/\s+/g, " ");
            if (!v) return; if (projLoc.some(x => x.toLowerCase() === v.toLowerCase()) || (pjs || []).some(x => x.toLowerCase() === v.toLowerCase())) { notify("« " + v + " » est déjà dans la liste.", true); return; }
            const list = [...projLoc, v].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
            if (await A.setParams({ ...((doc && doc.params) || {}), projets: list })) { setProjNew(""); notify("Projet ajouté : " + v + "."); } };
          // Pas de <form> : l'aperçu de Claude bloque l'envoi des formulaires. Entrée dans le champ ou le bouton ajoutent le projet.
          return (<div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
          <input aria-label="Nouveau projet prod turbines" value={projNew} onChange={e => setProjNew(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addProj(); } }} placeholder="PJ490 - Banc d'essai" maxLength={80}
            style={{ minHeight: 32, flex: "1 1 240px", maxWidth: 420, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 10px", fontFamily: T.font, fontSize: FZF.sm }} />
          <button type="button" style={btn("primary")} disabled={!projNew.trim()} onClick={addProj}>Ajouter</button></div>); })()}
        {projLoc.length === 0 ? <Muted>Aucun projet propre à la production turbines. Les listes ne proposent que les PJ du planning.</Muted> :
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{projLoc.map(x => { const used = resas.filter(r => r.pj === x).length + people.reduce((n, p) => n + Object.values(p.days || {}).filter(d => d && d.pj === x).length, 0);
          return (<li key={x} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
            <span style={{ fontFamily: T.fontMono, fontSize: FZF.sm, color: T.ink900, flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere" }}>{x}</span>
            <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{used ? "utilisé " + used + " fois" : "pas encore utilisé"}</span>
            {!readOnly && <button type="button" style={btn("")} aria-label={"Retirer le projet " + x} onClick={async () => {
              if (used && !window.confirm("Retirer « " + x + " » de la liste ? Les " + used + " jour(s) et réservation(s) déjà posés le gardent, seule la liste change.")) return;
              if (await A.setParams({ ...((doc && doc.params) || {}), projets: projLoc.filter(y => y !== x) })) notify("Projet retiré de la liste : " + x + "."); }}>Retirer</button>}
          </li>); })}</ul>}
      </section>
      <section aria-label="Toutes les réservations" style={card()}>
        <H2 sub={resas.length + " au total"}>Toutes les réservations</H2>
        {resas.length === 0 ? <Muted>Aucune réservation.</Muted> :
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}><thead><tr>
          {["PJ", "Dates", "Personnes", "Lieu", "Statut", "Affectées", ""].map(h => <th key={h} style={thE}>{h}</th>)}</tr></thead><tbody>
          {resas.slice().sort((a, b) => (a.date || "").localeCompare(b.date || "")).map(r => <tr key={r.id}>
            <td style={{ ...tdR, fontFamily: T.fontMono }}>{shortPj(r.pj)}</td><td style={{ ...tdR, whiteSpace: "nowrap" }}>{period(r)}</td><td style={tdR}>{r.personnes}</td>
            <td style={tdR}>{r.voyage ? "Voyage" + (r.lieu ? " : " + r.lieu : "") : "Atelier"}</td>
            <td style={tdR}>{stChip(r.st)}{r.chg && r.chg.st === "attente" ? <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 2 }}>changement en attente</div> : null}{r.motif ? <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 2 }}>{r.motif}</div> : null}</td>
            <td style={{ ...tdR, fontSize: FZF.xs }}>{(r.who || []).map(pName).join(", ") || "—"}</td>
            <td style={{ ...tdR, textAlign: "right" }}>{!readOnly && <button type="button" style={btn("danger")} onClick={() => delResa(r)}>Supprimer</button>}</td></tr>)}
        </tbody></table></div>}
      </section>
    </div>);
  };

  const renderCdp = () => {
    const td0 = today0(), all = resaDays(RD, td0, (cdpStart + cdpWeeks) * 5 + 5), startD = iso(nextWork(rAddCal(T0(), cdpStart * 7)));
    const win = all.filter(x => x.d >= startD).slice(0, cdpWeeks * 5), lockD = resaLockDate(RD, td0);
    const chk = dem.date ? resaCheck(RD, dem, td0) : null, msg = chk ? resaExplain(chk, RD, td0) : "";
    const box = (style, text) => <div role="status" style={{ ...style, borderRadius: 10, padding: "8px 10px", fontSize: FZF.sm, marginTop: 8 }}>{text}</div>;
    const inp = { minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 8px", fontFamily: T.font, fontSize: FZF.sm, boxSizing: "border-box" };
    const lab = (l, el) => <label style={{ fontSize: FZF.xs, color: T.ink700, fontWeight: 600, display: "flex", flexDirection: "column", gap: 3 }}>{l}{el}</label>;
    const cdpCell = x => { const pend = x.pend.length > 0;
      const base = x.state === "lock" ? { background: T.surfaceAlt, color: T.ink300 } : x.state === "full" ? { background: P.missing.bg, color: P.missing.ink, border: "1px solid " + P.missing.c }
        : x.state === "some" ? { background: P.wait.bg, color: P.wait.ink, border: "1px dashed " + P.wait.c } : { background: P.dispo.bg, color: P.dispo.ink };
      return { ...base, ...(pend ? { background: rHatch(P.carter.c) + "," + (base.background || T.card) } : {}) }; };
    const submit = async () => { if (!chk || !chk.ok) return; if (!dem.pj) { notify("Choisissez le PJ.", true); return; }
      const id = newId(), r = { pj: dem.pj, date: dem.date, jours: Number(dem.jours) || 1, personnes: Number(dem.personnes) || rule.team, voyage: !!dem.voyage, lieu: dem.voyage ? dem.lieu : "", note: dem.note, by: dem.by || "Chef de projet", at: nowIso(), st: "attente", motif: "", prop: null, who: [], rep: null, chg: null };
      await A.put("resas", id, r); setDem(d => ({ ...d, date: "", note: "" }));
      notify("Demande envoyée pour " + shortPj(r.pj) + " " + period(r) + " : en attente de l'accord du responsable."); };
    const openChange = r => setForm({ title: "Demander un changement pour " + shortPj(r.pj), vals: { date: r.date, jours: r.jours, personnes: r.personnes, voyage: r.voyage ? "oui" : "", lieu: r.lieu || "", note: "" },
      fields: [{ k: "date", l: "Date de début", type: "date", req: true }, { k: "jours", l: "Nombre de jours ouvrés", type: "number" }, { k: "personnes", l: "Nombre de personnes", type: "number" },
        { k: "voyage", l: "Voyage", type: "select", opts: [["", "Sans voyage (à l'atelier)"], ["oui", "Avec voyage"]] }, { k: "lieu", l: "Lieu ou pays", show: v => v.voyage === "oui" }, { k: "note", l: "Commentaire", type: "textarea", req: true }],
      onSave: async v => { const c = { date: v.date, jours: Math.max(1, Number(v.jours) || 1), personnes: Math.max(1, Number(v.personnes) || 1) }, k2 = resaCheck(RD, { ...c, id: r.id }, td0);
        if (!k2.ok) { notify("Changement non envoyé. " + resaExplain(k2, RD, td0), true); return false; }
        await A.put("resas", r.id, { ...noId(r), chg: { ...c, voyage: v.voyage === "oui", lieu: v.voyage === "oui" ? v.lieu : "", note: v.note, by: r.by || "Chef de projet", at: nowIso(), st: "attente", motif: "" } });
        notify("Changement demandé pour " + shortPj(r.pj) + " : la réservation actuelle reste en place jusqu'à la réponse."); return true; } });
    const takeProp = async r => { const k2 = resaCheck(RD, { date: r.prop.date, jours: r.prop.jours, personnes: r.personnes, id: r.id }, td0);
      if (!k2.ok) { notify("Ces dates ne sont plus disponibles. " + resaExplain(k2, RD, td0), true); return; }
      await A.put("resas", r.id, { ...noId(r), date: r.prop.date, jours: r.prop.jours, st: "attente", prop: null, at: nowIso() }); notify("Dates proposées reprises : la demande est de nouveau en attente."); };
    const cancel = async r => { if (!window.confirm("Annuler la demande " + shortPj(r.pj) + " " + period(r) + " ?")) return; await A.del("resas", r.id); notify("Demande " + shortPj(r.pj) + " annulée."); };
    const legend = [["Réservé", { background: P.dispo.bg, color: P.dispo.ink }, "PJ901"], ["Possible sous réserve", { background: P.wait.bg, color: P.wait.ink, border: "1px dashed " + P.wait.c }, "+"], ["Libre", { background: P.dispo.bg, color: P.dispo.ink }, "+"],
      ["Complet", { background: P.missing.bg, color: P.missing.ink }, "×"], ["Fermé", { background: T.surfaceAlt, color: T.ink300 }, ""], ["En attente", { background: rHatch(P.carter.c) + "," + T.card, color: T.ink900 }, ""]];
    return (<div style={{ display: "flex", flexDirection: "column", gap: 12, color: T.ink900 }}>
      {exBanner()}
      <div style={{ fontSize: FZF.sm, color: T.ink700 }}>Aperçu exact de ce que voit un chef de projet depuis la fiche de son PJ : une seule ligne, sans le nom des personnes.</div>
      <section aria-label="Disponibilité de la production turbines" style={card()}>
        <H2 sub={"réservations ouvertes à partir du " + fmtDs(lockD) + " (délai minimum de " + rule.lockWeeks + " semaine" + (rule.lockWeeks > 1 ? "s" : "") + ")"}>Production turbines</H2>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
          <button type="button" style={navBtn} aria-label="Semaine précédente" disabled={cdpStart <= 0} onClick={() => setCdpStart(s => Math.max(0, s - 1))}>◀</button>
          <button type="button" style={navBtn} aria-label="Semaine suivante" onClick={() => setCdpStart(s => s + 1)}>▶</button>
          {weekSel(cdpWeeks, setCdpWeeks, [8, 10, 12], "Afficher")}
        </div>
        <div style={{ overflowX: "auto", border: "1px solid " + T.line, borderRadius: 10 }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}><thead><tr>
            <th style={{ ...thE, position: "sticky", left: 0, zIndex: 2, minWidth: 140 }}>Ressource</th>
            {win.map(x => <th key={x.d} style={{ ...thE, textAlign: "center", minWidth: 54, padding: "4px 2px", fontVariantNumeric: "tabular-nums", borderLeft: parseD(x.d).getDay() === 1 ? "2px solid " + T.line : "none" }}>{dayHead(x.d)}</th>)}</tr></thead>
            <tbody><tr><th scope="row" style={{ ...tdR, position: "sticky", left: 0, background: T.card, textAlign: "left" }}><b>Production turbines</b></th>
              {win.map(x => { const label = x.state === "lock" ? "fermé, ouvre le " + fmtDs(lockD) : x.state === "full" ? "complet" : x.state === "some" ? "possible sous réserve" : "libre";
                return (<td key={x.d} style={{ padding: 2, borderTop: "1px solid " + T.line, borderLeft: parseD(x.d).getDay() === 1 ? "2px solid " + T.line : "none" }}>
                  <div title={label + (x.pjs.length ? " ; réservé : " + x.pjs.map(shortPj).join(", ") : "") + (x.pend.length ? " ; en attente : " + x.pend.map(p => shortPj(p.pj)).join(", ") : "")}
                    style={{ minHeight: 58, borderRadius: 6, border: "1px solid " + T.line, ...cdpCell(x), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, fontSize: 12, fontWeight: 600, textAlign: "center", padding: 2, boxSizing: "border-box" }}>
                    {x.pjs.map(pj => <span key={pj} style={{ fontFamily: T.fontMono }}>{shortPj(pj)}</span>)}
                    {x.pend.length > 0 && <span style={{ background: T.card, color: T.ink900, borderRadius: 4, padding: "0 3px" }}>en attente</span>}
                    {x.state === "lock" ? <span>fermé</span> : x.state === "full" ? <span>Complet</span>
                      : <button type="button" aria-label={"Demander à partir du " + fmtDs(x.d) + (x.state === "some" ? " (sous réserve)" : "")} onClick={() => setDem(d => ({ ...d, date: x.d }))}
                          style={{ minWidth: 24, minHeight: 24, borderRadius: 6, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>+</button>}
                    {x.state === "some" && <span style={{ fontWeight: 400 }}>sous réserve</span>}
                  </div></td>); })}</tr></tbody></table></div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink700, marginTop: 8 }}>
          {legend.map(([l, s, txt]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30, height: 16, borderRadius: 3, border: "1px solid " + T.line, fontStyle: "normal", fontSize: 9, fontWeight: 600, fontFamily: T.fontMono, ...s }}>{txt}</i>{l}</span>)}
        </div>
      </section>
      <section aria-label="Nouvelle demande" style={card()}>
        <H2 sub="vérifiée avant l'envoi">Nouvelle demande</H2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10, alignItems: "end" }}>
          {lab("PJ", pjPicker(dem.pj, v => setDem(d => ({ ...d, pj: v })), "PJ de la demande"))}
          {lab("Date de début", <input type="date" value={dem.date} onChange={e => setDem(d => ({ ...d, date: e.target.value }))} style={inp} />)}
          {lab("Jours ouvrés", <input type="number" min={1} value={dem.jours} onChange={e => setDem(d => ({ ...d, jours: e.target.value }))} style={{ ...inp, fontVariantNumeric: "tabular-nums" }} />)}
          {lab("Personnes", <input type="number" min={1} value={dem.personnes} onChange={e => setDem(d => ({ ...d, personnes: e.target.value }))} style={{ ...inp, fontVariantNumeric: "tabular-nums" }} />)}
          {lab("Voyage", <select value={dem.voyage ? "oui" : ""} onChange={e => setDem(d => ({ ...d, voyage: e.target.value === "oui" }))} style={inp}><option value="">Sans voyage (atelier)</option><option value="oui">Avec voyage</option></select>)}
          {dem.voyage && lab("Lieu ou pays", <input value={dem.lieu} onChange={e => setDem(d => ({ ...d, lieu: e.target.value }))} style={inp} />)}
          {lab("Auteur", <input value={dem.by} placeholder="Nom du chef de projet" onChange={e => setDem(d => ({ ...d, by: e.target.value }))} style={inp} />)}
        </div>
        <div style={{ marginTop: 10 }}>{lab("Commentaire", <textarea value={dem.note} onChange={e => setDem(d => ({ ...d, note: e.target.value }))} rows={2} style={{ ...inp, padding: 8, resize: "vertical", width: "100%" }} />)}</div>
        {!chk ? <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>Choisissez une date, ou cliquez sur « + » dans la ligne ci-dessus.</div>
          : box(!chk.ok ? { background: P.missing.bg, color: P.missing.ink, border: "1px solid " + P.missing.c } : chk.some.length ? { background: P.wait.bg, color: P.wait.ink, border: "1px dashed " + P.wait.c } : { background: P.dispo.bg, color: P.dispo.ink, border: "1px solid " + T.line },
            (!chk.ok ? "Demande non envoyée. " : "") + msg)}
        <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
          <button type="button" style={{ ...btn("primary"), opacity: chk && chk.ok && dem.pj ? 1 : 0.5 }} disabled={!chk || !chk.ok || !dem.pj} onClick={submit}>Envoyer la demande</button></div>
      </section>
      <section aria-label="Réservations des chefs de projet" style={card()}>
        <H2 sub="le chef de projet retrouve ses demandes ici">Réservations</H2>
        {resas.length === 0 ? <Muted>Aucune demande.</Muted> :
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>{resas.slice().sort((a, b) => (a.date || "").localeCompare(b.date || "")).map(r => (
          <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "8px 0", borderTop: "1px solid " + T.line, fontSize: FZF.sm }}>
            <b style={{ fontFamily: T.fontMono, minWidth: 64 }}>{shortPj(r.pj)}</b>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{period(r)}, {r.personnes} pers., {r.voyage ? "voyage" + (r.lieu ? " (" + r.lieu + ")" : "") : "atelier"}</span>
            {stChip(r.st)}
            {r.st === "refusee" && r.motif ? <span style={{ color: T.ink700 }}>Motif : {r.motif}</span> : null}
            {r.st === "proposee" && r.prop ? <span style={{ color: T.ink700 }}>Proposition : à partir du {fmtDs(r.prop.date)}, {r.prop.jours} j{r.motif ? " — " + r.motif : ""}</span> : null}
            {r.st === "acceptee" && r.chg ? <span style={{ color: T.ink700 }}>Changement {RST[r.chg.st] || r.chg.st} : {period(r.chg)}, {r.chg.personnes} pers.{r.chg.st === "refusee" && r.chg.motif ? " — " + r.chg.motif : ""}</span> : null}
            <span style={{ marginLeft: "auto", display: "inline-flex", gap: 6 }}>
              {r.st === "acceptee" && !(r.chg && r.chg.st === "attente") && <button type="button" style={btn("")} onClick={() => openChange(r)}>Demander un changement</button>}
              {r.st === "proposee" && r.prop && <button type="button" style={btn("")} onClick={() => takeProp(r)}>Reprendre ces dates</button>}
              {(r.st === "attente" || r.st === "proposee") && <button type="button" style={btn("danger")} onClick={() => cancel(r)}>Annuler la demande</button>}
            </span></div>))}</div>}
      </section>
    </div>);
  };

  return (<div style={{ fontFamily: T.font }}>
    <PageHead title="Production turbines" accent={P.carter.c} sub={new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " · turbines " + gammeL(gamme) + (readOnly ? " · lecture seule" : "")} />
    <div role="group" aria-label="Gamme de turbines" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
      <span style={{ fontSize: FZF.sm, color: T.ink700, fontWeight: 600 }}>Gamme</span>
      <div style={{ display: "inline-flex", gap: 2, background: T.surfaceAlt, borderRadius: 8, padding: 2 }}>
        {GAMMES.map(([g, l]) => <button key={g} type="button" aria-pressed={gamme === g} onClick={() => { setGamme(g); setPd(null); }}
          style={{ border: "none", padding: "4px 12px", minHeight: 30, borderRadius: 6, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: gamme === g ? 600 : 500, display: "inline-flex", alignItems: "center", gap: 6, background: gamme === g ? T.card : "transparent", color: gamme === g ? T.ink900 : T.ink500, boxShadow: gamme === g ? "0 0 0 1px " + T.line : "none" }}>{gamme === g && <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 3, background: T.ink900 }} />}Turbines {l}</button>)}
      </div>
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Accueil, planning, stocks et gamme sont propres à chaque gamme.</span>
      {!readOnly && undoRef.current.stack.length > 0 && <button type="button" onClick={undoLast} title="Annuler la dernière opération (Ctrl+Z)"
        aria-label={"Annuler la dernière opération : " + undoLabel(undoRef.current.stack[undoRef.current.stack.length - 1])}
        style={{ ...btn(""), marginLeft: "auto", minHeight: 30, maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Annuler : {undoLabel(undoRef.current.stack[undoRef.current.stack.length - 1])}</button>}
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 12, borderBottom: "1px solid " + T.line, marginBottom: 12 }}>
    <div role="tablist" aria-label="Sous-pages Production turbines" style={{ display: "flex", gap: 18, overflowX: "auto", flex: 1, minWidth: 0, marginBottom: -1 }}>
      {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ flexShrink: 0, border: "none", background: "transparent", padding: "8px 0", borderBottom: "2px solid " + (tab === k ? T.ink900 : "transparent"), color: tab === k ? T.ink900 : T.ink500, fontWeight: tab === k ? 600 : 500, fontSize: FZF.sm, cursor: "pointer", fontFamily: T.font, whiteSpace: "nowrap", minHeight: 32 }}>{l}</button>)}
    </div>
    {(tab === "accueil" || tab === "planning" || tab === "stocks") && <button type="button" aria-pressed={arrange} onClick={() => setArrange(a => !a)} style={{ flexShrink: 0, border: "none", background: "transparent", padding: "8px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, color: T.ink700, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 4 }}>{arrange ? "Terminer" : "Modifier la page"}</button>}
    </div>
    <div key={tab} className="enogia-view-in">
      {tab === "accueil" && renderHome()}
      {tab === "planning" && renderPlanning()}
      {tab === "stocks" && renderStocks()}
      {tab === "parametres" && renderParams()}
      {tab === "equipe" && renderEquipe()}
      {tab === "cdp" && renderCdp()}
    </div>
    {form && <FormDialog {...form} readOnly={readOnly} notify={notify} onClose={() => setForm(null)} />}
    {vibT && <VibDialog t={{ ...vibT, ...(((doc && doc.turbines) || {})[vibT.id] || {}), id: vibT.id }} gamme={gammeOf(vibT)} readOnly={readOnly} notify={notify} onClose={() => setVibT(null)}
      onSave={vib => put("turbines", vibT.id, { ...(((doc && doc.turbines) || {})[vibT.id] || vibT), vib })} />}
    {drag && drag.x != null && <div aria-hidden="true" style={{ position: "fixed", left: drag.x + 12, top: drag.y + 12, zIndex: 10020, pointerEvents: "none", background: T.ink900, color: T.card, borderRadius: 8, padding: "3px 8px", fontSize: 12, fontWeight: 600, fontFamily: T.fontMono, boxShadow: T.shadowLg }}>{itemName(drag.kind, itemOf(drag.kind, drag.id))}{drag.target ? " → " + M.lbl(drag.target) : ""}</div>}
    {toast && <div role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: "calc(var(--e-bottom-safe, 0px) + 24px)", transform: "translateX(-50%)", zIndex: 10030, background: toast.err ? T.redFill : T.ink900, color: toast.err ? "#fff" : T.card, borderRadius: 12, padding: "8px 14px", fontSize: FZF.sm, fontWeight: 600, boxShadow: T.shadowLg, maxWidth: "min(560px,92vw)" }}><NavIcon name={toast.err ? "warning" : "check"} size={14} /> {toast.msg}
      {toast.undo && !readOnly && <button type="button" onClick={() => { setToast(null); undoLast(); }} style={{ marginLeft: 10, minHeight: 26, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.card, background: "transparent", color: T.card, fontWeight: 600, cursor: "pointer", fontFamily: T.font, fontSize: FZF.xs }}>Annuler</button>}</div>}
  </div>);
}
// ===== FIN PAGE =====
