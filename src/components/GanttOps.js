// v657 (maquette v661-calendrier-production, vue G choisie par Gabriel : « le Gantt doit être visible en jours, semaines, mois et
// trimestre ») : une ligne par PJ, toutes les opérations du planificateur enchaînées (couleur et code de prodOps.js), l’opération en
// parallèle en trait fin dessous, jalons au-dessus, trait d’aujourd’hui. L’échelle passe des jours au trimestre ; en mois et en
// trimestre, le n° de PJ s’écrit au bout de la barre. Pas de planning initial. Les anciens Gantt (année, détaillé) restent accessibles.
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { T, FZF, inkOn, btn } from "../theme";
import { getPjMeta, PjPlate, ETAT_META, ALL_ETATS } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isoWeek } from "../loadWeeks";
import { Segmented, DropFilter, linkBtn } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones, opToday } from "../prodOps";
import { Jalon, OpLegend } from "./CalendarMachines";

const ZOOMS = { J: { l: "Jours", px: 22 }, S: { l: "Semaines", px: 9 }, M: { l: "Mois", px: 3.2 }, T: { l: "Trimestre", px: 1.3 } };
const dOf = s => new Date(s + "T12:00:00");
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
const DAY = 864e5;

export function GanttOps({ data, opCfg, onSelectPj, closurePeriods, onMode, selEtats, setSelEtats, allPJs, selPJs, setSelPJs }) {
  const [zoom, setZoomRaw] = useState(() => { try { const z = localStorage.getItem("enogia_gantt_zoom"); return ZOOMS[z] ? z : "S"; } catch (e) { return "S"; } });
  const setZoom = z => { setZoomRaw(z); try { localStorage.setItem("enogia_gantt_zoom", z); } catch (e) { /* stockage indisponible */ } };
  const phone = useIsPhone(), LW = phone ? 150 : 250, ROW = 54, px = ZOOMS[zoom].px;
  const [fitRef, fitH] = useFitHeight({ min: 320 }), scRef = useRef(null);
  const setScroll = useCallback(el => { scRef.current = el; fitRef(el); }, [fitRef]);
  const todayIso = toLocalISO(new Date());
  const rows = useMemo(() => {
    const seen = new Set(), out = [];
    (data || []).forEach(r => { if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj); const ops = machineOps(r, opCfg), jal = machineMilestones(r);
      if (ops.length || jal.length) out.push({ r, ops, jal, key: (jal.find(j => j.k === "arr") || {}).d || (ops[0] || {}).a || "9999" }); });
    return out.sort((a, b) => a.key.localeCompare(b.key) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true }));
  }, [data, opCfg]);
  // étendue : 3 mois avant aujourd’hui → 12 mois après, élargie aux dates des PJ (deux ans au plus de chaque côté)
  const [G0, G1] = useMemo(() => {
    const t = new Date(), lo = new Date(t.getFullYear(), t.getMonth() - 3, 1), hi = new Date(t.getFullYear(), t.getMonth() + 13, 1);
    const minA = new Date(t.getFullYear() - 2, 0, 1), maxB = new Date(t.getFullYear() + 3, 0, 1);
    rows.forEach(({ ops, jal }) => [...ops.map(o => o.a), ...jal.map(j => j.d)].forEach(s => { const d = dOf(s); if (d < lo && d > minA) lo.setTime(new Date(d.getFullYear(), d.getMonth(), 1).getTime()); }));
    rows.forEach(({ ops, jal }) => [...ops.map(o => o.b), ...jal.map(j => j.d)].forEach(s => { const d = dOf(s); if (d >= hi && d < maxB) hi.setTime(new Date(d.getFullYear(), d.getMonth() + 2, 1).getTime()); }));
    return [lo, hi];
  }, [rows]);
  const X = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - G0) / DAY) * px;
  const XI = s => X(dOf(s)), XE = s => X(new Date(dOf(s).getTime() + DAY)), TW = X(G1), xToday = X(new Date()) + px * 0.4;
  // échelle : deux niveaux
  const scale = useMemo(() => {
    const s1 = [], s2 = [], mon = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }, t = new Date();
    if (zoom === "J" || zoom === "S") {
      for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) s1.push([d, new Date(d.getFullYear(), d.getMonth() + 1, 1), d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })]);
      if (zoom === "J") for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) s2.push([d, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), "LMMJVSD"[(d.getDay() + 6) % 7] + " " + d.getDate(), toLocalISO(d) === todayIso, d.getDay() % 6 === 0]);
      else for (let d = mon(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) { const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7); s2.push([d, e, "S" + isoWeek(d), d <= t && t < e]); }
    } else {
      for (let y = G0.getFullYear(); y <= G1.getFullYear(); y++) s1.push([new Date(y, 0, 1), new Date(y + 1, 0, 1), String(y)]);
      if (zoom === "M") for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) s2.push([d, new Date(d.getFullYear(), d.getMonth() + 1, 1), d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""), d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth()]);
      else for (let d = new Date(G0.getFullYear(), Math.floor(G0.getMonth() / 3) * 3, 1); d < G1; d = new Date(d.getFullYear(), d.getMonth() + 3, 1)) { const e = new Date(d.getFullYear(), d.getMonth() + 3, 1); s2.push([d, e, "T" + (Math.floor(d.getMonth() / 3) + 1) + " " + d.getFullYear(), d <= t && t < e]); }
    }
    return [s1, s2];
  }, [zoom, G0, G1, todayIso]);
  const closedDays = useMemo(() => { if (zoom !== "J") return []; const out = []; (closurePeriods || []).forEach(p => { if (!p || !p.start) return; for (let d = dOf(String(p.start).slice(0, 10)); d <= dOf(String(p.end || p.start).slice(0, 10)); d = new Date(d.getTime() + DAY)) out.push(new Date(d)); }); return out; }, [zoom, closurePeriods]);
  const goToday = () => { const el = scRef.current; if (el) el.scrollLeft = Math.max(0, xToday - (el.clientWidth - LW) * 0.3); };
  useLayoutEffect(goToday, [zoom, G0]); // eslint-disable-line react-hooks/exhaustive-deps
  const visOps = useMemo(() => rows.flatMap(x => x.ops), [rows]);
  const cell = (a, b) => { const x0 = Math.max(0, X(a)), x1 = Math.min(TW, X(b)); return x1 > x0 ? { left: x0, width: x1 - x0 } : null; };
  const head = { position: "sticky", top: 0, zIndex: 6, background: T.card };
  const hatch = "repeating-linear-gradient(135deg," + T.ink300 + "55 0 3px,transparent 3px 8px)";

  return <div className="enogia-view-in" style={{ background: T.surface, borderRadius: 20, overflow: "hidden", boxShadow: T.shadowCard, fontFamily: T.font }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <Segmented label="Échelle du Gantt" size="md" value={zoom} onChange={setZoom} options={Object.entries(ZOOMS).map(([k, v]) => [k, v.l])} />
      <button type="button" onClick={goToday} style={btn("sec", "sm")}>Aujourd'hui</button>
      <span style={{ flex: 1 }} />
      {setSelEtats && <DropFilter label="État" options={ALL_ETATS} selected={selEtats} onChange={setSelEtats} getLabel={o => ETAT_META[o]?.label || o} />}
      {allPJs && <DropFilter label="PJ" options={allPJs} selected={selPJs || new Set(allPJs)} onChange={setSelPJs} />}
      {onMode && <button type="button" onClick={() => onMode("annee")} style={linkBtn()}>Gantt de l'année</button>}
      {onMode && <button type="button" onClick={() => onMode("detail")} style={linkBtn()}>Gantt détaillé (retards)</button>}
    </div>
    <div style={{ padding: "8px 18px", borderBottom: "1px solid " + T.line, background: T.card }}><OpLegend ops={visOps} /></div>
    <div ref={setScroll} style={{ overflow: "auto", maxHeight: fitH || "70dvh", background: T.card, isolation: "isolate" }}>
      <div style={{ width: LW + TW, position: "relative" }}>
        <div style={{ ...head, display: "flex" }}>
          <div style={{ position: "sticky", left: 0, zIndex: 7, width: LW, flex: "none", background: T.card, borderRight: "1px solid " + T.line, borderBottom: "1px solid " + T.line, padding: "8px 12px", fontSize: FZF.xs, color: T.ink500, display: "flex", alignItems: "flex-end", boxSizing: "border-box" }}>PJ · client · étape actuelle</div>
          <div style={{ width: TW, flex: "none" }}>
            <div style={{ position: "relative", height: 26, borderBottom: "1px solid " + T.ink100 }}>{scale[0].map(([a, b, l]) => { const c = cell(a, b); return c && <div key={+a} style={{ position: "absolute", ...c, top: 0, bottom: 0, borderLeft: "1px solid " + T.line, padding: "5px 6px", fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textTransform: "capitalize", boxSizing: "border-box" }}>{l}</div>; })}</div>
            <div style={{ position: "relative", height: 28, borderBottom: "1px solid " + T.line }}>{scale[1].map(([a, b, l, t, we]) => { const c = cell(a, b); return c && <div key={+a} style={{ position: "absolute", ...c, top: 0, bottom: 0, borderLeft: "1px solid " + T.ink100, textAlign: "center", paddingTop: 6, fontSize: 11, color: t ? T.onFill : T.ink500, background: t ? T.red500 : we ? T.surfaceAlt : "transparent", whiteSpace: "nowrap", overflow: "hidden", boxSizing: "border-box" }}>{c.width >= 22 ? l : ""}</div>; })}</div>
          </div>
        </div>
        {!rows.length && <div style={{ padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ à afficher</div>}
        {rows.map(({ r, ops, jal }) => {
          const meta = getPjMeta(r.pj, r), cur = opToday(ops, todayIso), dep = (jal.find(j => j.k === "dep") || {}).d, main = ops.filter(o => o.lane === 0);
          const etape = cur ? cur.label : dep && dep < todayIso ? "Parti" : ops.length && ops[0].a > todayIso ? "À venir" : "—";
          const endX = Math.max(main.length ? XE(main[main.length - 1].b) : 0, dep ? XE(dep) : 0);
          return <div key={r.pj} style={{ display: "flex" }}>
            <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj}
              style={{ position: "sticky", left: 0, zIndex: 5, width: LW, height: ROW, flex: "none", background: T.card, border: "none", borderRight: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, padding: "6px 12px", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, minWidth: 0, boxSizing: "border-box" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} etat={r.etat} /><span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span></span>
              <span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{etape}{dep && <span style={{ color: T.ink500 }}> · départ <b style={{ fontWeight: 600, color: T.ink900 }}>{fd(dep)}</b></span>}</span>
            </button>
            <div style={{ position: "relative", width: TW, height: ROW, flex: "none", borderBottom: "1px solid " + T.ink100 }}>
              {closedDays.map(d => <div key={+d} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: X(d), width: px, backgroundImage: hatch, zIndex: 3, pointerEvents: "none" }} />)}
              {ops.map((o, k) => { const x0 = XI(o.a), w = Math.max(2, XE(o.b) - x0), sub = o.lane > 0;
                return <button key={k} type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b)} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b)}
                  style={{ position: "absolute", left: x0, width: w, top: sub ? 40 : 16, height: sub ? 8 : 22, zIndex: 2, border: "none", margin: 0, padding: sub ? 0 : "0 5px", borderRadius: sub ? 3 : 4, cursor: "pointer", background: o.color, color: inkOn(o.color),
                    display: "flex", alignItems: "center", overflow: "hidden", whiteSpace: "nowrap", fontFamily: T.fontDisplay, fontSize: 10.5, fontWeight: 600, boxShadow: "inset -1px 0 0 " + T.card, boxSizing: "border-box" }}>{sub ? "" : w >= 80 ? o.label : w >= 26 ? o.code : ""}</button>; })}
              {jal.map(j => <span key={j.k} style={{ position: "absolute", left: (XI(j.d) + XE(j.d)) / 2 - 8, top: 0, zIndex: 4 }}><Jalon k={j.k} size={14} /></span>)}
              {(zoom === "M" || zoom === "T") && endX > 0 && <span style={{ position: "absolute", left: endX + 12, top: 18, fontFamily: T.fontDisplay, fontSize: FZF.xs, fontWeight: 600, color: T.ink900, whiteSpace: "nowrap", zIndex: 2 }}>{r.pj}</span>}
              <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: xToday, width: 2, background: T.red500, zIndex: 4, pointerEvents: "none" }} />
            </div>
          </div>;
        })}
      </div>
    </div>
    <div style={{ padding: "8px 18px", fontSize: FZF.xs, color: T.ink500, borderTop: "1px solid " + T.line }}>Une opération en parallèle passe en trait fin sous la suite · un clic ouvre la fiche du PJ</div>
  </div>;
}
