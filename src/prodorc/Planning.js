// v580 — Production ORC, lot 4b : onglet « Planning » = planning de production de l'app « Checklist Montage » (renderPlanning, index.html
// l. 6619), équipe, binômes, compétences (matrice en étoile, 7485), planification automatique de la semaine (7543) et écran TV (6658).
// Logique : ./planModel. Éditeurs = PLAN_EDITORS de la référence (et le propriétaire) ; les autres voient le planning sans le modifier.
// Glisser une tâche : événements pointeur collés au doigt (la case sous le pointeur est donnée par ui.cellAt) ; toucher puis toucher marche
// aussi. Fichier du kit : React, thème, NavIcon et ./ seulement.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as P from "./planModel";
import { hm, stepsOf } from "./model";
import { ferieName, minsSince, fmtMin } from "./terrainModel";
import { OrcMore } from "./OrcMore"; // v765

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px", minWidth: 0 });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 10, minHeight: 36, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 36, padding: "0 8px", boxSizing: "border-box" });
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const LVL_COL = () => [T.ink300, T.amber500, T.info500, T.emerald500, T.emerald600];
const RESPECT_RULE = "Respect du planning = tâches prévues jusqu'à aujourd'hui (jour ou 7 derniers jours ouvrés) réalisées au plus tard le jour prévu ; l'état d'une tâche est lu dans la checklist (validation OP, chrono). Durée d'une tâche = temps standard de la sous-étape (médiane), 30 min estimées sinon";
const ST_COL = () => ({ done: T.emerald600, run: T.info600, pause: T.amber500, late: T.red600, partial: T.amber600, todo: T.ink300, gone: T.ink300 });
const first = n => String(n).split(" ")[0];

function Dialog({ title, onClose, children, wide }) {
  return <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: wide ? "min(980px,100%)" : "min(560px,100%)", maxHeight: "92dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><b style={{ flex: 1, fontSize: FZF.md }}>{title}</b><button type="button" onClick={onClose} aria-label="Fermer" style={btn()}><NavIcon name="close" size={14} /></button></div>
      {children}</div></div>;
}
// étoile des compétences (radar), niveau 0 à 4 par axe
export function Radar({ team, tech, skills, size = 170, compact }) {
  const N = skills.length, c = size / 2, R = compact ? size / 2 - 3 : size / 2 - 28, pt = (i, r) => [c + r * Math.sin(2 * Math.PI * i / N), c - r * Math.cos(2 * Math.PI * i / N)], col = LVL_COL();
  return <svg viewBox={"0 0 " + size + " " + size} width={size} height={size} role="img" aria-label={"Compétences de " + tech + " : " + skills.map(s => s[1] + " " + P.LVL[P.skillLvl(team, tech, s[0])]).join(", ")}>
    {[1, 2, 3, 4].map(l => <polygon key={l} points={skills.map((s, i) => pt(i, R * l / 4).join(",")).join(" ")} fill="none" stroke={T.line} strokeWidth="1" />)}
    {skills.map((s, i) => { const [x, y] = pt(i, R); return <line key={s[0]} x1={c} y1={c} x2={x} y2={y} stroke={T.line} />; })}
    <polygon points={skills.map((s, i) => pt(i, R * Math.max(0.05, P.skillLvl(team, tech, s[0]) / 4)).join(",")).join(" ")} fill={T.emerald100} stroke={T.emerald600} strokeWidth="2" strokeLinejoin="round" />
    {skills.map((s, i) => { const l = P.skillLvl(team, tech, s[0]), [x, y] = pt(i, R * Math.max(0.05, l / 4)); return <circle key={s[0]} cx={x} cy={y} r="3.2" fill={col[l]} />; })}
    {!compact && skills.map((s, i) => { const [x, y] = pt(i, R + 15); return <text key={s[0]} x={x} y={y + 4} textAnchor="middle" fontSize="12" fill={T.ink700}>{s[1].split(" ")[0]}</text>; })}
  </svg>;
}

