// v280 (demandé : « pour les tests, une page où je peux importer une checklist et ajouter ou modifier des lignes ; le rendre impossible
// sur les PJ ») : Tests › Checklists (administrateurs) — le modèle de la checklist de debug, section par section : renommer, ajouter,
// supprimer, déplacer ; contrôle, consigne, « Option » (S.O. possible). Import d'un Word au format du modèle ou d'un texte collé
// depuis Excel, avec aperçu ; « Remplacer » ou « Ajouter à la suite ». Rien n'est écrit avant « Enregistrer ».
// Données : planning/tests.debugModel.sections (lu par toutes les fiches de tests et par l'export PDF).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, btn as themeBtn } from "../theme";
import { DEBUG_DOC, debugSections } from "../debugChecklist";
import { parseDocxXml, parseChecklistText, docxDocumentXml, zipFiles } from "../checklistImport";
import { parseManual, bookStepsOf, bookImages, slug } from "../manualImport";
import { vibRows, vibSpeeds } from "../testFiche";
import { askConfirm } from "../confirm";
import { BookReader } from "./TestFiche";
import { BookEditor } from "./BookEditor";
import { BookVersions } from "./BookVersions"; // v752
import { pinPlan } from "../bookVersions";
import { shrink } from "../bookImg";
import { useUnsavedGuard } from "../unsavedGuard";
import { useIsPhone } from "../useIsPhone";
import { AF } from "../autoFocusOk";
import { notify, Chip, Tabs } from "./SharedUI";
import { MoreMenu } from "./MoreMenu"; // v758
import { usePointerDnD } from "../pointerDrag";
import { OrderGrip, dropLine } from "./OrderGrip"; // v864

const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const btn = (primary, ghost) => ({ padding: "0 12px", minHeight: 32, borderRadius: 8, border: "1px solid " + (primary && !ghost ? T.ink900 : T.line), background: primary && !ghost ? T.ink900 : T.card, color: primary && !ghost ? T.card : T.ink700, fontSize: FZ.sm, fontWeight: 600, cursor: "pointer", fontFamily: T.font });
const field = { padding: "4px 8px", minHeight: 30, borderRadius: 8, get border() { return "1px solid " + T.line; }, get background() { return T.card; }, get color() { return T.ink900; }, fontSize: FZ.sm, get fontFamily() { return T.font; }, boxSizing: "border-box", width: "100%"  }; // v346 : accesseurs (suivent le clair / sombre)
const mini = { get border() { return "1px solid " + T.line; }, get background() { return T.card; }, get color() { return T.ink700; }, borderRadius: 8, minWidth: 28, minHeight: 28, cursor: "pointer", get fontFamily() { return T.font; }, fontSize: 13  }; // v346 : accesseurs (suivent le clair / sombre)

function ImportDialog({ onApply, onClose }) {
  const [txt, setTxt] = useState(""), [res, setRes] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const pick = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setErr(""); setBusy(true);
    try { const r = /\.docx$/i.test(f.name) ? parseDocxXml(await docxDocumentXml(await f.arrayBuffer())) : parseChecklistText(await f.text()); setRes(r); if (!r.length) setErr("Aucun contrôle reconnu dans ce fichier."); }
    catch (x) { setRes(null); setErr("Lecture impossible : " + x.message); }
    setBusy(false); };
  const fromText = () => { const r = parseChecklistText(txt); setRes(r); setErr(r.length ? "" : "Aucun contrôle reconnu : une ligne par contrôle « Section ; Contrôle ; Consigne ; Option »."); };
  const n = (res || []).reduce((a, s) => a + s.items.length, 0);
  return (<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label="Importer une checklist" style={{ width: "min(720px,100%)", maxHeight: "90dvh", overflow: "auto", ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, padding: "16px 18px", fontFamily: T.font, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 20, fontWeight: 600 }}>Importer une checklist</div>
      <div style={{ fontSize: 13, color: T.ink500, lineHeight: 1.5 }}>Un document Word au format du modèle ({DEBUG_DOC.ref}) : chaque ligne de tableau dont les colonnes 2 et 3 sont « OK » et « NOK » ouvre une section ; les lignes suivantes sont les contrôles (1re colonne) et leur consigne (dernière colonne).<br />Ou un tableau Excel / CSV : <b>Section ; Contrôle ; Consigne ; Option</b> (une ligne par contrôle).</div>
      <input type="file" accept=".docx,.csv,.txt" onChange={pick} aria-label="Fichier de checklist" disabled={busy} />
      <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={5} placeholder={"Ou collez ici depuis Excel :\nSorties\tVentilateur circuit de cooling\tActiver le ventilateur…\t"} aria-label="Checklist collée" style={{ ...field, resize: "vertical", fontFamily: T.fontMono, fontSize: 12 }} />
      <div><button type="button" style={btn(false, true)} disabled={!txt.trim()} onClick={fromText}>Lire le texte collé</button></div>
      {err && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZ.sm }}>{err}</div>}
      {res && res.length > 0 && <div style={{ border: "1px solid " + T.line, borderRadius: 8, padding: "8px 10px", maxHeight: 260, overflow: "auto" }}>
        <div style={{ fontWeight: 600, fontSize: FZ.sm, marginBottom: 4 }}>{res.length} section{res.length > 1 ? "s" : ""} · {n} contrôle{n > 1 ? "s" : ""}</div>
        {res.map(s => <div key={s.id} style={{ fontSize: 13, marginBottom: 4 }}><b>{s.title}</b> <span style={{ color: T.ink500 }}>({s.items.length})</span> — <span style={{ color: T.ink700 }}>{s.items.slice(0, 4).map(i => i.label).join(", ")}{s.items.length > 4 ? "…" : ""}</span></div>)}
      </div>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button type="button" style={btn(false, true)} onClick={onClose}>Annuler</button>
        <button type="button" style={btn(true, true)} disabled={!n} onClick={() => onApply(res, "append")}>Ajouter à la suite</button>
        <button type="button" style={btn(true)} disabled={!n} onClick={() => onApply(res, "replace")}>Remplacer la liste</button>
      </div>
    </div>
  </div>);
}

