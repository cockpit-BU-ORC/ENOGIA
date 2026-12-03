// v665 : « Attributions des mails » (Besoins turbines, propriétaire) — le relevé des rapports d'essai des turbines (fichier JSON, hors du
// dépôt) se charge ici ; chaque attribution se valide par « Oui » ou s'écarte par « Non ». Les lignes sûres peuvent se valider d'un coup ;
// les doutes (PJ ambigu, turbine déjà ailleurs dans le site, PJ absent du planning, rapport non conforme) se tranchent une par une.
import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { glassPanel, T, FZF as FZ, btn } from "../theme";
import { NavIcon, Segmented } from "./SharedUI";
import { askConfirm } from "../confirm";
import { readMailAttribs, mailAttribStates } from "../turbMailImport";

const fdY = d => (d ? String(d).slice(8, 10) + "/" + String(d).slice(5, 7) + "/" + String(d).slice(2, 4) : "");
const VIEWS = [["doute", "À confirmer"], ["sure", "Sûres"], ["fait", "Déjà dans le site"], ["non", "Écartées"], ["nopj", "Sans PJ"]];
const viewOf = (x, no) => (no[x.num] ? "non" : x.st === "fait" ? "fait" : x.st === "nopj" ? "nopj" : x.doubt ? "doute" : "sure");

