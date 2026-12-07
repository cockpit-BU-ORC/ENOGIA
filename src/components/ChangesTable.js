import React, { useState, useMemo } from "react";
import { T, FZ, btn } from "../theme";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { EmptyState, tableTh, linkBtn, Segmented } from "./SharedUI";
import { PjPlate, getPjMeta } from "../pjMeta";

// ── Onglet « Modifications » : ce qui a bougé entre une publication du planning et la précédente ──────────
// Une ligne par PJ touché, triée par départ le plus en retard ; chaque date modifiée montre l'écart en jours calendaires
// (rouge = plus tard, vert = plus tôt). Un clic sur la ligne ouvre le PJ.
// v756 (audit premium, maquette v750 validée) : filtre en mots (Segmented) au lieu des cinq tuiles, une barre d'outils (filtre, recherche,
// copier), plaques de PJ, écart en chiffre seul dans la couleur du jugement, dates en mots, cases vides sans « · », « Ouvrir » au survol,
// une carte par PJ au téléphone (plus de tableau qui défile de côté).

export const FIELDS = [["arrivee", "Arrivée"], ["tests", "Tests"], ["testsFin", "Fin des tests"], ["finProd", "Fin de prod."], ["depart", "Départ"]];
const thisYear = () => new Date().getFullYear();
// Date en mots : « 17 déc. », avec l'année si ce n'est pas l'année en cours
export const fmtD = iso => { if (!iso) return "—"; const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso); if (isNaN(d)) return "—"; return d.toLocaleDateString("fr-FR", d.getFullYear() === thisYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }); };
export const fmtDelta = n => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n) + " j";
export const deltaInk = n => n > 0 ? T.red600 : n < 0 ? T.emerald600 : T.ink500;
export const nameOf = p => { if (p.nomProjet) return p.nomProjet; const m = getPjMeta(p.pj); return m && m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : ""; };

