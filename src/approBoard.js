// v688 (maquette v687-achats-passeport.html, « Les trois réunis » validé : « Go achats ») : avancement des achats d'une machine dans
// l'étape « Appro / Achats » du passeport — une barre de toutes les lignes, les gros composants (éléments achetés de la configuration
// machine) et une barre par famille (scope) d'Achats / Appro, puis les commandes (PO). Lecture seule : on modifie dans Achats / Appro.
// Statut d'une ligne comme la page Achats : celui de son PO (non annulé), sinon non conforme, livrée sans PO, ou l'ancien statut.

export const APPRO_ST = [["apasser", "À commander"], ["envoyee", "Commandé"], ["attente", "En attente de livraison"], ["livre", "Livré"]];
export const APPRO_LABEL = { ...Object.fromEntries(APPRO_ST), nc: "Non conforme" };
const RANK = { apasser: 0, envoyee: 1, attente: 2, livre: 3 };
const LEGACY = { besoin: "apasser", consult: "apasser", commande: "envoyee", confirme: "attente", expedie: "attente", recu: "livre" };
const isoOf = v => { const s = String(v || ""); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ""; };
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const zero = () => ({ n: 0, apasser: 0, envoyee: 0, attente: 0, livre: 0, nc: 0, late: 0, due: "", last: "" });
function add(o, x) {
  o.n++; o[x.st]++;
  if (x.late) o.late++;
  if (x.st !== "livre" && x.due && x.due > o.due) o.due = x.due;       // dernière livraison attendue
  if (x.st === "livre" && x.due && x.due > o.last) o.last = x.due;     // dernière livraison reçue
}
// un groupe de lignes → son état : le moins avancé ; non conforme à part
const stageOf = o => (o.nc ? "nc" : o.apasser ? "apasser" : o.envoyee ? "envoyee" : o.attente ? "attente" : o.n ? "livre" : "");

// lignes d'achat du PJ (fiches machine d'Achats / Appro), chacune avec son statut, son scope, sa commande
export function approLines(achatsDoc, pj, todayIso = new Date().toISOString().slice(0, 10)) {
  if (!achatsDoc || !pj) return null;
  const P = String(pj).trim(), base = P.replace(/-\d+$/, "");
  const fiches = Object.entries(achatsDoc.projets || {}).filter(([, f]) => f && (String(f.machine || "").trim() === P || (!f.machine && String(f.projet || "").trim() === base)));
  const ids = new Set(fiches.map(([id, f]) => f.id || id));
  const po = achatsDoc.po || {}, comp = achatsDoc.composants || {};
  const lines = Object.entries(achatsDoc.lignes || {}).filter(([, l]) => l && (ids.has(l.projetId) || (!l.projetId && String(l.pj || "").trim() === P))).map(([id, l]) => {
    const art = comp[l.composantId] || (l.ref ? Object.values(comp).find(c => c && String(c.ref || "").toLowerCase() === String(l.ref).toLowerCase()) : null) || null;
    const p = l.poId && po[l.poId] && !po[l.poId].annule ? po[l.poId] : null;
    const raw = p ? (p.statut || "envoyee") : l.statut === "nc" ? "nc" : l.livreSansPo ? "livre" : (LEGACY[l.statut] || l.statut || "apasser");
    const st = raw === "nc" || RANK[raw] != null ? raw : "apasser", due = p ? isoOf(p.dateLivraison) : "";
    return { id, st, scope: String(l.famille || (art && art.famille) || "").trim().toUpperCase(), ref: (art && art.ref) || l.ref || "",
      label: l.designation || (art && art.designation) || l.ref || "", po: p ? p.numero || l.poId : "", source: p ? p.source || "" : "",
      due, late: !!(p && st !== "livre" && st !== "nc" && due && due < todayIso) };
  });
  return fiches.length || lines.length ? { fiches: fiches.length, lines } : null;
}

// tableau de bord : { tot, pct, fams[], comps[], pos[], retards }
//   elements = éléments de la configuration machine (elementsOf) ; refOf(el) = sa valeur prévue (pour reconnaître sa ligne)
export function approBoard(achatsDoc, pj, elements, refOf, todayIso = new Date().toISOString().slice(0, 10)) {
  const A = approLines(achatsDoc, pj, todayIso); if (!A) return null;
  const tot = zero(), fam = new Map(), byPo = new Map();
  A.lines.forEach(x => {
    add(tot, x);
    const k = x.scope || "SANS FAMILLE"; if (!fam.has(k)) fam.set(k, { k, l: x.scope ? x.scope.charAt(0) + x.scope.slice(1).toLowerCase() : "Sans famille", ...zero() }); add(fam.get(k), x);
    if (x.po) { const o = byPo.get(x.po) || { numero: x.po, source: x.source, lignes: 0, ...zero() }; o.lignes++; add(o, x); byPo.set(x.po, o); }
  });
  const fams = [...fam.values()].map(f => ({ ...f, stage: stageOf(f) })).sort((a, b) => (a.k === "SANS FAMILLE") - (b.k === "SANS FAMILLE") || b.n - a.n || a.l.localeCompare(b.l, "fr"));
  const pos = [...byPo.values()].map(o => { const stage = stageOf(o); return { numero: o.numero, source: o.source, lignes: o.lignes, stage, livraison: stage === "livre" ? o.last : o.due, retard: o.late > 0 }; })
    .sort((a, b) => (b.retard - a.retard) || ((a.stage === "livre") - (b.stage === "livre")) || String(a.livraison || "9").localeCompare(String(b.livraison || "9")));
  // gros composants : éléments achetés de la configuration machine ; leurs lignes = celles de leur scope qui les nomment, sinon tout le scope
  const comps = (elements || []).filter(el => el && el.achat && el.scope).map(el => {
    const S = String(el.scope).trim().toUpperCase(), inScope = A.lines.filter(x => x.scope === S); if (!inScope.length) return null;
    const ref = refOf ? String(refOf(el) || "").trim() : "", keys = [norm(el.label), norm(ref)].filter(k => k.length >= 3);
    const named = inScope.filter(x => { const t = norm(x.label + " " + x.ref); return keys.some(k => t.includes(k)); });
    const L = named.length ? named : inScope, o = zero(); L.forEach(x => add(o, x));
    const stage = stageOf(o);
    return { id: el.id, l: el.label, ref, scope: S, byScope: !named.length, stage, n: o.n, livre: o.livre, late: o.late > 0,
      date: stage === "livre" ? o.last : o.due, pos: [...new Set(L.map(x => x.po).filter(Boolean))], lines: L };
  }).filter(Boolean);
  return { fiches: A.fiches, tot: { ...tot, stage: stageOf(tot) }, pct: tot.n ? Math.round(tot.livre / tot.n * 100) : 0, fams, comps, pos,
    retards: pos.filter(p => p.retard).length, enRoute: comps.filter(c => c.stage === "livre" || c.stage === "attente").length };
}
