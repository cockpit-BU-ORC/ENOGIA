// v529 (maquette v528-livrables-produit.html validée) : Projets › Livrables produit — les livrables que les chefs de projet demandent au
// Produit. « Demander un livrable » ouvre une fenêtre (PJ, livrable, date de demande, deadline, précision) ; le Produit
// v588 : date de demande choisie (aujourd'hui proposé) et case « Pas encore demandé » pour noter un livrable à demander au prochain point
// (onglet « À demander ») ; dans la fenêtre du livrable, la date de demande et (tant qu'elle manque) la deadline se corrigent.
// annonce une date, qui peut changer chaque semaine : les dates d'avant restent (barrées) et chaque changement demande un commentaire
// (historique dans la fenêtre du livrable, clic sur la ligne ; v531 : pop-up plutôt que panneau à droite). « Livré » : case à cocher, avec l'écart entre la livraison et la 1ʳᵉ date annoncée.
// Données : planning/livrables (src/livrables.js, crochet useLivrables). Les fiches projet reprennent les livrables de leur PJ.
import React, { useMemo, useState } from "react";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { createPortal } from "react-dom";
import { T, btn, glassPanel, inkOn } from "../theme";
import { PjPlate, getPjMeta } from "../pjMeta";
import { tableTd, SortTh, useSort, Segmented, notify, HowTo } from "./SharedUI";
import { useIsPhone } from "../useIsPhone";
import { KpiRow, CAT_COLORS } from "./ManagerParts";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { useUnsavedGuard } from "../unsavedGuard";
import { sortOpts } from "../launchFab";
import { pjBase, livItems, histOf, annonceOf, reportsOf, deadlineGap, livEcart, livStats, isAsked } from "../livrables";
import { dateWords } from "../dateWords"; // v772

const todayIso = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => dateWords(iso && String(iso).slice(0, 10)); // v772 : en mots
const fdy = fd;
const uid = () => "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const inp = () => ({ borderRadius: 10, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, padding: "8px 10px", font: "inherit", fontSize: 14, boxSizing: "border-box", width: "100%", minHeight: 36 });
const lab = () => ({ display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 600, color: T.ink700 });
function Gap({ d, ok = "dans les temps" }) {
  if (d == null) return <span style={{ color: T.ink500 }}>—</span>;
  if (d <= 0) return <span style={{ color: T.emerald600, fontWeight: 600 }}>{d === 0 ? ok : ok + " · " + d + " j"}</span>;
  return <span style={{ color: T.red600, fontWeight: 600 }}>+{d} j</span>;
}
function Ecart({ d }) {
  if (d == null) return <span style={{ color: T.ink500 }}>—</span>;
  return <span style={{ color: d > 0 ? T.red600 : T.emerald600, fontWeight: 600 }}>{d > 0 ? "+" : d < 0 ? "−" : ""}{Math.abs(d)} j</span>;
}
// la date annoncée, avec les précédentes barrées
function Annonces({ l }) {
  const h = histOf(l);
  if (!h.length) return <span style={{ color: T.ink500 }}>pas encore annoncée</span>;
  return <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5, flexWrap: "wrap" }}>{h.slice(0, -1).slice(-2).map((x, i) => <s key={i} style={{ color: T.ink500 }}>{fd(x.d)}</s>)}
    <b style={{ fontWeight: 600 }}>{fd(h[h.length - 1].d)}</b>{h.length > 1 && <small style={{ color: T.ink500 }}>{reportsOf(l)} report{reportsOf(l) > 1 ? "s" : ""}</small>}</span>;
}
function Veil({ onClose, children, side, wide, label }) {
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1200, background: side ? "transparent" : "rgba(8,12,28,.28)", backdropFilter: side ? "none" : "blur(4px)", WebkitBackdropFilter: side ? "none" : "blur(4px)", display: "flex", alignItems: side ? "stretch" : "center", justifyContent: side ? "flex-end" : "center", padding: side ? 0 : 12 }}>
    <div role="dialog" aria-modal="true" aria-label={label} style={{ ...glassPanel(), border: "none", borderRadius: side ? "20px 0 0 20px" : 20, boxShadow: T.shadowLg, width: side ? "min(440px, 100vw)" : wide ? "min(680px, 100%)" : "min(560px, 100%)", maxHeight: side ? "100dvh" : "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>{children}</div>
  </div>, document.body);
}

