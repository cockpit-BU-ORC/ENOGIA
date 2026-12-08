// v695 (maquette v694, « L'option B mais avec le cadran déclarer un retard du C ») : retards d'un PJ dans la fiche projet.
//   · en tête : décalage du départ, jours expliqués, jours à expliquer ;
//   · la frise : départ initial et départ actuel (le drapeau glisse), chaque déclaration épinglée à sa date, les jours sans cause hachurés ;
//   · le journal : déclarations et déplacements du départ (imports du planning), du plus récent au plus ancien ;
//   · à droite : « Pourquoi » (causes classées, internes / externes) ou la déclaration en 3 étapes avec l'aperçu du résultat.
// Données inchangées : planning/delays[PJ] (addDelayAllocationMulti, deleteDelayAllocation), causes de planning/delayTypes.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { smooth } from "../scrollMode";
import { T, FZ, btn, inkOn } from "../theme";
import { askConfirm } from "../confirm";
import { dateWords } from "../dateWords";
import { AF } from "../autoFocusOk";
import { getDelayColors } from "./ManagerParts";
import { delayModel, posIn, monthsIn, causeSide, SIDE_LABEL } from "../delayModel";

const fd = s => dateWords(s && String(s).slice(0, 10), ""); // v772 : en mots
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const hatch = () => "repeating-linear-gradient(45deg," + T.red500 + " 0 3px,transparent 3px 7px)";
const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14, minWidth: 0 });
const kpiBox = () => ({ background: T.surface, borderRadius: 14, padding: "10px 14px", minWidth: 0 });
const lab = () => ({ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 });

