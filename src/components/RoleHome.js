import React, { useMemo } from "react";
import { WidgetBoard, widgetsFromSpans } from "./WidgetBoard";
import { T, FZ, btn } from "../theme";
import { isPhone } from "../useIsPhone";
import { isClosed as savClosed, isHighPrio, prioOf } from "../savFlow";
import { presenceKind, presenceDates, ETAT_META, PjPlate, getPjMeta, chefsOf, CountryFlag, SHIPPED_SINCE, countShippedYTD, Avatar } from "../pjMeta";
import { buildFeed, whenTxt } from "../liveFeed"; // v418 : fil « En direct »
import { AdvanceCtx, exportAdvanceXlsx } from "../advanceCtx"; // v426 : export de l'avancement pour le DAF
import { NavIcon, tableTh, tileBtn, AnimatedNumber, LateMark, isLateWord } from "./SharedUI";
import { toneOf, LeadChip, DateChip, IconChip } from "./leadChips"; // v496 : étiquettes communes
import { planOf, catalogOf, activeSections, progressOf, effRange, isForced, testersOf, findConflicts } from "../testPlan";
import { turbineStatus } from "../turbines";
import { weekKey } from "../cdpWeekly"; // v811 : rappel du point de la semaine
import { blockOn } from "../profiles";
import { getCashinDoc, cashOverview, todayISO as cashToday } from "../cashinLink";
import { toCollect } from "../cashinModel";
import { useCashin } from "../useCashin";
import { weeklyReport, curveGeom, fmtS } from "../cashWeekly";
import { useRai, raiGate } from "../raiStatus";
import { fmtEur } from "../pjProgress";
import { transportList, CLICKUP_LIST_URL, trackOf, whenOf, TRACK, MODE_LABEL, vehicleOf, gapOf, metaOf, weightTxt, summaryOf, pickupOf, deliveryOf, stepOf } from "../transports"; // v413 : demandes de transport ClickUp
import { AtelierGoalsBody } from "./AtelierGoals";
import { CotechMine } from "./CotechMine"; // v542
import { LivAtelierBody } from "./LivAtelierCard"; // v543 // v541 : objectifs de la semaine de l'atelier
import { PjWorldMap } from "./PjWorldMap"; // v522 : carte des PJ (Leaflet chargé à la demande)
import { useProdModel } from "../prodModel"; // v324 : makeModel chargé à la demande
import { planWeeks, atelierCap, CAPA_DEFAUT } from "../loadWeeks"; // v289 : sans les graphiques du Manager
import { achatsRiskText } from "../achatsRisk"; // v711 (audit §7) : achats après le lancement de la production
import { HOME_DEFAULTS } from "../homeDefaults"; // v696 : cadrans par défaut dans un petit module (RoleHome se charge à la demande)
export { HOME_DEFAULTS };

// v188 — Accueils par rôle. v229 (maquettes validées par Gabriel : « Go les 5 accueils ») : un catalogue de cadrans commun et une
// disposition par poste — chef de projet, testeur, chef d'atelier, directeur de production turbines, autres personnes (+ direction).
// La disposition est la même pour tout le poste (figée) ; seul le propriétaire la règle (« Disposer les cadrans ») et peut
// ajouter un cadran du catalogue ou en retirer un. Elle est enregistrée dans planning/profiles.homeLayouts[rôle].
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dIso = x => { if (!x) return ""; const d = new Date(x); return isNaN(d) ? "" : iso(d); };
const fmtD = s => { if (!s) return "—"; const d = new Date(String(s).slice(0, 10) + "T12:00:00"); return isNaN(d) ? "—" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }).replace(".", ""); };
const fmtDay = s => { if (!s) return "—"; const d = new Date(String(s).slice(0, 10) + "T12:00:00"); return isNaN(d) ? "—" : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }); };
const addD = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const monday = s => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const DOW = ["Lun", "Mar", "Mer", "Jeu", "Ven"];
const workDays = (a, b) => { let n = 0; const d = new Date(a + "T12:00:00"), e = new Date(b + "T12:00:00"); while (d <= e) { const w = d.getDay(); if (w && w !== 6) n++; d.setDate(d.getDate() + 1); } return n; };
export const CAPA_SEMAINE = CAPA_DEFAUT; // h atelier par semaine sans plan ; avec un plan : atelierCap(plan) (v282)

// v352 : les postes de l'atelier, de la commande à l'expédition (cadrans « Ligne d'atelier » et « Fiches suiveuses »)
const LINE_STATIONS = [
  { id: "cmd", label: "Commande", etats: ["NOT ORDERED", "NON_DESIGNEE"] },
  { id: "four", label: "Fournisseurs", etats: ["En fabrication", "STOCKAGE_EXT"] },
  { id: "meca", label: "Montage méca", etats: ["MONTAGE"] },
  { id: "elec", label: "Montage élec", etats: ["ELEC"] },
  { id: "tests", label: "Tests", etats: ["TESTS"] },
  { id: "pack", label: "Packaging", etats: ["PACKAGING"] },
  { id: "dep", label: "Expédiée", etats: ["SHIPPED"] },
];
const stationOf = etat => { const i = LINE_STATIONS.findIndex(st => st.etats.includes(etat)); return i < 0 ? 1 : i; };
const etatBar = etat => (ETAT_META[etat] || {}).bar || T.ink300;


// Phrase d'ouverture selon le poste (lien direct avec le travail de la personne) → [segments], un segment = texte ou { t, c } surligné
export function roleLead(role, d) {
  const s = (n, one, many) => n + " " + (n > 1 ? many : one);
  if (role === "cdp") {
    const lateN = d.mine.filter(r => r.drift > 0).length, maxD = Math.max(0, ...d.mine.map(r => r.drift || 0));
    const nx = d.mine.filter(r => dIso(r.depart) >= d.today).sort((a, b) => dIso(a.depart).localeCompare(dIso(b.depart)))[0];
    if (!d.mine.length) return [d.hello + ". Aucun PJ ne vous est encore associé."];
    return [d.hello + ". Sur tes ", { t: s(d.mine.length, "PJ", "PJ"), c: "production" }, ", " + (d.mine.length - lateN) + " avance" + (d.mine.length - lateN > 1 ? "nt" : "") + ", ",
      lateN ? { t: s(lateN, "glisse", "glissent") + (maxD ? " (jusqu'à " + maxD + " j)" : ""), c: "warn" } : { t: "aucun ne glisse", c: "ok" },
      nx ? " ; prochain départ " : ".", ...(nx ? [{ t: nx.pj + " le " + fmtD(nx.depart), c: "ok" }, "."] : [])];
  }
  if (role === "testeur") {
    if (!d.myTester) return [d.hello + ". Vous n'êtes pas encore dans la liste des testeurs."];
    return [d.hello + ". Aujourd'hui, ", { t: s(d.todayT.length, "machine au banc", "machines au banc"), c: "tests" }, " pour toi, ",
      d.toSign.length ? { t: s(d.toSign.length, "fiche à signer", "fiches à signer"), c: "warn" } : "aucune fiche à signer",
      d.nextT ? " ; prochaine arrivée au banc " + fmtDay(d.nextT) + "." : "."];
  }
  if (role === "resptest") // v238 : responsable des testeurs — tous les testeurs
    return [d.hello + ". Aujourd'hui, ", { t: s(d.todayT.length, "machine au banc", "machines au banc"), c: "tests" }, ", ",
      d.toSign.length ? { t: s(d.toSign.length, "fiche à signer", "fiches à signer"), c: "warn" } : "aucune fiche à signer",
      d.nextT ? " ; prochaine arrivée au banc " + fmtDay(d.nextT) + "." : "."];
  if (role === "atelier") {
    const w = d.charge[0] || { hours: 0, cap: CAPA_SEMAINE }, pct = w.cap ? Math.round(w.hours / w.cap * 100) : 0;
    return ["Cette semaine, ", { t: s(d.montage.length, "machine en montage", "machines en montage"), c: "production" }, ", charge à ",
      { t: pct + " %", c: pct > 100 ? "late" : pct > 90 ? "warn" : "ok" }, " (" + w.hours + " h sur " + w.cap + " h) ; " + (d.arrN + d.depN === 0 ? "ni arrivée ni départ." : (d.arrN ? s(d.arrN, "arrivée", "arrivées") : "aucune arrivée") + " et " + (d.depN ? s(d.depN, "départ", "départs") : "aucun départ") + ".")];
  }
  if (role === "turbines") {
    if (!d.pt) return [d.hello + ". La page Production turbines n'est pas encore accessible depuis ce compte."];
    return [d.hello + ". ", { t: s(d.pt.ready.length, "turbine prête", "turbines prêtes"), c: "ok" }, ", " + d.pt.noWheel.length + " testée" + (d.pt.noWheel.length > 1 ? "s" : "") + " sans roue",
      d.pt.next ? " ; prochaine prête le " + d.pt.next : "", d.pt.missing.length ? [" — ", { t: s(d.pt.missing.length, "arbre manquant", "arbres manquants"), c: "late" }, " (" + d.pt.missing.map(t => t.num).join(", ") + ")."] : "."].flat();
  }
  if (role === "daf") { // v370 : factures émises en attente de paiement (Cash in)
    const cd = getCashinDoc(); if (!cd) return [d.hello + ". Le Cash in n'est pas encore chargé sur ce poste."];
    const L = toCollect(cd.rows, cashToday()), late = L.filter(x => x.group === "late").length, week = L.filter(x => x.group === "week").length;
    if (!L.length) return [d.hello + ". ", { t: "Aucune facture", c: "ok" }, " en attente de paiement."];
    return [d.hello + ". ", { t: s(L.length, "facture émise", "factures émises"), c: "production" }, " en attente de paiement" + (late || week ? ", dont " : "."), ...(late ? [{ t: late + " en retard", c: "late" }] : []), ...(late && week ? [" et "] : []), ...(week ? [{ t: week + " prévue" + (week > 1 ? "s" : "") + " cette semaine", c: "warn" }] : []), ...(late || week ? ["."] : [])];
  }
  // v516 (« la phrase de l'accueil peut revenir pour tout le monde ») : direction, propriétaire et autres postes
  return [d.hello + ". ", { t: s(d.inProd, "machine", "machines"), c: "production" }, " " + (d.inProd > 1 ? "sont" : "est") + " en production, ", { t: d.next30 + " " + (d.next30 > 1 ? "partent" : "part"), c: "ok" }, " d'ici un mois" + (d.lateN ? " et " : "."), ...(d.lateN ? [{ t: d.lateN + " " + (d.lateN > 1 ? "sont" : "est") + " en retard sur l'initial", c: "warn" }, "."] : [])];
}

// v350 (audit de performance) : défini hors du composant (sinon recréé et remonté à chaque rendu)
const Stat = ({ label, value, tone, onClick }) => <button type="button" onClick={onClick} disabled={!onClick} style={{ ...tileBtn({ soft: true }), display: "block", borderRadius: 8, padding: "8px 10px", cursor: onClick ? "pointer" : "default" }}><div style={{ fontFamily: T.fontDisplay, fontSize: "clamp(18px,1.5vw,24px)", fontWeight: 600, lineHeight: 1.1, color: tone || T.ink900, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{value}</div><div style={{ fontSize: FZ.xs, color: T.ink500, fontFamily: T.fontLabel }}>{label}</div></button>;
// v350 (audit de performance) : défini hors du composant (sinon recréé et remonté à chaque rendu)
// v391 (demandé : « rajouter en widget la courbe annuelle du Cash in ») : la courbe de la fiche du lundi (cashWeekly.curveGeom), aux couleurs
// du thème ; trait plein = initial (gris) et encaissé (vert), tirets = prévu, pointillés gris = si les retards sont payés ; mois écrits dessous.
const MS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
// v539 (maquette v535-widgets.html, « Toutes, reco incluse » ; « le widget transport manque de design et de beauté sur les véhicules et les
// animations, va plus loin ») : une piste par demande, teintée par mode (route, mer, air), trajet en pointillé, part parcourue en couleur,
// le véhicule dessiné à sa place (camion qui roule, cargo qui tangue, avion qui plane), départ et arrivée aux deux bouts, les 5 étapes dessous.
const MODE_TONE = { truck: () => [T.amber100, T.amber600], boat: () => [T.info100, T.info600], plane: () => [T.violet100, T.violet600] };
function Vehicle({ mode, color }) {
  if (mode === "boat") return <svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true"><path d="M3 21h38l-6 9H9z" fill={color} /><rect x="9" y="12" width="7" height="9" rx="1" fill={color} opacity=".55" /><rect x="17" y="14" width="7" height="7" rx="1" fill={color} opacity=".8" /><rect x="25" y="12" width="7" height="9" rx="1" fill={color} opacity=".55" /><rect x="31" y="6" width="4" height="7" rx="1" fill={color} /><path d="M2 31c3 0 3-2 6-2s3 2 6 2 3-2 6-2 3 2 6 2 3-2 6-2 3 2 6 2" stroke={color} strokeWidth="1.4" fill="none" opacity=".45" /></svg>;
  if (mode === "plane") return <svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true"><path d="M4 19l31-7c4-1 5 2 1 4L8 23z" fill={color} /><path d="M17 15l7-11h5l-4 10zM19 21l5 10h5l-6-11z" fill={color} opacity=".7" /><path d="M5 19l-2-7h4l4 6z" fill={color} opacity=".7" /></svg>;
  return <svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true"><rect x="2" y="9" width="24" height="15" rx="3" fill={color} /><path d="M26 13h8l6 6v5H26z" fill={color} opacity=".8" /><rect x="29" y="15" width="5" height="4" rx="1" fill={T.onFill} opacity=".85" /><circle cx="10" cy="26" r="4" fill={T.ink900} /><circle cx="33" cy="26" r="4" fill={T.ink900} /><circle cx="10" cy="26" r="1.6" fill={T.onFill} /><circle cx="33" cy="26" r="1.6" fill={T.onFill} /></svg>;
}
function TrackSteps({ x }) {
  const t = trackOf(x), v = vehicleOf(x), [bg, ink] = (MODE_TONE[v.mode] || MODE_TONE.truck)(), col = t.bad ? T.red600 : ink;
  return <span role="img" aria-label={"Avancement : " + TRACK[t.k] + (t.bad ? ", infos demandées au demandeur" : "") + " · " + MODE_LABEL[v.mode] + (x.modeEst ? " (estimé)" : "")} style={{ display: "block", minWidth: 0 }}>
    <span style={{ position: "relative", display: "block", height: 52, borderRadius: 12, background: bg, overflow: "hidden" }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 30, right: 30, top: 32, borderTop: "2px dashed " + T.ink300, opacity: .7 }} />
      <span aria-hidden="true" style={{ position: "absolute", left: 30, width: "calc((100% - 60px) * " + (v.pos / 100) + ")", top: 31, height: 4, borderRadius: 2, background: col, transformOrigin: "left", animation: "enogiaRail var(--e-dur-slow, 300ms) ease-out both" }} />
      <span aria-hidden="true" style={{ position: "absolute", left: 10, top: 23, width: 20, height: 20, borderRadius: 99, background: T.card, boxShadow: "0 0 0 2px " + col, display: "grid", placeItems: "center" }}><i style={{ width: 6, height: 6, borderRadius: 99, background: col }} /></span>
      <span aria-hidden="true" style={{ position: "absolute", right: 10, top: 23, width: 20, height: 20, borderRadius: 99, background: t.k === 4 ? col : T.card, boxShadow: "0 0 0 2px " + (t.k === 4 ? col : T.ink300) }} />
      {/* v702 (audit A2) : le véhicule avance par transform (la piste fait la largeur du rail, translateX en % de cette largeur), plus par left */}
      <span className="enogia-veh2-track" style={{ position: "absolute", left: 30, top: 6, width: "calc(100% - 60px)", transform: "translateX(" + v.pos + "%)", pointerEvents: "none" }}><span className={"enogia-veh2 enogia-veh2-" + v.mode + (v.moving ? " is-moving" : "")} title={MODE_LABEL[v.mode] + (x.modeEst ? " (estimé d'après la demande)" : "")} style={{ position: "absolute", left: 0, top: 0, marginLeft: -22, color: col, pointerEvents: "auto" }}><Vehicle mode={v.mode} color={col} /></span></span>
    </span>
    <span aria-hidden="true" style={{ display: "flex", marginTop: 5 }}>{TRACK.map((l, i) => <small key={l} style={{ flex: 1, textAlign: i === 0 ? "left" : i === TRACK.length - 1 ? "right" : "center", fontSize: 12, lineHeight: 1.2, color: i === t.k ? (t.bad ? T.red600 : T.ink900) : i < t.k ? T.ink700 : T.ink500, fontWeight: i === t.k ? 600 : 400, whiteSpace: "nowrap" }}>{i < t.k ? "✓ " : ""}{l}</small>)}</span>
  </span>;
}
// v726 (Encre, point G) : étiquette = point (losange si mauvais) + mot, sans pilule
const Tag = ({ ink, bad, title, children }) => <span title={title} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: bad ? 600 : 500, color: bad ? ink : T.ink700, whiteSpace: "nowrap" }}>{bad && isLateWord(children) ? <LateMark c={ink} /> : <i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 99, background: ink, flexShrink: 0 }} />}{children}</span>;
const TFMT = s => { if (!s) return "—"; const d = new Date(String(s).slice(0, 10) + "T12:00:00"); return isNaN(d) ? "—" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }).replace(".", ""); };
function TransportTrack({ x, first, wide, when, gap, onOpenPj }) {
  const [open, setOpen] = React.useState(false), t = trackOf(x), meta = metaOf(x), v = vehicleOf(x);
  const who = <span style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
    <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>{x.pj ? <PjPlate pj={x.pj} /> : x.ref ? <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink900 }}>{x.ref}</span> : null}
      {x.urgent && <span style={{ fontSize: 12, fontWeight: 600, color: T.red600 }}>urgent</span>}
      {t.bad && <Tag ink={T.red600} bad>Infos demandées</Tag>}
      {x.horsUE && <Tag ink={T.info600}>hors UE</Tag>}
      {x.dangereux && <Tag ink={T.amber600} title="Matière dangereuse">{(x.un || []).join(", ") || "matière dangereuse"}</Tag>}</span>
    <span style={{ fontSize: FZ.sm, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.from || x.to ? <><b style={{ fontWeight: 500, color: T.ink900 }}>{x.from || "?"}</b> → {x.to || "?"}</> : x.name || "Demande sans titre"}</span>
    {meta.length > 0 && <span style={{ display: "flex", gap: "2px 10px", flexWrap: "wrap", fontSize: 12, color: T.ink500 }}>{meta.map(m => <span key={m}>{m}</span>)}</span>}</span>;
  const date = <span style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink500, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", textAlign: "right" }}>{when}
    {gap && <span style={{ display: "block", color: gap.tone === "late" ? T.amber600 : T.emerald600 }}>{gap.t}</span>}</span>;
  const cells = [["Mode", MODE_LABEL[v.mode] + (x.modeEst ? " (estimé)" : "")], ["Transporteur", x.transporteur || "à choisir"], ["Colis", [x.colis, x.cond].filter(Boolean).join(" · ") || "—"], ["Poids total", weightTxt(x.poids) || "—"], ["Incoterm", x.incoterm || "—"], ["Demandeur", x.demandeur || "—"]];
  const th = { ...tableTh(), padding: "4px 8px" }, /* v457 (briques, lot 3) : en-tête commun */ td = { padding: "6px 8px", borderBottom: "1px solid " + T.line, fontSize: 13, fontVariantNumeric: "tabular-nums" };
  return <div style={{ marginTop: first ? 0 : 6, borderRadius: 14, background: open ? T.surfaceAlt : "transparent", boxShadow: open ? "none" : "inset 0 0 0 1px " + T.line }}> {/* v491 : une tuile par demande */}
    <button type="button" className="enogia-homeline" aria-expanded={open} onClick={() => setOpen(o => !o)} title={(x.name || "") + " · détail"}
      style={{ all: "unset", position: "relative", boxSizing: "border-box", width: "100%", cursor: "pointer", display: "grid", gridTemplateColumns: wide ? "minmax(0, 1fr) 380px 170px" : "minmax(0, 1fr) auto", gap: wide ? 14 : "6px 10px", alignItems: "center", padding: "10px 12px", borderRadius: 14, color: T.ink900, fontFamily: T.font }}>
      {who}{wide ? <><TrackSteps x={x} />{date}</> : <>{date}<span style={{ gridColumn: "1 / -1" }}><TrackSteps x={x} /></span></>}
    </button>
    {open && <div className="enogia-cl-in" style={{ padding: "2px 12px 14px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>{cells.map(([k, val]) => <div key={k} style={{ borderTop: "1px solid " + T.line, paddingTop: 6 }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{k}</span><b style={{ fontWeight: 500, fontSize: 13 }}>{val}</b></div>)}</div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}><thead><tr><th style={th}><span className="enogia-sr">Étape</span></th><th style={th}>Souhaité</th><th style={th}>Prévu</th><th style={th}>Réel</th></tr></thead>
        <tbody><tr><td style={td}>Enlèvement</td><td style={td}>{TFMT(x.enlSouhaitee)}</td><td style={td}>{TFMT(x.enlPrevue)}</td><td style={td}>{TFMT(x.enlReelle)}</td></tr>
          <tr><td style={td}>Livraison</td><td style={td}>{TFMT(x.livSouhaitee)}</td><td style={td}>{TFMT(x.livPrevue)}</td><td style={td}>{TFMT(x.livReelle)}</td></tr></tbody></table>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <a href={x.url} target="_blank" rel="noopener noreferrer" style={{ ...btn("sec", "sm"), textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>Ouvrir dans ClickUp <span aria-hidden="true">↗</span></a>
        {x.pj && onOpenPj && <button type="button" style={btn("ghost", "sm")} onClick={() => onOpenPj(x.pj)}>Fiche du {x.pj}</button>}</div>
    </div>}
  </div>;
}
const TransportCounts = ({ items }) => <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "2px 10px", alignItems: "baseline", marginTop: 4 }}>
  {items.map(([v, l, c]) => <React.Fragment key={l}><b style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: c, fontVariantNumeric: "tabular-nums" }}>{v}</b><span style={{ fontSize: 13, color: T.ink500 }}>{l}</span></React.Fragment>)}</div>;
