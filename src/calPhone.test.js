import { dayItems, nextJalon, agenda, countKinds, lateCards, LATE_FILTERS, pctIn, mondayIso } from "./calPhone";

const rows = [
  { pj: "PJ901", arrivee: "2026-12-01", tests: "2026-12-10", testsFin: "2026-12-16", finProd: "2026-12-18", depart: "2026-12-21", drift: 11, etat: "TESTS" },
  { pj: "PJ902", arrivee: "2026-12-14", tests: "2027-01-05", testsFin: "2027-01-08", depart: "2027-01-12", drift: 0, etat: "MONTAGE_MECA" },
  { pj: "PJ903", arrivee: "2026-11-01", tests: "2026-11-10", testsFin: "2026-11-12", depart: "2026-12-16", drift: 3, etat: "SHIPPED" },
];

test("un jour : les PJ en cours, où en est la tâche (jours ouvrés), les jalons du jour", () => {
  const { items, jal } = dayItems(rows, "2026-12-14", [{ start: "2026-12-11", end: "2026-12-11" }]);
  const t = items.find(x => x.pj === "PJ901");
  expect(t.op.label).toBe("Tests");
  expect([t.n, t.tot]).toEqual([2, 4]); // 10 déc, (11 fermé), 14 → 16 : 4 jours ouvrés, le 14 est le 2e
  expect(t.dep).toBe("2026-12-21");
  expect(jal.map(j => j.pj + ":" + j.k)).toEqual(["PJ902:arr"]);
});
test("prochain jalon après un jour", () => {
  expect(nextJalon(rows, "2026-12-14")).toMatchObject({ pj: "PJ903", k: "dep", d: "2026-12-16" });
  expect(nextJalon(rows, "2027-02-01")).toBeNull();
});
test("agenda par semaine et par mois, filtré par sorte de jalon", () => {
  const W = agenda(rows, "2026-12-15", "week", 2);
  expect(W[0]).toMatchObject({ a: "2026-12-14", b: "2026-12-20" });
  expect(W[0].items.map(i => i.pj + ":" + i.k)).toEqual(["PJ902:arr", "PJ903:dep"]);
  expect(W[1].items.map(i => i.pj + ":" + i.k)).toEqual(["PJ901:dep"]);
  const M = agenda(rows, "2026-12-15", "month", 2, "dep");
  expect(M.map(m => m.a + ">" + m.b)).toEqual(["2026-12-01>2026-12-31", "2027-01-01>2027-01-31"]);
  expect(M[1].items.map(i => i.pj)).toEqual(["PJ902"]);
  expect(countKinds(rows, "2026-12-01", "2026-12-31")).toEqual({ all: 4, dep: 2, arr: 2, visit: 0 });
  expect(mondayIso("2026-12-20")).toBe("2026-12-14");
});
test("Retards en cartes : écart, déclaré, reste à expliquer ; expédiés exclus ; le plus en retard d'abord", () => {
  const C = lateCards(rows, { PJ901: [{ type: "Retard fournisseur", days: 6 }, { type: "", days: 9 }] });
  expect(C.map(c => c.pj)).toEqual(["PJ901", "PJ902"]);
  expect(C[0]).toMatchObject({ drift: 11, declared: 6, unexplained: 5, init: "2026-12-10", dep: "2026-12-21" });
  expect(C.filter(LATE_FILTERS.late).length).toBe(1);
  expect(C.filter(LATE_FILTERS.explain).map(c => c.pj)).toEqual(["PJ901"]);
  expect(pctIn({ from: "2026-12-01", to: "2026-12-11" }, "2026-12-06")).toBe(50);
});
