// v542 (maquette v540-cotech.html, validée : « Cotech : OK ») : page CoTech — réunion technique tous les 15 jours.
// Sujets proposés par les managers (profil cotech « m » ou « v »), validés et placés sur une séance par les valideurs (« v », propriétaire),
// actions confiées à une personne qui met à jour statut, date (la première reste) et commentaire. Données : src/cotech.js, useCotech.
// v591 (maquette v591-cotech.html, validée : « Go émojis ») : fiche d'un sujet = la slide du CoTech (question, situation, enjeux,
// proposition, impacts, décision et actions) avec aperçu en direct ; sujets rangés par séance dans leur ordre de passage, à glisser
// (même séance = ordre ; autre séance = renvoi gardé dans l'historique ; « À placer » = retiré) ; filtres par colonne ; actions de
// chaque sujet sous sa ligne ; chiffres des actions ; PowerPoint d'une séance ou d'un sujet (modèle « BU_ORC - CoTech n°X »).
import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft } from "../theme";
import { PageHead, Tabs, Pill, Segmented, NavIcon, notify, tableTh, tableTd, linkBtn, HowTo, selInk } from "./SharedUI";
import { MoreMenu } from "./MoreMenu"; // v773
import { useIsPhone } from "../useIsPhone";
import { dateWords } from "../dateWords"; // v773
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
  IMPACTS, TOPIC_EMO, sessionTopics, moveTopic, withHist, lastRenvoi, topicActs, actionKpis, histText } from "../cotech";

