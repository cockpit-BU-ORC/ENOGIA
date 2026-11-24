// v534 : CR turbines — comparaison de deux photos de la page
import { crChanges, crHtml } from "./turbineCr";
const need = o => ({ l: "PJ1", k: "pj", g: "100", d: "2026-12-10", st: "soon", w: 1, t: [], r: 0, i: 0, inst: 0, miss: "turbine, roue, injecteur", ec: null, lateT: [], ...o });
test("changements entre deux semaines", () => {
  const prev = { week: "2026-47", at: "2026-11-17", needs: { a: need(), b: need({ l: "PJ2" }) }, stock: {} };
  const cur = { week: "2026-48", at: "2026-11-24", needs: { a: need({ t: ["100N7"], lateT: ["100N7"], ec: -5 }), c: need({ l: "SAV-12", k: "sav" }) }, stock: {} };
  const ch = crChanges(cur, prev), txt = ch.map(x => x[0] + " " + x[2]).join(" | ");
  expect(txt).toContain("PJ1 turbine 100N7 allouée");
  expect(ch.find(x => x[0] === "PJ1")[4]).toBe("hatch");
  expect(txt).toContain("SAV-12 nouveau besoin (SAV)");
  expect(txt).toContain("PJ2 besoin clos");
  expect(crChanges(cur, null)).toEqual([]);
  const html = crHtml(cur, prev, [prev], {});
  expect(html).toContain("Turbines · semaine 48");
  expect(html).not.toContain("<script>alert");
});
