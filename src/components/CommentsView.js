// v317 — page Commentaires simplifiée (maquette maquettes-design/v316-commentaires.html validée : « Go, code-la »).
// À gauche les machines (filtres À répondre / Mes PJ / Tous), à droite le fil du PJ choisi avec réactions et réponse.
// Un chef de projet ne voit que ses PJ et les fils où on le cite ; « Tous » = direction et admins (seeAll).
// Plus de Kanban ni de sélection multiple : « Aussi sur d'autres PJ… » ajoute d'autres PJ au message.
// v759 (maquette v759-commentaires.html validée : « Go pour le code ») : cartes à filet, dates en mots, demande lisible sous le message
// (échéance, retard), actions au survol (e-act), pas de rond d'initiales, privé = trait ambré, messages posés en bas, menu « Aussi sur d'autres PJ… ».
import React, { useState, useMemo, useEffect, useRef } from "react";
import { useFitHeight } from "../fitHeight";
import { T, FZ, glassPanel } from "../theme";
import { AF } from "../autoFocusOk";
import { fmt } from "../parsers";
import { getPjMeta, PjPlate } from "../pjMeta";
import { Segmented, Btn, Chip, linkBtn } from "./SharedUI";
import { MentionPicker, MentionTextarea } from "./MentionPicker";
import { useMentions } from "../mentionContext";
import { typedMentions, firstNameOf, lc, nameFromEmail } from "../mentions";
import { Reactions } from "./Reactions";
import { threadsOf, filterThreads, whenWords, waitWords, myDueOf, askLine } from "../commentThreads";
import { askConfirm } from "../confirm";
import { dueDefault } from "../demandes";

