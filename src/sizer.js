// v835 (demandé : « rajouter le sizer à chaque PJ, les infos dans une page de design avec l'indice du sizer » ; maquette
// v835-passeport-sizer validée : « Go, code-la ») : lecture du sizer ENOGIA (.xlsm du dossier 041-Sizer) et comparaison avec la
// configuration machine. On ne lit que la feuille « Output Projet » (et la pompe recommandée de « Main Inlet ») : jamais les feuilles
// de prix ni commerciales. Les valeurs vont dans pass[PJ].sizer = { cur, hist } (passeport du PJ), jamais dans le dépôt.
import { compKey } from "./passportHome";

const nrm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const num = v => { if (typeof v === "number") return isFinite(v) ? v : null; const s = String(v == null ? "" : v).replace(/\s/g, "").replace(",", ".").replace(/[^0-9.+-eE]/g, ""); if (!s) return null; const n = Number(s); return isFinite(n) ? n : null; };
const pct = v => { const n = num(v); return n == null ? null : Math.abs(n) < 1 ? Math.round(n * 10000) / 100 : n; }; // 0,0702 (format %) ou « 7.02% »
const txt = v => String(v == null ? "" : v).trim();

// indice et référence du document, lus dans le nom du fichier : « PJ460-041-DC002-A-Sizer Projet.xlsm » → { ref: PJ460-041-DC002, idx: A }
export function sizerName(name) {
  const base = String(name || "").replace(/^.*[\\/]/, "").replace(/\.(xlsm|xlsx|xls)$/i, "");
  const m = /^(PJ[\w]*?-\d{3}-[A-Z]{2}\d{3})-([A-Z]{1,2})\b/i.exec(base);
  return m ? { ref: m[1].toUpperCase(), idx: m[2].toUpperCase(), file: base } : { ref: "", idx: "", file: base };
}

// cellule à droite d'un libellé : la ligne dont une case vaut le libellé, puis la case décalée de `off` colonnes
function finder(rows) {
  const R = (rows || []).map(r => (r || []).map(nrm));
  return (label, off = 1, from = 0) => { const L = nrm(label);
    for (let i = from; i < R.length; i++) { const j = R[i].findIndex(c => c === L || (L.length > 6 && c.startsWith(L))); if (j >= 0) return { i, j, v: (rows[i] || [])[j + off] }; }
    return null; };
}
const at = (rows, hit, off) => (hit ? (rows[hit.i] || [])[hit.j + off] : undefined);

// sheets = [{ name, rows: [[…]] }] (readRaiXlsx) → valeurs du sizer, ou { error }
export function readSizer(sheets, fileName = "") {
  const sh = n => (sheets || []).find(s => nrm(s.name) === nrm(n));
  const out = sh("Output Projet");
  if (!out) return { error: "Ce fichier n'a pas de feuille « Output Projet » : ce n'est pas un sizer ENOGIA" };
  const rows = out.rows || [], f = finder(rows), name = sizerName(fileName);
  const g = (label, off = 1) => { const h = f(label); return h ? at(rows, h, off) : undefined; };
  const loop = label => { const h = f(label); return h ? { tin: num(at(rows, h, 1)), tout: num(at(rows, h, 2)), q: num(at(rows, h, 3)), p: num(at(rows, h, 4)) } : null; };
  const hx = label => { const h = f(label); return h ? [num(at(rows, h, 1)), num(at(rows, h, 2))] : [null, null]; };
  const tin = hx("Inlet temperature (°C)"), tout = hx("Outlet temperature (°C)"), pr = hx("Pressure (Bar)"), fl = hx("Flowrate (kg/s)"), pw = hx("Power (kWth)");
  const units = num(g("ORC units :")), maxInj = num(g("Max amount of injectors")), openInj = num(g("Number of open injectors"));
  const per = label => { const h = f(label); return h ? num(at(rows, h, 6)) : null; }; // colonne « par ORC » (I quand le libellé est en C)
  const main = sh("Main Inlet"), pump = main ? (() => { const h = finder(main.rows)("Pump recommended"); return h ? txt(at(main.rows, h, 1)) : ""; })() : "";
  const v = {
    product: txt(g("Product type")), units, fluid: txt(g("Working fluid")), docId: txt(g("Document ID :")),
    hot: loop("Hot Loop"), cold: loop("Cold Loop"),
    evap: { tin: tin[0], tout: tout[0], p: pr[0], flow: fl[0], pw: pw[0] }, cond: { tin: tin[1], tout: tout[1], p: pr[1], flow: fl[1], pw: pw[1] },
    pumpDp: num(g("Pump Delta P")), pumpKw: num(g("Pump electrical power")), pumpKwOrc: per("Pump electrical power"), pumpFlow: num(g("Pump flowrate")), pump,
    pratio: num(g("Pratio")), section: num(g("Recommended section (mm²)")), sectionOrc: per("Recommended section (mm²)"),
    maxInj, openInj, plugs: maxInj != null && openInj != null ? Math.max(0, maxInj - openInj) : null,
    injector: txt(g("Recommended Injector")), wheel: txt(g("Recommended wheel")),
    gross: num(g("Sortie réel turbine")), grossPct: pct(g("Sortie réel turbine", 3)), internal: num(g("Consommation interne")),
    net: num(g("Puissance de sortie net")), netPct: pct(g("Puissance de sortie net", 3)), netOrc: per("Puissance de sortie net"),
  };
  if (v.net == null && v.gross == null && !v.product) return { error: "La feuille « Output Projet » est vide : enregistrez le sizer calculé puis réessayez" };
  return { ...name, v };
}

