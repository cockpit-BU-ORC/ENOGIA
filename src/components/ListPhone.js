// v839 (maquette maquettes-design/v839-telephone-lot3.html validée : « Go, lot 3 ») : la Liste au téléphone — recherche (PJ, client,
// pays, S/N), filtres rapides en pastilles (Tous, En retard, Départ 30 j) et « Filtres » : une feuille qui monte du bas (état, chef de
// projet, gamme, tri). L'état, le chef et la gamme écrivent les mêmes filtres que l'ordinateur (selEtats, selChefs, selGammes) ;
// la recherche, la pastille et le tri ne valent que pour l'écran du téléphone.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZF as FZ, btn } from "../theme";
import { NavIcon, Chip } from "./SharedUI";
import { getPjMeta, ETAT_META, ALL_ETATS, ALL_GAMMES } from "../pjMeta";
import { sortOpts } from "../launchFab";

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const DAY = 86400000;
export const QUICK = [["", "Tous"], ["late", "En retard"], ["dep30", "Départ 30 j"]];
export function quickOk(k, r, now) {
  if (k === "late") return r.etat !== "SHIPPED" && (r.drift || 0) > 0;
  if (k === "dep30") { const d = r.depart ? new Date(r.depart).getTime() : null; return r.etat !== "SHIPPED" && d != null && d >= now - DAY && d <= now + 30 * DAY; }
  return true;
}
export function matchQ(r, k) {
  if (!k) return true; const m = getPjMeta(r.pj, r) || {};
  return norm([r.pj, m.nomProjet, m.pays, m.numSerie, m.chefProjet, r.gamme].join(" ")).includes(k);
}
const SORTS = [["", "Planning"], ["dep", "Départ"], ["ecart", "Écart"], ["pj", "N° de PJ"]];
export function sortRows(rows, s) {
  if (!s) return rows; const t = v => (v ? new Date(v).getTime() : 8.64e15), a = [...rows];
  if (s === "dep") a.sort((x, y) => t(x.depart) - t(y.depart));
  else if (s === "ecart") a.sort((x, y) => (y.drift || 0) - (x.drift || 0));
  else if (s === "pj") a.sort((x, y) => String(x.pj).localeCompare(String(y.pj), "fr", { numeric: true }));
  return a;
}
export function usePhoneList(rows) {
  const [q, setQ] = useState(""), [quick, setQuick] = useState(""), [sort, setSort] = useState(""), [open, setOpen] = useState(false);
  const now = Date.now(), k = norm(q.trim());
  const found = useMemo(() => rows.filter(r => matchQ(r, k)), [rows, k]);
  const counts = useMemo(() => Object.fromEntries(QUICK.map(([id]) => [id, found.filter(r => quickOk(id, r, now)).length])), [found]); // eslint-disable-line react-hooks/exhaustive-deps -- now : le jour suffit
  const list = useMemo(() => sortRows(found.filter(r => quickOk(quick, r, now)), sort), [found, quick, sort]); // eslint-disable-line react-hooks/exhaustive-deps -- now : le jour suffit
  return { q, setQ, quick, setQuick, sort, setSort, open, setOpen, counts, list };
}

