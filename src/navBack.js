// v671 (demandé : « quand je clique sur roue, ça m'ouvre la page Turbines mais je n'ai pas de moyen de revenir en arrière rapidement ») :
// retour vers la page d'où l'on vient. Une page qui en ouvre une autre pose { label, view, mgrTab, at, before } ; App montre « ← Retour
// au … » tant qu'on est sur la page `at`. Le passeport ouvert est remis par reopenPass / takePassPj (MachinesHub).
import { useSyncExternalStore } from "react";

let back = null;
const subs = new Set();
export const setNavBack = b => { back = b || null; subs.forEach(f => f()); };
export const useNavBack = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => back);

let passPj = null;
export const reopenPass = pj => { passPj = pj || null; };
export const peekPassPj = () => passPj;
export const takePassPj = () => { const p = passPj; passPj = null; return p; };
