// v835 (maquette v835-passeport-sizer validée : « Go, code-la ») : le sizer du PJ dans le bloc Design de « Configuration machine » —
// une tuile (référence + indice, comme le PMD) qui se déplie : chiffres clés, boucles et échangeurs, turbine et pompe, indices.
// Import : le PDF du sizer (v836, pdf.js) ou le .xlsm du dossier 041-Sizer, lu dans le navigateur (« Output Projet » seulement), aperçu puis « Enregistrer ».
import React, { useRef, useState } from "react";
import { T, btn } from "../theme";
import { notify } from "./SharedUI";
import { dateWords } from "../dateWords";
import { readSizer, readSizerText, putSizer, sizerChanges, fmtN } from "../sizer";

const samePj = (ref, pj) => !ref || !pj || String(ref).split("-")[0].toUpperCase() === String(pj).split("-")[0].toUpperCase();
const lab = () => ({ fontSize: 12, color: T.ink500 }); // accesseurs : suivent le clair / sombre (V346)
const th = () => ({ fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: "right", padding: "0 6px", height: 32, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap" });
const td = (n = true) => ({ fontSize: 13, textAlign: n ? "right" : "left", padding: "0 6px", height: 34, borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: T.ink900 });
const u = (n, unit, d = 1) => (n == null ? "—" : fmtN(n, d) + (unit ? " " + unit : ""));

function Figures({ v }) {
  const K = [["Puissance nette", fmtN(v.net), "kWe", v.netOrc != null && v.units > 1 ? fmtN(v.netOrc) + " kWe par ORC" : ""],
    ["Brute turbine", fmtN(v.gross), "kWe", v.internal != null ? "consommation interne " + fmtN(v.internal) + " kW" : ""],
    ["Chaleur entrante", fmtN(v.hot && v.hot.p, 0), "kWth", v.units > 1 && v.hot && v.hot.p != null ? fmtN(v.hot.p / v.units, 0) + " kWth par ORC" : ""],
    ["Rendement net", fmtN(v.netPct, 2), "%", v.grossPct != null ? "brut " + fmtN(v.grossPct, 2) + " %" : ""]];
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12, margin: "12px 0 4px" }}>
    {K.map(([l, n, un, s]) => <div key={l}><span style={{ ...lab(), display: "block" }}>{l}</span>
      <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: 22, fontVariantNumeric: "tabular-nums", color: T.ink900 }}>{n}</b><span style={{ ...lab(), marginLeft: 3 }}>{un}</span>
      {s && <span style={{ ...lab(), display: "block" }}>{s}</span>}</div>)}
  </div>;
}

