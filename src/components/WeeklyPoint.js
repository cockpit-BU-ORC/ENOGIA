// v534 (maquette v533-fiche-projet.html, « Go les deux ») : la fiche projet, élément central du partage d'informations des chefs de projet.
//   Point : barre de la semaine (ce qui est fait) · le projet en un coup d'œil (les 5 voyants sur fond nuit, 4 chiffres comparés à S-1, la
//   frise avec le départ de chaque machine) · le mot, les actions, les risques et mitigations (trois cadrans égaux) · ce qui a bougé,
//   composants, paiements, livrables (quatre petits cadrans égaux) · les machines du projet.
//   Multi-ORC : PJ482-1, -2, -3 forment un projet ; le point se fait une fois pour le projet et s'écrit dans chaque machine (sauf celles
//   marquées « point séparé », meta.pointSolo) ; une action, un risque ou un voyant peut viser une seule machine (item.scope = le PJ).
//   La même lecture fait la page 1 du rapport chef de projet (cdpPptx.js, weekSlide).
// Données (fiche projet) : weeks { "AAAA-SS": { at, by, gen, feux, why, feuxScope, decision, prod, comps, cash, dates, same } } (26 semaines),
//   notes.gen, feux + notes[axe] + feuxScope, actions [{ id, text, due, done, doneAt, createdAt, scope }], mitigations [{ id, risk, measure,
//   level, scope, done, doneAt, createdAt }], decision { t, due }, pointAt, pointBy, pointPrev (compatibilité V523), pointSolo.
import React, { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel, stageSoft } from "../theme";
import { ETAT_META } from "../pjMeta";
import { itemsOf, compPct, payPct, paiementsOf, fmtEur, mitParts } from "../pjProgress";
import { FEUX, feuxOf, worstFeu } from "./Feux";
import { piecesArrived } from "../pjDossier";
import { contractDatesOf, siblingsOf, pjBase } from "../penalties";
import { PjDialogCtx } from "../pjDialogCtx";
import { useCashin } from "../useCashin";
import { AF } from "../autoFocusOk";
import { notify } from "./SharedUI";
import { useUnsavedGuard } from "../unsavedGuard";
import { celebrate } from "../validateFx"; // v653
import { dateWords } from "../dateWords"; // v772
import { livrablesOfPj, annonceOf, histOf } from "../livrables";
// v573 (revue) : l'échéance d'une action s'écrit « due » ici, « deadline » dans l'ancienne liste et « Sur plusieurs projets… » — on lit les deux
const dueOf = a => (a && (a.due || a.deadline)) || null;

const todayIso = () => new Date().toLocaleDateString("sv-SE");
// v772 : une date s'écrit en mots (« 29 déc. », l'année seulement si ce n'est pas l'année en cours)
const fd = iso => dateWords(iso && String(iso).slice(0, 10));
// semaine ISO « AAAA-SS » (deux chiffres : les clés se trient)
export const weekKey = iso => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-" + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, "0"); };
const wkNum = k => "S" + Number(String(k).slice(5));
export const weekLabel = () => wkNum(weekKey(todayIso()));
const addDays = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
const sgn = (d, u = " j") => (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d) + u;
const FEU_C = { green: () => T.emerald600, yellow: () => T.amber500, red: () => T.red600 };
const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
const KEEP = 26;
export const LV = [["green", "Bon"], ["yellow", "Vigilance"], ["red", "À risque"]];
export const lvName = v => (LV.find(x => x[0] === v) || [0, "non renseigné"])[1];
export const RISK_LV = [["high", "élevé"], ["mid", "moyen"], ["low", "faible"]];
const riskName = v => (RISK_LV.find(x => x[0] === v) || RISK_LV[1])[1];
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
const piecesOf = (achatsDoc, pj) => { try { return achatsDoc ? piecesArrived(achatsDoc, pj, todayIso()) : null; } catch (e) { return null; } };
// les machines qui partagent le point : le projet (PJ482-1, -2…) sans celles marquées « point séparé » ; une machine en point séparé est seule
export function groupOf(rows, r, getMeta) {
  const sib = siblingsOf(rows, r.pj), solo = x => !!((getMeta(x.pj, x) || {}).pointSolo);
  if (sib.length < 2 || solo(r)) return [r];
  const g = sib.filter(x => !solo(x)); return g.length ? g : [r];
}
export const projBase = pj => pjBase(pj);
const itemFor = pj => x => !x.scope || x.scope === pj;

// tout ce que la fiche calcule pour une machine
export function ficheData(achatsDoc, r, meta, kpi, livrables) {
  const t0 = todayIso(), cur = weekKey(t0), W = weeksOf(meta), prev = prevWeek(meta, cur), pieces = piecesOf(achatsDoc, r.pj);
  const auto = autoOf(r, meta, kpi, pieces), pays = paiementsOf(meta, r.pj).filter(p => !p.epc), mad = contractDatesOf(meta).mad || null;
  return { t0, cur, W, prev, pieces, auto, pays, mad, liv: livrablesOfPj(livrables, r.pj), pd: (prev && prev.dates) || {} };
}
// ce qui a bougé depuis la semaine d'avant, sans saisie : ordo, production, Achats, Cash in, Produit
function changesOf(F, r, tag) {
  const { prev, pd, auto, pieces, liv, t0 } = F, out = [], wk0 = addDays(t0, -7), who = tag ? " " + r.pj : "";
  if (prev) {
    [["depart", "Départ"], ["tests", "Tests"]].forEach(([k, l]) => { const a = pd[k], b = r[k]; if (a && b && a !== b) { const d = days(a, b); out.push(["Ordo", l + who + " " + fd(a) + " → " + fd(b), sgn(d), d > 0 ? "bad" : "ok"]); } });
    if (!tag && prev.prod != null && auto.prod != null && auto.prod !== prev.prod) out.push(["Production", "Avancement " + prev.prod + " % → " + auto.prod + " %", sgn(auto.prod - prev.prod, " pts"), auto.prod > prev.prod ? "ok" : "bad"]);
    const c0 = compVal(prev.comps), c1 = compVal(auto.comps); if (!tag && c0 != null && c1 != null && c0 !== c1) out.push(["Achats", "Composants reçus " + compTxt(prev.comps) + " → " + compTxt(auto.comps), sgn(c1 - c0, ""), c1 > c0 ? "ok" : "bad"]);
    if (!tag && prev.cash != null && auto.cash != null && auto.cash !== prev.cash) out.push(["Cash in", "Cash reçu " + prev.cash + " % → " + auto.cash + " %", sgn(auto.cash - prev.cash, " pts"), auto.cash > prev.cash ? "ok" : "bad"]);
  }
  (pieces ? pieces.pos.filter(p => p.retard) : []).slice(0, 2).forEach(p => out.push(["Achats", "PO " + p.numero + " attendu le " + fd(p.livraison), "+" + days(p.livraison, t0) + " j", "bad"]));
  liv.filter(l => !l.livre).forEach(l => { const h = histOf(l), lh = h[h.length - 1]; if (h.length > 1 && String(lh.at || "").slice(0, 10) >= wk0) out.push(["Produit", l.nom + " annoncé au " + fd(lh.d), sgn(days(h[h.length - 2].d, lh.d)), days(h[h.length - 2].d, lh.d) > 0 ? "bad" : "ok"]); });
  return out;
}
// la vue du projet entier ou d'une machine : chiffres, frise, changements
function viewData(ctx, proj, r, meta, kpi, livrables) {
  const rows = proj.projet ? proj.rows : [r];
  const per = rows.map(x => { const m = x.pj === r.pj ? meta : proj.getMeta(x.pj, x), k = x.pj === r.pj ? kpi : proj.kpiOf(x); return { r: x, m, k, F: ficheData(ctx.achatsDoc, x, m, k, livrables) }; });
  const lead = per.find(p => p.r.pj === r.pj) || per[0], F = lead.F;
  const open = per.filter(p => p.r.etat !== "SHIPPED"), nxt = (open.length ? open : per).filter(p => p.r.depart).sort((a, b) => String(a.r.depart).localeCompare(String(b.r.depart)))[0] || lead;
  const prods = per.map(p => p.F.auto.prod).filter(v => v != null), prod = prods.length ? Math.round(prods.reduce((a, b) => a + b, 0) / prods.length) : null;
  const prevProds = per.map(p => p.F.prev && p.F.prev.prod).filter(v => v != null), prevProd = prevProds.length === prods.length && prevProds.length ? Math.round(prevProds.reduce((a, b) => a + b, 0) / prevProds.length) : null;
  // composants : une fiche Achats commune à toutes les machines ne se compte qu'une fois
  const seen = new Set(), pcs = []; per.forEach(p => { const pc = p.F.pieces; if (!pc) return; const sig = pc.n + "/" + pc.t + "/" + pc.pos.map(x => x.numero).join(","); if (seen.has(sig)) return; seen.add(sig); pcs.push(pc); });
  const pieces = pcs.length ? { n: pcs.reduce((a, p) => a + p.n, 0), t: pcs.reduce((a, p) => a + p.t, 0), pos: pcs.flatMap(p => p.pos), aCommander: pcs.reduce((a, p) => a + (p.aCommander || 0), 0) } : null;
  const livMap = new Map(); per.forEach(p => p.F.liv.forEach(l => livMap.set(l.id, l)));
  const ch = per.flatMap((p, i) => changesOf(i === 0 ? p.F : { ...p.F, liv: [], pieces: null }, p.r, rows.length > 1 && i > 0));
  if (rows.length > 1) { const seenC = new Set(); for (let i = ch.length - 1; i >= 0; i--) { const k = ch[i][1]; if (seenC.has(k)) ch.splice(i, 1); else seenC.add(k); } }
  return { per, lead, F, nxt, prod, prevProd, pieces, liv: [...livMap.values()], ch, pays: F.pays, cash: F.auto.cash, mad: F.mad };
}

