// v542 (maquette v540-cotech.html, validée : « Cotech : OK ») : page CoTech — réunion technique tous les 15 jours.
// Sujets proposés par les managers (profil cotech « m » ou « v »), validés et placés sur une séance par les valideurs (« v », propriétaire),
// actions confiées à une personne qui met à jour statut, date (la première reste) et commentaire. Données : src/cotech.js, useCotech.
// v591 (maquette v591-cotech.html, validée : « Go émojis ») : fiche d'un sujet = la slide du CoTech (question, situation, enjeux,
// proposition, impacts, décision et actions) avec aperçu en direct ; sujets rangés par séance dans leur ordre de passage, à glisser
// (même séance = ordre ; autre séance = renvoi gardé dans l'historique ; « À placer » = retiré) ; filtres par colonne ; actions de
// chaque sujet sous sa ligne ; chiffres des actions ; PowerPoint d'une séance ou d'un sujet (modèle « BU_ORC - CoTech n°X »).
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft, inkOn } from "../theme";
import { PageHead, Tabs, Pill, Segmented, NavIcon, notify, tableTh, tableTd, linkBtn } from "./SharedUI";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { useUnsavedGuard } from "../unsavedGuard";
import { useCotech } from "../useAppData";
import { usePointerDnD } from "../pointerDrag";
import { burstAt, stampOn, checkOn, riseAt } from "../validateFx";
import { profileOf } from "../profiles";
import { poleName } from "../raiPoles";
import { TOPIC_TYPES, TOPIC_ST, ACT_ST, PRIOS, nextTopicRef, nextActionRef, newId, sessionsOf, sessionLabel, nextSession, proposeSession,
  topicsOf, actionsOf, actionFlags, editAction, isOpenAct, importPatch, whosOf, withWhos, isMine,
  IMPACTS, TOPIC_EMO, ACT_EMO, sessionTopics, moveTopic, withHist, lastRenvoi, topicActs, actionKpis, histText } from "../cotech";

const today = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");
const lc = s => String(s || "").trim().toLowerCase();
const nowIso = () => new Date().toISOString();
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 13, padding: "6px 8px", minHeight: 34, width: "100%", boxSizing: "border-box" });
const lab = () => ({ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, fontWeight: 500, color: T.ink500, minWidth: 0 });
const ST_SORT = ["renvoye", "apresenter", "avalider", "go", "refuse", "clos"]; // v595 : tri par statut, sujets renvoyés en tête
const prioTone = p => (p === "P1" ? "bad" : p === "P2" ? "warn" : "neutral");
const pptx = () => import("../reports/cotechPptx");

