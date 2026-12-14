// v660 (maquette v662-calendrier-gantt-simple validée : « ok pour le calendrier ») : le Calendrier — une ligne par PJ, trois échelles.
// Jours : une colonne par jour ouvré, les tâches du planificateur à la suite en blocs, nom écrit en entier (une tâche en parallèle passe
// dessous) ; Semaines et Mois : une case par période, les tâches de la période écrites en toutes lettres avec leurs jours.
// Trois couleurs seulement, celles des étapes (Production, Tests, Packing) ; une tâche ajoutée dans le planificateur s’écrit comme les
// tâches habituelles. Jalons (arrivée, FAT client, NOBO, départ), jours fermés et jours sans production hachurés, trait d’aujourd’hui.
// Pas de planning initial. Remplace le Calendrier de production en blocs (V657) et les vues Jour / Semaine.
// v742 (maquette maquettes-design/v744-calendrier.html validée : « Go pour le code ») : aujourd’hui en encre (le rouge reste aux retards) ;
// trois états de tâche, les mêmes à chaque échelle et légendés (fait = gris ✓, en cours = plein, à venir = pâle avec liseré) ; jalons
// écrits en mots avec leur date (plus de carrés ▲ C N ◆) ; départ écrit une fois, dans le calendrier, et l’événement suivant hors de la
// vue signalé au bord (« départ 28 déc → ») ; étape du jour en mots ; Semaines en bandes continues écrites une fois ; période affichée
// écrite dans la barre ; téléphone : barre en deux lignes, filtres repliés, colonne réduite à la plaque et à l’étape.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { T, FZF, inkOn, btn, stageSoft } from "../theme";
import { getPjMeta, PRESENCE_META, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { isoWeek } from "../loadWeeks";
import { Segmented, HowTo, linkBtn } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones, JALONS, opToday } from "../prodOps";
import { attachDragPan } from "../dragPan";
import { smooth } from "../scrollMode";
import { CalendarPhone } from "./CalendarPhone";

const dOf = s => new Date(s + "T12:00:00");
const addIso = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return toLocalISO(d); };
const fd = (s, o) => dOf(s).toLocaleDateString("fr-FR", o || { day: "numeric", month: "short" }).replace(".", "");
const DN = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const PHASE_LABEL = { production: "Production", tests: "Tests", finProd: "Packing" };
// Couleurs d’une phase (relues à chaque rendu : clair / sombre) : solid = plein, bg = fond doux, ink = texte sur le fond doux
export const phaseStyle = ph => { const S = stageSoft(), s = S[ph] || S.production; return { solid: s.solid, bg: s.bg, ink: s.ink }; };
export const jalColor = k => k === "fat" ? PRESENCE_META.client.color : k === "nobo" ? PRESENCE_META.nobo.color : k === "dep" ? stageSoft().depart.solid : stageSoft().arrivee.solid;
// v742 : nom court d’un jalon (écrit avec sa date) et son repère : un petit losange pour le départ, un trait de sa couleur pour les autres
const JAL_WORD = { arr: "Arrivée", fat: "FAT client", nobo: "NOBO", dep: "Départ" };
export function JalMark({ k }) {
  return k === "dep" ? <span aria-hidden="true" style={{ width: 8, height: 8, background: jalColor(k), transform: "rotate(45deg)", flexShrink: 0, margin: "0 1px" }} />
    : <span aria-hidden="true" style={{ width: 2, height: 12, borderRadius: 1, background: jalColor(k), flexShrink: 0 }} />;
}
// Jalons d’une même date regroupés : « FAT client + NOBO 18 déc »
const jalGroups = jal => { const m = new Map(); jal.forEach(j => { if (!m.has(j.d)) m.set(j.d, []); m.get(j.d).push(j.k); }); return [...m.entries()].map(([d, ks]) => ({ d, ks, dep: ks.includes("dep"), word: ks.map(k => JAL_WORD[k]).join(" + ") })); };
// Légende : les trois phases, les états d’une tâche, les jalons, les jours fermés
export function PhaseLegend({ closed = true, pins, states }) { // v730 : pins = jalons en épingle (Gantt des tâches) ; v742 : states = fait / en cours / à venir
  const sq = (style, key, l) => <span key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 12, borderRadius: 3, ...style }} />{l}</span>;
  const p = phaseStyle("production"), sep = <span aria-hidden="true" style={{ width: 1, height: 14, background: T.line }} />;
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", alignItems: "center", fontSize: FZF.xs, color: T.ink700 }}>
    {Object.keys(PHASE_LABEL).map(ph => sq({ background: phaseStyle(ph).solid }, ph, PHASE_LABEL[ph]))}
    {states && <>{sep}{sq({ background: T.surfaceAlt, boxShadow: "inset 0 0 0 1px " + T.line }, "f", "✓ fait")}{sq({ background: p.solid }, "c", "en cours")}{sq({ background: p.bg, boxShadow: "inset 3px 0 0 " + p.solid }, "n", "à venir")}</>}
    <span className={pins ? undefined : "e-cal-lgj"} style={{ display: "contents" }}>{states && sep}
      {Object.keys(JALONS).map(k => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>{pins ? <span aria-hidden="true" style={{ width: 0, height: 14, borderLeft: (k === "dep" ? 2 : 1.5) + "px solid " + (k === "dep" ? T.ink900 : jalColor(k)) }} /> : <JalMark k={k} />}{JALONS[k].l}</span>)}
      {closed && <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span aria-hidden="true" style={{ width: 18, height: 12, borderRadius: 3, backgroundImage: "repeating-linear-gradient(135deg," + T.ink300 + " 0 2px,transparent 2px 5px)", boxShadow: "0 0 0 1px " + T.line }} />Fermé ou sans production</span>}
    </span>
  </div>;
}
// v761 : une tâche faite porte un filet (visible en sombre). v742 : tâche faite = gris (et ✓ devant son nom), en cours = plein, à venir = fond doux et liseré à gauche — les mêmes à chaque échelle
export const opState = (o, today) => o.b < today ? "done" : o.a <= today ? "cur" : "next";
export const opLook = (o, today) => { const p = phaseStyle(o.ph), s = opState(o, today);
  return s === "done" ? { background: T.surfaceAlt, color: T.ink500, boxShadow: "inset 0 0 0 1px " + T.line } : s === "cur" ? { background: p.solid, color: inkOn(p.solid) } : { background: p.bg, color: p.ink, boxShadow: "inset 4px 0 0 " + p.solid }; };
