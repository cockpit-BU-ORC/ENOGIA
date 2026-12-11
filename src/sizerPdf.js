// v836 (demandé : « le sizer, mettre l'import sous format pdf ») : lecture du PDF du sizer dans le navigateur avec pdf.js, servi par le site
// (public/vendor/pdfjs-6.5.438, copie du paquet officiel pdfjs-dist, V691 : jamais de CDN), chargé seulement à l'import.
// On ne garde que le texte de la première page, ligne par ligne (readSizerText dans sizer.js) ; le fichier n'est pas gardé.
const BASE = process.env.PUBLIC_URL + "/vendor/pdfjs-6.5.438/";
let lib = null;
async function pdfjs() {
  if (lib) return lib;
  const m = await import(/* webpackIgnore: true */ BASE + "pdf.min.mjs");
  m.GlobalWorkerOptions.workerSrc = BASE + "pdf.worker.min.mjs";
  lib = m; return m;
}
// lignes de texte d'une page : morceaux réunis tant qu'ils restent à la même hauteur
export function linesOf(items) {
  const lines = []; let cur = [], y = null;
  (items || []).forEach(it => { if (!it || typeof it.str !== "string") return; const iy = Math.round(((it.transform || [])[5]) || 0);
    if (y != null && Math.abs(iy - y) > 2 && cur.length) { lines.push(cur.join(" ")); cur = []; }
    if (it.str.trim()) cur.push(it.str.trim()); y = iy;
    if (it.hasEOL) { if (cur.length) lines.push(cur.join(" ")); cur = []; y = null; } });
  if (cur.length) lines.push(cur.join(" "));
  return lines;
}
export async function readPdfLines(file) {
  const m = await pdfjs(), data = new Uint8Array(await file.arrayBuffer());
  const doc = await m.getDocument({ data, isEvalSupported: false, enableXfa: false }).promise; // pas d'évaluation de code venu du fichier
  try { const page = await doc.getPage(1), tc = await page.getTextContent(); return linesOf(tc.items); }
  finally { doc.destroy(); }
}
