// v594 — Production ORC : filtre par colonne des tableaux (version kit : ni portail ni document ; la liste des valeurs s'ouvre au-dessus du tableau).
// Fichier du kit : React et thème seulement.
import React, { useState } from "react"; // eslint-disable-line no-unused-vars -- JSX
import { T, FZF } from "../theme";

// v594 (demandé : « mets les filtres de colonne … dans les kits ») : filtre par colonne, version kit (sans portail ni document) —
// const fc = useColF(lignes, { col: ligne => valeur }) ; <FTh label col fc style /> dans l'en-tête ; <FBar fc labels /> au-dessus du
// tableau (valeurs de la colonne ouverte, cases à cocher, puis filtres actifs). fc.rows = lignes filtrées ; une valeur liste compte pour chacune.
const CF_EMPTY = "—";
const cfVals = (g, r) => { const v = g(r), L = (Array.isArray(v) ? v : [v]).map(x => (x == null || x === "" ? CF_EMPTY : String(x))); return L.length ? L : [CF_EMPTY]; };
export function useColF(rows, getters, sortBy) {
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
export function FBtn({ label, col, fc, bare }) {
  const n = (fc.f[col] || []).length, on = fc.open === col;
  return <button type="button" onClick={() => fc.setOpen(on ? null : col)} aria-expanded={on} aria-label={"Filtrer la colonne " + label + (n ? " (" + n + " choisi" + (n > 1 ? "s" : "") + ")" : "")} title={"Filtrer : " + label}
    style={{ border: "none", borderRadius: 6, minWidth: 24, minHeight: 24, padding: "0 4px", cursor: "pointer", font: "inherit", fontSize: 12, background: n || on ? T.teal100 : "transparent", color: n || on ? T.teal600 : T.ink500, position: "relative" }}>{bare ? "" : label + " "}⏷{n ? " " + n : ""}</button>;
}
export function FTh({ label, col, fc, style, nofilter }) {
  const on = fc.canSort(col) && fc.sort.col === col && fc.sort.dir;
  return <th style={style} aria-sort={fc.canSort(col) ? (on ? (fc.sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined}><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
    {fc.canSort(col) ? <button type="button" onClick={() => fc.setSort(col)} title={"Trier par « " + label + " » (encore un clic : l'autre sens)"} style={{ border: "none", background: "transparent", padding: 0, font: "inherit", color: on ? T.ink900 : "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, minHeight: 24, position: "relative" }}>
      {label}<span aria-hidden="true" style={{ fontSize: 12, opacity: on ? 1 : 0.45 }}>{on ? (fc.sort.dir === "asc" ? "↑" : "↓") : "↕"}</span></button> : label}
    {!nofilter && <FBtn label={label} col={col} fc={fc} bare />}</span></th>;
}
export function FBar({ fc, labels }) {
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
export function WithColF({ rows, getters, sortBy, children }) { const fc = useColF(rows, getters, sortBy); return children(fc); }
