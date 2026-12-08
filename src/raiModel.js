// v769 (maquette v768b validée : « Modifier la RAI », comme le livret de configuration) : le modèle de la RAI — pages, familles,
// points (nom et précision après « · »), contrôlé / vérifié par, nombre de photos demandées — se modifie dans le site et s'applique
// à toutes les gammes, à certaines gammes ou à un seul PJ. Fonctions pures, testées (src/raiModel.test.js).
// Document planning/raiModel = { top, log: [{ v, at, by, note, scope }], all: { v, m }, g: { [gamme]: { v, m } }, snaps: { [v]: m } }
// m = { secs: [{ id, title, kind, groups: [{ key, name, items: [{ id, label, svc, verif, photos?, off?, hint?, el? }] }] }] }
// Règles : l'identifiant d'un point ne change jamais (les réponses des PJ y sont attachées) ; un point retiré (off) garde ses réponses,
// il est seulement caché ; une RAI signée ne change plus (sign() fige le modèle dans R.model) ; une RAI propre à un PJ = R.model.
export const LOG_MAX = 80, SNAP_MAX = 30;
export const BASE_GAMMES = ["20LT", "40LT", "100LT", "100MT", "180LT", "180MT"];

// document lu par useRaiModel (dernière lecture, comme le cache du passeport) : la RAI le lit sans qu'on le passe partout
let DOC = null;
export const setRaiModelDoc = d => { DOC = d || null; };
export const raiModelDoc = () => DOC;

export const gKey = g => String(g || "").toUpperCase().replace(/\s+/g, "");
export const gBase = g => { const m = gKey(g).match(/^(\d+(?:LT|MT))/); return m ? m[1] : gKey(g); };

// modèle d'origine (celui du code) au format m
export function modelOf(sections) {
  return { secs: (sections || []).map(s => ({ id: s.id, title: s.title, kind: s.kind,
    groups: s.groups.map(([name, L]) => ({ key: name, name, items: L.map(x => ({ ...x })) })) })) };
}
const clone = m => JSON.parse(JSON.stringify(m || { secs: [] }));

// modèle suivi par la RAI d'un PJ : { m, v, src } — src = "pj" | "figée" | "gamme 180LT" | "toutes les gammes" | "origine"
export function resolveModel(doc, gamme, R, origin) {
  if (R && R.model && R.model.m) return { m: R.model.m, v: R.model.v || 0, src: R.model.frozen ? "figée" : "pj" };
  const d = doc || {}, g = d.g || {}, k = gKey(gamme), b = gBase(gamme);
  if (k && g[k] && g[k].m) return { m: g[k].m, v: g[k].v, src: "gamme " + k };
  if (b && g[b] && g[b].m) return { m: g[b].m, v: g[b].v, src: "gamme " + b };
  if (d.all && d.all.m) return { m: d.all.m, v: d.all.v, src: "toutes les gammes" };
  return { m: origin, v: 0, src: "origine" };
}
// m → sections au format de RAI_SECTIONS (groupes [nom, points, clé]) ; les points retirés sont cachés
export function sectionsOf(m) {
  return ((m && m.secs) || []).map(s => ({ id: s.id, title: s.title, kind: s.kind,
    groups: (s.groups || []).map(gr => [gr.name, (gr.items || []).filter(x => !x.off), gr.key]).filter(([, L, key]) => L.length || key) }));
}

// nom et précision d'un point (« Multicouche · droit et positionnement »)
export const splitLabel = l => { const s = String(l || ""), i = s.indexOf(" · "); return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 3)]; };
export const joinLabel = (a, b) => (String(b || "").trim() ? String(a || "").trim() + " · " + String(b).trim() : String(a || "").trim());

// identifiant d'un point ajouté : jamais réutilisé (tous les identifiants déjà vus, y compris retirés)
export function newItemId(m, sec) {
  const ids = new Set(((m && m.secs) || []).flatMap(s => s.groups.flatMap(g => g.items.map(x => x.id))));
  let n = 1; while (ids.has("m" + sec + "-" + n)) n++;
  return "m" + sec + "-" + n;
}

