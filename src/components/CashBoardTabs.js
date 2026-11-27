// v605 — Finance › Tableau complet : onglets Cash par mois, Projets, Écarts et fenêtre « liste de jalons » (repris de public/cashin.html,
// calculs de cashinModel : monthly, matrixItems, groupStats, ecartGroups, ecartKpis).
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft } from "../theme";
import { monthly, matrixItems, monthRange, groupStats, punctual, ECARTS, ecartOf, ecartGroups, ecartKpis } from "../cashinModel";
import { statusOf } from "../cashinLink";
import { pjList, pjTotal, ST_LABEL } from "../cashBoardModel";
import { Segmented, PjPlate, tableTd } from "./SharedUI";
import { eur, fdt, pillStyle } from "../cashBoardUi";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MO = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const mLabel = k => (k === "none" ? "Sans date" : MOIS[+k.slice(5, 7) - 1] + " " + k.slice(0, 4));
const mShort = k => (k === "none" ? "Sans date" : MO[+k.slice(5, 7) - 1] + " " + k.slice(2, 4));
const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard });
const h2s = () => ({ margin: 0, fontFamily: T.font, fontSize: FZ.md, fontWeight: 600, color: T.ink900 }); // accesseurs : suivent le clair / sombre (V346)
const hints = () => ({ fontSize: FZ.xs, color: T.ink500, margin: "4px 0 14px" });
const kfmt = v => (Math.abs(v) >= 1000 ? Math.round(v / 1000).toLocaleString("fr-FR") + " k€" : eur(v));
const days = n => (n == null ? "–" : n > 0 ? "+" + Math.round(n) + " j" : n < 0 ? "−" + Math.abs(Math.round(n)) + " j" : "0 j");

// Fenêtre (portail, rayon 20, Échap ferme)
export function Pop({ title, sub, onClose, children, width = 720 }) {
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 3000, background: "rgba(8,12,28,.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "6dvh 12px", overflowY: "auto" }}>
    <div role="dialog" aria-modal="true" aria-label={title} style={{ width: "min(" + width + "px,100%)", ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, color: T.ink900, fontFamily: T.font, padding: "18px 20px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>{title}</div>{sub && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>{sub}</div>}</div>
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn("ghost", "sm"), minWidth: 32 }}>✕</button>
      </div>
      {children}
    </div>
  </div>, document.body);
}

// Liste de jalons (mois, case PJ × mois, groupe d'écarts) ; un clic ouvre le jalon dans l'onglet Jalons
export function JalonList({ list, doc, today, fn, onGo }) {
  if (!list.length) return <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun jalon</div>;
  const td = { ...tableTd({ dense: true }), whiteSpace: "nowrap" }, th = { ...td, fontSize: 12, fontWeight: 500, color: T.ink500, height: 30 };
  return <div style={{ overflow: "auto", maxHeight: "60dvh" }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
    <thead><tr><th style={th}>PJ</th><th style={th}>Jalon</th><th style={{ ...th, textAlign: "right" }}>Montant</th><th style={th}>Statut</th><th style={{ ...th, textAlign: "right" }}>Enc. initial</th><th style={{ ...th, textAlign: "right" }}>Enc. prévu</th><th style={{ ...th, textAlign: "right" }}>Paiement</th><th style={th}>Tenue</th>{fn && <th style={{ ...th, textAlign: "right" }}>Écart</th>}</tr></thead>
    <tbody>{list.map(r => { const k = statusOf(r, today).k, p = punctual(r, today), v = fn ? fn(r, today) : null; return <tr key={r.id} onClick={() => onGo(r.id)} className="e-hov" style={{ cursor: "pointer" }}>
      <td style={td}><PjPlate pj={r.pj} /> <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{(doc.labels || {})[r.pj] || ""}</span></td><td style={td}>{r.jalon || "Jalon sans nom"}</td><td style={{ ...td, textAlign: "right" }}>{eur(r.montant)}</td>
      <td style={td}><span style={pillStyle(k)}>{ST_LABEL[k]}</span></td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encInit) || "—"}</td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encPrevue) || "—"}</td><td style={{ ...td, textAlign: "right" }}>{fdt(r.encReelle) || "—"}</td>
      <td style={td}>{!p ? "–" : p.k === "ontime" ? <span style={{ color: T.emerald600, fontWeight: 600 }}>À l’heure</span> : <span style={{ color: T.red500, fontWeight: 600 }}>+{p.d} j</span>}</td>
      {fn && <td style={{ ...td, textAlign: "right", color: v > 0 ? T.red500 : v < 0 ? T.emerald600 : T.ink500, fontWeight: 600 }}>{days(v)}</td>}</tr>; })}</tbody>
  </table></div>;
}

