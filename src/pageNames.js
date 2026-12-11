// v788 : nom d'une page du menu à partir de son code de vue (« table » → « Liste ») ; « vue.sous-page » → « Vue › sous-page ».
// Petit module partagé (mesure d'usage, retours de l'ampoule) : rien de lourd à importer.
export const PAGE_L = { home: "Accueil", table: "Liste", gantt: "Gantt", calendar: "Calendrier", changes: "Modifications", comments: "Commentaires", demandes: "Demandes", tests: "Tests", planner: "Planificateur",
  cashin: "Cash in", turbines: "Turbines", achats: "Achats / Appro", manager: "Manager", access: "Personnes et accès", sav: "SAV / MES",
  prodatelier: "Production ORC", prodturb: "Production turbines", cotech: "CoTech", serie: "Passeport ORC", onboarding: "Onboarding RH", retours: "Retours", assistant: "Demander au Cockpit" };
export const pageL = p => { const [v, s] = String(p || "").split("."); return (PAGE_L[v] || v) + (s ? " › " + s : ""); };
