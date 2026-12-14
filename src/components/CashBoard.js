// v605 (maquette maquettes-design/v610-finance-tableau.html validée : « code moi la première version ») — Finance › Tableau complet
// en page du site, à la place de l'artefact public/cashin.html affiché dans un cadre. Mêmes données (planning/cashin : rows, labels,
// totals, owners), mêmes règles (cashinModel / cashBoardModel).
// Écriture : copie locale modifiée puis enregistrée 600 ms après la dernière saisie (setDoc du document entier, comme l'artefact),
// validée (validateCashin, taille) ; les jalons Produit sont recopiés pour l'accueil du responsable produit.
// v607 (maquette v612 « Finance, pilotage » validée : « code la V612 ») : onglets Vue d'ensemble, Jalons, Cash par mois, Délais de
// paiement, Écarts, Projets ; tableau des jalons en lecture, modifiable sur place (dates, délai, montant d'un clic), statut changé par
// un petit menu (StatusMenu), colonne « Échéance », délai de paiement du client dans l'en-tête de chaque PJ, fiche du jalon au centre.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { setDoc } from "firebase/firestore";
import { T, FZ, btn, stageSoft } from "../theme";
import { useCashin } from "../useCashin";
import { getCashinDoc, todayISO, diffDays, statusOf, billDue, addDays } from "../cashinLink";
import { groupStats, ECARTS, ensureIds } from "../cashinModel";
import { CASHIN_DOC_REF, CASHIN_MAX_BYTES, validateCashin, CASHIN_PRODUIT_REF, produitItems } from "../cashinData";
import { editRow, addRowTo, addPj, renamePj, pjList, pctOf, ST_LABEL, STATUS_KEYS, CAUSES, lateToExplain, causesShort, dueInfo, clientDelay, quickAction } from "../cashBoardModel";
import { Tabs, Chip, PjPlate, notify, NavIcon } from "./SharedUI";
import { eur, fdt } from "../cashBoardUi";
import { CashProjets, CashEcarts, JalonList, Pop } from "./CashBoardTabs";
import { Kpis6, StatusPill, StatusMenu, VueEnsemble, CashMoisGrid, Delais, GapPill, CC, toneInk, card } from "./CashBoardViews";
import { AF } from "../autoFocusOk";
import { MoreMenu } from "./MoreMenu";
import { useIsPhone } from "../useIsPhone";

const parseEur = s => { const t = String(s == null ? "" : s).replace(/[\s  €]/g, "").replace(",", "."); if (!t) return null; const n = Number(t); return isNaN(n) ? null : Math.round(n * 100) / 100; }; // v795 : au centime
const ls = (k, v) => { try { if (v === undefined) { const x = localStorage.getItem("enogia_ci_" + k); return x == null ? null : JSON.parse(x); } localStorage.setItem("enogia_ci_" + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } return null; };
const inp = () => ({ border: "1px solid transparent", background: "transparent", borderRadius: 6, padding: "4px 6px", width: "100%", minWidth: 0, boxSizing: "border-box", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" });
const small = () => ({ display: "block", fontSize: 12, color: T.ink500, marginTop: 1, whiteSpace: "nowrap" });
const statusOfK = (r, today) => statusOf(r, today).k;
// v609 : copie locale du document, chaque jalon avec un identifiant propre (ensureIds), enregistré à la prochaine modification
const fromServer = s => { const f = ensureIds(s.rows || []); return { rows: f.rows, labels: s.labels || {}, totals: s.totals || {}, owners: s.owners || {}, _fixed: f.fixed }; };

// ── cellules modifiables : la valeur part au départ du champ (ou Entrée) ──────────────────────────
function TextIn({ value, onSave, label, style, placeholder, disabled, money, inputMode }) {
  const shown = money ? eur(value) : value == null ? "" : String(value);
  const [v, setV] = useState(shown), [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setV(shown); }, [shown, focus]);
  const done = () => { setFocus(false); const out = money ? parseEur(v) : v; if ((money ? out : String(out)) !== (money ? (value == null ? null : Number(value)) : shown)) onSave(out); };
  return <input className="e-ci-in" aria-label={label} value={focus && money ? String(v).replace(/[\s  €]/g, "") : v} placeholder={placeholder} disabled={disabled} inputMode={inputMode}
    onFocus={() => setFocus(true)} onChange={e => setV(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setV(shown); setFocus(false); e.currentTarget.blur(); } }}
    style={{ ...inp(), ...(money ? { textAlign: "right" } : {}), ...style }} />;
}
// Date lue comme du texte ; un clic la rend modifiable sur place (enregistrée au départ du champ ou à Entrée)
function DateCell({ v, label, planned, canEdit, onSave, strong }) {
  const [ed, setEd] = useState(false);
  if (ed) return <input type="date" className="e-ci-in" autoFocus={AF} aria-label={label} defaultValue={v || ""}
    onBlur={e => { setEd(false); const n = e.target.value || null; if (n !== (v || null)) onSave(n); }}
    onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = v || ""; e.currentTarget.blur(); } }}
    style={{ border: "1px solid " + T.fieldLine, borderRadius: 6, minHeight: 28, padding: "0 6px", background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, width: 136 }} />;
  const txt = v ? fdt(v) : canEdit ? "ajouter" : "—";
  const look = { fontFamily: T.font, fontSize: FZ.sm, fontWeight: strong && v ? 500 : 400, color: v ? (planned ? T.ink700 : T.ink900) : T.ink500, fontVariantNumeric: "tabular-nums" };
  if (!canEdit) return <span style={look}>{txt}{planned && v ? <span style={{ fontSize: 12, color: T.ink500 }}> {planned}</span> : null}</span>;
  return <button type="button" className="e-hov" onClick={() => setEd(true)} title={"Modifier : " + label} aria-label={label + " : " + (v ? fdt(v) : "à saisir") + ", modifier"}
    style={{ ...look, border: "none", background: "transparent", cursor: "text", borderRadius: 6, padding: "2px 5px", margin: "-2px -5px", minHeight: 24 }}>{txt}{planned && v ? <span style={{ fontSize: 12, color: T.ink500 }}> {planned}</span> : null}</button>;
}

