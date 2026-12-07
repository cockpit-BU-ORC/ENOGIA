// v741 (maquette maquettes-design/v743-livret-debug.html validée) — blocs du livret de configuration ajoutés à l'éditeur : graphique en
// barres, validation de l'étape (libellé + valeur attendue) et schéma annoté modifiable en direct (boîtes, repères numérotés, textes,
// flèches entre deux éléments, photo de fond ; on glisse les éléments). Les données sont dans le bloc (bookEdit.js, testé).
import React, { useEffect, useRef, useState } from "react";
import { T, FZF as FZ, inkOn } from "../theme";
import { chartMax, chartPt, chartAdd, chartDel, schAdd, schMove, schText, schDel, schLink, SCH_W, SCH_H } from "../bookEdit";

const num = v => Number(String(v == null ? "" : v).replace(",", ".")) || 0;
const inp = () => ({ padding: "6px 9px", minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box", minWidth: 0 });
const tb = on => ({ border: "none", background: on ? T.surfaceAlt : "transparent", color: on ? T.ink900 : T.ink700, fontFamily: T.font, fontSize: FZ.xs, fontWeight: on ? 600 : 500, padding: "5px 9px", minHeight: 30, borderRadius: 6, cursor: "pointer" });

// ── graphique : une barre par point, une seule couleur (celle de la famille), valeur au-dessus
export function ChartView({ x, color }) {
  const pts = (x && x.pts) || [], max = chartMax(x) || 1, W = 600, H = 220, B = 30, top = 26, bw = Math.min(70, (W - 40) / Math.max(1, pts.length) * 0.55), step = (W - 40) / Math.max(1, pts.length);
  return <figure style={{ margin: "14px 0 16px", padding: "14px 16px 10px", borderRadius: 12, boxShadow: "0 0 0 1px " + T.line, background: T.card, maxWidth: 680 }}>
    {(x.title || x.unit) && <figcaption style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginBottom: 6 }}>{x.title}{x.unit ? " (" + x.unit + ")" : ""}</figcaption>}
    <svg viewBox={"0 0 " + W + " " + H} width="100%" role="img" aria-label={(x.title || "Graphique") + " : " + pts.map(p => p.l + " " + (p.v || "—")).join(", ")} style={{ display: "block" }}>
      <line x1="20" x2={W - 20} y1={H - B} y2={H - B} stroke={T.line} />
      {pts.map((p, i) => { const v = num(p.v), h = (H - B - top) * v / max, cx = 20 + step * (i + 0.5);
        return <g key={i}>
          <rect className="e-chart-bar" x={cx - bw / 2} y={H - B - h} width={bw} height={Math.max(0, h)} fill={color || T.ink700} rx="3" style={{ transformOrigin: cx + "px " + (H - B) + "px" }} />
          {String(p.v || "") !== "" && <text x={cx} y={H - B - h - 8} textAnchor="middle" style={{ fontSize: 18, fill: T.ink900, fontFamily: T.font, fontVariantNumeric: "tabular-nums" }}>{p.v}</text>}
          <text x={cx} y={H - 8} textAnchor="middle" style={{ fontSize: 18, fill: T.ink500, fontFamily: T.font }}>{p.l}</text></g>; })}
    </svg>
  </figure>;
}

export function ChartEdit({ x, set, color }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,3fr) minmax(0,1fr)", gap: 8 }}>
      <input value={x.title || ""} onChange={e => set({ title: e.target.value })} placeholder="Titre du graphique" aria-label="Titre du graphique" style={inp()} />
      <input value={x.unit || ""} onChange={e => set({ unit: e.target.value })} placeholder="Unité" aria-label="Unité" style={inp()} />
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end" }}>
      {x.pts.map((p, i) => <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, width: 92 }}>
        <input value={p.l} onChange={e => set(y => chartPt(y, i, { l: e.target.value }))} aria-label={"Libellé du point " + (i + 1)} style={{ ...inp(), fontSize: FZ.xs }} />
        <input value={p.v} inputMode="decimal" onChange={e => set(y => chartPt(y, i, { v: e.target.value }))} placeholder="Valeur" aria-label={"Valeur du point " + (i + 1)} style={{ ...inp(), fontFamily: T.fontMono }} />
        {x.pts.length > 1 && <button type="button" onClick={() => set(y => chartDel(y, i))} style={{ ...tb(false), color: T.ink500, padding: 0, minHeight: 24 }}>Retirer</button>}
      </div>)}
      <button type="button" onClick={() => set(chartAdd)} style={{ ...tb(false), textDecoration: "underline", marginBottom: 30 }}>+ Point</button>
    </div>
    <ChartView x={x} color={color} />
  </div>;
}

