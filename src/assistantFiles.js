// v832 : un fichier déposé dans Demander au Cockpit → { name, data (base64), text } pour la fonction serveur.
// PDF : envoyé tel quel (Claude le lit en texte et en images, plans compris). Word et Excel : le texte est tiré ici, dans le navigateur,
// avec SheetJS servi par le site (public/vendor) ; le fichier d'origine est gardé pour « Ouvrir le document ».
import { extOf, MAX_FILE } from "./assistantModel";

let xlsxP = null;
const loadXlsx = () => (window.XLSX ? Promise.resolve(window.XLSX) : (xlsxP = xlsxP || new Promise((ok, ko) => {
  const s = document.createElement("script"); s.src = process.env.PUBLIC_URL + "/vendor/xlsx-0.20.3.full.min.js";
  s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxP = null; ko(new Error("Lecteur Excel indisponible")); }; document.head.appendChild(s);
})));
const ENT = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const unXml = s => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => (e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()]));
// texte d'un document Word (word/document.xml) : un paragraphe par ligne, tabulations gardées, cellules de tableau séparées
export const docxText = xml => unXml(String(xml || "").replace(/<w:tab\/>/g, "\t").replace(/<\/w:tc>/g, " | ").replace(/<\/w:p>/g, "\n").replace(/<w:br[^>]*\/>/g, "\n").replace(/<[^>]+>/g, ""))
  .split("\n").map(l => l.replace(/[ \t]+$/g, "")).filter((l, i, a) => l || (a[i - 1] && a[i - 1].trim())).join("\n").trim();

const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

export async function readAssistFile(file) {
  const ext = extOf(file.name);
  if (file.size > MAX_FILE) throw new Error(file.name + " : trop lourd (20 Mo au plus)");
  const buf = await file.arrayBuffer();
  let text = "";
  if (ext === "docx" || ext === "xlsx") {
    const X = await loadXlsx();
    if (ext === "docx") {
      const z = X.CFB.read(new Uint8Array(buf), { type: "array" }), e = X.CFB.find(z, "word/document.xml");
      if (!e) throw new Error(file.name + " : document Word illisible");
      text = docxText(new TextDecoder("utf-8").decode(e.content));
    } else {
      const wb = X.read(buf, { type: "array" });
      text = wb.SheetNames.map(n => "## Feuille « " + n + " »\n" + X.utils.sheet_to_csv(wb.Sheets[n], { FS: " ; ", blankrows: false })).join("\n\n");
    }
    if (!text.trim()) throw new Error(file.name + " : aucun texte lisible");
  }
  return { name: file.name, data: b64(buf), text };
}
