// v579 — Production ORC, lot 4a : calculs du tableau de bord et de la correction des temps (logique pure, testée). Fichier du kit.
// Repris de l'app d'origine : renderDashboard (index.html l. 4600-4773), Gantt 4791, requêtes 4907, temps 4969-5162, carte machine 5164,
// export 5227, temps standard / retards / machines en cours 5970-6040, correction des temps 6381-6488, NVA 6742, manquants 7127-7160,
// arrêts 7465, coûts 7659-7724, Industrie 4.0 8444.
// Écarts voulus (signalés à Gabriel) : le graphique « NC par type » de l'origine comptait des clés qui n'existent pas (retouche / piece /
// mesure) et restait toujours vide : il compte ici les NC déclarées (requêtes « nc ») par type ; les dates prévues d'une machine se lisent
// d'abord dans orc_dashboard (saisies au tableau de bord), sinon dans le montage (saisies au démarrage), partout de la même façon.
import { stepsOf, modelIdOf, modelNameOf, calcProgress, rwSec } from "./model";
import { sessionRequests, stockStatus, workDaysBetween, isWorkday, ferieName, arretList, manqCalc, andonColorFor, minsSince } from "./terrainModel";
import { flowOf } from "./stockModel";

export const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const DAY = 864e5;
const nowIso = () => new Date().toISOString();
export const pjOf = s => (s.projet && s.projet !== "–" ? s.projet : "") || (s.serie && s.serie !== "–" ? s.serie : "") || "Sans PJ";
const items = s => (s.steps || []).flatMap(st => st.items || []);

// ── Correction des temps (orc_timeCorrections, un document par montage : items = écarts, abs = temps imposés, rw = reprises, log)
export function rawItemSeconds(it) { let s = 0; if (it && it.actionTimers) Object.values(it.actionTimers).forEach(t => { s += (t && t.seconds) || 0; }); return s; }
export const hmIn = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h + "h" + String(m).padStart(2, "0"); };
// « 1h30 », « 1:30 », « 1 h 5 », « 45 » (minutes), « 0,5 » (minutes) → secondes ; NaN si illisible
export function parseHM(v) { v = String(v == null ? "" : v).trim().replace(",", "."); if (!v) return 0; const m = v.match(/^(\d+)\s*[h:]\s*(\d{1,2})?$/i); if (m) return (+m[1]) * 3600 + (+(m[2] || 0)) * 60; const n = parseFloat(v); return isNaN(n) || !/^\d*\.?\d+$/.test(v) ? NaN : n * 60; }
export const absKey = (corr, sid, k) => { const c = (corr || {})[String(sid)]; return c && c.abs && c.abs[k] != null ? c.abs[k] : null; };
export const corrKey = (corr, sid, k) => { const c = (corr || {})[String(sid)]; return c && c.items ? (c.items[k] || 0) : 0; };
export const rwOverride = (corr, sid, key) => { const c = (corr || {})[String(sid)]; return c && c.rw && c.rw[key] != null ? c.rw[key] : null; };
// correction totale d'une sous-étape (chrono de la sous-étape + ses lignes), en secondes
export function timeCorr(corr, s, si, itemId) {
  const c = (corr || {})[String(s.id)]; if (!c) return 0; const k = si + "_" + itemId, ab = c.abs && c.abs[k] != null ? c.abs[k] : null; let sec = 0;
  if (c.items) Object.entries(c.items).forEach(([kk, v]) => { if ((kk === k && ab == null) || kk.startsWith(k + "_a")) sec += v || 0; });
  if (ab != null) { const it = ((((s.steps || [])[si] || {}).items) || []).find(i => i.id === itemId); const raw = (it && it.actionTimers && it.actionTimers.item && it.actionTimers.item.seconds) || 0; sec += ab - raw; }
  return sec;
}
export const itemSeconds = (corr, s, si, it) => Math.max(0, rawItemSeconds(it) + timeCorr(corr, s, si, it.id));
// lignes de la fenêtre de correction : étape → sous-étape (chrono + lignes d'action) → reprises
export function corrGroups(s, steps, corr, rwLabel, now = Date.now()) {
  const E = [], groups = [];
  (s.steps || []).forEach((st, si) => { const sd = steps[si] || { items: [] }; const g = { si, name: sd.name || st.id, subs: [] };
    (st.items || []).forEach((it, ii) => { const def = (sd.items || [])[ii] || { label: it.id, actions: [] }, tm = it.actionTimers || {}, ti = tm.item || {};
      const running = !!(ti.started && !ti.stopped), live = running && !ti.paused ? (now - new Date(ti.runningSince || ti.started)) / 1000 : 0;
      const sub = { si, itemId: it.id, label: def.label, running, live: Math.round((ti.seconds || 0) + live), lines: [] };
      const head = { e: E.length, key: si + "_" + it.id, si, itemId: it.id, ai: null, label: "Chrono de la sous-étape", raw: ti.seconds || 0, running, live: sub.live };
      head.abs = absKey(corr, s.id, head.key); head.c = head.abs != null ? head.abs - head.raw : corrKey(corr, s.id, head.key); E.push(head); sub.head = head; sub.abs = head.abs;
      (def.actions || []).forEach((a, ai) => { const r = { e: E.length, key: si + "_" + it.id + "_a" + ai, si, itemId: it.id, ai, label: a.txt || ("Ligne " + (ai + 1)), info: [a.torque, a.info].filter(Boolean).join(" · "), raw: (tm[ai] && tm[ai].seconds) || 0 }; r.c = corrKey(corr, s.id, r.key); E.push(r); sub.lines.push(r); });
      sub.total = [head, ...sub.lines].reduce((x, r) => x + r.raw + r.c, 0); sub.nc = [head, ...sub.lines].filter(r => r.c).length; g.subs.push(sub); });
    g.total = g.subs.reduce((x, u) => x + Math.max(0, u.total), 0); g.nc = g.subs.reduce((x, u) => x + u.nc, 0);
    g.rws = (st.reworks || []).map(r => { const key = "rw_" + si + "_" + r.id, ov = rwOverride(corr, s.id, key); return { rid: r.id, key, si, type: r.type, label: rwLabel ? rwLabel(r.type) : r.type, item: r.itemLabel || "", by: r.by || "", at: r.startedAt, comment: r.comment || "", raw: rwSec(r), ov, open: !r.endedAt }; });
    g.rwTot = g.rws.reduce((x, r) => x + (r.ov != null ? r.ov : r.raw), 0); groups.push(g); });
  return { E, groups, total: groups.reduce((a, g) => a + g.total, 0) };
}
const blankCorr = cur => { const c = JSON.parse(JSON.stringify(cur || { items: {}, log: [] })); if (!c.items) c.items = {}; return c; };
const logged = (c, entry) => { c.log = [{ at: nowIso(), ...entry }, ...(c.log || [])].slice(0, 100); return c; };
// temps retenu sur une ligne : chrono imposé (abs) pour une sous-étape dont le chrono tourne encore ou est déjà imposé, sinon écart
export function setRowPatch(cur, r, target, by) { const c = blankCorr(cur), t = Math.round(target);
  if (r.ai == null && (r.running || r.abs != null)) { c.abs = c.abs || {}; c.abs[r.key] = t; delete c.items[r.key]; return logged(c, { by, key: r.key, abs: t }); }
  const d = Math.round(target - r.raw); if (d) c.items[r.key] = d; else delete c.items[r.key]; return logged(c, { by, key: r.key, set: target, delta: d - (r.c || 0) }); }
