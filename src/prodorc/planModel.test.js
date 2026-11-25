import * as P from "./planModel";

const STEPS = [{ id: "meca", name: "Châssis", items: [{ id: "a", label: "Pose" }, { id: "b", label: "Serrage" }] }, { id: "elec", name: "Assemblage électrique", items: [{ id: "c", label: "Armoire" }] }];
const REF = { MODELS: { g1: { name: "ENO 40", getSteps: { fn: "() => STEPS_G1" } } }, STEPS_G1: STEPS, DEFAULT_TECHS: ["Lou Martin", "Camille Durand", "Sam Petit"], PLAN_EDITORS: ["chef@exemple.fr"] };
const S = { id: 1, modelId: "g1", projet: "PJ1", serie: "S1", started: "2026-11-23T08:00:00.000Z", plannedEnd: "2026-11-27",
  steps: [{ id: "meca", items: [{ id: "a", opDone: true, opAt: "2026-11-23T10:00:00.000Z" }, { id: "b", opDone: false }] }, { id: "elec", items: [{ id: "c", opDone: false }] }] };
const byId = { 1: S };
const NOW = Date.parse("2026-11-24T10:00:00.000Z"); // mardi

test("v580 : semaine, équipe, compétences", () => {
  expect(P.weekKeys(P.mondayOf(NOW))).toEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"]);
  const team = P.teamOf(null, REF); expect(team.techs).toEqual(["Camille Durand", "Lou Martin", "Sam Petit"]); expect(team.fresh).toBe(true); expect(P.teamDoc(team).fresh).toBeUndefined();
  expect(P.teamOf({ v: 2, techs: ["B b", "A a"], capH: 6 }, REF)).toMatchObject({ techs: ["A a", "B b"], capH: 6 });
  expect(P.isPlanEditor(REF, "Chef@exemple.fr")).toBe(true); expect(P.isPlanEditor(REF, "x@exemple.fr")).toBe(false);
  expect(P.defaultStepSkill("Assemblage électrique")).toBe("elec"); expect(P.defaultStepSkill("Boucle chaude")).toBe("plomb");
  const t2 = P.setStepSkillPatch(P.setSkillPatch(team, "Lou Martin", "meca", 3), "Châssis", "meca");
  expect(P.skillLvl(t2, "Lou Martin", "meca")).toBe(3); expect(P.skillOfStep(t2, "Châssis")).toBe("meca"); expect(P.polyvalence(t2, "Lou Martin", P.SKILLS_DEFAULT)).toBe(15);
});

test("v580 : réservoir, dépôt, binôme, état réel, respect du planning", () => {
  const back = P.planBacklog({ ref: REF, sessions: [S], tasks: [], corr: {} });
  expect(back.map(b => [b.si, b.items.map(i => i.itemId)])).toEqual([[0, ["b"]], [1, ["c"]]]);
  const t = P.dropTask({ tasks: [], backlog: back, data: { kind: "backlog", sid: 1, si: 0, itemId: "b" }, tech: "Lou Martin", date: "2026-11-23", who: "n" });
  expect(t).toMatchObject({ sessionId: 1, itemId: "b", label: "Serrage", techs: ["Lou Martin"], tech: "Lou Martin" });
  const whole = P.dropTask({ tasks: [], backlog: back, data: { kind: "backlog", sid: 1, si: 1, itemId: null }, tech: "Sam Petit", date: "2026-11-25" }); expect(whole).toMatchObject({ itemId: null, std: 1800 });
  expect(P.planBacklog({ ref: REF, sessions: [S], tasks: [t, whole], corr: {} })).toEqual([]);
  const duo = { ...t, techs: ["Lou Martin", "Sam Petit"] };
  expect(P.dropTask({ tasks: [duo], backlog: back, data: { kind: "task", id: t.id, fromTech: "Sam Petit" }, tech: "Camille Durand", date: "2026-11-24" }).techs).toEqual(["Lou Martin", "Camille Durand"]);
  expect(P.removeTech(duo, "Sam Petit").write.techs).toEqual(["Lou Martin"]); expect(P.removeTech(t, "Lou Martin").remove).toBe(t.id);
  expect(P.taskStatus(t, byId, {}, NOW).st).toBe("late"); expect(P.taskStatus({ ...t, itemId: "a" }, byId, {}, NOW).st).toBe("done"); expect(P.taskStatus({ ...t, sessionId: 9 }, byId, {}, NOW).st).toBe("gone");
  const tasks = [{ ...t, itemId: "a", date: "2026-11-23" }, t];
  expect(P.planRespect(tasks, ["2026-11-23", "2026-11-24"], byId, {}, null, NOW)).toEqual({ plan: 2, ok: 1, pct: 50 });
  expect(P.techLoad(tasks, "Lou Martin", "2026-11-23")).toBe(3600);
  expect(P.doneToday({ ref: REF, sessions: [S], tasks }, Date.parse("2026-11-23T15:00:00.000Z"))[0]).toMatchObject({ label: "Pose", tech: "Lou Martin", planned: true });
});

test("v580 : planification automatique (compétences, ordre des étapes, capacité)", () => {
  let team = { ...P.teamOf(null, REF), capH: 7 };
  team = P.setSkillPatch(P.setSkillPatch(team, "Lou Martin", "meca", 3), "Sam Petit", "elec", 2);
  const back = P.planBacklog({ ref: REF, sessions: [S], tasks: [], corr: {} }), days = P.autoDays(P.mondayOf(NOW), NOW);
  expect(days).toEqual(["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"]);
  const R = P.autoPlanCompute({ team, tasks: [], backlog: back, days, dash: {}, byId, ref: REF });
  expect(R.out.map(o => [o.t.itemId, o.tech, o.date, o.slot])).toEqual([["b", "Lou Martin", "2026-11-24", 0], ["c", "Sam Petit", "2026-11-24", 1800]]); // l'étape 2 attend la fin de l'étape 1
  const none = P.autoPlanCompute({ team: P.teamOf(null, REF), tasks: [], backlog: back, days, dash: {}, byId, ref: REF }); expect(none.skipped[0].why).toMatch(/autonome/);
  const made = P.autoTasks(R, "n", "auto1"); expect(made[0]).toMatchObject({ autoBatch: "auto1", techs: ["Lou Martin"], slot: 0 });
  expect(P.undoAutoIds(made, { lastAutoBatch: "auto1" }, byId, {}, NOW)).toHaveLength(2);
});
