// v707 (audit V690, R3) : compétences d'une personne, cochées au même endroit (Personnes et accès), en plus de son rôle.
// Rien n'est recopié : chaque compétence se lit et s'écrit dans sa source.
//   testeur     → planning/tests.testers ({ id, name, email })
//   cotech      → planning/profiles.byEmail[…].cotech ("" | "m" propose | "v" valide)
//   correcteur  → planning/prodAtelier.correcteurs (adresses ; règles Firestore : propriétaire seul)
import { testersOf, newId } from "./testPlan";

const lc = v => String(v || "").trim().toLowerCase();

export const SKILLS = [
  ["testeur", "Testeur", "Apparaît dans Tests (bancs, affectations, fiches à signer)"],
  ["cotechM", "CoTech : propose", "Propose des sujets de CoTech"],
  ["cotechV", "CoTech : valide", "Valide, priorise et place les sujets sur une séance"],
  ["correcteur", "Correcteur des temps", "Corrige les temps enregistrés dans Production ORC"],
];

export const testerByMail = (testsDoc, email) => { const e = lc(email); return e ? testersOf(testsDoc).find(t => lc(t.email) === e) || null : null; };

export function skillsOf({ profile, testsDoc, prodAt, email }) {
  const cot = (profile && profile.cotech) || "";
  const corr = prodAt && Array.isArray(prodAt.correcteurs) ? prodAt.correcteurs.map(lc) : [];
  return { testeur: !!testerByMail(testsDoc, email), cotechM: cot === "m", cotechV: cot === "v", correcteur: !!lc(email) && corr.includes(lc(email)) };
}

// Testeur : l'ajouter (ou rattacher l'adresse à un testeur du même nom sans adresse) ; le retirer seulement sans test affecté.
// → { doc } (document tests suivant) ou { error } (phrase pour l'utilisateur)
export function setTesterSkill(testsDoc, { email, name }, on) {
  const e = lc(email), list = testersOf(testsDoc), cur = testerByMail(testsDoc, e);
  if (!e) return { error: "Adresse manquante" };
  if (on) {
    if (cur) return { doc: testsDoc };
    const same = list.find(t => !lc(t.email) && lc(t.name) && lc(t.name) === lc(name));
    if (same) return { doc: { ...testsDoc, testers: list.map(t => (t === same ? { ...t, email: e } : t)) } };
    return { doc: { ...testsDoc, testers: [...list, { id: newId("t"), name: String(name || e).trim(), email: e }] } };
  }
  if (!cur) return { doc: testsDoc };
  const busy = Object.values((testsDoc && testsDoc.plans) || {}).some(p => p && (p.assign || []).some(a => a.tid === cur.id));
  if (busy) return { error: (cur.name || e) + " a des tests affectés : retirez ses affectations dans Tests › Par testeur d'abord" };
  return { doc: { ...testsDoc, testers: list.filter(t => t.id !== cur.id) } };
}

// CoTech : propose et valide s'excluent (valide comprend propose) ; décocher l'un remet « non ».
export const cotechNext = (cur, key, on) => (on ? (key === "cotechV" ? "v" : "m") : (key === "cotechV" ? (cur === "v" ? "" : cur || "") : (cur === "m" ? "" : cur || "")));

export function setCorrecteurSkill(list, email, on) {
  const e = lc(email), L = (Array.isArray(list) ? list : []).map(lc).filter(Boolean);
  return on ? (L.includes(e) ? L : [...L, e]) : L.filter(x => x !== e);
}
