// v577 — Production ORC, lot 3a (Logistique) : logique pure reprise de l'app « Checklist Montage » (index.html d'origine : stock 6149-6272,
// bacs QR 6294-6372, flux après checklist 6140-6146, conditionnement 5350-5482). Le mouvement de stock lui-même (stockMove) et le statut
// (stockStatus) sont dans ./terrainModel (lot 2). Fichier du kit : n'importe que ./terrainModel.
import { stockStatus } from "./terrainModel";

export const STOCK_COLS = [["rupture", "Rupture / manque"], ["a_commander", "À commander"], ["commande", "Commandé"], ["ok", "En stock"], ["inv", "À inventorier"]];
export const STOCK_CATS = ["Sondes & capteurs", "Flexibles", "Joints", "Visserie", "Raccords", "Consommables", "Électrique", "Divers"];
export const ST_ORDER = { rupture: 0, a_commander: 1, commande: 2, inv: 3, ok: 4 };
export const ST_LBL = { rupture: "Rupture", a_commander: "À commander", commande: "Commandé", ok: "En stock", inv: "À inventorier" };
// famille devinée depuis la désignation (guessCat)
export function guessCat(d) { d = (d || "").toLowerCase().replace(/ecrou/g, "écrou").replace(/(^|\s)te(\s)/g, "$1té$2") + " ";
  if (/sonde|capteur|pt\b|tt-|flow switch|pressostat|thermostat|manom/.test(d)) return "Sondes & capteurs";
  if (/flexible/.test(d)) return "Flexibles"; if (/joint/.test(d)) return "Joints";
  if (/\bvis\b|écrou(?! tournant)|rondelle|entretoise|insert|boulon|goujon|tige filet/.test(d)) return "Visserie";
  if (/raccord|vanne|mamelon|coude|(^|\s)té(\s|$)|bouchon|réduction|bag\b|manchon|union|purgeur|filtre|écrou tournant|clapet|nipple|collet/.test(d)) return "Raccords";
  if (/loctite|graisse|film|colle|téflon|ruban/.test(d)) return "Consommables"; if (/câble|cable|résistance|bornier|fusible|relais|contacteur/.test(d)) return "Électrique"; return "Divers"; }
export const catOf = a => a.cat || guessCat(a.designation);
// nombre de machines que le stock couvre ; quantité à commander (seuil MAX et MOQ, sinon 2 × seuil)
export const stockCover = a => a.parMachine > 0 && a.qty != null ? Math.floor(a.qty / a.parMachine) : null;
export function toOrder(a) { const q = a.qty || 0; if (a.seuilMax) return Math.max(a.moq || 0, a.seuilMax - q, 1); return Math.max(a.moq || 0, (a.seuil || 0) * 2 - q, 1); }
export const kanbanOrder = a => Math.max(a.moq || 0, (a.seuilMax || 0) - (a.qty || 0)); // carte kanban : affiché seulement avec un seuil MAX
export const needsOrder = a => ["rupture", "a_commander"].includes(stockStatus(a));
export function stockFiltered(list, { q, cat, stat }) { q = String(q || "").toLowerCase().trim();
  return list.filter(a => (!q || (a.ref + " " + a.designation + " " + (a.emplacement || "") + " " + (a.fournisseur || "") + " " + (a.refFournisseur || "") + " " + catOf(a)).toLowerCase().includes(q)) && (!cat || catOf(a) === cat) && (!stat || stockStatus(a) === stat)); }
// tri de la liste : état puis emplacement, ou colonne choisie (sens dir = 1 / -1)
export function stockSorted(L, { k, dir }) {
  const key = { ref: a => a.ref || "", des: a => a.designation || "", empl: a => a.emplacement || "", qty: a => a.qty == null ? -1 : a.qty, four: a => a.fournisseur || "" }[k];
  return L.slice().sort((x, y) => { if (k === "stat" || !key) { const d = ST_ORDER[stockStatus(x)] - ST_ORDER[stockStatus(y)]; if (d) return d * dir; return String(x.emplacement || "").localeCompare(String(y.emplacement || ""), "fr", { numeric: true }); }
    const a = key(x), b = key(y); return (typeof a === "number" ? a - b : String(a).localeCompare(String(b), "fr", { numeric: true })) * dir; });
}
export function stockCounts(list) { const c = {}; list.forEach(a => { const s = stockStatus(a); c[s] = (c[s] || 0) + 1; }); return c; }
// vue « À commander » : regroupée par fournisseur (les plus fournis d'abord), plus la liste « En commande »
export function orderGroups(list, { q, cat }) { q = String(q || "").toLowerCase().trim();
  const need = list.filter(a => needsOrder(a) && (!q || (a.ref + " " + a.designation + " " + (a.fournisseur || "")).toLowerCase().includes(q)) && (!cat || catOf(a) === cat));
  const g = {}; need.forEach(a => { const f = a.fournisseur || "Sans fournisseur"; (g[f] = g[f] || []).push(a); });
  Object.values(g).forEach(L => L.sort((a, b) => ST_ORDER[stockStatus(a)] - ST_ORDER[stockStatus(b)]));
  return { need, groups: g, order: Object.keys(g).sort((a, b) => g[b].length - g[a].length), onOrder: list.filter(a => stockStatus(a) === "commande") };
}
export const orderLines = (list, f) => list.filter(a => needsOrder(a) && (a.fournisseur || "Sans fournisseur") === f);
export const orderText = (list, f) => "Commande " + f + " — " + new Date().toLocaleDateString("fr-FR") + "\n" + orderLines(list, f).map(a => (a.refFournisseur || a.ref) + "\t" + a.designation + "\tQté : " + toOrder(a)).join("\n");
export const orderedPatch = a => ({ ...a, commande: true, forceOrder: false, commandeAt: new Date().toISOString() });

