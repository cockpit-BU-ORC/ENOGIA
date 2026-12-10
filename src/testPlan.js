// v154 — Manager › Tests : testeurs, affectation aux périodes de tests des PJ, tests FAT à réaliser (interne / client / NOBO).
// Modèle : OP022-DP001-A « ORC Internal FAT – Test Checklist ». Logique pure (sans React ni Firestore).
// Document planning/tests : { testers:[{id,name,email}], catalog:{interne,client,nobo}, plans:{ [pj]: { assign:[{tid,from,to}], sel:{interne,client,nobo}, extra:{interne,client,nobo} } } }
import { getPjMeta } from "./pjMeta";

export const SECTIONS = [
  ["interne", "FAT interne", "Toujours réalisé en atelier avant la présentation"],
  ["client", "FAT client", "Réalisé en présence du client"],
  ["nobo", "FAT NOBO", "Réalisé en présence de NOBO"],
];

// Catalogue de départ : le contenu du fichier de checklist FAT.
export const DEFAULT_TEST_CATALOG = {
  interne: [
    { id: "i1", name: "Configuration ORC (Inovance + Ziehl)", obj: "Configuration du variateur Inovance\nConfiguration du relais de protection Ziehl" },
    { id: "i2", name: "Debug ORC", obj: "Vérification de la communication avec l'automate\nVérification du bon fonctionnement des capteurs (température, pression)\nVérification des actionneurs (pompes, vannes, ventilateurs)\nVérification Turbines" },
    { id: "i3", name: "Carte SIM", obj: "Installation carte SIM" },
    { id: "i4", name: "Run d'ajustement", obj: "Stabiliser les températures et pressions du cycle\nVérifier le démarrage de la turbine et du générateur\nAjuster les paramètres de régulation si nécessaire\nVérifier l'absence de comportement anormal" },
    { id: "i5", name: "Run 1h stable", obj: "Vérifier la capacité de l'ORC à fonctionner de manière stable sur une durée prolongée.\nProduction électrique stable" },
    { id: "i6", name: "Arrêt d'urgence (via le bouton)", obj: "Activer l'arrêt d'urgence lorsque la machine est à bas régime, afin de limiter les contraintes mécaniques sur les équipements" },
  ],
  client: [
    { id: "c1", name: "Run 1h stable", obj: "Vérifier la capacité de l'ORC à fonctionner de manière stable sur une durée prolongée.\nProduction électrique stable" },
    { id: "c2", name: "Arrêt d'urgence (via le bouton)", obj: "Activer l'arrêt d'urgence lorsque la machine est en run" },
  ],
  nobo: [
    { id: "n1", name: "Déclenchement TT03", obj: "Activer l'arrêt de l'ORC suite au déclenchement TT03" },
    { id: "n2", name: "Run", obj: "Vérifier la capacité de l'ORC à fonctionner de manière stable sur une durée prolongée.\nProduction électrique stable" },
    { id: "n3", name: "Arrêt d'urgence (via le bouton)", obj: "Activer l'arrêt d'urgence lorsque la machine est en run" },
  ],
};