// ── fiche d'un jalon, au centre : parcours, montant, dates, options, écarts, causes, commentaire ──────
function JalonDialog({ r, doc, onEdit, onDelete, onClose, onNav, hasPrev, hasNext, today, canEdit, onMenu }) {
  const [note, setNote] = useState(r.note || ""), [moving, setMoving] = useState(false);
  const k = statusOfK(r, today), u = dueInfo(r, today), C = CC();
  const list = r.causes || [], late = lateToExplain(r, today), tot = list.reduce((s, x) => s + (Number(x.d) || 0), 0);
  const saveNote = () => { if ((note || "").trim() !== (r.note || "")) onEdit(r.id, "note", note); };
  const close = () => { saveNote(); onClose(); };
  const nav = d => { saveNote(); onNav(d); };
  const fmt = n => (n == null ? "–" : n > 0 ? "+" + n + " j" : n < 0 ? "−" + Math.abs(n) + " j" : "0 j");
  const fld = { border: "1px solid " + T.fieldLine, borderRadius: 8, minHeight: 32, padding: "0 8px", background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, width: "100%", boxSizing: "border-box" };
  const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, color: T.ink500, fontWeight: 500, minWidth: 0 };
  const h4 = { margin: "0 0 6px", fontSize: FZ.xs, fontWeight: 600, color: T.ink500 };
  const dIn = (f, l) => <label style={lab}>{l}<input type="date" value={r[f] || ""} disabled={!canEdit} onChange={e => onEdit(r.id, f, e.target.value || null)} style={fld} /></label>;
  const chk = (f, l, t) => <div style={{ minHeight: 30 }}><Chip toggle on={!!r[f]} disabled={!canEdit} title={t} onClick={() => onEdit(r.id, f, !r[f])}>{l}</Chip></div>; // v775 : interrupteur
  const steps = [["Facture initiale", r.factInit, null, C.init], [r.factReelle ? "Facture émise" : "Facture prévue", r.factReelle || r.factPrevue, r.factInit && (r.factReelle || r.factPrevue) ? diffDays(r.factInit, r.factReelle || r.factPrevue) : null, C.inv],
    ["Échéance" + (r.delai != null ? " (+" + r.delai + " j)" : ""), r.encPrevue, r.encInit && r.encPrevue ? diffDays(r.encInit, r.encPrevue) : null, k === "late" ? T.redFill : C.fc],
    [r.encReelle ? "Payé" : "Paiement", r.encReelle, r.encReelle && r.encPrevue ? diffDays(r.encPrevue, r.encReelle) : null, r.encReelle ? C.paid : T.ink100]];
  const sum = (doc.rows || []).filter(x => x.pj === r.pj).length;
  return <Pop title={r.jalon || "Jalon sans nom"} sub={<><PjPlate pj={r.pj} /> {(doc.labels || {})[r.pj] || ""}{(doc.owners || {})[r.pj] ? " · " + doc.owners[r.pj] : ""} · {eur(r.montant)}</>} onClose={close} width={880}
    actions={<><button type="button" onClick={() => nav(-1)} disabled={!hasPrev} title={hasPrev ? "Jalon précédent" : "Premier jalon de la liste"} aria-label="Jalon précédent" style={{ ...btn("ghost", "sm"), minWidth: 32 }}>◀</button><button type="button" onClick={() => nav(1)} disabled={!hasNext} title={hasNext ? "Jalon suivant" : "Dernier jalon de la liste"} aria-label="Jalon suivant" style={{ ...btn("ghost", "sm"), minWidth: 32 }}>▶</button>
      {canEdit && <MoreMenu label="Autres actions sur ce jalon" items={[{ label: "Changer de PJ…", hint: "Déplacer ce jalon vers un autre PJ", onClick: () => setMoving(true) }, { label: "Supprimer le jalon", danger: true, onClick: () => onDelete(r.id) }]} />}</>}>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}><StatusPill r={r} today={today} canEdit={canEdit} onMenu={onMenu} /><span style={{ fontSize: FZ.sm, fontWeight: 600, color: toneInk(u.tone) }}>{u.text}</span>{u.sub && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{u.sub}</span>}</div>
    {k !== "epc" && <div style={{ display: "flex", gap: 6, alignItems: "stretch", marginBottom: 16, flexWrap: "wrap" }}>{steps.map((x, i) => <React.Fragment key={i}>
      <div style={{ flex: "1 1 150px", borderRadius: 12, background: T.surface, padding: "8px 10px", borderTop: "3px solid " + x[3], display: "flex", flexDirection: "column", gap: 2, fontSize: FZ.sm, minWidth: 0 }}>
        <span style={{ fontSize: 12, color: T.ink500 }}>{x[0]}</span>
        <b style={{ fontWeight: 600 }}>{x[1] ? fdt(x[1]) : k === "late" && i === 3 ? <span style={{ color: T.red500 }}>attendu depuis {statusOf(r, today).days} j</span> : "—"}</b>
        {x[2] != null && <span><GapPill n={x[2]} /></span>}</div>
      {i < 3 && <span aria-hidden="true" style={{ alignSelf: "center", color: T.ink500 }}>→</span>}</React.Fragment>)}</div>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,360px),1fr))", gap: "16px 24px" }}>
      <div><h4 style={h4}>Jalon</h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,110px),1fr))", gap: 10 }}>{/* v853 : se replie sur un téléphone (fenêtre de 391 px) */}
          <label style={lab}>Nom<TextIn value={r.jalon} label="Nom du jalon" disabled={!canEdit} onSave={v => onEdit(r.id, "jalon", v)} style={fld} /></label>
          <label style={lab}>Montant<TextIn money value={r.montant} label="Montant en euros" disabled={!canEdit} inputMode="decimal" onSave={v => onEdit(r.id, "montant", v)} style={fld} /></label>
          <label style={lab}>Délai (j)<TextIn value={r.delai} label="Délai de paiement en jours" disabled={!canEdit} inputMode="numeric" onSave={v => onEdit(r.id, "delai", v === "" ? null : v)} style={{ ...fld, textAlign: "right" }} /></label>
        </div>
        <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>{pctOf(doc, r) != null ? pctOf(doc, r).toLocaleString("fr-FR") + " % du PJ · " : ""}{sum} jalon{sum > 1 ? "s" : ""} dans {r.pj}{r.encReelle && r.montantRecu != null ? " · reçu " + eur(r.montantRecu) : ""}</div></div>
      <div><h4 style={h4}>Options</h4>
        {chk("epc", "Géré par la BU EPC", "Hors suivi des factures et encaissements")}
        {chk("produit", "Livrable du Produit", "Remonte sur l'accueil du responsable produit (ex. P&ID)")}
        {chk("payeForce", "Payé (forcé), sans montant ni date", "Le jalon sort des suivis (ex. projet EPC)")}</div>
      <div><h4 style={h4}>Facture</h4><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,130px),1fr))", gap: 10 }}>{dIn("factInit", "Initiale")}{dIn("factPrevue", "Prévue")}{dIn("factReelle", "Émise")}</div></div>
      <div><h4 style={h4}>Encaissement</h4><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,130px),1fr))", gap: 10 }}>
        <label style={lab}>Initial<input value={fdt(r.encInit) || "—"} readOnly title="Facture initiale + délai" aria-label="Encaissement initial (calculé)" style={{ ...fld, color: T.ink500, background: T.surface }} /></label>{dIn("encPrevue", "Prévu")}{dIn("encReelle", "Reçu")}</div></div>
      <div><h4 style={h4}>Écarts</h4><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: "4px 16px", fontSize: FZ.sm }}>
        {ECARTS.map(e => { const v = e.fn(r, today); return <div key={e.k} style={{ display: "flex", justifyContent: "space-between", gap: 8, color: T.ink700 }}>{e.short}<b style={{ fontWeight: 600, color: v > 0 ? T.red500 : v < 0 ? T.emerald600 : T.ink500 }}>{fmt(v)}</b></div>; })}</div></div>
      <div><h4 style={h4}>Causes du retard <span style={{ fontWeight: 500 }}>{late ? "· " + late + " j à expliquer" : "· pas de retard sur la date initiale"}</span></h4>
        {list.map((x, i) => <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
          <select aria-label="Cause du retard" value={x.c || ""} disabled={!canEdit} onChange={e => onEdit(r.id, "causes", list.map((y, j) => (j === i ? { ...y, c: e.target.value } : y)))} style={{ ...fld, flex: 1, width: "auto", minWidth: 0 }}><option value="">Choisir une cause…</option>{CAUSES.map(c => <option key={c}>{c}</option>)}</select>
          <input type="number" min="0" aria-label="Nombre de jours" value={x.d == null ? "" : x.d} disabled={!canEdit} onChange={e => onEdit(r.id, "causes", list.map((y, j) => (j === i ? { ...y, d: e.target.value === "" ? null : Number(e.target.value) } : y)))} style={{ ...fld, width: 70, textAlign: "right" }} /><span style={{ fontSize: FZ.xs, color: T.ink500 }}>j</span>
          {canEdit && <button type="button" aria-label="Retirer cette cause" onClick={() => onEdit(r.id, "causes", list.filter((y, j) => j !== i))} style={{ ...btn("ghost", "sm"), minWidth: 28 }}>✕</button>}</div>)}
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500 }}>
          {canEdit && <button type="button" onClick={() => onEdit(r.id, "causes", [...list, { c: "", d: null }])} style={{ ...btn("sec", "sm") }}>＋ Ajouter une cause</button>}
          {list.length > 0 && <span>Total : <b style={{ fontWeight: 600, color: T.ink900 }}>{tot} j</b>{late ? (tot === late ? " · retard entièrement expliqué" : tot < late ? " · reste " + (late - tot) + " j" : " · dépasse de " + (tot - late) + " j") : ""}</span>}</div></div>
      <label style={{ ...lab, gridColumn: "1 / -1" }}>Commentaire
        <textarea value={note} disabled={!canEdit} onChange={e => setNote(e.target.value)} onBlur={saveNote} rows={3} placeholder="Pourquoi la date a bougé, ce qui est attendu du client…" style={{ ...fld, padding: 8, minHeight: 64, resize: "vertical", fontWeight: 400 }} /></label>
    </div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 16, paddingTop: 12, borderTop: "1px solid " + T.ink100 }}>
      {canEdit && moving && <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink500 }}>Changer de PJ
        <select aria-label="Déplacer le jalon vers un autre PJ" value={r.pj} onChange={e => onEdit(r.id, "pj", e.target.value)} style={{ ...fld, width: "auto", minHeight: 28 }}>{pjList(doc.rows).map(p => <option key={p} value={p}>{p}{doc.labels && doc.labels[p] ? " · " + doc.labels[p] : ""}</option>)}</select></label>}
      <span style={{ flex: 1 }} /><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Enregistré au fil de la saisie</span>
      <button type="button" onClick={close} style={{ ...btn("pri", "sm") }}>Fermer</button>
    </div>
  </Pop>;
}

