import { countAt, easeOut } from "./countUp";

test("countAt : de la valeur de départ à la valeur finale, arrondi, borné", () => {
  expect(countAt(0, 72, 0)).toBe(0);
  expect(countAt(0, 72, 1)).toBe(72);
  expect(countAt(0, 72, 2)).toBe(72);
  expect(countAt(0, 72, 0.5)).toBe(Math.round(72 * easeOut(0.5)));
  expect(countAt(80, 72, 1)).toBe(72);
});
