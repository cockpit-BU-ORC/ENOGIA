// v577 — Production ORC, lot 3a : « Ordre de conditionnement » porté de l'app « Checklist Montage » (scConditionnement, l. 1067-1232 et
// 5350-5482) : indicateurs, identification, inventaire, emballage, transport, validations, contrôles (COND_CHECKLIST de la référence).
// L'origine n'enregistrait pas la fiche (elle se vidait au rechargement) : ici elle est gardée en brouillon sur l'appareil (enogia_orc_cond).
// Fichier du kit : React, thème, NavIcon et ./ seulement.
import React, { useEffect, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as K from "./stockModel";

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 10, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 40, padding: "0 10px", boxSizing: "border-box", width: "100%" });
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, get color() { return T.ink700; } }; // v624 : accesseurs (clair / sombre)
const grid2 = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 };
const KEY = "enogia_orc_cond";

export function Conditionnement({ ref0, ui, me, onBack }) {
  const [f, setF] = useState(() => { try { const j = JSON.parse(ui.lsGet(KEY) || "null"); return j && Array.isArray(j.rows) ? j : K.condBlank(me); } catch (e) { return K.condBlank(me); } });
  useEffect(() => { const t = setTimeout(() => ui.lsSet(KEY, JSON.stringify(f)), 400); return () => clearTimeout(t); }, [f, ui]);
  const set = (k, v) => setF(o => ({ ...o, [k]: v })), checklist = (ref0 && ref0.COND_CHECKLIST) || [];
  const tx = (k, l, ph, type) => <label style={lab}>{l}<input type={type || "text"} value={f[k]} onChange={e => set(k, e.target.value)} placeholder={ph || ""} style={inp()} /></label>;
  const area = (k, l, ph) => <label style={lab}>{l}<textarea value={f[k]} onChange={e => set(k, e.target.value)} placeholder={ph || ""} rows={2} style={{ ...inp(), minHeight: 56, padding: 8, resize: "vertical" }} /></label>;
  const sel = (k, l, opts) => <label style={lab}>{l}<select value={f[k]} onChange={e => set(k, e.target.value)} style={inp()}>{opts.map(o => <option key={o}>{o}</option>)}</select></label>;
  const row = (i, k, v) => setF(o => ({ ...o, rows: o.rows.map((r, j) => j === i ? { ...r, [k]: v } : r) }));
  const sig = (who, k, v) => setF(o => ({ ...o, sig: { ...o.sig, [who]: { ...o.sig[who], [k]: v } } }));
  const reset = async () => { if (await ui.confirm({ title: "Réinitialiser la fiche de conditionnement ?", message: "Toutes les données de la fiche sont effacées.", confirmLabel: "Réinitialiser", danger: true })) { const old = f; setF(K.condBlank(me)); ui.notify("Fiche réinitialisée", "info", { label: "Annuler", onClick: () => setF(old) }); } };
  const brut = parseFloat(f.poidsBrut);
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ ...card(), flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}><div style={{ flex: 1, minWidth: 200 }}><b style={{ fontSize: FZF.lg }}>Ordre de conditionnement</b><div style={{ fontSize: 12, color: T.ink500 }}>Préparation au départ machine ORC · brouillon gardé sur cet appareil</div></div>
      <button type="button" onClick={onBack} style={btn()}><NavIcon name="caretLeft" size={15} />Retour</button></div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <div style={card()}><b style={{ fontSize: 24, fontVariantNumeric: "tabular-nums" }}>{f.rows.length}</b><span style={{ fontSize: 12, color: T.ink500 }}>Colis / éléments</span></div>
      <div style={card()}><b style={{ fontSize: 24, fontVariantNumeric: "tabular-nums" }}>{brut ? brut + " kg" : "— kg"}</b><span style={{ fontSize: 12, color: T.ink500 }}>Poids total estimé</span></div></div>
    <section aria-label="Identification" style={card()}><b>1 — Identification machine / projet</b>
      <div style={grid2}>{tx("proj", "Référence projet", "PJxxx")}{tx("serie", "N° de série machine", "ORC-2025-xxx")}{tx("modele", "Type / modèle ORC", "ex. ENO-30kW-HT")}{tx("power", "Puissance nominale (kW)", "30", "number")}{tx("date", "Date de préparation", "", "date")}{tx("resp", "Responsable préparation", "Prénom NOM")}</div>
      {area("obs", "Observations générales", "Remarques sur la machine, particularités de cette commande…")}</section>
    <section aria-label="Inventaire" style={card()}><b>2 — Inventaire et liste des composants</b>
      <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["#", "Désignation", "Réf. interne", "Qté", "Poids (kg)", "État", ""].map((h, i) => <th key={i} style={{ textAlign: "left", fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 6px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
        <tbody>{f.rows.map((r, i) => <tr key={r.k}><td style={{ padding: 6, color: T.ink500 }}>{i + 1}</td>
          <td style={{ padding: 6 }}><input aria-label={"Désignation " + (i + 1)} value={r.des} onChange={e => row(i, "des", e.target.value)} placeholder="ex. Évaporateur principal" style={inp()} /></td>
          <td style={{ padding: 6 }}><input aria-label={"Réf. interne " + (i + 1)} value={r.ref} onChange={e => row(i, "ref", e.target.value)} placeholder="REF-xxx" style={{ ...inp(), width: 110 }} /></td>
          <td style={{ padding: 6 }}><input aria-label={"Quantité " + (i + 1)} type="number" min="1" value={r.qty} onChange={e => row(i, "qty", e.target.value)} style={{ ...inp(), width: 70 }} /></td>
          <td style={{ padding: 6 }}><input aria-label={"Poids " + (i + 1)} type="number" min="0" value={r.poids} onChange={e => row(i, "poids", e.target.value)} placeholder="0" style={{ ...inp(), width: 90 }} /></td>
          <td style={{ padding: 6 }}><select aria-label={"État " + (i + 1)} value={r.etat} onChange={e => row(i, "etat", e.target.value)} style={{ ...inp(), width: 140 }}><option value="">—</option>{K.COND_ETATS.map(o => <option key={o}>{o}</option>)}</select></td>
          <td style={{ padding: 6 }}><button type="button" onClick={() => setF(o => ({ ...o, rows: o.rows.filter((_, j) => j !== i) }))} aria-label={"Retirer la ligne " + (i + 1)} style={{ ...btn(), minHeight: 36, padding: "0 8px" }}><NavIcon name="trash" size={14} /></button></td></tr>)}</tbody></table></div>
      <button type="button" onClick={() => setF(o => ({ ...o, rows: [...o.rows, K.condRow()] }))} style={{ ...btn(), alignSelf: "flex-start" }}><NavIcon name="plus" size={14} />Ajouter un élément</button></section>
    <section aria-label="Emballage" style={card()}><b>3 — Instructions d'emballage / conditionnement</b>
      <span style={lab}>Type(s) de conditionnement</span>
      <div role="group" aria-label="Types de conditionnement" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{K.COND_TYPES.map(t => { const on = f.types.includes(t); return <button key={t} type="button" aria-pressed={on} onClick={() => set("types", on ? f.types.filter(x => x !== t) : [...f.types, t])} style={btn(on ? "pri" : "sec")}>{t}</button>; })}</div>
      <div style={grid2}>{tx("dims", "Dimensions colis principal (L × l × H cm)", "ex. 280 × 120 × 150")}{tx("poidsBrut", "Poids brut total (kg)", "ex. 1250", "number")}{tx("nbColis", "Nb de colis / unités", "ex. 3", "number")}{sel("marquage", "Marquage / étiquetage", K.COND_MARQUAGE)}</div>
      {area("instr", "Instructions spéciales", "ex. Cuve haute pression — position verticale obligatoire. Purge azote avant fermeture.")}{area("docs", "Documents à inclure dans le colis", "Manuel opérateur, liste de colisage, certificats CE, fiches MSDS…")}</section>
    <section aria-label="Transport" style={card()}><b>4 — Transport et destinataire</b>
      <div style={grid2}>{tx("client", "Client / destinataire final", "Nom société")}{tx("contact", "Contact sur site", "Nom, téléphone")}</div>{area("adresse", "Adresse de livraison", "Rue, ville, pays, code postal")}
      <div style={grid2}>{sel("transport", "Mode de transport", K.COND_TRANSPORT)}{tx("transporteur", "Transporteur / transitaire", "ex. DHL Freight, Geodis…")}{tx("dEnl", "Date d'enlèvement prévue", "", "date")}{tx("dLiv", "Date de livraison prévue", "", "date")}{sel("incoterm", "Incoterms", K.COND_INCOTERMS)}{tx("po", "N° commande achat client", "PO-xxxxx")}</div>
      {area("instrT", "Instructions transport particulières", "ex. Accès chantier restreint, rendez-vous obligatoire, grue à prévoir…")}</section>
    {checklist.length > 0 && <section aria-label="Contrôles" style={card()}><b>Contrôles avant départ</b>
      {checklist.map(g => <div key={g.group}><div style={{ fontSize: 12, fontWeight: 600, color: T.ink500, margin: "6px 0" }}>{g.group}</div>
        {(g.items || []).map((it, i) => { const id = g.group + "|" + i; return <label key={id} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "6px 0", borderTop: "1px solid " + T.line, fontSize: FZF.sm, cursor: "pointer" }}>
          <input type="checkbox" checked={!!f.checks[id]} onChange={e => set("checks", { ...f.checks, [id]: e.target.checked })} style={{ width: 20, height: 20, flexShrink: 0 }} /><span>{it.text}{it.note && <span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{it.note}</span>}</span></label>; })}</div>)}</section>}
    <section aria-label="Validations" style={card()}><b>5 — Validations et signatures</b>
      <div style={grid2}>{[["prep", "Préparé par"], ["qc", "Vérifié par (QC)"], ["ok", "Approuvé par"]].map(([k, l]) => <div key={k} style={{ background: T.surface, borderRadius: 14, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
        <b style={{ fontSize: 12 }}>{l}</b><input aria-label={l + " : nom"} value={f.sig[k].n} onChange={e => sig(k, "n", e.target.value)} placeholder="Nom et prénom" style={inp()} /><input aria-label={l + " : date"} type="date" value={f.sig[k].d} onChange={e => sig(k, "d", e.target.value)} style={inp()} /></div>)}</div>
      {area("comment", "Commentaire de validation", "Remarques éventuelles avant expédition…")}</section>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" onClick={() => { ui.notify(K.condSummary(f, checklist).replace(/\n/g, " · "), "info"); ui.print(); }} style={btn("pri")}><NavIcon name="printer" size={15} />Exporter la fiche</button>
      <button type="button" onClick={reset} style={btn()}>Réinitialiser</button></div>
  </div>);
}