// ── ligne d'un jalon (lecture, modifiable d'un clic) ──────────────────────────────────────────────
// v611 (maquette v613, choix C : « une colonne par info ») : date, initiale et écart ont chacun leur colonne ; filets entre les groupes
// Facture | Délai | Encaissement | Où on en est ; le commentaire passe sous le nom du jalon ; la ligne survolée se surligne
const GROUP_START = { factD: 1, delai: 1, encD: 1, due: 1 };
function Row({ r, doc, today, canEdit, onEdit, onOpen, onMenu, hot }) {
  const k = r._k, u = dueInfo(r, today), pc = pctOf(doc, r), ed = (f, v) => onEdit(r.id, f, v);
  const td = { padding: "5px 10px", borderBottom: "1px solid " + T.ink100, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", verticalAlign: "middle", color: k === "paid" ? T.ink500 : T.ink900, whiteSpace: "nowrap" };
  const gs = { ...td, borderLeft: "1px solid " + T.line }, dim = { ...td, color: T.ink500 };
  const gap = (a, b) => (a && b ? diffDays(a, b) : null), cm = (causesShort(r) ? "[" + causesShort(r) + "] " : "") + (r.note || "");
  const gapCell = n => (n == null ? <span style={{ color: T.ink300 }}>—</span> : n === 0 ? <span style={{ fontSize: 12, color: T.ink500 }}>0 j</span> : <GapPill n={n} />);
  const dot = k === "late" ? [T.redFill, "Paiement en retard"] : hot ? [T.amber500, "À traiter cette semaine"] : null;
  return <tr id={"ci-row-" + r.id} className="enogia-kpi-row e-act-scope">
    <td style={{ ...td, minWidth: 220, maxWidth: 320, whiteSpace: "normal" }}><span style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <i title={dot ? dot[1] : undefined} aria-label={dot ? dot[1] : undefined} style={{ width: 8, height: 8, borderRadius: "50%", background: dot ? dot[0] : "transparent", flex: "none" }} />
      <button type="button" onClick={() => onOpen(r.id)} title="Ouvrir la fiche du jalon" style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 500, color: "inherit", textAlign: "left" }}>{r.jalon || "Jalon sans nom"}</button>
      {r.produit && <span title="Livrable du Produit" style={{ fontSize: 12, fontWeight: 600, color: T.ink500, border: "1px solid " + T.line, borderRadius: 4, padding: "0 4px" }}>Produit</span>}</span>
      {cm ? <button type="button" onClick={() => onOpen(r.id)} title={cm} style={{ display: "block", border: "none", background: "transparent", cursor: "pointer", padding: "0 0 0 14px", fontFamily: T.font, fontSize: 12, color: T.ink500, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "left" }}>{cm}</button> : null}</td>
    <td style={{ ...td, textAlign: "right" }} title={pc == null ? undefined : pc.toLocaleString("fr-FR") + " % du PJ"}><TextIn money value={r.montant} label="Montant en euros" placeholder="0 €" inputMode="decimal" disabled={!canEdit} onSave={v => ed("montant", v)} style={{ width: 112, fontWeight: 500, color: "inherit" }} />
      {r.encReelle && r.montantRecu != null ? <span style={small()}>reçu {eur(r.montantRecu)}</span> : null}</td>
    {k === "epc" ? <td colSpan={8} style={{ ...gs, color: T.ink500, fontSize: FZ.xs }}>Jalon géré par la BU EPC : hors suivi des factures et encaissements</td> : <>
      <td style={gs}>{r.factReelle ? <DateCell v={r.factReelle} label="Facture émise" canEdit={canEdit} strong onSave={v => ed("factReelle", v)} /> : <DateCell v={r.factPrevue} label="Facture prévue" planned="prévue" canEdit={canEdit} onSave={v => ed("factPrevue", v)} />}</td>
      <td style={dim}>{r.factInit ? fdt(r.factInit) : "—"}</td>
      <td style={{ ...td, textAlign: "right" }}>{gapCell(gap(r.factInit, r.factReelle || r.factPrevue))}</td>
      <td style={{ ...gs, textAlign: "right" }}><TextIn value={r.delai == null ? "" : r.delai} label="Délai de paiement en jours" placeholder="j" inputMode="numeric" disabled={!canEdit} onSave={v => ed("delai", v === "" ? null : v)} style={{ width: 48, textAlign: "right", color: "inherit" }} /></td>
      <td style={gs}>{r.encReelle ? <DateCell v={r.encReelle} label="Paiement reçu" canEdit={canEdit} strong onSave={v => ed("encReelle", v)} /> : <DateCell v={r.encPrevue} label="Encaissement prévu" planned="prévu" canEdit={canEdit} onSave={v => ed("encPrevue", v)} />}</td>
      <td style={dim}>{r.encInit ? fdt(r.encInit) : "—"}</td>
      <td style={{ ...td, textAlign: "right" }}>{gapCell(gap(r.encInit, r.encReelle || r.encPrevue))}</td>
      <td style={gs} title={u.sub || undefined}><span style={{ fontSize: FZ.xs, fontWeight: 600, color: toneInk(u.tone) }}>{u.text}</span></td></>}
    <td style={td}><StatusPill r={r} today={today} canEdit={canEdit} onMenu={onMenu} /></td>
    <td style={{ ...td, textAlign: "right" }}><button type="button" onClick={() => onOpen(r.id)} aria-label={"Ouvrir la fiche de " + (r.jalon || "ce jalon")} title="Ouvrir la fiche du jalon" className="e-hov e-act" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", width: 28, height: 28, borderRadius: 6 }}>⋯</button></td>
  </tr>;
}

