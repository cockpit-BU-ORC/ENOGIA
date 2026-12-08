import { rubber } from "./overscroll";

test("le ressort résiste de plus en plus et garde le sens du geste", () => {
  expect(rubber(0, 500)).toBe(0);
  const a = rubber(50, 500), b = rubber(200, 500), c = rubber(600, 500);
  expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(50 * 0.55 + 0.001);
  expect(b - a).toBeLessThan(a * 3); // le contenu suit de moins en moins
  expect(c).toBeLessThan(500 * 0.55);
  expect(rubber(-200, 500)).toBeCloseTo(-b);
});

test("v769 : le ressort revient en place sans dépasser (amortissement critique)", () => {
  const { springStep, RESP_BACK } = require("./overscroll");
  let p = 40, v = 0, min = p;
  for (let i = 0; i < 120; i++) { const n = springStep(p, v, 0, RESP_BACK, 1 / 60); p = n.pos; v = n.vel; min = Math.min(min, p); }
  expect(Math.abs(p)).toBeLessThan(0.5);
  expect(min).toBeGreaterThan(-0.5);
});

test("v769 : en suivant le geste, le ressort rejoint la cible sans osciller", () => {
  const { springStep, RESP_PULL } = require("./overscroll");
  let p = 0, v = 0, max = 0;
  for (let i = 0; i < 60; i++) { const n = springStep(p, v, 30, RESP_PULL, 1 / 60); p = n.pos; v = n.vel; max = Math.max(max, p); }
  expect(Math.abs(p - 30)).toBeLessThan(0.5);
  expect(max).toBeLessThan(30.5);
});