// ── validation de l'étape (aperçu dans l'éditeur et en lecture)
export function CheckView({ x }) {
  return <div style={{ margin: "14px 0", padding: "12px 16px", borderRadius: 12, boxShadow: "0 0 0 1px " + T.line, background: T.card, display: "flex", flexDirection: "column", gap: 2 }}>
    <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Validation</span>
    <span style={{ fontSize: FZ.lg, fontWeight: 600, color: T.ink900 }}>{x.label || "Étape réalisée"}</span>
    {x.expect && <span style={{ fontSize: FZ.sm, color: T.ink500 }}>Attendu {x.expect}</span>}
  </div>;
}
export function CheckEdit({ x, set }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "12px 16px", borderRadius: 12, boxShadow: "0 0 0 1px " + T.line, background: T.card }}>
    <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Validation · le testeur répond OK ou NOK pour cette machine{x.expect ? " et note la valeur lue" : ""}</span>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)", gap: 8 }}>
      <input value={x.label || ""} onChange={e => set({ label: e.target.value })} placeholder="Ce qu'on valide (ex. Tension d'alimentation)" aria-label="Ce qu'on valide" style={{ ...inp(), fontWeight: 600 }} />
      <input value={x.expect || ""} onChange={e => set({ expect: e.target.value })} placeholder="Attendu (facultatif, ex. 400 V ± 10 %)" aria-label="Valeur attendue" style={inp()} />
    </div>
  </div>;
}

// ── schéma : repère 1000 × 400, boîte 170 × 60, repère = rond numéroté, texte libre
const BOX_W = 170, BOX_H = 60, TAG_R = 18;
const edge = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  const t = a.k === "box" ? Math.min((BOX_W / 2 + 4) / (Math.abs(dx) || 1e-6), (BOX_H / 2 + 4) / (Math.abs(dy) || 1e-6)) : a.k === "tag" ? (TAG_R + 4) / L : 14 / L;
  return { x: a.x + dx * Math.min(t, 0.45), y: a.y + dy * Math.min(t, 0.45) }; };
