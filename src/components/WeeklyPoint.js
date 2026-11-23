// v523 (maquettes v522-fiche-projet.html + v521-pilotage-saisie.html ; « ok pour la fiche projet, fais-moi cette nouvelle page en fonction de
// tes conseils ») : page 1 de la fiche projet = le point de la semaine. Presque tout se remplit seul (étape, départ et dérive, production,
// composants, cash, RAI, retards) ; le chef de projet ne dit que 4 choses, une fois par semaine, dans « Mettre à jour mon point » :
// son mot (repart de celui de la semaine dernière), ses feux (rappel de la semaine dernière, un rouge demande une explication), ses actions
// (cocher, ajouter), une décision à demander. « Rien n'a changé » valide en un clic. Chaque bloc mène à son onglet de la fiche.
// Données (fiche projet, savePjMetaOverride) : notes.gen (mot), feux + notes[axe], actions [{ id, text, createdAt, done, doneAt, due }],
//   decision { t, due }, pointAt (AAAA-MM-JJ), pointBy, pointPrev { gen, feux, at } (la semaine d'avant, pour comparer).
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel } from "../theme";
import { ETAT_META } from "../pjMeta";
import { itemsOf, compPct, payPct } from "../pjProgress";
import { FEUX, feuxOf } from "./Feux";
import { raiGate } from "../raiStatus";
import { LeadChip, ChipUnit } from "./leadChips";
import { AF } from "../autoFocusOk";
import { notify } from "./SharedUI";

const todayIso = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const weekOf = iso => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-" + Math.ceil(((t - y) / 864e5 + 1) / 7); };
const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
const FEU_C = { green: () => T.emerald600, yellow: () => T.amber500, red: () => T.red600 }, FEU_L = { green: "vert", yellow: "orange", red: "rouge" };
const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
export const pointUpToDate = meta => !!(meta && meta.pointAt && weekOf(meta.pointAt) === weekOf(todayIso()));

const card = () => ({ background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, minWidth: 0 });
function H({ children, go, onGo, sub }) {
  return <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>{children}{sub && <small style={{ fontWeight: 500, fontSize: 12, color: T.ink500 }}>{sub}</small>}
    {go && <button type="button" onClick={onGo} style={{ marginLeft: "auto", border: "none", background: "transparent", color: T.accentInk, fontWeight: 600, fontSize: 12.5, cursor: "pointer", minHeight: 24, font: "inherit" }}>{go} ›</button>}</h3>;
}
function Row({ chip, tone, t, s }) {
  return <div style={{ display: "grid", gridTemplateColumns: "58px minmax(0,1fr)", gap: 10, alignItems: "center", padding: "5px 0", borderBottom: "1px solid " + T.line }}>
    <LeadChip tone={tone}>{chip}</LeadChip><span style={{ minWidth: 0, fontSize: 13 }}>{t}{s && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{s}</small>}</span></div>;
}

