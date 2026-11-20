// v445 (« GO pour les deux KPI ») : qualité des tests et fiabilité du planning. Logique pure, sans React ni Firestore.
//
// 1. Tests réussis du premier coup = tests réussis qui n'ont jamais été en échec / tests terminés (réussis ou en échec).
//    Le premier échec d'un test est gardé dans plan.ko1 depuis la V445 (setStatus) : avant cette date, un test repassé d'« échec » à
//    « réussi » n'a pas laissé de trace et compte comme réussi du premier coup. `since` le rappelle à l'écran.
// 2. Fiabilité du planning = jalons déjà passés (arrivée, début des tests, fin de production, départ) tenus à `tol` jours près par
//    rapport au planning initial / jalons passés qui ont une date initiale.
import { planOf, catalogOf, statusOf, selectedIds, activeSections } from "./testPlan";
import { presenceKind } from "./pjMeta";

export const KO1_SINCE = "2026-11-20";
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const day = v => (v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : "");
const days = (a, b) => Math.round((new Date(day(b) + "T12:00:00") - new Date(day(a) + "T12:00:00")) / 86400000);

export function firstPass(testsDoc, rows) {
  const cat = catalogOf(testsDoc || {}), out = { total: 0, ok1: 0, fails: 0, byGamme: {}, byTest: {} };
  (rows || []).forEach(r => { if (!r || !r.pj) return; const plan = planOf(testsDoc || {}, r.pj);
    activeSections(presenceKind(r.clientPresence || null)).forEach(sec => selectedIds(plan, cat, sec).forEach(id => {
      const st = statusOf(plan, sec, id); if (st !== "ok" && st !== "ko") return;
      const failed = st === "ko" || !!(plan.ko1 && plan.ko1[sec] && plan.ko1[sec][id]);
      const name = ((cat[sec] || []).find(t => t.id === id) || {}).name || id, g = r.gamme || "Sans gamme";
      const G = (out.byGamme[g] = out.byGamme[g] || { k: g, total: 0, ok1: 0 }), T = (out.byTest[name] = out.byTest[name] || { name, total: 0, fails: 0 });
      out.total++; G.total++; T.total++;
      if (failed) { out.fails++; T.fails++; } else { out.ok1++; G.ok1++; }
    })); });
  return { total: out.total, ok1: out.ok1, fails: out.fails, pct: pct(out.ok1, out.total),
    byGamme: Object.values(out.byGamme).map(g => ({ ...g, pct: pct(g.ok1, g.total) })).sort((a, b) => a.pct - b.pct || b.total - a.total),
    byTest: Object.values(out.byTest).filter(t => t.fails).sort((a, b) => b.fails - a.fails || a.name.localeCompare(b.name)) };
}

export const REL_STEPS = [["arrivee", "Arrivée"], ["tests", "Début des tests"], ["finProd", "Fin de production"], ["depart", "Départ"]];
export function planReliability(rows, initialByPJ, today = new Date().toISOString().slice(0, 10), tol = 2) {
  const by = Object.fromEntries(REL_STEPS.map(([k, label]) => [k, { k, label, total: 0, kept: 0 }])), late = [];
  (rows || []).forEach(r => { const ini = r && initialByPJ && initialByPJ[r.pj]; if (!ini) return;
    REL_STEPS.forEach(([k, label]) => { const now = day(r[k]), was = day(ini[k]); if (!now || !was || now > day(today)) return;
      const d = days(was, now); by[k].total++; if (Math.abs(d) <= tol) by[k].kept++; else late.push({ pj: r.pj, k, label, delta: d }); }); });
  const L = Object.values(by), total = L.reduce((s, x) => s + x.total, 0), kept = L.reduce((s, x) => s + x.kept, 0);
  return { total, kept, pct: pct(kept, total), tol, bySteps: L.map(x => ({ ...x, pct: pct(x.kept, x.total) })), off: late.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)) };
}
