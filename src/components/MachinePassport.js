// v393 (maquette v393-passeport-machine.html, piste B « passeport » validée : « Oui lot 1 ») : Manager › Projets › Machines ORC en trois vues.
// v404 (maquette v407-passeport-complet.html validée : « Go, code-la ») : Passeport = le passeport complet d'une machine (PassportFull.js, une
// seule page qui se lit de haut en bas, avec la fiche de lancement de fab) · S/N et états · Réglages du passeport (PassportSettings.js :
// composants, références turbine, dimensions et poids par gamme, choix électriques) — remplace « Standards par gamme ».
import React, { useCallback, useEffect, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MachinesDemoCtx } from "../machinesCtx";
import { T, FZ, btn, glassPanel } from "../theme";
import { AF } from "../autoFocusOk";
import { getPjMeta, PjPlate, orcChefsOf } from "../pjMeta";
import { Segmented, useSheetJS, selInk } from "./SharedUI";
import { PageGuard } from "./PageGuard";
import { askConfirm } from "../confirm";
import { useMachines, useProdTurbines, useAchats, useTestsDoc, useSav } from "../useAppData";
import { parseConfigTable, parseReference, importPlan } from "../passport";
import { PASS_PHASES, phaseOfEtat, sortOpts } from "../launchFab";
import { PassportBook } from "./PassportBook";
import { legacyRows, confAllRows } from "../legacyMachines";
import { probeStart, probe, probeTime } from "../perfProbe";
import { isOwner } from "../roles";
import { PassportSettings } from "./PassportSettings";
import { PassportConfigs } from "./PassportConfigs"; // v547
import { peekPassPj, takePassPj, openPassPj, forgetPassPj } from "../navBack"; // v671 : retour depuis Turbines
import { PassportHome } from "./PassportHome"; // v673 : accueil de Passeport ORC
import { pushRecentPass } from "../passportHome";
import { useIsPhone } from "../useIsPhone"; // v838 : Passeport au téléphone

