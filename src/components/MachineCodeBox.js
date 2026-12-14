// v768 : code machine dans la fiche de lancement de fab — calculé à partir des choix, modifiable à la main (le code à la main l'emporte)
import React, { useState } from "react";
import { T, FZ, btn } from "../theme";
import { notify } from "./SharedUI";
import { AF } from "../autoFocusOk";
import { DESIGN_FIELDS } from "../launchFab";

const PICK = Object.fromEntries(DESIGN_FIELDS.filter(f => ["fluide", "normes", "vannesBC", "special"].includes(f.id)).map(f => [f.id, f.opts]));

const dw = iso => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }); };
const link = { all: "unset", cursor: "pointer", get color() { return T.ink700; }, /* v857 : accesseur */ textDecoration: "underline", textUnderlineOffset: 3, fontSize: FZ.sm, padding: "4px 0" };

// onPick(id, valeur) : les choix propres au code (fluide, normes, vannes, machine spéciale) se font dans la table
export function MachineCodeBox({ mc, canEdit, onSave, onPick, who }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(""), [open, setOpen] = useState(false);
  const copy = () => { try { navigator.clipboard.writeText(mc.code); notify("Code copié", "ok"); } catch (e) { notify("Copie impossible : sélectionnez le code", "error"); } };
  const save = () => { const s = v.trim().toUpperCase(); setEdit(false); if (!s || s === mc.calc) { onSave(null); return; } onSave({ v: s, by: who || "", at: new Date().toISOString() }); };
  const big = (s, red) => <span style={{ fontFamily: T.fontMono, fontSize: FZ.lg, fontWeight: 500, letterSpacing: "0.02em", color: T.ink900 }}>
    {String(s).split("").map((ch, i) => ch === "?" && red ? <span key={i} style={{ color: T.red600 }}>?</span> : ch)}</span>;
  return <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
      {edit ? <input autoFocus={AF} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") setEdit(false); }}
        aria-label="Code machine écrit à la main" style={{ fontFamily: T.fontMono, fontSize: FZ.md, minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, minWidth: 240 }} />
        : big(mc.code, !mc.manual)}
      {edit ? <><button type="button" onClick={save} style={btn("sec", "sm")}>Enregistrer</button><button type="button" onClick={() => setEdit(false)} style={btn("ghost", "sm")}>Annuler</button></>
        : <>{canEdit && <button type="button" onClick={() => { setV(mc.code.replace(/\?/g, "")); setEdit(true); }} style={link}>Modifier à la main</button>}
          <button type="button" onClick={copy} style={link}>Copier</button>
          {canEdit && mc.manual && <button type="button" onClick={() => onSave(null)} style={link}>Reprendre le code calculé</button>}</>}
    </div>
    {mc.manual ? <div style={{ fontSize: FZ.sm, color: mc.diff.length ? T.amber600 : T.ink500 }}>
      Écrit à la main{mc.manual.by ? " par " + mc.manual.by : ""}{mc.manual.at ? " le " + dw(mc.manual.at) : ""}
      {mc.diff.length ? " · diffère du calcul (" + mc.calc + ") sur " + mc.diff.join(", ") : " · identique au calcul"}</div>
      : mc.missing.length > 0 && <button type="button" onClick={() => setOpen(true)} style={{ ...link, color: T.red600, justifySelf: "start" }}>À choisir : {mc.missing.map(p => (p.label === "PLC" ? p.label : p.label.toLowerCase())).join(", ")}</button>}
    <details open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary style={{ cursor: "pointer", fontSize: FZ.sm, color: T.ink500 }}>D'où vient chaque lettre</summary>
      <table style={{ borderCollapse: "collapse", marginTop: 6, fontSize: FZ.sm, width: "100%" }}>
        <thead><tr>{["Lettre", "Choix", "Vient de"].map(h => <th key={h} scope="col" style={{ textAlign: "left", fontWeight: 500, color: T.ink500, padding: "4px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
        <tbody>{mc.parts.map(p => <tr key={p.k} style={{ borderBottom: "1px solid " + T.line }}>
          <td style={{ padding: "6px 8px", fontFamily: T.fontMono, color: p.code ? T.ink900 : T.red600 }}>{p.code || "?"}</td>
          <td style={{ padding: "6px 8px", color: p.code ? T.ink900 : T.red600 }}>{onPick && canEdit && PICK[p.id]
            ? <select value={PICK[p.id].includes(p.txt) ? p.txt : ""} onChange={e => onPick(p.id, e.target.value)} aria-label={p.label} style={{ minHeight: 28, borderRadius: 8, border: "1px solid " + (p.code ? T.line : T.red600), background: T.card, color: T.ink900, fontSize: FZ.sm, padding: "0 6px" }}>
              <option value="">à choisir</option>{PICK[p.id].map(o => <option key={o} value={o}>{o}</option>)}</select>
            : p.code ? p.txt : p.txt ? "« " + p.txt + " » n'est pas dans la table" : "à choisir"}</td>
          <td style={{ padding: "6px 8px", color: T.ink500 }}>{p.src}</td></tr>)}</tbody>
      </table>
    </details>
  </div>;
}