function Detail({ v }) {
  const L = [["Boucle chaude", v.hot, T.amber600], ["Boucle froide", v.cold, T.info600]];
  const H = [["Évaporateur", v.evap], ["Condenseur", v.cond]];
  const kv = [["Rapport de pression", fmtN(v.pratio, 2)], ["Injecteurs ouverts", v.openInj != null ? v.openInj + (v.maxInj != null ? " sur " + v.maxInj : "") : "—"],
    ["Section " + (v.units > 1 ? "par ORC" : ""), u(v.units > 1 ? v.sectionOrc : v.section, "mm²", 0)], ["Injecteur recommandé", v.injector || "—"], ["Roue recommandée", v.wheel || "—"],
    ["Pompe recommandée", v.pump || "—"], ["ΔP pompe", u(v.pumpDp, "bar", 2)], ["Puissance pompe", v.units > 1 && v.pumpKwOrc != null ? u(v.pumpKwOrc, "kWe / ORC", 2) : u(v.pumpKw, "kWe", 2)]];
  return <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
    <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
      <thead><tr><th aria-label="Boucle ou échangeur" style={{ ...th(), textAlign: "left" }} /><th style={th()}>Entrée</th><th style={th()}>Sortie</th><th style={th()}>Débit</th><th style={th()}>Puissance</th></tr></thead>
      <tbody>{L.map(([l, x, c]) => x && <tr key={l}><td style={td(false)}><i aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, borderRadius: 4, background: c, marginRight: 6 }} />{l}</td>
        <td style={td()}>{u(x.tin, "°C")}</td><td style={td()}>{u(x.tout, "°C")}</td><td style={td()}>{u(x.q, "t/h")}</td><td style={td()}>{u(x.p, "kWth", 0)}</td></tr>)}
        {H.map(([l, x]) => <tr key={l}><td style={td(false)}>{l}</td><td style={td()}>{u(x.tin, "°C")}</td><td style={td()}>{u(x.tout, "°C")}</td><td style={td()}>{u(x.flow, "kg/s")}</td><td style={td()}>{u(x.p, "bar", 2)}</td></tr>)}</tbody></table>
      <p style={{ ...lab(), margin: "6px 0 0" }}>Valeurs de l'installation{v.units > 1 ? " (" + v.units + " ORC)" : ""} · évaporateur et condenseur côté fluide{v.fluid ? " (" + v.fluid + ")" : ""}, pression en dernière colonne</p></div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", columnGap: 24 }}>
      {kv.map(([k, x]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "7px 0", borderBottom: "1px solid " + T.line, fontSize: 13 }}><span style={{ color: T.ink700 }}>{k}</span>
        <b style={{ fontWeight: 600, textAlign: "right", fontVariantNumeric: "tabular-nums", color: T.ink900, overflowWrap: "anywhere" }}>{x}</b></div>)}</div>
  </div>;
}

