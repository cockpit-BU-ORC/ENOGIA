// v605 — export Excel de Finance › Tableau complet (repris de l'export de public/cashin.html) : Synthèse (une ligne par PJ),
// Jalons (le détail, écarts repliés) et Cash par mois (initial, encaissé, prévu, cumuls). Chargé à la demande.
import { loadExcel } from "./exportExcel";
import { xlPrint } from "./xlPrint";
import { statusOf } from "./cashinLink";
import { groupStats, monthly, ECARTS } from "./cashinModel";
import { pjList, pjTotal, ST_LABEL } from "./cashBoardModel";

const EUR = '#,##0 "€"', DATE = "dd/mm/yyyy";
const C = { ink: "FF101828", mute: "FF52607A", faint: "FF98A2B3", rule: "FF344054", head: "FFE9EDF3", line: "FFDDE2EA" };
const GREEN = "FF3B6620", RED = "FFB8331A";
const FILL = { paid: ["FFB4DDB9", "FF17321D"], invoiced: ["FFDCE6F0", "FF0D3B66"], tobill: ["FFE3F2F6", "FF1E5263"], late: ["FFF3D4D1", "FF7C2D29"], future: ["FFECEAE6", "FF4F565E"], epc: ["FFECEAE6", "FF4F565E"] };
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const dObj = iso => (iso ? new Date(iso + "T12:00:00") : null);
const head = (ws, n, row, isNum) => { const r = ws.getRow(row); r.height = 22; for (let i = 1; i <= n; i++) { const c = r.getCell(i); c.font = { bold: true, size: 10, color: { argb: C.ink } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.head } }; c.alignment = { vertical: "middle", horizontal: isNum && isNum(i) ? "right" : "left", wrapText: true }; c.border = { bottom: { style: "thin", color: { argb: C.rule } } }; } };
const body = (r, n) => { r.height = 18; for (let i = 1; i <= n; i++) { const c = r.getCell(i); c.font = c.font || { size: 10, color: { argb: C.ink } }; c.alignment = { vertical: "middle" }; c.border = { bottom: { style: "hair", color: { argb: C.line } } }; } };

