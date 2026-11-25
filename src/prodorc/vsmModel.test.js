import * as V from "./vsmModel";

const REF = { VSM_PAR: ["pa", "pb"], VSM_IFLOWS: [{ from: "b", to: "a", lbl: "Info" }], VSM_STEPS: [
  { id: "client", name: "Client", type: "ext", tc: 0, ta: 0, op: 0, qual: 100, va: false },
  { id: "a", name: "Étude", type: "int", tc: 100, ta: 200, op: 1, qual: 90, va: true },
  { id: "b", name: "Achat", type: "int", tc: 50, ta: 1000, op: 1, qual: 80, va: false },
  { id: "pa", name: "Prod A", type: "sup", tc: 300, ta: 300, op: 2, qual: 90, va: true },
  { id: "pb", name: "Prod B", type: "sup", tc: 100, ta: 100, op: 2, qual: 90, va: true },
  { id: "m", name: "Montage", type: "int", tc: 400, ta: 50, op: 3, qual: 95, va: true },
  { id: "clie2", name: "Client", type: "ext", tc: 0, ta: 0, op: 0, qual: 100, va: false }] };

test("v581 : VSM — valeurs enregistrées, lead time, ratio VA, goulots, disposition", () => {
  expect(V.vsmFmt(0)).toBe("-"); expect(V.vsmFmt(45)).toBe("45 min"); expect(V.vsmFmt(90)).toBe("1,5 h"); expect(V.vsmFmt(2880)).toBe("2 j");
  const saved = V.setStepPatch(V.setStepPatch(null, "b", "ta", "400"), "m", "qual", "150");
  expect(saved.steps).toEqual({ b: { ta: 400 }, m: { qual: 100 } });
  const S = V.vsmSteps(REF, saved), par = V.parOf(REF);
  expect(S.find(s => s.id === "b").ta).toBe(400);
  const k = V.vsmKpis(S, par); // série : 300 + 450 + 450 = 1200, + max branche 600
  expect(k).toMatchObject({ lt: 1800, vaTC: 100 + 300 + 100 + 400, ratio: 50, ta: 650 });
  const sc = V.vsmScores(S); expect(sc[0].s.id).toBe("pa"); expect(sc.map(x => x.sc)).toEqual([...sc.map(x => x.sc)].sort((a, b) => b - a));
  const L = V.vsmLayout(S, par); expect(L.before).toEqual(["client", "a", "b"]); expect(L.after).toEqual(["m", "clie2"]); expect(L.rows).toEqual({ pa: 210, pb: 295 });
  expect(L.xm.m).toBeGreaterThan(L.parX);
  const t = V.vsmTimeline(S, par, k, 1000); expect(t.segs.some(x => x.s.id === "pb")).toBe(false); expect(t.segs[0]).toMatchObject({ kind: "wait", s: { id: "a" } });
});
