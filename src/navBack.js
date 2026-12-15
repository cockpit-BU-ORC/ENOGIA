// v671 (demandé : « quand je clique sur roue, ça m'ouvre la page Turbines mais je n'ai pas de moyen de revenir en arrière rapidement ») :
// retour vers la page d'où l'on vient. Une page qui en ouvre une autre pose { label, view, mgrTab, at, before } ; App montre « ← Retour
// au … » tant qu'on est sur la page `at`. Le passeport ouvert est remis par reopenPass / takePassPj (MachinesHub).
import { useSyncExternalStore } from "react";

let back = null;
const subs = new Set();
export const setNavBack = b => { back = b || null; subs.forEach(f => f()); };
export const useNavBack = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => back);

let passPj = null;
let passPage = null; // v844 : page du passeport à ouvrir (ex. « album » depuis la RAI en fenêtre)
export const reopenPass = (pj, page) => { passPj = pj || null; passPage = page || null; };
export const takePassPage = () => { const p = passPage; passPage = null; return p; };
export const peekPassPj = () => passPj;
export const takePassPj = () => { const p = passPj; passPj = null; return p; };
// v858 (demandé : « au téléphone, la RAI change de page des fois ») : passeport ouvert gardé pour l'onglet ; si le téléphone recharge le site
// (souvent après l'appareil photo), Passeport ORC rouvre la même machine (30 min au plus)
const OPEN_K = "enogia_pass_open";
export const keepPassPj = pj => { try { sessionStorage.setItem(OPEN_K, JSON.stringify({ pj, t: Date.now() })); } catch (e) { /* rien */ } };
export const forgetPassPj = () => { try { sessionStorage.removeItem(OPEN_K); } catch (e) { /* rien */ } };
export const openPassPj = () => { try { const o = JSON.parse(sessionStorage.getItem(OPEN_K) || "null"); return o && o.pj && Date.now() - o.t < 30 * 60e3 ? o.pj : null; } catch (e) { return null; } };
