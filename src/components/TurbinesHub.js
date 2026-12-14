// v267 (demandé : « un seul onglet Turbines, avec la production turbines et la gestion des turbines pour les ORC ; les informations des
// turbines, des roues et des injecteurs ne sont vraies que dans la production turbines ») : page « Turbines » à deux sous-pages.
//  · Production : la page de Jérémie (ProdTurbines, échangée par le kit) — seul endroit où l'on saisit turbines, arbres, roues, injecteurs ;
//    la turbine est attribuée à un ORC par son champ « Affaire / client », proposé parmi les PJ du planning.
//  · (v267, remplacé en v270 par turbineNeeds.js : besoins PJ + SAV, turbines glissées) Besoins des ORC : rien à saisir — pour chaque PJ en cours, les turbines nécessaires d'après sa gamme, celles qui lui sont attribuées
//    dans la production, leur date de fin prévue (calcul de la production) et ce qui coince ; stocks de roues et d'injecteurs.
// Plus : « Importer des données (JSON) » (propriétaire et liste d’accès de la production, v268) pour reprendre les données de l'outil Claude de Jérémie, avec aperçu avant écriture.
import { PlanSwitch } from "./PlanSwitch";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, btn as themeBtn } from "../theme";
import { ProdTurbines } from "./ProdTurbines";
import { usePointerDnD } from "../pointerDrag";
import { MoreMenu } from "./MoreMenu"; // v763
import { NavIcon, PageHead, PageHeadOff, chipStyle, Segmented, tileBtn } from "./SharedUI";
import { stageSoft } from "../theme";
import { createPortal } from "react-dom";
import { installedProjects } from "../turbineNeeds"; // v662
import { TurbMailDlg } from "./TurbMailDlg"; // v665
import { TurbSheetDlg } from "./TurbSheetDlg"; // v669
import { holesInfo } from "../turbCfg";
import { mailAttribOps } from "../turbMailImport";
import { pjOfSav, savProjects, savParts, partsCfg, savCfg } from "../turbineNeeds"; // v679, v680
import { monthOf, swapNeedKeys, placeNeedKey, TURB_CFGS, cfgById, machinesOf, proposeAlloc, SAV_STATUTS, needsExport, refsOf, buildNeeds, assignOps, unassignOps, installOps, allocOps, unallocOps, stockTiles, injInfo, maxBouches, autoFill, roueConflict, prodState, workDate, pjOfAffaire, closedNeeds } from "../turbineNeeds";
import { getPjMeta, CountryFlag } from "../pjMeta";
import { crSnapshot, crHtml, crWeekKey, CR_KEEP } from "../turbineCr";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { useFitHeight } from "../fitHeight";

const COLLS = ["turbines", "arbres", "pieces", "roues", "injecteurs"];
export { prodState, workDate, pjOfAffaire };

// v270 : fenêtre d'un besoin SAV (création / modification) — L hors du composant (sinon le champ perd le focus à chaque frappe)
const L = ({ l, children }) => <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 12, color: T.ink500 }}>{l}{children}</label>;
// v383 (demandé : « revoir la demande de turbines SAV ») : statut hypothétique / confirmée, PJ, un ORC ou plusieurs du même PJ, nombre de turbines,
// chaque turbine liée à un ORC ou « à préciser après l'intervention » (proposition automatique), ticket et intervention SAV liés. Rouvrable.
const PJ_BASE = pj => pjOfSav(pj).replace(/-\d+$/, ""); // v679 : SAV468 = PJ468
function SavDialog({ doc, init, rows, sav, onSave, onDelete, onClose }) {
  const [v, setV] = useState(() => { const i = init || {}, legacy = !i.qty && i.cfg ? cfgById(i.cfg) : null;
    return { label: "", pj: "", scope: "one", orcs: [], qty: legacy ? legacy.n : 2, gamme: legacy ? legacy.g : "100", alloc: [], statut: "hypo", ticket: "", inter: "", roue: "", inj: "", injB: "", date: "", note: "", ...i, parts: savParts(i), ...(legacy ? { qty: legacy.n, gamme: legacy.g } : {}) }; });
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const set = patch => setV(x => ({ ...x, ...patch }));
  const pjs = useMemo(() => [...new Set((rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => PJ_BASE(r.pj)))].sort((p, q) => p.localeCompare(q, "fr", { numeric: true })), [rows]);
  const savs = useMemo(() => savProjects(rows, sav), [rows, sav]); // v679 : projets SAV (SAV468, suite du PJ468)
  const [txt, setTxt] = useState(() => (init && /^SAV\d/i.test(init.label || "") && pjOfSav(init.label) === init.pj ? init.label : (init && init.pj) || ""));
  const M = machinesOf(rows, v.pj), chosen = v.scope === "one" ? M.filter(m => m.pj === (v.orcs || [])[0]) : M.filter(m => (v.orcs || []).includes(m.pj));
  const qty = Math.max(1, Math.min(30, Math.round(+v.qty || 1))), alloc = Array.from({ length: qty }, (_, i) => (v.alloc || [])[i] || "");
  const choosePj = t => { setTxt(t); const pj = pjOfSav(t), L = machinesOf(rows, pj), num = String(pj).replace(/\D/g, "");
    set({ pj, orcs: L.length === 1 ? [L[0].pj] : [], scope: L.length > 1 ? v.scope : "one", gamme: L[0] ? L[0].g : v.gamme, label: v.label && !/^SAV\d*$/.test(v.label) ? v.label : (num ? "SAV" + num : v.label), alloc: [] }); };
  const setOrcs = orcs => { const L = M.filter(m => orcs.includes(m.pj)), q = L.reduce((t, m) => t + (m.per || 1), 0) || qty; set({ orcs, qty: q, alloc: v.scope === "one" ? proposeAlloc(L, q) : alloc.map(x => (orcs.includes(x) ? x : "")) }); };
  const g = v.gamme === "20" ? "20" : "100", roues = refsOf(doc, "roues", g), injs = refsOf(doc, "injecteurs", g), ii = v.inj ? injInfo(doc, v.inj) : null, mx = ii ? maxBouches(ii.ouv) : 99;
  const tickets = Object.entries((sav && sav.tickets) || {}).filter(([, t]) => t && (!v.pj || PJ_BASE(t.pj) === PJ_BASE(v.pj))).sort((p, q) => q[0].localeCompare(p[0]));
  const inters = Object.entries((sav && sav.inters) || {}).filter(([, i]) => i && (!v.pj || PJ_BASE(i.pj) === PJ_BASE(v.pj)) && (!v.ticket || !i.tk || i.tk === v.ticket)).sort((p, q) => q[0].localeCompare(p[0]));
  const f = { minHeight: 34, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, padding: "0 8px", width: "100%", boxSizing: "border-box" };
  const seg = (on, onClick, label, tone) => <button type="button" role="radio" aria-checked={on} onClick={onClick} style={{ flex: 1, minHeight: 34, borderRadius: 8, border: "1px solid " + (on ? (tone || T.ink900) : T.line), background: on ? (tone ? "color-mix(in srgb, " + tone + " 14%, " + T.card + ")" : T.surfaceAlt) : T.card, color: on ? (tone || T.ink900) : T.ink700, fontWeight: on ? 600 : 500, fontSize: FZ.sm, cursor: "pointer", fontFamily: T.font }}>{label}</button>;
  const unknown = alloc.filter(x => !x).length, P = v.parts || savParts(null);
  // v680 : de quoi le SAV a besoin (au moins une coche)
  const togPart = k => { const n = { ...P, [k]: !P[k] }; if (n.turb || n.roue || n.inj) set({ parts: n }); };
  const qtyL = P.turb ? "Nombre de turbines" : P.roue && P.inj ? "Nombre de jeux roue + injecteur" : P.roue ? "Nombre de roues" : "Nombre d'injecteurs";
  const ok = v.label.trim() && v.pj;
  return (<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label={init && init.id ? "Demande de turbines " + (init.label || "") : "Nouvelle demande de turbines SAV"} style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(640px,100%)", maxHeight: "calc(100dvh - 32px)", overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>{init && init.id ? "Demande de turbines · " + (init.label || "SAV") : "Nouvelle demande de turbines SAV"}</div>
      <div role="radiogroup" aria-label="Statut de la demande" style={{ display: "flex", gap: 6 }}>{seg(v.statut === "hypo", () => set({ statut: "hypo" }), "Hypothétique", T.amber600)}{seg(v.statut === "conf", () => set({ statut: "conf" }), "Confirmée", T.emerald600)}</div>
      <div role="group" aria-label="Besoin du SAV" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: T.ink500, marginRight: 4 }}>Besoin de</span>
        {[["turb", "Turbines"], ["roue", "Roue"], ["inj", "Injecteur"]].map(([k, l]) => { const on = !!P[k], last = on && [P.turb, P.roue, P.inj].filter(Boolean).length === 1;
          return <label key={k} title={last ? "Gardez au moins une pièce" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + (on ? T.accentInk : T.line), background: on ? T.card : "transparent", fontSize: FZ.sm, cursor: last ? "default" : "pointer", color: on ? T.ink900 : T.ink700 }}>
            <input type="checkbox" checked={on} disabled={last} onChange={() => togPart(k)} />{l}</label>; })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
        <L l="PJ ou projet SAV"><input list="enogia-sav-pjs" value={txt} onChange={e => choosePj(e.target.value.trim().toUpperCase())} placeholder="PJ406 ou SAV406" autoFocus={AF} style={f} /><datalist id="enogia-sav-pjs">{[...pjs, ...savs].map(p => <option key={p} value={p} label={/^SAV/.test(p) ? "suite du " + pjOfSav(p) : undefined} />)}</datalist></L>
        <L l="N° SAV / client"><input value={v.label} onChange={e => set({ label: e.target.value })} placeholder="SAV406" style={f} /></L>
        <L l="Pour le"><input type="date" value={v.date} onChange={e => set({ date: e.target.value })} style={f} /></L>
      </div>
      {v.pj && <div style={{ display: "flex", flexDirection: "column", gap: 8, background: T.surfaceAlt, borderRadius: 8, padding: "10px 12px" }}>
        <div role="radiogroup" aria-label="Pour un ORC ou plusieurs" style={{ display: "flex", gap: 6 }}>{seg(v.scope === "one", () => set({ scope: "one", orcs: (v.orcs || []).slice(0, 1) }), "Un ORC")}{seg(v.scope === "multi", () => set({ scope: "multi" }), "Plusieurs ORC de " + v.pj)}</div>
        {M.length === 0 ? <div style={{ fontSize: 12, color: T.ink500 }}>Aucun ORC de {v.pj} dans le planning : les turbines resteront « à préciser ».</div>
        : v.scope === "one" ? <L l="ORC"><select value={(v.orcs || [])[0] || ""} onChange={e => setOrcs(e.target.value ? [e.target.value] : [])} style={f}><option value="">À préciser après l'intervention</option>{M.map(m => <option key={m.pj} value={m.pj}>{m.pj}{m.gamme ? " · " + m.gamme : ""} · {m.per} turbine{m.per > 1 ? "s" : ""}</option>)}</select></L>
        : <div role="group" aria-label="ORC concernés" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{M.map(m => { const on = (v.orcs || []).includes(m.pj); return <label key={m.pj} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + (on ? T.accentInk : T.line), background: on ? T.card : "transparent", fontSize: FZ.sm, cursor: "pointer" }}>
            <input type="checkbox" checked={on} onChange={() => setOrcs(on ? v.orcs.filter(x => x !== m.pj) : [...(v.orcs || []), m.pj])} />{m.pj}<span style={{ fontSize: 12, color: T.ink500 }}>{m.per} t.</span></label>; })}</div>}
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <L l={qtyL}><input type="number" min={1} max={30} value={v.qty} onChange={e => set({ qty: e.target.value })} style={{ ...f, width: 110 }} /></L>
          <L l={P.turb ? "Turbine" : "Pour turbine"}><select value={g} onChange={e => set({ gamme: e.target.value })} style={{ ...f, width: 130 }}><option value="100">100 kW</option><option value="20">20 kW</option></select></L>
          {(v.scope === "multi" ? chosen.length > 0 : chosen.length === 1) && <button type="button" onClick={() => set({ alloc: proposeAlloc(chosen, qty) })} style={{ ...themeBtn("sec", "sm"), minHeight: 34 }}>Proposer la répartition</button>}
        </div>
        <div role="group" aria-label="ORC de chaque turbine" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 6 }}>
          {alloc.map((x, i) => <label key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink500 }}>T{i + 1}
            <select value={x} onChange={e => { const A = alloc.slice(); A[i] = e.target.value; set({ alloc: A }); }} aria-label={"ORC de la turbine " + (i + 1)} style={{ ...f, minHeight: 30, color: x ? T.ink900 : T.ink500 }}><option value="">À préciser</option>{(chosen.length ? chosen : M).map(m => <option key={m.pj} value={m.pj}>{m.pj}</option>)}</select></label>)}
        </div>
        <div style={{ fontSize: 12, color: T.ink500 }}>{unknown ? unknown + (P.turb ? " turbine" + (unknown > 1 ? "s" : "") : " pièce" + (unknown > 1 ? "s" : "")) + " à préciser : le SAV indiquera l'ORC après son intervention (« modifier » sur la carte)." : (P.turb ? "Chaque turbine est liée à un ORC" : "Chaque pièce est liée à un ORC")}</div>
      </div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
        <L l="Ticket SAV lié">{sav ? <select value={v.ticket} onChange={e => set({ ticket: e.target.value, inter: "" })} style={f}><option value="">Aucun</option>{tickets.map(([id, t]) => <option key={id} value={id}>{id} · {t.pj}{t.det ? " · " + String(t.det).slice(0, 40) : ""}</option>)}{v.ticket && !tickets.some(([id]) => id === v.ticket) && <option value={v.ticket}>{v.ticket}</option>}</select>
          : <input value={v.ticket} onChange={e => set({ ticket: e.target.value.trim() })} placeholder="TC-26-03" style={f} />}</L>
        <L l="Intervention liée">{sav ? <select value={v.inter} onChange={e => set({ inter: e.target.value })} style={f}><option value="">Aucune</option>{inters.map(([id, i]) => <option key={id} value={id}>{id} · {i.pj}{i.a ? " · " + i.a.slice(8, 10) + "/" + i.a.slice(5, 7) : ""}</option>)}{v.inter && !inters.some(([id]) => id === v.inter) && <option value={v.inter}>{v.inter}</option>}</select>
          : <input value={v.inter} onChange={e => set({ inter: e.target.value.trim() })} placeholder="INT-012" style={f} />}</L>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
        {P.roue && <L l="Roue"><select value={v.roue} onChange={e => set({ roue: e.target.value })} style={f}><option value="">À choisir</option>{[...new Set([...roues, ...(v.roue ? [v.roue] : [])])].map(r => <option key={r} value={r}>{r}</option>)}</select></L>}
        {P.inj && <L l="Injecteur"><select value={v.inj} onChange={e => set({ inj: e.target.value })} style={f}><option value="">À choisir</option>{[...new Set([...injs, ...(v.inj ? [v.inj] : [])])].map(r => <option key={r} value={r}>{r}</option>)}</select></L>}
        {P.inj && <L l={"Bouchages" + (ii && ii.ouv ? " (sur " + ii.ouv + ")" : "")}><input type="number" min={0} max={mx} value={v.injB} onChange={e => set({ injB: e.target.value === "" ? "" : String(Math.max(0, Math.min(mx, Math.round(+e.target.value)))) })} style={f} /></L>}
      </div>
      <L l="Note"><input value={v.note} onChange={e => set({ note: e.target.value })} style={f} /></L>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        {onDelete && <button type="button" style={{ ...themeBtn("dan", "md"), marginRight: "auto" }} onClick={onDelete}>Supprimer</button>}
        <button type="button" style={themeBtn("sec", "md")} onClick={onClose}>Annuler</button>
        <button type="button" style={themeBtn("pri", "md")} disabled={!ok} onClick={() => onSave({ ...v, parts: P, roue: P.roue ? v.roue : "", inj: P.inj ? v.inj : "", injB: P.inj ? v.injB : "", label: v.label.trim(), qty, gamme: g, alloc, orcs: v.scope === "one" ? (v.orcs || []).slice(0, 1) : (v.orcs || []) })}>Enregistrer</button>
      </div>
      {!ok && <div style={{ fontSize: 12, color: T.ink500, textAlign: "right" }}>Indiquez le PJ (ou le projet SAV) et le n° SAV</div>}
      {v.pj && txt && pjOfSav(txt) !== txt && <div style={{ fontSize: 12, color: T.ink500 }}>{txt} est la suite du {v.pj} : ses ORC, tickets et interventions sont repris</div>}
    </div>
  </div>);
}

