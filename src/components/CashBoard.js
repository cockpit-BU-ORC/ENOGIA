// v605 (maquette maquettes-design/v610-finance-tableau.html validée : « code moi la première version ») — Finance › Tableau complet
// en page du site, à la place de l'artefact public/cashin.html affiché dans un cadre. Mêmes données (planning/cashin : rows, labels,
// totals, owners), mêmes règles (cashinModel / cashBoardModel), mêmes onglets : Jalons, Cash par mois, Projets, Écarts.
// Écriture : copie locale modifiée puis enregistrée 600 ms après la dernière saisie (setDoc du document entier, comme l'artefact),
// validée (validateCashin, taille) ; les jalons Produit sont recopiés pour l'accueil du responsable produit.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setDoc } from "firebase/firestore";
import { T, FZ, btn, stageSoft } from "../theme";
import { useCashin } from "../useCashin";
import { getCashinDoc, todayISO, diffDays, statusOf } from "../cashinLink";
import { useFitHeight } from "../fitHeight";
import { groupStats, ECARTS } from "../cashinModel";
import { CASHIN_DOC_REF, CASHIN_MAX_BYTES, validateCashin, CASHIN_PRODUIT_REF, produitItems } from "../cashinData";
import { boardKpis, alertItems, dateAlert, editRow, addRowTo, addPj, renamePj, pjList, pctOf, ST_LABEL, STATUS_KEYS, CAUSES, lateToExplain, causesShort } from "../cashBoardModel";
import { Tabs, Segmented, Chip, PjPlate, notify, NavIcon } from "./SharedUI";
import { eur, fdt, pillStyle } from "../cashBoardUi";
import { CashMois, CashProjets, CashEcarts, JalonList, Pop } from "./CashBoardTabs";

const parseEur = s => { const t = String(s == null ? "" : s).replace(/[\s  €]/g, "").replace(",", "."); if (!t) return null; const n = Number(t); return isNaN(n) ? null : n; };
const ls = (k, v) => { try { if (v === undefined) { const x = localStorage.getItem("enogia_ci_" + k); return x == null ? null : JSON.parse(x); } localStorage.setItem("enogia_ci_" + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } return null; };
const isoWeek = iso => { const d = new Date(iso + "T12:00:00Z"), n = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - n); const y = d.getUTCFullYear(); return "S" + Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7) + " " + String(y).slice(2); };
const MO = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const fmtMode = (iso, dm) => (!iso ? "" : dm === "week" ? isoWeek(iso) : dm === "month" ? MO[+iso.slice(5, 7) - 1] + " " + iso.slice(2, 4) : fdt(iso));
const card = () => ({ background: T.card, borderRadius: 20, boxShadow: T.shadowCard });
const alertStyle = a => a === "over" ? { background: T.red100, color: T.red500, fontWeight: 600 } : a === "urgent" ? { background: T.amber100, color: T.amber600, fontWeight: 600 } : a === "soon" ? { background: stageSoft().tests.bg, color: stageSoft().tests.ink } : {};
const inp = () => ({ border: "1px solid transparent", background: "transparent", borderRadius: 6, padding: "4px 6px", width: "100%", minWidth: 0, boxSizing: "border-box", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" });

// ── cellules modifiables : la valeur part au départ du champ (ou Entrée) ──────────────────────────
function TextIn({ value, onSave, label, style, placeholder, disabled, money, inputMode }) {
  const shown = money ? eur(value) : value == null ? "" : String(value);
  const [v, setV] = useState(shown), [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setV(shown); }, [shown, focus]);
  const done = () => { setFocus(false); const out = money ? parseEur(v) : v; if ((money ? out : String(out)) !== (money ? (value == null ? null : Number(value)) : shown)) onSave(out); };
  return <input className="e-ci-in" aria-label={label} value={focus && money ? String(v).replace(/[\s  €]/g, "") : v} placeholder={placeholder} disabled={disabled} inputMode={inputMode}
    onFocus={() => setFocus(true)} onChange={e => setV(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setV(shown); setFocus(false); e.currentTarget.blur(); } }}
    style={{ ...inp(), ...(money ? { textAlign: "right" } : {}), ...style }} />;
}
function DateIn({ r, f, dm, onSave, disabled, ro, today }) {
  const a = dateAlert(r, f, today), v = r[f] || "";
  const title = a === "over" ? "Retard de " + diffDays(v, today) + " j" : a === "urgent" ? "Échéance dans moins d’une semaine" : a === "soon" ? "Échéance dans moins de deux semaines" : ro ? "Calculé : facture initiale + délai" : undefined;
  if (ro || dm !== "day" || disabled) return <span title={title || (dm !== "day" && !ro ? "Passer en « Jour » pour modifier" : undefined)} style={{ ...inp(), display: "inline-block", width: 92, color: v ? (ro ? T.ink500 : T.ink900) : T.ink300, ...alertStyle(a) }}>{v ? fmtMode(v, dm) : "—"}</span>;
  return <input type="date" className="e-ci-in" aria-label={({ factInit: "Facture initiale", factPrevue: "Facture prévue", factReelle: "Facture émise", encPrevue: "Encaissement prévu", encReelle: "Paiement client" })[f]} title={title} value={v}
    onChange={e => onSave(e.target.value || null)} style={{ ...inp(), width: 128, color: v ? T.ink900 : T.ink300, ...alertStyle(a) }} />;
}

