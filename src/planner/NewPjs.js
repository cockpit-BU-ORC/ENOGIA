// v523 (maquette v522-planificateur.html : « la demande de PJ est top ») : « Nouveaux PJ » — un projet et une ou plusieurs machines (ORC),
// chacune avec sa gamme (durées et heures du modèle de la gamme) et son banc ; placées derrière le dernier PJ de l'ordo (par défaut),
// après un PJ choisi ou à une date d'arrivée ; à la suite les unes des autres ou en même temps. Avant d'ajouter : les dates calculées
// par le moteur pour chaque machine et le nombre de PJ dont le départ bouge. Un PJ déjà dans le planning (une seule machine) reprend ses dates.
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel } from "../theme";
import { AF } from "../autoFocusOk";
import { schedule, newPjPlan, addPj, nodeKey, pjDates, dayNum, isoOfDay } from "./engine";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const tplOf = (plan, g) => { const t = ((plan.templates || {})[g]) || {}, v = (k, f, d) => (t[k] && t[k][f] != null ? t[k][f] : d);
  return { durs: { production: v("production", "dur", 15), tests: v("tests", "dur", 3), finProd: v("finProd", "dur", 5) }, works: { production: v("production", "work", null), finProd: v("finProd", "work", null) } }; };

export function NewPjsDialog({ plan, rows, cal, onClose, onApply }) {
  const gammes = useMemo(() => [...new Set([...(rows || []).map(r => r && r.gamme).filter(Boolean), ...Object.keys(plan.templates || {})])].sort(), [rows, plan]);
  const [code, setCode] = useState(""), [nom, setNom] = useState(""), [machines, setMachines] = useState([{ gamme: "", banc: 1 }]);
  const [where, setWhere] = useState("last"), [afterPj, setAfterPj] = useState(""), [date, setDate] = useState(""), [together, setTogether] = useState(false), [err, setErr] = useState("");
  const sched0 = useMemo(() => schedule(plan, cal), [plan, cal]);
  const prodEnd = pj => { const n = sched0.nodes[nodeKey(pj, "production")]; return n && n.finish; };
  const nextDay = iso => cal.dateOf(cal.idxOnOrAfter(isoOfDay(dayNum(iso) + 1)));
  const lastPj = useMemo(() => { let best = null; plan.pjs.forEach(p => { const f = prodEnd(p.pj); if (f && (!best || f > best.f)) best = { pj: p.pj, f }; }); return best; }, [plan, sched0]); // eslint-disable-line react-hooks/exhaustive-deps -- prodEnd ne lit que sched0 (listé)
  const base = code.trim().toUpperCase(), fromRow = machines.length === 1 && (rows || []).find(r => r && String(r.pj).toUpperCase() === base && !plan.pjs.some(p => p.pj === r.pj));
  const codes = machines.length === 1 ? [base] : machines.map((m, i) => base + "-" + (i + 1));
  const start0 = where === "date" ? date : where === "after" ? (afterPj && prodEnd(afterPj) ? nextDay(prodEnd(afterPj)) : "") : (lastPj ? nextDay(lastPj.f) : cal.dateOf(cal.idxOnOrAfter(new Date().toISOString().slice(0, 10))));
  // le plan proposé, machine par machine (à la suite : chacune arrive le jour ouvré qui suit la fin de production de la précédente)
  const res = useMemo(() => {
    if (!base || fromRow) return null; if (codes.some(c => plan.pjs.some(p => p.pj === c))) return { err: codes.find(c => plan.pjs.some(p => p.pj === c)) + " est déjà dans le plan" };
    if (!start0) return { err: where === "after" ? "Choisissez le PJ après lequel placer les machines" : "Choisissez la date d'arrivée" };
    let np = plan, st = start0, s = null;
    machines.forEach((m, i) => { const t = tplOf(plan, m.gamme); np = newPjPlan(np, cal, { pj: codes[i], nomProjet: nom.trim() || null, gamme: m.gamme || null, start: st, banc: m.banc, tester: "testeur", durs: t.durs, works: { production: t.works.production == null ? undefined : t.works.production, finProd: t.works.finProd == null ? undefined : t.works.finProd } });
      if (!together) { s = schedule(np, cal); const f = s.nodes[nodeKey(codes[i], "production")]; if (f && f.finish) st = nextDay(f.finish); } });
    s = schedule(np, cal);
    const moved = plan.pjs.filter(p => { const a = pjDates(sched0, p.pj).depart, b = pjDates(s, p.pj).depart; return a && b && a !== b; }).length;
    return { np, s, moved };
  }, [plan, cal, base, fromRow, machines, nom, start0, together, where]); // eslint-disable-line react-hooks/exhaustive-deps -- tplOf et codes découlent de plan et machines (listés)
  const ok = () => { if (!base) { setErr("Saisissez le n° du projet"); return; }
    if (fromRow) { onApply(addPj(plan, fromRow.pj, fromRow, cal), fromRow.pj, [fromRow.pj]); onClose(); return; }
    if (!res || res.err) { setErr((res && res.err) || "Rien à ajouter"); return; }
    onApply(res.np, codes[0], codes); onClose(); };
  const setM = (i, patch) => setMachines(L => L.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const inp = { height: 36, borderRadius: 10, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, padding: "0 10px", font: "inherit", fontSize: 14, boxSizing: "border-box", width: "100%" };
  const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 };
  const box = { background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 };
  const h3 = (n, t, s) => <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>{n && <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 999, background: T.ink900, color: T.card, display: "grid", placeItems: "center", fontSize: 12 }}>{n}</span>}{t}{s && <small style={{ marginLeft: "auto", fontWeight: 500, fontSize: 12, color: T.ink500 }}>{s}</small>}</h3>;
  const opt = (k, title, sub, extra) => <label key={k} style={{ display: "grid", gridTemplateColumns: "20px minmax(0,1fr)", gap: 10, padding: "9px 10px", borderRadius: 12, background: where === k ? T.surfaceAlt : T.surface, boxShadow: where === k ? "inset 0 0 0 2px " + T.ink900 : "none", cursor: "pointer" }}>
    <input type="radio" name="np-where" checked={where === k} onChange={() => { setWhere(k); setErr(""); }} style={{ marginTop: 2 }} /><span><b style={{ fontWeight: 600, display: "block" }}>{title}</b><span style={{ fontSize: 12, color: T.ink500 }}>{sub}</span>{where === k && extra}</span></label>;
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(8,12,28,.28)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
    <div role="dialog" aria-modal="true" aria-label="Nouveaux PJ" style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(1180px, 100%)", maxHeight: "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "16px 20px 8px" }}><span style={{ flex: 1 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 600 }}>Nouveaux PJ</b>
        <span style={{ color: T.ink500 }}>un projet, une ou plusieurs machines ; elles entrent dans le brouillon, rien n'est publié</span></span>
        <button type="button" onClick={onClose} style={btn("sec", "sm")}>Fermer</button></div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)", gap: 14, padding: "6px 20px 14px" }} className="np-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={box}>{h3(1, "Le projet", fromRow ? fromRow.pj + " est dans le planning : ses dates sont reprises" : base ? base + " n'est pas encore dans le plan" : "")}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
              <label style={lab}>N° du projet<input autoFocus={AF} value={code} onChange={e => { setCode(e.target.value); setErr(""); }} placeholder="PJ912" style={{ ...inp, fontFamily: T.fontMono }} /></label>
              <label style={lab}>Client · site<input value={nom} onChange={e => setNom(e.target.value)} placeholder="Client / site" style={inp} /></label></div></div>
          {!fromRow && <div style={box}>{h3(2, "Les machines", "une ligne par ORC · durées du modèle de la gamme")}
            {machines.map((m, i) => { const t = tplOf(plan, m.gamme);
              return <div key={i} style={{ display: "grid", gridTemplateColumns: "96px 140px minmax(0,1fr) 96px 30px", gap: 8, alignItems: "center", padding: 8, borderRadius: 12, background: T.surface }}>
                <span style={{ fontFamily: T.fontDisplay, fontWeight: 600 }}>{codes[i] || "—"}</span>
                <select value={m.gamme} onChange={e => setM(i, { gamme: e.target.value })} aria-label={"Gamme de la machine " + (i + 1)} style={inp}><option value="">Gamme…</option>{gammes.map(g => <option key={g} value={g}>{g}</option>)}</select>
                <span style={{ fontSize: 12, color: T.ink700 }}>Prod. <b>{t.durs.production} j{t.works.production != null ? " · " + t.works.production + " h" : ""}</b> · tests <b>{t.durs.tests} j</b> · packing <b>{t.durs.finProd} j</b></span>
                <select value={m.banc} onChange={e => setM(i, { banc: Number(e.target.value) })} aria-label={"Banc de la machine " + (i + 1)} style={inp}><option value={1}>Banc 1</option><option value={2}>Banc 2</option></select>
                <button type="button" disabled={machines.length < 2} title={machines.length < 2 ? "Il faut au moins une machine" : "Retirer cette machine"} aria-label={"Retirer la machine " + (i + 1)} onClick={() => setMachines(L => L.filter((_, j) => j !== i))} style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", fontSize: 16, minHeight: 28 }}>✕</button>
              </div>; })}
            <button type="button" onClick={() => setMachines(L => [...L, { gamme: (L[L.length - 1] || {}).gamme || "", banc: L.length % 2 ? 2 : 1 }])} style={{ height: 36, borderRadius: 12, border: "1px dashed " + T.fieldLine, background: "transparent", color: T.ink700, fontWeight: 500, cursor: "pointer", font: "inherit" }}>＋ Ajouter un ORC</button>
            {machines.length > 1 && <div role="group" aria-label="Les machines du projet" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><span style={{ color: T.ink500 }}>Les machines du projet</span>
              {[[false, "à la suite"], [true, "en même temps"]].map(([v, l]) => <button key={l} type="button" aria-pressed={together === v} onClick={() => setTogether(v)} style={{ ...btn(together === v ? "pri" : "sec", "sm") }}>{l}</button>)}</div>}
          </div>}
          {!fromRow && <div style={box}>{h3(3, "Où les placer dans l'ordo")}
            {opt("last", "Derrière le dernier PJ de l'ordo", lastPj ? "après " + lastPj.pj + " (fin de production le " + fd(lastPj.f) + ") : arrivée le " + fd(nextDay(lastPj.f)) : "le plan est vide : à partir d'aujourd'hui")}
            {opt("after", "Après un PJ choisi", "arrivée le jour ouvré qui suit la fin de sa production", <select value={afterPj} onChange={e => setAfterPj(e.target.value)} aria-label="PJ après lequel placer" style={{ ...inp, marginTop: 6, maxWidth: 260 }}><option value="">Choisir un PJ…</option>{plan.pjs.map(p => <option key={p.pj} value={p.pj}>{p.pj}{p.nomProjet ? " · " + p.nomProjet : ""}</option>)}</select>)}
            {opt("date", "À une date d'arrivée", "pour un client qui impose sa date ; le planificateur signale les conflits", <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Date d'arrivée" style={{ ...inp, marginTop: 6, maxWidth: 200 }} />)}
          </div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={box}>{h3(null, "Ce que ça donne", "calculé par le planificateur")}
            {fromRow ? <span style={{ color: T.emerald600, fontWeight: 500 }}>{fromRow.pj} est déjà dans le planning : ses dates et ses heures sont reprises telles quelles.</span>
              : !res ? <span style={{ color: T.ink500 }}>Saisissez le n° du projet et la gamme des machines</span>
              : res.err ? <span style={{ color: T.amber600 }}>{res.err}</span>
              : <><div style={{ display: "grid", gridTemplateColumns: "96px repeat(4, minmax(0,1fr))", gap: 6, fontSize: 12, color: T.ink500 }}><span /><span>Arrivée</span><span>Production</span><span>Tests</span><span>Départ</span></div>
                {codes.map(c => { const d = pjDates(res.s, c), b = (res.np.pjs.find(p => p.pj === c) || { steps: {} }).steps.tests;
                  return <div key={c} style={{ display: "grid", gridTemplateColumns: "96px repeat(4, minmax(0,1fr))", gap: 6, alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + T.line, fontVariantNumeric: "tabular-nums" }}>
                    <b style={{ fontFamily: T.fontDisplay }}>{c}</b><span>{fd(d.arrivee)}</span><span>{fd(d.debutProd)} → {fd((res.s.nodes[nodeKey(c, "production")] || {}).finish)}</span><span>{fd(d.tests)} · banc {b && b.banc === 2 ? 2 : 1}</span><b>{fd(d.depart)}</b></div>; })}</>}
          </div>
          {res && !res.err && <div style={box}>{h3(null, "Effet sur l'ordo")}
            <div style={{ display: "flex", gap: 18 }}>
              <div><small style={{ color: T.ink500 }}>Machines ajoutées</small><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 22 }}>{codes.length}</b></div>
              <div><small style={{ color: T.ink500 }}>PJ dont le départ bouge</small><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 22, color: res.moved ? T.amber600 : undefined }}>{res.moved}</b></div></div>
            {together && machines.length > 1 && <div style={{ borderRadius: 12, background: T.amber100, color: T.amber600, padding: "8px 10px", fontSize: 12.5 }}>En même temps, les machines sont en montage ensemble : regardez la charge de l'atelier après l'ajout</div>}</div>}
        </div>
      </div>
      {err && <div role="alert" style={{ color: T.red600, fontWeight: 500, padding: "0 20px 8px" }}>{err}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px 16px", borderTop: "1px solid " + T.line }}><small style={{ color: T.ink500 }}>Les PJ entrent dans le brouillon ; les autres les voient après « Publier »</small><span style={{ flex: 1 }} />
        <button type="button" onClick={onClose} style={btn("sec", "md")}>Annuler</button>
        <button type="button" onClick={ok} style={btn("pri", "md")}>{fromRow ? "Ajouter " + fromRow.pj : "Ajouter " + codes.length + " machine" + (codes.length > 1 ? "s" : "") + " à l'ordo"}</button></div>
    </div></div>, document.body);
}
