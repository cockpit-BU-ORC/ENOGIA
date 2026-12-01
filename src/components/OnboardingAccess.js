// v637 : accès à la page Onboarding RH (propriétaire seul) — adresses qui voient et modifient la page. Partie du site, hors du kit :
// la page échangée avec le Claude du responsable RH n'écrit jamais la liste « access ».
import React, { useState } from "react";
import { T, FZ, btn } from "../theme";
import { NavIcon, Panel } from "./SharedUI";

const mailOk = a => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a);

export default function OnboardingAccess({ list, onSet }) {
  const L = Array.isArray(list) ? list : [];
  const [v, setV] = useState(""), a = v.trim().toLowerCase();
  const add = () => { if (!mailOk(a) || L.includes(a)) return; onSet([...L, a]); setV(""); };
  return <Panel soft level={2} title="Accès à la page">
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {L.map(m => <span key={m} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: FZ.sm, background: T.surface, borderRadius: 999, padding: "2px 4px 2px 10px" }}>{m}
        <button type="button" onClick={() => onSet(L.filter(x => x !== m))} aria-label={"Retirer " + m} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, minWidth: 24, minHeight: 24, position: "relative" }}><NavIcon name="close" size={12} /></button></span>)}
      <input aria-label="Adresse à ajouter" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} placeholder="prenom.nom@enogia.com"
        style={{ minHeight: 32, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, padding: "0 8px", minWidth: 220 }} />
      <button type="button" onClick={add} disabled={!mailOk(a)} title={mailOk(a) ? undefined : "Saisissez une adresse complète"} style={btn("sec", "sm")}>Ajouter</button>
    </div>
    <p style={{ margin: "8px 0 0", fontSize: FZ.xs, color: T.ink500 }}>Ces personnes voient Onboarding RH dans le menu, lisent et modifient les arrivées. Personne d'autre ne lit ces données (règle Firestore).</p>
  </Panel>;
}
