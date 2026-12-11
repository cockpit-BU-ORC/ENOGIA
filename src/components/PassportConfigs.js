// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (src/passportConfigs.js). Bandeau : répartition des valeurs pour la vue filtrée ; table : une ligne par PJ,
// colonnes groupées par famille, écart à la référence de la gamme surligné (second signe : « ≠ » et infobulle) ; filtres gamme, état,
// écarts seulement ; export Excel. Clic sur une ligne = le passeport du PJ.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, startTransition } from "react";
import { createPortal } from "react-dom";
import { T, FZ, btn, inkOn, isDarkMode } from "../theme";
import { PjPlate, getPjMeta, isEpc } from "../pjMeta";
import { Segmented, ChipGroup, tableTh, tableTd, notify, NavIcon } from "./SharedUI";
import { isNa, configColumns, configRows, liveOfPj, linksOf, needWrites, saveNeedWrites, addedOf, addElement, setOff } from "../passportConfigs";
import { turbinesByPj } from "../pjDossier";
import { savLive } from "../passportLive";
import { useProdModel } from "../prodModel";
import { probeTime } from "../perfProbe";
import { useTurbRefs } from "../turbRefs";
import { gammeKey, setReal, setCfg, UNDEF, FAMILY_ICON, FAMILY_COLOR, achatScopes } from "../passport";
import { sortOpts, componentsOf, hasArmoireSup, launchOf } from "../launchFab";
import { AF } from "../autoFocusOk";
import { useFitHeight } from "../fitHeight";
import { probe, probeSnapshot, probeText, probeStart } from "../perfProbe";
import { useFxOnChange } from "../validateFx";
import { isOwner } from "../roles";
import { PUMP_IDS, pumpProposals } from "../pumpCycle"; // v676
import { MoreMenu } from "./MoreMenu";
import { ImportPanel } from "./Series"; // v831 : même import de S/N que Machines ORC › S/N et états

