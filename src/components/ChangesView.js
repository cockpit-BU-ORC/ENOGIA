import React, { useState } from "react";
import { T, FZ } from "../theme";
import { ChangesTable, fmtDelta, deltaInk } from "./ChangesTable";
import { useIsPhone } from "../useIsPhone";

// ── Onglet « Modifications » : synthèse de ce qui a bougé entre l'ancienne et la nouvelle version du planning ──
// Chaque publication du Planificateur est enregistrée avec son écart (src/changeLog.js) ; v231 : plus d'import de fichier.
// v255 (maquette A « Journal et détail », choisie par Gabriel) : le journal des publications à gauche, le détail à droite.
// v756 (audit premium, maquette v750 validée) : un seul en-tête (PageHead du site), blocs à filet, une ligne « Publiée le … par … »,
// la phrase qui résume ne parle que des départs, publication choisie = trait d'encre + fond pâle ; au téléphone, une liste de choix.
const MAX_KEPT = 20; // changeLog.js garde les 20 dernières publications
const thisYear = () => new Date().getFullYear();
const hm = d => d.getHours() + " h " + String(d.getMinutes()).padStart(2, "0");
const dayOf = (d, wd) => { const s = d.toLocaleDateString("fr-FR", { ...(wd ? { weekday: "short" } : {}), day: "numeric", month: "short", ...(d.getFullYear() === thisYear() ? {} : { year: "numeric" }) }); return wd ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
const fmtDay = at => { const d = new Date(at); return dayOf(d, true) + ", " + hm(d); }; // « Lun. 7 déc., 16 h 38 »
const fmtAt = at => { const d = new Date(at); return dayOf(d) + " à " + hm(d); };      // « 7 déc. à 16 h 38 »
const srcLabel = e => e.source === "restauration" ? "Restauration" : e.source === "publication" || e.source === "planificateur" ? "Planificateur" : "Mise à jour";
const plural = (n, a, b) => n + " " + (n > 1 ? b : a);
const card = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12 }); // V728 : une carte porte un filet

// Phrase de synthèse : nombre de PJ et sens des départs, puis les départs qui bougent (signés), ajoutés, retirés, heures
function sentenceOf(e) {
  const st = e.stats || {}, pjs = e.pjs || [];
  const dirs = [st.late && plural(st.late, "départ repoussé", "départs repoussés"), st.early && plural(st.early, "avancé", "avancés")].filter(Boolean);
  const head = plural(st.nPj || 0, "PJ modifié", "PJ modifiés") + " : " + (dirs.length ? dirs.join(", ") : "aucun départ ne bouge");
  const deps = pjs.filter(p => !p.isNew && p.d && p.d.depart && p.d.depart.delta).map(p => ({ pj: p.pj, n: p.d.depart.delta }))
    .sort((a, b) => Math.abs(b.n) - Math.abs(a.n) || b.n - a.n).slice(0, 5);
  const added = pjs.filter(p => p.isNew).map(p => p.pj), removed = (e.removed || []).map(p => p.pj);
  const more = [];
  if (added.length) more.push("Ajouté" + (added.length > 1 ? "s" : "") + " : " + added.join(", "));
  if (removed.length) more.push("Retiré" + (removed.length > 1 ? "s" : "") + " : " + removed.join(", "));
  if (st.nHours) more.push(plural(st.nHours, "PJ a ses heures modifiées", "PJ ont leurs heures modifiées"));
  return { head, deps, more };
}