// ── en-tête d'un PJ : numéro, projet, responsable, montant, EPC, frise des jalons, délai du client, avancement ────
// v845 (maquette v845-telephone-lot7, « Go, lot 7 ») : au téléphone, un jalon = une carte rangée sous son PJ (encaissé sur total) ;
// toucher la carte ouvre la fiche du jalon, le statut garde son menu
function JalonCards({ pjs, vis, rows, doc, today, canEdit, onOpen, onMenu, hot }) {
  const lab = { display: "block", fontSize: 12, color: T.ink500 };
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 12px 4px" }}>{pjs.map(pj => { const l = vis.filter(r => r.pj === pj); if (!l.length) return null;
    const all = rows.filter(r => r.pj === pj && !r.epc), tot = all.reduce((a, r) => a + (Number(r.montant) || 0), 0), got = all.filter(r => r._k === "paid").reduce((a, r) => a + (Number(r.montantRecu != null ? r.montantRecu : r.montant) || 0), 0);
    return <section key={pj} aria-label={pj} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "6px 2px 0" }}><PjPlate pj={pj} /><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{(doc.labels || {})[pj] || ""}</b>
        <span style={{ width: "100%", fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{eur(got)} encaissé sur {eur(tot)}{tot ? " · " + Math.round(got / tot * 100) + " %" : ""}</span></div>
      {l.map(r => { const u = dueInfo(r, today), dot = r._k === "late" ? T.redFill : hot(r) ? T.amber500 : null;
        return <div key={r.id} style={{ background: T.surfaceAlt, borderRadius: 12, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
          <button type="button" onClick={() => onOpen(r.id)} aria-label={"Ouvrir la fiche de " + (r.jalon || "ce jalon")} style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "baseline", minHeight: 24, gap: 8 }}>
            {dot && <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: dot, flex: "none" }} />}
            <b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: r._k === "paid" ? T.ink500 : T.ink900 }}>{r.jalon || "Jalon sans nom"}</b>
            <span style={{ fontFamily: T.fontDisplay, fontSize: 17, fontWeight: 500, fontVariantNumeric: "tabular-nums", color: T.ink900 }}>{eur(r.montant)}</span></button>
          {r._k === "epc" ? <span style={{ fontSize: 12, color: T.ink500 }}>Jalon géré par la BU EPC</span> : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 13, color: T.ink900 }}>
            <span><span style={lab}>Facture</span>{r.factReelle ? fdt(r.factReelle) : r.factPrevue ? fdt(r.factPrevue) + " prévue" : "—"}</span>
            <span><span style={lab}>Encaissement</span>{r.encReelle ? fdt(r.encReelle) + " reçu" : r.encPrevue ? fdt(r.encPrevue) + " prévu" : "—"}</span></div>}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><StatusPill r={r} today={today} canEdit={canEdit} onMenu={onMenu} />
            {u.text ? <span style={{ fontSize: 12, fontWeight: 600, color: toneInk(u.tone) }}>{u.text}</span> : null}</div>
        </div>; })}
    </section>; })}</div>;
}

