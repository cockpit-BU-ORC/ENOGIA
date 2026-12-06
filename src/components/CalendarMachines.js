// v660 (maquette v662-calendrier-gantt-simple validée : « ok pour le calendrier ») : le Calendrier — une ligne par PJ, trois échelles.
// Jours : une colonne par jour ouvré, les tâches du planificateur à la suite en blocs, nom écrit en entier (une tâche en parallèle passe
// dessous) ; Semaines et Mois : une case par période, les tâches de la période écrites en toutes lettres avec leurs jours.
// Trois couleurs seulement, celles des étapes (Production, Tests, Packing) ; une tâche ajoutée dans le planificateur s’écrit comme les
// tâches habituelles. Jalons (arrivée, FAT client, NOBO, départ), jours fermés et jours sans production hachurés, trait d’aujourd’hui.
// Pas de planning initial. Remplace le Calendrier de production en blocs (V657) et les vues Jour / Semaine.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { T, FZF, inkOn, btn, stageSoft } from "../theme";
import { getPjMeta, PRESENCE_META, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { isoWeek } from "../loadWeeks";
import { Segmented } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones, JALONS, opToday } from "../prodOps";
import { attachDragPan } from "../dragPan";
import { smooth } from "../scrollMode";

const dOf = s => new Date(s + "T12:00:00");
const addIso = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return toLocalISO(d); };
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
const DN = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
export const PHASE_LABEL = { production: "Production", tests: "Tests", finProd: "Packing" };
// Couleurs d’une phase (relues à chaque rendu : clair / sombre) : solid = plein, bg = fond doux, ink = texte sur le fond doux
export const phaseStyle = ph => { const S = stageSoft(), s = S[ph] || S.production; return { solid: s.solid, bg: s.bg, ink: s.ink }; };
export const jalColor = k => k === "fat" ? PRESENCE_META.client.color : k === "nobo" ? PRESENCE_META.nobo.color : k === "dep" ? stageSoft().depart.solid : stageSoft().arrivee.solid;
// Repère d’un jalon (▲ arrivée, C FAT client, N NOBO, ◆ départ)
export function Jalon({ k, size = 16 }) {
  return <span role="img" aria-label={JALONS[k].l} title={JALONS[k].l} style={{ display: "inline-grid", placeItems: "center", minWidth: size, height: size, borderRadius: 4, background: jalColor(k), color: inkOn(jalColor(k)), boxShadow: "0 0 0 1.5px " + T.card, fontFamily: T.fontDisplay, fontSize: Math.max(12, Math.round(size * 0.7)), fontWeight: 600, lineHeight: 1, padding: "0 2px", flexShrink: 0, boxSizing: "border-box" }}>{JALONS[k].g}</span>;
}
// Légende : les trois phases, les jalons, les jours fermés
export function PhaseLegend({ closed = true, pins }) { // v730 : pins = jalons en épingle (Gantt des tâches)
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", alignItems: "center", fontSize: FZF.xs, color: T.ink700 }}>
    {Object.keys(PHASE_LABEL).map(ph => <span key={ph} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 14, height: 12, borderRadius: 3, background: phaseStyle(ph).solid }} />{PHASE_LABEL[ph]}</span>)}
    {Object.keys(JALONS).map(k => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>{pins ? <span aria-hidden="true" style={{ width: 0, height: 14, borderLeft: (k === "dep" ? 2 : 1.5) + "px solid " + (k === "dep" ? T.ink900 : jalColor(k)) }} /> : <Jalon k={k} />}{JALONS[k].l}</span>)}
    {closed && <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 18, height: 12, borderRadius: 3, backgroundImage: "repeating-linear-gradient(135deg," + T.ink300 + " 0 2px,transparent 2px 5px)", boxShadow: "0 0 0 1px " + T.line }} />Fermé ou sans production</span>}
  </div>;
}
// Tâche en cours, terminée ou à venir : terminée = plein ; sinon fond doux et liseré à gauche
export const opLook = (o, today) => { const p = phaseStyle(o.ph), done = o.b < today; return done ? { background: p.solid, color: inkOn(p.solid) } : { background: p.bg, color: p.ink, boxShadow: "inset 4px 0 0 " + p.solid }; };
export const stepOf = (ops, jal, today) => { const cur = opToday(ops, today), dep = (jal.find(j => j.k === "dep") || {}).d; return cur ? cur.label : dep && dep < today ? "Parti" : ops.length && ops[0].a > today ? "À venir" : "—"; };

