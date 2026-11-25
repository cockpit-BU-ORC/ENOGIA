// v321 (revue, point 7) : les pages de la galerie ?demo et du test des pages — chaque entrée rend une page avec les données d'exemple.
// Ajouter ici toute nouvelle page (une ligne) : elle est alors vérifiée à chaque série de tests et visible dans la galerie.
import { setPjEtats } from "../pjEtat";
import { notify } from "../components/SharedUI"; // v515 : la galerie dit où mène un bouton
import { DEMO_META } from "./demoData"; // v443 (audit, G4)
import { demandesFor } from "../demandes";
import React, { useState, useEffect, useMemo, useContext } from "react";
import { RaiView } from "../components/RaiView";
import { getPjMeta } from "../pjMeta";
import { DEMO_BOOK, DEMO_SAV, DEMO_SAV_DEM, DEMO_ROWS, DEMO_COMMENTS, DEMO_PROGRESS, DEMO_TESTS, DEMO_PROD, DEMO_ME, DEMO_PEOPLE, demoApi, DEMO_CASHIN, demoWeeklyCash } from "./demoData";
import { useListFilters, filterOptions, filterRows } from "../listFilters";
import { DashboardSummary } from "../components/DashboardSummary";
import { TableView } from "../components/TableView";
import { GanttView } from "../components/GanttView";
import { CalendarView } from "../components/CalendarView";
import { CommentsView } from "../components/CommentsView";
import { InboxPage } from "../components/InboxPage";
import { TestsTab, TestDialog } from "../components/TestsTab";
import { testersOf, catalogOf } from "../testPlan";
import { TurbinesHub } from "../components/TurbinesHub";
import { HomeView } from "../components/HomeView";
import { MentionBell } from "../components/MentionBell";
import { SavPage } from "../components/SavPage";
import { WorkshopScreen } from "../components/WorkshopScreen";
import { CotechPage } from "../components/CotechPage"; // v542
import RetoursPanel from "../components/RetoursPanel";
import { DEFAULT_ROLES } from "../access"; // v562
import { PjWorldMap } from "../components/PjWorldMap"; // v559
import FeedbackBulb from "../components/FeedbackBulb";
import { ProdOrc } from "../components/ProdOrc"; // v574 : Production ORC (ex-Production atelier)
import * as orcM from "../prodorc/model"; // v575
import { ORC_UI } from "../prodOrcHost"; // v575
import { CodirDialog } from "../components/CodirReport"; // v545
import { safeItem, frozenRows } from "../prodAtelierSafe";
import { userKey } from "../mentions";
import { ManagerPanel } from "../components/ManagerPanel";
import { PlannerView } from "../planner/Planner";
import { setOwner, setSuperAdmin } from "../roles";
import { ChangesView } from "../components/ChangesView";
import { summarizeChanges } from "../changeDiff";
import AccessPage from "../components/AccessPage";
import { Achats } from "../components/Achats";
import { ArrangeCtx } from "../components/Arrange";
import { CashInEncaissements } from "../components/CashInEncaissements";
import { CashInWeekly } from "../components/CashInWeekly";
import { setCashinDoc, getCashinDoc } from "../cashinLink";
import { setEncReelle } from "../cashinModel";
import { PjDialog, PjDialogCtx } from "../components/RowDetail";
import { MachinesDemoCtx } from "../machinesCtx";
import { setRaiDoc } from "../raiStatus";
import { AdvanceCtx } from "../advanceCtx";
import { orcAdvance } from "../orcAdvance";
import { RAI_SIGNERS } from "../rai";
import { EXTRA_PAGES } from "./demoExtra";
import { MenuIcones } from "./MenuIcones"; // v472 : propositions d'icônes du menu
import { MenuVerre } from "./MenuVerre"; // v471 : le menu en verre au-dessus de l'accueil
// v575 : gamme FICTIVE pour la galerie (les vraies étapes sont en base, jamais dans le dépôt)
const ORC_DEMO_REF = { MODELS: { demo40: { id: "demo40", name: "ENO 40 (démo)", ref: "Gamme fictive", desc: "Gamme de démonstration de la galerie", power: "40 kW", available: true, getSteps: { fn: "() => STEPS_DEMO" } },
  soon: { id: "soon", name: "Prochainement", ref: "—", desc: "", power: "—", available: false, getSteps: { fn: "() => []" } } },
  START_COMPS: [["turbines", "", "Turbines"], ["pompes", "", "Pompes"]],
  // v576 : terrain fictif (adresses d'exemple)
  NOTIF_TO: ["camille.durand@exemple.fr"], ANDON_L1: ["camille.durand@exemple.fr"], ANDON_L2: ["sam.petit@exemple.fr"], ANDON_DELAY_MIN: { red: 5, orange: 15 },
  // v577 : logistique fictive
  COND_CHECKLIST: [{ group: "Machine et mécanique", items: [{ text: "Brides et connexions protégées", note: "Capuchons" }, { text: "Fixations de transport installées", note: "" }] }, { group: "Documentation", items: [{ text: "Liste de colisage jointe", note: "" }] }],
  STOCK_SEED: [["Vis CHC M8x30 (démo)", "DEMO-V8", 4], ["Joint torique (démo)", "DEMO-JT", 2]],
  // v578 : nomenclature de caisse fictive
  CAISSE_BOM: { demo40: { nom: "Caisse atelier (démo)", ver: "A", lines: [["Cooling", "", "Joint plat DN125", "J125", "", "", 2, "A1-2"], ["Châssis", "", "Vis M20 x 90", "", "", "", 16, ""], ["Instrumentation", "", "Sonde TT BSPP 1/2 L150", "", "", "", 2, "B1-1"], ["Armoire", "", "Armoire électrique", "", "", "", 1, "Livré machine"], ["Raccords", "", "Coude femelle 1/2", "", "", "", 4, ""]] } },
  // v581 : cartographie fictive (VSM)
  VSM_PAR: ["prod_orc", "prod_turb"], VSM_IFLOWS: [{ from: "commercial", to: "produit", lbl: "Specs client" }, { from: "achat", to: "ordo", lbl: "Délais confirmés" }],
  VSM_STEPS: [{ id: "client", name: "Client", type: "ext", tc: 0, ta: 0, op: 0, qual: 100, va: false, info: "Commande (démo)" },
    { id: "commercial", name: "Service Commercial", type: "int", tc: 120, ta: 1440, op: 2, qual: 95, va: false, info: "Revue de contrat (démo)" },
    { id: "produit", name: "Pôle Produit", type: "int", tc: 480, ta: 2880, op: 3, qual: 90, va: true, info: "Conception (démo)" },
    { id: "ordo", name: "Pôle Ordo.", type: "int", tc: 90, ta: 1440, op: 1, qual: 95, va: false, info: "Planning de production (démo)" },
    { id: "achat", name: "Pôle Achat", type: "int", tc: 120, ta: 2880, op: 2, qual: 92, va: false, info: "Commandes (démo)" },
    { id: "prod_orc", name: "Production ORC", type: "sup", tc: 2880, ta: 7200, op: 4, qual: 85, va: true, info: "Châssis chez le sous-traitant (démo)" },
    { id: "prod_turb", name: "Production Turbines", type: "sup", tc: 1440, ta: 4320, op: 3, qual: 88, va: true, info: "Turbines (démo)" },
    { id: "reception", name: "Réception", type: "int", tc: 180, ta: 1440, op: 1, qual: 90, va: false, info: "Contrôle réception (démo)" },
    { id: "montage", name: "Montage", type: "int", tc: 2400, ta: 480, op: 4, qual: 92, va: true, info: "Assemblage (démo)" },
    { id: "controle", name: "Contrôle / Banc", type: "int", tc: 480, ta: 480, op: 2, qual: 96, va: true, info: "Banc d'essai (démo)" },
    { id: "expedition", name: "Expédition", type: "int", tc: 240, ta: 1440, op: 1, qual: 99, va: false, info: "Transport (démo)" },
    { id: "clie2", name: "Client", type: "ext", tc: 0, ta: 0, op: 0, qual: 100, va: false, info: "Mise en service (démo)" }],
  DEFAULT_TECHS: ["Camille Durand", "Lou Martin", "Sam Petit"], PLAN_EDITORS: ["camille.durand@exemple.fr"], // v580 : équipe fictive
  ANDON_REASONS: { red: ["Problème qualité bloquant", "Sécurité", "Autre"], orange: ["Manque pièce", "Besoin d'aide technique", "Autre"] },
  STEPS_DEMO: [
    { id: "turbine", name: "Turbine", snComponents: ["Génératrice", "Capteur de vibration"], items: [
      { id: "t1", label: "Génératrice", actions: [{ txt: "Enregistrer le numéro de série", torque: null, qty: 1 }] },
      { id: "t2", label: "Injecteurs", actions: [{ txt: "Fixer les injecteurs", torque: "7,5 Nm", info: "6 vis M6x40" }, { txt: "Vérifier les injecteurs", torque: null, qty: 1 }], fields: [{ key: "nb", label: "Nb d'injecteurs bouchés", placeholder: "0", numeric: true }] }] },
    { id: "instrORC", name: "Instrumentation", items: [
      { id: "i1", label: "Sondes TT", requireOhm: true, actions: [{ txt: "Mesure & montage TT-01" }, { txt: "Mesure & montage TT-02" }] }] },
    { id: "cycleORC", name: "Cycle ORC", items: [{ id: "c1", label: "Volutes", actions: [{ txt: "Serrer les brides DN125", torque: "76 Nm", qty: "16× M20x90" }] }] }] };

