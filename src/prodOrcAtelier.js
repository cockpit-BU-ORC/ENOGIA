// v584 — service du Cockpit pour la page Production ORC : affiche l'atelier 3D (public/orc-atelier.html, fabriqué par
// scripts/orc-atelier-build.js) dans un cadre, lui envoie l'état en direct et reçoit ses demandes (ouvrir une checklist, voir les photos).
// Messages limités à la même origine et au cadre lui-même ; les valeurs reçues sont recopiées (identifiants en texte) avant tout usage.
// Écran TV : cadre plein écran, visite guidée (?tv=1), Échap ou « Quitter » pour revenir.
import React, { useEffect, useRef } from "react";
import { T, FZF } from "./theme";
import { NavIcon } from "./components/SharedUI";

export default function Atelier3D({ state, onOpen, onPhotos, tv, onClose }) {
  const frame = useRef(null), last = useRef(state), cb = useRef({ onOpen, onPhotos }); last.current = state; cb.current = { onOpen, onPhotos };
  const send = () => { const w = frame.current && frame.current.contentWindow; if (w) w.postMessage(last.current, window.location.origin); };
  useEffect(() => { const on = e => { if (e.origin !== window.location.origin || !frame.current || e.source !== frame.current.contentWindow) return; const d = e.data || {};
      if (d.type === "enogia-ready") send();
      else if (d.type === "enogia-open" && d.id != null) cb.current.onOpen(String(d.id));
      else if (d.type === "enogia-photos" && Array.isArray(d.ids)) cb.current.onPhotos(d.ids.slice(0, 20).map(String), String(d.title || "Photos").slice(0, 120)); };
    window.addEventListener("message", on); return () => window.removeEventListener("message", on); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { send(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!tv) return undefined; const box = frame.current && frame.current.parentElement;
    try { if (box && box.requestFullscreen) box.requestFullscreen().catch(() => {}); } catch (e) { /* plein écran refusé */ }
    const k = e => { if (e.key === "Escape") onClose && onClose(); }; window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* déjà sorti */ } }; }, [tv, onClose]);
  const src = (process.env.PUBLIC_URL || "") + "/orc-atelier.html" + (tv ? "?tv=1" : "");
  return <div role={tv ? "dialog" : undefined} aria-modal={tv ? "true" : undefined} aria-label={tv ? "Atelier 3D — écran TV" : undefined}
    style={tv ? { position: "fixed", inset: 0, zIndex: 85, background: T.surface } : { position: "relative", height: "min(78dvh, 820px)", minHeight: 420, borderRadius: 20, overflow: "hidden", boxShadow: T.shadowCard }}>
    <iframe ref={frame} src={src} title="Atelier ORC en 3D" onLoad={send} allow="fullscreen" style={{ border: "none", width: "100%", height: "100%", display: "block" }} />
    {tv && <button type="button" onClick={onClose} style={{ position: "absolute", top: 12, right: 12, zIndex: 2, border: "1px solid " + T.line, background: T.card, color: T.ink900, borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}><NavIcon name="close" size={14} />Quitter l'écran TV</button>}
  </div>;
}
