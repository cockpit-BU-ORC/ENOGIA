// v408 (maquette maquettes-design/v410-passeport-pages.html validée : « Go, code-la » ; « c'est ça que je voulais : le défilement de gauche
// à droite ») : le passeport se feuillette comme un livre. Couverture, puis une page par phase ; on tourne les pages de gauche à droite au doigt
// ou à la souris (la page suit le geste, pivote sur sa reliure, l'élan décide, une page par geste, résistance aux deux bouts), au pavé tactile,
// avec ‹ › ou ← →. Une page longue défile vers le bas à l'intérieur. Lignes groupées : un appui ouvre une feuille par le bas (choix à toucher,
// on la tire vers le bas pour fermer). La fiche de lancement de fab (page 5) et le RAI (avec ses photos et ses valeurs pré-remplies par Achats,
// Turbines et la fiche du CdP) sont des feuillets qui s'ouvrent depuis leur page.
import { MesDocs, MES_DOCS, mesDocState } from "./MesDocs"; // v535
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PjDialogCtx } from "../pjDialogCtx";
import { approsByPj } from "../prodOrcAppros"; // v678 : appros longs de la caisse (fiche de lancement de fab en tuiles)
import { setNavBack, reopenPass, takePassPage, keepPassPj, forgetPassPj } from "../navBack"; // v671 ; v844 : page demandée à l'ouverture
import { createPortal } from "react-dom";
import { T } from "../theme";
import { dateWords } from "../dateWords";
import { getPjMeta, chefsOf, orcChefsOf, plannedSnOf, ETAT_META, CountryFlag, isEpc } from "../pjMeta";
import { LeadChip } from "./leadChips";
import { Pill, notify, NavIcon, Segmented } from "./SharedUI";
import { ActionDock } from "./ActionDock"; // v812
import { MoreMenu } from "./MoreMenu"; // v838 : PDF dans ⋯ au téléphone
import { isPhone } from "../useIsPhone";
import { btn, inkOn } from "../theme";
import { AF } from "../autoFocusOk";
import { contractDatesOf, livrPrevueOf } from "../penalties";
import { useProdModel } from "../prodModel";
import { turbineOf, achatsOf } from "../pjDossier";
import { testsLive, savLive } from "../passportLive";
import { achatScopes, turbLive, gammeKey, stdOf, elementsOf, passportRows, liveRows, FAMILY_ICON, FAMILY_COLOR, setReal, rowOf } from "../passport";
import { fxPlay, validated, useFxOnChange } from "../validateFx"; // v653 ; v672 : clôture d'une étape
import { machineColumns, liveOfPj, linksOf, linkPlan, needWrites, saveNeedWrites, addedOf, addElement, setOff, familiesOf } from "../passportConfigs";
import { siblingsOf } from "../penalties";
import { raiVerdict, raiSections, raiSection } from "../rai";
import { safeImgUrl } from "../photos";
import { RaiView } from "./RaiView";
import { PhotosView } from "./PhotosView"; // v843 : l'album photo, page du passeport (sorti de la RAI)
import { dossierHtml } from "../dossierMachine";
import { Src, History } from "./PassportFull";
import { useTurbRefs, useInjHoles } from "../turbRefs";
import { turbCfgOf, turbPlanMount, turbPmText } from "../turbCfg"; // v662, v667 : lecture seule ; v694 : prévu et monté séparés
import { LaunchBoard } from "./LaunchBoard";
import { LaunchTiles } from "./LaunchTiles";
import { ApproBoard } from "./ApproBoard"; // v688 : avancement des achats
import { approBoard } from "../approBoard"; // v681 : les tuiles directement dans l'étape 06
import { hasArmoireSup, ELEC_SUP_LABEL } from "../launchFab";
import { machineCodeOf } from "../machineCodeOf"; // v768
import { NR, ELEC_LABEL, designFieldsOf, activeComponents, elecListsOf, dimsOf, launchOf, refOf, offRef, setLaunch, launchState,
  piecesArrived, PASS_PHASES, phaseOfEtat, sortOpts, raiPrefill } from "../launchFab";
import { SizerPanel } from "./SizerPanel"; // v835
import { sizerOf, sizerRecs, sizerGaps, sizerCmp } from "../sizer"; // v835
import { PUMP_IDS, pumpProposals } from "../pumpCycle"; // v676
const BOOK_MIN = 280; // v615 : hauteur mini du livre (écran 1080p à 150 % : ~290 px sous l'en-tête)

const fd = iso => dateWords(iso, ""); // v777 : dates en mots (« 30 déc. »)
const has = v => v != null && String(v).trim() !== "";
const addD = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); if (isNaN(d)) return null; d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }; // v541
const FAB = "Fiche de lancement de fab";
const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