export function setRwPatch(cur, key, target, by) { const c = blankCorr(cur); c.rw = { ...(c.rw || {}), [key]: Math.round(target) }; return logged(c, { by, key, set: Math.round(target), rework: true }); }
export function undoRwPatch(cur, key, by) { const c = blankCorr(cur); if (c.rw) delete c.rw[key]; return logged(c, { by, key, undo: true, rework: true }); }
export function undoKeyPatch(cur, key, by) { const c = blankCorr(cur); delete c.items[key]; if (c.abs) delete c.abs[key]; return logged(c, { by, key, delta: 0, undo: true }); }
// correction rapide : retirer (au plus le temps de la sous-étape) ou ajouter une durée aux sous-étapes cochées [{ key, tot }]
export function quickPatch(cur, sel, d, add, by) { const c = blankCorr(cur);
  sel.forEach(x => { const delta = add ? d : -Math.min(d, Math.max(0, x.tot));
    if (c.abs && c.abs[x.key] != null) c.abs[x.key] = Math.max(0, c.abs[x.key] + delta); else { c.items[x.key] = (c.items[x.key] || 0) + delta; if (!c.items[x.key]) delete c.items[x.key]; }
    logged(c, { by, key: x.key, delta }); });
  return c; }
export const QUICK_DEFAULT = 39 * 3600 + 15 * 60; // 39h15 : chrono resté en marche tout un week-end (valeur proposée par l'origine)
export const isCorrected = (corr, sid) => { const c = (corr || {})[String(sid)]; return !!(c && (Object.keys(c.items || {}).length || Object.keys(c.abs || {}).length || Object.keys(c.rw || {}).length)); };

// ── Dates prévues et période
export function planOf(s, dash) { const d = (dash || {})[String(s.id)] || {}; return { start: d.plannedStart || s.plannedStart || "", end: d.plannedEnd || s.plannedEnd || "", comment: d.comment || "" }; }
const endOfDay = d => new Date(d + "T23:59:59");
export function byYearMonth(sessions) { const by = {}; sessions.forEach(s => { const d = s.started ? new Date(s.started) : new Date(), y = String(d.getFullYear()), m = String(d.getMonth()); ((by[y] = by[y] || {})[m] = by[y][m] || []).push(s); }); return by; }
export function pickPeriod(by, year, month) { const years = Object.keys(by).sort((a, b) => b - a); const y = year && by[year] ? year : years[0]; if (!y) return { years: [], months: [], y: null, m: null };
  const months = Object.keys(by[y]).sort((a, b) => a - b); const m = month != null && by[y][month] ? month : months[months.length - 1]; return { years, months, y, m }; }

