// v518 (« quand je clique sur un bouton dans le passport, ça doit m'ouvrir la page en pop-up (page originelle) ») : une page du site
// (Achats, Turbines, Tests, SAV, planning, fiche projet…) ouverte dans une grande fenêtre par-dessus la page en cours. On y travaille
// comme dans la page ; « Ouvrir la page » y va pour de bon, ×, Échap ou un clic à côté referment.
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel } from "../theme";
import { PjPlate } from "../pjMeta";
import { IconBtn } from "./SharedUI";
import { AF } from "../autoFocusOk";

export function PagePop({ title, pj, onClose, onFull, children }) {
  const back = useRef(null);
  useEffect(() => { back.current = document.activeElement; const ov = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ov; try { if (back.current && back.current.focus) back.current.focus(); } catch (e) { /* rien */ } }; }, []);
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    onKeyDown={e => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".e-pagepop [aria-modal='true']")) { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(8,12,28,.28)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={title + (pj ? " · " + pj : "")} className="e-pagepop"
      style={{ ...glassPanel(), border: "none", borderRadius: 20, width: "min(1560px, 100%)", height: "min(94dvh, 100%)", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: T.shadowLg, fontFamily: T.font, color: T.ink900 }}>
      <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px 10px 18px", flexShrink: 0 }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.lg }}>{title}</b>{pj && <PjPlate pj={pj} />}
        <span style={{ flex: 1 }} />
        {onFull && <button type="button" onClick={onFull} style={btn("sec", "sm")}>Ouvrir la page</button>}
        <IconBtn icon="close" label="Fermer" onClick={onClose} autoFocus={AF} />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.surface, borderRadius: "16px 16px 20px 20px", margin: "0 6px 6px", padding: "14px 16px" }}>{children}</div>
    </div>
  </div>, document.body);
}
