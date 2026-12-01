// v585 — Production ORC : jeu de données FICTIF (gamme « ENO 40 (démo) », montages, stock, andons, planning…) partagé par la galerie
// (?demo&page=prodatelier) et l'aperçu du kit (npm run kit:orc). Aucune vraie donnée : ce fichier est dans le dépôt public et sort de
// l'entreprise avec le kit. Fichier du kit : React, thème, NavIcon et ./ seulement.
import * as M from "./model";

const dIso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
export const ORC_DEMO_REF = { MODELS: { demo40: { id: "demo40", name: "ENO 40 (démo)", ref: "Gamme fictive", desc: "Gamme de démonstration de la galerie", power: "40 kW", available: true, getSteps: { fn: "() => STEPS_DEMO" } },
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
// v583 : modèle 3D fictif (trois blocs nommés) pour la vue 3D de la galerie
// v630 : caisses de l'ordo — la gamme 180 LT des PJ fictifs de la galerie reçoit la nomenclature de démonstration ; appros longs fictifs
ORC_DEMO_REF.CAISSE_BOM.eno180ltv3 = { ...ORC_DEMO_REF.CAISSE_BOM.demo40, nom: "Caisse atelier 180 LT (démo)" };
export const ORC_DEMO_APPROS = { PJ901: [{ des: "Échangeur à plaques (démo)", ref: "DEMO-E1", four: "Fournisseur A", lt: 70, po: "PO 9001", livraison: "2026-11-18", statut: "livre", besoin: "" },
  { des: "Variateur 160 kW (démo)", ref: "DEMO-V1", four: "Fournisseur B", lt: 84, po: "PO 9002", livraison: "2027-01-20", statut: "attente", besoin: "" }, { des: "Vis M8 (démo)", ref: "DEMO-V8", four: "Fournisseur C", lt: 5, po: "", livraison: "", statut: "apasser", besoin: "" }],
  PJ902: [{ des: "Pompe cycle (démo)", ref: "DEMO-P1", four: "Fournisseur A", lt: 56, po: "PO 9003", livraison: "2026-11-25", statut: "livre", besoin: "" }] };
export const demoObj = () => { let t = "", v = 0; [["demo.010", 0, 0, 0, 400, 300, 300], ["demo.008", 450, 0, 0, 200, 200, 600], ["demo.099", 0, 350, 0, 40, 40, 40]].forEach(([n, x, y, z, a, b, c]) => {
  t += "o " + n + "\n"; [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]].forEach(q => { t += "v " + (x + q[0]) + " " + (y + q[1]) + " " + (z + q[2]) + "\n"; });
  [[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4], [4, 8, 5, 1]].forEach(f => { t += "f " + f.map(i => i + v).join(" ") + "\n"; }); v += 8; }); return t; };
export function makeDemoOrc() { const ref = ORC_DEMO_REF, steps = ref.STEPS_DEMO;
    const s1 = M.newSession({ model: ref.MODELS.demo40, steps, projet: "PJ901-1", serie: "2026-101-040", comps: { turbines: "ok", pompes: "ok" }, startComps: ref.START_COMPS });
    s1.id = 1; s1.op = "Camille Durand"; s1.steps[0].items[0] = { ...s1.steps[0].items[0], actions: [true], opDone: true, opDate: "20/11/2026", veDone: true, veDate: "20/11/2026" };
    const s2 = M.newSession({ model: ref.MODELS.demo40, steps, projet: "PJ903-2", serie: "2026-099-040", comps: { turbines: "ok", pompes: "missing" }, startComps: ref.START_COMPS });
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
      notifications: { n1: { to: ["camille.durand@exemple.fr"], kind: "andon", title: "🚨 Andon ORANGE — aide · 2026-101-040", body: "ENO 40 (démo) · Turbine — Besoin d'aide technique", by: "Sam Petit", photos: 0, sessionId: 1, si: 0, createdAt: t0, readBy: [] } } }; }
