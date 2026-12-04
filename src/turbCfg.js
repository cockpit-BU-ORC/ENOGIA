// v662 (demandé : « toutes les informations des turbines sont dans la page Turbines et/ou dans les fiches projets, tout doit discuter » ;
// « il doit bien y avoir une communication entre fiche projet et besoin turbine sur la configuration de la turbine (roues, injecteur et bouchages) »).
// Une seule configuration turbine par PJ, lue partout de la même façon :
//   1. la fiche de lancement de fab (L.inj : roue, injecteur, plugs) fait foi dès qu'elle est remplie (V643) ;
//   2. sinon ce qui est prévu dans la fiche projet = Besoins turbines (meta.turbRoue / turbInj / turbInjB, même champ des deux côtés) ;
//   3. sinon ce que la page Turbines a monté.
// Tout choix fait dans la fiche de lancement de fab (ou le passeport) est recopié dans la fiche projet : les Besoins turbines le voient.
// Petit module sans dépendance lourde (lu par useAppData / App via setTurbMetaSaver).
import { getPjMeta } from "./pjMeta";

export const TURB_HOLES = 8; // trous de l'injecteur (= HOLES de launchFab.js)
const plugsArr = L => (L && L.inj && Array.isArray(L.inj.plugs) ? L.inj.plugs : null);
export const plugN = L => { const p = plugsArr(L); return p ? p.filter(Boolean).length : null; };
// motif de trous pour un nombre de bouchages : garde les trous déjà bouchés, ajoute / retire par la fin
export function plugsFor(L, n, holes = TURB_HOLES) {
  const H = Math.max(1, +holes || TURB_HOLES), p = Array.from({ length: H }, (_, i) => !!(plugsArr(L) || [])[i]), k = Math.max(0, Math.min(H, Math.round(+n || 0)));
  let c = p.filter(Boolean).length;
  for (let i = H - 1; i >= 0 && c > k; i--) if (p[i]) { p[i] = false; c--; }
  for (let i = 0; i < H && c < k; i++) if (!p[i]) { p[i] = true; c++; }
  return p;
}
// v665 (« mon nombre de bouchages dépend de l'injecteur, se rapprocher de la prod turbines ») : ouvertures d'un injecteur d'après le stock
// de Production turbines (planning/prodTurbines.injecteurs[].ouvertures, ex. MT EDP = 11) ; 0 = inconnu. Comme la production, on bouche
// au plus ouvertures − 1 (il reste au moins une ouverture).
const U = v => String(v == null ? "" : v).trim().toUpperCase();
export function injHoles(prodDoc, ref) {
  if (!prodDoc || !U(ref)) return 0;
  const r = Object.values(prodDoc.injecteurs || {}).find(x => x && U(x.ref) === U(ref));
  return r ? +r.ouvertures || 0 : 0;
}
// { holes : trous dessinés, max : bouchages au plus, known : ouvertures lues dans Production turbines }
export const holesInfo = (prodDoc, ref) => { const o = injHoles(prodDoc, ref); return o > 0 ? { holes: o, max: o - 1, known: true } : { holes: TURB_HOLES, max: TURB_HOLES, known: false }; };
const s = v => String(v == null ? "" : v).trim();
// v667 (« la vraie info et unique vérité doit être dans la page Turbines, les autres pages vont chercher l'info dans Turbines ») :
// roue, injecteur, bouchages d'un PJ = { v, src } — src "tur" (monté, Production turbines) › "fp" (prévu dans Turbines › Besoins, même
// champ que la fiche projet) › "old" (ancienne saisie de la fiche de lancement de fab, en attendant d'être reprise dans Turbines) › "".
// Ces valeurs ne se modifient que dans la page Turbines ; les autres pages les lisent ici.
export function turbCfgOf(L, meta, mounted) {
  const inj = (L && L.inj) || {}, m = meta || {}, t = mounted || {};
  const pick = (a, b, c) => (s(a) ? { v: s(a), src: "tur" } : s(b) ? { v: s(b), src: "fp" } : s(c) ? { v: s(c), src: "old" } : { v: "", src: "" });
  const n = plugN(L);
  const nb = t.bouches != null ? { v: +t.bouches, src: "tur" } : m.turbInjB != null ? { v: +m.turbInjB, src: "fp" } : n != null && n > 0 ? { v: n, src: "old" } : { v: 0, src: "" };
  return { roue: pick(t.roue, m.turbRoue, inj.roue), injecteur: pick(t.inj, m.turbInj, inj.injecteur), bouchages: nb };
}
// ce qu'un changement de la fiche de lancement de fab doit recopier dans la fiche projet (seulement ce qui a changé)
export function turbPatchFromLaunch(prev, next, meta) {
  const a = (prev && prev.inj) || {}, b = (next && next.inj) || {}, m = meta || {}, out = {};
  if (s(b.roue) !== s(a.roue) && s(b.roue) && s(b.roue) !== s(m.turbRoue)) out.turbRoue = s(b.roue);
  if (s(b.injecteur) !== s(a.injecteur) && s(b.injecteur) && s(b.injecteur) !== s(m.turbInj)) out.turbInj = s(b.injecteur);
  const na = plugN(prev), nb = plugN(next);
  if (nb != null && nb !== na) { const want = nb > 0 ? nb : null; if (want !== (m.turbInjB == null ? null : +m.turbInjB)) out.turbInjB = want; }
  return out;
}
let saver = null;
export const setTurbMetaSaver = fn => { saver = typeof fn === "function" ? fn : null; };
export async function syncTurbFromLaunch(pj, prev, next) {
  if (!saver || !pj) return false;
  const p = turbPatchFromLaunch(prev, next, getPjMeta(pj));
  if (!Object.keys(p).length) return false;
  try { await saver(pj, p); return true; } catch (e) { console.warn("configuration turbine → fiche projet :", e && e.message); return false; }
}
// v671 (demandé : « je veux valider la roue sur place, pas ouvrir la page Turbines ») : le prévu (même champ que Turbines › Besoins et la
// fiche projet) se règle aussi depuis le passeport et Configurations ; ce que Turbines a monté reste prioritaire à la lecture.
export const TURB_META_KEY = { roue: "turbRoue", injecteur: "turbInj", bouchages: "turbInjB" };
export async function saveTurbPrevu(pj, patch) {
  if (!saver || !pj || !patch || !Object.keys(patch).length) return false;
  try { await saver(pj, patch); return true; } catch (e) { console.warn("configuration turbine (prévu) :", e && e.message); return false; }
}
export const TURB_SRC_LABEL = { tur: "Turbines (monté)", fp: "Turbines (prévu)", old: "ancienne saisie de la fiche de lancement de fab, à reprendre dans Turbines" };
// v667 : ce que Turbines a monté, d'après turbineOf (pjDossier) → troisième argument de turbCfgOf
export const mountedOf = turb => { const sl = (turb && turb.slots) || [], f = k => sl.map(x => x[k]).filter(Boolean)[0] || "";
  const b = sl.map(x => x.bouches).find(x => x != null); return { roue: f("roue"), inj: f("injRef"), bouches: b == null ? null : b }; };
