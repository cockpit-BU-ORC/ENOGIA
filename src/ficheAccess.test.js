import { ficheAccess } from "./ficheAccess";

const CHEFS = ["Lou Martin"];
test("propriétaire, admins et CdP nommé : fiche complète", () => {
  expect(ficheAccess({ owner: true, orcChefs: CHEFS }).view).toBe("full");
  expect(ficheAccess({ admin: true, role: "direction", orcChefs: CHEFS }).view).toBe("full");
  expect(ficheAccess({ role: "testeur", me: "lou martin ", orcChefs: CHEFS })).toEqual({ view: "full", other: false });
});
test("un chef de projet sur le PJ d'un collègue : complète, avec le bandeau", () => {
  expect(ficheAccess({ role: "cdp", me: "Sam Petit", orcChefs: CHEFS })).toEqual({ view: "full", other: true });
  expect(ficheAccess({ role: "cdp", me: "Lou Martin", orcChefs: CHEFS }).other).toBe(false);
});
test("direction non admin et autres rôles : Liste seulement ; chef d'atelier à part", () => {
  expect(ficheAccess({ role: "direction", me: "X", orcChefs: CHEFS }).view).toBe("liste");
  ["testeur", "achats", "sav", "daf", "autre", "chefdeprojetepc", ""].forEach(role => expect(ficheAccess({ role, orcChefs: CHEFS }).view).toBe("liste"));
  expect(ficheAccess({ role: "atelier", orcChefs: CHEFS }).view).toBe("atl");
});