function Delta({ n, big }) {
  return <span style={{ color: deltaInk(n), fontWeight: 600, fontSize: big ? FZ.sm : FZ.xs, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmtDelta(n)}</span>;
}
function DateCell({ c, strong }) {
  if (!c) return null;
  const range = fmtD(c.from) + " → " + fmtD(c.to);
  return (<span title={c.delta !== null ? range + " (" + fmtDelta(c.delta) + " calendaires)" : range} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 2, lineHeight: 1.2 }}>
    {c.delta === null ? <span style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink700 }}>{c.to ? "défini" : "retiré"}</span> : <Delta n={c.delta} big={strong} />}
    <span style={{ fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap" }}>{c.from ? fmtD(c.from) : "—"} → {c.to ? fmtD(c.to) : "—"}</span>
  </span>);
}
function PjCell({ p, tag }) {
  const nm = nameOf(p);
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
    <PjPlate pj={p.pj} />
    <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      {nm && <span style={{ fontSize: FZ.sm, color: T.ink900, maxWidth: 220, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={nm}>{nm}</span>}
      {tag && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{tag}</span>}
    </span>
  </span>;
}
const hoursText = h => [h.at && "Atelier " + h.at.from + " → " + h.at.to + " h", h.au && "Autom " + h.au.from + " → " + h.au.to + " h"].filter(Boolean);

// Texte brut de la synthèse (à coller dans un mail ou un compte rendu)
function changesText({ refLabel, summary }) {
  const st = summary.stats; const L = [];
  L.push("Modifications du planning — " + refLabel);
  L.push(st.nPj + " PJ modifié" + (st.nPj > 1 ? "s" : "") + " · " + st.late + " départ" + (st.late > 1 ? "s" : "") + " repoussé" + (st.late > 1 ? "s" : "") + (st.late ? " (jusqu'à +" + st.maxLate + " j)" : "") + " · " + st.early + " avancé" + (st.early > 1 ? "s" : "") + (st.nNew ? " · " + st.nNew + " ajouté" + (st.nNew > 1 ? "s" : "") : ""));
  L.push("");
  summary.pjs.forEach(p => {
    const nm = nameOf(p);
    if (p.isNew) { L.push("• " + p.pj + (nm ? " — " + nm : "") + " : nouveau PJ"); return; }
    const parts = FIELDS.filter(([f]) => p.d[f]).map(([f, l]) => { const c = p.d[f]; return l + " " + fmtD(c.from) + " → " + fmtD(c.to) + (c.delta !== null ? " (" + fmtDelta(c.delta) + ")" : ""); });
    if (p.hours) parts.push(...hoursText(p.hours));
    L.push("• " + p.pj + (nm ? " — " + nm : "") + " : " + parts.join(" ; "));
  });
  return L.join("\n");
}

export function ChangesTable({ summary, refLabel, onOpenPj, removed, phone }) {
  const [filter, setFilter] = useState("all"); const [copied, setCopied] = useState(false); const [q, setQ] = useState("");
  const st = summary.stats || {}; const needle = q.trim().toLowerCase();
  const match = p => !needle || p.pj.toLowerCase().includes(needle) || nameOf(p).toLowerCase().includes(needle);
  const list = useMemo(() => summary.pjs.filter(p => match(p) && (filter === "all" ? true : filter === "late" ? p.group === 0 : filter === "early" ? p.group === 2 : filter === "hours" ? !!p.hours : filter === "new" ? p.isNew : true)), [summary, filter, needle]); // eslint-disable-line react-hooks/exhaustive-deps -- match ne lit que needle
  // Filtre « Ajoutés ou retirés » : les PJ retirés n'ont plus de ligne dans le planning, on les ajoute à la liste pour ce filtre
  const gone = useMemo(() => filter !== "new" ? [] : (removed || []).filter(match), [removed, filter, needle]); // eslint-disable-line react-hooks/exhaustive-deps -- match ne lit que needle
  const fc = useColFilters(list, { pj: p => p.pj + (nameOf(p) ? " · " + nameOf(p) : ""), dep: p => (p.d && p.d.depart ? (p.group === 0 ? "Départ repoussé" : p.group === 2 ? "Départ avancé" : "Départ modifié") : "Départ inchangé") }, { sortBy: { pj: p => p.pj, dep: p => (p.d && p.d.depart && p.d.depart.from && p.d.depart.to ? (new Date(p.d.depart.to) - new Date(p.d.depart.from)) / 864e5 : null) } }); // v593, v595 : tri
  const copy = () => {
    const text = changesText({ refLabel, summary });
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2000); };
    try { navigator.clipboard.writeText(text).then(done, () => fallback(text, done)); } catch (e) { fallback(text, done); }
  };
  const cnt = n => <span style={{ marginLeft: 6, color: T.ink500, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{n || 0}</span>;
  const nw = x => <span style={{ whiteSpace: "nowrap" }}>{x}</span>;
  const opts = [["all", nw(<>Tous{cnt(st.nPj)}</>)], ["late", nw(<>Départ repoussé{cnt(st.late)}</>)], ["early", nw(<>Départ avancé{cnt(st.early)}</>)], ["hours", nw(<>Heures{cnt(st.nHours)}</>)], ["new", nw(<>Ajoutés ou retirés{cnt((st.nNew || 0) + (st.nRemoved || 0))}</>)]];
  const search = <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ" aria-label="Rechercher un PJ" style={{ padding: "6px 10px", minHeight: 32, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, width: phone ? "100%" : 200, boxSizing: "border-box" }} />;
  const copyBtn = <button type="button" style={{ ...btn("sec", "sm"), whiteSpace: "nowrap" }} onClick={copy} title="Copie la synthèse en texte, prête à coller dans un mail ou un compte rendu">{copied ? "Copié ✓" : phone ? "Copier" : "Copier la synthèse"}</button>;
  const th = { ...tableTh({ sticky: true, align: "center" }), padding: "8px 8px" }; // v313 : tableau commun
  const open = pj => onOpenPj && onOpenPj(pj);
  const noChange = summary.pjs.length === 0 && !(removed && removed.length);
  const noMatch = fc.rows.length === 0 && gone.length === 0 && !fc.active;

  return (<div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: phone ? "nowrap" : "wrap", ...(phone ? { flexDirection: "column", alignItems: "stretch" } : {}) }}>
      <div style={{ overflowX: "auto", minWidth: 0 }}><Segmented label="Filtrer les PJ modifiés" value={filter} onChange={setFilter} options={opts} /></div>
      {!phone && <span style={{ flex: 1 }} />}
      {!phone && search}{!phone && copyBtn}
    </div>
    {!!fc.active && <FilterChips fc={fc} labels={{ pj: "PJ", dep: "Départ" }} />}

    {noChange ? <EmptyState compact tone="ok" icon="check" title="Aucune date ni heure n'a changé entre ces deux versions." />
      : noMatch ? <EmptyState compact icon="search" title="Aucun PJ ne correspond à ce filtre." />
      : phone ? <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {fc.rows.map(p => <button key={p.pj} type="button" onClick={() => open(p.pj)} style={{ all: "unset", position: "relative", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 6, padding: "10px 12px", border: "1px solid " + T.line, borderRadius: 12, background: T.card, cursor: "pointer" }} aria-label={"Ouvrir " + p.pj}>
          <PjCell p={p} tag={p.isNew ? "ajouté" : null} />
          {p.isNew ? (p.row && p.row.depart ? <span style={{ fontSize: FZ.xs, color: T.ink700 }}>Départ {fmtD(p.row.depart)}</span> : null)
            : [...FIELDS].reverse().filter(([f]) => p.d[f]).map(([f, l]) => { const c = p.d[f]; return <span key={f} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: FZ.xs, color: T.ink700 }}>
              <span style={{ minWidth: 84, color: f === "depart" ? T.ink900 : T.ink500, fontWeight: f === "depart" ? 600 : 500 }}>{l}</span>
              <span style={{ flex: 1 }}>{fmtD(c.from)} → {fmtD(c.to)}</span>
              {c.delta !== null ? <Delta n={c.delta} big={f === "depart"} /> : <span>{c.to ? "défini" : "retiré"}</span>}
            </span>; })}
          {p.hours && hoursText(p.hours).map(t => <span key={t} style={{ fontSize: FZ.xs, color: T.ink700 }}>{t}</span>)}
        </button>)}
        {gone.map(r => <div key={"rm-" + r.pj} style={{ padding: "10px 12px", border: "1px solid " + T.line, borderRadius: 12 }}><PjCell p={r} tag={"retiré" + (r.depart ? " · départ prévu le " + fmtD(r.depart) : "")} /></div>)}
      </div>
      : <div style={{ borderTop: "1px solid " + T.line, overflow: "auto", maxHeight: 520 }}>
        <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: FZ.sm }}>
          <thead><tr>
            <FilterTh label="PJ" col="pj" fc={fc} style={{ ...th, textAlign: "left", paddingLeft: 12 }} />
            {FIELDS.map(([f, l]) => (f === "depart" ? <FilterTh key={f} label={l} col="dep" fc={fc} style={{ ...th, color: T.ink900 }} /> : <th key={f} style={th}>{l}</th>))}
            <th style={th}>Heures</th><th style={th} aria-label="Actions" />
          </tr></thead>
          <tbody>
            {fc.rows.map(p => (<tr key={p.pj} className="e-act-scope" onClick={() => open(p.pj)} style={{ cursor: "pointer", borderTop: "1px solid " + T.line }}>
              <td style={{ padding: "8px 8px 8px 12px", minWidth: 200 }}><PjCell p={p} tag={p.isNew ? "ajouté" : null} /></td>
              {FIELDS.map(([f]) => <td key={f} style={{ padding: "8px 4px", textAlign: "center" }}>{p.isNew ? (f === "depart" && p.row && p.row.depart ? <span style={{ fontSize: FZ.xs, color: T.ink700 }}>{fmtD(p.row.depart)}</span> : null) : <DateCell c={p.d[f]} strong={f === "depart"} />}</td>)}
              <td style={{ padding: "8px 6px", textAlign: "center", fontSize: FZ.xs, color: T.ink700, whiteSpace: "nowrap" }}>{p.hours && hoursText(p.hours).map(t => <div key={t}>{t}</div>)}</td>
              <td style={{ padding: "8px 12px 8px 8px", textAlign: "right", whiteSpace: "nowrap" }}><button type="button" className="e-act" onClick={e => { e.stopPropagation(); open(p.pj); }} style={linkBtn()} aria-label={"Ouvrir " + p.pj}>Ouvrir</button></td>
            </tr>))}
            {gone.map(r => (<tr key={"rm-" + r.pj} style={{ borderTop: "1px solid " + T.line }}>
              <td style={{ padding: "8px 8px 8px 12px" }}><PjCell p={r} tag="retiré" /></td>
              {FIELDS.map(([f]) => <td key={f} style={{ padding: "8px 4px", textAlign: "center" }}>{f === "depart" && r.depart ? <span title="Départ qui était prévu" style={{ fontSize: FZ.xs, color: T.ink500, textDecoration: "line-through" }}>{fmtD(r.depart)}</span> : null}</td>)}
              <td /><td />
            </tr>))}
          </tbody>
        </table>
      </div>}
    {!noChange && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Écarts en jours calendaires : + plus tard, − plus tôt</div>}
    {filter !== "new" && removed && removed.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink700 }}><span>Retirés de cette version :</span>{removed.map(r => <PjPlate key={r.pj} pj={r.pj} />)}</div>}
    {phone && <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{search}{copyBtn}</div>}
  </div>);
}

function fallback(text, done) {
  try { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); done(); } catch (e) { /* copie indisponible */ }
}