const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const SCALES = [["J", "Jours"], ["S", "Semaines"], ["M", "Mois"]];
// v661 : une seule bande qui défile (glisser ou ‹ ›) — Jours = 4 semaines avant → 26 après ; Semaines = 13 avant → 52 après ; Mois = 3 avant → 18 après
function periods(scale, start) {
  if (scale === "J") { const out = []; for (let w = 0; w < 30; w++) for (let k = 0; k < 5; k++) { const d = new Date(start); d.setDate(d.getDate() + w * 7 + k); const s = toLocalISO(d); out.push({ a: s, b: s }); } return out; }
  if (scale === "S") return Array.from({ length: 66 }, (_, w) => { const d = new Date(start); d.setDate(d.getDate() + w * 7); const a = toLocalISO(d), b = addIso(a, 4); return { a, b, end: addIso(a, 6), h1: "S" + isoWeek(d), h2: fd(a) + " → " + fd(b) }; });
  return Array.from({ length: 22 }, (_, m) => { const d = new Date(start.getFullYear(), start.getMonth() + m, 1), e = new Date(d.getFullYear(), d.getMonth() + 1, 0); return { a: toLocalISO(d), b: toLocalISO(e), end: toLocalISO(e), h1: d.toLocaleDateString("fr-FR", { month: "long" }), h2: String(d.getFullYear()) }; });
}
const startOf = scale => { const t = new Date(); if (scale === "M") return new Date(t.getFullYear(), t.getMonth() - 3, 1); const m = mondayOf(t); m.setDate(m.getDate() - (scale === "S" ? 91 : 28)); return m; };

