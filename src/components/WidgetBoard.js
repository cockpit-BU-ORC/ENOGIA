// v355 (maquette v354-cadrans-widgets validée : « Go », relue avec le skill apple-design) : l'accueil en widgets.
// Tailles fixes sur une grille de 4 colonnes qui se remplit seule (2 colonnes sous 900 px) : Petit 1 × 2, Moyen 2 × 2, Grand 2 × 4,
// Bandeau 4 × 2, Grand bandeau 4 × 4 (lignes de 112 px). Mode édition (bouton, ou appui long) : « − » retire, le bouton de taille
// fait défiler les tailles permises, on glisse un widget pour le déplacer (les autres se décalent), on le pose au centre d'un autre
// de même taille et on attend pour former une pile (plusieurs widgets dans une case, défilement vertical, points). Galerie d'ajout
// (feuille qui monte du bas) avec aperçu dans la taille choisie. Clavier : Entrée saisit, flèches déplacent, Entrée pose.
// apple-design : retour à l'appui (0,97), le widget suit le pointeur depuis l'endroit saisi (capture), atterrit depuis le lâcher,
// animations depuis la position affichée (interruptibles), 150–300 ms, frémissement coupé si « réduire les animations ».
// Disposition = [{ t, z } | { stack: [t…], z }] ; enregistrée par onLayout (propriétaire) ; sans onLayout, lecture seule.
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { T, FZ, btn } from "../theme";
import { ArrangeCtx } from "./Arrange";
import { BarTools } from "./SharedUI";
import { askConfirm } from "../confirm";

// v359 : la taille règle la largeur (1, 2 ou 4 colonnes) ; la hauteur suit le contenu, par crans. Les anciennes tailles (Grand, Grand bandeau,
// Pleine hauteur) sont lues comme la largeur correspondante.
export const WG_SIZES = { s: "Petit", m: "Moyen", xl: "Large" };
const WIDE = { s: "s", m: "m", l: "m", xl: "xl", xxl: "xl", auto: "xl" };
// v525 (« chaque widget peut être petit, moyen ou large ») : les trois tailles toujours proposées ; la taille préférée du widget reste la première
const widths = sizes => { const L = [...new Set((sizes || ["m"]).map(z => WIDE[z] || "m"))]; ["s", "m", "xl"].forEach(z => { if (!L.includes(z)) L.push(z); }); return L; };
const UNIT = 49, FINE = 7, GAP = 14; // v757 : FINE = pas fin des pages de cadrans (Tests, KPI), plus de bande vide sous une case
 // une ligne de grille et l'écart : une tuile occupe n lignes, n = ce qu'il faut à son contenu (2 au moins)
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const keyOf = it => (it.stack ? "p:" + it.stack[0] : "w:" + it.t); // stable : un widget n'est jamais deux fois sur l'accueil

