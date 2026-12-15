// v433 (audit complet : « rajoute les éléments marqués hors audit ») : pages de la galerie qui manquaient — écran de connexion,
// Cash in complet (public/cashin.html dans son cadre, données fictives), rapports imprimés (CODIR, PV de tests, checklist de debug,
// RAI, dossier machine) rendus dans un cadre au lieu d'une nouvelle fenêtre. Aucune lecture ni écriture Firestore.
import React, { useContext, useEffect, useRef, useState } from "react";
import { CashBoard } from "../components/CashBoard";
import { setCashinDoc, getCashinDoc } from "../cashinLink";
import { T } from "../theme";
import { DEMO_ROWS, DEMO_COMMENTS, DEMO_PROGRESS, DEMO_TESTS, DEMO_CASHIN } from "./demoData";
import { LoginScreen } from "../components/LoginScreen";
import { OfflineLoginSetup } from "../components/OfflineLoginSetup"; // v869
import { Btn } from "../components/SharedUI";
import { CodirDialog } from "../components/CodirReport";
import { testReportHtml } from "../testReport";
import { debugHtml } from "../debugPdf";
import { DEBUG_SECTIONS } from "../debugChecklist";
import { raiHtml } from "../rai";
import { dossierHtml } from "../dossierMachine";
import { passportRows, gammeKey } from "../passport";
import { catalogOf, planOf, testersOf, activeSections } from "../testPlan";
import { getPjMeta, presenceKind } from "../pjMeta";
import { cashinTheme } from "../cashinData";
import { MachinesDemoCtx } from "../machinesCtx";
import { setOwner, setSuperAdmin } from "../roles";
import { DemandesPage } from "../components/DemandesPage";
import { KpiQualite } from "../components/KpiQualite";
import { Briques } from "./Briques";
import { Planche } from "./Planche"; // planche visuelle (09/12/2026)
import { ListViews } from "../components/ListViews";
import { useListFilters } from "../listFilters";
import { activeFilters, snapOf } from "../listViews";
import { ReleasePopup } from "../components/ReleaseNotes";
import { RELEASES } from "../releaseNotes";
import { bilanHtml, colisageHtml } from "../pjDocs";
import { PjDialogCtx } from "../pjDialogCtx";
import { setAskState } from "../demandes";
import { setAction } from "../raiAction";
import { cdpWeeklyReport, snapshotOf, cdpHtml } from "../cdpWeekly";

const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const R0 = DEMO_ROWS.find(r => r.pj === "PJ903-2") || DEMO_ROWS[0];
const safe = f => { try { return f(); } catch (e) { return "<p style='font:14px sans-serif;padding:20px'>Rapport non rendu : " + String((e && e.message) || e).replace(/</g, "&lt;") + "</p>"; } };
const Cap = ({ children }) => <p style={{ margin: "0 0 8px", fontSize: 12, color: T.ink500 }}>{children}</p>;
function Doc({ html, title }) { return <><Cap>{title} tel qu'il s'imprime, avec des données fictives.</Cap><iframe title={title} data-demo-doc="1" srcDoc={html} style={{ width: "100%", height: 1500, border: "1px solid " + T.line, borderRadius: 8, background: "#fff" }} /></>; }

// Cash in complet : même page que le site, alimentée par le même échange de messages que CashInTab (état + thème), sans base.
const CASH_ROWS = [...DEMO_CASHIN.rows,
  { id: "x1", pj: "PJ904", jalon: "À la commande", pct: 30, montant: 96000, delai: 30, statut: "future", factPrevue: day(40), factInit: day(20), encPrevue: day(70), encInit: day(50), encReelle: null },
  { id: "x2", pj: "PJ904", jalon: "FAT", pct: 40, montant: 128000, delai: 30, statut: "future", factPrevue: day(120), encPrevue: day(150), encReelle: null },
  { id: "x3", pj: "PJ907", jalon: "Livraison", pct: 50, montant: 87500, delai: 45, statut: "future", factPrevue: day(55), encPrevue: day(100), encReelle: null, epc: true },
  { id: "x4", pj: "PJ902", jalon: "Mise en service", pct: 10, montant: 12000, delai: 30, statut: "future", factPrevue: day(75), encPrevue: day(105), encReelle: null, produit: true },
  { id: "x5", pj: "PJ902", jalon: "Plans validés", pct: 10, montant: 15000, delai: 30, statut: "paid", factReelle: day(-50), encPrevue: day(-20), encReelle: day(-20) }]; // v782 : deux jalons le même mois, un payé et un en retard
