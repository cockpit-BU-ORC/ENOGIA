// v576 — Production ORC, lot 2 (Terrain) : écrans portés de l'app « Checklist Montage » — requêtes NC / manque pièce (renderStepRequests,
// openRequestForm), e-Andon (renderAndonBar, openAndonForm, renderAndonStrip), manquants (renderManqBar, manqDeclare, renderManqSection),
// remplacements (openReplForm), notifications (cloche, panneau). Logique : ./terrain.js. Fichier du kit : React, thème, NavIcon et ./ seulement.
import React, { useMemo, useState } from "react";
import { WithColF, FTh, FBar } from "./colFilter"; // v594
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as X from "./terrainModel";

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 10, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 40, padding: "0 10px", boxSizing: "border-box", width: "100%" });
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, get color() { return T.ink700; } }; // v624 : accesseurs (clair / sombre)
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
// v765 : date et heure en mots (« 4 déc. à 9 h », l'année seulement si ce n'est pas l'année en cours)
const dt = v => { const d = v ? new Date(v) : null; if (!d || isNaN(d)) return "—"; const o = { day: "numeric", month: "short" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric";
  return d.toLocaleDateString("fr-FR", o) + " à " + d.getHours() + " h" + (d.getMinutes() ? String(d.getMinutes()).padStart(2, "0") : ""); };
const COL = { get red() { return T.red600; }, get orange() { return T.amber600; }, get blue() { return T.info600; }, get green() { return T.emerald600; }, get idle() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
function Chips({ options, value, onPick, label }) {
  return <div role="radiogroup" aria-label={label} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onPick(k)} style={btn(value === k ? "pri" : "sec")}>{l}</button>)}</div>;
}
function Dialog({ title, sub, onClose, children }) {
  return <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(580px,100%)", maxHeight: "90dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><b style={{ flex: 1, fontSize: FZF.md }}>{title}</b><button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn(), minHeight: 36, padding: "0 10px" }}><NavIcon name="close" size={14} /></button></div>
      {sub && <span style={muted}>{sub}</span>}{children}</div></div>;
}
const Err = ({ e }) => e ? <div role="alert" style={{ fontSize: FZF.sm, color: T.red600, fontWeight: 500 }}>{e}</div> : null;

