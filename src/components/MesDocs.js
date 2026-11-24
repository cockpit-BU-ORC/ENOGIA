// v535 (demandé : « des documents de MES / pré-MES à remplir par le client, envoyés par le CdP : être sûr qu'ils ont été traités ; deux lignes pour
// indiquer qu'on a envoyé le document et qu'on l'a reçu rempli et signé, à telle date et à tel emplacement sur le réseau ENOGIA ») :
// dans le passeport ORC (chapitre MES et SAV), un suivi par document : envoyé au client (date, par qui), reçu rempli et signé (date, chemin réseau).
// Données : planning/machines.pass[pj].mesDocs = { pre: { sentAt, sentBy, recvAt, recvBy, path }, mes: { … } }.
import React, { useState } from "react";
import { T, btn } from "../theme";
import { notify } from "./SharedUI";
import { askConfirm } from "../confirm";

export const MES_DOCS = [["pre", "Questionnaire pré-MES"], ["mes", "Document de MES"]];
const today = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? new Date(String(iso).slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR") : "");
// état d'un document : 0 rien, 1 envoyé, 2 reçu signé
export const mesDocState = d => (d && d.recvAt ? 2 : d && d.sentAt ? 1 : 0);

function Step({ label, done, date, by, onDate, onToggle, canEdit, children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "26px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px solid " + T.line }}>
    <input type="checkbox" checked={done} disabled={!canEdit} title={!canEdit ? "Lecture seule" : undefined} onChange={e => onToggle(e.target.checked)} aria-label={label} style={{ width: 18, height: 18, cursor: canEdit ? "pointer" : "default" }} />
    <span style={{ minWidth: 0 }}><b style={{ fontWeight: 600, fontSize: 13 }}>{label}</b>{done && <small style={{ display: "block", fontSize: 12, color: T.ink500 }}>le {fd(date)}{by ? " · " + by : ""}</small>}{children}</span>
    {done && canEdit ? <input type="date" value={String(date || "").slice(0, 10)} onChange={e => onDate(e.target.value)} aria-label={"Date · " + label} style={{ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 12.5, minHeight: 30, padding: "0 6px" }} /> : <span />}
  </div>;
}
export function MesDocs({ P, canEdit, who, onSave }) {
  const docs = (P && P.mesDocs) || {};
  const [path, setPath] = useState(Object.fromEntries(MES_DOCS.map(([k]) => [k, (docs[k] && docs[k].path) || ""])));
  const put = async (k, patch, msg) => { const ok = await onSave({ ...P, mesDocs: { ...docs, [k]: { ...(docs[k] || {}), ...patch } } }); if (ok !== false && msg) notify(msg, "ok"); return ok; };
  const toggle = async (k, step, on, l) => {
    if (!on && !(await askConfirm({ title: "Décocher ?", message: "La date enregistrée pour « " + l + " » sera effacée.", confirmLabel: "Décocher" }))) return;
    if (step === "sent") put(k, on ? { sentAt: today(), sentBy: who || "" } : { sentAt: null, sentBy: null }, on ? l + " : envoyé au client" : null);
    else put(k, on ? { recvAt: today(), recvBy: who || "", ...(docs[k] && docs[k].sentAt ? {} : { sentAt: today(), sentBy: who || "" }) } : { recvAt: null, recvBy: null }, on ? l + " : reçu rempli et signé" : null);
  };
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
    {MES_DOCS.map(([k, l]) => { const d = docs[k] || {}, st = mesDocState(d);
      return <section key={k} aria-label={l} style={{ background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}><b style={{ fontSize: 14, fontWeight: 600 }}>{l}</b><span style={{ flex: 1 }} />
          <span style={{ fontSize: 11.5, fontWeight: 600, borderRadius: 999, padding: "2px 9px", background: st === 2 ? T.emerald100 : st === 1 ? T.amber100 : T.surfaceAlt, color: st === 2 ? T.emerald600 : st === 1 ? T.amber600 : T.ink700 }}>{st === 2 ? "Reçu signé" : st === 1 ? "Attendu du client" : "À envoyer"}</span></div>
        <Step label="Envoyé au client" done={!!d.sentAt} date={d.sentAt} by={d.sentBy} canEdit={canEdit} onToggle={on => toggle(k, "sent", on, l)} onDate={v => put(k, { sentAt: v || today() })} />
        <Step label="Reçu rempli et signé" done={!!d.recvAt} date={d.recvAt} by={d.recvBy} canEdit={canEdit} onToggle={on => toggle(k, "recv", on, l)} onDate={v => put(k, { recvAt: v || today() })}>
          {d.recvAt && <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <input value={path[k]} onChange={e => setPath(p => ({ ...p, [k]: e.target.value }))} disabled={!canEdit} placeholder="Emplacement sur le réseau ENOGIA (ex. Z:\…\MES\PJ482)" aria-label={"Emplacement réseau · " + l}
              style={{ flex: 1, minWidth: 0, border: "1px solid " + (d.path ? T.fieldLine : T.amber500), borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontFamily: T.fontMono, fontSize: 12, minHeight: 30, padding: "0 8px" }} />
            {canEdit && <button type="button" disabled={path[k] === (d.path || "")} title={path[k] === (d.path || "") ? "Aucun changement" : undefined} onClick={() => put(k, { path: path[k].trim() }, "Emplacement enregistré")} style={btn("sec", "sm")}>Enregistrer</button>}</span>}
        </Step>
      </section>; })}
  </div>;
}
