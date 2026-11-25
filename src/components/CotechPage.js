// v542 (maquette v540-cotech.html, validée : « Cotech : OK ») : page CoTech — réunion technique tous les 15 jours.
// Sujets proposés par les managers (profil cotech « m » ou « v »), validés et placés sur une séance par les valideurs (« v », propriétaire),
// actions confiées à une personne qui met à jour statut, date (la première reste) et commentaire. Données : src/cotech.js, useCotech.
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, glassPanel, stageSoft, inkOn } from "../theme";
import { PageHead, Tabs, Pill, Chip, ChipGroup, Segmented, NavIcon, notify, tableTh, tableTd, linkBtn } from "./SharedUI";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { useUnsavedGuard } from "../unsavedGuard";
import { useCotech } from "../useAppData";
import { profileOf } from "../profiles";
import { poleName } from "../raiPoles";
import { TOPIC_TYPES, TOPIC_ST, ACT_ST, PRIOS, nextTopicRef, nextActionRef, newId, sessionsOf, sessionLabel, nextSession, proposeSession,
  topicsOf, actionsOf, actionFlags, editAction, isOpenAct, importPatch, whosOf, withWhos, isMine } from "../cotech";

const today = () => new Date().toLocaleDateString("sv-SE");
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");
const lc = s => String(s || "").trim().toLowerCase();
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: 13, padding: "6px 8px", minHeight: 34, width: "100%", boxSizing: "border-box" });
const lab = () => ({ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, fontWeight: 500, color: T.ink500, minWidth: 0 });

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

// ── Proposer un sujet (managers) : porteur, pôle, date et statut se remplissent seuls
function ProposeDialog({ me, myName, pole, onSave, onClose }) {
  const [f, setF] = useState({ t: "", type: TOPIC_TYPES[0], gamme: "", desc: "", timing: "", docs: "", prep: "" }), set = k => e => setF({ ...f, [k]: e.target.value });
  const dirty = !!(f.t || f.desc || f.prep); useUnsavedGuard(dirty);
  const send = async () => { if (!f.t.trim() || !f.desc.trim()) { notify("Écrivez au moins le sujet et sa description"); return; }
    const t = { id: newId("t"), ...f, t: f.t.trim(), by: lc(me), byName: myName || me, pole: pole || "", at: new Date().toISOString(), status: "avalider", prio: "", session: "", ref: "" };
    if (await onSave("topics", t)) { notify("Sujet envoyé aux valideurs de la CoTech"); onClose(); } };
  return <Dialog title="Proposer un sujet" onClose={onClose} dirty={dirty} foot={<>
    <span style={{ flex: 1, fontSize: FZ.xs, color: T.ink500, alignSelf: "center" }}>Porteur : {myName || me}{pole ? " · " + poleName(pole) : ""} · statut « À valider »</span>
    <button type="button" onClick={onClose} style={btn("sec", "sm")}>Annuler</button>
    <button type="button" onClick={send} disabled={!f.t.trim() || !f.desc.trim()} title={!f.t.trim() || !f.desc.trim() ? "Écrivez le sujet et sa description" : undefined} style={btn("pri", "sm")}>Envoyer aux valideurs</button></>}>
    <label style={lab()}>Sujet<input autoFocus={AF} value={f.t} onChange={set("t")} maxLength={90} style={inp()} /></label>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <label style={lab()}>Type<select value={f.type} onChange={set("type")} style={inp()}>{TOPIC_TYPES.map(x => <option key={x}>{x}</option>)}</select></label>
      <label style={lab()}>Gamme<input value={f.gamme} onChange={set("gamme")} placeholder="ALL, 180 LT…" style={inp()} /></label>
    </div>
    <label style={lab()}>Description<textarea value={f.desc} onChange={set("desc")} rows={3} style={{ ...inp(), resize: "vertical" }} /></label>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <label style={lab()}>Timing / machine pour application<input value={f.timing} onChange={set("timing")} placeholder="À partir du PJ 520" style={inp()} /></label>
      <label style={lab()}>Base documentaire<input value={f.docs} onChange={set("docs")} placeholder="Schéma, specs, lien…" style={inp()} /></label>
    </div>
    <label style={lab()}>Actions préparatoires<textarea value={f.prep} onChange={set("prep")} rows={2} style={{ ...inp(), resize: "vertical" }} /></label>
  </Dialog>;
}

