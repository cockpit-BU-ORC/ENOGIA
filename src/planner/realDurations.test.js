import { workDays, realOfRow, realByGamme } from "./realDurations";

test("jours ouvrés, bornes incluses", () => {
  expect(workDays("2026-11-16", "2026-11-20")).toBe(5); // lundi → vendredi
  expect(workDays("2026-11-20", "2026-11-23")).toBe(2); // vendredi → lundi
  expect(workDays("2026-11-21", "2026-11-22")).toBe(0); // week-end
  expect(workDays("2026-11-20", "2026-11-19")).toBe(0);
  expect(workDays("", "2026-11-19")).toBeNull();
});

test("durées d'une machine : production jusqu'à la veille des tests, packing à partir du lendemain", () => {
  // production du lundi 02/11 au vendredi 13/11 (10 j), tests du lundi 16 au mercredi 18 (3 j), packing jeudi 19 et vendredi 20 (2 j)
  expect(realOfRow({ debutProd: "2026-11-02", tests: "2026-11-16", testsFin: "2026-11-18", finProd: "2026-11-20" })).toEqual({ production: 10, tests: 3, finProd: 2 });
  expect(realOfRow({ tests: "2026-11-16" })).toEqual({ production: null, tests: null, finProd: null });
});

test("par gamme : médiane des machines expédiées seulement", () => {
  const m = (pj, etat, tests, fin) => ({ pj, gamme: "180LT", etat, debutProd: "2026-11-02", tests, testsFin: fin, finProd: fin });
  const R = realByGamme([m("A", "SHIPPED", "2026-11-16", "2026-11-18"), m("B", "SHIPPED", "2026-11-09", "2026-11-13"), m("C", "SHIPPED", "2026-11-30", "2026-12-01"), m("D", "TESTS", "2026-11-04", "2026-11-04"),
    { pj: "E", gamme: "20LT", etat: "SHIPPED" }]);
  expect(R["180LT"]).toEqual({ n: 3, production: 10, tests: 3, finProd: null }); // production 10, 5, 20 → 10 ; tests 3, 5, 2 → 3 ; pas de packing mesurable
  expect(R["20LT"]).toEqual({ n: 1, production: null, tests: null, finProd: null });
});