export function CalendarMachines({ data, onSelectPj, closurePeriods, productionExclusions, canEditDays, onDay, filters }) {
  const [scale, setScaleRaw] = useState(() => { try { const s = localStorage.getItem("enogia_cal_scale"); return ["J", "S", "M"].includes(s) ? s : "J"; } catch (e) { return "J"; } });
  const start = useMemo(() => startOf(scale), [scale]);
  const setScale = s => { setScaleRaw(s); try { localStorage.setItem("enogia_cal_scale", s); } catch (e) { /* stockage indisponible */ } };
  const [fitRef, fitH] = useFitHeight({ min: 320 }), scRef = useRef(null);
  const setScroll = useCallback(el => { scRef.current = el; fitRef(el); }, [fitRef]);
  useEffect(() => attachDragPan(scRef.current), []);
  const phone = useIsPhone();
  const today = toLocalISO(new Date()), per = useMemo(() => periods(scale, start), [scale, start]), n = per.length;
  const first = per[0].a, last = per[n - 1].end || per[n - 1].b;
  const rows = useMemo(() => {
    const seen = new Set(), out = [];
    (data || []).forEach(r => { if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj);
      const ops = machineOps(r), jal = machineMilestones(r);
      if (ops.some(o => o.b >= first && o.a <= last) || jal.some(j => j.d >= first && j.d <= addIso(last, 2)))
        out.push({ r, ops, jal, key: (jal.find(j => j.k === "arr") || {}).d || (ops[0] || {}).a || "9999" }); });
    return out.sort((a, b) => a.key.localeCompare(b.key) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true }));
  }, [data, first, last]);
  const LEFT = phone ? 150 : 250;
  const head = { position: "sticky", zIndex: 6, background: T.card, boxSizing: "border-box" };
  const stick = { position: "sticky", left: 0, zIndex: 5, background: T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box" };
  const hatch = "repeating-linear-gradient(135deg," + T.ink300 + "55 0 3px,transparent 3px 8px)";
  const CWD = phone ? 48 : 60, CWS = scale === "S" ? (phone ? 140 : 168) : (phone ? 180 : 232), CW0 = scale === "J" ? CWD : CWS;
  // aujourd’hui à gauche de la bande, à l’ouverture et à chaque changement d’échelle
  const xToday = () => { const k = per.findIndex(p => (p.end || p.b) >= today); return k < 0 ? 0 : k * CW0; };
  const goToday = () => { const el = scRef.current; if (el) el.scrollLeft = Math.max(0, xToday() - CW0 * (scale === "J" ? 5 : 1)); };
  useLayoutEffect(goToday, [scale]); // eslint-disable-line react-hooks/exhaustive-deps
  const page = k => { const el = scRef.current; if (el) el.scrollBy({ left: k * Math.max(CW0, (el.clientWidth - LEFT) * 0.8), behavior: smooth() }); };
  const label = (r, jal, ops, H) => { const meta = getPjMeta(r.pj, r), dep = (jal.find(j => j.k === "dep") || {}).d;
    return <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj}
      style={{ ...stick, height: H, border: "none", borderBottom: "1px solid " + T.ink100, borderRight: "1px solid " + T.line, padding: "6px 12px", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, minWidth: 0, width: "100%" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} etat={r.etat} /><span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span></span>
      <span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{stepOf(ops, jal, today)}{dep && <span style={{ color: T.ink500 }}> · départ <b style={{ fontWeight: 600, color: T.ink900 }}>{fd(dep)}</b></span>}</span>
    </button>; };

  // ── Jours : blocs continus sur des colonnes de jours ouvrés
  const days = () => {
    const cols = per.map(p => p.a), CW = CWD, tCol = cols.indexOf(today);
    const closedCols = cols.map((c, i) => isClosedDay(closurePeriods, c) ? i : -1).filter(i => i >= 0);
    const spanOf = (a, b) => { const i = cols.findIndex(c => c >= a); let j = -1; for (let k = n - 1; k >= 0; k--) if (cols[k] <= b) { j = k; break; } return i < 0 || j < i ? null : { i, j, cutL: a < cols[0], cutR: b > cols[n - 1] }; };
    const colAt = d => { if (d < cols[0] || d > addIso(cols[n - 1], 2)) return -1; let j = -1; for (let k = 0; k < n; k++) if (cols[k] <= d) j = k; return j; };
    const wk = []; cols.forEach((c, i) => { const w = isoWeek(dOf(c)); if (!wk.length || wk[wk.length - 1].w !== w) wk.push({ w, i, n: 1 }); else wk[wk.length - 1].n++; });
    const dayMenu = (e, iso, pj) => { if (!canEditDays || !onDay) return false; onDay({ iso, pj, x: e.clientX, y: e.clientY }); return true; };
    return <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + "," + CW + "px)", width: "max-content", minWidth: "100%" }}>
      <div style={{ ...head, ...stick, zIndex: 8, top: 0, gridRow: "1 / span 2", gridColumn: 1, padding: "8px 12px", fontSize: FZF.xs, color: T.ink500, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>PJ · étape du jour · départ</div>
      {wk.map(x => <div key={"w" + x.i} style={{ ...head, top: 0, height: 26, gridRow: 1, gridColumn: (2 + x.i) + " / span " + x.n, padding: "5px 8px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap", overflow: "hidden" }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, color: T.ink900, marginRight: 5 }}>S{x.w}</b>{fd(cols[x.i])}</div>)}
      {cols.map((c, i) => { const t = i === tCol, cl = closedCols.includes(i), d = dOf(c), edit = canEditDays && onDay;
        const style = { ...head, top: 26, height: 34, gridRow: 2, gridColumn: i + 2, textAlign: "center", fontSize: FZF.xs, color: t ? T.onFill : T.ink500, background: t ? T.redFill : cl ? T.surfaceAlt : T.card, borderTop: "none", borderRight: "none", borderLeft: "1px solid " + (i % 5 === 0 ? T.line : T.ink100), borderBottom: "1px solid " + T.line, padding: "3px 0 0", fontFamily: T.font };
        const inner = <>{DN[d.getDay()]}<span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: 500, color: t ? T.onFill : T.ink900 }}>{d.getDate()}</span></>;
        return edit ? <button key={c} type="button" onClick={e => dayMenu(e, c)} aria-label={"Production du " + d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} title="Options de production de ce jour" style={{ ...style, cursor: "pointer" }}>{inner}</button>
          : <div key={c} style={style}>{inner}</div>; })}
      {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
      {rows.map(({ r, ops, jal }, ri) => {
        const row = 3 + ri, vis = ops.filter(o => o.b >= cols[0] && o.a <= cols[n - 1]), par = vis.some(o => o.lane > 0), H = par ? 84 : 58, off = (productionExclusions && productionExclusions[r.pj]) || [];
        const hatched = closedCols.concat(cols.map((c, i) => off.includes(c) && !closedCols.includes(i) ? i : -1).filter(i => i >= 0));
        return <React.Fragment key={r.pj}>
          <div style={{ gridRow: row, gridColumn: 1, position: "sticky", left: 0, zIndex: 5 }}>{label(r, jal, ops, H)}</div>
          <div onClick={e => { const rc = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientX - rc.left) / CW); if (i < 0 || i >= n) return; if (!dayMenu(e, cols[i], r.pj) && onSelectPj) onSelectPj(r.pj); }}
            style={{ gridRow: row, gridColumn: "2 / span " + n, position: "relative", height: H, borderBottom: "1px solid " + T.ink100, cursor: "pointer", backgroundImage: "repeating-linear-gradient(90deg," + T.ink100 + " 0 1px,transparent 1px " + CW + "px),repeating-linear-gradient(90deg," + T.line + " 0 1px,transparent 1px " + CW * 5 + "px)" }}>
            {hatched.map(i => <div key={"c" + i} aria-hidden="true" title={closedCols.includes(i) ? "Atelier fermé" : "Pas de production ce jour pour " + r.pj} style={{ position: "absolute", top: 0, bottom: 0, left: i * CW, width: CW, zIndex: 3, pointerEvents: "none", backgroundImage: hatch }} />)}
            {vis.map((o, k) => { const sp = spanOf(o.a, o.b); if (!sp) return null; const sub = o.lane > 0;
              return <button key={k} type="button" onClick={e => { e.stopPropagation(); onSelectPj && onSelectPj(r.pj); }} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b)} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b)}
                style={{ position: "absolute", left: sp.i * CW + 1, width: (sp.j - sp.i + 1) * CW - 2, top: sub ? 56 : 22, height: sub ? 24 : 30, zIndex: 2, border: "none", margin: 0, cursor: "pointer", borderRadius: 6,
                  ...opLook(o, today), padding: "0 7px", display: "flex", alignItems: "center", overflow: "clip", whiteSpace: "nowrap", fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, boxSizing: "border-box", textAlign: "left" }}>
                <span style={{ position: "sticky", left: LEFT + 6, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>{sp.cutL ? "← " : ""}{o.label}</span></button>; })}
            {jal.map(j => { const i = colAt(j.d); if (i < 0) return null; return <span key={j.k} style={{ position: "absolute", left: (i + .5) * CW - 8, top: 2, zIndex: 4 }}><Jalon k={j.k} /></span>; })}
            {tCol >= 0 && <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: (tCol + .4) * CW, width: 2, background: T.red500, zIndex: 4, pointerEvents: "none" }} />}
          </div>
        </React.Fragment>;
      })}
    </div>;
  };

  // ── Semaines / Mois : une case par période, les tâches écrites en toutes lettres avec leurs jours
  const cells = () => {
    const CW = CWS, wd = s => DN[dOf(s).getDay()];
    const when = (f, l) => scale === "S" ? (f === l ? wd(f) : wd(f) + " → " + wd(l)) : (f === l ? fd(f) : fd(f) + " → " + fd(l));
    const isNow = p => p.a <= today && today <= p.end;
    return <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + "," + CW + "px)", width: "max-content", minWidth: "100%" }}>
      <div style={{ ...head, ...stick, zIndex: 8, top: 0, gridColumn: 1, padding: "8px 12px", fontSize: FZF.xs, color: T.ink500, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>PJ · étape du jour · départ</div>
      {per.map(p => <div key={p.a} style={{ ...head, top: 0, padding: "6px 10px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", overflow: "hidden", boxShadow: isNow(p) ? "inset 0 -3px 0 " + T.red500 : "none" }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZF.sm, color: T.ink900, marginRight: 6, textTransform: "capitalize" }}>{p.h1}</b>{p.h2}</div>)}
      {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
      {rows.map(({ r, ops, jal }) => <React.Fragment key={r.pj}>
        <div style={{ position: "sticky", left: 0, zIndex: 5, display: "flex" }}>{label(r, jal, ops, "auto")}</div>
        {per.map(p => { const J = jal.filter(j => j.d >= p.a && j.d <= p.end), T0 = ops.filter(o => o.b >= p.a && o.a <= p.b);
          return <button key={p.a} type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} aria-label={r.pj + ", " + p.h1 + " : " + (T0.map(o => o.label).join(", ") || "rien")}
            style={{ border: "none", borderLeft: "1px solid " + T.ink100, borderBottom: "1px solid " + T.ink100, background: isNow(p) ? T.surface : "transparent", padding: 6, display: "flex", flexDirection: "column", gap: 4, minHeight: 58, cursor: "pointer", textAlign: "left", fontFamily: T.font, alignItems: "stretch" }}>
            {J.length > 0 && <span style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", fontSize: FZF.xs, fontWeight: 500, color: T.ink900 }}>{J.map(j => <span key={j.k} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><Jalon k={j.k} />{JALONS[j.k].l} {scale === "S" ? wd(j.d) : fd(j.d)}</span>)}</span>}
            {T0.map((o, k) => { const ps = phaseStyle(o.ph), done = o.b < today, f = o.a > p.a ? o.a : p.a, l = o.b < p.b ? o.b : p.b;
              return <span key={k} title={o.label + " : " + fd(o.a) + " → " + fd(o.b)} style={{ display: "block", borderRadius: 6, padding: "3px 7px", borderLeft: "4px solid " + ps.solid, background: done ? T.surfaceAlt : ps.bg, color: done ? T.ink700 : ps.ink, lineHeight: 1.25 }}>
                <span style={{ display: "block", fontSize: FZF.xs, fontWeight: 600 }}>{done ? "✓ " : ""}{o.label}</span>
                <span style={{ display: "block", fontSize: FZF.xs, fontWeight: 500 }}>{when(f, l)}</span></span>; })}
          </button>; })}
      </React.Fragment>)}
    </div>;
  };

  return <div>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <Segmented label="Échelle du calendrier" size="md" value={scale} onChange={setScale} options={SCALES} />
      <button type="button" onClick={() => page(-1)} aria-label="Période précédente" title="Période précédente" style={btn("sec", "sm")}>‹</button>
      <button type="button" onClick={() => page(1)} aria-label="Période suivante" title="Période suivante" style={btn("sec", "sm")}>›</button>
      <button type="button" onClick={goToday} style={btn("sec", "sm")}>Aujourd'hui</button>
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Faites glisser pour avancer ou reculer dans le temps</span>
      <span style={{ flex: 1 }} />
      {filters}
    </div>
    <div style={{ padding: "8px 18px", borderBottom: "1px solid " + T.line }}><PhaseLegend closed={scale === "J"} /></div>
    <div ref={setScroll} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate", minWidth: 0 }}>
      {scale === "J" ? days() : cells()}
    </div>
    <div style={{ padding: "8px 18px", fontSize: FZF.xs, color: T.ink500, borderTop: "1px solid " + T.line }}>
      Les tâches viennent du planificateur{scale === "J" && canEditDays && onDay ? " · clic sur un jour ou une case : jour sans production ou atelier fermé" : ""} · clic sur une tâche : fiche du PJ
    </div>
  </div>;
}
