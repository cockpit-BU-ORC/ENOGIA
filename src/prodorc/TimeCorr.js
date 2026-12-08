// v579 — Production ORC, lot 4a : fenêtre « Correction des temps » (openTimeCorr de l'origine, index.html l. 6398-6488), réservée aux
// correcteurs des temps. Les corrections vivent à part dans orc_timeCorrections (un document par montage) : la checklist n'est jamais
// réécrite. Étape → sous-étape → lignes : chaque temps se corrige ; un chrono resté en marche reçoit un temps imposé ; les reprises aussi ;
// correction rapide (retirer / ajouter une durée aux sous-étapes cochées). Fichier du kit : React, thème, NavIcon et ./ seulement.
import React, { useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as D from "./dashModel";
import { hm } from "./model";

const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 10, minHeight: 36, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.fontMono, fontSize: FZF.sm, minHeight: 36, width: 76, padding: "0 8px", boxSizing: "border-box" });
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const caret = { border: "none", background: "transparent", get color() { return T.ink700; }, minWidth: 32, minHeight: 32, display: "inline-grid", placeItems: "center", cursor: "pointer", borderRadius: 8 }; // v624 : accesseurs (clair / sombre)
const Caret = ({ on }) => <span aria-hidden="true" style={{ display: "inline-flex", transform: on ? "rotate(90deg)" : "none", transition: "transform var(--e-dur-fast, 150ms)" }}><NavIcon name="caretRight" size={14} /></span>;

function Row({ r, onSet, onUndo, rw }) {
  const val = rw ? (r.ov != null ? r.ov : r.raw) : (r.abs != null ? r.abs : (r.running ? r.live : r.raw + r.c));
  const [v, setV] = useState(D.hmIn(val)), mod = rw ? r.ov != null : (r.c || r.abs != null);
  const info = rw ? [r.item, r.at ? new Date(r.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "", r.by, "chrono " + hm(r.raw), r.open ? "encore en cours sur la tablette" : "", r.ov != null ? "retenu " + hm(r.ov) : "", r.comment].filter(Boolean).join(" · ")
    : [r.info, r.running ? "chrono en cours " + hm(r.live) + " · encore en cours sur la tablette" : (r.raw ? "chrono " + hm(r.raw) : "pas de chrono"), r.abs != null ? "retenu " + hm(r.abs) : (r.c ? "correction " + (r.c > 0 ? "+" : "−") + hm(Math.abs(r.c)) : "")].filter(Boolean).join(" · ");
  return <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "6px 0", borderTop: "1px solid " + T.line, flexWrap: "wrap", background: mod ? T.amber100 : "transparent", borderRadius: mod ? 6 : 0, paddingInline: mod ? 6 : 0 }}>
    <div style={{ flex: "1 1 220px", minWidth: 0 }}><div style={{ fontSize: FZF.sm, fontWeight: r.ai == null && !rw ? 600 : 500 }}>{r.label}</div><div style={muted}>{info}</div></div>
    <form onSubmit={e => { e.preventDefault(); onSet(r, v); }} style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <input aria-label={"Temps retenu : " + r.label} value={v} onChange={e => setV(e.target.value)} onFocus={e => e.target.select()} style={inp()} />
      <button type="submit" style={btn()}>OK</button>
      <button type="button" onClick={() => onUndo(r)} disabled={!mod} title={mod ? "Revenir au chrono d'origine" : "Aucune correction sur cette ligne"} aria-label="Revenir au chrono d'origine" style={{ ...btn(), opacity: mod ? 1 : 0.5 }}><NavIcon name="undo" size={14} /></button>
    </form></div>;
}

