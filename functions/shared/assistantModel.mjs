// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v832 (maquette maquettes-design/v832-assistant-documents.html, « Go, on code l'assistant documentaire ») : Demander au Cockpit.
// Logique pure, partagée avec la fonction serveur assistantCockpit (copie dans functions/shared par scripts/sync-functions.js) :
// aucune API du navigateur. Les documents déposés par les admins restent dans Firebase (Storage + planning/assistant) et chez
// Anthropic (Files API) ; jamais dans le dépôt. Aucun texte à ajouter par document : l'assistant lit les fichiers tels quels
// (PDF lus aussi comme images, pour les plans) et recoupe les documents.
// Droits : la page « assistant » de Personnes et accès (Lecture = poser des questions, Admin = gérer les documents) ;
// chaque document a ses lecteurs (vide = tous ceux qui ont la page, sinon une liste de rôles).
import { mcpUser } from "./mcpCockpit.mjs";

export const ASSIST_PAGE = "assistant";
export const ASSIST_MODEL = "claude-opus-5-5";
export const NOT_FOUND = "[introuvable]";
export const MAX_FILE = 20 * 1024 * 1024; // 20 Mo par fichier (le fichier passe par la fonction serveur)
export const MAX_PAGES = 550; // pages lues par question (l'API en accepte 600)
export const MAX_Q = 2000;
export const ASSIST_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
};
export const extOf = name => { const m = String(name || "").toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ""; };
export const isAssistFile = name => !!ASSIST_TYPES[extOf(name)];
// un texte (Word, Excel, texte) compte pour une page tous les 3 000 caractères
export const textPages = text => Math.max(1, Math.ceil(String(text || "").length / 3000));

// la personne qui demande : rôle et niveau de la page « assistant » (planning/access), comme les règles Firestore
export function assistUser({ email, profiles, access }) {
  const u = mcpUser({ email, profiles, access }), lv = u.lv(ASSIST_PAGE);
  return { ...u, ask: !u.removed && (u.owner || ["r", "w", "a"].includes(lv)), manage: !u.removed && (u.owner || lv === "a") };
}
export const docReadable = (d, user) => !!d && !!user && (user.manage || !(d.readers || []).length || (d.readers || []).includes(user.role));
// documents lus pour cette personne : prêts, autorisés, dans un ordre fixe (le cache de la requête en dépend)
export const docsFor = (docs, user) => Object.entries(docs || {}).map(([id, d]) => ({ ...d, id }))
  .filter(d => d.state === "ok" && d.fileId && docReadable(d, user)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
export const pagesOf = list => (list || []).reduce((s, d) => s + (+d.pages || 1), 0);
export const docList = docs => Object.entries(docs || {}).map(([id, d]) => ({ ...d, id })).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));

export const ASSIST_SYSTEM = [
  "Tu es l'assistant documentaire du Cockpit BU ORC d'ENOGIA, qui fabrique des machines ORC (cycle organique de Rankine, fluide R1233zd).",
  "Tu réponds aux questions des équipes (atelier, tests, chefs de projet, SAV, bureau d'études) uniquement à partir des documents fournis : P&ID, schémas électriques, plans, manuels, checklists, tables Modbus, définitions des défauts, etc.",
  "Règles :",
  "- Appuie chaque affirmation sur les documents et recoupe-les : un même repère apparaît souvent dans plusieurs documents (P&ID, schéma électrique, table des défauts, checklist). Un repère s'écrit avec ou sans « ENO- », avec ou sans tiret (TT03, TT-03A, ENO-TT-03A) : c'est le même élément ; s'il existe en A et B (une par turbine), dis-le.",
  "- Lis les plans comme des dessins : la position d'un élément se déduit du schéma (ligne, équipements voisins, case du cartouche, page).",
  "- Une table lue en texte peut avoir ses colonnes décalées : vérifie sur l'image de la page ou dans un autre document avant d'attribuer une description à un repère.",
  "- Si deux documents se contredisent, dis-le et cite les deux.",
  "- Si l'information n'est dans aucun document, commence ta réponse par " + NOT_FOUND + " puis dis en une phrase ce qui manque. N'invente rien ; n'ajoute pas de connaissances générales sans dire qu'elles ne viennent pas des documents.",
  "- Réponds en français, en texte simple sans Markdown (pas de **, de # ni de tableaux), en phrases courtes ; paragraphes séparés par une ligne vide ; une liste avec des tirets « - » si besoin.",
  "- Commence par la réponse directe en une ou deux phrases, puis les détails utiles (où, comment, valeurs, seuils). Pas de formule de politesse, pas de question en retour.",
].join("\n");

const clip = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
// page_location : end_page_number est exclusif
export const pageWord = (a, b) => (!a ? "" : b && b - 1 > a ? "p. " + a + "–" + (b - 1) : "p. " + a);

// réponse de l'API (blocs de texte avec citations) → morceaux de texte numérotés + sources (une par document et page)
export function answerOf(content, docs) {
  const sources = [], seen = new Map(), parts = [];
  (content || []).forEach(b => {
    if (!b || b.type !== "text") return;
    const cites = [];
    (b.citations || []).forEach(c => {
      const d = (docs || [])[c.document_index]; if (!d) return;
      const where = c.type === "page_location" ? pageWord(c.start_page_number, c.end_page_number) : "";
      const k = d.id + "|" + where; let s = seen.get(k);
      if (!s) { s = { n: sources.length + 1, id: d.id, title: d.name || c.document_title || "Document", where, quotes: [] }; seen.set(k, s); sources.push(s); }
      const q = clip(c.cited_text, 600); if (q && !s.quotes.includes(q) && s.quotes.length < 3) s.quotes.push(q);
      if (!cites.includes(s.n)) cites.push(s.n);
    });
    parts.push({ text: String(b.text || ""), cites });
  });
  const all = parts.map(p => p.text).join("");
  const found = !all.trimStart().startsWith(NOT_FOUND);
  if (!found) { const i = parts.findIndex(p => p.text.includes(NOT_FOUND)); if (i >= 0) parts[i] = { ...parts[i], text: parts[i].text.replace(NOT_FOUND, "").replace(/^\s+/, "") }; }
  while (parts.length && !parts[0].text.trim() && !parts[0].cites.length) parts.shift();
  return { parts, sources, found };
}

// morceaux → paragraphes (séparés par une ligne vide), chaque paragraphe gardant ses renvois aux sources
export function paragraphsOf(parts) {
  const out = [[]];
  (parts || []).forEach(p => {
    const chunks = String(p.text || "").split(/\n\s*\n/);
    chunks.forEach((t, i) => {
      if (i > 0) out.push([]);
      const last = i === chunks.length - 1;
      if (t || (last && p.cites.length)) out[out.length - 1].push({ text: t, cites: last ? p.cites : [] });
    });
  });
  return out.filter(par => par.some(x => x.text.trim() || x.cites.length));
}

export const readersWord = (readers, roles) => {
  const R = readers || []; if (!R.length) return "Tout le monde";
  const name = id => ((roles || []).find(r => r[0] === id) || [id, id])[1];
  return R.map(name).join(", ");
};
export const sizeWord = n => (!(n > 0) ? "—" : n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " ko" : (n / 1024 / 1024).toFixed(1).replace(".", ",") + " Mo");
