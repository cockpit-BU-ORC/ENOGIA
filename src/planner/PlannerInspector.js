// v523 (prototype v523-planificateur.html, « GO » ; skills unslop + apple-design) : les informations de la tâche sélectionnée, à droite du Gantt,
// sans fenêtre — comme « Informations sur la tâche » de MS Project : dates calculées, durée, travail, « commencer au plus tôt le », ressource,
// liens (FS / SS / FF / SF + décalage) qu'on change ou retire. Tout passe par le moteur (annulable avec Ctrl + Z comme le reste).
import React, { useState } from "react";
import { T, btn } from "../theme";
import { nodeKey, splitKey, stepLabel, setStep, setWork, stepWork, updateLink, removeLink, LINK_TYPES, STEP_IS_MS } from "./engine";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "—");
function Num({ value, onSave, label, ro, suffix, step }) {
  const [v, setV] = useState(value == null ? "" : String(value)), [last, setLast] = useState(value);
  if (value !== last) { setLast(value); setV(value == null ? "" : String(value)); }
  return <span style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="number" min={0} step={step || undefined} value={v} readOnly={ro} aria-label={label} onChange={e => setV(e.target.value)}
    onBlur={() => { if (v !== String(value == null ? "" : value)) onSave(v === "" ? null : Number(v)); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setV(value == null ? "" : String(value)); e.currentTarget.blur(); } }}
    className="pg-ins-in" />{suffix && <span style={{ color: T.ink500, fontSize: 12 }}>{suffix}</span>}</span>;
}
export function PlannerInspector({ plan, sched, sel, readOnly, apply, onClose, onAddTask }) {
  const p = plan.pjs.find(x => x.pj === sel.pj); if (!p) return null;
  const step = sel.step, st = step && p.steps[step], n = step && sched.nodes[nodeKey(p.pj, step)], ms = step && !!STEP_IS_MS[step];
  const key = step && nodeKey(p.pj, step), L = (plan.links || []);
  const pred = key ? L.filter(l => l.to === key) : [], succ = key ? L.filter(l => l.from === key) : [];
  const nameOf = k => { const x = splitKey(k), q = plan.pjs.find(y => y.pj === x.pj); return (x.pj === p.pj ? "" : x.pj + " · ") + (q ? stepLabel(q, x.step) : x.step); };
  const lab = { display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: T.ink500 };
  const val = { height: 32, borderRadius: 9, background: T.card, boxShadow: "0 0 0 1px " + T.line, display: "flex", alignItems: "center", padding: "0 9px", color: T.ink900, fontSize: 13, fontVariantNumeric: "tabular-nums" };
  const link = (l, dir) => <div key={l.id} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "6px 8px", borderRadius: 10, background: T.card, boxShadow: "0 0 0 1px " + T.line }}>
    <select value={l.type || "FS"} disabled={readOnly} aria-label="Type de lien" onChange={e => apply(updateLink(plan, l.id, { type: e.target.value }))} className="pg-ins-in" style={{ width: 62, fontFamily: T.fontMono, fontSize: 12 }}>{LINK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select>
    <span style={{ minWidth: 0 }}>{dir === "in" ? "après " : "avant "}{nameOf(dir === "in" ? l.from : l.to)}<span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: T.ink500 }}>décalage <Num value={l.lag || 0} ro={readOnly} label="Décalage du lien en jours" onSave={v => apply(updateLink(plan, l.id, { lag: v || 0 }))} suffix="j" /></span></span>
    {!readOnly && <button type="button" onClick={() => apply(removeLink(plan, l.id))} aria-label={"Retirer le lien avec " + nameOf(dir === "in" ? l.from : l.to)} style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minHeight: 28, minWidth: 28 }}>✕</button>}</div>;
  return <aside className="pg-ins" aria-label={"Informations : " + p.pj + (step ? " · " + stepLabel(p, step) : "")}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 13, padding: "2px 7px", borderRadius: 4, background: T.surfaceAlt }}>{p.pj}</b>
      <span style={{ color: T.ink500, fontSize: 12, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.nomProjet || p.gamme || ""}</span>
      <button type="button" onClick={onClose} aria-label="Fermer les informations" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minHeight: 28, minWidth: 28 }}>✕</button></div>
    {!step ? <><h3 className="pg-ins-h">{p.pj}</h3><p style={{ margin: 0, fontSize: 12.5, color: T.ink500, lineHeight: 1.45 }}>Cliquez une tâche du PJ (ou dépliez-le ▸) pour voir ses dates, sa durée, son travail et ses liens.</p>
      {!readOnly && <button type="button" style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }} onClick={() => onAddTask(p.pj)}>＋ Tâche</button>}</>
    : <><h3 className="pg-ins-h">{stepLabel(p, step)}</h3>
      <div className="pg-ins-g"><b>Dates</b><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <label style={lab}>Début<span style={val}>{fd(n && n.start)}</span></label><label style={lab}>Fin<span style={val}>{fd(n && n.finish)}</span></label>
        {!ms && <label style={lab}>Durée<Num value={st && st.dur} ro={readOnly} label="Durée en jours ouvrés" onSave={v => apply(setStep(plan, p.pj, step, { dur: Math.max(0.5, Math.round((Number(v) || 1) * 2) / 2) }))} suffix="j ouvrés" step={0.5} /></label>}
        {!ms && <label style={lab}>Travail<Num value={stepWork(p, step)} ro={readOnly} label="Travail en heures" onSave={v => apply(setWork(plan, p.pj, step, v))} suffix="h" /></label>}</div>
        <label style={lab}>Commencer au plus tôt le<input type="date" className="pg-ins-in" readOnly={readOnly} value={(st && st.snet) || ""} onChange={e => apply(setStep(plan, p.pj, step, { snet: e.target.value || null }))} aria-label="Commencer au plus tôt le" /></label></div>
      <div className="pg-ins-g"><b>Liens</b>{pred.map(l => link(l, "in"))}{succ.map(l => link(l, "out"))}
        {!pred.length && !succ.length && <span style={{ fontSize: 12.5, color: T.ink500 }}>Aucun lien</span>}
        <span style={{ fontSize: 12, color: T.ink500 }}>Pour lier : tirez le rond au bout de la barre vers une autre tâche</span></div>
      {st && st.res && <div className="pg-ins-g"><b>Ressource</b><span style={val}>{st.res === "atelier" ? "Atelier" : st.res === "testeur" ? "Testeur (à désigner)" : st.res}{step === "tests" ? " · banc " + (Number(st.banc) === 2 ? 2 : 1) : ""}</span></div>}
      {!readOnly && <button type="button" style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }} onClick={() => onAddTask(p.pj)}>＋ Tâche dans {p.pj}</button>}</>}
  </aside>;
}