// nom du projet d'un PJ ou d'un projet multi-ORC (PJ482 → nom de PJ482-1)
export const pjNameOf = (rows, pj) => { const r = (rows || []).find(x => x.pj === pj) || (rows || []).find(x => pjBase(x.pj) === pj); return r ? getPjMeta(r.pj, r).nomProjet || r.nom || "" : ""; };
function PjCell({ l, rows }) {
  const n = pjNameOf(rows, l.pj);
  return <span style={{ display: "inline-flex", flexDirection: "column", gap: 2, minWidth: 0 }}><PjPlate pj={l.pj} />{n && <small style={{ color: T.ink500, fontSize: 12, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n}</small>}</span>;
}

// ── « Demander un livrable » ─────────────────────────────────────────────────────────────────────
// v531 : on choisit le projet (PJ482 = toutes ses machines) ; « Uniquement pour une machine » permet de viser PJ482-2 seul.
// Toujours pour le pôle Produit : plus de champ « pour qui ».
function AskDialog({ rows, me, onSave, onClose }) {
  const [base, setBase] = useState(""), [q, setQ] = useState(""), [one, setOne] = useState(false), [mach, setMach] = useState(""), [nom, setNom] = useState(""), [deadline, setDeadline] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [later, setLater] = useState(false), [dem, setDem] = useState(todayIso());
  useUnsavedGuard(!!(nom.trim() || note.trim()));
  const groups = useMemo(() => { const m = new Map(); rows.filter(r => r.etat !== "SHIPPED").forEach(r => { const b = pjBase(r.pj); if (!m.has(b)) m.set(b, []); m.get(b).push(r.pj); }); return m; }, [rows]);
  const opts = sortOpts([...groups.keys()].map(b => { const n = groups.get(b).length; return b + " · " + pjNameOf(rows, b) + (n > 1 ? " · " + n + " machines" : ""); })).map(l => [l.split(" · ")[0], l]);
  // v616 (demandé : « rechercher en tapant directement au lieu d'avoir que un menu déroulant ») : on tape le n° de PJ ou le nom du projet,
  // les suggestions se filtrent ; le projet est retenu dès que le texte correspond à une suggestion ou à un n° de PJ
  const pickQ = t => { setQ(t); const v = String(t || "").trim().toLowerCase(), hit = opts.find(([b, l]) => l.toLowerCase() === v || b.toLowerCase() === v); setMach(""); setBase(hit ? hit[0] : ""); };
  const machines = base ? sortOpts(groups.get(base) || []) : [], multi = machines.length > 1 || (machines.length === 1 && machines[0] !== base);
  const pj = one && multi ? mach : multi ? base : machines[0] || base;
  const miss = [!base && "le projet", one && multi && !mach && "la machine", !nom.trim() && "le livrable", !later && !dem && "la date de demande", !later && !deadline && "la deadline"].filter(Boolean);
  const send = async () => { if (miss.length) return; setBusy(true);
    const ok = await onSave({ id: uid(), pj, seul: !!(one && multi), nom: nom.trim(), note: note.trim(), demandeAt: later ? null : dem, par: me || "", deadline: deadline || "", hist: [], livre: false, livreAt: null });
    setBusy(false); if (ok !== false) { notify(later ? "Livrable noté, à demander : " + nom.trim() : "Demande enregistrée : " + nom.trim(), "ok"); onClose(); } };
  return <Veil onClose={onClose} label="Demander un livrable au Produit">
    <div style={{ padding: "16px 20px 6px", display: "flex", alignItems: "flex-start", gap: 10 }}><b style={{ flex: 1, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>Demander un livrable au Produit</b><button type="button" style={btn("sec", "sm")} onClick={onClose}>Fermer</button></div>
    <div style={{ padding: "8px 20px 14px", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12, overflow: "auto" }}>
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>Projet<input autoFocus={AF} list="liv-projets" value={q} onChange={e => pickQ(e.target.value)} placeholder="Tapez le n° de PJ ou le nom du projet" autoComplete="off" spellCheck={false} style={inp()} />
        <datalist id="liv-projets">{opts.map(([v, l]) => <option key={v} value={l} />)}</datalist>
        {q.trim() && !base && <span style={{ fontWeight: 500, color: T.ink500 }}>{(() => { const v = q.trim().toLowerCase(), n = opts.filter(([, l]) => l.toLowerCase().includes(v)).length; return n ? n + " projet" + (n > 1 ? "s" : "") + " : choisissez dans la liste" : "Aucun projet en cours ne correspond"; })()}</span>}
        {base && multi && <span style={{ fontWeight: 500, color: T.ink500 }}>{one ? "La demande ne vaut que pour la machine choisie" : "La demande vaut pour toutes les machines : " + machines.join(", ")}</span>}</label>
      {base && multi && <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 28 }}><input type="checkbox" checked={one} onChange={e => setOne(e.target.checked)} style={{ width: 16, height: 16 }} />Uniquement pour une machine</label>
        {one && <select value={mach} onChange={e => setMach(e.target.value)} aria-label="Machine" style={{ ...inp(), width: "auto", minWidth: 160 }}><option value="">Choisir la machine</option>{machines.map(m => <option key={m} value={m}>{m}</option>)}</select>}</div>}
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>Livrable<input value={nom} onChange={e => setNom(e.target.value)} maxLength={120} placeholder="ex. table d'échange Modbus" style={inp()} /></label>
      <label style={lab()}>Demandé le<input type="date" value={later ? "" : dem} disabled={later} title={later ? "Décochez « Pas encore demandé » pour choisir la date" : undefined} onChange={e => setDem(e.target.value)} style={{ ...inp(), background: later ? T.surface : T.card }} /></label>
      <label style={lab()}>Deadline (livrable livré){later ? " · facultative" : ""}<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} style={inp()} /></label>
      <label style={{ gridColumn: "1 / -1", display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 28 }}><input type="checkbox" checked={later} onChange={e => setLater(e.target.checked)} style={{ width: 16, height: 16 }} />Pas encore demandé : le noter pour le demander plus tard (au point de lundi, par exemple)</label>
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>Précision (facultatif)<textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} style={{ ...inp(), minHeight: 64 }} /></label>
      <p style={{ gridColumn: "1 / -1", margin: 0, fontSize: 12.5, color: T.ink500 }}>Le Produit indique la date à laquelle il livrera ; chaque nouvelle date demande un commentaire et reste dans l'historique</p>
    </div>
    <div style={{ display: "flex", gap: 8, padding: "12px 20px 16px", borderTop: "1px solid " + T.line }}><span style={{ flex: 1 }} /><button type="button" style={btn("sec", "md")} onClick={onClose}>Annuler</button>
      <button type="button" style={btn("pri", "md")} disabled={busy || miss.length > 0} title={miss.length ? "Indiquez " + miss.join(", ") : undefined} onClick={send}>{later ? "Noter le livrable" : "Enregistrer la demande"}</button></div>
  </Veil>;
}

