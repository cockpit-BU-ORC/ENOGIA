// v630 (demandé : « rajouter une catégorie pour les appros longs, liés à la page Achats / Appro via le PJ ») : lignes d'achat de chaque
// machine, lues dans Achats / Appro et transmises gelées à la page Production ORC (kit) — désignation, fournisseur, délai (LT de l'article
// s'il vaut plus de 1, sinon LT du fournisseur, en jours), n° de PO, livraison prévue et statut. La page garde celles au-dessus du seuil.
const isoOf = v => (v ? String(v).slice(0, 10) : "");
const keyOf = c => String(c.ref || "") + (c.version ? "-" + c.version : "");
export const normPj = v => String(v || "").trim().toUpperCase().replace(/\s+/g, "");

export function approsByPj(achatsDoc) {
  if (!achatsDoc) return Object.freeze({});
  const comps = achatsDoc.composants || {}, fours = achatsDoc.fournisseurs || {}, projets = achatsDoc.projets || {}, po = achatsDoc.po || {};
  const byKey = {}; Object.entries(comps).forEach(([id, c]) => { if (c) { byKey[keyOf(c)] = { ...c, id }; byKey["#" + id] = { ...c, id }; } });
  const out = {};
  Object.values(achatsDoc.lignes || {}).forEach(l => {
    if (!l) return;
    const f = l.projetId && projets[l.projetId], pj = normPj((f && f.machine) || l.pj); if (!pj) return;
    const art = byKey[String(l.ref || "")] || (l.composantId && byKey["#" + l.composantId]) || null;
    const fid = (art && art.fournisseurId) || l.fournisseurId || "", four = fours[fid] || {};
    const lt = art && +art.delaiJ > 1 ? +art.delaiJ : +four.ltJ || 0;
    const p = l.poId && po[l.poId] && !po[l.poId].annule ? po[l.poId] : null;
    (out[pj] = out[pj] || []).push(Object.freeze({ des: String((art && art.designation) || l.designation || l.ref || "Ligne d'achat"), ref: String(l.ref || ""), four: String(four.nom || ""), lt,
      po: p ? String(p.numero || "") : "", livraison: p ? isoOf(p.dateLivraison) : "", statut: p ? String(p.statut || "envoyee") : "apasser", besoin: isoOf(l.dateBesoin) }));
  });
  Object.keys(out).forEach(k => Object.freeze(out[k]));
  return Object.freeze(out);
}
