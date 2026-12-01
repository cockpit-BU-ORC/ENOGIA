// v637 (demandé : « crée-moi un kit pour le responsable RH pour la gestion des onboarding RH ; il utilise Claude aussi de son côté ») : page
// « Onboarding RH » — arrivées (fiche de chaque personne, avancement de son parcours), parcours d'intégration type (tâches par phase,
// responsable, échéance par rapport à l'arrivée) et réglages. Données : document Firestore planning/onboarding (préfixe beta_ en bêta),
// lu et modifié par le propriétaire et les adresses de sa liste « access » seulement (données personnelles RH).
// La partie entre les repères DÉBUT PAGE / FIN PAGE est échangée avec le Claude du responsable RH (npm run kit:onboarding /
// npm run import:onboarding) : elle n'importe que React, le thème, PageHead et NavIcon, et n'écrit que par « api ».
import React, { useEffect, useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";

// ===== DÉBUT PAGE (kit Onboarding RH : tout ce qui suit jusqu’à FIN PAGE est échangé avec le Claude du responsable RH — scripts/onboarding-kit.js / onboarding-import.js) =====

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
function FTh({ label, col, fc, style, nofilter }) {
  const on = fc.canSort(col) && fc.sort.col === col && fc.sort.dir;
  return <th style={style} aria-sort={fc.canSort(col) ? (on ? (fc.sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined}><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
    {fc.canSort(col) ? <button type="button" onClick={() => fc.setSort(col)} title={"Trier par « " + label + " » (encore un clic : l'autre sens)"} style={{ border: "none", background: "transparent", padding: 0, font: "inherit", color: on ? T.ink900 : "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, minHeight: 24, position: "relative" }}>
      {label}<span aria-hidden="true" style={{ fontSize: 12, opacity: on ? 1 : 0.45 }}>{on ? (fc.sort.dir === "asc" ? "↑" : "↓") : "↕"}</span></button> : label}
    {!nofilter && <FBtn label={label} col={col} fc={fc} bare />}</span></th>;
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
/* ---------- Modèle de données (document planning/onboarding ; préfixe beta_ en bêta) ----------
   arrivees { [id]: { nom, poste, service, contrat, arrivee, manager, parrain, note, done, na, creeLe, creePar } }
            arrivee = date d'arrivée AAAA-MM-JJ ; contrat = un id de CONTRATS ;
            done = { [id de tâche]: { at: date ISO, by: nom } } (tâche faite) ; na = { [id de tâche]: true } (non concernée pour cette arrivée)
   taches   { [id]: { l, phase, resp, j, ordre, note } }   modèle de parcours commun à toutes les arrivées ;
            phase = un id de PHASES ; resp = un id de RESPONSABLES ; j = échéance en jours par rapport à l'arrivée (− avant, 0 = jour J, + après) ;
            ordre = rang dans la phase. Tant que la collection est vide, le parcours de départ (PARCOURS_DEPART) s'affiche et s'enregistre
            au premier changement.
   params   { alerteJ }   alerteJ = nombre de jours avant l'échéance où une tâche passe « bientôt » (défaut 7)
   access   [ e-mails ]   qui voit et modifie la page (en plus du propriétaire) : réglé par le site, jamais écrit par la page
   Échéance d'une tâche = arrivée + j jours (calendaires). Rien de calculé n'est enregistré. */
export const EMPTY_ONB = { arrivees: {}, taches: {}, params: { alerteJ: 7 }, access: [] };
export const PHASES = [["avant", "Avant l'arrivée"], ["j1", "Premier jour"], ["s1", "Première semaine"], ["m1", "Premier mois"], ["essai", "Fin de période d'essai"]];
export const RESPONSABLES = [["rh", "RH"], ["manager", "Manager"], ["it", "Informatique"], ["sg", "Services généraux"], ["parrain", "Parrain ou marraine"]];
export const CONTRATS = [["cdi", "CDI"], ["cdd", "CDD"], ["alternance", "Alternance"], ["stage", "Stage"], ["interim", "Intérim"]];
const RESP_LABEL = Object.fromEntries(RESPONSABLES), CT_LABEL = Object.fromEntries(CONTRATS);
// parcours de départ, à adapter dans l'onglet Parcours
export const PARCOURS_DEPART = [
  ["t01", "avant", "rh", -15, "Contrat signé et DPAE faite"], ["t02", "avant", "rh", -10, "Visite médicale d'embauche programmée"],
  ["t03", "avant", "it", -5, "Compte Google et ordinateur prêts"], ["t04", "avant", "sg", -5, "Badge, vestiaire et EPI prêts"],
  ["t05", "avant", "manager", -3, "Parrain ou marraine désigné"], ["t06", "j1", "manager", 0, "Accueil et présentation de l'équipe"],
  ["t07", "j1", "rh", 0, "Livret d'accueil remis, documents administratifs"], ["t08", "j1", "sg", 0, "Accueil sécurité et visite du site"],
  ["t09", "s1", "manager", 5, "Formations au poste planifiées"], ["t10", "s1", "parrain", 5, "Point de fin de première semaine"],
  ["t11", "m1", "manager", 30, "Entretien de fin de premier mois"], ["t12", "essai", "rh", 60, "Entretien de fin de période d'essai"],
].map(([id, phase, resp, j, l], i) => ({ id, l, phase, resp, j, ordre: i }));

const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const todayIso = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
const fd = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(2, 4) : "—");
const newId = () => "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

// liste des tâches du parcours, triée par phase puis rang (parcours de départ tant que rien n'est enregistré)
export function tachesOf(doc) {
  const T0 = Object.entries((doc && doc.taches) || {}).map(([id, t]) => ({ ...t, id }));
  const L = T0.length ? T0 : PARCOURS_DEPART, ph = id => { const i = PHASES.findIndex(p => p[0] === id); return i < 0 ? 99 : i; };
  return [...L].sort((a, b) => ph(a.phase) - ph(b.phase) || (a.ordre || 0) - (b.ordre || 0) || String(a.l).localeCompare(String(b.l), "fr"));
}
// échéance et état d'une tâche pour une arrivée : fait, nc (non concernée), retard, bientot, afaire, sansdate
export function tacheState(a, t, today = todayIso(), alerteJ = 7) {
  const done = (a.done || {})[t.id], ech = okDate(a.arrivee) ? addDays(a.arrivee, Number(t.j) || 0) : "";
  if ((a.na || {})[t.id]) return { st: "nc", ech, done: null };
  if (done) return { st: "fait", ech, done };
  if (!ech) return { st: "sansdate", ech, done: null };
  const k = daysBetween(today, ech);
  return { st: k < 0 ? "retard" : k <= alerteJ ? "bientot" : "afaire", ech, done: null, k };
}
// avancement d'une arrivée : tâches comptées (hors non concernées), faites, en retard, prochaine tâche à faire
export function etatArrivee(a, taches, today = todayIso(), alerteJ = 7) {
  const L = taches.map(t => ({ t, ...tacheState(a, t, today, alerteJ) })).filter(x => x.st !== "nc");
  const faits = L.filter(x => x.st === "fait").length, retard = L.filter(x => x.st === "retard").length;
  const next = L.filter(x => x.st !== "fait").sort((x, y) => String(x.ech || "9").localeCompare(String(y.ech || "9")))[0] || null;
  const fini = L.length > 0 && faits === L.length;
  return { total: L.length, faits, retard, next, fini, pct: L.length ? Math.round(faits * 100 / L.length) : 0 };
}

const TABS = [["arrivees", "Arrivées"], ["parcours", "Parcours"], ["reglages", "Réglages"]];
const ST_TONE = { fait: "ok", retard: "bad", bientot: "warn", afaire: "", sansdate: "", nc: "" };
const ST_TXT = { fait: "Fait", retard: "En retard", bientot: "Bientôt", afaire: "À faire", sansdate: "Sans date", nc: "Non concernée" };
const pill = tone => ({ display: "inline-flex", alignItems: "center", gap: 4, borderRadius: 999, padding: "2px 8px", fontSize: FZF.xs, fontWeight: 500, whiteSpace: "nowrap",
  background: tone === "bad" ? T.red100 : tone === "warn" ? T.amber100 : tone === "ok" ? T.emerald100 : T.surfaceAlt, color: tone === "bad" ? T.red600 : tone === "warn" ? T.amber600 : tone === "ok" ? T.emerald600 : T.ink700 });
const tableTh = (o = {}) => ({ textAlign: o.num ? "right" : "left", fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", verticalAlign: "bottom", background: T.card, ...(o.sticky ? { position: "sticky", top: 0, zIndex: 1 } : null) });
const tdS = (o = {}) => ({ padding: "6px 8px", borderBottom: "1px solid " + T.line, fontSize: FZF.sm, color: T.ink900, height: 36, verticalAlign: "middle", textAlign: o.num ? "right" : "left", fontVariantNumeric: "tabular-nums" });
const card = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 14, minWidth: 0 });
const bt = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.ink900 : kind === "ghost" ? "transparent" : T.card,
  color: kind === "pri" ? T.card : kind === "danger" ? T.red600 : T.ink900, borderRadius: 8, padding: "6px 12px", minHeight: 32, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", fontFamily: T.font });
const inp = () => ({ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, padding: "6px 8px", minHeight: 32, boxSizing: "border-box", width: "100%" });
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: FZF.xs, color: T.ink500, minWidth: 0 };

function Bar({ pct, tone }) {
  return <span aria-hidden="true" style={{ display: "inline-block", width: 90, height: 6, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", verticalAlign: "middle" }}>
    <span style={{ display: "block", height: "100%", width: pct + "%", background: tone === "bad" ? T.red600 : tone === "ok" ? T.emerald600 : T.teal600 }} /></span>;
}
function Kpi({ l, v, tone, sub }) {
  return <div style={card()}><div style={{ fontSize: 12, color: T.ink500 }}>{l}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, fontVariantNumeric: "tabular-nums", color: tone === "bad" ? T.red600 : tone === "ok" ? T.emerald600 : T.ink900 }}>{v}</div>
    {sub && <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{sub}</div>}</div>;
}

// fiche d'une arrivée : identité (modifiable) et parcours tâche par tâche
function Fiche({ a, taches, alerteJ, canEdit, me, api, onBack }) {
  const [f, setF] = useState(a), [sure, setSure] = useState(false);
  useEffect(() => { setF(a); }, [a]);
  const save = async patch => { const n = { ...a, ...patch }; delete n.id; await api.put("arrivees", a.id, n); };
  const field = (k, l, type = "text", opts) => <label style={lab}>{l}
    {opts ? <select value={f[k] || ""} disabled={!canEdit} onChange={e => { setF({ ...f, [k]: e.target.value }); save({ [k]: e.target.value }); }} style={inp()}><option value="">—</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      : <input type={type} value={f[k] || ""} readOnly={!canEdit} onChange={e => setF({ ...f, [k]: e.target.value })} onBlur={e => { if ((a[k] || "") !== e.target.value) save({ [k]: e.target.value }); }} style={inp()} />}</label>;
  const toggle = t => { const d = { ...(a.done || {}) }; if (d[t.id]) delete d[t.id]; else d[t.id] = { at: new Date().toISOString(), by: me || "" }; save({ done: d }); };
  const toggleNa = t => { const n = { ...(a.na || {}) }; if (n[t.id]) delete n[t.id]; else n[t.id] = true; save({ na: n }); };
  const e = etatArrivee(a, taches, todayIso(), alerteJ);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" onClick={onBack} style={bt("ghost")}>← Toutes les arrivées</button>
      <b style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500 }}>{a.nom || "Sans nom"}</b>
      <span style={pill(e.fini ? "ok" : e.retard ? "bad" : "")}>{e.faits} / {e.total} tâches{e.retard ? " · " + e.retard + " en retard" : ""}</span>
      <span style={{ flex: 1 }} />
      {canEdit && (sure ? <><span style={{ fontSize: FZF.sm, color: T.red600 }}>Supprimer cette arrivée et son suivi ?</span>
        <button type="button" onClick={async () => { await api.del("arrivees", a.id); onBack(); }} style={bt("danger")}>Supprimer</button>
        <button type="button" onClick={() => setSure(false)} style={bt()}>Garder</button></>
        : <button type="button" onClick={() => setSure(true)} style={bt("danger")}>Supprimer l'arrivée</button>)}
    </div>
    <div style={{ ...card(), display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
      {field("nom", "Nom et prénom")}{field("poste", "Poste")}{field("service", "Service")}{field("contrat", "Contrat", "text", CONTRATS)}
      {field("arrivee", "Date d'arrivée", "date")}{field("manager", "Manager")}{field("parrain", "Parrain ou marraine")}{field("note", "Note")}
    </div>
    {PHASES.map(([ph, phl]) => { const L = taches.filter(t => t.phase === ph); if (!L.length) return null;
      return <div key={ph} style={{ ...card(), overflowX: "auto" }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, marginBottom: 6 }}>{phl}</div>
        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", minWidth: 720 }}>
          <thead><tr><th style={{ ...tableTh(), width: 40 }}><span style={{ position: "absolute", left: -9999 }}>Fait</span></th><th style={tableTh()}>Tâche</th><th style={{ ...tableTh(), width: 160 }}>Responsable</th><th style={{ ...tableTh(), width: 90 }}>Échéance</th><th style={{ ...tableTh(), width: 260 }}>État</th><th style={{ ...tableTh(), width: 130 }}><span style={{ position: "absolute", left: -9999 }}>Concernée</span></th></tr></thead>
          <tbody>{L.map(t => { const s = tacheState(a, t, todayIso(), alerteJ), nc = s.st === "nc";
            return <tr key={t.id} style={{ opacity: nc ? 0.55 : 1 }}>
              <td style={tdS()}><input type="checkbox" checked={s.st === "fait"} disabled={!canEdit || nc} onChange={() => toggle(t)} aria-label={"Fait : " + t.l} style={{ width: 18, height: 18, cursor: canEdit ? "pointer" : "default" }} /></td>
              <td style={{ ...tdS(), textDecoration: s.st === "fait" ? "line-through" : "none", color: s.st === "fait" ? T.ink500 : T.ink900 }}>{t.l}</td>
              <td style={{ ...tdS(), color: T.ink700 }}>{RESP_LABEL[t.resp] || "—"}</td>
              <td style={{ ...tdS(), fontFamily: T.fontMono, fontSize: FZF.xs }}>{fd(s.ech)}</td>
              <td style={tdS()}><span style={pill(ST_TONE[s.st])}>{ST_TXT[s.st]}{s.done ? " le " + fd(s.done.at.slice(0, 10)) + (s.done.by ? " · " + s.done.by : "") : ""}</span></td>
              <td style={{ ...tdS(), textAlign: "right" }}>{canEdit && <button type="button" onClick={() => toggleNa(t)} style={{ ...bt("ghost"), fontSize: FZF.xs, minHeight: 24, padding: "2px 6px" }}>{nc ? "Concernée" : "Non concernée"}</button>}</td>
            </tr>; })}</tbody></table></div>; })}
  </div>;
}

// liste des arrivées
function Arrivees({ doc, taches, alerteJ, canEdit, me, api, openId, setOpenId }) {
  const [quoi, setQuoi] = useState("encours");
  const all = useMemo(() => Object.entries(doc.arrivees || {}).map(([id, a]) => ({ ...a, id })), [doc.arrivees]);
  const today = todayIso();
  const rows = useMemo(() => all.map(a => ({ a, e: etatArrivee(a, taches, today, alerteJ) })).filter(x => quoi === "tous" || (quoi === "fini" ? x.e.fini : !x.e.fini))
    .sort((x, y) => String(x.a.arrivee || "9").localeCompare(String(y.a.arrivee || "9"))), [all, taches, today, alerteJ, quoi]);
  const open = openId && all.find(a => a.id === openId);
  const fc = useColF(rows, { service: x => x.a.service, contrat: x => CT_LABEL[x.a.contrat] || "", manager: x => x.a.manager }, { nom: x => x.a.nom, arrivee: x => x.a.arrivee || "", pct: x => x.e.pct, retard: x => x.e.retard });
  if (open) return <Fiche a={open} taches={taches} alerteJ={alerteJ} canEdit={canEdit} me={me} api={api} onBack={() => setOpenId(null)} />;
  const enCours = all.map(a => etatArrivee(a, taches, today, alerteJ)).filter(e => !e.fini);
  const prochaines = all.filter(a => okDate(a.arrivee) && a.arrivee >= today && daysBetween(today, a.arrivee) <= 30).length;
  const nRetard = enCours.reduce((s, e) => s + e.retard, 0);
  const add = async () => { const id = newId(); await api.put("arrivees", id, { nom: "", poste: "", service: "", contrat: "cdi", arrivee: addDays(today, 14), manager: "", parrain: "", note: "", done: {}, na: {}, creeLe: new Date().toISOString(), creePar: me || "" }); setOpenId(id); };
  const seg = (v, l) => <button type="button" key={v} onClick={() => setQuoi(v)} aria-pressed={quoi === v} style={{ ...bt(quoi === v ? "pri" : "sec"), minHeight: 28, padding: "3px 10px" }}>{l}</button>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
      <Kpi l="Parcours en cours" v={enCours.length} />
      <Kpi l="Arrivées dans les 30 jours" v={prochaines} />
      <Kpi l="Tâches en retard" v={nRetard} tone={nRetard ? "bad" : "ok"} sub="échéance passée, tâche pas faite" />
    </div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {seg("encours", "En cours")}{seg("fini", "Terminées")}{seg("tous", "Toutes")}
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{fc.rows.length} arrivée{fc.rows.length > 1 ? "s" : ""}</span>
      <span style={{ flex: 1 }} />
      {canEdit && <button type="button" onClick={add} style={bt("pri")}>＋ Nouvelle arrivée</button>}
    </div>
    <FBar fc={fc} labels={{ service: "Service", contrat: "Contrat", manager: "Manager" }} />
    <div style={{ ...card(), padding: 0, overflowX: "auto" }}>
      {fc.rows.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><FTh label="Nom" col="nom" fc={fc} style={tableTh()} nofilter /><th style={tableTh()}>Poste</th><FTh label="Service" col="service" fc={fc} style={tableTh()} />
          <FTh label="Contrat" col="contrat" fc={fc} style={tableTh()} /><FTh label="Arrivée" col="arrivee" fc={fc} style={tableTh()} nofilter /><FTh label="Manager" col="manager" fc={fc} style={tableTh()} />
          <FTh label="Avancement" col="pct" fc={fc} style={tableTh()} nofilter /><FTh label="En retard" col="retard" fc={fc} style={tableTh({ num: true })} nofilter /><th style={tableTh()}>Prochaine tâche</th></tr></thead>
        <tbody>{fc.rows.map(({ a, e }) => <tr key={a.id}>
          <td style={tdS()}><button type="button" onClick={() => setOpenId(a.id)} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, color: T.teal600, textAlign: "left", minHeight: 24 }}>{a.nom || "Sans nom"}</button></td>
          <td style={{ ...tdS(), color: T.ink700 }}>{a.poste || "—"}</td><td style={{ ...tdS(), color: T.ink700 }}>{a.service || "—"}</td>
          <td style={{ ...tdS(), color: T.ink700 }}>{CT_LABEL[a.contrat] || "—"}</td><td style={{ ...tdS(), fontFamily: T.fontMono, fontSize: FZF.xs }}>{fd(a.arrivee)}</td>
          <td style={{ ...tdS(), color: T.ink700 }}>{a.manager || "—"}</td>
          <td style={tdS()}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Bar pct={e.pct} tone={e.fini ? "ok" : e.retard ? "bad" : ""} /><span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{e.faits} / {e.total}</span></span></td>
          <td style={{ ...tdS({ num: true }), color: e.retard ? T.red600 : T.ink500, fontWeight: e.retard ? 600 : 400 }}>{e.retard || "—"}</td>
          <td style={{ ...tdS(), color: T.ink700 }}>{e.next ? <span>{e.next.t.l} <span style={{ ...pill(ST_TONE[e.next.st]), marginLeft: 4 }}>{fd(e.next.ech)}</span></span> : e.fini ? <span style={pill("ok")}><NavIcon name="check" size={12} />Parcours terminé</span> : "—"}</td>
        </tr>)}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZF.sm }}>{all.length ? "Aucune arrivée dans ce filtre" : canEdit ? "Aucune arrivée pour l'instant : « Nouvelle arrivée » ouvre une fiche" : "Aucune arrivée pour l'instant"}</p>}
    </div>
  </div>;
}

// modèle de parcours : tâches par phase, responsable et échéance par rapport à l'arrivée
function Parcours({ doc, taches, canEdit, api }) {
  const saved = Object.keys(doc.taches || {}).length > 0;
  // le parcours de départ s'enregistre en entier au premier changement
  const ensure = async () => { if (saved) return; for (const t of PARCOURS_DEPART) { const { id, ...v } = t; await api.put("taches", id, v); } };
  const put = async (t, patch) => { await ensure(); const { id, ...v } = { ...t, ...patch }; await api.put("taches", id, v); };
  const del = async t => { await ensure(); await api.del("taches", t.id); };
  const add = async ph => { await ensure(); const n = taches.filter(t => t.phase === ph).length; await api.put("taches", newId(), { l: "Nouvelle tâche", phase: ph, resp: "rh", j: 0, ordre: n }); };
  const move = async (t, d) => { const L = taches.filter(x => x.phase === t.phase), i = L.findIndex(x => x.id === t.id), o = L[i + d]; if (!o) return; await ensure(); await api.put("taches", t.id, { ...strip(t), ordre: i + d }); await api.put("taches", o.id, { ...strip(o), ordre: i }); };
  const strip = t => { const { id, ...v } = t; return v; };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink700 }}>Le parcours s'applique à toutes les arrivées. L'échéance d'une tâche se compte en jours par rapport à la date d'arrivée (−5 = cinq jours avant, 0 = le jour J).{saved ? "" : " Parcours de départ proposé : il s'enregistre au premier changement."}</p>
    {PHASES.map(([ph, phl]) => { const L = taches.filter(t => t.phase === ph);
      return <div key={ph} style={card()}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}><b style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500 }}>{phl}</b>
          <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{L.length} tâche{L.length > 1 ? "s" : ""}</span><span style={{ flex: 1 }} />
          {canEdit && <button type="button" onClick={() => add(ph)} style={bt()}>＋ Tâche</button>}</div>
        {L.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={tableTh()}>Tâche</th><th style={tableTh()}>Responsable</th><th style={tableTh({ num: true })}>Jours / arrivée</th><th style={tableTh()}><span style={{ position: "absolute", left: -9999 }}>Actions</span></th></tr></thead>
          <tbody>{L.map((t, i) => <tr key={t.id}>
            <td style={tdS()}>{canEdit ? <input defaultValue={t.l} key={t.l} aria-label="Libellé de la tâche" onBlur={e => { const v = e.target.value.trim(); if (v && v !== t.l) put(t, { l: v }); }} style={inp()} /> : t.l}</td>
            <td style={{ ...tdS(), width: 190 }}>{canEdit ? <select value={t.resp || ""} aria-label="Responsable" onChange={e => put(t, { resp: e.target.value })} style={inp()}>{RESPONSABLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : RESP_LABEL[t.resp] || "—"}</td>
            <td style={{ ...tdS({ num: true }), width: 120 }}>{canEdit ? <input type="number" defaultValue={t.j} key={String(t.j)} aria-label="Jours par rapport à l'arrivée" onBlur={e => { const v = Number(e.target.value); if (!isNaN(v) && v !== Number(t.j)) put(t, { j: v }); }} style={{ ...inp(), textAlign: "right" }} /> : t.j}</td>
            <td style={{ ...tdS(), width: 150, textAlign: "right", whiteSpace: "nowrap" }}>{canEdit && <>
              <button type="button" disabled={!i} title={i ? undefined : "Déjà en tête de la phase"} onClick={() => move(t, -1)} aria-label={"Monter « " + t.l + " »"} style={{ ...bt("ghost"), padding: "2px 8px", minHeight: 28 }}>↑</button>
              <button type="button" disabled={i === L.length - 1} title={i < L.length - 1 ? undefined : "Déjà en fin de phase"} onClick={() => move(t, 1)} aria-label={"Descendre « " + t.l + " »"} style={{ ...bt("ghost"), padding: "2px 8px", minHeight: 28 }}>↓</button>
              <button type="button" onClick={() => del(t)} aria-label={"Retirer « " + t.l + " »"} style={{ ...bt("ghost"), color: T.red600, padding: "2px 8px", minHeight: 28 }}><NavIcon name="close" size={14} /></button></>}</td>
          </tr>)}</tbody></table>
          : <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink500 }}>Aucune tâche dans cette phase</p>}
      </div>; })}
  </div>;
}

