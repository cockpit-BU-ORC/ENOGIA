// v575 — Production ORC, lot 1 (Montage) : écrans portés de l'app « Checklist Montage » (scHome, scModels, scChecklist, scReport,
// rappel de graissage, reprises, vérificateur, photos NC). Logique : ./model.js. Fichier du kit : React, thème, NavIcon et ./model seulement ;
// tout ce qui touche au navigateur (photo, impression, mémoire de l'appareil, confirmations) arrive par `ui` (fourni par le Cockpit).
import React, { useEffect, useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as M from "./model";
import { Step3D } from "./Step3D"; // v583 : vue 3D de l'étape

// ── Styles (jetons du thème ; cibles ≥ 44 px pour la tablette d'atelier)
const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = (kind = "sec", big) => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : kind === "ok" ? T.emerald600 : "transparent",
  color: kind === "pri" || kind === "ok" ? T.onFill : T.ink900, borderRadius: 12, minHeight: big ? 48 : 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer",
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 10, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 40, padding: "0 10px", boxSizing: "border-box", width: "100%" });
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, get color() { return T.ink700; } }; // v624 : accesseurs (clair / sombre)
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const NC = [["", "— Statut VE —"], ["ok", "Conforme"], ["erreur_gamme", "NC — Erreur gamme"], ["defaut_assemblage", "NC — Défaut d'assemblage"], ["piece_manquante", "NC — Pièce manquante"], ["autre", "NC — Autre / à qualifier"]];
const RW_TYPES = [["chassis", "Modification châssis"], ["serrage", "Reprise de serrage"], ["ecrous", "Écrous à modifier / remplacer"], ["percage", "Perçage de trous"], ["taraudage", "Reprise de taraudage"],
  ["soudure", "Soudure / meulage"], ["remontage", "Démontage / remontage"], ["piece", "Pièce non conforme à reprendre"], ["autre", "Autre"]];
export const rwLabel = k => (RW_TYPES.find(x => x[0] === k) || ["", "Autre"])[1];

