// v394 (maquette v393-rai-photos.html : « Oui, le RAI ») : Rapport d'acceptation interne — la conclusion de la fabrication et des tests
// avant le départ, d'après le modèle Excel « PJXXX-74X-RA001 » : informations, identification des composants, documentation,
// dossier qualité, inspection visuelle, plan d'actions, validation par service. Les S/N des composants sont ceux du passeport
// (élément `pass`) : saisis ici, ils y retournent (phase fabrication, source « RAI »).
// Données : planning/machines.rai[PJ] = { rows: { [id]: { ok: "OK" | "NOK" | "SO", c, loc, sn, by, at } },
//   actions: [{ id, t, bloq, pole, at, done, nc, by, due, who }] (v440 : échéance et personne, lues par la page Demandes), signs: { [service]: { by, at, rem } }, at }

import { safeImgUrl, STEP_LABEL } from "./photos";
import { setAction } from "./raiAction";
import { resolveModel, sectionsOf, modelOf, raiModelDoc, frozenModel } from "./raiModel"; // v769 : modèle modifiable de la RAI

const it = (id, label, svc, verif, x) => ({ id, label, svc, verif, ...(x || {}) });
export const RAI_SECTIONS = [
  { id: "comps", title: "Identification des composants", kind: "sn", groups: [
    ["Skid", [it("c-evap", "Évaporateur", "PROD / RPI", "RPI", { el: "evaporateur" }), it("c-cond", "Condenseur", "PROD / RPI", "RPI", { el: "condenseur" }), it("c-pcyc", "Pompe cycle", "PROD / RPI", "RPI", { el: "pompeCycle" }),
      it("c-pcool", "Pompe cooling", "PROD / RPI", "RPI", { el: "pompeCooling" }), it("c-flush", "Vanne « flush »", "PROD / RPI", "RPI", { el: "vanneFlush" }), it("c-plub", "Pompe lub", "PROD / RPI", "RPI", { el: "pompeLub" }),
      it("c-turb", "Turbine", "PROD / RPI", "RPI", { el: "turbines" }), it("c-aero", "Aérotherme ORC", "PROD / RPI", "RPI", { el: "aerotherme" }), it("c-res", "Réservoir", "PROD / RPI", "RPI", { el: "reservoir", photos: 2 }), it("c-chassis", "Châssis", "PROD / RPI", "RPI", { el: "chassis" })]],
    ["Bypass", [it("c-bpact", "Actionneurs de vanne bypass ORC", "PROD / RPI", "RPI", { el: "bypassAct" }), it("c-bpv", "Vannes bypass ORC", "PROD / RPI", "RPI", { el: "bypassVannes" })]],
    ["Électricité", [it("c-arm", "Armoire électrique", "PROD / RPI", "RPI", { el: "armoire" }), it("c-plc", "PLC (automate)", "PROD / RPI", "RPI", { el: "plc" }), it("c-sim", "Carte SIM", "PRODUIT", "RPI", { el: "sim" }),
      it("c-afe", "AFE", "PROD / RPI", "RPI", { el: "afe" }), it("c-dpc", "Drive pompe cycle", "PROD / RPI", "RPI"), it("c-dturb", "Drive turbine", "PROD / RPI", "RPI", { el: "drive" })]],
    ["Auxiliaires", [it("c-armc", "Armoire électrique conteneur", "PROD / RPI", "RPI"), it("c-pbf", "Pompe BF", "PROD / RPI", "RPI", { el: "pompeBF" }), it("c-aerox", "Aérotherme", "PROD / RPI", "RPI")]],
  ] },
  { id: "docs", title: "Documentation", kind: "doc", groups: [["", [
    it("d-manuel", "ORC · Manuel utilisateur ORC", "PRODUIT", "CdP / RPI"), it("d-schema", "Élec · Schéma électrique ORC", "PRODUIT", "CdP / RPI"), it("d-modbus", "Automatisme · Table d'échange Modbus", "PRODUIT", "CdP / RPI"),
    it("d-plan", "Skid · Plan de l'ORC", "PRODUIT", "CdP / RPI"), it("d-certif", "ORC · Certificat BV / LRQA", "PRODUIT / SCCM", "CdP / RPI"), it("d-fat", "Process · FAT / Protocol report", "PRODUIT", "CdP / RPI"),
    it("d-araignee", "Élec · Araignée de câblage", "PRODUIT", "CdP / RPI"), it("d-carnet", "Élec · Carnet de câbles", "PRODUIT", "CdP / RPI"), it("d-photos", "ORC · Photos ORC", "SCCM", "CdP / RPI")]]] },
  { id: "qual", title: "Dossier qualité", kind: "doc", groups: [["", [
    it("q-pression", "Skid · Fiche de test de pression", "PRODUCTION", "CdP / RPI"), it("q-remplissage", "Skid · Fiche de remplissage", "PRODUCTION", "CdP / RPI"), it("q-montage", "Skid · Checklist de montage ORC", "PRODUCTION", "CdP / RPI"),
    it("q-cablage", "Élec · Checklist câblage", "PRODUCTION", "CdP / RPI"), it("q-turbine", "Turbine · Rapport de test turbine", "RPI", "CdP / RPI"), it("q-nc", "ORC · Rapport des NC clôturées", "SCCM / QHSE", "CdP / RPI"),
    it("q-tuyau", "Fournisseur · Test et essai tuyauterie", "RPI", "CdP / RPI"), it("q-conformite", "Fournisseur · Certificat de conformité", "RPI", "CdP / RPI"), it("q-reception", "Contrôle réception · Rapport contrôle conformité", "RPI", "CdP / RPI")]]] },
  { id: "visu", title: "Inspection visuelle", kind: "visu", groups: [
    ["Skid", [it("v-multi", "Multicouche · droit et positionnement", "PROD / RPI", "CdP / RPI"), it("v-flexlub", "Flexible lub · positionnement", "PROD / RPI", "CdP / RPI"), it("v-propre", "Propreté · poussières, traces", "PROD / RPI", "CdP / RPI"),
      it("v-purge", "Vannes de purge · bouchons", "PROD / RPI", "CdP / RPI"), it("v-fluide", "Fluide · présence du fluide", "PROD / RPI", "CdP / RPI"), it("v-ce", "Plaque signalétique · positionnement", "PROD / RPI", "CdP / RPI"),
      it("v-levage", "Anneaux de levage · positionnement", "PROD / RPI", "CdP / RPI"), it("v-ailettes", "Aérotherme / ailettes · positionnement", "PROD / RPI", "CdP / RPI")]],
    ["Tuyauterie", [it("v-tpropre", "Propreté · poussières, corps étrangers", "PROD / RPI", "CdP / RPI", { hint: "à contrôler lors de la réception du skid" }), it("v-serrage", "Traits de serrage cycle ORC · présence", "PROD / RPI", "CdP / RPI"), it("v-obtu", "Tuyauterie · obturateurs", "PROD / RPI", "CdP / RPI")]],
    ["Bypass", [it("v-bpropre", "Propreté · poussières, traces", "PROD / RPI", "CdP / RPI"), it("v-bobtu", "Tuyauterie · obturateurs", "PROD / RPI", "CdP / RPI")]],
    ["Électricité", [it("v-verrine", "Verrine · positionnement", "PROD / RPI", "CdP / RPI"), it("v-4g", "Antenne 4G · positionnement", "PROD / RPI", "CdP / RPI"), it("v-fusible", "Fusible batterie · débranché", "PROD / RPI", "CdP / RPI"),
      it("v-epropre", "Propreté · poussières, traces", "PROD / RPI", "CdP / RPI"), it("v-cables", "Câbles de puissance serrés · positionnement", "PROD / RPI", "CdP / RPI"), it("v-plaque", "Plaque fluidique · positionnement", "PROD / RPI", "CdP / RPI"),
      it("v-pochette", "Pochette de rangement · positionnement", "PROD / RPI", "CdP / RPI"), it("v-schema", "Schéma électrique · positionnement", "PROD / RPI", "CdP / RPI")]],
    ["Auxiliaires", [it("v-apropre", "Propreté · poussières, traces", "PROD / RPI", "CdP / RPI"), it("v-apurge", "Vannes de purge · bouchons", "PROD / RPI", "CdP / RPI"), it("v-bf", "Tuyauterie BF · positionnement", "PROD / RPI", "CdP / RPI"),
      it("v-bac", "Bac de rétention · positionnement", "PROD / RPI", "CdP / RPI"), it("v-cuve", "Cuve de réservoir · positionnement", "PROD / RPI", "CdP / RPI")]],
  ] },
];
// signataires du modèle : service et fonction (les noms sont ceux des comptes qui signent, jamais écrits dans le code)
// v519 (« le système de validation doit être entre le responsable perfo indus et le responsable de l'atelier ») : deux signatures (avant : six services)
export const RAI_SIGNERS = [["Perf. industrielle", "Responsable Performance industrielle"], ["PROD", "Chef d'atelier"]];
export { RAI_POLES } from "./raiPoles";

