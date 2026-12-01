// v578 — Production ORC, lot 3b (Caisses atelier) : logique pure reprise de l'app « Checklist Montage » (index.html d'origine l. 7179-7451 :
// rapprochement nomenclature ↔ stock par nom tolérant, liens confirmés, calcul des caisses d'une salve, salves toutes gammes, caisses physiques
// (N° de PJ, lignes remplies), commandes et export). Nomenclatures : CAISSE_BOM de la référence { gamme: { nom, ver, lines: [[sous-ensemble,
// catégorie, désignation, réf. ENOGIA, fournisseur, réf. fournisseur, qté, emplacement]] } }. Réglages : orc_planConfig/caisses ; caisses : orc_caisses.
// Fichier du kit : n'importe rien.

export const nz = s => String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]/g, "");
export function bomKey(des) { const D = String(des || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); const kind = (D.match(/\b(VIS|RONDELLE|ECROU)\b/) || [])[1]; const m = D.match(/\bM\s?(\d+)(?:\s*X\s*(\d+))?/); return kind && m ? kind + "|M" + m[1] + (m[2] && kind === "VIS" ? "X" + m[2] : "") : null; }
// réglages d'une gamme : { n, links, ver } ; les liens repartent à zéro quand la nomenclature change d'indice
export function gcfgOf(cfg, gamme, bom) { const v = ((bom || {})[gamme] || {}).ver || "", c = (cfg || {})[gamme]; if (!c) return { n: 10, links: {}, ver: v }; return (!c.links || c.ver !== v) ? { ...c, links: {}, ver: v } : c; }

// ── Rapprochement par NOM d'article (tolérant : accents, majuscules, ordre des mots, Té/Te, Ø, dimensions)
const STOPW = new Set(["DE", "LA", "LE", "LES", "DU", "DES", "A", "AU", "AVEC", "SANS", "ET", "EN", "L", "D", "POUR", "SUR", "SERIE", "TYPE"]);
const GRADE = /^(304L?|316L?|8\.?8|A2|A4|A270|A470|INOX|STD)$/;
const SYN = { MALE: "M", FEMELLE: "F", TEE: "TE", REDUIT: "RED", REDUITE: "RED", REDUCTION: "RED", ECROUS: "ECROU", VANNES: "VANNE", JOINTS: "JOINT", ROND: "RONDELLE", HEXAGONALE: "H", TETE: "H" };
export function nameTok(s) {
  const D = String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/Ø/g, " D").replace(/(\d)\s*[X×]\s*(\d)/g, "$1X$2").replace(/(\d),(\d)/g, "$1.$2");
  const toks = D.split(/[^A-Z0-9./]+/).filter(Boolean).flatMap(t => { const m = t.match(/^([A-Z]{1,3})(\d.*)$/); return m && !GRADE.test(t) && m[1] !== "D" && m[1] !== "DN" ? [m[1], m[2]] : [t]; })
    .map(t => SYN[t] || t).map(t => /^\d+F$/.test(t) ? "D" + t.slice(0, -1) : t).filter(t => !STOPW.has(t)); // « 20F » (écrou tournant pour tube Ø20) = Ø20
  const dims = new Set(), words = new Set(), grades = new Set(), dimc = {};
  toks.forEach(t => { if (GRADE.test(t)) grades.add(t.replace(".", "")); else if (/\d/.test(t)) { dims.add(t); dimc[t] = (dimc[t] || 0) + 1; } else if (t.length >= 2 || /^[MFH]$/.test(t)) words.add(t); });
  return { dims, words, grades, dimc };
}
const jac = (a, b) => { if (!a.size && !b.size) return 1; let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); };
const KEYW = ["COUDE", "TE", "MAMELON", "BOUCHON", "VANNE", "RACCORD", "ECROU", "PURGEUR", "FILTRE", "JOINT", "SONDE", "FLEXIBLE", "CONNECTEUR", "CAPTEUR", "VIS", "RONDELLE", "COLLIER", "RED", "MANCHON", "UNION", "BAG", "CLAPET", "POMPE", "SUPPORT"];
const GENDERS = ["M", "F", "MM", "FF", "MF", "FM", "FFF", "MMM"];
export function nameScore(A, B) {
  if (A.dims.size || B.dims.size) { let miss = 0; A.dims.forEach(x => { if (!B.dims.has(x) || (A.dimc[x] || 1) > (B.dimc[x] || 1)) miss++; }); if (miss) return 0; } // les dimensions doivent correspondre
  let common = 0; A.words.forEach(x => { if (B.words.has(x) && x.length >= 3) common++; }); if (A.words.size && !common) return 0; // au moins un vrai mot en commun
  const kd = KEYW.some(k => A.words.has(k) !== B.words.has(k)), gA = GENDERS.filter(x => A.words.has(x)).join(), gB = GENDERS.filter(x => B.words.has(x)).join();
  const cap = kd || (gA && gB && gA !== gB) ? 0.7 : 1; // type de pièce d'un seul côté ou genre M/F différent → à confirmer seulement
  const w = jac(A.words, B.words), d = jac(A.dims, B.dims), g = A.grades.size && B.grades.size ? jac(A.grades, B.grades) : 1;
  return Math.min(cap, (A.dims.size ? 0.55 * d + 0.4 * w : 0.95 * w) + 0.05 * g);
}
export function nameCompat(A, B) { let c = 0; A.words.forEach(x => { if (x.length >= 3 && B.words.has(x)) c++; }); A.dims.forEach(x => { if (x.length >= 3 && B.dims.has(x)) c++; }); return c > 0; }