// opérations de l'éditeur (renvoient un nouveau modèle)
const onSec = (m, sid, f) => { const n = clone(m); n.secs = n.secs.map(s => (s.id === sid ? f(s) : s)); return n; };
export const renameSec = (m, sid, title) => onSec(m, sid, s => ({ ...s, title }));
export const renameGroup = (m, sid, key, name) => onSec(m, sid, s => ({ ...s, groups: s.groups.map(g => (g.key === key ? { ...g, name } : g)) }));
const freeKey = (keys, name) => { let k = name, i = 2; while (keys.has(k)) k = name + " " + i++; return k; };
export const addGroup = (m, sid, name) => onSec(m, sid, s => ({ ...s, groups: [...s.groups, { key: freeKey(new Set(s.groups.map(g => g.key)), name), name, items: [] }] }));
export const setItem = (m, sid, id, patch) => onSec(m, sid, s => ({ ...s, groups: s.groups.map(g => ({ ...g, items: g.items.map(x => (x.id === id ? { ...x, ...patch } : x)) })) }));
export function addItem(m, sid, key, label, x) {
  const id = newItemId(m, sid), s0 = (m.secs.find(s => s.id === sid) || {});
  const like = (s0.groups || []).flatMap(g => g.items)[0] || {};
  return { id, m: onSec(m, sid, s => ({ ...s, groups: s.groups.map(g => (g.key === key ? { ...g, items: [...g.items, { id, label, svc: like.svc || "", verif: like.verif || "", ...(x || {}) }] } : g)) })) };
}
export function moveItem(m, sid, id, d) {
  return onSec(m, sid, s => ({ ...s, groups: s.groups.map(g => { const i = g.items.findIndex(x => x.id === id); if (i < 0) return g;
    const j = i + d; if (j < 0 || j >= g.items.length) return g; const L = [...g.items]; [L[i], L[j]] = [L[j], L[i]]; return { ...g, items: L }; }) }));
}

// écart entre deux modèles, point par point
export function modelDiff(a, b) {
  const map = m => { const r = new Map(); ((m && m.secs) || []).forEach(s => s.groups.forEach(g => g.items.forEach(x => r.set(x.id, x)))); return r; };
  const A = map(a), B = map(b); let added = 0, removed = 0, changed = 0, back = 0;
  B.forEach((x, id) => { const y = A.get(id); if (!y) { if (!x.off) added++; return; }
    if (x.off && !y.off) removed++; else if (!x.off && y.off) back++;
    else if (!x.off && JSON.stringify([x.label, x.svc, x.verif, x.photos || 0]) !== JSON.stringify([y.label, y.svc, y.verif, y.photos || 0])) changed++; });
  const names = m => JSON.stringify(((m && m.secs) || []).map(s => [s.title, s.groups.map(g => [g.name, g.items.map(x => x.id)])]));
  return { added, removed, changed, back, moved: names(a) !== names(b) };
}
export function diffWords(d) {
  const p = (n, w) => n + " point" + (n > 1 ? "s" : "") + " " + w + (n > 1 ? "s" : "");
  const parts = [d.changed && p(d.changed, "modifié"), d.added && p(d.added, "ajouté"), d.removed && p(d.removed, "retiré"), d.back && p(d.back, "rétabli")].filter(Boolean);
  return parts.length ? parts.join(", ") : d.moved ? "noms de pages ou de familles, ou ordre changés" : "aucun changement";
}
export function scopeWords(o) {
  return o.scope === "pj" ? "seulement " + o.pj : o.scope === "gammes" ? "gammes " + (o.gammes || []).join(", ") : "toutes les gammes";
}

// enregistrement : o = { scope: "all" | "gammes" | "pj", gammes, pj, note } ; renvoie le document après coup et, pour un PJ, son R.model
export function saveModel(cur, base, m, o, at, by) {
  const c = cur || {}, v = Math.max(c.top || 0, 0) + 1, note = o.note || diffWords(modelDiff(base, m)), scope = scopeWords(o);
  const log = [...(Array.isArray(c.log) ? c.log : []), { v, at, by, note, scope }].slice(-LOG_MAX);
  const keep = Object.keys(c.snaps || {}).map(Number).sort((x, y) => y - x).slice(0, SNAP_MAX - 1);
  const snaps = Object.fromEntries([...keep.map(k => [k, c.snaps[k]]), [v, m]]);
  const next = { ...c, top: v, log, snaps };
  if (o.scope === "pj") return { v, next, pjModel: { v, m, at, by } };
  if (o.scope === "gammes") { next.g = { ...(c.g || {}) }; (o.gammes || []).forEach(k => { next.g[gKey(k)] = { v, m }; }); return { v, next }; }
  next.all = { v, m }; next.g = {}; // toutes les gammes : les réglages propres à une gamme s'effacent (le journal les garde)
  return { v, next };
}
// une RAI dont tout le monde a signé fige le modèle qu'elle suivait (rien ne change plus après coup)
export const frozenModel = (r) => (r && r.m ? { v: r.v || 0, m: r.m, frozen: true } : null);
