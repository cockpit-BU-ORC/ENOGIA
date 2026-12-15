// v741 (maquette maquettes-design/v743-livret-debug.html validée : « Go pour le code ») — pièces communes du livret de configuration et des
// checklists de Tests (debug, tests) : couleur d'une famille, frise des familles (un segment par étape ou contrôle), anneau d'avancement,
// parcours Livret › Debug › Tests › Signature, carte « famille terminée » et écran de fin avec passage automatique à la suite.
import React, { useEffect, useRef, useState } from "react";
import { T, FZF as FZ, CAT_PALETTE, inkOn } from "../theme";

// le rouge de la palette est retiré : il veut dire « problème » (NOK) dans ces vues
const FAM = CAT_PALETTE.filter(c => c.toUpperCase() !== "#E15759");
export const famColor = i => FAM[((i % FAM.length) + FAM.length) % FAM.length];
const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// groups = [{ id, title, color, cells: [{ id, st: "ok" | "bad" | "" }] }] ; cur = id de la cellule ouverte ; canGo(id) = cellule atteignable
export function Frise({ groups, cur, onPick, canGo = () => true, label }) {
  return <div className="e-frise" role="list" aria-label={label || "Frise"} style={{ display: "flex", gap: 10, minWidth: 0 }}>
    {groups.map((g, gi) => { const total = g.cells.length || 1;
      return <div key={g.id} role="listitem" style={{ flex: total + " 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{gi + 1} · {g.title}</span>
        <div style={{ display: "flex", gap: 2, height: 10, alignItems: "center" }}>
          {g.cells.length ? g.cells.map(c => { const on = c.id === cur, ok = canGo(c.id);
            return <button key={c.id} type="button" disabled={!ok} onClick={() => onPick(c.id)} title={ok ? c.title : "Validez les étapes précédentes d'abord"} aria-label={(c.title || "") + (c.st === "ok" ? ", fait" : c.st === "bad" ? ", problème" : "")} aria-current={on ? "step" : undefined}
              className={"e-frise-cell" + (on ? " on" : "")} data-hit="1" style={{ "--hx": "0px" /* v868 : zone de clic de 24 px (40 au doigt) au-dessus et au-dessous du trait, --hy dans styles.css */, flex: 1, minWidth: 4, height: on ? 10 : 6, padding: 0, border: "none", borderRadius: 3, cursor: ok ? "pointer" : "not-allowed",
                background: c.st === "ok" ? g.color : c.st === "bad" ? T.red600 : T.surfaceAlt, boxShadow: on ? "0 0 0 1.5px " + T.ink900 : "none" }} />; })
            : <i style={{ flex: 1, height: 6, borderRadius: 3, background: T.surfaceAlt }} />}
        </div>
      </div>; })}
  </div>;
}

export function FlowRing({ v, max, bad, size = 96 }) {
  const r = size / 2 - 7, c = 2 * Math.PI * r, p = max ? Math.min(1, v / max) : 0;
  return <svg width={size} height={size} viewBox={"0 0 " + size + " " + size} role="img" aria-label={v + " sur " + max}>
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.surfaceAlt} strokeWidth="6" />
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bad ? T.red600 : T.emerald500} strokeWidth="6" strokeLinecap="round" strokeDasharray={c * p + " " + c} transform={"rotate(-90 " + size / 2 + " " + size / 2 + ")"} style={{ transition: "stroke-dasharray var(--e-dur-in) var(--e-ease)" }} />
    <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" style={{ fontFamily: T.fontDisplay, fontSize: size > 80 ? 20 : 14, fill: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}/{max}</text>
  </svg>;
}

// Barres par famille (panneau de droite, récapitulatif)
export function FamBars({ rows }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    {rows.map(f => <div key={f.id} style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: "4px 8px", alignItems: "center", fontSize: FZ.sm }}>
      <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: f.color }} /><span style={{ minWidth: 0, overflowWrap: "anywhere", color: T.ink900 }}>{f.title}</span>
      <span style={{ fontSize: FZ.xs, color: f.bad ? T.red600 : T.ink500, fontWeight: f.bad ? 600 : 500, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{f.bad ? f.bad + (f.badWord || " NOK") + " · " : ""}{f.d}/{f.t}</span>
      <span aria-hidden="true" style={{ gridColumn: "2 / 4", height: 4, borderRadius: 2, background: T.surfaceAlt, overflow: "hidden" }}><i className="e-flow-bar" style={{ display: "block", height: "100%", width: (f.t ? f.d / f.t * 100 : 0) + "%", background: f.color }} /></span>
    </div>)}
  </div>;
}

