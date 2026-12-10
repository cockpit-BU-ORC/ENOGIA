// v404 (maquette maquettes-design/v407-passeport-complet.html validée : « Go, code-la ») : fiche de lancement de fab et passeport complet.
// Données (document planning/machines, préfixe beta_ en bêta) :
//   components : [{ id, label, kind: "choix" | "achat" | "option", opts: [..], refs: { gamme: valeur }, scope, off }] — catalogue réglé par le
//                propriétaire et les admins de la page ; « achat » = suivi par Achats / Appro (pas de référence), « option » = « Non requis » possible
//   dims       : { gamme: { L, l, H, P } } — dimensions et poids par gamme (repris tout seuls dans la fiche)
//   elecLists  : { neutre: [..], freq: [..], tension: [..] } — choix électriques proposés
//   launch     : { [PJ]: fiche de lancement de fab } = { date, design: { id: v }, elec: { neutre, freq, tension }, txt: { id: texte },
//                ok: { id: "ok" | "nok" }, inj: { roue, injecteur, plugs: [8 booléens] }, comps: { id: valeur | "__nr" },
//                signs: { rôle: { by, at } }, at, by }
// Le « standard » de la gamme n'est qu'une référence : il propose une valeur et signale un écart (avertissement), jamais un point à suivre.


export const NR = "__nr"; // composant optionnel « Non requis »
export const HOLES = 8;   // trous de l'injecteur
// v520 (maquette v520-lancement-fab.html : « j'aime bien le lancement de fab, faisons un test ») : trois signatures — chef de projet, chef d'atelier,
// Achats / Appro. Une fiche déjà signée par les quatre rôles d'avant (LEGACY_SIGN_ROLES) reste lancée.
export const SIGN_ROLES = ["Responsable projet", "Chef d'atelier", "Achats / Appro"];
export const LEGACY_SIGN_ROLES = ["Responsable projet", "Responsable production", "Qualité ou RPI", "Chef BE"];
export const ELEC_DEFAULT = { neutre: ["TT", "TN-S", "TN-C", "IT"], freq: ["50 Hz", "60 Hz"], tension: ["400 V", "415 V", "480 V", "690 V"] };
export const ELEC_LABEL = { neutre: "Régime de neutre", freq: "Fréquence", tension: "Tension" };
export const DESIGN_FIELDS = [
  { id: "application", label: "Application", opts: ["Terrestre", "Maritime"] },
  { id: "integration", label: "Intégration", opts: ["Intérieur", "Extérieur"] },
  { id: "multiOrc", label: "Multi-ORC", opts: ["Non", "Oui"] },
  { id: "cem", label: "Optimisé CEM", opts: ["Non", "Oui"] },
  { id: "v2v", label: "Contrôle V2V", opts: ["On/Off", "Proportionnel"] },
  { id: "pid", label: "P&ID", opts: [] },
  // v643 (demandé : « si le projet est EPC ou dispose d'une armoire supplémentaire, indiquer dans cette armoire les infos électriques »)
  { id: "armoireSup", label: "Armoire supplémentaire", opts: ["Non", "Oui"] },
  // v768 : choix du code machine (machineCode.js)
  { id: "fluide", label: "Fluide", opts: ["TMC-1230", "Solstice R1233zd"] },
  { id: "normes", label: "Normes", opts: ["CE (Europe)", "Japon", "US / Canada", "Marine", "N/A"] }, // v797 : N/A possible
  { id: "vannesBC", label: "Vannes boucle chaude", opts: ["Skid standard", "By-pass boucle chaude"] },
  { id: "special", label: "Machine spéciale", opts: ["Standard", "Géothermie", "Maritime"] },
];
// v809 (demandé : « où je peux redéfinir les infos que je veux voir en haut ? » → « réglable ») : la liste Design se règle dans
// Réglages du passeport (doc.designFields = [{ id, label, opts, off }]) ; sans réglage, la liste d'origine. L'identifiant d'une ligne ne change
// jamais (les valeurs des PJ sont rangées sous L.design[id]) ; une ligne retirée (off) est cachée, ses valeurs restent.
export function designFieldsAll(doc) {
  const saved = doc && Array.isArray(doc.designFields) && doc.designFields.length ? doc.designFields : null;
  return (saved || DESIGN_FIELDS).filter(f => f && f.id).map(f => ({ id: f.id, label: String(f.label || f.id), opts: Array.isArray(f.opts) ? f.opts.filter(Boolean) : [], off: !!f.off }));
}
export const designFieldsOf = doc => designFieldsAll(doc).filter(f => !f.off);
// v643 : l'armoire supplémentaire a ses propres infos électriques (L.elecSup) — à renseigner si le projet est EPC ou si armoireSup = Oui
// v694 (demandé : « des lignes que je ne dois pas avoir sur certains projets, comme les lignes extra (armoire supplémentaire) ») :
// un « Non » écrit dans la fiche de lancement de fab l'emporte sur le projet EPC
export const hasArmoireSup = (L, epc) => { const a = ((L && L.design) || {}).armoireSup; return a === "Oui" ? true : a === "Non" ? false : !!epc; };
export const ELEC_SUP_LABEL = { neutre: "Régime de neutre (armoire sup.)", freq: "Fréquence (armoire sup.)", tension: "Tension (armoire sup.)" };
export const QUALITY = [["qChassis", "Châssis"], ["qTuyau", "Tuyauterie"], ["qPeinture", "Peinture"], ["qTank", "Tank"]];
export const DEFAULT_COMPONENTS = [
  { id: "pompe", label: "Pompe cycle", kind: "choix", opts: [] },
  { id: "choke", label: "Choke", kind: "choix", opts: ["Aucun", "0,1 mH", "0,2 mH"] },
  { id: "drive", label: "Drive", kind: "choix", opts: [] },
  { id: "vprop", label: "Vannes proportionnelles", kind: "choix", opts: ["Non", "Oui"] },
  { id: "capteursVib", label: "Capteurs de vibration", kind: "choix", opts: ["IFM", "Wago"] },
  { id: "chassis", label: "Châssis", kind: "achat", scope: "" },
  { id: "armoire", label: "Armoire électrique", kind: "achat", scope: "" },
  { id: "silent", label: "Silent blocs", kind: "option", opts: [] },
  { id: "transfo", label: "Transformateur", kind: "option", opts: [] },
];