const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 });
const th = { textAlign: "left", fontSize: 12, fontWeight: 500, color: "var(--wp-mut)", padding: "4px 8px", whiteSpace: "nowrap", borderBottom: "1px solid var(--wp-line)" };
const td = { padding: "7px 8px", fontSize: 13, borderBottom: "1px solid var(--wp-line)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
function H({ children, sub, act, onAct }) {
  return <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 8, minWidth: 0 }}>{/* v572 : passe à la ligne sur téléphone (débordait de 28 px) */}
    {children}{sub && <small style={{ fontWeight: 500, fontSize: 12, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</small>}
    {act && <button type="button" onClick={onAct} style={{ marginLeft: "auto", border: "none", background: "transparent", color: T.accentInk, fontWeight: 600, fontSize: 12.5, cursor: "pointer", minHeight: 24, font: "inherit", padding: 0, whiteSpace: "nowrap" }}>{act}</button>}</h3>;
}
function Dot({ v, size = 10, ring }) { return <i aria-hidden="true" style={{ display: "inline-block", width: size, height: size, borderRadius: 999, background: v ? FEU_C[v]() : T.line, flex: "none", boxShadow: ring ? "0 0 0 3px " + ring : "none" }} />; }
function Ecart({ d }) {
  if (d == null) return <span style={{ color: T.ink500 }}>—</span>;
  if (d === 0) return <span style={{ color: T.emerald600, fontWeight: 600 }}>0 j</span>;
  return <span style={{ color: d > 0 ? T.red600 : T.emerald600, fontWeight: 600 }}>{sgn(d)}</span>;
}
const CHIP = { bad: () => [T.red100, T.red600], warn: () => [T.amber100, T.amber600], ok: () => [T.emerald100, T.emerald600], "": () => [T.surface, T.ink700] };
function Item({ chip, tone, t, s, tag, onOpen }) {
  const [bg, fg] = (CHIP[tone || ""] || CHIP[""])();
  // v810 : une action s'ouvre au clic (Remplir la semaine › Actions, échéance modifiable)
  return <div {...(onOpen ? { role: "button", tabIndex: 0, onClick: onOpen, onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }, className: "e-hov", title: "Modifier l'action ou son échéance" } : {})} style={{ cursor: onOpen ? "pointer" : undefined, display: "grid", gridTemplateColumns: "54px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "7px 0", borderTop: "1px solid " + T.line }}>
    <span style={{ height: 28, borderRadius: 8, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 12, background: bg, color: fg, whiteSpace: "nowrap" }}>{chip}</span>
    <span style={{ minWidth: 0, fontSize: 13 }}>{t}{s && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{s}</small>}</span>
    {tag ? <span style={{ fontSize: 12, fontWeight: 600, color: T.ink700, background: T.surfaceAlt, borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap" }}>{tag}</span> : <span />}</div>;
}
const dueChip = (due, t0) => { const d = due ? days(t0, due) : null; return d == null ? ["—", ""] : d < 0 ? [sgn(d), "bad"] : d <= 7 ? ["J-" + d, "warn"] : ["J-" + d, ""]; };

// ── v536 (maquette v535-fiche-projet.html, « Toutes, reco incluse ») : le rail des jalons remplace la frise (« le Gantt est incompréhensible ») ──
// 8 jalons de la commande à la livraison : date prévue en grand, initiale dessous, écart en pastille ; le point orange = où en est le projet ;
// pour un projet multi-ORC, les mêmes jalons machine par machine dessous.
const MILES = [["t0", "Commande"], ["arrivee", "Arrivée"], ["debutProd", "Début prod."], ["tests", "Tests"], ["testsFin", "Fin des tests"], ["depart", "Départ"], ["mad", "MaD contrat"], ["livr", "Livraison site"]];
function milesOf(row, meta, ini, t0) {
  const cd = contractDatesOf(meta), shipped = row.etat === "SHIPPED";
  return MILES.map(([k, l]) => {
    const d = k === "t0" ? meta.contratT0 || null : k === "mad" ? cd.mad || null : k === "livr" ? cd.livr || null : row[k] || null;
    const i = k === "t0" ? meta.contratT0 || null : k === "mad" || k === "livr" ? null : ini ? ini[k] || null : null;
    const done = !!d && (k === "depart" ? shipped : k === "mad" || k === "livr" ? false : String(d).slice(0, 10) <= t0);
    const gap = d && i ? days(i, d) : null, marge = k === "mad" && d && row.depart ? days(row.depart, d) : null;
    return { k, l, d, i, done, gap, marge };
  });
}
function Rail({ rows, lead, metaOf, iniOf, t0, multi }) {
  const M = milesOf(lead, metaOf(lead), iniOf(lead), t0), n = M.length, last = M.reduce((x, m, i) => (m.done ? i : x), -1), nowI = Math.min(n - 1, last + 1); // le jalon en cours suit le dernier jalon passé
  const chip = (txt, tone) => <span style={{ display: "inline-flex", alignItems: "center", height: 20, fontSize: 12.5, fontWeight: 600, color: tone === "bad" ? T.red600 : T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{txt}</span>; // v772 : l'écart est un chiffre, rouge seulement s'il est mauvais
  const gapTxt = m => (m.marge != null ? (m.marge >= 0 ? "marge " + m.marge + " j" : "dépassée " + -m.marge + " j") : m.gap != null ? (m.gap ? sgn(m.gap) : "0 j") : "");
  const gapBad = m => (m.marge != null ? m.marge < 0 : m.gap > 0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}><b style={{ fontSize: 14, fontWeight: 600 }}>Jalons{multi ? " · " + lead.pj : ""}</b><small style={{ fontSize: 12, color: T.ink500 }}>date prévue, initiale dessous ; le point cerclé = où en est le projet</small></div>
    <ol aria-label="Jalons du projet" className="wp-rail-v" style={{ display: "none", flexDirection: "column", margin: 0, padding: 0, listStyle: "none" }}>{M.map((m, i) => { const isNow = i === nowI && !m.done;
      return <li key={m.k} style={{ display: "grid", gridTemplateColumns: "14px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "8px 0", borderTop: i ? "1px solid " + T.line : "none" }}>
        <i aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 999, background: m.done ? T.navy700 : T.card, boxShadow: m.done ? "none" : isNow ? "inset 0 0 0 3px " + T.ink900 : "inset 0 0 0 2px " + T.ink300 }} />
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13 }}>{m.l}</span><small style={{ fontSize: 12, color: T.ink500 }}>{m.k === "mad" || m.k === "livr" ? "contractuelle" : m.i ? "initial " + fd(m.i) : ""}</small></span>
        <span style={{ textAlign: "right" }}><b style={{ display: "block", fontWeight: 600, fontSize: 14, color: m.k === "depart" && m.gap > 0 ? T.red600 : T.ink900 }}>{fd(m.d)}</b>{gapTxt(m) && chip(gapTxt(m), gapBad(m) ? "bad" : "")}</span></li>; })}</ol>
    <div role="list" aria-label="Jalons du projet" className="wp-rail-h" style={{ position: "relative", overflowX: "auto" }}>
      <div style={{ position: "relative", minWidth: 640 }}>
        <span aria-hidden="true" style={{ position: "absolute", left: (50 / n) + "%", right: (50 / n) + "%", top: 27, height: 4, borderRadius: 2, background: T.surfaceAlt }} />
        <span aria-hidden="true" style={{ position: "absolute", left: (50 / n) + "%", width: (nowI / n * 100) + "%", top: 27, height: 4, borderRadius: 2, background: T.navy700, transformOrigin: "left", animation: "enogiaRail var(--e-dur-slow, 300ms) ease-out both" }} />
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(" + n + ", minmax(0,1fr))" }}>{M.map((m, i) => { const isNow = i === nowI && !m.done;
          return <div role="listitem" key={m.k} aria-label={m.l + " : " + fd(m.d) + (m.gap ? ", " + sgn(m.gap) + " sur l'initial" : "")} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 3, minWidth: 0 }}>
            <span style={{ fontSize: 12, color: T.ink500, height: 16, whiteSpace: "nowrap" }}>{m.l}</span>
            <i aria-hidden="true" style={{ width: 18, height: 18, borderRadius: 999, margin: "2px 0 6px", background: m.done ? T.navy700 : T.card, boxShadow: m.done ? "none" : isNow ? "inset 0 0 0 4px " + T.ink900 : "inset 0 0 0 2px " + T.ink300 }} />
            <b style={{ fontFamily: T.fontDisplay, fontSize: 17, fontWeight: 600, color: m.k === "depart" && m.gap > 0 ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{fd(m.d)}</b>
            <small style={{ fontSize: 12, color: T.ink500 }}>{m.k === "mad" ? "contractuelle" : m.k === "livr" ? "contractuelle" : m.i ? "initial " + fd(m.i) : " "}</small>
            {gapTxt(m) ? chip(gapTxt(m), gapBad(m) ? "bad" : "") : <span style={{ height: 20 }} />}
          </div>; })}</div></div></div>
    {multi && <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}><thead><tr><th scope="col" style={th}>par machine</th>{MILES.map(([k, l]) => <th key={k} scope="col" style={{ ...th, textAlign: "center" }}>{l}</th>)}</tr></thead>
      <tbody>{rows.map(x => { const mm = milesOf(x, metaOf(x), iniOf(x), t0); return <tr key={x.pj}><th scope="row" style={{ ...td, textAlign: "left", fontWeight: 600 }}>{x.pj}</th>{mm.map(m => <td key={m.k} style={{ ...td, textAlign: "center", color: m.gap > 0 ? T.red600 : T.ink900, fontWeight: m.k === "depart" ? 600 : 400 }}>{fd(m.d)}</td>)}</tr>; })}</tbody></table></div>}
  </div>;
}

// ── barre de la semaine : ce qui est fait ───────────────────────────────────────────────────────
function WeekBar({ meta, onFill, canEdit, nMoved, group }) {
  const t0 = todayIso(), cur = weekKey(t0), w = weeksOf(meta)[cur], f = feuxOf(meta);
  const steps = [["Voyants", !!w && FEUX.every(([k]) => f[k])], ["Mot", !!w && !!String(w.gen || "").trim()], ["Actions", !!w], ["Risques", !!w], ["Décision", !!(meta.decision && meta.decision.t)]];
  // v535 (demandé : « le bouton remplir la semaine doit être plus visible ») : tant que la semaine n'est pas validée, la barre est teintée et le bouton grand
  return <div style={{ ...card(), flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap", padding: w ? "10px 14px" : "14px 16px", borderRadius: 12, background: T.card, boxShadow: w ? "none" : "inset 3px 0 0 " + T.amber500 }}>
    <b style={{ fontFamily: T.fontDisplay, fontSize: w ? 16 : 20, fontWeight: 600 }}>Semaine {Number(cur.slice(5))}</b>
    <span style={{ fontSize: 12.5, color: T.ink500 }}>{w ? "validée le " + fd(w.at) + (w.by ? " par " + w.by : "") : "à remplir"}{group > 1 ? " · pour les " + group + " machines" : ""}</span>
    <span style={{ display: "flex", gap: 4, flexWrap: "wrap", fontSize: 12.5 }}>{steps.map(([l, ok], i) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: ok ? T.ink500 : T.ink900, fontWeight: ok ? 400 : 500 }}>{i ? <span aria-hidden="true" style={{ color: T.ink300 }}>·</span> : null}{ok ? <span aria-hidden="true">✓</span> : null}{l}{i === 4 && !ok ? " (facultatif)" : ""}<span className="enogia-sr">{ok ? " : fait" : " : à faire"}</span></span>)}</span>
    <span style={{ flex: 1 }} />{nMoved > 0 && <small style={{ fontSize: 12, color: T.ink500 }}>{nMoved} changement{nMoved > 1 ? "s" : ""} repéré{nMoved > 1 ? "s" : ""} sans saisie</small>}
    {canEdit && <button type="button" onClick={() => onFill()} style={{ ...btn(w ? "sec" : "pri", w ? "sm" : "md"), ...(w ? {} : { minHeight: 44, padding: "0 22px", fontSize: 15 }) }}>{w ? "Modifier la semaine " : "Remplir la semaine "}{Number(cur.slice(5))}</button>}
  </div>;
}

// ── Point ───────────────────────────────────────────────────────────────────────────────────────
export function WeeklyPoint({ r, meta, ini, kpi, pjDelays, setZone, livrables, proj, onFill, canEdit, onPick }) {
  useCashin(); // paiements du Cash in : la fiche se met à jour quand ils arrivent
  const ctx = useContext(PjDialogCtx) || {};
  const V = viewData(ctx, proj, r, meta, kpi, livrables), F = V.F, prev = F.prev;
  const t0 = F.t0, multi = proj.projet && proj.rows.length > 1, scopeOk = multi ? () => true : itemFor(r.pj);
  const feux = feuxOf(meta), notes = meta.notes || {}, pf = (prev && prev.feux) || {};
  const acts = itemsOf(meta, "actions").filter(a => !a.done && scopeOk(a)), mits = itemsOf(meta, "mitigations").filter(x => !x.done && scopeOk(x));
  const nIni = V.nxt.r.pj === r.pj ? ini : proj.iniOf(V.nxt.r), drift = nIni && nIni.depart && V.nxt.r.depart ? days(nIni.depart, V.nxt.r.depart) : null;
  const pdN = V.nxt.F.pd.depart, dS = pdN && V.nxt.r.depart ? days(pdN, V.nxt.r.depart) : null, pw = prev ? wkNum(prev.key) : "S-1";
    const lateAch = V.pieces ? V.pieces.pos.filter(p => p.retard) : [], waitAch = V.pieces ? V.pieces.pos.filter(p => !p.retard && p.statut !== "livre") : [];
  const nextPay = V.pays.find(p => !p.done), latePay = V.pays.filter(p => p.k === "late");
  const livWait = V.liv.filter(l => !l.livre), livLate = livWait.filter(l => l.deadline && (annonceOf(l) || t0) > l.deadline);
  const kpiBox = (l, v, sub, subTone, pct, col) => <div style={{ background: T.card, padding: "10px 12px", minWidth: 0 }}>
    <span style={{ display: "block", fontSize: 12, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</span>
    <b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 26, fontWeight: 600, lineHeight: 1.15, fontVariantNumeric: "tabular-nums" }}>{v}</b>
    <small style={{ fontSize: 12, fontWeight: 600, color: subTone === "bad" ? T.red600 : subTone === "ok" ? T.emerald600 : T.ink500, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</small>
    {pct != null && <span style={{ display: "block", height: 6, borderRadius: 3, background: T.surfaceAlt, marginTop: 6, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: Math.max(0, Math.min(100, pct)) + "%", background: col }} /></span>}</div>;
  const mini = (title, src, big, unit, bar, rows, foot) => <div style={{ ...card(), gap: 8 }}><H sub={src}>{title}</H>
    {big != null && <b style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{big}<small style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.ink500, marginLeft: 6 }}>{unit}</small></b>}
    {bar && <span style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", background: T.surfaceAlt, gap: 2 }}>{bar.filter(b => b[0] > 0).map((b, i) => <i key={i} style={{ display: "block", height: "100%", width: b[0] + "%", background: b[1] }} />)}</span>}
    <div style={{ display: "flex", flexDirection: "column" }}>{rows.length ? rows.map((x, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "5px 0", borderTop: "1px solid " + T.line, fontSize: 12.5 }}>
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{x[0]}</span><b style={{ fontWeight: 600, whiteSpace: "nowrap", color: x[2] === "bad" ? T.red600 : x[2] === "ok" ? T.emerald600 : T.ink500 }}>{x[1]}</b></div>)
      : <span style={{ fontSize: 12.5, color: T.ink500, borderTop: "1px solid " + T.line, paddingTop: 6 }}>Rien à signaler</span>}</div>
    <small style={{ marginTop: "auto", fontSize: 12, color: T.ink500 }}>{foot}</small></div>;
  const tagOf = x => (multi ? (x.scope ? x.scope : "projet") : null);
  return <section aria-labelledby="wp-h" className="enogia-wp" style={{ display: "flex", flexDirection: "column", gap: 12, "--wp-mut": T.ink500, "--wp-line": T.line }}>
    <h2 id="wp-h" className="enogia-sr">Point de la semaine</h2>
    <WeekBar meta={meta} onFill={onFill} canEdit={canEdit} nMoved={V.ch.length} group={proj.rows.length} />
    {/* le projet en un coup d'œil */}
    <div className="enogia-glance" style={{ ...card(), padding: 0, overflow: "hidden", display: "grid", gridTemplateColumns: "250px minmax(0,1fr)", gap: 0 }}>
      <div className="wp-feux" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 2, boxShadow: "inset -1px 0 0 " + T.line }}>
        <b style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Voyants <small style={{ fontWeight: 500, color: T.ink500, fontSize: 12 }}>{prev ? "depuis " + pw : "cette semaine"}</small></b>
        {FEUX.map(([k, l]) => { const v = feux[k], pv = pf[k], moved = prev && (v || null) !== (pv || null);
          return <button key={k} type="button" onClick={canEdit ? () => onFill() : undefined} disabled={!canEdit} title={canEdit ? "Modifier dans la semaine" : "Lecture seule"} style={{ all: "unset", position: "relative", cursor: canEdit ? "pointer" : "default", display: "grid", gridTemplateColumns: "14px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "7px 0", borderTop: "1px solid " + T.line }}>
            <Dot v={v} /><span style={{ minWidth: 0 }}><b style={{ fontWeight: 600, fontSize: 13, display: "block" }}>{l}</b>
              <small style={{ display: "block", fontSize: 12, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={String(notes[k] || "").trim() || undefined}>{String(notes[k] || "").trim() || (v ? lvName(v) : "à renseigner")}</small></span>
            {moved ? <small style={{ fontSize: 12, fontWeight: 600, color: T.ink700, whiteSpace: "nowrap" }}>{lvName(pv).toLowerCase()} → {lvName(v).toLowerCase()}</small> : <span />}</button>; })}
      </div>
      <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
        <div className="enogia-kpi4" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 1, background: T.line, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
          {kpiBox(multi ? "Prochain départ · " + V.nxt.r.pj : "Départ", fd(V.nxt.r.depart), [drift != null ? (drift ? sgn(drift) + " vs initial" : "conforme à l'initial") : "pas d'initial", dS ? sgn(dS) + " vs " + pw : null].filter(Boolean).join(" · "), drift > 0 || dS > 0 ? "bad" : drift != null ? "ok" : "")}
          {kpiBox(multi ? "Production · moyenne" : "Production", V.prod != null ? V.prod + " %" : "—", V.prevProd != null && V.prod != null ? (V.prod === V.prevProd ? "= " + pw : sgn(V.prod - V.prevProd, " pts") + " vs " + pw) : "avancement", V.prevProd != null && V.prod > V.prevProd ? "ok" : "", V.prod, stageSoft().production.solid)}
          {kpiBox("Composants reçus", V.pieces ? V.pieces.n + " / " + V.pieces.t : compTxt(F.auto.comps), lateAch.length ? lateAch.length + " en retard" : V.pieces ? "aucun retard" : "Achats non lié", lateAch.length ? "bad" : V.pieces ? "ok" : "", V.pieces && V.pieces.t ? V.pieces.n / V.pieces.t * 100 : null, stageSoft().finProd.solid)}
          {kpiBox("Cash reçu", V.cash != null ? V.cash + " %" : "—", latePay.length ? latePay.length + " paiement(s) en retard" : nextPay ? "prochain : " + (nextPay.montant ? fmtEur(nextPay.montant) : nextPay.label) : V.pays.length ? "tout est encaissé" : "Cash in non lié", latePay.length ? "bad" : "", V.cash, T.emerald600)}
        </div>
        <Rail rows={V.per.map(p => p.r)} lead={V.nxt.r} metaOf={x => (x.pj === r.pj ? meta : proj.getMeta(x.pj, x))} iniOf={x => (x.pj === r.pj ? ini : proj.iniOf(x))} t0={t0} multi={multi} />
      </div>
    </div>
    {/* le mot, les actions, les risques */}
    <div className="enogia-g3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 12, alignItems: "stretch" }}>
      <div style={card()}><H sub={meta.pointAt ? wkNum(weekKey(meta.pointAt)) + (meta.pointBy ? " · " + meta.pointBy : "") : "pas encore de point"}>Le mot de la semaine</H>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55 }}>{String(notes.gen || "").trim() || <span style={{ color: T.ink500 }}>Pas encore de mot cette semaine</span>}</p>
        {meta.decision && meta.decision.t && <div style={{ background: T.amber100, borderRadius: 12, padding: "9px 12px", fontSize: 13 }}><b style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.amber600 }}>Décision demandée{meta.decision.due ? " · avant le " + fd(meta.decision.due) : ""}</b>{meta.decision.t}</div>}
        {prev && prev.gen && <small style={{ fontSize: 12, color: T.ink500, borderLeft: "3px solid " + T.surfaceAlt, paddingLeft: 9, marginTop: "auto" }}>{pw} : « {String(prev.gen).slice(0, 160)} »</small>}</div>
      <div style={card()}><H sub={acts.length + " ouverte" + (acts.length > 1 ? "s" : "") + (acts.some(a => dueOf(a) && dueOf(a) < t0) ? " · " + acts.filter(a => dueOf(a) && dueOf(a) < t0).length + " en retard" : "")} act={canEdit ? "＋ Action" : null} onAct={() => onFill("actions")}>Actions</H>
        {acts.length ? [...acts].sort((a, b) => String(dueOf(a) || "9").localeCompare(String(dueOf(b) || "9"))).slice(0, 5).map(a => { const [c, tn] = dueChip(dueOf(a), t0); return <Item key={a.id} chip={c} tone={tn} t={a.text} s={a.who || (a.createdAt ? "depuis le " + fd(a.createdAt) : "")} tag={tagOf(a)} onOpen={canEdit ? () => onFill("actions") : null} />; })
          : <span style={{ fontSize: 13, color: T.ink500 }}>Aucune action ouverte</span>}
        {acts.length > 5 && <button type="button" onClick={() => setZone("suivi")} style={{ alignSelf: "flex-start", border: "none", background: "transparent", color: T.accentInk, fontWeight: 600, fontSize: 12.5, cursor: "pointer", padding: 0, minHeight: 24, font: "inherit" }}>{acts.length - 5} autre(s) dans Historique</button>}</div>
      <div style={card()}><H sub={mits.length + " ouvert" + (mits.length > 1 ? "s" : "")} act={canEdit ? "＋ Risque" : null} onAct={() => onFill("risques")}>Risques et mitigations</H>
        {mits.length ? [...mits].sort((a, b) => ["high", "mid", "low"].indexOf(a.level || "mid") - ["high", "mid", "low"].indexOf(b.level || "mid")).slice(0, 5).map(m => { const p = mitParts(m); return <Item key={m.id} chip={riskName(m.level)} tone={m.level === "high" ? "bad" : m.level === "low" ? "" : "warn"} t={p.risk || "Risque"} s={p.measure ? "→ " + p.measure : "mitigation à définir"} tag={tagOf(m)} />; })
          : <span style={{ fontSize: 13, color: T.ink500 }}>Aucun risque ouvert</span>}
        {(pjDelays || []).length > 0 && <small style={{ fontSize: 12, color: T.ink500, marginTop: "auto" }}>{pjDelays.length} retard{pjDelays.length > 1 ? "s" : ""} déclaré{pjDelays.length > 1 ? "s" : ""} · {pjDelays.reduce((a, d) => a + (d.days || 0), 0)} j (Historique)</small>}</div>
    </div>
    {/* ce qui a bougé et les sources */}
    <div className="enogia-g4" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12, alignItems: "stretch" }}>
      {mini("Ce qui a bougé", prev ? "depuis " + pw + ", sans saisie" : "sans saisie", null, null, null, V.ch.slice(0, 5).map(c => [c[1], c[2], c[3]]), <span title="Sources : ordo, production, Achats, Cash in, Produit" style={{ textDecoration: "underline dotted", cursor: "help" }}>D'où viennent ces lignes</span>)}
      {mini("Composants", "Achats", V.pieces ? V.pieces.n : null, V.pieces ? "/ " + V.pieces.t + " reçus" : "", V.pieces && V.pieces.t ? [[V.pieces.n / V.pieces.t * 100, stageSoft().finProd.solid], [lateAch.length / V.pieces.t * 100, T.red600]] : null,
        [...lateAch.map(p => ["PO " + p.numero + " · prévu " + fd(p.livraison), "+" + days(p.livraison, t0) + " j", "bad"]), ...waitAch.map(p => ["PO " + p.numero, fd(p.livraison), ""])].slice(0, 3),
        V.pieces ? lateAch.length + " en retard · " + waitAch.length + " attendue(s)" : "pas de commande liée dans Achats")}
      {mini("Paiements", "Cash in", V.cash != null ? V.cash + " %" : null, "reçu", V.cash != null ? [[V.cash, T.emerald600]] : null,
        V.pays.filter(p => !p.done).slice(0, 3).map(p => [p.label + (p.pct != null ? " · " + Math.round(p.pct) + " %" : ""), p.k === "late" ? "en retard" : fd(p.factPrevue || p.encPrevue), p.k === "late" ? "bad" : ""]),
        latePay.length ? latePay.length + " en retard" : V.pays.length ? "aucun retard de paiement" : "pas de jalon lié dans le Cash in")}
      {mini("Livrables produit", "Produit", V.liv.length ? livWait.length : null, livLate.length ? "en attente, dont " + livLate.length + " en retard" : "en attente", null,
        livWait.slice(0, 3).map(l => { const g = l.deadline && annonceOf(l) ? days(l.deadline, annonceOf(l)) : null; return [l.nom, g == null ? (annonceOf(l) ? fd(annonceOf(l)) : "pas annoncé") : g > 0 ? "+" + g + " j" : "à l'heure", g > 0 ? "bad" : g != null ? "ok" : ""]; }),
        V.liv.length ? (V.liv.length - livWait.length) + " livré(s)" + (livWait[0] && livWait[0].deadline ? " · deadline la plus proche " + fd(livWait[0].deadline) : "") : "aucun livrable demandé au Produit")}
    </div>
    {proj.all.length > 1 && <MachinesTable proj={proj} r={r} onPick={onPick} />}
  </section>;
}

// les machines du projet : étape, production, tests, départ, écart, voyant, point commun ou séparé
export function MachinesTable({ proj, r, onPick, onSolo }) {
  return <div style={{ ...card(), "--wp-mut": T.ink500, "--wp-line": T.line }}><H sub={proj.all.length + " machines · un clic ouvre la fiche d'une machine"}>Les machines du projet</H>
    <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}>Machine</th><th scope="col" style={th}>Étape</th><th scope="col" style={{ ...th, textAlign: "right" }}>Production</th><th scope="col" style={th}>Tests</th><th scope="col" style={th}>Départ</th><th scope="col" style={{ ...th, textAlign: "right" }}>Écart initial</th><th scope="col" style={th}>Voyant</th><th scope="col" style={th}>Point</th></tr></thead>
      <tbody>{proj.all.map(x => { const m = proj.getMeta(x.pj, x), em = ETAT_META[x.etat] || {}, i = proj.iniOf(x), d = i && i.depart && x.depart ? days(i.depart, x.depart) : null, w = worstFeu(feuxOf(m)), solo = !!m.pointSolo;
        return <tr key={x.pj} style={{ background: x.pj === r.pj && !proj.projet ? T.surface : "transparent" }}>
          <th scope="row" style={{ ...td, textAlign: "left" }}><button type="button" onClick={() => onPick && onPick(x.pj)} style={{ all: "unset", position: "relative", cursor: "pointer", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 13, padding: "2px 8px 2px 10px", borderRadius: 5, boxShadow: "inset 3px 0 0 " + (em.bar || T.ink300) + ", 0 0 0 1px " + T.line }}>{x.pj}</button></th>
          <td style={td}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: em.bar || T.ink300 }} />{em.label || x.etat}</span></td>
          <td style={{ ...td, textAlign: "right" }}>{Math.round((proj.kpiOf(x) || {}).pv || 0)} %</td><td style={td}>{fd(x.tests)}</td><td style={td}>{fd(x.depart)}</td><td style={{ ...td, textAlign: "right" }}><Ecart d={d} /></td>
          <td style={td}><Dot v={w} /><span className="enogia-sr">{lvName(w)}</span></td>
          <td style={td}>{onSolo ? <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5 }}><input type="checkbox" checked={solo} onChange={e => onSolo(x.pj, e.target.checked)} />point séparé</label> : <span style={{ fontSize: 12.5, color: solo ? T.amber600 : T.ink500 }}>{solo ? "séparé" : "commun"}</span>}</td></tr>; })}</tbody></table></div>
    {!onSolo && <small style={{ fontSize: 12, color: T.ink500 }}>Point commun : la semaine se remplit une fois pour ces machines. « Point séparé » se règle dans l'onglet Fiche projet</small>}</div>;
}

