import { firstPass, planReliability } from "./kpiQuality";
import { setStatus, planOf } from "./testPlan";

test("setStatus garde le premier échec d'un test (ko1), même après un succès", () => {
  let p = planOf({}, "PJ1");
  p = setStatus(p, "interne", "i1", "ko", "A", "2026-11-20T08:00:00Z");
  p = setStatus(p, "interne", "i1", "ko", "A", "2026-11-21T08:00:00Z");
  p = setStatus(p, "interne", "i1", "ok", "A", "2026-11-22T08:00:00Z");
  expect(p.st.interne.i1).toBe("ok");
  expect(p.ko1.interne.i1).toBe("2026-11-20T08:00:00Z");
  expect(setStatus(planOf({}, "PJ2"), "interne", "i2", "ok").ko1).toBeUndefined();
});

test("tests réussis du premier coup : un test repassé après un échec ne compte pas", () => {
  const doc = { plans: {
    PJ1: { st: { interne: { i1: "ok", i2: "ok", i3: "ko", i4: "wip" } }, ko1: { interne: { i2: "2026-11-20" } } },
    PJ2: { st: { interne: { i1: "ok", i2: "ok" } } } } };
  const f = firstPass(doc, [{ pj: "PJ1", gamme: "180LT" }, { pj: "PJ2", gamme: "20LT" }, { pj: "PJ3", gamme: "20LT" }]);
  expect([f.total, f.ok1, f.fails, f.pct]).toEqual([5, 3, 2, 60]);
  expect(f.byGamme.map(g => [g.k, g.total, g.ok1, g.pct])).toEqual([["180LT", 3, 1, 33], ["20LT", 2, 2, 100]]);
  expect(f.byTest.map(t => [t.fails, t.total])).toEqual([[1, 1], [1, 2]]); // à égalité d'échecs : par nom (Carte SIM, puis Debug ORC)
  expect(firstPass(null, []).pct).toBeNull();
});

test("fiabilité du planning : jalons passés tenus à 2 jours près du planning initial", () => {
  const ini = { PJ1: { arrivee: "2026-10-01", tests: "2026-11-02", finProd: "2026-11-10", depart: "2026-11-25" }, PJ2: { arrivee: "2026-10-05", depart: "2026-11-10" } };
  const rows = [{ pj: "PJ1", arrivee: "2026-10-02", tests: "2026-11-09", finProd: "2026-11-18", depart: "2026-12-05" }, // arrivée tenue, tests +7, fin de prod +8, départ à venir
    { pj: "PJ2", arrivee: "2026-10-05", depart: "2026-11-06" }, { pj: "PJ3", arrivee: "2026-10-01" }]; // PJ2 : départ −4 ; PJ3 : pas d'initial
  const r = planReliability(rows, ini, "2026-11-20");
  expect([r.total, r.kept, r.pct]).toEqual([5, 2, 40]);
  expect(r.bySteps.map(s => [s.k, s.total, s.kept])).toEqual([["arrivee", 2, 2], ["tests", 1, 0], ["finProd", 1, 0], ["depart", 1, 0]]);
  expect(r.off.map(x => [x.pj, x.k, x.delta])).toEqual([["PJ1", "finProd", 8], ["PJ1", "tests", 7], ["PJ2", "depart", -4]]);
  expect(planReliability([], {}).pct).toBeNull();
});