export function WidgetBoard({ items, widgets, onChange, onReset, canEdit, catalog = [], label = "Widgets de l'accueil", editLabel = "Modifier l'accueil", inBar, fine }) { // v757 : inBar = « Modifier » dans la barre du haut (BarTools) hors édition
  // items : disposition ; widgets : { id: { label, sizes, render(size) } } ; catalog : [[groupe, [[id, description]…]]] ou une fonction
  // qui le construit (v358 : appelée seulement à l'ouverture de la galerie) ; onReset : revenir à la disposition d'origine.
  const [draft, setDraft] = useState(null); // ordre provisoire pendant un glisser : une seule écriture, au lâcher
  // widgets connus seulement, taille ramenée à une taille permise
  const fit = it => { const kids = it.stack ? it.stack.filter(t => widgets[t]) : null; const x = kids ? (kids.length > 1 ? { ...it, stack: kids } : { t: kids[0], z: it.z }) : it;
    const ok = (x.stack || [x.t]).map(t => widths(widgets[t].sizes)).reduce((p, q) => p.filter(z => q.includes(z))), z0 = WIDE[x.z] || "m"; return ok.includes(z0) ? { ...x, z: z0 } : { ...x, z: ok[0] || "m" }; };
  const list = (draft || items || []).filter(it => (it.stack ? it.stack.some(t => widgets[t]) : widgets[it.t])).map(fit);
  const [edit, setEdit] = useState(false), [gallery, setGallery] = useState(false), [msg, setMsg] = useState(""), [undo, setUndo] = useState(null);
  const [held, setHeld] = useState(null), [merge, setMerge] = useState(null), [dragK, setDragK] = useState(null);
  const grid = useRef(null), before = useRef(null), drag = useRef(null), msgT = useRef(null), landing = useRef(null);
  // v358 : message affiché 4 s (6 s avec « Annuler ») — 1,8 s ne laissait pas le temps de lire
  const say = (m, prev) => { setMsg(m); setUndo(prev || null); clearTimeout(msgT.current); msgT.current = setTimeout(() => { setMsg(""); setUndo(null); }, prev ? 6000 : 4000); };
  const save = next => { if (!canEdit || !onChange) return; snap(); setDraft(next); onChange(next); };
  // v358 (audit apple-design : pardonner les erreurs) : toute modification se défait pendant 6 s ; « Réinitialiser » revient à l'origine
  const undoNow = () => { if (!undo || !onChange) return; const prev = undo; snap(); setDraft(prev); onChange(prev); setUndo(null); setMsg("Modification annulée"); clearTimeout(msgT.current); msgT.current = setTimeout(() => setMsg(""), 4000); };
  const reset = async () => { if (!onReset) return; if (!(await askConfirm({ title: "Revenir à la disposition d'origine ?", message: "Les widgets, leur ordre et leurs tailles reviennent à ceux prévus pour cette page. La disposition actuelle est perdue.", confirmLabel: "Réinitialiser", danger: true }))) return; snap(); setDraft(null); onReset(); say("Disposition d'origine rétablie"); };
  const base = () => (items || []).slice();
  // v391 : comparé sur le contenu — la disposition par défaut est recalculée à chaque rendu (nouveau tableau) et faisait revenir un widget retiré
  const itemsSig = JSON.stringify(items || []);
  useEffect(() => { setDraft(null); }, [itemsSig]); // la disposition enregistrée est revenue : plus besoin du brouillon
  // FLIP : on relève les places affichées avant le changement, puis chaque widget glisse de là vers sa nouvelle place
  const snap = () => { const m = {}; if (grid.current) grid.current.querySelectorAll("[data-wg]").forEach(el => { m[el.dataset.wg] = el.getBoundingClientRect(); }); before.current = m; };
  // v359 : hauteur de chaque tuile = celle de son contenu (le plus haut des widgets d'une pile), arrondie au cran supérieur
  const fitRows = () => { const g = grid.current; if (!g) return; g.querySelectorAll("[data-wg]").forEach(cell => { let h = 0;
    cell.querySelectorAll(".e-wg-body > *").forEach(el => { const keep = el.style.minHeight; el.style.minHeight = "0px"; h = Math.max(h, el.offsetHeight); el.style.minHeight = keep; });
    const u = fine ? FINE : UNIT, v = "span " + Math.max(fine ? 6 : 2, Math.ceil((h + GAP) / (u + GAP))); if (cell.style.gridRow !== v) cell.style.gridRow = v; }); };
  useLayoutEffect(() => { fitRows(); const b = before.current; before.current = null; if (!b || calm() || !grid.current) return;
    grid.current.querySelectorAll("[data-wg]").forEach(el => { const k = el.dataset.wg; const from = landing.current && landing.current.k === k ? landing.current.r : b[k]; if (!from) return;
      const to = el.getBoundingClientRect(), dx = from.left - to.left, dy = from.top - to.top; if (!dx && !dy) return;
      el.style.transition = "none"; el.style.transform = "translate(" + dx + "px," + dy + "px)"; void el.offsetWidth;
      el.style.transition = "transform var(--e-dur-long) var(--e-ease)"; el.style.transform = ""; });
    landing.current = null; });
  useEffect(() => () => clearTimeout(msgT.current), []);
  useEffect(() => { const g = grid.current; if (!g || typeof ResizeObserver === "undefined") return;
    // largeur de la fenêtre, police chargée, contenu qui change : mesure à l'image suivante (jamais pendant la notification)
    let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitRows); });
    g.querySelectorAll(".e-wg-body > *").forEach(el => ro.observe(el));
    return () => { cancelAnimationFrame(raf); ro.disconnect(); }; });
  useEffect(() => { if (!canEdit) setEdit(false); }, [canEdit]);

  const kOf = it => keyOf(it);
  const move = (from, to) => { if (to < 0 || to >= list.length || from === to) return; const n = list.slice(); const [m] = n.splice(from, 1); n.splice(to, 0, m); save(n); };
  const remove = i => { const prev = base(), n = list.slice(); n.splice(i, 1); save(n); say("Widget retiré", prev); };
  const sizesOf = it => { const all = (it.stack || [it.t]).map(t => widths(widgets[t] && widgets[t].sizes)); return all.reduce((a, s) => a.filter(z => s.includes(z))); };
  const resize = i => { const it = list[i], opts = sizesOf(it); if (opts.length < 2) return; const z = opts[(opts.indexOf(it.z) + 1) % opts.length]; const prev = base(), n = list.slice(); n[i] = { ...it, z }; save(n); say("Taille : " + WG_SIZES[z], prev); };
  const unstack = (i, t) => { const prev = base(), it = list[i]; const rest = it.stack.filter(x => x !== t); const n = list.slice(); n.splice(i, 1, rest.length > 1 ? { ...it, stack: rest } : { t: rest[0], z: it.z }, { t, z: it.z }); save(n); say("Sorti de la pile", prev); };
  // v364 : plusieurs widgets choisis dans la galerie s'ajoutent en une fois (un seul enregistrement, une seule annulation)
  const add = picks => { if (!picks.length) return; const prev = base(); save([...picks.map(([t, z]) => ({ t, z })), ...list]); setGallery(false);
    say(picks.length > 1 ? picks.length + " widgets ajoutés" : (widgets[picks[0][0]] && widgets[picks[0][0]].label) + " ajouté", prev); };

  // ── glisser au pointeur
  const onDown = (e, i) => {
    if (e.button !== 0 || e.target.closest("[data-wg-act]")) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    if (!edit) { if (!canEdit) return; const t0 = setTimeout(() => { setEdit(true); say("Mode édition"); }, 450);
      const stop = () => { clearTimeout(t0); window.removeEventListener("pointerup", stop); window.removeEventListener("pointermove", mv); };
      const mv = ev => { if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 8) stop(); };
      window.addEventListener("pointerup", stop); window.addEventListener("pointermove", mv); return; }
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
    drag.current = { i, k: el.dataset.wg, ox: e.clientX - r.left, oy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, started: false, clone: null, w: r.width, h: r.height, mergeK: null, mergeT: null, ready: null };
  };
  const onMove = e => { const d = drag.current; if (!d) return;
    if (!d.started) { if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 8) return; d.started = true;
      const src = grid.current.querySelector('[data-wg="' + d.k + '"]'); const c = src.cloneNode(true);
      Object.assign(c.style, { position: "fixed", zIndex: 1000, pointerEvents: "none", width: d.w + "px", height: d.h + "px", margin: 0, animation: "none", transform: "scale(1.03)", boxShadow: T.shadowLg, transition: "none" });
      c.removeAttribute("data-wg"); document.body.appendChild(c); d.clone = c; setDragK(d.k); }
    d.clone.style.left = (e.clientX - d.ox) + "px"; d.clone.style.top = (e.clientY - d.oy) + "px";
    const over = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest("[data-wg]")).find(x => x && x.dataset.wg !== d.k);
    if (!over) { clearTimeout(d.mergeT); d.mergeK = null; d.ready = null; setMerge(null); return; }
    const r = over.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width, cy = (e.clientY - r.top) / r.height;
    const from = list.findIndex((it, j) => kOf(it, j) === d.k), to = list.findIndex((it, j) => kOf(it, j) === over.dataset.wg);
    const me = list[from], tg = list[to], center = cx > .3 && cx < .7 && cy > .3 && cy < .7;
    if (center && me && tg && me.z === tg.z) {
      if (d.mergeK !== over.dataset.wg) { clearTimeout(d.mergeT); d.mergeK = over.dataset.wg; d.ready = null; d.mergeT = setTimeout(() => { d.ready = over.dataset.wg; setMerge(over.dataset.wg); }, 450); }
      return; }
    clearTimeout(d.mergeT); d.mergeK = null; d.ready = null; setMerge(null);
    const after = (cx > .5 && r.width >= r.height) || (cy > .5 && r.height > r.width); let t = to; if (after && t < from) t++; else if (!after && t > from) t--;
    if (t !== from && t >= 0) { const n = list.slice(); const [m] = n.splice(from, 1); n.splice(t, 0, m); snap(); setDraft(n); }
  };
  const onUp = () => { const d = drag.current; drag.current = null; if (!d) return; clearTimeout(d.mergeT); setMerge(null); setDragK(null);
    if (!d.started) return;
    const r = d.clone.getBoundingClientRect(); d.clone.remove();
    if (d.ready) { const a = list.findIndex((it, j) => kOf(it, j) === d.k), b = list.findIndex((it, j) => kOf(it, j) === d.ready);
      if (a >= 0 && b >= 0) { const A = list[a], B = list[b], kids = x => (x.stack || [x.t]); const st = { stack: [...kids(B), ...kids(A).filter(t => !kids(B).includes(t))], z: B.z };
        const prev = base(), n = list.slice(); n[b] = st; n.splice(a, 1); save(n); say("Pile de " + st.stack.length + " widgets", prev); return; } }
    landing.current = { k: d.k, r }; save(list.slice()); };

  const onKey = (e, i, k) => { if (!edit || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHeld(h => (h === k ? null : k)); say(held === k ? "Posé" : "Saisi : flèches pour déplacer, Entrée pour poser"); return; }
    if (e.key === "Escape" && held) { setHeld(null); return; }
    if (held === k && /^Arrow/.test(e.key)) { e.preventDefault(); move(i, i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1)); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(i); } };
  // le focus suit le widget saisi au clavier
  useEffect(() => { if (!held || !grid.current) return; const el = grid.current.querySelector('[data-wg="' + held + '"]'); if (el && document.activeElement !== el) el.focus(); });

  const used = new Set(list.flatMap(it => it.stack || [it.t]));
  return (<div className="e-wg-root" style={{ "--wg-card": T.card, "--wg-surface": T.surface, "--wg-line": T.line, "--wg-dot": T.fieldLine || T.ink300, "--wg-ink": T.ink900, "--wg-accent": T.accentInk || T.ink900, "--wg-veil": "rgba(10,14,20,.45)", "--wg-shadow": T.shadowLg }}>
    {canEdit && inBar && !edit && <BarTools><button type="button" onClick={() => { setEdit(true); setHeld(null); }} aria-pressed={false} style={{ ...btn("sec", "sm") }}>{editLabel}</button></BarTools>}
    {canEdit && (!inBar || edit) && <div className="e-tb" style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 10 }}>
      {edit && onReset && <button type="button" onClick={reset} style={{ ...btn("ghost", "md") }}>Réinitialiser</button>}
      {edit && <button type="button" onClick={() => { let c = []; try { c = typeof catalog === "function" ? catalog() : catalog; } catch (e) { console.warn("catalogue des widgets :", e); } setGallery(c || []); }} style={{ ...btn("sec", "md") }}>＋ Ajouter des widgets</button>}
      <button type="button" onClick={() => { setEdit(v => !v); setHeld(null); }} aria-pressed={edit} style={{ ...btn(edit ? "pri" : "sec", "md") }}>{edit ? "Terminé" : editLabel}</button>
    </div>}
    <div ref={grid} className={"e-wg" + (fine ? " e-wg-fine" : "") + (edit ? " e-wg-edit" : "")} role="list" aria-label={label} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {list.map((it, i) => { const k = kOf(it), all = it.stack || [it.t], els = all.map(t => [t, widgets[t] ? widgets[t].render(it.z) : null]).filter(x => x[1] != null && x[1] !== false);
        if (!els.length) return null; // v358 : un widget sans contenu ne garde pas sa case (il reste dans la disposition et revient avec son contenu)
        const kids = els.map(x => x[0]), name = kids.map(t => widgets[t].label).join(", ");
        return (<div key={k} data-wg={k} role="listitem" tabIndex={edit ? 0 : -1} aria-label={(it.stack ? "Pile : " : "") + name + (edit ? ", " + WG_SIZES[it.z] : "")}
          className={"e-wg-cell e-wg-" + it.z + (dragK === k ? " e-wg-ghost" : "") + (merge === k ? " e-wg-merge" : "") + (held === k ? " e-wg-held" : "")}
          onPointerDown={e => onDown(e, i)} onKeyDown={e => onKey(e, i, k)}>
          {it.stack && els.length > 1 ? <Stack els={els} widgets={widgets} edit={edit} onOut={t => unstack(i, t)} /> : <div className="e-wg-body">{els[0][1]}</div>}
          {edit && <><button type="button" data-wg-act="rm" className="e-wg-rm" onClick={() => remove(i)} aria-label={"Retirer " + name}>−</button>
            {sizesOf(it).length > 1 && <button type="button" data-wg-act="size" className="e-wg-size" onClick={() => resize(i)} aria-label={"Taille : " + WG_SIZES[it.z] + ", changer"}>{WG_SIZES[it.z]}</button>}</>}
          {merge === k && <span className="e-wg-mergehint" aria-hidden="true">Lâcher pour empiler</span>}
        </div>); })}
      {list.length === 0 && <div style={{ gridColumn: "1 / -1", color: T.ink500, fontSize: FZ.sm, padding: 24, textAlign: "center" }}>{canEdit ? "Aucun widget : « Modifier l'accueil » puis « Ajouter un widget »." : "Aucun widget sur cet accueil."}</div>}
    </div>
    <span role="status" aria-live="polite" className={"e-wg-toast" + (msg ? " on" : "")}>{msg}{msg && undo && <button type="button" className="e-wg-undo" onClick={undoNow}>Annuler</button>}</span>
    {gallery && <Gallery catalog={gallery} widgets={widgets} used={used} onAdd={add} onClose={() => setGallery(false)} />}
  </div>);
}