// le sizer en vigueur d'un PJ et ses indices précédents
export const sizerOf = (doc, pj) => { const S = (((doc && doc.pass) || {})[pj] || {}).sizer; return S && S.cur ? S : null; };

// ce qui change d'un indice à l'autre, en mots courts
const SZ_DIFF = [["net", "puissance nette", "kWe"], ["gross", "puissance brute", "kWe"], ["hot.tin", "entrée boucle chaude", "°C"], ["hot.tout", "sortie boucle chaude", "°C"],
  ["cold.tin", "entrée boucle froide", "°C"], ["hot.p", "chaleur entrante", "kWth"], ["product", "produit", ""], ["units", "nombre d'ORC", ""], ["wheel", "roue", ""], ["injector", "injecteur", ""], ["openInj", "injecteurs ouverts", ""], ["pump", "pompe", ""]];
const pick = (v, k) => k.split(".").reduce((o, p) => (o == null ? undefined : o[p]), v);
export const fmtN = (n, d = 1) => (n == null ? "—" : Number(n).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 }));
export function sizerChanges(prev, next) {
  if (!prev || !next) return [];
  return SZ_DIFF.map(([k, l, u]) => { const a = pick(prev, k), b = pick(next, k); if (a == null && b == null) return null;
    if (typeof a === "number" && typeof b === "number") { const dlt = Math.round((b - a) * 10) / 10; return dlt ? l + " " + (dlt > 0 ? "+" : "") + fmtN(dlt) + (u ? " " + u : "") : null; }
    return nrm(a) !== nrm(b) ? l + " : " + (txt(b) || "—") + " (était " + (txt(a) || "—") + ")" : null; }).filter(Boolean);
}

// nouvel état du passeport après l'import : l'indice en vigueur passe dans l'historique (sauf réimport du même indice)
export function putSizer(P0, read, { by = "", at = new Date().toISOString() } = {}) {
  const P = P0 || {}, S = P.sizer || {}, old = S.cur;
  const cur = { idx: read.idx || "", ref: read.ref || "", file: read.file || "", at, by, v: read.v };
  const hist = [...(S.hist || [])];
  if (old && !(old.idx === cur.idx && old.ref === cur.ref)) hist.unshift({ idx: old.idx, ref: old.ref, file: old.file, at: old.at, by: old.by, net: old.v ? old.v.net : null, changes: sizerChanges(old.v, cur.v) });
  return { ...P, sizer: { cur, hist: hist.slice(0, 20) } };
}

// éléments de la configuration machine que le sizer recommande (id d'élément → valeur)
export function sizerRecs(v) {
  if (!v) return {};
  const o = {}; if (v.wheel) o.roue = v.wheel; if (v.injector) o.injecteur = v.injector; if (v.plugs != null) o.bouchages = String(v.plugs); if (v.pump) o.pompeCycle = v.pump;
  return o;
}
// comparaison d'une recommandation avec le prévu : "same" / "diff" / "" (prévu vide)
export function sizerCmp(rec, need) {
  if (!txt(rec) || !txt(need)) return "";
  const a = compKey(rec), b = compKey(need);
  return a === b || (a.length > 3 && b.length > 3 && (a.includes(b) || b.includes(a))) ? "same" : "diff";
}
// écarts du sizer avec le prévu d'une machine : needOf(el) = valeur prévue
export function sizerGaps(v, needOf) {
  const R = sizerRecs(v);
  return Object.entries(R).map(([el, rec]) => ({ el, rec, need: needOf(el) || "", st: sizerCmp(rec, needOf(el)) })).filter(x => x.st === "diff");
}

