// v326 — page SAV / MES (demandes D1 à D6, maquette maquettes-design/v325-sav-mes.html validée : « Go tout faire »).
// Le Cockpit est l'outil du SAV (pas d'import) : Tickets · Interventions · Planning des équipes · Parc.
// Droits : level « w » / « a » = équipe SAV (tout modifier) ; « r » = lecture (chefs de projet, direction) + demander une intervention
// sur un jour libre, dans une vue du planning sur UNE seule ligne (demandé : « la vue chef de projet doit être une seule ligne »).
// Coûts des interventions visibles seulement si canCost (équipe SAV, direction, propriétaire).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { mapPoints, parseSavHistory, historyPlan } from "../savImport";
import { restorePlan, cleanMerge } from "../savRestore";
import { DOC_PFX } from "../appDocs";
import { doc as fsDoc, getDocFromServer } from "firebase/firestore";
import { db } from "../firebase";
import { usePointerDnD } from "../pointerDrag";
import { glassPanel, T, FZ, btn, buildPalette, getThemeId, inkOn, isDarkMode } from "../theme";
import { getPjMeta, Avatar } from "../pjMeta";
import { LeadChip, DateChip, IconChip } from "./leadChips"; // v496
import { PlanSwitch } from "./PlanSwitch";
import { Chip, NavIcon, Panel, Pill, Btn, Segmented, PjPlate, tableTh, tableTd, EmptyState, PageHead, useSheetJS, SortTh, useSort, notify, chipStyle, linkBtn, HowTo, IconBtn } from "./SharedUI";
import { loadLeaflet } from "../leafletLoad";
import { stageSoft } from "../theme";
import { askConfirm } from "../confirm";
import { smooth } from "../scrollMode";
import { burstAt, stampOn, checkOn, savedAt } from "../validateFx"; // v720 : animations reprises d’Onboarding RH
import { ticketChoices, linkProblem, sameProject, TICKET_TYPES, typeOf, flowOf, PRIOS, DEFAULT_PRIO, prioOf, prioRank, ORIGINS, INTER_TYPES, INTER_STATUS, PREP_ITEMS, CLO_ITEMS, COST_FIELDS, CONTRACTS, DEM_STATUS,
  nextTicketId, nextInterId, isClosed, ticketAge, interCost, interTeam, interDays, planBars, dayLoad, workDaysFrom, mondayOf,
  acceptDemande, weekDays, slotDays, availTechs, unavailableWhy, setAbsence, resaOf, lockUntil, demandeCheck, techClashes, clashSet, offTeam, savMatch, parcOf, savKpis, savStats, fournTypesOf, fournLabel, addStepNote, delStepNote, changeOf, askChange, answerChange, canonOf, dedupeNames, normInters, interDates, ticketUpdated, ticketInters, staleTicketLinks, planDays, unassigned, setTicketTypes, validTypes, DEFAULT_TICKET_TYPES } from "../savModel";
import { machinesOf } from "../turbineNeeds";
import { elementsOf } from "../passport";
import { lazyPage } from "../chunkReload";
import { MoreMenu } from "./MoreMenu";
import { useIsPhone } from "../useIsPhone"; // v840 : planning en liste et tickets en cartes au téléphone
import { SHEET_FIELDS, sheetHtml, sheetFilled } from "../savSheet"; // v697 : feuillet d'intervention

const iso = d => { const x = new Date(d); return isNaN(x) ? "" : x.toISOString().slice(0, 10); };
const todayIso = () => iso(new Date());
// v771 (audit SAV, point 7) : dates en mots (« 9 déc. », « mar. 15 déc. »), l'année seulement si ce n'est pas l'année en cours
const dOf = s => new Date(String(s).slice(0, 10) + "T12:00:00");
const fd = s => { if (!s) return "—"; const d = dOf(s); if (isNaN(d)) return "—"; return d.toLocaleDateString("fr-FR", d.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }); };
const fdd = s => { if (!s) return "—"; const d = dOf(s); if (isNaN(d)) return "—"; return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); };
const fspan = (a, b) => { if (!a) return "à planifier"; if (!b || a === b) return "le " + fd(a); const A = dOf(a), B = dOf(b); return A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear() ? "du " + A.getDate() + " au " + fd(b) : "du " + fd(a) + " au " + fd(b); };
// v771 (audit SAV, points 12 et 15) : le mode d'emploi d'une vue se replie dans « Comment faire ? »
const eur = v => (v ? Math.round(v).toLocaleString("fr-FR") + " €" : "—");
const TYPE_TONE = { cur: "bad", prev: "ok", mes: "info", dev: "neutral", qtech: "violet", qcom: "violet", audit: "accent", diag: "warn", autre: "neutral" };
// v771 (audit SAV, point 8) : une seule forme de pastille — point + mot ; la priorité porte seule la couleur (P1 losange rouge, P2 point ambre, P3 à P5 gris), le type s'écrit en gris
const PrioPill = ({ p, children }) => <Pill tone={p === "P1" ? "bad" : "info"} ink={p === "P1" ? undefined : p === "P2" ? T.amber500 : T.ink300} emo={false}>{children || p}</Pill>;
const TypePill = ({ type }) => <Pill tone="info" ink={T.ink300} emo={false}>{typeOf(type)[1]}</Pill>;
const ST_TONE = { "À planifier": "warn", Planifiée: "info", "En cours": "accent", Réalisée: "ok", Validée: "ok", "Non validée": "bad", Annulée: "muted" };
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, get color() { return T.ink500; }, fontWeight: 600, minWidth: 0  }; // v346 : accesseurs (suivent le clair / sombre)
const inp = () => ({ minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box", width: "100%" });
const SUBS = [["tickets", "Tickets"], ["inters", "Interventions"], ["planning", "Planning des équipes"], ["dispo", "Disponibilités"], ["parc", "Parc"], ["kpi", "KPI"], ["competences", "Compétences"]];
const SavSkills = lazyPage(() => import("./SavSkillsPage")); // v412 : Compétences SAV en page du site (plus de cadre)
const DESC = { dispo: "Qui compte dans les ressources, jours off et congés : le planning des chefs de projet en tient compte tout de suite", tickets: "Le ticket est la demande (le problème à régler) ; une intervention est un déplacement sur site pour le traiter", inters: "Interventions sur site : équipe, dates, préparation, clôture et coûts",
  planning: "Qui est où, à la semaine ou au mois ; demandes d'intervention des chefs de projet", parc: "Machines en service, fournitures ENOGIA, contrats de maintenance et tickets ouverts", kpi: "Affectation de l'équipe, interventions, tickets et coûts sur 12 mois glissants" };

// v332 (demandé : « filtrer par colonne en appuyant sur le nom de la colonne : un clic dans un sens, encore un clic dans l'autre ») : tri des tableaux
const T_SORT = { id: t => t.id, pj: t => t.pj || "", type: t => typeOf(t.type)[1], prio: t => prioRank(t), step: t => (t.step || 0) / Math.max(1, flowOf(t.type).length - 1), resp: t => t.resp || null, age: t => ticketAge(t), upd: t => ticketUpdated(t) || null };
const I_SORT = { id: i => i.id, pj: i => i.pj || "", obj: i => i.obj || null, type: i => i.type || null, team: i => i.resp || null, date: i => i.a || null, prep: i => (i.prep || []).length, clo: i => (i.clo || []).length, st: i => INTER_STATUS.indexOf(i.st), cost: i => interCost(i) };
const P_SORT = { pj: p => p.pj, pays: p => p.info.ville || p.pays || null, orc: p => p.gammes.join(", ") || null, fourn: p => fournLabel(p.info.fourn) || null, mes: p => p.info.mes || p.depart || null, app: p => p.info.application || null, ctr: p => (p.info.contrat && p.info.contrat !== "Sans contrat" ? p.info.contrat : null), prev: p => p.info.preventive || null, open: p => p.ouverts };
// v593 (demandé : « mets les filtres de colonne sur les autres tableaux ») : fc / filt = colonnes qui ont aussi un filtre (ColFilter)
const SortHead = ({ cols, sort, onSort, fc, filt }) => <thead><tr>{cols.map(([c, l, n]) => (fc && filt && filt[c]
  ? <FilterTh key={c} col={c} label={l} num={n} fc={fc} sort={sort} onSort={onSort} />
  : <SortTh key={c} col={c} label={l} num={n} sort={sort} onSort={onSort} title={"Trier par « " + l + " » (encore un clic : l'autre sens)"} />))}</tr></thead>;
const T_FILT = { pj: t => t.pj, type: t => typeOf(t.type)[1], prio: t => prioOf(t), step: t => flowOf(t.type)[t.step || 0], resp: t => t.resp };
const I_FILT = { pj: i => i.pj, obj: i => i.obj, type: i => i.type, team: i => i.resp, st: i => i.st };
const P_FILT = { pays: p => p.pays, orc: p => p.gammes, fourn: p => (Array.isArray(p.info.fourn) ? p.info.fourn : []).map(f => f.type), app: p => p.info.application, ctr: p => p.info.contrat || "Sans contrat" };
// v771 (audit SAV, point 2 ; règle V726) : chiffre clé sans rond d'icône — libellé gris au-dessus, chiffre, une ligne qui dit quoi faire ; rouge seulement pour « mauvais »
function Kpi({ l, v, tone, sub }) {
  return <div className="e-sav-kpi" style={{ padding: "12px 16px", minWidth: 0, background: T.card }}>
    <div style={{ fontSize: 12, color: T.ink500 }}>{l}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 26, lineHeight: 1.15, letterSpacing: "-0.02em", fontWeight: 500, fontVariantNumeric: "tabular-nums", color: tone === "bad" && v ? T.red600 : T.ink900 }}>{v == null ? "—" : v}</div>
    {sub && <div style={{ fontSize: 12, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
  </div>;
}
// v328 (demandé : « la gestion des étapes n'est pas claire sur le ticket ») : frise des étapes toujours visible ; l'équipe SAV clique une étape
// pour y placer le ticket ; « Passer à … » nomme l'étape suivante.
// v332 (demandé : « à chaque étape, pouvoir mettre un commentaire ») : bouton bulle + nombre sur chaque étape ; l'étape dépliée montre
// ses commentaires (auteur, date) et un champ pour en ajouter (équipe SAV) ; ticket.stepNotes[n° d'étape].
function StepNotes({ notes, canEdit, me, isAdmin, onAdd, onDel }) {
  const [txt, setTxt] = useState("");
  return <div style={{ margin: "2px 0 6px 36px", display: "flex", flexDirection: "column", gap: 6 }}>
    {notes.length === 0 && !canEdit && <div style={{ fontSize: 12, color: T.ink500 }}>Aucun commentaire sur cette étape</div>}
    {notes.map((n, k) => <div key={k} style={{ fontSize: FZ.sm, color: T.ink900, background: T.surface, borderRadius: 8, padding: "6px 8px", display: "flex", gap: 8, alignItems: "flex-start" }}>
      <div style={{ flex: 1, minWidth: 0 }}><div data-no-i18n="1" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{n.t}</div><div style={{ fontSize: 12, color: T.ink500 }}>{n.by || "—"} · {n.at ? new Date(n.at).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" }) : ""}</div></div>
      {canEdit && (isAdmin || (n.by && n.by === me)) && <button type="button" onClick={() => onDel(k)} aria-label="Supprimer ce commentaire" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minWidth: 24, minHeight: 24, display: "inline-grid", placeItems: "center" }}><NavIcon name="close" size={13} /></button>}</div>)}
    {canEdit && <div style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
      <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={1} placeholder="Commentaire sur cette étape" aria-label="Commentaire sur cette étape" onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && txt.trim()) { e.preventDefault(); onAdd(txt); setTxt(""); } }} style={{ ...inp(), padding: "6px 8px", minHeight: 32, resize: "vertical", flex: 1 }} />
      <Btn size="sm" disabled={!txt.trim()} onClick={() => { onAdd(txt); setTxt(""); }}>Ajouter</Btn></div>}
  </div>;
}
function StepFlow({ t, canEdit, onSet, onNotes, me, isAdmin }) {
  const F = flowOf(t.type), cur = Math.min(t.step || 0, F.length - 1), closed = isClosed(t), SN = t.stepNotes || {};
  const [openN, setOpenN] = useState(() => new Set([cur]));
  const tog = i => setOpenN(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <ol aria-label={"Étapes du ticket (" + typeOf(t.type)[1] + ")"} style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 4 }}>
      {F.map((x, i) => { const done = i < cur || (closed && i === cur), now = i === cur && !closed, nn = (SN[i] || []).length, op = openN.has(i);
        return <li key={x}><div className="e-act-scope" style={{ display: "flex", gap: 4, alignItems: "center" }}><button type="button" disabled={!canEdit || i === cur} onClick={() => onSet(i)} aria-current={now ? "step" : undefined} title={canEdit && i !== cur ? "Placer le ticket à cette étape" : undefined}
          style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0, minHeight: 30, padding: "0 8px", borderRadius: 0, border: "none", boxShadow: now ? "inset 3px 0 0 " + T.ink900 : "none", background: "transparent", color: now ? T.ink900 : done ? T.ink500 : T.ink700, fontSize: FZ.sm, fontWeight: now ? 600 : 500, textAlign: "left", cursor: canEdit && i !== cur ? "pointer" : "default", fontFamily: T.font }}>
          <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, borderRadius: "50%", boxSizing: "border-box", display: "inline-grid", placeItems: "center", fontSize: 12, fontWeight: 500, background: done ? T.ink900 : "transparent", border: done ? "none" : (now ? "2px solid " + T.ink900 : "1px solid " + T.ink300), color: done ? inkOn(T.ink900) : now ? T.ink900 : T.ink500 }}>{done ? "✓" : i + 1}</span>
          <span style={{ flex: 1 }}>{x}</span>{now && <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500 }}>en cours</span>}</button>
          {/* v771 (point 9) : la bulle n'apparaît que s'il y a des commentaires (avec leur nombre) ; sinon « Commenter » au survol, au clavier, au doigt */}
          {(canEdit || nn > 0) && <button type="button" className={nn || op ? undefined : "e-act"} onClick={() => tog(i)} aria-expanded={op} aria-label={(nn ? nn + " commentaire" + (nn > 1 ? "s" : "") : "Commenter") + " · " + x} title={nn ? nn + " commentaire" + (nn > 1 ? "s" : "") : "Commenter cette étape"}
            style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: 28, padding: "0 6px", justifyContent: "center", borderRadius: 8, border: "none", background: op ? T.surface : "transparent", color: nn ? T.ink700 : T.ink500, cursor: "pointer", fontSize: 12, fontWeight: 500, fontFamily: T.font, whiteSpace: "nowrap" }}>
            {nn > 0 ? <><NavIcon name="comments" size={14} /><span style={{ fontVariantNumeric: "tabular-nums" }}>{nn}</span></> : "Commenter"}</button>}</div>
          {op && <StepNotes notes={SN[i] || []} canEdit={canEdit && !!onNotes} me={me} isAdmin={isAdmin} onAdd={txt => onNotes(addStepNote(t, i, txt, me))} onDel={k => onNotes(delStepNote(t, i, k))} />}</li>; })}
    </ol>
    {canEdit && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {!closed && <Btn v="pri" size="sm" style={{ whiteSpace: "normal", height: "auto", minHeight: 28, maxWidth: "100%", textAlign: "left", padding: "6px 12px" }} onClick={e => { const b = e.currentTarget; if (cur + 1 >= F.length - 1) { burstAt(b); stampOn(b.closest("[role=dialog]") || b, "CLOS"); } else checkOn(b); onSet(cur + 1); }}>{cur + 1 >= F.length - 1 ? "Clore le ticket" : "Passer à : " + F[cur + 1]}</Btn>}
      {cur > 0 && <Btn v="ghost" size="sm" onClick={() => onSet(cur - 1)}>← Revenir à l'étape {cur}</Btn>}
      {closed && <Btn size="sm" onClick={() => onSet(F.length - 2)}>Rouvrir le ticket</Btn>}</div>}
  </div>;
}
function Steps({ t }) {
  const F = flowOf(t.type), s = t.step || 0;
  return <span aria-label={"Étape " + (s + 1) + " sur " + F.length + " : " + F[s]} style={{ display: "inline-flex", gap: 2, width: 110, marginTop: 4 }}>
    {F.map((_, i) => <i key={i} style={{ flex: 1, height: 6, borderRadius: 4, background: i <= s ? T.ink700 : T.surfaceAlt }} />)}</span>;
}
function Modal({ title, onClose, children, width = 640 }) {
  return <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,14,22,.45)", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", placeItems: "center", padding: 16 }}>{/* v853 : la colonne de la grille ne s’élargit plus au contenu (fenêtre de 592 px sur un écran de 375) */}
    <div role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") onClose(); }}
      style={{ width: typeof width === "number" ? width + 32 : width, maxWidth: "100%", boxSizing: "border-box", maxHeight: "90dvh", overflowY: "auto", ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900, flex: 1 }}>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn("ghost", "sm") }}><NavIcon name="close" size={16} /></button></div>
      {children}
    </div></div>;
}
// v327 (demandé : « préparation, clôture, pièces de rechange… pas dans le ticket mais en listes déroulantes après la création ») : section repliée
// v401 (demandé : « MES et SAV → passeport ») : pièces changées pendant l'intervention — une fois l'intervention réalisée,
// elles deviennent la valeur réelle de l'élément dans le passeport de la machine (passportLive.js, lecture seule ; rien n'est écrit ailleurs)
function PassChanges({ value, onChange, disabled }) {
  const els = elementsOf({}).filter(e => e.group !== "Tests" && e.group !== "MES et SAV");
  const set = (k, patch) => onChange(value.map((c, j) => (j === k ? { ...c, ...patch } : c)));
  const cell = { padding: "4px 8px", minHeight: 32, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box" };
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={{ fontSize: 12, color: T.ink500 }}>Une fois l'intervention réalisée, chaque pièce devient la valeur réelle de la machine dans son passeport (l'ancienne reste dans l'historique de l'intervention).</span>
    {value.map((c, k) => <div key={k} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <select value={c.el || ""} onChange={e => set(k, { el: e.target.value })} disabled={disabled} aria-label={"Élément du passeport, pièce " + (k + 1)} style={{ ...cell, minWidth: 200 }}><option value="">Élément…</option>{els.map(e => <option key={e.id} value={e.id}>{e.group} · {e.label}</option>)}</select>
      <input value={c.v || ""} onChange={e => set(k, { v: e.target.value })} disabled={disabled} placeholder="Nouvelle pièce (réf., S/N)" aria-label={"Nouvelle pièce " + (k + 1)} style={{ ...cell, flex: "1 1 160px" }} />
      <input value={c.note || ""} onChange={e => set(k, { note: e.target.value })} disabled={disabled} placeholder="Note (ancienne pièce…)" aria-label={"Note " + (k + 1)} style={{ ...cell, flex: "1 1 160px" }} />
      {!disabled && <button type="button" onClick={() => onChange(value.filter((_, j) => j !== k))} aria-label={"Retirer la pièce " + (k + 1)} style={{ ...btn("ghost", "sm") }}>Retirer</button>}
    </div>)}
    {!disabled && <button type="button" onClick={() => onChange([...value, { el: "", v: "", note: "" }])} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>＋ Pièce changée</button>}
  </div>;
}
function Fold({ title, info, open: open0 = false, children }) {
  const [open, setOpen] = useState(open0);
  return <div style={{ border: "1px solid " + T.line, borderRadius: 8, overflow: "hidden" }}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 36, padding: "0 10px", border: "none", background: T.surface, color: T.ink900, cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>
      <span aria-hidden="true" style={{ fontSize: 12, color: T.ink500, transform: open ? "rotate(90deg)" : "none", transition: "transform var(--e-dur-micro)" }}>▶</span><span style={{ flex: 1 }}>{title}</span>{info != null && <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500 }}>{info}</span>}</button>
    {open && <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 10 }}>{children}</div>}
  </div>;
}
// v335 (demandé : « pouvoir rajouter un PJ qui n'est pas encore créé ; en réalité les PJ seront déjà dans l'ordo ») : choisir dans la liste
// ou taper un numéro (mis en majuscules) ; un PJ inconnu est signalé, il rejoindra le planning quand il sera créé dans l'ordo.
function PjInput({ value, onChange, pjList, nomOf, disabled, id }) {
  const v = value || "", known = !v || pjList.includes(v);
  return <><input list={id} value={v} onChange={e => onChange(e.target.value.toUpperCase().replace(/\s+/g, ""))} disabled={disabled} placeholder="PJ… (liste ou nouveau n°)" aria-label="PJ" style={inp()} />
    <datalist id={id}>{pjList.map(p => <option key={p} value={p}>{nomOf(p) || ""}</option>)}</datalist>
    {v && <span style={{ fontSize: 12, fontWeight: 500, color: known ? T.ink500 : T.amber600 }}>{known ? nomOf(v) || "" : "PJ pas encore dans l'ordo : gardé tel quel"}</span>}</>;
}
const Field = ({ l, children, span }) => <label style={{ ...lab, gridColumn: span ? "1 / -1" : undefined }}>{l}{children}</label>;
const grid2 = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 };
function Checks({ items, value, onChange, disabled }) {
  const on = new Set(value || []);
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{items.map(x => { const v = on.has(x);
    return <button key={x} type="button" disabled={disabled} aria-pressed={v} onClick={() => { const n = new Set(on); if (v) n.delete(x); else n.add(x); onChange(items.filter(y => n.has(y))); }}
      style={{ ...chipStyle(v), cursor: disabled ? "default" : "pointer" }}>{v ? "✓ " : ""}{x}</button>; })}</div>;
}