// ── Fiche article (saveStockForm / dupStock / seedStock)
export function articleFromForm(base, v) {
  const num = x => (x === "" || x == null) ? null : parseFloat(String(x).replace(",", "."));
  if (!String(v.designation || "").trim()) return { error: "Indiquez une désignation" };
  const b = base || { id: "st" + Date.now().toString(36), history: [], linked: [] };
  return { a: { ...b, designation: v.designation.trim(), ref: String(v.ref || "").trim(), cat: v.cat || "", emplacement: String(v.emplacement || "").trim(), qty: num(v.qty),
    unit: String(v.unit || "").trim(), seuil: num(v.seuil) || 0, parMachine: num(v.parMachine) || 0, aReferencer: false } };
}
export const dupArticle = a => ({ ...a, id: "", designation: a.designation + " (copie)", ref: (a.ref || "") + "-2", qty: null, history: [], linked: [], manque: false, commande: false, forceOrder: false });
export const seedArticles = seed => (seed || []).map(([d, r, pm], i) => ({ id: "st" + (Date.now() + i).toString(36), designation: d, ref: r, cat: guessCat(d), qty: null, unit: "pcs", seuil: pm, parMachine: pm, emplacement: "", history: [], linked: [] }));
// bac vide : l'article passe « à commander » sans changer la quantité
export const binEmptyPatch = (a, who) => ({ ...a, forceOrder: true, commande: false, history: [{ at: new Date().toISOString(), mode: "empty", d: 0, qty: a.qty, by: who || "" }, ...(a.history || [])].slice(0, 40) });
export const binDefaultMode = a => a.qty == null ? "inv" : "out";
export function binKeyApply(val, k) { if (k === "⌫") return val.slice(0, -1); if (k === "C") return ""; if (val.length >= 6) return val; return (val === "0" ? "" : val) + k; }
export const binMessage = (mode, n, a) => ({ inv: "Stock fixé à " + a.qty, in: "+" + n + " entré · stock " + a.qty, out: "−" + n + " sorti · stock " + a.qty })[mode];
// étiquettes : tri par emplacement puis désignation
export const labelOrder = list => list.slice().sort((a, b) => String(a.emplacement || "").localeCompare(String(b.emplacement || "")) || String(a.designation).localeCompare(String(b.designation)));

// ── Flux après la checklist (anciennes checklists sans étapes cond / livr) : banc d'essai → conditionnement → expédiée
export const FLOW_LBL = { test: "Banc d'essai", cond: "Conditionnement", shipped: "Expédiée" }, FLOW_NEXT = { test: "cond", cond: "shipped" };
export const flowOf = (s, flowMap) => ((flowMap || {})[String(s.id)] || {}).flow || "test";
export const hasLivr = s => (s.steps || []).some(st => st.id === "livr");
export const flowDoc = (prev, flow) => { const at = new Date().toISOString(); return { ...(prev || {}), flow, at, [flow + "At"]: at }; };

// ── Conditionnement (fiche de préparation au départ ; l'origine ne l'enregistrait pas)
export const COND_TYPES = ["Caisse bois", "Palette filmée", "Conteneur 20'", "Conteneur 40'", "Caisse métallique", "Enveloppe sous vide", "Mousse PE", "Autre"];
export const COND_MARQUAGE = ["Standard Enogia", "Exigences client", "IATA / transport aérien", "IMDG / maritime", "Personnalisé"];
export const COND_TRANSPORT = ["Routier", "Maritime (FCL)", "Maritime (LCL)", "Aérien", "Multimodal"];
export const COND_INCOTERMS = ["EXW", "FCA", "CPT", "CIP", "DAP", "DDP", "FOB", "CIF"];
export const COND_ETATS = ["Neuf", "Testé OK", "Reconditionné", "À vérifier"];
export const condRow = () => ({ k: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), des: "", ref: "", qty: "1", poids: "", etat: "" });
export const condBlank = me => ({ proj: "", serie: "", modele: "", power: "", date: new Date().toLocaleDateString("sv-SE"), resp: me || "", obs: "", rows: [condRow(), condRow()], types: [], dims: "", poidsBrut: "", nbColis: "",
  marquage: COND_MARQUAGE[0], instr: "", docs: "", client: "", contact: "", adresse: "", transport: COND_TRANSPORT[0], transporteur: "", dEnl: "", dLiv: "", incoterm: COND_INCOTERMS[0], po: "", instrT: "",
  sig: { prep: { n: "", d: "" }, qc: { n: "", d: "" }, ok: { n: "", d: "" } }, comment: "", checks: {} });
export const condSummary = (f, checklist) => { const total = (checklist || []).reduce((a, g) => a + (g.items || []).length, 0), done = Object.values(f.checks || {}).filter(Boolean).length;
  return "Fiche de conditionnement\nProjet : " + (f.proj || "PROJET") + " | Série : " + (f.serie || "—") + "\nDate : " + (f.date || "—") + " | Responsable : " + (f.resp || "—") + "\nContrôles validés : " + done + "/" + total; };
