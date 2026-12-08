// v762 (maquettes v762, choix A1 · B3 · C1 de Gabriel) : ce que montre la fiche d'un PJ (pop-up de la Liste, du Gantt, du Calendrier, de l'accueil).
//  · "full"  : fiche complète — propriétaire, admins, rôle « Chef de projet » (CdP ORC, tous les PJ) et le CdP ORC nommé sur le PJ ;
//  · "atl"   : chef d'atelier — les informations de la Liste, plus les jours de production et « Signaler un problème » ;
//  · "liste" : tous les autres (direction non admin comprise) — seulement les informations de la Liste.
// other = un chef de projet qui regarde le PJ d'un collègue (bandeau « PJ de … »).
const low = s => String(s || "").trim().toLowerCase();
export function ficheAccess({ role, owner, admin, me, orcChefs }) {
  const named = !!low(me) && (orcChefs || []).some(c => low(c) === low(me));
  if (owner || admin || named) return { view: "full", other: false };
  if (role === "cdp") return { view: "full", other: true };
  if (role === "atelier") return { view: "atl", other: false };
  return { view: "liste", other: false };
}
