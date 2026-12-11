import { swMine } from "./swScope";

test("la production ne s'occupe pas de la bêta", () => {
  expect(swMine("/ENOGIA/", "/ENOGIA")).toBe(true);
  expect(swMine("/ENOGIA", "/ENOGIA")).toBe(true);
  expect(swMine("/ENOGIA/vendor/exceljs-4.4.0.min.js", "/ENOGIA")).toBe(true);
  expect(swMine("/ENOGIA/beta/", "/ENOGIA")).toBe(false);
  expect(swMine("/ENOGIA/beta", "/ENOGIA")).toBe(false);
  expect(swMine("/ENOGIA/betaX", "/ENOGIA")).toBe(true);
  expect(swMine("/autre/", "/ENOGIA")).toBe(false);
});

test("la bêta s'occupe de ses pages seulement", () => {
  expect(swMine("/ENOGIA/beta/", "/ENOGIA/beta")).toBe(true);
  expect(swMine("/ENOGIA/beta/static/js/main.js", "/ENOGIA/beta")).toBe(true);
  expect(swMine("/ENOGIA/", "/ENOGIA/beta")).toBe(false);
});

test("site à la racine", () => {
  expect(swMine("/", "")).toBe(true);
  expect(swMine("/beta/", "")).toBe(false);
});
