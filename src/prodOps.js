// v657 (maquette v661-calendrier-production, choix de Gabriel : « B + Gantt ») : les opérations d’atelier d’un PJ, telles que le
// planificateur les publie (row.steps, V647), avec un code et une couleur, pour le Calendrier de production et le Gantt.
// Une tâche connue (Montage méca, Tuyauterie, Tests…) prend son code ; une tâche « Production » sans nom propre prend l’état de la
// machine (Montage méca / Montage élec) ; une tâche inconnue prend les initiales de son nom et la couleur de sa phase.
// Sans tâches publiées, les dates du planning donnent Production, Tests et Packing (machineTasks, V655).
import { OP_COLORS } from "./theme";
import { toLocalISO } from "./parsers";
import { presenceDates } from "./pjMeta";

const iso = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : toLocalISO(d); };
const addIso = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return toLocalISO(d); };
const MAIN = { production: "Production", tests: "Tests", finProd: "Packaging" };
// v655 : tâches d’une machine — celles du planificateur, sinon les dates du planning
export function machineTasks(r) {
  const st = Array.isArray(r.steps) ? r.steps.filter(x => x && !x.ms && x.from && x.to && x.ph !== "arrivee" && x.ph !== "depart") : [];
  if (st.length) return st.map(x => { const ph = MAIN[x.ph] ? x.ph : "production"; return { ph, l: x.l || MAIN[ph], from: iso(x.from), to: iso(x.to) }; })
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
const KNOWN = [["reception", "REC", "Réception"], ["montage meca", "MM", "Montage méca"], ["tuyauterie", "TY", "Tuyauterie"], ["cablage", "CA", "Câblage armoire"],
  ["montage elec", "ME", "Montage élec"], ["remplissage", "RE", "Remplissage"], ["pre heater", "PH", "Pré Heater"], ["test mitraillette", "TM", "Test mitraillette"], ["tests", "TE", "Tests"], ["test", "TE", "Tests"],
  ["packing", "PK", "Packing"], ["packaging", "PK", "Packing"], ["fin prod", "PK", "Packing"], ["production", "PR", "Production"]];
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const PHASE_FALLBACK = { production: "XP", tests: "XT", finProd: "XK" };
const ETAT_OP = { MONTAGE: "montage meca", ELEC: "montage elec" };
// v658 : clé d’une opération dans le réglage « Codes et couleurs » (planning/opCodes : { ops: { clé: { code, color } } })
export const opKey = name => norm(name);
// Opérations proposées d’office dans le réglage (les tâches du plan s’y ajoutent)
export const OP_DEFAULTS = [["Réception", "production"], ["Montage méca", "production"], ["Tuyauterie", "production"], ["Câblage armoire", "production"], ["Montage élec", "production"],
  ["Remplissage", "production"], ["Pré Heater", "production"], ["Production", "production"], ["Tests", "tests"], ["Test mitraillette", "tests"], ["Packing", "finProd"]];
const safeColor = c => /^#[0-9a-fA-F]{6}$/.test(String(c || "")) ? c : null;
export const safeOpCode = c => String(c || "").replace(/[^0-9A-Za-zÀ-ÿ]/g, "").slice(0, 4).toUpperCase() || null;
// Code, libellé et couleur d’une tâche ; cfg = réglage du planificateur (v658), qui l’emporte sur le code et la couleur d’office
export function opOf(name, phase, etat, cfg) {
  let n = norm(name);
  if ((n === "production" || !n) && phase === "production" && ETAT_OP[etat]) n = ETAT_OP[etat];
  const k = KNOWN.find(([key]) => n === key || n.startsWith(key + " "));
  let o;
  if (k) o = { code: k[1], label: n === k[0] ? k[2] : String(name), color: OP_COLORS[k[1]] };
  else {
    const words = String(name || "Tâche").trim().split(/\s+/).filter(Boolean);
    const code = (words.length > 1 ? words.slice(0, 3).map(w => w[0]).join("") : (words[0] || "T").slice(0, 2)).toUpperCase();
    o = { code, label: String(name || "Tâche"), color: OP_COLORS[PHASE_FALLBACK[phase] || "XP"] };
  }
  const own = cfg && cfg.ops && (cfg.ops[n] || cfg.ops[norm(name)]);
  if (own) { const c = safeColor(own.color), d = safeOpCode(own.code); if (c) o.color = c; if (d) o.code = d; }
  return o;
}
// Opérations d’un PJ : [{ code, label, color, ph, a, b (ISO), lane }] ; lane 0 = la suite, 1 et plus = en parallèle
export function machineOps(r, cfg) {
  const ops = machineTasks(r).map(t => ({ ...opOf(t.l, t.ph, r.etat, cfg), ph: t.ph, a: t.from, b: t.to }))
    .sort((x, y) => x.a.localeCompare(y.a) || y.b.localeCompare(x.b));
  const ends = []; ops.forEach(o => { let k = ends.findIndex(e => e < o.a); if (k < 0) { k = ends.length; ends.push(""); } ends[k] = o.b; o.lane = k; });
  return ops;
}
// Opération du jour (d’abord celle de la suite)
export const opToday = (ops, day) => ops.find(o => o.lane === 0 && o.a <= day && day <= o.b) || ops.find(o => o.a <= day && day <= o.b) || null;
