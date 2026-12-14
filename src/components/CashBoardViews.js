// v607 (maquette maquettes-design/v612-finance-pilotage.html validée : « code la V612 ») — Finance › Tableau complet :
// six chiffres du haut, menu de statut sur place, Vue d'ensemble (cumul de l'année, ce qui bloque, 8 semaines),
// Cash par mois (graphique et tableau PJ × mois sur les mêmes colonnes, totaux en bas) et Délais de paiement (balance âgée, clients).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft } from "../theme";
import { statusOf, diffDays } from "../cashinLink";
import { ST_LABEL, financeKpis, yearCurve, weeksAhead, cashMonths, agedBalance, AGE_BUCKETS, clientDelay, pjList, alertItems } from "../cashBoardModel";
import { PjPlate, Segmented, NavIcon } from "./SharedUI";
import { useIsPhone } from "../useIsPhone";
import { eur, fdt, pillStyle, stDot } from "../cashBoardUi";

const MO = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const mShort = k => MO[+k.slice(5, 7) - 1] + " " + k.slice(2, 4);
const kE = v => Math.round(v / 1000).toLocaleString("fr-FR") + " k€";
export const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard });
const h2s = () => ({ margin: 0, fontFamily: T.font, fontSize: FZ.md, fontWeight: 600, color: T.ink900 });
const hint = () => ({ fontSize: FZ.xs, color: T.ink500, marginTop: 4 });
const rule = () => ({ fontSize: 12, color: T.ink500, marginTop: 10, paddingTop: 8, borderTop: "1px solid " + T.ink100 });
// couleurs des données : encaissé, prévu facture émise, prévu à facturer, échu, initial
export const CC = () => { const S = stageSoft(); return { paid: S.finProd.solid, inv: S.production.solid, fc: S.arrivee.solid, late: T.redFill, init: T.contour }; };
export const toneInk = t => (t === "bad" ? T.red500 : t === "warn" ? T.amber600 : t === "ok" ? T.emerald600 : T.ink500);
export const gapTxt = n => (n == null ? "" : n > 0 ? "+" + n + " j" : n < 0 ? "−" + Math.abs(n) + " j" : "0 j");
export function GapPill({ n }) {
  if (n == null) return null;
  return <span style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: n > 0 ? T.red500 : n < 0 ? T.emerald600 : T.ink500 }}>{gapTxt(n)}</span>;
}

// ── les six chiffres du haut (un clic ouvre l'onglet qui les détaille) ─────────────────────────────
export function Kpis6({ rows, today, onGo }) {
  const k = financeKpis(rows, today), late = k.lateN, enc = k.inv;
  const B = [
    ["Encaissé en " + today.slice(0, 4), eur(k.paidY), null, <>attendu fin déc. <b style={{ color: T.ink900, fontWeight: 600 }}>{kE(k.endY)}</b> · initial {kE(k.endI)}</>, "mois"],
    ["Paiements en retard", eur(k.late), k.late ? T.red500 : null, <><b style={{ color: T.ink900, fontWeight: 600 }}>{late}</b> facture{late > 1 ? "s" : ""} échue{late > 1 ? "s" : ""} non payée{late > 1 ? "s" : ""}</>, "delais"],
    ["Encours client", eur(enc), null, <>facturé, pas encore payé{enc ? <> · dont <b style={{ color: T.ink900, fontWeight: 600 }}>{Math.round(k.late / enc * 100)} %</b> échu</> : null}</>, "delais"],
    ["À facturer sous 30 jours", eur(k.bill30), null, <><b style={{ color: T.ink900, fontWeight: 600 }}>{k.bill30N}</b> jalon{k.bill30N > 1 ? "s" : ""}{k.billLate ? <> · <span style={{ color: T.red500 }}>{k.billLate} en retard</span></> : null}</>, "jalons"],
    ["Délai de paiement réel", k.avg == null ? "–" : k.avg + " j", k.avg != null && k.ctr != null ? (k.avg > k.ctr ? T.red500 : T.emerald600) : null, k.avg == null ? "aucun paiement mesuré" : <>moyenne des paiements reçus{k.ctr != null ? <> · contrat <b style={{ color: T.ink900, fontWeight: 600 }}>{k.ctr} j</b></> : null}</>, "delais"],
    ["Payés dans le délai", k.onTimeN ? Math.round(k.onTime / k.onTimeN * 100) + " %" : "–", k.onTimeN && k.onTime / k.onTimeN < 0.6 ? T.red500 : null, <><b style={{ color: T.ink900, fontWeight: 600 }}>{k.onTime}</b> sur {k.onTimeN} paiements</>, "delais"],
  ];
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
    {B.map(([l, v, c, s, to]) => <button key={l} type="button" onClick={() => onGo(to)} className="e-hov" style={{ ...card(), border: "none", textAlign: "left", cursor: "pointer", padding: "14px 16px", minWidth: 0, fontFamily: T.font, color: T.ink900 }}>
      <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>{l}</div>
      <div style={{ fontFamily: T.fontDisplay, fontSize: 26, fontWeight: 500, marginTop: 6, color: c || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div>
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 4 }}>{s}</div>
    </button>)}
  </div>;
}

