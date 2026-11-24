// v550 (demandé : « créer une preview avant publication pour voir les impacts facilement ») : pour chaque PJ que la publication
// change, deux frises sur le même axe — le planning actuel (trait gris) et le brouillon (couleurs des étapes) — et l'écart du départ.
// Trié par écart du départ, le plus grand d'abord. Lecture seule : « Publier » reste dans la fenêtre.
import React, { useMemo } from "react";
import { T, FZ, stageSoft } from "../theme";
import { dayNum } from "./engine";

const fd = iso => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "—");
// Segments d'une ligne du planning : production (arrivée → tests), tests, packing (fin des tests → fin prod), départ (jalon)
function segs(r) {
  if (!r) return [];
  const out = [], a = r.arrivee, t = r.tests, tf = r.testsFin || r.tests, fp = r.finProd;
  if (a && (t || fp)) out.push({ k: "production", a, b: t || fp });
  if (t) out.push({ k: "tests", a: t, b: tf });
  if (tf && fp && fp > tf) out.push({ k: "finProd", a: tf, b: fp });
  return out;
}
export function PublishPreview({ rows, pubRows, changes }) {
  const data = useMemo(() => {
    const cur = {}, nxt = {}; (rows || []).forEach(r => { cur[r.pj] = r; }); (pubRows || []).forEach(r => { nxt[r.pj] = r; });
    const pjs = [...new Set((changes || []).filter(c => c.field !== "heuresAtelier" && c.field !== "heuresAutom").map(c => c.pj))];
    const list = pjs.map(pj => { const a = cur[pj], b = nxt[pj], dd = a && b && a.depart && b.depart ? dayNum(b.depart) - dayNum(a.depart) : null; return { pj, a, b, dd }; })
      .sort((x, y) => Math.abs(y.dd || 0) - Math.abs(x.dd || 0) || String(x.pj).localeCompare(String(y.pj), "fr", { numeric: true }));
    const all = list.flatMap(x => [x.a, x.b]).filter(Boolean).flatMap(r => [r.arrivee, r.tests, r.testsFin, r.finProd, r.depart]).filter(Boolean).map(dayNum);
    return { list, lo: all.length ? Math.min(...all) : 0, hi: all.length ? Math.max(...all) + 1 : 1 };
  }, [rows, pubRows, changes]);
  if (!data.list.length) return null;
  const S = stageSoft(), span = Math.max(1, data.hi - data.lo), pos = iso => ((dayNum(iso) - data.lo) / span) * 100;
  const later = data.list.filter(x => x.dd > 0).length, earlier = data.list.filter(x => x.dd < 0).length;
  const bar = (r, draft) => <div style={{ position: "relative", height: 10 }}>
    {segs(r).map(s => <span key={s.k} title={(draft ? "Brouillon" : "Actuel") + " · " + { production: "Production", tests: "Tests", finProd: "Packing" }[s.k] + " du " + fd(s.a) + " au " + fd(s.b)}
      style={{ position: "absolute", top: draft ? 1 : 3, height: draft ? 8 : 4, left: pos(s.a) + "%", width: Math.max(0.6, pos(s.b) - pos(s.a)) + "%", borderRadius: 2, background: draft ? S[s.k].solid : T.ink300, opacity: draft ? 1 : 0.55 }} />)}
    {r && r.depart && <span aria-hidden="true" style={{ position: "absolute", top: 0, left: "calc(" + pos(r.depart) + "% - 4px)", width: 8, height: 8, marginTop: 1, transform: "rotate(45deg)", background: draft ? S.depart.solid : T.ink300 }} />}
  </div>;
  return <section aria-label="Aperçu des impacts" style={{ marginTop: 10 }}>
    <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500, marginBottom: 6 }}>
      <b style={{ fontSize: FZ.sm, color: T.ink900, fontWeight: 600 }}>Aperçu des impacts · {data.list.length} PJ</b>
      {later > 0 && <span style={{ color: T.red500, fontWeight: 600 }}>{later} départ{later > 1 ? "s" : ""} plus tard</span>}
      {earlier > 0 && <span style={{ color: T.emerald600, fontWeight: 600 }}>{earlier} plus tôt</span>}
      <span style={{ marginLeft: "auto", display: "inline-flex", gap: 10, alignItems: "center" }}>
        <span><i style={{ display: "inline-block", width: 16, height: 4, borderRadius: 2, background: T.ink300, opacity: .55, verticalAlign: "middle", marginRight: 4 }} />actuel</span>
        <span><i style={{ display: "inline-block", width: 16, height: 8, borderRadius: 2, background: S.production.solid, verticalAlign: "middle", marginRight: 4 }} />brouillon</span>
        <span><i style={{ display: "inline-block", width: 7, height: 7, transform: "rotate(45deg)", background: S.depart.solid, marginRight: 4 }} />départ</span></span>
    </div>
    <div style={{ border: "1px solid " + T.line, borderRadius: 12, maxHeight: 260, overflow: "auto" }}>
      {data.list.map((x, i) => <div key={x.pj} style={{ display: "grid", gridTemplateColumns: "84px minmax(0,1fr) 120px", gap: 10, alignItems: "center", padding: "6px 10px", borderTop: i ? "1px solid " + T.line : "none" }}>
        <span style={{ fontFamily: T.fontMono, fontWeight: 600, fontSize: FZ.xs, color: T.teal600 }}>{x.pj}</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>{bar(x.a, false)}{bar(x.b, true)}</div>
        <span style={{ fontSize: FZ.xs, textAlign: "right", fontVariantNumeric: "tabular-nums", color: x.dd > 0 ? T.red500 : x.dd < 0 ? T.emerald600 : T.ink500, fontWeight: x.dd ? 600 : 500 }}>
          {x.dd == null ? (x.b && x.b.depart ? "départ " + fd(x.b.depart) : "—") : x.dd === 0 ? "départ inchangé" : "départ " + fd(x.b.depart) + " (" + (x.dd > 0 ? "+" : "−") + Math.abs(x.dd) + " j)"}</span>
      </div>)}
    </div>
  </section>;
}
