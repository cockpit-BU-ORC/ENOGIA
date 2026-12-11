// v826 : connecteur Claude (MCP) — le propriétaire crée un jeton personnel pour une personne de la liste, le lui transmet, et peut
// le révoquer. Seule l'empreinte SHA-256 est enregistrée (planning/mcpTokens) : le jeton n'est montré qu'une fois. Ce que la personne
// lit ensuite depuis son Claude suit ses droits du site (src/mcpCockpit.js, fonction mcpCockpit) ; jamais d'écriture.
import React, { useMemo, useState } from "react";
import { T, FZ } from "../theme";
import { Panel, Btn, tableTh, tableTd, notify } from "./SharedUI";
import { useMcpTokens } from "../useAppData";
import { IS_BETA } from "../appDocs";
import { askConfirm } from "../confirm";
import { dateWords } from "../dateWords";

export const MCP_URL = "https://europe-west1-enogia-planning.cloudfunctions.net/" + (IS_BETA ? "mcpCockpitBeta" : "mcpCockpit");

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function newToken() {
  const raw = new Uint8Array(32); crypto.getRandomValues(raw);
  const token = "ckp_" + b64url(raw);
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return { token, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("") };
}
const copy = t => { try { navigator.clipboard.writeText(t); notify("Copié"); } catch (e) { notify("Copie impossible : sélectionnez le texte"); } };

// demo = jetons fictifs de la galerie : tout reste en mémoire, rien n'est écrit en base
export function McpTokensPanel({ profiles, me, demo }) {
  const live = useMcpTokens(!demo), [mem, setMem] = useState(demo || null);
  const doc = demo ? mem : live[0];
  const put = demo ? async (h, v) => { setMem(m => ({ byHash: { ...((m && m.byHash) || {}), [h]: { ...(((m && m.byHash) || {})[h] || {}), ...v } } })); return true; } : live[1];
  const [who, setWho] = useState(""), [fresh, setFresh] = useState(null), [busy, setBusy] = useState(false);
  const people = useMemo(() => Object.values((profiles && profiles.byEmail) || {}).filter(p => p && p.email && !p.removed)
    .sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), "fr")), [profiles]);
  const list = useMemo(() => Object.entries((doc && doc.byHash) || {}).filter(([, t]) => t && t.email && !t.revoked)
    .sort((a, b) => String(b[1].at || "").localeCompare(String(a[1].at || ""))), [doc]);
  const create = async () => {
    const p = people.find(x => x.email === who); if (!p) return;
    setBusy(true);
    try { const { token, hash } = await newToken();
      if (await put(hash, { email: p.email, name: p.name || "", at: new Date().toISOString(), by: me || "" })) setFresh({ token, name: p.name || p.email }); }
    finally { setBusy(false); }
  };
  const revoke = async ([hash, t]) => {
    if (!(await askConfirm({ title: "Révoquer ce jeton ?", message: "Le Claude de " + (t.name || t.email) + " ne pourra plus lire le Cockpit. Pour lui rendre l'accès, créez un nouveau jeton.", confirmLabel: "Révoquer", danger: true }))) return;
    put(hash, { revoked: true, revokedAt: new Date().toISOString() });
  };
  const cmd = fresh ? "claude mcp add --transport http cockpit " + MCP_URL + " --header \"Authorization: Bearer " + fresh.token + "\"" : "";
  return <Panel level={2} title="Connecteur Claude">
    <div style={{ fontSize: FZ.sm, color: T.ink700, maxWidth: "75ch", marginBottom: 10 }}>
      Un jeton permet à une personne d'interroger le Cockpit depuis son Claude (PJ, départs, retards). Elle n'y lit que ce qu'elle voit sur le site, sans rien pouvoir modifier.
    </div>
    <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <label style={{ fontSize: FZ.xs, color: T.ink500, display: "inline-flex", alignItems: "center", gap: 6 }}>Personne
        <select value={who} onChange={e => { setWho(e.target.value); setFresh(null); }} style={{ minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, padding: "0 8px" }}>
          <option value="">Choisir…</option>
          {people.map(p => <option key={p.email} value={p.email}>{p.name || p.email}</option>)}
        </select>
      </label>
      <Btn v="pri" size="sm" onClick={create} disabled={!who || busy} title={!who ? "Choisissez d'abord une personne" : undefined}>Créer un jeton</Btn>
    </div>
    {fresh && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 8, border: "1px solid " + T.line, background: T.panel }}>
      <div style={{ fontSize: FZ.sm, color: T.ink900, marginBottom: 6 }}>Jeton de {fresh.name} : il ne sera plus affiché, transmettez-le maintenant</div>
      <code style={{ display: "block", fontSize: FZ.xs, color: T.ink900, overflowWrap: "anywhere", marginBottom: 8 }}>{fresh.token}</code>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn size="sm" onClick={() => copy(fresh.token)}>Copier le jeton</Btn>
        <Btn size="sm" onClick={() => copy(cmd)}>Copier la commande Claude Code</Btn>
      </div>
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8, maxWidth: "75ch" }}>Adresse du connecteur : {MCP_URL} (en-tête « Authorization: Bearer » suivi du jeton)</div>
    </div>}
    {list.length > 0 && <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}>
      <thead><tr><th style={tableTh()}>Personne</th><th style={tableTh()}>Créé le</th><th style={tableTh()}>Dernier usage</th><th style={tableTh()} aria-label="Actions"/></tr></thead>
      <tbody>{list.map(e => { const [hash, t] = e; return <tr key={hash}>
        <td style={tableTd()}>{t.name || t.email}</td>
        <td style={tableTd()}>{dateWords(t.at)}</td>
        <td style={tableTd()}>{t.last ? dateWords(t.last) : "jamais"}</td>
        <td style={{ ...tableTd(), textAlign: "right" }}><Btn v="dan" size="sm" onClick={() => revoke(e)}>Révoquer</Btn></td>
      </tr>; })}</tbody>
    </table>}
  </Panel>;
}