const no = () => {}, yes = async () => true;
// v529 : livrables demandés au Produit (données fictives, dates relatives à aujourd'hui)
// v583 : modèle 3D fictif (trois blocs nommés) pour la vue 3D de la galerie
const demoObj = () => { let t = "", v = 0; [["demo.010", 0, 0, 0, 400, 300, 300], ["demo.008", 450, 0, 0, 200, 200, 600], ["demo.099", 0, 350, 0, 40, 40, 40]].forEach(([n, x, y, z, a, b, c]) => {
  t += "o " + n + "\n"; [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]].forEach(q => { t += "v " + (x + q[0]) + " " + (y + q[1]) + " " + (z + q[2]) + "\n"; });
  [[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4], [4, 8, 5, 1]].forEach(f => { t += "f " + f.map(i => i + v).join(" ") + "\n"; }); v += 8; }); return t; };
const dIso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const DEMO_LIV = { items: Object.fromEntries([
  { id: "l1", pj: "PJ901", nom: "Table d'échange Modbus", par: "Camille Durand", pour: "Pôle Produit", demandeAt: dIso(-19), deadline: dIso(2), hist: [{ d: dIso(-3), at: dIso(-18), by: "Pôle Produit" }, { d: dIso(2), at: dIso(-9), by: "Pôle Produit", why: "priorité donnée au PJ905" }, { d: dIso(5), at: dIso(-2), by: "Pôle Produit", why: "attente des registres du banc 2" }], livre: false },
  { id: "l2", pj: "PJ902", nom: "P&ID rév. C", par: "Lou Martin", pour: "Pôle Produit", demandeAt: dIso(-11), deadline: dIso(9), hist: [{ d: dIso(6), at: dIso(-10), by: "Pôle Produit" }], livre: false },
  { id: "l3", pj: "PJ906", nom: "Manuel utilisateur (FR)", par: "Sam Petit", pour: "Pôle Produit", demandeAt: dIso(-5), deadline: dIso(17), hist: [], livre: false },
  { id: "l4", pj: "PJ901", nom: "Plan de l'ORC", par: "Camille Durand", pour: "Pôle Produit", demandeAt: dIso(-39), deadline: dIso(-18), hist: [{ d: dIso(-18), at: dIso(-37), by: "Pôle Produit" }], livre: true, livreAt: dIso(-18) },
  { id: "l5", pj: "PJ905", nom: "Certificat de conformité", par: "Camille Durand", pour: "Pôle Produit", demandeAt: dIso(-34), deadline: dIso(-8), hist: [{ d: dIso(-15), at: dIso(-30), by: "Pôle Produit" }, { d: dIso(-11), at: dIso(-16), by: "Pôle Produit", why: "relecture qualité" }], livre: true, livreAt: dIso(-11) },
].map(l => [l.id, l])) };
const common = { comments: DEMO_COMMENTS, addComment: yes, deleteComment: yes, pinOk: true, delays: [], delayTypes: [], setDelayTypes: no, addDelayAllocation: yes, deleteDelayAllocation: yes, addDelayComment: yes, deleteDelayComment: yes, authorName: DEMO_ME.name, savePjMetaOverride: yes, canEditMeta: true };

function Liste() {
  const f = useListFilters(), o = filterOptions(DEMO_ROWS), [df, setDf] = useState("date"), [sel, setSel] = useState(null);
  const rows = filterRows(DEMO_ROWS, f, {});
  return <>
    <DashboardSummary data={rows} allData={DEMO_ROWS} progress={DEMO_PROGRESS} changeLog={[]} onOpenChanges={no} />
    <TableView data={rows} progress={DEMO_PROGRESS} df={df} setDf={setDf} onSetDepart={yes} setEtatFor={no} setClientPresenceFor={no} {...f} {...o} {...common}
      externalSel={sel} setExternalSel={setSel} onlyChanged={false} setOnlyChanged={no} />
  </>;
}
function Gantt() {
  const f = useListFilters(), o = filterOptions(DEMO_ROWS);
  return <GanttView data={filterRows(DEMO_ROWS, f, {})} progress={DEMO_PROGRESS} df="date" selEtats={f.selEtats} setSelEtats={f.setSelEtats} allPJs={o.allPJs} selPJs={f.selPJs} setSelPJs={f.setSelPJs} closurePeriods={[]} productionExclusions={{}} {...common} />;
}
function Calendrier({ mode0 = "week" }) {
  const f = useListFilters(), o = filterOptions(DEMO_ROWS), [mode, setMode] = useState(mode0), [anchor, setAnchor] = useState(new Date()), [dayAnchor, setDayAnchor] = useState(new Date()), [zoom, setZoom] = useState(1);
  return <CalendarView canEditDays setClosurePeriods={no} setProductionExclusionDays={no} data={filterRows(DEMO_ROWS, f, {})} onSelectPj={no} mode={mode} setMode={setMode} anchor={anchor} setAnchor={setAnchor}
    dayAnchor={dayAnchor} setDayAnchor={setDayAnchor} closurePeriods={[]} productionExclusions={{}} zoomLevel={zoom} setZoomLevel={setZoom} selEtats={f.selEtats} setSelEtats={f.setSelEtats} allPJs={o.allPJs} selPJs={f.selPJs} setSelPJs={f.setSelPJs} />;
}
const Commentaires = () => <CommentsView data={DEMO_ROWS} comments={DEMO_COMMENTS} addComment={yes} addCommentMulti={yes} deleteComment={yes} pinOk seeAll myPjs={["PJ901", "PJ902", "PJ905"]} openPj={no} authorName={DEMO_ME.name} resolveComment={yes} />;
// v380 : demandes à valider de la galerie (Vu / Masquer / Plus tard en mémoire du poste)
const DEMO_ACTS = [{ id: "sn", n: 1, primary: true, title: "1 machine arrivée sans S/N", detail: "S/N prévus d'après l'ordo.", items: [{ pj: "PJ902", text: "2026-041-180", yes: { label: "✓ Oui", title: "Garder", onClick: no } }], cta: { label: "Attribuer les S/N", onClick: no } },
  { id: "po", n: 3, tone: "warn", title: "3 commandes (PO) en retard de livraison", detail: "2026-1179 · prévue le 26/10 · 2026-1130 · prévue le 14/10 · 2026-1002 · prévue le 30/09", cta: { label: "Ouvrir Achats / Appro", onClick: no } }];
const ATraiter = ({ popup, bell, comments = DEMO_COMMENTS, resolveComment = yes }) => <InboxPage popup={popup} bell={bell} me={DEMO_ME.email} comments={comments} data={DEMO_ROWS} resolveComment={resolveComment} canSeePrivate onOpen={no} assignments={[{ pj: "PJ905", at: BELL_AT, by: "Responsable des tests", from: "2026-11-24", to: "2026-11-28" }]} onSeenAssign={no} onOpenTests={no}
  actions={DEMO_ACTS}
  pjChanges={[{ pj: "PJ901", at: BELL_AT, delta: 4, nom: "Papeterie du Nord" }]} onSeenPjChanges={no} onOpenChanges={no} />;
