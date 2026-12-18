import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { db, auth, ALLOWED_EMAIL_DOMAIN } from "./firebase";
import { cacheForUser, signOutClean, flushPending, isOffline } from "./offline"; // v714 : mode atelier hors ligne
import { authGate, forgetOther, enrolledFor, softOut } from "./offlineLogin"; // v869 : connexion sans internet
import { setResolved as setCommentResolved, peopleOptions, userKey, chefAccount, withChef, lc as lcMention } from "./mentions";
import { profileOf, pjsOfProfile } from "./profiles";
import { PlanSwitch } from "./components/PlanSwitch";
import { myAccess, atLeast , rolesOf } from "./access";
import { TutoVideoModal, tutoActive, tutoSeen, markTutoSeen, tutoFor } from "./components/TutoVideo";
import { isEstimatePj } from "./changeDiff";
import { MentionCtx } from "./mentionContext";
import { ListViews } from "./components/ListViews"; // v459 : vues de la Liste
import { setPjEtats } from "./pjEtat"; // v449 : état de chaque PJ pour la plaque commune
import { setAskState, demandesFor, isClosedAsk } from "./demandes"; // v440 : page Demandes
import { setAction as setRaiAction } from "./raiAction";
import { MentionBell } from "./components/MentionBell";
import { testerOfEmail, assignmentsSince, planOf, catalogOf, progressOf, activeSections } from "./testPlan";
import { orcAdvance, mesDoneOf } from "./orcAdvance"; // v423 : avancement global pondéré
import { AdvanceCtx } from "./advanceCtx";
import { achatsRisk } from "./achatsRisk"; // v711 (audit §7) : achats livrés après le lancement de la production
import { piecesArrived } from "./pjDossier";
import { setDefaultComposants } from "./pjProgress";
import { doc, setDoc, getDoc, onSnapshot, updateDoc, FieldPath, deleteField } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import "./styles.css";

import { T, setThemeMode, setDensity, D, mixHex, FZ, R, THEMES, DEFAULT_THEME, THEME_KEY, navTokens, stageSoft, stripeHues, btn } from "./theme";
import { ThemePicker } from "./components/ThemePicker";
import { setSuperAdmin, isSuperAdmin, setOwner, CASH_FOR_ADMINS } from "./roles";
import { setOrdoPjs } from "./cashinLink";
import { useNavBack, setNavBack, reopenPass } from "./navBack"; // v671 : « ← Retour » vers la page d'où l'on vient
import { setTurbMetaSaver } from "./turbCfg"; // v662 : configuration turbine recopiée de la fiche de lancement de fab vers la fiche projet
import { presenceKind, getPjMeta, chefsOf, orcChefsOf, ALL_ETATS, ETAT_META, registerCustomEtats, registerEtatEdits, setSyncedPjMeta, setPjMetaOverrides, GAMME_OVERRIDE } from "./pjMeta";
import { HomeView } from "./components/HomeView";
import { ProdDocCtx } from "./prodDocCtx";
import { ORC_SUBS } from "./prodorc/subs";
import { approsByPj } from "./prodOrcAppros"; // v630 : appros longs des caisses (lignes d'achat par machine) // v628 : sous-pages de Production ORC (petit module)
import { useProdModel } from "./prodModel"; // v324 : turbineNeeds chargé à la demande
import { planSerials, registerSerialPlan, serialsDue } from "./serialNumbers";
import { assignSerialsFlow } from "./assignSerials"; // v317 : pas Series.js (tirerait recharts dans le paquet de départ)
import { toggleReaction } from "./mentions";
import { PageGuard } from "./components/PageGuard";
import { lazyPage } from "./chunkReload";
import { ArrangeCtx } from "./components/Arrange"; // v235 : cadrans partagés, réglés par le propriétaire
import { backdropStyle, halosStyle } from "./pageBackdrop"; // v225 : un fond léger par page
import { useA11yFallback } from "./a11yFallback";
import { readUrlState, urlSub, writeUrlState, URL_VIEWS } from "./urlState";
import { PhoneNav } from "./components/PhoneNav"; // v836 : menu du bas et feuille « Plus » du téléphone
import { ManagerAccessNotice, NavIcon, Hl, EmptyState, LoadingSkeleton, PageHead, notify, Toaster } from "./components/SharedUI";
import { PagePop } from "./components/PagePop";
import { burstAt, confetti, installCheckboxFx } from "./validateFx"; // v524 : machine expédiée
import { PHOTO_STEPS, photoProgress } from "./photos";
import { PjDialogCtx } from "./pjDialogCtx";
import { listenPlan, savePlan, loadHistory, publishPlan, restorePublication, setDepartDate, clearPendingDeparts } from "./planner/store";

import { ManagerPalette } from "./components/ManagerNav";
import { LoginScreen, AuthWait } from "./components/LoginScreen";
import { SITE_NAME, SITE_SCOPE, SITE_TITLE } from "./siteName";

import { normalizeEtat, buildProgress } from "./prodStages";
import { useUnseenReleases, mergeReleases } from "./releaseSeen"; // v324 : textes des Nouveautés chargés à la demande
import { ChangesPopup, useUnseenChanges, useChangeMarks, ChangeMarksContext } from "./components/ChangesNotice";
import { listenChangeLog } from "./changeLog";

// v260 : documents Firestore, bandeau bêta et identité du compte sortis de ce fichier (appDocs.js, components/AppChrome.js)
import { IS_BETA, DOC_PFX, DOC_REF, INITIAL_DOC_REF, OVERRIDES_DOC_REF, COMMENTS_DOC_REF, PJ_META_SYNC_DOC_REF, PJ_META_OVERRIDES_DOC_REF, DELAYS_DOC_REF, DELAY_TYPES_DOC_REF, PROFILES_DOC_REF, DEFAULT_DELAY_TYPES } from "./appDocs";
import { BetaBanner, UserChip } from "./components/AppChrome";
import { useTestBook, useAccessDoc, useTurbineDoc, useTestsDoc, useProdTurbines, useCashinProduit, useTransports, useSav, useDelays, useCashinSync, useAchats, useMachines, useLivrables, useCotech, useProdAtelier, useOnboarding, useProdOrc, useRetours, logUsage } from "./useAppData";
import SpeedProbe, { speedOn } from "./components/SpeedProbe"; // v825 : mesure de vitesse (propriétaire, ?mesure=1)
import { mcpAuthPending, mcpAuthDone } from "./mcpUrl"; // v827 : connexion du connecteur Claude (?mcpAuth=…)
import FeedbackBulb from "./components/FeedbackBulb"; // v557 : ampoule de retour (jaune, dans le coin)
import { frozenRows } from "./prodAtelierSafe"; // v544
import { cotechAlerts } from "./cotech"; // v542
import { setRaiDoc, raiGate } from "./raiStatus"; // v398 : RAI = feu vert du départ
import { askConfirm as askConfirmRai } from "./confirm";
import { ORC_UI } from "./prodOrcHost"; // v575 : services du navigateur pour la page Production ORC
import { useListFilters, filterOptions, filterRows } from "./listFilters";
import { dateWords } from "./dateWords"; // v782 : dates en mots dans la cloche
// v289 (lot G « rapidité ») : les grandes pages ne sont chargées qu'à leur première ouverture (paquet de départ allégé) ;
// en attendant, un squelette s'affiche dans la zone principale (Suspense).
const TestsTab = lazyPage(() => import("./components/TestsTab").then(m => ({ default: m.TestsTab })));
const TurbinesHub = lazyPage(() => import("./components/TurbinesHub").then(m => ({ default: m.TurbinesHub })));
const McpConsent = lazyPage(() => import("./components/McpConsent").then(m => ({ default: m.McpConsent }))); // v827
const PjDialog = lazyPage(() => import("./components/RowDetail").then(m => ({ default: m.PjDialog }))); // v435 (audit, lot 5) : fiche d'un PJ et cloche hors du paquet de départ
const RaiPop = lazyPage(() => import("./components/RaiPop").then(m => ({ default: m.RaiPop }))); // v520 : la RAI dans sa fenêtre (plus dans Tests)
const TableView = lazyPage(() => import("./components/TableView").then(m => ({ default: m.TableView }))); // v696 (audit D1) : la Liste hors du paquet de départ
const InboxPage = lazyPage(() => import("./components/InboxPage").then(m => ({ default: m.InboxPage })));
// v574 : Production ORC (ex-Production atelier v544 + Checklist Montage) — page du kit et réglages du propriétaire
const ProdOrcPage = lazyPage(() => import("./components/ProdOrc").then(m => ({ default: m.ProdOrc })));
const ProdOrcAdmin = lazyPage(() => import("./components/ProdOrc").then(m => ({ default: m.ProdOrcAdmin })));
const CotechPage = lazyPage(() => import("./components/CotechPage").then(m => ({ default: m.CotechPage }))); // v542
const DemandesPage = lazyPage(() => import("./components/DemandesPage").then(m => ({ default: m.DemandesPage }))); // v440
const SavPage = lazyPage(() => import("./components/SavPage").then(m => ({ default: m.SavPage }))); // v326 : SAV / MES
const SavPjTab = lazyPage(() => import("./components/SavPage").then(m => ({ default: m.SavPjTab })));
const Achats = lazyPage(() => import("./components/Achats").then(m => ({ default: m.Achats })));
const OnboardingRh = lazyPage(() => import("./components/OnboardingRh").then(m => ({ default: m.OnboardingRh }))); // v637
const OnboardingAccess = lazyPage(() => import("./components/OnboardingAccess"));
const CashInTab = lazyPage(() => import("./components/CashInTab").then(m => ({ default: m.CashInTab })));
const GanttView = lazyPage(() => import("./components/GanttView").then(m => ({ default: m.GanttView })));
const GanttCodir = lazyPage(() => import("./components/GanttCodir").then(m => ({ default: m.GanttCodir })));
const GanttOps = lazyPage(() => import("./components/GanttOps").then(m => ({ default: m.GanttOps }))); // v657 : Gantt de production (jours → trimestre)
const PlannerView = lazyPage(() => import("./planner/Planner").then(m => ({ default: m.PlannerView })));
const CommentsView = lazyPage(() => import("./components/CommentsView").then(m => ({ default: m.CommentsView })));
const CalendarView = lazyPage(() => import("./components/CalendarView").then(m => ({ default: m.CalendarView })));
const ManagerPanel = lazyPage(() => import("./components/ManagerPanel").then(m => ({ default: m.ManagerPanel })));
const ChangesView = lazyPage(() => import("./components/ChangesView").then(m => ({ default: m.ChangesView })));
const AccessPage = lazyPage(() => import("./components/AccessPage")); // v305 : Régler › Accès
const WorkshopScreen = lazyPage(() => import("./components/WorkshopScreen").then(m => ({ default: m.WorkshopScreen })));

const APP_BUILD_VERSION = "2026-12-18-v872-equipe-sav-repliable";