// Parcours des tests d'une machine : at = 0 livret, 1 debug, 2 tests, 3 signature
const FLOW = ["Livret", "Checklist de debug", "Checklist de tests", "Signature"];
export function FlowCrumb({ at, done = [] }) {
  return <ol aria-label="Parcours des tests" className="e-flow-crumb" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", alignItems: "center", gap: 4, fontSize: FZ.xs, color: T.ink500, minWidth: 0, overflow: "hidden" }}>
    {FLOW.map((l, i) => <li key={l} aria-current={i === at ? "step" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
      {i > 0 && <span aria-hidden="true" style={{ color: T.ink300 }}>›</span>}
      <span style={{ padding: "3px 8px", borderRadius: 6, background: i === at ? T.surfaceAlt : "transparent", color: i === at ? T.ink900 : done[i] ? T.emerald600 : T.ink500, fontWeight: i === at ? 600 : 500 }}>{done[i] && i !== at ? "✓ " : ""}{l}</span></li>)}
  </ol>;
}

// Carte « famille terminée » (1,4 s), posée au-dessus de la page ; rien si « réduire les animations »
export function FamDone({ text, sub, color, onEnd }) {
  useEffect(() => { const t = setTimeout(onEnd, calm() ? 0 : 1400); return () => clearTimeout(t); }, [onEnd]);
  if (calm()) return null;
  return <div role="status" className="e-famdone" style={{ position: "absolute", left: "50%", top: "38%", zIndex: 5, transform: "translate(-50%,-50%)", background: T.card, borderRadius: 16, boxShadow: T.shadowLg, padding: "20px 28px", textAlign: "center", pointerEvents: "none", minWidth: 220 }}>
    <span aria-hidden="true" className="e-famdone-tick" style={{ width: 40, height: 40, borderRadius: "50%", background: color, color: inkOn(color), display: "grid", placeItems: "center", margin: "0 auto 10px" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
    <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, color: T.ink900 }}>{text}</div>
    {sub && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>{sub}</div>}
  </div>;
}

// Écran de fin : sceau, phrase, barre de 3 s puis onGo() (sans barre si « réduire les animations », « Y aller maintenant » toujours là)
export function Finale({ title, sub, next, onGo, onStay, seconds = 3 }) {
  const go = useRef(onGo); go.current = onGo; const [left] = useState(seconds);
  useEffect(() => { if (!next) return undefined; const t = setTimeout(() => go.current && go.current(), seconds * 1000); return () => clearTimeout(t); }, [next, seconds]);
  return <div className="e-finale" role="status" style={{ position: "absolute", inset: 0, zIndex: 6, background: T.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, textAlign: "center", padding: 24 }}>
    <span aria-hidden="true" className="e-finale-seal" style={{ width: 84, height: 84, borderRadius: "50%", background: T.emerald600, color: inkOn(T.emerald600), display: "grid", placeItems: "center", marginBottom: 8 }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path className="e-finale-tick" d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
    <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.xxl, fontWeight: 400, color: T.ink900, lineHeight: 1.1 }}>{title}</div>
    {sub && <div style={{ fontSize: FZ.md, color: T.ink500 }}>{sub}</div>}
    {next && <>
      <div style={{ fontSize: FZ.md, color: T.ink700, marginTop: 14 }}>On passe à <b style={{ fontWeight: 600, color: T.ink900 }}>{next}</b>…</div>
      <span aria-hidden="true" style={{ width: 200, height: 4, borderRadius: 2, background: T.surfaceAlt, overflow: "hidden" }}><i className="e-finale-bar" style={{ display: "block", height: "100%", background: T.ink900, animationDuration: left + "s" }} /></span>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <button type="button" onClick={onGo} style={{ minHeight: 36, padding: "0 14px", borderRadius: 8, border: "1px solid " + T.line, background: "transparent", color: T.ink900, fontFamily: T.font, fontSize: FZ.md, fontWeight: 500, cursor: "pointer" }}>Y aller maintenant</button>
        {onStay && <button type="button" onClick={onStay} style={{ minHeight: 36, padding: "0 10px", border: "none", background: "transparent", color: T.ink500, fontFamily: T.font, fontSize: FZ.md, fontWeight: 500, cursor: "pointer" }}>Rester ici</button>}
      </div></>}
    {!next && onStay && <button type="button" onClick={onStay} style={{ marginTop: 14, minHeight: 36, padding: "0 14px", borderRadius: 8, border: "1px solid " + T.line, background: "transparent", color: T.ink900, fontFamily: T.font, fontSize: FZ.md, fontWeight: 500, cursor: "pointer" }}>Fermer</button>}
  </div>;
}

// Touche de clavier dans une aide
export const Kbd = ({ children }) => <kbd style={{ display: "inline-block", minWidth: 18, padding: "1px 5px", borderRadius: 4, boxShadow: "inset 0 0 0 1px " + T.line + ", inset 0 -1px 0 " + T.line, fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink700, textAlign: "center", background: T.card }}>{children}</kbd>;
