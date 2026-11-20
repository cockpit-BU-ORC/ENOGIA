// v459 (« Toute la partie 4 » : filtres mémorisés et vues sauvegardées dans la Liste) : état des filtres sous une forme qui se range —
// pour les listes fermées (états, gammes, mois) on garde ce qui est DÉCOCHÉ, pour qu'un état ou une gamme ajoutés plus tard apparaissent
// d'eux-mêmes ; pour les listes ouvertes (PJ, projets, pays, chefs) on garde le choix fait, ou rien si tout est affiché.
// Rangé sur le poste : enogia_list_filters (les filtres en cours, retrouvés en revenant) et enogia_list_views (les vues nommées).
// Logique pure, sans React.
import { ALL_GAMMES, ALL_ETATS, MONTHS } from "./pjMeta";

export const CLOSED = { selEtats: ALL_ETATS, selGammes: ALL_GAMMES, selMoisArrivee: MONTHS, selMoisTests: MONTHS, selMoisFinProd: MONTHS, selMoisDepart: MONTHS };
export const OPEN = ["selPJs", "selProjets", "selPays", "selChefs"];
export const DEFAULT_SNAP = { off: { selEtats: ["SLOT_LIBRE", "SHIPPED"] }, inc: {}, drift: false };
const LABEL = { selEtats: "état", selGammes: "gamme", selMoisArrivee: "mois d'arrivée", selMoisTests: "mois des tests", selMoisFinProd: "mois de fin de production", selMoisDepart: "mois de départ", selPJs: "PJ", selProjets: "projet", selPays: "pays", selChefs: "chef de projet" };

export function snapOf(f) {
  const o = { off: {}, inc: {}, drift: !!f.onlyDrift };
  Object.entries(CLOSED).forEach(([k, all]) => { const off = all.filter(x => !(f[k] && f[k].has(x))); if (off.length) o.off[k] = off; });
  OPEN.forEach(k => { if (f[k]) o.inc[k] = [...f[k]].sort(); });
  return o;
}
// valeurs à poser dans les filtres pour un état rangé : { selEtats: Set, …, selPJs: Set | null, onlyDrift }
export function setsOf(snap) {
  const s = snap || DEFAULT_SNAP, out = { onlyDrift: !!s.drift };
  Object.entries(CLOSED).forEach(([k, all]) => { const off = new Set((s.off || {})[k] || []); out[k] = new Set(all.filter(x => !off.has(x))); });
  OPEN.forEach(k => { const L = (s.inc || {})[k]; out[k] = Array.isArray(L) ? new Set(L) : null; });
  return out;
}
const norm = s => JSON.stringify([Object.keys(CLOSED).map(k => ((s.off || {})[k] || []).slice().sort()), OPEN.map(k => ((s.inc || {})[k] ? s.inc[k].slice().sort() : null)), !!s.drift]);
export const sameSnap = (a, b) => norm(a || DEFAULT_SNAP) === norm(b || DEFAULT_SNAP);
// filtres qui s'écartent de l'affichage de départ, en clair : ["état", "pays", "en dérive seulement"]
export function activeFilters(snap) {
  const s = snap || DEFAULT_SNAP, out = [];
  Object.keys(CLOSED).forEach(k => { if (JSON.stringify(((s.off || {})[k] || []).slice().sort()) !== JSON.stringify(((DEFAULT_SNAP.off || {})[k] || []).slice().sort())) out.push(LABEL[k]); });
  OPEN.forEach(k => { if ((s.inc || {})[k]) out.push(LABEL[k]); });
  if (s.drift) out.push("en dérive seulement");
  return out;
}

const read = (store, key, def) => { try { const v = JSON.parse(store.getItem(key) || "null"); return v == null ? def : v; } catch (e) { return def; } };
const write = (store, key, v) => { try { store.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } };
const ls = () => (typeof window !== "undefined" ? window.localStorage : null);
export const FILTERS_KEY = "enogia_list_filters", VIEWS_KEY = "enogia_list_views";
export const loadFilters = (store = ls()) => (store ? read(store, FILTERS_KEY, null) : null);
export const saveFilters = (snap, store = ls()) => (store ? write(store, FILTERS_KEY, snap) : false);
export const loadViews = (store = ls()) => { const L = store ? read(store, VIEWS_KEY, []) : []; return Array.isArray(L) ? L.filter(v => v && v.name && v.snap) : []; };
// enregistre une vue (même nom = remplacée), 20 au plus ; rend la nouvelle liste
export function addView(list, name, snap) { const n = String(name || "").trim().slice(0, 40); if (!n) return list || []; return [{ name: n, snap }, ...(list || []).filter(v => v.name.toLowerCase() !== n.toLowerCase())].slice(0, 20); }
export const removeView = (list, name) => (list || []).filter(v => v.name !== name);
export const saveViews = (list, store = ls()) => (store ? write(store, VIEWS_KEY, list) : false);