// ── fenêtre d'un jalon : écarts, causes du retard, explication, changer de PJ ─────────────────────
function JalonDialog({ r, doc, onEdit, onClose, today, canEdit }) {
  const [note, setNote] = useState(r.note || "");
  const list = r.causes || [], late = lateToExplain(r, today), tot = list.reduce((s, x) => s + (Number(x.d) || 0), 0);
  const setCauses = c => onEdit(r.id, "causes", c);
  const close = () => { if ((note || "").trim() !== (r.note || "")) onEdit(r.id, "note", note); onClose(); };
  const fmt = n => (n == null ? "–" : n > 0 ? "+" + n + " j" : n < 0 ? "−" + Math.abs(n) + " j" : "0 j");
  const sel = { border: "1px solid " + T.fieldLine, borderRadius: 8, minHeight: 32, padding: "0 8px", background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm };
  return <Pop title={r.pj + " · " + (r.jalon || "Jalon sans nom")} sub={eur(r.montant) + " · " + ST_LABEL[statusOfK(r, today)]} onClose={close} width={640}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: "6px 16px", fontSize: FZ.sm, marginBottom: 14 }}>
      {ECARTS.map(e => { const v = e.fn(r, today); return <div key={e.k} style={{ display: "flex", justifyContent: "space-between", gap: 8, color: T.ink700 }}>{e.short}<b style={{ fontWeight: 600, color: v > 0 ? T.red500 : v < 0 ? T.emerald600 : T.ink500 }}>{fmt(v)}</b></div>; })}
    </div>
    <div style={{ background: T.surface, borderRadius: 12, padding: "10px 12px", marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: FZ.sm, marginBottom: 8 }}><b style={{ fontWeight: 600 }}>Causes du retard</b><span style={{ color: T.ink500 }}>{late ? <>Retard à expliquer : <b style={{ fontWeight: 600, color: T.ink900 }}>{late} j</b></> : "Pas de retard sur la date initiale"}</span></div>
      {list.map((x, i) => <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
        <select aria-label="Cause du retard" value={x.c || ""} disabled={!canEdit} onChange={e => setCauses(list.map((y, j) => (j === i ? { ...y, c: e.target.value } : y)))} style={{ ...sel, flex: 1, minWidth: 0 }}><option value="">Choisir une cause…</option>{CAUSES.map(c => <option key={c}>{c}</option>)}</select>
        <input type="number" min="0" aria-label="Nombre de jours" value={x.d == null ? "" : x.d} disabled={!canEdit} onChange={e => setCauses(list.map((y, j) => (j === i ? { ...y, d: e.target.value === "" ? null : Number(e.target.value) } : y)))} style={{ ...sel, width: 70, textAlign: "right" }} /><span style={{ fontSize: FZ.xs, color: T.ink500 }}>j</span>
        {canEdit && <button type="button" aria-label="Retirer cette cause" onClick={() => setCauses(list.filter((y, j) => j !== i))} style={{ ...btn("ghost", "sm"), minWidth: 28 }}>✕</button>}
      </div>)}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500 }}>
        {canEdit && <button type="button" onClick={() => setCauses([...list, { c: "", d: null }])} style={{ ...btn("sec", "sm") }}>＋ Ajouter une cause</button>}
        {list.length > 0 && <span>Total des causes : <b style={{ fontWeight: 600, color: T.ink900 }}>{tot} j</b>{late ? (tot === late ? " · retard entièrement expliqué" : tot < late ? " · reste " + (late - tot) + " j à expliquer" : " · dépasse de " + (tot - late) + " j") : ""}</span>}
      </div>
    </div>
    <label style={{ display: "block", fontSize: FZ.sm, fontWeight: 600, marginBottom: 6 }}>Explication des écarts
      <textarea value={note} disabled={!canEdit} onChange={e => setNote(e.target.value)} rows={4} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, border: "1px solid " + T.fieldLine, borderRadius: 8, padding: 8, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 400, background: T.card, color: T.ink900, resize: "vertical" }} placeholder="Pourquoi la date a bougé, ce qui est attendu du client…" />
    </label>
    {canEdit && <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.sm, marginTop: 10 }}>Changer de PJ
      <select aria-label="Déplacer le jalon vers un autre PJ" value={r.pj} onChange={e => { onEdit(r.id, "pj", e.target.value); }} style={sel}>{pjList(doc.rows).map(p => <option key={p} value={p}>{p}{doc.labels && doc.labels[p] ? " · " + doc.labels[p] : ""}</option>)}</select></label>}
    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}><button type="button" onClick={close} style={{ ...btn("pri", "sm") }}>Fermer</button></div>
  </Pop>;
}
const statusOfK = (r, today) => statusOf(r, today).k;

