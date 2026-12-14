// v547 (maquette v545-pages.html, « Page configuration : OK ») : Passeport ORC › Configurations — tous les PJ sur une page, lus dans les
// fiches de lancement de fab (rien à ressaisir). Une ligne par PJ, colonnes groupées par famille ; une valeur différente de la référence
// de la gamme est un écart (off). Répartition par élément pour la vue filtrée.
import { ELEC_LABEL, NR, activeComponents, componentsOf, elecListsOf, launchOf, plugCount, refOf, offRef, launchState, setLaunch, hasArmoireSup, ELEC_SUP_LABEL } from "./launchFab";
import { gammeKey, stdOf, elementsOf, MACHINE_FAMILIES, DEFAULT_ELEMENTS, TURB_STD_OFF, turbLive, setCfg, FAMILY_COLOR, FAMILY_ICON, UNDEF } from "./passport";
import { getPjMeta, isEpc } from "./pjMeta";
import { TURB_META_KEY, TURB_HOLES, plugsFor, saveTurbPrevu } from "./turbCfg"; // v671
const own0 = (P, id) => ((P && P.cfg) || {})[id];

const has = v => v != null && String(v).trim() !== "";
// colonnes : { k, l, fam, fid, el, opts, refKind, get(L, ctx) → { v, ref, st } }
// v620 : configuration machine par familles (MACHINE_FAMILIES) ; v632 : toutes les colonnes (électrique, turbine, pompes et vannes,
// composants de la fiche, software) suivent la même règle installé / nécessaire (machineState) et se règlent dans la bulle d'une case.
const SHORT = { elecPuissance: "Marque", jacket: "Jacket water", flexibleLub: "Type de flexible", bouchages: "Bouchages", vprop: "Vannes prop.",
  bypassVannes: "Vannes bypass", bypassAct: "Actionneurs bypass", pompeCycle: "Pompe cycle", pompeCooling: "Pompe cooling", software: "Software", capteursVib: "Capteurs vib." }; // libellé court sous le nom de sa famille
// éléments de la fiche de lancement de fab qui ne sont pas des éléments du passeport
const EXTRA_ELEMENTS = { tension: { id: "tension", label: ELEC_LABEL.tension, opts: [] }, freq: { id: "freq", label: ELEC_LABEL.freq, opts: [] }, vprop: { id: "vprop", label: "Vannes proportionnelles", opts: ["Non", "Oui"] },
  tensionSup: { id: "tensionSup", label: ELEC_SUP_LABEL.tension, opts: [] }, freqSup: { id: "freqSup", label: ELEC_SUP_LABEL.freq, opts: [] }, neutreSup: { id: "neutreSup", label: ELEC_SUP_LABEL.neutre, opts: [] } };
