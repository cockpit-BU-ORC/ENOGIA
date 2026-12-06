// v715 (audit V690, S5) : garde des commentaires — planning/comments (et beta_comments) est un document partagé où chacun écrit des
// listes entières par PJ ; les règles Firestore ne savent pas vérifier l'auteur élément par élément. Le site ne modifie jamais le texte
// d'un commentaire et seuls les admins en suppriment : la fonction serveur compare avant / après chaque écriture d'un compte et remet
// l'original si le texte (ou l'auteur, la date…) d'un commentaire existant a changé, ou si un commentaire a disparu sans admin.
// Ce qui reste libre : « Vu », « Traité », réactions, état d'une demande (champs qui changent dans le site).
"use strict";

// champs figés à l'écriture du commentaire
const FIXED = ["author", "text", "date", "linkedDate", "private", "mentions", "groupId", "groupPjs"];
const keyOf = c => (c && typeof c === "object" ? String(c.date || "") + "|" + String(c.author || "") : "");
const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);

// before / after : byPj des deux états ; canDelete : l'auteur de l'écriture peut supprimer (admin)
// → { patch: { PJ: liste remise } , events: [{ pj, kind: "modifié" | "supprimé", key, fields }] }
function guardComments(before, after, canDelete) {
  const patch = {}, events = [];
  const B = before || {}, A = after || {};
  Object.keys(B).forEach(pj => {
    const old = Array.isArray(B[pj]) ? B[pj] : [], cur = Array.isArray(A[pj]) ? A[pj] : [];
    const byKey = new Map(); cur.forEach((c, i) => { const k = keyOf(c); if (k && !byKey.has(k)) byKey.set(k, i); });
    let list = null, added = false; const touch = () => { if (!list) list = cur.map(c => (c && typeof c === "object" ? { ...c } : c)); return list; };
    old.forEach(o => {
      const k = keyOf(o); if (!k || k === "|") return;
      if (!byKey.has(k)) {
        if (canDelete) return;
        const L = touch(); L.push({ ...o }); added = true; events.push({ pj, kind: "supprimé", key: k, fields: [] });
        return;
      }
      const i = byKey.get(k), c = cur[i], diff = FIXED.filter(f => !same(o[f], c[f]));
      if (!diff.length) return;
      const L = touch(); const n = { ...L[i] };
      diff.forEach(f => { if (o[f] === undefined) delete n[f]; else n[f] = o[f]; });
      L[i] = n; events.push({ pj, kind: "modifié", key: k, fields: diff });
    });
    // un commentaire remis reprend sa place par date (les listes sont écrites dans l’ordre des dates)
    if (list) patch[pj] = added ? list.slice().sort((x, y) => String((x && x.date) || "").localeCompare(String((y && y.date) || ""))) : list;
  });
  // (un PJ entier vidé par un non-admin : tous ses commentaires reviennent par la même règle)
  return { patch, events };
}

// admin = propriétaire, ou niveau « a » sur Planning ou Projets pour son rôle (même calcul que les règles Firestore et le site)
const OWNER = "gabriel.vincent@enogia.com";
const mailKey = m => String(m || "").toLowerCase().replace(/[.#$[\]/]/g, "_");
function isAdminEmail(email, accessDoc, profilesDoc) {
  const e = String(email || "").toLowerCase(); if (!e) return false;
  if (e === OWNER) return true;
  const p = ((profilesDoc && profilesDoc.byEmail) || {})[mailKey(e)] || {};
  const role = p.role || "autre", lv = (accessDoc && accessDoc.levels) || {};
  return ((lv.planning || {})[role] === "a") || ((lv.projets || {})[role] === "a");
}

module.exports = { FIXED, keyOf, guardComments, isAdminEmail };
