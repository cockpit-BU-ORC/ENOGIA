// v670 (demandé : « intégrer cet artefact dans le cockpit, dans la page KPI, en React » ; maquette B complète validée : « Go pour intégrer
// l'artefact ») : simulateur de capacité de l'atelier pour une année (KPI › Capacité). Même logique que l'artefact d'origine, sur les quatre
// gammes (v829 ; avant : les configurations turbine). Chaque valeur est « Auto » (reprise du site : machines du
// planning dont la production tombe dans l'année, prix de Finance, heures atelier du planning, effectif du planificateur, fermetures) ou
// « Fixé » (saisie gardée dans planning/capacite). Calculs purs, testés dans capacite.test.js.
import { isClosedDay, isWeekend } from "./workDays";

// v829 (demandé : « l'onglet Capacité n'est pas conforme à l'artefact d'origine : il ne m'aide pas à connaître le CA que je pourrais faire
// l'année prochaine avec les machines déjà dans le pipe et combien de machines je pourrais mettre » ; maquette v828-capacite-ca-possible
// validée : « Go ») : modèles = gammes, comme l'artefact (plus les configurations turbine), du plus petit au plus gros.
export const CAP_MODELS = ["10LT", "20LT", "40LT", "100LT", "100MT", "180LT", "180MT"];
export const capLabel = id => id;
// gamme du planning (« 180LTV3 », « 100LTV2R », « 40LT V2R »…) → modèle de Capacité ; null si ce n'est pas une gamme ORC connue
export const gammeModel = g => { const m = String(g || "").toUpperCase().replace(/\s+/g, "").match(/^(\d+)(LT|MT)/); const id = m ? m[1] + m[2] : null; return id && CAP_MODELS.includes(id) ? id : null; };
export const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
// valeurs de repli quand le site n'a rien (heures atelier, prix en k€, surface au sol en m²)
export const CAP_FALLBACK = { "10LT": { h: 150, p: 90, s: 12 }, "20LT": { h: 200, p: 120, s: 15 }, "40LT": { h: 350, p: 220, s: 20 }, "100LT": { h: 600, p: 420, s: 30 }, "100MT": { h: 700, p: 550, s: 35 }, "180LT": { h: 950, p: 700, s: 45 }, "180MT": { h: 1100, p: 850, s: 50 } };
export const CAP_R0 = { start: 5, startS: "auto", wy: 44, wyS: "auto", hw: 35, extra: 15, hireM: 0, hireN: 0, gain: 0, tgt: 90, tol: 10, surf: 600, share: 70 };

const iso = d => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || "").slice(0, 10));
const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
const U = s => String(s || "").toUpperCase().replace(/\s+/g, "");
const baseOf = pj => U(pj).split("-")[0];
const avg = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : null);

// prix d'une machine (k€) d'après Finance : jalons de ce PJ ; à défaut, jalons du projet (n° avant le tiret) partagés entre ses machines
export function pricesFromFinance(cashRows, rows) {
  const byKey = {}; (cashRows || []).forEach(r => { if (!r || !r.pj) return; const k = U(r.pj); byKey[k] = (byKey[k] || 0) + (Number(r.montant) || 0); });
  const n = {}; (rows || []).forEach(r => { if (r && r.pj) n[baseOf(r.pj)] = (n[baseOf(r.pj)] || 0) + 1; });
  return pj => { const k = U(pj), b = baseOf(pj); const v = byKey[k] != null ? byKey[k] : b !== k && byKey[b] != null ? byKey[b] / (n[b] || 1) : null; return v ? v / 1000 : null; };
}

// v699 (demandé : « le prix des machines dans la sous-page Capacité est le prix par machine et non par contrat ») : prix d'une machine (k€)
// = part de chaque jalon de Finance qui revient à ce PJ, comme dans la fiche d'un PJ (cashGroupsFor : jalons propres à la machine, sinon
// contrat ÷ nombre de machines liées) ; sans les jalons EPC (pas le prix de la machine). null sans jalon.
export function machinePrice(groups) {
  let s = 0, any = false;
  (groups || []).forEach(g => (g.rows || []).forEach(r => { if (!r || r.epc) return; any = true; s += (Number(r.montant) || 0) * (r._share != null ? r._share : g.share != null ? g.share : 1); }));
  return any && s ? s / 1000 : null;
}

// jours ouvrés de l'année hors fermetures → semaines travaillées
export function workWeeks(year, closurePeriods) {
  let n = 0; for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) { const k = d.toISOString().slice(0, 10); if (!isWeekend(k) && !isClosedDay(closurePeriods, k)) n++; }
  return Math.round(n / 5);
}

