// v605 — Finance › Tableau complet : onglets Projets, Écarts et fenêtre « liste de jalons » (repris de public/cashin.html,
// calculs de cashinModel : groupStats, ecartGroups, ecartKpis).
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft } from "../theme";
import { groupStats, punctual, ECARTS, ecartOf, ecartGroups, ecartKpis } from "../cashinModel";
import { statusOf } from "../cashinLink";
import { pjList, pjTotal, ST_LABEL } from "../cashBoardModel";
import { Segmented, PjPlate, tableTd } from "./SharedUI";
import { eur, fdt, pillStyle, stDot } from "../cashBoardUi";
import { useIsPhone } from "../useIsPhone";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard });
const h2s = () => ({ margin: 0, fontFamily: T.font, fontSize: FZ.md, fontWeight: 600, color: T.ink900 }); // accesseurs : suivent le clair / sombre (V346)
const hints = () => ({ fontSize: FZ.xs, color: T.ink500, margin: "4px 0 14px" });
const days = n => (n == null ? "–" : n > 0 ? "+" + Math.round(n) + " j" : n < 0 ? "−" + Math.abs(Math.round(n)) + " j" : "0 j");

// Fenêtre (portail, rayon 20, Échap ferme)
export function Pop({ title, sub, onClose, children, width = 720, actions }) {
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 3000, background: "rgba(8,12,28,.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "16px 12px", overflowY: "auto" }}>{/* v607 : fenêtre au centre (margin auto), défile si trop haute */}
    <div role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} style={{ margin: "auto", width: "min(" + width + "px,100%)", minWidth: 0, ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, color: T.ink900, fontFamily: T.font, padding: "18px clamp(14px, 4vw, 20px)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>{title}</div>{sub && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 4 }}>{sub}</div>}</div>
        {actions}<button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn("ghost", "sm"), minWidth: 32 }}>✕</button>
      </div>
      {children}
    </div>
  </div>, document.body);
}

// Liste de jalons (mois, case PJ × mois, groupe d'écarts) ; un clic ouvre le jalon dans l'onglet Jalons
export function JalonList({ list, doc, today, fn, onGo }) {
  if (!list.length) return <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun jalon</div>;
  // v674 (demandé : « plus de pop-up avec un défilement horizontal, mets le pop-up plus grand ») : fenêtre de 1280 px, le libellé du jalon
  // et le nom du projet passent à la ligne, la liste ne défile qu'en hauteur
  const td = { ...tableTd({ dense: true }), whiteSpace: "nowrap" }, th = { ...td, fontSize: 12, fontWeight: 500, color: T.ink500, height: 30, whiteSpace: "normal" }, wrap = { ...td, whiteSpace: "normal", minWidth: 0 };
  return <div style={{ overflowY: "auto", overflowX: "hidden", maxHeight: "70dvh" }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
    <thead><tr><th style={th}>PJ</th><th style={th}>Jalon</th><th style={{ ...th, textAlign: "right" }}>Montant</th><th style={th}>Statut</th><th style={{ ...th, textAlign: "right" }}>Enc. initial</th><th style={{ ...th, textAlign: "right" }}>Enc. prévu</th><th style={{ ...th, textAlign: "right" }}>Paiement</th><th style={th}>Tenue</th>{fn && <th style={{ ...th, textAlign: "right" }}>Écart</th>}</tr></thead>
    <tbody>{list.map(r => { const k = statusOf(r, today).k, p = punctual(r, today), v = fn ? fn(r, today) : null; return <tr key={r.id} onClick={() => onGo(r.id)} className="e-hov" style={{ cursor: "pointer" }}>
      <td style={wrap}><PjPlate pj={r.pj} /> <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{(doc.labels || {})[r.pj] || ""}</span></td><td style={wrap}>{r.jalon || "Jalon sans nom"}</td><td style={{ ...td, textAlign: "right" }}>{eur(r.montant)}</td>
      <td style={td}><span style={pillStyle(k)}>{stDot(k)}{ST_LABEL[k]}</span></td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encInit) || "—"}</td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encPrevue) || "—"}</td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encReelle) || "—"}</td>
      <td style={td}>{!p ? "–" : p.k === "ontime" ? <span style={{ color: T.emerald600, fontWeight: 600 }}>À l’heure</span> : <span style={{ color: T.red500, fontWeight: 600 }}>+{p.d} j</span>}</td>
      {fn && <td style={{ ...td, textAlign: "right", color: v > 0 ? T.red500 : v < 0 ? T.emerald600 : T.ink500, fontWeight: 600 }}>{days(v)}</td>}</tr>; })}</tbody>
  </table></div>;
}

