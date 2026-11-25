import * as M from "./model";

// gamme miniature au format de l'app d'origine (les vraies étapes sont en base, jamais dans le dépôt)
const STEPS = [
  { id: "turbineA", name: "Turbine A", icon: "⚙️", snComponents: ["Génératrice"], items: [
    { id: "tA1", label: "Génératrice", actions: [{ txt: "Enregistrer le n° de série", torque: null, qty: 1 }] },
    { id: "tA2", label: "Injecteurs", actions: [{ txt: "Fixer les injecteurs", torque: "7,5 Nm", info: "6 vis CHC M6x40" }, { txt: "Vérification sizer", torque: null, qty: 1 }] }] },
  { id: "instrORC", name: "Instrumentation", items: [
    { id: "ins4", label: "Sondes TT — Cycle ORC", requireOhm: true, actions: [{ txt: "Mesure & montage TT-01" }, { txt: "Mesure & montage TT-03A" }] }] },
  { id: "cycleORC", name: "Cycle ORC", items: [{ id: "orc4", label: "Volutes", actions: [{ txt: "Serrer brides DN125", torque: "76 Nm", qty: "16× M20x90" }] }] }];
const REF = { MODELS: { eno180ltv3: { id: "eno180ltv3", name: "ENO 180 LTV3", getSteps: { fn: "() => STEPS_180LTV3" } } }, STEPS_180LTV3: STEPS };
const COMPS = [["turbines", "⚙️", "Turbines"], ["pompes", "🔄", "Pompes"]];

test("v575 : gammes, étapes et démarrage d'un montage", () => {
  expect(M.stepsOf(REF, "eno180ltv3")).toBe(STEPS);
  expect(M.stepsOf(REF, "inconnue")).toBe(STEPS); // repli sur la gamme par défaut, comme l'origine
  const s = M.newSession({ model: REF.MODELS.eno180ltv3, steps: STEPS, projet: " PJ901-1 ", serie: "", comps: { turbines: "ok", pompes: "missing" }, startComps: COMPS, user: "a@enogia.com" });
  expect(s.projet).toBe("PJ901-1"); expect(s.serie).toBe("–"); expect(s.ofRef).toMatch(/^OF-\d{4}-\d{5}$/);
  expect(s.missingAtStart).toEqual(["Pompes"]); expect(s.stockOk).toBe(false);
  expect(s.steps[0].requests[0]).toMatchObject({ kind: "stock", ref: "Pompes", status: "open" });
  expect(s.steps[0].items[1].actions).toEqual([false, false]);
  expect(M.calcProgress(s)).toEqual({ pct: 0, done: 0, total: 4 });
});

test("v575 : réalignement d'un ancien montage sans perdre l'avancement", () => {
  const old = { id: 1, steps: [{ id: "turbineA", items: [{ id: "tA2", actions: [true], opDone: true }, { id: "tA1", actions: [true], opDone: false }] }] };
  const s = M.alignSession(old, STEPS);
  expect(s.steps[0].items.map(i => i.id)).toEqual(["tA1", "tA2"]); // remis dans l'ordre par identifiant
  expect(s.steps[0].items[1].opDone).toBe(true);
  expect(s.steps[0].items[1].actions).toEqual([true, false]); // action ajoutée à la gamme
  expect(s.steps).toHaveLength(3);
  expect(old.steps[0].items[0].id).toBe("tA2"); // l'original n'est pas modifié
});

test("v575 : actions, rappel de graissage, mesures ohmiques et validations", () => {
  let s = M.newSession({ model: REF.MODELS.eno180ltv3, steps: STEPS, projet: "PJ1", serie: "S1", comps: { turbines: "ok", pompes: "ok" }, startComps: COMPS });
  expect(M.actionInfo({ qty: "16× M20x90" })).toBe("16 vis M20x90");
  expect(M.actionInfo({ qty: 2 })).toBe("×2");
  expect(M.actionTriggersLube(STEPS[2].items[0].actions[0], STEPS[2])).toBe(true); // brides dans Cycle ORC
  const r = M.toggleAction(s, STEPS, 0, 1, 0); expect(r.s.steps[0].items[1].actions[0]).toBe(true); expect(r.lube).toBe(false);
  expect(M.ohmBlock(s, STEPS, 2, false)).toEqual({ si: 1, miss: ["TT-01", "TT-03A"] });
  expect(M.ohmBlock(s, STEPS, 2, true)).toBe(null); // dispensé
  expect(M.validateOP(s, STEPS, 1, 0, false).error).toMatch(/TT-01/);
  s = M.setOhm(M.setOhm(s, 1, 0, 0, "108,2"), 1, 0, 1, "110");
  const v = M.validateOP(s, STEPS, 1, 0, false); expect(v.error).toBeUndefined(); expect(v.incomplete).toBe(true); expect(v.s.steps[1].items[0].opDone).toBe(true);
  expect(M.validateVE(v.s, 1, 0).steps[1].items[0]).toMatchObject({ veDone: true, firstPassResult: "pass" });
  expect(M.unvalidateOP(v.s, 1, 0).steps[1].items[0].opDone).toBe(false);
});

test("v575 : chrono d'une sous-étape, reprise et vérificateur", () => {
  let s = M.newSession({ model: REF.MODELS.eno180ltv3, steps: STEPS, comps: { turbines: "ok", pompes: "ok" }, startComps: COMPS });
  s = M.startItemTimer(s, 0, 0); expect(M.itemTimerState(s.steps[0].items[0])).toBe("running");
  s = M.pauseItemTimer(s, 0, 0); expect(M.itemTimerState(s.steps[0].items[0])).toBe("paused");
  s = M.resumeItemTimer(s, 0, 0);
  s = M.toggleAction(s, STEPS, 0, 0, 0).s; expect(M.itemTimerState(s.steps[0].items[0])).toBe("done"); // dernière action cochée = fin
  s = M.startItemTimer(s, 0, 1);
  s = M.rwStart(s, STEPS, 0, { type: "serrage", itemId: "tA2", comment: " trou décalé " });
  expect(s.steps[0].reworks[0]).toMatchObject({ type: "serrage", itemLabel: "Injecteurs", comment: "trou décalé", pausedItems: [1] });
  expect(M.itemTimerState(s.steps[0].items[1])).toBe("paused");
  const e = M.rwEnd(s, 0, s.steps[0].reworks[0].id); expect(M.itemTimerState(e.s.steps[0].items[1])).toBe("running");
  s = M.validateOP(M.validateOP(e.s, STEPS, 0, 0, false).s, STEPS, 0, 1, false).s;
  expect(M.veState(s, STEPS, 0).ready).toEqual([0, 1]);
  const done = M.veValidateAll(s, STEPS, 0, "Sam");
  expect(done.steps[0].stepVe).toBe("Sam"); expect(M.stepStatus(done.steps[0])).toBe("complete");
  expect(M.rwClock(3725)).toBe("1:02:05"); expect(M.hm(5400)).toBe("1 h 30");
});
