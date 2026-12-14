// v841 (lot 5 du téléphone, maquette maquettes-design/v841-telephone-lot5.html validée : « Go, lot 5 ») : ce que le Calendrier et le Gantt
// montrent au téléphone, calculé ici (module pur, testé par calPhone.test.js) :
//   dayItems    : un jour — les PJ qui ont une tâche ce jour-là (celle de la suite d'abord), où elle en est (jour N / M en jours ouvrés)
//                 et les jalons du jour ;
//   agenda      : les jalons (arrivée, FAT client, NOBO, départ) d'une période, rangés par semaine ou par mois ;
//   lateCards   : Gantt › Retards en cartes — écart du départ sur l'initial, jours déclarés, reste à expliquer (mêmes règles que delayModel).
import { machineOps, machineMilestones } from "./prodOps";
import { workDaysBetween } from "./workDays";
import { toLocalISO } from "./parsers";

const dOf = s => new Date(s + "T12:00:00");
export const addIso = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return toLocalISO(d); };
export const mondayIso = s => { const d = dOf(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return toLocalISO(d); };
const uniq = data => { const seen = new Set(); return (data || []).filter(r => r && r.pj && !seen.has(r.pj) && seen.add(r.pj)); };

export function dayItems(data, day, closurePeriods) {
  const items = [], jal = [];
  uniq(data).forEach(r => {
    const ops = machineOps(r), on = ops.filter(o => o.a <= day && day <= o.b).sort((a, b) => a.lane - b.lane), dep = (machineMilestones(r).find(j => j.k === "dep") || {}).d || null;
    machineMilestones(r).forEach(j => { if (j.d === day) jal.push({ pj: r.pj, k: j.k, r }); });
    if (!on.length) return;
    const o = on[0], all = workDaysBetween(o.a, o.b, closurePeriods), n = all.filter(x => x <= day).length;
    items.push({ pj: r.pj, r, op: o, more: on.slice(1), n, tot: all.length, dep });
  });
  items.sort((a, b) => a.op.b.localeCompare(b.op.b) || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
  const ord = { dep: 0, arr: 1, fat: 2, nobo: 3 };
  jal.sort((a, b) => ord[a.k] - ord[b.k] || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
  return { items, jal };
}
// Le jour suivant qui porte un jalon (après `day`, dans `days` jours), pour « mercredi : départ de PJ903-2 »
export function nextJalon(data, day, days = 14) {
  let best = null; const end = addIso(day, days);
  uniq(data).forEach(r => machineMilestones(r).forEach(j => { if (j.d > day && j.d <= end && (!best || j.d < best.d || (j.d === best.d && j.k === "dep" && best.k !== "dep"))) best = { ...j, pj: r.pj }; }));
  return best;
}
const monthEnd = a => { const d = dOf(a); return toLocalISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); };
export const JAL_KIND = { all: () => true, dep: k => k === "dep", arr: k => k === "arr", visit: k => k === "fat" || k === "nobo" };
// by = "week" (lundi → dimanche) ou "month" ; n périodes depuis celle de `from`
export function agenda(data, from, by, n, kind = "all") {
  const ok = JAL_KIND[kind] || JAL_KIND.all, groups = [];
  let a = by === "month" ? from.slice(0, 8) + "01" : mondayIso(from);
  for (let i = 0; i < n; i++) {
    const b = by === "month" ? monthEnd(a) : addIso(a, 6);
    groups.push({ a, b, items: [] });
    a = addIso(b, 1);
  }
  const last = groups.length ? groups[groups.length - 1].b : from;
  uniq(data).forEach(r => machineMilestones(r).forEach(j => { if (!ok(j.k) || j.d < groups[0].a || j.d > last) return; const g = groups.find(x => x.a <= j.d && j.d <= x.b); if (g) g.items.push({ d: j.d, k: j.k, pj: r.pj, r }); }));
  groups.forEach(g => g.items.sort((x, y) => x.d.localeCompare(y.d) || String(x.pj).localeCompare(String(y.pj), "fr", { numeric: true })));
  return groups;
}
export const countKinds = (data, a, b) => { const c = { all: 0, dep: 0, arr: 0, visit: 0 };
  uniq(data).forEach(r => machineMilestones(r).forEach(j => { if (j.d < a || j.d > b) return; c.all++; Object.keys(JAL_KIND).forEach(k => { if (k !== "all" && JAL_KIND[k](j.k)) c[k]++; }); })); return c; };

// Gantt › Retards : une carte par PJ qui a un écart connu ; le plus en retard d'abord
export function lateCards(data, delays) {
  return uniq(data).filter(r => r.depart && r.drift != null && r.etat !== "SHIPPED").map(r => {
    const dep = String(r.depart).slice(0, 10), drift = Number(r.drift) || 0, init = addIso(dep, -drift);
    const declared = ((delays && delays[r.pj]) || []).filter(x => x && x.type).reduce((s, x) => s + (Number(x.days) || 0), 0);
    const ops = machineOps(r), from = [ops[0] && ops[0].a, init, dep].filter(Boolean).sort()[0];
    return { pj: r.pj, r, dep, init, drift, declared, unexplained: Math.max(0, drift - declared), ops, span: { from: addIso(from, -3), to: addIso([dep, init].sort()[1], 7) } };
  }).sort((a, b) => b.drift - a.drift || a.dep.localeCompare(b.dep));
}
export const LATE_FILTERS = { late: c => c.drift > 0, explain: c => c.unexplained > 0, all: () => true };
// position (0–100 %) d'une date dans la fenêtre d'une carte
export const pctIn = (span, d) => { const a = dOf(span.from).getTime(), b = dOf(span.to).getTime(), x = dOf(d).getTime(); return b <= a ? 0 : Math.max(0, Math.min(100, (x - a) / (b - a) * 100)); };