function Reglages({ doc, canEdit, owner, api }) {
  const p = doc.params || {}, [j, setJ] = useState(String(p.alerteJ == null ? 7 : p.alerteJ));
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 640 }}>
    <div style={card()}><label style={lab}>Une tâche passe « Bientôt » ce nombre de jours avant son échéance
      <input type="number" min="0" value={j} readOnly={!canEdit} onChange={e => setJ(e.target.value)} onBlur={() => { const v = Number(j); if (!isNaN(v) && v >= 0 && v !== p.alerteJ) api.setParams({ ...p, alerteJ: v }); }} style={{ ...inp(), maxWidth: 120 }} /></label></div>
    <div style={card()}><b style={{ fontFamily: T.fontDisplay, fontWeight: 500 }}>Accès à la page</b>
      <p style={{ margin: "6px 0 0", fontSize: FZF.sm, color: T.ink700 }}>{owner ? "Les personnes qui voient et modifient cette page se règlent dans le Cockpit (propriétaire) : " : "Les personnes qui ont accès à cette page sont réglées par le propriétaire du Cockpit."}
        {owner && (Array.isArray(doc.access) && doc.access.length ? doc.access.join(", ") : "personne pour l'instant")}</p></div>
  </div>;
}

export function OnboardingRh({ doc: doc0, api, canEdit, owner, me, tab: tabP, onTab }) {
  const doc = { ...EMPTY_ONB, ...(doc0 || {}) };
  const [tabS, setTabS] = useState("arrivees"), tab = tabP && TABS.some(t => t[0] === tabP) ? tabP : tabS;
  const setTab = t => { setTabS(t); if (onTab) onTab(t); };
  const [openId, setOpenId] = useState(null);
  const taches = useMemo(() => tachesOf(doc), [doc.taches]); // eslint-disable-line react-hooks/exhaustive-deps
  const alerteJ = Number((doc.params || {}).alerteJ) >= 0 ? Number((doc.params || {}).alerteJ) : 7;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <PageHead title="Onboarding RH" sub="Arrivées et parcours d'intégration" />
    <div role="tablist" aria-label="Onboarding RH" style={{ display: "flex", gap: 4, borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      {TABS.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setOpenId(null); }}
        style={{ border: "none", background: "transparent", padding: "8px 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === id ? 600 : 500, color: tab === id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (tab === id ? T.teal600 : "transparent"), cursor: "pointer", marginBottom: -1 }}>{l}</button>)}
    </div>
    {tab === "arrivees" && <Arrivees doc={doc} taches={taches} alerteJ={alerteJ} canEdit={canEdit} me={me} api={api} openId={openId} setOpenId={setOpenId} />}
    {tab === "parcours" && <Parcours doc={doc} taches={taches} canEdit={canEdit} api={api} />}
    {tab === "reglages" && <Reglages doc={doc} canEdit={canEdit} owner={owner} api={api} />}
  </div>;
}
// ===== FIN PAGE =====
