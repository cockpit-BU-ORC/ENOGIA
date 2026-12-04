import { setStep, makeCalendar, initPlanFromRows, schedule, loadModel, levelPlan, shiftPj, pjDates, refreshPlanFromRows, planToRows, diffRows, setCapWeek, newPjPlan, splitBenches, benchOf, allLinks, moveStepOrder, stepKeysOf, addPhaseTask, nodeKey, startAtKeepLinks, startReason } from "./engine";

// v204 : le module de planification est rebranché (onglet Planificateur) — vérifie le calcul de base.
const rows = [
  { pj: "PJ1", etat: "ELEC", arrivee: "2026-10-01", tests: "2026-11-02", testsFin: "2026-11-04", finProd: "2026-11-09", depart: "2026-11-12", gamme: "180LTV3" },
  { pj: "PJ2", etat: "MONTAGE", arrivee: "2026-10-20", tests: "2026-11-16", testsFin: "2026-11-18", finProd: "2026-11-23", depart: "2026-11-26", gamme: "100MT" },
];
describe("planificateur (v204)", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  test("le plan créé depuis le planning reprend ses dates, sans boucle", () => {
    const plan = initPlanFromRows(rows, cal), s = schedule(plan, cal);
    expect(plan.pjs.map(p => p.pj)).toEqual(["PJ1", "PJ2"]);
    expect(s.cycle).toBeFalsy();
    expect(pjDates(s, "PJ1").depart).toBe("2026-11-12");
    expect(loadModel(plan, s, cal)).toBeTruthy();
    expect(levelPlan(plan, cal)).toBeTruthy();
    // v239 : un PJXX du plan n'est ni publié, ni compté dans les écarts, ni dans la charge
    const rx = [...rows.map(r => ({ ...r, heuresAtelier: 100 })), { pj: "PJXX", etat: "A_DEFINIR", arrivee: "2026-10-05", tests: "2026-11-03", testsFin: "2026-11-05", finProd: "2026-11-10", depart: "2026-11-13", heuresAtelier: 100 }];
    const px = initPlanFromRows(rx, cal), sx = schedule(px, cal), pub = planToRows(px, sx, rx, null, cal);
    expect(pub.some(r => r.pj === "PJXX")).toBe(false);
    expect(diffRows(rows, pub).some(c => c.pj === "PJXX")).toBe(false);
    expect(loadModel(px, sx, cal).phases.some(x => x.pj === "PJXX")).toBe(false);
  });
  test("décaler un PJ décale ses dates", () => {
    const plan = initPlanFromRows(rows, cal), moved = shiftPj(plan, "PJ1", 5, cal);
    const a = pjDates(schedule(plan, cal), "PJ1").depart, b = pjDates(schedule(moved, cal), "PJ1").depart;
    expect(b > a).toBe(true);
  });
  test("v206 : reprise des dates du planning, heures manquantes estimées par gamme sans être publiées", () => {
    const rs = [...rows, { pj: "PJ3", etat: "MONTAGE", arrivee: "2026-10-26", tests: "2026-11-23", testsFin: "2026-11-25", finProd: "2026-11-30", depart: "2026-12-03", gamme: "100MT", heuresAtelier: 0 }];
    rs[1] = { ...rs[1], heuresAtelier: 200 };
    const plan = refreshPlanFromRows({ cap: { people: 3, hours: 35 } }, rs, cal), p3 = plan.pjs.find(p => p.pj === "PJ3");
    expect(plan.cap.people).toBe(3);
    expect(p3.hAt).toBe(200); expect(p3.hEst).toBe(true);
    expect(diffRows(rs, planToRows(plan, schedule(plan, cal), rs, null, cal))).toEqual([]);
  });
  test("v208 : capacité spéciale d'une semaine", () => {
    const rh = rows.map(r => ({ ...r, heuresAtelier: 200 })), plan = setCapWeek({ ...initPlanFromRows(rh, cal), cap: { people: 4, hours: 35 } }, "2026-10-19", 70), lm = loadModel(plan, schedule(plan, cal), cal);
    const w = lm.weeks.find(x => x.week === "2026-10-19"), n = lm.weeks.find(x => x.week === "2026-10-26");
    expect(w.cap).toBe(70); expect(w.special).toBe(true); expect(n.special).toBe(false);
    expect(setCapWeek(plan, "2026-10-19", null).capWeeks["2026-10-19"]).toBeUndefined();
  });
  test("v211 : nouveau PJ complet, 2 bancs, ordre des tâches", () => {
    let plan = initPlanFromRows(rows, cal);
    plan = newPjPlan(plan, cal, { pj: "pj9", start: "2026-11-02", durs: { production: 10, tests: 2, finProd: 3 }, works: { production: 80, finProd: 20 }, banc: 2, extra: [{ name: "Câblage", phase: "production", dur: 2, work: 16 }] });
    const p = plan.pjs.find(x => x.pj === "PJ9");
    expect(stepKeysOf(p)).toEqual(["arrivee", "production", "x1", "tests", "finProd", "depart"]);
    expect(benchOf(p)).toBe(2); expect(p.hAt).toBe(100);
    const s9 = schedule(plan, cal); expect(s9.cycle).toBeFalsy(); expect(pjDates(s9, "PJ9").depart > "2026-11-02").toBe(true);
    expect(stepKeysOf(moveStepOrder(plan, "PJ9", "x1", "production").pjs.find(x => x.pj === "PJ9"))[1]).toBe("x1");
    const t = addPhaseTask(plan, "PJ1", { name: "Essai froid", phase: "tests", dur: 1, after: "tests" }); expect(t.key).toBe(nodeKey("PJ1", "x1"));
    const two = splitBenches({ ...plan, rules: { banc: true } }, cal); const seqB = allLinks(two).filter(l => l.res === "banc");
    seqB.forEach(l => { const a = two.pjs.find(x => x.pj === l.from.split("|")[0]), b = two.pjs.find(x => x.pj === l.to.split("|")[0]); expect(benchOf(a)).toBe(benchOf(b)); });
  });
  test("v292 : jours sans production d'un PJ (Calendrier) : même fin, charge répartie sur les jours restants", () => {
    const rh = rows.map(r => ({ ...r, heuresAtelier: 200 })), plan = initPlanFromRows(rh, cal), base = schedule(plan, cal).nodes[nodeKey("PJ1", "production")];
    const off = makeCalendar({ closurePeriods: [], pjOff: { PJ1: ["2026-10-05", "2026-10-06"] } }), n = schedule(plan, off).nodes[nodeKey("PJ1", "production")];
    expect(n.s).toBe(base.s); expect(n.f).toBe(base.f); expect(n.finish).toBe(base.finish); expect(n.off.size).toBe(2);
    const lm0 = loadModel(plan, schedule(plan, cal), cal), lm = loadModel(plan, schedule(plan, off), off), i = [...n.off][0];
    expect(lm.day.get(i) || 0).toBe(0);
    const tot = m => [...m.day.values()].reduce((a, b) => a + b, 0);
    expect(Math.round(tot(lm))).toBe(Math.round(tot(lm0))); // les heures ne se perdent pas
    const other = [...Array(n.f - n.s + 1).keys()].map(k => n.s + k).find(k => !n.off.has(k));
    expect(lm.day.get(other)).toBeGreaterThan(lm0.day.get(other)); // plus d'heures les autres jours
  });
  test("v293 : premier jour de production sans production → le début se décale, la fin reste", () => {
    const rh = rows.map(r => ({ ...r, heuresAtelier: 200 })), plan = initPlanFromRows(rh, cal), base = schedule(plan, cal).nodes[nodeKey("PJ1", "production")];
    const off = makeCalendar({ closurePeriods: [], pjOff: { PJ1: [base.start] } }), n = schedule(plan, off).nodes[nodeKey("PJ1", "production")];
    expect(n.s).toBe(base.s + 1); expect(n.start).toBe(off.dateOf(base.s + 1)); expect(n.finish).toBe(base.finish); expect(n.off).toBeFalsy();
    const tot = m => [...m.day.values()].reduce((a, b) => a + b, 0);
    expect(Math.round(tot(loadModel(plan, schedule(plan, off), off)))).toBe(Math.round(tot(loadModel(plan, schedule(plan, cal), cal))));
  });
});

