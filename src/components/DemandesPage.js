// v440 (maquette v440-demandes.html, présentation A) : la page Demandes — deux volets, « On me demande » et « J'ai demandé », triés par
// échéance, les retards en tête. Elle rassemble les commentaires avec une échéance et les actions des plans d'action des RAI ; chaque
// bouton écrit dans la source (le commentaire ou l'action), jamais dans une copie. Modèle : src/demandes.js.
import React, { useMemo, useState } from "react";
import { T, FZ, btn } from "../theme";
import { PjPlate } from "../pjMeta";
import { Pill, Segmented, EmptyState } from "./SharedUI";
import { askConfirm } from "../confirm";
import { notify } from "./SharedUI";
import { demandesFor, groupOpen, lateDays, isClosedAsk, openCount, ASK_LABEL } from "../demandes";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
const todayIso = () => new Date().toLocaleDateString("sv-SE");
const FIELD = { minHeight: 30, padding: "0 8px", borderRadius: 8, get border() { return "1px solid " + T.line; }, get background() { return T.card; }, get color() { return T.ink900; }, fontSize: FZ.xs, get fontFamily() { return T.font; }, minWidth: 0 };

function Row({ x, side, today, onAsk, onRai, openPj, openRai }) {
  const [refusing, setRefusing] = useState(false), [why, setWhy] = useState("");
  const late = isClosedAsk(x) ? 0 : lateDays(x.due, today), closed = isClosedAsk(x), rai = x.src === "rai";
  const set = patch => (rai ? onRai(x.pj, x.aid, patch.st === "fait" ? { done: today } : { done: "" }) : onAsk(x.pj, x.idx, patch));
  const who = side === "in" ? x.from : rai ? (x.toLabel ? "à " + x.toLabel : "au pôle " + x.pole) : "à " + x.toLabel;
  return <div className="e-dem-row" style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px solid " + T.line, minHeight: 44 }}>
    <button type="button" onClick={() => openPj && openPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative" }}><PjPlate pj={x.pj} /></button>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: FZ.sm, fontWeight: 500, color: T.ink900, overflowWrap: "anywhere" }}>{x.text}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 6px", alignItems: "center", fontSize: FZ.xs, color: T.ink500 }}>
        {rai && <Pill>RAI</Pill>}{rai && x.bloq && <Pill tone="bad">Bloquante</Pill>}
        <span>{who}{side === "in" && rai ? (x.to.length ? " · pôle " + x.pole + ", pour vous" : " · pôle " + x.pole) : ""}</span>
        {closed ? <Pill tone={x.st === "fait" ? "ok" : "warn"}>{ASK_LABEL[x.st]}{x.doneAt ? " le " + fd(x.doneAt) : ""}</Pill>
          : <span style={{ fontVariantNumeric: "tabular-nums", ...(late ? { color: T.red600 || T.red500, fontWeight: 500 } : {}) }}>{x.due ? "pour le " + fd(x.due) + (late ? ", " + late + " j de retard" : "") : "sans échéance"}</span>}
        {!closed && x.st === "pris" && <Pill tone="info">Prise</Pill>}
        {!closed && side === "out" && !rai && x.st === "" && <Pill>{x.seen ? "Vue" : "Pas encore vue"}</Pill>}
        {closed && x.note && <span>« {x.note} »</span>}
        {!closed && x.nudge && <span>relancée le {fd(x.nudge)}</span>}
      </div>
      {refusing && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        <input value={why} onChange={e => setWhy(e.target.value)} placeholder="Raison du refus" aria-label={"Raison du refus pour " + x.pj} style={{ ...FIELD, flex: "1 1 180px" }} />
        <button type="button" disabled={!why.trim()} title={why.trim() ? undefined : "Écrivez la raison du refus"} onClick={() => { set({ st: "refus", note: why.trim() }); setRefusing(false); }} style={btn("sec", "sm")}>Refuser</button>
        <button type="button" onClick={() => setRefusing(false)} style={btn("ghost", "sm")}>Annuler</button></div>}
    </div>
    <div className="e-dem-acts" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
      {closed ? <button type="button" onClick={() => set({ st: "", note: "" })} style={btn("ghost", "sm")}>Rouvrir</button>
        : side === "in" ? <>
          {!rai && x.st === "" && <button type="button" onClick={() => set({ st: "pris" })} style={btn("sec", "sm")}>Je m'en occupe</button>}
          <button type="button" onClick={() => { set({ st: "fait" }); notify("Demande faite : " + x.pj, "ok", { label: "Annuler", onClick: () => set({ st: x.st || "", note: "" }) }); }} style={btn("sec", "sm")}>Fait</button>
          {!rai && !refusing && <button type="button" onClick={() => setRefusing(true)} style={btn("ghost", "sm")}>Refuser</button>}</>
        : !rai && onAsk ? <>{/* v442 : côté demandeur */}
          <button type="button" onClick={async () => { if (await onAsk(x.pj, x.idx, { nudge: true }) !== false) notify("Relance envoyée : la demande revient dans la cloche de " + (x.toLabel || "la personne"), "ok"); }} style={btn("sec", "sm")}>Relancer</button>
          <button type="button" onClick={async () => { if (await askConfirm({ title: "Annuler cette demande ?", message: "« " + x.text + " » restera un commentaire de " + x.pj + ", sans échéance.", confirmLabel: "Annuler la demande", danger: true })) onAsk(x.pj, x.idx, null); }} style={btn("ghost", "sm")}>Annuler</button></> : null}
      {rai && openRai && <button type="button" onClick={() => openRai(x.pj)} style={btn("ghost", "sm")}>Ouvrir la RAI</button>}
    </div>
  </div>;
}

