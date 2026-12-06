// v183 — Nom du site (choisi par Gabriel) : un seul endroit pour le nom, le périmètre et le sous-titre,
// repris par le menu, l'accueil, l'écran de connexion, l'écran de transition et le titre de l'onglet.
// v220 (demandé : « l'outil devient global à la BU ORC d'ENOGIA, je dois changer le titre du site ») : ENOGIA · BU ORC
// v232 (choisi par Gabriel : « ENOGIA » trop large pour un outil de la BU ORC) : « BU ORC – Pilotage »
// v234 (choisi par Gabriel, proposition 3) : « Cockpit ORC » — « Cockpit » en gras, « ORC » au surligneur (Hl)
export const SITE_NAME = "Cockpit";
export const SITE_SCOPE = "BU ORC"; // v236 (demandé : plus clair) : « Cockpit BU ORC », « BU ORC » au surligneur
export const SITE_SUB = "Ordonnancement · Production · Tests · SAV / MES · Projets · Cash in"; // v471 : SAV / MES ajouté (demandé)
export const SITE_TITLE = SITE_NAME + " " + SITE_SCOPE;
// v733 (audit premium, choisi par Gabriel) : phrase d'accroche de l'écran de connexion et de l'accueil (le menu garde la liste SITE_SUB)
export const SITE_TAGLINE = "Chaque ORC, de la commande au premier kilowatt";
