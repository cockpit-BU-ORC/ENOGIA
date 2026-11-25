// v580 — Production ORC, lot 4b : planning de production, écran TV, compétences et planification automatique (logique pure, testée).
// Repris de l'app d'origine (index.html) : planning 6491-6656, écran TV 6658-6680, compétences et planification automatique 7485-7586.
// Les tâches vivent dans orc_planning (un document par tâche, mêmes champs) ; l'équipe, les compétences et la capacité dans
// orc_planConfig/team. Les noms de l'équipe et les éditeurs viennent de la référence importée (DEFAULT_TECHS, PLAN_EDITORS), jamais du code.
import { stepsOf, modelIdOf, modelNameOf, calcProgress } from "./model";
import { isWorkday } from "./terrainModel";
import { rawItemSeconds, timeCorr, stdTimes, planOf } from "./dashModel";

export const dKey = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
export function mondayOf(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
export const weekKeys = monday => [0, 1, 2, 3, 4].map(i => { const d = new Date(monday); d.setDate(d.getDate() + i); return dKey(d); });
export const dayLbl = k => new Date(k + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
export function lastDays(n, now = Date.now()) { const out = []; for (let i = 0; i < n; i++) { const d = new Date(now); d.setDate(d.getDate() - i); if (isWorkday(d)) out.push(dKey(d)); } return out; }
const nowIso = () => new Date().toISOString();

// ── Équipe (rangée par nom de famille), capacité par jour, compétences
const lastName = n => { const p = String(n).trim().split(/\s+/); return (p.length > 1 ? p.slice(1).join(" ") : p[0]).toLowerCase(); };
export const sortTechs = a => [...new Set((a || []).map(x => String(x).trim().replace(/\s+/g, " ")).filter(Boolean))].sort((x, y) => lastName(x).localeCompare(lastName(y), "fr") || x.localeCompare(y, "fr"));
export const SKILLS_DEFAULT = [["meca", "Montage méca"], ["elec", "Câblage élec"], ["fluide", "Chargement fluidique"], ["plomb", "Plomberie"], ["engins", "Conduite d'engins"]];
export const LVL = ["Non formé", "Débutant", "Autonome", "Confirmé", "Expert"];
export const skillsOf = ref => Array.isArray(ref && ref.SKILLS) && ref.SKILLS.length ? ref.SKILLS.map(s => [s[0], s[2] || s[1]]) : SKILLS_DEFAULT; // l'origine : [id, émoji, libellé]
export const autoMinOf = ref => (ref && ref.AUTO_MIN != null ? ref.AUTO_MIN : 2);
// l'origine réécrit l'équipe par défaut quand le document n'est pas à la version 2
export function teamOf(doc, ref) { if (!doc || doc.v !== 2) return { techs: sortTechs((ref && ref.DEFAULT_TECHS) || []), capH: (doc && doc.capH) || 7, v: 2, skills: (doc && doc.skills) || {}, stepSkill: (doc && doc.stepSkill) || {}, fresh: true };
  return { capH: 7, skills: {}, stepSkill: {}, ...doc, techs: sortTechs(doc.techs || []) }; }
export const isPlanEditor = (ref, me) => ((ref && ref.PLAN_EDITORS) || []).map(x => String(x).toLowerCase()).includes(String(me || "").toLowerCase());
export function defaultStepSkill(name) { const n = String(name || "").toLowerCase();
  if (/électrique|electrique/.test(n)) return "elec"; if (/cooling|boucle/.test(n)) return "plomb"; if (/lub/.test(n)) return "fluide"; if (/livraison/.test(n)) return "engins"; return "meca"; }
export const skillOfStep = (team, name) => ((team.stepSkill || {})[name]) || defaultStepSkill(name);
export const skillLvl = (team, tech, ax) => (((team.skills || {})[tech] || {})[ax]) || 0;
export const setSkillPatch = (team, tech, ax, l) => ({ ...team, skills: { ...(team.skills || {}), [tech]: { ...((team.skills || {})[tech] || {}), [ax]: l } } });
export const setStepSkillPatch = (team, name, ax) => ({ ...team, stepSkill: { ...(team.stepSkill || {}), [name]: ax } });
export const teamDoc = team => { const { fresh, ...d } = team; return { ...d, techs: sortTechs(d.techs), v: 2 }; };
export const polyvalence = (team, tech, skills) => Math.round(skills.reduce((a, s) => a + skillLvl(team, tech, s[0]), 0) / (skills.length * 4) * 100);

// ── Tâches : une étape entière ou une sous-étape d'un montage, un ou deux techniciens, un jour
export const techsOf = t => Array.isArray(t.techs) && t.techs.length ? t.techs : (t.tech ? [t.tech] : []);
export const hasTech = (t, tech) => techsOf(t).includes(tech);
export const taskStd = t => t.std || 1800;
export const techLoad = (tasks, tech, date) => tasks.filter(t => hasTech(t, tech) && t.date === date).reduce((a, t) => a + taskStd(t), 0);
export const pjOfTask = (t, s) => t.pj || ((s && s.projet && s.projet !== "–" ? s.projet : "") || t.sn || "Sans PJ");
export const normTask = t => { const techs = [...new Set(techsOf(t).filter(Boolean))]; return { ...t, techs, tech: techs[0] || "" }; };
export function itemDoneAt(it) { if (it.opAt) return it.opAt; const t = it.actionTimers && it.actionTimers.item; if (t && t.stopped) return t.stopped;
  if (it.opDate) { const m = String(it.opDate).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[2] - 1, +m[1], 12).toISOString(); } return null; }
// état réel lu dans la checklist : done / run / pause / late / partial / todo / gone (montage supprimé)
export function taskStatus(t, byId, corr, now = Date.now()) {
  const s = byId[String(t.sessionId)], st = s && (s.steps || [])[t.si]; if (!st) return { st: "gone" };
  const items = t.itemId ? (st.items || []).filter(i => i.id === t.itemId) : (st.items || []); if (!items.length) return { st: "gone" };
  const done = items.every(i => i.opDone); let doneAt = null, real = 0, live = 0, running = false, paused = false, started = false;
  items.forEach(i => { const tm = i.actionTimers && i.actionTimers.item; if (i.opDone) { started = true; const d = itemDoneAt(i); if (d && (!doneAt || d > doneAt)) doneAt = d; }
    real += rawItemSeconds(i) + timeCorr(corr, s, t.si, i.id);
    if (tm && tm.started && !tm.stopped) { started = true; if (tm.paused) paused = true; else { running = true; live += (tm.seconds || 0) + (now - new Date(tm.runningSince || tm.started)) / 1000; } } });
  const opName = st.stepOp || items.map(i => i.opName).find(Boolean) || s.op || "";
  if (done) return { st: "done", doneAt, real, opName };
  if (running || paused) return { st: paused ? "pause" : "run", live: Math.round(live), real, opName };
  if (t.date < dKey(now)) return { st: "late", real, opName, started };
  return { st: started ? "partial" : "todo", real, opName };
}
export const STATUS_LBL = { done: "Réalisée", run: "En cours", pause: "En pause", late: "En retard", partial: "Entamée", todo: "À faire", gone: "Machine terminée" };
// tâches à planifier : sous-étapes non validées OP des montages en cours, hors ce qui est déjà planifié (étape entière ou sous-étape)
export function planBacklog({ ref, sessions, tasks, corr }) { const std = stdTimes(sessions, corr), out = [];
  sessions.forEach(s => { if (calcProgress(s).pct >= 100) return; const steps = stepsOf(ref, modelIdOf(ref, s)), mn = modelNameOf(ref, s);
    (s.steps || []).forEach((st, si) => { if (tasks.some(t => String(t.sessionId) === String(s.id) && t.si === si && !t.itemId)) return;
      const items = (st.items || []).map((it, ii) => ({ it, def: ((steps[si] || { items: [] }).items || [])[ii] || { label: it.id } })).filter(x => !x.it.opDone && !tasks.some(t => String(t.sessionId) === String(s.id) && t.si === si && t.itemId === x.it.id));
      if (!items.length) return;
      out.push({ sid: s.id, pj: (s.projet && s.projet !== "–" ? s.projet : "") || "Sans PJ", serie: s.serie && s.serie !== "–" ? s.serie : "", model: mn, si, stepName: (steps[si] || {}).name || st.id,
        items: items.map(x => ({ itemId: x.it.id, label: x.def.label, std: std[(s.modelId || "eno180ltv3") + "|" + st.id + "|" + x.it.id] || null })) }); }); });
  return out; }
export const backlogStd = b => b.items.reduce((a, i) => a + (i.std || 1800), 0);
// respect du planning : tâches prévues jusqu'à aujourd'hui, réalisées au plus tard le jour prévu
export function planRespect(tasks, keys, byId, corr, tech, now = Date.now()) { const tk = dKey(now); let plan = 0, ok = 0;
  tasks.filter(t => keys.includes(t.date) && t.date <= tk && (!tech || hasTech(t, tech))).forEach(t => { const s = taskStatus(t, byId, corr, now); if (s.st === "gone") return; plan++; if (s.st === "done" && s.doneAt && dKey(s.doneAt) <= t.date) ok++; });
  return { plan, ok, pct: plan ? Math.round(ok / plan * 100) : null }; }
export function doneToday({ ref, sessions, tasks }, now = Date.now()) { const tk = dKey(now), out = [];
  sessions.forEach(s => { const steps = stepsOf(ref, modelIdOf(ref, s));
    (s.steps || []).forEach((st, si) => (st.items || []).forEach((it, ii) => { if (!it.opDone) return; const d = itemDoneAt(it); if (!d || dKey(d) !== tk) return;
      const planned = tasks.find(t => String(t.sessionId) === String(s.id) && t.si === si && (!t.itemId || t.itemId === it.id));
      out.push({ at: d, sn: (s.projet && s.projet !== "–" ? s.projet : "") || s.serie, step: (steps[si] || {}).name || "", label: (((steps[si] || { items: [] }).items || [])[ii] || {}).label || it.id, tech: planned ? techsOf(planned).join(" + ") : (it.opName || s.op || ""), planned: !!planned }); })); });
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at))); }