// ── panneau d'un livrable : historique des dates, nouvelle date, livré ─────────────────────────────
function DetailPanel({ l, rows, me, onSave, onDelete, onClose }) {
  const h = histOf(l), last = annonceOf(l), t0 = todayIso();
  const [d, setD] = useState(last || ""), [why, setWhy] = useState(""), [busy, setBusy] = useState(false);
  const changed = !!d && d !== last, needWhy = changed && h.length > 0 && !why.trim();
  useUnsavedGuard(changed || !!why.trim());
  const saveDate = async () => { if (!changed || needWhy) return; setBusy(true);
    const ok = await onSave({ ...l, hist: [...h, { d, at: new Date().toISOString(), by: me || "", why: why.trim() }] }); setBusy(false);
    if (ok !== false) { notify(h.length ? "Nouvelle date annoncée : " + fd(d) : "Date annoncée : " + fd(d), "ok"); setWhy(""); } };
  const g = deadlineGap(l);
  // v588 : la date de demande se choisit (vide = à demander) ; la deadline se renseigne tant qu'elle manque ou que la demande n'est pas faite
  const [dem, setDem] = useState(l.demandeAt || ""), [dl, setDl] = useState(l.deadline || ""), dlEdit = !isAsked(l) || !l.deadline;
  const reqChanged = dem !== (l.demandeAt || "") || (dlEdit && dl !== (l.deadline || "")), reqMiss = dem && !dl ? "la deadline" : null;
  const saveReq = async () => { if (!reqChanged || reqMiss) return; setBusy(true); const ok = await onSave({ ...l, demandeAt: dem || null, deadline: dl || "" }); setBusy(false);
    if (ok !== false) notify(dem ? (isAsked(l) ? "Demande mise à jour" : "Livrable demandé le " + fd(dem)) : "Livrable remis « à demander »", "ok"); };
  return <Veil wide onClose={onClose} label={"Livrable · " + l.nom}>
    <div style={{ padding: "16px 18px 6px", display: "flex", alignItems: "flex-start", gap: 10 }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><PjPlate pj={l.pj} /><span style={{ fontSize: 13, color: T.ink700 }}>{pjNameOf(rows, l.pj)}{!l.seul && l.pj === pjBase(l.pj) && (rows || []).filter(x => pjBase(x.pj) === l.pj && x.pj !== l.pj).length > 0 ? " · toutes les machines" : l.seul ? " · cette machine seulement" : ""}</span></span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, marginTop: 6 }}>{l.nom}</b>
      <span style={{ fontSize: 12.5, color: isAsked(l) ? T.ink500 : T.amber600, fontWeight: isAsked(l) ? 400 : 600 }}>{isAsked(l) ? "Demandé le " + fdy(l.demandeAt) : "Pas encore demandé au Produit"}{l.par ? (isAsked(l) ? " par " : " · noté par ") + l.par : ""}</span></span><button type="button" style={btn("sec", "sm")} onClick={onClose}>Fermer</button></div>
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "8px 18px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div style={{ background: T.surface, borderRadius: 12, padding: "8px 10px" }}><span style={{ fontSize: 12, color: T.ink500 }}>Deadline</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{fd(l.deadline)}</b></div>
        <div style={{ background: T.surface, borderRadius: 12, padding: "8px 10px" }}><span style={{ fontSize: 12, color: T.ink500 }}>{l.livre ? "Livré le" : "Annoncé aujourd'hui"}</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{fd(l.livre ? l.livreAt : last)}</b>
          <small style={{ fontSize: 12 }}><Gap d={g} ok="à l'heure" />{g != null && g > 0 ? " sur la deadline" : ""}</small></div>
      </div>
      {l.note && <p style={{ margin: 0, fontSize: 13, color: T.ink700, background: T.surface, borderRadius: 10, padding: "8px 10px" }}>{l.note}</p>}
      {!l.livre && <div style={{ display: "flex", flexDirection: "column", gap: 8, background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px" }}>
        <b style={{ fontSize: 13, fontWeight: 600 }}>{isAsked(l) ? "Demande au Produit" : "À demander au Produit"}</b>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
          <label style={lab()}>Demandé le<input type="date" value={dem} onChange={e => setDem(e.target.value)} style={inp()} /></label>
          {dlEdit ? <label style={lab()}>Deadline (livrable livré){dem ? "" : " · facultative"}<input type="date" value={dl} onChange={e => setDl(e.target.value)} style={inp()} /></label>
            : <span style={lab()}>Deadline<span style={{ ...inp(), display: "flex", alignItems: "center", background: T.surface, fontWeight: 500 }}>{fdy(l.deadline)}</span></span>}</div>
        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {!isAsked(l) && <button type="button" style={btn("sec", "sm")} onClick={() => setDem(t0)}>Demandé aujourd'hui</button>}
          {isAsked(l) && <button type="button" style={btn("sec", "sm")} onClick={() => setDem("")} title="Le livrable repasse dans « À demander »">Pas encore demandé</button>}
          <span style={{ flex: 1 }} />
          <button type="button" style={btn("pri", "sm")} disabled={busy || !reqChanged || !!reqMiss} title={!reqChanged ? "Rien n'a changé" : reqMiss ? "Indiquez " + reqMiss : undefined} onClick={saveReq}>Enregistrer</button></span></div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}><b style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Historique des dates annoncées</b>
        {!h.length && <span style={{ fontSize: 13, color: T.ink500 }}>Le Produit n'a pas encore annoncé de date</span>}
        {[...h].reverse().map((x, i, a) => { const before = a[i + 1]; return <div key={i} style={{ display: "grid", gridTemplateColumns: "48px minmax(0,1fr)", gap: 10, padding: "7px 0", borderBottom: "1px solid " + T.line }}>
          <span style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{fd(x.at)}</span>
          <span style={{ fontSize: 13 }}>{before ? <><s style={{ color: T.ink500 }}>{fd(before.d)}</s> → <b style={{ fontWeight: 600 }}>{fd(x.d)}</b></> : <><b style={{ fontWeight: 600 }}>{fd(x.d)}</b> première date annoncée</>}
            {x.why && <span style={{ display: "block", color: T.ink700 }}>« {x.why} »</span>}{x.by && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{x.by}</small>}</span></div>; })}</div>
      {!l.livre && <div style={{ display: "flex", flexDirection: "column", gap: 8, background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px" }}>
        <label style={lab()}>{h.length ? "Nouvelle date annoncée" : "Date annoncée par le Produit"}<input type="date" value={d} onChange={e => setD(e.target.value)} style={inp()} /></label>
        {changed && h.length > 0 && <label style={lab()}>Pourquoi la date change<textarea value={why} onChange={e => setWhy(e.target.value)} maxLength={200} placeholder="Commentaire obligatoire si la date change" style={{ ...inp(), minHeight: 56, borderColor: why.trim() ? T.fieldLine : T.red600 }} /></label>}
        <button type="button" style={{ ...btn("pri", "sm"), alignSelf: "flex-end" }} disabled={busy || !changed || needWhy} title={!changed ? "Choisissez une date différente de l'actuelle" : needWhy ? "Écrivez pourquoi la date change" : undefined} onClick={saveDate}>{h.length ? "Enregistrer la nouvelle date" : "Annoncer la date"}</button></div>}
      <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600, cursor: "pointer", minHeight: 32 }}>
        <input type="checkbox" checked={!!l.livre} onChange={e => onSave({ ...l, livre: e.target.checked, livreAt: e.target.checked ? t0 : null, livreBy: e.target.checked ? me || "" : null })} style={{ width: 18, height: 18 }} />
        Livrable livré{l.livre && <small style={{ fontWeight: 500, color: T.ink500 }}>le {fd(l.livreAt)} · <Ecart d={livEcart(l)} /> vs 1ʳᵉ date annoncée</small>}</label>
    </div>
    <div style={{ display: "flex", padding: "10px 18px 14px", borderTop: "1px solid " + T.line }}><button type="button" style={btn("dan", "sm")} onClick={() => onDelete(l)}>Supprimer la demande</button></div>
  </Veil>;
}

// v842 (lot 6 du téléphone) : au téléphone, une carte par livrable — plaque, livrable, projet et demandeur ; puis deadline, date annoncée, écart
function LivCard({ l, rows, onOpen }) {
  const g = deadlineGap(l), h = histOf(l), n = pjNameOf(rows, l.pj), last = annonceOf(l), r = reportsOf(l);
  const cell = (k, v) => <span style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}><span style={{ fontSize: 12, color: T.ink500 }}>{k}</span><b style={{ fontSize: 14, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b></span>;
  return <button type="button" onClick={() => onOpen(l.id)} style={{ all: "unset", position: "relative", boxSizing: "border-box", display: "block", width: "100%", cursor: "pointer", background: T.card, borderRadius: 14, padding: "10px 12px" }}>
    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={l.pj} /><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.nom}</b>{l.livre && <span style={{ fontSize: 12, color: T.ink500 }}>✓ livré</span>}</span>
    <span style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 4, fontSize: 13, color: T.ink500 }}><span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{[n, l.par].filter(Boolean).join(" · ")}</span>
      <span style={{ flexShrink: 0 }}>{!isAsked(l) ? "à demander" : r ? r + " report" + (r > 1 ? "s" : "") : h.length ? "demandé le " + fd(l.demandeAt) : "pas encore annoncé"}</span></span>
    <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 8, paddingTop: 8, borderTop: "1px solid " + T.line }}>
      {cell("Deadline", l.deadline ? fd(l.deadline) : "—")}{cell(l.livre ? "Livré le" : "Annoncé", l.livre ? fd(l.livreAt) : last ? fd(last) : "—")}
      {cell("Écart", l.livre ? <Ecart d={livEcart(l)} /> : g == null ? "—" : g > 0 ? <span style={{ color: T.red600, fontWeight: 600 }}>+{g} j</span> : g === 0 ? "0 j" : "−" + Math.abs(g) + " j")}</span>
  </button>;
}