// v555 (demandé : « ça manque d'animation et de couleur pour les GO, NO GO ou pour les statuts ») : statut = pastille pleine
// (GO, Fait : vert ; NO GO, Bloqué : rouge ; Renvoyé, En cours : orange ; À présenter : bleu), icône en second signe, entrée
// animée à chaque changement (key = statut ; immobile si « réduire les animations »).
const ST_ICON = { go: "check", fait: "check", refuse: "close", bloque: "warning", renvoye: "clock", encours: "clock" };
function StPill({ st, map, size }) {
  const [l, tone] = map[st] || Object.values(map)[0], bg = { ok: T.emerald600, bad: T.redFill, warn: T.amber500, accent: T.info500 }[tone];
  return <span key={st} className="e-st-pop" style={{ display: "inline-flex" }}>{bg
    ? <Pill size={size} bg={bg} ink={inkOn(bg)} style={{ fontWeight: 600 }}>{ST_ICON[st] && <NavIcon name={ST_ICON[st]} size={12} />}{l}</Pill>
    : <Pill size={size} tone="neutral">{l}</Pill>}</span>;
}
// Choix de plusieurs porteurs parmi les managers du CoTech
function WhoPicker({ people, value, onChange, label }) {
  const set = new Set(value || []);
  return <div role="group" aria-label={label} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{people.map(p => <Chip key={p.email} on={set.has(p.email)}
    onClick={() => { const n = new Set(set); if (n.has(p.email)) n.delete(p.email); else n.add(p.email); onChange([...n]); }}>{p.name}</Chip>)}</div>;
}

