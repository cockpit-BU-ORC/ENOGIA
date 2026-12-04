// v522 (« une carte du monde avec les PJ des chefs de projet ») … v546 : carte Leaflet (bibliothèque et fonds de carte chargés sur internet).
// v559 (« le widget carte ne marche pas » ; maquette v559-carte-continents.html, « Graphite + mes options ») : carte dessinée dans le site,
// sans rien charger sur internet — pays Natural Earth (src/worldMapData.js, chargé à la demande), palette Graphite (MAP_GRAPHITE), terres
// sans machine en points, pays qui ont des machines en blanc, ombre des terres, noms des pays, routes depuis Marseille. Visite automatique
// des continents (chaque arrêt cadre un continent entier, jamais coupé ; les pays sans machine s'effacent), onglets Monde / continents,
// étiquettes des PJ à côté de chaque pays (plaque = fiche). Pause au survol ; immobile si « réduire les animations ». En petit : la liste.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZ, MAP_GRAPHITE as G } from "../theme";
import { getPjMeta, PjPlate, CountryFlag } from "../pjMeta";
import { COUNTRY_CENTER } from "../leafletLoad";

const CONT = [["eu", "Europe"], ["af", "Afrique"], ["as", "Asie"], ["am", "Amériques"], ["oc", "Océanie"]];
const contOfPt = (la, lo) => (lo < -25 ? "am" : lo > 110 && la < -8 ? "oc" : la > 35 && lo >= -25 && lo < 45 ? "eu" : lo >= -20 && lo < 52 && la <= 37 && !(lo > 35 && la > 12) ? "af" : "as");
/* v706 (audit d'écran) : zone de clic d'une épingle ≥ 24 px à la souris, 40 px au doigt, quelle que soit la largeur de la carte ; invisible */
const HIT_PX = () => { try { return window.matchMedia("(pointer: coarse)").matches ? 20 : 13; } catch (e) { return 13; } }; /* rayon en px écran, ramené aux unités de la carte par sa largeur */
const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } };
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const MARSEILLE = [43.3, 5.37];