// ── pastille de statut : un clic ouvre le menu sur place ──────────────────────────────────────────
export function StatusPill({ r, today, canEdit, onMenu }) {
  const k = statusOf(r, today).k, label = ST_LABEL[k] + (r.payeForce ? " (forcé)" : "");
  if (!canEdit || k === "epc") return <span style={pillStyle(k)}>{stDot(k)}{label}</span>;
  return <button type="button" aria-haspopup="dialog" aria-label={"Statut : " + label + ", changer"} onClick={e => { e.stopPropagation(); onMenu(r.id, e.currentTarget); }}
    style={{ ...pillStyle(k), border: "none", cursor: "pointer", minHeight: 24, fontFamily: T.font }}>{stDot(k)}{label}<span aria-hidden="true" style={{ fontSize: 9, opacity: 0.7, color: T.ink500 }}>▾</span></button>;
}
export function StatusMenu({ r, anchor, today, onAct, onOpen, onClose }) {
  const ref = useRef(null), k = statusOf(r, today).k;
  const [d1, setD1] = useState(today), [d2, setD2] = useState((k === "invoiced" || k === "late" ? r.encPrevue : r.factPrevue) || today);
  const [pos, setPos] = useState({ left: 0, top: 0 }), phone = useIsPhone();
  useLayoutEffect(() => {
    const a = anchor.getBoundingClientRect(), h = ref.current ? ref.current.offsetHeight : 300, w = Math.min(400, window.innerWidth - 16);
    const left = Math.max(8, Math.min(a.left, window.innerWidth - w - 8)), below = a.bottom + 6 + h < window.innerHeight;
    setPos({ left, top: below ? a.bottom + 6 : Math.max(8, a.top - h - 6) });
  }, [anchor]);
  useEffect(() => {
    const down = e => { if (ref.current && !ref.current.contains(e.target) && !anchor.contains(e.target)) onClose(); };
    const key = e => { if (e.key === "Escape") { onClose(); anchor.focus(); } };
    const scroll = e => { if (!ref.current || !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", down); window.addEventListener("keydown", key); window.addEventListener("scroll", scroll, true);
    const f = ref.current && ref.current.querySelector("input,button"); if (f) f.focus({ preventScroll: true });
    return () => { document.removeEventListener("mousedown", down); window.removeEventListener("keydown", key); window.removeEventListener("scroll", scroll, true); };
  }, [anchor, onClose]);
  const step = ["future", "tobill", "invoiced", "paid"].indexOf(k === "late" ? "invoiced" : k);
  const dIn = (v, set, label) => <input type="date" value={v || ""} onChange={e => set(e.target.value)} aria-label={label} style={{ border: "1px solid " + T.fieldLine, borderRadius: 6, minHeight: 28, padding: "0 4px", background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.xs, width: 128 }} />;
  // v853 (téléphone) : la date passe sous le libellé, le menu ne dépasse plus de l'écran (379 px)
  const line = (lb, sub, input, btnL, act, date, pri) => <div style={{ display: "grid", gridTemplateColumns: input && !phone ? "minmax(0,1fr) auto auto" : "minmax(0,1fr) auto", gap: 6, alignItems: "center", padding: 6, borderRadius: 10 }}>
    <span style={{ fontSize: FZ.sm, fontWeight: 500, whiteSpace: phone ? "normal" : "nowrap", gridRow: input && phone ? "span 2" : undefined }}>{lb}{sub && <small style={{ display: "block", fontSize: 12, color: T.ink500, fontWeight: 400, whiteSpace: "normal" }}>{sub}</small>}</span>
    {input}<button type="button" disabled={input && !date} title={input && !date ? "Choisissez une date" : undefined} onClick={() => onAct(act, date)} style={{ ...btn(pri ? "pri" : "sec", "sm") }}>{btnL}</button></div>;
  return createPortal(<div ref={ref} role="dialog" aria-label={"Statut de " + r.pj + " · " + (r.jalon || "jalon")} style={{ position: "fixed", left: pos.left, top: pos.top, zIndex: 3100, width: 400, maxWidth: "calc(100vw - 16px)", boxSizing: "border-box", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: 10, color: T.ink900, fontFamily: T.font }}>
    <div style={{ fontSize: FZ.xs, color: T.ink500, padding: "2px 6px 8px", borderBottom: "1px solid " + T.ink100, marginBottom: 6 }}>{r.pj} · <b style={{ color: T.ink900, fontWeight: 600 }}>{r.jalon || "Jalon sans nom"}</b> · {eur(r.montant)}</div>
    <div title="À venir → À facturer → Facture émise → Payé" style={{ display: "flex", gap: 4, padding: "4px 6px 10px" }}>{[0, 1, 2, 3].map(i => <i key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i > step ? T.ink100 : k === "late" && i === 2 ? T.redFill : CC().paid }} />)}</div>
    {r.payeForce ? line("Payé (forcé)", "sans montant ni date, hors suivis", null, "Retirer", "unforce") : <>
      {(k === "future" || k === "tobill") && <>
        {line("Facture émise le", r.delai != null ? "échéance calculée : + " + r.delai + " j" : "délai de 30 j appliqué", dIn(d1, setD1, "Date de la facture émise"), "Valider", "fact", d1, true)}
        {line("Décaler la facture prévue", "aujourd'hui " + (fdt(r.factPrevue) || "non saisie"), dIn(d2, setD2, "Nouvelle date de facture prévue"), "OK", "shift", d2)}</>}
      {(k === "invoiced" || k === "late") && <>
        {line("Paiement reçu le", "facture du " + fdt(r.factReelle) + (r.encPrevue ? " · échéance " + fdt(r.encPrevue) : ""), dIn(d1, setD1, "Date du paiement reçu"), "Valider", "pay", d1, true)}
        {line("Relance envoyée", "aujourd'hui, notée dans le commentaire", null, "Noter", "relance")}
        {line("Nouvelle date promise", "par le client", dIn(d2, setD2, "Date de paiement promise"), "OK", "promise", d2)}
        {line("Retirer la facture émise", null, null, "Retirer", "unfact")}</>}
      {k === "paid" && line("Paiement reçu le " + fdt(r.encReelle), r.factReelle ? "facture du " + fdt(r.factReelle) : null, null, "Retirer", "unpay")}</>}
    <div style={{ height: 1, background: T.ink100, margin: "6px 0" }} />
    <button type="button" className="e-hov" onClick={() => onOpen(r.id)} style={{ border: "none", background: "transparent", cursor: "pointer", width: "100%", textAlign: "left", padding: "7px 6px", borderRadius: 10, fontFamily: T.font, fontSize: FZ.sm, color: T.ink700, minHeight: 32 }}>Ouvrir la fiche du jalon…</button>
  </div>, document.body);
}

