// v584 — Production ORC, lot 5c : onglet « Atelier 3D » = l'atelier en U de l'app « Checklist Montage » (atelier.html, i40State
// index.html l. 6027, photos des machines l. 8422) en direct : machines par zone (méca, élec, banc, conditionnement) et niveau de
// construction, andons, alertes stock, fil des andons ; « Ouvrir la checklist » et « Photos » depuis la scène ; écran TV (visite
// guidée, plein écran). La scène est la page public/orc-atelier.html, affichée par le service ui.Atelier3D ; ici, l'état et les photos.
// Fichier du kit.
import React, { useEffect, useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import { machinesLive } from "./dashModel";
import { stockStatus, minsSince } from "./terrainModel";
import { stepsOf, modelIdOf, modelNameOf, calcProgress } from "./model";

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = (pri) => ({ border: pri ? "none" : "1px solid " + T.line, background: pri ? T.navy900 : "transparent", color: pri ? T.onFill : T.ink900, borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });

// état envoyé à la scène (même forme que i40State de l'origine, plus les noms d'étapes de la gamme de référence)
export function atelierState(ctx) {
  const { ref, andon, stock } = ctx, open = (andon || []).filter(a => !a.resolvedAt).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const alerts = (stock || []).filter(a => ["rupture", "a_commander"].includes(stockStatus(a))), mid = Object.keys((ref && ref.MODELS) || {}).find(id => stepsOf(ref, id).length);
  return { type: "enogia-state", steps: mid ? stepsOf(ref, mid).filter(s => !/^(cond|livr)$/.test(s.id)).map(s => s.name) : [],
    machines: machinesLive(ctx).map(m => ({ id: String(m.id), nph: m.nph, behind: m.behind, sn: m.sn, serie: m.s.serie || "", projet: m.s.projet || "", model: m.model, zone: m.zone, level: m.level, step: m.step,
      stepName: (m.stepName || "") + (m.behind ? " · " + m.behind + " sous-étape" + (m.behind > 1 ? "s" : "") + " non validée" + (m.behind > 1 ? "s" : "") + " avant" : ""), pct: m.pct, op: m.op, andon: m.andon, late: m.late, lateTxt: m.lateTxt, started: m.started || "" })),
    andon: open.map(a => ({ id: a.id, color: a.color, reason: a.reason || "", sn: a.sn || "", sessionId: String(a.sessionId), age: minsSince(a.createdAt), ack: !!a.ackAt })),
    stock: { alerts: alerts.map(a => ({ ref: a.ref || "", designation: a.designation || "", qty: a.qty, seuil: a.seuil || 0, unit: a.unit || "", emplacement: a.emplacement || "", status: stockStatus(a) })), total: (stock || []).length },
    feed: [...(andon || [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8).map(a => ({ t: a.createdAt, cls: a.color === "red" ? "nc" : "stock", txt: (a.resolvedAt ? "Résolu · " : "") + (a.sn || "") + " · " + (a.stepName || "") + " — " + (a.reason || "") })) };
}
// photos d'une machine : photos NC de la checklist et photos des requêtes, par étape
export function machinePhotoRefs(ref, s) { const steps = stepsOf(ref, modelIdOf(ref, s)), out = [];
  (s.steps || []).forEach((st, si) => { (st.items || []).forEach((it, ii) => (it.photos || []).forEach(p => out.push({ p, step: (steps[si] || {}).name || "", sub: (((steps[si] || { items: [] }).items || [])[ii] || {}).label || "", kind: "checklist" })));
    (st.requests || []).forEach(r => (r.photos || []).forEach(p => out.push({ p, step: (steps[si] || {}).name || "", sub: (r.kind === "nc" ? "NC – " : "Manque – ") + (r.desc || r.ref || ""), kind: r.kind === "nc" ? "nc" : "req" }))); });
  return out; }

function Thumb({ id, get, onOpen }) { const [src, setSrc] = useState(String(id).startsWith("data:") ? id : null);
  useEffect(() => { if (src) return undefined; let on = true; get("photos", id).then(d => { if (on && d && d.data) setSrc(d.data); }, () => {}); return () => { on = false; }; }, [id, get, src]);
  return src ? <button type="button" onClick={() => onOpen(src)} aria-label="Agrandir la photo" style={{ border: "none", padding: 0, background: "transparent", cursor: "zoom-in" }}><img src={src} alt="" style={{ width: 120, height: 90, objectFit: "cover", borderRadius: 8 }} /></button>
    : <span style={{ width: 120, height: 90, borderRadius: 8, background: T.surface, display: "grid", placeItems: "center", fontSize: 12, color: T.ink500 }}>Chargement…</span>; }
export function MachinePhotos({ ref0, sessions, ids, title, orcApi, onClose }) {
  const ms = ids.map(id => sessions.find(s => String(s.id) === String(id))).filter(Boolean), [big, setBig] = useState(null), total = ms.reduce((a, s) => a + machinePhotoRefs(ref0, s).length, 0);
  return <div role="dialog" aria-modal="true" aria-label={title || "Photos"} style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,.45)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(900px,100%)", maxHeight: "90dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><b style={{ flex: 1, fontSize: FZF.md }}>{title || "Photos"}</b><span style={{ fontSize: 12, color: T.ink500 }}>{total} photo{total > 1 ? "s" : ""}</span><button type="button" onClick={onClose} aria-label="Fermer" style={btn()}><NavIcon name="close" size={14} /></button></div>
      {ms.length ? ms.map(s => { const R = machinePhotoRefs(ref0, s), by = {}; R.forEach(r => { (by[r.step] = by[r.step] || []).push(r); });
        return <div key={s.id} style={{ borderTop: "1px solid " + T.line, paddingTop: 8 }}><b style={{ fontFamily: T.fontMono }}>{s.projet || s.serie}</b> <span style={{ fontSize: 12, color: T.ink500 }}>{modelNameOf(ref0, s)}{s.serie && s.serie !== s.projet ? " · S/N " + s.serie : ""} · {calcProgress(s).pct} %</span>
          {R.length ? Object.entries(by).map(([st, L]) => <div key={st}><div style={{ fontSize: 12, fontWeight: 600, margin: "8px 0 4px" }}>{st}</div><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{L.map((r, i) => <figure key={i} style={{ margin: 0, width: 120 }}><Thumb id={r.p} get={orcApi.get} onOpen={setBig} /><figcaption style={{ fontSize: 12, color: r.kind === "nc" ? T.red600 : T.ink500 }}>{r.sub}</figcaption></figure>)}</div></div>)
            : <p style={{ margin: "6px 0 0", fontSize: FZF.sm, color: T.ink500 }}>Aucune photo pour cette machine pour le moment</p>}</div>; }) : <p style={{ margin: 0, color: T.ink500 }}>Aucune machine</p>}
    </div>
    {big && <button type="button" onClick={() => setBig(null)} aria-label="Fermer la photo" style={{ position: "fixed", inset: 0, zIndex: 96, border: "none", background: "rgba(0,0,0,.85)", display: "grid", placeItems: "center", cursor: "zoom-out", padding: 16 }}><img src={big} alt="" style={{ maxWidth: "100%", maxHeight: "90dvh", borderRadius: 12 }} /></button>}
  </div>;
}

export function AtelierTab({ ref0, orc, orcApi, terrain, ui, onOpenSession, tv0 }) {
  const [tv, setTv] = useState(!!tv0), [ph, setPh] = useState(null), sessions = terrain.sessionsAll;
  const state = useMemo(() => atelierState({ ref: ref0, sessions, corr: (orc && orc.timeCorrections) || {}, andon: terrain.andonList, stock: terrain.stockList, flow: (orc && orc.machineFlow) || {} }),
    [ref0, sessions, orc, terrain.andonList, terrain.stockList]);
  const Scene = ui.Atelier3D;
  const props = { state, onOpen: id => { setTv(false); onOpenSession(id); }, onPhotos: (ids, title) => setPh({ ids, title }) };
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div className="e-tb" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontSize: FZF.sm, color: T.ink700, flex: 1, minWidth: 200 }}>L'atelier en U, en direct : {state.machines.length} machine{state.machines.length > 1 ? "s" : ""} en cours, {state.andon.length} andon{state.andon.length > 1 ? "s" : ""} ouvert{state.andon.length > 1 ? "s" : ""}. Touchez une zone pour voir ses machines ; les personnes sont illustratives</span>
      <button type="button" onClick={() => setTv(true)} style={btn(true)}>Écran TV</button></div>
    {Scene ? <React.Suspense fallback={<div style={card()}>Préparation de l'atelier…</div>}>{!tv && <Scene {...props} />}{tv && <Scene {...props} tv onClose={() => setTv(false)} />}</React.Suspense>
      : <div style={card()}><p style={{ margin: 0, color: T.ink500 }}>Atelier 3D indisponible</p></div>}
    {ph && <MachinePhotos ref0={ref0} sessions={sessions} ids={ph.ids} title={ph.title} orcApi={orcApi} onClose={() => setPh(null)} />}
  </div>;
}