// v271 : petite fenêtre de choix ancrée sur le jeton cliqué (configuration, roue, injecteur + bouchages)
function ChoicePop({ anchor, title, options, value, onPick, onClose, extra }) {
  const ref = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (ref.current && !ref.current.contains(e.target) && !(anchor && anchor.contains(e.target))) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); const b = ref.current && ref.current.querySelector("button"); if (b) b.focus({ preventScroll: true });
    return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [anchor, onClose]);
  const r = anchor ? anchor.getBoundingClientRect() : { left: 0, bottom: 0 };
  return createPortal(<div ref={ref} role="dialog" aria-label={title} className="enogia-bell-peek" style={{ position: "fixed", left: Math.max(8, Math.min(r.left, window.innerWidth - 300)), top: Math.min(r.bottom + 6, window.innerHeight - 220), width: 288, zIndex: 10020, ...glassPanel(), border: "none", color: T.ink900, borderRadius: 16, boxShadow: T.shadowLg, padding: 10, transformOrigin: "top left", fontFamily: T.font }}>
    <div style={{ fontSize: 12, color: T.ink500, fontWeight: 500, marginBottom: 6 }}>{title}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {options.map(o => <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onPick(o.v)} style={chipStyle(o.v === value)}>
        {o.l}{o.q != null && <span style={{ fontSize: FZ.xs, fontVariantNumeric: "tabular-nums", color: o.v === value ? T.card : o.q > 0 ? T.ink500 : T.red600, opacity: o.v === value ? 0.8 : 1 }}>{o.q}</span>}</button>)}
      {!options.length && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucune référence dans la production turbines</span>}
    </div>
    {extra}
  </div>, document.body);
}