// ── Un sujet : détail ; les valideurs règlent priorité, statut, séance et ajoutent des actions
function TopicDialog({ topic, doc, canVal, people, me, myName, onSave, onClose }) {
  const sess = sessionsOf(doc), acts = actionsOf(doc).filter(a => a.topic === topic.id);
  const [na, setNa] = useState({ t: "", whos: [], due: "" });
  const put = patch => onSave("topics", { ...topic, ...patch, ...(patch.status === "go" && !topic.ref ? { ref: nextTopicRef(doc) } : {}) });
  const addAct = async () => { const ps = people.filter(x => na.whos.includes(x.email)); if (!na.t.trim() || !ps.length) return;
    const a = withWhos({ id: newId("a"), ref: nextActionRef(doc), topic: topic.id, session: topic.session || "", t: na.t.trim(), due: na.due, due0: na.due, status: "afaire", at: new Date().toISOString(), by: myName || me, hist: [] }, ps);
    if (await onSave("actions", a)) { setNa({ t: "", whos: [], due: "" }); notify("Action " + a.ref + " confiée à " + a.whoName); } };
  const row = (k, v) => v ? <div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>{k}</div><div style={{ fontSize: FZ.sm, whiteSpace: "pre-wrap" }}>{v}</div></div> : null;
  return <Dialog title={(topic.ref || "Sujet") + " · " + topic.t} onClose={onClose} width={780}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><StPill st={topic.status} map={TOPIC_ST} size="md" />
      {topic.prio && <Pill tone={topic.prio === "P1" ? "bad" : topic.prio === "P2" ? "warn" : "neutral"}>{topic.prio}</Pill>}<span style={{ fontSize: FZ.xs, color: T.ink500 }}>{topic.type} · {topic.gamme || "toutes gammes"} · proposé par {topic.byName}{topic.pole ? " (" + poleName(topic.pole) + ")" : ""} le {fd(topic.at)}</span></div>
    {row("Description", topic.desc)}{row("Timing / machine pour application", topic.timing)}{row("Base documentaire", topic.docs)}{row("Actions préparatoires", topic.prep)}
    {canVal && <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 12, padding: 12, borderRadius: 12, background: T.surface }}>
      <label style={lab()}>Statut<select value={topic.status} onChange={e => put({ status: e.target.value })} style={inp()}>{Object.entries(TOPIC_ST).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label style={lab()}>Priorité<select value={topic.prio || ""} onChange={e => put({ prio: e.target.value })} style={inp()}><option value="">à fixer</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select></label>
      <label style={lab()}>Séance<select value={topic.session || ""} onChange={e => put({ session: e.target.value })} style={inp()}><option value="">à placer</option>{sess.map(x => <option key={x.id} value={x.id}>{sessionLabel(x)}</option>)}</select></label>
    </div>}
    <div><h3 style={{ margin: "4px 0 6px", fontSize: FZ.md, fontWeight: 600 }}>Actions ({acts.length})</h3>
      {acts.length ? acts.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm }}>
        <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span><span style={{ flex: 1, minWidth: 0 }}>{a.t}</span><span style={{ color: T.ink700 }}>{a.whoName}</span>
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{a.due ? fd(a.due) : "sans date"}</span><StPill st={a.status} map={ACT_ST} /></div>)
        : <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink500 }}>Pas encore d'action sur ce sujet</p>}
      {canVal && <form onSubmit={e => { e.preventDefault(); addAct(); }} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 150px auto", gap: 8, marginTop: 10, alignItems: "end" }}>
        <label style={lab()}>Quoi<input value={na.t} onChange={e => setNa({ ...na, t: e.target.value })} style={inp()} /></label>
        <label style={lab()}>Échéance<input type="date" value={na.due} onChange={e => setNa({ ...na, due: e.target.value })} style={inp()} /></label>
        <button type="submit" disabled={!na.t.trim() || !na.whos.length} title={!na.t.trim() || !na.whos.length ? "Écrivez l'action et choisissez au moins une personne" : undefined} style={btn("pri", "sm")}>Confier l'action</button>
        <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 4 }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Qui (un ou plusieurs managers)</span><WhoPicker label="Porteurs de la nouvelle action" people={people} value={na.whos} onChange={v => setNa({ ...na, whos: v })} /></div>
      </form>}
    </div>
  </Dialog>;
}

