// v529 (maquettes v527-fiche-une-page.html + v528-fiche-saisie.html option B validées : « B pour la fiche saisie ») : page 1 de la fiche
// projet = le point de la semaine, sur une page, qui sert aussi de page 1 du rapport CdP.
//   bandeau des 5 feux (avec ceux de la semaine d'avant) · 1 le point (mot, décision, 4 chiffres comparés à S-1, actions et risques)
//   · 2 suivi des jalons (initial · prévu S-1 · prévu S · réel · écart, depuis l'ordo) et paiements (Cash in) · 3 composants achetés
//   (Achats) et évolution sur 6 semaines · 4 livrables produit · 5 frise.
// La saisie se fait une fois par semaine dans un panneau à droite « Semaine N » (la page reste visible) : pré-rempli avec la semaine
// d'avant, ce qui change est surligné, ce qui vient d'Achats, du Cash in et de l'ordo est rappelé sans saisie.
// Données (fiche projet, savePjMetaOverride) : weeks { "AAAA-SS": { at, by, gen, feux, why, decision, prod, comps, cash, dates, same } }
//   (une photo par semaine, 26 au plus : l'historique des semaines est gardé), et comme avant notes.gen, feux + notes[axe], actions,
//   decision { t, due }, pointAt, pointBy, pointPrev (compatibilité V523).
import React, { useContext, useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel, stageSoft } from "../theme";
import { ETAT_META } from "../pjMeta";
import { itemsOf, compPct, payPct, paiementsOf, fmtEur, composantsOf } from "../pjProgress";
import { FEUX, feuxOf, openMitigations } from "./Feux";
import { piecesArrived, ACHAT_ST } from "../pjDossier";
import { contractDatesOf } from "../penalties";
import { PjDialogCtx } from "../pjDialogCtx";
import { LeadChip, ChipUnit } from "./leadChips";
import { AF } from "../autoFocusOk";
import { notify } from "./SharedUI";
import { useUnsavedGuard } from "../unsavedGuard";
import { livrablesOfPj, livEcart, annonceOf, reportsOf } from "../livrables";

const todayIso = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
// semaine ISO « AAAA-SS » (deux chiffres : les clés se trient)
export const weekKey = iso => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-" + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, "0"); };
const wkNum = k => "S" + Number(String(k).slice(5));
const addDays = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
const FEU_C = { green: () => T.emerald600, yellow: () => T.amber500, red: () => T.red600 }, FEU_L = { green: "vert", yellow: "orange", red: "rouge" };
const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
const KEEP = 26;
export const pointUpToDate = meta => !!(meta && meta.pointAt && weekKey(meta.pointAt) === weekKey(todayIso()));
const weeksOf = meta => (meta && meta.weeks && typeof meta.weeks === "object" ? meta.weeks : {});
// la semaine enregistrée la plus récente avant `key` (repli : le pointPrev de la V523)
export function prevWeek(meta, key) {
  const W = weeksOf(meta), k = Object.keys(W).filter(x => x < key).sort().pop();
  if (k) return { key: k, ...W[k] };
  const p = meta && meta.pointPrev; return p && p.at ? { key: weekKey(p.at), gen: p.gen, feux: p.feux || {}, why: {} } : null;
}
// ce qui se remplit seul : production (avancement), composants (Achats, sinon la fiche), cash, dates de l'ordo
export function autoOf(r, meta, kpi, pieces) {
  const cp = compPct(meta);
  return { prod: kpi && kpi.pv != null ? Math.round(kpi.pv) : null, comps: pieces ? { n: pieces.n, t: pieces.t } : cp != null ? { pct: cp } : null,
    cash: payPct(meta, r.pj), dates: { arrivee: r.arrivee || null, debutProd: r.debutProd || null, tests: r.tests || null, depart: r.depart || null } };
}
const compTxt = c => (!c ? "—" : c.t != null ? c.n + " / " + c.t : c.pct + " %");
const compVal = c => (!c ? null : c.t != null ? c.n : c.pct);

