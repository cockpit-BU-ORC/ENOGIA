// v529 (maquette v528-livrables-produit.html validée) : Projets › Livrables produit — les livrables que les chefs de projet demandent au
// Produit. « Demander un livrable » ouvre une fenêtre (PJ, livrable, date de demande automatique, deadline, précision) ; le Produit
// annonce une date, qui peut changer chaque semaine : les dates d'avant restent (barrées) et chaque changement demande un commentaire
// (historique dans le panneau, clic sur la ligne). « Livré » : case à cocher, avec l'écart entre la livraison et la 1ʳᵉ date annoncée.
// Données : planning/livrables (src/livrables.js, crochet useLivrables). Les fiches projet reprennent les livrables de leur PJ.
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel } from "../theme";
import { PjPlate, getPjMeta } from "../pjMeta";
import { tableTh, tableTd, SortTh, useSort, Segmented, notify } from "./SharedUI";
import { KpiRow } from "./ManagerParts";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { useUnsavedGuard } from "../unsavedGuard";
import { sortOpts } from "../launchFab";
import { livItems, histOf, annonceOf, reportsOf, deadlineGap, livEcart, livStats } from "../livrables";

const todayIso = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const fdy = iso => (iso ? fd(iso) + "/" + String(iso).slice(0, 4) : "—");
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
function Veil({ onClose, children, side, label }) {
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1200, background: side ? "transparent" : "rgba(8,12,28,.28)", backdropFilter: side ? "none" : "blur(4px)", WebkitBackdropFilter: side ? "none" : "blur(4px)", display: "flex", alignItems: side ? "stretch" : "center", justifyContent: side ? "flex-end" : "center", padding: side ? 0 : 12 }}>
    <div role="dialog" aria-modal="true" aria-label={label} style={{ ...glassPanel(), border: "none", borderRadius: side ? "20px 0 0 20px" : 20, boxShadow: T.shadowLg, width: side ? "min(440px, 100vw)" : "min(560px, 100%)", maxHeight: side ? "100dvh" : "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>{children}</div>
  </div>, document.body);
}

// ── « Demander un livrable » ─────────────────────────────────────────────────────────────────────
function AskDialog({ rows, pj0, me, onSave, onClose }) {
  const [pj, setPj] = useState(pj0 || ""), [nom, setNom] = useState(""), [deadline, setDeadline] = useState(""), [note, setNote] = useState(""), [pour, setPour] = useState("Pôle Produit"), [busy, setBusy] = useState(false);
  useUnsavedGuard(!!(nom.trim() || note.trim()));
  const opts = sortOpts(rows.filter(r => r.etat !== "SHIPPED" || r.pj === pj).map(r => r.pj + " · " + (getPjMeta(r.pj, r).nomProjet || r.nom || ""))).map(l => [l.split(" · ")[0], l]);
  const miss = [!pj && "le PJ", !nom.trim() && "le livrable", !deadline && "la deadline"].filter(Boolean);
  const send = async () => { if (miss.length) return; setBusy(true);
    const ok = await onSave({ id: uid(), pj, nom: nom.trim(), note: note.trim(), pour, demandeAt: todayIso(), par: me || "", deadline, hist: [], livre: false, livreAt: null });
    setBusy(false); if (ok !== false) { notify("Demande envoyée au Produit : " + nom.trim(), "ok"); onClose(); } };
  return <Veil onClose={onClose} label="Demander un livrable au Produit">
    <div style={{ padding: "16px 20px 6px", display: "flex", alignItems: "flex-start", gap: 10 }}><b style={{ flex: 1, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>Demander un livrable au Produit</b><button type="button" style={btn("sec", "sm")} onClick={onClose}>Fermer</button></div>
    <div style={{ padding: "8px 20px 14px", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12, overflow: "auto" }}>
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>PJ<select autoFocus={AF} value={pj} onChange={e => setPj(e.target.value)} style={inp()}><option value="">Choisir un PJ</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>Livrable<input value={nom} onChange={e => setNom(e.target.value)} maxLength={120} placeholder="ex. table d'échange Modbus" style={inp()} /></label>
      <span style={lab()}>Demandé le<span style={{ ...inp(), display: "flex", alignItems: "center", background: T.surface, color: T.ink700, fontWeight: 500 }}>{fdy(todayIso())} · automatique</span></span>
      <label style={lab()}>Deadline (livrable livré)<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} style={inp()} /></label>
      <label style={lab()}>Pour qui au Produit<input value={pour} onChange={e => setPour(e.target.value)} maxLength={60} style={inp()} /></label>
      <label style={{ ...lab(), gridColumn: "1 / -1" }}>Précision (facultatif)<textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} style={{ ...inp(), minHeight: 64 }} /></label>
      <p style={{ gridColumn: "1 / -1", margin: 0, fontSize: 12.5, color: T.ink500 }}>Le Produit indique la date à laquelle il livrera ; chaque nouvelle date demande un commentaire et reste dans l'historique</p>
    </div>
    <div style={{ display: "flex", gap: 8, padding: "12px 20px 16px", borderTop: "1px solid " + T.line }}><span style={{ flex: 1 }} /><button type="button" style={btn("sec", "md")} onClick={onClose}>Annuler</button>
      <button type="button" style={btn("pri", "md")} disabled={busy || miss.length > 0} title={miss.length ? "Indiquez " + miss.join(", ") : undefined} onClick={send}>Envoyer la demande</button></div>
  </Veil>;
}

