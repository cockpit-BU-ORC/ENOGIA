// v315 (revue frontend, point 6) : « À traiter », une boîte par personne ; v324 : affichée seulement dans le pop-up de la cloche.
// v365 (maquette v364-cloche.html, piste B choisie) : fil par jour — demandes à valider en tête, puis mentions, affectations aux tests,
// projets modifiés et vidéo groupés par jour. v442 (demandé : « quand j'ai vu une notification elle doit disparaître ») : sur chaque ligne,
// « Vu » (sort du fil, section « Vues » repliée) et « Plus tard » (revient le lendemain à 8 h) ; plus de « Traité » ni de « Masquer » ;
// au doigt, glisser à droite = Vu, à gauche = Plus tard. Les réactions émojis restent. Modèle : src/bellFeed.js.
import React, { useRef, useState } from "react";
import { T, FZF as FZ, btn } from "../theme";
import { getPjMeta } from "../pjMeta";
import { dateWords } from "../dateWords";
import { whenWords } from "../commentThreads";
import { gcalUrl } from "../gcal";
import { splitActions, buildFeed, dayLabel } from "../bellFeed";
import { isResolvedFor } from "../mentions";
import { Pill, Btn, PjPlate, EmptyState, NavIcon, notify, IconBtn, Segmented, linkBtn } from "./SharedUI";
import { Reactions } from "./Reactions";
import { checkOn, celebrate } from "../validateFx"; // v720 : animations reprises d’Onboarding RH

const PjBtn = ({ pj, onClick }) => <button type="button" onClick={onClick} aria-label={"Ouvrir la fiche de " + pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", flexShrink: 0 }}><PjPlate pj={pj} /></button>;
const SWIPE = 80;
// v782 : une période en mots (« 24 → 28 nov. », « 30 nov. → 4 déc. ») et l'heure d'une notification (« il y a 1 h », puis « hier », « lun. »…)
export const spanWords = (from, to) => { const a = dateWords(from, ""), b = to && to !== from ? dateWords(to, "") : "";
  if (!b) return a; return from.slice(0, 7) === to.slice(0, 7) ? String(Number(from.slice(8, 10))) + " → " + b : a + " → " + b; };
export const whenNotif = (iso, now = Date.now()) => { const m = Math.round((now - new Date(iso).getTime()) / 60000);
  if (!(m >= 0)) return whenWords(iso, now); if (m < 1) return "à l'instant"; if (m < 60) return "il y a " + m + " min";
  if (m < 60 * 12 && new Date(iso).toDateString() === new Date(now).toDateString()) return "il y a " + Math.round(m / 60) + " h"; return whenWords(iso, now); };

const STILL = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const initials = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase();

// ligne du fil : pastille à gauche, contenu, heure à droite (remplacée par les actions au survol) ; au doigt, glisser à droite = Vu,
// à gauche = Plus tard, suivi 1:1 puis retour ; `gone` : la ligne glisse dehors avant de disparaître
function FeedRow({ item, seen, lead, when, children, acts, onSwipe, gone, late }) {
  const [dx, setDx] = useState(0), st = useRef(null);
  const down = e => { if (e.pointerType !== "touch" || !onSwipe) return; st.current = { x: e.clientX, y: e.clientY, on: false }; };
  const move = e => { const s = st.current; if (!s) return; const x = e.clientX - s.x, y = e.clientY - s.y;
    if (!s.on) { if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { st.current = null; return; } if (Math.abs(x) < 10) return; s.on = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { /* rien */ } }
    setDx(x); };
  const up = () => { const s = st.current; st.current = null; if (s && s.on && Math.abs(dx) >= SWIPE) onSwipe(dx > 0 ? "seen" : "later"); setDx(0); };
  const hint = dx > 20 ? { bg: T.emerald100, ink: T.emerald600, t: "Vu", side: "flex-start" } : dx < -20 ? { bg: T.amber100, ink: T.amber600, t: "Plus tard", side: "flex-end" } : null;
  return <div style={{ position: "relative", overflow: "hidden" }}>
    {hint && <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: hint.bg, color: hint.ink, display: "flex", alignItems: "center", justifyContent: hint.side, padding: "0 16px", fontSize: FZ.sm, fontWeight: 600 }}>{hint.t}</div>}
    <div className="e-bell-row e-hov" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-key={item.key}
      style={{ position: "relative", display: "grid", gridTemplateColumns: "28px minmax(0,1fr) auto", gap: 10, padding: "9px 14px 9px 16px", touchAction: "pan-y", "--e-hov-bg": T.surface,
        transform: gone ? "translateX(32px)" : dx ? "translateX(" + dx + "px)" : "none", opacity: gone ? 0 : 1, transition: dx ? "none" : "transform var(--e-dur-in) var(--e-ease), opacity var(--e-dur-in) ease" }}>
      {/* v782 (maquette v782) : plus de rond teinté ; point « non lu » à l'encre, losange rouge seulement pour un retard (V736) */}
      <span style={{ position: "relative", width: 28, height: 28, opacity: seen ? 0.6 : 1 }}>{lead}{!seen && (late ? <span aria-hidden="true" style={{ position: "absolute", left: -15, top: 8, display: "inline-flex", color: T.red600 }}><NavIcon name="clock" size={12} /></span> : <span aria-hidden="true" style={{ position: "absolute", left: -11, top: 11, width: 6, height: 6, borderRadius: 999, background: T.ink900 }} />)}</span>
      <div style={{ minWidth: 0, opacity: seen ? 0.6 : 1 }}>{children}</div>
      {/* v782 : heure puis ✓ ⏱ dans une colonne à droite, sans pastille à ombre posée sur le texte */}
      <div className="e-bell-side" style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, minWidth: acts ? 60 : 0 }}>
        {when ? <span className="e-bell-when" style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap", paddingTop: 2 }}>{when}</span> : null}
        {acts && <div className="e-bell-acts" style={{ display: "flex", gap: 2 }}>{acts}</div>}
      </div>
    </div>
  </div>;
}