// v758 (audit Tests, maquette v758 validée) : la checklist se lit (contrôle en encre, consigne en gris dessous, « option, peut être sans
// objet ») ; un clic ouvre une seule ligne en modification (contrôle, consigne, bascule « Contrôle optionnel », « Terminé ») ; ↑ ↓ et
// « Retirer » au survol (e-act) ; titre de section renommé au clic ; « Enregistré » en texte, « Importer… » et « Modèle d'origine »
// dans le menu ⋯. Rien n'est écrit avant « Enregistrer » (comme avant).
function DebugModelView({ doc, commit }) {
  const phone = useIsPhone();
  const saved = useMemo(() => debugSections(doc && doc.debugModel), [doc]);
  const [secs, setSecs] = useState(saved), [dirty, setDirty] = useState(false), [imp, setImp] = useState(false), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const [ed, setEd] = useState(null), [edS, setEdS] = useState(null);
  useEffect(() => { if (!dirty) setSecs(saved); }, [saved, dirty]);
  useUnsavedGuard(dirty); // v340
  const clone = s => s.map(x => ({ ...x, items: x.items.map(i => ({ ...i })) }));
  const upd = fn => { setSecs(s => fn(clone(s))); setDirty(true); };
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = arr.slice(); [c[i], c[j]] = [c[j], c[i]]; return c; };
  const dnd = usePointerDnD(); // v864 : poignée ⋮⋮ des contrôles
  const moveItemTo = (si, from, to) => { if (from !== to) upd(a => { const [x] = a[si].items.splice(from, 1); a[si].items.splice(to, 0, x); return a; }); };
  const save = async () => { setBusy(true); const ok = await commit({ debugModel: { sections: secs, at: new Date().toISOString() } }); setBusy(false); if (ok !== false) { setDirty(false); setEd(null); setEdS(null); setMsg({ t: "Checklist enregistrée : elle s'applique à toutes les machines." }); } else setMsg({ t: "L'enregistrement a échoué.", bad: true }); };
  const reset = async () => { if (!(await askConfirm({ title: "Revenir au modèle Word d'origine ?", message: "Modèle " + DEBUG_DOC.ref + ". Les lignes ajoutées ou modifiées seront perdues pour toutes les machines.", confirmLabel: "Revenir au modèle d'origine", danger: true }))) return; setBusy(true); const ok = await commit({ debugModel: null }); setBusy(false); if (ok !== false) { setDirty(false); setMsg({ t: "Modèle d'origine rétabli." }); } };
  const removeItem = (si, ii) => { const before = clone(secs), it = secs[si].items[ii]; upd(a => { a[si].items = a[si].items.filter((_, k) => k !== ii); return a; }); notify("« " + it.label + " » retiré (rien n'est enregistré avant « Enregistrer »)", "info", { label: "Annuler", onClick: () => setSecs(before) }); };
  const removeSec = async si => { const s = secs[si]; if (await askConfirm({ title: "Retirer la section « " + s.title + " » ?", message: "Ses " + s.items.length + " contrôles seront retirés du modèle (rien n'est enregistré avant « Enregistrer »).", confirmLabel: "Retirer la section", danger: true })) upd(a => a.filter((_, k) => k !== si)); };
  const total = secs.reduce((a, s) => a + s.items.length, 0);
  const act = { border: "none", background: "transparent", color: T.ink700, cursor: "pointer", fontFamily: T.font, fontSize: 12, fontWeight: 500, minHeight: 28, minWidth: 24, padding: "0 2px", textDecoration: "underline", textUnderlineOffset: 3 };
  const arrow = (on, lab, fn) => <button type="button" aria-label={lab} disabled={!on} onClick={e => { e.stopPropagation(); fn(); }} style={{ ...act, textDecoration: "none", opacity: on ? 1 : 0.35 }}>{lab.startsWith("Monter") ? "↑" : "↓"}</button>;
  const fld = { ...field, border: "1px solid " + T.ink300, minHeight: 34, lineHeight: 1.5 };
  const lbl = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 };
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 320px" }}>
        <h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900 }}>Checklist de debug · modèle</h2>
        <div style={{ fontSize: 13, color: T.ink500 }}>{secs.length} sections · {total} contrôles{phone ? "" : " · s'applique à toutes les machines (fiche de tests et export PDF) ; elle ne se modifie qu'ici, pas depuis un PJ"}</div>
      </div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
        {dirty ? <><button type="button" onClick={() => { setSecs(saved); setDirty(false); setEd(null); setEdS(null); }} style={{ ...act, textDecoration: "none", fontSize: 13 }}>Annuler les modifications</button>
          <button type="button" style={themeBtn("pri", "sm")} disabled={busy} onClick={save}>{busy ? "Enregistrement…" : "Enregistrer"}</button></>
          : <span style={{ fontSize: 13, color: T.ink500 }}>Enregistré</span>}
        <MoreMenu label="Autres actions de la checklist" items={[{ label: "Importer une checklist…", onClick: () => setImp(true) }, { label: "Revenir au modèle d'origine", onClick: reset, danger: true, disabled: busy }]} />
      </span>
    </div>
    {msg && <div role="status" style={{ fontSize: FZ.sm, fontWeight: 600, color: msg.bad ? T.red600 : T.emerald600 }}>{msg.t}</div>}
    {secs.map((s, si) => <section key={s.id} aria-label={"Section " + s.title} style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden" }}>
      <div className="e-act-scope" style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "12px 16px 8px", flexWrap: "wrap" }}>
        {edS === s.id ? <input autoFocus={AF} value={s.title} onChange={e => upd(a => { a[si].title = e.target.value; return a; })} onBlur={() => setEdS(null)} onKeyDown={e => { if (e.key === "Enter" || e.key === "Escape") setEdS(null); }} aria-label="Titre de la section" style={{ ...fld, fontWeight: 600, maxWidth: 420 }} />
          : <button type="button" onClick={() => setEdS(s.id)} title="Renommer la section" style={{ border: "none", background: "transparent", padding: 0, fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600, color: T.ink900, cursor: "text", textAlign: "left" }}>{s.title || "Section sans titre"}</button>}
        <span style={{ fontSize: 13, color: T.ink500 }}>{s.items.length} contrôle{s.items.length > 1 ? "s" : ""}</span>
        <span className="e-act" style={{ marginLeft: "auto", display: "inline-flex", gap: 6, alignItems: "center" }}>
          {arrow(si > 0, "Monter la section " + s.title, () => upd(a => move(a, si, -1)))}{arrow(si < secs.length - 1, "Descendre la section " + s.title, () => upd(a => move(a, si, 1)))}
          <button type="button" onClick={() => removeSec(si)} style={act} aria-label={"Retirer la section " + s.title}>Retirer</button></span>
      </div>
      {s.items.map((it, ii) => { const last = ii === s.items.length - 1;
        if (ed === it.id) return (<div key={it.id} onKeyDown={e => { if (e.key === "Escape") setEd(null); }} style={{ display: "grid", gridTemplateColumns: phone ? "1fr" : "44px minmax(0,1fr) 190px", gap: 14, padding: "12px 16px", borderTop: "1px solid " + T.line, background: T.surface, boxShadow: "inset 3px 0 0 " + T.ink900, alignItems: "start" }}>
          {!phone && <span style={{ textAlign: "right", color: T.ink500, fontSize: 13, paddingTop: 22, fontVariantNumeric: "tabular-nums" }}>{ii + 1}</span>}
          <div style={{ display: "grid", gridTemplateColumns: phone ? "1fr" : "minmax(0,.7fr) minmax(0,1.6fr)", gap: 10 }}>
            <label style={lbl}>Contrôle<input autoFocus={AF} value={it.label} onChange={e => upd(a => { a[si].items[ii].label = e.target.value; return a; })} onKeyDown={e => { if (e.key === "Enter") setEd(null); }} style={{ ...fld, fontWeight: 600 }} /></label>
            <label style={lbl}>Consigne<textarea value={it.hint} rows={Math.min(5, Math.max(2, String(it.hint).split("\n").length))} onChange={e => upd(a => { a[si].items[ii].hint = e.target.value; return a; })} style={{ ...fld, resize: "vertical" }} /></label>
          </div>
          <div style={{ display: "flex", flexDirection: phone ? "row" : "column", alignItems: phone ? "center" : "flex-end", gap: 10, flexWrap: "wrap" }}>
            <Chip toggle on={!!it.opt} onClick={() => upd(a => { a[si].items[ii].opt = !a[si].items[ii].opt; return a; })} title="Un contrôle optionnel peut être marqué « sans objet » sur une machine">Contrôle optionnel</Chip>
            <button type="button" onClick={() => setEd(null)} style={themeBtn("pri", "sm")}>Terminé</button>
          </div>
        </div>);
        return (<div key={it.id} className="e-act-scope e-hov" data-order-row="1" {...(phone ? {} : dnd.dropProps("ck:" + it.id, d => d.s === si && d.id !== it.id, d => moveItemTo(si, d.i, ii)))} onClick={() => { setEd(it.id); setEdS(null); }} style={{ display: "grid", gridTemplateColumns: phone ? "24px minmax(0,1fr)" : "44px minmax(0,1fr) 130px", gap: phone ? 8 : 14, padding: phone ? "9px 12px" : "9px 16px", borderTop: "1px solid " + T.line, alignItems: "start", cursor: "pointer", ...dropLine(dnd, "ck:" + it.id, ii) }}>
          {phone ? <span style={{ textAlign: "right", color: T.ink500, fontSize: 13, fontVariantNumeric: "tabular-nums", paddingTop: 1 }}>{ii + 1}</span>
            : <span style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", gap: 2, color: T.ink500, fontSize: 13, fontVariantNumeric: "tabular-nums", marginTop: -3 }}><OrderGrip dnd={dnd} payload={{ s: si, i: ii, id: it.id }} label={"Changer la place du contrôle " + it.label} onStep={d => upd(a => { a[si].items = move(a[si].items, ii, d); return a; })} /><span style={{ paddingTop: 4 }}>{ii + 1}</span></span>}
          <div style={{ minWidth: 0 }}>
            <button type="button" onClick={e => { e.stopPropagation(); setEd(it.id); setEdS(null); }} aria-label={"Modifier le contrôle " + it.label} style={{ border: "none", background: "transparent", padding: 0, textAlign: "left", fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, color: T.ink900, cursor: "pointer" }}>{it.label || "Contrôle sans nom"}</button>
            {it.opt && <span style={{ fontSize: 12, color: T.ink500 }}> · option, peut être sans objet</span>}
            {it.hint && <div style={{ fontSize: 13, color: T.ink500, lineHeight: 1.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{it.hint}</div>}
            {phone && <span className="e-act" style={{ display: "inline-flex", gap: 6 }}>{arrow(ii > 0, "Monter " + it.label, () => upd(a => { a[si].items = move(a[si].items, ii, -1); return a; }))}{arrow(!last, "Descendre " + it.label, () => upd(a => { a[si].items = move(a[si].items, ii, 1); return a; }))}<button type="button" onClick={e => { e.stopPropagation(); removeItem(si, ii); }} style={act} aria-label={"Retirer " + it.label}>Retirer</button></span>}
          </div>
          {!phone && <span className="e-act" style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}>
            {arrow(ii > 0, "Monter " + it.label, () => upd(a => { a[si].items = move(a[si].items, ii, -1); return a; }))}{arrow(!last, "Descendre " + it.label, () => upd(a => { a[si].items = move(a[si].items, ii, 1); return a; }))}
            <button type="button" onClick={e => { e.stopPropagation(); removeItem(si, ii); }} style={act} aria-label={"Retirer " + it.label}>Retirer</button></span>}
        </div>); })}
      <button type="button" className="e-hov" onClick={() => { const id = nid("x"); upd(a => { a[si].items.push({ id, label: "Nouveau contrôle", hint: "", opt: false }); return a; }); setEd(id); }} style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderTop: "1px solid " + T.line, background: "transparent", padding: "10px 16px", minHeight: 40, fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.ink700, cursor: "pointer" }}>＋ Ajouter un contrôle</button>
    </section>)}
    <div><button type="button" className="e-hov" onClick={() => { const id = nid("s"); upd(a => [...a, { id, title: "Nouvelle section", items: [] }]); setEdS(id); }} style={{ border: "none", background: "transparent", padding: "8px 4px", minHeight: 36, fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.ink700, cursor: "pointer" }}>＋ Ajouter une section</button></div>
    {imp && <ImportDialog onClose={() => setImp(false)} onApply={(res, mode) => { upd(a => mode === "replace" ? res : [...a, ...res]); setImp(false); setMsg({ t: "Import prêt : vérifiez puis « Enregistrer »." }); }} />}
  </div>);
}