// v358 (audit apple-design) : la pile se feuillette à l'horizontale — au doigt en glissant, à la souris par les points,
// au clavier par ← → ; la molette verticale reste à la page (en vertical, elle restait prise dans la pile).
function Stack({ els, widgets, edit, onOut }) {
  const pane = useRef(null), [cur, setCur] = useState(0), n = els.length, at = Math.min(cur, n - 1);
  const go = i => { const p = pane.current; if (!p) return; const c = Math.max(0, Math.min(n - 1, i)); p.scrollTo({ left: c * p.clientWidth, behavior: calm() ? "auto" : "smooth" }); };
  return (<>
    <div ref={pane} className="e-wg-pane" onScroll={e => { const p = e.currentTarget, c = Math.round(p.scrollLeft / Math.max(1, p.clientWidth)); if (c !== cur) setCur(c); }}
      onKeyDown={e => { if (edit) return; const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (d && e.target === e.currentTarget) { e.preventDefault(); go(at + d); } }}
      tabIndex={edit ? -1 : 0} role="group" aria-roledescription="pile de widgets" aria-label={"Pile de " + n + " widgets : " + widgets[els[at][0]].label + " (" + (at + 1) + " sur " + n + "), flèches gauche et droite pour changer"}>
      {els.map(([t, el]) => <div key={t} className="e-wg-page e-wg-body">{el}</div>)}
    </div>
    <span className="e-wg-dots">{els.map(([t], j) => <button key={t} type="button" data-wg-act="dot" tabIndex={-1} className={j === at ? "on" : ""} aria-label={"Afficher " + widgets[t].label} aria-current={j === at ? "true" : undefined} onClick={() => go(j)} />)}</span>
    {edit && n > 1 && <button type="button" data-wg-act="out" className="e-wg-out" onClick={() => onOut(els[at][0])}>Sortir « {widgets[els[at][0]].label} »</button>}
  </>);
}

