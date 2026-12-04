import { raiTileStats, raiTodo, RAI_TILES } from "./raiTiles";

test("v684 : chiffres des tuiles de la RAI", () => {
  const R = { rows: { "c-evap": { ok: "OK" }, "c-cond": { ok: "NOK" } }, actions: [{ id: "a", bloq: true, done: false }, { id: "b", done: true }], signs: { PROD: { at: "2026-12-04" } } };
  const S = raiTileStats(R, "180MT");
  expect(RAI_TILES.map(t => t.id)).toEqual(["comps", "docs", "qual", "visu", "actions", "valid"]);
  expect(S.by.comps.ok).toBe(2); expect(S.by.comps.bad).toBe(1); expect(S.by.comps.full).toBe(false);
  expect(S.by.actions).toMatchObject({ n: 2, ok: 1, bad: 1 });
  expect(S.by.valid).toMatchObject({ n: 2, ok: 1 });
  expect(S.done).toBe(2); expect(S.tot).toBeGreaterThan(20);
  const todo = raiTodo(R, "180MT", "comps");
  expect(todo.some(x => x.id === "c-evap")).toBe(false); expect(todo.length).toBe(S.by.comps.n - 2);
  const all = { rows: Object.fromEntries(raiTodo({}, "180MT", "docs").map(x => [x.id, { ok: "OK" }])) };
  expect(raiTileStats(all, "180MT").by.docs.full).toBe(true);
});