const SUP_BASE = { tensionSup: "tension", freqSup: "freq", neutreSup: "neutre" }; // v643 : armoire supplémentaire
export const SUP_FAM = { id: "sup", l: "Armoire supplémentaire", color: "#8D99AE", icon: "plus" }; // v694 : à droite, seulement si la machine en a une
// composant de la fiche de lancement de fab qui renseigne un élément (même id sinon)
const COMP_OF = { pompeCycle: "pompe" };
const DESIGN_IDS = new Set(["application", "integration", "multiOrc", "cem", "v2v"]);
// valeur choisie dans la fiche de lancement de fab pour un élément
export function fabOf(L, id, cid) {
  const X = L || {};
  if (id === "tension" || id === "freq" || id === "neutre") return (X.elec || {})[id] || "";
  if (SUP_BASE[id]) return (X.elecSup || {})[SUP_BASE[id]] || "";
  if (id === "roue" || id === "injecteur") return (X.inj || {})[id] || "";
  if (id === "bouchages") return X.inj && Array.isArray(X.inj.plugs) ? String(plugCount(X)) : "";
  if (id === "software") return (X.design || {}).software || "";
  if (DESIGN_IDS.has(id) && has((X.design || {})[id])) return X.design[id];
  const v = (X.comps || {})[cid || id]; return v === NR ? NA : v || "";
}
const uniq = L => [...new Set(L.filter(has).map(String))];
// v643 (demandé : « si je mets à jour la configuration machine, ça doit se mettre à jour dans la fiche de lancement de fab — tout doit se
// parler ») : champ de la fiche de lancement de fab qui porte un élément ("" = l'élément n'est pas dans la fiche : configuration voulue)
export function fabPathOf(doc, id, cid) {
  if (id === "tension" || id === "freq" || id === "neutre") return "elec." + id;
  if (SUP_BASE[id]) return "elecSup." + SUP_BASE[id];
  // v667 : roue, injecteur, bouchages se règlent dans la page Turbines, jamais d'ici
  if (id === "software") return "design.software";
  if (DESIGN_IDS.has(id)) return "design." + id;
  const c = componentsOf(doc).find(o => o && o.id === (cid || id));
  return c && c.kind !== "achat" ? "comps." + c.id : "";
}
export const YES_NO = new Set(["mitrFluide", "mitrEau"]);
// v667 (« la vraie info et unique vérité doit être dans la page Turbines ») : roue, injecteur, bouchages — nécessaire = prévu dans Turbines ›
// Besoins (même champ que la fiche projet), sinon l'ancienne saisie de la fiche de lancement de fab ; installé = monté dans Turbines ; lecture seule.
export const TURB_RO = new Set(["roue", "injecteur", "bouchages"]);
const turbPrevu = (pj, id) => { const m = getPjMeta(pj) || {}; return id === "roue" ? m.turbRoue || "" : id === "injecteur" ? m.turbInj || "" : m.turbInjB != null ? String(m.turbInjB) : ""; };
const NA_ST = { need: "", needSrc: "", ref: "", act: "", actSet: false, state: "na", own: false, actSrc: "", actAt: "", actBy: "" };
// v695 (demandé : « pouvoir rajouter des composants dans la configuration machine, ou en supprimer ; les éléments rajoutés seront dans
// le parc machine mais grisés si pas sélectionnés pour les autres projets ») : par machine, pass[PJ].add = { [id]: { l, f } } (élément ajouté,
// rangé dans la catégorie f) et pass[PJ].off = { [id]: true } (élément retiré de cette machine). Un élément ajouté sur une machine devient
// une colonne du tableau ; les machines qui ne l'ont pas l'ont grisée (why « absent »), une machine qui l'a retiré aussi (why « off »).
export const addedId = label => "x_" + String(label || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
export function addedOf(doc) {
  const m = new Map(); Object.values((doc && doc.pass) || {}).forEach(P => Object.entries((P && P.add) || {}).forEach(([id, a]) => { if (a && a.l && !m.has(id)) m.set(id, { id, l: String(a.l), f: a.f || "comp" }); }));
  return [...m.values()].sort((a, b) => a.l.localeCompare(b.l, "fr", { numeric: true }));
}
const passOf = (doc, pj) => (((doc && doc.pass) || {})[pj]) || {};
export const isOffOn = (doc, pj, id) => !!((passOf(doc, pj).off || {})[id]);
export const isAddedOn = (doc, pj, id) => !!((passOf(doc, pj).add || {})[id]);
// ajouter un élément à une machine (réutilise l'identifiant d'un élément déjà ajouté ailleurs sous le même nom) ; retirer / remettre
export function addElement(doc, pj, label, fam) { const P = passOf(doc, pj), id = addedId(label), ex = addedOf(doc).find(a => a.id === id); if (!id || id === "x_") return P;
  const off = { ...(P.off || {}) }; delete off[id]; return { ...P, add: { ...(P.add || {}), [id]: { l: ex ? ex.l : String(label).trim(), f: ex ? ex.f : fam || "comp" } }, off }; }
export function setOff(doc, pj, id, on) { const P = passOf(doc, pj), off = { ...(P.off || {}) }, add = { ...(P.add || {}) };
  if (on) { if (add[id]) delete add[id]; else off[id] = true; } else delete off[id];
  return { ...P, off, add }; }
// v644 (demandé : « pouvoir modifier les catégories et les réponses de la configuration machine, dans les réglages du passeport ») :
// catégories = doc.machineFamilies [{ id, l, ids, color, icon }] (sinon MACHINE_FAMILIES, puis « Composants » et « Logiciel et fiche ») ;
// libellés renommés = doc.cfgLabels { [élément]: libellé }. Un composant de la fiche de lancement de fab absent des catégories va dans « Composants ».
export const FAM_PALETTE = ["#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F", "#EDC948", "#B07AA1", "#FF9DA7", "#9C755F"];
const LATE_IDS = { plc: "ctl" }; // v846 : éléments arrivés après des catégories déjà enregistrées → catégorie d'origine
const AUTO_FAMS = [{ id: "comp", l: "Composants", ids: [] }, { id: "soft", l: "Logiciel et fiche", ids: ["software"] }];
export function familiesOf(doc) {
  const saved = doc && Array.isArray(doc.machineFamilies) && doc.machineFamilies.length ? doc.machineFamilies : null;
  let F = saved || [...MACHINE_FAMILIES.map(([id, l, ids]) => ({ id, l, ids })), ...AUTO_FAMS];
  // v846 (signalé : « je ne sais pas où choisir le PLC dans configuration machine ») : un élément ajouté au modèle après l'enregistrement
  // des catégories (Réglages du passeport) se range dans sa catégorie d'origine tant qu'il n'est dans aucune
  if (saved) { const placed = new Set(saved.flatMap(f => (Array.isArray(f.ids) ? f.ids : []).map(String)));
    const late = Object.entries(LATE_IDS).filter(([id, fid]) => !placed.has(id) && saved.some(f => f && f.id === fid));
    if (late.length) F = saved.map(f => { const add = late.filter(([, fid]) => f && f.id === fid).map(([id]) => id); return add.length ? { ...f, ids: [...add, ...(f.ids || [])] } : f; }); }
  return F.filter(f => f && f.id).map((f, i) => ({ id: String(f.id), l: String(f.l || "Catégorie"), ids: Array.isArray(f.ids) ? f.ids.map(String) : [], color: f.color || FAMILY_COLOR[f.id] || FAM_PALETTE[i % FAM_PALETTE.length], icon: f.icon || FAMILY_ICON[f.id] || "wrench" }));
}
// catalogue des éléments qu'on peut ranger dans une catégorie : éléments du passeport, champs de la fiche, composants choisis par le CdP
export function cfgCatalog(doc) {
  const els = Object.fromEntries([...Object.values(EXTRA_ELEMENTS), ...DEFAULT_ELEMENTS, ...elementsOf(doc)].map(e => [e.id, e]));
  const comps = activeComponents(doc).filter(c => c.kind !== "achat");
  const labels = (doc && doc.cfgLabels) || {};
  const out = Object.values(els).filter(e => !["Tests", "MES et SAV"].includes(e.group)).map(e => ({ id: e.id, label: labels[e.id] || SHORT[e.id] || e.label, el: e, comp: null }));
  comps.forEach(c => { if (!els[c.id] && !Object.values(COMP_OF).includes(c.id)) out.push({ id: c.id, label: labels[c.id] || c.label, el: c, comp: c }); });
  return out;
}
// où se règlent les réponses d'un élément : liste électrique, composant de la fiche, élément du passeport, ou rien (turbine, bouchages)
export function answersOf(doc, id) {
  if (id === "roue" || id === "injecteur") return { kind: "turb", opts: [] };
  if (id === "bouchages") return { kind: "fixed", opts: Array.from({ length: 13 }, (_, i) => String(i)) /* v665 : jusqu'à 12, selon l'injecteur */ };
  const lists = elecListsOf(doc), b = SUP_BASE[id] || id;
  if (b === "tension" || b === "freq" || b === "neutre") return { kind: "elec", key: b, opts: lists[b] || [] };
  const cid = COMP_OF[id] || id, c = componentsOf(doc).find(o => o && o.id === cid);
  if (c) return { kind: "comp", key: c.id, opts: c.opts || [] };
  const e = elementsOf(doc).find(o => o && o.id === id) || DEFAULT_ELEMENTS.find(o => o.id === id) || EXTRA_ELEMENTS[id];
  return { kind: "elem", key: id, opts: (e && e.opts) || [] };
}
function machineCol(fam0, id, el, comp, doc) {
  const fid = fam0.id, fam = fam0.l, lists = elecListsOf(doc), cid = comp ? comp.id : COMP_OF[id] || id;
  const cc = comp || componentsOf(doc).find(o => o && o.id === cid && o.kind !== "achat"); // v644 : les réponses d'un composant de la fiche comptent aussi
  const base = id === "tension" || id === "freq" || id === "neutre" ? lists[id] || [] : SUP_BASE[id] ? lists[SUP_BASE[id]] || [] : id === "bouchages" ? Array.from({ length: 13 }, (_, i) => String(i)) /* v665 : jusqu'à 12, selon l'injecteur */ : el.opts || [];
  // v641 : mitraillettes Oui / Non par défaut ; v644 : tant que leurs réponses n'ont pas été réglées
  const own = uniq([...base, ...((cc && cc.opts) || [])]), yesno = YES_NO.has(id) && !own.length;
  const opts = yesno ? ["Oui", "Non"] : uniq([...own, ...(cc && cc.kind === "option" ? [NA] : [])]);
  // référence : aucune pour la turbine (V415), dans les composants de la fiche pour un composant seul, sinon dans les références de la gamme
  const refKind = TURB_STD_OFF.has(id) ? "" : comp || id === "vprop" ? "comp" : "std";
  const fabPath = fabPathOf(doc, id, cid), sup = !!SUP_BASE[id];
  return { added: !!el.added, k: comp ? "c_" + comp.id : "m_" + id, l: ((doc && doc.cfgLabels) || {})[id] || SHORT[id] || el.label, fam, fid, fcolor: fam0.color, ficon: fam0.icon, el: id, opts, yesno, fabPath, sup, turb: TURB_STD_OFF.has(id), ro: TURB_RO.has(id), refKind, comp: cid,
    get: (L, x) => { if (sup && !x.sup) return { v: "", ref: "", st: { ...NA_ST, why: "sup" } }; // armoire supplémentaire : sans objet si ni EPC ni armoire sup.
      if (x.doc && isOffOn(x.doc, x.pj, id)) return { v: "", ref: "", st: { ...NA_ST, why: "off" } }; // v695 : retiré de cette machine
      if (el.added && !(x.doc && isAddedOn(x.doc, x.pj, id))) return { v: "", ref: "", st: { ...NA_ST, why: "absent" } }; // v695 : ajouté sur d'autres machines
      const c = comp || componentsOf(doc).find(o => o && o.id === cid), st = machineState(x, id, L, { fab: TURB_RO.has(id) ? turbPrevu(x.pj, id) || fabOf(L, id, cid) : fabOf(L, id, cid), noOwn: TURB_RO.has(id), track: TURB_RO.has(id), ref: (x.std || {})[id] || refOf(c, x.gk), live: (x.live || {})[id] || (x.live || {})[cid], fabFirst: !!fabPath }); return { v: st.act, ref: st.need, st }; } };
}
export function machineColumns(doc) {
  const els = Object.fromEntries([...Object.values(EXTRA_ELEMENTS), ...DEFAULT_ELEMENTS, ...elementsOf(doc)].map(e => [e.id, e]));
  const F = familiesOf(doc), compsAll = activeComponents(doc).filter(c => c.kind !== "achat"), compBy = Object.fromEntries(compsAll.map(c => [c.id, c]));
  const famOf = id => F.find(f => f.id === id) || familiesOf({}).find(f => f.id === id);
  const one = (f, id) => (id === "software" && !els[id] ? machineCol(f, id, { id, label: "Software", opts: [] }, null, doc) : els[id] ? machineCol(f, id, els[id], null, doc) : compBy[id] ? machineCol(f, id, compBy[id], compBy[id], doc) : null);
  const cols = [], seen = new Set();
  F.forEach(f => f.ids.forEach(id => { if (seen.has(id)) return; const c = one(f, id); if (c) { cols.push(c); seen.add(id); } }));
  // composants de la fiche de lancement de fab qui ne sont dans aucune catégorie (silent blocs, transformateur…) → « Composants »
  const used = new Set(cols.flatMap(c => [c.el, c.comp]));
  const rest = compsAll.filter(c => !used.has(c.id)).map(c => machineCol(famOf("comp"), c.id, c, c, doc));
  const at = cols.map(c => c.fid).lastIndexOf("comp");
  if (at >= 0) cols.splice(at + 1, 0, ...rest); else { const iS = cols.findIndex(c => c.fid === "soft"); if (iS >= 0) cols.splice(iS, 0, ...rest); else cols.push(...rest); }
  // v695 : éléments ajoutés sur des machines, à la fin de leur catégorie (sinon dans « Composants »)
  addedOf(doc).forEach(a => { const f = famOf(a.f) || famOf("comp") || { id: "comp", l: "Composants" }, col = machineCol(f, a.id, { id: a.id, label: a.l, opts: [], added: true }, null, doc);
    const at2 = cols.map(c => c.fid).lastIndexOf(f.id); if (at2 >= 0) cols.splice(at2 + 1, 0, col); else cols.push(col); });
  // v694 (demandé : « les lignes extra (armoire supplémentaire…) à mettre à droite dans le tableau et à enlever si pas sur l'ORC ») :
  // les colonnes de l'armoire supplémentaire forment la catégorie « Armoire supplémentaire » (sup), toujours en dernier
  const supC = cols.filter(c => c.sup).map(c => ({ ...c, fam: SUP_FAM.l, fid: SUP_FAM.id, fcolor: SUP_FAM.color, ficon: SUP_FAM.icon }));
  return [...cols.filter(c => !c.sup), ...supC];
}
// v633 (maquettes v632 A2 + P1 validées : « la configuration machine peut être bonne du premier coup… un petit bouton qui indique que le
// composant installé n'est pas le bon et donc choisir le bon dans la liste ») : pour un élément d'une machine —
//   nécessaire = configuration voulue (cfg), sinon le choix de la fiche de lancement de fab, sinon la référence de la gamme ;
//   installé = valeur réelle relevée (real) si quelqu'un a signalé autre chose, sinon le nécessaire (bon du premier coup) ;
//   état : ok (conforme), diff (installé ≠ nécessaire : à modifier), undef (rien de défini) ; own = choix propre (nécessaire ≠ référence).
// o.fab / o.ref : valeur de la fiche de lancement de fab et référence, si elles ne se lisent pas dans comps / standards
// v797 (demandé : « des fois j'ai non requis et N/A, mettre N/A partout ; une cellule N/A doit être grisée ») : un seul mot, N/A
export const NA = "N/A";
export const isNa = v => /^\s*(n\/a|non requis)\s*$/i.test(String(v == null ? "" : v));
export const naWord = v => (isNa(v) ? NA : v);
const same = (a, b) => String(naWord(a) || "").trim().toLowerCase() === String(naWord(b) || "").trim().toLowerCase();
// v641 (demandé : « si j'ai l'info dans le reste du passeport comme les roues, injecteurs, tension, pompe cycle… elle doit être aussi dans
// la configuration machine et dans le tableau ») : o.live = { act, fill } venus des autres pages —
//   act  = ce qui est réellement monté (Turbines : roue, injecteur, bouchages ; SAV : pièce changée) → installé, s'il n'y a pas de relevé à la main ;
//   fill = ce qui est commandé (Achats : référence de l'article du scope) → sert seulement quand rien d'autre ne dit le nécessaire.
//   Sans configuration voulue, fiche de lancement de fab ni référence, le nécessaire est pris de act, sinon de fill (needSrc « live »).
export function machineState(x, id, L, o) {
  const P = ((x && x.doc && x.doc.pass) || {})[x && x.pj] || {}, real = (P.real || {})[id] || null, own = (P.cfg || {})[id];
  // v814 : remis « à définir » → case « ? » (rien de prévu ni de monté), sauf un monté signalé après coup
  if (own === UNDEF && !(o && o.noOwn)) { const manual = !!(real && has(real.v)), ref = (o && "ref" in o ? o.ref : x && x.std && x.std[id]) || "";
    return { need: "", needSrc: "", needLive: "", ref, act: manual ? naWord(String(real.v)) : "", actSet: manual, actSrc: manual ? real.src || "" : "", actAt: manual ? real.at || "" : "", actBy: manual ? real.by || "" : "", state: manual ? "ok" : "undef", own: false, undef: true, wait: false }; }
  const c0 = o && "fab" in o ? o.fab : ((L && L.comps) || {})[id], comp = c0 !== NR ? c0 : "", ref = (o && "ref" in o ? o.ref : x && x.std && x.std[id]) || "";
  const lv = (o && o.live) || {}, la = lv.act && has(lv.act.v) ? lv.act : null, lf = lv.fill && has(lv.fill.v) ? lv.fill : null, lx = la || lf;
  // v643 : pour un élément de la fiche de lancement de fab (o.fabFirst), la fiche fait foi ; la configuration voulue ne sert qu'aux autres
  const useOwn = has(own) && !(o && o.noOwn) && !(o && o.fabFirst && has(comp));
  let need = useOwn ? String(own) : has(comp) ? String(comp) : ref ? ref : lx ? String(lx.v) : "", needSrc = useOwn ? "cfg" : has(comp) ? "fab" : ref ? "ref" : lx ? "live" : "";
  const manual = !!(real && has(real.v)), actSet = manual || !!la, act = naWord(manual ? String(real.v) : la ? String(la.v) : need);
  need = naWord(need);
  const state = !has(need) && !actSet ? "undef" : actSet && has(need) && !same(act, need) ? "diff" : "ok";
  return { need, needSrc, needLive: needSrc === "live" ? lx.src || "" : "", ref, act, actSet, actSrc: manual ? real.src || "" : la ? la.src || "" : "", actAt: manual ? real.at || "" : "", actBy: manual ? real.by || "" : "", state, own: has(need) && has(ref) && !same(need, ref),
    // v694 : roue, injecteur, bouchages (o.track) — le monté vient de la page Turbines ; tant qu'elle n'a rien monté : « pas encore monté »
    wait: !!(o && o.track) && !manual && !la && has(need) };
}
// valeurs venues des autres pages pour une machine : { [élément]: { act, fill } } (turb = turbineOf / turbinesByPj, sav = savLive, scopes = achatScopes)
// v797 (demandé : « des numéros ENOGIA EXXXXX, il faut mettre le nom des composants comme CRN45-3 pour la pompe cycle ») :
// nom d'un article commandé = la réponse connue de l'élément contenue dans sa désignation (la plus longue), sinon la désignation ; jamais le code article
const squash = s => String(s || "").toLowerCase().replace(/[\s\-_.]/g, "");
export function compName(names, opts) {
  const list = (names || []).filter(has); if (!list.length) return "";
  const known = (opts || []).filter(o => has(o) && !isNa(o) && squash(o).length >= 3).sort((a, b) => squash(b).length - squash(a).length);
  for (const n of list) { const hit = known.find(o => squash(n).includes(squash(o))); if (hit) return String(hit); }
  return String(list[0]).trim();
}
export function liveOfPj({ turb, sav, scopes, doc }) {
  const out = {}, put = (el, k, v, src) => { if (el && has(v)) { (out[el] = out[el] || {})[k] = { v: String(v), src }; } };
  const t = turbLive(turb); ["roue", "injecteur", "bouchages"].forEach(k => { if (t[k]) put(k, "act", t[k].v, "Turbines"); });
  Object.entries(sav || {}).forEach(([k, x]) => { if (x && x.sav && has(x.v)) put(k, "act", x.v, x.src || "SAV"); });
  const S = scopes || {};
  elementsOf(doc).forEach(e => { if (!e.achat || !e.scope) return; const a = S[String(e.scope).toUpperCase()]; const nm = a && compName(a.names, answersOf(doc, e.id).opts); if (nm) put(e.id, "fill", nm, "Achats" + ((a.pos || []).length ? " · " + a.pos[0] : "")); });
  return out;
}
export const MACHINE_STATE_LABEL = { ok: "Conforme", diff: "À modifier", undef: "À définir" };
export function configColumns(doc) {
  // v644 : la colonne « Fiche fab » suit la catégorie « Logiciel et fiche », où qu’elle soit rangée
  const cols = machineColumns(doc), info = { k: "fab", l: "Fiche fab", ...(() => { const f = familiesOf(doc).find(x => x.id === "soft"); return f ? { fam: f.l, fid: "soft", fcolor: f.color, ficon: f.icon } : { fam: "Logiciel et fiche", fid: "soft", fcolor: FAMILY_COLOR.soft, ficon: FAMILY_ICON.soft }; })(), info: true, get: L => { const s = launchState(L); return { v: s.launched ? "lancée" : s.signed ? s.signed + " / " + s.total + " signatures" : "" }; } }, at = cols.map(c => c.fid).lastIndexOf("soft");
  if (at >= 0) return [...cols.slice(0, at + 1), info, ...cols.slice(at + 1)];
  const iSup = cols.findIndex(c => c.sup); return iSup >= 0 ? [...cols.slice(0, iSup), info, ...cols.slice(iSup)] : [...cols, info];
}
export function configRows(rows, doc, cols = configColumns(doc), liveOf) { // v641 : liveOf(pj) = valeurs venues des autres pages (liveOfPj)
  return (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE").map(r => {
    const L = launchOf(doc, r.pj), gk = gammeKey(doc, r.gamme), ctx = { gk, std: stdOf(doc, r.gamme), doc, pj: r.pj, live: liveOf ? liveOf(r.pj) : null, sup: hasArmoireSup(L, !r.legacy && isEpc(getPjMeta(r.pj, r))) };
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

// v642 (demandé : « dans la fiche configuration machine du passeport, lier des machines pour dire que c'est la même configuration,
// ex. PJ461-1, PJ461-2… ») : pass[PJ].links = les autres machines du groupe (lien symétrique, enregistré sur chaque machine).
// Lier copie la configuration voulue de la machine où l'on coche (cfg) sur celles qui rejoignent le groupe ; délier retire la machine du groupe.
export const linksOf = (doc, pj) => { const L = (((doc && doc.pass) || {})[pj] || {}).links; return Array.isArray(L) ? L.filter(x => x && x !== pj) : []; };
export function linkPlan(doc, pj, other, on) {
  const pass = (doc && doc.pass) || {}, grp = p => [p, ...linksOf(doc, p)], mine = grp(pj), out = [];
  const put = (p, patch) => { const P0 = pass[p] || {}; out.push([p, { ...P0, ...patch }, P0]); };
  if (on) {
    const theirs = grp(other), G = [...new Set([...mine, ...theirs])], cfg = (pass[pj] || {}).cfg || {};
    G.forEach(p => put(p, { links: G.filter(x => x !== p), ...(mine.includes(p) ? null : { cfg: { ...((pass[p] || {}).cfg || {}), ...cfg } }) }));
  } else {
    mine.filter(p => p !== other).forEach(p => put(p, { links: linksOf(doc, p).filter(x => x !== other) }));
    put(other, { links: [] });
  }
  return out;
}

// v643 : choisir le nécessaire d'un élément = l'écrire là où il vit. Élément de la fiche de lancement de fab : la fiche est mise à jour
// (et une ancienne configuration voulue de cet élément est retirée) ; sinon : configuration voulue du passeport.
// v = valeur choisie ("" = référence de la gamme ; pour la fiche, la référence est écrite telle quelle : refV).
export function needWrites(doc, pj, gamme, c, v, by, refV) {
  const P0 = ((doc.pass || {})[pj]) || {}, L0 = launchOf(doc, pj) || {};
  // v671 : roue, injecteur, bouchages = prévu de Turbines (fiche projet, M) ; recopiés dans la fiche de lancement de fab si elle est lancée
  if (TURB_RO.has(c.el)) {
    const key = TURB_META_KEY[c.el], m = getPjMeta(pj) || {}, val = has(v) ? String(v).trim() : "";
    const mv = c.el === "bouchages" ? (val === "" ? null : Math.max(0, Math.round(+val) || 0)) : val, M0 = { [key]: m[key] == null ? (c.el === "bouchages" ? null : "") : m[key] };
    const lanced = Object.keys(L0).length > 0, P = has(own0(P0, c.el)) ? setCfg(doc, pj, gamme, c.el, "", by) : P0;
    let L = null;
    if (lanced && val !== "") {
      if (c.el === "bouchages") { const cur = (L0.inj && Array.isArray(L0.inj.plugs) ? L0.inj.plugs : []), H = Math.max(cur.length, mv + 1, TURB_HOLES), nx = plugsFor(L0, mv, H);
        if (nx.filter(Boolean).length !== cur.filter(Boolean).length || nx.length !== cur.length) L = setLaunch(L0, "inj.plugs", nx, by); }
      else { const path = "inj." + c.el; if (String(((L0.inj || {})[c.el]) || "") !== val) L = setLaunch(L0, path, val, by); }
    }
    return { P, P0, L, L0, M: String(M0[key] == null ? "" : M0[key]) === String(mv == null ? "" : mv) ? null : { [key]: mv }, M0 };
  }
  if (!c.fabPath) return { P: setCfg(doc, pj, gamme, c.el, v, by), P0, L: null, L0 };
  const val = has(v) ? v : refV || "", fv = isNa(val) ? NR : val;
  return { P: setCfg(doc, pj, gamme, c.el, "", by), P0, L: String((c.fabPath.split(".").reduce((o, k) => (o || {})[k], L0)) || "") === String(fv) ? null : setLaunch(L0, c.fabPath, fv, by), L0 };
}
// v643 : enregistre une série de needWrites (machines liées comprises) : fiche de lancement de fab puis passeport ; « Annuler » remet tout
export const saveNeedWrites = async (W, msg, api, notify) => { const L = W.filter(w => w.L || w.M || w.P !== w.P0); if (!L.length) return; let ok = true;
  for (const w of L) { if (w.M && !(await saveTurbPrevu(w.pj, w.M))) ok = false; if (w.L && (await api.saveLaunch(w.pj, w.L)) === false) ok = false; if (w.P !== w.P0 && (await api.savePass(w.pj, w.P)) === false) ok = false; }
  if (!ok) { notify("La modification n'a pas été enregistrée partout", "error"); return; }
  notify(msg + (L.length > 1 ? " · " + L.length + " machines" : "") + (L.some(w => w.L) ? " · fiche de lancement de fab mise à jour" : ""), "ok", { label: "Annuler", onClick: async () => { for (const w of L) { if (w.M) await saveTurbPrevu(w.pj, w.M0); if (w.L) await api.saveLaunch(w.pj, w.L0); if (w.P !== w.P0) await api.savePass(w.pj, w.P0); } } }); };

// v677 (demandé : « design et configuration machine se ressemblent : fusionne les deux ; reprends les infos de la configuration machine dans
// la fiche de lancement de fab et, si la configuration est vide, on peut remplir dans la fiche ») : valeur de la configuration machine pour un
// champ vide de la fiche — configuration voulue (pass.cfg), sinon référence de la gamme (standards, puis référence du composant).
export function cfgFallback(doc, pj, gamme, id, cid) {
  const own = ((((doc && doc.pass) || {})[pj] || {}).cfg || {})[id];
  if (has(own)) return String(own);
  const s = stdOf(doc, gamme)[id]; if (has(s)) return String(s);
  const c = cid ? componentsOf(doc).find(o => o && o.id === cid) : null;
  return c ? refOf(c, gammeKey(doc, gamme)) || "" : "";
}
// v677 (demandé : « proposer les mêmes configurations que l'ORC du même projet, ex. PJ461 ») : fiche de lancement de fab d'une autre machine
// du même projet (même n° avant le premier tiret), la plus récente qui a de la configuration
export function sibLaunchOf(doc, pj) {
  const b = String(pj || "").split("-")[0];
  const L = Object.entries((doc && doc.launch) || {}).filter(([k, v]) => k !== pj && String(k).split("-")[0] === b && v && (v.design || v.elec || v.comps))
    .sort((a, b2) => String(b2[1].at || "").localeCompare(String(a[1].at || "")));
  return L.length ? { pj: L[0][0], L: L[0][1] } : null;
}
// v694 (demandé : « dans la RAI, la référence du composant (son nom) doit être automatiquement indiquée suite à l'ajout des informations
// dans la configuration machine ou achats ») : nom de chaque élément d'une machine — monté (relevé, Turbines, SAV), sinon prévu
// (configuration voulue, fiche de lancement de fab, référence de la gamme), sinon article commandé dans Achats. { [élément]: { v, src } }
const SKIP_NAME = new Set(["non requis", "n/a", "aucun", "non"]);
export function raiNamesOf(doc, pj, gamme, live, sup) {
  const out = {}, L = launchOf(doc, pj) || {}, std = stdOf(doc, gamme), ctx = { gk: gammeKey(doc, gamme), std, doc, pj, live: live || null, sup: !!sup };
  const ok = v => has(v) && !SKIP_NAME.has(String(v).trim().toLowerCase());
  machineColumns(doc).forEach(c => { let st; try { st = c.get(L, ctx).st; } catch (e) { return; } if (!st || st.state === "na" || st.state === "undef") return;
    const act = st.actSrc === "RAI" ? "" : st.act; // v843 : un S/N écrit par la RAI n'est pas une désignation
    const v = act || st.need; if (!ok(v)) return;
    const src = act && st.actSet ? "monté" + (st.actSrc ? " · " + st.actSrc : "") : st.needSrc === "live" ? st.needLive || "Achats" : "configuration machine";
    [c.el, c.comp].forEach(k => { if (k && !out[k]) out[k] = { v: String(v), src }; }); });
  // la turbine : sa roue et son injecteur (page Turbines), pas les n° de turbine (ce sont des S/N)
  if (out.roue || out.injecteur) out.turbines = { v: [out.roue && "roue " + out.roue.v, out.injecteur && "injecteur " + out.injecteur.v].filter(Boolean).join(" · "), src: (out.roue || out.injecteur).src };
  const P = ((doc && doc.pass) || {})[pj] || {};
  elementsOf(doc).concat(DEFAULT_ELEMENTS).forEach(e => { if (!e || out[e.id]) return; const r = (P.real || {})[e.id], o = (P.cfg || {})[e.id], f = live && live[e.id] && live[e.id].fill;
    if (r && ok(r.v) && r.src !== "RAI") out[e.id] = { v: String(r.v), src: "monté" + (r.src ? " · " + r.src : "") };
    else if (ok(o)) out[e.id] = { v: String(o), src: "configuration machine" };
    else if (ok(std[e.id])) out[e.id] = { v: String(std[e.id]), src: "référence de la gamme" };
    else if (f && ok(f.v)) out[e.id] = { v: String(f.v), src: f.src || "Achats" }; });
  return out;
}
