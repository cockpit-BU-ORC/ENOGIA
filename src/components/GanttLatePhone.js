// v841 (lot 5 du téléphone, maquette maquettes-design/v841-telephone-lot5.html validée : « Go, lot 5 ») : Gantt › Retards sous 700 px.
// Une carte par PJ, la plus en retard d'abord (lateCards de src/calPhone.js, testé) : écart du départ en chiffre (rouge seulement s'il
// est mauvais), petite frise du PJ seul (départ initial en pointillé et losange creux, tâches du planning, départ en losange plein,
// trait d'aujourd'hui), puis la part déclarée / à expliquer (gris déclaré, hachuré rouge à expliquer, comme GapBar). Toucher = fiche.
// « Voir la frise » ramène la frise de l'ordinateur (colonne réduite à la plaque et à l'écart).
import React, { useMemo, useState } from "react";
import { T, FZF, btn } from "../theme";
import { getPjMeta, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { Chip } from "./SharedUI";
import { lateCards, LATE_FILTERS, pctIn } from "../calPhone";
import { phaseStyle } from "./CalendarMachines";

const fd = s => new Date(s + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const small = { fontSize: FZF.xs, get color() { return T.ink500; } }; // v857 : accesseur (suit le clair / sombre)

export function GanttLatePhone({ data, delays, onOpen, onFrise }) {
  const today = toLocalISO(new Date());
  const all = useMemo(() => lateCards(data, delays), [data, delays]);
  const [f, setF] = useState(() => all.some(LATE_FILTERS.late) ? "late" : "all");
  const list = all.filter(LATE_FILTERS[f]);
  const n = k => all.filter(LATE_FILTERS[k]).length;
  return <section className="e-glate" aria-label="Retards des PJ" style={{ padding: "12px 12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
    <div role="group" aria-label="PJ affichés" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
      {[["late", "En retard"], ["explain", "À expliquer"], ["all", "Tous"]].map(([k, l]) => <Chip key={k} on={f === k} onClick={() => setF(k)} count={n(k)} style={{ flex: "none", minHeight: 36 }}>{l}</Chip>)}
    </div>
    {!list.length && <div style={{ ...small, padding: "8px 2px" }}>{f === "late" ? "Aucun PJ en retard sur son départ initial" : f === "explain" ? "Tous les retards sont expliqués" : "Aucun PJ avec un planning initial"}</div>}
    {list.map(c => { const m = getPjMeta(c.pj, c.r), bad = c.drift > 3, x = d => pctIn(c.span, d), ops = c.ops.filter(o => o.b >= c.span.from && o.a <= c.span.to);
      const a0 = ops.length ? x(ops[0].a) : x(c.dep), tot = Math.max(1, c.declared + c.unexplained);
      return <button key={c.pj} type="button" onClick={() => onOpen(c.pj)} aria-label={c.pj + (c.drift ? ", départ décalé de " + c.drift + " jours" : ", à l'heure") + ". Ouvrir la fiche"}
        style={{ background: T.card, borderRadius: 14, padding: "10px 12px", boxShadow: T.shadowCard, border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900, width: "100%", boxSizing: "border-box" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={c.pj} />
          <span style={{ flex: 1, minWidth: 0, fontSize: FZF.sm, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : ""}</span>
          <b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZF.lg, color: bad ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{c.drift === 0 ? "à l'heure" : (c.drift > 0 ? "+" : "−") + Math.abs(c.drift) + " j"}</b></span>
        <span aria-hidden="true" style={{ display: "block", position: "relative", height: 30, margin: "8px 0 2px" }}>
          {c.drift !== 0 && <i style={{ position: "absolute", top: 8, left: a0 + "%", width: Math.max(0, x(c.init) - a0) + "%", borderTop: "2px dotted " + T.ink500 }} />}
          {c.drift !== 0 && <i style={{ position: "absolute", top: 4, left: "calc(" + x(c.init) + "% - 5px)", width: 9, height: 9, transform: "rotate(45deg)", boxShadow: "inset 0 0 0 2px " + T.ink500 }} />}
          {ops.map((o, k) => <i key={k} style={{ position: "absolute", top: 16, height: 8, left: x(o.a) + "%", width: Math.max(1, x(o.b) - x(o.a)) + "%", background: o.b < today ? T.ink300 : phaseStyle(o.ph).solid, borderRadius: 2 }} />)}
          <i style={{ position: "absolute", top: 14, left: "calc(" + x(c.dep) + "% - 6px)", width: 11, height: 11, transform: "rotate(45deg)", background: bad ? T.red600 : T.ink900 }} />
          {today >= c.span.from && today <= c.span.to && <i style={{ position: "absolute", top: 0, bottom: 0, left: x(today) + "%", width: 1, background: T.ink900 }} />}
        </span>
        <span style={{ display: "flex", justifyContent: "space-between", gap: 8, ...small }}><span>{c.drift ? "prévu au départ le " + fd(c.init) : "départ initial tenu"}</span><span style={{ color: bad ? T.red600 : T.ink700, whiteSpace: "nowrap" }}>départ {fd(c.dep)}</span></span>
        {c.drift > 0 && <>
          <span aria-hidden="true" style={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden", marginTop: 8, background: T.surfaceAlt }}>
            {c.declared > 0 && <i style={{ width: Math.min(c.declared, tot) / tot * 100 + "%", background: T.ink300 }} />}
            {c.unexplained > 0 && <i style={{ width: c.unexplained / tot * 100 + "%", backgroundImage: "repeating-linear-gradient(45deg," + T.red600 + " 0 3px,transparent 3px 6px)" }} />}</span>
          <span style={{ display: "block", ...small, marginTop: 4 }}>{c.declared > 0 ? c.declared + " j déclaré" + (c.declared > 1 ? "s" : "") : "rien de déclaré"}{" · "}
            {c.unexplained > 0 ? <b style={{ color: T.red600, fontWeight: 500 }}>{c.unexplained} j à expliquer</b> : "tout est expliqué"}</span></>}
      </button>; })}
    <button type="button" onClick={onFrise} style={{ ...btn("sec", "md"), alignSelf: "center", minHeight: 44, marginTop: 4 }}>Voir la frise</button>
  </section>;
}