export const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export function catalogOf(doc) {
  const c = (doc && doc.catalog) || {};
  const out = {};
  SECTIONS.forEach(([k]) => { out[k] = Array.isArray(c[k]) ? c[k] : DEFAULT_TEST_CATALOG[k]; });
  return out;
}
export const testersOf = doc => (doc && Array.isArray(doc.testers) ? doc.testers : []);
// v740 (demandé : « un référent pour chaque FAT avec un suppléant, ex. Téva en référent sur la FAT 1 et Tristan en suppléant ») :
// chaque test du catalogue porte ref / sup = id d'un testeur ; peopleOfTest rend leurs noms (testeur retiré = ignoré, suppléant = référent ignoré)
export function peopleOfTest(t, testers) {
  const nm = id => { const x = id && (testers || []).find(p => p.id === id); return x ? x.name : ""; };
  const ref = nm(t && t.ref), sup = t && t.sup !== t.ref ? nm(t && t.sup) : "";
  return { ref, sup, text: ref ? "Référent " + ref + (sup ? " · suppléant " + sup : "") : sup ? "Suppléant " + sup : "" };
}
export function setTestPeople(catalog, k, id, patch) {
  return { ...catalog, [k]: (catalog[k] || []).map(t => { if (t.id !== id) return t; const n = { ...t, ...patch }; ["ref", "sup"].forEach(f => { if (!n[f]) delete n[f]; }); return n; }) };
}
// v756 (demandé : « pour savoir qui teste les machines, un référent des tests sur les tests de la machine et un suppléant au cas où ») :
// plans[PJ].ref / .sup = id d'un testeur ; se lisent comme ceux d'un test du catalogue (peopleOfTest), s'écrivent par setPlanPeople.
export const peopleOfPlan = (plan, testers) => peopleOfTest(plan || {}, testers);
export function setPlanPeople(plan, patch) { const n = { ...plan, ...patch }; if (n.sup && n.sup === n.ref) delete n.sup; ["ref", "sup"].forEach(f => { if (!n[f]) delete n[f]; }); return n; }
// v339 (D12, demandé : « la sous-section doit être disponible dans la fiche projet du PJ ; cochée et remplie, elle s'ajoute automatiquement
// à la fiche de tests ») : meta.fatAsks = { on, items: [{ id, label, hint }] } (fiche projet) — fusionnées ici, marquées fiche: true ; elles
// ne s'écrivent jamais dans planning/tests (les copies éventuelles y sont ignorées).
export const ficheAsks = pj => { const m = getPjMeta(pj) || {}, f = m.fatAsks; return f && f.on && Array.isArray(f.items) ? f.items.filter(x => x && x.id && String(x.label || "").trim()).map(x => ({ id: x.id, label: String(x.label).trim(), hint: x.hint || "", by: m.chefProjet || "", fiche: true })) : []; };
export const planOf = (doc, pj) => {
  const p = doc && doc.plans && doc.plans[pj];
  return { assign: Array.isArray(p && p.assign) ? p.assign : [], sel: (p && p.sel) || {}, extra: (p && p.extra) || {}, notes: (p && p.notes) || {}, done: (p && p.done) || {}, st: (p && p.st) || {}, stBy: (p && p.stBy) || {}, ...(p && p.ko1 ? { ko1: p.ko1 } : {}), /* v445 : premiers échecs gardés */ forced: (p && p.forced) || null, signs: (p && p.signs) || {}, debug: (p && p.debug) || null,
    // v337 : détail des tests au format de la checklist de debug (tres), demandes spécifiques du client (asks, D12), livret de configuration (book, D13)
    tres: (p && p.tres) || {}, asks: [...ficheAsks(pj), ...(Array.isArray(p && p.asks) ? p.asks.filter(a => a && !a.fiche) : [])], book: (p && p.book) || null, ...(p && p.ref ? { ref: p.ref } : {}), ...(p && p.sup ? { sup: p.sup } : {}) }; // v756 : référent / suppléant des tests // v270 : debug (checklist de debug) gardé — sans lui, chaque case cochée écrasait la précédente
};

// Parties présentes selon la présence aux tests (null | "client" | "nobo" | "both") : l'interne est toujours fait.
export function activeSections(kind) {
  return SECTIONS.map(([k]) => k).filter(k => k === "interne" || (k === "client" && (kind === "client" || kind === "both")) || (k === "nobo" && (kind === "nobo" || kind === "both")));
}

