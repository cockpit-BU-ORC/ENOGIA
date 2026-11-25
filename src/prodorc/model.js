// v575 — Production ORC, lot 1 (Montage) : logique pure reprise ligne à ligne de l'app « Checklist Montage » (index.html d'origine :
// startSession 3684, loadSession 3728, calcProgress 3883, chrono des sous-étapes 4333-4373, toggleAction 4374, actionInfo 4394,
// mesures ohmiques 4407-4436, validateOP / VE 4438-4481, navStep 4483, actionTriggersLube 4502, afterValidate 6683, reprises 6693-6738,
// vérificateur 6930-6957). Les fonctions ne modifient rien : elles renvoient une NOUVELLE session (copie), que la page enregistre.
// Fichier du kit : n'importe rien (logique seule).

export const clone = o => JSON.parse(JSON.stringify(o));
const nowIso = () => new Date().toISOString();
const frDate = d => (d || new Date()).toLocaleDateString("fr-FR");

// ── Gammes et étapes (données de référence orc_config/reference, extraites du code d'origine)
export function modelsOf(ref) { return Object.values((ref && ref.MODELS) || {}); }
// MODELS[id].getSteps a été sérialisé en { fn: "() => STEPS_180LTV3" } : on retrouve la constante nommée
export function stepsOf(ref, modelId) {
  const m = ref && ref.MODELS && (ref.MODELS[modelId] || ref.MODELS.eno180ltv3);
  const fn = m && m.getSteps && m.getSteps.fn; const name = fn && (String(fn).match(/STEPS_[A-Z0-9_]+/) || [])[0];
  return (name && Array.isArray(ref[name])) ? ref[name] : [];
}
export const modelIdOf = (ref, s) => (s && s.modelId && ref && ref.MODELS && ref.MODELS[s.modelId]) ? s.modelId : "eno180ltv3";
export const modelNameOf = (ref, s) => ((ref && ref.MODELS && ref.MODELS[modelIdOf(ref, s)]) || {}).name || (s && s.modelName) || "ENO 180 LTV3";

// ── Une sous-étape vierge (même forme que l'origine)
export const blankItem = it => ({ id: it.id, actions: (it.actions || []).map(() => false), opDone: false, opName: "", opDate: "", opComment: "", veDone: false, veName: "", veDate: "", veComment: "",
  ncReason: "", firstPassResult: null, ncCount: 0, photos: [], actionTimers: {}, ohmValues: {} });

// ── Démarrage d'un montage (startSession) — comps : { turbines: "ok" | "missing", … }
export function newSession({ model, steps, projet, serie, plannedStart, plannedEnd, comps, startComps, user }) {
  const missingAtStart = (startComps || []).filter(([k]) => comps[k] === "missing").map(x => x[2]);
  const id = Date.now();
  const s = { id, modelId: (model && model.id) || "eno180ltv3", ofRef: "OF-" + new Date().getFullYear() + "-" + String(id).slice(-5), plannedStart: plannedStart || null, plannedEnd: plannedEnd || null,
    stockOk: !missingAtStart.length, stockTurbines: comps.turbines === "ok", stockPompes: comps.pompes === "ok", stockVolutes: comps.volutes === "ok", stockArmoire: comps.armoire === "ok", missingAtStart,
    projet: (projet || "").trim() || "–", serie: (serie || "").trim() || "–", op: "", ve: "", date: frDate(), started: nowIso(), completed: null, currentStep: 0,
    steps: (steps || []).map(st => ({ id: st.id, items: (st.items || []).map(blankItem), snData: {}, comment: "", stepOp: "", stepVe: "" })) };
  // composants manquants à l'ouverture de l'OF : un « manque pièce » par composant sur la 1re étape (suivi stock, lot 2)
  if (missingAtStart.length && s.steps[0]) { const rq = s.steps[0].requests = s.steps[0].requests || [];
    missingAtStart.forEach((n, i) => rq.push({ id: "r" + Date.now().toString(36) + i, kind: "stock", cause: "rupture", ref: n, qty: "1", itemId: "", desc: "Manquant à l’ouverture de l’OF", by: "", date: nowIso(), status: "open", user: user || "" })); }
  return s;
}

