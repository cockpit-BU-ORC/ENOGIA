// v660 (maquette v662-calendrier-gantt-simple validée : « ok pour le Gantt ») : le Gantt en jours, semaines ou mois — une ligne par PJ
// (barre de synthèse de ses tâches à la suite, jalons au-dessus), puis, dessous, une ligne par tâche du planificateur avec son nom écrit
// à gauche et sur la barre (ou juste après quand la barre est trop courte). ▾ replie un PJ ; les PJ partis sont repliés d’office.
// Trois couleurs, celles des étapes (Production, Tests, Packing). Pas de planning initial. Le Gantt détaillé (déclaration des retards) reste
// accessible par son lien. Remplace le Gantt de production (V657) et le Gantt de l’année.
// v761 (maquette v761-gantt-taches validée) : synthèse du PJ à la forme des tâches (fait gris, en cours plein, à venir pâle), ✓ sur ce qui est
// fini, dates en mots (« ✓ fini le … », « jusqu’au … »), départ en losange daté, épingles sans chevauchement, carte à filet ; téléphone en liste.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { T, FZF } from "../theme";
import { getPjMeta, PjPlate, ETAT_META, ALL_ETATS } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isoWeek } from "../loadWeeks";
import { Segmented, DropFilter, Chip, linkBtn } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones, JALONS } from "../prodOps";
import { attachDragPan } from "../dragPan";
import { PhaseLegend, phaseStyle, opLook, opState, stepOf, jalColor } from "./CalendarMachines";

const ZOOMS = { J: { l: "Jours", px: 26 }, S: { l: "Semaines", px: 9 }, M: { l: "Mois", px: 3.4 } };
const dOf = s => new Date(s + "T12:00:00");
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
const DAY = 864e5, PJ_H = 68, BAR_Y = 32, TASK_H = 32;
// v721 (maquette validée) : en vue Jours, le week-end se réduit à une bande de 8 px (4 px par jour) ; les jours ouvrés s’élargissent
// pour garder la largeur d’une semaine et écrire « lun 30 ». « Week-ends » les remet en entier (enogia_gantt_we).
const WE_PX = 4, WD_PX = 44, WD = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];

// v761 : où en est une tâche, en mots
export const taskWhen = (o, today) => o.b < today ? "✓ fini le " + fd(o.b) : o.a <= today ? "jusqu’au " + fd(o.b) : fd(o.a) + " → " + fd(o.b);

