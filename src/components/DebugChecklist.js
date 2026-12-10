// v264 (demandé : « une checklist de debug dans l'onglet Tests, un système de cochage de cellule par ligne, pour chaque machine, au
// début des phases de tests ; le testeur la remplit et la signe ; exportée sous le même format ») : étape « Checklist de debug » de la
// fiche de tests d'un PJ (résumé + fenêtre de saisie ligne par ligne) et export PDF (v272, à la forme du modèle PI105-047-XX0003).
import React, { useState } from "react";
import { T, FZF as FZ, btn as themeBtn } from "../theme";
import { linkBtn } from "./SharedUI";
import { DEBUG_DOC, debugProgress, setDebugRow, debugSections } from "../debugChecklist";
import { openDebugPdf } from "../debugPdf"; // v272 : export PDF seulement (le Word de la V264 est retiré)
import { vibRows, vibOver, vibProgress, vibSpeeds, speedRange, freqStatus, speedProgress } from "../testFiche";
import { VibBlock } from "./TestFiche";
import { CheckDialog } from "./CheckList";

const todayIso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "—");
// v727 (Encre) : seul le bouton principal a un aplat ; les autres sont du texte
const btn = (primary, ghost) => ({ padding: "6px 10px", minHeight: 32, borderRadius: 8, border: "1px solid " + (primary && !ghost ? T.ink900 : "transparent"), background: primary && !ghost ? T.ink900 : "transparent", color: primary && !ghost ? T.card : T.ink700, fontSize: FZ.sm, fontWeight: primary && !ghost ? 600 : 500, cursor: "pointer", fontFamily: T.font });
const field = () => ({ padding: "4px 6px", minHeight: 28, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.xs, fontFamily: T.font, boxSizing: "border-box", width: "100%" });