// v607 : l'ancien « Cash par mois » est remplacé par CashMoisGrid (CashBoardViews.js), graphique et tableau sur les mêmes colonnes

// ── Projets : une ligne par PJ (montant, encaissé, facturé, reste à facturer, prochain encaissement, avancement) ──────
export function CashProjets({ doc, today, onPj }) {
  const [sort, setSort] = useState({ col: "pj", dir: 1 }), phone = useIsPhone();
  const L = pjList(doc.rows).map(pj => { const g = groupStats(doc.rows.filter(r => r.pj === pj), today), tot = pjTotal(doc, pj), tm = Math.max(0, tot - g.epc); return { pj, g, tot, tm, owner: (doc.owners || {})[pj] || "", label: (doc.labels || {})[pj] || "", pp: tm ? g.paid / tm : 0 }; });
  const K = { pj: x => x.pj, owner: x => x.owner, n: x => x.g.paidN, tot: x => x.tot, paid: x => x.g.paid, inv: x => x.g.inv, toBill: x => x.g.toBill, next: x => x.g.next || "9", pp: x => x.pp };
  const rows = [...L].sort((a, b) => { const x = K[sort.col](a), y = K[sort.col](b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
  const T0 = L.reduce((o, x) => ({ t: o.t + x.tot, p: o.p + x.g.paid, i: o.i + x.g.inv, b: o.b + x.g.toBill }), { t: 0, p: 0, i: 0, b: 0 });
  const td = { padding: "0 10px", height: 44, borderBottom: "1px solid " + T.ink100, fontSize: FZ.sm, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }, S = stageSoft();
  const th = (k, l, num) => { const on = sort.col === k; return <th key={k} scope="col" aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : undefined} style={{ position: "sticky", top: 0, background: T.card, fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: num ? "right" : "left", padding: "0 10px", height: 34, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" }}>
    <button type="button" onClick={() => setSort(s => (s.col === k ? { col: k, dir: -s.dir } : { col: k, dir: 1 }))} style={{ border: "none", background: "transparent", cursor: "pointer", font: "inherit", color: on ? T.ink900 : "inherit", fontWeight: on ? 600 : 500, padding: 0 }}>{l} <span aria-hidden="true" style={{ opacity: on ? 1 : .5 }}>{on ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button></th>; };
  // v850 (lot 9 téléphone, maquette v850-telephone-lot9) : au téléphone, une carte par PJ — encaissé / facturé en barre, reste à facturer, prochain encaissement
  if (phone) return <section aria-label="Projets" style={{ minWidth: 0 }}>
    <ul aria-label="Projets" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>{rows.map(x => <li key={x.pj}><button type="button" onClick={() => onPj(x.pj)} aria-label={"Ouvrir les jalons de " + x.pj}
      style={{ all: "unset", boxSizing: "border-box", display: "block", width: "100%", cursor: "pointer", background: T.card, borderRadius: 12, padding: "10px 12px" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 28 }}><PjPlate pj={x.pj} /><span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.label}</span><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{eur(x.tot)}</b></span>
      <span aria-hidden="true" style={{ display: "flex", height: 8, borderRadius: 4, background: T.ink100, overflow: "hidden", marginTop: 8 }}><i style={{ width: (x.tm ? x.g.paid / x.tm * 100 : 0) + "%", background: S.finProd.solid }} /><i style={{ width: (x.tm ? x.g.inv / x.tm * 100 : 0) + "%", background: S.production.solid }} /></span>
      <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", marginTop: 8, fontSize: FZ.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>
        <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Encaissé · {Math.round(x.pp * 100)} %</span>{eur(x.g.paid)}</span><span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Reste à facturer</span>{eur(x.g.toBill)}</span>
        {x.g.inv ? <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Facturé, en attente</span>{eur(x.g.inv)}</span> : null}<span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Prochain encaissement</span>{x.g.next ? fdt(x.g.next) : "—"}</span></span>
      <span style={{ display: "block", fontSize: 12, color: T.ink500, marginTop: 6 }}>{[x.owner, x.g.paidN + " / " + x.g.n + " jalons payés", x.g.epc ? "dont EPC " + eur(x.g.epc) : ""].filter(Boolean).join(" · ")}</span>
    </button></li>)}</ul>
    <div style={{ padding: "10px 2px", fontSize: FZ.xs, color: T.ink500 }}>Total : {eur(T0.t)} · encaissé {eur(T0.p)} · facturé en attente {eur(T0.i)} · reste à facturer {eur(T0.b)} (hors EPC)</div>
  </section>;
  return <section aria-label="Projets" style={{ ...card(), minWidth: 0 }}>
    <div style={{ overflow: "auto", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font }}>
      <thead><tr>{th("pj", "PJ")}{th("owner", "Responsable")}{th("n", "Jalons")}{th("tot", "Montant du projet", 1)}{th("paid", "Encaissé", 1)}{th("inv", "Facturé, en attente", 1)}{th("toBill", "Reste à facturer", 1)}{th("next", "Prochain encaissement")}{th("pp", "Avancement")}</tr></thead>
      <tbody>{rows.map(x => <tr key={x.pj} className="e-hov" onClick={() => onPj(x.pj)} style={{ cursor: "pointer" }}>
        <td style={td}><PjPlate pj={x.pj} /> <span style={{ color: T.ink700 }}>{x.label}</span></td><td style={{ ...td, color: T.ink700 }}>{x.owner || "—"}</td><td style={td}>{x.g.paidN} / {x.g.n} payés</td>
        <td style={{ ...td, textAlign: "right" }}>{eur(x.tot)}{x.g.epc ? <div style={{ fontSize: 12, color: T.ink500 }}>dont EPC {eur(x.g.epc)}</div> : null}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.paid)}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.inv)}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.toBill)}</td>
        <td style={td}>{x.g.next ? fdt(x.g.next) : "—"}</td>
        <td style={td}><span title={"Encaissé " + Math.round(x.pp * 100) + " %"} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><span style={{ width: 120, height: 8, borderRadius: 4, background: T.ink100, display: "flex", overflow: "hidden" }}><i style={{ width: (x.tm ? x.g.paid / x.tm * 100 : 0) + "%", background: S.finProd.solid }} /><i style={{ width: (x.tm ? x.g.inv / x.tm * 100 : 0) + "%", background: S.production.solid }} /></span><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{Math.round(x.pp * 100)} %</span></span></td>
      </tr>)}
      <tr style={{ fontWeight: 600 }}><td style={td}>Total</td><td style={td} /><td style={td} /><td style={{ ...td, textAlign: "right" }}>{eur(T0.t)}</td><td style={{ ...td, textAlign: "right" }}>{eur(T0.p)}</td><td style={{ ...td, textAlign: "right" }}>{eur(T0.i)}</td><td style={{ ...td, textAlign: "right" }}>{eur(T0.b)}</td><td style={td} /><td style={td} /></tr></tbody>
    </table></div>
    <div style={{ padding: "10px 18px", fontSize: FZ.xs, color: T.ink500 }}>Montant du projet = montant saisi dans l’en-tête du PJ, sinon somme des jalons (EPC compris) · encaissé, facturé et reste à facturer hors EPC · un clic ouvre les jalons du PJ</div>
  </section>;
}

