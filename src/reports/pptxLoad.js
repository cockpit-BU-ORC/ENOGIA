// v591 : chargement à la demande de pptxgenjs (repris de CdpReport.js) — rapport CdP et slides du CoTech.
// La bibliothèque est embarquée avec le site (public/vendor/pptxgen.bundle.js, même origine) ; repli sur cdnjs si le fichier local manque.
const PPT_SOURCES = [process.env.PUBLIC_URL + "/vendor/pptxgen.bundle.js", "https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js"];
let loading = null;
function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = src;
    s.onload = () => window.PptxGenJS ? ok(window.PptxGenJS) : ko(new Error("pptxgenjs introuvable"));
    s.onerror = () => { s.remove(); ko(new Error("chargement impossible : " + src)); };
    document.head.appendChild(s);
  });
}
export function loadPptx() {
  if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  if (!loading) loading = PPT_SOURCES.reduce((p, src) => p.catch(() => loadScript(src)), Promise.reject(new Error("start")))
    .catch(() => { loading = null; throw new Error("Bibliothèque PowerPoint introuvable : vérifiez que le dossier vendor/ a bien été déployé avec le site."); });
  return loading;
}