// ── Réalignement d'un montage sur les étapes actuelles de sa gamme (loadSession : étapes ajoutées / scindées sans perdre l'avancement)
export function alignSession(session, steps) {
  const s = clone(session); s.steps = s.steps || [];
  const wasComplete = !!s.completed || (s.steps.length > 0 && s.steps.every(st => (st.items || []).every(it => it.opDone)));
  (steps || []).forEach((step, si) => {
    if (!s.steps[si] && wasComplete && /^(cond|livr)$/.test(step.id)) {
      const d = s.completed || nowIso(), fd = new Date(d).toLocaleDateString("fr-FR");
      s.steps[si] = { id: step.id, snData: {}, stepOp: "", stepVe: "", items: (step.items || []).map(it => ({ id: it.id, actions: it.actions.map(() => true), opDone: true, opName: "Historique", opDate: fd, opAt: d,
        opComment: "Étape ajoutée après la fin de cette checklist", veDone: true, veName: "Historique", veDate: fd, veComment: "", ncReason: "", firstPassResult: "pass", ncCount: 0, photos: [], actionTimers: {}, ohmValues: {} })) };
      return;
    }
    if (!s.steps[si]) { s.steps[si] = { id: step.id, items: (step.items || []).map(blankItem), snData: {}, comment: "", stepOp: "", stepVe: "" }; return; }
    const ss = s.steps[si]; ss.id = step.id; ss.items = ss.items || [];
    (step.items || []).forEach((item, ii) => { if (!ss.items[ii]) ss.items[ii] = blankItem(item); });
    const old = ss.items;
    if ((step.items || []).some((item, ii) => old[ii] && old[ii].id !== item.id)) ss.items = (step.items || []).map(item => old.find(o => o && o.id === item.id) || blankItem(item));
    (step.items || []).forEach((item, ii) => { const st = ss.items[ii];
      if (st && st.id !== item.id) ss.items[ii] = blankItem(item);
      else if (st && (st.actions || []).length !== item.actions.length) st.actions = item.actions.map((_, ai) => !!(st.actions || [])[ai]); });
    if (ss.items.length > (step.items || []).length) ss.items = ss.items.slice(0, (step.items || []).length);
    ss.snData = ss.snData || {};
  });
  return s;
}

// ── Avancement : sous-étapes validées OP / total (calcProgress) ; un montage est « fini » à 100 %
export function calcProgress(s) { let total = 0, done = 0; (s.steps || []).forEach(st => (st.items || []).forEach(it => { total++; if (it.opDone) done++; })); return { pct: total ? Math.round(done / total * 100) : 0, done, total }; }
export const stepStatus = ss => { const L = (ss && ss.items) || []; if (L.length && L.every(it => it.veDone)) return "complete"; return L.some(it => it.opDone || it.veDone || (it.actions && it.actions.some(Boolean))) ? "started" : "empty"; };

// ── Petit texte de taille / quantité à droite d'une action : « 6 vis M6x30 », « ×2 »…
export function actionInfo(act) {
  if (act.info) return act.info;
  if (act.qty === undefined || act.qty === null || act.qty === "" || act.qty === 1 || act.qty === "1") return "";
  if (typeof act.qty === "number") return "×" + act.qty;
  return String(act.qty).replace(/(\d+)\s*×\s*/g, "$1 vis ");
}
// mesure ohmique affichée pour une action (requireOhm, ou sondes TT de l'instrumentation)
export const showOhmFor = (step, item) => !!item.requireOhm || (String(step.id).startsWith("instrORC") && String(item.label).startsWith("Sondes TT"));

// ── Mesures ohmiques obligatoires (missingOhm / ohmBlocksTarget) ; exempt = dispensé du blocage
export function missingOhm(s, steps, si, exempt) {
  if (exempt) return []; const step = steps[si], ss = s.steps[si], out = [];
  if (!step || !ss) return out;
  (step.items || []).forEach((item, ii) => { if (!item.requireOhm) return; const v = (ss.items[ii] || {}).ohmValues || {};
    item.actions.forEach((act, ai) => { if (!String(v[ai] ?? "").trim()) out.push(act.txt.replace(/^Mesure & montage\s*/, "")); }); });
  return out;
}
// première étape (avant target) dont une mesure manque : { si, miss } ou null
export function ohmBlock(s, steps, target, exempt) {
  for (let si = 0; si < Math.min(target, steps.length); si++) { const miss = missingOhm(s, steps, si, exempt); if (miss.length) return { si, miss }; }
  return null;
}

// ── Chrono d'une sous-étape (masqué à l'écran, compté pour les KPI) : Début étape → dernière action cochée
const bank = (t, now) => { const since = t.runningSince || (t.paused ? null : t.started); if (since) t.seconds = (t.seconds || 0) + Math.max(0, Math.round((new Date(now) - new Date(since)) / 1000)); t.runningSince = null; };
export function startItemTimer(session, si, ii) { const s = clone(session), it = s.steps[si].items[ii]; it.actionTimers = it.actionTimers || {};
  if (it.actionTimers.item && it.actionTimers.item.started) return session;
  const now = nowIso(); it.actionTimers.item = { seconds: 0, started: now, runningSince: now, paused: false, pauses: [], stopped: null }; return s; }
