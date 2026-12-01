// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (src/passportConfigs.js). Bandeau : répartition des valeurs pour la vue filtrée ; table : une ligne par PJ,
// colonnes groupées par famille, écart à la référence de la gamme surligné (second signe : « ≠ » et infobulle) ; filtres gamme, état,
// écarts seulement ; export Excel. Clic sur une ligne = le passeport du PJ.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, inkOn } from "../theme";
import { PjPlate, getPjMeta } from "../pjMeta";
import { Segmented, tableTh, tableTd, notify, NavIcon } from "./SharedUI";
import { configColumns, configRows } from "../passportConfigs";
import { useFitHeight } from "../fitHeight";
import { gammeKey, setCfg, setReal } from "../passport";
import { sortOpts } from "../launchFab";
import { AF } from "../autoFocusOk";

const has = v => v != null && String(v).trim() !== "";
const nomOf = r => { const n = getPjMeta(r.pj, r).nomProjet; return n && n !== "—" ? n : ""; }; // v550 : nom du projet à côté du PJ
export async function exportConfigsXlsx(cols, list) {
  const [{ loadExcel }, { xlPrint }] = await Promise.all([import("../exportExcel"), import("../xlPrint")]);
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Configurations");
  ws.columns = [{ header: "PJ", width: 12 }, { header: "Projet", width: 24 }, { header: "Gamme", width: 12 }, ...cols.map(c => ({ header: c.l, width: Math.max(12, c.l.length + 2) }))];
  ws.getRow(1).font = { bold: true };
  list.forEach(x => { const row = ws.addRow([x.r.pj, nomOf(x.r), x.r.gamme || "", ...cols.map(c => x.cells[c.k].v || "")]);
    cols.forEach((c, i) => { if (x.cells[c.k].off) { const cell = row.getCell(i + 4); cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF0D2" } }; cell.note = "Référence de la gamme : " + x.cells[c.k].ref; } }); });
  xlPrint(ws, "Configurations des PJ");
  const buf = await wb.xlsx.writeBuffer(), blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Configurations_PJ_" + new Date().toLocaleDateString("sv-SE") + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// v620 (maquette v620-passeport-familles.html, piste A) : choix d'une valeur de la configuration machine (ou de la référence de la gamme),
// dans une bulle posée sous la case ; « Autre valeur » pour une valeur hors liste, « Effacer » revient à la référence.
function CellPop({ at, title, sub, value, opts, refV, onPick, onClose }) {
  const [t, setT] = useState(""), box = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (box.current && !box.current.contains(e.target)) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [onClose]);
  const list = sortOpts([...new Set([...(opts || []), ...(refV ? [refV] : []), ...(has(value) ? [value] : [])])]);
  const W = 300, left = Math.max(8, Math.min(at.left, window.innerWidth - W - 8)), top = Math.max(8, Math.min(at.bottom + 6, window.innerHeight - 260));
  const chip = on => ({ ...btn(on ? "pri" : "sec", "sm"), minHeight: 28 });
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", left, top, width: W, zIndex: 80, background: T.card, color: T.ink900, fontFamily: T.font, borderRadius: 16, boxShadow: T.shadowPop || T.shadowCard, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
    <div><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{title}</b>{sub && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{sub}</div>}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{list.length ? list.map(o => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} style={chip(value === o)}>{o}{o === refV ? " · réf." : ""}</button>)
      : <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucun choix proposé : saisissez la valeur</span>}</div>
    <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" autoFocus={AF} value={t} onChange={e => setT(e.target.value)} placeholder="Autre valeur" aria-label={title + " : autre valeur"} style={{ flex: 1, minHeight: 32 }}
      onKeyDown={e => { if (e.key === "Enter" && t.trim()) onPick(t.trim()); }} />
      <button type="button" disabled={!t.trim()} title={t.trim() ? undefined : "Tapez une valeur"} onClick={() => onPick(t.trim())} style={btn("sec", "sm")}>OK</button></div>
    {has(value) && <button type="button" onClick={() => onPick("")} style={{ ...btn("ghost", "sm"), alignSelf: "flex-start" }}>Effacer{refV ? " (revenir à la référence)" : ""}</button>}
  </div>, document.body);
}

// ═════ v633 (maquette v632, piste A2 validée : « attention pour la fermeture des menus, faire un élément bien smooth avec de bonnes
// animations ») : matrice de pastilles — une case par élément et par machine (vert conforme, ambre à modifier, bleu choix propre, hachuré
// à définir) ; une famille se replie en mini-barres (animation courte, immobile si « réduire les animations ») ; clic = bulle de la case.
const LS_FOLD = "enogia_conf_fold";
const SHORTV = { "MD520-4T132(S)": "4T132", "MD520-4T160(S)": "4T160", "MD520-4T37BS": "4T37", "Acier - Rigide": "Acier", "Inox - Flexible": "Inox", "Phoenix Contact 3P": "Phoenix", "Proportionnel": "Prop.", "EBM PAPST": "EBM" };
const shortV = v => { const s = String(v || ""); return SHORTV[s] || (s.length > 8 ? s.slice(0, 7) + "…" : s); };
const tone = st => (!st ? "info" : st.state === "diff" ? "diff" : st.state === "undef" ? "undef" : st.own ? "own" : "ok");
const cellBg = k => k === "diff" ? T.amber500 : k === "own" ? T.info100 || T.surface : k === "ok" ? T.emerald100 : k === "undef" ? "repeating-linear-gradient(135deg," + T.surface + " 0 6px," + T.panelDim + " 6px 12px)" : T.surface;
const cellInk = k => k === "diff" ? inkOn(T.amber500) : k === "own" ? T.info600 : k === "ok" ? T.emerald600 : T.ink700;
const barBg = k => k === "diff" ? T.amber500 : k === "own" ? T.info500 : k === "ok" ? T.emerald600 : T.panelDim;
// bulle d'une case de machine : nécessaire (configuration voulue) et composant installé (bon par défaut, « Pas le bon composant » sinon)
function MachinePop({ at, x, c, st, onNeed, onAct, onClose }) {
  const [mode, setMode] = useState(st.state === "diff" ? "act" : ""), [t, setT] = useState(""), box = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (box.current && !box.current.contains(e.target)) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [onClose]);
  const opts = sortOpts([...new Set([...(c.opts || []), ...(st.need ? [st.need] : []), ...(st.actSet ? [st.act] : [])].filter(has))]);
  const W = 320, left = Math.max(8, Math.min(at.left, window.innerWidth - W - 8)), top = Math.max(8, Math.min(at.bottom + 6, window.innerHeight - 330));
  const chip = on => ({ ...btn(on ? "pri" : "sec", "sm"), minHeight: 30 });
  const lab = { fontSize: FZ.xs, fontWeight: 600, color: T.ink500 };
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={x.r.pj + " · " + c.l} className="enogia-fade-in" style={{ position: "fixed", left, top, width: W, zIndex: 80, background: T.card, color: T.ink900, fontFamily: T.font, borderRadius: 16, boxShadow: T.shadowPop || T.shadowCard, padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
    <div><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{x.r.pj} · {c.l}</b><div style={{ fontSize: FZ.xs, color: T.ink500 }}>{st.ref ? "Référence " + x.gk + " : " + st.ref : "Pas de référence pour la gamme " + (x.gk || "")}</div></div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={lab}>Nécessaire</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{opts.map(o => <button key={o} type="button" aria-pressed={st.need === o} onClick={() => onNeed(o === st.ref ? "" : o)} style={chip(st.need === o)}>{o}{o === st.ref ? " · réf." : ""}</button>)}</div></div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: "1px solid " + T.line, paddingTop: 10 }}><span style={lab}>Composant installé</span>
      {st.state === "diff" ? <span style={{ fontSize: FZ.sm, color: T.amber600, fontWeight: 600 }}>{st.act} au lieu de {st.need}</span>
        : <span style={{ fontSize: FZ.sm, color: T.emerald600, fontWeight: 500 }}>Conforme : {st.need || "—"}</span>}
      {st.actSrc && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Signalé {st.actSrc === "Passeport" ? "dans le passeport" : st.actSrc === "Configurations" ? "dans Configurations" : "par " + st.actSrc}{st.actBy ? " · " + st.actBy : ""}{st.actAt ? " · " + new Date(st.actAt).toLocaleDateString("fr-FR") : ""}</span>}
      {mode === "act" ? <><div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{opts.filter(o => o !== st.need).map(o => <button key={o} type="button" aria-pressed={st.actSet && st.act === o} onClick={() => onAct(o)} style={chip(st.actSet && st.act === o)}>{o}</button>)}</div>
        <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" value={t} onChange={e => setT(e.target.value)} placeholder="Autre composant" aria-label="Composant installé : autre" style={{ flex: 1, minHeight: 32 }} onKeyDown={e => { if (e.key === "Enter" && t.trim()) onAct(t.trim()); }} />
          <button type="button" disabled={!t.trim()} title={t.trim() ? undefined : "Tapez le composant installé"} onClick={() => onAct(t.trim())} style={btn("sec", "sm")}>OK</button></div></>
        : st.need && <button type="button" onClick={() => setMode("act")} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>Pas le bon composant</button>}
      {st.state === "diff" && <button type="button" onClick={() => onAct(st.need)} style={{ ...btn("pri", "sm"), alignSelf: "flex-start" }}>Modification faite : {st.need} installé</button>}
    </div>
  </div>, document.body);
}

export function PassportConfigs({ data, doc, onOpen, gLabel, api, canEdit, authorName }) { // v597 : CdP ORC et gamme filtrés au-dessus (MachinePassport)
  const [fitRef, fitH] = useFitHeight({ min: 200 }); // v601
  const allCols = useMemo(() => configColumns(doc), [doc]);
  const [fold, setFoldS] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(LS_FOLD) || "[]")); } catch (e) { return new Set(); } });
  const [anim, setAnim] = useState(""), animT = useRef(null);
  const toggleFam = f => { setFoldS(h => { const n = new Set(h); if (n.has(f)) n.delete(f); else n.add(f); try { localStorage.setItem(LS_FOLD, JSON.stringify([...n])); } catch (e) { /* stockage indisponible */ } return n; });
    setAnim(f); clearTimeout(animT.current); animT.current = setTimeout(() => setAnim(""), 450); };
  useEffect(() => () => clearTimeout(animT.current), []);
  const [pop, setPop] = useState(null);
  const edit = !!(canEdit && api);
  const gk = gLabel ? gammeKey(doc, gLabel) : "";
  const S = doc.standards || {}, refRow = gk ? (S[gk] || {}) : null;
  const openPop = (e, p) => { e.stopPropagation(); const b = e.currentTarget.getBoundingClientRect(); setPop({ ...p, at: { left: b.left, bottom: b.bottom } }); };
  const save = async (pj, P, P0, msg) => { if (P === P0) return; const ok = await api.savePass(pj, P); if (ok === false) return; notify(msg, "ok", { label: "Annuler", onClick: () => api.savePass(pj, P0) }); };
  // nécessaire (configuration voulue) ; le composant installé signalé reste tel quel
  const pickNeed = async (x, c, v) => { setPop(null); const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {}; await save(pj, setCfg(doc, pj, x.r.gamme, c.el, v, authorName), P0, pj + " · " + c.l + " nécessaire : " + (v || "référence de la gamme")); };
  // composant installé : « pas le bon » (autre valeur) ou « modification faite » (valeur nécessaire)
  const pickAct = async (x, c, v, need) => { setPop(null); const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {}; await save(pj, setReal(doc, pj, c.el, v, "fab", "Configurations", authorName), P0, pj + " · " + c.l + (v === need ? " : modification faite" : " : " + v + " installé (à modifier)")); };
  const pickRef = async (c, v) => { setPop(null); const cur = { ...(S[gk] || {}) }; if (has(v)) cur[c.el] = v; else delete cur[c.el];
    const next = { ...S, [gk]: cur }, ok = await api.saveStandards(next); if (ok === false) return;
    notify("Référence " + gk + " · " + c.l + (has(v) ? " : " + v : " retirée"), "ok", { label: "Annuler", onClick: () => api.saveStandards(S) }); };
  const all = useMemo(() => configRows((data || []).filter(r => r && r.pj && !/X{2,}/i.test(r.pj)), doc, allCols).sort((a, b) => String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true })), [data, doc, allCols]);
  const [st, setSt] = useState("open"), [show, setShow] = useState("all");
  const base = all.filter(x => st === "*" || (st === "open" ? x.r.etat !== "SHIPPED" : x.r.etat === "SHIPPED"));
  const nDiff = x => allCols.filter(c => x.cells[c.k].st && x.cells[c.k].st.state === "diff").length, nOwn = x => allCols.filter(c => x.cells[c.k].st && x.cells[c.k].st.own).length;
  const list = base.filter(x => show === "all" || (show === "diff" ? nDiff(x) > 0 : nOwn(x) > 0));
  const fams = []; allCols.forEach(c => { const f = fams[fams.length - 1]; if (f && f.l === c.fam) f.cols.push(c); else fams.push({ l: c.fam, cols: [c] }); });
  const th = tableTh(), td = tableTd({ dense: true }), excel = async () => { try { await exportConfigsXlsx(allCols, list); } catch (e) { console.error(e); notify("L'export Excel a échoué : " + e.message); } };
  const totDiff = base.reduce((a, x) => a + nDiff(x), 0), okM = base.filter(x => !nDiff(x)).length;
  const cellStyle = k => ({ width: 52, height: 34, borderRadius: 9, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 600, lineHeight: 1.05, textAlign: "center", padding: 2, overflow: "hidden", background: cellBg(k), color: cellInk(k), boxSizing: "border-box" });
  const famCount = f => base.reduce((a, x) => a + f.cols.filter(c => x.cells[c.k].st && x.cells[c.k].st.state === "diff").length, 0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <Segmented label="État" value={st} onChange={setSt} options={[["open", "En cours"], ["ship", "Expédiées"], ["*", "Toutes"]]} />
      <Segmented label="Afficher" value={show} onChange={setShow} options={[["all", "Tous les PJ"], ["diff", "À modifier · " + base.filter(x => nDiff(x)).length], ["own", "Choix propres · " + base.filter(x => nOwn(x)).length]]} />
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{list.length} PJ</span>
      <span style={{ flex: 1 }} />
      {base.length > 0 && <span style={{ fontSize: FZ.sm, color: totDiff ? T.amber600 : T.emerald600, fontWeight: 600 }}>{totDiff ? totDiff + " modification" + (totDiff > 1 ? "s" : "") + " à faire · " : ""}{okM} machine{okM > 1 ? "s" : ""} conforme{okM > 1 ? "s" : ""} sur {base.length}</span>}
      <button type="button" onClick={excel} disabled={!list.length} title={list.length ? undefined : "Aucun PJ dans ce filtre"} style={btn("sec", "sm")}>Exporter en Excel</button>
    </div>
    <div ref={fitRef} style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, overflow: "auto", maxHeight: fitH || "calc(100dvh - 300px)", minHeight: 200 }}>
      {list.length ? <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}>
        <thead>
          <tr><th rowSpan={2} style={{ ...th, position: "sticky", top: 0, left: 0, zIndex: 3, background: T.card, verticalAlign: "bottom", borderBottom: "2px solid " + T.navy900 }}>Machine</th>
            {fams.map(f => { const closed = fold.has(f.l), n = famCount(f); return <th key={f.l} colSpan={closed ? 1 : f.cols.length} style={{ ...th, position: "sticky", top: 0, zIndex: 2, background: T.card, padding: "6px 6px 4px", borderLeft: "1px solid " + T.line, borderBottom: "1px solid " + T.line, textAlign: "center" }}>
              <button type="button" onClick={() => toggleFam(f.l)} aria-expanded={!closed} title={closed ? "Déplier " + f.l : "Replier " + f.l} className="e-cfg-fam"
                style={{ all: "unset", position: "relative", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 8px", borderRadius: 8, fontFamily: T.fontDisplay, fontSize: 13, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap" }}>
                <span aria-hidden="true" className="e-cfg-caret" style={{ display: "inline-block", transform: closed ? "rotate(-90deg)" : "none" }}><NavIcon name="chevronDown" size={13} /></span>{closed ? "" : f.l}{closed && <span style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{f.l}</span>}
                {n > 0 && <span style={{ fontFamily: T.font, fontSize: 11, fontWeight: 600, color: T.amber600, background: T.amber100, borderRadius: 999, padding: "0 6px" }}>{n}</span>}</button></th>; })}</tr>
          <tr>{fams.map(f => fold.has(f.l) ? <th key={f.l} style={{ ...th, position: "sticky", top: 37, zIndex: 2, background: T.card, borderLeft: "1px solid " + T.line, borderBottom: "2px solid " + T.navy900 }} />
            : f.cols.map((c, i) => <th key={c.k} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...th, position: "sticky", top: 37, zIndex: 2, background: T.card, padding: "6px 2px", borderLeft: i ? undefined : "1px solid " + T.line, borderBottom: "2px solid " + T.navy900, verticalAlign: "bottom" }}>
              <span style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", display: "inline-block", maxHeight: 120, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontSize: 12, fontWeight: 500, color: T.ink700 }} title={c.l}>{c.l}</span></th>))}</tr>
        </thead>
        <tbody>{refRow && <tr>
          <td style={{ ...td, position: "sticky", left: 0, background: T.panelDim, zIndex: 1, fontWeight: 600, whiteSpace: "nowrap" }}>Référence {gk}</td>
          {fams.map(f => fold.has(f.l) ? <td key={f.l} style={{ ...td, background: T.panelDim, borderLeft: "1px solid " + T.line }} /> : f.cols.map((c, i) => <td key={c.k} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "4px 3px", background: T.panelDim, borderLeft: i ? undefined : "1px solid " + T.line }}>{c.el
            ? <button type="button" onClick={e => (edit ? openPop(e, { ref: true, c }) : null)} disabled={!edit} title={(refRow[c.el] || "aucune référence") + (edit ? " · modifier" : "")} aria-label={"Référence " + gk + " · " + c.l + " : " + (refRow[c.el] || "aucune")} className="e-cfg-cell" style={{ all: "unset", position: "relative", cursor: edit ? "pointer" : "default", ...cellStyle(""), background: T.card, color: refRow[c.el] ? T.ink900 : T.ink300 }}>{refRow[c.el] ? shortV(refRow[c.el]) : (edit ? "＋" : "—")}</button>
            : null}</td>))}
        </tr>}{list.map(x => { const nd = nDiff(x); return <tr key={x.r.pj} className="e-hov">
          <td style={{ ...td, position: "sticky", left: 0, background: T.card, zIndex: 1, whiteSpace: "nowrap" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <button type="button" onClick={() => onOpen && onOpen(x.r.pj)} aria-label={"Ouvrir le passeport du " + x.r.pj} title="Ouvrir le passeport" style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.etat} /></button>
            {nomOf(x.r) && <span title={nomOf(x.r)} style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", fontSize: FZ.xs, color: T.ink700 }}>{nomOf(x.r)}</span>}
            {nd > 0 && <span title={nd + " modification(s) à faire"} style={{ minWidth: 22, height: 22, borderRadius: 999, display: "inline-grid", placeItems: "center", fontSize: 12, fontWeight: 600, background: T.amber100, color: T.amber600, padding: "0 6px" }}>{nd}</span>}</span></td>
          {fams.map(f => fold.has(f.l)
            ? <td key={f.l} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "4px 8px", borderLeft: "1px solid " + T.line }}><span style={{ display: "flex", gap: 3, justifyContent: "center" }} aria-label={f.l + " : " + f.cols.filter(c => (x.cells[c.k].st || {}).state === "diff").length + " à modifier"}>
              {f.cols.map(c => <i key={c.k} title={c.l + " : " + (x.cells[c.k].v || "—")} style={{ width: 8, height: 22, borderRadius: 3, background: barBg(tone(x.cells[c.k].st)) }} />)}</span></td>
            : f.cols.map((c, i) => { const v = x.cells[c.k], s = v.st, k = s ? tone(s) : v.off ? "diff" : "info", ce = edit && c.el, txt = s ? (s.state === "undef" ? "?" : s.state === "diff" ? shortV(s.need) : shortV(s.act)) : has(v.v) ? shortV(v.v) : "—";
              const ttl = s ? c.l + " : " + (s.state === "diff" ? s.act + " installé, " + s.need + " nécessaire (à modifier)" : s.state === "undef" ? "à définir" : s.need + (s.own ? " (choix propre ; référence " + (s.ref || "aucune") + ")" : " (conforme)")) : c.l + " : " + (v.v || "—") + (v.off ? " · référence " + v.ref : "");
              return <td key={c.k} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "4px 3px", borderLeft: i ? undefined : "1px solid " + T.line }}>
                {ce ? <button type="button" onClick={e => openPop(e, { x, c })} title={ttl} aria-label={x.r.pj + " · " + ttl} className="e-cfg-cell" style={{ all: "unset", position: "relative", cursor: "pointer", ...cellStyle(k) }}>{txt}</button>
                  : <span title={ttl} style={cellStyle(k)}>{txt}</span>}</td>; }))}
        </tr>; })}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZ.sm }}>Aucun PJ dans ce filtre</p>}
    </div>
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", fontSize: FZ.xs, color: T.ink500 }}>
      {[["ok", "conforme"], ["diff", "à modifier (valeur nécessaire écrite)"], ["own", "choix propre à la machine"], ["undef", "à définir"], ["info", "fiche de lancement de fab"]].map(([k, l]) => <span key={k} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><i aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: cellBg(k), boxShadow: "inset 0 0 0 1px " + T.line }} />{l}</span>)}
      <span>Clic sur le nom d'une famille : la replier ou la déplier · {edit ? "clic sur une case : nécessaire et composant installé" : "lecture seule"}{gk ? " · ligne « Référence " + gk + " » : référence de la gamme" : " · choisissez une gamme pour régler sa référence"}</span></div>
    {pop && (pop.ref ? <CellPop at={pop.at} title={pop.c.l} sub={"Référence de la gamme " + gk} value={refRow ? refRow[pop.c.el] || "" : ""} opts={pop.c.opts} onPick={v => pickRef(pop.c, v)} onClose={() => setPop(null)} />
      : <MachinePop at={pop.at} x={pop.x} c={pop.c} st={pop.x.cells[pop.c.k].st} onNeed={v => pickNeed(pop.x, pop.c, v)} onAct={v => pickAct(pop.x, pop.c, v, pop.x.cells[pop.c.k].st.need)} onClose={() => setPop(null)} />)}
  </div>;
}