// v605 : tableau complet = page du site (CashBoard) ; enregistrement simulé dans la mémoire de la galerie
function CashFull() {
  useState(() => { setCashinDoc({ labels: { ...DEMO_CASHIN.labels, PJ904: "Cimenterie Sud", PJ907: "Chimie Rhône" }, owners: { PJ902: "Responsable A", PJ905: "Responsable B", PJ904: "Responsable A" }, totals: {}, rows: JSON.parse(JSON.stringify(CASH_ROWS)) }); return 0; });
  const save = async body => { setCashinDoc({ ...(getCashinDoc() || {}), ...body }); };
  return <><Cap>Tableau complet de Finance, avec des données fictives.</Cap><CashBoard authorName="Démo" saveDoc={save} /></>;
}

// v614 : synthèse du lundi des chefs de projet, avec une photo du lundi précédent fictive (dates et états qui ont bougé)
function CdpLundi() {
  const html = React.useMemo(() => {
    const today = "2026-11-30", ctx = { today, chefs: ["Emmy", "Clément"],
      base: { PJ901: { chefProjet: "Emmy B.", nomProjet: "Papeterie du Nord" }, PJ905: { chefProjet: "Emmy B.", nomProjet: "Fonderie Est" }, PJ902: { chefProjet: "Emmy B.", nomProjet: "Verrerie Alpes" }, PJ903: { chefProjet: "Clément M.", nomProjet: "Biogaz Ouest" }, PJ904: { chefProjet: "Clément M.", nomProjet: "Cimenterie Sud" }, PJ906: { chefProjet: "Clément M.", nomProjet: "Sucrerie Centre" } },
      over: { PJ905: { weeks: { "2026-48": { feux: { planning: "green" } }, "2026-49": { feux: { planning: "yellow" } } }, actions: [{ text: "Relancer le client pour le PV signé", done: true, doneAt: "2026-11-26" }], mitigations: [{ risk: "Disponibilité du banc 2 en décembre", createdAt: "2026-11-25" }] }, PJ904: { weeks: { "2026-47": { feux: {} } } } },
      rows: [{ pj: "PJ901", tests: "2026-12-08", depart: "2026-12-19" }, { pj: "PJ905", tests: "2026-11-28", depart: "2026-12-10" }, { pj: "PJ902", depart: "2027-02-10" }, { pj: "PJ903-1", depart: "2027-01-19" }, { pj: "PJ904", depart: "2027-03-01" }, { pj: "PJ906", depart: "2027-04-01" }],
      etat: { PJ901: "ELEC", PJ905: "TESTS", PJ902: "MONTAGE", "PJ903-1": "MONTAGE", PJ904: "En fabrication", PJ906: "NOT ORDERED" },
      initial: [{ pj: "PJ901", depart: "2026-12-07" }, { pj: "PJ903-1", depart: "2027-01-05" }],
      delays: { PJ901: [{ type: "Fournisseur – retard de livraison", days: 5, note: "Échangeurs livrés avec une semaine de retard", date: "2026-11-25" }], "PJ903-1": [{ type: "Atelier / production", days: 7, date: "2026-11-27" }] },
      comments: { PJ905: [{ author: "Camille", text: "Client présent le 03/12 pour la FAT", date: "2026-11-27" }] },
      livrables: [{ id: "l", pj: "PJ905", nom: "Manuel utilisateur", livre: true, livreAt: "2026-11-26" }],
      cashin: { rows: [{ id: "a", pj: "PJ905", jalon: "FAT 40 %", montant: 182000, factReelle: "2026-11-26", encPrevue: "2026-12-26" }, { id: "b", pj: "PJ903", jalon: "Approvisionnement 30 %", montant: 282000, factReelle: "2026-10-01", encReelle: "2026-11-24" }, { id: "c", pj: "PJ902", jalon: "Livraison 30 %", montant: 72000, factReelle: "2026-10-24", encPrevue: "2026-11-24" }] } };
    const snap = snapshotOf(ctx); snap.PJ901 = { ...snap.PJ901, tests: "2026-12-01", depart: "2026-12-12" }; snap.PJ905 = { ...snap.PJ905, etat: "ELEC" }; snap["PJ903-1"] = { ...snap["PJ903-1"], depart: "2027-01-05" };
    return cdpHtml(cdpWeeklyReport({ ...ctx, prev: { at: "2026-11-23T10:00:00Z", snap } }), { appUrl: "https://exemple.test" });
  }, []);
  return <><Cap>Mail de la synthèse du lundi (10 h, au propriétaire), avec des données fictives.</Cap><iframe title="Synthèse du lundi" srcDoc={html} style={{ width: "100%", height: "80dvh", border: "none", borderRadius: 16, background: T.card }} /></>;
}