function Kpi({ l, v, col }) {
  return <div style={kpiBox()}><span style={{ ...lab(), display: "block" }}>{l}</span><b style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 400, color: col || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b></div>;
}
// frise : mois, barre du décalage, drapeaux des départs, épingles des déclarations
function Track({ M, colorOf }) {
  const S = M.span, pi = M.init ? posIn(S, M.init) : null, pc = M.cur ? posIn(S, M.cur) : null;
  const pins = M.list.slice(0, 12).map(d => ({ d, x: posIn(S, d.date) })).sort((a, b) => a.x - b.x);
  const lv = []; pins.forEach((p, i) => { lv[i] = i > 0 && p.x - pins[i - 1].x < 24 ? (lv[i - 1] + 1) % 3 : 0; }); // épingles proches : décalées en hauteur
  const unexW = pc != null && pi != null && M.drift > 0 ? (pc - pi) * Math.min(1, M.unexplained / M.drift) : 0;
  return <div role="img" aria-label={"Frise des retards : départ initial le " + fd(M.init) + ", départ actuel le " + fd(M.cur) + ", " + M.list.length + " déclaration(s)"} style={{ position: "relative", height: 168, margin: "4px 8px 0" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 112, height: 2, background: T.panelDim }} />
    {monthsIn(S).map(m => <React.Fragment key={m}><span style={{ position: "absolute", left: posIn(S, m) + "%", top: 106, width: 1, height: 14, background: T.line }} />
      <span style={{ position: "absolute", left: posIn(S, m) + "%", top: 122, transform: "translateX(-50%)", fontFamily: T.fontMono, fontSize: 12, color: T.ink500 }}>{MOIS[+m.slice(5, 7) - 1]}</span></React.Fragment>)}
    {pi != null && pc != null && pc > pi && <>
      <div className="enogia-fade-in" style={{ position: "absolute", left: pi + "%", width: (pc - pi) + "%", top: 142, height: 10, borderRadius: 5, background: T.panelDim }} />
      {unexW > 0 && <div title={M.unexplained + " j sans cause déclarée"} style={{ position: "absolute", left: (pc - unexW) + "%", width: unexW + "%", top: 142, height: 10, borderRadius: 5, background: hatch(), boxShadow: "inset 0 0 0 1.5px " + T.red500 }} />}</>}
    {pi != null && <span style={{ position: "absolute", left: pi + "%", top: 98, transform: "translateX(-50%)", fontSize: 12, fontWeight: 600, padding: "1px 6px", borderRadius: 6, background: T.panelDim, color: T.ink700, whiteSpace: "nowrap" }}>initial {fd(M.init)}</span>}
    {pc != null && <span style={{ position: "absolute", left: pc + "%", top: 98, transform: "translateX(-50%)", fontSize: 12, fontWeight: 600, padding: "1px 6px", borderRadius: 6, background: T.ink900, color: inkOn(T.ink900), whiteSpace: "nowrap" }}>départ {fd(M.cur)}</span>}
    {pins.map(({ d, x }, i) => { const c = colorOf(d.type), top = lv[i] * 28;
      return <span key={d.id} title={d.type + " · " + d.days + " j · " + fd(d.date) + (d.note ? " · " + d.note : "")} style={{ position: "absolute", left: x + "%", top, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
        <span title={d.type + " +" + d.days + " j"} style={{ background: T.card, boxShadow: "inset 0 0 0 1px " + T.line, borderRadius: 8, padding: "3px 8px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }}>{d.type} +{d.days} j</span>
        <span style={{ width: 1, height: 82 - top, background: T.line }} /><span style={{ width: 10, height: 10, borderRadius: "50%", background: c, boxShadow: "0 0 0 3px " + T.card, marginTop: -6 }} /></span>; })}
  </div>;
}
// journal : déclarations et déplacements du départ
function Feed({ M, colorOf, pj, onDelete }) {
  if (!M.events.length) return <p style={{ margin: 0, color: T.ink500, fontSize: FZ.sm }}>Aucun retard déclaré ni déplacement du départ relevé</p>;
  return <ol aria-label="Journal des retards" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>{M.events.slice(0, 40).map((e, i, A) => {
    const last = i === A.length - 1, d = e.d, c = d ? colorOf(d.type) : T.panelDim, others = d && d.groupPjs ? d.groupPjs.filter(p => p !== pj) : [];
    return <li key={e.id} className="e-act-scope" style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 12, paddingBottom: 12, position: "relative" }}>
      {!last && <span aria-hidden="true" style={{ position: "absolute", left: 13, top: 28, bottom: 0, width: 2, background: T.panelDim }} />}
      <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontSize: 12, fontWeight: 600, background: c, color: d ? inkOn(c) : T.ink700 }}>{d ? d.days : "↦"}</span>
      <div style={{ background: T.surface, borderRadius: 12, padding: "8px 12px", minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "baseline" }}>
          <b style={{ fontWeight: 600, fontSize: FZ.sm }}>{d ? d.type + " · " + d.days + " j" : "Départ déplacé : " + fd(e.from) + " → " + fd(e.to)}</b>
          <span style={{ fontSize: FZ.xs, color: T.ink500, display: "inline-flex", gap: 6, alignItems: "center" }}>{fd(e.at)}{d ? (d.author ? " · " + d.author : "") : " · planning"}
            {d && onDelete && <button type="button" className="e-act" onClick={() => onDelete(d)} aria-label={"Supprimer la déclaration " + d.type + ", " + d.days + " j"} style={{ ...btn("ghost", "sm"), minHeight: 24, padding: "0 6px", fontSize: FZ.xs }}>Supprimer</button>}</span></div>
        {d && d.note && <p style={{ margin: "4px 0 0", fontSize: 13, color: T.ink700 }}>{d.note}</p>}
        {!d && <p style={{ margin: "4px 0 0", fontSize: 13, color: e.delta > 0 ? T.red600 : T.emerald600 }}>{e.delta > 0 ? "+" : ""}{e.delta} j</p>}
        {others.length > 0 && <span style={{ display: "inline-block", marginTop: 4, fontSize: FZ.xs, color: T.violet600, background: T.violet100, borderRadius: 999, padding: "1px 8px" }}>aussi : {others.join(", ")}</span>}
      </div></li>; })}</ol>;
}
// « Pourquoi » : causes classées, internes / externes, jours sans cause
function Why({ M, colorOf }) {
  const tot = Math.max(M.drift || 0, M.declared, 1), bar = (w, bg, extra) => <i style={{ display: "block", height: "100%", width: w + "%", background: bg, ...extra }} />;
  const row = (nm, days, c, h) => <div key={nm} style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr) 44px", gap: 10, alignItems: "center" }}>
    <span style={{ fontSize: 13, fontWeight: 500, display: "flex", gap: 8, alignItems: "center", minWidth: 0, color: h ? T.red600 : T.ink900 }}><i aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, flexShrink: 0, background: h ? hatch() : c }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nm}</span></span>
    <span style={{ height: 16, background: T.surface, borderRadius: 4, overflow: "hidden" }}>{bar(days / tot * 100, h ? hatch() : c, { borderRadius: 4 })}</span>
    <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, textAlign: "right", fontVariantNumeric: "tabular-nums", color: h ? T.red600 : T.ink900 }}>{days} j</b></div>;
  const grp = (side, l) => { const L = M.causes.filter(c => c.side === side); return L.length ? <React.Fragment key={side}><span style={{ ...lab(), fontWeight: 600, marginTop: 4 }}>{l}</span>{L.map(c => row(c.type, c.days, colorOf(c.type)))}</React.Fragment> : null; };
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <b style={{ fontWeight: 600 }}>Pourquoi ce retard</b>
    {M.declared > 0 || M.unexplained > 0 ? <>
      <div role="img" aria-label={"Externe " + M.ext + " j, interne " + M.int + " j, autre " + M.other + " j, sans cause " + M.unexplained + " j"} style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", background: T.surface }}>
        {[[M.ext, T.info500], [M.int, T.amber500], [M.other, T.ink300 || T.panelDim]].map(([v, c], i) => v > 0 ? <i key={i} style={{ width: v / tot * 100 + "%", background: c }} /> : null)}
        {M.unexplained > 0 && <i style={{ width: M.unexplained / tot * 100 + "%", background: hatch() }} />}</div>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Externe {M.ext} j · interne {M.int} j{M.other ? " · autre " + M.other + " j" : ""}{M.unexplained ? " · sans cause " + M.unexplained + " j" : ""}</span>
      {grp("ext", "Externes (fournisseur, FNR, client)")}{grp("int", "Internes")}{grp("", "Autres causes")}
      {M.unexplained > 0 && <><span style={{ ...lab(), fontWeight: 600, marginTop: 4, color: T.red600 }}>Sans cause</span>{row("À expliquer", M.unexplained, null, true)}</>}
    </> : <span style={{ fontSize: FZ.sm, color: T.ink500 }}>Le départ n'a pas bougé et aucun retard n'est déclaré</span>}
    <small style={{ fontSize: FZ.xs, color: T.ink500 }}>Règle : décalage = départ actuel − départ initial (jours calendaires) ; à expliquer = décalage − jours déclarés.</small>
  </div>;
}
// déclaration en 3 étapes : la cause, les jours, ce qui s'est passé (+ autres machines du projet), avec l'aperçu
function Declare({ M, types, colorOf, others, onNewType, onAdd, onClose }) {
  const [type, setType] = useState(""), [days, setDays] = useState(M.unexplained || 1), [note, setNote] = useState(""), [also, setAlso] = useState(() => new Set());
  const [newT, setNewT] = useState(null), [busy, setBusy] = useState(false);
  const n = Math.max(1, Math.round(Number(days) || 0)), side = causeSide(type);
  const after = { ext: M.ext + (side === "ext" ? n : 0), int: M.int + (side === "int" ? n : 0), other: M.other + (type && !side ? n : 0) }, rest = Math.max(0, (M.drift || 0) - M.declared - n), tot = Math.max(M.drift || 0, M.declared + n, 1);
  const go = async () => { if (!type || busy) return; setBusy(true); const ok = await onAdd([...also], type, n, note); setBusy(false); if (ok !== false) onClose(); };
  const addType = () => { const t = String(newT || "").trim(); if (!t) return; if (!types.includes(t)) onNewType([...types, t]); setType(t); setNewT(null); };
  const step = (k, l, body) => <div><span style={{ display: "inline-grid", placeItems: "center", width: 22, height: 22, borderRadius: "50%", background: T.ink900, color: inkOn(T.ink900), fontFamily: T.fontDisplay, fontSize: 12, fontWeight: 600, marginRight: 8 }}>{k}</span><b style={{ fontWeight: 600 }}>{l}</b><div style={{ marginTop: 8 }}>{body}</div></div>;
  const tile = on => ({ ...btn("sec", "sm"), justifyContent: "flex-start", textAlign: "left", whiteSpace: "normal", minHeight: 44, borderRadius: 12, padding: "6px 10px", gap: 8, background: T.card, boxShadow: on ? "inset 0 0 0 2px " + T.ink900 : "inset 0 0 0 1px " + T.line });
  return <div role="group" aria-label="Déclarer un retard" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 500, flex: 1 }}>Déclarer un retard</b><button type="button" onClick={onClose} style={btn("ghost", "sm")}>Fermer</button></div>
    {step(1, "La cause", <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 6 }}>
      {types.map(t => { const sd = causeSide(t), on = type === t; return <button key={t} type="button" aria-pressed={on} onClick={() => setType(t)} style={tile(on)}>
        <i aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, flexShrink: 0, background: colorOf(t) }} /><span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}><span style={{ fontSize: 13, fontWeight: 500, color: T.ink900 }}>{t}</span>{sd && <small style={{ fontSize: 12, color: T.ink500, fontWeight: 400 }}>{SIDE_LABEL[sd]}</small>}</span></button>; })}
      {onNewType && (newT == null ? <button type="button" onClick={() => setNewT("")} style={{ ...tile(false), color: T.ink700 }}>＋ Nouvelle cause</button>
        : <span style={{ display: "flex", gap: 4, gridColumn: "1 / -1" }}><input autoFocus={AF} aria-label="Nouvelle cause de retard" value={newT} maxLength={60} onChange={e => setNewT(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addType(); if (e.key === "Escape") setNewT(null); }} placeholder="Nom de la cause" style={{ flex: 1, minHeight: 36, borderRadius: 10, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 10px" }} />
          <button type="button" onClick={addType} disabled={!String(newT).trim()} title={String(newT).trim() ? undefined : "Tapez le nom de la cause"} style={btn("sec", "sm")}>Ajouter</button></span>)}
    </div>)}
    {step(2, "Combien de jours", <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", alignItems: "center", background: T.card, borderRadius: 999, boxShadow: "inset 0 0 0 1px " + T.line }}>
        <button type="button" aria-label="Un jour de moins" onClick={() => setDays(Math.max(1, n - 1))} style={{ ...btn("ghost", "sm"), width: 40, minHeight: 40, fontSize: 18 }}>−</button>
        <input aria-label="Jours de retard" inputMode="numeric" value={days} onChange={e => setDays(e.target.value.replace(/\D+/g, ""))} style={{ width: 56, border: 0, background: "transparent", textAlign: "center", fontFamily: T.fontDisplay, fontSize: FZ.lg, color: T.ink900 }} />
        <button type="button" aria-label="Un jour de plus" onClick={() => setDays(n + 1)} style={{ ...btn("ghost", "sm"), width: 40, minHeight: 40, fontSize: 18 }}>+</button></span>
      {M.unexplained > 0 && n !== M.unexplained && <button type="button" onClick={() => setDays(M.unexplained)} style={btn("sec", "sm")}>les {M.unexplained} j restants</button>}</div>)}
    {step(3, "Ce qui s'est passé", <>
      <textarea rows={3} aria-label="Précision sur le retard" value={note} onChange={e => setNote(e.target.value)} placeholder="ex. échangeur livré le 06/11 au lieu du 15/10" style={{ width: "100%", borderRadius: 10, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "8px 10px", font: "inherit", boxSizing: "border-box" }} />
      {others.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}><span style={lab()}>Aussi sur</span>{others.map(p => { const on = also.has(p); return <button key={p} type="button" aria-pressed={on} onClick={() => setAlso(s => { const x = new Set(s); if (x.has(p)) x.delete(p); else x.add(p); return x; })} style={{ ...btn(on ? "pri" : "sec", "sm"), minHeight: 28, fontFamily: T.fontMono }}>{p}</button>; })}</div>}</>)}
    <div style={{ background: T.surface, borderRadius: 12, padding: 12 }}><span style={lab()}>Après déclaration</span>
      <div aria-hidden="true" style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", background: T.card, marginTop: 8 }}>
        {[[after.ext, T.info500], [after.int, T.amber500], [after.other, T.ink300 || T.panelDim]].map(([v, c], i) => v > 0 ? <i key={i} style={{ width: v / tot * 100 + "%", background: c }} /> : null)}{rest > 0 && <i style={{ width: rest / tot * 100 + "%", background: hatch() }} />}</div>
      <p style={{ margin: "6px 0 0", fontSize: FZ.xs, color: T.ink700 }}>{type ? type + " +" + n + " j" : "Choisissez une cause"}{M.drift != null ? " · reste " + rest + " j à expliquer" : ""}</p></div>
    <button type="button" onClick={go} disabled={!type || busy} title={type ? undefined : "Choisissez d'abord la cause"} style={{ ...btn("pri", "md"), alignSelf: "flex-start" }}>{busy ? "Enregistrement…" : "Déclarer " + n + " j"}</button>
  </div>;
}
export function DelayTrack({ r, ini, delays, changeLog, delayTypes, siblings, onNewType, onAdd, onDelete }) {
  const M = useMemo(() => delayModel({ pj: r.pj, row: r, ini, delays, changeLog }), [r, ini, delays, changeLog]);
  const types = useMemo(() => { const L = [...(delayTypes || [])]; M.list.forEach(d => { if (!L.includes(d.type)) L.push(d.type); }); return L; }, [delayTypes, M.list]);
  const colorOf = t => { const dc = getDelayColors(), ix = types.indexOf(t); return dc[(ix < 0 ? types.length : ix) % dc.length]; };
  const [open, setOpen] = useState(false), side = useRef(null);
  useEffect(() => { if (open && side.current) side.current.scrollIntoView({ behavior: smooth(), block: "nearest" }); }, [open]); // la déclaration peut être sous le journal (écran étroit)
  const del = onDelete ? async d => { if (await askConfirm({ title: "Supprimer cette cause de retard ?", message: d.type + ", " + d.days + " j sur " + r.pj + ".", confirmLabel: "Supprimer la cause", danger: true })) onDelete(d); } : null;
  return <section aria-label="Retards" style={card()}>
    <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 420px", minWidth: 0 }}><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>Retards</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10, marginTop: 10 }}>
          <Kpi l="Décalage du départ" v={M.drift == null ? "—" : (M.drift > 0 ? "+" : "") + M.drift + " j"} />
          <Kpi l="Expliqués" v={M.declared + " j"} col={M.declared ? T.emerald600 : undefined} />
          <Kpi l="À expliquer" v={M.unexplained + " j"} col={M.unexplained ? T.red600 : undefined} /></div></div>
      {onAdd && !open && <button type="button" onClick={() => setOpen(true)} style={btn("pri", "md")}>{M.unexplained ? "Expliquer les " + M.unexplained + " j" : "＋ Déclarer un retard"}</button>}
    </div>
    {M.span && (M.list.length > 0 || M.moves.length > 0 || M.drift) ? <Track M={M} colorOf={colorOf} /> : null}
    <div className="enogia-fiche-split" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.4fr) minmax(300px,1fr)", gap: 16, alignItems: "start" }}>
      <Feed M={M} colorOf={colorOf} pj={r.pj} onDelete={del} />
      <div ref={side} style={{ minWidth: 0 }}>{open && onAdd
        ? <Declare M={M} types={types} colorOf={colorOf} others={(siblings || []).filter(p => p !== r.pj)} onNewType={onNewType} onClose={() => setOpen(false)} onAdd={(also, t, n, note) => onAdd([r.pj, ...also], t, n, note)} />
        : <Why M={M} colorOf={colorOf} />}</div>
    </div>
  </section>;
}
