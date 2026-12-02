// v637 : données d'exemple FICTIVES de la page Onboarding RH (galerie du site et aperçu du kit du responsable RH).
// Aucune vraie personne : le kit sort de l'entreprise. Dates relatives à aujourd'hui.
const kd = k => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const fait = (k, by) => ({ at: kd(k) + "T09:00:00.000Z", by });
export const makeDemoOnb = () => ({
  arrivees: {
    d1: { nom: "Personne A (exemple)", poste: "Technicienne de montage", service: "Atelier", contrat: "cdi", arrivee: kd(-12), manager: "Manager atelier", parrain: "Parrain A", note: "",
      done: { t01: fait(-27, "RH"), t02: fait(-22, "RH"), t03: fait(-15, "Informatique"), t04: fait(-14, "Services généraux"), t05: fait(-15, "Manager atelier"), t06: fait(-12, "Manager atelier"), t07: fait(-12, "RH"), t08: fait(-12, "Services généraux") }, na: {} },
    d2: { nom: "Personne B (exemple)", poste: "Ingénieur essais", service: "Tests", contrat: "cdi", arrivee: kd(6), manager: "Responsable des tests", parrain: "", note: "Badge à prévoir pour le banc 2",
      done: { t01: fait(-10, "RH") }, na: {} },
    d3: { nom: "Personne C (exemple)", poste: "Alternant chef de projet", service: "Projets", contrat: "alternance", arrivee: kd(25), manager: "Chef de projet", parrain: "Parrain C", note: "",
      done: {}, na: { t04: true } },
    d4: { nom: "Personne D (exemple)", poste: "Acheteuse", service: "Achats", contrat: "cdi", arrivee: kd(-70), manager: "Responsable achats", parrain: "Parrain D", note: "",
      done: Object.fromEntries(["t01", "t02", "t03", "t04", "t05", "t06", "t07", "t08", "t09", "t10", "t11", "t12"].map(t => [t, fait(-60, "RH")])), na: {} },
  },
  // v646 : annuaire FICTIF (organigramme de l’aperçu) — aucune vraie personne
  annuaire: {
    o1: { nom: "Direction (exemple)", poste: "Directeur de BU", bu: "BU ORC", manager: "", service: "BU ORC" },
    o2: { nom: "Manager atelier", poste: "Chef d’atelier", bu: "BU ORC", manager: "Direction (exemple)", service: "BU ORC", pole: "Production" },
    o3: { nom: "Technicien 1 (exemple)", poste: "Technicien de production", bu: "BU ORC", manager: "Manager atelier", service: "BU ORC" },
    o4: { nom: "Technicien 2 (exemple)", poste: "Technicien de production", bu: "BU ORC", manager: "Manager atelier", service: "BU ORC" },
    o5: { nom: "Responsable des tests", poste: "Responsable des tests", bu: "BU ORC", manager: "Direction (exemple)", service: "BU ORC", pole: "Tests" },
    o6: { nom: "Testeur (exemple)", poste: "Technicien d’essais", bu: "BU ORC", manager: "Responsable des tests", service: "BU ORC" },
    o7: { nom: "Responsable achats", poste: "Responsable achats", bu: "BU ORC", manager: "Direction (exemple)", service: "BU ORC" },
    o11: { nom: "Personne B (exemple)", poste: "Ingénieur essais", bu: "BU ORC", manager: "Responsable des tests", service: "BU ORC" }, // v652 : en parcours d’intégration (arrivée d2)
    o8: { nom: "Secrétariat général (exemple)", poste: "Secrétaire général", bu: "BU Back Office", manager: "", service: "BU Back Office" },
    o9: { nom: "Comptable (exemple)", poste: "Comptable", bu: "BU Back Office", manager: "Secrétariat général (exemple)", service: "BU Back Office" },
    o10: { nom: "Informaticien (exemple)", poste: "Informaticien", bu: "BU Back Office", manager: "Secrétariat général (exemple)", service: "BU Back Office" },
  },
  taches: {},
  params: { alerteJ: 7 },
  access: [],
});