// ── Indicateurs du mois
export function monthKpis(list, ctx) {
  const { dash, manq } = ctx; let fpTotal = 0, fpPass = 0, ncReq = 0, ncLegacy = 0, veTotal = 0, veConform = 0, nomenReq = 0, ncGamme = 0, ncAssemb = 0; const ncByType = {};
  list.forEach(s => { const R = sessionRequests(s), ncSet = new Set(R.filter(r => r.kind === "nc" && r.itemId).map(r => r.si + "_" + r.itemId));
    R.filter(r => r.kind === "nc").forEach(r => { ncReq++; ncByType[r.type || "autre"] = (ncByType[r.type || "autre"] || 0) + 1; if (r.type === "gamme") ncGamme++; if (r.type === "assemblage") ncAssemb++; });
    const nom = R.filter(r => r.kind === "stock" && r.cause === "nomenclature"); nomenReq += nom.length; const nomSet = new Set(nom.map(r => r.si + "_" + (r.itemId || "*")));
    (s.steps || []).forEach((st, si) => (st.items || []).forEach(it => { const bad = it.ncReason && it.ncReason !== "ok";
      if (it.veDone) { fpTotal++; if (it.firstPassResult === "pass" && !ncSet.has(si + "_" + it.id)) fpPass++; }
      if (bad) { ncLegacy++; if (it.ncReason === "erreur_gamme") ncGamme++; else if (it.ncReason === "defaut_assemblage") ncAssemb++; }
      const flagged = nomSet.has(si + "_" + it.id) || nomSet.has(si + "_*"); if (it.veDone || flagged) { veTotal++; if (!bad && !flagged) veConform++; } })); });
  const pct = (a, b) => b ? Math.round(a / b * 100) : null, P = s => planOf(s, dash);
  const withPlan = list.filter(s => P(s).start && P(s).end), withEnd = list.filter(s => P(s).end);
  const startedOnTime = withPlan.filter(s => s.started && new Date(s.started) <= endOfDay(P(s).start)).length;
  const doneOnTime = s => s.completed && new Date(s.completed) <= endOfDay(P(s).end);
  const onTime = withEnd.filter(doneOnTime).length;
  const hasRupture = s => sessionRequests(s).some(r => r.kind === "stock" && r.cause === "rupture") || (manq || []).some(m => String(m.sessionId) === String(s.id));
  const withStock = list.filter(s => s.stockOk !== undefined || hasRupture(s)), stockOk = withStock.filter(s => s.stockOk !== false && !hasRupture(s)).length;
  const avgQ = list.length ? Math.round(list.reduce((a, s) => { const p = calcProgress(s); return a + (p.total ? p.done / p.total * 100 : 0); }, 0) / list.length) : 0;
  return { total: list.length, done: list.filter(s => s.completed).length, inProg: list.filter(s => s.started && !s.completed).length,
    fpRate: pct(fpPass, fpTotal), fpPass, fpTotal, ncTotal: ncReq + ncLegacy, ncByType, ncGamme, ncAssemb, nomenReq, kpiNomencl: pct(veConform, veTotal), veConform, veTotal,
    kpiPlanif: withPlan.length ? Math.round((startedOnTime + withPlan.filter(doneOnTime).length) / (withPlan.length * 2) * 100) : null, nPlan: withPlan.length,
    kpiRetard: pct(onTime, withEnd.length), onTime, nEnd: withEnd.length, kpiStock: pct(stockOk, withStock.length), stockOk, nStock: withStock.length, avgQ };
}
// couleur d'un pourcentage : bon ≥ g, à surveiller ≥ w, sinon mauvais (null = pas de donnée)
export const level = (v, g, w) => v == null ? "none" : v >= g ? "ok" : v >= w ? "warn" : "bad";
export const levelLow = (v, g, w) => v == null ? "none" : v <= g ? "ok" : v <= w ? "warn" : "bad"; // plus bas = mieux (NVA)

// ── Temps standard (médiane des chronos terminés, au moins 2 relevés) et retards (> 130 % du standard)
export function stdTimes(sessions, corr) { const acc = {};
  sessions.forEach(s => (s.steps || []).forEach((st, si) => (st.items || []).forEach(it => { const t = it.actionTimers && it.actionTimers.item; if (!t || !t.stopped || !t.seconds) return;
    const sec = t.seconds + timeCorr(corr, s, si, it.id); if (sec <= 0) return; const k = (s.modelId || "eno180ltv3") + "|" + st.id + "|" + it.id; (acc[k] = acc[k] || []).push(sec); })));
  const out = {}; Object.entries(acc).forEach(([k, v]) => { if (v.length < 2) return; v.sort((a, b) => a - b); out[k] = v[Math.floor(v.length / 2)]; }); return out; }
export function lateInfo(s, std, steps, now = Date.now()) {
  for (const st of (s.steps || [])) for (const it of (st.items || [])) { const t = it.actionTimers && it.actionTimers.item; if (!t || !t.started || t.stopped) continue;
    let el = t.seconds || 0; if (!t.paused && (t.runningSince || t.started)) el += (now - new Date(t.runningSince || t.started)) / 1000;
    const r = std[(s.modelId || "eno180ltv3") + "|" + st.id + "|" + it.id];
    if (r && el > r * 1.3) { const def = ((steps.find(x => x.id === st.id) || { items: [] }).items || []).find(x => x.id === it.id); return { late: true, item: def ? def.label : it.id, el: Math.round(el / 60), ref: Math.round(r / 60) }; } }
  return { late: false }; }