// v847 (maquette v845-telephone-lot7) : au téléphone, les filtres des jalons dans une feuille qui monte du bas (comme la Liste, V839)
function JalonFilterSheet({ open, onClose, flt, setFlt, count, owner, setOwner, owners, hideEpc, setHideEpc, n, onReset }) {
  useEffect(() => {
    if (!open) return undefined;
    const key = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- onClose change à chaque rendu
  if (!open) return null;
  const lab = { fontSize: FZ.xs, color: T.ink500, margin: "14px 0 6px", display: "block" }, sel = { width: "100%", minHeight: 44, fontSize: 16, borderRadius: 10, border: "1px solid " + T.line, background: T.card, color: T.ink900, padding: "0 10px", fontFamily: T.font };
  return createPortal(<div className="e-pn-layer">
    <div className="e-pn-dim" aria-hidden="true" onClick={onClose} />
    <div className="e-pn-sheet" role="dialog" aria-modal="true" aria-label="Filtres des jalons" style={{ background: T.card, color: T.ink900, fontFamily: T.font }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <b style={{ fontSize: 16, fontWeight: 600 }}>Filtres</b>
        <button type="button" className="e-pn-close" onClick={onClose} aria-label="Fermer les filtres" style={{ color: T.ink700 }}><NavIcon name="close" size={20} /></button>
      </div>
      <div className="e-pn-list">
        <span style={lab}>Jalons</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{FILTERS.map(([k, l]) => <Chip key={k} on={flt === k} onClick={() => setFlt(k)} count={count(k)} style={{ minHeight: 36 }}>{l}</Chip>)}</div>
        <label style={lab} htmlFor="e-cb-owner">Responsable</label>
        <select id="e-cb-owner" className="e-sel" value={owner} onChange={e => setOwner(e.target.value)} style={sel}><option value="all">Tous les responsables</option>{owners.map(o => <option key={o} value={o}>{o}</option>)}<option value="none">Sans responsable</option></select>
        <div style={{ marginTop: 14 }}><Chip toggle on={hideEpc} onClick={() => setHideEpc(!hideEpc)}>Masquer les PJ tout EPC</Chip></div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center" }}>
        <button type="button" onClick={onReset} style={{ ...btn("ghost", "sm"), minHeight: 44 }}>Tout effacer</button>
        <button type="button" onClick={onClose} style={{ ...btn("pri", "md"), flex: 1, minHeight: 48, justifyContent: "center" }}>Voir {n} jalon{n > 1 ? "s" : ""}</button>
      </div>
    </div>
  </div>, document.body);
}

function Frise({ all, today }) {
  const C = CC(), pts = all.filter(r => r.encReelle || r.encPrevue).map(r => ({ r, d: r.encReelle || r.encPrevue, k: statusOfK(r, today) }));
  if (!pts.length) return <span style={{ width: 180 }} />;
  const ds = [...pts.map(p => p.d), today].sort(), lo = addDays(ds[0], -10), hi = addDays(ds[ds.length - 1], 10), span = Math.max(1, diffDays(lo, hi)), pos = d => diffDays(lo, d) / span * 100;
  const col = { paid: C.paid, late: T.redFill, invoiced: C.inv, tobill: C.fc, future: C.init };
  return <span role="img" aria-label={"Frise des encaissements : " + pts.map(p => (p.r.jalon || "jalon") + " " + fdt(p.d)).join(", ")} style={{ position: "relative", width: 180, height: 22, flex: "none" }}>
    <i style={{ position: "absolute", left: 0, right: 0, top: 10, height: 2, background: T.line }} />
    <i title={"Aujourd'hui"} style={{ position: "absolute", left: pos(today) + "%", top: 2, bottom: 2, width: 1, background: T.ink900 }} />
    {pts.map(p => <i key={p.r.id} title={(p.r.jalon || "Jalon") + " · " + eur(p.r.montant) + " · " + fdt(p.d) + " · " + ST_LABEL[p.k]} style={{ position: "absolute", left: pos(p.d) + "%", top: 11, width: 11, height: 11, margin: "-5px 0 0 -5px", borderRadius: "50%", border: "2px solid " + T.surface, background: col[p.k] || C.init }} />)}
  </span>;
}
function GroupHead({ pj, doc, today, canEdit, collapsed, onToggle, onRename, onMeta, onEpc, onAdd, hidden, owners }) {
  const all = doc.rows.filter(r => r.pj === pj), g = groupStats(all, today), mine = g.total - g.epc, S = stageSoft();
  const pp = mine ? Math.round(g.paid / mine * 100) : 0, fp = mine ? Math.round(g.inv / mine * 100) : 0, tot = doc.totals && doc.totals[pj] > 0 ? doc.totals[pj] : null, gap = tot ? tot - g.total : 0;
  const allEpc = all.length > 0 && all.every(r => r.epc), cd = clientDelay(doc.rows, pj);
  const sm = { fontSize: FZ.xs, color: T.ink500 }, b = { color: T.ink900, fontWeight: 600 };
  return <tr className="ci-quiet e-act-scope" style={{ "--ci-line": T.fieldLine }}>
    <td colSpan={12} style={{ background: T.surface, borderBottom: "1px solid " + T.line, padding: "8px 10px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={(collapsed ? "Déplier " : "Replier ") + pj} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, width: 24, height: 24, borderRadius: 6 }}>{collapsed ? "▸" : "▾"}</button>
        {!canEdit && <PjPlate pj={pj} />}
        {canEdit && <span style={{ width: 104 }}><TextIn value={pj} label="Numéro du PJ" onSave={v => onRename(pj, v)} style={{ fontWeight: 600 }} /></span>}
        <span style={{ width: 170 }}><TextIn value={(doc.labels || {})[pj] || ""} label="Nom du projet" placeholder="Nom du projet" disabled={!canEdit} onSave={v => onMeta("labels", pj, String(v || "").trim() || null)} style={{ fontWeight: 500 }} /></span>
        <span style={{ width: 130 }}><TextIn value={(doc.owners || {})[pj] || ""} label="Responsable du projet" placeholder="Responsable…" disabled={!canEdit} onSave={v => onMeta("owners", pj, String(v || "").trim() || null)} /></span>
        <datalist id="ci-owners">{owners.map(o => <option key={o} value={o} />)}</datalist>
        <Frise all={all} today={today} />
        <span style={{ ...sm, minWidth: 150 }}>{cd ? <>Paie en <b style={{ ...b, color: cd.ctr != null && cd.avg > cd.ctr + 5 ? T.red500 : T.ink900 }}>{cd.avg} j</b> en moyenne<br />{cd.ctr != null ? "contrat " + cd.ctr + " j · " : ""}{cd.n} paiement{cd.n > 1 ? "s" : ""}</> : "Pas encore de paiement"}</span>
        <span style={{ flex: 1 }} />
        <span title={hidden > 0 ? hidden + " jalon" + (hidden > 1 ? "s" : "") + " hors filtre" : undefined} style={{ ...sm, textAlign: "right" }}>Encaissé <b style={b}>{eur(g.paid)}</b> sur <b style={b}>{eur(mine)}</b> · {pp} %{g.epc ? " (+ " + eur(g.epc) + " EPC)" : ""}
          <span title={"Encaissé " + pp + " %, facturé " + fp + " %"} style={{ display: "flex", width: 150, height: 5, borderRadius: 3, background: T.ink100, overflow: "hidden", margin: "4px 0 0 auto" }}><i style={{ width: pp + "%", background: S.finProd.solid }} /><i style={{ width: fp + "%", background: S.production.solid }} /></span></span>
        <label title="Montant du projet (sinon somme des jalons)" style={{ ...sm, display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 104 }}><TextIn money value={tot} label="Montant du projet en euros" placeholder={eur(g.total) || "0 €"} disabled={!canEdit} onSave={v => onMeta("totals", pj, v > 0 ? v : null)} /></span></label>
        <span className={allEpc ? undefined : "e-act"}><Chip toggle on={allEpc} disabled={!canEdit} title="Tous les jalons de ce PJ sont gérés par la BU EPC" onClick={() => onEpc(pj, !allEpc)}>EPC</Chip></span>
        {tot && Math.abs(gap) > 0.5 && <span style={{ ...sm, color: T.red500, fontWeight: 600 }}>{gap > 0 ? eur(gap) + " à répartir" : "dépasse de " + eur(-gap)}</span>}
        
        {canEdit && <button type="button" onClick={() => onAdd(pj)} title={"Ajouter un jalon à " + pj} className="e-act" style={{ ...btn("ghost", "sm") }}>＋ Jalon</button>}
      </div>
    </td>
  </tr>;
}

const COLS = [["jalon", "Jalon"], ["montant", "Montant", 1], ["factD", "Date"], ["factI", "Initiale"], ["factG", "Écart", 1], ["delai", "Jours", 1], ["encD", "Date"], ["encI", "Initial"], ["encG", "Écart", 1], ["due", "Échéance"], ["statut", "Statut"], ["open", ""]];
const GROUPS = [["Jalon et montant", 2], ["Facture", 3, 1], ["Délai", 1, 1], ["Encaissement", 3, 1], ["Où on en est", 2, 1]];
const gapOf = (a, b) => (a && b ? diffDays(a, b) : -99999);
const SORT = { jalon: r => (r.jalon || "").toLowerCase(), montant: r => Number(r.montant) || 0, factD: r => r.factReelle || r.factPrevue || "9", factI: r => r.factInit || "9", factG: r => gapOf(r.factInit, r.factReelle || r.factPrevue), delai: r => (r.delai == null ? -1 : r.delai), encD: r => r.encReelle || r.encPrevue || "9", encI: r => r.encInit || "9", encG: r => gapOf(r.encInit, r.encReelle || r.encPrevue), due: r => -r._w, statut: r => STATUS_KEYS.indexOf(r._k) };
const FILTERS = [["todo", "À traiter cette semaine"], ["late", "Paiements en retard"], ["tobill", "À facturer"], ["open", "Non payés"], ["paid", "Payés"], ["all", "Tous"]];

// ── la page ────────────────────────────────────────────────────────────────────────────────────
async function writeDoc(body, by) {
  const err = validateCashin(body); if (err) throw new Error(err);
  if (JSON.stringify(body).length > CASHIN_MAX_BYTES) throw new Error("document trop gros");
  await setDoc(CASHIN_DOC_REF(), { ...body, updatedBy: by || "" });
}
export function CashBoard({ authorName, focus, canEdit = true, saveDoc, toolbar, onPlanned }) {
  useCashin();
  const server = getCashinDoc(), today = todayISO();
  const [doc, setDocS] = useState(() => (server ? fromServer(server) : null));
  const [state, setState] = useState("ok"), dirty = useRef(false), timer = useRef(null), docRef = useRef(doc), lastProd = useRef(null);
  docRef.current = doc;
  // relecture du serveur quand rien n'attend d'être enregistré ici
  useEffect(() => { if (!server || dirty.current) return; setDocS(fromServer(server)); }, [server]);
  const flush = useCallback(async () => {
    const d = docRef.current; if (!d) return;
    setState("saving");
    const { _fixed, ...rest } = d, body = { ...rest, updatedAt: new Date().toISOString() };
    try {
      if (saveDoc) await saveDoc(body); else await writeDoc(body, authorName);
      dirty.current = docRef.current !== d; setState(dirty.current ? "dirty" : "ok");
      const items = produitItems(body), key = JSON.stringify(items);
      if (!saveDoc && key !== lastProd.current) { lastProd.current = key; setDoc(CASHIN_PRODUIT_REF(), { items, at: new Date().toISOString(), by: authorName || "" }).catch(() => { lastProd.current = null; }); }
      if (dirty.current) timer.current = setTimeout(flush, 400);
    } catch (e) { setState("error"); notify("Enregistrement impossible : " + (e && e.code === "permission-denied" ? "il faut le niveau « Modifier » sur Finance" : (e && e.message) || e), "error"); }
  }, [saveDoc, authorName]);
  useEffect(() => () => { clearTimeout(timer.current); if (dirty.current) flush(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- au démontage seulement : envoie ce qui reste à enregistrer
  const commit = (next, msg, undo) => {
    setDocS(next); docRef.current = next; dirty.current = true; setState("dirty");
    clearTimeout(timer.current); timer.current = setTimeout(flush, 600);
    if (msg) notify(msg, "ok", undo ? { label: "Annuler", onClick: () => commit(undo) } : undefined);
  };

  const [tab, setTabS] = useState(() => ls("tab2") || "vue"), setTab = t => { setTabS(t); ls("tab2", t); };
  const [q, setQ] = useState(""), [flt, setFltS] = useState(() => ls("flt") || "open"), [owner, setOwner] = useState("all"), [mmode, setMmodeS] = useState(() => ls("mmode") || "enc");
  const [hideEpc, setHideEpcS] = useState(() => !!ls("hideepc"));
  const [collapsed, setCollapsed] = useState({}), [sort, setSort] = useState({ col: null, dir: 1 }), [open, setOpen] = useState(null), [pop, setPop] = useState(null), [menu, setMenu] = useState(null);
  const setFlt = v => { setFltS(v); ls("flt", v); }, setHideEpc = v => { setHideEpcS(v); ls("hideepc", v); }, setMmode = v => { setMmodeS(v); ls("mmode", v); };
  const closeMenu = useCallback(() => setMenu(null), []);
  const onMenu = useCallback((id, el) => setMenu(m => (m && m.id === id ? null : { id, el })), []);

  const phone = useIsPhone(), [sheet, setSheet] = useState(false);
  const rows = useMemo(() => (doc ? doc.rows.map(r => ({ ...r, _k: statusOfK(r, today), _w: dueInfo(r, today).w })) : []), [doc, today]);
  const owners = useMemo(() => [...new Set(Object.values((doc && doc.owners) || {}).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")), [doc]);
  useEffect(() => { if (focus && focus.pj) { setTab("jalons"); setFlt("all"); setQ(focus.pj); } }, [focus]);

  if (!doc) return <div style={{ ...card(), padding: 24, color: T.ink500, fontSize: FZ.sm }}>Chargement des jalons…</div>;
  const onEdit = (id, f, v) => { const { rows: nr, msg } = editRow(doc.rows, id, f, v, today); commit({ ...doc, rows: nr }, msg); };
  const onDelete = id => { const r = doc.rows.find(x => x.id === id); setOpen(null); commit({ ...doc, rows: doc.rows.filter(x => x.id !== id) }, "Jalon supprimé : " + (r && r.jalon ? r.jalon : r.pj), doc); };
  const onMeta = (k, pj, v) => { const m = { ...(doc[k] || {}) }; if (v == null) delete m[pj]; else m[pj] = v; commit({ ...doc, [k]: m }); };
  const onRename = (from, to) => { const res = renamePj(doc, from, to); if (!res) return; if (res.error) { notify(res.error, "error"); return; } commit(res.doc, "PJ renommé en " + String(to).trim(), doc); };
  const onEpc = (pj, v) => commit({ ...doc, rows: doc.rows.map(r => (r.pj === pj ? { ...r, epc: v } : r)) }, v ? pj + " : tous les jalons passent en EPC" : pj + " : jalons réintégrés dans le suivi", doc);
  const onAdd = pj => { const { rows: nr, id } = addRowTo(doc.rows, pj); commit({ ...doc, rows: nr }, "Jalon ajouté à " + pj + " : donnez-lui un nom, un montant et ses dates"); setCollapsed(c => ({ ...c, [pj]: false })); setFlt("all"); setOpen(id); };
  const onAddPj = () => { const { rows: nr } = addPj(doc.rows); commit({ ...doc, rows: nr }, "PJ ajouté : tapez son vrai numéro à la place de « PJ??? »"); setTab("jalons"); setFlt("all"); setQ(""); };
  const onAct = (act, date) => { const id = menu && menu.id; setMenu(null); if (!id) return; const { rows: nr, msg } = quickAction(doc.rows, id, act, date, today); if (nr !== doc.rows) commit({ ...doc, rows: nr }, msg, doc); };
  const onOpen = id => { setMenu(null); setOpen(id); };

  // filtres
  const wEnd = addDays(today, 6 - ((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7));
  const hot = r => { if (r._k === "late" || r._k === "tobill") return true; if (r._k === "invoiced") return !!r.encPrevue && r.encPrevue <= wEnd; if (r._k === "future") { const bd = billDue(r); return !!bd && bd <= wEnd; } return false; };
  const FT = { todo: hot, late: r => r._k === "late", tobill: r => r._k === "tobill", open: r => r._k !== "paid", paid: r => r._k === "paid", all: () => true };
  const ql = q.trim().toLowerCase(), epcOnly = {};
  if (hideEpc) { const t = {}; rows.forEach(r => { t[r.pj] = (t[r.pj] || 0) + (r.epc ? 0 : 1); }); Object.keys(t).forEach(p => { if (!t[p]) epcOnly[p] = 1; }); }
  const base = r => !(hideEpc && epcOnly[r.pj]) && !(owner !== "all" && (owner === "none" ? !!(doc.owners || {})[r.pj] : (doc.owners || {})[r.pj] !== owner)) && !(ql && !(r.pj + " " + (r.jalon || "") + " " + (r.ref || "") + " " + (r.note || "") + " " + ((doc.labels || {})[r.pj] || "")).toLowerCase().includes(ql));
  const vis = rows.filter(r => base(r) && (FT[flt] || FT.open)(r));
  const sorter = sort.col && SORT[sort.col] ? (a, b) => { const x = SORT[sort.col](a), y = SORT[sort.col](b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; } : null;
  const th = c => { const [k, l, num] = c, on = sort.col === k, can = !!SORT[k];
    return <th key={k} scope="col" aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : undefined} style={{ position: "sticky", top: 26, zIndex: 3, borderLeft: GROUP_START[k] ? "1px solid " + T.line : undefined, background: T.card, fontFamily: T.font, fontSize: 12, fontWeight: 500, color: T.ink500, textAlign: num ? "right" : "left", padding: "0 10px", height: 34, whiteSpace: "nowrap", borderBottom: "1px solid " + T.line }}>
      {can ? <button type="button" onClick={() => setSort(s => (s.col !== k ? { col: k, dir: 1 } : s.dir > 0 ? { col: k, dir: -1 } : { col: null, dir: 1 }))} style={{ border: "none", background: "transparent", cursor: "pointer", font: "inherit", color: on ? T.ink900 : "inherit", fontWeight: on ? 600 : 500, padding: 0 }}>{l} <span aria-hidden="true" style={{ opacity: on ? 1 : .5 }}>{on ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button> : l}</th>; };
  const sel = { border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, borderRadius: 8, minHeight: 30, padding: "0 8px", fontFamily: T.font, fontSize: FZ.xs };
  const pjs = pjList(rows), order = [];
  pjs.forEach(pj => { if (collapsed[pj]) return; let l = vis.filter(r => r.pj === pj); if (sorter) l = [...l].sort(sorter); order.push(...l.map(r => r.id)); });
  const openRow = open && doc.rows.find(r => r.id === open), oi = order.indexOf(open);
  const menuRow = menu && doc.rows.find(r => r.id === menu.id);
  const saveTxt = { ok: "Enregistré", dirty: "Modifié", saving: "Enregistrement…", error: "Échec de l’enregistrement" }[state];
  const sumVis = vis.reduce((s, r) => s + (Number(r.montant) || 0), 0), nLate = rows.filter(r => r._k === "late").length;
  const goTab = t => { setTab(t); if (t === "jalons") setFlt("todo"); };
  const list = (title, l, fn) => setPop({ title, list: l, fn });

  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
      <Tabs label="Tableau complet" value={tab} onChange={setTab} style={{ flex: 1, minWidth: 280 }} tabs={[{ id: "vue", label: "Vue d'ensemble" }, { id: "jalons", label: "Jalons", badge: rows.length }, { id: "mois", label: "Cash par mois" }, { id: "delais", label: "Délais de paiement", badge: nLate || undefined }, { id: "ecarts", label: "Écarts" }, { id: "projets", label: "Projets" }]} />
      <span role="status" style={{ fontSize: FZ.xs, color: state === "error" ? T.red500 : T.ink500, minHeight: 28, display: "inline-flex", alignItems: "center" }}>{saveTxt}</span>
      {toolbar}
      <button type="button" onClick={() => import("../cashinExport").then(m => m.exportCashin(doc, today)).catch(e => notify("Export impossible : " + (e && e.message), "error"))} style={{ ...btn("sec", "sm") }}>Export Excel</button>
      {canEdit && <button type="button" onClick={onAddPj} style={{ ...btn("pri", "sm") }}>＋ Ajouter un PJ</button>}
    </div>
    {doc._fixed > 0 && <div role="note" style={{ ...card(), padding: "12px 16px", fontSize: FZ.sm, color: T.ink900, borderLeft: "4px solid " + T.amber500 }}><b style={{ fontWeight: 600 }}>{doc._fixed} jalon{doc._fixed > 1 ? "s" : ""} sans identifiant propre</b> (absent ou partagé avec un autre jalon) : une action « payé » pouvait toucher plusieurs jalons à la fois. Chacun a maintenant le sien, enregistré à la prochaine modification. Si des jalons sont passés « Payé » par erreur, ils ont souvent la même date de paiement : filtre « Payés » de l'onglet Jalons, tri par Encaissement.</div>}
    {(tab === "vue" || tab === "mois") && <Kpis6 rows={doc.rows} today={today} onGo={goTab} />}
    {tab === "vue" && <VueEnsemble rows={doc.rows} doc={doc} today={today} canEdit={canEdit} onMenu={onMenu} onOpen={onOpen} onList={list} onPlanned={onPlanned} />}
    {tab === "jalons" && <section aria-label="Jalons" style={{ ...card(), minWidth: 0 }}>
      <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "12px 16px", borderBottom: "1px solid " + T.line }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid " + T.fieldLine, borderRadius: 8, padding: "0 10px", minHeight: 30, background: T.card, minWidth: 220 }}><NavIcon name="search" size={14} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="PJ, projet, jalon, commentaire" aria-label="Rechercher" style={{ alignSelf: "stretch", border: "none", outline: "none", background: "transparent", width: "100%", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900 }} /></label>
        {phone ? <>{["open", "late", "tobill", "all"].concat(["open", "late", "tobill", "all"].includes(flt) ? [] : [flt]).map(k => <Chip key={k} on={flt === k} onClick={() => setFlt(k)} count={rows.filter(r => base(r) && FT[k](r)).length}>{(FILTERS.find(f => f[0] === k) || [])[1]}</Chip>)}
          <button type="button" onClick={() => setSheet(true)} style={{ ...btn("sec", "sm"), minHeight: 36 }}>Filtres{(owner !== "all") + !!hideEpc ? " · " + ((owner !== "all") + !!hideEpc) : ""}</button>
          <JalonFilterSheet open={sheet} onClose={() => setSheet(false)} flt={flt} setFlt={setFlt} count={k => rows.filter(r => base(r) && FT[k](r)).length} owner={owner} setOwner={setOwner} owners={owners} hideEpc={hideEpc} setHideEpc={setHideEpc} n={vis.length} onReset={() => { setFlt("open"); setOwner("all"); setHideEpc(false); setQ(""); }} /></>
        : FILTERS.map(([k, l]) => <Chip key={k} on={flt === k} onClick={() => setFlt(k)} count={rows.filter(r => base(r) && FT[k](r)).length}>{l}</Chip>)}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{vis.length} jalon{vis.length > 1 ? "s" : ""} · <b style={{ color: T.ink900, fontWeight: 600 }}>{eur(sumVis)}</b></span>
        {!phone && <select aria-label="Responsable" value={owner} onChange={e => setOwner(e.target.value)} style={sel}><option value="all">Tous les responsables</option>{owners.map(o => <option key={o} value={o}>{o}</option>)}<option value="none">Sans responsable</option></select>}
        {!phone && <Chip toggle on={hideEpc} onClick={() => setHideEpc(!hideEpc)}>Masquer les PJ tout EPC</Chip>}
      </div>
      {phone ? (vis.length ? <JalonCards pjs={pjs} vis={vis} rows={rows} doc={doc} today={today} canEdit={canEdit} onOpen={onOpen} onMenu={onMenu} hot={hot} />
        : <div style={{ padding: "36px 18px", textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>{rows.length ? "Rien avec ce filtre : choisissez « Tous » ou modifiez la recherche" : "Aucun jalon pour l’instant : ajoutez un PJ, puis ses jalons"}</div>) :
      <div style={{ overflowX: "auto", minWidth: 0 }}>{/* v606 : pas de hauteur imposée, toute la page défile */}
        {!vis.length ? <div style={{ padding: "36px 18px", textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>{rows.length ? "Rien avec ce filtre : choisissez « Tous » ou modifiez la recherche" : "Aucun jalon pour l’instant : ajoutez un PJ, puis ses jalons"}</div> :
        <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", minWidth: 1240, fontFamily: T.font }}>
          <thead><tr>{GROUPS.map(([l, n, sep]) => <th key={l} colSpan={n} scope="colgroup" style={{ position: "sticky", top: 0, zIndex: 3, background: T.card, fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink700, textAlign: "left", padding: "0 10px", height: 26, whiteSpace: "nowrap", borderBottom: "1px solid " + T.line, borderLeft: sep ? "1px solid " + T.line : undefined }}>{l}</th>)}<th aria-label="Actions" style={{ position: "sticky", top: 0, zIndex: 3, background: T.card, borderBottom: "1px solid " + T.line }} /></tr>
            <tr>{COLS.map(th)}</tr></thead>
          <tbody>
            {pjs.map(pj => {
              let l = vis.filter(r => r.pj === pj); if (!l.length) return null;
              if (sorter) l = [...l].sort(sorter);
              const hidden = rows.filter(r => r.pj === pj).length - l.length;
              return <React.Fragment key={pj}>
                <GroupHead pj={pj} doc={doc} today={today} canEdit={canEdit} collapsed={!!collapsed[pj]} onToggle={() => setCollapsed(c => ({ ...c, [pj]: !c[pj] }))} onRename={onRename} onMeta={onMeta} onEpc={onEpc} onAdd={onAdd} hidden={hidden} owners={owners} />
                {!collapsed[pj] && l.map(r => <Row key={r.id} r={r} doc={doc} today={today} canEdit={canEdit} onEdit={onEdit} onOpen={onOpen} onMenu={onMenu} hot={hot(r)} />)}
              </React.Fragment>;
            })}
          </tbody>
        </table>}
      </div>}
      {!phone && <div style={{ padding: "10px 16px", fontSize: FZ.xs, color: T.ink500, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: "50%", background: T.redFill }} />Paiement en retard</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: "50%", background: T.amber500 }} />À traiter cette semaine</span>
        <span>Un clic sur une date, le délai ou le montant pour le modifier · un clic sur le statut pour le changer · commentaire sous le nom du jalon</span>
        <span>Écart = date réelle ou prévue − date initiale ; initial = facture initiale + délai</span>
        <span>En-tête du PJ : délai moyen entre facture émise et paiement reçu</span>
      </div>}
    </section>}
    {tab === "mois" && <CashMoisGrid rows={doc.rows} doc={doc} today={today} mode={mmode} setMode={setMmode} onList={list} />}
    {tab === "delais" && <Delais rows={doc.rows} doc={doc} today={today} canEdit={canEdit} onMenu={onMenu} onOpen={onOpen} />}
    {tab === "projets" && <CashProjets doc={doc} today={today} onPj={pj => { setTab("jalons"); setFlt("all"); setQ(pj); }} />}
    {tab === "ecarts" && <CashEcarts doc={doc} today={today} onList={list} />}
    {openRow && <JalonDialog key={openRow.id} r={openRow} doc={doc} today={today} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} onMenu={onMenu} onClose={() => setOpen(null)}
      hasPrev={oi > 0} hasNext={oi >= 0 && oi < order.length - 1} onNav={d => { const id = order[oi + d]; if (id) setOpen(id); }} />}
    {menuRow && <StatusMenu key={menuRow.id} r={menuRow} anchor={menu.el} today={today} onAct={onAct} onOpen={onOpen} onClose={closeMenu} />}
    {pop && <Pop title={pop.title} sub={pop.list.length + " jalon" + (pop.list.length > 1 ? "s" : "")} onClose={() => setPop(null)} width={1280}><JalonList list={pop.list} doc={doc} today={today} fn={pop.fn} onGo={id => { setPop(null); setOpen(id); }} /></Pop>}
  </div>;
}
