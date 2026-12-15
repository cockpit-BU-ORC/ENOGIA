// v729 (maquette maquettes-design/v730-checklists-livret.html, point 1A validé) — fenêtre commune des checklists de Tests (debug et tests).
// v741 (maquette maquettes-design/v743-livret-debug.html validée) : une page par rubrique, frise des rubriques en haut, contrôle en cours
// encadré, contrôles suivants grisés tant que le précédent n'est pas renseigné, rubrique suivante verrouillée tant que la rubrique n'est pas
// complète (un NOK demande son problème), carte « rubrique terminée » puis passage à la suivante ; ouverture sur la première rubrique à
// reprendre ; à droite l'anneau et l'avancement par rubrique. Raccourcis : O = OK, N = NOK, S = sans objet, ↓ / ↑ = ligne suivante / précédente.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, inkOn, inkTone } from "../theme";
import { checkOn, fxPlay, validated } from "../validateFx"; // v739 : animations de validation
import { IconBtn, PjPlate } from "./SharedUI";
import { DEBUG_FIELDS } from "../debugChecklist";
import { smooth } from "../scrollMode";
import { REMIND_EMO as REMIND } from "../emoji"; // v752
import { famColor, Frise, FlowRing, FamBars, FlowCrumb, FamDone, Kbd } from "./FlowParts";

const segBtn = (on, bad) => ({ minWidth: 56, height: 36, padding: "0 12px", borderRadius: 8, border: "none", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, cursor: "pointer",
  // v783 (demandé : « l'effet encre est très bien mais il doit quand même avoir un peu de couleur sur les OK ou les NOK ») : OK choisi en vert
  // forêt, NOK en rouge (comme la RAI) ; texte par inkOn (v739 : lisible en sombre)
  background: on ? (bad ? T.red600 : T.emerald600) : "transparent", color: on ? inkOn(bad ? T.red600 : T.emerald600) : T.ink500,
  boxShadow: on ? "none" : "inset 0 0 0 1px " + T.line });
