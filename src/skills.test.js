import { skillsOf, setTesterSkill, cotechNext, setCorrecteurSkill } from "./skills";

const tests = { testers: [{ id: "t1", name: "Personne A", email: "a@x.com" }, { id: "t2", name: "Personne B", email: "" }], plans: { PJ1: { assign: [{ tid: "t1", from: "2026-01-05", to: "2026-01-06" }] } } };

test("skillsOf lit chaque compétence dans sa source", () => {
  expect(skillsOf({ profile: { cotech: "v" }, testsDoc: tests, prodAt: { correcteurs: ["A@x.com"] }, email: "a@x.com" })).toEqual({ testeur: true, cotechM: false, cotechV: true, correcteur: true });
  expect(skillsOf({ profile: {}, testsDoc: tests, prodAt: null, email: "c@x.com" })).toEqual({ testeur: false, cotechM: false, cotechV: false, correcteur: false });
});

test("setTesterSkill ajoute, rattache par le nom, refuse de retirer un testeur affecté", () => {
  const add = setTesterSkill(tests, { email: "c@x.com", name: "Personne C" }, true).doc;
  expect(add.testers).toHaveLength(3);
  expect(add.testers[2]).toMatchObject({ name: "Personne C", email: "c@x.com" });
  const link = setTesterSkill(tests, { email: "b@x.com", name: "personne b" }, true).doc;
  expect(link.testers).toHaveLength(2);
  expect(link.testers[1]).toMatchObject({ id: "t2", email: "b@x.com" });
  expect(setTesterSkill(tests, { email: "a@x.com" }, false).error).toMatch(/affectés/);
  const t3 = { ...tests, plans: {} };
  expect(setTesterSkill(t3, { email: "a@x.com" }, false).doc.testers.map(t => t.id)).toEqual(["t2"]);
  expect(setTesterSkill(tests, { email: "a@x.com" }, true).doc).toBe(tests);
});

test("cotechNext : propose et valide s'excluent", () => {
  expect(cotechNext("", "cotechM", true)).toBe("m");
  expect(cotechNext("m", "cotechV", true)).toBe("v");
  expect(cotechNext("v", "cotechV", false)).toBe("");
  expect(cotechNext("v", "cotechM", false)).toBe("v");
  expect(cotechNext("m", "cotechM", false)).toBe("");
});

test("setCorrecteurSkill ajoute et retire sans doublon", () => {
  expect(setCorrecteurSkill(["a@x.com"], "A@x.com", true)).toEqual(["a@x.com"]);
  expect(setCorrecteurSkill(["a@x.com"], "b@x.com", true)).toEqual(["a@x.com", "b@x.com"]);
  expect(setCorrecteurSkill(["a@x.com", "b@x.com"], "a@x.com", false)).toEqual(["b@x.com"]);
});
