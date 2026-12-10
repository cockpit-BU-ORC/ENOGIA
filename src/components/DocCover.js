// v800 (demandé : « que le livret bleu soit plus personnalisé en fonction de la machine (nom PJ) et de la gamme ») : couverture d'un
// document de tests (livret de configuration, checklist de debug) — n° de PJ en grand, nom du projet, bandeau à la couleur de la gamme
// (GAMME_COLORS) avec sa puissance, puissance en filigrane. Bouton : un clic ouvre le document.
import React from "react";
import { T } from "../theme";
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

// v801 (maquette A « Classeur d'atelier » validée : « le livret ne doit pas être de la même couleur par gamme ; pour la checklist de debug
// et de tests c'est plus une liste à la place du livret ») : livret teinté par sa gamme (teinte foncée de la couleur de gamme), checklists
// sur un porte-bloc (ClipCover) qui montre leurs premières lignes cochées
export const coverTint = col => "color-mix(in srgb, " + col + " 42%, " + T.navy900 + ")";
export function DocCover({ r, top, title, foot, footR, onClick, label, mark = true }) {
  const g = (r && r.gamme) || "", col = gammeColorOf(g) || T.navy700, kw = powerOf(g), meta = r ? getPjMeta(r.pj, r) : {}, nom = meta && meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "";
  return <button type="button" onClick={onClick} aria-label={label}
    style={{ position: "relative", overflow: "hidden", aspectRatio: "210 / 297", borderRadius: "4px 12px 12px 4px", background: coverTint(col), color: T.onFill, padding: "18px 14px 14px 24px", boxShadow: T.shadowLg, border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font, display: "flex", flexDirection: "column" }}>
    <span aria-hidden="true" style={{ position: "absolute", left: 10, top: 0, bottom: 0, width: 2, background: "color-mix(in srgb, " + T.onFill + " 22%, transparent)" }} />
    {kw > 0 && <span aria-hidden="true" style={{ position: "absolute", right: -6, bottom: 34, fontFamily: T.fontDisplay, fontSize: 112, fontWeight: 600, lineHeight: 1, letterSpacing: "-.04em", color: "transparent", WebkitTextStroke: "1.5px color-mix(in srgb, " + T.onFill + " 28%, transparent)", pointerEvents: "none" }}>{kw}</span>}
    {mark && <span aria-hidden="true" style={{ position: "absolute", right: 14, top: -4, width: 16, height: 40, background: T.amber500, clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />}
    <span style={{ position: "relative", fontSize: 12, opacity: 0.8, paddingRight: 24 }}>{top}</span>
    <span style={{ position: "relative", fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, lineHeight: 1.05, letterSpacing: "-.02em", marginTop: 12 }}>{r ? r.pj : ""}</span>
    {nom && <span style={{ position: "relative", fontSize: 13, opacity: 0.9, marginTop: 4, overflowWrap: "anywhere" }}>{nom}</span>}
    <span style={{ position: "relative", fontSize: 14, fontWeight: 500, lineHeight: 1.2, marginTop: 10, opacity: 0.95 }}>{title}</span>
    <span style={{ flex: 1 }} />
    {g && <span style={{ position: "relative", fontSize: 12, fontWeight: 600 }}>{g}{kw ? " · " + kw + " kW" : ""}</span>}
    <span style={{ position: "relative", marginTop: 6, fontSize: 12, opacity: 0.85, display: "flex", justifyContent: "space-between", gap: 8 }}><span>{foot}</span><span>{footR}</span></span>
  </button>;
}
// porte-bloc d'une checklist : rows = [{ id, label, st: "ok" | "nok" | "" }] (les premières lignes, à remplir d'abord)
export function ClipCover({ r, top, title, rows, foot, footR, onClick, label }) {
  const box = st => ({ width: 12, height: 12, borderRadius: 3, flex: "none", boxSizing: "border-box", border: "1.5px solid " + (st === "ok" ? T.emerald600 : st === "nok" ? T.red600 : T.ink500), background: st === "ok" ? T.emerald600 : st === "nok" ? T.red600 : "transparent" });
  return <button type="button" onClick={onClick} aria-label={label}
    style={{ position: "relative", aspectRatio: "210 / 297", borderRadius: 10, background: T.panelDim, boxShadow: T.shadowLg, border: "none", padding: "24px 10px 10px", cursor: "pointer", fontFamily: T.font, textAlign: "left", display: "flex" }}>
    <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: -6, transform: "translateX(-50%)", width: 72, height: 22, borderRadius: 6, background: T.ink700 }} />
    <span style={{ flex: 1, minWidth: 0, background: T.card, borderRadius: 3, padding: "12px 10px 8px", display: "flex", flexDirection: "column", color: T.ink900, boxShadow: "0 0 0 1px " + T.line }}>
      <span style={{ fontSize: 12, color: T.ink500 }}>{top}</span>
      <span style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 600, lineHeight: 1, margin: "6px 0 2px", letterSpacing: "-.01em" }}>{r ? r.pj : ""}</span>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{title}</span>
      <span style={{ display: "flex", flexDirection: "column", marginTop: 8, flex: 1, minHeight: 0, overflow: "hidden" }}>
        {rows.map(x => <span key={x.id} style={{ display: "flex", gap: 6, alignItems: "center", padding: "4px 0", borderBottom: "1px solid " + T.line, fontSize: 12, color: T.ink700, minWidth: 0 }}>
          <i aria-hidden="true" style={box(x.st)} /><span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.label}</span></span>)}
      </span>
      <span style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, color: T.ink500, borderTop: "1.5px solid " + T.ink900, paddingTop: 6, marginTop: 6 }}><span>{foot}</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{footR}</span></span>
    </span>
  </button>;
}
