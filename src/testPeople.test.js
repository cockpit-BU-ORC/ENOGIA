import { peopleOfTest, setTestPeople } from "./testPlan";

const T = [{ id: "a", name: "Téva" }, { id: "b", name: "Tristan" }];
test("référent et suppléant d'un test", () => {
  expect(peopleOfTest({ ref: "a", sup: "b" }, T).text).toBe("Référent Téva · suppléant Tristan");
  expect(peopleOfTest({ ref: "a" }, T).text).toBe("Référent Téva");
  expect(peopleOfTest({ sup: "b" }, T).text).toBe("Suppléant Tristan");
  expect(peopleOfTest({ ref: "a", sup: "a" }, T).text).toBe("Référent Téva");
  expect(peopleOfTest({ ref: "zz" }, T).text).toBe("");
  expect(peopleOfTest({}, T).text).toBe("");
});
test("setTestPeople ne touche que le test visé et efface le vide", () => {
  const c = { interne: [{ id: "i1", name: "A", ref: "a" }, { id: "i2", name: "B" }] };
  const n = setTestPeople(c, "interne", "i1", { ref: "", sup: "b" });
  expect(n.interne[0]).toEqual({ id: "i1", name: "A", sup: "b" });
  expect(n.interne[1]).toBe(c.interne[1]);
});

test("v756 : référent et suppléant des tests d'une machine (plans[PJ].ref / sup)", () => {
  const { peopleOfPlan, setPlanPeople, planOf } = require("./testPlan");
  const TS = [{ id: "a", name: "Téva" }, { id: "b", name: "Tristan" }];
  const doc = { plans: { PJ1: { ref: "a", sup: "b", assign: [] } } };
  const p = planOf(doc, "PJ1");
  expect(peopleOfPlan(p, TS).text).toBe("Référent Téva · suppléant Tristan");
  expect(peopleOfPlan(planOf(doc, "PJ2"), TS).text).toBe("");
  expect(setPlanPeople(p, { ref: "b" }).sup).toBeUndefined();
  expect(setPlanPeople(p, { sup: "" })).not.toHaveProperty("sup");
  expect(setPlanPeople(p, { ref: "" }).ref).toBeUndefined();
});
