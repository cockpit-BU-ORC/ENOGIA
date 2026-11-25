// Document de la page Production ORC (planning/prodAtelier : tâches, accès, correcteurs) — garde-fous d'enregistrement et planning gelé
// (ex-src/prodAtelier.test.js de la V544 ; l'ancienne page Production atelier est retirée en V586, ces règles servent toujours)
import { atelierRows, ATELIER_ETATS } from "./components/ProdOrc";
import { safeItem, frozenRows } from "./prodAtelierSafe";

describe("Production ORC : document de la page", () => {
  test("machines à l'atelier et arrivées des 6 semaines", () => {
    const rows = [{ pj: "A", etat: "ELEC", depart: "2026-12-20" }, { pj: "B", etat: "MONTAGE", depart: "2026-12-10" }, { pj: "C", etat: "NOT ORDERED", arrivee: "2026-12-01" },
      { pj: "D", etat: "NOT ORDERED", arrivee: "2027-03-01" }, { pj: "E", etat: "SHIPPED", arrivee: "2026-11-01" }];
    const r = atelierRows(rows, "2026-11-24");
    expect(r.inShop.map(x => x.pj)).toEqual(["B", "A"]);
    expect(r.coming.map(x => x.pj)).toEqual(["C"]);
    expect(ATELIER_ETATS).toContain("TESTS");
  });
  test("garde-fous d'enregistrement", () => {
    expect(safeItem("taches", "t1", { t: "x" }).value).toEqual({ t: "x" });
    expect(safeItem("access", "x", {}).error).toBeTruthy();
    expect(safeItem("../x", "t1", {}).error).toBeTruthy();
    expect(safeItem("taches", "a/b", {}).error).toBeTruthy();
    expect(safeItem("taches", "t1", { t: "x".repeat(60000) }).error).toBeTruthy();
    const c = {}; c.c = c; expect(safeItem("taches", "t1", c).error).toBeTruthy();
    expect(safeItem("taches", "t1", { f: () => 1, d: 2 }).value).toEqual({ d: 2 });
  });
  test("planning gelé", () => {
    const L = frozenRows([{ pj: "A", etat: "ELEC", x: 1 }, { pj: "S", etat: "SLOT_LIBRE" }]);
    expect(L).toHaveLength(1); expect(Object.isFrozen(L)).toBe(true); expect(Object.isFrozen(L[0])).toBe(true); expect(L[0].x).toBeUndefined();
  });
});
