import { tachesOf, tacheState, etatArrivee, PARCOURS_DEPART, EMPTY_ONB } from "./components/OnboardingRh";
import { makeDemoOnb } from "./onboardingDemo";
const { check } = require("../scripts/onboarding-import");

test("v637 : parcours de départ tant que rien n'est enregistré, puis le parcours enregistré trié par phase", () => {
  expect(tachesOf(EMPTY_ONB).map(t => t.id)).toEqual(PARCOURS_DEPART.map(t => t.id));
  const L = tachesOf({ taches: { b: { l: "B", phase: "j1", ordre: 0 }, a: { l: "A", phase: "avant", ordre: 1 } } });
  expect(L.map(t => t.id)).toEqual(["a", "b"]);
});

test("v637 : échéance = arrivée + j ; fait, retard, bientôt, non concernée", () => {
  const t = { id: "t1", j: -5 }, a = { arrivee: "2026-12-10", done: {}, na: {} };
  expect(tacheState(a, t, "2026-12-01").st).toBe("bientot");
  expect(tacheState(a, t, "2026-12-01").ech).toBe("2026-12-05");
  expect(tacheState(a, t, "2026-12-06").st).toBe("retard");
  expect(tacheState(a, t, "2026-11-01").st).toBe("afaire");
  expect(tacheState({ ...a, done: { t1: { at: "x" } } }, t, "2026-12-06").st).toBe("fait");
  expect(tacheState({ ...a, na: { t1: true } }, t, "2026-12-06").st).toBe("nc");
});

test("v637 : avancement d'une arrivée (non concernées hors du compte)", () => {
  const T = [{ id: "a", j: 0 }, { id: "b", j: 10 }, { id: "c", j: 20 }];
  const e = etatArrivee({ arrivee: "2026-12-01", done: { a: { at: "x" } }, na: { c: true } }, T, "2026-12-20");
  expect(e).toMatchObject({ total: 2, faits: 1, retard: 1, pct: 50, fini: false });
  expect(e.next.t.id).toBe("b");
});

test("v637 : données d'exemple fictives et import du kit contrôlé", () => {
  Object.values(makeDemoOnb().arrivees).forEach(a => expect(a.nom).toMatch(/exemple/));
  const ok = "export function OnboardingRh() { api.put(\"arrivees\", 1, {}); api.del(\"arrivees\", 1); }";
  expect(check(ok, "").errors.length).toBeGreaterThan(0); // exports manquants
  expect(check("fetch(\"x\")", "").errors.join(" ")).toMatch(/extérieur/);
  expect(check("localStorage.setItem(\"a\", 1)", "").errors.join(" ")).toMatch(/navigateur/);
  expect(check("api.setAccess([])", "").errors.join(" ")).toMatch(/access/);
});