const card = () => ({ background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, minWidth: 0 });
const th = { textAlign: "left", fontSize: 12, fontWeight: 500, color: "var(--wp-mut)", padding: "4px 6px", whiteSpace: "nowrap" };
const td = { padding: "6px 6px", fontSize: 13, borderTop: "1px solid var(--wp-line)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
function H({ n, children, sub, go, onGo }) {
  return <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
    {n && <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 999, background: T.ink900, color: T.card, display: "grid", placeItems: "center", fontSize: 11, flex: "none" }}>{n}</span>}
    {children}{sub && <small style={{ fontWeight: 500, fontSize: 12, color: T.ink500 }}>{sub}</small>}
    {go && <button type="button" onClick={onGo} style={{ marginLeft: "auto", border: "none", background: "transparent", color: T.accentInk, fontWeight: 600, fontSize: 12.5, cursor: "pointer", minHeight: 24, font: "inherit" }}>{go} ›</button>}</h3>;
}
function Dot({ v, size = 10 }) { return <i aria-hidden="true" style={{ display: "inline-block", width: size, height: size, borderRadius: 999, background: v ? FEU_C[v]() : T.line, flex: "none" }} />; }
function Delta({ v, unit = "", good = "up" }) {
  if (v == null) return <small style={{ fontSize: 12, color: T.ink500 }}>pas de S-1</small>;
  if (v === 0) return <small style={{ fontSize: 12, color: T.ink500 }}>= S-1</small>;
  const ok = good === "up" ? v > 0 : v < 0;
  return <small style={{ fontSize: 12, fontWeight: 600, color: ok ? T.emerald600 : T.red600 }}>{v > 0 ? "+" : "−"}{Math.abs(v)}{unit} vs S-1</small>;
}
function Row({ chip, tone, t, s }) {
  return <div style={{ display: "grid", gridTemplateColumns: "58px minmax(0,1fr)", gap: 10, alignItems: "center", padding: "5px 0", borderBottom: "1px solid " + T.line }}>
    <LeadChip tone={tone}>{chip}</LeadChip><span style={{ minWidth: 0, fontSize: 13 }}>{t}{s && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{s}</small>}</span></div>;
}
function Ecart({ d, txt }) {
  if (txt) return <span style={{ color: T.ink500 }}>{txt}</span>;
  if (d == null) return <span style={{ color: T.ink500 }}>—</span>;
  if (d === 0) return <span style={{ color: T.emerald600, fontWeight: 600 }}>✓</span>;
  return <span style={{ color: d > 0 ? T.red600 : T.emerald600, fontWeight: 600 }}>{d > 0 ? "+" : "−"}{Math.abs(d)} j</span>;
}

// ── la frise : initial hachuré, prévu par étape, départ, MaD, paiements, aujourd'hui ──────────────
function Frise({ r, ini, mad, pays, t0 }) {
  const S = stageSoft(), pts = [ini && ini.arrivee, ini && ini.depart, r.arrivee, r.tests, r.depart, mad, t0, ...pays.map(p => p.doneAt || p.encPrevue || p.factPrevue)].filter(Boolean).sort();
  if (pts.length < 2) return <span style={{ fontSize: 13, color: T.ink500 }}>Pas encore de dates pour tracer la frise</span>;
  const lo = addDays(pts[0], -10), hi = addDays(pts[pts.length - 1], 14), span = Math.max(1, days(lo, hi)), x = d => (days(lo, d) / span * 100) + "%";
  const w = (a, b) => Math.max(0.6, days(a, b) / span * 100) + "%";
  const months = []; for (let d = lo.slice(0, 8) + "01"; d <= hi; d = addDays(d, 32).slice(0, 8) + "01") if (d >= lo) months.push(d);
  const lane = (label, kids) => <div style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr)", alignItems: "center", gap: 8, minHeight: 24 }}>
    <span style={{ fontSize: 12, color: T.ink500 }}>{label}</span><div style={{ position: "relative", height: 16 }}>{kids}</div></div>;
  const bar = (a, b, bg, k, title) => a && b && b >= a ? <span key={k} title={title} style={{ position: "absolute", left: x(a), width: w(a, b), top: 3, height: 10, borderRadius: 4, background: bg }} /> : null;
  const mark = (d, label, col, k) => d ? <span key={k} style={{ position: "absolute", left: x(d), top: -2, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center" }}>
    <i aria-hidden="true" style={{ width: 9, height: 9, transform: "rotate(45deg)", background: col, borderRadius: 2 }} /><small style={{ fontSize: 11, color: T.ink700, whiteSpace: "nowrap", marginTop: 1 }}>{label}</small></span> : null;
  const sR = S.production, sT = S.tests, sD = S.depart;
  return <div role="img" aria-label={"Frise du projet : départ prévu le " + fd(r.depart) + (ini && ini.depart ? ", initial le " + fd(ini.depart) : "") + (mad ? ", MaD contractuelle le " + fd(mad) : "")} style={{ position: "relative", display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
    <div style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr)", gap: 8 }}><span /><div style={{ position: "relative", height: 14 }}>{months.map(m => <small key={m} style={{ position: "absolute", left: x(m), fontSize: 11, color: T.ink500 }}>{new Date(m + "T12:00:00").toLocaleDateString("fr-FR", { month: "short" })}</small>)}</div></div>
    {lane("Initial", [bar(ini && ini.arrivee, ini && ini.tests, "repeating-linear-gradient(135deg," + T.ink300 + " 0 3px,transparent 3px 6px)", "a", "production initiale"), bar(ini && ini.tests, ini && ini.depart, "repeating-linear-gradient(135deg," + T.ink500 + " 0 3px,transparent 3px 6px)", "b", "tests initiaux")])}
    {lane("Prévu", [bar(r.arrivee, r.tests || r.depart, sR.solid, "a", "production"), bar(r.tests, r.depart, sT.solid, "b", "tests")])}
    {lane("Jalons", [mark(r.depart, "Départ " + fd(r.depart), sD.solid, "d"), mad && mad !== r.depart ? mark(mad, "MaD " + fd(mad), T.navy700 || T.ink700, "m") : null])}
    {pays.length > 0 && lane("Paiements", pays.map((p, i) => { const d = p.doneAt || p.encPrevue || p.factPrevue; return d ? <span key={i} title={p.label + (p.done ? " · reçu" : "")} style={{ position: "absolute", left: x(d), top: 1, transform: "translateX(-50%)", fontSize: 11, fontWeight: 600, padding: "0 5px", borderRadius: 999, background: p.done ? T.emerald100 : T.surfaceAlt, color: p.done ? T.emerald600 : T.ink700, whiteSpace: "nowrap" }}>{p.pct != null ? Math.round(p.pct) + " %" : "€"}</span> : null; }))}
    <span aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: "calc(80px + (100% - 80px) * " + (days(lo, t0) / span) + ")", width: 2, background: T.red600, opacity: .7 }} />
  </div>;
}