// ── la page ─────────────────────────────────────────────────────────────────────────────────────
export function LivrablesProduit({ doc, api, rows, me, myPjs }) {
  const t0 = todayIso(), all = useMemo(() => livItems(doc), [doc]);
  const [st, setSt] = useState("wait"), [scope, setScope] = useState(myPjs && myPjs.size ? "mine" : "all"), [q, setQ] = useState(""), [ask, setAsk] = useState(false), [selId, setSelId] = useState(null);
  const S = livStats(all, t0), sel = all.find(l => l.id === selId) || null;
  // v612 (demandé : « mettre des couleurs pour différencier les PJ ») : une couleur par projet (PJ de base, toutes machines comprises),
  // palette catégorielle du site, attribuée dans l'ordre des PJ ; le numéro de PJ reste écrit (second signe)
  const pjCol = useMemo(() => { const b = [...new Set(all.map(l => pjBase(l.pj)))].sort((x, y) => String(x).localeCompare(String(y), "fr", { numeric: true })); return Object.fromEntries(b.map((x, i) => [x, CAT_COLORS[i % CAT_COLORS.length]])); }, [all]);
  const pjTd = pj => { const c = pjCol[pjBase(pj)]; return c ? { boxShadow: "inset 4px 0 0 " + c, paddingLeft: 14 } : {}; }; // v613 : bande seule, sans fond pâle (demandé)
  const L = useMemo(() => all.filter(l => (st === "all" || (st === "done" ? l.livre : st === "todo" ? !l.livre && !isAsked(l) : !l.livre && isAsked(l))) && (scope === "all" || !myPjs || myPjs.has(l.pj) || [...myPjs].some(p => pjBase(p) === l.pj))
    && (!q.trim() || (l.pj + " " + pjNameOf(rows, l.pj) + " " + l.nom + " " + (l.par || "")).toLowerCase().includes(q.trim().toLowerCase()))), [all, st, scope, q, myPjs, rows]);
  const fc = useColFilters(L, { pj: l => l.pj, nom: l => l.nom, livre: l => (l.livre ? "Livré" : "Non livré") }); // v593 : filtres de colonne
  const { sorted, sort, setSort } = useSort(fc.rows, { pj: l => l.pj, nom: l => l.nom, dem: l => l.demandeAt || "", dl: l => l.deadline, ann: l => annonceOf(l), gap: l => deadlineGap(l), ec: l => livEcart(l) }, { col: "dl", dir: "asc" });
  const save = l => (api ? api.save(l) : false);
  const del = async l => { if (!(await askConfirm({ title: "Supprimer la demande", message: "« " + l.nom + " » (" + l.pj + ") sera retirée de la liste.", confirmLabel: "Supprimer", danger: true }))) return;
    setSelId(null); if (await api.remove(l.id)) notify("Demande supprimée", "ok", { label: "Annuler", onClick: () => api.save(l) }); };
  const toggle = l => save({ ...l, livre: !l.livre, livreAt: !l.livre ? t0 : null, livreBy: !l.livre ? me || "" : null });
  const td = o => tableTd(o), phone = useIsPhone();
  const RULE = "En retard = date annoncée (ou deadline dépassée) après la deadline · écart moyen sur les livrables livrés ayant une date annoncée";
  if (phone) return <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, paddingBottom: api ? 64 : 0 }}>
    <Segmented label="État" options={[["todo", "À demander" + (S.todo ? " · " + S.todo : "")], ["wait", "En attente"], ["done", "Livrés"], ["all", "Tous"]]} value={st} onChange={setSt} />
    {myPjs && myPjs.size > 0 && <Segmented label="Périmètre" options={[["mine", "Mes PJ"], ["all", "Tous les PJ"]]} value={scope} onChange={setScope} />}
    <KpiRow band min={90} items={[[S.wait, "En attente", null, null], [S.late, "En retard", S.late ? T.red600 : null, null],
      [S.avg == null ? "—" : (S.avg > 0 ? "+" : "") + String(S.avg).replace(".", ",") + " j", "Écart moyen", S.avg > 0 ? T.red600 : S.avg != null ? T.emerald600 : null, null]]} />
    <HowTo label="Comment c'est calculé ?">{RULE}</HowTo>
    <input value={q} onChange={e => setQ(e.target.value)} placeholder="PJ, projet, livrable" aria-label="Rechercher un livrable" style={{ ...inp(), minHeight: 40 }} />
    {L.length ? [...L].sort((a, b) => String(a.deadline || "9").localeCompare(String(b.deadline || "9"))).map(l => <LivCard key={l.id} l={l} rows={rows} onOpen={setSelId} />)
      : <p style={{ margin: 0, padding: "12px 4px", fontSize: 13, color: T.ink500 }}>{st === "todo" ? "Rien à demander" : all.length ? "Aucun livrable pour ces filtres" : "Aucun livrable demandé"}</p>}
    {api && <button type="button" style={{ ...btn("pri", "md"), position: "fixed", left: 12, right: 12, bottom: "calc(var(--e-bottom-safe) + 10px)", zIndex: 30, minHeight: 44, justifyContent: "center" }} onClick={() => setAsk(true)}>＋ Demander un livrable</button>}
    {ask && <AskDialog rows={rows || []} me={me} onSave={save} onClose={() => setAsk(false)} />}
    {sel && <DetailPanel key={sel.id} l={sel} rows={rows} me={me} onSave={save} onDelete={del} onClose={() => setSelId(null)} />}
  </div>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }} className="e-tb">
      <Segmented label="État" options={[["todo", "À demander" + (S.todo ? " · " + S.todo : "")], ["wait", "En attente"], ["done", "Livrés"], ["all", "Tous"]]} value={st} onChange={setSt} />
      {myPjs && myPjs.size > 0 && <Segmented label="Périmètre" options={[["mine", "Mes PJ"], ["all", "Tous les PJ"]]} value={scope} onChange={setScope} />}
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="PJ, projet, livrable…" aria-label="Rechercher un livrable" style={{ ...inp(), width: 220, minHeight: 32, fontSize: 13 }} />
      <span style={{ flex: 1 }} />
      {api && <button type="button" style={btn("pri", "sm")} onClick={() => setAsk(true)}>＋ Demander un livrable</button>}
    </div>
    <KpiRow band items={[[S.wait, "En attente", null, "demandés au Produit"], [S.late, "En retard sur la deadline", S.late ? T.red600 : null, "date annoncée après la deadline"],
      [S.moved, "Dates repoussées", null, "ces 7 derniers jours"], [S.doneM, "Livrés ce mois", null, S.doneM ? "dont " + S.onTime + " à l'heure" : "aucun pour l'instant"],
      [S.avg == null ? "—" : (S.avg > 0 ? "+" : "") + String(S.avg).replace(".", ",") + " j", "Écart moyen", S.avg > 0 ? T.red600 : S.avg != null ? T.emerald600 : null, "livré vs 1ʳᵉ date annoncée"]]} />
    <small style={{ fontSize: 12, color: T.ink500, marginTop: -6 }}>En retard = date annoncée (ou deadline dépassée) après la deadline · écart moyen sur les livrables livrés ayant une date annoncée</small>
    <FilterChips fc={fc} labels={{ pj: "Projet", nom: "Livrable", livre: "Livré" }} />
    <div style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "6px 8px", overflowX: "auto", minWidth: 0 }}>
      {sorted.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <FilterTh label="Projet" col="pj" fc={fc} sort={sort} onSort={setSort} /><FilterTh label="Livrable" col="nom" fc={fc} sort={sort} onSort={setSort} /><SortTh label="Demandé le" col="dem" sort={sort} onSort={setSort} />
        <SortTh label="Deadline" col="dl" sort={sort} onSort={setSort} /><SortTh label="Date annoncée par le Produit" col="ann" sort={sort} onSort={setSort} /><SortTh label="Écart deadline" col="gap" sort={sort} onSort={setSort} num />
        <FilterTh label="Livré" col="livre" fc={fc} style={{ textAlign: "center" }} /><SortTh label="Écart vs 1ʳᵉ annonce" col="ec" sort={sort} onSort={setSort} num /></tr></thead>
        <tbody>{sorted.map(l => { const g = deadlineGap(l); return <tr key={l.id} className="e-hov" style={{ "--e-hov-bg": T.surfaceAlt, cursor: "pointer" }} onClick={e => { if (!e.target.closest("input,button")) setSelId(l.id); }}>
          <td style={{ ...td({ wrap: true }), ...pjTd(l.pj) }}><PjCell l={l} rows={rows} /></td>
          <td style={td({ wrap: true, ink: T.ink900 })}><button type="button" onClick={() => setSelId(l.id)} style={{ all: "unset", position: "relative", cursor: "pointer", fontWeight: 600 }}>{l.nom}</button>{l.par && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{l.par}</small>}</td>
          <td style={td()}>{isAsked(l) ? fd(l.demandeAt) : <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 500, color: T.ink700, whiteSpace: "nowrap" }}><i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: T.amber500, flexShrink: 0 }} />à demander</span>}</td><td style={td({ ink: !l.livre && l.deadline && l.deadline < t0 ? T.red600 : T.ink700 })}>{fd(l.deadline)}</td>
          <td style={td({ wrap: true })}><Annonces l={l} /></td><td style={td({ num: true })}><Gap d={g} /></td>
          <td style={td({ align: "center" })}><button type="button" role="checkbox" aria-checked={!!l.livre} disabled={!api} title={!api ? "Lecture seule" : l.livre ? "Livré — cliquer pour annuler" : "Marquer comme livré"} aria-label={"Livré : " + l.nom} onClick={() => toggle(l)}
            style={{ all: "unset", position: "relative", boxSizing: "border-box", width: 24, height: 24, borderRadius: 6, display: "inline-grid", placeItems: "center", cursor: api ? "pointer" : "default", background: l.livre ? T.ink900 : "transparent", boxShadow: l.livre ? "none" : "inset 0 0 0 1.5px " + T.ink300, color: l.livre ? inkOn(T.ink900) : "transparent", fontSize: 14, fontWeight: 600 }}>✓</button></td>
          <td style={td({ num: true })}>{l.livre ? <Ecart d={livEcart(l)} /> : <span style={{ color: T.ink500 }}>—</span>}</td></tr>; })}</tbody></table>
        : <p style={{ margin: 0, padding: "18px 10px", fontSize: 13, color: T.ink500 }}>{st === "todo" ? "Rien à demander : « Demander un livrable » puis « Pas encore demandé » pour noter un livrable avant le point" : all.length ? "Aucun livrable pour ces filtres" : "Aucun livrable demandé : « Demander un livrable » envoie la première demande au Produit"}</p>}
    </div>
    {ask && <AskDialog rows={rows || []} me={me} onSave={save} onClose={() => setAsk(false)} />}
    {sel && <DetailPanel key={sel.id} l={sel} rows={rows} me={me} onSave={save} onDelete={del} onClose={() => setSelId(null)} />}
  </div>;
}
