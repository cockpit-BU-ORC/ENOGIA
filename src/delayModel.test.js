import { delayModel, causeSide, posIn, monthsIn } from "./delayModel";

test("v695 : décalage, expliqués, à expliquer et journal", () => {
  const delays = [{ id: "a", type: "Retard fournisseur", days: 18, date: "2026-11-08T10:00:00Z" }, { id: "b", type: "NC interne", days: 4, date: "2026-10-21T10:00:00Z" }, { id: "c", type: "Foo", days: 2, date: "2026-10-01T10:00:00Z" }];
  const changeLog = [{ at: "2026-11-07T09:00:00Z", pjs: [{ pj: "PJ1", departDelta: 12, row: { depart: "2026-11-25" } }, { pj: "PJ2", departDelta: 5, row: { depart: "2026-12-01" } }] }];
  const M = delayModel({ pj: "PJ1", row: { depart: "2026-11-25" }, ini: { depart: "2026-10-14" }, delays, changeLog });
  expect(M.drift).toBe(42); expect(M.declared).toBe(24); expect(M.unexplained).toBe(18);
  expect(M.ext).toBe(18); expect(M.int).toBe(4); expect(M.other).toBe(2);
  expect(M.moves).toEqual([expect.objectContaining({ from: "2026-11-13", to: "2026-11-25", delta: 12 })]);
  expect(M.events.map(e => e.id)).toEqual(["a", "m2026-11-07T09:00:00Z", "b", "c"]);
  expect(posIn(M.span, M.span.from)).toBe(0); expect(posIn(M.span, M.span.to)).toBe(100);
  expect(monthsIn(M.span)).toContain("2026-11-01");
  // plus de jours déclarés que le décalage : rien à expliquer ; sans départ initial : pas de décalage
  expect(delayModel({ pj: "PJ1", row: { depart: "2026-10-20" }, ini: { depart: "2026-10-14" }, delays }).unexplained).toBe(0);
  expect(delayModel({ pj: "PJ1", row: { depart: "2026-10-20" }, ini: null, delays: [] })).toMatchObject({ drift: null, unexplained: 0 });
  expect(causeSide("NC FNR")).toBe("ext"); expect(causeSide("Retard études")).toBe("int"); expect(causeSide("Autre")).toBe("");
});
