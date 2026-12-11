// v673 : calculs de l'accueil de Passeport ORC (components/PassportHome.js) — chiffres, à traiter, colonnes du parc, machines à la une,
// passeports ouverts récemment (localStorage enogia_pass_recent, ce poste seulement).
import { getPjMeta } from "./pjMeta";
import { PASS_PHASES, phaseOfEtat, launchOf, launchState } from "./launchFab";
import { configRows, configColumns, isNa } from "./passportConfigs";
import { raiVerdict } from "./rai";
import { dateWords } from "./dateWords";

const PH = Object.fromEntries(PASS_PHASES);
const today = () => new Date().toISOString().slice(0, 10);
const days = iso => (iso ? Math.round((new Date(String(iso).slice(0, 10) + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5) : null);
const fd = iso => dateWords(iso, ""); // v777 : dates en mots
const nomOf = r => { const n = r.legacy ? r.nomProjet : getPjMeta(r.pj, r).nomProjet; return n && n !== "—" ? n : ""; };

export const gammeImg = g => { const n = Number((String(g || "").match(/\d+/) || [0])[0]); return n >= 500 ? "1mw" : n >= 140 ? "180" : n >= 70 ? "100" : n >= 30 ? "40" : n > 0 ? "10" : ""; };

const RK = "enogia_pass_recent";
export function recentPass() { try { const L = JSON.parse(localStorage.getItem(RK) || "[]"); return Array.isArray(L) ? L.filter(x => x && x.pj) : []; } catch (e) { return []; } }
export function pushRecentPass(pj) { if (!pj) return; try { localStorage.setItem(RK, JSON.stringify([{ pj, at: new Date().toISOString() }, ...recentPass().filter(x => x.pj !== pj)].slice(0, 12))); } catch (e) { /* stockage indisponible */ } }

// achat en retard d'une machine (Achats / Appro : PO non livré dont la date de livraison est passée)
export function lateAchat(achatsDoc, pj, t = today()) {
  if (!achatsDoc) return false;
  const ids = new Set(Object.values(achatsDoc.projets || {}).filter(f => f && String(f.machine || "").trim() === pj).map(f => f.id));
  if (!ids.size) return false; const po = achatsDoc.po || {};
  return Object.values(achatsDoc.lignes || {}).some(l => { const p = l && ids.has(l.projetId) && l.poId && po[l.poId]; return p && !p.annule && p.statut !== "livre" && p.dateLivraison && String(p.dateLivraison).slice(0, 10) < t; });
}
// colonne du parc : avant production (design, appro), fabrication, tests, départ, expédiées, avant l'ordo
export const colOf = r => (r.legacy ? "old" : r.etat === "SHIPPED" ? "ship" : ({ design: "avant", appro: "avant", fab: "fab", tests: "tests", depart: "depart" })[phaseOfEtat(r.etat)] || "avant");

export function homeModel({ data, old, doc, achatsDoc }) {
  const rows = (data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && !/X{2,}/i.test(r.pj)), legacy = old || [];
  const all = [...rows, ...legacy], open = rows.filter(r => r.etat !== "SHIPPED"), pass = (doc && doc.pass) || {}, raiD = (doc && doc.rai) || {};
  const byPj = Object.fromEntries(all.map(r => [r.pj, r])), info = {}, nSteps = PASS_PHASES.length;
  all.forEach(r => { info[r.pj] = { nom: nomOf(r), closed: Object.keys(((pass[r.pj] || {}).closed) || {}).length }; });
  // configuration des machines en cours
  const cols = configColumns(doc), colL = Object.fromEntries(cols.map(c => [c.k, c.l])), conf = { ok: 0, diff: 0, undef: 0 }, todo = [];
  let cfg = []; try { cfg = configRows(open, doc, cols); } catch (e) { cfg = []; }
  const diffM = new Set();
  cfg.forEach(x => Object.entries(x.cells).forEach(([k, c]) => { const s = c.st; if (!s) return; conf[s.state] = (conf[s.state] || 0) + 1;
    if (s.state === "diff") { diffM.add(x.r.pj); todo.push({ key: "cfg:" + x.r.pj + ":" + k, f: "cfg", t: "bad", pj: x.r.pj, etat: x.r.etat, d: -1,
      what: (colL[k] || k) + " : " + s.act + " installé, " + s.need + " nécessaire", sub: "Configuration" + (s.actBy ? " · relevé par " + s.actBy + (s.actAt ? " le " + fd(s.actAt) : "") : ""), pill: "à modifier" }); } }));
  conf.all = conf.ok + conf.diff + conf.undef;
  open.forEach(r => {
    const P = pass[r.pj] || {}, closed = P.closed || {}, L = launchOf(doc, r.pj), ls = launchState(L), ph = phaseOfEtat(r.etat), dd = days(r.depart), da = days(r.arrivee);
    if ((ph === "tests" || ph === "depart") && dd != null && dd <= 30 && !closed.rai) { const v = raiVerdict(raiD[r.pj], r.gamme);
      if (v.k !== "ok") todo.push({ key: "rai:" + r.pj, f: "rai", t: dd <= 10 || v.blocking ? "bad" : "warn", pj: r.pj, etat: r.etat, d: dd,
        what: "RAI : " + v.signed + " / " + v.signers + " signatures" + (v.blocking ? " · " + v.blocking + " action" + (v.blocking > 1 ? "s" : "") + " bloquante" + (v.blocking > 1 ? "s" : "") : v.todo ? " · " + v.todo + " contrôle" + (v.todo > 1 ? "s" : "") + " à faire" : ""),
        sub: "Départ le " + fd(r.depart) + (dd < 0 ? " · dépassé de " + -dd + " j" : ""), pill: dd < 0 ? "en retard" : "J-" + dd }); }
    if (!closed.appro) { let late = false; try { late = lateAchat(achatsDoc, r.pj); } catch (e) { late = false; }
      if (late) todo.push({ key: "ach:" + r.pj, f: "ach", t: "warn", pj: r.pj, etat: r.etat, d: 50, what: "Achat en retard de livraison", sub: "Achats / Appro · l'étape Appro n'est pas clôturée", pill: "achat" }); }
    if (!ls.launched && !closed.design && !closed.config && (ph === "design" || ph === "appro") && da != null && da <= 14)
      todo.push({ key: "fab:" + r.pj, f: "fab", t: da <= 3 ? "bad" : "warn", pj: r.pj, etat: r.etat, d: da,
        what: "Fiche de lancement de fab : " + ls.signed + " / " + ls.total + " signatures", sub: "Arrivée le " + fd(r.arrivee) + (da < 0 ? " · passée" : ""), pill: da < 0 ? "en retard" : "J-" + da });
  });
  todo.sort((a, b) => (a.t === b.t ? 0 : a.t === "bad" ? -1 : 1) || a.d - b.d || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
  // colonnes du parc (par départ le plus proche)
  const colsP = {}; all.forEach(r => { (colsP[colOf(r)] = colsP[colOf(r)] || []).push(r); });
  Object.values(colsP).forEach(L => L.sort((a, b) => String(a.depart || "9").localeCompare(String(b.depart || "9")) || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true })));
  if (colsP.ship) colsP.ship.reverse();
  // machines à la une : au banc d'abord, puis en fabrication, départ le plus proche ; une image de gamme
  const rank = r => ({ tests: 0, depart: 1, fab: 2 })[colOf(r)] ?? 9;
  const featured = open.filter(r => gammeImg(r.gamme) && rank(r) < 9).sort((a, b) => rank(a) - rank(b) || String(a.depart || "9").localeCompare(String(b.depart || "9"))).slice(0, 3).map(r => {
    const dd = days(r.depart), v = raiVerdict(raiD[r.pj], r.gamme), nd = cfg.find(x => x.r.pj === r.pj), diff = nd ? Object.values(nd.cells).filter(c => c.st && c.st.state === "diff").length : 0;
    return { r, tags: [{ k: r.pj, v: PH[phaseOfEtat(r.etat)] + (r.gamme ? " · " + r.gamme : ""), tone: "stage" },
      diff ? { k: "Configuration", v: diff + " élément" + (diff > 1 ? "s" : "") + " à modifier", tone: "bad" } : { k: "RAI", v: v.signed + " / " + v.signers + " signatures", tone: v.k === "ok" ? "ok" : "warn" },
      { k: "Départ", v: r.depart ? fd(r.depart) + (dd != null && dd >= 0 ? " · J-" + dd : "") : "à planifier", tone: dd != null && dd < 0 ? "bad" : "navy" }] }; });
  const chips = open.filter(r => days(r.depart) != null && days(r.depart) >= 0).sort((a, b) => String(a.depart).localeCompare(String(b.depart))).slice(0, 4).map(r => ({ pj: r.pj, l: r.pj + " · départ " + fd(r.depart) }));
  const search = all.map(r => { const m = r.legacy ? {} : getPjMeta(r.pj, r), sn = r.legacy ? (r.sn || []).join(" ") : m.numSerie || "";
    return { pj: r.pj, etat: r.etat, legacy: !!r.legacy, nom: info[r.pj].nom, phase: r.legacy ? "parc SAV" : PH[phaseOfEtat(r.etat)], hay: (r.pj + " " + info[r.pj].nom + " " + sn).toLowerCase() }; });
  const closedOpen = open.reduce((s, r) => s + info[r.pj].closed, 0);
  return { total: all.length, byPj, info, nSteps, todo, flag: new Set(todo.map(x => x.pj)), conf, cols: colsP, featured, chips, search,
    examples: [...open.slice(0, 2).map(r => r.pj), ...open.map(r => info[r.pj].nom).filter(Boolean).slice(0, 1)],
    k: { open: open.length, ship: rows.length - open.length, old: legacy.length, diff: conf.diff, diffM: diffM.size, closed: closedOpen, steps: open.length * nSteps,
      launched: open.filter(r => launchState(launchOf(doc, r.pj)).launched).length } };
}

// v833 (demandé : « dans la recherche, chercher aussi les composants et avoir la liste des PJ associés, comme la pompe CRN 20-12 ») :
// index des composants de la configuration machine de tout le parc (en cours, expédiées, avant l'ordo), mêmes valeurs que Configurations
// (prévu et monté, configRows). Calculé seulement quand on cherche. Une machine dont la configuration ne se lit pas est passée.
export const compKey = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
export function compIndex(rows, doc) {
  const cols = configColumns(doc).filter(c => !c.yesno), out = [];
  (rows || []).forEach(r => { let x; try { x = configRows([r], doc, cols)[0]; } catch (e) { return; } if (!x) return;
    cols.forEach(c => { const cell = x.cells[c.k]; if (!cell) return; const st = cell.st;
      const vals = st ? [[st.need, "prévu"], [st.act, "monté"]] : [[cell.isRef ? "" : cell.v, "prévu"]];
      const seen = new Set();
      vals.forEach(([v, kind]) => { const s = String(v == null ? "" : v).trim(), k = compKey(s); if (!k || isNa(s) || /^(oui|non)$/i.test(s) || seen.has(k)) return; seen.add(k);
        out.push({ pj: r.pj, etat: r.etat, legacy: !!r.legacy, col: c.l, val: s, key: k, kind }); }); });
    // v835 : ce que recommande le sizer du PJ (pompe, roue, injecteur) se trouve aussi
    const sv = ((((((doc && doc.pass) || {})[r.pj] || {}).sizer || {}).cur) || {}).v;
    if (sv) [[sv.pump, "Pompe cycle"], [sv.wheel, "Roue"], [sv.injector, "Injecteur"]].forEach(([v, col]) => { const s = String(v || "").trim(), k = compKey(s); if (k) out.push({ pj: r.pj, etat: r.etat, legacy: !!r.legacy, col: col + " (sizer)", val: s, key: k, kind: "sizer" }); });
  });
  return out;
}
// recherche dans l'index : groupes { col, val, pjs: [{ pj, etat, legacy, kind }] }, plus de machines d'abord ; au moins 2 caractères
// v836 (demandé : « "filtre" doit trouver le filtre Schaffner ») : le nom de l'élément (col) compte aussi ; un groupe trouvé par sa valeur passe avant
// un groupe trouvé seulement par le nom de l'élément ; `all` = nombre de groupes avant la coupe (la vue dit « et N autres »)
export function compMatches(index, q, max = 6) {
  const k = compKey(q); if (k.length < 2) return [];
  const g = new Map(), colKey = new Map();
  (index || []).forEach(e => { let ck = colKey.get(e.col); if (ck == null) { ck = compKey(e.col); colKey.set(e.col, ck); }
    const byVal = e.key.includes(k); if (!byVal && !ck.includes(k)) return; const id = e.col + "|" + e.key; let x = g.get(id);
    if (!x) { x = { col: e.col, val: e.val, key: e.key, byVal, pjs: [], seen: new Set() }; g.set(id, x); }
    if (!x.seen.has(e.pj)) { x.seen.add(e.pj); x.pjs.push({ pj: e.pj, etat: e.etat, legacy: e.legacy, kind: e.kind }); } });
  const all = [...g.values()].map(({ seen, ...x }) => ({ ...x, pjs: x.pjs.sort((a, b) => String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true })) }))
    .sort((a, b) => (b.byVal - a.byVal) || ((b.key === k) - (a.key === k)) || b.pjs.length - a.pjs.length || a.val.localeCompare(b.val, "fr", { numeric: true }));
  const out = all.slice(0, max); out.all = all.length; return out;
}
