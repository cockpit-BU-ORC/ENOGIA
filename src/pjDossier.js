// v309 (revue frontend, point 3 « le PJ n'est pas encore le centre de tout ») : ce que la fiche d'un PJ montre des autres pages.
//  · turbineOf : le besoin turbine du PJ (Turbines › Besoins) — turbines attribuées, roue, injecteur, installée, disponibilité.
//  · achatsOf : les lignes d'achat de ses fiches machine (Achats / Appro) — par statut, et les commandes (PO) avec leur livraison.
// Lecture seule : on modifie dans la page d'origine.

// v666 (« après validation, les infos ne sont pas dans les passeports ? ») : les besoins ne couvrent que les PJ en cours ; un PJ expédié,
// clos ou sorti avant l'ordo garde ses turbines (attribuées dans Turbines ou validées depuis les mails) : on calcule aussi pour eux, et à
// défaut de besoin (gamme inconnue) on lit les turbines dont le besoin est ce PJ.
const allRows = rows => (rows || []).map(r => (r && r.etat === "SHIPPED" ? { ...r, etat: "_SHIPPED" } : r));
// injecteur relevé (v665 : injDemande « EDP · 3/11 bouchages » ; v666 : injRef, injB)
const injOf = t => (t && (t.injRef || String(t.injDemande || "").split(" · ")[0].trim())) || "";
const bouchOf = t => { if (!t) return null; if (t.injB != null) return +t.injB; const m = /(\d+)(?:\/\d+)?\s*bouchage/.exec(String(t.injDemande || "")); return m ? +m[1] : null; };
const openDoc = d => ({ ...(d || {}), clos: {} });
function turbFromRaw(prodDoc, pj) {
  const L = Object.values((prodDoc && prodDoc.turbines) || {}).filter(t => t && t.besoin === "pj:" + pj);
  if (!L.length) return null;
  const slots = L.sort((a, b) => String(a.num || "").localeCompare(String(b.num || ""), "fr", { numeric: true })).map(t => ({ num: t.num || "Turbine", allouee: true, installee: t.installee ? String(t.installee) : "",
    roue: t.roue && t.step !== "s1" ? t.roue : "", inj: injOf(t), injRef: injOf(t), bouches: bouchOf(t), dispo: null, estimee: false, estNum: "", ecart: null }));
  return { cfg: null, date: "", roue: "", inj: "", slots, issues: [], complete: false, late: false, installees: slots.filter(x => x.installee).length, want: slots.length };
}
export function turbineOf(prodDoc, rows, pj, metaOf, buildNeeds, today = new Date()) {
  if (!prodDoc || !pj || !buildNeeds) return null; // v324 : calcul fourni par l'appelant (turbineNeeds chargé à la demande)
  const { needs } = buildNeeds(openDoc(prodDoc), allRows(rows), metaOf, today);
  return turbFromNeed(needs.find(x => x.key === "pj:" + pj)) || turbFromRaw(prodDoc, pj);
}
// v641 : besoins turbine de toutes les machines en un seul calcul (Configurations du Parc Machines) : { [pj]: même forme que turbineOf }
export function turbinesByPj(prodDoc, rows, metaOf, buildNeeds, today = new Date()) {
  if (!prodDoc || !buildNeeds) return {};
  const { needs } = buildNeeds(openDoc(prodDoc), allRows(rows), metaOf, today), out = {};
  (needs || []).forEach(n => { if (n && String(n.key || "").startsWith("pj:")) out[n.key.slice(3)] = turbFromNeed(n); });
  (rows || []).forEach(r => { if (r && r.pj && !out[r.pj]) { const x = turbFromRaw(prodDoc, r.pj); if (x) out[r.pj] = x; } }); // v666
  return out;
}
function turbFromNeed(n) {
  if (!n) return null;
  const slots = n.slots.filter(s => !s.extra).map(s => ({
    num: s.t ? s.t.num || "Turbine" : "", allouee: !!s.t, installee: s.installee || "",
    roue: s.roue ? s.roue.ref : s.roueMontee || "", inj: s.inj ? s.inj.ref + (s.inj.bouches != null ? " · " + s.inj.bouches + " bouchage" + (s.inj.bouches > 1 ? "s" : "") : "") : injOf(s.t && s.t.raw),
    injRef: s.inj ? s.inj.ref : injOf(s.t && s.t.raw), bouches: s.inj && s.inj.bouches != null ? +s.inj.bouches : bouchOf(s.t && s.t.raw),
    dispo: s.dispo || null, estimee: !!s.estimee, estNum: s.estNum || "", ecart: s.ecart }));
  return { cfg: n.cfg, date: n.date, roue: n.roue, inj: n.inj, slots, issues: n.issues.filter(i => i.bad).map(i => i.t), complete: !!n.complete,
    late: !!n.late, installees: n.installees || 0, want: n.want };
}

