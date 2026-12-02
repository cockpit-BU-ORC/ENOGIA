// v657 (maquette v661-calendrier-production, vue B « Calendrier en blocs » choisie par Gabriel ; remplace la Grille et la Frise de la V655) :
// le Calendrier de production — une ligne par PJ, une colonne par jour ouvré, toutes les opérations du planificateur à la suite en blocs
// continus (nom écrit dedans quand il tient, sinon le code), une opération en parallèle passe en dessous ; jalons (arrivée, FAT, NOBO,
// départ) au-dessus, jours fermés et jours sans production hachurés, trait d’aujourd’hui. Pas de planning initial.
import React, { useMemo, useState } from "react";
import { T, FZF, inkOn, btn, stageSoft } from "../theme";
import { getPjMeta, PRESENCE_META, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { isoWeek } from "../loadWeeks";
import { Segmented } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones, JALONS, opToday } from "../prodOps";

const dOf = s => new Date(s + "T12:00:00");
const addIso = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return toLocalISO(d); };
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
export const jalColor = k => k === "fat" ? PRESENCE_META.client.color : k === "nobo" ? PRESENCE_META.nobo.color : k === "dep" ? stageSoft().depart.solid : stageSoft().arrivee.solid;
// Repère d’un jalon (▲ arrivée, C FAT client, N NOBO, ◆ départ)
export function Jalon({ k, size = 16 }) {
  return <span role="img" aria-label={JALONS[k].l} title={JALONS[k].l} style={{ display: "inline-grid", placeItems: "center", minWidth: size, height: size, borderRadius: 4, background: jalColor(k), color: inkOn(jalColor(k)), boxShadow: "0 0 0 1.5px " + T.card, fontFamily: T.fontDisplay, fontSize: 10, fontWeight: 600, lineHeight: 1, padding: "0 2px", flexShrink: 0, boxSizing: "border-box" }}>{JALONS[k].g}</span>;
}
// Légende : les opérations présentes, puis les jalons
export function OpLegend({ ops }) {
  const seen = new Map(); ops.forEach(o => { if (!seen.has(o.code)) seen.set(o.code, o); });
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", alignItems: "center", fontSize: FZF.xs, color: T.ink700 }}>
    {[...seen.values()].map(o => <span key={o.code} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ display: "inline-grid", placeItems: "center", minWidth: 28, height: 18, borderRadius: 4, background: o.color, color: inkOn(o.color), fontFamily: T.fontDisplay, fontSize: 11, fontWeight: 600, padding: "0 4px" }}>{o.code}</span>{o.label}</span>)}
    {Object.keys(JALONS).map(k => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Jalon k={k} />{JALONS[k].l}</span>)}
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 18, height: 12, borderRadius: 3, backgroundImage: "repeating-linear-gradient(135deg," + T.ink300 + " 0 2px,transparent 2px 5px)", boxShadow: "0 0 0 1px " + T.line }} />Fermé</span>
  </div>;
}
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function workCols(start, weeks) { const out = []; for (let w = 0; w < weeks; w++) for (let k = 0; k < 5; k++) { const d = new Date(start); d.setDate(d.getDate() + w * 7 + k); out.push(toLocalISO(d)); } return out; }
function spanOf(cols, a, b) { const i = cols.findIndex(c => c >= a); let j = -1; for (let k = cols.length - 1; k >= 0; k--) if (cols[k] <= b) { j = k; break; } return i < 0 || j < i ? null : { i, j, cutL: a < cols[0], cutR: b > cols[cols.length - 1] }; }
// un jalon du week-end se range le vendredi d'avant
function colAt(cols, d) { if (d < cols[0] || d > addIso(cols[cols.length - 1], 2)) return -1; let j = -1; for (let k = 0; k < cols.length; k++) if (cols[k] <= d) j = k; return j; }

