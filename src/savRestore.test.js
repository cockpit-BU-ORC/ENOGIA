import { cleanMerge, revive, restorePlan } from "./savRestore";

test("une fusion ne porte jamais de carte vide", () => {
  expect(cleanMerge({ tickets: {}, inters: { "INT-1": { a: 1 } }, techs: [] })).toEqual({ inters: { "INT-1": { a: 1 } }, techs: [] });
});

test("la sauvegarde ne remet que ce qui manque, sans écraser ni sortir de la corbeille", () => {
  const body = { meta: { day: "2026-12-07" }, collections: { planning: { sav: {
    tickets: { "TC-1": { pj: "PJ1" }, "TC-2": { pj: "PJ2" } },
    inters: { "INT-1": { pj: "PJ1", at: { $t: "time", v: "2026-01-01T00:00:00.000Z" } }, "INT-2": { pj: "PJ2" }, "INT-3": { pj: "PJ3" } } } } } };
  const cur = { tickets: { "TC-2": { pj: "PJ2", modifié: true } }, inters: {}, trash: { "INT-3": { pj: "PJ3" } } };
  const p = restorePlan(body, "sav", cur);
  expect(Object.keys(p.tickets)).toEqual(["TC-1"]);
  expect(Object.keys(p.inters)).toEqual(["INT-1", "INT-2"]);
  expect(p.inters["INT-1"].at instanceof Date).toBe(true);
  expect(p.day).toBe("2026-12-07");
  expect(restorePlan(body, "beta_sav", cur)).toBeNull();
  expect(revive({ $t: "geo", v: [1, 2] })).toEqual([1, 2]);
});
