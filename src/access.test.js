import { levelOf, myAccess, levelsOf, roleSummary, DEFAULT_LEVELS, ACCESS_PAGES, slugRole, atLeast, setLevel, copyRole } from "./access";

test("v305 : niveaux par défaut, minimum de l'accueil, rôle vide = Autres", () => {
  expect(levelOf(null, "turbines", "turbines")).toBe("a");
  expect(levelOf(null, "", "planning")).toBe("r");
  expect(levelOf(null, "", "finance")).toBe("n");
  const doc = { on: true, levels: { home: { autre: "n" }, finance: { cdp: "r" } } };
  expect(levelOf(doc, "autre", "home")).toBe("r"); // l'accueil ne se masque pas
  expect(levelOf(doc, "cdp", "finance")).toBe("r");
  expect(levelOf(doc, "inconnu", "tests")).toBe("n");
  expect(Object.keys(DEFAULT_LEVELS).sort()).toEqual(ACCESS_PAGES.map(p => p.id).sort());
});

test("v305 : droits de la personne connectée — super admin, toujours appliqué (v698)", () => {
  expect(Object.values(myAccess(null, "", true)).every(l => l === "a")).toBe(true);
  expect(myAccess({ on: false }, "cdp", false).finance).toBe("n"); // v698 : « on » ne compte plus
  expect(myAccess({ on: false, levels: { prodorc: { atelier: "w" } } }, "atelier", false).prodorc).toBe("w");
  const me = myAccess({ on: true, levels: { achats: { achats: "w" } } }, "achats", false);
  expect(me.achats).toBe("w"); expect(me.finance).toBe("n"); expect(atLeast(me.planning, "r")).toBe(true);
});

test("v305 : matrice complète, résumé, identifiant de rôle", () => {
  const lv = levelsOf({ roles: [{ id: "x", name: "X" }], levels: { tests: { x: "a" } } });
  expect(lv.tests.x).toBe("a"); expect(lv.home.x).toBe("r");
  expect(roleSummary(lv, "x")).toBe("2 pages, admin sur 1");
  expect(slugRole("Qualité", ["qualite"])).toBe("qualite2");
});

test("v308 : sous-pages — suivent la page, catalogue réservé aux admins, page = plus haut de ses sous-pages", () => {
  expect(levelOf(null, "cdp", "planning.gantt")).toBe("r");
  expect(levelOf(null, "resptest", "tests.catalog")).toBe("n");
  expect(levelOf(null, "direction", "tests.catalog")).toBe("a");
  let lv = levelsOf(null);
  lv = setLevel(lv, "turbines", "cdp", "r");
  expect(lv["turbines.prod"].cdp).toBe("r"); expect(lv["turbines.orc"].cdp).toBe("r");
  lv = setLevel(lv, "turbines.prod", "cdp", "n");
  expect(lv.turbines.cdp).toBe("r");
  lv = setLevel(lv, "turbines.orc", "cdp", "w");
  expect(lv.turbines.cdp).toBe("w");
  lv = setLevel(lv, "home", "cdp", "n");
  expect(lv.home.cdp).toBe("r");
  const c = copyRole(lv, "cdp", "sav");
  expect(c["turbines.orc"].sav).toBe("w"); expect(c["turbines.prod"].sav).toBe("n");
  const me = myAccess({ on: true, levels: c }, "sav", false);
  expect(me["turbines.prod"]).toBe("n"); expect(me.turbines).toBe("w");
});

test("v617 : SAV / MES › Compétences pour l'équipe SAV, même en Lecture", () => {
  const doc = { on: true, levels: { sav: { sav: "r" } } };
  expect(levelOf(doc, "sav", "sav.competences")).toBe("r");
  expect(levelOf(null, "sav", "sav.competences")).toBe("a");
  expect(levelOf(null, "direction", "sav.competences")).toBe("n");
  expect(levelOf(null, "cdp", "sav.competences")).toBe("n");
  expect(levelOf({ on: true, levels: { "sav.competences": { direction: "r" } } }, "direction", "sav.competences")).toBe("r");
  expect(myAccess(doc, "sav", false)["sav.competences"]).toBe("r");
});

test("peoplePages : une ligne par personne, propriétaire Admin partout, autres selon leur rôle", () => {
  const { peoplePages, levelsOf } = require("./access");
  const L = levelsOf(null);
  const rows = peoplePages({ people: [{ email: "Boss@x.com", name: "B" }, { email: "d@x.com", name: "D" }, { email: "z@x.com", name: "Z" }], owners: ["boss@x.com"], roleOf: e => (e === "d@x.com" ? "direction" : ""), levels: L, pages: [{ id: "planning" }, { id: "achats" }] });
  expect(rows[0]).toMatchObject({ owner: true, lv: { planning: "a", achats: "a" }, admin: 2 });
  expect(rows[1]).toMatchObject({ role: "direction", lv: { planning: "a", achats: "r" }, seen: 2, write: 1, admin: 1 });
  expect(rows[2]).toMatchObject({ role: "autre", lv: { planning: "r", achats: "n" }, seen: 1, admin: 0 });
});
