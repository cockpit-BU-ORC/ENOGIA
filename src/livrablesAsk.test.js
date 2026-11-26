// v588 : date de demande d'un livrable choisie ; vide = noté, à demander (pas compté « en attente »)
import { isAsked, livStats } from "./livrables";

test("v588 : livrables à demander", () => {
  const L = [{ id: "a", demandeAt: "2026-11-20", deadline: "2026-12-01", hist: [] }, { id: "b", demandeAt: null, deadline: "", hist: [] }, { id: "c", demandeAt: null, livre: true, livreAt: "2026-11-25", hist: [] }];
  expect(isAsked(L[0])).toBe(true); expect(isAsked(L[1])).toBe(false);
  expect(livStats(L, "2026-11-26")).toMatchObject({ wait: 1, todo: 1, late: 0 });
});