// v625 (demandé : « doubler les numéros de série pour les 180 LT / MT pour les turbines ; 180 MT : doubler les S/N pompe, drives pompe,
// drives turbines ») : composants en double selon la gamme. Le 1er garde l'identifiant (et le lien au passeport), le 2e porte « -2 ».
export function raiDoubles(gamme) {
  const g = String(gamme || "").toUpperCase().replace(/\s+/g, "");
  if (!/^180(LT|MT)/.test(g)) return [];
  return /^180MT/.test(g) ? ["c-turb", "c-pcyc", "c-dpc", "c-dturb"] : ["c-turb"];
}
// v672 (demandé : « pouvoir rajouter des éléments ou en supprimer ») : composants ajoutés à la RAI d'un PJ (R.compAdd : { id, label, group })
// et composants retirés (R.compOff : ids) ; R est facultatif (sans lui, la liste du modèle)
// v843 (demandé : « pouvoir modifier directement le nom des tuiles ») : nom d'un composant changé dans la RAI d'un PJ (R.labels : { [id]: nom })
export function raiSections(gamme, R) {
  const L = (R && R.labels) || {}, named = Object.keys(L).length ? secs => secs.map(s => (!EDITABLE.includes(s.id) ? s : { ...s, groups: s.groups.map(([g, X, key]) => [g, X.map(x => (L[x.id] ? { ...x, label: L[x.id], label0: x.label } : x)), key]) })) : secs => secs;
  // v843 (demandé : « ce n'est pas plaque CE mais plaque signalétique ») : aussi dans un modèle de RAI déjà enregistré
  const ce = secs => secs.map(s => ({ ...s, groups: s.groups.map(([g, X, key]) => [g, X.map(x => (/^Plaque CE\b/.test(x.label) ? { ...x, label: x.label.replace(/^Plaque CE/, "Plaque signalétique") } : x)), key]) }));
  return named(ce(raiSections1(gamme, R)));
}
export const setCompLabel = (R, id, name, origin) => { const L = { ...((R && R.labels) || {}) }; const v = String(name || "").trim(); if (!v || v === origin) delete L[id]; else L[id] = v; return { ...(R || {}), labels: L, at: new Date().toISOString() }; };
// v858 (demandé : « dans inspection visuelle, je veux pouvoir modifier, retirer et ajouter des étapes ») : mêmes ajouts / retraits / noms
// pour l'inspection visuelle ; un ajout porte sec (« visu ») — sans sec, c'est un composant (données d'avant la V858)
export const EDITABLE = ["comps", "visu"];
const secOf = a => (a && a.sec) || "comps";
function raiSections1(gamme, R) {
  const base = raiSections0(gamme, R), add = (R && R.compAdd) || [], off = new Set((R && R.compOff) || []);
  if (!add.length && !off.size) return base;
  return base.map(s => (!EDITABLE.includes(s.id) ? s : { ...s, groups: s.groups.map(([g, L, key]) => [g, [...L.filter(x => !off.has(x.id)),
    ...add.filter(a => secOf(a) === s.id && (a.group === g || (key && a.group === key)) && !off.has(a.id)).map(a => it(a.id, a.label, "PROD / RPI", s.id === "visu" ? "CdP / RPI" : "RPI", { custom: true }))]]) }));
}
export const newCompId = (R, sec = "comps") => (sec === "visu" ? "vx-" : "cx-") + (((R && R.compAdd) || []).reduce((m, a) => Math.max(m, +String(a.id).slice(3) || 0), 0) + 1);
const norm = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
// v858 (demandé : « me proposer des noms / modèles lors de la RAI en fonction des RAI déjà remplies ») : désignations écrites pour ce
// point dans les autres RAI (même id, ou même nom pour un point ajouté), la même gamme d'abord ; [{ v, n }]
export function nameHints(all, x, self, gamme, max = 3) {
  const c = new Map(), key = norm(x && (x.label0 || x.label)), G = String(gamme || "").toUpperCase();
  Object.entries(all || {}).forEach(([pj, R]) => { if (pj === self || !R) return; const rows = R.rows || {};
    const ids = [x.id, ...((R.compAdd || []).filter(a => x.custom && norm(a.label) === key).map(a => a.id))];
    ids.forEach(id => { const v = String(((rows[id] || {}).nm) || "").trim(); if (!v) return; const k = norm(v), o = c.get(k) || { v, n: 0, w: 0 };
      o.n++; o.w += String(R.gamme || "").toUpperCase() === G && G ? 3 : 1; c.set(k, o); }); });
  return [...c.values()].sort((a, b) => b.w - a.w || b.n - a.n || a.v.localeCompare(b.v, "fr")).slice(0, max).map(({ v, n }) => ({ v, n }));
}
// noms de points ajoutés dans les autres RAI pour ce groupe, absents d'ici (proposés à l'ajout)
export function addHints(all, sec, group, have, self) {
  const H = new Set((have || []).map(norm)), c = new Map();
  Object.entries(all || {}).forEach(([pj, R]) => { if (pj === self || !R) return; (R.compAdd || []).forEach(a => { if (secOf(a) !== sec || a.group !== group || H.has(norm(a.label))) return;
    const k = norm(a.label), o = c.get(k) || { v: a.label, n: 0 }; o.n++; c.set(k, o); }); });
  return [...c.values()].sort((a, b) => b.n - a.n || a.v.localeCompare(b.v, "fr")).map(o => o.v);
}
// v858 (demandé : « copier les ajouts de PJ461-2 de la RAI dans les autres PJ461 ») : points ajoutés, retirés et renommés d'une RAI
// recopiés dans une autre (rien n'est remplacé : un point de même nom déjà ajouté, un nom déjà changé restent) ; { next, n }
export function copyAdds(src, dst, at = new Date().toISOString()) {
  const S = src || {}, D = dst || {}, have = new Set((D.compAdd || []).map(a => secOf(a) + "|" + a.group + "|" + norm(a.label)));
  let next = { ...D, compAdd: [...(D.compAdd || [])], compOff: [...(D.compOff || [])], labels: { ...(D.labels || {}) } }, add = 0, off = 0, ren = 0; const idMap = {};
  (S.compAdd || []).forEach(a => { const k = secOf(a) + "|" + a.group + "|" + norm(a.label); if (have.has(k)) { idMap[a.id] = (next.compAdd.find(b => secOf(b) + "|" + b.group + "|" + norm(b.label) === k) || {}).id; return; }
    const id = newCompId(next, secOf(a)); next.compAdd.push({ ...a, id }); idMap[a.id] = id; have.add(k); add++; });
  (S.compOff || []).forEach(id => { const to = idMap[id] || id; if (/^[cv]x-/.test(id) && !idMap[id]) return; if (!next.compOff.includes(to)) { next.compOff.push(to); off++; } });
  Object.entries(S.labels || {}).forEach(([id, v]) => { const to = /^[cv]x-/.test(id) ? idMap[id] : id; if (to && !next.labels[to]) { next.labels[to] = v; ren++; } });
  if (!add && !off && !ren) return { next: D, n: { add, off, ren } };
  return { next: { ...next, at }, n: { add, off, ren } };
}
// v858 (demandé : « une zone commentaire pour les modifications avec photos ») : modifications faites sur la machine, R.mods = [{ id, t, by, at }] ;
// leurs photos : step « rai », ref = id de la modification
export const MOD_PREFIX = "mod-";
export function addMod(R, t, by, at = new Date().toISOString()) {
  const L = (R && R.mods) || [], id = MOD_PREFIX + (L.reduce((m, a) => Math.max(m, +String(a.id).slice(MOD_PREFIX.length) || 0), 0) + 1);
  return { ...(R || {}), mods: [...L, { id, t: String(t || "").trim(), by: by || "", at }], at };
}
export const setMod = (R, id, t, at = new Date().toISOString()) => ({ ...(R || {}), mods: ((R && R.mods) || []).map(m => (m.id === id ? { ...m, t: String(t || "").trim(), ed: at } : m)), at });
export const delMod = (R, id, at = new Date().toISOString()) => ({ ...(R || {}), mods: ((R && R.mods) || []).filter(m => m.id !== id), at });
// v858 : photos d'ensemble de la machine (step « rai », ref = GEN_REF)
export const GEN_REF = "rai-gen";
// v672 (demandé : « bien différencier le nom du composant et son S/N ») : « Grundfos CR10 // S/N : 1234 » → { nm, sn }
export function splitNameSn(text) {
  const t = String(text || "").trim(); if (!t) return { nm: "", sn: "" };
  const K = /\bS\s*\/?\s*N\b\s*[:°.]?\s*/i;
  if (t.includes("//")) { const P = t.split("//").map(x => x.trim()); const k = P.findIndex(x => K.test(x));
    if (k >= 0) return { nm: P.filter((_, i) => i !== k).join(" ").trim(), sn: P[k].replace(K, "").trim() };
    return { nm: P[0], sn: P.slice(1).join(" ").trim() }; }
  const m = t.match(K); if (m && m.index > 0) return { nm: t.slice(0, m.index).replace(/[-–,;:\s]+$/, "").trim(), sn: t.slice(m.index + m[0].length).trim() };
  return { nm: "", sn: m ? t.slice(m[0].length).trim() : t };
}
// v769 : modèle suivi (RAI propre au PJ ou figée, gamme, toutes les gammes, sinon celui du code) — raiModel.js
let ORIGIN = null;
export const raiOrigin = () => (ORIGIN = ORIGIN || modelOf(RAI_SECTIONS));
export const raiModelOf = (gamme, R, doc = raiModelDoc()) => resolveModel(doc, gamme, R, raiOrigin());
function raiSections0(gamme, R) {
  const res = raiModelOf(gamme, R), secs = res.src === "origine" ? RAI_SECTIONS.map(s => ({ ...s, groups: s.groups.map(([g, L]) => [g, L, g]) })) : sectionsOf(res.m);
  const dbl = raiDoubles(gamme); if (!dbl.length) return secs;
  return secs.map(s => (s.id !== "comps" ? s : { ...s, groups: s.groups.map(([g, L, key]) => [g, L.flatMap(x => (dbl.includes(x.id)
    ? [{ ...x, label: x.label + " 1" }, { ...x, id: x.id + "-2", label: x.label + " 2", el: undefined, nameEl: x.el }] : [x])), key]) })); // v694 : nameEl = même désignation que le 1er (pas le même S/N)
}
export const raiItems = (gamme) => raiSections(gamme).flatMap(s => s.groups.flatMap(([g, L]) => L.map(x => ({ ...x, sec: s.id, group: g }))));
const has = v => v != null && String(v).trim() !== "";