export function TimeCorr({ session, steps, corr, orcApi, ui, me, rwLabel, modelName, focus, onClose }) {
  const cur = (corr || {})[String(session.id)], [err, setErr] = useState(""), [mode, setMode] = useState("sub"), [dur, setDur] = useState("39h15");
  const { groups, total } = useMemo(() => D.corrGroups(session, steps, corr, rwLabel), [session, steps, corr, rwLabel]);
  const [open, setOpen] = useState(() => new Set(focus ? ["s" + focus.si, "u" + focus.si + "_" + focus.itemId] : []));
  const [sel, setSel] = useState(() => new Set(groups.flatMap(g => g.subs).filter(u => u.total >= D.QUICK_DEFAULT && !u.nc).map(u => u.head.key)));
  const toggle = (set, k) => { const n = new Set(set); if (n.has(k)) n.delete(k); else n.add(k); return n; };
  const save = async doc => { setErr(""); if (!(await orcApi.put("timeCorrections", String(session.id), doc))) { setErr("Correction non enregistrée, réessayez"); return false; } return true; };
  const setRow = (r, v) => { const t = D.parseHM(v); if (String(v).trim() === "" || isNaN(t) || t < 0) { setErr("Temps invalide : écrivez par exemple 1h30, 0h45 ou 45 (minutes)"); return; } save(D.setRowPatch(cur, r, t, me)); };
  const setRw = (r, v) => { const t = D.parseHM(v); if (String(v).trim() === "" || isNaN(t) || t < 0) { setErr("Temps invalide : écrivez par exemple 0h25, 1h10 ou 0 pour annuler la reprise"); return; } save(D.setRwPatch(cur, r.key, t, me)); };
  const subsAll = groups.flatMap(g => g.subs);
  const apply = async () => { const d = D.parseHM(dur); if (!(d > 0)) { setErr("Indiquez une durée, par exemple 39h15 ou 1h30"); return; }
    const chosen = subsAll.filter(u => sel.has(u.head.key)).map(u => ({ key: u.head.key, tot: u.total })); if (!chosen.length) { setErr("Cochez au moins une sous-étape"); return; }
    const add = mode === "add", short = chosen.filter(x => x.tot < d);
    if (!add && short.length && !(await ui.confirm({ title: "Ramener des temps à zéro ?", message: short.length + " sous-étape(s) ont un temps inférieur à " + hm(d) + " : leur temps sera ramené à 0", confirmLabel: "Continuer" }))) return;
    if (await save(D.quickPatch(cur, chosen, d, add, me))) ui.notify((add ? "Ajouté à " : "Retiré de ") + chosen.length + " sous-étape(s)", "ok"); };
  const sum = { display: "flex", gap: 8, alignItems: "center", minHeight: 40, fontSize: FZF.sm };
  return <div role="dialog" aria-modal="true" aria-label="Correction des temps" style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "14px 16px", width: "min(860px,100%)", maxHeight: "92dvh", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}><b style={{ fontSize: FZF.md }}>Correction des temps</b>
          <div style={muted}>{[modelName, session.serie, session.projet].filter(x => x && x !== "–").join(" · ")} · total retenu <b style={{ color: T.ink900 }}>{hm(total)}</b> · la checklist d'origine n'est pas modifiée</div></div>
        <button type="button" onClick={onClose} aria-label="Fermer" style={btn()}><NavIcon name="close" size={14} /></button></div>
      <div className="e-tb" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={() => setOpen(new Set([...groups.map(g => "s" + g.si), ...subsAll.map(u => "u" + u.si + "_" + u.itemId)]))} style={btn()}>Tout déplier</button>
        <button type="button" onClick={() => setOpen(new Set())} style={btn()}>Tout replier</button>
        <details style={{ flex: "1 1 100%" }}><summary style={{ ...sum, fontWeight: 600, cursor: "pointer" }}>Correction rapide</summary>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "6px 0" }}>
            <div role="radiogroup" aria-label="Sens de la correction" style={{ display: "flex", gap: 4 }}>
              {[["sub", "Retirer"], ["add", "Ajouter"]].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => { setMode(k); setDur(k === "add" ? "" : "39h15"); if (k === "add") setSel(new Set()); }} style={btn(mode === k ? "pri" : "sec")}>{l}</button>)}</div>
            <input aria-label="Durée" value={dur} onChange={e => setDur(e.target.value)} placeholder="ex. 1h30" style={inp()} />
            {mode === "sub" && <button type="button" onClick={() => { const d = D.parseHM(dur); setSel(new Set(subsAll.filter(u => u.total >= d).map(u => u.head.key))); setOpen(o => new Set([...o, ...groups.filter(g => g.subs.some(u => u.total >= d)).map(g => "s" + g.si)])); }} style={btn()}>Cocher les sous-étapes plus longues</button>}
            <button type="button" onClick={apply} style={btn("pri")}>{mode === "add" ? "Ajouter aux sous-étapes cochées" : "Retirer aux sous-étapes cochées"}</button>
            <span style={muted}>Cochez les sous-étapes (case à gauche de leur nom), puis appliquez · {sel.size} cochée(s)</span></div></details></div>
      {err && <p role="alert" style={{ margin: 0, color: T.red600, fontSize: FZF.sm }}>{err}</p>}
      <div style={{ overflowY: "auto", minHeight: 0, flex: 1 }}>
        {groups.map(g => <div key={g.si} style={{ borderTop: "1px solid " + T.line }}>
          <div style={sum}><button type="button" aria-expanded={open.has("s" + g.si)} aria-label={(open.has("s" + g.si) ? "Replier " : "Déplier ") + g.name} onClick={() => setOpen(s => toggle(s, "s" + g.si))} style={caret}><Caret on={open.has("s" + g.si)} /></button><span style={{ ...muted, width: 22 }}>{g.si + 1}</span><b style={{ flex: 1 }}>{g.name}</b>
            {g.nc > 0 && <span style={{ fontSize: 12, borderRadius: 999, padding: "1px 8px", background: T.amber100, color: T.amber600 }}>{g.nc} corrigée{g.nc > 1 ? "s" : ""}</span>}
            {g.rws.length > 0 && <span style={{ fontSize: 12, borderRadius: 999, padding: "1px 8px", background: T.surface, color: T.ink700 }}>reprises {hm(g.rwTot)}</span>}
            <span style={{ fontVariantNumeric: "tabular-nums", color: g.total ? T.ink900 : T.ink500, minWidth: 70, textAlign: "right" }}>{hm(g.total)}</span></div>
          {open.has("s" + g.si) && <div style={{ paddingLeft: 22 }}>
            {g.subs.map(u => { const k = "u" + u.si + "_" + u.itemId; return <div key={k}>
              <div style={sum}><button type="button" aria-expanded={open.has(k)} aria-label={(open.has(k) ? "Replier " : "Déplier ") + u.label} onClick={() => setOpen(s => toggle(s, k))} style={caret}><Caret on={open.has(k)} /></button><input type="checkbox" aria-label={"Sélection pour la correction rapide : " + u.label} checked={sel.has(u.head.key)} onChange={() => setSel(s => toggle(s, u.head.key))} />
                <span style={{ flex: 1 }}>{u.label}{u.running && <span style={{ color: T.amber600, marginLeft: 6, fontSize: 12 }}>chrono en cours · {hm(u.live)}</span>}</span>
                {u.nc > 0 && <span style={{ fontSize: 12, color: T.amber600 }}>{u.nc}</span>}<span style={{ fontVariantNumeric: "tabular-nums", color: u.total ? T.ink900 : T.ink500, minWidth: 70, textAlign: "right" }}>{hm(u.total)}</span></div>
              {open.has(k) && <>{u.running && u.abs == null && <p style={{ margin: "0 0 6px", fontSize: 12, color: T.amber600 }}>Chrono resté en marche depuis {hm(u.live)} : saisissez le temps réel sur la ligne « Chrono de la sous-étape », il sera compté tout de suite</p>}
              {u.abs != null && <p style={{ margin: "0 0 6px", fontSize: 12, color: T.emerald600 }}>Temps retenu imposé : {hm(u.abs)}{u.running ? " — le chrono de la tablette est ignoré, même s'il tourne encore" : ""}</p>}
              {[u.head, ...u.lines].map(r => <Row key={r.key + ":" + (r.abs != null ? r.abs : r.c)} r={r} onSet={setRow} onUndo={x => save(D.undoKeyPatch(cur, x.key, me))} />)}</>}
            </div>; })}
            {g.rws.length > 0 && <div style={{ padding: "6px 0" }}><b style={{ fontSize: FZF.sm }}>Reprises (NVA) · {hm(g.rwTot)}</b>
              {g.rws.map(r => <Row key={r.key + ":" + r.ov} rw r={r} onSet={setRw} onUndo={x => save(D.undoRwPatch(cur, x.key, me))} />)}</div>}
          </div>}</div>)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={muted}>{cur && cur.log && cur.log.length ? "Dernière correction le " + new Date(cur.log[0].at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) + " · " + cur.log.length + " dans le journal" : "Aucune correction"}</span>
        <button type="button" onClick={onClose} style={btn()}>Fermer</button></div>
    </div></div>;
}