export function SavPage({ turbReqs, onOpenTurb, onSetAlloc, doc, dem, api, demApi, rows, level = "r", canCost, me, myName, myPjs, team, isTeam, sub: subP, onSub, allowSubs, onOpenPj, onOpenPass, focusPj, skills }) {
  const canEdit = level === "w" || level === "a", isAdmin = level === "a";
  const D = doc || {}, tickets = D.tickets || {}, demandes = (dem && dem.items) || {};
  setTicketTypes(D.ticketTypes); // v697 : types de ticket réglés par le SAV (lien vivant de savFlow)
  // v697 (retours du SAV : « éviter les doublons de nom, ex. Mrakic et MRAKIC ») : équipe dédoublonnée, interventions lues avec les noms de l'équipe
  const techs = useMemo(() => dedupeNames((Array.isArray(D.techs) && D.techs.length ? D.techs : team) || []), [D.techs, team]);
  const inters = useMemo(() => normInters(D.inters || {}, canonOf(techs)), [D.inters, techs]);
  // v849 (demandé : « les équipes SAV/MES doivent avoir accès au planning des équipes ») : un membre de l'équipe (rôle SAV / MES ou nom dans
  // l'équipe) voit le planning de l'équipe même en Lecture ; seuls Modifier et Admin déplacent les interventions
  const teamView = !!isTeam || techs.some(n => String(n).toLowerCase() === String(myName || "").toLowerCase());
  const subs = SUBS.filter(([id]) => (!allowSubs || allowSubs.includes(id)) && (id !== "dispo" || canEdit));
  const [sub0, setSub0] = useState(subs[0] ? subs[0][0] : "tickets");
  const sub = subs.some(([id]) => id === subP) ? subP : subs.some(([id]) => id === sub0) ? sub0 : (subs[0] || ["tickets"])[0];
  const go = id => (onSub ? onSub(id) : setSub0(id));
  const metaOf = r => getPjMeta(r.pj, r);
  const pjList = useMemo(() => [...new Set([...(rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => r.pj), ...Object.keys(D.parc || {})])].sort((a, b) => a.localeCompare(b, "fr", { numeric: true })), [rows, D.parc]);
  const nomOf = pj => { const r = (rows || []).find(x => x.pj === pj); return r ? getPjMeta(pj, r).nomProjet || "" : ((D.parc || {})[pj] || {}).nom || ""; };
  const k = savKpis(D, dem);
  // v424 (demandé : « une demande de 5 jours dont les 2 derniers sont complets ne peut pas être validée : refus automatique avec l'explication ») :
  // chaque jour ouvré demandé doit avoir au moins une personne libre (ni complet, ni réservation fermée)
  const checkDem = (date, n) => demandeCheck({ inters, techs, demandes, dispo: D.dispo || {}, resa: resaOf(D), date, n, today: todayIso() });
  const [ticketDlg, setTicketDlg] = useState(null), [interDlg, setInterDlg] = useState(null), [parcDlg, setParcDlg] = useState(null), [demDlg, setDemDlg] = useState(null), [chgDlg, setChgDlg] = useState(null), [teamDlg, setTeamDlg] = useState(false), [typesDlg, setTypesDlg] = useState(false), [tkTypesDlg, setTkTypesDlg] = useState(false);
  const stampT = t => ({ ...t, upd: new Date().toISOString() }); // v697 : date de dernière mise à jour du ticket (colonne « Mis à jour »)

  const saveTicket = async (id, t) => { const nid = id || nextTicketId(tickets); if (await api.put("tickets", nid, stampT(t))) setTicketDlg(null); return nid; };
  // v425 : la même personne ne peut pas être sur 2 interventions en même temps
  const clashMsg = L => L.map(c => c.name + " est déjà sur " + c.id + (c.pj ? " (" + c.pj + ")" : "") + " du " + fd(c.a) + " au " + fd(c.b)).join(" ; ");
  const saveInter = async (id, i) => {
    // v697 (retours du SAV : « override ressource déjà attribuée ») : une personne déjà prise ailleurs se force après confirmation
    const cl = techClashes(inters, id, i); if (cl.length && !(await askConfirm({ title: "Affecter quand même ?", message: clashMsg(cl) + ". L'intervention est enregistrée avec ce conflit (barre en rouge sur le planning).", confirmLabel: "Affecter quand même" }))) return;
    const bad = linkProblem(tickets, i.pj, i.tk); if (bad) { notify(bad, "error"); return; } // v805 : garde-fou
    const nid = id || nextInterId(inters);
    if (!(await api.put("inters", nid, i))) return;
    for (const [tid, t] of staleTicketLinks(tickets, nid, i.tk)) await api.put("tickets", tid, t); // v697 : changement de ticket → retirée de l'ancien
    if (i.tk && tickets[i.tk] && !(tickets[i.tk].inters || []).includes(nid)) await api.put("tickets", i.tk, { ...tickets[i.tk], inters: [...(tickets[i.tk].inters || []), nid] });
    setInterDlg(null);
  };

  // v697 (retours du SAV : « récupérer les interventions supprimées ») : une intervention supprimée part dans la corbeille (planning/sav.trash) et se restaure
  const restore = async id => { const x = (D.trash || {})[id]; if (!x) return; if (inters[id]) { notify("Une intervention " + id + " existe déjà", "error"); return; } const { delAt, delBy, ...i } = x;
    if (await api.put("inters", id, i)) { await api.del("trash", id); notify("Intervention " + id + " restaurée", "ok"); } };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, fontFamily: T.font }}>
    {/* v328 (demandé : « le nom SAV / MES doit être pareil que sur les autres pages ») : même en-tête que Tests, Planning… */}
    <PageHead title="SAV / MES" sub={DESC[sub] + (!canEdit ? " · lecture seule" : "")} accent={stageSoft().depart.solid} style={{ marginBottom: 0 }}
      right={subs.length > 1 ? <PlanSwitch label="Sous-pages : SAV / MES" value={sub} onGo={go} tools={[]} views={subs.map(([id, l]) => ({ id, l, badge: id === "planning" && canEdit ? k.demandes : id === "inters" && canEdit ? k.toPlan : 0, badgeBad: id === "planning" }))} /> : undefined} />
    {/* v328 (demandé : « les demandes de ticket / intervention vers la gauche ») */}
    {/* v771 (audit SAV, point 14) : « ＋ Nouveau ticket », « ＋ Intervention sur site », « ＋ Projet du parc » vont dans l'en-tête de leur tableau ; ici, seulement les outils d'admin */}
    {/* v803 (demandé : « supprimer et / ou masquer en prod les boutons » de reprise) : seulement en bêta */}
    {!!DOC_PFX && isAdmin && api.merge && (sub === "tickets" || sub === "inters" || sub === "parc") && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <HistoryImport doc={D} api={api} /><BackupRestore doc={D} api={api} />
    </div>}

    {/* v771 (audit SAV, point 2, choix A) : chiffres clés seulement sur Tickets, en une bande (filets entre les chiffres) */}
    {sub === "tickets" && <div className="e-sav-kband" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 1, background: T.line, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
      <Kpi l="Tickets ouverts" v={k.open} sub={k.open ? "à suivre dans la liste" : "rien en cours"} /><Kpi l="Priorité P1 ou P2" v={k.high} tone={k.high ? "bad" : null} sub={k.high ? "à traiter d'abord" : "aucune urgence"} />
      <Kpi l="Interventions à planifier" v={k.toPlan} sub={k.toPlan ? "dans Planning des équipes" : "tout est planifié"} />
      {canEdit ? <Kpi l="Demandes des chefs de projet" v={k.demandes} sub={k.demandes ? "à accepter dans Planning" : "aucune en attente"} /> : <Kpi l="Délai moyen de traitement" v={k.avgDays == null ? null : k.avgDays + " j"} />}
      {canCost ? <Kpi l="Coût des interventions" v={eur(k.monthCost)} sub={new Date().toLocaleDateString("fr-FR", { month: "long" })} /> : <Kpi l="Satisfaction client" v={k.satisf == null ? null : String(k.satisf).replace(".", ",") + " / 5"} />}
      {/* v771 (point 2) : au téléphone, deux chiffres et une ligne pour le reste */}
      <div className="e-sav-kline" style={{ gridColumn: "1 / -1", background: T.card, padding: "0 16px 10px", fontSize: 12, color: T.ink500 }}>{[k.toPlan + " intervention" + (k.toPlan > 1 ? "s" : "") + " à planifier", canEdit ? k.demandes + " demande" + (k.demandes > 1 ? "s" : "") + " de chef de projet" : null, canCost ? eur(k.monthCost) + " ce mois-ci" : null].filter(Boolean).join(" · ")}</div>
    </div>}

    {sub === "tickets" && <TicketsView onNew={canEdit ? () => setTicketDlg({ id: null, t: { type: "cur", prio: DEFAULT_PRIO, step: 0, orig: "Client", date: todayIso(), resp: myName || "" } }) : null} {...{ tickets, inters, canEdit, isAdmin, me, myName, nomOf, onOpenPj, focusPj }} trash={D.trash || {}} onRestore={canEdit ? restore : null} onTypes={isAdmin ? () => setTkTypesDlg(true) : null} onSaveT={(id, t) => api.put("tickets", id, stampT(t))} onEdit={(id, t) => setTicketDlg({ id, t })} onStep={(id, t, d) => api.put("tickets", id, { ...stampT(t), step: Math.max(0, Math.min(flowOf(t.type).length - 1, (t.step || 0) + d)), ...((t.step || 0) + d >= flowOf(t.type).length - 1 ? { closedAt: t.closedAt || todayIso() } : { closedAt: null }) })}
      onNewInter={(id, t) => setInterDlg({ id: null, i: { tk: id, pj: t.pj, obj: t.det || "", st: "À planifier", type: t.type === "mes" ? "Mise en service" : t.type === "prev" ? "Maintenance préventive" : "Maintenance curative", resp: t.resp || "", who: [], prep: [], clo: [], costs: {} } })}
      onOpenInter={id => setInterDlg({ id, i: inters[id] })} />}
    {sub === "inters" && <IntersView onNew={canEdit ? () => setInterDlg({ id: null, i: { st: "À planifier", type: "Maintenance curative", resp: "", who: [], prep: [], clo: [], costs: {} } }) : null} {...{ inters, canCost, nomOf }} trash={D.trash || {}} onRestore={canEdit ? restore : null} onOpen={id => setInterDlg({ id, i: inters[id] })} />}
    {sub === "planning" && <PlanningView tickets={tickets} resa={resaOf(D)} teamView={teamView} {...{ inters, demandes, techs, canEdit, isAdmin, nomOf, me, myName, myPjs, pjList }} dispo={D.dispo || {}} onDispo={() => go("dispo")} onOpenInter={id => setInterDlg({ id, i: inters[id] })} onTeam={() => setTeamDlg(true)}
      onMove={async (id, patch) => { const next = { ...inters[id], ...patch }, cl = techClashes(inters, id, next); if (cl.length && !(await askConfirm({ title: "Déplacer quand même ?", message: clashMsg(cl) + ".", confirmLabel: "Déplacer quand même" }))) return; api.put("inters", id, next); }}
      onRequest={day => setDemDlg({ date: day, days: 1, pj: focusPj && pjList.includes(focusPj) ? focusPj : (myPjs || [])[0] || "", obj: "", type: "cur" })}
      onAnswer={async (id, d, ok, note) => {
        if (ok) { const r = acceptDemande({ ...d, id }, D); if (!(await api.put("tickets", r.tid, r.ticket)) || !(await api.put("inters", r.iid, r.inter))) return;
          await demApi.put("items", id, { ...d, st: "ok", answeredBy: myName || "", answeredAt: new Date().toISOString(), tid: r.tid, iid: r.iid, ...(note ? { note } : {}) }); setInterDlg({ id: r.iid, i: r.inter }); }
        else await demApi.put("items", id, { ...d, st: "ko", answeredBy: myName || "", answeredAt: new Date().toISOString(), ...(note ? { note } : {}) });
      }}
      onDelete={async (id, d) => { if (await askConfirm({ title: "Supprimer la demande de " + (d.by || "—") + " (" + d.pj + ") ?", message: "Elle disparaît pour tout le monde" + (d.st === "ok" ? ". Le ticket et l'intervention créés à l'acceptation restent." : "."), confirmLabel: "Supprimer", danger: true })) demApi.del("items", id); }}
      onCancel={async id => { if (await askConfirm({ title: "Retirer cette demande ?", message: "Le responsable SAV ne la verra plus.", confirmLabel: "Retirer la demande" })) demApi.del("items", id); }}
      onChangeDates={d => setChgDlg(d)}
      onCancelChange={async d => { const { chg, ...rest } = d; if (await demApi.put("items", d.id, (({ id, ...x }) => x)({ ...rest, ...(d.chgHist ? { chgHist: d.chgHist } : {}) }))) notify("Demande de changement retirée", "ok"); }}
      onAnswerChange={async (d, ok, note) => { const r = answerChange(d, d.iid ? inters[d.iid] : null, ok, myName, note);
        if (r.inter && !(await api.put("inters", d.iid, r.inter))) return; const { id, ...dem } = r.dem;
        if (await demApi.put("items", d.id, dem)) notify(ok ? "Nouvelles dates appliquées à l'intervention " + (d.iid || "") + (r.inter && inters[d.iid] && inters[d.iid].st === "Planifiée" ? " (à revalider avec le client)" : "") : "Changement de date refusé", "ok"); }} />}
    {sub === "competences" && skills && <React.Suspense fallback={<div style={{ color: T.ink500, padding: 20 }}>Chargement des compétences…</div>}><SavSkills {...skills} /></React.Suspense>}
    {sub === "dispo" && canEdit && <DispoView techs={techs} dispo={D.dispo || {}} inters={inters} resa={resaOf(D)} onResa={r => api.setField("resa", r)} onSave={d => api.setField("dispo", d)} onTeam={() => setTeamDlg(true)} />}
    {sub === "parc" && <ParcView onNew={canEdit ? () => setParcDlg({ pj: "", p: {}, isNew: true }) : null} {...{ rows, metaOf, parc: D.parc, tickets, canEdit, onOpenPj, onOpenPass }} fournTypes={fournTypesOf(D)} onTypes={() => setTypesDlg(true)} onEdit={(pj, p) => setParcDlg({ pj, p })} />}
    {sub === "kpi" && <SavKpiView doc={D} techs={techs} canCost={canCost} nomOf={nomOf} />}
    {typesDlg && <TypesDialog types={fournTypesOf(D)} onClose={() => setTypesDlg(false)} onSave={async L => { if (await api.setField("fournTypes", L)) setTypesDlg(false); }} />}

    {ticketDlg && <TicketDialog {...ticketDlg} {...{ pjList, nomOf, techs, canEdit, isAdmin, inters, turbReqs, onOpenTurb, rows }} onSetAlloc={canEdit ? onSetAlloc : null} onClose={() => setTicketDlg(null)} onSave={saveTicket}
      onDelete={async id => { if (await askConfirm({ title: "Supprimer le ticket " + id + " ?", message: "Ses interventions restent ; le ticket disparaît pour tout le monde.", confirmLabel: "Supprimer", danger: true })) { await api.del("tickets", id); setTicketDlg(null); } }} />}
    {interDlg && <InterDialog allInters={inters} {...interDlg} {...{ pjList, nomOf, techs, canEdit, isAdmin, canCost, tickets, turbReqs, onOpenTurb, rows }} onSetAlloc={canEdit ? onSetAlloc : null} onClose={() => setInterDlg(null)} onSave={saveInter}
      onDelete={async id => { if (await askConfirm({ title: "Supprimer l'intervention " + id + " ?", message: "Elle disparaît du planning ; elle reste restaurable depuis son ticket ou Interventions › Supprimées.", confirmLabel: "Supprimer", danger: true })) { if (await api.put("trash", id, { ...(D.inters || {})[id], delAt: new Date().toISOString(), delBy: myName || "" })) { await api.del("inters", id); setInterDlg(null); } } }} />}
    {tkTypesDlg && <TicketTypesDialog types={TICKET_TYPES} used={Object.values(tickets).reduce((m, t) => { if (t && t.type) m[t.type] = (m[t.type] || 0) + 1; return m; }, {})} onClose={() => setTkTypesDlg(false)} onSave={async L => { if (await api.setField("ticketTypes", L)) { setTicketTypes(L); setTkTypesDlg(false); notify("Types de ticket enregistrés", "ok"); } }} />}
    {parcDlg && <ParcDialog {...parcDlg} canEdit={canEdit} fournTypes={fournTypesOf(D)} onClose={() => setParcDlg(null)} onSave={async (pj, p) => { if (await api.put("parc", pj, p)) setParcDlg(null); }}
      onDelete={isAdmin ? async pj => { if (await askConfirm({ title: "Supprimer " + pj + " du parc ?", message: "Les informations saisies (contrat, lieu, fournitures…) sont effacées. Une machine expédiée du planning reste dans la liste, sans ces informations.", confirmLabel: "Supprimer", danger: true })) { await api.del("parc", pj); setParcDlg(null); } } : null} />}
    {chgDlg && <ChangeDialog d={chgDlg} inter={chgDlg.iid ? inters[chgDlg.iid] : null} check={checkDem} strict={!canEdit} onClose={() => setChgDlg(null)}
      onSave={async v => { const d = chgDlg, { id, ...cur } = d;
        // en attente : la demande elle-même change ; acceptée : demande de changement au responsable SAV
        const next = d.st === "attente" ? { ...cur, date: v.date, days: v.days, ...(v.note ? { noteCdp: v.note } : {}) } : (({ id: _i, ...x }) => x)(askChange(d, v, myName));
        if (await demApi.put("items", id, next)) { setChgDlg(null); notify(d.st === "attente" ? "Demande modifiée" : "Changement de date demandé au responsable SAV", "ok"); } }} />}
    {demDlg && <DemandeDialog init={demDlg} pjs={[...new Set([...(myPjs || []).filter(p => pjList.includes(p)), ...pjList])]} nomOf={nomOf} onClose={() => setDemDlg(null)} check={checkDem} strict={!canEdit}
      onSave={async d => { const id = "d" + Date.now().toString(36), known = pjList.includes(d.pj); if (await demApi.put("items", id, { ...d, ...(known ? {} : { newPj: true }), by: myName || "", byEmail: me || "", at: new Date().toISOString(), st: "attente" })) setDemDlg(null); }} />}
    {teamDlg && <TeamDialog techs={techs} onClose={() => setTeamDlg(false)} onSave={async L => { if (await api.setField("techs", L)) setTeamDlg(false); }} />}
  </div>;
}