// correspondance d'une ligne de nomenclature : { art, how, score } ; how = manual | ignored | machine | refE | refE? | empl | empl? | ref | name | name? | none
const tokCache = new WeakMap();
const tokOf = stock => { let t = tokCache.get(stock); if (!t) { t = stock.map(a => ({ a, t: nameTok(a.designation) })); tokCache.set(stock, t); } return t; };
export function bomMatchInfo(line, idx, stock, links) {
  const L = (links || {})[idx];
  if (L === "none") return { art: null, how: "ignored", score: 0 };
  if (L) { const a = stock.find(x => x.id === L || ("ref:" + nz(x.ref)) === L); return { art: a || null, how: a ? "manual" : "none", score: a ? 1 : 0 }; }
  const T0 = nameTok(line[2]), em = nz(line[7]), re = nz(line[3]), toks = tokOf(stock);
  if (/LIVRE/.test(em)) return { art: null, how: "machine", score: 0 };
  const byE = re.length >= 3 ? stock.find(a => nz(a.ref) === re) : null;
  if (byE) { const ok = nameCompat(T0, nameTok(byE.designation)); return { art: byE, how: ok ? "refE" : "refE?", score: ok ? 1 : 0 }; }
  const inEmpl = em ? toks.filter(({ a }) => nz(a.emplacement) === em) : [];
  let eBest = null, eS = -1; inEmpl.forEach(({ a, t }) => { const s = nameScore(T0, t) || 0; if (s > eS) { eS = s; eBest = a; } });
  if (eBest && (inEmpl.length === 1 || eS >= 0.35)) return { art: eBest, how: eS >= 0.6 ? "empl" : "empl?", score: Math.max(eS, 0.5) };
  const rf = nz(line[5]), byRef = rf.length >= 4 ? stock.find(a => nz(a.refFournisseur) === rf) : null;
  if (byRef) return { art: byRef, how: "ref", score: 1 };
  let best = null, bs = 0, second = 0;
  toks.forEach(({ a, t }) => { const s = nameScore(T0, t); if (s > bs) { second = bs; bs = s; best = a; } else if (s > second) second = s; });
  if (best && bs >= 0.55) return { art: best, how: bs >= 0.85 && bs - second > 0.05 ? "name" : "name?", score: bs };
  return { art: null, how: "none", score: 0 };
}
export const LINK_OK = ["ref", "refE", "empl", "name", "manual"], LINK_CHECK = ["name?", "empl?", "refE?"];
export const linkValue = a => a.ref ? "ref:" + nz(a.ref) : a.id; // un lien suit la référence, pas l'identifiant (article recréé = même lien)