// Résumé dans la fiche de tests du PJ : avancement, NOK, signature, boutons
// v338 (demandé : « mettre les fréquences turbines dans la checklist de debug ») : bloc « Fréquences turbines et vibrations » dans la fenêtre
// de la checklist (après les contrôles) et dans le PDF ; vibModel = planning/tests.vibModel (Tests › Checklists).
export function DebugChecklistStep({ r, plan, saveTests, canMark, who, signApi, SignForm, model, saveModel, vibModel, autoOpen, onNext }) {
  const [open, setOpen] = useState(!!autoOpen), [busy] = useState(false), [err, setErr] = useState(""); // v741 : ouverte d'office après la signature du livret
  const debug = (plan && plan.debug) || {}, sections = debugSections(model), pr = debugProgress(debug, sections);
  const exportWord = () => {
    setErr("");
    const ok = openDebugPdf(async () => {
      let sign = null;
      if (debug.signed && signApi) { const imgs = (await signApi.load(r.pj)) || {}; sign = imgs.debug ? { ...debug.signed, img: imgs.debug.img } : debug.signed; }
      const vv = debug.vib || {}, vib = vibRows(vibModel, r.gamme).map(x => { const o = vibOver(vv[x.id], x.limit); return x.na ? { ...x, freq: "N/A", limit: "", val: "N/A", res: "N/A" } : { ...x, val: vv[x.id] || "", res: o == null ? "" : o ? "NOK" : "OK" }; });
      const sps = vibSpeeds(vibModel), sv = debug.spd || {}, spd = sps.length ? { speeds: sps.map(s => s.label), rows: vibRows(vibModel, r.gamme).map(x => ({ label: x.label, cells: sps.map(sp => { const val = x.na ? "N/A" : (sv[x.id] && sv[x.id][sp.id]) || "", rg = x.na ? {} : speedRange(vibModel, x.id, sp.id); return { val, min: rg.min, max: rg.max, st: x.na ? "empty" : freqStatus(val, rg) }; }) })) } : null;
      return { pj: r.pj, date: debug.date || todayIso(), name: debug.name || who, debug, sign, sections, vib, spd };
    });
    if (!ok) setErr("Le navigateur a bloqué la fenêtre du PDF : autorisez les fenêtres pour ce site.");
  };
  const vpr = vibProgress(debug, vibRows(vibModel, r.gamme)), spr = speedProgress(debug, vibModel, r.gamme), rows = debug.rows || {};
  const [focusNok, setFocusNok] = useState(false), [start, setStart] = useState(null);
  // v799 (demandé : « le total ne prend pas en compte le bloc vibrations turbines ; un bouton plus clair pour revenir sur la checklist,
  // un peu comme les signatures sur les documents, plus lisible et une étape obligatoire ») : même forme que le livret de configuration —
  // couverture du document, rubriques (vitesses et vibrations comprises) qui s'ouvrent sur place, « Reprendre », signature obligatoire
  const vibT = vpr.total + spr.total, vibD = vpr.done + spr.done, vibBad = vpr.over + spr.out;
  const tot = pr.total + vibT, dn = pr.done + vibD, bad = pr.nok + vibBad, left = tot - dn;
  const rubs = [...sections.map(sx => { const d = sx.items.filter(it => rows[it.id] && rows[it.id].r).length, k = sx.items.filter(it => rows[it.id] && rows[it.id].r === "nok").length; return { id: sx.id, title: sx.title, d, t: sx.items.length, bad: k, w: k ? k + " NOK" : "" }; }),
    ...(vibT ? [{ id: "tail-vibfreq", title: "Vitesses et vibrations", d: vibD, t: vibT, bad: vibBad, w: [vpr.over ? vpr.over + " vibration" + (vpr.over > 1 ? "s" : "") + " haute" + (vpr.over > 1 ? "s" : "") : "", spr.out ? spr.out + " hors plage" : ""].filter(Boolean).join(" · ") }] : [])];
  const next = rubs.find(x => x.d < x.t), changedAfter = debug.signed && debug.at && debug.at > debug.signed.at;
  const openAt = id => { setFocusNok(false); setStart(id || null); setOpen(true); };
  return (<div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(160px,200px) minmax(0,1fr)", gap: 24, alignItems: "start" }} className="enogia-book-cover">
      <button type="button" onClick={() => openAt(next && next.id)} aria-label={"Ouvrir la checklist de debug de " + r.pj}
        style={{ position: "relative", aspectRatio: "210 / 297", borderRadius: "4px 12px 12px 4px", background: T.navy700 || T.teal500, color: T.onFill, padding: "20px 14px 14px 22px", boxShadow: T.shadowLg, border: "none", textAlign: "left", cursor: "pointer", fontFamily: T.font }}>
        <span aria-hidden="true" style={{ position: "absolute", left: 9, top: 0, bottom: 0, width: 2, background: "color-mix(in srgb, " + T.card + " 22%, transparent)" }} />
        <span style={{ display: "block", fontSize: 12, opacity: 0.8 }}>{DEBUG_DOC.title} · version {DEBUG_DOC.version}</span>
        <span style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, lineHeight: 1.12, margin: "10px 0 6px" }}>Checklist de debug</span>
        <span style={{ display: "block", fontSize: 12, opacity: 0.85 }}>{r.pj}{r.gamme ? " · " + r.gamme : ""}</span>
        <span style={{ position: "absolute", left: 22, right: 14, bottom: 12, fontSize: 12, opacity: 0.85, display: "flex", justifyContent: "space-between" }}><span>{pr.signed ? "Signée" : "À signer"}</span><span>{dn} / {tot}</span></span>
      </button>
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZ.sm }}><b style={{ color: T.ink900 }}>{dn} / {tot} renseignés</b><span style={{ color: bad ? T.red600 : T.ink500, fontWeight: 600 }}>{bad} NOK</span><span style={{ color: T.ink500 }}>{left} à faire</span></div>
          <div role="progressbar" aria-label="Lignes renseignées" aria-valuenow={tot ? Math.round(dn / tot * 100) : 0} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", marginTop: 6 }}><i style={{ display: "block", height: "100%", width: (tot ? dn / tot * 100 : 0) + "%", background: T.emerald500 }} /></div>
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid " + T.line }}>
          {rubs.map((x, i) => <li key={x.id}><button type="button" onClick={() => openAt(x.id)} style={{ width: "100%", display: "flex", gap: 12, padding: "9px 2px", minHeight: 40, border: "none", borderBottom: "1px solid " + T.line, background: "transparent", fontSize: FZ.sm, color: T.ink900, cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
            <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, color: T.ink500, minWidth: 18 }}>{i + 1}</span><span style={{ flex: 1, minWidth: 0 }}>{x.title}</span>
            <em style={{ fontStyle: "normal", color: x.bad ? T.red600 : x.d === x.t ? T.emerald600 : T.ink500, fontWeight: x.bad ? 600 : 500, fontVariantNumeric: "tabular-nums" }}>{x.w ? x.w + " · " : ""}{x.d === x.t ? "✓ " : ""}{x.d} / {x.t}</em></button></li>)}
        </ol>
        <div style={{ borderTop: "2px solid " + (pr.signed && !changedAfter ? T.emerald600 : T.ink900), paddingTop: 10, display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: T.ink500, minWidth: 70 }}>Signature</span>
          {pr.signed ? <span style={{ fontSize: FZ.sm, color: changedAfter ? T.amber600 : T.emerald600, fontWeight: 600 }}>{changedAfter ? "Modifiée depuis la signature : à signer de nouveau" : "✓ Signée le " + fd((debug.signed.at || "").slice(0, 10)) + " par " + debug.signed.name}</span>
            : <span style={{ fontSize: FZ.sm, color: T.ink900 }}><b style={{ fontWeight: 600 }}>Obligatoire</b><span style={{ color: T.ink500 }}> · {left ? "encore " + left + " ligne" + (left > 1 ? "s" : "") + " à renseigner, puis signer" : "tout est renseigné : prête à signer"}, avant la checklist de tests</span></span>}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" onClick={() => openAt(next && next.id)} style={themeBtn("sec", "md")}>{canMark ? (dn ? (next ? "Reprendre la checklist · " + next.title : pr.signed && !changedAfter ? "Relire la checklist" : "Relire et signer") : "Remplir la checklist") : "Voir la checklist"}</button>
          {bad > 0 && <button type="button" onClick={() => { setFocusNok(true); setStart(null); setOpen(true); }} style={{ ...linkBtn(), fontSize: 13, color: T.red600 }}>Voir les NOK ({bad})</button>}
          <button type="button" onClick={exportWord} disabled={busy} style={btn(true, true)}>Exporter en PDF</button>
        </div>
      </div>
    </div>
    {err && <div role="alert" style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{err}</div>}
    {open && <DebugChecklistDialog {...{ r, plan, saveTests, canMark, who, signApi, SignForm, model, saveModel, vibModel, focusNok, start, onExport: exportWord, onClose: () => setOpen(false), onNext: onNext ? () => { setOpen(false); onNext(); } : null }} />}
  </div>);
}