// v521 (« quand je veux ajouter des widgets, la page se fige et rien ne se passe ») : la galerie dessinait d'un coup les ~70 aperçus
// (graphiques compris) et les redessinait à chaque « Choisir ». Un aperçu se dessine quand il approche de l'écran, une seule fois
// (React.memo : le choisir ne le redessine pas) ; une erreur dans un widget n'arrête plus la galerie.
const Preview = React.memo(function Preview({ w, z }) {
  const ref = useRef(null), [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => { if (seen || !ref.current) return undefined; const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(ref.current); return () => io.disconnect(); }, [seen]);
  let body = null; if (seen) { try { body = w.render(z); } catch (e) { body = null; } }
  return <div ref={ref} className={"e-wg-preview e-wg-pv-" + z} aria-hidden="true"><div className="e-wg-body">{body}</div></div>;
});
function Gallery({ catalog, widgets, used, onAdd, onClose }) {
  const [pick, setPick] = useState({}), [chosen, setChosen] = useState([]), [q, setQ] = useState(""), ref = useRef(null);
  // v364 : choix multiple — « Choisir » sur chaque widget, puis « Ajouter N widgets » en une fois
  const toggle = id => setChosen(L => (L.includes(id) ? L.filter(x => x !== id) : [...L, id]));
  const sizeOf = id => pick[id] || widths(widgets[id].sizes)[0];
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const match = (id, d) => !q.trim() || (widgets[id].label + " " + d).toLowerCase().includes(q.trim().toLowerCase());
  return (<div className="e-wg-veil" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="wg-gal-h" className="e-wg-sheet">
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
        <h2 id="wg-gal-h" style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600 }}>Ajouter des widgets</h2>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un widget…" aria-label="Rechercher un widget" style={{ flex: "1 1 200px", minHeight: 34, border: "1px solid " + T.line, borderRadius: 8, padding: "0 10px", background: T.card, color: T.ink900, fontSize: FZ.sm }} />
        <button type="button" onClick={onClose} style={{ ...btn("sec", "md") }}>Fermer</button>
        <button type="button" disabled={!chosen.length} onClick={() => onAdd(chosen.map(id => [id, sizeOf(id)]))} style={{ ...btn("pri", "md"), opacity: chosen.length ? 1 : 0.5, cursor: chosen.length ? "pointer" : "default" }}>{chosen.length ? "Ajouter " + chosen.length + " widget" + (chosen.length > 1 ? "s" : "") : "Choisissez des widgets"}</button>
      </div>
      <div style={{ overflow: "auto", padding: "4px 18px 22px", overscrollBehavior: "contain" }}>
        {catalog.map(([g, ids]) => { const L = ids.filter(([id, d]) => widgets[id] && match(id, d)); if (!L.length) return null;
          return (<section key={g}><h3 style={{ margin: "16px 0 8px", fontSize: 13, fontWeight: 500, color: T.ink500 }}>{g}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 12 }}>
              {L.map(([id, d]) => { const w = widgets[id], S = widths(w.sizes), z = pick[id] || S[0];
                return (<div key={id} style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                  <Preview w={w} z={z} />
                  <div><div style={{ fontWeight: 600, fontSize: 13 }}>{w.label}</div><div style={{ fontSize: 12, color: T.ink500 }}>{d}</div></div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {S.length > 1 && <span role="group" aria-label="Taille" style={{ display: "inline-flex", background: T.surfaceAlt, borderRadius: 999, padding: 2 }}>
                      {S.map(s => <button key={s} type="button" aria-pressed={s === z} onClick={() => setPick(p => ({ ...p, [id]: s }))}
                        style={{ border: "none", borderRadius: 999, padding: "4px 9px", minHeight: 26, fontSize: 12, fontWeight: 500, cursor: "pointer", background: s === z ? T.card : "transparent", color: s === z ? T.ink900 : T.ink700, boxShadow: s === z ? "0 0 0 1px " + T.line : "none", fontFamily: T.font }}>{WG_SIZES[s]}</button>)}
                    </span>}
                    <span style={{ flex: 1 }} />
                    {used.has(id) ? <span style={{ fontSize: 12, color: T.ink500 }}>Sur l'accueil</span> : <button type="button" aria-pressed={chosen.includes(id)} onClick={() => toggle(id)} style={{ ...btn(chosen.includes(id) ? "pri" : "sec", "sm") }}>{chosen.includes(id) ? "✓ Choisi" : "Choisir"}</button>}
                  </div>
                </div>); })}
            </div></section>); })}
      </div>
    </div>
  </div>);
}

