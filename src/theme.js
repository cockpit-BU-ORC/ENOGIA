// Les logos ENOGIA sont désormais de vrais fichiers SVG dans /public (enogia-logo-white.svg, enogia-logo-color.svg)

// ── DESIGN TOKENS ──────────────────────────────────────────────
// Palette ancrée sur le dégradé du logo ENOGIA (navy → teal) + un accent "braise"
// qui évoque le cycle thermique ORC (froid → chaud) pour les statuts urgents.
// Rendu plat et net (bordures fines + ombres discrètes). v182 : néomorphisme abandonné — les anciens jetons neu* sont renommés
// panel / panelDim (fonds de panneau), outline / outlineSoft (filets), insetSm / inset (filets intérieurs).
// l'objectif est un outil industriel qui ressemble à un vrai produit, pas à un tableur.


// ── Thèmes (v139) ───────────────────────────────────────────────────────────────────────────────────────────────
// Un thème = une famille de couleurs « marque » (teal* = couleur principale, navy* = fonds sombres de marque), des neutres teintés
// (page, cartes, filets), et UN SEUL accent décoratif (accent*), qui remplace l'ancien laiton. Les couleurs de SENS sont communes à tous les thèmes :
//   rouge = retard / risque · vert = conforme / avance · ambre = vigilance · bleu = information · orange braise = retard important.
// L'accent est choisi hors de ces teintes (sarcelle, magenta, violet, rose antique, vert-de-gris) pour ne jamais être pris pour un statut.
// Contrastes : texte ≥ 4,5:1 sur tous les fonds de chaque thème, clair et sombre (vérifié par scripts/check-contrast.mjs).

const SEMANTIC_LIGHT = {
  // v177 : nouvelle palette (Orange #F9A620, Forest Green #548C2F, Tomato #F95738, Sandy Brown #EE964B) ; les variantes « 600 » sont les encres lisibles.
  amber600:"#8A5700", amber500:"#F9A620", amber100:"#FDF0D5",
  emerald600:"#3B6620", emerald500:"#548C2F", emerald100:"#E6F0DF",
  violet600:"#6249A3", violet500:"#7C63B8", violet100:"#EEEAF8",
  // v281 : graphiques KPI — 3 séries catégorielles validées par le script du skill dataviz (CVD ΔE ≥ 9,2, clair et sombre) + dégradé de charge d'une seule teinte
  dv1:"#2a78d6", dv2:"#eb6834", dv3:"#1baf7a", dvSeq2:"#B9D3F3", dvSeq3:"#7FAEE6", dvSeq4:"#3E84D6", dvSeq5:"#1F5FAE",
  red600:"#A82F15", red500:"#B8331A", red100:"#FEE6DF", redFill:"#B8331A", onFill:"#FFFFFF", onInd:"#FFFFFF", fieldLine:"#7E8796", // v348 : bord des champs ≥ 3:1 (WCAG 1.4.11) // v344 (audit taste, lot 5) : texte sur aplat / sur la pastille active des sélecteurs
  // v177 : tomate assombrie pour rester lisible en texte (≥ 4,5:1) et sous texte blanc
  ember600:"#8E4A12", ember500:"#EE964B", ember100:"#FCEBDD",
  info600:"#2557B8", info500:"#3F72D6", info100:"#E6EEFC", // v139 : bleu = information (identique dans tous les thèmes)
  // v140 : TROIS niveaux d'élévation seulement (les anciens noms restent des alias).
  //   plat      = simple filet (boutons, champs, pastilles)
  //   carte     = filet + ombre douce (cadres, panneaux, lignes survolées)
  //   flottant  = ombre marquée (menus, fenêtres, tiroirs, sélecteurs)
  shadowFlat:"0 0 0 1px rgba(16,24,34,.07)",
  shadowCard:"0 0 0 1px rgba(16,24,34,.08)", // v728 (unslop, point 3) : un filet, plus d'ombre douce — l'ombre est pour ce qui flotte
  shadowFloat:"0 16px 40px rgba(10,20,32,.14), 0 2px 8px rgba(10,20,32,.06)",
  shadowSm:"0 0 0 1px rgba(16,24,34,.06), 0 1px 2px rgba(16,24,34,.05), 0 6px 16px -8px rgba(16,24,34,.12)",
  shadowMd:"0 0 0 1px rgba(16,24,34,.06), 0 1px 2px rgba(16,24,34,.05), 0 6px 16px -8px rgba(16,24,34,.12)",
  shadowLg:"0 16px 40px rgba(10,20,32,.14), 0 2px 8px rgba(10,20,32,.06)",
  outlineSoft:"0 0 0 1px rgba(16,24,34,.06), 0 1px 2px rgba(16,24,34,.05), 0 6px 16px -8px rgba(16,24,34,.12)",
  outline:"0 0 0 1px rgba(16,24,34,.07)",
  inset:"inset 0 0 0 1px rgba(16,24,34,.09)",
  insetSm:"inset 0 0 0 1px rgba(16,24,34,.08)",
};
const SEMANTIC_DARK = {
  amber600:"#FFD27A", amber500:"#F9A620", amber100:"#3A3020",
  emerald600:"#A8D68A", emerald500:"#7FB55A", emerald100:"#22331C",
  violet600:"#BBA9EE", violet500:"#8A72C8", violet100:"#312A50",
  dv1:"#3987e5", dv2:"#d95926", dv3:"#199e70", dvSeq2:"#294A7A", dvSeq3:"#2F64A8", dvSeq4:"#3E84D6", dvSeq5:"#7FAEE6",
  red600:"#FFAE9C", red500:"#FF957D", red100:"#432823", redFill:"#B83A20", onFill:"#FFFFFF", onInd:"#0B1130", fieldLine:"#6E727B",
  // v139 : red500 éclairci (texte rouge ≥ 4,5:1 sur les fonds sombres) ; redFill = fond plein sous texte blanc
  ember600:"#F5B888", ember500:"#EE964B", ember100:"#3D2D21",
  info600:"#A5BEEE", info500:"#6E93DC", info100:"#232F4A",
  // v141 : en sombre, le relief vient d'un filet clair (et du fond un peu plus clair des cartes), pas d'ombres noires.
  shadowFlat:"0 0 0 1px rgba(255,255,255,.09)",
  shadowCard:"0 0 0 1px rgba(255,255,255,.09)",
  shadowFloat:"0 0 0 1px rgba(255,255,255,.14), 0 12px 28px rgba(0,0,0,.32)",
  shadowSm:"0 0 0 1px rgba(255,255,255,.09)",
  shadowMd:"0 0 0 1px rgba(255,255,255,.09)",
  shadowLg:"0 0 0 1px rgba(255,255,255,.14), 0 12px 28px rgba(0,0,0,.32)",
  outlineSoft:"0 0 0 1px rgba(255,255,255,.09)",
  outline:"0 0 0 1px rgba(255,255,255,.09)",
  inset:"inset 0 0 0 1px rgba(255,255,255,.09)",
  insetSm:"inset 0 0 0 1px rgba(255,255,255,.08)",
};

