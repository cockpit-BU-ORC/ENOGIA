// v529 (maquette v528-livrables-produit.html validée : « ok pour livrables produit, remonter les infos dans les fiches projets ») :
// livrables demandés au Produit par les chefs de projet. Document planning/livrables = { items: { id: livrable } } ;
// livrable = { id, pj, nom, note, pour, demandeAt, par, deadline, hist: [{ d, at, by, why }], livre, livreAt, livreBy }.
// v588 (demandé : « que la date de demande ne soit pas automatique… pouvoir noter un livrable avant le point de lundi ») : demandeAt est choisi
// (aujourd'hui proposé, modifiable) ; vide = noté mais pas encore demandé au Produit (« à demander »), deadline facultative dans ce cas.
// hist = les dates annoncées par le Produit, de la première à la dernière : chaque nouvelle date demande un commentaire et reste.
const day = s => new Date(String(s).slice(0, 10) + "T12:00:00");
export const daysBetween = (a, b) => Math.round((day(b) - day(a)) / 864e5);
export const histOf = l => (l && Array.isArray(l.hist) ? l.hist.filter(h => h && h.d) : []);
export const annonceOf = l => { const h = histOf(l); return h.length ? h[h.length - 1].d : null; };
export const firstAnnonce = l => { const h = histOf(l); return h.length ? h[0].d : null; };
export const isAsked = l => !!(l && l.demandeAt);
export const reportsOf = l => Math.max(0, histOf(l).length - 1);
// écart à la deadline : date annoncée (ou livrée) − deadline, en jours ; null sans date
export const deadlineGap = l => { const a = l && l.livre && l.livreAt ? l.livreAt : annonceOf(l); return a && l.deadline ? daysBetween(l.deadline, a) : null; };
// écart du livré : livraison − première date annoncée (case « Livré ») ; null tant que ce n'est pas livré
export const livEcart = l => (l && l.livre && l.livreAt && firstAnnonce(l) ? daysBetween(firstAnnonce(l), l.livreAt) : null);
// v531 (demandé : « PJ482-1, PJ482-2 et PJ482-3 = PJ482 ; cocher une option si c'est uniquement sur 1 PJ ») : une demande porte sur le
// projet (pj = PJ482) et vaut pour toutes ses machines, sauf seul = true (pj = la machine, ex. PJ482-2).
export const pjBase = pj => String(pj || "").trim().replace(/-\d+$/, "");
export const livFor = (l, pj) => !!l && (l.pj === pj || (!l.seul && l.pj === pjBase(pj)));
export const livItems = doc => Object.values((doc && doc.items) || {}).filter(x => x && x.id && !x.deleted);
// livrables d'un PJ (le document entier ou une liste déjà filtrée) : en attente d'abord, par deadline
export const livrablesOfPj = (src, pj) => {
  const L = Array.isArray(src) ? src : livItems(src);
  return L.filter(l => livFor(l, pj)).sort((a, b) => (a.livre ? 1 : 0) - (b.livre ? 1 : 0) || String(a.deadline || "9").localeCompare(String(b.deadline || "9")));
};
// chiffres du haut de la page
export function livStats(L, today) {
  const wait = L.filter(l => !l.livre && isAsked(l)), todo = L.filter(l => !l.livre && !isAsked(l)), month = String(today).slice(0, 7), wk0 = new Date(day(today) - 6 * 864e5).toLocaleDateString("sv-SE");
  const late = wait.filter(l => { const g = deadlineGap(l); return (g != null && g > 0) || (l.deadline && l.deadline < today); });
  const moved = L.filter(l => histOf(l).slice(1).some(h => String(h.at || "").slice(0, 10) >= wk0));
  const doneM = L.filter(l => l.livre && String(l.livreAt || "").slice(0, 7) === month);
  const onTime = doneM.filter(l => !l.deadline || l.livreAt <= l.deadline);
  const ec = L.map(livEcart).filter(x => x != null);
  return { wait: wait.length, todo: todo.length, late: late.length, moved: moved.length, doneM: doneM.length, onTime: onTime.length, avg: ec.length ? Math.round(ec.reduce((a, b) => a + b, 0) / ec.length * 10) / 10 : null };
}