function DebugChecklistDialog({ r, plan, saveTests, canMark, who, signApi, SignForm, model, saveModel, vibModel, focusNok, start, onExport, onClose, onNext }) {
  const debug = (plan && plan.debug) || {}, rows = debug.rows || {}, sections = debugSections(model), pr = debugProgress(debug, sections);
  const [sigOpen, setSigOpen] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const save = d => saveTests({ ...plan, debug: { date: debug.date || todayIso(), name: debug.name || who, ...d } });
  const setRow = (id, patch) => save(setDebugRow(debug, id, patch));
  const setHead = patch => save({ ...debug, ...patch, at: new Date().toISOString() });
  const sign = async (name, fn, img) => {
    if (!signApi) { setErr("Signature indisponible."); return; }
    setBusy(true); setErr("");
    const at = new Date().toISOString(), ok = await signApi.save(r.pj, "debug", { name, fn, at, img });
    if (ok !== false) { await save({ ...debug, signed: { name, fn, at } }); setSigOpen(false); } else setErr("La signature n'a pas pu être enregistrée.");
    setBusy(false);
  };
  const changedAfter = debug.signed && debug.at && debug.at > debug.signed.at;
  // v729 (maquette V730, point 1A) : une ligne par contrôle, OK / NOK à droite, détails seulement sur un NOK
  const vr = vibRows(vibModel, r.gamme), vpr = vibProgress(debug, vr), spr = speedProgress(debug, vibModel, r.gamme);
  // v752 (demandé : « impossible de valider le debug si tout n'est pas rempli ») : contrôles, vibrations et fréquences
  const empty = (pr.total - pr.done) + Math.max(0, (vpr.total || 0) - (vpr.done || 0)) + Math.max(0, (spr.total || 0) - (spr.done || 0)), emptyWhy = empty ? "Encore " + empty + " ligne" + (empty > 1 ? "s" : "") + " à remplir avant de signer" : "";
  const secs = sections.map(s => ({ id: s.id, title: s.title, items: s.items.filter(it => !focusNok || (rows[it.id] && rows[it.id].r === "nok")).map(it => ({ id: it.id, label: it.label, hint: it.hint, opt: it.opt, st: (rows[it.id] && rows[it.id].r) || "", det: rows[it.id] || {} })) })).filter(s => !focusNok || s.items.length);
  return <CheckDialog title={focusNok ? "Checklist de debug · NOK" : "Checklist de debug"} pj={r.pj} holdEsc={sigOpen} canMark={canMark} done={pr.done + vpr.done + spr.done} total={pr.total + vpr.total + spr.total} nok={pr.nok + vpr.over + spr.out} start={focusNok ? null : start} onClose={onClose} flow={{ at: 1, done: [!!(plan.book && plan.book.signed), !!debug.signed] }}
    lead={DEBUG_DOC.title + " · version " + DEBUG_DOC.version}
    head={<><label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink500 }}>Date<input type="date" disabled={!canMark} value={debug.date || todayIso()} onChange={e => setHead({ date: e.target.value })} style={{ ...field(), width: 140, fontSize: 13 }} /></label>
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink500 }}>Testeur<input disabled={!canMark} key={"n" + (debug.name || who)} defaultValue={debug.name || who} onBlur={e => { const v = e.target.value.trim(); if (v !== (debug.name || who)) setHead({ name: v }); }} style={{ ...field(), width: 180, fontSize: 13 }} /></label></>}
    sections={secs} onMark={(it, v) => setRow(it.id, { r: v })} onDetail={(it, f, v) => setRow(it.id, { [f]: v })}
    tail={focusNok ? [] : [{ id: "tail-vibfreq", title: "Vitesses et vibrations", done: vpr.done + spr.done, total: vpr.total + spr.total, bad: vpr.over + spr.out, node: <VibBlock plan={plan} gamme={r.gamme} rows={vr} model={vibModel} canMark={canMark} saveTests={saveTests} who={who} canAdmin={!!saveModel} /> }]}
    foot={<>
      {debug.signed ? <span style={{ fontSize: 12, fontWeight: 500, color: changedAfter ? T.amber600 : T.emerald600 }}>Signée le {fd(debug.signed.at.slice(0, 10))} par {debug.signed.name}{changedAfter ? " · modifiée depuis, à signer de nouveau" : ""}</span> : null}
      {err && <span role="alert" style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{err}</span>}
      <button type="button" onClick={onExport} style={btn(true, true)}>Exporter en PDF</button>
      {canMark && !sigOpen && <button type="button" disabled={busy || !!empty} title={emptyWhy || undefined} onClick={() => setSigOpen(true)} style={btn(true, !!debug.signed && !changedAfter)}>{debug.signed ? "Signer de nouveau" : "Signer la checklist"}</button>}
      {canMark && !sigOpen && empty > 0 && <span role="status" style={{ fontSize: 12, color: T.ink500 }}>{emptyWhy}</span>}
      {onNext && debug.signed && !changedAfter && !sigOpen && <button type="button" onClick={onNext} style={btn(true)}>Continuer : checklist de tests →</button>}
      {sigOpen && <div style={{ width: "100%" }}><SignForm init={{ name: debug.name || who, fn: (debug.signed && debug.signed.fn) || "" }} busy={busy} onCancel={() => setSigOpen(false)} onSave={sign} /></div>}
    </>} />;
}
