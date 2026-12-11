// v261 : sorti de App.js — lectures Firestore temps réel et enregistrements de quelques documents (turbines, tests, Production
// turbines, retards, Cash in). Même code qu'avant, regroupé par document ; App.js n'appelle plus que ces crochets.
import { useState, useEffect, useMemo, useCallback, useRef, startTransition } from "react";
import { cleanMerge } from "./savRestore";
import { onSnapshot, setDoc, updateDoc, deleteField, getDoc, FieldPath, arrayUnion, arrayRemove, increment, collection as fsCollection, doc, getDocs, deleteDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase"; // v574 : collections orc_*
import { ORC_LIVE, ORC_COLLS, orcCollName, safeOrc, okOrcId, encOrc, decOrc } from "./prodOrcSafe"; // v574
import { weekKey, usageField, shouldLog } from "./usage";
import { CAPACITE_DOC_REF, CDP_WEEKLY_DOC_REF, TESTBOOK_DOC_REF, TESTBOOK_IMG_REF, TESTBOOK_V_REF, TURBINES_DOC_REF, TESTS_DOC_REF, PRODTURB_DOC_REF, DELAYS_DOC_REF, ACHATS_DOC_REF, ACCESS_DOC_REF, SAV_DOC_REF, SAV_DEM_DOC_REF, MACHINES_DOC_REF, LIVRABLES_DOC_REF, TRANSPORTS_DOC_REF, USAGE_DOC_REF, DIGEST_DOC_REF, COTECH_DOC_REF, RETOURS_DOC_REF, HOME_ME_REF, PRODAT_DOC_REF, ONB_DOC_REF, DOC_PFX } from "./appDocs";
import { notify } from "./components/SharedUI";
import { saveSteps } from "./bookVersions"; // v752
import { RAI_MODEL_DOC_REF, MCP_TOKENS_REF, ASSISTANT_DOC_REF } from "./appDocs";
import { setRaiModelDoc } from "./raiModel"; // v769
import { isChunkError } from "./chunkReload"; // v672
import { addDoc, query, where, limit as fsLimit } from "firebase/firestore";
import { makeLogBuffer, achatsPjOfLine, achatsPjsOfPo, pjBase, pjLogDemo } from "./pjLog"; // v712 : journal par PJ
import { safeItem } from "./prodAtelierSafe"; // v544
import { setCashinDoc, setCashinLinks, getCashinDoc, getCashinLinks, getOrdoPjs, cashGroupsFor } from "./cashinLink";
import { CASHIN_DOC_REF, CASHIN_LINKS_REF, CASHIN_SHARED_REF, CASHIN_PRODUIT_REF, buildSharedCashin } from "./cashinData";
import { useCashin } from "./useCashin";
import { setTicketTypes } from "./savFlow"; // v697
// v815 (« le site est un peu lent à des moments ») : la mise à jour d'un gros document venue d'un collègue passe en arrière-plan
// (startTransition) — React l'interrompt pour garder la saisie, les clics et le défilement fluides
const later = f => v => startTransition(() => f(v));

// v305 : accès par page (planning/access) — lu par tous les comptes connectés (le menu en dépend), écrit par le super admin seul
export function useAccessDoc(currentUser, authorName) {
  const [accessDoc,setAccessDoc]=useState(null);
  useEffect(()=>{
    if(!currentUser)return undefined;
    return onSnapshot(ACCESS_DOC_REF(),snap=>setAccessDoc(snap.exists()?snap.data():{}),err=>{console.warn("access (lecture) :",err&&err.message);setAccessDoc({});});
  },[currentUser]);
  const saveAccess=useCallback(async next=>{
    try{await setDoc(ACCESS_DOC_REF(),{...next,at:new Date().toISOString(),by:authorName||""});return true;}
    catch(e){console.error(e);notify("Accès non enregistrés : "+e.message);return false;}
  },[authorName]);
  return {accessDoc,saveAccess};
}

// Pool de turbines : lu par le Manager (pinOk), enregistré en bloc
export function useTurbineDoc(pinOk, authorName) {
  const [turbineDoc,setTurbineDoc]=useState({turbines:[],wheelNames:[],injectorNames:[]}); // v146.22
  // v146.22 : pool de turbines (Manager uniquement)
  useEffect(()=>{
    if(!pinOk)return undefined;
    const unsub=onSnapshot(TURBINES_DOC_REF(),snap=>{
      const d=snap.exists()?snap.data():{};
      setTurbineDoc({...d,turbines:Array.isArray(d.turbines)?d.turbines:[],wheelNames:Array.isArray(d.wheelNames)?d.wheelNames:[],injectorNames:Array.isArray(d.injectorNames)?d.injectorNames:[]});
    },err=>console.error("Erreur Firestore (turbines):",err));
    return ()=>unsub();
  },[pinOk]);
  const saveTurbines=useCallback(async next=>{
    try{await setDoc(TURBINES_DOC_REF(),{...next,updatedAt:new Date().toISOString(),updatedBy:authorName||""});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement des turbines : "+e.message);return false;}
  },[authorName]);
  return { turbineDoc, saveTurbines };
}

// Tests (testeurs, affectations, catalogue FAT) : lus par tous les comptes connectés
export function useTestsDoc(currentUser, authorName) {
  const [testsDoc,setTestsDoc]=useState({testers:[],plans:{}});
  const [testsLoaded,setTestsLoaded]=useState(false);
  useEffect(()=>{
    if(!currentUser)return undefined;
    const unsub=onSnapshot(TESTS_DOC_REF(),snap=>{const d=snap.exists()?snap.data():{};setTestsDoc({...d,testers:Array.isArray(d.testers)?d.testers:[],plans:d.plans&&typeof d.plans==="object"?d.plans:{}});setTestsLoaded(true);},err=>{console.error("Erreur Firestore (tests):",err);setTestsLoaded(true);});
    return ()=>unsub();
  },[currentUser]);
  const saveTests=useCallback(async next=>{
    // v231 : la validation automatique des machines expédiées (testsView) n'est jamais écrite en base
    if(next&&next.plans){const plans={};Object.entries(next.plans).forEach(([pj,p])=>{plans[pj]=p&&p.forced&&p.forced.auto?{...p,forced:null}:p;});next={...next,plans};}
    try{await setDoc(TESTS_DOC_REF(),{...next,updatedAt:new Date().toISOString(),updatedBy:authorName||""});return true;}
    catch(e){console.error(e);notify("Erreur lors de l'enregistrement des tests : "+e.message);return false;}
  },[authorName]);
  return { testsDoc, testsLoaded, saveTests };
}

// Production turbines : document + opérations élément par élément
export function useProdTurbines(currentUser, authorName) {
  // v226 : Production turbines — lue par tous les comptes connectés (pour savoir qui y a accès), modifiée élément par élément
  const [prodDoc,setProdDoc]=useState(null);
  useEffect(()=>{
    if(!currentUser)return undefined;
    return onSnapshot(PRODTURB_DOC_REF(),snap=>later(setProdDoc)(snap.exists()?snap.data():{}),err=>{console.warn("prodTurbines (lecture) :",err&&err.message);setProdDoc({});});
  },[currentUser]);
  const prodApi=useMemo(()=>{
    const stamp=()=>({updatedAt:new Date().toISOString(),updatedBy:authorName||""});
    const fail=e=>{console.error(e);notify("Erreur lors de l'enregistrement (Production turbines) : "+e.message);return false;};
    const setField=async(k,v)=>{try{await updateDoc(PRODTURB_DOC_REF(),{[k]:v,...stamp()});}catch(e){await setDoc(PRODTURB_DOC_REF(),{[k]:v,...stamp()},{merge:true});}return true;};
    return{
      put:async(c,id,data)=>{try{await setDoc(PRODTURB_DOC_REF(),{[c]:{[id]:data},...stamp()},{merge:true});const cur=(prodDoc&&prodDoc[c]&&prodDoc[c][id])||{};const gone=Object.keys(cur).filter(k=>!(k in data));if(gone.length)await updateDoc(PRODTURB_DOC_REF(),Object.fromEntries(gone.map(k=>[c+"."+id+"."+k,deleteField()])));return true;}catch(e){return fail(e);}},
      del:async(c,id)=>{try{await updateDoc(PRODTURB_DOC_REF(),{[c+"."+id]:deleteField(),...stamp()});return true;}catch(e){return fail(e);}},
      setParams:async p=>{try{return await setField("params",p);}catch(e){return fail(e);}},
      // v384 : l'équipe SAV indique l'ORC de chaque turbine d'une demande liée à son ticket / intervention (seul ce champ change)
      setAlloc:async(id,alloc)=>{try{await updateDoc(PRODTURB_DOC_REF(),{["besoins."+id+".alloc"]:alloc,["besoins."+id+".allocAt"]:new Date().toISOString(),["besoins."+id+".allocBy"]:authorName||"",...stamp()});return true;}catch(e){return fail(e);}},
      setAccess:async list=>{try{return await setField("access",list);}catch(e){return fail(e);}},
    };
  },[authorName,prodDoc]);
  return { prodDoc, prodApi };
}

// Retards déclarés (par PJ), lus après la connexion
export function useDelays(authUid) {
  const [delays,setDelays]=useState({});
  useEffect(()=>{
    if(!authUid)return undefined; // v252 : pas de lecture avant la connexion
    const unsub = onSnapshot(DELAYS_DOC_REF(), (snap)=>{
      if(snap.exists())setDelays(snap.data().byPj || {});
    }, (err)=>{
      console.error("Erreur Firestore (delays):", err);
    });
    return ()=>unsub();
  },[authUid]);
  return delays;
}

// Cash in : magasin partagé (cashinLink) alimenté en temps réel pour le propriétaire et les admins, copie réduite publiée pour les autres
// v326 : SAV / MES — deux documents lus en temps réel par les comptes connectés ; écritures élément par élément (fusion)
//   planning/sav : tickets, inters, parc (+ techs) — équipe SAV ; planning/savDemandes : items (demandes des chefs de projet)
// v393 : passeport machine — planning/machines. Chaque PJ s'écrit en entier (une valeur retirée disparaît vraiment) ;
// éléments et standards aussi, d'un bloc.
// v410 : dernière lecture gardée pour tous les abonnés (App lit déjà le document au démarrage) : Machines ORC s'ouvre sans chargement
// v712 (audit §7 n° 4) : journal par PJ — collection pjlog (beta_pjlog), une entrée par rafale de saisie, jamais modifiée
let LOG_WHO = { by: "", email: "" };
const pjLogColl = () => fsCollection(db, DOC_PFX + "pjlog");
const LOG = makeLogBuffer(e => { addDoc(pjLogColl(), e).catch(err => console.warn("journal (écriture) :", err && err.message)); }, () => LOG_WHO);
if (typeof window !== "undefined") { window.addEventListener("pagehide", () => LOG.flush()); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") LOG.flush(); }); }
const logWho = async authorName => { try { const { auth } = await import("./firebase"); LOG_WHO = { by: authorName || "", email: String((auth.currentUser && auth.currentUser.email) || "").toLowerCase() }; } catch (e) { /* hors ligne */ } };
// lecture à la demande (fiche d'un PJ) : entrées du PJ et de son projet (fiche d'achats sans machine), plus récentes d'abord
export function usePjLog(pj, on = true) {
  const [list, setList] = useState(null);
  useEffect(() => { if (!on || !pj) return undefined; let live = true; const demo = pjLogDemo();
    if (demo) { setList(demo.filter(e => e.pj === pj || e.pj === pjBase(pj)).sort((a, b) => String(b.t).localeCompare(String(a.t)))); return undefined; }
    LOG.flush();
    const ids = [...new Set([pj, pjBase(pj)])];
    getDocs(query(pjLogColl(), where("pj", "in", ids), fsLimit(400))).then(s => { if (!live) return; const L = []; s.forEach(d => L.push({ id: d.id, ...d.data() })); setList(L.sort((a, b) => String(b.t).localeCompare(String(a.t)))); })
      .catch(e => { console.warn("journal (lecture) :", e && e.message); if (live) setList([]); });
    return () => { live = false; }; }, [pj, on]);
  return list;
}
let MACH_CACHE = null;
export const machinesCache = () => MACH_CACHE; // v768 : dernière lecture du passeport (code machine du PV de tests)
let RM_CACHE = null;
export function useMachines(on, authorName) {
  const [doc, setDocS] = useState(() => MACH_CACHE);
  // v769 : modèle de la RAI (planning/raiModel), lu avec le passeport ; la RAI le lit par raiModelDoc()
  const [rm, setRm] = useState(() => RM_CACHE);
  useEffect(() => { if (!on) return undefined;
    return onSnapshot(RAI_MODEL_DOC_REF(), s => { const d = s.exists() ? s.data() : null; RM_CACHE = d; setRaiModelDoc(d); setRm(d); }, e => console.warn("raiModel (lecture) :", e && e.message)); }, [on]);
  useEffect(() => { if (!on) return undefined;
    return onSnapshot(MACHINES_DOC_REF(), s => { const d = s.exists() ? s.data() : {}; MACH_CACHE = d; later(setDocS)(d); }, e => { console.warn("machines (lecture) :", e && e.message); setDocS(x => x || {}); }); }, [on]);
  const api = useMemo(() => {
    const stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    logWho(authorName);
    const jot = (k, src, pj, val) => LOG.add(src + "|" + pj, pj, src, ((MACH_CACHE || {})[k] || {})[pj], val); // v712 : journal
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement du passeport : " + e.message); return false; };
    const write = async (pairs, mergeObj) => { try { const st = stamp(); const args = []; pairs.forEach(([p, v]) => args.push(p, v)); await updateDoc(MACHINES_DOC_REF(), ...args, "updatedAt", st.updatedAt, "updatedBy", st.updatedBy); return true; }
      catch (e) { if (e && e.code === "not-found") { try { await setDoc(MACHINES_DOC_REF(), { ...mergeObj, ...stamp() }, { merge: true }); return true; } catch (e2) { return fail(e2); } } return fail(e); } };
    return {
      // v769 : modèle de la RAI — le document entier est réécrit (un réglage de gamme retiré disparaît vraiment)
      saveRaiModel: async next => { try { await setDoc(RAI_MODEL_DOC_REF(), { ...next, ...stamp() }); return true; } catch (e) { return fail(e); } },
      savePass: (pj, P) => { jot("pass", "passeport", pj, P); return write([[new FieldPath("pass", pj), P]], { pass: { [pj]: P } }); },
      saveRai: (pj, R) => { jot("rai", "rai", pj, R); return write([[new FieldPath("rai", pj), R], ["lastPj", pj]], { rai: { [pj]: R }, lastPj: pj }); }, // v568 : lastPj = PJ modifié (règle des signatures) // v394 : RAI (tout compte ENOGIA, champ « rai » seulement)
      // v395 : photos — fichier et vignette dans Firebase Storage (chargé à la demande), puis ajout atomique à la liste du PJ
      // v672 (signalé : « Loading chunk 751 failed » à l'import d'une RAI) : le module d'envoi des photos est chargé avant l'import ;
      // s'il a disparu (site déployé pendant que la page était ouverte), on le dit une fois au lieu d'une erreur par photo
      photoReady: async () => { try { await import("firebase/storage"); await import("./firebase"); return true; } catch (e) { return isChunkError(e) ? "reload" : false; } },
      uploadPhoto: async (pj, full, thumb, meta) => {
        try {
          const { getStorage, ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
          const { app, auth } = await import("./firebase");
          // v691 (audit S4) : l'adresse de l'auteur part avec la photo — seuls lui et les admins peuvent la supprimer (storage.rules, firestore.rules)
          const email = String((auth.currentUser && auth.currentUser.email) || "").toLowerCase();
          const st = getStorage(app), id = meta.id, base = "machines/" + DOC_PFX + pj + "/" + id;
          const md = { contentType: "image/jpeg", customMetadata: { pj, step: meta.step || "", by: authorName || "", email } };
          await uploadBytes(ref(st, base + ".jpg"), full.blob, md); await uploadBytes(ref(st, base + "_t.jpg"), thumb.blob, md);
          const photo = { ...meta, url: await getDownloadURL(ref(st, base + ".jpg")), turl: await getDownloadURL(ref(st, base + "_t.jpg")), path: base + ".jpg", tpath: base + "_t.jpg", w: full.w, h: full.h, at: new Date().toISOString(), by: authorName || "", email };
          const ok = await write([[new FieldPath("photos", pj), arrayUnion(photo)], ["lastPj", pj]], { photos: { [pj]: [photo] }, lastPj: pj });
          return ok ? photo : null;
        } catch (e) { fail(e); return null; }
      },
      deletePhoto: async (pj, photo) => {
        try {
          const ok = await write([[new FieldPath("photos", pj), arrayRemove(photo)], ["lastPj", pj]], {}); // v691 : lastPj = PJ modifié (règle des photos)
          if (!ok) return false;
          const { getStorage, ref, deleteObject } = await import("firebase/storage"); const { app } = await import("./firebase"); const st = getStorage(app);
          await Promise.all([photo.path, photo.tpath].filter(Boolean).map(p => deleteObject(ref(st, p)).catch(e => console.warn("photo (suppression du fichier) :", e && e.message))));
          return true;
        } catch (e) { return fail(e); }
      },
      saveStandards: S => write([["standards", S]], { standards: S }),
      // v404 : fiche de lancement de fab (CdP du PJ et admins ; champ « launch » ouvert à tout compte ENOGIA) et réglages du passeport (admins)
      saveLaunch: (pj, L) => { jot("launch", "fab", pj, L); return write([[new FieldPath("launch", pj), L], ["lastPj", pj]], { launch: { [pj]: L }, lastPj: pj }); },
      saveComponents: L => write([["components", L]], { components: L }),
      saveDims: D => write([["dims", D]], { dims: D }),
      saveElecLists: E => write([["elecLists", E]], { elecLists: E }),
      saveElements: L => write([["elements", L]], { elements: L }),
      saveFamilies: F => write([["machineFamilies", F]], { machineFamilies: F }), // v644 : catégories de la configuration machine
      saveDesignFields: L => write([["designFields", L]], { designFields: L }), // v809 : lignes du bloc Design (Réglages du passeport)
      saveCfgLabels: M => write([["cfgLabels", M]], { cfgLabels: M }),
      savePumpCycle: P => write([["pumpCycle", P]], { pumpCycle: P }), // v676 : récapitulatif BE des pompes cycle (sans prix)
      saveImport: (pass, standards) => write([["pass", pass], ["standards", standards]], { pass, standards }),
    };
  }, [authorName]);
  return { machinesDoc: doc, machinesApi: api, raiModel: rm };
}
export function useSav(currentUser, authorName) {
  const [savDoc, setSavDoc] = useState(null), [demDoc, setDemDoc] = useState(null);
  useEffect(() => { if (!currentUser) return undefined;
    const u1 = onSnapshot(SAV_DOC_REF(), s => { const d = s.exists() ? s.data() : {}; setTicketTypes(d.ticketTypes); later(setSavDoc)(d); }, /* v697 : types de ticket réglés par le SAV */ e => { console.warn("sav (lecture) :", e && e.message); setSavDoc({}); });
    const u2 = onSnapshot(SAV_DEM_DOC_REF(), s => later(setDemDoc)(s.exists() ? s.data() : {}), e => { console.warn("savDemandes (lecture) :", e && e.message); setDemDoc({}); });
    return () => { u1(); u2(); }; }, [currentUser]);
  const mk = useCallback((R, label, docNow) => {
    const stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement (" + label + ") : " + e.message); return false; };
    return {
      put: async (c, id, data) => { try { await setDoc(R(), { [c]: { [id]: data }, ...stamp() }, { merge: true }); const cur = (docNow && docNow[c] && docNow[c][id]) || {}; const gone = Object.keys(cur).filter(k => !(k in data)); if (gone.length) await updateDoc(R(), Object.fromEntries(gone.map(k => [c + "." + id + "." + k, deleteField()]))); return true; } catch (e) { return fail(e); } },
      del: async (c, id) => { try { await updateDoc(R(), { [c + "." + id]: deleteField(), ...stamp() }); return true; } catch (e) { return fail(e); } },
      // v589 : le champ est REMPLACÉ (updateDoc), pas fusionné : avec setDoc merge, un jour remis « disponible » (clé retirée de dispo.<nom>.days)
      // restait en base et le congé revenait — « le responsable SAV ne peut pas changer les congés ». Document absent → création (setDoc merge).
      setField: async (k, v) => { try { try { await updateDoc(R(), { [k]: v, ...stamp() }); } catch (e) { if (e && e.code === "not-found") await setDoc(R(), { [k]: v, ...stamp() }, { merge: true }); else throw e; } return true; } catch (e) { return fail(e); } },
      merge: async obj => { try { await setDoc(R(), { ...cleanMerge(obj), ...stamp() }, { merge: true }); /* v747 : jamais de carte vide (elle remplaçait tout le champ) */ return true; } catch (e) { return fail(e); } }, // v330 : reprise de l'historique SAV
    };
  }, [authorName]);
  const savApi = useMemo(() => mk(SAV_DOC_REF, "SAV", savDoc), [mk, savDoc]);
  const demApi = useMemo(() => mk(SAV_DEM_DOC_REF, "demandes SAV", demDoc), [mk, demDoc]);
  return { savDoc, demDoc, savApi, demApi };
}

// v323 : jalons « Produit » du Cash in (copie réduite) — lus par tout compte connecté, pour l'accueil du responsable produit
// v337 (D13) : livret de configuration — planning/testbook = { title, ref, chapters, images: { "media/image3.png": clé }, at, by } ;
// images dans planning/testbook_img_<clé> = { data: "data:image/jpeg;base64,…" } (lues à la demande, gardées en mémoire)
const bookImgCache = {}, bookVerCache = {};
// v752 : versions — save(b, imgs, onStep, { pj, note }) : sans pj = nouvelle version commune (testbook + testbook_v<N>) ;
// avec pj = version propre à ce PJ (testbook_v<N> seulement, le PJ la note dans plans[PJ].book.v). Rend { v, pj } ou false.
export function useTestBook(currentUser, authorName) {
  const [book, setBook] = useState(null), live = useRef(null); live.current = book;
  useEffect(() => { if (!currentUser) return undefined;
    return onSnapshot(TESTBOOK_DOC_REF(), s => setBook(s.exists() ? s.data() : { chapters: [] }), e => { console.warn("testbook (lecture) :", e && e.message); setBook({ chapters: [] }); }); }, [currentUser]);
  const api = useMemo(() => ({
    loadImg: async k => { if (!k) return null; if (bookImgCache[k] !== undefined) return bookImgCache[k]; try { const s = await getDoc(TESTBOOK_IMG_REF(k)); bookImgCache[k] = s.exists() ? s.data().data || null : null; } catch (e) { bookImgCache[k] = null; } return bookImgCache[k]; },
    loadVersion: async v => { if (!v) return null; if (bookVerCache[v]) return bookVerCache[v]; try { const s = await getDoc(TESTBOOK_V_REF(v)); if (s.exists()) bookVerCache[v] = { ...s.data(), v }; } catch (e) { console.warn("testbook_v" + v + " (lecture) :", e && e.message); } return bookVerCache[v] || null; },
    // images d'abord (une par document), puis le texte : un livret à moitié importé ne s'affiche jamais
    save: async (b, imgs, onStep, opt) => {
      const at = new Date().toISOString(), w = saveSteps(live.current || {}, b, opt, at, authorName || "");
      try { let i = 0; for (const [k, data] of Object.entries(imgs || {})) { await setDoc(TESTBOOK_IMG_REF(k), { data, at }); bookImgCache[k] = data; i++; if (onStep) onStep(i); }
        if (w.origin) await setDoc(TESTBOOK_V_REF(1), w.origin); // la première version reste consultable
        await setDoc(TESTBOOK_V_REF(w.v), w.snap); bookVerCache[w.v] = { ...w.snap, v: w.v };
        if (w.pj) { await setDoc(TESTBOOK_DOC_REF(), w.patch, { merge: true }); notify("Livret enregistré pour " + w.pj + " seulement (V" + w.v + ")", "ok"); }
        else { await setDoc(TESTBOOK_DOC_REF(), w.next); notify("Livret enregistré : version commune V" + w.v, "ok"); }
        return { v: w.v, pj: w.pj }; }
      catch (e) { console.error(e); notify("Enregistrement du livret impossible : " + (e && e.message), "warn"); return false; } },
  }), [authorName]);
  return { book, bookApi: api };
}
// v413 : demandes de transport ClickUp (copie écrite par la fonction clickupTransports ; lecture seule pour le site)
// v448 : résumé du matin (planning/digest) — { on, ask: { at, to }, sent: { at, ok, message, n } } ; écrit par le propriétaire
export function useDigest(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(DIGEST_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("digest (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  const save = useCallback(async patch => { try { await setDoc(DIGEST_DOC_REF(), patch, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement du résumé du matin : " + e.message); return false; } }, []);
  return [doc, save];
}
// v826 : jetons du connecteur MCP (planning/mcpTokens.byHash[empreinte] = { email, name, at, by, revoked }) — propriétaire seul ;
// le jeton lui-même n'est jamais écrit (montré une fois à sa création)
export function useMcpTokens(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(MCP_TOKENS_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("mcpTokens (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  const put = useCallback(async (hash, v) => { try { await setDoc(MCP_TOKENS_REF(), { byHash: { [hash]: v } }, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement du jeton : " + e.message); return false; } }, []);
  const save = useCallback(async patch => { try { await setDoc(MCP_TOKENS_REF(), patch, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement : " + e.message); return false; } }, []); // v827 : adresse du connecteur (url)
  return [doc, put, save];
}
// v614 : synthèse du lundi des chefs de projet (planning/cdpWeekly) — { off, to, chefs, ask: { at }, sent: { at, ok, message }, last: { at, snap } } ;
// lu et écrit par le propriétaire, envoyé par la fonction serveur syntheseCdpLundi
export function useCdpWeekly(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(CDP_WEEKLY_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("cdpWeekly (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  const save = useCallback(async patch => { try { await setDoc(CDP_WEEKLY_DOC_REF(), patch, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement de la synthèse du lundi : " + e.message); return false; } }, []);
  return [doc, save];
}
// v544 : page « Production atelier » (développée par kit) — chaque écriture passe par safeItem (src/prodAtelierSafe.js) et ne touche
// que planning/prodAtelier ; un élément est remplacé en entier (updateDoc sur son chemin). La liste d'accès n'est réglée que par le site.
// v637 : Onboarding RH (page du kit du responsable RH) — lu et modifié par le propriétaire et la liste « access » seulement ;
// toute écriture de la page passe par safeItem (même garde-fou que Production ORC) ; la liste « access » ne s'écrit que par le site
export function useOnboarding(currentUser, authorName) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!currentUser) return undefined; return onSnapshot(ONB_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), () => setDoc0({})); }, [currentUser]); // sans accès : lecture refusée, page absente
  const api = useMemo(() => {
    const R = ONB_DOC_REF, stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement (Onboarding RH) : " + e.message); return false; };
    const write = async (path, value) => { try { await updateDoc(R(), new FieldPath(...path), value, "updatedAt", stamp().updatedAt, "updatedBy", stamp().updatedBy); return true; }
      catch (e) { if (e && e.code === "not-found") { try { await setDoc(R(), path.length === 2 ? { [path[0]]: { [path[1]]: value }, ...stamp() } : { [path[0]]: value, ...stamp() }, { merge: true }); return true; } catch (x) { return fail(x); } } return fail(e); } };
    return {
      put: async (c, id, data) => { const r = safeItem(c, id, data); if (r.error) { notify(r.error); return false; } return write([c, String(id)], r.value); },
      del: async (c, id) => { const r = safeItem(c, id, null); if (r.error) { notify(r.error); return false; } return write([c, String(id)], deleteField()); },
      setParams: async p => { const r = safeItem("params", null, p); if (r.error) { notify(r.error); return false; } return write(["params"], r.value); },
      setAccess: async list => write(["access"], (list || []).map(x => String(x).trim().toLowerCase()).filter(Boolean)),
    };
  }, [authorName]);
  return { onbDoc: doc, onbApi: api };
}
export function useProdAtelier(currentUser, authorName) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!currentUser) return undefined; return onSnapshot(PRODAT_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("prodAtelier (lecture) :", e && e.message); setDoc0({}); }); }, [currentUser]);
  const api = useMemo(() => {
    const R = PRODAT_DOC_REF, stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement (Production atelier) : " + e.message); return false; };
    const write = async (path, value) => { try { await updateDoc(R(), new FieldPath(...path), value, "updatedAt", stamp().updatedAt, "updatedBy", stamp().updatedBy); return true; }
      catch (e) { if (e && e.code === "not-found") { try { await setDoc(R(), path.length === 2 ? { [path[0]]: { [path[1]]: value }, ...stamp() } : { [path[0]]: value, ...stamp() }, { merge: true }); return true; } catch (x) { return fail(x); } } return fail(e); } };
    return {
      put: async (c, id, data) => { const r = safeItem(c, id, data); if (r.error) { notify(r.error); return false; } return write([c, String(id)], r.value); },
      del: async (c, id) => { const r = safeItem(c, id, null); if (r.error) { notify(r.error); return false; } return write([c, String(id)], deleteField()); },
      setParams: async p => { const r = safeItem("params", null, p); if (r.error) { notify(r.error); return false; } return write(["params"], r.value); },
      setAccess: async list => write(["access"], (list || []).map(x => String(x).trim().toLowerCase()).filter(Boolean)),
      setCorrecteurs: async list => write(["correcteurs"], (list || []).map(x => String(x).trim().toLowerCase()).filter(Boolean)), // v574
    };
  }, [authorName]);
  return { prodAtDoc: doc, prodAtApi: api };
}
// v542 : CoTech (src/cotech.js) — save(kind, item) écrit un sujet, une action ou une séance ; remove(kind, id) l'efface
export function useCotech(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(COTECH_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("cotech (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  // v573 : lastId = élément modifié (la règle Firestore vérifie les droits de celui-là : sujet proposé par soi, action dont on est porteur)
  const save = useCallback(async (kind, item) => { try { await setDoc(COTECH_DOC_REF(), { [kind]: { [item.id]: item }, lastId: item.id }, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement CoTech : " + e.message); return false; } }, []);
  const remove = useCallback(async (kind, id) => { try { await setDoc(COTECH_DOC_REF(), { [kind]: { [id]: deleteField() }, lastId: id }, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de la suppression : " + e.message); return false; } }, []);
  const merge = useCallback(async patch => { try { await setDoc(COTECH_DOC_REF(), patch, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'import CoTech : " + e.message); return false; } }, []); // v543
  return [doc, save, remove, merge];
}
// v562 : accueil personnel — { layout } dans planning/homeMe_<adresse> ; save(null) revient à l'accueil du poste
export function useHomeMine(email) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!email) { setDoc0(undefined); return undefined; } return onSnapshot(HOME_ME_REF(email), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("accueil personnel (lecture) :", e && e.message); setDoc0({}); }); }, [email]);
  const save = useCallback(async layout => { if (!email) return false; try { await setDoc(HOME_ME_REF(email), { layout: layout || null, at: new Date().toISOString() }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement de votre accueil : " + e.message); return false; } }, [email]);
  return [doc, save];
}
// v557 : retours sur les pages (ampoule) — items { id: { type, t, page, pageT, screen, role, by, byName, at, done } } ; send ajoute, save met à jour
export function useRetours(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(RETOURS_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("retours (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  const save = useCallback(async item => { try { await setDoc(RETOURS_DOC_REF(), { items: { [item.id]: item } }, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'envoi du retour : " + e.message); return false; } }, []);
  return [doc, save];
}
// v444 : usage du site. logUsage ajoute 1 à « poste|page » de la semaine, une fois par page et par jour sur ce poste ; jamais sur
// localhost (qui écrit dans la base de production) ni dans la galerie. Un échec d'écriture est silencieux : ce n'est qu'une mesure.
export function logUsage(role, page) {
  if (typeof window === "undefined" || !page || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || !shouldLog(page, window.sessionStorage)) return;
  setDoc(USAGE_DOC_REF(), { w: { [weekKey()]: { [usageField(role, page)]: increment(1) } } }, { merge: true }).catch(e => console.warn("usage (écriture) :", e && e.message));
}
// lu une fois, à l'ouverture du panneau (propriétaire) : undefined = en cours, null = rien
export function useUsage(on) {
  const [doc, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return; let live = true; getDoc(USAGE_DOC_REF()).then(s => { if (live) setDoc0(s.exists() ? s.data() : null); }).catch(e => { console.warn("usage (lecture) :", e && e.message); if (live) setDoc0(null); }); return () => { live = false; }; }, [on]);
  return doc;
}
// v529 : livrables demandés au Produit — planning/livrables { items: { id: livrable } }, un livrable s'écrit en entier (tout compte ENOGIA)
export function useLivrables(currentUser, authorName) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!currentUser) return undefined;
    return onSnapshot(LIVRABLES_DOC_REF(), s => setDoc0(s.exists() ? s.data() : { items: {} }), e => { console.warn("livrables (lecture) :", e && e.message); setDoc0(null); }); }, [currentUser]);
  const api = useMemo(() => {
    const stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    const put = async (id, v) => { const st = stamp();
      try { await updateDoc(LIVRABLES_DOC_REF(), new FieldPath("items", id), v, "updatedAt", st.updatedAt, "updatedBy", st.updatedBy); return true; }
      catch (e) { let err = e; if (e && e.code === "not-found") { try { await setDoc(LIVRABLES_DOC_REF(), { items: { [id]: v }, ...st }, { merge: true }); return true; } catch (e2) { err = e2; } }
        console.error(err); notify("Enregistrement du livrable impossible : " + err.message); return false; } };
    return { save: l => put(l.id, l), remove: id => put(id, deleteField()) };
  }, [authorName]);
  return { livDoc: doc, livApi: api };
}
// v670 : KPI › Capacité — valeurs fixées du simulateur (propriétaire et admins, CA et prix)
// galerie (?demo, développement) = mémoire seulement, jamais la base
const capDemo = () => { try { return process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).has("demo"); } catch (e) { return false; } };
const deepMerge = (a, b) => { const o = { ...(a || {}) }; Object.keys(b || {}).forEach(k => { const v = b[k]; o[k] = v && typeof v === "object" && !Array.isArray(v) ? deepMerge(o[k], v) : v; }); return o; };
// v832 : Demander au Cockpit — documents, questions sans réponse, signalements (lu par les admins de la page seulement ; écrit par la fonction serveur)
export function useAssistantDoc(on) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!on) { setDoc0(null); return undefined; } return onSnapshot(ASSISTANT_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("assistant (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  return doc;
}
export function useCapacite(on, authorName) {
  const [doc, setDoc0] = useState(null), demo = capDemo();
  useEffect(() => { if (!on) return undefined; if (demo) { setDoc0(d => d || {}); return undefined; }
    return onSnapshot(CAPACITE_DOC_REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("capacite (lecture) :", e && e.message); setDoc0({}); }); }, [on, demo]);
  const save = useCallback(async patch => { if (demo) { setDoc0(d => deepMerge(d, patch)); return true; } try { await setDoc(CAPACITE_DOC_REF(), { ...patch, updatedAt: new Date().toISOString(), updatedBy: authorName || "" }, { merge: true }); return true; }
    catch (e) { console.error(e); notify("Erreur lors de l'enregistrement (Capacité) : " + e.message); return false; } }, [authorName, demo]);
  return [doc, save];
}
export function useTransports(currentUser) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!currentUser) return undefined;
    return onSnapshot(TRANSPORTS_DOC_REF(), s => setDoc0(s.exists() ? s.data() : null), e => { console.warn("transports (lecture) :", e && e.message); setDoc0(null); }); }, [currentUser]);
  return doc;
}
export function useCashinProduit(currentUser) {
  const [doc, setDoc0] = useState(null);
  useEffect(() => { if (!currentUser) return undefined;
    return onSnapshot(CASHIN_PRODUIT_REF(), s => setDoc0(s.exists() ? s.data() : { items: [] }), e => { console.warn("cashinProduit (lecture) :", e && e.message); setDoc0(null); }); }, [currentUser]);
  return doc;
}
export function useCashinSync(canCash, currentUser) {
  const [,setCashinVer]=useState(0);
  const cashStoreVer=useCashin();
  const lastSharedRef=useRef("");
  // v210 : propriétaire et admins lisent le Cash in complet (ci-dessous) ; les autres comptes n'y ont pas accès.
  useEffect(()=>{ if(canCash) return; setCashinDoc(null); setCashinLinks(null); setCashinVer(v=>v+1); },[canCash]);
  // Super admin : publie (avec un léger délai, seulement si le contenu a changé) la copie réduite du Cash in pour les administrateurs.
  useEffect(()=>{
    if(!canCash) return;
    const d=getCashinDoc(); if(!d) return;
    const ordo=getOrdoPjs(); if(!ordo.length) return;
    const keys=new Set(); ordo.forEach(pj=>cashGroupsFor(pj).forEach(g=>keys.add(g.pj)));
    const payload=buildSharedCashin(d,getCashinLinks(),keys);
    const h=JSON.stringify(payload);
    if(h===lastSharedRef.current) return;
    const t=setTimeout(()=>{
      setDoc(CASHIN_SHARED_REF(),{...payload,updatedAt:new Date().toISOString(),updatedBy:(currentUser&&currentUser.email)||""})
        .then(()=>{lastSharedRef.current=h;}).catch(e=>console.warn("Publication du Cash in pour les admins impossible :", e&&e.code));
    },2000);
    return ()=>clearTimeout(t);
  },[canCash,cashStoreVer]); // eslint-disable-line react-hooks/exhaustive-deps -- le contenu est lu par des refs ; seulement quand le droit ou la version changent
  useEffect(()=>{
    if(!canCash){ return; }
    const unsub = onSnapshot(CASHIN_DOC_REF(), (snap)=>{
      setCashinDoc(snap.exists()?snap.data():null); setCashinVer(v=>v+1);
    }, (err)=>{
      console.error("Erreur Firestore (cashin):", err);
      setCashinDoc(null); setCashinVer(v=>v+1);
    });
    const unsubL = onSnapshot(CASHIN_LINKS_REF(), (snap)=>{
      setCashinLinks(snap.exists()?(snap.data().links||{}):{}); setCashinVer(v=>v+1);
    }, (err)=>{
      console.error("Erreur Firestore (cashinLinks):", err);
      setCashinLinks({}); setCashinVer(v=>v+1);
    });
    return ()=>{unsub();unsubL();};
  },[canCash]);
}