export function InboxPage({ me, comments, data, resolveComment, canSeePrivate, onOpen, actions, assignments, onOpenTests, video, onOpenVideo, pjChanges, onOpenChanges, bell }) {
  const local = (bell && bell.local) || {}, setMark = (bell && bell.mark) || (() => {});
  const [showLater, setShowLater] = useState(false);
  const f = buildFeed({ comments, me, canSeePrivate, assignments, pjChanges, video, local });
  // v380 : demandes à valider avec Vu / Masquer / Plus tard (sur ce poste ; une demande dont le contenu change revient)
  const AS = splitActions(actions, local), acts = [...AS.open, ...AS.seen], nAct = AS.open.reduce((a, x) => a + (x.n || 1), 0), hidden = [...AS.later, ...AS.done];
  const [showHidden, setShowHidden] = useState(false);
  const markA = (a, s) => setMark(a.key, s);
  const nameOf = pj => { const r = (data || []).find(x => x.pj === pj); return r ? getPjMeta(pj, r).nomProjet || "" : ""; };
  const rowOf = pj => (data || []).find(x => x.pj === pj) || {};
  // Vu / Traité d'une mention : enregistrés sur le commentaire (visibles de tous) ; le reste et « Plus tard » : sur ce poste
  const mark = (x, s) => {
    if (x.kind === "mention" && s !== "later" && x.s !== "later" && resolveComment) {
      if (s === "seen") resolveComment(x.pj, x.idx, me, true, "seen");
      else if (s === null) resolveComment(x.pj, x.idx, me, false, isResolvedFor(x.c, me) ? "resolved" : "seen");
      if (local[x.key]) setMark(x.key, null);
      return;
    }
    setMark(x.key, s);
  };
  const seenUndo = x => { mark(x, "seen"); notify("Notification vue" + (x.pj ? " : " + x.pj : ""), "ok", { label: "Annuler", onClick: () => mark({ ...x, s: "done" }, null) }); }; // v451 : « Annuler » dans le message
  const allSeen = () => f.feed.filter(x => x.s === "new").forEach(x => mark(x, "seen"));
  // v477 (demandé : « change-moi ces notifications avec la cloche, fais un truc plus 2026 ») : un seul fil — ce qui attend une action
  // en tête, puis les jours ; une pastille par nature (initiales de l'auteur, icône du métier), l'heure à droite, deux actions en
  // icônes au survol, des filtres en haut ; une ligne vue glisse dehors avant de disparaître.
  const [flt, setFlt] = useState("all"), [gone, setGone] = useState(() => new Set()), [openK, setOpenK] = useState(null), [showAll, setShowAll] = useState(false);
  const out = (key, fn) => { if (STILL) { fn(); return; } setGone(g => new Set(g).add(key)); setTimeout(() => { fn(); setGone(g => { const n = new Set(g); n.delete(key); return n; }); }, 200); };
  const quick = (onSeen, onLater, name) => <><IconBtn icon="check" size={28} label={"Vu : " + name} title="Vu : retire la notification" onClick={e => { checkOn(e.currentTarget); onSeen(e); }} style={{ color: T.ink500 }} /><IconBtn icon="clock" size={28} label={"Plus tard : " + name} title="Plus tard : revient demain à 8 h" onClick={onLater} style={{ color: T.ink500 }} /></>;
  const actsOf = x => quick(() => { if (acts.length === 1 && acts[0].key === x.key) celebrate({ title: "Cloche à jour", sub: "Plus rien à voir" }); out(x.key, () => seenUndo(x)); }, () => out(x.key, () => mark(x, "later")), x.pj || "vidéo");
  // v782 : icône seule en gris (règle V726, plus de rond teinté) ; une personne garde ses initiales dans un rond à filet
  const lead = inner => <span aria-hidden="true" style={{ width: 28, height: 28, display: "inline-grid", placeItems: "center", color: T.ink500 }}>{inner}</span>;
  const ini = n => <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: 999, border: "1px solid " + T.line, color: T.ink700, display: "inline-grid", placeItems: "center", fontSize: 12, fontWeight: 600, fontFamily: T.font, boxSizing: "border-box" }}>{initials(n)}</span>;
  const leadOf = x => x.kind === "mention" ? ini(x.c.author) : x.kind === "assign" ? lead(<NavIcon name="navTests" size={18} />)
    : x.kind === "change" ? lead(<NavIcon name="navPlanning" size={18} />) : lead(<NavIcon name="play" size={16} />);
  // v782 : « @Nom » en violet (V727) dans l'aperçu d'une mention
  const withAt = t => String(t || "").split(/(@[\p{L}][\p{L}\-']*)/u).map((p, i) => i % 2 ? <span key={i} style={{ color: T.violet600, fontWeight: 500 }}>{p}</span> : p);
  // v479 (« quand j'ouvre il y a beaucoup trop d'info ») : une ligne par notification ; un clic sur la phrase déplie le détail
  const tog = k => setOpenK(o => o === k ? null : k);
  const head = (pj, who, tab, k) => <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }} className="e-bell-head">
    <button type="button" onClick={() => tog(k)} aria-expanded={openK === k} title={openK === k ? "Replier" : "Voir le détail"} style={{ border: "none", background: "transparent", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, color: T.ink700, minWidth: 0, minHeight: 24 }}>{who}</button>{pj && <PjBtn pj={pj} onClick={() => onOpen(pj, tab)} />}</div>;
  const strong = t => <b style={{ color: T.ink900, fontWeight: 600 }}>{t}</b>;
  const one = { fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", margin: "2px 0 0", paddingRight: 8 };
  const body = x => { const op = openK === x.key;
    if (x.kind === "mention") { const c = x.c; return <>
      {head(x.pj, <>{strong(c.author || "Un collègue")} vous cite</>, "comments", x.key)}
      {!op ? <div data-no-i18n="1" style={one}>{withAt(String(c.text || "").replace(/\s+/g, " "))}</div> : <>
        <div data-no-i18n="1" style={{ fontSize: FZ.sm, color: T.ink900, whiteSpace: "pre-wrap", lineHeight: 1.4, margin: "4px 0 8px" }}>{c.text}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}><Btn size="sm" onClick={() => onOpen(x.pj, "comments")}>Répondre</Btn><Reactions c={c} pj={x.pj} idx={x.idx} /></div></>}</>; }
    if (x.kind === "assign") { const a = x.a, r = rowOf(a.pj), from = a.from || String(r.tests || "").slice(0, 10), to = a.to || String(r.testsFin || r.tests || "").slice(0, 10);
      const when = from ? spanWords(from, to) : "période à fixer"; // v782 : en mots (« 24 → 28 nov. »)
      return <>{head(a.pj, strong("Vous êtes affecté aux tests"), "resume", x.key)}
        {!op ? <div style={one}>{when}{a.by ? " · par " + a.by : ""}</div>
          : <div style={{ fontSize: FZ.sm, color: T.ink700, margin: "4px 0 0", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>{r.gamme ? r.gamme + " · " : ""}{when}{a.by ? " · par " + a.by : ""}
            {onOpenTests && <button type="button" onClick={() => onOpenTests(a.pj)} style={linkBtn()}>Ouvrir dans Tests</button>}
            {from && <a href={gcalUrl({ title: "Tests FAT " + a.pj + (r.gamme ? " · " + r.gamme : ""), from, to, details: "Tests FAT de la machine " + a.pj + "." })} target="_blank" rel="noopener noreferrer" style={{ fontSize: FZ.xs, fontWeight: 500, color: T.accentInk }}>Ajouter à mon agenda</a>}</div>}</>; }
    if (x.kind === "change") { const c = x.ch, what = c.isNew ? "nouveau projet" : c.delta > 0 ? "départ repoussé de " + c.delta + " j" : c.delta < 0 ? "départ avancé de " + Math.abs(c.delta) + " j" : "dates modifiées";
      return <>{head(c.pj, strong("Planning modifié"), "resume", x.key)}
        <div style={{ ...one, color: c.delta > 0 ? T.red600 : T.ink500 }}>{what}{c.nom || nameOf(c.pj) ? " · " + (c.nom || nameOf(c.pj)) : ""}</div></>; }
    const v = x.video; return <>{head(null, strong(v.title || "Le tour du Cockpit en vidéo"), null, x.key)}
      {!op ? <div style={one}>Vidéo de présentation</div> : <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4, fontSize: FZ.xs, color: T.ink500, flexWrap: "wrap" }}>Disponible jusqu'au {v.until ? new Date(v.until + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "…"}<Btn size="sm" onClick={onOpenVideo}>Regarder</Btn></div>}</>;
  };
  const isTodo = x => x.kind === "mention" || x.kind === "assign";
  const feed = f.feed.filter(x => flt === "all" || (flt === "todo") === isTodo(x)), showActs = flt !== "info";
  const nTodo = nAct + f.feed.filter(isTodo).length, nInfo = f.feed.filter(x => !isTodo(x)).length, nNew = f.feed.length;
  const lab = t => <div style={{ padding: "10px 14px 4px", fontSize: 12, fontWeight: 500, color: T.ink500 }}>{t}</div>;
  const empty = (showActs ? acts.length : 0) + feed.length === 0;
  let lastDay = "";
  return <div className="e-bell-feed" style={{ display: "flex", flexDirection: "column" }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "14px 14px 8px" }}>
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: FZ.lg || FZ.md, fontWeight: 600, color: T.ink900, fontFamily: T.fontDisplay }}>Notifications</div>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{nTodo ? nTodo + " attend" + (nTodo > 1 ? "ent" : "") + " une action de votre part" : "Rien n'attend d'action de votre part"}</div></div>
      {nNew > 0 && <button type="button" onClick={allSeen} style={{ ...linkBtn(), minHeight: 28 }}>Tout marquer vu</button>}
    </div>
    <div style={{ padding: "0 14px 8px" }}><Segmented label="Filtrer les notifications" options={[["all", "Tout · " + (nTodo + nInfo)], ["todo", "À faire · " + nTodo], ["info", "Infos · " + nInfo]]} value={flt} onChange={setFlt} /></div>

    <section aria-label="Notifications" style={{ borderTop: "1px solid " + T.line }}>
      <div className="e-bell-swipe" aria-hidden="true" style={{ justifyContent: "space-between", padding: "6px 14px", fontSize: 12, fontWeight: 500, color: T.ink500 }}><span>← glisser : Plus tard</span><span>glisser : Vu →</span></div>
      {empty && <div style={{ padding: 16 }}><EmptyState compact icon="check" title="Vous êtes à jour" hint="Mentions, affectations aux tests et projets modifiés apparaîtront ici." /></div>}
      {showActs && acts.length > 0 && lab("À valider")}
      {showActs && acts.map(a => <FeedRow key={a.id} item={a} late={!!a.late} gone={gone.has(a.key)} lead={lead(<NavIcon name="warning" size={18} />)}
        acts={quick(() => out(a.key, () => markA(a, "seen")), () => out(a.key, () => markA(a, "later")), a.title)} onSwipe={s => markA(a, s)}>
        <div><button type="button" onClick={() => tog(a.key)} aria-expanded={openK === a.key} title={openK === a.key ? "Replier" : "Voir le détail"} style={{ border: "none", background: "transparent", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, color: T.ink900, minHeight: 24 }}>{a.title}</button>{a.detail && !(openK === a.key && a.lines) && <div style={{ ...(openK === a.key ? { fontSize: FZ.xs, color: T.ink500 } : one), ...(a.late ? { color: T.red600 } : null) }}>{a.detail}</div>}</div>
        {openK === a.key && a.lines && <div style={{ display: "grid", marginTop: 4 }}>{a.lines.map(l => <div key={l.k} style={{ display: "flex", gap: 10, alignItems: "baseline", minHeight: 28, padding: "4px 0", borderTop: "1px solid " + T.line, fontSize: FZ.xs, color: T.ink500 }}><span style={{ fontFamily: T.fontMono, color: T.ink900 }}>{l.k}</span>{l.t}</div>)}</div>}
        {openK === a.key && a.items && a.items.length > 0 && <div style={{ display: "grid", marginTop: 6 }}>
          {/* v782 : une ligne par élément, sans pastille grise ; « Confirmer » à filet au lieu de « ✓ Oui » */}
          {a.items.slice(0, 12).map(x => <div key={x.pj + (x.text || "")} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", minHeight: 32, padding: "4px 0", borderTop: "1px solid " + T.line, fontSize: FZ.xs, color: T.ink700 }}>
            <PjBtn pj={x.pj} onClick={() => onOpen(x.pj, "resume")} />{x.label && <span style={{ color: T.ink500 }}>{x.label}</span>}<span style={x.mono ? { fontFamily: T.fontMono, color: T.ink900 } : null}>{x.text}</span>
            {x.yes && <button type="button" onClick={x.yes.onClick} title={x.yes.title} aria-label={x.yes.title} style={{ ...btn("sec", "sm"), marginLeft: "auto" }}>{x.yes.label}</button>}</div>)}
          {a.items.length > 12 && <span style={{ fontSize: FZ.xs, color: T.ink500, alignSelf: "center" }}>et {a.items.length - 12} autres</span>}
        </div>}
        {openK === a.key && a.cta && <div style={{ marginTop: 8 }}><Btn v="sec" size="sm" arrow onClick={a.cta.onClick}>{a.cta.label}</Btn></div> /* v782 : plus de bouton plein dans le fil */}
      </FeedRow>)}
      {(showAll ? feed : feed.slice(0, 6)).map(x => { const d = dayLabel(x.at), sep = d !== lastDay; lastDay = d;
        return <React.Fragment key={x.key}>
          {sep && lab(d)}
          <FeedRow item={x} gone={gone.has(x.key)} lead={leadOf(x)} when={x.at ? whenNotif(x.at) : ""} acts={actsOf(x)} onSwipe={s => mark(x, s)}>{body(x)}</FeedRow>
        </React.Fragment>; })}
      {feed.length > 6 && !showAll && <div style={{ padding: "6px 14px 10px" }}><button type="button" onClick={() => setShowAll(true)} style={linkBtn()}>Afficher les {feed.length - 6} autres</button></div>}
    </section>

    {(f.later.length > 0 || hidden.length > 0 || f.done.length > 0) && <div style={{ borderTop: "1px solid " + T.line, padding: "8px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
      {f.later.length > 0 && <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Pill tone="warn">{f.later.length} reviendra{f.later.length > 1 ? "ont" : ""} demain à 8 h</Pill>
        <button type="button" aria-expanded={showLater} onClick={() => setShowLater(v => !v)} style={linkBtn()}>{showLater ? "Masquer" : "Voir"}</button></div>}
      {showLater && f.later.map(x => <FeedRow key={x.key} item={x} seen lead={leadOf(x)} acts={<button type="button" onClick={() => mark(x, null)} style={{ ...btn("sec", "sm"), minHeight: 28, fontSize: 12 }}>Remettre maintenant</button>}>{body(x)}</FeedRow>)}
      {hidden.length > 0 && <><button type="button" aria-expanded={showHidden} onClick={() => setShowHidden(v => !v)} style={{ ...linkBtn(), alignSelf: "flex-start" }}>{hidden.length} demande{hidden.length > 1 ? "s" : ""} vue{hidden.length > 1 ? "s" : ""} ou reportée{hidden.length > 1 ? "s" : ""} · {showHidden ? "Cacher" : "Afficher"}</button>
        {showHidden && hidden.map(a => <div key={a.key} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: FZ.xs, color: T.ink500 }}>
          <span style={{ flex: "1 1 200px", minWidth: 0 }}>{a.title}{a.s === "later" ? " · revient demain à 8 h" : ""}</span>
          <button type="button" onClick={() => setMark(a.key, null)} style={{ ...btn("sec", "sm"), minHeight: 28, fontSize: 12 }}>Remettre</button></div>)}</>}
      {f.done.length > 0 && <details>
        <summary style={{ cursor: "pointer", padding: "4px 0", fontSize: FZ.xs, fontWeight: 500, color: T.accentInk }}>Vues ({f.done.length})</summary>
        {f.done.map(x => <FeedRow key={x.key} item={x} seen lead={leadOf(x)} acts={x.kind === "mention" && x.c && x.c.reactions && Object.values(x.c.reactions).some(l => (l || []).map(e => String(e).toLowerCase()).includes(String(me).toLowerCase())) ? null
          : <button type="button" onClick={() => mark(x, null)} style={{ ...btn("sec", "sm"), minHeight: 28, fontSize: 12 }}>Remettre</button>}>{body(x)}</FeedRow>)}
      </details>}
    </div>}
    {(pjChanges || []).length > 0 && onOpenChanges && <div style={{ borderTop: "1px solid " + T.line, padding: "8px 14px" }}><button type="button" onClick={onOpenChanges} style={linkBtn()}>Voir le détail des modifications du planning</button></div>}
  </div>;
}
