// v729 (maquette maquettes-design/v730-checklists-livret.html, point 1A validé) — fenêtre commune des checklists de Tests (debug et tests) :
// rubriques à gauche avec leur avancement, une ligne par contrôle (nom, consigne en gris, OK / NOK à droite), les champs Problème, Cause,
// Correctif et Temps seulement sur un NOK (trait rouge en tête). Raccourcis : O = OK, N = NOK, S = sans objet, ↓ / ↑ = ligne suivante / précédente.
import React, { useEffect, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, inkOn } from "../theme";
import { checkOn, fxPlay, validated } from "../validateFx"; // v739 : animations de validation
import { IconBtn, PjPlate } from "./SharedUI";
import { DEBUG_FIELDS } from "../debugChecklist";
import { smooth } from "../scrollMode";

const segBtn = (on, bad) => ({ minWidth: 56, height: 34, padding: "0 12px", borderRadius: 8, border: "none", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, cursor: "pointer",
  background: on ? (bad ? T.red600 : T.ink900) : "transparent", color: on ? inkOn(bad ? T.red600 : T.ink900) : T.ink500, // v739 : en sombre l'encre est claire, le texte blanc disparaissait
  boxShadow: on ? "none" : "inset 0 0 0 1px " + T.line });
const fieldS = () => ({ padding: "7px 10px", minHeight: 34, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box", width: "100%", resize: "vertical" });

// Une ligne : item = { id, label, hint, st: "ok" | "nok" | "na" | "", det: { pb, cause, fix, temps }, opt, sub, extra }
function Item({ n, it, canMark, onMark, onDetail, rowRef }) {
  const okRef = useRef(null), markOk = () => { if (it.st !== "ok") checkOn(okRef.current); onMark(it, "ok"); }; // v739 : la coche se dessine sur OK
  const bad = it.st === "nok", showDet = bad || DEBUG_FIELDS.some(([f]) => it.det && it.det[f]);
  const key = e => {
    if (!canMark || e.target !== e.currentTarget) return;
    const k = e.key.toLowerCase();
    if (k === "o") { e.preventDefault(); markOk(); } else if (k === "n") { e.preventDefault(); onMark(it, "nok"); } else if (k === "s" && it.opt) { e.preventDefault(); onMark(it, "na"); }
  };
  return <div ref={rowRef} tabIndex={0} onKeyDown={key} aria-label={it.label} data-ck-row="1"
    style={{ display: "grid", gridTemplateColumns: "24px minmax(0,1fr) auto", gap: "4px 12px", alignItems: "start", padding: "12px 4px 12px 0", borderBottom: "1px solid " + T.line, boxShadow: bad ? "inset 3px 0 0 " + T.red600 : "none", outlineOffset: -2 }}>
    <span style={{ fontSize: 12, color: T.ink500, textAlign: "right", paddingTop: 2, fontVariantNumeric: "tabular-nums" }}>{n}</span>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontWeight: 600, fontSize: FZ.sm, color: bad ? T.red600 : T.ink900, overflowWrap: "anywhere" }}>{it.label}</div>
      {it.hint && <div style={{ fontSize: 13, color: T.ink500, lineHeight: 1.45, marginTop: 2, maxWidth: "76ch", whiteSpace: "pre-line" }}>{it.hint}</div>}
      {it.sub}
    </div>
    <div role="group" aria-label={"Résultat : " + it.label} style={{ display: "inline-flex", gap: 4 }}>
      {it.opt && <button type="button" disabled={!canMark} aria-pressed={it.st === "na"} onClick={() => onMark(it, "na")} title="Sans objet sur cette machine" style={{ ...segBtn(it.st === "na"), minWidth: 44, ...(it.st === "na" ? { background: T.surfaceAlt, color: T.ink900 } : {}) }}>S.O.</button>}
      <button type="button" disabled={!canMark} ref={okRef} aria-pressed={it.st === "ok"} onClick={markOk} style={segBtn(it.st === "ok")}>OK</button>
      <button type="button" disabled={!canMark} aria-pressed={bad} onClick={() => onMark(it, "nok")} style={segBtn(bad, true)}>NOK</button>
    </div>
    {showDet && <div style={{ gridColumn: "2 / 4", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8, marginTop: 6 }}>
      {DEBUG_FIELDS.map(([f, l]) => <label key={f} style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: T.ink500, minWidth: 0 }}>{l}
        <textarea rows={1} disabled={!canMark} key={f + it.id + ((it.det && it.det[f]) || "")} defaultValue={(it.det && it.det[f]) || ""} onBlur={e => { const t = e.target.value.trim(); if (t !== ((it.det && it.det[f]) || "")) onDetail(it, f, t); }} style={fieldS()} /></label>)}
    </div>}
    {it.extra && <div style={{ gridColumn: "2 / 4" }}>{it.extra}</div>}
  </div>;
}