// ── Vue d'ensemble ──────────────────────────────────────────────────────────────────────────────
function YearCurve({ rows, today }) {
  const y = today.slice(0, 4), pts = yearCurve(rows, y, today), C = CC();
  const W = 760, H = 220, max = Math.max(1, ...pts.map(p => Math.max(p.ci, p.ca))) * 1.08, x = i => 44 + i * (W - 64) / 11, yy = v => H - 24 - v / max * (H - 40);
  const cur = +today.slice(5, 7) - 1, line = (f, a, b) => pts.slice(a, b + 1).map((p, j) => (j ? "L" : "M") + x(a + j) + "," + yy(f(p))).join(" ");
  return <svg viewBox={"0 0 " + W + " " + H} width="100%" height={H} role="img" aria-label={"Encaissements cumulés " + y + " : " + eur(pts[cur].ca) + " à fin " + MO[cur] + ", initial " + eur(pts[cur].ci)} style={{ display: "block", marginTop: 8 }}>
    {[0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1="44" x2={W - 20} y1={yy(max * f)} y2={yy(max * f)} stroke={T.ink100} /><text x="38" y={yy(max * f) + 4} textAnchor="end" fontSize="10" fill={T.ink500} fontFamily={T.font}>{kE(max * f)}</text></g>)}
    {MO.map((m, i) => <text key={m} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fontFamily={T.font} fill={i === cur ? T.ink900 : T.ink500} fontWeight={i === cur ? 600 : 400}>{m}</text>)}
    <path d={line(p => p.ci, 0, 11)} fill="none" stroke={C.init} strokeWidth="2" strokeDasharray="5 4" />
    <path d={line(p => p.ca, 0, cur) + " L" + x(cur) + "," + (H - 24) + " L" + x(0) + "," + (H - 24) + " Z"} fill={C.paid} opacity=".1" />
    <path d={line(p => p.ca, 0, cur)} fill="none" stroke={C.paid} strokeWidth="2.5" />
    {cur < 11 && <path d={line(p => p.ca, cur, 11)} fill="none" stroke={C.inv} strokeWidth="2.5" strokeDasharray="2 4" strokeLinecap="round" />}
    <line x1={x(cur)} x2={x(cur)} y1="10" y2={H - 24} stroke={T.ink900} strokeWidth="1" />
    <circle cx={x(cur)} cy={yy(pts[cur].ca)} r="5" fill={C.paid} /><circle cx={x(cur)} cy={yy(pts[cur].ci)} r="4" fill={T.card} stroke={C.init} strokeWidth="2" />
    {cur < 10 && <text x={x(cur) - 8} y={yy(pts[cur].ca) - 8} textAnchor="end" fontSize="12" fontWeight="600" fill={T.ink900} fontFamily={T.font}>{kE(pts[cur].ca)}</text>}
    {/* v775 : un seul libellé de fin (attendu et initial), jamais deux textes qui se chevauchent */}
    <text x={x(11)} y={Math.min(yy(pts[11].ca), yy(pts[11].ci)) - 10} textAnchor="end" fontSize="12" fill={T.ink500} fontFamily={T.font}><tspan fontWeight="600" fill={T.ink900}>{kE(pts[11].ca)} fin déc.</tspan> · initial {kE(pts[11].ci)}</text>
  </svg>;
}
export function VueEnsemble({ rows, doc, today, canEdit, onMenu, onOpen, onList, onPlanned }) {
  const C = CC(), wk = weeksAhead(rows, today), wmax = Math.max(1, wk.late, ...wk.weeks.map(w => w.inv + w.fc));
  const blk = alertItems(rows, 0, today).filter(x => x.bad).filter((x, i, a) => a.findIndex(y => y.r.id === x.r.id) === i).sort((a, b) => (Number(b.r.montant) || 0) - (Number(a.r.montant) || 0));
  const blkS = blk.reduce((s, x) => s + (Number(x.r.montant) || 0), 0), owner = pj => (doc.owners || {})[pj] || "";
  const bar = (key, label, inv, fc, list, red) => { const t = inv + fc; return <button key={key} type="button" onClick={() => list.length && onList(label, list)} title={label + " : " + eur(t) + " · " + list.length + " jalon" + (list.length > 1 ? "s" : "")} style={{ border: "none", background: "transparent", cursor: list.length ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 4, height: "100%", fontFamily: T.font, padding: 0 }}>
    <span style={{ fontSize: 12, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{t ? kE(t) : ""}</span>
    <span style={{ width: "64%", height: t / wmax * 110, borderRadius: "4px 4px 0 0", display: "flex", flexDirection: "column-reverse", overflow: "hidden" }}>{red ? <i style={{ flex: 1, background: C.late }} /> : <><i style={{ flex: inv, background: C.inv }} /><i style={{ flex: fc, background: C.fc }} /></>}</span>
    <span style={{ fontSize: 12, color: red ? T.red500 : key === 0 ? T.ink900 : T.ink500, fontWeight: red || key === 0 ? 600 : 400 }}>{red ? "Échu" : key === 0 ? "Cette sem." : fdt(wk.weeks[key].s)}</span></button>; };
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 12 }}>
      <section aria-label="Combien rentre" style={{ ...card(), padding: "18px 20px", minWidth: 0, gridColumn: "span 1" }}>
        <h2 style={h2s()}>Combien rentre en {today.slice(0, 4)}</h2>
        <div style={hint()}>Cumul des encaissements · trait plein = encaissé, pointillé bleu = prévu, pointillé gris = initial</div>
        <YearCurve rows={rows} today={today} />
        <div style={rule()}>Encaissé = date du paiement reçu (montant reçu s'il est saisi) ; prévu = encaissement prévu ; initial = facture initiale + délai, à défaut la date prévue · hors EPC et payés forcés</div>
      </section>
      <section aria-label="Ce qui bloque" style={{ ...card(), padding: "18px 20px", minWidth: 0 }}>
        <h2 style={h2s()}>Ce qui bloque <span style={{ color: T.ink500, fontWeight: 500, fontSize: FZ.sm }}>{eur(blkS)}</span></h2>
        <div style={hint()}>Paiements échus et factures en retard, du plus gros montant au plus petit · le statut se change ici</div>
        {!blk.length ? <div style={{ fontSize: FZ.sm, color: T.ink500, marginTop: 14 }}>Rien en retard</div> : <div style={{ marginTop: 6 }}>
          {blk.slice(0, 8).map(x => <div key={x.r.id} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto", gap: 10, alignItems: "center", padding: "8px 0", borderBottom: "1px solid " + T.ink100 }}>
            <PjPlate pj={x.r.pj} />
            <button type="button" onClick={() => onOpen(x.r.id)} style={{ border: "none", background: "transparent", cursor: "pointer", textAlign: "left", padding: 0, minWidth: 0, fontFamily: T.font, color: T.ink900 }}><b style={{ display: "block", fontWeight: 500, fontSize: FZ.sm, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.r.jalon || "Jalon sans nom"}</b><span style={{ fontSize: FZ.xs, color: T.red500 }}>{x.txt}{x.r.note ? " · " + x.r.note : ""}</span></button>
            <span style={{ textAlign: "right", fontWeight: 600, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums" }}>{eur(x.r.montant)}<small style={{ display: "block", fontWeight: 400, fontSize: 12, color: T.ink500 }}>{owner(x.r.pj)}</small></span>
            <StatusPill r={x.r} today={today} canEdit={canEdit} onMenu={onMenu} /></div>)}
          {blk.length > 8 && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>+ {blk.length - 8} autres dans l'onglet Jalons, filtre « À traiter cette semaine »</div>}
        </div>}
      </section>
    </div>
    <section aria-label="Les 8 prochaines semaines" style={{ ...card(), padding: "18px 20px", minWidth: 0 }}>
      <div className="e-tb" style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240 }}><h2 style={h2s()}>Quand : les 8 prochaines semaines</h2><div style={hint()}>Encaissements attendus par semaine · bleu foncé = facture émise, bleu clair = facture à émettre · rouge = déjà échu · un clic = les jalons</div></div>
        {onPlanned && <button type="button" onClick={onPlanned} style={{ ...btn("sec", "sm") }}>Prévu jusqu'à fin {today.slice(0, 4)}</button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(9,minmax(0,1fr))", gap: 8, alignItems: "end", height: 150, marginTop: 14 }}>
        {bar("late", "Échu, non payé", wk.late, 0, wk.lateRows, true)}
        {wk.weeks.map((w, i) => bar(i, "Semaine du " + fdt(w.s), w.inv, w.fc, w.rows))}
      </div>
      <div style={rule()}>Semaine de l'encaissement prévu ; « Échu » = encaissement prévu dépassé, pas encore payé</div>
    </section>
  </>;
}

// ── Cash par mois : graphique et tableau PJ × mois sur les mêmes colonnes ───────────────────────────
export function CashMoisGrid({ rows, doc, today, mode, setMode, onList }) {
  const C = CC(), M = cashMonths(rows, mode, today), cur = today.slice(0, 7), isE = mode === "enc", phone = useIsPhone(), [past, setPast] = useState(false);
  // v609 (demandé : « se mettre directement sur le mois en cours ») : la table s'ouvre sur le mois en cours
  const scroller = useRef(null), nM = M.months.length;
  // v610 (demandé : « pouvoir réduire le graphique au-dessus du tableau ») : graphique repliable, choix gardé sur ce poste
  const [chart, setChartS] = useState(() => { try { return localStorage.getItem("enogia_ci_mchart") !== "0"; } catch (e) { return true; } });
  const setChart = v => { setChartS(v); try { localStorage.setItem("enogia_ci_mchart", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  useLayoutEffect(() => { const el = scroller.current; if (!el) return; const th = el.querySelector("th[data-cur]"), first = el.querySelector("th"); if (th && first) el.scrollLeft = Math.max(0, th.offsetLeft - first.offsetWidth); }, [mode, nM]);
  if (!M.months.length) return <section style={{ ...card(), padding: 24, fontSize: FZ.sm, color: T.ink500 }}>Pas encore de dates pour ce calcul</section>;
  // v845 (maquette v845-telephone-lot7, « Go, lot 7 ») : au téléphone, un mois par ligne (barre encaissé / prévu / en retard), mois en
  // cours marqué, mois passés repliés ; toucher un mois = ses jalons
  if (phone) { const before = M.cols.filter(c => c.m < cur).length, shown = past ? M.cols : M.cols.filter((c, i) => c.m >= cur || i >= before - 1), mx = Math.max(1, ...M.cols.map(c => c.tot));
    const KL2 = isE ? [["paid", "encaissé"], ["inv", "prévu, facture émise"], ["fc", "prévu, à facturer"], ["late", "en retard"]] : [["paid", "émise"], ["fc", "à venir"], ["late", "en retard"]];
    return <section aria-label="Cash par mois" style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
      <Segmented label="Date retenue" value={mode} onChange={setMode} options={[["enc", "Encaissements"], ["fact", "Facturation"]]} />
      <div style={{ display: "flex", gap: "4px 12px", flexWrap: "wrap", fontSize: 12, color: T.ink700, margin: "2px 2px 2px" }}>{KL2.map(([k, l]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 2, background: C[k] }} />{l}</span>)}</div>
      {!past && before > 1 && <button type="button" onClick={() => setPast(true)} style={{ ...btn("ghost", "sm"), alignSelf: "flex-start" }}>{before - 1} mois passés</button>}
      {shown.map(c => { const now = c.m === cur, parts = KL2.filter(([k]) => c[k]).map(([k, l]) => eur(c[k]) + " " + l);
        return <button key={c.m} type="button" onClick={() => c.rows.length && onList(mShort(c.m) + (isE ? " · encaissements" : " · facturation"), c.rows)} aria-label={mShort(c.m) + " : " + eur(c.tot) + (parts.length ? ", " + parts.join(", ") : "")}
          style={{ all: "unset", boxSizing: "border-box", cursor: c.rows.length ? "pointer" : "default", background: T.card, borderRadius: 12, padding: "9px 12px", boxShadow: now ? "inset 3px 0 0 " + T.ink900 : "none", display: "block" }}>
          <span style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14 }}><b style={{ fontWeight: 600, color: T.ink900 }}>{mShort(c.m)}{now ? " · ce mois" : ""}</b><span style={{ fontVariantNumeric: "tabular-nums", color: T.ink900 }}>{c.tot ? eur(c.tot) : "—"}</span></span>
          <span style={{ display: "flex", height: 8, background: T.surfaceAlt, overflow: "hidden", margin: "6px 0 4px", borderRadius: 2 }}>{["paid", "inv", "fc", "late"].map(k => c[k] ? <i key={k} style={{ width: (c[k] / mx * 100) + "%", background: C[k] }} /> : null)}</span>
          <span style={{ display: "block", fontSize: 12, color: c.late ? T.red600 : T.ink500 }}>{parts.length ? parts.join(" · ") : "rien de prévu"}{c.rows.length ? " · " + c.rows.length + " jalon" + (c.rows.length > 1 ? "s" : "") : ""}</span></button>; })}
    </section>; }
  const max = Math.max(1, ...M.cols.map(c => Math.max(c.tot, c.init))) * 1.05, maxCell = Math.max(1, ...M.pjs.flatMap(p => Object.values(p.cells).map(c => c.s)));
  const KL = isE ? { paid: "encaissé", inv: "prévu, facture émise", fc: "prévu, à facturer", late: "en retard" } : { paid: "facture émise", inv: "facture émise", fc: "facture à venir", late: "facture en retard" };
  const KEYS = isE ? [["paid", "Encaissé"], ["inv", "Prévu, facture émise"], ["fc", "Prévu, à facturer"], ["late", "En retard (encaissement prévu dépassé)"]] : [["paid", "Facture émise"], ["fc", "Facture à venir"], ["late", "Facture en retard"]];
  const curBg = undefined, curLine = "2px solid " + T.ink900, th = { position: "sticky", top: 0, background: T.card, fontSize: 12, fontWeight: 500, color: T.ink500, padding: "0 8px", height: 32, textAlign: "right", whiteSpace: "nowrap", borderBottom: "1px solid " + T.line, zIndex: 2 };
  const td = (m, x) => ({ padding: "0 8px", height: 38, textAlign: "right", borderBottom: "1px solid " + T.ink100, fontSize: FZ.xs, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", background: m === cur ? curBg : undefined, ...x });
  const first = { position: "sticky", left: 0, background: T.card, zIndex: 1, textAlign: "left" };
  const ft = (label, f, st, tot) => <tr>{[<td key="l" style={td(null, { ...first, fontWeight: 600, color: st.color || T.ink900, borderTop: st.top })}>{label}</td>,
    ...M.cols.map(c => { const v = f(c); return <td key={c.m} style={td(c.m, { fontWeight: st.w || 600, color: st.sign ? (v > 0 ? T.emerald600 : v < 0 ? T.red500 : T.ink500) : st.color || T.ink900, borderTop: st.top })}>{st.sign ? (v ? (v > 0 ? "+" : "−") + kE(Math.abs(v)) : "0") : v ? kE(v) : "—"}</td>; }),
    <td key="t" style={td(null, { fontWeight: 600, borderLeft: "1px solid " + T.line, borderTop: st.top, color: st.sign ? (tot > 0 ? T.emerald600 : tot < 0 ? T.red500 : T.ink500) : st.color || T.ink900 })}>{st.sign ? (tot ? (tot > 0 ? "+" : "−") + kE(Math.abs(tot)) : "0") : kE(tot)}</td>]}</tr>;
  return <section aria-label="Cash par mois" style={{ ...card(), minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap", padding: "14px 18px", borderBottom: "1px solid " + T.line }}>
      <div style={{ flex: 1, minWidth: 240 }}><h2 style={h2s()}>Cash par mois</h2><div style={hint()}>{chart ? "Chaque barre est au-dessus de son mois · e" : "E"}n bas de chaque colonne : le total, l'initial et l'écart cumulé · un clic sur une barre ou une case = ses jalons</div></div>
      <button type="button" onClick={() => setChart(!chart)} aria-expanded={chart} style={{ ...btn("sec", "sm") }}>{chart ? "Réduire le graphique" : "Afficher le graphique"}</button>
      <Segmented label="Date retenue" value={mode} onChange={setMode} options={[["enc", "Encaissements"], ["fact", "Facturation"]]} />
    </div>
    <div ref={scroller} style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", minWidth: 220 + M.months.length * 76, fontFamily: T.font }}>
      <thead><tr><th style={{ ...th, ...first, zIndex: 3 }}>PJ</th>{M.months.map(m => <th key={m} data-cur={m === cur ? "1" : undefined} style={{ ...th, color: m === cur ? T.ink900 : T.ink500, fontWeight: m === cur ? 600 : 500 }}>{m === cur ? <span style={{ borderBottom: curLine, paddingBottom: 2 }}>{mShort(m)}</span> : mShort(m)}</th>)}<th style={{ ...th, borderLeft: "1px solid " + T.line }}>Total</th></tr></thead>
      <tbody>
        {chart && <tr><td style={{ ...first, verticalAlign: "bottom", padding: "8px 8px 6px", borderBottom: "1px solid " + T.line }}>
          <div style={{ fontSize: 12, color: T.ink500, lineHeight: 1.7 }}>{[...KEYS, ["init", "Initial"]].map(([k, l]) => <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 2, background: C[k] }} />{l}</span>)}</div></td>
          {M.cols.map(c => <td key={c.m} style={{ height: 200, verticalAlign: "bottom", padding: "8px 4px 0", borderBottom: "1px solid " + T.line, background: c.m === cur ? curBg : undefined }}>
            <button type="button" onClick={() => c.rows.length && onList(mShort(c.m) + (isE ? " · encaissements" : " · facturation"), c.rows)} title={mShort(c.m) + " : " + eur(c.tot) + " (initial " + eur(c.init) + ")"} aria-label={mShort(c.m) + " : " + eur(c.tot) + ", initial " + eur(c.init)} style={{ border: "none", background: "transparent", cursor: c.rows.length ? "pointer" : "default", width: "100%", height: 190, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 4, padding: 0, fontFamily: T.font }}>
              <span style={{ fontSize: 12, color: T.ink700 }}>{c.tot ? kE(c.tot) : ""}</span>
              <span style={{ display: "flex", gap: 3, alignItems: "flex-end", justifyContent: "center", width: "100%" }}>
                <i style={{ width: "30%", height: c.init / max * 150, background: C.init, borderRadius: "3px 3px 0 0" }} />
                <span style={{ width: "38%", height: c.tot / max * 150, display: "flex", flexDirection: "column-reverse", borderRadius: "3px 3px 0 0", overflow: "hidden" }}>{["paid", "inv", "fc", "late"].map(k => c[k] ? <i key={k} style={{ flex: c[k], background: C[k] }} /> : null)}</span>
              </span></button></td>)}
          <td style={{ borderBottom: "1px solid " + T.line, borderLeft: "1px solid " + T.line }} /></tr>}
        {M.pjs.map(p => <tr key={p.pj}><td style={td(null, { ...first, whiteSpace: "nowrap" })}><PjPlate pj={p.pj} /> <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{(doc.labels || {})[p.pj] || ""}</span></td>
          {M.months.map(m => { const c = p.cells[m]; return <td key={m} style={td(m)}>{!c ? <span style={{ color: T.ink300 }}>·</span> :
            /* v782 (demandé : « un peu de couleur pour payé, facture émise, en retard » et « une séparation plus claire quand il y a 2 jalons le même mois ») : une part par statut, trait et fond pâle de la couleur de la légende, retard en rouge ◆ */ <span style={{ display: "inline-flex", flexDirection: "column", gap: 3, alignItems: "stretch", padding: "4px 0" }}>{c.parts.map(pt => <button key={pt.k} type="button" onClick={() => onList(p.pj + " · " + mShort(m) + " · " + KL[pt.k], pt.rows)} aria-label={p.pj + " " + mShort(m) + " : " + kE(pt.s) + ", " + KL[pt.k]} title={pt.rows.map(r => (r.jalon || "Jalon") + " · " + eur(r.montant) + " · " + ST_LABEL[statusOf(r, today).k]).join("\n")}
              style={{ border: "none", cursor: "pointer", fontFamily: T.font, fontSize: FZ.xs, fontWeight: pt.k === "late" ? 600 : 500, color: pt.k === "late" ? T.red600 : T.ink900, minWidth: 64, minHeight: 24, padding: "2px 7px 2px 9px", borderRadius: 4, fontVariantNumeric: "tabular-nums", textAlign: "right", boxShadow: "inset 3px 0 0 " + C[pt.k], background: "color-mix(in srgb," + C[pt.k] + " " + (pt.k === "late" ? 12 : Math.round(16 + pt.s / maxCell * 22)) + "%," + T.card + ")" }}>{pt.k === "late" ? <span aria-hidden="true" style={{ display: "inline-flex", verticalAlign: -2, marginRight: 4 }}><NavIcon name="clock" size={12} /></span> : null}{kE(pt.s)}</button>)}</span>}</td>; })}
          <td style={td(null, { fontWeight: 600, fontSize: FZ.sm, borderLeft: "1px solid " + T.line })}>{kE(p.tot)}</td></tr>)}
      </tbody>
      <tfoot>
        {ft(isE ? "Total encaissé + prévu" : "Total facturé + prévu", c => c.tot, { top: "2px solid " + T.ink900 }, M.tot)}
        {M.cols.some(c => c.late) && ft(isE ? "dont en retard" : "dont factures en retard", c => c.late, { w: 600, color: T.red500 }, M.cols.reduce((a, c) => a + c.late, 0))}
        {ft("Initial", c => c.init, { w: 500, color: T.ink500 }, M.init)}
        {ft("Écart cumulé vs initial", c => c.gap, { sign: true }, M.tot - M.init)}
      </tfoot>
    </table></div>
    <div style={{ padding: "10px 18px", fontSize: FZ.xs, color: T.ink500 }}>Mois retenu : {isE ? "paiement reçu, sinon encaissement prévu" : "facture émise, sinon facture prévue"} · initial : {isE ? "encaissement initial (facture initiale + délai)" : "facture initiale"}, à défaut la date prévue · rouge = en retard ({isE ? "pas payé, encaissement prévu dépassé" : "facture pas émise, date dépassée"}) · écart cumulé positif = le cash arrive plus tôt que prévu à l'origine · mois en cours souligné · hors EPC et payés forcés{M.noDate ? " · sans date : " + eur(M.noDate) : ""}</div>
  </section>;
}

// ── Délais de paiement : balance âgée et comportement de chaque client ─────────────────────────────
export function Delais({ rows, doc, today, canEdit, onMenu, onOpen }) {
  const C = CC(), A = agedBalance(rows, today), BC = { notdue: C.inv, d30: T.amber500, d60: T.redFill, d60p: T.red600 }, phone = useIsPhone();
  const lab = { display: "block", fontSize: 12, color: T.ink500 }, ph = { background: T.card, borderRadius: 12, padding: "10px 12px" }; // v850 (lot 9 téléphone)
  const box = (l, v, s, c, dot) => <div style={{ ...card(), padding: "14px 16px", minWidth: 0 }}><div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>{dot && <i style={{ width: 10, height: 10, borderRadius: 2, background: dot }} />}{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 26, fontWeight: 500, marginTop: 6, color: c || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 4 }}>{s}</div></div>;
  const th = { fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: "left", padding: "0 10px", height: 34, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" };
  const td = x => ({ padding: "6px 10px", borderBottom: "1px solid " + T.ink100, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", verticalAlign: "middle", ...x });
  const sm = { display: "block", fontSize: 12, color: T.ink500 };
  const cl = pjList(rows).map(pj => ({ pj, c: clientDelay(rows, pj), open: A.items.filter(x => x.r.pj === pj) })).filter(x => x.c || x.open.length);
  const age = r => (r.factReelle ? Math.max(0, diffDays(r.factReelle, today)) : 0);
  const mx = Math.max(90, ...cl.flatMap(x => [...(x.c ? x.c.list : []), ...x.open.map(o => age(o.r))])), pos = v => Math.max(0, Math.min(100, v / mx * 100));
  const P = rows.filter(r => !r.epc && !r.payeForce && r.factReelle && r.encReelle);
  const avg = P.length ? Math.round(P.reduce((s, r) => s + diffDays(r.factReelle, r.encReelle), 0) / P.length) : null;
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
      {box("Encours client", eur(A.tot), A.items.length + " facture" + (A.items.length > 1 ? "s" : "") + " émise" + (A.items.length > 1 ? "s" : "") + " non payée" + (A.items.length > 1 ? "s" : ""))}
      {AGE_BUCKETS.map(([k, l]) => { const b = A.buckets[k]; return <React.Fragment key={k}>{box(l, eur(b.s), b.n + " facture" + (b.n > 1 ? "s" : "") + " · " + (A.tot ? Math.round(b.s / A.tot * 100) : 0) + " %", k !== "notdue" && b.s ? T.red500 : null, BC[k])}</React.Fragment>; })}
    </div>
    <section aria-label="Balance âgée" style={{ ...card(), padding: "18px 20px", minWidth: 0 }}>
      <h2 style={h2s()}>Balance âgée des factures</h2>
      <div style={hint()}>Factures émises non payées, classées par retard sur l'échéance · le statut se change sur la ligne</div>
      {A.tot > 0 && <div style={{ display: "flex", height: 14, borderRadius: 7, overflow: "hidden", margin: "12px 0 6px", background: T.ink100 }}>{AGE_BUCKETS.map(([k, l]) => A.buckets[k].s ? <i key={k} title={l + " : " + eur(A.buckets[k].s)} style={{ width: A.buckets[k].s / A.tot * 100 + "%", background: BC[k] }} /> : null)}</div>}
      {!A.items.length ? <div style={{ fontSize: FZ.sm, color: T.ink500, marginTop: 12 }}>Aucune facture en attente de paiement</div> : phone ?
        // v850 (lot 9 téléphone) : une carte par facture — PJ et jalon, montant, échéance et retard en mots, statut
        <ul aria-label="Factures en attente" style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gap: 8 }}>{A.items.map(x => <li key={x.r.id} style={{ ...ph, background: T.surfaceAlt, boxShadow: x.o > 0 ? "inset 3px 0 0 " + T.red600 : "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 28 }}><PjPlate pj={x.r.pj} /><button type="button" onClick={() => onOpen(x.r.id)} style={{ all: "unset", position: "relative", flex: 1, minWidth: 0, cursor: "pointer", fontSize: FZ.sm, fontWeight: 500, color: T.ink900, minHeight: 44, display: "flex", alignItems: "center" }}>{x.r.jalon || "Jalon sans nom"}</button><b style={{ fontSize: FZ.sm, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{eur(x.r.montant)}</b></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", fontSize: FZ.sm, color: T.ink900 }}>
            <span><span style={lab}>Facture émise</span>{fdt(x.r.factReelle)}{x.r.delai != null ? " · " + x.r.delai + " j" : ""}</span>
            <span><span style={lab}>Échéance</span>{fdt(x.r.encPrevue) || "—"} <span style={{ fontWeight: 600, color: x.o > 0 ? T.red600 : T.ink500 }}>{x.o > 0 ? "+" + x.o + " j retard" : "dans " + -x.o + " j"}</span></span></div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 6, fontSize: 12, color: T.ink500 }}><StatusPill r={x.r} today={today} canEdit={canEdit} onMenu={onMenu} /><span>{(doc.owners || {})[x.r.pj] || ""}</span>{x.r.note ? <span>« {x.r.note} »</span> : null}</div>
        </li>)}</ul> :
        <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font, marginTop: 8 }}>
          <thead><tr><th style={th}>PJ</th><th style={th}>Jalon</th><th style={{ ...th, textAlign: "right" }}>Montant</th><th style={th}>Facture émise</th><th style={{ ...th, textAlign: "right" }}>Délai</th><th style={th}>Échéance</th><th style={{ ...th, textAlign: "right" }}>Retard</th><th style={th}>Responsable</th><th style={th}>Commentaire</th><th style={th}>Statut</th></tr></thead>
          <tbody>{A.items.map(x => <tr key={x.r.id}>
            <td style={td()}><PjPlate pj={x.r.pj} /></td>
            <td style={td()}><button type="button" onClick={() => onOpen(x.r.id)} style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 500, color: T.ink900, textAlign: "left" }}>{x.r.jalon || "Jalon sans nom"}</button></td>
            <td style={td({ textAlign: "right", fontWeight: 500 })}>{eur(x.r.montant)}</td>
            <td style={td()}>{fdt(x.r.factReelle)}<span style={sm}>il y a {diffDays(x.r.factReelle, today)} j</span></td>
            <td style={td({ textAlign: "right" })}>{x.r.delai != null ? x.r.delai + " j" : "—"}</td>
            <td style={td()}>{fdt(x.r.encPrevue) || "—"}</td>
            <td style={td({ textAlign: "right" })}><span style={{ fontWeight: 600, fontSize: FZ.xs, color: x.o > 30 ? T.red500 : x.o > 0 ? T.amber600 : T.ink500 }}>{x.o > 0 ? "+" + x.o + " j" : "dans " + -x.o + " j"}</span></td>
            <td style={td({ color: T.ink700 })}>{(doc.owners || {})[x.r.pj] || "—"}</td>
            <td style={td({ fontSize: FZ.xs, color: T.ink500, maxWidth: 240 })}>{x.r.note || ""}</td>
            <td style={td()}><StatusPill r={x.r} today={today} canEdit={canEdit} onMenu={onMenu} /></td></tr>)}</tbody>
        </table></div>}
      <div style={rule()}>Retard = aujourd'hui − échéance ; échéance = encaissement prévu (facture émise + délai, ou date promise par le client) · hors EPC et payés forcés</div>
    </section>
    <section aria-label="Comportement de paiement par client" style={{ ...card(), padding: "18px 20px", minWidth: 0 }}>
      <h2 style={h2s()}>Comportement de paiement par client</h2>
      <div style={hint()}>Un point par paiement reçu, à son délai réel (jours entre facture et paiement) · trait = délai du contrat · point creux = facture en attente, à son âge actuel</div>
      {!cl.length ? <div style={{ fontSize: FZ.sm, color: T.ink500, marginTop: 12 }}>Pas encore de paiement mesuré</div> : phone ?
        // v850 : une ligne par client — délai réel moyen, écart au contrat, en attente
        <ul aria-label="Comportement de paiement par client" style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>{cl.map(({ pj, c, open }) => { const ctr = c && c.ctr != null ? c.ctr : open[0] && open[0].r.delai != null ? open[0].r.delai : null, g = c && ctr != null ? c.avg - ctr : null;
          return <li key={pj} style={{ borderBottom: "1px solid " + T.line, padding: "8px 0" }}><div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 32 }}><PjPlate pj={pj} /><span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(doc.labels || {})[pj] || ""}</span><b style={{ fontSize: FZ.sm, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{c ? c.avg + " j" : "—"}</b><GapPill n={g} /></div>
            <div style={{ fontSize: 12, color: T.ink500 }}>{[ctr != null ? "contrat " + ctr + " j" : "", c ? c.list.length + " paiement" + (c.list.length > 1 ? "s" : "") + " mesuré" + (c.list.length > 1 ? "s" : "") : "", open.length ? "en attente " + eur(open.reduce((s, o) => s + (Number(o.r.montant) || 0), 0)) : ""].filter(Boolean).join(" · ")}</div></li>; })}</ul> :
        <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font, marginTop: 8 }}>
          <thead><tr><th style={th}>PJ</th><th style={th}>Projet</th><th style={{ ...th, textAlign: "right" }}>Contrat</th><th style={{ ...th, textAlign: "right" }}>Délai réel moyen</th><th style={{ ...th, textAlign: "right" }}>Écart</th><th style={{ ...th, minWidth: 260 }}>Paiements (0 à {mx} j)</th><th style={{ ...th, textAlign: "right" }}>En attente</th></tr></thead>
          <tbody>{cl.map(({ pj, c, open }) => { const ctr = c && c.ctr != null ? c.ctr : open[0] && open[0].r.delai != null ? open[0].r.delai : null, g = c && ctr != null ? c.avg - ctr : null;
            return <tr key={pj}>
              <td style={td()}><PjPlate pj={pj} /></td>
              <td style={td()}>{(doc.labels || {})[pj] || ""}<span style={sm}>{(doc.owners || {})[pj] || ""}</span></td>
              <td style={td({ textAlign: "right" })}>{ctr != null ? ctr + " j" : "—"}</td>
              <td style={td({ textAlign: "right", fontWeight: 600 })}>{c ? c.avg + " j" : "—"}</td>
              <td style={td({ textAlign: "right" })}><GapPill n={g} /></td>
              <td style={td()}><div style={{ position: "relative", height: 26, minWidth: 220 }} role="img" aria-label={c ? "Paiements en " + c.list.join(", ") + " jours" : "Aucun paiement reçu"}>
                <i style={{ position: "absolute", left: 0, right: 0, top: 12, height: 2, background: T.ink100 }} />
                {ctr != null && <i title={"Contrat " + ctr + " j"} style={{ position: "absolute", left: pos(ctr) + "%", top: 4, bottom: 4, width: 2, background: T.ink900, opacity: 0.5 }} />}
                {c && c.list.map((v, i) => <i key={i} title={"Payé en " + v + " j"} style={{ position: "absolute", left: pos(v) + "%", top: 13, width: 10, height: 10, margin: "-5px 0 0 -5px", borderRadius: "50%", border: "2px solid " + T.card, background: ctr != null && v > ctr + 5 ? T.redFill : ctr != null && v > ctr ? T.amber500 : C.paid }} />)}
                {open.map(o => { const a = age(o.r); return <i key={o.r.id} title={(o.r.jalon || "Jalon") + " : facture émise il y a " + a + " j"} style={{ position: "absolute", left: pos(a) + "%", top: 13, width: 10, height: 10, margin: "-5px 0 0 -5px", borderRadius: "50%", background: T.card, border: "2px solid " + (o.o > 0 ? T.red500 : C.inv) }} />; })}
              </div></td>
              <td style={td({ textAlign: "right" })}>{open.length ? eur(open.reduce((s, o) => s + (Number(o.r.montant) || 0), 0)) : "—"}</td></tr>; })}</tbody>
        </table></div>}
      <div style={rule()}>Délai réel = date du paiement reçu − date de la facture émise, moyenne des jalons payés du PJ{avg != null ? " · ensemble des PJ : " + avg + " j" : ""} · hors EPC et payés forcés</div>
    </section>
  </>;
}