// part de [a, b] dans chaque mois de l'année (en jours) : 12 nombres dont la somme vaut la part de la période tombée dans l'année
export function monthShares(a, b, year) {
  const out = Array(12).fill(0); if (!okDate(a) || !okDate(b) || b < a) return out;
  const t0 = Date.parse(a + "T12:00:00Z"), t1 = Date.parse(b + "T12:00:00Z"), tot = Math.round((t1 - t0) / 864e5) + 1;
  for (let t = t0; t <= t1; t += 864e5) { const d = new Date(t); if (d.getUTCFullYear() === year) out[d.getUTCMonth()] += 1 / tot; }
  return out;
}

// machines du planning dont la production (arrivée → fin de production) tombe dans l'année
export function machinesOfYear(rows, year, priceOf) {
  const y0 = year + "-01-01", y1 = year + "-12-31";
  return (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && okDate(iso(r.arrivee)) && okDate(iso(r.finProd)) && iso(r.arrivee) <= y1 && iso(r.finProd) >= y0)
    .map(r => { const a = iso(r.arrivee), b = iso(r.finProd), dep = okDate(iso(r.depart)) ? iso(r.depart) : b, cfg = gammeModel(r.gamme);
      return { pj: r.pj, client: r.client || r.nom || "", gamme: r.gamme || "", cfg, a, b, dep, shares: monthShares(a, b, year), caMonth: dep.slice(0, 4) === String(year) ? +dep.slice(5, 7) - 1 : -1,
        h: Number(r.heuresAtelier) || null, price: priceOf ? priceOf(r.pj) : null }; })
    .sort((x, y) => x.a.localeCompare(y.a) || String(x.pj).localeCompare(String(y.pj), "fr", { numeric: true }));
}

// valeurs « Auto » de chaque modèle : moyenne des heures atelier du planning et des prix de Finance des machines de cette gamme
export function autoModels(rows, priceOf) {
  const H = {}, P = {}; CAP_MODELS.forEach(k => { H[k] = []; P[k] = []; });
  (rows || []).forEach(r => { if (!r || !r.pj) return; const id = gammeModel(r.gamme); if (!id) return;
    const h = Number(r.heuresAtelier) || 0; if (h > 0) H[id].push(h); const p = priceOf ? priceOf(r.pj) : null; if (p > 0) P[id].push(p); });
  const o = {}; CAP_MODELS.forEach(k => { const h = avg(H[k]), p = avg(P[k]); o[k] = { h: h ? Math.round(h) : CAP_FALLBACK[k].h, hn: H[k].length, p: p ? Math.round(p) : CAP_FALLBACK[k].p, pn: P[k].length }; });
  return o;
}

// réglages enregistrés + valeurs auto → modèles et paramètres en vigueur
export function effective(saved, auto, autoR) {
  const S = saved || {}, R = { ...CAP_R0, ...(S.R || {}) };
  if (R.startS !== "fix" && autoR && autoR.start) R.start = autoR.start;
  if (R.wyS !== "fix" && autoR && autoR.wy) R.wy = autoR.wy;
  const mod = CAP_MODELS.map(id => { const m = (S.mod || {})[id] || {}, a = auto[id] || CAP_FALLBACK[id];
    return { id, n: capLabel(id), hs: m.hs === "fix" ? "fix" : "auto", ps: m.ps === "fix" ? "fix" : "auto", h: m.hs === "fix" && m.h > 0 ? +m.h : a.h, p: m.ps === "fix" && m.p > 0 ? +m.p : a.p,
      ha: a.h, pa: a.p, hn: a.hn || 0, pn: a.pn || 0, s: m.s > 0 ? +m.s : CAP_FALLBACK[id].s }; });
  const pipe = {}; CAP_MODELS.forEach(id => { pipe[id] = Math.max(0, Math.round(+((S.pipe || {})[id]) || 0)); });
  return { R, mod, pipe, off: S.off || {} };
}

