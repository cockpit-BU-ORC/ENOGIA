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
import { dateWords } from "../dateWords";
import { useIsPhone } from "../useIsPhone";
import { MoreMenu } from "./MoreMenu";
import { demandesFor, groupOpen, lateDays, isClosedAsk, openCount, ASK_LABEL } from "../demandes";

// v778 (maquette v778-demandes.html, « go » A1 B1) : dates en mots, repère sans fond, aucun bouton plein, chiffres du haut en ligne de texte,
// plus de rond d'icône, actions secondaires au survol, volets empilés par requête de conteneur (.e-dem).
const fd = iso => dateWords(iso, "");
const todayIso = () => new Date().toLocaleDateString("sv-SE");
const FIELD = { minHeight: 30, padding: "0 8px", borderRadius: 8, get border() { return "1px solid " + T.line; }, get background() { return T.card; }, get color() { return T.ink900; }, fontSize: FZ.xs, get fontFamily() { return T.font; }, minWidth: 0 };
const addDay = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const CARD = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "18px 20px 14px", minWidth: 0 });

// repère en tête de ligne : retard (rouge), date (encre aujourd'hui, orange demain, gris ensuite), état d'une demande close
function DueChip({ x, today, closed, late }) {
  const ink = closed ? (x.st === "fait" ? T.emerald600 : T.amber600) : late ? T.red600 : !x.due ? T.ink500 : x.due === addDay(today, 1) ? T.amber600 : T.ink900;
  const d = x.due ? new Date(String(x.due).slice(0, 10) + "T12:00:00") : null;
  const small = { fontFamily: T.font, fontSize: 12, fontWeight: 500, color: late ? T.red600 : T.ink500, marginTop: 2 };
  return <span aria-hidden="true" style={{ width: 52, minHeight: 40, flexShrink: 0, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: ink, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
    {closed ? <NavIcon name={x.st === "fait" ? "check" : "close"} size={18} />
      : late ? <>+{late} j<span style={small}>retard</span></>
      : d && !isNaN(d) ? <>{d.getDate()}<span style={small}>{d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span></>
      : <NavIcon name="clock" size={18} />}</span>;
}

function Row({ x, side, today, onAsk, onRai, openPj, openRai, lastOpen }) {
  const phone = useIsPhone(); // v847 (maquette v845-telephone-lot7) : au téléphone, « Je m'en occupe », « Refuser » et « Annuler la demande » passent dans ⋯
  const [refusing, setRefusing] = useState(false), [why, setWhy] = useState("");
  const late = isClosedAsk(x) ? 0 : lateDays(x.due, today), closed = isClosedAsk(x), rai = x.src === "rai";
  const set = patch => (rai ? onRai(x.pj, x.aid, patch.st === "fait" ? { done: today } : { done: "" }) : onAsk(x.pj, x.idx, patch));
  const who = side === "in" ? x.from : rai ? (x.toLabel ? "à " + x.toLabel : "au pôle " + x.pole) : "à " + x.toLabel;
  const face = side === "in" ? x.from : x.toLabel;
  const dueTxt = closed ? null : !x.due ? "sans échéance" : late ? "pour le " + fd(x.due) : x.due === today ? "pour aujourd'hui" : "pour le " + fd(x.due);
  return <div className="e-dem-row e-act-scope" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px", padding: "8px 6px", borderRadius: 12, minHeight: 56 }}>
    <DueChip x={x} today={today} closed={closed} late={late} />
    <button type="button" onClick={() => openPj && openPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative", flexShrink: 0 }}><PjPlate pj={x.pj} /></button>
    <div style={{ flex: "1 1 200px", minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
      <div style={{ fontSize: FZ.sm, fontWeight: 500, color: T.ink900, lineHeight: 1.35, overflowWrap: "anywhere" }}>{x.text}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 6px", alignItems: "center", fontSize: FZ.xs, color: T.ink500 }}>
        {rai && <Pill>RAI</Pill>}{rai && x.bloq && <Pill tone="bad">Bloquante</Pill>}
        {face && <Avatar name={face} tint={T.surfaceAlt} size={20} />}
        <span>{who}{side === "in" && rai ? (x.to.length ? " · pôle " + x.pole + ", pour vous" : " · pôle " + x.pole) : ""}</span>
        {closed ? <Pill tone={x.st === "fait" ? "ok" : "warn"}>{ASK_LABEL[x.st]}{x.doneAt ? " le " + fd(x.doneAt) : ""}</Pill>
          : <span style={{ fontVariantNumeric: "tabular-nums" }}>{dueTxt}</span>}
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
          {!rai && x.st === "" && !phone && <button type="button" className="e-dem-sec" onClick={() => set({ st: "pris" })} style={btn("ghost", "sm")}>Je m'en occupe</button>}
          {rai && openRai && <button type="button" className="e-dem-sec" onClick={() => openRai(x.pj)} style={btn("ghost", "sm")}>Ouvrir la RAI</button>}
          <button type="button" onClick={e => { const b = e.currentTarget; checkOn(b); riseAt(b, "+1"); if (lastOpen) celebrate({ title: "Plus aucune demande à faire", sub: "Tout est traité" }); set({ st: "fait" }); notify("Demande faite : " + x.pj, "ok", { label: "Annuler", onClick: () => set({ st: x.st || "", note: "" }) }); }} style={{ ...btn("sec", "sm"), display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name="check" size={14} />Fait</button>
          {!rai && !refusing && (phone ? <MoreMenu label={"Autres actions sur la demande " + x.pj} items={[x.st === "" && { label: "Je m'en occupe", onClick: () => set({ st: "pris" }) }, { label: "Refuser", danger: true, onClick: () => setRefusing(true) }]} />
            : <IconBtn icon="close" label={"Refuser la demande " + x.pj} size={32} onClick={() => setRefusing(true)} />)}</>
        : !rai && onAsk ? <>{/* v442 : côté demandeur */}
          <button type="button" onClick={async () => { if (await onAsk(x.pj, x.idx, { nudge: true }) !== false) notify("Relance envoyée : la demande revient dans la cloche de " + (x.toLabel || "la personne"), "ok"); }} style={btn(late ? "sec" : "ghost", "sm")} className={late ? undefined : "e-dem-sec"}>Relancer</button>
          {(() => { const cancel = async () => { if (await askConfirm({ title: "Annuler cette demande ?", message: "« " + x.text + " » restera un commentaire de " + x.pj + ", sans échéance.", confirmLabel: "Annuler la demande", danger: true })) onAsk(x.pj, x.idx, null); };
            return phone ? <MoreMenu label={"Autres actions sur la demande " + x.pj} items={[{ label: "Annuler la demande", danger: true, onClick: cancel }]} /> : null; })()}
          {!phone && <IconBtn icon="close" label={"Annuler la demande " + x.pj} size={32} onClick={async () => { if (await askConfirm({ title: "Annuler cette demande ?", message: "« " + x.text + " » restera un commentaire de " + x.pj + ", sans échéance.", confirmLabel: "Annuler la demande", danger: true })) onAsk(x.pj, x.idx, null); }} />}</>
        : rai && openRai ? <button type="button" className="e-dem-sec" onClick={() => openRai(x.pj)} style={btn("ghost", "sm")}>Ouvrir la RAI</button> : null}
    </div>
  </div>;
}

function Volet({ title, color, list, side, today, mode, ...acts }) {
  const groups = mode === "done" ? [["done", "Faites ou refusées", list.filter(isClosedAsk).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt))).slice(0, 30)]].filter(g => g[2].length) : groupOpen(list, today);
  const n = groups.reduce((s, g) => s + g[2].length, 0);
  return <section aria-label={title} style={{ ...CARD(), background: "linear-gradient(" + color + "," + color + ") 20px 0 / 36px 4px no-repeat, " + T.card }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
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

const Fact = ({ n, label, bad }) => <span style={{ color: bad && n ? T.red600 : T.ink500 }}><b style={{ fontWeight: 600, color: bad && n ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b> {label}</span>;
const segL = (l, n) => <>{l} <span style={{ color: T.ink500, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{n}</span></>;
const DOT = () => <span aria-hidden="true">·</span>;

export function DemandesPage({ comments, rai, me, myName, pole, nameOf, onAsk, onRai, openPj, openRai, today = todayIso() }) {
  const [mode, setMode] = useState("open"), phone = useIsPhone();
  // v845 (maquette v845-telephone-lot7, « Go, lot 7 ») : au téléphone, un côté à la fois (choix gardé sur ce poste)
  const [side, setSideS] = useState(() => { try { return localStorage.getItem("enogia_dem_side") === "out" ? "out" : "in"; } catch (e) { return "in"; } });
  const setSide = v => { setSideS(v); try { localStorage.setItem("enogia_dem_side", v); } catch (e) { /* stockage indisponible */ } };
  const d = useMemo(() => demandesFor({ comments, rai, me, myName, pole, nameOf }), [comments, rai, me, myName, pole, nameOf]);
  const acts = { onAsk, onRai, openPj, openRai, today }, nOpen = openCount(d.inbox) + openCount(d.sent), nDone = d.inbox.filter(isClosedAsk).length + d.sent.filter(isClosedAsk).length;
  const nLate = [...d.inbox, ...d.sent].filter(x => !isClosedAsk(x) && lateDays(x.due, today) > 0).length;
  return <div className="e-dem">
    <div style={{ display: "flex", gap: "8px 18px", flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
      <Segmented label="Demandes affichées" value={mode} onChange={setMode} options={[["open", segL("Ouvertes", nOpen)], ["done", segL("Faites", nDone)], ["team", segL("Toute l'équipe", openCount(d.team))]]} />
      {!phone && <div className="e-dem-facts" style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap", fontSize: FZ.sm }}>
        <Fact n={openCount(d.inbox)} label="on me demande" /><DOT /><Fact n={nLate} label="en retard" bad /><DOT /><Fact n={openCount(d.sent)} label="j'ai demandé" />
      </div>}
    </div>
    {!pole && <div style={{ fontSize: FZ.xs, color: T.ink500, margin: "-6px 0 12px" }}>Aucun pôle n'est réglé pour votre compte : seules les actions de RAI qui vous nomment apparaissent</div>}
    {phone && mode !== "team" && <div style={{ marginBottom: 10 }}><Segmented label="Côté des demandes" value={side} onChange={setSide} options={[["in", segL("On me demande", mode === "done" ? d.inbox.filter(isClosedAsk).length : openCount(d.inbox))], ["out", segL("J'ai demandé", mode === "done" ? d.sent.filter(isClosedAsk).length : openCount(d.sent))]]} />
      {(() => { const m = (side === "in" ? d.sent : d.inbox).filter(x => !isClosedAsk(x) && lateDays(x.due, today) > 0).length; return mode !== "done" && m > 0 ? <div style={{ fontSize: 13, color: T.red600, margin: "6px 2px 0" }}>{m} en retard de l’autre côté</div> : null; })()}</div>}
    {mode === "team" ? <Volet title="Demandes ouvertes de l'équipe" color={T.accent} list={d.team} side="out" mode="open" {...acts} onAsk={null} />
      : phone ? (side === "in" ? <Volet title="On me demande" color={T.amber500} list={d.inbox} side="in" mode={mode} {...acts} /> : <Volet title="J'ai demandé" color={T.accent} list={d.sent} side="out" mode={mode} {...acts} />)
      : <div className="e-dem-two" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 16, alignItems: "start" }}>
        <Volet title="On me demande" color={T.amber500} list={d.inbox} side="in" mode={mode} {...acts} />
        <Volet title="J'ai demandé" color={T.accent} list={d.sent} side="out" mode={mode} {...acts} />
      </div>}
  </div>;
}
