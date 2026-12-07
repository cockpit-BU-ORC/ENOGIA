// v747 (« on a perdu tous les tickets » : une reprise de l'historique sans ticket coché envoyait tickets = {} en setDoc merge,
// ce qui REMPLACE le champ entier dans Firestore) — garde-fous et restauration depuis la sauvegarde quotidienne (V713).
const isPlain = v => v && typeof v === "object" && !Array.isArray(v);

// une fusion ne porte jamais une carte vide : Firestore la prendrait pour « remplacer par rien »
export function cleanMerge(obj) {
  return Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => !(isPlain(v) && !Object.keys(v).length)));
}

// valeurs de la sauvegarde (étiquettes « $t » de functions/backup.js) → valeurs à réécrire
export function revive(v) {
  if (Array.isArray(v)) return v.map(revive);
  if (!isPlain(v)) return v;
  if (v.$t === "time") return new Date(v.v);
  if (v.$t) return v.v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
}

// ce que la sauvegarde remet : seulement les tickets et interventions absents aujourd'hui (rien n'est écrasé ;
// une intervention mise à la corbeille depuis la sauvegarde reste à la corbeille)
export function restorePlan(body, docId, cur) {
  const B = (((body || {}).collections || {}).planning || {})[docId];
  if (!B) return null;
  const C = cur || {}, trash = C.trash || {};
  const pick = (k, skip) => Object.fromEntries(Object.entries(B[k] || {}).filter(([id]) => !(C[k] || {})[id] && !(skip && skip[id])).map(([id, x]) => [id, revive(x)]));
  const tickets = pick("tickets"), inters = pick("inters", trash);
  return { day: ((body.meta || {}).day) || "", tickets, inters, inBackup: { tickets: Object.keys(B.tickets || {}).length, inters: Object.keys(B.inters || {}).length } };
}
