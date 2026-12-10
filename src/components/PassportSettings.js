// v404 : Réglages du passeport (propriétaire et admins de la page) — remplace « Standards par gamme » (jugé indigeste) :
// catalogue des composants en cartes (ajouter / retirer, choisi par le CdP · suivi par Achats · optionnel), références turbine par gamme,
// dimensions et poids par gamme, choix électriques proposés. La référence d'une gamme ne sert qu'à proposer une valeur et signaler un écart.
import React, { useEffect, useRef, useState } from "react";
import { T, btn, inkOn } from "../theme";
import { Pill, NavIcon, notify } from "./SharedUI";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { gammeKey, elementsOf } from "../passport";
import { machineColumns, familiesOf, cfgCatalog, answersOf, FAM_PALETTE, YES_NO } from "../passportConfigs";
import { componentsOf, elecListsOf, ELEC_LABEL, sortOpts, designFieldsAll } from "../launchFab";
import { PumpCycleSettings } from "./PumpCycleSettings"; // v676
import { MoreMenu } from "./MoreMenu"; // v777

// v809 (demandé : « où je peux redéfinir les infos que je veux voir en haut ? » → « réglable ») : les lignes du bloc Design du passeport et de la
// fiche de lancement de fab — nom, choix proposés (vide = saisie libre), ordre, retirer / rétablir, ajouter. L'identifiant d'une ligne ne change
// jamais : les valeurs déjà saisies restent rattachées ; une ligne retirée garde ses valeurs et se rétablit.
function DesignSettings({ doc, api, canEdit }) {
  const all = designFieldsAll(doc), live = all.filter(f => !f.off), off = all.filter(f => f.off), [fresh, setFresh] = useState("");
  const save = async (next, msg, undo) => { if (!api.saveDesignFields) return; const prev = all; const ok = await api.saveDesignFields(next.map(f => ({ id: f.id, label: f.label, opts: f.opts, ...(f.off ? { off: true } : {}) })));
    if (ok === false) return; if (msg) notify(msg, "ok", undo ? { label: "Annuler", onClick: () => api.saveDesignFields(prev) } : undefined); };
  const patch = (id, p, msg, undo) => save(all.map(f => (f.id === id ? { ...f, ...p } : f)), msg, undo);
  const move = (id, d) => { const L = [...live], i = L.findIndex(f => f.id === id), j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; save([...L, ...off]); };
  const add = () => { const id = "d" + Date.now().toString(36); setFresh(id); save([...live, { id, label: "Nouvelle ligne", opts: [] }, ...off], "Ligne ajoutée : renommez-la"); };
  const arrow = (dis, lab, on, ic) => <button type="button" disabled={dis} aria-label={lab} title={dis ? "Déjà au bout de la liste" : lab} onClick={on} className="e-act" style={{ border: "none", background: "transparent", color: T.ink500, cursor: dis ? "default" : "pointer", minWidth: 28, minHeight: 28, opacity: dis ? 0.35 : 1 }}>{ic}</button>;
  return <section className="pp2-box" aria-labelledby="pp2-s-design">
    <div className="pp2-sh"><h3 id="pp2-s-design">Design (infos client)</h3><span className="pp2-sub">{live.length} lignes · en tête du passeport et dans la fiche de lancement de fab ; choix vides = saisie libre</span></div>
    {live.map((f, i) => <div key={f.id} className={"pp2-lrow" + (fresh === f.id ? " enogia-cl-in" : "")} style={{ gridTemplateColumns: "minmax(140px,220px) minmax(0,1fr) auto", alignItems: "center" }}>
      <TextIn value={f.label} label={"Nom de la ligne " + f.label} canEdit={canEdit} onSave={t => patch(f.id, { label: t }, "Ligne renommée : « " + t + " »")} />
      <Tags list={f.opts} label={"Choix proposés pour " + f.label} canEdit={canEdit} onChange={L => patch(f.id, { opts: L })} />
      {canEdit && <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>{arrow(i === 0, "Monter " + f.label, () => move(f.id, -1), "↑")}{arrow(i === live.length - 1, "Descendre " + f.label, () => move(f.id, 1), "↓")}
        <MoreMenu label={"Plus d'actions pour " + f.label} items={[{ label: "Retirer cette ligne", danger: true, onClick: () => patch(f.id, { off: true }, "« " + f.label + " » retirée (les valeurs déjà saisies sont gardées)", true) }]} /></span>}
    </div>)}
    <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap", marginTop: 8 }}>
      {canEdit && <button type="button" className="pp2-link" onClick={add}>＋ Ligne</button>}
      {off.length > 0 && <span className="pp2-sub">Retirées : {off.map((f, i) => <span key={f.id}>{i ? ", " : ""}{f.label}{canEdit && <> (<button type="button" className="pp2-link" onClick={() => patch(f.id, { off: false }, "« " + f.label + " » rétablie")}>rétablir</button>)</>}</span>)}</span>}
    </div>
  </section>;
}

