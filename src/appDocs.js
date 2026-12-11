// v260 : sorti de App.js — documents Firestore du site (préfixe beta_ en bêta) et types de retard par défaut.
import { doc } from "firebase/firestore";
import { db } from "./firebase";

// ── Version bêta ────────────────────────────────────────────────────────────────────────────────────
// Build « bêta » (npm run deploy:beta) : mêmes écrans, mais TOUTES les données sont lues/écrites dans des documents
// distincts (préfixe beta_) → la production n'est jamais touchée par les essais. Le bouton du bandeau bêta copie la
// production vers la bêta. Build normal : préfixe vide, comportement strictement inchangé.
export const IS_BETA=process.env.REACT_APP_BETA==="1";
export const DOC_PFX=IS_BETA?"beta_":"";
if(IS_BETA&&typeof document!=="undefined")document.title="[BÊTA] Cockpit BU ORC";
export const BETA_DOCS=["access","testbook","current","initial","overrides","comments","pjMetaSync","pjMetaOverrides","delays","delayTypes","managerEmails","changeLog","cashin","cashinLinks","turbines","tests","profiles","prodTurbines","achats","sav","savDemandes","machines"];
export const DOC_REF=()=>doc(db,"planning",DOC_PFX+"current");
export const INITIAL_DOC_REF=()=>doc(db,"planning",DOC_PFX+"initial");
export const OVERRIDES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"overrides");
export const COMMENTS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"comments");
export const PJ_META_SYNC_DOC_REF=()=>doc(db,"planning",DOC_PFX+"pjMetaSync");
export const PJ_META_OVERRIDES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"pjMetaOverrides");
export const DELAYS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"delays");
export const DELAY_TYPES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"delayTypes");
export const TURBINES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"turbines"); // v146.22 : pool de turbines
export const PRODTURB_DOC_REF=()=>doc(db,"planning",DOC_PFX+"prodTurbines"); // v226 : Production turbines (directeur de production turbines + propriétaire)
export const TESTS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"tests");
export const RAI_MODEL_DOC_REF=()=>doc(db,"planning",DOC_PFX+"raiModel"); // v769 : modèle modifiable de la RAI (raiModel.js)
export const TESTBOOK_DOC_REF=()=>doc(db,"planning",DOC_PFX+"testbook"); // v337 (D13) : livret de configuration (manuel Word découpé) — texte
export const TESTBOOK_V_REF=v=>doc(db,"planning",DOC_PFX+"testbook_v"+v); // v752 : une version du livret par document (texte seulement)
export const TESTBOOK_IMG_REF=k=>doc(db,"planning",DOC_PFX+"testbook_img_"+k); // v337 : une image du livret par document (compressée) // v154 : testeurs, affectations aux périodes de tests, catalogue FAT
export const MANAGER_EMAILS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"managerEmails");
export const ACHATS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"achats");
export const ASSISTANT_DOC_REF=()=>doc(db,"planning",DOC_PFX+"assistant"); // v832 : Demander au Cockpit (documents, questions sans réponse ; écrit par la fonction serveur)
export const CAPACITE_DOC_REF=()=>doc(db,"planning",DOC_PFX+"capacite"); // v670 : KPI › Capacité (valeurs fixées du simulateur)
export const SAV_DOC_REF=()=>doc(db,"planning",DOC_PFX+"sav"); // v326 : SAV / MES (tickets, interventions, parc, techniciens) — équipe SAV
export const SAV_DEM_DOC_REF=()=>doc(db,"planning",DOC_PFX+"savDemandes"); // v326 : demandes d'intervention des chefs de projet // v262 : Achats / Appro (responsable achats + propriétaire)
export const LIVRABLES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"livrables"); // v529 : livrables demandés au Produit (Projets › Livrables produit)
export const MACHINES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"machines"); // v393 : passeport machine (éléments, standards par gamme, configuration et réel par PJ)
export const PRODAT_DOC_REF=()=>doc(db,"planning",DOC_PFX+"prodAtelier");
export const ONB_DOC_REF=()=>doc(db,"planning",DOC_PFX+"onboarding"); // v637 : page Onboarding RH (kit du responsable RH) // v544 : page Production atelier (kit)
export const HOME_ME_REF=email=>doc(db,"planning",DOC_PFX+"homeMe_"+String(email||"").trim().toLowerCase()); // v562 : accueil personnel (disposition d'une personne)
export const RETOURS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"retours"); // v557 : retours sur les pages (ampoule)
export const COTECH_DOC_REF=()=>doc(db,"planning",DOC_PFX+"cotech"); // v542 : CoTech (séances, sujets, actions)
export const DIGEST_DOC_REF=()=>doc(db,"planning",DOC_PFX+"digest"); // v448
export const MCP_TOKENS_REF=()=>doc(db,"planning",DOC_PFX+"mcpTokens"); // v826 : jetons du connecteur MCP (empreintes seulement), propriétaire seul
export const CDP_WEEKLY_DOC_REF=()=>doc(db,"planning",DOC_PFX+"cdpWeekly"); // v614 : synthèse du lundi des chefs de projet (off, ask, sent, last) // v448 : résumé du matin (on, ask, sent)
export const USAGE_DOC_REF=()=>doc(db,"planning",DOC_PFX+"usage"); // v444 : usage du site (pages ouvertes par poste et par semaine, sans nom)
export const TRANSPORTS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"transports"); // v413 : demandes de transport ClickUp (écrit par la fonction clickupTransports)
export const ACCESS_DOC_REF=()=>doc(db,"planning",DOC_PFX+"access"); // v305 : niveaux d'accès par rôle et par page (Régler › Accès, super admin)
export const PROFILES_DOC_REF=()=>doc(db,"planning",DOC_PFX+"profiles"); // v188 : rôle et PJ de chaque compte (Manager › Réglages › Personnes et rôles)

// Types de retard génériques par défaut — éditables depuis le panel Manager (onglet Retards)
export const DEFAULT_DELAY_TYPES=[
  "Retard paiement FNR","NC FNR","NC interne","Retard fournisseur",
  "Aléas planning client","Retard études","Manque de main d'œuvre","Autre",
];

