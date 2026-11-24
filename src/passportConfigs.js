// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (rien à ressaisir). Une ligne par PJ, colonnes groupées par famille ; une valeur différente de la référence
// de la gamme est un écart (off). Répartition par élément pour la vue filtrée.
import { ELEC_LABEL, NR, activeComponents, launchOf, plugCount, refOf, offRef, launchState, HOLES } from "./launchFab";
import { gammeKey, stdOf } from "./passport";

const has = v => v != null && String(v).trim() !== "";
// colonnes : { k, l, fam, get(L, ctx) → { v, ref } }
export function configColumns(doc) {
  const comps = activeComponents(doc).filter(c => c.kind !== "achat");
  return [
    ...["tension", "freq", "neutre"].map(k => ({ k: "e_" + k, l: k === "neutre" ? "Neutre" : ELEC_LABEL[k], fam: "Électrique", get: L => ({ v: ((L.elec || {})[k]) || "" }) })),
    { k: "roue", l: "Roue", fam: "Turbine", get: (L, x) => ({ v: (L.inj || {}).roue || "", ref: x.std.roue || "" }) },
    { k: "inj", l: "Injecteur", fam: "Turbine", get: (L, x) => ({ v: (L.inj || {}).injecteur || "", ref: x.std.injecteur || "" }) },
    { k: "plugs", l: "Bouchés", fam: "Turbine", get: L => ({ v: L.inj ? plugCount(L) + " / " + HOLES : "" }) },
    ...comps.map(c => ({ k: "c_" + c.id, l: c.label, fam: "Composants", get: (L, x) => { const v = (L.comps || {})[c.id]; return { v: v === NR ? "Non requis" : v || "", ref: refOf(c, x.gk) }; } })),
    { k: "soft", l: "Software", fam: "Logiciel et fiche", get: L => ({ v: (L.design || {}).software || "" }) },
    { k: "fab", l: "Fiche fab", fam: "Logiciel et fiche", get: L => { const s = launchState(L); return { v: s.launched ? "lancée" : s.signed ? s.signed + " / " + s.total + " signatures" : "" }; } },
  ];
}
export function configRows(rows, doc, cols = configColumns(doc)) {
  return (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => {
    const L = launchOf(doc, r.pj), gk = gammeKey(doc, r.gamme), ctx = { gk, std: stdOf(doc, r.gamme) };
    const cells = Object.fromEntries(cols.map(c => { const x = c.get(L, ctx); return [c.k, { v: x.v, ref: x.ref || "", off: offRef(x.v, x.ref) }]; }));
    return { r, gk, cells, offs: Object.values(cells).filter(c => c.off).length, filled: Object.values(cells).filter(c => has(c.v)).length };
  });
}
// répartition des valeurs d'une colonne : [[valeur, nombre]] triée, les vides comptés à part
export function distribution(list, k) {
  const m = new Map(); let empty = 0;
  list.forEach(x => { const v = x.cells[k] && x.cells[k].v; if (!has(v)) { empty++; return; } m.set(v, (m.get(v) || 0) + 1); });
  return { values: [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "fr", { numeric: true })), empty };
}
