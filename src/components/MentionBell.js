import React, { useState, useEffect, useMemo, useRef } from "react";
import { T, FZ, glassPanel, inkOn } from "../theme";
import { openMentionsFor, nameFromEmail, isSeenFor } from "../mentions";
import { relTime, getPjMeta } from "../pjMeta";
import { gcalUrl } from "../gcal";
import { NavIcon } from "./SharedUI";
import { Reactions } from "./Reactions";
import { useMentions } from "../mentionContext";
import { buildFeed, markLocal, actionsRed, actionsLate } from "../bellFeed";
import { setFaviconBadge } from "../favicon"; // v525 : pastille de l'icône d'onglet

// v152 — Cloche de l'en-tête : les demandes où l'on est cité (@) et qu'on n'a pas encore marquées « traitées », tous PJ confondus.
// v188 : + les nouvelles affectations aux tests (assignments = [{ pj, at, by, from, to }]), « Vu » les retire, lien Google Agenda.
// v315 (revue, point 6) : avec onGoInbox, la cloche mène à la page « À traiter » (plus de liste déroulante) et compte aussi les demandes à valider (extra).
// v324 (demandé : « quand je clique sur la cloche, le pop-up s'ouvre avec les informations à traiter ; pas de page spécifique ni de message
// « 245 à traiter » à côté de la cloche ») : panel = contenu de « À traiter » (InboxPage popup), fermé quand closeKey change (navigation).
export function MentionBell({ comments, me, data, onOpen, canSeePrivate, assignments, onSeenAssign, onOpenTests, video, onOpenVideo, pjChanges, onSeenPjChanges, onOpenChanges, panel, closeKey, extra = 0, actions }) {
  const mctx = useMentions();
  const [open, setOpen] = useState(false);
  // v365 : marques Vu / Traité / Plus tard propres au poste (bellFeed.js) ; la pastille suit le même calcul que le pop-up
  const lsKey = "enogia_bell_" + String(me || "").toLowerCase();
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(lsKey) || "{}") || {}; } catch (e) { return {}; } };
  const [local, setLocal] = useState(readLocal);
  useEffect(() => { setLocal(readLocal()); }, [lsKey]); // eslint-disable-line react-hooks/exhaustive-deps -- lsKey suffit : readLocal ne lit que lui
  const markKey = (key, st) => setLocal(L => { const n = markLocal(L, key, st); try { localStorage.setItem(lsKey, JSON.stringify(n)); } catch (e) { /* stockage indisponible */ } return n; });
  const feed = useMemo(() => buildFeed({ comments, me, canSeePrivate, assignments, pjChanges, video, local }), [comments, me, canSeePrivate, assignments, pjChanges, video, local, open]); // eslint-disable-line react-hooks/exhaustive-deps -- open force le recalcul à l'ouverture de la cloche
  const items = useMemo(() => openMentionsFor(comments, me).filter(x => canSeePrivate || !x.c.private), [comments, me, canSeePrivate]); // un compte sans accès Manager ne voit jamais un message privé
  useEffect(() => {
    if (!open) return;
    const k = e => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  // v271 (demandé : « la notification n'est pas assez visible », piste C) : « N à traiter » en toutes lettres, la cloche tinte et s'entoure d'un
  // halo quand le compte augmente, et un aperçu de la nouvelle mention sort de la cloche pendant 6 s (même chemin au retour, sans prendre le focus).
  const laterK = new Set(feed.later.map(x => x.key)), unseen = items.filter(x => !isSeenFor(x.c, me) && !laterK.has("m:" + x.pj + ":" + x.idx + ":" + (x.c.date || ""))), seenL = items.filter(x => isSeenFor(x.c, me));
  // v285 (audit croisé, lot B) : le rouge et « à traiter » = ce qui attend une action (cité, affecté aux tests) ;
  // les projets modifiés par le planning sont de l'information : compteur gris, sans tintement
  const asg0 = assignments || [], chg0 = pjChanges || [], red = feed.red + (actions ? actionsRed(actions, local) : (extra || 0)), // v380 : demandes vues, masquées ou reportées hors pastille
    info = feed.info;
  const [ring, setRing] = useState(0), [peek, setPeek] = useState(null);
  const prev = useRef(null), shown = useRef(new Set());
  useEffect(() => {
    if (prev.current !== null && red > prev.current) setRing(k => k + 1);
    if (prev.current === null && red > 0) setRing(k => k + 1);
    prev.current = red;
  }, [red]);
  useEffect(() => {
    const fresh = unseen.find(x => !shown.current.has(x.pj + "-" + x.idx + "-" + x.c.date));
    unseen.forEach(x => shown.current.add(x.pj + "-" + x.idx + "-" + x.c.date));
    if (!fresh || open) return undefined;
    setPeek(fresh); const t = setTimeout(() => setPeek(null), 6000); return () => clearTimeout(t);
  }, [unseen.map(x => x.pj + x.idx + x.c.date).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps -- la clé résume les non-lus ; un nouveau tableau identique ne relance rien
  useEffect(() => { setOpen(false); }, [closeKey]);
  useEffect(() => { if (!open) return undefined; const k = e => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [open]);
  useEffect(() => { setFaviconBadge(me ? red : 0); }, [me, red]); // v525 : le nombre de la cloche sur l'icône de l'onglet
  if (!me) return null;
  const asg = asg0, chg = chg0, n = red;
  // v782 (maquette v782, A1, remplace V564) : pastille à l'encre, rouge seulement si une ligne est en retard
  const late = !!(actions && actionsLate(actions, local)), bdBg = late ? T.redFill : T.ink900, bdInk = late ? T.onFill : inkOn(T.ink900);
  const rowOf = pj => (data || []).find(x => x.pj === pj);
  const nameOf = pj => { const r = (data || []).find(x => x.pj === pj); return r ? getPjMeta(pj, r).nomProjet || "" : ""; };
  return (<div style={{ position: "relative", display: "flex", alignItems: "center", gap: 6 }}>
    <button key={"b" + ring} className={ring ? "enogia-bell-ring" : undefined} onClick={() => { setPeek(null); setOpen(v => !v); }} aria-haspopup="dialog" title={n ? n + " à traiter" + (info ? " · " + info + " mise" + (info > 1 ? "s" : "") + " à jour" : "") : info ? info + " projet" + (info > 1 ? "s" : "") + " modifié" + (info > 1 ? "s" : "") + " par le planning" : "Aucune notification"} aria-label={"Notifications : " + n + " à traiter" + (info ? ", " + info + " mise" + (info > 1 ? "s" : "") + " à jour" : "")} aria-expanded={open}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, padding: 0, border: "none", borderRadius: 999, cursor: "pointer", background: open ? T.surfaceAlt : "transparent", color: T.ink700 }}>
      {/* v240 (demandé : « mettre la notification de la cloche en rouge ») ; v564 (« la pastille doit rester rouge, uniquement la pastille ») : cloche de la couleur du texte,
          pastille toujours en rouge plein (T.redFill, chiffre T.onFill), aussi pour les simples mises à jour et en mode sombre */}
      <NavIcon name="bell" size={20} />
      {n > 0 && <span style={{ position: "absolute", top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 999, background: bdBg, color: bdInk, fontSize:12, fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 4px", fontFamily: T.font }}>{n > 99 ? "99+" : n}</span>}
      {n === 0 && info > 0 && <span style={{ position: "absolute", top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 999, background: bdBg, color: bdInk, fontSize:12, fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 4px", fontFamily: T.font, boxSizing: "border-box" }}>{info > 99 ? "99+" : info}</span>}
    </button>
    {peek && !open && <div role="status" className="enogia-bell-peek" style={{ position: "absolute", right: 0, top: 40, width: 300, zIndex: 9997, background: T.card, border: "1px solid " + T.line, borderRadius: 12, boxShadow: T.shadowLg, padding: "10px 12px", transformOrigin: "top right" }}>
      <div style={{ fontSize: FZ.xs, color: T.ink500 }}><b style={{ color: T.ink900 }}>{peek.c.author || "Un collègue"}</b> vous cite · <span style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.ink900 }}>{peek.pj}</span></div>
      <div data-no-i18n="1" style={{ fontSize: FZ.sm, color: T.ink700, margin: "4px 0 8px", lineHeight: 1.4 }}>« {String(peek.c.text || "").length > 140 ? String(peek.c.text).slice(0, 139) + "…" : peek.c.text} »</div>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" onClick={() => { const p = peek; setPeek(null); onOpen(p.pj, "comments"); }} style={{ border: "1px solid " + T.ink900, background: T.ink900, color: T.card, borderRadius: 8, minHeight: 28, padding: "0 12px", fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>Ouvrir</button>
        <button type="button" onClick={() => { const p = peek; setPeek(null); if (mctx.react) mctx.react(p.pj, p.idx, "👍"); }} style={{ border: "1px solid transparent", background: "transparent", color: T.ink700, borderRadius: 8, minHeight: 28, padding: "0 12px", fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>Bien reçu</button>
        <button type="button" aria-label="Fermer l'aperçu" onClick={() => setPeek(null)} style={{ marginLeft: "auto", border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minWidth: 24, minHeight: 24 }}><NavIcon name="close" size={14} /></button>
      </div>
    </div>}
    {open && panel && <>
      <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 9998 }} />
      <div role="dialog" aria-label="Notifications" className="e-bell-pop enogia-pop-in" style={{ position: "absolute", right: 0, top: 40, width: 460, maxWidth: "calc(100vw - 24px)", maxHeight: "min(78dvh, 720px)", overflowY: "auto", zIndex: 9999, borderRadius: 20, boxShadow: T.shadowLg, transformOrigin: "top right", ...glassPanel() }}>
        {typeof panel === "function" ? panel({ local, mark: markKey }) : React.cloneElement(panel, { bell: { local, mark: markKey } })}
      </div>
    </>}
    {open && !panel && <>
      <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 9998 }} />
      <div role="dialog" aria-label="Notifications" style={{ position: "absolute", right: 0, top: 38, width: 380, maxWidth: "calc(100vw - 24px)", maxHeight: 440, overflowY: "auto", zIndex: 9999, ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: 8 }}>
        <div style={{ padding: "4px 8px 8px", fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{n > 0 ? <>À traiter <span style={{ color: T.red600 }}>({n})</span></> : "Rien à traiter"}{info > 0 && <span style={{ fontWeight: 600, color: T.ink500 }}> · {info} mise{info > 1 ? "s" : ""} à jour</span>}</div>
        {asg.length > 0 && <div style={{ padding: "6px 8px", borderRadius: 8, background: T.surface, marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}><b style={{ fontSize: FZ.xs, color: T.ink900 }}>Vous êtes affecté aux tests</b><button onClick={onSeenAssign} style={{ marginLeft: "auto", border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "2px 9px", minHeight: 24, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>Vu</button></div>
          {asg.map(a => { const r = rowOf(a.pj) || {}, from = a.from || String(r.tests || "").slice(0, 10), to = a.to || String(r.testsFin || r.tests || "").slice(0, 10); return (
            <div key={a.pj + a.at} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "4px 0", borderTop: "1px solid " + T.line }}>
              <button onClick={() => { setOpen(false); onOpenTests && onOpenTests(a.pj); }} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.fontMono, fontWeight: 600, fontSize: FZ.sm, color: T.teal600, minHeight: 24 }}>{a.pj}</button>
              <span style={{ fontSize: FZ.xs, color: T.ink500, flex: 1, minWidth: 0 }}>{r.gamme ? r.gamme + " · " : ""}{from ? from.slice(8, 10) + "/" + from.slice(5, 7) + (to && to !== from ? " → " + to.slice(8, 10) + "/" + to.slice(5, 7) : "") : "période à fixer"}{a.by ? " · par " + a.by : ""}</span>
              {from && <a href={gcalUrl({ title: "Tests FAT " + a.pj + (r.gamme ? " · " + r.gamme : ""), from, to, details: "Tests FAT de la machine " + a.pj + "." })} target="_blank" rel="noopener noreferrer" style={{ fontSize: FZ.xs, fontWeight: 500, color: T.teal600 }}>Ajouter à mon agenda</a>}
            </div>); })}
        </div>}
        {/* v243 (demandé : « la laisser dispo dans l'onglet notification pendant 1 semaine, sans laisser le 1 apparent ») : la vidéo est une information, jamais comptée dans la pastille */}
        {video && <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 8, background: T.surface, marginBottom: 6 }}>
          <NavIcon name="play" size={16} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink900 }}>{video.title || "Le tour du Cockpit en vidéo"}</div><div style={{ fontSize: FZ.xs, color: T.ink500 }}>Disponible jusqu'au {new Date(video.until + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</div></div>
          <button onClick={() => { setOpen(false); onOpenVideo && onOpenVideo(); }} style={{ border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "2px 9px", minHeight: 24, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>Regarder</button>
        </div>}
        {/* v254 : modifications du planning sur les PJ dont je suis chef de projet */}
        {chg.length > 0 && <div style={{ padding: "6px 8px", borderRadius: 8, background: T.surface, marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}><b style={{ fontSize: FZ.xs, color: T.ink900 }}>Vos projets modifiés par le planning</b><button onClick={onSeenPjChanges} style={{ marginLeft: "auto", border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "2px 9px", minHeight: 24, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>Vu</button></div>
          {chg.map(c => <div key={c.pj} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "4px 0", borderTop: "1px solid " + T.line }}>
            <button onClick={() => { setOpen(false); onOpen(c.pj, "resume"); }} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.fontMono, fontWeight: 600, fontSize: FZ.sm, color: T.teal600, minHeight: 24 }}>{c.pj}</button>
            <span style={{ fontSize: FZ.xs, color: T.ink500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.nom || nameOf(c.pj)}</span>
            <span style={{ fontSize: FZ.xs, fontWeight: 500, color: c.isNew ? T.teal600 : c.delta > 0 ? T.red500 : c.delta < 0 ? T.emerald600 : T.ink700, whiteSpace: "nowrap" }}>{c.isNew ? "nouveau" : c.delta > 0 ? "départ +" + c.delta + " j" : c.delta < 0 ? "départ −" + Math.abs(c.delta) + " j" : "dates modifiées"}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink300 }}>{relTime(c.at)}</span>
          </div>)}
          {onOpenChanges && <button onClick={() => { setOpen(false); onOpenChanges(); }} style={{ border: "none", background: "transparent", padding: "4px 0 0", cursor: "pointer", fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, color: T.teal600 }}>Voir le détail des modifications</button>}
        </div>}
        {n === 0 && !info && !seenL.length && <div style={{ padding: "14px 8px", fontSize: FZ.sm, color: T.ink500, textAlign: "center" }}>Rien à traiter pour l'instant.</div>}
        {[...unseen, ...seenL].map(({ pj, idx, c }, k) => { const seen = isSeenFor(c, me); return (<React.Fragment key={pj + "-" + idx}>{seen && k === unseen.length && <div style={{ padding: "8px 8px 2px", fontSize: FZ.xs, fontWeight: 500, color: T.ink500 }}>Vus, pas encore traités ({seenL.length})</div>}<div key={pj + "-" + idx} style={{ padding: "8px", borderRadius: 8, borderTop: "1px solid " + T.surface, display: "flex", flexDirection: "column", gap: 4, opacity: seen ? 0.78 : 1 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => { setOpen(false); onOpen(pj, "comments"); }} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.fontMono, fontWeight: 600, fontSize: FZ.sm, color: T.teal600 }}>{pj}</button>
            <span style={{ fontSize: FZ.xs, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0, flex: 1 }}>{nameOf(pj)}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink300 }}>{relTime(c.date)}</span>
          </div>
          <div style={{ fontSize: FZ.xs, color: T.ink700, whiteSpace: "pre-wrap", lineHeight: 1.4 }}><b>{c.author || nameFromEmail("")}</b> : {String(c.text || "").length > 220 ? String(c.text).slice(0, 219) + "…" : c.text}</div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => { setOpen(false); onOpen(pj, "comments"); }} style={{ border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "2px 9px", fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>{canSeePrivate ? "Ouvrir la fiche" : "Ouvrir le PJ"}</button>
            <Reactions c={c} pj={pj} idx={idx} />
          </div>
        </div></React.Fragment>); })}
      </div>
    </>}
  </div>);
}
