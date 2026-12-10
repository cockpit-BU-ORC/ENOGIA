// v669 : « Tableau des configurations » (Besoins turbines, propriétaire) — le « Tableau configuration machines » téléchargé en CSV
// (vraies données, jamais dans le dépôt) se charge ici ; chaque machine se valide par « Oui » ou s'écarte par « Non ». Un « Oui » remplit
// la roue, l'injecteur et les bouchages prévus de la fiche projet (cases vides seulement, sauf « Remplacer ») ; calculs dans turbSheetImport.js.
import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { glassPanel, T, FZF as FZ, btn } from "../theme";
import { NavIcon, Segmented } from "./SharedUI";
import { askConfirm } from "../confirm";
import { parseCsv, readCfgSheet, cfgSheetStates } from "../turbSheetImport";

const VIEWS = [["doute", "À confirmer"], ["sure", "Sûres"], ["conflit", "Différentes dans le site"], ["fait", "Déjà dans le site"], ["non", "Écartées"]];
const viewOf = (x, no) => (no[x.pj] ? "non" : x.st === "fait" ? "fait" : x.st === "conflit" ? "conflit" : x.doubt ? "doute" : "sure");
const LBL = { turbRoue: "roue", turbInj: "injecteur", turbInjB: "bouchages" };
const cell = (x, k) => { const w = x.want[k], c = x.cur[k], has = w != null && w !== "";
  if (!has) return <span style={{ color: T.ink300 }}>—</span>;
  const same = String(c == null ? "" : c).toLowerCase() === String(w).toLowerCase(), empty = c == null || c === "";
  return <span><b style={{ fontWeight: 500 }}>{String(w)}</b>{!same && !empty && <div style={{ fontSize: 12, color: T.amber600 }}>site : {String(c)}</div>}{same && <div style={{ fontSize: 12, color: T.emerald600 }}>déjà ainsi</div>}</span>; };