const bookApi = { loadImg: async () => null, save: async () => true };
// v357 : cadrans en widgets — disposition gardée en mémoire (comme ArrangeCtx d'App pour le propriétaire)
function Tests() { const [sub, setSub] = useState("semaine"), [lays, setLays] = useState({}); return <ArrangeCtx.Provider value={{ layouts: lays, save: (id, v) => setLays(l => ({ ...l, [id]: v })) }}><TestsTab doc={DEMO_TESTS} save={yes} data={DEMO_ROWS} benches={{ "PJ903-1": 2, PJ901: 2 }} certifs={{}} canEdit lead sub={sub} onSub={setSub} me={DEMO_ME.email} signApi={null} book={DEMO_BOOK} bookApi={bookApi} askPjs={new Set(["PJ901"])} myName={DEMO_ME.name} /></ArrangeCtx.Provider>; }
// v337 : la fiche de tests d'un PJ (6 étapes), ouverte directement
// v520 : la RAI dans sa fenêtre (Liste, fiche d'un PJ, Demandes, passeport)
const RaiDemo = () => { const m = useContext(MachinesDemoCtx) || {}, d = m.machinesDoc || {}, api = m.machinesApi || {}, r = DEMO_ROWS.find(x => x.pj === "PJ901") || { pj: "PJ901" }; // contenu de la fenêtre (le pop-up passe par un portail)
  return <div style={{ height: "80dvh" }}><RaiView api={api} r={r} meta={getPjMeta(r.pj, r)} doc={d} P={(d.pass || {}).PJ901 || {}} R={(d.rai || {}).PJ901 || null} photos={(d.photos || {}).PJ901 || []} saveRai={n => api.saveRai("PJ901", n)} savePass={n => api.savePass("PJ901", n)} canEdit who="Camille Durand" /></div>; };
const TestsFiche = ({ step0 }) => <TestDialog step0={step0} r={DEMO_ROWS.find(x => x.pj === "PJ903-2")} onClose={no} doc={DEMO_TESTS} testers={testersOf(DEMO_TESTS)} catalog={catalogOf(DEMO_TESTS)} conflicts={[]} commit={yes} certifs={[]} canEdit lead myTester={null} who={DEMO_ME.name} signApi={null} book={DEMO_BOOK} bookApi={bookApi} askPjs={new Set()} />;
// v372 : document de la production en mémoire (attribuer, installer, rouvrir se voient ; jamais écrit en base)
function Turbines({ tab0 = "orc" }) { const [tab, setTab] = useState(tab0), [doc, setDoc] = useState(DEMO_PROD);
  const api = useMemo(() => ({ ...demoApi, put: async (c, id, data) => { setDoc(d => ({ ...d, [c]: { ...(d[c] || {}), [id]: data } })); return true; }, del: async (c, id) => { setDoc(d => { const x = { ...(d[c] || {}) }; delete x[id]; return { ...d, [c]: x }; }); return true; } }), []);
  return <TurbinesHub doc={doc} api={api} rows={DEMO_ROWS} canEdit owner tab={tab} onTab={setTab} allowTabs={["prod", "orc"]} savePjMeta={yes} />; }
// v413 : demandes de transport ClickUp fictives (accueil)
const DEMO_TRANSPORTS = { at: new Date().toISOString(), etat: "ok", items: { // v414 / v416 : format LOGISTIQUE V2 (fictif)
  t1: { name: "PJ903 | Fournisseur A > ENOGIA | 1 colis", url: "https://app.clickup.com", pj: "PJ903", from: "Fournisseur A", to: "ENOGIA", colis: 1, cond: "Colis / carton", poids: 35, mode: "truck", modeEst: true, status: "en attente infos demandeur", statusType: "custom", enlSouhaitee: "2026-11-10" },
  t2: { name: "PJ906 | ENOGIA > Client Asie | 2 colis", url: "https://app.clickup.com", pj: "PJ906", from: "ENOGIA", to: "Client Asie", colis: 2, cond: "Palette", poids: 320, incoterm: "CPT", horsUE: true, dangereux: true, un: ["UN3163 r1233zd"], mode: "plane", modeEst: false, urgent: true, status: "en consultation", statusType: "custom", enlSouhaitee: "2026-11-26", livSouhaitee: "2026-12-05", demandeur: "Camille D." },
  t3: { name: "PJ901 | ENOGIA > Client Nord | 1 colis", url: "https://app.clickup.com", pj: "PJ901", from: "ENOGIA", to: "Client Nord", colis: 1, cond: "Palette", poids: 180, incoterm: "DAP", transporteur: "DACHSER", mode: "truck", modeEst: true, status: "depart programme", statusType: "custom", enlSouhaitee: "2026-11-21", enlPrevue: "2026-11-21", livPrevue: "2026-11-25" },
  t4: { name: "PJ905 | Emballeur > Client Corée | 1 colis", url: "https://app.clickup.com", pj: "PJ905", from: "Emballeur", to: "Client Corée", colis: 1, cond: "ORC sur fond bois", poids: 4850, incoterm: "DAP", transporteur: "HEPPNER", mode: "boat", modeEst: true, status: "colis ramasse", statusType: "done", enlReelle: "2026-11-07", livSouhaitee: "2026-12-20", livPrevue: "2026-12-21" },
  t5: { name: "PJ903 | ENOGIA > Client Sud | 3 colis", url: "https://app.clickup.com", pj: "PJ903", from: "ENOGIA", to: "Client Sud", colis: 3, cond: "Palette", poids: 400, incoterm: "DAP", transporteur: "ALL SOLUTIONS", mode: "truck", modeEst: true, urgent: true, status: "colis livre", statusType: "closed", livSouhaitee: "2026-11-17", livReelle: "2026-11-16" } } };
// v426 : avancement des machines (export du DAF)
const DEMO_ADV = { map: {}, rows: DEMO_ROWS.map(r => ({ pj: r.pj, nom: (DEMO_META[r.pj] || {}).nomProjet || "", etat: r.etat, ...orcAdvance(r, {}, {}) })) };
setPjEtats(DEMO_ROWS); // v449 : plaques au bord de la couleur de l'état, comme dans le site
const DEMO_DEM = demandesFor({ comments: DEMO_COMMENTS, rai: { PJ901: { actions: [{ id: "a1", t: "Plaque CE absente", bloq: true, pole: "PROD", who: DEMO_ME.email, at: "2026-11-12", done: "", due: "2026-11-17" }] } }, me: DEMO_ME.email, myName: DEMO_ME.name }).inbox; // v441
// v494 : l'accueil de la galerie lit un Cash in fictif sur l'année (cadrans DAF et direction)
function Accueil() { useState(() => { setCashinDoc(demoWeeklyCash()); return 0; }); return <AdvanceCtx.Provider value={DEMO_ADV}><HomeView demandes={DEMO_DEM} savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} transports={DEMO_TRANSPORTS} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
  profiles={{ byEmail: {} }} owner cash turbineDoc={null} onOpenCash={no} prodDoc={DEMO_PROD} canProdTurb productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={null} /></AdvanceCtx.Provider>; }
// v352 : cadrans « Ligne d'atelier » et « Fiches suiveuses » (à ajouter dans la disposition d'un poste)
const AccueilAtelier = () => <HomeView savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
  profiles={{ byEmail: {}, homeLayouts: { moi: { extra: ["ligne", "suiveuses", "depBoard", "ecarts", "parChef", "parPays", "parGamme", "finProd", "arrivees30"] } } }} owner cash={false} turbineDoc={null} onOpenCash={null} prodDoc={DEMO_PROD} canProdTurb productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={null} />;

// v355 : accueil en widgets (tailles fixes, une pile, petits widgets) ; « Modifier l'accueil » marche ici (disposition gardée en mémoire)
const WG_DEMO = { widgets: [{ t: "jour", z: "s" }, { t: "nextDep", z: "s" }, { t: "nLate", z: "m" }, { t: "kpis", z: "xl" }, { stack: ["nProd", "nDep30", "nShipped"], z: "m" }, { t: "nBanc", z: "s" }, { t: "ecarts", z: "s" }, { t: "depBoard", z: "l" }, { t: "transports", z: "xl" }, { t: "parcours", z: "l" }, { t: "ligne", z: "xl" }] };
function AccueilWidgets() { const [lay, setLay] = useState(WG_DEMO); return <HomeView savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} transports={DEMO_TRANSPORTS} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
  profiles={{ byEmail: {}, homeLayouts: { moi: lay } }} owner cash={false} turbineDoc={null} onOpenCash={null} prodDoc={DEMO_PROD} canProdTurb productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={(r, l) => setLay(l)} />; }