// ── la page 1 ───────────────────────────────────────────────────────────────────────────────────
export function WeeklyPoint({ r, meta, ini, kpi, pjDelays, setZone, onSave, canEdit, who, livrables }) {
  const ctx = useContext(PjDialogCtx) || {};
  const [open, setOpen] = useState(false);
  const t0 = todayIso(), cur = weekKey(t0), W = weeksOf(meta), prev = prevWeek(meta, cur), upd = pointUpToDate(meta);
  const notes = meta.notes || {}, feux = feuxOf(meta), pf = (prev && prev.feux) || {};
  const acts = itemsOf(meta, "actions"), openA = acts.filter(a => !a.done), mits = openMitigations(meta);
  const pieces = (() => { try { return ctx.achatsDoc ? piecesArrived(ctx.achatsDoc, r.pj, t0) : null; } catch (e) { return null; } })();
  const auto = autoOf(r, meta, kpi, pieces), pays = paiementsOf(meta, r.pj).filter(p => !p.epc), cd = contractDatesOf(meta), mad = cd.mad || null;
  const em = ETAT_META[r.etat], shipped = r.etat === "SHIPPED", liv = livrablesOfPj(livrables, r.pj);
  const pd = (prev && prev.dates) || {};
  // 1 · quatre chiffres comparés à S-1
  const dProd = prev && prev.prod != null && auto.prod != null ? auto.prod - prev.prod : null;
  const dComp = prev && compVal(prev.comps) != null && compVal(auto.comps) != null ? compVal(auto.comps) - compVal(prev.comps) : null;
  const dCash = prev && prev.cash != null && auto.cash != null ? auto.cash - prev.cash : null;
  const dDep = pd.depart && r.depart ? days(pd.depart, r.depart) : null;
  const tile = (l, v, delta) => <div style={{ background: T.surface, borderRadius: 12, padding: "8px 10px", minWidth: 0 }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{l}</span>
    <b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 600, lineHeight: 1.2, fontVariantNumeric: "tabular-nums" }}>{v}</b>{delta}</div>;
  // 2 · jalons
  const real = (k, d) => (!d ? null : k === "depart" ? (shipped ? d : null) : d <= t0 ? d : null);
  const J = [["arrivee", "Arrivée"], ["debutProd", "Début production"], ["tests", "Tests"], ["depart", "Départ"]].map(([k, l]) => {
    const i = ini ? ini[k] || null : null, s = r[k] || null, re = real(k, s), ref = re || s;
    return { k, l, i, p: pd[k] || null, s, re, d: i && ref ? days(i, ref) : null };
  });
  // 3 · évolution sur 6 semaines (la semaine en cours : valeurs du moment si elle n'est pas encore enregistrée)
  const wks = []; for (let i = 5; i >= 0; i--) wks.push(weekKey(addDays(t0, -7 * i)));
  const snap = k => (k === cur ? { ...(W[k] || { feux, gen: notes.gen }), ...auto, live: !W[k] } : W[k] || null);
  const lateAch = pieces ? pieces.pos.filter(p => p.retard) : [];
  return <section aria-labelledby="wp-h" style={{ display: "flex", flexDirection: "column", gap: 10, "--wp-mut": T.ink500, "--wp-line": T.line }}>
    <h2 id="wp-h" className="enogia-sr">Point de la semaine</h2>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", alignItems: "center", height: 28, padding: "0 12px", borderRadius: 999, fontSize: 12, fontWeight: 600, background: upd ? T.emerald100 : T.amber100, color: upd ? T.emerald600 : T.amber600 }}>{upd ? wkNum(cur) + " validée le " + fd(meta.pointAt) + (meta.pointBy ? " · " + meta.pointBy : "") : wkNum(cur) + " à remplir"}</span>
      {prev && <small style={{ fontSize: 12, color: T.ink500 }}>comparée à {wkNum(prev.key)}</small>}
      <span style={{ flex: 1 }} />
      {canEdit && <button type="button" style={btn(upd ? "sec" : "pri", "sm")} onClick={() => setOpen(true)}>{upd ? "Modifier la " + wkNum(cur) : "Remplir la " + wkNum(cur)}</button>}
    </div>
    {/* bandeau : les 5 feux et ceux de S-1 */}
    <div style={{ ...card(), padding: "10px 12px" }}><div className="enogia-wp-feux" style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 8 }}>{FEUX.map(([k, l]) => { const v = feux[k], pv = pf[k];
      return <button key={k} type="button" onClick={() => setZone("week")} className="e-hov" style={{ "--e-hov-bg": T.surfaceAlt, all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", borderRadius: 12, padding: "7px 10px", background: v === "red" ? T.red100 : T.surface, minWidth: 0 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600 }}><Dot v={v} />{l}</span>
        <small style={{ display: "block", fontSize: 11.5, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v ? FEU_L[v] : "non renseigné"}{prev ? " · " + wkNum(prev.key) + " " + (pv ? FEU_L[pv] : "—") : ""}</small></button>; })}</div></div>
    {/* 1 · le point */}
    <div className="enogia-wp2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)", gap: 10 }}>
      <div style={card()}><H n="1" sub={upd ? "validé le " + fd(meta.pointAt) : "à faire cette semaine"}>Le point de la semaine</H>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{String(notes.gen || "").trim() || <span style={{ color: T.ink500 }}>Pas encore de mot cette semaine</span>}</p>
        {prev && prev.gen && <small style={{ fontSize: 12, color: T.ink500 }}>{wkNum(prev.key)} : « {String(prev.gen).slice(0, 160)} »</small>}
        {meta.decision && meta.decision.t && <div style={{ background: T.amber100, color: T.ink900, borderRadius: 12, padding: "8px 10px", fontSize: 13 }}><b style={{ display: "block", fontSize: 12, color: T.amber600 }}>Décision demandée{meta.decision.due ? " · avant le " + fd(meta.decision.due) : ""}</b>{meta.decision.t}</div>}
        <div className="enogia-wp-kpis" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8, marginTop: "auto" }}>
          {tile("Production", auto.prod != null ? auto.prod + " %" : "—", <Delta v={dProd} unit=" pts" />)}
          {tile("Composants", compTxt(auto.comps), <Delta v={dComp} />)}
          {tile("Cash reçu", auto.cash != null ? auto.cash + " %" : "—", <Delta v={dCash} unit=" pts" />)}
          {tile("Départ", fd(r.depart), <Delta v={dDep} unit=" j" good="down" />)}
        </div></div>
      <div style={card()}><H sub={openA.length + " action" + (openA.length > 1 ? "s" : "") + " · " + mits.length + " risque" + (mits.length > 1 ? "s" : "")} go="Feux, actions, retards" onGo={() => setZone("week")}>Actions et risques</H>
        {openA.slice(0, 4).map(a => { const dd = a.due ? days(t0, a.due) : null; return <Row key={a.id} tone={dd != null && dd < 0 ? "bad" : dd != null && dd <= 7 ? "warn" : ""} chip={dd == null ? "—" : dd < 0 ? <>{-dd} j<ChipUnit>retard</ChipUnit></> : "J-" + dd} t={a.text} s={a.createdAt ? "depuis le " + fd(a.createdAt) : ""} />; })}
        {mits.slice(0, 3).map(m => <Row key={m.id} tone="warn" chip="risque" t={m.risk || m.text} s={m.measure ? "mitigation : " + m.measure : ""} />)}
        {(pjDelays || []).slice(0, 2).map(d => <Row key={d.id} tone="bad" chip={d.days + " j"} t={d.type} s={d.note || "retard déclaré"} />)}
        {!openA.length && !mits.length && !(pjDelays || []).length && <span style={{ fontSize: 13, color: T.ink500 }}>Aucune action ouverte ni risque</span>}
        <small style={{ fontSize: 12, color: T.ink500, marginTop: "auto" }}>Étape : {em ? em.label : "—"}{kpi && kpi.toDepart != null && !shipped ? " · départ dans " + kpi.toDepart + " j" : ""}</small></div>
    </div>
    {/* 2 · jalons et paiements */}
    <div className="enogia-wp2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)", gap: 10 }}>
      <div style={card()}><H n="2" sub={"initial · " + (prev ? wkNum(prev.key) : "S-1") + " · " + wkNum(cur) + " · réel"} go="Contrat et dates" onGo={() => setZone("planning")}>Suivi des jalons</H>
        <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>Jalon</th><th scope="col" style={th}>Initial</th><th scope="col" style={th}>{prev ? wkNum(prev.key) : "S-1"}</th><th scope="col" style={th}>{wkNum(cur)}</th><th scope="col" style={th}>Réel</th><th scope="col" style={{ ...th, textAlign: "right" }}>Écart</th></tr></thead>
          <tbody>{J.map(j => <tr key={j.k}><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>{j.l}</th><td style={td}>{fd(j.i)}</td>
            <td style={{ ...td, color: T.ink500 }}>{fd(j.p)}</td><td style={{ ...td, fontWeight: j.p && j.s && j.p !== j.s ? 600 : 400, color: j.p && j.s && j.p !== j.s ? T.amber600 : T.ink900 }}>{fd(j.s)}</td>
            <td style={td}>{fd(j.re)}</td><td style={{ ...td, textAlign: "right" }}><Ecart d={j.d} /></td></tr>)}
            {mad && <tr><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>MaD contractuelle</th><td style={td}>{fd(mad)}</td><td style={{ ...td, color: T.ink500 }}>{fd(mad)}</td><td style={td}>{fd(mad)}</td><td style={td}>—</td>
              <td style={{ ...td, textAlign: "right" }}>{r.depart ? <Ecart txt={days(r.depart, mad) >= 0 ? "marge " + days(r.depart, mad) + " j" : null} d={days(r.depart, mad) < 0 ? -days(r.depart, mad) : null} /> : "—"}</td></tr>}
          </tbody></table></div>
        <small style={{ fontSize: 12, color: T.ink500 }}>Dates de l'ordo ; la colonne {prev ? wkNum(prev.key) : "S-1"} est celle enregistrée au point d'avant. Écart = réel (sinon prévu) − initial</small></div>
      <div style={card()}><H sub="source : Cash in" go="Finance" onGo={() => setZone("finance")}>Jalons de paiement</H>
        {pays.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>Jalon</th><th scope="col" style={{ ...th, textAlign: "right" }}>Montant</th><th scope="col" style={th}>État</th></tr></thead>
          <tbody>{pays.slice(0, 6).map(p => { const st = p.done ? ["reçu " + fd(p.doneAt), T.emerald600] : p.k === "late" ? ["en retard" + (p.retard ? " · " + p.retard + " j" : ""), T.red600] : p.k === "invoiced" ? ["facturé", T.ink700] : ["à facturer " + fd(p.factPrevue || p.encPrevue), T.ink500];
            return <tr key={p.id}><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left", whiteSpace: "normal" }}>{p.label}{p.pct != null ? <small style={{ color: T.ink500, fontWeight: 400 }}> · {Math.round(p.pct)} %</small> : null}</th>
              <td style={{ ...td, textAlign: "right" }}>{p.montant ? fmtEur(p.montant) : "—"}</td><td style={{ ...td, color: st[1], fontWeight: p.done || p.k === "late" ? 600 : 400 }}>{st[0]}</td></tr>; })}</tbody></table>
          : <span style={{ fontSize: 13, color: T.ink500 }}>Pas de jalon de paiement lié dans le Cash in</span>}
        <small style={{ fontSize: 12, color: T.ink500, marginTop: "auto" }}>Cash reçu = part des montants encaissés (hors EPC)</small></div>
    </div>
    {/* 3 · composants et évolution */}
    <div className="enogia-wp2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.15fr)", gap: 10 }}>
      <div style={card()}><H n="3" sub={pieces ? pieces.n + " / " + pieces.t + " reçus · source Achats" : "source : fiche (Achats non lié)"}>Composants achetés</H>
        {pieces ? (pieces.pos.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>PO</th><th scope="col" style={{ ...th, textAlign: "right" }}>Lignes</th><th scope="col" style={th}>Prévu</th><th scope="col" style={th}>État</th></tr></thead>
          <tbody>{[...lateAch, ...pieces.pos.filter(p => !p.retard)].slice(0, 7).map(p => <tr key={p.numero}><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left", fontFamily: T.fontMono }}>{p.numero}</th><td style={{ ...td, textAlign: "right" }}>{p.lignes}</td><td style={td}>{fd(p.livraison)}</td>
            <td style={{ ...td, color: p.retard ? T.red600 : p.statut === "livre" ? T.emerald600 : T.ink700, fontWeight: p.retard ? 600 : 400 }}>{p.retard ? "en retard · " + days(p.livraison, t0) + " j" : (ACHAT_ST.find(s => s[0] === p.statut) || [0, p.statut])[1]}</td></tr>)}</tbody></table>
          : <span style={{ fontSize: 13, color: T.ink500 }}>Aucune commande passée{pieces.aCommander ? " · " + pieces.aCommander + " ligne(s) à commander" : ""}</span>)
          : <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{composantsOf(meta).map(c => <span key={c.id} style={{ fontSize: 12, padding: "3px 9px", borderRadius: 999, background: c.inst ? T.emerald100 : T.surface, color: c.inst ? T.emerald600 : T.ink700 }}>{c.inst ? "✓ " : c.cmd ? "PO · " : ""}{c.label}</span>)}</div>}
        {pieces && pieces.pos.length > 7 && <small style={{ fontSize: 12, color: T.ink500 }}>{pieces.pos.length - 7} autre(s) commande(s) dans Achats</small>}</div>
      <div style={card()}><H sub="une colonne par point enregistré">Évolution sur 6 semaines</H>
        <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}><span className="enogia-sr">Indicateur</span></th>{wks.map(k => <th key={k} scope="col" style={{ ...th, textAlign: "center", color: k === cur ? T.ink900 : "var(--wp-mut)", fontWeight: k === cur ? 600 : 500 }}>{wkNum(k)}</th>)}</tr></thead>
          <tbody>{FEUX.map(([f, l]) => <tr key={f}><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>{l}</th>{wks.map(k => { const s = snap(k), v = s && s.feux ? s.feux[f] : null; return <td key={k} style={{ ...td, textAlign: "center" }}>{s ? <><Dot v={v} /><span className="enogia-sr">{v ? FEU_L[v] : "non renseigné"}</span></> : <span style={{ color: T.ink300 }}>·</span>}</td>; })}</tr>)}
            <tr><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>Production</th>{wks.map(k => { const s = snap(k); return <td key={k} style={{ ...td, textAlign: "center" }}>{s && s.prod != null ? s.prod + " %" : "—"}</td>; })}</tr>
            <tr><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>Composants</th>{wks.map(k => { const s = snap(k); return <td key={k} style={{ ...td, textAlign: "center" }}>{s ? compTxt(s.comps) : "—"}</td>; })}</tr>
            <tr><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>Départ prévu</th>{wks.map((k, i) => { const s = snap(k), d = s && s.dates ? s.dates.depart : null, p = i ? snap(wks[i - 1]) : null, pdp = p && p.dates ? p.dates.depart : null;
              return <td key={k} style={{ ...td, textAlign: "center", color: d && pdp && d > pdp ? T.red600 : T.ink900, fontWeight: d && pdp && d !== pdp ? 600 : 400 }}>{fd(d)}</td>; })}</tr>
          </tbody></table></div>
        <small style={{ fontSize: 12, color: T.ink500 }}>{W[cur] ? "" : wkNum(cur) + " : valeurs du moment, enregistrées en validant la semaine · "}un point manquant reste vide</small></div>
    </div>
    {/* 4 · livrables produit */}
    {liv.length > 0 && <div style={card()}><H n="4" sub={liv.filter(l => !l.livre).length + " en attente · source : Livrables produit"}>Livrables produit</H>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>Livrable</th><th scope="col" style={th}>Deadline</th><th scope="col" style={th}>Annoncé</th><th scope="col" style={th}>État</th><th scope="col" style={{ ...th, textAlign: "right" }}>Écart</th></tr></thead>
        <tbody>{liv.slice(0, 6).map(l => { const e = livEcart(l), late = !l.livre && l.deadline && l.deadline < t0;
          return <tr key={l.id}><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left", whiteSpace: "normal" }}>{l.nom}</th><td style={td}>{fd(l.deadline)}</td><td style={td}>{annonceOf(l) ? fd(annonceOf(l)) : "pas annoncée"}{reportsOf(l) ? <small style={{ color: T.ink500 }}> · {reportsOf(l)} report{reportsOf(l) > 1 ? "s" : ""}</small> : null}</td>
            <td style={{ ...td, color: l.livre ? T.emerald600 : late ? T.red600 : T.ink700, fontWeight: l.livre || late ? 600 : 400 }}>{l.livre ? "livré " + fd(l.livreAt) : late ? "en retard" : "en attente"}</td><td style={{ ...td, textAlign: "right" }}><Ecart d={e} /></td></tr>; })}</tbody></table></div>}
    {/* 5 · frise */}
    <div style={card()}><H n={liv.length > 0 ? "5" : "4"} sub="initial hachuré · prévu en couleur · paiements · aujourd'hui en rouge">Frise du projet</H><Frise r={r} ini={ini} mad={mad} pays={pays} t0={t0} /></div>
    {open && <WeekPanel who={who} r={r} meta={meta} cur={cur} prev={prev} auto={auto} pieces={pieces} drift={kpi && kpi.driftDepart} hasDelay={(pjDelays || []).length > 0} onSave={onSave} onClose={() => setOpen(false)} onDelays={() => { setOpen(false); setZone("week"); }} />}
  </section>;
}

