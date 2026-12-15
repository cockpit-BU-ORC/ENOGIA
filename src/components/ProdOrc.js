// v574 — Page « Production ORC » : réunit Production atelier (v544) et l'app « Checklist Montage » du responsable production, portée en
// kit React par lots (maquettes-design/production-orc/inventaire.md (hors dépôt) = check-list du portage). La partie entre DÉBUT PAGE / FIN PAGE est
// la page du kit : elle reçoit `rows` (planning gelé), `doc` / `api` (document planning/prodAtelier : tâches, réglages), `orc` (collections
// orc_* lues en direct) et `orcApi` (put / del / get / list, filtrés par src/prodOrcSafe.js), `canEdit`, `canFix` (correcteur des temps),
// `owner`, `me`. Après FIN PAGE : la partie du site (accès, correcteurs, import des données d'origine), réservée au propriétaire.
import React, { useEffect, useMemo, useRef, useState } from "react"; // eslint-disable-line no-unused-vars -- la page du kit peut se servir de chacun
import { T, FZF } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";
import { ORC_LABEL, readOrcExport, planOrcImport, referenceDoc } from "../prodOrcSafe";
import { askConfirm } from "../confirm";
import { saveModel, machineKey } from "../prodorc/view3dModel"; // v583 : modèles 3D permanents d'une gamme
import { stepsOf } from "../prodorc/model";
import { MontageSection } from "../prodorc/MontageSection"; // v575 : lot 1 (montage)
import { useTerrain } from "../prodorc/useTerrain"; // v576 : lot 2 (terrain)
import { TerrainTab, NotifBell } from "../prodorc/Terrain";
import { StockTab } from "../prodorc/Stock"; // v577 : lot 3a (logistique)
import { CaissesTab } from "../prodorc/Caisses"; // v578 : lot 3b (caisses atelier)
import { Dashboard } from "../prodorc/Dashboard"; // v579 : lot 4a (tableau de bord, correction des temps)
import { rwLabel } from "../prodorc/Montage";
import { PlanningTab, PlanTv } from "../prodorc/Planning"; // v580 : lot 4b (planning de production, écran TV, compétences)
import { isPlanEditor, teamOf } from "../prodorc/planModel";
import { VsmTab } from "../prodorc/Vsm";
import { WithColF, FTh, FBar } from "../prodorc/colFilter"; // v594 : filtres de colonne
import { ORC_SUBS, ORC_SUB_IDS } from "../prodorc/subs"; // v628
import { AtelierTab } from "../prodorc/Atelier"; // v584 : lot 5c (atelier 3D en direct, écran TV) // v581 : lot 4c (cartographie de la chaîne de valeur)