export function CalendarMachines({ data, onSelectPj, closurePeriods, productionExclusions, opCfg }) {
  const [weeks, setWeeksRaw] = useState(() => { try { const n = parseInt(localStorage.getItem("enogia_cal_weeks2"), 10); return [4, 8, 12].includes(n) ? n : 8; } catch (e) { return 8; } });
  const setWeeks = n => { setWeeksRaw(n); try { localStorage.setItem("enogia_cal_weeks2", String(n)); } catch (e) { /* stockage indisponible */ } };
  const home = () => { const m = mondayOf(new Date()); m.setDate(m.getDate() - 7); return m; };
  const [start, setStart] = useState(home);
  const shift = k => setStart(s => { const x = new Date(s); x.setDate(x.getDate() + 7 * k); return x; });
  const [fitRef, fitH] = useFitHeight({ min: 320 });
  const phone = useIsPhone();
  const todayIso = toLocalISO(new Date()), cols = useMemo(() => workCols(start, weeks), [start, weeks]), n = cols.length, last = cols[n - 1];
  const rows = useMemo(() => {
    const seen = new Set(), out = [];
    (data || []).forEach(r => { if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj);
      const ops = machineOps(r, opCfg), jal = machineMilestones(r);
      if (ops.some(o => o.b >= cols[0] && o.a <= last) || jal.some(j => j.d >= cols[0] && j.d <= addIso(last, 2)))
        out.push({ r, ops, jal, key: (jal.find(j => j.k === "arr") || {}).d || (ops[0] || {}).a || "9999" }); });
    return out.sort((a, b) => a.key.localeCompare(b.key) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true }));
  }, [data, cols, last, opCfg]);
  const visOps = useMemo(() => rows.flatMap(x => x.ops.filter(o => o.b >= cols[0] && o.a <= last)), [rows, cols, last]);
  const closedCols = useMemo(() => cols.map((c, i) => isClosedDay(closurePeriods, c) ? i : -1).filter(i => i >= 0), [cols, closurePeriods]);
  const tCol = cols.indexOf(todayIso), LEFT = phone ? 150 : 260, CMIN = 28;
  const head = { position: "sticky", zIndex: 6, background: T.card, boxSizing: "border-box" };
  const stick = { position: "sticky", left: 0, zIndex: 5, background: T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box" };
  const trackBg = "repeating-linear-gradient(90deg," + T.ink100 + " 0 1px,transparent 1px calc(100% / " + n + ")),repeating-linear-gradient(90deg," + T.line + " 0 1px,transparent 1px calc(100% / " + weeks + "))";
  const hatch = "repeating-linear-gradient(135deg," + T.ink300 + "55 0 3px,transparent 3px 8px)";
  const wkRuns = []; cols.forEach((c, i) => { const w = isoWeek(dOf(c)); if (!wkRuns.length || wkRuns[wkRuns.length - 1].w !== w) wkRuns.push({ w, i, n: 1 }); else wkRuns[wkRuns.length - 1].n++; });
  const title = "S" + isoWeek(dOf(cols[0])) + " → S" + isoWeek(dOf(last)) + " · " + fd(cols[0]) + " au " + fd(last, { day: "numeric", month: "short", year: "numeric" });

  return <div>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <button type="button" onClick={() => shift(-1)} aria-label="Semaine précédente" title="Semaine précédente" style={btn("sec", "sm")}>‹</button>
      <button type="button" onClick={() => shift(1)} aria-label="Semaine suivante" title="Semaine suivante" style={btn("sec", "sm")}>›</button>
      <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{title}</span>
      <button type="button" onClick={() => setStart(home())} style={btn("sec", "sm")}>Aujourd'hui</button>
      <Segmented label="Nombre de semaines" value={weeks} onChange={setWeeks} options={[[4, "4 sem."], [8, "8 sem."], [12, "12 sem."]]} />
    </div>
    <div style={{ padding: "8px 18px", borderBottom: "1px solid " + T.line }}><OpLegend ops={visOps} /></div>
    <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate" }}>
      <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + ",minmax(" + CMIN + "px,1fr))", minWidth: LEFT + n * CMIN }}>
        <div style={{ ...head, ...stick, zIndex: 8, top: 0, gridRow: "1 / span 2", gridColumn: 1, padding: "8px 14px", fontSize: FZF.xs, color: T.ink500, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>PJ · client · étape actuelle</div>
        {wkRuns.map(x => <div key={"w" + x.i} style={{ ...head, top: 0, height: 26, gridRow: 1, gridColumn: (2 + x.i) + " / span " + x.n, padding: "5px 6px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap", overflow: "hidden" }}>
          <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, color: T.ink900, marginRight: 5 }}>S{x.w}</b>{fd(cols[x.i])}</div>)}
        {cols.map((c, i) => { const t = i === tCol, cl = closedCols.includes(i);
          return <div key={c} style={{ ...head, top: 26, height: 32, gridRow: 2, gridColumn: i + 2, textAlign: "center", fontSize: 10, color: t ? T.onFill : T.ink500, background: t ? T.red500 : cl ? T.surfaceAlt : T.card, borderLeft: "1px solid " + (i % 5 === 0 ? T.line : T.ink100), borderBottom: "1px solid " + T.line, paddingTop: 2 }}>
            {"LMMJV"[i % 5]}<span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: 500, color: t ? T.onFill : T.ink900 }}>{dOf(c).getDate()}</span></div>; })}
        {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
        {rows.map(({ r, ops, jal }, ri) => {
          const row = 3 + ri, meta = getPjMeta(r.pj, r), cur = opToday(ops, todayIso), dep = (jal.find(j => j.k === "dep") || {}).d;
          const vis = ops.filter(o => o.b >= cols[0] && o.a <= last), par = vis.some(o => o.lane > 0), H = par ? 68 : 54, off = (productionExclusions && productionExclusions[r.pj]) || [];
          const etape = cur ? cur.label : dep && dep < todayIso ? "Parti" : ops.length && ops[0].a > todayIso ? "À venir" : "—";
          const hatched = closedCols.concat(cols.map((c, i) => off.includes(c) && !closedCols.includes(i) ? i : -1).filter(i => i >= 0));
          return <React.Fragment key={r.pj}>
            <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj}
              style={{ ...stick, gridRow: row, gridColumn: 1, height: H, border: "none", borderBottom: "1px solid " + T.ink100, borderRight: "1px solid " + T.line, padding: "6px 14px", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, minWidth: 0 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} etat={r.etat} /><span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span></span>
              <span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{etape}{dep && <span style={{ color: T.ink500 }}> · départ <b style={{ fontWeight: 600, color: T.ink900 }}>{fd(dep)}</b></span>}</span>
            </button>
            <div style={{ gridRow: row, gridColumn: "2 / span " + n, position: "relative", height: H, borderBottom: "1px solid " + T.ink100, backgroundImage: trackBg }}>
              {hatched.map(i => <div key={"c" + i} aria-hidden="true" title={closedCols.includes(i) ? "Atelier fermé" : "Pas de production ce jour pour " + r.pj} style={{ position: "absolute", top: 0, bottom: 0, left: (i / n * 100) + "%", width: (100 / n) + "%", zIndex: 3, pointerEvents: "none", backgroundImage: hatch }} />)}
              {vis.map((o, k) => { const sp = spanOf(cols, o.a, o.b); if (!sp) return null; const days = sp.j - sp.i + 1, sub = o.lane > 0;
                return <button key={k} type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b)} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b)}
                  style={{ position: "absolute", left: "calc(" + (sp.i / n * 100) + "% + 1px)", width: "calc(" + (days / n * 100) + "% - 2px)", top: sub ? 46 : 20, height: sub ? 16 : 22, zIndex: 2, border: "none", margin: 0, cursor: "pointer",
                    borderRadius: (sp.cutL ? "0 " : "5px ") + (sp.cutR ? "0 0 " : "5px 5px ") + (sp.cutL ? "0" : "5px"), background: o.color, color: inkOn(o.color), padding: "0 5px", display: "flex", alignItems: "center", overflow: "hidden", whiteSpace: "nowrap",
                    fontFamily: T.fontDisplay, fontSize: sub ? 10 : 11, fontWeight: 600, boxShadow: "inset -2px 0 0 " + T.card, boxSizing: "border-box" }}>{sp.cutL ? "← " : ""}{days >= 3 && !sub ? o.label : o.code}</button>; })}
              {jal.map(j => { const i = colAt(cols, j.d); if (i < 0) return null; return <span key={j.k} style={{ position: "absolute", left: "calc(" + ((i + .5) / n * 100) + "% - 8px)", top: 1, zIndex: 4 }}><Jalon k={j.k} /></span>; })}
              {tCol >= 0 && <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: "calc(" + ((tCol + .4) / n * 100) + "%)", width: 2, background: T.red500, zIndex: 4, pointerEvents: "none" }} />}
            </div>
          </React.Fragment>;
        })}
      </div>
    </div>
  </div>;
}