// v624 : intertitre suivi d'un filet, comme les sections de l'origine
// v765 (maquette v765) : une date en mots (« 8 déc. », l'année seulement si ce n'est pas l'année en cours)
export const dayWords = v => { const d = v ? new Date(v) : null; if (!d || isNaN(d)) return ""; const o = { day: "numeric", month: "short" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString("fr-FR", o); };
function Sec({ children }) { return <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, fontWeight: 600, color: T.ink500 }}>{children}<span aria-hidden="true" style={{ flex: 1, height: 1, background: T.line }} /></div>; }
// ═════ Accueil : gamme, nouveau montage, suivi
export function MontageHome({ ref0, sessions, modelId, setModelId, onStart, onOpen, onDelete, canDelete, ui, onCond, flowMap, onFlow, pick0, onPicked, onDash }) {
  const models = M.modelsOf(ref0), model = (ref0 && ref0.MODELS && ref0.MODELS[modelId]) || null;
  const startComps = (ref0 && ref0.START_COMPS) || [];
  const [pick, setPick] = useState(!model), [projet, setProjet] = useState(""), [serie, setSerie] = useState(""), [d1, setD1] = useState(""), [d2, setD2] = useState(""), [comps, setComps] = useState({});
  const [tab, setTab] = useState("encours"), [closed, setClosed] = useState({});
  // v624 : « Sélection gamme » du menu de la page ouvre l'écran des gammes
  useEffect(() => { if (pick0) { setPick(true); if (onPicked) onPicked(); } }, [pick0, onPicked]);
  const answered = startComps.every(([k]) => comps[k]), missing = startComps.filter(([k]) => comps[k] === "missing").map(x => x[2]);
  const start = async () => {
    if (!model || !answered) return;
    if (missing.length && !(await ui.confirm({ title: "Démarrer avec " + (missing.length > 1 ? "ces composants manquants" : "ce composant manquant") + " ?", message: missing.join(", ") + ". Un « manque pièce » sera enregistré pour le suivi stock.", confirmLabel: "Démarrer" }))) return;
    onStart({ model, steps: M.stepsOf(ref0, model.id), projet, serie, plannedStart: d1, plannedEnd: d2, comps, startComps });
    setProjet(""); setSerie(""); setD1(""); setD2(""); setComps({});
  };
  const enCours = [], finis = []; sessions.forEach(s => (M.calcProgress(s).pct >= 100 ? finis : enCours).push(s));
  const list = tab === "histo" ? finis : enCours;
  const groups = {}; list.forEach(s => { const k = M.modelIdOf(ref0, s); (groups[k] = groups[k] || []).push(s); });
  let order = Object.keys((ref0 && ref0.MODELS) || {}).filter(k => groups[k]); Object.keys(groups).forEach(k => { if (!order.includes(k)) order.push(k); });
  if (modelId && groups[modelId]) order = [modelId, ...order.filter(k => k !== modelId)];
  if (!ref0) return <div style={card()}><p style={{ margin: 0, ...muted }}>Données de référence absentes : le propriétaire importe « reference.json » dans les réglages de la page</p></div>;
  return (<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,440px),1fr))", gap: 14, alignItems: "start" }}>
    {pick ? <section aria-label="Sélectionner une gamme" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={card()}><div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500 }}>Sélectionner une gamme</div><div style={muted}>Choisissez le modèle de machine à assembler</div></div>
      {models.map(m => m.available ? <button key={m.id} type="button" onClick={() => { setModelId(m.id); setPick(false); }} aria-pressed={m.id === modelId}
        style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", ...card(), display: "flex", alignItems: "center", gap: 14, minHeight: 76, boxShadow: m.id === modelId ? "inset 0 0 0 1px " + T.ink900 : "none" }}>
        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 12, background: T.surface, display: "grid", placeItems: "center", color: T.ink700, flexShrink: 0 }}><NavIcon name="settings" size={20} /></span>
        <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500 }}>{m.name}</b><span style={{ display: "block", ...muted }}>{m.ref}</span><span style={{ display: "block", fontSize: FZF.sm, color: T.ink700 }}>{m.desc}</span></span>
        <span style={{ textAlign: "right", flexShrink: 0 }}><b style={{ display: "inline-block", fontSize: FZF.sm, fontWeight: 500 }}>{m.power}</b><span style={{ display: "block", ...muted, marginTop: 4 }}>{M.stepsOf(ref0, m.id).length} étapes</span></span>
        <NavIcon name="caretRight" size={16} /></button>
        : null)}
      {onCond && <button type="button" onClick={onCond} style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", ...card(), display: "flex", alignItems: "center", gap: 14, minHeight: 72 }}>
        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 12, background: T.surface, display: "grid", placeItems: "center", color: T.ink700, flexShrink: 0 }}><NavIcon name="box" size={20} /></span>
        <span style={{ flex: 1 }}><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500 }}>Ordre de conditionnement</b><span style={{ display: "block", ...muted }}>Fiche de préparation au départ machine ORC · identification, inventaire, emballage, transport, validation</span></span><NavIcon name="caretRight" size={16} /></button>}
      {model && <button type="button" onClick={() => setPick(false)} style={{ ...btn(), alignSelf: "flex-start" }}><NavIcon name="caretLeft" size={15} />Retour à l'accueil</button>}
    </section>
    : <section aria-label="Nouveau montage" style={{ ...card(), display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div><div style={muted}>Gamme sélectionnée</div><div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500 }}>{model.name}</div><div style={muted}>{model.ref} · {M.stepsOf(ref0, model.id).length} étapes</div></div>
        <button type="button" onClick={() => setPick(true)} style={btn()}>Changer</button></div>
      <Sec>Nouveau montage</Sec>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,240px),1fr))", gap: 10 }}>
        <label style={lab}>N° projet<input value={projet} onChange={e => setProjet(e.target.value)} placeholder="ex. PJXXX-X" style={inp()} /></label>
        <label style={lab}>N° série machine<input value={serie} onChange={e => setSerie(e.target.value)} placeholder="ex. AAAA-XXX-180" style={inp()} /></label>
      </div>
      <Sec>Planification et stock</Sec>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,240px),1fr))", gap: 10 }}>
        <label style={lab}>Date début planifiée<input type="date" value={d1} onChange={e => setD1(e.target.value)} style={inp()} /></label>
        <label style={lab}>Date fin souhaitée<input type="date" value={d2} onChange={e => setD2(e.target.value)} style={inp()} /></label>
      </div>
      <div style={{ background: T.surface, borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: FZF.sm, fontWeight: 600 }}>Disponibilité des composants <span style={{ ...muted, fontWeight: 400 }}>— indiquez pour chacun s'il est présent ou manquant</span></div>
        {startComps.map(([k, , l]) => <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ flex: 1, minWidth: 140, fontSize: FZF.sm }}>{l}</span>
          <button type="button" aria-pressed={comps[k] === "ok"} onClick={() => setComps(c => ({ ...c, [k]: c[k] === "ok" ? null : "ok" }))} style={{ ...btn(comps[k] === "ok" ? "ok" : "sec") }}><NavIcon name="check" size={14} />Disponible</button>
          <button type="button" aria-pressed={comps[k] === "missing"} onClick={() => setComps(c => ({ ...c, [k]: c[k] === "missing" ? null : "missing" }))} style={{ ...btn(), ...(comps[k] === "missing" ? { background: T.redFill, color: T.onFill, border: "none" } : {}) }}><NavIcon name="close" size={14} />Manquant</button></div>)}
        <div role="status" style={{ fontSize: 12, textAlign: "right", color: !answered ? T.ink500 : missing.length ? T.amber600 : T.emerald600 }}>
          {!answered ? "Indiquez l'état de chaque composant (" + startComps.filter(([k]) => comps[k]).length + "/" + startComps.length + ")" : missing.length ? "Démarrage possible avec manquant(s) : " + missing.join(", ") + " — un « manque pièce » sera enregistré" : "Tous les composants disponibles — montage autorisé"}</div>
      </div>
      <button type="button" onClick={start} disabled={!answered} title={answered ? undefined : "Indiquez pour chaque composant s'il est disponible ou manquant"} style={{ ...btn("pri", true), width: "100%", opacity: answered ? 1 : .5, cursor: answered ? "pointer" : "not-allowed" }}><NavIcon name="play" size={16} />Démarrer le montage</button>
    </section>}
    <section aria-label="Suivi des montages" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div role="tablist" aria-label="Suivi des montages" style={{ display: "flex", gap: 20, borderBottom: "1px solid " + T.line }}>
        {[["encours", "En cours", enCours.length], ["histo", "Historique", finis.length]].map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "8px 0", minHeight: 36, fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === k ? 600 : 500, color: tab === k ? T.ink900 : T.ink500, borderBottom: "2px solid " + (tab === k ? T.ink900 : "transparent"), marginBottom: -1 }}>{l} <span style={{ fontWeight: 400, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>)}
      </div>
      {tab && (!list.length ? <div style={{ ...card(), ...muted }}>{tab === "histo" ? "Aucun montage finalisé à 100 %" : "Aucun montage en cours de fabrication"}</div>
        : order.map(k => { const gk = tab + ":" + k, m = (ref0.MODELS || {})[k] || {}; return <div key={k} style={card()}>
          <button type="button" aria-expanded={!closed[gk]} onClick={() => setClosed(c => ({ ...c, [gk]: !c[gk] }))} style={{ all: "unset", position: "relative", cursor: "pointer", display: "flex", gap: 8, alignItems: "center", width: "100%", minHeight: 36, fontWeight: 600, fontSize: FZF.sm }}>
            <NavIcon name={closed[gk] ? "caretRight" : "chevronDown"} size={14} />{m.name || k}{k === modelId && <span style={{ ...muted, fontWeight: 500 }}>· gamme sélectionnée</span>}<span style={{ marginLeft: "auto", ...muted }}>{groups[k].length} machine{groups[k].length > 1 ? "s" : ""}</span></button>
          {!closed[gk] && groups[k].map(s => { const p = M.calcProgress(s), hs = s.serie && s.serie !== "–", hp = s.projet && s.projet !== "–";
            return <div key={s.id} className="e-act-scope" style={{ display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid " + T.line, padding: "10px 0", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}><div style={{ fontWeight: 600, fontSize: FZF.sm }}>{hs || hp ? (hs ? s.serie : "Sans n° série") + " — " + (hp ? s.projet : "Sans n° projet") : "Montage sans référence"}</div>
                <div style={muted}>Commencé le {dayWords(s.started) || s.date}{tab === "histo" && s.completed ? " · terminé le " + dayWords(s.completed) : ""}{s.op ? " par " + s.op : ""}{tab !== "histo" ? " · " + p.done + " point" + (p.done > 1 ? "s" : "") + " sur " + p.total : ""}</div>
                {tab !== "histo" && <div aria-hidden="true" style={{ height: 4, borderRadius: 2, background: T.surface, marginTop: 6 }}><div style={{ width: p.pct + "%", height: "100%", borderRadius: 2, background: T.ink700 }} /></div>}</div>
              {tab !== "histo" && <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{p.pct} %</span>}
              {tab === "histo" && onFlow && !(s.steps || []).some(st => st.id === "livr") && (() => { const f = ((flowMap || {})[String(s.id)] || {}).flow || "test", L = { test: "Banc d'essai", cond: "Conditionnement", shipped: "Expédiée" }, nx = { test: "cond", cond: "shipped" }[f];
                return <><span style={{ fontSize: FZF.sm, color: T.ink700 }}>{L[f]}</span>{nx && <button type="button" onClick={() => onFlow(s, nx)} style={btn()}>→ {L[nx]}</button>}</>; })()}
              <button type="button" onClick={() => onOpen(s.id)} style={btn(tab === "histo" || !pick ? "sec" : "pri")}>{tab === "histo" ? "Consulter" : "Reprendre"}</button>
              {canDelete && <button type="button" className="e-act" onClick={() => onDelete(s)} aria-label={"Supprimer le montage " + (s.serie || s.id)} title="Supprimer" style={{ ...btn(), border: "none", color: T.red600, padding: "0 8px" }}><NavIcon name="trash" size={15} /></button>}
            </div>; })}
        </div>; }))}
    </section>
  </div>);
}