describe("v258 : début d'une tâche choisi en gardant les liens du PJ", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  test("plus tôt : le lien est gardé avec une avance ; plus tard : date imposée", () => {
    const plan = initPlanFromRows(rows, cal), s = schedule(plan, cal);
    const k = Object.keys(s.nodes).find(x => { const n = s.nodes[x]; return n.pj === "PJ1" && !n.ms && (plan.links || []).some(l => l.id === n.driver && l.from.startsWith("PJ1|")); });
    expect(k).toBeTruthy();
    const n = s.nodes[k], step = n.step, nLinks = plan.links.length;
    const early = cal.addWork(n.start, -2), r = startAtKeepLinks(plan, cal, "PJ1", step, early);
    expect(r.blocked).toBeNull();
    expect(schedule(r.plan, cal).nodes[k].start).toBe(early);
    expect(r.plan.links.length).toBe(nLinks);
    expect(r.plan.links.find(l => l.id === n.driver).lag).toBeLessThan(0);
    const late = cal.addWork(n.start, 3), r2 = startAtKeepLinks(plan, cal, "PJ1", step, late), n2 = schedule(r2.plan, cal).nodes[k];
    expect(n2.start).toBe(late); expect(n2.driver).toBe("snet");
    expect(startReason(r2.plan, n2)).toMatch(/date imposée/);
  });
});