export function ChangesView({ entries, onOpenPj }) {
  const [id, setId] = useState(null); const phone = useIsPhone();
  if (entries === null) return <div aria-label="Chargement" style={{ display: "flex", flexDirection: "column", gap: 8, padding: "6px 0" }}>{[100, 92, 96, 70].map((w, k) => <div key={k} className="enogia-skeleton" style={{ height: 38, width: w + "%" }} />)}</div>;
  if (!entries.length) return <div style={{ ...card(), padding: "20px 24px", maxWidth: 720, color: T.ink700, fontSize: FZ.sm, lineHeight: 1.6 }}>
    Aucune modification enregistrée pour l'instant. Dès la prochaine publication du Planificateur, l'écart avec la version précédente apparaîtra ici : PJ qui ont bougé, départs repoussés ou avancés, étapes décalées, heures modifiées, PJ ajoutés ou retirés.
  </div>;
  const cur = entries.find(e => e.at === id) || entries[0]; const idx = entries.indexOf(cur);
  const prev = cur.prevLabel ? "la version du " + cur.prevLabel : "la version précédente";
  const pubLine = "Publiée le " + fmtAt(cur.at) + (cur.by ? " par " + cur.by : "") + ", comparée à " + prev + (cur.note ? " — " + cur.note : "");
  const refLabel = srcLabel(cur) + " du " + fmtAt(cur.at) + (cur.by ? " par " + cur.by : "") + ", comparée à " + prev + (cur.note ? " — " + cur.note : "");
  const s = sentenceOf(cur);

  const summary = <div style={{ ...card(), padding: "14px 18px", display: "flex", flexDirection: "column", gap: 4 }}>
    <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{pubLine}</div>
    <h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600, color: T.ink900 }}>{s.head}</h2>
    {s.deps.length > 0 && <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink700 }}>Départs : {s.deps.map((x, k) => <React.Fragment key={x.pj}>{k > 0 && ", "}<span style={{ whiteSpace: "nowrap" }}>{x.pj} <b style={{ fontWeight: 600, color: deltaInk(x.n), fontVariantNumeric: "tabular-nums" }}>{fmtDelta(x.n)}</b></span></React.Fragment>)}</p>}
    {s.more.length > 0 && <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink700 }}>{s.more.join(" · ")}</p>}
  </div>;
  const table = <div style={{ ...card(), padding: phone ? 12 : "12px 16px", minWidth: 0 }}>
    <ChangesTable key={cur.at} phone={phone} summary={{ pjs: cur.pjs || [], stats: cur.stats }} removed={cur.removed || []} refLabel={refLabel} onOpenPj={onOpenPj} />
  </div>;

  if (phone) return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Publication
      <select value={cur.at} onChange={e => setId(e.target.value)} style={{ padding: "8px 10px", minHeight: 40, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font }}>
        {entries.map(e => <option key={e.at} value={e.at}>{fmtDay(e.at)} · {e.stats ? e.stats.nPj : 0} PJ</option>)}
      </select>
    </label>
    {summary}{table}
  </div>;

  return (<div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
    <nav aria-label="Publications" style={{ ...card(), flex: "1 1 240px", maxWidth: 300, padding: 6, position: "sticky", top: 8 }}>
      <div style={{ fontSize: FZ.xs, color: T.ink500, padding: "6px 10px 4px" }}>Publications</div>
      {entries.map(e => { const on = e === cur, n = e.stats ? e.stats.nPj : 0; return (
        <button key={e.at} type="button" onClick={() => setId(e.at)} aria-current={on ? "true" : undefined} className={on ? undefined : "e-hov"}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", border: "none", borderRadius: 8, padding: "8px 10px", cursor: "pointer", fontFamily: T.font, color: T.ink900, textAlign: "left", background: on ? T.surfaceAlt : "transparent", boxShadow: on ? "inset 2px 0 0 " + T.ink900 : "none", minHeight: 44 }}>
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span style={{ fontSize: FZ.sm, fontWeight: on ? 600 : 500 }}>{fmtDay(e.at)}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{srcLabel(e)}{e.by ? " · " + e.by : ""}</span>
          </span>
          <span style={{ marginLeft: "auto", fontSize: FZ.xs, color: T.ink700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{n} PJ</span>
        </button>); })}
      {entries.length >= MAX_KEPT && idx === entries.length - 1 && <div style={{ fontSize: FZ.xs, color: T.ink500, padding: "6px 10px" }}>Plus ancienne comparaison conservée ({MAX_KEPT} dernières publications)</div>}
    </nav>
    <section aria-label="Détail de la publication" style={{ flex: "999 1 620px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
      {summary}{table}
    </section>
  </div>);
}