const fieldS = () => ({ padding: "7px 10px", minHeight: 36, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box", width: "100%", minWidth: 0, resize: "vertical" });
// une ligne est faite quand elle a un résultat et, pour un NOK, son problème
// v803 : okField = { f, label } — valeur obligatoire quand le contrôle est OK (n° de la carte SIM)
export const okMissing = it => !!(it && it.st === "ok" && it.okField && !String((it.det && it.det[it.okField.f]) || "").trim());
export const itemDone = it => !!it.st && (it.st !== "nok" || !!(it.det && String(it.det.pb || "").trim())) && !okMissing(it);

// Une ligne : item = { id, label, hint, st: "ok" | "nok" | "na" | "", det: { pb, cause, fix, temps }, opt, sub, extra }
function Item({ n, it, canMark, onMark, onDetail, rowRef, cur, locked }) {
  const okRef = useRef(null), markOk = () => { if (it.st !== "ok") checkOn(okRef.current); onMark(it, "ok"); }; // v739 : la coche se dessine sur OK
  const bad = it.st === "nok", showDet = bad || DEBUG_FIELDS.some(([f]) => it.det && it.det[f]);
  const key = e => {
    if (!canMark || e.target !== e.currentTarget) return;
    const k = e.key.toLowerCase();
    if (k === "o") { e.preventDefault(); markOk(); } else if (k === "n") { e.preventDefault(); onMark(it, "nok"); } else if (k === "s" && it.opt) { e.preventDefault(); onMark(it, "na"); }
  };
  const ok = it.st === "ok", dis = !canMark || locked, why = locked ? "Renseignez d'abord le contrôle précédent" : undefined;
  // v741 : une carte par contrôle (filet), trait en tête vert (OK) ou rouge (NOK), contrôle en cours encadré d'encre, suivants grisés
  return <div ref={rowRef} tabIndex={0} onKeyDown={locked ? undefined : key} aria-label={it.label} aria-current={cur ? "step" : undefined} data-ck-row="1" className={"e-ctl" + (cur ? " cur" : "")}
    style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "6px 12px", alignItems: "center", padding: "14px 16px", borderRadius: 12, background: T.card, opacity: locked ? 0.5 : 1,
      boxShadow: (cur ? "0 0 0 2px " + T.ink900 : "0 0 0 1px " + T.line) + (bad ? ", inset 4px 0 0 " + T.red600 : ok ? ", inset 4px 0 0 " + T.emerald500 : ""), outlineOffset: 2 }}>
    <div style={{ minWidth: 0 }}>
      <span style={{ display: "block", fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span>
      <div style={{ fontWeight: 600, fontSize: FZ.lg, color: bad ? T.red600 : T.ink900, overflowWrap: "anywhere" }}>{it.label}</div>
      {it.hint && <div style={{ fontSize: 13, color: T.ink500, lineHeight: 1.45, marginTop: 2, maxWidth: "76ch", whiteSpace: "pre-line" }}>{it.hint}</div>}
      {it.sub}
    </div>
    <div role="group" aria-label={"Résultat : " + it.label} title={why} style={{ display: "inline-flex", gap: 6 }}>
      {it.opt && <button type="button" disabled={dis} aria-pressed={it.st === "na"} onClick={() => onMark(it, "na")} title="Sans objet sur cette machine" style={{ ...segBtn(it.st === "na"), minWidth: 44, ...(it.st === "na" ? { background: T.surfaceAlt, color: T.ink900 } : {}) }}>S.O.</button>}
      <button type="button" disabled={dis} ref={okRef} aria-pressed={it.st === "ok"} onClick={markOk} style={segBtn(it.st === "ok")}>OK</button>
      <button type="button" disabled={dis} aria-pressed={bad} onClick={() => onMark(it, "nok")} style={segBtn(bad, true)}>NOK</button>
    </div>
    {showDet && <div className="e-nokf enogia-cl-in" style={{ gridColumn: "1 / 3", display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) 110px", gap: 8, marginTop: 4 }}>
      {DEBUG_FIELDS.map(([f, l]) => { const need = f === "pb" && bad && !(it.det && String(it.det.pb || "").trim()); return <label key={f} style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: need ? T.red600 : T.ink500, minWidth: 0 }}>{l}{need ? " (obligatoire)" : ""}
        <textarea rows={1} disabled={!canMark} aria-invalid={need || undefined} key={f + it.id + ((it.det && it.det[f]) || "")} defaultValue={(it.det && it.det[f]) || ""} onBlur={e => { const t = e.target.value.trim(); if (t !== ((it.det && it.det[f]) || "")) onDetail(it, f, t); }} style={{ ...fieldS(), ...(need ? { borderColor: T.red600 } : {}) }} /></label>; })}
    </div>}
    {ok && it.okField && (() => { const f = it.okField.f, v = (it.det && it.det[f]) || "", need = !String(v).trim(); return <label className="enogia-cl-in" style={{ gridColumn: "1 / 3", display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: need ? T.red600 : T.ink500, maxWidth: 360 }}>{it.okField.label}{need ? " (obligatoire)" : ""}
      <input disabled={!canMark} aria-invalid={need || undefined} key={f + it.id + v} defaultValue={v} onBlur={e => { const t = e.target.value.trim(); if (t !== v) onDetail(it, f, t); }} style={{ ...fieldS(), minHeight: 32, ...(need ? { borderColor: T.red600 } : {}) }} /></label>; })()}
    {it.extra && <div style={{ gridColumn: "1 / 3" }}>{it.extra}</div>}
  </div>;
}

// sections = [{ id, title, items, after, empty }] ; tail = [{ id, title, node, done, total, bad }] (ex. fréquences et vibrations)
// flow = { at, done } : parcours Livret › Debug › Tests › Signature dans l'en-tête
export function CheckDialog({ title, pj, lead, head, sections, tail = [], canMark, onMark, onDetail, foot, onClose, done, total, nok, holdEsc, flow, start }) { // v799 : start = id de la rubrique où ouvrir
  const main = useRef(null), rows = useRef({}), navRefs = useRef({}), barRef = useRef(null), was = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape" && !holdEsc) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, holdEsc]);
  // pages : les rubriques puis les blocs de fin (vibrations…)
  const pages = [...sections.map((s, i) => { const d = s.items.filter(itemDone).length, b = s.items.filter(x => x.st === "nok").length, f = s.items.filter(x => x.st).length;
      return { id: s.id, title: s.title, d, f, t: s.items.length, b, color: famColor(i), sec: s, full: d === s.items.length }; }),
    ...tail.map((t, i) => ({ id: t.id, title: t.title, d: t.done, f: t.done, t: t.total, b: t.bad || 0, color: famColor(sections.length + i), tail: t, full: true }))];
  // v752 (demandé : « on peut passer à une étape suivante même si l'étape N n'est pas terminée, un émoji pour rappeler ») : rien n'est
  // verrouillé ; une rubrique laissée incomplète derrière soi (avant la plus loin ouverte) porte 📝 ; la signature attend que tout soit rempli
  const firstOpen = pages.findIndex(p => !p.tail && !p.full), reach = () => true;
  const [pi, setPi] = useState(() => { const at = start ? pages.findIndex(p => p.id === start) : -1; return at >= 0 ? at : Math.max(0, firstOpen); }); // v741 : on reprend là où on s'était arrêté
  const [far, setFar] = useState(() => Math.max(0, firstOpen)); useEffect(() => { setFar(f => Math.max(f, pi)); }, [pi]);
  const skipped = i => i < far && !pages[i].tail && !pages[i].full;
  const [won, setWon] = useState(null);
  const P = pages[Math.min(pi, pages.length - 1)] || null;
  const go = useCallback(i => { if (i < 0 || i >= pages.length || !reach(i)) return; setPi(i); if (main.current) main.current.scrollTo({ top: 0 }); }, [pages.length]);
  const items = P && P.sec ? P.sec.items : [], curIdx = items.findIndex(x => !itemDone(x)), curId = curIdx >= 0 ? items[curIdx].id : null;
  // le contrôle en cours prend le focus (après un OK, la ligne suivante)
  const lastCur = useRef(null);
  useEffect(() => { if (!canMark || !curId || lastCur.current === curId) return; const first = lastCur.current === null; lastCur.current = curId; const el = rows.current[curId];
    if (el && !(document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName))) { el.focus({ preventScroll: true }); if (!first) el.scrollIntoView({ block: "nearest", behavior: smooth() }); } }, [curId, canMark]);
  const moveFocus = e => { // ↓ / ↑ d'une ligne à l'autre
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const list = items.map(x => rows.current[x.id]).filter(Boolean), i = list.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); const nx = list[i + (e.key === "ArrowDown" ? 1 : -1)]; if (nx) { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: "nearest", behavior: smooth() }); }
  };
  const pct = total ? (done - nok) / total * 100 : 0, pk = total ? nok / total * 100 : 0;
  // v739 : une rubrique qui devient complète (tout renseigné, aucun NOK) s'illumine ; v741 : carte « terminée » puis rubrique suivante ;
  // la checklist entière complète sans NOK = étincelles et message — jamais au premier affichage (was = état précédent)
  const doneIds = pages.filter(s => s.t && s.d === s.t && !s.b).map(s => s.id).join("|"), allOk = !!total && done === total && !nok;
  useEffect(() => {
    const p = was.current; was.current = { ids: doneIds, all: allOk }; if (!p) return;
    const before = new Set(p.ids ? p.ids.split("|") : []), fresh = doneIds.split("|").filter(id => id && !before.has(id));
    fresh.forEach(id => fxPlay(navRefs.current[id], "e-fx-glowcard"));
    const here = P && fresh.includes(P.id);
    if (here && !allOk) { setWon({ id: P.id, text: P.title, sub: "Rubrique terminée · " + P.t + " contrôle" + (P.t > 1 ? "s" : ""), color: P.color }); }
    if (allOk && !p.all) validated({ el: barRef.current, big: true, text: title + " : tout est renseigné" });
  }, [doneIds, allOk]); // eslint-disable-line react-hooks/exhaustive-deps -- title et P ne déclenchent rien
  const pagesRef = useRef(pages); pagesRef.current = pages;
  const endWon = useCallback(() => { setWon(w => { const L = pagesRef.current; if (w && L[pi] && L[pi].id === w.id && pi + 1 < L.length) { setPi(pi + 1); if (main.current) main.current.scrollTo({ top: 0 }); } return null; }); }, [pi]);
  const nx = pages[pi + 1], pv = pages[pi - 1], blocked = nx && !reach(pi + 1);
  const missPb = P && P.sec ? P.sec.items.find(x => x.st === "nok" && !itemDone(x)) : null, missOk = P && P.sec ? P.sec.items.find(okMissing) : null;
  const pagerBtn = (x, right) => x ? <button type="button" disabled={right && blocked} title={right && blocked ? (missPb ? "Décrivez le problème du NOK « " + missPb.label + " »" : missOk ? "Saisissez « " + missOk.okField.label + " »" : "Renseignez tous les contrôles de la rubrique") : undefined} onClick={() => go(pi + (right ? 1 : -1))} className="e-hov"
    style={{ display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start", gap: 2, padding: "10px 14px", borderRadius: 12, border: "none", background: "transparent", "--e-hov-bg": T.surface, boxShadow: "0 0 0 1px " + T.line, cursor: right && blocked ? "not-allowed" : "pointer", opacity: right && blocked ? 0.55 : 1, fontFamily: T.font, color: T.ink900, fontSize: FZ.md, fontWeight: 600, textAlign: right ? "right" : "left", minWidth: 0, flex: 1 }}>
    <span style={{ fontSize: 12, fontWeight: 500, color: T.ink500 }}>{right ? "Suivante →" : "← Précédente"}</span>{(pages.indexOf(x) + 1) + " · " + x.title}</button> : <span style={{ flex: 1 }} />;
  const famRows = pages.map(p => ({ id: p.id, title: p.title, d: p.f, t: p.t, bad: p.b, color: p.color }));
  return <div className="e-ckdlg-wrap" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={title + " " + pj} className="enogia-dlg-in e-ckdlg" style={{ width: "min(1440px,100%)", height: "96dvh", minHeight: 0, display: "flex", flexDirection: "column", ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, fontFamily: T.font, overflow: "hidden", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px 12px", padding: "12px 20px", borderBottom: "1px solid " + T.line, minWidth: 0, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, whiteSpace: "nowrap" }}>{title}</span><PjPlate pj={pj} />
        {lead && <span className="e-flow-lead" style={{ fontSize: 13, color: T.ink500, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: "0 1 auto" }}>{lead}</span>}
        {flow && <FlowCrumb at={flow.at} done={flow.done} />}
        <span style={{ flex: 1 }} />
        {head}
        <IconBtn icon="close" label="Fermer" onClick={onClose} />
      </div>
      <div style={{ padding: "10px 20px 12px", borderBottom: "1px solid " + T.line, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, minWidth: 0 }}>
          <b style={{ fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{P ? (pi + 1) + " · " + P.title + (curIdx >= 0 ? " · " + items[curIdx].label : "") : ""}</b>
          <span ref={barRef} style={{ color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{done} / {total} contrôles{nok ? <b style={{ color: T.red600, fontWeight: 600 }}> · {nok} NOK</b> : ""}</span>
        </div>
        <Frise label="Rubriques" groups={pages.map(p => ({ id: p.id, title: p.title, color: p.color, cells: p.sec ? p.sec.items.map(x => ({ id: p.id + "|" + x.id, title: x.label, st: x.st === "nok" ? "bad" : x.st ? "ok" : "" })) : [{ id: p.id + "|", title: p.title, st: p.t && p.d === p.t ? (p.b ? "bad" : "ok") : "" }] }))}
          cur={P ? P.id + "|" + (curId || "") : ""} canGo={id => reach(pages.findIndex(p => p.id === id.split("|")[0]))} onPick={id => { const i = pages.findIndex(p => p.id === id.split("|")[0]); go(i); const it = id.split("|")[1]; if (it) setTimeout(() => { const el = rows.current[it]; if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "center", behavior: smooth() }); } }, 60); }} />
        <span aria-hidden="true" style={{ height: 0, overflow: "hidden" }}><i style={{ width: pct + "%" }} /><i style={{ width: pk + "%" }} /></span>
        {/* v840 (lot 4 du téléphone) : sous 700 px, les rubriques se choisissent dans une liste (la colonne de gauche est cachée) */}
        <select className="e-flow-psel e-sel" aria-label="Rubrique" value={pi} onChange={e => go(+e.target.value)}>
          {pages.map((p, i) => <option key={p.id} value={i}>{(i + 1) + " / " + pages.length + " · " + p.title + " (" + p.f + " / " + p.t + (p.b ? ", " + p.b + " NOK" : "") + ")"}</option>)}</select>
      </div>
      <div className="enogia-ck-body e-flow-body" style={{ display: "grid", gridTemplateColumns: "260px minmax(0,1fr) 270px", flex: 1, minHeight: 0 }}>
        <nav aria-label="Rubriques" style={{ borderRight: "1px solid " + T.line, padding: "14px 10px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2, background: T.surface }}>
          {pages.map((s, i) => { const on = i === pi, ok = reach(i); return <button key={s.id} ref={el => { navRefs.current[s.id] = el; }} type="button" disabled={!ok} title={ok ? undefined : "Terminez d'abord la rubrique « " + (pages[firstOpen] || {}).title + " »"} aria-current={on ? "true" : undefined} onClick={() => go(i)} className="e-hov"
            style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 8, alignItems: "center", textAlign: "left", padding: "9px 10px", borderRadius: 8, border: "none", background: on ? T.card : "transparent", boxShadow: on ? "0 0 0 1px " + T.line : "none", "--e-hov-bg": T.card, color: on ? T.ink900 : T.ink700, fontWeight: on ? 600 : 500, fontSize: 13, fontFamily: T.font, cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : 0.5, minHeight: 36 }}>
            <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{s.title}</span>
            <span style={{ fontSize: 12, fontWeight: s.b ? 600 : 500, color: s.b ? T.red600 : s.t && s.d === s.t ? T.emerald600 : T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{skipped(i) ? <span role="img" aria-label="À reprendre" title="À reprendre" style={{ marginRight: 4 }}>{REMIND}</span> : null}{s.t && s.d === s.t && !s.b ? "✓ " : ""}{s.f} / {s.t}{s.b ? " · " + s.b + " NOK" : ""}</span></button>; })}
        </nav>
        <div ref={main} onKeyDown={moveFocus} style={{ overflowY: "auto", padding: "22px 32px 28px", minWidth: 0, position: "relative" }}>
          {P && <section key={P.id} aria-label={P.title} className="e-flow-page" style={{ maxWidth: 860 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: T.ink500 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: P.color }} />Rubrique {pi + 1} sur {pages.length} · {P.f} / {P.t} renseigné{P.f > 1 ? "s" : ""}</div>
            <h3 style={{ display: "flex", alignItems: "baseline", gap: 14, margin: "6px 0 20px", fontWeight: 400 }}><span style={{ fontFamily: T.fontDisplay, fontSize: FZ.hero, fontWeight: 300, color: inkTone(P.color), lineHeight: 1 }}>{pi + 1}</span><span style={{ fontFamily: T.fontDisplay, fontSize: FZ.xxl, fontWeight: 500, lineHeight: 1.1, color: T.ink900 }}>{P.title}</span>{P.sec && P.sec.right}</h3>
            {P.sec ? <>
              {P.sec.before}
              {P.sec.items.length === 0 && <div style={{ fontSize: 13, color: T.ink500, padding: "12px 0" }}>{P.sec.empty || "Aucun contrôle"}</div>}
              <div className="e-flow-in" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {P.sec.items.map((it, j) => <Item key={it.id} n={(pi + 1) + "." + (j + 1)} it={it} canMark={canMark} onMark={onMark} onDetail={onDetail} cur={canMark && it.id === curId} locked={false} rowRef={el => { rows.current[it.id] = el; }} />)}
              </div></> : P.tail.node}
            <div style={{ display: "flex", gap: 14, marginTop: 28 }}>{pagerBtn(pv)}{pagerBtn(nx, true)}</div>
            {nx && blocked && <div role="status" style={{ fontSize: 12, color: missPb || missOk ? T.red600 : T.ink500, textAlign: "right", marginTop: 6 }}>{missPb ? "Décrivez le problème du NOK « " + missPb.label + " » pour continuer" : missOk ? "Saisissez « " + missOk.okField.label + " » pour continuer" : "Renseignez tous les contrôles de la rubrique pour continuer"}</div>}
          </section>}
          {won && <FamDone text={won.text} sub={won.sub} color={won.color} onEnd={endWon} />}
        </div>
        <aside aria-label="Avancement" className="e-flow-aside" style={{ borderLeft: "1px solid " + T.line, padding: "18px 18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: T.ink500 }}>Contrôle de <PjPlate pj={pj} /></div>
          <div style={{ display: "grid", placeItems: "center" }}><FlowRing v={done} max={total} bad={nok > 0} /></div>
          <FamBars rows={famRows} />
          {canMark && <div style={{ fontSize: 12, color: T.ink500, lineHeight: 2 }}><Kbd>O</Kbd> OK · <Kbd>N</Kbd> NOK · <Kbd>↓</Kbd> ligne suivante</div>}
        </aside>
      </div>
      {foot && <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 20px", borderTop: "1px solid " + T.line }}>
        <span style={{ flex: 1 }} />{foot}
      </div>}
    </div>
  </div>;
}

// Récapitulatif d'une checklist dans la fiche de tests (point 1C) : Renseignés · À reprendre (les NOK en clair) · troisième colonne libre
export function CheckRecap({ done, total, detail, noks, onOpenNok, third }) {
  const col = last => ({ padding: "16px 18px", borderRight: last ? "none" : "1px solid " + T.line, display: "flex", flexDirection: "column", gap: 8, minWidth: 0 });
  const h = { fontSize: 12, color: T.ink500 }, v = { fontFamily: T.fontDisplay, fontSize: 30, fontWeight: 400, lineHeight: 1, fontVariantNumeric: "tabular-nums" };
  return <div className="enogia-ck-recap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", border: "1px solid " + T.line, borderRadius: 12, background: T.card }}>
    <div style={col()}><span style={h}>Renseignés</span><span style={v}>{done} <small style={{ fontSize: 14, color: T.ink500, fontFamily: T.font }}>/ {total}</small></span>{detail && <span style={{ fontSize: 13, color: T.ink700, lineHeight: 1.5 }}>{detail}</span>}</div>
    <div style={col()}><span style={h}>À reprendre</span><span style={{ ...v, color: noks.length ? T.red600 : T.ink500 }}>{noks.length}</span>
      {noks.length ? <span style={{ fontSize: 13, color: T.ink700, lineHeight: 1.5 }}>{noks.slice(0, 4).map((x, i) => <span key={i} style={{ display: "block" }}><b style={{ color: T.red600, fontWeight: 600 }}>{x.label}</b>{x.pb ? " : " + x.pb : ""}</span>)}{noks.length > 4 ? <span style={{ display: "block", color: T.ink500 }}>et {noks.length - 4} autre{noks.length - 4 > 1 ? "s" : ""}</span> : null}</span>
        : <span style={{ fontSize: 13, color: T.ink500 }}>Aucun NOK</span>}
      {noks.length > 0 && onOpenNok && <button type="button" onClick={onOpenNok} style={{ alignSelf: "flex-start", border: "none", background: "transparent", padding: 0, minHeight: 24, color: T.ink900, textDecoration: "underline", textUnderlineOffset: 3, fontSize: 13, fontWeight: 500, fontFamily: T.font, cursor: "pointer" }}>Voir les NOK</button>}</div>
    <div style={col(true)}>{third}</div>
  </div>;
}
