// v440 (maquette v440-demandes.html, présentation A) : la page Demandes — deux volets, « On me demande » et « J'ai demandé », triés par
// échéance, les retards en tête. Elle rassemble les commentaires avec une échéance et les actions des plans d'action des RAI ; chaque
// bouton écrit dans la source (le commentaire ou l'action), jamais dans une copie. Modèle : src/demandes.js.
// v495 (maquette v495-demandes.html, validée : « go ») : forme des cadrans de l'accueil — deux cartes douces avec icône ronde et compteur,
// un repère en tête de chaque ligne (retard, date, état), visage de la personne, lignes sans filet, « Fait » / « Relancer » en seul bouton
// plein, « Refuser » / « Annuler » en croix ; trois pastilles de chiffres en haut.
import React, { useMemo, useState } from "react";
import { T, FZ, btn } from "../theme";
import { PjPlate, Avatar } from "../pjMeta";
import { Pill, Segmented, EmptyState, NavIcon, IconBtn } from "./SharedUI";
import { askConfirm } from "../confirm";
import { notify } from "./SharedUI";
import { checkOn, riseAt, celebrate } from "../validateFx"; // v720 : animations reprises d’Onboarding RH
import { demandesFor, groupOpen, lateDays, isClosedAsk, openCount, ASK_LABEL } from "../demandes";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
const todayIso = () => new Date().toLocaleDateString("sv-SE");
const FIELD = { minHeight: 30, padding: "0 8px", borderRadius: 8, get border() { return "1px solid " + T.line; }, get background() { return T.card; }, get color() { return T.ink900; }, fontSize: FZ.xs, get fontFamily() { return T.font; }, minWidth: 0 };
const addDay = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const CARD = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "18px 20px 14px", minWidth: 0 });