// machines en cours : étape réellement atteinte, zone (z1 méca étapes 1-5, z2 élec, z3 banc, z4 conditionnement), sous-étapes laissées avant, retard
export const ZONE_LBL = { z1: "Montage méca", z2: "Montage élec", z3: "Banc d'essai", z4: "Conditionnement" };
export function machinesLive(ctx, now = Date.now()) { const { ref, sessions, corr, andon, flow } = ctx, std = stdTimes(sessions, corr), out = [];
  sessions.forEach(s => { const steps = stepsOf(ref, modelIdOf(ref, s)), p = calcProgress(s).pct; let zone, step = null, stepName, behind = 0, level = null; // v584 : level = niveau de construction de la machine dans l'atelier 3D (3 à 12)
    const isPost = x => /^(cond|livr)$/.test((x || {}).id || ""), newFlow = (s.steps || []).some(x => isPost(x));
    if (p < 100) { const act = it => it.opDone || (it.actionTimers && it.actionTimers.item && it.actionTimers.item.started);
      const first = (s.steps || []).findIndex(st => (st.items || []).some(it => !it.opDone)); let reach = -1; (s.steps || []).forEach((st, i) => { if ((st.items || []).some(act)) reach = i; });
      let si = first < 0 ? steps.length - 1 : first; if (reach > si) { const rs = s.steps[reach]; si = (rs.items || []).every(it => it.opDone) ? Math.min(reach + 1, steps.length - 1) : reach; }
      (s.steps || []).forEach((st, i) => { if (i < si) behind += (st.items || []).filter(it => !it.opDone).length; });
      const sd = steps[si] || {};
      if (isPost(sd)) { const ss = s.steps[si] || { items: [] }, started = sd.id === "livr" || (ss.items || []).some(act); step = si + 1; zone = started ? "z4" : "z3"; level = started ? 12 : 11; stepName = started ? sd.name : "Banc d'essai"; }
      else { step = si + 1; stepName = sd.name || ""; zone = step <= 5 ? "z1" : "z2"; const montN = steps.filter(x => !isPost(x)).length || steps.length;
        level = zone === "z1" ? Math.max(3, step) : Math.min(10, 6 + Math.round((step - 6) * 4 / Math.max(1, montN - 6))); } }
    else if (newFlow) return;
    else { const f = flowOf(s, flow); if (f === "shipped") return; zone = f === "cond" ? "z4" : "z3"; level = f === "cond" ? 12 : 11; stepName = f === "cond" ? "Conditionnement" : "Banc d'essai"; }
    const li = p < 100 ? lateInfo(s, std, steps, now) : { late: false };
    out.push({ id: s.id, s, behind, level, nph: (s.steps || []).reduce((a, st) => a + (st.items || []).reduce((b, it) => b + ((it.photos || []).length), 0) + (st.requests || []).reduce((b, r) => b + ((r.photos || []).length), 0), 0), sn: pjOf(s), model: modelNameOf(ref, s), zone, step, stepName, pct: p, op: s.op || "", andon: andonColorFor(s, andon), late: li.late, lateTxt: li.late ? li.item + " : " + li.el + " min (standard " + li.ref + " min)" : "", started: s.started }); });
  return out.sort((a, b) => String(a.started).localeCompare(String(b.started))); }

// ── « À traiter maintenant » (toutes périodes) : niveau r (rouge) / o (orange), texte, détail, action { k, id, si }
export function todoList(ctx, now = Date.now()) {
  const { ref, sessions, corr, andon, stock, manq, dash, canFix, ncTypes, rwLabel } = ctx, todo = [], tk = new Date(now); tk.setHours(0, 0, 0, 0);
  const byId = Object.fromEntries(sessions.map(s => [String(s.id), s])), name = s => s.serie && s.serie !== "–" ? s.serie : pjOf(s);
  (andon || []).filter(a => !a.resolvedAt).sort((a, b) => (a.color === "red" ? 0 : 1) - (b.color === "red" ? 0 : 1)).forEach(a => todo.push({ lvl: a.color === "red" ? "r" : "o", kind: "andon",
    txt: "Andon " + (a.color === "red" ? "rouge" : "orange") + " · " + (a.sn || "") + " · " + (a.stepName || "") + " — " + (a.reason || ""), meta: minsSince(a.createdAt) + " min" + (a.ackAt ? " · pris en charge" : ""), act: { k: "open", id: a.sessionId, si: a.si || 0 } }));
  sessions.forEach(s => sessionRequests(s).filter(r => r.kind === "nc" && r.status !== "closed").forEach(r => todo.push({ lvl: "o", kind: "nc", txt: "NC ouverte · " + name(s) + " — " + ((ncTypes || {})[r.type] || r.type) + (r.desc ? " : " + String(r.desc).slice(0, 60) : ""), meta: r.date ? new Date(r.date).toLocaleDateString("fr-FR") : "", act: { k: "open", id: s.id, si: r.si } })));
  sessions.forEach(s => (s.steps || []).forEach((st, si) => (st.reworks || []).filter(r => !r.endedAt && rwOverride(corr, s.id, "rw_" + si + "_" + r.id) == null).forEach(r => todo.push({ lvl: "o", kind: "rw", txt: "Reprise en cours · " + name(s) + " — " + (rwLabel ? rwLabel(r.type) : r.type), meta: Math.round(rwSec(r) / 60) + " min" + (r.by ? " · " + r.by : ""), act: { k: "open", id: s.id, si } }))));
  sessions.forEach(s => { const stp = stepsOf(ref, modelIdOf(ref, s)); (s.steps || []).forEach((st, si) => (st.items || []).forEach((it, ii) => { const t = it.actionTimers && it.actionTimers.item; if (!t || !t.started || t.stopped) return;
    if (absKey(corr, s.id, si + "_" + it.id) != null) return; const live = (t.seconds || 0) + (!t.paused ? (now - new Date(t.runningSince || t.started)) / 1000 : 0);
    if (live < 10 * 3600 && new Date(t.started) >= tk) return; const lab = (((stp[si] || { items: [] }).items || [])[ii] || {}).label || it.id;
    todo.push({ lvl: "o", kind: "chrono", txt: "Chrono resté en marche · " + name(s) + " — " + ((stp[si] || {}).name || "") + " › " + lab, meta: "en cours depuis " + hmLong(live), act: canFix ? { k: "corr", id: s.id, si, itemId: it.id } : { k: "open", id: s.id, si } }); })); });
  (manq || []).filter(m => !m.receivedAt).forEach(m => { const s = byId[String(m.sessionId)], c = manqCalc(m, s, s ? stepsOf(ref, modelIdOf(ref, s)) : []);
    todo.push({ lvl: c.block > 0 ? "r" : "o", kind: "manq", txt: (m.pj || "") + " — " + m.comp + " manquant depuis " + fmtWdTxt(c.wait) + " ouvrés" + (c.block > 0 ? " · bloque depuis " + fmtWdTxt(c.block) : ""), meta: c.need && c.need.stepName ? c.need.stepName : "", act: { k: "open", id: m.sessionId } }); });
  const alerts = (stock || []).filter(a => ["rupture", "a_commander"].includes(stockStatus(a))), rupt = alerts.filter(a => stockStatus(a) === "rupture");
  if (rupt.length) todo.push({ lvl: "r", kind: "stock", txt: rupt.length + " article" + (rupt.length > 1 ? "s" : "") + " en rupture : " + rupt.slice(0, 3).map(a => a.designation).join(", ") + (rupt.length > 3 ? "…" : ""), meta: "", act: { k: "stock" } });
  const low = alerts.length - rupt.length; if (low > 0) todo.push({ lvl: "o", kind: "stock", txt: low + " article" + (low > 1 ? "s" : "") + " sous le seuil, à commander", meta: "", act: { k: "stock" } });
  const live = machinesLive(ctx, now);
  live.filter(m => m.behind).forEach(m => todo.push({ lvl: "o", kind: "behind", txt: m.sn + " — " + m.behind + " sous-étape" + (m.behind > 1 ? "s" : "") + " non validée" + (m.behind > 1 ? "s" : "") + " dans les étapes précédentes", meta: "la machine est placée à l'étape " + m.step + ", où l'équipe travaille", act: { k: "open", id: m.id } }));
  live.filter(m => m.late).forEach(m => todo.push({ lvl: "o", kind: "late", txt: "Retard · " + m.sn + " — " + m.lateTxt, meta: "", act: { k: "open", id: m.id } }));
  sessions.filter(s => { const e = planOf(s, dash).end; return s.started && !s.completed && e && new Date(now) > endOfDay(e); }).forEach(s => todo.push({ lvl: "r", kind: "due", txt: "Date de fin dépassée · " + name(s) + " (prévue le " + new Date(planOf(s, dash).end).toLocaleDateString("fr-FR") + ")", meta: "", act: { k: "open", id: s.id } }));
  return { todo, alerts, rupt, live };
}
export const hmLong = sec => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? h + " h " + String(m).padStart(2, "0") : m + " min"; };
const fmtWdTxt = n => { const r = Math.round(n * 2) / 2; return (r % 1 ? r.toFixed(1).replace(".", ",") : r) + " j"; };

