import { axeOf } from "./pan";

test("un glisser se verrouille sur son sens dominant", () => {
  expect(axeOf(40, 5)).toBe("x");
  expect(axeOf(-30, 10)).toBe("x");
  expect(axeOf(4, -30)).toBe("y");
  expect(axeOf(20, 15)).toBe("");
});