// v726 (Encre, point G) : une ligne de chiffres, comme les compteurs de la Liste
const TransportSummary = ({ s }) => <div style={{ display: "flex", gap: "2px 16px", flexWrap: "wrap", alignItems: "baseline", margin: "2px 0 6px" }}>
  {[[s.route, "en route", null, "truck"], [s.prog, "programmé" + (s.prog > 1 ? "s" : ""), null, "calendar"], [s.consult, "en consultation", null, "clock"], [s.infos, "infos demandées", "bad", "warning"], [s.horsUE, "hors UE", null, "flag"]].filter(([n, , k]) => k !== "bad" || n > 0).map(([n, l, k, ic]) =>
    <span key={l} style={{ display: "inline-flex", alignItems: "baseline", gap: 6, minHeight: 28, color: k === "bad" ? T.red600 : T.ink500, fontSize: 13, fontWeight: k === "bad" ? 600 : 500 }}>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 400, color: k === "bad" ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b>{l}</span>)}</div>;
// v418 (maquette v419-accueil-vivant.html, pistes A + C) : visages, jauge, fil en direct
const Face = ({ name, size = 26 }) => <span title={name} style={{ display: "inline-flex", flexShrink: 0 }}><Avatar name={name || "?"} tint={T.surfaceAlt} size={size} /></span>;
// anneau d'avancement (p de 0 à 1) avec un texte au centre
const Ring = ({ p, color, label, size = 84 }) => <span aria-hidden="true" style={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
  background: "conic-gradient(" + color + " " + Math.round(Math.max(0, Math.min(1, p)) * 360) + "deg, " + T.line + " 0)" }}>
  <span style={{ width: size - 16, height: size - 16, borderRadius: "50%", background: T.card, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em", color: T.ink900 }}>{label}</span></span>;
const FEED_IC = { test: "check", assign: "manager", comment: "comments", publish: "gantt", transport: "truck" };
const isoWeek = d => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + 3 - (x.getDay() + 6) % 7); const w1 = new Date(x.getFullYear(), 0, 4, 12); return 1 + Math.round(((x - w1) / 86400000 - 3 + (w1.getDay() + 6) % 7) / 7); };
const feedTone = tone => ({ ok: [T.emerald100, T.emerald600], bad: [T.red100, T.red600], warn: [T.amber100, T.amber600], info: [T.info100, T.info600] }[tone] || [T.surfaceAlt, T.ink700]);
// fil en direct : un événement arrivé pendant qu'on regarde s'éclaire une fois (300 ms)
// v489-v490 : étiquette en tête de ligne (écart, compte à rebours) et ligne d'accueil qui la porte
const LeadRow = ({ lead, pj, main, right, rightTone, onClick, label }) => <button type="button" onClick={onClick} aria-label={label} className="enogia-homeline"
  style={{ all: "unset", position: "relative", boxSizing: "border-box", width: "100%", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: 4, borderRadius: 10, fontFamily: T.font }}>
  {lead}{pj && <PjPlate pj={pj} />}<span style={{ fontSize: 13, color: T.ink700, minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{main}</span>
  {right}</button>;
// v492 : étiquette de date (quantième + mois) et mini-frise de l'étape (une case par poste de la ligne d'atelier)
const StageMini = ({ etat }) => { const k = stationOf(etat), c = etatBar(etat); return <span aria-hidden="true" style={{ display: "flex", gap: 2, width: 64, flexShrink: 0 }}>{LINE_STATIONS.map((st, i) => <i key={st.id} style={{ flex: 1, height: 6, borderRadius: 2, background: i <= k ? c : T.line }} />)}</span>; };
function LiveFeed({ events, onOpenPj, max, today }) {
  const seen = React.useRef(null); if (seen.current == null) seen.current = new Set(events.map(e => e.id));
  const fresh = id => !seen.current.has(id);
  React.useEffect(() => { const t = setTimeout(() => { events.forEach(e => seen.current.add(e.id)); }, 400); return () => clearTimeout(t); }, [events]);
  // v489 : un fil — jours en intertitres, pastille ronde neutre, heure seule à droite
  const yest = (() => { const d = new Date((today || "2000-01-01") + "T12:00:00"); d.setDate(d.getDate() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
  const dayLab = d => d === today ? "Aujourd'hui" : d === yest ? "Hier" : new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");
  const hm = at => { const d = new Date(at); return String(at).length > 10 && !isNaN(d) ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""; };
  let last = null;
  return <div style={{ display: "flex", flexDirection: "column" }}>{events.slice(0, max).map(e => { const [, ink] = feedTone(e.tone), flag = e.tone === "bad" || e.tone === "warn" || e.tone === "late";
    const go = () => { if (e.url) window.open(e.url, "_blank", "noopener"); else if (e.pj && onOpenPj) onOpenPj(e.pj); };
    const day = String(e.at).slice(0, 10), head = today && day !== last; last = day;
    return <React.Fragment key={e.id}>
      {head && <div style={{ fontSize: 12, fontWeight: 500, color: T.ink500, padding: "8px 6px 2px", textTransform: "capitalize" }}>{dayLab(day)}</div>}
      <button type="button" onClick={go} className={"enogia-homeline" + (fresh(e.id) ? " enogia-feed-new" : "")} title={e.url ? "Ouvrir dans ClickUp" : e.pj ? "Ouvrir la fiche du " + e.pj : undefined}
        style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: e.url || e.pj ? "pointer" : "default", display: "grid", gridTemplateColumns: "28px minmax(0, 1fr) auto", gap: 10, alignItems: "start", padding: "6px", borderRadius: 8, fontFamily: T.font }}>
        <span aria-hidden="true" style={{ position: "relative", width: 28, height: 28, color: flag ? ink : T.ink500, display: "grid", placeItems: "center" }}>{/* v726 (Encre, point C) : icône sans rond */}<NavIcon name={FEED_IC[e.kind] || "bell"} size={15} /></span>
        <span style={{ fontSize: 13, lineHeight: 1.45, color: T.ink700, minWidth: 0, paddingTop: 3 }}>{e.pj && <span style={{ marginRight: 6 }}><PjPlate pj={e.pj} /></span>}{e.text}{e.by ? <span style={{ color: T.ink500 }}> · {e.by}</span> : null}</span>
        <time style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums", paddingTop: 5, whiteSpace: "nowrap" }}>{today ? hm(e.at) : whenTxt(e.at)}</time>
      </button></React.Fragment>; })}</div>;
}
function CashCurve({ r, h = 170 }) {
  const g = curveGeom(r, 560, h), P = l => l.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" "), ns = { vectorEffect: "non-scaling-stroke", fill: "none", strokeLinejoin: "round" };
  const up = g.today.yReal <= g.today.yIni;
  return <div>
    <svg viewBox={"0 0 560 " + h} preserveAspectRatio="none" role="img" aria-label={"Encaissements cumulés de l'année face à l'initial : " + fmtEur(r.ytd.paid) + " encaissés, initial à date " + fmtEur(r.ytd.initToDate)} style={{ display: "block", width: "100%", height: h }}>
      {g.grid.map((t, i) => <line key={i} x1={g.x0} x2={g.x1} y1={t.y} y2={t.y} stroke={T.line} strokeWidth="1" style={{ vectorEffect: "non-scaling-stroke" }} />)}
      <line x1={g.x0} x2={g.x1} y1={g.y1} y2={g.y1} stroke={T.ink300} strokeWidth="1" style={{ vectorEffect: "non-scaling-stroke" }} />
      <line x1={g.today.x} x2={g.today.x} y1={g.y0} y2={g.y1} stroke={T.ink500} strokeWidth="1" style={{ vectorEffect: "non-scaling-stroke" }} />
      <path d={P(g.ini)} stroke={T.ink300} strokeWidth="2.5" style={ns} />
      <path d={P(g.late)} stroke={T.ink500} strokeWidth="1.5" strokeDasharray="3 4" style={ns} />
      <path d={P(g.fc)} stroke={T.emerald600} strokeWidth="2.5" strokeDasharray="6 5" style={ns} />
      <path d={P(g.real)} stroke={T.emerald600} strokeWidth="2.5" style={ns} />
      {Math.abs(g.today.yIni - g.today.yReal) > 2 && <line x1={g.today.x} x2={g.today.x} y1={g.today.yIni} y2={g.today.yReal} stroke={up ? T.emerald600 : T.red600} strokeWidth="4" style={{ vectorEffect: "non-scaling-stroke" }} />}
    </svg>
    <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", fontSize: 12, color: T.ink500, textAlign: "center", margin: "2px 0 0" }}>{MS.map((m, i) => <span key={i} style={i === r.curve.cur ? { color: T.ink900, fontWeight: 600 } : null}>{m}</span>)}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: 12, color: T.ink500, marginTop: 6 }}>
      <span><i aria-hidden="true" style={{ display: "inline-block", width: 16, borderTop: "2.5px solid " + T.ink300, verticalAlign: "middle", marginRight: 5 }} />initial</span>
      <span><i aria-hidden="true" style={{ display: "inline-block", width: 16, borderTop: "2.5px solid " + T.emerald600, verticalAlign: "middle", marginRight: 5 }} />encaissé</span>
      <span><i aria-hidden="true" style={{ display: "inline-block", width: 16, borderTop: "2.5px dashed " + T.emerald600, verticalAlign: "middle", marginRight: 5 }} />prévu</span>
      <span><i aria-hidden="true" style={{ display: "inline-block", width: 16, borderTop: "1.5px dotted " + T.ink500, verticalAlign: "middle", marginRight: 5 }} />si les retards sont payés</span>
    </div>
  </div>;
}
const gapTone = v => (Math.abs(v) < 1000 ? T.ink500 : v < 0 ? T.red600 : T.emerald600);
export function RoleHome({ allowed, demandes, savDoc, savDem, achatsDoc, achatsApi, myName, comments, changeLog, transports, produit, scope, role, profile, ui, kpiEl, depEl, parcoursEl, rows, open, late, mentions, myPjs, testsDoc, myTester, turbineDoc, prodDoc, plan, closurePeriods, productionExclusions, owner, cash, onOpenPj, onGo, onOpenCash, layout, onLayout, hello, renderLead }) {
  const [allW, setAllW] = React.useState(false);
  const { Row, Head, cardS, Pill, presenceOf, nomOf, empty, grey, link, S, H, A } = ui;
  const today = iso(new Date());
  const adv = React.useContext(AdvanceCtx); // v426
  const on = id => blockOn(profile, id);
  useCashin(); // se met à jour quand le Cash in change
  useRai(); // v398 : et quand un RAI change
  const catalog = useMemo(() => catalogOf(testsDoc || {}), [testsDoc]);
  const prog = r => progressOf(planOf(testsDoc || {}, r.pj), catalog, activeSections(presenceKind(r.clientPresence || null)));
  const tStart = r => dIso(r.tests), tEnd = r => dIso(r.testsFin) || dIso(r.tests);
  const inTest = (r, day) => !!r.tests && tStart(r) <= day && tEnd(r) >= day;
  const more = (label, go) => <button type="button" onClick={go} className="enogia-homelink" style={{ ...link, marginTop: 2, alignSelf: "flex-start" }}>{label}</button>; // v726 : lien souligné, sans flèche
  const progPill = q => <span style={{ fontVariantNumeric: "tabular-nums" }}>{q.done} / {q.total}{q.ko ? " · " + q.ko + " échec" + (q.ko > 1 ? "s" : "") : ""}</span>;
  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: 6, marginTop: 6 };
  // v284 (audit apple-design, lot 3) : une ligne de chiffres sans boîtes (le cadran Tests empilait 5 mini-boîtes)
  const bar = (pct, color) => <div style={{ height: 6, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden" }}><div className="enogia-bar-fill" style={{ width: Math.max(0, Math.min(100, pct)) + "%", height: 6, background: color }} /></div>;

  /* ── données communes ── */
  const w0 = monday(today), weekEnd = addD(w0, 6);
  const mine = useMemo(() => open.filter(r => myPjs.includes(r.pj)).sort((a, b) => dIso(a.depart || "9").localeCompare(dIso(b.depart || "9"))), [open, myPjs]);
  // v238 : le responsable des testeurs voit les machines de tous les testeurs (cadrans « Au banc aujourd'hui », « La semaine », « Fiches à signer »…)
  const allT = role === "resptest" && !!testsDoc, tView = allT || !!myTester;
  const mineT = useMemo(() => (!testsDoc ? [] : allT ? open.filter(r => r.tests) : !myTester ? [] : open.filter(r => r.tests && planOf(testsDoc, r.pj).assign.some(a => a.tid === myTester.id))), [open, myTester, testsDoc, allT]);
  const effOf = r => { if (allT) return { from: tStart(r), to: tEnd(r) }; const a = planOf(testsDoc, r.pj).assign.find(x => x.tid === myTester.id); return effRange(a, r); };
  const todayT = tView ? mineT.filter(r => { const e = effOf(r); return e.from <= today && e.to >= today; }) : [];
  const unsigned = (r, p) => allT ? (p.assign.length > 0 && p.assign.some(a => !(p.signs || {})["t:" + a.tid])) : !(p.signs || {})["t:" + myTester.id];
  const toSign = tView ? mineT.filter(r => { const q = prog(r), p = planOf(testsDoc, r.pj); return unsigned(r, p) && (tEnd(r) < today || (q.total > 0 && q.done === q.total)); }) : [];
  const nextArr = (tView ? mineT : open).filter(r => r.tests && tStart(r) > today).sort((a, b) => tStart(a).localeCompare(tStart(b)));
  const testers = testsDoc ? testersOf(testsDoc) : [];
  const nowTest = open.filter(r => inTest(r, today));
  const montage = open.filter(r => ["MONTAGE", "ELEC", "PACKAGING"].includes(r.etat));
  const arrDep = open.flatMap(r => [["arrivee", "Arrivée", S.arrivee], ["depart", "Départ", S.depart]].map(([k, l, tone]) => ({ r, l, tone, d: dIso(r[k]) })).filter(x => x.d && x.d >= today && x.d <= weekEnd)).sort((a, b) => a.d.localeCompare(b.d));
  // Charge atelier sur 4 semaines : planificateur s'il est lu, sinon heures atelier du planning réparties sur les jours ouvrés
  const charge8 = useMemo(() => {
    let pw = null;
    if (plan && plan.v === 2) { try { pw = planWeeks(plan, closurePeriods, productionExclusions, 8, new Date(w0 + "T00:00:00")); } catch (e) { pw = null; } }
    if (pw) return pw.map(w => ({ a: iso(w.a), hours: w.hours, cap: Math.round(w.cap || CAPA_SEMAINE) }));
    return [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = addD(w0, 7 * i), b = addD(a, 4); let h = 0;
      rows.forEach(r => { const s = dIso(r.arrivee), e = dIso(r.finProd) || dIso(r.depart), H = Number(r.heuresAtelier) || 0; if (!s || !e || !H || e < a || s > b) return; const tot = workDays(s, e) || 1, ov = workDays(s > a ? s : a, e < b ? e : b); h += H * ov / tot; });
      return { a, hours: Math.round(h), cap: CAPA_SEMAINE }; });
  }, [plan, closurePeriods, productionExclusions, rows, w0]);
  const charge = useMemo(() => charge8.slice(0, 4), [charge8]);
  // Production turbines
  const prodM = useProdModel(!!prodDoc);
  const pt = useMemo(() => {
    if (!prodDoc || !prodM) return null;
    const { makeModel, EMPTY_PROD } = prodM;
    const S2 = { ...EMPTY_PROD, ...prodDoc, params: { d: {}, l: {}, ...(prodDoc.params || {}) } };
    ["turbines", "arbres", "pieces", "roues", "injecteurs"].forEach(c => { S2[c] = Object.fromEntries(Object.entries(prodDoc[c] || {}).map(([k, v]) => [k, { ...v, id: k }])); });
    const M = makeModel(S2); const T0 = new Date(); T0.setHours(0, 0, 0, 0);
    const offDate = x => { const d = new Date(T0); let n = Math.max(0, Math.ceil(x - 1e-9) - 1); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) n--; } return d; };
    const upcoming = M.live.filter(t => t.step !== "ok").map(t => ({ t, s: M.sch[t.id] || {} })).sort((p, q) => (p.s.end ?? 1e9) - (q.s.end ?? 1e9));
    const nx = upcoming.find(u => u.s.end != null && !u.s.noRoue);
    return { S: S2, M, upcoming, offDate, ready: M.live.filter(t => t.step === "ok"), noWheel: M.live.filter(t => t.step === "s1"), missing: upcoming.filter(u => u.s.missing).map(u => u.t),
      next: nx ? offDate(nx.s.end).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "numeric" }) : null };
  }, [prodDoc, prodM]);

  // phrase d'ouverture (remontée à l'accueil)
  const next30 = open.filter(r => { const d = dIso(r.depart); return d && d >= today && d <= addD(today, 30); }).length;
  const inProd = open.filter(r => ["MONTAGE", "ELEC", "TESTS", "PACKAGING"].includes(r.etat)).length;
  const leadSegs = roleLead(role, { hello: hello || "Bonjour", today, mine, myTester, todayT, toSign, nextT: nextArr[0] && tStart(nextArr[0]), charge, montage, lateN: (late || []).length, arrN: arrDep.filter(x => x.l === "Arrivée").length, depN: arrDep.filter(x => x.l === "Départ").length, pt, inProd, next30 });

  /* ── catalogue des cadrans ── */
  let secN = 0; // v539 : les widgets arrivent en cascade (70 ms d'écart, 6 au plus)
  const sec = (id, label, color, body) => <section key={id} aria-label={label} className="enogia-wcard" style={{ ...cardS(color), animationDelay: Math.min(secN++, 6) * 70 + "ms" }}>{body}</section>;
  const W = {};
  W.kpis = { label: "Chiffres clés", span: 12, render: () => kpiEl };
  // v541 : écrits et cochés par le chef d'atelier (ou le propriétaire), lus par tous ceux qui ajoutent le cadran ; passent sur l'écran atelier
  // v542 : mes actions CoTech (à ajouter aux dispositions par rôle depuis « Ajouter un cadran… »)
  W.cotech = { label: "Mes actions CoTech", span: 6, sizes: ["m", "s", "xl"], render: z => sec("cotech", "Mes actions CoTech", H.note, <><Head title="Mes actions CoTech" sub="statut, date et commentaire à tenir à jour" />
    <CotechMine me={profile && profile.email} z={z} onOpen={() => onGo && onGo("cotech")} /></>) };
  W.objectifs = { label: "Objectifs de la semaine", span: 6, sizes: ["m", "s", "xl"], render: z => sec("objectifs", "Objectifs de la semaine", S.production.ring, <><Head title="Objectifs de la semaine" sub="l'atelier, affichés sur l'écran atelier" />
    <AtelierGoalsBody z={z} canEdit={!!owner || role === "atelier"} /></>) };
  W.departs = { label: "Prochains départs", span: 6, render: () => depEl };
  W.parcours = { label: "Où en sont les machines", span: 6, render: () => parcoursEl };
  W.mentions = { label: "Mentions", span: 4, render: () => sec("mentions", "Mentions", H.note, <>
    <Head title="Mentions" sub="les @mentions qui vous attendent" count={mentions.length} />
    {mentions.length === 0 ? empty("check", "Personne ne vous attend", "Les messages où l'on vous cite apparaîtront ici.") :
      mentions.slice(0, 5).map(({ pj, idx, c }, i) => <Row key={pj + idx} first={i === 0} pj={pj} pill={<Pill tone={A.note}>Mention</Pill>} main={(c.author || "Quelqu'un") + " : « " + String(c.text || "").replace(/\s+/g, " ") + " »"} right={fmtD(c.date)} />)}
    {more("Ouvrir les commentaires", () => onGo && onGo("comments"))}</>) };
  // v441 : « Mes demandes » — ce qu'on attend de moi (commentaires avec échéance, actions de RAI), par échéance ; masqué quand il n'y en a pas
  W.demandes = { label: "Mes demandes", span: 6, sizes: ["m", "s", "xl"], only: () => !!(demandes && demandes.length), render: z => { const t = new Date().toLocaleDateString("sv-SE"), n = z === "s" ? 2 : z === "xl" ? 6 : 3;
    const L = demandes.slice().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")), nLate = L.filter(x => x.due && x.due < t).length;
    return sec("demandes", "Mes demandes", H.note, <><Head title="Mes demandes" sub={nLate ? nLate + " en retard" : "ce qu'on attend de vous"} count={L.length} />
      {L.slice(0, n).map((x, i) => <Row key={x.key} first={i === 0} pj={x.pj} pill={x.due && x.due < t ? <Pill tone="bad">En retard</Pill> : x.src === "rai" ? <Pill>RAI</Pill> : undefined} main={x.text} right={x.due ? fmtD(x.due) : ""} />)}
      {more(L.length > n ? "Voir les " + L.length + " demandes" : "Ouvrir les demandes", () => onGo && onGo("demandes"))}</>); } };
  // v480 (« un bloc principal » en tête de l'accueil, skill Unslop : un seul élément fort par écran, le reste discret) : à gauche ce qu'on
  // attend de moi (les demandes, les plus en retard d'abord) ; à droite la prochaine échéance — la seule surface sombre de la page — avec
  // le compte de jours, la date et le chemin de la machine (Arrivée → Départ) rempli jusqu'à son étape.
  W.focus = { label: "À faire et prochaine échéance", span: 12, render: () => { const t = new Date().toLocaleDateString("sv-SE");
    const L = (demandes || []).slice().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")), nLate = L.filter(x => x.due && x.due < t).length;
    const r = upcoming("depart", 365)[0], days = r ? Math.round((new Date(dIso(r.depart) + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000) : 0;
    const STG = [["Arrivée", "arrivee"], ["Production", null], ["Tests", "tests"], ["Packing", "finProd"], ["Départ", "depart"]];
    const cur = !r ? 0 : today < (dIso(r.arrivee) || "") ? 0 : today < (dIso(r.tests) || "9999") ? 1 : today < (dIso(r.finProd) || "9999") ? 2 : today < (dIso(r.depart) || "9999") ? 3 : 4;
    const on = T.card, dim = "color-mix(in srgb, " + T.card + " 62%, " + T.ink900 + ")", rule = "color-mix(in srgb, " + T.card + " 18%, " + T.ink900 + ")";
    return <section key="focus" data-flat="1" aria-label="À faire et prochaine échéance" style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "stretch" }}>
      <div className="e-lift" style={{ ...cardS(H.note), flex: "3 1 420px", minWidth: 0 }}>
        <Head title={L.length ? L.length + (L.length > 1 ? " choses vous attendent" : " chose vous attend") : "Rien ne vous attend"} sub={nLate ? nLate + " en retard" : L.length ? "les plus urgentes d'abord" : undefined} />
        {L.length === 0 ? empty("check", "Vous êtes à jour", "Les demandes, les fiches à signer et les actions de RAI qui vous concernent apparaîtront ici.")
          : L.slice(0, 4).map((x, i) => <Row key={x.key} first={i === 0} pj={x.pj} pill={x.due && x.due < t ? <Pill tone="bad">En retard</Pill> : x.src === "rai" ? <Pill>RAI</Pill> : undefined} main={x.text} right={x.due ? fmtD(x.due) : ""} />)}
        {L.length > 0 && more(L.length > 4 ? "Voir les " + L.length + " demandes" : "Ouvrir les demandes", () => onGo && onGo("demandes"))}
      </div>
      <div className="e-lift" style={{ flex: "2 1 320px", minWidth: 0, borderRadius: 20, padding: "20px 22px", background: "radial-gradient(300px 180px at 100% 0, color-mix(in srgb, " + T.amber500 + " 30%, transparent), transparent 70%), radial-gradient(260px 200px at 0 100%, color-mix(in srgb, " + T.accent + " 26%, transparent), transparent 70%), " + T.ink900, color: on, display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ fontSize: FZ.xs, fontWeight: 500, color: dim }}>Prochain départ</span>
        {!r ? <span style={{ fontSize: FZ.sm, color: dim }}>Aucun départ prévu dans l'année</span> : <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir la fiche de " + r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}><PjPlate pj={r.pj} /></button>
            <span style={{ fontSize: FZ.md, fontWeight: 600, minWidth: 0 }}>{nomOf(r) || r.gamme || ""}</span></div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
            <span style={{ fontFamily: T.fontDisplay, fontSize: days <= 0 ? 40 : 64, lineHeight: 1, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{days <= 0 ? "Aujourd'hui" : <AnimatedNumber value={days} count />}</span>
            {days > 0 && <span style={{ fontSize: FZ.sm, color: dim }}>{days > 1 ? "jours" : "jour"} · le {fmtD(r.depart)}{r.gamme ? " · " + r.gamme : ""}</span>}</div>
          <div aria-hidden="true" style={{ overflow: "hidden", marginTop: "auto", paddingTop: 10, paddingLeft: 12, marginLeft: -12 }}>{/* v509 : la bande du camion glisse vers la droite, sans dépasser de la page */}<div className="e-truck" style={{ "--tx": ((cur + .5) / 5 * 100) + "%", height: 24 }}><span style={{ display: "inline-block", marginLeft: -12, color: T.amber500 }}><NavIcon name="truck" size={24} /></span></div></div>
          <div role="img" aria-label={"Étape en cours : " + STG[cur][0]} style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(max-content, 1fr))", columnGap: 6, paddingTop: 2 }}>{/* v735 : chaque étape garde au moins la largeur de son mot (« Production » collait à « Tests » sur téléphone) */}
            {STG.map(([l], i) => <div key={l} style={{ minWidth: 0 }}>
              <div className={"enogia-bar-fill"} style={{ height: 6, borderRadius: 3, background: i < cur ? on : i === cur ? T.amber500 : rule, transformOrigin: "left" }} />
              <div style={{ fontSize: 12, marginTop: 6, color: i === cur ? on : dim, fontWeight: i === cur ? 600 : 400, whiteSpace: "nowrap" }}>{l}</div></div>)}
          </div></>}
      </div>
    </section>; } };
  // v522 (« une carte du monde avec les PJ des chefs de projet qui clignote, léger ») : les machines en cours sur la carte ; le CdP voit les siennes
  W.carte = { label: "Carte des PJ", span: 8, sizes: ["xl", "m", "s"], render: z => sec("carte", "Carte des PJ", S.production.ring, <>
    <Head title="Carte des PJ" sub={role === "cdp" ? "mes machines en cours" : "les machines en cours, par pays"} count={(role === "cdp" ? mine : open).length} />
    <PjWorldMap rows={open} mine={role === "cdp" ? new Set(myPjs) : null} onOpenPj={onOpenPj} size={z} /></>) };
  // chef de projet
  W.pjs = { label: "Mes PJ", span: 7, render: () => sec("pjs", "Mes PJ", S.production.ring, <>
    <Head title="Mes PJ" sub="par date de départ" count={mine.length} />
    {/* v492 : date de départ en tête, mini-frise de l'étape, écart à droite */}
    {mine.length === 0 ? empty("inbox", "Aucun PJ associé", "Les PJ vous sont associés dans Manager › Réglages › Personnes et rôles.") :
      mine.slice(0, 8).map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<DateChip d={r.depart} tone={r.drift > 10 ? "bad" : r.drift > 0 ? "warn" : ""} />}
        main={((ETAT_META[r.etat] || {}).label || "") + (nomOf(r) ? " · " + nomOf(r) : "")}
        right={<>{presenceOf(r)}<StageMini etat={r.etat} /><span style={{ fontSize: 12, fontWeight: 500, minWidth: 40, textAlign: "right", color: r.drift > 10 ? T.red500 : r.drift > 0 ? T.amber600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{r.drift > 0 ? "+" + r.drift + " j" : "à l'heure"}</span></>} />)}
    {mine.length > 8 && more("Voir les " + mine.length + " PJ dans la liste", () => onGo && onGo("table"))}</>) };
  const JAL_IC = { "Arrivée": "download", "Début des tests": "navTests", "Fin de production": "check", "Départ": "truck" };
  W.jalons = { label: "Jalons des 3 semaines", span: 5, render: () => { const end21 = addD(today, 21), j = [];
    mine.forEach(r => [["arrivee", "Arrivée"], ["tests", "Début des tests"], ["finProd", "Fin de production"], ["depart", "Départ"]].forEach(([k, l]) => { const d = dIso(r[k]); if (d && d >= today && d <= end21) j.push({ r, l, d }); }));
    j.sort((a, b) => a.d.localeCompare(b.d));
    return sec("jalons", "Jalons des 3 semaines", S.tests.ring, <><Head title="Jalons des 3 semaines" count={j.length} />
      {j.length === 0 ? empty("check", "Aucun jalon d'ici 3 semaines", "") : j.slice(0, 8).map(x => <LeadRow key={x.r.pj + x.l} pj={x.r.pj} onClick={() => onOpenPj && onOpenPj(x.r.pj)} lead={<DateChip d={x.d} tone={x.d === today ? "ink" : ""} />}
        main={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name={JAL_IC[x.l] || "calendar"} size={14} />{x.l}</span>} right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{x.d === today ? "aujourd'hui" : fmtDay(x.d)}</span>} />)}</>); } };
  W.fat = { label: "FAT client / NOBO", span: 4, render: () => { const f = [];
    mine.forEach(r => { const pd = presenceDates(r.clientPresence); [["client", "client"], ["nobo", "NOBO"]].forEach(([k, l]) => { if (pd[k] === undefined) return; const d = dIso(pd[k]); if (!d || d >= today) f.push({ r, l, d }); }); });
    f.sort((a, b) => (a.d || "9").localeCompare(b.d || "9"));
    return sec("fat", "FAT client / NOBO", S.arrivee.ring, <><Head title="FAT client / NOBO" count={f.length} />
      {f.length === 0 ? empty("check", "Aucune FAT prévue", "") : f.slice(0, 6).map(x => <LeadRow key={x.r.pj + x.l} pj={x.r.pj} onClick={() => onOpenPj && onOpenPj(x.r.pj)} lead={x.d ? <DateChip d={x.d} /> : <IconChip icon="calendar" tone="warn" />}
        main={nomOf(x.r) || ""} right={<Pill tone={S.arrivee}>{x.l}{x.d ? "" : " · date à fixer"}</Pill>} />)}</>); } };
  W.todo = { label: "À traiter", span: 4, render: () => { const lateMine = mine.filter(r => r.drift > 0);
    const items = [...lateMine.slice(0, 4).map(r => ({ id: "l" + r.pj, pj: r.pj, lead: <LeadChip tone={r.drift > 10 ? "bad" : "warn"}>+{r.drift}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip>, main: "cause du retard à déclarer" })),
      ...mine.map(r => adv && adv.ach && adv.ach[r.pj]).filter(Boolean).sort((a, b) => (b.level === "bad") - (a.level === "bad") || a.start.localeCompare(b.start)).slice(0, 3).map(k => ({ id: "a" + k.pj, pj: k.pj, lead: <IconChip icon="box" tone={k.level} />, main: "Achats : " + achatsRiskText(k) })),
      ...mentions.slice(0, 3).map(({ pj, idx, c }) => ({ id: "m" + pj + idx, pj, lead: <IconChip icon="at" />, main: (c.author || "Quelqu'un") + " vous a cité" }))];
    return sec("todo", "À traiter", A.orange.ring, <><Head title="À traiter" count={items.length} />
      {items.length === 0 ? empty("check", "Rien à traiter", "") : items.map(x => <LeadRow key={x.id} pj={x.pj} lead={x.lead} main={x.main} onClick={() => onOpenPj && onOpenPj(x.pj)} />)}
      {lateMine.length > 0 && more("Déclarer un retard", () => onGo && onGo("manager"))}</>); } };
  W.avance = { label: "Avancement moyen", span: 4, render: () => { const L = mine.length, early = mine.filter(r => r.drift < 0).length, lateN = mine.filter(r => r.drift > 0).length, onT = L - early - lateN;
    const pv = L ? Math.round(mine.reduce((a, r) => a + (["MONTAGE", "ELEC", "TESTS", "PACKAGING"].indexOf(r.etat) + 1) / 5 * 100, 0) / L) : 0;
    // v492 : anneau d'avancement, puis une barre à 100 % en avance / à l'heure / en retard
    const parts = [[early, "en avance", T.emerald600], [onT, "à l'heure", T.ink300], [lateN, "en retard", T.red500]];
    return sec("avance", "Avancement moyen", S.finProd.ring, <><Head title="Avancement" sub="de mes PJ" />
      <div style={{ display: "flex", alignItems: "center", gap: 14, margin: "2px 0 10px" }}><Ring p={pv / 100} color={S.finProd.solid} size={76} label={pv + " %"} /><span style={{ fontSize: 13, color: T.ink700 }}>avancement moyen de {L} PJ, de l'arrivée à l'expédition</span></div>
      {L > 0 && <div role="img" aria-label={parts.map(([n, l]) => n + " " + l).join(", ")} style={{ display: "flex", gap: 2, height: 10, borderRadius: 5, overflow: "hidden" }}>{parts.filter(([n]) => n).map(([n, l, c]) => <i key={l} style={{ flex: n, background: c }} />)}</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}>{parts.map(([n, l, c]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink500 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><b style={{ fontWeight: 600, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b>{l}</span>)}</div></>); } };
  // testeur
  W.today = { label: "Au banc aujourd'hui", span: 8, render: () => sec("today", "Au banc aujourd'hui", S.tests.ring, <>
    <Head title="Au banc aujourd'hui" sub={fmtDay(today)} count={todayT.length} />
    {/* v492 : le jour de test en tête (« j 2 / 4 »), barre test par test, avancement à droite */}
    {!tView ? empty("check", "Vous n'êtes pas dans la liste des testeurs", "Un administrateur vous ajoute depuis la page Tests.") : todayT.length === 0 ? empty("check", "Pas de test aujourd'hui", "Vos prochaines machines sont dans « Ma semaine ».") :
      todayT.map(r => { const e = effOf(r), n = workDays(e.from, today), m = workDays(e.from, e.to), q = prog(r); return <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<LeadChip tone={n >= m ? "warn" : "ink"} col>{n}<span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 500 }}>/ {m} j</span></LeadChip>}
        main={nomOf(r) || r.gamme || "Tests"} right={<>{presenceOf(r)}<span aria-hidden="true" style={{ display: "flex", gap: 2, width: 90, flexShrink: 0 }}>{Array.from({ length: Math.max(1, q.total || 1) }, (_, k) => <i key={k} style={{ flex: 1, height: 8, borderRadius: 2, background: k < q.done - (q.ko || 0) ? T.emerald600 : k < q.done ? T.red500 : T.line }} />)}</span><span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{progPill(q)}</span></>} />; })}
    {more("Renseigner mes tests", () => onGo && onGo("tests"))}</>) };
  // v323 (demandé : « les jalons cash flagués Produit par les CdP remontent sur l'accueil du responsable produit : PJ, nom, jalon, montant,
  // facture initiale et prévue ») — données planning/cashinProduit (copie des jalons cochés « Produit » dans le Cash in)
  W.produit = { label: "Livrables Produit (jalons cash)", span: 12, only: () => !!produit, render: () => { const L = (produit && produit.items) || [], todo = L.filter(x => !x.factReelle), done = L.length - todo.length;
    const late = x => !x.factReelle && x.factPrevue && x.factPrevue < today, shift = x => x.factInit && x.factPrevue && x.factPrevue !== x.factInit;
    const th = { ...tableTh(), whiteSpace: "nowrap" }; // v457 : en-tête commun
    const td = (num, ink) => ({ padding: "6px 8px", height: 36, borderBottom: "1px solid " + T.line, fontSize: FZ.sm, color: ink || T.ink900, textAlign: num ? "right" : "left", fontVariantNumeric: num ? "tabular-nums" : undefined, whiteSpace: num ? "nowrap" : undefined });
    return sec("produit", "Livrables Produit (jalons cash)", S.tests.ring, <>
      <Head title="Livrables Produit" sub={"jalons cash flagués par les chefs de projet" + (done ? " · " + done + " déjà facturé" + (done > 1 ? "s" : "") : "")} count={todo.length} />
      {L.length === 0 ? empty("check", "Aucun jalon Produit", "Les chefs de projet cochent « Produit » sur un jalon du Cash in lié à un livrable (ex. P&ID) : il apparaît ici.") :
        <div style={{ overflowX: "auto", marginTop: 4 }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={th}>PJ</th><th style={th}>Projet</th><th style={th}>Jalon</th><th style={{ ...th, textAlign: "right" }}>Montant</th><th style={{ ...th, textAlign: "right" }}>Facture initiale</th><th style={{ ...th, textAlign: "right" }}>Facture prévue</th></tr></thead>
          <tbody>{[...todo, ...L.filter(x => x.factReelle)].map(x => <tr key={x.id || x.pj + x.jalon} style={{ opacity: x.factReelle ? 0.6 : 1 }}>
            <td style={td()}>{rows.some(r => r.pj === x.pj) ? <button type="button" onClick={() => onOpenPj && onOpenPj(x.pj)} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.fontMono, fontWeight: 600, fontSize: FZ.sm, color: T.ink900 }}>{x.pj}</button> : <span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.pj}</span>}</td>
            <td style={td(false, T.ink700)}>{x.nom || nomOf(rows.find(r => r.pj === x.pj) || { pj: x.pj }) || "—"}</td>
            <td style={td()}>{x.jalon || "—"}{x.factReelle ? <span style={{ marginLeft: 6 }}><Pill tone={{ bg: T.emerald100, ink: T.emerald600 }}>facturé</Pill></span> : null}</td>
            <td style={td(true)}>{fmtEur(x.montant)}</td>
            <td style={td(true, T.ink500)}>{x.factInit ? fmtD(x.factInit) : "—"}</td>
            <td style={td(true, late(x) ? T.red600 : shift(x) ? T.amber600 : T.ink900)}>{x.factPrevue ? fmtD(x.factPrevue) : "—"}{late(x) ? " · en retard" : ""}</td>
          </tr>)}</tbody></table></div>}</>); } };
  W.sign = { label: "Fiches à signer", span: 4, render: () => sec("sign", "Fiches à signer", S.finProd.ring, <>
    <Head title="Fiches à signer" sub="tests terminés" count={toSign.length} />
    {toSign.length === 0 ? empty("check", "Rien à signer", "Les fiches de test à signer apparaîtront ici.") : toSign.slice(0, 5).map(r => { const q = prog(r); return <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<IconChip icon="edit" tone={q.ko ? "bad" : "ok"} />} main={nomOf(r) || r.gamme || ""} right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{progPill(q)}</span>} />; })}</>) };
  W.week = { label: allT ? "La semaine" : "Ma semaine", span: 12, render: () => { const wkEnd = [0, 6].includes(new Date(today + "T12:00:00").getDay()), wk0 = wkEnd ? addD(w0, 7) : w0; // v358 : le week-end, la semaine qui vient
    const days = DOW.map((l, i) => ({ l, d: addD(wk0, i) })), wkTitle = (allT ? "La semaine" : "Ma semaine") + (wkEnd ? " prochaine" : "");
    // v492 : même tête de jour que « La journée » (quantième en grand), aujourd'hui sur fond soutenu, plaques de PJ
    return sec("week", wkTitle, S.production.ring, <><Head title={wkTitle} sub={"du " + fmtD(days[0].d) + " au " + fmtD(days[4].d)} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 8, marginTop: 6 }}>
        {days.map(({ l, d }) => { const list = tView ? mineT.filter(r => { const e = effOf(r); return e.from <= d && e.to >= d; }) : [], now = d === today; return (
          <div key={d} style={{ background: now ? T.surfaceAlt : "transparent", boxShadow: now ? "none" : "inset 0 0 0 1px " + T.line, borderRadius: 14, padding: "10px 10px 12px", minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={{ fontFamily: T.fontDisplay, fontSize: 24, lineHeight: 1, fontWeight: 600, color: now ? T.ink900 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{+d.slice(8, 10)}</span><span style={{ fontSize: 12, fontWeight: 600, color: now ? T.ink900 : T.ink700 }}>{l}</span></div>
            {list.length === 0 ? <span style={{ fontSize: 12, color: T.ink500 }}>rien au banc</span> : list.map(r => <button key={r.pj} type="button" className="enogia-homeline" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj}
              style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, padding: "3px 4px", margin: "0 -4px", borderRadius: 8, minHeight: 28 }}><PjPlate pj={r.pj} /><span style={{ fontSize: 12, color: T.ink500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.gamme || ""}</span></button>)}
          </div>); })}
      </div></>); } };
  W.arrivees = { label: "Prochaines arrivées au banc", span: 6, render: () => sec("arrivees", "Prochaines arrivées au banc", S.arrivee.ring, <>
    <Head title="Prochaines arrivées au banc" count={nextArr.length} />
    {nextArr.length === 0 ? empty("check", "Aucune arrivée prévue", "") : nextArr.slice(0, 5).map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<DateChip d={tStart(r)} />} main={nomOf(r) || r.gamme || ""} right={<>{presenceOf(r)}<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{fmtDay(tStart(r))}</span></>} />)}</>) };
  W.results = { label: "Derniers résultats", span: 6, render: () => { const L = (tView ? mineT : open).filter(r => r.tests && tStart(r) <= today).map(r => ({ r, q: prog(r) })).filter(x => x.q.done > 0).sort((a, b) => tEnd(b.r).localeCompare(tEnd(a.r))).slice(0, 5);
    return sec("results", "Derniers résultats", A.red.ring, <><Head title="Derniers résultats" />
      {L.length === 0 ? empty("inbox", "Aucun résultat pour l'instant", "") : L.map(({ r, q }) => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<IconChip icon={q.ko ? "close" : q.done === q.total ? "check" : "clock"} tone={q.ko ? "bad" : q.done === q.total ? "ok" : ""} />}
        main={nomOf(r) || r.gamme || ""} right={<span style={{ fontSize: 12, whiteSpace: "nowrap", color: q.ko ? T.red600 : T.ink500 }}>{q.ko ? q.ko + " échec" + (q.ko > 1 ? "s" : "") + " · " : q.done === q.total ? "réussi · " : "en cours · "}{q.done} / {q.total}</span>} />)}</>); } };
  // chef d'atelier
  // v482 (direction Unslop : un graphique principal, soigné, une seule teinte) : la charge de l'atelier sur 8 semaines, en grand — le taux
  // de charge en chiffre, une colonne par semaine à l'encre, rouge seulement au-dessus de la capacité, pointillé = capacité de la semaine
  W.charge = { label: "Charge atelier", span: 12, render: () => { const C8 = charge8, max = Math.max(1, ...C8.map(w => Math.max(w.hours, w.cap))) * 1.15, HT = 150; // v489 : 15 % d'air au-dessus de la plus haute colonne
    const tot = C8.reduce((t, w) => t + w.hours, 0), cap = C8.reduce((t, w) => t + w.cap, 0), over = C8.filter(w => w.hours > w.cap).length, pct = cap ? Math.round(tot / cap * 100) : 0;
    return sec("charge", "Charge atelier", S.production.ring, <><Head title="Charge de l'atelier" sub={"8 semaines · capacité " + atelierCap(plan) + " h / semaine"} />
      {/* v331 (unslop) : sans heures prévues, une phrase au lieu de colonnes « 0 h » vides */}
      {C8.every(w => !w.hours) ? <div style={{ ...grey, padding: "16px 0 8px" }}>Pas d'heures d'atelier prévues sur les 8 prochaines semaines</div> : <>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: T.fontDisplay, fontSize: 32, lineHeight: 1.1, fontWeight: 600, color: pct > 100 ? T.red500 : T.ink900, fontVariantNumeric: "tabular-nums" }}><AnimatedNumber value={pct} count /> %</span>
          <span style={grey}>{tot.toLocaleString("fr-FR")} h prévues sur {cap.toLocaleString("fr-FR")} h de capacité · {over ? over + " semaine" + (over > 1 ? "s" : "") + " au-dessus de la capacité" : "aucune semaine au-dessus de la capacité"}</span></div>
        {/* v489 : colonnes arrondies dans leur gouttière, qui montent l'une après l'autre ; la semaine en cours est marquée ; l'écart à la capacité est écrit */}
        <div role="img" aria-label={"Charge de l'atelier par semaine : " + C8.map(w => "semaine " + isoWeek(w.a) + ", " + w.hours + " heures sur " + w.cap).join(" ; ")} style={{ display: "grid", gridTemplateColumns: "repeat(" + C8.length + ", minmax(0, 1fr))", gap: 12, alignItems: "end", marginTop: 12 }}>
          {C8.map((w, i) => { const ov = w.hours > w.cap, now = i === 0; return (<div key={w.a} title={"Semaine du " + fmtD(w.a) + " : " + w.hours + " h prévues, capacité " + w.cap + " h"} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 0 }}>
            <span style={{ fontSize: FZ.xs, fontWeight: 500, color: ov ? T.red500 : T.ink700, fontVariantNumeric: "tabular-nums" }}>{w.hours ? w.hours + " h" : "—"}</span>
            <div style={{ width: "100%", maxWidth: 56, height: HT, position: "relative", borderBottom: "1px solid " + T.line }}>{/* v735 : colonnes grises sans gouttière, comme la charge du planificateur (V732) — plus de blocs blancs en sombre */}
              <div className="e-col" style={{ "--i": i, position: "absolute", left: 0, right: 0, bottom: 0, height: w.hours ? Math.max(4, Math.round(HT * w.hours / max)) : 0, background: ov ? T.red500 : "color-mix(in srgb, " + T.ink300 + " " + (now ? 80 : 55) + "%, " + T.card + ")", borderRadius: "4px 4px 0 0" }} />
              <div style={{ position: "absolute", left: 0, right: 0, bottom: Math.round(HT * w.cap / max), borderTop: "2px dashed " + (w.hours >= w.cap ? T.card : T.ink700) }} />
            </div>
            <span style={{ fontSize: FZ.xs, fontWeight: now ? 600 : 400, color: now ? T.ink900 : T.ink500, display: "inline-flex", alignItems: "center", gap: 5 }}>{now && <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: T.amber500 }} />}S{isoWeek(w.a)}</span>
            <span style={{ fontSize: 12, color: ov ? T.red500 : T.ink500, fontVariantNumeric: "tabular-nums", minHeight: 16 }}>{!w.hours ? "" : ov ? "+" + (w.hours - w.cap) + " h" : Math.round(w.hours / (w.cap || 1) * 100) + " %"}</span>
          </div>); })}
        </div>
        <div style={{ ...grey, marginTop: 8 }}>Heures d'atelier prévues chaque semaine (planificateur, sinon heures du planning) ; pointillé = capacité ; sous chaque semaine, le taux de charge ou les heures au-dessus de la capacité ; point or et colonne plus marquée = semaine en cours</div></>}</>); } };
  W.arrdep = { label: "Arrivées et départs", span: 5, render: () => sec("arrdep", "Arrivées et départs", S.depart.ring, <>
    <Head title="Arrivées et départs" sub="cette semaine" count={arrDep.length} />
    {arrDep.length === 0 ? empty("check", "Ni arrivée ni départ cette semaine", "") :
      arrDep.map(x => <LeadRow key={x.r.pj + x.l} pj={x.r.pj} onClick={() => onOpenPj && onOpenPj(x.r.pj)} lead={<DateChip d={x.d} tone={x.d === today ? "ink" : ""} />}
        main={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name={x.l === "Départ" ? "truck" : "download"} size={14} />{x.l}{nomOf(x.r) ? " · " + nomOf(x.r) : ""}</span>}
        right={<>{presenceOf(x.r)}<span style={{ fontSize: 12, color: x.d === today ? T.ink900 : T.ink500, fontWeight: x.d === today ? 600 : 400, whiteSpace: "nowrap" }}>{x.d === today ? "aujourd'hui" : fmtDay(x.d)}</span></>} />)}
    {more("Ouvrir le calendrier", () => onGo && onGo("calendar"))}</>) };
  W.montage = { label: "En montage", span: 7, render: () => sec("montage", "En montage", S.production.ring, <>
    <Head title="En montage" sub="méca, élec, packaging" count={montage.length} />
    {montage.length === 0 ? empty("check", "Aucune machine en montage", "") :
      montage.slice(0, 8).map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<DateChip d={r.finProd} tone={r.drift > 10 ? "bad" : r.drift > 0 ? "warn" : ""} />}
        main={((ETAT_META[r.etat] || {}).label || "") + (nomOf(r) ? " · " + nomOf(r) : "")}
        right={<><StageMini etat={r.etat} /><span style={{ fontSize: 12, fontWeight: 500, minWidth: 40, textAlign: "right", color: r.drift > 10 ? T.red500 : r.drift > 0 ? T.amber600 : T.ink500, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{r.drift > 0 ? "+" + r.drift + " j" : "à l'heure"}</span></>} />)}</>) };
  W.postes = { label: "Postes de test", span: 5, render: () => sec("postes", "Postes de test", S.tests.ring, <>
    <Head title="Postes de test" sub="machines au banc aujourd'hui" count={nowTest.length} />
    {nowTest.length === 0 ? empty("check", "Aucun poste de test occupé", "") :
      nowTest.map(r => { const names = testsDoc ? planOf(testsDoc, r.pj).assign.map(a => (testers.find(t => t.id === a.tid) || {}).name).filter(Boolean) : []; return (
        <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={names.length ? <span style={{ width: 58, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}><Face name={names[0]} size={34} /></span> : <IconChip icon="warning" tone="warn" />}
          main={(names.length ? names.map(n => n.split(" ")[0]).join(", ") : "sans testeur") + (nomOf(r) ? " · " + nomOf(r) : "")} right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>jusqu'au {fmtD(r.testsFin || r.tests)}</span>} />); })}
    {testsDoc && more("Ouvrir les tests", () => onGo && onGo("tests"))}</>) };
  // direction
  W.tests = { label: "Tests (chiffres)", span: 4, render: () => { const w3 = addD(w0, 20);
    const soon = testsDoc ? open.filter(r => r.tests && tEnd(r) >= w0 && tStart(r) <= w3) : [];
    const noTester = soon.filter(r => planOf(testsDoc, r.pj).assign.length === 0);
    const fails = testsDoc ? open.reduce((n, r) => n + (r.tests ? prog(r).ko : 0), 0) : 0;
    const lateT = testsDoc ? open.filter(r => r.tests && tEnd(r) < w0 && !isForced(planOf(testsDoc, r.pj)) && (q => q.total > q.done)(prog(r))).length : 0;
    const conflicts = testsDoc ? findConflicts(testsDoc, open).length : 0;
    // v490 : cinq tuiles — chiffre en grand, icône, fond teinté seulement quand le chiffre demande une action
    const tiles = [["au banc", soon.length, "navTests", "", true], ["sans testeur", noTester.length, "manager", "bad", true], ["échecs", fails, "close", "bad"], ["en retard", lateT, "clock", "warn"], ["conflits", conflicts, "warning", "warn"]];
    return sec("tests", "Tests", S.tests.ring, <><Head title="Tests" sub="3 prochaines semaines" />
      {testsDoc ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(64px, 1fr))", gap: 6, marginTop: 4 }}>{tiles.map(([l, n, ic, tone, go]) => { const [bg, ink] = n && tone ? toneOf(tone) : [T.surfaceAlt, T.ink900];
        return <button key={l} type="button" onClick={go ? () => onGo("tests") : undefined} disabled={!go} aria-label={n + " " + l}
          style={{ ...tileBtn({ soft: true }), display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4, padding: "10px 8px", minWidth: 0, borderRadius: 12, border: "none", background: bg, color: ink, cursor: go ? "pointer" : "default", textAlign: "left" }}>
          <span aria-hidden="true" style={{ opacity: .75, lineHeight: 0 }}><NavIcon name={ic} size={16} /></span>
          <span style={{ fontFamily: T.fontDisplay, fontSize: 26, lineHeight: 1, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}><AnimatedNumber value={n} count /></span>
          <span style={{ fontSize: 12, color: n && tone ? ink : T.ink500 }}>{l}</span></button>; })}</div> : <div style={grey}>Page Tests non disponible.</div>}</>); } };
  // v267 : l'ancien pool (planning/turbines) n'est plus la référence : les turbines viennent de la production (cadrans « pt »)
  W.turbines = { label: "Turbines (pool)", span: 4, render: () => null, renderOld: () => { const turb = (turbineDoc && turbineDoc.turbines) || []; const tst = turb.map(t => turbineStatus(t, today));
    const nCrit = tst.filter(x => x === "Critique").length, nLateT = tst.filter(x => x === "En retard").length;
    return sec("turbines", "Turbines", H.brand, <><Head title="Turbines" count={turb.length} />
      <div style={grid}><Stat label="critiques" value={nCrit} tone={nCrit ? T.red500 : undefined} /><Stat label="en retard" value={nLateT} tone={nLateT ? T.amber600 : undefined} /></div></>); } };
  // v392 : sur l'accueil d'un chef de projet, le Cash in ne compte que ses PJ (jalon « PJ401/PJ402 » : compté s'il touche l'un d'eux)
  const cashDoc = () => { const d = getCashinDoc(); if (!d || !scope) return d; const hit = pj => String(pj || "").split(/[^A-Za-z0-9]+/).some(p => scope.has(p)); return { ...d, rows: (d.rows || []).filter(x => hit(x.pj)) }; };
  // v565 (« pour le cash, j'ai des widgets mais ils donnent tous des chiffres différents ») : les cinq widgets Cash in comptent pareil —
  // même moteur (weeklyReport, comme la fiche du lundi), hors EPC et hors « payé forcé », encaissé = depuis le 1er janvier ; les retards
  // séparent paiements et factures à émettre ; en attente = factures émises non payées (À encaisser). La règle est écrite sous chaque cadran.
  const cashRep = () => { const d = cashDoc(); if (!d) return null; try { return weeklyReport(d, cashToday()); } catch (e) { return null; } };
  const cashRule = txt => <div style={{ fontSize: 12, color: T.ink500, marginTop: 8, lineHeight: 1.4 }}>{txt}</div>;
  W.cash = { label: "Cash in", span: 4, only: () => !!cash, render: () => { const d = cashDoc(), c = cashOverview(d, today), r = cashRep(), wait = d ? toCollect(d.rows, cashToday()).reduce((a, x) => a + (Number(x.r.montant) || 0), 0) : 0; return sec("cash", "Cash in", S.finProd.ring, <>
    <Head title={"Cash in" + (r ? " " + r.year : "")} sub={c ? "hors EPC" : ""} />
    {!c || !r ? <div style={{ ...grey, margin: "4px 0 6px" }}>Données du Cash in pas encore chargées : ouvrez une fois l'onglet Cash in, ou importez le fichier.</div> : <>
      <div style={{ ...grid, gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}><Stat label="encaissé depuis janvier" value={fmtEur(r.ytd.paid)} /><Stat label="facturé, en attente" value={fmtEur(wait)} /><Stat label="paiements en retard" value={fmtEur(r.late.enc)} tone={r.late.enc ? T.red500 : undefined} /><Stat label="factures à émettre en retard" value={fmtEur(r.late.bill)} tone={r.late.bill ? T.amber600 : undefined} /><Stat label="attendu sous 30 j" value={fmtEur(c.next30)} /></div>
      {cashRule("Encaissé : paiements reçus depuis le 1er janvier. En attente : factures émises non payées. En retard : échéance de paiement ou de facture dépassée. Hors EPC.")}
    </>}
    {onOpenCash && more("Ouvrir le Cash in", onOpenCash)}</>); } };
  // v369 (raccourci de la proposition B) : factures émises en attente de paiement ; un appui ouvre Cash in › Encaissements
  W.encaisser = { label: "À encaisser", span: 4, sizes: ["m", "s", "xl"], only: () => !!cash, render: z => { const d = cashDoc(); if (!d) return null;
    const L = toCollect(d.rows, cashToday()), amt = x => Number(x.r.montant) || 0, tot = L.reduce((a, x) => a + amt(x), 0), lateN = L.filter(x => x.group === "late").length;
    const go = () => onOpenCash && onOpenCash("enc");
    return sec("encaisser", "À encaisser", S.finProd.ring, <><Head title="À encaisser" sub={L.length ? L.length + " facture" + (L.length > 1 ? "s" : "") + " émise" + (L.length > 1 ? "s" : "") + (lateN ? " · " + lateN + " en retard" : "") : "rien en attente"} />
      <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: lateN ? T.red600 : T.ink900, margin: "2px 0 4px" }}>{fmtEur(tot)}</div>
      {z !== "s" && L.slice(0, z === "xl" ? 6 : 3).map(x => <LeadRow key={x.r.id} onClick={go} label={"Saisir l'encaissement de " + x.r.pj} pj={x.r.pj}
        lead={x.group === "late" ? <LeadChip tone={-x.days > 30 ? "bad" : "warn"}>+{-x.days}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip> : x.due ? <DateChip d={x.due} tone={x.due === cashToday() ? "ink" : ""} /> : <IconChip icon="euro" />}
        main={x.group === "late" ? "paiement en retard" : x.due === cashToday() ? "paiement attendu aujourd'hui" : "paiement attendu"} right={<b style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmtEur(amt(x))}</b>} />)}
      {z !== "s" && L.length > (z === "xl" ? 6 : 3) && <div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>et {L.length - (z === "xl" ? 6 : 3)} autre{L.length - (z === "xl" ? 6 : 3) > 1 ? "s" : ""} facture{L.length - (z === "xl" ? 6 : 3) > 1 ? "s" : ""}</div>}
      {cashRule("Factures émises et pas encore payées, hors EPC : le même total que « facturé, en attente ».")}
      {onOpenCash && more("Saisir les encaissements", go)}</>); } };
  // v391 (demandé : « la courbe annuelle du Cash in en widget, et des widgets pour la direction ») — calculs de la fiche du lundi (cashWeekly.js) ; cashRep est défini plus haut (v565)
  W.cashCurve = { label: "Cash in de l'année", span: 12, sizes: ["xl", "m"], only: () => !!cash, render: z => { const r = cashRep(); if (!r) return null;
    return sec("cashCurve", "Cash in de l'année", S.finProd.ring, <><Head title={"Cash in " + r.year} sub="cumul face à l'initial, hors EPC" />
      <div style={{ display: "grid", gridTemplateColumns: z === "xl" ? "repeat(3, minmax(0,1fr))" : "repeat(2, minmax(0,1fr))", gap: 8, margin: "2px 0 10px" }}>
        <Stat label={"encaissé · " + fmtS(r.ytd.gap) + " sur l'initial"} value={fmtEur(r.ytd.paid)} tone={gapTone(r.ytd.gap) === T.ink500 ? undefined : gapTone(r.ytd.gap)} />
        <Stat label={"prévu fin d'année · initial " + fmtEur(r.yearEnd.init)} value={fmtEur(r.yearEnd.forecast)} />
        {z === "xl" && <Stat label="paiements en retard" value={fmtEur(r.late.enc)} tone={r.late.enc ? T.red600 : undefined} />}
      </div>
      <CashCurve r={r} h={z === "xl" ? 190 : 140} />
      {cashRule("Encaissé : paiements reçus depuis le 1er janvier. Prévu fin d'année : encaissé + paiements attendus d'ici le 31 décembre. Hors EPC.")}
      {onOpenCash && more("Ouvrir le Cash in", () => onOpenCash())}</>); } };
  W.cashMonth = { label: "Cash in du mois", span: 6, sizes: ["m", "xl"], only: () => !!cash, render: z => { const r = cashRep(); if (!r) return null;
    const col = (m, k) => { const e = m.enc, f = m.fact, pct = e.act ? Math.min(100, Math.round(e.paid / e.act * 100)) : 0;
      return <div key={k} style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.ink900 }}>{m.label}{k === "cur" ? " (en cours)" : ""}</div>
        <div style={{ fontSize: 12, color: T.ink500, marginTop: 6 }}>Encaissements prévus dans le mois</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "2px 0 6px" }}><span role="img" aria-label={pct + " % déjà reçus"} style={{ lineHeight: 0 }}><Ring p={pct / 100} color={T.emerald600} size={56} label={pct + "%"} /></span>
          <span style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: T.ink900, lineHeight: 1.1 }}>{fmtEur(e.act)}</span></div>
        <div style={{ fontSize: 12, color: T.ink500 }}>dont {fmtEur(e.paid)} déjà reçus ({pct} %) · initial {fmtEur(e.init)} · <span style={{ color: gapTone(e.gap), fontWeight: 500 }}>{fmtS(e.gap)}</span></div>
        <div style={{ fontSize: 12, color: T.ink500, marginTop: 10 }}>Factures du mois (émises + à émettre)</div>
        <div style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: T.ink900 }}>{fmtEur(f.act)}</div>
        <div style={{ fontSize: 12, color: T.ink500 }}>{fmtEur(f.done)} émises · initial {fmtEur(f.init)} · <span style={{ color: gapTone(f.gap), fontWeight: 500 }}>{fmtS(f.gap)}</span></div>
      </div>; };
    return sec("cashMonth", "Cash in du mois", S.finProd.ring, <><Head title="Cash in du mois" sub="encaissements et factures face à l'initial" />
      <div style={{ display: "grid", gridTemplateColumns: z === "xl" ? "repeat(2, minmax(0,1fr))" : "minmax(0,1fr)", gap: 18 }}>{col(r.cur, "cur")}{z === "xl" && col(r.next, "next")}</div>
      {cashRule("Encaissements prévus = déjà reçus dans le mois + attendus dans le mois. Factures = émises + à émettre dans le mois. Hors EPC.")}
      {onOpenCash && more("Ouvrir le Cash in", () => onOpenCash())}</>); } };
  W.cashLate = { label: "Retards de paiement", span: 6, sizes: ["m", "xl"], only: () => !!cash, render: z => { const r = cashRep(); if (!r) return null; const L = r.late.items;
    return sec("cashLate", "Retards de paiement", A.orange.ring, <><Head title="Retards du Cash in" sub={L.length ? r.late.encN + " paiement" + (r.late.encN > 1 ? "s" : "") + " (" + fmtEur(r.late.enc) + ") · " + r.late.billN + " facture" + (r.late.billN > 1 ? "s" : "") + " à émettre (" + fmtEur(r.late.bill) + ")" : "aucun retard"} />
      <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: r.late.total ? T.red600 : T.ink900, margin: "2px 0 4px" }}>{fmtEur(r.late.total)}</div>
      {L.length === 0 ? empty("check", "Aucun retard", "Factures et paiements sont à l'heure.") : L.slice(0, z === "xl" ? 6 : 4).map(x => <LeadRow key={x.id + x.kind} pj={x.pj} onClick={() => onOpenCash && onOpenCash()} lead={<LeadChip tone={x.days > 30 ? "bad" : "warn"}>+{x.days}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip>}
        main={(x.kind === "paiement" ? "paiement · " : "facture à émettre · ") + x.jalon + (x.client ? " · " + x.client : "")} right={<b style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmtEur(x.montant)}</b>} />)}
      {L.length > (z === "xl" ? 6 : 4) && <div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>et {L.length - (z === "xl" ? 6 : 4)} autre{L.length - (z === "xl" ? 6 : 4) > 1 ? "s" : ""}</div>}
      {cashRule("Paiements en retard + factures à émettre en retard (échéance dépassée), hors EPC : les deux montants du widget Cash in.")}
      {onOpenCash && more("Ouvrir le Cash in", () => onOpenCash())}</>); } };
  W.depQuarter = { label: "Départs du trimestre", span: 6, sizes: ["m", "s", "xl"], render: z => {
    const y = +today.slice(0, 4), q = Math.floor((+today.slice(5, 7) - 1) / 3), from = y + "-" + String(q * 3 + 1).padStart(2, "0") + "-01", to = (q === 3 ? (y + 1) + "-01" : y + "-" + String(q * 3 + 4).padStart(2, "0")) + "-01";
    const inQ = d => d && d >= from && d < to, ini = r => (dIso(r.depart) && Number(r.drift) ? iso(new Date(new Date(dIso(r.depart)).getTime() - Number(r.drift) * 864e5)) : dIso(r.depart));
    const plan = rows.filter(r => r.etat !== "A_DEFINIR" && inQ(dIso(r.depart))).sort((a, b) => dIso(a.depart).localeCompare(dIso(b.depart))), done = plan.filter(r => r.etat === "SHIPPED"), initN = rows.filter(r => r.etat !== "A_DEFINIR" && inQ(ini(r))).length;
    const lateL = plan.filter(r => r.etat !== "SHIPPED" && dIso(r.depart) < today), comingL = plan.filter(r => r.etat !== "SHIPPED" && dIso(r.depart) >= today);
    const qEnd = addD(to, -1), left = Math.max(0, Math.round((new Date(qEnd + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5));
    // v490 : une case par machine, cliquable, avec sa plaque au survol ; légende chiffrée ; jours restants dans le trimestre
    const leg = [[T.emerald600, done.length, "expédiée" + (done.length > 1 ? "s" : "")], [T.red500, lateL.length, "départ passé"], [T.ink300, comingL.length, "à venir"]];
    return sec("depQuarter", "Départs du trimestre", S.depart.ring, <><Head title={"Départs T" + (q + 1) + " " + y} sub={"initial : " + initN + " départ" + (initN > 1 ? "s" : "") + " prévu" + (initN > 1 ? "s" : "") + " · " + left + " j restants"} />
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "2px 0 10px" }}><span style={{ fontFamily: T.fontDisplay, fontSize: 40, lineHeight: 1, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: T.ink900 }}><AnimatedNumber value={done.length} count /></span><span style={{ fontFamily: T.fontDisplay, fontSize: 22, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>/ {plan.length}</span><span style={{ fontSize: 13, color: T.ink500, marginLeft: 4 }}>expédiées</span></div>
      <div role="img" aria-label={done.length + " expédiées, " + lateL.length + " départs passés, " + comingL.length + " à venir"} style={{ display: "grid", gridTemplateColumns: "repeat(" + Math.max(1, plan.length) + ", minmax(0, 1fr))", gap: 4, height: 28 }}>
        {plan.map((r, i) => { const sh = r.etat === "SHIPPED", lt = !sh && dIso(r.depart) < today; return <button key={r.pj} type="button" className="e-cell" onClick={() => onOpenPj && onOpenPj(r.pj)} title={r.pj + " · " + (sh ? "expédiée" : lt ? "départ passé" : "départ") + " " + fmtD(r.depart)} aria-label={r.pj + ", " + (sh ? "expédiée" : lt ? "départ passé" : "à venir")}
          style={{ "--i": i, border: "none", padding: 0, cursor: "pointer", borderRadius: 6, background: sh ? T.emerald600 : lt ? T.red500 : "transparent", boxShadow: sh || lt ? "none" : "inset 0 0 0 1.5px " + T.ink300, minWidth: 0 }} />; })}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}>{leg.map(([c, n, l]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink500 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><b style={{ fontWeight: 600, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b>{l}</span>)}</div>
      {plan.length !== initN && <div style={{ fontSize: 12, marginTop: 6, color: plan.length < initN ? T.red600 : T.ink500 }}>{plan.length < initN ? initN - plan.length + " départ" + (initN - plan.length > 1 ? "s" : "") + " de l'initial glissé" + (initN - plan.length > 1 ? "s" : "") + " après le trimestre" : plan.length - initN + " de plus que l'initial"}</div>}
      {z !== "s" && <div style={{ marginTop: 6 }}>{[...lateL, ...comingL].slice(0, z === "xl" ? 5 : 3).map(r => { const lt = dIso(r.depart) < today, n = Math.round((new Date(dIso(r.depart) + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5);
        return <LeadRow key={r.pj} pj={r.pj} main={nomOf(r) || ""} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<LeadChip tone={lt ? "bad" : n <= 7 ? "warn" : ""}>{lt ? <span style={{ fontSize: 13 }}>passé</span> : <>J-{n}</>}</LeadChip>}
          right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmtD(r.depart)}</span>} />; })}</div>}</>); } };
  W.onTime = { label: "Départs à l'heure", span: 6, sizes: ["m", "s", "xl"], render: z => {
    const since = iso(new Date(Date.now() - 90 * 864e5)), L = rows.filter(r => r.etat === "SHIPPED" && dIso(r.depart) && dIso(r.depart) <= today && dIso(r.depart) >= since);
    const ok = L.filter(r => (Number(r.drift) || 0) <= 0).length, pct = L.length ? Math.round(ok / L.length * 100) : null, avg = L.length ? Math.round(L.reduce((t, r) => t + Math.max(0, Number(r.drift) || 0), 0) / L.length) : 0;
    const worst = L.filter(r => (Number(r.drift) || 0) > 0).sort((a, b) => b.drift - a.drift), good = pct != null && pct >= 80;
    // v490 : anneau avec le repère de l'objectif (80 %), une case par expédition (verte à l'heure, rouge en retard)
    return sec("onTime", "Départs à l'heure", S.depart.ring, <><Head title="Départs à l'heure" sub="expédiées des 90 derniers jours, face au planning initial" />
      {pct == null ? empty("inbox", "Aucune expédition", "Rien n'est parti ces 90 derniers jours.") : <>
        <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "2px 0 6px" }}>
          <span style={{ position: "relative", flexShrink: 0, lineHeight: 0 }}><Ring p={pct / 100} color={good ? T.emerald600 : T.red500} size={92} label={pct + " %"} />
            <i aria-hidden="true" style={{ position: "absolute", left: "50%", top: 0, width: 2, height: 10, marginLeft: -1, background: T.ink900, transformOrigin: "1px 46px", transform: "rotate(288deg)" }} /></span>
          <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <span style={{ fontSize: 14, color: T.ink900, fontWeight: 500 }}>{ok} sur {L.length} à la date promise</span>
            <span style={{ fontSize: 12, color: good ? T.emerald600 : T.red600 }}>{good ? "objectif de 80 % tenu" : "sous l'objectif de 80 %"}</span>
            <span style={{ fontSize: 12, color: T.ink500 }}>retard moyen {avg} j</span>
            <span aria-hidden="true" style={{ display: "flex", flexWrap: "wrap", gap: 3, marginTop: 2 }}>{L.map(r => <i key={r.pj} title={r.pj} style={{ width: 10, height: 10, borderRadius: 3, background: (Number(r.drift) || 0) <= 0 ? T.emerald600 : T.red500 }} />)}</span></span></div>
        {z !== "s" && worst.slice(0, z === "xl" ? 5 : 3).map(r => <LeadRow key={r.pj} pj={r.pj} main={nomOf(r) || ""} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<LeadChip tone={r.drift > 10 ? "bad" : "warn"}>+{r.drift}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip>}
          right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{fmtD(r.depart)}</span>} />)}</>}</>); } };
  // v398 : le RAI, feu vert du départ — machines qui partent dans les 21 jours (ou dont le départ est passé) sans RAI accepté
  W.raiDue = { label: "RAI avant départ", span: 6, sizes: ["m", "xl"], render: z => {
    const L = open.map(r => ({ r, g: raiGate(r.pj, r.depart, r.etat) })).filter(x => x.g && x.g.left != null && x.g.left <= 21 && x.g.k !== "ok").sort((a, b) => a.g.left - b.g.left);
    if (!L.length && open.every(r => !raiGate(r.pj, r.depart, r.etat))) return null; // passeport pas encore lu
    // v490 : compte à rebours en tête (rouge sous 7 jours), état du RAI à droite
    return sec("raiDue", "RAI avant départ", S.depart.ring, <><Head title="RAI avant départ" sub="départs des 21 jours sans RAI accepté" count={L.length} />
      {L.length === 0 ? empty("check", "Tout est prêt", "Les départs des 3 prochaines semaines ont leur RAI accepté.") : L.slice(0, z === "xl" ? 8 : 5).map(x => <LeadRow key={x.r.pj} pj={x.r.pj} main={nomOf(x.r) || ""} onClick={() => onOpenPj && onOpenPj(x.r.pj)}
        label={x.r.pj + ", départ " + (x.g.left < 0 ? "passé" : "dans " + x.g.left + " jours") + ", RAI " + (x.g.k === "reserve" ? "avec réserves" : x.g.k === "no" ? "en cours" : "à faire")}
        lead={<LeadChip tone={x.g.left <= 7 ? "bad" : x.g.left <= 14 ? "warn" : ""}>{x.g.left < 0 ? <span style={{ fontSize: 13 }}>passé</span> : <>J-{x.g.left}</>}</LeadChip>}
        right={<><span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{fmtD(x.r.depart)}</span><Pill tone={x.g.k === "reserve" ? A.orange : x.g.k === "no" ? A.red : { bg: T.surfaceAlt, ink: T.ink700 }}>{x.g.k === "reserve" ? "Réserves" : x.g.k === "no" ? "En cours" : "À faire"}</Pill></>} />)}</>); } };
  // v413 (demandé : « l'avancement des demandes de transport ClickUp sur les accueils, et cliquer pour aller sur ClickUp ») — chef de projet : ses PJ
  W.transports = { label: "Demandes de transport", span: 6, sizes: ["m", "xl", "l", "s"], only: () => !!transports, render: z => {
    // v414 : piste C « suivi colis » — une ligne par demande avec sa frise Demande · Consultation · Programmé · En route · Livré ; clic = la demande dans ClickUp
    const L = transportList(transports, role === "cdp" ? scope : null), wide = z === "xl" && !isPhone(), n = z === "l" ? 8 : z === "xl" ? 6 : 4; /* v436 (audit, B9) : la frise passe sous le texte au téléphone */
    const sub = "ClickUp · " + (role === "cdp" && scope ? "mes PJ" : "toutes") + (L.waiting ? " · " + L.waiting + " en attente d'infos" : "") + (transports.etat === "erreur" ? " · lecture ClickUp en échec" : "");
    const date = x => { const w = whenOf(x, today).replace(" · passé", "") /* v416 : le retard est écrit dessous (gapOf) */; return w.replace(/\d{4}-\d{2}-\d{2}/, d => fmtD(d)); };
    if (z === "s") { const c = f => L.open.filter(f).length, k = x => trackOf(x).k;
      return sec("transports", "Demandes de transport", S.depart.ring, <><Head title="Transports" sub="ClickUp" />
        <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: T.ink900 }}>{L.open.length}<span style={{ fontFamily: T.font, fontSize: FZ.sm, fontWeight: 500, color: T.ink500 }}> en cours</span></div>
        <TransportCounts items={[[c(x => trackOf(x).bad), "infos demandées", L.waiting ? T.red600 : T.ink900], [c(x => k(x) === 2), "départs programmés", T.ink900], [c(x => k(x) === 3), "en route", T.ink900]]} />
        <a href={(transports && transports.liste) || CLICKUP_LIST_URL} target="_blank" rel="noopener noreferrer" className="enogia-homelink" style={{ ...link, marginTop: 2, textDecoration: "none" }}>ClickUp <span aria-hidden="true">↗</span></a></>); }
    const recent = L.done.slice(0, Math.max(0, Math.min(2, n - L.open.length)));
    const row = (x, i) => <TransportTrack key={x.id} x={x} first={i === 0} wide={wide} when={date(x)} gap={gapOf(x, today)} onOpenPj={onOpenPj} />;
    return sec("transports", "Demandes de transport", S.depart.ring, <>
      <Head title="Demandes de transport" sub={sub} count={L.open.length} />
      {L.open.length > 0 && <TransportSummary s={summaryOf(L)} />}
      {L.open.length + L.done.length === 0 ? empty("inbox", "Aucune demande en cours", "Les demandes de transport faites dans ClickUp apparaissent ici, avec leur avancement.") : <>
        {L.open.slice(0, n).map(row)}
        {L.open.length > n && <div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>+ {L.open.length - n} autre{L.open.length - n > 1 ? "s" : ""} en cours dans ClickUp</div>}
        {recent.length > 0 && <div style={{ fontSize: 12, color: T.ink500, margin: "8px 0 0" }}>Livrées récemment</div>}
        {recent.map(row)}</>}
      <a href={(transports && transports.liste) || CLICKUP_LIST_URL} target="_blank" rel="noopener noreferrer" className="enogia-homelink" style={{ ...link, marginTop: 2, textDecoration: "none" }}>Ouvrir la liste dans ClickUp <span aria-hidden="true">↗</span></a>
      {transports.at && <div style={{ fontSize: 12, color: T.ink500, marginTop: 2 }}>mis à jour à {new Date(transports.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>}</>); } };
  // v418 : fil en direct, la journée, l'équipe au banc, à surveiller (visages)
  const feed = useMemo(() => { const all = buildFeed({ testsDoc, catalog, comments, changeLog, transports, isPrivateHidden: true }), sc = role === "cdp" && scope ? scope : null;
    const base = p => String(p || "").toUpperCase().replace(/-\d+[A-Z]*$/, "");
    return sc ? all.filter(e => e.pj && [...sc].some(p => base(p) === base(e.pj))) : all; }, [testsDoc, catalog, comments, changeLog, transports, role, scope]);
  W.direct = { label: "En direct", span: 6, sizes: ["m", "l", "xl"], render: z => { const nToday = feed.filter(e => String(e.at).slice(0, 10) === today).length;
    return sec("direct", "En direct", H.brand, <><div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
      <h2 style={{ margin: 0, fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>En direct</h2>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 500, color: T.emerald600 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: T.emerald600 }} />à jour</span>
      <span style={{ marginLeft: "auto", fontSize: 12, color: T.ink500 }}>{nToday ? nToday + " aujourd'hui" : "7 derniers jours"}</span></div>
      {feed.length === 0 ? empty("inbox", "Rien de nouveau depuis 7 jours", "Tests, commentaires, publications du planning et transports apparaissent ici dès qu'ils arrivent.")
        : <LiveFeed events={feed} onOpenPj={onOpenPj} today={today} max={z === "l" ? 12 : z === "xl" ? 7 : 6} />}</>); } };
  const nextWork = (d, n) => { let x = d, k = 0; while (k < n) { x = addD(x, 1); const g = new Date(x + "T12:00:00").getDay(); if (g !== 0 && g !== 6) k++; } return x; };
  const dayItems = d => { const out = [];
    open.forEach(r => { const pd = presenceDates(r.clientPresence || null);
      if (inTest(r, d)) out.push({ k: "t" + r.pj, pj: r.pj, l: "au banc", tone: S.tests });
      if (dIso(r.arrivee) === d) out.push({ k: "a" + r.pj, pj: r.pj, l: "arrivée", tone: S.arrivee });
      if (dIso(r.finProd) === d) out.push({ k: "f" + r.pj, pj: r.pj, l: "fin de prod", tone: S.finProd });
      if (dIso(r.depart) === d) out.push({ k: "d" + r.pj, pj: r.pj, l: "départ", tone: S.depart });
      if (pd.client && dIso(pd.client) === d) out.push({ k: "c" + r.pj, pj: r.pj, l: "visite client", tone: A.orange });
      if (pd.nobo && dIso(pd.nobo) === d) out.push({ k: "n" + r.pj, pj: r.pj, l: "visite NOBO", tone: A.orange }); });
    transportList(transports, role === "cdp" ? scope : null).open.forEach(x => { if (x.pj && pickupOf(x) === d) out.push({ k: "x" + x.id, pj: x.pj, l: "enlèvement", tone: { bg: T.info100, ink: T.info600 } });
      else if (x.pj && deliveryOf(x) === d && trackOf(x).k === 3) out.push({ k: "y" + x.id, pj: x.pj, l: "livraison", tone: { bg: T.info100, ink: T.info600 } }); });
    return out; };
  const DAY_IC = { "au banc": "navTests", "arrivée": "download", "fin de prod": "check", "départ": "truck", "visite client": "flag", "visite NOBO": "flag", "enlèvement": "truck", "livraison": "truck" };
  W.journee = { label: "La journée", span: 6, sizes: ["m", "xl"], render: z => { const days = [today, nextWork(today, 1), nextWork(today, 2)], labs = ["Aujourd'hui", "Demain", new Date(days[2] + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long" })];
    const g = new Date(today + "T12:00:00").getDay(); if (g === 0 || g === 6) labs[1] = new Date(days[1] + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long" });
    // v489 : le jour en grand chiffre, aujourd'hui sur un fond plus soutenu, une icône par type d'événement
    return sec("journee", "La journée", S.production.ring, <><Head title="La journée" sub="bancs, arrivées, départs, visites et enlèvements" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>{days.map((d, i) => { const L = dayItems(d), n = z === "xl" ? 6 : 4, dd = new Date(d + "T12:00:00");
        // v726 (Encre, point D) : trois colonnes séparées par un filet, aujourd'hui marqué d'un point sous le quantième
        return <div key={d} style={{ padding: i === 0 ? "4px 12px 6px 0" : "4px 12px 6px", display: "flex", flexDirection: "column", gap: 8, minWidth: 0, borderLeft: i === 0 ? "none" : "1px solid " + T.line }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <span style={{ position: "relative", fontFamily: T.fontDisplay, fontSize: 28, lineHeight: 1, fontWeight: 400, letterSpacing: "-0.02em", color: i === 0 ? T.ink900 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{dd.getDate()}{i === 0 && <i aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: -7, width: 5, height: 5, marginLeft: -2.5, borderRadius: 99, background: T.accent }} />}</span>
            <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.2 }}><span style={{ fontSize: 12, fontWeight: 600, color: i === 0 ? T.ink900 : T.ink700, textTransform: "capitalize", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{labs[i]}</span>
              <span style={{ fontSize: 12, color: T.ink500 }}>{L.length ? L.length + " événement" + (L.length > 1 ? "s" : "") : "rien de prévu"}</span></span></div>
          {L.slice(0, n).map(x => <button key={x.k} type="button" onClick={() => onOpenPj && onOpenPj(x.pj)} aria-label={x.l + " " + x.pj} className="enogia-homeline"
            style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px 6px", padding: "3px 4px", margin: "0 -4px", borderRadius: 8, minHeight: 24 }}>
            <PjPlate pj={x.pj} /><span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, color: x.tone.ink || T.ink700, whiteSpace: "nowrap" }}><NavIcon name={DAY_IC[x.l] || "calendar"} size={13} />{x.l}</span></button>)}
          {L.length > n && <span style={{ fontSize: 12, color: T.ink500 }}>+ {L.length - n} autre{L.length - n > 1 ? "s" : ""}</span>}</div>; })}</div></>); } };
  W.equipe = { label: "Au banc et cette semaine", span: 6, sizes: ["m", "xl"], only: () => !!testsDoc, render: () => { const TS = testersOf(testsDoc), wEnd = addD(w0, 6);
    const L = TS.map(t => { const mine = open.filter(r => r.tests && planOf(testsDoc, r.pj).assign.some(a => a.tid === t.id)), eff = r => effRange(planOf(testsDoc, r.pj).assign.find(a => a.tid === t.id), r);
      const now = mine.find(r => { const e = eff(r); return e.from <= today && e.to >= today; }), next = mine.filter(r => eff(r).from > today && eff(r).from <= wEnd).sort((a, b) => eff(a).from.localeCompare(eff(b).from))[0];
      return { t, now, next, e: now ? eff(now) : next ? eff(next) : null }; }).sort((a, b) => (!!b.now - !!a.now) || (!!b.next - !!a.next));
    // v491 : une tuile par testeur — au banc : plaque, barre test par test et « jour N / M » ; sinon la prochaine arrivée ou « libre »
    return sec("equipe", "Au banc et cette semaine", S.tests.ring, <><Head title="Au banc et cette semaine" sub={nowTest.length + " machine" + (nowTest.length > 1 ? "s" : "") + " au banc aujourd'hui"} count={L.filter(x => x.now).length} />
      {L.length === 0 ? empty("manager", "Aucun testeur enregistré", "Les testeurs se règlent dans la page Tests.") : <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{L.slice(0, 6).map(({ t, now, next, e }) => { const r = now || next, q = r ? prog(r) : null;
        return <div key={t.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, minHeight: 48, minWidth: 0, padding: "6px 10px", borderRadius: 12, background: now ? T.surfaceAlt : "transparent", boxShadow: now ? "none" : "inset 0 0 0 1px " + T.line }}>
          <Face name={t.name} size={30} /><span style={{ display: "flex", flexDirection: "column", width: 112, flexShrink: 0, minWidth: 0 }}><b style={{ fontWeight: 500, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</b>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: now ? T.ink900 : T.ink500 }}><i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 99, background: now ? T.amber500 : next ? T.ink300 : T.emerald600 }} />{now ? "au banc" : next ? "arrive le " + fmtD(e.from) : "libre"}</span></span>
          {r ? <><button type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj} style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={r.pj} /></button>
            {now ? <><span aria-hidden="true" style={{ flex: 1, minWidth: 40, display: "flex", gap: 2, height: 8 }}>{Array.from({ length: Math.max(1, (q && q.total) || 1) }, (_, k) => <i key={k} style={{ flex: 1, borderRadius: 2, background: q && k < q.done - (q.ko || 0) ? T.emerald600 : q && k < q.done ? T.red500 : T.card }} />)}</span>
              <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{q ? q.done + " / " + q.total + " tests" : ""} · j {workDays(e.from, today)} / {workDays(e.from, e.to)}</span></>
              : <span style={{ fontSize: 12, color: T.ink500, marginLeft: "auto" }}>{nomOf(r) || ""}</span>}</>
            : <span style={{ fontSize: 12, color: T.ink500, marginLeft: "auto" }}>rien de prévu cette semaine</span>}</div>; })}</div>}</>); } };
  W.surveiller = { label: "À surveiller", span: 6, sizes: ["m", "xl"], render: z => { const lateM = open.filter(r => r.drift > 0).sort((a, b) => b.drift - a.drift);
    const waitT = transportList(transports, role === "cdp" ? scope : null).open.filter(x => stepOf(x.status).tone === "bad");
    const items = [...lateM.map(r => ({ k: "l" + r.pj, who: (chefsOf(getPjMeta(r.pj, r)).filter(c => c && c !== "—")[0]) || "", pj: r.pj, d: r.drift, txt: "sur l'initial · " + ((ETAT_META[r.etat] || {}).label || r.etat), bad: r.drift > 10 })),
      ...waitT.map(x => ({ k: "x" + x.id, who: x.demandeur || "Logistique", pj: x.pj, txt: "transport : infos demandées", bad: true, url: x.url }))];
    // v489 : l'écart en tête de ligne, en grand (rouge au-delà de 10 jours, orange sinon) ; la personne à droite
    return sec("surveiller", "À surveiller", T.red600, <><Head title="À surveiller" sub="retards sur l'initial et transports en attente" count={items.length} />
      {items.length === 0 ? empty("check", "Rien à surveiller", "Aucune machine en retard sur l'initial, aucun transport en attente.") : items.slice(0, z === "xl" ? 8 : 5).map(x =>
        <LeadRow key={x.k} onClick={() => (x.url ? window.open(x.url, "_blank", "noopener") : onOpenPj && onOpenPj(x.pj))} pj={x.pj} main={x.txt}
          lead={<LeadChip tone={x.bad ? "bad" : "warn"}>{x.d ? <>+{x.d}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></> : <NavIcon name="truck" size={18} />}</LeadChip>}
          right={x.who && <><span className="enogia-hide-phone" style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{x.who}</span><Face name={x.who} size={24} /></>} />)}</>); } };
  // v426 (demandé : « l'export de l'avancement doit être juste un bouton pour le DAF, sur sa page d'accueil »)
  W.avExport = { label: "Avancement des projets (Excel)", span: 3, sizes: ["s", "m"], only: () => !!(adv && adv.rows && adv.rows.length), render: () => {
    const n = adv.rows.length, avg = Math.round(adv.rows.reduce((s, x) => s + x.pct, 0) / Math.max(1, n));
    // v494 : en-tête de cadran, anneau de l'avancement moyen, bouton d'export en bas
    return sec("avExport", "Avancement des projets", S.depart.ring, <div style={{ display: "flex", flexDirection: "column", gap: 10, height: "100%" }}>
      <Head title="Avancement des projets" sub="export Excel" />
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Ring p={avg / 100} color={S.depart.solid} size={64} label={avg + " %"} /><span style={{ fontSize: 13, color: T.ink700 }}>moyenne de {n} machine{n > 1 ? "s" : ""}</span></div>
      <button type="button" onClick={() => exportAdvanceXlsx(adv.rows)} style={{ ...btn("pri", "md"), marginTop: "auto", alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 8 }}><NavIcon name="download" size={16} />Exporter (Excel)</button>
    </div>); } };
  W.alertes = { label: "Alertes", span: 8, render: () => { const bigLate = late.filter(r => r.drift > 10);
    return sec("alertes", "Alertes", A.orange.ring, <><Head title="Alertes" sub="dérives de plus de 10 j" count={bigLate.length} />
      {bigLate.length === 0 ? empty("check", "Aucune alerte", "Pas de grosse dérive.") : bigLate.slice(0, 6).map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<LeadChip tone="bad">+{r.drift}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip>} main={nomOf(r) || ""} right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>départ {fmtD(r.depart)}</span>} />)}</>); } };
  // directeur de production turbines
  const ptOnly = () => !!pt;
  const ptOpen = () => more("Ouvrir Production turbines", () => onGo && onGo("prodturb"));
  W.ptReady = { label: "Turbines prêtes", span: 3, only: ptOnly, render: () => sec("ptReady", "Turbines prêtes", S.depart.ring, <><Head title="Turbines prêtes" count={pt.ready.length} />
    {pt.ready.length === 0 ? empty("inbox", "Aucune turbine prête", "") : pt.ready.slice(0, 6).map(t => <LeadRow key={t.id} onClick={() => onGo && onGo("prodturb")} lead={<IconChip icon="check" tone="ok" />} main={<b style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.ink900 }}>{t.num}</b>} right={<span style={{ fontSize: 12, color: t.roue ? T.ink500 : T.amber600, whiteSpace: "nowrap" }}>{t.roue ? "roue " + t.roue : "roue à renseigner"}</span>} />)}</>) };
  W.ptNoWheel = { label: "Testées sans roue", span: 3, only: ptOnly, render: () => sec("ptNoWheel", "Testées sans roue", T.ink500, <><Head title="Testées sans roue" count={pt.noWheel.length} />
    {pt.noWheel.length === 0 ? empty("check", "Aucune en stock sans roue", "") : pt.noWheel.slice(0, 6).map(t => <LeadRow key={t.id} onClick={() => onGo && onGo("prodturb")} lead={t.since ? <DateChip d={t.since} /> : <IconChip icon="gauge" />} main={<b style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.ink900 }}>{t.num}</b>} right={<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{t.since ? "en stock depuis le " + fmtD(t.since) : "en stock"}</span>} />)}</>) };
  W.ptPieces = { label: "Pièces à suivre", span: 6, only: ptOnly, render: () => { const L = Object.values(pt.S.pieces).filter(p => p.statut === "nc" || (p.statut === "appro" && p.dateLiv && p.dateLiv < today) || p.statut === "cq").sort((a, b) => (a.statut === "nc" ? 0 : 1) - (b.statut === "nc" ? 0 : 1));
    return sec("ptPieces", "Pièces à suivre", A.orange.ring, <><Head title="Pièces à suivre" sub="NC, contrôle, livraisons en retard" count={L.length} />
      {L.length === 0 ? empty("check", "Rien à suivre", "") : L.slice(0, 5).map(p => <LeadRow key={p.id} onClick={() => onGo && onGo("prodturb")} lead={<LeadChip tone={p.statut === "nc" ? "bad" : p.statut === "cq" ? "" : "warn"}><span style={{ fontSize: 13 }}>{p.statut === "nc" ? "NC" : p.statut === "cq" ? "CQ" : "Appro"}</span></LeadChip>}
        main={(p.designation || "") + (p.turbine ? " · " + p.turbine : "") + (p.statut === "nc" && p.motif ? " · " + p.motif : "")} right={p.statut === "appro" ? <span style={{ color: T.red600, fontSize: 12, fontWeight: 500, whiteSpace: "nowrap" }}>livraison {fmtD(p.dateLiv)}</span> : <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{p.statut === "nc" ? "non-conformité" : "contrôle"}</span>} />)}
      {ptOpen()}</>); } };
  W.ptDates = { label: "Dates prévisionnelles des turbines", span: 12, only: ptOnly, render: () => { const L = pt.upcoming.slice(0, 6); const Hd = Math.min(120, Math.ceil(Math.max(10, ...L.map(u => u.s.end ?? 0))) + 2); const pct = x => Math.max(0, Math.min(100, x / Hd * 100));
    const col = ph => ({ carter: S.production.solid, assy: S.finProd.solid, tests: S.tests.solid })[ph] || T.ink300;
    return sec("ptDates", "Dates prévisionnelles des turbines", S.production.ring, <><Head title="Dates prévisionnelles" sub="prochaines turbines, jours ouvrés" count={pt.upcoming.length} />
      {L.length === 0 ? empty("inbox", "Aucune turbine en cours", "") : L.map(({ t, s }) => <div key={t.id} style={{ display: "flex", gap: 10, minHeight: 36, alignItems: "center", fontSize: FZ.sm }}>
        <b style={{ fontFamily: T.fontMono, width: 64, flex: "none" }}>{t.num}</b>
        <div style={{ flex: 1, position: "relative", height: 14, background: T.surfaceAlt, borderRadius: 7 }}>{(s.segs || []).map((g, j) => <i key={j} className="e-seg" style={{ position: "absolute", top: 0, bottom: 0, left: pct(g.from) + "%", width: (g.to === null ? 100 - pct(g.from) : pct(g.to) - pct(g.from)) + "%", borderRadius: 7, background: g.ph === "wait" ? "repeating-linear-gradient(135deg," + A.orange.ring + " 0 3px,transparent 3px 7px)" : g.ph === "missing" ? "repeating-linear-gradient(135deg," + A.red.ring + " 0 3px,transparent 3px 7px)" : col(g.ph) }} />)}</div>
        <span style={{ width: 110, textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 600, color: s.missing ? T.red500 : s.noRoue ? T.amber600 : T.ink700 }}>{s.missing ? "arbre manquant" : s.noRoue ? "roue à attribuer" : s.end != null ? pt.offDate(s.end).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "numeric" }) : "—"}</span></div>)}
      {ptOpen()}</>); } };
  const stockList = (id, label, list, val, sub) => sec(id, label, S.arrivee.ring, <><Head title={label} count={list.reduce((a, r) => a + val(r), 0)} />
    {list.length === 0 ? empty("inbox", "Aucune référence", "") : list.map(r => { const n = val(r); return <div key={r.id} style={{ display: "flex", gap: 10, minHeight: 44, alignItems: "center", padding: 4, fontSize: FZ.sm }}><LeadChip tone={n ? "" : "warn"}>{n}</LeadChip><span style={{ flex: 1, minWidth: 0 }}><b style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600 }}>{r.ref}</b>{sub ? <span style={grey}>{sub(r)}</span> : null}</span>{!n && <span style={{ fontSize: 12, color: T.amber600 }}>rupture</span>}</div>; })}</>);
  W.ptRoues = { label: "Roues équilibrées", span: 6, only: ptOnly, render: () => stockList("ptRoues", "Roues équilibrées", Object.values(pt.S.roues), r => +r.qte || 0) };
  W.ptInj = { label: "Injecteurs", span: 6, only: ptOnly, render: () => stockList("ptInj", "Injecteurs", Object.values(pt.S.injecteurs), r => (+r.qte || 0) + (r.variantes || []).reduce((a, v) => a + (+v.qte || 0), 0), r => " · " + (+r.qte || 0) + " vierge" + ((+r.qte || 0) > 1 ? "s" : "")) };

  // v235 (demandé : « mettre à dispo plus de cadrans ») : cadrans en lecture seule, utiles à tout le monde
  // v434 (audit, D1) : widgets du SAV / MES et des Achats — seulement si la personne a accès à la page (document reçu)
  // v493 : ligne SAV / Achats = LeadRow (repère en tête, plaque ou n° de commande, texte, valeur à droite) ; un appui ouvre la page concernée
  const line = (k, lead, id, b, c, bad, go) => <LeadRow key={k} lead={lead} pj={/^PJ/i.test(String(id || "")) ? id : null} onClick={go}
    main={<>{!/^PJ/i.test(String(id || "")) && id ? <b style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 600, color: T.ink900, marginRight: 6 }}>{id}</b> : null}{b}</>}
    right={c ? <span style={{ fontSize: 12, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: bad ? T.red600 : T.ink500, fontWeight: bad ? 600 : 400 }}>{c}</span> : null} />;
  const goSav = () => onGo && onGo("sav"), goAch = () => onGo && onGo("achats");
  const daysTo = d => Math.round((new Date(dIso(d) + "T00:00:00") - new Date(today + "T00:00:00")) / 864e5);
  W.savTickets = { label: "Tickets SAV ouverts", span: 6, only: () => !!savDoc, render: z => { const L = Object.entries((savDoc && savDoc.tickets) || {}).filter(([, t]) => t && !savClosed(t)).map(([id, t]) => ({ id, t, age: t.date ? -daysTo(t.date) : 0 })).sort((a, b) => (isHighPrio(a.t) ? 0 : 1) - (isHighPrio(b.t) ? 0 : 1) || b.age - a.age);
    return sec("savTickets", "Tickets SAV ouverts", S.depart.ring, <><Head title="Tickets SAV ouverts" sub={L.filter(x => isHighPrio(x.t)).length + " en P1 ou P2"} count={L.length} />
      {L.length === 0 ? empty("check", "Aucun ticket ouvert", "") : L.slice(0, z === "xl" ? 8 : 5).map(x => line(x.id, <LeadChip tone={x.age > 30 ? "bad" : isHighPrio(x.t) ? "warn" : ""} col>{x.age}<span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 500 }}>jours</span></LeadChip>, x.t.pj || "—", (isHighPrio(x.t) ? prioOf(x.t) + " · " : "") + (x.t.det || ""), "", false, goSav))}</>); } };
  W.savInters = { label: "Interventions à venir", span: 6, only: () => !!savDoc, render: z => { const I = Object.entries((savDoc && savDoc.inters) || {}).filter(([, x]) => x && x.st !== "Annulée"), next = I.filter(([, x]) => dIso(x.a) && dIso(x.b || x.a) >= today).sort((a, b) => dIso(a[1].a).localeCompare(dIso(b[1].a))), todo = I.filter(([, x]) => !dIso(x.a) || x.st === "À planifier").length;
    return sec("savInters", "Interventions à venir", S.tests.ring, <><Head title="Interventions à venir" sub={todo ? todo + " à planifier" : "sur site"} count={next.length} />
      {next.length === 0 ? empty("check", "Aucune intervention datée", todo ? todo + " à planifier" : "") : next.slice(0, z === "xl" ? 8 : 5).map(([id, x]) => line(id, <DateChip d={x.a} tone={dIso(x.a) <= today ? "ink" : ""} />, x.pj || "—", x.obj || "", x.resp ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{x.resp}<Face name={x.resp} size={24} /></span> : "", false, goSav))}</>); } };
  W.savAsk = { label: "Demandes des chefs de projet", span: 6, only: () => !!savDem, render: () => { const L = Object.entries((savDem && savDem.items) || {}).filter(([, d]) => d && d.st === "attente").sort((a, b) => String(a[1].date || "").localeCompare(String(b[1].date || "")));
    return sec("savAsk", "Demandes des chefs de projet", T.amber500, <><Head title="Demandes des chefs de projet" sub="en attente de réponse" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune demande en attente", "") : L.slice(0, 5).map(([id, d]) => line(id, d.by ? <span style={{ width: 58, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}><Face name={d.by} size={34} /></span> : <IconChip icon="comments" />, d.pj || "—", (d.obj || "") + (d.by ? " · " + d.by : ""), d.date ? fmtD(d.date) : "", false, goSav))}</>); } };
  const poOpen = () => Object.entries((achatsDoc && achatsDoc.po) || {}).filter(([, p]) => p && !p.annule && p.statut !== "livre" && p.dateLivraison).map(([id, p]) => ({ id, p, d: daysTo(p.dateLivraison) }));
  W.poLate = { label: "Commandes en retard", span: 6, only: () => !!achatsDoc, render: z => { const L = poOpen().filter(x => x.d < 0).sort((a, b) => a.d - b.d);
    return sec("poLate", "Commandes en retard", T.red500, <><Head title="Commandes en retard" sub="livraison prévue dépassée" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune commande en retard", "") : L.slice(0, z === "xl" ? 8 : 5).map(x => line(x.id, <LeadChip tone={-x.d > 10 ? "bad" : "warn"}>+{-x.d}<span style={{ fontSize: 12, fontWeight: 500 }}>j</span></LeadChip>, x.p.numero || "PO", x.p.fournisseur || x.p.nomFournisseur || "", "prévue le " + fmtD(x.p.dateLivraison), false, goAch))}</>); } };
  // v543 : ORC à faire livrer à l'atelier d'après l'ordo, avec « Pris en compte » (src/livAtelier.js)
  W.livAtelier = { label: "SKID ORC à faire livrer à l'atelier", span: 6, sizes: ["m", "s", "xl"], only: () => !!achatsDoc, render: z => sec("livAtelier", "SKID ORC à faire livrer à l'atelier", S.arrivee.ring, <><Head title="SKID ORC à faire livrer à l'atelier" sub="arrivées à l'atelier au planning, 6 prochaines semaines" />
    <LivAtelierBody rows={rows} achatsDoc={achatsDoc} achatsApi={achatsApi} who={myName} z={z} onOpenPj={onOpenPj} onGo={onGo} /></>) };
  W.poSoon = { label: "Livraisons attendues", span: 6, only: () => !!achatsDoc, render: z => { const L = poOpen().filter(x => x.d >= 0 && x.d <= 14).sort((a, b) => a.d - b.d);
    return sec("poSoon", "Livraisons attendues", S.arrivee.ring, <><Head title="Livraisons attendues" sub="14 prochains jours" count={L.length} />
      {L.length === 0 ? empty("inbox", "Aucune livraison sous 14 jours", "") : L.slice(0, z === "xl" ? 8 : 5).map(x => line(x.id, <DateChip d={x.p.dateLivraison} tone={x.d === 0 ? "ink" : ""} />, x.p.numero || "PO", x.p.fournisseur || x.p.nomFournisseur || "", x.d === 0 ? "aujourd'hui" : "dans " + x.d + " j", false, goAch))}</>); } };
  W.shipped = { label: "Dernières expédiées", span: 6, render: () => { const L = rows.filter(r => r.etat === "SHIPPED" && dIso(r.depart) && dIso(r.depart) <= today).sort((a, b) => dIso(b.depart).localeCompare(dIso(a.depart))).slice(0, 6);
    return sec("shipped", "Dernières expédiées", S.depart.ring, <><Head title="Dernières expédiées" count={L.length} />
      {L.length === 0 ? empty("inbox", "Aucune machine expédiée", "") : L.map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<DateChip d={r.depart} tone="ok" />} main={nomOf(r) || r.gamme || ""} right={<span style={{ fontSize: 12, color: (Number(r.drift) || 0) > 0 ? T.amber600 : T.emerald600, whiteSpace: "nowrap" }}>{(Number(r.drift) || 0) > 0 ? "+" + r.drift + " j" : "à l'heure"}</span>} />)}</>); } };
  W.visites = { label: "Visites client / NOBO", span: 6, render: () => { const f = [];
    open.forEach(r => { const pd = presenceDates(r.clientPresence); [["client", "Client"], ["nobo", "NOBO"]].forEach(([k, l]) => { if (pd[k] === undefined) return; const d = dIso(pd[k]); if (d && d >= today) f.push({ r, l, d }); }); });
    f.sort((a, b) => a.d.localeCompare(b.d));
    return sec("visites", "Visites client / NOBO", S.arrivee.ring, <><Head title="Visites client / NOBO" sub="à venir, toutes machines" count={f.length} />
      {f.length === 0 ? empty("check", "Aucune visite prévue", "") : f.slice(0, 6).map(x => <LeadRow key={x.r.pj + x.l} pj={x.r.pj} onClick={() => onOpenPj && onOpenPj(x.r.pj)} lead={<DateChip d={x.d} tone={x.d === today ? "ink" : ""} />} main={nomOf(x.r) || ""} right={<Pill tone={S.arrivee}>{x.l}</Pill>} />)}</>); } };
  W.benchWeek = { label: "Au banc cette semaine", span: 6, render: () => { const L = open.filter(r => r.tests && tEnd(r) >= w0 && tStart(r) <= weekEnd).sort((a, b) => tStart(a).localeCompare(tStart(b)));
    return sec("benchWeek", "Au banc cette semaine", S.tests.ring, <><Head title="Au banc cette semaine" sub={"du " + fmtD(w0) + " au " + fmtD(addD(w0, 4))} count={L.length} />
      {L.length === 0 ? empty("check", "Aucune machine au banc cette semaine", "") : L.slice(0, 6).map(r => <LeadRow key={r.pj} pj={r.pj} onClick={() => onOpenPj && onOpenPj(r.pj)} lead={<DateChip d={tStart(r)} tone={tStart(r) <= today && tEnd(r) >= today ? "ink" : ""} />} main={nomOf(r) || r.gamme || ""} right={<>{presenceOf(r)}<span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>jusqu'au {fmtDay(tEnd(r))}</span></>} />)}
      {testsDoc && more("Ouvrir les tests", () => onGo && onGo("tests"))}</>); } };
  W.etats = { label: "Machines par état", span: 6, render: () => { const n = {}; open.forEach(r => { n[r.etat] = (n[r.etat] || 0) + 1; });
    const L = Object.entries(n).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...L.map(x => x[1]));
    return sec("etats", "Machines par état", S.production.ring, <><Head title="Machines par état" sub="hors expédiées" count={open.length} />
      {L.length === 0 ? empty("inbox", "Aucune machine", "") : L.slice(0, 8).map(([k, c]) => { const m = ETAT_META[k] || {}; return (
        <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,150px) 1fr 32px", gap: 8, alignItems: "center", minHeight: 26, fontSize: FZ.sm }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: T.ink700 }}>{m.label || k}</span>{bar(c / max * 100, m.bar || T.ink300)}
          <b style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{c}</b></div>); })}</>); } };
  W.depMois = { label: "Départs par mois", span: 6, render: () => { const m0 = new Date(today + "T12:00:00"); const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(m0.getFullYear(), m0.getMonth() + i, 1); return { k: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), l: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "") }; });
    months.forEach(m => { m.n = open.filter(r => dIso(r.depart).slice(0, 7) === m.k).length; }); const max = Math.max(1, ...months.map(m => m.n));
    return sec("depMois", "Départs par mois", S.depart.ring, <><Head title="Départs par mois" sub="6 prochains mois" count={months.reduce((a, m) => a + m.n, 0)} />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 110, marginTop: 8 }}>
        {months.map(m => <div key={m.k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
          <span style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{m.n}</span>
          <div className="enogia-bar-fill" style={{ width: "100%", maxWidth: 44, height: Math.max(2, Math.round(70 * m.n / max)), background: S.depart.solid }} />
          <span style={grey}>{m.l}</span></div>)}
      </div></>); } };
  W.fermetures = { label: "Fermetures à venir", span: 4, render: () => { const L = (closurePeriods || []).filter(p => p && p.start && dIso(p.end || p.start) >= today).sort((a, b) => dIso(a.start).localeCompare(dIso(b.start))).slice(0, 5);
    return sec("fermetures", "Fermetures à venir", T.ink500, <><Head title="Fermetures à venir" sub="jours sans atelier" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune fermeture prévue", "") : L.map((p, i) => { const a = dIso(p.start), b = dIso(p.end || p.start); return (
        <div key={a + i} style={{ display: "flex", gap: 10, minHeight: 44, alignItems: "center", padding: 4, fontSize: FZ.sm }}><DateChip d={a} />
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.label || "Fermeture"}</span>
          <span style={{ ...grey, fontVariantNumeric: "tabular-nums" }}>{a === b ? fmtDay(a) : fmtD(a) + " → " + fmtD(b)}</span></div>); })}</>); } };
  W.raccourcis = { label: "Raccourcis", span: 4, render: () => sec("raccourcis", "Raccourcis", H.brand, <><Head title="Raccourcis" sub="pages du site" />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 6, marginTop: 6 }}>
      {[["table", "Liste", "list"], ["gantt", "Gantt", "gantt"], ["calendar", "Calendrier", "calendar"], ["tests", "Tests", "check"], ["comments", "Commentaires", "comments"], ["changes", "Modifications", "changes"]].map(([v, l, ic]) =>
        <button key={v} type="button" onClick={() => onGo && onGo(v)} style={{ ...btn("sec", "md"), justifyContent: "flex-start" }}><NavIcon name={ic} size={16} />{l}</button>)}
    </div></>) };

  // v352 (direction frontend-design, A) : la ligne d'atelier — les sept postes reliés, chaque machine posée sur son poste
  // (plaque à liseré de la couleur de l'état), retard sur l'initial écrit dessous ; expédiées des 30 derniers jours seulement.
  W.ligne = { label: "Ligne d'atelier", span: 12, render: () => {
    const since = addD(today, -30);
    const L = rows.filter(r => r.etat !== "A_DEFINIR" && (r.etat !== "SHIPPED" || (dIso(r.depart) && dIso(r.depart) >= since)));
    const by = LINE_STATIONS.map(() => []); L.forEach(r => by[stationOf(r.etat)].push(r));
    by.forEach(l => l.sort((a, b) => (dIso(a.depart) || "9").localeCompare(dIso(b.depart) || "9")));
    const MAX = 4;
    return sec("ligne", "Ligne d'atelier", S.production.ring, <><Head title="Ligne d'atelier" sub="où sont les machines, de la commande à l'expédition" count={L.length} />
      <div style={{ overflowX: "auto", marginTop: 6 }}>
        <ol aria-label="Postes de l'atelier" style={{ listStyle: "none", margin: 0, padding: "0 0 4px", display: "grid", gridTemplateColumns: "repeat(7, minmax(104px, 1fr))", position: "relative", minWidth: 728 }}>
          <span aria-hidden="true" style={{ position: "absolute", left: "7%", right: "7%", top: 31, height: 6, borderRadius: 999, background: T.line }} />
          {LINE_STATIONS.map((st, i) => { const list = by[i], c = etatBar(st.etats[0]); return (
            <li key={st.id} aria-label={st.label + " : " + list.length + " machine" + (list.length > 1 ? "s" : "")} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, minWidth: 0, padding: "0 4px" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500, minHeight: 18, textAlign: "center" }}>{st.label}</span>
              <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: "50%", background: T.card, border: "4px solid " + c, position: "relative", zIndex: 1, boxSizing: "border-box" }} />
              <b style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, lineHeight: 1, color: list.length ? T.ink900 : T.ink300 }}>{list.length}</b>
              <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                {list.slice(0, MAX).map(r => <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} title={(nomOf(r) || r.pj) + (r.drift > 0 ? " · +" + r.drift + " j sur l'initial" : "")} aria-label={"Ouvrir " + r.pj + (r.drift > 0 ? ", " + r.drift + " jours de retard sur l'initial" : "")}
                  style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                  <PjPlate pj={r.pj} style={{ boxShadow: "inset 3px 0 0 " + etatBar(r.etat) }} />
                  {r.drift > 0 && <span style={{ fontSize: 12, fontWeight: 500, color: T.red600 }}>+{r.drift} j</span>}
                </button>)}
                {list.length > MAX && <button type="button" onClick={() => onGo && onGo("table")} style={{ border: "none", background: "transparent", color: T.accentInk, fontSize: 12, fontWeight: 500, cursor: "pointer", minHeight: 24 }}>+ {list.length - MAX} autre{list.length - MAX > 1 ? "s" : ""}</button>}
              </span>
            </li>); })}
        </ol>
      </div></>); } };
  // v352 (direction frontend-design, C) : la fiche suiveuse de chaque machine en cours — liseré de la couleur de l'état, les sept
  // postes en barrettes (fait / en cours / à venir), départ et retard sur l'initial ; triées par départ.
  W.suiveuses = { label: "Fiches suiveuses", span: 12, render: () => {
    const L = open.filter(r => r.etat !== "A_DEFINIR").slice().sort((a, b) => (dIso(a.depart) || "9").localeCompare(dIso(b.depart) || "9"));
    const MAX = 9;
    return sec("suiveuses", "Fiches suiveuses", S.production.ring, <><Head title="Fiches suiveuses" sub="les machines en cours, par date de départ" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune machine en cours", "") : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10, marginTop: 6 }}>
        {L.slice(0, MAX).map(r => { const c = etatBar(r.etat), cur = stationOf(r.etat), m = ETAT_META[r.etat] || {}; return (
          <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj + ", " + (m.label || r.etat) + ", départ " + fmtD(r.depart)}
            style={{ textAlign: "left", cursor: "pointer", border: "1px solid " + T.line, borderRadius: "4px 12px 12px 4px", background: T.card, boxShadow: "inset 6px 0 0 " + c, padding: "10px 12px 10px 16px", fontFamily: T.font, color: T.ink900, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} /><span style={{ marginLeft: "auto", fontSize: 12, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.label || r.etat}</span></span>
            <span style={{ fontSize: 13, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nomOf(r) || r.gamme || ""}</span>
            <span aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
              {LINE_STATIONS.map((st, i) => <i key={st.id} title={st.label} style={{ height: 8, borderRadius: 2, background: i <= cur ? c : T.surfaceAlt, boxShadow: i === cur ? "0 0 0 2px " + T.card + ", 0 0 0 3px " + c : "none" }} />)}
            </span>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.ink500 }}><span>Départ</span><b style={{ fontWeight: 600, color: r.drift > 0 ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{fmtD(r.depart)}{r.drift > 0 ? " · +" + r.drift + " j" : ""}</b></span>
          </button>); })}
      </div>}
      {L.length > MAX && more("Voir les " + L.length + " machines dans la Liste", () => onGo && onGo("table"))}</>); } };

  // v353 (demandé : « plus de modèles de cadrans ») : sept cadrans de plus, inactifs par défaut
  const countBy = (list, keyOf) => { const m = new Map(); list.forEach(r => { const ks = [].concat(keyOf(r) || []); (ks.length ? ks : ["—"]).forEach(k => m.set(k, (m.get(k) || 0) + 1)); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const barList = (id, title, sub, color, L, labelEl) => { const max = Math.max(1, ...L.map(x => x[1])); return sec(id, title, color, <><Head title={title} sub={sub} count={L.reduce((a, x) => a + x[1], 0)} />
    {L.length === 0 ? empty("inbox", "Aucune machine", "") : L.slice(0, 8).map(([k, c]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,160px) 1fr 32px", gap: 8, alignItems: "center", minHeight: 28, fontSize: FZ.sm }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: T.ink700 }}>{labelEl ? labelEl(k) : k}</span>{bar(c / max * 100, color)}
      <b style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>{c}</b></div>)}</>); };
  const upcoming = (field, days) => { const end = addD(today, days); return open.filter(r => dIso(r[field]) && dIso(r[field]) >= today && dIso(r[field]) <= end).sort((a, b) => dIso(a[field]).localeCompare(dIso(b[field]))); };
  const jIn = d => { const n = Math.round((new Date(d + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5); return n <= 0 ? "aujourd'hui" : "J-" + n; };
  // tableau des départs : compte à rebours en grand (direction B de la maquette v352)
  W.depBoard = { label: "Tableau des départs", span: 8, render: () => { const L = upcoming("depart", 60).slice(0, 6);
    return sec("depBoard", "Tableau des départs", S.depart.ring, <><Head title="Tableau des départs" sub="les 60 prochains jours" count={L.length} />
      {L.length === 0 ? empty("check", "Aucun départ dans les 60 jours", "") : L.map((r, i) => { const m = ETAT_META[r.etat] || {}; return (
        <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} style={{ display: "grid", gridTemplateColumns: "92px auto minmax(0,1fr) auto", gap: 12, alignItems: "center", width: "100%", minHeight: 44, border: "none", borderTop: i ? "1px solid " + T.line : "none", background: "transparent", padding: "4px 0", cursor: "pointer", fontFamily: T.font, textAlign: "left", color: T.ink900 }}>
          <b style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: r.drift > 0 ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{jIn(dIso(r.depart))}</b>
          <PjPlate pj={r.pj} style={{ boxShadow: "inset 3px 0 0 " + (m.bar || T.ink300) }} />
          <span style={{ fontSize: FZ.sm, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nomOf(r) || r.gamme || ""} · {m.label || r.etat}</span>
          <span style={{ fontSize: 13, fontWeight: 500, color: r.drift > 0 ? T.red600 : T.ink500, whiteSpace: "nowrap" }}>{r.drift > 0 ? "+" + r.drift + " j" : "à l'heure"}</span>
        </button>); })}</>); } };
  // écart au planning initial : combien en avance, à l'heure, en retard
  W.ecarts = { label: "Écarts au planning initial", span: 4, render: () => { const L = open.filter(r => r.drift != null);
    const g = [["En avance", L.filter(r => r.drift < 0).length, T.emerald600], ["À l'heure", L.filter(r => r.drift === 0).length, T.ink500], ["1 à 10 j de retard", L.filter(r => r.drift > 0 && r.drift <= 10).length, T.amber600], ["Plus de 10 j", L.filter(r => r.drift > 10).length, T.red600]];
    const max = Math.max(1, ...g.map(x => x[1]));
    return sec("ecarts", "Écarts au planning initial", A.orange ? A.orange.ink || S.production.ring : S.production.ring, <><Head title="Écarts au planning initial" sub="départ, machines en cours" count={L.length} />
      {g.map(([l, c, col]) => <div key={l} style={{ display: "grid", gridTemplateColumns: "minmax(0,140px) 1fr 32px", gap: 8, alignItems: "center", minHeight: 28, fontSize: FZ.sm }}>
        <span style={{ color: T.ink700 }}>{l}</span>{bar(c / max * 100, col)}<b style={{ textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{c}</b></div>)}</>); } };
  W.parChef = { label: "Machines par chef de projet", span: 4, render: () => barList("parChef", "Machines par chef de projet", "machines en cours", S.production.ring, countBy(open, r => chefsOf(getPjMeta(r.pj, r)))) };
  W.parPays = { label: "Machines par pays", span: 4, render: () => barList("parPays", "Machines par pays", "machines en cours", S.arrivee.ring, countBy(open, r => getPjMeta(r.pj, r).pays || "—"), k => <><CountryFlag pays={k} size={13} />{k}</>) };
  W.parGamme = { label: "Machines par gamme", span: 4, render: () => barList("parGamme", "Machines par gamme", "machines en cours", S.tests.ring, countBy(open, r => r.gamme || "—")) };
  W.finProd = { label: "Fins de production à venir", span: 6, render: () => { const L = upcoming("finProd", 30);
    return sec("finProd", "Fins de production à venir", S.finProd.ring, <><Head title="Fins de production à venir" sub="les 30 prochains jours" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune fin de production dans les 30 jours", "") : L.slice(0, 6).map((r, i) => <Row key={r.pj} first={i === 0} pj={r.pj} main={nomOf(r) || r.gamme || ""} right={fmtD(r.finProd)} />)}</>); } };
  W.arrivees30 = { label: "Prochaines arrivées", span: 6, render: () => { const L = upcoming("arrivee", 45);
    return sec("arrivees30", "Prochaines arrivées", S.arrivee.ring, <><Head title="Prochaines arrivées" sub="machines qui arrivent à l'atelier, 45 jours" count={L.length} />
      {L.length === 0 ? empty("check", "Aucune arrivée prévue", "") : L.slice(0, 6).map((r, i) => <Row key={r.pj} first={i === 0} pj={r.pj} main={nomOf(r) || r.gamme || ""} right={fmtD(r.arrivee)} />)}</>); } };
  // v355 (demandé : « plus de widgets », façon widgets Apple) : petits widgets d'un chiffre (Petit) ou d'un chiffre et de ses machines (Moyen)
  const stat = (id, title, n, sub, color, L, open1) => z => sec(id, title, color, <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 4 }}>
    <span style={{ fontSize: 13, fontWeight: 500, color: T.ink500 }}>{title}</span>
    <b style={{ fontFamily: T.fontDisplay, fontSize: FZ.xxl, letterSpacing: "-0.02em", fontWeight: 600, lineHeight: 1.05, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b>
    {sub && <span style={{ fontSize: 13, color: T.ink700 }}>{sub}</span>}
    {z !== "s" && L && L.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: "auto" }}>{L.slice(0, 6).map(r => <button key={r.pj} type="button" onClick={() => (open1 || onOpenPj) && (open1 || onOpenPj)(r.pj)} aria-label={"Ouvrir " + r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}><PjPlate pj={r.pj} style={{ boxShadow: "inset 3px 0 0 " + etatBar(r.etat) }} /></button>)}</div>}
  </div>);
  const SMALL = ["s", "m"];
  const prodL = open.filter(r => ["MONTAGE", "ELEC", "TESTS", "PACKAGING"].includes(r.etat)), dep30L = upcoming("depart", 30), lateL = open.filter(r => r.drift > 0).sort((a, b) => b.drift - a.drift);
  W.nProd = { label: "En production", sizes: SMALL, render: z => stat("nProd", "En production", prodL.length, "montage, tests, packaging", S.production.ring, prodL)(z) };
  W.nDep30 = { label: "Départs à 30 jours", sizes: SMALL, render: z => stat("nDep30", "Départs à 30 jours", dep30L.length, dep30L[0] ? "prochain le " + fmtD(dep30L[0].depart) : "aucun départ prévu", S.depart.ring, dep30L)(z) };
  W.nLate = { label: "En retard sur l'initial", sizes: SMALL, render: z => stat("nLate", "En retard sur l'initial", lateL.length, lateL[0] ? "le plus fort : +" + lateL[0].drift + " j" : "aucune machine en retard", T.red600, lateL)(z) };
  W.nBanc = { label: "Au banc (chiffre)", sizes: SMALL, render: z => stat("nBanc", "Au banc aujourd'hui", nowTest.length, nowTest.length ? "machines en tests" : "aucun banc occupé", S.tests.ring, nowTest)(z) };
  W.nShipped = { label: "Expédiées depuis mai", sizes: SMALL, render: z => { const L = rows.filter(r => r.etat === "SHIPPED" && dIso(r.depart) >= SHIPPED_SINCE).sort((a, b) => dIso(b.depart).localeCompare(dIso(a.depart)));
    return stat("nShipped", "Expédiées depuis mai", countShippedYTD(rows), L[0] ? "dernière le " + fmtD(L[0].depart) : "", T.emerald600, L)(z); } };
  W.nextDep = { label: "Prochain départ", sizes: SMALL, render: z => { const r = upcoming("depart", 365)[0], m = r ? ETAT_META[r.etat] || {} : {};
    return sec("nextDep", "Prochain départ", S.depart.ring, <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 500, color: T.ink500 }}>Prochain départ</span>
      {!r ? <span style={{ fontSize: 13, color: T.ink700 }}>Aucun départ prévu</span> : <>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}><Ring p={1 - Math.min(30, Math.max(0, Math.round((new Date(dIso(r.depart) + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5))) / 30} color={r.drift > 0 ? T.red600 : S.depart.ring} label={jIn(dIso(r.depart)).replace("aujourd'hui", "J0")} size={z === "s" ? 72 : 84} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}><button type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} style={{ alignSelf: "flex-start", border: "none", background: "transparent", padding: 0, cursor: "pointer" }} aria-label={"Ouvrir " + r.pj}><PjPlate pj={r.pj} style={{ boxShadow: "inset 3px 0 0 " + etatBar(r.etat) }} /></button>
        <span style={{ fontSize: 13, color: T.ink700 }}>{fmtDay(r.depart)}{z !== "s" ? " · " + (nomOf(r) || r.gamme || "") : ""}</span>{z !== "s" && <span style={{ fontSize: 12, color: T.ink500 }}>{m.label || r.etat}{r.drift > 0 ? " · +" + r.drift + " j sur l'initial" : ""}</span>}</div></div></>}
    </div>); } };
  W.jour = { label: "Aujourd'hui", sizes: SMALL, render: z => { const d = new Date(today + "T12:00:00"), th = new Date(d); th.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const y1 = new Date(th.getFullYear(), 0, 4);
    const wk = 1 + Math.round(((th - y1) / 864e5 - 3 + ((y1.getDay() + 6) % 7)) / 7);
    return sec("jour", "Aujourd'hui", H.brand, <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 2 }}>
      <span style={{ fontSize: 13, fontWeight: 500, color: T.red600, textTransform: "capitalize" }}>{d.toLocaleDateString("fr-FR", { weekday: "long" })}</span>
      <b style={{ fontFamily: T.fontDisplay, fontSize: FZ.hero, letterSpacing: "-0.02em", fontWeight: 600, lineHeight: 1, color: T.ink900 }}>{d.getDate()}</b>
      <span style={{ fontSize: 13, color: T.ink700 }}>{d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} · semaine {wk}</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginTop: "auto" }}>{[[prodL.length, "en prod", T.ink900], [nowTest.length, "au banc", T.ink900], [lateL.length, "en retard", lateL.length ? T.red600 : T.ink900]].map(([n, l, c]) => <div key={l} style={{ background: T.card, borderRadius: 8, padding: "6px 4px", textAlign: "center" }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: c, fontVariantNumeric: "tabular-nums" }}>{n}</b><span style={{ fontSize: 12, color: T.ink500 }}>{l}</span></div>)}</div>
    </div>); } };

  /* ── disposition du poste ── */
  const avail = id => W[id] && (!W[id].only || W[id].only());
  const L = layout || {}, extra = Array.isArray(L.extra) ? L.extra : [], hidden = Array.isArray(L.hidden) ? L.hidden : [];
  const defs = HOME_DEFAULTS[role] || HOME_DEFAULTS.autre;
  const ids = [...defs.map(x => x[0]).filter(id => on(id)), ...extra].filter((id, i, a) => a.indexOf(id) === i && !hidden.includes(id) && avail(id));
  const spans = Object.fromEntries([...defs, ...Object.entries(W).map(([k, w]) => [k, w.span])].reverse().map(([k, s]) => [k, s]));
  // v231 (demandé : « Ajouter un cadran n'est pas clair : des thèmes ou des liens avec les onglets ») : chaque cadran est rangé sous
  // la page du site d'où viennent ses données, avec une phrase qui dit ce qu'il montre.
  const THEMES = [
    ["Vue d'ensemble — Liste et Gantt", { ligne: "les sept postes de l'atelier, chaque machine sur son poste", suiveuses: "une fiche suiveuse par machine en cours, étapes et départ", depBoard: "compte à rebours des départs des 60 jours", ecarts: "machines en avance, à l'heure ou en retard sur l'initial", parChef: "machines en cours par chef de projet", parPays: "machines en cours par pays", parGamme: "machines en cours par gamme", finProd: "fins de production des 30 jours", arrivees30: "arrivées à l'atelier des 45 jours", kpis: "les grands chiffres du portefeuille", raiDue: "départs des 3 semaines sans RAI accepté", depQuarter: "départs du trimestre : expédiés, prévus, initial", onTime: "part des départs tenus sur 90 jours", departs: "les 5 prochains départs", parcours: "combien de machines à chaque étape", alertes: "les dérives fortes et les retards à déclarer", etats: "nombre de machines dans chaque état", depMois: "départs prévus sur les 6 prochains mois", shipped: "les dernières machines parties", raccourcis: "boutons vers les pages du site" }],
    ["Projets — Fiches projet", { carte: "les machines en cours sur une carte du monde, un point par PJ", pjs: "les PJ d'un chef de projet, triés par départ", jalons: "arrivées, tests et départs des 3 semaines", todo: "retards à déclarer et mentions", fat: "FAT client et NOBO à venir (mes PJ)", visites: "visites client et NOBO à venir, toutes machines", avance: "avancement moyen et PJ en avance / en retard" }],
    ["Tests — page Tests", { tests: "machines au banc et tests des 3 semaines", today: "machines au banc aujourd'hui (jour N / M)", sign: "fiches de test à signer", week: "la semaine de tests d'un testeur", arrivees: "machines qui arrivent au banc", results: "réussis et échecs des 14 derniers jours", postes: "occupation des postes de test", benchWeek: "toutes les machines au banc cette semaine" }],
    ["Atelier — Planificateur et Calendrier", { charge: "heures atelier sur 4 semaines face à la capacité", arrdep: "arrivées et départs de la semaine", montage: "machines en montage méca / élec", fermetures: "fermetures de l’atelier à venir" }],
    ["Production turbines", { ptReady: "turbines prêtes", ptNoWheel: "turbines testées sans roue", ptPieces: "pièces à suivre", ptDates: "dates prévisionnelles des turbines", ptRoues: "stock de roues équilibrées", ptInj: "stock d'injecteurs" }],
    ["Gestion — Turbines et Cash in", { turbines: "pool de turbines", cash: "encaissements à venir", cashCurve: "encaissements cumulés de l'année face à l'initial", cashMonth: "encaissements et factures du mois face à l'initial", cashLate: "factures et paiements en retard", encaisser: "factures émises en attente de paiement, saisie par le DAF", produit: "jalons cash liés à un livrable du Produit" }],
    ["En direct — la journée", { direct: "ce qui vient de se passer : tests, commentaires, publications, transports", journee: "aujourd'hui, demain et après-demain : bancs, arrivées, départs, visites, enlèvements", equipe: "les testeurs avec leur machine au banc et leur semaine", surveiller: "retards sur l'initial et transports en attente, avec leur responsable" }],
    ["Demandes", { demandes: "ce qu'on attend de vous : commentaires avec échéance et actions de RAI, par échéance" }],
    ["SAV / MES et Achats", { savTickets: "tickets SAV ouverts, les plus urgents d'abord", savInters: "interventions sur site datées et à planifier", savAsk: "demandes d'intervention des chefs de projet en attente", poLate: "commandes dont la livraison prévue est dépassée", poSoon: "livraisons attendues sous 14 jours" }],
    ["Finance — DAF", { avExport: "export Excel de l'avancement global des projets (PJ, nom, avancement)" }],
    ["Logistique — ClickUp", { transports: "demandes de transport ClickUp et leur avancement, un clic ouvre la demande" }],
    ["Échanges — Commentaires", { mentions: "les mentions qui vous attendent" }],
  ];
  // v355 : widgets à tailles fixes (WidgetBoard). Tailles permises : chiffres = Petit / Moyen ; cadrans larges = Bandeau ; autres = Moyen, Grand, Bandeau.
  const sizesOf = id => (W[id] && W[id].sizes) || ((spans[id] || 4) >= 9 ? ["xl", "m"] : (spans[id] || 4) <= 3 ? ["s", "m", "xl"] : ["m", "s", "xl"]);
  const widgets = {}; Object.keys(W).forEach(id => { if (avail(id) && (!allowed || allowed.has(id) || (Array.isArray(L.widgets) && L.widgets.some(w => w.t === id)))) widgets[id] = { label: W[id].label, sizes: sizesOf(id), render: z => W[id].render(z) }; });
  const items = Array.isArray(L.widgets) ? L.widgets : widgetsFromSpans(ids, id => spans[id] || 4, sizesOf);
  const SMALL_DESC = { jour: "la date et le n° de semaine", nextDep: "compte à rebours du prochain départ", nProd: "machines en montage, tests ou packaging", nDep30: "départs des 30 prochains jours", nLate: "machines en retard sur le planning initial", nBanc: "machines au banc aujourd'hui", nShipped: "machines expédiées depuis mai" };
  // v358 : le catalogue dessine chaque widget pour savoir s'il a un contenu — il n'est construit qu'à l'ouverture de la galerie
  const hasBody = id => { try { return !!W[id].render("m"); } catch (e) { return false; } }; // v521 : un widget en erreur ne bloque plus la galerie
  const gal = () => { const g = [["Chiffres et repères", Object.keys(SMALL_DESC).filter(id => widgets[id]).map(id => [id, SMALL_DESC[id]])]]; const placed = new Set(Object.keys(SMALL_DESC));
    THEMES.forEach(([n, m]) => { const list = Object.keys(m).filter(id => widgets[id] && hasBody(id)).map(id => [id, m[id]]); list.forEach(([id]) => placed.add(id)); if (list.length) g.push([n, list]); });
    const rest = Object.keys(widgets).filter(id => !placed.has(id) && hasBody(id)); if (rest.length) g.push(["Autres", rest.map(id => [id, ""])]);
    return g; };
  const few = isPhone() && !onLayout && !allW && items.length > 4; // v437 (audit, B7)
  // v811 (demandé : « un reminder sur la home page quand ils n'ont pas rempli leurs fiches projets de la semaine actuelle ») : chef de projet,
  // un projet (multi-ORC = un seul point) dont le point de la semaine n'est pas enregistré cette semaine ; un clic ouvre sa fiche projet.
  const wkNow = weekKey(today), todoPoint = role === "cdp" ? (() => { const seen = new Map();
    mine.forEach(r => { const b = String(r.pj).split("-")[0]; if (!seen.has(b)) seen.set(b, r); });
    return [...seen.values()].filter(r => weekKey(getPjMeta(r.pj, r).pointAt) !== wkNow); })() : [];
  const openFiche = pj => { try { window.dispatchEvent(new CustomEvent("enogia:openSynthese", { detail: { pj } })); } catch (e) { /* hors navigateur */ } };
  const reminder = todoPoint.length > 0 && <section aria-label="Point de la semaine à remplir" style={{ display: "flex", alignItems: "center", gap: "8px 14px", flexWrap: "wrap", background: T.card, border: "1px solid " + T.line, borderLeft: "3px solid " + T.amber500, borderRadius: 12, padding: "10px 14px", marginBottom: 12 }}>
    <span style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>Point de la semaine {Number(wkNow.slice(5))} à remplir</span>
    <span style={{ fontSize: FZ.sm, color: T.ink500 }}>{todoPoint.length} projet{todoPoint.length > 1 ? "s" : ""} sans point cette semaine</span>
    <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>{todoPoint.map(r => <button key={r.pj} type="button" onClick={() => openFiche(r.pj)} aria-label={"Remplir le point de " + String(r.pj).split("-")[0]} title="Ouvrir la fiche projet" style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", minHeight: 28 }}><PjPlate pj={String(r.pj).split("-")[0]} /></button>)}</span>
  </section>;
  return (<>{leadSegs && renderLead ? renderLead(leadSegs) : null}{reminder}
    <WidgetBoard items={few ? items.slice(0, 4) : items} widgets={widgets} catalog={gal} canEdit={!!onLayout} onChange={onLayout ? w => onLayout({ ...L, widgets: w }) : undefined}
      onReset={onLayout && Array.isArray(L.widgets) ? () => onLayout({ ...L, widgets: null }) : undefined} label="Widgets de l'accueil" />
    {few && <button type="button" onClick={() => setAllW(true)} style={{ ...btn("sec", "md"), width: "100%", marginTop: 10, minHeight: 44 }}>Tout afficher ({items.length - 4} de plus)</button>}</>);
}
