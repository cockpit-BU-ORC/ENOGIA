// v270 (demandé : « la production produit des turbines ; dans les besoins, une liste des PJ, et on prend dans une liste de turbines
// disponibles pour les glisser sur un PJ ; garder les besoins SAV ; sur chaque fiche projet, la turbine (2×100 kW, 100 kW, 20 kW,
// 2×40 kW), la roue et l'injecteur ; une turbine libre / terminée prise dans la production doit sortir de son stock »).
// v271 (demandé : « différencier les turbines prêtes avec et sans roue ; avoir aussi le stock de roues et d'injecteurs prêts pour faire un
// glisser-déposer ; tout glisser-déposer met à jour le stock de Jérémie ; pour chaque PJ, la roue et l'injecteur à installer signalés ;
// l'injecteur peut être à boucher : indiquer le nombre de bouchages ») :
//  · un besoin (PJ en cours ou SAV) a autant d'emplacements que de turbines ; chaque emplacement = turbine + roue + injecteur ;
//  · turbine : champ `besoin` (« pj:PJ » / « sav:id ») ; une turbine prête (avec roue) ou testée sans roue sort du stock (livree, sortieOrc) ;
//  · roue / injecteur : `planning/prodTurbines.allocs[id] = { besoin, slot, kind: "roue"|"inj", stockId, ref, bouches, at }` ;
//    la quantité du stock (roues.qte, injecteurs.qte vierges ou variantes[bouches].qte) baisse de 1, et revient si on retire l'élément ;
//  · une turbine qui a déjà sa roue montée couvre la roue de son emplacement.
// Calculs purs, testés dans turbineNeeds.test.js.
import { makeModel, EMPTY_PROD } from "./components/ProdTurbines";
import { turbinesNeeded } from "./turbines";

export const TURB_CFGS = [
  { id: "2x100", l: "2 × 100 kW", n: 2, g: "100" },
  { id: "100", l: "1 × 100 kW", n: 1, g: "100" },
  { id: "20", l: "1 × 20 kW", n: 1, g: "20" },
  // v670 (« pourquoi j'ai toujours une configuration 2 × 40 kW ? ») : un ORC 40 kW porte deux turbines de la ligne 20 kW = « 2 × 20 kW » ;
  // l'identifiant "2x40" reste (déjà enregistré dans les fiches projet)
  { id: "2x40", l: "2 × 20 kW", n: 2, g: "20" },
];
export const cfgById = id => TURB_CFGS.find(c => c.id === id) || null;
// v383 (demandé : « revoir la demande de turbines SAV : un ORC ou plusieurs du même PJ, le nombre de turbines, lier chaque turbine à un ORC
// ou laisser vide (à marquer par le SAV après l'intervention), le ticket / l'intervention SAV liés, hypothétique ou confirmée, modifiable ») :
// besoin SAV = planning/prodTurbines.besoins[id] = { label, pj, scope: "one" | "multi", orcs: [machines], qty, gamme, alloc: [machine | ""],
// statut: "hypo" | "conf", ticket, inter, roue, inj, injB, date, note } (ancien format { cfg } encore lu).
// v680 (demandé : « des coches pour dire de quoi on a besoin : turbines, roue, injecteur ») : besoin SAV = parts { turb, roue, inj } (absent = tout)
export const savParts = b => { const p = (b && b.parts) || {}; return { turb: p.turb !== false, roue: p.roue !== false, inj: p.inj !== false }; };
// libellé d'un besoin sans turbine : « 2 roues · 100 kW », « 1 roue + injecteur · 20 kW »
export const partsCfg = (c, P) => { if (!c || P.turb) return c; const n = c.n, w = P.roue && P.inj ? (n > 1 ? "jeux roue + injecteur" : "roue + injecteur") : P.roue ? (n > 1 ? "roues" : "roue") : (n > 1 ? "injecteurs" : "injecteur"); return { ...c, l: n + " " + w + " · " + c.g + " kW" }; };
export const ALL_PARTS = { turb: true, roue: true, inj: true };
export const SAV_STATUTS = { hypo: "Hypothétique", conf: "Confirmée" };
// v679 (demandé : « on peut prendre aussi des projets venant du SAV comme SAV468, la suite du PJ468 ») : un projet SAV se lit comme son PJ
export const pjOfSav = s => { const t = String(s == null ? "" : s).trim().toUpperCase(), m = /^SAV\s*(\d+)(-\d+)?$/.exec(t); return m ? "PJ" + m[1] + (m[2] || "") : t; };
// projets SAV proposés : machines expédiées du planning, parc SAV, tickets et interventions (SAV468 pour PJ468)
export function savProjects(rows, sav) {
  const s = new Set(), add = pj => { const m = /(\d+)/.exec(String(pj || "")); if (m) s.add("SAV" + m[1]); };
  (rows || []).forEach(r => { if (r && r.pj && r.etat === "SHIPPED") add(r.pj); });
  const S = sav || {}; Object.keys(S.parc || {}).forEach(add); [S.tickets, S.inters].forEach(o => Object.values(o || {}).forEach(x => x && add(x.pj)));
  return [...s].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
}
// ORC d'un PJ dans le planning : le PJ lui-même ou ses machines (PJ406-1, PJ406-2…), avec le nombre de turbines par ORC d'après la gamme
export function machinesOf(rows, pj) {
  const p = pjOfSav(pj); if (!p) return [];
  const seen = new Set();
  return (rows || []).filter(r => { const x = String((r && r.pj) || "").toUpperCase(); return x === p || (x.startsWith(p) && !/\d/.test(x.charAt(p.length))); })
    .filter(r => !seen.has(r.pj) && seen.add(r.pj))
    .map(r => { const c = cfgById(defaultCfg(r.gamme)); return { pj: r.pj, gamme: r.gamme || "", per: c ? c.n : 1, g: c ? c.g : "100" }; })
    .sort((a, b) => a.pj.localeCompare(b.pj, "fr", { numeric: true }));
}
// Répartition proposée : chaque ORC choisi reçoit au plus ses turbines (2 pour une 180LT), dans l'ordre ; le reste « à préciser »
export function proposeAlloc(machines, qty) {
  const out = []; (machines || []).forEach(m => { for (let k = 0; k < (m.per || 1) && out.length < qty; k++) out.push(m.pj); });
  while (out.length < qty) out.push(""); return out;
}
// Configuration d'un besoin SAV : le nombre de turbines demandé (nouveau format) ou l'ancienne configuration
export function savCfg(b) {
  const q = Math.max(0, Math.round(Number(b && b.qty) || 0));
  if (q) { const g = (b && b.gamme) === "20" ? "20" : "100"; return { id: "sav", l: q + " × " + (g === "20" ? "20" : "100") + " kW", n: q, g }; }
  return cfgById(b && b.cfg) || TURB_CFGS[1];
}
export function defaultCfg(gamme) {
  const n = turbinesNeeded(gamme); if (!n) return null;
  return n.type === "20LT" ? (n.n > 1 ? "2x40" : "20") : (n.n > 1 ? "2x100" : "100");
}
export const pjCfg = (meta, gamme) => cfgById((meta && meta.turbCfg) || defaultCfg(gamme));