// ── v337 : Tests › Checklists en trois onglets — checklist de debug (ci-dessus), livret de configuration (D13), fréquences et vibrations (D14)
// v758 : sous-onglets soulignés (Tabs, V458), comme les onglets de la page
export function ChecklistsView({ doc, commit, book, bookApi }) {
  const [tab, setTab] = useState("debug"), phone = useIsPhone();
  const tabs = [{ id: "debug", label: "Checklist de debug" }, { id: "book", label: phone ? "Livret" : "Livret de configuration" }, { id: "vib", label: phone ? "Vitesses" : "Vitesses et vibrations" }];
  return <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <Tabs tabs={tabs} value={tab} onChange={setTab} label="Modèles des fiches de tests" />
    {tab === "debug" && <DebugModelView doc={doc} commit={commit} />}
    {tab === "book" && <BookImportView book={book} bookApi={bookApi} plans={doc && doc.plans} onUnpin={pj => commit({ plans: { ...(doc.plans || {}), [pj]: pinPlan(doc.plans[pj], null) } })} />}
    {tab === "vib" && <VibModelView doc={doc} commit={commit} />}
  </div>;
}

// D13 : import du manuel Word → chapitres et étapes (manualImport.js) ; images réduites (1 100 px de large au plus, JPEG) dans des documents à part
const imgKey = src => slug(src).replace(/\//g, "-");
const EMPTY_BOOK = { title: "Livret de configuration", ref: "", chapters: [] }; // v750 : livret écrit sur place, sans Word
function BookImportView({ book, bookApi, plans, onUnpin }) {
  const fileRef = useRef(null);
  const [read, setRead] = useState(null), [prev, setPrev] = useState(null), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [meta, setMeta] = useState({ title: "", ref: "" });
  const cur = bookStepsOf(book), pick = async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setErr(""); setPrev(null); setBusy("Lecture du manuel…");
    try {
      const files = await zipFiles(await f.arrayBuffer(), n => n === "word/document.xml" || n === "word/styles.xml" || n === "word/_rels/document.xml.rels" || /^word\/media\//.test(n));
      const dec = n => (files[n] ? new TextDecoder().decode(files[n]) : "");
      if (!files["word/document.xml"]) throw new Error("pas de contenu Word dans ce fichier");
      const b = parseManual({ documentXml: dec("word/document.xml"), stylesXml: dec("word/styles.xml"), relsXml: dec("word/_rels/document.xml.rels") });
      if (!b.chapters.length) throw new Error("aucun chapitre trouvé : le manuel doit utiliser les styles Titre 1, Titre 2…");
      const srcs = bookImages(b), imgs = {}, images = {}; let skipped = 0, i = 0;
      for (const src of srcs) { i++; setBusy("Préparation des images " + i + " / " + srcs.length + "…"); const bytes = files["word/" + src], ext = (src.split(".").pop() || "").toLowerCase(); const d = bytes ? await shrink(bytes, ext) : null; if (d) { const k = imgKey(src); imgs[k] = d; images[src] = k; } else skipped++; }
      const base = f.name.replace(/\.docx$/i, ""), m = /^([A-Z]{2}\d{3}-\d{3}-[A-Z]{2}\d{3}-[A-Z])\s*-\s*(.+)$/.exec(base);
      setMeta({ ref: m ? m[1] : "", title: m ? m[2] : base });
      setPrev({ name: f.name, book: { ...b, images }, imgs, skipped, size: Object.values(imgs).reduce((s, d) => s + d.length, 0) + JSON.stringify(b).length });
    } catch (x) { setErr("Lecture impossible : " + x.message); }
    setBusy("");
  };
  const save = async () => { if (!prev || !bookApi) return; const n = Object.keys(prev.imgs).length;
    if (cur.length && !(await askConfirm({ title: "Remplacer le livret actuel ?", message: "Les réponses déjà saisies sur les PJ sont gardées pour les étapes de même titre.", confirmLabel: "Remplacer le livret" }))) return;
    setBusy("Enregistrement…"); const ok = await bookApi.save({ ...prev.book, title: meta.title.trim() || "Livret de configuration", ref: meta.ref.trim() }, prev.imgs, k => setBusy("Enregistrement des images " + k + " / " + n + "…")); setBusy(""); if (ok) setPrev(null); };
  const steps = prev ? bookStepsOf(prev.book) : [];
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <section style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 320px" }}>
        <div style={{ fontSize: 16, fontWeight: 600 }}>Livret de configuration · {cur.length ? (book.title || "Livret") : "pas encore écrit"}</div>
        <div style={{ fontSize: 13, color: T.ink500 }}>{cur.length ? (book.ref ? book.ref + " · " : "") + book.chapters.length + " chapitres · " + cur.length + " étapes" + (book.at ? " · importé le " + new Date(book.at).toLocaleDateString("fr-FR") + (book.by ? " par " + book.by : "") : "") : "Écrivez-le ici, chapitre par chapitre : il se modifie ensuite à tout moment, sans fichier Word."}</div>
      </div>
      {cur.length > 0 && <button type="button" onClick={() => setRead({ mode: "read" })} style={btn(true, true)}>Lire le livret</button>}
      {/* v750 (demandé : « on ne veut plus passer par le fichier Word, le modifier en live ») : « Écrire le livret » même quand aucun livret n'existe ; l'import Word devient secondaire */}
      {bookApi && <button type="button" onClick={() => setRead({ mode: "edit" })} style={btn(true)}>{cur.length ? "Modifier le livret" : "Écrire le livret"}</button>}{/* v731 (maquette V733, point A) : modifier sur place */}{/* v729 (point 2D) : le livret se lit seul, comme un mode d'emploi */}
      <input ref={fileRef} type="file" accept=".docx" disabled={!!busy} onChange={pick} aria-label="Manuel Word (.docx)" style={{ display: "none" }} />
      <MoreMenu label="Autres actions du livret" items={[{ label: cur.length ? "Remplacer par un manuel Word…" : "Partir d'un manuel Word…", hint: "Remplace tout le livret par le contenu d'un manuel Word", disabled: !!busy, onClick: () => fileRef.current && fileRef.current.click() }]} />{/* v758 : action rare, dans le menu ⋯ */}
      {!prev && cur.length > 0 && <ol style={{ flexBasis: "100%", margin: "4px 0 0", paddingLeft: 20, fontSize: 13, color: T.ink700 }}>{book.chapters.map(c => <li key={c.id} style={{ marginBottom: 4 }}><b style={{ color: T.ink900 }}>{c.title}</b> <span style={{ color: T.ink500 }}>({c.steps.length} étape{c.steps.length > 1 ? "s" : ""})</span></li>)}</ol>}{/* v758 : le sommaire dans le même cadre */}
    </section>
    {read && read.mode === "read" && <BookReader r={null} book={book} bookApi={bookApi} canMark={false} io={null} focus={read.id ? { id: read.id } : null} onEdit={id => setRead({ mode: "edit", id })} onClose={() => setRead(null)} />}
    {read && read.mode === "edit" && <BookEditor book={book || EMPTY_BOOK} bookApi={bookApi} startId={read.id} onRead={id => setRead({ mode: "read", id })} onClose={() => setRead(null)} />}
    {busy && <div role="status" style={{ fontSize: FZ.sm, color: T.ink700, fontWeight: 600 }}>{busy}</div>}
    {err && <div role="alert" style={{ fontSize: FZ.sm, color: T.red600, fontWeight: 600 }}>{err}</div>}
    {prev && <section style={{ background: T.card, border: "1.5px solid " + T.ink900, borderRadius: 12, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontWeight: 600 }}>Aperçu : {prev.name}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 8 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: T.ink500 }}>Titre du livret<input value={meta.title} onChange={e => setMeta(m => ({ ...m, title: e.target.value }))} style={field} /></label>
        <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: T.ink500 }}>Référence du document<input value={meta.ref} onChange={e => setMeta(m => ({ ...m, ref: e.target.value }))} style={field} /></label>
      </div>
      <div style={{ fontSize: FZ.sm, color: T.ink700 }}>{prev.book.chapters.length} chapitres · {steps.length} étapes · {Object.keys(prev.imgs).length} images{prev.skipped ? " (" + prev.skipped + " non lisibles, ignorées)" : ""} · environ {Math.round(prev.size / 1024)} Ko</div>
      <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: T.ink700, maxHeight: 260, overflow: "auto" }}>{prev.book.chapters.map(c => <li key={c.id} style={{ marginBottom: 4 }}><b style={{ color: T.ink900 }}>{c.title}</b> <span style={{ color: T.ink500 }}>({c.steps.length})</span> : {c.steps.slice(0, 6).map(s => s.title).join(", ")}{c.steps.length > 6 ? "…" : ""}</li>)}</ol>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}><button type="button" style={btn(false, true)} onClick={() => setPrev(null)}>Annuler</button><button type="button" style={btn(true)} disabled={!!busy || !bookApi} onClick={save}>Enregistrer le livret</button></div>
    </section>}
    {!prev && cur.length > 0 && <BookVersions book={book} bookApi={bookApi} plans={plans} onUnpin={onUnpin} />}
  </div>;
}

