// v714 (audit V690, §7 n° 5) : mode atelier hors ligne — compagnon du cache persistant de Firestore (firebase.js).
//  · un autre compte qui se connecte sur l'appareil part d'un cache vide (la tablette d'atelier est partagée : le cache d'une personne
//    ne doit pas s'afficher chez une autre, même un instant avant la réponse du serveur) ;
//  · « Se déconnecter » attend l'envoi des modifications (ou demande confirmation hors ligne), puis vide le cache de l'appareil ;
//  · au retour du réseau, un message dit que les modifications faites hors ligne partent.
import { clearIndexedDbPersistence, terminate, waitForPendingWrites } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { db, auth, PERSISTENT_CACHE } from "./firebase";
import { mustClearCache } from "./cacheUser";
import { forget as forgetOffline } from "./offlineLogin"; // v869

export const CACHE_UID_KEY = "enogia_cache_uid";
export const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;


async function clearCache() {
  try { await clearIndexedDbPersistence(db); return true; }
  catch (e) { try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e2) { /* autre onglet ouvert : tant pis */ } window.location.reload(); return false; }
}
// à appeler avant d'ouvrir les lectures pour ce compte ; renvoie false si la page se recharge
export async function cacheForUser(uid) {
  if (!PERSISTENT_CACHE || !uid) return true;
  let prev = null; try { prev = localStorage.getItem(CACHE_UID_KEY); localStorage.setItem(CACHE_UID_KEY, uid); } catch (e) { return true; }
  return mustClearCache(prev, uid) ? clearCache() : true;
}

const withTimeout = (p, ms) => Promise.race([p.then(() => true), new Promise(res => setTimeout(() => res(false), ms))]);
// confirm(message) → Promise<boolean> (askConfirm de la page)
export async function signOutClean(confirm) {
  if (isOffline() && confirm && !(await confirm())) return false;
  await withTimeout(waitForPendingWrites(db), 4000);
  try { localStorage.removeItem(CACHE_UID_KEY); } catch (e) { /* rien */ }
  await signOut(auth);
  if (PERSISTENT_CACHE) { try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { /* autre onglet ouvert */ } window.location.reload(); }
  return true;
}
// v869 : 5 codes faux à la connexion sans internet — la session et les données de l'appareil sont effacées (sans attendre l'envoi)
export async function wipeDevice() {
  forgetOffline();
  try { localStorage.removeItem(CACHE_UID_KEY); } catch (e) { /* rien */ }
  try { await signOut(auth); } catch (e) { /* rien */ }
  if (PERSISTENT_CACHE) { try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { /* autre onglet ouvert */ } }
  window.location.reload();
}
// retour du réseau : résout quand les modifications en attente sont parties (au plus 30 s)
export const flushPending = () => withTimeout(waitForPendingWrites(db), 30000);