const COLLS = ["turbines", "arbres", "pieces", "roues", "injecteurs"];
const gammeOf = x => (x && String(x.gamme) === "20" ? "20" : "100");
export function prodState(doc, g) {
  const d = doc || {}, dp = d.params || {};
  const o = { ...EMPTY_PROD, ...d, gamme: g, params: g === "20" ? { d: {}, l: {}, ...(dp.r20 || {}) } : { d: {}, l: {}, ...dp } };
  COLLS.forEach(c => { o[c] = Object.fromEntries(Object.entries(d[c] || {}).filter(([, v]) => gammeOf(v) === g).map(([k, v]) => [k, { ...v, id: k }])); });
  return o;
}
const isWork = d => d.getDay() % 6 !== 0;
export const isoDay = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export function workDate(n, from = new Date()) { const d = new Date(from); d.setHours(0, 0, 0, 0); while (!isWork(d)) d.setDate(d.getDate() + 1); let k = Math.ceil(n || 0); while (k > 0) { d.setDate(d.getDate() + 1); if (isWork(d)) k--; } return isoDay(d); }
export const isoOf = v => { if (!v) return ""; const s = String(v); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const d = new Date(s); return isNaN(d) ? "" : isoDay(d); };
export function pjOfAffaire(aff, pjs) {
  const a = String(aff || "").trim().toUpperCase(); if (!a) return null;
  let best = null;
  (pjs || []).forEach(p => { const P = String(p).toUpperCase(); if (a.startsWith(P) && !/[A-Z0-9-]/.test(a.charAt(P.length)) && (!best || P.length > best.length)) best = p; });
  return best;
}
const U = v => String(v || "").trim().toUpperCase();
export function refsOf(doc, c, g) {
  const s = new Set(); Object.values((doc && doc[c]) || {}).forEach(x => { if (x && x.ref && (!g || gammeOf(x) === g)) s.add(String(x.ref)); });
  return [...s].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
}
const fd = s => (s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) : "—");
const vars = r => (r.variantes || []).filter(v => (+v.qte || 0) > 0);
// Stock de roues et d'injecteurs d'une gamme : une tuile par référence (roues) ; injecteurs : vierges + une tuile par nombre de bouchages
export function stockTiles(doc, g) {
  const roues = Object.entries((doc && doc.roues) || {}).filter(([, r]) => r && gammeOf(r) === g).map(([id, r]) => ({ kind: "roue", stockId: id, ref: String(r.ref || ""), qte: +r.qte || 0, g }))
    .sort((a, b) => a.ref.localeCompare(b.ref, "fr", { numeric: true }));
  const injs = [];
  Object.entries((doc && doc.injecteurs) || {}).filter(([, r]) => r && gammeOf(r) === g).sort((a, b) => String(a[1].ref).localeCompare(String(b[1].ref), "fr", { numeric: true })).forEach(([id, r]) => {
    injs.push({ kind: "inj", stockId: id, ref: String(r.ref || ""), bouches: null, qte: +r.qte || 0, ouv: +r.ouvertures || 0, g });
    vars(r).sort((a, b) => a.bouches - b.bouches).forEach(v => injs.push({ kind: "inj", stockId: id, ref: String(r.ref || ""), bouches: +v.bouches, qte: +v.qte || 0, ouv: +r.ouvertures || 0, g }));
  });
  return { roues, injs };
}
// Injecteur d'une référence : ouvertures (pour borner les bouchages) et quantités prêtes
export function injInfo(doc, ref) {
  const e = Object.entries((doc && doc.injecteurs) || {}).find(([, r]) => r && U(r.ref) === U(ref)); if (!e) return null;
  const r = e[1]; return { id: e[0], ouv: +r.ouvertures || 0, vierges: +r.qte || 0, variantes: vars(r).map(v => ({ bouches: +v.bouches, qte: +v.qte || 0 })) };
}
export const maxBouches = ouv => (ouv > 0 ? ouv - 1 : 99); // comme la production : il reste au moins une ouverture

