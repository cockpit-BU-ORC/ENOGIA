// v459 : bouton « Vues » de la Liste (barre d'outils) — dit combien de filtres sont actifs, les remet à zéro, enregistre l'affichage
// en cours sous un nom et le rappelle. Les vues sont sur le poste (enogia_list_views). Modèle : src/listViews.js.
import React, { useEffect, useRef, useState } from "react";
import { glassPanel, T, FZ, btn } from "../theme";
import { BarTools, IconBtn, notify, useCloseOnSignal, closeAllMenus } from "./SharedUI";
import { snapOf, setsOf, sameSnap, activeFilters, DEFAULT_SNAP, loadViews, saveViews, addView, removeView } from "../listViews";

export function ListViews({ filters, apply }) {
  const [open, setOpen] = useState(false), [views, setViews] = useState(loadViews), [name, setName] = useState(""), box = useRef(null);
  useCloseOnSignal(setOpen);
  useEffect(() => { if (!open) return undefined; const out = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); }, esc = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out); window.addEventListener("keydown", esc); return () => { document.removeEventListener("mousedown", out); window.removeEventListener("keydown", esc); }; }, [open]);
  const snap = snapOf(filters), act = activeFilters(snap), put = L => { setViews(L); saveViews(L); };
  const use = s => { const before = snap; apply(setsOf(s)); setOpen(false); notify("Vue appliquée", "ok", { label: "Annuler", onClick: () => apply(setsOf(before)) }); };
  const save = () => { const n = name.trim(); if (!n) return; put(addView(views, n, snap)); setName(""); notify("Vue « " + n + " » enregistrée", "ok"); };
  const drop = v => { const before = views; put(removeView(views, v.name)); notify("Vue « " + v.name + " » supprimée", "ok", { label: "Annuler", onClick: () => put(before) }); };
  const line = { display: "flex", alignItems: "center", gap: 6, minHeight: 34, borderTop: "1px solid " + T.line };
  return <BarTools><div ref={box} style={{ position: "relative" }}>
    <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => { if (!open) closeAllMenus(); setOpen(o => !o); }}
      style={{ ...btn("sec", "sm"), ...(act.length ? { background: T.teal100, color: T.teal600, borderColor: T.teal500 } : {}) }}>Vues{act.length ? " · " + act.length + " filtre" + (act.length > 1 ? "s" : "") : ""}</button>
    {open && <div role="dialog" aria-label="Vues de la Liste" className="enogia-menu e-views-pop" style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 60, width: "min(320px, calc(100vw - 32px))", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowFloat, padding: 12, display: "flex", flexDirection: "column", gap: 8, fontFamily: T.font }}>
      <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{act.length ? "Filtres actifs : " + act.join(", ") : "Aucun filtre : c'est l'affichage de départ"}</div>
      {act.length > 0 && <button type="button" onClick={() => use(DEFAULT_SNAP)} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>Réinitialiser les filtres</button>}
      <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginTop: 4 }}>Mes vues</div>
      {views.length === 0 && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Réglez vos filtres, donnez un nom, et retrouvez cet affichage d'un clic</div>}
      {views.map(v => <div key={v.name} style={line}>
        <button type="button" onClick={() => use(v.snap)} aria-pressed={sameSnap(v.snap, snap)} style={{ ...btn("ghost", "sm"), flex: 1, minWidth: 0, justifyContent: "flex-start", fontWeight: sameSnap(v.snap, snap) ? 600 : 500, overflow: "hidden", textOverflow: "ellipsis" }}>{sameSnap(v.snap, snap) ? "✓ " : ""}{v.name}</button>
        <IconBtn icon="close" label={"Supprimer la vue " + v.name} size={28} onClick={() => drop(v)} /></div>)}
      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
        <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") save(); }} maxLength={40} placeholder="Nom de la vue" aria-label="Nom de la vue à enregistrer"
          style={{ flex: 1, minWidth: 0, minHeight: 30, padding: "0 8px", borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm }} />
        <button type="button" onClick={save} disabled={!name.trim()} title={name.trim() ? undefined : "Donnez d'abord un nom à la vue"} style={{ ...btn("pri", "sm"), ...(name.trim() ? {} : { opacity: .45, cursor: "not-allowed" }) }}>Enregistrer</button>
      </div>
    </div>}
  </div></BarTools>;
}