// avancement d'une section : éléments avec OK / NOK / S.O. ; NOK comptés à part
// v769 : pics = nombre de photos par point (ref) — un point qui demande N photos reste à faire tant qu'il ne les a pas
export function raiSection(R, sec, pics) {
  const L = sec.groups.flatMap(([, x]) => x), rows0 = (R && R.rows) || {};
  const rows = pics ? Object.fromEntries(Object.entries(rows0).map(([id, r]) => { const x = L.find(y => y.id === id);
    return [id, x && x.photos > 0 && r && r.ok && r.ok !== "SO" && (pics[id] || 0) < x.photos ? { ...r, ok: "" } : r]; })) : rows0;
  // v768 (« quand c'est S.O., griser la tuile et qu'elle ne soit pas comptée dans le total ») : un S.O. sort du total et des faits
  const so = L.filter(x => rows[x.id] && rows[x.id].ok === "SO").length;
  const done = L.filter(x => rows[x.id] && rows[x.id].ok && rows[x.id].ok !== "SO").length, nok = L.filter(x => rows[x.id] && rows[x.id].ok === "NOK").length;
  return { total: L.length - so, done, nok, so };
}
// Verdict : non acceptée tant qu'une action bloquante est ouverte ou qu'un service n'a pas signé ; acceptée avec réserves
// si tout est signé mais qu'il reste un NOK, un contrôle non fait ou une action ouverte ; sinon acceptée.
export function raiVerdict(R, gamme = R && R.gamme) {
  const acts = (R && R.actions) || [], signs = (R && R.signs) || {};
  const blocking = acts.filter(a => a.bloq && !a.done).length, openActs = acts.filter(a => !a.done).length;
  const signed = RAI_SIGNERS.filter(([s]) => signs[s] && signs[s].at).length;
  const secs = raiSections(gamme, R).map(s => raiSection(R, s)), nok = secs.reduce((n, s) => n + s.nok, 0), todo = secs.reduce((n, s) => n + s.total - s.done, 0);
  const k = blocking || signed < RAI_SIGNERS.length ? "no" : nok || todo || openActs ? "reserve" : "ok";
  return { k, label: k === "ok" ? "Acceptée pour départ" : k === "reserve" ? "Acceptée avec réserves" : "Non acceptée pour départ", blocking, openActs, signed, signers: RAI_SIGNERS.length, nok, todo };
}
// S/N d'un composant : celui du passeport (réel) s'il est relié à un élément, sinon celui saisi dans le RAI
// v843 (demandé : « quand je scanne un S/N, le scan va aussi sur la désignation ») : le S/N vit dans la RAI (rows[id].sn) ; la valeur montée
// du passeport est une désignation, lue comme S/N seulement si la RAI d'avant l'y avait écrite (source « RAI »)
export function compSn(R, pass, x) {
  const own = ((R && R.rows) || {})[x.id]; if (own && has(own.sn)) return { v: own.sn, from: "rai" };
  if (x.el) { const r = ((pass && pass.real) || {})[x.el]; if (r && has(r.v) && r.src === "RAI") return { v: r.v, from: "passport", src: r.src || "" }; }
  return { v: "", from: "" };
}
// v844 : S/N écrits par la RAI d'avant la V843 dans la valeur montée du passeport (source « RAI ») → remis dans la RAI ;
// rend la RAI mise à jour et les éléments du passeport à vider (un S/N déjà saisi dans la RAI garde la main)
export function oldSns(R, pass, items) {
  const real = (pass && pass.real) || {}, rows = (R && R.rows) || {};
  return (items || []).filter(x => x.el && real[x.el] && real[x.el].src === "RAI" && has(real[x.el].v)).map(x => ({ x, v: String(real[x.el].v), keep: has((rows[x.id] || {}).sn) }));
}
export function snToRai(R, pass, items, by) {
  const L = oldSns(R, pass, items);
  return { R: L.filter(o => !o.keep).reduce((m, o) => setRow(m, o.x.id, { sn: o.v }, by), R || {}), els: L.map(o => o.x.el) };
}
export function setRow(R, id, patch, by, at = new Date().toISOString()) {
  const rows = { ...((R && R.rows) || {}) }, cur = { ...(rows[id] || {}) };
  Object.entries(patch).forEach(([k, v]) => { if (v == null || v === "") delete cur[k]; else cur[k] = v; });
  if (Object.keys(cur).some(k => ["ok", "c", "loc", "sn", "liv"].includes(k))) rows[id] = { ...cur, by: by || "", at }; else delete rows[id];
  return { ...(R || {}), rows, at };
}
export function addAction(R, t, bloq, pole, by, at = new Date().toISOString()) {
  const L = (R && R.actions) || [], id = "a" + (L.reduce((m, a) => Math.max(m, +String(a.id).slice(1) || 0), 0) + 1);
  return { ...(R || {}), actions: [...L, { id, t: String(t || "").trim(), bloq: !!bloq, pole: pole || "", at, by: by || "", done: "", nc: "" }], at };
}
export { setAction };
export const delAction = (R, id, at = new Date().toISOString()) => ({ ...(R || {}), actions: ((R && R.actions) || []).filter(a => a.id !== id), at });
// v568 : email = adresse du signataire (règle Firestore : seul l'auteur, ou un admin, change ou retire sa signature)
// v768 (« pouvoir dire qu'une personne n'est pas là, donc mettre un CdP à la place ») : proxy = { why } quand on signe à la place d'un absent
export function sign(R, svc, by, rem, on = true, at = new Date().toISOString(), email = "", proxy = null) {
  const signs = { ...((R && R.signs) || {}) };
  if (on) signs[svc] = { by: by || "", at, rem: String(rem || "").trim(), ...(email ? { email } : {}), ...(proxy ? { proxy: { why: String(proxy.why || "").trim() } } : {}) }; else delete signs[svc];
  const next = { ...(R || {}), signs, at };
  // v769 : tout le monde a signé → la RAI garde le modèle qu'elle suivait ; une signature retirée la rend de nouveau modifiable
  const all = RAI_SIGNERS.every(([s]) => signs[s] && signs[s].at);
  if (all && !(R && R.model)) { const f = frozenModel(raiModelOf(R && R.gamme, R)); if (f) next.model = f; }
  if (!all && R && R.model && R.model.frozen) delete next.model;
  return next;
}