// v272 (maquette « Besoins v2 » validée, audit apple-design) : un plateau par turbine attendue (turbine · roue · injecteur), la pièce prévue
// écrite en filigrane dans son logement ; pendant le glisser, les logements qui acceptent la pièce s'allument, celui dont la référence
// correspond passe en vert, les autres s'effacent ; la pièce atterrit dans son logement. Toucher une tuile puis un logement = même chose
// (clavier, tablette). Clic sur un logement vide sans pièce choisie = choisir la référence prévue. « Remplir automatiquement » propose
// une affectation du stock (annulable). Anneau d'avancement par PJ, barre « % des pièces attribuées ». × = retour au stock.
const SOON_D = 30; // v533 : un besoin à 30 jours ou moins, pas encore prêt = « bientôt » (orange)
const fdS = s => (s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) : "—");
const fdW = s => (s ? new Date(String(s).slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—"); // v763 : « 14 oct. »
// v662 (« un bouton pour voir les projets installés ; communication entre fiche projet et besoin turbine sur la configuration ») :
// PJ expédiés, clos ou dont les turbines sont posées — configuration prévue (fiche projet) et pièces montées, cherchable
const INST_ST = { shipped: "expédié", clos: "besoin clos", installe: "turbines posées" };
function InstalledDlg({ list, onClose }) {
  const [q, setQ] = useState(""), Q = q.trim().toLowerCase();
  const L = Q ? list.filter(x => [x.pj, x.nom, x.gamme, x.roue, x.inj, ...x.mounted].join(" ").toLowerCase().includes(Q)) : list;
  const fdY = d => (d ? String(d).slice(8, 10) + "/" + String(d).slice(5, 7) + "/" + String(d).slice(2, 4) : "");
  return createPortal(<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-label="Projets installés" className="enogia-modal-pop" onKeyDown={e => { if (e.key === "Escape") onClose(); }} style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(1100px,100%)", maxHeight: "86dvh", display: "flex", flexDirection: "column", fontFamily: T.font, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 10px", flexWrap: "wrap" }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>Projets installés <span style={{ fontWeight: 500, color: T.ink500, fontSize: FZ.sm }}>· {list.length}</span></div>
        <span style={{ flex: 1 }} />
        <input type="search" value={q} onChange={e => setQ(e.target.value)} autoFocus={AF} placeholder="PJ, projet, roue, injecteur" aria-label="Chercher un projet installé" style={{ minHeight: 34, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: 13, fontFamily: T.font, padding: "0 10px", width: 220 }} />
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...themeBtn("ghost", "sm"), minWidth: 32 }}><NavIcon name="close" size={16} /></button>
      </div>
      <div style={{ fontSize: 12, color: T.ink500, padding: "0 18px 8px" }}>Configuration prévue = fiche projet (la même que dans les Besoins et la fiche de lancement de fab) ; monté = turbines et pièces sorties pour ce PJ.</div>
      <div style={{ overflowY: "auto", overflowX: "hidden", minHeight: 0, padding: "0 18px 14px" }}>
        {L.length === 0 ? <div style={{ padding: 24, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>{list.length ? "Aucun projet installé ne correspond" : "Aucun projet installé pour l'instant"}</div>
          : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["PJ", "Projet", "Prévu (fiche projet)", "Monté", "Statut"].map(h => <th key={h} scope="col" style={{ position: "sticky", top: 0, background: T.card, textAlign: "left", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line }}>{h}</th>)}</tr></thead>
            <tbody>{L.map(x => <tr key={x.pj} style={{ borderBottom: "1px solid " + T.line }}>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}><b style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.pj}</b></td>
              <td style={{ padding: "6px 8px", color: T.ink700, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x.nom}>{x.nom || "—"}<div style={{ fontSize: 12, color: T.ink500 }}>{[x.gamme, x.cfg].filter(Boolean).join(" · ")}</div></td>
              <td style={{ padding: "6px 8px", color: T.ink900 }}>{[x.roue && "roue " + x.roue, x.inj && "injecteur " + x.inj, x.inj && (x.injB ? x.injB + " bouchage" + (x.injB > 1 ? "s" : "") : "vierge")].filter(Boolean).join(" · ") || <span style={{ color: T.ink500 }}>—</span>}</td>
              <td style={{ padding: "6px 8px", color: T.ink700 }}>{x.mounted.length ? x.mounted.join(" ; ") : <span style={{ color: T.ink500 }}>—</span>}</td>
              <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: T.ink700 }}>{INST_ST[x.st]}<div style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{x.inst ? "posée le " + fdY(x.inst) : x.depart ? "départ " + fdY(x.depart) : ""}</div></td>
            </tr>)}</tbody></table>}
      </div>
    </div></div>, document.body);
}
const U2 = v => String(v || "").trim().toUpperCase();
const NEEDS_CSS = `
.enogia-nd-glass{background:var(--nd-bg)}
.enogia-nd-tile{transition:transform var(--e-dur-micro) cubic-bezier(.2,.8,.2,1),box-shadow var(--e-dur-micro),opacity var(--e-dur-menu)}
.enogia-nd-tile:active{transform:scale(.97)}
.enogia-nd-sock{transition:background var(--e-dur-menu),box-shadow var(--e-dur-menu),transform var(--e-dur-menu) cubic-bezier(.2,.8,.2,1),opacity var(--e-dur-menu)}
.enogia-nd-sock[role=button]{cursor:pointer}
.enogia-nd-sock[role=button]:active{transform:scale(.97);transition-duration:var(--e-dur-micro)}
.enogia-nd-grip{width:20px;height:28px;display:inline-grid;place-items:center;color:var(--nd-mute);border-radius:6px;cursor:grab;touch-action:none;flex-shrink:0}
.enogia-nd-grip:hover,.enogia-nd-grip:focus-visible{color:var(--nd-ink);background:var(--nd-alt)}
.enogia-nd-rank{min-width:24px;height:24px;padding:0 6px;border:none;border-radius:999px;background:transparent;color:var(--nd-mute);font:600 12px var(--nd-font);font-variant-numeric:tabular-nums;cursor:pointer}
.enogia-nd-rank:hover,.enogia-nd-rank[aria-expanded=true]{background:var(--nd-alt);color:var(--nd-ink)}
.enogia-nd-need{transition:box-shadow var(--e-dur-menu),opacity var(--e-dur-menu)}
.enogia-nd-need.is-lifted{opacity:.35}
.enogia-nd-pick{animation:enogiaNdPick var(--e-dur-menu) cubic-bezier(.2,.8,.2,1);transform-origin:top left}
@keyframes enogiaNdPick{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
.enogia-nd-pick button.slot:hover{background:var(--nd-alt)}
.enogia-nd-rk{min-width:30px;height:30px;padding:0 6px;border-radius:8px;border:1px solid var(--nd-line);background:var(--nd-alt);color:var(--nd-ink);font:600 13px var(--nd-font);font-variant-numeric:tabular-nums;display:inline-grid;place-items:center;flex-shrink:0;cursor:pointer}
span.enogia-nd-rk{cursor:default}
.enogia-nd-rk[aria-expanded=true]{border-color:var(--nd-ink)}
.enogia-nd-chev>*{transition:transform var(--e-dur-menu) var(--e-ease)}
.enogia-nd-chev[data-open="1"]>*{transform:rotate(180deg)}
@media (hover:hover){.enogia-nd-chev:hover,.enogia-nd-rk:hover{background:var(--nd-alt)}}
.enogia-nd-month{position:sticky;z-index:2;border-bottom:1px solid var(--nd-line)}
.enogia-nd-land{animation:enogiaNdLand 260ms cubic-bezier(.2,.8,.2,1)}
@keyframes enogiaNdLand{0%{transform:scale(1.06)}100%{transform:scale(1)}}
@media (prefers-reduced-motion: reduce){.enogia-nd-pick{animation:none}.enogia-nd-land{animation:none}.enogia-nd-sock,.enogia-nd-tile{transition:none}}

@media (max-width: 860px){.enogia-nd-app{grid-template-columns:1fr !important;height:auto !important;overflow:clip !important}.enogia-nd-need{grid-template-columns:1fr !important}.enogia-nd-id,.enogia-nd-dt{border-right:none !important;border-bottom:1px solid var(--nd-line)}.enogia-nd-stock{position:sticky !important;bottom:var(--e-bottom-safe,0px);order:2;z-index:6;border-right:none !important;border-top:1px solid var(--nd-line);max-height:50vh;overflow-y:auto}.enogia-nd-stock[data-open="0"]{max-height:52px;overflow:hidden}.enogia-nd-drawer{display:inline-flex !important}}
/* v333 (audit tablette) : sous 860 px, le stock devient un tiroir collé en bas, replié par défaut (toucher une pièce le referme) */`;
// v300 (maquette V300 validée : « Go ») : tuile du stock compacte, 30 px, liseré de couleur à gauche, quantité à droite
function Tile({ ctx, p, k, title, sub, q, disabled, tc, subMono }) { const { dnd, canEdit, setPicked, isPicked } = ctx; const on = !!(dnd.drag && (p.kind === "turbine" ? dnd.drag.id === p.id : dnd.drag.stockId === p.stockId && String(dnd.drag.bouches) === String(p.bouches)));
    return <div role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled || undefined} aria-pressed={isPicked(p)} className="enogia-nd-tile" aria-label={title + " " + sub + (q != null ? ", " + q + " en stock" : "")} title={title + (sub ? " · " + sub : "")}
      {...(canEdit && !disabled ? dnd.dragProps(p) : {})}
      onClick={() => { if (!canEdit || disabled) return; setPicked(isPicked(p) ? null : p); }}
      onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && canEdit && !disabled) { e.preventDefault(); setPicked(isPicked(p) ? null : p); } }}
      style={{ display: "flex", alignItems: "center", gap: 6, height: 30, padding: "0 8px 0 10px", boxSizing: "border-box", minWidth: 0, borderRadius: 8, background: T.card, boxShadow: "inset 3px 0 0 " + k + ", inset 0 0 0 " + (isPicked(p) ? "2px " + T.ink900 : "1px " + T.line), cursor: canEdit && !disabled ? "grab" : "default", touchAction: "none", userSelect: "none", opacity: on ? 0.25 : disabled ? 0.45 : 1, fontFamily: T.font }}>
      <span style={{ flex: 1, minWidth: 0, fontWeight: 500, fontSize: 12, color: tc || T.ink900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</span>
      {sub && <span style={{ fontSize: subMono ? 12 : 12, fontFamily: subMono ? T.fontMono : T.font, color: T.ink500, whiteSpace: "nowrap" }}>{sub}</span>}
      {q != null && <span style={{ fontSize: 12, fontWeight: 500, fontVariantNumeric: "tabular-nums", color: q ? T.ink700 : T.red600 }}>{q}</span>}
    </div>; }
const IC = {
  ok: <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M2.5 6.5l2.2 2.2L9.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  lock: <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" style={{ flexShrink: 0 }}><rect x="2.5" y="5.5" width="7" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M4 5.5V4a2 2 0 014 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>,
  grip: <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" style={{ flexShrink: 0 }}><g fill="currentColor"><circle cx="2" cy="3" r="1.4" /><circle cx="8" cy="3" r="1.4" /><circle cx="2" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="2" cy="13" r="1.4" /><circle cx="8" cy="13" r="1.4" /></g></svg>,
  plus: <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M6 2.5v7M2.5 6h7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
};
// v373 (piste E) puis v387 (piste A de v386-cartes-besoins : « le chiffre dans la liste d'importance, ouvrir un petit pop-up à droite pour montrer l'ordre
// en priorité ») : pop-up ancré à droite du numéro, tout l'ordre de priorité ; on touche la ligne où placer le besoin.
function RankPicker({ n, at: anchor, list, rankOf, onPlace, onClose }) {
  const at = anchor.isConnected ? anchor.getBoundingClientRect() : { left: 8, right: 8, top: 8, bottom: 8 };
  const ref = React.useRef(null);
  React.useEffect(() => { const el = ref.current; const me = el && el.querySelector("button.slot[aria-current]"); if (me) me.scrollIntoView({ block: "center" }); const f = el && el.querySelector("button.slot:not([aria-current])"); if (f) f.focus({ preventScroll: true });
    const k = e => { if (e.key === "Escape") onClose(); }, c = e => { if (el && !el.contains(e.target) && !e.target.closest(".enogia-nd-rk")) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", c); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", c); }; }, [onClose]);
  const W = 300, H = Math.min(420, 70 + list.length * 40), left = at.right + 8 + W <= window.innerWidth - 8 ? at.right + 8 : Math.max(8, at.left - 8 - W), top = Math.max(8, Math.min(at.top - 10, window.innerHeight - H - 8));
  return <div ref={ref} role="dialog" aria-label={"Ordre de priorité · placer " + n.label} className="enogia-nd-pick" style={{ position: "fixed", left, top, zIndex: 9000, width: W, maxHeight: H, overflowY: "auto", ...glassPanel(), border: "none", borderRadius: 16, boxShadow: T.shadowLg, padding: 8, fontFamily: T.font }}>
    <div style={{ fontSize: 14, fontWeight: 600, color: T.ink900, padding: "2px 6px 2px" }}>Ordre de priorité</div>
    <div style={{ fontSize: 12, color: T.ink500, padding: "0 6px 6px" }}>Touchez une ligne pour y placer {n.label}</div>
    {list.map(m => { const rk = rankOf.get(m.key), cur = m.key === n.key;
      return <button key={m.key} type="button" className="slot" aria-current={cur ? "true" : undefined} onClick={() => (cur ? onClose() : onPlace(m))}
        style={{ display: "grid", gridTemplateColumns: "26px minmax(0,1fr) auto", gap: 8, alignItems: "center", width: "100%", minHeight: 38, padding: "4px 8px", border: "none", borderRadius: 8, background: cur ? T.amber100 : "transparent", boxShadow: cur ? "inset 0 0 0 1px " + T.amber600 : "none", color: T.ink900, cursor: "pointer", textAlign: "left", fontFamily: T.font }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{rk}</span>
        <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontSize: 13 }}><b style={{ fontWeight: 600 }}>{m.label}</b> <span style={{ color: T.ink500, fontSize: 12 }}>{fdS(m.date)}</span></span>
        <span style={{ fontSize: 12, color: cur ? T.amber600 : m.kind === "sav" ? T.violet600 : T.info600, fontWeight: 600 }}>{cur ? "ici" : m.kind === "sav" ? "SAV" : "ORC"}</span></button>; })}
  </div>;
}
// Couleurs des 4 états d'un logement (jetons du thème, clair et sombre)
// v533 (demandé : « une turbine allouée en retard sur la date de besoin : couleur particulière, hachurée rouge et bleu ») : late
const TONES = () => ({
  late: { bg: "repeating-linear-gradient(135deg," + T.red100 + " 0 7px," + T.info100 + " 7px 14px)", bd: T.red600, ink: T.red600 },
  roue: { bg: T.accentSoft, bd: T.accentInk, ink: T.accentInk }, inj: { bg: T.violet100, bd: T.violet600, ink: T.violet600 },
  turbine: { bg: T.info100, bd: T.info600, ink: T.info600 }, inst: { bg: T.emerald100, bd: T.emerald600, ink: T.emerald600 }, bad: { bg: T.red100, bd: T.red600, ink: T.red600 },
});
// Logement d'un emplacement (roue, injecteur, turbine) : hauteur fixe 40 px, jamais de retour à la ligne.
// Vide = contour pointillé + « + » (pièce prévue en gris, ou « à choisir » en ambre) ; rempli = fond teinté + contour plein (tone).
// v680 : pièce non demandée par le SAV (coches de la demande)
const NoPart = ({ l }) => <div aria-label={l + " : pas demandé"} style={{ minHeight: 44, borderRadius: 8, background: T.surfaceAlt, color: T.ink500, fontSize: 12, display: "grid", placeItems: "center", padding: "0 6px", textAlign: "center" }}>Pas demandé</div>;
function Sock({ ctx, n, s, kind, label, want, tone, empty, hint, children }) {
    const { dnd, canEdit, picked, active, landed, drop, setMsg, setPop } = ctx;
    const filled = !!tone, key = n.key + "#" + s.i + ":" + kind, g = n.cfg.g;
    // v302 (demandé : « quand la turbine est marquée installée, impossible de supprimer l'injecteur ou la roue ») : logement verrouillé
    const lock = !!s.installee && kind !== "turbine";
    const acc = p => !lock && !!p && !filled && p.kind === kind && (!p.g || p.g === g);
    const can0 = active && acc(active);
    // v274 : turbine portant une autre roue, ou roue d'une autre référence = refusée (rouge) ; le dépôt donne le message d'erreur
    const refused = can0 && n.roue && ((kind === "turbine" && roueConflict({ roue: active.roue, sansRoue: !active.roue }, n)) || (kind === "roue" && U2(active.ref) !== U2(n.roue)));
    const can = can0 && !refused, over = dnd.over === key && can;
    const bd = refused ? "1.5px solid " + T.red600 : over ? "2px solid " + T.emerald600 : can ? "1.5px solid " + T.ink700 : filled ? "1.5px solid " + tone.bd : "1px dashed " + T.ink300;
    return <div {...(canEdit ? dnd.dropProps(key, acc, d => drop(n, s.i, d)) : {})} className={"enogia-nd-sock" + (landed === key ? " enogia-nd-land" : "")}
      title={!filled && hint ? label + " : " + (want || "") + " (" + hint + ")" : undefined} role={!filled && !lock ? "button" : undefined} tabIndex={!filled && !lock ? 0 : undefined} aria-label={!filled ? label + " pour " + n.label + (lock ? ", verrouillé : turbine installée" : want ? ", prévu " + want : "") : undefined}
      onClick={!filled ? (e => { if (!canEdit || lock) return; if (picked) { if (acc(picked)) drop(n, s.i, picked); else setMsg({ t: "Cette pièce ne va pas dans ce logement.", warn: true }); } else if (kind !== "turbine") setPop({ n, kind: kind === "roue" ? "roue" : "inj", el: e.currentTarget }); }) : undefined}
      onKeyDown={!filled ? (e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }) : undefined}
      style={{ position: "relative", minWidth: 0, height: 52, borderRadius: 8, padding: "0 10px", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center", gap: 1, border: bd, cursor: !filled && canEdit && !lock ? "pointer" : "default",
        background: refused ? T.red100 : over ? T.emerald100 : can ? T.surfaceAlt : filled ? tone.bg : "transparent", transform: over ? "scale(1.03)" : "none", opacity: active && !can0 && !filled ? 0.35 : 1 }}>
      {filled ? children : <>
        {/* v388 (piste B) : logement de 52 px sur deux lignes — pièce prévue en 16 px, puis l'indication */}
        <span style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
          <span style={{ display: "inline-flex", color: refused ? T.red600 : T.ink500 }}>{lock ? IC.lock : IC.plus}</span>
          <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: want && !refused ? (kind === "turbine" ? T.fontMono : T.fontDisplay) : T.font, fontSize: want && !refused ? 15 : 13, fontWeight: want ? 600 : 500, color: refused ? T.red600 : T.ink500 }}>{refused ? "Refusé : roue " + n.roue : want || empty || (kind === "turbine" ? "à glisser" : "Choisir")}</span></span>
        {(hint || lock) && !refused && <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", paddingLeft: 16 }}>{lock ? "verrouillé" : hint}</span>}
</>}
    </div>;
  }