function Skills({ team, steps, ref0, canPlan, onSave, onClose }) {
  const [tab, setTab] = useState("cards"), skills = P.skillsOf(ref0), MIN = P.autoMinOf(ref0), col = LVL_COL(), techs = team.techs || [];
  const setL = (t, ax, l) => canPlan && onSave(P.setSkillPatch(team, t, ax, l));
  return <Dialog title="Matrice de compétences" onClose={onClose} wide>
    <div role="tablist" aria-label="Vue" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{[["cards", "Par technicien"], ["matrix", "Matrice équipe"], ["steps", "Étapes → compétence"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={btn(tab === k ? "pri" : "sec")}>{l}</button>)}</div>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", ...muted }}>{P.LVL.map((l, i) => <span key={l} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><span style={{ width: 10, height: 10, borderRadius: 3, background: col[i] }} />{i} · {l}</span>)}</div>
    {tab === "cards" && (techs.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 10 }}>{techs.map(t => <div key={t} style={{ border: "1px solid " + T.line, borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "space-between" }}><b>{t}</b><span style={muted}>polyvalence {P.polyvalence(team, t, skills)} %</span></div><Radar team={team} tech={t} skills={skills} />
      {skills.map(([ax, lab]) => { const l = P.skillLvl(team, t, ax); return <div key={ax} style={{ alignSelf: "stretch", display: "flex", alignItems: "center", gap: 6, fontSize: FZF.sm }}><span style={{ flex: 1 }}>{lab}</span>
        <span role="group" aria-label={lab + " : " + P.LVL[l]} style={{ display: "inline-flex" }}>{[1, 2, 3, 4].map(n => <button key={n} type="button" disabled={!canPlan} onClick={() => setL(t, ax, l === n ? n - 1 : n)} aria-label={P.LVL[n]} title={canPlan ? P.LVL[n] : "Seuls les éditeurs du planning changent les niveaux"} style={{ border: "none", background: "transparent", cursor: canPlan ? "pointer" : "default", minWidth: 26, minHeight: 26, padding: 0, color: n <= l ? col[l] : T.ink300, fontSize: 16 }}>★</button>)}</span>
        <em style={{ ...muted, fontStyle: "normal", width: 70 }}>{P.LVL[l]}</em></div>; })}</div>)}</div> : <p style={muted}>Définissez d'abord l'équipe</p>)}
    {tab === "matrix" && <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "collapse", fontSize: FZF.sm, width: "100%" }}><thead><tr><th style={{ textAlign: "left", ...muted, padding: 6 }}>Technicien</th>{skills.map(s => <th key={s[0]} style={{ ...muted, padding: 6, fontWeight: 600 }}>{s[1]}</th>)}<th style={{ ...muted, padding: 6 }}>Autonome</th></tr></thead><tbody>
      {techs.map(t => <tr key={t}><th style={{ textAlign: "left", padding: 6, fontWeight: 600, borderTop: "1px solid " + T.line }}>{t}</th>{skills.map(([ax, lab]) => { const l = P.skillLvl(team, t, ax);
        return <td key={ax} style={{ textAlign: "center", padding: 4, borderTop: "1px solid " + T.line }}><button type="button" disabled={!canPlan} onClick={() => setL(t, ax, (l + 1) % 5)} aria-label={t + " · " + lab + " : " + P.LVL[l]} title={P.LVL[l] + (canPlan ? " — toucher pour changer" : "")} style={{ minWidth: 40, minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, cursor: canPlan ? "pointer" : "default", fontWeight: 600, boxShadow: "inset 0 -4px 0 " + col[l] }}>{l}</button></td>; })}
        <td style={{ textAlign: "center", borderTop: "1px solid " + T.line, fontVariantNumeric: "tabular-nums" }}>{skills.filter(s => P.skillLvl(team, t, s[0]) >= MIN).length}/{skills.length}</td></tr>)}
      <tr><th style={{ textAlign: "left", padding: 6, borderTop: "2px solid " + T.line }}>Techniciens autonomes</th>{skills.map(([ax]) => { const n = techs.filter(t => P.skillLvl(team, t, ax) >= MIN).length;
        return <td key={ax} style={{ textAlign: "center", borderTop: "2px solid " + T.line, color: n >= 2 ? T.emerald600 : n === 1 ? T.amber600 : T.red600, fontWeight: 600 }}>{n}{n < 2 && <div style={{ fontSize: 12, fontWeight: 500 }}>{n ? "risque" : "aucun"}</div>}</td>; })}<td style={{ borderTop: "2px solid " + T.line }} /></tr></tbody></table>
      <p style={{ ...muted, margin: "8px 0 0" }}>Touchez une case pour changer le niveau (0 → 4). Moins de 2 techniciens autonomes sur une compétence = risque en cas d'absence</p></div>}
    {tab === "steps" && <><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 6 }}>{steps.map(n => <label key={n} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm, minHeight: 40 }}><span style={{ flex: 1 }}>{n}</span>
      <select aria-label={"Compétence de l'étape " + n} disabled={!canPlan} value={P.skillOfStep(team, n)} onChange={e => onSave(P.setStepSkillPatch(team, n, e.target.value))} style={inp()}>{skills.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></label>)}</div>
      <p style={{ ...muted, margin: 0 }}>La planification automatique confie chaque étape aux techniciens qui ont au moins le niveau « {P.LVL[MIN]} » dans la compétence associée</p></>}
    <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btn("pri")}>Fermer</button></div></Dialog>;
}

function TeamDialog({ team, sessions, onSave, onClose }) {
  const [txt, setTxt] = useState(team.techs.join("\n")), [cap, setCap] = useState(String(team.capH || 7));
  const known = useMemo(() => P.sortTechs(sessions.flatMap(s => [s.op, ...(s.steps || []).map(st => st.stepOp)]).filter(n => n && n !== "–" && !team.techs.includes(String(n).trim()))), [sessions, team.techs]);
  return <Dialog title="Équipe planifiée" onClose={onClose}>
    <p style={{ ...muted, margin: 0 }}>Un technicien par ligne (Prénom Nom). La liste est rangée par ordre alphabétique des noms à l'enregistrement</p>
    <textarea aria-label="Techniciens" value={txt} onChange={e => setTxt(e.target.value)} style={{ ...inp(), minHeight: 180, padding: 8 }} />
    {known.length > 0 && <div style={{ fontSize: 12, color: T.ink700 }}>Vus dans les montages : {known.map(n => <button key={n} type="button" onClick={() => setTxt(t => (t.trim() ? t.trim() + "\n" : "") + n)} style={{ ...btn(), minHeight: 28, margin: 2 }}>+ {n}</button>)}</div>}
    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm }}>Capacité par technicien et par jour (heures)<input type="number" step="0.5" min="1" value={cap} onChange={e => setCap(e.target.value)} style={{ ...inp(), width: 80 }} /></label>
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btn()}>Annuler</button><button type="button" onClick={() => onSave({ ...team, techs: P.sortTechs(txt.split("\n")), capH: parseFloat(cap) || 7 })} style={btn("pri")}>Enregistrer</button></div></Dialog>;
}