// une ligne de liste groupée : valeur à droite, chevron si modifiable ; l'appui réagit tout de suite
// v667 : les bouchages se lisent dans la page Turbines (unique vérité) ; la ligne ouvre Turbines
function HoleRow({ k, n, holes, known, src, srcK, note, onGo }) {
  const nRef = useFxOnChange(n, "e-fx-bump"); // v672
  return <button type="button" className="pb-row" onClick={onGo} aria-label={k + " : " + n + " sur " + holes + ". Modifier"}>
    <span className="pb-k">{k}{src && <small className="pb-src" title={"Source : " + src}><i aria-hidden="true" style={{ background: srcDot(srcK) }} />{SRC_SHORT[srcK] || src}</small>}</span>
    <span className="pb-v"><b ref={nRef} style={{ fontVariantNumeric: "tabular-nums" }}>{n} / {holes}</b> <small className="pp2-sub">{holes - n} ouverture{holes - n > 1 ? "s" : ""}{known ? "" : " · ouvertures de l'injecteur inconnues (Production turbines)"}</small>{note && <small className="pp2-sub" style={{ display: "block", fontWeight: 400 }}>{note}</small>}</span>
    <span className="pb-chev" aria-hidden="true">›</span>
  </button>;
}
function Row({ k, v, src, srcK, bad, warn, note, onEdit, onGo }) {
  const act = onEdit || onGo, vRef = useFxOnChange(String(v == null ? "" : v), "e-fx-bump"); // v672 : nouvelle info = la valeur rebondit
  return <button type="button" className="pb-row" data-ro={act ? undefined : "1"} onClick={act || undefined} tabIndex={act ? 0 : -1}
    aria-label={k + " : " + (has(v) ? v : "à renseigner") + (onEdit ? ". Modifier" : onGo ? ". Ouvrir" : "")}>
    <span className="pb-k">{k}{src && <small className="pb-src" title={"Source : " + src}><i aria-hidden="true" style={{ background: srcDot(srcK) }} />{SRC_SHORT[srcK] || src}</small>}</span>
    <span ref={vRef} className="pb-v" data-empty={has(v) ? undefined : "1"} style={bad ? { color: T.red600 } : undefined}>{has(v) ? v : (onEdit ? "À renseigner" : "—")}{note && <small className="pp2-sub" style={{ display: "block", fontWeight: 400 }}>{note}</small>}{warn && <small className="pp2-warn">{warn}</small>}</span>
    <span className="pb-chev" aria-hidden="true">{act ? "›" : ""}</span>
  </button>;
}
function Group({ children }) { return <div className="pb-group">{children}</div>; }
// v633 (maquette v632, P1) : fiche de contrôle de la configuration machine — barre conforme / à modifier / à définir, filtre, et pour
// chaque élément « Installé → Nécessaire » avec sa source ; actions : « Pas le bon composant » (petit bouton), « Modification faite », « Changer »
const CK_SRC = { cfg: "configuration voulue", fab: "fiche de lancement de fab", ref: "référence de la gamme", live: "repris d'une autre page" };
// v633 (maquette v633, piste P2 validée : « on ne peut rien réduire, gagner de la place avec des tuiles ; marquer le composant installé et
// le composant de réf qui doit être installé ») : une tuile par élément, deux lignes cliquables — « Réf. » (le composant qui doit être
// installé) et « Installé » (ce qui est monté) ; coche quand c'est conforme, « Modification faite » sur une tuile à modifier.
const NEED_ONLY = new Set(["elec", "soft"]); // électrique et logiciel : la valeur choisie suffit, rien à marquer comme installé
function ConfigTile({ m, fc, canEdit, onWrong, onNeed, onDone, onOff, sz }) {
  const s = m.x.st, only = NEED_ONLY.has(m.c.fid), k = only && s.state === "diff" ? "ok" : s.state, ttl = s.actSet && k === "diff" ? "signalé" + (s.actBy ? " par " + s.actBy : "") + (s.actAt ? " le " + new Date(s.actAt).toLocaleDateString("fr-FR") : "") : s.needSrc ? CK_SRC[s.needSrc] : "pas encore défini";
  const line = { all: "unset", position: "relative", boxSizing: "border-box", display: "grid", gridTemplateColumns: "48px minmax(0,1fr) auto", alignItems: "center", gap: 6, minHeight: 26, padding: "2px 6px", margin: "0 -6px", borderRadius: 8, cursor: canEdit ? "pointer" : "default" };
  const val = col => ({ fontFamily: T.fontDisplay, fontSize: 14, fontWeight: 600, color: col, lineHeight: 1.2, overflowWrap: "anywhere" }); // valeur écrite en entier (deux lignes au besoin)
  const lab = { fontSize: 12, fontWeight: 500, color: T.ink500 };
  const actCol = k === "diff" ? T.amber600 : k === "ok" ? T.emerald600 : T.ink500;
  // v694 (demandé : « du mal à comprendre quand c'est une réf et quand c'est installé ») : « Prévu » (ce qui doit être monté sur CETTE machine,
  // ex-« Réf. ») et « Monté » ; la référence de la gamme n'est rappelée que si le prévu en diffère
  const rowNeed = <><span style={lab}>Prévu</span><span style={val(T.ink900)}>{s.need || "—"}</span><span style={{ fontSize: 12, color: T.ink500 }}>{s.own ? "≠ réf." : s.need && s.ref ? "= réf." : ""}</span></>;
  const rowAct = <><span style={lab}>Monté</span><span style={val(s.wait ? T.ink500 : actCol)}>{k === "undef" ? "—" : s.wait ? "pas encore" : s.act}</span><span style={{ display: "inline-flex", color: actCol }}>{k === "ok" && !s.wait ? <NavIcon name="check" size={14} /> : null}</span></>;
  return <div title={m.c.l + " · " + ttl} style={{ borderRadius: 14, padding: "8px 12px 8px 14px", background: T.surface, boxShadow: "inset 3px 0 0 " + (k === "diff" ? T.amber500 : fc) + (k === "diff" ? ", inset 0 0 0 1px " + T.amber500 : ""), display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
    <span style={{ display: "flex", gap: 6, alignItems: "baseline", marginBottom: 2, minWidth: 0 }}><span style={{ flex: 1, fontSize: 12, fontWeight: 500, color: T.ink700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.c.l}</span>
      {k !== "ok" && <span style={{ fontSize: 12, fontWeight: 600, color: k === "diff" ? T.amber600 : T.ink500, whiteSpace: "nowrap" }}>{k === "diff" ? "à modifier" : "à définir"}</span>}
      {onOff && <button type="button" onClick={() => onOff(m)} aria-label={"Retirer " + m.c.l + " de cette machine"} title="Cet élément n'existe pas sur cette machine" style={{ all: "unset", position: "relative", cursor: "pointer", fontSize: 12, color: T.ink500, padding: "0 2px", minHeight: 24, display: "inline-flex", alignItems: "center" }}>Retirer</button>}</span>
    {canEdit ? <button type="button" className="e-hov" onClick={onNeed(m)} aria-label={m.c.l + " · prévu : " + (s.need || "à définir") + " · changer"} title={"Prévu : ce qui doit être monté sur cette machine" + (s.ref ? " (référence de la gamme : " + s.ref + ")" : "") + " · changer"} style={line}>{rowNeed}</button> : <div style={line}>{rowNeed}</div>}
    {only ? null : canEdit ? <button type="button" className="e-hov" onClick={onWrong(m)} aria-label={m.c.l + " · monté : " + (k === "undef" ? "à définir" : s.act) + " · signaler un autre composant"} title={s.actSet ? "Monté : signalé " + (s.actSrc ? "par " + s.actSrc : "") : "Monté = le prévu tant que personne ne signale autre chose · signaler le composant réellement monté"} style={line}>{rowAct}</button> : <div style={line}>{rowAct}</div>}
    {sz && sz.rec && (() => { const c = sizerCmp(sz.rec, s.need); return <div style={line} title={"Recommandé par le sizer, indice " + (sz.idx || "?") + " (Design)"}><span style={lab}>Sizer{sz.idx ? " " + sz.idx : ""}</span><span style={val(T.ink700)}>{sz.rec}</span><span style={{ fontSize: 12, color: c === "diff" ? T.red600 : T.ink500, whiteSpace: "nowrap" }}>{c === "diff" ? "≠ prévu" : c === "same" ? "= prévu" : ""}</span></div>; })()}{/* v835 : ce que recommande le sizer, sans rien changer au prévu */}
    {canEdit && k === "diff" && <button type="button" onClick={() => onDone(m)} style={{ ...btn("pri", "sm"), alignSelf: "flex-start", marginTop: 4 }}>Modification faite</button>}
  </div>;
}
// v695 : ajouter un composant à la configuration de cette machine (nom libre ou déjà ajouté ailleurs), remettre un élément retiré
function AddElement({ extra, canEdit }) {
  const [open, setOpen] = useState(false), [l, setL] = useState(""), [f, setF] = useState("comp");
  const go = async (label, fam) => { const t = String(label || "").trim(); if (!t) return; await extra.onAdd(t, fam || f); setL(""); setOpen(false); };
  if (!canEdit) return extra.offList.length ? <p className="pp2-sub" style={{ margin: 0 }}>Retirés de cette machine : {extra.offList.map(x => x.l).join(", ")}</p> : null;
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, background: T.surface, borderRadius: 14, padding: "10px 14px" }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {!open && <button type="button" onClick={() => setOpen(true)} style={btn("sec", "sm")}>＋ Ajouter un composant</button>}
      {extra.offList.length > 0 && <span style={{ fontSize: 12, color: T.ink500, display: "inline-flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>Retirés de cette machine :{extra.offList.map(x => <button key={x.id} type="button" onClick={() => extra.onBack(x)} title="Le remettre sur cette machine" style={{ ...btn("ghost", "sm"), minHeight: 24, fontSize: 12 }}>{x.l} · remettre</button>)}</span>}</div>
    {open && <div role="group" aria-label="Ajouter un composant" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {extra.known.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}><span style={{ fontSize: 12, color: T.ink500 }}>Déjà ajoutés sur d'autres machines :</span>
        {extra.known.map(a => <button key={a.id} type="button" onClick={() => go(a.l, a.f)} style={{ ...btn("sec", "sm"), minHeight: 28 }}>{a.l}</button>)}</div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input autoFocus={AF} className="pp2-in" value={l} onChange={e => setL(e.target.value)} onKeyDown={e => { if (e.key === "Enter") go(l); if (e.key === "Escape") setOpen(false); }} placeholder="Nom du composant (ex. Pompe de relevage)" aria-label="Nom du composant à ajouter" maxLength={60} style={{ flex: "1 1 220px", minHeight: 36 }} />
        <select className="pp2-in" value={f} onChange={e => setF(e.target.value)} aria-label="Catégorie du composant" style={{ minHeight: 36 }}>{extra.fams.map(x => <option key={x.id} value={x.id}>{x.l}</option>)}</select>
        <button type="button" onClick={() => go(l)} disabled={!l.trim()} title={l.trim() ? undefined : "Tapez le nom du composant"} style={btn("pri", "sm")}>Ajouter</button>
        <button type="button" onClick={() => setOpen(false)} style={btn("ghost", "sm")}>Fermer</button></div>
      <span className="pp2-sub">Le composant devient une colonne de Configurations du Parc Machines, grisée pour les machines qui ne l'ont pas</span></div>}
  </div>;
}
function ConfigCheck({ mVals, canEdit, onWrong, onNeed, onDone, counts, sibs, onLink, extra, sz }) {
  // v653 : une famille qui devient entièrement conforme s'illumine (n° 4)
  const famEl = useRef({}), famPrev = useRef(null);
  useEffect(() => { const ids = [...new Set(mVals.map(m => m.c.fid))], now = Object.fromEntries(ids.map(f => [f, mVals.filter(m => m.c.fid === f).every(m => m.x.st.state === "ok")])), P = famPrev.current; famPrev.current = now;
    if (P) ids.forEach(f => { if (now[f] && P[f] === false) fxPlay(famEl.current[f], "e-fx-glowcard"); }); }); // v632 : deux lignes par élément ; v633 : en tuiles (P2) ; v642 : machines liées
  const todo = counts.diff + counts.undef, [f, setF] = useState(todo ? "todo" : "all"), tot = mVals.length || 1;
  const show = m => f === "all" || (f === "todo" ? m.x.st.state !== "ok" : m.x.st.state === "ok");
  const fams = []; mVals.forEach(m => { if (!fams.some(f => f[0] === m.c.fid)) fams.push([m.c.fid, m.c.fam, m.c.ficon, m.c.fcolor]); }); // v644 : icône et couleur de la catégorie // familles dans l'ordre des colonnes (avec Composants et Logiciel)
  const S = sibs || [], nL = S.filter(x => x.linked).length;
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    {S.length > 0 && <div role="group" aria-label="Machines du projet avec la même configuration" style={{ background: T.surface, borderRadius: 14, padding: "10px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
      <b style={{ fontSize: 13, fontWeight: 600 }}>Même configuration que {nL ? "· " + nL + " machine" + (nL > 1 ? "s" : "") + " liée" + (nL > 1 ? "s" : "") : ""}</b>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px" }}>{S.map(x => <label key={x.pj} style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 28, fontSize: 13, cursor: canEdit ? "pointer" : "default" }}>
        <input type="checkbox" checked={x.linked} disabled={!canEdit} title={canEdit ? undefined : "Lecture seule : le chef de projet du PJ ou un admin lie les machines"} onChange={() => onLink(x.pj, !x.linked)} style={{ width: 18, height: 18, margin: 0 }} />
        <span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.pj}</span></label>)}</div>
      <span className="pp2-sub">Les machines cochées partagent la configuration : en cochant, elles reprennent la configuration voulue de celle-ci ; ensuite, un choix fait ici s'applique aussi à elles.</span>
    </div>}
    <div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden", background: T.surface }} role="img" aria-label={counts.ok + " conformes, " + counts.diff + " à modifier, " + counts.undef + " à définir"}>
      <i style={{ width: counts.ok / tot * 100 + "%", background: T.emerald600 }} /><i style={{ width: counts.diff / tot * 100 + "%", background: T.amber500 }} /><i style={{ width: counts.undef / tot * 100 + "%", background: T.panelDim }} /></div>
    <Segmented label="Filtre de la configuration" value={f} onChange={setF} options={[["todo", "À faire · " + todo], ["ok", "Conformes · " + counts.ok], ["all", "Tout · " + mVals.length]]} />{/* v777 : Segmented commun */}
    {f === "todo" && !todo && <p className="pp2-sub" style={{ margin: 0 }}>Rien à faire : la machine est conforme à sa configuration</p>}
    {fams.map(([fid, fam, fic, fcol]) => { const L = mVals.filter(m => m.c.fid === fid), V = L.filter(show); if (!V.length) return null; const nOk = L.filter(m => m.x.st.state === "ok").length, ic = fic || FAMILY_ICON[fid], fc = fcol || FAMILY_COLOR[fid] || T.ink500;
      return <div key={fid} ref={el => { famEl.current[fid] = el; }} className="enogia-fade-in" style={{ borderRadius: 14 }}><h4 className="pb-h4" style={{ display: "flex", gap: 10, alignItems: "center" }}>{ic && <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: 26, height: 26, borderRadius: 8, background: fc, color: inkOn(fc) }}><NavIcon name={ic} size={16} /></span>}{fam}<small className="pp2-sub" style={{ fontWeight: 400 }}>{nOk} / {L.length} conformes</small></h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 8, marginTop: 6 }}>{V.map(m => <ConfigTile key={m.c.k} m={m} fc={fc} canEdit={canEdit} onWrong={onWrong} onNeed={onNeed} onDone={onDone} onOff={canEdit && extra && !m.c.sup ? extra.onOff : null} sz={sz && sz.recs[m.c.el] ? { rec: sz.recs[m.c.el], idx: sz.idx } : null} />)}</div></div>; })}
    {extra && <AddElement extra={extra} canEdit={canEdit} />}
    <p className="pp2-sub" style={{ margin: "4px 0 0" }}>Prévu = ce qui doit être monté sur cette machine (configuration voulue, fiche de lancement de fab, sinon référence de la gamme) · Monté = ce qui y est réellement, égal au prévu tant que personne ne signale autre chose · Référence de chaque gamme : Passeport ORC › Configurations</p>
  </div>;
}
// v545 (« limiter les noms des labels pour savoir d'où vient l'info ; quand c'est trop gros on a l'impression que l'info est manquante ») :
// la source = un point de couleur et un mot (Fiche projet, Planning…) en petit gris ; le détail reste en infobulle
const SRC_SHORT = { fp: "Fiche projet", plan: "Planning", tur: "Turbines", ach: "Achats", fl: "Fab", cdp: "CdP", ts: "Tests", sav: "SAV" };
const srcDot = k => ({ fp: T.amber500, fl: T.emerald600, ach: T.info600, tur: T.violet600, ts: T.info500, sav: T.ink500, cdp: T.ink500, plan: T.ink300 })[k] || T.ink300;
// v545 (« les pages paraissent vides ; une image pour faire le lien, ex. tension : un éclair — pas un truc enfantin ») : pictogramme au trait
// selon le champ, dans la fenêtre de saisie et en tête des pages
const PICTO = { volt: "M13 2 4 14h7l-1 8 9-12h-7l1-8z", freq: "M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0", neutre: "M12 3v6M8 9h8M9 13h6M10.5 17h3", turb: "M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 3a9 9 0 0 1 8 5M21 12a9 9 0 0 1-5 8M12 21a9 9 0 0 1-8-5M3 12a9 9 0 0 1 5-8",
  comp: "M4 7h16v10H4zM8 7V4h8v3M9 12h6", soft: "M4 5h16v11H4zM9 20h6M12 16v4", dim: "M3 17 17 3M3 17h5M3 17v-5M17 3h-5M17 3v5", gen: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5" };
const pictoOf = t => { const x = String(t || "").toLowerCase(); return /tension|volt/.test(x) ? "volt" : /fréq|freq|hz/.test(x) ? "freq" : /neutre|terre|régime/.test(x) ? "neutre" : /roue|injecteur|turbine|bouch/.test(x) ? "turb" : /software|logiciel|version/.test(x) ? "soft" : /dimension|poids/.test(x) ? "dim" : x ? "comp" : "gen"; };
export function Picto({ k, size = 22 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PICTO[k] || PICTO.gen} /></svg>; }

// v545 (« quand je clique sur un bouton genre Tension, l'overlay est au-dessus du panneau de gauche : favoriser les pop-up centrales ») :
// fenêtre centrée sur un fond voilé, rendue dans <body> (portail), avec le pictogramme du champ ; Échap ou clic à côté pour fermer
function Sheet({ s, onClose, vars }) {
  const [t, setT] = useState(s.value && s.value !== NR ? s.value : "");
  const pick = v => { s.onPick(v); onClose(); };
  const P = s.prop || [], pv = new Set(P.map(p => p.v)); // v676 : propositions du récapitulatif BE (pompe cycle), en tête
  const opts = sortOpts([...(s.opts || []), ...(s.refV ? [s.refV] : [])]).filter(o => !pv.has(o)); // v415 : par grandeur puis alphabet
  return createPortal(<div className="pp2 pb pb-veil2" style={vars} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="pb-sheet2 enogia-modal-pop" role="dialog" aria-modal="true" aria-labelledby="pb-sh-t" onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}><span className="pb-picto"><Picto k={pictoOf(s.title)} size={24} /></span>
        <div style={{ flex: 1, minWidth: 0 }}><h4 id="pb-sh-t">{s.title}</h4>{s.sub && <div className="pp2-sub">{s.sub}</div>}</div>
        <button type="button" onClick={onClose} aria-label="Fermer" className="pb-x">×</button></div>
      {P.length > 0 && <><div className="pp2-sub" style={{ margin: "0 0 6px" }}>Proposées par le récapitulatif BE des pompes cycle</div>
        <div className="pb-opts" role="group" aria-label={s.title + " : propositions"} style={{ marginBottom: 10 }}>
        {P.map((p, i) => <button key={p.v} type="button" className="pb-opt" aria-pressed={s.value === p.v} autoFocus={i === 0 ? AF : undefined} onClick={() => pick(s.value === p.v ? "" : p.v)}>
          <span style={{ whiteSpace: "normal" }}>{p.v}{p.v === s.refV && <small> référence de la gamme</small>}<small style={{ display: "block" }}>{p.d}</small></span><span className="pb-ck" aria-hidden="true">✓</span></button>)}</div></>}
      {opts.length ? <div className="pb-opts" role="group" aria-label={s.title}>
        {opts.map((o, i) => <button key={o} type="button" className="pb-opt" aria-pressed={s.value === o} autoFocus={i === 0 && !P.length ? AF : undefined} onClick={() => pick(s.value === o ? "" : o)}>
          <span>{o}{o === s.refV && <small> référence de la gamme</small>}</span><span className="pb-ck" aria-hidden="true">✓</span></button>)}
        {s.nr && <button type="button" className="pb-opt" aria-pressed={s.value === NR} onClick={() => pick(s.value === NR ? "" : NR)}><span>N/A</span><span className="pb-ck" aria-hidden="true">✓</span></button>}
      </div> : null}
      {(s.free || !opts.length) && <div style={{ display: "flex", gap: 8, marginTop: opts.length ? 10 : 0 }}>
        <input className="pp2-in" style={{ flex: 1, minHeight: 44 }} autoFocus={opts.length ? undefined : AF} value={t} placeholder={opts.length ? "Autre valeur" : "Valeur"} aria-label={s.title} onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === "Enter") pick(t.trim()); }} />
        <button type="button" className="pb-opt" style={{ width: "auto" }} onClick={() => pick(t.trim())}>Enregistrer</button></div>}
    </div>
  </div>, document.body);
}