// ── la page 1 ───────────────────────────────────────────────────────────────────────────────────
export function WeeklyPoint({ r, meta, ini, kpi, pjDelays, setZone, onSave, canEdit, who }) {
  const [open, setOpen] = useState(false);
  const notes = meta.notes || {}, feux = feuxOf(meta), prev = meta.pointPrev || {}, upd = pointUpToDate(meta);
  const acts = itemsOf(meta, "actions"), openA = acts.filter(a => !a.done), t0 = todayIso();
  const em = ETAT_META[r.etat], gate = raiGate(r.pj, r.depart, r.etat), cp = compPct(meta), pp = payPct(meta, r.pj);
  const drift = kpi && kpi.driftDepart;
  // qualité du point : ce qui manque avant qu'il remonte
  const Q = [[upd, upd ? "point à jour cette semaine" : "point de la semaine à faire"], [!!String(notes.gen || "").trim(), "mot de la semaine"],
    [FEUX.every(([k]) => feux[k]), "4 feux renseignés"], [FEUX.every(([k]) => feux[k] !== "red" || String(notes[k] || "").trim()), "feux rouges expliqués"],
    [!openA.some(a => a.due && a.due < t0), "aucune action en retard"], [!(drift > 0) || (pjDelays || []).length > 0, "décalage du départ expliqué"]];
  const tile = (l, v, s, z, bad) => <button type="button" onClick={() => setZone(z)} className="e-hov" style={{ "--e-hov-bg": T.surfaceAlt, all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "10px 12px", minWidth: 0 }}>
    <span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{l}</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 600, lineHeight: 1.2, color: bad ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b><span style={{ fontSize: 12, color: T.ink500 }}>{s}</span></button>;
  const ms = [["Arrivée", r.arrivee, ini && ini.arrivee], ["Production", r.debutProd || r.arrivee, null], ["Tests", r.tests, ini && ini.tests], ["Départ", r.depart, ini && ini.depart]];
  return <section aria-labelledby="wp-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <h2 id="wp-h" className="enogia-sr">Point de la semaine</h2>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", alignItems: "center", height: 28, padding: "0 12px", borderRadius: 999, fontSize: 12, fontWeight: 600, background: upd ? T.emerald100 : T.amber100, color: upd ? T.emerald600 : T.amber600 }}>{upd ? "Point à jour · " + fd(meta.pointAt) + (meta.pointBy ? " · " + meta.pointBy : "") : "Point de la semaine à faire"}</span>
      <span style={{ flex: 1 }} />
      {canEdit && <button type="button" style={btn("pri", "sm")} onClick={() => setOpen(true)}>Mettre à jour mon point</button>}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,2fr)", gap: 10 }} className="enogia-wp-top">
      <div style={{ ...card(), background: T.navy800 || T.ink900, color: T.onFill, gridRow: "span 2" }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: T.onFill, display: "flex", gap: 8, alignItems: "baseline" }}>Le mot du chef de projet<small style={{ fontWeight: 500, fontSize: 12, opacity: .75 }}>{upd ? "semaine en cours" : "à mettre à jour"}</small></h3>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: T.onFill }}>{String(notes.gen || "").trim() || "Pas encore de mot cette semaine"}</p>
        {meta.decision && meta.decision.t && <div style={{ marginTop: "auto", background: "rgba(255,255,255,.1)", borderRadius: 12, padding: "9px 11px", fontSize: 13 }}><b style={{ display: "block", fontSize: 12, color: T.amber500 }}>Décision demandée{meta.decision.due ? " · avant le " + fd(meta.decision.due) : ""}</b>{meta.decision.t}</div>}
        {prev.gen && <span style={{ fontSize: 12, opacity: .7 }}>semaine dernière : « {String(prev.gen).slice(0, 140)} »</span>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 8 }} className="enogia-wp-kpis">
        {tile("Étape", em ? em.label : "—", kpi && kpi.toDepart != null && r.etat !== "SHIPPED" ? "départ dans " + kpi.toDepart + " j" : "", "planning")}
        {tile("Départ", fd(r.depart), drift ? (drift > 0 ? "+" : "") + drift + " j vs initial" : "conforme à l'initial", "planning", drift > 0)}
        {tile("Production", kpi && kpi.pv != null ? Math.round(kpi.pv) + " %" : "—", "avancement", "machine")}
        {tile("Composants", cp != null ? cp + " %" : "—", "étapes cochées", "finance")}
        {tile("Cash", pp != null ? pp + " %" : "—", gate ? gate.label : "jalons de paiement", "finance")}
      </div>
      <div style={card()}><H go="Feux, actions, retards" onGo={() => setZone("week")} sub="comparés à la semaine dernière">Feux</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6 }}>{FEUX.map(([k, l]) => { const v = feux[k], pv = (prev.feux || {})[k];
          return <div key={k} style={{ borderRadius: 12, padding: "8px 10px", background: v === "red" ? T.red100 : T.surface, minWidth: 0 }}><b style={{ display: "block", fontSize: 13, fontWeight: 600 }}>{l}</b>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}><i aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, background: v ? FEU_C[v]() : T.line }} />{v ? FEU_L[v] : "non renseigné"}</span>
            <small style={{ display: "block", fontSize: 11.5, color: T.ink500 }}>{v === "red" && notes[k] ? String(notes[k]).slice(0, 60) : pv ? "semaine dernière : " + FEU_L[pv] : ""}</small></div>; })}</div></div>
    </div>
    <div style={card()}><H go="Contrat et dates" onGo={() => setZone("planning")}>Jalons · initial → prévu</H>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8 }}>{ms.map(([l, d, i]) => { const dd = d && i ? days(i, d) : 0;
        return <div key={l} style={{ borderTop: "3px solid " + (d && d <= t0 ? T.navy800 || T.ink900 : T.line), paddingTop: 6 }}><b style={{ display: "block", fontSize: 13, fontWeight: 600 }}>{l}</b>
          <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}>{fd(d)}</span>{dd !== 0 && <span style={{ fontSize: 12, fontWeight: 600, color: dd > 0 ? T.red600 : T.emerald600 }}> {dd > 0 ? "+" : ""}{dd} j</span>}</div>; })}</div></div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }} className="enogia-wp-row">
      <div style={card()}><H go="Actions" onGo={() => setZone("week")} sub={openA.length + " ouverte" + (openA.length > 1 ? "s" : "")}>Actions</H>
        {openA.length ? openA.slice(0, 4).map(a => { const dd = a.due ? days(t0, a.due) : null; return <Row key={a.id} tone={dd != null && dd < 0 ? "bad" : dd != null && dd <= 7 ? "warn" : ""} chip={dd == null ? "—" : dd < 0 ? <>{-dd} j<ChipUnit>retard</ChipUnit></> : "J-" + dd} t={a.text} s={a.createdAt ? "depuis le " + fd(a.createdAt) : ""} />; })
          : <span style={{ fontSize: 13, color: T.ink500 }}>Aucune action ouverte</span>}</div>
      <div style={card()}><H go="Retards" onGo={() => setZone("week")}>Ce qui a bougé</H>
        {drift > 0 && <Row tone="bad" chip={"+" + drift + " j"} t={"Départ " + fd(ini && ini.depart) + " → " + fd(r.depart)} s="par rapport au planning initial" />}
        {(pjDelays || []).slice(0, 3).map(d => <Row key={d.id} tone="warn" chip={d.days + " j"} t={d.type} s={d.note || new Date(d.date).toLocaleDateString("fr-FR")} />)}
        {!(drift > 0) && !(pjDelays || []).length && <span style={{ fontSize: 13, color: T.ink500 }}>Rien n'a bougé : dates conformes à l'initial</span>}</div>
      <div style={card()}><H sub="ce qui remonte au reporting">Qualité du point</H>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{Q.map(([ok, l]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 24, padding: "0 9px", borderRadius: 999, fontSize: 12, fontWeight: 600, background: ok ? T.emerald100 : T.amber100, color: ok ? T.emerald600 : T.amber600 }}>{ok ? "✓" : "!"} {l}</span>)}</div>
        <span style={{ fontSize: 12, color: T.ink500 }}>Ce point part tel quel dans le pilotage de la semaine et le rapport</span></div>
    </div>
    {open && <PointDialog who={who} r={r} meta={meta} drift={drift} hasDelay={(pjDelays || []).length > 0} onSave={onSave} onClose={() => setOpen(false)} onDelays={() => { setOpen(false); setZone("week"); }} />}
  </section>;
}

