// v541 : semaine ISO des objectifs de l'atelier
jest.mock("./firebase", () => ({ db: {} }));
jest.mock("./components/SharedUI", () => ({ notify: () => {} }));
import { weekKey, prevWeekKey, goalsOf, pjsOf, parsePjs } from "./atelierGoals";

describe("objectifs de l'atelier (v541)", () => {
  test("semaine ISO, y compris autour du nouvel an", () => {
    expect(weekKey(new Date(2026, 10, 24))).toBe("2026-W48");
    expect(weekKey(new Date(2026, 0, 1))).toBe("2026-W01");
    expect(weekKey(new Date(2027, 0, 1))).toBe("2026-W53");
    expect(prevWeekKey(new Date(2026, 10, 24))).toBe("2026-W47");
  });
  test("une ligne sans texte est ignorée", () => {
    expect(goalsOf({ w: { "2026-W48": [{ t: "A" }, { t: "" }, null] } }, "2026-W48")).toEqual([{ t: "A" }]);
    expect(goalsOf(undefined, "2026-W48")).toEqual([]);
  });
});

test("plusieurs PJ par objectif (v545)", () => {
  expect(parsePjs("512, PJ518 518 461-2 x")).toEqual(["512", "518", "461-2"]);
  expect(pjsOf({ pj: "512" })).toEqual(["512"]);
  expect(pjsOf({ pjs: ["1", "2"], pj: "9" })).toEqual(["1", "2"]);
});