// feuillet qui s'ouvre (fiche de lancement de fab, RAI) : prend toute la place du livre, « ‹ Passeport » le referme
// v410 (demandé : « quand j'ouvre un doc comme la fiche de lancement de fab, ça doit m'ouvrir sur la première page et je dois voir que
// c'est un pop-up ») : fenêtre centrée sur un fond voilé (aria-modal, rendue dans <body>), ×, Échap ou clic à côté pour fermer ;
// les rubriques se lisent comme des pages : « 1 / 8 », rubrique précédente / suivante en bas.
function Insert({ title, badge, onClose, tabs, tab, setTab, children, vars }) {
  const i = tabs ? Math.max(0, tabs.findIndex(t => t[0] === tab)) : 0, body = useRef(null);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [tab]);
  return createPortal(<div className="pb-pop-bg" role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, ...vars }}
    onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
    <div className="pp2 pb-pop">
      <div className="pb-ih"><b className="pb-pop-t">{title}</b>{badge}<span style={{ flex: 1 }} />{tabs && <span className="pb-pg">{i + 1} / {tabs.length}</span>}
        <button type="button" className="pb-x" onClick={onClose} aria-label="Fermer" autoFocus={AF}><NavIcon name="close" size={18} /></button></div>
      {tabs && <nav className="pb-itabs" aria-label="Rubriques">{tabs.map(([k, l], j) => <button key={k} type="button" className="pb-itab" aria-current={tab === k ? "true" : undefined} onClick={() => setTab(k)}><small>{j + 1}</small>{l}</button>)}</nav>}
      <div className="pb-ibody" ref={body}>{children}</div>
      {tabs && <div className="pb-ifoot">
        <button type="button" className="pb-chip" disabled={i === 0} onClick={() => setTab(tabs[i - 1][0])}>‹ {i > 0 ? tabs[i - 1][1] : ""}</button><span style={{ flex: 1 }} />
        {i < tabs.length - 1 ? <button type="button" className="pb-chip" data-pri="1" onClick={() => setTab(tabs[i + 1][0])}>{tabs[i + 1][1]} ›</button> : <button type="button" className="pb-chip" data-pri="1" onClick={onClose}>Terminer</button>}</div>}
    </div>
  </div>, document.body);
}