// repère en tête de ligne : retard (rouge), date (encre aujourd'hui, orange demain, gris ensuite), état d'une demande close
function DueChip({ x, today, closed, late }) {
  const tone = closed ? (x.st === "fait" ? [T.emerald100, T.emerald600] : [T.amber100, T.amber600]) : late ? [T.red100, T.red600] : !x.due ? [T.surfaceAlt, T.ink500]
    : x.due === today ? [T.ink900, T.card] : x.due === addDay(today, 1) ? [T.amber100, T.amber600] : [T.surfaceAlt, T.ink700];
  const d = x.due ? new Date(String(x.due).slice(0, 10) + "T12:00:00") : null;
  const small = { fontFamily: T.font, fontSize: 12, fontWeight: 500 };
  return <span aria-hidden="true" style={{ width: 58, height: 42, flexShrink: 0, borderRadius: 10, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, background: tone[0], color: tone[1], fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 600, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
    {closed ? <NavIcon name={x.st === "fait" ? "check" : "close"} size={18} />
      : late ? <>+{late}<span style={small}>jour{late > 1 ? "s" : ""}</span></>
      : d && !isNaN(d) ? <>{d.getDate()}<span style={small}>{d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span></>
      : <NavIcon name="clock" size={18} />}</span>;
}

function Row({ x, side, today, onAsk, onRai, openPj, openRai, lastOpen }) {
  const [refusing, setRefusing] = useState(false), [why, setWhy] = useState("");
  const late = isClosedAsk(x) ? 0 : lateDays(x.due, today), closed = isClosedAsk(x), rai = x.src === "rai";
  const set = patch => (rai ? onRai(x.pj, x.aid, patch.st === "fait" ? { done: today } : { done: "" }) : onAsk(x.pj, x.idx, patch));
  const who = side === "in" ? x.from : rai ? (x.toLabel ? "à " + x.toLabel : "au pôle " + x.pole) : "à " + x.toLabel;
  const face = side === "in" ? x.from : x.toLabel;
  const dueTxt = closed ? null : !x.due ? "sans échéance" : late ? "pour le " + fd(x.due) + ", " + late + " j de retard" : x.due === today ? "pour aujourd'hui" : "pour le " + fd(x.due);
  return <div className="e-dem-row" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px", padding: "8px 6px", borderRadius: 12, minHeight: 56 }}>
    <DueChip x={x} today={today} closed={closed} late={late} />
    <button type="button" onClick={() => openPj && openPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative", flexShrink: 0 }}><PjPlate pj={x.pj} /></button>
    <div style={{ flex: "1 1 200px", minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
      <div style={{ fontSize: FZ.sm, fontWeight: 500, color: T.ink900, lineHeight: 1.35, overflowWrap: "anywhere" }}>{x.text}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 6px", alignItems: "center", fontSize: FZ.xs, color: T.ink500 }}>
        {rai && <Pill>RAI</Pill>}{rai && x.bloq && <Pill tone="bad">Bloquante</Pill>}
        {face && <Avatar name={face} tint={T.surfaceAlt} size={20} />}
        <span>{who}{side === "in" && rai ? (x.to.length ? " · pôle " + x.pole + ", pour vous" : " · pôle " + x.pole) : ""}</span>
        {closed ? <Pill tone={x.st === "fait" ? "ok" : "warn"}>{ASK_LABEL[x.st]}{x.doneAt ? " le " + fd(x.doneAt) : ""}</Pill>
          : <span style={{ fontVariantNumeric: "tabular-nums", ...(late ? { color: T.red600, fontWeight: 500 } : {}) }}>{dueTxt}</span>}
        {!closed && x.st === "pris" && <Pill tone="ok">Prise</Pill>}
        {!closed && side === "out" && !rai && x.st === "" && <Pill tone={x.seen ? "ok" : "warn"}>{x.seen ? "Vue" : "Pas encore vue"}</Pill>}
        {closed && x.note && <span>« {x.note} »</span>}
        {!closed && x.nudge && <span>relancée le {fd(x.nudge)}</span>}
      </div>
      {refusing && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        <input value={why} onChange={e => setWhy(e.target.value)} placeholder="Raison du refus" aria-label={"Raison du refus pour " + x.pj} style={{ ...FIELD, flex: "1 1 180px" }} />
        <button type="button" disabled={!why.trim()} title={why.trim() ? undefined : "Écrivez la raison du refus"} onClick={() => { set({ st: "refus", note: why.trim() }); setRefusing(false); }} style={btn("sec", "sm")}>Refuser</button>
        <button type="button" onClick={() => setRefusing(false)} style={btn("ghost", "sm")}>Annuler</button></div>}
    </div>
    <div className="e-dem-acts" style={{ display: "flex", gap: 6, alignItems: "center", marginLeft: "auto", flexShrink: 0 }}>
      {closed ? <button type="button" onClick={() => set({ st: "", note: "" })} style={btn("ghost", "sm")}>Rouvrir</button>
        : side === "in" ? <>
          {!rai && x.st === "" && <button type="button" className="e-dem-sec" onClick={() => set({ st: "pris" })} style={btn("ghost", "sm")}>Je m'en occupe</button>}
          {rai && openRai && <button type="button" className="e-dem-sec" onClick={() => openRai(x.pj)} style={btn("ghost", "sm")}>Ouvrir la RAI</button>}
          <button type="button" onClick={e => { const b = e.currentTarget; checkOn(b); riseAt(b, "+1"); if (lastOpen) celebrate({ title: "Plus aucune demande à faire", sub: "Tout est traité" }); set({ st: "fait" }); notify("Demande faite : " + x.pj, "ok", { label: "Annuler", onClick: () => set({ st: x.st || "", note: "" }) }); }} style={{ ...btn("pri", "sm"), borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name="check" size={14} />Fait</button>
          {!rai && !refusing && <IconBtn icon="close" label={"Refuser la demande " + x.pj} size={32} onClick={() => setRefusing(true)} />}</>
        : !rai && onAsk ? <>{/* v442 : côté demandeur */}
          <button type="button" onClick={async () => { if (await onAsk(x.pj, x.idx, { nudge: true }) !== false) notify("Relance envoyée : la demande revient dans la cloche de " + (x.toLabel || "la personne"), "ok"); }} style={{ ...btn(late ? "pri" : "ghost", "sm"), borderRadius: 999 }} className={late ? undefined : "e-dem-sec"}>Relancer</button>
          <IconBtn icon="close" label={"Annuler la demande " + x.pj} size={32} onClick={async () => { if (await askConfirm({ title: "Annuler cette demande ?", message: "« " + x.text + " » restera un commentaire de " + x.pj + ", sans échéance.", confirmLabel: "Annuler la demande", danger: true })) onAsk(x.pj, x.idx, null); }} /></>
        : rai && openRai ? <button type="button" className="e-dem-sec" onClick={() => openRai(x.pj)} style={btn("ghost", "sm")}>Ouvrir la RAI</button> : null}
    </div>
  </div>;
}

function Volet({ title, icon, color, list, side, today, mode, ...acts }) {
  const groups = mode === "done" ? [["done", "Faites ou refusées", list.filter(isClosedAsk).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt))).slice(0, 30)]].filter(g => g[2].length) : groupOpen(list, today);
  const n = groups.reduce((s, g) => s + g[2].length, 0);
  return <section aria-label={title} style={{ ...CARD(), background: "linear-gradient(" + color + "," + color + ") 20px 0 / 36px 4px no-repeat, " + T.card }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
      <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 999, background: T.ink900, color: T.card, display: "grid", placeItems: "center", flexShrink: 0 }}><NavIcon name={icon} size={16} /></span>
      <h2 style={{ margin: 0, fontSize: FZ.md, fontWeight: 600, color: T.ink900, fontFamily: T.font }}>{title}</h2>
      <span style={{ marginLeft: "auto", fontSize: FZ.sm, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span>
    </div>
    {n === 0 && <EmptyState inline title={mode === "done" ? "Rien de clos pour l'instant" : side === "out" ? "Vous n'attendez rien de personne" : "Rien à faire pour l'instant"} hint={mode === "done" ? undefined : side === "out" ? "Taguez quelqu'un avec @ dans le commentaire d'un PJ et donnez une échéance" : undefined} />}
    {groups.map(([id, l, L]) => <div key={id}>
      <div className="e-dem-grp" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.xs, fontWeight: 600, color: id === "late" ? T.red600 : T.ink500, margin: "14px 4px 4px" }}>{l} · {L.length}</div>
      {L.map(x => <Row key={x.key} x={x} side={side} today={today} lastOpen={mode !== "done" && side === "in" && n === 1} {...acts} />)}</div>)}
    {mode === "done" && list.filter(isClosedAsk).length > 30 && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8 }}>Les 30 plus récentes sur {list.filter(isClosedAsk).length}</div>}
  </section>;
}

const StatPill = ({ icon, n, label, bad }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 14px 0 5px", borderRadius: 999, background: T.card, boxShadow: T.shadowCard, fontSize: FZ.sm, color: T.ink700 }}>
  <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 999, display: "grid", placeItems: "center", background: bad && n ? T.red100 : T.surfaceAlt, color: bad && n ? T.red600 : T.ink700 }}><NavIcon name={icon} size={14} /></span>
  <b style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 600, color: bad && n ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b>{label}</span>;

export function DemandesPage({ comments, rai, me, myName, pole, nameOf, onAsk, onRai, openPj, openRai, today = todayIso() }) {
  const [mode, setMode] = useState("open");
  const d = useMemo(() => demandesFor({ comments, rai, me, myName, pole, nameOf }), [comments, rai, me, myName, pole, nameOf]);
  const acts = { onAsk, onRai, openPj, openRai, today }, nOpen = openCount(d.inbox) + openCount(d.sent), nDone = d.inbox.filter(isClosedAsk).length + d.sent.filter(isClosedAsk).length;
  const nLate = [...d.inbox, ...d.sent].filter(x => !isClosedAsk(x) && lateDays(x.due, today) > 0).length;
  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
      <Segmented label="Demandes affichées" value={mode} onChange={setMode} options={[["open", "Ouvertes · " + nOpen], ["done", "Faites · " + nDone], ["team", "Toute l'équipe · " + openCount(d.team)]]} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <StatPill icon="inbox" n={openCount(d.inbox)} label="on me demande" />
        <StatPill icon="warning" n={nLate} label="en retard" bad />
        <StatPill icon="at" n={openCount(d.sent)} label="j'ai demandé" />
      </div>
    </div>
    {!pole && <div style={{ fontSize: FZ.xs, color: T.ink500, margin: "-6px 0 12px" }}>Aucun pôle n'est réglé pour votre compte : seules les actions de RAI qui vous nomment apparaissent</div>}
    {mode === "team" ? <Volet title="Demandes ouvertes de l'équipe" icon="manager" color={T.accent} list={d.team} side="out" mode="open" {...acts} onAsk={null} />
      : <div className="e-dem-two" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 16, alignItems: "start" }}>
        <Volet title="On me demande" icon="inbox" color={T.amber500} list={d.inbox} side="in" mode={mode} {...acts} />
        <Volet title="J'ai demandé" icon="at" color={T.accent} list={d.sent} side="out" mode={mode} {...acts} />
      </div>}
  </div>;
}