/* ── Tickets ── */
// v697 (retours du SAV : « changer la colonne Depuis par une date qui a plus de sens ») : date de la dernière mise à jour du ticket + depuis combien de jours
function UpdCell({ t }) {
  const u = ticketUpdated(t), n = u ? Math.max(0, Math.round((new Date(todayIso() + "T12:00:00") - new Date(u + "T12:00:00")) / 864e5)) : null;
  if (!u) return <LeadChip>—</LeadChip>;
  return <span style={{ display: "inline-flex", flexDirection: "column", gap: 2 }}><span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: T.ink900, fontSize: FZ.sm }}>{fd(u)}</span>
    <span style={{ fontSize: 12, color: !isClosed(t) && n > 30 ? T.amber600 : T.ink500 }}>{n === 0 ? "aujourd'hui" : "il y a " + n + " j"}</span></span>;
}
// v697 (retours du SAV : « récupérer les interventions supprimées ») : intervention supprimée dans la liste d'un ticket, restaurable si elle est dans la corbeille
function DelInter({ id, x, onRestore }) {
  return <div style={{ display: "flex", gap: 8, alignItems: "center", width: "100%", minHeight: 32, border: "1px dashed " + T.line, borderRadius: 8, padding: "0 8px", boxSizing: "border-box" }}>
    <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink500 }}>{id}</span>
    <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: T.ink500 }}>{x ? "supprimée le " + fd(String(x.delAt || "").slice(0, 10)) + (x.delBy ? " par " + x.delBy : "") : "supprimée avant la V697 (pas dans la corbeille)"}</span>
    {x && onRestore && <Btn size="sm" v="ghost" onClick={() => onRestore(id)}>Restaurer</Btn>}</div>;
}
function TicketsView({ onNew, tickets, inters, canEdit, isAdmin, myName, nomOf, onEdit, onStep, onSaveT, onNewInter, onOpenInter, onOpenPj, focusPj, trash, onRestore, onTypes }) {
  const [filt, setFilt] = useState("open"), [q, setQ] = useState(focusPj || ""), [sel, setSel] = useState(null);
  const all = Object.entries(tickets).map(([id, t]) => ({ id, ...t }));
  // v803 : une recherche porte sur tous les champs et sur tous les tickets (ouverts ou non), sauf « Les miens »
  const L = all.filter(t => (filt === "all" || (q.trim() && filt === "open") || (filt === "open" && !isClosed(t)) || (filt === "mine" && !isClosed(t) && t.resp && t.resp === myName)))
    .filter(t => savMatch(t, q, nomOf(t.pj)))
    .sort((a, b) => (isClosed(a) - isClosed(b)) || (prioRank(a) - prioRank(b)) || String(b.date || "").localeCompare(String(a.date || "")));
  const fc = useColFilters(L, T_FILT), { sorted, sort, setSort } = useSort(fc.rows, T_SORT);
  const cur = L.find(t => t.id === sel) || L[0] || null;
  // v840 (lot 4 du téléphone) : une carte par ticket (plaque, client, priorité, type et responsable, mise à jour), la fiche du ticket dessous ;
  // « Nouveau ticket » fixé en bas, au-dessus du menu du téléphone
  const phone = useIsPhone(), detRef = useRef(null);
  const pick = id => { setSel(id); if (phone) requestAnimationFrame(() => { const el = detRef.current; if (el) el.scrollIntoView({ behavior: smooth(), block: "start" }); }); };
  const cards = <ul aria-label="Tickets" style={{ listStyle: "none", margin: 0, padding: "8px 12px 12px", display: "grid", gap: 8 }}>{sorted.map(t => { const on = cur && cur.id === t.id;
    return <li key={t.id}><button type="button" onClick={() => pick(t.id)} aria-current={on ? "true" : undefined} aria-label={"Ouvrir le ticket " + t.id + " · " + t.pj}
      style={{ width: "100%", boxSizing: "border-box", border: "none", borderRadius: 14, background: on ? T.surfaceAlt : T.card, boxShadow: on ? "inset 0 0 0 1px " + T.ink300 : "inset 0 0 0 1px " + T.line, padding: "10px 12px", cursor: "pointer", textAlign: "left", fontFamily: T.font, color: T.ink900, display: "grid", gap: 4, minHeight: 56 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={t.pj} /><b style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nomOf(t.pj) || t.id}</b><PrioPill p={prioOf(t)} /></span>
      <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.xs, color: T.ink500, minWidth: 0 }}><span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{[typeOf(t.type)[1], flowOf(t.type)[t.step || 0], t.resp || "non attribué"].filter(Boolean).join(" · ")}</span><UpdCell t={t} /></span>
    </button></li>; })}</ul>;
  return <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(300px, 400px)", gap: 12, alignItems: "start" }} className="enogia-sav-split">
    <Panel soft icon="inbox" level={2} title="Tickets" pad={0} right={<div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "10px 12px 0 0" }}>
      <Segmented label="Filtrer les tickets" value={filt} onChange={setFilt} options={[["open", "Ouverts"], ["mine", "Les miens"], ["all", "Tous"]]} />
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ, un ticket…" aria-label="Rechercher un ticket" style={{ ...inp(), width: phone ? "100%" : 220, minHeight: phone ? 44 : undefined, fontSize: phone ? 16 : undefined }} />{onTypes && <MoreMenu label="Autres actions : tickets" items={[{ label: "Types de ticket", onClick: onTypes }]} />}{onNew && !phone && <Btn v="pri" size="sm" onClick={onNew}>＋ Nouveau ticket</Btn>}</div>}>
      {L.length === 0 ? <EmptyState icon="inbox" compact title={all.length ? "Aucun ticket avec ce filtre" : "Aucun ticket pour l'instant"} hint={canEdit && !all.length ? "« ＋ Nouveau ticket » pour enregistrer la première demande." : ""} /> :
      phone ? cards : <div style={{ overflowX: "auto" }}><div style={{ padding: fc.active ? "8px 12px 0" : 0 }}><FilterChips fc={fc} labels={{ pj: "PJ", type: "Type", prio: "Priorité", step: "Avancement", resp: "Responsable" }} /></div><table style={{ width: "100%", borderCollapse: "collapse" }}>
        <SortHead fc={fc} filt={T_FILT} sort={sort} onSort={setSort} cols={[["upd", "Mis à jour"], ["pj", "PJ"], ["type", "Type"], ["prio", "Priorité"], ["step", "Avancement"], ["resp", "Responsable"], ["id", "Ticket"]]} />
        <tbody>{sorted.map(t => <tr key={t.id} onClick={() => setSel(t.id)} className="e-hov" data-on={cur && cur.id === t.id ? "1" : "0"} style={{ cursor: "pointer", background: cur && cur.id === t.id ? T.surfaceAlt : "transparent", "--e-hov-bg": T.surface }}>
          <td style={tableTd()}><UpdCell t={t} /></td>
          <td style={tableTd()}><PjPlate pj={t.pj} /> <span style={{ color: T.ink700 }}>{nomOf(t.pj)}</span>{t.orig === "Chef de projet" && <div style={{ marginTop: 4, fontSize: 12, color: T.ink500 }}>demande d'un chef de projet</div>}</td>
          <td style={tableTd()}><TypePill type={t.type} /></td>
          <td style={tableTd()}><PrioPill p={prioOf(t)} /></td>
          <td style={tableTd({ wrap: true })}><div style={{ fontSize: 13, color: T.ink700 }}><span style={{ fontVariantNumeric: "tabular-nums" }}>{(t.step || 0) + 1} / {flowOf(t.type).length}</span> · {flowOf(t.type)[t.step || 0]}</div><Steps t={t} /></td>
          <td style={tableTd()}>{t.resp ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Avatar name={t.resp} tint={T.surfaceAlt} size={22} />{t.resp}</span> : "—"}</td><td style={tableTd()}><span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink500 }}>{t.id}</span></td></tr>)}</tbody></table></div>}
    </Panel>
    {phone && onNew && <button type="button" className="e-sav-new" onClick={onNew} style={{ ...btn("pri", "md"), position: "fixed", left: 14, right: 14, bottom: "calc(12px + var(--e-bottom-safe, 0px))", zIndex: 30, minHeight: 48, justifyContent: "center" }}>＋ Nouveau ticket</button>}
    {cur ? <div ref={detRef} style={{ scrollMarginTop: 64, minWidth: 0, paddingBottom: phone && onNew ? 64 : 0 }}><Panel soft level={2} title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><span style={{ fontFamily: T.fontMono, fontSize: 12 }}>{cur.id}</span><TypePill type={cur.type} /><PrioPill p={prioOf(cur)}>{(PRIOS.find(p => p[0] === prioOf(cur)) || PRIOS[1])[1]}</PrioPill></span>}
      right={canEdit && <Btn size="sm" v="ghost" onClick={() => onEdit(cur.id, tickets[cur.id])}>Modifier</Btn>}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><button type="button" onClick={() => onOpenPj && onOpenPj(cur.pj)} aria-label={"Ouvrir la fiche de " + cur.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}><PjPlate pj={cur.pj} /></button><b style={{ fontSize: FZ.md, color: T.ink900 }}>{nomOf(cur.pj)}</b></div>
      {cur.det && <p data-no-i18n="1" style={{ margin: 0, fontSize: FZ.sm, color: T.ink900, whiteSpace: "pre-wrap" }}>{cur.det}</p>}
      <StepFlow key={cur.id + ":" + (cur.step || 0)} t={cur} canEdit={canEdit} me={myName} isAdmin={isAdmin} onSet={n => onStep(cur.id, tickets[cur.id], n - (cur.step || 0))}
        onNotes={onSaveT ? nt => onSaveT(cur.id, { ...tickets[cur.id], stepNotes: nt.stepNotes }) : null} />
      <Fold title={"Interventions sur site"} info={ticketInters(cur.id, cur, inters).length} open={ticketInters(cur.id, cur, inters).length > 0}>
        {ticketInters(cur.id, cur, inters).length ? ticketInters(cur.id, cur, inters).map(i => !inters[i] ? <DelInter key={i} id={i} x={(trash || {})[i]} onRestore={onRestore} /> : <button key={i} type="button" onClick={() => onOpenInter(i)} disabled={!inters[i]} style={{ display: "flex", gap: 8, alignItems: "center", width: "100%", minHeight: 32, border: "1px solid " + T.line, borderRadius: 8, background: T.card, padding: "0 8px", cursor: "pointer", fontFamily: T.font, textAlign: "left" }}>
          <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600 }}>{i}</span><span style={{ flex: 1, minWidth: 0, fontSize: 12, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inters[i] ? fspan(inters[i].a, inters[i].b) : "supprimée"}</span>{inters[i] && <Pill tone={ST_TONE[inters[i].st] || "neutral"}>{inters[i].st}</Pill>}</button>)
          : <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune : le ticket se traite à distance tant qu'on n'ajoute pas d'intervention.</div>}
        {canEdit && <Btn size="sm" onClick={() => onNewInter(cur.id, tickets[cur.id])}>＋ Intervention sur site</Btn>}
      </Fold>
      <Fold title="Informations">
        <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "4px 10px", margin: 0, fontSize: FZ.sm }}>
          <dt style={{ color: T.ink500 }}>Origine</dt><dd style={{ margin: 0 }}>{cur.orig || "—"}{cur.by ? " · " + cur.by : ""}</dd>
          <dt style={{ color: T.ink500 }}>Responsable</dt><dd style={{ margin: 0 }}>{cur.resp || "—"}</dd>
          <dt style={{ color: T.ink500 }}>Demande du</dt><dd style={{ margin: 0 }}>{fd(cur.date)}</dd>
          {cur.closedAt && <><dt style={{ color: T.ink500 }}>Clos le</dt><dd style={{ margin: 0 }}>{fd(cur.closedAt)}{cur.satisf ? " · satisfaction " + cur.satisf + " / 5" : ""}</dd></>}
          {cur.notes && <><dt style={{ color: T.ink500 }}>Suivi</dt><dd data-no-i18n="1" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{cur.notes}</dd></>}
        </dl>
      </Fold>
          </Panel></div> : <span />}
  </div>;
}
// v383 : demandes de turbines (Turbines › Besoins) liées à ce ticket ou à cette intervention — lecture ; la liaison des turbines aux ORC
// se complète dans Turbines › Besoins (« modifier » sur la carte de la demande)
// v384 (demandé : « la modification des ORC côté SAV, uniquement sur les demandes liées à des interventions ») : avec onSetAlloc (équipe SAV),
// chaque turbine de la demande a sa liste d'ORC (ORC choisis dans la demande, sinon ceux du PJ) ; enregistré tout de suite.
function TurbLinks({ reqs, match, onOpen, rows, onSetAlloc }) {
  const [busy, setBusy] = useState(null);
  // v386 (demandé : « le SAV doit juste indiquer après intervention où ils ont mis les turbines, sans rouvrir la tuile ») : les demandes closes restent ici, modifiables
  const L = Object.entries(reqs || {}).map(([id, r]) => ({ id, ...r })).filter(r => r && match(r));
  if (!L.length) return null;
  return <div style={{ background: T.violet100, borderRadius: 8, padding: "8px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
    <div style={{ fontSize: 12, fontWeight: 600, color: T.violet600 }}>Turbines demandées</div>
    {L.map(r => { const q = +r.qty || 0, al = Array.isArray(r.alloc) ? r.alloc.slice(0, q) : [], unk = q - al.filter(Boolean).length;
      return <div key={r.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: FZ.sm, color: T.ink900 }}>
        <b style={{ fontFamily: T.fontMono }}>{r.label}</b><span>{q || "?"} turbine{q > 1 ? "s" : ""}{r.pj ? " · " + r.pj : ""}</span>
        <Pill tone={r.statut === "hypo" ? "warn" : "ok"}>{r.statut === "hypo" ? "Hypothétique" : "Confirmée"}</Pill>{r.done && <Pill tone="neutral" title="Demande close dans Turbines › Besoins : les ORC restent à indiquer ici">Close</Pill>}
        {q > 0 && <span style={{ fontSize: 12, color: unk ? T.amber600 : T.ink500 }}>{unk ? unk + " à lier à un ORC" : [...new Set(al)].join(", ")}</span>}
        {onSetAlloc && q > 0 && (() => { const all = machinesOf(rows, r.pj), opts = Array.isArray(r.orcs) && r.orcs.length ? all.filter(m => r.orcs.includes(m.pj)) : all, A = Array.from({ length: q }, (_, k) => al[k] || "");
          return <div role="group" aria-label={"ORC des turbines de " + r.label} style={{ flexBasis: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 6 }}>
            {A.map((x, k) => <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink700 }}>T{k + 1}
              <select value={x} disabled={busy === r.id} onChange={async e => { const N = A.slice(); N[k] = e.target.value; setBusy(r.id); await onSetAlloc(r.id, N); setBusy(null); }} aria-label={"ORC de la turbine " + (k + 1) + " de " + r.label}
                style={{ ...inp(), minHeight: 30, color: x ? T.ink900 : T.amber600 }}><option value="">À préciser</option>{opts.map(m => <option key={m.pj} value={m.pj}>{m.pj}</option>)}{x && !opts.some(m => m.pj === x) && <option value={x}>{x}</option>}</select></label>)}
          </div>; })()}
      </div>; })}
    {onOpen && <div><Btn size="sm" onClick={onOpen}>Ouvrir dans Turbines › Besoins</Btn></div>}
  </div>;
}
function TicketDialog({ id, t: t0, inters, pjList, nomOf, techs, canEdit, isAdmin, onClose, onSave, onDelete, turbReqs, onOpenTurb, rows, onSetAlloc }) {
  const [t, setT] = useState({ ...t0 }); const set = (k, v) => setT(x => ({ ...x, [k]: v }));
  const tInters = Object.entries(inters || {}).filter(([k, x]) => x && x.tk === id).map(([k, x]) => [k, x.pj]), offPj = id ? tInters.filter(([, p]) => p && !sameProject(p, t.pj)) : [];
  const F = flowOf(t.type), ok = !!t.pj && !offPj.length; // v697 ; v805 : un ticket ne change pas de projet sous ses interventions (retours du SAV) : le détail n'est plus obligatoire
  return <Modal title={id ? "Ticket " + id : "Nouveau ticket"} onClose={onClose} width={560}>
    {id && <TurbLinks reqs={turbReqs} rows={rows} onSetAlloc={onSetAlloc} match={r => r.ticket === id} onOpen={onOpenTurb} />}
    {!id && <div style={{ fontSize: 12, color: T.ink500 }}>Le ticket décrit la demande. Les interventions sur site, leur préparation, leur clôture et leurs coûts s'ajoutent ensuite depuis le ticket.</div>}
    <div style={grid2}>
      <Field l="PJ"><PjInput id="sav-pj-t" value={t.pj} onChange={v => set("pj", v)} pjList={pjList} nomOf={nomOf} disabled={!canEdit} />{offPj.length > 0 && <span style={{ fontSize: 12, color: T.red600 }}>{offPj.map(([k, p]) => k + " (" + p + ")").join(", ")} : intervention{offPj.length > 1 ? "s" : ""} d'un autre projet liée{offPj.length > 1 ? "s" : ""} à ce ticket</span>}</Field>
      <Field l="Type de demande"><select value={t.type} onChange={e => setT(x => ({ ...x, type: e.target.value, step: Math.min(x.step || 0, flowOf(e.target.value).length - 1) }))} disabled={!canEdit} style={inp()}>{TICKET_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field l="Priorité"><select value={prioOf(t)} onChange={e => set("prio", e.target.value)} disabled={!canEdit} style={inp()}>{PRIOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field l="Origine"><select value={t.orig || ""} onChange={e => set("orig", e.target.value)} disabled={!canEdit} style={inp()}>{ORIGINS.map(o => <option key={o}>{o}</option>)}</select></Field>
      <Field l="Détails de la demande (facultatif)" span><textarea value={t.det || ""} onChange={e => set("det", e.target.value)} disabled={!canEdit} rows={3} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
    </div>
    {id && <Fold title="Suivi du ticket" info={"étape " + ((t.step || 0) + 1) + " / " + F.length}>
      <div style={grid2}>
        <Field l="Responsable du ticket"><input list="sav-techs" value={t.resp || ""} onChange={e => set("resp", e.target.value)} disabled={!canEdit} style={inp()} /><datalist id="sav-techs">{techs.map(x => <option key={x} value={x} />)}</datalist></Field>
        <Field l="Date de la demande"><input type="date" value={t.date || ""} onChange={e => set("date", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
        <Field l="Étape"><select value={t.step || 0} onChange={e => set("step", +e.target.value)} disabled={!canEdit} style={inp()}>{F.map((x, i) => <option key={x} value={i}>{i + 1}. {x}</option>)}</select></Field>
        {/* v697 (retours du SAV : « date de fermeture du ticket modifiable ») */}
        <Field l="Date de clôture"><input type="date" value={t.closedAt || ""} min={t.date || undefined} onChange={e => set("closedAt", e.target.value || null)} disabled={!canEdit || (t.step || 0) < F.length - 1} title={(t.step || 0) < F.length - 1 ? "Se règle quand le ticket est à sa dernière étape" : undefined} style={inp()} /></Field>
        <Field l="Satisfaction client (après clôture)"><select value={t.satisf || ""} onChange={e => set("satisf", e.target.value ? +e.target.value : null)} disabled={!canEdit} style={inp()}><option value="">—</option>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></Field>
        <Field l="Actions, commentaires, avancement" span><textarea value={t.notes || ""} onChange={e => set("notes", e.target.value)} disabled={!canEdit} rows={2} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
      </div>
    </Fold>}
    {canEdit && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {id && isAdmin && <Btn v="dan" size="sm" onClick={() => onDelete(id)}>Supprimer</Btn>}<span style={{ flex: 1 }} />
      <Btn size="sm" onClick={onClose}>Annuler</Btn>
      <Btn v="pri" size="sm" disabled={!ok} onClick={() => { const last = flowOf(t.type).length - 1; onSave(id, { ...t, closedAt: (t.step || 0) >= last ? (t.closedAt || todayIso()) : null, inters: t.inters || [] }); }}>{id ? "Enregistrer" : "Créer le ticket"}</Btn></div>}
  </Modal>;
}

/* ── Interventions ── */
// v848 (maquette v848-telephone-lot8, « Go, lot 8 ») : au téléphone, une carte par ligne au lieu d'un tableau large
const phCard = () => ({ all: "unset", boxSizing: "border-box", cursor: "pointer", display: "block", width: "100%", background: T.surfaceAlt, borderRadius: 12, padding: "10px 12px" });
const phLab = { display: "block", fontSize: 12, get color() { return T.ink500; } }; // v857 : accesseur (suit le clair / sombre)
function PhoneCell({ l, children }) { return <span style={{ minWidth: 0 }}><span style={phLab}>{l}</span>{children}</span>; }
function IntersView({ onNew, inters, canCost, nomOf, onOpen, trash, onRestore }) {
  const phone = useIsPhone();
  const [filt, setFilt] = useState("open"), [q, setQ] = useState(""), today = todayIso();
  // v803 : recherche rapide (tous les champs) ; une recherche porte sur toutes les interventions, quel que soit le filtre
  const L = Object.entries(inters).map(([id, i]) => ({ id, ...i })).filter(i => savMatch(i, q, nomOf(i.pj))).filter(i => filt === "all" || q.trim() || (filt === "open" ? !["Réalisée", "Validée", "Non validée", "Annulée"].includes(i.st) : ["Réalisée", "Validée", "Non validée"].includes(i.st)))
    .sort((a, b) => String(a.a || "9").localeCompare(String(b.a || "9")) || a.id.localeCompare(b.id));
  const fc = useColFilters(L, I_FILT), { sorted, sort, setSort } = useSort(fc.rows, I_SORT);
  return <Panel soft icon="calendar" level={2} title="Interventions" pad={0} right={<div style={{ padding: "10px 12px 0 0", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ, une intervention…" aria-label="Rechercher une intervention" style={{ ...inp(), width: 240 }} /><Segmented label="Filtrer les interventions" value={filt} onChange={setFilt} options={[["open", "À venir"], ["done", "Réalisées"], ["all", "Toutes"], ...(Object.keys(trash || {}).length ? [["del", "Supprimées"]] : [])]} />{onNew && <Btn v="pri" size="sm" onClick={onNew} style={{ marginLeft: 8 }}>＋ Intervention sur site</Btn>}</div>}>
    {filt === "del" ? <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 12 }}>{Object.entries(trash || {}).sort((a, b) => String(b[1].delAt || "").localeCompare(String(a[1].delAt || ""))).map(([id, x]) =>
      <div key={id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid " + T.line, paddingBottom: 6 }}><span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600 }}>{id}</span><PjPlate pj={x.pj} />
        <span style={{ flex: 1, minWidth: 160, fontSize: FZ.sm, color: T.ink700 }}>{x.obj || "—"}{x.a ? " · " + fd(x.a) + " → " + fd(x.b) : ""}</span>
        <span style={{ fontSize: 12, color: T.ink500 }}>supprimée le {fd(String(x.delAt || "").slice(0, 10))}{x.delBy ? " par " + x.delBy : ""}</span>{onRestore && <Btn size="sm" onClick={() => onRestore(id)}>Restaurer</Btn>}</div>)}</div>
    : L.length === 0 ? <EmptyState icon="calendar" compact title="Aucune intervention avec ce filtre" /> :
    phone ? <ul aria-label="Interventions" style={{ listStyle: "none", margin: 0, padding: "8px 12px 12px", display: "grid", gap: 8 }}>{sorted.map(i => { const done = ["Réalisée", "Validée", "Non validée"].includes(i.st), np = (i.prep || []).length;
      return <li key={i.id}><button type="button" onClick={() => onOpen(i.id)} aria-label={"Ouvrir l'intervention " + i.id + " " + i.pj} style={phCard()}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={i.pj} /><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nomOf(i.pj)}</b>
          <span style={{ fontSize: 13, color: i.a ? T.ink700 : T.ink500, whiteSpace: "nowrap" }}>{i.a ? fd(i.a) + (i.b && i.b !== i.a ? " → " + fd(i.b) : "") : "à planifier"}</span></span>
        <span style={{ display: "block", fontSize: 14, color: T.ink900, marginTop: 4 }}>{i.obj || "—"}</span>
        <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 8, fontSize: 13, color: T.ink900 }}>
          <PhoneCell l="Équipe">{i.resp || "sans technicien"}{(i.who || []).length ? " + " + i.who.join(", ") : ""}</PhoneCell>
          {done ? <PhoneCell l="Clôture">{(i.clo || []).length} sur {CLO_ITEMS.length}</PhoneCell> : <PhoneCell l="Préparation">{np} sur {PREP_ITEMS.length}</PhoneCell>}</span>
        <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 8 }}><Pill tone={ST_TONE[i.st] || "neutral"}>{i.st || "—"}</Pill>
          <span style={{ fontSize: 12, color: T.ink500 }}>{[i.id, i.type, canCost && interCost(i) ? eur(interCost(i)) : ""].filter(Boolean).join(" · ")}</span></span>
      </button></li>; })}</ul> :
    <div style={{ overflowX: "auto" }}><div style={{ padding: fc.active ? "8px 12px 0" : 0 }}><FilterChips fc={fc} labels={{ pj: "PJ", obj: "Objectif", type: "Type", team: "Équipe", st: "Statut" }} /></div><table style={{ width: "100%", borderCollapse: "collapse" }}>
      <SortHead fc={fc} filt={I_FILT} sort={sort} onSort={setSort} cols={[["date", "Dates"], ["pj", "PJ"], ["obj", "Objectif"], ["type", "Type"], ["team", "Équipe"], ["prep", "Préparation"], ["clo", "Clôture"], ["st", "Statut"], ["id", "N°"], ...(canCost ? [["cost", "Coût", true]] : [])]} />
      <tbody>{sorted.map(i => { const done = ["Réalisée", "Validée", "Non validée"].includes(i.st);
        return <tr key={i.id} onClick={() => onOpen(i.id)} className="e-hov" style={{ cursor: "pointer", "--e-hov-bg": T.surface }}>
          <td style={tableTd()}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{i.a ? <DateChip d={i.a} tone={done ? "" : i.a === today ? "ink" : i.a > today && i.a <= addDaysIso(today, 7) ? "warn" : ""} /> : <IconChip icon="calendar" tone="warn" />}<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{i.a ? "→ " + fd(i.b) + " · " + interDays(i) + " j" : "à planifier"}</span></span></td>
          <td style={tableTd()}><PjPlate pj={i.pj} /> <span style={{ color: T.ink700 }}>{nomOf(i.pj)}</span></td>
          <td style={tableTd({ wrap: true, ink: T.ink900 })}>{i.obj || "—"}</td><td style={tableTd({ wrap: true })}>{i.type || ""}</td>
          <td style={tableTd({ wrap: true })}>{i.resp || <Pill tone="warn">sans technicien</Pill>}{(i.who || []).length ? <div style={{ fontSize: 12, color: T.ink500 }}>+ {i.who.join(", ")}</div> : null}</td>
          <td style={tableTd()}><Pill tone={(i.prep || []).length >= PREP_ITEMS.length ? "ok" : (i.prep || []).length ? "warn" : "muted"}>{(i.prep || []).length} / {PREP_ITEMS.length}</Pill></td>
          <td style={tableTd()}>{done ? <Pill tone={(i.clo || []).length >= CLO_ITEMS.length ? "ok" : "bad"}>{(i.clo || []).length} / {CLO_ITEMS.length}</Pill> : "—"}</td>
          <td style={tableTd()}><Pill tone={ST_TONE[i.st] || "neutral"}>{i.st || "—"}</Pill></td>
          <td style={tableTd()}><span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink500 }}>{i.id}</span><div style={{ fontSize: 12, color: T.ink500 }}>{i.tk || ""}</div></td>
          {canCost && <td style={tableTd({ num: true })}>{eur(interCost(i))}</td>}</tr>; })}</tbody></table></div>}
  </Panel>;
}
function InterDialog({ allInters, id, i: i0, pjList, nomOf, techs, canEdit, isAdmin, canCost, tickets, onClose, onSave, onDelete, turbReqs, onOpenTurb, rows, onSetAlloc }) {
  const [i, setI] = useState({ who: [], prep: [], clo: [], costs: {}, ...i0 }); const set = (k, v) => setI(x => ({ ...x, [k]: v }));
  const tkCh = ticketChoices(tickets, i.pj, i.tk); // v774 : même projet d'abord (PJ411 = PJ411-1 = SAV411), puis les autres
  const clashes = techClashes(allInters || {}, id, i); // v425 : personne déjà prise ailleurs à ces dates
  const badLink = linkProblem(tickets, i.pj, i.tk); // v805 : jamais un ticket d'un autre projet
  const ok = i.pj && (i.obj || "").trim() && (!i.a || !i.b || i.a <= i.b) && !badLink; // v697 : une personne déjà prise se force (confirmation à l'enregistrement)
  return <Modal title={id ? "Intervention " + id : "Nouvelle intervention sur site"} onClose={onClose} width={620}>
    {id && <TurbLinks reqs={turbReqs} rows={rows} onSetAlloc={onSetAlloc} match={r => r.inter === id || (!r.inter && i.tk && r.ticket === i.tk)} onOpen={onOpenTurb} />}
    {(i.by || (tickets[i.tk] || {}).by) && <div style={{ fontSize: FZ.sm, color: T.ink500, marginBottom: 10 }}>Demandée par <b style={{ color: T.ink900, fontWeight: 500 }}>{i.by || tickets[i.tk].by}</b></div>}
    <div style={grid2}>
      {/* v806 (demandé : « voir le PJ en haut comme pour les tickets ») : PJ toujours visible, ticket lié à côté */}<Field l="PJ"><PjInput id="sav-pj-i" value={i.pj} onChange={v => setI(x => ({ ...x, pj: v, tk: x.tk && tickets[x.tk] && !sameProject(v, tickets[x.tk].pj) ? "" : x.tk }))} pjList={pjList} nomOf={nomOf} disabled={!canEdit} /></Field>
      <Field l="Ticket lié"><select value={i.tk || ""} onChange={e => set("tk", e.target.value)} disabled={!canEdit || !i.pj} aria-describedby={badLink ? "sav-tk-bad" : undefined} style={{ ...inp(), ...(badLink ? { borderColor: T.red600 } : {}) }}><option value="">{i.pj ? "— aucun" : "— choisir d'abord le PJ"}</option>{tkCh.same.map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select>{badLink ? <span id="sav-tk-bad" style={{ fontSize: 12, color: T.red600 }}>{badLink} : choisir un ticket de ce projet ou « aucun »</span> : i.pj && !tkCh.same.length ? <span style={{ fontSize: 12, color: T.ink500 }}>Aucun ticket pour ce projet</span> : null}</Field>
      <Field l="Objectif" span><input value={i.obj || ""} onChange={e => set("obj", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Arrivée sur site"><input type="date" value={i.a || ""} onChange={e => set("a", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Départ du site"><input type="date" value={i.b || ""} min={i.a || undefined} onChange={e => set("b", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Technicien responsable"><select value={i.resp || ""} onChange={e => set("resp", e.target.value)} disabled={!canEdit} style={inp()}><option value="">À affecter</option>{techs.map(x => <option key={x}>{x}</option>)}</select></Field>
      {/* v335 (demandé : « différencier les interventions planifiées et à planifier, pas encore 100 % validées avec le client ») */}
      {(i.st || "À planifier") === "À planifier" || i.st === "Planifiée" ? <label style={{ ...lab, flexDirection: "row", alignItems: "center", gap: 8, gridColumn: "1 / -1", color: T.ink900, fontSize: FZ.sm }}>
        <input type="checkbox" checked={i.st === "Planifiée"} disabled={!canEdit || !i.a || !i.b} onChange={e => set("st", e.target.checked ? "Planifiée" : "À planifier")} />
        Dates validées avec le client <span style={{ color: T.ink500, fontWeight: 500 }}>{i.st === "Planifiée" ? "(planifiée)" : "(à planifier : barre en pointillés sur le planning)"}</span></label> : null}
      <Field l="Statut"><select value={i.st || "À planifier"} onChange={e => { const v = e.target.value; if ((v === "Réalisée" || v === "Validée") && v !== i.st) savedAt(e.target, v === "Validée" ? "✓" : "+1"); set("st", v); }} disabled={!canEdit} style={inp()}>{INTER_STATUS.map(x => <option key={x}>{x}</option>)}</select></Field>
    </div>
    {techs.filter(x => x !== i.resp).length > 0 && <Field l="Intervenants en appui"><Checks items={techs.filter(x => x !== i.resp)} value={i.who} onChange={v => set("who", v)} disabled={!canEdit} /></Field>}
    {id && <>
      <Fold title="Préparation" info={(i.prep || []).length + " / " + PREP_ITEMS.length}><Checks items={PREP_ITEMS} value={i.prep} onChange={v => set("prep", v)} disabled={!canEdit} /></Fold>
      <Fold title="Feuillet d'intervention" info={sheetFilled(i) + " / " + SHEET_FIELDS.length}>
        <div style={grid2}>{SHEET_FIELDS.map(([k, l, ph]) => <Field key={k} l={l} span={k === "travaux" || k === "realises" || k === "obs"}><textarea value={(i.fe || {})[k] ?? (k === "travaux" ? i.obj || "" : "")} placeholder={ph} onChange={e => set("fe", { ...(i.fe || {}), [k]: e.target.value })} disabled={!canEdit} rows={k === "realises" || k === "obs" ? 3 : 2} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>)}</div>
        <div><Btn size="sm" onClick={() => { const w = window.open("", "_blank"); if (!w) { notify("Le navigateur a bloqué la fenêtre : autorisez les fenêtres pour ce site", "error"); return; } w.document.open(); w.document.write(sheetHtml({ id: id || "Nouvelle intervention", i, nom: nomOf(i.pj), prepItems: PREP_ITEMS })); w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* fenêtre fermée */ } }, 300); }}>Exporter le feuillet (PDF)</Btn>
          <span style={{ fontSize: 12, color: T.ink500, marginLeft: 8 }}>Enregistrez avant d'exporter pour garder les champs ; « Enregistrer en PDF » dans la fenêtre d'impression</span></div>
      </Fold>
      <Fold title="Clôture" info={(i.clo || []).length + " / " + CLO_ITEMS.length}>
        <Checks items={CLO_ITEMS} value={i.clo} onChange={v => set("clo", v)} disabled={!canEdit} />
        <Field l="Réussite de l'intervention"><select value={i.reussite || ""} onChange={e => set("reussite", e.target.value)} disabled={!canEdit} style={{ ...inp(), maxWidth: 240 }}><option value="">—</option><option>Succès</option><option>Partielle</option><option>Échec</option></select></Field></Fold>
      {canCost && <Fold title="Pièces de rechange et coûts" info={eur(interCost(i))}><div style={grid2}>{COST_FIELDS.map(([k, l]) => <label key={k} style={lab}>{l}<input type="number" min={0} step={10} value={(i.costs || {})[k] ?? ""} onChange={e => set("costs", { ...(i.costs || {}), [k]: e.target.value === "" ? null : +e.target.value })} disabled={!canEdit} style={inp()} /></label>)}</div></Fold>}
      <Fold title="Pièces changées (passeport)" info={(i.changes || []).length ? (i.changes || []).length + " pièce" + ((i.changes || []).length > 1 ? "s" : "") : ""}>
        <PassChanges value={i.changes || []} onChange={v => set("changes", v)} disabled={!canEdit} />
      </Fold>
      <Fold title="Autres informations">
        <div style={grid2}>
          <Field l="Type d'intervention"><select value={i.type || ""} onChange={e => set("type", e.target.value)} disabled={!canEdit} style={inp()}>{INTER_TYPES.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field l="Notes" span><textarea value={i.notes || ""} onChange={e => set("notes", e.target.value)} disabled={!canEdit} rows={2} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
        </div></Fold>
    </>}
    {canEdit && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {id && isAdmin && <Btn v="dan" size="sm" onClick={() => onDelete(id)}>Supprimer</Btn>}<span style={{ flex: 1 }} />
      <Btn size="sm" onClick={onClose}>Annuler</Btn>
      {clashes.length > 0 && <span role="alert" style={{ fontSize: 13, color: T.red600, fontWeight: 500, flex: "1 1 100%" }}>Conflit : {clashes.map(c => c.name + " est déjà sur " + c.id + (c.pj ? " (" + c.pj + ")" : "") + " du " + fd(c.a) + " au " + fd(c.b)).join(" ; ")}. Changez les dates ou la personne, ou enregistrez quand même (confirmation).</span>}
      <Btn v="pri" size="sm" disabled={!ok} onClick={() => onSave(id, { ...i, st: i.st || "À planifier" })}>{id ? "Enregistrer" : "Créer l'intervention"}</Btn></div>}
  </Modal>;
}

/* ── Planning des équipes ── */
// v327 (demandé : « glisser-déposer des barres » + « vision à la semaine et au mois ») : une colonne par jour ouvré ;
// glisser une barre sur un autre jour décale ses dates (même durée en jours ouvrés), sur une autre ligne change le technicien.
const shiftWork = (isoD, n) => { const d = new Date(isoD + "T12:00:00"); let k = Math.abs(n); const st = n < 0 ? -1 : 1; while (k > 0) { d.setDate(d.getDate() + st); if (d.getDay() % 6) k--; } return iso(d); };
const workCount = (a, b) => { let n = 0; const d = new Date(a + "T12:00:00"), e = new Date(b + "T12:00:00"); while (d <= e) { if (d.getDay() % 6) n++; d.setDate(d.getDate() + 1); } return Math.max(1, n); };
const firstWork = isoD => { const d = new Date(isoD + "T12:00:00"); while (!(d.getDay() % 6)) d.setDate(d.getDate() + 1); return iso(d); };
// v328 (demandé : « on ne voit pas les noms des mois et des semaines » + « deux plannings : un pour le responsable SAV avec les techniciens,
// un où les chefs de projet demandent des interventions ») : en-tête sur trois bandes (mois · semaine S46 · jour) ; sous-vues
// « Techniciens » (équipe SAV) et « Demandes d'intervention » (une seule ligne : jours libres, demandes ; CdP = seulement celle-ci).
const isoWeek = isoD => { const d = new Date(isoD + "T12:00:00"); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4, 12); return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7); };
const runs = (days, keyOf) => { const out = []; days.forEach((d, i) => { const k = keyOf(d); if (out.length && out[out.length - 1].k === k) out[out.length - 1].n++; else out.push({ k, d, i, n: 1 }); }); return out; };
const monthName = isoD => { const t = new Date(isoD + "T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); };
const DOW = ["di", "lu", "ma", "me", "je", "ve", "sa"];
// v332 (demandé : « une seule page : calendrier grisé pour la vue CdP, vue complète pour le responsable SAV ; juste les cellules rayées, pas le nom
// du PJ » + « le même système que les autres calendriers, pareil pour les déplacements gauche / droite ») : un seul planning.
// Comme le Calendrier : bande continue (8 semaines avant → 28 semaines après), défilement horizontal, ‹ › = un écran, zoom − +,
// « Aujourd'hui » (la semaine passée à gauche), clic droit maintenu = défiler (pan.js), titre = période visible.
// Équipe SAV : une ligne par technicien (barres à glisser) + ligne « Demandes » (demandes en attente, nom du PJ).
// Chef de projet : mêmes lignes grisées, jours occupés rayés sans nom de PJ ; ses propres demandes nommées ; « + » sur un jour libre.
const ZOOMS = [16, 24, 34, 48, 64];
const addDaysIso = (isoD, n) => { const d = new Date(isoD + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const hatch = (c, bg) => "repeating-linear-gradient(135deg, " + c + " 0 4px, " + (bg || "transparent") + " 4px 8px)";
const isWE = d => { const w = new Date(d + "T12:00:00").getDay(); return w === 0 || w === 6; };
// v335 (demandé : « voir le samedi et le dimanche dans le calendrier SAV ») : tous les jours, week-ends plus étroits (55 %) et grisés.
// Positions en pixels : X[i] = bord gauche du jour i, WD[i] = sa largeur.
function DayHeader({ days, X, WD, labW, W, t0, warnWeeks }) {
  const band = (items, render, h, sticky) => <div style={{ display: "flex", height: h }}>{items.map(it => { const w = X[it.i + it.n - 1] + WD[it.i + it.n - 1] - X[it.i];
    return <div key={it.k + "-" + it.i} style={{ width: w, flexShrink: 0, boxSizing: "border-box", borderLeft: "1px solid " + T.line, padding: "0 6px", display: "flex", alignItems: "center", overflow: sticky ? "visible" : "hidden", whiteSpace: "nowrap" }}>{render(it, w)}</div>; })}</div>;
  return <div style={{ display: "flex", borderBottom: "1px solid " + T.line, background: T.surface, position: "sticky", top: 0, zIndex: 3, width: W }}>
    <div style={{ width: labW, flexShrink: 0, position: "sticky", left: 0, zIndex: 4, background: T.surface, borderRight: "1px solid " + T.line }} />
    <div>
      {band(runs(days, d => d.slice(0, 7)), it => <b style={{ fontSize: 13, fontWeight: 500, color: T.ink900, position: "sticky", left: labW + 6 }}>{monthName(it.d)}</b>, 26, true)}
      {band(runs(days, d => mondayOf(d)), (it, w) => { const wn = warnWeeks && warnWeeks[mondayOf(it.d)]; return <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500, display: "inline-flex", gap: 4, alignItems: "center" }}>
        {wn && <span role="img" aria-label={"Attention : " + wn.join(" ; ")} title={wn.join("\n")} style={{ display: "inline-flex", color: T.amber600 }}><NavIcon name="warning" size={14} /></span>}S{isoWeek(it.d)}{w >= 120 ? " · du " + fd(mondayOf(it.d)) : ""}</span>; }, 22)}
      <div style={{ display: "flex", borderTop: "1px solid " + T.line }}>{days.map((d, i) => { const wd = new Date(d + "T12:00:00").getDay(), today = d === t0, we = wd === 0 || wd === 6;
        return <div key={d} style={{ width: WD[i], flexShrink: 0, boxSizing: "border-box", borderLeft: (wd === 1 ? "2px solid " : "1px solid ") + T.line, textAlign: "center", padding: "3px 0", background: we ? T.surfaceAlt : undefined, boxShadow: today ? "inset 1px 0 0 " + T.ink900 + ", inset -1px 0 0 " + T.ink900 : undefined }}>
          {/* v771 (audit SAV, point 1 ; règle V742) : aujourd'hui en encre — date soulignée, deux traits fins, jamais un fond orange */}
          {WD[i] >= 30 && <div style={{ fontSize: 12, color: today ? T.ink900 : T.ink500, fontWeight: 500 }}>{DOW[wd]}</div>}
          <div style={{ fontSize: WD[i] >= 28 ? 13 : 12, fontWeight: 600, color: we ? T.ink500 : T.ink900, textDecoration: today ? "underline" : "none", textUnderlineOffset: 3, fontVariantNumeric: "tabular-nums" }}>{WD[i] >= 16 ? d.slice(8, 10) : ""}</div></div>; })}</div>
    </div></div>;
}
// ligne du planning : nom collé à gauche, piste à droite (hors du composant : pas de remontage pendant un glisser)
function SRow({ label, sub, children, h = 40, ink, labW, width, grey }) {
  return <div style={{ display: "flex", borderBottom: "1px solid " + T.line, width, minHeight: h, background: grey ? T.surface : undefined }}>
    <div style={{ width: labW, flexShrink: 0, position: "sticky", left: 0, zIndex: 2, background: grey ? T.surface : T.card, borderRight: "1px solid " + T.line, padding: "0 12px", display: "flex", flexDirection: "column", justifyContent: "center", boxSizing: "border-box" }}>
      <span style={{ fontSize: FZ.sm, fontWeight: 600, color: ink || T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>{sub && <span style={{ fontSize: 12, color: T.ink500 }}>{sub}</span>}</div>
    <div style={{ position: "relative", flex: 1, minHeight: h }}>{children}</div></div>;
}
// v335 (demandé : « les demandes des CdP ne sont pas assez claires : au lieu de répéter la case chaque jour, un long trait sur le nombre de jours ») :
// une barre par demande en attente, rangée sur des pistes sans chevauchement (première piste libre).
const laneUp = items => { const ends = []; return items.map(it => { let k = ends.findIndex(e => e < it.from); if (k < 0) { k = ends.length; ends.push(it.to); } else ends[k] = it.to; return { ...it, lane: k }; }); };
// v379 (demandé : « dans l'équipe, sélectionner ou non les personnes et avoir leur calendrier pour indiquer leurs jours off et leurs congés ») :
// sous-page Disponibilités — une ligne par personne (compte ou non dans les ressources, jours off chaque semaine), calendrier de 12 semaines
// (clic sur un jour : disponible → jour off → congés → disponible ; « Congés du … au … »), ligne « Disponibles » en bas. Enregistré tout de suite.
// v422 (demandé : « le responsable SAV bloque à T0 + X semaines la possibilité aux CdP de réserver ») : fermeture des réservations et taille d'équipe
function ResaPanel({ resa, onResa, n }) {
  const r = resa || { lockWeeks: 0, team: 2 }, until = lockUntil(r, todayIso());
  const num = (k, v) => onResa({ ...r, [k]: Math.max(k === "team" ? 1 : 0, Math.round(Number(v) || 0)) });
  return <Panel soft level={2} title="Réservation par les chefs de projet">
    <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center", fontSize: FZ.sm, color: T.ink700 }}>
      <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>Réservations fermées sur les <input type="number" min={0} max={52} value={r.lockWeeks} onChange={e => num("lockWeeks", e.target.value)} aria-label="Semaines fermées aux chefs de projet" style={{ ...inp(), width: 64 }} /> prochaines semaines</label>
      <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>Une équipe = <input type="number" min={1} max={6} value={r.team} onChange={e => num("team", e.target.value)} aria-label="Personnes par équipe" style={{ ...inp(), width: 56 }} /> personnes</label>
      <span style={{ color: until ? T.amber600 : T.ink500, fontWeight: 500 }}>{until ? "Les chefs de projet réservent à partir du " + fdd(until) : "Les chefs de projet réservent dès aujourd'hui"}</span>
    </div>
    <HowTo label="Comment ça marche ?">Pour un chef de projet, un jour est réservable si au moins une équipe ({r.team} personnes) est libre ; s'il ne reste qu'{r.team > 2 ? "une partie d'une équipe" : "une personne"}, la demande est « sous réserve » de votre acceptation ; si personne n'est libre, le jour est complet. {n} personne{n > 1 ? "s" : ""} compte{n > 1 ? "nt" : ""} dans les ressources ; un jour « non dispo » ou en congés ne compte pas.</HowTo>
  </Panel>;
}
function DispoView({ techs, dispo, inters, onSave, onTeam, resa, onResa }) {
  const t0 = todayIso(), days = useMemo(() => { const out = []; let d = addDaysIso(mondayOf(t0), -56); const end = (Number(t0.slice(0, 4)) + 1) + "-12-31"; while (d <= end && out.length < 600) { if (!isWE(d)) out.push(d); d = addDaysIso(d, 1); } return out; }, [t0]); // v423 : 8 semaines de passé ; v871 (demandé : « voir toute l'année 2027 ») : jusqu'au 31 décembre de l'année suivante, comme le planning des équipes (ex-100 jours ouvrés, arrêt vers février)
  const dispoSc = useRef(null); useEffect(() => { const el = dispoSc.current; if (el) el.scrollLeft = 40 * 46; }, []); // ouverture sur la semaine en cours (v793 : cases de 46 px)
  const [form, setForm] = useState(null); // { name, from, to, kind }
  // v872 (demandé : « pouvoir réduire le cadran équipe ») : « Équipe et ressources » se replie en une ligne ; choix gardé sur l'appareil
  const [teamOpen, setTeamOpen0] = useState(() => { try { return localStorage.getItem("enogia_sav_team_open") !== "0"; } catch (e) { return true; } });
  const setTeamOpen = v => { setTeamOpen0(v); try { localStorage.setItem("enogia_sav_team_open", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const P = n => dispo[n] || {};
  const setP = (n, patch) => onSave({ ...dispo, [n]: { ...P(n), ...patch } });
  const cycle = (n, d) => { const cur = (P(n).days || {})[d], next = !cur ? "nondispo" : cur === "nondispo" || cur === "off" ? "conge" : cur === "conge" ? "formation" : ""; onSave(setAbsence(dispo, n, d, d, next)); }; // v422 : non dispo, puis congés, puis disponible
  const coarse = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches; // v443 (audit) : cases de 40 px au doigt
  // v793 (maquette v793, B1) : cases de 46 px, en-tête « lu 7 » sur une ligne (semaine au-dessus des lundis), une case dit ce qu'elle est en mots courts
  // (n° du PJ en intervention, « pas d'int. », « congés », « form. ») ; « Disponibles » en gris, rouge seulement sous la taille d'une équipe
  const CW = 46, LW = coarse ? 150 : 210, busyOf = (n, d) => Object.values(inters || {}).find(i => i && i.a && i.b && i.st !== "Annulée" && i.a <= d && i.b >= d && [i.resp, ...(i.who || [])].includes(n));
  const tone = { nondispo: [T.amber600, "pas d'int."], off: [T.amber600, "pas d'int."], conge: [T.violet600, "congés"], formation: [T.teal600, "form."] };
  const cnt = d => availTechs(techs, dispo, d).length, team = (resa && resa.team) || 2;
  // v848 (maquette v848-telephone-lot8) : au téléphone, un jour à la fois (◀ ▶), une ligne par personne avec son état en mots ; toucher = état suivant
  const phone = useIsPhone(), [di, setDi] = useState(null), i0 = Math.max(0, days.findIndex(d => d >= t0)), dI = di == null ? i0 : di, dSel = days[dI];
  const WORD = { nondispo: "Pas d'intervention", off: "Pas d'intervention", conge: "Congés", formation: "Formation" };
  const phoneDay = <Panel soft level={2} title="Disponibilités du jour">
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
      <IconBtn icon="caretLeft" label="Jour précédent" size={44} disabled={dI <= 0} onClick={() => setDi(Math.max(0, dI - 1))} />
      <div style={{ textAlign: "center" }}><b style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 500, color: T.ink900 }}>{fdd(dSel)}</b>
        <div style={{ fontSize: 12, color: T.ink500 }}>{dSel === t0 ? "aujourd'hui · " : ""}S{isoWeek(dSel)} · {cnt(dSel)} disponible{cnt(dSel) > 1 ? "s" : ""}{cnt(dSel) < team ? ", moins d'une équipe" : ""}</div></div>
      <IconBtn icon="caretRight" label="Jour suivant" size={44} disabled={dI >= days.length - 1} onClick={() => setDi(Math.min(days.length - 1, dI + 1))} />
    </div>
    {techs.map(n => { const p = P(n), k = (p.days || {})[dSel], why = unavailableWhy(dispo, n, dSel), busy = busyOf(n, dSel), tn = tone[k];
      return <button key={n} type="button" disabled={!!p.exclu} onClick={() => cycle(n, dSel)} aria-label={n + " le " + fdd(dSel) + " : " + (p.exclu ? "hors ressources" : WORD[k] || why || "disponible") + ". Toucher pour changer"}
        style={{ all: "unset", boxSizing: "border-box", width: "100%", display: "flex", alignItems: "center", gap: 10, minHeight: 48, borderTop: "1px solid " + T.line, cursor: p.exclu ? "default" : "pointer", opacity: p.exclu ? 0.5 : 1, fontSize: 14, color: T.ink900 }}>
        <span style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>{n}{busy ? <span style={{ display: "block", fontSize: 12, fontWeight: 400, color: T.ink500 }}>en intervention{busy.pj ? " · " + busy.pj : ""}</span> : null}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: tn ? tn[0] : why ? T.ink500 : T.ink700 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: tn ? tn[0] : why ? T.ink300 : T.emerald600 }} />{p.exclu ? "hors ressources" : WORD[k] || (why ? why : "Disponible")}</span>
      </button>; })}
    <div style={{ fontSize: 12, color: T.ink500, marginTop: 8 }}>Toucher une ligne : pas d'intervention, puis congés, puis formation, puis disponible</div>
  </Panel>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Panel soft level={2} title="Équipe et ressources" right={<span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginLeft: "auto" }}>
      <button type="button" aria-expanded={teamOpen} aria-controls="sav-team-list" onClick={() => setTeamOpen(!teamOpen)} style={{ ...linkBtn(), fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 6px" }}>
        {teamOpen ? "Réduire" : "Afficher"}<span aria-hidden="true" style={{ display: "inline-flex", transform: teamOpen ? "rotate(180deg)" : "none" }}><NavIcon name="chevronDown" size={14} /></span></button>
      <MoreMenu label="Autres actions : équipe" items={[{ label: "Modifier la liste (" + techs.length + ")", onClick: onTeam }]} /></span>}>
      {!teamOpen ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>{(() => { const res = techs.filter(n => !P(n).exclu), av = res.filter(n => !unavailableWhy(dispo, n, t0)).length;
        return techs.length ? res.length + " dans les ressources sur " + techs.length + " · " + av + " disponible" + (av > 1 ? "s" : "") + " aujourd'hui" : "Aucun technicien"; })()}</div>
      : <div id="sav-team-list" style={{ display: "flex", flexDirection: "column" }}>{!techs.length ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun technicien : « Modifier la liste » pour ajouter l'équipe.</div>
      : techs.map(n => { const p = P(n), why = unavailableWhy(dispo, n, t0); return <div key={n} className="e-act-scope" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "4px 0", borderTop: "1px solid " + T.line }}>
        {/* v771 (audit SAV, point 6) : interrupteur (Chip toggle) au lieu de la case du navigateur ; l'action de ligne en lien, visible au survol */}
        <Chip toggle on={!p.exclu} onClick={() => setP(n, { exclu: !p.exclu })} title={p.exclu ? "Hors ressources : cliquer pour le compter" : "Compte dans les ressources : cliquer pour le retirer"} style={{ minWidth: 200, fontSize: FZ.sm, fontWeight: 600 }}>{n}</Chip>
        <span style={{ fontSize: 12, color: T.ink500, flex: 1, minWidth: 120 }}>{p.exclu ? "hors ressources" : why ? why.toLowerCase() + " aujourd'hui" : "disponible aujourd'hui"}</span>
        <button type="button" className="e-act" onClick={() => setForm({ name: n, from: t0, to: t0, kind: "conge" })} style={{ ...linkBtn(), fontSize: 13 }}>Non dispo ou congés</button>
      </div>; })}</div>}
      {form && <form onSubmit={e => { e.preventDefault(); if (form.from && form.to >= form.from) { onSave(setAbsence(dispo, form.name, form.from, form.to, form.kind)); setForm(null); } }}
        style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", background: T.surfaceAlt, borderRadius: 8, padding: "8px 10px", fontSize: FZ.sm }}>
        <b>{form.name}</b>
        <select value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value }))} aria-label="Type d'absence" style={{ ...inp(), width: 250 }}><option value="conge">Congés</option><option value="nondispo">Non dispo (journée travaillée, pas d'intervention)</option><option value="formation">Formation</option><option value="">Disponible (effacer)</option></select>
        du <input type="date" value={form.from} onChange={e => setForm(f => ({ ...f, from: e.target.value, to: f.to < e.target.value ? e.target.value : f.to }))} aria-label="Du" style={{ ...inp(), width: 150 }} />
        au <input type="date" value={form.to} min={form.from} onChange={e => setForm(f => ({ ...f, to: e.target.value }))} aria-label="Au" style={{ ...inp(), width: 150 }} />
        <Btn size="sm" v="pri" type="submit" disabled={!form.from || !form.to || form.to < form.from}>Enregistrer</Btn><Btn size="sm" v="ghost" onClick={() => setForm(null)}>Annuler</Btn>
        <span style={{ fontSize: 12, color: T.ink500 }}>Samedis et dimanches ignorés</span></form>}
    </Panel>
    <ResaPanel resa={resa} onResa={onResa} n={techs.filter(n => !P(n).exclu).length} />
    {phone ? phoneDay : <Panel soft level={2} title="Calendrier des disponibilités" pad={0} right={<span style={{ fontSize: 12, color: T.ink500, padding: "12px 14px 0 0" }}>Clic sur un jour : pas d'intervention, puis congés, puis formation, puis disponible</span>}>
      <div ref={dispoSc} style={{ overflowX: "auto" }}><div style={{ width: LW + days.length * CW }}>
        <div style={{ display: "flex", position: "sticky", top: 0, background: T.surface, borderBottom: "1px solid " + T.line }}>
          <div style={{ width: LW, flexShrink: 0, position: "sticky", left: 0, background: T.surface, zIndex: 2 }} />
          {days.map(d => { const w = new Date(d + "T12:00:00").getDay(); return <div key={d} style={{ width: CW, flexShrink: 0, textAlign: "center", fontSize: 12, padding: "3px 0", borderLeft: (w === 1 ? "2px solid " : "1px solid ") + T.line, boxShadow: d === t0 ? "inset 1px 0 0 " + T.ink900 + ", inset -1px 0 0 " + T.ink900 : undefined, textDecoration: d === t0 ? "underline" : "none", textUnderlineOffset: 3 }}>
            <div style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap", minHeight: 16 }}>{w === 1 ? "S" + isoWeek(d) : ""}</div><div style={{ whiteSpace: "nowrap", color: d === t0 ? T.ink900 : T.ink500, fontWeight: d === t0 ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{DOW[w]} {Number(d.slice(8, 10))}</div></div>; })}
        </div>
        {techs.map(n => { const p = P(n); return <div key={n} style={{ display: "flex", borderBottom: "1px solid " + T.line, opacity: p.exclu ? 0.5 : 1 }}>
          <div style={{ width: LW, flexShrink: 0, position: "sticky", left: 0, zIndex: 1, background: T.card, padding: "0 12px", display: "flex", alignItems: "center", fontSize: FZ.sm, fontWeight: 600, color: T.ink900, borderRight: "1px solid " + T.line, minHeight: 34 }}>{n}</div>
          {days.map(d => { const k = (p.days || {})[d], why = unavailableWhy(dispo, n, d), wk = !k && !p.exclu && why, busy = busyOf(n, d), tn = tone[k];
            return <button key={d} type="button" disabled={!!p.exclu} onClick={() => cycle(n, d)} title={n + " · " + fdd(d) + " : " + (why || "disponible") + (busy ? " · en intervention" + (busy.pj ? " (" + busy.pj + ")" : "") : "")} aria-label={n + ", " + fdd(d) + " : " + (why || "disponible")}
              style={{ width: CW, flexShrink: 0, minHeight: coarse ? 40 : 34, border: "none", borderLeft: (new Date(d + "T12:00:00").getDay() === 1 ? "2px solid " : "1px solid ") + T.line, padding: 0, cursor: p.exclu ? "default" : "pointer", fontFamily: T.font, fontSize: 12, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden",
                background: tn ? "transparent" : wk ? hatch("color-mix(in srgb, " + T.ink300 + " 30%, transparent)", "transparent") : busy ? T.info100 : "transparent", color: tn ? tn[0] : T.info600 }}>{tn ? tn[1] : busy ? (busy.pj || "interv.") : ""}</button>; })}
        </div>; })}
        <div style={{ display: "flex", background: T.surface }}>
          <div style={{ width: LW, flexShrink: 0, position: "sticky", left: 0, background: T.surface, padding: "0 12px", display: "flex", alignItems: "center", fontSize: 12, fontWeight: 600, color: T.ink700, minHeight: 30, borderRight: "1px solid " + T.line }}>Disponibles</div>
          {days.map(d => { const c = cnt(d), low = c < team; return <div key={d} title={low ? "Moins d'une équipe libre (" + team + " personnes)" : undefined} style={{ width: CW, flexShrink: 0, textAlign: "center", fontSize: 12, fontWeight: low ? 600 : 500, lineHeight: "30px", borderLeft: "1px solid " + T.line, color: low ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{c}</div>; })}
        </div>
      </div></div>
      <div style={{ padding: "8px 14px", fontSize: 12, color: T.ink500, display: "flex", gap: 14, flexWrap: "wrap", borderTop: "1px solid " + T.line }}>
        <span>« pas d'int. » = journée travaillée, pas d'intervention</span><span>« Disponibles » = personnes qui comptent pour le planning des chefs de projet, en rouge sous une équipe ({team})</span></div>
    </Panel>}
  </div>;
}
// v697 (retours du SAV : « planning des équipes → ajouter non attribué ») : interventions datées sans technicien ; glisser une barre sur la ligne
// d'une personne la lui attribue (même déplacement que les autres barres)
function UnassignedRow({ inters, days, labW, W, span, pxOf, cellLine, dayBg, dnd, nomOf, onOpenInter }) {
  const L = unassigned(inters);
  return <SRow labW={labW} width={W} label="Non attribué" sub={L.length ? L.length + " sans technicien" : "aucune"} h={40}>
    {days.map(d => <div key={d} style={{ ...cellLine(d), background: dayBg(d) }} />)}
    {L.map(b => { const sp = span(b.from, b.to); if (!sp) return null; const pos = pxOf(sp[0], sp[1]), payload = { id: b.id, tech: "", lead: true, grab: 0 }, dp = dnd.dragProps(payload);
      return <button key={b.id} type="button" {...dp} onClick={() => onOpenInter(b.id)} title={b.id + " · " + b.pj + " · " + (nomOf(b.pj) || "") + " · " + fd(b.from) + " → " + fd(b.to) + " · sans technicien : glisser sur la ligne d'une personne pour l'attribuer"}
        style={{ position: "absolute", top: 5, bottom: 5, ...pos, borderRadius: 4, boxSizing: "border-box", border: "1.5px dashed " + T.amber600, background: hatch(T.amber100, T.card), color: T.amber600, fontSize: 12, fontWeight: 500, textAlign: "left", padding: "0 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "grab", fontFamily: T.font, pointerEvents: dnd.drag ? "none" : "auto" }}>{b.pj}{pos.width > 120 ? " · " + (nomOf(b.pj) || b.id) : ""}</button>; })}
  </SRow>;
}
// v823 : titre de la période vue, seul redessiné au défilement
function VisTitle({ reg, days }) {
  const [v, setV] = useState([0, 0]);
  useEffect(() => { reg.current = setV; return () => { reg.current = null; }; }, [reg]);
  const f = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  return days[v[0]] && days[v[1]] ? f(days[v[0]]) + " → " + f(days[v[1]]) + " " + days[v[1]].slice(0, 4) : "";
}
// v840 (lot 4 du téléphone, maquette v840-telephone-lot4 validée : « Go, lot 4 ») : au téléphone, la grille personnes × jours devient la
// semaine lue jour par jour (weekDays) : qui, quel PJ, quoi, jusqu'à quand ; les absences en une ligne. Vue chef de projet : l'état du
// jour (complet, sous réserve, libre) et « Proposer ce jour », sans les noms (comme la grille). Mêmes données que la grille.
function SavPhonePlan({ inters, techs, dispo, nomOf, onOpenInter, cdpMode, slotOf, onRequest, myName, pendN, onDemandes, colorOf }) {
  const t0 = todayIso(), [mon, setMon] = useState(() => mondayOf(t0)), [who, setWho] = useState("all");
  const W = useMemo(() => weekDays(inters, techs, dispo, mon), [inters, techs, dispo, mon]);
  const last = W[W.length - 1].d, mine = it => !myName || it.people.some(p => p.toLowerCase() === String(myName).toLowerCase());
  const until = (it, d) => (it.to === it.from ? "" : it.to === d ? "dernier jour" : "jusqu'au " + fd(it.to));
  const card = { background: T.card, borderRadius: 14, padding: "10px 12px", boxShadow: T.shadowCard, boxSizing: "border-box" };
  return <section aria-label="Planning de la semaine" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button type="button" onClick={() => setMon(addDaysIso(mon, -7))} aria-label="Semaine précédente" style={{ ...btn("ghost", "sm"), minWidth: 44, minHeight: 44 }}>‹</button>
      <b style={{ flex: 1, textAlign: "center", fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZ.lg, color: T.ink900 }}>{fd(mon)} → {fd(last)}</b>
      <button type="button" onClick={() => setMon(addDaysIso(mon, 7))} aria-label="Semaine suivante" style={{ ...btn("ghost", "sm"), minWidth: 44, minHeight: 44 }}>›</button>
    </div>
    <div role="group" aria-label="Filtres du planning" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
      {!cdpMode && <><Chip on={who === "all"} onClick={() => setWho("all")} style={{ flex: "none", minHeight: 36 }}>Toute l'équipe</Chip>
        {myName && techs.some(t => t.toLowerCase() === String(myName).toLowerCase()) && <Chip on={who === "me"} onClick={() => setWho("me")} style={{ flex: "none", minHeight: 36 }}>Moi</Chip>}</>}
      {mon !== mondayOf(t0) && <Chip on={false} onClick={() => setMon(mondayOf(t0))} style={{ flex: "none", minHeight: 36 }}>Cette semaine</Chip>}
      {!cdpMode && pendN > 0 && <Chip on={false} onClick={onDemandes} count={pendN} style={{ flex: "none", minHeight: 36 }}>Demandes</Chip>}
    </div>
    {(() => { const seen = new Set(); return W.map(day => { const L = cdpMode ? [] : day.items.filter(it => who === "all" || mine(it)), past = day.d < t0, isT = day.d === t0, sl = slotOf(day.d);
      return <div key={day.d}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "10px 2px 6px", fontSize: FZ.md, fontWeight: 600, color: past ? T.ink500 : T.ink900 }}>
          <span style={isT ? { textDecoration: "underline", textUnderlineOffset: 4 } : undefined}>{isT ? "Aujourd'hui, " : ""}{fdd(day.d)}</span>
          {!cdpMode && <span style={{ fontSize: FZ.xs, fontWeight: 400, color: T.ink500 }}>{L.length ? L.length + " intervention" + (L.length > 1 ? "s" : "") : "aucune intervention"}</span>}
        </div>
        {cdpMode ? <div style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ flex: 1, fontSize: FZ.sm, color: T.ink700 }}>{past ? "passé" : !sl ? "—" : sl.state === "full" ? "Complet" : sl.state === "lock" ? "Réservations fermées" : sl.state === "some" ? "Possible sous réserve d'acceptation" : "Libre"}</span>
            {!past && sl && (sl.state === "free" || sl.state === "some") && <Btn size="sm" onClick={() => onRequest(day.d)}>Proposer ce jour</Btn>}
          </div>
        : L.map(it => <button key={it.id} type="button" onClick={() => onOpenInter(it.id)} aria-label={"Ouvrir l'intervention " + it.id}
            style={{ ...card, display: "grid", gridTemplateColumns: "72px minmax(0,1fr)", gap: 10, width: "100%", border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900, marginBottom: 6, minHeight: 56 }}>
            <span style={{ fontSize: FZ.sm, fontWeight: 500, color: T.ink700, overflowWrap: "anywhere" }}>{it.people.join(", ")}</span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={it.pj} /><span style={{ fontSize: FZ.sm, fontWeight: 500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.type || it.st || "Intervention"}</span></span>
              <span style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, fontSize: FZ.xs, color: T.ink500 }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", flex: "none", background: colorOf(it.st) }} />{[it.st === "À planifier" ? "dates à confirmer" : it.st, until(it, day.d), nomOf(it.pj)].filter(Boolean).join(" · ")}</span>
            </span></button>)}
        {!cdpMode && day.off.filter(o => (who === "all" || o.name.toLowerCase() === String(myName || "").toLowerCase()) && !seen.has(o.name + o.to) && seen.add(o.name + o.to)).map(o => <div key={o.name} style={{ fontSize: FZ.xs, color: T.ink500, padding: "8px 12px", border: "1px dashed " + T.line, borderRadius: 12, marginBottom: 6 }}>{o.name} : {o.why.toLowerCase()}{o.to !== day.d ? " jusqu'au " + fd(o.to) : ""}</div>)}
      </div>; }); })()}
  </section>;
}
function PlanningView({ teamView, tickets, resa, inters, demandes, techs, canEdit, isAdmin, nomOf, me, myName, myPjs, onOpenInter, onTeam, onRequest, onAnswer, onCancel, onDelete, onMove, dispo, onDispo, onChangeDates, onCancelChange, onAnswerChange }) {
  const t0 = todayIso(), phone = useIsPhone();
  const [z, setZ0] = useState(() => { try { const v = localStorage.getItem("enogia_sav_zoom"); return v != null && ZOOMS[+v] ? +v : 3; } catch (e) { return 3; } });
  const setZ = n => { const v = Math.max(0, Math.min(ZOOMS.length - 1, n)); setZ0(v); try { localStorage.setItem("enogia_sav_zoom", String(v)); } catch (e) { /* stockage indisponible */ } };
  const colPx = ZOOMS[z], labW = 170;
  const days = useMemo(() => planDays(t0, inters), [t0, inters]); // v697 (retours du SAV : « date d'arrêt du planning à N+1 ») : 6 mois de passé → 31 décembre de l'année suivante
  const N = days.length;
  const { X, WD, idxOf, W } = useMemo(() => { const X = [], WD = [], idxOf = {}; let x = 0; days.forEach((d, i) => { const w = isWE(d) ? Math.round(colPx * 0.55) : colPx; X.push(x); WD.push(w); idxOf[d] = i; x += w; }); return { X, WD, idxOf, W: labW + x }; }, [days, colPx]);
  const idxAt = px => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (X[m] <= px) lo = m; else hi = m - 1; } return lo; };
  const scRef = useRef(null), visSet = useRef(null), first = useRef(null); // v823 : la période vue ne redessine que le titre (VisTitle), plus tout le planning à chaque défilement
  const onScroll = () => { const el = scRef.current; if (!el) return; const a = idxAt(el.scrollLeft), b = Math.max(a, idxAt(el.scrollLeft + el.clientWidth - labW - 1));
    first.current = days[a]; if (visSet.current) visSet.current(v => (v[0] === a && v[1] === b ? v : [a, b])); };
  const goToday = () => { const el = scRef.current; if (!el) return; const i = idxOf[t0] ?? days.findIndex(d => d >= t0); el.scrollLeft = Math.max(0, X[idxOf[mondayOf(t0)] ?? i] || 0); onScroll(); }; // v771 (choix B) : la frise s'ouvre sur le lundi de la semaine en cours
  const page = dir => { const el = scRef.current; if (el) el.scrollBy({ left: dir * Math.round((el.clientWidth - labW) * 0.85), behavior: smooth() }); };
  // à l'ouverture : la semaine passée à gauche ; au zoom : garder le premier jour visible
  useEffect(() => { const el = scRef.current; if (!el) return; if (first.current == null) goToday(); else { el.scrollLeft = X[idxOf[first.current] || 0]; onScroll(); } }, [colPx]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement au changement d'échelle, pas à chaque défilement
  const outs = offTeam(inters, techs);
  // v804 : jours d'absence d'une personne regroupés en périodes (un week-end entre deux jours d'une même absence en fait partie)
  const offRuns = tc => { const out = []; let cur = null, gap = [];
    days.forEach((d, i) => { if (isWE(d)) { if (cur) gap.push(i); return; } const why = unavailableWhy(dispo, tc, d);
      if (why && cur && cur.why === why) { cur.i1 = i; gap = []; } else { if (cur) out.push(cur); cur = why ? { why, i0: i, i1: i } : null; gap = []; } });
    if (cur) out.push(cur); return out; }; // v802 : une intervention d'une personne hors de l'équipe garde sa ligne
  // v806 (demandé : « si on a le message ticket d'un autre projet, mettre un petit triangle warning sur le planning au niveau de la semaine ») :
  // une intervention liée à un ticket d'un autre projet (linkProblem) marque ses semaines et sa barre
  const badLinks = {}, warnWeeks = {}; Object.entries(inters || {}).forEach(([id, i]) => { const m = linkProblem(tickets, i.pj, i.tk); if (!m) return; badLinks[id] = id + " · " + m; const { a, b } = interDates(i); if (!a) return;
    for (let d = mondayOf(a); d <= b; d = addDaysIso(d, 7)) (warnWeeks[d] = warnWeeks[d] || []).push(badLinks[id]); });
  const { bars, clash, load } = useMemo(() => ({ bars: planBars(inters, techs), clash: clashSet(inters), load: dayLoad(inters, techs, days) }), [inters, techs, days]), loadOf = {}; // v823 : pas recalculé à chaque rendu
  /* v425 : conflits de personnes */ load.forEach(x => { loadOf[x.d] = x; });
  const dems = Object.entries(demandes).map(([id, d]) => ({ id, ...d })).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  const isMine = d => d.byEmail && me && d.byEmail.toLowerCase() === me.toLowerCase();
  const pend = dems.filter(d => d.st === "attente"), mine = dems.filter(isMine), chgs = dems.filter(changeOf); // v589 : changements de date demandés
  const toPlan = Object.entries(inters).filter(([, i]) => i && i.st !== "Annulée" && (!i.a || !i.b || !i.resp || i.st === "À planifier") && !["Réalisée", "Validée", "Non validée"].includes(i.st));
  const [notes, setNotes] = useState({});
  const firstAct = chgs.length ? "c" + chgs[0].id : pend.length ? "d" + dems.find(d => d.st === "attente").id : null; // v771 (point 3) : une seule action pleine, la première demande
  const dnd = usePointerDnD();
  const pendBars = laneUp(pend.map(p => { const L = workDaysFrom(p.date, Math.max(1, +p.days || 1)); return { ...p, from: L[0], to: L[L.length - 1], n: L.length }; }).sort((a, b) => a.from.localeCompare(b.from)));
  const lanes = pendBars.reduce((m, b) => Math.max(m, b.lane + 1), 0), LANE = 24, demH = 8 + lanes * LANE + 30;
  const pendOn = d => pendBars.filter(p => p.from <= d && p.to >= d);
  // v377 : vue chef de projet = une seule ligne « SAV / MES » ; le responsable SAV peut la voir (« Vue chef de projet ») et régler la règle
  const see = canEdit || !!teamView, [asCdp, setAsCdp] = useState(false), cdpMode = !see || asCdp; // v849 : see = voir le planning de l'équipe (noms, interventions)
  const team = (resa && resa.team) || 2, lockTo = lockUntil(resa, t0); // v422 : taille d'équipe, réservations fermées jusqu'à lockTo (exclu)
  const slots = slotDays(inters, techs, pend, days, dispo, team).map(x => (lockTo && x.d >= t0 && x.d < lockTo && !isWE(x.d) ? { ...x, state: "lock" } : x)), availToday = availTechs(techs, dispo, t0).length;
  const segs = []; slots.forEach((x, i) => { const st = isWE(x.d) ? "we" : x.state, last = segs[segs.length - 1];
    if (last && last.st === st && last.i1 === i - 1) { last.i1 = i; last.left = Math.min(last.left, x.left); } else segs.push({ st, i0: i, i1: i, left: x.left }); });
  // v335 : « Planifiée » = dates validées avec le client (barre pleine) ; « À planifier » avec dates = pas encore validée (barre en pointillés hachurée)
  const tentative = st => st === "À planifier";
  const barColor = st => st === "Réalisée" || st === "Validée" ? [T.emerald100, T.emerald600] : st === "En cours" ? [T.accentSoft || T.teal100, T.accentInk || T.teal600] : isDarkMode() ? ["color-mix(in srgb, " + T.info500 + " 45%, " + T.card + ")", T.ink900] : [T.info100, T.info600]; // v771 (point 4) : en sombre, barre plus claire et texte foncé
  const moveTo = (p, tech, day) => {
    const i = inters[p.id]; if (!i || !i.a || !i.b) return;
    const len = workCount(i.a, i.b), a = shiftWork(firstWork(day), -(p.grab || 0)), b = workDaysFrom(firstWork(a), len)[len - 1], patch = { a: firstWork(a), b };
    if (tech !== p.tech) { if (p.lead) { patch.resp = tech; patch.who = (i.who || []).filter(x => x !== tech); } else patch.who = [...new Set((i.who || []).map(x => (x === p.tech ? tech : x)))].filter(x => x !== i.resp); }
    if (patch.a === i.a && patch.b === i.b && tech === p.tech) return;
    onMove(p.id, patch);
  };
  const span = (from, to) => { if (to < days[0] || from > days[N - 1]) return null; const i0 = idxOf[from] ?? (from < days[0] ? 0 : null), i1 = idxOf[to] ?? (to > days[N - 1] ? N - 1 : null); return i0 == null || i1 == null || i1 < i0 ? null : [i0, i1]; };
  const pxOf = (i0, i1) => ({ left: X[i0] + 2, width: X[i1] + WD[i1] - X[i0] - 4 });
  const todayLine = { boxShadow: "inset 1px 0 0 " + T.ink900 + ", inset -1px 0 0 " + T.ink900 };
  const cellLine = d => { const i = idxOf[d]; return { ...(d === t0 ? todayLine : {}), position: "absolute", top: 0, bottom: 0, left: X[i], width: WD[i], boxSizing: "border-box", borderLeft: (new Date(d + "T12:00:00").getDay() === 1 ? "2px solid " : "1px solid ") + T.line }; };
  const dayBg = d => (isWE(d) ? hatch("color-mix(in srgb, " + T.ink300 + " 18%, transparent)", "transparent") : undefined);
  const navBtn = { minWidth: 32, minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: "transparent", color: T.ink700, fontSize: FZ.md, fontWeight: 600, cursor: "pointer", fontFamily: T.font };
  const tools = <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderBottom: "1px solid " + T.line, background: T.surface, flexWrap: "wrap" }}>
    <span aria-live="polite" style={{ fontFamily: T.fontDisplay, fontWeight: 300, fontSize: 20, letterSpacing: "-.01em", color: T.ink900, minWidth: 230, fontVariantNumeric: "tabular-nums" }}><VisTitle reg={visSet} days={days} /></span>
    <div style={{ display: "flex", gap: 4 }}><button type="button" onClick={() => page(-1)} title="Période précédente" aria-label="Période précédente" style={navBtn}>‹</button><button type="button" onClick={() => page(1)} title="Période suivante" aria-label="Période suivante" style={navBtn}>›</button></div>
    <span style={{ flex: 1 }} />
    {see && <Segmented label="Vue du planning" value={asCdp ? "cdp" : "team"} onChange={v => setAsCdp(v === "cdp")} options={[["team", "Équipe"], ["cdp", "Vue chef de projet"]]} />}
    {canEdit && <button type="button" onClick={onDispo} title="Qui compte dans les ressources, jours off et congés" style={{ ...linkBtn(), fontSize: 13 }}>{availToday} disponible{availToday > 1 ? "s" : ""} aujourd'hui</button>}
    {canEdit && <MoreMenu label="Autres actions : planning" items={[{ label: "Équipe (" + techs.length + ")", onClick: onTeam }, { label: "Disponibilités et congés", onClick: onDispo }]} />}
    <div style={{ display: "flex", gap: 4 }}><button type="button" onClick={() => setZ(z - 1)} disabled={z <= 0} aria-label="Dézoomer" title="Voir plus de jours" style={{ ...navBtn, color: z <= 0 ? T.ink300 : T.ink700, cursor: z <= 0 ? "default" : "pointer" }}>−</button>
      <button type="button" onClick={() => setZ(z + 1)} disabled={z >= ZOOMS.length - 1} aria-label="Zoomer" title="Agrandir les jours" style={{ ...navBtn, color: z >= ZOOMS.length - 1 ? T.ink300 : T.ink700, cursor: z >= ZOOMS.length - 1 ? "default" : "pointer" }}>+</button></div>
    <button type="button" onClick={goToday} style={{ ...btn("sec", "sm"), minHeight: 32 }}>Aujourd'hui</button>
  </div>;
  const sw = (bg, extra) => <i aria-hidden="true" style={{ display: "inline-block", width: 22, height: 12, borderRadius: 4, background: bg, ...extra }} />;
  const legend = <div style={{ padding: "8px 14px", fontSize: 12, color: T.ink500, borderTop: "1px solid " + T.line, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
    {!cdpMode ? <>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(T.info100, { borderLeft: "3px solid " + T.info600 })}Planifiée avec le client</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch(T.info100, T.card), { border: "1.5px dashed " + T.info600 })}Dates à confirmer</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch(T.amber100, T.card), { border: "1px dashed " + T.amber500 })}Demande d'un chef de projet</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch("color-mix(in srgb, " + T.violet600 + " 16%, transparent)", "transparent"), { border: "1px solid color-mix(in srgb, " + T.violet600 + " 35%, transparent)" })}Absence (congés, formation…)</span>
      </>
    : <>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(T.info100, { borderLeft: "3px solid " + T.info600 })}Complet</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw("transparent", { border: "1.5px dashed " + T.info600 })}Sous réserve d'acceptation</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw("transparent", { border: "1px solid " + T.line })}Libre</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch(T.amber100, T.card), { border: "1.5px dashed " + T.amber500 })}Ma demande en attente</span>{lockTo && <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch("color-mix(in srgb, " + T.ink300 + " 30%, transparent)", T.surfaceAlt))}Réservation fermée jusqu'au {fdd(addDaysIso(lockTo, -1))}</span>}</>}
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{sw(hatch("color-mix(in srgb, " + T.ink300 + " 18%, transparent)", T.card), { border: "1px solid " + T.line })}Samedi, dimanche</span>{!cdpMode && <><span style={{ flex: 1 }} /><HowTo>Glisser une barre : un autre jour change les dates (même durée), une autre ligne change le technicien ; un clic l'ouvre. « ＋ » dans la ligne Demandes (au survol) : demander une intervention ce jour-là.</HowTo></>}
  </div>;
  const slotMap = {}; slots.forEach(x => { slotMap[x.d] = x; });
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {phone ? <SavPhonePlan {...{ inters, techs, dispo, nomOf, onOpenInter, cdpMode, onRequest, myName }} slotOf={d => slotMap[d]} pendN={pend.length + chgs.length}
      onDemandes={() => { const el = document.getElementById("e-sav-dem"); if (el) el.scrollIntoView({ behavior: smooth(), block: "start" }); }} colorOf={st => barColor(st)[1]} /> :
    <div style={{ background: T.card, boxShadow: T.shadowCard, borderRadius: 20, overflow: "hidden" }}>
      {tools}
      <div ref={scRef} onScroll={onScroll} style={{ overflowX: "auto", overflowY: "hidden" }}>
        <div style={{ width: W }}>
          <DayHeader days={days} X={X} WD={WD} labW={labW} W={W} t0={t0} warnWeeks={warnWeeks} />
          {cdpMode ? <SRow labW={labW} width={W} label="SAV / MES" sub="cliquez un jour pour proposer" h={52}>
            {days.map(d => <div key={d} style={{ ...cellLine(d), background: dayBg(d) }} />)}
            {segs.filter(g => g.st === "lock").map(g => { const pos = pxOf(g.i0, g.i1); return <span key={"l" + g.i0} aria-hidden="true" style={{ position: "absolute", top: 8, bottom: 8, ...pos, boxSizing: "border-box", borderRadius: 4, pointerEvents: "none", background: hatch("color-mix(in srgb, " + T.ink300 + " 30%, transparent)", T.surfaceAlt), color: T.ink500, fontSize: 12, fontWeight: 500, lineHeight: "32px", padding: "0 6px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{pos.width >= 120 ? "Réservation fermée · à partir du " + fdd(lockTo) : ""}</span>; })}
            {segs.filter(g => g.st === "full" || g.st === "some").map(g => { const pos = pxOf(g.i0, g.i1), full = g.st === "full";
              return <span key={g.i0} aria-hidden="true" style={{ position: "absolute", top: 8, bottom: 8, ...pos, boxSizing: "border-box", borderRadius: 4, pointerEvents: "none",
                background: full ? T.info100 : "transparent", border: full ? "none" : "1.5px dashed " + T.info600, borderLeft: full ? "3px solid " + T.info600 : "1.5px dashed " + T.info600,
                color: T.info600, fontSize: 12, fontWeight: 500, lineHeight: "32px", padding: "0 6px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{pos.width >= 64 ? (full ? "Complet" : "Possible sous réserve") : ""}</span>; })}
            {/* v424 (demandé : « la demande du CdP apparaît en jaune hachuré pour qu'il la voie facilement ») */}
            {pendBars.filter(isMine).map(p => { const sp = span(p.from, p.to); if (!sp) return null; const pos = pxOf(sp[0], sp[1]);
              return <span key={"m" + p.id} title={"Ma demande en attente : " + p.pj + " · " + (p.obj || "") + " · " + fd(p.from) + " → " + fd(p.to)} style={{ position: "absolute", top: 6, bottom: 6, ...pos, boxSizing: "border-box", borderRadius: 4, border: "1.5px dashed " + T.amber500, background: hatch(T.amber100, T.card), color: T.amber600, fontSize: 12, fontWeight: 600, lineHeight: "34px", padding: "0 6px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", zIndex: 2, pointerEvents: "none" }}>{pos.width >= 60 ? "Ma demande · " + p.pj : ""}</span>; })}
            {slots.map(x => { const d = x.d; if (d < t0 || isWE(d) || x.state === "full" || x.state === "lock") return null; const i = idxOf[d];
              const lab = (x.state === "free" ? "Libre" : "Possible sous réserve d'acceptation du responsable SAV") + " le " + fdd(d) + " : proposer une intervention";
              return <button key={d} type="button" className="e-sav-slot" onClick={() => onRequest(d)} title={lab} aria-label={lab}
                style={{ position: "absolute", top: 4, bottom: 4, left: X[i] + 1, width: WD[i] - 2, border: "none", borderRadius: 4, background: "transparent", cursor: "pointer", padding: 0, color: T.emerald600, fontSize: 14, fontWeight: 600, fontFamily: T.font }}>
                {x.state === "free" && WD[i] >= 20 ? <span className="e-sav-plus">+</span> : null}</button>; })}
          </SRow> : <>
          {/* ligne Demandes : une barre par demande en attente ; « + » sur un jour ouvré non passé où un technicien est libre (jamais le week-end) */}
          <SRow labW={labW} width={W} label="Demandes" sub={pend.length ? pend.length + " en attente" : "« + » = demander"} h={demH}>
            {days.map(d => { const L = loadOf[d] || { free: 1, team: 0 }, waits = pendOn(d).length, past = d < t0, we = isWE(d), full = L.team > 0 && L.free - waits <= 0;
              return <div key={d} style={{ ...cellLine(d), background: dayBg(d), padding: "0 2px 3px", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                {!past && !we && !full && <button type="button" onClick={() => onRequest(d)} title={"Demander une intervention le " + fdd(d)} aria-label={"Demander une intervention le " + fdd(d)}
                  className="e-sav-add" style={{ width: "100%", minHeight: 24, borderRadius: 4, border: "none", background: "transparent", color: T.ink500, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: T.font, padding: 0, lineHeight: 1 }}>+</button>}
                {!past && !we && full && WD[idxOf[d]] >= 34 && <span style={{ fontSize: 12, color: T.ink500, textAlign: "center", lineHeight: "22px" }}>complet</span>}
              </div>; })}
            {pendBars.map(p => { const sp = span(p.from, p.to); if (!sp) return null; const named = see || isMine(p), pos = pxOf(sp[0], sp[1]);
              const txt = named ? p.pj + " · " + (p.obj || "") : p.by ? "Demande de " + p.by : "Demande en attente"; // v768 : le demandeur se voit pour tous
              return <span key={p.id} title={(named ? "Demande en attente : " + p.pj + " · " + (p.obj || "") + (p.by ? " · " + p.by : "") : "Demande en attente" + (p.by ? " de " + p.by : " d'un autre chef de projet")) + " · " + fd(p.from) + " → " + fd(p.to) + " (" + p.n + " j)"}
                style={{ position: "absolute", top: 6 + p.lane * LANE, height: LANE - 4, ...pos, boxSizing: "border-box", borderRadius: 4, border: "1px dashed " + T.amber500, background: hatch(T.amber100, T.card), color: T.amber600, fontSize: 12, fontWeight: 500, lineHeight: (LANE - 6) + "px", padding: "0 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", pointerEvents: "auto" }}>{pos.width >= 60 ? txt : ""}</span>; })}
          </SRow>
          {techs.length || outs.length ? [...techs, ...outs].map(tc => {
            // v804 (INT-089 : « attribuée à une personne qui a déjà une intervention aux mêmes dates ») : deux interventions qui se chevauchent
            // se dessinaient l'une sur l'autre ; elles prennent chacune leur couloir dans la ligne de la personne (toujours en rouge : conflit)
            const lb = laneUp(bars[tc] || []), nL = Math.max(1, ...lb.map(b => b.lane + 1)), nNow = Math.max(0, ...laneUp((bars[tc] || []).filter(b => b.to >= t0)).map(b => b.lane + 1)), LH = see ? 34 : 28, rh = Math.max(see ? 40 : 32, 8 + nL * LH);
            const blocks = offRuns(tc);
            return <SRow labW={labW} width={W} key={tc} label={tc} sub={outs.includes(tc) ? "hors équipe" : nNow > 1 ? nNow + " interventions en même temps" : undefined} ink={see ? T.ink900 : T.ink500} grey={!see} h={rh}>
            {days.map(d => { const why = !isWE(d) && unavailableWhy(dispo, tc, d); return <div key={d} {...(canEdit ? dnd.dropProps(tc + "|" + d, p => !!p, p => moveTo(p, tc, d)) : {})} title={why ? tc + " · " + why : undefined} style={{ ...cellLine(d), background: dnd.over === tc + "|" + d ? T.amber100 : dayBg(d) }} />; })}
            {/* v804 (demandé : « rendre les jours bloqués hachurés plus jolis quand ils s'enchaînent ») : un seul bloc par période, nommé */}
            {blocks.map(g => { const pos = pxOf(g.i0, g.i1), c = g.why === "Formation" ? T.teal600 : T.violet600;
              return <span key={"off" + g.i0} aria-hidden="true" style={{ position: "absolute", top: 3, bottom: 3, left: pos.left, width: pos.width, boxSizing: "border-box", borderRadius: 6, pointerEvents: "none",
                background: hatch("color-mix(in srgb, " + c + " 16%, transparent)", "color-mix(in srgb, " + c + " 5%, transparent)"), border: "1px solid color-mix(in srgb, " + c + " 35%, transparent)",
                color: c, fontSize: 12, fontWeight: 500, display: "flex", alignItems: "flex-end", padding: "0 6px 3px", overflow: "hidden", whiteSpace: "nowrap" }}>{pos.width >= 64 && !(bars[tc] || []).some(b => b.from <= days[g.i1] && b.to >= days[g.i0]) ? g.why : ""}</span>; })}
            {lb.map(b => { const sp = span(b.from, b.to); if (!sp) return null; const [i0, i1] = sp, pos = pxOf(i0, i1);
              const base = nL > 1 ? { position: "absolute", top: 4 + b.lane * LH, height: LH - 4, ...pos, borderRadius: 4, boxSizing: "border-box" } : { position: "absolute", top: see ? 5 : 6, bottom: see ? 5 : 6, ...pos, borderRadius: 4, boxSizing: "border-box" };
              if (!see) return <span key={b.id} title="Occupé" aria-label={"Occupé du " + fd(b.from) + " au " + fd(b.to)} style={{ ...base, background: hatch(T.ink300, T.surfaceAlt), opacity: tentative(b.st) ? 0.45 : 0.7 }} />;
              const bad = clash.has(b.id + "|" + tc) && b.to >= t0, [bg, ink] = bad ? [T.red100, T.red600] : barColor(b.st), tent = tentative(b.st), payload = { id: b.id, tech: tc, lead: b.lead, grab: 0 }, dp = canEdit ? dnd.dragProps(payload) : { onPointerDown: () => {} };
              return <button key={b.id} type="button" {...dp} onPointerDown={e => { const r = e.currentTarget.getBoundingClientRect(), n = workCount(days[i0], days[i1]); payload.grab = Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * n))) + (b.from < days[0] ? workCount(b.from, days[0]) - 1 : 0); dp.onPointerDown(e); }}
                onClick={() => onOpenInter(b.id)} title={b.id + " · " + b.pj + " · " + (nomOf(b.pj) || "") + " · " + fd(b.from) + " → " + fd(b.to) + (b.lead ? "" : " (appui)") + (tent ? " · à planifier : dates à confirmer avec le client" : " · planifiée") + (bad ? " · CONFLIT : " + tc + " est aussi sur une autre intervention à ces dates" : "")}
                style={{ ...base, border: tent ? "1.5px dashed " + ink : "none", borderLeft: tent ? "1.5px dashed " + ink : "3px solid " + ink, background: tent ? hatch(bg, T.card) : bg, color: ink, fontSize: 12, fontWeight: 500, textAlign: "left", padding: "0 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: canEdit ? "grab" : "pointer", fontFamily: T.font, opacity: b.lead ? 1 : 0.8, pointerEvents: dnd.drag ? "none" : "auto" }}>{/* v771 (point 11) : n° du PJ en première ligne, site en dessous (plus de « Sucrerie Ce… ») */}<span style={{ display: "block", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2 }}>{badLinks[b.id] && <span role="img" aria-label={badLinks[b.id]} title={badLinks[b.id]} style={{ display: "inline-flex", verticalAlign: "-2px", marginRight: 3, color: T.amber600 }}><NavIcon name="warning" size={13} /></span>}{b.pj}{b.lead ? "" : " (appui)"}</span>{pos.width >= 56 && <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2, opacity: .85 }}>{nomOf(b.pj) || b.id}{tent ? " · à confirmer" : ""}</span>}</button>; })}
          </SRow>; }).concat(canEdit ? [<UnassignedRow key="__na" {...{ inters, days, labW, W, span, pxOf, cellLine, dayBg, dnd, nomOf, onOpenInter, workCount }} />] : [])
          : <div style={{ padding: 12, position: "sticky", left: 0, width: "min(100%, 600px)" }}><EmptyState compact icon="manager" title="Aucun technicien enregistré" hint={canEdit ? "« Équipe » pour ajouter les techniciens SAV." : "Les demandes restent possibles : le responsable SAV répond."} /></div>}
          </>}
        </div>
      </div>
      {legend}
    </div>}
    {canEdit ? <>
      <div id="e-sav-dem" style={{ scrollMarginTop: 72 }} /><Panel soft icon="comments" level={2} title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>Demandes des chefs de projet {pend.length + chgs.length > 0 && <span style={{ fontSize: 13, fontWeight: 500, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{pend.length + chgs.length}</span>}</span>}>
        {/* v793 (maquette v793, C1) : une demande en attente n'est pas un retard : plus de trait orange ni de date orange ; la date passe en rouge seulement une fois dépassée */}
        {chgs.map(d => { const c = changeOf(d), I = d.iid ? inters[d.iid] : null; return <div key={"c" + d.id} className="e-dem-row" style={{ display: "flex", gap: "8px 12px", alignItems: "center", flexWrap: "wrap", padding: "8px 6px", borderRadius: 12 }}>
          <DateChip d={c.date} tone={c.date && c.date < todayIso() ? "bad" : ""} /><PjPlate pj={d.pj} /><span style={{ flex: "1 1 260px", minWidth: 0, fontSize: FZ.sm, color: T.ink900 }}><b style={{ fontWeight: 600 }}>Changement de date demandé</b> · {d.obj || "—"}
            <div style={{ fontSize: 12, color: T.ink700 }}>{d.iid ? d.iid + " · " : ""}{I && I.a ? "actuellement du " + fd(I.a) + " au " + fd(I.b) : "à partir du " + fdd(d.date)} → à partir du {fdd(c.date)} · {c.days} j · par {c.by || d.by || "—"}{c.note ? " · « " + c.note + " »" : ""}</div></span>
          <input value={notes["c" + d.id] || ""} onChange={e => setNotes(n => ({ ...n, ["c" + d.id]: e.target.value }))} placeholder="Réponse (facultative)" aria-label={"Réponse au changement de date " + d.pj} style={{ ...inp(), width: 200 }} />
          <Btn v="ghost" size="sm" onClick={() => onAnswerChange(d, false, notes["c" + d.id])}>Refuser</Btn><Btn v={firstAct === "c" + d.id ? "pri" : "sec"} size="sm" onClick={() => onAnswerChange(d, true, notes["c" + d.id])}>Accepter les nouvelles dates</Btn></div>; })}
        {dems.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune demande pour l'instant</div> : dems.slice(0, 12).map(d => <div key={d.id} className="e-dem-row" style={{ display: "flex", gap: "8px 12px", alignItems: "center", flexWrap: "wrap", padding: "8px 6px", borderRadius: 12 }}>
          <DateChip d={d.date} tone={d.st === "attente" && d.date && d.date < todayIso() ? "bad" : ""} /><PjPlate pj={d.pj} />{d.newPj && <Pill tone="warn">nouveau PJ</Pill>}<span style={{ flex: "1 1 260px", minWidth: 0, fontSize: FZ.sm, color: T.ink900 }}>{d.obj || "—"}<div style={{ fontSize: 12, color: T.ink500 }}>{nomOf(d.pj)} · demandé par {d.by || "—"} · à partir du {fdd(d.date)} · {d.days || 1} j</div></span>
          {d.st === "attente" ? <>
            <input value={notes[d.id] || ""} onChange={e => setNotes(n => ({ ...n, [d.id]: e.target.value }))} placeholder="Réponse (facultative)" aria-label={"Réponse à la demande " + d.pj} style={{ ...inp(), width: 200 }} />
            <Btn v="ghost" size="sm" onClick={() => onAnswer(d.id, d, false, notes[d.id])}>Refuser</Btn><Btn v={firstAct === "d" + d.id ? "pri" : "sec"} size="sm" onClick={() => onAnswer(d.id, d, true, notes[d.id])}>Accepter</Btn></>
            : <Pill tone={d.st === "ok" ? "ok" : "bad"}>{d.st === "ok" ? "Acceptée" + (d.iid ? " · " + d.iid : "") : "Refusée"}</Pill>}
          {isAdmin && <button type="button" onClick={() => onDelete(d.id, d)} aria-label={"Supprimer la demande " + d.pj} title="Supprimer la demande" style={{ ...btn("ghost", "sm"), color: T.red600, minWidth: 32, padding: 0 }}><NavIcon name="trash" size={15} /></button>}</div>)}
        {pend.length > 0 && <div style={{ fontSize: 12, color: T.ink500, maxWidth: "75ch" }}>Accepter crée le ticket et une intervention « à planifier » aux dates demandées ; cochez « Dates validées avec le client » dans l'intervention quand c'est confirmé</div>}
      </Panel>
      <Panel soft icon="calendar" level={2} title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>À planifier {toPlan.length > 0 && <Pill tone="warn">{toPlan.length}</Pill>}</span>}>
        {toPlan.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Toutes les interventions sont planifiées et validées avec le client</div> : toPlan.map(([id, i]) => <div key={id} className="e-dem-row" style={{ display: "flex", gap: "8px 12px", alignItems: "center", flexWrap: "wrap", padding: "8px 6px", borderRadius: 12 }}>
          {i.a ? <DateChip d={i.a} /> : <IconChip icon="calendar" tone="warn" />}<PjPlate pj={i.pj} /><span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink500 }}>{id}</span><span style={{ flex: "1 1 200px", minWidth: 0, fontSize: FZ.sm }}>{i.obj || "—"}</span>
          <span style={{ fontSize: 12, color: T.ink500 }}>{!i.a || !i.b ? "sans dates" : !i.resp ? "sans technicien" : fd(i.a) + " → " + fd(i.b) + " · à confirmer avec le client"}</span><Btn v="sec" size="sm" onClick={() => onOpenInter(id)}>{!i.a || !i.b || !i.resp ? "Planifier" : "Ouvrir"}</Btn></div>)}
      </Panel></>
    : <Panel soft icon="comments" level={2} title="Mes demandes">
      {mine.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Vous n'avez pas encore fait de demande. Cliquez sur « + » dans la ligne Demandes du planning.</div> : mine.map(d => <div key={d.id} className="e-dem-row" style={{ display: "flex", gap: "8px 12px", alignItems: "center", flexWrap: "wrap", padding: "8px 6px", borderRadius: 12 }}>
        <DateChip d={d.date} tone={d.st === "ok" ? "ok" : d.st === "ko" ? "bad" : "warn"} /><PjPlate pj={d.pj} />{d.newPj && <Pill tone="warn">nouveau PJ</Pill>}<span style={{ flex: "1 1 260px", minWidth: 0, fontSize: FZ.sm }}>{d.obj || "—"}<div style={{ fontSize: 12, color: T.ink500 }}>à partir du {fdd(d.date)} · {d.days || 1} j{d.note ? " · « " + d.note + " »" : ""}</div></span>
        <Pill tone={d.st === "ok" ? "ok" : d.st === "ko" ? "bad" : "warn"}>{DEM_STATUS[d.st] || d.st}</Pill>
        {/* v589 : après acceptation, l'intervention telle qu'elle est planifiée, et la demande de changement de date */}
        {d.st === "ok" && <MyInter d={d} I={d.iid ? inters[d.iid] : null} />}
        {changeOf(d) ? <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><Pill tone="warn">nouvelle date demandée : {fdd(changeOf(d).date)} · {changeOf(d).days} j</Pill><Btn size="sm" onClick={() => onCancelChange(d)}>Annuler ce changement</Btn></span>
          : d.st !== "ko" && <Btn size="sm" onClick={() => onChangeDates(d)}>{d.st === "attente" ? "Modifier les dates" : "Demander une autre date"}</Btn>}
        {d.chg && d.chg.st !== "attente" && <span style={{ flexBasis: "100%", fontSize: 12, color: d.chg.st === "ok" ? T.emerald600 : T.red600 }}>Dernier changement de date {d.chg.st === "ok" ? "accepté" : "refusé"}{d.chg.answeredBy ? " par " + d.chg.answeredBy : ""}{d.chg.answer ? " · « " + d.chg.answer + " »" : ""}</span>}
        {d.st === "attente" && <Btn size="sm" onClick={() => onCancel(d.id)}>Retirer</Btn>}</div>)}
      {!(myPjs && myPjs.length) && <div style={{ fontSize: 12, color: T.ink500 }}>Aucun PJ ne vous est associé : la demande proposera tous les PJ</div>}
    </Panel>}
  </div>;
}
// v589 : l'intervention créée par une demande acceptée, vue par le chef de projet (dates actuelles, état, technicien)
function MyInter({ d, I }) {
  if (!I) return <span style={{ fontSize: 12, color: T.ink500 }}>{d.iid ? "intervention " + d.iid + " supprimée" : ""}</span>;
  return <span style={{ fontSize: 12, color: T.ink700, display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{d.iid}</span>
    {I.a ? "du " + fd(I.a) + " au " + fd(I.b) : "dates à fixer"} · {I.st === "Planifiée" ? "dates validées avec le client" : I.st || "à planifier"}{I.resp ? " · " + I.resp : ""}</span>;
}
// v589 : modifier les dates d'une demande en attente, ou demander une autre date pour une demande acceptée
function ChangeDialog({ d, inter, check, strict, onClose, onSave }) {
  const [date, setDate] = useState(d.date || ""), [days, setDays] = useState(d.days || 1), [note, setNote] = useState(""), ok = d.st === "ok";
  const c = date ? check(date, Math.max(1, +days || 1)) : null, blocked = strict && c && (c.full.length > 0 || c.lock.length > 0);
  return <Modal title={(ok ? "Demander une autre date · " : "Modifier la demande · ") + d.pj} onClose={onClose} width={520}>
    <div style={{ fontSize: FZ.sm, color: T.ink700 }}>{d.obj || "—"}{ok && inter && inter.a ? <div style={{ fontSize: 12, color: T.ink500 }}>Intervention {d.iid} actuellement du {fd(inter.a)} au {fd(inter.b)}{inter.st === "Planifiée" ? ", dates validées avec le client" : ""}</div> : null}</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <Field l="À partir du"><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp()} /></Field>
      <Field l="Nombre de jours ouvrés"><input type="number" min="1" max="30" value={days} onChange={e => setDays(e.target.value)} style={inp()} /></Field>
      <Field l={ok ? "Pourquoi (pour le responsable SAV)" : "Commentaire (facultatif)"} span><textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={300} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field></div>
    {blocked && <div role="alert" style={{ fontSize: 13, color: T.red600, background: T.red100, borderRadius: 8, padding: "8px 10px" }}><b style={{ fontWeight: 600 }}>Pas de ressource disponible sur ces dates</b> : choisissez d'autres jours</div>}
    {ok && <div style={{ fontSize: 12, color: T.ink500 }}>Le responsable SAV accepte ou refuse ; s'il accepte, l'intervention prend ces dates{inter && inter.st === "Planifiée" ? " et repasse « à planifier » (à revalider avec le client)" : ""}</div>}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn size="sm" onClick={onClose}>Annuler</Btn>
      <Btn v="pri" size="sm" disabled={!date || blocked || (ok && !note.trim()) || (date === d.date && +days === +(d.days || 1))} title={!date ? "Choisissez une date" : blocked ? "Pas de ressource disponible" : ok && !note.trim() ? "Indiquez pourquoi la date change" : date === d.date && +days === +(d.days || 1) ? "Les dates n'ont pas changé" : undefined}
        onClick={() => onSave({ date, days: Math.max(1, +days || 1), note })}>{ok ? "Envoyer la demande" : "Enregistrer"}</Btn></div>
  </Modal>;
}
function DemandeDialog({ init, pjs, nomOf, onClose, onSave, check, strict }) {
  const [d, setD] = useState(init); const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const c = check ? check(d.date, d.days) : { full: [], lock: [], some: [] }, blocked = strict && (c.full.length > 0 || c.lock.length > 0), isNew = !!d.pj && !pjs.includes(d.pj);
  const dl = L => L.map(x => fdd(x)).join(", ");
  return <Modal title={"Demander une intervention · " + fdd(d.date)} onClose={onClose} width={560}>
    <div style={grid2}>
      <Field l="PJ (ordo et parc SAV, ou nouveau n°)"><PjInput id="dem-pj" value={d.pj} onChange={v => set("pj", v)} pjList={pjs} nomOf={nomOf} />{isNew && <span style={{ fontSize: 12, color: T.amber600 }}>Nouveau PJ : le responsable SAV / MES validera ou non</span>}</Field>
      <Field l="Nombre de jours"><input type="number" min={1} max={20} value={d.days} onChange={e => set("days", Math.max(1, +e.target.value || 1))} style={inp()} /></Field>
      <Field l="Type de demande"><select value={d.type} onChange={e => set("type", e.target.value)} style={inp()}>{TICKET_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field l="Objectif de l'intervention" span><textarea value={d.obj} onChange={e => set("obj", e.target.value)} rows={3} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
    </div>
    {blocked ? <div role="alert" style={{ fontSize: 13, color: T.red600, background: T.red100, borderRadius: 8, padding: "8px 10px" }}><b style={{ fontWeight: 600 }}>Demande impossible : pas de ressource disponible</b>
        {c.full.length > 0 && <> le {dl(c.full)} (équipes complètes)</>}{c.lock.length > 0 && <>{c.full.length ? " ; " : " "}réservations fermées jusqu'au {fdd(c.lock[c.lock.length - 1])}</>}. Raccourcissez la demande ou choisissez une autre date.</div>
      : c.some.length > 0 ? <div style={{ fontSize: 13, color: T.amber600, background: T.amber100, borderRadius: 8, padding: "8px 10px" }}>Sous réserve d'acceptation : moins d'une équipe libre le {dl(c.some)}.</div>
      : <div style={{ fontSize: 12, color: T.ink500 }}>Le responsable SAV accepte ou refuse ; s'il accepte, un ticket et une intervention sont créés à ces dates.</div>}
    {!strict && (c.full.length > 0) && <div style={{ fontSize: 12, color: T.amber600 }}>Attention : équipes complètes le {dl(c.full)}.</div>}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn size="sm" onClick={onClose}>Annuler</Btn><Btn v="pri" size="sm" disabled={!d.pj || !String(d.obj || "").trim() || blocked} title={blocked ? "Pas de ressource disponible sur toute la période demandée" : undefined} onClick={() => onSave(d)}>Envoyer la demande</Btn></div>
  </Modal>;
}
function TeamDialog({ techs, onClose, onSave }) {
  const [txt, setTxt] = useState(techs.join("\n"));
  return <Modal title="Équipe SAV" onClose={onClose} width={480}>
    <Field l="Un technicien par ligne (nom tel qu'il apparaîtra dans le planning)"><textarea value={txt} onChange={e => setTxt(e.target.value)} rows={8} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn size="sm" onClick={onClose}>Annuler</Btn><Btn v="pri" size="sm" onClick={() => onSave([...new Set(txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean))])}>Enregistrer</Btn></div>
  </Modal>;
}

/* ── KPI ── */
// v332 (demandé : « des KPI sur l'affectation des personnes, interventions, tickets et finance ») — skill kpi-dashboard-design :
// chaque bloc répond à une question, chiffres avec leur période, une couleur par graphique (rouge = à surveiller), tableau des personnes.
const shortM = m => new Date(m + "-01T12:00:00").toLocaleDateString("fr-FR", { month: "short" }).replace(".", "");
function KTile({ l, v, sub, tone }) {
  return <div style={{ minWidth: 0 }}><div style={{ fontSize: 12, color: T.ink500 }}>{l}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 28, letterSpacing: "-0.02em", fontWeight: 500, lineHeight: 1.2, fontVariantNumeric: "tabular-nums", color: tone === "bad" ? T.red600 : tone === "ok" ? T.emerald600 : T.ink900 }}>{v == null ? "—" : v}</div>
    {sub && <div style={{ fontSize: 12, color: T.ink500 }}>{sub}</div>}</div>;
}
// v793 (maquette v793, C1) : un chiffre qui n'existe pas encore ne prend pas de case (« — ») : il est nommé dans une phrase sous les chiffres ;
// une répartition vide (HBars avec title) ne s'affiche pas du tout, plus de « Rien sur la période » répété
const kEmpty = v => v == null || v === "—";
const KRow = ({ children }) => { const L = React.Children.toArray(children).filter(Boolean), on = L.filter(c => !kEmpty(c.props.v)), off = L.filter(c => kEmpty(c.props.v)).map(c => c.props.l.charAt(0).toLowerCase() + c.props.l.slice(1));
  return <>{on.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 14 }}>{on}</div>}
    {off.length > 0 && <div style={{ fontSize: 12, color: T.ink500, lineHeight: 1.5 }}>Pas encore de valeur pour {off.join(", ").replace(/, ([^,]*)$/, " ni $1")}</div>}</>; };
function HBars({ items, fmt = v => v, color, title, mt = 0 }) {
  const max = Math.max(1, ...items.map(x => x[1]));
  if (!items.length) return title ? null : <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Rien sur la période</div>;
  if (title) return <div style={{ marginTop: mt }}><div style={{ fontSize: 12, fontWeight: 500, color: T.ink700, marginBottom: 6 }}>{title}</div><HBars items={items} fmt={fmt} color={color} /></div>;
  if (max <= 1) return <div style={{ fontSize: FZ.sm, color: T.ink700, lineHeight: 1.6 }}>{items.map(([l, v]) => l + " " + fmt(v)).join(" · ")}</div>; // v771 (point 13) : des barres pleines pour 1 ne disent rien
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{items.map(([l, v]) => <div key={l} style={{ display: "grid", gridTemplateColumns: "minmax(110px, 180px) 1fr auto", gap: 8, alignItems: "center", fontSize: FZ.sm }}>
    <span style={{ color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={l}>{l}</span>
    <span style={{ height: 10, background: T.surfaceAlt, borderRadius: 4, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: (v / max * 100) + "%", background: color || T.dv1 }} /></span>
    <span style={{ fontVariantNumeric: "tabular-nums", color: T.ink900, minWidth: 48, textAlign: "right" }}>{fmt(v)}</span></div>)}</div>;
}
function MonthCols({ months: M0, series, fmt = v => v, h = 120 }) {
  const k0 = M0.findIndex(m => series.some(s => s.get(m))), months = k0 > 0 ? M0.slice(Math.min(k0, M0.length - 3)) : M0; // v771 (point 13) : à partir du premier mois où il se passe quelque chose
  const max = Math.max(1, ...months.flatMap(m => series.map(s => s.get(m))));
  return <div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(" + months.length + ", 1fr)", gap: 6, alignItems: "end", height: h, borderBottom: "1px solid " + T.line }}>
      {months.map(m => <div key={m} title={shortM(m) + " : " + series.map(s => s.l + " " + fmt(s.get(m))).join(" · ")} style={{ display: "flex", gap: 2, alignItems: "end", height: "100%", justifyContent: "center" }}>
        {series.map(s => <i key={s.l} style={{ display: "block", width: series.length > 1 ? "40%" : "60%", maxWidth: 22, height: Math.max(s.get(m) ? 2 : 0, s.get(m) / max * (h - 4)), background: s.c }} />)}</div>)}</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(" + months.length + ", 1fr)", gap: 6, fontSize: 12, color: T.ink500, textAlign: "center", marginTop: 4 }}>{months.map(m => <span key={m}>{shortM(m)}</span>)}</div>
    {series.length > 1 && <div style={{ display: "flex", gap: 14, fontSize: 12, color: T.ink500, marginTop: 6 }}>{series.map(s => <span key={s.l} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><i style={{ width: 10, height: 10, background: s.c, display: "inline-block" }} />{s.l}</span>)}</div>}
  </div>;
}
function SavKpiView({ doc, techs, canCost, nomOf }) {
  const S = useMemo(() => savStats(doc, techs), [doc, techs]);
  const P = S.people, I = S.inters, Tk = S.tickets, F = S.finance, pct = v => (v == null ? null : v + " %");
  const occ = p => Math.round(p.past / S.workdays * 100);
  const period = "depuis le " + fd(S.from);
  const noneYet = P.length > 0 && P.every(p => !p.past), nextList = P.filter(p => p.next > 0).sort((a, b) => b.next - a.next), nextSum = nextList.reduce((a, p) => a + p.next, 0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Panel soft level={2} title="Affectation de l'équipe" right={<span style={{ fontSize: 12, color: T.ink500 }}>jours d'intervention (jours ouvrés, responsable ou en appui) {period} · à venir = 90 prochains jours</span>}>
      {P.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun technicien ni intervention</div> : noneYet ? <div style={{ fontSize: FZ.sm, color: T.ink700, lineHeight: 1.5 }}>{/* v771 (choix C) : une phrase plutôt qu'un tableau de zéros */}Personne n'est encore allé sur site {period.replace(/[.]$/, "")}.{nextSum ? <> <b style={{ fontWeight: 600, color: T.ink900 }}>{nextSum} jour{nextSum > 1 ? "s" : ""}</b> {nextSum > 1 ? "sont prévus" : "est prévu"} dans les 90 prochains jours : {nextList.map(p => p.name + " " + p.next + " j").join(", ")}.</> : " Rien n'est prévu dans les 90 prochains jours."}</div> :
      <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={tableTh()}>Personne</th><th style={{ ...tableTh(), width: "34%" }}>Jours sur site (12 mois)</th><th style={tableTh({ num: true })}>Occupation</th><th style={tableTh({ num: true })}>À venir (90 j)</th><th style={tableTh({ num: true })}>Responsable</th><th style={tableTh({ num: true })}>En appui</th></tr></thead>
        <tbody>{P.map(p => { const maxD = Math.max(1, ...P.map(x => x.past)); return <tr key={p.name}>
          <td style={tableTd({ ink: T.ink900 })}>{p.name}</td>
          <td style={tableTd()}><span style={{ display: "flex", gap: 8, alignItems: "center" }}><span style={{ flex: 1, height: 10, background: T.surfaceAlt, borderRadius: 4, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: (p.past / maxD * 100) + "%", background: T.dv1 }} /></span><span style={{ fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right", color: T.ink900 }}>{p.past} j</span></span></td>
          <td style={tableTd({ num: true })}>{occ(p)} %</td>
          <td style={tableTd({ num: true, ink: p.next ? T.ink900 : T.ink500 })}>{p.next} j</td>
          <td style={tableTd({ num: true })}>{p.lead}</td><td style={tableTd({ num: true })}>{p.support}</td></tr>; })}</tbody></table></div>}
      {!noneYet && <div style={{ fontSize: 12, color: T.ink500 }}>Occupation = jours sur site ÷ {S.workdays} jours ouvrés de la période</div>}
    </Panel>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: 12 }}>
      <Panel soft level={2} title="Interventions" right={<span style={{ fontSize: 12, color: T.ink500 }}>{period}</span>}>
        <KRow><KTile l="Sur la période" v={I.count} sub={I.count ? I.done + " réalisée" + (I.done > 1 ? "s" : "") : undefined} /><KTile l="À venir" v={I.upcoming} /><KTile l="À planifier" v={I.toPlan} tone={I.toPlan ? "bad" : null} sub="sans dates ou sans technicien" />
          <KTile l="Durée moyenne" v={I.avgDays == null ? null : String(I.avgDays).replace(".", ",") + " j"} /><KTile l="Réussite" v={pct(I.success)} sub="parmi les clôtures renseignées" />
          <KTile l="Préparation complète" v={pct(I.prepFull)} /><KTile l="Clôture complète" v={pct(I.cloFull)} tone={I.cloFull != null && I.cloFull < 80 ? "bad" : null} /></KRow>
        <HBars title="Par type" items={I.byType} color={T.ink700} />
      </Panel>
      <Panel soft level={2} title="Tickets" right={<span style={{ fontSize: 12, color: T.ink500 }}>{period}</span>}>
        <KRow><KTile l="Ouverts" v={Tk.open} sub={Tk.high + " en P1 ou P2"} /><KTile l="Ouverts depuis plus de 30 j" v={Tk.over30} tone={Tk.over30 ? "bad" : null} />
          <KTile l="Reçus" v={Tk.opened} /><KTile l="Clos" v={Tk.closed} /><KTile l="Délai moyen de traitement" v={Tk.avgDays == null ? null : Tk.avgDays + " j"} /><KTile l="Satisfaction client" v={Tk.satisf == null ? null : String(Tk.satisf).replace(".", ",") + " / 5"} /></KRow>
        <MonthCols months={S.months} series={[{ l: "Reçus", c: T.ink700, get: m => (Tk.byMonth.find(x => x.m === m) || {}).opened || 0 }, { l: "Clos", c: T.ink300, get: m => (Tk.byMonth.find(x => x.m === m) || {}).closed || 0 }]} />
        <HBars title="Par type de demande" items={Tk.byType} color={T.ink700} />
      </Panel>
    </div>
    {canCost && <Panel soft level={2} title="Finance" right={<span style={{ fontSize: 12, color: T.ink500 }}>coûts saisis dans les interventions (mois d'arrivée sur site) {period}</span>}>
      <KRow><KTile l="Coût des interventions" v={eur(F.total)} /><KTile l="Coût moyen d'une intervention" v={eur(F.perInter)} sub="interventions avec des coûts saisis" />
        <KTile l="Contrats de maintenance en cours" v={F.contracts} /><KTile l="Forfaits annuels des contrats" v={eur(F.forfaits)} /></KRow>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
        <div><div style={{ fontSize: 12, fontWeight: 500, color: T.ink700, marginBottom: 6 }}>Coûts par mois</div><MonthCols months={S.months} fmt={eur} series={[{ l: "Coûts", c: T.ink700, get: m => (F.byMonth.find(x => x.m === m) || {}).v || 0 }]} /></div>
        <div><HBars title="Par poste" items={F.byField} fmt={eur} color={T.ink700} />
          <HBars title="Projets les plus coûteux" mt={12} items={F.byPj.map(([pj, v]) => [pj + (nomOf(pj) ? " · " + nomOf(pj) : ""), v])} fmt={eur} color={T.ink700} /></div>
      </div>
    </Panel>}
  </div>;
}

/* ── Parc ── */
// v767 (demandé : « quand je clique sur une machine du parc SAV, ça doit m'ouvrir son passeport ORC ») : clic sur la ligne = passeport
// (onOpenPass, avec « ← Retour au Parc SAV ») ; la fiche du parc s'ouvre par « Modifier » (visible au survol, au clavier, au doigt)
function ParcView({ onNew, rows, metaOf, parc, tickets, canEdit, onEdit, onOpenPj, onOpenPass, fournTypes, onTypes }) {
  const [filt, setFilt] = useState("all"), [q, setQ] = useState("");
  const all = parcOf(rows, metaOf, parc, tickets);
  const L = all.filter(p => filt === "all" || (filt === "ctr" ? p.info.contrat && p.info.contrat !== "Sans contrat" : !p.info.contrat || p.info.contrat === "Sans contrat"))
    .filter(p => !q || (p.pj + " " + p.nom + " " + p.pays + " " + (p.info.ville || "") + " " + p.sn.join(" ") + " " + fournLabel(p.info.fourn)).toLowerCase().includes(q.toLowerCase()));
  const fc = useColFilters(L, P_FILT), { sorted, sort, setSort } = useSort(fc.rows, P_SORT), phone = useIsPhone(), today = todayIso();
  return <><WorldMap points={mapPoints(all)} onPick={pj => setQ(pj)} />
    <Panel soft level={2} title={"Parc ORC (" + all.length + " projets)"} pad={0} right={<div style={{ display: "flex", gap: 8, padding: "10px 12px 0 0", flexWrap: "wrap" }}>
    <Segmented label="Filtrer le parc" value={filt} onChange={setFilt} options={[["all", "Tous"], ["ctr", "Avec contrat"], ["no", "Sans contrat"]]} />
    <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ, un S/N, une fourniture…" aria-label="Rechercher dans le parc" style={{ ...inp(), width: 240 }} />
    {canEdit && onTypes && <MoreMenu label="Autres actions : parc" items={[{ label: "Types de fournitures", onClick: onTypes, hint: "Types proposés : " + fournTypes.join(", ") }]} />}{onNew && <Btn v="pri" size="sm" onClick={onNew}>＋ Projet du parc</Btn>}</div>}>
    {L.length === 0 ? <EmptyState compact icon="gauge" title="Aucun projet" hint="Le parc se remplit avec les machines expédiées du planning ; « ＋ Projet du parc » pour les machines plus anciennes." /> :
    phone ? <ul aria-label="Parc ORC" style={{ listStyle: "none", margin: 0, padding: "8px 12px 12px", display: "grid", gap: 8 }}>{sorted.map(p => { const c = p.info.contrat, prev = p.info.preventive, past = prev && prev < today;
      const edit = () => onEdit(p.pj, { ...p.info, pays: p.info.pays || p.pays });
      return <li key={p.pj}><button type="button" onClick={() => (onOpenPass ? onOpenPass(p.pj) : canEdit ? edit() : onOpenPj && onOpenPj(p.pj))} aria-label={(onOpenPass ? "Ouvrir le passeport ORC de " : "Ouvrir ") + p.pj} style={phCard()}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={p.pj} /><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.nom}</b><span style={{ fontSize: 13, color: T.ink700 }}>{p.gammes.join(", ")}</span></span>
        <span style={{ display: "block", fontSize: 13, color: T.ink700, marginTop: 3 }}>{[[p.info.ville, p.pays].filter(Boolean).join(", "), p.info.application].filter(Boolean).join(" · ") || "—"}</span>
        <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 8, fontSize: 13, color: T.ink900 }}>
          <PhoneCell l={p.info.mes ? "Mise en service" : "Départ"}>{p.info.mes ? fd(p.info.mes) : p.depart ? fd(p.depart) : "—"}</PhoneCell>
          <PhoneCell l="Contrat">{c && c !== "Sans contrat" ? c : "sans contrat"}</PhoneCell>
          <PhoneCell l="Prochaine préventive"><span style={{ color: past ? T.red600 : prev ? T.ink900 : T.ink500 }}>{prev ? fd(prev) + (past ? ", dépassée" : "") : "—"}</span></PhoneCell>
          {p.ouverts > 0 ? <PhoneCell l="Tickets">{p.ouverts} ouvert{p.ouverts > 1 ? "s" : ""}</PhoneCell> : <span />}</span>
      </button>{onOpenPass && canEdit && <button type="button" onClick={edit} style={{ ...linkBtn(), marginTop: 4, minHeight: 32 }}>Modifier la fiche du parc de {p.pj}</button>}</li>; })}</ul> :
    <div><div style={{ padding: fc.active ? "8px 12px 0" : 0 }}><FilterChips fc={fc} labels={{ pays: "Lieu", orc: "ORC", fourn: "Fournitures", app: "Application", ctr: "Contrat" }} /></div><table style={{ width: "100%", borderCollapse: "collapse" }}>
      {/* v793 (maquette v793, C1) : cinq colonnes, une deuxième ligne grise par case (fournitures et tickets sous le PJ, application sous le lieu, mise en service sous l'ORC, n° sous le contrat) ; plus de défilement de côté */}
      <SortHead fc={fc} filt={P_FILT} sort={sort} onSort={setSort} cols={[["pj", "PJ"], ["pays", "Lieu · application"], ["orc", "ORC · mise en service"], ["ctr", "Contrat"], ["prev", "Prochaine préventive"]]} />
      <tbody>{sorted.map(p => { const c = p.info.contrat;
        const edit = () => onEdit(p.pj, { ...p.info, pays: p.info.pays || p.pays });
        return <tr key={p.pj} onClick={() => (onOpenPass ? onOpenPass(p.pj) : canEdit ? edit() : onOpenPj && onOpenPj(p.pj))} className="e-hov e-act-scope" title={onOpenPass ? "Ouvrir le passeport ORC de " + p.pj : undefined} style={{ cursor: "pointer", "--e-hov-bg": T.surface }}>
          <td style={{ ...tableTd({ wrap: true }), height: "auto", padding: "8px" }}><PjPlate pj={p.pj} /> <span style={{ color: T.ink900 }}>{p.nom}</span>
            {onOpenPass && canEdit && <button type="button" className="e-act" onClick={e => { e.stopPropagation(); edit(); }} aria-label={"Modifier la fiche du parc de " + p.pj} style={{ ...linkBtn(), marginLeft: 8 }}>Modifier</button>}
            {(p.manuel || fournLabel(p.info.fourn) || p.ouverts > 0) && <div style={{ fontSize: 12, color: T.ink500, marginTop: 2, whiteSpace: "normal" }}>{[p.manuel && "hors planning", fournLabel(p.info.fourn), p.ouverts > 0 && p.ouverts + " ticket" + (p.ouverts > 1 ? "s" : "") + " ouvert" + (p.ouverts > 1 ? "s" : "")].filter(Boolean).join(" · ")}</div>}</td>
          <td style={{ ...tableTd({ wrap: true }), height: "auto", padding: "8px" }}>{[p.info.ville, p.pays].filter(Boolean).join(", ") || "—"}{p.info.application && <div style={{ fontSize: 12, color: T.ink500, marginTop: 2, whiteSpace: "normal" }}>{p.info.application}</div>}</td>
          <td style={{ ...tableTd({ wrap: true }), height: "auto", padding: "8px" }}>{p.gammes.join(", ") || "—"}{(p.info.mes || p.depart) && <div style={{ fontSize: 12, color: T.ink500, marginTop: 2, whiteSpace: "normal" }}>{p.info.mes ? "en service le " + fd(p.info.mes) : "partie le " + fd(p.depart)}</div>}</td>
          <td style={{ ...tableTd({ wrap: true }), height: "auto", padding: "8px" }}>{c && c !== "Sans contrat" ? <><Pill tone={p.info.contratStatut === "En cours" ? "ok" : "warn"}>{c}</Pill>{p.info.contratNo && <div style={{ fontSize: 12, color: T.ink500, marginTop: 2, whiteSpace: "normal" }}>{p.info.contratNo}</div>}</> : <span style={{ color: T.ink500 }}>sans contrat</span>}</td>
          <td style={{ ...tableTd(), height: "auto", padding: "8px", color: p.info.preventive ? T.ink900 : T.ink500 }}>{p.info.preventive ? fd(p.info.preventive) : "—"}</td></tr>; })}</tbody></table></div>}
  </Panel></>;
}
// v336 (demandé : « la carte du parc ne doit pas suivre le choix clair / sombre : mettre une carte comme Google Maps ») : vraie carte routière
// (Leaflet 1.9.4 depuis jsdelivr + fond OpenStreetMap standard, sans clé, chargés à l'ouverture du Parc ; CARTO demande une clé), toujours claire :
// couleurs prises dans la palette claire du thème (buildPalette). Google Maps lui-même demande une clé d'API Google (compte Google Cloud).
// Vue large (zoom < 5) = une bulle par pays (clic = zoom sur le pays) ; plus près = un point par site avec son n° ; survol = fiche ;
// Ctrl + molette = zoom (la molette seule fait défiler la page) ; liste des sites de la zone affichée à droite, clic = centrer + filtrer.
const MAP_REGIONS = [["monde", "Monde", [[-50, -150], [70, 170]]], ["europe", "Europe", [[35, -11], [61, 32]]], ["ameriques", "Amériques", [[-55, -125], [60, -35]]], ["afrique", "Afrique et Moyen-Orient", [[-35, -18], [38, 60]]], ["asie", "Asie et Océanie", [[-45, 62], [55, 178]]]];
const inBox = (p, b) => p.lat >= b[0][0] && p.lat <= b[1][0] && p.lon >= b[0][1] && p.lon <= b[1][1];
const escH = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function WorldMap({ points, onPick }) {
  const LP = useMemo(() => buildPalette(getThemeId(), false), []); // palette claire : la carte ne suit pas le mode sombre
  const el = useRef(null), mapR = useRef(null), layerR = useRef(null), [ready, setReady] = useState(false), [err, setErr] = useState(false);
  const [zoom, setZoom] = useState(2), [bounds, setBounds] = useState(null), [reg, setReg] = useState("monde"), [selPj, setSelPj] = useState(null), [hover, setHover] = useState(null);
  const ctrOk = p => p.info && p.info.contrat && p.info.contrat !== "Sans contrat";
  const dotCol = p => (p.ouverts ? LP.red600 : ctrOk(p) ? LP.emerald600 : LP.info600);
  // création de la carte (une fois)
  useEffect(() => { let on = true;
    loadLeaflet().then(L => { if (!on || !el.current || mapR.current) return;
      const m = L.map(el.current, { center: [30, 10], zoom: 2, minZoom: 2, maxZoom: 17, worldCopyJump: true, scrollWheelZoom: false, zoomSnap: 0.5 });
      // v338 (demandé : « tous les noms des villes en français ») : fond OpenStreetMap France (noms en français quand ils existent)
      L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", { subdomains: "abc", maxZoom: 19, attribution: "© OpenStreetMap France · © contributeurs OpenStreetMap" }).addTo(m);
      const upd = () => { setZoom(m.getZoom()); const b = m.getBounds(); setBounds([[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]]); };
      m.on("moveend zoomend", upd); upd();
      const wh = e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); m.setZoom(m.getZoom() + (e.deltaY < 0 ? 1 : -1)); };
      el.current.addEventListener("wheel", wh, { passive: false });
      mapR.current = m; layerR.current = L.layerGroup().addTo(m); setReady(true);
      setTimeout(() => { if (on && mapR.current === m) m.invalidateSize(); }, 50);
    }).catch(() => { if (on) setErr(true); });
    return () => { on = false; if (mapR.current) { const m = mapR.current; mapR.current = null; try { m.stop(); if (m._animatingZoom) m._onZoomTransitionEnd(); m.off(); m.remove(); } catch (e) { /* rien */ } } /* v705 (audit d'écran) : finir le zoom en cours avant de retirer la carte, sinon _leaflet_pos */ }; /* v433 (audit, A1) : arrêter l'animation avant de retirer la carte */
  }, []);
  const groups = useMemo(() => { const g = {}; points.forEach(p => { const c = p.pays || "—"; (g[c] = g[c] || []).push(p); });
    return Object.entries(g).map(([pays, L]) => ({ pays, L, lat: L.reduce((s, p) => s + p.lat, 0) / L.length, lon: L.reduce((s, p) => s + p.lon, 0) / L.length, open: L.reduce((s, p) => s + (p.ouverts || 0), 0) })); }, [points]);
  const near = zoom >= 5;
  const fitPts = L0 => { const m = mapR.current, L = window.L; if (!m || !L0.length) return; m.fitBounds(L.latLngBounds(L0.map(p => [p.lat, p.lon])).pad(0.6), { maxZoom: 9 }); };
  const pick = p => { setSelPj(p.pj); setReg(""); onPick(p.pj); if (mapR.current) mapR.current.setView([p.lat, p.lon], Math.max(mapR.current.getZoom(), 8)); };
  // marqueurs (redessinés à chaque changement de zoom, de sélection ou de données)
  useEffect(() => { const m = mapR.current, lay = layerR.current, L = window.L; if (!ready || !m || !lay || !L) return; lay.clearLayers();
    const font = "font-family:" + T.font + ";";
    if (!near) groups.forEach(g => { const n = g.L.length, s = Math.round(26 + Math.min(22, Math.sqrt(n) * 7));
      const html = '<div style="' + font + "width:" + s + "px;height:" + s + "px;border-radius:50%;display:grid;place-items:center;background:" + LP.ink900 + ";color:" + LP.card + ";font-weight:700;font-size:13px;box-shadow:0 0 0 " + (g.open ? 3 : 2) + "px " + (g.open ? LP.red600 : LP.card) + ",0 4px 12px rgba(16,24,40,.28)\">" + n + "</div>";
      const mk = L.marker([g.lat, g.lon], { icon: L.divIcon({ html, className: "", iconSize: [s, s], iconAnchor: [s / 2, s / 2] }), keyboard: true, title: g.pays + " : " + n + " site" + (n > 1 ? "s" : "") });
      mk.bindTooltip(escH(g.pays) + " · " + n + " site" + (n > 1 ? "s" : "") + (g.open ? " · " + g.open + " ticket" + (g.open > 1 ? "s" : "") + " ouvert" + (g.open > 1 ? "s" : "") : ""), { direction: "top", offset: [0, -s / 2] });
      mk.on("click", () => { setReg(""); fitPts(g.L); }); mk.addTo(lay); });
    else points.forEach(p => { const on = selPj === p.pj || hover === p.pj, c = dotCol(p), d = on ? 16 : 12;
      const html = '<div style="' + font + 'display:flex;align-items:center;gap:6px;white-space:nowrap"><span style="width:' + d + "px;height:" + d + "px;border-radius:50%;background:" + c + ";box-shadow:0 0 0 2px " + LP.card + ",0 0 0 " + (on ? 7 : 5) + "px " + c + '33;flex-shrink:0"></span><span style="font-size:12px;font-weight:700;color:' + LP.ink900 + ";background:" + LP.card + ";border-radius:4px;padding:1px 5px;box-shadow:0 1px 3px rgba(16,24,40,.25)\">" + escH(p.pj) + "</span></div>";
      const mk = L.marker([p.lat, p.lon], { icon: L.divIcon({ html, className: "", iconSize: [80, 20], iconAnchor: [d / 2, 10] }), keyboard: true, title: p.pj + (p.nom ? " · " + p.nom : ""), zIndexOffset: on ? 1000 : 0 });
      const card = '<div style="' + font + 'min-width:200px"><b>' + escH(p.pj) + (p.nom ? " · " + escH(p.nom) : "") + '</b><div style="color:' + LP.ink500 + '">' + escH([p.info && p.info.ville, p.pays].filter(Boolean).join(", ") || "lieu inconnu") + (p.exact ? "" : " (centre du pays)") + "</div><div>" + (ctrOk(p) ? escH(p.info.contrat) : "Sans contrat") + (p.ouverts ? ' · <span style="color:' + LP.red600 + '">' + p.ouverts + " ticket" + (p.ouverts > 1 ? "s" : "") + "</span>" : "") + "</div>" + (fournLabel(p.info && p.info.fourn) ? '<div style="color:' + LP.ink700 + '">' + escH(fournLabel(p.info.fourn)) + "</div>" : "") + "</div>";
      mk.bindTooltip(card, { direction: "top", offset: [0, -10] });
      mk.on("click", () => pick(p)); mk.on("mouseover", () => setHover(p.pj)); mk.on("mouseout", () => setHover(null)); mk.addTo(lay); });
  }, [ready, near, groups, points, selPj, hover, LP]); // eslint-disable-line react-hooks/exhaustive-deps -- T et les fonctions de dessin sont lus au moment du dessin
  const goReg = id => { const R = MAP_REGIONS.find(x => x[0] === id); setReg(id); setSelPj(null); if (mapR.current) mapR.current.fitBounds(R[2]); };
  const listed = (bounds ? points.filter(p => inBox(p, bounds) || inBox({ ...p, lon: p.lon - 360 }, bounds) || inBox({ ...p, lon: p.lon + 360 }, bounds)) : points)
    .slice().sort((a, b) => (a.pays || "").localeCompare(b.pays || "") || a.pj.localeCompare(b.pj, "fr", { numeric: true }));
  const dotUi = p => (p.ouverts ? T.red600 : ctrOk(p) ? T.emerald600 : T.info600);
  return <Panel soft level={2} title={"Carte du parc (" + points.length + " sites)"} right={<span style={{ fontSize: 12, color: T.ink500 }}>{groups.length} pays</span>}>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} role="group" aria-label="Régions">
      {MAP_REGIONS.map(([id, l, b]) => { const n = id === "monde" ? points.length : points.filter(p => inBox(p, b)).length, on = reg === id;
        return <button key={id} type="button" aria-pressed={on} onClick={() => goReg(id)} disabled={!n && id !== "monde"}
          style={{ ...chipStyle(false), background: "transparent", minHeight: 32, fontSize: 13, fontWeight: on ? 600 : 500, color: on ? T.ink900 : n ? T.ink500 : T.ink300, cursor: n || id === "monde" ? "pointer" : "default" }}>{on && <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 9, background: T.ink900 }} />}{l} <span style={{ color: T.ink500, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>; })}</div>
    <div className="enogia-map-split" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 280px", gap: 12, alignItems: "stretch" }}>
      {/* v338 : isolation = les couches de Leaflet (z-index 400 à 1000) restent sous le menu et les fenêtres du site */}
      <div style={{ position: "relative", zIndex: 0, isolation: "isolate", borderRadius: 12, overflow: "hidden", border: "1px solid " + T.line, background: LP.surfaceAlt }}>
        <div ref={el} role="region" aria-label={"Carte : " + points.length + " sites du parc"} style={{ width: "100%", height: "min(56dvh, 520px)", minHeight: 340, background: LP.surfaceAlt, colorScheme: "light" }} />
        {err && <div role="status" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: FZ.sm, color: LP.ink500, background: LP.surfaceAlt }}>Carte indisponible (connexion) : la liste des sites reste à droite.</div>}
        <div style={{ position: "absolute", left: 10, bottom: 22, zIndex: 500, display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12, color: LP.ink700, background: LP.card, borderRadius: 8, padding: "4px 8px", boxShadow: LP.shadowSm, pointerEvents: "none" }}>
          {[[LP.emerald600, "Sous contrat"], [LP.info600, "Sans contrat"], [LP.red600, "Ticket ouvert"]].map(([c, l]) => <span key={l} style={{ display: "inline-flex", gap: 5, alignItems: "center" }}><i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: "50%", background: c, display: "inline-block" }} />{l}</span>)}</div>
      </div>
      <div style={{ border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "min(56dvh, 520px)", minHeight: 0 }}>
        <div style={{ padding: "8px 12px", borderBottom: "1px solid " + T.line, background: T.surface, fontSize: 12, fontWeight: 500, color: T.ink700 }}>{listed.length} site{listed.length > 1 ? "s" : ""} dans la zone affichée</div>
        <div style={{ overflowY: "auto", flex: 1 }}>
          {listed.length === 0 ? <div style={{ padding: 12, fontSize: FZ.sm, color: T.ink500 }}>Aucun site ici : dézoomez ou choisissez une région</div> : listed.map((p, i) => { const on = selPj === p.pj || hover === p.pj, head = i === 0 || listed[i - 1].pays !== p.pays;
            return <React.Fragment key={p.pj}>{head && <div style={{ padding: "6px 12px 2px", fontSize: 12, fontWeight: 500, color: T.ink500 }}>{p.pays || "Pays inconnu"}</div>}
              <button type="button" onClick={() => pick(p)} onMouseEnter={() => setHover(p.pj)} onMouseLeave={() => setHover(null)}
                style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 44, padding: "4px 12px", border: "none", borderLeft: "3px solid " + (on ? dotUi(p) : "transparent"), background: on ? T.surface : "transparent", cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
                <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: "50%", background: dotUi(p), flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: FZ.sm, fontWeight: 600, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.pj}{p.nom ? " · " + p.nom : ""}</span>
                  <span style={{ display: "block", fontSize: 12, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(p.info && p.info.ville) || p.pays || ""}{ctrOk(p) ? " · " + p.info.contrat : ""}{p.ouverts ? " · " + p.ouverts + " ticket" + (p.ouverts > 1 ? "s" : "") : ""}</span></span>
              </button></React.Fragment>; })}
        </div>
      </div>
    </div>
    <HowTo>Clic sur une bulle = zoomer sur le pays ; clic sur un site (carte ou liste) = le centrer et filtrer le tableau ; glisser = déplacer, Ctrl + molette ou + / − = zoom ; sans ville saisie, le site est au centre du pays.</HowTo>
  </Panel>;
}

/* ── Restauration depuis la sauvegarde quotidienne (v747) ── */
// Fichier sauvegardes/cockpit-AAAA-MM-JJ.json.gz (console Firebase › Storage) : remet les tickets et interventions absents, sans rien écraser.
async function readBackup(f) {
  if (/\.gz$/i.test(f.name) && window.DecompressionStream) return JSON.parse(await new Response(f.stream().pipeThrough(new window.DecompressionStream("gzip"))).text());
  return JSON.parse(await f.text());
}
function BackupRestore({ doc, api }) {
  const ref = useRef(null), [prev, setPrev] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const read = async f => { if (!f) return; setMsg("");
    try { const p = restorePlan(await readBackup(f), DOC_PFX + "sav", doc); if (!p) { setMsg("Pas de données SAV dans ce fichier"); return; } setPrev({ name: f.name, p }); }
    catch (e) { setMsg("Lecture impossible : " + (e && e.message)); } };
  // v750 (« je n'ai pas de sauvegarde dans le storage ») : autre source, la copie production → bêta (planning/beta_sav, AppChrome)
  const fromBeta = async () => { setMsg("");
    try { const sn = await getDocFromServer(fsDoc(db, "planning", "beta_sav")); if (!sn.exists()) { setMsg("Pas de copie bêta du SAV"); return; }
      const d = sn.data(), p = restorePlan({ meta: { day: String(d.updatedAt || "").slice(0, 10) }, collections: { planning: { sav: d } } }, "sav", doc);
      setPrev({ name: "copie bêta du SAV" + (d.updatedAt ? ", modifiée le " + new Date(d.updatedAt).toLocaleString("fr-FR") : ""), p: { ...p, day: "" } }); }
    catch (e) { setMsg("Lecture impossible : " + (e && e.message)); } };
  const nT = prev ? Object.keys(prev.p.tickets).length : 0, nI = prev ? Object.keys(prev.p.inters).length : 0;
  const go = async () => { setBusy(true); const ok = await api.merge(cleanMerge({ tickets: prev.p.tickets, inters: prev.p.inters })); setBusy(false);
    if (ok) { setMsg("Sauvegarde reprise : " + nT + " tickets et " + nI + " interventions remis"); setPrev(null); } };
  return <>
    <Btn size="sm" onClick={() => ref.current && ref.current.click()} title="Fichier cockpit-AAAA-MM-JJ.json.gz de la console Firebase (Storage › sauvegardes)">Restaurer une sauvegarde</Btn>
    {!DOC_PFX && <Btn v="ghost" size="sm" onClick={fromBeta} title="Remet les tickets et interventions absents depuis la dernière copie production → bêta">Restaurer depuis la copie bêta</Btn>}
    <input ref={ref} type="file" accept=".gz,.json" aria-label="Fichier de sauvegarde du Cockpit" style={{ display: "none" }} onChange={e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; read(f); }} />
    {msg && <span role="status" style={{ fontSize: 12, color: T.ink700, alignSelf: "center" }}>{msg}</span>}
    {prev && <Modal title="Restaurer les tickets et interventions" onClose={() => setPrev(null)} width={560}>
      <div style={{ fontSize: FZ.sm, color: T.ink900 }}>Source : <b>{prev.name}</b>{prev.p.day ? " (" + prev.p.day.split("-").reverse().join("/") + ")" : ""} · {prev.p.inBackup.tickets} tickets et {prev.p.inBackup.inters} interventions dedans</div>
      <div style={{ fontSize: FZ.sm, color: T.ink700 }}>Reviennent seulement ceux qui manquent aujourd'hui ; ceux qui existent restent tels quels, une intervention mise à la corbeille depuis reste à la corbeille.</div>
      {[["Tickets remis", prev.p.tickets], ["Interventions remises", prev.p.inters]].map(([t, o]) => <div key={t} style={{ fontSize: FZ.sm, color: T.ink900 }}><span style={{ color: T.ink500 }}>{t} ({Object.keys(o).length}) : </span><span style={{ fontFamily: T.fontMono, overflowWrap: "anywhere" }}>{Object.keys(o).sort().join(", ") || "aucun"}</span></div>)}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn v="ghost" size="sm" onClick={() => setPrev(null)}>Annuler</Btn><Btn v="pri" size="sm" disabled={busy || (!nT && !nI)} title={!nT && !nI ? "Rien ne manque : tout est déjà là" : undefined} onClick={go}>{"Remettre " + nT + " tickets et " + nI + " interventions"}</Btn></div>
    </Modal>}
  </>;
}

/* ── Reprise de l historique ── */
// v330 (demandé : « d'après le fichier Google Sheet, rajoute le passé dans le Cockpit ») : reprise unique de l'historique, depuis l'export
// Excel du fichier « [SAV] Tickets et interventions » (Fichier › Télécharger › Microsoft Excel). Ce qui existe déjà dans le Cockpit n'est pas écrasé.
function HistoryImport({ doc, api }) {
  const ready = useSheetJS(), ref = useRef(null), [prev, setPrev] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  // v744 (« remet les ticket INT-053 et INT-054, ils ont été supprimés ») : on coche ce qui revient ; une ligne supprimée exprès ne revient pas d office
  const [pick, setPick] = useState(null), [withParc, setWithParc] = useState(true);
  const read = async f => {
    if (!f || !window.XLSX) return;
    try { const wb = window.XLSX.read(await f.arrayBuffer(), { type: "array", cellDates: true });
      const sh = n => { const k = wb.SheetNames.find(x => x.trim().toLowerCase() === n.toLowerCase()); return k ? window.XLSX.utils.sheet_to_json(wb.Sheets[k], { header: 1, raw: true, defval: "" }) : []; };
      const hist = parseSavHistory({ Tickets_SAV: sh("Tickets_SAV"), Interventions: sh("Interventions"), Parc_Projets: sh("Parc_Projets"), Parc_ORC: sh("Parc_ORC"), Suivi_contrats: sh("Suivi_contrats") });
      const plan = historyPlan(doc, hist); setPrev({ name: f.name, plan }); setPick(new Set([...Object.keys(plan.tickets), ...Object.keys(plan.inters)])); setWithParc(true);
    } catch (e) { setMsg("Lecture impossible : " + (e && e.message)); }
  };
  const go = async () => { if (!prev) return; setBusy(true); const p = prev.plan;
    const only = o => Object.fromEntries(Object.entries(o).filter(([k]) => pick && pick.has(k))), tk = only(p.tickets), it = only(p.inters);
    const ok = await api.merge(cleanMerge({ tickets: tk, inters: it, ...(withParc ? { parc: p.parc, techs: p.techs } : {}) })); setBusy(false);
    if (ok) { setMsg("Historique repris : " + Object.keys(tk).length + " tickets, " + Object.keys(it).length + " interventions" + (withParc ? ", " + p.counts.parc + " projets du parc" : "")); setPrev(null); } };
  const tog = k => setPick(o => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const nTk = prev ? Object.keys(prev.plan.tickets).filter(k => pick && pick.has(k)).length : 0, nIt = prev ? Object.keys(prev.plan.inters).filter(k => pick && pick.has(k)).length : 0;
  return <>
    <Btn size="sm" disabled={!ready} onClick={() => ref.current && ref.current.click()} title="Une seule fois : export Excel du fichier Google Sheets du SAV">Reprendre l'historique (fichier SAV)</Btn>
    <input ref={ref} type="file" accept=".xlsx,.xls" aria-label="Fichier Excel du SAV" style={{ display: "none" }} onChange={e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; read(f); }} />
    {msg && <span role="status" style={{ fontSize: 12, color: T.ink700, alignSelf: "center" }}>{msg}</span>}
    {prev && <Modal title="Reprendre l'historique du SAV" onClose={() => setPrev(null)} width={520}>
      <div style={{ fontSize: FZ.sm, color: T.ink900 }}>Fichier : <b>{prev.name}</b></div>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: FZ.sm, color: T.ink700 }}>
        <li>{prev.plan.counts.tickets} tickets{prev.plan.counts.dejaT ? " (" + prev.plan.counts.dejaT + " déjà dans le Cockpit, gardés tels quels)" : ""}</li>
        <li>{prev.plan.counts.inters} interventions{prev.plan.counts.dejaI ? " (" + prev.plan.counts.dejaI + " déjà présentes, gardées)" : ""}</li>
        <li>{prev.plan.counts.parc} projets du parc (contrats, S/N, mises en service ; ce qui a été saisi dans le Cockpit l'emporte)</li>
        <li>Équipe : {prev.plan.techs.join(", ") || "—"}</li></ul>
      {[["Tickets absents du Cockpit", prev.plan.tickets, x => x.pj + (x.det ? " · " + x.det : "")], ["Interventions absentes du Cockpit", prev.plan.inters, x => x.pj + " · " + (x.type || "") + (x.a ? " · " + x.a.split("-").reverse().join("/") : "") + (x.obj ? " · " + x.obj : "")]].map(([t, o, sub]) => Object.keys(o).length ? <fieldset key={t} style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <legend style={{ fontSize: 12, color: T.ink500, marginBottom: 4 }}>{t} : cochez ce qui revient</legend>
        <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column" }}>{Object.keys(o).sort().map(k => <label key={k} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: FZ.sm, color: T.ink900, padding: "4px 0", cursor: "pointer" }}>
          <input type="checkbox" checked={!!(pick && pick.has(k))} onChange={() => tog(k)} /><span style={{ fontFamily: T.fontMono }}>{k}</span><span style={{ color: T.ink500, overflowWrap: "anywhere" }}>{sub(o[k])}</span></label>)}</div>
        <div style={{ display: "flex", gap: 8 }}><button type="button" onClick={() => setPick(p => new Set([...p, ...Object.keys(o)]))} style={linkBtn()}>Tout cocher</button><button type="button" onClick={() => setPick(p => new Set([...p].filter(k => !o[k])))} style={linkBtn()}>Tout décocher</button></div>
      </fieldset> : null)}
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZ.sm, color: T.ink900, cursor: "pointer" }}><input type="checkbox" checked={withParc} onChange={e => setWithParc(e.target.checked)} />Reprendre aussi les projets du parc et l'équipe</label>
      <div style={{ fontSize: 12, color: T.ink500 }}>Les coordonnées des clients (e-mail, téléphone) ne sont pas reprises.</div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn v="ghost" size="sm" onClick={() => setPrev(null)}>Annuler</Btn><Btn v="pri" size="sm" disabled={busy || (!nTk && !nIt && !withParc)} title={!nTk && !nIt && !withParc ? "Cochez au moins une ligne" : undefined} onClick={go}>{"Reprendre " + nTk + " ticket" + (nTk > 1 ? "s" : "") + " et " + nIt + " intervention" + (nIt > 1 ? "s" : "")}</Btn></div>
    </Modal>}
  </>;
}

