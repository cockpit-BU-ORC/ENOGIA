// v433 (audit complet : « rajoute les éléments marqués hors audit ») : pages de la galerie qui manquaient — écran de connexion,
// Cash in complet (public/cashin.html dans son cadre, données fictives), rapports imprimés (CODIR, PV de tests, checklist de debug,
// RAI, dossier machine) rendus dans un cadre au lieu d'une nouvelle fenêtre. Aucune lecture ni écriture Firestore.
import React, { useContext, useEffect, useRef } from "react";
import { T } from "../theme";
import { DEMO_ROWS, DEMO_COMMENTS, DEMO_PROGRESS, DEMO_TESTS, DEMO_CASHIN } from "./demoData";
import { LoginScreen } from "../components/LoginScreen";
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
  { id: "x4", pj: "PJ902", jalon: "Mise en service", pct: 10, montant: 12000, delai: 30, statut: "future", factPrevue: day(75), encPrevue: day(105), encReelle: null, produit: true }];
function CashFull() {
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { const m = e.data, w = ref.current && ref.current.contentWindow; if (!m || m.src !== "cashin" || !w || e.source !== w) return;
      const post = x => w.postMessage({ src: "cashin-host", ...x }, window.location.origin);
      if (m.type === "ready") { post({ type: "theme", ...cashinTheme() }); post({ type: "state", exists: true, data: { labels: { ...DEMO_CASHIN.labels, PJ904: "Cimenterie Sud", PJ907: "Chimie Rhône" }, rows: CASH_ROWS } }); }
      else if (m.id) post({ type: "ack", id: m.id, ok: true }); };
    window.addEventListener("message", h); return () => window.removeEventListener("message", h);
  }, []);
  return <><Cap>Tableau complet du Cash in, avec des données fictives.</Cap><iframe ref={ref} title="Cash in" data-demo-doc="1" src={(process.env.PUBLIC_URL || "") + "/cashin.html"} style={{ width: "100%", height: 1500, border: 0 }} /></>;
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

export const EXTRA_PAGES = [
  { id: "login", label: "Connexion", Render: LoginScreen, expect: [] },
  { id: "cash-full", label: "Cash in · tableau complet", Render: CashFull, expect: [] },
  { id: "rep-codir", label: "Rapport · CODIR", Render: Codir, expect: [] },
  { id: "rep-pv", label: "Rapport · PV de tests", Render: Pv, expect: [] },
  { id: "rep-debug", label: "Rapport · checklist de debug", Render: Debug, expect: [] },
  { id: "rep-rai", label: "Rapport · RAI", Render: Rai, expect: [] },
  { id: "rep-dossier", label: "Rapport · dossier machine", Render: Dossier, expect: [] },
];