// ── la fenêtre « Mettre à jour mon point » ─────────────────────────────────────────────────────
function PointDialog({ r, meta, drift, hasDelay, onSave, onClose, onDelays, who }) {
  const notes = meta.notes || {}, prev = meta.pointPrev || {}, t0 = todayIso();
  const [gen, setGen] = useState(notes.gen || ""), [feux, setFeux] = useState({ ...feuxOf(meta) }), [why, setWhy] = useState(Object.fromEntries(FEUX.map(([k]) => [k, notes[k] || ""])));
  const [acts, setActs] = useState(itemsOf(meta, "actions")), [nt, setNt] = useState(""), [ndue, setNdue] = useState(""), [dec, setDec] = useState((meta.decision && meta.decision.t) || ""), [decDue, setDecDue] = useState((meta.decision && meta.decision.due) || "");
  const redMissing = FEUX.filter(([k]) => feux[k] === "red" && !String(why[k] || "").trim()).map(([, l]) => l);
  const rotate = () => (meta.pointAt && weekOf(meta.pointAt) !== weekOf(t0) ? { pointPrev: { gen: notes.gen || "", feux: feuxOf(meta), at: meta.pointAt } } : {});
  const save = async same => {
    if (!same && redMissing.length) { notify("Expliquez le feu rouge : " + redMissing.join(", "), "warn"); return; }
    const patch = same ? { pointAt: t0, pointBy: (who || "").trim() || meta.pointBy || "", ...rotate() }
      : { ...rotate(), notes: { ...notes, gen: gen.trim(), ...Object.fromEntries(FEUX.map(([k]) => [k, why[k]])) }, notesAt: new Date().toISOString(), feux, feuxAt: t0, actions: acts, semAt: t0,
        decision: dec.trim() ? { t: dec.trim(), due: decDue || null } : null, pointAt: t0, pointBy: (who || "").trim() || meta.pointBy || "" };
    const ok = await onSave(patch); if (ok === false) return;
    notify(same ? "Point validé : rien n'a changé cette semaine" : "Point de la semaine enregistré", "ok"); onClose(); };
  const inp = { borderRadius: 10, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, padding: "8px 10px", font: "inherit", fontSize: 14, boxSizing: "border-box", width: "100%" };
  const box = { background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 };
  const h = (n, t, s) => <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}><span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 999, background: T.ink900, color: T.card, display: "grid", placeItems: "center", fontSize: 11 }}>{n}</span>{t}{s && <small style={{ marginLeft: "auto", fontWeight: 500, fontSize: 12, color: T.ink500 }}>{s}</small>}</h3>;
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(8,12,28,.28)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={"Mettre à jour mon point · " + r.pj} style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(1040px, 100%)", maxHeight: "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900, fontSize: 13 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "16px 20px 8px" }}><span style={{ flex: 1 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 21, fontWeight: 600 }}>Mettre à jour mon point · {r.pj}</b>
        <span style={{ color: T.ink500 }}>4 choses à dire, le reste est déjà dans la fiche{meta.pointAt ? " · dernier point le " + fd(meta.pointAt) : ""}</span></span>
        <button type="button" onClick={onClose} style={btn("sec", "sm")}>Fermer</button></div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "6px 20px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={box}>{h(1, "Mon mot de la semaine", "2 à 3 lignes, lu en réunion")}
          <textarea autoFocus={AF} value={gen} onChange={e => setGen(e.target.value)} aria-label="Mot de la semaine" maxLength={400} style={{ ...inp, minHeight: 80 }} placeholder="Où en est le projet, ce qui bloque, ce qui vient" />
          {prev.gen && <div style={{ fontSize: 12, color: T.ink500, background: T.surface, borderRadius: 10, padding: "7px 10px" }}>Semaine dernière : « {prev.gen} » <button type="button" onClick={() => setGen(prev.gen)} style={{ border: "none", background: "transparent", color: T.accentInk, fontWeight: 600, cursor: "pointer", font: "inherit", fontSize: 12 }}>Repartir de ce texte</button></div>}</div>
        <div style={box}>{h(2, "Mes feux", "un feu rouge demande une explication")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8 }}>{FEUX.map(([k, l]) => <div key={k} style={{ borderRadius: 12, background: T.surface, padding: "8px 10px", display: "flex", flexDirection: "column", gap: 6 }}>
            <b style={{ fontWeight: 600 }}>{l}</b>
            <span role="radiogroup" aria-label={"Feu " + l} style={{ display: "flex", gap: 4 }}>{["green", "yellow", "red"].map(v => <button key={v} type="button" role="radio" aria-checked={feux[k] === v} onClick={() => setFeux(f => ({ ...f, [k]: f[k] === v ? undefined : v }))}
              style={{ flex: 1, minHeight: 28, border: "none", borderRadius: 8, cursor: "pointer", font: "inherit", fontSize: 12, fontWeight: 600, background: feux[k] === v ? FEU_C[v]() : T.card, color: feux[k] === v ? T.onFill : T.ink700 }}>{FEU_L[v]}</button>)}</span>
            <small style={{ fontSize: 11.5, color: T.ink500 }}>{(prev.feux || {})[k] ? "semaine dernière : " + FEU_L[(prev.feux || {})[k]] : " "}</small>
            {feux[k] === "red" && <textarea value={why[k]} onChange={e => setWhy(w => ({ ...w, [k]: e.target.value }))} aria-label={"Pourquoi " + l + " est rouge"} placeholder="Pourquoi, et la mitigation" style={{ ...inp, minHeight: 56, fontSize: 13, borderColor: String(why[k] || "").trim() ? T.fieldLine : T.red600 }} />}
          </div>)}</div></div>
        <div style={box}>{h(3, "Mes actions", "cochez ce qui est fait")}
          {acts.filter(a => !a.done || a.doneAt === t0).map(a => <label key={a.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + T.line, cursor: "pointer" }}>
            <input type="checkbox" checked={!!a.done} onChange={e => setActs(L => L.map(x => (x.id === a.id ? { ...x, done: e.target.checked, doneAt: e.target.checked ? t0 : null, status: e.target.checked ? "done" : "todo" } : x)))} />
            <span style={{ textDecoration: a.done ? "line-through" : "none", color: a.done ? T.ink500 : T.ink900 }}>{a.text}</span>
            <span style={{ fontSize: 12, color: a.due && a.due < t0 && !a.done ? T.red600 : T.ink500 }}>{a.due ? "pour le " + fd(a.due) : ""}</span></label>)}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}><input value={nt} onChange={e => setNt(e.target.value)} placeholder="Nouvelle action" aria-label="Nouvelle action" style={{ ...inp, flex: 1 }}
            onKeyDown={e => { if (e.key === "Enter" && nt.trim()) { setActs(L => [...L, { id: uid(), text: nt.trim(), createdAt: t0, done: false, doneAt: null, due: ndue || null }]); setNt(""); setNdue(""); } }} />
            <input type="date" value={ndue} onChange={e => setNdue(e.target.value)} aria-label="Échéance de la nouvelle action" style={{ ...inp, width: 160 }} />
            <button type="button" disabled={!nt.trim()} title={!nt.trim() ? "Écrivez d'abord l'action" : undefined} onClick={() => { setActs(L => [...L, { id: uid(), text: nt.trim(), createdAt: t0, done: false, doneAt: null, due: ndue || null }]); setNt(""); setNdue(""); }} style={btn("sec", "sm")}>＋ Ajouter</button></div></div>
        <div style={box}>{h(4, "Une décision à demander ?", "facultatif")}
          <div style={{ display: "flex", gap: 8 }}><input value={dec} onChange={e => setDec(e.target.value)} placeholder="ex. valider le transport express pour garder le départ" aria-label="Décision demandée" style={{ ...inp, flex: 1 }} />
            <input type="date" value={decDue} onChange={e => setDecDue(e.target.value)} aria-label="Décision avant le" style={{ ...inp, width: 160 }} /></div></div>
        {drift > 0 && !hasDelay && <div style={{ borderRadius: 12, background: T.amber100, color: T.amber600, padding: "10px 12px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <b>Le départ a {drift} j de retard sur l'initial et aucune cause n'est déclarée</b><span style={{ flex: 1 }} /><button type="button" style={btn("sec", "sm")} onClick={onDelays}>Déclarer la cause</button></div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px 16px", borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
        <button type="button" style={btn("sec", "md")} onClick={() => save(true)}>Rien n'a changé cette semaine</button><small style={{ color: T.ink500 }}>garde le mot et les feux, marque le point à jour</small>
        <span style={{ flex: 1 }} /><button type="button" style={btn("pri", "md")} onClick={() => save(false)}>Enregistrer le point</button></div>
    </div></div>, document.body);
}
