// v605 : calculs de Finance › Tableau complet (repris de public/cashin.html)
import { boardKpis, alertItems, dateAlert, editRow, addRowTo, addPj, renamePj, pjList, payDelay, dueInfo, clientDelay, agedBalance, financeKpis, cashMonths, quickAction, weeksAhead } from "./cashBoardModel";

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

// v607 : délais de paiement, échéance, balance âgée, cash par mois, actions du menu de statut
test("délai de paiement réel et échéance d'un jalon", () => {
  const paid = { id: "p", pj: "PJ3", montant: 10, factReelle: "2026-09-01", encReelle: "2026-10-11", delai: 30 };
  expect(payDelay(paid)).toBe(40);
  expect(dueInfo(paid, T0).text).toBe("Payé en 40 j");
  expect(dueInfo(paid, T0).tone).toBe("bad");
  expect(dueInfo(rows[1], T0).text).toBe("+13 j de retard");
  expect(dueInfo(rows[2], T0).text).toBe("Facture dans 8 j");
  expect(clientDelay([paid], "PJ3")).toEqual({ avg: 40, ctr: 30, n: 1, list: [40] });
});
test("balance âgée et six chiffres du haut", () => {
  const extra = [...rows, { id: "e", pj: "PJ3", montant: 70, factReelle: "2026-11-20", encPrevue: "2026-12-20", delai: 30 }];
  const a = agedBalance(extra, T0);
  expect(a.tot).toBe(270);
  expect(a.buckets.d30.s).toBe(200);
  expect(a.buckets.notdue.n).toBe(1);
  const k = financeKpis(rows, T0);
  expect(k.paidY).toBe(100);
  expect(k.avg).toBe(19);
  expect(k.onTime).toBe(0);
});
test("cash par mois : colonnes continues, totaux et écart cumulé", () => {
  const c = cashMonths(rows, "enc", T0);
  expect(c.months[0]).toBe("2026-10");
  expect(c.months[c.months.length - 1]).toBe("2027-01");
  const nov = c.cols.find(x => x.m === "2026-11");
  expect(nov.late).toBe(200);
  expect(c.tot).toBe(600);
  expect(c.pjs.map(x => x.pj)).toEqual(["PJ1", "PJ2"]);
  expect(weeksAhead(rows, T0).late).toBe(200);
  // initial : encaissement initial, à défaut prévu, à défaut reçu (comme l'export Excel)
  expect(c.init).toBe(600);
  expect(c.cols.find(x => x.m === "2026-10").init).toBe(100);
  // v782 : chaque case garde une part par statut, payé d'abord, en retard en dernier
  Object.values(c.pjs[0].cells).concat(Object.values(c.pjs[1].cells)).forEach(cell => {
    expect(cell.parts.reduce((a, p) => a + p.s, 0)).toBe(cell.s);
    expect(cell.parts.map(p => p.k)).toEqual(["paid", "inv", "fc", "late"].filter(k => cell.parts.some(p => p.k === k)));
  });
});
test("menu de statut : facture émise, paiement reçu, relance", () => {
  const f = quickAction(rows, "c", "fact", "2026-11-27", T0);
  expect(f.rows.find(r => r.id === "c").encPrevue).toBe("2026-12-27");
  expect(f.msg).toMatch(/facture émise le 27 nov\./);
  const p = quickAction(rows, "b", "pay", "2026-11-27", T0);
  expect(p.rows.find(r => r.id === "b").encReelle).toBe("2026-11-27");
  expect(p.msg).toMatch(/en 43 j/);
  expect(quickAction(rows, "b", "relance", null, T0).rows.find(r => r.id === "b").note).toMatch(/^Relance envoyée le 27 nov./);
});

// v609 : un jalon sans identifiant (ou en double) ne fait plus passer plusieurs jalons « payé » d'un coup
test("identifiants absents ou en double : réparés, et une action ne touche qu'un jalon", () => {
  const { ensureIds, setEncReelle } = require("./cashinModel");
  const bad = [{ pj: "PJ1", jalon: "A", montant: 10, factReelle: "2026-10-01" }, { pj: "PJ1", jalon: "B", montant: 20, factReelle: "2026-10-02" }, { id: "x", pj: "PJ2", jalon: "C", montant: 30 }, { id: "x", pj: "PJ2", jalon: "D", montant: 40 }];
  const f = ensureIds(bad);
  expect(f.fixed).toBe(3);
  expect(new Set(f.rows.map(r => r.id)).size).toBe(4);
  expect(ensureIds(bad).rows.map(r => r.id)).toEqual(f.rows.map(r => r.id)); // stable d'une lecture à l'autre
  expect(ensureIds(f.rows).fixed).toBe(0);
  expect(setEncReelle(bad, undefined, "2026-11-27", T0).filter(r => r.encReelle).length).toBe(0);
  expect(setEncReelle(bad, "x", "2026-11-27", T0).filter(r => r.encReelle).length).toBe(1);
  expect(editRow(bad, undefined, "encReelle", "2026-11-27", T0).rows.filter(r => r.encReelle).length).toBe(0);
  expect(editRow(bad, "x", "encReelle", "2026-11-27", T0).rows.filter(r => r.encReelle).length).toBe(1);
  expect(quickAction(bad, "x", "pay", "2026-11-27", T0).rows.filter(r => r.encReelle).length).toBe(1);
});