function Volet({ title, list, side, today, mode, ...acts }) {
  const groups = mode === "done" ? [["done", "Faites ou refusées", list.filter(isClosedAsk).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt))).slice(0, 30)]].filter(g => g[2].length) : groupOpen(list, today);
  const n = groups.reduce((s, g) => s + g[2].length, 0);
  return <section style={{ minWidth: 0 }}>
    <h2 style={{ margin: 0, fontSize: FZ.md, fontWeight: 600, color: T.ink900, fontFamily: T.font }}>{title} · {n}</h2>
    {n === 0 && <EmptyState inline title={mode === "done" ? "Rien de clos pour l'instant" : side === "out" ? "Vous n'attendez rien de personne" : "Rien à faire pour l'instant"} hint={mode === "done" ? undefined : side === "out" ? "Taguez quelqu'un avec @ dans le commentaire d'un PJ et donnez une échéance" : undefined} />}
    {groups.map(([id, l, L]) => <div key={id}>
      <div style={{ fontSize: FZ.xs, fontWeight: 500, color: id === "late" ? (T.red600 || T.red500) : T.ink500, margin: "14px 0 4px" }}>{l} · {L.length}</div>
      {L.map(x => <Row key={x.key} x={x} side={side} today={today} {...acts} />)}</div>)}
    {mode === "done" && list.filter(isClosedAsk).length > 30 && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8 }}>Les 30 plus récentes sur {list.filter(isClosedAsk).length}</div>}
  </section>;
}

export function DemandesPage({ comments, rai, me, myName, pole, nameOf, onAsk, onRai, openPj, openRai, today = todayIso() }) {
  const [mode, setMode] = useState("open");
  const d = useMemo(() => demandesFor({ comments, rai, me, myName, pole, nameOf }), [comments, rai, me, myName, pole, nameOf]);
  const acts = { onAsk, onRai, openPj, openRai, today }, nOpen = openCount(d.inbox) + openCount(d.sent), nDone = d.inbox.filter(isClosedAsk).length + d.sent.filter(isClosedAsk).length;
  return <div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
      <Segmented label="Demandes affichées" value={mode} onChange={setMode} options={[["open", "Ouvertes · " + nOpen], ["done", "Faites · " + nDone], ["team", "Toute l'équipe · " + openCount(d.team)]]} />
      {!pole && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucun pôle n'est réglé pour votre compte : seules les actions de RAI qui vous nomment apparaissent</span>}
    </div>
    {mode === "team" ? <Volet title="Demandes ouvertes de l'équipe" list={d.team} side="out" mode="open" {...acts} onAsk={null} />
      : <div className="e-dem-two" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "20px 24px", alignItems: "start" }}>
        <Volet title="On me demande" list={d.inbox} side="in" mode={mode} {...acts} />
        <Volet title="J'ai demandé" list={d.sent} side="out" mode={mode} {...acts} />
      </div>}
  </div>;
}
