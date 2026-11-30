// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (rien à ressaisir). Une ligne par PJ, colonnes groupées par famille ; une valeur différente de la référence
// de la gamme est un écart (off). Répartition par élément pour la vue filtrée.
import { ELEC_LABEL, NR, activeComponents, launchOf, plugCount, refOf, offRef, launchState, HOLES } from "./launchFab";
import { gammeKey, stdOf, elementsOf, MACHINE_FAMILIES, DEFAULT_ELEMENTS } from "./passport";

const has = v => v != null && String(v).trim() !== "";
// colonnes : { k, l, fam, get(L, ctx) → { v, ref } }
// v620 : configuration machine par familles (MACHINE_FAMILIES) — valeur = réel du passeport, sinon configuration voulue (cfg), sinon le
// choix de la fiche de lancement de fab du même nom, sinon la référence de la gamme (affichée en clair : ce n’est pas une saisie).
const SHORT = { elecPuissance: "Marque", jacket: "Jacket water", flexibleLub: "Type de flexible" }; // libellé court sous le nom de sa famille
export function machineColumns(doc) {
  const els = Object.fromEntries([...DEFAULT_ELEMENTS, ...elementsOf(doc)].map(e => [e.id, e]));
  return MACHINE_FAMILIES.flatMap(([fid, fam, ids]) => ids.filter(id => els[id]).map(id => ({ k: "m_" + id, l: SHORT[id] || els[id].label, fam, fid, el: id, opts: els[id].opts || [],
    get: (L, x) => { const P = ((x.doc && x.doc.pass) || {})[x.pj] || {}, real = ((P.real || {})[id] || {}).v, own = (P.cfg || {})[id], comp = (L.comps || {})[id], ref = x.std[id] || "";
      const v = [real, own, comp !== NR ? comp : ""].find(has); return has(v) ? { v: String(v), ref } : { v: ref, ref, isRef: has(ref) }; } })));
}
export function configColumns(doc) {
  const mIds = new Set(MACHINE_FAMILIES.flatMap(f => f[2]));
  const comps = activeComponents(doc).filter(c => c.kind !== "achat" && !mIds.has(c.id));
  return [
    ...["tension", "freq", "neutre"].map(k => ({ k: "e_" + k, l: k === "neutre" ? "Neutre" : ELEC_LABEL[k], fam: "Électrique", get: L => ({ v: ((L.elec || {})[k]) || "" }) })),
    { k: "roue", l: "Roue", fam: "Turbine et volute", fid: "turb", get: (L, x) => ({ v: (L.inj || {}).roue || "", ref: x.std.roue || "" }) },
    { k: "inj", l: "Injecteur", fam: "Turbine et volute", fid: "turb", get: (L, x) => ({ v: (L.inj || {}).injecteur || "", ref: x.std.injecteur || "" }) },
    { k: "plugs", l: "Bouchés", fam: "Turbine et volute", fid: "turb", get: L => ({ v: L.inj ? plugCount(L) + " / " + HOLES : "" }) },
    ...machineColumns(doc),
    ...comps.map(c => ({ k: "c_" + c.id, l: c.label, fam: "Composants", get: (L, x) => { const v = (L.comps || {})[c.id]; return { v: v === NR ? "Non requis" : v || "", ref: refOf(c, x.gk) }; } })),
    { k: "soft", l: "Software", fam: "Logiciel et fiche", get: L => ({ v: (L.design || {}).software || "" }) },
    { k: "fab", l: "Fiche fab", fam: "Logiciel et fiche", get: L => { const s = launchState(L); return { v: s.launched ? "lancée" : s.signed ? s.signed + " / " + s.total + " signatures" : "" }; } },
  ];
}
export function configRows(rows, doc, cols = configColumns(doc)) {
  return (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => {
    const L = launchOf(doc, r.pj), gk = gammeKey(doc, r.gamme), ctx = { gk, std: stdOf(doc, r.gamme), doc, pj: r.pj };
    const cells = Object.fromEntries(cols.map(c => { const x = c.get(L, ctx); return [c.k, { v: x.v, ref: x.ref || "", isRef: !!x.isRef, off: !x.isRef && offRef(x.v, x.ref) }]; }));
    return { r, gk, cells, offs: Object.values(cells).filter(c => c.off).length, filled: Object.values(cells).filter(c => !c.isRef && has(c.v)).length };
  });
}
// répartition des valeurs d'une colonne : [[valeur, nombre]] triée, les vides comptés à part
export function distribution(list, k) {
  const m = new Map(); let empty = 0;
  list.forEach(x => { const v = x.cells[k] && x.cells[k].v; if (!has(v)) { empty++; return; } m.set(v, (m.get(v) || 0) + 1); });
  return { values: [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "fr", { numeric: true })), empty };
}