export function PhoneListBar({ st, nFilters }) {
  return <div style={{ padding: "0 4px 10px" }}>
    <label style={{ display: "flex", alignItems: "center", gap: 8, height: 44, borderRadius: 12, background: T.card, padding: "0 12px", color: T.ink500, boxShadow: "inset 0 0 0 1px " + T.line }}>
      <NavIcon name="search" size={18} />
      <input type="search" value={st.q} onChange={e => st.setQ(e.target.value)} placeholder="PJ, client, pays, S/N" aria-label="Chercher un PJ"
        style={{ all: "unset", flex: 1, minWidth: 0, alignSelf: "stretch", fontSize: 16, color: T.ink900, fontFamily: T.font }} />
    </label>
    <div className="e-pl-chips" role="group" aria-label="Filtres rapides" style={{ display: "flex", gap: 8, marginTop: 10, overflowX: "auto", scrollbarWidth: "none" }}>
      {QUICK.map(([id, l]) => <Chip key={id || "all"} on={st.quick === id} onClick={() => st.setQuick(id)} count={st.counts[id]} style={{ flex: "none", minHeight: 36 }}>{l}</Chip>)}
      <Chip on={nFilters > 0} onClick={() => st.setOpen(true)} style={{ flex: "none", minHeight: 36 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name="filter" size={14} />Filtres{nFilters ? " · " + nFilters : ""}</span></Chip>
    </div>
    <div style={{ fontSize: FZ.xs, color: T.ink500, margin: "8px 2px 0" }}>{st.list.length} PJ{st.sort ? " · triés par " + SORTS.find(s => s[0] === st.sort)[1].toLowerCase() : ""}</div>
  </div>;
}

// f = { selEtats, setSelEtats, selChefs, setSelChefs, allChefs, selGammes, setSelGammes, reset }
export function PhoneFilterSheet({ st, f }) {
  useEffect(() => {
    if (!st.open) return undefined;
    const key = e => { if (e.key === "Escape") st.setOpen(false); };
    document.addEventListener("keydown", key); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [st.open]); // eslint-disable-line react-hooks/exhaustive-deps -- st change à chaque rendu
  if (!st.open) return null;
  const etats = ALL_ETATS.filter(e => e !== "SLOT_LIBRE" && ETAT_META[e]);
  const togEtat = e => { const s = new Set(f.selEtats || etats); if (s.has(e)) s.delete(e); else s.add(e); f.setSelEtats && f.setSelEtats(s); };
  const oneOf = sel => (sel && sel.size === 1 ? [...sel][0] : "*");
  const chef = oneOf(f.selChefs), gammes = ALL_GAMMES, gam = f.selGammes && f.selGammes.size === 1 ? [...f.selGammes][0] : "*";
  const lab = { fontSize: FZ.xs, color: T.ink500, margin: "14px 0 6px" }, sel = { width: "100%", minHeight: 44, fontSize: 16, borderRadius: 10, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 10px", fontFamily: T.font };
  return createPortal(<div className="e-pn-layer">
    <div className="e-pn-dim" aria-hidden="true" onClick={() => st.setOpen(false)} />
    <div className="e-pn-sheet" role="dialog" aria-modal="true" aria-label="Filtres de la Liste" style={{ background: T.card, color: T.ink900, fontFamily: T.font }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <b style={{ fontSize: 16, fontWeight: 600 }}>Filtres</b>
        <button type="button" className="e-pn-close" onClick={() => st.setOpen(false)} aria-label="Fermer les filtres" style={{ color: T.ink700 }}><NavIcon name="close" size={20} /></button>
      </div>
      <div className="e-pn-list">
        <div style={lab}>État</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{etats.map(e => <Chip key={e} on={!f.selEtats || f.selEtats.has(e)} onClick={() => togEtat(e)} style={{ minHeight: 36 }}>{ETAT_META[e].label}</Chip>)}</div>
        {f.setSelChefs && <><label style={{ ...lab, display: "block" }} htmlFor="e-pl-chef">Chef de projet</label>
          <select id="e-pl-chef" className="e-sel" value={chef} onChange={e => f.setSelChefs(e.target.value === "*" ? null : new Set([e.target.value]))} style={sel}>
            <option value="*">Tous</option>{sortOpts(f.allChefs || []).map(c => <option key={c} value={c}>{c}</option>)}</select></>}
        {f.setSelGammes && <><label style={{ ...lab, display: "block" }} htmlFor="e-pl-gam">Gamme</label>
          <select id="e-pl-gam" className="e-sel" value={gam} onChange={e => f.setSelGammes(new Set(e.target.value === "*" ? gammes : [e.target.value]))} style={sel}>
            <option value="*">Toutes</option>{sortOpts(gammes).map(g => <option key={g} value={g}>{g}</option>)}</select></>}
        <div style={lab}>Trier par</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{SORTS.map(([id, l]) => <Chip key={id || "p"} on={st.sort === id} onClick={() => st.setSort(id)} style={{ minHeight: 36 }}>{l}</Chip>)}</div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center" }}>
        <button type="button" onClick={() => { f.reset && f.reset(); st.setQuick(""); st.setSort(""); st.setQ(""); }} style={{ ...btn("ghost", "sm"), minHeight: 44 }}>Tout effacer</button>
        <button type="button" onClick={() => st.setOpen(false)} style={{ ...btn("pri", "md"), flex: 1, minHeight: 48, justifyContent: "center" }}>Voir {st.list.length} PJ</button>
      </div>
    </div>
  </div>, document.body);
}