// ── NVA (reprises / temps chronométré), arrêts, manquants
export function nvaStats(list, ctx) { const { ref, corr } = ctx; let nva = 0, va = 0, n = 0; const byType = {}, byStep = {};
  list.forEach(s => { const steps = stepsOf(ref, modelIdOf(ref, s)); (s.steps || []).forEach((st, si) => { (st.items || []).forEach(it => { va += itemSeconds(corr, s, si, it); });
    (st.reworks || []).forEach(r => { const ov = rwOverride(corr, s.id, "rw_" + si + "_" + r.id); if (ov === 0) return; const sec = ov != null ? ov : rwSec(r); nva += sec; n++;
      const b = byType[r.type] = byType[r.type] || { n: 0, s: 0 }; b.n++; b.s += sec; const sn = (steps[si] || {}).name || st.id; byStep[sn] = (byStep[sn] || 0) + sec; }); }); });
  return { nva, va, n, pct: (nva + va) ? Math.round(nva / (nva + va) * 1000) / 10 : null, byType, byStep }; }
export function arretStats(list, ctx) { const { ref, andon, corr } = ctx, byId = Object.fromEntries(list.map(s => [String(s.id), s]));
  const L = arretList(andon, byId, s => modelNameOf(ref, s), new Set(Object.keys(byId))), tot = L.reduce((a, x) => a + x.h, 0);
  const VA = list.reduce((a, s) => a + (s.steps || []).reduce((b, st, si) => b + (st.items || []).reduce((c, it) => c + rawItemSeconds(it) + timeCorr(corr, s, si, it.id), 0), 0), 0) / 3600;
  const by = f => { const m = {}; L.forEach(x => { const k = f(x) || "—"; m[k] = (m[k] || 0) + x.h; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  return { L, tot, open: L.filter(x => x.open), share: VA + tot ? Math.round(tot / (VA + tot) * 1000) / 10 : null, byMachine: by(x => x.pj + (x.model ? " · " + x.model : "")), byReason: by(x => x.reason) }; }
export function manqImpact(s, ctx, list) { const e = planOf(s, ctx.dash).end; if (!e) return null; const pe = endOfDay(e), end = s.completed ? new Date(s.completed) : new Date(); if (end <= pe) return 0;
  const steps = stepsOf(ctx.ref, modelIdOf(ctx.ref, s)), block = (list || []).filter(m => String(m.sessionId) === String(s.id)).reduce((a, m) => a + manqCalc(m, s, steps).block, 0); return Math.min(workDaysBetween(pe, end), block); }
export function manqStats(ctx) { const { ref, sessions, manq } = ctx, byId = Object.fromEntries(sessions.map(s => [String(s.id), s]));
  const rows = (manq || []).map(m => { const s = byId[String(m.sessionId)]; return { m, s, c: manqCalc(m, s, s ? stepsOf(ref, modelIdOf(ref, s)) : []) }; }).sort((a, b) => (a.c.open ? 0 : 1) - (b.c.open ? 0 : 1) || b.c.block - a.c.block);
  const sess = [...new Set(rows.map(r => r.s).filter(Boolean))], byComp = {}; rows.forEach(r => { byComp[r.m.comp] = (byComp[r.m.comp] || 0) + r.c.block; });
  return { rows, open: rows.filter(r => r.c.open), blockTot: rows.reduce((a, r) => a + r.c.block, 0), impact: sess.reduce((a, s) => a + (manqImpact(s, ctx, manq) || 0), 0), byComp: Object.entries(byComp).sort((a, b) => b[1] - a[1]) }; }

// ── Temps : durée de montage par gamme (jours calendaires), par gamme / technicien / étape, comparaison des techniciens
export function leadByModel(list, ref) { const m = {}; list.forEach(s => { if (!s.started || !s.completed) return; const k = modelNameOf(ref, s); (m[k] = m[k] || []).push((new Date(s.completed) - new Date(s.started)) / DAY); });
  const r1 = v => Math.round(v * 10) / 10; return Object.entries(m).map(([name, v]) => ({ name, avg: r1(v.reduce((a, b) => a + b, 0) / v.length), min: r1(Math.min(...v)), max: r1(Math.max(...v)), count: v.length })); }
export function stepTimesOf(s, ref, corr) { const steps = stepsOf(ref, modelIdOf(ref, s)); return (s.steps || []).map((st, si) => ({ stepLabel: (steps[si] || {}).name || st.id, seconds: Math.max(0, (st.items || []).reduce((a, it) => a + rawItemSeconds(it) + timeCorr(corr, s, si, it.id), 0)) })); }
export function timeTables(list, ref, corr) { const byModel = {}, byOp = {};
  list.filter(s => items(s).some(it => it.actionTimers && Object.keys(it.actionTimers).length)).forEach(s => { const mn = modelNameOf(ref, s), op = s.op || "—";
    stepTimesOf(s, ref, corr).forEach(({ stepLabel, seconds }) => { if (!seconds) return; [[byModel, mn], [byOp, op]].forEach(([o, k]) => { const x = ((o[k] = o[k] || {})[stepLabel] = o[k][stepLabel] || { seconds: 0, count: 0 }); x.seconds += seconds; x.count++; }); }); });
  return { byModel, byOp, steps: [...new Set(Object.values(byOp).flatMap(o => Object.keys(o)))] }; }
export function opComparison(list) { const ops = {};
  list.forEach(s => { const o = ops[s.op || "—"] = ops[s.op || "—"] || { sessions: 0, op: 0, ve: 0, tot: 0, nc: 0, fpPass: 0, fpTot: 0 }; o.sessions++;
    items(s).forEach(it => { o.tot++; if (it.opDone) o.op++; if (it.veDone) o.ve++; if (it.ncReason && it.ncReason !== "ok") o.nc++; if (it.firstPassResult) { o.fpTot++; if (it.firstPassResult === "pass") o.fpPass++; } }); });
  return Object.entries(ops).map(([name, d]) => ({ name, sessions: d.sessions, opPct: d.tot ? Math.round(d.op / d.tot * 100) : 0, vePct: d.tot ? Math.round(d.ve / d.tot * 100) : 0, fpPct: d.fpTot ? Math.round(d.fpPass / d.fpTot * 100) : null, nc: d.nc })); }

// ── Andon et flux (Industrie 4.0 de l'origine) : appels, réaction, résolution, lead time, Pareto, temps standard
export function i40Stats(list, ctx) { const ms = new Set(list.map(s => String(s.id))), A = (ctx.andon || []).filter(a => ms.has(String(a.sessionId)));
  const avg = (arr, f) => arr.length ? Math.round(arr.reduce((t, a) => t + f(a), 0) / arr.length / 60000) : null;
  const pareto = {}; A.forEach(a => { const k = String(a.reason || "").split(" : ")[0]; pareto[k] = (pareto[k] || 0) + 1; });
  const done = list.filter(s => s.completed && s.started), std = stdTimes(ctx.sessions, ctx.corr);
  const stdRows = Object.entries(std).map(([k, v]) => { const [mid, sid, iid] = k.split("|"), steps = stepsOf(ctx.ref, mid), st = steps.find(x => x.id === sid) || { name: sid, items: [] }, it = (st.items || []).find(x => x.id === iid) || { label: iid };
    return { m: ((ctx.ref.MODELS || {})[mid] || {}).name || mid, s: st.name, i: it.label, v }; }).sort((a, b) => b.v - a.v).slice(0, 12);
  return { n: A.length, red: A.filter(a => a.color === "red").length, orange: A.filter(a => a.color === "orange").length,
    react: avg(A.filter(a => a.ackAt), a => new Date(a.ackAt) - new Date(a.createdAt)), solve: avg(A.filter(a => a.resolvedAt), a => new Date(a.resolvedAt) - new Date(a.createdAt)),
    lead: done.length ? Math.round(done.reduce((t, s) => t + (new Date(s.completed) - new Date(s.started)), 0) / done.length / 36e5) : null,
    pareto: Object.entries(pareto).sort((a, b) => b[1] - a[1]).slice(0, 6), stdRows }; }

// ── Requêtes terrain du mois
export function requestRows(list, ref) { const all = [];
  list.forEach(s => { const steps = stepsOf(ref, modelIdOf(ref, s)); sessionRequests(s).forEach(r => { const sd = steps[r.si] || {}; all.push({ ...r, sid: s.id, machine: (s.serie && s.serie !== "–" ? s.serie : "—") + " · " + modelNameOf(ref, s), stepName: (r.si + 1) + ". " + (sd.name || ""), sub: ((sd.items || []).find(i => i.id === r.itemId) || {}).label || "Étape entière" }); }); });
  return all.sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))); }

