// v712 (audit V690, §7 n° 4) : journal d'un PJ dans sa fiche — qui a changé quoi, quand (passeport, RAI, fiche de lancement de fab,
// achats). Lu à la demande (usePjLog), plus récent d'abord, regroupé par jour ; filtre par source. Le planning garde la page Modifications.
import React, { useMemo, useState } from "react";
import { T, FZF as FZ } from "../theme";
import { ChipGroup, Pill, linkBtn } from "./SharedUI";
import { usePjLog } from "../useAppData";
import { SRC_LABEL } from "../pjLog";

const SRC_TONE = { passeport: "info", rai: "warn", fab: "ok", achats: "neutral" };
const dayKey = t => String(t || "").slice(0, 10);
const dayLabel = k => {
  const d = new Date(k + "T12:00:00"), t0 = new Date(); t0.setHours(12, 0, 0, 0);
  const n = Math.round((t0 - d) / 864e5);
  return n === 0 ? "Aujourd'hui" : n === 1 ? "Hier" : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: d.getFullYear() === t0.getFullYear() ? undefined : "numeric" });
};
const val = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v.slice(8, 10) + "/" + v.slice(5, 7) + "/" + v.slice(0, 4) : v) || "vide";
const hm = t => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); };

function Entry({ e }) {
  const [all, setAll] = useState(false);
  const ch = e.ch || [], shown = all ? ch : ch.slice(0, 4);
  return <li style={{ display: "grid", gridTemplateColumns: "48px minmax(0,1fr)", gap: 10, padding: "8px 0", borderTop: "1px solid " + T.line }}>
    <span style={{ fontSize: FZ.xs, color: T.ink500, fontVariantNumeric: "tabular-nums", paddingTop: 2 }}>{hm(e.t)}</span>
    <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{e.by || e.email || "Quelqu'un"}</b>
        <Pill tone={SRC_TONE[e.src] || "neutral"} emo={false}>{SRC_LABEL[e.src] || e.src}</Pill>
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{(e.n || ch.length) + " changement" + ((e.n || ch.length) > 1 ? "s" : "")}</span>
      </span>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 2 }}>
        {shown.map((c, i) => <li key={i} style={{ fontSize: FZ.xs, color: T.ink700, lineHeight: 1.45, overflowWrap: "anywhere" }}>
          <span style={{ color: T.ink900 }}>{c.k}</span> : <span style={{ color: T.ink500 }}>{val(c.a)}</span> → <span style={{ color: T.ink900, fontWeight: 500 }}>{val(c.b)}</span></li>)}
      </ul>
      {!all && ch.length > shown.length && <button type="button" onClick={() => setAll(true)} style={{ ...linkBtn(), alignSelf: "flex-start", fontSize: FZ.xs }}>Voir les {ch.length - shown.length} autres</button>}
      {all && (e.n || 0) > ch.length && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>et {e.n - ch.length} de plus, non détaillés</span>}
    </div>
  </li>;
}

export function PjLogPanel({ pj }) {
  const list = usePjLog(pj);
  const [src, setSrc] = useState("all");
  const counts = useMemo(() => { const c = {}; (list || []).forEach(e => { c[e.src] = (c[e.src] || 0) + 1; }); return c; }, [list]);
  const days = useMemo(() => { const m = new Map(); (list || []).filter(e => src === "all" || e.src === src).forEach(e => { const k = dayKey(e.t); if (!m.has(k)) m.set(k, []); m.get(k).push(e); }); return [...m.entries()]; }, [list, src]);
  if (list == null) return <div role="status" style={{ fontSize: FZ.sm, color: T.ink500, padding: "8px 0" }}>Chargement du journal…</div>;
  const opts = [["all", "Tout", list.length], ...Object.keys(SRC_LABEL).filter(k => counts[k]).map(k => [k, SRC_LABEL[k], counts[k]])];
  return <section aria-label={"Journal de " + pj} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    {list.length > 0 && <ChipGroup label="Source des modifications" options={opts} value={src} onChange={setSrc} />}
    {list.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink700, background: T.surface, borderRadius: 12, padding: "12px 14px" }}>Aucune modification notée pour {pj} depuis l'ouverture du journal</div>
      : days.map(([k, L]) => <div key={k}>
        <div style={{ margin: "6px 0 2px", fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{dayLabel(k)}</div>
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>{L.map((e, i) => <Entry key={e.id || i} e={e} />)}</ul>
      </div>)}
    <p style={{ margin: "4px 0 0", fontSize: FZ.xs, color: T.ink500, lineHeight: 1.45 }}>Le journal note le passeport, la RAI, la fiche de lancement de fab et les achats depuis la V712 (une ligne par série de saisies) ; les dates du planning sont dans la page Modifications</p>
  </section>;
}