// v520 (« il faut vraiment bosser le rapport PDF qui n'est pas beau et trop ligne à ligne ») : PDF de la RAI comme un état des lieux.
// Page 1 : le verdict, l'identité de la machine, l'avancement de chaque partie, les actions ouvertes et les deux signatures.
// Puis : les composants en cartes (S/N + photo de la plaque), l'inspection en cartes (photo du constat, « à reprendre » d'abord),
// les documents en liste à deux colonnes (reçu / manquant), le plan d'action, les photos du projet par étape.
// Chaque valeur est échappée (règle V354) ; seules les adresses Firebase Storage (ou locales de la galerie) entrent (safeImgUrl).
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const photoBlock = photos => { const L = (photos || []).filter(p => safeImgUrl(p.turl || p.url)); if (!L.length) return "";
  const steps = [...new Set(L.map(p => p.step))];
  return '<section class="brk"><h2>Photos</h2>' + steps.map(st => '<h3>' + x(STEP_LABEL[st] || st) + '</h3><div class="phs">'
    + L.filter(p => p.step === st).map(p => '<figure><img src="' + x(safeImgUrl(p.turl || p.url)) + '" alt=""><figcaption>' + x(p.shot || "Photo") + (p.by ? " · " + x(p.by) : "") + "</figcaption></figure>").join("") + "</div>").join("") + "</section>"; };