export function PjWorldMap({ rows, mine, onOpenPj, size = "m" }) {
  const withMap = size !== "s", big = size === "xl";
  const [M, setM] = useState(null), [err, setErr] = useState(false), [reg, setReg] = useState(-1), [paused, setPaused] = useState(false), [labels, setLabels] = useState([]);
  const stageR = useRef(null), svgR = useRef(null), cur = useRef(null), anim = useRef(0), [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => { if (!withMap) return undefined; let on = true; import("../worldMapData").then(m => { if (on) setM(m); }).catch(() => { if (on) setErr(true); }); return () => { on = false; }; }, [withMap]);
  const groups = useMemo(() => {
    const L = (rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE" && (!mine || mine.has(r.pj)));
    const g = {}; L.forEach(r => { const m = getPjMeta(r.pj, r), p = String(m.pays || "").trim() || "—"; (g[p] = g[p] || []).push(r); });
    return Object.entries(g).map(([pays, rs]) => ({ pays, rs: rs.sort((a, b) => String(a.depart || "9").localeCompare(String(b.depart || "9"))), c: COUNTRY_CENTER[pays] || null }))
      .sort((a, b) => b.rs.length - a.rs.length || a.pays.localeCompare(b.pays));
  }, [rows, mine]);
  const P = useMemo(() => (M ? (la, lo) => [((lo + 180) / 360) * M.W, ((M.LAT0 - Math.max(M.LAT1, Math.min(M.LAT0, la))) / (M.LAT0 - M.LAT1)) * M.H] : null), [M]);
  const placed = useMemo(() => (!M ? [] : groups.filter(g => g.c).map(g => { const i = M.OF[g.pays], k0 = i != null ? M.C[i][1] : contOfPt(g.c[0], g.c[1]);
    const [x, y] = P(g.c[0], g.c[1]); return { ...g, i, k: k0 === "ru" ? "as" : k0 === "gl" ? "am" : k0, x, y }; })), [M, P, groups]);
  const regs = useMemo(() => CONT.map(([k, label]) => { const gs = placed.filter(g => g.k === k); return { k, label, gs, n: gs.reduce((s, g) => s + g.rs.length, 0) }; }).filter(r => r.gs.length), [placed]);
  const pjIdx = useMemo(() => new Set(placed.map(g => g.i).filter(i => i != null)), [placed]);
  // taille de la scène (cadre au bon format, étiquettes en pixels)
  useEffect(() => { const el = stageR.current; if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(el); return () => ro.disconnect(); }, [M]);
  const AR = box.w && box.h ? box.w / box.h : 2.1;
  const frameOf = r => { if (!M) return null; if (!r) { const h = M.W / AR; return [0, Math.max(0, (M.H - h) * 0.4), M.W, h]; } // monde : toute la largeur, les pôles coupés si la carte est basse
    let [x, y, w, h] = M.BOX[r.k]; const m = 0.06; x -= w * m; y -= h * m; w *= 1 + 2 * m; h *= 1 + 2 * m;
    if (w / h < AR) { const nw = h * AR; x -= (nw - w) / 2; w = nw; } else { const nh = w / AR; y -= (nh - h) / 2; h = nh; } return [x, y, w, h]; };
  // pose du cadre : les épingles, noms et siège gardent leur taille (échelle inverse du zoom)
  const put = v => { const s = svgR.current; if (!s || !v || !M) return; cur.current = v; s.setAttribute("viewBox", v.map(n => n.toFixed(2)).join(" ")); const k = (v[2] / M.W).toFixed(4);
    s.querySelectorAll("[data-px]").forEach(n => n.setAttribute("transform", "translate(" + n.dataset.px + " " + n.dataset.py + ") scale(" + k + ")")); };
  const cr = reg >= 0 && reg < regs.length ? regs[reg] : null;
  // étiquettes à côté des pays de la région : à gauche ou à droite selon la place du pays, empilées sans chevauchement
  // deux colonnes collées aux bords (gauche / droite selon la place du pays), empilées de haut en bas : jamais de chevauchement ;
  // ce qui ne tient pas est compté dans « + N pays » (layout renvoie aussi more)
  const layout = (r, v) => { if (!r || !v || !box.w) return []; const sw = box.w, sh = box.h, LW = big ? 176 : 150, max = big ? 3 : 1;
    const pos = r.gs.map(g => ({ g, x: (g.x - v[0]) / v[2] * sw, y: (g.y - v[1]) / v[3] * sh })).filter(o => o.x > 0 && o.x < sw && o.y > 0 && o.y < sh).sort((a, b) => b.g.rs.length - a.g.rs.length);
    const mx = pos.reduce((t, o) => t + o.x, 0) / Math.max(1, pos.length), col = { l: 6, r: 6 }, out = [];
    pos.map(o => ({ ...o, side: pos.length > 1 ? (o.x < mx ? "l" : "r") : (o.x > sw * 0.55 ? "l" : "r") })).sort((a, b) => a.y - b.y).forEach(o => {
      const n = Math.min(max, o.g.rs.length), h = 26 + n * 25 + (o.g.rs.length > max ? 15 : 0), top = Math.max(col[o.side], Math.min(sh - h - 6, o.y - h / 2));
      if (top + h > sh - 6 || top < col[o.side]) return; col[o.side] = top + h + 6;
      out.push({ g: o.g, x: o.x, y: o.y, left: o.side === "r" ? sw - LW - 8 : 8, top, w: LW, h, side: o.side, max }); });
    out.more = pos.length - out.length; return out; };
  const fly = (to, done) => { cancelAnimationFrame(anim.current); setLabels([]); const from = cur.current;
    if (!from || reduced()) { put(to); if (done) done(to); return; } const t0 = performance.now(), D = 1300;
    const step = n => { const t = Math.min(1, (n - t0) / D), k = ease(t); put(from.map((a, j) => a + (to[j] - a) * k)); if (t < 1) anim.current = requestAnimationFrame(step); else if (done) done(to); };
    anim.current = requestAnimationFrame(step); };
  useEffect(() => { if (!M || !box.w) return undefined; const to = frameOf(cr); if (!cur.current) put(to); fly(to, v => setLabels(cr ? layout(cr, v) : [])); return () => cancelAnimationFrame(anim.current); }, [M, reg, box.w, box.h, regs.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // visite : Monde puis chaque continent, 6 s par arrêt
  useEffect(() => { if (!M || paused || reduced() || !regs.length) return undefined; const t = setTimeout(() => setReg(i => (i + 1 >= regs.length ? (regs.length > 1 ? 0 : i) : i + 1)), reg < 0 ? 1500 : 6000); return () => clearTimeout(t); }, [M, reg, paused, regs.length]);
  const list = <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, overflow: "auto", maxHeight: 240 }}>
    {groups.slice(0, size === "s" ? 4 : 12).map(g => <div key={g.pays} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "6px 4px", borderBottom: "1px solid " + T.line }}>
      <CountryFlag pays={g.pays} size={16} /><span style={{ minWidth: 0 }}><b style={{ fontWeight: 600, fontSize: 13 }}>{g.pays}</b>
        <span style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 3 }}>{g.rs.slice(0, 4).map(r => <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj} style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={r.pj} /></button>)}
          {g.rs.length > 4 && <span style={{ fontSize: 12, color: T.ink500, alignSelf: "center" }}>+{g.rs.length - 4}</span>}</span></span>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{g.rs.length}</b></div>)}
    {!groups.length && <span style={{ fontSize: 13, color: T.ink500 }}>Aucune machine en cours</span>}
    {size === "s" && groups.length > 4 && <span style={{ fontSize: 12, color: T.ink500, paddingTop: 4 }}>et {groups.length - 4} autre{groups.length > 5 ? "s" : ""} pays</span>}
  </div>;
  if (!withMap) return list;
  const total = placed.reduce((s, g) => s + g.rs.length, 0), pick = i => { setPaused(true); setReg(i); };
  const tabBtn = (i, label, n) => { const on = reg === i; return <button key={label} type="button" aria-pressed={on} onClick={() => pick(i)} className="e-hov"
    style={{ position: "relative", overflow: "hidden", border: "none", cursor: "pointer", borderRadius: 999, padding: "3px 10px", fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, background: on ? T.ink900 : T.surfaceAlt, color: on ? T.card : T.ink700 }}>
    {label}{n != null ? " · " + n : ""}{on && i >= 0 && !paused && !reduced() && <i key={reg} className="e-map-prog" aria-hidden="true" />}</button>; };
  const [mx, my] = P ? P(MARSEILLE[0], MARSEILLE[1]) : [0, 0];
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
    <div role="group" aria-label="Régions de la carte" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {tabBtn(-1, "Monde", total)}{regs.map((r, i) => tabBtn(i, r.label, r.n))}
      {paused && regs.length > 1 && !reduced() && <button type="button" onClick={() => setPaused(false)} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, textDecoration: "underline" }}>Reprendre la visite</button>}
    </div>
    <div ref={stageR} onMouseEnter={() => setPaused(true)} className="e-map" role="img" aria-label={"Carte : " + total + " machines en cours dans " + placed.length + " pays" + (cr ? ", vue " + cr.label : "")}
      style={{ position: "relative", width: "100%", aspectRatio: "2.59 / 1", borderRadius: 12, overflow: "hidden", background: G.sea, isolation: "isolate" }}>
      {err && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 13, color: G.mut }}>Carte indisponible</div>}
      {M && <svg ref={svgR} viewBox={"0 0 " + M.W + " " + M.H} preserveAspectRatio="xMidYMid slice" className={cr ? "zoom" : ""} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} aria-hidden="true">
        <defs><pattern id="e-map-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill={G.dot} /></pattern></defs>
        <g className="e-map-lands">{M.C.map(([d], i) => <path key={i} d={d} className={pjIdx.has(i) ? "pj" : ""} fill={pjIdx.has(i) ? G.pj : "url(#e-map-dots)"} stroke={pjIdx.has(i) ? G.edge : "none"} strokeWidth=".5" vectorEffect="non-scaling-stroke" />)}</g>
        <path className="e-map-routes" d={placed.filter(g => g.pays !== "France").map(g => "M" + mx.toFixed(1) + " " + my.toFixed(1) + "Q" + ((mx + g.x) / 2).toFixed(1) + " " + (Math.min(my, g.y) - Math.abs(g.x - mx) * 0.22).toFixed(1) + " " + g.x.toFixed(1) + " " + g.y.toFixed(1)).join("")}
          fill="none" stroke={G.route} strokeWidth=".8" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" opacity=".4" />
        <g data-px={mx.toFixed(1)} data-py={my.toFixed(1)}><circle r="3.5" fill={G.pin} stroke={G.sea} strokeWidth="1.5" /></g>
        {placed.map(g => <g key={g.pays} data-px={g.x.toFixed(1)} data-py={g.y.toFixed(1)} style={{ cursor: g.rs.length === 1 && onOpenPj ? "pointer" : "default" }} onClick={() => g.rs.length === 1 && onOpenPj && onOpenPj(g.rs[0].pj)}>
          <title>{g.pays + " : " + g.rs.map(r => r.pj).join(", ")}</title>
          <circle r={box.w ? HIT_PX() * M.W / box.w : 13} fill="transparent" /><circle className="e-map-halo" r="9" fill={G.pin} /><circle r="7" fill={G.pin} stroke={G.sea} strokeWidth="1" />
          <text dy=".35em" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={G.pinInk} fontFamily={T.font}>{g.rs.length}</text>
          {!cr && <text y="18" textAnchor="middle" fontSize="9" fontWeight="400" fill={G.mut} stroke={G.sea} strokeWidth="2.5" paintOrder="stroke" fontFamily={T.font}>{g.pays}</text>}</g>)}
      </svg>}
      {labels.length > 0 && <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        {labels.map(l => { const ex = l.side === "r" ? l.left : l.left + l.w, ey = l.top + 12; return <path key={l.g.pays} d={"M" + l.x + " " + l.y + "L" + (l.side === "r" ? ex - 10 : ex + 10) + " " + ey + "L" + ex + " " + ey} stroke={G.ink} strokeWidth=".75" fill="none" opacity=".35" />; })}</svg>}
      {labels.map(l => <div key={l.g.pays} className="e-map-lb" style={{ position: "absolute", left: l.left, top: l.top, width: l.w, boxSizing: "border-box", background: T.card, color: T.ink900, borderRadius: 10, padding: "5px 8px", boxShadow: T.shadowCard }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, fontWeight: 500, marginBottom: 2 }}>{l.g.pays}<span style={{ color: T.ink500, fontWeight: 400 }}>{l.g.rs.length} PJ</span></div>
        {l.g.rs.slice(0, l.max).map(r => <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj} className="e-hov"
          style={{ all: "unset", position: "relative", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "1px 0", fontSize: 11, color: T.ink500 }}><PjPlate pj={r.pj} />{r.depart ? "départ " + fd(r.depart) : ""}</button>)}
        {l.g.rs.length > l.max && <div style={{ fontSize: 12, color: T.ink500 }}>et {l.g.rs.length - l.max} autre{l.g.rs.length - l.max > 1 ? "s" : ""}</div>}
      </div>)}
      {labels.more > 0 && <div style={{ position: "absolute", left: "50%", bottom: 8, transform: "translateX(-50%)", background: T.card, color: T.ink700, borderRadius: 999, padding: "2px 9px", fontSize: 11, fontWeight: 400 }}>+ {labels.more} pays (liste sous la carte)</div>}
    </div>
    <div style={{ fontSize: 12, color: T.ink500 }}>{cr ? cr.label + " · " + cr.n + " machine" + (cr.n > 1 ? "s" : "") + " · " + cr.gs.map(g => g.pays).join(", ") : placed.length + " pays · " + groups.map(g => g.pays + " " + g.rs.length).join(" · ")}</div>
  </div>;
}