// ═════ Checklist d'un montage, étape par étape
// v582 : étiquette QR de la machine (lien direct vers sa checklist), imprimée par le Cockpit
export function MachineQr({ session, modelName, ui, onClose }) {
  const [img, setImg] = useState(""), url = ui.link({ s: session.id });
  useEffect(() => { let on = true; ui.qrDataUrl(url, 240).then(d => { if (on) setImg(d); }, () => {}); return () => { on = false; }; }, [ui, url]);
  return <div role="dialog" aria-modal="true" aria-label="QR code machine" style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(420px,100%)", textAlign: "center", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
      <b style={{ fontSize: FZF.md }}>QR code machine</b><span style={muted}>{[modelName, session.serie, session.projet].filter(x => x && x !== "–").join(" · ")}</span>
      {img ? <img src={img} alt={"QR code vers la checklist " + (session.serie || "")} width="220" height="220" style={{ background: "#fff", padding: 8, borderRadius: 12 }} /> : <span style={muted}>Préparation du QR code…</span>}
      <p style={{ ...muted, margin: 0 }}>Collez l'étiquette sur le skid : en la scannant, la checklist de cette machine s'ouvre directement</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}><button type="button" onClick={onClose} style={btn()}>Fermer</button>
        <button type="button" onClick={() => ui.copy(url).then(ok => ui.notify(ok ? "Lien copié" : "Copie impossible", ok ? "ok" : "warn"))} style={btn()}>Copier le lien</button>
        <button type="button" onClick={() => ui.printMachineLabel({ model: modelName, serie: session.serie || "", projet: session.projet || "", url })} style={btn("pri")}><NavIcon name="printer" size={15} />Imprimer l'étiquette</button></div></div></div>;
}