const grad = (a,b,c) => ({
  thermalGradient:"linear-gradient(90deg,"+a+" 0%,"+b+" 60%,"+c+" 100%)",
  thermalGradientHot:"linear-gradient(90deg,"+a+" 0%,"+b+" 45%,#C9703F 100%)",
});

export const THEMES = {
  // ── Ardoise (v161, ex-Marine) : l'identité ENOGIA (RAL 5011 « bleu acier ») sur fond gris froid + accent sarcelle ──
  marine: { label:"ENOGIA", desc:"Clair : gris froid · sombre : ardoise dense", swatch:["#1D2C4E","#F3F5F8","#F4D35E"],
    light:{ ...grad("#0B1130","#1D2C4E","#46587F"),
      navy900:"#0B1130", navy800:"#131B49", navy700:"#1E2C66", navy600:"#2C3F8C",
      teal600:"#121B30", teal500:"#1D2C4E", teal400:"#4B5D85", teal100:"#E8EAF0",
      surface:"#F3F5F8", surfaceAlt:"#E9EDF3", card:"#FFFFFF",
      ink900:"#101828", ink700:"#344054", ink500:"#52607A", ink300:"#5B6880", ink100:"#E4E8EF",
      line:"#DDE2EA", panel:"#F1F3F7", panelDim:"#E7EAF0", contour:"#C7D2DE",
      accent:"#0A9DB5", accentInk:"#076477", accentSoft:"#D3F0F6" },
    dark:{ ...grad("#082440","#0D3B66","#4A6F92"),
      navy900:"#121316", navy800:"#C9D6E6", navy700:"#2E5A88", navy600:"#6F93BD",
      teal600:"#D0DCEB", teal500:"#4A73A3", teal400:"#9DB6D3", teal100:"#262A31",
      // v306 (maquette v306-navigation, choix « 2 » : Graphite — demandé : « le mode sombre est plus bleu que sombre ») : gris neutres sans teinte
      // v449 (maquette v450, réponse 2b : « le noir n'est pas trop noir ? ») : anthracite — fond #1A1C20 (ex-#111214), cartes un ton au-dessus
      surface:"#1A1C20", surfaceAlt:"#2A2D33", card:"#22252A",
      ink900:"#F2F3F5", ink700:"#D6D8DD", ink500:"#ADB1B9", ink300:"#A0A4AC", ink100:"#33373F",
      line:"#33373F", panel:"#26292E", panelDim:"#2C2F35", contour:"#474B54",
      accent:"#F4D35E", accentInk:"#F7DE84", accentSoft:"#4A3E22" } }, // v197 (demandé : « garder un seul thème ») : clair d'Ardoise + sombre de Salle de contrôle};
};
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = "marine"; // v197 : thème unique (clair d'Ardoise + sombre de Salle de contrôle)
// v173 : nouvelle clé de stockage du thème — l'ancienne (« enogia_theme ») était écrite pour tout le monde à chaque visite,
// donc changer le thème par défaut n'aurait touché personne. Chacun peut toujours repasser en Ardoise (Forêt et Cuivre retirés en v176).
export const THEME_KEY = "enogia_theme3"; // v185 : nouvelle clé pour que le nouveau thème par défaut s'applique à tous