// ── Une action : son porteur (ou un valideur) change statut, date et écrit un commentaire ; la première date reste
function ActionDialog({ a, topic, canEdit, canVal, people, me, myName, onSave, onClose }) {
  const [st, setSt] = useState(a.status), [due, setDue] = useState(a.due || ""), [note, setNote] = useState(""), [err, setErr] = useState(""), [whos, setWhos] = useState(whosOf(a));
  const whoChanged = whos.slice().sort().join(",") !== whosOf(a).slice().sort().join(",");
  const dirty = st !== a.status || due !== (a.due || "") || !!note.trim() || whoChanged; useUnsavedGuard(dirty);
  const save = async () => { const ps = whos.map(e => people.find(x => x.email === e) || { email: e, name: e }), base = whoChanged && ps.length ? withWhos(a, ps) : a;
    const r = editAction(base, { ...(st !== a.status ? { status: st } : {}), ...(due !== (a.due || "") ? { due } : {}), note: note || (whoChanged && ps.length ? "confiée à " + base.whoName + (whosOf(a).length ? "" : " (tableur : " + a.whoName + ")") : "") }, myName || me, new Date().toISOString());
    if (r.error) { setErr(r.error); return; } if (await onSave("actions", r.action)) { notify("Action " + a.ref + " mise à jour"); onClose(); } };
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

export function CotechPage({ me, myName, myPole, profiles, isOwner, store }) {
  const live = useCotech(!store), [doc, save, remove, merge] = store || live; // store = données de la galerie (jamais la vraie base)
  const prof = profileOf(profiles, me || "") || {}, canVal = !!isOwner || prof.cotech === "v", canProp = canVal || prof.cotech === "m";
  const people = useMemo(() => Object.values((profiles && profiles.byEmail) || {}).filter(p => p && p.email && !p.removed).map(p => ({ email: lc(p.email), name: p.name || p.email, pole: p.pole || "", cotech: p.cotech || "" })).sort((a, b) => a.name.localeCompare(b.name, "fr")), [profiles]);
  // v555 : porteurs choisis parmi les managers du CoTech (proposent « m » ou valident « v » dans Personnes et rôles) ; tout le monde si aucun n'est réglé
  const managers = useMemo(() => { const m = people.filter(p => p.cotech === "m" || p.cotech === "v"); return m.length ? m : people; }, [people]);
  const [tab, setTab] = useState("sujets"), [stF, setStF] = useState("*"), [who, setWho] = useState("me"), [dlg, setDlg] = useState(null);
  const t0 = today();
  if (doc === undefined) return <div style={{ padding: 24, color: T.ink500 }}>Chargement de la CoTech…</div>;
  const topics = topicsOf(doc), acts = actionsOf(doc), sess = sessionsOf(doc), nx = nextSession(doc, t0), sessOf = id => sess.find(x => x.id === id);
  const toVal = topics.filter(t => t.status === "avalider"), mine = acts.filter(a => isOpenAct(a) && isMine(a, me)), mineBad = mine.filter(a => actionFlags(a, t0).length);
  const tabs = [{ id: "sujets", label: "Sujets", badge: topics.filter(t => t.status !== "avalider").length || null }, ...(canVal ? [{ id: "valider", label: "À valider", badge: toVal.length || null, warn: toVal.length > 0 }] : []),
    { id: "seances", label: "Séances" }, { id: "actions", label: "Actions", badge: mineBad.length || null, warn: mineBad.length > 0 }];
  const importFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    let j = null; try { j = /\.xlsx$/i.test(f.name) ? await (await import("../cotechSheet")).readCotechXlsx(f) : JSON.parse(await f.text()); } catch (x) { notify("Fichier illisible : " + x.message); return; } // v550 : Excel (.xlsx) ou JSON
    const r = importPatch(doc, j); if (r.error) { notify(r.error); return; }
    const tot = r.n.sessions + r.n.topics + r.n.actions + r.n.fixed; if (!tot) { notify("Rien à importer : tout est déjà dans la CoTech"); return; }
    if (!(await askConfirm({ title: "Importer le tableur CoTech ?", message: r.n.topics + " sujets, " + r.n.actions + " actions et " + r.n.sessions + " séances seront ajoutés" + (r.n.fixed ? " ; " + r.n.fixed + " élément" + (r.n.fixed > 1 ? "s" : "") + " déjà importé" + (r.n.fixed > 1 ? "s" : "") + " repren" + (r.n.fixed > 1 ? "nent" : "d") + " le texte, le porteur ou le type du fichier" : "") + ". La personne choisie, le statut et l'historique des actions ne changent pas.", confirmLabel: "Importer" }))) return;
    if (!merge) { notify("Import indisponible ici"); return; }
    if (await merge(r.patch)) notify("Import fait : " + r.n.topics + " sujets, " + r.n.actions + " actions" + (r.n.fixed ? ", " + r.n.fixed + " corrigés" : "") + ". Choisissez maintenant la personne de chaque action"); };
  const addSession = async () => { const p = proposeSession(doc, t0); await save("sessions", { id: newId("s"), ...p }); notify("Séance N°" + p.n + " ajoutée le " + fd(p.date)); };
  const delSession = async x => { if (topics.some(t => t.session === x.id)) { notify("Retirez d'abord les sujets placés sur cette séance"); return; }
    if (await remove("sessions", x.id)) notify("Séance N°" + x.n + " retirée", "info", { label: "Annuler", onClick: () => save("sessions", x) }); };
  const decide = async (t, status) => { const ok = await save("topics", { ...t, status, ...(status === "go" && !t.ref ? { ref: nextTopicRef(doc) } : {}) });
    if (ok) notify(t.t + " : " + TOPIC_ST[status][0].toLowerCase(), "info", { label: "Annuler", onClick: () => save("topics", t) }); };
  const shownT = topics.filter(t => t.status !== "avalider" && (stF === "*" || t.status === stF));
  const noWho = acts.filter(a => !whosOf(a).length && isOpenAct(a)), shownA = who === "me" ? mine : who === "none" ? noWho : acts;
  const th = tableTh(), td = tableTd();
  const sessCard = x => { const on = nx && x.id === nx.id, n = topics.filter(t => t.session === x.id).length, na = acts.filter(a => a.session === x.id).length;
    return <div key={x.id} style={{ flex: "1 1 150px", minWidth: 0, borderRadius: 16, padding: "10px 14px", background: on ? T.violet100 : T.surface, boxShadow: on ? "inset 0 0 0 2px " + T.violet600 : "none" }}>
      <div style={{ fontSize: FZ.xs, color: on ? T.violet600 : T.ink500 }}>{on ? "Prochaine · " : ""}N°{x.n}</div><b style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>{fd(x.date).slice(0, 5)}</b>
      <div style={{ fontSize: FZ.xs, color: T.ink700 }}>{n} sujet{n > 1 ? "s" : ""} · {na} action{na > 1 ? "s" : ""}</div></div>; };
  return <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
    <PageHead title="CoTech" accent={stageSoft().tests.solid} sub={"Sujets techniques, décisions et actions · réunion tous les 15 jours" + (nx ? " · prochaine le " + fd(nx.date) : "")}
      right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{isOwner && <label style={{ ...btn("sec", "sm"), cursor: "pointer", position: "relative" }}>Importer le tableur (Excel)<input type="file" accept=".xlsx,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Fichier Excel du tableur CoTech" onChange={importFile} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>}{canProp && <button type="button" onClick={() => setDlg({ k: "prop" })} style={btn("pri", "sm")}><NavIcon name="edit" size={14} />Proposer un sujet</button>}</div>} />
    {(mineBad.length > 0 || (canVal && toVal.length > 0)) && <div role="status" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "10px 14px", borderRadius: 16, background: T.amber100, color: T.ink900, fontSize: FZ.sm }}>
      <NavIcon name="bell" size={16} />{[mineBad.length && mineBad.length + " de vos actions à mettre à jour", canVal && toVal.length && toVal.length + " sujet" + (toVal.length > 1 ? "s" : "") + " à valider"].filter(Boolean).join(" · ")}
      <button type="button" onClick={() => setTab(mineBad.length ? "actions" : "valider")} style={{ ...linkBtn(), marginLeft: "auto" }}>Voir</button></div>}
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{sess.filter(x => x.date >= t0).slice(0, 3).concat(sess.filter(x => x.date < t0).slice(-1)).sort((a, b) => a.date.localeCompare(b.date)).map(sessCard)}
      {!sess.length && <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Pas encore de séance{canVal ? " : ajoutez-en une dans l'onglet Séances" : ""}</div>}</div>
    <Tabs tabs={tabs} value={tab} onChange={setTab} label="CoTech" />

    {tab === "sujets" && <>
      <ChipGroup label="Filtrer par statut" value={stF} onChange={setStF} options={[["*", "Tous"], ...Object.entries(TOPIC_ST).filter(([k]) => k !== "avalider").map(([k, [l]]) => [k, l, topics.filter(t => t.status === k).length])]} />
      {shownT.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        {["N°", "Sujet", "Type", "Gamme", "Porteur", "Priorité", "Statut", "Séance", "Actions"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>{shownT.map(t => { const n = acts.filter(a => a.topic === t.id), open = n.filter(isOpenAct).length; return <tr key={t.id} className="e-hov" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ cursor: "pointer" }}>
          <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs }}>{t.ref || "—"}</td>
          <td style={td}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "topic", id: t.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button><div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.desc}</div></td>
          <td style={td}>{t.type}</td><td style={td}>{t.gamme || "—"}</td><td style={td}>{t.byName}{t.pole ? <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{poleName(t.pole)}</div> : null}</td>
          <td style={td}>{t.prio ? <Pill tone={t.prio === "P1" ? "bad" : t.prio === "P2" ? "warn" : "neutral"}>{t.prio}</Pill> : "—"}</td>
          <td style={td}><StPill st={t.status} map={TOPIC_ST} /></td><td style={td}>{sessionLabel(sessOf(t.session))}</td>
          <td style={{ ...td, fontVariantNumeric: "tabular-nums" }}>{n.length ? open + " ouverte" + (open > 1 ? "s" : "") + " / " + n.length : "—"}</td></tr>; })}</tbody></table></div>
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>Aucun sujet{stF !== "*" ? " avec ce statut" : " validé pour l'instant"}{canProp ? " : « Proposer un sujet » en haut à droite" : ""}</p>}</>}

    {tab === "valider" && canVal && (toVal.length ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{toVal.map(t => <div key={t.id} className="enogia-g3" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 110px 170px auto", gap: 10, alignItems: "center", padding: "12px 14px", borderRadius: 16, background: T.card, boxShadow: T.shadowCard }}>
      <div style={{ minWidth: 0 }}><button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, fontWeight: 600, textAlign: "left" }}>{t.t}</button>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{t.type} · {t.gamme || "toutes gammes"} · {t.byName}{t.pole ? " (" + poleName(t.pole) + ")" : ""} · le {fd(t.at)}</div><div style={{ fontSize: FZ.xs, color: T.ink700, marginTop: 2 }}>{t.desc}</div></div>
      <select aria-label={"Priorité de " + t.t} value={t.prio || ""} onChange={e => save("topics", { ...t, prio: e.target.value })} style={inp()}><option value="">priorité</option>{PRIOS.map(x => <option key={x}>{x}</option>)}</select>
      <select aria-label={"Séance de " + t.t} value={t.session || ""} onChange={e => save("topics", { ...t, session: e.target.value })} style={inp()}><option value="">séance à placer</option>{sess.filter(x => x.date >= t0).map(x => <option key={x.id} value={x.id}>{sessionLabel(x)}</option>)}</select>
      <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={() => decide(t, "go")} disabled={!t.prio} title={t.prio ? undefined : "Fixez d'abord la priorité"} style={btn("pri", "sm")}>Valider</button>
        <button type="button" onClick={() => decide(t, "renvoye")} style={btn("sec", "sm")}>Renvoyer</button><button type="button" onClick={() => decide(t, "refuse")} style={btn("sec", "sm")}>Refuser</button></div>
    </div>)}</div> : <p style={{ color: T.ink500, fontSize: FZ.sm }}>Aucun sujet à valider</p>)}

    {tab === "seances" && <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {canVal && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><button type="button" onClick={addSession} style={btn("sec", "sm")}>Ajouter la séance suivante ({fd(proposeSession(doc, t0).date)})</button>
</div>}
      {[...sess].reverse().map(x => { const ts = topics.filter(t => t.session === x.id), as = acts.filter(a => a.session === x.id); return <section key={x.id} aria-label={"Séance N°" + x.n} style={{ padding: "12px 16px", borderRadius: 20, background: T.card, boxShadow: T.shadowCard }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><h3 style={{ margin: 0, fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.lg }}>N°{x.n}</h3>
          {canVal ? <input type="date" aria-label={"Date de la séance N°" + x.n} value={x.date} onChange={e => e.target.value && save("sessions", { ...x, date: e.target.value })} style={{ ...inp(), width: 160 }} /> : <span>{fd(x.date)}</span>}
          {x.date >= t0 ? <Pill tone="accent">à venir</Pill> : <Pill>passée</Pill>}<span style={{ fontSize: FZ.xs, color: T.ink500 }}>{ts.length} sujet{ts.length > 1 ? "s" : ""} · {as.length} action{as.length > 1 ? "s" : ""}</span>
          {canVal && <button type="button" onClick={() => delSession(x)} style={{ ...linkBtn(), marginLeft: "auto", color: T.red600 }}>Retirer</button>}</div>
        {ts.length ? <ol style={{ margin: "8px 0 0", paddingLeft: 20, fontSize: FZ.sm }}>{ts.sort((a, b) => String(a.prio || "P9").localeCompare(String(b.prio || "P9"))).map(t => <li key={t.id} style={{ padding: "3px 0" }}>
          <button type="button" onClick={() => setDlg({ k: "topic", id: t.id })} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm }}>{t.ref ? t.ref + " · " : ""}{t.t}</button> <span style={{ color: T.ink500, fontSize: FZ.xs }}>{t.prio || ""} · {TOPIC_ST[t.status][0]}</span></li>)}</ol>
          : <p style={{ margin: "6px 0 0", fontSize: FZ.sm, color: T.ink500 }}>Ordre du jour vide</p>}</section>; })}
      {!sess.length && <p style={{ color: T.ink500, fontSize: FZ.sm }}>Pas encore de séance</p>}
    </div>}

    {tab === "actions" && <>
      <Segmented label="Quelles actions" value={who} onChange={setWho} options={[["me", "Mes actions · " + mine.length], ["all", "Toutes · " + acts.length], ...(canVal && noWho.length ? [["none", "Sans personne · " + noWho.length]] : [])]} />
      {shownA.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>
        {["ID", "Quoi", "Qui", "Échéance", "Statut", "À surveiller", "Dernier mot"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>{shownA.map(a => { const t = topics.find(x => x.id === a.topic), fl = actionFlags(a, t0), last = (a.hist || [])[(a.hist || []).length - 1];
          return <tr key={a.id} className="e-hov" onClick={() => setDlg({ k: "act", id: a.id })} style={{ cursor: "pointer" }}>
            <td style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs }}>{a.ref}</td>
            <td style={td}><button type="button" onClick={e => { e.stopPropagation(); setDlg({ k: "act", id: a.id }); }} style={{ ...linkBtn(), color: T.ink900, fontSize: FZ.sm, textAlign: "left" }}>{a.t}</button><div style={{ fontSize: FZ.xs, color: T.ink500 }}>{t ? (t.ref || "") + " · " + t.t : ""}{sessOf(a.session) ? " · CoTech " + sessionLabel(sessOf(a.session)) : ""}</div></td>
            <td style={td}>{a.whoName}</td>
            <td style={{ ...td, fontVariantNumeric: "tabular-nums" }}>{a.due ? fd(a.due) : "—"}{a.due0 && a.due0 !== a.due ? <div style={{ fontSize: FZ.xs, color: T.ink500 }}>initiale {fd(a.due0)}</div> : null}</td>
            <td style={td}><StPill st={a.status} map={ACT_ST} /></td>
            <td style={td}>{fl.length ? fl.map(x => <Pill key={x} tone="bad" style={{ marginRight: 4 }}>{x}</Pill>) : "—"}</td>
            <td style={{ ...td, fontSize: FZ.xs, color: T.ink700, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{last && last.t ? last.t : "—"}</td></tr>; })}</tbody></table></div>
        : <p style={{ color: T.ink500, fontSize: FZ.sm }}>{who === "me" ? "Aucune action ouverte à votre nom" : "Aucune action pour l'instant"}</p>}</>}

    {dlg && dlg.k === "prop" && <ProposeDialog me={me} myName={myName} pole={myPole || prof.pole} onSave={save} onClose={() => setDlg(null)} />}
    {dlg && dlg.k === "topic" && topics.find(t => t.id === dlg.id) && <TopicDialog topic={topics.find(t => t.id === dlg.id)} doc={doc} canVal={canVal} people={managers} me={me} myName={myName} onSave={save} onClose={() => setDlg(null)} />}
    {dlg && dlg.k === "act" && acts.find(a => a.id === dlg.id) && (() => { const a = acts.find(x => x.id === dlg.id); return <ActionDialog a={a} topic={topics.find(t => t.id === a.topic)} canVal={canVal} people={managers} canEdit={canVal || isMine(a, me)} me={me} myName={myName} onSave={save} onClose={() => setDlg(null)} />; })()}
  </div>;
}