// ── Carte d'une machine (onglet Machines)
export function machineCard(s, dash, now = Date.now()) { const p = calcProgress(s), its = items(s), P = planOf(s, dash);
  const nc = its.filter(it => it.ncReason && it.ncReason !== "ok").length + sessionRequests(s).filter(r => r.kind === "nc").length, fp = its.filter(it => it.firstPassResult);
  const st = s.started ? new Date(s.started) : null, en = s.completed ? new Date(s.completed) : null, ps = P.start ? new Date(P.start) : null, pe = P.end ? new Date(P.end) : null;
  const status = s.completed ? "done" : st ? (pe && new Date(now) > endOfDay(P.end) ? "late" : "run") : "wait";
  let delay = null; if (ps && st) delay = Math.round((st - ps) / DAY);
  return { status, nc, fpRate: fp.length ? Math.round(fp.filter(it => it.firstPassResult === "pass").length / fp.length * 100) : null,
    opPct: p.total ? Math.round(p.done / p.total * 100) : 0, vePct: its.length ? Math.round(its.filter(it => it.veDone).length / its.length * 100) : 0,
    realDays: st ? Math.round(((en || new Date(now)) - st) / DAY) : null, plannedDays: ps && pe ? Math.round((pe - ps) / DAY) : null, delay, plan: P,
    realStart: st ? st.toISOString().slice(0, 10) : "", realEnd: en ? en.toISOString().slice(0, 10) : "" }; }
