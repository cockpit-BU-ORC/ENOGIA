// v448 : réglage du résumé du matin (propriétaire) — activer l'envoi, s'envoyer un test, voir le dernier envoi. L'envoi est fait par
// la fonction serveur resumeMatin ; contenu : src/digest.js.
import React from "react";
import { T, FZ, btn } from "../theme";
import { Panel, Pill } from "./SharedUI";
import { useDigest } from "../useAppData";

const fdt = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR") + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); };
export function DigestPanel({ me }) {
  const [doc, save] = useDigest(true), d = doc || {}, s = d.sent, waiting = !!(d.ask && (!s || s.ask !== d.ask.at));
  return <Panel level={2} title="Résumé du matin">
    <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "75ch" }}>Du lundi au vendredi à 7 h 30, un e-mail à chaque personne qui a au moins une demande ouverte : ses demandes, les retards en tête, puis les débuts de tests et les départs de la semaine. Personne ne reçoit de message vide</div>
    <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: FZ.sm, color: T.ink900, minHeight: 32 }}><input type="checkbox" checked={!!d.on} disabled={doc === undefined} onChange={e => save({ on: e.target.checked })} />Envoyer le résumé du matin</label>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button type="button" disabled={!me || waiting} title={waiting ? "Envoi du test en cours" : !me ? "Aucune adresse connue pour ce compte" : undefined} onClick={() => save({ ask: { at: new Date().toISOString(), to: me } })} style={btn("sec", "sm")}>{waiting ? "Envoi en cours…" : "M'envoyer un test"}</button>
      {s && <span role="status" style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: FZ.xs, color: T.ink700 }}><Pill tone={s.ok ? "ok" : "bad"}>{s.ok ? "Dernier envoi" : "Échec"}</Pill>{fdt(s.at)} · {s.message}</span>}
    </div>
  </Panel>;
}
