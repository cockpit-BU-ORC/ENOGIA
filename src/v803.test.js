// v803 : recherche rapide SAV, n° de carte SIM obligatoire sur un test OK
import { savMatch } from "./savModel";
import { okFieldOf } from "./testFiche";
import { itemDone } from "./components/CheckList";
test("savMatch : tous les champs, sans casse ni accents, tous les mots", () => {
  const i = { id: "INT-089", pj: "PJ461", resp: "Benoît", obj: "Mise en service", who: ["Sam"] };
  expect(savMatch(i, "int-089")).toBe(true);
  expect(savMatch(i, "benoit mise")).toBe(true);
  expect(savMatch(i, "chem", "Chem Solv")).toBe(true);
  expect(savMatch(i, "sam pompe")).toBe(false);
  expect(savMatch(i, "  ")).toBe(true);
});
test("Carte SIM : OK sans n° = pas fini", () => {
  const f = okFieldOf("Installation carte SIM");
  expect(f && f.f).toBe("sim"); expect(okFieldOf("Run 1h stable")).toBe(null);
  expect(itemDone({ st: "ok", okField: f, det: {} })).toBe(false);
  expect(itemDone({ st: "ok", okField: f, det: { sim: "8933 0123" } })).toBe(true);
  expect(itemDone({ st: "ok" })).toBe(true);
});
