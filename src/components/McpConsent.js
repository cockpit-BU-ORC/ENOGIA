// v827 : écran d'autorisation du connecteur Claude. Claude (claude.ai, Claude Desktop, Claude Code) envoie la personne sur le site
// avec ?mcpAuth=… ; une fois connectée, elle accepte ou refuse. Le site envoie son jeton Firebase à la fonction mcpCockpit (/consent),
// qui vérifie le compte et renvoie l'adresse de retour de Claude. Lecture seule : rien n'est écrit par le site.
import React, { useEffect, useState } from "react";
import { T, FZ, glassPanel } from "../theme";
import { Btn } from "./SharedUI";
import { auth } from "../firebase";
import { MCP_URL } from "../mcpUrl";

// corps en texte : pas de requête préalable CORS, la fonction relit le JSON
const post = async body => { const r = await fetch(MCP_URL + "/consent", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) }); return r.json(); };

export function McpConsent({ id, onDone, demo }) {
  const [info, setInfo] = useState(demo || null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (demo) return; post({ id, peek: true }).then(r => (r.error ? setErr(r.error) : setInfo(r))).catch(() => setErr("Le connecteur ne répond pas : réessayez depuis Claude.")); }, [id, demo]);
  const answer = async deny => {
    if (demo) return;
    setBusy(true); setErr("");
    try {
      const idToken = await auth.currentUser.getIdToken();
      const r = await post({ id, idToken, deny });
      if (r.redirect) { onDone(); window.location.assign(r.redirect); return; }
      setErr(r.error || "La connexion a échoué : réessayez depuis Claude.");
    } catch (e) { setErr("Le connecteur ne répond pas : réessayez depuis Claude."); }
    setBusy(false);
  };
  return <div style={{ position: "fixed", inset: 0, zIndex: 1200, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", placeItems: "center", padding: 16, background: "rgba(16,24,40,.35)" }}>
    <div role="dialog" aria-modal="true" aria-labelledby="mcp-consent-t" style={{ ...glassPanel(), border: "none", borderRadius: 20, width: "min(528px,100%)", boxSizing: "border-box", maxHeight: "90dvh", overflow: "auto", padding: 24, boxShadow: T.shadowLg, fontFamily: T.font, color: T.ink900 }}>
      <h2 id="mcp-consent-t" style={{ margin: "0 0 10px", fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>Autoriser Claude à lire le Cockpit ?</h2>
      {info && <p style={{ margin: "0 0 10px", fontSize: FZ.sm, lineHeight: 1.5, overflowWrap: "anywhere" }}>« {info.client} »{info.host ? " (" + info.host + ")" : ""} demande à lire le Cockpit en votre nom : PJ, départs, retards.</p>}
      <p style={{ margin: "0 0 16px", fontSize: FZ.sm, lineHeight: 1.5, color: T.ink700 }}>Claude ne verra que ce que vous voyez sur le site et ne pourra rien modifier. L'accès dure 30 jours sans usage ; il se renouvelle tant que vous vous en servez.</p>
      {err && <p role="alert" style={{ margin: "0 0 12px", fontSize: FZ.sm, color: T.red600 }}>{err}</p>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <Btn v="ghost" onClick={err && !info ? onDone : () => answer(true)} disabled={busy}>{err && !info ? "Fermer" : "Refuser"}</Btn>
        {info && <Btn v="pri" onClick={() => answer(false)} disabled={busy}>{busy ? "Connexion…" : "Autoriser"}</Btn>}
      </div>
    </div>
  </div>;
}
