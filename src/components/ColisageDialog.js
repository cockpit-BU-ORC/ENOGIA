// v535 (demandé : « pour la liste colisage, permettre uniquement au CdP ORC de faire des ajouts dessus, comme des équipements supplémentaires, sous
// format Excel ; se baser sur le doc Excel en PJ, sans gérer les signatures ») : la liste de colisage d'un PJ = la machine (gamme, S/N) puis les
// équipements ajoutés par le chef de projet ORC (description, référence fournisseur, quantité). Export au format de la « Checklist interne
// départ » (OP002-DP004) : titre, date, tableau Description · Supplier reference · Quantity · Check ENOGIA, « Controlled by » en pied.
// Données : meta.colisage = [{ id, desc, ref, qty }] (fiche du PJ, savePjMetaOverride).
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel } from "../theme";
import { notify } from "./SharedUI";
import { askConfirm } from "../confirm";
import { useUnsavedGuard } from "../unsavedGuard";
import { AF } from "../autoFocusOk";

const uid = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const colisageOf = meta => (Array.isArray(meta && meta.colisage) ? meta.colisage.filter(x => x && x.id) : []);

export async function exportColisageXlsx({ r, meta, lines }) {
  const [{ loadExcel }, { xlPrint }] = await Promise.all([import("../exportExcel"), import("../xlPrint")]);
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Checklist Interne départ");
  ws.columns = [{ width: 55 }, { width: 38 }, { width: 11 }, { width: 17 }];
  const thin = { style: "thin", color: { argb: "FF98A2B3" } }, box = { top: thin, left: thin, bottom: thin, right: thin };
  ws.mergeCells("A4:D5"); const t = ws.getCell("A4"); t.value = "CHECKLIST INTERNE DÉPART"; t.font = { bold: true, size: 16 }; t.alignment = { horizontal: "center", vertical: "middle" };
  ws.mergeCells("A6:D6"); ws.getCell("A6").value = r.pj + (meta.nomProjet ? " · " + meta.nomProjet : ""); ws.getCell("A6").alignment = { horizontal: "center" }; ws.getCell("A6").font = { size: 12 };
  ws.mergeCells("A8:D8"); ws.getCell("A8").value = "Date : " + new Date().toLocaleDateString("fr-FR"); ws.getCell("A8").font = { bold: true };
  const head = ws.getRow(9); ["Description", "Supplier reference", "Quantity", "Check ENOGIA"].forEach((h, i) => { const c = head.getCell(i + 1); c.value = h; c.font = { bold: true }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7EBF1" } }; c.border = box; c.alignment = { horizontal: i >= 2 ? "center" : "left", vertical: "middle" }; });
  const rows = [["ORC " + (r.gamme || ""), meta.numSerie ? "S/N " + meta.numSerie : "S/N", 1], ...lines.map(l => [l.desc || "", l.ref || "", Number(l.qty) || 1])];
  rows.forEach((v, n) => { const row = ws.getRow(10 + n); v.forEach((x, i) => { const c = row.getCell(i + 1); c.value = x; c.border = box; c.alignment = { horizontal: i === 2 ? "center" : "left", vertical: "middle", wrapText: true }; });
    const ck = row.getCell(4); ck.value = "☐"; ck.border = box; ck.alignment = { horizontal: "center", vertical: "middle" }; ck.font = { size: 13 }; row.height = 20; });
  const end = 10 + rows.length + 1; ws.getCell("C" + end).value = "Controlled by :"; ws.getCell("C" + end).font = { bold: true };
  xlPrint(ws, "Checklist interne départ " + r.pj, 9);
  const buf = await wb.xlsx.writeBuffer(), blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Checklist_interne_depart_" + r.pj + "_" + new Date().toLocaleDateString("sv-SE") + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function ColisageDialog({ r, meta, canEdit, onSave, onClose }) {
  const L0 = colisageOf(meta);
  const [lines, setLines] = useState(L0), [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(lines) !== JSON.stringify(L0);
  useUnsavedGuard(dirty);
  const set = (id, k, v) => setLines(L => L.map(x => (x.id === id ? { ...x, [k]: v } : x)));
  const save = async () => { setBusy(true); const ok = await onSave({ colisage: lines.filter(x => String(x.desc || "").trim() || String(x.ref || "").trim()).map(x => ({ id: x.id, desc: String(x.desc || "").trim(), ref: String(x.ref || "").trim(), qty: Math.max(1, Number(x.qty) || 1) })) }); setBusy(false);
    if (ok !== false) { notify("Liste de colisage enregistrée", "ok"); onClose(); } };
  const del = async x => { if ((x.desc || x.ref) && !(await askConfirm({ title: "Retirer cette ligne ?", message: (x.desc || x.ref) + " sera retiré de la liste (à l'enregistrement).", confirmLabel: "Retirer" }))) return; setLines(L => L.filter(y => y.id !== x.id)); };
  const exp = async () => { try { await exportColisageXlsx({ r, meta, lines }); } catch (e) { console.error(e); notify("L'export Excel a échoué : " + e.message); } };
  const inp = { border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 13, padding: "6px 8px", minHeight: 32, width: "100%", boxSizing: "border-box" };
  const th = { textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" };
  const td = { padding: "6px 8px", borderBottom: "1px solid " + T.line, fontSize: 13, verticalAlign: "middle" };
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget && !dirty) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 2100, background: "rgba(8,12,28,.32)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={"Liste de colisage · " + r.pj} style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(1100px, 100%)", maxHeight: "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "16px 20px 8px" }}><span style={{ flex: 1 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 21, fontWeight: 600 }}>Liste de colisage · {r.pj}</b>
        <span style={{ fontSize: 12.5, color: T.ink500 }}>{canEdit ? "La machine, puis les équipements à expédier avec elle · export au format de la checklist interne départ" : "Lecture seule : seul le chef de projet ORC ajoute des équipements"}</span></span>
        <button type="button" onClick={onClose} style={btn("sec", "sm")}>Fermer</button></div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", padding: "4px 20px 12px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>Description</th><th scope="col" style={th}>Référence fournisseur</th><th scope="col" style={{ ...th, width: 90, textAlign: "right" }}>Quantité</th>{canEdit && <th scope="col" style={{ ...th, width: 40 }}><span className="enogia-sr">Retirer</span></th>}</tr></thead>
          <tbody><tr><td style={{ ...td, fontWeight: 600 }}>ORC {r.gamme}</td><td style={{ ...td, fontFamily: T.fontMono, fontSize: 12.5 }}>{meta.numSerie ? "S/N " + meta.numSerie : "S/N à fixer"}</td><td style={{ ...td, textAlign: "right" }}>1</td>{canEdit && <td style={td} />}</tr>
            {lines.map((x, n) => <tr key={x.id}>
              <td style={td}>{canEdit ? <input autoFocus={AF && n === lines.length - 1 && !x.desc} value={x.desc || ""} onChange={e => set(x.id, "desc", e.target.value)} aria-label="Description" placeholder="ex. Pompe de circulation" maxLength={140} style={inp} /> : x.desc}</td>
              <td style={td}>{canEdit ? <input value={x.ref || ""} onChange={e => set(x.id, "ref", e.target.value)} aria-label="Référence fournisseur" maxLength={80} style={{ ...inp, fontFamily: T.fontMono, fontSize: 12.5 }} /> : <span style={{ fontFamily: T.fontMono, fontSize: 12.5 }}>{x.ref}</span>}</td>
              <td style={{ ...td, textAlign: "right" }}>{canEdit ? <input type="number" min={1} value={x.qty || 1} onChange={e => set(x.id, "qty", e.target.value)} aria-label="Quantité" style={{ ...inp, textAlign: "right" }} /> : x.qty || 1}</td>
              {canEdit && <td style={td}><button type="button" onClick={() => del(x)} aria-label={"Retirer " + (x.desc || "la ligne")} title="Retirer la ligne" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", fontSize: 16, minWidth: 28, minHeight: 28 }}>×</button></td>}</tr>)}
            {!lines.length && <tr><td colSpan={canEdit ? 4 : 3} style={{ ...td, color: T.ink500 }}>{canEdit ? "Aucun équipement ajouté : « Ajouter un équipement » pour compléter la liste" : "Aucun équipement ajouté pour l'instant"}</td></tr>}</tbody></table>
        {canEdit && <button type="button" onClick={() => setLines(L => [...L, { id: uid(), desc: "", ref: "", qty: 1 }])} style={{ ...btn("sec", "sm"), marginTop: 10 }}>＋ Ajouter un équipement</button>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px 16px", borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
        <button type="button" onClick={exp} title={dirty ? "Exporte la liste affichée (enregistrez aussi vos changements)" : undefined} style={btn("sec", "md")}>Exporter en Excel</button>
        <span style={{ flex: 1 }} />{canEdit && <button type="button" disabled={busy || !dirty} title={!dirty ? "Aucun changement à enregistrer" : undefined} onClick={save} style={btn("pri", "md")}>Enregistrer</button>}</div>
    </div></div>, document.body);
}
