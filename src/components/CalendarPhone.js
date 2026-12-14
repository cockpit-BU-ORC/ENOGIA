// v841 (lot 5 du téléphone, maquette maquettes-design/v841-telephone-lot5.html validée : « Go, lot 5 ») : le Calendrier sous 700 px.
// Jours : un jour à la fois (bande des 5 jours ouvrés, ‹ › par semaine) ; « En cours » PJ par PJ (phase, jour N / M, fin en mots,
// barre d'avancement) puis les jalons du jour ; un jour fermé ou des PJ sans production se disent en une ligne ; les administrateurs
// ouvrent le menu de production du jour par « Production de ce jour… » (même DayProdMenu que l'ordinateur).
// Semaines et Mois : l'agenda des jalons (départ, arrivée, FAT client, NOBO) rangé par semaine ou par mois, filtres rapides.
// Calculs dans src/calPhone.js (testé). Toucher une carte ouvre la fiche du PJ.
import React, { useMemo, useState } from "react";
import { T, FZF, btn } from "../theme";
import { getPjMeta, PjPlate } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { isClosedDay } from "../workDays";
import { Segmented, Chip } from "./SharedUI";
import { dayItems, nextJalon, agenda, countKinds, addIso, mondayIso } from "../calPhone";
import { phaseStyle, JalMark, PHASE_LABEL } from "./CalendarMachines";

