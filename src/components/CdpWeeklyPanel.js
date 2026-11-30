// v614 (demandé : « une synthèse pour les projets d'Emmy et de Clément chaque lundi matin à 10 h », « que moi ») — réglage de la
// synthèse du lundi des chefs de projet (propriétaire) : à qui, pour quels chefs de projet, dernier envoi, « M'envoyer un test »,
// suspendre / reprendre. L'envoi est fait par la fonction serveur syntheseCdpLundi ; contenu : src/cdpWeekly.js.
import React from "react";
import { T, FZ, btn } from "../theme";
import { Panel } from "./SharedUI";
import { useCdpWeekly } from "../useAppData";
import { CDP_DEFAULT } from "../cdpWeekly";

const when = iso => { try { return new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };

export function CdpWeeklyPanel() {
  const [doc, save] = useCdpWeekly(true);
  if (doc === undefined) return null;
  const d = doc || {}, chefs = Array.isArray(d.chefs) && d.chefs.length ? d.chefs : CDP_DEFAULT, to = d.to || "gabriel.vincent@enogia.com";
  const s = d.sent, waiting = d.ask && (!s || s.ask !== d.ask.at);
  return <Panel level={2} title="Synthèse du lundi des chefs de projet">
    <div style={{ fontSize: FZ.sm, color: T.ink700, maxWidth: "80ch" }}>
      {d.off ? "Envoi suspendu" : "Chaque lundi à 10 h"} · à <b style={{ fontWeight: 600 }}>{to}</b> · projets de <b style={{ fontWeight: 600 }}>{chefs.join(" et ")}</b> : dates et état, retards, commentaires, point de la semaine, livrables produit et finance, face au lundi précédent
    </div>
    <div style={{ fontSize: FZ.xs, color: s && !s.ok ? T.red500 : T.ink500 }}>
      {waiting ? "Test demandé : envoi en cours…" : s ? (s.ok ? "Dernier envoi" : "Dernier essai en échec") + (s.at ? " · " + when(s.at) : "") + (s.ask ? " (test)" : "") + " · " + s.message : "Pas encore envoyée"}
      {d.last && d.last.at ? " · photo de la semaine prise le " + when(d.last.at) : " · les dates et les états seront comparés à partir du 2e envoi automatique"}
    </div>
    <div className="e-tb" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" onClick={() => save({ ask: { at: new Date().toISOString() } })} disabled={!!waiting} title={waiting ? "Un test est déjà en cours d'envoi" : undefined} style={btn("pri", "sm")}>M'envoyer un test</button>
      <button type="button" onClick={() => save({ off: !d.off })} style={btn("sec", "sm")}>{d.off ? "Reprendre l'envoi" : "Suspendre l'envoi"}</button>
    </div>
  </Panel>;
}