// ── Écarts : chiffres clés, puis l’écart choisi regroupé par mois, semaine, PJ, responsable ou jalon ───────────────
export function CashEcarts({ doc, today, onList }) {
  const [metric, setMetric] = useState("eEncReel"), [by, setBy] = useState("mois"), [measure, setMeasure] = useState("avg");
  const k = ecartKpis(doc.rows, today), m = ecartOf(metric), G = ecartGroups(doc, metric, by, measure, today);
  const max = Math.max(5, ...G.map(g => Math.abs(g.val)));
  const box = (l, v, n) => <div style={{ ...card(), padding: "16px 18px", minWidth: 0 }}><div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>{n}</div></div>;
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
      {box("Retard moyen de paiement", k.avgRet == null ? "–" : days(k.avgRet), "sur " + k.paidN + " jalons payés, réel vs prévu")}
      {box("Payés en retard", k.paidN ? Math.round(k.lateN / k.paidN * 100) + " %" : "–", k.lateN + " sur " + k.paidN + " jalons payés")}
      {box("Glissement moyen des encaissements", k.avgGl == null ? "–" : days(k.avgGl), "prévu vs initial, " + k.glN + " jalons")}
      {box("Plus gros retard", k.worst ? days(k.worst.v) : "–", k.worst ? k.worst.r.pj + " · " + (k.worst.r.jalon || "") : "aucun retard mesuré")}
    </div>
    <section aria-label="Écarts" style={{ ...card(), padding: "18px 20px" }}>
      <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h2 style={{ ...h2s(), marginRight: 6 }}>{m.label}</h2><span style={{ flex: 1 }} />
        <select aria-label="Écart mesuré" value={metric} onChange={e => setMetric(e.target.value)} style={{ border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, borderRadius: 8, minHeight: 30, padding: "0 8px", fontFamily: T.font, fontSize: FZ.xs }}>{ECARTS.map(e => <option key={e.k} value={e.k}>{e.label}</option>)}</select>
        <Segmented label="Regrouper par" value={by} onChange={setBy} options={[["mois", "Mois"], ["semaine", "Semaine"], ["pj", "PJ"], ["cdp", "Responsable"], ["jalon", "Jalon"]]} />
        <Segmented label="Valeur" value={measure} onChange={setMeasure} options={[["avg", "Moyenne"], ["max", "Pire"]]} />
      </div>
      <div style={hints()}>En jours · à droite = plus tard que prévu (rouge) · à gauche = en avance (vert) · un clic ouvre les jalons du groupe · jalons EPC exclus</div>
      {!G.length ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun écart mesurable pour l’instant</div> :
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{G.slice(0, 40).map(g => <button key={g.key} type="button" className="e-hov" onClick={() => onList(g.label, g.items.map(x => x.r), m.fn)} style={{ display: "grid", gridTemplateColumns: "minmax(140px,260px) minmax(0,1fr) 70px 64px", gap: 10, alignItems: "center", border: "none", background: "transparent", cursor: "pointer", padding: "4px 6px", borderRadius: 8, minHeight: 32, fontFamily: T.font, color: T.ink900, textAlign: "left" }}>
          <span style={{ fontSize: FZ.sm, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{by === "mois" && /^\d{4}-\d{2}$/.test(g.key) ? MOIS[+g.key.slice(5, 7) - 1] + " " + g.key.slice(0, 4) : g.label}</span>
          <span style={{ position: "relative", height: 14 }}><i style={{ position: "absolute", left: "50%", top: -2, bottom: -2, width: 1, background: T.fieldLine }} /><i style={{ position: "absolute", top: 0, bottom: 0, borderRadius: 3, background: g.val > 0 ? T.redFill : stageSoft().finProd.solid, ...(g.val >= 0 ? { left: "50%", width: g.val / max * 50 + "%" } : { right: "50%", width: -g.val / max * 50 + "%" }) }} /></span>
          <b style={{ fontWeight: 600, fontSize: FZ.sm, textAlign: "right", color: g.val > 0 ? T.red500 : g.val < 0 ? T.emerald600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{days(g.val)}</b>
          <span style={{ fontSize: FZ.xs, color: T.ink500, textAlign: "right" }}>{g.items.length} jalon{g.items.length > 1 ? "s" : ""}</span>
        </button>)}{G.length > 40 && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>+ {G.length - 40} groupes non affichés</div>}</div>}
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 12 }}>Règle : écart = date mesurée − date de référence, en jours ; « Pire » = plus grand écart du groupe</div>
    </section>
  </>;
}