// v262 : Achats / Appro — même principe que Production turbines : lu par les comptes connectés (pour savoir qui a accès),
// écrit élément par élément (fusion) par le propriétaire et les adresses de la liste « access » (règles Firestore)
export function useAchats(currentUser, authorName) {
  const [achatsDoc, setAchatsDoc] = useState(null);
  useEffect(() => {
    if (!currentUser) return undefined;
    return onSnapshot(ACHATS_DOC_REF(), snap => later(setAchatsDoc)(snap.exists() ? snap.data() : {}), err => { console.warn("achats (lecture) :", err && err.message); setAchatsDoc({}); });
  }, [currentUser]);
  const achatsApi = useMemo(() => {
    const R = ACHATS_DOC_REF, stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: authorName || "" });
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement (Achats / Appro) : " + e.message); return false; };
    logWho(authorName);
    // v712 : journal — une ligne d'achat se note sur son PJ, une commande (PO) sur les PJ de ses lignes
    const jot = (c, id, data) => { const d = achatsDoc || {}, cur = (d[c] || {})[id];
      if (c === "lignes") { const l = data || cur; const pj = achatsPjOfLine(d, l); const nm = String((l && (l.designation || l.ref)) || "Ligne").slice(0, 40); LOG.add("achats|l|" + id, pj, "achats", cur, data, data ? nm : nm + " (supprimée)"); }
      if (c === "po") { const p = data || cur || {}; achatsPjsOfPo(d, id).forEach(pj => LOG.add("achats|p|" + id + "|" + pj, pj, "achats", cur, data, "PO " + String(p.numero || id).slice(0, 30))); } };
    const setField = async (k, v) => { try { await updateDoc(R(), { [k]: v, ...stamp() }); } catch (e) { await setDoc(R(), { [k]: v, ...stamp() }, { merge: true }); } return true; };
    return {
      put: async (c, id, data) => { jot(c, id, data); try { await setDoc(R(), { [c]: { [id]: data }, ...stamp() }, { merge: true }); const cur = (achatsDoc && achatsDoc[c] && achatsDoc[c][id]) || {}; const gone = Object.keys(cur).filter(k => !(k in data)); if (gone.length) await updateDoc(R(), Object.fromEntries(gone.map(k => [c + "." + id + "." + k, deleteField()]))); return true; } catch (e) { return fail(e); } },
      del: async (c, id) => { jot(c, id, null); try { await updateDoc(R(), { [c + "." + id]: deleteField(), ...stamp() }); return true; } catch (e) { return fail(e); } },
      setParams: async p => { try { return await setField("params", p); } catch (e) { return fail(e); } },
      setAccess: async list => { try { return await setField("access", list); } catch (e) { return fail(e); } },
    };
  }, [authorName, achatsDoc]);
  return { achatsDoc, achatsApi };
}