export function GanttOps({ data, onSelectPj, closurePeriods, onMode, selEtats, setSelEtats, allPJs, selPJs, setSelPJs }) {
  const [zoom, setZoomRaw] = useState(() => { try { const z = localStorage.getItem("enogia_gantt_zoom"); return ZOOMS[z] ? z : "S"; } catch (e) { return "S"; } });
  const setZoom = z => { setZoomRaw(z); try { localStorage.setItem("enogia_gantt_zoom", z); } catch (e) { /* stockage indisponible */ } };
  const [showWE, setShowWERaw] = useState(() => { try { return localStorage.getItem("enogia_gantt_we") === "1"; } catch (e) { return false; } });
  const setShowWE = v => { setShowWERaw(v); try { localStorage.setItem("enogia_gantt_we", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const squeeze = zoom === "J" && !showWE;
  const phone = useIsPhone(), LW = phone ? 170 : 300, px = squeeze ? WD_PX : ZOOMS[zoom].px;
  const [fitRef, fitH] = useFitHeight({ min: 320 }), scRef = useRef(null);
  const setScroll = useCallback(el => { scRef.current = el; fitRef(el); }, [fitRef]);
  useEffect(() => attachDragPan(scRef.current), []); // v661 : glisser pour défiler
  const today = toLocalISO(new Date()), when = o => taskWhen(o, today);
  // PJ repliés : les PJ partis le sont d’office ; un clic inverse
  const [flip, setFlip] = useState(() => new Set());
  const rows = useMemo(() => {
    const seen = new Set(), out = [];
    (data || []).forEach(r => { if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj); const ops = machineOps(r), jal = machineMilestones(r);
      if (ops.length || jal.length) { const dep = (jal.find(j => j.k === "dep") || {}).d; out.push({ r, ops, jal, gone: !!(dep && dep < today), key: (jal.find(j => j.k === "arr") || {}).d || (ops[0] || {}).a || "9999" }); } });
    return out.sort((a, b) => a.key.localeCompare(b.key) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true }));
  }, [data, today]);
  // étendue : 3 mois avant aujourd’hui → 12 mois après, élargie aux dates des PJ (deux ans au plus de chaque côté)
  const [G0, G1] = useMemo(() => {
    const t = new Date(), lo = new Date(t.getFullYear(), t.getMonth() - 3, 1), hi = new Date(t.getFullYear(), t.getMonth() + 13, 1);
    const minA = new Date(t.getFullYear() - 2, 0, 1), maxB = new Date(t.getFullYear() + 3, 0, 1);
    rows.forEach(({ ops, jal }) => [...ops.map(o => o.a), ...jal.map(j => j.d)].forEach(s => { const d = dOf(s); if (d < lo && d > minA) lo.setTime(new Date(d.getFullYear(), d.getMonth(), 1).getTime()); }));
    rows.forEach(({ ops, jal }) => [...ops.map(o => o.b), ...jal.map(j => j.d)].forEach(s => { const d = dOf(s); if (d >= hi && d < maxB) hi.setTime(new Date(d.getFullYear(), d.getMonth() + 2, 1).getTime()); }));
    return [lo, hi];
  }, [rows]);
  // position de chaque jour : cumul des largeurs (week-end réduit en vue Jours)
  const offs = useMemo(() => { const n = Math.round((G1 - G0) / DAY) + 1, o = new Float64Array(n + 1); for (let i = 0; i < n; i++) { const wd = new Date(G0.getFullYear(), G0.getMonth(), G0.getDate() + i).getDay(); o[i + 1] = o[i] + (squeeze && wd % 6 === 0 ? WE_PX : px); } return o; }, [G0, G1, squeeze, px]);
  const X = d => { const i = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - G0) / DAY); return i <= 0 ? i * px : offs[Math.min(i, offs.length - 1)]; };
  const XI = s => X(dOf(s)), XE = s => X(new Date(dOf(s).getTime() + DAY)), TW = X(G1), tIso = toLocalISO(new Date()), xToday = XI(tIso) + (XE(tIso) - XI(tIso)) * 0.4;
  // échelle : mois en haut ; jours, semaines ou mois en bas
  const scale = useMemo(() => {
    const s1 = [], s2 = [], mon = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }, t = new Date();
    if (zoom !== "M") for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) s1.push([d, new Date(d.getFullYear(), d.getMonth() + 1, 1), d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })]);
    else for (let y = G0.getFullYear(); y <= G1.getFullYear(); y++) s1.push([new Date(y, 0, 1), new Date(y + 1, 0, 1), String(y)]);
    if (zoom === "J") for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) s2.push([d, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), String(d.getDate()), toLocalISO(d) === today, d.getDay() % 6 === 0, WD[d.getDay()] + " " + d.getDate()]);
    else if (zoom === "S") for (let d = mon(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) { const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7); s2.push([d, e, "S" + isoWeek(d), d <= t && t < e]); }
    else for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) s2.push([d, new Date(d.getFullYear(), d.getMonth() + 1, 1), d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""), d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth()]);
    return [s1, s2];
  }, [zoom, G0, G1, today]);
  const closedDays = useMemo(() => { if (zoom !== "J") return []; const out = []; (closurePeriods || []).forEach(p => { if (!p || !p.start) return; for (let d = dOf(String(p.start).slice(0, 10)); d <= dOf(String(p.end || p.start).slice(0, 10)); d = new Date(d.getTime() + DAY)) out.push(new Date(d)); }); return out; }, [zoom, closurePeriods]);
  const goToday = () => { const el = scRef.current; if (el) el.scrollLeft = Math.max(0, xToday - (el.clientWidth - LW) * 0.3); };
  useLayoutEffect(goToday, [zoom, G0, showWE]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement au changement d'échelle ou de période, pas à chaque défilement
  const cell = (a, b) => { const x0 = Math.max(0, X(a)), x1 = Math.min(TW, X(b)); return x1 > x0 ? { left: x0, width: x1 - x0 } : null; };
  // vue Jours : une bande par week-end (réduite : gris plein, distinct des jours fermés hachurés ; affichée : gris sur toute la hauteur) et les traits des jours
  const weekBg = useMemo(() => { if (zoom !== "J") return null; const out = []; for (let d = new Date(G0); d < G1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { const wd = d.getDay(); if (wd === 6) { const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 2), c = cell(d, e); if (c) out.push(<div key={+d} style={{ position: "absolute", top: 0, bottom: 0, ...c, background: T.surfaceAlt, boxShadow: squeeze ? "inset 1px 0 0 " + T.line + ",inset -1px 0 0 " + T.line : "none" }} />); } else if (wd !== 0) { const x = X(d); out.push(<div key={+d} style={{ position: "absolute", top: 0, bottom: 0, left: x, width: 1, background: T.ink100 }} />); } } return out; }, [zoom, G0, G1, squeeze, offs]); // eslint-disable-line react-hooks/exhaustive-deps -- X et cell lisent offs
  const head = { position: "sticky", top: 0, zIndex: 6, background: T.card };
  const hatch = "repeating-linear-gradient(135deg," + T.ink300 + "55 0 3px,transparent 3px 8px)";
  const gridBg = zoom === "J" ? "none" : "repeating-linear-gradient(90deg," + T.ink100 + " 0 1px,transparent 1px " + px * 7 + "px)";
  // v661 (demandé : « pouvoir réduire les projets ») : tout replier / tout déplier
  const isOpen = x => x.gone ? flip.has(x.r.pj) : !flip.has(x.r.pj), anyOpen = rows.some(isOpen);
  const foldAll = () => setFlip(new Set(rows.filter(x => anyOpen ? !x.gone : x.gone).map(x => x.r.pj)));
  // v730 (point B validé) puis v761 (maquette v761-gantt-taches) : arrivée, FAT, NOBO = une épingle à sa couleur et son nom écrit avec la date
  // au-dessus de la barre ; deux étiquettes trop proches passent sur une deuxième rangée, jamais l’une sur l’autre. Le départ est un losange daté
  // au bout de la barre (comme la vue CODIR), relié à la fin de la dernière tâche par des pointillés (attente).
  const JW = { arr: "Arrivée", fat: "FAT", nobo: "NOBO" };
  const jalPins = jal => { const ends = [-1e9, -1e9]; return [...jal].filter(j => JW[j.k] && XI(j.d) >= 0 && XE(j.d) <= TW).sort((a, b) => a.d.localeCompare(b.d)).map(j => { // hors de la fenêtre : pas d’épingle
    const x = (XI(j.d) + XE(j.d)) / 2, txt = JW[j.k] + " " + fd(j.d), w = txt.length * 6.6 + 10, row = x > ends[0] ? 0 : x > ends[1] ? 1 : 0; ends[row] = x + w;
    const y = 3 + row * 14;
    return <React.Fragment key={j.k}>
      <span aria-hidden="true" style={{ position: "absolute", left: x - 0.75, top: y + 4, height: BAR_Y + 10 - y - 4, borderLeft: "1.5px solid " + jalColor(j.k), zIndex: 3, pointerEvents: "none" }} />
      <span title={JALONS[j.k].l + " : " + fd(j.d, { weekday: "long", day: "numeric", month: "long" })} style={{ position: "absolute", left: x + 3, top: y, zIndex: 4, fontSize: FZF.xs, lineHeight: "14px", whiteSpace: "nowrap", fontWeight: 500, color: T.ink700, background: T.surface, padding: "0 3px", borderRadius: 3 }}>{txt}</span>
    </React.Fragment>; }); };
  const depMark = (dep, endX, gone) => { if (!dep) return null; const x = (XI(dep) + XE(dep)) / 2; if (x < 0 || x > TW) return null;
    const txt = (gone ? "✓ parti le " : "Départ ") + fd(dep), tw = txt.length * 7.2, leftSide = x + 10 + tw > TW; // près du bord droit : l’étiquette passe à gauche du losange
    return <>
      {endX != null && x - endX > 8 && <span aria-hidden="true" style={{ position: "absolute", left: endX, width: x - endX - 7, top: BAR_Y + 4, borderTop: "1.5px dotted " + T.ink300, zIndex: 1 }} />}
      <span aria-hidden="true" style={{ position: "absolute", left: x - 5, top: BAR_Y, width: 10, height: 10, transform: "rotate(45deg)", background: gone ? T.ink300 : T.ink900, boxShadow: "0 0 0 2px " + T.surface, zIndex: 3 }} />
      <span title={JALONS.dep.l + " : " + fd(dep, { weekday: "long", day: "numeric", month: "long" })} style={{ position: "absolute", top: BAR_Y - 4, ...(leftSide ? { right: TW - x + 10 } : { left: x + 10 }), fontSize: FZF.sm, fontWeight: gone ? 500 : 600, color: gone ? T.ink500 : T.ink900, whiteSpace: "nowrap", zIndex: 3, background: T.surface, padding: "0 3px", borderRadius: 3 }}>{txt}</span>
    </>; };
  const toggle = pj => setFlip(s => { const n = new Set(s); if (n.has(pj)) n.delete(pj); else n.add(pj); return n; });
  const left = { position: "sticky", left: 0, zIndex: 5, width: LW, flex: "none", borderRight: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, boxSizing: "border-box", display: "flex", alignItems: "center", minWidth: 0 };
  const today2 = <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: xToday, width: 1, background: T.ink900, opacity: .45, zIndex: 4, pointerEvents: "none" }} />;
  const closed = closedDays.map(d => <div key={+d} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: X(d), width: X(new Date(d.getTime() + DAY)) - X(d), backgroundImage: hatch, zIndex: 1, pointerEvents: "none" }} />);
  // v761 : barre de synthèse = même forme que les tâches (fait gris, en cours plein, à venir pâle avec filet)
  const sumLook = o => { const s = opState(o, today), p = phaseStyle(o.ph); return s === "done" ? { background: T.ink300, opacity: 0.4 } : s === "cur" ? { background: p.solid } : { background: p.bg, boxShadow: "inset 0 0 0 1px " + p.solid }; };
  const tabs = onMode && <Segmented label="Gantt" size="md" value="ops" onChange={v => v !== "ops" && onMode(v)} options={[["ops", "Tâches"], ["detail", "Retards"], ["codir", "CODIR"]]} />;
  const filters = <>
    {setSelEtats && <DropFilter label="État" options={ALL_ETATS} selected={selEtats} onChange={setSelEtats} getLabel={o => ETAT_META[o]?.label || o} />}
    {allPJs && <DropFilter label="PJ" options={allPJs} selected={selPJs || new Set(allPJs)} onChange={setSelPJs} />}
  </>;

  // v761 : au téléphone, une carte par PJ et ses tâches en liste (la frise n’y est pas lisible)
  if (phone) return <div className="enogia-view-in" style={{ background: T.card, borderRadius: 12, overflow: "hidden", border: "1px solid " + T.line, fontFamily: T.font }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>{tabs}<span style={{ flex: 1 }} />{filters}</div>
    {!rows.length && <div style={{ padding: 24, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ à afficher</div>}
    {rows.map(({ r, ops, jal, gone }) => { const meta = getPjMeta(r.pj, r), dep = (jal.find(j => j.k === "dep") || {}).d;
      const head = <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", fontFamily: T.font, color: T.ink900, minHeight: 36 }}>
        <PjPlate pj={r.pj} etat={r.etat} />
        <span style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: FZF.sm, fontWeight: 500, color: gone ? T.ink500 : T.ink900 }}>{meta.nomProjet || ""}</span>
          {!gone && <span style={{ fontSize: FZF.xs, color: T.ink700 }}>{stepOf(ops, jal, today)}</span>}
        </span>
        {dep && <span style={{ fontSize: FZF.sm, fontWeight: gone ? 500 : 600, color: gone ? T.ink500 : T.ink900, whiteSpace: "nowrap", alignSelf: "flex-start" }}>{gone ? "✓ parti le " + fd(dep) : "◆ " + fd(dep)}</span>}
      </button>;
      if (gone) return <div key={r.pj} style={{ padding: "8px 14px", borderBottom: "1px solid " + T.line }}>{head}</div>;
      return <div key={r.pj} style={{ padding: "10px 14px 4px", borderBottom: "1px solid " + T.line }}>{head}
        <div style={{ marginTop: 6 }}>{ops.map((o, k) => { const s = opState(o, today), p = phaseStyle(o.ph), pct = s === "cur" ? Math.round((dOf(today) - dOf(o.a)) / (dOf(o.b) - dOf(o.a) + DAY) * 100) : 0;
          return <div key={k} style={{ display: "grid", gridTemplateColumns: "12px 1fr auto", gap: "2px 8px", alignItems: "center", padding: "7px 0 7px 4px", borderTop: k ? "1px solid " + T.ink100 : "none", fontSize: FZF.sm, color: s === "done" ? T.ink500 : T.ink900, fontWeight: s === "cur" ? 600 : 400 }}>
            <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 2, background: p.solid, opacity: s === "done" ? 0.5 : 1 }} />
            <span style={{ minWidth: 0 }}>{(s === "done" ? "✓ " : "") + o.label}</span>
            <span style={{ fontSize: FZF.xs, whiteSpace: "nowrap", color: s === "cur" ? T.ink900 : T.ink500, fontWeight: s === "cur" ? 600 : 400 }}>{when(o)}</span>
            {s === "cur" && <span role="img" aria-label={"Fait à " + pct + " %"} style={{ gridColumn: "2 / -1", height: 4, borderRadius: 2, background: p.bg, boxShadow: "inset 0 0 0 1px " + p.solid, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: pct + "%", background: p.solid }} /></span>}
          </div>; })}</div>
      </div>; })}
  </div>;

  return <div className="enogia-view-in" style={{ background: T.surface, borderRadius: 12, overflow: "hidden", border: "1px solid " + T.line, fontFamily: T.font }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap", background: T.card }}>
      {tabs}{/* v722 (maquette validée) : un seul en-tête pour les deux Gantt */}
      <span style={{ flex: 1 }} />
      {zoom === "J" && <Chip toggle on={showWE} onClick={() => setShowWE(!showWE)} title={showWE ? "Réduire les week-ends à une fine bande" : "Afficher les samedis et dimanches en entier"}>Week-ends</Chip>}
      <Segmented label="Échelle du Gantt" size="sm" value={zoom} onChange={setZoom} options={Object.entries(ZOOMS).map(([k, v]) => [k, v.l])} />
      <button type="button" onClick={goToday} style={{ ...linkBtn(), fontSize: FZF.sm }} title="Revenir à la semaine en cours">Aujourd'hui</button>
      {filters}
    </div>
    <div style={{ padding: "8px 18px", borderBottom: "1px solid " + T.line, background: T.card }}><PhaseLegend closed={zoom === "J"} pins states /></div>
    <div ref={setScroll} style={{ overflow: "auto", maxHeight: fitH || "70dvh", background: T.card, isolation: "isolate" }}>
      <div style={{ width: LW + TW, position: "relative" }}>
        {weekBg && <div aria-hidden="true" style={{ position: "absolute", left: LW, top: 0, bottom: 0, width: TW, zIndex: 1, pointerEvents: "none" }}>{weekBg}</div>}
        <div style={{ ...head, display: "flex" }}>
          <div style={{ ...left, zIndex: 7, background: T.card, borderBottom: "1px solid " + T.line, padding: "8px 16px", fontSize: FZF.xs, color: T.ink500, alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
            <span>PJ et leurs tâches</span>
            <button type="button" onClick={foldAll} aria-pressed={!anyOpen} style={linkBtn()}>{anyOpen ? "Tout replier" : "Tout déplier"}</button>
          </div>
          <div style={{ width: TW, flex: "none" }}>
            <div style={{ position: "relative", height: 26, borderBottom: "1px solid " + T.ink100 }}>{scale[0].map(([a, b, l]) => { const c = cell(a, b); return c && <div key={+a} style={{ position: "absolute", ...c, top: 0, bottom: 0, borderLeft: "1px solid " + T.line, padding: "5px 6px", fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textTransform: "capitalize", boxSizing: "border-box" }}>{l}</div>; })}</div>
            <div style={{ position: "relative", height: 28, borderBottom: "1px solid " + T.line }}>{scale[1].map(([a, b, l, t, we, lg]) => { const c = cell(a, b); return c && <div key={+a} style={{ position: "absolute", ...c, top: 0, bottom: 0, borderLeft: "1px solid " + T.ink100, textAlign: "center", paddingTop: 6, fontSize: FZF.xs, color: t ? T.ink900 : T.ink500, fontWeight: t ? 600 : undefined, boxShadow: t ? "inset 0 -2px 0 " + T.ink900 : "none", background: we ? T.surfaceAlt : "transparent", whiteSpace: "nowrap", overflow: "hidden", boxSizing: "border-box" }}>{c.width >= 36 && lg ? lg : c.width >= 18 ? l : ""}</div>; })}</div>
          </div>
        </div>
        {!rows.length && <div style={{ padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ à afficher</div>}
        {rows.map(({ r, ops, jal, gone }) => {
          const meta = getPjMeta(r.pj, r), dep = (jal.find(j => j.k === "dep") || {}).d, open = gone ? flip.has(r.pj) : !flip.has(r.pj), main = ops.filter(o => o.lane === 0);
          const endX = ops.length ? Math.max(...ops.map(o => XE(o.b))) : null;
          return <React.Fragment key={r.pj}>
            <div style={{ display: "flex", background: T.surface }}>
              <div style={{ ...left, height: PJ_H, background: T.surface, gap: 6, padding: "0 10px 0 6px" }}>
                <button type="button" onClick={() => toggle(r.pj)} aria-expanded={open} aria-label={(open ? "Replier les tâches de " : "Déplier les tâches de ") + r.pj} title={open ? "Replier" : "Déplier les tâches"}
                  style={{ width: 24, height: 24, border: "none", background: "transparent", color: T.ink500, cursor: "pointer", borderRadius: 6, flex: "none", fontSize: FZF.lg, lineHeight: 1, padding: 0 }}>{open ? "▾" : "▸"}</button>
                <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1, textAlign: "left", fontFamily: T.font }}>
                  <PjPlate pj={r.pj} etat={r.etat} />
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span style={{ fontSize: FZF.sm, fontWeight: 500, color: gone ? T.ink500 : T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span>
                    <span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{gone && dep ? <span style={{ color: T.ink500 }}>✓ parti le {fd(dep)}</span> : <>{stepOf(ops, jal, today)}{dep && <span style={{ color: T.ink500 }}> · départ <b style={{ fontWeight: 600, color: T.ink900 }}>{fd(dep)}</b></span>}</>}</span>
                  </span>
                </button>
              </div>
              <div style={{ position: "relative", width: TW, height: PJ_H, flex: "none", borderBottom: "1px solid " + T.ink100, backgroundImage: gridBg }}>
                {main.map((o, k) => { const x0 = XI(o.a), w = Math.max(2, XE(o.b) - x0), lab = (opState(o, today) === "done" ? "✓ " : "") + o.label; return <React.Fragment key={k}>
                  <div title={o.label + " : " + fd(o.a) + " → " + fd(o.b)} style={{ position: "absolute", left: x0, width: w, top: BAR_Y, height: 10, ...sumLook(o), zIndex: 2 }} />
                  {!open && w >= lab.length * 6.4 + 6 && <span style={{ position: "absolute", left: x0 + 2, top: BAR_Y + 13, fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", zIndex: 2, pointerEvents: "none" }}>{lab}</span>}
                </React.Fragment>; })}
                {jalPins(jal)}
                {depMark(dep, gone ? null : endX, gone)}
                {today2}
              </div>
            </div>
            {open && ops.map((o, k) => { const s = opState(o, today), lab = (s === "done" ? "✓ " : "") + o.label, x0 = XI(o.a), w = Math.max(3, XE(o.b) - x0), fits = w >= lab.length * 6.6 + 16;
              return <div key={k} style={{ display: "flex" }}>
                <div style={{ ...left, height: TASK_H, background: T.card, padding: "0 16px 0 40px", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, fontSize: FZF.sm, color: s === "done" ? T.ink500 : T.ink900, fontWeight: s === "cur" ? 600 : 400 }}>
                    <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 2, background: phaseStyle(o.ph).solid, opacity: s === "done" ? 0.5 : 1, flex: "none" }} />
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={o.label}>{lab}</span>
                  </span>
                  <span style={{ fontSize: FZF.xs, color: s === "cur" ? T.ink900 : T.ink500, fontWeight: s === "cur" ? 600 : 400, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{when(o)}</span>
                </div>
                <div style={{ position: "relative", width: TW, height: TASK_H, flex: "none", borderBottom: "1px solid " + T.ink100, backgroundImage: gridBg }}>
                  {closed}
                  <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b) + " · ouvrir la fiche"} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b)}
                    style={{ position: "absolute", left: x0, width: w, top: 5, height: 20, zIndex: 2, border: "none", margin: 0, padding: "0 6px", borderRadius: 4, cursor: "pointer", ...opLook(o, today), display: "flex", alignItems: "center", overflow: "clip", whiteSpace: "nowrap", fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, boxSizing: "border-box" }}>{fits && <span style={{ position: "sticky", left: LW + 6 }}>{lab}</span>}</button>
                  {!fits && <span style={{ position: "absolute", left: x0 + w + 6, top: 7, fontSize: FZF.xs, fontWeight: 500, color: s === "done" ? T.ink500 : T.ink700, whiteSpace: "nowrap", zIndex: 2, pointerEvents: "none" }}>{lab}</span>}
                  {today2}
                </div>
              </div>; })}
          </React.Fragment>;
        })}
      </div>
    </div>
  </div>;
}
