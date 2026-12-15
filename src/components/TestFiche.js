// v337 (maquette maquettes-design/v336-fiche-tests.html validée : « Go, code-la » ; évolutions D12, D13, D14) — briques de la fiche de tests :
// fil des 6 étapes, livret de configuration en double page (D13), fréquences turbines et vibrations (D14), checklist de tests au format de la
// checklist de debug avec les demandes spécifiques du client (D12), signature au doigt ou à la souris.
import React, { Suspense, useEffect, useRef, useState } from "react";
import { T, FZF as FZ, btn as themeBtn, inkOn, inkTone } from "../theme";
import { lazyPage } from "../chunkReload";
import { tableTh, linkBtn, NavIcon, IconBtn, Segmented, PjPlate } from "./SharedUI";
import { SECTIONS, statusOf, peopleOfTest } from "../testPlan";
import { BOOK_DOC, vibOver, vibProgress, vibSpeeds, speedRange, freqStatus, speedProgress, testRows, setTestMark, setTestDetail, addAsk, delAsk, okFieldOf } from "../testFiche";
import { bookStepsOf, manualProgress, filterSteps, setStep, stepStatus, STEP_STATUS, exportCsv, exportJson, parseExport, printHtml } from "../manualImport";
import { askConfirm } from "../confirm";
import { useIsPhone } from "../useIsPhone";
import { useFxOnChange, fxPlay, checkOn, validated } from "../validateFx"; // v653 ; v739 : checkOn, validated
import { AF } from "../autoFocusOk";
import { CheckDialog } from "./CheckList";
import { DocCover, ClipCover } from "./DocCover";
import { famColor, Frise, FamBars, FlowCrumb, FamDone, Finale } from "./FlowParts"; // v741
import { ChartView, SchemaView, CheckView } from "./BookBlocks"; // v741
import { checkOf, stepNums, withNum } from "../bookEdit"; // v741, v796
import { curVersion, pinPlan } from "../bookVersions"; // v752
import { REMIND_EMO as REMIND } from "../emoji"; // v752
const BookEditor = lazyPage(() => import("./BookEditor").then(m => ({ default: m.BookEditor }))); // v739 : modifier le livret pendant un contrôle

const B = (v = "sec", s = "sm") => ({ ...themeBtn(v, s), flexShrink: 0 });
const field = () => ({ padding: "4px 6px", minHeight: 30, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.xs, fontFamily: T.font, boxSizing: "border-box", width: "100%" });
const fdt = iso => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }); };

export function Ring({ v, max, bad, size = 64 }) {
  const r = size / 2 - 6, c = 2 * Math.PI * r, p = max ? v / max : 0, pulse = useFxOnChange(v, "e-fx-pulse", (a, b) => b > a); // v653 : pulse en progressant (n° 6)
  return <svg ref={pulse} width={size} height={size} viewBox={"0 0 " + size + " " + size} aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.surfaceAlt} strokeWidth={7} />
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bad ? T.red500 : T.emerald500} strokeWidth={7} strokeLinecap="round" strokeDasharray={(c * p) + " " + c} transform={"rotate(-90 " + size / 2 + " " + size / 2 + ")"} />
    <text x={size / 2} y={size / 2 + 5} textAnchor="middle" style={{ fontFamily: T.fontDisplay, fontSize: 14, fontWeight: 600, fill: T.ink900, fontVariantNumeric: "tabular-nums" }}>{Math.round(p * 100)}%</text></svg>;
}

// ── fil des étapes (gauche de la fiche)
export function StepRail({ steps, cur, onPick }) {
  // v653 : une étape qui vient d'être terminée s'illumine (n° 4)
  const els = useRef({}), prev = useRef(null), phone = useIsPhone();
  useEffect(() => { const P = prev.current; prev.current = Object.fromEntries(steps.map(s => [s.id, s.st])); if (!P) return;
    steps.forEach(s => { if (s.st === "done" && P[s.id] !== "done") fxPlay(els.current[s.id], "e-fx-glowcard"); }); });
  // v852 (lot 11 téléphone, règle V838) : au téléphone, le fil des étapes devient une liste (plus de bande qui défile de côté)
  if (phone) return <label style={{ display: "block", fontSize: FZ.xs, color: T.ink500 }}>Étape {cur + 1} sur {steps.length}
    <select className="e-sel" aria-label="Étape de la fiche" value={cur} onChange={e => onPick(+e.target.value)} style={{ display: "block", width: "100%", minHeight: 44, marginTop: 4, fontSize: 16, fontFamily: T.font, color: T.ink900, background: T.card, border: "1px solid " + T.line, borderRadius: 8, padding: "0 10px" }}>
      {steps.map((s, i) => <option key={s.id} value={i}>{(s.st === "done" ? "✓ " : s.st === "bad" ? "! " : "") + (i + 1) + ". " + s.t + (s.s ? " · " + s.s : "")}</option>)}
    </select></label>;
  return <ol aria-label="Étapes de la fiche" className="enogia-step-rail" style={{ listStyle: "none", margin: 0, padding: 0, position: "relative" }}>
    {steps.map((s, i) => { const on = i === cur, done = s.st === "done", bad = s.st === "bad";
      return <li key={s.id} ref={el => { els.current[s.id] = el; }} style={{ position: "relative", borderRadius: 8 }}><button type="button" onClick={() => onPick(i)} aria-current={on ? "step" : undefined}
        style={{ width: "100%", display: "grid", gridTemplateColumns: "30px 1fr", gap: 10, alignItems: "center", textAlign: "left", border: "none", borderRadius: 8, padding: "8px 6px", minHeight: 52, cursor: "pointer", fontFamily: T.font, background: on ? T.surfaceAlt : "transparent" }}>{/* v727 (Encre, point C) : étape ouverte sur fond doux, n° coloré sans rond */}
        <span aria-hidden="true" style={{ width: 30, height: 30, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontWeight: bad || on ? 600 : 400, fontSize: 15, color: done ? T.emerald600 : bad ? T.red600 : on ? T.ink900 : T.ink500 }}>{done ? <NavIcon name="check" size={16} /> : i + 1}</span>
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontWeight: 600, fontSize: FZ.sm, color: T.ink900 }}>{s.t}</span><span style={{ display: "block", fontSize: 12, color: bad ? T.red600 : done ? T.emerald600 : T.ink500, fontWeight: bad || done ? 500 : 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.s}</span></span>
      </button></li>; })}
  </ol>;
}
export const StepHead = ({ title, lead }) => <div style={{ marginBottom: 14 }}><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900 }}>{title}</h2>{lead && <p style={{ margin: "4px 0 0", color: T.ink500, fontSize: FZ.sm, maxWidth: "68ch" }}>{lead}</p>}</div>;