// v563 : accueil « vitrine » (vidéo des nouveautés) — prochain départ, carte, fiches suiveuses, transports ; personnalisable
const WG_VITRINE = { widgets: [{ t: "nextDep", z: "m" }, { t: "carte", z: "xl" }, { t: "suiveuses", z: "xl" }, { t: "transports", z: "xl" }] };
function AccueilVitrine() { const [lay, setLay] = useState(WG_VITRINE); return <HomeView savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} transports={DEMO_TRANSPORTS} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
  profiles={{ byEmail: {}, homeLayouts: { moi: lay } }} owner cash={false} turbineDoc={null} onOpenCash={null} prodDoc={DEMO_PROD} canProdTurb productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={(r, l) => setLay(l)} />; }

// v364 : gestion des accueils par rôle (liste des rôles, copier, partir de zéro, rétablir) — dispositions gardées en mémoire
function AccueilRoles() { const [lays, setLays] = useState(() => { setCashinDoc(JSON.parse(JSON.stringify(DEMO_CASHIN))); try { localStorage.setItem("enogia_home_manage", "1"); } catch (e) { /* galerie */ } return { cdp: { widgets: [{ t: "pjs", z: "m" }, { t: "jalons", z: "m" }] } }; });
  useEffect(() => () => { try { localStorage.removeItem("enogia_home_manage"); } catch (e) { /* galerie */ } }, []);
  return <HomeView savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
    profiles={{ byEmail: {}, homeLayouts: lays }} owner cash turbineDoc={null} onOpenCash={null} prodDoc={DEMO_PROD} canProdTurb productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={(r, l) => setLays(L => ({ ...L, [r]: l }))} accessRoles={[...DEFAULT_ROLES.filter(r => r[0] !== "autre"), ["chefdeprojetepc", "Chef de projet EPC"], ["autre", "Autres personnes"]]} />; } // v561 : rôle créé dans Personnes et accès

