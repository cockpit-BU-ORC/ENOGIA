import * as V from "./view3dModel";

const OBJ = "o turbine.008\nv 0 0 0\nv 10 0 0\nv 10 10 0\nv 0 10 0\nf 1 2 3 4\no turbine.099\nv 0 0 1\nf 5 1 2\ng vide\n";
const REF = { TURBINE_A_STEP_PARTS: { tA2: ["008"] }, PARTS_BLACK: ["099"], PARTS_DARKGRAY: [], PARTS_BEIGE_TURBINE: [], LUB_ITEM_RULE: { lub3: "pompe" }, PART_COLOR_BLACK: 1, PART_COLOR_LIGHTGRAY: 2, SMALL_PART_DIAG_THRESHOLD: 5 };

test("v583 : lecture OBJ, couleurs, pièce suivante, flèches, cycle Lub", () => {
  const P = V.parseObj(OBJ); expect(P.empty).toBe(false);
  expect(P.objects.map(o => [o.name, o.part, o.pos.length / 9])).toEqual([["turbine.008", "008", 2], ["turbine.099", "099", 1]]); // quadrangle → 2 triangles ; « vide » sans face ignoré
  expect(P.objects[0].diag).toBeCloseTo(Math.hypot(10, 10));
  expect(V.parseObj("o rien\n").empty).toBe(true);
  const k = V.fileKind("Turbine_A.obj"); expect(k).toMatchObject({ lub: false, orc: false });
  expect(V.baseColor(REF, k, P.objects[1])).toBe(1); expect(V.baseColor(REF, k, P.objects[0])).toBe(2);
  const step = { id: "turbineA", items: [{ id: "tA1", label: "Génératrice" }, { id: "tA2", label: "Injecteurs" }] }, ss = { items: [{ opDone: true }, { opDone: false }] };
  const h = V.highlightFor(REF, step, ss, "Turbine_A.obj"); expect(h.label).toBe("Injecteurs"); expect(h.test(P.objects[0])).toBe(true); expect(h.test(P.objects[1])).toBe(false);
  expect(V.highlightFor(REF, { id: "autre", items: step.items }, ss, "x.obj")).toBeNull();
  const orc = { id: "cycleORC", items: [{ id: "orc2", label: "Pompe ORC" }] };
  expect(V.arrowsFor(orc, { items: [{}] }, "éclaté_ORC_etape3.obj")).toEqual([[128, -80, 1132, 1, 0, 0, 220]]);
  expect(V.arrowsFor(orc, { items: [{ opDone: true }] }, "éclaté_ORC_etape3.obj")).toEqual([]);
  const kl = V.fileKind("Cycle_Lub_180_eclate.obj"); expect(kl.lub).toBe(true); expect(V.zoomK(kl)).toBe(1.45);
  const hl = V.highlightFor(REF, { id: "cycleLub", items: [{ id: "lub3", label: "Pompe" }] }, { items: [{}] }, "Cycle_Lub_180_eclate.obj");
  expect(hl.test({ name: "Pompe__BE009-911-002-PumpLub" })).toBe(true); expect(hl.test({ name: "105-Flexible5__Tete" })).toBe(false);
  expect(V.LUB_RULES.retour("112-Flexible12__Pi085-FlexibleX")).toBe(true);
  expect(V.farPart(V.fileKind("cycle_orc.obj"), "5004")).toBe(true);
  expect(V.smoothNormalsCrease(P.objects[0].pos, P.objects[0].vidx, 35)).toHaveLength(P.objects[0].pos.length);
});

test("v583 : fichiers 3D en morceaux versionnés", async () => {
  const db = {}, api = { put: async (c, id, d) => { (db[c] = db[c] || {})[id] = d; return true; }, get: async (c, id) => (db[c] || {})[id] || null };
  const text = "x".repeat(V.CHUNK + 5);
  const r = await V.saveModel(api, "machine", "g1_3", { name: "a.obj", ext: "obj", modelId: "g1", stepIndex: 3 }, text); expect(r.ok).toBe(true);
  expect(Object.keys(db.machineModelFileChunks)).toHaveLength(2); expect(db.machineModelFiles.g1_3).toMatchObject({ totalChunks: 2, name: "a.obj" });
  expect((await V.fetchModel(api, "machine", "g1_3")).text).toBe(text);
  delete db.machineModelFileChunks[Object.keys(db.machineModelFileChunks)[1]]; expect(await V.fetchModel(api, "machine", "g1_3")).toBeNull(); // incomplet → rien
  expect(V.chunksOf("y".repeat(V.CHUNK * V.MAX_CHUNKS + 1))).toBeNull();
});