// v836 (demandé : « le sizer, mettre l'import sous format pdf ») : le PDF du sizer, lu en lignes de texte (pdf.js, sizerPdf.js) :
// chaque ligne = libellé puis ses valeurs, dans l'ordre de la feuille « Output Projet » (vérifié sur les sizers de PJ460 et PJ424)
const numsOf = s => String(s || "").replace(/m3\/h|mm2|mm²|kg\/s|\(°c\)|\(kw\)|\(kwth\)|\(bar\)/gi, " ").split(/\s+/)
  .filter(t => /^-?\d+(?:[.,]\d+)?%?$/.test(t)).map(t => { const n = Number(t.replace("%", "").replace(",", ".")); return /%$/.test(t) ? { pct: n } : n; });
export function readSizerText(lines, fileName = "") {
  const L = (lines || []).map(l => String(l || "").trim()).filter(Boolean), N = L.map(nrm);
  const idx = label => { const k = nrm(label); return N.findIndex(n => n.startsWith(k)); };
  const after = (label, i) => { const k = nrm(label), raw = L[i]; let cut = 0, acc = ""; // texte de la ligne après le libellé
    for (const w of raw.split(/\s+/)) { if (nrm(acc).length >= k.length) break; acc += (acc ? " " : "") + w; cut += w.length + 1; } return raw.slice(cut); };
  const vals = label => { const i = idx(label); return i < 0 ? [] : numsOf(after(label, i)); };
  const plain = l => l.filter(x => typeof x === "number");
  const next1 = label => { const i = idx(label); if (i < 0 || i + 1 >= L.length) return null; const n = plain(numsOf(L[i + 1])); return n.length ? n[0] : null; };
  const word = (label, stop) => { const i = idx(label); if (i < 0) return ""; let s = after(label, i); if (stop) { const j = nrm(s).indexOf(nrm(stop)); if (j >= 0) s = s.split(new RegExp(stop.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))[0]; } s = s.trim(); return s === "0" ? "" : s; };
  if (idx("Product type") < 0 || idx("Puissance de sortie net") < 0) return { error: "Ce PDF n'est pas un sizer ENOGIA (pas de « Product type » ni de « Puissance de sortie net »)" };
  let name = sizerName(fileName); if (!name.ref) { const m = L.map(l => l.match(/PJ\w*-\d{3}-[A-Z]{2}\d{3}-[A-Z]{1,2}\b/i)).find(Boolean); if (m) name = { ...sizerName(m[0]), file: fileName }; } // le titre du PDF porte le nom du sizer
  const lp = label => { const v = plain(vals(label)); return v.length ? { tin: v[0] ?? null, tout: v[1] ?? null, q: v[2] ?? null, p: v[3] ?? null } : null; };
  const hx = label => { const v = plain(vals(label)); return [v[0] ?? null, v[1] ?? null]; };
  const tin = hx("Inlet temperature"), tout = hx("Outlet temperature"), pr = hx("Pressure (Bar)"), fl = hx("Flowrate (kg/s)"), pw = hx("Power (kWth)");
  const unitsM = (L[idx("Product type")] || "").match(/ORC units\s*:\s*(\d+)/i), units = unitsM ? +unitsM[1] : null;
  const sec = plain(vals("Recommended section")), maxInj = plain(vals("Max amount of injectors"))[0] ?? null, openInj = plain(vals("Number of open injectors"))[0] ?? null;
  const gV = vals("Sortie réel turbine"), nV = vals("Puissance de sortie net"), pctOf = a => { const p = a.find(x => x && typeof x === "object"); return p ? p.pct : null; };
  const one = units === 1, gross = plain(gV)[0] ?? null, net = plain(nV)[0] ?? null;
  const v = {
    product: word("Product type", "ORC units"), units, fluid: word("Working fluid", "Regen eff"), docId: "",
    hot: lp("Hot Loop"), cold: lp("Cold Loop"),
    evap: { tin: tin[0], tout: tout[0], p: pr[0], flow: fl[0], pw: pw[0] }, cond: { tin: tin[1], tout: tout[1], p: pr[1], flow: fl[1], pw: pw[1] },
    pumpDp: plain(vals("Pump Delta P"))[0] ?? null, pumpKw: plain(vals("Pump electrical power"))[0] ?? null, pumpKwOrc: one ? plain(vals("Pump electrical power"))[0] ?? null : next1("Pump electrical power"),
    pumpFlow: plain(vals("Pump flowrate"))[0] ?? null, pump: "",
    pratio: plain(vals("Pratio"))[0] ?? null, section: sec[0] ?? null, sectionOrc: sec[1] ?? sec[0] ?? null,
    maxInj, openInj, plugs: maxInj != null && openInj != null ? Math.max(0, maxInj - openInj) : null,
    injector: word("Recommended Injector"), wheel: word("Recommended wheel"),
    gross, grossPct: pctOf(gV), internal: plain(vals("Consommation interne"))[0] ?? null,
    net, netPct: pctOf(nV), netOrc: one ? net : next1("Puissance de sortie net"),
  };
  return { ...name, v };
}