const KIND = { choix: ["Choisi par le CdP", "un bouton par choix ; référence par gamme possible"], achat: ["Suivi par Achats", "commande et livraison lues dans Achats / Appro ; pas de référence"], option: ["Optionnel", "comme « choisi », avec « N/A »"] };
const ro = () => notify("Lecture seule : les réglages du passeport se modifient par le propriétaire et les admins de la page", "info");

// pastilles + champ « Entrée pour ajouter »
function Tags({ list, onChange, label, canEdit }) {
  const [t, setT] = useState("");
  const add = () => { const v = t.trim(); if (!v || list.includes(v)) { setT(""); return; } onChange(sortOpts([...list, v])); setT(""); }; // v415 : rangés par grandeur puis alphabet
  return <div className="pp2-tags" role="group" aria-label={label}>
    {sortOpts(list).map(o => <span key={o}>{o}{canEdit && <button type="button" aria-label={"Retirer " + o} onClick={() => onChange(sortOpts(list.filter(x => x !== o)))}><NavIcon name="close" size={12} /></button>}</span>)}
    {canEdit && <input value={t} onChange={e => setT(e.target.value)} placeholder="Ajouter, Entrée" aria-label={label + " : ajouter"} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }} onBlur={add} />}
  </div>;
}

// volet d'un composant (nouveau ou existant)
function CompSheet({ c, gammes, scopes, onSave, onRemove, onClose }) {
  const [d, setD] = useState(() => ({ kind: "choix", scope: "", ...c, opts: [...((c && c.opts) || [])], refs: { ...((c && c.refs) || {}) } }));
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const set = p => setD(x => ({ ...x, ...p }));
  return <div className="pp2-veil" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <aside role="dialog" aria-modal="true" aria-labelledby="pp2-cs-h" className="pp2-sheet">
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><h3 id="pp2-cs-h" style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900 }}>{c && c.id ? c.label : "Nouveau composant"}</h3><span style={{ flex: 1 }} />
        <button type="button" onClick={onClose} aria-label="Fermer" style={btn("ghost", "sm")}><NavIcon name="close" size={16} /></button></div>
      <label className="pp2-fl">Nom<input className="pp2-in" autoFocus={AF} value={d.label || ""} onChange={e => set({ label: e.target.value })} placeholder="ex. Silent blocs" /></label>
      <div className="pp2-fl">Comment la valeur est obtenue
        <div className="pp2-radios">{Object.entries(KIND).map(([k, [l, s]]) => <label key={k} data-on={d.kind === k ? "1" : undefined}><input type="radio" name="pp2-kind" checked={d.kind === k} onChange={() => set({ kind: k })} /><span><b>{l}</b><small>{s}</small></span></label>)}</div></div>
      {d.kind === "achat" ? <label className="pp2-fl">Scope Achats / Appro<input className="pp2-in" list="pp2-scopes" value={d.scope || ""} onChange={e => set({ scope: e.target.value })} placeholder="ex. CHASSIS" />
        <datalist id="pp2-scopes">{scopes.map(s => <option key={s} value={s} />)}</datalist><small className="pp2-sub">l'état des commandes de ce scope remonte dans la fiche de lancement de fab et le passeport</small></label>
        : <>
          <div className="pp2-fl">Choix proposés<Tags list={d.opts} onChange={opts => set({ opts })} label="Choix proposés" canEdit /></div>
          <div className="pp2-fl">Référence par gamme <small className="pp2-sub">facultatif · vide = pas d'avertissement</small>
            <div className="pp2-refs">{gammes.map(g => <label key={g}>{g}<input className="pp2-in" list="pp2-refopts" value={d.refs[g] || ""} placeholder="—" onChange={e => set({ refs: { ...d.refs, [g]: e.target.value } })} /></label>)}</div>
            <datalist id="pp2-refopts">{sortOpts(d.opts).map(o => <option key={o} value={o} />)}</datalist></div>
        </>}
      <div style={{ display: "flex", gap: 8, marginTop: "auto", flexWrap: "wrap" }}>
        <button type="button" style={btn("pri", "md")} onClick={() => { if (!String(d.label || "").trim()) { notify("Donnez un nom au composant", "info"); return; }
          const refs = Object.fromEntries(Object.entries(d.refs).filter(([, v]) => String(v || "").trim()).map(([k, v]) => [k, String(v).trim()]));
          onSave({ ...d, label: String(d.label).trim(), refs: d.kind === "achat" ? {} : refs, opts: d.kind === "achat" ? [] : d.opts }); }}>{c && c.id ? "Enregistrer" : "Ajouter au catalogue"}</button>
        {c && c.id && <button type="button" style={{ ...btn("sec", "md"), color: T.red600 }} onClick={onRemove}>Retirer du catalogue</button>}
      </div>
    </aside>
  </div>;
}