// v173 : menu latéral « industriel » (fond marine, repère jaune) pour le thème Atelier ; les autres thèmes gardent leur menu clair.
// v450 : couleurs du cycle ORC de l'écran de connexion (d'après le schéma fourni : rouge = chaud, turquoise = froid), clair et sombre
export function cycleTokens(){
  return T.mode === "dark"
    ? { pan:T.card, grid:T.surfaceAlt, txt:T.ink700, hx:"#1F3A45", hxs:"#3FAFB4", hot:"#F0506A", cold:"#3ED3D8", coldInk:"#3ED3D8", lp:"#B9A19D", warm:"#C77CA3", dot:"#FFFFFF", idle:"#3A3F47", edge:"rgba(0,0,0,.55)", shine:"rgba(255,255,255,.22)", plate:"#2B333A", plateLine:"#5E6E7A" }
    : { pan:T.card, grid:T.surfaceAlt, txt:"#1D4E6F", hx:"#D6ECEC", hxs:"#5BC4C8", hot:"#C8203A", cold:"#2ABFC4", coldInk:"#0B6E73", lp:"#A9908C", warm:"#9A4B7A", dot:"#FFFFFF", idle:"#CBD5DE", edge:"rgba(16,40,60,.30)", shine:"rgba(255,255,255,.45)", plate:"#E4EAEE", plateLine:"#93A7B4" };
}
// v477 : panneau flottant en verre (cloche) — assez opaque pour lire un texte dense par-dessus la page
// v728 (unslop, point 5) : fenêtres, menus et bulles en fond plein (plus de flou derrière le texte) ; le menu latéral garde son verre (navTokens)
export function glassPanel(){
  const dark = T.mode === "dark";
  return { background: T.card, border: "1px solid " + (dark ? "rgba(255,255,255,.12)" : "rgba(16,24,40,.10)") };
}
export function navTokens(){
  // v197 : thème unique — en sombre, menu « Salle de contrôle » (ardoise très sombre, repère or) ; en clair, menu clair.
  if (T.mode === "dark") return { industrial:true, bg:"#0B0C0D", border:"#25272B", ink:"#C7CAD0", inkOn:"#FFFFFF", bgOn:"rgba(244,211,94,.14)", hover:"rgba(255,255,255,.07)", hoverInk:"#FFFFFF", group:"#F4D35E", mark:"#F4D35E", glass:"rgba(13,14,16,.55)", glassBd:"rgba(255,255,255,.14)" };
  if (T.themeId !== "atelier") return { // (le thème « atelier » n'existe plus depuis v183 : branche conservée pour Ardoise)
 industrial:false, bg:T.card, border:T.line, ink:T.ink500, inkOn:T.teal600, bgOn:T.teal100, hover:T.surface, hoverInk:T.ink900, group:T.ink500, mark:"currentColor", glass:"rgba(255,255,255,.52)", glassBd:"rgba(16,24,40,.10)" };
  const dark = T.mode === "dark";
  return { industrial:true, bg:dark?"#0B2440":"#0D3B66", border:dark?"#1E3A5A":"#0D3B66", ink:"#D6E2EE", inkOn:"#FFFFFF", bgOn:"rgba(244,211,94,.14)", hover:"rgba(255,255,255,.07)", hoverInk:"#FFFFFF", group:"#F4D35E", mark:"#F4D35E" };
}

