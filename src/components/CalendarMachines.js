// v655 (maquettes v657-calendrier-machines, choix de Gabriel : « A et B, mais pas ce qui a bougé depuis l'initial pour ne pas
// surcharger le planning ; les tâches de production viennent du planificateur — Production, en dessous en italique le sous-état
// comme montage méca ou élec ») : deux vues du Calendrier, par machine et par date.
//  · Grille (A) : une ligne par machine, une colonne par jour ouvré, les tâches en barres et les jalons posés sur leur jour.
//  · Frise (B) : plus aérée, jalons en drapeaux nommés au-dessus des tâches, et le prochain jalon à droite avec le compte à rebours.
// Une tâche se remplit avec le temps : partie pleine = jours passés, partie claire = à faire. Pas de planning initial ici.
import React, { useMemo, useState } from "react";
import { T, FZF, stageSoft, inkOn, btn } from "../theme";
import { getPjMeta, presenceDates, PRESENCE_META, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { isoWeek } from "../loadWeeks";
import { Segmented } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";

const iso = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : toLocalISO(d); };
const addIso = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return toLocalISO(d); };
const dOf = s => new Date(s + "T12:00:00");
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
const MAIN = { production: "Production", tests: "Tests", finProd: "Packaging" };
const GENERIC = { production: ["Production"], tests: ["Tests"], finProd: ["Packing", "Packaging", "Fin prod"] };
// sous-état de la production d'après l'état de la machine, quand la tâche du planificateur n'a pas de nom à elle
const SUB_OF_ETAT = { MONTAGE: "Montage méca", ELEC: "Montage élec", "En fabrication": "Fabrication fournisseurs" };

// Tâches d'une machine : celles publiées par le planificateur (row.steps, V647), sinon les dates du planning.
export function machineTasks(r) {
  const st = Array.isArray(r.steps) ? r.steps.filter(x => x && !x.ms && x.from && x.to && x.ph !== "arrivee" && x.ph !== "depart") : [];
  if (st.length) return st.map(x => { const ph = MAIN[x.ph] ? x.ph : "production"; const own = x.l && !GENERIC[ph].includes(x.l) ? x.l : null;
    return { ph, l: MAIN[ph], sub: own || (ph === "production" ? SUB_OF_ETAT[r.etat] || null : null), from: iso(x.from), to: iso(x.to) }; })
    .filter(x => x.from && x.to && x.to >= x.from).sort((a, b) => a.from.localeCompare(b.from));
  const arr = iso(r.arrivee), p0 = iso(r.debutProd) || arr, tst = iso(r.tests), tE = iso(r.testsFin) || tst, fin = iso(r.finProd), dep = iso(r.depart), out = [];
  const add = (ph, a, b) => { if (a && b && b >= a) out.push({ ph, l: MAIN[ph], sub: ph === "production" ? SUB_OF_ETAT[r.etat] || null : null, from: a, to: b }); };
  add("production", p0, tst ? addIso(tst, -1) : fin || (dep ? addIso(dep, -1) : null));
  add("tests", tst, tE);
  if (tE) add("finProd", addIso(tE, 1), fin && fin > tE ? fin : dep ? addIso(dep, -1) : null);
  return out;
}
// Jalons clés : arrivée, début de production, FAT client, visite NOBO, fin des tests, départ (dates actuelles seulement).
export const JALONS = { arr: { l: "Arrivée", s: "Arrivée", g: "▲" }, deb: { l: "Début production", s: "Début prod", g: "▶" }, fat: { l: "FAT client", s: "FAT", g: "C" }, nobo: { l: "Visite NOBO", s: "NOBO", g: "N" }, fint: { l: "Fin des tests", s: "Fin tests", g: "✓" }, dep: { l: "Départ", s: "Départ", g: "◆" } };
export function machineMilestones(r, tasks) {
  const pd = presenceDates(r.clientPresence), prod = tasks.find(t => t.ph === "production"), tl = tasks.filter(t => t.ph === "tests").pop();
  return [["arr", iso(r.arrivee)], ["deb", prod && prod.from], ["fat", iso(pd.client)], ["nobo", iso(pd.nobo)], ["fint", tl && tl.to], ["dep", iso(r.depart)]]
    .filter(x => x[1]).map(([k, d]) => ({ k, d }));
}
const jalColor = k => { const S = stageSoft(); return k === "arr" ? S.arrivee.solid : k === "deb" ? S.production.solid : k === "fat" ? PRESENCE_META.client.color : k === "nobo" ? PRESENCE_META.nobo.color : k === "fint" ? S.tests.solid : S.depart.solid; };
const phaseHue = ph => { const S = stageSoft(); return ph === "tests" ? S.tests : ph === "finProd" ? S.finProd : S.production; };
export function Jalon({ k, size = 18 }) {
  const c = jalColor(k);
  return <span role="img" aria-label={JALONS[k].l} title={JALONS[k].l} style={{ display: "inline-grid", placeItems: "center", minWidth: size, height: size, borderRadius: 999, background: c, color: inkOn(c), fontFamily: T.fontDisplay, fontSize: size < 18 ? 10 : 11, fontWeight: 600, lineHeight: 1, flexShrink: 0, boxShadow: "0 0 0 2px " + T.card }}>{JALONS[k].g}</span>;
}
// Colonnes : jours ouvrés (lundi → vendredi) de n semaines à partir d'un lundi.
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function workCols(start, weeks) { const out = []; for (let w = 0; w < weeks; w++) for (let k = 0; k < 5; k++) { const d = new Date(start); d.setDate(d.getDate() + w * 7 + k); out.push(toLocalISO(d)); } return out; }
function spanOf(cols, a, b) { const i = cols.findIndex(c => c >= a); let j = -1; for (let k = cols.length - 1; k >= 0; k--) if (cols[k] <= b) { j = k; break; } return i < 0 || j < i ? null : { i, j, cutL: a < cols[0], cutR: b > cols[cols.length - 1] }; }
// un jalon du week-end se range le vendredi d'avant
function colAt(cols, d) { if (d < cols[0] || d > addIso(cols[cols.length - 1], 2)) return -1; let j = -1; for (let k = 0; k < cols.length; k++) if (cols[k] <= d) j = k; return j; }