const has = v => v != null && String(v).trim() !== "";
// v831 (demandé : « ajouter dans le parc configuration machine la colonne S/N, en petit » ; maquette forme B validée) : S/N de la fiche du PJ
// (numSerie, Machines ORC › S/N et états), sinon celui du parc SAV pour une machine sortie avant l'ordo
const snOf = r => { const m = getPjMeta(r.pj, r) || {}; return String(m.numSerie || (Array.isArray(r.sn) ? r.sn[0] : r.sn) || "").trim(); };
const nomOf = r => { const n = r.legacy ? r.nomProjet : getPjMeta(r.pj, r).nomProjet; return n && n !== "—" ? n : ""; }; // v550 : nom du projet à côté du PJ
export async function exportConfigsXlsx(cols, list) {
  const [{ loadExcel }, { xlPrint }] = await Promise.all([import("../exportExcel"), import("../xlPrint")]);
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Configurations");
  ws.columns = [{ header: "PJ", width: 12 }, { header: "Projet", width: 24 }, { header: "Gamme", width: 12 }, ...cols.map(c => ({ header: c.l, width: Math.max(12, c.l.length + 2) }))];
  ws.getRow(1).font = { bold: true };
  list.forEach(x => { const row = ws.addRow([x.r.pj, nomOf(x.r), x.r.gamme || "", ...cols.map(c => x.cells[c.k].v || "")]);
    cols.forEach((c, i) => { if (x.cells[c.k].off) { const cell = row.getCell(i + 4); cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF0D2" } }; cell.note = "Référence de la gamme : " + x.cells[c.k].ref; } }); });
  xlPrint(ws, "Configurations des PJ");
  const buf = await wb.xlsx.writeBuffer(), blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Configurations_PJ_" + new Date().toLocaleDateString("sv-SE") + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// v620 (maquette v620-passeport-familles.html, piste A) : choix d'une valeur de la configuration machine (ou de la référence de la gamme),
// dans une bulle posée sous la case ; « Autre valeur » pour une valeur hors liste, « Effacer » revient à la référence.
function CellPop({ at, title, sub, value, opts, refV, onPick, onClose }) {
  const [t, setT] = useState(""), box = useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (box.current && !box.current.contains(e.target)) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [onClose]);
  const list = sortOpts([...new Set([...(opts || []), ...(refV ? [refV] : []), ...(has(value) ? [value] : [])])]);
  const W = 300, left = Math.max(8, Math.min(at.left, window.innerWidth - W - 8)), top = Math.max(8, Math.min(at.bottom + 6, window.innerHeight - 260));
  const chip = on => ({ ...btn(on ? "pri" : "sec", "sm"), minHeight: 28 });
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={title} data-no-spring style={{ position: "fixed", left, top, maxHeight: Math.max(160, window.innerHeight - top - 8), overflowY: "auto", overscrollBehavior: "contain", width: W, zIndex: 80, background: T.card, color: T.ink900, fontFamily: T.font, borderRadius: 16, boxShadow: T.shadowPop || T.shadowCard, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
    <div><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{title}</b>{sub && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{sub}</div>}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{list.length ? list.map(o => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} style={chip(value === o)}>{o}{o === refV ? " · réf." : ""}</button>)
      : <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucun choix proposé : saisissez la valeur</span>}</div>
    <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" autoFocus={AF} value={t} onChange={e => setT(e.target.value)} placeholder="Autre valeur" aria-label={title + " : autre valeur"} style={{ flex: 1, minHeight: 32 }}
      onKeyDown={e => { if (e.key === "Enter" && t.trim()) onPick(t.trim()); }} />
      <button type="button" disabled={!t.trim()} title={t.trim() ? undefined : "Tapez une valeur"} onClick={() => onPick(t.trim())} style={btn("sec", "sm")}>OK</button></div>
    {has(value) && <button type="button" onClick={() => onPick("")} style={{ ...btn("ghost", "sm"), alignSelf: "flex-start" }}>Effacer{refV ? " (revenir à la référence)" : ""}</button>}
  </div>, document.body);
}

// ═════ v633 (maquette v632, piste A2 validée : « attention pour la fermeture des menus, faire un élément bien smooth avec de bonnes
// animations ») : matrice de pastilles — une case par élément et par machine (vert conforme, ambre à modifier, bleu choix propre, hachuré
// à définir) ; une famille se replie en mini-barres (animation courte, immobile si « réduire les animations ») ; clic = bulle de la case.
// v632 (demandé : « tous les projets en un tableau, noms des colonnes en diagonale, petits logos sur les titres, cliquer sur toutes les
// cellules, bien pouvoir lire la donnée ») : en-têtes inclinés à 45°, icône par famille, valeur écrite en entier, toute case ouvre sa bulle.
const LS_FOLD = "enogia_conf_fold";
// v642 (demandé : « se mettre automatiquement sur les projets en cours et diviser les projets expédiés par 100 de PJ ») : tranche d'un PJ
const pjNum = pj => { const m = String(pj || "").match(/^PJ\s*-?\s*0*(\d+)/i); return m ? +m[1] : null; };
// v781 (demandé : « afin de limiter les temps de latence et de bug, un filtre que des PJ337 et des PJ446 (1 à 12) ») : les grands projets
// multi-ORC ont leur propre tranche (PJ337 : 40 machines, PJ446 : 12), sortie de leur centaine
export const SHIP_ALONE = [337, 446];
export const shipBucket = pj => { const n = pjNum(pj); return n == null ? "s-" : SHIP_ALONE.includes(n) ? "s" + n : "s" + Math.floor(n / 100) * 100; };
const bucketLabel = b => { if (b === "s-") return "Expédiées · autres"; const n = +b.slice(1); if (SHIP_ALONE.includes(n)) return "Expédiées · PJ" + n;
  const out = SHIP_ALONE.filter(x => x >= n && x < n + 100); return "Expédiées · PJ" + (n || 1) + "–" + (n + 99) + (out.length ? " sauf PJ" + out.join(", PJ") : ""); };
const FAM_H = 40, HEAD_H = 124;
const SHORTV = { "MD520-4T132(S)": "4T132(S)", "MD520-4T160(S)": "4T160(S)", "MD520-4T37BS": "4T37BS", "Phoenix Contact 3P": "Phoenix 3P" };
const shortV = v => { const s = String(v || ""); return SHORTV[s] || (s.length > 11 ? s.slice(0, 10) + "…" : s); };
// v633 (maquette v633, piste T1 validée : « les colonnes manquent de couleur », « les cellules ne sont pas conformes ») : chaque famille
// garde sa couleur de l'en-tête jusqu'en bas ; une case conforme prend la teinte de sa famille, l'ambre et le hachuré seuls ressortent ;
// cases toutes de la même taille (CELL_W), valeur en police à chiffres ; tous les PJ visibles (plus de défilement vertical), triés.
const CELL_W = 80, CELL_H = 22;
const rgba = (h, a) => { const n = parseInt(String(h).slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; };
const tintA = () => (isDarkMode() ? 0.22 : 0.13);
const onCard = c => "linear-gradient(" + c + "," + c + ")," + T.card; // teinte posée sur la carte (fond opaque pour les en-têtes collés)
const famC = c => c.fcolor || FAMILY_COLOR[c.fid] || T.ink500; // v644 : couleur portée par la catégorie
const tone = st => (!st ? "info" : isNa(st.state === "diff" ? st.need : st.act) ? "na" /* v797 : N/A grisé */ : st.state === "diff" ? "diff" : st.state === "undef" ? "undef" : st.wait ? "wait" : st.own ? "own" : "ok"); // v694 : wait = prévu, pas encore monté (Turbines)
const cellBg = (k, fc) => k === "na" ? T.panelDim : k === "wait" ? T.surface : fc && (k === "ok" || k === "own") ? rgba(fc, tintA() * 1.7) : k === "diff" ? T.amber500 : k === "own" ? T.info100 || T.surface : k === "ok" ? T.emerald100 : k === "undef" ? "repeating-linear-gradient(135deg," + T.surface + " 0 6px," + T.panelDim + " 6px 12px)" : T.surface;
const cellInk = (k, fc) => k === "na" ? T.ink500 : k === "wait" ? T.ink500 : k === "diff" ? inkOn(T.amber500) : fc && (k === "ok" || k === "own") ? T.ink900 : k === "own" ? T.info600 : k === "ok" ? T.emerald600 : T.ink700;
const barBg = (k, fc) => k === "na" ? T.panelDim : k === "diff" ? T.amber500 : k === "own" ? T.info500 : k === "ok" ? fc || T.emerald600 : T.panelDim;
const SRC_L = { cfg: "configuration voulue", fab: "fiche de lancement de fab", ref: "référence de la gamme", live: "repris d'une autre page" };
// position d'une bulle : sous la case, au-dessus si elle sortirait de l'écran
const popPos = (at, W, H) => ({ left: Math.max(8, Math.min(at.left, window.innerWidth - W - 8)), top: at.bottom + 6 + H > window.innerHeight - 8 ? Math.max(8, at.top - H - 6) : at.bottom + 6 });
function usePopClose(box, onClose) {
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }, d = e => { if (box.current && !box.current.contains(e.target)) onClose(); };
    window.addEventListener("keydown", k); document.addEventListener("pointerdown", d); return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", d); }; }, [box, onClose]);
}
// v808 (signalé : « on ne peut pas scroller sur la page d'attribution des composants quand trop de modules en ont déjà un ») : une bulle ne
// dépasse jamais l'écran ; plus haute que la place, elle défile dans sa hauteur (beaucoup de machines du même projet à cocher)
const popBox = (W, pos) => ({ position: "fixed", ...pos, maxHeight: Math.max(160, window.innerHeight - (pos.top || 8) - 8), overflowY: "auto", overscrollBehavior: "contain", width: W, boxSizing: "border-box", zIndex: 80, background: T.card, color: T.ink900, fontFamily: T.font, borderRadius: 16, boxShadow: T.shadowPop || T.shadowCard, padding: 14, display: "flex", flexDirection: "column", gap: 12 });
// bulle d'une case de machine : nécessaire (configuration voulue) et composant installé (bon par défaut, « Pas le bon composant » sinon) ;
// en lecture seule, la bulle montre les deux valeurs en entier
// v638 (demandé : « pouvoir matcher la configuration machine sur plusieurs machines du même projet (case à cocher), par exemple PJ461 ») :
// sibs = les autres machines du projet ; les cases cochées reçoivent le même choix (nécessaire, composant installé, modification faite)
function MachinePop({ at, x, c, st, seen, prop, prodDoc, ro, sibs, onNeed: onNeed0, onAct: onAct0, onUndef: onUndef0, onOpen, onOff, onClose }) {
  const [mode, setMode] = useState(st.state === "diff" ? "act" : ""), [t, setT] = useState(""), [tn, setTn] = useState(""), box = useRef(null);
  const S = sibs || [], [also, setAlso] = useState(() => new Set(S.filter(y => y.linked).map(y => y.pj))); // v642 : machines liées cochées d'office
  const onNeed = v => onNeed0(v, [...also]), onAct = v => onAct0(v, [...also]), onUndef = onUndef0 ? () => onUndef0([...also]) : null;
  const flip = pj => setAlso(o => { const n = new Set(o); if (n.has(pj)) n.delete(pj); else n.add(pj); return n; });
  usePopClose(box, onClose);
  const keep = c.el === "roue" ? { roue: st.need } : c.el === "injecteur" ? { injecteur: st.need } : null;
  const tr = useTurbRefs(x.r.pj, x.r.gamme, keep, prodDoc); // v619 : roues et injecteurs = références de Production turbines
  // sans référence au stock pour cette gamme : les valeurs déjà posées sur les autres machines
  const tl = tr && (c.el === "roue" ? tr.roue : c.el === "injecteur" ? tr.injecteur : null);
  const base = tl && tl.length ? tl : c.el === "roue" || c.el === "injecteur" ? seen || [] : [...(prop || []), ...(c.opts || []), ...(seen || []), "N/A"]; // v676 : pompes cycle du récapitulatif BE ; v677 : « N/A »
  const opts = sortOpts([...new Set([...base, ...(st.need ? [st.need] : []), ...(st.actSet ? [st.act] : [])].filter(has))]);
  const W = 340, pos = popPos(at, W, (ro ? 230 : 380) + (!ro && S.length ? 40 + 26 * Math.ceil(S.length / 3) : 0));
  const chip = on => ({ ...btn(on ? "pri" : "sec", "sm"), minHeight: 30 });
  const lab = { fontSize: FZ.xs, fontWeight: 600, color: T.ink500 };
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={x.r.pj + " · " + c.l} className="enogia-fade-in" data-no-spring style={popBox(W, pos)}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={x.r.pj} etat={x.r.etat} /><b style={{ fontSize: FZ.sm, fontWeight: 600 }}>{c.l}</b></div>
    {!ro && S.length > 0 && <div role="group" aria-label="Appliquer aussi aux autres machines du projet" style={{ display: "flex", flexDirection: "column", gap: 4, background: T.surface, borderRadius: 10, padding: "8px 10px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: FZ.xs, fontWeight: 600, color: T.ink700, flex: 1 }}>Appliquer aussi à</span>
        <button type="button" onClick={() => setAlso(also.size === S.length ? new Set() : new Set(S.map(y => y.pj)))} style={{ border: "none", background: "transparent", color: T.accentInk, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", minHeight: 24, padding: 0, position: "relative" }}>{also.size === S.length ? "Tout décocher" : "Tout cocher"}</button></div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px" }}>{S.map(y => <label key={y.pj} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 26, fontSize: FZ.xs, cursor: "pointer" }}>
        <input type="checkbox" checked={also.has(y.pj)} onChange={() => flip(y.pj)} style={{ width: 16, height: 16, margin: 0 }} />
        <span style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.ink900 }}>{y.pj}{y.linked ? " · liée" : ""}</span><span style={{ color: y.state === "diff" ? T.amber600 : T.ink500 }}>{y.need || "à définir"}</span></label>)}</div>
    </div>}
    {/* v694 (demandé : « du mal à comprendre quand c'est une réf et quand c'est installé ») : trois marches lues de haut en bas —
        référence de la gamme (l'habitude), prévu pour cette machine (ce qui doit être monté), monté (ce qui est réellement sur la machine) */}
    <div role="group" aria-label="Référence, prévu, monté" style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: "4px 12px", alignItems: "baseline", background: T.surface, borderRadius: 12, padding: "10px 12px" }}>
      <span style={lab}>Référence {x.gk || "de la gamme"}</span><span style={{ fontSize: FZ.sm, color: T.ink700, wordBreak: "break-word" }}>{c.turb ? "aucune pour la turbine : se choisit par machine" : st.ref || "aucune"}</span>
      <span style={lab}>Prévu</span><span style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, wordBreak: "break-word" }}>{st.need || "à définir"}{st.need && st.ref ? (st.own ? " · différent de la référence" : " · = référence") : ""}</span>
      <span style={lab}>Monté</span><span style={{ fontSize: FZ.sm, fontWeight: 600, color: st.state === "diff" ? T.amber600 : st.state === "ok" ? T.emerald600 : T.ink500, wordBreak: "break-word" }}>{st.state === "undef" ? "—" : st.wait ? "pas encore monté (page Turbines)" : st.act}{st.wait ? "" : st.state === "diff" ? " · à modifier" : st.state === "ok" ? (st.actSet ? " · conforme" : " · conforme (personne n'a signalé autre chose)") : ""}</span>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={lab}>Prévu pour cette machine <span style={{ fontWeight: 400 }}>· ce qui doit être monté</span></span>
      {st.needSrc && <span style={{ fontSize: FZ.xs, color: T.ink500, marginTop: -4 }}>{st.needSrc === "live" && st.needLive ? "repris de " + st.needLive : SRC_L[st.needSrc]}{st.own ? " · choix propre à la machine" : ""}</span>}
      {!ro && <><div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{opts.map(o => <button key={o} type="button" aria-pressed={st.need === o} onClick={() => onNeed(o === st.ref ? "" : o)} style={chip(st.need === o)}>{o}{o === st.ref ? " · réf." : ""}</button>)}</div>
        {!c.yesno && <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" value={tn} onChange={e => setTn(e.target.value)} placeholder="Autre valeur" aria-label={c.l + " prévu : autre valeur"} style={{ flex: 1, minHeight: 32 }} onKeyDown={e => { if (e.key === "Enter" && tn.trim()) onNeed(tn.trim()); }} />
          <button type="button" disabled={!tn.trim()} title={tn.trim() ? undefined : "Tapez une valeur"} onClick={() => onNeed(tn.trim())} style={btn("sec", "sm")}>OK</button></div>}</>}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: "1px solid " + T.line, paddingTop: 10 }}><span style={lab}>Monté sur la machine <span style={{ fontWeight: 400 }}>· ce qui y est réellement</span></span>
      {st.actSrc && <span style={{ fontSize: FZ.xs, color: T.ink500, marginTop: -4 }}>Signalé {st.actSrc === "Passeport" ? "dans le passeport" : st.actSrc === "Configurations" ? "dans Configurations" : "par " + st.actSrc}{st.actBy ? " · " + st.actBy : ""}{st.actAt ? " · " + new Date(st.actAt).toLocaleDateString("fr-FR") : ""}</span>}
      {!ro && (mode === "act" ? <><div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{opts.filter(o => o !== st.need).map(o => <button key={o} type="button" aria-pressed={st.actSet && st.act === o} onClick={() => onAct(o)} style={chip(st.actSet && st.act === o)}>{o}</button>)}</div>
        {!c.yesno && <div style={{ display: "flex", gap: 6 }}><input className="pp2-in" value={t} onChange={e => setT(e.target.value)} placeholder="Autre composant" aria-label="Composant monté : autre" style={{ flex: 1, minHeight: 32 }} onKeyDown={e => { if (e.key === "Enter" && t.trim()) onAct(t.trim()); }} />
          <button type="button" disabled={!t.trim()} title={t.trim() ? undefined : "Tapez le composant monté"} onClick={() => onAct(t.trim())} style={btn("sec", "sm")}>OK</button></div>}</>
        : st.need && <button type="button" onClick={() => setMode("act")} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>Pas le bon composant</button>)}
      {!ro && st.state === "diff" && <button type="button" onClick={() => onAct(st.need)} style={{ ...btn("pri", "sm"), alignSelf: "flex-start" }}>Modification faite : {st.need} monté</button>}
    </div>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{onOpen && <button type="button" onClick={onOpen} style={btn("ghost", "sm")}>Ouvrir le passeport du {x.r.pj}</button>}
      {/* v814 : la case redevient « ? » (rien de prévu ni de monté) ; « Annuler » dans le message */}
      {!ro && onUndef && !st.undef && <button type="button" onClick={onUndef} title="Ni référence ni valeur reprise : la case affiche « ? » jusqu'à un nouveau choix" style={btn("ghost", "sm")}>Remettre à définir (?)</button>}
      {onOff && <button type="button" onClick={onOff} title="Cet élément n'existe pas sur cette machine : la case devient grise (clic dessus pour le remettre)" style={btn("ghost", "sm")}>Retirer de cette machine</button>}</div>
  </div>, document.body);
}
// bulle d'une case d'information (fiche de lancement de fab)
function InfoPop({ at, x, c, v, onOpen, onClose }) {
  const box = useRef(null); usePopClose(box, onClose);
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={x.r.pj + " · " + c.l} className="enogia-fade-in" data-no-spring style={popBox(300, popPos(at, 300, 150))}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}><PjPlate pj={x.r.pj} etat={x.r.etat} /><b style={{ fontSize: FZ.sm, fontWeight: 600 }}>Fiche de lancement de fab</b></div>
    <span style={{ fontSize: FZ.md || 16, fontWeight: 600 }}>{v || "pas encore commencée"}</span>
    {onOpen && <button type="button" onClick={onOpen} style={{ ...btn("sec", "sm"), alignSelf: "flex-start" }}>Ouvrir le passeport du {x.r.pj}</button>}
  </div>, document.body);
}