// Tests retenus pour un PJ dans une partie : par défaut tout le catalogue, puis le choix enregistré.
export function selectedIds(plan, catalog, section) {
  const all = (catalog[section] || []).map(t => t.id);
  const s = plan.sel && plan.sel[section];
  return Array.isArray(s) ? all.filter(id => s.includes(id)) : all;
}
export function toggleTest(plan, catalog, section, id) {
  const cur = selectedIds(plan, catalog, section);
  const next = cur.includes(id) ? cur.filter(x => x !== id) : (catalog[section] || []).map(t => t.id).filter(x => cur.includes(x) || x === id);
  return { ...plan, sel: { ...plan.sel, [section]: next } };
}
// v186 : tests réalisés (« fait »), par partie — plan.done = { interne:[ids], client:[ids], nobo:[ids] }. Champ ajouté, rétrocompatible.
// v187 : statut de chaque test, renseigné par le testeur — plan.st = { interne: { id: "wip"|"ok"|"ko" } }, plan.stBy = { interne: { id: { by, at } } }.
// « Fait » = réussi ou en échec. Les listes plan.done de la V186 (jamais publiée) restent lues comme « réussi ».
export const TEST_STATUS = [["todo", "À faire"], ["wip", "En cours"], ["ok", "Réussi"], ["ko", "Échec"]];
export const statusOf = (plan, section, id) => {
  const v = plan.st && plan.st[section] && plan.st[section][id];
  if (v) return v;
  return plan.done && Array.isArray(plan.done[section]) && plan.done[section].includes(id) ? "ok" : "todo";
};
export const statusByOf = (plan, section, id) => (plan.stBy && plan.stBy[section] && plan.stBy[section][id]) || null;
export function setStatus(plan, section, id, value, by, at) {
  const st = { ...(plan.st || {}), [section]: { ...((plan.st || {})[section] || {}), [id]: value } };
  const stBy = { ...(plan.stBy || {}), [section]: { ...((plan.stBy || {})[section] || {}), [id]: { by: by || "", at: at || new Date().toISOString() } } };
  // v445 : le premier échec d'un test est gardé (KPI « réussis du premier coup »), même si le test repasse ensuite
  const had = plan.ko1 && plan.ko1[section] && plan.ko1[section][id];
  const ko1 = value === "ko" && !had ? { ...(plan.ko1 || {}), [section]: { ...((plan.ko1 || {})[section] || {}), [id]: at || new Date().toISOString() } } : plan.ko1;
  return { ...plan, st, stBy, ...(ko1 ? { ko1 } : {}) };
}
export const doneIds = (plan, section) => {
  const ids = new Set([...(plan.done && Array.isArray(plan.done[section]) ? plan.done[section] : []), ...Object.keys((plan.st && plan.st[section]) || {})]);
  return [...ids].filter(id => ["ok", "ko"].includes(statusOf(plan, section, id)));
};
export const toggleDone = (plan, section, id, by, at) => setStatus(plan, section, id, ["ok", "ko"].includes(statusOf(plan, section, id)) ? "todo" : "ok", by, at);
// Avancement d'une machine sur les parties actives (interne, + client / NOBO si présents) : faits (réussis + échecs) / à réaliser.
// v819 (« le nom du test en cours dans Au banc aujourd'hui ») : le test en cours d'une machine, sinon le prochain à faire ;
// { name, wip } ou null quand tout est fait. Même ordre que progressOf (sections, catalogue, puis demandes du client).
export function currentTest(plan, catalog, sections) {
  let next = null;
  for (const k of sections) {
    const items = [...(catalog[k] || []).filter(t => selectedIds(plan, catalog, k).includes(t.id)).map(t => ({ id: t.id, name: t.name })), ...(k === "interne" ? (plan.asks || []).map(a => ({ id: a.id, name: a.label || a.name || "Demande du client" })) : [])];
    for (const t of items) { const v = statusOf(plan, k, t.id); if (v === "wip") return { name: t.name, wip: true }; if (!next && v !== "ok" && v !== "ko") next = { name: t.name, wip: false }; }
  }
  return next;
}
export function progressOf(plan, catalog, sections) {
  let done = 0, total = 0, ok = 0, ko = 0, wip = 0;
  // v337 (D12) : les demandes spécifiques du client comptent dans le FAT interne
  sections.forEach(k => [...selectedIds(plan, catalog, k), ...(k === "interne" ? (plan.asks || []).map(a => a.id) : [])].forEach(id => {
    const v = statusOf(plan, k, id); total++;
    if (v === "ok") { ok++; done++; } else if (v === "ko") { ko++; done++; } else if (v === "wip") wip++;
  }));
  return { done, total, ok, ko, wip };
}
// v187 : validation forcée d'une ancienne période de tests (admin), même sans testeur ni test coché.
export const isForced = plan => !!(plan && plan.forced && plan.forced.at);
export const setForced = (plan, on, by, at) => ({ ...plan, forced: on ? { by: by || "", at: at || new Date().toISOString() } : null });
export const setNote = (plan, testId, text) => { const notes = { ...plan.notes }; if (text) notes[testId] = text; else delete notes[testId]; return { ...plan, notes }; };
export const setExtra = (plan, section, text) => ({ ...plan, extra: { ...plan.extra, [section]: text } });