// ===== DÉBUT PAGE (kit Production ORC) =====
export const ATELIER_ETATS = ["MONTAGE", "ELEC", "TESTS", "PACKAGING"];
// v765 (maquette v765) : une étape s'écrit par sa phase (règle V655), une date en mots
export const ETAT_LABEL = { MONTAGE: "Production", ELEC: "Production", TESTS: "Tests", PACKAGING: "Packing" };
const PHASE_DOT = { get MONTAGE() { return T.navy900; }, get ELEC() { return T.navy900; }, get TESTS() { return T.amber500; }, get PACKAGING() { return T.emerald600; } };
const fdP = iso => { if (!iso) return "—"; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); if (isNaN(d)) return "—"; const o = { day: "numeric", month: "short" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString("fr-FR", o); };
const Phase = ({ etat }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 7, background: PHASE_DOT[etat] || T.ink300 }} />{ETAT_LABEL[etat] || etat}</span>;
const daysP = (a, b) => Math.round((new Date(String(a).slice(0, 10) + "T12:00:00") - new Date(String(b).slice(0, 10) + "T12:00:00")) / 864e5);
export function atelierRows(rows, today) {
  const L = rows || [];
  return {
    inShop: L.filter(r => ATELIER_ETATS.includes(r.etat)).slice().sort((a, b) => String(a.depart || "9").localeCompare(String(b.depart || "9"))),
    coming: L.filter(r => !ATELIER_ETATS.includes(r.etat) && r.etat !== "SHIPPED" && r.arrivee && daysP(r.arrivee, today) <= 42).slice().sort((a, b) => String(a.arrivee).localeCompare(String(b.arrivee))),
  };
}
const cardP = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btnP = (pri) => ({ border: pri ? "none" : "1px solid " + T.line, background: pri ? T.navy900 : "transparent", color: pri ? T.onFill : T.ink900, borderRadius: 10, minHeight: 32, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer" });
const inpP = () => ({ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 32, padding: "0 8px", boxSizing: "border-box" });
const thP = { textAlign: "left", fontSize: 12, fontWeight: 500, get color() { return T.ink500; }, padding: "6px 8px", get borderBottom() { return "1px solid " + T.line; } }; // v624 : accesseurs (clair / sombre)
const tdP = { padding: "8px", get borderBottom() { return "1px solid " + T.line; }, fontVariantNumeric: "tabular-nums" }; // v624 : accesseurs (clair / sombre)
// modules de l'app d'origine en cours de portage (lots 4 et 5 ; montage v575, terrain v576, logistique v577-v578) : affichés pour que rien ne soit oublié
const MODULES = [["Pilotage", "Classement des fournisseurs (avec la qualité fournisseur, plus tard)"],
  ["3D", "Modèle 3D de l'étape 3 du cycle ORC (fichier à fournir, s'importe dans les réglages de la page)"]];

// v628 : sous-pages = sélecteur du site (ui.PlanSwitch, comme SAV / MES) en haut à droite de l'en-tête, et sous-menus du menu latéral
// (sub / onSub fournis par le site) ; dans l'aperçu du kit (sans ui.PlanSwitch), une rangée d'onglets simple. Remplace le bouton « Menu » (v624).
function SubTabs({ value, views, onGo }) {
  return <div role="tablist" aria-label="Sous-pages : Production ORC" style={{ display: "flex", gap: 16, borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
    {views.map(v => <button key={v.id} type="button" role="tab" aria-selected={value === v.id} onClick={() => onGo(v.id)} style={{ border: "none", background: "transparent", padding: "8px 0", minHeight: 36, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: value === v.id ? 600 : 500, color: value === v.id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (value === v.id ? T.ink900 : "transparent") }}>{v.l}{v.badge ? " · " + v.badge : ""}</button>)}
  </div>;
}

export function ProdOrc({ doc, api, rows, canEdit, owner, me, orc, orcApi, canFix, ui, meMail, sub, onSub, appros, onAchats }) {
  // v628 : sous-page tenue par le site (adresse, menu latéral) quand il la fournit
  const [tab0, setTab0] = useState("montages"), tab = ORC_SUB_IDS.includes(sub) ? sub : tab0, setTab = v => { setTab0(v); if (onSub) onSub(v); };
  const [t, setT] = useState(""), [pj, setPj] = useState(""), [undo, setUndo] = useState(null);
  // v576 : terrain partagé (checklist, onglet Terrain, cloche) ; ouverture d'un montage depuis une alerte ou une notification
  const terrain = useTerrain({ orc, orcApi, ui, meMail }), [openReq, setOpenReq] = useState(null);
  const openSession = (id, si) => { setTab("montages"); setOpenReq({ id, si, n: Date.now() }); };
  const ref0 = orc && orc.config && orc.config.reference, bellFor = ((ref0 && ref0.NOTIF_TO) || []).concat(terrain.cfg.L1, terrain.cfg.L2).map(x => String(x).toLowerCase()).includes(String(meMail || "").toLowerCase());
  const openAndons = terrain.andonList.filter(a => !a.resolvedAt).length;
  // v587 : badge « en cours » de l'en-tête (sessionBadge de l'origine) — montage ouvert sur cet appareil, technicien ; toucher = le rouvrir
  const [activeId, setActiveId] = useState(() => (ui && ui.lsGet && ui.lsGet("enogia_orc_active")) || "");
  const activeS = activeId ? terrain.sessionsAll.find(x => String(x.id) === String(activeId)) : null;
  const badge = activeS && !activeS.completed ? <button type="button" onClick={() => openSession(activeS.id)} title="Rouvrir le montage en cours sur cet appareil"
    style={{ border: "1px solid " + T.line, background: T.card, color: T.ink900, borderRadius: 999, minHeight: 36, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}>
    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 8, background: T.emerald600 }} />En cours : <b style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{(activeS.projet && activeS.projet !== "–" ? activeS.projet : activeS.serie) || "montage"}</b>{activeS.op && activeS.op !== "–" ? " · " + activeS.op : ""}</button> : null;
  // v580 : planning de production — éditeurs = PLAN_EDITORS de la référence et le propriétaire ; écran TV en plein écran
  const canPlan = !!(owner || isPlanEditor(ref0, meMail)), [tv, setTv] = useState(false);
  const corrAll = (orc && orc.timeCorrections) || {};
  const tvCtx = useMemo(() => ({ ref: ref0, sessions: terrain.sessionsAll, tasks: Object.entries((orc && orc.planning) || {}).map(([id, v]) => ({ ...v, id })), team: teamOf(orc && orc.planConfig && orc.planConfig.team, ref0),
    byId: Object.fromEntries(terrain.sessionsAll.map(x => [String(x.id), x])), corr: (orc && orc.timeCorrections) || {}, andon: terrain.andonList }), [orc, ref0, terrain.sessionsAll, terrain.andonList]);
  // v577 : bac ouvert (lien d'étiquette ?stk=…) ; machines en montage proposées pour une sortie de stock
  const [bin, setBin] = useState(null);
  useEffect(() => { const id = ui && ui.takeParam && ui.takeParam("stk"); if (id) { setTab("stock"); setBin({ id }); } }, [ui]); // eslint-disable-line react-hooks/exhaustive-deps -- une seule fois, à l'ouverture
  // v582 : QR code d'une machine (?p=prodatelier&s=<id du montage>) → sa checklist s'ouvre (openSessionFromUrl de l'origine)
  useEffect(() => { const sid = ui && ui.takeParam && ui.takeParam("s"); if (sid) openSession(sid); }, [ui]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand ui arrive : le paramètre ne se lit qu'une fois
  const machinesOut = useMemo(() => Object.values((orc && orc.sessions) || {}).filter(s => s && Array.isArray(s.steps) && s.steps.some(st => (st.items || []).some(it => !it.opDone))).map(s => (s.projet && s.projet !== "–" ? s.projet : "") || (s.serie && s.serie !== "–" ? s.serie : "")).filter(Boolean), [orc]);
  const alertStock = terrain.stockList.filter(a => a.qty == null ? false : a.manque || a.qty <= 0 || (!a.commande && (a.forceOrder || a.qty <= (a.seuil || 0)))).length;
  const today = new Date().toLocaleDateString("sv-SE");
  const { inShop, coming } = useMemo(() => atelierRows(rows, today), [rows, today]);
  const taches = Object.entries((doc && doc.taches) || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => (a.done - b.done) || String(a.at || "").localeCompare(String(b.at || "")));
  // montages en cours = au moins une sous-étape pas encore validée OP (comme le suivi de l'origine)
  const enCours = useMemo(() => Object.values((orc && orc.sessions) || {}).filter(s => s && Array.isArray(s.steps) && s.steps.some(st => (st.items || []).some(it => !it.opDone))), [orc]);
  const add = () => { if (!t.trim()) return; api.put("taches", "t" + Date.now().toString(36), { t: t.trim(), pj, done: false, at: new Date().toISOString(), by: me || "" }); setT(""); setPj(""); };
  const counts = { montages: enCours.length, atelier: inShop.length, arrivees: coming.length, terrain: openAndons, stock: alertStock, taches: taches.filter(x => !x.done).length };
  const narrow = tab === "montages"; // écrans de montage centrés (colonne de l'origine)
  const views = ORC_SUBS.filter(([id]) => id !== "reglages" || owner).map(([id, l]) => ({ id, l, badge: counts[id] || 0, badgeBad: id === "terrain" })), Switch = ui && ui.PlanSwitch;
  return (<div style={{ display: "flex", flexDirection: "column", gap: 14, fontFamily: T.font, color: T.ink900 }}>
    <PageHead title="Production ORC" sub="Montage des machines, atelier, stock et pilotage de la production" right={<span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>{orc && badge}{orc && (bellFor || terrain.notifs.length > 0) && <NotifBell ui={ui} list={terrain.notifs} me={meMail} onRead={terrain.markRead} onReadAll={() => terrain.notifs.forEach(terrain.markRead)} onOpen={n => openSession(n.sessionId, n.si)} />}{Switch && <Switch label="Sous-pages : Production ORC" value={tab} onGo={setTab} tools={[]} views={views} />}</span>} />
    {!Switch && <SubTabs value={tab} views={views} onGo={setTab} />}
    {/* v629 : sous-page Réglages = bloc du site (accès, correcteurs, import des données), affiché sous la page par le Cockpit */}
    {tab === "reglages" && <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink500 }}>Réglages de la page : accès, correcteurs des temps et import des données (propriétaire)</p>}
    {tab === "montages" && (orc ? <div style={{ width: "100%", maxWidth: narrow ? 1240 : undefined, margin: "0 auto" }}><MontageSection orc={orc} orcApi={orcApi} ui={ui} meMail={meMail} canFix={canFix} me={me} terrain={terrain} openReq={openReq} onActive={setActiveId} onDash={() => setTab("pilotage")} /></div>
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement des montages…</p></div>)}
    {tab === "terrain" && (orc ? <TerrainTab ui={ui} ref0={ref0} sessions={terrain.sessionsAll} terrain={terrain} stepsOf={terrain.stepsOf} modelNameOf={terrain.modelNameOf} canManage={terrain.canManage} canEditDates={canFix} onOpenSession={openSession} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "stock" && (orc ? <StockTab terrain={terrain} orcApi={orcApi} ui={ui} ref0={ref0} machines={machinesOut} bin={bin} setBin={setBin} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "caisses" && (orc ? <CaissesTab ref0={ref0} terrain={terrain} orc={orc} orcApi={orcApi} ui={ui} sessions={terrain.sessionsAll} me={meMail} rows={rows} appros={appros} canPrio={!!(owner || canFix)} onAchats={onAchats} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "planning" && (orc ? <PlanningTab ref0={ref0} orc={orc} orcApi={orcApi} terrain={terrain} ui={ui} meMail={meMail} canPlan={canPlan} corr={corrAll} onTv={() => setTv(true)} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tv && orc && <PlanTv ctx={tvCtx} ui={ui} onClose={() => setTv(false)} />}
    {tab === "pilotage" && (orc ? <Dashboard ref0={ref0} orc={orc} orcApi={orcApi} terrain={terrain} ui={ui} meMail={meMail} canFix={canFix} onOpenSession={openSession} onStock={() => setTab("stock")} onPlanning={() => setTab("planning")} rwLabel={rwLabel} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "atelier3d" && (orc ? <AtelierTab ref0={ref0} orc={orc} orcApi={orcApi} terrain={terrain} ui={ui} onOpenSession={openSession} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "vsm" && (orc ? <VsmTab ref0={ref0} orc={orc} orcApi={orcApi} ui={ui} canEdit={canPlan || !!canFix} />
      : <div style={cardP()}><p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Chargement…</p></div>)}
    {tab === "atelier" && <div style={cardP()}>
      <b style={{ display: "block", fontSize: FZF.md, fontWeight: 600, marginBottom: 6 }}>À l'atelier <span style={{ fontSize: FZF.sm, fontWeight: 400, color: T.ink500 }}>{inShop.length} machine{inShop.length > 1 ? "s" : ""}</span></b>
      {inShop.length ? <WithColF rows={inShop} sortBy={{ pj: r => r.pj, tests: r => r.tests, dep: r => r.depart }} getters={{ client: r => r.nomProjet, gamme: r => r.gamme, etape: r => ETAT_LABEL[r.etat] || r.etat }}>{fc => <><FBar fc={fc} labels={{ client: "Client", gamme: "Gamme", etape: "Phase" }} />{ui && ui.isPhone && ui.isPhone() ? <ul aria-label="Machines à l'atelier" style={{ listStyle: "none", margin: 0, padding: 0 }}>{/* v850 (lot 9 téléphone) : une machine = une ligne de carte */}
        {fc.rows.map(r => <li key={r.pj} style={{ borderTop: "1px solid " + T.line, padding: "10px 0" }}><div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontFamily: T.fontMono, fontWeight: 500 }}>{r.pj}</b><span style={{ flex: 1, minWidth: 0, fontSize: 15 }}>{r.nomProjet || "—"}</span><span style={{ fontSize: 13, color: T.ink700 }}>{r.gamme || ""}</span></div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 4, fontSize: 13, color: T.ink700 }}><Phase etat={r.etat} /><span>tests {r.etat === "PACKAGING" && r.tests ? "✓ " + fdP(r.tests) : fdP(r.tests)}</span><span>départ {fdP(r.depart)}</span></div></li>)}</ul>
        : <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["PJ", "Client", "Gamme", "Phase", "Tests", "Départ"].map(h => ({ PJ: "pj", Tests: "tests", "Départ": "dep" }[h] ? <FTh key={h} label={h} col={{ PJ: "pj", Tests: "tests", "Départ": "dep" }[h]} fc={fc} style={thP} nofilter /> : { Client: "client", Gamme: "gamme", "Phase": "etape" }[h] ? <FTh key={h} label={h} col={{ Client: "client", Gamme: "gamme", "Phase": "etape" }[h]} fc={fc} style={thP} /> : <th key={h} style={thP}>{h}</th>))}</tr></thead>
        <tbody>{fc.rows.map(r => <tr key={r.pj}>{[<b key="p" style={{ fontFamily: T.fontMono, fontWeight: 500 }}>{r.pj}</b>, r.nomProjet || "—", r.gamme || "—", <Phase key="e" etat={r.etat} />, r.etat === "PACKAGING" && r.tests ? "✓ " + fdP(r.tests) : fdP(r.tests), fdP(r.depart)].map((v, i) => <td key={i} style={tdP}>{v}</td>)}</tr>)}</tbody></table></div>}</>}</WithColF>
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune machine à l'atelier</p>}
    </div>}
    {tab === "arrivees" && <div style={cardP()}>
      <b style={{ display: "block", fontSize: FZF.md, fontWeight: 600, marginBottom: 6 }}>Arrivées <span style={{ fontSize: FZF.sm, fontWeight: 400, color: T.ink500 }}>dans les 6 prochaines semaines</span></b>
      {coming.length ? <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr><th style={thP}>PJ</th><th style={thP}>Client</th><th style={thP}>Gamme</th><th style={{ ...thP, textAlign: "right" }}>Arrivée</th></tr></thead>
        <tbody>{coming.map(r => { const d = daysP(r.arrivee, today); return <tr key={r.pj}><td style={{ ...tdP, boxShadow: d < 0 ? "inset 3px 0 0 " + T.red600 : "none" }}><b style={{ fontFamily: T.fontMono, fontWeight: 500 }}>{r.pj}</b></td><td style={tdP}>{r.nomProjet || "—"}</td><td style={tdP}>{r.gamme || "—"}</td>
          <td style={{ ...tdP, textAlign: "right" }}>{fdP(r.arrivee)} <span style={{ color: d < 0 ? T.red600 : T.ink500 }}>· {d < 0 ? -d + " j de retard" : d === 0 ? "aujourd'hui" : "dans " + d + " j"}</span></td></tr>; })}</tbody></table></div>
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune arrivée dans les 6 prochaines semaines</p>}
    </div>}
    {tab === "taches" && <div style={{ ...cardP(), maxWidth: 760 }}>
      <b style={{ display: "block", fontSize: FZF.md, fontWeight: 600, marginBottom: 8 }}>Tâches <span style={{ fontSize: FZF.sm, fontWeight: 400, color: T.ink500 }}>{counts.taches ? counts.taches + " à faire" : "rien à faire"}</span></b>
      {canEdit && <form onSubmit={e => { e.preventDefault(); add(); }} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
        <input aria-label="Nouvelle tâche" value={t} onChange={e => setT(e.target.value)} placeholder="Nouvelle tâche, puis Entrée" style={{ ...inpP(), flex: "1 1 240px" }} />
        <select aria-label="PJ concerné (facultatif)" title="PJ concerné (facultatif)" value={pj} onChange={e => setPj(e.target.value)} style={{ ...inpP(), border: "none", background: "transparent", color: pj ? T.ink900 : T.ink700 }}><option value="">+ PJ</option>{(rows || []).map(r => <option key={r.pj} value={r.pj}>{r.pj}</option>)}</select>
        {t.trim() && <button type="submit" style={btnP(true)}>Ajouter</button>}</form>}
      {taches.length ? taches.map(x => <div key={x.id} className="e-act-scope" style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 38, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}>
        <input type="checkbox" aria-label={"Fait : " + x.t} checked={!!x.done} disabled={!canEdit} onChange={() => api.put("taches", x.id, { ...x, id: undefined, done: !x.done })} />
        <span style={{ flex: 1, color: x.done ? T.ink500 : T.ink900, textDecoration: x.done ? "line-through" : "none" }}>{x.t}</span>
        {x.pj && <span style={{ fontFamily: T.fontMono, fontSize: FZF.xs || 12, color: T.ink500 }}>{x.pj}</span>}
        {canEdit && <button type="button" onClick={() => { api.del("taches", x.id); setUndo(x); }} aria-label={"Retirer : " + x.t} title="Retirer" className="e-act" style={{ ...btnP(false), border: "none", color: T.ink700, minHeight: 28, padding: "0 8px" }}><NavIcon name="close" size={14} /></button>}</div>)
        : <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>Aucune tâche</p>}
      {undo && <div role="status" style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, fontSize: FZF.sm, color: T.ink700 }}>Tâche retirée : {undo.t}
        <button type="button" onClick={() => { const { id, ...rest } = undo; api.put("taches", id, rest); setUndo(null); }} style={btnP(false)}>Annuler</button></div>}
    </div>}
    {tab === "portage" && <div style={{ ...cardP(), display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink700 }}>Les modules de la Checklist Montage arrivent ici lot par lot. Leurs données sont déjà dans le Cockpit dès l'import : rien n'est perdu en attendant</p>
      {MODULES.map(([n, d]) => <div key={n} style={{ display: "flex", gap: 12, alignItems: "baseline", borderTop: "1px solid " + T.line, paddingTop: 8, fontSize: FZF.sm }}><b style={{ width: 90, flexShrink: 0 }}>{n}</b><span style={{ color: T.ink700 }}>{d}</span></div>)}
      {canFix && <p style={{ margin: 0, fontSize: 12, color: T.ink500 }}>Vous êtes correcteur des temps</p>}
    </div>}
  </div>);
}
// ===== FIN PAGE =====

// ── Partie du site (jamais dans le kit), réservée au propriétaire : accès, correcteurs des temps, import des données d'origine
const listOk = a => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(a);
function MailList({ label, hint, list, onSet }) {
  const [v, setV] = useState("");
  const add = () => { const a = v.trim().toLowerCase(); if (!listOk(a) || list.includes(a)) return; onSet([...list, a]); setV(""); };
  return (<div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ fontSize: FZF.sm, fontWeight: 600 }}>{label} · {list.length}</div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {list.map(a => <span key={a} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13, background: T.surface, borderRadius: 999, padding: "2px 4px 2px 10px" }}>{a}
        <button type="button" onClick={() => onSet(list.filter(x => x !== a))} aria-label={"Retirer " + a} style={{ border: "none", background: "transparent", cursor: "pointer", color: T.ink500, minWidth: 24, minHeight: 24 }}><NavIcon name="close" size={12} /></button></span>)}
      <input aria-label={label + " : adresse à ajouter"} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} placeholder="prenom.nom@enogia.com" style={{ ...inpP(), minWidth: 220 }} />
      <button type="button" onClick={add} disabled={!listOk(v.trim().toLowerCase())} title={listOk(v.trim().toLowerCase()) ? undefined : "Saisissez une adresse complète"} style={btnP(false)}>Ajouter</button>
    </div>
    <p style={{ margin: 0, fontSize: 12, color: T.ink500 }}>{hint}</p>
  </div>);
}
// v583 : fichiers intégrés à la page d'origine (modèle 3D du cycle Lub, images des mémos) — extraits hors dépôt par
// `node scripts/orc-extract-assets.js <index.html>` puis importés ici : un .obj devient le modèle permanent d'une étape de gamme,
// assets.json remplit orc_config/assets (une image par clé memoImg)
function Orc3dImport({ orcApi }) {
  const [ref, setRef] = useState(null), [g, setG] = useState(""), [si, setSi] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), objRef = useRef(null), assRef = useRef(null);
  useEffect(() => { let on = true; orcApi.get("config", "reference").then(r => { if (on) setRef(r || {}); }, () => on && setRef({})); return () => { on = false; }; }, [orcApi]);
  const models = Object.entries((ref && ref.MODELS) || {}).filter(([id]) => stepsOf(ref, id).length), steps = g ? stepsOf(ref, g) : [];
  const onObj = async f => { if (!f || !g || si === "") return; if (!/\.obj$/i.test(f.name)) { setMsg("Choisissez un fichier .obj"); return; } setBusy(true); setMsg("Envoi de " + f.name + "…");
    const r = await saveModel(orcApi, "machine", machineKey(g, +si), { name: f.name, ext: "obj", modelId: g, stepIndex: +si }, await f.text()); setBusy(false);
    setMsg(r.error ? "Échec : " + r.error : f.name + " est le modèle 3D de « " + (steps[+si] || {}).name + " » pour " + ((ref.MODELS[g] || {}).name || g)); if (objRef.current) objRef.current.value = ""; };
  const onAssets = async f => { if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch (e) { setMsg("Fichier d'images illisible"); return; }
    const ok = j && typeof j === "object" && Object.values(j).every(v => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(v)); if (!ok) { setMsg("assets.json doit contenir des images (data:image/…)"); return; }
    setMsg((await orcApi.put("config", "assets", j)) ? Object.keys(j).length + " image(s) de mémo importée(s)" : "Images non enregistrées (1 Mo au plus)"); if (assRef.current) assRef.current.value = ""; };
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: FZF.sm }}>
      <select aria-label="Gamme" value={g} onChange={e => { setG(e.target.value); setSi(""); }} style={inpP()}><option value="">Gamme…</option>{models.map(([id, m]) => <option key={id} value={id}>{m.name || id}</option>)}</select>
      <select aria-label="Étape" value={si} disabled={!g} onChange={e => setSi(e.target.value)} style={inpP()}><option value="">Étape…</option>{steps.map((s, i) => <option key={s.id} value={i}>{i + 1}. {s.name}</option>)}</select>
      <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>Modèle .obj<input ref={objRef} type="file" style={{ minHeight: 28 }} accept=".obj" disabled={!g || si === "" || busy} onChange={e => onObj(e.target.files && e.target.files[0])} /></label></div>
    <label style={{ fontSize: FZF.sm, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>Images des mémos (assets.json)<input ref={assRef} type="file" style={{ minHeight: 28 }} accept=".json,application/json" onChange={e => onAssets(e.target.files && e.target.files[0])} /></label>
    {msg && <div role="status" style={{ fontSize: FZF.sm, color: T.ink700 }}>{msg}</div>}</div>;
}

// v626 : une étape de la mise en service (numéro, fichier attendu, où le trouver, état dans le Cockpit)
function Step({ n, title, file, where, state, ok, children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "32px minmax(0,1fr)", gap: 12, borderTop: "1px solid " + T.line, paddingTop: 12 }}>
    <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 32, display: "grid", placeItems: "center", fontWeight: 600, background: ok ? T.emerald600 : T.surface, color: ok ? T.onFill : T.ink900 }}>{ok ? <NavIcon name="check" size={16} /> : n}</span>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}><b style={{ fontSize: FZF.sm, fontWeight: 600 }}>{n}. {title}</b><span style={{ fontSize: 12, fontWeight: 600, color: ok ? T.emerald600 : T.amber600 }}>{state}</span></div>
      <div style={{ fontSize: 13, color: T.ink700 }}>Fichier : <b style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{file}</b></div>
      <div style={{ fontSize: 12, color: T.ink500 }}>{where}</div>
      {children}</div></div>;
}
export function ProdOrcAdmin({ doc, setAccess, setCorrecteurs, orcApi }) {
  const access = doc && Array.isArray(doc.access) ? doc.access : [], corr = doc && Array.isArray(doc.correcteurs) ? doc.correcteurs : [];
  const [plan, setPlan] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(""), [done, setDone] = useState(null);
  const fileRef = useRef(null), refRef = useRef(null);
  // v626 (demandé : « où sont les fichiers ? dans les réglages c'est pas compréhensible ») : état de chaque étape lu dans le Cockpit
  const [st, setSt] = useState(null), [tick, setTick] = useState(0);
  useEffect(() => { let on = true; Promise.all([orcApi.get("config", "reference").catch(() => null), orcApi.list("sessions").catch(() => ({}))])
    .then(([ref, ses]) => { if (on) setSt({ ref: ref ? { at: ref.extractedAt || "", n: Object.keys(ref.MODELS || {}).length } : null, sessions: Object.keys(ses || {}).length }); }); return () => { on = false; }; }, [orcApi, tick]);
  // sauvegarde complète de la Checklist Montage → aperçu (rien n'est écrit)
  const onFile = async f => { setErr(""); setDone(null); setPlan(null); if (!f) return;
    setBusy("Lecture du fichier…"); const r = readOrcExport(await f.text());
    if (r.error) { setErr(r.error); setBusy(""); return; }
    const existing = {}; for (const c of Object.keys(r.exp.collections || {})) { setBusy("Comparaison avec le Cockpit : " + (ORC_LABEL[c] || c) + "…"); existing[c] = await orcApi.list(c); }
    setPlan({ name: f.name, ...planOrcImport(r.exp, existing) }); setBusy(""); };
  const run = async () => { if (!plan || !plan.toWrite) return;
    if (!(await askConfirm({ title: "Importer " + plan.toWrite + " document" + (plan.toWrite > 1 ? "s" : "") + " ?", message: "Les documents gardent leur identifiant d'origine : un document déjà présent est remplacé par celui du fichier, aucun doublon n'est créé. Les documents identiques ne sont pas réécrits.", confirmLabel: "Importer" }))) return;
    const out = [];
    for (const r of plan.rows) { if (!r.write.length) continue; setBusy("Import : " + (ORC_LABEL[r.c] || r.c) + " (0 / " + r.write.length + ")");
      const n = await orcApi.importDocs(r.c, r.write, k => setBusy("Import : " + (ORC_LABEL[r.c] || r.c) + " (" + k + " / " + r.write.length + ")")); out.push([r.c, n]); }
    setBusy(""); setDone(out); setPlan(null); setTick(t => t + 1); if (fileRef.current) fileRef.current.value = ""; };
  // données de référence (étapes des gammes…) extraites du code d'origine
  const onRef = async f => { setErr(""); if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch (e) { setErr("Fichier de référence illisible"); return; }
    const r = referenceDoc(j); if (r.error) { setErr(r.error); return; }
    if (await orcApi.put("config", "reference", r.value)) { setDone([["config", 1]]); setTick(t => t + 1); } else setErr("Données de référence non enregistrées : vérifiez que les règles Firestore sont publiées"); if (refRef.current) refRef.current.value = ""; };
  const ready = st && st.ref && st.sessions > 0;
  const fileBtn = (ref, onPick, label) => <label style={{ ...btnP(true), display: "inline-flex", alignItems: "center", gap: 6, minHeight: 40 }}><NavIcon name="upload" size={15} />{label}
    <input ref={ref} type="file" accept=".json,application/json" onChange={e => onPick(e.target.files && e.target.files[0])} style={{ display: "none" }} /></label>;
  return (<details open={st ? !ready : undefined} style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "10px 16px", fontFamily: T.font, color: T.ink900 }}>
    <summary style={{ cursor: "pointer", fontSize: FZF.sm, fontWeight: 600, minHeight: 28 }}>Réglages de la page (vous seul){st && !ready ? " · données à importer" : ""} · accès {access.length} · correcteurs {corr.length}</summary>
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 10 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <b style={{ fontSize: FZF.md, fontWeight: 600 }}>Mettre les données de la Checklist Montage dans le Cockpit</b>
        <span style={{ fontSize: 13, color: T.ink700 }}>Deux fichiers, dans cet ordre. Chaque import montre d'abord ce qu'il va faire ; le relancer ne crée jamais de doublon. Les données de la bêta et de la production sont séparées : à faire sur chacune</span></div>
      <Step n={1} title="Étapes des gammes" ok={!!(st && st.ref)} state={!st ? "lecture…" : st.ref ? "importées · " + st.ref.n + " gammes" + (st.ref.at ? " · version du " + new Date(st.ref.at).toLocaleDateString("fr-FR") : "") : "à faire"}
        file="reference-production-orc.json" where="Sur votre Bureau. Préparé par Claude à partir de l'index.html du responsable production (gammes, sous-étapes, pièces) : à refaire quand il envoie une nouvelle version de son app">
        <div>{fileBtn(refRef, onRef, st && st.ref ? "Remplacer par un nouveau fichier" : "Choisir le fichier")}</div></Step>
      <Step n={2} title="Montages, stock, planning, modèles 3D" ok={!!(st && st.sessions > 0)} state={!st ? "lecture…" : st.sessions ? st.sessions + " montage" + (st.sessions > 1 ? "s" : "") + " dans le Cockpit" : "à faire"}
        file="enogia-checklist-complet-AAAA-MM-JJ.json" where="Envoyé par le responsable production : dans sa Checklist Montage, « Inventaire des données » puis « Sauvegarde complète ». Plusieurs centaines de Mo (modèles 3D) : l'import peut durer quelques minutes, laissez l'onglet ouvert">
        <div>{fileBtn(fileRef, onFile, "Choisir le fichier")}</div>
        {plan && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["Données", "Documents", "Nouveaux", "Remplacés", "Identiques", "Taille"].map(h => <th key={h} style={thP}>{h}</th>)}</tr></thead>
            <tbody>{plan.rows.map(r => <tr key={r.c}>{[ORC_LABEL[r.c] || r.c, r.n, r.add, r.change, r.same, Math.round(r.bytes / 1000) + " ko"].map((v, i) => <td key={i} style={{ ...tdP, textAlign: i ? "right" : "left" }}>{v}</td>)}</tr>)}</tbody></table></div>
          {(plan.unknown.length > 0 || plan.refused.length > 0) && <div role="alert" style={{ fontSize: FZF.sm, color: T.amber600 }}>{plan.unknown.length ? "Collections inconnues, non importées : " + plan.unknown.join(", ") + ". " : ""}{plan.refused.length ? plan.refused.length + " document(s) refusé(s) : " + plan.refused.slice(0, 3).map(x => x.c + "/" + x.id + " (" + x.why + ")").join(" ; ") : ""}</div>}
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" onClick={run} disabled={!plan.toWrite || !!busy} title={plan.toWrite ? undefined : "Tout est déjà à jour : rien à écrire"} style={btnP(true)}>Importer {plan.toWrite} document{plan.toWrite > 1 ? "s" : ""}</button>
            <span style={{ fontSize: 12, color: T.ink500 }}>{plan.name} · {plan.total} documents lus</span></div>
        </div>}</Step>
      {busy && <div role="status" style={{ fontSize: FZF.sm, color: T.ink700 }}>{busy}</div>}
      {err && <div role="alert" style={{ fontSize: FZF.sm, color: T.red600, fontWeight: 500 }}>{err}</div>}
      {done && <div role="status" style={{ fontSize: FZF.sm, color: T.emerald600, fontWeight: 500 }}>Import terminé : {done.map(([c, n]) => (ORC_LABEL[c] || c) + " " + n).join(" · ")}. Rechargez la page Production ORC pour voir les données</div>}
      <Step n={3} title="Modèle 3D fourni à part (facultatif)" ok={false} state="si besoin" file="fichier .obj (ex. éclaté_ORC_etape3.obj)" where="Les modèles 3D chargés dans son app sont déjà dans la sauvegarde. Un modèle envoyé à part se range ici sur une étape d’une gamme ; il remplace celui de la sauvegarde"><Orc3dImport orcApi={orcApi} /></Step>
      <div style={{ fontSize: FZF.sm, fontWeight: 600, borderTop: "1px solid " + T.line, paddingTop: 12 }}>Qui utilise la page</div>
      <MailList label="Accès à la page" hint="Ces personnes voient Production ORC dans le menu, lisent et enregistrent les montages" list={access} onSet={setAccess} />
      <MailList label="Correcteurs des temps" hint="Seules ces personnes corrigent les temps enregistrés (chrono oublié…). Elles doivent aussi avoir accès à la page" list={corr} onSet={setCorrecteurs} />
    </div>
  </details>);
}