// Toutes les turbines de la production, avec leur date de fin prévue
export function allTurbines(doc, today = new Date()) {
  const out = [];
  ["100", "20"].forEach(g => {
    const S = prodState(doc, g), M = makeModel(S);
    Object.values(S.turbines).forEach(t => {
      const sc = M.sch[t.id] || {}, ready = t.step === "ok", sansRoue = t.step === "s1", dispo = ready || sansRoue;
      const end = t.livree || dispo ? isoDay(today) : sc.end != null ? workDate(sc.end, today) : null;
      out.push({ id: t.id, raw: t, num: t.num || "", gamme: g, step: M.lbl(t.step), ready, sansRoue, dispo, end, livree: t.livree || "", missing: !!sc.missing, roue: t.roue || "", affaire: t.affaire || "", besoin: t.besoin || "" });
    });
  });
  return out;
}

export const monthOf = iso => (iso ? String(iso).slice(0, 7) : "9999-99");
// v302 : déplacer un besoin d'un cran dans son mois (dir −1 / +1) parmi ceux qui passent le filtre ; renvoie la nouvelle liste de clés ou null
export function moveNeedOrder(needs, key, dir, visible = () => true) {
  const list = needs.map(n => n.key), i = list.indexOf(key); if (i < 0) return null;
  const m = monthOf(needs[i].date); let j = i + dir;
  while (j >= 0 && j < needs.length && !visible(needs[j])) j += dir;
  if (j < 0 || j >= needs.length || monthOf(needs[j].date) !== m) return null;
  [list[i], list[j]] = [list[j], list[i]]; return list;
}
// v320 : échanger la priorité de deux besoins (même s'ils ne sont pas dans le même mois) ; renvoie la liste des clés dans le nouvel ordre
export function swapNeedKeys(needs, a, b) {
  const list = (needs || []).map(n => n.key), i = list.indexOf(a), j = list.indexOf(b);
  if (i < 0 || j < 0 || i === j) return null;
  [list[i], list[j]] = [list[j], list[i]]; return list;
}
// v373 (maquette v373-besoins-ordre-5-pistes, piste A + E validée) : déplacer un besoin à la place d'un autre — glisser une carte sur une autre ou
// choisir sa place dans la liste. En descendant, il passe après la cible ; en montant, avant. Renvoie la liste des clés dans le nouvel ordre.
export function placeNeedKey(needs, key, target) {
  const list = (needs || []).map(n => n.key), i = list.indexOf(key), j = list.indexOf(target);
  if (i < 0 || j < 0 || i === j) return null;
  list.splice(i, 1); list.splice(list.indexOf(target) + (i < j ? 1 : 0), 0, key); return list;
}
// Besoins (PJ en cours + SAV), emplacements, turbines disponibles
export function buildNeeds(doc, rows, metaOf, today = new Date()) {
  const open = (rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE");
  const ids = (rows || []).map(r => r.pj);
  const needs = [];
  // v334 (demandé : « pouvoir fermer des PJ car les turbines sont déjà installées ») : besoin d'un PJ clos = retiré de la liste
  // (ses turbines, rattachées par « besoin » ou « Affaire », ne redeviennent pas libres : voir `if (k)` plus bas)
  const clos = (doc && doc.clos) || {};
  open.forEach(r => { if (clos[r.pj]) return; const m = (metaOf && metaOf(r)) || {}, cfg = pjCfg(m, r.gamme); if (!cfg) return;
    needs.push({ key: "pj:" + r.pj, kind: "pj", parts: ALL_PARTS, pj: r.pj, label: r.pj, sub: m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : "", r, cfg, cfgSet: !!m.turbCfg, roue: m.turbRoue || "", inj: m.turbInj || "", injB: m.turbInjB == null ? null : +m.turbInjB, date: isoOf(r.arrivee) }); });
  Object.entries((doc && doc.besoins) || {}).forEach(([id, b]) => { if (!b || b.done) return;
    needs.push({ key: "sav:" + id, kind: "sav", parts: savParts(b), id, label: b.label || "SAV", sub: b.note || "", raw: b, cfg: partsCfg(savCfg(b), savParts(b)), cfgSet: true, pj: b.pj || "", statut: b.statut === "hypo" ? "hypo" : "conf", ticket: b.ticket || "", inter: b.inter || "", alloc: Array.isArray(b.alloc) ? b.alloc : [], roue: b.roue || "", inj: b.inj || "", injB: b.injB == null || b.injB === "" ? null : +b.injB, date: isoOf(b.date) }); });
  const keys = new Set(needs.map(n => n.key));
  // v679 : une turbine dont l'« Affaire / client » commence par le n° d'une demande SAV ouverte (SAV468…) lui revient
  const savLab = {}; needs.forEach(n => { if (n.kind === "sav" && /^SAV\d/i.test(n.label)) savLab[String(n.label).toUpperCase()] = n.key; });
  const turbs = allTurbines(doc, today), by = {}, free = [];
  turbs.forEach(x => {
    const k = x.besoin || (() => { const pj = pjOfAffaire(x.affaire, ids); if (pj) return "pj:" + pj; const sl = pjOfAffaire(x.affaire, Object.keys(savLab)); return sl ? savLab[sl] : null; })();
    if (k) { if (keys.has(k)) (by[k] = by[k] || []).push(x); return; }
    if (!x.livree) free.push(x);
  });
  const allocs = Object.entries((doc && doc.allocs) || {}).map(([id, a]) => ({ id, ...a }));
  needs.forEach(n => {
    const got = by[n.key] || [], want = n.cfg.n, issues = [];
    const mine = allocs.filter(a => a.besoin === n.key);
    const slots = [];
    for (let i = 0; i < Math.max(want, got.length); i++) {
      const t = got[i] || null;
      const roue = mine.find(a => a.kind === "roue" && +a.slot === i) || null, inj = mine.find(a => a.kind === "inj" && +a.slot === i) || null;
      const roueMontee = t && t.roue && !t.sansRoue ? t.roue : "";
      // v299 : installée (montée sur la machine, date) ; disponibilité de la turbine attribuée (prête = aujourd'hui, sinon fin prévue)
      const installee = t && t.raw && t.raw.installee ? String(t.raw.installee) : "";
      const dispo = !t || installee ? null : t.livree || t.dispo ? isoDay(today) : t.end || null;
      slots.push({ i, t, roue, inj, roueMontee, roueOk: !!(roue || roueMontee), extra: i >= want, installee, dispo, estimee: false, estNum: "", machine: n.alloc ? n.alloc[i] || "" : "" });
    }
    if (n.parts.turb && want > got.length) issues.push({ bad: true, t: (want - got.length) + " turbine" + (want - got.length > 1 ? "s" : "") + " à attribuer" });
    slots.forEach(s => {
      const t = s.t, nm = t ? t.num || "Turbine" : "Emplacement " + (s.i + 1);
      if (t && t.gamme !== n.cfg.g) issues.push({ bad: true, t: nm + " : " + t.gamme + " kW au lieu de " + n.cfg.g + " kW" });
      const rr = s.roue ? s.roue.ref : s.roueMontee;
      if (n.roue && rr && U(rr) !== U(n.roue)) issues.push({ bad: true, t: nm + " : roue " + rr + " au lieu de " + n.roue });
      if (n.inj && s.inj && U(s.inj.ref) !== U(n.inj)) issues.push({ bad: true, t: nm + " : injecteur " + s.inj.ref + " au lieu de " + n.inj });
      if (s.inj && n.injB != null && s.inj.bouches != null && +s.inj.bouches !== n.injB) issues.push({ bad: true, t: nm + " : injecteur à " + s.inj.bouches + " bouchages au lieu de " + n.injB });
      if (t && !t.dispo && !t.livree && t.missing) issues.push({ bad: true, t: nm + " : pas d'arbre prévu" });
      else if (t && !t.dispo && !t.livree && t.end && n.date && t.end > n.date) issues.push({ bad: true, t: nm + " prête le " + fd(t.end) + ", après le besoin du " + fd(n.date) });
    });
    const P = n.parts, roueMiss = P.roue ? slots.filter(s => !s.extra && !s.roueOk).length : 0, injMiss = P.inj ? slots.filter(s => !s.extra && !s.inj).length : 0;
    Object.assign(n, { got, want, slots, issues, roueMiss, injMiss, complete: (!P.turb || got.length >= want) && !roueMiss && !injMiss });
  });
  // v302 (demandé : « l'ordre de priorité est bien, avoir la possibilité de le changer, regrouper par mois ») : tri par mois du besoin,
  // puis ordre choisi à la main (planning/prodTurbines.ordre.besoins.keys = clés dans l'ordre), puis date. Cet ordre sert aussi à
  // l'estimation des dates (prochaine turbine libre) et à « Remplir automatiquement ».
  // v320 (demandé : « mettre en priorité des PJ avec un petit chiffre, interchangeable avec des PJ d'un autre mois ») : l'ordre choisi
  // est global (plus limité au mois) ; un besoin absent de la liste enregistrée s'insère à sa date. needs = ordre de priorité.
  const ord = (doc && doc.ordre && doc.ordre.besoins && Array.isArray(doc.ordre.besoins.keys)) ? doc.ordre.besoins.keys : [];
  needs.sort((a, b) => String(a.date || "9").localeCompare(String(b.date || "9")) || a.label.localeCompare(b.label));
  const present = new Set(needs.map(n => n.key)), dOf = new Map(needs.map(n => [n.key, String(n.date || "9")]));
  const fin = ord.filter((k, i) => present.has(k) && ord.indexOf(k) === i), inF = new Set(fin);
  needs.forEach(n => { if (inF.has(n.key)) return; const d = dOf.get(n.key); let i = fin.findIndex(k => dOf.get(k) > d); if (i < 0) i = fin.length; fin.splice(i, 0, n.key); inF.add(n.key); });
  const pos = new Map(fin.map((k, i) => [k, i]));
  needs.sort((a, b) => pos.get(a.key) - pos.get(b.key));
  // v299 (demandé : « date estimative de mise à disposition de la turbine par rapport à notre besoin ») : emplacement vide =
  // prochaine turbine libre de la gamme (prête d'abord, puis la plus tôt finie), dans l'ordre des besoins ; écart = besoin − disponibilité.
  const pool = free.filter(x => !x.livree).sort((a, b) => (b.dispo - a.dispo) || String(a.end || "9").localeCompare(String(b.end || "9")));
  [...needs.filter(n => n.statut !== "hypo"), ...needs.filter(n => n.statut === "hypo")].forEach(n => { // v383 : hypothétiques après les confirmés
    n.slots.forEach(sl => {
      if (!sl.t && !sl.extra && n.parts.turb) { const k = pool.findIndex(x => x.gamme === n.cfg.g && !roueConflict(x, n));
        if (k >= 0) { const x = pool.splice(k, 1)[0]; sl.dispo = x.dispo ? isoDay(today) : x.end || null; sl.estNum = x.num || ""; }
        sl.estimee = true; }
      sl.ecart = sl.dispo && n.date ? Math.round((new Date(n.date + "T00:00:00") - new Date(sl.dispo + "T00:00:00")) / 864e5) : null;
      // v533 (demandé : « si les turbines sont allouées et prêtes, ainsi que les roues et injecteurs, avant le besoin, le KPI n'est pas dépassé ») :
      // un emplacement complet (turbine prête ou sortie du stock + roue + injecteur) n'est plus en retard ; il attend seulement d'être installé
      const P = n.parts; sl.prete = !sl.extra && (!P.turb || !!(sl.t && (sl.t.dispo || sl.t.livree))) && (!P.roue || sl.roueOk) && (!P.inj || !!sl.inj);
      if (sl.prete && sl.ecart != null && sl.ecart < 0) sl.ecart = 0;
    });
    const live = n.slots.filter(sl => !sl.extra && !sl.installee);
    n.installees = n.slots.filter(sl => !sl.extra && sl.installee).length;
    n.dispo = live.some(sl => !sl.dispo) ? null : live.reduce((m, sl) => (!m || sl.dispo > m ? sl.dispo : m), null);
    n.late = live.some(sl => sl.ecart != null && sl.ecart < 0);
    n.allReady = live.length > 0 && live.every(sl => sl.prete); // v533 : tout est prêt, reste à installer
  });
  free.sort((a, b) => (b.ready - a.ready) || (b.sansRoue - a.sansRoue) || String(a.end || "9").localeCompare(String(b.end || "9")) || a.num.localeCompare(b.num));
  return { needs, free };
}

const clean = o => { const x = { ...o }; delete x.id; return x; };
// Turbine → emplacement d'un besoin. Une turbine disponible (prête ou testée sans roue) sort du stock (avec son arbre).
// v274 (demandé : « je ne peux pas mettre une turbine avec une roue spécifique sur un PJ qui appelle une autre roue : message d’erreur ») :
// une turbine qui porte déjà une roue (montée ou attribuée) ne va que sur un besoin qui prévoit cette roue (ou aucune) ; idem pour une roue du stock.
export const roueConflict = (x, need) => !!(need && need.roue && x && x.roue && !x.sansRoue && U(x.roue) !== U(need.roue));
export function assignOps(doc, x, need, today = new Date()) {
  if (need.parts && !need.parts.turb) return { error: need.label + " ne demande pas de turbine (seulement " + [need.parts.roue && "la roue", need.parts.inj && "l'injecteur"].filter(Boolean).join(" et ") + ")." };
  if (roueConflict(x, need)) return { error: (x.num || "Cette turbine") + " a la roue " + x.roue + " : " + need.label + " attend la roue " + need.roue + ". Choisissez une turbine sans roue ou avec la roue " + need.roue + ", ou changez la roue prévue." };
  const t = clean(x.raw), writes = [];
  t.besoin = need.key; t.affaire = need.kind === "pj" ? need.label + (need.sub ? " - " + need.sub : "") : "SAV · " + need.label;
  let note = "réservée";
  if (x.dispo && !x.livree) {
    t.livree = isoDay(today); t.sortieOrc = isoDay(today); note = "sortie du stock de la production";
    if (t.arbreId && doc.arbres && doc.arbres[t.arbreId] && !doc.arbres[t.arbreId].livree) writes.push({ c: "arbres", id: t.arbreId, data: { ...clean(doc.arbres[t.arbreId]), livree: isoDay(today) } });
  }
  writes.unshift({ c: "turbines", id: x.id, data: t });
  const warn = need.roue && x.roue && !x.sansRoue && U(x.roue) !== U(need.roue) ? "Elle a déjà la roue " + x.roue + " (prévue : " + need.roue + ")." : "";
  // v301 (demandé : « une turbine montée avec roue ne doit pas changer le stock de roues ») : on ne touche jamais aux roues ici ; on le dit
  const roueNote = x.roue && !x.sansRoue ? " · roue " + x.roue + " déjà montée : stock de roues inchangé" : "";
  return { writes, msg: (x.num || "Turbine") + " → " + need.label + " (" + note + ")" + roueNote, warn };
}
// v299 (demandé : « différencier une turbine allouée d'une turbine installée ») : installée = montée sur la machine (date), à la main
export function installOps(doc, x, on, today = new Date()) {
  if (!x || !x.raw) return { error: "Turbine introuvable." };
  const t = clean(x.raw); if (on) t.installee = isoDay(today); else delete t.installee;
  return { writes: [{ c: "turbines", id: x.id, data: t }], msg: (x.num || "Turbine") + (on ? " marquée installée le " + fd(isoDay(today)) : " : installation annulée") };
}
export function unassignOps(doc, x) {
  if (x && x.raw && x.raw.installee) return { error: (x.num || "Cette turbine") + " est marquée installée : annulez d'abord l'installation." };
  const t = clean(x.raw), writes = [], fromStock = !!t.sortieOrc;
  delete t.besoin; delete t.injDemande; t.affaire = "";
  if (fromStock) {
    delete t.livree; delete t.sortieOrc;
    if (t.injPris && doc.injecteurs && doc.injecteurs[t.injPris]) writes.push({ c: "injecteurs", id: t.injPris, data: { ...clean(doc.injecteurs[t.injPris]), qte: (+doc.injecteurs[t.injPris].qte || 0) + 1 } });
    delete t.injPris;
    if (t.arbreId && doc.arbres && doc.arbres[t.arbreId] && doc.arbres[t.arbreId].livree) { const a = clean(doc.arbres[t.arbreId]); delete a.livree; writes.push({ c: "arbres", id: t.arbreId, data: a }); }
  }
  writes.unshift({ c: "turbines", id: x.id, data: t });
  return { writes, msg: (x.num || "Turbine") + " retirée" + (fromStock ? " et remise dans le stock de la production" : "") };
}
// Quantité d'une tuile de stock modifiée de d (roue : qte ; injecteur : vierges ou variante « bouches »)
function bump(doc, tile, d) {
  const c = tile.kind === "roue" ? "roues" : "injecteurs", cur = doc && doc[c] && doc[c][tile.stockId]; if (!cur) return null;
  const x = clean(cur);
  if (tile.kind === "inj" && tile.bouches != null) {
    const v = (x.variantes || []).map(y => ({ ...y })), k = v.find(y => +y.bouches === +tile.bouches);
    if (k) k.qte = Math.max(0, (+k.qte || 0) + d); else if (d > 0) v.push({ bouches: +tile.bouches, qte: d }); else return null;
    x.variantes = v.filter(y => (+y.qte || 0) > 0);
  } else x.qte = Math.max(0, (+x.qte || 0) + d);
  return { c, id: tile.stockId, data: x };
}
// Roue ou injecteur du stock → emplacement i d'un besoin : le stock baisse de 1, une allocation garde la trace
export function allocOps(doc, need, slot, tile, today = new Date(), newId = () => "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)) {
  if (!tile || tile.qte <= 0) return { error: "Plus de " + (tile && tile.kind === "roue" ? "roue " : "injecteur ") + ((tile && tile.ref) || "") + " en stock." };
  const s = need.slots[slot]; if (!s) return { error: "Emplacement introuvable." };
  if (need.parts && !need.parts[tile.kind === "roue" ? "roue" : "inj"]) return { error: need.label + " ne demande pas " + (tile.kind === "roue" ? "de roue" : "d'injecteur") + "." };
  if (tile.kind === "roue" && (s.roue || s.roueMontee)) return { error: "Cet emplacement a déjà sa roue." };
  if (tile.kind === "roue" && need.roue && U(need.roue) !== U(tile.ref)) return { error: "Roue " + tile.ref + " refusée : " + need.label + " attend la roue " + need.roue + "." };
  if (tile.kind === "inj" && s.inj) return { error: "Cet emplacement a déjà son injecteur." };
  const st = bump(doc, tile, -1); if (!st) return { error: "Stock introuvable." };
  const id = newId(), a = { besoin: need.key, slot, kind: tile.kind, stockId: tile.stockId, ref: tile.ref, at: isoDay(today) };
  if (tile.kind === "inj") a.bouches = tile.bouches == null ? null : +tile.bouches;
  const warn = tile.kind === "roue" ? (need.roue && U(need.roue) !== U(tile.ref) ? "Roue prévue : " + need.roue + "." : "")
    : (need.inj && U(need.inj) !== U(tile.ref) ? "Injecteur prévu : " + need.inj + "." : need.injB != null && tile.bouches == null && need.injB > 0 ? "Injecteur vierge : " + need.injB + " bouchage" + (need.injB > 1 ? "s" : "") + " à faire." : need.injB != null && tile.bouches != null && +tile.bouches !== need.injB ? "Prévu : " + need.injB + " bouchages." : "");
  return { writes: [st, { c: "allocs", id, data: a }], msg: (tile.kind === "roue" ? "Roue " : "Injecteur ") + tile.ref + (tile.bouches != null ? " (" + tile.bouches + " bouchages)" : "") + " → " + need.label + " · sorti du stock", warn };
}
export function unallocOps(doc, alloc) {
  const st = bump(doc, { kind: alloc.kind, stockId: alloc.stockId, bouches: alloc.kind === "inj" ? alloc.bouches : null }, +1);
  return { writes: st ? [st] : [], dels: [{ c: "allocs", id: alloc.id }], msg: (alloc.kind === "roue" ? "Roue " : "Injecteur ") + alloc.ref + " remis en stock" };
}

// Document de la production turbines, fourni par App (fiche projet : listes de roues et d’injecteurs)
export { ProdDocCtx } from "./prodDocCtx"; // v324 : contexte dans un module léger
export { makeModel, EMPTY_PROD }; // v324 : pour l'accueil (chargé à la demande)

// v272 (maquette « Besoins v2 » validée) : « Remplir automatiquement » — par date de besoin, pour chaque emplacement vide :
// turbine disponible de la gamme (prête avec la roue prévue, puis prête, puis sans roue, puis en fabrication la plus tôt finie),
// roue de la référence prévue, injecteur de la référence prévue (variante au bon nombre de bouchages, sinon vierge).
// Rien n'est choisi sans référence prévue. Renvoie les écritures (dernière valeur par élément) et de quoi annuler.
export function autoFill(doc, needs, free, today = new Date(), newId) {
  const put = (d, w) => ({ ...d, [w.c]: { ...((d && d[w.c]) || {}), [w.id]: w.data } });
  let d = { ...(doc || {}) }; const writes = new Map(), turbs = [], allocs = []; let k = 0;
  const nid = newId || (() => "a" + Date.now().toString(36) + (k++).toString(36) + Math.random().toString(36).slice(2, 4));
  const take = ops => { (ops.writes || []).forEach(w => { d = put(d, w); writes.set(w.c + "/" + w.id, w); }); };
  const pool = (free || []).filter(x => !x.livree).slice();
  const rank = (x, n) => (x.ready && n.roue && U(x.roue) === U(n.roue) ? 0 : x.ready ? 1 : x.sansRoue ? 2 : 3);
  [...(needs || [])].filter(n => n.statut !== "hypo").forEach(n0 => { // v302 : dans l'ordre de priorité ; v383 : pas les besoins hypothétiques
    const n = { ...n0, slots: n0.slots.map(s => ({ ...s })) };
    n.slots.forEach((s, i) => {
      if (s.extra) return;
      if (!s.t && n.parts.turb) { const c = pool.filter(x => x.gamme === n.cfg.g && !roueConflict(x, n)).sort((a, b) => rank(a, n) - rank(b, n) || String(a.end || "9").localeCompare(String(b.end || "9")))[0];
        if (c) { pool.splice(pool.indexOf(c), 1); take(assignOps(d, c, n, today)); s.t = c; s.roueMontee = c.roue && !c.sansRoue ? c.roue : ""; turbs.push(c.id); } }
      if (!s.roue && !s.roueMontee && n.roue && n.parts.roue) { const t = stockTiles(d, n.cfg.g).roues.find(r => U(r.ref) === U(n.roue) && r.qte > 0);
        if (t) { const id = nid(), ops = allocOps(d, n, i, t, today, () => id); if (!ops.error) { take(ops); s.roue = { id }; allocs.push(id); } } }
      if (!s.inj && n.inj && n.parts.inj) { const L = stockTiles(d, n.cfg.g).injs.filter(r => U(r.ref) === U(n.inj) && r.qte > 0);
        const t = L.find(r => n.injB ? r.bouches === n.injB : r.bouches == null) || L.find(r => r.bouches == null) || null;
        if (t) { const id = nid(), ops = allocOps(d, n, i, t, today, () => id); if (!ops.error) { take(ops); s.inj = { id }; allocs.push(id); } } }
    });
  });
  return { writes: [...writes.values()], turbs, allocs, count: turbs.length + allocs.length };
}

// v334 : besoins clos — PJ (clos[PJ] = { at, by }) et besoins SAV terminés (besoins[id].done) — pour la liste « Besoins clos »
export function closedNeeds(doc) {
  const out = Object.entries((doc && doc.clos) || {}).filter(([, v]) => v).map(([pj, v]) => ({ key: "pj:" + pj, kind: "pj", pj, label: pj, at: v.at || "", by: v.by || "" }));
  Object.entries((doc && doc.besoins) || {}).forEach(([id, b]) => { if (b && b.done) out.push({ key: "sav:" + id, kind: "sav", id, label: b.label || "SAV", at: b.doneAt || "", by: b.doneBy || "", raw: b }); });
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

// v384 (demandé : « pour aider le responsable des turbines, un extract des besoins ORC / SAV facile : uniquement le type de turbine, le
// nombre, la date, SAV ou Prod ORC, la roue et l'injecteur ») : une ligne par besoin ouvert (hors besoins clos), triée par date.
export function needsExport(needs) {
  return (needs || []).map(n => ({
    type: (n.cfg && n.cfg.g === "20" ? "20" : "100") + " kW",
    nombre: n.want || (n.cfg && n.cfg.n) || 0,
    date: n.date || "",
    origine: n.kind === "sav" ? (n.statut === "hypo" ? "SAV (hypothétique)" : "SAV") : "Prod ORC",
    roue: n.roue || "",
    injecteur: (n.inj || "") + (n.inj && n.injB != null ? " · " + n.injB + " bouchage" + (n.injB > 1 ? "s" : "") : ""),
  })).sort((a, b) => String(a.date || "9").localeCompare(String(b.date || "9")));
}

// v662 (demandé : « pour les besoins turbines, j'ai besoin d'un bouton pour voir les projets installés ») : PJ expédiés, PJ clos et PJ dont
// toutes les turbines sont posées, avec la configuration prévue (fiche projet : roue, injecteur, bouchages) et les pièces réellement montées.
export function installedProjects(doc, rows, metaOf, today = new Date()) {
  const R = (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE"), clos = (doc && doc.clos) || {}, by = new Map(R.map(r => [r.pj, r]));
  const { needs } = buildNeeds({ ...(doc || {}), clos: {} }, R.map(r => (r.etat === "SHIPPED" ? { ...r, etat: "_SHIPPED" } : r)), metaOf, today);
  return needs.filter(n => n.kind === "pj").map(n => {
    const r = by.get(n.pj) || n.r || {}, slots = n.slots.filter(s => !s.extra);
    const inst = slots.map(s => String(s.installee || "")).filter(Boolean).sort().pop() || "";
    const st = r.etat === "SHIPPED" ? "shipped" : clos[n.pj] ? "clos" : slots.length && slots.every(s => s.installee) ? "installe" : "";
    if (!st) return null;
    const mounted = slots.map(s => [s.t && (s.t.num || "turbine"), s.roue ? s.roue.ref : s.roueMontee, s.inj && s.inj.ref + (s.inj.bouches != null ? " · " + s.inj.bouches + " bouchage" + (s.inj.bouches > 1 ? "s" : "") : "")].filter(Boolean).join(" · ")).filter(Boolean);
    return { pj: n.pj, nom: n.sub || "", gamme: r.gamme || "", st, depart: isoOf(r.depart) || "", inst, cfg: n.cfg ? n.cfg.l || n.cfg.id : "", roue: n.roue, inj: n.inj, injB: n.injB, mounted };
  }).filter(Boolean).sort((a, b) => String(b.inst || b.depart).localeCompare(String(a.inst || a.depart)) || a.pj.localeCompare(b.pj));
}