// v356 (audit apple-design « ne manque aucune page ») : pages absentes de la galerie jusque-là
const shift = (d, n) => { if (!d) return d; const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const DEMO_CHANGES = (() => { const after = DEMO_ROWS.map((r, i) => (i < 3 ? { ...r, depart: shift(r.depart, i === 1 ? -3 : 5), tests: shift(r.tests, 4) } : r)); const sm = summarizeChanges(DEMO_ROWS, after);
  return [{ at: new Date().toISOString(), by: DEMO_ME.name, source: "planificateur", stats: sm.stats, pjs: sm.pjs.map(x => ({ ...x, row: { depart: (x.row && x.row.depart) || null } })), removed: [] }]; })();
const Modifs = () => <ChangesView entries={DEMO_CHANGES} onOpenPj={no} />;
function Acces() { const [sub, setSub] = useState("people"); return <AccessPage profiles={{ byEmail: {} }} saveProfiles={yes} accessDoc={{ on: false, roles: [], levels: {} }} saveAccess={yes} people={DEMO_PEOPLE} ownerEmails={[DEMO_ME.email]} sub={sub} onSub={setSub} onPeople={no} />; }
// la fiche d'un PJ (pop-up commun à la Liste, au Gantt, au Calendrier et à l'accueil)
// v538 : la galerie montre la fiche selon le rôle (paramètre ?role=cdp|autre|atelier)
const DEMO_ROLE = (() => { try { return new URLSearchParams(window.location.search).get("role") || "cdp"; } catch (e) { return "cdp"; } })();
function FichePj() { const [pj, setPj] = useState("PJ903-2"), [nop, setNop] = useState({}); return <PjDialogCtx.Provider value={{ myRole: DEMO_ROLE, isOwnerMe: DEMO_ROLE === "cdp", noProd: { list: p => nop[p] || [], set: (p, d, on) => setNop(o => ({ ...o, [p]: on ? [...(o[p] || []), d] : (o[p] || []).filter(x => x !== d) })) }, testsDoc: DEMO_TESTS, turbineDoc: null, prodDoc: DEMO_PROD, rows: DEMO_ROWS, setDepart: yes, savDoc: DEMO_SAV, demDoc: DEMO_SAV_DEM, openPage: (v, x) => notify("Galerie : dans le site, ce bouton ouvre « " + (v === "rai" ? "la RAI de " + x : v) + " »", "info"), /* v515 : la galerie dit où mène le bouton */ testsOk: true }}>
  {pj ? <PjDialog pj={pj} data={DEMO_ROWS} df="date" onClose={() => setPj(null)} {...common} resolveComment={yes} /> : <button type="button" onClick={() => setPj("PJ903-2")}>Rouvrir la fiche</button>}</PjDialogCtx.Provider>; }
// v419 : une fiche machine, un fournisseur à 5 j ouvrés de transport, une PO à temps et une en retard (vue Gantt : commande puis transport)
const DEMO_ACHATS_G = { fournisseurs: { fr1: { id: "fr1", nom: "Fournisseur A", ltJ: 30, ltTransportJ: 5 } },
  projets: { f1: { id: "f1", projet: "PJ902", machine: "PJ902", marge: 7, dateDebut: "2027-01-20" } },
  po: { o1: { numero: "PO2611", ligne: "1", ref: "MD500", designation: "Armoire", qte: 1, dateCommande: "2026-11-02", dateLivraison: "2026-12-04", statut: "attente" },
    o2: { numero: "PO2640", ligne: "1", ref: "A2V", designation: "Pompe de lubrification", qte: 1, dateCommande: "2026-11-16", dateLivraison: "2027-01-08", statut: "attente" } },
  lignes: { l1: { projetId: "f1", famille: "ARMOIRE", ref: "MD500", designation: "Armoire électrique", fournisseurId: "fr1", poId: "o1" },
    l2: { projetId: "f1", famille: "POMPE DE LUB", ref: "A2V", designation: "Pompe A2V", fournisseurId: "fr1", poId: "o2" },
    l3: { projetId: "f1", famille: "CHOKE", designation: "Choke", fournisseurId: "fr1" } } };
const AchatsDemo = () => <Achats doc={DEMO_ACHATS_G} api={demoApi} rows={DEMO_ROWS.map(r => ({ pj: r.pj, nomProjet: "", gamme: r.gamme || "", etat: r.etat, arrivee: r.arrivee || null, depart: r.depart || null }))} canEdit owner />;

// v323 : accueil du responsable produit (responsable des testeurs) avec les jalons cash « Produit »
const DEMO_PRODUIT = { items: [
  { id: "p1", pj: "PJ901", nom: "Papeterie du Nord", jalon: "P&ID validé", montant: 18000, factInit: "2026-11-30", factPrevue: "2026-12-14" },
  { id: "p2", pj: "PJ905", nom: "Fonderie Est", jalon: "Plans d'implantation", montant: 9500, factInit: "2027-01-15", factPrevue: "2027-01-15" },
  { id: "p3", pj: "PJ902", nom: "Verrerie Alpes", jalon: "Note de calcul", montant: 6000, factInit: "2026-10-20", factPrevue: "2026-10-20", factReelle: "2026-10-22" } ] };
function AccueilProduit() { const [mine, setMine] = useState({}); return <HomeView mineStore={[mine, async l => { setMine({ layout: l }); return true; }]} savDoc={DEMO_SAV} savDem={DEMO_SAV_DEM} achatsDoc={DEMO_MACH_ACHATS} produit={DEMO_PRODUIT} pinOk testsDoc={DEMO_TESTS} data={DEMO_ROWS} comments={DEMO_COMMENTS} myEmail={DEMO_ME.email} myName={DEMO_ME.name} people={DEMO_PEOPLE} unseenChanges={[]} lastImport={null} onOpenPj={no} onGo={no}
  profiles={{ byEmail: { [userKey(DEMO_ME.email)]: { email: DEMO_ME.email, name: DEMO_ME.name, role: "resptest", pjs: [], chefs: [] } }, homeLayouts: { resptest: { widgets: [{ t: "nextDep", z: "s" }, { t: "produit", z: "xl" }, { t: "mentions", z: "m" }] } } }} owner={false} cash={false} turbineDoc={null} onOpenCash={null} prodDoc={null} canProdTurb={false} productionExclusions={{}} plan={null} closurePeriods={[]} saveHomeLayout={null} />; }

// v324 : la cloche ouvre le pop-up « À traiter » (plus de page dédiée)
// v369 : Cash in › Encaissements — Cash in fictif en mémoire (jamais écrit en base)
function Encaissements() { useState(() => { setCashinDoc(JSON.parse(JSON.stringify(DEMO_CASHIN))); return 0; });
  const save = async (id, iso, by, recu) => { const d = getCashinDoc(); setCashinDoc({ ...d, rows: setEncReelle(d.rows, id, iso, undefined, recu) }); };
  return <CashInEncaissements authorName={DEMO_ME.name} canEdit save={save} />; }
// v374 : Cash in › Fiche du lundi — Cash in fictif et réglages en mémoire (aucun envoi, rien en base)
function FicheLundi() { const [cash] = useState(demoWeeklyCash), [w, setW] = useState({ on: true, recipients: ["direction@enogia.com", "daf@enogia.com", "camille.durand@enogia.com"], history: [{ at: new Date(Date.now() - 7 * 864e5).toISOString(), kind: "auto", n: 3, ok: true }] });
  return <CashInWeekly cashDoc={cash} weekly={w} onPatch={async p => setW(o => ({ ...o, ...p }))} me={DEMO_ME} canEdit />; }
const BELL_AT = new Date(Date.now() - 3600000).toISOString(); // v365 : horodatage fixe (clé stable des lignes)
// v365 : cloche interactive — Vu / Traité d'une mention écrits dans les commentaires en mémoire
function Cloche() { const [cm, setCm] = useState(DEMO_COMMENTS);
  const resolve = (pj, idx, email, on, field) => setCm(C => ({ ...C, [pj]: (C[pj] || []).map((c, i) => i !== idx ? c : { ...c, [field]: on ? [...(c[field] || []).filter(x => x.email !== email), { email, at: new Date().toISOString() }] : (c[field] || []).filter(x => x.email !== email) }) }));
  const asg = [{ pj: "PJ905", at: BELL_AT, by: "Responsable des tests", from: "2026-11-24", to: "2026-11-28" }], chg = [{ pj: "PJ901", at: BELL_AT, delta: 4, nom: "Papeterie du Nord" }];
  return <div style={{ display: "flex", justifyContent: "flex-end", minHeight: 520 }}><MentionBell me={DEMO_ME.email} comments={cm} data={DEMO_ROWS} onOpen={no} canSeePrivate assignments={asg} pjChanges={chg} actions={DEMO_ACTS}
    panel={<ATraiter popup comments={cm} resolveComment={resolve} />} closeKey="x" /></div>; }

// v326 : SAV / MES — équipe SAV (tout) et chef de projet (lecture, planning sur une ligne, demandes)
// window.__savLast : dernier enregistrement simulé (pour vérifier le glisser à l'écran)
const savApi = { put: async (c, id, d) => { if (typeof window !== "undefined") window.__savLast = { c, id, d }; return true; }, del: async () => true, setField: async () => true };
// v377 : la règle des créneaux se règle en mémoire (le planning des chefs de projet suit en direct)
// v384 : une demande de turbines liée au ticket TC-26-42 (ORC modifiables par l'équipe SAV, en mémoire)
function SavDemo({ level, sub0 }) { const [sub, setSub] = useState(sub0), [doc, setDoc] = useState(DEMO_SAV), [reqs, setReqs] = useState({ s1: { label: "SAV903", pj: "PJ903", scope: "multi", orcs: ["PJ903-1", "PJ903-2"], qty: 3, gamme: "20", alloc: ["PJ903-2", "", ""], statut: "conf", ticket: "TC-26-42" } }); const api = useMemo(() => ({ ...savApi, setField: async (k, v) => { setDoc(d => ({ ...d, [k]: v })); return true; } }), []); return <SavPage doc={doc} dem={DEMO_SAV_DEM} turbReqs={reqs} onSetAlloc={async (id, alloc) => { setReqs(R => ({ ...R, [id]: { ...R[id], alloc } })); return true; }} api={api} demApi={savApi} rows={DEMO_ROWS} level={level} canCost={level !== "r"} me={DEMO_ME.email} myName={DEMO_ME.name} myPjs={["PJ901", "PJ902"]} team={[]} skills={{ me: DEMO_ME.email, name: DEMO_ME.name, admin: level === "a", owner: false, people: [DEMO_ME] }} sub={sub} onSub={setSub} onOpenPj={no} />; }

// v346 : Manager (KPI, fiche projet, point hebdo) et Planificateur, vus en propriétaire (droits remis à zéro en quittant la page)
// v359 : les droits sont aussi remis dans l'effet — en développement React démonte puis remonte la page, et le démontage les retirait
// pour tous les rendus suivants (le bouton « Rapport CODIR » disparaissait après le premier clic).
function AsOwner({ children }) { setOwner(true); setSuperAdmin(true); React.useEffect(() => { setOwner(true); setSuperAdmin(true); return () => { setOwner(false); setSuperAdmin(false); }; }, []); return children; }
// v393 : passeport machine en mémoire (standards fictifs, une machine avec écarts et réels)
const DEMO_MACHINES = { dims: { "180LT": { L: "3,0 m", l: "2,2 m", H: "2,4 m", P: "5 600 kg" }, "20LT": { L: "1,6 m", l: "1,2 m", H: "1,8 m", P: "1 450 kg" } },
  launch: { PJ901: { date: "2026-11-12", elec: { neutre: "TN-S", freq: "50 Hz", tension: "415 V" }, design: { application: "Terrestre", integration: "Extérieur", pid: "PJ901-043-DC001-A" }, inj: { roue: "W0400", injecteur: "I0350", plugs: [true, false, false, false, true, false, false, false] },
    comps: { choke: "0,1 mH", capteursVib: "IFM", silent: "__nr" }, ok: { date: "ok", bom: "ok" }, txt: { bom: "Plan châssis rév. D, schéma électrique rév. M", risk: "Armoire attendue le 10/11 : câblage en fin de montage" },
    signs: { "Responsable projet": { by: "Camille Durand", at: "2026-11-10T09:00:00Z" } }, at: "2026-11-10T09:00:00Z", by: "Camille Durand" } },
  standards: { "180LT": { nbTurb: "2", roue: "W0400", injecteur: "I0350", volute: "100-V2", jacket: "100-V2", connecteurs: "WAGO", capteursVib: "IFM", elecPuissance: "Inovance", choke: "Aucun", flexibleLub: "Inox - Flexible", pompeLub: "A2V", aerotherme: "Stefani", application: "Terrestre", integration: "Intérieur", multiOrc: "Non" },
  "20LT": { nbTurb: "1", roue: "W0250", injecteur: "I0282", volute: "20-V1", jacket: "20-V1", connecteurs: "WAGO", capteursVib: "IFM", elecPuissance: "Inovance", pompeLub: "A2V", application: "Terrestre", integration: "Intérieur" } },
  pass: { PJ902: { cfg: { integration: "Extérieur", choke: "Oui", bouchages: "2" }, real: { elecPuissance: { v: "Inovance MD500", phase: "appro", src: "PO 2611 reçue", by: "Alex Moreau", at: "2026-11-04T10:00:00Z" }, capteursVib: { v: "Wago", phase: "appro", src: "substitution (rupture IFM)", by: "Alex Moreau", at: "2026-11-06T09:41:00Z" } },
    hist: [{ at: "2026-11-06T09:41:00Z", by: "Alex Moreau", phase: "appro", el: "capteursVib", k: "réel", from: "", to: "Wago" }, { at: "2026-09-02T18:30:00Z", by: "Camille Durand", phase: "design", el: "choke", k: "prévu", from: "Aucun", to: "Oui" }] } } };
// v397 : une fiche machine d'Achats / Appro fictive pour PJ902 (armoire livrée, pompe de lub commandée en retard, choke à commander)
const DEMO_MACH_ACHATS = { projets: { f1: { id: "f1", projet: "PJ902", machine: "PJ902" } }, po: { o1: { numero: "PO 2611", statut: "livre", dateLivraison: "2026-11-04" }, o2: { numero: "PO 2640", statut: "attente", dateLivraison: "2026-11-10" } },
  lignes: { l1: { projetId: "f1", famille: "ARMOIRE", ref: "MD500", poId: "o1" }, l2: { projetId: "f1", famille: "POMPE DE LUB", designation: "Pompe A2V", poId: "o2" }, l3: { projetId: "f1", famille: "CHOKE", designation: "Choke" } } };
// turbine 100N1 allouée au PJ901 (le passeport en reprend le n° et la roue)
const DEMO_MACH_PROD = { ...DEMO_PROD, turbines: { ...DEMO_PROD.turbines, a: { ...DEMO_PROD.turbines.a, besoin: "pj:PJ901", affaire: "PJ901" } } };
export function MachinesDemo({ children }) { const [d, setD] = useState(DEMO_MACHINES);
  const api = useMemo(() => ({ savePass: async (pj, P) => { setD(x => ({ ...x, pass: { ...(x.pass || {}), [pj]: P } })); return true; }, saveRai: async (pj, R) => { setD(x => ({ ...x, rai: { ...(x.rai || {}), [pj]: R } })); return true; },
    uploadPhoto: async (pj, full, thumb, meta) => { const p = { ...meta, url: URL.createObjectURL(full.blob), turl: URL.createObjectURL(thumb.blob), w: full.w, h: full.h, at: new Date().toISOString(), by: "Camille Durand" }; setD(x => ({ ...x, photos: { ...(x.photos || {}), [pj]: [...(((x.photos || {})[pj]) || []), p] } })); return p; },
    deletePhoto: async (pj, p) => { setD(x => ({ ...x, photos: { ...(x.photos || {}), [pj]: (((x.photos || {})[pj]) || []).filter(q => q.id !== p.id) } })); return true; }, saveStandards: async S => { setD(x => ({ ...x, standards: S })); return true; },
    saveElements: async L => { setD(x => ({ ...x, elements: L })); return true; },
    saveLaunch: async (pj, L) => { setD(x => ({ ...x, launch: { ...(x.launch || {}), [pj]: L } })); return true; }, saveComponents: async L => { setD(x => ({ ...x, components: L })); return true; },
    saveDims: async D => { setD(x => ({ ...x, dims: D })); return true; }, saveElecLists: async E => { setD(x => ({ ...x, elecLists: E })); return true; }, saveImport: async (pass, standards) => { setD(x => ({ ...x, pass, standards })); return true; } }), []);
  return <MachinesDemoCtx.Provider value={{ machinesDoc: d, machinesApi: api, prodDoc: DEMO_MACH_PROD, achatsDoc: DEMO_MACH_ACHATS, testsDoc: DEMO_TESTS, savDoc: DEMO_SAV }}>{children}</MachinesDemoCtx.Provider>; }
// v398 : RAI fictifs (PJ902 accepté, PJ901 en cours avec une action bloquante) — Liste, fiche d’un PJ, accueil
setRaiDoc({ rai: { PJ902: { rows: { "c-evap": { ok: "OK" } }, signs: Object.fromEntries(RAI_SIGNERS.map(([sv]) => [sv, { by: "Sam Petit", at: "2026-11-10" }])) }, PJ901: { rows: { "v-ce": { ok: "NOK" } }, actions: [{ id: "a1", t: "Plaque CE absente", bloq: true, pole: "PROD", at: "2026-11-12", done: "" }], signs: {} } } });
function Manager({ tab0 }) { const [tab, setTab] = useState(tab0); return <AsOwner><ManagerPanel livDoc={DEMO_LIV} livApi={{ save: yes, remove: yes }} tab={tab} setTab={setTab} kpiOk calOk data={DEMO_ROWS} initialData={DEMO_ROWS} progress={DEMO_PROGRESS} setProgress={no} changeLog={[]} profiles={{ byEmail: {} }} saveProfiles={yes}
  comments={DEMO_COMMENTS} delays={[]} delayTypes={[]} setDelayTypes={no} addDelayAllocationMulti={yes} deleteDelayAllocation={yes} managerEmails={[]} setManagerEmails={no} currentUserEmail={DEMO_ME.email} authorName={DEMO_ME.name}
  savePjMetaOverride={yes} savePjMetaMulti={yes} addCommentMulti={yes} addComment={yes} resolveComment={yes} deleteComment={yes} closurePeriods={[]} setClosurePeriods={no} productionExclusions={{}} setProductionExclusionDays={no}
  customEtats={[]} setCustomEtats={no} etatEdits={{}} setEtatEdits={no} clientPresence={{}} setClientPresenceFor={no} setEtatFor={no} certifs={[]} setCertifs={no} releases={[]} releaseSelection={null} /></AsOwner>; }
const Planificateur = () => <AsOwner><PlannerView planLoaded planDoc={null} rows={DEMO_ROWS} closurePeriods={[]} productionExclusions={{}} authorName={DEMO_ME.name} onSavePlan={yes} onPublish={yes} onLoadHistory={async () => []} onRestorePublication={yes} testers={testersOf(DEMO_TESTS)} pendingDeparts={{}} onPendingApplied={no} /></AsOwner>;

// v542 : CoTech en mémoire (sujets, séances, actions fictifs ; rien n'est écrit en base)
const COTECH_DEMO = () => ({
  sessions: { s1: { id: "s1", n: 1, date: dIso(-26) }, s2: { id: "s2", n: 2, date: dIso(-12) }, s3: { id: "s3", n: 3, date: dIso(2) }, s4: { id: "s4", n: 4, date: dIso(16) } },
  topics: {
    t1: { id: "t1", ref: "CT_001", t: "Joint de bride condenseur", type: "Quick win", gamme: "180 LT", desc: "Fuites constatées en MES sur deux machines : proposer un autre joint", by: "lou.martin@exemple.fr", byName: "Lou Martin", pole: "SAV/MES", at: dIso(-30) + "T09:00:00Z", status: "go", prio: "P1", session: "s1" },
    t2: { id: "t2", ref: "CT_002", t: "Uniformiser les capteurs de pression", type: "Standardisation", gamme: "ALL", desc: "Une seule référence pour toutes les gammes", by: "sam.petit@exemple.fr", byName: "Sam Petit", pole: "ACHATS", at: dIso(-20) + "T09:00:00Z", status: "go", prio: "P2", session: "s3" },
    t3: { id: "t3", ref: "", t: "Gaine du câble génératrice", type: "Quick win", gamme: "40 LT", desc: "Usure au passage du châssis", by: "lou.martin@exemple.fr", byName: "Lou Martin", pole: "PROD", at: dIso(-2) + "T09:00:00Z", status: "avalider", prio: "", session: "" },
  },
  actions: {
    a1: { id: "a1", ref: "ACT-001", topic: "t1", session: "s1", t: "Tester le nouveau joint au banc", who: "camille.durand@exemple.fr", whoName: "Camille Durand", due: dIso(-5), due0: dIso(-12), status: "encours", at: dIso(-26) + "T10:00:00Z", by: "Camille Durand", hist: [{ at: dIso(-12) + "T10:00:00Z", by: "Camille Durand", t: "Joint reçu en retard", due: dIso(-5) }] },
    a2: { id: "a2", ref: "ACT-002", topic: "t2", session: "s2", t: "Chiffrer le delta de coût", who: "sam.petit@exemple.fr", whoName: "Sam Petit", due: dIso(9), due0: dIso(9), status: "afaire", at: dIso(-12) + "T10:00:00Z", by: "Camille Durand", hist: [] },
    a3: { id: "a3", ref: "ACT-003", topic: "t1", session: "s2", t: "Mettre à jour la nomenclature", who: "camille.durand@exemple.fr", whoName: "Camille Durand", due: "", due0: "", status: "afaire", at: dIso(-12) + "T10:00:00Z", by: "Camille Durand", hist: [] },
  },
});
// v544 : page du kit Production en mémoire (mêmes garde-fous que le site)
function ProdAtelierDemo() {
  const [doc, setDoc] = useState({ taches: { t1: { t: "Préparer le châssis", pj: "PJ901", done: false, at: dIso(-1) + "T08:00:00.000Z" } } });
  const api = { put: async (c, id, data) => { const r = safeItem(c, id, data); if (r.error) { notify(r.error); return false; } setDoc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: r.value } })); return true; },
    del: async (c, id) => { setDoc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; }, setParams: async () => true };
  // v574 / v575 : gamme et montages FICTIFS (aucune donnée réelle dans le dépôt public) ; orcApi et services locaux, rien n'est écrit en base
  const [orc, setOrc] = useState(() => { const ref = ORC_DEMO_REF, steps = ref.STEPS_DEMO;
    const s1 = orcM.newSession({ model: ref.MODELS.demo40, steps, projet: "PJ901-1", serie: "2026-101-040", comps: { turbines: "ok", pompes: "ok" }, startComps: ref.START_COMPS });
    s1.id = 1; s1.op = "Camille Durand"; s1.steps[0].items[0] = { ...s1.steps[0].items[0], actions: [true], opDone: true, opDate: "20/11/2026", veDone: true, veDate: "20/11/2026" };
    const s2 = orcM.newSession({ model: ref.MODELS.demo40, steps, projet: "PJ903-2", serie: "2026-099-040", comps: { turbines: "ok", pompes: "missing" }, startComps: ref.START_COMPS });
    s2.id = 2; s2.started = dIso(-12) + "T07:30:00.000Z"; s2.steps.forEach(st => st.items.forEach((it, i) => { it.actions = it.actions.map(() => true); it.opDone = true; it.veDone = true; it.firstPassResult = i ? "pass" : "fail"; it.ncReason = i ? "ok" : "defaut_assemblage"; it.actionTimers = { item: { started: dIso(-12) + "T08:00:00.000Z", stopped: dIso(-11) + "T09:00:00.000Z", seconds: 5400 + i * 1200 } }; })); s2.completed = dIso(-5) + "T16:00:00.000Z";
    s2.op = "Lou Martin"; s2.steps[0].reworks = [{ id: "rw1", type: "serrage", seconds: 2400, startedAt: dIso(-11) + "T10:00:00.000Z", endedAt: dIso(-11) + "T10:40:00.000Z", by: "Lou Martin" }];
    s2.steps[0].requests = [{ id: "rq1", kind: "nc", type: "assemblage", desc: "Bride mal orientée (démo)", status: "closed", date: dIso(-11) + "T10:00:00.000Z", by: "Lou Martin", si: 0 }];
    s1.started = dIso(-3) + "T07:30:00.000Z"; s1.steps[0].items[0].actionTimers = { item: { started: dIso(-3) + "T08:00:00.000Z", stopped: dIso(-3) + "T09:10:00.000Z", seconds: 4200 } };
    const t0 = new Date(Date.now() - 40 * 60000).toISOString();
    return { config: { reference: ref }, sessions: { 1: s1, 2: s2 },
      stock: { a1: { id: "a1", ref: "J125", designation: "Joint plat DN125", qty: 4, seuil: 2, unit: "pcs", prix: 3.5, emplacement: "A1-2", fournisseur: "Fournisseur A" },
        a2: { id: "a2", ref: "V20", designation: "Vis M20x90", qty: 10, seuil: 32, seuilMax: 64, moq: 50, unit: "pcs", emplacement: "A2-1", fournisseur: "Fournisseur A", refFournisseur: "FA-2090", parMachine: 16 },
        a3: { id: "a3", ref: "TT150", designation: "Sonde TT BSPP 1/2 L150", qty: 8, seuil: 2, parMachine: 2, unit: "pcs", emplacement: "B1-1", fournisseur: "Fournisseur B" },
        a4: { id: "a4", ref: "LOC", designation: "Loctite 272 (flacon)", qty: null, unit: "pcs" } },
      machineFlow: { 2: { flow: "test", at: dIso(-5) + "T16:00:00.000Z" } },
      // v579 : dates prévues, arrêt résolu, remplacement et coûts fictifs pour le tableau de bord
      dashboard: { 2: { plannedStart: dIso(-12), plannedEnd: dIso(-7), sessionId: 2 }, 1: { plannedStart: dIso(-3), plannedEnd: dIso(4), sessionId: 1 } },
      replacements: { rp1: { id: "rp1", sessionId: 2, pj: "PJ903-2", stepName: "Turbine", designation: "Joint plat DN125", ref: "J125", qty: 2, unit: 3.5, total: 7, reason: "Casse / détérioration au montage", by: "lou.martin@exemple.fr", at: dIso(-11) + "T11:00:00.000Z" } },
      planConfig: { costs: { rate: 30, crew: 2, machineCrew: {}, stepCrew: {} },
        team: { v: 2, capH: 7, techs: ["Camille Durand", "Lou Martin", "Sam Petit"], skills: { "Camille Durand": { meca: 4, elec: 2, fluide: 3 }, "Lou Martin": { meca: 3, plomb: 2 }, "Sam Petit": { elec: 3, meca: 1, engins: 2 } }, stepSkill: {} } },
      // v580 : planning de production fictif (montage PJ901-1)
      stepModels: { "1_0": { sessionId: 1, stepIndex: 0, name: "demo_turbine.obj", ext: "obj", totalChunks: 1, version: "d1" } }, stepModelChunks: { "1_0_vd1_0": { text: demoObj() } },
      planning: { pl1: { id: "pl1", sessionId: 1, pj: "PJ901-1", sn: "2026-101-040", model: "ENO 40 (démo)", si: 0, stepName: "Turbine", itemId: "t1", label: "Génératrice", std: 4200, techs: ["Camille Durand"], tech: "Camille Durand", date: dIso(-3) },
        pl2: { id: "pl2", sessionId: 1, pj: "PJ901-1", sn: "2026-101-040", model: "ENO 40 (démo)", si: 0, stepName: "Turbine", itemId: "t2", label: "Injecteurs", std: 3600, techs: ["Camille Durand", "Lou Martin"], tech: "Camille Durand", date: dIso(-1) },
        pl3: { id: "pl3", sessionId: 1, pj: "PJ901-1", sn: "2026-101-040", model: "ENO 40 (démo)", si: 1, stepName: "Instrumentation", itemId: null, label: "Étape entière", std: 5400, techs: ["Sam Petit"], tech: "Sam Petit", date: dIso(0) } },
      andon: { an1: { id: "an1", color: "orange", reason: "Besoin d'aide technique", sessionId: 1, sn: "2026-101-040", stepName: "Turbine", si: 0, createdAt: t0, ackAt: null, resolvedAt: null, escalatedAt: null },
        an2: { id: "an2", color: "red", reason: "Arrêt : Pièce non conforme", sessionId: 2, sn: "2026-099-040", stepName: "Turbine", si: 0, createdAt: dIso(-9) + "T09:00:00.000Z", ackAt: dIso(-9) + "T09:06:00.000Z", resolvedAt: dIso(-9) + "T11:30:00.000Z", escalatedAt: null } },
      manquants: { m1: { id: "m1", sessionId: 1, pj: "PJ901-1", sn: "2026-101-040", comp: "Volutes", declaredAt: dIso(-4) + "T08:00:00.000Z", receivedAt: null, source: "manuel" } },
      notifications: { n1: { to: ["camille.durand@exemple.fr"], kind: "andon", title: "🚨 Andon ORANGE — aide · 2026-101-040", body: "ENO 40 (démo) · Turbine — Besoin d'aide technique", by: "Sam Petit", photos: 0, sessionId: 1, si: 0, createdAt: t0, readBy: [] } } }; });
  const orcRef = React.useRef(orc); orcRef.current = orc;
  const orcApi = { put: async (c, id, v) => { setOrc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: v } })); return true; }, del: async (c, id) => { setOrc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; },
    get: async (c, id) => (orcRef.current[c] || {})[id] || null, list: async c => orcRef.current[c] || {} };
  const mem = React.useRef({}), ui = { ...ORC_UI, print: () => notify("Impression (galerie)", "info"), lsGet: k => mem.current[k] || "", lsSet: (k, v) => { mem.current[k] = v; } };
  return <ProdOrc doc={doc} api={api} rows={frozenRows(DEMO_ROWS, r => getPjMeta(r.pj, r))} canEdit owner me={DEMO_ME.name} orc={orc} orcApi={orcApi} canFix ui={ui} meMail={DEMO_ME.email} />;
}
function CotechDemo() {
  const [doc, setDoc] = useState(COTECH_DEMO);
  const save = async (kind, item) => { setDoc(d => ({ ...d, [kind]: { ...(d[kind] || {}), [item.id]: item } })); return true; };
  const remove = async (kind, id) => { setDoc(d => { const m = { ...(d[kind] || {}) }; delete m[id]; return { ...d, [kind]: m }; }); return true; };
  const profiles = { byEmail: Object.fromEntries(DEMO_PEOPLE.map(p => [p.email.replace(/[.#$[\]/]/g, "_"), { ...p, pole: p.email === DEMO_ME.email ? "PERF INDUS" : "PROD", cotech: p.email === DEMO_ME.email ? "v" : "m" }])) };
  return <CotechPage me={DEMO_ME.email} myName={DEMO_ME.name} myPole="PERF INDUS" profiles={profiles} isOwner store={[doc, save, remove]} />;
}
const RETOURS_DEMO = { items: {
  r1: { id: "r1", type: "bug", t: "Le Gantt ne défile plus au doigt sur la tablette", pageT: "Gantt", byName: "Lou Martin", role: "testeur", screen: "tablette", at: "2026-11-24T09:12:00.000Z", done: false },
  r2: { id: "r2", type: "ko", t: "Trop de colonnes, je ne trouve pas la date de départ", pageT: "Liste", byName: "Sam Petit", role: "cdp", screen: "ordinateur", at: "2026-11-23T16:40:00.000Z", done: false },
  r3: { id: "r3", type: "idee", t: "Pouvoir filtrer les tests par banc", pageT: "Tests", byName: "Lou Martin", role: "testeur", screen: "ordinateur", at: "2026-11-22T11:05:00.000Z", done: true } } };
function RetoursDemo() {
  const [doc, setDoc] = useState(RETOURS_DEMO);
  const save = async r => { setDoc(d => ({ items: { ...d.items, [r.id]: r } })); return true; };
  return <><RetoursPanel store={[doc, save]} /><FeedbackBulb view="retours" onSend={async r => save({ ...r, id: "r" + Date.now(), byName: "Vous", at: new Date().toISOString(), done: false })} /></>;
}
export const DEMO_PAGES = [
  { id: "home", label: "Accueil", Render: Accueil, expect: [] },
  { id: "home-widgets", label: "Accueil · widgets", Render: AccueilWidgets, expect: ["Modifier l'accueil", "Prochain départ", "En retard sur l'initial", "Ligne d'atelier", "Tableau des départs"] },
  { id: "home-atelier", label: "Accueil · ligne d'atelier", Render: AccueilAtelier, expect: ["Ligne d'atelier", "Fiches suiveuses", "Montage méca", "Tableau des départs", "Écarts au planning initial", "Machines par gamme"] },
  { id: "home-vitrine", label: "Accueil · vitrine", Render: AccueilVitrine, expect: ["Modifier l'accueil"] },
  { id: "home-roles", label: "Accueil · gestion par rôle", Render: AccueilRoles, expect: ["Accueils par rôle", "Copier depuis un autre rôle…", "Partir de zéro", "Rétablir l'accueil par défaut", "modifié"] },
  { id: "cash-lundi", label: "Cash in · fiche du lundi", Render: FicheLundi, expect: ["Destinataires", "Envoi automatique chaque lundi", "M'envoyer un test"] },
  { id: "cash-enc", label: "Cash in · encaissements", Render: Encaissements, expect: ["À encaisser", "En retard", "Fonderie Est", "Encaissé aujourd'hui"] },
  { id: "home-produit", label: "Accueil · resp. produit", Render: AccueilProduit, expect: ["Livrables Produit", "P&ID validé", "Papeterie du Nord"] },
  { id: "sav", label: "SAV · équipe", Render: () => <SavDemo level="w" sub0="tickets" />, expect: ["SAV / MES", "TC-26-41", "Sucrerie Centre"] },
  { id: "sav-plan", label: "SAV · planning", Render: () => <SavDemo level="w" sub0="planning" />, expect: ["Lou Martin", "Demandes des chefs de projet", "Aujourd'hui"] },
  { id: "sav-dispo", label: "SAV · disponibilités", Render: () => <SavDemo level="w" sub0="dispo" />, expect: ["Équipe et ressources", "Réservation par les chefs de projet", "Disponibles"] },
  { id: "sav-cdp", label: "SAV · chef de projet", Render: () => <SavDemo level="r" sub0="planning" />, expect: ["SAV / MES", "Mes demandes", "Complet"] },
  { id: "sav-comp", label: "SAV · compétences", Render: () => <SavDemo level="a" sub0="competences" />, expect: ["Compétences"] },
  { id: "sav-kpi", label: "SAV · KPI", Render: () => <SavDemo level="w" sub0="kpi" />, expect: ["Affectation de l'équipe", "Interventions", "Finance"] },
  { id: "sav-parc", label: "SAV · parc", Render: () => <SavDemo level="w" sub0="parc" />, expect: ["PJ214", "Premium"] },
  { id: "bell", label: "Cloche", Render: Cloche, expect: [] },
  { id: "workshop", label: "Écran atelier", Render: () => <WorkshopScreen data={DEMO_ROWS} productionExclusions={{}} closurePeriods={[]} changeLog={[]} darkMode={false} onClose={no} />, expect: ["Cette semaine"] },
  { id: "inbox", label: "Notifications", Render: ATraiter, expect: ["À valider", "PJ901"] },
  { id: "table", label: "Liste", Render: Liste, expect: ["PJ901", "Papeterie du Nord"] },
  { id: "gantt", label: "Gantt", Render: Gantt, expect: ["PJ901"] },
  { id: "calendar", label: "Calendrier", Render: () => <Calendrier />, expect: [] },
  { id: "calmonth", label: "Calendrier · mois", Render: () => <Calendrier mode0="month" />, expect: [] },
  { id: "calagenda", label: "Calendrier · agenda", Render: () => <Calendrier mode0="agenda" />, expect: [] },
  { id: "comments", label: "Commentaires", Render: Commentaires, expect: ["Papeterie du Nord", "Répondre"] },
  { id: "tests", label: "Tests", Render: Tests, expect: [] },
  { id: "rai-pop", label: "RAI · fenêtre", Render: RaiDemo, expect: ["Identification (S/N)", "Plan d'action"] }, // v520 : la RAI n'est plus dans Tests, elle s'ouvre dans sa fenêtre // v443 : « Ouvrir la RAI » de la page Demandes
  { id: "tests-fiche", label: "Tests · fiche", Render: TestsFiche, expect: ["Qui teste ?", "Configuration ORC", "Checklist de tests", "Signature"] },
  { id: "turb-orc", label: "Turbines · besoins", Render: () => <Turbines tab0="orc" />, expect: ["Turbines prêtes · avec roue", "SAV-12"] },
  { id: "turb-prod", label: "Turbines · production", Render: () => <Turbines tab0="prod" />, expect: ["Turbines", "Charge de l'équipe"] },
  { id: "kpi", label: "Manager · KPI", Render: () => <Manager tab0="derives" />, expect: [] },
  { id: "fiche", label: "Manager · fiche projet", Render: () => <Manager tab0="fiche" />, expect: ["Point de la semaine", "Le mot de la semaine", "Risques et mitigations", "Ce qui a bougé", "Livrables produit", "Fiche projet"] },
  { id: "livrables", label: "Manager · livrables produit", Render: () => <Manager tab0="livrables" />, expect: ["Demander un livrable", "Table d'échange Modbus", "Écart moyen", "2 reports"] },
  { id: "retards", label: "Manager · retards", Render: () => <Manager tab0="retards" />, expect: [] },
  { id: "codir", label: "Rapport CODIR", Render: () => <CodirDialog data={DEMO_ROWS} initialData={DEMO_ROWS} comments={DEMO_COMMENTS} delays={[]} progress={DEMO_PROGRESS} onClose={() => notify("Dans le site : ferme le rapport", "info")} />, expect: [] },
  { id: "prodatelier", label: "Production ORC", Render: () => <ProdAtelierDemo />, expect: ["Production ORC", "Montage", "PJ901-1"] },
  { id: "carte", label: "Carte des PJ", Render: () => <div style={{ display: "grid", gap: 24, padding: 16 }}><PjWorldMap rows={DEMO_ROWS} onOpenPj={no} size="xl" /><div style={{ maxWidth: 560 }}><PjWorldMap rows={DEMO_ROWS} onOpenPj={no} size="m" /></div></div>, expect: ["Monde", "France"] },
  { id: "retours", label: "Retours (ampoule)", Render: () => <RetoursDemo />, expect: ["Retours sur les pages", "Trop de colonnes"] },
  { id: "cotech", label: "CoTech", Render: () => <CotechDemo />, expect: ["CoTech", "Sujets", "Joint de bride condenseur"] },
  { id: "serie", label: "Passeport ORC", Render: () => <MachinesDemo><Manager tab0="serie" /></MachinesDemo>, expect: [] },
  { id: "fermetures", label: "Réglages · fermetures", Render: () => <Manager tab0="vacances" />, expect: [] },
  { id: "personnes", label: "Personnes", Render: () => <Manager tab0="personnes" />, expect: [] },
  { id: "nouveautes", label: "Réglages · nouveautés", Render: () => <Manager tab0="nouveautes" />, expect: [] },
  { id: "fiche-pj", label: "Fiche d'un PJ", Render: FichePj, expect: [] },
  { id: "changes", label: "Modifications", Render: Modifs, expect: [] },
  { id: "access", label: "Personnes et accès", Render: Acces, expect: [] },
  { id: "achats", label: "Achats / Appro", Render: AchatsDemo, expect: [] },
  { id: "planner", label: "Planificateur", Render: Planificateur, expect: [] },
  { id: "menu-verre", label: "Menu · verre flottant", Render: () => <><MenuVerre /><Accueil /></>, expect: ["Nouveau : verre flottant", "Personnes et accès"] }, // v471
  { id: "menu-icones", label: "Menu · icônes proposées", Render: MenuIcones, expect: ["camembert", "Finance"] }, // v472
  ...EXTRA_PAGES, // v433 : connexion, Cash in complet, rapports imprimés
];
