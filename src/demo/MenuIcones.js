// v472 (demandé : « les logos ne sont pas ouf, fais-moi des propositions de logos ») : page de galerie qui met côte à côte le jeu d'icônes
// actuel du menu et quatre propositions, dans le menu lui-même. Les tracés viennent de Phosphor (MIT), comme les icônes du site.
import React from "react";
import { T, FZ, navTokens } from "../theme";
import { NavIcon } from "../components/SharedUI";
import { ICON_SETS } from "./iconSets";

// [libellé, icône actuelle (NavIcon), icône proposée (Phosphor)]
const ITEMS = [["Accueil", "home", "House"], ["Planning", "gantt", "CalendarDots"], ["Tests", "check", "Flask"], ["Turbines", "gauge", "Fan"], ["Achats / Appro", "inbox", "Package"], ["SAV / MES", "wrench", "Headset"],
  ["Commentaires", "comments", "ChatsCircle"], ["Demandes", "inbox", "ClipboardText"], ["Projets", "manager", "Folders"], ["Passport ORC", "passport", "IdentificationCard"], ["Cash in", "euro", "CurrencyEur"],
  ["KPI et retards", "chart", "Compass"], ["Personnes et accès", "lock", "Key"], ["Réglages", "settings", "SlidersHorizontal"]];
const SETS = [["actuel", "Actuel", "Les icônes d'aujourd'hui. Deux entrées partagent la même (Achats et Demandes), et « Tests » n'a qu'une coche."],
  ["regular", "A · Nouveaux pictos, trait fin", "Une image par métier : fiole pour les tests, hélice pour les turbines, casque pour le SAV, boussole pour le pilotage. Même trait qu'aujourd'hui."],
  ["duotone", "B · Nouveaux pictos, deux tons", "Les mêmes, avec un aplat pâle derrière le trait : plus de présence, plus « produit »."],
  ["bold", "C · Nouveaux pictos, trait épais", "Les mêmes, en trait gras : se lisent mieux en petit et sur le verre du menu."],
  ["fill", "D · Trait fin, plein sur la page ouverte", "Trait fin partout, et l'icône de la page ouverte devient pleine : on voit d'un coup d'œil où l'on est."]];

const Ph = ({ name, weight, size = 19 }) => <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="currentColor" viewBox="0 0 256 256" aria-hidden="true" style={{ flexShrink: 0 }}>
  {(ICON_SETS[name][weight] || []).map(([tag, p], i) => React.createElement(tag, { key: i, ...p }))}</svg>;

export function MenuIcones() {
  const NAV = navTokens();
  return <div>
    <p style={{ margin: "0 0 14px", fontSize: FZ.sm, color: T.ink700, maxWidth: 760 }}>Le même menu, avec cinq jeux d'icônes. « Accueil » est la page ouverte. Passez en sombre avec le bouton en haut à droite de la galerie pour voir chaque jeu sur le menu foncé.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(214px, 1fr))", gap: 14, alignItems: "start" }}>
      {SETS.map(([id, title, why]) => <section key={id} aria-label={title} style={{ minWidth: 0 }}>
        <h2 style={{ margin: "0 0 4px", fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>{title}</h2>
        <p style={{ margin: "0 0 8px", fontSize: FZ.xs, color: T.ink500, minHeight: 64 }}>{why}</p>
        <div style={{ background: NAV.bg, border: "1px solid " + NAV.border, borderRadius: 12, padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
          {ITEMS.map(([l, cur, neu], i) => { const on = i === 0; return <div key={l} style={{ height: 38, borderRadius: 10, display: "flex", alignItems: "center", gap: 12, padding: "0 10px", background: on ? NAV.bgOn : "transparent", color: on ? NAV.inkOn : NAV.ink, fontFamily: T.font, fontSize: FZ.sm, fontWeight: on ? 600 : 500, whiteSpace: "nowrap" }}>
            {id === "actuel" ? <NavIcon name={cur} size={19} /> : <Ph name={neu} weight={id === "fill" ? (on ? "fill" : "regular") : id} />}<span>{l}</span></div>; })}
        </div></section>)}
    </div>
  </div>;
}