const LEGACY_ST = { besoin: "apasser", consult: "apasser", commande: "envoyee", confirme: "attente", expedie: "attente", recu: "livre" };
export const ACHAT_ST = [["apasser", "À commander"], ["envoyee", "Commande envoyée"], ["attente", "En attente de livraison"], ["livre", "Livré"], ["nc", "Non conforme"]];
const isoOf = v => { if (!v) return ""; const s = String(v); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ""; };

export function achatsOf(achatsDoc, pj, todayIso) {
  if (!achatsDoc || !pj) return null;
  const P = String(pj).trim(), base = P.replace(/-\d+$/, "");
  const fiches = Object.values(achatsDoc.projets || {}).filter(f => f && (String(f.machine || "").trim() === P || (!f.machine && String(f.projet || "").trim() === base)));
  const ids = new Set(fiches.map(f => f.id));
  const lines = Object.values(achatsDoc.lignes || {}).filter(l => l && (ids.has(l.projetId) || (!l.projetId && String(l.pj || "").trim() === P)));
  if (!fiches.length && !lines.length) return null;
  const t = todayIso || new Date().toISOString().slice(0, 10), po = achatsDoc.po || {};
  const counts = Object.fromEntries(ACHAT_ST.map(([k]) => [k, 0])), byPo = new Map();
  lines.forEach(l => {
    const p = l.poId && po[l.poId] && !po[l.poId].annule ? po[l.poId] : null;
    const st = p ? (p.statut || "envoyee") : l.statut === "nc" ? "nc" : (LEGACY_ST[l.statut] || l.statut || "apasser");
    counts[counts[st] != null ? st : "apasser"]++;
    if (p) { const k = p.numero || l.poId; const cur = byPo.get(k) || { numero: p.numero || "—", statut: st, livraison: isoOf(p.dateLivraison), lignes: 0, source: p.source || "" };
      cur.lignes++; if (isoOf(p.dateLivraison) && (!cur.livraison || isoOf(p.dateLivraison) > cur.livraison)) cur.livraison = isoOf(p.dateLivraison); byPo.set(k, cur); }
  });
  const pos = [...byPo.values()].map(x => ({ ...x, retard: x.statut !== "livre" && x.livraison && x.livraison < t })).sort((a, b) => String(a.livraison || "9").localeCompare(String(b.livraison || "9")));
  return { fiches: fiches.length, lignes: lines.length, counts, pos, retards: pos.filter(x => x.retard).length };
}

// pièces arrivées (Achats / Appro) : au lancement de la fab, en général ~90 % des lignes sont livrées
export const READY_PCT = 90;
export function piecesArrived(achatsDoc, pj, todayIso) {
  const a = achatsOf(achatsDoc, pj, todayIso);
  if (!a || !a.lignes) return null;
  const n = a.counts.livre || 0, t = a.lignes, pct = Math.round(n / t * 100);
  const waiting = a.pos.filter(p => p.statut !== "livre").map(p => ({ numero: p.numero, livraison: p.livraison, retard: !!p.retard }));
  return { n, t, pct, ready: pct >= READY_PCT, aCommander: a.counts.apasser || 0, waiting, pos: a.pos, retards: a.retards };
}