// v742 : l’étape du jour en mots (« En tests », « Prêt à partir », « Arrive le 9 déc », « Packing le 10 déc »)
export const stepOf = (ops, jal, today) => {
  const cur = opToday(ops, today), dep = (jal.find(j => j.k === "dep") || {}).d, arr = (jal.find(j => j.k === "arr") || {}).d;
  if (cur) return PHASE_LABEL[cur.ph] === cur.label ? "En " + cur.label.toLowerCase() : cur.label;
  if (dep && dep < today) return "Parti le " + fd(dep);
  const nx = ops.find(o => o.a > today);
  if (arr && arr >= today && (!nx || arr <= nx.a)) return "Arrive le " + fd(arr);
  if (nx) return nx.label + " le " + fd(nx.a);
  if (ops.length) return "Prêt à partir";
  return dep ? "Départ le " + fd(dep) : "Rien de prévu";
};

const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const SCALES = [["J", "Jours"], ["S", "Semaines"], ["M", "Mois"]];
// v661 : une seule bande qui défile (glisser ou ‹ ›) — Jours = 4 semaines avant → 26 après ; Semaines = 13 avant → 52 après ; Mois = 3 avant → 18 après
function periods(scale, start) {
  if (scale === "J") { const out = []; for (let w = 0; w < 30; w++) for (let k = 0; k < 5; k++) { const d = new Date(start); d.setDate(d.getDate() + w * 7 + k); const s = toLocalISO(d); out.push({ a: s, b: s, end: s }); } return out; }
  if (scale === "S") return Array.from({ length: 66 }, (_, w) => { const d = new Date(start); d.setDate(d.getDate() + w * 7); const a = toLocalISO(d), b = addIso(a, 4); return { a, b, end: addIso(a, 6), h1: "S" + isoWeek(d), h2: fd(a) + " → " + fd(b) }; });
  return Array.from({ length: 22 }, (_, m) => { const d = new Date(start.getFullYear(), start.getMonth() + m, 1), e = new Date(d.getFullYear(), d.getMonth() + 1, 0); return { a: toLocalISO(d), b: toLocalISO(e), end: toLocalISO(e), h1: d.toLocaleDateString("fr-FR", { month: "long" }), h2: String(d.getFullYear()) }; });
}
const startOf = scale => { const t = new Date(); if (scale === "M") return new Date(t.getFullYear(), t.getMonth() - 3, 1); const m = mondayOf(t); m.setDate(m.getDate() - (scale === "S" ? 91 : 28)); return m; };
const narrow = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 700px)").matches;
// Période affichée, écrite dans la barre : « Décembre 2026 », « Décembre 2026 – janvier 2027 », au téléphone en Jours « 7 – 11 déc »
const periodText = (a, b, short) => {
  if (!a || !b) return "";
  const A = dOf(a), B = dOf(b), my = d => d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  if (short) return A.getMonth() === B.getMonth() ? A.getDate() + " – " + fd(b) : fd(a) + " – " + fd(b);
  if (A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear()) return cap(my(A));
  return A.getFullYear() === B.getFullYear() ? cap(A.toLocaleDateString("fr-FR", { month: "long" })) + " – " + my(B) : cap(my(A)) + " – " + my(B);
};