const field = () => ({ padding: "4px 8px", minHeight: 32, borderRadius: 8, border: "1px solid " + T.fieldLine, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box" });
const LS = "enogia_mach_sub";
const PH_LABEL = Object.fromEntries(PASS_PHASES);

// galerie ?demo : passeport en mémoire, jamais lu ni écrit dans Firestore (contexte dans machinesCtx.js)
export { MachinesDemoCtx };
export function MachinesHub({ data, canEdit, authorName, serie, certifs, savePjMetaOverride }) {
  const [sub, setSubS] = useState(() => (peekPassPj() || openPassPj() ? "pass" : "home")); // v673 (« quand on arrive sur Passeport ORC, propose-moi une page d'accueil ») : on arrive toujours sur l'accueil
  const setSub = v => { setSubS(v); if (v !== "pass") forgetPassPj(); try { localStorage.setItem(LS, v); } catch (e) { /* stockage indisponible */ } };
  const demo = useContext(MachinesDemoCtx), live = useMachines(sub !== "liste" && !demo, authorName);
  const { machinesDoc, machinesApi } = demo || live;
  const [pick0, setPick0] = useState(() => takePassPj() || openPassPj()); // v547 : PJ ouvert depuis Configurations ; v671 : ou rouvert au retour de Turbines
  // v597 (demandé : « Passeport ORC : pouvoir filtrer par CdP ORC, par gamme ») : filtres communs au Passeport et aux Configurations
  const [cdp, setCdp] = useState("*"), [gam, setGam] = useState("*");
  const base = useMemo(() => (data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && !/X{2,}/i.test(r.pj)), [data]);
  const cdpOf = r => orcChefsOf(getPjMeta(r.pj, r));
  const cdps = useMemo(() => sortOpts([...new Set(base.flatMap(r => orcChefsOf(getPjMeta(r.pj, r))))].filter(Boolean)), [base]);
  const gams = useMemo(() => sortOpts([...new Set(base.map(r => r.gamme).filter(Boolean))]), [base]);
  const keep = r => (cdp === "*" || cdpOf(r).includes(cdp)) && (gam === "*" || r.gamme === gam);
  const selS = selInk(); // v724 (Encre, point 1)
  const labS = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink500 };
  // Turbines, Achats / Appro, Tests et SAV sont lus (lecture seule) pour remplir le passeport
  const liveOn = (sub === "pass" || sub === "home") && !demo, prod = useProdTurbines((liveOn || sub === "conf") && !demo ? true : null, authorName), ach = useAchats(sub !== "liste" && !demo ? true : null, authorName);
  const tst = useTestsDoc(liveOn ? true : null, authorName), sv = useSav((liveOn || sub === "conf") && !demo ? true : null, authorName);
  const prodDoc = demo ? demo.prodDoc : prod.prodDoc, achatsDoc = demo ? demo.achatsDoc : ach.achatsDoc, testsDoc = demo ? demo.testsDoc : tst.testsDoc, savDoc = demo ? demo.savDoc : sv.savDoc;
  // v634 (demandé : « tous les projets, même ceux du parc SAV, du début à la fin ») : Configurations = planning + parc SAV (avant l'ordo)
  // + machines connues seulement du passeport (reprises du tableau de configuration)
  // v640 : relevé des temps de Configurations (remis à zéro à chaque ouverture de la sous-page ; affiché pour le propriétaire)
  const phone = useIsPhone(), [fOpen, setFOpen] = useState(false);
  const lastSub = useRef(""); if (sub === "conf" && lastSub.current !== "conf") probeStart("Passeport ORC › Configurations du Parc Machines"); lastSub.current = sub;
  const kb = d => { if (!isOwner() || !d) return ""; try { return Math.round(JSON.stringify(d).length / 1024) + " ko"; } catch (e) { return ""; } };
  useEffect(() => { if (sub === "conf" && machinesDoc) probe("Données reçues : passeport (machines)", null, kb(machinesDoc)); }, [machinesDoc, sub]);
  useEffect(() => { if (sub === "conf" && savDoc) probe("Données reçues : SAV (parc)", null, kb(savDoc)); }, [savDoc, sub]);
  useEffect(() => { if (sub === "conf" && prodDoc) probe("Données reçues : Production turbines", null, kb(prodDoc)); }, [prodDoc, sub]);
  useEffect(() => { if (sub === "conf" && data) probe("Données reçues : planning", null, data.length + " lignes"); }, [data, sub]);
  const confRows = useMemo(() => probeTime("Liste des machines (planning + parc SAV + passeport)", () => confAllRows(data, savDoc && savDoc.parc, machinesDoc), r => r.length + " machines"), [data, savDoc, machinesDoc]);
  // v635 (« ça bug sur les pages configurations, tout se fige ») : liste filtrée stable, sinon tout le tableau se recalcule à chaque rendu
  const confData = useMemo(() => confRows.filter(keep), [confRows, cdp, gam]); // eslint-disable-line react-hooks/exhaustive-deps -- keep ne lit que cdp et gam (listés)
  const openConf = useCallback(pj => { setPick0(pj); setSub("pass"); }, []);
  const homeOld = useMemo(() => (sub === "home" ? legacyRows(data, savDoc && savDoc.parc) : []), [sub, data, savDoc]);
  return <div>
    <div className="e-tb" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
      {/* v838 (lot 2 du téléphone) : libellés courts, CdP ORC et gamme derrière « Filtres » au téléphone */}
      <Segmented label="Vue" size="md" value={sub} onChange={setSub} options={[["home", "Accueil"], ["pass", "Passeport"], ["conf", phone ? "Configurations" : "Configurations du Parc Machines"], ["std", phone ? "Réglages" : "Réglages du passeport"]]} />
      {phone && (sub === "pass" || sub === "conf") && <button type="button" onClick={() => setFOpen(v => !v)} aria-expanded={fOpen} style={{ ...btn("ghost", "sm"), minHeight: 44 }}>Filtres{cdp !== "*" || gam !== "*" ? " · " + [cdp, gam].filter(x => x !== "*").join(", ") : ""}</button>}
      {(sub === "pass" || sub === "conf") && (!phone || fOpen) && <>
        <label style={labS}>CdP ORC<select value={cdp} onChange={e => setCdp(e.target.value)} className="e-sel" style={selS}><option value="*">Tous</option>{cdps.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        <label style={labS}>Gamme<select value={gam} onChange={e => setGam(e.target.value)} className="e-sel" style={selS}><option value="*">Toutes</option>{gams.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        {(cdp !== "*" || gam !== "*") && <button type="button" onClick={() => { setCdp("*"); setGam("*"); }} style={{ border: "none", background: "transparent", color: T.accentInk, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", minHeight: 24, padding: 0, position: "relative" }}>Tout effacer</button>}</>}
      {sub === "pass" && machinesDoc && !phone && <span style={{ fontSize: 12, color: T.ink500 }}>Toute la vie de la machine, de l'arrivée dans l'outil au SAV</span>}
    </div>
    {sub === "liste" ? serie : !machinesDoc ? <div style={{ color: T.ink500, fontSize: FZ.sm, padding: 20 }}>Chargement du passeport…</div>
      : sub === "home" ? <PassportHome data={data} old={homeOld} doc={machinesDoc} achatsDoc={achatsDoc} onOpen={openConf} onConf={() => setSub("conf")} />
      : sub === "conf" ? <PassportConfigs data={confData} gLabel={gam === "*" ? "" : gam} prodDoc={prodDoc} achatsDoc={achatsDoc} savDoc={savDoc} doc={machinesDoc} api={machinesApi} canEdit={canEdit} authorName={authorName} onOpen={openConf} saveSn={savePjMetaOverride} />
      : sub === "pass" ? <PassportView key={(pick0 || "-") + "|" + cdp + "|" + gam} pick0={pick0} keep={keep} prodDoc={prodDoc} achatsDoc={achatsDoc} testsDoc={testsDoc} savDoc={savDoc} data={data} doc={machinesDoc} api={machinesApi} canEdit={canEdit} authorName={authorName} certifs={certifs} />
      : <PassportSettings data={data} doc={machinesDoc} api={machinesApi} canEdit={canEdit} achatsDoc={achatsDoc} authorName={authorName} importer={<ConfigImport doc={machinesDoc} api={machinesApi} authorName={authorName} />} />}
  </div>;
}

// liste des machines (plaque, point rouge = achat en retard, phase en cours) + passeport de la machine choisie
function lateAchat(achatsDoc, pj) {
  if (!achatsDoc) return false;
  const t = new Date().toISOString().slice(0, 10), ids = new Set(Object.values(achatsDoc.projets || {}).filter(f => f && String(f.machine || "").trim() === pj).map(f => f.id));
  if (!ids.size) return false; const po = achatsDoc.po || {};
  return Object.values(achatsDoc.lignes || {}).some(l => { const p = l && ids.has(l.projetId) && l.poId && po[l.poId]; return p && !p.annule && p.statut !== "livre" && p.dateLivraison && String(p.dateLivraison).slice(0, 10) < t; });
}
// v517 (maquette v517-passport.html validée : « Go » ; « liste des machines à gauche qui doit disparaître pour laisser la place au passport ») :
// la machine se choisit en haut — ‹ › machine précédente / suivante, liste cherchable (PJ, client, S/N), En cours / Expédiées / Avant l'ordo.
function MachinePick({ r, list, all, scope, setScope, hasOld, onPick, late }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [pos, setPos] = useState(null), btnRef = useRef(null);
  const label = x => x.legacy ? x.pj + " " + x.nomProjet + " " + (x.sn || []).join(" ") : x.pj + " " + (getPjMeta(x.pj, x).nomProjet || "") + " " + (getPjMeta(x.pj, x).numSerie || "");
  const nomOf = x => { const n = x.legacy ? x.nomProjet : getPjMeta(x.pj, x).nomProjet; return n && n !== "—" ? n : ""; };
  const shown = (q ? all : list).filter(x => !q || label(x).toLowerCase().includes(q.toLowerCase()));
  const i = list.findIndex(x => x.pj === r.pj), step = d => { const n = list.length; if (!n) return; onPick(list[((i < 0 ? 0 : i + d) % n + n) % n].pj); };
  const show = () => { const b = btnRef.current && btnRef.current.getBoundingClientRect(); setPos(b ? { left: b.left, top: b.bottom + 6, width: Math.max(380, b.width) } : null); setQ(""); setOpen(true); };
  const pick = pj => { setOpen(false); onPick(pj); };
  const nom = nomOf(r);
  return <div className="pb-pickw" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0, flex: "1 1 640px" }}>
    <span className="pb-pick">{/* v777 : ‹ machine › toujours sur une ligne */}
<button type="button" className="pb-nav" onClick={() => step(-1)} disabled={list.length < 2} aria-label="Machine précédente" title={list.length < 2 ? "Une seule machine dans ce filtre" : undefined}>‹</button>
    <button ref={btnRef} type="button" className="pb-combo" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? setOpen(false) : show())} aria-label={"Machine : " + r.pj + (nom ? " " + nom : "") + ". Choisir une autre machine"}>
      <PjPlate pj={r.pj} etat={r.legacy ? false : r.etat} />
      <span style={{ fontWeight: 500, color: T.ink900, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nom || "—"}</span>
      <span className="pb-combo-ph" style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{r.legacy ? "parc SAV" : PH_LABEL[phaseOfEtat(r.etat)]}</span>
      <span className="pb-combo-ph" aria-hidden="true" style={{ marginLeft: "auto", color: T.ink500, fontSize: 12, whiteSpace: "nowrap" }}>▾ chercher</span>
    </button>
    <button type="button" className="pb-nav" onClick={() => step(1)} disabled={list.length < 2} aria-label="Machine suivante" title={list.length < 2 ? "Une seule machine dans ce filtre" : undefined}>›</button></span>
    <span className="pb-scope"><Segmented label="Machines" value={scope} onChange={setScope} options={[["open", "En cours · " + all.filter(x => !x.legacy && x.etat !== "SHIPPED").length], ["ship", "Expédiées"], ...(hasOld ? [["old", "Avant l'ordo"]] : [])]} /></span>
    {open && pos && createPortal(<div style={{ position: "fixed", inset: 0, zIndex: 900 }} onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}
      onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}>
      <div role="dialog" aria-modal="true" aria-label="Choisir une machine" style={{ position: "fixed", left: Math.max(8, Math.min(pos.left, window.innerWidth - pos.width - 8)), top: pos.top, width: Math.min(pos.width, window.innerWidth - 16), maxHeight: "min(60dvh, 520px)", display: "flex", flexDirection: "column", ...glassPanel(), border: "none", borderRadius: 16, padding: 8, boxSizing: "border-box", fontFamily: T.font, color: T.ink900 }}>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} autoFocus={AF} placeholder="PJ, client, S/N" aria-label="Rechercher une machine"
          onKeyDown={e => { if (e.key === "Enter" && shown[0]) pick(shown[0].pj); }} style={{ ...field(), width: "100%", minHeight: 36, marginBottom: 6 }} />
        <div role="listbox" aria-label="Machines" style={{ overflow: "auto", minHeight: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {shown.map(x => <button key={x.pj} type="button" role="option" aria-selected={x.pj === r.pj} className="e-hov" onClick={() => pick(x.pj)}
            style={{ all: "unset", position: "relative", boxSizing: "border-box", cursor: "pointer", borderRadius: 8, padding: "6px 8px", background: x.pj === r.pj ? T.surfaceAlt : "transparent", "--e-hov-bg": T.surfaceAlt, display: "flex", alignItems: "center", gap: 8, minHeight: 40 }}>
            <PjPlate pj={x.pj} etat={x.legacy ? false : x.etat} />
            <span style={{ fontSize: 13, color: T.ink900, minWidth: 0, flex: 1 }}>{nomOf(x)}</span>
            {late.has(x.pj) && <span style={{ fontSize: 12, color: T.red600, whiteSpace: "nowrap" }}>achat en retard</span>}
            <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{x.legacy ? "parc SAV" : PH_LABEL[phaseOfEtat(x.etat)]}</span>
          </button>)}
          {!shown.length && <span style={{ fontSize: 13, color: T.ink500, padding: 8 }}>Aucune machine</span>}
        </div>
      </div>
    </div>, document.body)}
  </div>;
}

function PassportView({ pick0, keep, data, doc, api, canEdit, authorName, prodDoc, achatsDoc, testsDoc, savDoc, certifs }) {
  // v413 : + machines du parc SAV sorties avant l'ordo (legacy : pas d'infos d'ordo ni de tests)
  const old = useMemo(() => legacyRows(data, savDoc && savDoc.parc), [data, savDoc]);
  const rows = useMemo(() => [...(data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && !/X{2,}/i.test(r.pj)), ...old]
    .sort((a, b) => String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true })), [data, old]);
  const [scope, setScope] = useState(() => { const r0 = pick0 && (data || []).find(x => x.pj === pick0); return r0 && r0.etat === "SHIPPED" ? "ship" : "open"; }), [sel, setSel] = useState(pick0 || null);
  const inScope = r => (scope === "old" ? !!r.legacy : scope === "open" ? r.etat !== "SHIPPED" && !r.legacy : r.etat === "SHIPPED" && !r.legacy);
  const list = rows.filter(r => inScope(r) && (!keep || keep(r))), allK = keep ? rows.filter(keep) : rows;
  const late = useMemo(() => { const m = new Set(); rows.forEach(r => { try { if (lateAchat(achatsDoc, r.pj)) m.add(r.pj); } catch (e) { /* donnée inattendue : ignorée */ } }); return m; }, [rows, achatsDoc]);
  const r = allK.find(x => x.pj === sel) || list[0] || allK[0] || null;
  useEffect(() => { if (r && r.pj) pushRecentPass(r.pj); }, [r && r.pj]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand on change de PJ
  if (!r) return <div style={{ color: T.ink500 }}>{keep && rows.length ? "Aucune machine pour ce CdP ORC et cette gamme." : "Aucune machine dans le planning."}</div>;
  const picker = <MachinePick r={r} list={list} all={allK} scope={scope} setScope={v => { setScope(v); setSel(null); }} hasOld={old.length > 0} onPick={setSel} late={late} />;
  return <PageGuard key={r.pj} name={"Passeport " + r.pj}><PassportBook data={data} prodDoc={prodDoc} achatsDoc={achatsDoc} testsDoc={testsDoc} savDoc={savDoc} r={r} doc={doc} api={api} canEdit={canEdit} authorName={authorName} certifs={certifs} picker={picker} /></PageGuard>;
}

// Import du « Tableau configuration machines » (export Excel, onglets Tableau et Référence) : aperçu, puis enregistrement.
// Rien de ce qui a déjà été saisi dans le Cockpit n'est écrasé.
function ConfigImport({ doc, api, authorName }) {
  const ready = useSheetJS(), ref = useRef(null), [msg, setMsg] = useState("");
  const pick = async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      const wb = window.XLSX.read(await f.arrayBuffer(), { type: "array" });
      const sheet = n => { const k = wb.SheetNames.find(x => x.toLowerCase().replace(/é/g, "e").startsWith(n)); return k ? window.XLSX.utils.sheet_to_json(wb.Sheets[k], { header: 1, defval: "" }) : []; };
      const table = parseConfigTable(sheet("tableau")), reference = parseReference(sheet("reference"));
      const plan = importPlan(doc, table, reference, authorName);
      const nM = Object.keys(table.machines).length;
      if (!nM && !Object.keys(reference).length) { setMsg("Aucun onglet « Tableau » ni « Référence » reconnu dans ce fichier."); return; }
      const ok = await askConfirm({ title: "Importer le tableau de configuration ?", confirmLabel: "Importer",
        message: nM + " machine" + (nM > 1 ? "s" : "") + " lue" + (nM > 1 ? "s" : "") + ", " + plan.nVals + " valeur" + (plan.nVals > 1 ? "s" : "") + " à reprendre sur " + plan.nPj + " passeport" + (plan.nPj > 1 ? "s" : "") + " ; " + Object.keys(reference).length + " standard" + (Object.keys(reference).length > 1 ? "s" : "") + " de gamme (" + plan.nStd + " complété" + (plan.nStd > 1 ? "s" : "") + "). Ce qui est déjà saisi dans le Cockpit n'est pas écrasé." + (table.unknown.length ? " Colonnes non reprises : " + table.unknown.slice(0, 6).join(", ") + "." : "") });
      if (!ok) return;
      const done = await api.saveImport(plan.pass, plan.standards);
      setMsg(done ? "Import terminé : " + plan.nVals + " valeurs reprises" : "L'import n'a pas été enregistré");
    } catch (x) { setMsg("Import impossible : " + (x && x.message)); }
  };
  return <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
    <button type="button" disabled={!ready} onClick={() => ref.current && ref.current.click()} title="Export Excel du Google Sheets « Tableau configuration machines » (onglets Tableau et Référence)" style={btn("sec", "sm")}>Importer le tableau de configuration (Excel)</button>
    <input ref={ref} type="file" accept=".xlsx,.xls" aria-label="Fichier Excel du tableau de configuration" style={{ display: "none" }} onChange={pick} />
    {msg && <span role="status" style={{ fontSize: 12, color: /impossible|Aucun|pas été/.test(msg) ? T.red600 : T.emerald600, fontWeight: 500 }}>{msg}</span>}
  </span>;
}