function Dialog({ title, onClose, dirty, width = 720, children, foot }) {
  const close = async () => { if (dirty && !(await askConfirm({ title: "Fermer sans enregistrer ?", message: "Ce que vous avez écrit sera perdu.", confirmLabel: "Fermer", danger: true }))) return; onClose(); };
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) close(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}
    style={{ position: "fixed", inset: 0, zIndex: 1300, background: "rgba(8,12,28,.32)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={title} className="enogia-modal-pop" style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, width: "min(" + width + "px, 100%)", maxHeight: "94dvh", display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: T.font, color: T.ink900 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: "1px solid " + T.line }}>
        <h2 style={{ margin: 0, flex: 1, minWidth: 0, fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.lg }}>{title}</h2>
        <button type="button" onClick={close} aria-label="Fermer" style={{ ...btn("ghost", "sm"), width: 34, padding: 0 }}><NavIcon name="close" size={16} /></button>
      </div>
      <div style={{ padding: 18, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
      {foot && <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap", padding: "12px 18px", borderTop: "1px solid " + T.line }}>{foot}</div>}
    </div></div>, document.body);
}

// v555 : statut = pastille pleine (GO, Fait : vert ; NO GO, Bloqué : rouge ; Renvoyé, En cours : orange ; À présenter : bleu), entrée
// animée à chaque changement (key = statut ; immobile si « réduire les animations »). v591 : l'émoji remplace l'icône (second signe).
function StPill({ st, map, size }) {
  const [l, tone] = map[st] || Object.values(map)[0], bg = { ok: T.emerald600, bad: T.redFill, warn: T.amber500, accent: T.info500 }[tone];
  const emo = (map === ACT_ST ? ACT_EMO : TOPIC_EMO)[st];
  return <span key={st} className="e-st-pop" style={{ display: "inline-flex" }}>{bg
    ? <Pill size={size} bg={bg} ink={inkOn(bg)} style={{ fontWeight: 600 }}>{emo && <span aria-hidden="true">{emo}</span>}{l}</Pill>
    : <Pill size={size} tone="neutral">{emo && <span aria-hidden="true">{emo}</span>}{l}</Pill>}</span>;
}
function WhoPicker({ people, value, onChange, label }) {
  const set = new Set(value || []);
  return <div role="group" aria-label={label} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{people.map(p => { const on = set.has(p.email);
    return <button key={p.email} type="button" className="e-chip" aria-pressed={on} onClick={() => { const n = new Set(set); if (n.has(p.email)) n.delete(p.email); else n.add(p.email); onChange([...n]); }}
      style={{ display: "inline-flex", alignItems: "center", minHeight: 28, padding: "2px 10px", borderRadius: 999, border: "1px solid " + (on ? T.teal500 : T.line), background: on ? T.teal100 : T.card, color: on ? T.teal600 : T.ink700, fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer" }}>{p.name}</button>; })}</div>;
}

// ── La slide d'un sujet en HTML (aperçu en direct du formulaire, et fiche du sujet) — même découpage que le modèle Google Slides
// v599 (direction B validée) : aperçu = la slide du PowerPoint — à gauche ce qu'on vote (question, proposition), à droite pourquoi
// (faits, ce que ça change avec le niveau de chaque impact), en bas la décision
const LVL_C = () => ({ faible: T.emerald600, moyen: T.amber500, fort: T.redFill });
function SlideCard({ t, acts, sessions }) {
  const im = t.impacts || {}, lv = t.impactLvl || {}, rv = lastRenvoi(t), fromS = rv && (sessions || []).find(x => x.id === rv.from);
  const lab = (x, c) => <div style={{ fontSize: 12, fontWeight: 600, color: c || T.teal600, marginBottom: 4 }}>{x}</div>;
  const dec = [["GO", "go", T.emerald600], ["NO GO", "refuse", T.redFill], ["RENVOYÉ", "renvoye", T.amber500]], decided = dec.some(d => d[1] === t.status);
  const meta = [t.ref, t.prio, t.byName, t.gamme || "toutes gammes", /deep/i.test(t.type || "") ? "sujet de fond" : "quick win", fromS ? "renvoyé du n°" + fromS.n : rv ? "renvoyé" : ""].filter(Boolean).join(" · ");
  return <div aria-label="Aperçu de la slide" style={{ flexShrink: 0, borderRadius: 12, overflow: "hidden", background: T.card, boxShadow: T.shadowCard, display: "flex", flexDirection: "column", minWidth: 0 }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
      <div style={{ background: T.teal100, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
        <div><div style={{ fontSize: 12, fontWeight: 600, color: T.teal600 }}>{meta}</div><div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600, color: T.teal600, overflowWrap: "anywhere" }}>{t.t || "Titre du sujet"}</div></div>
        <div>{lab("La question")}<div style={{ fontSize: FZ.md, fontWeight: 600, color: t.question ? T.ink900 : T.ink500, overflowWrap: "anywhere" }}>{t.question || "Question à formuler par le porteur"}</div></div>
        <div>{lab("Ce que propose le porteur")}<div style={{ fontSize: FZ.sm, color: t.proposition ? T.ink900 : T.ink500, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{t.proposition || "—"}</div></div>
        {t.timing && <div style={{ fontSize: FZ.xs, color: T.ink700 }}><b style={{ fontWeight: 600, color: T.teal600 }}>Application</b> {t.timing}</div>}
      </div>
      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
        <div>{lab("Les faits")}<div style={{ fontSize: FZ.sm, color: t.desc ? T.ink900 : T.ink500, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{t.desc || "—"}</div>
          {t.enjeux && <div style={{ fontSize: FZ.sm, marginTop: 4, overflowWrap: "anywhere" }}><b style={{ fontWeight: 600 }}>Si on ne fait rien : </b>{t.enjeux}</div>}</div>
        <div>{lab("Ce que ça change")}{IMPACTS.map(([k, l]) => <div key={k} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: FZ.sm, padding: "2px 0" }}>
          <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 999, flexShrink: 0, background: LVL_C()[lv[k]] || T.line }} /><b style={{ fontWeight: 600 }}>{l}</b>
          <span style={{ color: im[k] ? T.ink900 : T.ink500, overflowWrap: "anywhere" }}>{im[k] || "non renseigné"}{lv[k] ? <span style={{ color: T.ink500 }}> ({lv[k]})</span> : null}</span></div>)}</div>
        {acts && acts.length > 0 && <div>{lab("Actions · " + acts.length)}<ul style={{ margin: 0, paddingLeft: 16, fontSize: FZ.xs, color: T.ink700 }}>{acts.slice(0, 3).map(a => <li key={a.id}>{a.whoName || "?"} · {a.t} · {a.due ? fd(a.due).slice(0, 5) : "sans date"}</li>)}</ul></div>}
      </div>
    </div>
    <div style={{ borderTop: "2px solid " + T.teal600, padding: "8px 16px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <b style={{ fontWeight: 600, color: T.teal600, fontSize: FZ.sm }}>Décision</b>
      {dec.map(([l, k, c]) => { const on = t.status === k; return <span key={k} style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 6, border: "2px solid " + c, background: on ? c : "transparent", color: on ? inkOn(c) : T.ink700 }}>{l}</span>; })}
      {!decided && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>à prendre en séance</span>}</div>
  </div>;
}

// ── Proposer ou modifier un sujet : les champs de la slide, aperçu en direct à droite
const BLANK = { t: "", type: TOPIC_TYPES[0], gamme: "", question: "", desc: "", enjeux: "", proposition: "", impacts: { cout: "", stock: "", technique: "", planning: "" }, impactLvl: { cout: "", stock: "", technique: "", planning: "" }, timing: "", docs: "", prep: "" };
function TopicForm({ topic, me, myName, pole, onSave, onClose, doc0 }) {
  const init = topic ? { ...BLANK, ...Object.fromEntries(Object.keys(BLANK).map(k => [k, topic[k] != null ? topic[k] : BLANK[k]])), impacts: { ...BLANK.impacts, ...(topic.impacts || {}) }, impactLvl: { ...BLANK.impactLvl, ...(topic.impactLvl || {}) } } : BLANK;
  const [f, setF] = useState(init), set = k => e => setF({ ...f, [k]: e.target.value }), setI = k => e => setF({ ...f, impacts: { ...f.impacts, [k]: e.target.value } }), setLv = k => e => setF({ ...f, impactLvl: { ...f.impactLvl, [k]: e.target.value } });
  const dirty = JSON.stringify(f) !== JSON.stringify(init); useUnsavedGuard(dirty);
  const ok = f.t.trim() && f.desc.trim();
  const send = async () => { if (!ok) { notify("Écrivez au moins le sujet et la situation"); return; }
    const body = { ...f, t: f.t.trim() };
    if (topic) { if (await onSave("topics", withHist({ ...topic, ...body }, { at: nowIso(), by: myName || me, kind: "fiche" }))) { notify("✅ Fiche " + (topic.ref || "du sujet") + " enregistrée"); onClose(); } return; }
    const t = { id: newId("t"), ...body, by: lc(me), byName: myName || me, pole: pole || "", at: nowIso(), status: "avalider", prio: "", session: "", ref: "" };
    if (await onSave("topics", t)) { notify("✅ Sujet envoyé aux valideurs de la CoTech"); onClose(); } };
  const ta = (k, rows = 2, ph) => <textarea value={f[k]} onChange={set(k)} rows={rows} placeholder={ph} style={{ ...inp(), resize: "vertical" }} />;
  const preview = { ...(topic || {}), ...f, byName: topic ? topic.byName : myName || me };
  return <Dialog title={topic ? "Modifier la fiche · " + (topic.ref || topic.t) : "Proposer un sujet"} onClose={onClose} dirty={dirty} width={1180} foot={<>
    <span style={{ flex: 1, fontSize: FZ.xs, color: T.ink500, alignSelf: "center" }}>{topic ? "La modification est gardée dans l'historique du sujet" : "Porteur : " + (myName || me) + (pole ? " · " + poleName(pole) : "") + " · statut « À valider » · fiche complète avant le mardi précédant le CoTech"}</span>
    <button type="button" onClick={onClose} style={btn("sec", "sm")}>Annuler</button>
    <button type="button" onClick={send} disabled={!ok} title={ok ? undefined : "Écrivez le sujet et la situation"} style={btn("pri", "sm")}>{topic ? "Enregistrer" : "Envoyer aux valideurs"}</button></>}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 18, alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
        <label style={lab()}>Sujet<input autoFocus={AF} value={f.t} onChange={set("t")} maxLength={90} style={inp()} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={lab()}>Type<select value={f.type} onChange={set("type")} style={inp()}>{TOPIC_TYPES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label style={lab()}>Gamme<input value={f.gamme} onChange={set("gamme")} placeholder="ALL, 180 LT…" style={inp()} /></label></div>
        <label style={lab()}>La question à trancher{ta("question", 2, "Faut-il… ?")}</label>
        <label style={lab()}>01 Situation{ta("desc", 3, "Ce qu'on constate aujourd'hui")}</label>
        <label style={lab()}>02 Enjeux{ta("enjeux", 2, "Ce qui se passe si on ne fait rien")}</label>
        <label style={lab()}>03 Proposition du porteur{ta("proposition", 2)}</label>
        <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}><legend style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink500, padding: 0, marginBottom: 4 }}>04 Impacts (si connus)</legend>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{IMPACTS.map(([k, l]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 92px", gap: 6, alignItems: "end" }}><label style={lab()}>{l}<input value={f.impacts[k]} onChange={setI(k)} style={inp()} /></label>
            <label style={lab()}>Niveau<select value={f.impactLvl[k] || ""} onChange={setLv(k)} style={inp()}><option value="">—</option><option value="faible">faible</option><option value="moyen">moyen</option><option value="fort">fort</option></select></label></div>)}</div></fieldset>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={lab()}>Application (timing, machine)<input value={f.timing} onChange={set("timing")} placeholder="À partir du PJ 520" style={inp()} /></label>
          <label style={lab()}>Base documentaire<input value={f.docs} onChange={set("docs")} placeholder="Schéma, specs, lien…" style={inp()} /></label></div>
        <label style={lab()}>Actions préparatoires{ta("prep", 2)}</label>
      </div>
      <div style={{ position: "sticky", top: 0, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aperçu de la slide</span><SlideCard t={preview} sessions={sessionsOf(doc0 || {})} /></div>
    </div>
  </Dialog>;
}

// ── Un sujet : sa slide, la décision (valideurs), ses actions et son historique
function TopicDialog({ topic, doc, canVal, canEdit, people, me, myName, onSave, onMove, onEdit, onClose }) {
  const sess = sessionsOf(doc), acts = actionsOf(doc).filter(a => a.topic === topic.id), by = myName || me;
  const [na, setNa] = useState({ t: "", whos: [], due: "" }), [busy, setBusy] = useState(false);
  const put = patch => onSave("topics", { ...(patch.status && patch.status !== topic.status ? withHist(topic, { at: nowIso(), by, kind: "statut", status: patch.status }) : topic), ...patch, ...(patch.status && patch.status !== "avalider" && !topic.ref ? { ref: nextTopicRef(doc) } : {}) });
  const addAct = async () => { const ps = people.filter(x => na.whos.includes(x.email)); if (!na.t.trim() || !ps.length) return;
    const a = withWhos({ id: newId("a"), ref: nextActionRef(doc), topic: topic.id, session: topic.session || "", t: na.t.trim(), due: na.due, due0: na.due, status: "afaire", at: nowIso(), by, hist: [] }, ps);
    if (await onSave("actions", a)) { setNa({ t: "", whos: [], due: "" }); notify("✅ Action " + a.ref + " confiée à " + a.whoName); } };
  const slide = async () => { setBusy(true); try { const n = await (await pptx()).downloadTopic(doc, topic.id); notify("📥 Slide téléchargée : " + n); } catch (e) { notify("PowerPoint impossible : " + e.message); } setBusy(false); };
  const S = id => sess.find(x => x.id === id);
  const events = [{ at: topic.at, t: "Proposé par " + (topic.byName || "?") + (topic.pole ? " (" + poleName(topic.pole) + ")" : "") },
    ...(topic.hist || []).map(h => ({ at: h.at, t: histText(h, sess), by: h.by, renvoi: h.kind === "renvoi" })),
    ...acts.map(a => ({ at: a.at, t: "Action " + a.ref + " confiée à " + (a.whoName || "?"), by: a.by }))].filter(e => e.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const rv = lastRenvoi(topic);
  return <Dialog title={(topic.ref || "Sujet") + " · " + topic.t} onClose={onClose} width={900} foot={<>
    {canEdit && <button type="button" onClick={onEdit} style={btn("sec", "sm")}><NavIcon name="edit" size={14} />Modifier la fiche</button>}
    <button type="button" onClick={slide} disabled={busy} title={busy ? "Préparation du PowerPoint" : undefined} style={btn("pri", "sm")}>{busy ? "Préparation…" : "Télécharger la slide"}</button></>}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><StPill st={topic.status} map={TOPIC_ST} size="md" />
      {topic.prio && <Pill tone={prioTone(topic.prio)}>{topic.prio}</Pill>}{rv && <Pill tone="warn">🔁 renvoyé du {S(rv.from) ? "N°" + S(rv.from).n : "CoTech"}</Pill>}
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{topic.type} · {sessionLabel(S(topic.session))}</span></div>
    {canVal && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, padding: 12, borderRadius: 12, background: T.surface }}>
      <label style={lab()}>Décision<select value={topic.status} onChange={e => { const v = e.target.value, el = e.target; put({ status: v }); if (v === "go" && topic.status !== "go") { burstAt(el); stampOn(el.closest("[role=dialog]") || el, "GO"); } }} style={inp()}>{Object.entries(TOPIC_ST).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label style={lab()}>Priorité<select value={topic.prio || ""} onChange={e => put({ prio: e.target.value })} style={inp()}><option value="">à fixer</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select></label>
      <label style={lab()}>Séance<select value={topic.session || ""} onChange={e => onMove(topic, e.target.value)} style={inp()}><option value="">à placer</option>{sess.map(x => <option key={x.id} value={x.id}>{sessionLabel(x)}</option>)}</select></label>
    </div>}
    <SlideCard t={topic} acts={acts} sessions={sess} />
    {(topic.docs || topic.prep) && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, fontSize: FZ.sm }}>
      {topic.docs && <div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>Base documentaire</div><div style={{ whiteSpace: "pre-wrap" }}>{topic.docs}</div></div>}
      {topic.prep && <div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>Actions préparatoires</div><div style={{ whiteSpace: "pre-wrap" }}>{topic.prep}</div></div>}</div>}
    <div><h3 style={{ margin: "4px 0 6px", fontSize: FZ.md, fontWeight: 600 }}>Actions ({acts.length})</h3>
      {acts.length ? acts.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span><span style={{ flex: 1, minWidth: 160 }}>{a.t}</span><span style={{ color: T.ink700 }}>{a.whoName}</span>
        <span style={{ fontSize: FZ.xs, color: isOpenAct(a) && a.due && a.due < today() ? T.red600 : T.ink500, fontWeight: isOpenAct(a) && a.due && a.due < today() ? 600 : 400 }}>{a.due ? fd(a.due) : "sans date"}</span><StPill st={a.status} map={ACT_ST} /></div>)
        : <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink500 }}>📭 Pas encore d'action sur ce sujet</p>}
      {canVal && <form onSubmit={e => { e.preventDefault(); addAct(); }} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 150px auto", gap: 8, marginTop: 10, alignItems: "end" }}>
        <label style={lab()}>Quoi<input value={na.t} onChange={e => setNa({ ...na, t: e.target.value })} style={inp()} /></label>
        <label style={lab()}>Échéance<input type="date" value={na.due} onChange={e => setNa({ ...na, due: e.target.value })} style={inp()} /></label>
        <button type="submit" disabled={!na.t.trim() || !na.whos.length} title={!na.t.trim() || !na.whos.length ? "Écrivez l'action et choisissez au moins une personne" : undefined} style={btn("pri", "sm")}>Confier l'action</button>
        <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 4 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Qui (un ou plusieurs managers)</span><WhoPicker label="Porteurs de la nouvelle action" people={people} value={na.whos} onChange={v => setNa({ ...na, whos: v })} /></div>
      </form>}
    </div>
    <div><h3 style={{ margin: "4px 0 6px", fontSize: FZ.md, fontWeight: 600 }}>Historique</h3>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>{events.map((e, i) => <li key={i} style={{ display: "flex", gap: 10, fontSize: FZ.sm, padding: "4px 0" }}>
        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, marginTop: 6, flexShrink: 0, background: e.renvoi ? T.amber500 : i === 0 ? T.teal500 : T.ink300 }} />
        <span style={{ minWidth: 0 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{fd(e.at)}{e.by ? " · " + e.by : ""}</span><br />{e.t}</span></li>)}</ol></div>
  </Dialog>;
}

// ── Une action : son porteur (ou un valideur) change statut, date et écrit un commentaire ; la première date reste
function ActionDialog({ a, topic, canEdit, canVal, people, me, myName, onSave, onClose }) {
  const [st, setSt] = useState(a.status), [due, setDue] = useState(a.due || ""), [note, setNote] = useState(""), [err, setErr] = useState(""), [whos, setWhos] = useState(whosOf(a));
  const whoChanged = whos.slice().sort().join(",") !== whosOf(a).slice().sort().join(",");
  const dirty = st !== a.status || due !== (a.due || "") || !!note.trim() || whoChanged; useUnsavedGuard(dirty);
  const save = async ev => { const btnEl = ev && ev.currentTarget; const ps = whos.map(e => people.find(x => x.email === e) || { email: e, name: e }), base = whoChanged && ps.length ? withWhos(a, ps) : a;
    const r = editAction(base, { ...(st !== a.status ? { status: st } : {}), ...(due !== (a.due || "") ? { due } : {}), note: note || (whoChanged && ps.length ? "confiée à " + base.whoName + (whosOf(a).length ? "" : " (tableur : " + a.whoName + ")") : "") }, myName || me, nowIso());
    if (r.error) { setErr(r.error); return; } if (await onSave("actions", r.action)) { if (st === "fait" && a.status !== "fait") { checkOn(btnEl); riseAt(btnEl, "+1"); } notify((st === "fait" && a.status !== "fait" ? "✅ " : "") + "Action " + a.ref + " mise à jour"); onClose(); } };
  return <Dialog title={a.ref + " · " + a.t} onClose={onClose} dirty={dirty} width={620} foot={canEdit ? <>
    <button type="button" onClick={onClose} style={btn("sec", "sm")}>Annuler</button>
    <button type="button" onClick={save} disabled={!dirty} title={dirty ? undefined : "Rien n'a changé"} style={btn("pri", "sm")}>Enregistrer</button></> : null}>
    <div style={{ fontSize: FZ.sm, color: T.ink700 }}>{topic ? (topic.ref || "Sujet") + " · " + topic.t : "Sujet retiré"}{(a.topics || []).length > 1 ? " (" + a.topics.join(", ") + ")" : ""} · confiée à <b>{a.whoName}</b>{!whosOf(a).length ? " (personne à choisir)" : ""}</div>
    {canVal && <div style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Confiée à (un ou plusieurs managers){!whosOf(a).length && a.whoName ? " · tableur : " + a.whoName : ""}</span><WhoPicker label="Porteurs de l'action" people={people.concat(whos.filter(e => !people.some(p => p.email === e)).map(e => ({ email: e, name: e })))} value={whos} onChange={setWhos} /></div>}
    {canEdit ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <label style={lab()}>Statut<select value={st} onChange={e => setSt(e.target.value)} style={inp()}>{Object.entries(ACT_ST).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label style={lab()}>Échéance{a.due0 && a.due0 !== due ? <span style={{ fontWeight: 400 }}>date initiale : {fd(a.due0)}</span> : null}<input type="date" value={due} onChange={e => { setDue(e.target.value); setErr(""); }} style={inp()} /></label>
    </div> : <div style={{ fontSize: FZ.sm }}>Statut : {(ACT_ST[a.status] || ACT_ST.afaire)[0]} · échéance {a.due ? fd(a.due) : "non fixée"}{a.due0 && a.due0 !== a.due ? " (initiale " + fd(a.due0) + ")" : ""}</div>}
    {canEdit && <label style={lab()}>Commentaire{due !== (a.due || "") && a.due ? " (obligatoire : la date change)" : ""}<textarea value={note} onChange={e => { setNote(e.target.value); setErr(""); }} rows={2} style={{ ...inp(), resize: "vertical" }} /></label>}
    {err && <div role="alert" style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{err}</div>}
    <div><h3 style={{ margin: "4px 0 6px", fontSize: FZ.md, fontWeight: 600 }}>Historique</h3>
      {(a.hist || []).length ? [...a.hist].reverse().map((h, i) => <div key={i} style={{ fontSize: FZ.sm, padding: "5px 0", borderBottom: "1px solid " + T.line }}>
        <span style={{ color: T.ink500, fontSize: FZ.xs }}>{fd(h.at)} · {h.by}</span><div>{[h.status && "statut : " + (ACT_ST[h.status] || [h.status])[0], h.due && "échéance → " + fd(h.due), h.t].filter(Boolean).join(" · ")}</div></div>)
        : <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink500 }}>Créée le {fd(a.at)} par {a.by}</p>}</div>
  </Dialog>;
}

// Chiffre de l'onglet Actions (libellé gris au-dessus, chiffre, couleur seulement si mauvais)
const Kpi = ({ l, v, bad, onClick, on }) => <button type="button" onClick={onClick} aria-pressed={!!on} className="e-hov" style={{ flex: "1 1 150px", minWidth: 0, textAlign: "left", border: "none", cursor: "pointer", borderRadius: 16, padding: "10px 14px", background: on ? T.teal100 : T.card, boxShadow: on ? "inset 0 0 0 2px " + T.teal500 : T.shadowCard, fontFamily: T.font, position: "relative" }}>
  <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, color: bad && v ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div></button>;

export function CotechPage({ me, myName, myPole, profiles, isOwner, store, readOnly }) {
  const live = useCotech(!store), [doc, save, remove, merge] = store || live; // store = données de la galerie (jamais la vraie base)
  const prof = profileOf(profiles, me || "") || {}, canVal = !!isOwner || (!readOnly && prof.cotech === "v"), canProp = canVal || (!readOnly && prof.cotech === "m"); // v616 : Lecture (Accès par page) = consulter seulement
  const people = useMemo(() => Object.values((profiles && profiles.byEmail) || {}).filter(p => p && p.email && !p.removed).map(p => ({ email: lc(p.email), name: p.name || p.email, pole: p.pole || "", cotech: p.cotech || "" })).sort((a, b) => a.name.localeCompare(b.name, "fr")), [profiles]);
  // v555 : porteurs choisis parmi les managers du CoTech (proposent « m » ou valident « v » dans Personnes et rôles) ; tout le monde si aucun n'est réglé
  const managers = useMemo(() => { const m = people.filter(p => p.cotech === "m" || p.cotech === "v"); return m.length ? m : people; }, [people]);
  const [tab, setTab] = useState("sujets"), [who, setWho] = useState("me"), [dlg, setDlg] = useState(null), [q, setQ] = useState(""), [openT, setOpenT] = useState({}), [exp, setExp] = useState({}), [kf, setKf] = useState(""), [busy, setBusy] = useState(""), [view, setView] = useState("seance");
  const dnd = usePointerDnD();
  const t0 = today(), D = doc || {};
  const topics = topicsOf(D), acts = actionsOf(D), sess = sessionsOf(D), nx = nextSession(D, t0), sessOf = id => sess.find(x => x.id === id);
  const listed = topics.filter(t => t.status !== "avalider" && (!q || (t.t + " " + (t.ref || "") + " " + (t.question || "") + " " + (t.desc || "")).toLowerCase().includes(q.toLowerCase())));
  const fcT = useColFilters(listed, { ref: t => t.ref, type: t => t.type, gamme: t => t.gamme, porteur: t => t.byName, prio: t => t.prio, statut: t => (TOPIC_ST[t.status] || [t.status])[0], seance: t => sessionLabel(sessOf(t.session)) },
    { sortBy: { sujet: t => t.t, prio: t => (t.prio ? Number(String(t.prio).slice(1)) : null), statut: t => ST_SORT.indexOf(t.status), seance: t => (sessOf(t.session) || {}).date || null, ordre: t => (t.order == null ? null : t.order), actions: t => topicActs(doc || {}, t.id, t0).open.length } }); // v595 : tri au clic (statut : renvoyés en tête)
  const mine = acts.filter(a => isOpenAct(a) && isMine(a, me)), noWho = acts.filter(a => !whosOf(a).length && isOpenAct(a));
  const baseA = (who === "me" ? mine : who === "none" ? noWho : acts).filter(a => !kf || (kf === "open" ? isOpenAct(a) : kf === "late" ? isOpenAct(a) && a.due && a.due < t0 : kf === "stale" ? actionFlags(a, t0).includes("pas à jour") : a.status === "fait"));
  const fcA = useColFilters(baseA, { qui: a => (a.whoName ? a.whoName.split(/,\s*/) : []), statut: a => (ACT_ST[a.status] || [a.status])[0], flag: a => actionFlags(a, t0), sujet: a => { const t = topics.find(x => x.id === a.topic); return t ? t.ref || t.t : ""; }, seance: a => sessionLabel(sessOf(a.session)) }, { sortBy: { id: a => a.ref, quoi: a => a.t, due: a => a.due || null, last: a => { const h = (a.hist || [])[(a.hist || []).length - 1]; return h && h.t ? h.t : null; }, statut: a => ["bloque", "afaire", "encours", "fait"].indexOf(a.status), seance: a => (sessOf(a.session) || {}).date || null } });
  if (doc === undefined) return <div style={{ padding: 24, color: T.ink500 }}>Chargement de la CoTech…</div>;
  const toVal = topics.filter(t => t.status === "avalider"), mineBad = mine.filter(a => actionFlags(a, t0).length);
  const tabs = [{ id: "sujets", label: "Sujets", badge: topics.filter(t => t.status !== "avalider").length || null }, ...(canVal ? [{ id: "valider", label: "À valider", badge: toVal.length || null, warn: toVal.length > 0 }] : []),
    { id: "seances", label: "Séances" }, { id: "actions", label: "Actions", badge: mineBad.length || null, warn: mineBad.length > 0 }];
  const by = myName || me;

  const importFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    let j = null; try { j = /\.xlsx$/i.test(f.name) ? await (await import("../cotechSheet")).readCotechXlsx(f) : JSON.parse(await f.text()); } catch (x) { notify("Fichier illisible : " + x.message); return; } // v550 : Excel (.xlsx) ou JSON
    const r = importPatch(doc, j); if (r.error) { notify(r.error); return; }
    const tot = r.n.sessions + r.n.topics + r.n.actions + r.n.fixed; if (!tot) { notify("Rien à importer : tout est déjà dans la CoTech"); return; }
    if (!(await askConfirm({ title: "Importer le tableur CoTech ?", message: r.n.topics + " sujets, " + r.n.actions + " actions et " + r.n.sessions + " séances seront ajoutés" + (r.n.fixed ? " ; " + r.n.fixed + " élément" + (r.n.fixed > 1 ? "s" : "") + " déjà importé" + (r.n.fixed > 1 ? "s" : "") + " repren" + (r.n.fixed > 1 ? "nent" : "d") + " le texte, le porteur ou le type du fichier" : "") + ". La personne choisie, le statut et l'historique des actions ne changent pas.", confirmLabel: "Importer" }))) return;
    if (!merge) { notify("Import indisponible ici"); return; }
    if (await merge(r.patch)) notify("Import fait : " + r.n.topics + " sujets, " + r.n.actions + " actions" + (r.n.fixed ? ", " + r.n.fixed + " corrigés" : "") + ". Choisissez maintenant la personne de chaque action"); };
  const addSession = async () => { const p = proposeSession(doc, t0); await save("sessions", { id: newId("s"), ...p }); notify("✅ Séance N°" + p.n + " ajoutée le " + fd(p.date)); };
  const delSession = async x => { if (topics.some(t => t.session === x.id)) { notify("Retirez d'abord les sujets placés sur cette séance"); return; }
    if (await remove("sessions", x.id)) notify("Séance N°" + x.n + " retirée", "info", { label: "Annuler", onClick: () => save("sessions", x) }); };
  const decide = async (t, status) => { const ok = await save("topics", { ...withHist(t, { at: nowIso(), by, kind: "statut", status }), status, ...(status !== "avalider" && !t.ref ? { ref: nextTopicRef(doc) } : {}) });
    if (ok) notify(TOPIC_EMO[status] + " " + t.t + " : " + TOPIC_ST[status][0].toLowerCase(), "info", { label: "Annuler", onClick: () => save("topics", t) }); };
  // déplacer un sujet (glisser, flèches du clavier, choix de la séance) : l'ancien état de chaque sujet touché revient avec « Annuler »
  const move = async (t, sid, idx) => { const out = moveTopic(doc, t, sid, idx, by, nowIso()), prev = out.map(x => ({ ...((doc.topics || {})[x.id] || x), order: ((doc.topics || {})[x.id] || {}).order == null ? null : doc.topics[x.id].order }));
    for (const x of out) await save("topics", x);
    const from = t.session || "", to = sid || "";
    notify(from === to ? "Ordre de passage changé" : to && from ? "🔁 " + (t.ref || t.t) + " renvoyé au CoTech " + sessionLabel(sessOf(to)) : to ? (t.ref || t.t) + " placé sur le CoTech " + sessionLabel(sessOf(to)) : (t.ref || t.t) + " retiré de la séance", "info",
      { label: "Annuler", onClick: async () => { for (const x of prev) await save("topics", x); } }); };
  const slideOf = async t => { try { const n = await (await pptx()).downloadTopic(doc, t.id); notify("📥 Slide téléchargée : " + n); } catch (e) { notify("PowerPoint impossible : " + e.message); } };
  const exportSession = async x => { setBusy(x.id); try { const n = await (await pptx()).downloadSession(doc, x.id); notify("📥 PowerPoint téléchargé : " + n); } catch (e) { notify("PowerPoint impossible : " + e.message); } setBusy(""); };
  const th = tableTh(), td = tableTd();

  // ── Sujets rangés par séance : à venir (la prochaine d'abord), à placer, puis passées (repliées)
  const flat = view === "liste" || fcT.sorted, canDrag = canVal && !flat && !fcT.sorted; // v595 : vue liste (toutes séances) ; glisser seulement par séance, sans tri
  const rows = fcT.rows, groups = flat ? [{ id: "*", s: null, up: true, flat: true, list: rows }] : [...sess.filter(x => x.date >= t0).map(x => ({ id: x.id, s: x, up: true })), { id: "", s: null, up: true }, ...sess.filter(x => x.date < t0).reverse().map(x => ({ id: x.id, s: x, up: false }))]
    .map(g => ({ ...g, list: rows.filter(t => (t.session || "") === g.id).sort((a, b) => (fcT.sorted ? 0 : (a.order == null ? 1e9 : a.order) - (b.order == null ? 1e9 : b.order) || String(a.prio || "P9").localeCompare(String(b.prio || "P9")))) }))
    .filter(g => g.list.length || (g.up && canVal && !fcT.active && !q));
  if (flat && !rows.length) groups.length = 0;
  const isOpenG = g => (exp[g.id || "_"] != null ? exp[g.id || "_"] : g.up);
  const cols = 10, payloadOf = t => ({ kind: "topic", id: t.id });
  const dropRow = (t, gid, i) => dnd.dropProps("r:" + t.id, p => p && p.kind === "topic" && p.id !== t.id, p => { const x = topics.find(z => z.id === p.id); if (x) move(x, gid, i); });
  const dropGroup = g => dnd.dropProps("g:" + (g.id || "_"), p => p && p.kind === "topic", p => { const x = topics.find(z => z.id === p.id); if (x) move(x, g.id, sessionTopics(doc, g.id).filter(z => z.id !== x.id).length); });
  const keyMove = (e, t, g, i) => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault(); const L = sessionTopics(doc, g.id), k = L.findIndex(z => z.id === t.id);
    const j = e.key === "ArrowUp" ? k - 1 : k + 1; if (k < 0 || j < 0 || j >= L.length) return; move(t, g.id, j); };
  const actSummary = t => { const r = topicActs(doc, t.id, t0); if (!r.all.length) return <span style={{ color: T.ink500 }}>—</span>;
    const on = !!openT[t.id];
    return <button type="button" onClick={e => { e.stopPropagation(); setOpenT({ ...openT, [t.id]: !on }); }} aria-expanded={on} aria-label={"Actions de " + t.t} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.xs, display: "inline-flex", gap: 6, alignItems: "center", position: "relative" }}>
      {r.open.length ? <span>{r.open.length} ouverte{r.open.length > 1 ? "s" : ""}</span> : <span>✅ {r.all.length} faite{r.all.length > 1 ? "s" : ""}</span>}
      {r.late.length > 0 && <Pill tone="bad">🚨 {r.late.length} en retard</Pill>}<span aria-hidden="true" style={{ color: T.ink500 }}>{on ? "▴" : "▾"}</span></button>; };
  const groupHead = g => { const x = g.s, on = isOpenG(g), next = x && nx && x.id === nx.id, n = topics.filter(t => t.status !== "avalider" && (t.session || "") === g.id).length;
    const tr = topics.filter(t => (t.session || "") === g.id && ["go", "refuse", "renvoye", "clos"].includes(t.status)).length;
    return <tr {...dropGroup(g)} style={{ background: dnd.over === "g:" + (g.id || "_") ? T.teal100 : "transparent" }}><td colSpan={cols} style={{ padding: "14px 8px 6px", borderBottom: "1px solid " + T.line }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={() => setExp({ ...exp, [g.id || "_"]: !on })} aria-expanded={on} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", font: "inherit", color: T.ink900, display: "inline-flex", alignItems: "center", gap: 8, minHeight: 28 }}>
          <span aria-hidden="true" style={{ color: T.ink500, width: 12 }}>{on ? "▾" : "▸"}</span>
          <b style={{ fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 600 }}>{x ? "🗣️ CoTech N°" + x.n + " · " + fd(x.date).slice(0, 5) : "📥 À placer"}</b></button>
        {next && <Pill tone="accent">prochaine</Pill>}{x && !g.up && <Pill tone="muted">passée</Pill>}
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{n} sujet{n > 1 ? "s" : ""}{x ? " · " + tr + " tranché" + (tr > 1 ? "s" : "") + " · " + (10 + topics.filter(t => t.status !== "avalider" && t.session === g.id).reduce((a, t) => a + (/deep/i.test(t.type || "") ? 10 : 4), 0)) + " min" : ""}</span>
        {x && <button type="button" onClick={() => exportSession(x)} disabled={busy === x.id} title={busy === x.id ? "Préparation du PowerPoint" : "Garde, ordre du jour, actions en cours et une slide par sujet"} style={{ ...linkBtn(), marginLeft: "auto", position: "relative" }}>{busy === x.id ? "Préparation…" : "📥 Exporter la séance (PowerPoint)"}</button>}
      </div></td></tr>; };
  const topicRow = (t, g, i) => { const rv = lastRenvoi(t), ra = openT[t.id] ? topicActs(doc, t.id, t0).all : null, ov = dnd.over === "r:" + t.id;
    return <React.Fragment key={t.id}><tr {...dropRow(t, g.id, i)} className="e-hov" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ cursor: "pointer", boxShadow: ov ? "inset 0 2px 0 " + T.teal500 : "none" }}>
      <td style={{ ...td, width: 30, padding: "0 2px" }}>{canDrag && <button type="button" {...dnd.dragProps(payloadOf(t), { ghost: el => { const r = el.closest("tr"); return (r && r.cells[3]) || r; } })} onClick={e => e.stopPropagation()} onKeyDown={e => keyMove(e, t, g, i)}
        aria-label={"Déplacer " + t.t + " (glisser, ou flèches haut et bas)"} title="Glisser pour changer l'ordre ou la séance" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "grab", minWidth: 24, minHeight: 32, padding: 0, font: "inherit", fontSize: 14, position: "relative" }}>⋮⋮</button>}</td>
      <td style={{ ...td, fontVariantNumeric: "tabular-nums", color: T.ink500, width: 28 }}>{g.flat ? sessionLabel(sessOf(t.session)) : g.id ? (t.order == null ? i + 1 : t.order + 1) : ""}</td>
      <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs }}>{t.ref || "—"}</td>
      <td style={{ ...td, whiteSpace: "normal", minWidth: 260 }}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "topic", id: t.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button>
        {rv && <Pill tone="warn" style={{ marginLeft: 6 }}>🔁 renvoyé du {sessOf(rv.from) ? "N°" + sessOf(rv.from).n : "CoTech"}</Pill>}
        <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: 460, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.question || t.desc}</div></td>
      <td style={td}>{t.type}</td><td style={td}>{t.gamme || "—"}</td><td style={td}>{t.byName}{t.pole ? <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{poleName(t.pole)}</div> : null}</td>
      <td style={td}>{t.prio ? <Pill tone={prioTone(t.prio)}>{t.prio}</Pill> : "—"}</td>
      <td style={td}><StPill st={t.status} map={TOPIC_ST} /></td>
      <td style={td}>{actSummary(t)}</td></tr>
      {ra && <tr><td colSpan={cols} style={{ padding: "0 8px 10px 64px", borderBottom: "1px solid " + T.line, background: T.surface }}>
        {ra.map(a => { const fl = actionFlags(a, t0); return <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "6px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm }}>
          <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span>
          <button type="button" onClick={() => setDlg({ k: "act", id: a.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left", flex: "1 1 220px" }}>{a.t}</button>
          <span style={{ color: T.ink700 }}>{a.whoName || "personne à choisir"}</span><span style={{ fontSize: FZ.xs, color: fl.includes("en retard") ? T.red600 : T.ink500 }}>{a.due ? fd(a.due) : "sans date"}</span>
          <StPill st={a.status} map={ACT_ST} />{fl.map(x => <Pill key={x} tone="bad">{x}</Pill>)}</div>; })}</td></tr>}
    </React.Fragment>; };

  const kp = actionKpis(who === "me" ? acts.filter(a => isMine(a, me)) : who === "none" ? noWho : acts, t0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
    <PageHead title="CoTech" accent={stageSoft().tests.solid} sub={"Sujets techniques, décisions et actions · réunion tous les 15 jours" + (nx ? " · prochaine le " + fd(nx.date) : "")}
      right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{isOwner && <label style={{ ...btn("sec", "sm"), cursor: "pointer", position: "relative" }}>Importer le tableur (Excel)<input type="file" accept=".xlsx,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Fichier Excel du tableur CoTech" onChange={importFile} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>}{canProp && <button type="button" onClick={() => setDlg({ k: "prop" })} style={btn("pri", "sm")}><NavIcon name="edit" size={14} />Proposer un sujet</button>}</div>} />
    {(mineBad.length > 0 || (canVal && toVal.length > 0)) && <div role="status" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "10px 14px", borderRadius: 16, background: T.amber100, color: T.ink900, fontSize: FZ.sm }}>
      <NavIcon name="bell" size={16} />{[mineBad.length && mineBad.length + " de vos actions à mettre à jour", canVal && toVal.length && toVal.length + " sujet" + (toVal.length > 1 ? "s" : "") + " à valider"].filter(Boolean).join(" · ")}
      <button type="button" onClick={() => setTab(mineBad.length ? "actions" : "valider")} style={{ ...linkBtn(), marginLeft: "auto" }}>Voir</button></div>}
    <Tabs tabs={tabs} value={tab} onChange={setTab} label="CoTech" />

    {tab === "sujets" && <>
      <div className="e-tb" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label="Chercher un sujet" placeholder="Chercher un sujet" style={{ ...inp(), width: 240 }} />
        <FilterChips fc={fcT} labels={{ ref: "N°", type: "Type", gamme: "Gamme", porteur: "Porteur", prio: "Priorité", statut: "Statut", seance: "Séance" }} />
        <span style={{ marginLeft: "auto" }} /><Segmented label="Affichage des sujets" value={flat ? "liste" : "seance"} onChange={v => { if (v === "seance") fcT.clearSort(); setView(v); }} options={[["seance", "Par séance"], ["liste", "Liste"]]} /></div>
      <p style={{ margin: 0, fontSize: FZ.xs, color: T.ink500 }}>Un clic sur le nom d'une colonne trie tous les sujets, sans regroupement par séance (Statut : renvoyés en tête).{canVal ? (canDrag ? " ⋮⋮ glisser : ordre de passage, ou vers une autre séance (renvoi gardé dans l'historique)." : " Glisser-déposer : vue par séance, sans tri.") : ""}{fcT.sorted ? <> <button type="button" onClick={() => { fcT.clearSort(); setView("seance"); }} style={{ ...linkBtn(), position: "relative" }}>Revenir à l'ordre de passage</button></> : null}</p>
      {groups.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <th style={th}><span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Déplacer</span></th>{flat ? <FilterTh label="Séance" col="seance" fc={fcT} /> : <FilterTh label="Ordre" col="ordre" fc={fcT} nofilter />}
        <FilterTh label="N°" col="ref" fc={fcT} /><FilterTh label="Sujet" col="sujet" fc={fcT} nofilter /><FilterTh label="Type" col="type" fc={fcT} /><FilterTh label="Gamme" col="gamme" fc={fcT} /><FilterTh label="Porteur" col="porteur" fc={fcT} />
        <FilterTh label="Priorité" col="prio" fc={fcT} /><FilterTh label="Statut" col="statut" fc={fcT} /><FilterTh label="Actions" col="actions" fc={fcT} nofilter /></tr></thead>
        {groups.map(g => <tbody key={g.id || "_"}>{!g.flat && groupHead(g)}{(g.flat || isOpenG(g)) && (g.list.length ? g.list.map((t, i) => topicRow(t, g, i))
          : <tr><td colSpan={cols} style={{ ...td, color: T.ink500 }}>📭 Ordre du jour vide{canVal ? " : glissez un sujet ici" : ""}</td></tr>)}</tbody>)}
      </table></div>
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>📭 Aucun sujet{fcT.active || q ? " avec ces filtres" : " validé pour l'instant"}{canProp && !fcT.active && !q ? " : « Proposer un sujet » en haut à droite" : ""}</p>}</>}

    {tab === "valider" && canVal && (toVal.length ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{toVal.map(t => <div key={t.id} className="enogia-g3" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 110px 170px auto", gap: 10, alignItems: "center", padding: "12px 14px", borderRadius: 16, background: T.card, boxShadow: T.shadowCard }}>
      <div style={{ minWidth: 0 }}><button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{t.type} · {t.gamme || "toutes gammes"} · {t.byName}{t.pole ? " (" + poleName(t.pole) + ")" : ""} · le {fd(t.at)}</div>
        {t.question && <div style={{ fontSize: FZ.xs, color: T.teal600, fontWeight: 600, marginTop: 2 }}>{t.question}</div>}<div style={{ fontSize: FZ.xs, color: T.ink700, marginTop: 2 }}>{t.desc}</div></div>
      <select aria-label={"Priorité de " + t.t} value={t.prio || ""} onChange={e => save("topics", { ...t, prio: e.target.value })} style={inp()}><option value="">priorité</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select>
      <select aria-label={"Séance de " + t.t} value={t.session || ""} onChange={e => move(t, e.target.value, null)} style={inp()}><option value="">séance à placer</option>{sess.filter(x => x.date >= t0).map(x => <option key={x.id} value={x.id}>{sessionLabel(x)}</option>)}</select>
      <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={e => { checkOn(e.currentTarget); decide(t, "apresenter"); }} disabled={!t.prio} title={t.prio ? "Accepté à l'ordre du jour : la décision (GO, NO GO, renvoyé) se prend en séance" : "Fixez d'abord la priorité"} style={btn("pri", "sm")}>Valider</button>
        <button type="button" onClick={() => slideOf(t)} title="La slide du sujet, pour préparer la décision" style={btn("sec", "sm")}>Slide</button>
        <button type="button" onClick={() => decide(t, "renvoye")} style={btn("sec", "sm")}>Renvoyer</button><button type="button" onClick={() => decide(t, "refuse")} style={btn("sec", "sm")}>Refuser</button></div>
    </div>)}</div> : <p style={{ color: T.ink500, fontSize: FZ.sm }}>🎉 Aucun sujet à valider</p>)}

    {tab === "seances" && <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {canVal && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><button type="button" onClick={addSession} style={btn("sec", "sm")}>Ajouter la séance suivante ({fd(proposeSession(doc, t0).date)})</button></div>}
      {[...sess].reverse().map(x => { const ts = sessionTopics(doc, x.id), as = acts.filter(a => a.session === x.id); return <section key={x.id} aria-label={"Séance N°" + x.n} style={{ padding: "12px 16px", borderRadius: 20, background: T.card, boxShadow: T.shadowCard }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.lg }}>🗣️ N°{x.n}</h2>
          {canVal ? <input type="date" aria-label={"Date de la séance N°" + x.n} value={x.date} onChange={e => e.target.value && save("sessions", { ...x, date: e.target.value })} style={{ ...inp(), width: 160 }} /> : <span>{fd(x.date)}</span>}
          {x.date >= t0 ? <Pill tone="accent">à venir</Pill> : <Pill>passée</Pill>}<span style={{ fontSize: FZ.xs, color: T.ink500 }}>{ts.length} sujet{ts.length > 1 ? "s" : ""} · {as.length} action{as.length > 1 ? "s" : ""}</span>
          <button type="button" onClick={() => exportSession(x)} disabled={busy === x.id} title={busy === x.id ? "Préparation du PowerPoint" : undefined} style={{ ...btn("sec", "sm"), marginLeft: "auto" }}>{busy === x.id ? "Préparation…" : "📥 PowerPoint de la séance"}</button>
          {canVal && <button type="button" onClick={() => delSession(x)} style={{ ...linkBtn(), color: T.red600 }}>Retirer</button>}</div>
        {ts.length ? <ol style={{ margin: "8px 0 0", paddingLeft: 20, fontSize: FZ.sm }}>{ts.map(t => <li key={t.id} style={{ padding: "3px 0" }}>
          <button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm }}>{t.ref ? t.ref + " · " : ""}{t.t}</button> <span style={{ color: T.ink500, fontSize: FZ.xs }}>{t.prio || ""} · {TOPIC_EMO[t.status] || ""} {TOPIC_ST[t.status][0]}</span></li>)}</ol>
          : <p style={{ margin: "6px 0 0", fontSize: FZ.sm, color: T.ink500 }}>📭 Ordre du jour vide</p>}</section>; })}
      {!sess.length && <p style={{ color: T.ink500, fontSize: FZ.sm }}>📭 Pas encore de séance</p>}
    </div>}

    {tab === "actions" && <>
      <Segmented label="Quelles actions" value={who} onChange={v => { setWho(v); setKf(""); }} options={[["me", "Mes actions · " + mine.length], ["all", "Toutes · " + acts.length], ...(canVal && noWho.length ? [["none", "Sans personne · " + noWho.length]] : [])]} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Kpi l="Ouvertes" v={kp.open} on={kf === "open"} onClick={() => setKf(kf === "open" ? "" : "open")} />
        <Kpi l="🚨 En retard" v={kp.late} bad on={kf === "late"} onClick={() => setKf(kf === "late" ? "" : "late")} />
        <Kpi l={"Pas à jour depuis 10 j"} v={kp.stale} bad on={kf === "stale"} onClick={() => setKf(kf === "stale" ? "" : "stale")} />
        <Kpi l="✅ Faites ce mois-ci" v={kp.doneMonth} on={kf === "done"} onClick={() => setKf(kf === "done" ? "" : "done")} /></div>
      <p style={{ margin: 0, fontSize: FZ.xs, color: T.ink500 }}>En retard = ouverte et échéance passée ; pas à jour = ouverte, sans commentaire ni changement depuis 10 jours ; faites ce mois-ci = passées à « Fait » ce mois. Un clic sur un chiffre filtre le tableau.</p>
      <FilterChips fc={fcA} labels={{ qui: "Qui", statut: "Statut", flag: "À surveiller", sujet: "Sujet", seance: "Séance" }} />
      {fcA.rows.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <FilterTh label="ID" col="id" fc={fcA} nofilter /><FilterTh label="Quoi" col="quoi" fc={fcA} nofilter /><FilterTh label="Sujet" col="sujet" fc={fcA} /><FilterTh label="Qui" col="qui" fc={fcA} /><FilterTh label="Échéance" col="due" fc={fcA} nofilter />
        <FilterTh label="Statut" col="statut" fc={fcA} /><FilterTh label="À surveiller" col="flag" fc={fcA} /><FilterTh label="Séance" col="seance" fc={fcA} /><FilterTh label="Dernier mot" col="last" fc={fcA} nofilter /></tr></thead>
        <tbody>{fcA.rows.map(a => { const t = topics.find(x => x.id === a.topic), fl = actionFlags(a, t0), last = (a.hist || [])[(a.hist || []).length - 1];
          return <tr key={a.id} className="e-hov" onClick={() => setDlg({ k: "act", id: a.id })} style={{ cursor: "pointer" }}>
            <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs }}>{a.ref}</td>
            <td style={{ ...td, whiteSpace: "normal", minWidth: 220 }}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "act", id: a.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left" }}>{a.t}</button></td>
            <td style={{ ...td, fontSize: FZ.xs }}>{t ? <button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "topic", id: t.id }); }} style={{ ...linkBtn(), color: T.ink700, textAlign: "left" }}>{(t.ref ? t.ref + " · " : "") + (t.t.length > 30 ? t.t.slice(0, 29) + "…" : t.t)}</button> : "—"}</td>
            <td style={td}>{a.whoName || <span style={{ color: T.ink500 }}>à choisir</span>}</td>
            <td style={{ ...td, fontVariantNumeric: "tabular-nums", color: fl.includes("en retard") ? T.red600 : T.ink700, fontWeight: fl.includes("en retard") ? 600 : 400 }}>{a.due ? fd(a.due) : "—"}{a.due0 && a.due0 !== a.due ? <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 400 }}>initiale {fd(a.due0)}</div> : null}</td>
            <td style={td}><StPill st={a.status} map={ACT_ST} /></td>
            <td style={td}>{fl.length ? fl.map(x => <Pill key={x} tone="bad" style={{ marginRight: 4 }}>{x}</Pill>) : "—"}</td>
            <td style={{ ...td, fontSize: FZ.xs }}>{sessionLabel(sessOf(a.session))}</td>
            <td style={{ ...td, fontSize: FZ.xs, color: T.ink700, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{last && last.t ? last.t : "—"}</td></tr>; })}</tbody></table></div>
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>{fcA.active || kf ? "📭 Aucune action avec ces filtres" : who === "me" ? "🎉 Aucune action ouverte à votre nom" : "📭 Aucune action pour l'instant"}</p>}</>}

    {dlg && dlg.k === "prop" && <TopicForm doc0={doc} me={me} myName={myName} pole={myPole || prof.pole} onSave={save} onClose={() => setDlg(null)} />}
    {dlg && dlg.k === "edit" && topics.find(t => t.id === dlg.id) && <TopicForm doc0={doc} topic={topics.find(t => t.id === dlg.id)} me={me} myName={myName} onSave={save} onClose={() => setDlg({ k: "topic", id: dlg.id })} />}
    {dlg && dlg.k === "topic" && topics.find(t => t.id === dlg.id) && (() => { const t = topics.find(x => x.id === dlg.id);
      return <TopicDialog topic={t} doc={doc} canVal={canVal} canEdit={canVal || lc(t.by) === lc(me)} people={managers} me={me} myName={myName} onSave={save} onMove={(x, sid) => move(x, sid, null)} onEdit={() => setDlg({ k: "edit", id: t.id })} onClose={() => setDlg(null)} />; })()}
    {dlg && dlg.k === "act" && acts.find(a => a.id === dlg.id) && (() => { const a = acts.find(x => x.id === dlg.id); return <ActionDialog a={a} topic={topics.find(t => t.id === a.topic)} canVal={canVal} people={managers} canEdit={canVal || isMine(a, me)} me={me} myName={myName} onSave={save} onClose={() => setDlg(null)} />; })()}
  </div>;
}
