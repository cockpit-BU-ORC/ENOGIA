// v224 : insertion d'une tâche entre deux tâches (les liens suivent) et bancs d'essai (aucun chevauchement avec la règle).
import * as E from "./engine";

const loc = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const iso = k => { const d = new Date(); d.setDate(d.getDate() + k); return loc(d); };
const rows = Array.from({ length: 6 }, (_, i) => ({ pj: "PJ" + (470 + i), etat: "MONTAGE", gamme: "180MT", arrivee: iso(-20 + i * 3), tests: iso(1 + i * 2), testsFin: iso(4 + i * 2), finProd: iso(10 + i * 3), depart: iso(12 + i * 3), heuresAtelier: 160 }));

test("une tâche insérée reprend les liens de la tâche d'avant", () => {
  const cal = E.makeCalendar({});
  const p = E.newPjPlan({ v: 2, pjs: [], links: [] }, cal, { pj: "PJ900", durs: {}, works: {} });
  const r = E.addPhaseTask(p, "PJ900", { name: "Peinture", phase: "production", dur: 2, after: "production" });
  expect(r.plan.links.some(l => l.from === "PJ900|production" && l.to === r.key)).toBe(true);
  expect(r.plan.links.some(l => l.from === r.key && l.to === "PJ900|tests")).toBe(true);
  expect(r.plan.links.some(l => l.from === "PJ900|production" && l.to === "PJ900|tests")).toBe(false);
});

test("bancs : avec la règle, plus aucun chevauchement sur un même banc", () => {
  const cal = E.makeCalendar({});
  let p = E.initPlanFromRows(rows, cal);
  p = { ...p, pjs: p.pjs.map(x => x.steps.tests ? { ...x, steps: { ...x.steps, tests: { ...x.steps.tests, banc: 1 } } } : x) };
  expect(E.benchConflicts(p, E.schedule(p, cal)).length).toBeGreaterThan(0);
  const p2 = E.benchOrderByStart(E.setRules(p, { banc: true }), cal);
  expect(E.benchConflicts(p2, E.schedule(p2, cal)).length).toBe(0);
  const p3 = E.setBench(p2, cal, "PJ471", 2);
  expect(E.benchConflicts(p3, E.schedule(p3, cal)).length).toBe(0);
});

test("priorité : le plus grand numéro passe en tête, archivage réversible", () => {
  const cal = E.makeCalendar({});
  let p = E.initPlanFromRows(rows, cal);
  p = E.setPrio(p, "PJ474", 9); p = E.setPrio(p, "PJ472", 3);
  expect(p.pjs.slice(0, 2).map(x => x.pj)).toEqual(["PJ474", "PJ472"]);
  expect(p.order.prod[0]).toBe("PJ474");
  const a = E.setArchived(p, "PJ470", true);
  expect(!!a.pjs.find(x => x.pj === "PJ470").archived).toBe(true);
  expect(E.setArchived(a, "PJ470", false).pjs.find(x => x.pj === "PJ470").archived).toBeUndefined();
});

test("v550 : tâches enchaînées — mêmes dates, puis tout suit l'arrivée et la production, durées inchangées", () => {
  const cal = E.makeCalendar({});
  const p0 = E.initPlanFromRows(rows, cal), c = E.chainPins(p0, cal);
  const d = (pl, pj) => E.pjDates(E.schedule(pl, cal), pj);
  rows.forEach(r => expect(d(c, r.pj)).toEqual(d(p0, r.pj)));
  const before = d(c, "PJ472"), s0 = E.schedule(c, cal).nodes["PJ472|tests"];
  // arrivée + 5 jours ouvrés : tout se décale, la durée des tests ne change pas
  const arr = E.schedule(c, cal).nodes["PJ472|arrivee"].start;
  const m = E.normalizePlan(E.setStep(c, "PJ472", "arrivee", { snet: cal.addWork(arr, 5) }), cal);
  const s1 = E.schedule(m, cal).nodes["PJ472|tests"];
  expect(s1.s - s0.s).toBe(5); expect(s1.dur).toBe(s0.dur);
  expect(d(m, "PJ472").depart > before.depart).toBe(true);
  // production plus longue : les tests suivent
  const pr = E.schedule(c, cal).nodes["PJ473|production"];
  const m2 = E.normalizePlan(E.setStep(c, "PJ473", "production", { dur: pr.dur + 3 }), cal);
  expect(E.schedule(m2, cal).nodes["PJ473|tests"].s - E.schedule(c, cal).nodes["PJ473|tests"].s).toBe(3);
});

test("v550 : banc choisi automatiquement, sauf si on le fixe à la main", () => {
  const cal = E.makeCalendar({});
  let p = E.chainPins(E.initPlanFromRows(rows, cal), cal);
  p = { ...p, pjs: p.pjs.map(x => x.steps.tests ? { ...x, steps: { ...x.steps, tests: { ...x.steps.tests, banc: 1 } } } : x) };
  const a = E.normalizePlan(p, cal);
  expect(E.benchConflicts(a, E.schedule(a, cal)).length).toBeLessThan(E.benchConflicts(p, E.schedule(p, cal)).length);
  expect(E.normalizePlan({ ...p, autoBanc: false }, cal).pjs.map(E.benchOf)).toEqual(p.pjs.map(E.benchOf));
});

// v860 : retarder un PJ ne retarde pas les autres quand l'autre banc est libre (le banc change tout seul), et un PJ qui n'a
// pas besoin de changer garde son banc.
test("v860 : banc changé automatiquement pour garder les dates des autres PJ", () => {
  const cal = E.makeCalendar({});
  const c = E.normalizePlan(E.setRules(E.chainPins(E.initPlanFromRows(rows, cal), cal), { banc: true }), cal);
  const s0 = E.schedule(c, cal);
  const benches0 = c.pjs.map(E.benchOf);
  // PJ471 : production + 4 jours → ses tests se décalent
  const pr = s0.nodes["PJ471|production"];
  const m = E.normalizePlan(E.setStep(c, "PJ471", "production", { dur: pr.dur + 4 }), cal, c), s1 = E.schedule(m, cal);
  const late = rows.map(r => r.pj).filter(pj => pj !== "PJ471" && s1.nodes[pj + "|depart"].s > s0.nodes[pj + "|depart"].s);
  expect(late).toEqual([]);
  expect(E.benchConflicts(m, s1).length).toBe(0);
  // rien ne change → aucun banc ne change
  expect(E.normalizePlan(c, cal).pjs.map(E.benchOf)).toEqual(benches0);
});

test("v860 : pjMoves donne l'écart du départ (rouge = plus tard) et le changement de banc", () => {
  const cal = E.makeCalendar({});
  const c = E.normalizePlan(E.setRules(E.chainPins(E.initPlanFromRows(rows, cal), cal), { banc: true }), cal);
  const pr = E.schedule(c, cal).nodes["PJ471|production"];
  const m = E.normalizePlan(E.setStep(c, "PJ471", "production", { dur: pr.dur + 4 }), cal, c);
  const mv = E.pjMoves(c, m, cal);
  expect(mv.get("PJ471").d).toBeGreaterThan(0);
  expect(mv.has("PJ474")).toBe(false);
  expect(E.pjMoves(c, c, cal).size).toBe(0);
});