// v636 : une ligne du tableau, mémorisée — l'affichage par paquets ne redessine que les nouvelles lignes
const cellStyle = (k, fc) => ({ width: CELL_W, height: CELL_H, lineHeight: CELL_H + "px", borderRadius: 6, display: "block", fontFamily: T.fontMono, fontSize: 12, fontWeight: 500, textAlign: "center", padding: "0 4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", background: cellBg(k, fc), color: cellInk(k, fc), boxShadow: k === "own" ? "inset 0 0 0 1.5px " + T.info600 : "none", ...(k === "wait" ? { outline: "1px dashed " + T.ink500, outlineOffset: -2 } : null), boxSizing: "border-box" });
const rowTd = () => tableTd({ dense: true, h: CELL_H + 5 });
const ConfRow = React.memo(function ConfRow({ x, fams, fold, anim, onCell, onOpenR }) {
  const nd = x.nd, td = rowTd(), flash = useFxOnChange(x, "e-fx-flash", null, { "--fl": T.emerald100 }); // v653 : la ligne modifiée s'éclaire (n° 3)
  return <tr ref={flash} className="e-hov" data-row="">
          <td style={{ ...td, padding: "2px 8px", position: "sticky", left: 0, background: T.card, zIndex: 1, whiteSpace: "nowrap" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <button type="button" onClick={() => onOpenR.current && onOpenR.current(x.r.pj)} aria-label={"Ouvrir le passeport du " + x.r.pj} title="Ouvrir le passeport" style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.legacy ? false : x.r.etat} /></button>
            {(nomOf(x.r) || x.sn) && <span style={{ display: "inline-flex", flexDirection: "column", lineHeight: 1.15, minWidth: 0 }}>
              {nomOf(x.r) && <span title={nomOf(x.r)} style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", fontSize: FZ.xs, color: T.ink700 }}>{nomOf(x.r)}</span>}
              {x.sn && <span title={"S/N " + x.sn} style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{x.sn}</span>}</span>}
            {nd > 0 && <span title={nd + " modification(s) à faire"} style={{ minWidth: 20, height: 20, display: "inline-grid", placeItems: "center", fontSize: 12, fontWeight: 600, color: T.amber600 }}>{nd}</span>}</span></td>
          {fams.map(f => fold.has(f.l)
            ? <td key={f.l} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "2px 8px", borderLeft: "2px solid " + ((f.color || FAMILY_COLOR[f.fid]) || T.line) }}><span style={{ display: "flex", gap: 3, justifyContent: "center" }} aria-label={f.l + " : " + f.cols.filter(c => (x.cells[c.k].st || {}).state === "diff").length + " à modifier"}>
              {f.cols.map(c => <i key={c.k} title={c.l + " : " + (x.cells[c.k].v || "—")} style={{ width: 8, height: CELL_H, borderRadius: 3, background: barBg(tone(x.cells[c.k].st), (f.color || FAMILY_COLOR[f.fid])) }} />)}</span></td>
            : f.cols.map((c, i) => { const v = x.cells[c.k], s = v.st;
              if (s && s.state === "na") { const tt = s.why === "off" ? "Retiré de cette machine · clic : le remettre" : s.why === "absent" ? "Pas sur cette machine (ajouté sur d'autres) · clic : l'ajouter" : "Sans objet : ni projet EPC ni armoire supplémentaire";
                return <td key={c.k} style={{ ...td, padding: "2px", borderLeft: i ? undefined : "2px solid " + famC(c) }}>{s.why === "off" || s.why === "absent"
                  ? <button type="button" onClick={e => onCell(e, x, c)} title={tt} aria-label={x.r.pj + " · " + c.l + " : " + tt} style={{ all: "unset", position: "relative", cursor: "pointer", ...cellStyle("info"), background: T.panelDim, color: T.ink500, opacity: 0.55 }}>{s.why === "off" ? "retiré" : "—"}</button>
                  : <span title={tt} style={{ ...cellStyle("info"), background: "transparent", color: T.ink300 || T.ink500 }}>—</span>}</td>; }
              const k = s ? tone(s) : "info", txt = s ? (s.state === "undef" ? "?" : s.state === "diff" ? shortV(s.need) : shortV(s.act)) : has(v.v) ? shortV(v.v) : "—";
              const ttl = s ? c.l + " : " + (s.state === "diff" ? s.act + " monté, " + s.need + " prévu (à modifier)" : s.state === "undef" ? "à définir" : s.wait ? s.need + " prévu, pas encore monté (Turbines)" : s.need + (s.own ? " prévu et monté (différent de la référence " + (s.ref || "aucune") + ")" : " prévu et monté (conforme)")) : c.l + " : " + (v.v || "—");
              return <td key={c.k} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "2px", borderLeft: i ? undefined : "2px solid " + famC(c) }}>
                <button type="button" onClick={e => onCell(e, x, c)} title={ttl} aria-label={x.r.pj + " · " + ttl} className="e-cfg-cell" style={{ all: "unset", position: "relative", cursor: "pointer", ...cellStyle(k, c.info ? "" : famC(c)), ...(c.info ? { background: "transparent", color: has(v.v) ? T.ink900 : T.ink500, fontFamily: T.font } : null) }}>{txt}</button></td>; }))}
        </tr>;
});
// v640 : panneau du relevé des temps (propriétaire) — étapes, rendus, gels ; « Copier » pour le transmettre
function PerfPanel({ onClose }) {
  const [snap, setSnap] = useState(probeSnapshot), [copied, setCopied] = useState(false);
  useEffect(() => { const id = setInterval(() => setSnap(probeSnapshot()), 1000); return () => clearInterval(id); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(probeText()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { notify("Copie impossible : sélectionnez le texte du relevé"); } };
  const tot = snap.long.reduce((a, x) => a + x.ms, 0), big = snap.long.filter(x => x.ms >= 200).length;
  const cell = { padding: "3px 8px", borderBottom: "1px solid " + T.line, fontSize: 12, fontVariantNumeric: "tabular-nums", verticalAlign: "top" };
  return <section aria-label="Relevé des temps" style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <b style={{ fontFamily: T.fontDisplay, fontSize: FZ.md || 16, fontWeight: 500 }}>Relevé des temps</b>
      <span style={{ fontSize: FZ.xs, color: tot > 1000 ? T.red600 : T.ink500 }}>{snap.long.length} gel{snap.long.length > 1 ? "s" : ""} (plus de 50 ms), dont {big} de plus de 0,2 s · {tot} ms au total depuis l’ouverture</span>
      <span style={{ flex: 1 }} />
      <button type="button" onClick={() => { probeStart(snap.label); setSnap(probeSnapshot()); }} style={btn("ghost", "sm")}>Remettre à zéro</button>
      <button type="button" onClick={copy} style={btn("sec", "sm")}>{copied ? "Copié" : "Copier le relevé"}</button>
      <button type="button" onClick={onClose} aria-label="Fermer le relevé" style={{ ...btn("ghost", "sm"), minWidth: 28 }}><NavIcon name="close" size={14} /></button></div>
    <div style={{ maxHeight: 260, overflow: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
      <thead><tr><th style={tableTh({ num: true })}>À (ms)</th><th style={tableTh()}>Étape</th><th style={tableTh({ num: true })}>Durée</th><th style={tableTh()}>Détail</th></tr></thead>
      <tbody>{snap.steps.map((x, i) => <tr key={i}><td style={{ ...cell, textAlign: "right", color: T.ink500 }}>{x.at}</td><td style={cell}>{x.name}</td>
        <td style={{ ...cell, textAlign: "right", color: x.ms >= 200 ? T.red600 : x.ms >= 50 ? T.amber600 : T.ink900, fontWeight: x.ms >= 50 ? 600 : 400 }}>{x.ms == null ? "—" : x.ms + " ms"}</td><td style={{ ...cell, color: T.ink700 }}>{x.extra}</td></tr>)}</tbody></table></div>
    <p style={{ margin: 0, fontSize: FZ.xs, color: T.ink500 }}>Faites ce qui est lent (ouvrir, défiler, cliquer une case), puis « Copier le relevé » et collez-le dans la conversation. Rien n’est envoyé automatiquement.</p>
  </section>;
}
export function PassportConfigs({ data, doc, onOpen, gLabel, api, canEdit, authorName, prodDoc, achatsDoc, savDoc, saveSn }) { // v597 : CdP ORC et gamme filtrés au-dessus (MachinePassport)
  // v639 (piste 2 contre le gel : « ne recalculer que les machines modifiées ») : chaque mise à jour de la base donne un document neuf ;
  // les colonnes ne se refont que si leurs réglages changent (composants, éléments, listes électriques, références par gamme)
  // v816 (« le Parc de configuration machines est bien lent ») : signature calculée une fois par version du document, plus à chaque image du défilement
  const colSig = useMemo(() => JSON.stringify([doc.components, doc.elements, doc.elecLists, doc.standards, doc.machineFamilies, addedOf(doc)]), [doc]); // v695 : éléments ajoutés sur des machines
  const allColsFull = useMemo(() => configColumns(doc), [colSig]); // eslint-disable-line react-hooks/exhaustive-deps -- colSig résume les colonnes de doc
  // v642 (demandé : « toutes les colonnes dispo et visibles, pas de bouton supplémentaire ») : plus de choix de famille (V640) ;
  // la vitesse vient du choix des machines (en cours, ou expédiées par tranche de 100 PJ)
  // (allCols plus bas : sans les colonnes de l'armoire supplémentaire quand aucune machine affichée n'en a, V694)
  const tR = (typeof performance !== "undefined" ? performance : Date).now();
  const rowCache = useRef(new Map());
  const [st, setSt] = useState("open"); // v642 : en cours par défaut
  const shipB = useMemo(() => { const m = new Map(); (data || []).forEach(r => { if (r && r.pj && r.etat === "SHIPPED") { const b = shipBucket(r.pj); m.set(b, (m.get(b) || 0) + 1); } });
    return [...m.entries()].sort((a, b) => (a[0] === "s-") - (b[0] === "s-") || +a[0].slice(1) - +b[0].slice(1)); }, [data]);
  const nOpen = useMemo(() => (data || []).filter(r => r && r.pj && r.etat !== "SHIPPED").length, [data]);
  const stOn = st === "open" || shipB.some(([b]) => b === st) ? st : "open";
  const dataSel = useMemo(() => (data || []).filter(r => r && r.pj && (stOn === "open" ? r.etat !== "SHIPPED" : r.etat === "SHIPPED" && shipBucket(r.pj) === stOn)), [data, stOn]);
  const anySup = useMemo(() => dataSel.some(r => { try { return hasArmoireSup(launchOf(doc, r.pj), !r.legacy && isEpc(getPjMeta(r.pj, r))); } catch (e) { return false; } }), [dataSel, doc]);
  const allCols = useMemo(() => (anySup ? allColsFull : allColsFull.filter(c => !c.sup)), [allColsFull, anySup]);
  // v641 : ce que le reste du passeport sait déjà de chaque machine (Turbines : roue, injecteur, bouchages ; SAV : pièces changées ;
  // Achats : article commandé du scope) — un seul calcul des besoins turbine pour toutes les machines (turbinesByPj)
  const prodM = useProdModel(!!prodDoc);
  const turbAll = useMemo(() => probeTime("Besoins turbine (toutes les machines)", () => { try { return prodDoc && prodM ? turbinesByPj(prodDoc, (data || []).filter(r => r && r.pj), x => getPjMeta(x.pj, x), prodM.buildNeeds) : {}; } catch (e) { console.warn("Configurations : turbines ignorées", e); return {}; } }), [data, prodDoc, prodM]);
  const liveMap = useMemo(() => probeTime("Infos des autres pages (Turbines, SAV, Achats)", () => {
    const rows = dataSel, m = new Map(), T = turbAll || {};
    rows.forEach(r => { try { m.set(r.pj, liveOfPj({ turb: T[r.pj], sav: savLive(savDoc, r.pj), scopes: achatScopes(achatsDoc, r.pj), doc })); } catch (e) { m.set(r.pj, {}); } });
    return m; }, m => m.size + " machines"), [dataSel, turbAll, savDoc, achatsDoc, colSig]); // eslint-disable-line react-hooks/exhaustive-deps -- colSig résume les colonnes ; les fonctions lues sont stables
  const liveOf = React.useCallback(pj => liveMap.get(pj) || null, [liveMap]);
  const [fold, setFoldS] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(LS_FOLD) || "[]")); } catch (e) { return new Set(); } });
  const [anim, setAnim] = useState("");
  const toggleFam = f => { setFoldS(h => { const n = new Set(h); if (n.has(f)) n.delete(f); else n.add(f); try { localStorage.setItem(LS_FOLD, JSON.stringify([...n])); } catch (e) { /* stockage indisponible */ } return n; });
    setAnim(f); }; // v635 : l’animation reste attachée à la famille (plus de second rendu complet 450 ms après)
  const [pop, setPop] = useState(null);
  const closePop = React.useCallback(() => setPop(null), []);
  const edit = !!(canEdit && api);
  const gk = gLabel ? gammeKey(doc, gLabel) : "";
  const S = doc.standards || {}, refRow = gk ? (S[gk] || {}) : null;
  const comps = componentsOf(doc);
  const refVal = c => !refRow || !c.refKind ? "" : c.refKind === "std" ? refRow[c.el] || "" : (((comps.find(o => o && o.id === c.comp) || {}).refs || {})[gk]) || "";
  const openPop = (e, p) => { e.stopPropagation(); const b = e.currentTarget.getBoundingClientRect(); setPop({ ...p, at: { left: b.left, top: b.top, bottom: b.bottom } }); };
  const save = async (pj, P, P0, msg) => { if (P === P0) return; const ok = await api.savePass(pj, P); if (ok === false) return; notify(msg, "ok", { label: "Annuler", onClick: () => api.savePass(pj, P0) }); };
  // nécessaire (configuration voulue) ; le composant installé signalé reste tel quel
  // v638 : plusieurs machines du même projet d'un coup (cases « Appliquer aussi à ») — un seul message, un seul « Annuler »
  const saveMany = async (L, msg) => { const W = L.filter(([, P, P0]) => P !== P0); if (!W.length) return; let ok = true;
    for (const [pj, P] of W) { if ((await api.savePass(pj, P)) === false) ok = false; }
    if (ok) notify(msg, "ok", { label: "Annuler", onClick: async () => { for (const [pj, , P0] of W) await api.savePass(pj, P0); } }); };
  const rowsOf = (x, others) => [x, ...all.filter(y => y !== x && (others || []).includes(y.r.pj))];
  const who = L => L.length > 1 ? L[0].r.pj + " et " + (L.length - 1) + " autre" + (L.length > 2 ? "s" : "") : L[0].r.pj;
  // v643 : le nécessaire s'écrit dans la fiche de lancement de fab quand l'élément y figure (needWrites), sinon dans la configuration voulue
  const pickNeed = async (x, c, v, others) => { setPop(null); const L = rowsOf(x, others);
    await saveNeedWrites(L.map(y => ({ pj: y.r.pj, ...needWrites(doc, y.r.pj, y.r.gamme, c, v, authorName, ((y.cells[c.k] || {}).st || {}).ref) })), who(L) + " · " + c.l + " prévu : " + (v || "référence de la gamme"), api, notify); };
  // v814 : remettre « à définir » — prévu forcé à « ? » (UNDEF dans pass.cfg) et monté signalé effacé, sur la machine et celles cochées
  const pickUndef = async (x, c, others) => { setPop(null); const L = rowsOf(x, others);
    await saveMany(L.map(y => { const pj = y.r.pj, P0 = ((doc.pass || {})[pj]) || {}, P1 = setCfg(doc, pj, y.r.gamme, c.el, UNDEF, authorName);
      return [pj, setReal({ ...doc, pass: { ...(doc.pass || {}), [pj]: P1 } }, pj, c.el, "", "fab", "Configurations", authorName), P0]; }), who(L) + " · " + c.l + " : à définir"); };
  // composant installé : « pas le bon » (autre valeur) ou « modification faite » (valeur nécessaire)
  // « Modification faite » sur plusieurs machines : chacune reçoit SA valeur nécessaire
  const pickAct = async (x, c, v, need, others) => { setPop(null); const L = rowsOf(x, others), fix = v === need;
    if (L.length === 1) { const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {}; await save(pj, setReal(doc, pj, c.el, v, "fab", "Configurations", authorName), P0, pj + " · " + c.l + (fix ? " : modification faite" : " : " + v + " monté (à modifier)")); return; }
    await saveMany(L.map(y => { const pj = y.r.pj, nv = fix ? ((y.cells[c.k] || {}).st || {}).need || v : v; return [pj, setReal(doc, pj, c.el, nv, "fab", "Configurations", authorName), ((doc.pass || {})[pj]) || {}]; }),
      who(L) + " · " + c.l + (fix ? " : modification faite" : " : " + v + " monté (à modifier)")); };
  // v641 (« le choix multi ORC ne marche pas ») : même projet = même n° avant le premier tiret (PJ461-1, PJ461-Y34…), comme siblingsOf
  const baseOf = pj => String(pj).trim().split("-")[0].toUpperCase();
  const sibsOf = (x, c) => all.filter(y => y !== x && baseOf(y.r.pj) === baseOf(x.r.pj)).map(y => { const s2 = (y.cells[c.k] || {}).st || {}; return { pj: y.r.pj, need: s2.need, state: s2.state, linked: linksOf(doc, x.r.pj).includes(y.r.pj) }; });
  // référence de la gamme : dans les références (standards) ou, pour un composant de la fiche, dans ses références par gamme
  const pickRef = async (c, v) => { setPop(null);
    const done = ok => { if (ok !== false) notify("Référence " + gk + " · " + c.l + (has(v) ? " : " + v : " retirée"), "ok", { label: "Annuler", onClick: undo }); };
    let undo;
    if (c.refKind === "comp") { const L0 = comps, L = L0.map(o => { if (!o || o.id !== c.comp) return o; const refs = { ...(o.refs || {}) }; if (has(v)) refs[gk] = v; else delete refs[gk]; return { ...o, refs }; });
      undo = () => api.saveComponents(L0); done(await api.saveComponents(L)); return; }
    const cur = { ...(S[gk] || {}) }; if (has(v)) cur[c.el] = v; else delete cur[c.el];
    undo = () => api.saveStandards(S); done(await api.saveStandards({ ...S, [gk]: cur })); };
  // v635 (« tout se fige ») : lignes, comptes et corps du tableau calculés une fois (useMemo) — ouvrir une bulle ne redessine plus ~10 000 cases
  // v639 : une machine n'est recalculée que si sa ligne du planning, sa fiche de lancement de fab ou son passeport ont changé ;
  // sinon la ligne d'avant est gardée telle quelle (même objet : sa rangée du tableau n'est pas redessinée)
  const all = useMemo(() => { const t0 = performance.now(); let nNew = 0; const C = rowCache.current, next = new Map(), L = (doc && doc.launch) || {}, P = (doc && doc.pass) || {};
    const out = dataSel.filter(r => !/X{2,}/i.test(r.pj)).map(r => {
      // v816 : l'historique du passeport (hist, qui grossit à chaque modification) n'entre pas dans la signature : il ne change aucune case
      const P1 = P[r.pj], Pn = P1 && P1.hist ? { ...P1, hist: undefined } : P1;
      const sn = snOf(r), sig = JSON.stringify([r.pj, r.gamme, r.etat, r.legacy, r.nomProjet, sn, L[r.pj], Pn, liveMap.get(r.pj)]), old = C.get(r.pj);
      if (old && old.sig === sig && old.cols === allCols) { next.set(r.pj, old); return old.x; }
      nNew++; const x0 = configRows([r], doc, allCols, liveOf)[0]; if (!x0) return null;
      const x = { ...x0, sn, nd: allCols.filter(c => x0.cells[c.k].st && x0.cells[c.k].st.state === "diff").length, no: allCols.filter(c => x0.cells[c.k].st && x0.cells[c.k].st.own).length };
      next.set(r.pj, { sig, cols: allCols, x }); return x; }).filter(Boolean);
    rowCache.current = next; probe("Calcul des lignes", performance.now() - t0, nNew + " recalculées sur " + out.length + ", " + allCols.length + " colonnes");
    return out.sort((a, b) => String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true })); }, [dataSel, doc, allCols, liveMap, liveOf]);
  const [show, setShow] = useState("all");
  const [sortBy, setSortBy] = useState("pj"); // v633 : ordre alphabétique, par PJ ou par nom de projet
  const sorted = useMemo(() => sortBy === "nom" ? [...all].sort((a, b) => (nomOf(a.r) || "~").localeCompare(nomOf(b.r) || "~", "fr", { numeric: true }) || String(a.r.pj).localeCompare(String(b.r.pj), "fr", { numeric: true })) : all, [all, sortBy]);
  const base = sorted; // v642 : le choix des machines est fait avant le calcul (dataSel)
  const list = useMemo(() => base.filter(x => show === "all" || (show === "diff" ? x.nd > 0 : x.no > 0)), [base, show]);
  const fams = useMemo(() => { const F = []; allCols.forEach(c => { const f = F[F.length - 1]; if (f && f.l === c.fam) f.cols.push(c); else F.push({ l: c.fam, fid: c.fid, color: c.fcolor, icon: c.ficon, cols: [c] }); }); return F; }, [allCols]);
  const onOpenR = useRef(onOpen); onOpenR.current = onOpen;
  // v695 : une case grisée (élément retiré ou absent de la machine) se remet / s'ajoute d'un clic, avec « Annuler »
  const naRef = useRef(null); naRef.current = async (x, c, why) => { if (!edit) { notify("Lecture seule : le chef de projet du PJ ou un admin modifie la configuration", "info"); return; }
    const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {}, P = why === "off" ? setOff(doc, pj, c.el, false) : addElement(doc, pj, c.l);
    await save(pj, P, P0, pj + " · " + c.l + (why === "off" ? " remis sur la machine" : " ajouté à la machine")); };
  const offRef = useRef(null); offRef.current = async (x, c) => { const pj = x.r.pj, P0 = ((doc.pass || {})[pj]) || {}; setPop(null); await save(pj, setOff(doc, pj, c.el, true), P0, pj + " · " + c.l + " retiré de la machine"); };
  const onCell = React.useCallback((e, x, c) => { e.stopPropagation(); const st0 = (x.cells[c.k] || {}).st; if (st0 && st0.state === "na") { naRef.current(x, c, st0.why); return; }
    const b = e.currentTarget.getBoundingClientRect(); setPop({ x, c, at: { left: b.left, top: b.top, bottom: b.bottom } }); }, []);
  // v637 (« quand je défile vers le bas je dois garder les noms figés ») : le tableau défile dans sa zone (jusqu’au bas de la fenêtre) ;
  // les noms de colonnes restent en haut et la colonne Machine à gauche
  const [fitRef, fitH] = useFitHeight({ min: 320 });
  // v639 (piste 1 contre le gel : « n'afficher que les lignes visibles ») : le tableau ne dessine que les lignes de la zone qui défile,
  // plus une marge au-dessus et au-dessous ; deux rangées vides gardent la hauteur totale (barre de défilement juste)
  const boxEl = useRef(null), [win, setWin] = useState({ top: 0, h: 800 }), [rowH, setRowH] = useState(CELL_H + 6), raf = useRef(0);
  const setBox = React.useCallback(el => { boxEl.current = el; fitRef(el); if (el) setWin({ top: el.scrollTop, h: el.clientHeight }); }, [fitRef]);
  const onScroll = () => { setPop(p => (p ? null : p)); cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => { const el = boxEl.current; if (el) { const top = el.scrollTop, h = el.clientHeight; startTransition(() => setWin(w => (w.top === top && w.h === h ? w : { top, h }))); } }); }; // v816 : les lignes qui entrent se dessinent sans bloquer le défilement
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => { const el = boxEl.current; if (el) setWin(w => (w.h === el.clientHeight ? w : { ...w, h: el.clientHeight })); }, [fitH]);
  useEffect(() => { const el = boxEl.current, tr = el && el.querySelector("tbody tr[data-row]"); const h = tr && tr.getBoundingClientRect().height; if (h && Math.abs(h - rowH) > 0.5) setRowH(h); }, [rowH, list.length, fold]); // hauteur réelle d’une rangée (mesurée une fois affichée)
  const MARGE = 12, first = Math.max(0, Math.floor((win.top - FAM_H - HEAD_H) / rowH) - MARGE), last = Math.min(list.length, first + Math.ceil(win.h / rowH) + 2 * MARGE);
  // valeurs déjà utilisées dans une colonne (proposées dans la bulle quand l'élément n'a pas de liste de choix)
  const seenOf = c => sortOpts(all.flatMap(x => { const s2 = x.cells[c.k].st; return s2 ? [s2.need, s2.actSet ? s2.act : ""] : []; }).filter(v => has(v) && !isNa(v)));
  const th = tableTh(), td = tableTd({ dense: true, h: CELL_H + 5 });
  const { totDiff, okM, nD, nO } = useMemo(() => ({ totDiff: base.reduce((a, x) => a + x.nd, 0), okM: base.filter(x => !x.nd).length, nD: base.filter(x => x.nd).length, nO: base.filter(x => x.no).length }), [base]);
  const famN = useMemo(() => new Map(fams.map(f => [f.l, base.reduce((a, x) => a + f.cols.filter(c => x.cells[c.k].st && x.cells[c.k].st.state === "diff").length, 0)])), [fams, base]); // v639 : une fois, pas à chaque défilement
  const famCount = f => famN.get(f.l) || 0;
  const nCols = allCols.length + fams.length; let ci = 0; // empilement des en-têtes inclinés : chaque libellé passe au-dessus de la colonne suivante
  const sticky = (top, z) => ({ position: "sticky", top, zIndex: z, background: T.card });
  const rowsEl = useMemo(() => list.slice(first, last).map(x => <ConfRow key={x.r.pj} x={x} fams={fams} fold={fold} anim={anim} onCell={onCell} onOpenR={onOpenR} />), [list, first, last, fams, fold, anim, onCell, T.card]); // eslint-disable-line react-hooks/exhaustive-deps -- T.card force le redessin au passage clair / sombre
  const padTop = first * rowH, padBot = Math.max(0, (list.length - last) * rowH);
  const shown = useRef(false);
  useLayoutEffect(() => { const ms = performance.now() - tR; if (ms >= 8) probe("Rendu du tableau", ms, (last - first) + " lignes dessinées sur " + list.length);
    if (!shown.current && list.length) { shown.current = true; requestAnimationFrame(() => probe("Tableau affiché à l'écran")); } });
  const [perfOpen, setPerfOpen] = useState(false), owner = isOwner();
  // v831 : import des S/N (liste collée depuis Excel), sur toutes les machines du parc, anciennes comprises ; écrit dans la fiche du PJ
  const [snImp, setSnImp] = useState(false);
  const snRows = useMemo(() => (snImp ? (data || []).filter(r => r && r.pj).map(r => ({ r, meta: { numSerie: snOf(r) } })) : []), [snImp, data]);
  const saveOneSn = async (pj, v) => (saveSn ? saveSn(pj, { numSerie: v }) : false);
  const excelAll = async () => { try { await exportConfigsXlsx(allColsFull, configRows(list.map(x => x.r), doc, allColsFull, liveOf)); } catch (e) { console.error(e); notify("L'export Excel a échoué : " + e.message); } };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <Segmented label="Afficher" value={show} onChange={setShow} options={[["all", "Tous les PJ"], ["diff", "À modifier · " + nD], ["own", "Choix propres · " + nO]]} />
      <Segmented label="Tri" value={sortBy} onChange={setSortBy} options={[["pj", "Par PJ"], ["nom", "Par nom de projet"]]} />
      {owner && <button type="button" onClick={() => setPerfOpen(v => !v)} aria-expanded={perfOpen} style={btn("ghost", "sm")}>Relevé des temps</button>}
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{list.length} PJ</span>
      <span style={{ flex: 1 }} />
      {base.length > 0 && <span style={{ fontSize: FZ.sm, color: totDiff ? T.amber600 : T.emerald600, fontWeight: 600 }}>{totDiff ? totDiff + " modification" + (totDiff > 1 ? "s" : "") + " à faire · " : ""}{okM} machine{okM > 1 ? "s" : ""} conforme{okM > 1 ? "s" : ""} sur {base.length}</span>}
      <button type="button" onClick={excelAll} disabled={!list.length} title={list.length ? undefined : "Aucun PJ dans ce filtre"} style={btn("sec", "sm")}>Exporter en Excel</button>
      {edit && saveSn && <MoreMenu items={[{ label: "Importer des S/N…", hint: "Coller la liste PJ · S/N d'un fichier Excel", onClick: () => setSnImp(true) }]} />}
    </div>
    {snImp && <ImportPanel rows={snRows} save={saveOneSn} onClose={() => setSnImp(false)} onDone={(ok, fail) => notify(ok + " S/N enregistré" + (ok > 1 ? "s" : "") + (fail ? " · " + fail + " échec" + (fail > 1 ? "s" : "") : ""))} />}
    <ChipGroup label="Machines affichées" value={stOn} onChange={setSt} options={[["open", "En cours", nOpen], ...shipB.map(([b, n]) => [b, bucketLabel(b), n])]} />
    {owner && perfOpen && <PerfPanel onClose={() => setPerfOpen(false)} />}
    <div ref={setBox} onScroll={onScroll} style={{ isolation: "isolate", background: T.card, borderRadius: 20, boxShadow: T.shadowCard, overflow: "auto", minHeight: 120, maxHeight: fitH || "75dvh", overflowAnchor: "none" }}>
      {list.length ? <table style={{ borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr><th rowSpan={2} style={{ ...th, ...sticky(0, nCols + 20), left: 0, verticalAlign: "bottom", borderBottom: "2px solid " + T.navy900 }}>Machine</th>
            {fams.map(f => { const closed = fold.has(f.l), n = famCount(f), ic = f.icon || FAMILY_ICON[f.fid]; const fc = f.color || (f.color || FAMILY_COLOR[f.fid]) || T.ink500; return <th key={f.l} colSpan={closed ? 1 : f.cols.length} style={{ ...th, ...sticky(0, nCols + 10), background: onCard(rgba(fc, tintA() * 2)), height: FAM_H, boxSizing: "border-box", padding: "4px 6px", borderLeft: "2px solid " + fc, borderTop: "3px solid " + fc, borderBottom: "none", textAlign: closed ? "center" : "left" }}>
              <button type="button" onClick={() => toggleFam(f.l)} aria-expanded={!closed} aria-label={(closed ? "Déplier " : "Replier ") + f.l} title={closed ? "Déplier " + f.l : "Replier " + f.l} className="e-cfg-fam"
                style={{ all: "unset", position: "relative", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 8px", borderRadius: 8, fontFamily: T.fontDisplay, fontSize: 13, fontWeight: 500, color: T.ink900, whiteSpace: "nowrap" }}>
                <span aria-hidden="true" className="e-cfg-caret" style={{ display: "inline-flex", color: T.ink500, transform: closed ? "rotate(-90deg)" : "none" }}><NavIcon name="chevronDown" size={12} /></span>
                {ic && <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: 22, height: 22, borderRadius: 6, background: fc, color: inkOn(fc) }}><NavIcon name={ic} size={14} /></span>}
                {!closed && f.l}
                {n > 0 && <span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.amber600 }}>{n}</span>}</button></th>; })}</tr>
          <tr>{fams.map(f => fold.has(f.l) ? <th key={f.l} style={{ ...th, ...sticky(FAM_H, nCols + 2 - ci++), background: onCard(rgba((f.color || FAMILY_COLOR[f.fid]) || T.ink500, tintA())), height: HEAD_H, borderLeft: "2px solid " + ((f.color || FAMILY_COLOR[f.fid]) || T.line), borderBottom: "2px solid " + T.navy900 }} />
            : f.cols.map((c, i) => <th key={c.k} scope="col" className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...th, ...sticky(FAM_H, nCols + 2 - ci++), background: onCard(rgba(famC(c), tintA())), height: HEAD_H, padding: 0, minWidth: CELL_W + 4, borderLeft: i ? undefined : "2px solid " + famC(c), borderBottom: "2px solid " + T.navy900, verticalAlign: "bottom" }}>
              <div style={{ position: "relative", height: HEAD_H, overflow: "hidden" }}><span title={c.l} style={{ position: "absolute", left: 30, bottom: 6, width: 98, transformOrigin: "0 100%", transform: "rotate(-60deg)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", whiteSpace: "normal", lineHeight: 1.15, fontSize: 12, fontWeight: 500, color: T.ink900 }}>{c.l}</span></div></th>))}</tr>
        </thead>
        <tbody>{refRow && <tr>
          <td style={{ ...td, position: "sticky", left: 0, background: T.panelDim, zIndex: 1, fontWeight: 600, whiteSpace: "nowrap" }}>Référence {gk}</td>
          {fams.map(f => fold.has(f.l) ? <td key={f.l} style={{ ...td, background: T.panelDim, borderLeft: "1px solid " + T.line }} /> : f.cols.map((c, i) => { const rv = refVal(c), can = edit && !!c.refKind;
            return <td key={c.k} className={anim === f.l ? "e-cfg-in" : undefined} style={{ ...td, padding: "2px", background: T.panelDim, borderLeft: i ? undefined : "2px solid " + famC(c) }}>{c.refKind
              ? <button type="button" onClick={e => (can ? openPop(e, { ref: true, c }) : null)} disabled={!can} title={(rv || "aucune référence") + (can ? " · modifier" : "")} aria-label={"Référence " + gk + " · " + c.l + " : " + (rv || "aucune")} className="e-cfg-cell" style={{ all: "unset", position: "relative", cursor: can ? "pointer" : "default", ...cellStyle(""), background: T.card, color: rv ? T.ink900 : T.ink500 }}>{rv ? shortV(rv) : (can ? "＋" : "—")}</button>
              : <span title={c.turb ? "Pas de référence turbine par gamme" : undefined} style={{ ...cellStyle(""), background: "transparent", color: T.ink500 }}>—</span>}</td>; }))}
        </tr>}{padTop > 0 && <tr aria-hidden="true" style={{ height: padTop }}><td colSpan={nCols + 1} style={{ padding: 0, border: "none" }} /></tr>}{rowsEl}{padBot > 0 && <tr aria-hidden="true" style={{ height: padBot }}><td colSpan={nCols + 1} style={{ padding: 0, border: "none" }} /></tr>}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZ.sm }}>Aucun PJ dans ce filtre</p>}
    </div>
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", fontSize: FZ.xs, color: T.ink500 }}>
      {[["diff", "à modifier (la case montre le prévu)"], ["own", "prévu différent de la référence (cerclé)"], ["undef", "à définir"], ["na", "N/A (sans objet)"], ["wait", "turbine : prévu, pas encore monté (pointillé)"]].map(([k, l]) => <span key={k} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><i aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: cellBg(k), boxShadow: k === "own" ? "inset 0 0 0 1.5px " + T.info600 : "inset 0 0 0 1px " + T.line, ...(k === "wait" ? { outline: "1px dashed " + T.ink500, outlineOffset: -2 } : null) }} />{l}</span>)}
      <span>conforme : teinte de la famille</span>
      <span>Clic sur une famille : la replier ou la déplier · clic sur une case : {edit ? "prévu et monté" : "le détail (lecture seule)"}{gk ? " · ligne « Référence " + gk + " » : référence de la gamme" : " · choisissez une gamme pour régler sa référence"}</span></div>
    {pop && (pop.ref ? <CellPop at={pop.at} title={pop.c.l} sub={"Référence de la gamme " + gk} value={refVal(pop.c)} opts={pop.c.opts} onPick={v => pickRef(pop.c, v)} onClose={closePop} />
      : pop.c.info ? <InfoPop at={pop.at} x={pop.x} c={pop.c} v={pop.x.cells[pop.c.k].v} onOpen={onOpen ? () => { setPop(null); onOpen(pop.x.r.pj); } : null} onClose={closePop} />
      : <MachinePop key={pop.x.r.pj + pop.c.k} at={pop.at} x={pop.x} c={pop.c} st={pop.x.cells[pop.c.k].st} seen={seenOf(pop.c)} prop={PUMP_IDS.has(pop.c.el) || PUMP_IDS.has(pop.c.comp) ? pumpProposals(doc, pop.x.r.gamme).map(p => p.v) : null} sibs={sibsOf(pop.x, pop.c)} prodDoc={prodDoc} ro={!edit} onOff={edit && !pop.c.sup ? () => offRef.current(pop.x, pop.c) : null} /* v671 : roue, injecteur, bouchages réglables ici (prévu de Turbines) */ onOpen={onOpen ? () => { setPop(null); onOpen(pop.x.r.pj); } : null}
        onNeed={(v, o) => pickNeed(pop.x, pop.c, v, o)} onUndef={pop.c.turb ? null : o => pickUndef(pop.x, pop.c, o)} onAct={(v, o) => pickAct(pop.x, pop.c, v, pop.x.cells[pop.c.k].st.need, o)} onClose={closePop} />)}
  </div>;
}
