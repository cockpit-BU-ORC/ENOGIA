import { initializeApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCyjPOwC5m4o3jN3DMesx5g3LbixVX7Nrk",
  authDomain: "enogia-planning.firebaseapp.com",
  projectId: "enogia-planning",
  storageBucket: "enogia-planning.firebasestorage.app",
  messagingSenderId: "581496779121",
  appId: "1:581496779121:web:c30b5f936e8cde910ac6d0",
  measurementId: "G-8195RSYM8B"
};

export const app = initializeApp(firebaseConfig); // v395 : exporté pour Firebase Storage (photos, chargé à la demande)
// ignoreUndefinedProperties : un champ « undefined » (ex. groupPjs d'un retard sur un seul PJ) est ignoré au lieu de faire échouer l'enregistrement.
// v714 (audit V690, §7 n° 5 « mode atelier hors ligne ») : cache local persistant (IndexedDB, plusieurs onglets) — sans réseau, la
// tablette garde le planning, la fiche de lancement de fab et le reste déjà lus, et les modifications attendent sur l'appareil pour
// partir au retour du réseau (même après un rechargement). Navigateur sans IndexedDB (navigation privée, tests) : cache en mémoire.
// v856 : la galerie (?demo) reste en mémoire — ouverte par dizaines dans des cadres (relevés), elle faisait échouer le cache partagé
// entre onglets de Firestore 10.14 (« INTERNAL ASSERTION FAILED: Unexpected state ») ; elle ne lit ni n’écrit la base.
const isGallery = typeof window !== "undefined" && /[?&]demo(?:[=&]|$)/.test(window.location.search);
const canPersist = typeof window !== "undefined" && typeof indexedDB !== "undefined" && !isGallery;
export const PERSISTENT_CACHE = canPersist;
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: canPersist ? persistentLocalCache({ tabManager: persistentMultipleTabManager() }) : memoryLocalCache() });

// ── Authentification ───────────────────────────────────────────
// Connexion restreinte aux comptes Google du domaine @enogia.com.
export const ALLOWED_EMAIL_DOMAIN = "enogia.com";

export const auth = getAuth(app);
// v454 : identifiant client Web de Google (console Firebase › Authentication › Google › Configuration du SDK Web), fourni par Gabriel.
// Ce n'est pas un secret : il identifie le site auprès de Google pour la petite carte de connexion (googleOneTap.js).
export const GOOGLE_CLIENT_ID = "581496779121-14k88u08706qqh7q78u6asns2vmlaant.apps.googleusercontent.com";

export const googleProvider = new GoogleAuthProvider();
// "hd" pré-filtre le picker de comptes Google sur le domaine enogia.com
// (confort d'usage ; le contrôle de sécurité réel est fait après connexion,
// dans App.js, car ce paramètre peut être contourné côté client).
googleProvider.setCustomParameters({ hd: ALLOWED_EMAIL_DOMAIN, prompt: "select_account" });