// v574 : Production ORC — collections orc_<nom> (beta_orc_<nom> en bêta), mêmes identifiants que l'app d'origine.
// Les petites collections (ORC_LIVE) se lisent en direct tant que la page est ouverte ; photos, modèles 3D et qualité se lisent
// à la demande (api.get / api.list). Toute écriture passe par safeOrc ; l'import (propriétaire) écrit par lots de 400.
export function useProdOrc(on, authorName) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!on) { setData(null); return undefined; }
    let alive = true; const acc = {}; let pending = ORC_LIVE.length;
    const unsubs = ORC_LIVE.map(c => onSnapshot(fsCollection(db, orcCollName(c, DOC_PFX)), s => {
      const m = {}; s.forEach(d => { m[d.id] = decOrc(d.data()); }); acc[c] = m;
      if (pending > 0 && !("_" + c in acc)) { acc["_" + c] = 1; pending--; }
      if (alive && pending <= 0) setData(Object.fromEntries(ORC_LIVE.map(k => [k, acc[k] || {}])));
    }, e => { console.warn("orc_" + c + " (lecture) :", e && e.message); acc[c] = {}; if (!("_" + c in acc)) { acc["_" + c] = 1; pending--; } if (alive && pending <= 0) setData(Object.fromEntries(ORC_LIVE.map(k => [k, acc[k] || {}]))); }));
    return () => { alive = false; unsubs.forEach(u => u()); };
  }, [on]);
  const api = useMemo(() => {
    const ref = (c, id) => doc(db, orcCollName(c, DOC_PFX), String(id));
    const fail = e => { console.error(e); notify("Erreur lors de l'enregistrement (Production ORC) : " + e.message); return false; };
    return {
      put: async (c, id, value) => { const r = safeOrc(c, id, value); if (r.error) { notify(r.error); return false; } try { await setDoc(ref(c, id), encOrc(r.value)); return true; } catch (e) { return fail(e); } },
      del: async (c, id) => { const r = safeOrc(c, id, null); if (r.error) { notify(r.error); return false; } try { await deleteDoc(ref(c, id)); return true; } catch (e) { return fail(e); } },
      get: async (c, id) => { if (!ORC_COLLS.includes(c) || !okOrcId(id)) return null; try { const s = await getDoc(ref(c, id)); return s.exists() ? decOrc(s.data()) : null; } catch (e) { console.warn(e); return null; } },
      list: async c => { if (!ORC_COLLS.includes(c)) return {}; try { const s = await getDocs(fsCollection(db, orcCollName(c, DOC_PFX))); const m = {}; s.forEach(d => { m[d.id] = decOrc(d.data()); }); return m; } catch (e) { console.warn(e); return {}; } },
      // import (propriétaire) : écrit [id, document] par lots ; onStep(n) après chaque lot
      importDocs: async (c, entries, onStep) => {
        let n = 0;
        for (let i = 0; i < entries.length; i += 400) {
          const b = writeBatch(db); let bytes = 0;
          entries.slice(i, i + 400).forEach(([id, v]) => { b.set(ref(c, id), encOrc(v)); bytes += JSON.stringify(v).length; });
          if (bytes > 9000000) { for (const [id, v] of entries.slice(i, i + 400)) { await setDoc(ref(c, id), encOrc(v)); n++; if (onStep) onStep(n); } continue; } // lot trop lourd (photos) : un par un
          await b.commit(); n += Math.min(400, entries.length - i); if (onStep) onStep(n);
        }
        return n;
      },
      by: authorName || "",
    };
  }, [authorName]);
  return { orcData: data, orcApi: api };
}