function Codir() { setOwner(true); setSuperAdmin(true); useEffect(() => () => { setOwner(false); setSuperAdmin(false); }, []);
  return <><Cap>Rapport CODIR ouvert comme depuis une fiche projet, avec des données fictives.</Cap><CodirDialog data={DEMO_ROWS} initialData={DEMO_ROWS} comments={DEMO_COMMENTS} delays={[]} progress={DEMO_PROGRESS} initialPj="PJ901" onClose={() => {}} /></>; }

const Pv = () => <Doc title="PV de tests" html={safe(() => { const catalog = catalogOf(DEMO_TESTS), plan = planOf(DEMO_TESTS, R0.pj), kind = presenceKind(R0.clientPresence || null);
  return testReportHtml({ r: R0, meta: getPjMeta(R0.pj, R0), plan, catalog, act: activeSections(kind), testers: testersOf(DEMO_TESTS), signs: {}, certs: [], base: window.location.origin + (process.env.PUBLIC_URL || "") + "/report/", kindLabel: "Interne seul", presence: "" }); })} />;

const Debug = () => <Doc title="Checklist de debug" html={safe(() => { const rows = {}; DEBUG_SECTIONS.forEach((s, i) => s.items.forEach((it, j) => { rows[it.id] = { v: (i + j) % 7 === 3 ? "nok" : "ok", pb: (i + j) % 7 === 3 ? "Capteur débranché" : "", cause: (i + j) % 7 === 3 ? "Câblage" : "", fix: (i + j) % 7 === 3 ? "Rebranché" : "", t: "5" }; }));
  return debugHtml({ pj: R0.pj, date: day(-2), name: "Lou Martin", debug: { rows, date: day(-2), name: "Lou Martin" }, sign: null }); })} />;

function Rai() { const c = useContext(MachinesDemoCtx) || {}, d = c.machinesDoc || {}, pj = "PJ902", r = DEMO_ROWS.find(x => x.pj === pj) || R0, meta = getPjMeta(pj, r);
  return <Doc title="RAI" html={safe(() => raiHtml({ R: (d.rai || {})[pj] || {}, pass: (d.pass || {})[pj] || {}, info: { ref: pj + "-741-RA001-A", date: day(-10), pj, client: meta.nomProjet || "", gamme: r.gamme || "", config: "", sn: meta.numSerie || "", software: "", chef: meta.chefProjet || "" }, photos: [] }))} />; }

function Dossier() { const c = useContext(MachinesDemoCtx) || {}, d = c.machinesDoc || {}, pj = "PJ902", r = DEMO_ROWS.find(x => x.pj === pj) || R0;
  return <Doc title="Dossier machine" html={safe(() => dossierHtml({ r, meta: getPjMeta(pj, r), rows: passportRows(d, pj, r.gamme), R: (d.rai || {})[pj] || {}, photos: [], std: gammeKey(d, r.gamme) }))} />; }

