import { mustClearCache } from "./cacheUser";

test("mustClearCache : vider le cache seulement quand un autre compte se connecte sur l'appareil (v714)", () => {
  expect(mustClearCache(null, "u1")).toBe(false);
  expect(mustClearCache("u1", "u1")).toBe(false);
  expect(mustClearCache("u1", "u2")).toBe(true);
  expect(mustClearCache("u1", "")).toBe(false);
});
