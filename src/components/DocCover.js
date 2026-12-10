// v800 (demandé : « que le livret bleu soit plus personnalisé en fonction de la machine (nom PJ) et de la gamme ») : couverture d'un
// document de tests (livret de configuration, checklist de debug) — n° de PJ en grand, nom du projet, bandeau à la couleur de la gamme
// (GAMME_COLORS) avec sa puissance, puissance en filigrane. Bouton : un clic ouvre le document.
import React from "react";
import { T, inkOn } from "../theme";
import { getPjMeta, GAMME_COLORS } from "../pjMeta";

// couleur d'une gamme : nom exact, sinon la plus longue gamme connue qui la commence (« 20LTV2 » → couleur de « 20LTV3 » par sa puissance)
export function gammeColorOf(gamme) {
  const g = String(gamme || "").trim().toUpperCase(); if (!g) return "";
  if (GAMME_COLORS[g]) return GAMME_COLORS[g];
  const keys = Object.keys(GAMME_COLORS).sort((a, b) => b.length - a.length);
  const pre = keys.find(k => g.startsWith(k) || k.startsWith(g)); if (pre) return GAMME_COLORS[pre];
  const kw = powerOf(g), same = kw && keys.find(k => powerOf(k) === kw); return same ? GAMME_COLORS[same] : "";
}
// puissance lue dans le nom de la gamme (« 100MT » → 100) ; 0 si inconnue
export const powerOf = gamme => { const n = parseInt(String(gamme || "").trim(), 10); return isFinite(n) && n > 0 ? n : 0; };

export function DocCover({ r, top, title, foot, footR, onClick, label, mark = true }) {
  const g = (r && r.gamme) || "", col = gammeColorOf(g) || T.amber500, kw = powerOf(g), meta = r ? getPjMeta(r.pj, r) : {}, nom = meta && meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "";
  return <button type="button" onClick={onClick} aria-label={label}
    style={{ position: "relative", overflow: "hidden", aspectRatio: "210 / 297", borderRadius: "4px 12px 12px 4px", background: T.navy700 || T.teal500, color: T.onFill, padding: "18px 14px 14px 22px", boxShadow: T.shadowLg, border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column" }}>
    <span aria-hidden="true" style={{ position: "absolute", left: 9, top: 0, bottom: 0, width: 2, background: "color-mix(in srgb, " + T.card + " 22%, transparent)" }} />
    {kw > 0 && <span aria-hidden="true" style={{ position: "absolute", right: -8, bottom: 40, fontFamily: T.fontDisplay, fontSize: 112, fontWeight: 600, lineHeight: 1, letterSpacing: "-.04em", color: "transparent", WebkitTextStroke: "1.5px color-mix(in srgb, " + col + " 55%, transparent)", pointerEvents: "none" }}>{kw}</span>}
    {mark && <span aria-hidden="true" style={{ position: "absolute", right: 14, top: -4, width: 16, height: 40, background: col, clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />}
    <span style={{ position: "relative", fontSize: 12, opacity: 0.8, paddingRight: 24 }}>{top}</span>
    <span style={{ position: "relative", fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, lineHeight: 1.05, letterSpacing: "-.02em", marginTop: 12 }}>{r ? r.pj : ""}</span>
    {nom && <span style={{ position: "relative", fontSize: 13, opacity: 0.9, marginTop: 4, overflowWrap: "anywhere" }}>{nom}</span>}
    <span style={{ position: "relative", fontSize: 14, fontWeight: 500, lineHeight: 1.2, marginTop: 10, opacity: 0.95 }}>{title}</span>
    <span style={{ flex: 1 }} />
    {g && <span style={{ position: "relative", alignSelf: "flex-start", marginLeft: -22, padding: "4px 10px 4px 22px", background: col, color: inkOn(col), fontSize: 12, fontWeight: 600, borderRadius: "0 4px 4px 0" }}>{g}{kw ? " · " + kw + " kW" : ""}</span>}
    <span style={{ position: "relative", marginTop: 10, fontSize: 12, opacity: 0.85, display: "flex", justifyContent: "space-between", gap: 8 }}><span>{foot}</span><span>{footR}</span></span>
  </button>;
}
