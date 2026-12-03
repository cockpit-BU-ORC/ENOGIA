// v678 (maquette v678f validée) : la tuile « Caisses atelier » de la fiche de lancement de fab = un état des lieux de la caisse du PJ, lu
// dans Production ORC › Caisses (caisses de l'ordo, V630) : lignes mises en caisse par sous-ensemble, ce qui manque au stock, appros longs
// (Achats / Appro) et leur date face à la date « prête pour le » (J-14 de l'arrivée du skid). Rien ne s'écrit ici : on regarde, puis
// « État des lieux vu ». Module pur (testé par launchCaisse.test.js) ; la lecture des données se fait dans useLaunchCaisse.js.
import { ordoCrates, ordoCfg, longOf, normPj } from "./prodorc/caisseModel";

const fdd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
// orc = { config: { reference }, stock, caisses, planConfig } (collections orc_* : objets par identifiant)
export function caisseReport({ orc, rows, pj, appros, today }) {
  const ref = (orc && orc.config && orc.config.reference) || {}, bom = ref.CAISSE_BOM || {};
  if (!Object.keys(bom).length) return { state: "nobom" };
  const stock = Object.entries((orc && orc.stock) || {}).map(([id, v]) => ({ id, ...v })), cfg = ((orc && orc.planConfig) || {}).caisses || {}, data = (orc && orc.caisses) || {};
  const R = ordoCrates({ rows, bom, stock, cfg, data, today }), P = normPj(pj), c = R.crates.find(x => x.pj === P);
  if (!c) return { state: R.removed.some(x => x.pj === P) ? "removed" : "out" };
  const chk = (c.d && c.d.checked) || {}, byType = [];
  (((bom[c.g] || {}).lines) || []).forEach((l, i) => { const t = l[0] || "Divers"; let b = byType.find(x => x.type === t); if (!b) { b = { type: t, n: 0, f: 0 }; byType.push(b); } b.n++; if (chk[i]) b.f++; });
  const miss = c.miss.map(m => ({ type: m.l.type || "", des: m.l.des, q: m.q, how: m.art && m.art.commande ? "commandé, pas encore au stock" : "à commander", k: "warn" }));
  const longs = longOf(appros, pj, ordoCfg(cfg).longWeeks, c.due).filter(a => a.statut !== "livre")
    .map(a => ({ type: "Appro long", des: a.des, q: "", how: (a.po ? "commandé (" + a.po + ")" : "commandé") + (a.livraison ? ", attendu le " + fdd(a.livraison) : ", sans date"), k: a.late ? "bad" : "warn", late: a.late }));
  const notIn = c.dispo - c.filled > 0 ? c.dispo - c.filled : 0;
  return { state: "ok", pj: P, due: c.due, ready: c.ready, filled: c.filled, total: c.total, fill: c.total ? c.filled / c.total : 0, notIn, byType, miss: [...longs, ...miss], late: longs.some(a => a.late), crate: c.state,
    sig: [c.filled, c.total, c.miss.length, longs.length, longs.filter(a => a.late).length].join("|") };
}
// phrase de synthèse
export function caisseSentence(R) {
  if (!R || R.state !== "ok") return "";
  const late = R.miss.filter(m => m.k === "bad");
  if (late.length) return late.length + " appro" + (late.length > 1 ? "s" : "") + " long" + (late.length > 1 ? "s" : "") + " arrive" + (late.length > 1 ? "nt" : "") + " après la date de la caisse (" + fdd(R.due) + ")";
  if (R.ready) return "La caisse est prête : toutes les lignes sont dedans";
  if (!R.miss.length) return "Tout est au stock ou en caisse" + (R.notIn ? " · " + R.notIn + " ligne" + (R.notIn > 1 ? "s" : "") + " à mettre en caisse" : "");
  return "Il manque " + R.miss.length + " article" + (R.miss.length > 1 ? "s" : "") + " ; rien n'arrive après la date de la caisse (" + fdd(R.due) + ")";
}