// Polices et jetons non colorés, communs à tous les thèmes
const SHARED = {
  // Fraunces/Inter abandonnées : Roboto partout (demandé explicitement) ; un seul token « display » et un seul token « corps ».
  // v177 (choix de Gabriel, police A) : Cabinet Grotesk pour les titres et grands chiffres, Satoshi pour le texte.
  // v499 (demandé : « change la typo de tout le site vers Funnel Display ») : Funnel Display (Google Fonts) remplace Cabinet Grotesk pour les titres, chiffres et plaques.
  fontDisplay:"'Funnel Display','Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
  font:"'Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
  fontMono:"Satoshi,system-ui,-apple-system,'Segoe UI',sans-serif", // v794 (C2 validé) : deux polices — les identifiants passent en Satoshi (ex-JetBrains Mono)
  fontLabel:"'Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", // v286 (lot D, choix B) : étiquettes en Satoshi — IBM Plex Sans (V188) retirée, 3 familles
  // v162 : Montserrat abandonnée — une seule famille (Roboto) pour toute l'app ; le token reste pour compatibilité.
  fontMontserrat:"'Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
};

export function buildPalette(themeId, dark){
  const th = THEMES[themeId] || THEMES[DEFAULT_THEME];
  const pal = { ...SHARED, ...(dark ? SEMANTIC_DARK : SEMANTIC_LIGHT), ...(dark ? th.dark : th.light), mode: dark ? "dark" : "light", themeId: THEMES[themeId] ? themeId : DEFAULT_THEME };
  // v351 : alias lisibles — « teal* » est historiquement la couleur de marque (ardoise marine en clair, bleu acier en sombre)
  return { ...pal, brand: pal.teal500, brandDeep: pal.teal600, brandMid: pal.teal400, brandSoft: pal.teal100 };
}

// T est un objet MUTABLE (même référence tout le temps) : setThemeMode() modifie ses champs en place.
// Comme tous les composants lisent T.xxx à chaque rendu, un changement de darkMode dans App()
// (qui force un re-rendu global) suffit à propager les nouvelles couleurs partout, sans avoir
// à faire transiter le thème par props/contexte dans chaque fichier.