// ── ligne d'un jalon ────────────────────────────────────────────────────────────────────────────
function Row({ r, doc, dm, today, canEdit, onEdit, onDelete, onOpen, flash }) {
  const k = statusOfK(r, today), td = { padding: "0 6px", height: 42, borderBottom: "1px solid " + T.ink100, whiteSpace: "nowrap", fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", background: flash ? T.amber100 : undefined };
  const gs = { ...td, borderLeft: "1px solid " + T.line }, ed = (f, v) => onEdit(r.id, f, v), pc = pctOf(doc, r);
  const dis = !canEdit;
  return <tr id={"ci-row-" + r.id} style={{ color: k === "paid" ? T.ink500 : T.ink900 }}>
    <td style={{ ...td, position: "sticky", left: 0, zIndex: 1, background: flash ? T.amber100 : T.card, minWidth: 220 }}><TextIn value={r.jalon} label="Jalon" placeholder="Nom du jalon" disabled={dis} onSave={v => ed("jalon", v)} /></td>
    <td style={{ ...td, textAlign: "right" }}><TextIn money value={r.montant} label="Montant en euros" placeholder="0 €" inputMode="decimal" disabled={dis} onSave={v => ed("montant", v)} style={{ width: 108 }} />
      {r.encReelle && r.montantRecu != null && <div title="Montant reçu, saisi dans Encaissements" style={{ fontSize: 11, color: Number(r.montantRecu) < (Number(r.montant) || 0) ? T.red500 : T.emerald600 }}>reçu {eur(r.montantRecu)}</div>}</td>
    <td style={{ ...td, textAlign: "right", color: T.ink500 }}>{pc == null ? "" : pc.toLocaleString("fr-FR") + " %"}</td>
    <td style={{ ...td, textAlign: "center" }}><input type="checkbox" checked={!!r.epc} disabled={dis} onChange={e => ed("epc", e.target.checked)} aria-label="Jalon géré par la BU EPC" title="Jalon géré par la BU EPC : hors suivi des factures et encaissements" /></td>
    <td style={{ ...td, textAlign: "center" }}><input type="checkbox" checked={!!r.produit} disabled={dis} onChange={e => ed("produit", e.target.checked)} aria-label="Livrable à fournir par le Produit" title="Livrable du Produit (ex. P&ID) : remonte sur l'accueil du responsable produit" /></td>
    {r.epc ? <td colSpan={7} style={{ ...gs, color: T.ink500, fontSize: FZ.xs }}>Jalon géré par la BU EPC : hors suivi des factures et encaissements</td> : <>
      <td style={gs}><DateIn r={r} f="factInit" dm={dm} today={today} disabled={dis} onSave={v => ed("factInit", v)} /></td>
      <td style={{ ...td, textAlign: "right" }}><TextIn value={r.delai} label="Délai de paiement en jours" placeholder="j" inputMode="numeric" disabled={dis} onSave={v => ed("delai", v === "" ? null : v)} style={{ width: 48, textAlign: "right" }} /></td>
      <td style={td}><DateIn r={r} f="encInit" dm={dm} today={today} ro /></td>
      <td style={gs}><DateIn r={r} f="factPrevue" dm={dm} today={today} disabled={dis} onSave={v => ed("factPrevue", v)} /></td>
      <td style={td}><DateIn r={r} f="encPrevue" dm={dm} today={today} disabled={dis} onSave={v => ed("encPrevue", v)} /></td>
      <td style={gs}><DateIn r={r} f="factReelle" dm={dm} today={today} disabled={dis} onSave={v => ed("factReelle", v)} /></td>
      <td style={td}><DateIn r={r} f="encReelle" dm={dm} today={today} disabled={dis} onSave={v => ed("encReelle", v)} /></td></>}
    <td style={gs}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><span style={pillStyle(k === "paid" && r.payeForce ? "paid" : k)}>{ST_LABEL[k]}{r.payeForce ? " (forcé)" : ""}</span>
      <label title="Forcer « payé » sans montant ni date (ex. projet EPC) : le jalon sort des suivis" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: T.ink500, cursor: dis ? "default" : "pointer" }}><input type="checkbox" checked={!!r.payeForce} disabled={dis} onChange={e => ed("payeForce", e.target.checked)} aria-label="Forcer payé" />payé</label></span></td>
    <td style={td}><button type="button" onClick={() => onOpen(r.id)} title={(causesShort(r) ? "[" + causesShort(r) + "] " : "") + (r.note || "Expliquer les écarts de ce jalon")} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px 6px", borderRadius: 6, fontFamily: T.font, fontSize: FZ.xs, color: r.note || causesShort(r) ? T.ink900 : T.ink500, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", textAlign: "left", minHeight: 28 }}>{(causesShort(r) ? "[" + causesShort(r) + "] " : "") + (r.note || "") || "＋ Commentaire"}</button></td>
    <td style={td}>{canEdit && <button type="button" aria-label={"Supprimer le jalon " + (r.jalon || "")} title="Supprimer le jalon" onClick={() => onDelete(r.id)} className="e-hov" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", width: 28, height: 28, borderRadius: 6 }}>✕</button>}</td>
  </tr>;
}

