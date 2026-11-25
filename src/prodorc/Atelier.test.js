import { atelierState, machinePhotoRefs } from "./Atelier";

const STEPS = [{ id: "a", name: "Turbine", items: [{ id: "x", label: "Pose" }] }, { id: "b", name: "Cycle ORC", items: [{ id: "y", label: "Brides" }] }];
const REF = { MODELS: { g1: { name: "ENO 40", getSteps: { fn: "() => STEPS_G1" } } }, STEPS_G1: STEPS };
const S = { id: 7, modelId: "g1", projet: "PJ1", serie: "S1", started: "2026-11-20T08:00:00.000Z", steps: [{ id: "a", items: [{ id: "x", opDone: true, photos: ["p1"] }], requests: [{ kind: "nc", desc: "jeu", photos: ["p2"] }] }, { id: "b", items: [{ id: "y", opDone: false }] }] };

test("v584 : état envoyé à l'atelier 3D, photos d'une machine", () => {
  const st = atelierState({ ref: REF, sessions: [S], corr: {}, andon: [{ id: "a1", color: "red", sessionId: 7, sn: "S1", reason: "Arrêt", createdAt: "2026-11-25T08:00:00.000Z" }], stock: [{ qty: 0, designation: "Joint" }], flow: {} });
  expect(st.type).toBe("enogia-state"); expect(st.steps).toEqual(["Turbine", "Cycle ORC"]);
  expect(st.machines[0]).toMatchObject({ id: "7", zone: "z1", step: 2, level: 3, nph: 2, andon: "red" });
  expect(st.andon[0]).toMatchObject({ id: "a1", sessionId: "7" }); expect(st.stock.alerts[0].status).toBe("rupture"); expect(st.feed[0].cls).toBe("nc");
  expect(machinePhotoRefs(REF, S).map(r => [r.p, r.kind, r.step])).toEqual([["p1", "checklist", "Turbine"], ["p2", "nc", "Turbine"]]);
});
