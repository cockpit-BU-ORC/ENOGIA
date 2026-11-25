// v310 (maquette v310-calendrier, « vue Mois » validée : « tant qu'il y a de la production, laisser le jalon production tous les jours ») :
// le mois sur une page, lundi → vendredi. Par jour : les jalons (arrivée, début des tests, fin de production, départ, visites client / NOBO)
// en plaques pleines, puis (v537) la production et les tests en barres continues par PJ ;
// « + N autres » déplie la semaine (v573). Un événement du week-end est rangé le vendredi (« sam. » / « dim. »). Clic sur une plaque = fiche du PJ.
import React, { useMemo, useState } from "react";
import { T, FZF, stagePalette } from "../theme";
import { presenceDates, PRESENCE_META } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { isoWeek } from "../loadWeeks";
import { useIsPhone } from "../useIsPhone";
import { getDayStatus, MilestoneGlyph } from "./CalendarView";

const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const RANK = { "Départ": 0, "Arrivée": 1, "Fin prod": 2, visit: 3, "Début tests": 4, "Tests": 5, "Production": 6 };
const LABEL = { "Départ": "Départ", "Arrivée": "Arrivée", "Fin prod": "Fin de prod", "Début tests": "Début tests", "Tests": "Au banc", "Production": "Production" };
// v358 (audit, téléphone) : sous 640 px le libellé ne tient plus dans la plaque — une lettre le remplace (rappelée dans la légende)
const SHORT = { "Départ": "D", "Arrivée": "A", "Fin de prod": "F", "Début tests": "T", "Au banc": "B", "Production": "P", "Visite Client": "C", "Visite NOBO": "N" };
const isoOf = v => { if (!v) return ""; const d = new Date(v); return isNaN(d) ? "" : toLocalISO(d); };