// ═════ Barres du terrain dans l'en-tête d'une étape (checklist)
// v624 (piste B de la maquette v624) : boutons de l'étape aux places de l'origine — NC | manque pièce, aide | arrêt | QR machine,
// puis reprise, pièce remplacée et « Tout vérifier » sur toute la largeur ; slots = { qr, rework, ve } fournis par la checklist
const wide = { width: "100%", justifyContent: "center", minHeight: 44 };
export function TerrainBars({ ref0, session, steps, si, terrain, ui, canClose, slots }) {
  const step = steps[si], reqs = (session.steps[si].requests || []), [form, setForm] = useState(null), [err, setErr] = useState("");
  const nNc = reqs.filter(r => r.kind === "nc").length, nSt = reqs.filter(r => r.kind === "stock").length;
  const andon = X.openAndonFor(terrain.andonList, session.id), cfg = X.andonCfg(ref0);
  const manq = (terrain.manqList || []).filter(m => String(m.sessionId) === String(session.id) && !m.receivedAt);
  const close = () => { setForm(null); setErr(""); };
  const openReq = kind => { setErr(""); setForm({ k: "req", kind, type: null, cause: null, itemId: "", desc: "", by: session.steps[si].stepOp || session.op || "", ref: "", qty: "", bloquante: false, photos: [] }); };
  const sendReq = async () => { const b = X.buildRequest(form, terrain.me); if (b.error) { setErr(b.error); return; } close(); await terrain.submitRequest(b.r, form.photos, si); };
  const addReqPhoto = async f => { if (!f) return; try { const d = await ui.compressImage(f); setForm(o => ({ ...o, photos: [...o.photos, d].slice(0, X.REQ_MAX_PHOTOS) })); } catch (e) { setErr("Photo illisible, réessayez"); } };
  const nc = X.ncTypesOf(ref0), causes = X.stockCausesOf(ref0);
  return (<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    {/* requêtes qualité / manque pièce */}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: 8 }}>
      <button type="button" onClick={() => openReq("nc")} style={{ ...btn(), ...wide, borderColor: T.amber500 }}><NavIcon name="warning" size={15} />Requête qualité NC{nNc ? " · " + nNc : ""}</button>
      <button type="button" onClick={() => openReq("stock")} style={{ ...btn(), ...wide, borderColor: T.amber500 }}><NavIcon name="inbox" size={15} />Manque pièce{nSt ? " · " + nSt : ""}</button>
    </div>
    {reqs.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{reqs.slice().reverse().map(r => <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", background: T.surface, borderRadius: 12, padding: "8px 10px", opacity: r.status === "closed" ? .65 : 1, flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 200 }}><b style={{ fontSize: FZF.sm }}>{X.requestTitle(r, ref0)}</b><div style={muted}>{(step.items.find(i => i.id === r.itemId) || {}).label || "Étape entière"} · {dt(r.date)} · {r.by || "—"}</div>
        {r.desc && <div style={{ fontSize: 12, color: T.ink700 }}>{r.desc}</div>}
        {(r.photos || []).length > 0 && <div style={{ display: "flex", gap: 6, marginTop: 4 }}>{r.photos.map((pid, i) => <button key={pid} type="button" onClick={() => terrain.viewPhoto(pid)} style={{ ...btn(), minHeight: 32 }}><NavIcon name="image" size={14} />{i + 1}</button>)}</div>}</div>
      <span style={{ fontSize: 12, fontWeight: 600, color: r.status === "closed" ? T.emerald600 : T.amber600 }}>{r.status === "closed" ? "Clôturée" : "Ouverte"}</span>
      {canClose && r.status !== "closed" && <button type="button" onClick={() => terrain.closeRequest(si, r.id)} style={btn()}>Clôturer</button>}</div>)}</div>}
    {/* e-Andon */}
    <div style={{ display: "grid", gridTemplateColumns: andon.length ? "minmax(0,1fr) auto" : "minmax(0,1fr) minmax(0,1fr) auto", gap: 8, alignItems: "stretch" }}>
      {andon.map(a => <div key={a.id} role="status" style={{ flex: "1 1 260px", display: "flex", gap: 8, alignItems: "center", borderRadius: 12, padding: "8px 10px", background: a.color === "red" ? T.red100 : T.amber100 }}>
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: COL[a.color] }} />
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: FZF.sm }}>{a.color === "red" ? "Arrêt en cours" : "Aide demandée"}</b> — {a.reason}
          <div style={muted}>{a.ackAt ? "Pris en charge" + (a.ackBy ? " par " + a.ackBy.split("@")[0] : "") : "En attente de prise en charge"} · {X.fmtMin(X.minsSince(a.createdAt))}{a.escalatedAt ? " · escaladé" : ""}</div></div>
        <button type="button" onClick={() => terrain.resolveAndon(a.id)} style={btn()}>Résolu</button></div>)}
      {!andon.length && <><button type="button" onClick={() => { setErr(""); setForm({ k: "andon", color: "orange", reason: null, comment: "" }); }} style={{ ...btn(), ...wide, borderColor: T.amber500 }}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: COL.orange }} />Besoin d'aide</button>
        <button type="button" onClick={() => { setErr(""); setForm({ k: "andon", color: "red", reason: null, comment: "" }); }} style={{ ...btn(), ...wide, borderColor: T.red500 }}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: COL.red }} />Arrêt</button></>}
      {slots && slots.qr}
    </div>
    {slots && slots.rework}
    {/* composants manquants */}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {manq.map(m => { const c = X.manqCalc(m, session, steps); return <div key={m.id} style={{ flex: "1 1 260px", display: "flex", gap: 8, alignItems: "center", borderRadius: 12, padding: "8px 10px", background: c.block > 0 ? T.red100 : T.surface }}>
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: FZF.sm }}>{m.comp} manquant{/e$/.test(m.comp) ? "e" : ""}</b> depuis {X.fmtWd(c.wait)} ouvrés
          <div style={muted}>{c.block > 0 ? "bloque la machine depuis " + X.fmtWd(c.block) + " (" + c.need.stepName + ")" : c.need && c.need.at ? "" : "pas encore bloquant — nécessaire à l'" + X.manqLabelOf(m.comp).toLowerCase()}</div></div>
        <button type="button" onClick={() => terrain.receiveManq(m.id)} style={btn()}>Reçu</button></div>; })}
    </div>
    <button type="button" onClick={() => { setErr(""); setForm({ k: "repl", sessionId: String(session.id), text: "", art: null, qty: "1", unit: "", reason: null, comment: "", out: true }); }} style={{ ...btn(), ...wide }}><NavIcon name="wrench" size={14} />Pièce remplacée</button>
    {slots && slots.ve}
    <button type="button" onClick={() => { setErr(""); setForm({ k: "manq", comp: null, since: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) }); }} style={{ all: "unset", position: "relative", cursor: "pointer", alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, fontSize: 13, color: T.accentInk || T.ink700, textDecoration: "underline", textUnderlineOffset: 3 }}><NavIcon name="plus" size={14} />Déclarer un composant manquant</button>
    {/* formulaires */}
    {form && form.k === "req" && <Dialog title={form.kind === "nc" ? "Requête qualité — NC" : "Manque pièce"} sub={"Étape " + (si + 1) + " — " + step.name + " · " + (session.serie || "") + " " + (session.projet || "")} onClose={close}>
      <label style={lab}>Sous-étape concernée<select value={form.itemId} onChange={e => setForm(o => ({ ...o, itemId: e.target.value }))} style={inp()}><option value="">Étape entière</option>{step.items.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}</select></label>
      {form.kind === "nc" ? <><span style={lab}>Type de non-conformité</span><Chips label="Type de non-conformité" options={Object.entries(nc)} value={form.type} onPick={k => setForm(o => ({ ...o, type: k }))} />
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm, minHeight: 36 }}><input type="checkbox" checked={form.bloquante} onChange={e => setForm(o => ({ ...o, bloquante: e.target.checked }))} style={{ width: 20, height: 20 }} />NC bloquante : la machine est à l'arrêt (Andon rouge)</label></>
        : <><span style={lab}>Cause</span><Chips label="Cause" options={Object.entries(causes)} value={form.cause} onPick={k => setForm(o => ({ ...o, cause: k }))} />
          <label style={lab}>Référence / désignation de la pièce<input list="orc-stock-refs" value={form.ref} onChange={e => setForm(o => ({ ...o, ref: e.target.value }))} placeholder="ex. Joint plat DN125 PN25/40" autoComplete="off" style={inp()} /></label>
          <datalist id="orc-stock-refs">{(terrain.stockList || []).slice(0, 800).map(a => <option key={a.id} value={a.designation || a.ref} />)}</datalist>
          <label style={lab}>Quantité manquante<input inputMode="numeric" value={form.qty} onChange={e => setForm(o => ({ ...o, qty: e.target.value }))} placeholder="1" style={inp()} /></label></>}
      <label style={lab}>Description<textarea value={form.desc} onChange={e => setForm(o => ({ ...o, desc: e.target.value }))} rows={3} placeholder={form.kind === "nc" ? "Ce qui a été constaté…" : "Précisions (facultatif)…"} style={{ ...inp(), minHeight: 70, padding: 8 }} /></label>
      <span style={lab}>Photos ({X.REQ_MAX_PHOTOS} au plus)</span>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{form.photos.map((d, i) => <span key={i} style={{ position: "relative" }}><img src={d} alt={"Photo " + (i + 1)} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 10 }} />
        <button type="button" onClick={() => setForm(o => ({ ...o, photos: o.photos.filter((_, j) => j !== i) }))} aria-label={"Retirer la photo " + (i + 1)} style={{ position: "absolute", top: -6, right: -6, width: 26, height: 26, borderRadius: 99, border: "none", background: T.ink900, color: T.onFill, cursor: "pointer" }}>×</button></span>)}
        {form.photos.length < X.REQ_MAX_PHOTOS && <label style={{ ...btn(), cursor: "pointer" }}><NavIcon name="image" size={15} />Prendre une photo<input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; addReqPhoto(f); }} /></label>}</div>
      <label style={lab}>Déclaré par<input value={form.by} onChange={e => setForm(o => ({ ...o, by: e.target.value }))} style={inp()} /></label>
      <div style={{ fontSize: 12, color: T.ink700 }}>Une notification est envoyée aux responsables dans la page</div>
      <Err e={err} /><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={close} style={btn()}>Annuler</button><button type="button" onClick={sendReq} style={btn("pri")}>Envoyer</button></div>
    </Dialog>}
    {form && form.k === "andon" && <Dialog title={form.color === "red" ? "Andon rouge — arrêt" : "Andon orange — besoin d'aide"} sub={"Étape " + (si + 1) + " — " + step.name + " · " + (session.serie || "")} onClose={close}>
      <span style={lab}>Motif</span><Chips label="Motif" options={(cfg.reasons[form.color] || []).map(r => [r, r])} value={form.reason} onPick={k => setForm(o => ({ ...o, reason: k }))} />
      <label style={lab}>Précision (facultatif)<input value={form.comment} onChange={e => setForm(o => ({ ...o, comment: e.target.value }))} style={inp()} /></label>
      <div style={{ fontSize: 12, color: T.ink700 }}>Le chef d'équipe est prévenu immédiatement. Sans prise en charge sous {cfg.delay[form.color]} min, l'alerte monte au responsable de production</div>
      <Err e={err} /><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={close} style={btn()}>Annuler</button>
        <button type="button" onClick={() => { if (!form.reason) { setErr("Choisissez un motif"); return; } terrain.raiseAndon(form.color, form.reason, { comment: form.comment, si }); close(); }} style={btn("pri")}>Lancer l'alerte</button></div>
    </Dialog>}
    {form && form.k === "manq" && <Dialog title="Composant manquant" sub={(session.projet || "") + " · " + (session.serie || "")} onClose={close}>
      <span style={lab}>Composant</span><Chips label="Composant" options={X.MANQ_NEED.map(r => [r[0], r[0]])} value={form.comp} onPick={k => setForm(o => ({ ...o, comp: k }))} />
      <label style={lab}>Manquant depuis<input type="datetime-local" value={form.since} onChange={e => setForm(o => ({ ...o, since: e.target.value }))} style={inp()} /></label>
      <Err e={err} /><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={close} style={btn()}>Annuler</button>
        <button type="button" onClick={() => { if (!form.comp) { setErr("Choisissez le composant"); return; } terrain.declareManq(form.comp, form.since); close(); }} style={btn("pri")}>Enregistrer</button></div>
    </Dialog>}
    {form && form.k === "repl" && <ReplForm ref0={ref0} form={form} setForm={setForm} err={err} setErr={setErr} close={close} terrain={terrain} stepName={step.name} />}
  </div>);
}
function ReplForm({ ref0, form, setForm, err, setErr, close, terrain, stepName }) {
  const reasons = (ref0 && ref0.REPL_REASONS) || X.REPL_REASONS_DEFAULT, stock = terrain.stockList || [];
  const pick = v => { const a = stock.find(x => X.artLabel(x) === v) || null, p = X.artPrice(a); setForm(o => ({ ...o, text: v, art: a, unit: a && p != null && o.unit === "" ? String(p) : o.unit })); };
  const tot = (+form.qty || 0) * (+form.unit || 0);
  return <Dialog title="Remplacement de fourniture / matière" sub="Pièce ou matière remplacée en plus de la gamme : le surcoût est suivi dans le tableau de bord (coûts)" onClose={close}>
    <label style={lab}>Machine<select value={form.sessionId} onChange={e => setForm(o => ({ ...o, sessionId: e.target.value }))} style={inp()}>{(terrain.sessionsAll || []).map(s => <option key={s.id} value={String(s.id)}>{((s.projet && s.projet !== "–" ? s.projet : "") || s.serie || "")} · {terrain.modelNameOf(s)}</option>)}</select></label>
    <label style={lab}>Article remplacé<input list="orc-repl-list" value={form.text} onChange={e => pick(e.target.value)} placeholder="Rechercher dans le stock ou saisir librement" autoComplete="off" style={inp()} /></label>
    <datalist id="orc-repl-list">{stock.slice(0, 800).map(a => <option key={a.id} value={X.artLabel(a)} />)}</datalist>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><label style={lab}>Quantité<input type="number" min="0" step="any" value={form.qty} onChange={e => setForm(o => ({ ...o, qty: e.target.value }))} style={inp()} /></label>
      <label style={lab}>Prix unitaire (€ HT)<input type="number" min="0" step="0.01" value={form.unit} onChange={e => setForm(o => ({ ...o, unit: e.target.value }))} placeholder="0,00" style={inp()} /></label></div>
    {tot > 0 && <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.red600 }}>Surcoût : {tot.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</div>}
    <span style={lab}>Motif</span><Chips label="Motif" options={reasons.map(r => [r, r])} value={form.reason} onPick={k => setForm(o => ({ ...o, reason: k }))} />
    <label style={lab}>Précision (facultatif)<input value={form.comment} onChange={e => setForm(o => ({ ...o, comment: e.target.value }))} style={inp()} /></label>
    {form.art && <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm, minHeight: 36 }}><input type="checkbox" checked={form.out} onChange={e => setForm(o => ({ ...o, out: e.target.checked }))} style={{ width: 20, height: 20 }} />Sortir la quantité du stock</label>}
    <Err e={err} /><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={close} style={btn()}>Annuler</button>
      <button type="button" onClick={async () => { const s = (terrain.sessionsAll || []).find(x => String(x.id) === String(form.sessionId));
        const b = X.buildReplacement({ ...form, session: s, stepName, user: terrain.me }); if (b.error) { setErr(b.error); return; } close(); await terrain.saveRepl(b.r, form.art && form.out); }} style={btn("pri")}>Enregistrer</button></div>
  </Dialog>;
}

