// v591 (demandé : « mettre toujours la possibilité de filtrer les colonnes des tableaux ») : filtre par colonne, commun à tous les tableaux.
//   const fc = useColFilters(rows, { statut: r => r.status, porteur: r => r.byName });   getters = valeur affichée de chaque colonne filtrable
//   <FilterTh label="Statut" col="statut" fc={fc} />        en-tête avec bouton ⏷ : liste des valeurs (cases), recherche, « Tout » / « Effacer »
//   <FilterChips fc={fc} labels={{ statut: "Statut" }} />   filtres actifs en puces (× pour retirer), « Tout effacer »
//   fc.rows = lignes filtrées. Les valeurs proposées tiennent compte des autres filtres (on ne propose pas une valeur qui ne donnerait rien).
// Une valeur vide s'affiche « — ». Une valeur liste (plusieurs porteurs) compte pour chacune de ses valeurs.
// v595 (demandé : « dans tout le Cockpit on doit pouvoir trier en cliquant sur le nom de la colonne ») : le tri est dans le même crochet —
//   useColFilters(rows, getters, { sortBy: { col: r => valeur de tri }, sort: { col, dir } })  ; fc.rows = lignes filtrées PUIS triées ;
//   le libellé de chaque FilterTh trie (un clic : croissant, deux : décroissant, trois : ordre d'origine) ; <FilterTh nofilter … /> = tri seul.
//   Une colonne trie avec sortBy[col] (nombres, dates AAAA-MM-JJ) ou, à défaut, avec sa valeur de filtre.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn } from "../theme";
import { tableTh, Chip, linkBtn } from "./SharedUI";

const EMPTY = "—";
const valsOf = (g, r) => { const v = g(r); const L = Array.isArray(v) ? v : [v]; const out = L.map(x => (x == null || x === "" ? EMPTY : String(x))); return out.length ? out : [EMPTY]; };

const cmpVal = (a, b) => { const na = a == null || a === "", nb = b == null || b === ""; if (na || nb) return na - nb;
  return typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" }); };
export function useColFilters(rows, getters, opts = {}) {
  const [f, setF] = useState({}); // { col: [valeurs] }
  const [sort, setSortS] = useState(opts.sort || { col: null, dir: null });
  const sortKey = col => { const g = (opts.sortBy && opts.sortBy[col]) || getters[col]; return g ? r => { const v = g(r); return Array.isArray(v) ? v.join(", ") : v; } : null; };
  const keep = (r, skip) => Object.entries(f).every(([k, set]) => k === skip || !set || !set.length || !getters[k] || valsOf(getters[k], r).some(v => set.includes(v)));
  const filtered = rows.filter(r => keep(r));
  const options = col => { const g = getters[col]; if (!g) return []; const n = new Map();
    rows.filter(r => keep(r, col)).forEach(r => valsOf(g, r).forEach(v => n.set(v, (n.get(v) || 0) + 1)));
    (f[col] || []).forEach(v => { if (!n.has(v)) n.set(v, 0); });
    return [...n.entries()].sort((a, b) => (a[0] === EMPTY) - (b[0] === EMPTY) || a[0].localeCompare(b[0], "fr", { numeric: true })); };
  const setCol = (col, vals) => setF(o => { const n = { ...o }; if (vals && vals.length) n[col] = vals; else delete n[col]; return n; });
  const key = sort.col && sort.dir ? sortKey(sort.col) : null;
  const out = key ? filtered.map((r, i) => [r, key(r), i]).sort((a, b) => { const c = cmpVal(a[1], b[1]); const n = a[1] == null || a[1] === "" || b[1] == null || b[1] === ""; return (n ? c : sort.dir === "desc" ? -c : c) || a[2] - b[2]; }).map(x => x[0]) : filtered;
  const setSort = col => setSortS(s => (s.col !== col ? { col, dir: "asc" } : s.dir === "asc" ? { col, dir: "desc" } : { col: null, dir: null }));
  return { rows: out, f, options, setCol, clear: () => setF({}), active: Object.keys(f).length, sort, setSort, clearSort: () => setSortS({ col: null, dir: null }), canSort: col => !!sortKey(col), sorted: !!key };
}

function Pop({ anchor, onClose, children, label }) {
  const ref = useRef(null), [pos, setPos] = useState(null);
  useEffect(() => { if (!anchor) return; const r = anchor.getBoundingClientRect(), w = 260; setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), top: r.bottom + 6, w }); }, [anchor]);
  useEffect(() => { const down = e => { if (ref.current && !ref.current.contains(e.target) && !(anchor && anchor.contains(e.target))) onClose(); };
    const key = e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); if (anchor) anchor.focus(); } };
    document.addEventListener("pointerdown", down, true); document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", key, true); }; }, [anchor, onClose]);
  if (!pos) return null;
  return createPortal(<div ref={ref} role="dialog" aria-label={label} className="enogia-modal-pop" style={{ background: T.card, border: "none", position: "fixed", left: pos.left, top: pos.top, width: pos.w, boxSizing: "border-box", zIndex: 10040, borderRadius: 16, boxShadow: T.shadowLg, padding: 10, display: "flex", flexDirection: "column", gap: 8, fontFamily: T.font, color: T.ink900, maxHeight: "min(380px, 70dvh)" }}>{children}</div>, document.body);
}