// ── Déposer : une tâche du réservoir (étape entière ou sous-étape) ou une tâche déjà placée, sur un technicien et un jour
export function dropTask({ tasks, backlog, data, tech, date, who }) {
  if (data.kind === "task") { const tk = tasks.find(x => x.id === data.id); if (!tk) return null; let techs = techsOf(tk).slice();
    if (data.fromTech && techs.includes(data.fromTech) && techs.length > 1) { if (data.fromTech !== tech) techs = techs.map(x => x === data.fromTech ? tech : x); }
    else techs = techs.length > 1 && techs.includes(tech) ? techs : (techs.length > 1 ? techs.map(x => x === (data.fromTech || techs[0]) ? tech : x) : [tech]);
    return normTask({ ...tk, techs, date }); }
  const b = backlog.find(x => String(x.sid) === String(data.sid) && x.si === data.si); if (!b) return null;
  const base = { id: "pl" + Date.now().toString(36), sessionId: b.sid, pj: b.pj, sn: b.serie || b.pj, model: b.model, si: b.si, stepName: b.stepName, techs: [tech], date, createdBy: who || "", createdAt: nowIso() };
  if (data.itemId) { const it = b.items.find(i => i.itemId === data.itemId); if (!it) return null; return normTask({ ...base, itemId: it.itemId, label: it.label, std: it.std }); }
  return normTask({ ...base, itemId: null, label: "Étape entière", std: backlogStd(b) });
}
export const removeTech = (t, tech) => { const techs = techsOf(t).filter(x => x !== tech); return techs.length ? { write: normTask({ ...t, techs }) } : { remove: t.id }; };

