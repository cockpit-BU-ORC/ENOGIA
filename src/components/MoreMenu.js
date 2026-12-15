// v758 (audit Tests, maquette v758 validée) : menu ⋯ des actions rares d'une page (rétablir un modèle, importer…) — un bouton ⋯
// sans cadre, un menu à fond plein (glassPanel, rayon 16, V513 / V728), lignes de texte au fond pâle au survol (V724) ; Échap et un
// clic dehors le ferment, le focus revient sur ⋯. items = [{ label, onClick, danger, disabled, hint }]
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZF as FZ, glassPanel } from "../theme";
import { isPhone } from "../useIsPhone";

export function MoreMenu({ items, label = "Autres actions", align = "right" }) {
  const [open, setOpen] = useState(false), box = useRef(null), menuRef = useRef(null), btnRef = useRef(null), [flip, setFlip] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const down = e => { if (box.current && !box.current.contains(e.target) && !(menuRef.current && menuRef.current.contains(e.target))) setOpen(false); };
    const key = e => { if (e.key === "Escape") { setOpen(false); if (btnRef.current) btnRef.current.focus(); } };
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key);
    const first = menuRef.current && menuRef.current.querySelector("[role=menuitem]:not([disabled])"); if (first) first.focus();
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const list = (items || []).filter(Boolean), phone = isPhone(); // v865 : au téléphone, le menu se pose en bas de l'écran (règle V853), hors de la carte qui le couperait
  if (!list.length) return null;
  const menu = <div ref={menuRef} role="menu" aria-label={label} style={phone ? { position: "fixed", left: 8, right: 8, bottom: "calc(var(--e-bottom-safe, 0px) + 8px)", zIndex: 3100, maxHeight: "70dvh", overflowY: "auto", boxSizing: "border-box", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: 6, display: "flex", flexDirection: "column" } : { position: "absolute", top: "calc(100% + 4px)", [(align === "left") !== flip ? "left" : "right"]: 0 /* v831 : le menu s'ouvre du côté où il a la place (bouton passé à gauche quand la barre va à la ligne) */, zIndex: 60, minWidth: 220, maxWidth: "min(320px, 90vw)", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: 6, display: "flex", flexDirection: "column" }}>
        {list.map((it, i) => <button key={i} type="button" role="menuitem" disabled={it.disabled} title={it.hint} className="e-hov"
          onClick={() => { setOpen(false); if (btnRef.current) btnRef.current.focus(); it.onClick(); }}
          style={{ border: "none", background: "transparent", textAlign: "left", borderRadius: 10, padding: "8px 10px", minHeight: 36, cursor: it.disabled ? "default" : "pointer", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 500, color: it.disabled ? T.ink300 : it.danger ? T.red600 : T.ink900 }}>{it.label}</button>)}
      </div>;
  return (<span ref={box} style={{ position: "relative", display: "inline-flex" }}>
    <button ref={btnRef} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => { const r = btnRef.current && btnRef.current.getBoundingClientRect(); setFlip(!!r && (align === "left" ? r.left + 240 > window.innerWidth : r.right < 240)); setOpen(o => !o); }} className="e-hov"
      style={{ border: "none", background: "transparent", color: T.ink700, borderRadius: 8, minWidth: 32, minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: 18, lineHeight: 1, padding: "0 6px" }}>⋯</button>
    {open && (phone ? createPortal(menu, document.body) : menu)}
  </span>);
}
