// v541 : cadran « Objectifs de la semaine » (accueil) — voir src/atelierGoals.js
import React, { useState } from "react";
import { T, FZ, btn } from "../theme";
import { NavIcon, notify } from "./SharedUI";
import { useAtelierGoals, goalsOf, weekKey, prevWeekKey, GOALS_MAX, pjsOf, parsePjs, GOAL_TEAMS } from "../atelierGoals";
import { AF } from "../autoFocusOk";

const DAYS = ["", "lun.", "mar.", "mer.", "jeu.", "ven."];
const inp = () => ({ height: 32, border: "1px solid " + T.line, borderRadius: 8, padding: "0 8px", fontSize: FZ.sm, fontFamily: T.font, color: T.ink900, background: T.card, minWidth: 0, boxSizing: "border-box" });
export function AtelierGoalsBody({ canEdit, z }) {
  const [d, saveWeek] = useAtelierGoals(true), k = weekKey(), list = goalsOf(d, k), prev = goalsOf(d, prevWeekKey()).filter(x => !x.done);
  const [draft, setDraft] = useState(""), [pj, setPj] = useState(""), [due, setDue] = useState(""), [who, setWho] = useState("");
  if (d === undefined) return <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Chargement…</div>;
  const put = next => saveWeek(k, next);
  const add = () => { const t = draft.trim(); if (!t) return; put([...list, { id: "g" + Date.now().toString(36), t, pjs: parsePjs(pj), who: who.trim(), due, done: false }]); setDraft(""); setPj(""); setDue(""); setWho(""); };
  const remove = g => { put(list.filter(x => x.id !== g.id)); notify("Objectif retiré", "info", { label: "Annuler", onClick: () => saveWeek(k, list) }); };
  const done = list.filter(x => x.done).length, full = list.length >= GOALS_MAX;
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{list.length ? done + " sur " + list.length + " atteint" + (done > 1 ? "s" : "") : canEdit ? "Écrivez les objectifs de l'atelier pour cette semaine ; ils passent sur l'écran atelier" : "Pas d'objectif écrit cette semaine"}</div>
    {list.map(g => <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, borderTop: "1px solid " + T.line }}>
      <button type="button" disabled={!canEdit} title={canEdit ? undefined : "Seul le chef d'atelier coche les objectifs"} aria-pressed={!!g.done} aria-label={(g.done ? "Décocher : " : "Cocher : ") + g.t} onClick={() => put(list.map(x => x.id === g.id ? { ...x, done: !x.done } : x))}
        style={{ width: 24, height: 24, flex: "none", borderRadius: 6, cursor: canEdit ? "pointer" : "default", border: "2px solid " + (g.done ? T.emerald600 : T.ink300), background: g.done ? T.emerald600 : "transparent", color: T.onFill, display: "grid", placeItems: "center", padding: 0 }}>{g.done && <NavIcon name="check" size={14} />}</button>
      <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: g.done ? T.ink500 : T.ink900, textDecoration: g.done ? "line-through" : "none" }}>{g.t}</span>
      {g.who && <span style={{ fontSize: FZ.xs, color: T.ink700, background: T.surface, borderRadius: 999, padding: "1px 8px" }}>{g.who}</span>}
      {pjsOf(g).length > 0 && <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink700 }}>{pjsOf(g).map(x => "PJ" + x).join(" · ")}</span>}
      {g.due && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{DAYS[g.due] || g.due}</span>}
      {canEdit && <button type="button" onClick={() => remove(g)} aria-label={"Retirer : " + g.t} title="Retirer" style={{ ...btn("ghost", "sm"), width: 28, padding: 0 }}><NavIcon name="close" size={14} /></button>}
    </div>)}
    {canEdit && !full && z !== "s" && <form onSubmit={e => { e.preventDefault(); add(); }} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", paddingTop: 6, borderTop: "1px solid " + T.line }}>
      <input aria-label="Nouvel objectif" autoFocus={AF && !list.length} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Nouvel objectif" maxLength={90} style={{ ...inp(), flex: "3 1 180px" }} />
      <input aria-label="Qui : équipe ou personne (facultatif)" list="goal-teams" value={who} onChange={e => setWho(e.target.value)} placeholder="Qui" maxLength={40} style={{ ...inp(), width: 120 }} />
      <datalist id="goal-teams">{GOAL_TEAMS.map(x => <option key={x} value={x} />)}</datalist>
      <input aria-label="PJ, plusieurs séparés par une virgule (facultatif)" title="Plusieurs PJ : 512, 518" value={pj} onChange={e => setPj(e.target.value.replace(/[^\d,;\s-]/g, ""))} placeholder="PJ : 512, 518" style={{ ...inp(), width: 120 }} />
      <select aria-label="Pour quel jour" value={due} onChange={e => setDue(e.target.value)} style={{ ...inp(), width: 82 }}><option value="">jour</option>{DAYS.slice(1).map((l, i) => <option key={l} value={i + 1}>{l}</option>)}</select>
      <button type="submit" disabled={!draft.trim()} title={draft.trim() ? undefined : "Écrivez d'abord l'objectif"} style={btn("pri", "sm")}>Ajouter</button>
    </form>}
    {canEdit && full && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{GOALS_MAX} objectifs au plus par semaine</div>}
    {canEdit && !list.length && prev.length > 0 && <button type="button" onClick={() => put(prev.map(x => ({ ...x, id: "g" + Math.random().toString(36).slice(2, 8), done: false })))} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>Reprendre les {prev.length} non atteints de la semaine dernière</button>}
  </div>;
}
