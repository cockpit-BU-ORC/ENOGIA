import { ticketChoices } from "./savFlow";

const T = { "TC-1": { pj: "PJ411", det: "MES" }, "TC-2": { pj: "PJ411-1" }, "TC-3": { pj: "PJ500" }, "TC-4": { pj: "SAV411" } };

test("les tickets du même projet passent d'abord, quel que soit l'écriture du n°", () => {
  const c = ticketChoices(T, "PJ411-1", "");
  expect(c.same.map(x => x[0]).sort()).toEqual(["TC-1", "TC-2", "TC-4"]);
  expect(c.other.map(x => x[0])).toEqual(["TC-3"]);
});

test("le ticket lié reste proposé même s'il n'existe plus", () => {
  const c = ticketChoices(T, "PJ500", "TC-9");
  expect(c.same[0][0]).toBe("TC-9");
  expect(c.same[0][1]).toMatch(/introuvable/);
});

test("sans PJ, tout est dans « autres »", () => {
  expect(ticketChoices(T, "", "").other).toHaveLength(4);
});
