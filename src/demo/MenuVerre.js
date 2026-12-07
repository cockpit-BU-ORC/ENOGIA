// v471 (demandé : « tu peux me faire la maquette pour me rendre compte de l'impact ? ») : page de galerie qui montre le menu du site
// au-dessus d'une vraie page, dans ses deux aspects — le panneau flottant en verre de la V470 et le panneau plein d'avant.
// C'est une copie d'aspect du menu d'App.js (mêmes classes CSS, mêmes jetons navTokens) : le vrai menu ne vit que dans le site.
import React, { useRef, useState } from "react";
import { T, FZ, navTokens } from "../theme";
import { NavIcon, Segmented, Hl } from "../components/SharedUI";
import { SITE_NAME, SITE_SCOPE } from "../siteName";

const TREE = [["", [["home", "Accueil"]]],
  ["Opérations", [["navPlanning", "Planning", ["Liste", "Gantt", "Calendrier", "Modifications"]], ["navTests", "Tests"], ["navTurbines", "Turbines"], ["navSav", "SAV / MES", ["Tickets", "Interventions", "Planning des équipes", "Disponibilités", "Parc", "KPI", "Compétences"]], ["comments", "Commentaires"], ["navDemandes", "Demandes", null, 3]]],
  ["Pilotage", [["navProjets", "Projets"], ["passport", "Passeport ORC"], ["euro", "Finance"], ["wrench", "CoTech", null, 2], ["navPilotage", "KPI"]]],
  ["Administration", [["navAcces", "Personnes et accès"], ["navReglages", "Réglages"]]]];

