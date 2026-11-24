// v448 : réglage du résumé du matin (propriétaire) — activer l'envoi, s'envoyer un test, voir le dernier envoi. L'envoi est fait par
// la fonction serveur resumeMatin ; contenu : src/digest.js.
import React from "react";
import { T, FZ, btn } from "../theme";
import { Panel } from "./SharedUI";
import { useDigest } from "../useAppData";

// v540 (demandé : « supprimer le résumé du matin ») : le réglage disparaît ; s'il est encore actif, un seul bouton pour l'arrêter.
export function DigestPanel() {
  const [doc, save] = useDigest(true);
  if (!doc || !doc.on) return null;
  return <Panel level={2} title="Résumé du matin">
    <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "75ch" }}>Le résumé du matin est retiré du site, mais l'envoi est encore actif</div>
    <div><button type="button" onClick={() => save({ on: false })} style={btn("sec", "sm")}>Arrêter l'envoi</button></div>
  </Panel>;
}
