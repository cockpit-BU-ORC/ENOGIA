import * as D from "./dashModel";

const STEPS = [{ id: "meca", name: "Châssis", items: [{ id: "a", label: "Pose châssis", actions: [{ txt: "Serrer", torque: "40 Nm" }] }, { id: "b", label: "Turbine", actions: [] }] },
  { id: "elec", name: "Assemblage électrique", items: [{ id: "c", label: "Armoire", actions: [] }] }];
const REF = { MODELS: { g1: { id: "g1", name: "ENO 40", getSteps: { fn: "() => STEPS_G1" } } }, STEPS_G1: STEPS };
const H = 3600;
const S1 = { id: 1, modelId: "g1", projet: "PJ1", serie: "S1", op: "Camille", started: "2026-11-02T08:00:00.000Z", completed: "2026-11-06T15:00:00.000Z", plannedStart: "2026-11-02", plannedEnd: "2026-11-05",
  steps: [{ id: "meca", items: [{ id: "a", opDone: true, veDone: true, firstPassResult: "pass", ncReason: "ok", actionTimers: { item: { started: "x", stopped: "y", seconds: 2 * H }, 0: { seconds: 600 } } },
    { id: "b", opDone: true, veDone: true, firstPassResult: "fail", ncReason: "defaut_assemblage", actionTimers: { item: { started: "x", stopped: "y", seconds: H } } }],
    reworks: [{ id: "r1", type: "serrage", seconds: 1800, endedAt: "z" }], requests: [{ id: "q1", kind: "nc", type: "assemblage", itemId: "a", status: "closed", date: "2026-11-03" }] },
  { id: "elec", items: [{ id: "c", opDone: true, veDone: true, firstPassResult: "pass", actionTimers: { item: { started: "x", stopped: "y", seconds: H } } }] }] };
const S2 = { ...JSON.parse(JSON.stringify(S1)), id: 2, projet: "PJ2", serie: "S2", op: "Lou", completed: null, plannedEnd: "2026-11-04" };
S2.steps[1].items[0] = { id: "c", opDone: false, actionTimers: { item: { started: "2026-11-02T08:00:00.000Z", seconds: 0 } } };
S2.steps[0].requests = [];

test("v579 : correction des temps (écarts, temps imposé, reprises, correction rapide)", () => {
  expect(D.parseHM("1h30")).toBe(5400); expect(D.parseHM("0:45")).toBe(2700); expect(D.parseHM("45")).toBe(2700); expect(D.parseHM("2h")).toBe(7200); expect(D.parseHM("abc")).toBeNaN();
  expect(D.hmIn(5400)).toBe("1h30");
  const g = D.corrGroups(S1, STEPS, {}, null);
  expect(g.E.map(r => r.key)).toEqual(["0_a", "0_a_a0", "0_b", "1_c"]); expect(g.total).toBe(2 * H + 600 + H + H);
  let c = D.setRowPatch(null, g.E[0], H, "nordine"); expect(c.items["0_a"]).toBe(-H); expect(c.log[0]).toMatchObject({ by: "nordine", key: "0_a" });
  expect(D.timeCorr({ 1: c }, S1, 0, "a")).toBe(-H);
  c = D.setRowPatch(c, g.E[1], 0, "n"); expect(D.timeCorr({ 1: c }, S1, 0, "a")).toBe(-H - 600); // la ligne d'action compte dans la sous-étape
  const run = D.corrGroups(S2, STEPS, {}, null, Date.parse("2026-11-02T10:00:00.000Z")).E.find(r => r.key === "1_c");
  expect(run).toMatchObject({ running: true, live: 2 * H });
  c = D.setRowPatch(c, run, 3 * H, "n"); expect(c.abs["1_c"]).toBe(3 * H); expect(D.absKey({ 2: c }, 2, "1_c")).toBe(3 * H);
  expect(D.timeCorr({ 2: c }, S2, 1, "c")).toBe(3 * H); // chrono brut 0 → temps imposé 3 h
  c = D.setRwPatch(c, "rw_0_r1", 600, "n"); expect(D.rwOverride({ 1: c }, 1, "rw_0_r1")).toBe(600); expect(D.undoRwPatch(c, "rw_0_r1", "n").rw).toEqual({});
  const q = D.quickPatch({}, [{ key: "0_a", tot: 2 * H }, { key: "0_b", tot: 600 }], H, false, "n"); expect(q.items).toEqual({ "0_a": -H, "0_b": -600 }); // jamais sous zéro
  expect(D.quickPatch(q, [{ key: "0_b", tot: 0 }], 600, true, "n").items["0_b"]).toBeUndefined();
  expect(D.undoKeyPatch(c, "1_c", "n").abs).toEqual({}); expect(D.isCorrected({ 1: c }, 1)).toBe(true); expect(D.isCorrected({}, 1)).toBe(false);
});

