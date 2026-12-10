// v752 : versions du livret de configuration. Un seul livret commun (planning/testbook, champ v = n° de la version commune) ;
// chaque version enregistrée est gardée telle quelle dans planning/testbook_v<N> (texte seulement, les images restent dans
// testbook_img_<clé>). Un PJ suit la version commune, sauf s'il a choisi sa propre version (plans[PJ].book.v = N).
// testbook.top = plus grand n° déjà donné (commune ou propre à un PJ) ; testbook.log = [{ v, at, by, note, pj }] (le plus récent en dernier).
// Fonctions pures, testées (src/bookVersions.test.js).
export const LOG_MAX = 80;
export const curVersion = doc => (doc && doc.v) || 1;
export const nextVersion = doc => Math.max((doc && doc.top) || 0, curVersion(doc)) + 1;
// Ce qui part dans planning/testbook_v<N> : le texte du livret, sans son journal
export const snapOf = b => ({ title: (b && b.title) || "", ref: (b && b.ref) || "", chapters: (b && b.chapters) || [], images: (b && b.images) || {}, ...(b && b.noNum ? { noNum: true } : {}) }); // v796 : noNum = titres sans numéro
export const pushLog = (log, e, max = LOG_MAX) => [...(Array.isArray(log) ? log : []), e].slice(-max);

// Écart entre deux livrets, étape par étape (l'identifiant d'une étape ne change jamais)
export function bookDiff(a, b) {
  const map = x => { const m = new Map(); ((x && x.chapters) || []).forEach(c => c.steps.forEach(s => m.set(s.id, JSON.stringify([c.id, s.title, s.blocks])))); return m; };
  const A = map(a), B = map(b); let added = 0, removed = 0, changed = 0;
  B.forEach((v, id) => { if (!A.has(id)) added++; else if (A.get(id) !== v) changed++; });
  A.forEach((v, id) => { if (!B.has(id)) removed++; });
  const order = (x => ((x && x.chapters) || []).map(c => c.id + ":" + c.title + ":" + c.steps.map(s => s.id).join(",")).join("|"));
  const num = !!(a && a.noNum) === !!(b && b.noNum) ? "" : b && b.noNum ? "off" : "on";
  return { added, removed, changed, moved: !added && !removed && order(a) !== order(b), num };
}
export function diffWords(d) {
  const p = (n, w) => n + " étape" + (n > 1 ? "s" : "") + " " + w + (n > 1 ? "s" : "");
  const parts = [d.changed && p(d.changed, "modifiée"), d.added && p(d.added, "ajoutée"), d.removed && p(d.removed, "supprimée")].filter(Boolean);
  return parts.length ? parts.join(", ") : d.moved ? "ordre ou titres des chapitres changés" : d.num ? "numéros des titres " + (d.num === "off" ? "retirés" : "remis") : "aucun changement de contenu";
}

// PJ qui ont leur propre version : [{ pj, v }], triés par PJ
export const pinnedOf = plans => Object.entries(plans || {}).filter(([, p]) => p && p.book && p.book.v).map(([pj, p]) => ({ pj, v: p.book.v })).sort((x, y) => x.pj.localeCompare(y.pj, "fr", { numeric: true }));
// Version suivie par un PJ : la sienne si elle existe, sinon la commune
export const versionOfPj = (doc, plan) => (plan && plan.book && plan.book.v) || curVersion(doc);
// Réglage du PJ après un enregistrement : sa propre version (pj) ou retour à la commune (v retiré)
export function pinPlan(plan, v) {
  const bk = { ...((plan && plan.book) || {}) };
  if (v) bk.v = v; else delete bk.v;
  return { ...(plan || {}), book: bk };
}
// Ce qu'écrit un enregistrement (useTestBook et la galerie) : n° v, instantané de la version, première version à garder (origin),
// livret commun après coup (next) ; pj = version propre à ce PJ (le livret commun ne change pas, seuls top et log bougent : patch)
export function saveSteps(cur, b, opt, at, by) {
  const c = cur || {}, o = opt || {}, v = nextVersion(c), pj = o.pj || null, note = o.note || diffWords(bookDiff(c, b));
  const log = pushLog(c.log, { v, at, by, note, ...(pj ? { pj } : {}) });
  const origin = !c.v && (c.chapters || []).length ? { ...snapOf(c), at: c.at || at, by: c.by || "", note: "Version d'origine" } : null;
  const snap = { ...snapOf(b), at, by, note, ...(pj ? { pj } : {}) };
  return { v, pj, origin, snap, patch: pj ? { top: v, log } : null, next: pj ? { ...c, top: v, log } : { ...snapOf(b), v, top: v, log, at, by } };
}
