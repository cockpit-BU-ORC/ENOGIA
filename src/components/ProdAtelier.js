// v544 — Page « Production atelier ». La partie entre les repères DÉBUT PAGE / FIN PAGE est développée par une autre personne
// avec son propre Claude (npm run kit:production → kit-production/ ; retour : npm run import:production -- "<fichier>").
// Garde-fous : la page ne reçoit que `rows` (planning gelé, lecture seule), `doc` (son document planning/prodAtelier), `api`
// (put / del / setParams filtrés par src/prodAtelierSafe.js), `canEdit`, `owner`, `me` ; elle tourne dans un PageGuard ;
// l'import refuse tout ce qui sort de ce cadre et remet l'ancienne page si le build ou les tests échouent.
// La partie après FIN PAGE (accès à la page, réservé au propriétaire) reste au site et n'est jamais dans le kit.
import React, { useEffect, useMemo, useRef, useState } from "react"; // eslint-disable-line no-unused-vars -- la page du kit peut se servir de chacun
import { T, FZF } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";

// ===== DÉBUT PAGE (kit Production : tout ce qui suit jusqu’à FIN PAGE est échangé avec le Claude du responsable production — scripts/prodatelier-kit.js / prodatelier-import.js) =====
// Étapes de l'atelier (état du planning) et libellés
export const ATELIER_ETATS = ["MONTAGE", "ELEC", "TESTS", "PACKAGING"];
export const ETAT_LABEL = { MONTAGE: "Montage méca", ELEC: "Montage élec", TESTS: "Tests", PACKAGING: "Packaging" };
const fdP = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const daysP = (a, b) => Math.round((new Date(String(a).slice(0, 10) + "T12:00:00") - new Date(String(b).slice(0, 10) + "T12:00:00")) / 864e5);
// Machines à l'atelier (triées par départ) et arrivées des 6 prochaines semaines
export function atelierRows(rows, today) {
  const L = rows || [];
  return {
    inShop: L.filter(r => ATELIER_ETATS.includes(r.etat)).slice().sort((a, b) => String(a.depart || "9").localeCompare(String(b.depart || "9"))),
    coming: L.filter(r => !ATELIER_ETATS.includes(r.etat) && r.etat !== "SHIPPED" && r.arrivee && daysP(r.arrivee, today) <= 42).slice().sort((a, b) => String(a.arrivee).localeCompare(String(b.arrivee))),
  };
}
const cardP = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "14px 16px" });
const btnP = (pri) => ({ border: pri ? "none" : "1px solid " + T.line, background: pri ? T.navy900 : T.card, color: pri ? T.onFill : T.ink900, borderRadius: 10, minHeight: 32, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer" });
const inpP = () => ({ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 32, padding: "0 8px", boxSizing: "border-box" });

export function ProdAtelier({ doc, api, rows, canEdit, owner, me }) {
  const [tab, setTab] = useState("atelier"), [t, setT] = useState(""), [pj, setPj] = useState(""), [undo, setUndo] = useState(null);
  const today = new Date().toLocaleDateString("sv-SE");
  const { inShop, coming } = useMemo(() => atelierRows(rows, today), [rows, today]);
  const taches = Object.entries((doc && doc.taches) || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => (a.done - b.done) || String(a.at || "").localeCompare(String(b.at || "")));
  const add = () => { if (!t.trim()) return; api.put("taches", "t" + Date.now().toString(36), { t: t.trim(), pj, done: false, at: new Date().toISOString(), by: me || "" }); setT(""); setPj(""); };
  const TABS = [["atelier", "À l'atelier · " + inShop.length], ["arrivees", "Arrivées · " + coming.length], ["taches", "Tâches · " + taches.filter(x => !x.done).length]];
  return (<div style={{ display: "flex", flexDirection: "column", gap: 14, fontFamily: T.font, color: T.ink900 }}>
    <PageHead title="Production atelier" sub="Machines à l'atelier, arrivées et tâches de production" />
    <div role="tablist" aria-label="Production atelier" style={{ display: "flex", gap: 18, borderBottom: "1px solid " + T.line }}>
      {TABS.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} style={{ border: "none", background: "transparent", padding: "8px 0", minHeight: 36, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === id ? 600 : 500, color: tab === id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (tab === id ? T.ink900 : "transparent") }}>{l}</button>)}
    </div>
    {tab === "atelier" && <div style={cardP()}>
      {inShop.length ? <table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["PJ", "Client", "Gamme", "Étape", "Tests", "Départ"].map(h => <th key={h} style={{ textAlign: "left", fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
        <tbody>{inShop.map(r => <tr key={r.pj}>{[<b key="p" style={{ fontFamily: T.fontMono }}>{r.pj}</b>, r.nomProjet || "—", r.gamme || "—", ETAT_LABEL[r.etat] || r.etat, fdP(r.tests), fdP(r.depart)].map((v, i) => <td key={i} style={{ padding: "8px", borderBottom: "1px solid " + T.line, fontVariantNumeric: "tabular-nums" }}>{v}</td>)}</tr>)}</tbody></table>
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune machine à l'atelier</p>}
    </div>}
    {tab === "arrivees" && <div style={cardP()}>
      {coming.length ? coming.map(r => { const d = daysP(r.arrivee, today); return <div key={r.pj} style={{ display: "flex", gap: 12, alignItems: "center", minHeight: 40, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}>
        <b style={{ fontFamily: T.fontMono, width: 80 }}>{r.pj}</b><span style={{ flex: 1 }}>{r.nomProjet || "—"} · {r.gamme || "—"}</span>
        <span style={{ color: d < 0 ? T.red600 : T.ink700, fontWeight: d < 0 ? 600 : 400 }}>{fdP(r.arrivee)} · {d < 0 ? "dépassée de " + -d + " j" : d === 0 ? "aujourd'hui" : "dans " + d + " j"}</span></div>; })
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune arrivée dans les 6 prochaines semaines</p>}
    </div>}
    {tab === "taches" && <div style={cardP()}>
      {canEdit && <form onSubmit={e => { e.preventDefault(); add(); }} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <input aria-label="Nouvelle tâche" value={t} onChange={e => setT(e.target.value)} placeholder="Nouvelle tâche" style={{ ...inpP(), flex: "1 1 240px" }} />
        <select aria-label="PJ concerné" value={pj} onChange={e => setPj(e.target.value)} style={inpP()}><option value="">PJ (facultatif)</option>{(rows || []).map(r => <option key={r.pj} value={r.pj}>{r.pj}</option>)}</select>
        <button type="submit" disabled={!t.trim()} title={t.trim() ? undefined : "Écrivez d'abord la tâche"} style={btnP(true)}>Ajouter</button></form>}
      {taches.length ? taches.map(x => <div key={x.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 38, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}>
        <input type="checkbox" aria-label={"Fait : " + x.t} checked={!!x.done} disabled={!canEdit} onChange={() => api.put("taches", x.id, { ...x, id: undefined, done: !x.done })} />
        <span style={{ flex: 1, color: x.done ? T.ink500 : T.ink900, textDecoration: x.done ? "line-through" : "none" }}>{x.t}</span>
        {x.pj && <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink700 }}>{x.pj}</span>}
        {canEdit && <button type="button" onClick={() => { api.del("taches", x.id); setUndo(x); }} aria-label={"Retirer : " + x.t} title="Retirer" style={{ ...btnP(false), minHeight: 28, padding: "0 8px" }}><NavIcon name="close" size={14} /></button>}</div>)
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune tâche</p>}
      {undo && <div role="status" style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, fontSize: FZF.sm, color: T.ink700 }}>Tâche retirée : {undo.t}
        <button type="button" onClick={() => { const { id, ...rest } = undo; api.put("taches", id, rest); setUndo(null); }} style={btnP(false)}>Annuler</button></div>}
    </div>}
  </div>);
}
// ===== FIN PAGE =====

// ── Partie du site (jamais dans le kit) : accès à la page, réservé au propriétaire
export function ProdAtelierAccess({ doc, setAccess }) {
  const [v, setV] = useState(""), list = (doc && Array.isArray(doc.access) ? doc.access : []);
  const add = () => { const a = v.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(a) || list.includes(a)) return; setAccess([...list, a]); setV(""); };
  return (<details style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "10px 16px", fontFamily: T.font, color: T.ink900 }}>
    <summary style={{ cursor: "pointer", fontSize: FZF.sm, fontWeight: 600, minHeight: 28 }}>Accès à la page (vous seul) · {list.length} personne{list.length > 1 ? "s" : ""}</summary>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
      {list.map(a => <span key={a} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13, background: T.surface, borderRadius: 999, padding: "2px 4px 2px 10px" }}>{a}
        <button type="button" onClick={() => setAccess(list.filter(x => x !== a))} aria-label={"Retirer " + a} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, minWidth: 24, minHeight: 24 }}><NavIcon name="close" size={12} /></button></span>)}
      <input aria-label="Adresse à ajouter" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} placeholder="prenom.nom@enogia.com" style={{ ...inpP(), minWidth: 220 }} />
      <button type="button" onClick={add} style={btnP(false)}>Ajouter</button>
    </div>
    <p style={{ margin: "8px 0 0", fontSize: 12, color: T.ink500 }}>Ces personnes voient la page dans le menu et peuvent y enregistrer. La page n'écrit que dans son propre document</p>
  </details>);
}
