// v496 : étiquettes de tête de ligne communes (accueil V489-V494, Demandes V495, SAV V496) — un repère lisible d'un coup d'œil en tête
// d'une ligne : écart (« +3 j »), compte à rebours, date (quantième + mois), âge, quantité. Couleur = jugement (rouge mauvais, orange
// vigilance, vert bon, encre = aujourd'hui), toujours doublée d'un texte (règle V348).
import React from "react";
import { T } from "../theme";
import { NavIcon } from "./SharedUI";

export const toneOf = k => ({ bad: [T.red100, T.red600], warn: [T.amber100, T.amber600], ok: [T.emerald100, T.emerald600], ink: [T.ink900, T.card] }[k] || [T.surfaceAlt, T.ink700]);

// col : deux lignes (chiffre + unité ou mois)
export const LeadChip = ({ tone, children, col }) => { const [, ink] = toneOf(tone);
  // v726 (Encre, point F) : plus de carré teinté — le chiffre seul, dans la couleur du jugement (encre = aujourd'hui, en gras)
  const c = tone === "ink" ? T.ink900 : tone ? ink : T.ink700;
  return <span style={{ width: 58, height: col ? 40 : 34, flexShrink: 0, display: "inline-flex", flexDirection: col ? "column" : "row", alignItems: "center", justifyContent: "center", gap: col ? 1 : 2, color: c, fontFamily: T.fontDisplay, fontSize: 17, lineHeight: 1, fontWeight: tone === "ink" ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{children}</span>; };

export const ChipUnit = ({ children }) => <span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 500 }}>{children}</span>;

export const DateChip = ({ d, tone }) => { const x = new Date(String(d).slice(0, 10) + "T12:00:00"); if (!d || isNaN(x)) return <LeadChip>—</LeadChip>;
  return <LeadChip tone={tone} col>{x.getDate()}<ChipUnit>{x.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</ChipUnit></LeadChip>; };

export const IconChip = ({ icon, tone }) => <LeadChip tone={tone}><NavIcon name={icon} size={18} /></LeadChip>;