// sections = [{ id, title, items, after, empty }] ; tail = [{ id, title, node, done, total, bad }] (ex. fréquences et vibrations)
export function CheckDialog({ title, pj, lead, head, sections, tail = [], canMark, onMark, onDetail, foot, onClose, done, total, nok, holdEsc }) {
  const main = useRef(null), refs = useRef({}), rows = useRef([]), navRefs = useRef({}), barRef = useRef(null), was = useRef(null);
  const [cur, setCur] = useState((sections[0] && sections[0].id) || "");
  useEffect(() => { const k = e => { if (e.key === "Escape" && !holdEsc) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose, holdEsc]);
  const go = id => { const el = refs.current[id]; setCur(id); if (el && main.current) main.current.scrollTo({ top: el.offsetTop - 8, behavior: smooth() }); };
  const onScroll = () => { const m = main.current; if (!m) return; let best = cur; Object.entries(refs.current).forEach(([id, el]) => { if (el && el.offsetTop - 40 <= m.scrollTop) best = id; }); if (best !== cur) setCur(best); };
  const moveFocus = e => { // ↓ / ↑ d'une ligne à l'autre
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const list = rows.current.filter(Boolean), i = list.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); const nx = list[i + (e.key === "ArrowDown" ? 1 : -1)]; if (nx) { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: "nearest", behavior: smooth() }); }
  };
  const firstEmpty = () => { const el = rows.current.find((x, i) => x && flat[i] && !flat[i].st); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "center", behavior: smooth() }); } };
  const flat = sections.flatMap(s => s.items);
  rows.current = [];
  let n = 0;
  const pct = total ? (done - nok) / total * 100 : 0, pk = total ? nok / total * 100 : 0;
  const nav = [...sections.map(s => { const d = s.items.filter(x => x.st).length, b = s.items.filter(x => x.st === "nok").length; return { id: s.id, title: s.title, d, t: s.items.length, b }; }),
    ...tail.map(t => ({ id: t.id, title: t.title, d: t.done, t: t.total, b: t.bad || 0 }))];
  // v739 : une rubrique qui devient complète (tout renseigné, aucun NOK) s'illumine ; la checklist entière complète sans NOK = étincelles
  // et message — jamais au premier affichage (was = état précédent)
  const doneIds = nav.filter(s => s.t && s.d === s.t && !s.b).map(s => s.id).join("|"), allOk = !!total && done === total && !nok;
  useEffect(() => {
    const p = was.current; was.current = { ids: doneIds, all: allOk }; if (!p) return;
    const before = new Set(p.ids ? p.ids.split("|") : []);
    doneIds.split("|").filter(id => id && !before.has(id)).forEach(id => fxPlay(navRefs.current[id], "e-fx-glowcard"));
    if (allOk && !p.all) validated({ el: barRef.current, big: true, text: title + " : tout est renseigné" });
  }, [doneIds, allOk]); // eslint-disable-line react-hooks/exhaustive-deps -- title ne déclenche rien
  return <div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div role="dialog" aria-modal="true" aria-label={title + " " + pj} style={{ width: "min(1440px,100%)", height: "96dvh", minHeight: 0, display: "flex", flexDirection: "column", ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, fontFamily: T.font, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 20px", borderBottom: "1px solid " + T.line }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>{title}</span><PjPlate pj={pj} />
        {lead && <span style={{ fontSize: 13, color: T.ink500, flex: "1 1 260px", minWidth: 0 }}>{lead}</span>}
        <span style={{ flex: lead ? "0 0 auto" : 1 }} />
        {head}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontSize: 13, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{done} / {total}
          <span ref={barRef} aria-hidden="true" style={{ width: 160, height: 4, borderRadius: 2, background: T.surfaceAlt, display: "flex", overflow: "hidden" }}><i style={{ width: pct + "%", background: T.ink900 }} /><i style={{ width: pk + "%", background: T.red600 }} /></span>
          {nok ? <b style={{ color: T.red600, fontWeight: 600 }}>{nok} NOK</b> : null}</span>
        <IconBtn icon="close" label="Fermer" onClick={onClose} />
      </div>
      <div className="enogia-ck-body" style={{ display: "grid", gridTemplateColumns: "240px minmax(0,1fr)", flex: 1, minHeight: 0 }}>
        <nav aria-label="Rubriques" style={{ borderRight: "1px solid " + T.line, padding: "14px 10px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontSize: 12, color: T.ink500, padding: "4px 10px 6px" }}>Rubriques</div>
          {nav.map(s => { const on = s.id === cur; return <button key={s.id} ref={el => { navRefs.current[s.id] = el; }} type="button" aria-current={on ? "true" : undefined} onClick={() => go(s.id)} className="e-hov" style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline", textAlign: "left", padding: "8px 10px", borderRadius: 8, border: "none", background: on ? T.surface : "transparent", "--e-hov-bg": T.surface, color: on ? T.ink900 : T.ink700, fontWeight: on ? 600 : 500, fontSize: 13, fontFamily: T.font, cursor: "pointer", minHeight: 34 }}>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{s.title}</span>
            <span style={{ fontSize: 12, fontWeight: s.b ? 600 : 500, color: s.b ? T.red600 : s.t && s.d === s.t ? T.emerald600 : T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{s.d} / {s.t}{s.b ? " · " + s.b + " NOK" : ""}</span></button>; })}
        </nav>
        <div ref={main} onScroll={onScroll} onKeyDown={moveFocus} style={{ overflowY: "auto", padding: "4px 24px 24px", minWidth: 0, position: "relative" }}>
          {sections.map(s => { const d = s.items.filter(x => x.st).length;
            return <section key={s.id} ref={el => { refs.current[s.id] = el; }} aria-label={s.title}>
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: "18px 0 4px", display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>{s.title}<span style={{ fontSize: 12, fontWeight: 500, color: T.ink500 }}>{d} sur {s.items.length} renseigné{d > 1 ? "s" : ""}</span>{s.right}</h3>
              {s.before}
              {s.items.length === 0 && <div style={{ fontSize: 13, color: T.ink500, padding: "10px 0", borderBottom: "1px solid " + T.line }}>{s.empty || "Aucun contrôle"}</div>}
              {s.items.map(it => { const i = n++; return <Item key={it.id} n={i + 1} it={it} canMark={canMark} onMark={onMark} onDetail={onDetail} rowRef={el => { rows.current[i] = el; }} />; })}
            </section>; })}
          {tail.map(t => <section key={t.id} ref={el => { refs.current[t.id] = el; }} aria-label={t.title} style={{ marginTop: 18 }}>{t.node}</section>)}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 20px", borderTop: "1px solid " + T.line }}>
        {canMark && <span style={{ fontSize: 12, color: T.ink500 }}>Raccourcis sur une ligne : O = OK, N = NOK, ↓ = ligne suivante</span>}
        <span style={{ flex: 1 }} />
        {canMark && done < total && <button type="button" onClick={firstEmpty} style={{ minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: "transparent", color: T.ink900, fontSize: 13, fontWeight: 500, fontFamily: T.font, cursor: "pointer" }}>Aller au premier vide</button>}
        {foot}
      </div>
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
