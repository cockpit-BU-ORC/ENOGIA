// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (src/passportConfigs.js). Bandeau : répartition des valeurs pour la vue filtrée ; table : une ligne par PJ,
// colonnes groupées par famille, écart à la référence de la gamme surligné (second signe : « ≠ » et infobulle) ; filtres gamme, état,
// écarts seulement ; export Excel. Clic sur une ligne = le passeport du PJ.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn } from "../theme";
import { PjPlate, getPjMeta } from "../pjMeta";
import { Segmented, Chip, tableTh, tableTd, notify } from "./SharedUI";
import { configColumns, configRows, distribution } from "../passportConfigs";
import { useFitHeight } from "../fitHeight";
import { gammeKey, setCfg, setReal } from "../passport";
import { sortOpts } from "../launchFab";
import { AF } from "../autoFocusOk";

const has = v => v != null && String(v).trim() !== "";
const nomOf = r => { const n = getPjMeta(r.pj, r).nomProjet; return n && n !== "—" ? n : ""; }; // v550 : nom du projet à côté du PJ
export async function exportConfigsXlsx(cols, list) {
  const [{ loadExcel }, { xlPrint }] = await Promise.all([import("../exportExcel"), import("../xlPrint")]);
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Configurations");
  ws.columns = [{ header: "PJ", width: 12 }, { header: "Projet", width: 24 }, { header: "Gamme", width: 12 }, ...cols.map(c => ({ header: c.l, width: Math.max(12, c.l.length + 2) }))];
  ws.getRow(1).font = { bold: true };
  list.forEach(x => { const row = ws.addRow([x.r.pj, nomOf(x.r), x.r.gamme || "", ...cols.map(c => x.cells[c.k].v || "")]);
    cols.forEach((c, i) => { if (x.cells[c.k].off) { const cell = row.getCell(i + 4); cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF0D2" } }; cell.note = "Référence de la gamme : " + x.cells[c.k].ref; } }); });
  xlPrint(ws, "Configurations des PJ");
  const buf = await wb.xlsx.writeBuffer(), blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Configurations_PJ_" + new Date().toLocaleDateString("sv-SE") + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// v620 (maquette v620-passeport-familles.html, piste A) : choix d'une valeur de la configuration machine (ou de la référence de la gamme),
// dans une bulle posée sous la case ; « Autre valeur » pour une valeur hors liste, « Effacer » revient à la référence.
const LS_HIDE = "enogia_conf_hide";
function CellPop({ at, title, sub, value, opts, refV, onPick, onClose }) {
  const [t, setT] = useState(""), box = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (box.current && !box.current.contains(e.target)) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [onClose]);
  const list = sortOpts([...new Set([...(opts || []), ...(refV ? [refV] : []), ...(has(value) ? [value] : [])])]);
  const W = 300, left = Math.max(8, Math.min(at.left, window.innerWidth - W - 8)), top = Math.max(8, Math.min(at.bottom + 6, window.innerHeight - 260));
  const chip = on => ({ ...btn(on ? "pri" : "sec", "sm"), minHeight: 28 });
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", left, top, width: W, zIndex: 80, background: T.card, borderRadius: 16, boxShadow: T.shadowPop || T.shadowCard, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
    <div><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{title}</b>{sub && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{sub}</div>}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{list.length ? list.map(o => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} style={chip(value === o)}>{o}{o === refV ? " · réf." : ""}</button>)
      : <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucun choix proposé : saisissez la valeur</span>}</div>
    <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" autoFocus={AF} value={t} onChange={e => setT(e.target.value)} placeholder="Autre valeur" aria-label={title + " : autre valeur"} style={{ flex: 1, minHeight: 32 }}
      onKeyDown={e => { if (e.key === "Enter" && t.trim()) onPick(t.trim()); }} />
      <button type="button" disabled={!t.trim()} title={t.trim() ? undefined : "Tapez une valeur"} onClick={() => onPick(t.trim())} style={btn("sec", "sm")}>OK</button></div>
    {has(value) && <button type="button" onClick={() => onPick("")} style={{ ...btn("ghost", "sm"), alignSelf: "flex-start" }}>Effacer{refV ? " (revenir à la référence)" : ""}</button>}
  </div>, document.body);
}

export function PassportConfigs({ data, doc, onOpen, gLabel, api, canEdit, authorName }) { // v597 : CdP ORC et gamme filtrés au-dessus (MachinePassport)
  const [fitRef, fitH] = useFitHeight({ min: 200 }); // v601
  const allCols = useMemo(() => configColumns(doc), [doc]);
  const [hide, setHideS] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(LS_HIDE) || "[]")); } catch (e) { return new Set(); } });
  const toggleFam = f => setHideS(h => { const n = new Set(h); if (n.has(f)) n.delete(f); else n.add(f); try { localStorage.setItem(LS_HIDE, JSON.stringify([...n])); } catch (e) { /* stockage indisponible */ } return n; });
  const famNames = [...new Set(allCols.map(c => c.fam))];
  const cols = useMemo(() => allCols.filter(c => !hide.has(c.fam)), [allCols, hide]);
  const [pop, setPop] = useState(null);
  const edit = !!(canEdit && api);
  const gk = gLabel ? gammeKey(doc, gLabel) : "";
  const S = doc.standards || {}, refRow = gk ? (S[gk] || {}) : null;
  const openPop = (e, p) => { e.stopPropagation(); const b = e.currentTarget.getBoundingClientRect(); setPop({ ...p, at: { left: b.left, bottom: b.bottom } }); };
  // valeur d'une machine : configuration voulue (et réel s'il existe déjà), avec « Annuler »
  const pickCfg = async (x, c, v) => { setPop(null); const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {};
    let P = setCfg(doc, pj, x.r.gamme, c.el, v, authorName); if ((P0.real || {})[c.el]) P = setReal({ ...doc, pass: { ...(doc.pass || {}), [pj]: P } }, pj, c.el, v, "fab", "Configurations", authorName);
    if (P === P0) return; const ok = await api.savePass(pj, P); if (ok === false) return;
    notify(pj + " · " + c.l + (has(v) ? " : " + v : " effacé"), "ok", { label: "Annuler", onClick: () => api.savePass(pj, P0) }); };
  // référence de la gamme choisie (Standards)
  const pickRef = async (c, v) => { setPop(null); const cur = { ...(S[gk] || {}) }; if (has(v)) cur[c.el] = v; else delete cur[c.el];
    const next = { ...S, [gk]: cur }, ok = await api.saveStandards(next); if (ok === false) return;
    notify("Référence " + gk + " · " + c.l + (has(v) ? " : " + v : " retirée"), "ok", { label: "Annuler", onClick: () => api.saveStandards(S) }); };
  const all = useMemo(() => configRows((data || []).filter(r => r && r.pj && !/X{2,}/i.test(r.pj)), doc, allCols).sort((a, b) => String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true })), [data, doc, allCols]);
  const [st, setSt] = useState("open"), [offOnly, setOffOnly] = useState(false);
  const list = all.filter(x => (st === "*" || (st === "open" ? x.r.etat !== "SHIPPED" : x.r.etat === "SHIPPED")) && (!offOnly || x.offs > 0));
  const fams = []; cols.forEach(c => { const f = fams[fams.length - 1]; if (f && f.l === c.fam) f.n++; else fams.push({ l: c.fam, n: 1 }); });
  const first = new Set(); cols.forEach((c, i) => { if (i && cols[i - 1].fam !== c.fam) first.add(c.k); });
  const sep = k => (first.has(k) ? { borderLeft: "1px solid " + T.line } : null);
  const keyCols = cols.filter(c => c.k === "e_tension" || c.k === "roue" || c.k.startsWith("c_")).slice(0, 4);
  const th = tableTh(), td = tableTd({ dense: true });
  const excel = async () => { try { await exportConfigsXlsx(cols, list); } catch (e) { console.error(e); notify("L'export Excel a échoué : " + e.message); } };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <Segmented label="État" value={st} onChange={setSt} options={[["open", "En cours"], ["ship", "Expédiées"], ["*", "Toutes"]]} />
      <Chip on={offOnly} onClick={() => setOffOnly(v => !v)} count={all.filter(x => x.offs).length}>Écarts seulement</Chip>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{list.length} PJ</span>
      <span role="group" aria-label="Familles affichées" style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>{famNames.map(f => <Chip key={f} on={!hide.has(f)} onClick={() => toggleFam(f)} title={hide.has(f) ? "Afficher " + f : "Masquer " + f}>{f}</Chip>)}</span>
      <button type="button" onClick={excel} disabled={!list.length} title={list.length ? undefined : "Aucun PJ dans ce filtre"} style={{ ...btn("sec", "sm"), marginLeft: "auto" }}>Exporter en Excel</button>
    </div>
    {list.length > 0 && <div style={{ display: "flex", gap: "8px 22px", flexWrap: "wrap", alignItems: "center", background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "10px 14px" }}>
      <b style={{ fontSize: FZ.sm }}>{gLabel || "Toutes gammes"} · {list.length} PJ</b>
      {keyCols.map(c => { const d = distribution(list, c.k), tot = list.length; return <span key={c.k} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink700 }}>
        <b style={{ fontWeight: 600 }}>{c.l}</b>{d.values.slice(0, 3).map(([v, n], i) => <span key={v} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <i aria-hidden="true" style={{ display: "inline-block", width: Math.max(6, n / tot * 80), height: 8, borderRadius: 4, background: i === 0 ? T.navy900 : T.amber500 }} />{v} ×{n}</span>)}
        {d.empty > 0 && <span style={{ color: T.ink500 }}>? ×{d.empty}</span>}</span>; })}
    </div>}
    <div ref={fitRef} style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, overflow: "auto", maxHeight: fitH || "calc(100dvh - 300px)", minHeight: 200 }}>
      {list.length ? <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}>
        <thead>
          <tr><th style={{ ...th, position: "sticky", top: 0, left: 0, zIndex: 3, background: T.card, borderBottom: "none" }} />{fams.map((f, i) => <th key={f.l} colSpan={f.n} style={{ ...th, position: "sticky", top: 0, zIndex: 2, background: T.card, color: T.ink900, fontWeight: 600, borderBottom: "2px solid " + T.navy900, borderLeft: i ? "1px solid " + T.line : undefined }}>{f.l}</th>)}</tr>
          <tr><th style={{ ...th, position: "sticky", top: 24, left: 0, zIndex: 3, background: T.card }}>PJ · projet</th>{cols.map(c => <th key={c.k} style={{ ...th, ...sep(c.k), position: "sticky", top: 24, zIndex: 2, background: T.card, whiteSpace: "nowrap" }}>{c.l}</th>)}</tr>
        </thead>
        <tbody>{refRow && <tr>
          <td style={{ ...td, position: "sticky", left: 0, background: T.panelDim || T.card, zIndex: 1, fontWeight: 600, whiteSpace: "nowrap" }}>Référence {gk}</td>
          {cols.map(c => <td key={c.k} style={{ ...td, ...sep(c.k), background: T.panelDim || T.card, whiteSpace: "nowrap" }}>{c.el
            ? <button type="button" onClick={e => (edit ? openPop(e, { ref: true, c }) : null)} disabled={!edit} title={edit ? undefined : "Lecture seule"} aria-label={"Référence " + gk + " · " + c.l + " : " + (refRow[c.el] || "aucune")} style={{ all: "unset", position: "relative", cursor: edit ? "pointer" : "default", color: refRow[c.el] ? T.ink900 : T.ink300, fontWeight: 600 }}>{refRow[c.el] || (edit ? "＋" : "—")}</button>
            : ""}</td>)}
        </tr>}{list.map(x => <tr key={x.r.pj} className="e-hov" onClick={() => onOpen && onOpen(x.r.pj)} style={{ cursor: onOpen ? "pointer" : undefined }}>
          <td style={{ ...td, position: "sticky", left: 0, background: T.card, zIndex: 1 }}><button type="button" onClick={e => { e.stopPropagation(); onOpen && onOpen(x.r.pj); }} aria-label={"Ouvrir le passeport du " + x.r.pj} style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.etat} /></button>
            {nomOf(x.r) && <span title={nomOf(x.r)} style={{ display: "inline-block", verticalAlign: "middle", marginLeft: 8, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZ.xs, color: T.ink700 }}>{nomOf(x.r)}</span>}</td>
          {cols.map(c => { const v = x.cells[c.k], ce = edit && c.el; return <td key={c.k} title={v.off ? "Référence de la gamme " + x.gk + " : " + v.ref : v.isRef ? "Référence de la gamme " + x.gk + " (pas encore confirmé)" : undefined} onClick={ce ? e => openPop(e, { x, c }) : undefined} style={{ ...td, ...sep(c.k), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: has(v.v) && !v.isRef ? T.ink900 : T.ink300, cursor: ce ? "cell" : undefined }}>
            {v.off ? <span style={{ background: T.amber100, color: T.amber600, borderRadius: 6, padding: "1px 6px", fontWeight: 600 }}>≠ {v.v}</span> : has(v.v) ? v.v : x.filled ? "—" : "?"}</td>; })}
        </tr>)}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZ.sm }}>Aucun PJ dans ce filtre</p>}
    </div>
    <p style={{ margin: 0, fontSize: FZ.xs, color: T.ink500 }}>Électrique, turbine et composants : lus dans la fiche de lancement de fab · familles de la configuration machine : {edit ? "cliquez une case pour la renseigner" : "lecture seule"} · en clair = référence de la gamme, pas encore confirmée · « ≠ » = différent de la référence · {gk ? "la ligne « Référence " + gk + " » règle la référence de la gamme" : "choisissez une gamme pour régler sa référence"}</p>
    {pop && (pop.ref ? <CellPop at={pop.at} title={pop.c.l} sub={"Référence de la gamme " + gk} value={refRow ? refRow[pop.c.el] || "" : ""} opts={pop.c.opts} onPick={v => pickRef(pop.c, v)} onClose={() => setPop(null)} />
      : <CellPop at={pop.at} title={pop.c.l} sub={pop.x.r.pj + (pop.x.cells[pop.c.k].ref ? " · référence " + pop.x.gk + " : " + pop.x.cells[pop.c.k].ref : "")} value={pop.x.cells[pop.c.k].isRef ? "" : pop.x.cells[pop.c.k].v} opts={pop.c.opts} refV={pop.x.cells[pop.c.k].ref} onPick={v => pickCfg(pop.x, pop.c, v)} onClose={() => setPop(null)} />)}
  </div>;
}