// ── Historique (v536, maquette v535) : lecture seule — le fil des semaines, l'évolution, et à droite les retards et ce qui a été clos ───
export function FicheHistory({ r, meta, kpi, livrables, aside }) {
  const ctx = useContext(PjDialogCtx) || {};
  const F = ficheData(ctx.achatsDoc, r, meta, kpi, livrables), { t0, cur, W, auto } = F, feux = feuxOf(meta), notes = meta.notes || {};
  const wks = []; for (let i = 7; i >= 0; i--) wks.push(weekKey(addDays(t0, -7 * i)));
  const snap = k => (k === cur ? { ...(W[k] || { feux, gen: notes.gen }), ...auto } : W[k] || null);
  const words = Object.keys(W).sort().reverse();
  const acts = itemsOf(meta, "actions"), mits = itemsOf(meta, "mitigations"), lim = addDays(t0, -30);
  const closed = [...acts.filter(a => a.done && String(a.doneAt || "") >= lim).map(a => ({ id: a.id, t: a.text, at: a.doneAt, k: "fait" })), ...mits.filter(m => m.done && String(m.doneAt || "") >= lim).map(m => ({ id: m.id, t: mitParts(m).risk, at: m.doneAt, k: "clos" }))].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const row = (l, f) => <tr><th scope="row" style={{ ...td, fontWeight: 500, textAlign: "left" }}>{l}</th>{wks.map((k, i) => <td key={k} style={{ ...td, textAlign: "center" }}>{f(snap(k), i)}</td>)}</tr>;
  return <div className="enogia-g3" style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)", gap: 12, "--wp-mut": T.ink500, "--wp-line": T.line, alignItems: "start" }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
      <div style={card()}><H sub="ce qui a été dit et décidé, semaine après semaine">Le fil des semaines</H>
        {words.length ? words.slice(0, 12).map((k, j) => { const w = W[k] || {}, pv = W[words[j + 1]] || null, wf = w.feux || {}, pf = (pv && pv.feux) || {};
          const moved = pv ? FEUX.filter(([f]) => (wf[f] || null) !== (pf[f] || null)) : [], done = acts.filter(a => a.done && weekKey(a.doneAt) === k), added = acts.filter(a => weekKey(a.createdAt) === k);
          return <div key={k} style={{ display: "grid", gridTemplateColumns: "88px minmax(0,1fr) minmax(0,220px)", gap: 16, padding: "12px 0", borderTop: "1px solid " + T.line }} className="enogia-wkfeed">
            <div><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{wkNum(k)}</b><small style={{ display: "block", fontSize: 12, color: T.ink500 }}>{fd(w.at)}{w.by ? " · " + w.by : ""}</small>
              <span style={{ display: "flex", gap: 4, marginTop: 6 }}>{FEUX.map(([f, l]) => <span key={f} title={l + " : " + lvName(wf[f])}><Dot v={wf[f]} size={9} /></span>)}</span></div>
            <div style={{ minWidth: 0, fontSize: 13, lineHeight: 1.5 }}>{w.same ? <span style={{ color: T.ink500 }}>Rien n'a changé</span> : <span>{String(w.gen || "").trim() || "—"}</span>}
              {(w.decision && w.decision.t) || moved.length ? <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none", fontSize: 12.5, color: T.ink700 }}>
                {w.decision && w.decision.t && <li>Décision demandée : {w.decision.t}</li>}
                {moved.map(([f, l]) => <li key={f} style={{ color: (wf[f] === "red" || (wf[f] === "yellow" && pf[f] === "green")) ? T.red600 : T.emerald600 }}>{l} : {lvName(pf[f]).toLowerCase()} → {lvName(wf[f]).toLowerCase()}{(w.why || {})[f] ? " (" + w.why[f] + ")" : ""}</li>)}</ul> : null}</div>
            <div style={{ fontSize: 12.5 }}>{done.length || added.length ? <><span style={{ color: T.ink500, fontSize: 12 }}>Actions</span>
              <ul style={{ margin: "4px 0 0", padding: 0, listStyle: "none" }}>{done.map(a => <li key={a.id} style={{ color: T.emerald600 }}>✓ {a.text}</li>)}{added.filter(a => !a.done).map(a => <li key={a.id}>＋ {a.text}</li>)}</ul></> : null}</div>
          </div>; }) : <span style={{ fontSize: 13, color: T.ink500 }}>Aucune semaine enregistrée pour l'instant : le fil commence au premier point validé</span>}</div>
      <div style={card()}><H sub="une colonne par semaine enregistrée">Évolution</H>
        <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th scope="col" style={th}><span className="enogia-sr">Indicateur</span></th>{wks.map(k => <th key={k} scope="col" style={{ ...th, textAlign: "center", color: k === cur ? T.ink900 : "var(--wp-mut)", fontWeight: k === cur ? 600 : 500 }}>{wkNum(k)}</th>)}</tr></thead>
          <tbody>{FEUX.map(([f, l]) => <React.Fragment key={f}>{row(l, s => (s ? <><Dot v={s.feux ? s.feux[f] : null} /><span className="enogia-sr">{lvName(s.feux ? s.feux[f] : null)}</span></> : <span style={{ color: T.ink300 }}>·</span>))}</React.Fragment>)}
            {row("Production", s => (s && s.prod != null ? s.prod + " %" : "—"))}{row("Composants", s => (s ? compTxt(s.comps) : "—"))}{row("Cash reçu", s => (s && s.cash != null ? s.cash + " %" : "—"))}
            {row("Départ prévu", (s, i) => { const d = s && s.dates ? s.dates.depart : null, p = i ? snap(wks[i - 1]) : null, pdp = p && p.dates ? p.dates.depart : null; return <span style={{ color: d && pdp && d > pdp ? T.red600 : T.ink900, fontWeight: d && pdp && d !== pdp ? 600 : 400 }}>{fd(d)}</span>; })}</tbody></table></div></div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
      {aside}
      <div style={card()}><H sub="30 derniers jours">Actions et risques clos</H>
        {closed.length ? closed.slice(0, 8).map(c => <Item key={c.id} chip={c.k} tone="ok" t={c.t} s={(c.k === "fait" ? "fait le " : "clos le ") + fd(c.at)} />) : <span style={{ fontSize: 13, color: T.ink500 }}>Rien de clos ces 30 derniers jours</span>}</div>
    </div>
  </div>;
}

// ── la fenêtre de la semaine : pour tout le projet, chaque élément peut viser une machine ──────────────
export function WeekFill({ r, meta, kpi, pjDelays, livrables, proj, focus, onSaveMulti, onClose, onDelays, who }) {
  const ctx = useContext(PjDialogCtx) || {};
  const V = viewData(ctx, { ...proj, projet: true }, r, meta, kpi, livrables);
  return <WeekPanel who={who} r={r} meta={meta} proj={proj} V={V} focus={focus} drift={kpi && kpi.driftDepart} hasDelay={(pjDelays || []).length > 0} onSaveMulti={onSaveMulti} onClose={onClose} onDelays={onDelays} />;
}
function LevelPick({ label, value, prev, onPick }) {
  const BG = { green: T.emerald100, yellow: T.amber100, red: T.red100 }, INK = { green: T.emerald600, yellow: T.amber600, red: T.red600 };
  return <span role="radiogroup" aria-label={"Voyant " + label} style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 3, background: T.surface, borderRadius: 11, padding: 3 }}>
    {LV.map(([v, l]) => { const on = value === v; return <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onPick(on ? undefined : v)} className="e-hov" title={prev === v ? "Niveau de la semaine d'avant" : undefined}
      style={{ "--e-hov-bg": on ? BG[v] : T.card, all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", minHeight: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12.5, fontWeight: on ? 600 : 500,
        background: on ? BG[v] : "transparent", color: on ? INK[v] : T.ink700, boxShadow: on ? "inset 0 0 0 1.5px " + FEU_C[v]() : "none", transition: "background var(--e-dur-micro), box-shadow var(--e-dur-micro)" }}>
      <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: FEU_C[v](), opacity: on ? 1 : .55 }} />{l}
      {prev === v && !on && <small aria-hidden="true" style={{ position: "absolute", top: 1, right: 5, fontSize: 9.5, color: T.ink500, fontWeight: 500 }}>S-1</small>}</button>; })}</span>;
}
function ScopeSel({ value, onChange, rows, label }) {
  if (rows.length < 2) return null;
  return <select value={value || ""} onChange={e => onChange(e.target.value)} aria-label={"Concerne · " + label} style={{ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: value ? T.accentInk : T.ink700, font: "inherit", fontSize: 12, fontWeight: 600, minHeight: 30, padding: "0 6px", maxWidth: 120 }}>
    <option value="">projet</option>{rows.map(x => <option key={x.pj} value={x.pj}>{x.pj}</option>)}</select>;
}
function WeekPanel({ r, meta, proj, V, focus, drift, hasDelay, onSaveMulti, onClose, onDelays, who }) {
  const notes = meta.notes || {}, t0 = todayIso(), cur = weekKey(t0), W = weeksOf(meta), base = W[cur] || null, prev = V.F.prev;
  const p = prev || {}, pf = p.feux || {}, pw = p.why || {}, rows = proj.rows;
  // les listes du projet : union des machines qui partagent le point (la machine ouverte d'abord)
  const merged = key => { const m = new Map(); [meta, ...rows.filter(x => x.pj !== r.pj).map(x => proj.getMeta(x.pj, x))].forEach(mt => itemsOf(mt, key).forEach(it => { if (!m.has(it.id)) m.set(it.id, it); })); return [...m.values()]; };
  const g0 = base ? base.gen : p.gen != null ? p.gen : notes.gen || "";
  // v573 (revue) : les feux et leurs commentaires partent des valeurs ACTUELLES (un feu changé depuis le dernier point, par Santé ou « Sur
  // plusieurs projets… », n'est plus remis à l'ancienne valeur) ; le point précédent sert seulement de comparaison (repère S-1)
  const f0 = { ...feuxOf(meta) };
  const w0 = Object.fromEntries(FEUX.map(([k]) => [k, notes[k] || (base && base.why ? base.why[k] : pw[k]) || ""]));
  const s0 = (base && base.feuxScope) || meta.feuxScope || {};
  // v616 (demandé : « garder les commentaires et la sélection des voyants dans les fiches projets même si on ne les valide pas ») :
  // brouillon de la semaine (meta.weekDraft, chaque machine du point) enregistré au fil de la saisie, repris à la réouverture, effacé à la validation
  const dr0 = meta.weekDraft && meta.weekDraft.week === cur ? meta.weekDraft : null;
  const [gen, setGen] = useState(dr0 && dr0.gen != null ? dr0.gen : g0 || ""), [feux, setFeux] = useState(dr0 && dr0.feux ? { ...f0, ...dr0.feux } : f0), [why, setWhy] = useState(dr0 && dr0.why ? { ...w0, ...dr0.why } : w0), [fsc, setFsc] = useState(dr0 && dr0.fsc ? dr0.fsc : s0);
  const [a0] = useState(() => merged("actions")), [m0] = useState(() => merged("mitigations"));
  const [acts, setActs] = useState(a0), [mits, setMits] = useState(m0);
  const [nt, setNt] = useState(""), [ndue, setNdue] = useState(""), [nsc, setNsc] = useState("");
  const [nr, setNr] = useState(""), [nm, setNm] = useState(""), [nlv, setNlv] = useState("mid"), [nrs, setNrs] = useState("");
  const [dec, setDec] = useState(dr0 && dr0.dec != null ? dr0.dec : (meta.decision && meta.decision.t) || ""), [decDue, setDecDue] = useState(dr0 && dr0.decDue != null ? dr0.decDue : (meta.decision && meta.decision.due) || "");
  const [busy, setBusy] = useState(false);
  const draftKey = JSON.stringify([gen, feux, why, fsc, dec, decDue]), draftSaved = useRef(draftKey), [draftAt, setDraftAt] = useState(dr0 ? dr0.at : null);
  useEffect(() => { if (draftKey === draftSaved.current) return undefined;
    const t = setTimeout(async () => { const at = new Date().toISOString(), d = { week: cur, at, by: (who || "").trim() || meta.pointBy || "", gen, feux, why, fsc, dec, decDue }, patches = {};
      V.per.forEach(({ r: x }) => { patches[x.pj] = { weekDraft: d }; });
      if ((await onSaveMulti(patches)) !== false) { draftSaved.current = draftKey; setDraftAt(at); } }, 900);
    return () => clearTimeout(t); }, [draftKey]); // eslint-disable-line react-hooks/exhaustive-deps -- draftKey résume le brouillon
  const dirty = gen !== (g0 || "") || JSON.stringify(feux) !== JSON.stringify(f0) || JSON.stringify(why) !== JSON.stringify(w0) || JSON.stringify(acts) !== JSON.stringify(a0) || JSON.stringify(mits) !== JSON.stringify(m0) || dec !== ((meta.decision && meta.decision.t) || "");
  useUnsavedGuard(dirty && draftKey !== draftSaved.current); // v616 : le brouillon est enregistré au fil de la saisie
  const moved = k => (feux[k] || null) !== (f0[k] || null);
  const needWhy = k => feux[k] === "red" && !String(why[k] || "").trim();
  const missing = FEUX.filter(([k]) => needWhy(k)).map(([, l]) => l);
  const pick = (k, v) => { setFeux(f => ({ ...f, [k]: v })); if ((v || null) !== (f0[k] || null) && why[k] === w0[k]) setWhy(w => ({ ...w, [k]: "" })); if ((v || null) === (f0[k] || null)) setWhy(w => ({ ...w, [k]: w0[k] })); };
  const by = (who || "").trim() || meta.pointBy || "";
  const save = async same => {
    if (!same && missing.length) { notify("Expliquez le voyant à risque : " + missing.join(", "), "warn"); return; }
    // v573 (revue, règle v146.12) : un feu Planning rouge demande un plan de mitigation ouvert (celui ajouté dans cette fenêtre compte)
    if ((same ? f0.planning : feux.planning) === "red" && !mits.some(x => !x.done)) { notify("Feu Planning à risque : ajoutez un plan de mitigation (risque et mesure) avant d'enregistrer", "warn"); return; }
    const g = same ? (p.gen != null ? p.gen : notes.gen || "") : gen.trim(), f = same ? { ...feuxOf(meta) } : feux, wy = same ? { ...w0 } : why;
    const d = same ? (meta.decision || null) : dec.trim() ? { t: dec.trim(), due: decDue || null } : null;
    const patches = {};
    V.per.forEach(({ m: mt, F, r: x }) => {
      // v616 (demandé : « bien séparer les machines dans les voyants », ex. PJ424) : un voyant qui vise une machine ne s'écrit que sur elle
      const own = feuxOf(mt), ownWhy = mt.notes || {}, mine = k => !fsc[k] || fsc[k] === x.pj;
      const fx = Object.fromEntries(FEUX.map(([k]) => [k, mine(k) ? f[k] : own[k]]).filter(([, v]) => v != null)), wx = Object.fromEntries(FEUX.map(([k]) => [k, mine(k) ? wy[k] || "" : ownWhy[k] || ""]));
      const Wx = weeksOf(mt), snapW = { at: t0, by, gen: g, feux: fx, why: wx, feuxScope: fsc, decision: d, ...F.auto, ...(same ? { same: true } : {}) };
      const all = { ...Wx, [cur]: snapW }, ks = Object.keys(all).sort().slice(-KEEP);
      patches[x.pj] = { weeks: Object.fromEntries(ks.map(k => [k, all[k]])), notes: { ...(mt.notes || {}), gen: g, ...wx }, notesAt: new Date().toISOString(), weekDraft: null,
        feux: fx, feuxScope: fsc, feuxAt: t0, ...(same ? {} : { actions: acts, mitigations: mits, semAt: t0, mitAt: t0 }), decision: d, pointAt: t0, pointBy: by,
        ...(mt.pointAt && weekKey(mt.pointAt) !== cur ? { pointPrev: { gen: (mt.notes || {}).gen || "", feux: feuxOf(mt), at: mt.pointAt } } : {}) };
    });
    setBusy(true); const ok = await onSaveMulti(patches); setBusy(false); if (ok === false) return;
    celebrate({ title: "Point de la semaine " + Number(cur.slice(5)) + (same ? " validé" : " enregistré"), sub: same ? "Rien n'a changé" + (rows.length > 1 ? " · " + rows.length + " machines" : "") : rows.length > 1 ? rows.length + " machines" : "", card: T.card, ink: T.ink900 }); /* v653 (n° 10) */ onClose(); };
  const inp = { borderRadius: 10, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, padding: "7px 10px", font: "inherit", fontSize: 13.5, boxSizing: "border-box", width: "100%", minHeight: 34 };
  const box = { background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, minWidth: 0 };
  const h = (n, t, s) => <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "baseline", gap: 8 }}><span style={{ color: T.ink500, fontWeight: 500 }}>{n}</span>{t}{s && <small style={{ fontWeight: 500, fontSize: 12, color: T.ink500 }}>{s}</small>}</h4>;
  const tag = t => <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 500, color: T.ink700, whiteSpace: "nowrap" }}><i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: T.amber500, flexShrink: 0 }} />{t}</span>; // v728 : point + mot
  const addAct = () => { if (!nt.trim()) return; setActs(L => [...L, { id: uid(), text: nt.trim(), createdAt: t0, done: false, doneAt: null, due: ndue || null, scope: nsc || "" }]); setNt(""); setNdue(""); };
  const addRisk = () => { if (!nr.trim()) return; setMits(L => [...L, { id: uid(), risk: nr.trim(), measure: nm.trim(), text: nr.trim() + (nm.trim() ? " → " + nm.trim() : ""), level: nlv, scope: nrs || "", createdAt: t0, done: false, doneAt: null }]); setNr(""); setNm(""); };
  const pv = prev ? wkNum(prev.key) : "S-1";
  const rowsShown = (L, f) => L.filter(x => !x.done || x.doneAt === t0).map(f);
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget && !dirty) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(8,12,28,.32)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={"Semaine " + Number(cur.slice(5)) + " · " + (rows.length > 1 ? proj.base : r.pj)} style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(1320px, 100%)", height: "calc(100dvh - 24px)", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "16px 20px 10px" }}><span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 21, fontWeight: 600 }}>Semaine {Number(cur.slice(5))} · {rows.length > 1 ? proj.base + " (" + rows.length + " machines)" : r.pj}</b>
        <span style={{ color: T.ink500, fontSize: 12.5 }}>{base ? "déjà enregistrée le " + fd(base.at) + " · modifiable" : prev ? "pré-remplie avec la " + pv + " : changez seulement ce qui a bougé" : "première semaine enregistrée"}{draftAt ? " · brouillon gardé (pas encore validé)" : ""}</span></span>
        <button type="button" onClick={onClose} style={btn("sec", "sm")}>Fermer</button></div>
      <div className="enogia-wk-grid" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "2px 20px 14px", display: "grid", gridTemplateColumns: "minmax(300px,380px) minmax(0,1fr)", gap: 16, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0, background: T.surface, borderRadius: 16, padding: 12, position: "sticky", top: 0 }}>
        <div style={{ ...box, background: "transparent", boxShadow: "none", padding: "2px 4px" }}>{h("", "Déjà à jour", "sans saisie")}
          {V.ch.length ? V.ch.slice(0, 6).map((c, i) => <Item key={i} chip={c[2]} tone={c[3] === "bad" ? "bad" : "ok"} t={c[1]} s={c[0]} />) : <span style={{ fontSize: 12.5, color: T.ink500 }}>Rien n'a bougé dans l'ordo, les achats, le cash ni les livrables</span>}
          {(V.prod != null || V.cash != null) && <small style={{ fontSize: 12, color: T.ink500 }}>{V.prod != null ? "production " + V.prod + " %" : ""}{V.prod != null && V.cash != null ? " · " : ""}{V.cash != null ? "cash reçu " + V.cash + " %" : ""}</small>}</div>
        <div style={box}>{h("1", "Voyants", "un commentaire à chaque changement")}
          {FEUX.map(([k, l]) => { const m = moved(k), bad = needWhy(k);
            return <div key={k} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "7px 0", borderTop: "1px solid " + T.line }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontWeight: 600 }}>{l}</b>{prev && <small style={{ fontSize: 12, color: T.ink500 }}>{pv} : {lvName(pf[k]).toLowerCase()}</small>}<span style={{ flex: 1 }} />{m && prev && tag(lvName(pf[k]).toLowerCase() + " → " + lvName(feux[k]).toLowerCase())}</span>
              <LevelPick label={l} value={feux[k]} prev={pf[k]} onPick={v => pick(k, v)} />
              {(m || feux[k] === "red" || feux[k] === "yellow" || String(why[k] || "").trim()) && <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input value={why[k] || ""} onChange={e => setWhy(w => ({ ...w, [k]: e.target.value }))} maxLength={200} aria-label={"Commentaire " + l} placeholder={feux[k] === "red" ? "Pourquoi à risque, et la mitigation (obligatoire)" : m ? "Pourquoi ce changement" : "Commentaire"}
                  style={{ ...inp, background: T.surface, border: "1px solid " + (bad ? T.red600 : m ? T.amber500 : "transparent") }} />
                <ScopeSel value={fsc[k]} onChange={v => setFsc(s => ({ ...s, [k]: v }))} rows={rows} label={l} /></span>}
            </div>; })}
        </div></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <label style={box}>{h("2", "Mon mot", "2 à 3 lignes, lu en revue et dans le rapport")}
            <textarea autoFocus={AF && !focus} value={gen} onChange={e => setGen(e.target.value)} maxLength={400} style={{ ...inp, minHeight: 84, lineHeight: 1.5, ...(prev && gen.trim() !== String(p.gen || "").trim() ? { borderColor: T.amber500, boxShadow: "0 0 0 2px " + T.amber100 } : {}) }} placeholder="Où en est le projet, ce qui bloque, ce qui vient" /></label>
          <div style={box}>{h("3", "Actions", "cocher ce qui est fait, changer une échéance, ajouter")}
            {rowsShown(acts, a => <div key={a.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto auto", gap: 8, alignItems: "center", padding: "5px 0", borderTop: "1px solid " + T.line }}>
              <input type="checkbox" checked={!!a.done} aria-label={"Fait : " + a.text} onChange={e => setActs(L => L.map(x => (x.id === a.id ? { ...x, done: e.target.checked, doneAt: e.target.checked ? t0 : null, status: e.target.checked ? "done" : "todo" } : x)))} />
              <span style={{ textDecoration: a.done ? "line-through" : "none", color: a.done ? T.ink500 : T.ink900, minWidth: 0 }}>{a.text}</span>
              {/* v810 (demandé : « pouvoir modifier les dates des actions dans les fiches projets ») : l'échéance se change sur place ; la première date reste dans due0 */}
              <input type="date" value={dueOf(a) || ""} aria-label={"Échéance : " + a.text} title={a.due0 && a.due0 !== dueOf(a) ? "Date initiale : " + fd(a.due0) : undefined}
                onChange={e => { const v = e.target.value || null; setActs(L => L.map(x => (x.id === a.id ? { ...x, due: v, deadline: null, ...(x.due0 === undefined && dueOf(x) && v !== dueOf(x) ? { due0: dueOf(x) } : {}) } : x))); }}
                style={{ ...inp, width: 140, minHeight: 30, fontSize: 12.5, color: dueOf(a) && dueOf(a) < t0 && !a.done ? T.red600 : T.ink900, ...(dueOf(a) && dueOf(a) < t0 && !a.done ? { borderColor: T.red600 } : {}) }} />
              {rows.length > 1 ? <ScopeSel value={a.scope} onChange={v => setActs(L => L.map(x => (x.id === a.id ? { ...x, scope: v } : x)))} rows={rows} label={a.text} /> : <span />}</div>)}
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><input autoFocus={AF && focus === "actions"} value={nt} onChange={e => setNt(e.target.value)} placeholder="Nouvelle action" aria-label="Nouvelle action" style={{ ...inp, flex: "1 1 200px", width: "auto" }} onKeyDown={e => { if (e.key === "Enter") addAct(); }} />
              <input type="date" value={ndue} onChange={e => setNdue(e.target.value)} aria-label="Échéance de la nouvelle action" style={{ ...inp, width: 140 }} />
              <ScopeSel value={nsc} onChange={setNsc} rows={rows} label="nouvelle action" />
              <button type="button" disabled={!nt.trim()} title={!nt.trim() ? "Écrivez d'abord l'action" : undefined} onClick={addAct} style={btn("sec", "sm")}>Ajouter</button></div></div>
          <div style={box}>{h("4", "Risques et mitigations", "le niveau, le risque, ce qu'on fait")}
            {rowsShown(mits, m => { const pp = mitParts(m); return <div key={m.id} style={{ display: "grid", gridTemplateColumns: "22px 92px minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "5px 0", borderTop: "1px solid " + T.line }}>
              <input type="checkbox" checked={!!m.done} aria-label={"Clos : " + pp.risk} onChange={e => setMits(L => L.map(x => (x.id === m.id ? { ...x, done: e.target.checked, doneAt: e.target.checked ? t0 : null } : x)))} />
              <select value={m.level || "mid"} onChange={e => setMits(L => L.map(x => (x.id === m.id ? { ...x, level: e.target.value } : x)))} aria-label={"Niveau du risque " + pp.risk} style={{ ...inp, minHeight: 30, padding: "0 6px", fontSize: 12.5 }}>{RISK_LV.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <span style={{ minWidth: 0, textDecoration: m.done ? "line-through" : "none", color: m.done ? T.ink500 : T.ink900 }}>{pp.risk}{pp.measure && <small style={{ display: "block", color: T.ink500 }}>→ {pp.measure}</small>}</span>
              {rows.length > 1 ? <ScopeSel value={m.scope} onChange={v => setMits(L => L.map(x => (x.id === m.id ? { ...x, scope: v } : x)))} rows={rows} label={pp.risk} /> : <span />}</div>; })}
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <select value={nlv} onChange={e => setNlv(e.target.value)} aria-label="Niveau du nouveau risque" style={{ ...inp, width: 92, padding: "0 6px" }}>{RISK_LV.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <input autoFocus={AF && focus === "risques"} value={nr} onChange={e => setNr(e.target.value)} placeholder="Nouveau risque" aria-label="Nouveau risque" style={{ ...inp, flex: "1 1 150px", width: "auto" }} />
              <input value={nm} onChange={e => setNm(e.target.value)} placeholder="Mitigation" aria-label="Mitigation du nouveau risque" style={{ ...inp, flex: "1 1 150px", width: "auto" }} onKeyDown={e => { if (e.key === "Enter") addRisk(); }} />
              <ScopeSel value={nrs} onChange={setNrs} rows={rows} label="nouveau risque" />
              <button type="button" disabled={!nr.trim()} title={!nr.trim() ? "Écrivez d'abord le risque" : undefined} onClick={addRisk} style={btn("sec", "sm")}>Ajouter</button></div></div>
          <div style={box}>{h("5", "Décision à demander", "facultatif")}
            <div style={{ display: "flex", gap: 6 }}><input value={dec} onChange={e => setDec(e.target.value)} placeholder="ex. valider le transport express" aria-label="Décision demandée" style={{ ...inp, flex: 1 }} />
              <input type="date" value={decDue} onChange={e => setDecDue(e.target.value)} aria-label="Décision avant le" style={{ ...inp, width: 150 }} /></div></div>
          {drift > 0 && !hasDelay && <div style={{ borderRadius: 12, background: T.amber100, color: T.amber600, padding: "9px 11px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <b style={{ fontWeight: 600 }}>Départ à +{drift} j de l'initial sans cause déclarée</b><span style={{ flex: 1 }} /><button type="button" style={btn("sec", "sm")} onClick={onDelays}>Déclarer la cause</button></div>}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px 16px", borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
        <button type="button" disabled={busy || !prev} title={!prev ? "Pas de semaine précédente à reprendre" : undefined} style={btn("sec", "md")} onClick={() => save(true)}>Rien n'a changé</button>
        <span style={{ flex: 1 }} />{missing.length > 0 && <small style={{ color: T.red600, fontWeight: 600 }}>À expliquer : {missing.join(", ")}</small>}
        <small style={{ color: T.ink500 }}>le rapport sera à jour</small>
        <button type="button" disabled={busy} style={btn("pri", "md")} onClick={() => save(false)}>Valider la semaine {Number(cur.slice(5))}</button></div>
    </div></div>, document.body);
}

// pour le rapport chef de projet (page 1) : la même lecture que l'onglet Point
export function weekReport(achatsDoc, proj, r, meta, kpi, livrables) {
  const V = viewData({ achatsDoc }, proj, r, meta, kpi, livrables), prev = V.F.prev, multi = proj.projet && proj.rows.length > 1;
  const nIni = proj.iniOf(V.nxt.r), drift = nIni && nIni.depart && V.nxt.r.depart ? days(nIni.depart, V.nxt.r.depart) : null;
  const open = k => itemsOf(meta, k).filter(x => !x.done);
  const lateAch = V.pieces ? V.pieces.pos.filter(p => p.retard).length : 0;
  return { week: Number(V.F.cur.slice(5)), prevWeek: prev ? Number(prev.key.slice(5)) : null, feux: feuxOf(meta), prevFeux: (prev && prev.feux) || {}, notes: meta.notes || {}, gen: (meta.notes || {}).gen || "", decision: meta.decision || null,
    pointAt: meta.pointAt || null, pointBy: meta.pointBy || "", multi, base: proj.base,
    machines: V.per.map(p => ({ pj: p.r.pj, etat: (ETAT_META[p.r.etat] || {}).label || p.r.etat, depart: p.r.depart || null, tests: p.r.tests || null, pv: Math.round((p.k && p.k.pv) || 0), feu: worstFeu(feuxOf(p.m)) })),
    nextDep: V.nxt.r.depart || null, nextPj: V.nxt.r.pj, drift, dPrev: V.nxt.F.pd.depart && V.nxt.r.depart ? days(V.nxt.F.pd.depart, V.nxt.r.depart) : null,
    prod: V.prod, prevProd: V.prevProd, comps: V.pieces ? { n: V.pieces.n, t: V.pieces.t, late: lateAch } : null, cash: V.cash,
    actions: open("actions").sort((a, b) => String(dueOf(a) || "9").localeCompare(String(dueOf(b) || "9"))).map(a => ({ text: a.text, due: dueOf(a), scope: a.scope || "" })),
    risks: open("mitigations").map(m => { const pp = mitParts(m); return { risk: pp.risk, measure: pp.measure, level: m.level || "mid", scope: m.scope || "" }; }),
    changes: V.ch.slice(0, 5).map(c => ({ src: c[0], t: c[1], v: c[2], bad: c[3] === "bad" })),
    ini: nIni ? { arrivee: nIni.arrivee || null, depart: nIni.depart || null } : null, mad: V.mad, rows: V.per.map(p => ({ pj: p.r.pj, arrivee: p.r.arrivee || null, tests: p.r.tests || null, depart: p.r.depart || null })),
    pays: V.pays.map(p => ({ d: p.doneAt || p.encPrevue || p.factPrevue || null, pct: p.pct, done: !!p.done })),
    // v616 : voyants et commentaires de chaque machine (point commun : un voyant peut ne viser qu'une machine) ; livrables produit du projet
    perFeux: multi ? V.per.map(p => ({ pj: p.r.pj, feux: feuxOf(p.m), notes: p.m.notes || {} })) : null,
    liv: V.liv.map(l => ({ nom: l.nom || "", livre: !!l.livre, livreAt: l.livreAt || null, deadline: l.deadline || null, annonce: annonceOf(l) || null }))
      .sort((a, b) => (a.livre ? 1 : 0) - (b.livre ? 1 : 0) || String(a.deadline || "9").localeCompare(String(b.deadline || "9"))) };
}