// ── panneau d'un livrable : historique des dates, nouvelle date, livré ─────────────────────────────
function DetailPanel({ l, me, onSave, onDelete, onClose }) {
  const h = histOf(l), last = annonceOf(l), t0 = todayIso();
  const [d, setD] = useState(last || ""), [why, setWhy] = useState(""), [busy, setBusy] = useState(false);
  const changed = !!d && d !== last, needWhy = changed && h.length > 0 && !why.trim();
  useUnsavedGuard(changed || !!why.trim());
  const saveDate = async () => { if (!changed || needWhy) return; setBusy(true);
    const ok = await onSave({ ...l, hist: [...h, { d, at: new Date().toISOString(), by: me || "", why: why.trim() }] }); setBusy(false);
    if (ok !== false) { notify(h.length ? "Nouvelle date annoncée : " + fd(d) : "Date annoncée : " + fd(d), "ok"); setWhy(""); } };
  const g = deadlineGap(l);
  return <Veil side onClose={onClose} label={"Livrable · " + l.nom}>
    <div style={{ padding: "16px 18px 6px", display: "flex", alignItems: "flex-start", gap: 10 }}><span style={{ flex: 1, minWidth: 0 }}><PjPlate pj={l.pj} /><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, marginTop: 6 }}>{l.nom}</b>
      <span style={{ fontSize: 12.5, color: T.ink500 }}>Demandé le {fd(l.demandeAt)}{l.par ? " par " + l.par : ""}{l.pour ? " · " + l.pour : ""}</span></span><button type="button" style={btn("sec", "sm")} onClick={onClose}>Fermer</button></div>
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "8px 18px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div style={{ background: T.surface, borderRadius: 12, padding: "8px 10px" }}><span style={{ fontSize: 12, color: T.ink500 }}>Deadline</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{fd(l.deadline)}</b></div>
        <div style={{ background: T.surface, borderRadius: 12, padding: "8px 10px" }}><span style={{ fontSize: 12, color: T.ink500 }}>{l.livre ? "Livré le" : "Annoncé aujourd'hui"}</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>{fd(l.livre ? l.livreAt : last)}</b>
          <small style={{ fontSize: 12 }}><Gap d={g} ok="à l'heure" />{g != null && g > 0 ? " sur la deadline" : ""}</small></div>
      </div>
      {l.note && <p style={{ margin: 0, fontSize: 13, color: T.ink700, background: T.surface, borderRadius: 10, padding: "8px 10px" }}>{l.note}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}><b style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Historique des dates annoncées</b>
        {!h.length && <span style={{ fontSize: 13, color: T.ink500 }}>Le Produit n'a pas encore annoncé de date</span>}
        {[...h].reverse().map((x, i, a) => { const before = a[i + 1]; return <div key={i} style={{ display: "grid", gridTemplateColumns: "48px minmax(0,1fr)", gap: 10, padding: "7px 0", borderBottom: "1px solid " + T.line }}>
          <span style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{fd(x.at)}</span>
          <span style={{ fontSize: 13 }}>{before ? <><s style={{ color: T.ink500 }}>{fd(before.d)}</s> → <b style={{ fontWeight: 600 }}>{fd(x.d)}</b></> : <><b style={{ fontWeight: 600 }}>{fd(x.d)}</b> première date annoncée</>}
            {x.why && <span style={{ display: "block", color: T.ink700 }}>« {x.why} »</span>}{x.by && <small style={{ display: "block", color: T.ink500 }}>{x.by}</small>}</span></div>; })}</div>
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

// ── la page ─────────────────────────────────────────────────────────────────────────────────────
export function LivrablesProduit({ doc, api, rows, me, myPjs }) {
  const t0 = todayIso(), all = useMemo(() => livItems(doc), [doc]);
  const [st, setSt] = useState("wait"), [scope, setScope] = useState(myPjs && myPjs.size ? "mine" : "all"), [q, setQ] = useState(""), [ask, setAsk] = useState(false), [selId, setSelId] = useState(null);
  const S = livStats(all, t0), sel = all.find(l => l.id === selId) || null;
  const L = useMemo(() => all.filter(l => (st === "all" || (st === "done" ? l.livre : !l.livre)) && (scope === "all" || !myPjs || myPjs.has(l.pj))
    && (!q.trim() || (l.pj + " " + l.nom + " " + (l.par || "")).toLowerCase().includes(q.trim().toLowerCase()))), [all, st, scope, q, myPjs]);
  const { sorted, sort, setSort } = useSort(L, { pj: l => l.pj, nom: l => l.nom, dem: l => l.demandeAt, dl: l => l.deadline, ann: l => annonceOf(l), gap: l => deadlineGap(l), ec: l => livEcart(l) }, { col: "dl", dir: "asc" });
  const save = l => (api ? api.save(l) : false);
  const del = async l => { if (!(await askConfirm({ title: "Supprimer la demande", message: "« " + l.nom + " » (" + l.pj + ") sera retirée de la liste.", confirmLabel: "Supprimer", danger: true }))) return;
    setSelId(null); if (await api.remove(l.id)) notify("Demande supprimée", "ok", { label: "Annuler", onClick: () => api.save(l) }); };
  const toggle = l => save({ ...l, livre: !l.livre, livreAt: !l.livre ? t0 : null, livreBy: !l.livre ? me || "" : null });
  const td = o => tableTd(o);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }} className="e-tb">
      <Segmented label="État" options={[["wait", "En attente"], ["done", "Livrés"], ["all", "Tous"]]} value={st} onChange={setSt} />
      {myPjs && myPjs.size > 0 && <Segmented label="Périmètre" options={[["mine", "Mes PJ"], ["all", "Tous les PJ"]]} value={scope} onChange={setScope} />}
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="PJ, livrable…" aria-label="Rechercher un livrable" style={{ ...inp(), width: 220, minHeight: 32, fontSize: 13 }} />
      <span style={{ flex: 1 }} />
      {api && <button type="button" style={btn("pri", "sm")} onClick={() => setAsk(true)}>＋ Demander un livrable</button>}
    </div>
    <KpiRow items={[[S.wait, "En attente", null, "demandés au Produit"], [S.late, "En retard sur la deadline", S.late ? T.red600 : null, "date annoncée après la deadline"],
      [S.moved, "Dates repoussées", null, "ces 7 derniers jours"], [S.doneM, "Livrés ce mois", null, S.doneM ? "dont " + S.onTime + " à l'heure" : "aucun pour l'instant"],
      [S.avg == null ? "—" : (S.avg > 0 ? "+" : "") + String(S.avg).replace(".", ",") + " j", "Écart moyen", S.avg > 0 ? T.red600 : S.avg != null ? T.emerald600 : null, "livré vs 1ʳᵉ date annoncée"]]} />
    <small style={{ fontSize: 12, color: T.ink500, marginTop: -6 }}>En retard = date annoncée (ou deadline dépassée) après la deadline · écart moyen sur les livrables livrés ayant une date annoncée</small>
    <div style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "6px 8px", overflowX: "auto", minWidth: 0 }}>
      {sorted.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <SortTh label="PJ" col="pj" sort={sort} onSort={setSort} /><SortTh label="Livrable" col="nom" sort={sort} onSort={setSort} /><SortTh label="Demandé le" col="dem" sort={sort} onSort={setSort} />
        <SortTh label="Deadline" col="dl" sort={sort} onSort={setSort} /><SortTh label="Date annoncée par le Produit" col="ann" sort={sort} onSort={setSort} /><SortTh label="Écart deadline" col="gap" sort={sort} onSort={setSort} num />
        <th style={tableTh({ align: "center" })}>Livré</th><SortTh label="Écart vs 1ʳᵉ annonce" col="ec" sort={sort} onSort={setSort} num /></tr></thead>
        <tbody>{sorted.map(l => { const g = deadlineGap(l); return <tr key={l.id} className="e-hov" style={{ "--e-hov-bg": T.surfaceAlt, cursor: "pointer" }} onClick={e => { if (!e.target.closest("input,button")) setSelId(l.id); }}>
          <td style={td()}><PjPlate pj={l.pj} /></td>
          <td style={td({ wrap: true, ink: T.ink900 })}><button type="button" onClick={() => setSelId(l.id)} style={{ all: "unset", position: "relative", cursor: "pointer", fontWeight: 600 }}>{l.nom}</button>{l.par && <small style={{ display: "block", color: T.ink500 }}>{l.par}</small>}</td>
          <td style={td()}>{fd(l.demandeAt)}</td><td style={td({ ink: !l.livre && l.deadline && l.deadline < t0 ? T.red600 : T.ink700 })}>{fd(l.deadline)}</td>
          <td style={td({ wrap: true })}><Annonces l={l} /></td><td style={td({ num: true })}><Gap d={g} /></td>
          <td style={td({ align: "center" })}><input type="checkbox" checked={!!l.livre} disabled={!api} title={!api ? "Lecture seule" : undefined} aria-label={"Livré : " + l.nom} onChange={() => toggle(l)} style={{ width: 18, height: 18, cursor: "pointer" }} /></td>
          <td style={td({ num: true })}>{l.livre ? <Ecart d={livEcart(l)} /> : <span style={{ color: T.ink500 }}>—</span>}</td></tr>; })}</tbody></table>
        : <p style={{ margin: 0, padding: "18px 10px", fontSize: 13, color: T.ink500 }}>{all.length ? "Aucun livrable pour ces filtres" : "Aucun livrable demandé : « Demander un livrable » envoie la première demande au Produit"}</p>}
    </div>
    {ask && <AskDialog rows={rows || []} me={me} onSave={save} onClose={() => setAsk(false)} />}
    {sel && <DetailPanel key={sel.id} l={sel} me={me} onSave={save} onDelete={del} onClose={() => setSelId(null)} />}
  </div>;
}