function useImg(src, book, bookApi) {
  const [url, setUrl] = useState(null), k = src && ((book && book.images) || {})[src];
  useEffect(() => { let on = true; setUrl(null); if (!k || !bookApi || !bookApi.loadImg) return undefined; bookApi.loadImg(k).then(d => { if (on && d) setUrl(d); }); return () => { on = false; }; }, [k, bookApi]);
  return url;
}
function Shapes({ x, sel, link, onDown, onPick }) {
  const items = x.items || [], byId = Object.fromEntries(items.map(i => [i.id, i]));
  return <>
    <defs><marker id="e-sch-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={T.ink700} /></marker></defs>
    {(x.links || []).map((l, i) => { const a = byId[l.a], b = byId[l.b]; if (!a || !b) return null; const p = edge(a, b), q = edge(b, a);
      return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={T.ink700} strokeWidth="2" markerEnd="url(#e-sch-ar)" />; })}
    {items.map(i => { const on = sel === i.id || link === i.id, grab = onDown ? { onPointerDown: e => onDown(e, i), onClick: e => { e.stopPropagation(); if (onPick) onPick(i.id); }, style: { cursor: link != null ? "crosshair" : "grab", touchAction: "none" } } : {};
      if (i.k === "tag") return <g key={i.id} {...grab} aria-label={"Repère " + i.text}><circle cx={i.x} cy={i.y} r={TAG_R} fill={T.amber500} stroke={on ? T.ink900 : "none"} strokeWidth="3" />
        <text x={i.x} y={i.y} textAnchor="middle" dominantBaseline="central" style={{ fontSize: 18, fontWeight: 600, fill: inkOn(T.amber500), fontFamily: T.font, pointerEvents: "none" }}>{i.text}</text></g>;
      if (i.k === "txt") return <g key={i.id} {...grab}><text x={i.x} y={i.y} textAnchor="middle" dominantBaseline="central" style={{ fontSize: 18, fill: T.ink700, fontFamily: T.font, textDecoration: on ? "underline" : "none" }}>{i.text}</text></g>;
      return <g key={i.id} {...grab}><rect x={i.x - BOX_W / 2} y={i.y - BOX_H / 2} width={BOX_W} height={BOX_H} rx="10" fill={T.card} stroke={on ? T.ink900 : T.ink300} strokeWidth={on ? 3 : 1.5} />
        <text x={i.x} y={i.y} textAnchor="middle" dominantBaseline="central" style={{ fontSize: 18, fontWeight: 600, fill: T.ink900, fontFamily: T.font, pointerEvents: "none" }}>{i.text}</text></g>; })}
  </>;
}
const frame = () => ({ position: "relative", borderRadius: 12, boxShadow: "0 0 0 1px " + T.line, background: T.surface, overflow: "hidden" });
export function SchemaView({ x, book, bookApi }) {
  const bg = useImg(x.bg, book, bookApi);
  return <figure style={{ margin: "14px 0 16px", maxWidth: 820 }}>
    <div style={frame()}>
      {bg && <img src={bg} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />}
      <svg viewBox={"0 0 " + SCH_W + " " + SCH_H} width="100%" role="img" aria-label={"Schéma : " + (x.items || []).map(i => i.text).join(", ")} style={{ display: "block", position: "relative" }}><Shapes x={x} /></svg>
    </div>
  </figure>;
}
export function SchemaEdit({ x, set, book, bookApi, onBg, bgUrl }) {
  const svg = useRef(null), drag = useRef(null), [sel, setSel] = useState(null), [link, setLink] = useState(null); // link : null = pas de liaison, "" = choisir le premier, id = choisir le second
  const loaded = useImg(x.bg, book, bookApi), bg = bgUrl || loaded;
  const pt = e => { const s = svg.current, p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = s.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
  const onDown = (e, i) => { if (link != null) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const p = pt(e); drag.current = { id: i.id, dx: p.x - i.x, dy: p.y - i.y, moved: false }; setSel(i.id); };
  const onMove = e => { const d = drag.current; if (!d) return; const p = pt(e); d.moved = true; set(y => schMove(y, d.id, p.x - d.dx, p.y - d.dy)); };
  const onUp = () => { drag.current = null; };
  const pick = id => { if (link == null) { setSel(id); return; } if (link === "") { setLink(id); return; } set(y => schLink(y, link, id)); setLink(null); setSel(null); };
  const add = k => { const r = schAdd(x, k); set(() => r.x); setSel(r.id); setLink(null); };
  const cur = (x.items || []).find(i => i.id === sel);
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <div role="toolbar" aria-label="Outils du schéma" style={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", padding: 3, borderRadius: 8, boxShadow: "inset 0 0 0 1px " + T.line, background: T.card, alignSelf: "flex-start" }}>
      <button type="button" style={tb(false)} onClick={() => add("box")}>+ Boîte</button>
      <button type="button" style={tb(false)} onClick={() => add("tag")}>+ Repère</button>
      <button type="button" style={tb(false)} onClick={() => add("txt")}>+ Texte</button>
      <button type="button" style={tb(link != null)} aria-pressed={link != null} onClick={() => { setLink(link == null ? "" : null); setSel(null); }}>Relier deux éléments</button>
      <button type="button" style={tb(false)} onClick={onBg}>{x.bg ? "Changer la photo de fond" : "Photo de fond"}</button>
      {x.bg && <button type="button" style={tb(false)} onClick={() => set(y => { const { bg: _, ...rest } = y; return rest; })}>Retirer la photo</button>}
    </div>
    <div style={frame()} onClick={() => { if (link == null) setSel(null); }}>
      {bg && <img src={bg} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.85, pointerEvents: "none" }} />}
      <svg ref={svg} viewBox={"0 0 " + SCH_W + " " + SCH_H} width="100%" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-label="Schéma à modifier : glissez les éléments" style={{ display: "block", position: "relative", userSelect: "none" }}>
        <Shapes x={x} sel={sel} link={link || null} onDown={onDown} onPick={pick} /></svg>
    </div>
    <div role="status" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minHeight: 34, fontSize: FZ.xs, color: T.ink500 }}>
      {link != null ? (link === "" ? "Cliquez le premier élément, puis le second : une flèche les relie (une deuxième fois la retire)" : "Cliquez maintenant le second élément")
        : cur ? <><label style={{ display: "flex", alignItems: "center", gap: 6 }}>Texte<input value={cur.text} onChange={e => { const v = e.target.value; set(y => schText(y, cur.id, v)); }} aria-label="Texte de l'élément" style={inp()} /></label>
          <button type="button" style={{ ...tb(false), color: T.red600 }} onClick={() => { set(y => schDel(y, cur.id)); setSel(null); }}>Supprimer l'élément</button></>
        : "Glissez les éléments ; cliquez un élément pour changer son texte"}
    </div>
  </div>;
}