// v413 : pages d'une machine sortie avant l'ordo (pas d'achats, de fiche de lancement de fab, de tests, de RAI ni de départ)
// v704 (demandé : « dans les passeports il manque la configuration machine pour les anciens projets du parc SAV ») : la page
// Configuration machine (design compris, V677) remplace l'ancienne page Design pour les machines sorties avant l'ordo
const LEGACY_PAGES = ["dossier", "album", "arr", "config", "fab", "sav", "hist"];
export function PassportBook({ r, data, doc, api, canEdit, authorName, prodDoc, achatsDoc, testsDoc, savDoc, certifs, picker }) {
  const DESIGN_FIELDS = designFieldsOf(doc); // v809 : liste Design réglable (Réglages du passeport)
  const meta = getPjMeta(r.pj, r), gk = gammeKey(doc, r.gamme), pj = r.pj;
  const chefs = [...new Set([...chefsOf(meta), ...orcChefsOf(meta)])].filter(c => c && c !== "—");
  const me = String(authorName || "").trim().toLowerCase(), canL = !!(canEdit || (!!me && chefs.some(c => String(c).trim().toLowerCase() === me)));
  // v518 (« bien faire les liens dans le passport entre toutes les pages ; un bouton doit m'ouvrir la page originelle en pop-up »)
  const pjCtx = useContext(PjDialogCtx);
  const POP_L = { table: "Planning", fiche: "Fiche projet", achats: "Achats / Appro", turbines: "Turbines", tests: "Tests", rai: "RAI (page Tests)", sav: "SAV / MES", cashin: "Cash in" };
  const openTest = step => () => { if (pjCtx && pjCtx.openPop) pjCtx.openPop("tests", pj, step); else notify("Dans le site, la fiche de tests du " + pj + " s'ouvre ici, sur la " + (step === "debug" ? "checklist de debug" : "signature du PV"), "info"); }; // v677
  const pop = v => () => { if (pjCtx && pjCtx.openPop) pjCtx.openPop(v, pj); else notify("Dans le site, « " + POP_L[v] + " » s'ouvre ici en pop-up, sur le " + pj, "info"); };
  const popLinks = list => <div className="pb-links" role="group" aria-label="Pages liées">{list.map(v => <button key={v} type="button" className="pb-link" onClick={pop(v)}>{POP_L[v]}<span aria-hidden="true">↗</span></button>)}</div>;
  const ro = useCallback(() => notify("Lecture seule : le passeport se remplit par le chef de projet du PJ ou un admin", "info"), []);
  // v623 : configuration machine par familles (valeurs : réel, sinon voulu, sinon fiche de lancement de fab, sinon référence de la gamme)
  // v633 (maquette v632, piste P1 validée) : composant installé = nécessaire par défaut (bon du premier coup) ; « Pas le bon composant »
  // signale autre chose (écart à modifier), « Modification faite » le résout ; « Changer » règle le nécessaire (configuration voulue)
  // v642 : machines liées (même configuration) — un choix s'applique à tout le groupe, un seul « Annuler »
  const linked = linksOf(doc, pj), gammeOf = p => ((data || []).find(x => x && x.pj === p) || {}).gamme || r.gamme;
  const saveGroup = async (W, msg) => { const L = W.filter(([, P, P0]) => P !== P0); if (!L.length) return; let ok = true;
    for (const [p, P] of L) { if ((await api.savePass(p, P)) === false) ok = false; }
    if (!ok) { notify("La modification n'a pas été enregistrée partout", "error"); return; }
    notify(msg + (L.length > 1 ? " · " + L.length + " machines" : ""), "ok", { label: "Annuler", onClick: async () => { for (const [p, , P0] of L) await api.savePass(p, P0); } }); };
  const grpOf = () => [pj, ...linked];
  const cfgAct = async (m, v) => { if (!canL) { ro(); return; } await saveGroup(grpOf().map(p => [p, setReal(doc, p, m.c.el, v, "fab", "Passeport", authorName), ((doc.pass || {})[p]) || {}]), m.c.l + (v === m.x.st.need ? " : modification faite" : " : " + v + " monté, à modifier")); };
  // v695 : ajouter un composant à cette machine (et aux machines liées), le retirer, le remettre — avec « Annuler »
  const cfgPut = async (fn, msg) => { if (!canL) { ro(); return; } await saveGroup(grpOf().map(p => [p, fn(p), ((doc.pass || {})[p]) || {}]), msg); };
  const cfgExtra = { fams: familiesOf(doc).filter(f => f.id !== "soft"), offList: machineColumns(doc).filter(c => ((((doc.pass || {})[pj] || {}).off || {})[c.el])).map(c => ({ id: c.el, l: c.l })),
    known: addedOf(doc).filter(a => !((((doc.pass || {})[pj] || {}).add || {})[a.id])),
    onAdd: (label, fam) => cfgPut(p => addElement(doc, p, label, fam), label + " ajouté à la configuration"),
    onOff: m => cfgPut(p => setOff(doc, p, m.c.el, true), m.c.l + " retiré de la machine"),
    onBack: x => cfgPut(p => setOff(doc, p, x.id, false), x.l + " remis sur la machine") };
  const onLink = async (other, on) => { if (!canL) { ro(); return; } await saveGroup(linkPlan(doc, pj, other, on), on ? other + " a la même configuration que " + pj : other + " n'est plus lié à " + pj); };
  const sibsCfg = siblingsOf(data || [r], pj).filter(x => x.pj !== pj).map(x => ({ pj: x.pj, linked: linked.includes(x.pj) }));
  const propOf = id => (PUMP_IDS.has(id) ? pumpProposals(doc, r.gamme) : null); // v676 : pompes cycle du récapitulatif BE
  const optsOf = m => (m.c.el === "roue" && tr && tr.roue.length ? tr.roue : m.c.el === "injecteur" && tr && tr.injecteur.length ? tr.injecteur : [...(m.c.opts || []), "N/A"]); // v632 : roues et injecteurs de Production turbines (tr plus bas) ; v677 : « N/A » pour un élément sans objet
  const cfgWrong = m => () => { if (!canL) { ro(); return; } setSheet({ title: "Monté : " + m.c.l, sub: "Prévu : " + (m.x.st.need || "—") + " · choisissez ce qui est réellement monté sur la machine", value: m.x.st.state === "undef" ? "" : m.x.st.act, opts: optsOf(m), prop: propOf(m.c.el), refV: m.x.st.need, free: true, onPick: v => { if (v) cfgAct(m, v); } }); };
  const cfgNeed = m => () => { if (!canL) { ro(); return; } setSheet({ title: "Prévu : " + m.c.l, sub: "Ce qui doit être monté sur " + pj + " · " + (m.x.st.ref ? "référence " + gammeKey(doc, r.gamme) + " : " + m.x.st.ref : "pas de référence pour la gamme"), value: m.x.st.needSrc === "cfg" ? m.x.st.need : "", opts: optsOf(m), prop: propOf(m.c.el), refV: m.x.st.ref, free: true,
    // v643 : écrit dans la fiche de lancement de fab quand l'élément y figure (tout se parle), sinon dans la configuration voulue
    onPick: async v => { const nv = v === m.x.st.ref && !m.c.fabPath ? "" : v; await saveNeedWrites(grpOf().map(p => ({ pj: p, ...needWrites(doc, p, gammeOf(p), m.c, nv, authorName, m.x.st.ref) })), m.c.l + " prévu : " + (v || "référence de la gamme"), api, notify); } }); };
  const L = launchOf(doc, pj), Lr = useRef(L); useEffect(() => { Lr.current = L; }, [L]);
  const saveL = async (path, v, whole, anyone) => {
    if (!canL && !anyone) { ro(); return; }
    const prev = Lr.current, next = whole ? whole(prev) : setLaunch(prev, path, v, authorName); Lr.current = next;
    const ok = await api.saveLaunch(pj, next); if (ok === false) { notify("La modification n'a pas été enregistrée", "error"); return; }
  };
  const prodM = useProdModel(!!prodDoc);
  const safe = (fn, d, what) => { try { return fn() || d; } catch (e) { console.warn("Passeport : " + what + " ignoré(s)", e); return d; } };
  const turb = useMemo(() => safe(() => (prodDoc && prodM ? turbineOf(prodDoc, data || [r], pj, x => getPjMeta(x.pj, x), prodM.buildNeeds) : null), null, "turbines"), [prodDoc, prodM, data, r]); // eslint-disable-line react-hooks/exhaustive-deps -- getPjMeta et safe sont stables
  const tests = useMemo(() => safe(() => testsLive(testsDoc, pj, r.gamme), {}, "tests"), [testsDoc, pj, r.gamme]);
  const sav = useMemo(() => safe(() => savLive(savDoc, pj), {}, "SAV"), [savDoc, pj]);
  const scopes = useMemo(() => safe(() => achatScopes(achatsDoc, pj), {}, "achats"), [achatsDoc, pj]);
  const achats = useMemo(() => safe(() => achatsOf(achatsDoc, pj), null, "achats"), [achatsDoc, pj]);
  const orcAppros = useMemo(() => safe(() => approsByPj(achatsDoc), {}, "achats"), [achatsDoc]); // v678 : appros longs de la caisse atelier
  const ready = useMemo(() => safe(() => piecesArrived(achatsDoc, pj), null, "achats"), [achatsDoc, pj]);
  // v688 : barre, gros composants (éléments achetés de la configuration machine, reconnus par leur nom ou leur valeur prévue), familles, commandes
  const apB = useMemo(() => safe(() => approBoard(achatsDoc, pj, elementsOf(doc), el => rowOf(doc, pj, r.gamme, el).planned), null, "achats"), [achatsDoc, pj, doc, r.gamme]);
  const comps = activeComponents(doc);
  // v641 : configuration machine = aussi ce que le reste du passeport sait (Turbines, SAV, Achats), comme le tableau du parc
  const liveCfg = useMemo(() => safe(() => liveOfPj({ turb, sav, scopes, doc }), {}, "configuration"), [turb, sav, scopes, doc]);
  const supOn = hasArmoireSup(launchOf(doc, pj), !r.legacy && isEpc(meta)); // v643 : armoire supplémentaire (EPC)
  const mVals = machineColumns(doc).map(c => ({ c, x: c.get(launchOf(doc, pj) || {}, { gk: gammeKey(doc, r.gamme), std: stdOf(doc, r.gamme), doc, pj, live: liveCfg, sup: supOn }) })).filter(m => !(m.x.st && m.x.st.state === "na"));
  const cfgEls = new Set(mVals.map(m => m.c.el)); // v677 : éléments déjà dans la configuration machine (CEM, V2V…)
  const cfgOk = mVals.filter(m => m.x.st && m.x.st.state === "ok").length, cfgOff = mVals.filter(m => m.x.st && m.x.st.state === "diff").length, cfgUndef = mVals.length - cfgOk - cfgOff;
  // v835 : sizer du PJ (Design) et ses écarts avec le prévu
  const szS = sizerOf(doc, pj), szV = szS ? szS.cur.v : null, szNeed = el => { const m = mVals.find(x => x.c.el === el); return m && m.x.st ? m.x.st.need : ""; };
  const szGaps = szV ? sizerGaps(szV, szNeed) : [], szCk = szV ? { recs: sizerRecs(szV), idx: szS.cur.idx } : null;
  const P0 = ((doc.pass || {})[pj]) || {}, liveReal = { ...safe(() => turbLive(turb), {}, "turbines"), ...tests, ...sav };
  const rows = liveRows(passportRows(doc, pj, r.gamme), { real: liveReal, scopes });
  // RAI pré-rempli : Achats (référence · PO), fiche de lancement de fab du CdP, puis Turbines / tests / SAV, puis ce qui a été saisi à la main
  const P = { ...P0, real: { ...safe(() => raiPrefill(L, comps, rows), {}, "pré-remplissage"), ...liveReal, ...(P0.real || {}) } };
  const R = ((doc.rai || {})[pj]) || null, rv = raiVerdict(R, r.gamme), photos = ((doc.photos || {})[pj]) || [];
  const design = L.design || {}, elec = L.elec || {}, cv = L.comps || {}, inj = L.inj || {}, std = stdOf(doc, r.gamme), dims = dimsOf(doc, gk), lists = elecListsOf(doc), st = launchState(L);
  const tr = useTurbRefs(pj, r.gamme, inj, prodDoc); // v619 : roues et injecteurs du stock de Production turbines
  const certifTxt = (Array.isArray(meta.certifs) ? meta.certifs : []).map(id => ((certifs || []).find(c => c.id === id) || {}).name || "").filter(Boolean).join(", ");
  // v413 : machine sortie avant l'ordo (parc SAV) — identité lue dans le parc, pas d'infos d'ordo ni de tests
  const legacy = !!r.legacy, nom = legacy ? r.nomProjet || "" : (meta.nomProjet !== "—" ? meta.nomProjet || "" : ""), pays = legacy ? r.pays || "" : meta.pays;
  const sn = legacy ? (r.sn || []).join(", ") : meta.numSerie || ((plannedSnOf(pj) || {}).sn ? (plannedSnOf(pj) || {}).sn + " (prévu)" : "");
  const cd = contractDatesOf(meta), livr = livrPrevueOf(meta, r.depart);
  const info = { pj, gamme: r.gamme, chef: chefs.join(", "), sn, certif: certifTxt,
    delais: [r.arrivee && "arrivée " + fd(r.arrivee), r.tests && "tests " + fd(r.tests), r.depart && "départ " + fd(r.depart)].filter(Boolean).join(" · "),
    planning: [r.arrivee && "arrivée " + fd(r.arrivee), r.debutProd && "production " + fd(r.debutProd), r.tests && "tests " + fd(r.tests) + (r.testsFin ? " → " + fd(r.testsFin) : ""), r.depart && "départ " + fd(r.depart)].filter(Boolean).join(" · ") };
  const tslot = k => (turb && turb.slots.map(s => s[k]).filter(Boolean)[0]) || "";
  const tcfg = turbCfgOf(L, legacy ? {} : meta, { roue: tslot("roue"), inj: tslot("injRef"), bouches: (turb && turb.slots.map(s => s.bouches).find(b => b != null)) ?? null }); // v667 : Turbines monté › Turbines prévu › ancienne saisie
  const tpm = turbPlanMount(L, legacy ? {} : meta, { roue: tslot("roue"), inj: tslot("injRef"), bouches: (turb && turb.slots.map(s => s.bouches).find(b => b != null)) ?? null }); // v694
  const tWarn = (x, ref) => x.st === "diff" ? "monté " + x.monte + ", prévu " + x.prevu.v : offRef(x.prevu.v, ref) ? "≠ référence " + gk + " : " + ref : "";
  const hz = useInjHoles(tcfg.injecteur.v, prodDoc); // v665 : trous selon l'injecteur (Production turbines)
  const goTurb = () => { if (pjCtx && pjCtx.openPage) { setNavBack({ label: "Passeport " + pj, view: "manager", mgrTab: "serie", at: "turbines", before: () => reopenPass(pj) }); pjCtx.openPage("turbines", "orc"); } else notify("La configuration turbine se règle dans la page Turbines", "info"); }; // v667 ; v671 : « ← Retour au passeport »
  // v671 : roue, injecteur, bouchages réglés sur place (prévu de Turbines, recopié dans la fiche de lancement de fab si elle est lancée)
  const turbEdit = id => { const m = mVals.find(x => x.c.el === id); return m && canL ? cfgNeed(m) : canL ? goTurb : ro; };
  const curPh = phaseOfEtat(r.etat), curPhI = PASS_PHASES.findIndex(p => p[0] === curPh);
  // v682 (demandé : « pouvoir réduire les titres du panneau à gauche ») : panneau de gauche des étapes réduit à une ligne, mémorisé sur ce poste
  const [mini, setMini] = useState(() => { try { return localStorage.getItem("enogia_pb_aside_mini") === "1"; } catch (e) { return false; } });
  const togMini = () => setMini(m => { const n = !m; try { localStorage.setItem("enogia_pb_aside_mini", n ? "1" : "0"); } catch (e) { /* stockage indisponible */ } return n; });
  const [sheet, setSheet] = useState(null), [ins, setIns] = useState(null), [fabTab, setFabTab] = useState(null); // v520 : la fiche de lancement de fab est une page (LaunchBoard) ; v676 : une tuile ouvre la fenêtre de sa rubrique
  const edit = (title, path, opts, extra) => () => { if (!canL) { ro(); return; } const val = path.split(".").reduce((o, k) => (o || {})[k], L); setSheet({ title, sub: (extra && extra.sub) || FAB, value: val || "", opts, prop: extra && extra.prop, refV: extra && extra.refV, nr: extra && extra.nr, free: extra && extra.free, onPick: v => saveL(path, v) }); };
  // avancement des rubriques de la fiche de lancement de fab (page 5)
  const okL = L.ok || {}, txL = L.txt || {}, cnt = a => a.filter(Boolean).length, chooseC = comps.filter(c => c.kind !== "achat");
  // v681 (signalé : « je ne vois pas » les tuiles de la V678) : caisses de Production ORC, ouvertes depuis les tuiles de l'étape 06 ou de la fiche
  const onOrcCaisses = pjCtx && pjCtx.openPage ? () => { setNavBack({ label: "Passeport " + pj, view: "manager", mgrTab: "serie", at: "prodatelier", before: () => reopenPass(pj) }); pjCtx.openPage("prodatelier", "caisses"); } : null;
  const fabCards = [
    { k: "gen", l: "Informations générales", n: 1, d: cnt([L.date]), v: L.date ? "lancement le " + fd(L.date) : "date du lancement à saisir" },
    { k: "desc", l: "Description", n: 3, d: cnt([elec.neutre, elec.freq, elec.tension]), v: [elec.neutre, elec.freq, elec.tension].filter(Boolean).join(" · ") || "régime, fréquence, tension" },
    { k: "fab", l: "Données de fabrication", n: 4, d: cnt([txL.bom, design.pid, txL.mods, txL.print]), v: design.pid || "BOM, P&ID, fichiers à imprimer" },
    { k: "tur", l: "Turbine", n: 3, d: cnt([tcfg.roue.v, tcfg.injecteur.v, tcfg.bouchages.src]), v: [tcfg.roue.v, tcfg.injecteur.v, tcfg.bouchages.v + " / " + hz.holes + " bouchés"].filter(Boolean).join(" · ") },
    { k: "comp", l: "Composants", n: chooseC.length, d: cnt(chooseC.map(c => has(cv[c.id]))), v: ready ? ready.pct + " % des pièces arrivées" : "choix du CdP et commandes Achats" },
    { k: "qual", l: "Qualité et contrôles", n: 4, d: cnt(["qChassis", "qTuyau", "qPeinture", "qTank"].map(k => okL[k])), v: "châssis, tuyauterie, peinture, tank" },
    { k: "log", l: "Logistique", n: 1, d: cnt([txL.risk]), v: txL.risk ? String(txL.risk).slice(0, 60) : "risques, client" },
    { k: "val", l: "Validation", n: st.total, d: st.signed, v: st.launched ? "lancée le " + fd(st.at) : st.signed + " / " + st.total + " signatures" },
  ];
  // v677 (signalé : « tout est vert dans le pop-up mais pas derrière ») : rubrique validée dans la fiche, ou fiche lancée = complète
  const VAL_OF = { gen: "quand", desc: "quoi", fab: "comment", tur: "avec", comp: "avec", qual: "qual", log: "qui" };
  fabCards.forEach(c => { const vk = VAL_OF[c.k], v = vk && (L.valid || {})[vk]; if ((st.launched || v) && c.k !== "val" && c.d < c.n) { c.d = c.n; c.v = (v ? "validé" : "fiche lancée") + " · " + c.v; } });
  // ce qui demande une action
  const todo = [];
  if (achats && achats.retards) todo.push({ t: achats.retards + " commande" + (achats.retards > 1 ? "s" : "") + " en retard", go: "appro" });
  if (achats && achats.counts.apasser) todo.push({ t: achats.counts.apasser + " ligne" + (achats.counts.apasser > 1 ? "s" : "") + " à commander", go: "appro" });
  Object.values(tests).forEach(x => { if (x && x.bad) todo.push({ t: x.badT, go: "tests" }); });
  if (sav.ticketsOpen) todo.push({ t: sav.ticketsOpen.badT, go: "sav" });
  if (rv.blocking && !legacy) todo.push({ t: "RAI : " + rv.label, go: "rai" });
  // v672 (demandé : « pouvoir dire que les étapes sont clôturées / bonnes dans le passeport, mais pouvoir revenir mettre des données à
  // jour ; ex. les pièces des projets déjà fabriqués dont les achats ne sont pas dans l'outil ») : P.closed[page] = { by, at }
  const closed = P0.closed || {};
  const closeStep = async (k, on, el) => { if (!canL) { ro(); return; } const prev = P0, next = { ...P0, closed: { ...closed } };
    if (on) next.closed[k] = { by: authorName || "", at: new Date().toISOString() }; else delete next.closed[k];
    if ((await api.savePass(pj, next)) === false) { notify("La modification n'a pas été enregistrée", "error"); return; }
    if (on) validated({ el, word: "CLÔTURÉE" });
    notify(on ? "Étape clôturée : elle reste modifiable" : "Étape rouverte", "ok", { label: "Annuler", onClick: () => api.savePass(pj, prev) }); };
  // v692 (audit C1) : Appro / Achats n'est pas « terminée » tant qu'une commande est en retard (sauf étape clôturée à la main)
  const stOf = k => { if (closed[k] || (k === "launch" && st.launched)) return "done"; if (k === "appro" && achats && achats.retards) return "late"; const i = PASS_PHASES.findIndex(p => p[0] === (k === "config" ? "design" : k)); return i < 0 ? "" : i < curPhI ? "done" : i === curPhI ? "now" : ""; };
  // ── les pages
  const pages = [
    { k: "dossier", l: "Synthèse", node: null },
    // v843 (demandé : « l'album photo de la machine n'est pas assez visible, il doit être en dehors de la RAI ») : une page à lui, juste après la Synthèse
    { k: "album", l: "Album photo", sub: photos.length ? photos.length + " photo" + (photos.length > 1 ? "s" : "") + " · tout au long du projet" : "tout au long du projet", node: api && api.uploadPhoto
      ? <PhotosView pj={pj} list={photos} api={api} who={authorName} canEdit={canEdit} /> : <p style={{ color: T.ink700, fontSize: 14 }}>Les photos se prennent depuis le passeport de la machine</p> }, // v545 (« ne plus mettre Dossier mais un nom plus conforme à l'utilisation »)
    legacy ? { k: "arr", l: "Identité de la machine", sub: "parc SAV · avant l'ordo", node: <Group>
      <Row k="Projet" v={nom} src="SAV · parc" srcK="sav" /><Row k="Pays" v={pays} src="SAV · parc" srcK="sav" /><Row k="Ville du site" v={r.ville} src="SAV · parc" srcK="sav" />
      <Row k="Gamme" v={r.gamme} src="SAV · parc" srcK="sav" /><Row k="S/N" v={sn} src="SAV · parc" srcK="sav" /><Row k="Application" v={r.application} src="SAV · parc" srcK="sav" />
      <Row k="Contrat de maintenance" v={[r.contrat, r.contratNo, r.contratStatut].filter(Boolean).join(" · ")} src="SAV · parc" srcK="sav" /><Row k="Mise en service" v={fd(r.mes)} src="SAV · parc" srcK="sav" /></Group> }
    : { k: "arr", l: "Arrivée dans l'outil", sub: meta.contratT0 ? "contrat du " + fd(meta.contratT0) : "", node: <Group>
      <Row k="Projet" v={meta.nomProjet !== "—" ? meta.nomProjet : ""} src="fiche projet" srcK="fp" /><Row k="Pays" v={meta.pays} src="fiche projet" srcK="fp" />
      <Row k="Chef de projet" v={info.chef} src="fiche projet" srcK="fp" /><Row k="Gamme" v={r.gamme} src="planning" srcK="plan" /><Row k="S/N" v={sn} src="Passeport ORC" srcK="plan" />
      <Row k="T0 du contrat" v={fd(meta.contratT0)} src="fiche projet" srcK="fp" /><Row k="Certification" v={certifTxt} src="fiche projet" srcK="fp" />
      <Row k="Échéance contractuelle" v={fd(cd.deadline || cd.mad)} src="fiche projet" srcK="fp" /><Row k="Arrivée de la machine" v={fd(r.arrivee)} src="planning" srcK="plan" /></Group> },
    { k: "design", l: "Design", sub: "infos client", node: <Group>
      {DESIGN_FIELDS.map(f => <Row key={f.id} k={f.label} v={design[f.id]} src={design[f.id] ? "CdP" : ""} srcK="cdp" onEdit={edit(f.label, "design." + f.id, f.opts, { sub: "Design · CdP", free: !f.opts.length })} />)}
      {["neutre", "freq", "tension"].map(k => <Row key={k} k={ELEC_LABEL[k]} v={elec[k]} src={FAB} srcK="fl" onEdit={edit(ELEC_LABEL[k], "elec." + k, lists[k], { free: k !== "neutre" })} />)}
      {supOn && ["neutre", "freq", "tension"].map(k => <Row key={"sup" + k} k={ELEC_SUP_LABEL[k]} v={(L.elecSup || {})[k]} src={FAB + (isEpc(meta) ? " · projet EPC" : " · armoire supplémentaire")} srcK="fl" onEdit={edit(ELEC_SUP_LABEL[k], "elecSup." + k, lists[k], { free: k !== "neutre" })} />)} {/* v622 : « Autre » pour une tranche de fréquence ou de tension (ex. 50–60 Hz, 380–415 V) */}
      <Row k="Dimensions" v={dims ? "L " + dims.L + " × l " + dims.l + " × H " + dims.H : ""} src={"gamme " + (gk || "—")} srcK="plan" /><Row k="Poids" v={dims ? dims.P : ""} src={"gamme " + (gk || "—")} srcK="plan" /></Group> },
    // v623 : configuration machine du PJ par familles ; v633 (P1) : fiche de contrôle — installé → nécessaire, état, action utile
    { k: "config", l: "Configuration machine", sub: "design et configuration · " + cfgOk + " conformes" + (cfgOff ? " · " + cfgOff + " à modifier" : "") + (cfgUndef ? " · " + cfgUndef + " à définir" : "") + (gk ? " · référence " + gk : ""), node: <>{<><h4 className="pb-h4">Design</h4>
      <SizerPanel pj={pj} S={szS} gaps={szGaps.length} canEdit={canL} onRo={ro} authorName={authorName} P0={P0} onSave={next => api.savePass(pj, next)} /><Group>
      {DESIGN_FIELDS.filter(f => !cfgEls.has(f.id)).map(f => <Row key={f.id} k={f.label} v={design[f.id]} src={design[f.id] ? "CdP" : ""} srcK="cdp" onEdit={edit(f.label, "design." + f.id, f.opts, { sub: "Design · CdP", free: !f.opts.length })} />)}
      <Row k="Dimensions" v={dims ? "L " + dims.L + " × l " + dims.l + " × H " + dims.H : ""} src={"gamme " + (gk || "—")} srcK="plan" /><Row k="Poids" v={dims ? dims.P : ""} src={"gamme " + (gk || "—")} srcK="plan" /></Group>
      <h4 className="pb-h4">Configuration</h4></>}<ConfigCheck mVals={mVals} canEdit={canL} onWrong={cfgWrong} onNeed={cfgNeed} onDone={m => cfgAct(m, m.x.st.need)} counts={{ ok: cfgOk, diff: cfgOff, undef: cfgUndef }} sibs={sibsCfg} onLink={onLink} extra={cfgExtra} sz={szCk} /></> },
    { k: "appro", l: "Appro / Achats", sub: ready ? ready.n + " / " + ready.t + " lignes livrées · " + ready.pct + " %" : "aucune fiche machine dans Achats / Appro", node: <ApproBoard B={apB} launch={legacy ? null : { done: !!st.launched, at: st.at }} /> }, // v688 (maquette v687 : barre, gros composants, familles, PO repliés)
    { k: "launch", l: FAB, sub: "remplie par le CdP au lancement de la fabrication", node: <>
      <div className="pb-card"><div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        {st.launched ? <Pill tone="ok">Lancée le {fd(st.at)} · 4 / 4 signatures</Pill> : <Pill tone="warn">Brouillon · {st.signed} / {st.total} signatures</Pill>}
        <span className="pp2-sub">{canL ? "vous pouvez la remplir" : "lecture seule"}</span></div>
        {ready && <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}><b className="pb-big">{ready.pct} %</b><span style={{ fontSize: 13 }}>des pièces arrivées{ready.waiting.length ? " · attendu : " + ready.waiting.slice(0, 3).map(w => w.numero).join(", ") : ""}</span><Src k="ach">Achats</Src></div>}
      </div>
      {!legacy && <LaunchTiles L={L} saveL={saveL} canL={canL} ro={ro} authorName={authorName} r={r} mVals={mVals} supOn={supOn} scopes={scopes} elements={elementsOf(doc)} appros={orcAppros} rows={data || [r]} onOrc={onOrcCaisses} mcode={machineCodeOf(doc, r.pj, r.gamme, L)} />}
      <h4 className="pb-h4">Dossier et signatures</h4>
      <div className="pb-cards">{fabCards.map(c => <button key={c.k} type="button" className="pb-rub" onClick={() => { setFabTab(c.k); setIns("launch"); }} aria-label={c.l + " : " + c.d + " sur " + c.n + ". Ouvrir"}>
        <span className="pb-rub-h"><b>{c.l}</b><span className="pp2-sub">{c.d} / {c.n}</span></span>
        <span className="pb-bar2" aria-hidden="true"><i style={{ transform: "scaleX(" + (c.n ? c.d / c.n : 0) + ")" }} /></span>
        <span className="pb-rub-v">{c.v}</span></button>)}</div>
      <button type="button" className="pb-open" onClick={() => { setFabTab(null); setIns("launch"); }}>Ouvrir la fiche de lancement de fab <span aria-hidden="true">↗</span></button></> },
    { k: "fab", l: "Fabrication et turbine", sub: [r.debutProd && "production à partir du " + fd(r.debutProd), r.tests && "tests le " + fd(r.tests)].filter(Boolean).join(" · "), node: <>
      {!legacy && <Group><Row k={FAB} v={st.launched ? "Lancée le " + fd(st.at) : "Brouillon · " + st.signed + " / " + st.total + " signatures"} src="page précédente" srcK="fl" onGo={() => go("launch")} /></Group>}
      <h4 className="pb-h4">Turbine</h4>
      <Group>
        <Row k="Turbine" v={turb && turb.slots.some(s => s.allouee) ? turb.slots.filter(s => s.allouee).map(s => s.num + (s.installee ? " · installée le " + fd(s.installee) : "")).join(", ") : ""} src={turb ? "Turbines · " + turb.slots.filter(s => s.allouee).length + " / " + turb.slots.length + " attribuée(s)" : "Turbines"} srcK="tur" onGo={goTurb} />
        <Row k="Roue" v={tpm.roue.prevu.v || tpm.roue.monte} note={turbPmText(tpm.roue)} src="Turbines" srcK="tur" warn={tWarn(tpm.roue, std.roue)} onEdit={turbEdit("roue")} />
        <Row k="Injecteur" v={tpm.injecteur.prevu.v || tpm.injecteur.monte} note={turbPmText(tpm.injecteur)} src="Turbines" srcK="tur" warn={tWarn(tpm.injecteur, std.injecteur)} onEdit={turbEdit("injecteur")} />
        <HoleRow k="Bouchages" n={tcfg.bouchages.v} holes={hz.holes} known={hz.known} src="Turbines" srcK="tur" note={turbPmText(tpm.bouchages)} onGo={turbEdit("bouchages")} /></Group>
      </> },
    { k: "tests", l: "Tests", sub: r.tests ? "du " + fd(r.tests) + (r.testsFin ? " au " + fd(r.testsFin) : "") : "", node: <>{/* v677 (demandé : « la page Tests doit juste avoir les infos principales et la possibilité de revenir sur la checklist de debug et le PV de FAT ») */}<Group>
      <Row k="Banc" v={r.banc ? "Banc " + r.banc : ""} src="planificateur" srcK="plan" />
      <Row k="Période de tests" v={r.tests ? fd(r.tests) + (r.testsFin ? " → " + fd(r.testsFin) : "") : ""} src="planificateur" srcK="plan" />
      <Row k="Checklist de debug" v={tests.debugCk ? tests.debugCk.v : ""} bad={tests.debugCk && tests.debugCk.bad} src="fiche de tests" srcK="ts" onGo={openTest("debug")} />
      <Row k="PV de FAT" v={tests.fat ? tests.fat.v : ""} bad={tests.fat && tests.fat.bad} src="fiche de tests" srcK="ts" onGo={openTest("sign")} />
      <Row k="Version software" v={design.software} src={design.software ? "CdP" : ""} srcK="cdp" onEdit={edit("Version software", "design.software", [], { sub: "Tests · CdP" })} /></Group>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}><button type="button" className="pb-open" onClick={openTest("debug")}>Revenir sur la checklist de debug <span aria-hidden="true">↗</span></button>
        <button type="button" className="pb-open" onClick={openTest("sign")}>Ouvrir le PV de FAT <span aria-hidden="true">↗</span></button></div></> },
    // v685 (demandé : « je dois ouvrir un lien pour la RAI, je veux que ce soit direct comme la fiche de lancement ») : la RAI en tuiles dans l'étape
    { k: "rai", l: "RAI", sub: "rapport d'acceptation interne · feu vert du départ", node: <RaiView inline onAlbum={() => go("album")} live={liveCfg} api={api} photos={photos} r={r} meta={meta} doc={doc} P={P} R={R} saveRai={next => api.saveRai(pj, next)} savePass={next => api.savePass(pj, next)} canEdit={canEdit} who={authorName} /> },
    { k: "depart", l: "Départ", sub: r.depart ? "prévu le " + fd(r.depart) : "", node: <Group>
      <Row k="Départ prévu" v={fd(r.depart)} src="planning" srcK="plan" /><Row k="Feu vert du départ (RAI)" v={rv.label} bad={rv.blocking} src="RAI" srcK="ts" onGo={() => go("rai")} />
      <Row k="Livraison sur site" v={fd(livr)} src={"fiche projet" + (meta.transportJ ? " · transport " + meta.transportJ + " j" : "")} srcK="fp" /></Group> },
    { k: "sav", l: "MES et SAV", sub: "après la livraison", node: <><MesDocs P={P0} canEdit={!!canEdit} who={authorName} onSave={next => api.savePass(pj, next)} /><Group>
      <Row k="Mise en service" v={sav.mesDate ? sav.mesDate.v : ""} src={sav.mesDate ? sav.mesDate.src : "SAV / MES"} srcK="sav" />
      <Row k="Dernière intervention" v={sav.lastInter ? sav.lastInter.v : ""} src={sav.lastInter ? sav.lastInter.src : "SAV / MES"} srcK="sav" />
      <Row k="Tickets ouverts" v={sav.ticketsOpen ? sav.ticketsOpen.v : "0"} bad={!!sav.ticketsOpen} src="SAV / MES" srcK="sav" />
      {Object.entries(sav).filter(([, x]) => x && x.sav).map(([k, x]) => <Row key={k} k={"Pièce changée : " + (((elementsOf(doc).find(e => e.id === k)) || {}).label || k)} v={x.v} src={x.src} srcK="sav" />)}</Group></> },
    { k: "hist", l: "Historique", node: <History P={P0} doc={doc} L={L} /> },
  ].filter(p => (legacy ? LEGACY_PAGES.includes(p.k) : p.k !== "design")); // v677 : Design est dans la configuration machine
  const cntV = a => a.filter(has).length;
  const STAT = {
    arr: legacy ? { d: cntV([nom, pays, r.ville, r.gamme, sn, r.application, r.contrat, r.mes]), n: 8, l: "informations connues" }
      : { d: cntV([nom, meta.pays, info.chef, r.gamme, sn, meta.contratT0, certifTxt, cd.deadline || cd.mad, r.arrivee]), n: 9, l: "informations connues" },
    design: { d: cntV([...DESIGN_FIELDS.map(x => design[x.id]), elec.neutre, elec.freq, elec.tension]), n: DESIGN_FIELDS.length + 3, l: "points renseignés" },
    config: { d: cfgOk, n: mVals.length, l: "éléments conformes" + (cfgOff ? " · " + cfgOff + " à modifier" : "") },
    appro: ready ? { d: ready.n, n: ready.t, l: "lignes de commande livrées" } : null,
    launch: { d: fabCards.filter(c => c.n && c.d >= c.n).length, n: fabCards.length, l: "rubriques complètes" },
    fab: { d: cntV([tcfg.roue.v, tcfg.injecteur.v, tcfg.bouchages.v]), n: 3, l: "turbine renseignée" }, // v677 : les composants sont dans la configuration machine
    tests: { d: ["debugCk", "fat"].filter(k => tests[k]).length, n: 2, l: "checklist de debug et PV de FAT" },
    rai: (() => { const t = raiSections(r.gamme, R).reduce((m, sec) => { const x = safe(() => raiSection(R, sec), { done: 0, total: 0 }, "RAI"); return { d: m.d + x.done, n: m.n + x.total }; }, { d: 0, n: 0 }); return { ...t, l: "contrôles du RAI" }; })(),
  };
  pages.forEach(p => { if (STAT[p.k]) p.stat = STAT[p.k]; });
  const LINKS = legacy ? { arr: ["sav"], config: [], fab: ["turbines"], sav: ["sav"] }
    : { arr: ["fiche", "table"], design: ["fiche"], appro: ["achats"], launch: ["achats", "turbines"], fab: ["turbines", "achats", "table"], tests: ["tests", "table"], rai: ["rai"], depart: ["table", "fiche"], sav: ["sav"], hist: [] };
  pages.forEach(p => { const l = LINKS[p.k]; if (l && l.length) p.aside = popLinks(l); });
  // v517 (maquette v517-passport.html validée) : page 1 = le dossier de la machine — identité, six phases (ce qui est connu), à traiter, dernières modifications
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const daysTo = iso => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return isNaN(d) ? null : Math.round((d - today) / 864e5); };
  const dDep = r.depart ? daysTo(r.depart) : null;
  const em = !legacy && ETAT_META[r.etat];
  const todoD = [];
  if (achats && achats.retards && !closed.appro) todoD.push({ tone: "bad", c: achats.retards, t: "Commande" + (achats.retards > 1 ? "s" : "") + " en retard", sub: "Achats / Appro", a: "Voir", on: () => go("appro") });
  if (achats && achats.counts.apasser && !closed.appro) todoD.push({ tone: "warn", c: achats.counts.apasser, t: "Ligne" + (achats.counts.apasser > 1 ? "s" : "") + " à commander", sub: "Achats / Appro", a: "Voir", on: () => go("appro") });
  [["Roue", inj.roue, std.roue], ["Injecteur", inj.injecteur, std.injecteur]].forEach(([l, v, ref]) => { if (offRef(v, ref)) todoD.push({ tone: "bad", c: "écart", t: l + " " + v + " monté, référence " + (gk || "de la gamme") + " : " + ref, sub: FAB + " · Turbine", a: "Voir", on: () => go("fab") }); });
  comps.filter(c => c.kind !== "achat").forEach(c => { const v = cv[c.id], ref = refOf(c, gk); if (offRef(v, ref)) todoD.push({ tone: "bad", c: "écart", t: c.label + " : " + v + ", référence " + (gk || "de la gamme") + " : " + ref, sub: FAB + " · Composants", a: "Voir", on: () => go("fab") }); });
  Object.values(tests).forEach(x => { if (x && x.bad) todoD.push({ tone: "bad", c: "test", t: x.badT, sub: "Fiche de tests", a: "Voir", on: () => go("tests") }); });
  if (!legacy && rv.k !== "ok" && dDep != null && dDep >= 0 && dDep <= 30) todoD.push({ tone: dDep <= 7 ? "bad" : "warn", c: "J-" + dDep, t: "Départ le " + fd(r.depart) + ", RAI : " + rv.label.toLowerCase(), sub: "Feu vert du départ", a: "RAI", on: () => go("rai") });
  else if (rv.blocking && !legacy) todoD.push({ tone: "bad", c: "RAI", t: "RAI : " + rv.label, sub: "Rapport d'acceptation interne", a: "Ouvrir", on: () => go("rai") });
  if (szGaps.length) { const SZL = { roue: "roue", injecteur: "injecteur", bouchages: "bouchages", pompeCycle: "pompe cycle" }, w = szGaps.map(g => SZL[g.el] || g.el);
    todoD.push({ tone: "warn", c: szGaps.length, t: "Sizer " + (szS.cur.idx || "") + " : " + w.join(", ") + " différent" + (w.length > 1 ? "s" : "") + " du prévu", sub: "Configuration machine · Design", a: "Voir", on: () => go("config") }); } // v835
  if (sav.ticketsOpen) todoD.push({ tone: "bad", c: "SAV", t: sav.ticketsOpen.badT || "Tickets SAV ouverts", sub: "SAV / MES", a: "Voir", on: () => go("sav") });
  // v535 : documents de MES / pré-MES à envoyer au client ou attendus signés (à partir des tests)
  if (!legacy && ["tests", "rai", "depart", "sav"].includes(curPh)) MES_DOCS.forEach(([k, l]) => { const s0 = mesDocState((P0.mesDocs || {})[k]); if (s0 < 2) todoD.push({ tone: s0 === 1 ? "warn" : "", c: s0 === 1 ? "client" : "MES", t: l + (s0 === 1 ? " : attendu signé du client" : " : à envoyer au client"), sub: "Passeport · MES et SAV", a: "Voir", on: () => go("sav") }); });
  if (!legacy && !has(design.software) && ["tests", "rai", "depart"].includes(curPh)) todoD.push({ tone: "", c: "vide", t: "Version software inconnue", sub: "À renseigner au banc", a: "Renseigner", on: edit("Version software", "design.software", [], { sub: "Tests · CdP" }) });
  const fabDue = r.arrivee ? addD(r.arrivee, -14) : null, dFab = fabDue ? daysTo(fabDue) : null;
  if (!legacy && !st.launched && dFab != null && dFab <= 7 && !["tests", "rai", "depart", "sav"].includes(curPh)) todoD.push({ tone: dFab < 0 ? "bad" : "warn", c: dFab < 0 ? "J+" + -dFab : "J-" + dFab, t: FAB + " à remplir avant le " + fd(fabDue) + " (arrivée le " + fd(r.arrivee) + ")", sub: "2 semaines avant l'arrivée de l'ORC", a: "Ouvrir", on: () => setIns("launch") });
  else if (!legacy && !st.launched && ["appro", "fab"].includes(curPh)) todoD.push({ tone: "", c: st.signed + "/" + st.total, t: FAB + " pas encore lancée", sub: "Signatures", a: "Ouvrir", on: () => { setFabTab("val"); setIns("launch"); } });
  // v541 (maquette v540-passeport.html validée, « doucement sur les emoji » ; « les images des machines du site ENOGIA à la place du schéma ») :
  // page 1 = le résumé — bandeau (drapeau, pays, machine de sa gamme, état, chiffres), frise de la vie de la machine, ce qu'il reste à
  // faire, fiche de lancement de fab à J-14 avec les photos du skid, dates clés. Icônes au lieu d'émojis.
  const T0 = !legacy && has(meta.contratT0) ? meta.contratT0 : null, skidPh = photos.filter(p => p.step === "recep"); // photos « Réception du skid » (src/photos.js)
  const past = iso => !!iso && daysTo(iso) != null && daysTo(iso) < 0, shipped = r.etat === "SHIPPED";
  const fdS = fd;
  // v777 (demandé : « la ligne reprend les infos et les étapes du passeport, il manque la RAI ») : une étape du ruban = une page du passeport
  const prodDone = past(r.finProd || r.tests) || shipped, testsDone = past(r.testsFin || r.depart) || shipped;
  const rng = (x, y) => (x ? fdS(x) + (y ? " → " + fdS(y) : "") : "");
  const MS = legacy ? [] : [
    { k: "arr", l: "Arrivée dans l'outil", ic: "edit", sub: T0 ? "commande " + fdS(T0) : "", done: past(T0) },
    { k: "config", l: "Configuration machine", ic: "settings", sub: cfgOff ? cfgOff + " à modifier" : mVals.length ? cfgOk + " / " + mVals.length + " conformes" : "", late: cfgOff > 0 },
    { k: "appro", l: "Appro / Achats", ic: "box", sub: achats && achats.retards ? achats.retards + " en retard" : ready ? ready.n + " / " + ready.t + " livrées" : "", late: !!(achats && achats.retards) },
    { k: "launch", l: FAB, ic: "list", sub: st.launched ? "lancée " + fdS(st.at) : fabDue ? (dFab != null && dFab < 0 ? "J+" + -dFab + " · " : "avant le ") + fdS(fabDue) : "", done: st.launched, late: !st.launched && dFab != null && dFab < 0 },
    { k: "fab", l: "Fabrication et turbine", ic: "wrench", sub: r.arrivee && !past(r.arrivee) ? "skid " + fdS(r.arrivee) : rng(r.debutProd, r.finProd), done: prodDone },
    { k: "tests", l: "Tests", ic: "gauge", sub: rng(r.tests, r.testsFin), done: testsDone },
    { k: "rai", l: "RAI", ic: "checkCircle", sub: rv.k === "ok" ? "acceptée" : String(rv.label || "").toLowerCase(), done: rv.k === "ok", late: rv.k !== "ok" && dDep != null && dDep >= 0 && dDep <= 7 },
    { k: "depart", l: "Départ", ic: "boat", sub: r.depart ? fdS(r.depart) + (r.drift > 0 ? " (+" + r.drift + " j)" : "") : "", done: shipped, late: r.drift > 3 },
    { k: "sav", l: "MES et SAV", ic: "flag", sub: sav.mesDate ? "MES " + sav.mesDate.v : "", done: !!sav.mesDate },
  ].map(m => ({ ...m, done: (m.done || stOf(m.k) === "done") && !(m.late && ["config", "appro"].includes(m.k)), go: () => go(m.k) }));
  const msLast = MS.reduce((m, x, i) => (x.done ? i : m), -1); MS.forEach((x, i) => { if (i < msLast && !["launch", "config", "appro", "rai"].includes(x.k)) x.done = true; }); // une étape passée sans date est faite
  const msNow = MS.findIndex(m => !m.done), msPct = MS.length > 1 ? (msNow < 0 ? 1 : msNow / (MS.length - 1)) : 0;
  const gNum = Number((String(r.gamme || "").match(/\d+/) || [0])[0]), img = gNum >= 500 ? "1mw" : gNum >= 140 ? "180" : gNum >= 70 ? "100" : gNum >= 30 ? "40" : gNum > 0 ? "10" : "";
  const KEYD = legacy ? [] : [["gauge", "Début des tests", fd(r.tests)], ["check", "Fin des tests", fd(r.testsFin)], ["boat", "Départ", fd(r.depart)], ["truck", "Livraison sur site", fd(livr)], ["flag", "Mise en service", sav.mesDate && sav.mesDate.v]].filter(x => has(x[2]));
  const lieu = [pays, legacy ? r.ville : meta.ville].filter(x => has(x) && x !== "—").join(" · ");
  const dossier = <div className="pb-dos2">
    <div className="pb-hero">
      <div className="pb-hero-l">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span className="pb-hero-plate">{pj}</span>
          {has(r.gamme) && <span className="pb-hero-tag">Gamme {r.gamme}{sn ? " · S/N " + sn : ""}</span>}{legacy && <span className="pb-hero-tag">parc SAV · avant l'ordo</span>}</div>
        <h3 className="pb-hero-h">{has(pays) && <CountryFlag pays={pays} size={30} />}<span>{lieu || "Pays à renseigner"}</span></h3>
        <div className="pb-hero-sub">{[has(nom) && "Client : " + nom, has(info.chef) && "CdP : " + info.chef].filter(Boolean).join(" · ")}</div>
        {em && <div className="pb-hero-st"><span className="pb-hero-etat" style={{ "--dot": em.bar }}>{em.label.toLowerCase()}</span>{msNow >= 0 && <span>prochaine étape : {MS[msNow].l.toLowerCase()}{MS[msNow].sub ? " · " + MS[msNow].sub : ""}</span>}</div>}
        <dl className="pb-hero-facts">
          {(legacy ? [["Mise en service", fd(r.mes)], ["Contrat SAV", r.contrat]] : [["Départ prévu", fd(r.depart)], ["Écart / initial", r.drift == null ? "" : (r.drift > 0 ? "+" : "") + r.drift + " j"], ["À traiter", String(todoD.length)], ["Jours avant départ", dDep != null && dDep >= 0 && !shipped ? String(dDep) : ""]]).map(([k, v]) =>
            <div key={k}><dt>{k}</dt><dd data-bad={k === "Écart / initial" && r.drift > 3 ? "1" : undefined}>{has(v) ? v : "—"}</dd></div>)}
        </dl>
        {!legacy && <div className="pb-hero-acts">
          <button type="button" className="pb-hero-btn" data-pri={rv.blocking ? "1" : undefined} onClick={() => go("rai")}>RAI : {rv.label}</button>
          <button type="button" className="pb-hero-btn" onClick={() => setIns("launch")}>{FAB}</button>
          <button type="button" className="pb-hero-btn" onClick={pop("fiche")}>Fiche projet</button>
        </div>}
      </div>
      <div className="pb-hero-r">{img ? <img src={process.env.PUBLIC_URL + "/img/orc/orc-" + img + ".png"} alt={"Machine ORC de la gamme " + r.gamme} /> : null}</div>
    </div>
    {MS.length > 0 && <section className="pb-frise" aria-label="Les étapes du passeport" style={{ "--n": MS.length }}><div className="pb-frise-rail" aria-hidden="true"><i style={{ transform: "scaleX(" + msPct + ")" }} /></div>
      {MS.map((m, i) => { const now = i === msNow; return <button key={m.k} type="button" className="pb-ms" data-st={m.done ? "done" : now ? "now" : undefined} data-late={m.late ? "1" : undefined} onClick={m.go} aria-label={m.l + (m.done ? ", fait" : now ? ", en cours" : "") + (m.late ? ", en retard" : "") + (m.sub ? ", " + m.sub : "") + ". Ouvrir"}>
        <span className="pb-ms-dot"><NavIcon name={m.done ? "check" : m.ic} size={18} /></span><b>{m.l}</b><small>{m.sub || "—"}</small></button>; })}</section>}
    <div className="pb-dos2-cols">
      <section className="pb-dos-blk pb-soft" aria-labelledby="pb-dos-todo"><h4 id="pb-dos-todo"><NavIcon name="warning" size={16} />Ce qu'il reste à faire<span>{todoD.length || "rien"}</span></h4>
        <div className="pb-dos-list">{todoD.length ? todoD.map((x, i) => <div key={i} className="pb-dos-row"><LeadChip tone={x.tone}><span style={{ fontSize: String(x.c).length > 4 ? 13 : 15 }}>{x.c}</span></LeadChip>
          <span style={{ flex: 1, minWidth: 0 }}>{x.t}<small>{x.sub}</small></span><button type="button" className="pb-dos-go" onClick={x.on}>{x.a} ›</button></div>)
          : <p className="pp2-sub" style={{ margin: 0 }}>Rien à traiter pour cette machine</p>}</div></section>
      <div className="pb-dos2-side">
        {!legacy && <section className="pb-fabcard" aria-label={FAB} data-late={!st.launched && dFab != null && dFab < 0 ? "1" : undefined} data-ok={st.launched ? "1" : undefined}>
          <div className="pb-fab-cnt">{st.launched ? <NavIcon name="check" size={30} /> : dFab == null ? "J-14" : dFab >= 0 ? "J-" + dFab : "J+" + -dFab}<small>{st.launched ? "lancée" : dFab == null ? "avant l'arrivée" : dFab >= 0 ? "avant l'échéance" : "de retard"}</small></div>
          <div style={{ minWidth: 0 }}><b>{FAB}</b><div className="pb-fab-txt">{st.launched ? "Lancée le " + fd(st.at) + ". " : "À remplir 2 semaines avant l'arrivée de l'ORC" + (fabDue ? ", soit le " + fd(fabDue) : "") + ". "}Puis à compléter avec les photos à la livraison du skid</div>
            <div className="pb-fab-ph">{skidPh.slice(0, 3).map(p => { const u = safeImgUrl(p.turl || p.url); return u ? <img key={p.id} src={u} alt={p.shot || "photo du skid"} /> : null; })}
              <button type="button" className="pb-dos-go" onClick={() => setIns("launch")}>{skidPh.length ? skidPh.length + " photo" + (skidPh.length > 1 ? "s" : "") + " ›" : "Ouvrir la fiche ›"}</button></div></div>
        </section>}
        <section className="pb-dos-blk pb-soft" aria-labelledby="pb-dos-dates"><h4 id="pb-dos-dates"><NavIcon name="calendar" size={16} />Dates clés</h4>
          {KEYD.length ? <ul className="pb-keyd">{KEYD.map(([ic, l, v]) => <li key={l}><NavIcon name={ic} size={16} /><span>{l}{l === "Départ" && r.drift > 0 ? <em> +{r.drift} j / initial</em> : null}</span><b>{v}</b></li>)}</ul>
            : <p className="pp2-sub" style={{ margin: 0 }}>Pas encore de date au planning</p>}
          <div className="pb-dos-links">{legacy ? popLinks(["sav"]) : popLinks(["table", "achats", "turbines", "tests", "sav", "cashin"])}</div></section>
      </div>
    </div>
  </div>;
  pages[0].node = dossier;
  const N = pages.length;
  // ── tourner les pages (positions en pages ; 0 = couverture)
  const bookRef = useRef(null), pageRefs = useRef([]), pos = useRef(0), anim = useRef(0), drag = useRef(null);
  const [cur, setCur] = useState(0);
  const paint = useCallback(() => {
    const rm = reduced();
    pageRefs.current.forEach((el, i) => { if (!el) return; const d = i - pos.current;
      el.style.transform = rm ? "translateX(" + d * 100 + "%)" : d <= 0 ? "translateX(" + Math.max(-1.2, d) * 100 + "%) rotateY(" + Math.max(-1, d) * 28 + "deg)" : "translateX(" + Math.min(1.2, d) * 100 + "%) scale(" + (1 - Math.min(1, d) * 0.06) + ")";
      el.style.opacity = String(rm ? (Math.abs(d) < 0.5 ? 1 : 0) : Math.max(0, 1 - Math.abs(d) * 0.55)); el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
      el.style.visibility = Math.abs(d) > 1.5 ? "hidden" : "visible"; el.setAttribute("aria-hidden", Math.abs(d) < 0.5 ? "false" : "true"); el.inert = Math.abs(d) >= 0.5; });
    const c = Math.max(0, Math.min(N - 1, Math.round(pos.current))); setCur(x => (x === c ? x : c));
  }, [N]);
  const goI = useCallback((to, v0) => {
    to = Math.max(0, Math.min(N - 1, to)); cancelAnimationFrame(anim.current);
    if (reduced()) { pos.current = to; paint(); return; }
    let x = pos.current, v = v0 || 0, last = performance.now(); const k = 170, c = 2 * Math.sqrt(k);
    const step = t => { const dt = Math.min(0.032, (t - last) / 1000); last = t; v += (-k * (x - to) - c * v) * dt; x += v * dt; pos.current = x; paint();
      if (Math.abs(x - to) < 0.002 && Math.abs(v) < 0.02) { pos.current = to; paint(); return; } anim.current = requestAnimationFrame(step); };
    anim.current = requestAnimationFrame(step);
  }, [N, paint]);
  const keys = pages.map(p => p.k).join(",");
  const go = k => { const i = keys.split(",").indexOf(k); if (i >= 0) goI(i, 0); };
  // v858 (demandé : « au téléphone, la RAI change de page des fois ») : la page ouverte est gardée ; si le téléphone recharge le site
  // (souvent après l'appareil photo), le passeport rouvre sur elle (30 min au plus)
  const pageKey = "enogia_pb_page_" + pj;
  useEffect(() => { keepPassPj(pj); return () => forgetPassPj(); }, [pj]);
  useEffect(() => { const k = takePassPage(); if (k) { go(k); return; } try { const o = JSON.parse(sessionStorage.getItem(pageKey) || "null"); if (o && Date.now() - o.t < 30 * 60e3) go(o.k); } catch (e) { /* rien */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- v844 : une seule fois, à l'ouverture (album depuis la RAI en fenêtre)
  useEffect(() => { paint(); }, [paint, keys]);
  // v838 : au téléphone la page se lit en flux ; en changeant de page on revient en haut du livre
  useEffect(() => { if (!isPhone() || !frameRef.current) return; const top = frameRef.current.getBoundingClientRect().top; if (top < 0) window.scrollTo(0, window.scrollY + top - 60); }, [cur]);
  useEffect(() => { const p = pages[cur]; if (!p) return; try { if (cur) sessionStorage.setItem(pageKey, JSON.stringify({ k: p.k, t: Date.now() })); else sessionStorage.removeItem(pageKey); } catch (e) { /* rien */ } }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps -- v858 : seulement quand la page change
  useEffect(() => () => cancelAnimationFrame(anim.current), []);
  // v517 (« les pages doivent prendre toute la largeur et la hauteur, sans défilement ») : le livre va jusqu'au bas de la fenêtre
  const frameRef = useRef(null);
  // v615 (demandé : « le défilement de la barre à droite n'est pas bon quand les gens ont un écran en ×150 sous Windows ») : le livre
  // descend jusqu'au bas de la fenêtre ; minimum 280 px (ex-460), sinon sur un petit écran la page entière défilait en plus de la page du livre
  useEffect(() => { const fit = () => { const el = frameRef.current; if (!el) return; const top = el.getBoundingClientRect().top + window.scrollY; const h = Math.max(BOOK_MIN, window.innerHeight - top - 16); el.style.height = h + "px";
    const over = document.documentElement.scrollHeight - window.innerHeight; if (over > 0 && h > BOOK_MIN) el.style.height = Math.max(BOOK_MIN, h - over) + "px"; }; // ce qui reste sous le livre (marges de la page) est retiré
    fit(); const t = setTimeout(fit, 300); window.addEventListener("resize", fit); return () => { clearTimeout(t); window.removeEventListener("resize", fit); }; }, []);
  useEffect(() => { pos.current = 0; setCur(0); paint(); setIns(null); setSheet(null); }, [pj]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand on change de PJ
  const W = () => (bookRef.current ? bookRef.current.clientWidth : 800);
  // v858 : au téléphone, on ne tourne plus les pages en glissant (un geste de côté en remplissant la RAI changeait de page) : la liste des pages suffit
  const onDown = e => { if (e.button !== 0 || ins || sheet || isPhone()) return; drag.current = { x0: e.clientX, y0: e.clientY, p0: pos.current, on: false, h: [[e.clientX, e.timeStamp]], id: e.pointerId }; };
  const onMove = e => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { d.on = true; cancelAnimationFrame(anim.current); try { bookRef.current.setPointerCapture(d.id); } catch (x) { /* rien */ } bookRef.current.classList.add("pb-dragging"); }
      else if (Math.abs(dy) > 8) { drag.current = null; return; } else return; }
    let p = d.p0 - dx / W(); if (p < 0) p = -(1 - 1 / (1 - p * 0.6)) * 0.5; if (p > N - 1) { const o = p - (N - 1); p = N - 1 + (1 - 1 / (1 + o * 0.6)) * 0.5; }
    pos.current = p; paint(); d.h.push([e.clientX, e.timeStamp]); if (d.h.length > 6) d.h.shift(); };
  const onUp = () => { const d = drag.current; if (!d) return; drag.current = null; if (!d.on) return; bookRef.current.classList.remove("pb-dragging");
    const a = d.h[0], b = d.h[d.h.length - 1], vp = -((b[0] - a[0]) / Math.max(1, b[1] - a[1]) * 1000) / W(), base = Math.round(d.p0);
    goI(Math.max(base - 1, Math.min(base + 1, Math.round(pos.current + vp * 0.18))), vp);
    const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
    bookRef.current.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => { if (bookRef.current) bookRef.current.removeEventListener("click", stop, true); }, 60); };
  const wheel = useRef({ acc: 0, t: 0 });
  useEffect(() => { const el = bookRef.current; if (!el) return undefined;
    const h = e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const w = wheel.current; w.acc += e.deltaX; clearTimeout(w.t);
      if (Math.abs(w.acc) > 60) { goI(Math.round(pos.current) + Math.sign(w.acc), 0); w.acc = 0; } w.t = setTimeout(() => { w.acc = 0; }, 200); };
    el.addEventListener("wheel", h, { passive: false }); return () => el.removeEventListener("wheel", h); }, [goI]);
  const onKey = e => { if (ins || sheet || e.target.closest("input,textarea,select")) return; if (e.key === "ArrowRight") { e.preventDefault(); goI(Math.round(pos.current) + 1, 0); } if (e.key === "ArrowLeft") { e.preventDefault(); goI(Math.round(pos.current) - 1, 0); } };
  const pdfDossier = () => { const w = window.open("", "_blank"); if (!w) return; w.document.open(); w.document.write(dossierHtml({ r, meta, rows, R, photos, std: gk })); w.document.close(); };
  const vars = { "--pp-ink": T.ink900, "--pp-ink7": T.ink700, "--pp-ink5": T.ink500, "--pp-line": T.line, "--pp-card": T.card, "--pp-alt": T.surfaceAlt, "--pp-surf": T.surface,
    "--pp-field": T.fieldLine, "--pp-acc": T.accentInk, "--pp-ok": T.emerald600, "--pp-okbg": T.emerald100, "--pp-bad": T.red600, "--pp-warn": T.amber600, "--pp-on": T.onFill, "--pp-font": T.font, "--pp-shadow": T.shadowCard, "--pp-amb": T.amber500, "--pp-warnbg": T.amber100, "--pp-navy": T.navy900, "--pp-red": T.red500, "--pp-fd": T.fontDisplay };
  return <section aria-label={"Passeport de " + pj} className="pp2 pb" style={vars}>
    <div className="pb-bar e-tb">
      {picker || <b className="pb-bt">{pj}</b>}
      {!canL && <Pill tone="neutral">Lecture seule</Pill>}<span style={{ flex: 1 }} />
      <span className="pb-pdf"><button type="button" onClick={pdfDossier} style={btn("sec", "sm")}>Dossier machine (PDF)</button></span>
      <span className="pb-more"><MoreMenu label="Autres actions du passeport" items={[{ label: "Dossier machine (PDF)", onClick: pdfDossier }]} /></span>
    </div>
    <div className="pb-bar">
      {/* v838 : au téléphone, les pages dans une liste (nom complet) au lieu des pastilles */}
      <select className="pb-psel e-sel" value={cur} onChange={e => goI(+e.target.value, 0)} aria-label="Page du passeport">{pages.map((p, i) => <option key={p.k} value={i}>{i + 1} / {N} · {p.l}</option>)}</select>
      <nav className="pb-chips" aria-label="Pages du passeport">{pages.map((p, i) => <button key={p.k} type="button" className="pb-chip" aria-current={cur === i ? "true" : undefined} onClick={() => goI(i, 0)}>
        {i > 0 && <span className="pb-dot" data-st={stOf(p.k)} aria-hidden="true" />}{p.l}</button>)}</nav>
      <span className="pb-navg"><button type="button" className="pb-nav" onClick={() => goI(cur - 1, 0)} disabled={cur === 0} aria-label="Page précédente" title={cur === 0 ? "Première page" : undefined}>‹</button>
        <span className="pb-pg" aria-live="polite">{cur + 1} / {N}</span>
        <button type="button" className="pb-nav" onClick={() => goI(cur + 1, 0)} disabled={cur === N - 1} aria-label="Page suivante" title={cur === N - 1 ? "Dernière page" : undefined}>›</button></span>
    </div>
    <div className="pb-frame" ref={frameRef}>
      <div ref={bookRef} className="pb-book" tabIndex={0} aria-roledescription="livre" aria-label="Passeport, une page par phase : glisser à gauche ou à droite, ou flèches du clavier"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}>
        {pages.map((p, i) => <article key={p.k} ref={el => { pageRefs.current[i] = el; }} className={"pb-page" + (p.k === "dossier" ? " pb-page-dos" : "")} aria-roledescription="page" aria-label={p.l + ", page " + (i + 1) + " sur " + N}>
          {p.k === "dossier" ? <div className="pb-pin pb-pin-dos">{p.node}<div className="pb-foot"><span>{pj}{nom ? " · " + nom : ""}</span><span>page {i + 1} / {N}</span></div></div>
            : <div className={"pb-pin" + (mini ? " pb-pin-mini" : "")}>
              <aside className="pb-aside">
                <button type="button" className="pb-amini" onClick={togMini} aria-expanded={!mini} title={mini ? "Déplier le panneau de l'étape" : "Réduire le panneau de l'étape"} aria-label={mini ? "Déplier le panneau de l'étape" : "Réduire le panneau de l'étape"}><span aria-hidden="true" style={{ display: "inline-flex", transform: mini ? "none" : "rotate(180deg)" }}><NavIcon name="chevronDown" size={16} /></span><span>{mini ? "Déplier" : "Réduire"}</span></button>
                <span className="pb-apicto" aria-hidden="true"><Picto k={({ arr: "gen", design: "volt", appro: "comp", launch: "gen", fab: "turb", tests: "freq", rai: "neutre", depart: "dim", sav: "soft", hist: "gen" })[p.k] || "gen"} size={30} /></span>
                <span className="pb-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="pb-h3">{p.l}</h3>{p.sub && <div className="pb-asub">{p.sub}</div>}
                {closed[p.k] ? <span className="pb-closed" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}><Pill tone="ok">✓ Clôturée</Pill>
                    <small className="pp2-sub">{[closed[p.k].by && "par " + closed[p.k].by, closed[p.k].at && "le " + fd(closed[p.k].at)].filter(Boolean).join(" ")} · reste modifiable</small>
                    {canL && <button type="button" className="pb-dos-go" onClick={() => closeStep(p.k, false)}>Rouvrir l'étape</button>}</span>
                  : stOf(p.k) && <Pill tone={stOf(p.k) === "done" ? "ok" : stOf(p.k) === "late" ? "bad" : "accent"}>{stOf(p.k) === "done" ? "terminée" : stOf(p.k) === "late" ? "commande en retard" : "en cours"}</Pill>}
                {p.stat && p.stat.n > 0 && <div className="pb-astat"><b>{p.stat.d} / {p.stat.n}</b><span>{p.stat.l}</span><span className="pb-bar2" aria-hidden="true"><i style={{ transform: "scaleX(" + p.stat.d / p.stat.n + ")" }} /></span></div>}
                {p.aside}
                <div className="pb-ahint">{pj}{nom ? " · " + nom : ""} · page {i + 1} / {N}</div>
              </aside>
              <div className="pb-main">{p.node}
                {/* v812 : clôturer l'étape = une action en grand, en bas de la page de l'étape */}
                {!closed[p.k] && canL && p.k !== "hist" && p.k !== "album" && <ActionDock label={"Clôturer l'étape " + p.l} title={p.stat && p.stat.n > 0 && p.stat.d < p.stat.n ? p.stat.d + " / " + p.stat.n + " " + p.stat.l : "Étape prête à clôturer"}
                  sub="L'étape passe au vert ; ses données restent modifiables" done={p.stat && p.stat.n > 0 && p.stat.n <= 12 ? p.stat.d : undefined} total={p.stat && p.stat.n > 0 && p.stat.n <= 12 ? p.stat.n : undefined}
                  action={{ label: "Clôturer « " + p.l + " »", onClick: e => closeStep(p.k, true, e.currentTarget) }} />}</div>
            </div>}
        </article>)}
      </div>
      {cur > 0 && <button type="button" className="pb-edge" data-side="l" onClick={() => goI(cur - 1, 0)} aria-label={"Page précédente : " + pages[cur - 1].l}><span aria-hidden="true">‹</span></button>}
      {cur < N - 1 && <button type="button" className="pb-edge" data-side="r" onClick={() => goI(cur + 1, 0)} aria-label={"Page suivante : " + pages[cur + 1].l}><span aria-hidden="true">›</span></button>}
      {sheet && <Sheet s={sheet} vars={vars} onClose={() => setSheet(null)} />}
      {ins === "launch" && <Insert title={FAB + " · " + pj} badge={st.launched ? <Pill tone="ok">Lancée</Pill> : <Pill tone="warn">{st.signed} / {st.total} signatures</Pill>} onClose={() => { setIns(null); setFabTab(null); }} vars={vars}>
        <LaunchBoard open={fabTab} closed={closed} vars={vars} L={L} saveL={saveL} canL={canL} ro={ro} gk={gk} doc={doc} info={{ ...info, client: nom }} ready={ready} comps={comps} scopes={scopes} authorName={authorName} r={r} meta={meta} turb={turb} rows={data || [r]} std={std} certifTxt={certifTxt} cd={cd} pop={pjCtx && pjCtx.openPop ? v => pjCtx.openPop(v, pj) : null} onTurb={goTurb}
          mVals={mVals} supOn={supOn} elements={elementsOf(doc)} appros={orcAppros} onOrc={onOrcCaisses} /></Insert>}
    </div>
  </section>;
}