export function raiHtml({ R, pass, info, photos, names }) { // v694 : names = désignations reprises de la configuration machine (raiNamesOf)
  const rows = (R && R.rows) || {}, v = raiVerdict(R, (info && info.gamme) || (R && R.gamme)), fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");
  const P = (photos || []).filter(p => safeImgUrl(p.turl || p.url)), shot = id => { const L = P.filter(p => p.ref === id); return L.length ? L[L.length - 1] : null; };
  const st = (o, words) => '<span class="st ' + (o === "OK" ? "ok" : o === "NOK" ? "bad" : o === "SO" ? "so" : "todo") + '">' + x(o === "OK" ? words[0] : o === "NOK" ? words[1] : o === "SO" ? "S.O." : "à faire") + "</span>";
  const SECS = raiSections((info && info.gamme) || (R && R.gamme), R), sec = id => SECS.find(s => s.id === id), all = id => sec(id).groups.flatMap(([g, L]) => L.map(it2 => ({ ...it2, group: g })));
  const tone = v.k === "ok" ? "ok" : v.k === "reserve" ? "warn" : "bad", acts = (R && R.actions) || [], open = acts.filter(a => !a.done);
  const bar = s => { const r = raiSection(R, s); return '<div class="prog"><b>' + x(s.title) + "</b><span>" + r.done + " / " + r.total + (r.nok ? ' · <em>' + r.nok + (s.kind === "doc" ? " manquant" : " NOK") + (r.nok > 1 ? "s" : "") + "</em>" : "") + '</span><i><u style="width:' + (r.total ? Math.round(r.done / r.total * 100) : 0) + '%"></u></i></div>'; };
  const img = p => p ? '<img src="' + x(safeImgUrl(p.turl || p.url)) + '" alt="">' : '<div class="noph">pas de photo</div>';
  const card = (it2, mid, words, ph) => { const r = rows[it2.id] || {};
    return '<div class="card ' + (r.ok === "NOK" ? "nok" : "") + '">' + (ph !== false ? '<div class="ph">' + img(shot(it2.id)) + "</div>" : "") + '<div class="cb"><div class="ct">' + x(it2.label) + "</div>"
      + (mid ? '<div class="cv">' + x(mid) + "</div>" : "") + (r.c ? '<div class="cc">' + x(r.c) + "</div>" : "") + (r.liv ? '<div class="cs">Livré avec la machine : ' + x(r.liv) + "</div>" : "")
      + '<div class="cs">' + st(r.ok, words) + (r.by ? " " + x(r.by) + " · " + x(fd(r.at)) : "") + "</div></div></div>"; };
  const byGroup = (id, fn) => sec(id).groups.map(([g, L]) => (g ? "<h3>" + x(g) + "</h3>" : "") + '<div class="cards">' + [...L].sort((a, b) => ((rows[b.id] || {}).ok === "NOK") - ((rows[a.id] || {}).ok === "NOK")).map(fn).join("") + "</div>").join("");
  const docs = id => '<div class="docs">' + all(id).map(it2 => { const r = rows[it2.id] || {}; return '<div class="doc"><span>' + x(it2.label) + (r.loc ? "<small>" + x(r.loc) + "</small>" : "") + "</span>" + st(r.ok, ["Reçu", "Manquant"]) + "</div>"; }).join("") + "</div>";
  const head = '<header class="phead"><img src="' + x(info.base || (typeof window !== "undefined" ? window.location.origin + (process.env.PUBLIC_URL || "") + "/" : "")) + 'enogia-logo-color-crop.svg" alt="ENOGIA"><span>Rapport d\'acceptation interne · ' + x(info.pj) + "</span></header>";
  const foot = '<footer class="pfoot"><span><b>Document :</b> ' + x(info.ref) + "</span><span><b>Projet :</b> " + x(info.pj) + (info.client ? " · " + x(info.client) : "") + "</span><span><b>Version :</b> A</span></footer>";
  const css = "@page{size:A4;margin:12mm 12mm 16mm}*{box-sizing:border-box}body{font:10pt/1.4 Roboto,Arial,sans-serif;color:#18202E;margin:0}"
    + ".phead{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1D2C4E;padding-bottom:6px;margin-bottom:12px}.phead img{height:22px}.phead span{font-size:9pt;color:#5F6979}"
    + ".pfoot{position:fixed;bottom:-10mm;left:0;right:0;display:flex;justify-content:space-between;font-size:8pt;color:#5F6979;border-top:1px solid #D5DBE4;padding-top:3px}"
    + "h1{font-size:22pt;margin:0;color:#1D2C4E;font-weight:600}h2{font-size:13pt;color:#1D2C4E;margin:18px 0 8px;padding-bottom:4px;border-bottom:2px solid #1D2C4E}h3{font-size:10.5pt;margin:12px 0 6px;color:#344054}"
    + ".ref{color:#5F6979;margin:2px 0 12px}.verdict{display:flex;gap:14px;align-items:center;border-radius:10px;padding:12px 16px;margin-bottom:12px}.verdict b{font-size:16pt}.verdict span{font-size:9.5pt}"
    + ".v-ok{background:#E6F0DF;color:#2D5418}.v-warn{background:#FDF0D5;color:#7A4D00}.v-bad{background:#FEE6DF;color:#8F2611}"
    + ".id{display:grid;grid-template-columns:repeat(4,1fr);gap:8px 14px;margin-bottom:12px}.id div{border-top:1px solid #D5DBE4;padding-top:4px}.id small{display:block;color:#5F6979;font-size:8.5pt}.id b{font-weight:500}"
    + ".progs{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px}.prog{display:grid;grid-template-columns:1fr auto;gap:2px 8px}.prog i{grid-column:1/-1;height:6px;border-radius:3px;background:#E9EDF3;overflow:hidden;display:block}.prog u{display:block;height:100%;background:#3B6620}.prog em{color:#A82F15;font-style:normal;font-weight:600}"
    + ".sigs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sig{border:1px solid #D5DBE4;border-radius:10px;padding:10px 12px;min-height:64px}.sig.done{background:#F2F7EE;border-color:#B9D3A7}.sig small{display:block;color:#5F6979}.sig b{display:block}"
    + ".cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.card{display:flex;gap:8px;border:1px solid #D5DBE4;border-radius:10px;padding:7px;break-inside:avoid}.card.nok{border-color:#E9A48F;background:#FFF6F3}"
    + ".ph{flex:none;width:62px;height:62px;border-radius:6px;overflow:hidden;background:#F3F5F8}.ph img{width:100%;height:100%;object-fit:cover}.noph{font-size:7.5pt;color:#8A93A3;text-align:center;padding-top:22px}"
    + ".cb{min-width:0}.ct{font-weight:600;font-size:9.5pt}.cv{font-size:10pt;font-weight:500}.cc{font-size:8.5pt;color:#8F2611}.cs{font-size:8pt;color:#5F6979;margin-top:2px}"
    + ".st{display:inline-block;padding:1px 7px;border-radius:999px;font-size:8pt;font-weight:600}.st.ok{background:#E6F0DF;color:#2D5418}.st.bad{background:#FEE6DF;color:#8F2611}.st.so{background:#E9EDF3;color:#344054}.st.todo{background:#F3F5F8;color:#8A93A3}"
    + ".docs{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}.doc{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid #E9EDF3;break-inside:avoid}.doc small{display:block;font-size:8pt;color:#5F6979}"
    + ".act{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid #E9EDF3;break-inside:avoid}.act .lc{border-radius:8px;text-align:center;font-weight:600;padding:5px 0;background:#F3F5F8}.act .lc.b{background:#FEE6DF;color:#8F2611}.act .lc.d{background:#E6F0DF;color:#2D5418}.act small{display:block;color:#5F6979;font-size:8.5pt}"
    + ".phs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.phs figure{margin:0;break-inside:avoid}.phs img{width:100%;height:110px;object-fit:cover;border-radius:6px}.phs figcaption{font-size:8pt;color:#5F6979}"
    + ".brk{break-before:page}.none{color:#5F6979}";
  const signs = (R && R.signs) || {};
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="color-scheme" content="light"><title>' + x(info.ref) + "</title>"
    + '<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600&display=swap" rel="stylesheet"><style>' + css + "</style></head><body>" + head + foot
    + "<h1>Rapport d'acceptation interne</h1><div class=\"ref\">" + x(info.ref) + (info.date ? " · ouvert le " + x(fd(info.date)) : "") + "</div>"
    + '<div class="verdict v-' + tone + '"><b>' + x(v.label) + "</b><span>" + v.signed + " / " + v.signers + " signatures · " + v.blocking + " action(s) bloquante(s) ouverte(s) · " + v.nok + " point(s) NOK · " + v.todo + " contrôle(s) à faire</span></div>"
    + '<div class="id">' + [["Projet", info.pj], ["Client", info.client], ["Gamme ORC", info.gamme], ["N° de série", info.sn], ["Configuration", info.config || info.code], ["Version software", info.software], ["Responsable projet", info.chef], ["Date", fd(info.date)]].map(([k, val]) => "<div><small>" + x(k) + "</small><b>" + x(val || "—") + "</b></div>").join("") + "</div>"
    + "<h2>Où en est la RAI</h2><div class=\"progs\">" + SECS.map(bar).join("") + "</div>"
    + "<h2>Actions ouvertes</h2>" + (open.length ? open.map(a => '<div class="act"><span class="lc' + (a.bloq ? " b" : "") + '">' + (a.bloq ? "bloq." : "—") + "</span><span>" + x(a.t) + "<small>" + x([a.pole, a.who, a.due && "pour le " + fd(a.due)].filter(Boolean).join(" · ")) + "</small></span><span></span></div>").join("") : '<p class="none">Aucune action ouverte</p>')
    + "<h2>Validation du départ</h2><div class=\"sigs\">" + RAI_SIGNERS.map(([s, f]) => { const g = signs[s]; return '<div class="sig' + (g ? " done" : "") + '"><small>' + x(f) + "</small><b>" + (g ? x(g.by) + (g.proxy ? " (à la place, absent" + (g.proxy.why ? " · " + x(g.proxy.why) : "") + ")" : "") + " · " + x(fd(g.at)) : "à signer") + "</b>" + (g && g.rem ? "<small>" + x(g.rem) + "</small>" : "") + "</div>"; }).join("") + "</div>"
    + '<section class="brk"><h2>1 Identification des composants</h2>' + byGroup("comps", it2 => card(it2, ((rows[it2.id] || {}).nm || ((names || {})[it2.el || it2.nameEl] || {}).v ? ((rows[it2.id] || {}).nm || names[it2.el || it2.nameEl].v) + " · " : "") + "S/N " + (compSn(R, pass, it2).v || "non relevé"), ["OK", "NOK"])) + "</section>"
    + '<section class="brk"><h2>2 Inspection visuelle</h2>' + byGroup("visu", it2 => card(it2, it2.hint || "", ["Conforme", "À reprendre"])) + "</section>"
    + '<section class="brk"><h2>3 Documentation</h2>' + docs("docs") + "<h2>4 Dossier qualité</h2>" + docs("qual")
    + "<h2>5 Plan d'action</h2>" + (acts.length ? acts.map(a => '<div class="act"><span class="lc' + (a.done ? " d" : a.bloq ? " b" : "") + '">' + (a.done ? "fait" : a.bloq ? "bloq." : "ouv.") + "</span><span>" + x(a.t) + "<small>" + x([a.pole, a.who, a.due && "pour le " + fd(a.due), a.done && "faite le " + fd(a.done), a.nc && "NC " + a.nc].filter(Boolean).join(" · ")) + "</small></span><span>" + x(fd(a.at)) + "</span></div>").join("") : '<p class="none">Aucune action</p>') + "</section>"
    + (((R && R.mods) || []).length ? "<h2>6 Modifications</h2>" + R.mods.map(m => '<div class="act"><span class="lc">mod.</span><span>' + x(m.t) + "<small>" + x([m.by, fd(m.at)].filter(Boolean).join(" · ")) + "</small>"
      + (P.some(p => p.ref === m.id) ? '<div class="phs">' + P.filter(p => p.ref === m.id).map(p => '<figure><img src="' + x(safeImgUrl(p.turl || p.url)) + '" alt=""></figure>').join("") + "</div>" : "") + "</span><span></span></div>").join("") : "") // v858
    + photoBlock(photos)
    + "<script>window.onload=function(){setTimeout(function(){window.print()},400)}" + ["</", "script>"].join("") + "</body></html>";
}
