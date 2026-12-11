// v826 / v827 : connecteur Claude (MCP), réglé par le propriétaire.
//  - v827 : pour tout le monde, une seule adresse à donner ; chacun l'ajoute dans son Claude et se connecte avec son compte ENOGIA
//    (connexion Google, écran McpConsent du site). L'adresse peut être changée (ex. l'adresse run.app donnée au déploiement) : url.
//  - v826 : jetons personnels (Claude Code sans navigateur) : seule l'empreinte SHA-256 est enregistrée (planning/mcpTokens),
//    le jeton n'est montré qu'une fois ; « Révoquer » coupe l'accès.
// Ce que la personne lit ensuite suit ses droits du site (src/mcpCockpit.js, fonction mcpCockpit) ; jamais d'écriture.
import React, { useMemo, useState } from "react";
import { T, FZ } from "../theme";
import { Panel, Btn, HowTo, tableTh, tableTd, notify } from "./SharedUI";
import { MoreMenu } from "./MoreMenu";
import { useMcpTokens } from "../useAppData";
import { MCP_URL } from "../mcpUrl";
import { askConfirm } from "../confirm";
import { dateWords } from "../dateWords";

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function newToken() {
  const raw = new Uint8Array(32); crypto.getRandomValues(raw);
  const token = "ckp_" + b64url(raw);
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return { token, hash: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("") };
}
const copy = t => { try { navigator.clipboard.writeText(t); notify("Copié"); } catch (e) { notify("Copie impossible : sélectionnez le texte"); } };
const FIELD = () => ({ minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, padding: "0 8px" });
const H3 = { margin: "16px 0 6px", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600 };

// demo = données fictives de la galerie : tout reste en mémoire, rien n'est écrit en base
export function McpTokensPanel({ profiles, me, demo }) {
  const live = useMcpTokens(!demo), [mem, setMem] = useState(demo || null);
  const doc = demo ? mem : live[0];
  const put = demo ? async (h, v) => { setMem(m => ({ ...(m || {}), byHash: { ...((m && m.byHash) || {}), [h]: { ...(((m && m.byHash) || {})[h] || {}), ...v } } })); return true; } : live[1];
  const save = demo ? async p => { setMem(m => ({ ...(m || {}), ...p })); return true; } : live[2];
  const url = (doc && doc.url) || MCP_URL;
  const [who, setWho] = useState(""), [fresh, setFresh] = useState(null), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null);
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
    if (!(await askConfirm({ title: "Révoquer ce jeton ?", message: "Le Claude de " + (t.name || t.email) + " ne pourra plus lire le Cockpit avec ce jeton. Pour lui rendre l'accès, créez un nouveau jeton.", confirmLabel: "Révoquer", danger: true }))) return;
    put(hash, { revoked: true, revokedAt: new Date().toISOString() });
  };
  const saveUrl = async () => {
    const v = String(edit || "").trim().replace(/\/+$/, "");
    if (v && !/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(v)) { notify("Adresse https attendue"); return; }
    if (await save({ url: v || "" })) { const old = url; setEdit(null); notify("Adresse enregistrée", undefined, { label: "Annuler", onClick: () => save({ url: old === MCP_URL ? "" : old }) }); }
  };
  const tokCmd = fresh ? "claude mcp add --transport http cockpit " + url + " --header \"Authorization: Bearer " + fresh.token + "\"" : "";
  return <Panel level={2} title="Connecteur Claude" right={<MoreMenu items={[{ label: "Changer l'adresse du connecteur", onClick: () => setEdit(doc && doc.url ? doc.url : "") }]}/>}>
    <div style={{ fontSize: FZ.sm, color: T.ink700, maxWidth: "75ch" }}>
      Chacun peut interroger le Cockpit depuis son Claude (PJ, départs, retards). Il n'y lit que ce qu'il voit sur le site, sans rien pouvoir modifier.
    </div>
    <h3 style={H3}>Pour tout le monde : connexion avec le compte ENOGIA</h3>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <code style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink900, overflowWrap: "anywhere" }}>{url}</code>
      <Btn size="sm" onClick={() => copy(url)}>Copier l'adresse</Btn>
      <Btn size="sm" onClick={() => copy("claude mcp add --transport http cockpit " + url)}>Copier la commande Claude Code</Btn>
    </div>
    {edit !== null && <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}>
      <label style={{ fontSize: FZ.xs, color: T.ink500, display: "inline-flex", alignItems: "center", gap: 6, flex: "1 1 320px" }}>Adresse
        <input value={edit} onChange={e => setEdit(e.target.value)} placeholder={MCP_URL} style={{ ...FIELD(), flex: 1, minWidth: 0 }}/>
      </label>
      <Btn size="sm" onClick={saveUrl}>Enregistrer</Btn>
      <Btn v="ghost" size="sm" onClick={() => setEdit(null)}>Annuler</Btn>
    </div>}
    <div style={{ marginTop: 6 }}><HowTo>
      <div style={{ maxWidth: "75ch", lineHeight: 1.5, paddingTop: 4 }}>
        Dans claude.ai ou Claude Desktop : Réglages › Connecteurs › Ajouter un connecteur personnalisé, nom « Cockpit », coller l'adresse, puis « Se connecter ». Le Cockpit s'ouvre : se connecter avec son compte ENOGIA et cliquer « Autoriser ».<br/>
        Dans Claude Code : coller la commande dans un terminal, puis taper /mcp dans Claude Code, choisir « cockpit » et « Authenticate ».<br/>
        L'accès reste ouvert tant qu'il sert (30 jours sans usage au plus). Un compte retiré dans Personnes et accès n'a plus rien.
      </div>
    </HowTo></div>
    <h3 style={H3}>Jetons personnels (Claude Code sans navigateur)</h3>
    <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <label style={{ fontSize: FZ.xs, color: T.ink500, display: "inline-flex", alignItems: "center", gap: 6 }}>Personne
        <select value={who} onChange={e => { setWho(e.target.value); setFresh(null); }} style={FIELD()}>
          <option value="">Choisir…</option>
          {people.map(p => <option key={p.email} value={p.email}>{p.name || p.email}</option>)}
        </select>
      </label>
      <Btn size="sm" onClick={create} disabled={!who || busy} title={!who ? "Choisissez d'abord une personne" : undefined}>Créer un jeton</Btn>
    </div>
    {fresh && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 8, border: "1px solid " + T.line, background: T.panel }}>
      <div style={{ fontSize: FZ.sm, color: T.ink900, marginBottom: 6 }}>Jeton de {fresh.name} : il ne sera plus affiché, transmettez-le maintenant par un message privé</div>
      <code style={{ display: "block", fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink900, overflowWrap: "anywhere", marginBottom: 8 }}>{fresh.token}</code>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn size="sm" onClick={() => copy(fresh.token)}>Copier le jeton</Btn>
        <Btn size="sm" onClick={() => copy(tokCmd)}>Copier la commande avec le jeton</Btn>
      </div>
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