export function Checklist({ ref0, session, onChange, onReport, onHome, ui, exempt, photoOf, addPhoto, me, header, snHist, orcApi }) {
  const steps = useMemo(() => M.stepsOf(ref0, M.modelIdOf(ref0, session)), [ref0, session]);
  const [open, setOpen] = useState({}), [lube, setLube] = useState(false), [rwForm, setRwForm] = useState(null), [big, setBig] = useState(null), [, tick] = useState(0), [scan, setScan] = useState(null), [qr, setQr] = useState(false), [open3d, setOpen3d] = useState(() => ui.lsGet("enogia_orc_3d") !== "0");
  const cur = Math.min(session.currentStep || 0, Math.max(0, steps.length - 1)), step = steps[cur], ss = session.steps[cur];
  useEffect(() => { if (!lube) return undefined; const t = setTimeout(() => setLube(false), 4000); return () => clearTimeout(t); }, [lube]);
  const hasLive = (ss && (ss.reworks || []).some(r => !r.endedAt && !r.paused)) || false;
  useEffect(() => { if (!hasLive) return undefined; const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, [hasLive]);
  if (!step || !ss) return <div style={card()}>Étape introuvable <button type="button" onClick={onHome} style={btn()}>Accueil</button></div>;
  const prog = M.calcProgress(session), up = s => onChange(s), openItem = id => setOpen(o => ({ ...o, [id]: true }));
  const go = target => { if (target > cur) { const b = M.ohmBlock(session, steps, target, exempt); if (b) { ui.notify("Production bloquée — étape " + (b.si + 1) + " (" + steps[b.si].name + ") : valeur ohmique manquante pour " + b.miss.join(", "), "error"); up({ ...session, currentStep: b.si }); return; } }
    if (target >= steps.length) { onReport(); return; } up({ ...session, currentStep: target });
    if (target === cur + 1) { const f = steps[target].items && steps[target].items[0], a = f && f.actions && f.actions[0]; if (a && M.actionTriggersLube(a, steps[target])) setLube(true); } };
  const validOP = async (ii) => { const r = M.validateOP(session, steps, cur, ii, exempt); if (r.error) { ui.notify("Validation impossible : " + r.error, "error"); return; }
    if (r.incomplete && !(await ui.confirm({ title: "Actions incomplètes", message: "Valider quand même cette sous-étape ?", confirmLabel: "Valider" }))) return;
    up(r.s); if (r.lube) setLube(true);
    if (r.next >= 0) { ui.notify(step.items[ii].label + " validée — suite : " + step.items[r.next].label, "ok"); setOpen({ [step.items[r.next].id]: true }); }
    else ui.notify("Étape " + (cur + 1) + " terminée côté technicien — passez à l'étape suivante", "ok"); };
  const unOP = async ii => { if (ss.items[ii].veDone) { ui.notify("Annulez d'abord la validation VE avant de revenir sur la validation OP", "warn"); return; }
    if (await ui.confirm({ title: "Revenir en arrière ?", message: "Annuler la validation OP de cette sous-étape", confirmLabel: "Annuler la validation", danger: true })) up(M.unvalidateOP(session, cur, ii)); };
  const unVE = async ii => { if (await ui.confirm({ title: "Revenir en arrière ?", message: "Annuler la validation VE de cette sous-étape", confirmLabel: "Annuler la validation", danger: true })) up(M.unvalidateVE(session, cur, ii)); };
  const ve = M.veState(session, steps, cur);
  const veAll = async () => { const name = (ss.stepVe || "").trim(); if (!name) { ui.notify("Saisissez d'abord le nom du vérificateur (VE) en haut de l'étape", "warn"); return; }
    const defs = step.items; if (!(await ui.confirm({ title: "Valider la vérification de " + ve.ready.length + " sous-étape" + (ve.ready.length > 1 ? "s" : "") + " au nom de " + name + " ?",
      message: ve.ready.map(ii => "✓ " + (defs[ii] || {}).label).join("\n") + (ve.notOp.length ? "\n\nNon incluses (OP pas encore validée) : " + ve.notOp.join(", ") : "") + (ve.nc.length ? "\n\nNon incluses (statut NC à traiter) : " + ve.nc.join(", ") : ""), confirmLabel: "Valider" }))) return;
    const s2 = M.veValidateAll(session, steps, cur, name); up(s2); const a = M.veState(s2, steps, cur);
    ui.notify(a.done.length === a.total ? "Étape " + (cur + 1) + " soldée : tout est vérifié" : ve.ready.length + " sous-étape(s) vérifiée(s) — reste " + (a.total - a.done.length), "ok"); };
  const rwLive = (ss.reworks || []).find(r => !r.endedAt), rwDone = (ss.reworks || []).filter(r => r.endedAt), rwTot = rwDone.reduce((a, r) => a + M.rwSec(r), 0);
  const memo = step.memoImg && ref0 && ref0.assets && ref0.assets[step.memoImg];
  const W = { width: "100%", minHeight: 44 };
  const slots = {
    qr: ui.printMachineLabel ? <button type="button" onClick={() => setQr(true)} style={{ ...btn(), minHeight: 44 }}><NavIcon name="printer" size={15} />QR machine</button> : null,
    rework: <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {rwLive ? <div role="status" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", background: T.amber100, borderRadius: 12, padding: "8px 10px" }}>
        <div style={{ flex: 1, minWidth: 160 }}><b style={{ fontSize: FZF.sm }}>Reprise en cours — {rwLabel(rwLive.type)}</b><div style={{ fontSize: 12, color: T.ink700 }}>{rwLive.itemLabel ? rwLive.itemLabel + " · " : ""}{rwLive.paused ? "en pause" : "chrono"} <b style={{ fontVariantNumeric: "tabular-nums" }}>{M.rwClock(M.rwSec(rwLive))}</b>{rwLive.comment ? " · " + rwLive.comment : ""}</div></div>
        <button type="button" onClick={() => up(M.rwPause(session, cur, rwLive.id))} style={btn()}>{rwLive.paused ? "Reprendre" : "Pause"}</button>
        <button type="button" onClick={() => { const r = M.rwEnd(session, cur, rwLive.id); up(r.s); ui.notify("Reprise terminée : " + M.hm(r.seconds) + " en NVA", "ok"); }} style={btn("pri")}>Fin de reprise</button></div>
        : <button type="button" onClick={() => setRwForm({ type: null, itemId: Object.keys(open).find(k => open[k]) || "", comment: "" })} style={{ ...btn(), ...W, borderStyle: "dashed" }}><NavIcon name="wrench" size={15} />Reprise</button>}
      {rwDone.length > 0 && <span style={muted}>{rwDone.length} reprise{rwDone.length > 1 ? "s" : ""} sur cette étape · {M.hm(rwTot)} : {rwDone.slice(-3).map(r => rwLabel(r.type) + " (" + M.hm(M.rwSec(r)) + ")").join(" · ")}</span>}</div>,
    ve: ve.done.length === ve.total ? <div role="status" style={{ fontSize: FZF.sm, color: T.emerald600, fontWeight: 500, textAlign: "center" }}>Étape soldée : {ve.total} sous-étape{ve.total > 1 ? "s" : ""} vérifiée{ve.total > 1 ? "s" : ""} (VE)</div>
      : <div style={{ display: "flex", flexDirection: "column", gap: 4 }}><button type="button" onClick={veAll} disabled={!ve.ready.length} title={ve.ready.length ? undefined : "Aucune sous-étape prête : l'OP doit d'abord valider"} style={{ ...btn(), ...W }}><NavIcon name="checkCircle" size={15} />Tout vérifier (VE){ve.ready.length ? " — " + ve.ready.length + " prête" + (ve.ready.length > 1 ? "s" : "") : ""}</button>
        <span style={{ ...muted, textAlign: "center" }}>{ve.done.length}/{ve.total} vérifiée{ve.done.length > 1 ? "s" : ""}{ve.notOp.length ? " · " + ve.notOp.length + " en attente de l'OP" : ""}{ve.nc.length ? " · " + ve.nc.length + " avec NC (à traiter une par une)" : ""}</span></div>,
  };
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {qr && <MachineQr session={session} modelName={M.modelNameOf(ref0, session)} ui={ui} onClose={() => setQr(false)} />}
    {scan && ui.SerialScan && <React.Suspense fallback={null}><ui.SerialScan comp={scan.comp} hist={snHist ? snHist(scan.k) : []} onClose={() => setScan(null)}
      onAccept={v => { up(M.setSn(session, cur, scan.k, v)); setScan(null); ui.notify("N° de série enregistré : " + v, "ok"); }} /></React.Suspense>}
    {/* progression + étapes */}
    <div style={card()}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: FZF.sm, flexWrap: "wrap" }}><span>Étape {cur + 1}/{steps.length} — {step.name}</span><span style={{ flex: 1 }} />
        <b style={{ fontVariantNumeric: "tabular-nums" }}>{prog.pct} %</b></div>
      <div aria-hidden="true" style={{ height: 8, borderRadius: 4, background: T.surface, margin: "6px 0 10px" }}><div style={{ width: prog.pct + "%", height: "100%", borderRadius: 4, background: T.amber500 }} /></div>
      <nav aria-label="Étapes" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{steps.map((s, i) => { const st = M.stepStatus(session.steps[i]);
        return <button key={s.id} type="button" onClick={() => go(i)} aria-current={i === cur ? "step" : undefined} title={s.name + (st === "complete" ? " · vérifiée" : st === "started" ? " · commencée" : "")}
          style={{ minWidth: 40, minHeight: 40, borderRadius: 999, border: i === cur ? "2px solid " + T.ink900 : "1px solid " + T.line, cursor: "pointer", fontFamily: T.font, fontWeight: 600, fontVariantNumeric: "tabular-nums",
            background: st === "complete" ? T.emerald600 : st === "started" ? T.amber100 : T.card, color: st === "complete" ? T.onFill : T.ink900 }}>{i + 1}</button>; })}</nav>
    </div>
    {/* en-tête de l'étape */}
    <section aria-label={"Étape " + (cur + 1)} style={{ ...card(), display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={muted}>Étape {cur + 1} / {steps.length}</div>
      <div style={{ fontSize: FZF.lg, fontWeight: 600 }}>{step.name}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 12 }}><span style={{ background: T.surface, borderRadius: 999, padding: "2px 10px" }}>{session.date}</span><span style={{ background: T.surface, borderRadius: 999, padding: "2px 10px" }}>{session.projet}</span>{session.serie && session.serie !== "–" && <span style={{ background: T.surface, borderRadius: 999, padding: "2px 10px" }}>{session.serie}</span>}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
        <label style={lab}>Technicien (OP)<input value={ss.stepOp || ""} onChange={e => up(M.setStepField(session, cur, "stepOp", e.target.value))} placeholder="Nom technicien OP" style={inp()} /></label>
        <label style={lab}>Vérificateur (VE)<input value={ss.stepVe || ""} onChange={e => up(M.setStepField(session, cur, "stepVe", e.target.value))} placeholder="Nom technicien VE" style={inp()} /></label>
      </div>
      {header ? header(slots) : <>{slots.qr}{slots.rework}{slots.ve}</>}
      {memo && <details><summary style={{ cursor: "pointer", fontSize: FZF.sm, minHeight: 32 }}>Mémo technicien — {step.memoTitle || "Plan"}</summary><button type="button" onClick={() => setBig(memo)} style={{ all: "unset", position: "relative", cursor: "zoom-in" }}><img src={memo} alt={step.memoTitle || "Plan"} style={{ maxWidth: "100%", borderRadius: 12, marginTop: 8 }} /></button></details>}
    </section>
    {/* v624 (piste B, disposition de l'origine) : carte de l'étape sur toute la largeur, puis vue 3D à gauche et sous-étapes à droite
        (une seule colonne sur un écran étroit) */}
    <div style={{ display: "grid", gridTemplateColumns: orcApi ? "repeat(auto-fit, minmax(min(100%, 380px), 1fr))" : "minmax(0, 1fr)", gap: 12, alignItems: "start" }}>
    {orcApi && <div style={{ position: "sticky", top: 8, minWidth: 0 }}><Step3D ref0={ref0} session={session} step={step} si={cur} modelId={M.modelIdOf(ref0, session)} orcApi={orcApi} ui={ui} open={open3d} onOpenChange={setOpen3d} height={open3d ? 520 : 420} /></div>}
    <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
    {/* sous-étapes */}
    {step.items.map((item, ii) => { const it = ss.items[ii] || M.blankItem(item), isOpen = !!open[item.id], tm = M.itemTimerState(it);
      return <section key={item.id} aria-label={item.label} style={{ ...card(), padding: 0, overflow: "hidden", boxShadow: T.shadowCard, borderLeft: "4px solid " + (it.veDone ? T.emerald600 : it.opDone ? T.info500 : "transparent") }}>
        <button type="button" aria-expanded={isOpen} onClick={() => setOpen(o => ({ ...o, [item.id]: !o[item.id] }))} style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "flex", gap: 10, alignItems: "center", width: "100%", minHeight: 52, padding: "8px 14px" }}>
          <NavIcon name={it.veDone ? "checkCircle" : it.opDone ? "check" : "circle"} size={18} />
          <span style={{ flex: 1, fontWeight: 600, fontSize: FZF.sm }}>{item.label}{item.note && <span style={{ ...muted, fontWeight: 500 }}> · {item.note}</span>}</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: it.opDone ? T.info600 : T.ink500 }}>{it.opDone ? "OP ✓" : "OP"}</span><span style={{ fontSize: 12, fontWeight: 600, color: it.veDone ? T.emerald600 : T.ink500 }}>{it.veDone ? "VE ✓" : "VE"}</span></button>
        {isOpen && <div style={{ padding: "0 14px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          {/* chrono de la sous-étape (masqué : seul l'état s'affiche) */}
          {tm === "done" ? <div style={{ fontSize: FZF.sm, color: T.emerald600, fontWeight: 500 }}>Sous-étape terminée</div>
            : tm === "running" ? <div style={{ display: "flex", gap: 8, alignItems: "center" }}><span style={{ fontSize: FZF.sm, fontWeight: 500 }}>Sous-étape en cours</span><button type="button" onClick={() => up(M.pauseItemTimer(session, cur, ii))} style={btn()}>Pause</button></div>
            : tm === "paused" ? <div style={{ display: "flex", gap: 8, alignItems: "center" }}><span style={{ fontSize: FZF.sm, fontWeight: 500, color: T.amber600 }}>En pause</span><button type="button" onClick={() => up(M.resumeItemTimer(session, cur, ii))} style={btn("pri")}>Reprendre</button></div>
            : <button type="button" onClick={() => { up(M.startItemTimer(session, cur, ii)); openItem(item.id); }} style={{ ...btn("pri", true), alignSelf: "flex-start" }}><NavIcon name="play" size={16} />Début étape</button>}
          {/* actions */}
          <div style={{ display: "flex", flexDirection: "column" }}>{item.actions.map((act, ai) => { const on = !!it.actions[ai], info = M.actionInfo(act), ohm = M.showOhmFor(step, item), ov = (it.ohmValues || {})[ai] || "";
            return <div key={ai} style={{ borderTop: "1px solid " + T.line, padding: "6px 0" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <button type="button" role="checkbox" aria-checked={on} aria-label={act.txt} onClick={() => { const r = M.toggleAction(session, steps, cur, ii, ai); up(r.s); if (r.lube) setLube(true); }}
                  style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 10, border: "2px solid " + (on ? T.emerald600 : T.fieldLine), background: on ? T.emerald600 : T.card, color: T.onFill, cursor: "pointer", display: "grid", placeItems: "center" }}>{on && <NavIcon name="check" size={18} />}</button>
                <span style={{ flex: 1, fontSize: FZF.sm, color: on ? T.ink500 : T.ink900 }}>{act.txt}</span>
                <span style={{ textAlign: "right", flexShrink: 0 }}>{act.torque && <b style={{ display: "block", fontSize: FZF.sm, fontVariantNumeric: "tabular-nums" }}>{act.torque}</b>}{info && <span style={muted}>{info}</span>}</span></div>
              {ohm && <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, marginLeft: 50, fontSize: 12, color: T.ink700 }}>Valeur mesurée
                <input inputMode="decimal" value={ov} onChange={e => up(M.setOhm(session, cur, ii, ai, e.target.value))} placeholder="0" aria-label={"Valeur mesurée (Ω) : " + act.txt} aria-invalid={!!item.requireOhm && !String(ov).trim()}
                  style={{ ...inp(), width: 110, borderColor: item.requireOhm && !String(ov).trim() ? T.red500 : T.fieldLine }} />Ω</label>}
            </div>; })}</div>
          {item.requireOhm && <div role="note" style={{ fontSize: 12, color: T.red600, fontWeight: 500 }}>Valeurs ohmiques obligatoires : la production est bloquée tant que toutes les mesures ne sont pas saisies</div>}
          {item.fields && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8 }}>{item.fields.map(f => <label key={f.key} style={lab}>{f.label}
            <span style={{ display: "flex", gap: 6, alignItems: "center" }}><input inputMode={f.numeric ? "decimal" : undefined} value={(it.fieldValues || {})[f.key] || ""} placeholder={f.placeholder || ""} autoComplete="off" spellCheck={false} onChange={e => up(M.setFieldValue(session, cur, ii, f.key, e.target.value))} style={inp()} />{f.unit && <span>{f.unit}</span>}</span></label>)}</div>}
          {/* validations OP / VE */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 10 }}>
            <div style={{ background: T.surface, borderRadius: 14, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
              <b style={{ fontSize: FZF.sm }}>Technicien</b>
              <input aria-label="Nom OP" value={it.opName || ss.stepOp || ""} onChange={e => up(M.setItemField(session, cur, ii, "opName", e.target.value))} placeholder="Nom OP" style={inp()} />
              <textarea aria-label="Commentaire OP" value={it.opComment || ""} onChange={e => up(M.setItemField(session, cur, ii, "opComment", e.target.value))} placeholder="Commentaire…" rows={2} style={{ ...inp(), minHeight: 60, padding: 8, resize: "vertical" }} />
              <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={() => validOP(ii)} disabled={it.opDone} title={it.opDone ? "Déjà validée" : undefined} style={{ ...btn("pri"), flex: 1 }}>{it.opDone ? "Validé OP — " + it.opDate : "Valider (OP)"}</button>
                {it.opDone && <button type="button" onClick={() => unOP(ii)} aria-label="Annuler la validation OP" title="Revenir en arrière" style={btn()}><NavIcon name="undo" size={15} /></button>}</div>
            </div>
            <div style={{ background: T.surface, borderRadius: 14, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
              <b style={{ fontSize: FZF.sm }}>Vérificateur</b>
              <input aria-label="Nom VE" value={it.veName || ss.stepVe || ""} onChange={e => up(M.setItemField(session, cur, ii, "veName", e.target.value))} placeholder="Nom VE" style={inp()} />
              <textarea aria-label="Commentaire VE" value={it.veComment || ""} onChange={e => up(M.setItemField(session, cur, ii, "veComment", e.target.value))} placeholder="Commentaire…" rows={2} style={{ ...inp(), minHeight: 60, padding: 8, resize: "vertical" }} />
              {it.opDone && <select aria-label="Statut VE" value={it.ncReason || ""} disabled={it.veDone} onChange={e => up(M.setItemField(session, cur, ii, "ncReason", e.target.value))} style={inp()}>{NC.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
              {it.ncReason && it.ncReason !== "ok" && <span style={{ fontSize: 12, fontWeight: 600, color: T.red600 }}>NC : {(NC.find(x => x[0] === it.ncReason) || [0, it.ncReason])[1].replace(/^NC — /, "")}</span>}
              {it.opDone && <div><div style={muted}>Photos NC</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                {(it.photos || []).map(p => <PhotoThumb key={p} id={p} photoOf={photoOf} onOpen={setBig} />)}
                <label style={{ ...btn(), width: 56, height: 56, padding: 0, cursor: "pointer" }} aria-label="Ajouter une photo NC"><NavIcon name="plus" size={18} />
                  <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; const s2 = await addPhoto(session, cur, ii, f); if (s2) { up(s2); openItem(item.id); } }} /></label></div></div>}
              <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={() => up(M.validateVE(session, cur, ii))} disabled={it.veDone || !it.opDone} title={it.veDone ? "Déjà vérifiée" : !it.opDone ? "En attente de la validation OP" : undefined} style={{ ...btn(it.veDone ? "ok" : "sec"), flex: 1 }}>{it.veDone ? "Validé VE — " + it.veDate : it.opDone ? "Valider (VE)" : "Attente OP"}</button>
                {it.veDone && <button type="button" onClick={() => unVE(ii)} aria-label="Annuler la validation VE" title="Revenir en arrière" style={btn()}><NavIcon name="undo" size={15} /></button>}</div>
            </div>
          </div>
        </div>}
      </section>; })}
    </div></div>
    {/* numéros de série */}
    {step.snComponents && <section aria-label="Numéros de série" style={card()}>
      <div style={{ fontSize: FZF.sm, fontWeight: 600, marginBottom: 8 }}>Numéros de série</div>
      <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["Composant", "N° série (SN)", "OP", "VE"].map(h => <th key={h} style={{ textAlign: "left", fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
        <tbody>{step.snComponents.map(comp => { const k = M.snKey(comp), sd = ss.snData || {}; return <tr key={k}><td style={{ padding: 8 }}>{comp}</td>
          <td style={{ padding: 8 }}><div style={{ display: "flex", gap: 6 }}><input aria-label={"N° de série : " + comp} value={sd[k] || ""} onChange={e => up(M.setSn(session, cur, k, e.target.value))} placeholder="SN…" autoComplete="off" spellCheck={false} style={{ ...inp(), flex: 1, minWidth: 120 }} />
            {ui.SerialScan && <button type="button" onClick={() => setScan({ comp, k })} aria-label={"Lire le n° de série de " + comp + " à la caméra"} title="Lire à la caméra" style={{ ...btn(), padding: "0 10px" }}><NavIcon name="image" size={16} /></button>}</div></td>
          <td style={{ padding: 8 }}><input aria-label={"OP : " + comp} value={sd[k + "_op"] || ""} onChange={e => up(M.setSn(session, cur, k + "_op", e.target.value))} placeholder="OP" style={{ ...inp(), width: 80 }} /></td>
          <td style={{ padding: 8 }}><input aria-label={"VE : " + comp} value={sd[k + "_ve"] || ""} onChange={e => up(M.setSn(session, cur, k + "_ve", e.target.value))} placeholder="VE" style={{ ...inp(), width: 80 }} /></td></tr>; })}</tbody></table></div>
    </section>}
    <label style={{ ...lab, ...card() }}>Commentaire étape<textarea value={ss.comment || ""} onChange={e => up(M.setStepField(session, cur, "comment", e.target.value))} placeholder="Observations, anomalies…" rows={3} style={{ ...inp(), minHeight: 72, padding: 8, resize: "vertical" }} /></label>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", position: "sticky", bottom: "calc(var(--e-bottom-safe, 0px) + 8px)", zIndex: 5 }}>
      {cur > 0 ? <button type="button" onClick={() => go(cur - 1)} style={btn("sec", true)}><NavIcon name="caretLeft" size={16} />Précédent</button> : <button type="button" onClick={onHome} style={btn("sec", true)}>Accueil</button>}
      <button type="button" onClick={() => go(cur + 1)} style={btn("pri", true)}>{cur === steps.length - 1 ? "Rapport final" : "Suivant"}<NavIcon name="caretRight" size={16} /></button>
    </div>
    {/* rappel de graissage (4 s, se ferme au toucher) */}
    {lube && <button type="button" onClick={() => setLube(false)} aria-label="Fermer le rappel" style={{ position: "fixed", inset: 0, zIndex: 60, border: "none", background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", cursor: "pointer" }}>
      <span role="alert" style={{ background: T.card, color: T.ink900, borderRadius: 20, padding: "22px 28px", boxShadow: T.shadowCard, textAlign: "center", fontFamily: T.font }}><b style={{ display: "block", fontSize: FZF.lg }}>Petit rappel</b><span style={{ fontSize: FZF.md }}>N'oubliez pas de graisser</span></span></button>}
    {/* démarrer une reprise */}
    {rwForm && <div role="dialog" aria-modal="true" aria-label="Démarrer une reprise" style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
      <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(560px,100%)", display: "flex", flexDirection: "column", gap: 10, maxHeight: "90dvh", overflow: "auto" }}>
        <b style={{ fontSize: FZF.md }}>Démarrer une reprise</b>
        <span style={muted}>Étape {cur + 1} — {step.name}{session.serie ? " · " + session.serie : ""} · le temps de reprise est compté en non-valeur ajoutée (NVA)</span>
        <div role="radiogroup" aria-label="Type de reprise" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 6 }}>{RW_TYPES.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={rwForm.type === k} onClick={() => setRwForm(f => ({ ...f, type: k }))} style={btn(rwForm.type === k ? "pri" : "sec")}>{l}</button>)}</div>
        <label style={lab}>Sous-étape concernée (facultatif)<select value={rwForm.itemId} onChange={e => setRwForm(f => ({ ...f, itemId: e.target.value }))} style={inp()}><option value="">Toute l'étape</option>{step.items.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}</select></label>
        <label style={lab}>Précision (facultatif)<input value={rwForm.comment} onChange={e => setRwForm(f => ({ ...f, comment: e.target.value }))} placeholder="ex. trou Ø8 décalé sur longeron" style={inp()} /></label>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={() => setRwForm(null)} style={btn()}>Annuler</button>
          <button type="button" disabled={!rwForm.type} title={rwForm.type ? undefined : "Choisissez le type de reprise"} onClick={() => { up(M.rwStart(session, steps, cur, { ...rwForm, user: me })); setRwForm(null); ui.notify("Reprise démarrée — le chrono tourne", "ok"); }} style={btn("pri")}>Démarrer la reprise</button></div>
      </div></div>}
    {big && <button type="button" onClick={() => setBig(null)} aria-label="Fermer la photo" style={{ position: "fixed", inset: 0, zIndex: 70, border: "none", background: "rgba(0,0,0,.8)", display: "grid", placeItems: "center", cursor: "zoom-out", padding: 16 }}><img src={big} alt="" style={{ maxWidth: "100%", maxHeight: "90dvh", borderRadius: 12 }} /></button>}
  </div>);
}
function PhotoThumb({ id, photoOf, onOpen }) {
  const [src, setSrc] = useState(String(id).startsWith("data:") ? id : null);
  useEffect(() => { let on = true; if (!src) photoOf(id).then(d => { if (on && d) setSrc(d); }); return () => { on = false; }; }, [id, photoOf, src]);
  return <button type="button" onClick={() => src && onOpen(src)} aria-label="Voir la photo" style={{ width: 56, height: 56, borderRadius: 10, border: "1px solid " + T.line, padding: 0, overflow: "hidden", cursor: "zoom-in", background: T.surface }}>{src ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <NavIcon name="image" size={18} />}</button>;
}

// ═════ Rapport de montage (showReport : le montage est marqué terminé)
export function Report({ ref0, session, onHome, onBack, ui }) {
  const steps = M.stepsOf(ref0, M.modelIdOf(ref0, session)), prog = M.calcProgress(session);
  return (<div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <section style={{ ...card(), display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: FZF.lg, fontWeight: 600 }}>Rapport de montage — {M.modelNameOf(ref0, session)}</div>
      <div style={muted}>{session.serie} | {session.projet} | {session.date}{session.ofRef ? " | " + session.ofRef : ""}</div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: FZF.sm }}><span>Technicien : <b>{session.op || "–"}</b></span><span>Vérificateur : <b>{session.ve || "–"}</b></span></div>
      <div role="status" style={{ background: T.amber100, color: T.ink900, borderRadius: 12, padding: "8px 10px", fontSize: FZF.sm }}>Progression globale : <b>{prog.pct} %</b> — {prog.done}/{prog.total} items validés OP</div>
    </section>
    {steps.map((step, si) => { const ss = session.steps[si] || { items: [] }, op = ss.items.filter(it => it.opDone).length, ve = ss.items.filter(it => it.veDone).length;
      return <div key={step.id} style={{ ...card(), display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><b style={{ flex: 1, fontSize: FZF.sm }}>{step.name}</b><span style={{ fontSize: 12 }}>OP : {op}/{ss.items.length}</span><span style={{ fontSize: 12 }}>VE : {ve}/{ss.items.length}</span></div>
        {ss.comment && <div style={{ fontSize: 12, color: T.ink700 }}>{ss.comment}</div>}</div>; })}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" onClick={() => ui.print()} style={btn("pri", true)}><NavIcon name="printer" size={16} />Exporter PDF</button>
      <button type="button" onClick={onBack} style={btn("sec", true)}>Revenir à la checklist</button><button type="button" onClick={onHome} style={btn("sec", true)}>Accueil</button></div>
  </div>);
}