const today = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => dateWords(iso && String(iso).slice(0, 10), ""); // v773 : dates en mots
const fdw = iso => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const sLab = x => (x ? "N°" + x.n + " · " + fd(x.date) : "à placer"); // v773 : libellé d'écran d'une séance (sessionLabel reste celui des exports)
const lc = s => String(s || "").trim().toLowerCase();
const nowIso = () => new Date().toISOString();
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 13, padding: "6px 8px", minHeight: 34, width: "100%", boxSizing: "border-box" });
const lab = () => ({ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, fontWeight: 500, color: T.ink500, minWidth: 0 });
const ST_SORT = ["renvoye", "apresenter", "avalider", "go", "refuse", "clos"]; // v595 : tri par statut, sujets renvoyés en tête
const PrioPill = ({ p }) => (p ? <Pill tone={p === "P1" ? "bad" : "info"} ink={p === "P1" ? undefined : p === "P2" ? T.amber500 : T.ink300} emo={false}>{p}</Pill> : <span style={{ color: T.ink500 }}>—</span>); // v773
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
// v773 (audit CoTech, point 2) : un statut = un point de couleur et le mot (V724), sans émoji ni pastille pleine
function StPill({ st, map, size }) {
  const [l, tone] = map[st] || Object.values(map)[0];
  return <span key={st} className="e-st-pop" style={{ display: "inline-flex" }}><Pill size={size} tone={tone === "neutral" ? "info" : tone === "accent" ? "info" : tone} ink={tone === "neutral" ? T.ink300 : tone === "accent" ? T.ink900 : undefined} emo={false}>{l}</Pill></span>;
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
  const dec = [["GO", "go"], ["NO GO", "refuse"], ["Renvoyé", "renvoye"]], decided = dec.some(d => d[1] === t.status); // v773 : la slide montre la décision, elle ne la prend pas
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
      {decided && <StPill st={t.status} map={TOPIC_ST} />}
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
  const [na, setNa] = useState({ t: "", whos: [], due: "" }), [busy, setBusy] = useState(false), [actOpen, setActOpen] = useState(false), box = useRef(null);
  const put = patch => onSave("topics", { ...(patch.status && patch.status !== topic.status ? withHist(topic, { at: nowIso(), by, kind: "statut", status: patch.status }) : topic), ...patch, ...(patch.status && patch.status !== "avalider" && !topic.ref ? { ref: nextTopicRef(doc) } : {}) });
  const addAct = async () => { const ps = people.filter(x => na.whos.includes(x.email)); if (!na.t.trim() || !ps.length) return;
    const a = withWhos({ id: newId("a"), ref: nextActionRef(doc), topic: topic.id, session: topic.session || "", t: na.t.trim(), due: na.due, due0: na.due, status: "afaire", at: nowIso(), by, hist: [] }, ps);
    if (await onSave("actions", a)) { setNa({ t: "", whos: [], due: "" }); setActOpen(false); notify("✅ Action " + a.ref + " confiée à " + a.whoName); } };
  const slide = async () => { setBusy(true); try { const n = await (await pptx()).downloadTopic(doc, topic.id); notify("📥 Slide téléchargée : " + n); } catch (e) { notify("PowerPoint impossible : " + e.message); } setBusy(false); };
  const S = id => sess.find(x => x.id === id);
  const events = [{ at: topic.at, t: "Proposé par " + (topic.byName || "?") + (topic.pole ? " (" + poleName(topic.pole) + ")" : "") },
    ...(topic.hist || []).map(h => ({ at: h.at, t: histText(h, sess), by: h.by, renvoi: h.kind === "renvoi" })),
    ...acts.map(a => ({ at: a.at, t: "Action " + a.ref + " confiée à " + (a.whoName || "?"), by: a.by }))].filter(e => e.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const rv = lastRenvoi(topic);
  return <Dialog title={(topic.ref || "Sujet") + " · " + topic.t} onClose={onClose} width={900} foot={<>
    {canEdit && <button type="button" onClick={onEdit} style={btn("sec", "sm")}><NavIcon name="edit" size={14} />Modifier la fiche</button>}
    <button type="button" onClick={slide} disabled={busy} title={busy ? "Préparation du PowerPoint" : undefined} style={btn("pri", "sm")}>{busy ? "Préparation…" : "Télécharger la slide"}</button></>}>
    {/* v773 (audit CoTech, choix B) : la décision se prend en un seul endroit ; la slide la montre en lecture */}
    {!canVal && <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}><StPill st={topic.status} map={TOPIC_ST} size="md" /><PrioPill p={topic.prio} />
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{topic.type} · {sLab(S(topic.session))}{rv ? " · renvoyé du " + (S(rv.from) ? "N°" + S(rv.from).n : "CoTech") : ""}</span></div>}
    {canVal && <div ref={box} style={{ display: "flex", gap: "8px 16px", flexWrap: "wrap", alignItems: "center" }}>
      <Segmented label="Décision" value={topic.status} onChange={v => { if (v === topic.status) return; put({ status: v }); if (v === "go" && box.current) { burstAt(box.current); stampOn(box.current.closest("[role=dialog]") || box.current, "GO"); } }} options={[["apresenter", "À présenter"], ["go", "GO"], ["refuse", "NO GO"], ["renvoye", "Renvoyé"]]} />
      {topic.status === "clos" || topic.status === "avalider" ? <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{TOPIC_ST[topic.status][0]}</span> : null}
      <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Priorité<select className="e-sel" value={topic.prio || ""} onChange={e => put({ prio: e.target.value })} style={selInk()}><option value="">à fixer</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select></label>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Séance<select className="e-sel" value={topic.session || ""} onChange={e => onMove(topic, e.target.value)} style={selInk()}><option value="">à placer</option>{sess.map(x => <option key={x.id} value={x.id}>{sLab(x)}</option>)}</select></label>
      <MoreMenu items={[{ label: "Clore le sujet", hint: "Plus rien à décider ni à suivre", onClick: () => put({ status: "clos" }) }, { label: "Remettre « À valider »", onClick: () => put({ status: "avalider" }) }]} />
    </div>}
    <SlideCard t={topic} acts={acts} sessions={sess} />
    {(topic.docs || topic.prep) && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, fontSize: FZ.sm }}>
      {topic.docs && <div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>Base documentaire</div><div style={{ whiteSpace: "pre-wrap" }}>{topic.docs}</div></div>}
      {topic.prep && <div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>Actions préparatoires</div><div style={{ whiteSpace: "pre-wrap" }}>{topic.prep}</div></div>}</div>}
    <div><div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "4px 0 6px" }}><h3 style={{ margin: 0, fontSize: FZ.md, fontWeight: 600 }}>Actions</h3><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{acts.length || "aucune"}</span><span style={{ flex: 1 }} />
        {canVal && <button type="button" onClick={() => setActOpen(v => !v)} aria-expanded={actOpen} style={linkBtn()}>{actOpen ? "Fermer" : "＋ Confier une action"}</button>}</div>
      {acts.length ? acts.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span><span style={{ flex: 1, minWidth: 160 }}>{a.t}</span><span style={{ color: T.ink700 }}>{a.whoName}</span>
        <span style={{ fontSize: FZ.xs, color: isOpenAct(a) && a.due && a.due < today() ? T.red600 : T.ink500, fontWeight: isOpenAct(a) && a.due && a.due < today() ? 600 : 400 }}>{a.due ? fd(a.due) : "sans date"}</span><StPill st={a.status} map={ACT_ST} /></div>)
        : null}
      {canVal && actOpen && <form onSubmit={e => { e.preventDefault(); addAct(); }} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 150px auto", gap: 8, marginTop: 10, alignItems: "end" }}>
        <label style={lab()}>Quoi<input value={na.t} onChange={e => setNa({ ...na, t: e.target.value })} style={inp()} /></label>
        <label style={lab()}>Échéance<input type="date" value={na.due} onChange={e => setNa({ ...na, due: e.target.value })} style={inp()} /></label>
        <button type="submit" disabled={!na.t.trim() || !na.whos.length} title={!na.t.trim() || !na.whos.length ? "Écrivez l'action et choisissez au moins une personne" : undefined} style={btn("sec", "sm")}>Confier l'action</button>
        <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 4 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Qui (un ou plusieurs managers)</span><WhoPicker label="Porteurs de la nouvelle action" people={people} value={na.whos} onChange={v => setNa({ ...na, whos: v })} /></div>
      </form>}
    </div>
    <div><h3 style={{ margin: "4px 0 6px", fontSize: FZ.md, fontWeight: 600 }}>Historique</h3>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>{events.map((e, i) => <li key={i} style={{ display: "flex", gap: 10, fontSize: FZ.sm, padding: "4px 0" }}>
        <span style={{ width: 70, flexShrink: 0, fontSize: FZ.xs, color: T.ink500, paddingTop: 1 }}>{fd(e.at)}</span>
        <span style={{ minWidth: 0 }}>{e.t}{e.by ? <span style={{ color: T.ink500 }}> · {e.by}</span> : null}</span></li>)}</ol></div>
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

