// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (src/passportConfigs.js). Bandeau : répartition des valeurs pour la vue filtrée ; table : une ligne par PJ,
// colonnes groupées par famille, écart à la référence de la gamme surligné (second signe : « ≠ » et infobulle) ; filtres gamme, état,
// écarts seulement ; export Excel. Clic sur une ligne = le passeport du PJ.
import React, { useMemo, useState } from "react";
import { T, FZ, btn } from "../theme";
import { PjPlate, getPjMeta } from "../pjMeta";
import { Segmented, Chip, tableTh, tableTd, notify } from "./SharedUI";
import { sortOpts } from "../launchFab";
import { configColumns, configRows, distribution } from "../passportConfigs";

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

export function PassportConfigs({ data, doc, onOpen }) {
  const cols = useMemo(() => configColumns(doc), [doc]);
  const all = useMemo(() => configRows((data || []).filter(r => r && r.pj && !/X{2,}/i.test(r.pj)), doc, cols).sort((a, b) => String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true })), [data, doc, cols]);
  const gammes = useMemo(() => sortOpts(all.map(x => x.gk)), [all]);
  const [g, setG] = useState("*"), [st, setSt] = useState("open"), [offOnly, setOffOnly] = useState(false);
  const list = all.filter(x => (g === "*" || x.gk === g) && (st === "*" || (st === "open" ? x.r.etat !== "SHIPPED" : x.r.etat === "SHIPPED")) && (!offOnly || x.offs > 0));
  const fams = []; cols.forEach(c => { const f = fams[fams.length - 1]; if (f && f.l === c.fam) f.n++; else fams.push({ l: c.fam, n: 1 }); });
  const keyCols = cols.filter(c => c.k === "e_tension" || c.k === "roue" || c.k.startsWith("c_")).slice(0, 4);
  const th = tableTh(), td = tableTd({ dense: true });
  const excel = async () => { try { await exportConfigsXlsx(cols, list); } catch (e) { console.error(e); notify("L'export Excel a échoué : " + e.message); } };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink500 }}>Gamme
        <select value={g} onChange={e => setG(e.target.value)} style={{ minHeight: 32, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, padding: "0 8px" }}>
          <option value="*">Toutes</option>{gammes.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
      <Segmented label="État" value={st} onChange={setSt} options={[["open", "En cours"], ["ship", "Expédiées"], ["*", "Toutes"]]} />
      <Chip on={offOnly} onClick={() => setOffOnly(v => !v)} count={all.filter(x => x.offs).length}>Écarts seulement</Chip>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{list.length} PJ</span>
      <button type="button" onClick={excel} disabled={!list.length} title={list.length ? undefined : "Aucun PJ dans ce filtre"} style={{ ...btn("sec", "sm"), marginLeft: "auto" }}>Exporter en Excel</button>
    </div>
    {list.length > 0 && <div style={{ display: "flex", gap: "8px 22px", flexWrap: "wrap", alignItems: "center", background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "10px 14px" }}>
      <b style={{ fontSize: FZ.sm }}>{g === "*" ? "Toutes gammes" : g} · {list.length} PJ</b>
      {keyCols.map(c => { const d = distribution(list, c.k), tot = list.length; return <span key={c.k} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink700 }}>
        <b style={{ fontWeight: 600 }}>{c.l}</b>{d.values.slice(0, 3).map(([v, n], i) => <span key={v} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <i aria-hidden="true" style={{ display: "inline-block", width: Math.max(6, n / tot * 80), height: 8, borderRadius: 4, background: i === 0 ? T.navy900 : T.amber500 }} />{v} ×{n}</span>)}
        {d.empty > 0 && <span style={{ color: T.ink500 }}>? ×{d.empty}</span>}</span>; })}
    </div>}
    <div style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, overflow: "auto", maxHeight: "calc(100dvh - 300px)", minHeight: 200 }}>
      {list.length ? <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}>
        <thead>
          <tr><th style={{ ...th, position: "sticky", top: 0, left: 0, zIndex: 3, background: T.card, borderBottom: "none" }} />{fams.map(f => <th key={f.l} colSpan={f.n} style={{ ...th, position: "sticky", top: 0, zIndex: 2, background: T.card, color: T.ink700, borderBottom: "none", paddingBottom: 0 }}>{f.l}</th>)}</tr>
          <tr><th style={{ ...th, position: "sticky", top: 24, left: 0, zIndex: 3, background: T.card }}>PJ · projet</th>{cols.map(c => <th key={c.k} style={{ ...th, position: "sticky", top: 24, zIndex: 2, background: T.card, whiteSpace: "nowrap" }}>{c.l}</th>)}</tr>
        </thead>
        <tbody>{list.map(x => <tr key={x.r.pj} className="e-hov" onClick={() => onOpen && onOpen(x.r.pj)} style={{ cursor: onOpen ? "pointer" : undefined }}>
          <td style={{ ...td, position: "sticky", left: 0, background: T.card, zIndex: 1 }}><button type="button" onClick={e => { e.stopPropagation(); onOpen && onOpen(x.r.pj); }} aria-label={"Ouvrir le passeport du " + x.r.pj} style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.etat} /></button>
            {nomOf(x.r) && <span title={nomOf(x.r)} style={{ display: "inline-block", verticalAlign: "middle", marginLeft: 8, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZ.xs, color: T.ink700 }}>{nomOf(x.r)}</span>}</td>
          {cols.map(c => { const v = x.cells[c.k]; return <td key={c.k} title={v.off ? "Référence de la gamme " + x.gk + " : " + v.ref : undefined} style={{ ...td, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: has(v.v) ? T.ink900 : T.ink300 }}>
            {v.off ? <span style={{ background: T.amber100, color: T.amber600, borderRadius: 6, padding: "1px 6px", fontWeight: 600 }}>≠ {v.v}</span> : has(v.v) ? v.v : x.filled ? "—" : "?"}</td>; })}
        </tr>)}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZ.sm }}>Aucun PJ dans ce filtre</p>}
    </div>
    <p style={{ margin: 0, fontSize: FZ.xs, color: T.ink500 }}>Lu dans la fiche de lancement de fab de chaque PJ · « ≠ » = différent de la référence de la gamme (Réglages du passeport) · « ? » = fiche pas encore remplie</p>
  </div>;
}
