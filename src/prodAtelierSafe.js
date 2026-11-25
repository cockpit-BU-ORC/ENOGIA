// v544 — garde-fous de la page « Production atelier » (page échangée par kit avec le Claude d'une autre personne).
// Toute écriture de la page passe par ici avant Firestore : nom de collection et d'identifiant simples, données JSON pures
// (pas de fonction, de date d'objet ni de référence circulaire), taille bornée, clés réservées au site refusées.
// La page n'écrit que dans planning/prodAtelier ; le planning lui est donné en lecture seule (copie gelée).
export const RESERVED = ["access", "correcteurs", "updatedAt", "updatedBy"]; // v574 : correcteurs (Production ORC) // réglés par le site seulement
export const MAX_ITEM = 50000; // caractères JSON par élément
const COLL = /^[a-z][A-Za-z0-9]{0,30}$/, ID = /^[A-Za-z0-9_-]{1,60}$/;

function depthOf(v, d = 0) { if (d > 8) return d; if (v && typeof v === "object") return Math.max(d, ...Object.values(v).map(x => depthOf(x, d + 1))); return d; }
export function safeItem(c, id, data) {
  if (!COLL.test(String(c)) || RESERVED.includes(c)) return { error: "Collection refusée : " + c };
  if (id !== null && !ID.test(String(id))) return { error: "Identifiant refusé : " + id };
  let json;
  try { json = JSON.stringify(data); } catch (e) { return { error: "Données non enregistrables (référence circulaire ?)" }; }
  if (json === undefined) return { error: "Données vides" };
  if (json.length > MAX_ITEM) return { error: "Élément trop gros (" + Math.round(json.length / 1000) + " ko, 50 ko au plus)" };
  const value = JSON.parse(json);
  if (depthOf(value) > 8) return { error: "Données trop imbriquées (8 niveaux au plus)" };
  return { value };
}
// Planning en lecture seule pour la page : copie des champs utiles, gelée (une écriture dessus est sans effet et ne touche jamais le site)
export function frozenRows(rows, metaOf) {
  return Object.freeze((rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => { const m = (metaOf && metaOf(r)) || {};
    return Object.freeze({ pj: r.pj, gamme: r.gamme || "", etat: r.etat || "", nomProjet: m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : "", pays: m.pays && m.pays !== "—" ? m.pays : "",
      arrivee: r.arrivee || null, debutProd: r.debutProd || null, finProd: r.finProd || null, tests: r.tests || null, testsFin: r.testsFin || null, depart: r.depart || null, banc: r.banc || null }); }));
}