export function pauseItemTimer(session, si, ii) { const s = clone(session), t = (s.steps[si].items[ii].actionTimers || {}).item;
  if (!t || !t.started || t.stopped || t.paused) return session; const now = nowIso(); bank(t, now); t.paused = true; (t.pauses = t.pauses || []).push({ from: now, to: null }); return s; }
export function resumeItemTimer(session, si, ii) { const s = clone(session), t = (s.steps[si].items[ii].actionTimers || {}).item;
  if (!t || !t.paused || t.stopped) return session; const now = nowIso(); t.paused = false; t.runningSince = now; const last = (t.pauses || []).slice(-1)[0]; if (last && !last.to) last.to = now; return s; }
function stopItemTimerIfDone(s, si, ii) { const it = s.steps[si].items[ii], t = it.actionTimers && it.actionTimers.item;
  if (!t || !t.started || t.stopped || !it.actions.every(Boolean)) return; const now = nowIso();
  if (!t.paused) bank(t, now); else { const last = (t.pauses || []).slice(-1)[0]; if (last && !last.to) last.to = now; t.paused = false; } t.stopped = now; }
export const itemTimerState = it => { const t = ((it && it.actionTimers) || {}).item; return !t || !t.started ? "idle" : t.stopped ? "done" : t.paused ? "paused" : "running"; };

// ── Cocher une action (toggleAction) ; lube = l'action suivante demande un rappel de graissage
export function toggleAction(session, steps, si, ii, ai) {
  const s = clone(session), it = s.steps[si].items[ii], checking = !it.actions[ai];
  it.actions[ai] = checking; if (checking) stopItemTimerIfDone(s, si, ii);
  const next = checking ? steps[si].items[ii].actions[ai + 1] : null;
  return { s, lube: !!(next && actionTriggersLube(next, steps[si])) };
}
// rappel de graissage : vis à serrer (texte, info ou quantité) ; brides dans « Boucle chaude » et « Cycle ORC »
export function actionTriggersLube(action, step) {
  if (!action) return false;
  if (/\bvis\b/i.test((action.txt || "") + " " + (action.info || "") + " " + (typeof action.qty === "string" ? action.qty : ""))) return true;
  const n = step && step.name; if (n === "Boucle chaude" || n === "Cycle ORC") return /\bbrides?\b/i.test(action.txt || "");
  return false;
}
export function setItemField(session, si, ii, key, val) { const s = clone(session); s.steps[si].items[ii][key] = val; return s; }
export function setFieldValue(session, si, ii, key, val) { const s = clone(session), it = s.steps[si].items[ii]; it.fieldValues = { ...(it.fieldValues || {}), [key]: val }; return s; }
export function setOhm(session, si, ii, ai, val) { const s = clone(session), it = s.steps[si].items[ii]; it.ohmValues = { ...(it.ohmValues || {}), [ai]: val }; return s; }
export function setStepField(session, si, key, val) { const s = clone(session); s.steps[si][key] = val; return s; }
export function setSn(session, si, key, val) { const s = clone(session); s.steps[si].snData = { ...(s.steps[si].snData || {}), [key]: val }; return s; }
export const snKey = comp => String(comp).replace(/\s+/g, "_");

// ── Validation OP : { error } si une mesure ohmique manque ; incomplete = actions pas toutes cochées (demander confirmation)
export function validateOP(session, steps, si, ii, exempt) {
  const it = session.steps[si].items[ii], def = steps[si].items[ii];
  if (def && def.requireOhm && !exempt) { const v = it.ohmValues || {}; const miss = def.actions.filter((a, ai) => !String(v[ai] ?? "").trim()).map(a => a.txt.replace(/^Mesure & montage\s*/, ""));
    if (miss.length) return { error: "Valeur ohmique manquante pour " + miss.join(", ") }; }
  const s = clone(session), x = s.steps[si].items[ii], d = new Date();
  x.opDone = true; x.opDate = frDate(d); x.opAt = d.toISOString(); if (!x.opName) x.opName = s.op;
  const nextItem = steps[si].items[ii + 1], nextAct = nextItem && nextItem.actions && nextItem.actions[0];
  return { s, incomplete: !it.actions.every(Boolean), lube: !!(nextAct && actionTriggersLube(nextAct, steps[si])), next: nextAfter(s, steps, si, ii) };
}
// sous-étape suivante non validée OP (afterValidate) ; -1 = étape terminée côté technicien
export function nextAfter(s, steps, si, ii) { const items = s.steps[si].items; for (let k = 1; k <= items.length; k++) { const j = (ii + k) % items.length; if (!items[j].opDone) return j; } return -1; }
export function validateVE(session, si, ii) {
  const s = clone(session), it = s.steps[si].items[ii]; if (!it.opDone) return session;
  if (!it.firstPassResult) it.firstPassResult = (!it.ncReason || it.ncReason === "ok") ? "pass" : "fail";
  it.veDone = true; it.veDate = frDate(); if (!it.veName) it.veName = s.ve || "–"; return s;
}
export function unvalidateOP(session, si, ii) { const s = clone(session), it = s.steps[si].items[ii]; it.opDone = false; it.opDate = ""; return s; }
export function unvalidateVE(session, si, ii) { const s = clone(session), it = s.steps[si].items[ii]; it.veDone = false; it.veDate = ""; return s; }

