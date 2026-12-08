// v684 (maquette v683-rai-tuiles.html validée : « Oui go RAI ») : la RAI en tuiles, comme la fiche de lancement de fab.
// Six tuiles : Identification des composants, Documentation, Dossier qualité, Inspection visuelle, Plan d'action, Signatures.
// Une tuile compte ses contrôles faits (OK, NOK ou S.O. = fait ; NOK = rouge), ses actions traitées, ses signatures.
import { raiSections, raiSection, RAI_SIGNERS } from "./rai";

export const RAI_TILES = [
  { id: "comps", l: "Identification des composants", sub: "S/N et plaques", icon: "tag", unit: "contrôlés", bad: "NOK", words: "OK" },
  { id: "docs", l: "Documentation", sub: "fournie avec la machine", icon: "copy", unit: "contrôlés", bad: "manquant", words: "Reçu" },
  { id: "qual", l: "Dossier qualité", sub: "fiches de production", icon: "checkCircle", unit: "contrôlés", bad: "manquant", words: "Reçu" },
  { id: "visu", l: "Inspection visuelle", sub: "constats photo", icon: "image", unit: "contrôlés", bad: "à reprendre", words: "Conforme" },
  { id: "actions", l: "Plan d'action", sub: "réserves et relances", icon: "flag", unit: "traitées", bad: "bloquante" },
  { id: "valid", l: "Signatures", sub: "Perf. industrielle, chef d'atelier", icon: "edit", unit: "signées" },
];
// chiffres de chaque tuile : n (à faire en tout), ok (faits), bad (NOK / manquants / actions bloquantes ouvertes)
// v769 : pics = nombre de photos par point (un point qui demande N photos reste à faire sans elles)
export function raiTileStats(R, gamme, pics) {
  const by = {}, secs = raiSections(gamme, R);
  secs.forEach(s => { const x = raiSection(R, s, pics); by[s.id] = { n: x.total, ok: x.done, bad: x.nok, so: x.so }; }); // v768 : so = S.O. hors total
  const acts = (R && R.actions) || [], signs = (R && R.signs) || {};
  by.actions = { n: acts.length, ok: acts.filter(a => a.done).length, bad: acts.filter(a => a.bloq && !a.done).length };
  by.valid = { n: RAI_SIGNERS.length, ok: RAI_SIGNERS.filter(([s]) => signs[s] && signs[s].at).length, bad: 0 };
  RAI_TILES.forEach(t => { if (!by[t.id]) by[t.id] = { n: 0, ok: 0, bad: 0 }; by[t.id].full = (by[t.id].n > 0 && by[t.id].ok === by[t.id].n && !by[t.id].bad) || (by[t.id].n === 0 && by[t.id].so > 0); });
  const ctl = ["comps", "docs", "qual", "visu"], tot = ctl.reduce((a, k) => a + by[k].n, 0), done = ctl.reduce((a, k) => a + by[k].ok, 0);
  return { by, tot, done };
}
// lignes d'une tuile de contrôle encore à faire (pour « Tout OK »)
export function raiTodo(R, gamme, id) {
  const s = raiSections(gamme, R).find(x => x.id === id), rows = (R && R.rows) || {};
  return s ? s.groups.flatMap(([, L]) => L).filter(x => !(rows[x.id] && rows[x.id].ok)) : [];
}