// ── D13 : livret de configuration (manuel Word découpé en chapitres et en étapes, manualImport.js)
// Par étape : case de validation, statut (À faire, OK, Problème), commentaire. Suivi : progression, filtres, synthèse des problèmes ;
// exports CSV, JSON, PDF imprimable ; réimport d'un export (JSON ou CSV) pour reprendre une session. Réponses : plans[PJ].book.rows.
const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
function useBookIo({ r, plan, book, saveTests, who, meta, signApi }) {
  const rows = (plan.book && plan.book.rows) || {}, info = { title: book.title || BOOK_DOC.title, ref: book.ref || "", pj: r.pj, nom: meta && meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "", at: new Date().toISOString() };
  const base = (book.ref ? book.ref + " - " : "") + "Livret " + r.pj;
  const save = nr => saveTests({ ...plan, book: { ...(plan.book || {}), rows: nr, at: new Date().toISOString() } });
  const signed = (plan.book && plan.book.signed) || null, lastAt = Object.values(rows).reduce((m, x) => (x && x.at > m ? x.at : m), "");
  return {
    rows, info, save, signed, lastAt,
    // v741 : signature du livret (image dans planning/testsign_<PJ>, clé « book » ; nom et date dans plans[PJ].book.signed)
    sign: async (name, img) => { const at = new Date().toISOString();
      if (signApi && img && (await signApi.save(r.pj, "book", { name, at, img })) === false) return false;
      return saveTests({ ...plan, book: { ...(plan.book || {}), rows, signed: { name, at }, at } }); },
    setRow: (id, patch) => save(setStep(rows, id, patch, who)),
    csv: () => download(base + ".csv", exportCsv(book, rows, info), "text/csv;charset=utf-8"),
    json: () => download(base + ".json", exportJson(book, rows, info), "application/json"),
    pdf: () => { const w = window.open("", "_blank"); if (!w) return false; w.document.open(); w.document.write(printHtml(book, rows, info)); w.document.close(); return true; },
    reimport: async file => {
      const res = parseExport(await file.text(), book);
      if (!res.n) throw new Error("aucune réponse reconnue dans ce fichier" + (res.unknown ? " (" + res.unknown + " étapes absentes du livret actuel)" : ""));
      const other = res.pj && res.pj !== r.pj;
      if (!(await askConfirm({ title: "Reprendre la session du fichier ?", message: res.n + " réponse" + (res.n > 1 ? "s" : "") + " (validation, statut, commentaire)" + (other ? " d'un autre PJ (" + res.pj + ")" : "") + " remplaceront celles de ces étapes pour " + r.pj + "." + (res.unknown ? " " + res.unknown + " étape(s) absente(s) du livret actuel ignorée(s)." : ""), confirmLabel: "Reprendre la session" }))) return 0;
      await save({ ...rows, ...res.rows }); return res.n;
    },
  };
}
function IoButtons({ io, canMark, compact }) {
  const fileRef = useRef(null), [msg, setMsg] = useState("");
  return <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
    <button type="button" onClick={io.csv} style={B("sec", "sm")}>Export CSV</button>
    <button type="button" onClick={io.json} style={B("sec", "sm")}>Export JSON</button>
    <button type="button" onClick={() => { if (!io.pdf()) setMsg("Le navigateur a bloqué la fenêtre : autorisez les fenêtres pour ce site."); }} style={B("sec", "sm")}>PDF imprimable</button>
    {canMark && <><button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={B("ghost", "sm")}>Reprendre une session…</button>
      <input ref={fileRef} type="file" accept=".json,.csv,.txt" aria-label="Fichier d'export du livret à reprendre" style={{ display: "none" }} onChange={async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; try { const n = await io.reimport(f); if (n) setMsg(n + " réponse" + (n > 1 ? "s" : "") + " reprise" + (n > 1 ? "s" : "")); } catch (x) { setMsg("Reprise impossible : " + x.message); } }} /></>}
    {msg && <span role="status" style={{ fontSize: 12, color: /impossible|bloqué/.test(msg) ? T.red600 : T.emerald600, fontWeight: 500, flexBasis: compact ? "100%" : "auto" }}>{msg}</span>}
  </div>;
}
// v752 : livret suivi par un PJ — le commun, ou sa propre version (plans[PJ].book.v) lue dans planning/testbook_v<N>
export function usePjBook(book, v, bookApi) {
  const own = !!v && !!book && v !== curVersion(book), [snap, setSnap] = useState(null);
  useEffect(() => { if (!own || !bookApi || !bookApi.loadVersion) return undefined; let on = true; bookApi.loadVersion(v).then(x => { if (on) setSnap(x); }); return () => { on = false; }; }, [own, v, bookApi]);
  if (!own) return book;
  return snap && snap.v === v ? snap : { chapters: [], loading: true, v };
}
export function BookStep({ r, plan, book, common, bookApi, canMark, saveTests, who, canAdmin, meta, signApi, onDone }) { // v752 : common = livret commun (book peut être la version propre au PJ) // v741 : signApi (signature du livret), onDone (passage à la checklist de debug)
  const [open, setOpen] = useState(false), [focus, setFocus] = useState(null), [edit, setEdit] = useState(null);
  const steps = bookStepsOf(book);
  const io = useBookIo({ r, plan, book: book || {}, saveTests, who, meta, signApi }), pr = manualProgress(book, io.rows);
  const nx = steps.findIndex(x => !(io.rows[x.id] || {}).v), resumeAt = nx < 0 ? "" : " · " + withNum(stepNums(book)[steps[nx].id], steps[nx].title); // v796
  if (book && book.loading) return <div aria-label="Chargement du livret" className="enogia-skeleton" style={{ height: 160, borderRadius: 12 }} />;
  const pinned = !!(plan.book && plan.book.v), cv = curVersion(common || book);
  const backCommon = async () => { if (await askConfirm({ title: r.pj + " : revenir au livret commun ?", message: "Le PJ suivra la version commune V" + cv + ". Sa version propre (V" + plan.book.v + ") reste consultable dans Tests › Checklists ; les réponses déjà saisies restent.", confirmLabel: "Revenir à la version commune" })) saveTests(pinPlan(plan, null)); };
  const verLine = <div style={{ fontSize: 13, color: T.ink500, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
    <span>{pinned ? "Livret V" + plan.book.v + ", propre à ce PJ" : "Livret commun, version V" + cv}</span>
    {pinned && canAdmin && <button type="button" onClick={backCommon} style={{ ...linkBtn(), fontSize: 13 }}>Revenir à la version commune (V{cv})</button>}</div>;
  if (!steps.length) return <div style={{ border: "1px dashed " + T.line, borderRadius: 12, padding: 16, color: T.ink700, fontSize: FZ.sm }}>Le livret de configuration n'est pas encore écrit.{canAdmin ? " Écrivez-le dans Tests › Checklists › Livret de configuration (« Écrire le livret ») : il se modifie ensuite à tout moment, sans fichier Word." : " Un administrateur l'écrit dans Tests › Checklists."}</div>;
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(160px,200px) minmax(0,1fr)", gap: 24, alignItems: "start" }} className="enogia-book-cover">
      <DocCover r={r} onClick={() => { setFocus(null); setOpen(true); }} label={"Ouvrir le livret de configuration de " + r.pj} top={book.ref || "ENOGIA"} title={book.title || BOOK_DOC.title} foot={book.chapters.length + " chapitres"} footR={pr.valid + " / " + pr.total} />{/* v800 */}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZ.sm }}><b style={{ color: T.ink900 }}>{pr.valid} / {pr.total} étapes validées</b><span style={{ color: T.emerald600, fontWeight: 600 }}>{pr.ok} OK</span><span style={{ color: pr.pb ? T.red600 : T.ink500, fontWeight: 600 }}>{pr.pb} problème{pr.pb > 1 ? "s" : ""}</span><span style={{ color: T.ink500 }}>{pr.todo} à faire</span>{io.signed && <span style={{ color: io.lastAt > io.signed.at ? T.amber600 : T.emerald600, fontWeight: 500 }}>{io.lastAt > io.signed.at ? "Modifié depuis la signature" : "Signé le " + fdt(io.signed.at) + " par " + io.signed.name}</span>}</div>
          <div role="progressbar" aria-label="Étapes validées" aria-valuenow={pr.total ? Math.round(pr.valid / pr.total * 100) : 0} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", marginTop: 6 }}><i style={{ display: "block", height: "100%", width: (pr.total ? pr.valid / pr.total * 100 : 0) + "%", background: T.emerald500 }} /></div>
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid " + T.line }}>
          {pr.byChap.map((c, i) => <li key={c.id}><button type="button" onClick={() => { setFocus({ chap: c.id }); setOpen(true); }} style={{ width: "100%", display: "flex", gap: 12, padding: "9px 2px", minHeight: 40, border: "none", borderBottom: "1px solid " + T.line, background: "transparent", fontSize: FZ.sm, color: T.ink900, cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
            {!book.noNum && <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, color: T.ink500, minWidth: 18 }}>{i + 1}</span>}<span style={{ flex: 1, minWidth: 0 }}>{c.title}</span>
            <em style={{ fontStyle: "normal", color: c.pb ? T.red600 : T.ink500, fontWeight: c.pb ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{c.pb ? c.pb + " problème" + (c.pb > 1 ? "s" : "") + " · " : ""}{c.valid} / {c.total}</em></button></li>)}
        </ol>
        {pr.problems.length > 0 && <div style={{ fontSize: 13 }}><b style={{ color: T.red600, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: T.red600 }} />{pr.problems.length} problème{pr.problems.length > 1 ? "s" : ""} signalé{pr.problems.length > 1 ? "s" : ""}</b>{/* v727 : plus d'encadré rose */}
          {pr.problems.slice(0, 4).map(p => <div key={p.id} style={{ marginTop: 4, color: T.ink900 }}><button type="button" onClick={() => { setFocus({ id: p.id }); setOpen(true); }} style={{ border: "none", background: "transparent", padding: 0, minHeight: 24, color: T.ink900, fontWeight: 500, cursor: "pointer", textDecoration: "underline", fontFamily: T.font, fontSize: 13 }}>{p.title}</button>{p.c ? " : " + p.c : ""}</div>)}
          {pr.problems.length > 4 && <div style={{ color: T.ink700, marginTop: 4 }}>+ {pr.problems.length - 4} autre{pr.problems.length - 4 > 1 ? "s" : ""} dans le livret</div>}</div>}
        {verLine}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" onClick={() => { setFocus(null); setOpen(true); }} style={B("sec", "md")}>{canMark ? (pr.valid || pr.ok || pr.pb ? (pr.valid < pr.total ? "Reprendre le livret" + resumeAt : "Relire et signer") : "Ouvrir le livret") : "Consulter le livret"}</button>{/* v741 : on reprend là où on s'était arrêté */}
          <IoButtons io={io} canMark={canMark} />
        </div>
      </div>
    </div>
    {open && <BookReader {...{ r, book, bookApi, canMark, io, focus, who }} onDone={onDone ? () => { setOpen(false); onDone(); } : undefined} onEdit={canAdmin && bookApi ? id => { setOpen(false); setEdit({ id }); } : null} onClose={() => setOpen(false)} />}
    {edit && <Suspense fallback={null}><BookEditor book={book} bookApi={bookApi} startId={edit.id} pj={r.pj} onSaved={res => { if (res.pj) saveTests(pinPlan(plan, res.v)); else if (pinned) saveTests(pinPlan(plan, null)); }} onRead={id => { setEdit(null); setFocus({ id }); setOpen(true); }} onClose={() => setEdit(null)} /></Suspense>}
  </>;
}
export function BookImg({ k, src, bookApi }) {
  const [url, setUrl] = useState(null), [none, setNone] = useState(false);
  useEffect(() => { let on = true; if (!k || !bookApi) { setNone(true); return undefined; } bookApi.loadImg(k).then(d => { if (!on) return; if (d) setUrl(d); else setNone(true); }); return () => { on = false; }; }, [k, bookApi]);
  if (none) return <div style={{ fontSize: 12, color: T.ink500, border: "1px dashed " + T.line, borderRadius: 8, padding: 8, margin: "6px 0" }}>Image non disponible ({src})</div>;
  return url ? <img src={url} alt="" style={{ display: "block", maxWidth: "100%", height: "auto", borderRadius: 4, margin: "8px 0", border: "1px solid " + T.line, background: "#FFFFFF" }} /> : <div aria-hidden="true" style={{ height: 120, borderRadius: 4, background: T.surfaceAlt, margin: "8px 0" }} />;
}
// v729 (maquette maquettes-design/v730-checklists-livret.html, point 2D validé) : le livret se lit comme un mode d'emploi — sommaire numéroté
// avec recherche à gauche, l'étape au centre (instructions numérotées, tableau de paramètres, figures, encadré « Attention »), et à droite
// « Pour cette machine » (OK / Problème, commentaire) quand il est ouvert depuis un PJ en mode Contrôler. Ouvert sans PJ = lecture seule.
const WARN = /^(attention|important|danger|avertissement|nota|remarque)\b/i;
function Blocks({ blocks, book, bookApi, color, hideCheck }) {
  const out = []; let list = null;
  const flush = () => { if (list) { out.push(<ol key={"l" + out.length} style={{ listStyle: "none", margin: "0 0 14px", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>{list.map((t, j) => <li key={j} style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10, fontSize: 15, lineHeight: 1.55, color: T.ink700 }}>
    <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px " + T.ink900, color: T.ink900, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontSize: 13, fontWeight: 500 }}>{j + 1}</span><span style={{ whiteSpace: "pre-line" }}>{t}</span></li>)}</ol>); list = null; } };
  blocks.forEach((b, i) => {
    if (b.t === "p" && b.list) { (list = list || []).push(b.text); return; }
    flush();
    if (b.t === "img") out.push(<figure key={i} style={{ margin: "16px 0 6px", borderRadius: 12, border: "1px solid " + T.line, background: T.surface, padding: 14, display: "grid", placeItems: "center" }}><BookImg src={b.src} k={(book.images || {})[b.src]} bookApi={bookApi} /></figure>);
    else if (b.t === "chart") out.push(<ChartView key={i} x={b} color={color} />); // v741
    else if (b.t === "sch") out.push(<SchemaView key={i} x={b} book={book} bookApi={bookApi} />); // v741
    else if (b.t === "check") { if (!hideCheck) out.push(<CheckView key={i} x={b} />); } // v741 : en contrôle, la validation est la carte OK / NOK
    else if (b.t === "table") { const rows = b.rows.map(rw => (Array.isArray(rw) ? rw : rw.c || [])), [h, ...rest] = rows;
      out.push(<div key={i} style={{ margin: "8px 0 16px", maxWidth: 680 }}><table style={{ borderCollapse: "collapse", width: "100%", fontSize: 14 }}>
        <thead><tr>{h.map((c, k) => <th key={k} style={{ textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 10px", borderBottom: "1px solid " + T.ink300, overflowWrap: "anywhere" }}>{c}</th>)}</tr></thead>
        <tbody>{rest.map((rw, j) => <tr key={j}>{rw.map((c, k) => <td key={k} style={{ padding: "8px 10px", borderBottom: "1px solid " + T.line, verticalAlign: "top", color: T.ink900, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere", ...(k === 0 && rw.length > 2 ? { fontFamily: T.fontMono, fontSize: 13, color: T.ink500 } : {}) }}>{c}</td>)}</tr>)}</tbody></table></div>); }
    else if (b.cap) out.push(<p key={i} style={{ margin: "0 0 14px", fontSize: 12, color: T.ink500 }}>{b.text}</p>);
    else if (b.warn || WARN.test(b.text)) out.push(<p key={i} style={{ margin: "14px 0", padding: "10px 14px", borderLeft: "3px solid " + T.amber500, background: T.surface, borderRadius: "0 8px 8px 0", fontSize: 14, lineHeight: 1.5, color: T.ink700, whiteSpace: "pre-line", maxWidth: "70ch" }}>{b.text}</p>);
    else out.push(<p key={i} style={{ margin: "0 0 12px", fontSize: 15, lineHeight: 1.6, maxWidth: "68ch", color: T.ink700, whiteSpace: "pre-line" }}>{b.text}</p>);
  });
  flush(); return out;
}
// v741 : pastille d'état d'une étape dans le sommaire (coche verte, « ! » rouge, rond vide)
function StepDot({ st }) {
  if (st === "ok") return <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: "50%", background: T.emerald500, color: inkOn(T.emerald500), display: "grid", placeItems: "center", flex: "none" }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>;
  if (st === "pb") return <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: "50%", background: T.red600, color: inkOn(T.red600), display: "grid", placeItems: "center", flex: "none", fontSize: 12, fontWeight: 600, lineHeight: 1 }}>!</span>;
  return <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px " + T.ink300, flex: "none", margin: 1 }} />;
}
// v729 (point 2D) : le livret se lit comme un mode d'emploi. v741 (maquette v743 validée) : frise des familles (un segment par étape), sommaire
// par famille (pastille de couleur, coche / « ! » par étape), numéro de l'étape dans la couleur de sa famille ; en « Contrôler », la carte de
// validation (OK / NOK, valeur lue si une valeur est attendue) termine l'étape et l'étape suivante reste verrouillée tant qu'elle n'est pas
// validée (un problème demande son commentaire) ; carte « famille terminée » ; après la dernière étape, « Récapitulatif et signature » :
// on relit, on signe (signApi, clé « book »), puis « Configuration finalisée » et passage automatique à la checklist de debug (onDone).
export function BookReader({ r, book, bookApi, canMark, io, focus, onClose, onEdit, onDone, who }) { // v731 : onEdit(id) = passer en « Modifier » (admins des tests)
  const all = bookStepsOf(book), rows = (io && io.rows) || {}, pr = manualProgress(book, rows);
  const num = stepNums(book), fam = {}; book.chapters.forEach((c, i) => c.steps.forEach(x => { fam[x.id] = i; }));
  const [mode, setMode] = useState(io ? "check" : "read"), check = mode === "check" && !!io;
  const isDone = id => { const w = rows[id]; return !!(w && (w.v || w.s === "pb") && (w.s !== "pb" || String(w.c || "").trim())); }; // un problème décrit compte comme traité
  const reach = () => true; // v752 : navigation libre, 📝 sur les étapes laissées derrière ; la signature attend que tout soit validé
  const [q, setQ] = useState(""), [msg, setMsg] = useState(""), [won, setWon] = useState(null), [fin, setFin] = useState(null);
  const [view, setView] = useState(() => (io && !(focus && (focus.id || focus.chap)) && all.length && all.every(x => isDone(x.id)) ? "recap" : "page"));
  const [curId, setCurId] = useState(() => { if (focus && focus.id) return focus.id; if (focus && focus.chap) { const x = all.find(y => y.chap === focus.chap); if (x) return x.id; } const t = io && all.find(x => !isDone(x.id)); return (t || all[0] || {}).id; });
  const list = filterSteps(book, rows, { q }), at = Math.max(0, all.findIndex(x => x.id === curId)), s = all[at], row = (s && rows[s.id]) || {}, st = stepStatus(row);
  const recap = check && view === "recap", color = s ? famColor(fam[s.id]) : T.ink700, ck = s ? checkOf(s) : null, chap = s ? book.chapters[fam[s.id]] : null;
  const cmtRef = useRef(null), artRef = useRef(null), okRef = useRef(null), valRef = useRef(null);
  const go = id => { const i = all.findIndex(x => x.id === id); if (i < 0 || !reach(i)) return; setMsg(""); setView("page"); setCurId(id); if (artRef.current) artRef.current.scrollTop = 0; };
  const toRecap = () => { setMsg(""); setView("recap"); if (artRef.current) artRef.current.scrollTop = 0; };
  const prev = all[at - 1], nxt = all[at + 1];
  const [far, setFar] = useState(at); useEffect(() => { setFar(f => Math.max(f, recap ? all.length : at)); }, [at, recap, all.length]);
  const skipped = id => check && !isDone(id) && all.findIndex(x => x.id === id) < far;
  const saveNote = () => { const t = cmtRef.current ? cmtRef.current.value.trim() : ""; if (s && io && t !== (row.c || "")) io.setRow(s.id, { c: t }); return t; };
  const mark = v => { if (!s || !canMark || !check || recap) return; const t = saveNote(), val = valRef.current ? valRef.current.value.trim() : undefined;
    io.setRow(s.id, { s: v, v: true, ...(val !== undefined ? { val } : {}) }); setMsg("");
    if (v === "pb") { if (!t) setTimeout(() => { if (cmtRef.current) cmtRef.current.focus(); }, 60); return; } // v753 : la zone du problème s'ouvre sous le NOK
    if (st !== "ok") checkOn(okRef.current);
    const lastOfFam = chap && chap.steps[chap.steps.length - 1].id === s.id, famOk = chap && chap.steps.every(x => x.id === s.id || isDone(x.id));
    if (lastOfFam && famOk && nxt) setWon({ text: chap.title, sub: "Famille terminée · " + chap.steps.length + " étape" + (chap.steps.length > 1 ? "s" : ""), color });
    if (nxt) { setView("page"); setCurId(nxt.id); if (artRef.current) artRef.current.scrollTop = 0; } else if (all.every(x => x.id === s.id || isDone(x.id))) { validated({ el: okRef.current, big: true }); setView("recap"); } };
  const next = () => { if (nxt) go(nxt.id); else toRecap(); };
  const live = useRef({}); live.current = { mark, next, prev, go, fin };
  useEffect(() => { const k = e => { const tag = e.target && e.target.tagName, L = live.current;
      if (e.key === "Escape") { if (!L.fin) onClose(); return; }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.ctrlKey || e.metaKey || e.altKey || L.fin) return;
      if (e.key === "ArrowRight") { e.preventDefault(); L.next(); } else if (e.key === "ArrowLeft") { e.preventDefault(); if (L.prev) L.go(L.prev.id); }
      else if (e.key === "o" || e.key === "O") { e.preventDefault(); L.mark("ok"); } else if (e.key === "n" || e.key === "N" || e.key === "p" || e.key === "P") { e.preventDefault(); L.mark("pb"); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const seg = (on, bad) => ({ minWidth: 72, minHeight: 40, borderRadius: 8, border: "none", fontFamily: T.font, fontSize: 14, fontWeight: 600, cursor: canMark ? "pointer" : "default", background: on ? (bad ? T.red600 : T.emerald600) : "transparent", color: on ? inkOn(bad ? T.red600 : T.emerald600) : T.ink700, // v739 : OK lisible en sombre ; v783 : OK en vert, NOK en rouge
    boxShadow: on ? "none" : "inset 0 0 0 1px " + T.line });
  const blockedNext = false;
  const pager = (x, right) => { const last = right && !x && check; if (!x && !last) return <span style={{ flex: 1 }} />; const dis = right && blockedNext, ink = last && !dis;
    return <button type="button" disabled={dis} title={dis ? "Validez cette étape pour continuer" : undefined} onClick={() => (right ? next() : go(x.id))} className="e-hov"
      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start", gap: 2, padding: "10px 14px", borderRadius: 12, border: "none", background: ink ? T.ink900 : "transparent", "--e-hov-bg": ink ? T.ink900 : T.surface, boxShadow: ink ? "none" : "0 0 0 1px " + T.line, cursor: dis ? "not-allowed" : "pointer", opacity: dis ? 0.55 : 1, fontFamily: T.font, color: ink ? inkOn(T.ink900) : T.ink900, fontSize: 15, fontWeight: 600, textAlign: right ? "right" : "left", minWidth: 0 }}>
      <span style={{ fontSize: 12, fontWeight: 500, color: ink ? inkOn(T.ink900) : T.ink500 }}>{last ? "Dernière étape" : right ? "Suivante →" : "← Précédente"}</span>{last ? "Récapitulatif et signature →" : num[x.id] + " " + x.title}</button>; };
  const ids = new Set(list.map(x => x.id));
  const famRows = pr.byChap.map((c, i) => ({ id: c.id, title: c.title, d: c.valid, t: c.total, bad: c.pb, badWord: " problème" + (c.pb > 1 ? "s" : ""), color: famColor(i) }));
  return <div role="dialog" aria-modal="true" aria-label={"Livret de configuration" + (r ? " " + r.pj : "")} className="enogia-book-reader e-ckdlg-wrap" onMouseDown={e => { if (e.target === e.currentTarget && !fin) onClose(); }}
    style={{ position: "fixed", inset: 0, zIndex: 10020, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, fontFamily: T.font }}>
    <div className="e-ckdlg" style={{ width: "min(1600px,100%)", height: "96dvh", display: "flex", flexDirection: "column", background: T.card, borderRadius: 20, boxShadow: T.shadowLg, overflow: "hidden", color: T.ink900, position: "relative" }}>
      <header style={{ display: "flex", alignItems: "center", gap: "8px 12px", padding: "12px 20px", borderBottom: "1px solid " + T.line, minWidth: 0, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, minWidth: 0, overflowWrap: "anywhere" }}>{book.title || BOOK_DOC.title}</span>{/* v853 : le titre passe à la ligne au téléphone (384 px sur 375) */}
        {book.ref && <span className="e-flow-lead" style={{ fontSize: 13, color: T.ink500, fontFamily: T.fontMono, whiteSpace: "nowrap" }}>{book.ref}</span>}
        {r && <PjPlate pj={r.pj} />}
        {io && <FlowCrumb at={0} done={[!!io.signed]} />}
        <span style={{ flex: 1 }} />
        {io && <Segmented label="Mode du livret" size="md" value={mode} onChange={v => (v === "edit" ? onEdit(s && s.id) : setMode(v))} options={[["check", "Contrôler"], ["read", "Lire"], ...(onEdit ? [["edit", "Modifier"]] : [])]} />}
        {!io && onEdit && <Segmented label="Mode du livret" size="md" value="read" onChange={v => v === "edit" && onEdit(s && s.id)} options={[["read", "Lire"], ["edit", "Modifier"]]} />}
        <IconBtn icon="close" label="Fermer le livret" onClick={onClose} />
      </header>
      <div style={{ padding: "10px 20px 12px", borderBottom: "1px solid " + T.line, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, minWidth: 0 }}>
          <b style={{ fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{recap ? "Récapitulatif et signature" : s ? withNum(num[s.id], s.title, " · ") : ""}</b>
          {check && <span style={{ color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{pr.valid} / {pr.total} étapes{pr.pb ? <b style={{ color: T.red600, fontWeight: 600 }}> · {pr.pb} problème{pr.pb > 1 ? "s" : ""}</b> : ""}</span>}
        </div>
        <Frise label="Familles du livret" groups={book.chapters.map((c, i) => ({ id: c.id, title: c.title, color: famColor(i), cells: c.steps.map(x => ({ id: x.id, title: withNum(num[x.id], x.title), st: !check ? "" : stepStatus(rows[x.id]) === "pb" ? "bad" : (rows[x.id] || {}).v ? "ok" : "" })) }))}
          cur={recap ? "" : s && s.id} canGo={id => reach(all.findIndex(x => x.id === id))} onPick={go} />
        {/* v840 (lot 4 du téléphone) : sous 700 px, le sommaire numéroté devient une liste (la colonne de gauche est cachée) */}
        <select className="e-flow-psel e-sel" aria-label="Étape du livret" value={recap ? "__recap" : s ? s.id : ""} onChange={e => (e.target.value === "__recap" ? toRecap() : go(e.target.value))}>
          {book.chapters.map(c => <optgroup key={c.id} label={c.title}>{c.steps.map(x => <option key={x.id} value={x.id} disabled={!reach(all.findIndex(y => y.id === x.id))}>{withNum(num[x.id], x.title, " · ")}</option>)}</optgroup>)}
          {check && <option value="__recap">Récapitulatif et signature</option>}</select>
      </div>
      <div className="enogia-book-cols e-flow-body" style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "280px minmax(0,1fr)" }}>
        <nav aria-label="Sommaire du livret" style={{ borderRight: "1px solid " + T.line, background: T.surface, padding: "14px 12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher un paramètre, un repère…" aria-label="Chercher dans le livret" style={{ ...field(), fontSize: 13, minHeight: 34, marginBottom: 8 }} />
          {book.chapters.map((c, i) => { const vis = c.steps.filter(x => ids.has(x.id)); if (!vis.length) return null; const cp = pr.byChap[i] || {};
            return <div key={c.id}>
              <div style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 600, color: T.ink900, padding: "12px 8px 4px" }}>
                <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: famColor(i) }} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{c.title}</span>
                {check && <span style={{ whiteSpace: "nowrap", fontSize: 12, fontWeight: 500, color: cp.pb ? T.red600 : cp.total && cp.valid === cp.total ? T.emerald600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{cp.pb ? cp.pb + " pb · " : ""}{cp.valid} / {cp.total}</span>}</div>
              {vis.map(x => { const on = !recap && s && x.id === s.id, ok = reach(all.findIndex(y => y.id === x.id)); return <button key={x.id} type="button" disabled={!ok} title={ok ? undefined : "Validez les étapes précédentes d'abord"} onClick={() => go(x.id)} aria-current={on ? "page" : undefined} className="e-hov"
                style={{ width: "100%", display: "flex", gap: 8, alignItems: "center", padding: "6px 8px 6px 14px", minHeight: 32, border: "none", borderRadius: 6, background: on ? T.card : "transparent", "--e-hov-bg": T.card, boxShadow: on ? "0 0 0 1px " + T.line + ", inset 3px 0 0 " + famColor(i) : "none", cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : 0.5, textAlign: "left", fontFamily: T.font, fontSize: 13, fontWeight: on ? 600 : 500, color: on ? T.ink900 : T.ink700 }}>
                {num[x.id] && <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink500, width: 30, flex: "none" }}>{num[x.id]}</span>}<span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{x.title}</span>
                {check && (skipped(x.id) && stepStatus(rows[x.id]) !== "pb" ? <span role="img" aria-label="À reprendre" title="À reprendre" style={{ flex: "none", fontSize: 13 }}>{REMIND}</span> : <StepDot st={(rows[x.id] || {}).v || stepStatus(rows[x.id]) === "pb" ? stepStatus(rows[x.id]) : "todo"} />)}</button>; })}
            </div>; })}
          {!list.length && <div style={{ fontSize: 13, color: T.ink500, padding: 8 }}>Rien ne correspond à « {q} »</div>}
          {check && <button type="button" onClick={toRecap} aria-current={recap ? "page" : undefined} className="e-hov"
            style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", padding: "9px 10px", minHeight: 36, border: "none", borderRadius: 8, background: recap ? T.card : "transparent", "--e-hov-bg": T.card, boxShadow: recap ? "0 0 0 1px " + T.line : "inset 0 1px 0 " + T.line, cursor: "pointer", fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.ink900, textAlign: "left" }}>
            <StepDot st={io.signed ? "ok" : "todo"} />Récapitulatif et signature</button>}
        </nav>
        <article ref={artRef} aria-label={recap ? "Récapitulatif et signature" : s ? s.title : "Livret"} style={{ overflowY: "auto", padding: "24px 40px 32px", minWidth: 0, position: "relative" }}>
          {recap ? <BookRecap {...{ r, book, io, pr, famRows, canMark, who, onDone, num }} nDone={all.filter(x => isDone(x.id)).length} left={all.filter(x => !isDone(x.id))} onGo={go} onFinal={f => setFin(f)} />
          : s ? <div key={s.id} className="e-flow-page" style={{ maxWidth: 820 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: T.ink500, marginBottom: 6 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />{s.chapTitle}{chap ? " · étape " + (chap.steps.findIndex(x => x.id === s.id) + 1) + " sur " + chap.steps.length : ""}</div>
            <h2 style={{ margin: "0 0 18px", display: "flex", alignItems: "baseline", gap: 14, fontWeight: 400 }}>{num[s.id] && <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.hero, fontWeight: 300, color: inkTone(color), lineHeight: 1, letterSpacing: "-.02em" }}>{num[s.id]}</span>}<span style={{ fontFamily: T.fontDisplay, fontSize: FZ.xxl, fontWeight: 500, letterSpacing: "-.01em", lineHeight: 1.15, color: T.ink900 }}>{s.title}</span></h2>
            <Blocks blocks={s.blocks} book={book} bookApi={bookApi} color={color} hideCheck={check} />
            {check && <div className="enogia-cl-in" style={{ marginTop: 18, padding: "14px 16px", borderRadius: 12, background: T.card, display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "8px 14px", alignItems: "center",
              boxShadow: (canMark && !isDone(s.id) ? "0 0 0 2px " + T.ink900 : "0 0 0 1px " + T.line) + (st === "pb" ? ", inset 4px 0 0 " + T.red600 : row.v ? ", inset 4px 0 0 " + T.emerald500 : "") }}>
              <div style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Validation</span>
                <span style={{ display: "block", fontSize: FZ.lg, fontWeight: 600, color: st === "pb" ? T.red600 : T.ink900 }}>{(ck && ck.label) || "Étape réalisée sur " + r.pj}</span>
                {ck && ck.expect && <span style={{ display: "block", fontSize: 13, color: T.ink500 }}>Attendu {ck.expect}</span>}</div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                {ck && ck.expect && <input ref={valRef} key={s.id + "|" + (row.val || "")} defaultValue={row.val || ""} disabled={!canMark} placeholder="Valeur lue" aria-label={"Valeur lue : " + (ck.label || s.title)} onBlur={e => { const v = e.target.value.trim(); if (canMark && v !== (row.val || "") && (row.v || row.c)) io.setRow(s.id, { val: v }); }} style={{ ...field(), width: 120, minHeight: 40, fontSize: 14, fontFamily: T.fontMono }} />}
                {canMark ? <><button type="button" aria-pressed={st === "pb"} onClick={() => mark("pb")} style={seg(st === "pb", true)}>NOK</button>
                  <button type="button" ref={okRef} aria-pressed={st === "ok"} onClick={() => mark("ok")} style={seg(st === "ok")}>OK</button></>
                  : <span style={{ fontSize: 14, fontWeight: 600, color: st === "pb" ? T.red600 : T.ink900 }}>{Object.fromEntries(STEP_STATUS)[st]}</span>}
              </div>
              {/* v753 (demandé : « la zone commentaire du NOK sous le NOK, qui apparaît si on clique sur NOK ; la fiche à droite est inutile ») */}
              {(st === "pb" || row.c) && <label style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: st === "pb" && !row.c ? T.red600 : T.ink500 }}>{st === "pb" ? "Problème constaté" + (row.c ? "" : " (obligatoire)") : "Commentaire"}
                <textarea ref={cmtRef} key={s.id + "|" + (row.c || "")} defaultValue={row.c || ""} disabled={!canMark} onBlur={saveNote} rows={3}
                  placeholder={st === "pb" ? "Décrivez le problème : valeur lue, écart, ce qui a été fait" : ""} aria-label={(st === "pb" ? "Problème constaté : " : "Commentaire : ") + s.title}
                  style={{ ...field(), fontSize: 14, minHeight: 80, resize: "vertical", borderColor: st === "pb" && !row.c ? T.red600 : undefined }} /></label>}
              {row.by && <span style={{ gridColumn: "1 / -1", fontSize: 12, color: T.ink500 }}>{Object.fromEntries(STEP_STATUS)[st]} · {row.by}{row.at ? " · " + fdt(row.at) : ""}</span>}
            </div>}
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, marginTop: 24 }}>{pager(prev)}{pager(nxt, true)}</div>
            {check && (msg || blockedNext) && <div role="status" style={{ fontSize: 12, fontWeight: 500, color: /problème/.test(msg) ? T.red600 : T.ink500, textAlign: "right", marginTop: 6 }}>{msg || "Validez cette étape pour continuer"}</div>}
          </div> : <div style={{ color: T.ink500, fontSize: FZ.sm }}>Le livret est vide</div>}
          {won && <FamDone text={won.text} sub={won.sub} color={won.color} onEnd={() => setWon(null)} />}
        </article>
      </div>
      {fin && <Finale title="Configuration finalisée" sub={"Signée par " + fin.name + " · " + r.pj} next={onDone ? "la checklist de debug" : null} onGo={() => { setFin(null); onDone(); }} onStay={() => setFin(null)} />}
    </div>
  </div>;
}

// v741 : récapitulatif du livret, signature et finalisation de la configuration
function BookRecap({ r, book, io, pr, famRows, canMark, who, onDone, num, onGo, onFinal, nDone, left = [] }) {
  const [name, setName] = useState((io.signed && io.signed.name) || who || ""), [img, setImg] = useState(null), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const btnRef = useRef(null), signed = io.signed, changed = !!(signed && io.lastAt && io.lastAt > signed.at);
  const todo = pr.total - nDone, ready = !todo && !!img && ok && !!name.trim() && !busy;
  const why = todo ? "Encore " + todo + " étape" + (todo > 1 ? "s" : "") + " à valider" : !img ? "Signez dans le cadre" : !name.trim() ? "Indiquez votre nom" : !ok ? "Cochez la confirmation" : "";
  const sign = async () => { if (!ready) return; setBusy(true); setErr(""); const res = await io.sign(name.trim(), img); setBusy(false);
    if (res === false) { setErr("La signature n'a pas pu être enregistrée"); return; } validated({ el: btnRef.current, big: true }); onFinal({ name: name.trim() }); };
  const card = { padding: "18px 20px", borderRadius: 16, boxShadow: "0 0 0 1px " + T.line, background: T.card, display: "flex", flexDirection: "column", gap: 12, minWidth: 0 };
  return <div className="e-flow-page" style={{ maxWidth: 980 }}>
    <div style={{ fontSize: 12, color: T.ink500 }}>{book.title || BOOK_DOC.title} · {r.pj}</div>
    <h2 style={{ margin: "4px 0 4px", fontFamily: T.fontDisplay, fontSize: FZ.xxl, fontWeight: 500, lineHeight: 1.15 }}>Récapitulatif et signature</h2>
    <p style={{ margin: "0 0 20px", fontSize: FZ.md, color: T.ink500 }}>{onDone ? "Relisez, signez, puis on passe automatiquement à la checklist de debug" : "Relisez puis signez pour finaliser la configuration"}</p>
    <div className="e-flow-in" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 18, alignItems: "start" }}>
      <div style={card}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}><span style={{ fontFamily: T.fontDisplay, fontSize: FZ.hero, fontWeight: 300, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{pr.valid}</span><span style={{ fontSize: FZ.lg, color: T.ink500 }}>/ {pr.total} étapes validées</span></div>
        <span style={{ fontSize: 13, color: pr.pb ? T.red600 : T.ink500, fontWeight: pr.pb ? 600 : 500 }}>{pr.pb} problème{pr.pb > 1 ? "s" : ""} · {todo} à faire</span>
        <FamBars rows={famRows} />
        {left.length > 0 && <div style={{ borderTop: "1px solid " + T.line, paddingTop: 10 }}>{/* v752 : étapes laissées derrière, à reprendre avant de signer */}
          <span style={{ fontSize: 12, color: T.ink500 }}>À reprendre avant de signer</span>
          {left.slice(0, 12).map(p => <button key={p.id} type="button" onClick={() => onGo(p.id)} className="e-hov" style={{ display: "grid", gridTemplateColumns: "22px 40px minmax(0,1fr)", gap: 8, width: "100%", textAlign: "left", padding: "8px 4px", border: "none", borderBottom: "1px solid " + T.line, background: "transparent", "--e-hov-bg": T.surface, cursor: "pointer", fontFamily: T.font, fontSize: 13, color: T.ink900 }}>
            <span role="img" aria-label="À reprendre">{REMIND}</span>{num[p.id] && <span style={{ fontFamily: T.fontMono, color: T.ink500 }}>{num[p.id]}</span>}<span style={{ fontWeight: 500 }}>{p.title}</span></button>)}
          {left.length > 12 && <span style={{ fontSize: 12, color: T.ink500 }}>et {left.length - 12} autre{left.length - 12 > 1 ? "s" : ""}</span>}
        </div>}
        {pr.problems.length > 0 && <div style={{ borderTop: "1px solid " + T.line, paddingTop: 10 }}>
          <span style={{ fontSize: 12, color: T.ink500 }}>À suivre</span>
          {pr.problems.map(p => <button key={p.id} type="button" onClick={() => onGo(p.id)} className="e-hov" style={{ display: "grid", gridTemplateColumns: "40px minmax(0,1fr)", gap: 8, width: "100%", textAlign: "left", padding: "8px 4px", border: "none", borderBottom: "1px solid " + T.line, background: "transparent", "--e-hov-bg": T.surface, fontFamily: T.font, fontSize: 13, color: T.ink900, cursor: "pointer" }}>
            <span style={{ fontFamily: T.fontMono, color: T.red600 }}>{num[p.id]}</span><span><b style={{ fontWeight: 600 }}>{p.title}</b>{p.c ? <span style={{ display: "block", color: T.ink500 }}>{p.c}</span> : null}</span></button>)}
        </div>}
      </div>
      <div style={card}>
        <span style={{ fontSize: FZ.md, fontWeight: 600 }}>Signature du testeur</span>
        {signed && <span role="status" style={{ fontSize: 13, fontWeight: 500, color: changed ? T.amber600 : T.emerald600 }}>Signée le {fdt(signed.at)} par {signed.name}{changed ? " · modifiée depuis, à signer de nouveau" : ""}</span>}
        {canMark ? <>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 }}>Nom<input value={name} onChange={e => setName(e.target.value)} style={{ ...field(), fontSize: 14, minHeight: 36 }} /></label>
          <SignPad onChange={setImg} />
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, color: T.ink900, cursor: "pointer" }}><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} style={{ marginTop: 2, width: 16, height: 16 }} />
            Je confirme la configuration de {r.pj}{pr.pb ? " (avec " + pr.pb + " point" + (pr.pb > 1 ? "s" : "") + " à suivre)" : ""}</label>
          <button type="button" ref={btnRef} disabled={!ready} title={why || undefined} onClick={sign} style={{ ...B("pri", "md"), justifyContent: "center", minHeight: 44 }}>{busy ? "Enregistrement…" : signed ? "Signer de nouveau et finaliser" : "Signer et finaliser la configuration"}</button>
          {why && <span role="status" style={{ fontSize: 12, color: T.ink500, textAlign: "center" }}>{why}</span>}
          {err && <span role="alert" style={{ fontSize: 12, color: T.red600, fontWeight: 500 }}>{err}</span>}
        </> : <span style={{ fontSize: 13, color: T.ink500 }}>Seuls le testeur affecté et les administrateurs signent le livret</span>}
        {signed && !changed && onDone && <button type="button" onClick={onDone} style={{ ...B("sec", "md"), justifyContent: "center" }}>Continuer : checklist de debug →</button>}
      </div>
    </div>
  </div>;
}

// ── D14 : fréquences turbines figées et vibrations (dans l'étape « Checklist de debug »)
// v806 (demandé : « un tableau en haut pour la turbine A et un tableau en dessous pour la turbine B ; voir toutes les colonnes sans défiler ») :
// un tableau par turbine, quatre colonnes (mesure, relevé, plage ou limite, résultat) ; une ligne pour les vibrations, une par vitesse
export function VibBlock({ plan, rows, canMark, saveTests, who, canAdmin, model, gamme }) {
  const debug = plan.debug || {}, v = debug.vib || {}, pr = vibProgress(debug, rows), sps = vibSpeeds(model), spd = debug.spd || {}, spr = speedProgress(debug, model, gamme), L = FREQ_LOOK();
  const stamp = p => saveTests({ ...plan, debug: { ...debug, name: debug.name || who, ...p, at: new Date().toISOString() } });
  const save = (id, val) => stamp({ vib: { ...v, [id]: val } }), saveSp = (tid, sid, val) => stamp({ spd: { ...spd, [tid]: { ...(spd[tid] || {}), [sid]: val } } });
  const th = { ...tableTh(), padding: "6px 10px" }, cell = { padding: "6px 10px", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", color: T.ink900, verticalAlign: "middle", overflowWrap: "anywhere" };
  const inp = (ok) => ({ ...field(), width: "100%", maxWidth: 120, boxSizing: "border-box", textAlign: "right", fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", ...(ok ? { borderColor: ok } : {}) });
  const res = (txt, ink, bg) => <td style={{ ...cell, fontWeight: 600, color: ink, background: bg || "transparent" }}>{txt}</td>;
  return <section aria-label="Vitesses turbines et vibrations" style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
    <header style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600 }}>Vitesses turbines et vibrations</b>
      <span style={{ fontSize: 12, color: pr.over || spr.out ? T.red600 : T.ink500, fontWeight: 500 }}>{pr.done + spr.done} / {pr.total + spr.total} relevé{pr.total + spr.total > 1 ? "s" : ""}{pr.over ? " · " + pr.over + " vibration" + (pr.over > 1 ? "s" : "") + " au-dessus de la limite" : ""}{spr.out ? " · " + spr.out + " hors plage" : ""}</span>
      <span style={{ flex: 1 }} />{canAdmin && <span style={{ fontSize: 12, color: T.ink500 }}>Réglage : Tests › Checklists</span>}</header>
    {rows.map(rw => rw.na ? <div key={rw.id} style={{ border: "1px solid " + T.line, borderRadius: 12, padding: "10px 14px", background: T.panelDim, color: T.ink500, fontSize: FZ.sm }}>
        <b style={{ fontFamily: T.fontDisplay, fontWeight: 600, color: T.ink700 }}>{rw.label}</b> · N/A : une seule turbine sur cette gamme</div>
      : <div key={rw.id} style={{ border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", padding: "8px 12px", background: T.surface, borderBottom: "1px solid " + T.line }}>
          <b style={{ fontFamily: T.fontDisplay, fontSize: 15, fontWeight: 600, color: T.ink900 }}>{rw.label}</b>
          <span style={{ fontSize: 12, color: T.ink500 }}>Vitesse figée : <b style={{ color: rw.freq ? T.ink900 : T.ink500, fontWeight: 600 }}>{rw.freq || "à régler"}</b></span></div>
        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <colgroup><col style={{ width: "30%" }} /><col style={{ width: "22%" }} /><col style={{ width: "26%" }} /><col style={{ width: "22%" }} /></colgroup>
          <thead><tr><th style={th}>Mesure</th><th style={th}>Relevé</th><th style={th}>Plage ou limite</th><th style={th}>Résultat</th></tr></thead>
          <tbody>
            {(() => { const over = vibOver(v[rw.id], rw.limit); return <tr><td style={{ ...cell, color: T.ink700 }}>Vibrations</td>
              <td style={cell}><input disabled={!canMark} key={rw.id + (v[rw.id] || "")} defaultValue={v[rw.id] || ""} inputMode="decimal" placeholder="—" aria-label={"Vibrations relevées : " + rw.label}
                onBlur={e => { const t = e.target.value.trim(); if (t !== (v[rw.id] || "")) save(rw.id, t); }} style={inp(over == null ? null : over ? T.red600 : T.emerald600)} /></td>
              <td style={{ ...cell, color: T.ink500 }}>{rw.limit ? "≤ " + rw.limit : "—"}</td>
              {res(over == null ? (String(v[rw.id] || "").trim() ? "relevé" : "à saisir") : over ? "Au-dessus" : "OK", over == null ? T.ink500 : over ? T.red600 : T.emerald600, over == null ? null : over ? T.red100 : T.emerald100)}</tr>; })()}
            {sps.map(sp => { const val = (spd[rw.id] && spd[rw.id][sp.id]) || "", rg = speedRange(model, rw.id, sp.id), st = freqStatus(val, rg), lk = L[st], plage = rg.min || rg.max ? (rg.min || "…") + " – " + (rg.max || "…") + " rpm" : "sans plage";
              return <tr key={sp.id}><td style={{ ...cell, color: T.ink700 }}>Vitesse {sp.label}</td>
                <td style={cell}><input disabled={!canMark} key={rw.id + sp.id + val} defaultValue={val} inputMode="decimal" placeholder="—" aria-label={"Vitesse relevée " + rw.label + " à " + sp.label + " (" + plage + ")"}
                  onBlur={e => { const t = e.target.value.trim(); if (t !== val) saveSp(rw.id, sp.id, t); }} style={inp(st === "in" ? T.emerald600 : st === "out" ? T.red600 : null)} /></td>
                <td style={{ ...cell, color: T.ink500 }}>{plage}</td>
                {res(st === "in" ? "✓ dans la plage" : st === "out" ? "Hors plage" : val ? "relevé" : "à saisir", st === "in" || st === "out" ? lk.ink : T.ink500, st === "in" || st === "out" ? lk.bg : null)}</tr>; })}
          </tbody>
        </table>
      </div>)}
    {!sps.length && canAdmin && <span style={{ fontSize: 13, color: T.ink500 }}>Aucune vitesse de turbine réglée (Tests › Checklists › Vitesses et vibrations)</span>}
  </section>;
}

// v362 : fréquences par vitesse de turbine — lignes = turbines, colonnes = vitesses ; case verte « ✓ » dans la plage, rouge « hors plage » sinon
export const FREQ_LOOK = () => ({ in: { bg: T.emerald100, ink: T.emerald600, txt: "✓ dans la plage" }, out: { bg: T.red100, ink: T.red600, txt: "hors plage" }, norange: { bg: "transparent", ink: T.ink500, txt: "sans plage" }, empty: { bg: "transparent", ink: T.ink500, txt: "" } });

// ── checklist de tests au format de la checklist de debug (+ D12 demandes du client)
export function TestsChecklistStep({ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, pr, extra, autoOpen }) {
  const [open, setOpen] = useState(!!autoOpen), [focusNok, setFocusNok] = useState(false); // v741 : ouverte d'office après la signature de la checklist de debug
  const groups = testRows(plan, catalog, act), label = k => (SECTIONS.find(x => x[0] === k) || [])[1], tres = plan.tres || {};
  const noks = groups.flatMap(g => [...g.rows, ...g.asks].filter(x => statusOf(plan, g.k, x.id) === "ko").map(x => ({ label: x.label, pb: ((tres[g.k] || {})[x.id] || {}).pb })));
  const nAsk = plan.asks.length, askDone = groups.flatMap(g => g.asks.map(x => statusOf(plan, g.k, x.id))).filter(v => v === "ok" || v === "ko").length;
  // v801 (demandé : « A, mais garder à côté du livret ou porte-bloc la liste des tests et son avancement par famille et au global ») :
  // même forme que la checklist de debug — porte-bloc, avancement global, une ligne par famille (cliquable), signature, « Reprendre »
  const [start, setStart] = useState(null), isDone = v => v === "ok" || v === "ko";
  const fams = groups.flatMap(g => { const L = g.rows.map(x => statusOf(plan, g.k, x.id)), A = g.asks.map(x => statusOf(plan, g.k, x.id));
    return [{ id: g.k, title: label(g.k), d: L.filter(isDone).length, t: L.length, bad: L.filter(v => v === "ko").length },
      ...(g.asks.length ? [{ id: g.k + "-asks", title: label(g.k) + " · demandes du client", d: A.filter(isDone).length, t: A.length, bad: A.filter(v => v === "ko").length }] : [])]; });
  const dn = fams.reduce((m, x) => m + x.d, 0), tot = fams.reduce((m, x) => m + x.t, 0), bad = fams.reduce((m, x) => m + x.bad, 0), left = tot - dn, next = fams.find(x => x.d < x.t);
  const flat = groups.flatMap(g => [...g.rows, ...g.asks].map(x => ({ id: g.k + ":" + x.id, label: x.label, st: statusOf(plan, g.k, x.id) === "ok" ? "ok" : statusOf(plan, g.k, x.id) === "ko" ? "nok" : "" })));
  const f0 = Math.max(0, flat.findIndex(x => !x.st) - 2), clipRows = flat.slice(f0, f0 + 7);
  const assigned = (plan.assign || []).map(x => (testers || []).find(t => t.id === x.tid)).filter(Boolean), signsDone = assigned.filter(t => (plan.signs || {})["t:" + t.id]).length;
  const openAt = id => { setFocusNok(false); setStart(id || null); setOpen(true); };
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(160px,200px) minmax(0,1fr)", gap: 24, alignItems: "start" }} className="enogia-book-cover">
      <ClipCover r={r} onClick={() => openAt(next && next.id)} label={"Ouvrir la checklist de tests de " + r.pj} top={"FAT" + (r.gamme ? " · " + r.gamme : "")} title="Checklist de tests" rows={clipRows.length ? clipRows : [{ id: "none", label: "Aucun test retenu", st: "" }]} foot={assigned.length && signsDone === assigned.length ? "Signée" : "À signer"} footR={dn + " / " + tot} />
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZ.sm }}><b style={{ color: T.ink900 }}>{dn} / {tot} tests faits</b><span style={{ color: bad ? T.red600 : T.ink500, fontWeight: 600 }}>{bad} NOK</span><span style={{ color: T.ink500 }}>{left} à faire</span></div>
          <div role="progressbar" aria-label="Tests faits" aria-valuenow={tot ? Math.round(dn / tot * 100) : 0} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", marginTop: 6 }}><i style={{ display: "block", height: "100%", width: (tot ? dn / tot * 100 : 0) + "%", background: bad ? T.red600 : T.emerald600 }} /></div>
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid " + T.line }}>
          {fams.map((x, i) => <li key={x.id}><button type="button" onClick={() => openAt(x.id)} style={{ width: "100%", display: "flex", gap: 12, padding: "9px 2px", minHeight: 40, border: "none", borderBottom: "1px solid " + T.line, background: "transparent", fontSize: FZ.sm, color: T.ink900, cursor: "pointer", textAlign: "left", fontFamily: T.font, alignItems: "baseline" }} className="e-hov">
            <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, color: T.ink500, minWidth: 18 }}>{i + 1}</span><span style={{ flex: 1, minWidth: 0 }}>{x.title}</span>
            <em style={{ fontStyle: "normal", color: x.bad ? T.red600 : x.t && x.d === x.t ? T.emerald600 : T.ink500, fontWeight: x.bad ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{x.bad ? x.bad + " NOK · " : ""}{x.t && x.d === x.t ? "✓ " : ""}{x.d} / {x.t}</em></button></li>)}
          {!fams.length && <li style={{ padding: "9px 2px", fontSize: FZ.sm, color: T.ink500, borderBottom: "1px solid " + T.line }}>Aucun test retenu pour cette machine</li>}
        </ol>
        <div style={{ borderTop: "2px solid " + (assigned.length && signsDone === assigned.length ? T.emerald600 : T.ink900), paddingTop: 10, display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: T.ink500, minWidth: 70 }}>Signature</span>
          {assigned.length && signsDone === assigned.length ? <span style={{ fontSize: FZ.sm, color: T.emerald600, fontWeight: 600 }}>✓ Signée par {assigned.length > 1 ? "les " + assigned.length + " testeurs" : assigned[0].name}</span>
            : <span style={{ fontSize: FZ.sm, color: T.ink900 }}><b style={{ fontWeight: 600 }}>Obligatoire</b><span style={{ color: T.ink500 }}> · {left ? "encore " + left + " test" + (left > 1 ? "s" : "") + " à faire, puis " : "tout est fait : "}{assigned.length ? signsDone + " / " + assigned.length + " testeur" + (assigned.length > 1 ? "s" : "") + " à l'étape Signature" : "testeur à affecter"}</span></span>}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" onClick={() => openAt(next && next.id)} style={B("sec", "md")}>{canMark ? (dn ? (next ? "Reprendre la checklist · " + next.title : "Relire la checklist") : "Remplir la checklist de tests") : canAsk ? "Ouvrir · demandes du client" : "Voir la checklist"}</button>
          {noks.length > 0 && <button type="button" onClick={() => { setFocusNok(true); setStart(null); setOpen(true); }} style={{ ...linkBtn(), fontSize: 13, color: T.red600 }}>Voir les NOK ({noks.length})</button>}
          {nAsk > 0 && <span style={{ fontSize: 13, color: T.ink500 }}>{askDone} / {nAsk} demande{nAsk > 1 ? "s" : ""} du client</span>}
        </div>
      </div>
    </div>
    {extra}
    {open && <TestsChecklistDialog {...{ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, focusNok, start }} onClose={() => setOpen(false)} />}
  </>;
}
function TestsChecklistDialog({ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, focusNok, start, onClose }) {
  const [ask, setAsk] = useState(null), groups = testRows(plan, catalog, act);
  const tres = plan.tres || {}, label = k => (SECTIONS.find(x => x[0] === k) || [])[1];
  const all = groups.flatMap(g => [...g.rows, ...g.asks].map(x => ({ ...x, k: g.k }))), done = all.filter(x => ["ok", "ko"].includes(statusOf(plan, x.k, x.id))).length, ko = all.filter(x => statusOf(plan, x.k, x.id) === "ko").length;
  const st = (k, id) => { const v = statusOf(plan, k, id); return v === "ok" ? "ok" : v === "ko" ? "nok" : ""; };
  const item = (k, x) => ({ id: k + ":" + x.id, k, tid: x.id, label: x.label, hint: x.hint, okField: okFieldOf(x.label) || undefined, st: st(k, x.id), det: (tres[k] || {})[x.id] || {},
    sub: !x.ask && peopleOfTest(x, testers).text ? <span style={{ display: "block", fontSize: 12, color: T.ink500, marginTop: 2 }}>{peopleOfTest(x, testers).text}</span> : x.ask ? <span style={{ display: "block", fontSize: 12, color: T.info600, marginTop: 2 }}>{x.fiche ? "fiche projet" : "demande du client"}{x.by ? " · " + x.by : ""}{x.at ? " · " + fdt(x.at) : ""}
      {canAsk && !x.fiche && <button type="button" onClick={async () => { if (await askConfirm({ title: "Retirer la demande « " + x.label + " » ?", message: "Elle disparaît de la checklist de tests de " + r.pj + ".", confirmLabel: "Retirer la demande", danger: true })) saveTests(delAsk(plan, x.id)); }} style={{ ...linkBtn(), color: T.red600, marginLeft: 10, fontSize: 12 }}>Retirer</button>}</span> : null });
  const keep = L => L.filter(x => !focusNok || x.st === "nok");
  const sections = groups.flatMap(g => [{ id: g.k, title: label(g.k), items: keep(g.rows.map(x => item(g.k, x))), empty: "Aucun test retenu" },
    ...(g.k === "interne" ? [{ id: g.k + "-asks", title: label(g.k) + " · demandes du client", items: keep(g.asks.map(x => item(g.k, x))), empty: "Aucune demande du client" + (canAsk ? " : le chef de projet les ajoute ici" : ""),
      right: canAsk && !focusNok ? <button type="button" onClick={() => setAsk({ label: "", hint: "" })} style={{ ...linkBtn(), fontWeight: 500 }}>Ajouter une demande</button> : null,
      before: ask ? <div style={{ display: "grid", gridTemplateColumns: "minmax(200px,1fr) minmax(240px,2fr) auto auto", gap: 8, alignItems: "center", padding: "8px 0", borderBottom: "1px solid " + T.line }}>
        <input autoFocus={AF} value={ask.label} onChange={e => setAsk(a => ({ ...a, label: e.target.value }))} placeholder="Test demandé par le client" aria-label="Test demandé par le client" style={{ ...field(), fontSize: FZ.sm }} />
        <input value={ask.hint} onChange={e => setAsk(a => ({ ...a, hint: e.target.value }))} placeholder="Objectif ou précision (facultatif)" aria-label="Objectif de la demande" style={{ ...field(), fontSize: FZ.sm }} />
        <button type="button" disabled={!ask.label.trim()} onClick={async () => { if ((await saveTests(addAsk(plan, ask.label, ask.hint, who))) !== false) setAsk(null); }} style={B("pri", "sm")}>Ajouter</button>
        <button type="button" onClick={() => setAsk(null)} style={B("ghost", "sm")}>Annuler</button></div> : null }] : [])]).filter(s => !focusNok || s.items.length);
  // v729 (maquette V730, point 1A) : même fenêtre que la checklist de debug (CheckDialog)
  return <CheckDialog start={start} title={focusNok ? "Checklist de tests · NOK" : "Checklist de tests"} pj={r.pj} holdEsc={!!ask} canMark={canMark} done={done} total={all.length} nok={ko} onClose={onClose} flow={{ at: 2, done: [!!(plan.book && plan.book.signed), !!(plan.debug && plan.debug.signed), !!all.length && done === all.length] }}
    lead="Enregistré à chaque saisie" sections={sections}
    onMark={(it, v) => saveTests(setTestMark(plan, it.k, it.tid, v, who))} onDetail={(it, f, v) => saveTests(setTestDetail(plan, it.k, it.tid, { [f]: v }))}
    foot={<span style={{ fontSize: 12, color: T.ink500 }}>La liste des tests se règle dans Tests › Catalogue ; « Choisir les tests » dans l'étape pour cette machine</span>} />;
}

// ── signature au doigt ou à la souris (PNG réduit à 360 × 120, comme l'image déposée)
export function SignPad({ onChange }) {
  const cv = useRef(null), on = useRef(false), [empty, setEmpty] = useState(true);
  useEffect(() => { const c = cv.current; if (!c) return; const r = c.getBoundingClientRect(); c.width = Math.round(r.width * 2); c.height = Math.round(r.height * 2);
    const g = c.getContext("2d"); g.scale(2, 2); g.lineWidth = 2.2; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#101828"; }, []);
  const pt = e => { const r = cv.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const out = () => { const c = cv.current, o = document.createElement("canvas"), k = Math.min(1, 360 / c.width, 120 / c.height); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext("2d").drawImage(c, 0, 0, o.width, o.height); onChange(o.toDataURL("image/png")); };
  const clear = () => { const c = cv.current; c.getContext("2d").clearRect(0, 0, c.width, c.height); setEmpty(true); onChange(null); };
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ position: "relative", height: 130, borderRadius: 8, border: "1.5px dashed " + T.line, background: "#FFFFFF", touchAction: "none" }}>
      <canvas ref={cv} aria-label="Zone de signature : signez au doigt ou à la souris" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "crosshair" }}
        onPointerDown={e => { on.current = true; e.currentTarget.setPointerCapture(e.pointerId); const g = cv.current.getContext("2d"); g.beginPath(); g.moveTo(...pt(e)); setEmpty(false); }}
        onPointerMove={e => { if (!on.current) return; const g = cv.current.getContext("2d"); g.lineTo(...pt(e)); g.stroke(); }}
        onPointerUp={() => { if (on.current) { on.current = false; out(); } }} onPointerCancel={() => { on.current = false; }} />
      <span aria-hidden="true" style={{ position: "absolute", left: 14, right: 14, bottom: 28, borderBottom: "1px solid #98A2B3", pointerEvents: "none" }} />
      {empty && <span aria-hidden="true" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 12, color: "#667085", pointerEvents: "none" }}>Signez ici</span>}
    </div>
    <div><button type="button" onClick={clear} disabled={empty} style={B("ghost", "sm")}>Effacer</button></div>
  </div>;
}