// ── Planification automatique de la semaine : chaque technicien a une ligne de temps par jour ; une étape d'une machine ne commence
// qu'après la fin de l'étape précédente (sous-étapes d'une même étape en parallèle) ; machines par date de fin prévue puis démarrage ;
// techniciens au moins « Autonome » dans la compétence de l'étape ; à départ égal, le plus compétent, puis celui qui a fait la tâche d'avant.
export function autoPlanCompute({ team, tasks, backlog, days, dash, byId, ref }) {
  const cap = (team.capH || 7) * 3600, techs = team.techs || [], cur = {}, rem = {}, MIN = autoMinOf(ref), SK = skillsOf(ref);
  techs.forEach(x => { cur[x] = {}; rem[x] = {}; days.forEach(d => { cur[x][d] = Math.min(cap, techLoad(tasks, x, d)); rem[x][d] = cap - cur[x][d]; }); });
  const byM = {}; backlog.forEach(b => { (byM[b.sid] = byM[b.sid] || { sid: b.sid, pj: b.pj, serie: b.serie, model: b.model, q: [] }).q.push(...b.items.map(it => ({ ...it, si: b.si, stepName: b.stepName }))); });
  const prio = m => { const s = byId[String(m.sid)]; return ((s && planOf(s, dash).end) || "9999") + "|" + ((s && s.started) || ""); };
  const M = Object.values(byM).sort((a, b) => prio(a).localeCompare(prio(b))), T = (di, sec) => di * cap + sec, out = [], skipped = [], tk = days[0] || "";
  M.forEach(m => { m.q.sort((a, b) => a.si - b.si);
    const prev = tasks.filter(x => String(x.sessionId) === String(m.sid)).map(x => x.date).sort().pop(), from = prev && prev > tk ? prev : tk;
    const di0 = Math.max(0, days.indexOf(days.find(d => d >= from))); let ready = T(di0, 0), stepEnd = ready, curStep = null, last = null;
    m.q.forEach(task => { if (task.si !== curStep) { ready = stepEnd; curStep = task.si; }
      const std = task.std || 1800, ax = skillOfStep(team, task.stepName), ok = techs.filter(x => skillLvl(team, x, ax) >= MIN);
      if (!ok.length) { skipped.push({ t: task, m, why: "personne d'autonome en " + ((SK.find(s => s[0] === ax) || [])[1] || ax) }); return; }
      let best = null;
      ok.forEach(x => { for (let di = Math.floor(ready / cap); di < days.length; di++) { const d = days[di], st = Math.max(cur[x][d], di === Math.floor(ready / cap) ? ready % cap : 0);
        if (st + std <= cap || (cur[x][d] === 0 && std > cap && st === 0)) { const score = T(di, st) - skillLvl(team, x, ax) * 600 - (last === x ? 900 : 0); if (!best || score < best.score) best = { x, di, d, st, score }; break; } } });
      if (!best) { skipped.push({ t: task, m, why: "capacité de la semaine atteinte" }); return; }
      const end = T(best.di, Math.min(cap, best.st + std)); cur[best.x][best.d] = Math.min(cap, best.st + std); rem[best.x][best.d] = cap - cur[best.x][best.d];
      stepEnd = Math.max(stepEnd, end); last = best.x; out.push({ tech: best.x, date: best.d, slot: best.st, m, t: task, ax }); }); });
  out.sort((a, b) => a.date.localeCompare(b.date) || a.slot - b.slot);
  return { out, skipped, days, techs, rem, cap };
}
export const autoDays = (monday, now = Date.now()) => weekKeys(monday).filter(k => k >= dKey(now) && isWorkday(new Date(k + "T12:00")));
export const autoTasks = (P, who, batch) => P.out.map((o, i) => normTask({ id: "pl" + Date.now().toString(36) + i, sessionId: o.m.sid, pj: o.m.pj, sn: o.m.serie || o.m.pj, model: o.m.model, si: o.t.si, stepName: o.t.stepName,
  itemId: o.t.itemId, label: o.t.label, std: o.t.std, techs: [o.tech], date: o.date, slot: o.slot, createdBy: who || "", createdAt: nowIso(), autoBatch: batch }));
// annuler la dernière planification automatique : seulement ses tâches pas encore commencées
export const undoAutoIds = (tasks, team, byId, corr, now) => !team.lastAutoBatch ? [] : tasks.filter(t => t.autoBatch === team.lastAutoBatch && taskStatus(t, byId, corr, now).st === "todo").map(t => t.id);
