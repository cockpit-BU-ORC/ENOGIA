import { rubber } from "./overscroll";

test("le ressort résiste de plus en plus et garde le sens du geste", () => {
  expect(rubber(0, 500)).toBe(0);
  const a = rubber(50, 500), b = rubber(200, 500), c = rubber(600, 500);
  expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(50 * 0.55 + 0.001);
  expect(b - a).toBeLessThan(a * 3); // le contenu suit de moins en moins
  expect(c).toBeLessThan(500 * 0.55);
  expect(rubber(-200, 500)).toBeCloseTo(-b);
});
