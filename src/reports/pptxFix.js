// v617 (demandé : « le rapport PowerPoint bug… fais un check global ») : pptxgenjs 3.12 écrit un <a:pPr> par morceau de texte
// dans un même paragraphe (et deux à la suite pour un morceau vide). Le format n'en permet qu'un, en tête : PowerPoint propose
// alors de « réparer » le fichier. On remet donc chaque paragraphe en règle avant le téléchargement (rapport CdP, CoTech).
const PPR = /<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g;

export function fixSlideXml(xml) {
  return String(xml).replace(/<a:p>([\s\S]*?)<\/a:p>/g, (all, body) => {
    const list = body.match(PPR) || [];
    if (!list.length || (list.length === 1 && body.startsWith(list[0]))) return all;
    return "<a:p>" + list[0] + body.replace(PPR, "") + "</a:p>";
  });
}

const PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

// Écrit le fichier, corrige chaque diapositive (JSZip est fourni par pptxgen.bundle.js), puis le télécharge.
export async function savePptx(pptx, fileName) {
  const Z = typeof window !== "undefined" && window.JSZip;
  if (!Z) return pptx.writeFile({ fileName });
  const zip = await Z.loadAsync(await pptx.write({ outputType: "arraybuffer" }));
  const parts = Object.keys(zip.files).filter(f => /^ppt\/(slides|slideLayouts|slideMasters|notesSlides)\/[^/]+\.xml$/.test(f));
  for (const f of parts) zip.file(f, fixSlideXml(await zip.file(f).async("string")));
  const blob = await zip.generateAsync({ type: "blob", mimeType: PPTX_MIME, compression: "DEFLATE" });
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return fileName;
}