export function SizerPanel({ pj, S, gaps, canEdit, onSave, authorName, P0, onRo }) {
  const [open, setOpen] = useState(false), [prev, setPrev] = useState(null), [busy, setBusy] = useState(false), fileRef = useRef(null);
  const cur = S && S.cur, v = cur && cur.v;
  const pickFile = () => { if (!canEdit) { onRo && onRo(); return; } fileRef.current && fileRef.current.click(); };
  const onFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setBusy(true);
    try { let r; // v836 : le PDF du sizer d'abord (pdf.js servi par le site), le .xlsm reste accepté
      if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") { const { readPdfLines } = await import("../sizerPdf"); r = readSizerText(await readPdfLines(f), f.name); }
      else { const [{ loadExcel }, { readRaiXlsx }] = await Promise.all([import("../exportExcel"), import("../raiImport")]); const { sheets } = await readRaiXlsx(f, loadExcel); r = readSizer(sheets, f.name); }
      if (r.error) notify(r.error, "error"); else { setPrev(r); setOpen(true); }
    } catch (err) { notify("Le fichier n'a pas pu être lu : " + (err && err.message ? err.message : "format inconnu"), "error"); }
    setBusy(false); };
  const save = async () => { const next = putSizer(P0, prev, { by: authorName || "" }); const ok = await onSave(next, P0);
    if (ok !== false) { setPrev(null); notify("Sizer indice " + (prev.idx || "?") + " enregistré", "ok", { label: "Annuler", onClick: () => onSave(P0, next) }); } };
  const head = cur ? <>
      <span style={{ display: "flex", justifyContent: "space-between", gap: 8, ...lab() }}><span>Sizer</span><span>{[cur.by, cur.at && dateWords(cur.at)].filter(Boolean).join(" · ")}</span></span>
      <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: 15, color: T.ink900, overflowWrap: "anywhere" }}>{cur.ref || cur.file || "Sizer"}{cur.idx && <span aria-label={"indice " + cur.idx} style={{ display: "inline-block", fontSize: 12, fontWeight: 600, border: "1px solid currentColor", borderRadius: 5, padding: "0 5px", marginLeft: 6, verticalAlign: 1 }}>{cur.idx}</span>}</b>
      <span style={{ ...lab(), display: "block" }}>{[v.net != null && fmtN(v.net) + " kWe net", v.product && (v.units > 1 ? v.units + " × " : "") + v.product, gaps ? gaps + " écart" + (gaps > 1 ? "s" : "") + " avec la configuration" : "conforme à la configuration"].filter(Boolean).join(" · ")}</span></>
    : <><span style={lab()}>Sizer</span><b style={{ fontSize: 14, fontWeight: 500, color: T.ink700 }}>Pas encore de sizer</b><span style={{ ...lab(), display: "block" }}>{canEdit ? "Importez le PDF du sizer (dossier 041-Sizer)" : "le chef de projet l'importe"}</span></>;
  return <div style={{ marginBottom: 10 }}>
    <input ref={fileRef} type="file" accept=".pdf,application/pdf,.xlsm,.xlsx" onChange={onFile} style={{ display: "none" }} aria-label="Fichier du sizer (PDF ou .xlsm)" />
    <button type="button" className="e-hov" onClick={cur ? () => setOpen(!open) : pickFile} aria-expanded={cur ? open : undefined}
      style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "block", width: "100%", padding: "8px 12px", borderRadius: 12, background: T.surface, boxShadow: "inset 0 0 0 1px " + (gaps ? T.amber500 : T.line) }}>
      {busy ? <span style={lab()}>Lecture du sizer…</span> : head}</button>
    {prev && <div role="group" aria-label="Aperçu du sizer à importer" style={{ marginTop: 8, padding: "12px 14px", borderRadius: 12, background: T.card, boxShadow: "inset 0 0 0 1px " + T.line }}>
      <b style={{ fontSize: 14, fontWeight: 600 }}>Indice {prev.idx || "?"} · {prev.file}</b>
      {!samePj(prev.ref, pj) && <p style={{ margin: "4px 0 0", fontSize: 13, color: T.red600 }}>Ce sizer est celui de {String(prev.ref).split("-")[0]}, pas de {pj}</p>}
      {cur && cur.idx === prev.idx && cur.ref === prev.ref && <p style={{ margin: "4px 0 0", fontSize: 13, color: T.ink700 }}>Même indice que le sizer en vigueur : ses valeurs seront remplacées</p>}
      {cur && (() => { const c = sizerChanges(cur.v, prev.v); return <p style={{ margin: "4px 0 0", fontSize: 13, color: T.ink700 }}>{c.length ? "Change : " + c.join(" · ") : "Aucun chiffre clé ne change"}</p>; })()}
      <Figures v={prev.v} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}><button type="button" onClick={save} style={btn("pri", "sm")}>Enregistrer l'indice {prev.idx || ""}</button>
        <button type="button" onClick={() => setPrev(null)} style={btn("ghost", "sm")}>Annuler</button></div>
      <p style={{ ...lab(), margin: "8px 0 0" }}>Seule la page « Output Projet » est lue (PDF, ou feuille du .xlsm avec la pompe recommandée) ; les prix ne le sont jamais. Le fichier n'est pas gardé.</p>
    </div>}
    {cur && open && !prev && <section aria-label={"Sizer indice " + (cur.idx || "")} style={{ marginTop: 8, padding: "12px 14px", borderRadius: 12, background: T.card, boxShadow: "inset 0 0 0 1px " + T.line }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
        <span><b style={{ fontSize: 14, fontWeight: 600 }}>Sizer du projet{cur.idx ? " · indice " + cur.idx : ""}</b><span style={{ ...lab(), display: "block" }}>{cur.file}{cur.at ? " · importé le " + dateWords(cur.at) : ""}{cur.by ? " par " + cur.by : ""}</span></span>
        <span style={{ display: "flex", gap: 8 }}>{canEdit && <button type="button" onClick={pickFile} style={btn("sec", "sm")}>Nouvel indice…</button>}<button type="button" onClick={() => setOpen(false)} style={btn("ghost", "sm")}>Réduire</button></span></div>
      <Figures v={v} />
      <Detail v={v} />
      {(S.hist || []).length > 0 && <p style={{ ...lab(), margin: "10px 0 0" }}>Indices précédents : {S.hist.map(h => (h.idx || "?") + (h.at ? " du " + dateWords(h.at) : "") + (h.changes && h.changes.length ? ", ensuite " + h.changes.slice(0, 3).join(", ") : "")).join(" · ")}</p>}
    </section>}
  </div>;
}