// ═════ Cloche des notifications (destinataires des requêtes et des andons)
export function NotifBell({ ui, list, me, onRead, onReadAll, onOpen }) {
  const [open, setOpen] = useState(false), unread = X.unreadFor(list, me);
  const phone = ui && ui.isPhone ? ui.isPhone() : false; // v867 : la liste s'ouvrait hors de l'écran à gauche ; au téléphone, posée en bas de l'écran (règle V853)
  return (<div style={{ position: "relative" }}>
    <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={"Notifications" + (unread.length ? " : " + unread.length + " non lue" + (unread.length > 1 ? "s" : "") : "")} style={{ ...btn(), border: "none", color: T.ink700, position: "relative" }}>
      <NavIcon name="bell" size={16} />Notifications{unread.length > 0 && <span style={{ color: T.red600, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{unread.length > 99 ? "99+" : unread.length}</span>}</button>
    {open && <div role="dialog" aria-label="Notifications" style={{ ...(phone ? { position: "fixed", left: 8, right: 8, bottom: "calc(var(--e-bottom-safe, 0px) + 8px)", zIndex: 3100 } : { position: "absolute", left: 0, top: "calc(100% + 6px)", zIndex: 50, width: "min(420px, calc(100vw - 16px))" }), boxSizing: "border-box", maxHeight: "70dvh", overflow: "auto", ...card(), borderRadius: 16, border: "none", boxShadow: T.shadowCard, padding: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px 8px" }}><b style={{ flex: 1 }}>Notifications</b>{unread.length > 0 && <button type="button" onClick={onReadAll} style={{ ...btn(), minHeight: 32 }}>Tout marquer lu</button>}</div>
      {list.length ? list.slice(0, 60).map(n => { const un = !(n.readBy || []).includes(String(me).toLowerCase());
        return <button key={n.id} type="button" onClick={() => { setOpen(false); onRead(n); onOpen(n); }} style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "flex", gap: 8, width: "100%", padding: "8px 6px", borderTop: "1px solid " + T.line, background: un ? T.surface : "transparent", borderRadius: 8 }}>
          <span aria-hidden="true" style={{ width: 8, height: 8, marginTop: 6, borderRadius: 99, background: un ? T.redFill : "transparent", flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: FZF.sm }}>{String(n.title).replace(/^(⚠️|📦|🚨)\s*/u, "")}</b><span style={{ display: "block", fontSize: 12, color: T.ink700 }}>{n.body}</span>
            <span style={{ display: "block", ...muted }}>{dt(n.createdAt)} · {n.by || "—"}{n.photos ? " · " + n.photos + " photo" + (n.photos > 1 ? "s" : "") : ""}</span></span></button>; })
        : <div style={{ padding: 20, textAlign: "center", ...muted }}>Aucune notification</div>}
    </div>}
  </div>);
}

// ═════ Onglet Terrain : alertes Andon de l'atelier (bandeau) et suivi des composants manquants
export function TerrainTab({ ui, ref0, sessions, terrain, stepsOf, modelNameOf, canManage, canEditDates, onOpenSession }) {
  const andon = useMemo(() => (terrain.andonList || []).filter(a => !a.resolvedAt).sort((a, b) => (a.color === "red" ? 0 : 1) - (b.color === "red" ? 0 : 1) || String(a.createdAt).localeCompare(String(b.createdAt))), [terrain.andonList]);
  const react = X.andonReactToday(terrain.andonList); // v765 : machines en cours et articles à commander sont au tableau de bord et dans Stock
  const byId = useMemo(() => Object.fromEntries(sessions.map(s => [String(s.id), s])), [sessions]);
  const rows = (terrain.manqList || []).map(m => { const s = byId[String(m.sessionId)]; return { m, s, c: X.manqCalc(m, s, s ? stepsOf(s) : []) }; }).sort((a, b) => (a.c.open ? 0 : 1) - (b.c.open ? 0 : 1) || b.c.block - a.c.block);
  const open = rows.filter(r => r.c.open), blockTot = rows.reduce((a, r) => a + r.c.block, 0);
  const tile = (l, v, sub, tone) => <div style={{ ...card(), flex: "1 1 160px" }}><div style={muted}>{l}</div><div style={{ fontSize: 26, fontWeight: 600, color: tone || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div>{sub && <div style={muted}>{sub}</div>}</div>;
  const [edAt, setEdAt] = useState(""); // v765 : date modifiée sur place (clic sur la date), plus de champ toujours ouvert
  const dateCell = (m, k, lbl) => canEditDates && edAt === m.id + k ? <input type="datetime-local" ref={el => { if (el && !el.dataset.f) { el.dataset.f = "1"; el.focus(); } }} aria-label={lbl + " : " + m.comp} defaultValue={loc(m[k])} onBlur={e => { if (e.target.value) terrain.editManq(m.id, k, e.target.value); setEdAt(""); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEdAt(""); }} style={{ ...inp(), width: 200 }} />
    : canEditDates ? <button type="button" onClick={() => setEdAt(m.id + k)} title="Modifier la date" style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, color: T.ink900, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 4, minHeight: 28 }}>{dt(m[k])}</button> : dt(m[k]);
  const phone = ui && ui.isPhone ? ui.isPhone() : false; // v850 (lot 9 téléphone) : un composant manquant = une carte
  const recuCell = m => m.receivedAt ? dateCell(m, "receivedAt", "Reçu") : <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 7, background: T.amber500 }} />en attente</span>;
  const loc = v => v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
  return (<div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <section aria-label="Alertes de l'atelier" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{tile("Andons ouverts", andon.length, andon.length ? andon.filter(a => a.color === "red").length + " rouge" + (andon.filter(a => a.color === "red").length > 1 ? "s" : "") : "tout tourne", andon.length ? T.red600 : null)}{tile("Temps de réaction du jour", react == null ? "—" : react + " min", react == null ? "aucun andon pris aujourd'hui" : "moyenne")}{tile("Composants manquants", open.length, "en attente de réception", open.length ? T.amber600 : null)}{tile("Jours bloqués", X.fmtWd(blockTot), "machine arrêtée faute de pièce", blockTot ? T.red600 : null)}</div>
      <div style={card()}><b style={{ fontSize: FZF.md, fontWeight: 600 }}>Andons ouverts</b>{andon.length ? andon.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid " + T.line, padding: "8px 0 8px 12px", marginTop: 6, flexWrap: "wrap", boxShadow: "inset 3px 0 0 " + COL[a.color] }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.sm, fontWeight: 500, color: COL[a.color] }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: COL[a.color] }} />{a.color === "red" ? "Rouge" : a.color === "orange" ? "Orange" : "Andon"}</span>
        <div style={{ flex: 1, minWidth: 200 }}><b style={{ fontSize: FZF.sm }}>{a.sn || ""}</b> · {a.stepName || ""}<div style={muted}>{a.color === "red" ? "Arrêt" : "Aide"} — {a.reason} · {X.fmtMin(X.minsSince(a.createdAt))}{a.ackAt ? " · pris en charge" : ""}{a.escalatedAt ? " · escaladé" : ""}</div></div>
        {byId[String(a.sessionId)] && <button type="button" onClick={() => onOpenSession(a.sessionId, a.si)} style={{ ...btn(), border: "none", color: T.ink700 }}>Ouvrir</button>}
        {canManage && !a.ackAt && <button type="button" onClick={() => terrain.ackAndon(a.id)} style={btn()}>Je prends</button>}
        {canManage && <button type="button" onClick={() => terrain.resolveAndon(a.id)} style={btn("pri")}>Résolu</button>}</div>)
        : <p style={{ margin: "6px 0 0", ...muted }}>Aucune alerte Andon : tout tourne</p>}</div>
    </section>
    <section aria-label="Composants manquants" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={card()}><b style={{ display: "block", fontSize: FZF.md, fontWeight: 600, marginBottom: 6 }}>Composants manquants <span style={{ ...muted, fontWeight: 400, fontSize: FZF.sm }}>impact sur les délais</span></b>{rows.length ? <WithColF rows={rows} sortBy={{ depuis: x => x.m.declaredAt, att: x => x.c.wait, bloq: x => x.c.block }} getters={{ pj: x => x.m.pj, comp: x => x.m.comp, recu: x => (x.m.receivedAt ? "Reçu" : "En attente") }}>{fc => <><FBar fc={fc} labels={{ pj: "PJ", comp: "Composant", recu: "Reçu" }} />{phone ? <ul aria-label="Composants manquants" style={{ listStyle: "none", margin: 0, padding: 0 }}>{fc.rows.map(({ m, c }) => <li key={m.id} style={{ borderTop: "1px solid " + T.line, padding: "10px 0", boxShadow: c.block > 0 ? "inset 3px 0 0 " + T.red600 : "none", paddingLeft: c.block > 0 ? 10 : 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontFamily: T.fontMono, fontSize: 14 }}>{m.pj || ""}</b><span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 500 }}>{m.comp}</span>{c.block > 0 && <span style={{ fontSize: 13, fontWeight: 600, color: T.red600, whiteSpace: "nowrap" }}>{X.fmtWd(c.block)} bloqué</span>}</div>
          {m.note && <div style={muted}>{m.note}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 6, fontSize: 14 }}>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Manquant depuis</span>{dateCell(m, "declaredAt", "Manquant depuis")}</span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Besoin réel</span>{c.need && c.need.at ? dt(c.need.at) : <span style={{ color: T.ink500 }}>{c.need ? "étape " + c.need.step + " pas atteinte" : "—"}</span>}</span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Reçu</span>{recuCell(m)}</span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Attente</span>{X.fmtWd(c.wait)}</span></div>
          {c.open && <button type="button" onClick={() => terrain.receiveManq(m.id)} style={{ ...btn(), marginTop: 8, minHeight: 44 }}>Marquer reçu</button>}</li>)}</ul>
        : <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}>
        <thead><tr>{["PJ", "Composant", "Manquant depuis", "Besoin réel", "Reçu", "Attente", "Bloquant", ""].map((h, i) => [0, 1, 2, 4, 5, 6].includes(i) ? <FTh key={i} label={h} col={["pj", "comp", "depuis", "", "recu", "att", "bloq"][i]} nofilter={[2, 5, 6].includes(i)} fc={fc} style={{ textAlign: "left", fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }} /> : <th key={i} style={{ textAlign: i >= 5 && i <= 6 ? "right" : "left", fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
        <tbody>{fc.rows.map(({ m, c }) => <tr key={m.id}>
          <td style={{ padding: 8, fontFamily: T.fontMono }}>{m.pj || ""}</td><td style={{ padding: 8 }}>{m.comp}{m.note && <div style={muted}>{m.note}</div>}</td>
          <td style={{ padding: 8 }}>{dateCell(m, "declaredAt", "Manquant depuis")}</td>
          <td style={{ padding: 8 }}>{c.need && c.need.at ? <>{dt(c.need.at)}<div style={muted}>{c.need.stepName}</div></> : <span style={muted}>{c.need ? "étape " + c.need.step + " pas encore atteinte" : "—"}</span>}</td>
          <td style={{ padding: 8 }}>{m.receivedAt ? dateCell(m, "receivedAt", "Reçu") : <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 7, background: T.amber500 }} />en attente</span>}</td>
          <td style={{ padding: 8, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{X.fmtWd(c.wait)}</td><td style={{ padding: 8, textAlign: "right", fontWeight: 600, color: c.block > 0 ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{X.fmtWd(c.block)}</td>
          <td style={{ padding: 8 }}>{c.open && <button type="button" onClick={() => terrain.receiveManq(m.id)} style={{ ...btn(), border: "none", color: T.ink700, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 4, whiteSpace: "nowrap" }}>Marquer reçu</button>}</td></tr>)}</tbody></table></div>}</>}</WithColF>
        : <p style={{ margin: 0, ...muted }}>Aucun composant manquant suivi</p>}</div>
    </section>
  </div>);
}
