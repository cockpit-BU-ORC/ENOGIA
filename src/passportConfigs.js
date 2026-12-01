// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (rien à ressaisir). Une ligne par PJ, colonnes groupées par famille ; une valeur différente de la référence
// de la gamme est un écart (off). Répartition par élément pour la vue filtrée.
import { ELEC_LABEL, NR, activeComponents, componentsOf, elecListsOf, launchOf, plugCount, refOf, offRef, launchState, HOLES } from "./launchFab";
import { gammeKey, stdOf, elementsOf, MACHINE_FAMILIES, DEFAULT_ELEMENTS, TURB_STD_OFF } from "./passport";

const has = v => v != null && String(v).trim() !== "";
// colonnes : { k, l, fam, fid, el, opts, refKind, get(L, ctx) → { v, ref, st } }
// v620 : configuration machine par familles (MACHINE_FAMILIES) ; v632 : toutes les colonnes (électrique, turbine, pompes et vannes,
// composants de la fiche, software) suivent la même règle installé / nécessaire (machineState) et se règlent dans la bulle d'une case.
const SHORT = { elecPuissance: "Marque", jacket: "Jacket water", flexibleLub: "Type de flexible", bouchages: "Bouchages", vprop: "Vannes prop.",
  bypassVannes: "Vannes bypass", bypassAct: "Actionneurs bypass", pompeCycle: "Pompe cycle", pompeCooling: "Pompe cooling", software: "Software", capteursVib: "Capteurs vib." }; // libellé court sous le nom de sa famille