// v841 (lot 5 du téléphone) : sous 700 px, le Calendrier se lit jour par jour et les jalons en agenda (CalendarPhone) ; la grille reste à l'ordinateur
export function CalendarMachines(props) {
  const phone = useIsPhone(), [scale, setScale] = useState("J");
  return phone ? <CalendarPhone {...props} scale={scale} setScale={setScale} /> : <CalendarGrid {...props} />;
}
function CalendarGrid({ data, onSelectPj, closurePeriods, productionExclusions, canEditDays, onDay, filters }) {
  // v742 : au téléphone, Jours à l’ouverture (une semaine entière tient à l’écran)
  const [scale, setScaleRaw] = useState(() => { if (narrow()) return "J"; try { const s = localStorage.getItem("enogia_cal_scale"); return ["J", "S", "M"].includes(s) ? s : "J"; } catch (e) { return "J"; } });
  const start = useMemo(() => startOf(scale), [scale]);
  const setScale = s => { setScaleRaw(s); try { localStorage.setItem("enogia_cal_scale", s); } catch (e) { /* stockage indisponible */ } };
  const [fitRef, fitH] = useFitHeight({ min: 320 }), scRef = useRef(null);
  const setScroll = useCallback(el => { scRef.current = el; fitRef(el); }, [fitRef]);
  useEffect(() => attachDragPan(scRef.current), []);
  const [lgOpen, setLgOpen] = useState(false); // v780 (B1) : au téléphone, légende repliée derrière « Légende »
  const [fOpen, setFOpen] = useState(false); // v742 : au téléphone, filtres repliés derrière « Filtres »
  const [vp, setVp] = useState({ l: 0, w: 0 }); // v742 : partie visible de la bande (période écrite, événement hors de la vue)
  const raf = useRef(0);
  const readVp = useCallback(() => { const el = scRef.current; if (!el) return; cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => setVp(v => v.l === el.scrollLeft && v.w === el.clientWidth ? v : { l: el.scrollLeft, w: el.clientWidth })); }, []);
  // v823 : pendant le défilement, la partie visible ne se relit qu'à l'arrêt (120 ms) : relire à chaque image redessinait tout le calendrier
  const settle = useRef(0), readVpLate = useCallback(() => { clearTimeout(settle.current); settle.current = setTimeout(readVp, 120); }, [readVp]);
  useEffect(() => () => clearTimeout(settle.current), []);
  useEffect(() => { window.addEventListener("resize", readVp); return () => window.removeEventListener("resize", readVp); }, [readVp]); // la mesure prévue n’est pas annulée : en double montage (StrictMode) elle se perdait
  const phoneWin = useIsPhone(), phone = phoneWin || (vp.w > 0 && vp.w < 640); // v780 : la largeur du calendrier, pas seulement celle de la fenêtre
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
  const LEFT = phone ? 96 : 250;
  const head = { position: "sticky", zIndex: 6, background: T.card, boxSizing: "border-box" };
  const stick = { position: "sticky", left: 0, zIndex: 5, background: T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box" };
  const hatch = "repeating-linear-gradient(135deg," + T.ink300 + "55 0 3px,transparent 3px 8px)";
  const CWD = phone ? 48 : 60, CWS = scale === "S" ? (phone ? 140 : 168) : (phone ? 180 : 232), CW0 = scale === "J" ? CWD : CWS;
  // aujourd’hui à gauche de la bande, à l’ouverture et à chaque changement d’échelle (au téléphone en Jours : le lundi de la semaine)
  const xToday = () => { const k = per.findIndex(p => (p.end || p.b) >= today); return k < 0 ? 0 : k * CW0; };
  const goToday = () => { const el = scRef.current; if (!el) return; const back = scale === "J" ? (phone ? (dOf(today).getDay() + 6) % 7 : 5) : 1; el.scrollLeft = Math.max(0, xToday() - CW0 * back); readVp(); };
  useLayoutEffect(goToday, [scale, phone]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement à l’ouverture, au changement d’échelle ou de largeur des colonnes, jamais pendant qu’on fait défiler
  useEffect(() => { const t = setTimeout(readVp, 350); return () => clearTimeout(t); }, [scale, phone, readVp]); // relevé après l’entrée de la page (polices, largeur finale)
  const page = k => { const el = scRef.current; if (el) el.scrollBy({ left: k * Math.max(CW0, (el.clientWidth - LEFT) * 0.8), behavior: smooth() }); };
  // colonnes visibles (index) et période écrite dans la barre
  const vis = vp.w > LEFT ? { i0: Math.min(n - 1, Math.max(0, Math.floor(vp.l / CW0))), i1: Math.max(0, Math.min(n - 1, Math.floor((vp.l + vp.w - LEFT) / CW0 - 0.5))) } : null;
  const visA = vis ? per[vis.i0].a : null, visB = vis ? per[Math.max(vis.i0, vis.i1)].b : null;
  // v742 / v780 (maquette v780, A1) : jalons d’une ligne en mots avec leur date, sur la bande du haut ; deux jalons proches sur une seule étiquette
  // (« FAT client 19 déc · NOBO 20 déc »). Un jalon qui sortirait de la partie visible (ou au-delà) ne s’écrit pas : le premier d’entre eux
  // devient l’étiquette du bord (« départ 28 janv → »), sur la même bande, collée à droite — jamais sur une barre ni sur une autre étiquette.
  const jalBand = (jal, xOf, maxX) => {
    const items = []; jalGroups(jal).sort((a, b) => a.d.localeCompare(b.d)).forEach(g => { const x = xOf(g.d); if (x < 0) return;
      if (x > maxX) { items.push({ x, g, gs: [g], off: true }); return; }
      const t = phone ? g.word.split(" ")[0] + " " + dOf(g.d).getDate() : g.word + " " + fd(g.d), prev = items[items.length - 1];
      if (prev && !prev.off && x - prev.x < prev.t.length * 6.6 + 16) { prev.t += " · " + t; prev.dep = prev.dep || g.dep; prev.title += " · " + g.word + " " + fd(g.d); prev.gs.push(g); }
      else items.push({ x, t, g, gs: [g], dep: g.dep, k: g.dep ? "dep" : g.ks[0], title: g.word + " " + fd(g.d) }); });
    const visR = vis ? vp.l + vp.w - LEFT : Infinity;
    items.forEach(it => { if (it.off) return; const right = it.x > maxX - 150, end = right ? it.x + 4 : it.x - 4 + it.t.length * 6.6 + 16; it.right = right; if (end > visR - 130) it.off = true; });
    const nx = vis ? items.filter(it => it.off).map(it => it.g)[0] : null;
    const go = e => { e.stopPropagation(); const el = scRef.current; if (el && nx) el.scrollTo({ left: Math.max(0, Math.min(maxX, xOf(nx.d)) - (vp.w - LEFT) / 2), behavior: smooth() }); };
    return <>{items.filter(it => !it.off).map(it => <span key={it.x} title={it.title} style={{ position: "absolute", top: 3, ...(it.right ? { right: maxX - it.x - 4, flexDirection: "row-reverse" } : { left: it.x - 4 }), zIndex: 4, display: "inline-flex", alignItems: "center", gap: 5, fontSize: FZF.xs, lineHeight: "16px", whiteSpace: "nowrap", fontWeight: it.dep ? 600 : 500, color: it.dep ? T.ink900 : T.ink700, pointerEvents: "none" }}>
        <JalMark k={it.k} />{it.t}</span>)}
      {nx && <button type="button" onClick={go} aria-label={nx.word + " le " + fd(nx.d) + ", aller à la date"} title={nx.word + " le " + fd(nx.d, { weekday: "long", day: "numeric", month: "long" })}
        style={{ position: "absolute", left: visR - 8, transform: "translateX(-100%)", top: 1, zIndex: 5, border: "none", margin: 0, cursor: "pointer", background: T.card, color: T.ink700, boxShadow: "0 0 0 1px " + T.line, borderRadius: 6, padding: "0 7px", fontFamily: T.font, fontSize: FZF.xs, fontWeight: 500, whiteSpace: "nowrap", lineHeight: "19px" }}>
        {(nx.word[0].toLowerCase() + nx.word.slice(1)).replace(/^fAT/, "FAT")} {fd(nx.d)} →</button>}</>;
  };
  const label = (r, jal, ops, H) => { const meta = getPjMeta(r.pj, r);
    return <button type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} title={"Ouvrir la fiche de " + r.pj + (meta.nomProjet ? " · " + meta.nomProjet : "")}
      style={{ ...stick, height: H, border: "none", borderBottom: "1px solid " + T.ink100, borderRight: "1px solid " + T.line, padding: phone ? "6px 8px" : "6px 12px", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: phone ? "flex-start" : "stretch", gap: 3, minWidth: 0, width: "100%" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={r.pj} etat={r.etat} />{!phone && <span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.nomProjet || ""}</span>}</span>
      <span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{stepOf(ops, jal, today)}</span>
    </button>; };
  const todayLine = x => <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: x, width: 1.5, background: T.ink900, opacity: .35, zIndex: 4, pointerEvents: "none" }} />;
  const nowHead = { color: T.ink900, fontWeight: 600, boxShadow: "inset 0 -2px 0 " + T.ink900 };
  const corner = h => <div style={{ ...head, ...stick, zIndex: 8, top: 0, gridColumn: 1, ...h, padding: "8px 12px", fontSize: FZF.xs, color: T.ink500, borderBottom: "1px solid " + T.line, display: "flex", alignItems: "flex-end" }}>{phone ? "PJ · étape" : "PJ · étape du jour"}</div>;
  const tdone = o => opState(o, today) === "done" ? "✓ " : "";

  // ── Jours : blocs continus sur des colonnes de jours ouvrés
  const days = () => {
    const cols = per.map(p => p.a), CW = CWD, tCol = cols.indexOf(today);
    const closedCols = cols.map((c, i) => isClosedDay(closurePeriods, c) ? i : -1).filter(i => i >= 0);
    const spanOf = (a, b) => { const i = cols.findIndex(c => c >= a); let j = -1; for (let k = n - 1; k >= 0; k--) if (cols[k] <= b) { j = k; break; } return i < 0 || j < i ? null : { i, j, cutL: a < cols[0], cutR: b > cols[n - 1] }; };
    const colAt = d => { if (d < cols[0] || d > addIso(cols[n - 1], 2)) return -1; let j = -1; for (let k = 0; k < n; k++) if (cols[k] <= d) j = k; return j; };
    const xOf = d => { const i = colAt(d); return i < 0 ? (d < cols[0] ? -1 : n * CW + 1) : (i + .5) * CW; };
    const wk = []; cols.forEach((c, i) => { const w = isoWeek(dOf(c)); if (!wk.length || wk[wk.length - 1].w !== w) wk.push({ w, i, n: 1 }); else wk[wk.length - 1].n++; });
    const dayMenu = (e, iso, pj) => { if (!canEditDays || !onDay) return false; onDay({ iso, pj, x: e.clientX, y: e.clientY }); return true; };
    return <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + "," + CW + "px)", width: "max-content", minWidth: "100%" }}>
      {corner({ gridRow: "1 / span 2" })}
      {wk.map(x => <div key={"w" + x.i} style={{ ...head, top: 0, height: 26, gridRow: 1, gridColumn: (2 + x.i) + " / span " + x.n, padding: "5px 8px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap", overflow: "clip" }}>
        <span style={{ position: "sticky", left: LEFT + 8 }}><b style={{ fontFamily: T.fontDisplay, fontWeight: 500, color: T.ink900, marginRight: 5 }}>S{x.w}</b>{fd(cols[x.i])}</span></div>)}
      {cols.map((c, i) => { const t = i === tCol, cl = closedCols.includes(i), d = dOf(c), edit = canEditDays && onDay;
        const style = { ...head, top: 26, height: 34, gridRow: 2, gridColumn: i + 2, textAlign: "center", fontSize: FZF.xs, color: T.ink500, background: cl ? T.surfaceAlt : T.card, borderTop: "none", borderRight: "none", borderLeft: "1px solid " + (i % 5 === 0 ? T.line : T.ink100), borderBottom: "1px solid " + T.line, padding: "3px 0 0", fontFamily: T.font, ...(t ? nowHead : null) };
        const inner = <>{DN[d.getDay()]}<span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: t ? 600 : 500, color: T.ink900 }}>{d.getDate()}</span></>;
        return edit ? <button key={c} type="button" onClick={e => dayMenu(e, c)} aria-label={"Production du " + d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + (t ? ", aujourd'hui" : "")} aria-current={t ? "date" : undefined} title="Options de production de ce jour" style={{ ...style, cursor: "pointer" }}>{inner}</button>
          : <div key={c} aria-current={t ? "date" : undefined} style={style}>{inner}</div>; })}
      {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
      {rows.map(({ r, ops, jal }, ri) => {
        const row = 3 + ri, inView = ops.filter(o => o.b >= cols[0] && o.a <= cols[n - 1]), par = inView.some(o => o.lane > 0), H = par ? 84 : 58, off = (productionExclusions && productionExclusions[r.pj]) || [];
        const hatched = closedCols.concat(cols.map((c, i) => off.includes(c) && !closedCols.includes(i) ? i : -1).filter(i => i >= 0));
        return <React.Fragment key={r.pj}>
          <div style={{ gridRow: row, gridColumn: 1, position: "sticky", left: 0, zIndex: 5 }}>{label(r, jal, ops, H)}</div>
          <div onClick={e => { const rc = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientX - rc.left) / CW); if (i < 0 || i >= n) return; if (!dayMenu(e, cols[i], r.pj) && onSelectPj) onSelectPj(r.pj); }}
            style={{ gridRow: row, gridColumn: "2 / span " + n, position: "relative", height: H, borderBottom: "1px solid " + T.ink100, cursor: "pointer", backgroundImage: "repeating-linear-gradient(90deg," + T.ink100 + " 0 1px,transparent 1px " + CW + "px),repeating-linear-gradient(90deg," + T.line + " 0 1px,transparent 1px " + CW * 5 + "px)" }}>
            {hatched.map(i => <div key={"c" + i} aria-hidden="true" title={closedCols.includes(i) ? "Atelier fermé" : "Pas de production ce jour pour " + r.pj} style={{ position: "absolute", top: 0, bottom: 0, left: i * CW, width: CW, zIndex: 3, pointerEvents: "none", backgroundImage: hatch }} />)}
            {inView.map((o, k) => { const sp = spanOf(o.a, o.b); if (!sp) return null; const sub = o.lane > 0;
              return <button key={k} type="button" onClick={e => { e.stopPropagation(); onSelectPj && onSelectPj(r.pj); }} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b)} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b) + (opState(o, today) === "done" ? ", fait" : "")}
                style={{ position: "absolute", left: sp.i * CW + 1, width: (sp.j - sp.i + 1) * CW - 2, top: sub ? 56 : 22, height: sub ? 24 : 30, zIndex: 2, border: "none", margin: 0, cursor: "pointer", borderRadius: 6,
                  ...opLook(o, today), padding: "0 7px", display: "flex", alignItems: "center", overflow: "clip", whiteSpace: "nowrap", fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, boxSizing: "border-box", textAlign: "left" }}>
                <span style={{ position: "sticky", left: LEFT + 6, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>{tdone(o)}{sp.cutL ? "← " : ""}{o.label}</span></button>; })}
            {jalBand(jal, xOf, n * CW)}
            {tCol >= 0 && todayLine((tCol + .5) * CW)}
          </div>
        </React.Fragment>;
      })}
    </div>;
  };

  // ── Semaines (v742) : bandes continues sur des colonnes de semaines, une tâche écrite une fois avec ses dates
  const weeks = () => {
    const CW = CWS, w0 = dOf(per[0].a), endAll = per[n - 1].end;
    const xOf = (d, isEnd) => { if (d < per[0].a) return 0; if (d > endAll) return n * CW; const x = dOf(d), w = Math.floor(Math.round((x - w0) / 864e5) / 7), wd = Math.min(5, ((x.getDay() + 6) % 7) + (isEnd ? 1 : 0)); return w * CW + wd / 5 * CW; };
    const xMid = d => { if (d > endAll) return n * CW + 1; const x = dOf(d), wd = Math.min(4, (x.getDay() + 6) % 7); return xOf(d) - (Math.min(5, (x.getDay() + 6) % 7) - wd) / 5 * CW + CW / 10; };
    const isNow = p => p.a <= today && today <= p.end;
    return <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + "," + CW + "px)", width: "max-content", minWidth: "100%" }}>
      {corner({})}
      {per.map(p => <div key={p.a} aria-current={isNow(p) ? "date" : undefined} style={{ ...head, top: 0, padding: "6px 10px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", overflow: "hidden", ...(isNow(p) ? nowHead : null) }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: isNow(p) ? 600 : 500, fontSize: FZF.sm, color: T.ink900, marginRight: 6 }}>{p.h1}</b>{p.h2}</div>)}
      {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
      {rows.map(({ r, ops, jal }) => {
        const inView = ops.filter(o => o.b >= per[0].a && o.a <= endAll), lanes = inView.reduce((m, o) => Math.max(m, o.lane + 1), 1), H = 24 + lanes * 38;
        return <React.Fragment key={r.pj}>
          <div style={{ position: "sticky", left: 0, zIndex: 5, display: "flex" }}>{label(r, jal, ops, H)}</div>
          <div onClick={() => onSelectPj && onSelectPj(r.pj)} style={{ gridColumn: "2 / span " + n, position: "relative", height: H, borderBottom: "1px solid " + T.ink100, cursor: "pointer", backgroundImage: "repeating-linear-gradient(90deg," + T.line + " 0 1px,transparent 1px " + CW + "px)" }}>
            {inView.map((o, k) => { const cutL = o.a < per[0].a, cutR = o.b > endAll, a = xOf(o.a), b = xOf(o.b, true), w = Math.max(6, b - a - 2);
              const dates = cutL ? "jusqu'au " + fd(o.b) : fd(o.a) + " → " + fd(o.b);
              return <button key={k} type="button" onClick={e => { e.stopPropagation(); onSelectPj && onSelectPj(r.pj); }} title={r.pj + " · " + o.label + " : " + fd(o.a) + " → " + fd(o.b)} aria-label={r.pj + " · " + o.label + " du " + fd(o.a) + " au " + fd(o.b) + (opState(o, today) === "done" ? ", fait" : "")}
                style={{ position: "absolute", left: a + 1, width: w, top: 22 + o.lane * 38, height: 34, zIndex: 2, border: "none", margin: 0, cursor: "pointer", borderRadius: 6, ...opLook(o, today), padding: "0 8px", display: "flex", alignItems: "center", overflow: "clip", whiteSpace: "nowrap", fontFamily: T.font, fontSize: FZF.xs, boxSizing: "border-box", textAlign: "left" }}>
                <span style={{ position: "sticky", left: LEFT + 6, maxWidth: "100%", overflow: "hidden", display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                  <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{tdone(o)}{cutL ? "← " : ""}{o.label}</span>
                  {w > 110 && <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis" }}>{dates}{cutR ? " →" : ""}</span>}</span></button>; })}
            {jalBand(jal, xMid, n * CW)}
            {today >= per[0].a && today <= endAll && todayLine(xMid(today))}
          </div>
        </React.Fragment>; })}
    </div>;
  };

  // ── Mois : une case par mois, les tâches écrites en toutes lettres avec leurs jours (mêmes états qu’en Jours et Semaines)
  const months = () => {
    const CW = CWS, when = (f, l) => f === l ? fd(f) : fd(f) + " → " + fd(l);
    const isNow = p => p.a <= today && today <= p.end;
    return <div style={{ display: "grid", gridTemplateColumns: LEFT + "px repeat(" + n + "," + CW + "px)", width: "max-content", minWidth: "100%" }}>
      {corner({})}
      {per.map(p => <div key={p.a} aria-current={isNow(p) ? "date" : undefined} style={{ ...head, top: 0, padding: "6px 10px", fontSize: FZF.xs, color: T.ink500, borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", overflow: "hidden", ...(isNow(p) ? nowHead : null) }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: isNow(p) ? 600 : 500, fontSize: FZF.sm, color: T.ink900, marginRight: 6, textTransform: "capitalize" }}>{p.h1}</b>{p.h2}</div>)}
      {!rows.length && <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun PJ sur cette période</div>}
      {rows.map(({ r, ops, jal }) => <React.Fragment key={r.pj}>
        <div style={{ position: "sticky", left: 0, zIndex: 5, display: "flex" }}>{label(r, jal, ops, "auto")}</div>
        {per.map(p => { const J = jalGroups(jal.filter(j => j.d >= p.a && j.d <= p.end)), T0 = ops.filter(o => o.b >= p.a && o.a <= p.b);
          return <button key={p.a} type="button" onClick={() => onSelectPj && onSelectPj(r.pj)} aria-label={r.pj + ", " + p.h1 + " : " + (T0.map(o => o.label).join(", ") || "rien")}
            style={{ border: "none", borderLeft: "1px solid " + T.ink100, borderBottom: "1px solid " + T.ink100, background: isNow(p) ? T.surface : "transparent", padding: 6, display: "flex", flexDirection: "column", gap: 4, minHeight: 58, cursor: "pointer", textAlign: "left", fontFamily: T.font, alignItems: "stretch" }}>
            {J.map(g => <span key={g.d} style={{ display: "inline-flex", gap: 5, alignItems: "center", fontSize: FZF.xs, fontWeight: g.dep ? 600 : 500, color: g.dep ? T.ink900 : T.ink700 }}><JalMark k={g.dep ? "dep" : g.ks[0]} />{g.word} {fd(g.d)}</span>)}
            {T0.map((o, k) => { const f = o.a > p.a ? o.a : p.a, l = o.b < p.b ? o.b : p.b;
              return <span key={k} title={o.label + " : " + fd(o.a) + " → " + fd(o.b)} style={{ display: "block", borderRadius: 6, padding: "3px 7px", lineHeight: 1.25, ...opLook(o, today) }}>
                <span style={{ display: "block", fontSize: FZF.xs, fontWeight: 600 }}>{tdone(o)}{o.label}</span>
                <span style={{ display: "block", fontSize: FZF.xs, fontWeight: 500 }}>{when(f, l)}</span></span>; })}
          </button>; })}
      </React.Fragment>)}
    </div>;
  };

  const how = <HowTo>Faites glisser pour avancer ou reculer{scale === "J" && canEditDays && onDay ? " · clic sur un jour : jour sans production ou atelier fermé" : ""} · clic sur une tâche : fiche du PJ</HowTo>;
  return <div className="e-cal">
    <div className="e-tb e-cal-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <Segmented label="Échelle du calendrier" size="md" value={scale} onChange={setScale} options={SCALES} />
      <span className="e-cal-br" aria-hidden="true" />
      <button type="button" className="e-cal-prev" onClick={() => page(-1)} aria-label="Période précédente" title="Période précédente" style={btn("sec", "sm")}>‹</button>
      <span className="e-cal-per" aria-live="polite" style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{periodText(visA, visB, phone)}</span>
      <button type="button" className="e-cal-next" onClick={() => page(1)} aria-label="Période suivante" title="Période suivante" style={btn("sec", "sm")}>›</button>
      <button type="button" className="e-cal-today" onClick={goToday} style={btn("ghost", "sm")}>Aujourd'hui</button>
      <span className="e-cal-how">{how}</span>
      <button type="button" className="e-cal-lgbtn" aria-expanded={lgOpen} onClick={() => setLgOpen(!lgOpen)} style={linkBtn()}>Légende {lgOpen ? "▴" : "▾"}</button>
      <button type="button" className="e-cal-fbtn" aria-expanded={fOpen} onClick={() => setFOpen(!fOpen)} style={btn("sec", "sm")}>Filtres</button>
      <div className="e-cal-flt" data-open={fOpen ? "1" : undefined} style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>{filters}</div>
    </div>
    <div className="e-cal-lg" data-open={lgOpen ? "1" : undefined} style={{ padding: "8px 18px", borderBottom: "1px solid " + T.line }}><PhaseLegend closed={scale === "J"} states /><div className="e-cal-how2" style={{ marginTop: 6 }}>{how}</div></div>
    <div ref={setScroll} onScroll={readVpLate} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate", minWidth: 0 }}>
      {scale === "J" ? days() : scale === "S" ? weeks() : months()}
    </div>
  </div>;
}