// ── le panneau « Semaine N » (option B) ─────────────────────────────────────────────────────────
function WeekPanel({ r, meta, cur, prev, auto, pieces, drift, hasDelay, onSave, onClose, onDelays, who }) {
  const notes = meta.notes || {}, t0 = todayIso(), W = weeksOf(meta), base = W[cur] || null;
  const p = prev || {}, pf = p.feux || {}, pw = p.why || {};
  // pré-remplie : la semaine déjà commencée, sinon la semaine d'avant (sinon l'état actuel de la fiche)
  const g0 = base ? base.gen : p.gen != null ? p.gen : notes.gen || "";
  const f0 = base ? base.feux || {} : prev ? { ...pf } : { ...feuxOf(meta) };
  const w0 = Object.fromEntries(FEUX.map(([k]) => [k, (base && base.why ? base.why[k] : pw[k]) || notes[k] || ""]));
  const [gen, setGen] = useState(g0 || ""), [feux, setFeux] = useState(f0), [why, setWhy] = useState(w0);
  const [acts, setActs] = useState(itemsOf(meta, "actions")), [nt, setNt] = useState(""), [ndue, setNdue] = useState("");
  const [dec, setDec] = useState((meta.decision && meta.decision.t) || ""), [decDue, setDecDue] = useState((meta.decision && meta.decision.due) || "");
  const [busy, setBusy] = useState(false);
  const dirty = gen !== (g0 || "") || JSON.stringify(feux) !== JSON.stringify(f0) || JSON.stringify(why) !== JSON.stringify(w0) || JSON.stringify(acts) !== JSON.stringify(itemsOf(meta, "actions")) || dec !== ((meta.decision && meta.decision.t) || "");
  useUnsavedGuard(dirty);
  const redMissing = FEUX.filter(([k]) => feux[k] === "red" && !String(why[k] || "").trim()).map(([, l]) => l);
  const chg = (a, b) => (prev ? a !== b : false);
  const by = (who || "").trim() || meta.pointBy || "";
  const keepWeeks = add => { const all = { ...W, ...add }, ks = Object.keys(all).sort().slice(-KEEP); return Object.fromEntries(ks.map(k => [k, all[k]])); };
  const save = async same => {
    if (!same && redMissing.length) { notify("Expliquez le feu rouge : " + redMissing.join(", "), "warn"); return; }
    const g = same ? (p.gen != null ? p.gen : notes.gen || "") : gen.trim(), f = same ? (prev ? { ...pf } : feuxOf(meta)) : feux, wy = same ? { ...pw } : why;
    const d = same ? (meta.decision || null) : dec.trim() ? { t: dec.trim(), due: decDue || null } : null;
    const snapW = { at: t0, by, gen: g, feux: f, why: wy, decision: d, ...auto, ...(same ? { same: true } : {}) };
    const patch = { weeks: keepWeeks({ [cur]: snapW }), notes: { ...notes, gen: g, ...Object.fromEntries(FEUX.map(([k]) => [k, wy[k] || ""])) }, notesAt: new Date().toISOString(), feux: f, feuxAt: t0,
      ...(same ? {} : { actions: acts, semAt: t0 }), decision: d, pointAt: t0, pointBy: by,
      ...(meta.pointAt && weekKey(meta.pointAt) !== cur ? { pointPrev: { gen: notes.gen || "", feux: feuxOf(meta), at: meta.pointAt } } : {}) };
    setBusy(true); const ok = await onSave(patch); setBusy(false); if (ok === false) return;
    notify(same ? wkNum(cur) + " validée : rien n'a changé" : wkNum(cur) + " enregistrée", "ok"); onClose(); };
  const inp = { borderRadius: 10, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, padding: "8px 10px", font: "inherit", fontSize: 14, boxSizing: "border-box", width: "100%" };
  const mark = on => (on ? { boxShadow: "0 0 0 2px " + T.amber500, borderColor: T.amber500 } : null);
  const tag = t => <span style={{ fontSize: 11.5, fontWeight: 600, color: T.amber600, background: T.amber100, borderRadius: 999, padding: "1px 8px" }}>{t}</span>;
  const lab = (t, extra) => <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 600, color: T.ink700 }}>{t}{extra}</span>;
  const addAct = () => { if (!nt.trim()) return; setActs(L => [...L, { id: uid(), text: nt.trim(), createdAt: t0, done: false, doneAt: null, due: ndue || null }]); setNt(""); setNdue(""); };
  const pv = prev ? wkNum(prev.key) : "";
  return createPortal(<div role="dialog" aria-modal="true" aria-label={wkNum(cur) + " · " + r.pj} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    className="enogia-wp-panel" style={{ ...glassPanel(), position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 1200, width: "min(460px, 100vw)", border: "none", borderRadius: "20px 0 0 20px", boxShadow: T.shadowLg, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "16px 18px 6px" }}><span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{wkNum(cur)} · {r.pj}</b>
      <span style={{ color: T.ink500, fontSize: 12.5 }}>{base ? "déjà enregistrée le " + fd(base.at) + " · modifiable" : prev ? "pré-remplie avec la " + pv + " · ce qui change est surligné" : "première semaine enregistrée"}</span></span>
      <button type="button" onClick={onClose} style={btn("sec", "sm")}>Fermer</button></div>
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "6px 18px 12px", display: "flex", flexDirection: "column", gap: 12 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>{lab("Mon mot", chg(gen.trim(), String(p.gen || "").trim()) ? tag("modifié") : null)}
        <textarea autoFocus={AF} value={gen} onChange={e => setGen(e.target.value)} maxLength={400} style={{ ...inp, minHeight: 84, ...mark(chg(gen.trim(), String(p.gen || "").trim())) }} placeholder="Où en est le projet, ce qui bloque, ce qui vient" /></label>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{lab("Mes 5 feux", <small style={{ fontWeight: 500, color: T.ink500 }}>un rouge demande une explication</small>)}
        {FEUX.map(([k, l]) => { const c = chg(feux[k] || null, pf[k] || null); return <div key={k} style={{ display: "grid", gridTemplateColumns: "108px minmax(0,1fr)", gap: 8, alignItems: "start" }}>
          <span style={{ fontSize: 13, fontWeight: 500, paddingTop: 5 }}>{l}</span>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
            <span role="radiogroup" aria-label={"Feu " + l} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>{["green", "yellow", "red"].map(v => <button key={v} type="button" role="radio" aria-checked={feux[k] === v} onClick={() => setFeux(f => ({ ...f, [k]: f[k] === v ? undefined : v }))}
              style={{ minWidth: 62, minHeight: 28, border: "none", borderRadius: 8, cursor: "pointer", font: "inherit", fontSize: 12, fontWeight: 600, background: feux[k] === v ? FEU_C[v]() : T.surface, color: feux[k] === v ? T.onFill : T.ink700 }}>{FEU_L[v]}</button>)}
              {c && tag(pv + " " + (pf[k] ? FEU_L[pf[k]] : "—") + " → " + (feux[k] ? FEU_L[feux[k]] : "—"))}</span>
            {feux[k] === "red" && <textarea value={why[k]} onChange={e => setWhy(w => ({ ...w, [k]: e.target.value }))} aria-label={"Pourquoi " + l + " est rouge"} placeholder="Pourquoi, et la mitigation" style={{ ...inp, minHeight: 52, fontSize: 13, borderColor: String(why[k] || "").trim() ? T.fieldLine : T.red600 }} />}
          </div></div>; })}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>{lab("Décision à demander", <small style={{ fontWeight: 500, color: T.ink500 }}>facultatif</small>)}
        <div style={{ display: "flex", gap: 6 }}><input value={dec} onChange={e => setDec(e.target.value)} placeholder="ex. valider le transport express" aria-label="Décision demandée" style={{ ...inp, flex: 1, ...mark(chg(dec.trim(), String((p.decision && p.decision.t) || (meta.decision && meta.decision.t) || "").trim())) }} />
          <input type="date" value={decDue} onChange={e => setDecDue(e.target.value)} aria-label="Décision avant le" style={{ ...inp, width: 150 }} /></div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{lab("Mes actions", <small style={{ fontWeight: 500, color: T.ink500 }}>cochez ce qui est fait</small>)}
        {acts.filter(a => !a.done || a.doneAt === t0).map(a => <label key={a.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "5px 0", borderBottom: "1px solid " + T.line, cursor: "pointer" }}>
          <input type="checkbox" checked={!!a.done} onChange={e => setActs(L => L.map(x => (x.id === a.id ? { ...x, done: e.target.checked, doneAt: e.target.checked ? t0 : null, status: e.target.checked ? "done" : "todo" } : x)))} />
          <span style={{ textDecoration: a.done ? "line-through" : "none", color: a.done ? T.ink500 : T.ink900 }}>{a.text}</span>
          <span style={{ fontSize: 12, color: a.due && a.due < t0 && !a.done ? T.red600 : T.ink500 }}>{a.due ? fd(a.due) : ""}</span></label>)}
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}><input value={nt} onChange={e => setNt(e.target.value)} placeholder="Nouvelle action" aria-label="Nouvelle action" style={{ ...inp, flex: 1 }} onKeyDown={e => { if (e.key === "Enter") addAct(); }} />
          <input type="date" value={ndue} onChange={e => setNdue(e.target.value)} aria-label="Échéance de la nouvelle action" style={{ ...inp, width: 142 }} />
          <button type="button" disabled={!nt.trim()} title={!nt.trim() ? "Écrivez d'abord l'action" : undefined} onClick={addAct} style={btn("sec", "sm")}>Ajouter</button></div></div>
      <div style={{ borderRadius: 12, background: T.surface, padding: "9px 11px", fontSize: 12.5, color: T.ink700, lineHeight: 1.5 }}><b style={{ fontWeight: 600 }}>Déjà à jour, sans saisie</b> : production {auto.prod != null ? auto.prod + " %" : "—"} (avancement) · composants {compTxt(auto.comps)} ({pieces ? "Achats" : "fiche"}) · cash reçu {auto.cash != null ? auto.cash + " %" : "—"} (Cash in) · départ {fd(r.depart)} et jalons (ordo)</div>
      {drift > 0 && !hasDelay && <div style={{ borderRadius: 12, background: T.amber100, color: T.amber600, padding: "9px 11px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <b style={{ fontWeight: 600 }}>Départ à +{drift} j de l'initial sans cause déclarée</b><span style={{ flex: 1 }} /><button type="button" style={btn("sec", "sm")} onClick={onDelays}>Déclarer la cause</button></div>}
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 18px 16px", borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
      <button type="button" disabled={busy || !prev} title={!prev ? "Pas de semaine précédente à reprendre" : undefined} style={btn("sec", "md")} onClick={() => save(true)}>Rien n'a changé</button>
      <span style={{ flex: 1 }} /><button type="button" disabled={busy} style={btn("pri", "md")} onClick={() => save(false)}>Valider la {wkNum(cur)}</button></div>
  </div>, document.body);
}
