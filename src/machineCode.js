// v768 : code machine (demandé : « dans le lancement de FAB on doit avoir le code de la machine suivant les choix qu'on a pris », « que je
// peux modifier à la main »). Une lettre par choix, dans l'ordre de la table des codes ENOGIA : LT180-3-I-S-B-E-X-X.
// Gamme → plage, puissance, version ; configuration machine → variateur, PLC ; fiche de lancement de fab → fluide, normes, vannes, machine spéciale.
// Un choix vide s'écrit « ? » ; un code écrit à la main (L.code = { v, by, at }) l'emporte, l'écart avec le calcul reste signalé.
const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export const INVERTERS = [["I", "Inovance", ["inovance"]], ["Y", "Yaskawa", ["yaskawa"]], ["K", "KEB", ["keb"]], ["M", "Mavel", ["mavel"]],
  ["O", "Injection sur résistances de freinage", ["resistance", "freinage"]], ["E", "Emotron", ["emotron"]]];
export const PLCS = [["A", "3G Europe (750-8207)", ["8207", "3g"]], ["B", "4G Europe (750-8217/025-000)", ["025-000", "4g europe"]],
  ["C", "4G Global (750-8217/625-000)", ["625-000", "global"]], ["D", "4G Asie / Corée du Sud / HK", ["asie", "asia", "coree", "hk"]], ["E", "PLC spécial", ["special"]]];
export const FLUIDS = [["T", "TMC-1230", ["tmc"]], ["S", "Solstice R1233zd", ["solstice", "1233"]]];
export const NORMS = [["E", "CE (Europe)", ["ce", "europ"]], ["J", "Japon", ["japon", "japan"]], ["U", "US / Canada", ["us", "can", "americ"]], ["M", "Marine", ["marine"]]];
export const VALVES = [["X", "Skid standard", ["standard"]], ["O", "By-pass boucle chaude", ["by-pass", "bypass"]]];
export const SPECIALS = [["X", "Standard", ["standard", "terrestre"]], ["G", "Géothermie", ["geoth"]], ["M", "Maritime", ["marit"]]];
export const optsOf = list => list.map(x => x[1]);

const pick = (list, v) => {
  const n = norm(v); if (!n) return null;
  const exact = list.find(x => norm(x[1]) === n); if (exact) return exact;
  return list.find(x => x[2].some(k => k.length <= 3 ? n.split(/[^a-z0-9]+/).includes(k) : n.includes(k))) || null;
};
export function gammeParts(gamme) {
  const m = String(gamme || "").toUpperCase().replace(/\s+/g, "").match(/(\d+)(LT|MT)(?:V(\d))?/);
  return m ? { range: m[2], power: m[1], ver: m[3] || "1" } : null;
}

// get(id) = valeur lue (fiche d'abord, puis configuration machine) ; renvoie les lettres, le code calculé, le code retenu et l'écart
export function machineCode({ gamme, get, manual }) {
  const g = gammeParts(gamme), val = id => (get ? get(id) : "") || "";
  const one = (k, label, list, id, src, alt) => { const v = val(id) || (alt ? val(alt) : ""); const p = pick(list, v); return { k, label, code: p ? p[0] : "", txt: p ? p[1] : v || "", src, id }; };
  const parts = [
    { k: "range", label: "Plage", code: g ? g.range : "", txt: g ? (g.range === "LT" ? "Low Temperature ORC" : "Medium Temperature ORC") : "", src: "gamme du PJ", id: "gamme" },
    { k: "power", label: "Puissance", code: g ? g.power : "", txt: g ? g.power + " kW max" : "", src: "gamme du PJ", id: "gamme" },
    { k: "ver", label: "Version", code: g ? g.ver : "", txt: g ? "Version V" + g.ver : "", src: "gamme du PJ", id: "gamme" },
    one("inv", "Variateur", INVERTERS, "elecPuissance", "configuration machine · marque élec. de puissance"),
    one("fluid", "Fluide", FLUIDS, "fluide", "fiche · fluide"),
    one("plc", "PLC", PLCS, "plc", "configuration machine · PLC"),
    one("norm", "Normes", NORMS, "normes", "fiche · normes"),
    one("valves", "Vannes boucle chaude", VALVES, "vannesBC", "fiche · vannes boucle chaude"),
    one("special", "Machine spéciale", SPECIALS, "special", "fiche · machine spéciale (sinon application)", "application"),
  ];
  const c = p => p.code || "?";
  const calc = c(parts[0]) + c(parts[1]) + "-" + parts.slice(2).map(c).join("-");
  const missing = parts.filter(p => !p.code);
  const m = manual && String(manual.v || "").trim();
  const diff = m ? diffParts(m, calc, parts) : [];
  return { parts, calc, missing, code: m || calc, manual: m ? manual : null, diff };
}
// libellés des choix où le code à la main diffère du calcul
export function diffParts(man, calc, parts) {
  const a = String(man).toUpperCase().split("-"), b = String(calc).toUpperCase().split("-");
  if (a.length !== b.length) return man.toUpperCase() === calc.toUpperCase() ? [] : ["forme du code"];
  const labels = ["plage ou puissance", ...parts.slice(2).map(p => (p.label === "PLC" ? p.label : p.label.toLowerCase()))];
  return a.map((x, i) => (x !== b[i] && b[i] !== "?" ? labels[i] : null)).filter(Boolean);
}
