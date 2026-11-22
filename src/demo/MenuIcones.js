// v472 (demandé : « les logos ne sont pas ouf, fais-moi des propositions de logos ») ; v475 (jeu D choisi, puis « change le logo pour
// les tests, les turbines, la finance, le KPI ») : page de galerie des icônes candidates pour ces quatre entrées du menu, montrées
// comme dans le menu (trait fin, et pleines sur la page ouverte). Les tracés viennent de Phosphor (MIT), comme les icônes du site.
import React from "react";
import { T, FZ, navTokens } from "../theme";
import { ICON_SETS } from "./iconSets";

// [entrée du menu, [[icône Phosphor, ce qu'elle montre], …]] ; la première de chaque ligne est celle posée dans le menu
const ROWS = [
  ["Tests", [["Gauge", "manomètre"], ["TestTube", "éprouvette"], ["ListChecks", "liste cochée"], ["SealCheck", "sceau validé"], ["Pulse", "mesure"], ["Stethoscope", "diagnostic"], ["Flask", "fiole (avant)"]]],
  ["Turbines", [["Pinwheel", "roue à aubes"], ["Aperture", "rotor"], ["Windmill", "éolienne"], ["GearFine", "engrenage"], ["Engine", "moteur"], ["Lightning", "éclair"], ["Fan", "hélice (avant)"]]],
  ["Finance", [["Coins", "pièces"], ["Bank", "banque"], ["Wallet", "portefeuille"], ["HandCoins", "encaissement"], ["PiggyBank", "tirelire"], ["Money", "billet"], ["CurrencyEur", "euro (avant)"]]],
  ["KPI", [["ChartBar", "barres"], ["ChartLineUp", "courbe qui monte"], ["Target", "cible"], ["Speedometer", "compteur"], ["TrendUp", "tendance"], ["ChartPieSlice", "camembert"], ["Compass", "boussole (avant)"]]]];

const Ph = ({ name, weight, size = 19 }) => <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="currentColor" viewBox="0 0 256 256" aria-hidden="true" style={{ flexShrink: 0 }}>
  {(ICON_SETS[name][weight] || []).map(([tag, p], i) => React.createElement(tag, { key: i, ...p }))}</svg>;

export function MenuIcones() {
  const NAV = navTokens();
  const item = on => ({ height: 38, borderRadius: 10, display: "flex", alignItems: "center", gap: 12, padding: "0 10px", background: on ? NAV.bgOn : "transparent", color: on ? NAV.inkOn : NAV.ink, fontFamily: T.font, fontSize: FZ.sm, fontWeight: on ? 600 : 500, whiteSpace: "nowrap" });
  return <div>
    <p style={{ margin: "0 0 14px", fontSize: FZ.sm, color: T.ink700, maxWidth: 780 }}>Icônes candidates pour quatre entrées du menu. Chaque carte montre l'entrée fermée (trait fin) puis ouverte (icône pleine). La première de chaque ligne est celle qui est posée dans le menu ; dites le numéro de celle que vous préférez.</p>
    {ROWS.map(([label, opts]) => <section key={label} aria-label={label} style={{ marginBottom: 18 }}>
      <h2 style={{ margin: "0 0 8px", fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>{label}</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10 }}>
        {opts.map(([name, what], i) => <div key={name} style={{ background: NAV.bg, border: "1px solid " + (i === 0 ? T.ink900 : NAV.border), borderRadius: 12, padding: 8, minWidth: 0 }}>
          <div style={item(false)}><Ph name={name} weight="regular" /><span>{label}</span></div>
          <div style={item(true)}><Ph name={name} weight="fill" /><span>{label}</span></div>
          <div style={{ fontSize: FZ.xs, color: NAV.ink, padding: "6px 10px 2px" }}>{i + 1} · {what}{i === 0 ? " · dans le menu" : ""}</div>
        </div>)}
      </div></section>)}
  </div>;
}
