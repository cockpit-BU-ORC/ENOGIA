import * as X from "./terrainModel";

const STEPS = [{ id: "turbineA", name: "Turbine A", items: [{ id: "t1", label: "Génératrice", actions: [{ txt: "a" }] }] }, { id: "cycleORC", name: "Cycle ORC", items: [{ id: "c1", label: "Volutes", actions: [{ txt: "b" }] }] }];
const S = { id: 1, projet: "PJ1", serie: "S1", op: "Camille", steps: [{ id: "turbineA", items: [{ id: "t1", opDone: true, opAt: "2026-11-02T09:00:00.000Z", actions: [true] }], stepOp: "Camille" }, { id: "cycleORC", items: [{ id: "c1", opDone: false, actions: [false] }] }] };

test("v576 : requêtes terrain (NC, manque pièce) et notification", () => {
  expect(X.buildRequest({ kind: "nc", desc: "x" }).error).toMatch(/type/);
  expect(X.buildRequest({ kind: "nc", type: "assemblage", desc: " " }).error).toMatch(/Décrivez/);
  const { r } = X.buildRequest({ kind: "stock", cause: "rupture", ref: " Joint DN125 ", qty: "2", photos: ["d1", "d2"] }, "a@enogia.com");
  expect(r).toMatchObject({ kind: "stock", ref: "Joint DN125", qty: "2", status: "open", user: "a@enogia.com" });
  expect(r.photos).toEqual([r.id + "_0", r.id + "_1"]);
  expect(X.requestTitle(r)).toBe("Manque en stock — Joint DN125 ×2");
  const n = X.requestNotif(r, { session: S, step: STEPS[0], si: 0, modelName: "ENO 40", to: ["chef@enogia.com"] });
  expect(n.doc).toMatchObject({ kind: "stock", sessionId: 1, si: 0, readBy: [], to: ["chef@enogia.com"] });
  expect(n.doc.body).toBe("ENO 40 S1 · Étape 1 Turbine A › Étape entière");
  expect(X.unreadFor([{ readBy: ["chef@enogia.com"] }, { readBy: [] }], "Chef@enogia.com")).toHaveLength(1);
});

test("v576 : stock touché par le terrain (manque, kit, mouvements)", () => {
  const L = [{ id: "a1", ref: "J125", designation: "Joint DN125", qty: 5, seuil: 2, parMachine: 2 }];
  expect(X.stockStatus({ qty: null })).toBe("inv"); expect(X.stockStatus({ qty: 1, seuil: 2 })).toBe("a_commander"); expect(X.stockStatus(L[0])).toBe("ok");
  const a = X.stockOnRequest(L, { id: "r1", ref: "joint dn125" }, S, 0); expect(a).toMatchObject({ id: "a1", manque: true }); expect(a.linked[0].reqId).toBe("r1");
  const b = X.stockOnRequest(L, { id: "r2", ref: "Vis M8", qty: "4" }, S, 0); expect(b).toMatchObject({ aReferencer: true, parMachine: 4, qty: 0 });
  expect(X.kitDeduct(L, S)[0].qty).toBe(3);
  const mv = X.stockMove({ ...a, qty: 0 }, "in", 4, "", "nordine", [{ id: "an1", reqId: "r1" }, { id: "an2", reqId: "zz", resolvedAt: "x" }]);
  expect(mv.a).toMatchObject({ qty: 4, manque: false, linked: [] }); expect(mv.resolve).toEqual(["an1"]);
  expect(X.stockMove({ qty: 1 }, "out", 5).a.qty).toBe(0);
});

test("v576 : andon, escalade, couleurs", () => {
  const a = X.newAndon("orange", "Manque pièce", { auto: true, reqId: "r1" }, { session: S, steps: STEPS, si: 0, modelName: "ENO 40", user: "u@enogia.com" });
  expect(a).toMatchObject({ color: "orange", sn: "S1", stepName: "Turbine A", by: "Camille", auto: true, resolvedAt: null });
  const old = { ...a, createdAt: new Date(Date.now() - 20 * 60000).toISOString() };
  expect(X.andonToEscalate([old, { ...old, ackAt: "x" }], { orange: 15 })).toHaveLength(1);
  expect(X.andonColorFor(S, [old])).toBe("orange");
  expect(X.andonColorFor(S, [])).toBe("blue"); // OP validée, VE en attente
  expect(X.andonNotif(["l2@enogia.com"], a, "esc_").doc.title).toMatch(/ESCALADE/);
  expect(X.andonResolvePatch(a, "chef")).toMatchObject({ resolvedBy: "chef", ackBy: "chef" });
});

test("v576 : jours ouvrés (fériés français), manquants et remplacements", () => {
  expect(X.ferieName(new Date(2026, 4, 14))).toBe("Ascension"); // Pâques 2026 : 5 avril
  expect(X.isWorkday(new Date(2026, 10, 11))).toBe(false); // 11 novembre
  expect(X.workDaysBetween(new Date(2026, 10, 9), new Date(2026, 10, 16))).toBe(4); // lun. 9 → lun. 16 : 11 nov. férié
  expect(X.fmtWd(2.26)).toBe("2,5 j"); expect(X.workHoursBetween(new Date(2026, 10, 9, 7, 0), new Date(2026, 10, 9, 12, 0))).toBe(4.5);
  const m = X.manqNew(S, "Volutes", "2026-11-02T08:00:00.000Z", "nordine");
  const need = X.manqNeed(m, S, STEPS); expect(need).toMatchObject({ step: 2, stepName: "Cycle ORC", at: "2026-11-02T09:00:00.000Z" });
  expect(X.manqCalc({ ...m, receivedAt: "2026-11-04T09:00:00.000Z" }, S, STEPS).block).toBe(2);
  expect(X.manqFromStart({ ...S, missingAtStart: ["Pompes"] }, "u")[0]).toMatchObject({ comp: "Pompes", source: "ouverture" });
  expect(X.buildReplacement({ text: "Joint", qty: 2, unit: "", reason: "Autre" }).error).toMatch(/prix/);
  expect(X.buildReplacement({ text: "Joint", qty: 2, unit: "3,5".replace(",", "."), reason: "Autre", session: S, sessionId: 1 }).r).toMatchObject({ total: 7, pj: "PJ1", designation: "Joint" });
});
