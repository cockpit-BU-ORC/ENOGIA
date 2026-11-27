// v605 : calculs de Finance › Tableau complet (repris de public/cashin.html)
import { boardKpis, alertItems, dateAlert, editRow, addRowTo, addPj, renamePj, pjList } from "./cashBoardModel";

const T0 = "2026-11-27";
const rows = [
  { id: "a", pj: "PJ2", jalon: "Acompte", montant: 100, factReelle: "2026-10-01", encReelle: "2026-10-20" },
  { id: "b", pj: "PJ2", jalon: "FAT", montant: 200, factReelle: "2026-10-15", encPrevue: "2026-11-14", delai: 30 },
  { id: "c", pj: "PJ1", jalon: "Livraison", montant: 300, factPrevue: "2026-12-05", delai: 30, encPrevue: "2027-01-04" },
  { id: "d", pj: "PJ1", jalon: "Génie civil", montant: 50, epc: true },
];

test("chiffres du haut : encaissé, facturé (dont retard), à facturer sous 30 j, reste", () => {
  const k = boardKpis(rows, T0);
  expect(k.paid).toBe(100);
  expect(k.inv).toBe(200);
  expect(k.late).toBe(200);
  expect(k.bill30).toBe(300);
  expect(k.rest).toBe(500); // EPC exclu
});
test("à traiter : retard de paiement en tête, puis facture à émettre", () => {
  const it = alertItems(rows, 15, T0);
  expect(it[0].kind).toBe("late");
  expect(it[0].r.id).toBe("b");
  expect(it.some(x => x.r.id === "c" && x.kind === "bill")).toBe(true);
  expect(it.some(x => x.r.id === "d")).toBe(false);
});
test("repère de date : dépassée, sous 14 jours", () => {
  expect(dateAlert(rows[1], "encPrevue", T0)).toBe("over");
  expect(dateAlert(rows[2], "factPrevue", T0)).toBe("soon"); // 8 jours
  expect(dateAlert(rows[0], "encReelle", T0)).toBe("");
});
test("modifier : la facture prévue recalcule l'encaissement prévu ; payé forcé et changement de PJ", () => {
  const { rows: r1 } = editRow(rows, "c", "factPrevue", "2026-12-10", T0);
  expect(r1.find(r => r.id === "c").encPrevue).toBe("2027-01-09");
  const { rows: r2 } = editRow(rows, "c", "payeForce", true, T0);
  expect(r2.find(r => r.id === "c").payeForce).toBe(true);
  const { rows: r3 } = editRow(rows, "c", "pj", "PJ2", T0);
  expect(r3.find(r => r.id === "c").pj).toBe("PJ2");
});
test("ajouter un jalon (délai repris) et un PJ, renommer un PJ", () => {
  const { rows: r1, id } = addRowTo(rows, "PJ1");
  expect(r1.findIndex(r => r.id === id)).toBe(4);
  expect(r1.find(r => r.id === id).delai).toBe(30);
  const { rows: r2, pj } = addPj(rows);
  expect(pj).toBe("PJ???");
  expect(addPj(r2).pj).toBe("PJ??? (2)");
  const doc = { rows, labels: { PJ1: "Projet un" }, totals: { PJ1: 400 }, owners: {} };
  const res = renamePj(doc, "PJ1", "PJ9");
  expect(res.doc.labels.PJ9).toBe("Projet un");
  expect(res.doc.totals.PJ9).toBe(400);
  expect(pjList(res.doc.rows)).toEqual(["PJ2", "PJ9"]);
  expect(renamePj(doc, "PJ1", "PJ2").error).toMatch(/existe déjà/);
});