const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } };
const dayLabel = iso => {
  const d = new Date(iso); if (isNaN(d)) return "";
  const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0);
  const diff = Math.round((t - x) / 864e5);
  if (diff === 0) return "Aujourd'hui"; if (diff === 1) return "Hier";
  const w = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...(d.getFullYear() !== t.getFullYear() ? { year: "numeric" } : {}) });
  return w.charAt(0).toUpperCase() + w.slice(1);
};
const hm = iso => { const d = new Date(iso); return isNaN(d) ? "" : String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

function useNarrow(q = "(max-width: 760px)") {
  const [n, setN] = useState(() => { try { return window.matchMedia(q).matches; } catch (e) { return false; } });
  useEffect(() => { let m; try { m = window.matchMedia(q); } catch (e) { return undefined; } const f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]);
  return n;
}

export function CommentsView({ data, comments, addComment, addCommentMulti, deleteComment, pinOk, seeAll, myPjs, openPj, authorName }) {
  const mctx = useMentions(), me = mctx.me;
  const narrow = useNarrow();
  const [fitRef, fitH] = useFitHeight({ min: 420 }); // v669
  const seenKey = "enogia_cmt_seen_" + lc(me);
  const [lastSeen, setLastSeen] = useState(() => { try { return JSON.parse(ls(seenKey, "{}")) || {}; } catch (e) { return {}; } });
  const [hidePrivate, setHidePrivate] = useState(() => ls("enogia_cmtHidePrivate", "0") === "1");
  const seePrivate = pinOk && !hidePrivate;
  const [filter, setFilterS] = useState(() => ls("enogia_cmt_filter", "mine"));
  const setFilter = f => { setFilterS(f); lsSet("enogia_cmt_filter", f); };
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState(null);
  const [showList, setShowList] = useState(true);

  const pjs = useMemo(() => (data || []).map(r => r.pj), [data]);
  const metaOf = useMemo(() => { const m = {}; (data || []).forEach(r => { m[r.pj] = getPjMeta(r.pj, r); }); return m; }, [data]);
  const threads = useMemo(() => threadsOf({ comments, pjs, me, myName: authorName, myPjs, seeAll, seePrivate, lastSeen }), [comments, pjs, me, authorName, myPjs, seeAll, seePrivate, lastSeen]);
  const eff = filter === "all" && !seeAll ? "mine" : filter;
  const n = { at: filterThreads(threads, "at").length, mine: filterThreads(threads, "mine").length, all: threads.length };
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    let l = filterThreads(threads, eff);
    if (q) l = l.filter(t => t.pj.toLowerCase().includes(q) || String((metaOf[t.pj] || {}).nomProjet || "").toLowerCase().includes(q) || (t.last && String(t.last.text || "").toLowerCase().includes(q)));
    return l;
  }, [threads, eff, search, metaOf]);
  const withMsg = shown.filter(t => t.count > 0), noMsg = shown.filter(t => !t.count);
  useEffect(() => { if (!narrow && shown.length && !shown.some(t => t.pj === sel)) setSel((withMsg[0] || shown[0]).pj); }, [shown, withMsg, sel, narrow]);

  // Fil ouvert = lu (sur ce poste)
  const cur = threads.find(t => t.pj === sel);
  const curLast = cur && cur.last && cur.last.date;
  useEffect(() => {
    if (!sel) return;
    setLastSeen(prev => { const next = { ...prev, [sel]: new Date().toISOString() }; lsSet(seenKey, JSON.stringify(next)); return next; });
  }, [sel, curLast, seenKey]);

  const pick = pj => { setSel(pj); if (narrow) setShowList(false); };
  const card = { background: T.card, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" };
  const listCol = (<section aria-label="Machines" style={{ ...card, display: "flex", flexDirection: "column", minHeight: 0, }}>
    <div style={{ padding: "12px 14px 8px", display: "flex", flexDirection: "column", gap: 8 }}>
      <Segmented label="Filtrer les fils" value={eff} onChange={setFilter} options={[
        ["at", <span key="a">À répondre <Count n={n.at} bad /></span>],
        ["mine", <span key="m">Mes PJ <Count n={n.mine} /></span>],
        ...(seeAll ? [["all", <span key="t">Tous <Count n={n.all} /></span>]] : [])]} />
      <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={narrow ? "Rechercher" : "Rechercher un PJ, un client, un texte"} aria-label="Rechercher un fil"
        style={{ width: "100%", boxSizing: "border-box", minHeight: narrow ? 40 : 34, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font }} />
    </div>
    <div style={{ overflowY: "auto", flex: 1 }}>
      {withMsg.map(t => { const m = metaOf[t.pj] || {}, on = t.pj === sel;
        const w = t.atMe > 0 ? waitWords(myDueOf((comments || {})[t.pj], me)) : null;
        return <button key={t.pj} type="button" onClick={() => pick(t.pj)} aria-current={on ? "true" : undefined} className="e-hov" data-on={on ? "1" : "0"}
          style={{ position: "relative", display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: "3px 8px", alignItems: "baseline", width: "100%", textAlign: "left", padding: "11px 14px", border: "none", borderTop: "1px solid " + T.line, borderRadius: 0, background: on ? T.surfaceAlt : "transparent", cursor: "pointer", fontFamily: T.font, color: T.ink900, "--e-hov-bg": T.surface }}>
          {on && <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 10, bottom: 10, width: 3, borderRadius: "0 2px 2px 0", background: T.ink900 }} />}
          <PjPlate pj={t.pj} />
          <span style={{ fontSize: FZ.sm, fontWeight: t.newN ? 600 : 500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.nomProjet || ""}</span>
          <span style={{ fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{t.last ? whenWords(t.last.date) : ""}</span>
          <span style={{ gridColumn: "1 / -1", fontSize: FZ.xs, color: T.ink500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.last ? <><span style={{ color: T.ink700, fontWeight: 500 }}>{t.last.author || "—"}</span> : {t.last.text}</> : ""}</span>
          {(w || t.newN > 0 || (t.priv && seePrivate)) && <span style={{ gridColumn: "1 / -1", display: "flex", gap: 12, flexWrap: "wrap", fontSize: FZ.xs }}>
            {w && <span style={{ color: w.late ? T.red600 : T.violet600, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>{w.late && <Losange />}{w.text}</span>}
            {t.newN > 0 && <span style={{ color: T.ink900, fontWeight: 600 }}>{t.newN} nouveau{t.newN > 1 ? "x" : ""}</span>}
            {t.priv && seePrivate && <span style={{ color: T.amber600 }}>privé</span>}
          </span>}
        </button>; })}
      {noMsg.length > 0 && <div style={{ padding: "11px 14px", borderTop: withMsg.length ? "1px solid " + T.line : "none", fontSize: FZ.xs, color: T.ink500, lineHeight: 1.9 }}>
        Sans commentaire : {noMsg.map((t, i) => <React.Fragment key={t.pj}>{i > 0 && ", "}<button type="button" onClick={() => pick(t.pj)} aria-current={t.pj === sel ? "true" : undefined} title={(metaOf[t.pj] || {}).nomProjet || ""} style={{ ...linkBtn(), fontSize: FZ.xs, color: t.pj === sel ? T.ink900 : T.ink700, fontWeight: t.pj === sel ? 600 : 500 }}>{t.pj}</button></React.Fragment>)}
      </div>}
      {!shown.length && <div role="status" style={{ padding: 16, fontSize: FZ.sm, color: T.ink500 }}>
        {eff === "at" ? "Personne ne vous attend : aucune demande ouverte." : search ? "Aucun fil ne correspond à la recherche." : "Aucune machine à afficher."}</div>}
    </div>
  </section>);

  const thread = sel ? <Thread key={sel} pj={sel} meta={metaOf[sel] || {}} metaOf={metaOf} list={(comments || {})[sel] || []} seePrivate={seePrivate} pinOk={pinOk}
    data={data} myPjs={myPjs} seeAll={seeAll} authorName={authorName} addComment={addComment} addCommentMulti={addCommentMulti} deleteComment={deleteComment}
    openPj={openPj} narrow={narrow} onBack={narrow ? () => setShowList(true) : null} card={card} /> :
    <div style={{ ...card, display: "grid", placeItems: "center", color: T.ink500, fontSize: FZ.sm, padding: 24 }}>Choisissez une machine.</div>;

  return (<div style={{ fontFamily: T.font, display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      {!narrow && <span style={{ fontSize: FZ.sm, color: T.ink500 }}>{seeAll ? "Toutes les machines, et en premier les fils où l'on vous attend" : "Vos PJ et les fils où l'on vous cite"}</span>}
      {pinOk && <span style={{ marginLeft: "auto" }}><Chip toggle on={hidePrivate} onClick={() => { const v = !hidePrivate; setHidePrivate(v); lsSet("enogia_cmtHidePrivate", v ? "1" : "0"); }} title="Pour un partage d'écran">Masquer les privés</Chip></span>}
    </div>
    {narrow ? (showList || !sel ? listCol : <div ref={fitRef} style={{ display: "flex", flexDirection: "column", height: fitH || 560 }}>{thread}</div>) :
      <div ref={fitRef} style={{ display: "grid", gridTemplateColumns: "minmax(260px, 340px) minmax(0, 1fr)", gap: 14, height: fitH || "calc(100dvh - 210px)" }}>{listCol}{thread}</div>}
  </div>);
}

function Count({ n, bad }) {
  return <span style={{ marginLeft: 4, fontVariantNumeric: "tabular-nums", color: bad && n ? T.red600 : T.ink500, fontWeight: bad && n ? 600 : undefined }}>{n}</span>;
}
function Losange() { return <span aria-hidden="true" style={{ display: "inline-block", width: 6, height: 6, background: "currentColor", transform: "rotate(45deg)", flex: "none" }} />; }

// « Aussi sur d'autres PJ… » : petit menu au-dessus du lien (mes PJ ; les machines du même projet en tête), sans « tout sélectionner »
function AlsoMenu({ pj, rows, metaOf, value, onChange, onClose, anchor }) {
  const box = useRef(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const h = e => { if (box.current && !box.current.contains(e.target) && !(anchor.current && anchor.current.contains(e.target))) onClose(); };
    const k = e => { if (e.key === "Escape") { onClose(); if (anchor.current) anchor.current.focus(); } };
    document.addEventListener("pointerdown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", h); document.removeEventListener("keydown", k); };
  }, [onClose, anchor]);
  const base = pj.split("-")[0];
  const list = useMemo(() => {
    const l = rows.filter(r => r.pj !== pj).map(r => ({ pj: r.pj, sib: r.pj.split("-")[0] === base, nm: (metaOf[r.pj] || {}).nomProjet || "" }));
    l.sort((a, b) => (b.sib - a.sib) || a.pj.localeCompare(b.pj, "fr", { numeric: true }));
    const s = q.trim().toLowerCase();
    return s ? l.filter(x => x.pj.toLowerCase().includes(s) || x.nm.toLowerCase().includes(s)) : l;
  }, [rows, pj, base, metaOf, q]);
  const toggle = p => { const n = new Set(value); if (n.has(p)) n.delete(p); else n.add(p); onChange(n); };
  return (<div ref={box} role="dialog" aria-label="Envoyer aussi ce message sur" style={{ position: "absolute", left: 0, bottom: "calc(100% + 6px)", zIndex: 40, width: 360, maxWidth: "calc(100vw - 32px)", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: "12px 14px", fontFamily: T.font }}>
    <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginBottom: 8 }}>Envoyer aussi ce message sur</div>
    {rows.length > 8 && <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un PJ" aria-label="Rechercher un PJ" autoFocus={AF}
      style={{ width: "100%", boxSizing: "border-box", minHeight: 32, padding: "0 10px", marginBottom: 6, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font }} />}
    <div style={{ maxHeight: 240, overflowY: "auto" }}>
      {list.map((x, i) => <label key={x.pj} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 2px", borderTop: i ? "1px solid " + T.line : "none", cursor: "pointer", fontSize: FZ.xs, color: T.ink500, minHeight: 36 }}>
        <input type="checkbox" checked={value.has(x.pj)} onChange={() => toggle(x.pj)} style={{ width: 16, height: 16, accentColor: T.ink900, margin: 0 }} />
        <PjPlate pj={x.pj} /><span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.nm}{x.sib ? " · même projet" : ""}</span>
      </label>)}
      {!list.length && <div style={{ fontSize: FZ.xs, color: T.ink500, padding: "6px 0" }}>Aucun autre PJ.</div>}
    </div>
    <div style={{ marginTop: 8, fontSize: FZ.xs, color: T.ink500 }}>Vos PJ, celles du même projet en tête</div>
  </div>);
}

function Thread({ pj, meta, metaOf, list, seePrivate, pinOk, data, myPjs, seeAll, authorName, addComment, addCommentMulti, deleteComment, openPj, narrow, onBack, card }) {
  const mctx = useMentions();
  const [text, setText] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [sendTo, setSendTo] = useState(new Set());
  const [alsoOpen, setAlsoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null), alsoRef = useRef(null);
  const items = useMemo(() => list.map((c, idx) => ({ c, idx })).filter(x => x.c && (seePrivate || !x.c.private)).sort((a, b) => String(a.c.date || "").localeCompare(String(b.c.date || ""))), [list, seePrivate]);
  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: "end" }); }, [items.length]);
  const chef = (meta.chefProjet || "").trim();
  const others = [...sendTo].filter(p => p !== pj);
  const nameOf = e => ((mctx.options || []).find(o => lc(o.email) === lc(e)) || {}).name || nameFromEmail(e);
  const pickData = useMemo(() => { if (seeAll) return data || []; const s = new Set(myPjs || []); return (data || []).filter(r => s.has(r.pj)); }, [data, myPjs, seeAll]);

  const [due, setDue] = useState(dueDefault); // v440 : échéance de la demande ("" = simple mention)
  const send = async () => {
    if (!text.trim() || !authorName || busy) return;
    setBusy(true);
    const tagged = typedMentions(text, mctx.options).map(o => o.email);
    const ask = tagged.length && due ? { to: tagged, due } : null;
    const ok = others.length ? await addCommentMulti([pj, ...others], authorName, text, null, isPrivate, tagged, ask) : await addComment(pj, authorName, text, null, isPrivate, tagged, ask);
    setBusy(false);
    if (ok) { setText(""); setIsPrivate(false); setSendTo(new Set()); setAlsoOpen(false); setDue(dueDefault()); }
  };
  const reply = c => {
    const o = (mctx.options || []).find(x => lc(x.name) === lc(c.author));
    const tag = o ? "@" + firstNameOf(o) + " " : "";
    setText(t => (t.startsWith(tag) ? t : tag + t));
    setTimeout(() => { const el = document.querySelector("#enogia-cmt-compose textarea"); if (el) el.focus(); }, 0);
  };
  const del = async idx => { if (await askConfirm({ title: "Supprimer ce commentaire ?", message: "Il disparaît pour tout le monde.", confirmLabel: "Supprimer", danger: true })) deleteComment(pj, idx); };
  const act = { minHeight: 26, padding: "0 4px", border: "none", background: "transparent", color: T.ink500, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font };
  const sendBtn = <Btn v="pri" size={narrow ? "md" : "sm"} disabled={!text.trim() || !authorName || busy} title={!authorName ? "Connectez-vous pour écrire" : !text.trim() ? "Écrivez d'abord un message" : undefined} onClick={send}>Envoyer</Btn>;
  const area = <MentionTextarea value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
    placeholder={narrow ? "Écrire… @ pour citer" : "Écrire un commentaire… @ pour citer quelqu'un (Entrée pour envoyer)"} aria-label={"Nouveau commentaire sur " + pj} rows={narrow ? 1 : 2} maxLength={1000}
    style={{ width: "100%", boxSizing: "border-box", padding: "9px 11px", minHeight: narrow ? 44 : undefined, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, resize: "vertical", lineHeight: 1.5 }} />;

  let lastDay = "";
  return (<section aria-label={"Fil de " + pj} style={{ ...card, display: "flex", flexDirection: "column", flex: narrow ? 1 : undefined, minHeight: 0, overflow: "visible" }}>
    <header style={{ display: "flex", alignItems: "center", gap: 10, padding: narrow ? "8px 12px" : "12px 18px", borderBottom: "1px solid " + T.line, minWidth: 0 }}>
      {onBack && <button type="button" onClick={onBack} aria-label="Retour à la liste" style={{ border: "none", background: "transparent", color: T.ink700, fontSize: FZ.lg, minWidth: 32, minHeight: 36, cursor: "pointer", padding: 0 }}>‹</button>}
      <PjPlate pj={pj} />
      <h2 style={{ margin: 0, fontSize: narrow ? FZ.md : FZ.lg, fontWeight: 500, fontFamily: T.fontDisplay, color: T.ink900, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{meta.nomProjet || pj}</h2>
      {chef && !narrow && <span style={{ fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap" }}>CdP {chef}</span>}
      <span style={{ flex: 1 }} />
      {openPj && <button type="button" onClick={() => openPj(pj)} style={{ ...linkBtn(), whiteSpace: "nowrap" }}>{narrow ? "Fiche" : "Ouvrir la fiche"}</button>}
    </header>
    <div style={{ flex: 1, overflowY: "auto", padding: narrow ? "8px 12px 10px" : "10px 18px 14px", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ marginTop: "auto" }} />
      {!items.length && <div role="status" style={{ color: T.ink500, fontSize: FZ.sm, padding: "24px 0", textAlign: "center" }}>Pas encore de commentaire sur {pj}. Écrivez le premier ci-dessous ; @ pour citer quelqu'un.</div>}
      {items.map(({ c, idx }) => {
        const d = dayLabel(c.date), sep = d !== lastDay; lastDay = d;
        const grp = Array.isArray(c.groupPjs) ? c.groupPjs.filter(p => p !== pj) : [];
        const al = askLine(c, nameOf);
        const alInk = al ? (al.tone === "late" ? T.red600 : al.tone === "done" ? T.ink500 : T.violet600) : null;
        return <React.Fragment key={idx}>
          {sep && <div role="separator" aria-label={d} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: FZ.xs, color: T.ink500, margin: "10px 0 4px" }}>
            <span aria-hidden="true" style={{ flex: 1, height: 1, background: T.line }} />{d}<span aria-hidden="true" style={{ flex: 1, height: 1, background: T.line }} /></div>}
          <article className="e-act-scope e-hov" style={{ position: "relative", padding: "8px 10px 6px 12px", margin: narrow ? 0 : "0 -10px 0 -12px", borderRadius: 8, maxWidth: 800, "--e-hov-bg": T.surface }}>
            {c.private && <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 8, bottom: 8, width: 3, borderRadius: 2, background: T.amber500 }} />}
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{c.author || "—"}</b>
              <span style={{ fontSize: FZ.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{hm(c.date)}</span>
              {c.private && <span style={{ fontSize: FZ.xs, color: T.amber600, fontWeight: 500 }}>privé</span>}
              {grp.length > 0 && <span title={"Aussi envoyé à " + grp.join(", ")} style={{ fontSize: FZ.xs, color: T.ink500 }}>aussi sur {grp.length > 2 ? grp.slice(0, 2).join(", ") + " +" + (grp.length - 2) : grp.join(", ")}</span>}
            </div>
            <div data-no-i18n="1" style={{ fontSize: FZ.sm, color: T.ink900, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginTop: 2, maxWidth: "72ch" }}>{c.text}</div>
            {c.linkedDate && <div style={{ marginTop: 4, fontSize: FZ.xs, color: T.ink500 }}>Lié au {fmt(new Date(c.linkedDate))}</div>}
            {al && <div style={{ marginTop: 6, fontSize: FZ.xs, fontWeight: al.tone === "done" ? 500 : 600, color: alInk, display: "flex", alignItems: "center", gap: 7 }}>{al.tone === "late" && <Losange />}{al.text}</div>}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 2 }}>
              <Reactions c={c} pj={pj} idx={idx} />
              <button type="button" onClick={() => reply(c)} className="e-act e-hov-ink" style={{ ...act, marginTop: 6, "--e-hov-ink": T.ink900 }}>Répondre</button>
              {pinOk && <button type="button" onClick={() => del(idx)} className="e-act" style={{ ...act, marginTop: 6, color: T.red600 }}>Supprimer</button>}
            </div>
          </article>
        </React.Fragment>; })}
      <div ref={endRef} />
    </div>
    <div id="enogia-cmt-compose" style={{ borderTop: "1px solid " + T.line, padding: narrow ? "10px 12px 12px" : "12px 18px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
      {narrow ? <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}><div style={{ flex: 1, minWidth: 0 }}>{area}</div>{sendBtn}</div> : area}
      <MentionPicker text={text} pjs={[pj, ...others]} due={due} onDue={setDue} />
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", position: "relative" }}>
        {pinOk && <Chip toggle on={isPrivate} onClick={() => setIsPrivate(v => !v)} title="Visible par la direction et les admins seulement">Privé</Chip>}
        <span style={{ position: "relative" }}>
          <button ref={alsoRef} type="button" aria-expanded={alsoOpen} aria-haspopup="dialog" onClick={() => setAlsoOpen(v => !v)} style={{ ...linkBtn(), fontSize: FZ.xs }}>Aussi sur d'autres PJ…</button>
          {alsoOpen && <AlsoMenu pj={pj} rows={pickData} metaOf={metaOf} value={sendTo} onChange={setSendTo} onClose={() => setAlsoOpen(false)} anchor={alsoRef} />}
        </span>
        {others.length > 0 && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500 }}>aussi sur {others.map(p => <span key={p} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}><PjPlate pj={p} />
          <button type="button" aria-label={"Retirer " + p} onClick={() => { const s = new Set(sendTo); s.delete(p); setSendTo(s); }} style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minWidth: 24, minHeight: 24, fontSize: FZ.sm, padding: 0 }}>×</button></span>)}</span>}
        <span style={{ flex: 1 }} />
        {!authorName && <span style={{ fontSize: FZ.xs, color: T.red600 }}>Connectez-vous pour écrire</span>}
        {!narrow && sendBtn}
      </div>
    </div>
  </section>);
}
