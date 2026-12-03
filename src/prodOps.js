// v657, v660 : les opérations d’atelier d’un PJ, telles que le planificateur les publie (row.steps, V647), pour le Calendrier et le Gantt.
// Sans tâches publiées, les dates du planning donnent Production, Tests et Packing (machineTasks, V655).
import { toLocalISO } from "./parsers";
import { presenceDates } from "./pjMeta";

const iso = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : toLocalISO(d); };
const addIso = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return toLocalISO(d); };
const MAIN = { production: "Production", tests: "Tests", finProd: "Packing" };
// v655 : tâches d’une machine — celles du planificateur, sinon les dates du planning
export function machineTasks(r) {
  const st = Array.isArray(r.steps) ? r.steps.filter(x => x && !x.ms && x.from && x.to && x.ph !== "arrivee" && x.ph !== "depart") : [];
  if (st.length) return st.map(x => { const ph = MAIN[x.ph] ? x.ph : "production"; return { ph, l: x.l || MAIN[ph], custom: /^x\d+$/.test(String(x.k || "")), from: iso(x.from), to: iso(x.to) }; })
    .filter(x => x.from && x.to && x.to >= x.from).sort((a, b) => a.from.localeCompare(b.from));
  const arr = iso(r.arrivee), p0 = iso(r.debutProd) || arr, tst = iso(r.tests), tE = iso(r.testsFin) || tst, fin = iso(r.finProd), dep = iso(r.depart), out = [];
  const add = (ph, a, b) => { if (a && b && b >= a) out.push({ ph, l: MAIN[ph], from: a, to: b }); };
  add("production", p0, tst ? addIso(tst, -1) : fin || (dep ? addIso(dep, -1) : null));
  add("tests", tst, tE);
  if (tE) add("finProd", addIso(tE, 1), fin && fin > tE ? fin : dep ? addIso(dep, -1) : null);
  return out;
}
// Jalons clés (dates actuelles seulement) : arrivée, FAT client, visite NOBO, départ
export const JALONS = { arr: { l: "Arrivée", g: "▲" }, fat: { l: "FAT client", g: "C" }, nobo: { l: "Visite NOBO", g: "N" }, dep: { l: "Départ", g: "◆" } };
export function machineMilestones(r) {
  const pd = presenceDates(r.clientPresence);
  return [["arr", iso(r.arrivee)], ["fat", iso(pd.client)], ["nobo", iso(pd.nobo)], ["dep", iso(r.depart)]].filter(x => x[1]).map(([k, d]) => ({ k, d }));
}
// v660, v661 (demandé : « je ne dois voir que Production, pas de montage méca ou élec, et sur les productions supplémentaires le nom que
// j’ai mis dans la tâche ») : une étape du planificateur s’écrit par le nom de sa phase (Production, Tests, Packing) ; une tâche ajoutée
// (clé x1, x2…) par le nom qu’on lui a donné ; couleur de la phase seulement (stageSoft). Plus de sous-état (montage méca / élec).
export function opOf(name, phase, custom) {
  const ph = MAIN[phase] ? phase : "production";
  return { label: custom && String(name || "").trim() ? String(name).trim() : MAIN[ph], ph };
}
// Opérations d’un PJ : [{ label, ph, a, b (ISO), lane }] ; lane 0 = la suite, 1 et plus = en parallèle
export function machineOps(r) {
  const ops = machineTasks(r).map(t => ({ ...opOf(t.l, t.ph, t.custom), a: t.from, b: t.to }))
    .sort((x, y) => x.a.localeCompare(y.a) || y.b.localeCompare(x.b));
  const ends = []; ops.forEach(o => { let k = ends.findIndex(e => e < o.a); if (k < 0) { k = ends.length; ends.push(""); } ends[k] = o.b; o.lane = k; });
  return ops;
}
// Opération du jour (d’abord celle de la suite)
export const opToday = (ops, day) => ops.find(o => o.lane === 0 && o.a <= day && day <= o.b) || ops.find(o => o.a <= day && day <= o.b) || null;