// ── Cash par mois : initial (gris) vs encaissé (vert) + prévu (bleu clair), tenue des dates ; matrice PJ × mois ──────
export function CashMois({ doc, today, onList }) {
  const m = useMemo(() => monthly(doc.rows, today), [doc, today]), cur = today.slice(0, 7);
  const ms = m.months, max = Math.max(1, ...ms.map(x => Math.max(x.init, x.paid + x.fc))) * 1.08, S = stageSoft();
  const C = { init: T.contour, paid: S.finProd.solid, fc: S.arrivee.solid };
  const rowsOf = k => doc.rows.filter(r => { if (r.epc || r.payeForce || !r.montant) return false; const paid = statusOf(r, today).k === "paid" && r.encReelle, d = paid ? r.encReelle : r.encPrevue; return (d ? d.slice(0, 7) : "none") === k || (r.encInit || "").slice(0, 7) === k; });
  const items = useMemo(() => matrixItems(doc.rows, today), [doc, today]);
  const keys = monthRange([...new Set(items.map(x => x.key).filter(k => k !== "none"))].sort()), hasNone = items.some(x => x.key === "none");
  const cols = [...keys, ...(hasNone ? ["none"] : [])], pjs = pjList(doc.rows).filter(pj => items.some(x => x.r.pj === pj));
  const cell = (pj, k) => items.filter(x => x.r.pj === pj && x.key === k);
  const maxCell = Math.max(1, ...pjs.flatMap(pj => cols.map(k => cell(pj, k).reduce((s, x) => s + (Number(x.r.montant) || 0), 0))));
  const th = { position: "sticky", top: 0, background: T.card, fontSize: 12, fontWeight: 500, color: T.ink500, padding: "0 8px", height: 32, textAlign: "right", whiteSpace: "nowrap", borderBottom: "1px solid " + T.line, zIndex: 2 };
  const tot = ms.reduce((o, x) => ({ init: o.init + x.init, paid: o.paid + x.paid, fc: o.fc + x.fc }), { init: 0, paid: 0, fc: 0 });
  return <>
    <section style={{ ...card(), padding: "18px 20px" }} aria-label="Cash par mois">
      <h2 style={h2s()}>Cash par mois</h2>
      <div style={hints()}>Barre grise = encaissement initial · barre pleine = encaissé (vert) puis prévu (bleu clair) · cliquer sur un mois pour voir ses jalons</div>
      {!ms.length ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Pas encore de données</div> : <div style={{ overflowX: "auto", minWidth: 0 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(" + ms.length + ",minmax(56px,1fr))", gap: 10, alignItems: "end", height: 230, borderBottom: "1px solid " + T.line, minWidth: ms.length * 66 }}>
          {ms.map(x => { const pu = x.ot + x.sh, p = pu ? Math.round(x.ot / pu * 100) : null;
            return <button key={x.key} type="button" onClick={() => onList(mLabel(x.key), rowsOf(x.key))} title={mLabel(x.key) + " : initial " + eur(x.init) + ", encaissé " + eur(x.paid) + ", prévu " + eur(x.fc) + (p != null ? " · " + p + " % à l’heure" : "")} className="e-hov" style={{ border: "none", background: x.key === cur ? T.amber100 : "transparent", cursor: "pointer", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 4, padding: "4px 2px 0", borderRadius: "8px 8px 0 0", fontFamily: T.font }}>
              <span style={{ fontSize: 11, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{x.paid + x.fc ? kfmt(x.paid + x.fc) : ""}</span>
              <span style={{ display: "flex", gap: 3, alignItems: "flex-end", width: "100%", justifyContent: "center", height: 170 }}>
                <i style={{ width: "38%", height: x.init / max * 170, background: C.init, borderRadius: "3px 3px 0 0" }} />
                <span style={{ width: "38%", height: (x.paid + x.fc) / max * 170, display: "flex", flexDirection: "column-reverse", borderRadius: "3px 3px 0 0", overflow: "hidden" }}><i style={{ flex: x.paid, background: C.paid }} /><i style={{ flex: x.fc, background: C.fc }} /></span>
              </span>
            </button>; })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(" + ms.length + ",minmax(56px,1fr))", gap: 10, minWidth: ms.length * 66 }}>
          {ms.map(x => { const pu = x.ot + x.sh, p = pu ? Math.round(x.ot / pu * 100) : null;
            return <div key={x.key} style={{ textAlign: "center", padding: "6px 0" }}><div style={{ fontSize: FZ.xs, fontWeight: x.key === cur ? 600 : 500, color: x.key === cur ? T.ink900 : T.ink500 }}>{mShort(x.key)}</div>
              {p != null && <div title={"À l’heure : " + eur(x.ot) + " · décalé : " + eur(x.sh)} style={{ height: 4, borderRadius: 2, background: T.red100, margin: "4px 18%", overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: p + "%", background: C.paid }} /></div>}</div>; })}
        </div>
      </div>}
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: FZ.xs, color: T.ink700, marginTop: 10 }}>
        {[["Initial", C.init, tot.init], ["Encaissé", C.paid, tot.paid], ["Prévu", C.fc, tot.fc]].map(([l, c, v]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 3, background: c }} />{l} <b style={{ fontWeight: 600 }}>{eur(v)}</b></span>)}
        <span>Petite barre sous le mois : part à l’heure (vert) / décalée (rouge)</span>
        {(m.nodate.init || m.nodate.fc) ? <span>Sans date : initial {eur(m.nodate.init)}, prévu {eur(m.nodate.fc)}</span> : null}
      </div>
    </section>
    <section style={{ ...card(), padding: "18px 20px" }} aria-label="Cash par PJ et par mois">
      <h2 style={h2s()}>Cash par PJ et par mois</h2>
      <div style={hints()}>Mois du paiement reçu, sinon de l’encaissement prévu · vert = encaissé, bleu = prévu · intensité selon le montant · cliquer sur une case pour le détail</div>
      <div style={{ overflow: "auto", maxHeight: "70dvh", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font }}>
        <thead><tr><th style={{ ...th, textAlign: "left", left: 0, zIndex: 3 }}>PJ</th>{cols.map(k => <th key={k} style={{ ...th, color: k === cur ? T.ink900 : T.ink500 }}>{mShort(k)}</th>)}<th style={th}>Total</th></tr></thead>
        <tbody>{pjs.map(pj => { const tt = cols.reduce((s, k) => s + cell(pj, k).reduce((a, x) => a + (Number(x.r.montant) || 0), 0), 0);
          return <tr key={pj}><td style={{ position: "sticky", left: 0, background: T.card, padding: "0 8px", height: 40, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap" }}><PjPlate pj={pj} /> <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{(doc.labels || {})[pj] || ""}</span></td>
            {cols.map(k => { const L = cell(pj, k), s = L.reduce((a, x) => a + (Number(x.r.montant) || 0), 0), allPaid = L.length && L.every(x => x.paid);
              return <td key={k} style={{ textAlign: "right", padding: "0 6px", borderBottom: "1px solid " + T.ink100 }}>{s ? <button type="button" onClick={() => onList(pj + " · " + mLabel(k), L.map(x => x.r))} style={{ border: "none", cursor: "pointer", fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, color: T.ink900, minWidth: 64, padding: "4px 6px", borderRadius: 6, background: "color-mix(in srgb," + (allPaid ? stageSoft().finProd.solid : stageSoft().arrivee.solid) + " " + Math.round(18 + s / maxCell * 50) + "%," + T.card + ")", fontVariantNumeric: "tabular-nums" }}>{kfmt(s)}</button> : <span style={{ color: T.ink300 }}>—</span>}</td>; })}
            <td style={{ textAlign: "right", padding: "0 8px", borderBottom: "1px solid " + T.ink100, fontWeight: 600, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums" }}>{kfmt(tt)}</td></tr>; })}</tbody>
      </table></div>
    </section>
  </>;
}

// ── Projets : une ligne par PJ (montant, encaissé, facturé, reste à facturer, prochain encaissement, avancement) ──────
export function CashProjets({ doc, today, onPj }) {
  const [sort, setSort] = useState({ col: "pj", dir: 1 });
  const L = pjList(doc.rows).map(pj => { const g = groupStats(doc.rows.filter(r => r.pj === pj), today), tot = pjTotal(doc, pj), tm = Math.max(0, tot - g.epc); return { pj, g, tot, tm, owner: (doc.owners || {})[pj] || "", label: (doc.labels || {})[pj] || "", pp: tm ? g.paid / tm : 0 }; });
  const K = { pj: x => x.pj, owner: x => x.owner, n: x => x.g.paidN, tot: x => x.tot, paid: x => x.g.paid, inv: x => x.g.inv, toBill: x => x.g.toBill, next: x => x.g.next || "9", pp: x => x.pp };
  const rows = [...L].sort((a, b) => { const x = K[sort.col](a), y = K[sort.col](b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
  const T0 = L.reduce((o, x) => ({ t: o.t + x.tot, p: o.p + x.g.paid, i: o.i + x.g.inv, b: o.b + x.g.toBill }), { t: 0, p: 0, i: 0, b: 0 });
  const td = { padding: "0 10px", height: 44, borderBottom: "1px solid " + T.ink100, fontSize: FZ.sm, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }, S = stageSoft();
  const th = (k, l, num) => { const on = sort.col === k; return <th key={k} scope="col" aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : undefined} style={{ position: "sticky", top: 0, background: T.card, fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: num ? "right" : "left", padding: "0 10px", height: 34, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" }}>
    <button type="button" onClick={() => setSort(s => (s.col === k ? { col: k, dir: -s.dir } : { col: k, dir: 1 }))} style={{ border: "none", background: "transparent", cursor: "pointer", font: "inherit", color: on ? T.ink900 : "inherit", fontWeight: on ? 600 : 500, padding: 0 }}>{l} <span aria-hidden="true" style={{ opacity: on ? 1 : .5 }}>{on ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button></th>; };
  return <section aria-label="Projets" style={{ ...card(), minWidth: 0 }}>
    <div style={{ overflow: "auto", minWidth: 0 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font }}>
      <thead><tr>{th("pj", "PJ")}{th("owner", "Responsable")}{th("n", "Jalons")}{th("tot", "Montant du projet", 1)}{th("paid", "Encaissé", 1)}{th("inv", "Facturé, en attente", 1)}{th("toBill", "Reste à facturer", 1)}{th("next", "Prochain encaissement")}{th("pp", "Avancement")}</tr></thead>
      <tbody>{rows.map(x => <tr key={x.pj} className="e-hov" onClick={() => onPj(x.pj)} style={{ cursor: "pointer" }}>
        <td style={td}><PjPlate pj={x.pj} /> <span style={{ color: T.ink700 }}>{x.label}</span></td><td style={{ ...td, color: T.ink700 }}>{x.owner || "—"}</td><td style={td}>{x.g.paidN} / {x.g.n} payés</td>
        <td style={{ ...td, textAlign: "right" }}>{eur(x.tot)}{x.g.epc ? <div style={{ fontSize: 11, color: T.ink500 }}>dont EPC {eur(x.g.epc)}</div> : null}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.paid)}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.inv)}</td><td style={{ ...td, textAlign: "right" }}>{eur(x.g.toBill)}</td>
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
