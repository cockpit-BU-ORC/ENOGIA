// v802 : une intervention datée s'affiche toujours au planning SAV (dates remises en forme, personne hors de l'équipe, frise étendue)
import { interDates, normInters, offTeam, planBars, planDays, canonOf } from "./savModel";
test("interDates : une seule date, dates inversées, heure", () => {
  expect(interDates({ a: "2026-12-10" })).toEqual({ a: "2026-12-10", b: "2026-12-10" });
  expect(interDates({ b: "2026-12-12" })).toEqual({ a: "2026-12-12", b: "2026-12-12" });
  expect(interDates({ a: "2026-12-15", b: "2026-12-11" })).toEqual({ a: "2026-12-11", b: "2026-12-15" });
  expect(interDates({ a: "2026-12-10T08:00:00", b: "2026-12-11" })).toEqual({ a: "2026-12-10", b: "2026-12-11" });
  expect(interDates({})).toEqual({ a: "", b: "" });
});
test("personne hors de l'équipe : une ligne à part, barre gardée", () => {
  const techs = ["Lou Martin"], I = normInters({ "INT-089": { pj: "PJ1", a: "2026-12-10", resp: "Sam Durand" }, "INT-090": { pj: "PJ2", a: "2026-12-10", b: "2026-12-11", resp: "lou martin", st: "Annulée" } }, canonOf(techs));
  expect(offTeam(I, techs)).toEqual(["Sam Durand"]);
  expect(planBars(I, techs)["Sam Durand"].map(b => b.id)).toEqual(["INT-089"]);
});
test("planDays couvre une intervention lointaine", () => {
  const D = planDays("2026-12-10", { x: { a: "2028-03-02", b: "2028-03-04" } });
  expect(D[D.length - 1]).toBe("2028-12-31");
});
test("v804 : deux interventions de la même personne aux mêmes dates restent deux barres", () => {
  const techs = ["Sam Petit"], I = normInters({ "INT-086": { pj: "PJ902", a: "2026-12-21", b: "2026-12-23", resp: "Sam Petit" }, "INT-089": { pj: "PJ901", a: "2026-12-22", b: "2026-12-23", resp: "Sam Petit" } }, canonOf(techs));
  expect(planBars(I, techs)["Sam Petit"].map(b => b.id).sort()).toEqual(["INT-086", "INT-089"]);
});