function TechsDialog({ task, team, tasks, onSave, onClose }) {
  const [sel, setSel] = useState(P.techsOf(task)), [err, setErr] = useState("");
  return <Dialog title="Techniciens sur la tâche" onClose={onClose}>
    <p style={{ ...muted, margin: 0 }}><b style={{ color: T.ink900 }}>{task.pj}</b> · {task.stepName}{task.itemId ? " › " + task.label : " (étape entière)"} · {P.dayLbl(task.date)}</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 6 }}>{team.techs.map(n => <label key={n} style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 40, border: "1px solid " + (sel.includes(n) ? T.navy900 : T.line), borderRadius: 10, padding: "0 10px", fontSize: FZF.sm, cursor: "pointer" }}>
      <input type="checkbox" checked={sel.includes(n)} onChange={e => setSel(s => e.target.checked ? [...s, n] : s.filter(x => x !== n))} /><span style={{ flex: 1 }}>{n}</span><span style={muted}>{hm(P.techLoad(tasks, n, task.date))}</span></label>)}</div>
    <p style={{ ...muted, margin: 0 }}>Cochez 2 techniciens pour un binôme : la tâche apparaît dans le planning de chacun et compte dans la charge des deux</p>
    {err && <p role="alert" style={{ margin: 0, color: T.red600, fontSize: FZF.sm }}>{err}</p>}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btn()}>Annuler</button><button type="button" onClick={() => sel.length ? onSave(sel) : setErr("Choisissez au moins un technicien")} style={btn("pri")}>Enregistrer</button></div></Dialog>;
}

function AutoDialog({ R, label, team, ref0, onApply, onClose }) { const byT = {}; R.out.forEach(o => { (byT[o.tech] = byT[o.tech] || []).push(o); }); const skills = P.skillsOf(ref0);
  return <Dialog title={"Planification automatique — " + label} onClose={onClose} wide>
    <p style={{ ...muted, margin: 0 }}>{R.out.length} tâche(s) proposée(s) sur {R.days.length} jour(s) ouvré(s), selon les compétences (niveau ≥ {P.LVL[P.autoMinOf(ref0)]}), la charge de chacun et l'ordre des étapes de chaque machine. Les tâches déjà planifiées sont conservées</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 10 }}>{R.techs.map(t => { const L = byT[t] || [];
      return <div key={t} style={{ border: "1px solid " + T.line, borderRadius: 12, padding: 10, fontSize: FZF.sm }}><div style={{ display: "flex", justifyContent: "space-between" }}><b>{t}</b><span style={muted}>{hm(L.reduce((a, o) => a + (o.t.std || 1800), 0))} ajoutées</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(" + R.days.length + ",1fr)", gap: 4, margin: "6px 0" }}>{R.days.map(d => <div key={d}><span style={{ ...muted, fontSize: 12 }}>{P.dayLbl(d).split(" ").slice(0, 2).join(" ")}</span><div style={{ height: 6, background: T.surface, borderRadius: 3 }}><div style={{ height: "100%", width: Math.min(100, (R.cap - R.rem[t][d]) / R.cap * 100) + "%", background: T.info600, borderRadius: 3 }} /></div></div>)}</div>
        {L.slice(0, 6).map((o, i) => <div key={i} style={{ borderTop: "1px solid " + T.line, padding: "3px 0" }}><b style={{ fontFamily: T.fontMono }}>{o.m.pj}</b> {o.t.stepName} › {o.t.label}<span style={muted}> · {P.dayLbl(o.date).split(" ")[0]} · {(skills.find(s => s[0] === o.ax) || [])[1]}</span></div>)}
        {L.length > 6 && <div style={muted}>+ {L.length - 6} autre(s)</div>}</div>; })}</div>
    {R.skipped.length > 0 && <details><summary style={{ cursor: "pointer", fontSize: FZF.sm, color: T.amber600, minHeight: 32 }}>{R.skipped.length} tâche(s) non planifiée(s)</summary>{R.skipped.slice(0, 40).map((s, i) => <div key={i} style={{ fontSize: 12 }}>{s.m.pj} · {s.t.stepName} › {s.t.label} — <i>{s.why}</i></div>)}</details>}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btn()}>Annuler</button><button type="button" disabled={!R.out.length} title={R.out.length ? undefined : "Aucune tâche à placer cette semaine"} onClick={onApply} style={btn("pri")}>Appliquer au planning</button></div></Dialog>;
}