// contenu d'un logement rempli : quoi (icône + état), référence complète, détail
// v372 (demandé : « les trois pièces sur une ligne de 36 px », passe apple-design) : une ligne — icône d'état + référence ; quoi et détail dans la bulle
function Piece({ tone, icon, label, val, mono, detail, x }) {
  // v388 (piste B) : deux lignes — référence en 15–16 px, détail (état, origine) dessous
  return <><span title={label + " : " + val + (detail ? " · " + detail : "")} style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0, paddingRight: x ? 18 : 0 }}>
      <span style={{ display: "inline-flex", color: tone.ink }}>{icon}</span>
      <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: mono ? T.fontMono : T.fontDisplay, fontSize: mono ? 15 : 16, fontWeight: 600, letterSpacing: mono ? 0 : "-.01em", color: tone.ink }}>{val}</span></span>
    {detail && <span style={{ fontSize: 12, color: tone.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", paddingLeft: icon ? 16 : 0 }}>{detail}</span>}{x}</>;
}
// v350 (audit de performance) : défini hors du composant (sinon recréé et remonté à chaque rendu)
const Sub = ({ t, n, children }) => <div style={{ display: "flex", flexDirection: "column", gap: 3 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 500, color: T.ink500, padding: "0 2px" }}><span>{t}</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{n}</span></div>{children}</div>;
function NeedsView({ doc, api, rows, canEdit, owner, savePjMeta, authorName, savDoc }) {
  const [sheetDlg, setSheetDlg] = useState(false); // v669 : Tableau des configurations (CSV)
  const sheetCtx = useMemo(() => ({ meta: pj => getPjMeta(pj) || {}, row: pj => (rows || []).find(r => r && String(r.pj).toUpperCase() === pj) || null, roues: refsOf(doc, "roues"), injs: refsOf(doc, "injecteurs"), holes: ref => { const h = holesInfo(doc, ref); return h.known ? h.holes : 0; } }), [doc, rows]);
  const [fitRef, fitH] = useFitHeight({ min: 360 }); // v669 : la zone descend jusqu’au bas de la fenêtre (ex-min(80vh, 940px))
  const [tick, setTick] = useState(0); // la fiche PJ (pjMetaOverrides) change sans changer rows : recalcul après une modification ici
  const { needs, free } = useMemo(() => buildNeeds(doc, rows, r => getPjMeta(r.pj, r)), [doc, rows, tick]); // eslint-disable-line react-hooks/exhaustive-deps -- tick force le recalcul ; getPjMeta est stable
  // v534 (maquette v533-cr-turbines.html) : la première ouverture de la semaine par une personne qui peut modifier enregistre la photo de la page
  // (planning/prodTurbines.crSnaps["AAAA-SS"], 12 semaines) ; le CR de la semaine la compare à celle de la semaine d'avant
  const snapDone = useRef("");
  useEffect(() => {
    if (!canEdit || !doc || !rows || !rows.length) return;
    const wk = crWeekKey(new Date().toLocaleDateString("sv-SE")), S = doc.crSnaps || {};
    if (S[wk] || snapDone.current === wk) return; snapDone.current = wk;
    (async () => { if (!(await api.put("crSnaps", wk, crSnapshot(needs, free)))) return;
      const old = Object.keys(S).sort().slice(0, Math.max(0, Object.keys(S).length + 1 - CR_KEEP)); for (const k of old) await api.del("crSnaps", k); })();
  }, [canEdit, doc, rows, needs, free, api]);
  const openCr = () => {
    const live = crSnapshot(needs, free), S = (doc && doc.crSnaps) || {}, hist = Object.values(S).filter(x => x && x.week), prev = hist.filter(x => x.week < live.week).sort((a, b) => b.week.localeCompare(a.week))[0] || null;
    const w = window.open("", "_blank"); if (!w) { setMsg({ t: "Le navigateur a bloqué la fenêtre : autorisez les fenêtres pour ce site", bad: true }); return; }
    w.document.open(); w.document.write(crHtml(live, prev, hist, { logo: window.location.origin + (process.env.PUBLIC_URL || "") + "/enogia-logo-color-crop.svg" })); w.document.close();
  };
  const dnd = usePointerDnD();
  const docRef = useRef(doc); docRef.current = doc;
  const [gam, setGam] = useState("100"), [msg, setMsg] = useState(null), [sav, setSav] = useState(null), [busy, setBusy] = useState(false), [pop, setPop] = useState(null), [picked, setPicked] = useState(null), [landed, setLanded] = useState(null), [drawer, setDrawer] = useState(false), [closedDlg, setClosedDlg] = useState(false), [instDlg, setInstDlg] = useState(false), [mailDlg, setMailDlg] = useState(false);
  // v334 (demandé : « pouvoir fermer des PJ car les turbines sont déjà installées et donc plus dans la liste ») : clore / rouvrir un besoin
  const closeNeed = async n => {
    if (!(await askConfirm({ title: "Clore le besoin " + n.label + " ?", message: "Il sort de la liste des besoins (et du remplissage automatique). Les turbines et pièces déjà attribuées ne bougent pas. On le rouvre depuis « Besoins clos ».", confirmLabel: "Clore le besoin" }))) return;
    const at = new Date().toISOString(), by = authorName || "";
    const ok = n.kind === "sav" ? await api.put("besoins", n.id, { ...n.raw, done: true, doneAt: at, doneBy: by }) : await api.put("clos", n.pj, { at, by });
    setMsg({ t: ok ? "Besoin " + n.label + " clos." : "La fermeture n'a pas été enregistrée." });
  };
  const reopenNeed = async c => {
    const ok = c.kind === "sav" ? await api.put("besoins", c.id, { ...c.raw, done: false, doneAt: null, doneBy: null }) : await api.del("clos", c.pj);
    setMsg({ t: ok ? "Besoin " + c.label + " rouvert." : "La réouverture n'a pas été enregistrée." });
  };
  const closedL = closedNeeds(doc);
  useEffect(() => { if (picked) setDrawer(false); }, [picked]);
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(t); }, [msg]);
  useEffect(() => { if (!picked) return undefined; const k = e => { if (e.key === "Escape") setPicked(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [picked]);
  useEffect(() => { if (!landed) return undefined; const t = setTimeout(() => setLanded(null), 300); return () => clearTimeout(t); }, [landed]);
  const stock = useMemo(() => stockTiles(doc, gam), [doc, gam]);
  const run = async (ops, undo, land) => { if (ops.error) { setMsg({ t: ops.error, bad: true }); return false; } setBusy(true); let ok = true;
    for (const w of ops.writes || []) { if (!(await api.put(w.c, w.id, w.data))) { ok = false; break; } }
    if (ok) for (const d of ops.dels || []) { if (!(await api.del(d.c, d.id))) { ok = false; break; } }
    setBusy(false); if (ok && land) setLanded(land);
    setMsg(ok ? { t: ops.msg + (ops.warn ? " · " + ops.warn : ""), warn: !!ops.warn, undo } : { t: "L'enregistrement a échoué.", bad: true }); return ok; };
  const tileOf = d => (d.kind === "roue" ? stock.roues : stockTiles(docRef.current, d.g).injs).find(y => y.stockId === d.stockId && (d.kind === "roue" || String(y.bouches) === String(d.bouches))) || (d.kind === "roue" ? stockTiles(docRef.current, d.g).roues.find(y => y.stockId === d.stockId) : null);
  const drop = (need, slot, d) => { if (busy || !canEdit || !d) return; setPicked(null);
    if (d.kind === "turbine") { const x = free.find(y => y.id === d.id); if (!x) return;
      return run(assignOps(doc, x, need), () => { const d0 = docRef.current || {}, t = (d0.turbines || {})[x.id]; if (t) run(unassignOps(d0, { ...x, raw: { ...t, id: x.id } })); }, need.key + "#" + slot + ":turbine"); }
    const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    run(allocOps(doc, need, slot, tileOf(d), new Date(), () => id), () => { const a = ((docRef.current || {}).allocs || {})[id]; if (a) run(unallocOps(docRef.current, { id, ...a })); }, need.key + "#" + slot + ":" + d.kind);
  };
  const outTurbine = x => { if (!canEdit) return; if (x.livree && !x.raw.sortieOrc) { setMsg({ t: x.num + " a été livrée par la production : retirez-la dans la production.", warn: true }); return; } run(unassignOps(doc, x)); };
  const outAlloc = a => canEdit && run(unallocOps(doc, a));
  const setNeed = (n, patch) => { if (n.kind === "pj") { if (savePjMeta) Promise.resolve(savePjMeta(n.pj, patch)).then(() => setTick(x => x + 1)); }
    else api.put("besoins", n.id, { ...n.raw, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k.replace(/^turb(.)/, (m, c) => c.toLowerCase()), v])) }); };
  const auto = async () => { if (!canEdit || busy) return; const plan = autoFill(doc, needs, free);
    if (!plan.count) { setMsg({ t: "Rien à proposer : le stock ne contient pas les pièces prévues.", warn: true }); return; }
    const ok = await run({ writes: plan.writes, msg: plan.count + " pièce" + (plan.count > 1 ? "s" : "") + " attribuée" + (plan.count > 1 ? "s" : "") + " depuis le stock" }, async () => {
      const d0 = docRef.current || {};
      for (const id of plan.allocs) { const a = (d0.allocs || {})[id]; if (a) { const o = unallocOps(docRef.current, { id, ...a }); for (const w of o.writes) await api.put(w.c, w.id, w.data); for (const x of o.dels) await api.del(x.c, x.id); } }
      for (const id of plan.turbs) { const t = ((docRef.current || {}).turbines || {})[id]; if (t) { const o = unassignOps(docRef.current, { id, num: t.num, raw: { ...t, id } }); for (const w of o.writes) await api.put(w.c, w.id, w.data); } }
      setMsg({ t: "Remplissage annulé : tout est revenu dans le stock." }); });
    return ok; };
  const saveSav = async v => { const id = (sav && sav.id) || "s" + Date.now().toString(36); const data = { label: v.label, pj: v.pj, scope: v.scope, orcs: v.orcs || [], qty: v.qty, gamme: v.gamme, alloc: v.alloc || [], parts: v.parts || { turb: true, roue: true, inj: true }, statut: v.statut, ticket: v.ticket || "", inter: v.inter || "", roue: v.roue, inj: v.inj, injB: v.injB === "" || v.injB == null ? null : +v.injB, date: v.date, note: v.note, at: new Date().toISOString(), by: authorName || "" };
    if (await api.put("besoins", id, data)) { setSav(null); setMsg({ t: "Demande « " + v.label + " » enregistrée (" + partsCfg(savCfg(data), savParts(data)).l + ", " + SAV_STATUTS[v.statut].toLowerCase() + ")." }); } };
  const delSav = async () => { if (!sav || !(await askConfirm({ title: "Supprimer le besoin SAV « " + sav.label + " » ?", message: "Turbines, roues et injecteurs attribués retournent dans le stock.", confirmLabel: "Supprimer le besoin", danger: true }))) return;
    const n = needs.find(x => x.key === "sav:" + sav.id); if (n) { for (const s of n.slots) { if (s.roue) await run(unallocOps(doc, s.roue)); if (s.inj) await run(unallocOps(doc, s.inj)); if (s.t) await run(unassignOps(doc, s.t)); } }
    await api.del("besoins", sav.id); setSav(null); };
  // v300 (maquette V300 validée) : ORC et SAV dans la même feuille (filtre Tout · ORC · SAV), cartes compactes (une turbine = une ligne
  // de 40 px), logements à 4 états, disponibilité sur une ligne fine ; stock : roues et injecteurs d'abord.
  const [fold, setFold] = useState(() => { try { return JSON.parse(localStorage.getItem("enogia_nd_fold") || "null") || { "En fabrication": true }; } catch (e) { return { "En fabrication": true }; } });
  const flipFold = t => setFold(f => { const nx = { ...f, [t]: !f[t] }; try { localStorage.setItem("enogia_nd_fold", JSON.stringify(nx)); } catch (e) { /* stockage indisponible */ } return nx; });
  // v373 (piste A + E validée) : la carte se glisse par sa poignée ; le rang ouvre « Placer … » (liste du mois, ou rang global)
  const [rankPick, setRankPick] = useState(null);
  // v388 (maquette v388-cartes-besoins-4-pistes.html, piste B « une ligne pleine largeur » + « réduire chaque tuile, un bouton pour tout réduire ») :
  // ligne dépliée par défaut ; repliée = pièces résumées ; choix gardé sur ce poste (enogia_nd_closed) ; « Tout replier / Tout déplier » dans la barre
  const [closedC, setClosedC] = useState(() => { try { return JSON.parse(localStorage.getItem("enogia_nd_closed") || "{}") || {}; } catch (e) { return {}; } });
  const saveClosed = nx => { try { localStorage.setItem("enogia_nd_closed", JSON.stringify(nx)); } catch (e) { /* stockage indisponible */ } return nx; };
  const togC = k => setClosedC(o => saveClosed({ ...o, [k]: !o[k] }));
  const setAllC = (keys, closed) => setClosedC(o => { const nx = { ...o }; keys.forEach(k => { nx[k] = closed; }); return saveClosed(nx); });
  const [kind, setKind0] = useState(() => { try { const v = localStorage.getItem("enogia_nd_kind"); return v === "pj" || v === "sav" ? v : "all"; } catch (e) { return "all"; } });
  const setKind = k => { setKind0(k); try { localStorage.setItem("enogia_nd_kind", k); } catch (e) { /* stockage indisponible */ } };
  const [needG, setNeedG] = useState(() => { try { return localStorage.getItem("enogia_nd_gamme") || "all"; } catch (e) { return "all"; } });
  const pickNeedG = g => { setNeedG(g); try { localStorage.setItem("enogia_nd_gamme", g); } catch (e) { /* rien */ } };
  const nOrc = needs.filter(n => n.kind === "pj").length, nSav = needs.length - nOrc;
  // v680 : un besoin SAV sans turbine est fait quand ses pièces demandées sont posées
  const allDone = n => n.slots.filter(x => !x.extra).every(x => x.installee || (!n.parts.turb && (!n.parts.roue || x.roueOk) && (!n.parts.inj || !!x.inj)));
  // v366 (maquette v366-bancs-turbines.html validée) : un besoin validé (turbines installées, besoin complet, sans retard ni problème) quitte le fil
  // et passe dans « Besoins validés » (repliable, par mois d'installation) ; la case « À compléter » (V361) est retirée
  const isValid = n => allDone(n) && n.complete && !n.late && !n.issues.some(i => i.bad && !/à attribuer$/.test(i.t));
  const instOf = n => n.slots.filter(x => !x.extra).map(x => String(x.installee || "")).sort().pop() || "";
  const gOk = n => needG === "all" || n.cfg.g === needG; // v533 : filtre 20 kW / 100 kW / toutes
  const shown = needs.filter(n => (kind === "all" || n.kind === kind) && gOk(n) && !isValid(n));
  const validL = needs.filter(n => (kind === "all" || n.kind === kind) && gOk(n) && isValid(n)).sort((a, b) => instOf(b).localeCompare(instOf(a)));
  // « Rouvrir » un besoin validé : annule l'installation de ses turbines, il revient dans la liste (confirmé, comme « Clore »)
  const reopen = async n => { if (!(await askConfirm({ title: "Rouvrir le besoin " + n.label + " ?", message: "L'installation de ses turbines est annulée : le besoin revient dans la liste, avec ses pièces.", confirmLabel: "Rouvrir" }))) return;
    const writes = n.slots.filter(x => x.installee && x.t).flatMap(x => (installOps(doc, x.t, false).writes || [])); if (writes.length) run({ writes, msg: n.label + " rouvert" }); };
  const freeG = free.filter(x => x.gamme === gam).sort((a, b) => (b.ready - a.ready) || (b.sansRoue - a.sansRoue) || String(a.end || "9").localeCompare(String(b.end || "9")));
  const active = dnd.drag || picked;
  const isPicked = p => picked && picked.kind === p.kind && (p.kind === "turbine" ? picked.id === p.id : picked.stockId === p.stockId && String(picked.bouches) === String(p.bouches));
  // v302 (demandé : « bien séparer les types de stock dans le panneau de gauche ») : une section encadrée par type, titre et pastille de couleur
  // v320 (demandé : « menus déroulants pour gagner de la place ») : chaque section se replie ; état gardé sur ce poste (enogia_nd_fold)
  const Sect = ({ t, n, k, note, children }) => { const open = !fold[t];
    return <section aria-label={t} style={{ margin: "10px 10px 0", background: T.card, boxShadow: T.shadowCard, borderRadius: 16, overflow: "hidden" }}>
    <button type="button" aria-expanded={open} onClick={() => flipFold(t)} style={{ display: "flex", alignItems: "center", gap: 7, width: "100%", minHeight: 34, padding: "7px 10px", border: "none", borderBottom: open ? "1px solid " + T.line : "none", background: T.surface, color: T.ink900, cursor: "pointer", fontFamily: T.font, textAlign: "left" }}>
      <span aria-hidden="true" style={{ display: "inline-flex", color: T.ink500, transform: open ? "none" : "rotate(-90deg)", transition: "transform var(--e-dur-micro)" }}><NavIcon name="chevronDown" size={14} /></span>
      <i aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 4, background: k, flexShrink: 0 }} /><b style={{ fontSize: 13, flex: 1 }}>{t}</b><span style={{ fontSize: 12, fontWeight: 500, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>
    {open && <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 6 }}>{children}{note && <span style={{ fontSize: 12, color: T.ink500, lineHeight: 1.35 }}>{note}</span>}</div>}</section>; };
  const none = <span style={{ fontSize: 12, color: T.ink500 }}>Aucune.</span>;
  const xBtn = (lab, fn) => canEdit && <button type="button" data-no-drag aria-label={lab} title="Remettre dans le stock" onClick={e => { e.stopPropagation(); fn(); }} style={{ position: "absolute", top: 6, right: 2, border: "none", background: "transparent", color: "inherit", opacity: 0.7, cursor: "pointer", width: 22, height: 22, borderRadius: 4, fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>;
  const injTxt = n => n.inj || "";
  const ctx = { dnd, canEdit, picked, setPicked, isPicked, active, landed, drop, setMsg, setPop };
  const TN = TONES();
  // v301 (demandé : « pas la vision de l'ordre dont on a besoin des turbines ») : rang de chaque besoin, par date (tous types confondus)
  const rankOf = new Map(needs.map((n, i) => [n.key, i + 1]));
  // v302 : ▲ ▼ = un cran plus tôt / plus tard dans le mois (parmi les besoins affichés) ; enregistré dans planning/prodTurbines.ordre.besoins
  // v320 : ▲ ▼ échangent avec la carte affichée voisine du mois (cartes masquées sautées)
  const shownD = [...shown].sort((a, b) => monthOf(a.date).localeCompare(monthOf(b.date)) || rankOf.get(a.key) - rankOf.get(b.key));
  const neighbor = (n, dir) => { const i = shownD.indexOf(n), m = shownD[i + dir]; return m && monthOf(m.date) === monthOf(n.date) ? m : null; };
  const saveKeys = async (keys, t) => { if (!keys || busy) return; if (await api.put("ordre", "besoins", { keys, at: new Date().toISOString() })) setMsg({ t }); else setMsg({ t: "L'enregistrement a échoué.", bad: true }); };
  const placeNeed = (n, m) => { setRankPick(null); if (!m || m.key === n.key) return; const a = rankOf.get(n.key), b = rankOf.get(m.key); saveKeys(placeNeedKey(needs, n.key, m.key), n.label + (b < a ? " passe avant " : " passe après ") + m.label + "."); };
  const moveNeed = (n, dir) => { const m = neighbor(n, dir); if (m) saveKeys(swapNeedKeys(needs, n.key, m.key), n.label + (dir < 0 ? " remonte" : " descend") + " d'un cran."); };
  const monthLab = iso => { if (!iso) return "Sans date"; const d = new Date(String(iso).slice(0, 7) + "-01T12:00:00"); const t = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); };
  let lastMo = "";
  // v303 (maquette « effets des skills », piste Apple choisie, stock gardé visible) : barre d'outils et titres de mois en verre dépoli,
  // collés en haut de la liste ; les titres se posent juste sous la barre (hauteur mesurée).
  const barRef = useRef(null), [barH, setBarH] = useState(46);
  useEffect(() => { const el = barRef.current; if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setBarH(Math.round(el.getBoundingClientRect().height))); ro.observe(el); return () => ro.disconnect(); }, []);
  const install = async (n, x, full) => {
    if (!x.installee && !full) { const miss = [n.parts.roue && !x.roueOk && "la roue", n.parts.inj && !x.inj && "l'injecteur"].filter(Boolean);
      if (!(await askConfirm({ title: "Marquer " + (x.t.num || "la turbine") + " installée ?", message: "Il manque " + miss.join(" et ") + " pour " + n.label + ". La turbine sera quand même marquée installée.", confirmLabel: "Marquer installée" }))) return; }
    run(installOps(doc, x.t, !x.installee)); };
  const pill = { display: "inline-flex", alignItems: "center", borderRadius: 999, padding: "1px 7px", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap" };
  const legend = [["à attribuer", { border: "1px dashed " + T.ink300 }], ["roue", { background: TN.roue.bg, border: "1.5px solid " + TN.roue.bd }], ["injecteur", { background: TN.inj.bg, border: "1.5px solid " + TN.inj.bd }],
    ["turbine allouée", { background: TN.turbine.bg, border: "1.5px solid " + TN.turbine.bd }], ["allouée en retard", { background: TN.late.bg, border: "1.5px solid " + TN.late.bd }], ["installée (roue et injecteur verrouillés)", { background: TN.inst.bg, border: "1.5px solid " + TN.inst.bd }], ["refusé", { background: TN.bad.bg, border: "1.5px solid " + TN.bad.bd }]];
  const card = n => {
    const P = n.parts, nP = (P.turb ? 1 : 0) + (P.roue ? 1 : 0) + (P.inj ? 1 : 0), T3 = n.want * nP, G3 = n.slots.filter(x => !x.extra).reduce((q, x) => q + (P.turb && !!x.t) + (P.roue && !!x.roueOk) + (P.inj && !!x.inj), 0), badI = n.issues.filter(i => i.bad && !/à attribuer$/.test(i.t) && !/après le besoin/.test(i.t));
    const meta = n.kind === "pj" ? getPjMeta(n.pj, n.r) : null, done = allDone(n), rk = rankOf.get(n.key);
    const kindC = n.kind === "sav" ? T.violet600 : T.info600, isOpen = !closedC[n.key];
    // date du besoin : en gros, avec le nombre de jours ; marge = pire écart entre la disponibilité des turbines et le besoin
    const live = n.slots.filter(x => !x.extra && !x.installee && x.ecart != null), worst = live.length ? live.reduce((p, q) => (q.ecart < p.ecart ? q : p)) : null;
    const dd = n.date ? Math.round((new Date(n.date + "T12:00:00") - new Date(new Date().toISOString().slice(0, 10) + "T12:00:00")) / 864e5) : null;
    const rel = dd == null ? "sans date" : dd < 0 ? -dd + " j de retard" : dd === 0 ? "aujourd'hui" : "dans " + dd + " j";
    const marg = done ? "installée" + (n.want > 1 ? "s" : "") : worst ? (worst.ecart < 0 ? "turbine : " + -worst.ecart + " j de retard" : worst.ecart === 0 ? "juste à temps" : "marge " + worst.ecart + " j") : "";
    // v533 (demandé : « rouge en retard, orange c'est pour bientôt, vert c'est bon ») : bientôt = besoin dans 30 j au plus, pas encore prêt
    const urg = done || n.allReady ? "ok" : n.late || (dd != null && dd < 0) ? "bad" : (dd != null && dd <= SOON_D) || (worst && worst.ecart < 5) ? "soon" : "ok";
    const relC = urg === "bad" ? T.red600 : urg === "soon" ? T.amber600 : T.emerald600; // v535 (demandé : « pas toute la case en couleur, uniquement le texte en dessous ») : plus de fond teinté
    const urgTxt = urg === "bad" ? "En retard" : urg === "soon" ? "Bientôt" : done ? "Installé" : n.allReady ? "Prêt" : "Dans les temps";
    const gam = n.cfg.l + (n.r && n.r.gamme ? " · " + n.r.gamme : "");
    const segs = n.slots.filter(x => !x.extra).flatMap(x => [P.turb && [!!x.t, x.installee], P.roue && [!!x.roueOk, x.installee], P.inj && [!!x.inj, x.installee]].filter(Boolean));
    const tag = (txt, bg, fg, extra) => <span style={{ display: "inline-block", borderRadius: 4, padding: "0 6px", fontSize: 12, fontWeight: 600, lineHeight: "20px", background: bg, color: fg, whiteSpace: "nowrap", ...extra }}>{txt}</span>;
    // v388 (piste B) : une ligne pleine largeur — qui (rang, PJ, ORC / SAV, gamme, avancement) · quand (date en grand) · pièces (ou leur résumé si repliée)
    const chev = <button type="button" onClick={() => togC(n.key)} aria-expanded={isOpen} aria-label={(isOpen ? "Replier " : "Déplier ") + n.label} title={isOpen ? "Réduire" : "Afficher les pièces"} className="enogia-nd-chev" data-open={isOpen ? "1" : "0"}
      style={{ width: 32, height: 32, border: "none", borderRadius: 8, background: "transparent", color: T.ink500, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0, padding: 0 }}><NavIcon name="chevronDown" size={18} /></button>;
    return (
      <article {...(canEdit ? dnd.dropProps("need:" + n.key, p => !!p && p.kind === "need" && p.key !== n.key, p => placeNeed(needs.find(x => x.key === p.key), n)) : {})} className={"enogia-nd-need enogia-nd-row" + (dnd.drag && dnd.drag.kind === "need" && dnd.drag.key === n.key ? " is-lifted" : "")} aria-label={"Besoin n° " + rk + ", " + (n.kind === "sav" ? "SAV " : "ORC ") + n.label}
        style={{ display: "grid", gridTemplateColumns: "minmax(230px, 280px) 150px minmax(0, 1fr)", borderRadius: 12, minWidth: 0, boxSizing: "border-box", background: T.card, border: "1px solid " + T.line, boxShadow: "inset 3px 0 0 " + (n.late || badI.length || urg === "bad" ? T.red500 : kindC), overflow: "hidden", // v763 (règles V727, V728) : filet, trait en tête rouge pour un retard
          outline: dnd.over === "need:" + n.key ? "2px solid " + T.accentInk : "none", outlineOffset: 2 }}>
        <div className="enogia-nd-id" style={{ display: "flex", flexDirection: "column", gap: 6, padding: isOpen ? "12px 10px 12px 18px" : "10px 10px 10px 18px", borderRight: "1px solid " + T.line, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            {canEdit && <span {...dnd.dragProps({ kind: "need", key: n.key }, { ghost: el => el.closest(".enogia-nd-need") })} className="enogia-nd-grip" role="button" tabIndex={0} aria-label={"Déplacer " + n.label + " (glisser, ou Alt + flèches haut / bas)"} title="Glisser pour changer l'ordre"
              onKeyDown={e => { if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); moveNeed(n, e.key === "ArrowUp" ? -1 : 1); } }}>{IC.grip}</span>}
            {canEdit ? <button type="button" className="enogia-nd-rk" aria-haspopup="dialog" aria-expanded={!!(rankPick && rankPick.n.key === n.key)} aria-label={"Priorité n° " + rk + " de " + n.label + " : voir l'ordre et choisir sa place"} title="Ordre de priorité"
                onClick={e => setRankPick(rankPick && rankPick.n.key === n.key ? null : { n, r: e.currentTarget })}>{rk}</button>
              : <span className="enogia-nd-rk" aria-label={"Priorité n° " + rk}>{rk}</span>}
            <b style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, letterSpacing: "-.01em", whiteSpace: "nowrap", color: T.ink900 }}>{n.label}</b>
            {meta && <CountryFlag pays={meta.pays} size={14} />}
            <span style={{ flex: 1 }} />
            {chev}
          </div>
          {isOpen && n.sub && <div style={{ fontSize: 13, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={n.sub}>{n.sub}</div>}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {tag(n.kind === "sav" ? "SAV" : "ORC", n.kind === "sav" ? T.violet100 : T.info100, kindC)}
            {n.kind === "sav" && tag(SAV_STATUTS[n.statut], n.statut === "hypo" ? "transparent" : T.emerald100, n.statut === "hypo" ? T.amber600 : T.emerald600, n.statut === "hypo" ? { border: "1px dashed " + T.amber600, lineHeight: "18px" } : null)}
            <span title="Gamme de turbine" style={{ fontSize: 13, fontWeight: 600, color: T.ink900, background: T.surfaceAlt, border: "1px solid " + T.line, borderRadius: 999, padding: "0 10px", lineHeight: "22px", whiteSpace: "nowrap" }}>{gam}</span>
            {n.kind === "sav" && (n.pj || n.ticket || n.inter) && <span style={{ fontSize: 12, color: T.ink500, fontFamily: T.fontMono, whiteSpace: "nowrap" }}>{[n.pj, n.ticket, n.inter].filter(Boolean).join(" · ")}</span>}
          </div>
          {G3 > 0 && <div aria-label={G3 + " pièces sur " + T3} title={G3 + " / " + T3 + " pièces posées"} style={{ display: "flex", gap: 3, marginTop: "auto", paddingTop: 2 }}>
            {segs.map(([on, inst], i) => <i key={i} style={{ flex: 1, height: 6, borderRadius: 2, background: inst ? T.emerald600 : on ? T.info600 : T.line }} />)}
          </div>}
        </div>
        <div className="enogia-nd-dt" style={{ padding: isOpen ? "12px 14px" : "10px 14px", borderRight: "1px solid " + T.line, lineHeight: 1.15, minWidth: 0 }}>
          {isOpen && <div style={{ fontSize: 12, color: T.ink500, marginBottom: 4 }}>Besoin le</div>}
          <div style={{ fontFamily: T.fontDisplay, fontSize: 24, fontWeight: 500, letterSpacing: "-.01em", color: T.ink900, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{n.date ? fdW(n.date) : "—"}</div>
          {n.date && isOpen && n.date.slice(0, 4) !== String(new Date().getFullYear()) && <div style={{ fontSize: 12, color: T.ink500 }}>{n.date.slice(0, 4)}</div>}
          <div title={worst && worst.dispo ? (worst.t ? "Turbine disponible le " : "Prochaine turbine libre le ") + fdS(worst.dispo) + (worst.estimee ? " (estimée)" : "") : undefined} style={{ fontSize: 13, fontWeight: 600, color: relC, marginTop: isOpen ? 8 : 4 }}>{urg === "bad" && !done && !n.allReady ? <span aria-hidden="true" style={{ display: "inline-flex", verticalAlign: -2, marginRight: 4 }}><NavIcon name="clock" size={12} /></span> : <><span>{urgTxt}</span> · </>}{done ? marg : n.allReady ? "prêt, à installer" + (dd != null && dd < 0 ? " · besoin dépassé de " + -dd + " j" : "") : rel}</div>
          {!done && !n.allReady && marg && !(dd != null && dd < 0 && worst && worst.ecart === dd) && <div style={{ fontSize: 12, marginTop: 2, color: worst && worst.ecart < 0 ? T.red600 : T.ink500 }}>{marg}</div>}
        </div>
        <div className="enogia-nd-pcs" style={{ padding: "10px 14px", minWidth: 0, display: "flex", flexDirection: "column", justifyContent: isOpen ? "flex-start" : "center" }}>
        {!isOpen ? <button type="button" onClick={() => togC(n.key)} aria-label={"Afficher les pièces de " + n.label}
            style={{ ...tileBtn(), borderStyle: "dashed", borderRadius: 8, background: "transparent", padding: "6px 12px", minHeight: 44, color: T.ink700, fontSize: 13, gap: 2 }}>
            <span style={{ fontWeight: 600, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{G3 ? G3 + " pièce" + (G3 > 1 ? "s" : "") + " posée" + (G3 > 1 ? "s" : "") + " sur " + T3 : "aucune pièce posée sur " + T3}{n.installees ? " · " + n.installees + " installée" + (n.installees > 1 ? "s" : "") : ""}</span>
            {badI.length > 0 ? <span style={{ color: T.red600, fontWeight: 500 }}>{badI[0].t}{badI.length > 1 ? " (+" + (badI.length - 1) + ")" : ""}</span> : <span style={{ color: T.ink500 }}>Afficher les pièces</span>}
          </button>
        : <div className="enogia-cl-in" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {badI.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>{badI.map((i, q) => <span key={q} style={{ fontSize: 12, fontWeight: 500, color: T.red600 }}>{i.t}</span>)}</div>}
              <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: (n.kind === "sav" ? "72px" : "24px") + " repeat(3, minmax(0, 1fr)) 32px", gap: 4, fontSize: 12, color: T.ink500, padding: "2px 0 0" }}><span>{n.kind === "sav" ? "ORC" : ""}</span><span>Turbine {n.cfg.g} kW</span><span>Roue</span><span>Injecteur</span><span /></div>
              {n.slots.map(x => {
                const rr = x.roue ? x.roue.ref : x.roueMontee, roueBad = !!(n.roue && rr && U2(rr) !== U2(n.roue)), injBad = !!(n.inj && x.inj && U2(x.inj.ref) !== U2(n.inj));
                const full = (!P.turb || !!x.t) && (!P.roue || !!x.roueOk) && (!P.inj || !!x.inj), lateT = !!(x.t && !x.installee && x.ecart != null && x.ecart < 0), tT = x.installee ? TN.inst : lateT ? TN.late : TN.turbine;
                const tDet = x.installee ? "installée le " + fdS(x.installee) : x.t ? (x.t.livree ? "sortie du stock" : x.t.sansRoue || (x.t.dispo && !x.t.roue) ? "sans roue" : x.t.dispo ? "prête" : x.t.end ? "fin " + fdS(x.t.end) + (lateT ? " · " + -x.ecart + " j après le besoin" : "") : "sans date") : "";
                const injDet = x.inj ? (x.inj.bouches == null ? (n.injB ? "vierge · " + n.injB + " à boucher" : "vierge") : x.inj.bouches + " bouchage" + (x.inj.bouches > 1 ? "s" : "") + (n.injB != null && +x.inj.bouches !== n.injB ? " (prévu " + n.injB + ")" : "")) : "";
                return <div key={x.i} style={{ display: "grid", gridTemplateColumns: (n.kind === "sav" ? "72px" : "24px") + " repeat(3, minmax(0, 1fr)) 32px", gap: 4, alignItems: "center" }}>
                    {n.kind === "sav" ? <span title={x.machine ? "Turbine pour " + x.machine : "ORC à préciser après l'intervention (« modifier »)"} style={{ fontSize: 12, fontWeight: 600, fontFamily: T.fontMono, color: x.machine ? T.ink700 : T.amber600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.machine || "à préciser"}</span>
                      : <span aria-hidden="true" style={{ fontSize: 13, fontWeight: 500, color: T.ink500, textAlign: "center" }}>{n.want > 1 || x.extra ? x.i + 1 : ""}</span>}
                    {!P.turb ? <NoPart l="Turbine" /> : <Sock ctx={ctx} n={n} s={x} kind="turbine" label={"Turbine " + n.cfg.g + " kW"} want={x.estNum} hint={x.estNum ? "prochaine libre" : ""} empty={x.estNum ? "" : "à glisser"} tone={x.t ? tT : null}>
                      {x.t && <Piece tone={tT} icon={x.installee ? IC.lock : IC.ok} label={x.installee ? "Turbine installée" : lateT ? "Turbine allouée, en retard sur le besoin" : "Turbine allouée"} val={x.t.num || "sans n°"} mono detail={tDet} x={!x.installee && xBtn("Retirer " + (x.t.num || "la turbine"), () => outTurbine(x.t))} />}</Sock>}
                    {!P.roue ? <NoPart l="Roue" /> : <Sock ctx={ctx} n={n} s={x} kind="roue" label={x.t && !x.roueOk ? "Roue à poser" : "Roue"} want={n.roue} hint={n.roue ? "prévue" : ""} tone={x.roueOk ? (roueBad ? TN.bad : TN.roue) : null}>
                      {x.roueOk && <Piece tone={roueBad ? TN.bad : TN.roue} icon={roueBad ? null : IC.ok} label="Roue" val={rr} detail={roueBad ? "prévue " + n.roue : x.roue ? "prise dans le stock" : "montée sur la turbine"} x={x.roue && !x.installee && xBtn("Remettre la roue " + rr + " en stock", () => outAlloc(x.roue))} />}</Sock>}
                    {!P.inj ? <NoPart l="Injecteur" /> : <Sock ctx={ctx} n={n} s={x} kind="inj" label="Injecteur" want={injTxt(n)} hint={n.inj ? (n.injB ? n.injB + " bouchage" + (n.injB > 1 ? "s" : "") + " prévu" + (n.injB > 1 ? "s" : "") : "vierge prévu") : ""} tone={x.inj ? (injBad ? TN.bad : TN.inj) : null}>
                      {x.inj && <Piece tone={injBad ? TN.bad : TN.inj} icon={injBad ? null : IC.ok} label="Injecteur" val={x.inj.ref} detail={injBad ? "prévu " + n.inj : injDet} x={!x.installee && xBtn("Remettre l'injecteur " + x.inj.ref + " en stock", () => outAlloc(x.inj))} />}</Sock>}
                    {canEdit && x.t ? <button type="button" disabled={busy} onClick={() => install(n, x, full)} aria-pressed={!!x.installee} aria-label={(x.installee ? "Annuler l'installation de " : "Marquer installée : ") + (x.t.num || "la turbine")} title={x.installee ? "Installée le " + fdS(x.installee) + " · annuler l'installation" : "Marquer installée"}
                      style={{ width: 32, height: 32, borderRadius: 999, border: "1.5px solid " + (x.installee || full ? T.emerald600 : T.line), background: x.installee ? T.emerald600 : T.card, color: x.installee ? T.onFill : full ? T.emerald600 : T.ink500, display: "grid", placeItems: "center", cursor: "pointer", padding: 0 }}>{IC.ok}</button> : <span />}
                  </div>; })}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", paddingTop: 4, fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>
                <span>{G3 ? G3 + " pièce" + (G3 > 1 ? "s" : "") + " posée" + (G3 > 1 ? "s" : "") + " sur " + T3 : "aucune pièce posée sur " + T3}</span>
                <span style={{ flex: 1 }} />
                {n.kind === "sav" && canEdit && <button type="button" onClick={() => setSav({ id: n.id, ...n.raw, injB: n.raw.injB == null ? "" : String(n.raw.injB) })} style={{ ...themeBtn("ghost", "sm"), minHeight: 26 }}>Modifier la demande</button>}
                {canEdit && <button type="button" aria-label={"Configuration des turbines de " + n.label + " (" + n.cfg.l + ")"} title={"Configuration : " + n.cfg.l} onClick={e => setPop({ n, kind: "cfg", el: e.currentTarget })} style={{ ...themeBtn("ghost", "sm"), minHeight: 26 }}>Configuration</button>}
                {canEdit && <button type="button" onClick={() => closeNeed(n)} title="Turbines installées : retirer ce besoin de la liste" aria-label={"Clore le besoin " + n.label} style={{ ...themeBtn(done ? "sec" : "ghost", "sm"), minHeight: 26 }}>Clore</button>}
              </div>
        </div>}
        </div>
      </article>);
  };
  return (<div style={{ display: "flex", flexDirection: "column", gap: 10, "--nd-bg": T.card, "--nd-line": T.line, "--nd-mute": T.ink500, "--nd-ink": T.ink900, "--nd-alt": T.surfaceAlt, "--nd-font": T.font }}>
    {rankPick && <RankPicker n={rankPick.n} at={rankPick.r} list={[...needs].sort((p, q) => rankOf.get(p.key) - rankOf.get(q.key))} rankOf={rankOf} onPlace={m => placeNeed(rankPick.n, m)} onClose={() => setRankPick(null)} />}
    <style>{NEEDS_CSS}</style>
    <div ref={fitRef} className="enogia-nd-app" style={{ background: T.card, boxShadow: T.shadowCard, borderRadius: 20, overflow: "hidden", display: "grid", gridTemplateColumns: "260px minmax(0,1fr)", height: fitH || "min(80vh, 940px)" }}>
      <aside className="enogia-nd-stock" data-open={drawer ? "1" : "0"} aria-label="Stock de la production turbines" style={{ background: T.surface, borderRight: "1px solid " + T.line, overflowY: "auto" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 2, background: T.surface, padding: "10px 12px 6px", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 1px 0 " + T.line }}>
          <b style={{ fontSize: 13, flex: 1 }}>Stock de la production</b>
          <button type="button" className="enogia-nd-drawer" aria-expanded={drawer} onClick={() => setDrawer(v => !v)} style={{ display: "none", alignItems: "center", gap: 4, minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: T.font }}>{drawer ? "Replier" : "Ouvrir"}</button>
          <Segmented label="Gamme" options={[["100", "100 kW"], ["20", "20 kW"]]} value={gam} onChange={g => { setGam(g); setPicked(null); }} />
        </div>
        {/* v320 (demandé : « voir en premier les turbines prêtes avec roue, puis prêtes sans roue, puis roues et injecteurs ») : sections repliables */}
        {(() => { const turbTile = (k, sub) => x => { const hasR = !!(x.roue && !x.sansRoue);
            return <Tile ctx={ctx} key={x.id} p={{ kind: "turbine", id: x.id, g: x.gamme, roue: hasR ? x.roue : "" }} k={k} tc={hasR ? TN.roue.ink : T.ink700} title={hasR ? "roue " + x.roue : sub(x)} sub={(x.num || "sans n°") + (hasR && !x.dispo ? " · " + (x.end ? "fin " + fdS(x.end) : "sans date") : "")} subMono />; };
          const grid = L => <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 3 }}>{L}</div>;
          const withR = freeG.filter(x => x.ready && x.roue && !x.sansRoue), noR = freeG.filter(x => x.sansRoue || (x.ready && !x.roue)), fab = freeG.filter(x => !x.dispo);
          return <>
            <Sect t="Turbines prêtes · avec roue" n={withR.length} k={T.emerald600}>{withR.length ? grid(withR.map(turbTile(T.emerald600, x => "roue " + x.roue))) : none}</Sect>
            <Sect t="Turbines prêtes · sans roue" n={noR.length} k={T.amber500}>{noR.length ? grid(noR.map(turbTile(T.amber500, x => x.sansRoue ? "testée sans roue" : "roue à monter"))) : none}</Sect>
        <Sect t="Roues équilibrées" n={stock.roues.reduce((q, r) => q + r.qte, 0)} k={TN.roue.bd} note="Roues seules. Une turbine qui a déjà sa roue ne consomme pas ce stock.">
          {stock.roues.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 3 }}>{stock.roues.map(t => <Tile ctx={ctx} key={t.stockId} p={{ kind: "roue", stockId: t.stockId, ref: t.ref, g: gam }} k={TN.roue.bd} tc={TN.roue.ink} title={t.ref} sub="" q={t.qte} disabled={!t.qte} />)}</div> : none}
        </Sect>
        <Sect t="Injecteurs" n={stock.injs.reduce((q, r) => q + r.qte, 0)} k={TN.inj.bd}>
          {stock.injs.length ? [...new Set(stock.injs.map(t => t.stockId))].map(id => { const L = stock.injs.filter(t => t.stockId === id);
            return <Sub key={id} t={<span style={{ color: TN.inj.ink, fontWeight: 600, overflowWrap: "anywhere" }}>{L[0].ref}{L[0].ouv ? <span style={{ fontWeight: 500, color: T.ink500 }}> · {L[0].ouv} ouvertures</span> : null}</span>} n={L.reduce((q, t) => q + t.qte, 0)}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 3 }}>{L.map(t => <Tile ctx={ctx} key={t.stockId + "-" + t.bouches} p={{ kind: "inj", stockId: t.stockId, ref: t.ref, bouches: t.bouches, g: gam }} k={TN.inj.bd} title={t.bouches == null ? "vierge" : t.bouches + " bouchage" + (t.bouches > 1 ? "s" : "")} sub="" q={t.qte} disabled={!t.qte} />)}</div></Sub>; }) : none}
        </Sect>
            <Sect t="En fabrication" n={fab.length} k={T.ink300}>{fab.length ? grid(fab.map(turbTile(T.ink300, x => (x.end ? "fin " + fdS(x.end) : "sans date") + (x.roue ? " · " + x.roue : "")))) : none}</Sect>
          </>; })()}
        <p style={{ fontSize: 12, color: T.ink500, padding: "10px 12px 14px", margin: 0, lineHeight: 1.45 }}>{picked ? "Pièce choisie : touchez un logement (Échap pour annuler)." : "Glissez une pièce sur un logement en pointillé, ou touchez-la puis touchez le logement. Une turbine sans roue s'alloue aussi : la roue reste à poser."}</p>
      </aside>
      <section aria-label="Besoins Prod et SAV" style={{ overflowY: "auto", position: "relative" }}>
        <div ref={barRef} className="enogia-nd-glass e-tb" style={{ position: "sticky", top: 0, zIndex: 3, display: "flex", alignItems: "center", gap: "6px 12px", flexWrap: "wrap", padding: "8px 12px", boxShadow: "0 1px 0 " + T.line }}>
          <Segmented label="Turbine" options={[["all", "Toutes"], ["100", "100 kW"], ["20", "20 kW"]]} value={needG} onChange={pickNeedG} />
          <Segmented label="Type de besoin" options={[["all", "Tout", needs.length], ["pj", "ORC", nOrc], ["sav", "SAV", nSav]].map(([k, l, c]) => [k, <>{l} <span style={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{c}</span></>])} value={kind} onChange={setKind} />
          <span style={{ flex: 1 }} />
          {shownD.length > 0 && (() => { const anyOpen = shownD.some(n => !closedC[n.key]); return <button type="button" onClick={() => setAllC(shownD.map(n => n.key), anyOpen)} aria-label={anyOpen ? "Réduire tous les besoins" : "Déplier tous les besoins"} style={{ ...themeBtn("sec", "sm"), display: "inline-flex", alignItems: "center", gap: 6 }}><span className="enogia-nd-chev" data-open={anyOpen ? "1" : "0"} style={{ display: "inline-grid" }}><NavIcon name="chevronDown" size={14} /></span>{anyOpen ? "Tout réduire" : "Tout déplier"}</button>; })()}
          {canEdit && <button type="button" disabled={busy} onClick={auto} title="Propose une affectation du stock (par date de besoin, pièces prévues), annulable" style={{ ...themeBtn("sec", "sm") }}>Remplir automatiquement</button>}
          <MoreMenu label="Autres actions des besoins" items={[ /* v763 (règle V758) : les actions rares dans ⋯ */
            { label: "Exporter les besoins (Excel)", hint: "Type de turbine, nombre, date, SAV ou Prod ORC, roue et injecteur de chaque besoin ouvert", onClick: async () => { try { const { exportTurbineNeedsXlsx } = await import("../exportExcel"); await exportTurbineNeedsXlsx(needsExport(needs)); setMsg({ t: "Extract des besoins téléchargé (" + needs.length + " ligne" + (needs.length > 1 ? "s" : "") + ")." }); } catch (e) { setMsg({ t: "Export impossible : " + (e && e.message), bad: true }); } } },
            { label: "CR de la semaine", hint: "Compte rendu de la semaine (PDF) : changements, retards, à venir, tendance", onClick: openCr },
            { label: "Projets installés", hint: "PJ expédiés, clos ou dont les turbines sont posées", onClick: () => setInstDlg(true) },
            owner && canEdit && { label: "Tableau des configurations…", hint: "Roue, injecteur et bouchages repris du Tableau configuration machines (CSV)", onClick: () => setSheetDlg(true) },
            owner && canEdit && { label: "Attributions des mails…", hint: "Attributions relevées dans les rapports d'essai", onClick: () => setMailDlg(true) },
            closedL.length > 0 && { label: "Besoins clos (" + closedL.length + ")", onClick: () => setClosedDlg(true) }]} />
          {canEdit && <button type="button" onClick={() => setSav({})} style={{ ...themeBtn("pri", "sm") }}>＋ Demande de turbines SAV</button>}
          <span aria-label="Légende" style={{ flexBasis: "100%", display: "flex", gap: "4px 16px", flexWrap: "wrap", fontSize: 12, color: T.ink500 }}>{legend.map(([l, st]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i aria-hidden="true" style={{ width: 12, height: 10, borderRadius: 3, boxSizing: "border-box", display: "inline-block", ...st }} />{l}</span>)}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10, padding: "8px 12px 16px", alignItems: "start" }}>
          {shownD.map(n => { const mo = monthOf(n.date), head = mo !== lastMo; lastMo = mo;
            return <React.Fragment key={n.key}>
              {head && <h2 className="enogia-nd-month enogia-nd-glass" style={{ gridColumn: "1 / -1", top: barH, margin: "2px -12px 0", padding: "7px 14px", fontSize: 13, fontWeight: 500, color: T.ink700, fontFamily: T.font }}>{monthLab(n.date)}</h2>}
              {card(n)}</React.Fragment>; })}
          {!shown.length && <div style={{ gridColumn: "1 / -1", padding: 30, textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>{needs.length ? "Tout est installé : les besoins terminés sont dans « Besoins validés »." : "Aucun PJ en cours avec une turbine, ni besoin SAV."}</div>}
        </div>
        {validL.length > 0 && <details className="enogia-nd-valid" style={{ margin: "0 12px 16px", background: T.card, boxShadow: T.shadowCard, borderRadius: 16, overflow: "hidden" }}>
          <summary style={{ cursor: "pointer", padding: "10px 12px", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, color: T.ink900, minHeight: 44, boxSizing: "border-box" }}>
            <NavIcon name="chevronDown" size={14} />Besoins validés <span style={{ fontWeight: 500, fontSize: 13, color: T.ink500 }}>· {validL.length}, turbines installées</span></summary>
          {(() => { let lm = ""; return validL.map(n => { const d = instOf(n), m = d.slice(0, 7), hd = m !== lm; lm = m;
            const parts = n.slots.filter(x => !x.extra).map(x => [x.t && (x.t.num || "turbine"), x.roue ? x.roue.ref : x.roueMontee, x.inj && x.inj.ref].filter(Boolean).join(" · ")).join(" ; ");
            return <React.Fragment key={n.key}>
              {hd && <div style={{ padding: "8px 12px 4px", fontSize: 12, fontWeight: 500, color: T.ink500 }}>{monthLab(d)}</div>}
              <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto", gap: 12, alignItems: "center", padding: "8px 12px", borderTop: "1px solid " + T.line, minHeight: 44 }}>
                <b style={{ fontFamily: T.fontMono, fontSize: 13, whiteSpace: "nowrap" }}>{n.label} <span style={{ ...pill, background: T.surfaceAlt, color: n.kind === "sav" ? T.violet600 : T.ink700, fontFamily: T.font }}>{n.kind === "sav" ? "SAV" : "ORC"}</span></b>
                <span style={{ minWidth: 0, fontSize: 13, color: T.ink700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={parts}>{parts}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.emerald600, whiteSpace: "nowrap" }}>✓ installée{d ? " le " + fdS(d) : ""}</span>
                {canEdit ? <button type="button" disabled={busy} onClick={() => reopen(n)} style={{ ...themeBtn("ghost", "sm") }}>Rouvrir</button> : <span />}
              </div>
            </React.Fragment>; }); })()}
        </details>}
      </section>
    </div>
    {msg && <div role="status" className="enogia-bell-peek" style={{ position: "fixed", left: "50%", bottom: "calc(var(--e-bottom-safe, 0px) + 24px)", transform: "translateX(-50%)", zIndex: 10015, background: msg.bad ? T.red600 : T.ink900, color: T.card, borderRadius: 12, padding: "9px 14px", fontSize: FZ.sm, boxShadow: T.shadowLg, display: "flex", gap: 12, alignItems: "center", maxWidth: "min(640px, 92vw)" }}>
      <span>{msg.t}</span>{msg.undo && <button type="button" onClick={() => { const u = msg.undo; setMsg(null); u(); }} style={{ border: "none", background: "transparent", color: T.card, fontWeight: 600, textDecoration: "underline", cursor: "pointer", fontFamily: T.font }}>Annuler</button>}
      <button type="button" aria-label="Fermer" onClick={() => setMsg(null)} style={{ border: "none", background: "transparent", color: T.card, cursor: "pointer", minWidth: 24, minHeight: 24 }}><NavIcon name="close" size={14} /></button></div>}
    {pop && (() => { const n = needs.find(x => x.key === pop.n.key) || pop.n, g = n.cfg.g, close = () => setPop(null);
      if (pop.kind === "cfg") return <ChoicePop anchor={pop.el} title={"Turbine pour " + n.label} value={n.cfg.id} options={TURB_CFGS.map(c => ({ v: c.id, l: c.l }))} onPick={v => { setNeed(n, { turbCfg: v }); close(); }} onClose={close} />;
      if (pop.kind === "roue") return <ChoicePop anchor={pop.el} title={"Roue prévue · " + n.label + " (stock de la production)"} value={n.roue} options={stockTiles(doc, g).roues.map(t => ({ v: t.ref, l: t.ref, q: t.qte }))} onPick={v => { setNeed(n, { turbRoue: v === n.roue ? null : v }); close(); }} onClose={close} />;
      const ii = n.inj ? injInfo(doc, n.inj) : null, mx = ii ? maxBouches(ii.ouv) : 99;
      return <ChoicePop anchor={pop.el} title={"Injecteur prévu · " + n.label} value={n.inj} options={refsOf(doc, "injecteurs", g).map(r => { const x = injInfo(doc, r); return { v: r, l: r, q: x ? x.vierges + x.variantes.reduce((s, v) => s + v.qte, 0) : 0 }; })} onPick={v => setNeed(n, { turbInj: v === n.inj ? null : v, turbInjB: null })} onClose={close}
        extra={n.inj && <div style={{ marginTop: 10, borderTop: "1px solid " + T.line, paddingTop: 8 }}>
          <div style={{ fontSize: 12, color: T.ink500, marginBottom: 6 }}>Bouchages{ii && ii.ouv ? " (" + ii.ouv + " ouvertures : " + mx + " au plus)" : ""}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button type="button" aria-label="Un bouchage de moins" disabled={!n.injB} onClick={() => setNeed(n, { turbInjB: Math.max(0, (n.injB || 0) - 1) || null })} style={{ ...themeBtn("sec", "sm"), width: 32, minHeight: 32, padding: 0 }}>−</button>
            <b style={{ minWidth: 28, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{n.injB || 0}</b>
            <button type="button" aria-label="Un bouchage de plus" disabled={(n.injB || 0) >= mx} onClick={() => setNeed(n, { turbInjB: Math.min(mx, (n.injB || 0) + 1) })} style={{ ...themeBtn("sec", "sm"), width: 32, minHeight: 32, padding: 0 }}>+</button>
          </div></div>} />; })()}
    {sheetDlg && <TurbSheetDlg ctx={sheetCtx} version={tick} onClose={() => setSheetDlg(false)} onApply={async x => { if (!savePjMeta || !Object.keys(x.patch).length) return false; try { await savePjMeta(x.pj, x.patch); setTick(t => t + 1); return true; } catch (e) { setMsg({ t: "Échec de l’enregistrement pour " + x.pj, bad: true }); return false; } }} />}
    {mailDlg && <TurbMailDlg doc={doc} rows={rows} onClose={() => setMailDlg(false)} onApply={async x => { const ops = mailAttribOps(docRef.current || doc, x, { meta: getPjMeta(x.pj) || {}, today: new Date().toISOString().slice(0, 10) });
      const ok = await run(ops); if (ok && ops.meta && savePjMeta) { try { await savePjMeta(ops.meta.pj, ops.meta.patch); } catch (e) { /* fiche projet : on garde l'attribution */ } } return ok; }} />}
    {instDlg && <InstalledDlg list={installedProjects(doc, rows, r => getPjMeta(r.pj, r))} onClose={() => setInstDlg(false)} />}
    {sav && <SavDialog doc={doc} rows={rows} sav={savDoc} init={sav.id ? sav : null} onSave={saveSav} onDelete={sav.id ? delSav : null} onClose={() => setSav(null)} />}
    {closedDlg && <div onMouseDown={e => { if (e.target === e.currentTarget) setClosedDlg(false); }} style={{ position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-label="Besoins clos" onKeyDown={e => { if (e.key === "Escape") setClosedDlg(false); }} style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(520px,100%)", maxHeight: "80dvh", overflowY: "auto", padding: "16px 18px", fontFamily: T.font, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600 }}>Besoins clos ({closedL.length})</div>
        <div style={{ fontSize: 12, color: T.ink500 }}>Retirés de la liste (turbines installées). Pour une demande SAV, indiquez ici l'ORC de chaque turbine après l'intervention, sans la rouvrir. « Rouvrir » la remet dans la liste, avec ses turbines et pièces.</div>
        {closedL.length === 0 ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun besoin clos</div> : closedL.map(c => <div key={c.key} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, borderTop: "1px solid " + T.line, flexWrap: "wrap" }}>
          <b style={{ fontFamily: T.fontMono, fontSize: 13 }}>{c.label}</b><span style={{ fontSize: 12, color: c.kind === "sav" ? T.violet600 : T.ink700 }}>{c.kind === "sav" ? "SAV" : "ORC"}</span>
          <span style={{ flex: 1, fontSize: 12, color: T.ink500 }}>{c.at ? "clos le " + new Date(c.at).toLocaleDateString("fr-FR") : ""}{c.by ? " par " + c.by : ""}</span>
          {canEdit && <button type="button" onClick={() => reopenNeed(c)} style={{ ...themeBtn("ghost", "sm") }}>Rouvrir</button>}
          {c.kind === "sav" && +c.raw.qty > 0 && (() => { const all = machinesOf(rows, c.raw.pj), opts = Array.isArray(c.raw.orcs) && c.raw.orcs.length ? all.filter(m => c.raw.orcs.includes(m.pj)) : all, A = Array.from({ length: +c.raw.qty }, (_, k) => (c.raw.alloc || [])[k] || "");
            return <div role="group" aria-label={"ORC des turbines de " + c.label} style={{ flexBasis: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 6, paddingBottom: 8 }}>
              {A.map((x, k) => <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink700 }}>T{k + 1}
                <select value={x} disabled={!canEdit} onChange={e => { const N = A.slice(); N[k] = e.target.value; api.put("besoins", c.id, { ...c.raw, alloc: N }); }} aria-label={"ORC de la turbine " + (k + 1) + " de " + c.label}
                  style={{ minHeight: 30, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: x ? T.ink900 : T.amber600, fontSize: 13, fontFamily: T.font, padding: "0 6px", width: "100%" }}><option value="">À préciser</option>{opts.map(m => <option key={m.pj} value={m.pj}>{m.pj}</option>)}{x && !opts.some(m => m.pj === x) && <option value={x}>{x}</option>}</select></label>)}
            </div>; })()}</div>)}
        <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" onClick={() => setClosedDlg(false)} style={{ ...themeBtn("sec", "md") }}>Fermer</button></div>
      </div></div>}
  </div>);
}

// ── Reprise des données de l'outil Claude de Jérémie (fichier JSON exporté) ──
// Formes acceptées : { turbines, arbres, pieces, roues, injecteurs, params } (objets par identifiant ou listes), éventuellement enveloppées
// dans une clé (« turbines-planning »…) ou en texte JSON. Rien n'est écrit avant « Importer » ; un élément dont l'identifiant ou le numéro
// (turbines, arbres) / la référence (roues, injecteurs) existe déjà n'est pas repris.
const rid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function parseProdJson(text) {
  const hasColl = x => !!x && typeof x === "object" && COLLS.some(c => c in x);
  const inner = x => Object.values(x).find(y => y && (typeof y === "object" || typeof y === "string"));
  let o = JSON.parse(text);
  for (let k = 0; k < 3 && o && typeof o === "object" && !hasColl(o); k++) { const v = inner(o); if (!v) break; o = typeof v === "string" ? JSON.parse(v) : v; }
  if (!o || typeof o !== "object" || !COLLS.some(c => c in o)) throw new Error("Aucune turbine, arbre, pièce, roue ni injecteur dans ce fichier.");
  const out = {}; COLLS.forEach(c => { const v = o[c]; out[c] = Array.isArray(v) ? v.map(x => [x && x.id ? String(x.id) : rid(), x]) : v && typeof v === "object" ? Object.entries(v) : []; });
  out.params = o.params && typeof o.params === "object" ? o.params : null;
  return out;
}
export function importPlan(parsed, doc, gamme) {
  const d = doc || {}, keyOf = (c, x) => c === "turbines" || c === "arbres" ? String(x.num || "").trim().toUpperCase() : c === "roues" || c === "injecteurs" ? String(x.ref || "").trim().toUpperCase() : "";
  const plan = [];
  COLLS.forEach(c => {
    const cur = d[c] || {}, keys = new Set(Object.values(cur).map(x => keyOf(c, x || {})).filter(Boolean));
    parsed[c].forEach(([id, x]) => { if (!x || typeof x !== "object") return; const dup = id in cur || (keyOf(c, x) && keys.has(keyOf(c, x)));
      const data = { ...x }; delete data.id; if (!data.gamme) data.gamme = gamme; plan.push({ c, id, data, dup }); });
  });
  return plan;
}

const TABS = [["prod", "Production"], ["orc", "Besoins Prod et SAV"]]; // v540 : « Besoins Prod et SAV » ; // identifiants gardés (clé enogia_turbines_tab)
export function TurbinesHub({ doc, api, rows, canEdit, owner, savePjMeta, tab: tabP, onTab, allowTabs, authorName, savDoc }) {
  const [tab0, setTab0] = useState(() => { try { const v = localStorage.getItem("enogia_turbines_tab"); return TABS.some(t => t[0] === v) ? v : "prod"; } catch (e) { return "prod"; } });
  const tab = tabP || tab0, setTab = onTab || setTab0; // v307 : sous-page choisie aussi depuis le menu (App)
  useEffect(() => { try { localStorage.setItem("enogia_turbines_tab", tab); } catch (e) { /* stockage indisponible */ } }, [tab]);
  // v679 : les demandes SAV ouvertes (SAV468…) sont aussi proposées dans « Affaire / client » ; la turbine revient alors à la demande
  const pjs = useMemo(() => [...(rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE").map(r => r.pj + (getPjMeta(r.pj, r).nomProjet ? " - " + getPjMeta(r.pj, r).nomProjet : "")),
    ...Object.values((doc && doc.besoins) || {}).filter(b => b && !b.done && /^SAV\d/i.test(b.label || "")).map(b => String(b.label).toUpperCase() + " - SAV" + (b.pj ? " " + b.pj : ""))], [rows, doc]);
  const top = useRef(null);
  // v300 (demandé : « changer le design pour passer de la page Production à la page Besoins ») : deux grands boutons avec leurs chiffres
  // v540 (demandé : « la somme des turbines prêtes, 100 kW et 20 kW, sauf si elles sont déjà allouées ») : prêtes = turbines libres (ni besoin ni affaire) disponibles
  const counts = useMemo(() => { const { needs, free } = buildNeeds(doc, rows, r => getPjMeta(r.pj, r)), tb = free.filter(x => !x.livree), sl = needs.flatMap(n => n.slots.filter(x => !x.extra && n.parts.turb)); // v680 : sans les besoins SAV qui ne demandent pas de turbine
    return { fab: tb.filter(x => !x.dispo).length, ready: tb.filter(x => x.dispo).length, todo: sl.filter(x => !x.t).length, late: sl.filter(x => !x.installee && x.ecart != null && x.ecart < 0).length }; }, [doc, rows]);
  return (<div ref={top}>
    {/* v307 (même sélecteur sur toutes les pages) : remplace les deux grands boutons de la V300 ; les chiffres passent en pastilles */}
    {/* v385 (demandé : « il manque le titre sur l'espace Turbines ») : titre, sous-pages, chiffres et import dans la barre du haut */}
    <PageHead title="Turbines" accent={stageSoft().tests.solid} sub="Production des turbines et besoins des ORC et du SAV" right={<>
      <PlanSwitch label="Turbines" value={tab} onGo={setTab} tools={[]} views={[{ id: "prod", l: "Production", badge: counts.ready || null, badgeDot: "info", badgeTitle: counts.ready + " turbine" + (counts.ready > 1 ? "s" : "") + " prête" + (counts.ready > 1 ? "s" : "") + ", libre" + (counts.ready > 1 ? "s" : "") + " (100 et 20 kW)" },
        { id: "orc", l: "Besoins Prod et SAV", badge: counts.todo || null, badgeDot: "bad", badgeTitle: counts.todo + " turbine" + (counts.todo > 1 ? "s" : "") + " à attribuer" }].filter(v => !allowTabs || allowTabs.includes(v.id))} />
      <span style={{ fontSize: 12, color: T.ink500 }}>{tab === "prod" ? counts.fab + " en fabrication · " + counts.ready + " prêtes, libres" : counts.todo + " à attribuer" + (counts.late ? " · " + counts.late + " en retard" : "")}</span>
    </>} />
    {tab === "prod" ? <PageHeadOff.Provider value={true}><ProdTurbines doc={doc} api={api} canEdit={canEdit} owner={owner} pjs={pjs} /></PageHeadOff.Provider> : <NeedsView doc={doc} api={api} rows={rows} canEdit={canEdit} owner={owner} savePjMeta={savePjMeta} authorName={authorName} savDoc={savDoc} />}
  </div>);
}
