// v413 (demandé : « des machines sont sorties avant l'ordo : les mettre dans le passeport, sans infos d'ordo ni de tests, d'après les machines du SAV ») :
// machines du parc SAV (planning/sav.parc, saisies dans SAV / MES › Parc) absentes du planning → lignes de passeport « avant l'ordo ».
// Rien n'est écrit dans le planning : ces lignes n'existent que dans le passeport (etat SHIPPED, legacy = true).
const baseOf = pj => String(pj || "").trim().toUpperCase().replace(/-\d+[A-Z]*$/, "");

// v779 (demandé : « PJ337, il y a 40 ORC : 40 lignes de passeport, de PJ337-1 à PJ337-40 ») : un projet du parc à plusieurs ORC
// (« Nombre d'ORC » = nbOrc, sinon un S/N par ORC) donne une ligne par machine, PJxxx-1 à PJxxx-N, chacune avec son S/N (dans l'ordre).
const snList = p => (Array.isArray(p.sn) ? p.sn : String(p.sn || "").split(",")).map(s => String(s).trim()).filter(Boolean);
export function legacyRows(data, parc) {
  const known = new Set((data || []).filter(r => r && r.pj).map(r => baseOf(r.pj)));
  return Object.entries(parc || {})
    .filter(([pj, p]) => p && /^PJ\w+/i.test(pj) && !known.has(baseOf(pj)))
    .flatMap(([pj, p]) => {
      const row = { pj, etat: "SHIPPED", legacy: true, gamme: p.gamme || "", nomProjet: p.nom || "", pays: p.pays || "", ville: p.ville || "", sn: snList(p),
        contrat: p.contrat || "", contratNo: p.contratNo || "", contratStatut: p.contratStatut || "", mes: p.mes || "", application: p.application || "" };
      const n = Math.max(parseInt(p.nbOrc, 10) || 0, row.sn.length);
      if (n < 2 || baseOf(pj) !== pj.trim().toUpperCase()) return [row];
      const sn = [...row.sn].sort((x, y) => x.localeCompare(y, "fr", { numeric: true }));
      return Array.from({ length: n }, (_, i) => ({ ...row, pj: pj.trim() + "-" + (i + 1), sn: sn[i] ? [sn[i]] : [] }));
    })
    .sort((a, b) => a.pj.localeCompare(b.pj, "fr", { numeric: true }));
}

// v634 : toutes les machines pour Passeport ORC › Configurations — planning, parc SAV sorti avant l'ordo, puis les PJ connus seulement
// du passeport (pass, repris du « Tableau configuration machines » avec leur gamme)
export function confAllRows(data, parc, machinesDoc) {
  const plan = (data || []).filter(r => r && r.pj), old = legacyRows(plan, parc), seen = new Set([...plan, ...old].map(r => String(r.pj).toUpperCase()));
  const extra = Object.entries((machinesDoc && machinesDoc.pass) || {}).filter(([pj]) => /^PJ\w+/i.test(pj) && !seen.has(pj.toUpperCase()))
    .map(([pj, P]) => ({ pj, etat: "SHIPPED", legacy: true, gamme: (P && P.gamme) || "", nomProjet: (P && P.nom) || "", sn: [] }));
  return [...plan, ...old, ...extra];
}