describe("v259 : nivellement sur une période", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  test("hors période, rien ne bouge ; capacité choisie prise en compte", () => {
    const rs = rows.map(r => ({ ...r, heuresAtelier: 100 })), plan = initPlanFromRows(rs, cal);
    expect(levelPlan(plan, cal, { from: "2030-01-01", to: "2030-06-30", cap: 30 }).moved).toBe(0);
    expect(levelPlan(plan, cal, { from: "2026-01-01", to: "2027-12-31", cap: 30 }).moved).toBeGreaterThan(0);
  });
});

test("v312 : départ changé hors planificateur reporté dans le plan, début de production publié", () => {
  const { applyPendingDeparts } = require("./engine");
  const cal = makeCalendar({ closurePeriods: [] });
  const plan = initPlanFromRows(rows, cal), s = schedule(plan, cal), d0 = pjDates(s, "PJ1");
  expect(d0.debutProd).toBeTruthy();
  expect(planToRows(plan, s, rows, null, cal).find(r => r.pj === "PJ1").debutProd).toBe(d0.debutProd);
  const later = cal.addWork(d0.depart, 4), earlier = cal.addWork(d0.depart, -2);
  const a = applyPendingDeparts(plan, cal, { PJ1: { date: later } });
  expect(a.applied).toEqual(["PJ1"]); expect(pjDates(schedule(a.plan, cal), "PJ1").depart).toBe(later);
  const b = applyPendingDeparts(plan, cal, { PJ1: { date: earlier }, PJ999: { date: later } });
  expect(pjDates(schedule(b.plan, cal), "PJ1").depart).toBe(earlier); expect(b.applied).toEqual(["PJ1"]);
});

test("v420 : buffer par gamme — dessiné seulement, ou pris en compte (la tâche s'allonge, la charge ne le compte pas)", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  const base = initPlanFromRows(rows, cal), nk = nodeKey("PJ1", "production");
  const withBuf = setStep(base, "PJ1", "production", { buf: 3 });
  const off = schedule(withBuf, cal).nodes[nk], ref = schedule(base, cal).nodes[nk];
  expect(off).toMatchObject({ buf: 3, bufIn: false, dur: ref.dur, finish: ref.finish });
  const on = schedule({ ...withBuf, bufOn: true }, cal).nodes[nk];
  expect(on).toMatchObject({ buf: 3, bufIn: true, dur: ref.dur + 3 });
  expect(on.f).toBe(ref.f + 3);
});

test("v647 : les tâches ajoutées au planificateur sont publiées avec le PJ et comptent comme un changement", () => {
  const { addPhaseTask, publishedSteps } = require("./engine");
  const cal = makeCalendar({});
  const rows = [{ pj: "PJ472", gamme: "100LTV3", etat: "MONTAGE", arrivee: "2026-10-30", debutProd: "2026-10-30", tests: "2026-12-15", testsFin: "2026-12-16", finProd: "2027-01-11", depart: "2027-01-11" }];
  const plan0 = initPlanFromRows(rows, cal);
  const base = planToRows(plan0, schedule(plan0, cal), rows, null, cal);
  expect(diffRows(rows, base)).toEqual([]); // plan repris tel quel : rien à publier
  const { plan } = addPhaseTask(plan0, "PJ472", { name: "Pré Heater", phase: "production", dur: 2, after: "production" });
  const out = planToRows(plan, schedule(plan, cal), rows, null, cal);
  const st = out[0].steps;
  expect(st.map(x => x.l)).toContain("Pré Heater");
  expect(st.find(x => x.l === "Pré Heater")).toMatchObject({ ph: "production", ms: false });
  expect(st.find(x => x.k === "arrivee").ms).toBe(true);
  expect(diffRows(rows, out).some(c => c.field === "steps")).toBe(true);
  expect(publishedSteps(plan.pjs[0], schedule(plan, cal)).length).toBe(st.length);
});

// v683 : toute tâche se renomme, étapes de base comprises ; un nom vide rend le nom d'origine
test("v683 : renommer une étape de base", () => {
  const { stepLabel, diffPlans } = require("./engine");
  const plan = initPlanFromRows(rows, makeCalendar({ closurePeriods: [] }));
  expect(stepLabel(plan.pjs[0], "production")).toBe("Production");
  const p2 = setStep(plan, "PJ1", "production", { name: "Montage skid" });
  expect(stepLabel(p2.pjs.find(p => p.pj === "PJ1"), "production")).toBe("Montage skid");
  expect(diffPlans(plan, p2).some(c => /renommée « Production » → « Montage skid »/.test(c.text))).toBe(true);
  const p3 = setStep(p2, "PJ1", "production", { name: null });
  expect(stepLabel(p3.pjs.find(p => p.pj === "PJ1"), "production")).toBe("Production");
});

