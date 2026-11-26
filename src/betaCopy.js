// v431 (signalé : « quand je copie la production vers la bêta, il n'y a pas toutes les informations ») : la copie suivait une
// liste écrite à la main (BETA_DOCS), où manquaient les documents ajoutés depuis — brouillon du planificateur (plan), transports,
// compétences SAV, signatures (testsign_<PJ>), images du livret (testbook_img_<clé>), copies du Cash in… On part maintenant de la
// liste réelle des documents de la base : tout document de production est copié, et un document de bêta qui n'existe plus en
// production est retiré, pour que la bêta soit le reflet exact de la production.
// Jamais copiés : comptes connus (communs aux deux versions), sauvegardes, transports (le serveur écrit déjà celui de la bêta),
// fiche du lundi (ses destinataires recevraient aussi les mails de la bêta).
const SKIP = id => id === "knownUsers" || id === "transports" || id === "usage" || id === "digest" || id === "cashinWeekly" || /^backup_/.test(id);

export function betaCopyPlan(ids) {
  const all = (ids || []).map(String);
  const prod = all.filter(id => !/^beta_/.test(id) && !SKIP(id));
  const keep = new Set(prod.map(id => "beta_" + id));
  const remove = all.filter(id => /^beta_/.test(id) && !keep.has(id) && !SKIP(id.replace(/^beta_/, "")));
  return { copy: prod, remove };
}

// Repli quand la liste des documents ne peut pas être lue : noms connus + un document de signatures par PJ du planning.
// v598 (signalé : « quand je copie la prod vers la bêta, les infos CoTech ne se copient pas ») : la liste de secours oubliait les documents
// ajoutés depuis (CoTech, livrables, retours, Production ORC, objectifs atelier) ; elle les reprend tous.
export const BETA_EXTRA = ["plan", "planHistory", "importIndex", "initialBackup", "cashinShared", "cashinProduit", "savSkills", "savSkillsCat",
  "cotech", "livrables", "retours", "prodAtelier", "atelierGoals", "changeLog"];
// v598 : Production ORC vit dans ses propres collections (orc_<nom>) ; la copie les reprend aussi (beta_orc_<nom>), à l'identique.
export function orcCopyPlan(prodIds, betaIds) {
  const p = new Set((prodIds || []).map(String));
  return { copy: [...p], remove: (betaIds || []).map(String).filter(id => !p.has(id)) };
}
export const fallbackIds = (known, rows) => [...new Set([...(known || []), ...BETA_EXTRA, ...(rows || []).map(r => r && r.pj).filter(Boolean).map(pj => "testsign_" + pj)])];