// Disposition initiale depuis l'ancienne (cadrans + largeurs sur 12) : 1–3 → Petit, 4–6 → Moyen, 7–8 → Grand, 9–12 → Bandeau
export function widgetsFromSpans(ids, spanOf, sizesOf) {
  const want = sp => (sp <= 3 ? "s" : sp <= 8 ? "m" : "xl");
  return ids.map(t => { const ok = sizesOf(t), z = want(spanOf(t)); return { t, z: ok.includes(z) ? z : ok[0] }; });
}

// v357 (demandé : « fais-le aussi » — les cadrans des pages KPI et Tests en widgets) : remplace Arrange sur une page.
// Chaque enfant est un widget (identité = clé React, sinon aria-label) ; disposition = planning/profiles.pageLayouts[id].widgets
// (ArrangeCtx, réglée par le propriétaire) ; sans elle, tailles déduites des largeurs d'avant (spans) ou de defaults.
const idOfChild = c => { const k = c.key != null ? String(c.key).replace(/^\.\$/, "") : ""; return k && !/^\.\d+$/.test(k) ? k : (c.props && c.props["aria-label"]) || k; };
export function WidgetArrange({ id, children, spans = {}, labels = {}, sizes = {}, defaults = {}, label = "Cadrans de la page", inBar }) {
  const ctx = useContext(ArrangeCtx), lay = (ctx && ctx.layouts && ctx.layouts[id]) || {}, save = ctx && ctx.save ? v => ctx.save(id, v) : null;
  const kids = React.Children.toArray(children).filter(c => c && c.props), widgets = {}, ids = [];
  kids.forEach(c => { const k = idOfChild(c), sp = spans[k] || 6; ids.push(k);
    widgets[k] = { label: labels[k] || c.props["aria-label"] || k, sizes: sizes[k] || (sp >= 9 ? ["xl", "m"] : ["m", "s", "xl"]), render: () => c }; });
  const items = Array.isArray(lay.widgets) ? lay.widgets : ids.map(t => ({ t, z: defaults[t] || widgets[t].sizes[0] }));
  return <WidgetBoard items={items} widgets={widgets} catalog={[["Cadrans de la page", ids.map(t => [t, ""])]]} canEdit={!!save} onChange={save ? w => save({ ...lay, widgets: w }) : undefined}
    onReset={save && Array.isArray(lay.widgets) ? () => save({ ...lay, widgets: null }) : undefined} label={label} editLabel="Modifier la page" inBar={inBar} fine />;
}