export function TurbSheetDlg({ ctx, version, onApply, onClose }) {
  const [raw, setRaw] = useState(null), [name, setName] = useState(""), [no, setNo] = useState({}), [view, setView] = useState("doute"), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [replace, setReplace] = useState(false);
  const fileRef = useRef(null);
  const list = useMemo(() => (raw ? cfgSheetStates(raw, ctx, replace) : []), [raw, ctx, replace, version]); // eslint-disable-line react-hooks/exhaustive-deps -- version force le recalcul après un enregistrement
  const by = useMemo(() => { const o = {}; list.forEach(x => { const v = viewOf(x, no); (o[v] = o[v] || []).push(x); }); return o; }, [list, no]);
  const L = by[view] || [];
  const onFile = async e => { const f = (e.target.files || [])[0]; e.target.value = ""; if (!f) return; setErr("");
    try { const items = readCfgSheet(parseCsv(await f.text()));
      if (!items.length) { setErr("Aucune machine lue : téléchargez l'onglet Tableau en CSV (colonnes PJ, ACTUEL : Injecteur, ACTUEL : Nb bouchages, ACTUELLE : Roue)"); return; }
      setRaw(items); setName(f.name); setNo({}); const st = cfgSheetStates(items, ctx, replace); setView(st.some(x => x.st === "afaire" && x.doubt) ? "doute" : "sure"); }
    catch (x) { setErr("Fichier illisible : " + (x && x.message)); } };
  const yes = async x => { setBusy(x.pj); await onApply(x); setBusy(""); };
  const allSure = async () => { const S = by.sure || []; if (!S.length) return;
    if (!(await askConfirm({ title: "Valider " + S.length + " machine" + (S.length > 1 ? "s" : ""), message: "La roue, l'injecteur et les bouchages du tableau vont dans la fiche projet de chaque machine (Besoins turbines), seulement là où ils sont vides.", confirm: "Valider" }))) return;
    for (const x of S) { setBusy(x.pj); if (!(await onApply(x))) break; } setBusy(""); };
  const act = view === "sure" || view === "doute" || (view === "conflit" && replace);
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label="Tableau des configurations des machines" className="enogia-modal-pop" onKeyDown={e => { if (e.key === "Escape") onClose(); }} style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(1240px,100%)", maxHeight: "88dvh", display: "flex", flexDirection: "column", fontFamily: T.font, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 10px", flexWrap: "wrap" }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>Tableau des configurations{list.length ? <span style={{ fontWeight: 500, color: T.ink500, fontSize: FZ.sm }}> · {list.length} machines · {name}</span> : null}</div>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={btn(list.length ? "sec" : "pri", "sm")}>{list.length ? "Autre fichier" : "Charger le tableau (CSV)"}</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" aria-label="Tableau configuration machines (CSV)" style={{ display: "none" }} onChange={onFile} />
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn("ghost", "sm"), minWidth: 32 }}><NavIcon name="close" size={16} /></button>
      </div>
      <div style={{ fontSize: 12, color: T.ink500, padding: "0 18px 8px" }}>Dans Google Sheets, onglet Tableau : Fichier › Télécharger › CSV. Colonnes lues : PJ et ACTUEL (injecteur, bouchages, roue) ; les colonnes TARGET ne sont pas reprises. Rien n'est écrit sans « Oui » : la fiche projet reçoit la roue, l'injecteur et les bouchages prévus (lus ensuite partout depuis Turbines), seulement là où ils sont vides.</div>
      {err && <div role="alert" style={{ color: T.red600, fontSize: 13, padding: "0 18px 8px" }}>{err}</div>}
      {list.length > 0 && <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 18px 10px", flexWrap: "wrap" }}>
        <Segmented value={view} onChange={setView} options={VIEWS.map(([k, l]) => [k, l + " · " + ((by[k] || []).length)])} label="Machines à voir" />
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink700 }}><input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} /> Remplacer les valeurs du site</label>
        <span style={{ flex: 1 }} />
        {view === "sure" && (by.sure || []).length > 0 && <button type="button" disabled={!!busy} onClick={allSure} style={btn("pri", "sm")}>Oui à toutes les sûres ({by.sure.length})</button>}
      </div>}
      <div style={{ overflowY: "auto", overflowX: "hidden", minHeight: 0, padding: "0 18px 14px" }}>
        {!list.length ? <div style={{ padding: 28, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Chargez le tableau des configurations (CSV) pour voir ce qui serait repris</div>
          : L.length === 0 ? <div style={{ padding: 24, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Rien dans cette liste</div>
          : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Machine", "Roue", "Injecteur", "Bouchages", "À vérifier", act || view === "non" ? "Décision" : ""].map((h, i) => <th key={i} scope="col" style={{ position: "sticky", top: 0, background: T.card, textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
            <tbody>{L.map(x => <tr key={x.pj} style={{ borderBottom: "1px solid " + T.line, verticalAlign: "top" }}>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}><b style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.pj}</b><div style={{ fontSize: 12, color: T.ink500 }}>{[x.orc, x.sn].filter(Boolean).join(" · ")}</div></td>
              <td style={{ padding: "6px 8px" }}>{cell(x, "turbRoue")}</td>
              <td style={{ padding: "6px 8px" }}>{cell(x, "turbInj")}</td>
              <td style={{ padding: "6px 8px", fontVariantNumeric: "tabular-nums" }}>{cell(x, "turbInjB")}{x.holes ? <div style={{ fontSize: 12, color: T.ink500 }}>sur {x.holes} ouvertures</div> : null}</td>
              <td style={{ padding: "6px 8px", fontSize: 12, color: x.doubt ? T.amber600 : T.ink500, maxWidth: 300 }}>{x.why.join(" · ") || "—"}{Object.keys(x.patch).length > 0 && <div style={{ color: T.ink500 }}>écrit : {Object.keys(x.patch).map(k => LBL[k]).join(", ")}</div>}</td>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{view === "non" ? <button type="button" onClick={() => setNo(o => { const n = { ...o }; delete n[x.pj]; return n; })} style={btn("ghost", "sm")}>Revoir</button>
                : act && Object.keys(x.patch).length ? <span style={{ display: "inline-flex", gap: 6 }}><button type="button" disabled={!!busy} onClick={() => yes(x)} aria-label={"Oui : configuration de " + x.pj} style={btn("pri", "sm")}>{busy === x.pj ? "…" : "Oui"}</button>
                  <button type="button" disabled={!!busy} onClick={() => setNo(o => ({ ...o, [x.pj]: true }))} aria-label={"Non : configuration de " + x.pj} style={btn("sec", "sm")}>Non</button></span> : null}</td>
            </tr>)}</tbody></table>}
      </div>
    </div></div>, document.body);
}
