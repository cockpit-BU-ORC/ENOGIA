// v825 : mesure de vitesse de tout le site (propriétaire, activée par ?mesure=1, arrêtée par « Arrêter la mesure » ou ?mesure=0).
// Relève chaque gel (tâche longue > 50 ms du navigateur) avec la page ouverte et la dernière action (clic, défilement, clavier,
// ouverture de page ; sinon « données reçues ou calcul »). Rien n'est envoyé : relevé dans ce navigateur, à copier.
import React, { useEffect, useRef, useState } from "react";
import { T, FZ, btn, glassPanel } from "../theme";
import { notify } from "./SharedUI";
import { pageL } from "../pageNames";
import { SPEED_KEY, SPEED_LOG_KEY, emptySpeedLog, addFreeze, speedPages, speedTotal, speedText } from "../speedLog";

export function speedOn() {
  try {
    const q = new URLSearchParams(window.location.search).get("mesure");
    if (q === "1") localStorage.setItem(SPEED_KEY, "1"); else if (q === "0") localStorage.removeItem(SPEED_KEY);
    return localStorage.getItem(SPEED_KEY) === "1";
  } catch (e) { return false; }
}
const readLog = () => { try { const j = JSON.parse(localStorage.getItem(SPEED_LOG_KEY) || "null"); return j && j.pages ? j : emptySpeedLog(); } catch (e) { return emptySpeedLog(); } };
const labelOf = el => { try { const b = el && el.closest && el.closest("button, a, [role=button], [role=tab], label, th, td"); const t = b && (b.getAttribute("aria-label") || b.textContent || "").trim().replace(/\s+/g, " "); return t ? " sur « " + t.slice(0, 40) + " »" : ""; } catch (e) { return ""; } };
const sec = ms => (ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " s";

export default function SpeedProbe({ view, onStop, open0 = false }) {
  const log = useRef(readLog()), viewRef = useRef(view), act = useRef({ t: 0, a: "" }), [tick, setTick] = useState(0), [open, setOpen] = useState(open0);
  useEffect(() => { viewRef.current = view; act.current = { t: performance.now(), a: "ouverture de la page" }; }, [view]);
  useEffect(() => {
    const mark = a => { act.current = { t: performance.now(), a }; };
    const onDown = e => mark("clic" + labelOf(e.target)), onKey = e => mark("clavier (" + e.key + ")");
    let lastS = 0; const onScroll = () => { const t = performance.now(); if (t - lastS > 200) { lastS = t; mark("défilement"); } else act.current.t = t; };
    window.addEventListener("pointerdown", onDown, true); window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true); window.addEventListener("wheel", onScroll, { capture: true, passive: true });
    let obs = null, saveT = 0;
    const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(SPEED_LOG_KEY, JSON.stringify(log.current)); } catch (e) { /* stockage plein */ } setTick(k => k + 1); }, 1000); };
    try {
      obs = new PerformanceObserver(l => l.getEntries().forEach(e => {
        const a = act.current, recent = e.startTime - a.t < 1500 && e.startTime >= a.t - 50;
        addFreeze(log.current, { page: pageL(viewRef.current) || "Accueil", act: recent ? a.a : "données reçues ou calcul", ms: Math.round(e.duration), at: Date.now() });
        save(); }));
      obs.observe({ type: "longtask", buffered: false });
    } catch (e) { obs = null; /* navigateur sans relevé des tâches longues (Safari, Firefox) */ }
    return () => { if (obs) obs.disconnect(); clearTimeout(saveT); window.removeEventListener("pointerdown", onDown, true); window.removeEventListener("keydown", onKey, true); window.removeEventListener("scroll", onScroll, true); window.removeEventListener("wheel", onScroll, { capture: true }); };
  }, []);
  const tot = speedTotal(log.current), pages = speedPages(log.current).slice(0, 6);
  const copy = async () => { try { await navigator.clipboard.writeText(speedText(log.current, Date.now(), navigator.userAgent)); notify("Relevé copié : collez-le dans la conversation avec Claude"); } catch (e) { notify("Copie impossible : sélectionnez le texte à la main"); } };
  const reset = () => { log.current = emptySpeedLog(); try { localStorage.removeItem(SPEED_LOG_KEY); } catch (e) { /* rien */ } setTick(k => k + 1); };
  void tick;
  return <div style={{ position: "fixed", right: 64, bottom: "calc(var(--e-bottom-safe, 0px) + 12px)", zIndex: 900, fontFamily: T.font, color: T.ink900 }}>
    {open && <div role="dialog" aria-label="Mesure de vitesse" style={{ ...glassPanel(), position: "absolute", right: 0, bottom: 44, width: 340, maxWidth: "calc(100vw - 80px)", maxHeight: "70dvh", overflowY: "auto", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: FZ.md, fontWeight: 600 }}>Mesure de vitesse</div>
      <div style={{ fontSize: FZ.sm, color: T.ink700 }}>Utilisez le site normalement. Chaque gel de plus de 50 ms est noté avec la page et l'action. Rien n'est envoyé.</div>
      {pages.length ? <table style={{ borderCollapse: "collapse", fontSize: FZ.sm, fontVariantNumeric: "tabular-nums" }}><tbody>
        {pages.map(p => <tr key={p.page} style={{ borderTop: "1px solid " + T.line }}><td style={{ padding: "6px 0" }}>{p.page}</td><td style={{ padding: "6px 0 6px 8px", textAlign: "right", color: T.ink700, whiteSpace: "nowrap" }}>{p.n} · {sec(p.ms)}</td></tr>)}
      </tbody></table> : <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun gel pour l'instant</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={copy} style={btn("pri", "sm")}>Copier le relevé</button>
        <button type="button" onClick={reset} style={btn("ghost", "sm")}>Remettre à zéro</button>
        <button type="button" onClick={onStop} style={btn("ghost", "sm")}>Arrêter la mesure</button>
      </div>
    </div>}
    <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} title="Mesure de vitesse du site (vous seul)"
      style={{ ...btn("sec", "sm"), background: T.card, minHeight: 32 }}>Mesure · {tot.n} gel{tot.n > 1 ? "s" : ""} · {sec(tot.ms)}</button>
  </div>;
}