test("v579 : indicateurs du mois, période, à traiter", () => {
  const by = D.byYearMonth([S1, S2]); expect(Object.keys(by)).toEqual(["2026"]); expect(D.pickPeriod(by, null, null)).toMatchObject({ y: "2026", m: "10" });
  const k = D.monthKpis([S1, S2], { dash: { 1: { plannedEnd: "2026-11-06" } }, manq: [{ sessionId: 2 }] });
  expect(k).toMatchObject({ total: 2, done: 1, inProg: 1, fpPass: 2, fpTotal: 5, fpRate: 40 }); // S1 « a » a une NC déclarée : pas un 1er passage
  expect(k.kpiRetard).toBe(50); // S1 livrée le 06/11, date de fin du tableau de bord (06/11) prioritaire sur celle du montage (05/11)
  expect(k.kpiStock).toBe(0); expect(k.ncByType).toEqual({ assemblage: 1 }); expect(k.ncTotal).toBe(3);
  expect(D.level(85, 80, 60)).toBe("ok"); expect(D.level(70, 80, 60)).toBe("warn"); expect(D.levelLow(12, 5, 10)).toBe("bad"); expect(D.level(null)).toBe("none");
  const now = Date.parse("2026-11-09T10:00:00.000Z");
  const t = D.todoList({ ref: REF, sessions: [S1, S2], corr: {}, andon: [{ id: "x", color: "red", sessionId: 2, sn: "S2", reason: "Sécurité", createdAt: "2026-11-09T09:00:00.000Z" }], stock: [{ qty: 0, designation: "Joint" }], manq: [], dash: {}, canFix: true, ncTypes: {} }, now);
  const kinds = t.todo.map(x => x.kind); expect(kinds[0]).toBe("andon"); expect(kinds).toEqual(expect.arrayContaining(["chrono", "stock", "due"]));
  expect(t.todo.find(x => x.kind === "chrono").act).toMatchObject({ k: "corr", id: 2, si: 1, itemId: "c" });
  expect(t.live.map(m => m.zone)).toEqual(["z3", "z1"]); // S1 terminée → banc d'essai ; S2 travaille à l'étape 2 (≤ 5 = méca)
});

test("v579 : NVA, temps, coûts, Gantt, export", () => {
  const ctx = { ref: REF, sessions: [S1], corr: {}, andon: [], manq: [], dash: {}, repl: [{ sessionId: 1, total: 50, reason: "Casse" }], cost: D.costCfgOf({ rate: 30, crew: 2 }) };
  const n = D.nvaStats([S1], ctx); expect(n).toMatchObject({ n: 1, nva: 1800 }); expect(n.pct).toBeCloseTo(1800 / (1800 + 4 * H + 600) * 100, 0);
  expect(D.leadByModel([S1], REF)[0]).toMatchObject({ name: "ENO 40", count: 1 });
  const tt = D.timeTables([S1], REF, {}); expect(tt.byModel["ENO 40"]["Châssis"].seconds).toBe(3 * H + 600);
  expect(D.opComparison([S1, S2]).map(o => o.name)).toEqual(["Camille", "Lou"]);
  const c = D.costOfSession(S1, ctx); expect(c.op).toBeCloseTo((4 * H + 600) / H * 2 * 30); expect(c.rwC).toBeCloseTo(0.5 * 2 * 30); expect(c.tot).toBeCloseTo(c.op + c.rwC + 50);
  const c3 = D.costOfSession(S1, { ...ctx, cost: D.setStepCrewPatch(ctx.cost, "g1", "Châssis", 3) }); expect(c3.op).toBeGreaterThan(c.op);
  expect(D.setMachineCrewPatch(ctx.cost, 1, 0).machineCrew).toEqual({});
  expect(D.costSummary([S1], ctx).byReason).toEqual([["Casse", 50]]);
  const g = D.ganttModel([S1], ctx, Date.parse("2026-11-10T12:00:00.000Z")); expect(g.rows[0].plan.days).toBe(4); expect(g.rows[0].real.kind).toBe("done"); expect(g.ticks.length).toBeGreaterThan(0);
  const rows = D.exportRows([S1], REF); expect(rows[0][0]).toBe("Série"); expect(rows[1]).toEqual(expect.arrayContaining(["S1", "PJ1", "ENO 40", "Camille", "Terminé"]));
  expect(D.machineCard(S2, {}, Date.parse("2026-11-09T10:00:00.000Z")).status).toBe("late");
});
