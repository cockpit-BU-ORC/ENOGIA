// v765 (maquette v765-production-orc) : menu ⋯ des actions rares de Production ORC (règle V758) — fichier du kit : React, theme, NavIcon
// seulement, sans `document` (un voile transparent ferme le menu au clic dehors, Échap au clavier).
// items : { label, onClick, icon, hint, disabled, danger } (une valeur fausse est ignorée).
import React, { useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";

export function OrcMore({ items, label = "Autres actions" }) {
  const [open, setOpen] = useState(false), L = items.filter(Boolean);
  const stop = e => e.stopPropagation();
  return <div style={{ position: "relative" }} onClick={stop} onPointerDown={stop} onKeyDown={e => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); } }}>
    <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(o => !o)}
      style={{ border: "none", background: "transparent", color: T.ink700, borderRadius: 8, minHeight: 32, minWidth: 32, padding: "0 8px", fontFamily: T.font, fontSize: FZF.md, letterSpacing: 1, cursor: "pointer" }}>⋯</button>
    {open && <>
      <div aria-hidden="true" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 39 }} />
      <div role="menu" aria-label={label} style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 40, minWidth: 240, background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: 6, display: "flex", flexDirection: "column" }}>
        {L.map(it => <button key={it.label} type="button" role="menuitem" disabled={it.disabled} title={it.hint} onClick={() => { setOpen(false); it.onClick(); }} className="e-hov"
          style={{ "--e-hov-bg": T.surface, border: "none", background: "transparent", textAlign: "left", borderRadius: 8, minHeight: 36, padding: "0 10px", fontFamily: T.font, fontSize: FZF.sm, color: it.disabled ? T.ink500 : it.danger ? T.red600 : T.ink900, cursor: it.disabled ? "default" : "pointer", display: "flex", alignItems: "center", gap: 8 }}>
          {it.icon && <NavIcon name={it.icon} size={14} />}{it.label}</button>)}
      </div></>}
  </div>;
}