// export mensuel (colonnes de l'origine)
export function exportRows(list, ref, now = Date.now()) {
  return [["Série", "Projet", "Gamme", "Technicien", "Date début", "Date fin", "Durée (j)", "Qualité OP (%)", "Qualité VE (%)", "1er passage (%)", "Non-conformités", "Statut"],
    ...list.map(s => { const its = items(s), tot = its.length, fp = its.filter(it => it.firstPassResult);
      return [s.serie || "", s.projet || "", modelNameOf(ref, s), s.op || "", s.started ? new Date(s.started).toLocaleDateString("fr-FR") : "", s.completed ? new Date(s.completed).toLocaleDateString("fr-FR") : "",
        s.started ? Math.round(((s.completed ? new Date(s.completed) : new Date(now)) - new Date(s.started)) / DAY) : "", tot ? Math.round(its.filter(it => it.opDone).length / tot * 100) : "",
        tot ? Math.round(its.filter(it => it.veDone).length / tot * 100) : "", fp.length ? Math.round(fp.filter(it => it.firstPassResult === "pass").length / fp.length * 100) : "",
        its.filter(it => it.ncReason && it.ncReason !== "ok").length, s.completed ? "Terminé" : s.started ? "En cours" : "Non démarré"]; })]; }

// ── Gantt en jours ouvrés (week-ends et fériés retirés de l'échelle) : positions en % de la largeur
export function ganttModel(list, ctx, now = Date.now()) { const { dash, andon, manq, ref } = ctx; let lo = null, hi = null;
  list.forEach(s => { const P = planOf(s, dash); [s.started, s.completed, P.start, P.end].filter(Boolean).forEach(d => { const t = new Date(d); if (!lo || t < lo) lo = t; if (!hi || t > hi) hi = t; }); });
  if (!lo) return null; lo = new Date(lo); lo.setHours(0, 0, 0, 0); lo.setDate(lo.getDate() - 3); hi = new Date(hi); hi.setHours(0, 0, 0, 0); hi.setDate(hi.getDate() + 4);
  const today = new Date(now); if (today > hi) { hi = new Date(today); hi.setDate(hi.getDate() + 2); }
  const span = Math.max(1, workDaysBetween(lo, hi)), pos = d => Math.min(100, Math.max(0, workDaysBetween(lo, d) / span * 100)), ticks = [], fer = [];
  let lastWeek = -1; for (const c = new Date(lo); c <= hi; c.setDate(c.getDate() + 1)) { const wk = Math.floor((c - new Date(2000, 0, 3)) / 6048e5); if (isWorkday(c) && wk !== lastWeek) { ticks.push({ label: c.getDate() + "/" + (c.getMonth() + 1), pct: pos(c) }); lastWeek = wk; }
    const fn = ferieName(c); if (fn && c.getDay() !== 0 && c.getDay() !== 6) fer.push({ name: fn, date: c.toLocaleDateString("fr-FR"), pct: pos(c) }); }
  const rows = list.map(s => { const P = planOf(s, dash), st = s.started ? new Date(s.started) : null, en = s.completed ? new Date(s.completed) : (st ? today : null), row = { s, pj: pjOf(s), model: modelNameOf(ref, s), late: !!(st && !s.completed && P.end && today > new Date(P.end)) };
    if (P.start && P.end) { const a = new Date(P.start), b = new Date(P.end); b.setDate(b.getDate() + 1); row.plan = { l: pos(a), w: Math.max(0.5, pos(b) - pos(a)), days: workDaysBetween(a, b) }; }
    if (st && en) { const a = new Date(st); a.setHours(0, 0, 0, 0); const b = new Date(en); b.setHours(0, 0, 0, 0); b.setDate(b.getDate() + 1);
      row.real = { l: pos(st), w: Math.max(0.5, pos(en) - pos(st)), days: workDaysBetween(a, b), kind: s.completed ? "done" : row.late ? "late" : "run" };
      row.stops = (andon || []).filter(a => a.color === "red" && String(a.sessionId) === String(s.id)).map(a => { const x = pos(new Date(a.createdAt)), y = pos(a.resolvedAt ? new Date(a.resolvedAt) : today); return { l: x, w: Math.max(0.6, y - x), reason: a.reason || "" }; });
      const steps = stepsOf(ref, modelIdOf(ref, s));
      row.manq = (manq || []).filter(m => String(m.sessionId) === String(s.id)).map(m => ({ m, c: manqCalc(m, s, steps) })).filter(o => o.c.block > 0 && o.c.need && o.c.need.at)
        .map(({ m, c }) => { const x = pos(new Date(c.need.at)), y = pos(m.receivedAt ? new Date(m.receivedAt) : today); return { l: x, w: Math.max(0.6, y - x), comp: m.comp, block: c.block }; }); }
    return row; });
  return { ticks, fer, today: pos(today), rows }; }

