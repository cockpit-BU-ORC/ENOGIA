// v676 : Passeport ORC › Réglages — pompes cycle proposées, reprises du récapitulatif du BE (BE003-DC004, feuille « Détail »).
// Le fichier Excel est lu dans le navigateur (ExcelJS), montré en aperçu, et n'est enregistré dans machines.pumpCycle qu'après « Oui »
// du propriétaire ; jamais de prix (pumpCycle.js). Les propositions apparaissent ensuite dans le passeport, la fiche de lancement de fab
// et Configurations, selon la gamme de chaque machine.
import React, { useRef, useState } from "react";
import { T, btn } from "../theme";
import { Pill, notify } from "./SharedUI";
import { isOwner } from "../roles";
import { readPumpRows, pumpListOf, pumpValue } from "../pumpCycle";

const fdt = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");

function PumpTable({ list }) {
  return <div style={{ overflowX: "auto", minWidth: 0 }}><table className="pp2-tab" style={{ width: "100%" }}>
    <thead><tr><th>Gamme</th><th>Pression</th><th>Point de fonctionnement</th><th>Bascule</th><th>Pompe proposée</th><th>Référence</th></tr></thead>
    <tbody>{list.map((p, i) => <tr key={i}><th scope="row" style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{p.size} {p.temp}</th><td>{p.pres}</td><td>{p.point || "—"}</td><td>{p.switch || "—"}</td>
      <td style={{ whiteSpace: "normal" }}>{pumpValue(p)}</td><td style={{ fontVariantNumeric: "tabular-nums" }}>{p.ref || "—"}</td></tr>)}</tbody></table></div>;
}

export function PumpCycleSettings({ doc, api, authorName }) {
  const cur = (doc && doc.pumpCycle) || null, list = pumpListOf(doc), owner = isOwner();
  const [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), file = useRef(null);
  const read = async f => {
    if (!f) return; setBusy(true);
    try {
      const [{ readRaiXlsx }, { loadExcel }] = await Promise.all([import("../raiImport"), import("../exportExcel")]);
      const { sheets } = await readRaiXlsx(f, loadExcel), r = readPumpRows(sheets);
      if (!r || !r.list.length) notify("Ce fichier n'a pas le tableau du récapitulatif des pompes cycle (colonnes « Gamme ORC » et « Description pompe »)", "warn");
      else setDraft({ ...r, src: f.name });
    } catch (e) { console.error(e); notify("Lecture du fichier impossible : " + (e && e.message), "error"); }
    setBusy(false); if (file.current) file.current.value = "";
  };
  const apply = async () => {
    const prev = cur, next = { list: draft.list, src: draft.src, sheet: draft.sheet, at: new Date().toISOString(), by: authorName || "" };
    const ok = await api.savePumpCycle(next); if (ok === false) return; setDraft(null);
    notify(draft.list.length + " pompes proposées dans les passeports", "ok", { label: "Annuler", onClick: () => api.savePumpCycle(prev || null) });
  };
  return <section className="pp2-box" aria-labelledby="pp2-s-pump">
    <div className="pp2-sh"><h3 id="pp2-s-pump">Pompes cycle proposées</h3>
      <span className="pp2-sub">{list.length ? list.length + " lignes · " + (cur.src || "récapitulatif BE") + (cur.at ? " · repris le " + fdt(cur.at) : "") + (cur.by ? " par " + cur.by : "") : "récapitulatif BE003-DC004 pas encore repris"}</span></div>
    <p className="pp2-sub" style={{ margin: "0 0 10px" }}>Chaque machine se voit proposer les pompes de sa gamme (taille, LT / MT) dans le passeport, la fiche de lancement de fab et Configurations. Les prix du fichier ne sont pas repris.</p>
    {owner ? <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
      <input ref={file} type="file" accept=".xlsx" aria-label="Récapitulatif sélection pompes cycle (Excel)" style={{ display: "none" }} onChange={e => read(e.target.files && e.target.files[0])} />
      <button type="button" style={btn("sec", "sm")} disabled={busy} title={busy ? "Lecture en cours" : undefined} onClick={() => file.current && file.current.click()}>{busy ? "Lecture…" : list.length ? "Reprendre une nouvelle version (Excel)" : "Reprendre le récapitulatif (Excel)"}</button>
      <span className="pp2-sub">BE003-DC004 « Récapitulatif sélection pompes cycle », feuille Détail</span></div>
      : <p className="pp2-sub" style={{ margin: "0 0 10px" }}>Seul le propriétaire reprend une nouvelle version du récapitulatif</p>}
    {draft && <div style={{ background: T.surface, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 10, marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><Pill tone="info">Aperçu</Pill><b style={{ fontWeight: 600 }}>{draft.src}</b>
        <span className="pp2-sub">{draft.list.length} lignes lues{draft.sheet ? " · feuille " + draft.sheet : ""}{list.length ? " · remplacent les " + list.length + " lignes actuelles" : ""}</span></div>
      <PumpTable list={draft.list} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" style={btn("pri", "sm")} onClick={apply}>Oui, proposer ces pompes</button>
        <button type="button" style={btn("sec", "sm")} onClick={() => setDraft(null)}>Annuler</button></div>
    </div>}
    {!draft && list.length > 0 && <PumpTable list={list} />}
  </section>;
}