const has = v => v != null && String(v).trim() !== "";
export const componentsOf = doc => (doc && Array.isArray(doc.components) && doc.components.length ? doc.components : DEFAULT_COMPONENTS);
export const activeComponents = doc => componentsOf(doc).filter(c => c && !c.off);
// v415 (demandé : « classer par grandeur ou par alphabet les éléments ») : tri naturel, nombres compris
export const sortOpts = list => [...new Set((list || []).map(x => String(x == null ? "" : x).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr", { numeric: true, sensitivity: "base" }));
export const elecListsOf = doc => Object.fromEntries(Object.entries({ ...ELEC_DEFAULT, ...(((doc && doc.elecLists) || {})) }).map(([k, v]) => [k, Array.isArray(v) ? sortOpts(v) : v]));
export const dimsOf = (doc, gk) => (((doc && doc.dims) || {})[gk]) || null;
export const launchOf = (doc, pj) => (((doc && doc.launch) || {})[pj]) || {};
// v665 : le nombre de trous dépend de l'injecteur (ouvertures du stock de Production turbines, sinon HOLES)
export const plugsOf = (L, holes = HOLES) => { const p = (L && L.inj && Array.isArray(L.inj.plugs)) ? L.inj.plugs : []; return Array.from({ length: Math.max(1, +holes || HOLES) }, (_, i) => !!p[i]); };
export const plugCount = L => ((L && L.inj && Array.isArray(L.inj.plugs)) ? L.inj.plugs : []).filter(Boolean).length;
export const refOf = (c, gk) => (c && c.kind !== "achat" && c.refs && has(c.refs[gk]) ? String(c.refs[gk]) : "");
// écart à la référence : avertissement seulement (une valeur plus précise qui commence par la référence n'en est pas un)
export const offRef = (v, ref) => has(v) && has(ref) && v !== NR && !String(v).trim().toLowerCase().startsWith(String(ref).trim().toLowerCase());

// une modification de la fiche : chemin « a.b » → valeur ; horodatée
export function setLaunch(L, path, v, by, at = new Date().toISOString()) {
  const out = JSON.parse(JSON.stringify(L || {})), ks = String(path).split(".");
  let o = out; ks.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; });
  const last = ks[ks.length - 1];
  if (v == null || v === "") delete o[last]; else o[last] = v;
  out.at = at; out.by = by || "";
  return out;
}
export function togglePlug(L, i, by, at) { const p = plugsOf(L); p[i] = !p[i]; return setLaunch(L, "inj.plugs", p, by, at); }
export function signLaunch(L, role, by, on = true, at = new Date().toISOString(), email = "") { return setLaunch(L, "signs." + role, on ? { by: by || "", at, ...(email ? { email } : {}) } : null, by, at); } // v568 : email du signataire
// v573 (revue) : rôles réellement utilisés par la fiche — les quatre d'avant si elle a été lancée ainsi (affichés tels quels : PDF, panneaux)
export function signRolesOf(L) { const signs = (L && L.signs) || {}; return LEGACY_SIGN_ROLES.every(r => signs[r]) && !SIGN_ROLES.every(r => signs[r]) ? LEGACY_SIGN_ROLES : SIGN_ROLES; }
export function launchState(L) {
  const signs = (L && L.signs) || {}, roles = signRolesOf(L);
  const n = roles.filter(r => signs[r]).length, last = roles.map(r => signs[r] && signs[r].at).filter(Boolean).sort().pop() || "";
  return { signed: n, total: roles.length, launched: n === roles.length, at: n === roles.length ? last : "" };
}
// v520 : la machine précédente de la même gamme qui a une fiche (la plus récente) — « Copier depuis » et écarts à la série
export function prevLaunchOf(doc, rows, pj, gamme) {
  const g = String(gamme || "").trim(); if (!g) return null;
  const same = new Set((rows || []).filter(r => r && r.pj && r.pj !== pj && String(r.gamme || "").trim() === g).map(r => r.pj));
  const L = Object.entries((doc && doc.launch) || {}).filter(([k, v]) => same.has(k) && v && (v.design || v.elec || v.comps || v.inj)).sort((a, b) => String(b[1].at || "").localeCompare(String(a[1].at || "")));
  return L.length ? { pj: L[0][0], L: L[0][1] } : null;
}
// ce qu'on reprend d'une machine de la même gamme (pas les dates, les signatures, l'équipe ni les contrôles)
export function copyLaunch(L, src, by, at = new Date().toISOString()) {
  const keep = ["design", "elec", "comps", "inj", "docs", "holds", "hours"], out = { ...(L || {}) };
  keep.forEach(k => { if (src && src[k] != null) out[k] = JSON.parse(JSON.stringify(src[k])); });
  out.txt = { ...((L && L.txt) || {}), ...(src && src.txt && src.txt.config ? { config: src.txt.config } : {}) };
  out.from = { pj: src && src.pj, at }; out.at = at; out.by = by || "";
  return out;
}

export { READY_PCT, piecesArrived } from "./pjDossier"; // v435 : déplacés dans pjDossier (chargé au départ), pour ne pas charger la fiche de lancement de fab avec App

// composant suivi par Achats : état de son scope (achatScopes de passport.js)
export function achatOfComp(c, scopes) {
  const k = String((c && c.scope) || "").trim().toUpperCase(); if (!k) return null;
  const s = (scopes || {})[k]; if (!s) return { scope: c.scope, none: true };
  const st = s.lines && s.livre === s.lines ? "livré" : s.late ? "en retard" : s.cmd ? "commandé" : s.apasser ? "à commander" : "—";
  return { scope: c.scope, st, pos: s.pos || [], livre: s.livre, lines: s.lines, late: !!s.late, bad: !!s.late || !!s.nc };
}

// phase courante de la machine d'après son état (fil du passeport)
export const PASS_PHASES = [
  ["arr", "Arrivée dans l'outil"], ["design", "Design"], ["appro", "Appro / Achats"], ["fab", "Fabrication et turbine"],
  ["tests", "Tests"], ["rai", "RAI"], ["depart", "Départ"], ["sav", "MES et SAV"]];
const ETAT_PHASE = { "NOT ORDERED": "design", NON_DESIGNEE: "design", A_DEFINIR: "design", "En fabrication": "appro", STOCKAGE_EXT: "appro",
  MONTAGE: "fab", ELEC: "fab", TESTS: "tests", PACKAGING: "depart", SHIPPED: "sav" };
export function phaseOfEtat(etat) { return ETAT_PHASE[etat] || "design"; }

// fiche de lancement de fab imprimable (PDF par le navigateur) — chaque valeur échappée
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function launchHtml({ pj, gamme, info, L, comps, dims, ready, fields }) {
  const ok = id => { const v = (L.ok || {})[id]; return v === "ok" ? "OK" : v === "nok" ? "NOK" : ""; };
  const row = (l, v, id) => "<tr><td>" + x(l) + "</td><td>" + x(v).replace(/\n/g, "<br>") + "</td><td class=c>" + (id ? ok(id) : "") + "</td></tr>";
  const sec = t => "<tr class=s><td colspan=3>" + x(t) + "</td></tr>";
  const t = L.txt || {}, e = L.elec || {}, d = L.design || {}, inj = L.inj || {}, n = plugCount(L), st = launchState(L);
  let h = "<!doctype html><html lang=fr><head><meta charset=utf-8><title>" + x(pj + " - Fiche de lancement de fab") + "</title><style>body{font:11px/1.4 Roboto,Arial,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}table{border-collapse:collapse;width:100%}td{border:1px solid #999;padding:4px 6px;vertical-align:top}td:first-child{width:32%}.c{width:48px;text-align:center}.s td{background:#D9E2EC;font-weight:600}.m{color:#555}</style></head><body>";
  h += "<h1>Fiche de lancement de fab</h1><div class=m>" + x(pj) + " · " + x(gamme || "") + " · " + (st.launched ? "lancée le " + x(String(st.at).slice(0, 10)) : "brouillon, " + st.signed + " / " + st.total + " signatures") + "</div><br><table><tr class=s><td>Informations / documents</td><td>Commentaires / actions</td><td class=c>OK / NOK</td></tr>";
  h += sec("Informations générales") + row("Numéro de projet", pj) + row("Gamme", gamme) + row("Date du lancement", L.date || "") + row("Responsable du lancement", info.chef || "");
  h += sec("Description de la machine") + row("Numéro de série", info.sn || "") + row("Certification", info.certif || "") + row("Dimensions et poids", dims ? "L " + dims.L + " × l " + dims.l + " × H " + dims.H + " · " + dims.P : "") + row("Spécifications techniques particulières", t.spec || "", "spec")
    + row("Spécifications électriques", [e.neutre, e.freq, e.tension].filter(Boolean).join(", "), "elec") + (fields || DESIGN_FIELDS).map(f => row(f.label, d[f.id] || "")).join("") + row("Autre", t.descAutre || "");
  h += sec("Données de fabrication") + row("Plan / nomenclature validée (BOM)", t.bom || "", "bom") + row("Autres modifications", t.mods || "", "mods") + row("Fichiers à imprimer", t.print || "", "print") + row("Délais de fabrication", info.delais || "");
  h += sec("Turbine") + row("Roue", inj.roue || "", "roue") + row("Injecteur", inj.injecteur || "", "injecteur") + row("Bouchages", n + " / " + ((inj.plugs || []).length || HOLES) + " · " + (((inj.plugs || []).length || HOLES) - n) + " ouvertures", "bouchages");
  h += sec("Composants installés" + (ready ? " · pièces arrivées " + ready.pct + " %" : "")) + comps.map(c => row(c.label, c.v, "c-" + c.id)).join("");
  h += sec("Qualité et contrôles") + QUALITY.map(([id, l]) => row(l, t[id] || "", id)).join("");
  h += sec("Logistique et organisation") + row("Planning", info.planning || "") + row("Risques identifiés et plans de mitigation", t.risk || "", "risk") + row("Autre", t.logAutre || "");
  h += sec("Validation du lancement") + signRolesOf(L).map(r => row("Signature " + r, L.signs && L.signs[r] ? L.signs[r].by + " · " + String(L.signs[r].at).slice(0, 10) : "")).join("");
  return h + "</table></body></html>";
}

// v408 : RAI pré-rempli — pour chaque élément du passeport, la valeur connue avant la vérification sur la machine :
// commande Achats (référence · n° de PO, via les lignes du passeport et leur scope), choix du CdP dans la fiche de lancement de fab, roue / injecteur.
const COMP_EL = { pompe: "pompeCycle" };
export function raiPrefill(L, comps, rows) {
  const out = {}, put = (el, v, src) => { if (el && has(v) && !out[el]) out[el] = { v: String(v), src, live: true }; };
  (rows || []).forEach(x => { const a = x && x.achatSt; if (a && ((a.refs || []).length || (a.pos || []).length)) put(x.el.id, [(a.names || [])[0] || (a.refs || [])[0] /* v797 : nom de l'article d'abord */, (a.pos || []).join(", ")].filter(Boolean).join(" · "), "Achats"); });
  const cv = (L && L.comps) || {};
  (comps || []).forEach(c => { const v = cv[c.id]; if (c.kind !== "achat" && has(v) && v !== NR) put(COMP_EL[c.id] || c.id, v, "Fiche de lancement de fab"); });
  const inj = (L && L.inj) || {}; put("roue", inj.roue, "Fiche de lancement de fab"); put("injecteur", inj.injecteur, "Fiche de lancement de fab");
  return out;
}