// Événements d'un jour pour toutes les machines (une entrée par PJ et par étape).
function dayEvents(rows, day, productionExclusions, closed) {
  const k = toLocalISO(day), out = [];
  rows.forEach(r => {
    const st = getDayStatus(r, day, productionExclusions && productionExclusions[r.pj]);
    if (st) st.split(" + ").forEach(s => {
      if (s === "Production" && closed) return;
      const kind = s === "Tests" && isoOf(r.tests) === k ? "Début tests" : s;
      out.push({ pj: r.pj, kind, stage: s === "Tests" ? "Tests" : s, quiet: kind === "Production" || kind === "Tests" });
    });
    const pd = presenceDates(r.clientPresence);
    ["client", "nobo"].forEach(w => { if (pd[w] && isoOf(pd[w]) === k) out.push({ pj: r.pj, kind: "visit", who: w, quiet: false }); });
  });
  return out.sort((a, b) => RANK[a.kind] - RANK[b.kind] || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
}

function Plate({ ev, onOpen, note }) {
  const P = stagePalette();
  const vis = ev.kind === "visit" ? PRESENCE_META[ev.who] : null;
  const s = vis ? null : P[ev.stage] || P["Production"];
  const label = vis ? "Visite " + vis.label : LABEL[ev.kind] || ev.kind;
  const style = ev.quiet
    ? { background: T.surfaceAlt, color: T.ink700, boxShadow: "inset 3px 0 0 " + s.c }
    : vis ? { background: vis.bg, color: vis.ink, boxShadow: "inset 3px 0 0 " + vis.color } : { background: s.c, color: s.t };
  return <button type="button" onClick={() => onOpen(ev.pj)} title={ev.pj + " · " + label + (note ? " (" + note + ")" : "") + " — ouvrir la fiche"}
    className="enogia-cm-plate" style={{ display: "flex", alignItems: "baseline", gap: 6, width: "100%", minWidth: 0, minHeight: 22, padding: "2px 6px 2px 7px", border: "none", borderRadius: 4, cursor: "pointer", fontFamily: T.font, textAlign: "left", ...style }}>
    {(ev.kind === "Arrivée" || ev.kind === "Départ") && <span style={{ alignSelf: "center" }}><MilestoneGlyph kind={ev.kind} size={12} onFill /></span>}
    <b className="enogia-cm-pj" style={{ fontFamily: T.fontDisplay, fontSize: FZF.xs, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>{/^PJ/.test(ev.pj) ? <><span className="enogia-cm-pfx">PJ</span>{ev.pj.slice(2)}</> : ev.pj}</b>
    <span className="enogia-cm-long" style={{ fontSize: FZF.xs, opacity: ev.quiet ? 0.9 : 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}{note ? " · " + note : ""}</span>
    <span className="enogia-cm-short" aria-hidden="true" style={{ fontSize: FZF.xs, fontWeight: 600, marginLeft: "auto" }}>{SHORT[label] || (vis ? (ev.who === "nobo" ? "N" : "C") : label[0])}</span>
  </button>;
}

export function CalendarMonth({ data, month, closurePeriods, productionExclusions, onSelectPj }) {
  // v573 : semaines dépliées (« + N autres PJ »)
  const [openW, setOpenW] = useState(() => new Set());
  const toggleW = k => setOpenW(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const phone = useIsPhone();
  const rows = useMemo(() => { const m = new Map(); (data || []).forEach(r => { if (r && r.pj && !m.has(r.pj)) m.set(r.pj, r); }); return [...m.values()]; }, [data]);
  const weeks = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1), last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const mon = new Date(first); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const out = [];
    for (let w = new Date(mon); w <= last; w.setDate(w.getDate() + 7)) out.push(new Date(w));
    return out;
  }, [month]);
  const todayK = toLocalISO(new Date());
  const onOpen = pj => onSelectPj && onSelectPj(pj);
  const cells = useMemo(() => weeks.flatMap(w => [0, 1, 2, 3, 4].map(i => {
    const d = new Date(w); d.setDate(d.getDate() + i);
    const k = toLocalISO(d), closed = isClosedDay(closurePeriods, k);
    let evs = dayEvents(rows, d, productionExclusions, closed).map(ev => ({ ev }));
    if (i === 4) [5, 6].forEach(j => { // week-end → vendredi
      const we = new Date(w); we.setDate(we.getDate() + j);
      dayEvents(rows, we, productionExclusions, true).filter(e => !e.quiet).forEach(ev => evs.unshift({ ev, note: (j === 5 ? "sam. " : "dim. ") + we.getDate() }));
    });
    const cp = closed && (closurePeriods || []).find(p => p && p.start && toLocalISO(new Date(p.start)) <= k && k <= toLocalISO(new Date(p.end || p.start)));
    return { d, k, i, evs, closed, closedLabel: cp && cp.label, out: d.getMonth() !== month.getMonth() };
  })), [weeks, rows, closurePeriods, productionExclusions, month]);
  const legend = [["Arrivée", "Arrivée"], ["Production", "Production"], ["Tests", "Tests"], ["Fin prod", "Fin de prod"], ["Départ", "Départ"]];
  const P = stagePalette();

  // v436 (audit, B2) : au téléphone, la grille de 5 colonnes coupait les n° de PJ (« 90… ») — une ligne par jour, jalons en clair
  if (phone) return <div style={{ padding: "8px 8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
    {cells.filter(c => !c.out).map(c => { const isToday = c.k === todayK, miles = c.evs.filter(x => !x.ev.quiet), quiet = c.evs.filter(x => x.ev.quiet);
      const grp = k => quiet.filter(x => x.ev.stage === k).map(x => x.ev.pj.replace(/^PJ/, ""));
      const banc = grp("Tests"), prod = grp("Production");
      return <section key={c.k} aria-label={c.d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} style={{ background: c.closed ? T.surfaceAlt : T.card, border: "1px solid " + (isToday ? T.red500 : T.line), borderRadius: 8, padding: "8px 10px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <b style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZF.md, color: isToday ? T.red600 : T.ink900 }}>{c.d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</b>
          {c.i === 0 && <span style={{ fontSize: FZF.xs, color: T.ink700 }}>S{isoWeek(c.d)}</span>}
          {isToday && <span style={{ fontSize: FZF.xs, fontWeight: 500, color: T.red600 }}>aujourd'hui</span>}
          {c.closed && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{c.closedLabel || "Atelier fermé"}</span>}
        </div>
        {miles.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>{miles.map((x, j) => { const ev = x.ev, vis = ev.kind === "visit" ? PRESENCE_META[ev.who] : null, st = vis ? null : P[ev.stage] || P["Production"];
          return <button key={ev.pj + ev.kind + (ev.who || "") + j} type="button" onClick={() => onOpen(ev.pj)} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, padding: "4px 10px", border: "none", borderRadius: 8, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, textAlign: "left", background: vis ? vis.bg : st.c, color: vis ? vis.ink : st.t }}>
            {(ev.kind === "Arrivée" || ev.kind === "Départ") && <MilestoneGlyph kind={ev.kind} size={12} onFill />}<b style={{ fontWeight: 600 }}>{ev.pj}</b><span>{vis ? "Visite " + vis.label : LABEL[ev.kind] || ev.kind}{x.note ? " · " + x.note : ""}</span></button>; })}</div>}
        {(banc.length > 0 || prod.length > 0) && <p style={{ margin: "6px 0 0", fontSize: FZF.xs, color: T.ink500, lineHeight: 1.4 }}>{banc.length > 0 && <>au banc : <span style={{ color: T.ink700 }}>{banc.join(", ")}</span></>}{banc.length > 0 && prod.length > 0 ? " · " : ""}{prod.length > 0 && <>en production : <span style={{ color: T.ink700 }}>{prod.join(", ")}</span></>}</p>}
        {!c.evs.length && !c.closed && <p style={{ margin: "4px 0 0", fontSize: FZF.xs, color: T.ink500 }}>rien de prévu</p>}
      </section>; })}
  </div>;

  // v537 (maquette v535 « Calendrier A · barres continues ») : par semaine, les jalons du jour (arrivée, début des tests, fin de prod, départ,
  // visites) dans la case du jour ; la production et les tests deviennent une barre continue par PJ sur les jours concernés (plus de
  // « Production » répété chaque jour). Clic sur une barre ou un jalon = fiche du PJ.
  // v573 (revue) : au-delà de 8 lignes, « + N autres PJ » est un bouton qui déplie la semaine (sinon ces PJ n'étaient ni visibles ni ouvrables)
  const LANES_MAX = 8;
  const byWeek = weeks.map((w, wi) => {
    const days5 = cells.slice(wi * 5, wi * 5 + 5), runs = [], seen = new Map();
    days5.forEach((c, di) => c.evs.filter(x => x.ev.quiet).forEach(x => { const k = x.ev.pj + "|" + x.ev.stage; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(di); }));
    seen.forEach((ds, k) => { const [pj, stage] = k.split("|"); let a = ds[0], b = ds[0];
      for (let i = 1; i <= ds.length; i++) { if (i < ds.length && ds[i] === b + 1) { b = ds[i]; continue; } runs.push({ pj, stage, a, b }); if (i < ds.length) { a = ds[i]; b = ds[i]; } } });
    runs.sort((x, y) => String(x.pj).localeCompare(String(y.pj), "fr", { numeric: true }) || x.a - y.a);
    // une ligne par PJ (ses étapes de la semaine se suivent sur la même ligne)
    const lanes = []; runs.forEach(r => { let L = lanes.find(l => l.pj === r.pj && l.runs.every(x => x.b < r.a || x.a > r.b)); if (!L) { L = { pj: r.pj, runs: [] }; lanes.push(L); } L.runs.push(r); });
    return { w, days5, lanes };
  });
  const barStyle = stage => { const s = P[stage] || P["Production"]; return { background: stage === "Tests" ? s.c + "3D" : s.c + "26", color: T.ink900, boxShadow: "inset 3px 0 0 " + s.c }; };
  return <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
    <div role="grid" aria-label={"Mois de " + month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} style={{ border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden", background: T.line, display: "flex", flexDirection: "column", gap: 1 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 1 }}>{DAY_NAMES.map(n => <div key={n} role="columnheader" style={{ background: T.card, padding: "8px 10px", fontSize: FZF.xs, fontWeight: 500, color: T.ink500 }}>{n}</div>)}</div>
      {byWeek.map(({ w, days5, lanes }) => { const wk = toLocalISO(w), all = openW.has(wk), shown = all ? lanes : lanes.slice(0, LANES_MAX), hidden = new Set(lanes.slice(LANES_MAX).map(l => l.pj)).size;
        return <div key={toLocalISO(w)} role="row" style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", columnGap: 1, background: T.line }}>
          {days5.map(c => { const isToday = c.k === todayK, miles = c.evs.filter(x => !x.ev.quiet);
            return <div key={c.k} role="gridcell" aria-label={c.d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + (miles.length ? ", " + miles.length + " jalon" + (miles.length > 1 ? "s" : "") : "")}
              style={{ gridRow: 1, background: c.closed ? T.surfaceAlt : c.out ? T.surface : isToday ? T.red500 + "12" : T.card, boxShadow: isToday ? "inset 0 3px 0 " + T.red500 : "none", padding: "6px 8px 4px", display: "flex", flexDirection: "column", gap: 3, minWidth: 0, minHeight: 56, opacity: c.out ? 0.6 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZF.md, color: isToday ? T.red600 : c.out ? T.ink500 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{c.d.getDate()}{c.d.getDate() === 1 || (c.out && c.i === 0) ? " " + c.d.toLocaleDateString("fr-FR", { month: "short" }) : ""}{isToday && <small style={{ fontFamily: T.font, fontSize: FZF.xs, fontWeight: 500, marginLeft: 6 }}>aujourd'hui</small>}</span>
                {c.i === 0 && <span style={{ fontSize: FZF.xs, color: T.ink700 }}>S{isoWeek(c.d)}</span>}</div>
              {c.closed && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{c.closedLabel || "Atelier fermé"}</span>}
              {miles.map((x, j) => <Plate key={x.ev.pj + x.ev.kind + (x.ev.who || "") + j} ev={x.ev} note={x.note} onOpen={onOpen} />)}
            </div>; })}
          {shown.map((L, li) => <React.Fragment key={L.pj + li}>
            {days5.map((c, di) => <div key={di} aria-hidden="true" style={{ gridRow: li + 2, gridColumn: di + 1, background: c.closed ? T.surfaceAlt : c.out ? T.surface : c.k === todayK ? T.red500 + "12" : T.card, opacity: c.out ? 0.6 : 1, minHeight: 28 }} />)}
            {L.runs.map(rn => <button key={rn.stage + rn.a} type="button" onClick={() => onOpen(rn.pj)} title={rn.pj + " · " + (rn.stage === "Tests" ? "au banc" : "production") + " — ouvrir la fiche"}
              style={{ gridRow: li + 2, gridColumn: (rn.a + 1) + " / " + (rn.b + 2), zIndex: 1, margin: "3px 4px", minHeight: 22, border: "none", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, padding: "0 8px", fontFamily: T.font, fontSize: FZF.xs, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", ...barStyle(rn.stage) }}>
              <b style={{ fontFamily: T.fontDisplay, fontWeight: 600 }}>{rn.pj}</b><span style={{ overflow: "hidden", textOverflow: "ellipsis", color: T.ink700 }}>{rn.stage === "Tests" ? "Au banc" : "Production"}</span></button>)}
          </React.Fragment>)}
          {lanes.length > LANES_MAX && <div style={{ gridRow: shown.length + 2, gridColumn: "1 / 6", background: T.card, padding: "2px 6px 6px" }}><button type="button" onClick={() => toggleW(wk)} aria-expanded={all}
            style={{ border: "none", background: "transparent", color: T.accentInk, font: "inherit", fontSize: FZF.xs, fontWeight: 500, cursor: "pointer", minHeight: 24, padding: "0 4px" }}>{all ? "Réduire" : "+ " + hidden + " autre" + (hidden > 1 ? "s" : "") + " PJ en production cette semaine"}</button></div>}
          {!lanes.length && <div aria-hidden="true" style={{ gridRow: 2, gridColumn: "1 / 6", background: T.card, minHeight: 8 }} />}
        </div>; })}
    </div>
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink700, alignItems: "center" }}>
      {legend.map(([k, l]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{k === "Arrivée" || k === "Départ" ? <MilestoneGlyph kind={k} size={12} /> : <i style={{ width: k === "Production" || k === "Tests" ? 22 : 12, height: 12, borderRadius: 4, ...(k === "Production" || k === "Tests" ? barStyle(k) : { background: P[k].c }) }} />}{k === "Tests" ? "Au banc" : l}</span>)}
      {["client", "nobo"].map(w => <span key={w} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: PRESENCE_META[w].bg, boxShadow: "inset 3px 0 0 " + PRESENCE_META[w].color }} />Visite {PRESENCE_META[w].label}</span>)}
      <span style={{ color: T.ink500 }}>Barres = production ou banc, sur les jours concernés ; plaques = jalons du jour. Week-end rangé le vendredi.</span>
    </div>
  </div>;
}

// v545 (maquette v535-gantt-calendrier.html, Calendrier B recommandé pour le jour : « je ne vois pas d'amélioration sur semaines et jours ») :
// agenda de 4 semaines à partir de `from` — par jour, le nombre de PJ en production (petite jauge) puis les événements (arrivée, début des
// tests, fin de production, départ, visites) ; les jours ouvrés sans événement se regroupent sur une ligne ; le week-end n'apparaît que s'il a
// un événement.
const DOW = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
export function CalendarAgenda({ data, from, closurePeriods, productionExclusions, onSelectPj }) {
  const rows = useMemo(() => { const m = new Map(); (data || []).forEach(r => { if (r && r.pj && !m.has(r.pj)) m.set(r.pj, r); }); return [...m.values()]; }, [data]);
  const todayK = toLocalISO(new Date());
  const days = useMemo(() => { const out = []; for (let i = 0; i < 28; i++) { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i), closed = isClosedDay(closurePeriods, toLocalISO(d));
    const ev = dayEvents(rows, d, productionExclusions, closed), we = d.getDay() === 0 || d.getDay() === 6;
    out.push({ d, k: toLocalISO(d), we, closed, prod: ev.filter(e => e.kind === "Production").length, events: ev.filter(e => !e.quiet) }); } return out; }, [rows, from, closurePeriods, productionExclusions]);
  const maxP = Math.max(1, ...days.map(x => x.prod));
  const blocks = []; days.forEach(x => { if (x.events.length) { blocks.push({ day: x }); return; } if (x.we) return; const last = blocks[blocks.length - 1];
    if (last && last.quiet) last.quiet.push(x); else blocks.push({ quiet: [x] }); });
  const fdS = d => DOW[d.getDay()] + " " + d.getDate() + (d.getDate() === 1 || d === days[0].d ? " " + d.toLocaleDateString("fr-FR", { month: "short" }) : "");
  const gauge = n => <span title={n + " PJ en production"} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums", minWidth: 110 }}>
    <span aria-hidden="true" style={{ width: 60, height: 6, borderRadius: 3, background: T.surfaceAlt, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: (n / maxP * 100) + "%", background: stagePalette()["Production"].c }} /></span>{n} en prod.</span>;
  return <div role="list" aria-label="Agenda des 4 semaines" style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 2px" }}>
    {blocks.map((b, i) => b.quiet
      ? <div key={"q" + i} role="listitem" style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 14px", borderRadius: 12, color: T.ink500, fontSize: FZF.sm, background: "transparent" }}>
          <span style={{ minWidth: 150 }}>{b.quiet.length > 1 ? fdS(b.quiet[0].d) + " → " + fdS(b.quiet[b.quiet.length - 1].d) : fdS(b.quiet[0].d)}{b.quiet.some(x => x.k === todayK) ? " · aujourd'hui" : ""}</span>
          <span style={{ flex: 1 }}>{b.quiet.every(x => x.closed) ? "atelier fermé" : "aucun événement"}</span>{gauge(Math.max(...b.quiet.map(x => x.prod)))}</div>
      : <div key={b.day.k} role="listitem" style={{ display: "grid", gridTemplateColumns: "150px minmax(0,1fr) auto", gap: 12, alignItems: "start", padding: "10px 14px", borderRadius: 16, background: T.card, boxShadow: b.day.k === todayK ? "inset 3px 0 0 " + T.red500 + ", " + T.shadowCard : T.shadowCard }}>
          <div><b style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, color: b.day.k === todayK ? T.red600 : T.ink900 }}>{fdS(b.day.d)}</b>{b.day.k === todayK && <div style={{ fontSize: FZF.xs, color: T.red600 }}>aujourd'hui</div>}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 6 }}>{b.day.events.map((ev, j) => <Plate key={ev.pj + ev.kind + j} ev={ev} onOpen={onSelectPj || (() => {})} />)}</div>
          {gauge(b.day.prod)}</div>)}
  </div>;
}