// v447 : bilan de fin de PJ et liste de colisage, avec des données fictives
const strip = h => h.replace(/<script>[\s\S]*$/, "</body></html>"); // pas d'impression automatique dans la galerie
function Bilan() { const pj = "PJ902", r = { ...(DEMO_ROWS.find(x => x.pj === pj) || R0), drift: 6 };
  return <Doc title="Bilan de fin de PJ" html={safe(() => strip(bilanHtml({ r, meta: getPjMeta(pj, r), delays: [{ type: "Retard fournisseur", days: 3, note: "Armoire livrée en retard", author: "Camille Durand", date: day(-30) }, { type: "NC interne", days: 1, note: "Reprise du câblage", author: "Lou Martin", date: day(-12) }],
    tests: { total: 7, ok1: 6, fails: 1, pct: 86 }, verdict: { label: "Acceptée avec réserves", signed: 6, signers: 6, nok: 1, openActs: 1 }, R: { actions: [{ t: "Plaque CE absente", bloq: true, pole: "PROD", due: day(-3), done: day(-1) }, { t: "Notice en anglais manquante", pole: "PRODUIT", due: day(5), done: "" }] }, dem: [{ st: "fait" }, { st: "fait" }, { st: "" }] })))} />; }
function Colisage() { const pj = "PJ902", r = DEMO_ROWS.find(x => x.pj === pj) || R0;
  return <Doc title="Liste de colisage" html={safe(() => strip(colisageHtml({ r, meta: getPjMeta(pj, r), dims: { L: "3,0 m", l: "2,2 m", H: "2,4 m", P: "5 600 kg" } })))} />; }

// v440 : page Demandes — commentaires avec échéance et actions de RAI fictifs, en mémoire (les boutons se voient, rien n'est écrit)
const dd = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const ME = "camille.durand@exemple.fr", NAMES = { [ME]: "Camille Durand", "alex.moreau@exemple.fr": "Alex Moreau", "noa.petit@exemple.fr": "Noa Petit" };
function Demandes() {
  const [com, setCom] = React.useState(() => ({
    PJ902: [{ author: "Sam Petit", text: "Confirmer la date de livraison de l'armoire", date: dd(-5), mentions: [ME], ask: { to: [ME], due: dd(-2), st: "" } },
      { author: "Camille Durand", text: "Valider la note de calcul", date: dd(-1), mentions: ["noa.petit@exemple.fr"], seen: [{ email: "noa.petit@exemple.fr", at: dd(0) }], ask: { to: ["noa.petit@exemple.fr"], due: dd(6), st: "" } }],
    PJ905: [{ author: "Lou Martin", text: "Envoyer le plan d'implantation révisé au client", date: dd(-3), mentions: [ME], ask: { to: [ME], due: dd(1), st: "pris" } }],
    PJ901: [{ author: "Sam Petit", text: "Relire la fiche de lancement de fab avant signature", date: dd(-1), mentions: [ME], ask: { to: [ME], due: dd(2), st: "" } },
      { author: "Camille Durand", text: "Mettre à jour le P&ID après la revue", date: dd(-6), ask: { to: ["alex.moreau@exemple.fr"], due: dd(-1), st: "fait", at: dd(-1), by: "Alex Moreau" } }],
    PJ903: [{ author: "Camille Durand", text: "Commander le choke manquant", date: dd(-4), mentions: ["alex.moreau@exemple.fr"], ask: { to: ["alex.moreau@exemple.fr"], due: dd(-1), st: "" } }],
    PJ907: [{ author: "Lou Martin", text: "Réserver le banc 2 pour la FAT client", date: dd(-1), mentions: [ME], ask: { to: [ME], due: dd(12), st: "" } }] }));
  const [rai, setRai] = React.useState(() => ({ PJ901: { actions: [{ id: "a1", t: "Plaque CE absente", bloq: true, pole: "PROD", by: "Sam Petit", at: dd(-8), done: "", due: dd(-3) },
    { id: "a2", t: "Étiquettes de câbles à refaire côté armoire", pole: "PROD", who: ME, by: "Sam Petit", at: dd(-4), done: "", due: dd(4) }] },
    PJ902: { actions: [{ id: "a1", t: "Notice d'exploitation en anglais manquante", pole: "PRODUIT", by: "Camille Durand", at: dd(-2), done: "", due: dd(5) }] } }));
  return <DemandesPage comments={com} rai={rai} me={ME} myName="Camille Durand" pole="PROD" nameOf={e => NAMES[e] || e} openPj={() => {}} openRai={() => {}}
    onAsk={(pj, idx, patch) => setCom(c => ({ ...c, [pj]: setAskState(c[pj], idx, patch, "Camille Durand") }))} onRai={(pj, aid, patch) => setRai(r => ({ ...r, [pj]: setAction(r[pj], aid, patch) }))} />; }