// écran TV : la journée de chaque technicien, tâche en cours et chrono, andons ouverts, réalisées aujourd'hui ; Échap pour quitter
export function PlanTv({ ctx, onClose, ui }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const box = useRef(null); useEffect(() => { if (ui.fullscreen) ui.fullscreen(true); if (box.current) box.current.focus(); return () => { if (ui.fullscreen) ui.fullscreen(false); }; }, [ui]);
  const { team, tasks, byId, corr, andon } = ctx, tk = P.dKey(now), techs = team.techs.length ? team.techs : [...new Set(tasks.filter(t => t.date === tk).flatMap(P.techsOf))];
  const rd = P.planRespect(tasks, [tk], byId, corr, null, now), rw = P.planRespect(tasks, P.lastDays(7, now), byId, corr, null, now), dt = P.doneToday(ctx, now), openA = (andon || []).filter(a => !a.resolvedAt);
  const big = { fontFamily: T.fontDisplay, fontSize: 34, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" };
  return <div role="dialog" aria-modal="true" aria-label="Planning atelier — écran TV" ref={box} onKeyDown={e => { if (e.key === "Escape") onClose(); }} tabIndex={-1} style={{ position: "fixed", inset: 0, zIndex: 80, background: T.bg || T.surface, color: T.ink900, padding: 18, display: "flex", flexDirection: "column", gap: 12, overflow: "auto", fontFamily: T.font }}>
    <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}><b style={{ fontSize: 22, fontWeight: 600 }}>Planning atelier</b>
      {[[rd.pct == null ? "—" : rd.pct + " %", "respect du jour (" + rd.ok + "/" + rd.plan + ")", rd.pct != null && rd.pct < 80], [rw.pct == null ? "—" : rw.pct + " %", "respect 7 jours"], [dt.length, "tâches réalisées aujourd'hui"], [openA.length, "andon ouvert" + (openA.length > 1 ? "s" : ""), openA.length > 0]].map(([v, l, bad], i) =>
        <div key={i} style={{ ...card(), padding: "8px 14px" }}><div style={{ ...big, color: bad ? T.red600 : T.ink900 }}>{v}</div><div style={muted}>{l}</div></div>)}
      <span style={{ flex: 1 }} /><div style={{ textAlign: "right" }}><div style={big}>{new Date(now).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div><div style={muted}>{new Date(now).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div></div>
      <button type="button" onClick={onClose} style={btn()}><NavIcon name="close" size={14} />Quitter l'écran TV</button></div>
    {openA.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{openA.map(a => <span key={a.id} style={{ borderRadius: 10, padding: "6px 12px", fontWeight: 600, background: a.color === "red" ? T.red100 : T.amber100, color: a.color === "red" ? T.red600 : T.amber600 }}>Andon {a.color === "red" ? "rouge" : "orange"} · {a.sn} · {a.stepName} — {a.reason} · {fmtMin(minsSince(a.createdAt))}</span>)}</div>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(" + Math.max(1, techs.length) + ",minmax(180px,1fr))", gap: 10, flex: 1, minHeight: 0, overflowX: "auto" }}>
      {techs.length ? techs.map(tech => { const ts = tasks.filter(t => P.hasTech(t, tech) && (t.date === tk || (t.date < tk && !["done", "gone"].includes(P.taskStatus(t, byId, corr, now).st)))).map(t => ({ t, s: P.taskStatus(t, byId, corr, now) })).filter(x => x.s.st !== "gone");
        const cur = ts.find(x => x.s.st === "run" || x.s.st === "pause"), todo = ts.filter(x => x !== cur && x.s.st !== "done").sort((a, b) => (a.s.st === "late" ? 0 : 1) - (b.s.st === "late" ? 0 : 1)), done = ts.filter(x => x.s.st === "done");
        const duo = t => P.techsOf(t).length > 1 ? " · avec " + P.techsOf(t).filter(n => n !== tech).map(first).join(", ") : "";
        return <div key={tech} style={{ ...card(), display: "flex", flexDirection: "column", gap: 8 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: 18, fontWeight: 600 }}>{tech}</b><span style={muted}>{done.length}/{ts.length} · {hm(ts.reduce((a, x) => a + P.taskStd(x.t), 0))}</span></div>
          {cur ? <div style={{ borderRadius: 12, padding: 10, background: cur.s.st === "pause" ? T.amber100 : T.info100 }}><div style={{ fontSize: 12, fontWeight: 600, color: cur.s.st === "pause" ? T.amber600 : T.info600 }}>{cur.s.st === "pause" ? "En pause" : "En cours"}</div>
            <b style={{ fontFamily: T.fontMono, fontSize: 18 }}>{cur.t.pj}</b><span style={muted}>{duo(cur.t)}</span><div>{cur.t.stepName}{cur.t.itemId ? " › " + cur.t.label : ""}</div>
            <div style={{ ...big, fontSize: 28, color: (cur.s.live || 0) > P.taskStd(cur.t) * 1.1 ? T.red600 : T.ink900 }}>{hm(cur.s.live || 0)}<span style={{ ...muted, fontSize: 14 }}> / {hm(P.taskStd(cur.t))}</span></div></div>
            : <div style={{ borderRadius: 12, padding: 10, background: T.surface, ...muted }}>Aucune tâche en cours</div>}
          {todo.map(x => <div key={x.t.id} style={{ display: "flex", gap: 8, fontSize: FZF.sm, borderTop: "1px solid " + T.line, paddingTop: 4 }}><span style={{ flex: 1 }}><b style={{ fontFamily: T.fontMono }}>{x.t.pj}</b> · {x.t.stepName}{x.t.itemId ? " › " + x.t.label : ""}<span style={muted}>{duo(x.t)}</span></span>
            <span style={{ color: x.s.st === "late" ? T.red600 : T.ink500, fontWeight: x.s.st === "late" ? 600 : 400, whiteSpace: "nowrap" }}>{x.s.st === "late" ? "en retard" : x.s.st === "partial" ? "entamée" : hm(P.taskStd(x.t))}</span></div>)}
          {!todo.length && <p style={{ ...muted, margin: 0 }}>Rien d'autre de prévu aujourd'hui</p>}</div>; }) : <div style={card()}><p style={muted}>Aucun planning défini pour aujourd'hui</p></div>}</div>
    <div style={{ ...card(), display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZF.sm }}><b style={{ fontWeight: 600 }}>Réalisées aujourd'hui</b>
      {dt.slice(0, 14).map((d, i) => <span key={i}>{new Date(d.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {d.sn} · {d.label} · {d.tech}{d.planned ? "" : " · hors planning"}</span>)}{!dt.length && <span style={muted}>Aucune tâche validée pour le moment</span>}</div>
  </div>;
}

export function PlanningTab({ ref0, orc, orcApi, terrain, ui, meMail, canPlan, corr, onTv }) {
  const sessions = terrain.sessionsAll, byId = useMemo(() => Object.fromEntries(sessions.map(s => [String(s.id), s])), [sessions]);
  const tasks = useMemo(() => Object.entries((orc && orc.planning) || {}).map(([id, v]) => ({ ...v, id })), [orc]);
  const team = useMemo(() => P.teamOf(orc && orc.planConfig && orc.planConfig.team, ref0), [orc, ref0]);
  const saveTeam = t => orcApi.put("planConfig", "team", P.teamDoc(t));
  const wrote = useRef(false); useEffect(() => { if (team.fresh && canPlan && !wrote.current && orc && orc.planConfig !== undefined) { wrote.current = true; saveTeam(team); } }); // eslint-disable-line react-hooks/exhaustive-deps -- une seule écriture (wrote), au premier rendu où l'équipe est prête
  const [monday, setMonday] = useState(() => P.mondayOf(new Date())), [sel, setSel] = useState(null), [filter, setFilter] = useState(""), [open, setOpen] = useState(() => new Set());
  const [dlg, setDlg] = useState(null), [ghost, setGhost] = useState(null), drag = useRef(null);
  // v850 (lot 9 téléphone) : au téléphone, un jour à la fois (◀ ▶ passe d'une semaine à l'autre), une carte par technicien
  const phone = ui && ui.isPhone ? ui.isPhone() : false, [di, setDi] = useState(() => Math.max(0, P.weekKeys(P.mondayOf(new Date())).indexOf(P.dKey(new Date()))));
  const keys = P.weekKeys(monday), tk = P.dKey(new Date()), cap = (team.capH || 7) * 3600, MIN = P.autoMinOf(ref0), skills = P.skillsOf(ref0);
  const techs = team.techs.length ? team.techs : [...new Set(tasks.flatMap(P.techsOf))];
  const backlog = useMemo(() => P.planBacklog({ ref: ref0, sessions, tasks, corr }), [ref0, sessions, tasks, corr]);
  const rw = P.planRespect(tasks, P.lastDays(7), byId, corr), rd = P.planRespect(tasks, [tk], byId, corr);
  const write = t => orcApi.put("planning", t.id, t);
  const removeT = async (t, tech) => { const r = P.removeTech(t, tech); if (r.write) await write(r.write); else { await orcApi.del("planning", t.id); ui.notify("Tâche retirée du planning", "ok", { label: "Annuler", onClick: () => write(t) }); } };
  const place = (tech, date, data) => { const d = data || sel; if (!d || !canPlan) return; setSel(null); const t = P.dropTask({ tasks, backlog, data: d, tech, date, who: meMail }); if (t) write(t); };
  const pick = d => canPlan && setSel(s => s && JSON.stringify(s) === JSON.stringify(d) ? null : d);
  const dragOf = (d, label) => !canPlan ? {} : { style: { touchAction: "none", cursor: "grab" },
    onPointerDown: e => { if (e.button !== 0 || e.target.closest("button[data-act]")) return; drag.current = { d, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: e => { const g = drag.current; if (!g) return; if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.moved = true; setGhost({ x: e.clientX, y: e.clientY, label }); },
    onPointerUp: e => { const g = drag.current; drag.current = null; setGhost(null); if (!g) return; if (!g.moved) { pick(g.d); return; } const c = ui.cellAt && ui.cellAt(e.clientX, e.clientY); if (c) { const [tech, date] = JSON.parse(c); place(tech, date, g.d); } },
    onPointerCancel: () => { drag.current = null; setGhost(null); },
    onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(d); } }, role: "button", tabIndex: 0 };
  const isSel = d => sel && JSON.stringify(sel) === JSON.stringify(d);
  const f = filter.toLowerCase().trim(), byPj = {};
  backlog.filter(b => !f || (b.pj + " " + b.serie + " " + b.model + " " + b.stepName).toLowerCase().includes(f)).forEach(b => { (byPj[b.pj] = byPj[b.pj] || { pj: b.pj, serie: b.serie, model: b.model, steps: [] }).steps.push(b); });
  const pjs = Object.values(byPj).sort((a, b) => a.pj.localeCompare(b.pj, "fr", { numeric: true }));
  const autoR = () => { if (!team.techs.length) { ui.notify("Définissez d'abord l'équipe", "warn"); return; } const days = P.autoDays(monday);
    if (!days.length) { ui.notify("Aucun jour ouvré restant dans la semaine affichée : passez à la semaine suivante", "warn"); return; }
    setDlg({ k: "auto", R: P.autoPlanCompute({ team, tasks, backlog, days, dash: (orc && orc.dashboard) || {}, byId, ref: ref0 }) }); };
  const applyAuto = async R => { const batch = "auto" + Date.now().toString(36), L = P.autoTasks(R, meMail, batch); for (const t of L) await write(t); await saveTeam({ ...team, lastAutoBatch: batch }); setDlg(null); ui.notify(L.length + " tâche(s) planifiée(s) automatiquement", "ok"); };
  const undoIds = P.undoAutoIds(tasks, team, byId, corr);
  const undoAuto = async () => { if (!(await ui.confirm({ title: "Annuler la dernière planification automatique ?", message: "Les " + undoIds.length + " tâche(s) pas encore commencées sont retirées du planning", confirmLabel: "Retirer", danger: true }))) return;
    for (const id of undoIds) await orcApi.del("planning", id); await saveTeam({ ...team, lastAutoBatch: null }); ui.notify(undoIds.length + " tâche(s) retirée(s)", "ok"); };
  const stepDay = n => { const i = di + n; if (i >= 0 && i < keys.length) { setDi(i); return; } setMonday(m => { const d = new Date(m); d.setDate(d.getDate() + (n > 0 ? 7 : -7)); return d; }); setDi(n > 0 ? 0 : keys.length - 1); };
  const dayK = keys[Math.min(di, keys.length - 1)];
  const stepNames = useMemo(() => [...new Set(Object.keys((ref0 && ref0.MODELS) || {}).flatMap(id => stepsOf(ref0, id).map(s => s.name)))], [ref0]);

  const chip = (t, tech) => { const s = P.taskStatus(t, byId, corr), others = P.techsOf(t).filter(x => x !== tech), d = { kind: "task", id: t.id, fromTech: tech }, ax = P.skillOfStep(team, t.stepName), lv = P.skillLvl(team, tech, ax);
    return <div key={t.id} {...dragOf(d, t.pj + " · " + t.stepName)} aria-label={t.pj + " · " + t.stepName + " · " + P.STATUS_LBL[s.st] + (canPlan ? " — déplacer" : "")} style={{ ...(dragOf(d).style || {}), position: "relative", borderRadius: 8, padding: "6px 8px", marginTop: 4, fontSize: 12, background: T.card, border: "1px solid " + (isSel(d) ? T.navy900 : T.line), boxShadow: "inset 3px 0 0 " + ST_COL()[s.st] }}>
      <b style={{ fontFamily: T.fontMono }}>{t.pj}</b> · {t.stepName}{t.autoBatch && <span style={{ ...muted, marginLeft: 4 }}>auto</span>}
      <div style={{ color: T.ink700 }}>{t.itemId ? t.label : "Étape entière"} · {hm(P.taskStd(t))}{t.std ? "" : " (estimé)"}</div>
      {lv < MIN && <div style={{ color: T.amber600 }}>{first(tech)} : {P.LVL[lv].toLowerCase()} en {((skills.find(x => x[0] === ax) || [])[1] || ax).toLowerCase()}</div>}
      {others.length > 0 && <div style={muted}>avec {others.map(first).join(", ")}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ flex: 1, fontWeight: 600, color: ST_COL()[s.st] === T.ink300 ? T.ink500 : ST_COL()[s.st] }}>{P.STATUS_LBL[s.st]}{s.st === "run" && s.live ? " · " + hm(s.live) : ""}</span>
        {canPlan && <><button type="button" data-act="1" onClick={() => setDlg({ k: "techs", t })} aria-label="Techniciens / binôme" title="Techniciens / binôme" style={{ ...btn(), minHeight: 26, padding: "0 6px" }}><NavIcon name="users" size={13} /></button>
          <button type="button" data-act="1" onClick={() => removeT(t, tech)} aria-label={"Retirer " + tech + " de la tâche"} title="Retirer" style={{ ...btn(), minHeight: 26, padding: "0 6px" }}><NavIcon name="close" size={13} /></button></>}</div></div>; };

  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div className="e-tb" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button type="button" aria-label="Semaine précédente" onClick={() => setMonday(m => { const d = new Date(m); d.setDate(d.getDate() - 7); return d; })} style={{ ...btn(), border: "none" }}><NavIcon name="caretLeft" size={14} /></button>
      <b style={{ fontSize: FZF.sm, fontWeight: 600, minWidth: 150, textAlign: "center" }}>Semaine du {new Date(keys[0] + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</b>
      <button type="button" aria-label="Semaine suivante" onClick={() => setMonday(m => { const d = new Date(m); d.setDate(d.getDate() + 7); return d; })} style={{ ...btn(), border: "none" }}><NavIcon name="caretRight" size={14} /></button>
      <button type="button" onClick={() => setMonday(P.mondayOf(new Date()))} style={{ ...btn(), border: "none", color: T.ink700, textDecoration: "underline", textUnderlineOffset: 4, textDecorationColor: T.ink300 }}>Aujourd'hui</button>
      <span style={{ fontSize: FZF.sm, color: T.ink700 }}>Respect du jour <b style={{ color: rd.pct == null ? T.ink900 : rd.pct >= 90 ? T.emerald600 : rd.pct >= 70 ? T.amber600 : T.red600 }}>{rd.pct == null ? "—" : rd.pct + " %"}</b> <span style={muted}>{rd.ok} sur {rd.plan}</span> · 7 jours <b style={{ color: rw.pct == null ? T.ink900 : rw.pct >= 90 ? T.emerald600 : rw.pct >= 70 ? T.amber600 : T.red600 }}>{rw.pct == null ? "—" : rw.pct + " %"}</b> <span style={muted}>{rw.ok} sur {rw.plan}</span>
        <span tabIndex={0} role="note" aria-label={RESPECT_RULE} title={RESPECT_RULE} style={{ marginLeft: 6, color: T.ink500, cursor: "help" }}>ⓘ</span></span>
      <span style={{ flex: 1 }} />
      {canPlan && <button type="button" onClick={autoR} style={btn("pri")}>Planifier la semaine</button>}
      <OrcMore items={[{ label: "Écran TV", icon: "screen", onClick: onTv }, canPlan && { label: "Équipe", icon: "users", onClick: () => setDlg({ k: "team" }) }, { label: "Compétences", onClick: () => setDlg({ k: "skills" }) },
        canPlan && { label: "Annuler la planification automatique", icon: "undo", onClick: undoAuto, disabled: !undoIds.length, hint: undoIds.length ? "Retirer les tâches non commencées de la dernière planification automatique" : "Aucune planification automatique à annuler" }]} /></div>
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
      {canPlan && <aside aria-label="Tâches à planifier" style={{ ...card(), flex: "1 1 260px", maxWidth: 360, maxHeight: "75dvh", overflowY: "auto" }}>
        <b style={{ fontSize: FZF.md, fontWeight: 600 }}>Tâches à planifier</b>
        <input type="search" aria-label="Filtrer les tâches" placeholder="Filtrer : PJ, gamme, étape" value={filter} onChange={e => setFilter(e.target.value)} style={{ ...inp(), width: "100%", margin: "8px 0" }} />
        <p style={{ ...muted, margin: "0 0 6px", color: sel ? T.info600 : T.ink500 }}>{sel ? "Touchez maintenant une case (technicien / jour) pour placer la tâche" : "Glissez une étape entière ou une sous-étape sur un technicien et un jour, ou touchez-la puis touchez la case. Ensuite, le bouton binôme ajoute un 2e technicien"}</p>
        {pjs.length ? pjs.map(g => <div key={g.pj} style={{ borderTop: "1px solid " + T.line, padding: "6px 0" }}><div style={{ fontSize: FZF.sm }}><b style={{ fontFamily: T.fontMono }}>{g.pj}</b> <span style={muted}>{g.model}{g.serie ? " · S/N " + g.serie : ""} · {g.steps.length} étape(s)</span></div>
          {g.steps.map(b => { const k = b.sid + "_" + b.si, o = open.has(k), dS = { kind: "backlog", sid: b.sid, si: b.si, itemId: null };
            return <div key={k}><button type="button" aria-expanded={o} onClick={() => setOpen(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })} style={{ ...btn(), border: "none", width: "100%", justifyContent: "flex-start", padding: "0 4px" }}>
              <span aria-hidden="true" style={{ display: "inline-flex", transform: o ? "rotate(90deg)" : "none", transition: "transform var(--e-dur-fast,150ms)" }}><NavIcon name="caretRight" size={12} /></span><span style={{ flex: 1, textAlign: "left" }}>{b.si + 1}. {b.stepName}</span><span style={muted}>{b.items.length} · {hm(P.backlogStd(b))}</span></button>
              {o && <div style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 3 }}>
                <div {...dragOf(dS, g.pj + " · " + b.stepName)} aria-label={"Étape entière " + b.stepName} style={{ ...(dragOf(dS).style || {}), fontSize: 12, fontWeight: 600, borderRadius: 8, padding: "6px 8px", border: "1px solid " + (isSel(dS) ? T.navy900 : T.line), display: "flex", justifyContent: "space-between" }}>Étape entière<span>{hm(P.backlogStd(b))}</span></div>
                {b.items.map(i => { const d = { kind: "backlog", sid: b.sid, si: b.si, itemId: i.itemId }; return <div key={i.itemId} {...dragOf(d, g.pj + " · " + i.label)} aria-label={i.label} style={{ ...(dragOf(d).style || {}), fontSize: 12, borderRadius: 8, padding: "6px 8px", border: "1px solid " + (isSel(d) ? T.navy900 : T.line), display: "flex", justifyContent: "space-between", gap: 6 }}>{i.label}<span style={muted}>{i.std ? hm(i.std) : "≈ 30 min"}</span></div>; })}</div>}</div>; })}</div>)
          : <p style={muted}>{f ? "Aucun résultat" : "Tout est planifié"}</p>}</aside>}
      {phone ? <section aria-label="Planning du jour" style={{ flex: "1 1 100%", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <button type="button" aria-label="Jour précédent" onClick={() => stepDay(-1)} style={{ ...btn(), border: "none", minWidth: 44, minHeight: 44, justifyContent: "center" }}><NavIcon name="caretLeft" size={18} /></button>
          <div style={{ textAlign: "center" }}><b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: 18, textDecoration: dayK === tk ? "underline" : "none", textUnderlineOffset: 4 }}>{P.dayLbl(dayK)}</b>
            <div style={muted}>{[dayK === tk ? "aujourd'hui" : "", ferieName(new Date(dayK + "T12:00")) || ""].filter(Boolean).join(" · ") || "\u00a0"}</div></div>
          <button type="button" aria-label="Jour suivant" onClick={() => stepDay(1)} style={{ ...btn(), border: "none", minWidth: 44, minHeight: 44, justifyContent: "center" }}><NavIcon name="caretRight" size={18} /></button></div>
        {techs.length ? techs.map(tech => { const L = P.techLoad(tasks, tech, dayK), ts = tasks.filter(t => P.hasTech(t, tech) && t.date === dayK).sort((a, b) => (a.slot ?? 1e9) - (b.slot ?? 1e9)), fer = ferieName(new Date(dayK + "T12:00"));
          return <div key={tech} data-cell={JSON.stringify([tech, dayK])} onClick={e => { if (sel && canPlan && !e.target.closest("[role=button],button")) place(tech, dayK); }}
            style={{ ...card(), padding: "10px 12px", marginBottom: 8, outline: sel && canPlan ? "1px dashed " + T.info500 : "none", outlineOffset: -3, cursor: sel && canPlan ? "copy" : "default" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600 }}>{tech}</b>
              <span style={{ fontSize: 13, color: L > cap ? T.red600 : T.ink700 }}>{fer ? "férié" : ts.length ? hm(L) + " sur " + (team.capH || 7) + " h" + (L > cap ? " · surcharge" : "") : "libre"}</span></div>
            {!fer && ts.length > 0 && <div style={{ height: 4, background: T.surface, borderRadius: 2, marginTop: 6 }}><div style={{ height: "100%", width: Math.min(100, L / cap * 100) + "%", background: L > cap ? T.red600 : T.ink700, borderRadius: 2 }} /></div>}
            {ts.map(t => chip(t, tech))}
            {sel && canPlan && <div style={{ ...muted, marginTop: 6, color: T.info600 }}>Toucher la carte pour placer la tâche ici</div>}</div>; })
          : <p style={muted}>{canPlan ? "Commencez par définir l'équipe (⋯ › Équipe)" : "Aucun planning pour le moment"}</p>}
      </section>
      : <div style={{ ...card(), flex: "3 1 560px", overflowX: "auto", padding: 8 }}>
        <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 760, fontSize: FZF.sm, tableLayout: "fixed" }}><thead><tr><th style={{ width: 130, textAlign: "left", ...muted, padding: 6 }}>Technicien</th>
          {keys.map(k => { const fn = ferieName(new Date(k + "T12:00")); return <th key={k} style={{ textAlign: "left", padding: 6, fontSize: 12, fontWeight: 600, color: k === tk ? T.ink900 : T.ink700, textDecoration: k === tk ? "underline" : "none", textUnderlineOffset: 4, borderBottom: "1px solid " + T.line }}>{P.dayLbl(k)}{fn && <div style={{ ...muted, fontWeight: 400 }}>{fn}</div>}</th>; })}</tr></thead>
          <tbody>{techs.length ? techs.map(tech => <tr key={tech}><th style={{ textAlign: "left", verticalAlign: "top", padding: 6, borderTop: "1px solid " + T.line, fontWeight: 600 }}>
            <button type="button" onClick={() => setDlg({ k: "skills" })} aria-label={"Compétences de " + tech} title={"Compétences de " + tech + " : " + skills.map(s => s[1] + " " + P.LVL[P.skillLvl(team, tech, s[0])].toLowerCase()).join(", ")} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 600, color: T.ink900, textAlign: "left" }}>{tech}</button></th>
            {keys.map(k => { const L = P.techLoad(tasks, tech, k), ts = tasks.filter(t => P.hasTech(t, tech) && t.date === k).sort((a, b) => (a.slot ?? 1e9) - (b.slot ?? 1e9)), fer = ferieName(new Date(k + "T12:00"));
              return <td key={k} data-cell={JSON.stringify([tech, k])} onClick={e => { if (sel && canPlan && !e.target.closest("[role=button],button")) place(tech, k); }} style={{ verticalAlign: "top", padding: 6, borderTop: "1px solid " + T.line, borderLeft: "1px solid " + T.line, background: fer ? T.surface : "transparent", boxShadow: k === tk ? "inset 1px 0 0 " + T.ink900 + ", inset -1px 0 0 " + T.ink900 : "none", cursor: sel && canPlan ? "copy" : "default", outline: sel && canPlan ? "1px dashed " + T.info500 : "none", outlineOffset: -3 }}>
                {fer ? <div style={muted}>Jour férié</div> : <><div style={{ height: 4, background: T.surface, borderRadius: 2 }}><div style={{ height: "100%", width: Math.min(100, L / cap * 100) + "%", background: L > cap ? T.red600 : T.ink700, borderRadius: 2 }} /></div>
                  <div style={{ ...muted, fontSize: 12, color: L > cap ? T.red600 : T.ink500 }}>{hm(L)} sur {team.capH || 7} h{L > cap ? " · surcharge" : ""}</div></>}
                {ts.map(t => chip(t, tech))}</td>; })}</tr>)
            : <tr><td colSpan={6} style={{ padding: 16, ...muted }}>{canPlan ? "Commencez par définir l'équipe avec le bouton « Équipe »" : "Aucun planning pour le moment"}</td></tr>}</tbody></table></div>}</div>
    {ghost && <div aria-hidden="true" style={{ position: "fixed", left: ghost.x + 10, top: ghost.y + 10, zIndex: 90, pointerEvents: "none", background: T.navy900, color: T.onFill, borderRadius: 8, padding: "4px 8px", fontSize: 12, boxShadow: T.shadowCard }}>{ghost.label}</div>}
    {dlg && dlg.k === "team" && <TeamDialog team={team} sessions={sessions} onClose={() => setDlg(null)} onSave={async t => { await saveTeam(t); setDlg(null); ui.notify("Équipe enregistrée", "ok"); }} />}
    {dlg && dlg.k === "skills" && <Skills team={team} steps={stepNames} ref0={ref0} canPlan={canPlan} onSave={saveTeam} onClose={() => setDlg(null)} />}
    {dlg && dlg.k === "techs" && <TechsDialog task={dlg.t} team={team} tasks={tasks} onClose={() => setDlg(null)} onSave={async L => { await write(P.normTask({ ...dlg.t, techs: L })); setDlg(null); }} />}
    {dlg && dlg.k === "auto" && <AutoDialog R={dlg.R} label={"semaine du " + new Date(keys[0] + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} team={team} ref0={ref0} onApply={() => applyAuto(dlg.R)} onClose={() => setDlg(null)} />}
  </div>;
}