// ── Vérificateur : tout vérifier d'un coup (veState / veValidateAll)
export function veState(s, steps, si) {
  const st = s.steps[si], defs = steps[si].items, ready = [], notOp = [], nc = [], done = [];
  (st.items || []).forEach((it, ii) => { const lab = (defs[ii] || {}).label || it.id;
    if (it.veDone) done.push(lab); else if (!it.opDone) notOp.push(lab); else if (it.ncReason && it.ncReason !== "ok") nc.push(lab); else ready.push(ii); });
  return { ready, notOp, nc, done, total: (st.items || []).length };
}
export function veValidateAll(session, steps, si, name) {
  const s = clone(session), sst = s.steps[si], v = veState(s, steps, si); if (!v.ready.length || !name) return session;
  if (!(sst.stepVe || "").trim()) sst.stepVe = name; const d = new Date();
  v.ready.forEach(ii => { const it = sst.items[ii]; if (!it.firstPassResult) it.firstPassResult = "pass"; if (!it.ncReason) it.ncReason = "ok";
    it.veDone = true; it.veDate = frDate(d); it.veAt = d.toISOString(); if (!it.veName) it.veName = name; });
  return s;
}

// ── Reprises (NVA) : chrono par reprise ; les chronos de l'étape sont mis en pause pendant la reprise
export const rwSec = r => Math.round((r.seconds || 0) + (!r.endedAt && !r.paused && r.runningSince ? (Date.now() - new Date(r.runningSince)) / 1000 : 0));
export const rwClock = sec => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); };
export const hm = sec => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? h + " h " + String(m).padStart(2, "0") : m + " min"; };
export function rwStart(session, steps, si, { type, itemId, comment, user }) {
  const s = clone(session), now = nowIso(), def = itemId ? steps[si].items.find(i => i.id === itemId) : null, paused = [];
  s.steps[si].items.forEach((it, ii) => { const t = it.actionTimers && it.actionTimers.item; if (t && t.started && !t.stopped && !t.paused) { bank(t, now); t.paused = true; (t.pauses = t.pauses || []).push({ from: now, to: null, reason: "reprise" }); paused.push(ii); } });
  (s.steps[si].reworks = s.steps[si].reworks || []).push({ id: "rw" + Date.now().toString(36), type, itemId: itemId || "", itemLabel: def ? def.label : "", comment: (comment || "").trim(),
    by: s.steps[si].stepOp || s.op || "", user: user || "", startedAt: now, runningSince: now, seconds: 0, paused: false, endedAt: null, pausedItems: paused });
  return s;
}
export function rwPause(session, si, id) { const s = clone(session), r = (s.steps[si].reworks || []).find(x => x.id === id); if (!r || r.endedAt) return session; const now = nowIso();
  if (r.paused) { r.paused = false; r.runningSince = now; } else { r.seconds = rwSec(r); r.paused = true; r.runningSince = null; } return s; }
export function rwEnd(session, si, id) {
  const s = clone(session), r = (s.steps[si].reworks || []).find(x => x.id === id); if (!r || r.endedAt) return session; const now = nowIso();
  r.seconds = rwSec(r); r.paused = false; r.runningSince = null; r.endedAt = now;
  (r.pausedItems || []).forEach(ii => { const t = (s.steps[si].items[ii].actionTimers || {}).item; if (t && t.paused && !t.stopped) { t.paused = false; t.runningSince = now; const last = (t.pauses || []).slice(-1)[0]; if (last && !last.to) last.to = now; } });
  return { s, seconds: r.seconds };
}
// ── Fin : le rapport marque le montage terminé (showReport)
export function finishSession(session) { const s = clone(session); s.completed = nowIso(); return s; }