// ── Coûts (orc_planConfig/costs : taux horaire chargé, équipe par défaut, équipe par machine, renforts par étape de gamme)
export const COST_DEFAULT = { rate: 30, crew: 2, machineCrew: {}, stepCrew: {} }; // ≈ 33 k€ brut/an × 1,42 de charges ÷ 1 607 h
export const costCfgOf = d => ({ ...COST_DEFAULT, ...(d || {}) });
export const crewMachine = (cfg, s) => { const v = (cfg.machineCrew || {})[String(s.id)]; return v > 0 ? v : (cfg.crew || 2); };
export const crewStep = (cfg, s, stepName) => { const v = ((cfg.stepCrew || {})[s.modelId] || {})[stepName]; return v > 0 ? v : crewMachine(cfg, s); };
export function costOfSession(s, ctx) { const { ref, corr, cost, andon, repl } = ctx, steps = stepsOf(ref, modelIdOf(ref, s)); let va = 0, rw = 0, nrw = 0, vaHH = 0, rwHH = 0; const rwByType = {};
  (s.steps || []).forEach((st, si) => { const c = crewStep(cost, s, (steps[si] || {}).name); let sv = 0; (st.items || []).forEach(it => { sv += itemSeconds(corr, s, si, it); }); va += sv; vaHH += sv * c;
    (st.reworks || []).forEach(r => { const ov = rwOverride(corr, s.id, "rw_" + si + "_" + r.id); if (ov === 0) return; const sec = ov != null ? ov : rwSec(r); rw += sec; rwHH += sec * c; nrw++; rwByType[r.type] = (rwByType[r.type] || 0) + sec * c; }); });
  const stopH = arretList(andon, { [String(s.id)]: s }, () => "", new Set([String(s.id)])).reduce((a, x) => a + x.h, 0), crew = crewMachine(cost, s), R = cost.rate || 0;
  const RP = (repl || []).filter(r => String(r.sessionId) === String(s.id)), rpC = RP.reduce((a, r) => a + (+r.total || 0), 0), hhVa = vaHH / 3600, hhRw = rwHH / 3600, hhSt = stopH * crew;
  return { s, pj: pjOf(s), model: modelNameOf(ref, s), done: calcProgress(s).pct >= 100, crew, vaH: va / 3600, rwH: rw / 3600, stH: stopH, hhVa, hhRw, hhSt, nrw, rwByType, RP, nrp: RP.length, rpC,
    op: hhVa * R, rwC: hhRw * R, stC: hhSt * R, nvaC: (hhRw + hhSt) * R, tot: (hhVa + hhRw + hhSt) * R + rpC }; }
export function costSummary(list, ctx) { const M = list.map(s => costOfSession(s, ctx));
  const T = M.reduce((a, x) => ({ op: a.op + x.op, rw: a.rw + x.rwC, st: a.st + x.stC, nva: a.nva + x.nvaC, rp: a.rp + x.rpC, nrp: a.nrp + x.nrp, nrw: a.nrw + x.nrw, tot: a.tot + x.tot }), { op: 0, rw: 0, st: 0, nva: 0, rp: 0, nrp: 0, nrw: 0, tot: 0 });
  const byG = {}; M.forEach(x => { const g = byG[x.model] = byG[x.model] || { model: x.model, n: 0, nd: 0, op: 0, rw: 0, st: 0, nva: 0, rp: 0, tot: 0, opDone: 0, vaH: 0, hh: 0 };
    g.n++; g.hh += x.hhVa; g.rp += x.rpC; g.op += x.op; g.rw += x.rwC; g.st += x.stC; g.nva += x.nvaC; g.tot += x.tot; g.vaH += x.vaH; if (x.done) { g.nd++; g.opDone += x.op; } });
  const RT = {}; M.forEach(x => Object.entries(x.rwByType).forEach(([k, v]) => { RT[k] = (RT[k] || 0) + v / 3600 * (ctx.cost.rate || 0); }));
  const RPL = M.flatMap(x => x.RP.map(r => ({ ...r, model: x.model }))).sort((a, b) => String(b.at).localeCompare(String(a.at))), byR = {}; RPL.forEach(r => { byR[r.reason] = (byR[r.reason] || 0) + (+r.total || 0); });
  return { M, T, G: Object.values(byG).sort((a, b) => b.tot - a.tot), byMachine: M.slice().sort((a, b) => b.nvaC - a.nvaC), rwType: Object.entries(RT).sort((a, b) => b[1] - a[1]), RPL, byReason: Object.entries(byR).sort((a, b) => b[1] - a[1]) }; }
export const eur = v => v == null || isNaN(v) ? "—" : Math.round(v).toLocaleString("fr-FR") + " €";
export const setMachineCrewPatch = (cfg, sid, v) => { const m = { ...(cfg.machineCrew || {}) }, n = Math.round(+v); if (n > 0) m[String(sid)] = n; else delete m[String(sid)]; return { ...cfg, machineCrew: m }; };
export const setStepCrewPatch = (cfg, g, name, v) => { const all = { ...(cfg.stepCrew || {}) }, m = { ...(all[g] || {}) }, n = Math.round(+v); if (n > 0) m[name] = n; else delete m[name]; all[g] = m; return { ...cfg, stepCrew: all }; };
export const costDoc = cfg => { const { rate, crew, machineCrew, stepCrew } = cfg; return { rate: +rate || 0, crew: +crew || 2, machineCrew: machineCrew || {}, stepCrew: stepCrew || {} }; };