function TaskBar({ t, sp, n, top, h, todayIso, cols, pj, onSelectPj, hatch }) {
  const hue = phaseHue(t.ph), tIdx = cols.findIndex(c => c >= todayIso);
  const frac = t.to < todayIso ? 1 : t.from >= todayIso ? 0 : Math.max(0, Math.min(1, ((tIdx < 0 ? cols.length : tIdx) - sp.i) / (sp.j - sp.i + 1)));
  const pct = Math.round(frac * 100), ink = frac >= .5 ? inkOn(hue.solid) : hue.ink, w = (sp.j - sp.i + 1) / n * 100;
  const tip = t.l + (t.sub ? " · " + t.sub : "") + " : " + fd(t.from) + " → " + fd(t.to) + (frac > 0 && frac < 1 ? " (" + pct + " % du temps écoulé)" : frac === 1 ? " (fait)" : "");
  return <button type="button" onClick={() => onSelectPj && onSelectPj(pj)} title={tip} aria-label={pj + " · " + tip}
    style={{ position: "absolute", left: "calc(" + (sp.i / n * 100) + "% + 2px)", width: "calc(" + w + "% - 4px)", top, height: h, border: "none", padding: "0 8px", margin: 0, cursor: "pointer", zIndex: 2,
      borderRadius: (sp.cutL ? "0 " : "6px ") + (sp.cutR ? "0 0 " : "6px 6px ") + (sp.cutL ? "0" : "6px"),
      background: "linear-gradient(90deg," + hue.solid + " 0 " + pct + "%," + hue.bg + " " + pct + "% 100%)", color: ink,
      display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", overflow: "hidden", textAlign: "left", fontFamily: T.font, boxSizing: "border-box" }}>
    {hatch.map(k => <span key={k} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: ((k - sp.i) / (sp.j - sp.i + 1) * 100) + "%", width: (100 / (sp.j - sp.i + 1)) + "%", backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.55) 0 3px,transparent 3px 7px)" }} />)}
    <span style={{ position: "relative", fontSize: FZF.xs, fontWeight: 600, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{sp.cutL ? "← " : ""}{t.l}</span>
    {t.sub && h >= 28 && <span style={{ position: "relative", fontSize: 11, fontStyle: "italic", fontWeight: 400, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{t.sub}</span>}
  </button>;
}

export function CalendarMachines({ kind = "grid", data, onSelectPj, closurePeriods, productionExclusions }) {
  const frise = kind === "frise";
  const [weeks, setWeeksRaw] = useState(() => { try { const n = parseInt(localStorage.getItem("enogia_cal_weeks"), 10); return [3, 5, 8].includes(n) ? n : 5; } catch (e) { return 5; } });
  const setWeeks = n => { setWeeksRaw(n); try { localStorage.setItem("enogia_cal_weeks", String(n)); } catch (e) { /* stockage indisponible */ } };
  const home = () => { const m = mondayOf(new Date()); m.setDate(m.getDate() - 7); return m; };
  const [start, setStart] = useState(home);
  const shift = k => setStart(s => { const x = new Date(s); x.setDate(x.getDate() + 7 * k); return x; });
  const [fitRef, fitH] = useFitHeight({ min: 320 });
  const todayIso = toLocalISO(new Date()), cols = useMemo(() => workCols(start, weeks), [start, weeks]), n = cols.length, last = cols[n - 1];
  const machines = useMemo(() => {
    const seen = new Set(), out = [];
    (data || []).forEach(r => { if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj);
      const tasks = machineTasks(r), jal = machineMilestones(r, tasks);
      const inRange = tasks.some(t => t.to >= cols[0] && t.from <= last) || jal.some(j => j.d >= cols[0] && j.d <= addIso(last, 2));
      if (inRange) out.push({ r, tasks, jal, dep: iso(r.depart) || "9999" }); });
    return out.sort((a, b) => a.dep.localeCompare(b.dep) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true }));
  }, [data, cols, last]);
  const closedCols = useMemo(() => cols.map((c, i) => isClosedDay(closurePeriods, c) ? i : -1).filter(i => i >= 0), [cols, closurePeriods]);
  const tCol = cols.indexOf(todayIso);
  const phone = useIsPhone(), LEFT = phone ? 150 : 250, RIGHT = frise ? 210 : 0, ROW = frise ? 112 : 64, CMIN = frise ? 34 : 42;
  const gridCols = LEFT + "px repeat(" + n + ",minmax(" + CMIN + "px,1fr))" + (RIGHT ? " " + RIGHT + "px" : "");
  const sticky = { position: "sticky", left: 0, zIndex: 4, background: T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box" };
  const head = { position: "sticky", zIndex: 5, background: T.card, boxSizing: "border-box" };
  const trackBg = "repeating-linear-gradient(90deg," + T.ink100 + " 0 1px,transparent 1px calc(100% / " + n + ")),repeating-linear-gradient(90deg," + T.line + " 0 1px,transparent 1px calc(100% / " + weeks + "))";
  const legendPh = ["production", "tests", "finProd"].map(ph => <span key={ph} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.xs, color: T.ink700 }}><span style={{ width: 22, height: 10, borderRadius: 3, background: "linear-gradient(90deg," + phaseHue(ph).solid + " 0 50%," + phaseHue(ph).bg + " 50%)" }} />{MAIN[ph]}</span>);
  const legendJ = Object.keys(JALONS).map(k => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FZF.xs, color: T.ink700 }}><Jalon k={k} size={16} />{JALONS[k].l}</span>);
  const title = "S" + isoWeek(dOf(cols[0])) + " → S" + isoWeek(dOf(last)) + " · " + fd(cols[0], { day: "numeric", month: "short" }) + " au " + fd(last, { day: "numeric", month: "short", year: "numeric" });

  return <div>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <button type="button" onClick={() => shift(-1)} aria-label="Semaine précédente" title="Semaine précédente" style={btn("sec", "sm")}>‹</button>
      <button type="button" onClick={() => shift(1)} aria-label="Semaine suivante" title="Semaine suivante" style={btn("sec", "sm")}>›</button>
      <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{title}</span>
      <button type="button" onClick={() => setStart(home())} style={btn("sec", "sm")}>Aujourd'hui</button>
      <Segmented label="Nombre de semaines" value={weeks} onChange={setWeeks} options={[[3, "3 sem."], [5, "5 sem."], [8, "8 sem."]]} />
      <span style={{ flex: 1 }} />
      <span style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>{legendPh}</span>
    </div>
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", padding: "8px 18px", borderBottom: "1px solid " + T.line }}>
      <span style={{ fontSize: FZF.xs, fontWeight: 500, color: T.ink500 }}>Jalons</span>{legendJ}
      <span style={{ fontSize: FZF.xs, color: T.ink500, marginLeft: "auto" }}>Partie pleine = jours passés · partie claire = à faire</span>
    </div>
    <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate" }}>
      <div style={{ display: "grid", gridTemplateColumns: gridCols, minWidth: LEFT + n * CMIN + RIGHT }}>
        {/* en-tête : semaines puis jours */}
        <div style={{ ...head, ...sticky, zIndex: 7, top: 0, height: 30, gridRow: 1 }} />
        {Array.from({ length: weeks }, (_, w) => <div key={"w" + w} style={{ ...head, top: 0, height: 30, gridRow: 1, gridColumn: (2 + w * 5) + " / span 5", padding: "6px 8px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap", overflow: "hidden" }}>
          <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, color: T.ink900, marginRight: 6 }}>S{isoWeek(dOf(cols[w * 5]))}</b>{fd(cols[w * 5])} → {fd(cols[w * 5 + 4])}</div>)}
        {RIGHT > 0 && <div style={{ ...head, top: 0, height: 30, gridRow: 1, borderLeft: "1px solid " + T.line }} />}
        <div style={{ ...head, ...sticky, zIndex: 7, top: 30, gridRow: 2, padding: "6px 14px", fontSize: FZF.xs, color: T.ink500, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>Machine · tâche en cours · départ</div>
        {cols.map((c, i) => { const t = i === tCol, cl = closedCols.includes(i);
          return <div key={c} style={{ ...head, top: 30, gridRow: 2, textAlign: "center", padding: "3px 0 5px", fontSize: 11, color: t ? T.onFill : T.ink500, background: t ? T.red500 : cl ? T.surfaceAlt : T.card, borderLeft: "1px solid " + (i % 5 === 0 ? T.line : T.ink100), borderBottom: "1px solid " + T.line }}>
            {"LMMJV"[i % 5]}<span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, color: t ? T.onFill : T.ink900 }}>{dOf(c).getDate()}</span></div>; })}
        {RIGHT > 0 && <div style={{ ...head, top: 30, gridRow: 2, padding: "6px 12px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>Prochain jalon</div>}
        {!machines.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucune machine sur cette période</div>}
        {machines.map(({ r, tasks, jal }, ri) => {
          const meta = getPjMeta(r.pj, r), row = 3 + ri, cur = tasks.find(t => t.from <= todayIso && todayIso <= t.to) || tasks.find(t => t.from > todayIso);
          const dep = iso(r.depart), off = (productionExclusions && productionExclusions[r.pj]) || [];
          const seenCol = {}, nxt = jal.filter(j => j.d >= todayIso).sort((a, b) => a.d.localeCompare(b.d))[0];
          const daysTo = d => cols.filter(c => c > todayIso && c <= d).length;
          return <React.Fragment key={r.pj}>
            <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj}
              style={{ ...sticky, gridRow: row, gridColumn: 1, height: ROW, border: "none", borderBottom: "1px solid " + T.ink100, borderRight: "1px solid " + T.line, padding: "6px 14px", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, minWidth: 0 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} etat={r.etat} /><span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span></span>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", minWidth: 0 }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{cur ? <>{cur.l}{cur.sub && <i style={{ color: T.ink500 }}> · {cur.sub}</i>}</> : <span style={{ color: T.ink500 }}>—</span>}</span>
                {dep && <span style={{ color: T.ink500 }}>Départ <b style={{ fontWeight: 600, color: T.ink900 }}>{fd(dep)}</b></span>}</span>
            </button>
            <div style={{ gridRow: row, gridColumn: "2 / span " + n, position: "relative", height: ROW, borderBottom: "1px solid " + T.ink100, backgroundImage: trackBg }}>
              {tCol >= 0 && <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: (tCol / n * 100) + "%", width: (100 / n) + "%", background: T.red500 + "10", boxShadow: "inset 1px 0 0 " + T.red500 + ", inset -1px 0 0 " + T.red500 }} />}
              {closedCols.map(i => <div key={"c" + i} aria-hidden="true" title="Atelier fermé" style={{ position: "absolute", top: 0, bottom: 0, left: (i / n * 100) + "%", width: (100 / n) + "%", backgroundImage: "repeating-linear-gradient(135deg," + T.ink100 + " 0 4px,transparent 4px 9px)" }} />)}
              {tasks.map((t, k) => { const sp = spanOf(cols, t.from, t.to); if (!sp) return null;
                const hatch = []; for (let i = sp.i; i <= sp.j; i++) if (closedCols.includes(i) || (t.ph === "production" && off.includes(cols[i]))) hatch.push(i);
                return <TaskBar key={k} t={t} sp={sp} n={n} top={frise ? 58 : 26} h={frise ? 34 : 32} todayIso={todayIso} cols={cols} pj={r.pj} onSelectPj={onSelectPj} hatch={hatch} />; })}
              {jal.map(j => { const i = colAt(cols, j.d); if (i < 0) return null; const nth = seenCol[i] = (seenCol[i] || 0) + 1; const x = "calc(" + ((i + .5) / n * 100) + "% + " + ((nth - 1) * (frise ? 24 : 15) - (frise ? 0 : 3)) + "px)";
                return frise
                  ? <div key={j.k} style={{ position: "absolute", left: x, top: 6, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", zIndex: 3, pointerEvents: "none" }}>
                    <Jalon k={j.k} /><span style={{ fontSize: 11, fontWeight: 500, color: T.ink700, background: T.card, borderRadius: 4, padding: "0 3px", whiteSpace: "nowrap", marginTop: 1 }}>{JALONS[j.k].s}</span>
                    <span style={{ width: 1, height: 14, background: jalColor(j.k) }} /></div>
                  : <div key={j.k} style={{ position: "absolute", left: x, top: 4, transform: "translateX(-50%)", zIndex: 3, pointerEvents: "none" }} title={JALONS[j.k].l + " · " + fd(j.d, { weekday: "short", day: "numeric", month: "short" })}><Jalon k={j.k} size={17} /></div>; })}
            </div>
            {RIGHT > 0 && <div style={{ gridRow: row, height: ROW, borderBottom: "1px solid " + T.ink100, borderLeft: "1px solid " + T.line, padding: "8px 12px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 4, fontSize: FZF.xs, boxSizing: "border-box" }}>
              {nxt ? <span style={{ display: "flex", gap: 8, alignItems: "center" }}><Jalon k={nxt.k} />
                <span><b style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, color: T.ink900, display: "block" }}>{JALONS[nxt.k].l}</b>
                  <span style={{ color: T.ink500 }}>{fd(nxt.d, { weekday: "short", day: "numeric", month: "short" })} · {nxt.d === todayIso ? "aujourd'hui" : "dans " + daysTo(nxt.d) + " j ouvrés"}</span></span></span>
                : <span style={{ color: T.ink500 }}>Plus de jalon à venir</span>}
            </div>}
          </React.Fragment>;
        })}
      </div>
    </div>
  </div>;
}