// v644 (demandé : « pouvoir modifier les catégories et les réponses de la configuration machine, dans les réglages du passeport ») :
// catégories (nom, ordre, ajout, retrait quand elle est vide), éléments (nom, catégorie, ordre, ajout, nouvel élément) et réponses proposées.
// Les réponses s'écrivent là où elles vivent : listes électriques, composants de la fiche de lancement de fab, éléments du passeport.
const KIND_NOTE = { turb: "références de Production turbines (Turbines › Gamme & durées)", fixed: "nombre de trous bouchés, de 0 à 8", elec: "liste électrique (sert aussi à la fiche de lancement de fab)", comp: "choix du composant dans la fiche de lancement de fab", elem: "réponses proposées" };
function TextIn({ value, onSave, label, canEdit, w }) {
  const [v, setV] = useState(value || ""), last = useRef(value || "");
  if (last.current !== (value || "")) { last.current = value || ""; if (v !== last.current) setV(last.current); }
  return <input className="pp2-in" value={v} readOnly={!canEdit} aria-label={label} style={{ width: w || "100%", minWidth: 0 }}
    onChange={e => setV(e.target.value)} onBlur={() => { const t = v.trim(); if (t && t !== (value || "")) onSave(t); else if (!t) setV(value || ""); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}
function ConfigSettings({ doc, api, canEdit }) {
  const cols = machineColumns(doc), F0 = familiesOf(doc), cat = cfgCatalog(doc), lists = elecListsOf(doc), labels = doc.cfgLabels || {};
  // catégories telles qu'affichées (les composants rangés d'office dans « Composants » y sont figés au premier changement)
  // v694 : les colonnes de l'armoire supplémentaire s'affichent à droite (catégorie « sup ») mais restent rangées dans leur catégorie ici
  const F = F0.map(f => ({ ...f, ids: [...new Set([...f.ids.filter(id => cols.some(c => c.el === id && (c.fid === f.id || c.sup))), ...cols.filter(c => c.fid === f.id).map(c => c.el)])] }));
  const inFam = new Set(F.flatMap(f => f.ids)), free = cat.filter(x => !inFam.has(x.id));
  const [adding, setAdding] = useState({}), [newFam, setNewFam] = useState("");
  const [open, setOpen] = useState(null), [famEdit, setFamEdit] = useState(null); // v777 : élément ouvert en modification, catégorie en cours de renommage
  const labelOf = id => labels[id] || (cols.find(c => c.el === id) || {}).l || (cat.find(x => x.id === id) || {}).label || id;
  const saveF = async (next, msg) => { const prev = doc.machineFamilies || []; const ok = await api.saveFamilies(next.map(f => ({ id: f.id, l: f.l, ids: f.ids, color: f.color, icon: f.icon })));
    if (ok !== false) notify(msg, "ok", { label: "Annuler", onClick: () => api.saveFamilies(prev) }); };
  const setFam = (fid, patch) => F.map(f => (f.id === fid ? { ...f, ...patch } : f));
  const moveFam = (i, d) => { const n = [...F], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; saveF(n, "« " + F[i].l + " » déplacée"); };
  const moveEl = (f, i, d) => { const ids = [...f.ids], j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; saveF(setFam(f.id, { ids }), labelOf(f.ids[i]) + " déplacé"); };
  const toFam = (id, from, to) => saveF(F.map(f => (f.id === from ? { ...f, ids: f.ids.filter(x => x !== id) } : f.id === to ? { ...f, ids: [...f.ids, id] } : f)), labelOf(id) + " → " + (F.find(f => f.id === to) || {}).l);
  const removeEl = (f, id) => saveF(setFam(f.id, { ids: f.ids.filter(x => x !== id) }), labelOf(id) + " retiré de « " + f.l + " »" + (cat.some(x => x.id === id && x.comp) ? " (composant de la fiche : il reste dans « Composants »)" : ""));
  const addFam = () => { const l = newFam.trim(); if (!l) return; setNewFam(""); saveF([...F, { id: "f" + Date.now().toString(36), l, ids: [], color: FAM_PALETTE[F.length % FAM_PALETTE.length], icon: "wrench" }], "Catégorie « " + l + " » ajoutée"); };
  const addEl = async f => { const a = adding[f.id] || {}; setAdding(o => ({ ...o, [f.id]: {} }));
    if (a.pick) { await saveF(setFam(f.id, { ids: [...f.ids, a.pick] }), labelOf(a.pick) + " ajouté à « " + f.l + " »"); return; }
    const l = String(a.name || "").trim(); if (!l) return;
    const id = "x" + Date.now().toString(36), list = elementsOf(doc);
    if ((await api.saveElements([...list, { id, group: "Configuration machine", label: l, opts: [], phase: "fab", achat: false, scope: "", turb: false }])) === false) return;
    await saveF(setFam(f.id, { ids: [...f.ids, id] }), "« " + l + " » ajouté à « " + f.l + " »"); };
  const rename = (id, l) => api.saveCfgLabels({ ...labels, [id]: l });
  const setAnswers = async (id, L) => { const a = answersOf(doc, id);
    if (a.kind === "elec") return api.saveElecLists({ ...lists, [a.key]: L });
    if (a.kind === "comp") return api.saveComponents(componentsOf(doc).map(c => (c.id === a.key ? { ...c, opts: L } : c)));
    const list = elementsOf(doc), has0 = list.some(e => e.id === id), base = cat.find(x => x.id === id);
    return api.saveElements(has0 ? list.map(e => (e.id === id ? { ...e, opts: L } : e)) : [...list, { ...((base && base.el) || { id, label: labelOf(id) }), opts: L }]); };
  const sel = { className: "pp2-in", style: { width: 170 } };
  return <section className="pp2-box" aria-labelledby="pp2-s-cfg">
    <div className="pp2-sh"><h3 id="pp2-s-cfg">Configuration machine : catégories et réponses</h3><span className="pp2-sub">{F.length} catégories · {inFam.size} éléments · utilisées par la fiche du passeport et le tableau du parc</span></div>
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {F.map((f, fi) => <div key={f.id} style={{ background: T.card, borderRadius: 14, boxShadow: "inset 4px 0 0 " + f.color, padding: "10px 14px 12px 18px", display: "flex", flexDirection: "column" }}>
        {/* v777 (audit Passeport, maquette v777 validée) : une catégorie se lit d'abord ; un élément s'ouvre en modification au clic ; actions rares dans ⋯ */}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minHeight: 36 }}>
          <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: 26, height: 26, borderRadius: 8, background: f.color, color: inkOn(f.color) }}><NavIcon name={f.icon} size={15} /></span>
          {famEdit === f.id ? <div style={{ flex: "1 1 220px", maxWidth: 360 }}><TextIn value={f.l} label={"Nom de la catégorie " + f.l} canEdit={canEdit} onSave={l => { setFamEdit(null); saveF(setFam(f.id, { l }), "Catégorie renommée : " + l); }} /></div>
            : <b style={{ fontWeight: 600, fontSize: 14, color: T.ink900 }}>{f.l}</b>}
          <span className="pp2-sub">{f.ids.length} élément{f.ids.length > 1 ? "s" : ""}</span><span style={{ flex: 1 }} />
          {canEdit && <><button type="button" onClick={() => setAdding(o => ({ ...o, [f.id]: { ...(o[f.id] || {}), show: !(o[f.id] || {}).show } }))} aria-expanded={!!(adding[f.id] || {}).show} style={btn("ghost", "sm")}>＋ Élément</button>
            <MoreMenu label={"Autres actions sur " + f.l} items={[
              { label: famEdit === f.id ? "Fermer le nom" : "Renommer", onClick: () => setFamEdit(x => (x === f.id ? null : f.id)) },
              { label: "Monter", disabled: !fi, hint: fi ? undefined : "Déjà en tête", onClick: () => moveFam(fi, -1) },
              { label: "Descendre", disabled: fi === F.length - 1, hint: fi < F.length - 1 ? undefined : "Déjà en dernier", onClick: () => moveFam(fi, 1) },
              { label: "Retirer la catégorie", danger: true, disabled: f.ids.length > 0, hint: f.ids.length ? "Videz d'abord la catégorie (déplacez ou retirez ses éléments)" : undefined, onClick: async () => { if (await askConfirm({ title: "Retirer la catégorie « " + f.l + " » ?", message: "Elle est vide ; vous pourrez l'annuler.", confirmLabel: "Retirer", danger: true })) saveF(F.filter(x => x.id !== f.id), "Catégorie « " + f.l + " » retirée"); } }]} /></>}
        </div>
        {f.ids.map((id, i) => { const a = answersOf(doc, id), opts0 = a.kind === "elec" || a.kind === "comp" || a.kind === "elem" ? a.opts : [], opts = YES_NO.has(id) && !opts0.length ? ["Oui", "Non"] : opts0; // mitraillettes : on part de Oui / Non
          const txt = a.kind === "turb" || a.kind === "fixed" ? KIND_NOTE[a.kind] : opts.length ? sortOpts(opts).join(" · ") : "aucune réponse";
          if (open !== id) return <div key={id} className="pp2-cfgrow e-act-scope" style={{ borderTop: "1px solid " + T.line }}>
            <button type="button" className="e-hov" onClick={canEdit ? () => setOpen(id) : ro} aria-label={labelOf(id) + " : " + txt + (canEdit ? ". Modifier" : "")}
              style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", display: "grid", gridTemplateColumns: "minmax(150px, 220px) minmax(0, 1fr)", gap: 10, alignItems: "center", minHeight: 40, padding: "6px 6px", borderRadius: 8, flex: 1, minWidth: 0, "--e-hov-bg": T.surfaceAlt }}>
              <span style={{ fontSize: 13, color: T.ink900 }}>{labelOf(id)}</span>
              <span style={{ fontSize: 13, color: a.kind === "turb" || a.kind === "fixed" || !opts.length ? T.ink500 : T.ink700, minWidth: 0, overflowWrap: "anywhere" }}>{txt}</span>
            </button>
            {canEdit && <span className="e-act"><MoreMenu label={"Autres actions sur " + labelOf(id)} items={[
              { label: "Monter", disabled: !i, hint: i ? undefined : "Déjà en tête de la catégorie", onClick: () => moveEl(f, i, -1) },
              { label: "Descendre", disabled: i === f.ids.length - 1, hint: i < f.ids.length - 1 ? undefined : "Déjà en fin de catégorie", onClick: () => moveEl(f, i, 1) },
              { label: "Retirer de la catégorie", danger: true, onClick: () => removeEl(f, id) }]} /></span>}
          </div>;
          return <div key={id} style={{ display: "grid", gridTemplateColumns: "minmax(150px, 220px) minmax(0, 1fr) auto", gap: 10, alignItems: "start", background: T.surfaceAlt, borderRadius: 10, padding: "8px 10px", margin: "4px 0" }}>
            <TextIn value={labelOf(id)} label={"Nom de l'élément " + labelOf(id)} canEdit={canEdit} onSave={l => rename(id, l)} />
            <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              {a.kind === "turb" || a.kind === "fixed" ? <span className="pp2-sub" style={{ paddingTop: 6 }}>{KIND_NOTE[a.kind]}</span>
                : <><Tags list={opts} label={"Réponses de " + labelOf(id)} canEdit={canEdit} onChange={L => setAnswers(id, L)} /><span className="pp2-sub">{KIND_NOTE[a.kind]}{YES_NO.has(id) && !opts0.length ? " · Oui / Non par défaut" : ""}</span></>}
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
              <select {...sel} value={f.id} aria-label={"Catégorie de " + labelOf(id)} onChange={e => toFam(id, f.id, e.target.value)}>{F.map(x => <option key={x.id} value={x.id}>{x.l}</option>)}</select>
              <button type="button" onClick={() => setOpen(null)} style={btn("ghost", "sm")}>Fermer</button></div>
          </div>; })}
        {canEdit && (adding[f.id] || {}).show && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", borderTop: "1px solid " + T.line, paddingTop: 8 }}>
          <select {...sel} style={{ width: 220 }} value={(adding[f.id] || {}).pick || ""} aria-label={"Ajouter un élément existant à " + f.l} onChange={e => setAdding(o => ({ ...o, [f.id]: { show: true, pick: e.target.value } }))}>
            <option value="">Ajouter un élément existant…</option>{free.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
          <span className="pp2-sub">ou</span>
          <input className="pp2-in" style={{ width: 220 }} value={(adding[f.id] || {}).name || ""} placeholder="Nouvel élément" aria-label={"Nouvel élément dans " + f.l} onChange={e => setAdding(o => ({ ...o, [f.id]: { show: true, name: e.target.value } }))} onKeyDown={e => { if (e.key === "Enter") addEl(f); }} />
          <button type="button" disabled={!((adding[f.id] || {}).pick || String((adding[f.id] || {}).name || "").trim())} title={(adding[f.id] || {}).pick || String((adding[f.id] || {}).name || "").trim() ? undefined : "Choisissez un élément ou tapez un nom"} onClick={() => addEl(f)} style={btn("sec", "sm")}>Ajouter</button>
        </div>}
      </div>)}
      {canEdit && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input className="pp2-in" style={{ width: 260 }} value={newFam} placeholder="Nom de la nouvelle catégorie" aria-label="Nouvelle catégorie" onChange={e => setNewFam(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addFam(); }} />
        <button type="button" disabled={!newFam.trim()} title={newFam.trim() ? undefined : "Tapez le nom de la catégorie"} onClick={addFam} style={btn("sec", "sm")}>＋ Catégorie</button></div>}
    </div>
  </section>;
}

