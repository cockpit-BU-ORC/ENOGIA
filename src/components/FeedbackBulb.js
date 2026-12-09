// v557 (maquette v557-ampoule-retour.html, variante C choisie : « C dans le coin », « pas de couleur or ») : petite ampoule bleue
// invisible tant que la souris ne vient pas dans le coin en bas à droite (au doigt : toujours là, pâle). Elle ouvre une fenêtre
// « Un retour sur cette page » : Ça ne va pas / Bug / Idée + une phrase, envoyé dans planning/retours avec la page, le poste,
// l'heure et le type d'écran. Les retours se lisent dans Manager › Réglages › Retours (propriétaire) et dans la cloche.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, BULB_GLASS, BULB_EDGE } from "../theme";
import { NavIcon, notify } from "./SharedUI";
import { askConfirm } from "../confirm";
import { pageL } from "../pageNames";
import { AF } from "../autoFocusOk";
import { useUnsavedGuard } from "../unsavedGuard";

export const RETOUR_TYPES = [["ko", "Ça ne va pas", "warning"], ["bug", "Bug", "close"], ["idee", "Idée", "check"]];
// v557 (« mettre des couleurs : rouge, jaune et vert ») : Bug rouge, Ça ne va pas jaune, Idée vert ; choisi = aplat plein
const TONES = () => ({ ko: [T.amber100, T.amber600, T.amber500], bug: [T.red100, T.red600, T.redFill], idee: [T.emerald100, T.emerald600, T.emerald500] });
// v788 : couleur d'un type (point de la liste des retours)
export const retourInk = id => (TONES()[id] || [null, T.ink500])[1];
const screenOf = () => { try { const w = window.innerWidth; return w < 640 ? "téléphone" : w < 1100 ? "tablette" : "ordinateur"; } catch (e) { return ""; } };
const titleOf = () => { try { const h = document.querySelector("#enogia-main h1"); return (h && h.textContent.trim()) || ""; } catch (e) { return ""; } };

// Ampoule en couleur (verre jaune, reflet, culot) ; v557 : « l'ampoule doit être la couleur de base » (le « pas d'or » visait l'icône d'onglet)
export function BulbIcon({ size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 3a9.5 9.5 0 0 0-5.6 17.2c.9.7 1.4 1.6 1.4 2.6V24h8.4v-1.2c0-1 .5-1.9 1.4-2.6A9.5 9.5 0 0 0 16 3Z" fill={BULB_GLASS} stroke={BULB_EDGE} strokeWidth="1.2" />
    <path d="M12.5 8.6a5 5 0 0 1 3-1.8" stroke={T.onFill} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M13.4 13.5 16 17l2.6-3.5" stroke={BULB_EDGE} strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="11.8" y="24" width="8.4" height="2.4" rx="1" fill={T.ink700} /><rect x="12.8" y="26.6" width="6.4" height="2.2" rx="1" fill={T.ink700} /></svg>;
}

function RetourDialog({ page, onSend, onClose }) {
  const [type, setType] = useState("idee"), [txt, setTxt] = useState(""), [busy, setBusy] = useState(false);
  const dirty = !!txt.trim(); useUnsavedGuard(dirty);
  const close = async () => { if (dirty && !(await askConfirm({ title: "Fermer sans envoyer ?", message: "Ce que vous avez écrit sera perdu.", confirmLabel: "Fermer", danger: true }))) return; onClose(); };
  const send = async () => { if (!dirty || busy) return; setBusy(true); const ok = await onSend({ type, t: txt.trim(), page: page.view, pageT: page.title, screen: screenOf() }); setBusy(false);
    if (ok) { notify("Merci, votre retour est envoyé"); onClose(); } };
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) close(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1300, background: "rgba(8,12,28,.24)", display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label="Un retour sur cette page" className="enogia-modal-pop" style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(360px, 100%)", padding: 16, display: "flex", flexDirection: "column", gap: 12, fontFamily: T.font, color: T.ink900, transformOrigin: "bottom right" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><BulbIcon size={20} /><h2 style={{ margin: 0, flex: 1, fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.md }}>Un retour sur cette page</h2>
        <button type="button" onClick={close} aria-label="Fermer" style={{ ...btn("ghost", "sm"), width: 34, padding: 0 }}><NavIcon name="close" size={16} /></button></div>
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: -8 }}>Page : {page.title || pageL(page.view)}</div>
      <div role="group" aria-label="Type de retour" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
        {RETOUR_TYPES.map(([id, l, ic]) => { const [bg, ink] = TONES()[id], on = type === id; return <button key={id} type="button" aria-pressed={on} onClick={() => setType(id)} className="e-hov"
          style={{ border: "2px solid " + (on ? ink : "transparent"), borderRadius: 10, cursor: "pointer", font: "inherit", fontSize: 13, fontWeight: on ? 600 : 500, background: bg, color: on ? T.ink900 : T.ink700, /* v788 : choix = liseré, plus d aplat plein */ display: "flex", flexDirection: "column", gap: 4, alignItems: "center", padding: "10px 6px", transition: "background var(--e-dur-in) var(--e-ease), color var(--e-dur-in) var(--e-ease)" }}><NavIcon name={ic} size={16} />{l}</button>; })}
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Qu'est-ce qui se passe ?
        <textarea autoFocus={AF} value={txt} onChange={e => setTxt(e.target.value)} placeholder="Une phrase suffit" rows={4}
          style={{ font: "inherit", fontSize: FZ.sm, color: T.ink900, background: T.card, border: "1px solid " + T.fieldLine, borderRadius: 12, padding: 10, resize: "vertical" }} /></label>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={close} style={btn("ghost", "sm")}>Annuler</button>
        <button type="button" onClick={send} disabled={!dirty || busy} title={dirty ? undefined : "Écrivez d'abord une phrase"} style={btn("pri", "sm")}>Envoyer</button></div>
    </div></div>, document.body);
}

// view = page ouverte ; onSend(retour) → Promise<bool>
export default function FeedbackBulb({ view, onSend }) {
  const [open, setOpen] = useState(null), [near, setNear] = useState(false);
  // la souris dans le coin (160 × 130 px) fait apparaître l'ampoule ; écoute passive, rien ne bloque les clics de la page
  useEffect(() => { let raf = 0, x = 0, y = 0; const tick = () => { raf = 0; setNear(x > window.innerWidth - 160 && y > window.innerHeight - 130); };
    const mv = e => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener("mousemove", mv, { passive: true }); return () => { window.removeEventListener("mousemove", mv); if (raf) cancelAnimationFrame(raf); }; }, []);
  return <>
    <button type="button" className={"e-fb-btn" + (near || open ? " on" : "")} aria-label="Faire un retour sur cette page" title="Un retour sur cette page ?" style={{ background: T.card }} onClick={() => setOpen({ view, title: titleOf() })}><BulbIcon /></button>
    {open && <RetourDialog page={open} onSend={onSend} onClose={() => setOpen(null)} />}
  </>;
}