const dOf = s => new Date(s + "T12:00:00");
const fd = s => dOf(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const wd = s => dOf(s).toLocaleDateString("fr-FR", { weekday: "short" });
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const JW = { arr: "arrivée", fat: "FAT client", nobo: "visite NOBO", dep: "départ" };
const SCALES = [["J", "Jours"], ["S", "Semaines"], ["M", "Mois"]];
const card = () => ({ background: T.card, borderRadius: 14, padding: "10px 12px", boxShadow: T.shadowCard, boxSizing: "border-box" });
const cardBtn = () => ({ ...card(), display: "block", width: "100%", border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900, marginBottom: 6 });
const sec = { display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "14px 2px 6px", fontSize: FZF.sm, fontWeight: 600, get color() { return T.ink900; } }; // v857 : accesseurs (suivent le clair / sombre)
const small = { fontSize: FZF.xs, fontWeight: 400, get color() { return T.ink500; } };
const ell = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export function CalendarPhone({ data, onSelectPj, closurePeriods, productionExclusions, canEditDays, onDay, filters, scale, setScale }) {
  const today = toLocalISO(new Date());
  const [mon, setMon] = useState(() => mondayIso(today)), [day, setDay] = useState(() => { const w = dOf(today).getDay(); return w === 0 || w === 6 ? addIso(mondayIso(today), 7) : today; });
  const [kind, setKind] = useState("all"), [fOpen, setFOpen] = useState(false);
  const days = useMemo(() => [0, 1, 2, 3, 4].map(k => addIso(mon, k)), [mon]);
  const goWeek = n => { const m = addIso(mon, 7 * n); setMon(m); setDay(m <= today && today <= addIso(m, 4) ? today : m); };
  const D = useMemo(() => scale === "J" ? dayItems(data, day, closurePeriods) : null, [scale, data, day, closurePeriods]);
  const busy = useMemo(() => scale === "J" ? new Set(days.filter(d => { const x = dayItems(data, d, closurePeriods); return x.items.length || x.jal.length; })) : new Set(), [scale, data, days, closurePeriods]);
  const nx = useMemo(() => scale === "J" ? nextJalon(data, day, 10) : null, [scale, data, day]);
  const G = useMemo(() => scale === "J" ? [] : agenda(data, scale === "M" ? today.slice(0, 8) + "01" : mondayIso(today), scale === "M" ? "month" : "week", scale === "M" ? 6 : 10, kind), [scale, data, today, kind]);
  const cnt = useMemo(() => scale === "J" || !G.length ? null : countKinds(data, G[0].a, G[G.length - 1].b), [scale, data, G]);
  const closed = isClosedDay(closurePeriods, day), offPjs = Object.keys(productionExclusions || {}).filter(pj => (productionExclusions[pj] || []).includes(day));
  const open = pj => onSelectPj && onSelectPj(pj);
  const nameOf = r => { const m = getPjMeta(r.pj, r); return m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : ""; };
  const navBtn = { ...btn("ghost", "sm"), minWidth: 44, minHeight: 44, fontSize: FZF.lg };
  const groupTitle = g => scale === "M" ? cap(dOf(g.a).toLocaleDateString("fr-FR", { month: "long", year: dOf(g.a).getFullYear() === dOf(today).getFullYear() ? undefined : "numeric" }))
    : (g.a <= today && today <= g.b ? "Cette semaine · " : "") + fd(g.a) + " → " + fd(addIso(g.a, 4));
  return <section className="e-calp" aria-label="Calendrier" style={{ padding: "12px 12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <Segmented label="Échelle du calendrier" size="md" value={scale} onChange={setScale} options={SCALES} />
      <button type="button" aria-expanded={fOpen} onClick={() => setFOpen(!fOpen)} style={{ ...btn("sec", "sm"), marginLeft: "auto", minHeight: 36 }}>Filtres</button>
    </div>
    {fOpen && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{filters}</div>}
    {scale === "J" ? <>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <button type="button" onClick={() => goWeek(-1)} aria-label="Semaine précédente" style={navBtn}>‹</button>
        <b aria-live="polite" style={{ flex: 1, textAlign: "center", fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZF.lg }}>{fd(days[0])} → {fd(days[4])}</b>
        <button type="button" onClick={() => goWeek(1)} aria-label="Semaine suivante" style={navBtn}>›</button>
        {mondayIso(today) !== mon && <button type="button" onClick={() => { setMon(mondayIso(today)); setDay(today); }} style={{ ...btn("ghost", "sm"), minHeight: 44 }}>Aujourd'hui</button>}
      </div>
      <div role="group" aria-label="Jour affiché" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 6 }}>
        {days.map(d => { const on = d === day, t = d === today, cl = isClosedDay(closurePeriods, d);
          return <button key={d} type="button" aria-pressed={on} aria-current={t ? "date" : undefined} aria-label={dOf(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + (t ? ", aujourd'hui" : "") + (cl ? ", atelier fermé" : "")}
            onClick={() => setDay(d)} style={{ border: "none", borderRadius: 12, minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, cursor: "pointer", fontFamily: T.font, fontSize: FZF.xs,
              background: on ? T.ink900 : T.card, color: on ? T.card : T.ink500, boxShadow: on ? "none" : T.shadowCard, opacity: cl && !on ? 0.6 : 1 }}>
            {wd(d)}<b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZF.lg, color: on ? T.card : T.ink900, textDecoration: t ? "underline" : "none", textUnderlineOffset: 3 }}>{dOf(d).getDate()}</b>
            <i aria-hidden="true" style={{ width: 5, height: 5, borderRadius: "50%", background: busy.has(d) ? "currentColor" : "transparent", opacity: .7 }} /></button>; })}
      </div>
      <div style={sec}><span>{day === today ? "En cours aujourd'hui" : "En cours le " + wd(day) + " " + fd(day)}</span><span style={small}>{closed ? "atelier fermé" : D.items.length + " PJ"}</span></div>
      {closed && <div style={{ ...small, padding: "8px 12px", border: "1px dashed " + T.line, borderRadius: 12 }}>Atelier fermé ce jour-là</div>}
      {!closed && !D.items.length && <div style={{ ...small, padding: "8px 2px" }}>Aucune tâche d'atelier ce jour-là</div>}
      {D.items.map(it => { const o = it.op, p = phaseStyle(o.ph), meta = nameOf(it.r), pct = it.tot ? Math.round(it.n / it.tot * 100) : 0, isMain = PHASE_LABEL[o.ph] === o.label;
        return <button key={it.pj} type="button" onClick={() => open(it.pj)} aria-label={it.pj + " · " + o.label + " jusqu'au " + fd(o.b) + ". Ouvrir la fiche"} style={cardBtn()}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><PjPlate pj={it.pj} /><span style={{ ...ell, flex: 1, fontSize: FZF.sm, fontWeight: 500 }}>{meta}</span>{it.dep && <span style={{ ...small, whiteSpace: "nowrap" }}>départ {fd(it.dep)}</span>}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontSize: FZF.sm }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: p.solid, flex: "none" }} />
            <b style={{ fontWeight: 600 }}>{isMain ? o.label : PHASE_LABEL[o.ph]}</b>{!isMain && <span style={{ ...ell, color: T.ink700 }}>{o.label}</span>}{it.tot > 1 && <span style={{ color: T.ink700, whiteSpace: "nowrap" }}>jour {it.n} / {it.tot}</span>}
            <span style={{ ...small, marginLeft: "auto", whiteSpace: "nowrap" }}>{o.b === day ? "dernier jour" : "jusqu'au " + fd(o.b)}</span></span>
          {it.more.length > 0 && <span style={{ display: "block", ...small, marginTop: 2 }}>en même temps : {it.more.map(m => m.label).join(", ")}</span>}
          <span aria-hidden="true" style={{ display: "block", height: 6, borderRadius: 3, background: T.surfaceAlt, marginTop: 6, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: pct + "%", background: p.solid }} /></span>
        </button>; })}
      {offPjs.length > 0 && <div style={{ ...small, padding: "8px 12px", border: "1px dashed " + T.line, borderRadius: 12 }}>Pas de production ce jour-là : {offPjs.join(", ")}</div>}
      <div style={sec}><span>Jalons du jour</span><span style={small}>{D.jal.length || "aucun"}</span></div>
      {D.jal.length ? <div style={{ ...card(), padding: "2px 12px" }}>{D.jal.map((j, i) => <button key={j.pj + j.k} type="button" onClick={() => open(j.pj)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 48, border: "none", borderTop: i ? "1px solid " + T.line : "none", background: "transparent", cursor: "pointer", fontFamily: T.font, color: T.ink900, textAlign: "left", padding: 0 }}>
          <JalMark k={j.k} /><PjPlate pj={j.pj} /><span style={{ fontSize: FZF.sm }}>{JW[j.k]}</span><span style={{ ...ell, ...small, flex: 1 }}>{nameOf(j.r)}</span></button>)}</div>
        : nx ? <div style={{ ...small, padding: "0 2px" }}>Prochain : {JW[nx.k]} de {nx.pj}, {dOf(nx.d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })}</div> : null}
      {canEditDays && onDay && <button type="button" onClick={e => onDay({ iso: day, x: e.clientX, y: e.clientY })} style={{ alignSelf: "flex-start", border: "none", background: "transparent", padding: "10px 2px", minHeight: 44, color: T.ink900, textDecoration: "underline", textUnderlineOffset: 3, fontSize: FZF.sm, fontFamily: T.font, cursor: "pointer" }}>Production de ce jour…</button>}
    </> : <>
      <div role="group" aria-label="Jalons affichés" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
        {[["all", "Tous les jalons"], ["dep", "Départs"], ["arr", "Arrivées"], ["visit", "Visites"]].map(([k, l]) => <Chip key={k} on={kind === k} onClick={() => setKind(k)} count={k === "all" || !cnt ? undefined : cnt[k]} style={{ flex: "none", minHeight: 36 }}>{l}</Chip>)}
      </div>
      {G.map(g => <div key={g.a}>
        <div style={sec}><span style={g.a <= today && today <= g.b ? { textDecoration: "underline", textUnderlineOffset: 4 } : undefined}>{groupTitle(g)}</span><span style={small}>{g.items.length ? g.items.length + " jalon" + (g.items.length > 1 ? "s" : "") : "aucun jalon"}</span></div>
        {g.items.length > 0 && <div style={{ ...card(), padding: "2px 12px" }}>{g.items.map((j, i) => { const late = j.k === "dep" && Number(j.r.drift) > 3;
          return <button key={j.pj + j.k + j.d} type="button" onClick={() => open(j.pj)} aria-label={j.pj + " · " + JW[j.k] + " le " + fd(j.d) + ". Ouvrir la fiche"}
            style={{ display: "grid", gridTemplateColumns: "58px 12px minmax(0,1fr)", gap: 10, alignItems: "center", width: "100%", minHeight: 52, border: "none", borderTop: i ? "1px solid " + T.line : "none", background: "transparent", cursor: "pointer", fontFamily: T.font, color: T.ink900, textAlign: "left", padding: "4px 0" }}>
            <span style={{ fontSize: FZF.sm, color: j.d < today ? T.ink500 : T.ink700 }}>{wd(j.d)} {dOf(j.d).getDate()}</span><JalMark k={j.k} />
            <span style={{ minWidth: 0 }}><span style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={j.pj} /><span style={{ fontSize: FZF.sm }}>{JW[j.k]}</span>{late && <b style={{ fontSize: FZF.sm, fontWeight: 500, color: T.red600 }}>+{j.r.drift} j</b>}</span>
              <span style={{ display: "block", ...ell, ...small, marginTop: 2 }}>{[nameOf(j.r), getPjMeta(j.r.pj, j.r).pays].filter(x => x && x !== "—").join(" · ")}</span></span></button>; })}</div>}
      </div>)}
    </>}
  </section>;
}