// v445 : KPI › Qualité et fiabilité — planning initial fictif (dates du planning avancées de 0, 4 ou 8 jours selon la machine)
const shift = (v, n) => { if (!v) return v; const d = new Date(v); d.setDate(d.getDate() - n); return d.toISOString(); };
const DEMO_INI = Object.fromEntries(DEMO_ROWS.map((r, i) => [r.pj, { ...r, arrivee: shift(r.arrivee, 0), tests: shift(r.tests, (i % 3) * 4), finProd: shift(r.finProd, (i % 3) * 4), depart: shift(r.depart, (i % 2) * 6) }]));
const Qualite = () => <PjDialogCtx.Provider value={{ testsDoc: DEMO_TESTS }}><KpiQualite rows={DEMO_ROWS.filter(r => r.etat !== "SLOT_LIBRE")} initialByPJ={DEMO_INI} hasInitial onOpenPj={() => {}} /></PjDialogCtx.Provider>;

// v459 : bouton « Vues » de la Liste, avec de vrais filtres en mémoire (rangés sur ce poste, comme dans le site)
function Vues() { const f = useListFilters(), act = activeFilters(snapOf(f));
  return <div><ListViews filters={f} apply={f.applyAll} /><Cap>Le bouton « Vues » est dans la barre du haut. Filtres actifs : {act.length ? act.join(", ") : "aucun"}.</Cap>
    <div style={{ display: "flex", gap: 8 }}><button type="button" onClick={() => f.setOnlyDrift(!f.onlyDrift)} style={{ minHeight: 32 }}>Basculer « en dérive seulement »</button><button type="button" onClick={() => f.setSelPays(f.selPays ? null : new Set(["Italie"]))} style={{ minHeight: 32 }}>Basculer le filtre pays</button></div></div>; }

