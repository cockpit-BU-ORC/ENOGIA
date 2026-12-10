import { ticketChoices, linkProblem, sameProject } from "./savFlow";

const T = { "TC-1": { pj: "PJ411", det: "MES" }, "TC-2": { pj: "PJ411-1" }, "TC-3": { pj: "PJ500" }, "TC-4": { pj: "SAV411" } };

test("les tickets du même projet passent d'abord, quel que soit l'écriture du n°", () => {
  const c = ticketChoices(T, "PJ411-1", "");
  expect(c.same.map(x => x[0]).sort()).toEqual(["TC-1", "TC-2", "TC-4"]);
  expect(c.other).toEqual([]); // v805 : jamais un autre projet
});

test("le ticket lié reste proposé même s'il n'existe plus", () => {
  const c = ticketChoices(T, "PJ500", "TC-9");
  expect(c.same[0][0]).toBe("TC-9");
  expect(c.same[0][1]).toMatch(/introuvable/);
});

test("v805 : sans PJ, aucun ticket proposé ; un lien d'un autre projet est signalé", () => {
  expect(ticketChoices(T, "", "").same).toHaveLength(0);
  expect(linkProblem(T, "PJ500", "TC-1")).toMatch(/TC-1 est du PJ411/);
  expect(linkProblem(T, "SAV411", "TC-2")).toBe("");
  expect(sameProject("PJ411-2", "PJ4110")).toBe(false);
});