// Période effective d'une affectation : ses dates propres, sinon la période de tests du PJ.
const iso = v => { if (!v) return ""; const d = new Date(v); return isNaN(d) ? "" : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export function effRange(a, row) {
  const from = a.from || iso(row && row.tests), to = a.to || iso(row && row.testsFin) || from;
  return { from, to: to < from ? from : to };
}
export function assignTester(plan, tid, by, at) {
  if (plan.assign.some(a => a.tid === tid)) return plan;
  return { ...plan, assign: [...plan.assign, { tid, from: "", to: "", by: by || "", at: at || new Date().toISOString() }] }; // v188 : by / at → notification au testeur
}
// v188 : affectations d'un testeur faites après « since » (ISO) → cloche de l'en-tête. Les affectations d'avant la v188 n'ont pas de date.
export function assignmentsSince(doc, tid, since) {
  const out = [];
  Object.entries((doc && doc.plans) || {}).forEach(([pj, p]) => (Array.isArray(p && p.assign) ? p.assign : []).forEach(a => {
    if (a.tid === tid && a.at && (!since || a.at > since)) out.push({ pj, at: a.at, by: a.by || "", from: a.from || "", to: a.to || "" });
  }));
  return out.sort((x, y) => y.at.localeCompare(x.at));
}
export const unassignTester = (plan, tid) => ({ ...plan, assign: plan.assign.filter(a => a.tid !== tid) });
export const setAssignDates = (plan, tid, from, to) => ({ ...plan, assign: plan.assign.map(a => { if (a.tid !== tid) return a; const { days, ...o } = a; return { ...o, from: from || "", to: to || "" }; }) }); // eslint-disable-line no-unused-vars

// v646 (demandé : « séquencer les tests : dire que Teva est dispo sur le test du 7 au 9 et encore le 14 ; l'invitation Google uniquement sur
// les dates sélectionnées ; rendre la vie facile aux testeurs ») : une affectation peut porter une liste de jours (a.days, AAAA-MM-JJ) ;
// from / to restent le premier et le dernier jour (anciens écrans, cloche). Sans liste : toute la période (ou from → to).
const addDay = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
export function daysOf(from, to) { const out = []; if (!from) return out; let d = from; const end = to && to >= from ? to : from; for (let i = 0; i < 400 && d <= end; i++) { out.push(d); d = addDay(d, 1); } return out; }
const isWe = d => [0, 6].includes(new Date(d + "T12:00:00").getDay());
// sans jours choisis : les jours ouvrés de la période (une période faite seulement de week-end reste comptée)
export const effDays = (a, row) => (Array.isArray(a && a.days) && a.days.length ? [...new Set(a.days)].sort() : (() => { const r = effRange(a || {}, row), L = daysOf(r.from, r.to), W = L.filter(d => !isWe(d)); return W.length ? W : L; })());
// jours consécutifs regroupés en morceaux ; un week-end entre deux jours ne coupe pas le morceau (ven. → lun.)
export function runsOf(days) {
  const D = [...new Set(days || [])].sort(), out = [];
  D.forEach(d => { const last = out[out.length - 1]; if (last) { let n = addDay(last.to, 1); while ([0, 6].includes(new Date(n + "T12:00:00").getDay()) && n < d) n = addDay(n, 1); if (n === d) { last.to = d; last.days.push(d); return; } } out.push({ from: d, to: d, days: [d] }); });
  return out;
}
export const setAssignDays = (plan, tid, days) => { const D = [...new Set(days || [])].filter(Boolean).sort();
  return { ...plan, assign: plan.assign.map(a => { if (a.tid !== tid) return a; const { days: x, ...o } = a; return D.length ? { ...o, days: D, from: D[0], to: D[D.length - 1] } : { ...o, from: "", to: "" }; }) }; }; // eslint-disable-line no-unused-vars

// Un testeur affecté à deux PJ dont les périodes se chevauchent : [{ tid, a:{pj,from,to}, b:{pj,from,to} }]
export function findConflicts(doc, rows) {
  const byPj = {}; (rows || []).forEach(r => { byPj[r.pj] = r; });
  const per = {};
  Object.entries((doc && doc.plans) || {}).forEach(([pj, p]) => (p.assign || []).forEach(a => {
    const r = effRange(a, byPj[pj]); if (!r.from) return;
    (per[a.tid] = per[a.tid] || []).push({ pj, ...r, set: new Set(effDays(a, byPj[pj])) });
  }));
  const out = [], strip = ({ set, ...x }) => x; // eslint-disable-line no-unused-vars
  // v646 : chevauchement = au moins un jour en commun (un testeur pris le 7-9 sur un PJ et le 14 sur un autre n'est pas en conflit)
  Object.entries(per).forEach(([tid, list]) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (list[i].from <= list[j].to && list[j].from <= list[i].to && [...list[i].set].some(d => list[j].set.has(d))) out.push({ tid, a: strip(list[i]), b: strip(list[j]) }); });
  return out;
}
// Affectations d'un testeur : [{ pj, from, to }] triées par date.
export function assignmentsOf(doc, tid, rows) {
  const byPj = {}; (rows || []).forEach(r => { byPj[r.pj] = r; });
  const out = [];
  // v646 : une affectation sur des jours choisis donne un morceau par suite de jours (7 → 9, puis 14)
  Object.entries((doc && doc.plans) || {}).forEach(([pj, p]) => (p.assign || []).forEach(a => { if (a.tid !== tid) return;
    if (Array.isArray(a.days) && a.days.length) runsOf(a.days).forEach(x => out.push({ pj, from: x.from, to: x.to })); else out.push({ pj, ...effRange(a, byPj[pj]) }); }));
  return out.sort((x, y) => x.from.localeCompare(y.from));
}
// Retire un testeur supprimé de tous les plans.
export function dropTester(doc, tid) {
  const plans = {};
  Object.entries((doc && doc.plans) || {}).forEach(([pj, p]) => { plans[pj] = { ...p, assign: (p.assign || []).filter(a => a.tid !== tid) }; });
  return { ...doc, testers: testersOf(doc).filter(t => t.id !== tid), plans };
}
// Retire un test supprimé du catalogue des sélections enregistrées.
export function dropTestFromPlans(doc, section, id) {
  const plans = {};
  Object.entries((doc && doc.plans) || {}).forEach(([pj, p]) => { const s = p.sel && p.sel[section]; plans[pj] = Array.isArray(s) ? { ...p, sel: { ...p.sel, [section]: s.filter(x => x !== id) } } : p; });
  return { ...doc, plans };
}

// Frise des testeurs : répartit des périodes [{ from, to, … }] sur des lignes sans chevauchement (une 2e ligne = le testeur est pris deux fois).
export function packLanes(items) {
  const sorted = [...items].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  const laneEnd = [];
  return sorted.map(it => {
    let l = laneEnd.findIndex(e => e < it.from);
    if (l < 0) { l = laneEnd.length; laneEnd.push(it.to); } else laneEnd[l] = it.to;
    return { ...it, lane: l };
  });
}
// Jours entre deux dates ISO (to - from), sans effet d'heure d'été.
export const dayDiffIso = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000);
export const addDaysIso = (iso, n) => { const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
// Lundi de la semaine d'une date ISO.
export const mondayOf = iso => { const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))); const w = (d.getUTCDay() + 6) % 7; return addDaysIso(iso, -w); };
// Le compte connecté est-il un testeur de la liste ? (adresse renseignée) — donne accès en lecture à l'onglet Tests.
export const testerOfEmail = (doc, email) => { const e = String(email || "").trim().toLowerCase(); return e ? testersOf(doc).find(t => String(t.email || "").trim().toLowerCase() === e) || null : null; };