// calcul de l'année (logique de l'artefact) ; o = levier : dH personnes de plus à partir du mois `from` (1-12), tm = facteur de temps
export function capCalc(E, machines, o = {}) {
  const { R, mod, pipe, off } = E, dH = o.dH || 0, from = o.from || 1, tm = o.tm || 1, idx = Object.fromEntries(mod.map((m, k) => [m.id, k]));
  const f = i => 1 + (R.gain / 100) * (i / 11);
  const heads = [], capM = [];
  for (let i = 0; i < 12; i++) { const h = R.start + (R.hireN && R.hireM && R.hireM <= i + 1 ? R.hireN : 0) + (i + 1 >= from ? dH : 0); heads.push(h); capM.push((h * R.hw * R.wy) / 12 + (R.extra * R.wy) / 12); }
  const on = (machines || []).filter(x => x.cfg && !off[x.pj]), sched = mod.map(m => on.filter(x => x.cfg === m.id).length), uns = mod.map(m => pipe[m.id] || 0);
  const tot = sched.map((x, k) => x + uns[k]), q = tot.reduce((a, x) => a + x, 0);
  const loadS = Array(12).fill(0), loadU = Array(12).fill(0), caS = Array(12).fill(0), byMod = mod.map(() => Array(12).fill(0));
  on.forEach(x => { const k = idx[x.cfg], h = mod[k].h * tm; x.shares.forEach((s, i) => { if (s) { const v = h * f(i) * s; loadS[i] += v; byMod[k][i] += v; } });
    if (x.caMonth >= 0) caS[x.caMonth] += x.price > 0 ? x.price : mod[k].p; });
  mod.forEach((m, k) => { for (let i = 0; i < 12; i++) { const v = (uns[k] * m.h * tm * f(i)) / 12; loadU[i] += v; byMod[k][i] += v; } });
  const hm = i => (q ? mod.reduce((s, m, k) => s + tot[k] * m.h, 0) / q : mod[mod.length - 1].h) * f(i) * tm;
  const avgP = q ? mod.reduce((s, m, k) => s + tot[k] * m.p, 0) / q : mod[mod.length - 1].p;
  const mach = capM.map((c, i) => c / hm(i)), machYear = mach.reduce((a, x) => a + x, 0);
  const sum = L => L.reduce((a, x) => a + x, 0), cap = sum(capM), lS = sum(loadS), lU = sum(loadU);
  const caSig = sum(caS), caPipe = mod.reduce((a, m, k) => a + uns[k] * m.p, 0);
  // place libre jusqu'à la cible : remplie avec les plus grosses machines d'abord, puis comblée avec des plus petites (artefact)
  const ref = (cap * R.tgt) / 100 - lS - lU, fill = capFill(mod, ref, h => h * tm * f(6)), add = fill.reduce((a, x) => a + x, 0), caLibre = mod.reduce((a, m, k) => a + fill[k] * m.p, 0);
  return { f, heads, capM, sched, uns, tot, loadS, loadU, caS, byMod, hm, avgP, mach, machYear, cap, lS, lU, caSig, caPipe, ref, add, caLibre, fill,
    caPipeSig: caSig + caPipe, caPot: caSig + caPipe + caLibre,
    pct: cap ? ((lS + lU) / cap) * 100 : 0, nS: sum(sched), nU: sum(uns), nCa: on.filter(x => x.caMonth >= 0).length };
}

export const CAP_LEVERS = [["1 personne de plus dès janvier", { dH: 1, from: 1 }], ["1 personne de plus en juillet", { dH: 1, from: 7 }], ["Temps par machine −5 %", { tm: 0.95 }], ["Temps par machine −10 %", { tm: 0.9 }]];
// ce que rapporte un levier : machines en plus sur l'année (au mix actuel) et leur CA
export const leverGain = (E, machines, base, o) => { const c = capCalc(E, machines, o), dm = c.machYear - base.machYear; return { dm, ca: dm * base.avgP }; };

// place libre (heures) remplie modèle par modèle, du plus long au plus court : nombre de machines par modèle (ordre de mod)
export function capFill(mod, free, hOf = h => h) {
  const n = mod.map(() => 0); let left = free;
  mod.map((m, k) => k).filter(k => mod[k].h > 0).sort((a, b) => mod[b].h - mod[a].h).forEach(k => { const h = hOf(mod[k].h), c = left > 0 ? Math.floor(left / h + 1e-9) : 0; n[k] = Math.max(0, c); left -= n[k] * h; });
  return n;
}
// machines d'un seul modèle dans la place libre
export const oneModel = (m, free, hOf = h => h) => (free > 0 && m.h > 0 ? Math.floor(free / hOf(m.h) + 1e-9) : 0);
// plus gros modèle (référence pour le coût d'un arrêt)
export const bigModel = mod => mod.reduce((b, m) => (m.h > b.h ? m : b), mod[0]);

// coût d'un jour d'arrêt : surface × CA d'un atelier plein en gros modèle par m² et par jour ouvré ; BFR = prix × part du coût
export function stopCosts(E, C) {
  const big = bigModel(E.mod), perDay = big.h > 0 && E.R.surf > 0 && E.R.wy > 0 ? ((C.cap / big.h) * big.p * 1000) / E.R.surf / (E.R.wy * 5) : 0;
  return E.mod.map(m => ({ id: m.id, n: m.n, s: m.s, bfr: m.p * E.R.share * 10, day: m.s * perDay }));
}