// v694 (demandé : « relecture sur la réf et l'installé des turbines, roues et injecteurs : on se perd à comprendre ce qui est installé et
// ce qui doit être installé normalement ») : turbCfgOf mêle monté et prévu dans une seule valeur ; ici les deux sont séparés.
//   prévu = Turbines › Besoins (fiche projet), sinon l'ancienne saisie de la fiche de lancement de fab ; monté = page Turbines.
//   st : ok (monté = prévu), diff (monté ≠ prévu), wait (prévu, pas encore monté), only (monté sans rien de prévu), none (rien)
const sameT = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
export function turbPlanMount(L, meta, mounted) {
  const inj = (L && L.inj) || {}, m = meta || {}, t = mounted || {}, n = plugN(L);
  const one = (pv, old, mo) => { const p = s(pv) ? { v: s(pv), src: "fp" } : s(old) ? { v: s(old), src: "old" } : { v: "", src: "" }, mv = s(mo);
    return { prevu: p, monte: mv, st: mv ? (p.v ? (sameT(mv, p.v) ? "ok" : "diff") : "only") : p.v ? "wait" : "none" }; };
  return { roue: one(m.turbRoue, inj.roue, t.roue), injecteur: one(m.turbInj, inj.injecteur, t.inj),
    bouchages: one(m.turbInjB != null ? String(m.turbInjB) : "", n != null && n > 0 ? String(n) : "", t.bouches != null ? String(t.bouches) : "") };
}
// phrase sous la valeur prévue : où en est le montage
export const turbPmText = x => !x ? "" : x.st === "ok" ? "monté, conforme au prévu" : x.st === "diff" ? "monté : " + x.monte + " (≠ prévu)" : x.st === "wait" ? "prévu" + (x.prevu.src === "old" ? " (ancienne saisie, à reprendre dans Turbines)" : " dans Turbines") + " · pas encore monté" : x.st === "only" ? "monté, rien de prévu dans Turbines" : "à prévoir dans Turbines › Besoins";