// v687 : demi-journées — durée 1,5 j, début l'après-midi, la tâche suivante commence à midi
test("v687 : le planificateur compte en demi-journées", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  const plan = { v: 2, pjs: [{ pj: "PJ7", steps: { production: { dur: 1.5, snet: "2026-12-07", pm: true }, tests: { dur: 0.5 } } }], links: [{ id: "a", from: "PJ7|production", to: "PJ7|tests", type: "FS", lag: 0 }] };
  const s = schedule(plan, cal), p = s.nodes["PJ7|production"], t = s.nodes["PJ7|tests"];
  expect(p.start).toBe("2026-12-07"); expect(p.pm).toBe(true); expect(p.finish).toBe("2026-12-08"); expect(p.am).toBe(false);
  expect(t.start).toBe("2026-12-09"); expect(t.pm).toBe(false); expect(t.am).toBe(true); expect(t.dur).toBe(0.5);
  const s2 = schedule({ ...plan, pjs: [{ pj: "PJ7", steps: { production: { dur: 1.5, snet: "2026-12-07" }, tests: { dur: 1 } } }] }, cal);
  expect(s2.nodes["PJ7|production"].finish).toBe("2026-12-08"); expect(s2.nodes["PJ7|production"].am).toBe(true);
  expect(s2.nodes["PJ7|tests"].start).toBe("2026-12-08"); expect(s2.nodes["PJ7|tests"].pm).toBe(true); expect(s2.nodes["PJ7|tests"].finish).toBe("2026-12-09");
});

// v692 (vu en essayant les Couloirs) : une tâche avec réserve décalée d'une demi-journée garde la même charge
test("v692 : charge d'une tâche avec réserve qui commence l'après-midi", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  const mk = pm => ({ v: 2, bufOn: true, cap: { people: 2, hours: 35 }, pjs: [{ pj: "PJ8", hAt: 0, steps: { finProd: { dur: 1, buf: 1, work: 16, snet: "2026-12-21", pm }, production: { dur: 1, work: 0, snet: "2026-12-14" } } }], links: [] });
  const tot = pm => { const p = mk(pm), L = loadModel(p, schedule(p, cal), cal); return [...L.day.values()].reduce((a, b) => a + b, 0); };
  expect(tot(false)).toBeCloseTo(16); expect(tot(true)).toBeCloseTo(16);
});

// v692 : la barre de charge (bucketsOf) compte aussi les demi-journées à moitié
test("v692 : charge par semaine d'une tâche décalée d'une demi-journée", () => {
  const { bucketsOf } = require("./PlannerLoad");
  const cal = makeCalendar({ closurePeriods: [] });
  const mk = pm => ({ v: 2, cap: { people: 2, hours: 35 }, pjs: [{ pj: "PJ8", hAt: 0, steps: { finProd: { dur: 2, work: 20, snet: "2026-12-21", pm }, production: { dur: 1, work: 0, snet: "2026-12-14" } } }], links: [] });
  const wk = pm => { const p = mk(pm), L = loadModel(p, schedule(p, cal), cal); return bucketsOf(L, cal, "week", p).reduce((a, b) => a + b.hours, 0); };
  expect(wk(false)).toBeCloseTo(20); expect(wk(true)).toBeCloseTo(20);
});

describe("v702 (audit C2) : lissage à la demi-journée", () => {
  const cal = makeCalendar({ closurePeriods: [] });
  test("un début de lissage l'après-midi (lvlPm) est suivi par le calcul", () => {
    const plan = initPlanFromRows(rows, cal), pj = plan.pjs[0].pj, k = nodeKey(pj, "production");
    const n0 = schedule(plan, cal).nodes[k], d = cal.addWork(n0.start, 20);
    const n = schedule(setStep(plan, pj, "production", { lvl: d, lvlPm: true }), cal).nodes[k];
    expect(n.start).toBe(d); expect(n.pm).toBe(true); expect(n.driver).toBe("lvl");
  });
  test("après lissage, aucune demi-journée ne dépasse la capacité (hors tâches trop denses)", () => {
    const rs = rows.map(r => ({ ...r, heuresAtelier: 100 })), plan = initPlanFromRows(rs, cal);
    const r = levelPlan(plan, cal, { cap: 60 }); expect(r.stuck).toBe(false);
    const m = loadModel(r.plan, schedule(r.plan, cal), cal), capDay = 60 / 5;
    const dense = new Set(); m.phases.filter(x => x.daily > capDay + 1e-6).forEach(x => { for (let i = x.s; i <= x.f; i++) dense.add(i); });
    [...m.day.entries()].filter(([i]) => !dense.has(i)).forEach(([, v]) => expect(v).toBeLessThanOrEqual(capDay + 1e-6));
  });
});