// ── Caisses physiques : { id: gamme_k, gamme, k, pj, checked: { ligne: { at, by } }, ver } (cochées remises à zéro si l'indice change)
export const caisseId = (g, k) => g + "_" + k;
export function cdat(data, g, k, bom) { const v = ((bom || {})[g] || {}).ver || "", d = (data || {})[caisseId(g, k)]; if (!d) return { id: caisseId(g, k), gamme: g, k, pj: "", checked: {}, ver: v }; return d.ver === v ? d : { ...d, checked: {}, ver: v }; }
const crateOf = (lines, d, avail, short, take) => {
  const chk = d.checked || {}, miss = []; let dispo = 0, filled = 0;
  lines.forEach(l => { if (chk[l.i]) filled++; });
  take(l => { if (chk[l.i]) { dispo++; return; } const t = Math.min(l.qty, avail[l.art.id]); avail[l.art.id] -= t; if (t < l.qty) { miss.push({ l, q: l.qty - t, art: l.art }); short[l.art.id] = (short[l.art.id] || 0) + (l.qty - t); } else dispo++; });
  const unl = lines.filter(l => !l.art).length, tracked = lines.length - unl;
  return { pj: d.pj || "", miss, dispo, tracked, unl, filled, total: lines.length, pct: tracked ? Math.round(dispo / tracked * 100) : 0, fillPct: lines.length ? Math.round(filled / lines.length * 100) : 0, ready: lines.length > 0 && filled === lines.length };
};
export const bomLines = (bom, g, stock, links) => ((bom[g] || {}).lines || []).map((l, i) => ({ i, g, type: l[0], cat: l[1], des: l[2], ref: l[3], four: l[4], refF: l[5], qty: l[6], empl: l[7] || "", art: bomMatchInfo(l, i, stock, links).art }));
// une gamme : le stock (déjà diminué des lignes mises en caisse) est réservé caisse après caisse aux lignes encore à remplir
export function caisseCompute({ bom, g, stock, cfg, data, minN }) {
  if (!bom[g]) return null; const c = gcfgOf(cfg, g, bom), N = Math.max(1, Math.min(50, Math.max(+c.n || 1, minN || 1)));
  const lines = bomLines(bom, g, stock, c.links), arts = {};
  lines.forEach(l => { if (l.art) { const a = arts[l.art.id] = arts[l.art.id] || { art: l.art, need: 0, lines: [] }; a.need += l.qty; a.lines.push(l); } });
  const avail = {}; Object.values(arts).forEach(A => { avail[A.art.id] = Math.max(0, A.art.qty || 0); });
  const crates = [], short = {};
  for (let k = 1; k <= N; k++) crates.push({ k, ...crateOf(lines, cdat(data, g, k, bom), avail, short, f => Object.values(arts).forEach(A => A.lines.forEach(f))) });
  const order = Object.values(arts).filter(A => short[A.art.id] > 0).map(A => { const s = short[A.art.id], st = Math.max(0, A.art.qty || 0); return { A, stock: st, need: s + st, short: s, qty: Math.max(s, A.art.moq || 0) }; });
  return { N, lines, arts, crates, order, unlinked: lines.filter(l => !l.art) };
}
// toutes les gammes : les caisses puisent dans le même stock, dans l'ordre de priorité (alternée : 1 de chaque gamme puis la suivante ; ou par gamme)
export function caisseComputeMix({ bom, stock, cfg, data, prio }) {
  const gs = Object.keys(bom), per = {}, list = [];
  gs.forEach(g => { const c = gcfgOf(cfg, g, bom), n = Math.max(0, Math.min(50, +(c.n ?? 10))); per[g] = { n, lines: bomLines(bom, g, stock, c.links) }; for (let k = 1; k <= n; k++) list.push({ g, k, d: cdat(data, g, k, bom) }); });
  if (prio !== "gamme") list.sort((a, b) => a.k - b.k || gs.indexOf(a.g) - gs.indexOf(b.g));
  const avail = {}, short = {}, info = {};
  gs.forEach(g => per[g].lines.forEach(l => { if (l.art) { if (avail[l.art.id] == null) avail[l.art.id] = Math.max(0, l.art.qty || 0); (info[l.art.id] = info[l.art.id] || { art: l.art, gs: new Set() }).gs.add(g); } }));
  const crates = list.map((x, ord) => { const L = per[x.g].lines; return { ord: ord + 1, g: x.g, k: x.k, ...crateOf(L, x.d, avail, short, f => L.forEach(l => { if (l.art) f(l); })) }; });
  const order = Object.keys(short).map(id => { const A = info[id], s = short[id], st = Math.max(0, A.art.qty || 0); return { A: { art: A.art, need: null }, gs: [...A.gs], stock: st, short: s, need: s + st, qty: Math.max(s, A.art.moq || 0) }; });
  return { per, crates, order };
}
export const crateState = c => c.ready ? "ok" : c.miss.length ? (c.pct >= 90 ? "warn" : "bad") : "avail";
// cocher une ligne = la pièce est mise dans la caisse (sortie de stock) ; décocher = la pièce revient en stock
export function caisseToggle(d0, i, line, who) {
  const d = { ...d0, checked: { ...(d0.checked || {}) } }, on = !!d.checked[i];
  if (on) delete d.checked[i]; else d.checked[i] = { at: new Date().toISOString(), by: who || "" };
  return { d, move: { mode: on ? "in" : "out", qty: line[6], machine: (d.pj || "Caisse " + d.k) + (on ? " (retiré de la caisse)" : "") } };
}
export const normPj = v => String(v || "").trim().toUpperCase().replace(/\s+/g, "");
export const groupToFill = (R, k, d) => { const c = R.crates[k - 1], missI = new Set(c.miss.map(m => m.l.i)); return g => R.lines.filter(l => l.type === g && !(d.checked || {})[l.i] && !missI.has(l.i)); };
export const ordersBySupplier = order => { const by = {}; order.forEach(o => { const f = o.A.art.fournisseur || "Sans fournisseur"; (by[f] = by[f] || []).push(o); }); return { by, keys: Object.keys(by).sort((a, b) => by[b].length - by[a].length) }; };
export const caisseOrderText = (lines, f, what) => "Commande " + f + " — " + what + " — " + new Date().toLocaleDateString("fr-FR") + "\n" + lines.map(o => (o.A.art.refFournisseur || o.A.art.ref) + "\t" + o.A.art.designation + "\tQté : " + o.qty).join("\n");
export const caisseCsvRows = order => [["Fournisseur", "Réf ENOGIA", "Désignation", "Réf fournisseur", "Par caisse", "Besoin salve", "Stock", "Manque", "À commander"]]
  .concat(order.map(o => [o.A.art.fournisseur || "", o.A.art.ref || "", o.A.art.designation, o.A.art.refFournisseur || "", o.A.need ?? "", o.need, o.stock, o.short, o.qty]));