// ── en-tête d'un PJ : nom, projet, responsable, montant, EPC, chiffres, repli ─────────────────────
function GroupHead({ pj, doc, today, canEdit, collapsed, onToggle, onRename, onMeta, onEpc, onAdd, hiddenPaid, owners }) {
  const all = doc.rows.filter(r => r.pj === pj), g = groupStats(all, today), mine = g.total - g.epc;
  const pp = mine ? Math.round(g.paid / mine * 100) : 0, fp = mine ? Math.round(g.inv / mine * 100) : 0, tot = doc.totals && doc.totals[pj] > 0 ? doc.totals[pj] : null, gap = tot ? tot - g.total : 0;
  const allEpc = all.length > 0 && all.every(r => r.epc), bg = T.surface;
  const small = { fontSize: FZ.xs, color: T.ink500 };
  return <tr>
    <td colSpan={15} style={{ background: bg, borderBottom: "1px solid " + T.line, padding: "8px 10px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", position: "sticky", left: 10, width: "min(1400px, calc(100vw - 96px))" }}>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={(collapsed ? "Déplier " : "Replier ") + pj} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, width: 24, height: 24, borderRadius: 6 }}>{collapsed ? "▸" : "▾"}</button>
        {!canEdit && <PjPlate pj={pj} />}
        {canEdit && <span style={{ width: 110 }}><TextIn value={pj} label="Numéro du PJ" onSave={v => onRename(pj, v)} style={{ fontWeight: 600 }} /></span>}
        <span style={{ width: 200 }}><TextIn value={(doc.labels || {})[pj] || ""} label="Nom du projet" placeholder="Nom du projet" disabled={!canEdit} onSave={v => onMeta("labels", pj, String(v || "").trim() || null)} style={{ fontWeight: 500 }} /></span>
        <span style={{ width: 170 }}><TextIn value={(doc.owners || {})[pj] || ""} label="Responsable du projet" placeholder="Responsable…" disabled={!canEdit} onSave={v => onMeta("owners", pj, String(v || "").trim() || null)} /></span>
        <datalist id="ci-owners">{owners.map(o => <option key={o} value={o} />)}</datalist>
        <label style={{ ...small, display: "inline-flex", alignItems: "center", gap: 4 }}>Montant du projet<span style={{ width: 110 }}><TextIn money value={tot} label="Montant du projet en euros" placeholder={eur(g.total) || "0 €"} disabled={!canEdit} onSave={v => onMeta("totals", pj, v > 0 ? v : null)} /></span></label>
        <label style={{ ...small, display: "inline-flex", alignItems: "center", gap: 4 }} title="Tous les jalons de ce PJ sont gérés par la BU EPC"><input type="checkbox" checked={allEpc} disabled={!canEdit} onChange={e => onEpc(pj, e.target.checked)} />PJ géré par EPC</label>
        <span style={{ flex: 1 }} />
        <span style={small}>{g.n} jalon{g.n > 1 ? "s" : ""} · {g.paidN} payé{g.paidN > 1 ? "s" : ""}{hiddenPaid ? " (" + hiddenPaid + " masqué" + (hiddenPaid > 1 ? "s" : "") + ")" : ""}</span>
        {tot && Math.abs(gap) > 0.5 && <span style={{ ...small, color: T.red500, fontWeight: 600 }}>{gap > 0 ? eur(gap) + " à répartir" : "dépasse de " + eur(-gap)}</span>}
        <span title={"Encaissé " + pp + " %, facturé " + fp + " %"} style={{ width: 110, height: 8, borderRadius: 4, background: T.ink100, display: "flex", overflow: "hidden" }}><i style={{ width: pp + "%", background: stageSoft().finProd.solid }} /><i style={{ width: fp + "%", background: stageSoft().production.solid }} /></span>
        <span style={small}>Encaissé <b style={{ color: T.ink900, fontWeight: 600 }}>{eur(g.paid)}</b> sur <b style={{ color: T.ink900, fontWeight: 600 }}>{eur(mine)}</b>{g.epc ? " (+ " + eur(g.epc) + " EPC)" : ""}</span>
        {g.next && <span style={small}>Prochain encaissement <b style={{ color: T.ink900, fontWeight: 600 }}>{fdt(g.next)}</b></span>}
        {canEdit && <button type="button" onClick={() => onAdd(pj)} style={{ ...btn("ghost", "sm") }}>＋ Ajouter un jalon</button>}
      </div>
    </td>
  </tr>;
}

const COLS = [["jalon", "Jalon"], ["montant", "Montant", 1], ["pct", "%", 1], ["epc", "EPC"], ["produit", "Produit"], ["factInit", "Facture"], ["delai", "Délai", 1], ["encInit", "Encaissement"], ["factPrevue", "Facture"], ["encPrevue", "Encaissement"], ["factReelle", "Facture émise"], ["encReelle", "Paiement client"], ["statut", "Statut"], ["note", "Commentaire"], ["del", ""]];
const SORT = { jalon: r => (r.jalon || "").toLowerCase(), montant: r => Number(r.montant) || 0, pct: r => Number(r.montant) || 0, factInit: r => r.factInit || "", delai: r => r.delai == null ? -1 : r.delai, encInit: r => r.encInit || "", factPrevue: r => r.factPrevue || "", encPrevue: r => r.encPrevue || "", factReelle: r => r.factReelle || "", encReelle: r => r.encReelle || "", statut: r => STATUS_KEYS.indexOf(r._k), note: r => r.note || "" };