const ReleasePopup = lazyPage(() => import("./components/ReleaseNotes").then(m => ({ default: m.ReleasePopup })));
function Navigate0({ go }) { useEffect(() => { go(); }, []); return null; } // eslint-disable-line react-hooks/exhaustive-deps -- une seule fois, au montage
export default function App(){
  // Utilisateur connecté via Google, restreint aux comptes @enogia.com (null tant que non connecté).
  const [currentUser,setCurrentUser]=useState(null);
  const [authChecked,setAuthChecked]=useState(false);
  // v180 : données plus synchronisées (réseau coupé ou erreur Firestore) → bandeau explicite avec « Recharger ».
  const [syncLost,setSyncLost]=useState(false),[offline,setOffline]=useState(typeof navigator!=="undefined"&&navigator.onLine===false);
  const authUid=currentUser?currentUser.uid:null; // v252 : les lectures temps réel attendent la connexion (sinon refusées puis jamais relancées)
  useEffect(()=>{const on=()=>{setOffline(false);flushPending().then(ok=>notify(ok?"De retour en ligne : données et modifications à jour":"De retour en ligne : envoi des modifications en cours"));},off=()=>setOffline(true);window.addEventListener("online",on);window.addEventListener("offline",off);return()=>{window.removeEventListener("online",on);window.removeEventListener("offline",off);};},[]); // évite un flash de l'écran de connexion pendant la vérification initiale

  useEffect(()=>{
    const unsub=onAuthStateChanged(auth,async user=>{
      // v179 : déconnexion forcée chaque jour (demandé) — une session ouverte un autre jour que celui-ci est fermée.
      // lastSignInTime ne change qu'à une vraie connexion (pas au rafraîchissement du jeton) : c'est donc bien « connecté aujourd'hui ».
      // v869 : authGate (offlineLogin.js) — sans activation : déconnexion du jour comme avant ; appareil activé : session gardée ("soft"), l'écran de connexion la redemande (Google, ou code sans internet)
      if(user)forgetOther(user.uid);
      // v714 : jamais hors ligne (des modifications attendent peut-être le réseau, elles partiraient sans compte)
      const gate=authGate(user,isOffline());
      if(gate==="signout"){signOut(auth);setCurrentUser(null);setAuthChecked(true);return;}
      if(user&&user.email&&user.email.toLowerCase().endsWith("@"+ALLOWED_EMAIL_DOMAIN)){
        if(!(await cacheForUser(user.uid)))return; // v714 : autre compte sur cet appareil → cache vidé (la page se recharge au besoin)
        setCurrentUser(gate==="soft"?null:user); // v869 : session gardée → écran de connexion
      }else{
        if(user)signOut(auth); // compte connecté mais hors domaine autorisé : on déconnecte
        setCurrentUser(null);
      }
      setAuthChecked(true);
    });
    return ()=>unsub();
  },[]);
  // v179 : si le site reste ouvert, déconnexion à minuit (heure locale) — l'écran de connexion réapparaît.
  useEffect(()=>{
    if(!currentUser)return;
    const now=new Date(),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,5);
    let t;const out=()=>{if(enrolledFor(currentUser.uid)){softOut(currentUser.uid);setCurrentUser(null);return;} /* v869 : appareil activé : session gardée */ if(isOffline()){t=setTimeout(out,60000);return;}signOut(auth);}; // v714 : hors ligne, on attend le réseau
    t=setTimeout(out,Math.max(1000,midnight-now));
    return()=>clearTimeout(t);
  },[currentUser]);

  const loggedIn=!!currentUser;
  // Nom à utiliser automatiquement pour les commentaires/retards : celui du compte Google connecté.
  const authorName=currentUser?.displayName||currentUser?.email||"";

  // Popup de transition légère après la connexion, avant d'arriver sur le planning (demandé
  // explicitement) — déclenchée seulement sur un vrai clic "se connecter" depuis l'écran de
  // connexion, pas au chargement de la page quand une session était déjà active (sinon la popup
  // réapparaîtrait à chaque rafraîchissement). initialAuthResolvedRef distingue la toute première
  // résolution de onAuthStateChanged (restauration de session) d'un passage false→true ultérieur
  // (vraie connexion en cours de visite).
  const [justLoggedIn,setJustLoggedIn]=useState(false);
  const endLogin=useCallback(()=>setJustLoggedIn(false),[]); // v733 : l'écran de connexion part quand le cadran s'est ouvert sur l'accueil
  const wasLoggedInRef=useRef(false);
  const initialAuthResolvedRef=useRef(false);
  useEffect(()=>{
    const wasLoggedIn=wasLoggedInRef.current;
    const isInitialResolution=!initialAuthResolvedRef.current;
    wasLoggedInRef.current=loggedIn;
    if(authChecked)initialAuthResolvedRef.current=true;
    if(loggedIn&&!wasLoggedIn&&!isInitialResolution){
      setJustLoggedIn(true);
      try{if(!readUrlState().pj){menuNavRef.current=true;setView("home");}}catch(e){} // v462 ; v767 : redirection, pas de retour
      const t=setTimeout(()=>setJustLoggedIn(false),9000); // v733 : la durée suit le chargement (1,2 à 6 s, puis 0,9 s d'ouverture) ; filet de sécurité
      return ()=>clearTimeout(t);
    }
  },[loggedIn,authChecked]);
  // "L'option de modifier [la fiche projet] doit être disponible uniquement par moi" — restreint à
  // l'email de connexion de Gabriel, pas à pinOk (que d'autres membres de la BU ORC peuvent aussi
  // avoir en entrant le code Manager). À AJUSTER si ce n'est pas exactement ton adresse @enogia.com.
  const OWNER_EMAILS=["gabriel.vincent@enogia.com"];
  const isOwner=!!(currentUser?.email&&OWNER_EMAILS.includes(currentUser.email.toLowerCase())); // v185 : propriétaire (seul à voir le Cash in)
  setOwner(isOwner);

  // v285 (audit croisé, lot B) : mode Clair / Sombre / Auto (= comme le système, par défaut). L'ancien « sombre » choisi est gardé.
  const [darkPref,setDarkPref]=useState(()=>{
    try{const p=localStorage.getItem("enogia_darkPref");if(p==="light"||p==="dark"||p==="system")return p;return localStorage.getItem("enogia_darkMode")==="1"?"dark":"system";}catch(e){return "system";}
  });
    const [sysDark,setSysDark]=useState(()=>{try{return !!window.matchMedia("(prefers-color-scheme: dark)").matches;}catch(e){return false;}});
  useEffect(()=>{const q=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;if(!q)return undefined;const on=e=>setSysDark(!!e.matches);if(q.addEventListener)q.addEventListener("change",on);else q.addListener(on);return()=>{if(q.removeEventListener)q.removeEventListener("change",on);else q.removeListener(on);};},[]);
  useEffect(()=>{try{localStorage.setItem("enogia_darkPref",darkPref);}catch(e){}},[darkPref]);
  const darkMode=darkPref==="system"?sysDark:darkPref==="dark";
  const setDarkMode=v=>setDarkPref(v===true?"dark":v===false?"light":v);
  // v139 : thème de couleurs (Marine, Forêt, Cuivre), mémorisé sur ce poste
  const [themeId,setThemeId]=useState(()=>{
    try{const t=localStorage.getItem(THEME_KEY);return THEMES[t]?t:DEFAULT_THEME;}catch(e){return DEFAULT_THEME;}
  });
  // v141 : densité (confortable / compacte, mémorisée sur ce poste) et mode présentation (propre à l'onglet : on n'y reste pas par mégarde)
  // v314 (revue, point 5 « la tablette et l'atelier sont des citoyens de seconde zone ») : densité « Auto » par défaut — confortable au doigt
  // (tablette, écran tactile : lignes et boutons de 44 px), compacte à la souris ; Confortable / Compacte restent au choix de chacun.
  const [density,setDensityState]=useState(()=>{try{const v=localStorage.getItem("enogia_density3");if(v==="auto"||v==="comfortable"||v==="compact")return v;return localStorage.getItem("enogia_density2")==="comfortable"?"comfortable":"auto";}catch(e){return "auto";}});
  const [coarse,setCoarse]=useState(()=>{try{return window.matchMedia("(pointer: coarse)").matches;}catch(e){return false;}});
  useEffect(()=>{let m;try{m=window.matchMedia("(pointer: coarse)");}catch(e){return undefined;}const f=()=>setCoarse(m.matches);if(m.addEventListener)m.addEventListener("change",f);return()=>{if(m.removeEventListener)m.removeEventListener("change",f);};},[]);
  const densityEff=density==="auto"?(coarse?"comfortable":"compact"):density;
  const [presentation,setPresentation]=useState(()=>{try{return sessionStorage.getItem("enogia_present")==="1";}catch(e){return false;}});
  setThemeMode(darkMode,themeId,presentation); // mute T en place avant que quoi que ce soit ne le lise pendant ce rendu
  const NAV=navTokens(); // v173 : couleurs du menu latéral (marine + repère jaune pour le thème Atelier)
  // v178 : en-tête qui s'efface en fondu quand on descend (seul le logo reste), et revient dès qu'on remonte ou en haut de page.
  const [hdrHidden,setHdrHidden]=useState(false);
  useEffect(()=>{
    let last=window.scrollY||0,raf=0;
    const on=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const y=window.scrollY||0;
      if(y<40)setHdrHidden(false);else if(y>last+6)setHdrHidden(true);else if(y<last-6)setHdrHidden(false);last=y;});};
    window.addEventListener("scroll",on,{passive:true});
    return()=>{window.removeEventListener("scroll",on);cancelAnimationFrame(raf);};
  },[]);
  setDensity(densityEff);
  useA11yFallback(); // v165 : étiquettes et zones cliquables de secours
  useEffect(()=>{try{localStorage.setItem("enogia_density3",density);}catch(e){}},[density]);
  useEffect(()=>{try{sessionStorage.setItem("enogia_present",presentation?"1":"0");}catch(e){}},[presentation]);
  useEffect(()=>{
    if(!presentation)return;
    const esc=e=>{if(e.key==="Escape"&&!document.querySelector('[role="dialog"]'))setPresentation(false);};
    document.addEventListener("keydown",esc);return()=>document.removeEventListener("keydown",esc);
  },[presentation]);
  useEffect(()=>{
    try{localStorage.setItem("enogia_darkMode",darkMode?"1":"0");localStorage.setItem(THEME_KEY,themeId);}catch(e){}
    // Contrôles natifs (barres de défilement, sélecteurs de date, listes déroulantes) et fond de page
    // suivent le thème ; variables CSS lues par les infobulles/légendes des graphiques (styles.css).
    const root=document.documentElement;
    root.style.colorScheme=darkMode?"dark":"light";
    document.body.classList.toggle("enogia-present",!!presentation); // v162 : masque les gestes de souris (⋯, Personnaliser) en présentation
    document.body.style.background=T.surface;
    root.style.setProperty("--e-card",T.card);
    root.style.setProperty("--e-line",T.line);
    root.style.setProperty("--e-field-line",T.fieldLine); // v348 : bord des champs
    root.style.setProperty("--e-ink900",T.ink900);
    root.style.setProperty("--e-ink700",T.ink700);
    root.style.setProperty("--e-ink300",T.ink300);
    root.style.setProperty("--e-accent",T.accent);
    root.style.setProperty("--e-ind-bg",T.surface);root.style.setProperty("--e-ind-ink",T.ink900); /* v723 (Encre) : survol = fond pâle, texte encre */ // v174 : survol des boutons d'action
    root.style.setProperty("--e-teal500",T.teal500);
    root.style.setProperty("--e-scroll",mixHex(T.surface,T.ink900,T.mode==="dark"?.32:.25)); // barres de défilement : teinte du thème (v141)
    root.style.setProperty("--e-scroll-hover",mixHex(T.surface,T.ink900,T.mode==="dark"?.5:.45));
    const mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.setAttribute("content",T.mode==="dark"?T.surface:T.navy800);
  },[darkMode,themeId,presentation]);

  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(true);
  const [lastImport,setLastImport]=useState(null);
  const [initialData,setInitialData]=useState([]);
  const [initialImporting,setInitialImporting]=useState(false);
  const [lastInitialImport,setLastInitialImport]=useState(null);
  const [lastInitialAdd,setLastInitialAdd]=useState(null);
  // v452 (demandé : « quand j'ouvre Cockpit je dois arriver sur la page d'accueil ») : l'ouverture arrive toujours sur l'accueil, sauf si
  // l'adresse nomme une page (?p=…, lien d'un e-mail ou lien copié) ou une fiche (?pj=…). La dernière page visitée n'est plus reprise
  // (ex-V417 : seulement à la première ouverture du jour). Le rechargement d'une page garde la page, puisque l'adresse la porte.
  const [view,setView]=useState(()=>{try{const u0=readUrlState();return u0.p||(u0.pj?"table":"home");}catch(e){return "home";}});
  // v351 (UI UX Pro Max, règle 9) : après un changement de page, le focus va sur son titre (h1) — les pages chargées à la demande sont attendues
  const viewFocusInit=useRef(true);
  useEffect(()=>{if(viewFocusInit.current){viewFocusInit.current=false;return undefined;}let n=0,t=null;const go=()=>{const h=document.querySelector("#enogia-bar-title h1, #enogia-main h1");if(h){if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");h.focus({preventScroll:true});}else if(n++<20)t=setTimeout(go,100);};t=setTimeout(go,60);return()=>clearTimeout(t);},[view]);
  useEffect(()=>{
    const h=e=>{
      if(e.key!=="t"&&e.key!=="T")return;
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      const el=e.target,tag=el&&el.tagName;
      if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(el&&el.isContentEditable))return;
      window.dispatchEvent(new Event("enogia:today"));
    };
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);
  },[]);
  // Format du calendrier (mode semaine/jour, position, zoom) persisté en localStorage :
  // reste identique quand on quitte/revient sur l'onglet Calendrier, et même après rechargement de la page.
  // v602 : Gantt — vue de l'année (présentation) par défaut, vue détaillée à la demande
  const [ganttMode,setGanttMode]=useState(()=>{try{return (v=>v==="detail"||v==="codir"?v:"ops")(localStorage.getItem("enogia_gantt_mode2"));}catch(e){return "ops";}}); // v657 : Gantt de production par défaut ; v660 : plus de Gantt de l'année
  const setGanttModeP=m=>{setGanttMode(m);try{localStorage.setItem("enogia_gantt_mode2",m);}catch(e){}};
  const [managerTab,setManagerTab]=useState(()=>urlSub("manager","derives"));
  const navBack=useNavBack(); // v671
  // v410 (demandé : « quand j'arrive sur Machines ORC je dois arriver en haut de la page ») : retour en haut à chaque page / sous-page
  useEffect(()=>{try{window.scrollTo(0,0);const m=document.getElementById("enogia-main");if(m)m.scrollTop=0;}catch(e){}},[view,managerTab]);
  const [managerJump,setManagerJump]=useState(null); // v152 : PJ à ouvrir dans la fiche Manager depuis la cloche @
  // v261 : filtres de la Liste (listFilters.js)
  const listF=useListFilters(); // v459 : gardé entier pour le bouton « Vues » de la Liste
  const {selEtats,setSelEtats,selGammes,setSelGammes,selMoisArrivee,setSelMoisArrivee,selMoisTests,setSelMoisTests,selMoisFinProd,setSelMoisFinProd,selMoisDepart,setSelMoisDepart,selPJs,setSelPJs,selProjets,setSelProjets,selPays,setSelPays,selChefs,setSelChefs,onlyDrift,setOnlyDrift}=listF;
  const [df,setDf]=useState("date");
  const [profiles,setProfiles]=useState({byEmail:{}}); // v188 (lu plus bas) ; v238 : les personnes ajoutées dans Personnes et rôles sont taguables ; v305 : déclaré ici (le rôle donne les accès)
  // v305 (page Régler › Accès) : chaque page s'ouvre selon le rôle de la personne (accMe[page] = n / r / w / a) ; v698 (audit R1) : toujours
  // appliqué, plus d'admins par liste ni de listes « access » (sauf Onboarding RH). Le propriétaire reste seul super admin (a partout).
  const {accessDoc,saveAccess}=useAccessDoc(currentUser,authorName);
  const accMe=useMemo(()=>myAccess(accessDoc,currentUser?profileOf(profiles,currentUser.email).role:"",isOwner),[accessDoc,profiles,currentUser,isOwner]);
  const accAt=(page,min)=>!!accMe&&atLeast(accMe[page]||"n",min);
  const pinOk=isOwner||accAt("planning","a")||accAt("projets","a"); // v698 : « admin » = Admin sur Planning ou Projets
  // v185 : droits d'administration complets pour le propriétaire et les admins (accès Manager) — sauf le Cash in (isOwner).
  const canEditMeta=isOwner||pinOk||accAt("projets","w");
  // v210 : Cash in ouvrable aux admins (chefs de projet) ; v221 (demandé : « Planificateur, Cash in et Turbines restent visibles uniquement par moi pour l'instant ») :
  // réservé au propriétaire tant que CASH_FOR_ADMINS vaut false (le passer à true rouvre le Cash in aux admins, règles Firestore à ouvrir — DEPLOIEMENT v210).
  const canCash=accMe?accAt("finance","r"):(isOwner||(CASH_FOR_ADMINS&&pinOk));
  // v369 : Cash in › Encaissements — saisie des paiements reçus (DAF) : Modifier sur Finance, sinon les droits d'avant ; sous-page gardée sur ce poste
  const cashEdit=accMe?accAt("finance","w"):(isOwner||(CASH_FOR_ADMINS&&pinOk));
  // v374 : Cash in › Fiche du lundi (destinataires, envoi) : Admin sur Finance, sinon les droits d'avant
  const cashAdmin=accMe?accAt("finance","a"):(isOwner||(CASH_FOR_ADMINS&&pinOk));
  const cashSubOk=s=>(s!=="lundi"||cashAdmin)&&(!accMe||atLeast(accMe["finance."+s]||"n","r")); // v699 : sous-pages de Finance réglables
  const [cashSub,setCashSub0]=useState(()=>{try{const v=localStorage.getItem("enogia_cash_sub");return v==="enc"||v==="lundi"?v:"table";}catch(e){return "table";}});
  const setCashSub=v=>{setCashSub0(v);try{localStorage.setItem("enogia_cash_sub",v);}catch(e){}};
  setSuperAdmin(canEditMeta); // pose le rôle avant que les composants ne le lisent (src/roles.js)
  const [progress,setProgress]=useState({});
  const [calSel,setCalSel]=useState(()=>readUrlState().pj||null),[calDay,setCalDay]=useState(null),[calTab,setCalTab]=useState("resume"); // v221 : jour cliqué dans le Calendrier (bouton « production ce jour » de la fiche)
  const [etatChoice,setEtatChoice]=useState({});
  const [releaseSelection,setReleaseSelection]=useState(null); // v146.16 : sélection en cours dans le catalogue des nouveautés
  const [releaseNotes,setReleaseNotes]=useState(null); // v146.10 : pop-up Nouveautés rédigé dans l'appli (Réglages › Nouveautés)
  const [clientPresence,setClientPresence]=useState({});
  const [closurePeriods,setClosurePeriods]=useState([]);
  const [compCatalog,setCompCatalog]=useState([]); // v150 : liste des major components gérée par les administrateurs
  const [certifs,setCertifs]=useState([]); // v146.23 : catalogue des certifications (nom + couleur)
  const [customEtats,setCustomEtats]=useState([]); // v146.18 : états créés dans le Manager
  const [etatEdits,setEtatEdits]=useState({}); // v230 : états intégrés renommés / recolorés
  const [overridesLoaded,setOverridesLoaded]=useState(false); // v146.19
  const [productionExclusions,setProductionExclusions]=useState({});
  const [comments,setComments]=useState({});
  const [delayTypes,setDelayTypes]=useState(DEFAULT_DELAY_TYPES);
  const [tableJumpPj,setTableJumpPj]=useState(null);
  const jumpToPj=useCallback(pj=>{setView("table");setTableJumpPj(pj);},[]);


  // Lecture temps réel depuis Firestore
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(DOC_REF(), (snap)=>{
      if(snap.exists()){
        const d = snap.data();
        setData(d.rows || []);
        setLastImport(d.lastImport || null);
        setPendingDeparts(d.pendingDeparts || {}); // v312 : départs changés hors planificateur, à reporter dans le plan
      }
      setLoading(false);
      setSyncLost(false); // v252 : la lecture repart (après connexion) → le bandeau disparaît
    }, (err)=>{
      console.error("Erreur Firestore:", err);
      setLoading(false);
      setSyncLost(true); // v180 : l'écran affiche un bandeau au lieu de rester figé sans explication
    });
    return ()=>unsub();
  },[authUid]);

  // Journal des versions : écart entre l'ancienne et la nouvelle version à chaque import / publication
  const [changeLog,setChangeLog]=useState(null);
  useEffect(()=>{if(!authUid)return undefined;const unsub=listenChangeLog(setChangeLog);return ()=>unsub();},[authUid]);
  // v135 : modifications non vues (par personne et par poste) → pastille sur l'icône + message à la connexion
  const {unseen:unseenChanges,markSeen:markChangesSeen}=useUnseenChanges(changeLog,currentUser&&currentUser.email);
  const [noticeOpen,setNoticeOpen]=useState(false);
  const changeMarks=useChangeMarks(changeLog,currentUser&&currentUser.email); // v146.8 : repères « modifié » dans la Liste et le Calendrier
  const [onlyChanged,setOnlyChanged]=useState(false);
  // v146.9 : nouveautés de la version déployée, affichées une fois par personne et par poste (texte dans src/releaseNotes.js)
  const [codeReleases,setCodeReleases]=useState(null); // v324 : notes du code (releaseNotes.js) chargées après l'ouverture
  useEffect(()=>{let on=true;import("./releaseNotes").then(m=>{if(on)setCodeReleases(m.RELEASES);}).catch(()=>{});return()=>{on=false;};},[]);
  const releasesAll=useMemo(()=>codeReleases?mergeReleases(releaseNotes,codeReleases):[],[releaseNotes,codeReleases]);
  const {unseen:unseenReleases,markSeen:markReleasesSeen}=useUnseenReleases(currentUser&&currentUser.email,!!isOwner,releasesAll); // lignes « réservées » = Cash in → propriétaire
  const [speed,setSpeed]=useState(speedOn);
  const [mcpAuth,setMcpAuth]=useState(mcpAuthPending); // v827 : demande de connexion de Claude en attente // v825
  const [screenOpen,setScreenOpen]=useState(false); // v146.8 : écran atelier (diaporama plein écran)
  useEffect(()=>{try{if(loggedIn&&!justLoggedIn&&new URLSearchParams(window.location.search).get("ecran")==="1")setScreenOpen(true);}catch(e){}},[loggedIn,justLoggedIn]);
  // v146.7 : le message revient à CHAQUE chargement de la page tant qu'il n'est pas lu (Ctrl+R ne le fait plus disparaître) et s'affiche
  // en direct chez tous les connectés dès qu'un import / une publication arrive. « Plus tard » ne le masque que jusqu'à la prochaine actualisation.
  // Celui qui lance l'import ne reçoit pas son propre message.
  const dismissedAtRef=useRef(null);
  useEffect(()=>{
    if(!loggedIn||justLoggedIn||!unseenChanges.length)return;
    if(view==="changes")return;
    if(authorName&&unseenChanges.every(e=>e.by&&e.by===authorName)){markChangesSeen();return;}
    if(dismissedAtRef.current===unseenChanges[0].at)return;
    setNoticeOpen(true);
  },[loggedIn,justLoggedIn,view,unseenChanges,authorName]); // eslint-disable-line react-hooks/exhaustive-deps -- markChangesSeen est recréée à chaque rendu ; l'effet ne suit que l'état du message
  const closeNoticeLater=()=>{dismissedAtRef.current=unseenChanges[0]&&unseenChanges[0].at;setNoticeOpen(false);};
  // Onglet du navigateur : pastille tant que des modifications n'ont pas été lues
  useEffect(()=>{
    if(typeof document==="undefined")return;
    const base=(IS_BETA?"[BÊTA] ":"")+SITE_TITLE; // v183 : nom du site ; v220 : « ENOGIA – BU ORC » (plus de « · ENOGIA » en double)
    document.title=(unseenChanges.length&&loggedIn?"● ("+unseenChanges.length+") ":"")+base;
  },[unseenChanges.length,loggedIn]);
  useEffect(()=>{if(view==="changes"&&changeLog&&changeLog.length){markChangesSeen();setNoticeOpen(false);}},[view,changeLog]); // eslint-disable-line react-hooks/exhaustive-deps -- markChangesSeen est recréée à chaque rendu ; seulement à l'ouverture de la page

  // Lecture temps réel du planning initial (figé, Manager uniquement)
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(INITIAL_DOC_REF(), (snap)=>{
      if(snap.exists()){
        const d = snap.data();
        setInitialData(d.rows || []);
        setLastInitialImport(d.lastImport || null);
        setLastInitialAdd(d.lastAdd || null);
      }
    }, (err)=>{
      console.error("Erreur Firestore (initial):", err);
    });
    return ()=>unsub();
  },[authUid]);

  // Lecture temps réel des états choisis manuellement par le Manager (pas de calcul automatique)
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(OVERRIDES_DOC_REF(), (snap)=>{
      if(!snap.metadata.fromCache)setOverridesLoaded(true); // v146.19 : le pop-up « nouveautés » attend la version serveur (sinon il s'ouvre puis se ferme)
      if(snap.exists()){
        const d = snap.data();
        setEtatChoice(d.etatChoice || {});
        setProgress(d.progress || {});
        setReleaseNotes(Array.isArray(d.releaseNotes)?d.releaseNotes:null);
        setReleaseSelection(d.releaseSelection||null);
        setClientPresence(d.clientPresence || {});
        setClosurePeriods(d.closurePeriods || []);
        { // v146.18 : états personnalisés (enregistrés avant le rendu) ; un nouvel état est visible d'emblée dans les filtres
          const list=Array.isArray(d.customEtats)?d.customEtats:[];
          const before=new Set(ALL_ETATS);
          registerEtatEdits(d.etatEdits||{});setEtatEdits(d.etatEdits||{}); // v230
          registerCustomEtats(list);
          const added=ALL_ETATS.filter(e=>!before.has(e));
          if(added.length)setSelEtats(prev=>new Set([...prev,...added]));
          setCustomEtats(list);
        }
        setCertifs(Array.isArray(d.certifCatalog)?d.certifCatalog:[]);
        {const cc=Array.isArray(d.composantCatalog)?d.composantCatalog:[];setDefaultComposants(cc);setCompCatalog(cc);}
        setProductionExclusions(d.productionExclusions || {});
      }
    }, (err)=>{
      console.error("Erreur Firestore (overrides):", err);
      setOverridesLoaded(true);
    });
    return ()=>unsub();
  },[authUid,setSelEtats]); // v261 : setSelEtats vient de useListFilters (stable)

  const setCompCatalogAndSave=useCallback(async next=>{
    try{
      await setDoc(OVERRIDES_DOC_REF(), { composantCatalog:next }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement de la liste des composants : " + e.message);
      return false;
    }
  },[]);

  const setCertifsAndSave=useCallback(async next=>{
    try{
      await setDoc(OVERRIDES_DOC_REF(), { certifCatalog:next }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement des certifications : " + e.message);
      return false;
    }
  },[]);
  const setEtatEditsAndSave=useCallback(async next=>{ // v230 : remplace tout l'objet (un état rétabli disparaît)
    try{
      await updateDoc(OVERRIDES_DOC_REF(), { etatEdits:next });
      return true;
    }catch(e){
      try{ await setDoc(OVERRIDES_DOC_REF(), { etatEdits:next }, { merge:true }); return true; }
      catch(e2){ console.error(e2); notify("Erreur lors de l'enregistrement des états : " + e2.message); return false; }
    }
  },[]);
  const setCustomEtatsAndSave=useCallback(async next=>{
    try{
      await setDoc(OVERRIDES_DOC_REF(), { customEtats:next }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement des états : " + e.message);
      return false;
    }
  },[]);

  const setClosurePeriodsAndSave=useCallback(async next=>{
    try{
      await setDoc(OVERRIDES_DOC_REF(), { closurePeriods:next }, { merge:true });
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement : " + e.message);
    }
  },[]);

  // Exclusion/réactivation de plusieurs jours d'un coup (clic-glisser dans le mini-calendrier Production).
  // On applique tous les jours en une seule écriture : des appels successifs repartiraient du même état « productionExclusions »
  // (fermeture figée) et seul le dernier jour serait enregistré (défaut de l'ancienne gestion « période »). entries = { pj: [dateIso, …] }.
  const setProductionExclusionDays=useCallback(async (entries,exclude)=>{
    const nextAll={...productionExclusions};
    Object.entries(entries).forEach(([pj,dates])=>{
      const cur=new Set(nextAll[pj]||[]);
      dates.forEach(d=>{if(exclude)cur.add(d);else cur.delete(d);});
      nextAll[pj]=[...cur].sort();
    });
    try{
      await setDoc(OVERRIDES_DOC_REF(), { productionExclusions:nextAll }, { merge:true });
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement : " + e.message);
    }
  },[productionExclusions]);

  // Lecture temps réel des commentaires par PJ
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(COMMENTS_DOC_REF(), (snap)=>{
      if(snap.exists())setComments(snap.data().byPj || {});
    }, (err)=>{
      console.error("Erreur Firestore (comments):", err);
    });
    return ()=>unsub();
  },[authUid]);

  // Lecture temps réel du cache de synchro "Suivi ORC" (noms / pays / chefs de projet), partagé pour tous les utilisateurs
  // (Bouton « Sync depuis Suivi ORC » retiré du Manager pour l'instant — on garde seulement la lecture du cache déjà synchronisé.)
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(PJ_META_SYNC_DOC_REF(), (snap)=>{
      if(snap.exists()){
        const d=snap.data();
        setSyncedPjMeta(d.meta||{});
      }
    }, (err)=>{
      console.error("Erreur Firestore (pjMetaSync):", err);
    });
    return ()=>unsub();
  },[authUid]);

  // Lecture temps réel des corrections manuelles de fiche projet (nom/pays/chef), saisies dans l'app.
  // Prioritaires sur la synchro Suivi ORC — c'est la dernière main humaine sur la donnée.
  const [pjOverridesState,setPjOverridesState]=useState({});
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(PJ_META_OVERRIDES_DOC_REF(), (snap)=>{
      const v=snap.exists()?(snap.data().meta||{}):{};
      setPjMetaOverrides(v);
      setPjOverridesState(v);
    }, (err)=>{
      console.error("Erreur Firestore (pjMetaOverrides):", err);
    });
    return ()=>unsub();
  },[authUid]);
  // V146.1 — Cash in lu en temps réel (super admin uniquement) : alimente les jalons de paiement des fiches, rapports CODIR / CDP et l'avancement.
  // Sans accès (autre compte, règles Firestore) : on vide le magasin, les jalons saisis à la main restent la référence.
  useCashinSync(canCash,currentUser); // v261 : Cash in en temps réel (useAppData.js)
  // N'écrit QUE les champs modifiés du PJ concerné (chemin meta.<PJ>.<champ>, valeur remplacée en bloc). Avant, on réécrivait
  // toute la table des PJ depuis l'état local : deux enregistrements rapprochés (saisie en série, collage de plusieurs
  // N° de série) pouvaient s'écraser l'un l'autre avec des valeurs périmées, et un feu effacé restait en base (fusion profonde).
  // En cas d'échec (document absent, règles…), on retombe sur l'ancienne écriture.
  const [savedAt,setSavedAt]=useState(null); // v123 : heure du dernier enregistrement d'infos projet réussi
  const savePjMetaOverride=useCallback(async (pj,fields)=>{
    try{
      const args=[];
      Object.entries(fields).forEach(([k,v])=>{args.push(new FieldPath("meta",pj,k),v===undefined?deleteField():v);});
      await updateDoc(PJ_META_OVERRIDES_DOC_REF(),...args);
      setSavedAt(new Date());
      return true;
    }catch(e0){
      const next={...pjOverridesState,[pj]:{...(pjOverridesState[pj]||{}),...fields}};
      try{
        await setDoc(PJ_META_OVERRIDES_DOC_REF(), { meta:next }, { merge:true });
        setSavedAt(new Date());
        return true;
      }catch(e){
        console.error(e);
        notify("Erreur lors de l'enregistrement des infos projet : " + e.message);
        return false;
      }
    }
  },[pjOverridesState]);

  useEffect(()=>{setTurbMetaSaver(savePjMetaOverride);},[savePjMetaOverride]); // v662
  // v146.18 : plusieurs PJ en UNE écriture ({PJ:{champ:valeur}}), pour la saisie groupée (actions, mitigations, statuts)
  const savePjMetaMulti=useCallback(async patches=>{
    const entries=Object.entries(patches||{});
    if(!entries.length)return true;
    try{
      const args=[];
      entries.forEach(([pj,fields])=>Object.entries(fields).forEach(([k,v])=>{args.push(new FieldPath("meta",pj,k),v===undefined?deleteField():v);}));
      await updateDoc(PJ_META_OVERRIDES_DOC_REF(),...args);
      setSavedAt(new Date());
      return true;
    }catch(e0){
      const next={...pjOverridesState};
      entries.forEach(([pj,fields])=>{next[pj]={...(next[pj]||{}),...fields};});
      try{await setDoc(PJ_META_OVERRIDES_DOC_REF(),{meta:next},{merge:true});setSavedAt(new Date());return true;}
      catch(e){console.error(e);notify("Erreur lors de l'enregistrement sur plusieurs projets : "+e.message);return false;}
    }
  },[pjOverridesState]);

  const addComment=useCallback(async (pj,author,text,linkedDate,isPrivate,mentions,ask)=>{ // v440 : ask = { to, due } → une demande (page Demandes)
    if(!author.trim()||!text.trim())return false;
    const current=comments[pj]||[];
    const mn=withChef(mentions,chefOfRef.current(pj).account,currentUser&&currentUser.email); // v154 : le chef de projet est toujours prévenu
    const next=[...current,{author:author.trim(),text:text.trim(),date:new Date().toISOString(),linkedDate:linkedDate||null,private:!!isPrivate,...(mn.length?{mentions:mn}:{}),...(ask&&ask.due&&Array.isArray(ask.to)&&ask.to.length?{ask:{to:ask.to.map(lcMention),due:ask.due,st:""}}:{})}];
    const nextAll={...comments,[pj]:next};
    try{
      await setDoc(COMMENTS_DOC_REF(), { byPj:nextAll }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du commentaire : " + e.message);
      return false;
    }
  },[comments,currentUser]);

  // v148 : la personne taguée marque la demande « traitée » (ou la rouvre)
  useEffect(()=>{if(view!=="manager")setManagerJump(null);},[view]);
  // v176 : bouton « Fiche synthèse » de la fiche projet (admins) — ouvre le PJ dans Manager › Fiche, comme la cloche des mentions.
  const pinOkRef=useRef(pinOk);pinOkRef.current=pinOk;
  useEffect(()=>{const h=e=>{const pj=e.detail&&e.detail.pj;if(!pj||!pinOkRef.current)return;setCalSel(null);setManagerJump({pj,n:Date.now()});setManagerTab("fiche");setView("manager");};window.addEventListener("enogia:openSynthese",h);return()=>window.removeEventListener("enogia:openSynthese",h);},[]);
  // v153 : registre des comptes déjà connectés au site (planning/knownUsers) → personnes que l'on peut taguer avec @
  const [knownUsers,setKnownUsers]=useState([]);
  useEffect(()=>{
    if(!currentUser||!currentUser.email)return;
    const ref=doc(db,"planning","knownUsers");
    const email=lcMention(currentUser.email);
    setDoc(ref,{byEmail:{[userKey(email)]:{email,name:currentUser.displayName||"",at:new Date().toISOString()}}},{merge:true}).catch(e=>console.warn("knownUsers (écriture) :",e&&e.message));
    return onSnapshot(ref,snap=>{const b=(snap.data()||{}).byEmail||{};setKnownUsers(Object.values(b));},e=>console.warn("knownUsers (lecture) :",e&&e.message));
  },[currentUser]);
  // v154 : chef de projet d'un PJ et son compte (s'il s'est déjà connecté ou s'il est manager déclaré) ; les managers ne sont plus proposés dans la saisie @
  const dataRef=useRef(data);dataRef.current=data;
  const peopleAll=useMemo(()=>peopleOptions(knownUsers,[],currentUser&&currentUser.email,currentUser&&currentUser.displayName,profiles),[knownUsers,currentUser,profiles]);
  const chefOfRef=useRef(()=>({name:"",account:null}));
  chefOfRef.current=pj=>{const row=dataRef.current.find(r=>r.pj===pj);const name=row?(getPjMeta(pj,row).chefProjet||""):"";return{name,account:chefAccount(name,peopleAll)};};
  const reactRef=useRef(null);
  const mentionCtx=useMemo(()=>({options:peopleOptions(knownUsers,[],currentUser&&currentUser.email,currentUser&&currentUser.displayName,profiles),me:lcMention(currentUser&&currentUser.email),chefOf:pj=>chefOfRef.current(pj),react:currentUser?((pj,idx,emoji)=>reactRef.current&&reactRef.current(pj,idx,emoji)):null}),[knownUsers,currentUser,profiles]);
  const commentsLiveRef=useRef(comments);
  useEffect(()=>{commentsLiveRef.current=comments;},[comments]);
  const resolveComment=useCallback(async (pj,idx,email,on,field)=>{ // v271 : field = "seen" pour « Vu »
    // v462 : chaque appel repart de la liste laissée par le précédent — avant, « Tout marquer vu » n'enregistrait que la dernière ligne
    const list=setCommentResolved(commentsLiveRef.current[pj]||[],idx,email,on,new Date().toISOString(),field||"resolved");
    commentsLiveRef.current={...commentsLiveRef.current,[pj]:list};
    try{await setDoc(COMMENTS_DOC_REF(),{byPj:{[pj]:list}},{merge:true});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement : "+e.message);return false;}
  },[]);

  // v440 : état d'une demande (prise, faite, refusée, rouverte), écrit sur le commentaire
  const setAsk=useCallback(async (pj,idx,patch)=>{
    const nextAll={...comments,[pj]:setAskState(comments[pj]||[],idx,patch,(currentUser&&currentUser.displayName)||"")};
    try{await setDoc(COMMENTS_DOC_REF(),{byPj:nextAll},{merge:true});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement de la demande : "+e.message);return false;}
  },[comments,currentUser]);

  // v317 : réactions emoji sur un commentaire (comments[PJ][i].reactions)
  reactRef.current=async (pj,idx,emoji)=>{
    if(!currentUser||!currentUser.email)return false;
    const nextAll={...comments,[pj]:toggleReaction(comments[pj]||[],idx,emoji,currentUser.email)};
    try{await setDoc(COMMENTS_DOC_REF(),{byPj:nextAll},{merge:true});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement de la réaction : "+e.message);return false;}
  };
  // Ajoute le même commentaire à plusieurs PJ à la fois (ex. décalage affectant toute une ligne de projets)
  const addCommentMulti=useCallback(async (pjList,author,text,linkedDate,isPrivate,mentions,ask)=>{
    if(!author.trim()||!text.trim()||!pjList||pjList.length===0)return false;
    const groupId=pjList.length>1?(Date.now()+"-"+Math.random().toString(36).slice(2,7)):null;
    const nextAll={...comments};
    pjList.forEach(pj=>{
      const current=nextAll[pj]||comments[pj]||[];
      nextAll[pj]=[...current,{author:author.trim(),text:text.trim(),date:new Date().toISOString(),linkedDate:linkedDate||null,private:!!isPrivate,groupId,groupPjs:pjList.length>1?pjList:null,...(()=>{const mn=withChef(mentions,chefOfRef.current(pj).account,currentUser&&currentUser.email);return mn.length?{mentions:mn}:{};})(),...(ask&&ask.due&&Array.isArray(ask.to)&&ask.to.length?{ask:{to:ask.to.map(lcMention),due:ask.due,st:""}}:{})}];
    });
    try{
      await setDoc(COMMENTS_DOC_REF(), { byPj:nextAll }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du commentaire : " + e.message);
      return false;
    }
  },[comments,currentUser]);

  // v252 (demandé : « les admins peuvent supprimer des commentaires ») : plus de code Manager, une simple confirmation suffit
  const deleteComment=useCallback(async (pj,index)=>{
    if(!isSuperAdmin()){notify("La suppression est réservée aux admins.");return false;}
    const current=comments[pj]||[];
    const next=current.filter((_,i)=>i!==index);
    const nextAll={...comments,[pj]:next};
    try{
      await setDoc(COMMENTS_DOC_REF(), { byPj:nextAll }, { merge:true });
      notify("Commentaire supprimé : "+pj,"ok",{label:"Annuler",onClick:()=>setDoc(COMMENTS_DOC_REF(),{byPj:{[pj]:current}},{merge:true}).catch(e=>notify("Erreur lors de l'annulation : "+e.message))}); // v460
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de la suppression : " + e.message);
      return false;
    }
  },[comments]);

  // Lecture temps réel des allocations de retard par PJ
  const delays=useDelays(authUid); // v261 : useAppData.js

  const {turbineDoc,saveTurbines}=useTurbineDoc(pinOk,authorName); // v261 : useAppData.js
  // v154 : Manager › Tests (testeurs, affectations, tests FAT) — v261 : useAppData.js
  const {testsDoc,testsLoaded,saveTests}=useTestsDoc(currentUser,authorName);
  const {book:testBook,bookApi:testBookApi}=useTestBook(view==="tests"?currentUser:null,authorName); // v815 : lu seulement sur la page Tests ; v337 (D13) : livret de configuration des tests
  // v188 : profils (rôle → accueil, PJ associés), lus par tous les comptes connectés, modifiés depuis le Manager
  useEffect(()=>{
    if(!currentUser)return undefined;
    return onSnapshot(PROFILES_DOC_REF(),snap=>{const d=snap.exists()?snap.data():{};setProfiles({...d,byEmail:d.byEmail&&typeof d.byEmail==="object"?d.byEmail:{}});},err=>console.warn("profiles (lecture) :",err&&err.message));
  },[currentUser]);
  // v229 : disposition de l'accueil d'un poste (réglée par le propriétaire, la même pour toutes les personnes du poste)
  // v235 : disposition des cadrans des autres pages (KPI › Synthèse, Tests…), partagée par tous, réglée par le propriétaire seul
  const savePageLayout=useCallback((id,lay)=>{setProfiles(p=>{const next={...p,pageLayouts:{...((p&&p.pageLayouts)||{}),[id]:lay}};setDoc(PROFILES_DOC_REF(),{pageLayouts:next.pageLayouts,updatedAt:new Date().toISOString(),updatedBy:authorName||""},{merge:true}).catch(e=>{console.error(e);notify("Erreur lors de l'enregistrement de la disposition : "+e.message);});return next;});},[authorName]);
  const arrangeCtx=useMemo(()=>({layouts:(profiles&&profiles.pageLayouts)||{},save:isOwner?savePageLayout:null}),[profiles,isOwner,savePageLayout]);
  const saveHomeLayout=useCallback((role,lay)=>{setProfiles(p=>{const next={...p,homeLayouts:{...((p&&p.homeLayouts)||{}),[role]:lay}};setDoc(PROFILES_DOC_REF(),{homeLayouts:next.homeLayouts,updatedAt:new Date().toISOString(),updatedBy:authorName||""},{merge:true}).catch(e=>{console.error(e);notify("Erreur lors de l'enregistrement de la disposition : "+e.message);});return next;});},[authorName]);
  // v242 : vidéo de présentation (profiles.tutoVideo) — proposée une fois à la connexion ; v243 : revue depuis la cloche (sans compteur) jusqu'à la date de fin
  const tutoCfg=tutoFor(profiles,(profileOf(profiles,currentUser&&currentUser.email)||{}).role),tutoOn=tutoActive(tutoCfg); // v540 : une vidéo par rôle
  const [tutoOpen,setTutoOpen]=useState(false);
  // v252 (retour : « la vidéo de la première connexion ne pouvait pas se fermer ») : ouverte d'elle-même, tutoOpen valait déjà false ;
  // « Fermer » ne changeait donc aucun état et la page ne se redessinait pas. tutoClosedId retient la vidéo fermée dans cette session.
  const [tutoClosedId,setTutoClosedId]=useState(null);
  const closeTuto=useCallback(()=>{setTutoOpen(false);setTutoClosedId((tutoCfg&&tutoCfg.id)||"x");if(currentUser)markTutoSeen(tutoCfg,currentUser.email);},[tutoCfg,currentUser]);
  const saveProfiles=useCallback(async next=>{
    try{await setDoc(PROFILES_DOC_REF(),{...next,updatedAt:new Date().toISOString(),updatedBy:authorName||""});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement des profils : "+e.message);return false;}
  },[authorName]);
  // v188 : nouvelles affectations aux tests depuis le dernier « Vu » (mémorisé sur ce poste, par compte)
  const assignSeenKey="enogia_assign_seen_"+String((currentUser&&currentUser.email)||"").toLowerCase();
  const [assignSeen,setAssignSeen]=useState(()=>{try{return localStorage.getItem(assignSeenKey)||"";}catch(e){return "";}});
  useEffect(()=>{try{setAssignSeen(localStorage.getItem(assignSeenKey)||"");}catch(e){}},[assignSeenKey]);
  const myNewAssign=useMemo(()=>{const t=testerOfEmail(testsDoc,currentUser&&currentUser.email);return t?assignmentsSince(testsDoc,t.id,assignSeen):[];},[testsDoc,currentUser,assignSeen]);
  const seeAssign=()=>{const v=new Date().toISOString();setAssignSeen(v);try{localStorage.setItem(assignSeenKey,v);}catch(e){}};
  // v189 : tracés de signature des fiches de test, un document par PJ (planning/testsign_<PJ>) pour ne pas alourdir planning/tests
  const signApi=useMemo(()=>({
    load:async pj=>{const snap=await getDoc(doc(db,"planning",DOC_PFX+"testsign_"+pj));return snap.exists()?snap.data():{};},
    save:async(pj,key,entry)=>{try{await setDoc(doc(db,"planning",DOC_PFX+"testsign_"+pj),{[key]:entry},{merge:true});return true;}catch(e){console.error(e);notify("Erreur lors de l'enregistrement de la signature : "+e.message);return false;}},
  }),[]);
  // Page « Tests » (rail de gauche) : administrateurs + testeurs de la liste (adresse renseignée) ; les testeurs consultent seulement
  // v238 : le responsable des testeurs (rôle « resptest » dans Personnes et rôles) voit et renseigne les tests de tous les testeurs
  const isTestLead=accMe?accAt("tests","w"):(!!currentUser&&profileOf(profiles,currentUser.email).role==="resptest");
  // v337 (D12) : avant l'activation des accès, les chefs de projet ouvrent aussi Tests (demandes spécifiques du client de leurs PJ)
  const canSeeTests=!!((accMe?accAt("tests","r"):(pinOk||(!!currentUser&&profileOf(profiles,currentUser.email).role==="cdp")))||isTestLead||testerOfEmail(testsDoc,currentUser&&currentUser.email));
  const testsAdmin=accMe?accAt("tests","a"):pinOk;
  useEffect(()=>{if(view==="tests"&&testsLoaded&&!canSeeTests)setView("table");},[view,testsLoaded,canSeeTests]); // accès retiré ou ancien choix mémorisé
  // v226 : Production turbines — v261 : useAppData.js
  const {prodDoc,prodApi}=useProdTurbines(currentUser,authorName);
  // v815 (lenteur) : documents d'un seul écran, lus seulement quand il est ouvert (accueil)
  const produitDoc=useCashinProduit(view==="home"?currentUser:null);
  const transportsDoc=useTransports(view==="home"?currentUser:null); // v413 : demandes de transport ClickUp
  const myMail=String((currentUser&&currentUser.email)||"").toLowerCase();
  const canProdTurbL=!!(isOwner||(prodDoc&&Array.isArray(prodDoc.access)&&prodDoc.access.map(x=>String(x).toLowerCase()).includes(myMail)));
  // v262 : Achats / Appro — propriétaire et adresses de sa liste « access » (Achats › Réglages)
  // v308 : sous-pages — subOk("page.sous-page") ; sans accès activés, tout est ouvert comme avant
  const subOk=id=>!accMe||atLeast(accMe[id]||"n","r");
  const canProdTurb=accMe?accAt("turbines","r"):canProdTurbL;
  const {achatsDoc,achatsApi}=useAchats(currentUser,authorName);
  const orcAppros=useMemo(()=>view==="prodatelier"?approsByPj(achatsDoc):null,[view,achatsDoc]); // v630
  // v544 : page « Production atelier » (kit) — propriétaire et adresses de sa liste d'accès
  const {prodAtDoc,prodAtApi}=useProdAtelier(currentUser,authorName);
  const {onbDoc,onbApi}=useOnboarding(currentUser,authorName); // v637 : Onboarding RH
  // v755 (demandé : « dans les accès par page je dois avoir toutes les pages et sous-pages, comme Onboarding RH ») : Onboarding RH suit aussi
  // le niveau du rôle (Accès par page) ; Admin = vue RH et direction (toutes les arrivées) ; la liste « access » de la page reste valable
  const onbList=!!(currentUser&&onbDoc&&Array.isArray(onbDoc.access)&&onbDoc.access.includes(String(currentUser.email||"").toLowerCase()));
  const canOnb=!!(isOwner||onbList||accAt("onboarding","r")),onbEdit=!!(isOwner||onbList||accAt("onboarding","w")),onbAdmin=!!(isOwner||accAt("onboarding","a"));
  const canProdAt=accAt("prodorc","r"),prodAtEdit=accAt("prodorc","w"); // v698 (audit R1) : niveau du rôle sur Production ORC (ex-liste « access »)
  const canOrcFix=!!(isOwner||(currentUser&&prodAtDoc&&Array.isArray(prodAtDoc.correcteurs)&&prodAtDoc.correcteurs.includes(String(currentUser.email||"").toLowerCase()))); // v574 : correcteur des temps
  const {orcData,orcApi}=useProdOrc(!!currentUser&&view==="prodatelier"&&canProdAt,authorName); // v574 : collections orc_* lues seulement page ouverte
  // v398 : RAI de chaque machine (planning/machines) — partagé par la Liste, la fiche d'un PJ, l'accueil et le passage à « Expédiée »
  const {machinesDoc,machinesApi}=useMachines(authUid?true:null,authorName);
  const [popPage,setPopPage]=useState(null); // v815 : déclaré avant les livrables (lus si la fiche projet est ouverte en fenêtre)
  const {livDoc,livApi}=useLivrables(authUid&&(view==="manager"||!!popPage)?currentUser:null,authorName); // v815 : Manager ou fiche projet ouverte ; v529 : livrables demandés au Produit
  useEffect(()=>{if(machinesDoc)setRaiDoc(machinesDoc);},[machinesDoc]);
  const {savDoc,demDoc,savApi,demApi}=useSav(currentUser,authorName); // v326 : SAV / MES
  const canAchatsL=!!(isOwner||(achatsDoc&&Array.isArray(achatsDoc.access)&&achatsDoc.access.map(x=>String(x).toLowerCase()).includes(myMail)));
  const canAchats=accMe?accAt("achats","r"):canAchatsL,achEdit=accMe?accAt("achats","w"):canAchatsL;
  const planOk=accMe?accAt("planning","r"):true,comOk=accMe?accAt("comments","r"):true;
  const projOk=accMe?accAt("projets","r"):pinOk,pilOk=accMe?accAt("pilotage","r"):pinOk,calOk=accMe?accAt("calprod","r"):pinOk,mgrOk=projOk||pilOk||calOk;

  // Lecture temps réel des types de retard génériques (configurables par le Manager)
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(DELAY_TYPES_DOC_REF(), (snap)=>{
      if(snap.exists()&&Array.isArray(snap.data().types)&&snap.data().types.length>0){
        setDelayTypes(snap.data().types);
      }
    }, (err)=>{
      console.error("Erreur Firestore (delayTypes):", err);
    });
    return ()=>unsub();
  },[authUid]);


  const addDelayAllocation=useCallback(async (pj,type,days,note,author)=>{
    if(!type||!days||isNaN(days))return false;
    const current=delays[pj]||[];
    const entry={id:Date.now()+"-"+Math.random().toString(36).slice(2,7),type,days:Math.round(Number(days)),note:(note||"").trim(),author:(author||"").trim(),date:new Date().toISOString()};
    const nextAll={...delays,[pj]:[...current,entry]};
    try{
      await setDoc(DELAYS_DOC_REF(), { byPj:nextAll }, { merge:true });
      notify("Retard déclaré sur "+pj+" : "+entry.days+" j","ok",{label:"Annuler",onClick:()=>setDoc(DELAYS_DOC_REF(),{byPj:{[pj]:current}},{merge:true}).catch(e=>notify("Erreur lors de l'annulation : "+e.message))}); // v460
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du retard : " + e.message);
      return false;
    }
  },[delays]);

  // Alloue la même cause de retard (même type, mêmes jours) à plusieurs PJ à la fois — ex. un décalage qui affecte toute une ligne de projets.
  // Les entrées partagent un groupId/groupPjs, exactement comme les commentaires groupés, pour un traçage identique.
  const addDelayAllocationMulti=useCallback(async (pjList,type,days,note,author)=>{
    if(!type||!days||isNaN(days)||!pjList||pjList.length===0)return false;
    const groupId=pjList.length>1?(Date.now()+"-"+Math.random().toString(36).slice(2,7)):null;
    const nextAll={...delays};
    pjList.forEach(pj=>{
      const current=nextAll[pj]||delays[pj]||[];
      nextAll[pj]=[...current,{id:Date.now()+"-"+Math.random().toString(36).slice(2,7)+"-"+pj,type,days:Math.round(Number(days)),note:(note||"").trim(),author:(author||"").trim(),date:new Date().toISOString(),groupId,groupPjs:pjList.length>1?pjList:null}];
    });
    try{
      await setDoc(DELAYS_DOC_REF(), { byPj:nextAll }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du retard : " + e.message);
      return false;
    }
  },[delays]);

  const deleteDelayAllocation=useCallback(async (pj,id)=>{ // v692 : plus de code PIN (audit S3)
    if(!isSuperAdmin()){notify("La suppression est réservée au super admin.");return false;}
    const current=delays[pj]||[];
    const next=current.filter(d=>d.id!==id);
    const nextAll={...delays,[pj]:next};
    try{
      await setDoc(DELAYS_DOC_REF(), { byPj:nextAll }, { merge:true });
      notify("Retard supprimé : "+pj,"ok",{label:"Annuler",onClick:()=>setDoc(DELAYS_DOC_REF(),{byPj:{[pj]:current}},{merge:true}).catch(e=>notify("Erreur lors de l'annulation : "+e.message))}); // v460
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de la suppression : " + e.message);
      return false;
    }
  },[delays]);

  // Vrai fil de discussion sur une cause de retard précise (au-delà de la note initiale) :
  // suivi des relances, réponses fournisseur, etc. au fil du temps.
  const addDelayComment=useCallback(async (pj,delayId,author,text)=>{
    if(!author.trim()||!text.trim())return false;
    const current=delays[pj]||[];
    const next=current.map(d=>d.id===delayId?{...d,comments:[...(d.comments||[]),{author:author.trim(),text:text.trim(),date:new Date().toISOString()}]}:d);
    const nextAll={...delays,[pj]:next};
    try{
      await setDoc(DELAYS_DOC_REF(), { byPj:nextAll }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du commentaire : " + e.message);
      return false;
    }
  },[delays]);

  const deleteDelayComment=useCallback(async (pj,delayId,idx)=>{
    if(!isSuperAdmin()){notify("La suppression est réservée au super admin.");return false;}
    const current=delays[pj]||[];
    const next=current.map(d=>d.id===delayId?{...d,comments:(d.comments||[]).filter((_,i)=>i!==idx)}:d);
    const nextAll={...delays,[pj]:next};
    try{
      await setDoc(DELAYS_DOC_REF(), { byPj:nextAll }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de la suppression : " + e.message);
      return false;
    }
  },[delays]);

  const setDelayTypesAndSave=useCallback(async next=>{
    try{
      await setDoc(DELAY_TYPES_DOC_REF(), { types:next }, { merge:true });
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement des types de retard : " + e.message);
      return false;
    }
  },[]);

  const setClientPresenceFor=useCallback(async (pj,value)=>{
    const next={...clientPresence,[pj]:value};
    try{
      await setDoc(OVERRIDES_DOC_REF(), { clientPresence:next }, { merge:true });
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement : " + e.message);
    }
  },[clientPresence]);

  // v146.10 : « Production ENOGIA » (PROD) est remplacée par Montage / Élec / Tests / Packaging ; l'ancien état est converti à l'affichage
  // d'après l'avancement saisi (< 40 % Montage, < 80 % Élec, < 90 % Tests, sinon Packaging).
  const etatChoiceEff=useMemo(()=>{const o={};Object.keys(etatChoice).forEach(k=>{o[k]=normalizeEtat(etatChoice[k],progress[k]);});return o;},[etatChoice,progress]);
  const dataShownRef=useRef([]);
  useEffect(()=>{installCheckboxFx();},[]); // v653 : toute case cochée rebondit (n° 1)
  const setEtatFor=useCallback(async (pj,etat)=>{
    // v398 : « Expédiée » sans RAI accepté (ou avec réserves) demande une confirmation
    if(etat==="SHIPPED"){const g=raiGate(pj,null,null);if(g&&g.k!=="ok"&&g.k!=="reserve"&&!(await askConfirmRai({title:"Passer "+pj+" en Expédiée sans RAI accepté ?",message:g.label+(g.k==="no"?" : "+g.verdict.signed+" / "+g.verdict.signers+" signatures"+(g.verdict.blocking?", "+g.verdict.blocking+" action(s) bloquante(s) ouverte(s)":""):"")+". Le RAI est le feu vert du départ (Manager › Projets › Machines ORC › Passeport › RAI).",confirmLabel:"Expédiée quand même",danger:true})))return false;}
    const next={...etatChoice,[pj]:etat},shown=(dataShownRef.current.find(r=>r.pj===pj)||{}).etat||"";
    try{
      await setDoc(OVERRIDES_DOC_REF(), { etatChoice:next }, { merge:true });
      if(etat==="SHIPPED"&&shown!==etat){burstAt(null);confetti();} // v653 : étincelles et ondes, puis confettis (moment rare)
      if(shown&&shown!==etat)notify(pj+" : "+((ETAT_META[etat]||{}).label||etat),"ok",{label:"Annuler",onClick:()=>setDoc(OVERRIDES_DOC_REF(),{etatChoice:{[pj]:shown}},{merge:true}).catch(e=>notify("Erreur lors de l'annulation : "+e.message))}); // v460
      return true;
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement : " + e.message);
      return false;
    }
  },[etatChoice]);
  const saveReleaseNotes=useCallback(async list=>{await setDoc(OVERRIDES_DOC_REF(), { releaseNotes:list }, { merge:true });},[]);
  // v146.16 : catalogue des nouveautés — la sélection est mémorisée sur le site courant ; la publication va dans le document de la PRODUCTION
  // (planning/overrides, sans préfixe « beta_ ») : sur le site bêta comme sur la production, c'est là que le pop-up est lu par les utilisateurs.
  const saveReleaseSelection=useCallback(async sel=>{await setDoc(OVERRIDES_DOC_REF(), { releaseSelection:sel }, { merge:true });},[]);
  const publishRelease=useCallback(async (rel,sel)=>{
    const ref=doc(db,"planning","overrides");
    const snap=await getDoc(ref);
    const prev=snap.exists()&&Array.isArray(snap.data().releaseNotes)?snap.data().releaseNotes:[];
    // une préparation (off) précédente est remplacée par la nouvelle ; la sélection suit pour pouvoir la retoucher depuis la production
    await setDoc(ref,{ releaseNotes:[rel,...prev.filter(r=>r&&r.id!==rel.id&&!(rel.replaceCode&&r.replaceCode&&r.off)).slice(0,9)], ...(sel?{releaseSelection:sel}:{}) },{ merge:true });
  },[]);
  const [savingProgress,setSavingProgress]=useState(false);
  const [progressSaved,setProgressSaved]=useState(false);
  const saveProgress=useCallback(async ()=>{
    setSavingProgress(true);
    try{
      await setDoc(OVERRIDES_DOC_REF(), { progress }, { merge:true });
      setProgressSaved(true);
      setTimeout(()=>setProgressSaved(false),2500);
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement : " + e.message);
    }
    setSavingProgress(false);
  },[progress]);

  // GARANTIE (demandé : « même si je fais un import de planning je souhaite que ça ne change rien » pour
  // les MAJ faites sur le site) : un import n'écrit QUE le document des lignes du planning (dates, noms
  // MS Project). Tout ce qui est saisi dans l'app — pays, chef de projet, nom, gamme (pjMetaOverrides),
  // état, avancement, présence aux tests, jours de production, retards, commentaires — vit dans des
  // documents Firestore séparés, clés par n° de PJ, et passe toujours PAR-DESSUS les données importées.
  // v217 (demandé : « quand je fais un import, ça vérifie automatiquement s'il y a de nouveaux projets ? ») : après l'import du
  // planning, les PJ absents du planning initial (base des dérives) sont signalés, avec un bouton pour les y ancrer.
  const [newVsInitial,setNewVsInitial]=useState(null),[initialAddFromImport,setInitialAddFromImport]=useState(null);
  const initialPjsRef=useRef(new Set()); initialPjsRef.current=new Set(initialData.map(r=>r.pj));
  // v231 (demandé : « je ne veux plus faire d'import MS Project, tout se fait sur le site ») : plus d'import du planning ;
  // le planning actuel (planning/current) est la référence et ne change plus que par « Publier » dans le Planificateur.

  const handleInitialImport=useCallback(async rows=>{
    setInitialImporting(true);
    try{
      const lastImportStr=new Date().toLocaleString("fr-FR");
      await setDoc(INITIAL_DOC_REF(), { rows, lastImport: lastImportStr });
      // Pas besoin de setInitialData ici : onSnapshot va le faire automatiquement
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'enregistrement du planning initial : " + e.message);
    }
    setInitialImporting(false);
  },[]);

  // AJOUT au planning initial (nouveau, ne remplace pas l'import initial ci-dessus) : n'ajoute que les
  // PJ absents — ceux déjà ancrés ne sont jamais modifiés. On relit le document juste avant d'écrire
  // (pas l'état local, qui peut être en retard) et on garde une copie de l'initial précédent.
  const handleInitialAdd=useCallback(async (newRows,fixRows=[])=>{
    setInitialImporting(true);
    try{
      const snap=await getDoc(INITIAL_DOC_REF());
      const cur=snap.exists()?snap.data():{};
      const curRows=cur.rows||[];
      const have=new Set(curRows.map(r=>r.pj));
      const stamp=new Date().toLocaleString("fr-FR");
      const added=newRows.filter(r=>!have.has(r.pj)).map(r=>({...r,anchoredAt:stamp}));
      // Correction explicite (cochée un par un) de PJ déjà ancrés : on remet les dates du fichier comme référence initiale
      const fixMap=new Map((fixRows||[]).filter(r=>have.has(r.pj)).map(r=>[r.pj,r]));
      if(added.length===0&&fixMap.size===0){setInitialImporting(false);return;}
      const nextRows=curRows.map(r=>fixMap.has(r.pj)?{...r,...fixMap.get(r.pj),anchoredAt:stamp,correctedAt:stamp}:r);
      try{await setDoc(doc(db,"planning",DOC_PFX+"initialBackup"),{rows:curRows,lastImport:cur.lastImport||null,savedAt:stamp,reason:"avant "+(added.length?"ajout de "+added.length+" projet(s)":"")+(added.length&&fixMap.size?" et ":"")+(fixMap.size?"correction de "+fixMap.size+" PJ":"")});}
      catch(e){console.warn("Sauvegarde de l'initial impossible (l'ajout continue, rien n'est écrasé) :",e);}
      await setDoc(INITIAL_DOC_REF(),{...cur,rows:[...nextRows,...added],lastImport:cur.lastImport||stamp,lastAdd:stamp});
    }catch(e){
      console.error(e);
      notify("Erreur lors de l'ajout au planning initial : "+e.message);
    }
    setInitialImporting(false);
  },[]);

  const {allPJs,allProjets,allPays,allChefs}=useMemo(()=>filterOptions(data),[data]); // v261 : listFilters.js

  // L'état affiché vient exclusivement du choix manuel du Manager (etatChoice), sinon "À définir"
  const initialByPj=useMemo(()=>{const m={};initialData.forEach(r=>{m[r.pj]=r;});return m;},[initialData]);
  const dataWithOverrides=useMemo(()=>data.filter(r=>!(r&&isEstimatePj(r.pj))).map(r=>{ // v239 : les PJXX ne s'affichent nulle part
    const ini=initialByPj[r.pj];
    let drift=null;
    if(ini&&ini.depart&&r.depart){
      drift=Math.round((new Date(r.depart)-new Date(ini.depart))/86400000);
    }
    let etat=normalizeEtat(etatChoice[r.pj]||r.etat||"A_DEFINIR",progress[r.pj]);
    if(!ETAT_META[etat])etat="A_DEFINIR"; // état personnalisé supprimé depuis
    // Un slot libre n'est pas encore une machine : pas de gamme tant qu'on n'a pas désigné le projet.
    const gamme=etat==="SLOT_LIBRE"?"":((pjOverridesState[r.pj]&&pjOverridesState[r.pj].gamme)||GAMME_OVERRIDE[r.pj]||r.gamme);
    return{...r,etat,clientPresence:clientPresence[r.pj]||null,drift,gamme};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }),[data,etatChoice,progress,clientPresence,initialByPj,pjOverridesState,customEtats,etatEdits]); // customEtats / etatEdits : ETAT_META (global) change avec lui
  // Avancement effectif : calculé pour Montage / Élec / Tests / Packaging / Expédiée, saisi à la main pour les autres états.
  const progressEff=useMemo(()=>buildProgress(progress,dataWithOverrides),[progress,dataWithOverrides]);

  // V146.2 : liste des PJ de l'ordo (hors slots libres) pour le rapprochement Cash in ↔ ordo
  useEffect(()=>{const rows=dataWithOverrides.filter(r=>r&&r.pj&&r.etat!=="SLOT_LIBRE");const names={};rows.forEach(r=>{names[r.pj]=getPjMeta(r.pj,r).nomProjet||"";});setOrdoPjs(rows.map(r=>r.pj),names);},[dataWithOverrides]);
  const filtered=useMemo(()=>filterRows(dataWithOverrides,{selEtats,selGammes,selPJs,selProjets,selPays,selChefs,onlyDrift,onlyChanged,selMoisArrivee,selMoisTests,selMoisFinProd,selMoisDepart},changeMarks),[dataWithOverrides,selEtats,selGammes,selPJs,selProjets,selPays,selChefs,onlyDrift,onlyChanged,changeMarks,selMoisArrivee,selMoisTests,selMoisFinProd,selMoisDepart]);

  const VIEWS=[{id:"home",icon:"home",l:"Accueil"},{id:"table",icon:"list",l:"Liste"},{id:"gantt",icon:"gantt",l:"Gantt"},{id:"calendar",icon:"calendar",l:"Calendrier"},{id:"changes",icon:"changes",l:"Modifications"},{id:"comments",icon:"comments",l:"Commentaires"},{id:"demandes",icon:"inbox",l:"Demandes"},...(canSeeTests?[{id:"tests",icon:"check",l:"Tests"}]:[]),...(isOwner?[{id:"planner",icon:"gantt",l:"Planificateur"}]:[]),...(canCash?[{id:"cashin",icon:"euro",l:"Finance"}]:[]),...(canProdTurb?[{id:"turbines",icon:"gauge",l:"Turbines"}]:[]),...(canAchats?[{id:"achats",icon:"inbox",l:"Achats / Appro"}]:[])]; // v204 : planificateur réservé au propriétaire ; v217 (demandé : « Cash in et Turbines doivent ouvrir une nouvelle page, pas les pages du Manager ») : pages à part entière
  // v304 (maquette « menu par métier » validée) : un seul menu en trois rubriques — Travailler, Suivre, Régler. Planning réunit Liste,
  // Gantt, Calendrier, Planificateur et Modifications ; l'Espace Manager disparaît du menu : ses pages vont dans Projets, Pilotage et Régler.
  const PLANNING_VIEWS=["table","gantt","calendar","planner","changes"];
  const planViewOk=v=>v==="planner"?isOwner:subOk("planning."+v); // v308
  // v307 : sous-pages de Tests et de Turbines choisies depuis le menu ou le sélecteur de la page
  const [testsSub,setTestsSub]=useState(()=>urlSub("tests","semaine"));
  const [accSub,setAccSub]=useState(()=>urlSub("access","roles"));
  const [onbSub,setOnbSub]=useState(()=>urlSub("onboarding","arrivees")); // v637
  const [prodSub,setProdSub]=useState(()=>urlSub("prodatelier","montages")); // v628 : sous-page de Production ORC (menu latéral, adresse)
  const [savSub,setSavSub]=useState(()=>urlSub("sav","tickets")),[savFocus,setSavFocus]=useState(null); // v326 : sous-page SAV / MES, PJ cherché // v320 : sous-page de « Personnes et accès » (Rôles / Accès par page)
  const [testsFocus,setTestsFocus]=useState(null);
  const [pendingDeparts,setPendingDeparts]=useState({}); // v312 // v310 : PJ à ouvrir dans Tests depuis sa fiche
  // v407 : sous-page d'Achats / Appro pilotée par le menu de gauche (même clé que la page)
  const [achTab,setAchTab]=useState(()=>{try{return localStorage.getItem("enogia_achats_tab")||"projets";}catch(e){return "projets";}});
  const [turbTab,setTurbTab]=useState(()=>{const s0=urlSub("turbines","");if(s0)return s0;try{const v=localStorage.getItem("enogia_turbines_tab");return v==="orc"?"orc":"prod";}catch(e){return "prod";}});
  const lastPlanRef=useRef("table");/* v305 */if(PLANNING_VIEWS.includes(view))lastPlanRef.current=view;
  const firstPlanView=()=>["table","gantt","calendar","changes"].find(planViewOk)||"home";
  const turbEdit=accMe?atLeast(accMe["turbines."+turbTab]||"n","w"):canProdTurbL; // v308 : modifier la sous-page affichée
  const testsAllowed=["semaine","testers","catalog","checklists"].filter(id=>subOk("tests."+id)&&(id==="semaine"||id==="testers"||testsAdmin));
  const turbAllowed=["prod","orc"].filter(id=>subOk("turbines."+id));
  const MGR_SUB={fiche:"projets.fiche",livrables:"projets.livrables",serie:"projets.serie",sn:"projets.sn",orc:"projets.serie",derives:"pilotage.kpi",retards:"pilotage.retards",retardsKpi:"pilotage.retards"};
  const mgrHidden=accMe?Object.keys(MGR_SUB).filter(t=>!subOk(MGR_SUB[t])):[];
  const goMgr=t=>()=>{setManagerTab(t);setView("manager");};
  const mgrOn=tabs=>view==="manager"&&tabs.includes(managerTab);
  // v315 : S/N prévus d'après l'ordo (serialNumbers.js) — affichés partout tant qu'ils ne sont pas fixés
  const snPlan=useMemo(()=>planSerials(dataWithOverrides,r=>getPjMeta(r.pj,r)),[dataWithOverrides,pjOverridesState]); // eslint-disable-line react-hooks/exhaustive-deps -- relu quand les fiches changent
  registerSerialPlan(snPlan);
  // v315 (revue, point 6 « une seule boîte de réception ») : demandes à valider de la page « À traiter » (selon les droits)
  const prodModel=useProdModel(!!(canProdTurb&&prodDoc)); // v324
  // v317 : PJ dont je suis chef (aussi pour la page Commentaires : un CdP ne voit que ses PJ)
  const myPjSet=useMemo(()=>{
    if(!currentUser)return new Set();
    const email=currentUser.email||"",pr=profileOf(profiles,email),low=s=>String(s||"").toLowerCase().trim();
    const mine=new Set(pr?pjsOfProfile(pr,dataWithOverrides):[]),nm=low((pr&&pr.name)||authorName);
    if(nm)dataWithOverrides.forEach(x=>{const m=getPjMeta(x.pj,x);if([...chefsOf(m),...orcChefsOf(m)].some(c=>low(c)===nm))mine.add(x.pj);});
    return mine;
  },[currentUser,profiles,dataWithOverrides,authorName]);
  const myPjList=useMemo(()=>[...myPjSet],[myPjSet]);
  // v440 : demandes ouvertes qu'on me fait (nombre écrit dans le menu) ; nom affiché d'une adresse
  dataShownRef.current=dataWithOverrides; // v460 : état affiché d'un PJ, pour l'annulation d'un changement d'état
  setPjEtats(dataWithOverrides); // v449 : avant le rendu des pages (les plaques lisent l'état au moment où elles se dessinent)
  const demNameOf=useCallback(e=>((peopleAll||[]).find(o=>o.email===e)||{}).name||e,[peopleAll]);
  const myPole=currentUser?profileOf(profiles,currentUser.email).pole:"";
  const demInbox=useMemo(()=>currentUser?demandesFor({comments,rai:machinesDoc&&machinesDoc.rai,me:currentUser.email,myName:authorName,pole:myPole}).inbox.filter(x=>!isClosedAsk(x)):[],[comments,machinesDoc,currentUser,authorName,myPole]);
  const demN=demInbox.length,demLate=demInbox.filter(x=>x.due&&x.due<new Date().toLocaleDateString("sv-SE")).length; // v736 : une demande en retard met le nombre du menu en rouge
  const seeAllComments=pinOk||isOwner||(!!currentUser&&profileOf(profiles,currentUser.email).role==="direction");
  // v326 : SAV / MES — niveau sur la page (avant l'activation des accès : rôle « SAV / MES » = Modifier ; direction, admins et chefs de projet = Lecture)
  const myProfRole=currentUser?(profileOf(profiles,currentUser.email).role||""):"";
  const savLvl=isOwner?"a":accMe?(accMe.sav||"n"):myProfRole==="sav"?"w":(pinOk||myProfRole==="direction"||myProfRole==="cdp"||myPjSet.size>0)?"r":"n";
  const canSav=savLvl!=="n",savEdit=savLvl==="w"||savLvl==="a",savCost=savEdit||isOwner||myProfRole==="direction";
  // v338 (demandé : « pourquoi de la latence quand je clique sur Turbines ? ») : le code des pages lourdes (Turbines, Tests, SAV, Gantt,
  // Calendrier) n'est téléchargé qu'au premier clic ; on le précharge 2 s après la connexion, quand le navigateur est inactif.
  useEffect(()=>{if(!loggedIn)return undefined;let id=0;const t=setTimeout(()=>{const run=()=>{try{
    if(canProdTurb)import("./components/TurbinesHub");if(canSeeTests)import("./components/TestsTab");if(canSav)import("./components/SavPage");
    import("./components/GanttView");import("./components/CalendarView");import("./components/ManagerPanel");import("./components/RowDetail");import("./components/InboxPage");}catch(e){}};
    id=window.requestIdleCallback?window.requestIdleCallback(run,{timeout:4000}):setTimeout(run,0);},2000);
    return()=>{clearTimeout(t);if(window.cancelIdleCallback&&id)window.cancelIdleCallback(id);};},[loggedIn,canProdTurb,canSeeTests,canSav]);
  const savAllowed=["tickets","inters","planning","dispo","parc","kpi","competences"].filter(s=>(s==="competences"?(accMe?subOk("sav.competences"):(savEdit||myProfRole==="sav")):subOk("sav."+s))&&(s!=="dispo"||savLvl==="w"||savLvl==="a"));
  // v405 : compétences SAV — équipe SAV (sa propre fiche) ; le responsable (Admin sur SAV) et le propriétaire gèrent toute l'équipe
  const skillPeople=useMemo(()=>Object.values((profiles&&profiles.byEmail)||{}).filter(p=>p&&!p.removed&&p.email).map(p=>({email:p.email,name:p.name||""})),[profiles]);
  const savTeam=useMemo(()=>Object.values((profiles&&profiles.byEmail)||{}).filter(p=>p&&!p.removed&&p.role==="sav").map(p=>p.name||String(p.email||"").split("@")[0]).filter(Boolean).sort(),[profiles]);
  // v342 (audit Web Interface Guidelines, lot 6) : page, sous-page et fiche ouverte dans l'adresse ; Précédent / Suivant du navigateur
  const urlSubs={manager:[managerTab,setManagerTab],tests:[testsSub,setTestsSub],turbines:[turbTab,setTurbTab],achats:[achTab,setAchTab],sav:[savSub,setSavSub],access:[accSub,setAccSub],prodatelier:[prodSub,setProdSub],onboarding:[onbSub,setOnbSub]};
  const curSub=urlSubs[view]?urlSubs[view][0]:"";
  const urlReady=useRef(false);
  useEffect(()=>{writeUrlState({p:view,s:curSub,pj:calSel||""},urlReady.current);urlReady.current=true;},[view,curSub,calSel]);
  const urlSubsRef=useRef(urlSubs);urlSubsRef.current=urlSubs;
  useEffect(()=>{const h=()=>{menuNavRef.current=true;const u=readUrlState();if(u.p&&URL_VIEWS.includes(u.p))setView(u.p);const sub=urlSubsRef.current[u.p];if(u.s&&sub)sub[1](u.s);setCalSel(u.pj||null);};window.addEventListener("popstate",h);return()=>window.removeEventListener("popstate",h);},[]);
  // v444 : mesure de l'usage — poste et page (et sous-page), sans nom
  useEffect(()=>{if(currentUser&&view)logUsage(profileOf(profiles,currentUser.email).role,view+(curSub?"."+curSub:""));},[currentUser,profiles,view,curSub]);
  const [raiPj,setRaiPj]=useState(null); // v520 : RAI ouverte en fenêtre
  const openRai=(pj,room)=>{if(pj)setRaiPj({pj,room});}; // v518 : page ouverte en pop-up depuis le Passport
  const openSav=(sub,pj)=>{setSavSub(sub||"tickets");setSavFocus(pj||null);setCalSel(null);setView("sav");};
  // v542 : CoTech — mes actions qui clochent (en retard, sans date, pas à jour depuis 10 j ; toutes les ouvertes 3 jours avant la séance), sujets à valider
  const cotechOk=accMe?accAt("cotech","r"):true, cotechRO=accMe?!isOwner&&!accAt("cotech","w"):false; // v616 : CoTech dans Accès par page
  const [cotechDoc]=useCotech(!!currentUser&&cotechOk);
  // v557 : retours sur les pages (ampoule) ; le propriétaire lit la liste (cloche, Manager › Réglages › Retours)
  const [retoursDoc,saveRetour]=useRetours(!!currentUser&&isOwner);
  const retoursOpen=useMemo(()=>Object.values((retoursDoc&&retoursDoc.items)||{}).filter(r=>r&&r.id&&!r.done).sort((a,b)=>String(b.at).localeCompare(String(a.at))),[retoursDoc]);
  const sendRetour=useCallback(r=>{const em=String((currentUser&&currentUser.email)||"").toLowerCase(),at=new Date().toISOString();
    return saveRetour({...r,id:"r_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),by:em,byName:authorName,role:(profileOf(profiles,em)||{}).role||"",at,done:false});},[saveRetour,currentUser,authorName,profiles]);
  const cotechAl=useMemo(()=>{const pr=profileOf(profiles,(currentUser&&currentUser.email)||"")||{};return currentUser&&cotechDoc?cotechAlerts(cotechDoc,currentUser.email,new Date().toLocaleDateString("sv-SE"),isOwner||pr.cotech==="v"):null;},[cotechDoc,currentUser,profiles,isOwner]);
  const cotechN=cotechAl?cotechAl.actions.length+cotechAl.toValidate.length:0;
  const inboxActions=useMemo(()=>{
    const out=[],todayK=new Date().toISOString().slice(0,10),fr=s=>s?String(s).slice(0,10).split("-").reverse().join("/"):"";
    if(canEditMeta&&savePjMetaOverride){const due=serialsDue(snPlan);if(due.length)out.push({id:"sn",n:due.length,primary:true,title:due.length+" machine"+(due.length>1?"s arrivées":" arrivée")+" sans S/N",detail:"S/N prévus d'après l'ordo (année d'arrivée · n° dans l'année · gamme) ; une fois attribués, ils ne bougent plus",
      items:due.map(x=>({pj:x.pj,text:x.missingCode?"gamme sans code : à saisir":x.sn,...(x.missingCode?{}:{label:"S/N prévu",mono:true,yes:{label:"Confirmer",title:"Garder "+x.sn+" comme S/N de "+x.pj,onClick:()=>savePjMetaOverride(x.pj,{numSerie:x.sn})}})})),cta:{label:"Attribuer les S/N",onClick:()=>assignSerialsFlow(due,savePjMetaOverride).then(n=>{if(n)notify(n+" S/N attribué"+(n>1?"s":"")+".","ok");})}});}
    const pend=Object.keys(pendingDeparts||{});
    if(isOwner&&pend.length)out.push({id:"dep",n:pend.length,tone:"warn",title:pend.length+" départ"+(pend.length>1?"s changés":" changé")+" hors planificateur",detail:"Ils seront repris dans le plan à l'ouverture du planificateur.",items:pend.map(pj=>({pj,text:fr(pendingDeparts[pj].date)+(pendingDeparts[pj].by?" · "+pendingDeparts[pj].by:"")})),cta:{label:"Ouvrir le planificateur",onClick:()=>setView("planner")}});
    // v326 : demandes d'intervention des chefs de projet (équipe SAV) ; réponses reçues ces 7 derniers jours (demandeur)
    {const items=Object.entries((demDoc&&demDoc.items)||{});
      if(savEdit){const pend=items.filter(([,d])=>d&&d.st==="attente");if(pend.length)out.push({id:"savdem",n:pend.length,tone:"warn",title:pend.length+" demande"+(pend.length>1?"s":"")+" d'intervention SAV à valider",detail:"Des chefs de projet demandent un jour d'intervention.",items:pend.map(([,d])=>({pj:d.pj,text:(d.by||"")+" · "+fr(d.date)})),cta:{label:"Ouvrir le planning SAV",onClick:()=>openSav("planning")}});}
      const me=String((currentUser&&currentUser.email)||"").toLowerCase(),since=new Date(Date.now()-7*864e5).toISOString();
      const ans=items.filter(([,d])=>d&&d.byEmail&&d.byEmail.toLowerCase()===me&&d.st!=="attente"&&String(d.answeredAt||"")>since);
      if(ans.length)out.push({id:"savrep",n:ans.length,tone:"warn",title:ans.length+" réponse"+(ans.length>1?"s":"")+" à vos demandes d'intervention SAV",detail:ans.map(([,d])=>d.pj+" : "+(d.st==="ok"?"acceptée":"refusée")+(d.note?" (« "+d.note+" »)":"")).join(" · "),cta:{label:"Voir mes demandes",onClick:()=>openSav("planning")}});}
    if(canAchats&&achatsDoc&&achatsDoc.po){const late=Object.values(achatsDoc.po).filter(p=>p&&!p.annule&&p.statut!=="livre"&&p.dateLivraison&&String(p.dateLivraison).slice(0,10)<todayK);
      if(late.length){const ls=[...late].sort((a,b)=>String(a.dateLivraison).localeCompare(String(b.dateLivraison))); /* v782 : l'essentiel sur la ligne, une commande par ligne au dépliage, dates en mots */
        out.push({id:"po",n:late.length,tone:"warn",late:true,title:late.length+" commande"+(late.length>1?"s":"")+" (PO) en retard de livraison",detail:(late.length>1?"la plus ancienne était prévue le ":"prévue le ")+dateWords(String(ls[0].dateLivraison).slice(0,10)),lines:ls.slice(0,12).map(p=>({k:p.numero||"PO",t:"prévue le "+dateWords(String(p.dateLivraison).slice(0,10))})),cta:{label:"Ouvrir Achats / Appro",onClick:()=>setView("achats")}});}}
    if(canProdTurb&&prodDoc&&subOk("turbines.orc")&&prodModel){try{const lateN=prodModel.buildNeeds(prodDoc,dataWithOverrides,x=>getPjMeta(x.pj,x)).needs.filter(n=>n.late&&n.statut!=="hypo"); /* v383 : pas d'alerte pour une demande SAV hypothétique */
      if(lateN.length)out.push({id:"turb",n:lateN.length,tone:"warn",title:lateN.length+" besoin"+(lateN.length>1?"s":"")+" turbine en retard",detail:"La turbine sera disponible après la date du besoin.",items:lateN.filter(n=>n.pj).map(n=>({pj:n.pj,text:"besoin le "+fr(n.date)})),cta:{label:"Ouvrir Turbines › Besoins",onClick:()=>{setTurbTab("orc");setView("turbines");}}});}catch(e){console.warn(e);}}
    // v441 : demandes dont l'échéance est dépassée (relance)
    if(cotechAl&&cotechAl.actions.length)out.push({id:"cotech",n:cotechAl.actions.length,tone:"warn",title:cotechAl.actions.length+" action"+(cotechAl.actions.length>1?"s":"")+" CoTech à mettre à jour",detail:cotechAl.beforeSession?"La séance N°"+cotechAl.beforeSession.n+" approche : mettez à jour statut, date et commentaire.":"En retard, sans date ou pas mise à jour depuis 10 jours.",items:cotechAl.actions.map(a=>({text:a.ref+" · "+a.t+(a.due?" · pour le "+fr(a.due):" · sans date")})),cta:{label:"Ouvrir la CoTech",onClick:()=>setView("cotech")}});
    if(isOwner&&retoursOpen.length)out.push({id:"retours",n:retoursOpen.length,tone:"warn",title:retoursOpen.length+" retour"+(retoursOpen.length>1?"s":"")+" sur les pages à lire",detail:"Envoyés avec l'ampoule en bas à droite des pages.",items:retoursOpen.slice(0,6).map(r=>({text:({ko:"Ça ne va pas",bug:"Bug",idee:"Idée"}[r.type]||"Retour")+" · "+(r.pageT||r.page||"")+" · "+r.t})),cta:{label:"Lire les retours",onClick:()=>{setManagerTab("retours");setView("manager");}}}); // v557
    if(cotechAl&&cotechAl.toValidate.length)out.push({id:"cotechval",n:cotechAl.toValidate.length,tone:"warn",title:cotechAl.toValidate.length+" sujet"+(cotechAl.toValidate.length>1?"s":"")+" CoTech à valider",detail:"Valider, prioriser et placer sur une séance.",items:cotechAl.toValidate.map(t=>({text:t.t+" · "+t.byName})),cta:{label:"Ouvrir la CoTech",onClick:()=>setView("cotech")}});
    {const lateD=demInbox.filter(x=>x.due&&x.due<new Date().toLocaleDateString("sv-SE"));if(lateD.length)out.push({id:"demlate",n:lateD.length,tone:"warn",late:true,title:lateD.length+" demande"+(lateD.length>1?"s":"")+" en retard",detail:"L'échéance est dépassée : à faire, ou à refuser en donnant la raison.",items:lateD.map(x=>({pj:x.pj,text:x.text+" · pour le "+fr(x.due)})),cta:{label:"Ouvrir les demandes",onClick:()=>setView("demandes")}});}
    // v520 (« je devrais avoir des notifications pour me rappeler de prendre des photos à certaines étapes : arrivée machine, montage méca ou élec ») :
    // machine arrivée ou à l'étape méca / élec / tests / packaging sans ses photos attendues — pour le propriétaire, les admins, le chef d'atelier et le CdP du PJ
    if(machinesDoc){const role=(profileOf(profiles,(currentUser&&currentUser.email)||"")||{}).role,all=isOwner||canEditMeta||role==="atelier",ph=machinesDoc.photos||{};
      const STEP_OF={MONTAGE:"meca",ELEC:"elec",TESTS:"tests",PACKAGING:"pack"},lab=Object.fromEntries(PHOTO_STEPS.map(x=>[x.id,x]));
      const items=[];dataWithOverrides.forEach(r=>{if(!r||!r.pj||r.etat==="SHIPPED"||r.etat==="SLOT_LIBRE"||(!all&&!myPjSet.has(r.pj)))return;const L=ph[r.pj]||[];
        const steps=[...(r.arrivee&&String(r.arrivee).slice(0,10)<=todayK?["recep"]:[]),...(STEP_OF[r.etat]?[STEP_OF[r.etat]]:[])];
        steps.forEach(st=>{const p=photoProgress(L,st);if(p.expected&&p.done<p.expected){const miss=lab[st].shots.filter(sh=>!L.some(x=>x.step===st&&x.shot===sh));
          items.push({pj:r.pj,text:lab[st].label+" : "+p.done+" / "+p.expected+" photos · manque "+miss.slice(0,2).join(", ")+(miss.length>2?"…":""),yes:{label:"Photos",title:"Prendre les photos de "+r.pj,onClick:()=>openRai(r.pj,"photos")}});}});});
      if(items.length)out.push({id:"photos",n:items.length,tone:"warn",title:items.length+" étape"+(items.length>1?"s":"")+" sans toutes ses photos",detail:"À l'arrivée du skid, au banc de test et au départ : l'album de la machine (les photos du montage se prennent dans la RAI).",items});}
    return out;
  },[snPlan,canEditMeta,pendingDeparts,isOwner,canAchats,achatsDoc,canProdTurb,prodDoc,dataWithOverrides,accMe,prodModel,demDoc,savEdit,currentUser,demInbox,machinesDoc,myPjSet,profiles,cotechAl,retoursOpen]); // eslint-disable-line react-hooks/exhaustive-deps -- les autres valeurs lues découlent de celles listées
  const NAV_TREE=[
    {g:"",items:[{id:"home",l:"Accueil",icon:"home",on:view==="home",go:()=>setView("home")}]}, // v417 : l'accueil hors des rubriques
    {g:"Opérations",items:[
      ...(planOk?[{id:"planning",l:"Planning",icon:"navPlanning",on:PLANNING_VIEWS.includes(view),go:()=>setView(firstPlanView()),badge:unseenChanges.length,
        subs:[["table","Liste"],["gantt","Gantt"],["calendar","Calendrier"],...(isOwner?[["planner","Planificateur"]]:[]),["changes","Modifications"]].filter(([id])=>planViewOk(id)).map(([id,l])=>({id,l,on:view===id,go:()=>setView(id)}))}]:[]),
      ...(canSeeTests?[{id:"tests",l:"Tests",icon:"navTests",on:view==="tests",go:()=>{setTestsSub(testsAllowed[0]||"semaine");setView("tests");},
        subs:[["semaine","Par semaine"],["testers","Par testeur"],["catalog","Catalogue"],["checklists","Checklists"]].filter(([id])=>testsAllowed.includes(id)).map(([id,l])=>({id,l,on:view==="tests"&&testsSub===id,go:()=>{setTestsSub(id);setView("tests");}}))}]:[]),
      ...(canProdAt?[{id:"prodatelier",l:"Production ORC",icon:"factory",on:view==="prodatelier",go:()=>setView("prodatelier"),
        subs:ORC_SUBS.filter(([id])=>id==="reglages"?isOwner:subOk("prodorc."+id)).map(([id,l])=>({id,l,on:view==="prodatelier"&&prodSub===id,go:()=>{setProdSub(id);setView("prodatelier");}}))}]:[]), // v544 : page du kit Production
      ...(canProdTurb?[{id:"turbines",l:"Turbines",icon:"navTurbines",on:view==="turbines",go:()=>{setTurbTab(turbAllowed[0]||"prod");setView("turbines");},
        subs:[["prod","Production"],["orc","Besoins Prod et SAV"]].filter(([id])=>turbAllowed.includes(id)).map(([id,l])=>({id,l,on:view==="turbines"&&turbTab===id,go:()=>{setTurbTab(id);setView("turbines");}}))}]:[]),
      ...(canAchats?[{id:"achats",l:"Achats / Appro",icon:"navAchats",on:view==="achats",go:()=>{setAchTab("projets");setView("achats");},
        subs:[["projets","Projets"],["synthese","Synthèse Appro"],["transport","Transport"],["po","PO"],["fournisseurs","Fournisseurs"],["articles","Articles"],["nomenclatures","Nomenclatures"],["configuration","Configuration"],["reglages","Réglages"]].filter(([id])=>id==="reglages"?(achEdit||isOwner):subOk("achats."+id)).map(([id,l])=>({id,l,on:view==="achats"&&achTab===id,go:()=>{setAchTab(id);setView("achats");}}))}]:[]),
      ...(canSav&&savAllowed.length?[{id:"sav",l:"SAV / MES",icon:"navSav",on:view==="sav",go:()=>openSav(savAllowed[0]),
        subs:[["tickets","Tickets"],["inters","Interventions"],["planning","Planning des équipes"],["dispo","Disponibilités"],["parc","Parc"],["kpi","KPI"],["competences","Compétences"]].filter(([id])=>savAllowed.includes(id)).map(([id,l])=>({id,l,on:view==="sav"&&savSub===id,go:()=>openSav(id)}))}]:[]),
      ...(comOk?[{id:"comments",l:"Commentaires",icon:"comments",on:view==="comments",go:()=>setView("comments")},{id:"demandes",l:"Demandes",badge:demN,late:demLate>0,icon:"navDemandes",on:view==="demandes",go:()=>setView("demandes")}]:[])]}, // v316 : Commentaires dans Opérations
    {g:"Pilotage",items:[ // v476 : rubrique « Gestion » renommée « Pilotage »
      ...(projOk?[{id:"projets",l:"Projets",icon:"navProjets",on:mgrOn(["fiche","livrables","sn"]),go:goMgr("fiche"),
        subs:[["fiche","Fiches projet"],["livrables","Livrables produit"],["sn","S/N et états"]].filter(([id])=>!mgrHidden.includes(id==="sn"?"serie":id)).map(([id,l])=>({id,l,on:mgrOn([id]),go:goMgr(id)}))}]:[]), // v529 : Projets = fiches projet + livrables produit
      // v472 : « Passeport ORC » (ex-Machines ORC, sous-page de Projets) : entrée à part de la rubrique Gestion ; mêmes droits (sous-page « serie »)
      ...(projOk&&!mgrHidden.includes("serie")?[{id:"passport",l:"Passeport ORC",icon:"passport",on:mgrOn(["serie","orc"]),go:goMgr("serie")}]:[]),
      ...(canCash?[{id:"cashin",l:"Finance",icon:"euro",on:view==="cashin",go:()=>{setCashSub("table");setView("cashin");}}]:[]),
      ...(cotechOk?[{id:"cotech",l:"CoTech",badge:cotechN,icon:"wrench",on:view==="cotech",go:()=>setView("cotech")}]:[]), // v542 ; v616 : selon Accès par page : CoTech (nombre = mes actions à mettre à jour + sujets à valider)
      ...(pilOk?[{id:"pilotage",l:"KPI",icon:"navPilotage",on:mgrOn(["derives","retards","retardsKpi"]),go:goMgr((isOwner||accMe)&&!mgrHidden.includes("derives")?"derives":"retards"),
        subs:[...(isOwner||accMe?[["derives","KPI"]]:[]),["retards","Retards"]].filter(([id])=>!mgrHidden.includes(id)).map(([id,l])=>({id,l,on:mgrOn(id==="retards"?["retards","retardsKpi"]:[id]),go:goMgr(id)}))}]:[])]},
    {g:"Administration",items:[
      // v637 : Onboarding RH (page du kit du responsable RH) — propriétaire et liste « access »
      ...(canOnb?[{id:"onboarding",l:"Onboarding RH",icon:"users",on:view==="onboarding",go:()=>setView("onboarding"),
        subs:[["arrivees","Arrivées"],["parcours","Parcours"],["orga","Organigramme"],["reglages","Réglages"]].filter(([id])=>isOwner||onbList||accAt("onboarding."+id,"r")).map(([id,l])=>({id,l,on:view==="onboarding"&&onbSub===id,go:()=>{setOnbSub(id);setView("onboarding");}}))}]:[]),
      // v320 (demandé : « lier Accès et Personnes et site, Nouveautés seulement dans les réglages ») : Personnes et accès + Réglages du site
      ...(isOwner?[{id:"people",l:"Personnes et accès",icon:"navAcces",on:mgrOn(["personnes"])||view==="access",go:goMgr("personnes"),
        subs:[{id:"personnes",l:"Personnes",on:mgrOn(["personnes"]),go:goMgr("personnes")},{id:"roles",l:"Rôles",on:view==="access"&&accSub==="roles",go:()=>{setAccSub("roles");setView("access");}},{id:"acces",l:"Accès par page",on:view==="access"&&accSub==="acces",go:()=>{setAccSub("acces");setView("access");}},{id:"qui",l:"Qui a quoi",on:view==="access"&&accSub==="qui",go:()=>{setAccSub("qui");setView("access");}} /* v708 (audit R4) */]},
        ]:[]),
      // v339 : Réglages = Nouveautés, Fermetures de l'atelier (ex-Calendrier de production), Version ; les admins n'y voient que les fermetures
      ...(isOwner||(accMe?accAt("calprod","w"):calOk)?[{id:"site",l:"Réglages",icon:"navReglages",on:mgrOn(["nouveautes","acces","vacances","production"]),go:goMgr(isOwner?"nouveautes":"vacances"),
        subs:[...(isOwner?[{id:"nouveautes",l:"Nouveautés",on:mgrOn(["nouveautes"]),go:goMgr("nouveautes")}]:[]),{id:"vacances",l:"Fermetures de l'atelier",on:mgrOn(["vacances","production"]),go:goMgr("vacances")},...(isOwner?[{id:"acces",l:"Version et usage",on:mgrOn(["acces"]),go:goMgr("acces")}]:[])]}]:[])]},
  ].filter(g=>g.items.length);
  const activeGrp=(NAV_TREE.find(g=>g.items.some(it=>it.on))||{}).g||"";
  useEffect(()=>{if(activeGrp&&grpClosed.has(activeGrp)){setGrpAnim(a=>({...a,[activeGrp]:(a[activeGrp]||0)+1}));setGrpClosed(s0=>{const n=new Set(s0);n.delete(activeGrp);return n;});}},[activeGrp]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand la rubrique active change, pas à chaque ouverture ou fermeture

  // v159 : menu principal libellé (réductible, mémorisé) + recherche « Aller à… » (Ctrl K) sur toutes les pages
  // v191 (demandé : « l'onglet à gauche doit se masquer automatiquement ») : menu réduit par défaut, il s'ouvre par-dessus la page au survol
  // (ou au clavier) et se referme en sortant ; le bouton du bas l'épingle ouvert (enogia_nav_pin).
  // v195 (demandé : « garder la mini-barre en auto ; la flèche du bas ouvre la barre en entier ») : plus d'ouverture au survol.
  // La flèche ouvre le menu complet par-dessus la page ; il se replie seul quand on choisit une page ou quand la souris le quitte.
  const [navPeek,setNavPeek]=useState(false),navPeekT=useRef(0);
  const [phoneMenu,setPhoneMenu]=useState(false); // v836 : feuille « Plus » du téléphone (aussi ouverte par ☰)
  const isPhoneW=()=>{try{return window.matchMedia("(max-width: 700px)").matches;}catch(e){return false;}};
  // v204 : plan de l'onglet Planificateur (planning/plan, préfixe beta_ en bêta), lu seulement quand l'onglet est ouvert par le propriétaire
  const [planDoc,setPlanDoc]=useState(null),[planLoaded,setPlanLoaded]=useState(false);
  // v219 : le plan est aussi lu dans le Manager (charge des KPI d'après le planificateur)
  useEffect(()=>{if(!currentUser||!((isOwner&&view==="planner")||(pinOk&&(view==="manager"||view==="home"))||view==="tests"))return undefined; // v338 : aussi Tests (banc 1 / 2 de chaque machine) // v229 : aussi l'accueil (charge atelier d'après le planificateur)
  return listenPlan(d=>{setPlanDoc(d);setPlanLoaded(true);});},[currentUser,isOwner,pinOk,view]);
  useEffect(()=>{if(view==="planner"&&currentUser&&!isOwner)setView("table");},[view,currentUser,isOwner]);
  const testBenches=useMemo(()=>{const m={};((planDoc&&planDoc.pjs)||[]).forEach(p=>{if(p&&p.pj)m[p.pj]=p.steps&&p.steps.tests&&Number(p.steps.tests.banc)===2?2:1;});return m;},[planDoc]); // v338 (D10) : banc de chaque machine
  // v699 : une sous-page d'Achats ou de Production ORC fermée par Accès par page → la première permise (adresse ou choix mémorisé)
  useEffect(()=>{if(!accMe)return;const ach=["projets","synthese","transport","po","fournisseurs","articles","nomenclatures","configuration"];if(view==="achats"&&achTab!=="reglages"&&!subOk("achats."+achTab)){const t=ach.find(id=>subOk("achats."+id));if(t)setAchTab(t);}if(view==="prodatelier"&&prodSub!=="reglages"&&!subOk("prodorc."+prodSub)){const t=ORC_SUBS.map(x=>x[0]).find(id=>id!=="reglages"&&subOk("prodorc."+id));if(t)setProdSub(t);}},[view,achTab,prodSub,accMe]); // eslint-disable-line react-hooks/exhaustive-deps -- subOk et les listes d'onglets découlent de accMe (listé)
  useEffect(()=>{if(!currentUser)return;if(PLANNING_VIEWS.includes(view)&&planOk&&!planViewOk(view)){menuNavRef.current=true;setView(firstPlanView());return;}if(view==="manager"&&mgrHidden.includes(managerTab)){const t=["fiche","livrables","serie","derives","retards"].find(x=>!mgrHidden.includes(x));if(t&&mgrOk){setManagerTab(t);return;}}if(view==="tests"&&testsAllowed.length&&!testsAllowed.includes(testsSub))setTestsSub(testsAllowed[0]);if(view==="turbines"&&turbAllowed.length&&!turbAllowed.includes(turbTab))setTurbTab(turbAllowed[0]);if((view==="access"&&!isOwner)||(PLANNING_VIEWS.includes(view)&&!planOk)||(view==="comments"&&!comOk)||(view==="manager"&&!mgrOk)||(view==="cashin"&&!canCash)||(view==="turbines"&&prodDoc!==null&&!canProdTurb)||(view==="achats"&&achatsDoc!==null&&!canAchats)||(view==="onboarding"&&onbDoc!==null&&!canOnb)){menuNavRef.current=true;setView("home");}},[view,currentUser,canCash,isOwner,prodDoc,canProdTurb,achatsDoc,canAchats,planOk,comOk,mgrOk,onbDoc,canOnb]); // eslint-disable-line react-hooks/exhaustive-deps -- PLANNING_VIEWS est fixe
  const [cashFocusApp,setCashFocusApp]=useState(null); // v217 : PJ à afficher dans la page Cash in (depuis une fiche projet)
  // v231 (demandé : « toute machine déjà expédiée a déjà effectué ses tests ») : à l'affichage, une machine expédiée a ses tests
  // validés (forced.auto, « Machine expédiée ») ; rien n'est écrit en base (retiré par saveTests).
  // v254 (demandé : « quand mon projet, en tant que chef de projet, subit une modification, je devrais avoir une notification sur la cloche ») :
  // PJ dont je suis chef (rôle « chef de projet » de Personnes et rôles, ou mon nom en chef / chef ORC) touchés par une publication du
  // planning depuis mon dernier « Vu » (par défaut : 14 derniers jours). Comptés dans la pastille ; « Vu » les retire (mémorisé sur ce poste).
  const chgSeenKey="enogia_mypjchg_seen_"+String((currentUser&&currentUser.email)||"").toLowerCase();
  const [chgSeen,setChgSeen]=useState(()=>{try{return localStorage.getItem(chgSeenKey)||"";}catch(e){return "";}});
  useEffect(()=>{try{setChgSeen(localStorage.getItem(chgSeenKey)||"");}catch(e){}},[chgSeenKey]);
  const myPjChanges=useMemo(()=>{
    if(!currentUser||!Array.isArray(changeLog)||!changeLog.length)return [];
    const mine=myPjSet;
    if(!mine.size)return [];
    const since=chgSeen||new Date(Date.now()-14*864e5).toISOString(),out=[];
    changeLog.forEach(e=>{if(!e||!e.at||e.at<=since)return;(e.pjs||[]).forEach(p=>{if(mine.has(p.pj)&&!out.some(o=>o.pj===p.pj))out.push({pj:p.pj,at:e.at,isNew:!!p.isNew,delta:p.departDelta||0,nom:p.nomProjet||""});});});
    return out;
  },[currentUser,changeLog,myPjSet,chgSeen]);
  const seePjChanges=()=>{const v=new Date().toISOString();setChgSeen(v);try{localStorage.setItem(chgSeenKey,v);}catch(e){}};
  const testsView=useMemo(()=>{const plans={...((testsDoc&&testsDoc.plans)||{})};(dataWithOverrides||[]).forEach(r=>{if(!r||r.etat!=="SHIPPED")return;const p=plans[r.pj]||{};if(p.forced&&p.forced.at)return;plans[r.pj]={...p,forced:{at:String(r.depart||r.testsFin||r.tests||new Date().toISOString()).slice(0,10),by:"Machine expédiée",auto:true}};});return{...testsDoc,plans};},[testsDoc,dataWithOverrides]);
  // v312 (demandé : « changer les dates de départ directement sur Liste, Gantt ou Calendrier ; accès aux admins ») : admins du planning (pinOk)
  const onSetDepart=pinOk?(async(pj,iso)=>{try{await setDepartDate(pj,iso,authorName);notify("Départ de "+pj+" : "+iso.split("-").reverse().join("/")+". Il sera repris dans le planificateur.","ok");}catch(e){notify("Départ non enregistré : "+e.message);}}):null;
  // v423 : avancement global de chaque machine (KOM 5, Design 20, Achats 20, Fabrication 25, FAT 10, Livraison 15, MES 5)
  const advance=useMemo(()=>{const cat=catalogOf(testsView||{}),map={},rows=[],ach={},t0=new Date().toISOString().slice(0,10);
    (dataWithOverrides||[]).forEach(r=>{if(!r||!r.pj||r.etat==="SLOT_LIBRE"||/X{2,}/i.test(r.pj))return;const m=getPjMeta(r.pj,r)||{};
      let testsPct=null;try{const q=progressOf(planOf(testsView||{},r.pj),cat,activeSections(presenceKind(r.clientPresence||null)));if(q.total)testsPct=q.done/q.total;}catch(e){}
      let achatsPct=null;try{const a=achatsDoc&&piecesArrived(achatsDoc,r.pj,t0);if(a&&a.t)achatsPct=a.pct;}catch(e){}
      const v=orcAdvance(r,m,{today:t0,testsPct,achatsPct,mesDone:mesDoneOf(savDoc,r.pj,t0)});map[r.pj]=v;
      try{const k=achatsDoc&&achatsRisk(achatsDoc,r,t0);if(k)ach[r.pj]=k;}catch(e){}
      rows.push({pj:r.pj,nom:m.nomProjet&&m.nomProjet!=="—"?m.nomProjet:"",etat:(ETAT_META[r.etat]||{}).label||r.etat||"",...v});});
    rows.sort((a,b)=>a.pj.localeCompare(b.pj,"fr",{numeric:true}));return {map,rows,ach};},[dataWithOverrides,testsView,achatsDoc,savDoc]);
  // v573 (revue) : openPop est déclaré après les retours anticipés (écran de bienvenue) — le contexte le lit par une référence, jamais une liaison non initialisée
  const openPopRef=useRef(null);
  const pjCtxTests=canSeeTests?testsView:null,pjCtx=useMemo(()=>({noProd:{list:pj=>(productionExclusions&&productionExclusions[pj])||[],set:(pj,d,on)=>setProductionExclusionDays({[pj]:[d]},on)},myRole:(profileOf(profiles,currentUser&&currentUser.email)||{}).role||"",isOwnerMe:!!isOwner,setDepart:onSetDepart,testsDoc:pjCtxTests,turbineDoc,prodDoc:canProdTurb&&subOk("turbines.orc")?prodDoc:null,achatsDoc:canAchats?achatsDoc:null,rows:dataWithOverrides,savDoc:canSav?savDoc:null,demDoc:canSav?demDoc:null,SavTab:canSav?SavPjTab:null,openSav,
    testsOk:canSeeTests&&testsAllowed.includes("semaine"),
    openPop:(v,pj,step)=>openPopRef.current&&openPopRef.current(v,pj,step), /* v677 : step = étape de la fiche de tests (debug, sign) */
    openPage:(v,sub)=>{if(v==="rai"){openRai(sub);return;}if(v==="passport"){reopenPass(sub&&sub.pj,sub&&sub.page);setCalSel(null);setManagerTab("serie");setView("manager");return;} /* v844 : passeport d'un PJ sur une page (album depuis la RAI en fenêtre) */ /* v514 : la pastille RAI ouvre la RAI du PJ */if(v==="turbines"&&sub)setTurbTab(sub);if(v==="prodatelier"&&sub)setProdSub(sub); /* v678 : caisses de la fiche de lancement de fab */if(v==="tests"){setTestsSub("semaine");if(sub)setTestsFocus({pj:sub,n:Date.now()});}setCalSel(null);setView(v);}}),[pjCtxTests,turbineDoc,canProdTurb,prodDoc,canAchats,achatsDoc,dataWithOverrides,accMe,canSeeTests,pinOk,authorName,canSav,savDoc,demDoc,profiles,currentUser,isOwner,productionExclusions,setProductionExclusionDays]); // eslint-disable-line react-hooks/exhaustive-deps -- v309 : turbine et achats dans la fiche d'un PJ // v203 : pastilles de la fiche d'un PJ // v196 : entrées du Manager affichées dans ce menu (fournies par ManagerPanel)
  const closePeek=delay=>{clearTimeout(navPeekT.current);navPeekT.current=setTimeout(()=>setNavPeek(false),delay||0);};
  // v306 (maquette v306-navigation, choix « 1 ») : menu masqué comme la barre des tâches Windows — caché, il glisse par-dessus la page
  // quand la souris touche le bord gauche (zone de 8 px), quand on clique ☰ ou avec Ctrl + B ; il se cache 0,35 s après qu'on l'a quitté.
  // « Épingler le menu » le garde ouvert à gauche (enogia_nav_pin2). Plus de barre d'icônes de 64 px.
  const [navPin,setNavPin0]=useState(()=>{try{return localStorage.getItem("enogia_nav_pin2")==="1";}catch(e){return false;}});
  const setNavPin=v=>{setNavPin0(v);try{localStorage.setItem("enogia_nav_pin2",v?"1":"0");}catch(e){}};
  // v508 (demandé : « mode icône ») : menu épinglé en icônes seules (72 px), noms au survol ; enogia_nav_icons
  const navOpen=navPin||navPeek;
  useEffect(()=>{const f=e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==="b"&&loggedIn&&!navPin){e.preventDefault();clearTimeout(navPeekT.current);setNavPeek(v=>!v);}};window.addEventListener("keydown",f);return()=>window.removeEventListener("keydown",f);},[loggedIn,navPin]);
  useEffect(()=>{const f=e=>{if(e.ctrlKey||e.metaKey||e.altKey||!["table","gantt","calendar","changes"].includes(view))return;const t=e.target,tag=t&&t.tagName;if(t&&(t.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(tag)))return;if(document.querySelector('[aria-modal="true"]'))return;const v={"1":"table","2":"gantt","3":"calendar"}[e.key];if(v&&v!==view){e.preventDefault();setView(v);}};window.addEventListener("keydown",f);return()=>window.removeEventListener("keydown",f);},[view]); // v306 : touches 1, 2, 3 = Liste, Gantt, Calendrier
  // v306 : sous-pages d'une entrée dépliées au survol (en plus de celles de la page active)
  // v335 (demandé : « au survol, le menu s'ouvre et se ferme très vite, j'ai du mal à cliquer ») : plus de dépliage au survol (il poussait les
  // entrées sous la souris) ; les sous-pages s'ouvrent au clic sur le chevron (subsOpen), l'entrée active reste dépliée.
  const [subsOpen,setSubsOpen]=useState(()=>new Set()),navHoverT=useRef(0);
  const togSubs=id=>setSubsOpen(s0=>{const n=new Set(s0);if(n.has(id))n.delete(id);else n.add(id);return n;});
  // v686 (demandé : « je n'arrive pas à réduire les pages pour ne plus voir les sous-pages dans le panel à gauche ») : les sous-pages de la page
  // ouverte se replient aussi (chevron cliquable), gardé sur ce poste (enogia_nav_subs_closed)
  const [subsClosed,setSubsClosed0]=useState(()=>{try{return new Set(JSON.parse(localStorage.getItem("enogia_nav_subs_closed")||"[]"));}catch(e){return new Set();}});
  const togSubsClosed=id=>setSubsClosed0(s0=>{const n=new Set(s0);if(n.has(id))n.delete(id);else n.add(id);try{localStorage.setItem("enogia_nav_subs_closed",JSON.stringify([...n]));}catch(e){}return n;});
  // v378 (demandé : « déplier et replier les gros dossiers du panneau de gauche, police plus grosse ; garder le dépliage automatique et smooth,
  // mais pas un truc qui s'ouvre et se ferme au passage de la souris ») : rubriques repliables au clic seulement (gardé sur ce poste) ;
  // la rubrique de la page ouverte se déplie d'elle-même (fondu 180 ms) quand on y arrive.
  const [grpClosed,setGrpClosed0]=useState(()=>{try{return new Set(JSON.parse(localStorage.getItem("enogia_nav_grp_closed")||"[]"));}catch(e){return new Set();}});
  const setGrpClosed=f=>setGrpClosed0(s0=>{const n=f(s0);try{localStorage.setItem("enogia_nav_grp_closed",JSON.stringify([...n]));}catch(e){}return n;});
  const [grpAnim,setGrpAnim]=useState({});
  const togGrp=g=>{setGrpAnim(a=>({...a,[g]:(a[g]||0)+1}));setGrpClosed(s0=>{const n=new Set(s0);if(n.has(g))n.delete(g);else n.add(g);return n;});};
  const navOverlay=!navPin;
  const navCompact=false;
  // v736 (audit du menu, point 3) : quand les rubriques continuent sous le bord, un fondu et « Suite plus bas » le disent
  const navMidRef=useRef(null),[navMore,setNavMore]=useState(false);
  const navMoreUp=useCallback(()=>{const el=navMidRef.current;setNavMore(!!el&&getComputedStyle(el).overflowY!=="visible"&&el.scrollHeight-el.scrollTop-el.clientHeight>4);},[]);
  useEffect(()=>{const el=navMidRef.current;if(!el)return undefined;navMoreUp();if(typeof ResizeObserver==="undefined")return undefined;const ro=new ResizeObserver(navMoreUp);ro.observe(el);[...el.children].forEach(c=>ro.observe(c));return()=>ro.disconnect();},[navMoreUp,grpClosed,subsOpen,subsClosed,view,navOpen]); // v516 (« supprime le menu seulement avec des logos ») : plus de mode icônes seules
  const [navPal,setNavPal]=useState(false);
  // v767 (demandé : « toujours mettre en place un retour en arrière quand il y a passage d'une page à une autre au lieu de refaire tout le
  // chemin avec plusieurs clics ») : une page ouverte depuis une autre (cadran, lien, pastille, fiche…) montre « ← Retour : page d'avant » ;
  // un clic du menu, de la palette, du retour lui-même ou du bouton Précédent du navigateur n'en pose pas ; un retour posé par la page
  // (navBack.at = la page ouverte, ex. Passeport → Turbines) est gardé ; passer d'une vue du Planning à une autre n'en pose pas.
  const menuNavRef=useRef(false),prevViewRef=useRef(view),prevMgrRef=useRef(managerTab);
  const MGR_LABEL={serie:"Passeport ORC",orc:"Passeport ORC",fiche:"Fiches projet",livrables:"Livrables produit",sn:"S/N et états",retards:"Retards"};
  const viewLabel=(v,mt)=>{if(v==="manager")return MGR_LABEL[mt]||"Manager";for(const g of NAV_TREE)for(const it of g.items){if(it.id===v)return it.l;const sb=(it.subs||[]).find(x=>x.id===v);if(sb)return PLANNING_VIEWS.includes(v)?"Planning › "+sb.l:sb.l;}return "page précédente";};
  useEffect(()=>{const pv=prevViewRef.current,pm=prevMgrRef.current;prevViewRef.current=view;if(pv===view)return;const fromMenu=menuNavRef.current;menuNavRef.current=false;
    if(fromMenu){if(navBack&&navBack.at!==view)setNavBack(null);return;}
    if(navBack&&navBack.at===view)return;
    if(PLANNING_VIEWS.includes(pv)&&PLANNING_VIEWS.includes(view))return;
    setNavBack({label:viewLabel(pv,pm),view:pv,mgrTab:pv==="manager"?pm:undefined,at:view,auto:true});
  },[view]); // eslint-disable-line react-hooks/exhaustive-deps -- v767 : seul le changement de page compte ; navBack et le menu sont lus au moment du passage
  useEffect(()=>{if(view==="manager")prevMgrRef.current=managerTab;},[view,managerTab]);
  useEffect(()=>{const f=e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==="k"&&view!=="manager"&&loggedIn){e.preventDefault();setNavPal(o=>!o);}};window.addEventListener("keydown",f);return()=>window.removeEventListener("keydown",f);},[view,loggedIn]);
  // v870 : l'assistant de l'accueil (src/assistant.js) — relance d'une demande (setAsk), référent des tests (saveTests, admins de Tests)
  const assistCtx=useMemo(()=>currentUser?{me:currentUser.email,onAsk:setAsk,saveTests,testsAdmin,nameOf:demNameOf}:null,[currentUser,setAsk,saveTests,testsAdmin,demNameOf]);
  const palettePjs=useMemo(()=>dataWithOverrides.filter(r=>r&&r.pj).map(r=>({pj:r.pj,etat:r.etat,nomProjet:getPjMeta(r.pj,r).nomProjet||""})),[dataWithOverrides]);
  const navGroups=NAV_TREE.map(g=>({label:g.g||"Accueil",entries:g.items.flatMap(it=>[{id:it.id,label:it.l,icon:it.icon,hint:"",go:it.go},...(it.subs||[]).map(sb=>({id:it.id+"-"+sb.id,label:it.l+" › "+sb.l,icon:it.icon,hint:"",go:sb.go}))])}));
  if(!authChecked)return <AuthWait/>; // évite un flash de l'écran de connexion pendant la vérification initiale ; v733 : fond quadrillé, logo après 400 ms
  // v733 (maquette v735, T1 à T4) : l'écran de connexion est un calque au-dessus du site ; après la connexion il reste en place (le cycle
  // ne repart pas de zéro) pendant que l'accueil se monte derrière, coche ce qui se charge, puis s'ouvre par le cadran sur l'accueil.
  const loginLoads=justLoggedIn?[{l:"Session ouverte",ok:true},{l:"Planning",ok:!loading,v:dataWithOverrides.filter(r=>r&&r.pj&&r.etat!=="SLOT_LIBRE"&&r.etat!=="SHIPPED").length+" PJ en cours"},{l:"Tests et bancs",ok:testsLoaded||!canSeeTests},{l:"Votre accueil",ok:overridesLoaded}]:undefined;
  const loginLayer=<div className="e-login-layer"><LoginScreen welcome={justLoggedIn?(authorName||" "):undefined} loads={loginLoads} onDone={justLoggedIn?endLogin:undefined} onUnlock={()=>{if(auth.currentUser)setCurrentUser(auth.currentUser);}}/></div>;
  if(!loggedIn) return <>{loginLayer}</>;
  // Fond flouté réel (demandé explicitement : "un transparent flou ... la vision en flou derrière
  // de la première page") plutôt qu'un fond plat à formes décoratives : l'écran de connexion reste
  // monté en dessous, et LoginTransition n'est plus qu'un calque "verre dépoli" (backdrop-filter)
  // superposé par-dessus, qui laisse donc transparaître — flouté — ce qu'il y a vraiment derrière.

  // v518 (« quand je clique sur un bouton dans le passport, ça doit m'ouvrir la page en pop-up (page originelle) ») : les pages et le Manager
  // sont rendus par une fonction ; la même sert à la page affichée et à la fenêtre « page en pop-up » (popPage).
  const managerEl=(mTab,mSetTab,mJump)=><ManagerPanel skillSrc={isOwner?{testsDoc,saveTests,prodAt:prodAtDoc,setCorrecteurs:prodAtApi.setCorrecteurs}:null} /* v707 (audit R3) : compétences dans Personnes */ livDoc={livDoc} livApi={livApi} myPjs={myPjSet} accessRoles={rolesOf(accessDoc)} onAccess={isOwner?(id=>{setAccSub(id);setView("access");}):null} hideTabs={mgrHidden} kpiOk={accMe?subOk("pilotage.kpi"):false} calOk={accMe?accAt("calprod","w"):false} planDoc={planDoc} initialAddFromImport={initialAddFromImport} changeLog={changeLog} data={dataWithOverrides} progress={progressEff} setProgress={setProgress} releases={releasesAll} saveReleaseNotes={saveReleaseNotes} releaseSelection={releaseSelection} saveReleaseSelection={saveReleaseSelection} publishRelease={publishRelease} isBeta={IS_BETA} initialData={initialData} lastInitialImport={lastInitialImport} lastInitialAdd={lastInitialAdd} onInitialImport={handleInitialImport} onInitialAdd={handleInitialAdd} initialImporting={initialImporting}
              etatChoice={etatChoiceEff} setEtatFor={setEtatFor} saveProgress={saveProgress} savingProgress={savingProgress} progressSaved={progressSaved}
              tab={mTab} setTab={mSetTab} jumpFiche={mJump} clientPresence={clientPresence} setClientPresenceFor={setClientPresenceFor}
              closurePeriods={closurePeriods} setClosurePeriods={setClosurePeriodsAndSave}
              productionExclusions={productionExclusions} setProductionExclusionDays={setProductionExclusionDays} customEtats={customEtats} setCustomEtats={setCustomEtatsAndSave} etatEdits={etatEdits} setEtatEdits={setEtatEditsAndSave} certifs={certifs} setCertifs={setCertifsAndSave} compCatalog={compCatalog} setCompCatalog={setCompCatalogAndSave}
              comments={comments} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypesAndSave} addDelayAllocationMulti={addDelayAllocationMulti} deleteDelayAllocation={deleteDelayAllocation}
              turbineDoc={turbineDoc} saveTurbines={saveTurbines} onOpenView={v=>setView(v)} onOpenHomeRoles={isOwner?(()=>{try{localStorage.setItem("enogia_home_manage","1");}catch(e){}setView("home");}):null} onOpenCashPage={canCash?(pj=>{setCashFocusApp({pj,n:Date.now()});setView("cashin");}):null} currentUserEmail={currentUser?.email} authorName={authorName} buildVersion={canEditMeta?APP_BUILD_VERSION:null} profiles={profiles} saveProfiles={saveProfiles} savePjMetaOverride={savePjMetaOverride} savePjMetaMulti={savePjMetaMulti} addCommentMulti={addCommentMulti} addComment={addComment} resolveComment={resolveComment} deleteComment={deleteComment}/>;
  const pagesFor=view=>(<>
            {view==="inbox"&&<Navigate0 go={()=>{menuNavRef.current=true;setView("home");}}/>}{/* v324 : plus de page « À traiter » (la cloche ouvre le pop-up) */}
            {view==="home"&&<HomeView assist={assistCtx} onCloseManage={isOwner?()=>{setManagerTab("accueils");setView("manager");}:undefined} accessRoles={rolesOf(accessDoc)} demandes={comOk?demInbox:null} savDoc={canSav?savDoc:null} savDem={canSav?demDoc:null} achatsDoc={canAchats?achatsDoc:null} achatsApi={canAchats&&achEdit?achatsApi:null} changeLog={changeLog} parcPjs={Object.keys((savDoc&&savDoc.parc)||{})} transports={transportsDoc} produit={produitDoc} pinOk={pinOk} testsDoc={canSeeTests?testsView:null} data={dataWithOverrides} comments={comments} myEmail={currentUser&&currentUser.email} myName={authorName} people={peopleAll} unseenChanges={unseenChanges} lastImport={lastImport} onOpenPj={setCalSel} onGo={setView} profiles={profiles} owner={isOwner} cash={canCash} turbineDoc={turbineDoc} onOpenCash={canCash?(s=>{if(s==="enc")setCashSub("enc");setView("cashin");}):null} prodDoc={prodDoc} canProdTurb={canProdTurb} productionExclusions={productionExclusions} plan={planDoc&&planDoc.plan} closurePeriods={closurePeriods} saveHomeLayout={isOwner?saveHomeLayout:null}/>}
            {/* v545 (demandé : « enlever » le bandeau de chiffres de la Liste) : DashboardSummary retiré de la Liste */}
            {view==="table"&&<TableView canWatch={isSuperAdmin()||isOwner||["achats","cdp"].includes((profileOf(profiles,currentUser&&currentUser.email)||{}).role)} data={filtered} progress={progressEff} df={df} setDf={setDf} onSetDepart={onSetDepart} setEtatFor={setEtatFor} setClientPresenceFor={setClientPresenceFor}
              selEtats={selEtats} setSelEtats={setSelEtats}
              selGammes={selGammes} setSelGammes={setSelGammes}
              allPJs={allPJs} selPJs={selPJs} setSelPJs={setSelPJs}
              allProjets={allProjets} selProjets={selProjets} setSelProjets={setSelProjets}
              allPays={allPays} selPays={selPays} setSelPays={setSelPays}
              allChefs={allChefs} selChefs={selChefs} setSelChefs={setSelChefs}
              selMoisArrivee={selMoisArrivee} setSelMoisArrivee={setSelMoisArrivee}
              selMoisTests={selMoisTests} setSelMoisTests={setSelMoisTests}
              selMoisFinProd={selMoisFinProd} setSelMoisFinProd={setSelMoisFinProd}
              selMoisDepart={selMoisDepart} setSelMoisDepart={setSelMoisDepart}
              comments={comments} addComment={addComment} deleteComment={deleteComment}
              pinOk={pinOk} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypesAndSave} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation}
              addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment}
              externalSel={tableJumpPj} setExternalSel={setTableJumpPj} authorName={authorName} savePjMetaOverride={savePjMetaOverride} canEditMeta={canEditMeta} onlyDrift={onlyDrift} setOnlyDrift={setOnlyDrift} onlyChanged={onlyChanged} setOnlyChanged={setOnlyChanged}/>}
            {/* selEtats/selPJs (même état que la liste) pour afficher un filtre État + PJ directement
                dans la barre d'outils du Gantt (demandé explicitement) — partage le même état que la
                liste, donc filtrer ici filtre aussi la liste et inversement. */}
            {view==="gantt"&&ganttMode==="ops"&&<GanttOps onMode={setGanttModeP} data={filtered} onSelectPj={pj=>{setCalDay(null);setCalTab("resume");setCalSel(pj);}} closurePeriods={closurePeriods}
              selEtats={selEtats} setSelEtats={setSelEtats} allPJs={allPJs} selPJs={selPJs} setSelPJs={setSelPJs}/>}
            {view==="gantt"&&ganttMode==="codir"&&<GanttCodir onMode={setGanttModeP} data={filtered}/>}
{view==="gantt"&&ganttMode==="detail"&&<GanttView onOps={()=>setGanttModeP("ops")} onMode={setGanttModeP} data={filtered} progress={progressEff} df={df}
              selEtats={selEtats} setSelEtats={setSelEtats} allPJs={allPJs} selPJs={selPJs} setSelPJs={setSelPJs}
              comments={comments} addComment={addComment} deleteComment={deleteComment}
              pinOk={pinOk} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypesAndSave} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation}
              addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment} authorName={authorName} savePjMetaOverride={savePjMetaOverride} canEditMeta={canEditMeta} closurePeriods={closurePeriods} productionExclusions={productionExclusions}/>}
            {/* Même filtre État + PJ que le Gantt (demandé explicitement : "le même format au même
                emplacement") — partage le même état que la liste/le Gantt, donc filtrer ici filtre
                aussi les autres vues et inversement. */}
            {view==="calendar"&&<CalendarView canEditDays={canEditMeta} setClosurePeriods={setClosurePeriodsAndSave} setProductionExclusionDays={setProductionExclusionDays} data={filtered} onSelectPj={(pj,day)=>{setCalSel(pj);setCalDay(day||null);}}
              closurePeriods={closurePeriods} productionExclusions={productionExclusions}
              selEtats={selEtats} setSelEtats={setSelEtats} allPJs={allPJs} selPJs={selPJs} setSelPJs={setSelPJs}/>}
            {/* v204 (demandé : « un onglet uniquement pour moi, sous Tests ») : le module de planification (src/planner), brouillon séparé du planning ;
                « Publier » seul modifie le planning lu par tous. Liens entre PJ, dates imposées, une production / un banc à la fois, charge par semaine. */}
            {view==="access"&&isOwner&&<AccessPage sub={accSub} onSub={setAccSub} onPeople={goMgr("personnes")} profiles={profiles} saveProfiles={saveProfiles} accessDoc={accessDoc} saveAccess={saveAccess} people={peopleAll} ownerEmails={OWNER_EMAILS}/>}
            {view==="cashin"&&canCash&&<CashInTab authorName={authorName} focus={cashFocusApp} planRows={dataWithOverrides} sub={cashSubOk(cashSub)?cashSub:(["table","enc","lundi"].find(cashSubOk)||"table")} onSub={setCashSub} subOk={cashSubOk} canEdit={cashEdit} canWeekly={cashAdmin} me={{email:currentUser&&currentUser.email,name:authorName}}/>}
            {view==="sav"&&canSav&&<PageGuard name="SAV / MES"><SavPage isTeam={myProfRole==="sav"} doc={savDoc} dem={demDoc} turbReqs={prodDoc&&prodDoc.besoins} onSetAlloc={savEdit?(id,alloc)=>prodApi.setAlloc(id,alloc):null} onOpenTurb={canProdTurb&&turbAllowed.includes("orc")?()=>{setTurbTab("orc");setView("turbines");}:null} api={savApi} demApi={demApi} rows={dataWithOverrides} level={savLvl} canCost={savCost} me={currentUser&&currentUser.email} myName={authorName} myPjs={myPjList} team={savTeam} skills={{me:currentUser&&currentUser.email,name:authorName,admin:savLvl==="a",owner:isOwner,people:skillPeople}} sub={savSub} onSub={setSavSub} allowSubs={savAllowed} onOpenPj={pj=>{setCalDay(null);setCalTab("resume");setCalSel(pj);}} onOpenPass={projOk&&!mgrHidden.includes("serie")?pj=>{setNavBack({label:"Parc SAV",view:"sav",at:"manager",before:()=>setSavSub("parc")});reopenPass(pj);setManagerTab("serie");setView("manager");}:null} focusPj={savFocus}/></PageGuard>}
            {view==="achats"&&canAchats&&<PageGuard name="Achats / Appro"><Achats doc={achatsDoc} api={achatsApi} rows={dataWithOverrides.map(r=>({pj:r.pj,nomProjet:getPjMeta(r.pj,r).nomProjet||"",gamme:r.gamme||"",etat:r.etat,arrivee:r.arrivee||null,depart:r.depart||null}))} canEdit={achEdit} owner={isOwner} admin={accMe?accAt("achats","a"):canAchatsL} tab={achTab} onTab={setAchTab}/></PageGuard>}
            {/* v267 (demandé : « un seul onglet Turbines ») : production (seule saisie) + besoins des ORC (calculés) ; l'ancien pool n'est plus affiché */}
            {view==="turbines"&&canProdTurb&&<PageGuard name="Turbines"><TurbinesHub doc={prodDoc} api={prodApi} authorName={authorName} savDoc={canSav?savDoc:null} rows={dataWithOverrides} canEdit={turbEdit} owner={isOwner} tab={turbTab} onTab={setTurbTab} allowTabs={turbAllowed} savePjMeta={savePjMetaOverride}/></PageGuard>}
            {view==="planner"&&isOwner&&<PlannerView productionExclusions={productionExclusions} testers={testsDoc&&Array.isArray(testsDoc.testers)?testsDoc.testers:[]} planLoaded={planLoaded} planDoc={planDoc} rows={dataWithOverrides} closurePeriods={closurePeriods} authorName={authorName} pendingDeparts={pendingDeparts} onPendingApplied={clearPendingDeparts}
              onSavePlan={p=>savePlan(p,authorName)} onPublish={async(plan,note,announce)=>{const r=await publishPlan({plan,closurePeriods,productionExclusions,by:authorName,note,announce});/* v224 : un PJ publié depuis le planificateur et absent du planning initial → même bandeau qu’après un import (« Les ancrer dans l’initial ») */if(r&&r.rows&&initialPjsRef.current.size){const fresh=r.rows.filter(x=>x&&x.pj&&x.etat!=="SLOT_LIBRE"&&!isEstimatePj(x.pj)&&!initialPjsRef.current.has(x.pj));setNewVsInitial(fresh.length?{rows:r.rows,pjs:fresh.map(x=>x.pj)}:null);}return r;}} onLoadHistory={loadHistory} onRestorePublication={restorePublication}/>}
            {view==="tests"&&canSeeTests&&<TestsTab doc={testsView} save={saveTests} data={dataWithOverrides} certifs={certifs} canEdit={testsAdmin} lead={isTestLead} sub={testsSub} onSub={setTestsSub} allowSubs={testsAllowed} focusPj={testsFocus} me={currentUser&&currentUser.email} signApi={signApi} book={testBook} bookApi={testBookApi} askPjs={myPjSet} myName={authorName} benches={testBenches}/>}
            {view==="changes"&&<ChangesView entries={changeLog} onOpenPj={jumpToPj}/>}
            {view==="table"&&<ListViews filters={listF} apply={listF.applyAll}/>}
            {view==="onboarding"&&canOnb&&<><PageGuard name="Onboarding RH"><OnboardingRh doc={onbDoc||{}} api={{put:onbApi.put,del:onbApi.del,setParams:onbApi.setParams}} canEdit={onbEdit} owner={isOwner} gestion={onbAdmin} tabs={isOwner||onbList?null:["arrivees","parcours","orga","reglages"].filter(t=>accAt("onboarding."+t,"r"))} me={authorName} tab={onbSub} onTab={setOnbSub}/></PageGuard>{isOwner&&onbSub==="reglages"&&<div style={{marginTop:14}}><OnboardingAccess list={(onbDoc&&onbDoc.access)||[]} onSet={onbApi.setAccess}/></div>}</>}
            {view==="prodatelier"&&canProdAt&&<><PageGuard name="Production ORC"><ProdOrcPage sub={prodSub} onSub={setProdSub} appros={orcAppros} onAchats={canAchats?()=>{setAchTab("projets");setView("achats");}:null} doc={prodAtDoc||{}} api={{put:prodAtApi.put,del:prodAtApi.del,setParams:prodAtApi.setParams}} rows={frozenRows(dataWithOverrides,r=>getPjMeta(r.pj,r))} canEdit={prodAtEdit} owner={isOwner} me={authorName} orc={orcData} orcApi={{put:orcApi.put,del:orcApi.del,get:orcApi.get,list:orcApi.list}} canFix={canOrcFix} ui={ORC_UI} meMail={(currentUser&&currentUser.email)||""}/></PageGuard>{isOwner&&prodSub==="reglages"&&<div style={{marginTop:14}}><ProdOrcAdmin doc={prodAtDoc} setAccess={prodAtApi.setAccess} setCorrecteurs={prodAtApi.setCorrecteurs} orcApi={orcApi}/></div>}</>}
            {view==="cotech"&&currentUser&&cotechOk&&<CotechPage readOnly={cotechRO} me={currentUser.email} myName={authorName} myPole={myPole} profiles={profiles} isOwner={isOwner}/>}
            {view==="demandes"&&comOk&&<DemandesPage comments={comments} rai={machinesDoc&&machinesDoc.rai} me={currentUser&&currentUser.email} myName={authorName} pole={myPole} nameOf={demNameOf} onAsk={setAsk}
              onRai={(pj,aid,patch)=>machinesApi&&machinesApi.saveRai(pj,setRaiAction(((machinesDoc&&machinesDoc.rai)||{})[pj],aid,patch))} openPj={pj=>{setCalDay(null);setCalTab("resume");setCalSel(pj);}}
              openRai={openRai}/>}
            {view==="comments"&&<CommentsView data={dataWithOverrides} comments={comments} addComment={addComment} deleteComment={deleteComment}
              pinOk={pinOk} seeAll={seeAllComments} myPjs={myPjList} addCommentMulti={addCommentMulti} openPj={pj=>{setCalDay(null);setCalTab("resume");setCalSel(pj);}} authorName={authorName} resolveComment={resolveComment}/>}
  </>);
  const POP_TITLE={table:"Planning",gantt:"Gantt",calendar:"Calendrier",achats:"Achats / Appro",turbines:"Turbines",tests:"Tests",sav:"SAV / MES",fiche:"Fiche projet",cashin:"Cash in",demandes:"Demandes",comments:"Commentaires"};
  const popOk=v=>({table:true,gantt:true,calendar:true,achats:canAchats,turbines:canProdTurb,tests:canSeeTests,sav:canSav,fiche:mgrOk,cashin:canCash,demandes:comOk,comments:true})[v];
  const openPop=(v,pj,step)=>{const n=Date.now();
    if(v==="rai"){openRai(pj);return;}
    if(v==="tests"){setTestsSub("semaine");if(pj)setTestsFocus({pj,n,step});}
    else if(v==="sav"){setSavSub("tickets");setSavFocus(pj||null);}
    else if(v==="turbines")setTurbTab("orc");
    else if(v==="table"&&pj)setTableJumpPj(pj);
    else if(v==="cashin"&&pj)setCashFocusApp({pj,n});
    if(!popOk(v)){notify("Cette page ne vous est pas ouverte","info");return;}
    setPopPage({v,pj,n});};
  openPopRef.current=openPop; // v573
  return(<>{justLoggedIn&&loginLayer}<MentionCtx.Provider value={mentionCtx}><ChangeMarksContext.Provider value={changeMarks}><div className="enogia-fade-in enogia-shell" style={{fontFamily:T.font,fontSize:FZ.md,...halosStyle(),minHeight:"100vh",color:T.ink900,display:"flex"}}>
    <style>{"*{box-sizing:border-box;}"}</style>
    <Toaster/>
    {navBack&&navBack.at===view&&<button type="button" className="e-btn e-btn-sec" onClick={()=>{const b=navBack;menuNavRef.current=true;setNavBack(null);if(b.before)b.before();if(b.mgrTab)setManagerTab(b.mgrTab);setView(b.view);}} aria-label={"Retour : "+navBack.label} style={{...btn("sec","sm"),position:"fixed",left:"50%",bottom:"calc(16px + var(--e-bottom-safe, 0px))",transform:"translateX(-50%)",zIndex:60, /* v836 : au-dessus du menu du bas */boxShadow:T.shadowLg,borderRadius:999,gap:6}}><NavIcon name="caretLeft" size={14}/>{navBack.auto?"Retour : "+navBack.label:"Retour au "+navBack.label}</button>}{/* v671 ; v767 : retour posé tout seul */}
    {presentation&&<button onClick={()=>setPresentation(false)} title="Quitter le mode présentation (Échap)" className="enogia-btn-tap" style={{position:"fixed",right:16,bottom:16,zIndex:10010,border:"none",borderRadius:999,padding:"8px 16px",background:T.ink900,color:T.surface,fontFamily:T.font,fontSize:FZ.xs,fontWeight:500,cursor:"pointer",boxShadow:T.shadowFloat}}>Mode présentation · Quitter (Échap)</button>}
    {screenOpen&&<React.Suspense fallback={null}><WorkshopScreen data={dataWithOverrides} productionExclusions={productionExclusions} closurePeriods={closurePeriods} changeLog={changeLog} darkMode={darkMode} onClose={()=>setScreenOpen(false)}/></React.Suspense>}
    {loggedIn&&!justLoggedIn&&!screenOpen&&overridesLoaded&&unseenReleases.length>0&&<React.Suspense fallback={null}><ReleasePopup releases={unseenReleases} userName={authorName} onClose={markReleasesSeen} onGo={v=>{setCalSel(null);setView(v);}} canGo={v=>v==="home"||v==="manager"?(v==="home"||mgrOk):VIEWS.some(x=>x.id===v)||(v==="sav"&&canSav)}/></React.Suspense>}
    {loggedIn&&!justLoggedIn&&!screenOpen&&tutoOn&&(tutoOpen||(overridesLoaded&&unseenReleases.length===0&&currentUser&&tutoClosedId!==((tutoCfg&&tutoCfg.id)||"x")&&!tutoSeen(tutoCfg,currentUser.email)))&&<TutoVideoModal cfg={tutoCfg} onClose={closeTuto}/>}
    {noticeOpen&&!screenOpen&&overridesLoaded&&!unseenReleases.length&&unseenChanges.length>0&&<ChangesPopup entries={unseenChanges} userName={authorName} onLater={closeNoticeLater} onRead={()=>{markChangesSeen();setNoticeOpen(false);}} onOpen={()=>{setNoticeOpen(false);setView("changes");}}/>}

    {/* ── Rail de navigation : icônes de vue + accès Manager + mode sombre ── */}
    {/* v754 : position écrite sur place — sur tablette (Chrome Android) le lien restait dans la page, bande blanche à liseré à gauche */}<a href="#enogia-main" className="enogia-skip" style={{position:"fixed",left:12,top:-48,zIndex:11000}} onClick={e=>{e.preventDefault();const m=document.getElementById("enogia-main");if(m){m.focus();m.scrollIntoView&&m.scrollIntoView({block:"start"});}}}>Aller au contenu</a>
    {!navPin&&<div aria-hidden="true" className="e-nav-peek-edge" onMouseEnter={()=>{clearTimeout(navPeekT.current);navPeekT.current=setTimeout(()=>setNavPeek(true),150);}} onMouseLeave={()=>{if(!navPeek)clearTimeout(navPeekT.current);}} style={{position:"fixed",left:0,top:0,bottom:0,width:8,zIndex:29}}/>}
    {/* v333 (audit tablette) : au doigt, toucher à côté du menu ouvert le referme */}
    {coarse&&navPeek&&!navPin&&<div aria-hidden="true" onClick={()=>setNavPeek(false)} style={{position:"fixed",inset:0,zIndex:29}}/>}
    {!navPin&&!navPeek&&<span aria-hidden="true" className="e-nav-peek-handle" style={{position:"fixed",left:0,top:"50%",transform:"translateY(-50%)",width:4,height:56,borderRadius:"0 4px 4px 0",background:NAV.mark==="currentColor"?T.accent:NAV.mark,opacity:.55,zIndex:29,pointerEvents:"none"}}/>}
    {currentUser&&<PhoneNav tree={NAV_TREE} email={currentUser.email} role={(profileOf(profiles,currentUser.email)||{}).role} open={phoneMenu} setOpen={setPhoneMenu}/>}
    <div className="e-nav-col" style={{width:navPin?240:0,flexShrink:0,position:"relative",zIndex:30,transition:"width var(--e-dur-in) var(--e-ease)"}}>{/* v514 : menu épinglé en verre, à 12 px du bord */}
    <nav className={"enogia-nav e-nav-float"+(NAV.industrial?" enogia-nav-ind":"")+(navPin?" e-nav-pinned":"")} data-open={navOpen?"1":"0"} aria-label="Pages" onMouseEnter={()=>clearTimeout(navPeekT.current)} onMouseLeave={()=>{clearTimeout(navHoverT.current);if(navPeek)closePeek(700);}} onKeyDown={e=>{if(e.key==="Escape"&&navPeek)setNavPeek(false);}} style={{"--nav-glass":NAV.glass||NAV.bg,"--nav-glass-bd":NAV.glassBd||NAV.border,"--nav-solid":NAV.bg,"--nav-glass-pin":T.mode==="dark"?"rgba(16,18,22,.42)":"rgba(255,255,255,.34)",width:navCompact?72:216,boxShadow:navOverlay&&navPeek?"12px 0 40px rgba(0,0,0,.35)":"none",transform:navOpen?"none":"translateX(-100%)",visibility:navOpen?"visible":"hidden",transition:"transform var(--e-dur-in) var(--e-ease), box-shadow var(--e-dur-in) ease, visibility var(--e-dur-micro) linear "+(navOpen?"0s":".22s"),flexShrink:0,background:NAV.bg,borderRight:"1px solid "+NAV.border,display:"flex",flexDirection:"column",alignItems:navCompact?"center":"stretch",padding:navCompact?"16px 0":"16px 10px",gap:4,position:navPin?"sticky":"fixed",top:0,left:0,zIndex:30,height:"100dvh",overflowY:"auto",overflowX:"hidden",scrollbarWidth:"none"}}>
      {/* v179 (demandé : « le logo en haut à gauche pour avoir le début de la page au même niveau ») : le logo ouvre le menu, en blanc sur le marine. */}
      <button type="button" onClick={()=>setView("home")} aria-label={SITE_TITLE+" — accueil"} title="Accueil" style={{border:"none",background:"transparent",cursor:"pointer",padding:navCompact?"2px 0 10px":"2px 10px 12px",display:"flex",justifyContent:navCompact?"center":"flex-start",alignItems:"center",minHeight:44}}>
        <span style={{display:"flex",flexDirection:"column",alignItems:navCompact?"center":"flex-start",gap:6,minWidth:0}}>
        <img src={process.env.PUBLIC_URL+"/enogia-logo-color-crop.svg"} alt="" aria-hidden="true" width="105" height="42" style={{height:navCompact?24:34,width:"auto",maxWidth:navCompact?44:170,objectFit:"contain",objectPosition:"left center",filter:NAV.industrial||darkMode?"brightness(0) invert(1)":"none"}}/>
        {!navCompact&&<span style={{textAlign:"left",lineHeight:1.25}}><span style={{display:"block",fontFamily:T.fontDisplay,fontWeight:600,fontSize:14,letterSpacing:".02em",color:NAV.industrial?T.onFill:T.ink900}}>{SITE_NAME} <Hl color={NAV.industrial?NAV.mark:T.amber500} style={{fontWeight:600,whiteSpace:"nowrap"}}>{SITE_SCOPE}</Hl></span></span>}
        </span>
      </button>
      {[NAV_TREE.filter(x=>!x.g),NAV_TREE.filter(x=>x.g)].map((part,pi)=><div key={pi} ref={pi?navMidRef:undefined} onScroll={pi?navMoreUp:undefined} className={(pi?"enogia-nav-mid":"enogia-nav-top")+(pi&&navMore?" e-nav-more":"")}>{part.map(({g,items})=>{const closed=!!g&&grpClosed.has(g),badges=items.reduce((t,it)=>t+(it.badge||0),0),late=items.some(it=>it.late&&it.badge);return <React.Fragment key={g}>
        {!navCompact&&!!g&&<button type="button" className="enogia-nav-grp e-hov" onClick={()=>togGrp(g)} aria-expanded={!closed} aria-controls={"enogia-grp-"+g} title={(closed?"Déplier":"Replier")+" « "+g+" »"}
          style={{display:"flex",alignItems:"center",gap:8,width:"100%",minHeight:36,marginTop:8,padding:"0 10px",border:"none",borderRadius:8,background:"transparent",cursor:"pointer",fontFamily:T.font,fontSize:14,fontWeight:600,color:NAV.industrial?NAV.group:T.accentInk,textAlign:"left",whiteSpace:"nowrap","--e-hov-bg":NAV.hover}}>
          <span style={{flex:1}}>{g}</span>{closed&&badges>0&&<span aria-label={badges+" à voir"+(late?", dont en retard":"")} style={{fontVariantNumeric:"tabular-nums",fontSize:13,fontWeight:late?600:500,color:late?T.red600:NAV.ink}}>{badges>99?"99+":badges}</span>}
          <span aria-hidden="true" style={{display:"inline-flex",opacity:.7,transform:closed?"rotate(-90deg)":"none",transition:"transform var(--e-dur-menu) var(--e-ease)"}}><NavIcon name="chevronDown" size={14}/></span></button>}
        {navCompact&&!!g&&<div className="enogia-nav-grp" style={{width:18,height:1,background:NAV.industrial?"rgba(255,255,255,.18)":T.line,margin:"4px 0"}}/>}
        <div id={"enogia-grp-"+g} key={g+"-"+(grpAnim[g]||0)} role="group" aria-label={g||"Accueil"} className={(closed?"enogia-grp-closed":"")+(grpAnim[g]?" enogia-cl-in":"")} style={{display:"flex",flexDirection:"column",gap:4,marginTop:g?0:12}}>
        {items.map(it=>{const on=it.on,hasSubs=it.subs&&it.subs.length>1,showSubs=(on?!subsClosed.has(it.id):subsOpen.has(it.id))&&hasSubs;return(<React.Fragment key={it.id}>
          <div style={{position:"relative"}}>
          <button className="enogia-nav-btn e-hov e-hov-ink" data-on={on?"1":"0"} onClick={()=>{menuNavRef.current=true;it.go();try{window.scrollTo({top:0});}catch(e){}if(!hasSubs)setNavPeek(false);}} /* v381 : une entrée à sous-pages garde le menu ouvert : ses sous-pages se déplient sous elle */ title={it.l} aria-label={it.badge?it.l+", "+it.badge+(it.late?", dont en retard":""):it.l} aria-current={on?"page":undefined}
            style={{position:"relative",width:navCompact?40:"100%",height:40,borderRadius:navCompact?12:12,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:navCompact?"center":"flex-start",gap:12,padding:navCompact?0:"0 12px",background:on?NAV.bgOn:"transparent",color:on?NAV.inkOn:NAV.ink,fontFamily:T.font,fontSize:FZ.sm,fontWeight:on?600:500,whiteSpace:"nowrap",transition:"background var(--e-dur-menu) ease, color var(--e-dur-menu) ease","--nav-mark":NAV.mark,"--e-hov-bg":NAV.hover,"--e-hov-ink":NAV.hoverInk}}
            aria-expanded={hasSubs?!!showSubs:undefined}>
            <NavIcon name={it.icon} size={19} fill={on}/>{!navCompact&&<span className="enogia-nav-lab" style={{flex:1,textAlign:"left"}}>{it.l}</span>}{!!it.badge&&!navCompact&&<span aria-hidden="true" className="enogia-nav-n" style={{minWidth:20,textAlign:"right",fontVariantNumeric:"tabular-nums",fontSize:13,fontWeight:it.late?600:500,color:it.late?T.red600:NAV.ink}}>{it.badge>99?"99+":it.badge}</span>}{hasSubs&&!navCompact&&<span aria-hidden="true" style={{width:28,flexShrink:0}}/>}</button>
          {hasSubs&&!navCompact&&<button type="button" onClick={e=>{e.stopPropagation();if(on)togSubsClosed(it.id);else togSubs(it.id);}} aria-label={(showSubs?"Replier":"Déplier")+" les pages de "+it.l} aria-expanded={!!showSubs} title={(showSubs?"Replier":"Déplier")+" les sous-pages"}
            style={{position:"absolute",right:4,top:6,width:28,height:28,borderRadius:8,border:"none",background:"transparent",color:on?NAV.inkOn:NAV.ink,display:"inline-grid",placeItems:"center",cursor:"pointer",opacity:.75}}>
            <span style={{display:"inline-flex",transform:showSubs?"rotate(0deg)":"rotate(-90deg)",transition:"transform var(--e-dur-menu) var(--e-ease)"}}><NavIcon name="chevronDown" size={13}/></span></button>}
          </div>
          {showSubs&&<div role="group" aria-label={"Pages de "+it.l} className="enogia-nav-subs enogia-cl-in" style={{display:"flex",flexDirection:"column",margin:"0 0 4px 30px",paddingLeft:8,borderLeft:"1px solid "+(NAV.industrial?"rgba(255,255,255,.16)":T.line)}}>
            {it.subs.map(sb=><button key={sb.id} type="button" className="enogia-nav-sub" onClick={()=>{menuNavRef.current=true;sb.go();try{window.scrollTo({top:0});}catch(e){}setNavPeek(false);}} aria-current={sb.on?"page":undefined}
              style={{position:"relative",border:"none",background:"transparent",textAlign:"left",cursor:"pointer",padding:"6px 8px",minHeight:30,borderRadius:8,fontFamily:T.font,fontSize:FZ.sm,fontWeight:sb.on?600:500,color:sb.on?NAV.inkOn:NAV.ink,whiteSpace:"nowrap"}}>{sb.l}</button>)}
          </div>}
        </React.Fragment>);})}
        </div>
      </React.Fragment>;})}</div>)}
      {/* v540 maquette A (validée : « Menu : A ») : Écran atelier, clair / sombre, Apparence et épingle en une rangée d'icônes en pied de menu */}
      <div role="group" aria-label="Affichage" style={{position:"relative",display:"flex",flexDirection:navCompact?"column":"row",alignItems:"center",gap:6,paddingTop:8,marginTop:6,borderTop:"1px solid "+(NAV.industrial?"rgba(255,255,255,.08)":T.line)}}>
      {navMore&&<span aria-hidden="true" className="e-nav-more-lab" style={{position:"absolute",left:0,right:0,top:-26,textAlign:"center",fontSize:12,color:NAV.ink,pointerEvents:"none"}}>Suite plus bas</span>}<button type="button" className="e-hov" onClick={()=>setScreenOpen(true)} title="Écran atelier : diaporama plein écran pour un téléviseur" style={{width:36,height:36,borderRadius:10,border:"none",cursor:"pointer",display:"grid",placeItems:"center",padding:0,background:"transparent",color:NAV.ink,"--e-hov-bg":NAV.hover}}><NavIcon name="screen" size={18}/><span className="enogia-sr">Écran atelier</span></button>
      <button type="button" className="e-hov" onClick={()=>setDarkMode(darkMode?"light":"dark")} aria-pressed={!!darkMode} title={darkMode?"Passer en mode clair":"Passer en mode sombre"} style={{width:36,height:36,borderRadius:10,border:"none",cursor:"pointer",display:"grid",placeItems:"center",padding:0,background:"transparent",color:NAV.ink,"--e-hov-bg":NAV.hover}}><NavIcon name={darkMode?"sunSm":"moon"} size={18}/><span className="enogia-sr">{darkMode?"Mode clair":"Mode sombre"}</span></button>
      <ThemePicker withLabel={false} hoverBg={NAV.hover} ink={NAV.industrial?NAV.ink:undefined} darkMode={darkMode} darkPref={darkPref} onDarkMode={setDarkMode} themeId={themeId} onPick={setThemeId} density={density} onDensity={setDensityState} presentation={presentation} onPresentation={setPresentation}/>
      <button type="button" className="enogia-nav-toggle e-hov" onClick={()=>{setNavPin(!navPin);setNavPeek(false);}} aria-pressed={navPin} title={navPin?"Détacher le menu (il se masque au bord gauche)":"Épingler le menu (le garder ouvert)"} style={{width:36,height:36,marginLeft:navCompact?0:"auto",border:"none",background:"transparent",borderRadius:10,display:"flex",justifyContent:"center",alignItems:"center",gap:8,color:navPin?NAV.inkOn:NAV.ink,cursor:"pointer",fontFamily:T.font,fontSize:FZ.xs,fontWeight:500,"--e-hov-bg":NAV.hover}}>{/* v736 : sans cadre, remplie quand le menu est épinglé */}<NavIcon name="pin" size={18} fill={navPin}/><span className="enogia-sr">{navPin?"Détacher le menu":"Épingler le menu"}</span></button>
      </div>
    </nav>
    </div>
    {navPal&&<ManagerPalette groups={navGroups} data={palettePjs} activeKey={view+":"} storageKey="enogia_nav_recent" onGo={f=>{menuNavRef.current=true;f();}} onOpenPj={pj=>setCalSel(pj)} onClose={()=>setNavPal(false)}/>}

    {/* ── Colonne principale ── */}
    <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",minHeight:"100vh"}}>
      {IS_BETA&&<BetaBanner canCopy={isOwner}/>}

      {/* Barre de marque — fine, claire, sans dégradé : l'identité tient au logo + à la typo, pas à un bloc de couleur */}
      {/* v179 : le logo passe en haut du menu (même ligne de départ que la page) ; la barre ne garde que les outils, sans fond ni filet. */}
      <div role="banner" id="enogia-bar" className={"enogia-bar"+(hdrHidden?" is-hidden":"")} style={{flexShrink:0,minHeight:56,display:"flex",alignItems:"center",gap:12,padding:"8px 28px",background:T.mode==="dark"?"rgba(18,20,24,.62)":"rgba(243,245,248,.62)",backdropFilter:"blur(18px) saturate(160%)",WebkitBackdropFilter:"blur(18px) saturate(160%)",borderBottom:"3px solid var(--page-accent, transparent)",flexWrap:"wrap",position:"sticky",top:0,zIndex:25}} /* v515 : barre du haut en verre */>
        {!navPin&&<button type="button" onClick={()=>{if(isPhoneW()){setPhoneMenu(v=>!v);return;}clearTimeout(navPeekT.current);setNavPeek(v=>!v);}} aria-label="Menu (Ctrl + B)" title="Menu (Ctrl + B)" aria-expanded={navPeek||phoneMenu} style={{border:"none",background:"transparent",width:34,height:34,borderRadius:8,display:"inline-grid",placeItems:"center",color:T.ink700,cursor:"pointer",marginLeft:-10}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>}
        <div id="enogia-bar-title" style={{display:"flex",alignItems:"center",gap:"6px 12px",flexWrap:"wrap",minWidth:0,flex:"1 1 auto"}}/>{/* v382 : titre de la page (PageHead) */}
        <div id="enogia-bar-tools" style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}/>{/* v385 : outils de la page (BarTools) */}
        <div className="enogia-bar-right" aria-hidden={hdrHidden?"true":undefined} style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",opacity:hdrHidden?0:1,transform:hdrHidden?"translateY(-6px)":"none",visibility:hdrHidden?"hidden":"visible",transition:"opacity var(--e-dur-in) ease, transform var(--e-dur-in) var(--e-ease), visibility var(--e-dur-micro) linear "+(hdrHidden?".25s":"0s")}}>
          {pinOk&&<div className="enogia-bar-meta" style={{display:"flex",alignItems:"baseline",gap:10,fontSize:FZ.xs}}>
            {/* v233 (demandé : « supprimer ») : plus de « N unités · Mis à jour le … · N PJ modifiés » dans la barre */}
            {savedAt&&<span role="status" aria-live="polite" style={{color:T.emerald600||T.ink500,fontSize:FZ.xs,fontFamily:T.font,textAlign:"right"}}>✓ Enregistré à {String(savedAt.getHours()).padStart(2,"0")+":"+String(savedAt.getMinutes()).padStart(2,"0")}</span>}
          </div>}
          {currentUser&&<div className="enogia-hide-phone" style={{width:1,height:22,background:T.line}}/>}
          {currentUser&&<button onClick={()=>setNavPal(true)} title="Aller à… (Ctrl K)" aria-label="Aller à… (Ctrl K)" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:32,height:32,padding:0,border:"1px solid transparent",borderRadius:8,cursor:"pointer",background:"transparent",color:T.ink500}} onMouseEnter={e=>{e.currentTarget.style.background=T.surfaceAlt;e.currentTarget.style.color=T.ink900;}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.ink500;}}><NavIcon name="search" size={18}/></button>}
          {currentUser&&<MentionBell closeKey={view+"|"+(calSel||"")} panel={bell=><React.Suspense fallback={null}><InboxPage popup bell={bell} me={mentionCtx.me} comments={comments} data={dataWithOverrides} resolveComment={resolveComment} canSeePrivate={pinOk} onOpen={(pj,tab)=>{setCalDay(null);setCalTab(tab||"resume");setCalSel(pj);}} actions={inboxActions} assignments={myNewAssign} onSeenAssign={seeAssign} onOpenTests={pj=>{setTestsSub("semaine");if(pj)setTestsFocus({pj,n:Date.now()});setView("tests");}} video={tutoOn?tutoCfg:null} onOpenVideo={()=>setTutoOpen(true)} pjChanges={myPjChanges} onSeenPjChanges={seePjChanges} onOpenChanges={()=>setView("changes")}/></React.Suspense>} extra={inboxActions.reduce((a,x)=>a+(x.n||1),0)} actions={inboxActions} pjChanges={myPjChanges} onSeenPjChanges={seePjChanges} onOpenChanges={()=>setView("changes")} video={tutoOn?tutoCfg:null} onOpenVideo={()=>setTutoOpen(true)} assignments={myNewAssign} onSeenAssign={seeAssign} onOpenTests={()=>setView("tests")} comments={comments} me={mentionCtx.me} data={dataWithOverrides} resolveComment={resolveComment} canSeePrivate={pinOk} onOpen={(pj,tab)=>{setCalDay(null);setCalTab(tab||"resume");setCalSel(pj);}}/>} {/* v270 (demandé : « quand on clique sur une notification de commentaire, ouvrir la fiche pop-up à l’endroit des commentaires ») */}
          {currentUser&&<UserChip user={currentUser} onSignOut={()=>enrolledFor(currentUser.uid)?(softOut(currentUser.uid),setCurrentUser(null)) /* v869 */:signOutClean(()=>askConfirmRai({title:"Se déconnecter hors ligne ?",message:"Les modifications faites sans réseau n'ont peut-être pas encore été envoyées : en vous déconnectant maintenant, elles seront perdues.",confirmLabel:"Se déconnecter",danger:true}))} role={isOwner?"Super admin":accMe?null:pinOk?"Admin":null}/>}
        </div>
      </div>

      <PjDialogCtx.Provider value={pjCtx}><ProdDocCtx.Provider value={prodDoc}><AdvanceCtx.Provider value={advance}>
      <main id="enogia-main" tabIndex={-1} className="enogia-main" style={{padding:D.main,paddingTop:12,flex:1,outline:"none",...backdropStyle(view)}}><ArrangeCtx.Provider value={arrangeCtx}><React.Suspense fallback={<LoadingSkeleton/>}>
        {newVsInitial&&pinOk&&<div role="status" style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:12,padding:"10px 14px",borderRadius:12,background:T.teal100,color:T.teal600,fontFamily:T.font,fontSize:FZ.sm,fontWeight:600}}>
          <NavIcon name="pin" size={16}/>
          <span style={{flex:"1 1 320px"}}>{newVsInitial.pjs.length} PJ de cet import {newVsInitial.pjs.length>1?"ne sont pas":"n'est pas"} dans le planning initial : {newVsInitial.pjs.slice(0,6).join(", ")}{newVsInitial.pjs.length>6?"…":""}. Sans initial, leur dérive ne se calcule pas.</span>
          <button type="button" onClick={()=>{setInitialAddFromImport({rows:newVsInitial.rows,n:Date.now()});setNewVsInitial(null);setManagerTab(isOwner?"derives":"fiche");setView("manager");}} style={{border:"none",borderRadius:8,padding:"6px 12px",background:T.ink900,color:T.card,fontWeight:600,cursor:"pointer",fontFamily:T.font,minHeight:32}}>Les ancrer dans l'initial…</button>
          <button type="button" onClick={()=>setNewVsInitial(null)} style={{border:"1px solid "+T.line,borderRadius:8,padding:"6px 12px",background:T.card,color:T.ink700,fontWeight:600,cursor:"pointer",fontFamily:T.font,minHeight:32}}>Plus tard</button>
        </div>}
        {(syncLost||offline)&&<div role="alert" style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:12,padding:"10px 14px",borderRadius:12,background:T.amber100,borderLeft:"4px solid "+T.amber500,color:T.ink900,fontSize:FZ.sm,fontFamily:T.font}}>
          <NavIcon name="warning" size={18}/>
          <span style={{flex:1,minWidth:200}}>{offline?"Hors ligne : vous voyez les dernières données reçues sur cet appareil. Vos modifications y sont gardées et partiront au retour du réseau":"La connexion aux données a été interrompue : les informations affichées peuvent être anciennes."}</span>
          {!offline&&<button type="button" onClick={()=>window.location.reload()} className="enogia-btn-ind" style={{border:"1.5px solid "+T.teal500,background:"transparent",color:T.teal600,borderRadius:8,padding:"5px 12px",fontWeight:500,fontSize:FZ.xs,cursor:"pointer",fontFamily:T.font}}>Recharger</button>}
        </div>}


    {loading?<div style={{position:"relative"}}><LoadingSkeleton variant={view==="home"?"home":undefined}/></div>:
    data.length===0?(
      <div className="enogia-float-in" style={{background:T.card,borderRadius:R.lg,boxShadow:T.shadowCard}}>
        <EmptyState icon="inbox" title="Aucune donnée pour l'instant" hint={pinOk?"Le planning se construit dans le Planificateur (Tests › Planificateur), puis « Publier ».":"Le planning sera visible dès qu'un administrateur l'aura importé."}/>
      </div>
    ):(
      <>
        {view==="manager"?(mgrOk?
          <div>
            {managerEl(managerTab,setManagerTab,managerJump)}
          </div>
          :<ManagerAccessNotice email={currentUser?.email}/>)
        :(
          <div key={view} className="enogia-page-in">
            {/* allData (non filtré) pour le compteur "expédiées depuis le 1er janvier" : il ne doit
                jamais varier selon les filtres actifs sur la liste, demandé explicitement — seules
                les 4 répartitions en camembert, elles, continuent de suivre les filtres. */}
            {view!=="home"&&view!=="turbines"&&view!=="achats"&&view!=="cashin"&&(()=>{ /* v546 : Finance a son propre en-tête (« Cash in » s'affichait en double) */ const v=VIEWS.find(x=>x.id===view);if(!v)return null; /* v262 : Production turbines et Achats / Appro ont leur propre en-tête (pages des kits) */
              const subs={planner:"Brouillon réservé à vous : déplacez, liez et forcez les PJ ; rien ne change pour les autres avant « Publier »",table:filtered.length+" machine"+(filtered.length>1?"s":"")+" affichée"+(filtered.length>1?"s":"")+" · "+((typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(hover: none)").matches)?"touchez":"survolez")+" un état ou un écart pour le détail",gantt:"Chaque machine, étape par étape · Ctrl + molette pour zoomer",calendar:"Arrivées, tests, fins de production et départs",changes:"Ce qui a changé à chaque mise à jour du planning",comments:"Les échanges, machine par machine",demandes:"Ce qu'on vous demande et ce que vous avez demandé, sur tous les PJ",tests:"Plans d'essais et affectations des testeurs",cashin:"Encaissements et facturation des PJ",turbines:"Pool de turbines et attributions"};
              /* v183 : plus de sur-titre ; v185 : une couleur de trait par page (demandé) */const SS=stageSoft(),HH=stripeHues(),acc={table:SS.production.solid,gantt:SS.tests.solid,calendar:SS.finProd.solid,changes:T.ember500,comments:HH.note,demandes:HH.note,tests:SS.arrivee.solid,planner:SS.production.solid,cashin:SS.finProd.solid,turbines:SS.depart.solid}[view];const inPlan=PLANNING_VIEWS.includes(view),PV=["table","gantt","calendar"].includes(view);
              return <PageHead title={PV?"Planning":v.l} sub={subs[view]} accent={acc} right={inPlan?<PlanSwitch label="Vue du planning" value={view} onGo={setView}
                views={[{id:"table",l:"Liste",icon:"list",key:"1"},{id:"gantt",l:"Gantt",icon:"gantt",key:"2"},{id:"calendar",l:"Calendrier",icon:"calendar",key:"3"}].filter(x=>planViewOk(x.id))}
                tools={[...(isOwner?[{id:"planner",l:"Planificateur",icon:"edit",hint:"Brouillon, puis « Publier »"}]:[]),...(planViewOk("changes")?[{id:"changes",l:"Modifications",icon:"changes",badge:unseenChanges.length,hint:"Ce qui a changé à chaque publication"}]:[])]}/>:undefined}/>;})()}
            {pagesFor(view)}
          </div>
        )}
      </>
    )}
    {raiPj&&<React.Suspense fallback={null}><RaiPop pj={raiPj.pj} room={raiPj.room} rows={dataWithOverrides} machinesDoc={machinesDoc} machinesApi={machinesApi} canEdit={isSuperAdmin()} who={authorName} onClose={()=>setRaiPj(null)}/></React.Suspense>}
    {popPage&&<PagePop title={POP_TITLE[popPage.v]||""} pj={popPage.pj} onClose={()=>setPopPage(null)} onFull={()=>{const v=popPage.v;setPopPage(null);if(v==="fiche"){setManagerJump({pj:popPage.pj,n:Date.now()});setManagerTab("fiche");setView("manager");}else setView(v);}}>
      <React.Suspense fallback={<LoadingSkeleton/>}>{popPage.v==="fiche"?managerEl("fiche",()=>{},{pj:popPage.pj,n:popPage.n}):pagesFor(popPage.v)}</React.Suspense></PagePop>}
    {/* v203 : fiche unique d'un PJ (même pop-up que la Liste et le Gantt) */}
    {calSel&&<React.Suspense fallback={null}><PjDialog dayAction={calDay&&canEditMeta?(()=>{const off=((productionExclusions||{})[calSel]||[]).includes(calDay),lab=calDay.slice(8,10)+"/"+calDay.slice(5,7);return{off,label:off?"Rétablir la production le "+lab:"Pas de production le "+lab,hint:"Pour "+calSel+" seulement — le Gantt, la charge et le planificateur en tiennent compte",onToggle:()=>setProductionExclusionDays({[calSel]:[calDay]},!off)};})():null} pj={calSel} initialTab={calTab} resolveComment={resolveComment} data={dataWithOverrides} df={df} onClose={()=>{setCalSel(null);setCalDay(null);setCalTab("resume");}} comments={comments} addComment={addComment} deleteComment={deleteComment}
      pinOk={pinOk} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypesAndSave} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation}
      addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment} authorName={authorName} savePjMetaOverride={savePjMetaOverride} canEditMeta={canEditMeta}/></React.Suspense>}
      </React.Suspense></ArrangeCtx.Provider></main>
      {currentUser&&<FeedbackBulb view={view} onSend={sendRetour}/>}
      {loggedIn&&mcpAuth&&<React.Suspense fallback={null}><McpConsent id={mcpAuth} onDone={()=>{mcpAuthDone();setMcpAuth(null);}}/></React.Suspense>}{/* v827 : autoriser Claude */}
      {currentUser&&isOwner&&speed&&<SpeedProbe view={view} onStop={()=>{try{localStorage.removeItem("enogia_mesure");}catch(e){}setSpeed(false);}}/>}
      </AdvanceCtx.Provider></ProdDocCtx.Provider></PjDialogCtx.Provider>
    </div>
  </div></ChangeMarksContext.Provider></MentionCtx.Provider></>);
}
