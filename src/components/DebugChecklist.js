// v264 (demandé : « une checklist de debug dans l'onglet Tests, un système de cochage de cellule par ligne, pour chaque machine, au
// début des phases de tests ; le testeur la remplit et la signe ; exportée sous le même format ») : étape « Checklist de debug » de la
// fiche de tests d'un PJ (résumé + fenêtre de saisie ligne par ligne) et export PDF (v272, à la forme du modèle PI105-047-XX0003).
import React, { useState } from "react";
import { T, FZF as FZ } from "../theme";
import { DEBUG_DOC, debugProgress, setDebugRow, debugSections } from "../debugChecklist";
import { openDebugPdf } from "../debugPdf"; // v272 : export PDF seulement (le Word de la V264 est retiré)
import { vibRows, vibOver, vibProgress, vibSpeeds, speedRange, freqStatus, speedProgress } from "../testFiche";
import { VibBlock } from "./TestFiche";
import { CheckDialog, CheckRecap } from "./CheckList";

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
  const [focusNok, setFocusNok] = useState(false);
  const noks = sections.flatMap(sx => sx.items.filter(it => rows[it.id] && rows[it.id].r === "nok").map(it => ({ label: it.label, pb: rows[it.id].pb })));
  const extra = [...vibRows(vibModel, r.gamme).filter(x => vibOver((debug.vib || {})[x.id], x.limit)).map(x => ({ label: "Vibrations " + x.label, pb: "au-dessus de la limite" })), ...(spr.out ? [{ label: "Vitesses turbines", pb: spr.out + " hors plage" }] : [])];
  const firstTodo = (sections.find(sx => sx.items.some(it => !(rows[it.id] && rows[it.id].r))) || {}).title;
  // v729 (maquette V730, point 1C) : récapitulatif en trois colonnes, les NOK en clair, une seule action « Continuer »
  return (<div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
      <button type="button" onClick={exportWord} disabled={busy} style={btn(true, true)}>Exporter en PDF</button>
      <button type="button" onClick={() => { setFocusNok(false); setOpen(true); }} style={{ ...btn(false), border: "1px solid " + T.line, color: T.ink900 }}>{canMark ? (pr.done ? (firstTodo ? "Continuer · " + firstTodo : "Relire la checklist") : "Remplir la checklist") : "Voir la checklist"}</button>
    </div>
    <CheckRecap done={pr.done} total={pr.total} noks={[...noks, ...extra]} onOpenNok={() => { setFocusNok(true); setOpen(true); }}
      detail={<>{sections.filter(sx => sx.items.some(it => rows[it.id] && rows[it.id].r)).map(sx => sx.title + " " + sx.items.filter(it => rows[it.id] && rows[it.id].r).length + " / " + sx.items.length).join(", ") || "Rien de renseigné"}<span style={{ display: "block", color: vpr.over || spr.out ? T.red600 : T.ink500 }}>Vibrations {vpr.done} / {vpr.total}{spr.total ? " · vitesses " + spr.done + " / " + spr.total + (spr.out ? " (" + spr.out + " hors plage)" : "") : ""}</span></>}
      third={<><span style={{ fontSize: 12, color: T.ink500 }}>Signature</span>{pr.signed ? <><span style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 400, color: T.emerald600 }}>Signée</span><span style={{ fontSize: 13, color: T.ink700 }}>le {fd((debug.signed.at || "").slice(0, 10))} par {debug.signed.name}</span></>
        : <><span style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 400 }}>Pas encore signée</span><span style={{ fontSize: 13, color: T.ink500 }}>{pr.done < pr.total ? "Encore " + (pr.total - pr.done) + " contrôle" + (pr.total - pr.done > 1 ? "s" : "") + " à renseigner" : "Prête à signer"}</span></>}</>} />
    {err && <div role="alert" style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{err}</div>}
    {open && <DebugChecklistDialog {...{ r, plan, saveTests, canMark, who, signApi, SignForm, model, saveModel, vibModel, focusNok, onExport: exportWord, onClose: () => setOpen(false), onNext: onNext ? () => { setOpen(false); onNext(); } : null }} />}
  </div>);
}

function DebugChecklistDialog({ r, plan, saveTests, canMark, who, signApi, SignForm, model, saveModel, vibModel, focusNok, onExport, onClose, onNext }) {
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
  return <CheckDialog title={focusNok ? "Checklist de debug · NOK" : "Checklist de debug"} pj={r.pj} holdEsc={sigOpen} canMark={canMark} done={pr.done} total={pr.total} nok={pr.nok} onClose={onClose} flow={{ at: 1, done: [!!(plan.book && plan.book.signed), !!debug.signed] }}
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
