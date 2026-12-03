// v669 (demandé : « Pourquoi tu n'utilises pas ce fichier pour mettre à jour les roues et injecteurs des anciens projets ») :
// le « Tableau configuration machines » (Google Sheets, onglet Tableau : PJ, S/N, ACTUEL injecteur / bouchages / roue) se télécharge en CSV
// (Fichier › Télécharger › CSV) et se charge dans Besoins turbines › « Tableau des configurations ». Le site ne lit jamais Google (V413)
// et le fichier (vraies données) reste hors du dépôt. Chaque machine se valide par « Oui » (ou s'écarte par « Non ») : rien n'est écrit sans
// le propriétaire. Un « Oui » écrit dans la fiche projet ce que Besoins turbines prévoit (turbRoue, turbInj, turbInjB), lu partout par
// turbCfgOf (V667) ; seules les cases vides sont remplies, sauf « Remplacer ». Calculs purs, testés dans turbSheetImport.test.js.

// CSV (virgule ou point-virgule, guillemets doublés) → tableau de lignes
export function parseCsv(text) {
  const s = String(text || "").replace(/^﻿/, ""), first = s.split(/\r?\n/)[0] || "";
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const N = v => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
const K = v => N(v).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const normPj = v => { const m = /^\s*((?:PJ|SAV)\s*\d+)(?:\s*-\s*([A-Z0-9]+))?/i.exec(String(v || "")); return m ? m[1].replace(/\s+/g, "").toUpperCase() + (m[2] ? "-" + m[2].toUpperCase() : "") : ""; };
// « 5/11 », « 3/11s », « 14/22s » → { bouch: 5, holes: 11 } ; vide ou illisible → null
export const readPlugs = v => { const m = /^\s*(\d+)\s*\/\s*(\d+)/.exec(String(v || "")); return m ? { bouch: +m[1], holes: +m[2] } : null; };
// valeur vide ou qui n'est pas une référence (« Machine nue a date », « TBC with PM ») → ""
const refVal = v => { const s = N(v); return !s || /machine nue|tbc|^-+$|a definir|à définir/i.test(s) ? "" : s; };

// lignes du tableau → une entrée par machine (colonnes trouvées par leur titre, pas par leur place)
export function readCfgSheet(rows) {
  const L = Array.isArray(rows) ? rows : [];
  const hi = L.findIndex(r => (r || []).some(c => K(c) === "pj")); if (hi < 0) return [];
  const H = L[hi].map(K), col = f => H.findIndex(f);
  const cPj = H.indexOf("pj"), cNom = col(h => h === "nom pj"), cSn = col(h => h.startsWith("s/n")), cOrc = col(h => h === "orc");
  const cInj = col(h => h.startsWith("actuel") && h.includes("injecteur")), cB = col(h => h.startsWith("actuel") && h.includes("bouchage")), cR = col(h => h.startsWith("actuel") && h.includes("roue"));
  if (cInj < 0 && cR < 0) return [];
  const by = new Map();
  L.slice(hi + 1).forEach(r => {
    const pj = normPj(r[cPj]); if (!pj) return;
    const p = cB >= 0 ? readPlugs(r[cB]) : null;
    const it = { pj, nom: cNom >= 0 ? N(r[cNom]) : "", sn: cSn >= 0 ? N(r[cSn]) : "", orc: cOrc >= 0 ? N(r[cOrc]) : "",
      inj: cInj >= 0 ? refVal(r[cInj]) : "", bouch: p ? p.bouch : null, holes: p ? p.holes : null, roue: cR >= 0 ? refVal(r[cR]) : "" };
    if (!it.inj && !it.roue && it.bouch == null) return;
    by.set(pj, it);
  });
  return [...by.values()].sort((a, b) => a.pj.localeCompare(b.pj, "fr", { numeric: true }));
}

// la référence telle qu'écrite dans Production turbines (« min » → « Min »), sinon telle que dans le tableau
export const matchRef = (v, refs) => { const k = K(v); return (refs || []).find(r => K(r) === k) || N(v); };

// état d'une machine face au site : ce qui serait écrit, ce qui est déjà ainsi, les doutes
// ctx : { meta(pj) → fiche projet, row(pj) → ligne du planning, roues, injs (références de Production turbines), holes(ref) → nb d'ouvertures connu ou 0 }
export function cfgSheetState(it, ctx, replace = false) {
  const m = (ctx.meta && ctx.meta(it.pj)) || {}, row = ctx.row ? ctx.row(it.pj) : null;
  const want = { turbRoue: it.roue ? matchRef(it.roue, ctx.roues) : "", turbInj: it.inj ? matchRef(it.inj, ctx.injs) : "", turbInjB: it.bouch };
  const cur = { turbRoue: N(m.turbRoue), turbInj: N(m.turbInj), turbInjB: m.turbInjB == null || m.turbInjB === "" ? null : +m.turbInjB };
  const patch = {}, diff = [];
  Object.keys(want).forEach(k => {
    const w = want[k]; if (w == null || w === "") return;
    const c = cur[k], same = k === "turbInjB" ? c === w : K(c) === K(w);
    if (same) return;
    if (c == null || c === "") patch[k] = w;
    else { diff.push(k); if (replace) patch[k] = w; }
  });
  const why = [];
  if (!row) why.push(it.pj + " n'est pas dans le planning");
  if (want.turbRoue && ctx.roues && !ctx.roues.some(r => K(r) === K(want.turbRoue))) why.push("roue « " + want.turbRoue + " » absente de Production turbines");
  if (want.turbInj && ctx.injs && !ctx.injs.some(r => K(r) === K(want.turbInj))) why.push("injecteur « " + want.turbInj + " » absent de Production turbines");
  const known = want.turbInj && ctx.holes ? ctx.holes(want.turbInj) : 0;
  if (known && it.holes && known !== it.holes) why.push("le tableau dit " + it.holes + " ouvertures, Production turbines " + known);
  if (diff.length) why.push("déjà réglé autrement dans le site (" + diff.map(k => ({ turbRoue: "roue", turbInj: "injecteur", turbInjB: "bouchages" })[k]).join(", ") + ")");
  const st = Object.keys(patch).length ? "afaire" : diff.length ? "conflit" : "fait";
  return { ...it, want, cur, patch, st, why, doubt: why.length > 0 };
}
export const cfgSheetStates = (list, ctx, replace) => (list || []).map(it => cfgSheetState(it, ctx, replace));