export function TurbMailDlg({ doc, rows, onApply, onClose }) {
  const [raw, setRaw] = useState(null), [name, setName] = useState(""), [no, setNo] = useState({}), [view, setView] = useState("doute"), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const fileRef = useRef(null);
  const list = useMemo(() => (raw ? mailAttribStates(doc, rows, readMailAttribs(raw)) : []), [raw, doc, rows]);
  const by = useMemo(() => { const o = {}; list.forEach(x => { const v = viewOf(x, no); (o[v] = o[v] || []).push(x); }); return o; }, [list, no]);
  const L = by[view] || [];
  const onFile = async e => { const f = (e.target.files || [])[0]; e.target.value = ""; if (!f) return; setErr("");
    try { const j = JSON.parse(await f.text()), n = readMailAttribs(j).length; if (!n) { setErr("Aucune turbine lue dans ce fichier"); return; }
      setRaw(j); setName(f.name); setNo({}); setView(mailAttribStates(doc, rows, readMailAttribs(j)).some(x => x.doubt && x.st !== "fait") ? "doute" : "sure"); }
    catch (x) { setErr("Fichier illisible : " + (x && x.message)); } };
  const yes = async x => { setBusy(x.num); await onApply(x); setBusy(""); };
  const allSure = async () => { const S = by.sure || []; if (!S.length) return;
    if (!(await askConfirm({ title: "Valider " + S.length + " attribution" + (S.length > 1 ? "s" : "") + " sûre" + (S.length > 1 ? "s" : ""), message: "Chaque turbine est attribuée à son PJ dans Production turbines (créée si elle n'y est pas). Les doutes restent à trancher un par un.", confirmLabel: "Tout valider" }))) return;
    for (const x of S) { setBusy(x.num); if (!(await onApply(x))) break; } setBusy(""); };
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label="Attributions des turbines relevées dans les mails" className="enogia-modal-pop" onKeyDown={e => { if (e.key === "Escape") onClose(); }} style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(1200px,100%)", maxHeight: "88dvh", display: "flex", flexDirection: "column", fontFamily: T.font, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 10px", flexWrap: "wrap" }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>Attributions des mails{list.length ? <span style={{ fontWeight: 500, color: T.ink500, fontSize: FZ.sm }}> · {list.length} turbines · {name}</span> : null}</div>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={btn(list.length ? "sec" : "pri", "sm")}>{list.length ? "Autre fichier" : "Charger le relevé (JSON)"}</button>
        <input ref={fileRef} type="file" accept=".json,application/json" aria-label="Relevé des attributions (JSON)" style={{ display: "none" }} onChange={onFile} />
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn("ghost", "sm"), minWidth: 32 }}><NavIcon name="close" size={16} /></button>
      </div>
      <div style={{ fontSize: 12, color: T.ink500, padding: "0 18px 8px" }}>Relevé des rapports d'essai des turbines (« attribuée au châssis PJ… »). Rien n'est écrit sans « Oui » : la turbine reçoit son PJ dans Production turbines (créée si elle n'y est pas, installée si le PJ est expédié) et la fiche projet reçoit l'injecteur et les bouchages s'ils sont vides.</div>
      {err && <div role="alert" style={{ color: T.red600, fontSize: 13, padding: "0 18px 8px" }}>{err}</div>}
      {list.length > 0 && <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 18px 10px", flexWrap: "wrap" }}>
        <Segmented value={view} onChange={setView} options={VIEWS.map(([k, l]) => [k, l + " · " + ((by[k] || []).length)])} label="Attributions à voir" />
        <span style={{ flex: 1 }} />
        {view === "sure" && (by.sure || []).length > 0 && <button type="button" disabled={!!busy} onClick={allSure} style={btn("pri", "sm")}>Oui à toutes les sûres ({by.sure.length})</button>}
      </div>}
      <div style={{ overflowY: "auto", overflowX: "hidden", minHeight: 0, padding: "0 18px 14px" }}>
        {!list.length ? <div style={{ padding: 28, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Chargez le relevé des mails pour voir les attributions proposées</div>
          : L.length === 0 ? <div style={{ padding: 24, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Rien dans cette liste</div>
          : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Turbine", "PJ", "Injecteur", "Mail", view === "fait" || view === "nopj" ? "" : "Décision"].map((h, i) => <th key={i} scope="col" style={{ position: "sticky", top: 0, background: T.card, textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
            <tbody>{L.map(x => <tr key={x.num} style={{ borderBottom: "1px solid " + T.line, verticalAlign: "top" }}>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}><b style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.num}</b><div style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{x.date ? "rapport du " + fdY(x.date) : ""}</div></td>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}><b>{x.pj || x.sav || "—"}</b>{x.cur && x.cur !== x.pj && <div style={{ fontSize: 12, color: T.amber600 }}>site : {x.cur}</div>}{x.shipped && <div style={{ fontSize: 12, color: T.ink500 }}>expédié</div>}</td>
              <td style={{ padding: "6px 8px", color: T.ink700 }}>{x.inj || "—"}{x.bouch != null ? " · " + x.bouch + (x.ouv ? "/" + x.ouv : "") + " bouchage" + (x.bouch > 1 ? "s" : "") : ""}</td>
              <td style={{ padding: "6px 8px", color: T.ink700, maxWidth: 380 }}><span style={{ fontStyle: "normal" }}>{x.phrase ? "« " + x.phrase + " »" : "—"}</span>
                {x.why.length > 0 && <div style={{ fontSize: 12, color: x.doubt ? T.amber600 : T.ink500, marginTop: 2 }}>{x.why.join(" · ")}</div>}</td>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{view === "fait" ? <span style={{ fontSize: 12, color: T.emerald600 }}>déjà ainsi</span> : view === "nopj" ? null : view === "non" ? <button type="button" onClick={() => setNo(o => { const n = { ...o }; delete n[x.num]; return n; })} style={btn("ghost", "sm")}>Revoir</button>
                : <span style={{ display: "inline-flex", gap: 6 }}><button type="button" disabled={!!busy} onClick={() => yes(x)} aria-label={"Oui : " + x.num + " pour " + x.pj} style={btn("pri", "sm")}>{busy === x.num ? "…" : "Oui"}</button>
                  <button type="button" disabled={!!busy} onClick={() => setNo(o => ({ ...o, [x.num]: true }))} aria-label={"Non : " + x.num + " pour " + x.pj} style={btn("sec", "sm")}>Non</button></span>}</td>
            </tr>)}</tbody></table>}
      </div>
    </div></div>, document.body);
}
