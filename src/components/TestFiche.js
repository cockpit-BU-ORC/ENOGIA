// v337 (maquette maquettes-design/v336-fiche-tests.html validée : « Go, code-la » ; évolutions D12, D13, D14) — briques de la fiche de tests :
// fil des 6 étapes, livret de configuration en double page (D13), fréquences turbines et vibrations (D14), checklist de tests au format de la
// checklist de debug avec les demandes spécifiques du client (D12), signature au doigt ou à la souris.
import React, { Suspense, useEffect, useRef, useState } from "react";
import { T, FZF as FZ, btn as themeBtn, inkOn } from "../theme";
import { lazyPage } from "../chunkReload";
import { tableTh, linkBtn, NavIcon, IconBtn, Segmented, PjPlate } from "./SharedUI";
import { SECTIONS, statusOf, peopleOfTest } from "../testPlan";
import { BOOK_DOC, vibOver, vibProgress, vibSpeeds, speedRange, freqStatus, speedProgress, testRows, setTestMark, setTestDetail, addAsk, delAsk } from "../testFiche";
import { bookStepsOf, manualProgress, filterSteps, setStep, stepStatus, STEP_STATUS, exportCsv, exportJson, parseExport, printHtml } from "../manualImport";
import { askConfirm } from "../confirm";
import { useFxOnChange, fxPlay, checkOn, validated } from "../validateFx"; // v653 ; v739 : checkOn, validated
import { AF } from "../autoFocusOk";
import { CheckDialog, CheckRecap } from "./CheckList";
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
  const els = useRef({}), prev = useRef(null);
  useEffect(() => { const P = prev.current; prev.current = Object.fromEntries(steps.map(s => [s.id, s.st])); if (!P) return;
    steps.forEach(s => { if (s.st === "done" && P[s.id] !== "done") fxPlay(els.current[s.id], "e-fx-glowcard"); }); });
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
function useBookIo({ r, plan, book, saveTests, who, meta }) {
  const rows = (plan.book && plan.book.rows) || {}, info = { title: book.title || BOOK_DOC.title, ref: book.ref || "", pj: r.pj, nom: meta && meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "", at: new Date().toISOString() };
  const base = (book.ref ? book.ref + " - " : "") + "Livret " + r.pj;
  const save = nr => saveTests({ ...plan, book: { ...(plan.book || {}), rows: nr, at: new Date().toISOString() } });
  return {
    rows, info, save,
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
export function BookStep({ r, plan, book, bookApi, canMark, saveTests, who, canAdmin, meta }) {
  const [open, setOpen] = useState(false), [focus, setFocus] = useState(null), [edit, setEdit] = useState(null);
  const steps = bookStepsOf(book);
  const io = useBookIo({ r, plan, book: book || {}, saveTests, who, meta }), pr = manualProgress(book, io.rows);
  if (!steps.length) return <div style={{ border: "1px dashed " + T.line, borderRadius: 12, padding: 16, color: T.ink700, fontSize: FZ.sm }}>Le livret de configuration n'est pas encore chargé.{canAdmin ? " Importez le manuel Word dans Tests › Checklists › Livret de configuration : il est découpé en chapitres et en étapes." : " Un administrateur l'importe dans Tests › Checklists."}</div>;
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(160px,200px) minmax(0,1fr)", gap: 24, alignItems: "start" }} className="enogia-book-cover">
      <button type="button" onClick={() => { setFocus(null); setOpen(true); }} aria-label={"Ouvrir le livret de configuration de " + r.pj}
        style={{ position: "relative", aspectRatio: "210 / 297", borderRadius: "4px 12px 12px 4px", background: T.navy700 || T.teal500, color: T.onFill, padding: "20px 14px 14px 22px", boxShadow: T.shadowLg, border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font }}>
        <span aria-hidden="true" style={{ position: "absolute", left: 9, top: 0, bottom: 0, width: 2, background: "color-mix(in srgb, " + T.card + " 22%, transparent)" }} />
        <span aria-hidden="true" style={{ position: "absolute", right: 14, top: -4, width: 16, height: 40, background: T.amber500, clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />
        <span style={{ display: "block", fontSize: 12, opacity: 0.8 }}>{book.ref || "ENOGIA"}</span>
        <span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, lineHeight: 1.12, margin: "10px 0 6px" }}>{book.title || BOOK_DOC.title}</span>
        <span style={{ display: "block", fontSize: 12, opacity: 0.85 }}>{r.pj}{r.gamme ? " · " + r.gamme : ""}</span>
        <span style={{ position: "absolute", left: 22, right: 14, bottom: 12, fontSize: 12, opacity: 0.85, display: "flex", justifyContent: "space-between" }}><span>{book.chapters.length} chapitres</span><span>{pr.valid} / {pr.total}</span></span>
      </button>
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZ.sm }}><b style={{ color: T.ink900 }}>{pr.valid} / {pr.total} étapes validées</b><span style={{ color: T.emerald600, fontWeight: 600 }}>{pr.ok} OK</span><span style={{ color: pr.pb ? T.red600 : T.ink500, fontWeight: 600 }}>{pr.pb} problème{pr.pb > 1 ? "s" : ""}</span><span style={{ color: T.ink500 }}>{pr.todo} à faire</span></div>
          <div role="progressbar" aria-label="Étapes validées" aria-valuenow={pr.total ? Math.round(pr.valid / pr.total * 100) : 0} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", marginTop: 6 }}><i style={{ display: "block", height: "100%", width: (pr.total ? pr.valid / pr.total * 100 : 0) + "%", background: T.emerald500 }} /></div>
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid " + T.line }}>
          {pr.byChap.map((c, i) => <li key={c.id}><button type="button" onClick={() => { setFocus({ chap: c.id }); setOpen(true); }} style={{ width: "100%", display: "flex", gap: 12, padding: "9px 2px", minHeight: 40, border: "none", borderBottom: "1px solid " + T.line, background: "transparent", fontSize: FZ.sm, color: T.ink900, cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
            <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, color: T.ink500, minWidth: 18 }}>{i + 1}</span><span style={{ flex: 1, minWidth: 0 }}>{c.title}</span>
            <em style={{ fontStyle: "normal", color: c.pb ? T.red600 : T.ink500, fontWeight: c.pb ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{c.pb ? c.pb + " problème" + (c.pb > 1 ? "s" : "") + " · " : ""}{c.valid} / {c.total}</em></button></li>)}
        </ol>
        {pr.problems.length > 0 && <div style={{ fontSize: 13 }}><b style={{ color: T.red600, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}><i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 1, transform: "rotate(45deg)", background: T.red600 }} />{pr.problems.length} problème{pr.problems.length > 1 ? "s" : ""} signalé{pr.problems.length > 1 ? "s" : ""}</b>{/* v727 : plus d'encadré rose */}
          {pr.problems.slice(0, 4).map(p => <div key={p.id} style={{ marginTop: 4, color: T.ink900 }}><button type="button" onClick={() => { setFocus({ id: p.id }); setOpen(true); }} style={{ border: "none", background: "transparent", padding: 0, color: T.ink900, fontWeight: 500, cursor: "pointer", textDecoration: "underline", fontFamily: T.font, fontSize: 13 }}>{p.title}</button>{p.c ? " : " + p.c : ""}</div>)}
          {pr.problems.length > 4 && <div style={{ color: T.ink700, marginTop: 4 }}>+ {pr.problems.length - 4} autre{pr.problems.length - 4 > 1 ? "s" : ""} dans le livret</div>}</div>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" onClick={() => { setFocus(null); setOpen(true); }} style={B("ghost", "md")}>{canMark ? (pr.valid || pr.ok || pr.pb ? "Reprendre le livret" : "Ouvrir le livret") : "Consulter le livret"}</button>
          <IoButtons io={io} canMark={canMark} />
        </div>
      </div>
    </div>
    {open && <BookReader {...{ r, book, bookApi, canMark, io, focus }} onEdit={canAdmin && bookApi ? id => { setOpen(false); setEdit({ id }); } : null} onClose={() => setOpen(false)} />}
    {edit && <Suspense fallback={null}><BookEditor book={book} bookApi={bookApi} startId={edit.id} onRead={id => { setEdit(null); setFocus({ id }); setOpen(true); }} onClose={() => setEdit(null)} /></Suspense>}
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
function Blocks({ blocks, book, bookApi }) {
  const out = []; let list = null;
  const flush = () => { if (list) { out.push(<ol key={"l" + out.length} style={{ listStyle: "none", margin: "0 0 14px", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>{list.map((t, j) => <li key={j} style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10, fontSize: 15, lineHeight: 1.55, color: T.ink700 }}>
    <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px " + T.ink900, color: T.ink900, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontSize: 13, fontWeight: 500 }}>{j + 1}</span><span style={{ whiteSpace: "pre-line" }}>{t}</span></li>)}</ol>); list = null; } };
  blocks.forEach((b, i) => {
    if (b.t === "p" && b.list) { (list = list || []).push(b.text); return; }
    flush();
    if (b.t === "img") out.push(<figure key={i} style={{ margin: "16px 0 6px", borderRadius: 12, border: "1px solid " + T.line, background: T.surface, padding: 14, display: "grid", placeItems: "center" }}><BookImg src={b.src} k={(book.images || {})[b.src]} bookApi={bookApi} /></figure>);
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
const dotOf = st => st === "ok" ? { background: T.ink900, borderRadius: "50%" } : st === "pb" ? { background: T.red600, transform: "rotate(45deg)", borderRadius: 1 } : { boxShadow: "inset 0 0 0 1.5px " + T.ink300, borderRadius: "50%" };
export function BookReader({ r, book, bookApi, canMark, io, focus, onClose, onEdit }) { // v731 : onEdit(id) = passer en « Modifier » (admins des tests)
  const all = bookStepsOf(book), rows = (io && io.rows) || {}, pr = manualProgress(book, rows);
  const num = {}; book.chapters.forEach((c, i) => c.steps.forEach((x, j) => { num[x.id] = (i + 1) + "." + (j + 1); }));
  const [mode, setMode] = useState(io ? "check" : "read"), check = mode === "check" && !!io;
  const [q, setQ] = useState(""), [msg, setMsg] = useState("");
  const [curId, setCurId] = useState(() => { if (focus && focus.id) return focus.id; if (focus && focus.chap) { const x = all.find(y => y.chap === focus.chap); if (x) return x.id; } const t = io && all.find(x => stepStatus(rows[x.id]) === "todo"); return (t || all[0] || {}).id; });
  const list = filterSteps(book, rows, { q }), at = Math.max(0, all.findIndex(x => x.id === curId)), s = all[at], row = (s && rows[s.id]) || {}, st = stepStatus(row);
  const cmtRef = useRef(null), artRef = useRef(null);
  const go = id => { setMsg(""); setCurId(id); if (artRef.current) artRef.current.scrollTop = 0; };
  const prev = all[at - 1], nxt = all[at + 1];
  const saveNote = () => { const t = cmtRef.current ? cmtRef.current.value.trim() : ""; if (s && io && t !== (row.c || "")) io.setRow(s.id, { c: t }); };
  const okRef = useRef(null);
  const mark = v => { if (!s || !canMark || !check) return; saveNote(); const was = pr.valid; io.setRow(s.id, { s: v, v: true }); setMsg("");
    if (v === "ok" && st !== "ok") { checkOn(okRef.current); if (pr.total && was + (row.v ? 0 : 1) >= pr.total && pr.pb - (st === "pb" ? 1 : 0) === 0) validated({ el: okRef.current, big: true, text: "Livret contrôlé : toutes les étapes sont validées" }); } // v739
    if (v === "ok") { if (nxt) go(nxt.id); else setMsg("Dernière étape du livret"); } else if (cmtRef.current) cmtRef.current.focus(); };
  const next = () => { if (check && st === "pb" && !((cmtRef.current && cmtRef.current.value.trim()) || row.c)) { setMsg("Décrivez le problème avant de passer à la suivante"); if (cmtRef.current) cmtRef.current.focus(); return; } if (nxt) go(nxt.id); };
  const live = useRef({}); live.current = { mark, next, prev, go };
  useEffect(() => { const k = e => { const tag = e.target && e.target.tagName, L = live.current;
      if (e.key === "Escape") { onClose(); return; }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); L.next(); } else if (e.key === "ArrowLeft") { e.preventDefault(); if (L.prev) L.go(L.prev.id); }
      else if (e.key === "o" || e.key === "O") { e.preventDefault(); L.mark("ok"); } else if (e.key === "p" || e.key === "P") { e.preventDefault(); L.mark("pb"); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const seg = (on, bad) => ({ flex: 1, minHeight: 40, borderRadius: 8, border: "none", fontFamily: T.font, fontSize: 14, fontWeight: 600, cursor: canMark ? "pointer" : "default", background: on ? (bad ? T.red600 : T.ink900) : "transparent", color: on ? inkOn(bad ? T.red600 : T.ink900) : T.ink700, // v739 : OK lisible en sombre
    boxShadow: on ? "none" : "inset 0 0 0 1px " + T.line });
  const pager = (x, right) => x ? <button type="button" onClick={() => (right ? next() : go(x.id))} className="e-hov" style={{ display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start", gap: 2, padding: "8px 10px", borderRadius: 8, border: "none", background: "transparent", "--e-hov-bg": T.surface, cursor: "pointer", fontFamily: T.font, color: T.ink900, fontSize: 14, fontWeight: 600, textAlign: right ? "right" : "left", minWidth: 0 }}>
    <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500 }}>{right ? "Suivante →" : "← Précédente"}</span>{num[x.id]} {x.title}</button> : <span />;
  const ids = new Set(list.map(x => x.id));
  return <div role="dialog" aria-modal="true" aria-label={"Livret de configuration" + (r ? " " + r.pj : "")} className="enogia-book-reader" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    style={{ position: "fixed", inset: 0, zIndex: 10020, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, fontFamily: T.font }}>
    <div style={{ width: "min(1600px,100%)", height: "96dvh", display: "flex", flexDirection: "column", background: T.card, borderRadius: 20, boxShadow: T.shadowLg, overflow: "hidden", color: T.ink900 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>{book.title || BOOK_DOC.title}</span>
        {book.ref && <span style={{ fontSize: 13, color: T.ink500, fontFamily: T.fontMono }}>{book.ref}</span>}
        <span style={{ flex: 1 }} />
        {io && <Segmented label="Mode du livret" size="md" value={mode} onChange={v => (v === "edit" ? onEdit(s && s.id) : setMode(v))} options={[["read", "Lire"], ["check", "Contrôler " + r.pj], ...(onEdit ? [["edit", "Modifier"]] : [])]} />}
        {!io && onEdit && <Segmented label="Mode du livret" size="md" value="read" onChange={v => v === "edit" && onEdit(s && s.id)} options={[["read", "Lire"], ["edit", "Modifier"]]} />}
        <IconBtn icon="close" label="Fermer le livret" onClick={onClose} />
      </header>
      <div className="enogia-book-cols" style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: check ? "280px minmax(0,1fr) 300px" : "280px minmax(0,1fr)" }}>
        <nav aria-label="Sommaire du livret" style={{ borderRight: "1px solid " + T.line, background: T.surface, padding: "14px 12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher un paramètre, un repère…" aria-label="Chercher dans le livret" style={{ ...field(), fontSize: 13, minHeight: 34, marginBottom: 8 }} />
          {book.chapters.map((c, i) => { const vis = c.steps.filter(x => ids.has(x.id)); if (!vis.length) return null; const cp = pr.byChap[i] || {};
            return <div key={c.id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "12px 8px 4px" }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{i + 1} · {c.title}</span>
                {check && <span style={{ whiteSpace: "nowrap", color: cp.pb ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{cp.pb ? cp.pb + " problème" + (cp.pb > 1 ? "s" : "") : cp.valid + " / " + cp.total}</span>}</div>
              {vis.map(x => { const on = s && x.id === s.id; return <button key={x.id} type="button" onClick={() => go(x.id)} aria-current={on ? "page" : undefined} className="e-hov"
                style={{ width: "100%", display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", minHeight: 32, border: "none", borderRadius: 6, background: on ? T.card : "transparent", "--e-hov-bg": T.card, boxShadow: on ? "0 0 0 1px " + T.line : "none", cursor: "pointer", textAlign: "left", fontFamily: T.font, fontSize: 13, fontWeight: on ? 600 : 500, color: on ? T.ink900 : T.ink700 }}>
                <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink500, width: 30, flex: "none" }}>{num[x.id]}</span><span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{x.title}</span>
                {check && <i aria-label={Object.fromEntries(STEP_STATUS)[stepStatus(rows[x.id])]} style={{ width: 8, height: 8, flex: "none", ...dotOf(stepStatus(rows[x.id])) }} />}</button>; })}
            </div>; })}
          {!list.length && <div style={{ fontSize: 13, color: T.ink500, padding: 8 }}>Rien ne correspond à « {q} »</div>}
        </nav>
        <article ref={artRef} aria-label={s ? s.title : "Livret"} style={{ overflowY: "auto", padding: "26px 40px 32px", minWidth: 0 }}>
          {s ? <div key={s.id} className="enogia-cl-in" style={{ maxWidth: 820 }}>
            <div style={{ fontSize: 12, color: T.ink500, marginBottom: 8 }}>{[s.chapTitle, ...s.path.slice(1)].filter((x, i, a) => x && a.indexOf(x) === i).join(" › ")}</div>
            <h2 style={{ margin: "0 0 18px", fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, letterSpacing: "-.01em", lineHeight: 1.2, color: T.ink900 }}><span style={{ color: T.ink300, fontWeight: 400, marginRight: 10 }}>{num[s.id]}</span>{s.title}</h2>
            <Blocks blocks={s.blocks} book={book} bookApi={bookApi} />
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 28, paddingTop: 14, borderTop: "1px solid " + T.line }}>{pager(prev)}{pager(nxt, true)}</div>
          </div> : <div style={{ color: T.ink500, fontSize: FZ.sm }}>Le livret est vide</div>}
        </article>
        {check && s && <aside aria-label="Contrôle pour cette machine" style={{ borderLeft: "1px solid " + T.line, padding: "20px 18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <span style={{ fontSize: 12, color: T.ink500 }}>Pour cette machine</span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={r.pj} />{r.gamme && <span style={{ fontSize: 13, color: T.ink500 }}>{r.gamme}</span>}</div>
          {canMark ? <div role="group" aria-label={"Résultat de l'étape " + num[s.id]} style={{ display: "flex", gap: 6 }}>
            <button type="button" aria-pressed={st === "pb"} onClick={() => mark("pb")} style={seg(st === "pb", true)}>Problème</button>
            <button type="button" ref={okRef} aria-pressed={st === "ok"} onClick={() => mark("ok")} style={seg(st === "ok")}>OK</button></div>
            : <span style={{ fontSize: 14, fontWeight: 600, color: st === "pb" ? T.red600 : T.ink900 }}>{Object.fromEntries(STEP_STATUS)[st]}</span>}
          <textarea ref={cmtRef} key={s.id + "|" + (row.c || "")} defaultValue={row.c || ""} disabled={!canMark} onBlur={saveNote} rows={3}
            placeholder={st === "pb" ? "Décrivez le problème (obligatoire)" : "Commentaire (valeur lue, écart…)"} aria-label={"Commentaire : " + s.title}
            style={{ ...field(), fontSize: 13, minHeight: 72, resize: "vertical", borderColor: st === "pb" && !row.c ? T.red600 : undefined }} />
          {msg && <span role="status" style={{ fontSize: 13, fontWeight: 500, color: /avant/.test(msg) ? T.red600 : T.ink700 }}>{msg}</span>}
          {row.by && <span style={{ fontSize: 12, color: T.ink500 }}>{Object.fromEntries(STEP_STATUS)[st]} · {row.by}{row.at ? " · " + fdt(row.at) : ""}</span>}
          {canMark && <span style={{ fontSize: 12, color: T.ink500 }}>Raccourcis : O = OK, P = problème, ← → = étape précédente / suivante</span>}
          <div style={{ borderTop: "1px solid " + T.line, paddingTop: 10, fontSize: 13, color: T.ink700, lineHeight: 1.6 }}>
            <b style={{ fontWeight: 600, color: T.ink900 }}>Ce PJ</b><br />{pr.ok} OK · <span style={{ color: pr.pb ? T.red600 : T.ink700, fontWeight: pr.pb ? 600 : 500 }}>{pr.pb} problème{pr.pb > 1 ? "s" : ""}</span> · {pr.todo} à faire
            {pr.problems.slice(0, 3).map(p => <button key={p.id} type="button" onClick={() => go(p.id)} style={{ ...linkBtn(), display: "block", textAlign: "left", color: T.red600, fontSize: 12, marginTop: 4 }}>{num[p.id]} {p.title}{p.c ? " : " + p.c : ""}</button>)}
          </div>
          <div style={{ marginTop: "auto", borderTop: "1px solid " + T.line, paddingTop: 10 }}><IoButtons io={io} canMark={canMark} compact /></div>
        </aside>}
      </div>
    </div>
  </div>;
}

// ── D14 : fréquences turbines figées et vibrations (dans l'étape « Checklist de debug »)
export function VibBlock({ plan, rows, canMark, saveTests, who, canAdmin, model }) {
  const debug = plan.debug || {}, v = debug.vib || {}, pr = vibProgress(debug, rows);
  const save = (id, val) => saveTests({ ...plan, debug: { ...debug, name: debug.name || who, vib: { ...v, [id]: val }, at: new Date().toISOString() } });
  const th = { ...tableTh(), padding: "8px 12px" }; // v457 : en-tête commun
  const td = { padding: "6px 12px", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", color: T.ink900 };
  return <section aria-label="Fréquences turbines et vibrations" style={{ marginTop: 16, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
    <header style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "10px 14px", background: T.surface, borderBottom: "1px solid " + T.line }}>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600 }}>Fréquences turbines et vibrations</b>
      <span style={{ fontSize: 12, color: pr.over ? T.red600 : T.ink500, fontWeight: pr.over ? 500 : 500 }}>{pr.done} / {pr.total} relevé{pr.total > 1 ? "s" : ""}{pr.over ? " · " + pr.over + " au-dessus de la limite" : ""}</span>
      <span style={{ flex: 1 }} /><span style={{ fontSize: 12, color: T.ink500 }}>Fréquences figées{canAdmin ? " (réglage : Tests › Checklists)" : ""}</span></header>
    <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
      <thead><tr><th style={th}>Point de mesure</th><th style={th}>Fréquence turbine (figée)</th><th style={th}>Vibrations relevées</th><th style={th}>Limite</th><th style={th}>Résultat</th></tr></thead>
      <tbody>{rows.map(rw => { const over = vibOver(v[rw.id], rw.limit);
        return <tr key={rw.id}><td style={td}>{rw.label}</td><td style={{ ...td, fontWeight: 600 }}>{rw.freq || <span style={{ color: T.ink500, fontWeight: 500 }}>à régler</span>}</td>
          <td style={td}><input disabled={!canMark} key={rw.id + (v[rw.id] || "")} defaultValue={v[rw.id] || ""} inputMode="decimal" placeholder="—" aria-label={"Vibrations relevées : " + rw.label}
            onBlur={e => { const t = e.target.value.trim(); if (t !== (v[rw.id] || "")) save(rw.id, t); }} style={{ ...field(), width: 110, textAlign: "right", fontSize: FZ.sm }} /></td>
          <td style={{ ...td, color: T.ink500 }}>{rw.limit || "—"}</td>
          <td style={{ ...td, fontWeight: 600, color: over == null ? T.ink500 : over ? T.red600 : T.emerald600 }}>{over == null ? (String(v[rw.id] || "").trim() ? "relevé" : "à saisir") : over ? "Au-dessus" : "OK"}</td></tr>; })}</tbody>
    </table></div>
    <SpeedTable plan={plan} rows={rows} model={model} canMark={canMark} saveTests={saveTests} who={who} canAdmin={canAdmin} />
  </section>;
}

// v362 : fréquences par vitesse de turbine — lignes = turbines, colonnes = vitesses ; case verte « ✓ » dans la plage, rouge « hors plage » sinon
export const FREQ_LOOK = () => ({ in: { bg: T.emerald100, ink: T.emerald600, txt: "✓ dans la plage" }, out: { bg: T.red100, ink: T.red600, txt: "hors plage" }, norange: { bg: "transparent", ink: T.ink500, txt: "sans plage" }, empty: { bg: "transparent", ink: T.ink500, txt: "" } });
function SpeedTable({ plan, rows, model, canMark, saveTests, who, canAdmin }) {
  const sps = vibSpeeds(model);
  if (!sps.length) return canAdmin ? <div style={{ padding: "10px 14px", fontSize: 13, color: T.ink500, borderTop: "1px solid " + T.line }}>Aucune vitesse de turbine réglée (Tests › Checklists › Fréquences et vibrations).</div> : null;
  const debug = plan.debug || {}, spd = debug.spd || {}, pr = speedProgress(debug, model), L = FREQ_LOOK();
  const save = (tid, sid, val) => saveTests({ ...plan, debug: { ...debug, name: debug.name || who, spd: { ...spd, [tid]: { ...(spd[tid] || {}), [sid]: val } }, at: new Date().toISOString() } });
  const th = { ...tableTh(), padding: "8px 12px", whiteSpace: "nowrap" }; // v457 : en-tête commun
  return <div style={{ borderTop: "1px solid " + T.line }}>
    <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", padding: "10px 14px 4px" }}>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 14, fontWeight: 600 }}>Fréquences par vitesse (Hz)</b>
      <span style={{ fontSize: 12, color: pr.out ? T.red600 : T.ink500, fontWeight: 500 }}>{pr.done} / {pr.total} relevée{pr.total > 1 ? "s" : ""}{pr.out ? " · " + pr.out + " hors plage" : ""}</span></div>
    <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 160 + sps.length * 130 }}>
      <thead><tr><th style={th}>Turbine</th>{sps.map(sp => <th key={sp.id} style={th}>{sp.label}</th>)}</tr></thead>
      <tbody>{rows.map(rw => <tr key={rw.id}><td style={{ padding: "6px 12px", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, color: T.ink900 }}>{rw.label}</td>
        {sps.map(sp => { const val = (spd[rw.id] && spd[rw.id][sp.id]) || "", rg = speedRange(model, rw.id, sp.id), st = freqStatus(val, rg), lk = L[st];
          const plage = rg.min || rg.max ? (rg.min || "…") + " – " + (rg.max || "…") + " Hz" : "";
          return <td key={sp.id} style={{ padding: "6px 10px", borderBottom: "1px solid " + T.line, borderLeft: "1px solid " + T.line, background: lk.bg, verticalAlign: "top" }}>
            <input disabled={!canMark} key={rw.id + sp.id + val} defaultValue={val} inputMode="decimal" placeholder="—" aria-label={"Fréquence " + rw.label + " à " + sp.label + (plage ? " (plage " + plage + ")" : "")}
              onBlur={e => { const t = e.target.value.trim(); if (t !== val) save(rw.id, sp.id, t); }} style={{ ...field(), width: 96, textAlign: "right", fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", borderColor: st === "in" ? T.emerald600 : st === "out" ? T.red600 : T.line }} />
            <div style={{ fontSize: 12, marginTop: 2, color: lk.ink, fontWeight: st === "in" || st === "out" ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{lk.txt}{plage ? <span style={{ color: T.ink500, fontWeight: 500 }}>{lk.txt ? " · " : ""}{plage}</span> : null}</div>
          </td>; })}</tr>)}</tbody>
    </table></div>
  </div>;
}

// ── checklist de tests au format de la checklist de debug (+ D12 demandes du client)
export function TestsChecklistStep({ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, pr, extra }) {
  const [open, setOpen] = useState(false), [focusNok, setFocusNok] = useState(false);
  const groups = testRows(plan, catalog, act), label = k => (SECTIONS.find(x => x[0] === k) || [])[1], tres = plan.tres || {};
  const noks = groups.flatMap(g => [...g.rows, ...g.asks].filter(x => statusOf(plan, g.k, x.id) === "ko").map(x => ({ label: x.label, pb: ((tres[g.k] || {})[x.id] || {}).pb })));
  const firstTodo = (groups.find(g => [...g.rows, ...g.asks].some(x => !["ok", "ko"].includes(statusOf(plan, g.k, x.id)))) || {}).k;
  const nAsk = plan.asks.length, askDone = groups.flatMap(g => g.asks.map(x => statusOf(plan, g.k, x.id))).filter(v => v === "ok" || v === "ko").length;
  // v729 (maquette V730, point 1C) : récapitulatif en trois colonnes, les NOK en clair, une seule action « Continuer »
  return <>
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
      <button type="button" onClick={() => { setFocusNok(false); setOpen(true); }} style={B("sec", "md")}>{canMark ? (pr.done ? (firstTodo ? "Continuer · " + label(firstTodo) : "Relire la checklist") : "Remplir la checklist de tests") : canAsk ? "Ouvrir · demandes du client" : "Voir la checklist"}</button>
    </div>
    <CheckRecap done={pr.done} total={pr.total} noks={noks} onOpenNok={() => { setFocusNok(true); setOpen(true); }}
      detail={groups.map(g => { const L = g.rows, d = L.filter(x => ["ok", "ko"].includes(statusOf(plan, g.k, x.id))).length; return label(g.k) + " " + d + " / " + L.length; }).join(", ")}
      third={<><span style={{ fontSize: 12, color: T.ink500 }}>Demandes du client</span><span style={{ fontFamily: T.fontDisplay, fontSize: 30, fontWeight: 400, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{nAsk}</span>
        <span style={{ fontSize: 13, color: T.ink500 }}>{nAsk ? askDone + " renseignée" + (askDone > 1 ? "s" : "") + " sur " + nAsk : canAsk ? "Le chef de projet les ajoute dans la checklist" : "Aucune demande"}</span></>} />
    {extra}
    {open && <TestsChecklistDialog {...{ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, focusNok }} onClose={() => setOpen(false)} />}
  </>;
}
function TestsChecklistDialog({ r, plan, catalog, testers, act, canMark, canAsk, saveTests, who, focusNok, onClose }) {
  const [ask, setAsk] = useState(null), groups = testRows(plan, catalog, act);
  const tres = plan.tres || {}, label = k => (SECTIONS.find(x => x[0] === k) || [])[1];
  const all = groups.flatMap(g => [...g.rows, ...g.asks].map(x => ({ ...x, k: g.k }))), done = all.filter(x => ["ok", "ko"].includes(statusOf(plan, x.k, x.id))).length, ko = all.filter(x => statusOf(plan, x.k, x.id) === "ko").length;
  const st = (k, id) => { const v = statusOf(plan, k, id); return v === "ok" ? "ok" : v === "ko" ? "nok" : ""; };
  const item = (k, x) => ({ id: k + ":" + x.id, k, tid: x.id, label: x.label, hint: x.hint, st: st(k, x.id), det: (tres[k] || {})[x.id] || {},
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
  return <CheckDialog title={focusNok ? "Checklist de tests · NOK" : "Checklist de tests"} pj={r.pj} holdEsc={!!ask} canMark={canMark} done={done} total={all.length} nok={ko} onClose={onClose}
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