export function MenuVerre() {
  const NAV = navTokens(), [look, setLook] = useState("verre"), [open, setOpen] = useState(true), t = useRef(0);
  // comme dans le site : une rubrique se replie au clic sur son titre, les sous-pages d'une entrée au clic sur son chevron
  const [closed, setClosed] = useState(() => new Set()), [subsOpen, setSubsOpen] = useState(() => new Set(["Planning"]));
  const flip = (set, k) => set(s0 => { const n = new Set(s0); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const chev = on => <span aria-hidden="true" style={{ display: "inline-flex", opacity: .7, transform: on ? "none" : "rotate(-90deg)", transition: "transform var(--e-dur-menu) var(--e-ease)" }}><NavIcon name="chevronDown" size={14} /></span>;
  const float = look === "verre";
  const item = on => ({ position: "relative", width: "100%", height: 40, borderRadius: 12, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, padding: "0 12px", background: on ? NAV.bgOn : "transparent", color: on ? NAV.inkOn : NAV.ink, fontFamily: T.font, fontSize: FZ.sm, fontWeight: on ? 600 : 500, whiteSpace: "nowrap", "--nav-mark": NAV.mark, "--e-hov-bg": NAV.hover });
  return <>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "0 0 12px clamp(0px, calc(100vw - 600px), 232px)", minWidth: 0, // v691 : pas de débordement sur téléphone
      padding: "10px 12px", border: "1px dashed " + T.line, borderRadius: 12, background: T.card, fontSize: FZ.sm, color: T.ink700 }}>
      <Segmented label="Aspect du menu" options={[["verre", "Nouveau : verre flottant"], ["plein", "Avant : panneau plein"]]} value={look} onChange={setLook} />
      <button type="button" onClick={() => setOpen(o => !o)} aria-pressed={open} style={{ minHeight: 28, padding: "0 12px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, cursor: "pointer" }}>{open ? "Fermer le menu" : "Ouvrir le menu"}</button>
      <span>ou approchez la souris du bord gauche de l'écran : il s'ouvre, puis se referme quand vous le quittez</span>
    </div>
    {/* zone de rappel au bord gauche et repère doré, comme dans le site */}
    <div aria-hidden="true" onMouseEnter={() => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(true), 150); }} style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: 8, zIndex: 59 }} />
    {!open && <span aria-hidden="true" style={{ position: "fixed", left: 0, top: "50%", transform: "translateY(-50%)", width: 4, height: 56, borderRadius: "0 4px 4px 0", background: NAV.mark === "currentColor" ? T.accent : NAV.mark, opacity: .55, zIndex: 59, pointerEvents: "none" }} />}
    <nav className={"enogia-nav" + (NAV.industrial ? " enogia-nav-ind" : "") + (float ? " e-nav-float" : "")} data-open={open ? "1" : "0"} aria-label="Menu (maquette)"
      onMouseEnter={() => clearTimeout(t.current)} onMouseLeave={() => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(false), 700); }}
      style={{ "--nav-glass": NAV.glass || NAV.bg, "--nav-glass-bd": NAV.glassBd || NAV.border, "--nav-solid": NAV.bg, width: 216, boxShadow: open ? "12px 0 40px rgba(0,0,0,.35)" : "none", transform: open ? "none" : "translateX(-100%)", visibility: open ? "visible" : "hidden",
        transition: "transform var(--e-dur-in) var(--e-ease), box-shadow var(--e-dur-in) ease, visibility var(--e-dur-micro) linear " + (open ? "0s" : ".22s"), background: NAV.bg, borderRight: "1px solid " + NAV.border, display: "flex", flexDirection: "column", alignItems: "stretch", padding: "16px 10px", gap: 4, position: "fixed", top: 0, left: 0, zIndex: 60, height: "100dvh", overflowY: "auto", overflowX: "hidden", scrollbarWidth: "none" }}>
      <div style={{ padding: "2px 10px 12px", lineHeight: 1.25 }}>
        <span style={{ display: "block", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 14, letterSpacing: ".02em", color: NAV.industrial ? T.onFill : T.ink900 }}>{SITE_NAME} <Hl color={NAV.industrial ? NAV.mark : T.amber500} style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{SITE_SCOPE}</Hl></span></div>
      {TREE.map(([g, items]) => <React.Fragment key={g}>
        {g && <button type="button" className="e-hov" onClick={() => flip(setClosed, g)} aria-expanded={!closed.has(g)} title={(closed.has(g) ? "Déplier" : "Replier") + " « " + g + " »"} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 36, marginTop: 8, padding: "0 10px", border: "none", borderRadius: 8, background: "transparent", cursor: "pointer", fontFamily: T.font, fontSize: 14, fontWeight: 600, color: NAV.industrial ? NAV.group : T.accentInk, textAlign: "left", "--e-hov-bg": NAV.hover }}><span style={{ flex: 1 }}>{g}</span>{chev(!closed.has(g))}</button>}
        <div role="group" aria-label={g || "Accueil"} style={{ display: closed.has(g) ? "none" : "flex", flexDirection: "column", gap: 4, marginTop: g ? 0 : 12 }}>
          {items.map(([icon, l, subs, n]) => { const on = icon === "home"; return <React.Fragment key={l}>
            <button type="button" className="enogia-nav-btn e-hov e-hov-ink" aria-current={on ? "page" : undefined} style={item(on)}><NavIcon name={icon} size={19} fill={on} /><span style={{ flex: 1, textAlign: "left" }}>{l}</span>{!!n && <span aria-hidden="true" style={{ minWidth: 20, textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 13, fontWeight: n === 3 ? 600 : 500, color: n === 3 ? T.red600 : NAV.ink }}>{n}</span>}{subs && <span role="button" tabIndex={0} aria-label={(subsOpen.has(l) ? "Replier" : "Déplier") + " les pages de " + l} aria-expanded={subsOpen.has(l)} onClick={e => { e.stopPropagation(); flip(setSubsOpen, l); }} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(setSubsOpen, l); } }} style={{ display: "inline-grid", placeItems: "center", width: 28, height: 28, borderRadius: 8 }}>{chev(subsOpen.has(l))}</span>}</button>
            {subs && subsOpen.has(l) && <div style={{ display: "flex", flexDirection: "column", margin: "0 0 4px 30px", paddingLeft: 8, borderLeft: "1px solid " + (NAV.industrial ? "rgba(255,255,255,.16)" : T.line) }}>
              {subs.map(sb => <span key={sb} className="enogia-nav-sub" aria-current={sb === "Gantt" ? "page" : undefined} style={{ position: "relative", fontWeight: sb === "Gantt" ? 600 : 500, color: sb === "Gantt" ? NAV.inkOn : NAV.ink, padding: "6px 8px", minHeight: 30, fontSize: FZ.sm, whiteSpace: "nowrap" }}>{sb}</span>)}</div>}
          </React.Fragment>; })}</div>
      </React.Fragment>)}
    </nav>
  </>;
}
