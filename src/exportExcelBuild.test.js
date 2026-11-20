// v443 (audit V433, G1 / G2) : l'export du planning porte « Début prod » entre Arrivée et Tests, les colonnes suivantes sont décalées
// d'un cran, et la feuille reçoit sa mise en page d'impression. ExcelJS est chargé du réseau dans le site : ici, un classeur factice
// qui note ce qu'on lui écrit (le fichier réel n'est donc pas ouvert par ce test).
import { buildPlanningWorkbook, XL_COLUMNS } from "./exportExcelBuild";

const pal = { header: "#18202E", line: "#DDE2EA", ink: "#101828", muted: "#52607A", red: "#B8331A", green: "#3B6620", bar: "#076477", gamme: {}, etat: {} };
function fakeExcel() {
  const sheet = { rows: {}, cols: {}, cf: [],
    addTable(t) { this.table = t; }, getColumn(i) { return (this.cols[i] = this.cols[i] || {}); },
    getRow(i) { const cells = (this.rows[i] = this.rows[i] || {}); const cell = c => (cells[c] = cells[c] || {}); return { eachCell(a, b) { const f = b || a; for (let c = 1; c <= XL_COLUMNS.length; c++) f(cell(c), c); }, getCell: cell }; },
    addConditionalFormatting(x) { this.cf.push(x); } };
  return { sheet, Workbook: function () { this.addWorksheet = () => sheet; } };
}

test("export du planning : colonne Début prod, colonnes décalées, en-tête et pied d'impression", () => {
  const X = fakeExcel();
  buildPlanningWorkbook(X, [{ pj: "PJ901", projet: "Papeterie du Nord", gamme: "180LT", etat: "TESTS", etatLabel: "Tests", arrivee: "2026-10-01", debutProd: "2026-10-05", testsDebut: "2026-11-02", testsFin: "2026-11-06", finProd: "2026-11-10", depart: "2026-11-20", drift: 4, avancement: 85 }], pal);
  const ws = X.sheet, r = ws.table.rows[0], iso = d => d.toISOString().slice(0, 10);
  expect(XL_COLUMNS.map(c => c[0]).slice(7, 10)).toEqual(["Arrivée", "Début prod", "Tests (début)"]);
  expect(r.length).toBe(XL_COLUMNS.length);
  expect([iso(r[7]), iso(r[8]), iso(r[9]), iso(r[12])]).toEqual(["2026-10-01", "2026-10-05", "2026-11-02", "2026-11-20"]);
  expect([r[13], r[14]]).toEqual([4, 0.85]); // dérive, avancement
  expect(ws.rows[2][13].numFmt).toBe("dd/mm/yyyy"); // départ
  expect(ws.rows[2][14].numFmt).toBe("+0;-0;0"); // dérive
  expect(ws.rows[2][15].numFmt).toBe("0%"); // avancement
  expect(ws.cf[0].ref).toBe("O2:O2");
  expect(ws.headerFooter.oddFooter).toBe("&CPage &P / &N");
  expect(ws.pageSetup.printTitlesRow).toBe("1:1");
});
