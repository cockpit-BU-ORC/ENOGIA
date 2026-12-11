// v831 : lecture d'une liste collée « PJ · client · N° de série » (Machines ORC › S/N et états, Passeport ORC › Configurations).
// Sorti de Series.js pour être testé. Le code PJ est lu en début de ligne ; le N° de série est la colonne qui ressemble à un numéro
// à tirets (« ORC-1233-20-362 », « 2023-002-10 »), même si d'autres colonnes suivent (année, gamme, « Y » du fichier Suivi numéros
// de série) ; à défaut, la colonne de droite d'un tableau si elle porte des chiffres (« 24017 »).
export const looksSerie = s => /\d/.test(s) && /^[A-Z0-9]+(-[A-Z0-9]+)+$/i.test(s);
export function parseSerieList(text) {
  const out = [];
  String(text || "").replace(/\r/g, "").split("\n").forEach((raw, i) => {
    const line = raw.trim(); if (!line) return;
    const delim = /[\t|;]/.test(line);
    const cols = delim ? line.split(/[\t|;]/).map(x => x.trim()) : line.split(/\s+/);
    const code = cols[0];
    if (!/^(PJ|SAV)\s*\d/i.test(code)) return; // en-tête ou ligne sans code PJ
    let sn = "", at = -1;
    if (delim) { for (let k = 1; k < cols.length; k++) if (looksSerie(cols[k])) { sn = cols[k]; at = k; break; } }
    if (!sn && delim && cols.length >= 3) { const l = cols[cols.length - 1]; if (l && /\d/.test(l) && !/\s/.test(l)) { sn = l; at = cols.length - 1; } }
    if (!sn && !delim) for (let k = cols.length - 1; k >= 1; k--) if (looksSerie(cols[k])) { sn = cols[k]; at = k; break; }
    const client = delim ? cols.slice(1, at > 0 ? at : cols.length - 1).filter(Boolean).join(" ") : cols.length > 2 ? cols.slice(1, -1).filter(Boolean).join(" ") : (cols[1] || "");
    out.push({ line: i + 1, code: code.trim(), client, sn });
  });
  return out;
}
