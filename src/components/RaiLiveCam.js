// v767 (demandé : « je veux rajouter la possibilité de prendre des photos en live pour remplir la RAI ») : photos en direct.
// La caméra reste ouverte ; le point à photographier est écrit en haut (plaque d'un composant ou constat d'une inspection) ;
// chaque déclenchement range la photo sur ce point (même envoi que « Prendre la photo » : step « rai », ref = id du point), puis
// passe au point suivant sans photo (réglable). Clavier : Espace ou Entrée = photo, ← → = point, Échap = fermer.
// Sans caméra (refusée, absente) : « Choisir une photo » ouvre l'appareil photo du téléphone ou un fichier, sur le même point.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZF, btn } from "../theme";
import { NavIcon } from "./SharedUI";

const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

// points : [{ id, label, shot, group, n }] (n = photos déjà prises) ; start : id du premier point ; onShot(point, blob) → true si enregistrée
export default function RaiLiveCam({ pj, points, start, onShot, onClose }) {
  const vid = useRef(null), streamRef = useRef(null), fileRef = useRef(null), boxRef = useRef(null);
  const [i, setI] = useState(() => Math.max(0, points.findIndex(p => p.id === start)));
  const [err, setErr] = useState(""), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [flash, setFlash] = useState(0);
  const [taken, setTaken] = useState({}), [auto, setAuto] = useState(true), [last, setLast] = useState(null);
  const p = points[i] || null, nOf = x => (x ? (x.n || 0) + (taken[x.id] || 0) : 0);
  const done = points.filter(x => nOf(x) > 0).length;

  useEffect(() => { let off = false;
    (async () => { try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("absent");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      if (off) { s.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = s; if (vid.current) { vid.current.srcObject = s; await vid.current.play().catch(() => {}); } setReady(true);
    } catch (e) { setErr(e && e.name === "NotAllowedError" ? "L'accès à la caméra est refusé : autorisez-le dans le navigateur, ou choisissez une photo" : "Aucune caméra disponible sur cet appareil : choisissez une photo"); } })();
    return () => { off = true; if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; };
  }, []);
  useEffect(() => { if (boxRef.current) boxRef.current.focus(); }, []);
  useEffect(() => { if (!last) return undefined; const t = setTimeout(() => URL.revokeObjectURL(last), 6000); return () => clearTimeout(t); }, [last]);

  const keep = async blob => {
    if (!p || !blob) return; setBusy(true);
    const ok = await onShot(p, blob); setBusy(false);
    if (!ok) { setErr("La photo n'a pas été enregistrée : réessayez"); return; }
    setErr(""); setTaken(o => ({ ...o, [p.id]: (o[p.id] || 0) + 1 })); setLast(URL.createObjectURL(blob));
    if (auto && i < points.length - 1) setI(k => { for (let j = k + 1; j < points.length; j++) if (!nOf(points[j]) && points[j].id !== p.id) return j; return k; });
  };
  const keepOne = async blob => { if (!p || !blob) return; setBusy(true); const ok = await onShot(p, blob); setBusy(false);
    if (!ok) { setErr("La photo n'a pas été enregistrée : réessayez"); return; } setErr(""); setTaken(o => ({ ...o, [p.id]: (o[p.id] || 0) + 1 })); };
  const shoot = () => {
    const v = vid.current; if (busy || !v || !ready || !v.videoWidth) return;
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
    if (!calm()) setFlash(n => n + 1);
    c.toBlob(b => keep(b), "image/jpeg", 0.9);
  };
  const onKey = e => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
    else if ((e.key === " " || e.key === "Enter") && e.target === boxRef.current) { e.preventDefault(); shoot(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); setI(k => Math.min(points.length - 1, k + 1)); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setI(k => Math.max(0, k - 1)); }
  };
  const one = points.length === 1; // v768 : ouverte depuis la photo d'un élément — on reste sur lui (« Encore une » ou « Terminé »)
  const nav = { ...btn("ghost", "sm"), color: T.onFill, minWidth: 44, minHeight: 44, justifyContent: "center" };
  const ink = T.navy900; // fond du viseur : le jeton sombre du menu, sombre en clair comme en sombre

  return createPortal(<div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Photos en direct de la RAI " + pj} onKeyDown={onKey}
    style={{ position: "fixed", inset: 0, zIndex: 10050, background: ink, color: T.onFill, display: "flex", flexDirection: "column", fontFamily: T.font, outline: "none" }}>
    <style>{"@keyframes raiFlash{0%{opacity:.85}100%{opacity:0}}"}</style>
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", flexWrap: "wrap" }}>
      {!one && <button type="button" onClick={() => setI(k => Math.max(0, k - 1))} disabled={i === 0} aria-label="Point précédent" style={nav}>◀</button>}
      <div style={{ flex: 1, minWidth: 0 }} aria-live="polite">
        <div style={{ fontSize: FZF.xs, opacity: 0.75 }}>{p ? p.group + (one ? "" : " · point " + (i + 1) + " sur " + points.length) : ""}</div>
        <div style={{ fontSize: FZF.md, fontWeight: 600, lineHeight: 1.25 }}>{p ? p.shot : "Aucun point"}</div>
        <div style={{ fontSize: FZF.xs, opacity: 0.75 }}>{p && nOf(p) ? "✓ " + nOf(p) + " photo" + (nOf(p) > 1 ? "s" : "") + (one ? " · encore une, ou Terminé" : " sur ce point") : "Pas encore de photo"}</div>
      </div>
      {!one && <button type="button" onClick={() => setI(k => Math.min(points.length - 1, k + 1))} disabled={i >= points.length - 1} aria-label="Point suivant" style={nav}>▶</button>}
      <button type="button" onClick={onClose} aria-label="Fermer les photos en direct" style={{ ...nav, fontSize: FZF.lg }}>✕</button>
    </div>
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <video ref={vid} playsInline muted aria-label="Image de la caméra" style={{ maxWidth: "100%", maxHeight: "100%", display: err && !ready ? "none" : "block" }} />
      {flash > 0 && <div key={flash} aria-hidden="true" style={{ position: "absolute", inset: 0, background: T.onFill, opacity: 0, animation: "raiFlash 180ms ease-out" }} />}
      {!ready && !err && <div style={{ fontSize: FZF.sm, opacity: 0.8 }}>Ouverture de la caméra…</div>}
      {err && <div role="alert" style={{ position: "absolute", left: 16, right: 16, bottom: 16, textAlign: "center", fontSize: FZF.sm, background: T.navy900, border: "1px solid " + T.onFill, borderRadius: 12, padding: "10px 12px" }}>{err}</div>}
      {last && <img src={last} alt="Dernier cliché enregistré" style={{ position: "absolute", left: 12, bottom: 12, width: 72, height: 72, objectFit: "cover", borderRadius: 8, border: "2px solid " + T.onFill }} />}
    </div>
    <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
      <button type="button" onClick={shoot} disabled={!ready || busy || !p} aria-label={p ? "Prendre la photo : " + p.shot : "Prendre la photo"}
        style={{ width: 72, height: 72, borderRadius: "50%", border: "4px solid " + T.onFill, background: busy ? "transparent" : T.onFill, boxShadow: "inset 0 0 0 3px " + T.navy900, cursor: ready && !busy ? "pointer" : "default", flexShrink: 0, opacity: ready ? 1 : 0.4 }} />
    </div>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px 12px", padding: "8px 16px calc(10px + env(safe-area-inset-bottom))", flexWrap: "wrap" }}>
      {one ? <span /> : <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: FZF.sm, minHeight: 44, cursor: "pointer" }}>
        <input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} style={{ width: 18, height: 18 }} />Passer ensuite au point sans photo</label>}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
        {!one && <span style={{ fontSize: FZF.sm, opacity: 0.8 }}>{done} / {points.length} points en photo</span>}
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={{ ...nav, padding: "0 10px" }}><NavIcon name="image" size={14} />Depuis la galerie</button>
        <button type="button" onClick={onClose} style={{ ...nav, padding: "0 14px", border: "1px solid " + T.onFill, borderRadius: 8, fontWeight: 600 }}>Terminé</button>
      </span>
    </div>
    {/* v858 : photos déjà prises (galerie), plusieurs à la fois, rangées sur le point affiché */}
    <input ref={fileRef} type="file" accept="image/*" multiple aria-label="Photos à ajouter depuis la galerie" style={{ display: "none" }} onChange={async e => { const L = [...(e.target.files || [])]; e.target.value = ""; for (const f of L) await keepOne(f); }} />
  </div>, document.body);
}