// v773 (audit CoTech, point 12) : « À surveiller » = un seul repère de couleur (le plus grave), le reste en gris
const Flags = ({ fl }) => { const k = fl.includes("en retard") ? "en retard" : fl[0], rest = fl.filter(x => x !== k);
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><Pill tone={k === "en retard" ? "bad" : "info"} ink={k === "en retard" ? undefined : T.amber500} emo={false}>{k}</Pill>{rest.length ? <span style={{ fontSize: FZ.xs, color: T.ink500 }}>· {rest.join(" · ")}</span> : null}</span>; };
// Chiffre de l'onglet Actions (libellé gris au-dessus, chiffre, couleur seulement si mauvais)
const Kpi = ({ l, v, bad, onClick, on }) => <button type="button" onClick={onClick} aria-pressed={!!on} className="e-hov" style={{ minWidth: 0, textAlign: "left", border: "none", cursor: "pointer", borderRadius: 0, padding: "10px 14px", background: on ? T.surface : T.card, boxShadow: on ? "inset 0 -2px 0 " + T.ink900 : "none", "--e-hov-bg": T.surface, font: "inherit", color: "inherit" }}>
  <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, color: bad && v ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div></button>;

export function CotechPage({ me, myName, myPole, profiles, isOwner, store, readOnly }) {
  const live = useCotech(!store), [doc, save, remove, merge] = store || live; // store = données de la galerie (jamais la vraie base)
  const prof = profileOf(profiles, me || "") || {}, canVal = !!isOwner || (!readOnly && prof.cotech === "v"), canProp = canVal || (!readOnly && prof.cotech === "m"); // v616 : Lecture (Accès par page) = consulter seulement
  const people = useMemo(() => Object.values((profiles && profiles.byEmail) || {}).filter(p => p && p.email && !p.removed).map(p => ({ email: lc(p.email), name: p.name || p.email, pole: p.pole || "", cotech: p.cotech || "" })).sort((a, b) => a.name.localeCompare(b.name, "fr")), [profiles]);
  // v555 : porteurs choisis parmi les managers du CoTech (proposent « m » ou valident « v » dans Personnes et rôles) ; tout le monde si aucun n'est réglé
  const managers = useMemo(() => { const m = people.filter(p => p.cotech === "m" || p.cotech === "v"); return m.length ? m : people; }, [people]);
  const [tab, setTab] = useState("sujets"), [who, setWho] = useState("me"), [dlg, setDlg] = useState(null), [q, setQ] = useState(""), [openT, setOpenT] = useState({}), [exp, setExp] = useState({}), [kf, setKf] = useState(""), [busy, setBusy] = useState(""), [view, setView] = useState("seance");
  const dnd = usePointerDnD(), fileRef = useRef(null), [dateEd, setDateEd] = useState(""), phone = useIsPhone(); // v773 : import par ⋯ ; date de séance ouverte au toucher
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
  const tabs = [{ id: "sujets", label: "Sujets", badge: topics.filter(t => t.status !== "avalider").length || null }, ...(canVal ? [{ id: "valider", label: "À valider", badge: toVal.length || null }] : []),
    { id: "seances", label: "Séances" }, { id: "actions", label: "Actions", badge: mineBad.length || null, warn: mineBad.some(a => actionFlags(a, t0).includes("en retard")) }]; // v773 : nombre en gris, rouge seulement pour un retard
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
      {r.open.length ? <span>{r.open.length} ouverte{r.open.length > 1 ? "s" : ""}</span> : <span>{r.all.length} faite{r.all.length > 1 ? "s" : ""}</span>}
      {r.late.length > 0 && <Pill tone="bad" emo={false}>{r.late.length} en retard</Pill>}<span aria-hidden="true" style={{ color: T.ink500 }}>{on ? "▴" : "▾"}</span></button>; };
  const groupHead = g => { const x = g.s, on = isOpenG(g), next = x && nx && x.id === nx.id, n = topics.filter(t => t.status !== "avalider" && (t.session || "") === g.id).length;
    const tr = topics.filter(t => (t.session || "") === g.id && ["go", "refuse", "renvoye", "clos"].includes(t.status)).length;
    return <tr {...dropGroup(g)} className="e-act-scope" style={{ background: dnd.over === "g:" + (g.id || "_") ? T.teal100 : "transparent" }}><td colSpan={cols} style={{ padding: "14px 8px 6px", borderBottom: "1px solid " + T.line }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={() => setExp({ ...exp, [g.id || "_"]: !on })} aria-expanded={on} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", font: "inherit", color: T.ink900, display: "inline-flex", alignItems: "center", gap: 8, minHeight: 28 }}>
          <span aria-hidden="true" style={{ color: T.ink500, width: 12 }}>{on ? "▾" : "▸"}</span>
          <b style={{ fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 600 }}>{x ? "CoTech N°" + x.n + " · " + fdw(x.date) : "À placer"}</b></button>
        {x && <Pill tone="info" ink={next ? T.ink900 : T.ink300} emo={false}>{next ? "prochaine" : g.up ? "à venir" : "passée"}</Pill>}
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{n} sujet{n > 1 ? "s" : ""}{x ? " · " + tr + " tranché" + (tr > 1 ? "s" : "") + " · " + (10 + topics.filter(t => t.status !== "avalider" && t.session === g.id).reduce((a, t) => a + (/deep/i.test(t.type || "") ? 10 : 4), 0)) + " min" : ""}</span>
        {x && <button type="button" onClick={() => exportSession(x)} disabled={busy === x.id} title={busy === x.id ? "Préparation du PowerPoint" : "Garde, ordre du jour, actions en cours et une slide par sujet"} className={busy === x.id ? undefined : "e-act"} style={{ ...linkBtn(), marginLeft: "auto", position: "relative" }}>{busy === x.id ? "Préparation…" : "PowerPoint de la séance"}</button>}
      </div></td></tr>; };
  const topicRow = (t, g, i) => { const rv = lastRenvoi(t), ra = openT[t.id] ? topicActs(doc, t.id, t0).all : null, ov = dnd.over === "r:" + t.id;
    return <React.Fragment key={t.id}><tr {...dropRow(t, g.id, i)} className="e-hov" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ cursor: "pointer", boxShadow: ov ? "inset 0 2px 0 " + T.teal500 : "none" }}>
      <td style={{ ...td, width: 30, padding: "0 2px" }}>{canDrag && <button type="button" {...dnd.dragProps(payloadOf(t), { ghost: el => { const r = el.closest("tr"); return (r && r.cells[3]) || r; } })} onClick={e => e.stopPropagation()} onKeyDown={e => keyMove(e, t, g, i)}
        aria-label={"Déplacer " + t.t + " (glisser, ou flèches haut et bas)"} title="Glisser pour changer l'ordre ou la séance" style={{ border: "none", background: "transparent", color: T.ink500, cursor: "grab", minWidth: 24, minHeight: 32, padding: 0, font: "inherit", fontSize: 14, position: "relative" }}>⋮⋮</button>}</td>
      <td style={{ ...td, fontVariantNumeric: "tabular-nums", color: T.ink500, width: 28 }}>{g.flat ? sLab(sessOf(t.session)) : g.id ? (t.order == null ? i + 1 : t.order + 1) : ""}</td>
      <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs }}>{t.ref || "—"}</td>
      <td style={{ ...td, whiteSpace: "normal", minWidth: 260 }}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "topic", id: t.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button>
        {rv && <span style={{ marginLeft: 6, fontSize: FZ.xs, color: T.ink500 }}>· renvoyé du {sessOf(rv.from) ? "N°" + sessOf(rv.from).n : "CoTech"}</span>}
        <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: 460, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.question || t.desc}</div></td>
      <td style={td}>{t.type}</td><td style={td}>{t.gamme || "—"}</td><td style={td}>{t.byName}{t.pole ? <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{poleName(t.pole)}</div> : null}</td>
      <td style={td}><PrioPill p={t.prio} /></td>
      <td style={td}><StPill st={t.status} map={TOPIC_ST} /></td>
      <td style={td}>{actSummary(t)}</td></tr>
      {ra && <tr><td colSpan={cols} style={{ padding: "0 8px 10px 64px", borderBottom: "1px solid " + T.line, background: T.surface }}>
        {ra.map(a => { const fl = actionFlags(a, t0); return <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "6px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm }}>
          <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span>
          <button type="button" onClick={() => setDlg({ k: "act", id: a.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left", flex: "1 1 220px" }}>{a.t}</button>
          <span style={{ color: T.ink700 }}>{a.whoName || "personne à choisir"}</span><span style={{ fontSize: FZ.xs, color: fl.includes("en retard") ? T.red600 : T.ink500 }}>{a.due ? fd(a.due) : "sans date"}</span>
          <StPill st={a.status} map={ACT_ST} />{fl.length ? <Flags fl={fl} /> : null}</div>; })}</td></tr>}
    </React.Fragment>; };

  const kp = actionKpis(who === "me" ? acts.filter(a => isMine(a, me)) : who === "none" ? noWho : acts, t0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
    <PageHead title="CoTech" accent={stageSoft().tests.solid} sub={"Sujets techniques, décisions et actions · réunion tous les 15 jours" + (nx ? " · prochaine le " + fd(nx.date) : "")}
      right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>{canProp && <button type="button" onClick={() => setDlg({ k: "prop" })} style={btn("pri", "sm")}><NavIcon name="edit" size={14} />Proposer un sujet</button>}
        {isOwner && <><input ref={fileRef} type="file" tabIndex={-1} accept=".xlsx,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Fichier Excel du tableur CoTech" onChange={importFile} style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />
          <MoreMenu items={[{ label: "Importer le tableur (Excel)", hint: "Sujets, actions et séances d'un fichier .xlsx", onClick: () => fileRef.current && fileRef.current.click() }]} /></>}</div>} />
    {(mineBad.length > 0 || (canVal && toVal.length > 0)) && <div role="status" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "8px 12px", borderRadius: 8, background: T.card, boxShadow: "inset 3px 0 0 " + T.amber500, color: T.ink900, fontSize: FZ.sm }}>{[mineBad.length && mineBad.length + " de vos actions à mettre à jour", canVal && toVal.length && toVal.length + " sujet" + (toVal.length > 1 ? "s" : "") + " à valider"].filter(Boolean).join(" · ")}
      <button type="button" onClick={() => setTab(mineBad.length ? "actions" : "valider")} style={{ ...linkBtn(), marginLeft: "auto" }}>Voir</button></div>}
    <Tabs tabs={tabs} value={tab} onChange={setTab} label="CoTech" />

    {tab === "sujets" && <>
      <div className="e-tb" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label="Chercher un sujet" placeholder="Chercher un sujet" style={{ ...inp(), width: 240 }} />
        <FilterChips fc={fcT} labels={{ ref: "N°", type: "Type", gamme: "Gamme", porteur: "Porteur", prio: "Priorité", statut: "Statut", seance: "Séance" }} />
        <span style={{ marginLeft: "auto" }} />{fcT.sorted ? <button type="button" onClick={() => { fcT.clearSort(); setView("seance"); }} style={{ ...linkBtn(), position: "relative" }}>Revenir à l'ordre de passage</button> : null}<Segmented label="Affichage des sujets" value={flat ? "liste" : "seance"} onChange={v => { if (v === "seance") fcT.clearSort(); setView(v); }} options={[["seance", "Par séance"], ["liste", "Liste"]]} />
        <HowTo>Un clic sur le nom d'une colonne trie tous les sujets, sans regroupement par séance (Statut : renvoyés en tête).{canVal ? (canDrag ? " ⋮⋮ glisser : ordre de passage, ou vers une autre séance (le renvoi est gardé dans l'historique)." : " Glisser-déposer : vue par séance, sans tri.") : ""}</HowTo></div>
      {groups.length ? <div className="ct-table" style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <th style={th}><span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Déplacer</span></th>{flat ? <FilterTh label="Séance" col="seance" fc={fcT} /> : <FilterTh label="Ordre" col="ordre" fc={fcT} nofilter />}
        <FilterTh label="N°" col="ref" fc={fcT} /><FilterTh label="Sujet" col="sujet" fc={fcT} nofilter /><FilterTh label="Type" col="type" fc={fcT} /><FilterTh label="Gamme" col="gamme" fc={fcT} /><FilterTh label="Porteur" col="porteur" fc={fcT} />
        <FilterTh label="Priorité" col="prio" fc={fcT} /><FilterTh label="Statut" col="statut" fc={fcT} /><FilterTh label="Actions" col="actions" fc={fcT} nofilter /></tr></thead>
        {groups.map(g => <tbody key={g.id || "_"}>{!g.flat && groupHead(g)}{(g.flat || isOpenG(g)) && (g.list.length ? g.list.map((t, i) => topicRow(t, g, i))
          : <tr><td colSpan={cols} style={{ ...td, color: T.ink500 }}>Ordre du jour vide{canVal ? " : glissez un sujet ici" : ""}</td></tr>)}</tbody>)}
      </table></div> : null}
      {/* v773 (audit CoTech, choix A) : au téléphone, une carte par sujet, groupées par séance (le tableau ne tient pas) */}
      {groups.length > 0 && <div className="ct-cards" style={{ display: "none", flexDirection: "column", gap: 8 }}>{groups.map(g => <React.Fragment key={g.id || "_"}>
        {!g.flat && <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", padding: "8px 2px 2px" }}><b style={{ fontWeight: 600, fontSize: FZ.sm }}>{g.s ? "CoTech N°" + g.s.n + " · " + fd(g.s.date) : "À placer"}</b>
          <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{g.s ? (nx && g.s.id === nx.id ? "prochaine" : g.up ? "à venir" : "passée") + " · " : ""}{g.list.length ? g.list.length + " sujet" + (g.list.length > 1 ? "s" : "") : "aucun sujet"}</span></div>}
        {(g.flat || isOpenG(g)) && g.list.map(t => { const r = topicActs(doc, t.id, t0);
          return <button key={t.id} type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4, padding: "10px 12px", borderRadius: 12, background: T.card, boxShadow: "inset 0 0 0 1px " + T.line, fontSize: FZ.sm }}>
            <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}><span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{t.ref || "—"}</span><b style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{t.t}</b></span>
            {(t.question || t.desc) && <span style={{ fontSize: FZ.xs, color: T.ink500, overflowWrap: "anywhere" }}>{t.question || t.desc}</span>}
            <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500 }}><PrioPill p={t.prio} /><StPill st={t.status} map={TOPIC_ST} /><span>{t.byName}</span>{t.gamme ? <span>{t.gamme}</span> : null}
              {r.open.length ? <span>{r.open.length} action{r.open.length > 1 ? "s" : ""} ouverte{r.open.length > 1 ? "s" : ""}</span> : null}{r.late.length ? <span style={{ color: T.red600, fontWeight: 600 }}>{r.late.length} en retard</span> : null}</span></button>; })}
      </React.Fragment>)}</div>}
      {groups.length ? null
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>📭 Aucun sujet{fcT.active || q ? " avec ces filtres" : " validé pour l'instant"}{canProp && !fcT.active && !q ? " : « Proposer un sujet » en haut à droite" : ""}</p>}</>}

    {tab === "valider" && canVal && (toVal.length ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{toVal.map(t => <div key={t.id} style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", alignItems: "center", padding: "12px 14px", borderRadius: 12, background: T.card, boxShadow: "inset 3px 0 0 " + T.amber500 + ", inset 0 0 0 1px " + T.line }}>
      <div style={{ minWidth: 0, flex: "1 1 320px" }}><button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{t.type} · {t.gamme || "toutes gammes"} · {t.byName}{t.pole ? " (" + poleName(t.pole) + ")" : ""} · proposé le {fd(t.at)}</div>
        {t.question && <div style={{ fontSize: FZ.xs, color: T.teal600, fontWeight: 600, marginTop: 2 }}>{t.question}</div>}<div style={{ fontSize: FZ.xs, color: T.ink700, marginTop: 2 }}>{t.desc}</div></div>
      <select className="e-sel" aria-label={"Priorité de " + t.t} value={t.prio || ""} onChange={e => save("topics", { ...t, prio: e.target.value })} style={selInk()}><option value="">priorité à choisir</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select>
      <select className="e-sel" aria-label={"Séance de " + t.t} value={t.session || ""} onChange={e => move(t, e.target.value, null)} style={selInk()}><option value="">séance à placer</option>{sess.filter(x => x.date >= t0).map(x => <option key={x.id} value={x.id}>{sLab(x)}</option>)}</select>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginLeft: "auto", flexWrap: "wrap" }}>
        <button type="button" onClick={() => slideOf(t)} title="La slide du sujet, pour préparer la décision" style={linkBtn()}>Voir la slide</button>
        <button type="button" onClick={() => decide(t, "renvoye")} style={btn("sec", "sm")}>Renvoyer</button><button type="button" onClick={() => decide(t, "refuse")} style={{ ...btn("ghost", "sm"), color: T.red600 }}>Refuser</button>
        <button type="button" onClick={e => { checkOn(e.currentTarget); decide(t, "apresenter"); }} disabled={!t.prio} title={t.prio ? "Accepté à l'ordre du jour : la décision (GO, NO GO, renvoyé) se prend en séance" : "Choisissez d'abord la priorité"} style={btn("pri", "sm")}>Valider</button></div>
    </div>)}</div> : <p style={{ color: T.ink500, fontSize: FZ.sm }}>🎉 Aucun sujet à valider</p>)}

    {tab === "seances" && <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* v773 (audit CoTech, point 3, choix C) : une liste de séances à lire ; la date s'ouvre en champ au toucher ; PowerPoint au survol ; « Retirer » dans ⋯ */}
      <div style={{ background: T.card, borderRadius: 12, boxShadow: "inset 0 0 0 1px " + T.line, padding: "4px 16px" }}>
      {canVal && <div style={{ display: "flex", alignItems: "center", padding: "8px 0" }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{sess.length} séance{sess.length > 1 ? "s" : ""}</span><span style={{ flex: 1 }} /><button type="button" onClick={addSession} style={linkBtn()}>＋ Ajouter la séance suivante ({fd(proposeSession(doc, t0).date)})</button></div>}
      {[...sess].reverse().map(x => { const ts = sessionTopics(doc, x.id), as = acts.filter(a => a.session === x.id), next = nx && nx.id === x.id;
        return <section key={x.id} aria-label={"Séance N°" + x.n} className="e-act-scope ct-ses" style={{ display: "grid", gridTemplateColumns: "64px minmax(130px,170px) minmax(0,1fr) auto", gap: "6px 14px", alignItems: "baseline", padding: "12px 0", borderTop: "1px solid " + T.line }}>
        <h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZ.lg }}>N°{x.n}</h2>
        <div style={{ fontSize: FZ.sm }}>{canVal && dateEd === x.id ? <input type="date" autoFocus={AF} aria-label={"Date de la séance N°" + x.n} value={x.date} onBlur={() => setDateEd("")} onKeyDown={e => { if (e.key === "Enter" || e.key === "Escape") setDateEd(""); }} onChange={e => e.target.value && save("sessions", { ...x, date: e.target.value })} style={{ ...inp(), width: 160 }} />
          : canVal ? <button type="button" onClick={() => setDateEd(x.id)} title="Changer la date" aria-label={"Date de la séance N°" + x.n + " : " + fdw(x.date) + ", changer"} style={{ ...linkBtn(), fontSize: FZ.sm, color: T.ink900, textDecorationStyle: "dotted" }}>{fdw(x.date)}</button> : <span>{fdw(x.date)}</span>}
          <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><Pill tone="info" ink={next ? T.ink900 : T.ink300} emo={false}>{next ? "prochaine" : x.date >= t0 ? "à venir" : "passée"}</Pill>{as.length ? "· " + as.length + " action" + (as.length > 1 ? "s" : "") : ""}</div></div>
        {ts.length ? <ol style={{ margin: 0, paddingLeft: 18, fontSize: FZ.sm, minWidth: 0 }}>{ts.map(t => <li key={t.id} style={{ padding: "2px 0" }}>
          <button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left" }}>{t.ref ? t.ref + " · " : ""}{t.t}</button> <span style={{ display: "inline-flex", gap: 8, alignItems: "center", marginLeft: 4 }}><PrioPill p={t.prio} /><StPill st={t.status} map={TOPIC_ST} /></span></li>)}</ol>
          : <span style={{ fontSize: FZ.sm, color: T.ink500 }}>Ordre du jour vide</span>}
        <span style={{ display: "inline-flex", gap: 12, alignItems: "center" }}><button type="button" className={busy === x.id ? undefined : "e-act"} onClick={() => exportSession(x)} disabled={busy === x.id} title={busy === x.id ? "Préparation du PowerPoint" : "Garde, ordre du jour, actions en cours et une slide par sujet"} style={{ ...linkBtn(), position: "relative" }}>{busy === x.id ? "Préparation…" : "PowerPoint"}</button>
          {canVal && <MoreMenu label={"Autres actions sur la séance N°" + x.n} items={[{ label: "Changer la date", onClick: () => setDateEd(x.id) }, { label: "Retirer la séance", danger: true, onClick: () => delSession(x) }]} />}</span></section>; })}
      {!sess.length && <p style={{ color: T.ink500, fontSize: FZ.sm }}>📭 Pas encore de séance</p>}</div>
    </div>}

    {tab === "actions" && <>
      <Segmented label="Quelles actions" value={who} onChange={v => { setWho(v); setKf(""); }} options={[["me", "Mes actions · " + mine.length], ["all", "Toutes · " + acts.length], ...(canVal && noWho.length ? [["none", "Sans personne · " + noWho.length]] : [])]} />
      <div className="ct-kband" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 1, background: T.line, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
        <Kpi l="Ouvertes" v={kp.open} on={kf === "open"} onClick={() => setKf(kf === "open" ? "" : "open")} />
        <Kpi l="En retard" v={kp.late} bad on={kf === "late"} onClick={() => setKf(kf === "late" ? "" : "late")} />
        <Kpi l={"Pas à jour depuis 10 j"} v={kp.stale} bad on={kf === "stale"} onClick={() => setKf(kf === "stale" ? "" : "stale")} />
        <Kpi l="Faites ce mois-ci" v={kp.doneMonth} on={kf === "done"} onClick={() => setKf(kf === "done" ? "" : "done")} /></div>
      <HowTo label="Comment sont comptés ces chiffres ?">En retard = ouverte et échéance passée ; pas à jour = ouverte, sans commentaire ni changement depuis 10 jours ; faites ce mois-ci = passées à « Fait » ce mois. Un clic sur un chiffre filtre le tableau.</HowTo>
      <FilterChips fc={fcA} labels={{ qui: "Qui", statut: "Statut", flag: "À surveiller", sujet: "Sujet", seance: "Séance" }} />
      {fcA.rows.length && phone ? <ul aria-label="Actions" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        {/* v848 (maquette v848-telephone-lot8) : au téléphone, une carte par action (quoi, échéance, sujet, qui, statut, dernier mot, séance) */}
        {fcA.rows.map(a => { const t = topics.find(x => x.id === a.topic), fl = actionFlags(a, t0), last = (a.hist || [])[(a.hist || []).length - 1], late = fl.includes("en retard");
          return <li key={a.id}><button type="button" onClick={() => setDlg({ k: "act", id: a.id })} aria-label={"Ouvrir l'action " + (a.ref || "") + " : " + a.t}
            style={{ all: "unset", boxSizing: "border-box", display: "block", width: "100%", cursor: "pointer", background: T.card, borderRadius: 12, padding: "10px 12px", boxShadow: late ? "inset 3px 0 0 " + T.red600 : "none" }}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: T.ink900 }}>{a.t}</b>
              <span style={{ fontSize: 13, whiteSpace: "nowrap", color: late ? T.red600 : T.ink700, fontWeight: late ? 600 : 400 }}>{a.due ? fd(a.due) : "sans date"}</span></span>
            {t && <span style={{ display: "block", fontSize: 13, color: T.ink700, marginTop: 3 }}>Sujet : {(t.ref ? t.ref + " · " : "") + t.t}</span>}
            <span style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 8, fontSize: 13, color: T.ink900 }}><span>{a.whoName || <span style={{ color: T.ink500 }}>personne à choisir</span>}</span><StPill st={a.status} map={ACT_ST} />{fl.length ? <Flags fl={fl} /> : null}</span>
            {(last && last.t) || a.session ? <span style={{ display: "block", fontSize: 12, color: T.ink500, marginTop: 6 }}>{[last && last.t ? "« " + last.t + " »" : "", a.session ? sLab(sessOf(a.session)) : "", a.ref].filter(Boolean).join(" · ")}</span> : null}
          </button></li>; })}</ul>
      : fcA.rows.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        <FilterTh label="ID" col="id" fc={fcA} nofilter /><FilterTh label="Quoi" col="quoi" fc={fcA} nofilter /><FilterTh label="Sujet" col="sujet" fc={fcA} /><FilterTh label="Qui" col="qui" fc={fcA} /><FilterTh label="Échéance" col="due" fc={fcA} nofilter />
        <FilterTh label="Statut" col="statut" fc={fcA} /><FilterTh label="À surveiller" col="flag" fc={fcA} /><FilterTh label="Séance" col="seance" fc={fcA} /><FilterTh label="Dernier mot" col="last" fc={fcA} nofilter /></tr></thead>
        <tbody>{fcA.rows.map(a => { const t = topics.find(x => x.id === a.topic), fl = actionFlags(a, t0), last = (a.hist || [])[(a.hist || []).length - 1];
          return <tr key={a.id} className="e-hov" onClick={() => setDlg({ k: "act", id: a.id })} style={{ cursor: "pointer" }}>
            <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs, boxShadow: fl.includes("en retard") ? "inset 3px 0 0 " + T.red600 : "none" }}>{a.ref}</td>
            <td style={{ ...td, whiteSpace: "normal", minWidth: 220 }}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "act", id: a.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left" }}>{a.t}</button></td>
            <td style={{ ...td, fontSize: FZ.xs }}>{t ? <button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "topic", id: t.id }); }} style={{ ...linkBtn(), color: T.ink700, textAlign: "left" }}>{(t.ref ? t.ref + " · " : "") + (t.t.length > 30 ? t.t.slice(0, 29) + "…" : t.t)}</button> : "—"}</td>
            <td style={td}>{a.whoName || <span style={{ color: T.ink500 }}>à choisir</span>}</td>
            <td style={{ ...td, fontVariantNumeric: "tabular-nums", color: fl.includes("en retard") ? T.red600 : T.ink700, fontWeight: fl.includes("en retard") ? 600 : 400 }}>{a.due ? fd(a.due) : <span style={{ color: T.ink500 }}>sans date</span>}{a.due0 && a.due0 !== a.due ? <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 400 }}>initiale {fd(a.due0)}</div> : null}</td>
            <td style={td}><StPill st={a.status} map={ACT_ST} /></td>
            <td style={td}>{fl.length ? <Flags fl={fl} /> : "—"}</td>
            <td style={{ ...td, fontSize: FZ.xs }}>{sLab(sessOf(a.session))}</td>
            <td style={{ ...td, fontSize: FZ.xs, color: T.ink700, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{last && last.t ? last.t : "—"}</td></tr>; })}</tbody></table></div>
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>{fcA.active || kf ? "📭 Aucune action avec ces filtres" : who === "me" ? "🎉 Aucune action ouverte à votre nom" : "📭 Aucune action pour l'instant"}</p>}</>}

    {dlg && dlg.k === "prop" && <TopicForm doc0={doc} me={me} myName={myName} pole={myPole || prof.pole} onSave={save} onClose={() => setDlg(null)} />}
    {dlg && dlg.k === "edit" && topics.find(t => t.id === dlg.id) && <TopicForm doc0={doc} topic={topics.find(t => t.id === dlg.id)} me={me} myName={myName} onSave={save} onClose={() => setDlg({ k: "topic", id: dlg.id })} />}
    {dlg && dlg.k === "topic" && topics.find(t => t.id === dlg.id) && (() => { const t = topics.find(x => x.id === dlg.id);
      return <TopicDialog topic={t} doc={doc} canVal={canVal} canEdit={canVal || lc(t.by) === lc(me)} people={managers} me={me} myName={myName} onSave={save} onMove={(x, sid) => move(x, sid, null)} onEdit={() => setDlg({ k: "edit", id: t.id })} onClose={() => setDlg(null)} />; })()}
    {dlg && dlg.k === "act" && acts.find(a => a.id === dlg.id) && (() => { const a = acts.find(x => x.id === dlg.id); return <ActionDialog a={a} topic={topics.find(t => t.id === a.topic)} canVal={canVal} people={managers} canEdit={canVal || isMine(a, me)} me={me} myName={myName} onSave={save} onClose={() => setDlg(null)} />; })()}
  </div>;
}