// v332 (demandé : « pour le placement sur la carte, juste le nom de la ville et du pays ») : la ville est cherchée sur OpenStreetMap
// (Nominatim, seulement la ville et le pays sont envoyés) à l'enregistrement ; trouvée = point sur la ville, sinon centre du pays.
async function geocode(ville, pays) {
  try {
    const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&city=" + encodeURIComponent(ville) + (pays ? "&country=" + encodeURIComponent(pays) : "");
    const r = await fetch(u, { headers: { Accept: "application/json" } }); if (!r.ok) return null;
    const j = await r.json(); return j && j[0] ? { lat: Math.round(+j[0].lat * 1e4) / 1e4, lon: Math.round(+j[0].lon * 1e4) / 1e4 } : null;
  } catch (e) { return null; }
}
// v332 (demandé : « dans le parc, voir les fournitures ENOGIA (ORC, drycooler, conteneur…), pouvoir ajouter / supprimer des fournitures »)
function FournEditor({ list, types, canEdit, onChange }) {
  const L = Array.isArray(list) ? list : [];
  const set = (k, patch) => onChange(L.map((f, j) => (j === k ? { ...f, ...patch } : f)));
  const add = () => onChange([...L, { id: "f" + Date.now().toString(36), type: types[0] || "ORC", qte: 1 }]);
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    {L.length === 0 && <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune fourniture enregistrée</div>}
    {L.map((f, k) => <div key={f.id || k} style={{ display: "grid", gridTemplateColumns: "minmax(140px, 1.2fr) 70px minmax(120px, 1fr) minmax(120px, 1fr) 32px", gap: 6, alignItems: "center" }}>
      <select value={f.type} onChange={e => set(k, { type: e.target.value })} disabled={!canEdit} aria-label="Fourniture" style={inp()}>{[...new Set([...types, f.type])].map(t => <option key={t}>{t}</option>)}</select>
      <input type="number" min={1} value={f.qte || 1} onChange={e => set(k, { qte: Math.max(1, +e.target.value || 1) })} disabled={!canEdit} aria-label="Quantité" style={inp()} />
      <input value={f.sn || ""} onChange={e => set(k, { sn: e.target.value })} disabled={!canEdit} placeholder="S/N, référence" aria-label="Numéro de série ou référence" style={inp()} />
      <input value={f.note || ""} onChange={e => set(k, { note: e.target.value })} disabled={!canEdit} placeholder="Note" aria-label="Note" style={inp()} />
      {canEdit ? <button type="button" onClick={() => onChange(L.filter((_, j) => j !== k))} aria-label={"Supprimer " + f.type} style={{ ...btn("ghost", "sm"), color: T.red600, padding: 0, minWidth: 32 }}><NavIcon name="trash" size={15} /></button> : <span />}</div>)}
    {canEdit && <div><Btn size="sm" onClick={add}>＋ Ajouter une fourniture</Btn></div>}
  </div>;
}
// v697 (retours du SAV : « modifier les types », réglables par le SAV) : libellé et étapes de chaque type de ticket ; la dernière étape clôt le ticket.
// Un type porté par des tickets ne se retire pas (ses tickets perdraient leurs étapes) ; sa clé ne change jamais.
function TicketTypesDialog({ types, used, onClose, onSave }) {
  const [L, setL] = useState(() => types.map(([k, l, st]) => ({ k, l, st: st.join("\n") })));
  const set = (i, p) => setL(x => x.map((y, j) => (j === i ? { ...y, ...p } : y)));
  const out = L.map(x => [x.k, x.l.trim(), x.st.split("\n").map(z => z.trim()).filter(Boolean)]), ok = validTypes(out) && new Set(out.map(x => x[1].toLowerCase())).size === out.length;
  return <Modal title="Types de ticket" onClose={onClose} width={680}>
    <div style={{ fontSize: 12, color: T.ink500 }}>Une étape par ligne ; la dernière clôt le ticket. Un type utilisé par des tickets ne peut pas être retiré.</div>
    {L.map((x, i) => <div key={x.k} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr) auto", gap: 8, alignItems: "start", borderTop: "1px solid " + T.line, paddingTop: 8 }}>
      <Field l="Libellé"><input value={x.l} onChange={e => set(i, { l: e.target.value })} style={inp()} /></Field>
      <Field l={"Étapes (" + x.st.split("\n").filter(z => z.trim()).length + ")"}><textarea value={x.st} onChange={e => set(i, { st: e.target.value })} rows={Math.min(8, Math.max(3, x.st.split("\n").length))} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
      <div style={{ paddingTop: 20, display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
        {(used[x.k] || 0) > 0 ? <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{used[x.k]} ticket{used[x.k] > 1 ? "s" : ""}</span>
          : <Btn size="sm" v="ghost" onClick={() => setL(y => y.filter((_, j) => j !== i))}>Retirer</Btn>}</div>
    </div>)}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Btn size="sm" onClick={() => setL(y => [...y, { k: "t" + Date.now().toString(36), l: "Nouveau type", st: "En attente de prise en charge\nEn cours\nTerminé" }])}>＋ Type</Btn>
      <Btn size="sm" v="ghost" onClick={() => setL(DEFAULT_TICKET_TYPES.map(([k, l, st]) => ({ k, l, st: st.join("\n") })).concat(L.filter(x => (used[x.k] || 0) > 0 && !DEFAULT_TICKET_TYPES.some(d => d[0] === x.k))))}>Revenir aux types d'origine</Btn>
      <span style={{ flex: 1 }} />
      {!ok && <span style={{ fontSize: 12, color: T.red600, alignSelf: "center" }}>Chaque type a un libellé unique et au moins deux étapes</span>}
      <Btn size="sm" onClick={onClose}>Annuler</Btn><Btn v="pri" size="sm" disabled={!ok} onClick={() => onSave(out)}>Enregistrer</Btn></div>
  </Modal>;
}
function TypesDialog({ types, onClose, onSave }) {
  const [txt, setTxt] = useState(types.join("\n"));
  return <Modal title="Types de fournitures ENOGIA" onClose={onClose} width={440}>
    <Field l="Un type par ligne (proposés dans la fiche du parc)"><textarea value={txt} onChange={e => setTxt(e.target.value)} rows={9} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
    <div style={{ fontSize: 12, color: T.ink500 }}>Retirer un type ne supprime pas les fournitures déjà saisies avec ce type</div>
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Btn size="sm" onClick={onClose}>Annuler</Btn><Btn v="pri" size="sm" onClick={() => onSave([...new Set(txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean))])}>Enregistrer</Btn></div>
  </Modal>;
}
function ParcDialog({ pj: pj0, p: p0, isNew, canEdit, fournTypes, onClose, onSave, onDelete }) { // v413 : onDelete = admins de la page
  const [pj, setPj] = useState(pj0), [p, setP] = useState({ ...p0, sn: Array.isArray(p0.sn) ? p0.sn.join(", ") : p0.sn || "" }), [busy, setBusy] = useState(""); const set = (k, v) => setP(x => ({ ...x, [k]: v }));
  const save = async () => {
    const out = { ...p, sn: String(p.sn || "").split(",").map(s => s.trim()).filter(Boolean), ville: String(p.ville || "").trim(), pays: String(p.pays || "").trim() };
    if (!out.ville) { out.lat = ""; out.lon = ""; }
    else if (out.ville !== (p0.ville || "") || out.pays !== (p0.pays || "") || p0.lat == null || p0.lat === "") {
      setBusy("Recherche de « " + out.ville + " » sur la carte…"); const g = await geocode(out.ville, out.pays);
      if (g) Object.assign(out, g); else { out.lat = ""; out.lon = ""; setBusy("Ville introuvable : le point sera au centre du pays"); await new Promise(r => setTimeout(r, 1400)); }
    }
    setBusy(""); onSave(pj, out);
  };
  return <Modal title={isNew ? "Projet du parc" : "Parc · " + pj} onClose={onClose} width={720}>
    <div style={grid2}>
      {isNew && <Field l="N° de projet (ex. PJ214)"><input value={pj} onChange={e => setPj(e.target.value.trim().toUpperCase())} style={inp()} /></Field>}
      {isNew && <Field l="Nom du projet"><input value={p.nom || ""} onChange={e => set("nom", e.target.value)} style={inp()} /></Field>}
      {isNew && <Field l="Type d'ORC (gamme)"><input value={p.gamme || ""} onChange={e => set("gamme", e.target.value)} style={inp()} /></Field>}
      <Field l="Ville du site (carte)"><input value={p.ville || ""} onChange={e => set("ville", e.target.value)} disabled={!canEdit} placeholder="ex. Marseille" style={inp()} /></Field>
      <Field l="Pays"><input value={p.pays || ""} onChange={e => set("pays", e.target.value)} disabled={!canEdit} placeholder="ex. France" style={inp()} /></Field>
      <Field l="S/N supplémentaires (séparés par des virgules)"><input value={p.sn} onChange={e => set("sn", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Date de mise en service"><input type="date" value={p.mes || ""} onChange={e => set("mes", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Application"><input value={p.application || ""} onChange={e => set("application", e.target.value)} disabled={!canEdit} placeholder="Biomasse, incinérateur…" style={inp()} /></Field>
      <Field l="Visitable"><select value={p.visitable || ""} onChange={e => set("visitable", e.target.value)} disabled={!canEdit} style={inp()}><option value="">—</option><option>Oui</option><option>Non</option></select></Field>
      <Field l="Contrat de maintenance"><select value={p.contrat || "Sans contrat"} onChange={e => set("contrat", e.target.value)} disabled={!canEdit} style={inp()}>{CONTRACTS.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field l="N° de contrat"><input value={p.contratNo || ""} onChange={e => set("contratNo", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Statut du contrat"><select value={p.contratStatut || ""} onChange={e => set("contratStatut", e.target.value)} disabled={!canEdit} style={inp()}><option value="">—</option>{["En cours", "En attente de signature", "En attente de MES", "Suspendu", "Terminé"].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field l="Forfait annuel du contrat (€)"><input type="number" min={0} step={100} value={p.forfait ?? ""} onChange={e => set("forfait", e.target.value === "" ? null : +e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Prochaine préventive"><input type="date" value={p.preventive || ""} onChange={e => set("preventive", e.target.value)} disabled={!canEdit} style={inp()} /></Field>
      <Field l="Dispositions particulières" span><textarea value={p.notes || ""} onChange={e => set("notes", e.target.value)} disabled={!canEdit} rows={2} style={{ ...inp(), padding: 8, resize: "vertical" }} /></Field>
    </div>
    <Fold title="Fournitures ENOGIA" info={fournLabel(p.fourn) || "aucune"} open>
      <FournEditor list={p.fourn} types={fournTypes} canEdit={canEdit} onChange={v => set("fourn", v)} />
    </Fold>
    {busy && <div role="status" style={{ fontSize: 12, color: T.ink700 }}>{busy}</div>}
    {canEdit && <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>{!isNew && onDelete && <Btn v="dan" size="sm" onClick={() => onDelete(pj0)}>Supprimer du parc</Btn>}<span style={{ flex: 1 }} /><Btn size="sm" onClick={onClose}>Annuler</Btn>
      <Btn v="pri" size="sm" disabled={!/^PJ\w+/i.test(pj || "") || !!busy} onClick={save}>Enregistrer</Btn></div>}
  </Modal>;
}

// Onglet SAV de la fiche d'un PJ (RowDetail) : tickets, interventions, contrat ; « Demander une intervention » / « Ouvrir dans SAV / MES »
export function SavPjTab({ pj, doc, dem, me, onOpenSav, onRequest }) {
  const D = doc || {}, base = String(pj).replace(/-\d+[A-Z]*$/, "");
  const same = p => p === pj || String(p || "").replace(/-\d+[A-Z]*$/, "") === base;
  const T0 = Object.entries(D.tickets || {}).filter(([, t]) => t && same(t.pj)).sort((a, b) => isClosed(a[1]) - isClosed(b[1]) || String(b[1].date || "").localeCompare(String(a[1].date || "")));
  const I0 = Object.entries(D.inters || {}).filter(([, i]) => i && same(i.pj)).sort((a, b) => String(b[1].a || "9").localeCompare(String(a[1].a || "9")));
  const P = (D.parc || {})[base] || (D.parc || {})[pj] || null;
  const mine = Object.entries((dem && dem.items) || {}).filter(([, d]) => d && same(d.pj) && d.st === "attente");
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    {P && <div style={{ fontSize: FZ.sm, color: T.ink700 }}>Contrat : {P.contrat && P.contrat !== "Sans contrat" ? <><Pill tone={P.contratStatut === "En cours" ? "ok" : "warn"}>{P.contrat}</Pill> {P.contratNo || ""}{P.preventive ? " · prochaine préventive " + fd(P.preventive) : ""}</> : "sans contrat"}{P.mes ? " · mise en service " + fd(P.mes) : ""}</div>}
    <div><div style={{ fontSize: 12, fontWeight: 500, color: T.ink700, marginBottom: 4 }}>Tickets ({T0.length})</div>
      {T0.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun ticket</div> : T0.slice(0, 6).map(([id, t]) => <div key={id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0", borderTop: "1px solid " + T.line }}>
        <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600 }}>{id}</span><Pill tone={TYPE_TONE[t.type] || "neutral"}>{typeOf(t.type)[1]}</Pill>
        <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.det || ""}</span>
        {isClosed(t) ? <Pill tone="ok">clos</Pill> : <span style={{ fontSize: 12, color: T.ink500 }}>{flowOf(t.type)[t.step || 0]}</span>}</div>)}</div>
    <div><div style={{ fontSize: 12, fontWeight: 500, color: T.ink700, marginBottom: 4 }}>Interventions ({I0.length})</div>
      {I0.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune intervention</div> : I0.slice(0, 6).map(([id, i]) => <div key={id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0", borderTop: "1px solid " + T.line }}>
        <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600 }}>{id}</span><span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm }}>{i.obj || ""}</span>
        <span style={{ fontSize: 12, color: T.ink500 }}>{i.a ? fd(i.a) + " → " + fd(i.b) : "à planifier"}{interTeam(i).length ? " · " + interTeam(i).join(", ") : ""}</span><Pill tone={ST_TONE[i.st] || "neutral"}>{i.st || "—"}</Pill></div>)}</div>
    {mine.length > 0 && <div style={{ fontSize: FZ.sm, color: T.amber600 }}>{mine.length} demande{mine.length > 1 ? "s" : ""} d'intervention en attente du responsable SAV.</div>}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{onRequest && <Btn v="pri" size="sm" onClick={onRequest}>Demander une intervention</Btn>}{onOpenSav && <Btn size="sm" onClick={onOpenSav}>Ouvrir dans SAV / MES →</Btn>}</div>
  </div>;
}