// v733 : l'ouverture par le cadran, rejouable (le calque de connexion est au-dessus de la galerie, comme au-dessus du site)
const LOADS_OK = [{ l: "Session ouverte", ok: true }, { l: "Planning", ok: true, v: "42 PJ en cours" }, { l: "Tests et bancs", ok: true }, { l: "Votre accueil", ok: true }];
// v734 : l'accueil de démonstration derrière (Behind, donné par demoPages), dans un <main id="enogia-main"> comme dans le site
export function LoginOpen({ Behind }) {
  const [n, setN] = useState(1), [on, setOn] = useState(true);
  return <div><p style={{ fontSize: 14, color: T.ink500 }}>L'écran de connexion s'ouvre sur cette page. <Btn onClick={() => { setN(n + 1); setOn(true); }}>Rejouer</Btn></p>
    {Behind && <main id="enogia-main"><Behind /></main>}
    {on && <div key={n} className="e-login-layer"><LoginScreen welcome="Camille Durand" loads={LOADS_OK} onDone={() => setOn(false)} /></div>}</div>;
}
export const EXTRA_PAGES = [
  { id: "liste-vues", label: "Liste · vues", Render: Vues, expect: ["Filtres actifs"] }, // v459
  { id: "nouveautes-pop", label: "Nouveautés · fenêtre", Render: () => <ReleasePopup releases={RELEASES.slice(0, 4)} userName="Camille Durand" onClose={() => {}} onGo={() => {}} />, expect: ["quoi de neuf", "C'est compris"] }, // v453
  { id: "briques", label: "Planche des briques", Render: Briques, expect: ["Titre de page", "Boutons", "Filtres", "Tableau", "Carte", "État vide", "Fenêtre", "Message", "Onglets", "Ruban d'étapes"] }, // v451, v458
  { id: "planche", label: "Planche visuelle", Render: Planche, expect: ["Planche visuelle du Cockpit", "Couleurs", "Boutons", "Choix et filtres", "Statuts et repères", "Animations"] },
  { id: "kpi-qualite", label: "Manager · KPI qualité", Render: Qualite, expect: ["Tests réussis du premier coup", "Jalons tenus"] },
  { id: "demandes", label: "Demandes", Render: Demandes, expect: ["On me demande", "Plaque CE absente"] },
  { id: "login", label: "Connexion", Render: LoginScreen, expect: [] },
  { id: "login-wrong", label: "Connexion · compte refusé", Render: () => <LoginScreen demoWrong="prenom.nom@gmail.com" />, expect: ["Choisir un autre compte"] }, // v709 (audit L6), v733
  { id: "login-offline", label: "Connexion · sans internet", Render: () => <LoginScreen demoOffline={{ name: "Camille Durand", email: "camille.durand@exemple.fr", hello: true, fails: 0, left: 5, expired: false, expires: Date.now() + 5 * 86400000 }} />, expect: ["Se connecter avec mon code"] }, // v869
  { id: "login-offline-setup", label: "Connexion sans internet · activation", Render: () => <OfflineLoginSetup user={{ uid: "demo-galerie", email: "camille.durand@exemple.fr", displayName: "Camille Durand", metadata: { lastSignInTime: new Date().toUTCString() } }} onClose={() => {}} />, expect: ["Activer sur cet appareil"] }, // v869
  { id: "login-run", label: "Connexion · cycle en marche", Render: () => <LoginScreen demoRun={1} />, expect: ["La source chaude arrive"] }, // v450
  { id: "login-welcome", label: "Connexion · bienvenue et chargement", Render: () => <LoginScreen welcome="Camille Durand" loads={[{ l: "Session ouverte", ok: true }, { l: "Planning", ok: true, v: "42 PJ en cours" }, { l: "Tests et bancs", ok: true }, { l: "Votre accueil", ok: false }]} />, expect: ["Bonjour Camille", "Votre accueil"] }, // v733
  { id: "login-open", label: "Connexion · ouverture sur l'accueil", Render: LoginOpen, expect: ["Rejouer"] }, // v733
  { id: "cash-full", label: "Finance · tableau complet", Render: CashFull, expect: ["Ce qui bloque", "Délais de paiement", "Cash par mois", "Payés dans le délai"] },
  { id: "rep-codir", label: "Rapport · CODIR", Render: Codir, expect: [] },
  { id: "cdp-lundi", label: "Mail · synthèse du lundi des chefs de projet", Render: CdpLundi, expect: [] },
  { id: "rep-pv", label: "Rapport · PV de tests", Render: Pv, expect: [] },
  { id: "rep-debug", label: "Rapport · checklist de debug", Render: Debug, expect: [] },
  { id: "rep-rai", label: "Rapport · RAI", Render: Rai, expect: [] },
  { id: "rep-dossier", label: "Rapport · dossier machine", Render: Dossier, expect: [] },
  { id: "rep-bilan", label: "Rapport · bilan de fin de PJ", Render: Bilan, expect: [] },
  { id: "rep-colisage", label: "Rapport · liste de colisage", Render: Colisage, expect: [] },
];