function Num({ value, onSave, label, canEdit, w }) {
  const [v, setV] = useState(value || ""), last = useRef(value || "");
  if (last.current !== (value || "")) { last.current = value || ""; if (v !== last.current) setV(last.current); }
  return <input className="pp2-in" value={v} readOnly={!canEdit} onFocus={() => { if (!canEdit) ro(); }} aria-label={label} placeholder="—" style={{ width: w || 110 }}
    onChange={e => setV(e.target.value)} onBlur={() => { if (v !== (value || "")) onSave(v.trim()); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}

export function PassportSettings({ data, doc, api, canEdit, achatsDoc, importer, authorName }) {
  const S = doc.standards || {}, comps = componentsOf(doc), lists = elecListsOf(doc), dims = doc.dims || {};
  const gammes = [...new Set([...Object.keys(S), ...Object.keys(dims), ...(data || []).map(r => r.gamme).filter(Boolean).map(g => gammeKey(doc, g))])].filter(Boolean).sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  const scopes = [...new Set([...((achatsDoc && achatsDoc.params && Array.isArray(achatsDoc.params.scopes)) ? achatsDoc.params.scopes.map(s => (s && (s.nom || s.id || s)) || "") : []),
    ...Object.values((achatsDoc && achatsDoc.lignes) || {}).map(l => String((l && l.famille) || "").trim().toUpperCase())].filter(x => x && typeof x === "string"))].sort();
  const [sheet, setSheet] = useState(null), [fresh, setFresh] = useState("");
  const saveComps = async (list, msg, undo) => { const ok = await api.saveComponents(list); if (ok === false) return; if (msg) notify(msg, "ok"); if (undo) undo(); };
  const onSave = async d => {
    if (d.id) await saveComps(comps.map(c => (c.id === d.id ? d : c)), "« " + d.label + " » enregistré");
    else { const id = "c" + Date.now().toString(36); await saveComps([...comps, { ...d, id }], "« " + d.label + " » ajouté au catalogue"); setFresh(id); }
    setSheet(null);
  };
  const onRemove = async () => { const c = sheet; if (!(await askConfirm({ title: "Retirer « " + c.label + " » ?", message: "Il n'apparaîtra plus dans les nouvelles fiches de lancement de fab. Les passeports déjà remplis gardent leur valeur ; vous pourrez le rétablir.", confirmLabel: "Retirer", danger: true }))) return;
    await saveComps(comps.map(x => (x.id === c.id ? { ...x, off: true } : x)), "« " + c.label + " » retiré"); setSheet(null); };
  const restore = c => saveComps(comps.map(x => (x.id === c.id ? { ...x, off: false } : x)), "« " + c.label + " » rétabli");
  const setDim = async (g, k, v) => { const nx = { ...dims, [g]: { ...(dims[g] || {}) } }; if (v) nx[g][k] = v; else delete nx[g][k]; await api.saveDims(nx); };
  const live = comps.filter(c => !c.off), off = comps.filter(c => c.off);
  return <div className="pp2" style={{ "--pp-ink": T.ink900, "--pp-ink7": T.ink700, "--pp-ink5": T.ink500, "--pp-line": T.line, "--pp-card": T.card, "--pp-alt": T.surfaceAlt, "--pp-surf": T.surface, "--pp-field": T.fieldLine, "--pp-acc": T.accentInk, "--pp-ok": T.emerald600, "--pp-okbg": T.emerald100, "--pp-bad": T.red600, "--pp-warn": T.amber600, "--pp-on": T.onFill, display: "flex", flexDirection: "column", gap: 16 }}>
    {!canEdit && <Pill tone="neutral">Lecture seule</Pill>}
    <ConfigSettings doc={doc} api={api} canEdit={canEdit} />
    <DesignSettings doc={doc} api={api} canEdit={canEdit} />
    <section className="pp2-box" aria-labelledby="pp2-s-comp">
      <div className="pp2-sh"><h3 id="pp2-s-comp">Composants installés</h3><span className="pp2-sub">{live.length} composants · proposés dans chaque fiche de lancement de fab</span></div>
      <div className="pp2-catg">{live.map(c => <button key={c.id} type="button" className={"pp2-catc" + (fresh === c.id ? " enogia-cl-in" : "")} onClick={() => (canEdit ? setSheet(c) : ro())}>
          <b>{c.label}</b><Pill tone={c.kind === "achat" ? "info" : "neutral"}>{KIND[c.kind] ? KIND[c.kind][0] : c.kind}{c.kind === "achat" && c.scope ? " · " + c.scope : ""}</Pill>
          <span className="pp2-sub">{c.kind === "achat" ? (c.scope ? "valeur = commande Achats" : "scope à préciser") : sortOpts(c.opts).join(" · ") || "choix libre"}</span>
          {c.kind !== "achat" && Object.keys(c.refs || {}).length > 0 && <span className="pp2-sub">réf. {Object.entries(c.refs).map(([g, v]) => g + " " + v).join(" · ")}</span>}
        </button>)}
        {canEdit && <button type="button" className="pp2-catc" data-add="1" onClick={() => setSheet({ kind: "option" })}>＋ Composant</button>}
      </div>
      {off.length > 0 && <div className="pp2-sub" style={{ marginTop: 8 }}>Retirés : {off.map((c, i) => <span key={c.id}>{i ? ", " : ""}{c.label}{canEdit && <> (<button type="button" className="pp2-link" onClick={() => restore(c)}>rétablir</button>)</>}</span>)}</div>}
    </section>
    <PumpCycleSettings doc={doc} api={api} authorName={authorName} />
    {/* v415 : plus de « Turbine : référence par gamme » (pas de standard turbine par gamme) */}
    <section className="pp2-box" aria-labelledby="pp2-s-dim">
      <div className="pp2-sh"><h3 id="pp2-s-dim">Dimensions et poids par gamme</h3><span className="pp2-sub">repris tout seuls dans la fiche de lancement de fab et le passeport</span></div>
      <div style={{ overflowX: "auto" }}><table className="pp2-tab"><thead><tr><th>Gamme</th><th>Longueur</th><th>Largeur</th><th>Hauteur</th><th>Poids</th></tr></thead>
        <tbody>{gammes.map(g => <tr key={g}><th scope="row">{g}</th>{[["L", "2,1 m"], ["l", "1,7 m"], ["H", "2,0 m"], ["P", "3 200 kg"]].map(([k]) => <td key={k}><Num value={(dims[g] || {})[k]} label={k + " " + g} canEdit={canEdit} onSave={v => setDim(g, k, v)} /></td>)}</tr>)}</tbody></table></div>
    </section>
    <section className="pp2-box" aria-labelledby="pp2-s-elec">
      <div className="pp2-sh"><h3 id="pp2-s-elec">Choix électriques proposés</h3></div>
      {["neutre", "freq", "tension"].map(k => <div key={k} className="pp2-lrow" style={{ gridTemplateColumns: "180px minmax(0,1fr)" }}><span className="pp2-lab">{ELEC_LABEL[k]}</span>
        <Tags list={lists[k]} label={ELEC_LABEL[k]} canEdit={canEdit} onChange={L => api.saveElecLists({ ...lists, [k]: L })} /></div>)}
    </section>
    {canEdit && importer && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{importer}<span className="pp2-sub">reprend les références d'un tableau de configuration (rien n'est écrasé)</span></div>}
    {sheet && <CompSheet c={sheet} gammes={gammes} scopes={scopes} onSave={onSave} onRemove={onRemove} onClose={() => setSheet(null)} />}
  </div>;
}