function Kpis({ k }) {
  const box = (l, v, n, c) => <div style={{ ...card(), padding: "16px 18px", minWidth: 0 }}><div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, marginTop: 6, color: c || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>{n}</div></div>;
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
    {box("Encaissé", eur(k.paid), k.paidN + " jalon" + (k.paidN > 1 ? "s" : "") + " payé" + (k.paidN > 1 ? "s" : ""), T.emerald600)}
    {box("Facturé, en attente", eur(k.inv), <>{k.invN} facture{k.invN > 1 ? "s" : ""}{k.lateN ? <> · <b style={{ color: T.red500, fontWeight: 600 }}>{eur(k.late)} en retard</b></> : null}</>)}
    {box("À facturer sous 30 jours", eur(k.bill30), k.bill30N + " jalon" + (k.bill30N > 1 ? "s" : ""))}
    {box("Reste à encaisser", eur(k.rest), "tous jalons non payés, hors EPC")}
  </div>;
}
function Todo({ rows, today, onGo, onPlanned }) {
  const [view, setViewS] = useState(() => ls("aview") || "all"), [hz, setHzS] = useState(() => ls("horizon") || 15);
  const setView = v => { setViewS(v); ls("aview", v); }, setHz = v => { setHzS(v); ls("horizon", v); };
  const all = alertItems(rows, hz, today), it = all.filter(x => view === "all" || (view === "bill" ? x.kind === "bill" : x.kind !== "bill"));
  const sum = f => all.filter(f).reduce((s, x) => s + (Number(x.r.montant) || 0), 0);
  const KIND = { bill: ["Facture", "tobill"], pay: ["Paiement", "invoiced"], late: ["Retard", "late"] };
  return <section aria-label="À traiter" style={{ ...card(), padding: "16px 18px" }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
      <h2 style={{ margin: 0, fontFamily: T.font, fontSize: FZ.md, fontWeight: 600 }}>À traiter <span style={{ color: T.ink500, fontWeight: 500, fontSize: FZ.sm }}>{it.length ? it.length + " point" + (it.length > 1 ? "s" : "") : ""}</span></h2>
      <Segmented label="Vue" value={view} onChange={setView} options={[["all", "Tout"], ["bill", "À facturer"], ["pay", "À encaisser"]]} />
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Prévenir</span>
      <Segmented label="Délai d'alerte" value={hz} onChange={setHz} options={[[7, "7 j"], [15, "15 j"], [30, "30 j"], ["m0", "Mois en cours"], ["m1", "Mois prochain"]]} />
      {onPlanned && <button type="button" onClick={onPlanned} style={{ ...btn("sec", "sm") }}>Prévu jusqu'à fin 2026</button>}
    </div>
    {!it.length ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Rien à signaler sur cette période</div> : <>
      <div style={{ display: "flex", gap: 18, fontSize: FZ.sm, color: T.ink700, marginBottom: 8 }}><span>À facturer <b style={{ fontWeight: 600 }}>{eur(sum(x => x.kind === "bill"))}</b></span><span>À encaisser <b style={{ fontWeight: 600 }}>{eur(sum(x => x.kind !== "bill"))}</b></span></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(360px,1fr))", gap: "4px 18px" }}>
        {it.slice(0, 15).map((x, i) => <button key={x.r.id + i} type="button" className="e-hov" onClick={() => onGo(x.r.id)} style={{ border: "none", background: "transparent", cursor: "pointer", textAlign: "left", display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "8px 10px", borderRadius: 10, minHeight: 44, fontFamily: T.font, color: T.ink900 }}>
          <PjPlate pj={x.r.pj} /><span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}><b style={{ fontWeight: 500, fontSize: FZ.sm, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.r.jalon || "Jalon sans nom"}</b><span style={{ fontSize: FZ.xs, color: x.bad ? T.red500 : T.ink500 }}>{x.txt}</span></span>
          <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><span style={pillStyle(KIND[x.kind][1])}>{KIND[x.kind][0]}</span><b style={{ fontWeight: 600, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums" }}>{eur(x.r.montant)}</b></span>
        </button>)}
      </div>
      {it.length > 15 && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>+ {it.length - 15} autres dans le tableau ci-dessous</div>}
    </>}
  </section>;
}

// ── la page ────────────────────────────────────────────────────────────────────────────────────
async function writeDoc(body, by) {
  const err = validateCashin(body); if (err) throw new Error(err);
  if (JSON.stringify(body).length > CASHIN_MAX_BYTES) throw new Error("document trop gros");
  await setDoc(CASHIN_DOC_REF(), { ...body, updatedBy: by || "" });
}
export function CashBoard({ authorName, focus, canEdit = true, saveDoc, toolbar, onPlanned }) {
  useCashin();
  const server = getCashinDoc(), today = todayISO();
  const [doc, setDocS] = useState(() => (server ? { rows: server.rows || [], labels: server.labels || {}, totals: server.totals || {}, owners: server.owners || {} } : null));
  const [state, setState] = useState("ok"), dirty = useRef(false), timer = useRef(null), docRef = useRef(doc), lastProd = useRef(null);
  docRef.current = doc;
  // relecture du serveur quand rien n'attend d'être enregistré ici
  useEffect(() => { if (!server || dirty.current) return; setDocS({ rows: server.rows || [], labels: server.labels || {}, totals: server.totals || {}, owners: server.owners || {} }); }, [server]);
  const flush = useCallback(async () => {
    const d = docRef.current; if (!d) return;
    setState("saving");
    const body = { ...d, updatedAt: new Date().toISOString() };
    try {
      if (saveDoc) await saveDoc(body); else await writeDoc(body, authorName);
      dirty.current = docRef.current !== d; setState(dirty.current ? "dirty" : "ok");
      const items = produitItems(body), key = JSON.stringify(items);
      if (!saveDoc && key !== lastProd.current) { lastProd.current = key; setDoc(CASHIN_PRODUIT_REF(), { items, at: new Date().toISOString(), by: authorName || "" }).catch(() => { lastProd.current = null; }); }
      if (dirty.current) timer.current = setTimeout(flush, 400);
    } catch (e) { setState("error"); notify("Enregistrement impossible : " + (e && e.code === "permission-denied" ? "il faut le niveau « Modifier » sur Finance" : (e && e.message) || e), "error"); }
  }, [saveDoc, authorName]);
  useEffect(() => () => { clearTimeout(timer.current); if (dirty.current) flush(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = (next, msg, undo) => {
    setDocS(next); docRef.current = next; dirty.current = true; setState("dirty");
    clearTimeout(timer.current); timer.current = setTimeout(flush, 600);
    if (msg) notify(msg, "ok", undo ? { label: "Annuler", onClick: () => commit(undo) } : undefined);
  };

  const [tab, setTabS] = useState(() => ls("tab") || "jalons"), setTab = t => { setTabS(t); ls("tab", t); };
  const [q, setQ] = useState(""), [fSt, setFSt] = useState("all"), [owner, setOwner] = useState("all");
  const [hidePaid, setHidePaidS] = useState(() => ls("hidepaid") !== false), [hideEpc, setHideEpcS] = useState(() => !!ls("hideepc")), [dm, setDmS] = useState(() => ls("dmode") || "day");
  const [fitRef, fitH] = useFitHeight({ min: 320 }); // v601 : le tableau descend jusqu’au bas de la fenêtre
  const [collapsed, setCollapsed] = useState({}), [sort, setSort] = useState({ col: null, dir: 1 }), [open, setOpen] = useState(null), [flash, setFlash] = useState(null), [pop, setPop] = useState(null);
  const setHidePaid = v => { setHidePaidS(v); ls("hidepaid", v); }, setHideEpc = v => { setHideEpcS(v); ls("hideepc", v); }, setDm = v => { setDmS(v); ls("dmode", v); };

  const rows = useMemo(() => (doc ? doc.rows.map(r => ({ ...r, _k: statusOfK(r, today) })) : []), [doc, today]);
  const owners = useMemo(() => [...new Set(Object.values((doc && doc.owners) || {}).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")), [doc]);
  const go = useCallback(id => {
    const r = docRef.current && docRef.current.rows.find(x => x.id === id); if (!r) return;
    setTab("jalons"); setFSt("all"); setQ(""); setOwner("all"); setCollapsed(c => ({ ...c, [r.pj]: false }));
    if (statusOfK(r, today) === "paid") setHidePaid(false);
    setFlash(id); setTimeout(() => { const el = document.getElementById("ci-row-" + id); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60); setTimeout(() => setFlash(null), 2400);
  }, [today]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (focus && focus.pj) { setTab("jalons"); setQ(focus.pj); } }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!doc) return <div style={{ ...card(), padding: 24, color: T.ink500, fontSize: FZ.sm }}>Chargement des jalons…</div>;
  const onEdit = (id, f, v) => { const { rows: nr, msg } = editRow(doc.rows, id, f, v, today); commit({ ...doc, rows: nr }, msg); };
  const onDelete = id => { const r = doc.rows.find(x => x.id === id); commit({ ...doc, rows: doc.rows.filter(x => x.id !== id) }, "Jalon supprimé : " + (r && r.jalon ? r.jalon : r.pj), doc); };
  const onMeta = (k, pj, v) => { const m = { ...(doc[k] || {}) }; if (v == null) delete m[pj]; else m[pj] = v; commit({ ...doc, [k]: m }); };
  const onRename = (from, to) => { const res = renamePj(doc, from, to); if (!res) return; if (res.error) { notify(res.error, "error"); return; } commit(res.doc, "PJ renommé en " + String(to).trim(), doc); };
  const onEpc = (pj, v) => commit({ ...doc, rows: doc.rows.map(r => (r.pj === pj ? { ...r, epc: v } : r)) }, v ? pj + " : tous les jalons passent en EPC" : pj + " : jalons réintégrés dans le suivi", doc);
  const onAdd = pj => { const { rows: nr, id } = addRowTo(doc.rows, pj); commit({ ...doc, rows: nr }, "Jalon ajouté à " + pj + " : donnez-lui un nom, un montant et ses dates"); setCollapsed(c => ({ ...c, [pj]: false })); setTimeout(() => { const el = document.querySelector("#ci-row-" + id + " input"); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } }, 80); };
  const onAddPj = () => { const { rows: nr } = addPj(doc.rows); commit({ ...doc, rows: nr }, "PJ ajouté : tapez son vrai numéro à la place de « PJ??? »"); setTab("jalons"); setFSt("all"); setQ(""); };

  // filtres
  const ql = q.trim().toLowerCase(), epcOnly = {};
  if (hideEpc) { const t = {}; rows.forEach(r => { t[r.pj] = (t[r.pj] || 0) + (r.epc ? 0 : 1); }); Object.keys(t).forEach(p => { if (!t[p]) epcOnly[p] = 1; }); }
  const vis = rows.filter(r => {
    if (fSt !== "all" && r._k !== fSt) return false;
    if (fSt === "all" && hidePaid && !ql && r._k === "paid") return false;
    if (hideEpc && epcOnly[r.pj]) return false;
    if (owner !== "all" && (owner === "none" ? !!(doc.owners || {})[r.pj] : (doc.owners || {})[r.pj] !== owner)) return false;
    if (ql && !(r.pj + " " + (r.jalon || "") + " " + (r.ref || "") + " " + (r.note || "") + " " + ((doc.labels || {})[r.pj] || "")).toLowerCase().includes(ql)) return false;
    return true;
  });
  const cnt = { all: rows.length }; STATUS_KEYS.forEach(k => { cnt[k] = rows.filter(r => r._k === k).length; });
  const sorter = sort.col && SORT[sort.col] ? (a, b) => { const x = SORT[sort.col](a), y = SORT[sort.col](b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; } : null;
  const th = (c, i) => { const [k, l, num] = c, gsL = [5, 8, 10, 12].includes(i), on = sort.col === k, can = !!SORT[k];
    return <th key={k} scope="col" aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : undefined} style={{ position: "sticky", top: 28, zIndex: i === 0 ? 4 : 3, ...(i === 0 ? { left: 0 } : {}), background: T.card, fontFamily: T.font, fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: num ? "right" : "left", padding: "0 8px", height: 32, whiteSpace: "nowrap", borderBottom: "1px solid " + T.line, borderLeft: gsL ? "1px solid " + T.line : undefined }}>
      {can ? <button type="button" onClick={() => setSort(s => (s.col !== k ? { col: k, dir: 1 } : s.dir > 0 ? { col: k, dir: -1 } : { col: null, dir: 1 }))} style={{ border: "none", background: "transparent", cursor: "pointer", font: "inherit", color: on ? T.ink900 : "inherit", fontWeight: on ? 600 : 500, padding: 0 }}>{l} <span aria-hidden="true" style={{ opacity: on ? 1 : .5 }}>{on ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button> : l}</th>; };
  const grp = (l, span, first) => <th colSpan={span} style={{ position: "sticky", top: 0, zIndex: first ? 4 : 3, ...(first ? { left: 0 } : {}), background: T.card, height: 28, fontSize: 12, fontWeight: 600, color: T.ink700, textAlign: "left", padding: "0 8px", borderBottom: "1px solid " + T.line, borderLeft: first ? undefined : "1px solid " + T.line }}>{l}</th>;
  const sel = { border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, borderRadius: 8, minHeight: 30, padding: "0 8px", fontFamily: T.font, fontSize: FZ.xs };
  const chk = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink700, minHeight: 28, cursor: "pointer" };
  const openRow = open && doc.rows.find(r => r.id === open);
  const pjs = pjList(rows);
  const saveTxt = { ok: "Enregistré", dirty: "Modifié", saving: "Enregistrement…", error: "Échec de l’enregistrement" }[state];

  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
      <Tabs label="Tableau complet" value={tab} onChange={setTab} style={{ flex: 1, minWidth: 280 }} tabs={[{ id: "jalons", label: "Jalons", badge: rows.length }, { id: "mois", label: "Cash par mois" }, { id: "projets", label: "Projets" }, { id: "ecarts", label: "Écarts" }]} />
      <span role="status" style={{ fontSize: FZ.xs, color: state === "error" ? T.red500 : T.ink500, minHeight: 28, display: "inline-flex", alignItems: "center" }}>{saveTxt}</span>
      {toolbar}
    </div>
    {tab === "jalons" && <>
      <Kpis k={boardKpis(doc.rows, today)} />
      <Todo rows={doc.rows} today={today} onGo={go} onPlanned={onPlanned} />
      <section aria-label="Jalons" style={{ ...card(), minWidth: 0 }}>
        <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "14px 18px", borderBottom: "1px solid " + T.line }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid " + T.fieldLine, borderRadius: 8, padding: "0 10px", minHeight: 30, background: T.card, minWidth: 220 }}><NavIcon name="search" size={14} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ, un jalon, une facture" aria-label="Rechercher" style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900 }} /></label>
          {[["all", "Tous"], ["tobill", "À facturer"], ["invoiced", "Facture émise"], ["late", "En retard"], ["future", "À venir"], ["paid", "Payé"]].map(([k, l]) => <Chip key={k} on={fSt === k} onClick={() => setFSt(k)} count={cnt[k]}>{l}</Chip>)}
          <span style={{ flex: 1 }} />
          <select aria-label="Responsable" value={owner} onChange={e => setOwner(e.target.value)} style={sel}><option value="all">Tous les responsables</option>{owners.map(o => <option key={o} value={o}>{o}</option>)}<option value="none">Sans responsable</option></select>
          <label style={chk}><input type="checkbox" checked={hidePaid} onChange={e => setHidePaid(e.target.checked)} />Masquer les payés</label>
          <label style={chk}><input type="checkbox" checked={hideEpc} onChange={e => setHideEpc(e.target.checked)} />Masquer les PJ tout EPC</label>
          <Segmented label="Affichage des dates" value={dm} onChange={setDm} options={[["day", "Jour"], ["week", "Semaine"], ["month", "Mois"]]} />
          <button type="button" onClick={() => import("../cashinExport").then(m => m.exportCashin(doc, today)).catch(e => notify("Export impossible : " + (e && e.message), "error"))} style={{ ...btn("sec", "sm") }}>Export Excel</button>
          {canEdit && <button type="button" onClick={onAddPj} style={{ ...btn("pri", "sm") }}>＋ Ajouter un PJ</button>}
        </div>
        <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || 560, minWidth: 0 }}>
          {!vis.length ? <div style={{ padding: "36px 18px", textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>{rows.length ? "Aucun jalon ne correspond : modifiez la recherche ou le filtre de statut" : "Aucun jalon pour l’instant : ajoutez un PJ, puis ses jalons"}</div> :
          <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontFamily: T.font }}>
            <thead>
              <tr>{grp("Montant et statut", 5, true)}{grp("Dates initiales", 3)}{grp("Dates prévues", 2)}{grp("Dates réelles", 2)}{grp("", 3)}</tr>
              <tr>{COLS.map(th)}</tr>
            </thead>
            <tbody>
              {pjs.map(pj => {
                const all = rows.filter(r => r.pj === pj); let list = vis.filter(r => r.pj === pj); if (!list.length) return null;
                if (sorter) list = [...list].sort(sorter);
                const hiddenPaid = fSt === "all" && hidePaid && !ql ? all.filter(r => r._k === "paid").length : 0;
                return <React.Fragment key={pj}>
                  <GroupHead pj={pj} doc={doc} today={today} canEdit={canEdit} collapsed={!!collapsed[pj]} onToggle={() => setCollapsed(c => ({ ...c, [pj]: !c[pj] }))} onRename={onRename} onMeta={onMeta} onEpc={onEpc} onAdd={onAdd} hiddenPaid={hiddenPaid} owners={owners} />
                  {!collapsed[pj] && list.map(r => <Row key={r.id} r={r} doc={doc} dm={dm} today={today} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} onOpen={setOpen} flash={flash === r.id} />)}
                </React.Fragment>;
              })}
            </tbody>
          </table>}
        </div>
        <div style={{ padding: "10px 18px", fontSize: FZ.xs, color: T.ink500, display: "flex", gap: 18, flexWrap: "wrap" }}>
          {[["over", "Date dépassée"], ["urgent", "Sous 7 jours"], ["soon", "Sous 14 jours"]].map(([a, l]) => <span key={a} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 3, ...alertStyle(a) }} />{l}</span>)}
          <span>Encaissement initial = facture initiale + délai</span><span>Commentaire : écarts, causes du retard, changer de PJ</span>
        </div>
      </section>
    </>}
    {tab === "mois" && <CashMois doc={doc} today={today} onList={(title, list) => setPop({ title, list })} />}
    {tab === "projets" && <CashProjets doc={doc} today={today} onPj={pj => { setTab("jalons"); setFSt("all"); setQ(pj); }} />}
    {tab === "ecarts" && <CashEcarts doc={doc} today={today} onList={(title, list, fn) => setPop({ title, list, fn })} />}
    {openRow && <JalonDialog r={openRow} doc={doc} today={today} canEdit={canEdit} onEdit={onEdit} onClose={() => setOpen(null)} />}
    {pop && <Pop title={pop.title} sub={pop.list.length + " jalon" + (pop.list.length > 1 ? "s" : "")} onClose={() => setPop(null)} width={920}><JalonList list={pop.list} doc={doc} today={today} fn={pop.fn} onGo={id => { setPop(null); go(id); }} /></Pop>}
  </div>;
}