export function buildCashinWorkbook(ExcelJS, doc, today) {
  const rows = (doc && doc.rows) || [], labels = (doc && doc.labels) || {}, owners = (doc && doc.owners) || {};
  const k = r => statusOf(r, today).k, wb = new ExcelJS.Workbook(); wb.creator = "Cockpit BU ORC"; wb.created = new Date();
  // 1 · Synthèse
  const w1 = wb.addWorksheet("Synthèse", { views: [{ state: "frozen", ySplit: 1 }] });
  const c1 = [["PJ", 12], ["Nom du projet", 26], ["Responsable", 18], ["Montant du projet", 18], ["Jalons", 9], ["Payés", 9], ["Encaissé", 16], ["Facturé, en attente", 18], ["Reste à facturer", 17], ["% encaissé", 12], ["Prochain encaissement", 19]];
  w1.columns = c1.map(c => ({ header: c[0], width: c[1] }));
  const T = { t: 0, n: 0, p: 0, a: 0, i: 0, b: 0 };
  pjList(rows).forEach(pj => {
    const g = groupStats(rows.filter(r => r.pj === pj), today), tot = pjTotal(doc, pj); T.t += tot; T.n += g.n; T.p += g.paidN; T.a += g.paid; T.i += g.inv; T.b += g.toBill;
    const r = w1.addRow([pj, labels[pj] || null, owners[pj] || null, tot, g.n, g.paidN, g.paid, g.inv, g.toBill, tot ? g.paid / tot : null, dObj(g.next)]); body(r, c1.length);
    [4, 7, 8, 9].forEach(i => { r.getCell(i).numFmt = EUR; }); r.getCell(10).numFmt = "0%"; r.getCell(11).numFmt = DATE; r.getCell(1).font = { bold: true, size: 10, color: { argb: C.ink } };
    if (g.n && g.epc >= g.total && g.total > 0) for (let e = 1; e <= c1.length; e++) r.getCell(e).font = { italic: true, size: 10, color: { argb: C.faint } };
  });
  const tr = w1.addRow(["Total", null, null, T.t, T.n, T.p, T.a, T.i, T.b, T.t ? T.a / T.t : null, null]);
  [4, 7, 8, 9].forEach(i => { tr.getCell(i).numFmt = EUR; }); tr.getCell(10).numFmt = "0%";
  tr.eachCell({ includeEmpty: true }, c => { c.font = { bold: true, size: 10, color: { argb: C.ink } }; c.border = { top: { style: "medium", color: { argb: C.rule } } }; });
  head(w1, c1.length, 1, i => i >= 4); w1.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: c1.length } };
  w1.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }; xlPrint(w1, "Finance · synthèse par PJ");
  // 2 · Jalons
  const w2 = wb.addWorksheet("Jalons", { views: [{ state: "frozen", xSplit: 3, ySplit: 1 }] });
  const c2 = [["PJ", 11], ["Nom du projet", 22], ["Jalon", 40], ["% du projet", 10], ["Montant", 14], ["Statut", 14], ["Délai (j)", 9], ["Facture initiale", 13], ["Encaissement initial", 14], ["Facture prévue", 13], ["Encaissement prévu", 14], ["Facture émise", 13], ["Paiement client", 14], ...ECARTS.map(e => [e.short, 14]), ["Causes", 30], ["Commentaire", 40]];
  w2.columns = c2.map(c => ({ header: c[0], width: c[1] }));
  for (let i = 14; i < 14 + ECARTS.length; i++) { w2.getColumn(i).outlineLevel = 1; w2.getColumn(i).hidden = true; } // pas d'outlineProperties avec fitToPage (V371)
  rows.forEach(r => {
    const s = k(r), t = pjTotal(doc, r.pj), cz = (r.causes || []).filter(x => x.c).map(x => x.c + (x.d ? " (" + x.d + " j)" : "")).join(" ; ");
    const row = w2.addRow([r.pj, labels[r.pj] || null, r.jalon || null, r.montant && t ? r.montant / t : null, r.montant == null ? null : Number(r.montant), ST_LABEL[s] + (r.payeForce ? " (forcé)" : ""), r.delai, dObj(r.factInit), dObj(r.encInit), dObj(r.factPrevue), dObj(r.encPrevue), dObj(r.factReelle), dObj(r.encReelle), ...ECARTS.map(e => e.fn(r, today)), cz || null, r.note || null]);
    body(row, c2.length); row.getCell(4).numFmt = "0%"; row.getCell(5).numFmt = EUR; [8, 9, 10, 11, 12, 13].forEach(i => { row.getCell(i).numFmt = DATE; });
    for (let i = 14; i < 14 + ECARTS.length; i++) { const c = row.getCell(i); c.numFmt = "+0;-0;0"; if (c.value > 0) c.font = { size: 10, color: { argb: RED } }; else if (c.value < 0) c.font = { size: 10, color: { argb: GREEN } }; }
    row.getCell(1).font = { bold: true, size: 10, color: { argb: C.ink } };
    const sc = row.getCell(6), f = FILL[s] || FILL.future; sc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: f[0] } }; sc.font = { size: 10, color: { argb: f[1] } };
    if (r.epc) [2, 3, 4, 5].forEach(i => { row.getCell(i).font = { italic: true, size: 10, color: { argb: C.faint } }; });
  });
  head(w2, c2.length, 1, i => i === 4 || i === 5 || i === 7 || (i >= 14 && i < 14 + ECARTS.length)); w2.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: c2.length } };
  w2.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 8 }; xlPrint(w2, "Finance · jalons");
  // 3 · Cash par mois
  const w3 = wb.addWorksheet("Cash par mois", { views: [{ state: "frozen", ySplit: 1 }] });
  const c3 = [["Mois", 16], ["Initial", 15], ["Encaissé réel", 15], ["Prévu actualisé", 16], ["Réel + actualisé", 17], ["Écart", 13], ["Cumul initial", 15], ["Cumul actualisé", 16]];
  w3.columns = c3.map(c => ({ header: c[0], width: c[1] }));
  const m = monthly(rows, today); let ci = 0, ca = 0;
  const add = (label, init, paid, fc) => { ci += init; ca += paid + fc; const r = w3.addRow([label, init, paid, fc, paid + fc, paid + fc - init, ci, ca]); body(r, 8); for (let i = 2; i <= 8; i++) r.getCell(i).numFmt = EUR; const e = r.getCell(6); if (e.value < 0) e.font = { size: 10, color: { argb: RED } }; else if (e.value > 0) e.font = { size: 10, color: { argb: GREEN } }; };
  m.months.forEach(x => add(MOIS[+x.key.slice(5, 7) - 1] + " " + x.key.slice(0, 4), x.init, x.paid, x.fc));
  if (m.nodate.init || m.nodate.fc) add("Sans date", m.nodate.init, 0, m.nodate.fc);
  head(w3, c3.length, 1, i => i >= 2);
  w3.pageSetup = { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }; xlPrint(w3, "Finance · cash par mois");
  return wb;
}

export async function exportCashin(doc, today) {
  if (!doc || !(doc.rows || []).length) throw new Error("rien à exporter pour l'instant");
  const ExcelJS = await loadExcel(), wb = buildCashinWorkbook(ExcelJS, doc, today);
  const buf = await wb.xlsx.writeBuffer(), blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "Finance_jalons_" + new Date().toLocaleDateString("fr-FR").replaceAll("/", "-") + ".xlsx";
  document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