// ── Échelle typographique (v127) : sept tailles de texte, en pixels ──────────────────────────────────────────────
// xs  = petits libellés, légendes, étiquettes       sm = texte courant, cellules, boutons
// md  = texte de lecture, titres de bloc             lg = titres de page / de fiche
// xl  = grands chiffres                              xxl, hero = très grands chiffres
// Toute nouvelle taille doit être prise dans cette liste (FZ.xs, FZ.sm…) plutôt qu'écrite en dur.
// v140 : une seule grille. Rayons 4 / 8 / 12 / 16 (+ pastille 999) ; espacements en multiples de 4 (2 et 6 tolérés pour les micro-ajustements).
// v557 : verre jaune de l'ampoule de retour (FeedbackBulb) — couleur d'illustration, sans texte posé dessus
// v559 : carte des PJ « Graphite » (choisie sur maquette v559-carte-continents.html) — carte sombre dans les deux modes
// v560 (« trop gras ») : pays à machines gris perle, points plus discrets
export const MAP_GRAPHITE = { sea: "#0B0B0C", land: "#2A2B2E", dot: "#3E3F44", edge: "#0B0B0C", pj: "#D9DADE", pin: "#FFFFFF", pinInk: "#0B0B0C", ink: "#F2F2F2", mut: "#A1A1A8", route: "#FFFFFF", glass: "#1B1C1F" };
export const BULB_GLASS = "#FFE27A", BULB_EDGE = "#C99A06";
export const R = { xs: 4, sm: 8, md: 12, lg: 12, pill: 999 }; // v286 (rayons B) : 4 · 8 · 12 · pilule (lg = md)
export const SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24 };
// Mélange de deux couleurs #RRGGBB (t = part de b) → couleur opaque (zébrage, survol : une teinte opaque reste lisible sous une colonne collante).
export function mixHex(a, b, t) {
  const p = h => { h = String(h).replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const x = p(a), y = p(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

export const FZ = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, xxl: 36, hero: 44 }; // v351 (UI UX Pro Max) : une seule échelle 12 · 13 · 14 · 16 · 20 · 28 · 36 · 44
// v132 : même échelle, un cran plus petite, pour les fiches synthèse (fiche Manager et volet de droite) : plus d'informations à l'écran, moins de défilement.
// v651 : palette catégorielle du Cockpit (camemberts, pôles de l'organigramme) — mêmes teintes que CAT_COLORS (V192), avec leur fond pâle ;
// dans le thème pour que les pages de kit (qui n'importent que le thème) puissent s'en servir
export const CAT_PALETTE = ["#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F", "#B07AA1", "#9C755F", "#EDC948"];
export const CAT_SOFT = ["#E3EBF4", "#FDEBDA", "#FADEDF", "#E4F1F0", "#E2EFDF", "#F1E6EF", "#EFE7E1", "#FBF4D6"];
export const CAT_SOFT_DARK = ["#26334A", "#3D2E1F", "#3D2426", "#223634", "#233523", "#352A33", "#33291F", "#3A3520"];
export const FZF = { xs: 12, sm: 13, md: 14, lg: 16, xl: 20, xxl: 36, hero: 44 }; // v351 : mêmes paliers que FZ (13 = tableaux) // v291 (lot H) : échelle 12 · 13 · 14 · 16 (avant 11 · 12,5 · 14,5 · 17)

export const T = buildPalette(DEFAULT_THEME,false);

// ── v141 : mode présentation (projection / réunion) : contraste maximal, filets francs, textes plus grands ─────────────────
// Surcharge de la palette du thème (clair ou sombre) : encres au maximum de contraste, filets et ombres plus marqués, statuts plus profonds
// (clair) ou plus lumineux (sombre). Les tailles de police sont agrandies par setPresentation().
const PRESENT_LIGHT = {
  ink900:"#000000", ink700:"#1A1D21", ink500:"#2E3338", ink300:"#434A52",
  teal600:"#0B1226", line:"#8A93A0",
  red600:"#8E1C1C", red500:"#A62222", amber600:"#744105", emerald600:"#0B6347", info600:"#1B47A0", ember600:"#8A4116", violet600:"#4F3790",
  shadowFlat:"0 0 0 1px rgba(0,0,0,.40)", shadowCard:"0 0 0 1px rgba(0,0,0,.40)", shadowSm:"0 0 0 1px rgba(0,0,0,.40)", shadowMd:"0 0 0 1px rgba(0,0,0,.40)", outlineSoft:"0 0 0 1px rgba(0,0,0,.40)", outline:"0 0 0 1px rgba(0,0,0,.40)",
  shadowFloat:"0 0 0 2px rgba(0,0,0,.55), 0 12px 28px rgba(0,0,0,.25)", shadowLg:"0 0 0 2px rgba(0,0,0,.55), 0 12px 28px rgba(0,0,0,.25)",
};
const PRESENT_DARK = {
  ink900:"#FFFFFF", ink700:"#F2F5F9", ink500:"#DCE2EA", ink300:"#C9D1DB",
  teal600:"#E6ECFA", line:"#7C8798",
  red600:"#FFB3B3", red500:"#FFA6A6", amber600:"#FFD487", emerald600:"#8FE8C3", info600:"#BFD3FF", ember600:"#FFC09A", violet600:"#D5C8FF",
  shadowFlat:"0 0 0 1px rgba(255,255,255,.35)", shadowCard:"0 0 0 1px rgba(255,255,255,.35)", shadowSm:"0 0 0 1px rgba(255,255,255,.35)", shadowMd:"0 0 0 1px rgba(255,255,255,.35)", outlineSoft:"0 0 0 1px rgba(255,255,255,.35)", outline:"0 0 0 1px rgba(255,255,255,.35)",
  shadowFloat:"0 0 0 2px rgba(255,255,255,.55), 0 12px 28px rgba(0,0,0,.4)", shadowLg:"0 0 0 2px rgba(255,255,255,.55), 0 12px 28px rgba(0,0,0,.4)",
};
const FZ_BASE = { ...FZ }, FZF_BASE = { ...FZF };
const PRESENT_SCALE = 1.15;

// setThemeMode(dark[, themeId[, present]]) : sans identifiant de thème on garde le thème courant ; present = mode présentation.
export function setThemeMode(dark, themeId, present){
  const pr = present === undefined ? !!T.present : !!present;
  const base = buildPalette(themeId || T.themeId, dark);
  Object.assign(T, base, pr ? (dark ? PRESENT_DARK : PRESENT_LIGHT) : {}, { present: pr });
  const k = pr ? PRESENT_SCALE : 1;
  for (const key of Object.keys(FZ_BASE)) { FZ[key] = Math.round(FZ_BASE[key] * k * 2) / 2; FZF[key] = Math.round(FZF_BASE[key] * k * 2) / 2; }
  // v263 (audit apple-design) : « contraste élevé » demandé par Windows ou le navigateur → filets et gris plus marqués
  try { if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-contrast: more)").matches) Object.assign(T, { line: T.ink300, ink500: T.ink700, ink300: T.ink500 }); } catch (e) { /* navigateur ancien */ }
}
export function isPresentation(){ return !!T.present; }

// ── v141 : densité d'affichage (confortable / compacte), lue par la liste, la fiche et le cadre principal ───────────────────
export const D = { mode: "comfortable", row: 52, cellY: 6, main: "20px 28px", gap: 16, frame: 16 };
export function setDensity(mode){
  const compact = mode === "compact";
  Object.assign(D, compact
    ? { mode: "compact", row: 40, cellY: 3, main: "12px 20px", gap: 8, frame: 12 }
    : { mode: "comfortable", row: 52, cellY: 6, main: "20px 28px", gap: 16, frame: 16 });
}
export function getThemeId(){ return T.themeId; }

export function isDarkMode(){
  return T.mode==="dark";
}

// ── Couleurs des étapes (Calendrier, Gantt, fiche) : une seule source ──
// v144.1 : une teinte pastel DISTINCTE par étape (lavande · bleu ciel · beurre · menthe · pêche), identique dans le Calendrier, le Gantt et la fiche.
// bg = fond de tuile, ring = liseré / anneau un cran plus soutenu, ink = texte foncé (clair) ou clair (sombre), tous ≥ 4,5:1 sur bg.
const STAGE_HUES = {
  // v162 : palette B « cinq teintes distinctes » (violet · bleu · cyan · émeraude · vert). Fond = 16 % de la couleur (clair), liseré = la couleur pleine ; en sombre, fond sombre teinté et liseré éclairci.
  // v177 : nouvelle palette — arrivée Light Blue #A8D5E2 · production Regal Navy #0D3B66 · tests Royal Gold #F4D35E · fin prod Forest Green #548C2F · départ Black Forest #104911.
  // v794 (A2, validée) : mêmes couleurs que les états — arrivée #8ECAE6 · production = Montage méca #1D3557 (une seule couleur au Gantt) · tests #FFB703 · packing = Packaging #2A9D8F · départ = Expédiée #2D6A4F.
  arrivee   : { light: { bg: "#E8F4FA", ring: "#8ECAE6", ink: "#1B4F66", solid: "#8ECAE6" }, dark: { bg: "#3A5C6B", ring: "#8ECAE6", ink: "#F5F7FC", solid: "#8ECAE6" } },
  production: { light: { bg: "#D2D7DD", ring: "#1D3557", ink: "#1D3557", solid: "#1D3557" }, dark: { bg: "#34466A", ring: "#8FA8D0", ink: "#F5F7FC", solid: "#5677A8" } },
  tests     : { light: { bg: "#FFF1CD", ring: "#FFB703", ink: "#5C4300", solid: "#FFB703" }, dark: { bg: "#6B5214", ring: "#FFB703", ink: "#F5F7FC", solid: "#FFB703" } },
  finProd   : { light: { bg: "#D4EBE9", ring: "#2A9D8F", ink: "#155048", solid: "#2A9D8F" }, dark: { bg: "#1F5550", ring: "#6FC7BC", ink: "#F5F7FC", solid: "#3DB3A4" } },
  depart    : { light: { bg: "#D5E1DC", ring: "#2D6A4F", ink: "#1F4A37", solid: "#2D6A4F" }, dark: { bg: "#2A4A3C", ring: "#7FC09F", ink: "#F5F7FC", solid: "#4E9A75" } },
};
// « Payé » (Cash in) garde son vert : ce n'est pas une étape du Calendrier.
const PAID_HUE = { light: { bg: "#B4DDB9", ring: "#89BA91", ink: "#17321D" }, dark: { bg: "#376E4C", ring: "#6FB088", ink: "#FFFFFF" } };
// Le Gantt garde exactement ses teintes de la v146 (demande du 16/10 : ne pas y toucher) — valeurs figées, indépendantes de STAGE_HUES.
// v161 : le Gantt suit la même rampe que les autres vues (palette Ardoise).
const GANTT_HUES = {
  // v162 : marqueurs pleins (couleur de l'étape, lettre blanche ; en sombre couleur éclaircie, lettre foncée).
  arrivee   : { light: { bg: "#7C4DDB", ring: "#7C4DDB", ink: "#FFFFFF" }, dark: { bg: "#B094E9", ring: "#B094E9", ink: "#0B1020" } },
  production: { light: { bg: "#1D63E0", ring: "#1D63E0", ink: "#FFFFFF" }, dark: { bg: "#77A1EC", ring: "#77A1EC", ink: "#0B1020" } },
  tests     : { light: { bg: "#0B809C", ring: "#0B809C", ink: "#FFFFFF" }, dark: { bg: "#6DB9CB", ring: "#6DB9CB", ink: "#0B1020" } },
  finProd   : { light: { bg: "#0D8563", ring: "#0D8563", ink: "#FFFFFF" }, dark: { bg: "#6FC4AC", ring: "#6FC4AC", ink: "#0B1020" } },
  depart    : { light: { bg: "#3D8618", ring: "#3D8618", ink: "#FFFFFF" }, dark: { bg: "#94CB78", ring: "#94CB78", ink: "#0B1020" } },
};
export function ganttSoft() {
  const m = T.mode === "dark" ? "dark" : "light", o = {};
  for (const k of Object.keys(GANTT_HUES)) o[k] = GANTT_HUES[k][m];
  return o;
}
// v162 : liseré de couleur posé en haut d'un cadre (fond en couches : la bande suit l'arrondi du cadre, rien ne déborde).
export function stripeBg(color, base, h = 4) { return "linear-gradient(" + color + "," + color + ") top/100% " + h + "px no-repeat, " + base; }
// Couleurs « sémantiques » des liserés : attention, retard, mention, marque (clair / sombre).
export function stripeHues() {
  return T.mode === "dark" ? { warn: "#FFD27A", late: "#FF957D", note: "#E07BD0", brand: "#8FB0D6" } : { warn: "#F9A620", late: "#F95738", note: "#C026A3", brand: "#0D3B66" };
}
export function stageSoft() {
  const m = T.mode === "dark" ? "dark" : "light";
  const o = {}; for (const k of Object.keys(STAGE_HUES)) o[k] = STAGE_HUES[k][m];
  return o;
}
// ── Statuts des jalons de paiement (Cash in, fiches, rapports) ──────────────────────────────────────────────
// v146.1 : mêmes teintes poudrées que les étapes (palette Pantone B) + un rouge doux et un orange doux du même grain, utilisés
// seulement quand il faut : orange = à surveiller (relancé, échéance proche), rouge = en retard.
// Payé = Fin prod (vert sauge) · Facture émise = Production (bleu) · À facturer = Arrivée (violet) · À venir / EPC = gris neutre.
const ALERT_HUES = {
  red:    { light: { bg: "#F3D4D1", ring: "#DDA7A2", ink: "#7C2D29" }, dark: { bg: "#5A3A3C", ring: "#A86F6F", ink: "#F6CCC8" } },
  orange: { light: { bg: "#F7E0C6", ring: "#E5BC8C", ink: "#7A4510" }, dark: { bg: "#5B4631", ring: "#A98558", ink: "#F4D6B0" } },
  neutral:{ light: { bg: "#ECEAE6", ring: "#CFCBC4", ink: "#4F565E" }, dark: { bg: "#323C48", ring: "#566170", ink: "#C3CBD5" } },
  // v169 : mentions @ (pastille « Mention » de l'accueil), même grain que les autres teintes douces.
  note:   { light: { bg: "#F6DDF1", ring: "#C026A3", ink: "#6B1259" }, dark: { bg: "#553A52", ring: "#E07BD0", ink: "#F8D3F0" } },
};
// Rouge / orange / neutre doux (même grain que les étapes) — pour les états d'alerte partout dans l'appli.
// v168 : encre lisible posée sur une couleur pleine (pastille sélectionnée…) — blanc ou encre foncée, celle qui contraste le plus.
const relLum = hex => { const c = String(hex || "").replace("#", ""); if (c.length < 6) return 1; return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
// v358 (audit) : contraste entre deux couleurs hexadécimales (1 à 21)
export function contrastOf(a, b) { const x = relLum(a), y = relLum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
// v868 : une couleur de donnée écrite en texte sur la carte, foncée (ou éclaircie en sombre) vers l'encre juste assez pour atteindre min:1
export function inkTone(c, min = 3) { const bg = T.card, ratio = x => { const a = relLum(x), b = relLum(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  if (!/^#[0-9a-f]{6}$/i.test(String(c)) || !/^#[0-9a-f]{6}$/i.test(String(bg))) return c; for (let k = 0; k <= 10; k++) { const x = mixHex(c, T.ink900, k / 10); if (ratio(x) >= min) return x; } return T.ink900; }
export function inkOn(bg) { const L = relLum(bg), INK = "#101828"; return (1.05 / (L + .05)) >= ((L + .05) / (relLum(INK) + .05)) ? "#FFFFFF" : INK; }
export function alertSoft() { const m = T.mode === "dark" ? "dark" : "light"; return { red: ALERT_HUES.red[m], orange: ALERT_HUES.orange[m], neutral: ALERT_HUES.neutral[m], note: ALERT_HUES.note[m] }; }
export function statusSoft() {
  const m = T.mode === "dark" ? "dark" : "light", S = stageSoft();
  return {
    paid: PAID_HUE[m], invoiced: S.production, tobill: S.arrivee,
    chased: ALERT_HUES.orange[m], soon: ALERT_HUES.orange[m], warn: ALERT_HUES.orange[m], late: ALERT_HUES.red[m],
    future: ALERT_HUES.neutral[m], epc: ALERT_HUES.neutral[m],
  };
}
export function stagePalette() {
  const S = stageSoft();
  return {
    "Arrivée":    { c: S.arrivee.solid,    t: inkOn(S.arrivee.solid),    bold: true },
    "Production": { c: S.production.solid, t: inkOn(S.production.solid), bold: true },
    "Tests":      { c: S.tests.solid,      t: inkOn(S.tests.solid),      bold: true },
    "Fin prod":   { c: S.finProd.solid,    t: inkOn(S.finProd.solid),    bold: true },
    "Départ":     { c: S.depart.solid,     t: inkOn(S.depart.solid),     bold: true },
  };
}

// ── v286 (lot D du système de design, choix de Gabriel : rayons B, boutons, 3 polices, bulle maison) ──────────────────
// Rayons : petit 4 (plaques, barres, cases) · contrôle 8 (boutons, champs, menus, bulles) · cadre 12 (cartes, cadrans,
// fenêtres) · pilule (étiquettes, compteurs). Les fenêtres de 18 à 22 px (fiche d'un PJ) gardent le leur.
// jetons : R (plus haut) — xs 4, sm 8, md 12, pill.
// Bouton commun : variantes pri (action principale, une seule pleine par écran) · sec · ghost (discret) · dan (danger) ;
// tailles sm 28 px · md 34 px. Lu au rendu (T change en place avec le mode). Composant : Btn (SharedUI.js).
// v723 (planche v723-planche-boutons.html, famille « 3 · Encre » choisie par Gabriel) : presque pas de formes — sec = texte et filet fin
// sur fond transparent, ghost / dan = texte seul (la forme n'apparaît qu'au survol, styles.css .e-btn-*), pri = seule action pleine, en encre ;
// icônes d'un bouton en gris (--e-btn-ico), qui prennent la couleur d'accent au survol.
export function btn(variant = "sec", size = "md") {
  const sm = size === "sm";
  const base = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: sm ? 6 : 8, borderRadius: R.sm, minHeight: sm ? 30 : 36, padding: sm ? "0 10px" : "0 14px",
    fontSize: sm ? 13 : 14, fontWeight: 500, fontFamily: T.font, cursor: "pointer", whiteSpace: "nowrap", border: "1px solid transparent", boxSizing: "border-box", background: "transparent",
    "--e-btn-ico": T.ink500, "--e-btn-ico-h": T.accentInk || T.ink900, "--e-btn-hov": T.surface, "--e-btn-ink-h": T.ink900 };
  if (variant === "pri") return { ...base, background: T.ink900, color: T.card, borderColor: T.ink900, fontWeight: 600, "--e-btn-ico": "currentColor", "--e-btn-ico-h": "currentColor" };
  if (variant === "ghost") return { ...base, color: T.ink700 };
  if (variant === "dan") return { ...base, color: T.red600, "--e-btn-ico": T.red600, "--e-btn-ico-h": T.red600, "--e-btn-hov": T.red100 };
  return { ...base, color: T.ink700, borderColor: T.line };
}