// sort / onSort / sortCol (facultatifs) : le libellé trie aussi la colonne, comme SortTh (useSort)
export function FilterTh({ label, col, fc, num, style, children, sort: sort0, onSort: onSort0, sortCol, title, nofilter }) {
  const own = !onSort0 && fc.canSort && fc.canSort(sortCol || col), onSort = onSort0 || (own ? fc.setSort : null), sort = onSort0 ? sort0 : own ? fc.sort : null;
  const sc = sortCol || col, sOn = onSort && sort && sort.col === sc && sort.dir;
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), bRef = useRef(null);
  const sel = fc.f[col] || [], on = sel.length > 0;
  const opts = useMemo(() => (open ? fc.options(col) : []), [open, fc, col]);
  const shown = opts.filter(([v]) => !q || v.toLowerCase().includes(q.toLowerCase()));
  const flip = v => fc.setCol(col, sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]);
  return <th aria-sort={onSort ? (sOn ? (sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined} style={{ ...tableTh({ num }), ...style }}>
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, justifyContent: num ? "flex-end" : "flex-start" }}>{children || (onSort
      ? <button type="button" onClick={() => onSort(sc)} title={title || "Trier par « " + label + " » (encore un clic : l'autre sens)"} className="e-hov-ink" style={{ border: "none", background: "transparent", padding: 0, font: "inherit", color: sOn ? T.ink900 : "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, minHeight: 24, position: "relative" }}>
        {label}<span aria-hidden="true" style={{ fontSize: 12, opacity: sOn ? 1 : 0.45 }}>{sOn ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}</span></button>
      : label)}
      {!nofilter && <button ref={bRef} type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={"Filtrer la colonne " + label + (on ? " (" + sel.length + " choisi" + (sel.length > 1 ? "s" : "") + ")" : "")} title={"Filtrer : " + label}
        className="e-hov-ink" style={{ border: "none", background: on ? T.surfaceAlt : "transparent", color: on ? T.ink900 : T.ink500, fontWeight: on ? 600 : 400, borderRadius: 6, minWidth: 24, minHeight: 24, padding: "0 4px", cursor: "pointer", font: "inherit", fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 2, position: "relative" }}>
        <span aria-hidden="true">⏷</span>{on ? <span style={{ fontVariantNumeric: "tabular-nums" }}>{sel.length}</span> : null}</button>}</span>
    {open && <Pop anchor={bRef.current} onClose={() => { setOpen(false); setQ(""); }} label={"Filtre " + label}>
      {opts.length > 6 && <input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={"Chercher une valeur de " + label} placeholder="Chercher"
        style={{ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 13, padding: "5px 8px", minHeight: 32 }} />}
      <div style={{ overflow: "auto", display: "flex", flexDirection: "column", gap: 2, minHeight: 0 }}>
        {shown.map(([v, n]) => <label key={v} className="e-hov" style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", borderRadius: 8, fontSize: FZ.sm, fontWeight: 400, color: T.ink900, cursor: "pointer", minHeight: 28 }}>
          <input type="checkbox" checked={sel.includes(v)} onChange={() => flip(v)} />
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: v === EMPTY ? T.ink500 : T.ink900 }}>{v}</span>
          <span style={{ fontSize: FZ.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></label>)}
        {!shown.length && <span style={{ fontSize: FZ.xs, color: T.ink500, padding: 6 }}>Aucune valeur</span>}
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
        <button type="button" onClick={() => fc.setCol(col, opts.map(([v]) => v))} style={{ ...linkBtn(), fontSize: FZ.xs }}>Tout cocher</button>
        <button type="button" onClick={() => fc.setCol(col, [])} disabled={!on} title={on ? undefined : "Aucun filtre sur cette colonne"} style={{ ...btn("sec", "sm") }}>Effacer</button></div>
    </Pop>}
  </th>;
}

export function FilterChips({ fc, labels }) {
  if (!fc.active) return null;
  return <div role="group" aria-label="Filtres actifs" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
    {Object.entries(fc.f).map(([k, vals]) => <Chip key={k} on onClick={() => fc.setCol(k, [])} title={"Retirer le filtre " + (labels[k] || k)}>{(labels[k] || k) + " : " + (vals.length > 2 ? vals.slice(0, 2).join(", ") + " +" + (vals.length - 2) : vals.join(", "))} ×</Chip>)}
    <button type="button" onClick={fc.clear} style={{ ...linkBtn(), fontSize: FZ.xs }}>Tout effacer</button>
  </div>;
}

// v593 : même chose sans crochet dans le composant appelant (gros composants, rendus conditionnels) :
//   <WithColFilters rows={L} getters={{ gamme: r => r.gamme }}>{fc => <table>… fc.rows …</table>}</WithColFilters>
export function WithColFilters({ rows, getters, sortBy, children }) { const fc = useColFilters(rows, getters, { sortBy }); return children(fc); }
