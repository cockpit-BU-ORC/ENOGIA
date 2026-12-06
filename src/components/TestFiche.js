// v337 (maquette maquettes-design/v336-fiche-tests.html validée : « Go, code-la » ; évolutions D12, D13, D14) — briques de la fiche de tests :
// fil des 6 étapes, livret de configuration en double page (D13), fréquences turbines et vibrations (D14), checklist de tests au format de la
// checklist de debug avec les demandes spécifiques du client (D12), signature au doigt ou à la souris.
import React, { useEffect, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, btn as themeBtn } from "../theme";
import { chipStyle, tableTh, IconBtn, linkBtn, NavIcon } from "./SharedUI";
import { SECTIONS, statusOf } from "../testPlan";
import { DEBUG_FIELDS } from "../debugChecklist";
import { BOOK_DOC, vibOver, vibProgress, vibSpeeds, speedRange, freqStatus, speedProgress, testRows, setTestMark, setTestDetail, addAsk, delAsk } from "../testFiche";
import { bookStepsOf, manualProgress, filterSteps, setStep, stepStatus, STEP_STATUS, exportCsv, exportJson, parseExport, printHtml } from "../manualImport";
import { askConfirm } from "../confirm";
import { useFxOnChange, fxPlay } from "../validateFx"; // v653
import { AF } from "../autoFocusOk";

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
const Bars = ({ total, ok, bad }) => <div aria-hidden="true" style={{ display: "flex", gap: 2, marginTop: 8 }}>{Array.from({ length: Math.min(total, 60) }, (_, i) => <i key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < ok ? T.emerald500 : i < ok + bad ? T.red500 : T.surfaceAlt }} />)}</div>;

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
const ST_TONE = { todo: () => [T.ink700, T.surfaceAlt], ok: () => [T.emerald600, T.emerald100], pb: () => [T.red600, T.red100] };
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
  const [open, setOpen] = useState(false), [focus, setFocus] = useState(null);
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
    {open && <BookReader {...{ r, book, bookApi, canMark, io, focus }} onClose={() => setOpen(false)} />}
  </>;
}
function BookImg({ k, src, bookApi }) {
  const [url, setUrl] = useState(null), [none, setNone] = useState(false);
  useEffect(() => { let on = true; if (!k || !bookApi) { setNone(true); return undefined; } bookApi.loadImg(k).then(d => { if (!on) return; if (d) setUrl(d); else setNone(true); }); return () => { on = false; }; }, [k, bookApi]);
  if (none) return <div style={{ fontSize: 12, color: T.ink500, border: "1px dashed " + T.line, borderRadius: 8, padding: 8, margin: "6px 0" }}>Image non disponible ({src})</div>;
  return url ? <img src={url} alt="" style={{ display: "block", maxWidth: "100%", height: "auto", borderRadius: 4, margin: "8px 0", border: "1px solid " + T.line, background: "#FFFFFF" }} /> : <div aria-hidden="true" style={{ height: 120, borderRadius: 4, background: T.surfaceAlt, margin: "8px 0" }} />;
}
function Blocks({ blocks, book, bookApi, big }) {
  return blocks.map((b, i) => b.t === "img" ? <BookImg key={i} src={b.src} k={(book.images || {})[b.src]} bookApi={bookApi} />
    : b.t === "table" ? <div key={i} style={{ overflowX: "auto", margin: "8px 0" }}><table style={{ borderCollapse: "collapse", fontSize: big ? 14 : 12, width: "100%" }}><tbody>{b.rows.map((rw, j) => <tr key={j}>{(Array.isArray(rw) ? rw : rw.c || []).map((c, k) => <td key={k} style={{ border: "1px solid " + T.line, padding: "4px 6px", fontWeight: j === 0 ? 600 : 400, background: j === 0 ? T.surfaceAlt : "transparent", verticalAlign: "top" }}>{c}</td>)}</tr>)}</tbody></table></div>
    : <p key={i} style={{ margin: big ? "0 0 10px" : "0 0 7px", fontSize: big ? 18 : FZ.sm, lineHeight: 1.5, maxWidth: big ? "62ch" : undefined, color: b.cap ? T.ink500 : T.ink900, fontStyle: "normal", paddingLeft: b.list ? 16 : 0, position: "relative", whiteSpace: "pre-line" }}>{b.list && <span aria-hidden="true" style={{ position: "absolute", left: 2 }}>•</span>}{b.text}</p>);
}
// v390 (maquette v389-livret-4-pistes.html, piste B « pas à pas » choisie) : une étape à la fois, en plein écran — code et consigne en grand,
// image du manuel à droite, en bas OK / Problème (un seul geste : statut + validée ; OK passe à la suivante ; touches O / P, ← →) ;
// bande des chapitres en haut ; « Sommaire » = volet (filtres, liste, problèmes, exports, reprise d'une session).
function ChapBand({ book, rows, curChap, onPick }) {
  return <div style={{ display: "flex", gap: 4, padding: "10px 20px 0" }}>
    {book.chapters.map(c => { const on = c.id === curChap;
      return <button key={c.id} type="button" onClick={() => onPick(c.id)} aria-current={on ? "step" : undefined} title={c.title} style={{ flex: Math.max(1, c.steps.length), minWidth: 0, border: "none", background: "transparent", padding: "4px 0", cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
        <span aria-hidden="true" style={{ display: "flex", gap: 1, height: 6 }}>{c.steps.map(s => { const st = stepStatus(rows[s.id]); return <i key={s.id} style={{ flex: 1, borderRadius: 2, background: st === "ok" ? T.emerald500 : st === "pb" ? T.red500 : T.line }} />; })}</span>
        <span style={{ display: "block", fontSize: 12, marginTop: 3, color: on ? T.ink900 : T.ink500, fontWeight: on ? 600 : 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.title}</span>
      </button>; })}
  </div>;
}
function BookReader({ r, book, bookApi, canMark, io, focus, onClose }) {
  const [flt, setFlt] = useState({ status: "all", chap: (focus && focus.chap) || "", q: "" }), [showPb, setShowPb] = useState(false), [sum, setSum] = useState(false), [msg, setMsg] = useState("");
  const list = filterSteps(book, io.rows, flt), pr = manualProgress(book, io.rows), all = bookStepsOf(book);
  const [cur, setCur] = useState(() => { if (focus && focus.id) return Math.max(0, all.findIndex(s => s.id === focus.id)); if (focus && focus.chap) return 0; const i = all.findIndex(s => stepStatus(io.rows[s.id]) === "todo"); return Math.max(0, i); });
  const at = Math.min(cur, Math.max(0, list.length - 1)), s = list[at], row = s ? io.rows[s.id] || {} : {}, st = stepStatus(row);
  const cmtRef = useRef(null);
  const go = i => { setMsg(""); setCur(Math.max(0, Math.min(list.length - 1, i))); };
  const needNote = () => st === "pb" && !((cmtRef.current && cmtRef.current.value.trim()) || row.c);
  const next = () => { if (needNote()) { setMsg("Décrivez le problème avant de passer à la suivante."); if (cmtRef.current) cmtRef.current.focus(); return; } if (at < list.length - 1) go(at + 1); else setMsg("Dernière étape de la sélection."); };
  const saveNote = () => { const t = cmtRef.current ? cmtRef.current.value.trim() : ""; if (s && t !== (row.c || "")) io.setRow(s.id, { c: t }); };
  const mark = v => { if (!s || !canMark) return; saveNote(); io.setRow(s.id, { s: v, v: true }); setMsg("");
    if (v === "ok") { if (at < list.length - 1) setCur(at + 1); else setMsg("Dernière étape de la sélection."); } else if (cmtRef.current) cmtRef.current.focus(); };
  const live = useRef({}); live.current = { mark, next, go, at, sum };
  useEffect(() => { const k = e => { const tag = e.target && e.target.tagName, L = live.current;
      if (e.key === "Escape") { if (L.sum) setSum(false); else onClose(); return; }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); L.next(); } else if (e.key === "ArrowLeft") { e.preventDefault(); L.go(L.at - 1); }
      else if (canMark && (e.key === "o" || e.key === "O")) { e.preventDefault(); L.mark("ok"); } else if (canMark && (e.key === "p" || e.key === "P")) { e.preventDefault(); L.mark("pb"); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, canMark]);
  const setF = p => { setFlt(f => ({ ...f, ...p })); setCur(0); };
  const goId = id => { const i = list.findIndex(x => x.id === id); if (i >= 0) go(i); else { setFlt({ status: "all", chap: "", q: "" }); setCur(Math.max(0, all.findIndex(x => x.id === id))); } setSum(false); };
  const goChap = cid => { setFlt({ status: "all", chap: "", q: "" }); setCur(Math.max(0, all.findIndex(x => x.chap === cid))); setMsg(""); };
  const imgs = s ? s.blocks.filter(b => b.t === "img") : [], txt = s ? s.blocks.filter(b => b.t !== "img") : [];
  const chip = (v, l, n) => { const on = flt.status === v; return <button key={v} type="button" aria-pressed={on} onClick={() => setF({ status: v })} style={chipStyle(on)}>{l} <span style={{ opacity: 0.7 }}>{n}</span></button>; };
  const stBtn = (v, label, key) => { const on = st === v, ok = v === "ok", c = ok ? T.emerald600 : T.red600, bg = ok ? T.emerald100 : T.red100;
    return <button type="button" onClick={() => mark(v)} aria-pressed={on} style={{ minHeight: 48, padding: "0 18px", borderRadius: 8, border: "1.5px solid " + c, background: on ? c : bg, color: on ? T.onFill : c, fontFamily: T.font, fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
      {label}<span aria-hidden="true" style={{ fontSize: 12, fontWeight: 500, border: "1px solid currentColor", borderRadius: 4, padding: "0 4px", opacity: 0.8 }}>{key}</span></button>; };
  const crumb = s ? [s.chapTitle, ...s.path.slice(1, -1)].filter((x, i, a) => x && a.indexOf(x) === i).join(" › ") : "";
  return <div role="dialog" aria-modal="true" aria-label={"Livret de configuration " + r.pj} className="enogia-book-reader" style={{ position: "fixed", inset: 0, zIndex: 10020, background: T.surface, display: "flex", flexDirection: "column", fontFamily: T.font }}>
    <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 20px", borderBottom: "1px solid " + T.line, ...glassPanel(), border: "none", flexWrap: "wrap" }}>
      <button type="button" onClick={() => setSum(v => !v)} aria-expanded={sum} style={B(sum ? "pri" : "sec", "md")}>Sommaire</button>
      <div style={{ minWidth: 0 }}><div style={{ fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600, color: T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{book.title || BOOK_DOC.title} · {r.pj}</div>
        <div style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{pr.valid} / {pr.total} validées · <span style={{ color: T.emerald600 }}>{pr.ok} OK</span> · <span style={{ color: pr.pb ? T.red600 : T.ink500, fontWeight: pr.pb ? 600 : 400 }}>{pr.pb} problème{pr.pb > 1 ? "s" : ""}</span></div></div>
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: 13, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{list.length ? "Étape " + (at + 1) + " / " + list.length : "Aucune étape"}{list.length !== all.length ? " (filtre)" : ""}</span>
      <button type="button" onClick={onClose} style={B("sec", "md")}>Quitter</button>
    </header>
    <ChapBand book={book} rows={io.rows} curChap={s && s.chap} onPick={goChap} />
    <div style={{ flex: 1, minHeight: 0, position: "relative", display: "flex" }}>
      {sum && <aside aria-label="Sommaire du livret" style={{ width: 320, maxWidth: "88vw", flexShrink: 0, borderRight: "1px solid " + T.line, background: T.card, padding: 14, overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        <div role="group" aria-label="Filtrer par statut" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{chip("all", "Toutes", pr.total)}{chip("todo", "À faire", pr.todo)}{chip("ok", "OK", pr.ok)}{chip("pb", "Problème", pr.pb)}</div>
        <select value={flt.chap} onChange={e => setF({ chap: e.target.value })} aria-label="Filtrer par chapitre" style={{ ...field(), fontSize: FZ.sm, minHeight: 34 }}><option value="">Tous les chapitres</option>{book.chapters.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <input type="search" value={flt.q} onChange={e => setF({ q: e.target.value })} placeholder="Rechercher dans le livret" aria-label="Rechercher dans le livret" style={{ ...field(), fontSize: FZ.sm, minHeight: 34 }} />
        <ol style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid " + T.line }}>
          {list.map((x, i) => { const xs = stepStatus(io.rows[x.id]), on = i === at, head = i === 0 || list[i - 1].chap !== x.chap;
            return <li key={x.id}>{head && <div style={{ fontSize: 12, fontWeight: 500, color: T.ink500, padding: "8px 4px 2px" }}>{x.chapTitle}</div>}
              <button type="button" onClick={() => { go(i); setSum(false); }} aria-current={on ? "step" : undefined} style={{ width: "100%", display: "flex", gap: 8, alignItems: "center", padding: "5px 6px", minHeight: 36, border: "none", borderRadius: 8, background: on ? T.surfaceAlt : "transparent", cursor: "pointer", textAlign: "left", fontFamily: T.font, fontSize: 13, color: T.ink900 }}>
                <span aria-label={Object.fromEntries(STEP_STATUS)[xs]} style={{ width: 18, height: 18, borderRadius: 4, flexShrink: 0, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 600, background: xs === "ok" ? T.emerald100 : xs === "pb" ? T.red100 : T.surfaceAlt, color: xs === "ok" ? T.emerald600 : xs === "pb" ? T.red600 : T.ink500 }}>{xs === "ok" ? "✓" : xs === "pb" ? "!" : "·"}</span>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.title}</span></button></li>; })}
        </ol>
        <div style={{ borderTop: "1px solid " + T.line, paddingTop: 8 }}>
          <button type="button" aria-expanded={showPb} onClick={() => setShowPb(v => !v)} style={{ border: "none", background: "transparent", padding: 0, fontWeight: 500, fontSize: 13, color: pr.pb ? T.red600 : T.ink700, cursor: "pointer", fontFamily: T.font, minHeight: 28 }}>Synthèse des problèmes ({pr.problems.length}) {showPb ? "▾" : "▸"}</button>
          {showPb && (pr.problems.length ? pr.problems.map(p => <button key={p.id} type="button" onClick={() => goId(p.id)} style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderLeft: "3px solid " + T.red500, background: T.red100, borderRadius: 4, padding: "6px 8px", marginTop: 6, cursor: "pointer", fontFamily: T.font }}>
            <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: T.ink900 }}>{p.title}</span><span style={{ display: "block", fontSize: 12, color: T.ink700 }}>{p.chap}{p.c ? " · " + p.c : ""}</span></button>) : <div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>Aucun problème signalé</div>)}
        </div>
        <IoButtons io={io} canMark={canMark} compact />
      </aside>}
      {!s ? <div style={{ padding: 40, color: T.ink500, fontSize: FZ.sm }}>Aucune étape avec ces filtres</div>
        : <article key={s.id} aria-label={s.title} className="enogia-book-step enogia-cl-in" style={{ flex: 1, minWidth: 0, overflow: "auto", padding: "18px 24px 24px", display: "grid", gridTemplateColumns: imgs.length ? "minmax(0,1fr) minmax(0,1fr)" : "minmax(0,1fr)", gap: 28, alignContent: "start" }}>
          <div style={{ minWidth: 0, maxWidth: 760 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {crumb && <span style={{ fontSize: 13, color: T.ink500 }}>{crumb}</span>}
              <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 4, padding: "0 6px", lineHeight: "20px", color: ST_TONE[st]()[0], background: ST_TONE[st]()[1] }}>{Object.fromEntries(STEP_STATUS)[st]}</span>
            </div>
            <h2 style={{ margin: "8px 0 14px", fontFamily: T.fontDisplay, fontSize: 32, fontWeight: 600, letterSpacing: "-.02em", lineHeight: 1.15, color: T.ink900 }}>{s.title}</h2>
            <Blocks blocks={txt} book={book} bookApi={bookApi} big />
            {row.by && <div style={{ fontSize: 12, color: T.ink500, marginTop: 10 }}>{Object.fromEntries(STEP_STATUS)[st]} · {row.by}{row.at ? " · " + fdt(row.at) : ""}</div>}
          </div>
          {imgs.length > 0 && <div style={{ minWidth: 0 }}><Blocks blocks={imgs} book={book} bookApi={bookApi} /></div>}
        </article>}
    </div>
    {s && <footer className="enogia-book-act" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px", borderTop: "1px solid " + T.line, background: T.card, flexWrap: "wrap" }}>
      <button type="button" onClick={() => go(at - 1)} disabled={at === 0} style={B("sec", "md")}>‹ Précédente</button>
      <input ref={cmtRef} key={s.id + "|" + (row.c || "")} defaultValue={row.c || ""} disabled={!canMark} onBlur={saveNote} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); saveNote(); e.currentTarget.blur(); } }}
        placeholder={st === "pb" ? "Décrivez le problème (obligatoire)" : "Commentaire (facultatif)"} aria-label={"Commentaire : " + s.title}
        style={{ ...field(), flex: "1 1 240px", minHeight: 48, fontSize: 15, borderColor: st === "pb" && !row.c ? T.red600 : undefined }} />
      {canMark && stBtn("pb", "Problème", "P")}
      {canMark && stBtn("ok", at < list.length - 1 ? "OK, suivante" : "OK", "O")}
      <button type="button" onClick={next} disabled={at >= list.length - 1} aria-label="Étape suivante" style={B("ghost", "md")}>Suivante ›</button>
      {msg && <span role="status" style={{ flexBasis: "100%", fontSize: 13, fontWeight: 500, color: /avant/.test(msg) ? T.red600 : T.ink700 }}>{msg}</span>}
    </footer>}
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
export function TestsChecklistStep({ r, plan, catalog, act, canMark, canAsk, saveTests, who, pr, extra }) {
  const [open, setOpen] = useState(false);
  const groups = testRows(plan, catalog, act), label = k => (SECTIONS.find(x => x[0] === k) || [])[1];
  return <>
    <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 16, alignItems: "center", border: "1px solid " + T.line, borderRadius: 12, padding: "14px 16px", background: T.card }}>
      <Ring v={pr.done} max={pr.total || 1} bad={pr.ko > 0} />
      <div style={{ minWidth: 0 }}><div style={{ fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600, color: T.ink900 }}>{pr.done} test{pr.done > 1 ? "s" : ""} renseigné{pr.done > 1 ? "s" : ""} sur {pr.total}</div>
        <div style={{ fontSize: 13, color: T.ink500 }}>{pr.ok} OK{pr.ko ? " · " + pr.ko + " NOK" : ""}{plan.asks.length ? " · " + plan.asks.length + " demande" + (plan.asks.length > 1 ? "s" : "") + " du client" : ""}</div>
        <Bars total={pr.total} ok={pr.ok} bad={pr.ko} /></div>
      <button type="button" onClick={() => setOpen(true)} style={B("ghost", "md")}>{canMark ? (pr.done ? "Continuer la checklist" : "Remplir la checklist de tests") : canAsk ? "Ouvrir · demandes du client" : "Voir la checklist"}</button>
    </div>
    <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 8 }}>
      {groups.map(g => [["", g.rows], ...(g.k === "interne" ? [[" · Demandes du client", g.asks]] : [])].map(([suf, L]) => { const ok = L.filter(x => statusOf(plan, g.k, x.id) === "ok").length, ko = L.filter(x => statusOf(plan, g.k, x.id) === "ko").length;
        return <div key={g.k + suf} style={{ borderBottom: "1px solid " + T.line, padding: "8px 2px", display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}>{/* v727 : section en ligne, sans cadre ni fond rose */}
          <span>{label(g.k)}{suf}</span><span style={{ fontVariantNumeric: "tabular-nums", color: ko ? T.red600 : T.ink500, fontWeight: ko ? 600 : 500 }}>{ko ? ko + " NOK · " : ""}{ok + ko} / {L.length}</span></div>; }))}
    </div>
    {extra}
    {open && <TestsChecklistDialog {...{ r, plan, catalog, act, canMark, canAsk, saveTests, who }} onClose={() => setOpen(false)} />}
  </>;
}
function TestsChecklistDialog({ r, plan, catalog, act, canMark, canAsk, saveTests, who, onClose }) {
  const [ask, setAsk] = useState(null), groups = testRows(plan, catalog, act);
  useEffect(() => { const k = e => { if (e.key === "Escape" && !ask) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, ask]);
  const tres = plan.tres || {}, label = k => (SECTIONS.find(x => x[0] === k) || [])[1];
  const all = groups.flatMap(g => [...g.rows, ...g.asks].map(x => ({ ...x, k: g.k }))), done = all.filter(x => ["ok", "ko"].includes(statusOf(plan, x.k, x.id))).length, ko = all.filter(x => statusOf(plan, x.k, x.id) === "ko").length;
  const th = { ...tableTh({ sticky: true, bg: T.surfaceAlt }), whiteSpace: "normal", overflowWrap: "anywhere" }; // v457 : en-tête commun, collé en haut ; v675 : à la ligne
  const td = { padding: "4px 6px", borderBottom: "1px solid " + T.line, verticalAlign: "top", fontSize: FZ.xs, color: T.ink900, overflowWrap: "anywhere" };
  const Cell = ({ k, id, val, lab }) => { const st = statusOf(plan, k, id), on = (val === "ok" && st === "ok") || (val === "nok" && st === "ko");
    return <button type="button" disabled={!canMark} aria-pressed={on} aria-label={lab} onClick={() => saveTests(setTestMark(plan, k, id, val, who))}
      style={{ width: 30, minHeight: 30, borderRadius: 6, border: "1.5px solid " + (on ? (val === "ok" ? T.ink900 : T.red600) : T.line), background: on ? (val === "ok" ? T.ink900 : T.red600) : T.card, color: T.onFill, display: "grid", placeItems: "center", cursor: canMark ? "pointer" : "default", fontFamily: T.font }}>{on ? <NavIcon name={val === "ok" ? "check" : "close"} size={14} /> : ""}</button>; }; // v727 (Encre, point D) : case remplie d'encre (OK) ou de rouge (NOK)
  const Row = ({ k, x }) => { const d = (tres[k] || {})[x.id] || {}, st = statusOf(plan, k, x.id);
    return <tr>
      <td style={{ ...td, fontWeight: 600, color: st === "ko" ? T.red600 : T.ink900, boxShadow: st === "ko" ? "inset 3px 0 0 " + T.red600 : "none" }}>{x.label}{x.ask && <span style={{ display: "block", fontWeight: 500, fontSize: 12, color: T.info600, marginTop: 2 }}>{x.fiche ? "fiche projet" : "demande du client"}{x.by ? " · " + x.by : ""}{x.at ? " · " + fdt(x.at) : ""}</span>}
        {x.ask && canAsk && !x.fiche && <button type="button" onClick={async () => { if (await askConfirm({ title: "Retirer la demande « " + x.label + " » ?", message: "Elle disparaît de la checklist de tests de " + r.pj + ".", confirmLabel: "Retirer la demande", danger: true })) saveTests(delAsk(plan, x.id)); }} style={{ border: "none", background: "transparent", color: T.red600, fontSize: 12, fontWeight: 500, padding: 0, marginTop: 2, cursor: "pointer", fontFamily: T.font, minHeight: 24 }}>Retirer</button>}</td>
      <td style={{ ...td, textAlign: "center" }}><Cell k={k} id={x.id} val="ok" lab={"OK : " + x.label} /></td>
      <td style={{ ...td, textAlign: "center" }}><Cell k={k} id={x.id} val="nok" lab={"NOK : " + x.label} /></td>
      {DEBUG_FIELDS.map(([f, l]) => <td key={f} style={td}><textarea rows={1} disabled={!canMark} key={f + x.id + (d[f] || "")} defaultValue={d[f] || ""} aria-label={l + " : " + x.label} onBlur={e => { const t = e.target.value.trim(); if (t !== (d[f] || "")) saveTests(setTestDetail(plan, k, x.id, { [f]: t })); }} style={{ ...field(), resize: "vertical" }} /></td>)}
      <td style={{ ...td, color: T.ink700, whiteSpace: "pre-line", lineHeight: 1.4 }}>{x.hint}</td>
    </tr>; };
  return <div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={"Checklist de tests " + r.pj} style={{ width: "min(1680px,100%)", height: "96dvh", minHeight: 0, display: "flex", flexDirection: "column", ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, fontFamily: T.font }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "12px 16px", borderBottom: "1px solid " + T.line }}>
        <div style={{ flex: "1 1 300px" }}><div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>Checklist de tests · <span style={{ fontFamily: T.fontMono }}>{r.pj}</span></div>
          <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Même format que la checklist de debug : OK ou NOK sur chaque test ; en cas de NOK, le problème, sa cause, le correctif et le temps passé. Enregistré à chaque saisie.</div></div>
        <IconBtn icon="close" label="Fermer" onClick={onClose} />
      </div>
      <div style={{ overflowY: "auto", overflowX: "hidden", flex: 1 }}>{/* v675 : plus de défilement de côté — colonnes en proportions, textes à la ligne */}
        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <colgroup><col style={{ width: "18%" }} /><col style={{ width: 48 }} /><col style={{ width: 48 }} /><col style={{ width: "13%" }} /><col style={{ width: "13%" }} /><col style={{ width: "14%" }} /><col style={{ width: "8%" }} /><col /></colgroup>
          <thead><tr><th style={th}>Test</th><th style={{ ...th, textAlign: "center" }}>OK</th><th style={{ ...th, textAlign: "center" }}>NOK</th>{DEBUG_FIELDS.map(([f, l]) => <th key={f} style={th}>{l}</th>)}<th style={th}>Objectifs du test</th></tr></thead>
          {groups.map(g => <React.Fragment key={g.k}>
            <tbody><tr><th colSpan={8} style={{ textAlign: "left", padding: "8px 8px", background: T.surface, fontFamily: T.fontDisplay, fontSize: 14, fontWeight: 600, borderBottom: "1px solid " + T.line }}>{label(g.k)}</th></tr>
              {g.rows.length === 0 && <tr><td colSpan={8} style={{ ...td, color: T.ink500 }}>Aucun test retenu</td></tr>}
              {g.rows.map(x => <Row key={x.id} k={g.k} x={x} />)}</tbody>
            {g.k === "interne" && <tbody><tr><th colSpan={8} style={{ textAlign: "left", padding: "14px 8px 6px", color: T.ink900, fontSize: 13, fontWeight: 600, borderBottom: "1px solid " + T.line }}>
              {label(g.k)} · Demandes spécifiques du client
              {canAsk && <button type="button" onClick={() => setAsk({ label: "", hint: "" })} style={{ ...linkBtn(), marginLeft: 12, fontWeight: 500 }}>Ajouter une demande</button>}</th></tr>
              {ask && <tr><td colSpan={8} style={{ ...td, background: T.surface }}><div style={{ display: "grid", gridTemplateColumns: "minmax(200px,1fr) minmax(240px,2fr) auto auto", gap: 8, alignItems: "center", padding: 4 }}>
                <input autoFocus={AF} value={ask.label} onChange={e => setAsk(a => ({ ...a, label: e.target.value }))} placeholder="Test demandé par le client" aria-label="Test demandé par le client" style={{ ...field(), fontSize: FZ.sm }} />
                <input value={ask.hint} onChange={e => setAsk(a => ({ ...a, hint: e.target.value }))} placeholder="Objectif ou précision (facultatif)" aria-label="Objectif de la demande" style={{ ...field(), fontSize: FZ.sm }} />
                <button type="button" disabled={!ask.label.trim()} onClick={async () => { if ((await saveTests(addAsk(plan, ask.label, ask.hint, who))) !== false) setAsk(null); }} style={B("pri", "sm")}>Ajouter</button>
                <button type="button" onClick={() => setAsk(null)} style={B("ghost", "sm")}>Annuler</button></div></td></tr>}
              {g.asks.length === 0 && !ask && <tr><td colSpan={8} style={{ ...td, color: T.ink500 }}>Aucune demande du client{canAsk ? " : le chef de projet les ajoute ici" : ""}</td></tr>}
              {g.asks.map(x => <Row key={x.id} k={g.k} x={x} />)}</tbody>}
          </React.Fragment>)}
        </table>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 16px", borderTop: "1px solid " + T.line }}>
        <span style={{ fontSize: FZ.sm, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{done} / {all.length} renseignés{ko ? <span style={{ color: T.red600 }}> · {ko} NOK</span> : ""}</span>
        <span style={{ flex: 1 }} /><span style={{ fontSize: 12, color: T.ink500 }}>La liste des tests se règle dans Tests › Catalogue ; « Choisir les tests » dans l'étape pour cette machine</span>
      </div>
    </div>
  </div>;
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