// éléments de la fiche de lancement de fab qui ne sont pas des éléments du passeport
const EXTRA_ELEMENTS = { tension: { id: "tension", label: ELEC_LABEL.tension, opts: [] }, freq: { id: "freq", label: ELEC_LABEL.freq, opts: [] }, vprop: { id: "vprop", label: "Vannes proportionnelles", opts: ["Non", "Oui"] } };
// composant de la fiche de lancement de fab qui renseigne un élément (même id sinon)
const COMP_OF = { pompeCycle: "pompe" };
const DESIGN_IDS = new Set(["application", "integration", "multiOrc", "cem", "v2v"]);
// valeur choisie dans la fiche de lancement de fab pour un élément
export function fabOf(L, id, cid) {
  const X = L || {};
  if (id === "tension" || id === "freq" || id === "neutre") return (X.elec || {})[id] || "";
  if (id === "roue" || id === "injecteur") return (X.inj || {})[id] || "";
  if (id === "bouchages") return X.inj && Array.isArray(X.inj.plugs) ? String(plugCount(X)) : "";
  if (id === "software") return (X.design || {}).software || "";
  if (DESIGN_IDS.has(id) && has((X.design || {})[id])) return X.design[id];
  const v = (X.comps || {})[cid || id]; return v === NR ? "Non requis" : v || "";
}
const uniq = L => [...new Set(L.filter(has).map(String))];
function machineCol(fid, fam, id, el, comp, doc) {
  const lists = elecListsOf(doc), cid = comp ? comp.id : COMP_OF[id] || id;
  const base = id === "tension" || id === "freq" || id === "neutre" ? lists[id] || [] : id === "bouchages" ? Array.from({ length: HOLES + 1 }, (_, i) => String(i)) : el.opts || [];
  const opts = uniq([...base, ...((comp && comp.opts) || []), ...(comp && comp.kind === "option" ? ["Non requis"] : [])]);
  // référence : aucune pour la turbine (V415), dans les composants de la fiche pour un composant seul, sinon dans les références de la gamme
  const refKind = TURB_STD_OFF.has(id) ? "" : comp || id === "vprop" ? "comp" : "std";
  return { k: comp ? "c_" + comp.id : "m_" + id, l: SHORT[id] || el.label, fam, fid, el: id, opts, turb: TURB_STD_OFF.has(id), refKind, comp: cid,
    get: (L, x) => { const c = comp || componentsOf(doc).find(o => o && o.id === cid), st = machineState(x, id, L, { fab: fabOf(L, id, cid), ref: (x.std || {})[id] || refOf(c, x.gk) }); return { v: st.act, ref: st.need, st }; } };
}
export function machineColumns(doc) {
  const els = Object.fromEntries([...Object.values(EXTRA_ELEMENTS), ...DEFAULT_ELEMENTS, ...elementsOf(doc)].map(e => [e.id, e]));
  const cols = MACHINE_FAMILIES.flatMap(([fid, fam, ids]) => ids.filter(id => els[id]).map(id => machineCol(fid, fam, id, els[id], null, doc)));
  // composants de la fiche de lancement de fab qui ne sont pas déjà dans une famille (silent blocs, transformateur…)
  const used = new Set(cols.flatMap(c => [c.el, c.comp]));
  const comps = activeComponents(doc).filter(c => c.kind !== "achat" && !used.has(c.id));
  return [...cols, ...comps.map(c => machineCol("comp", "Composants", c.id, c, c, doc)), machineCol("soft", "Logiciel et fiche", "software", els.software || { id: "software", label: "Software", opts: [] }, null, doc)];
}
// v633 (maquettes v632 A2 + P1 validées : « la configuration machine peut être bonne du premier coup… un petit bouton qui indique que le
// composant installé n'est pas le bon et donc choisir le bon dans la liste ») : pour un élément d'une machine —
//   nécessaire = configuration voulue (cfg), sinon le choix de la fiche de lancement de fab, sinon la référence de la gamme ;
//   installé = valeur réelle relevée (real) si quelqu'un a signalé autre chose, sinon le nécessaire (bon du premier coup) ;
//   état : ok (conforme), diff (installé ≠ nécessaire : à modifier), undef (rien de défini) ; own = choix propre (nécessaire ≠ référence).
// o.fab / o.ref : valeur de la fiche de lancement de fab et référence, si elles ne se lisent pas dans comps / standards
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
export function machineState(x, id, L, o) {
  const P = ((x && x.doc && x.doc.pass) || {})[x && x.pj] || {}, real = (P.real || {})[id] || null, own = (P.cfg || {})[id];
  const c0 = o && "fab" in o ? o.fab : ((L && L.comps) || {})[id], comp = c0 !== NR ? c0 : "", ref = (o && "ref" in o ? o.ref : x && x.std && x.std[id]) || "";
  const need = has(own) ? String(own) : has(comp) ? String(comp) : ref, needSrc = has(own) ? "cfg" : has(comp) ? "fab" : ref ? "ref" : "";
  const actSet = !!(real && has(real.v)), act = actSet ? String(real.v) : need;
  const state = !has(need) && !actSet ? "undef" : actSet && has(need) && !same(act, need) ? "diff" : "ok";
  return { need, needSrc, ref, act, actSet, actSrc: (real && real.src) || "", actAt: (real && real.at) || "", actBy: (real && real.by) || "", state, own: has(need) && has(ref) && !same(need, ref) };
}
export const MACHINE_STATE_LABEL = { ok: "Conforme", diff: "À modifier", undef: "À définir" };
export function configColumns(doc) {
  return [
    ...machineColumns(doc),
    { k: "fab", l: "Fiche fab", fam: "Logiciel et fiche", fid: "soft", info: true, get: L => { const s = launchState(L); return { v: s.launched ? "lancée" : s.signed ? s.signed + " / " + s.total + " signatures" : "" }; } },
  ];
}
export function configRows(rows, doc, cols = configColumns(doc)) {
  return (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => {
    const L = launchOf(doc, r.pj), gk = gammeKey(doc, r.gamme), ctx = { gk, std: stdOf(doc, r.gamme), doc, pj: r.pj };
    const cells = Object.fromEntries(cols.map(c => { const x = c.get(L, ctx); return [c.k, { v: x.v, ref: x.ref || "", isRef: !!x.isRef, st: x.st || null, off: x.st ? x.st.state === "diff" : !x.isRef && offRef(x.v, x.ref) }]; }));
    return { r, gk, cells, offs: Object.values(cells).filter(c => c.off).length, filled: Object.values(cells).filter(c => (c.st ? c.st.needSrc === "cfg" || c.st.needSrc === "fab" || c.st.actSet : !c.isRef && has(c.v))).length };
  });
}
// répartition des valeurs d'une colonne : [[valeur, nombre]] triée, les vides comptés à part
export function distribution(list, k) {
  const m = new Map(); let empty = 0;
  list.forEach(x => { const v = x.cells[k] && x.cells[k].v; if (!has(v)) { empty++; return; } m.set(v, (m.get(v) || 0) + 1); });
  return { values: [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "fr", { numeric: true })), empty };
}