export const G_SHORT = { eno180ltv3: "180 LT", eno180mtv3: "180 MT", eno100ltv3: "100 LT", eno40ltv3: "40 LT" };

// ── v630 (maquette v629-caisses-ordo.html, logo C validé) : une caisse par PJ qui arrive dans l'ordo, prête 2 semaines avant l'arrivée du skid,
// priorité = ordre des arrivées (modifiable à la main : cfg._ordo.order), caisse retirée = cfg._ordo.removed. Caisse d'un PJ : orc_caisses/pj_<PJ>.
export const READY_BEFORE = 14, ORDO_WEEKS = 12;
const addDays = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
export const pjCrateId = pj => "pj_" + normPj(pj);
// gamme de l'ordo (« 180LTV3 », « 180LT SW ») → gamme de la checklist (eno180ltv3) : même nom, sinon même puissance et même cycle (LT / MT)
export function gammeModel(gamme, ids) {
  const g = nz(gamme).toLowerCase(), L = ids || []; if (!g) return null;
  const exact = L.find(id => id.toLowerCase() === "eno" + g); if (exact) return exact;
  const m = g.match(/^(\d+)(lt|mt)/); if (!m) return null;
  return L.find(id => id.toLowerCase().startsWith("eno" + m[1] + m[2])) || null;
}
export const ordoCfg = cfg => { const o = (cfg && cfg._ordo) || {}; return { order: Array.isArray(o.order) ? o.order : [], removed: Array.isArray(o.removed) ? o.removed : [], longWeeks: +o.longWeeks > 0 ? +o.longWeeks : 6 }; };
// PJ concernés : arrivée du skid entre il y a 60 jours et dans 12 semaines, pas encore en tests / expédiés ; gamme connue et nomenclature chargée
export function ordoPjs({ rows, bom, today, weeks = ORDO_WEEKS }) {
  const ids = Object.keys(bom || {}), max = addDays(today, weeks * 7), min = addDays(today, -60);
  return (rows || []).filter(r => r && r.pj && r.arrivee && !["SHIPPED", "TESTS", "PACKAGING"].includes(r.etat))
    .map(r => ({ pj: normPj(r.pj), g: gammeModel(r.gamme, ids), gamme: r.gamme || "", arrivee: String(r.arrivee).slice(0, 10), nom: r.nomProjet || "" }))
    .filter(x => x.g && x.arrivee >= min && x.arrivee <= max)
    .sort((a, b) => a.arrivee.localeCompare(b.arrivee) || a.pj.localeCompare(b.pj, "fr", { numeric: true }));
}
// ordre de priorité : celui enregistré à la main (PJ encore présents), puis les nouveaux PJ à leur place dans l'ordo
export function ordoOrder(list, cfg) {
  const o = ordoCfg(cfg), have = new Set(list.map(x => x.pj)), kept = o.order.filter(pj => have.has(pj)), inKept = new Set(kept);
  const out = kept.slice();
  list.forEach((x, i) => { if (inKept.has(x.pj)) return; const prev = list.slice(0, i).map(y => y.pj).filter(pj => out.includes(pj)).pop(); out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, x.pj); });
  return out;
}
export function movePrio(order, pj, d) { const L = order.slice(), i = L.indexOf(pj), j = i + d; if (i < 0 || j < 0 || j >= L.length) return L; [L[i], L[j]] = [L[j], L[i]]; return L; }
// caisses de l'ordo dans l'ordre de priorité ; le stock est réservé caisse après caisse (pièces communes comptées une fois)
export function ordoCrates({ rows, bom, stock, cfg, data, today }) {
  const list = ordoPjs({ rows, bom, today }), o = ordoCfg(cfg), removed = new Set(o.removed), order = ordoOrder(list, cfg), byPj = Object.fromEntries(list.map(x => [x.pj, x]));
  const ordoPos = Object.fromEntries(list.map((x, i) => [x.pj, i])), shown = order.filter(pj => !removed.has(pj)), perG = {}, avail = {}, short = {};
  const linesOf = g => perG[g] || (perG[g] = bomLines(bom, g, stock, gcfgOf(cfg, g, bom).links));
  shown.forEach(pj => linesOf(byPj[pj].g).forEach(l => { if (l.art && avail[l.art.id] == null) avail[l.art.id] = Math.max(0, l.art.qty || 0); }));
  const ordoIdx = shown.slice().sort((a, b) => ordoPos[a] - ordoPos[b]);
  const crates = shown.map((pj, i) => {
    const x = byPj[pj], v = ((bom[x.g] || {}).ver) || "", d0 = (data || {})[pjCrateId(pj)], d = d0 && d0.ver === v ? d0 : { id: pjCrateId(pj), gamme: x.g, pj, checked: {}, ver: v }, L = linesOf(x.g);
    const c = crateOf(L, d, avail, short, f => L.forEach(l => { if (l.art) f(l); })), due = addDays(x.arrivee, -READY_BEFORE);
    const state = c.ready ? "ready" : due < today ? "late" : c.filled ? "prep" : "todo";
    return { ...x, ...c, k: pj, id: pjCrateId(pj), d, due, state, prio: i + 1, manual: ordoIdx[i] !== pj };
  });
  return { crates, removed: list.filter(x => removed.has(x.pj)), order, manual: crates.some(c => c.manual) };
}
// appros longs d'un PJ (lignes d'achat transmises par le site) : délai ≥ seuil ; en retard si la livraison prévue dépasse la date « prête pour le »
export function longOf(appros, pj, weeks, due) {
  return ((appros || {})[normPj(pj)] || []).filter(a => (+a.lt || 0) >= weeks * 7).map(a => ({ ...a, late: a.statut !== "livre" && !!a.livraison && !!due && a.livraison > due }))
    .sort((a, b) => (a.statut === "livre") - (b.statut === "livre") || String(a.livraison || "9").localeCompare(String(b.livraison || "9")));
}
