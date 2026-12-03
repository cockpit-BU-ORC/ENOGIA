// v676 (demandé : « pour le choix des pompes cycle voici le document qui permet d'avoir toutes les possibilités : rajoute-les automatiquement
// dans les passeports en proposition ») : récapitulatif du BE « BE003-DC004 Récapitulatif sélection pompes cycle » (feuille Détail).
//   · Le fichier reste au BE : il entre par Passeport ORC › Réglages (aperçu, puis « Oui ») dans machines.pumpCycle — jamais dans le dépôt (public).
//   · On ne garde que gamme, température (LT / MT), pression (BP / HP), delta de bascule, point de fonctionnement, pompe, référence, quantité :
//     jamais les prix.
//   · Propositions d'une machine = lignes de sa taille (10, 20, 40, 100, 180) et de sa température si la gamme la dit (LT / MT).
// Partie pure (testée dans pumpCycle.test.js).

const nrm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const cell = v => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
export const PUMP_IDS = new Set(["pompe", "pompeCycle"]); // composant de la fiche de lancement de fab, élément de la configuration machine

// colonnes reconnues par leur en-tête
const COLS = [["size", /gamme orc/], ["temp", /gamme temperature/], ["pres", /gamme pression/], ["switch", /bascule/], ["point", /evaporation|debit/],
  ["desc", /description pompe/], ["ref", /reference pompe/], ["qty", /quantite par orc/]];

// feuilles (lignes de cellules) → { list, sheet } ; null si aucune feuille n'a les en-têtes du récapitulatif
export function readPumpRows(sheets) {
  for (const sh of sheets || []) {
    const rows = sh.rows || [];
    const hi = rows.findIndex(r => r && r.some(c => /description pompe/.test(nrm(c))) && r.some(c => /gamme orc/.test(nrm(c))));
    if (hi < 0) continue;
    const at = {}; rows[hi].forEach((c, j) => { const k = COLS.find(([, re]) => re.test(nrm(c))); if (k && at[k[0]] == null) at[k[0]] = j; });
    if (at.size == null || at.desc == null) continue;
    const list = []; let last = null;
    rows.slice(hi + 1).forEach(r => {
      if (!r) return; const g = k => (at[k] == null ? "" : cell(r[at[k]]));
      const size = (g("size").match(/^\d+$/) || [""])[0], temp = g("temp").toUpperCase(), pres = g("pres").toUpperCase();
      if (!size || !/^(LT|MT)$/.test(temp) || !/^(BP|HP)$/.test(pres)) return;
      // cases fusionnées du tableau : bascule et point de fonctionnement valent pour la ligne suivante de la même gamme
      const same = last && last.size === size && last.temp === temp;
      const sw = g("switch") || (same ? last.switch : ""), pt = g("point") || (same && g("desc") === last.desc ? last.point : "");
      const row = { size, temp, pres, switch: sw === "-" ? "" : sw, point: pt, desc: g("desc"), ref: g("ref").replace(/\.0$/, ""), qty: Math.max(1, Math.round(Number(g("qty")) || 1)) };
      last = row; if (row.desc) list.push(row);
    });
    return { list, sheet: sh.name || "" };
  }
  return null;
}

// gamme d'une machine (« 180LTV3 », « 40 LT », « ENO-100MTV3 ») → taille et température
export function gammeParts(gamme) {
  const s = String(gamme || "").toUpperCase().replace(/^ENO-?/, ""), m = s.match(/(\d+)\s*(LT|MT)?/);
  return { size: m ? String(Number(m[1])) : "", temp: m && m[2] ? m[2] : "" };
}
export const pumpValue = p => (p.qty > 1 ? p.qty + " × " : "") + p.desc;
export const pumpListOf = doc => ((doc && doc.pumpCycle && Array.isArray(doc.pumpCycle.list)) ? doc.pumpCycle.list : []);

// propositions pour une machine : [{ v (valeur à enregistrer), d (pourquoi) }], une par pompe (BP puis HP), sans doublon
export function pumpProposals(doc, gamme) {
  const { size, temp } = gammeParts(gamme); if (!size) return [];
  const out = new Map();
  pumpListOf(doc).filter(p => p.size === size && (!temp || p.temp === temp)).sort((a, b) => a.temp.localeCompare(b.temp) || a.pres.localeCompare(b.pres)).forEach(p => {
    const v = pumpValue(p), d = [p.size + " " + p.temp + " " + p.pres, p.point, p.switch && "bascule " + p.switch, p.ref && "réf. " + p.ref].filter(Boolean).join(" · ");
    if (out.has(v)) out.get(v).d += " ; " + p.temp + " " + p.pres; else out.set(v, { v, d });
  });
  return [...out.values()];
}