// D14 : fréquences turbines figées (affichées telles quelles sur la fiche) et limite de vibrations, par point de mesure
function VibModelView({ doc, commit }) {
  const saved = useMemo(() => vibRows(doc && doc.vibModel), [doc]);
  // v362 : vitesses de turbine (colonnes) et plage min / max en Hz par case turbine × vitesse
  const savedSp = useMemo(() => vibSpeeds(doc && doc.vibModel), [doc]), savedRg = useMemo(() => (doc && doc.vibModel && doc.vibModel.ranges) || {}, [doc]);
  const [rows, setRows] = useState(saved), [dirty, setDirty] = useState(false), [msg, setMsg] = useState("");
  const [speeds, setSpeeds] = useState(savedSp), [ranges, setRanges] = useState(savedRg);
  useEffect(() => { if (!dirty) { setRows(saved); setSpeeds(savedSp); setRanges(savedRg); } }, [saved, savedSp, savedRg, dirty]);
  const setRg = (tid, sid, k, v) => { setRanges(R => ({ ...R, [tid]: { ...(R[tid] || {}), [sid]: { ...((R[tid] || {})[sid] || {}), [k]: v } } })); setDirty(true); };
  useUnsavedGuard(dirty); // v340
  const upd = (i, p) => { setRows(L => L.map((x, k) => (k === i ? { ...x, ...p } : x))); setDirty(true); };
  const save = async () => { const ok = await commit({ vibModel: { rows: rows.filter(r => r.label.trim()), speeds: speeds.filter(sp => sp.label.trim()), ranges, at: new Date().toISOString() } }); if (ok !== false) { setDirty(false); setMsg("Enregistré : s'applique à toutes les fiches de tests."); } else setMsg("L'enregistrement a échoué."); };
  return <section style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><div style={{ flex: "1 1 320px" }}><div style={{ fontSize: 16, fontWeight: 600 }}>Vitesses turbines (rpm) et vibrations</div>
      <div style={{ fontSize: 13, color: T.ink500 }}>Étape de la checklist de debug : la vitesse en rpm est figée (affichée), le testeur saisit la vibration relevée ; au-dessus de la limite, la ligne passe en rouge.</div></div>
      {dirty ? <button type="button" style={themeBtn("pri", "sm")} onClick={save}>Enregistrer</button> : <span style={{ fontSize: 13, color: T.ink500 }}>Enregistré</span>}</div>{/* v758 : « Enregistré » est un état, pas un bouton */}
    {msg && <div role="status" style={{ fontSize: FZ.sm, fontWeight: 600, color: /échoué/.test(msg) ? T.red600 : T.emerald600 }}>{msg}</div>}
    {/* v859 : au téléphone, une carte par point de mesure (la grille dépassait de 7 px) — .e-vib-grid, styles.css */}
    <div className="e-vib-grid" style={{ display: "grid", gridTemplateColumns: "minmax(120px,320px) minmax(90px,150px) minmax(90px,150px) auto", justifyContent: "start", gap: 6, alignItems: "center" }}>
      {["Point de mesure", "Vitesse figée (rpm)", "Limite de vibrations", ""].map(h => <div key={h} className="e-vib-h" style={{ fontSize: 12, color: T.ink500 }}>{h}</div>)}
      {rows.map((r, i) => <React.Fragment key={r.id}>
        <input value={r.label} onChange={e => upd(i, { label: e.target.value })} aria-label="Point de mesure" style={field} />
        <input value={r.freq} onChange={e => upd(i, { freq: e.target.value })} placeholder="ex. 30 000 rpm" aria-label={"Vitesse figée (rpm) : " + r.label} style={field} />
        <input value={r.limit} onChange={e => upd(i, { limit: e.target.value })} placeholder="ex. 4,5 mm/s" aria-label={"Limite de vibrations : " + r.label} style={field} />
        <button type="button" aria-label={"Retirer " + r.label} style={{ border: "none", background: "transparent", color: T.ink700, cursor: "pointer", fontFamily: T.font, fontSize: 12, fontWeight: 500, minHeight: 28, textDecoration: "underline", textUnderlineOffset: 3, justifySelf: "start" }} onClick={() => { setRows(L => L.filter((_, k) => k !== i)); setDirty(true); }}>Retirer</button>
      </React.Fragment>)}
    </div>
    <div><button type="button" onClick={() => { setRows(L => [...L, { id: nid("v"), label: "Nouveau point", freq: "", limit: "" }]); setDirty(true); }} style={{ border: "none", background: "transparent", color: T.ink700, fontWeight: 600, fontSize: FZ.sm, cursor: "pointer", fontFamily: T.font, minHeight: 28 }}>＋ Ajouter un point de mesure</button></div>
    <div style={{ borderTop: "1px solid " + T.line, paddingTop: 10 }}>
      <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Vitesses de turbine et plages en rpm</h3>
      <div style={{ fontSize: 13, color: T.ink500, marginTop: 2 }}>Colonnes = vitesses, lignes = turbines ci-dessus. Le testeur saisit la vitesse relevée (rpm) ; dans la plage (bornes comprises) la case passe en vert, sinon en rouge.</div>
    </div>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {speeds.map((sp, i) => <span key={sp.id} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
        <input value={sp.label} onChange={e => { const v = e.target.value; setSpeeds(L => L.map((x, k) => (k === i ? { ...x, label: v } : x))); setDirty(true); }} aria-label="Nom de la vitesse" placeholder="ex. 3 000 tr/min" style={{ ...field, width: 140 }} />
        <button type="button" aria-label={"Supprimer la vitesse " + sp.label} style={{ ...mini, color: T.red600 }} onClick={() => { setSpeeds(L => L.filter((_, k) => k !== i)); setDirty(true); }}>×</button></span>)}
      <button type="button" onClick={() => { setSpeeds(L => [...L, { id: nid("s"), label: "Nouvelle vitesse" }]); setDirty(true); }} style={{ border: "none", background: "transparent", color: T.ink700, fontWeight: 600, fontSize: FZ.sm, cursor: "pointer", fontFamily: T.font, minHeight: 28 }}>＋ Ajouter une vitesse</button>
    </div>
    {speeds.length > 0 && <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", minWidth: 160 + speeds.length * 190 }}>
      <thead><tr><th style={{ textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px" }}>Turbine</th>{speeds.map(sp => <th key={sp.id} style={{ textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px" }}>{sp.label} · min – max (rpm)</th>)}</tr></thead>
      <tbody>{rows.filter(rw => rw.label.trim()).map(rw => <tr key={rw.id}><td style={{ padding: "4px 8px", fontSize: FZ.sm, borderTop: "1px solid " + T.line }}>{rw.label}</td>
        {speeds.map(sp => { const g = (ranges[rw.id] || {})[sp.id] || {}; return <td key={sp.id} style={{ padding: "4px 8px", borderTop: "1px solid " + T.line }}><span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
          <input value={g.min || ""} onChange={e => setRg(rw.id, sp.id, "min", e.target.value)} inputMode="decimal" placeholder="min" aria-label={"Vitesse minimale " + rw.label + " à " + sp.label} style={{ ...field, width: 72, textAlign: "right" }} />
          <span aria-hidden="true" style={{ color: T.ink500 }}>–</span>
          <input value={g.max || ""} onChange={e => setRg(rw.id, sp.id, "max", e.target.value)} inputMode="decimal" placeholder="max" aria-label={"Vitesse maximale " + rw.label + " à " + sp.label} style={{ ...field, width: 72, textAlign: "right" }} /></span></td>; })}</tr>)}</tbody>
    </table></div>}
  </section>;
}
