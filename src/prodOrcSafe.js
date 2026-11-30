// v574 — garde-fous de la page « Production ORC » (kit React, ex-app « Checklist Montage » du responsable production, et ex-Production atelier).
// Ses données vivent dans la base du Cockpit, une collection Firestore par collection de l'app d'origine, préfixée orc_ (beta_orc_ en bêta),
// avec les MÊMES identifiants qu'à l'origine : un import relancé réécrit les mêmes documents, il ne crée jamais de doublon.
// Toute écriture de la page passe par safeOrc : collection connue, identifiant valide, données JSON pures, taille sous la limite Firestore.

// Collections de l'app d'origine (INV_COLLS de son « Inventaire des données » + machineModelFiles, lue par son code) ;
// qa* = Qualité fournisseur (hors v1) : importées et gardées telles quelles pour ne rien perdre.
export const ORC_COLLS = ["sessions", "photos", "stepModels", "stepModelChunks", "machineModelFiles", "machineModelFileChunks", "timeCorrections", "dashboard", "notifications",
  "andon", "stock", "machineFlow", "planning", "planConfig", "caisses", "manquants", "replacements", "qaDossiers", "qaPhotos", "qaAccess", "qaConfig",
  "qaPlanPages", "config"];
// lues en direct dès que la page est ouverte (petites) ; les autres (photos, modèles 3D, qualité) se lisent à la demande
export const ORC_LIVE = ["sessions", "timeCorrections", "dashboard", "notifications", "andon", "stock", "machineFlow", "planning", "planConfig", "caisses",
  "manquants", "replacements", "stepModels", "config"];
export const ORC_LABEL = { sessions: "Montages (sessions)", photos: "Photos", stepModels: "Modèles 3D (index)", stepModelChunks: "Modèles 3D (morceaux)",
  machineModelFiles: "Fichiers de modèles machine", machineModelFileChunks: "Fichiers de modèles machine (morceaux)", timeCorrections: "Corrections de temps", dashboard: "Tableau de bord", notifications: "Notifications",
  andon: "Andon", stock: "Stock", machineFlow: "Flux machines", planning: "Planning de production", planConfig: "Réglages du planning",
  caisses: "Caisses atelier", manquants: "Manquants", replacements: "Remplacements", qaDossiers: "Qualité : dossiers", qaPhotos: "Qualité : photos",
  qaAccess: "Qualité : lien contrôleur", qaConfig: "Qualité : réglages", qaPlanPages: "Qualité : plans", config: "Données de référence" };
export const ORC_MAX = 1000000; // octets JSON par document (Firestore : 1 Mio, marge pour les métadonnées)
export const orcCollName = (c, pfx = "") => pfx + "orc_" + c;
// identifiant Firestore : ni « / », ni « . » / « .. » seuls, ni __x__ réservé ; 700 caractères au plus
export const okOrcId = id => { const s = String(id); return s.length > 0 && s.length <= 700 && !s.includes("/") && s !== "." && s !== ".." && !/^__.*__$/.test(s); };

function depthOf(v, d = 0) { if (d > 20) return d; if (v && typeof v === "object") { let m = d; for (const x of Object.values(v)) { const k = depthOf(x, d + 1); if (k > m) m = k; } return m; } return d; }
export function safeOrc(c, id, data) {
  if (!ORC_COLLS.includes(c)) return { error: "Collection refusée : " + c };
  if (!okOrcId(id)) return { error: "Identifiant refusé : " + id };
  if (data === null) return { value: null };
  let json;
  try { json = JSON.stringify(data); } catch (e) { return { error: "Données non enregistrables (référence circulaire ?)" }; }
  if (json === undefined || json === "null") return { error: "Données vides" };
  if (json.length > ORC_MAX) return { error: "Document trop gros (" + Math.round(json.length / 1000) + " ko, 1 000 ko au plus)" };
  const value = JSON.parse(json);
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Un document doit être un objet" };
  if (depthOf(value) > 20) return { error: "Données trop imbriquées (20 niveaux au plus)" };
  return { value };
}

// v627 (signalé : « Nested arrays are not supported (found in document beta_orc_config/reference) ») : Firestore refuse un tableau
// dans un tableau (ex. START_COMPS de la référence). Un tel document est enregistré sous forme de texte { _json } et relu tel quel.
const nestedArr = v => (Array.isArray(v) ? v.some(x => Array.isArray(x) || nestedArr(x)) : v && typeof v === "object" ? Object.values(v).some(nestedArr) : false);
export const encOrc = v => (v && typeof v === "object" && nestedArr(v) ? { _json: JSON.stringify(v) } : v);
export const decOrc = d => { if (d && typeof d._json === "string") { try { return JSON.parse(d._json); } catch (e) { return d; } } return d; };

// ── Import de la sauvegarde JSON de l'app d'origine (« Inventaire des données » › « Sauvegarde complète »)
// Format : { project, exportedAt, withImages, collections: { [collection]: { [id]: document } } }
export function readOrcExport(text) {
  let j; try { j = JSON.parse(text); } catch (e) { return { error: "Fichier illisible : ce n'est pas un JSON" }; }
  if (!j || typeof j !== "object" || !j.collections || typeof j.collections !== "object") return { error: "Ce fichier n'est pas une sauvegarde de la Checklist Montage (pas de « collections »)" };
  if (j.withImages === false) return { error: "Sauvegarde sans images : prenez la « sauvegarde complète », sinon les photos seraient perdues" };
  return { exp: j };
}
// Aperçu : par collection, combien de documents sont nouveaux, identiques ou différents de ce qui est déjà dans le Cockpit ; rien n'est écrit.
// existing : { [collection]: { [id]: document } } (ce que le Cockpit a déjà). Les collections inconnues et les documents refusés sont listés.
export function planOrcImport(exp, existing = {}) {
  const rows = [], refused = [], unknown = [];
  Object.entries(exp.collections || {}).forEach(([c, docs]) => {
    if (!ORC_COLLS.includes(c)) { unknown.push(c); return; }
    const have = existing[c] || {}, r = { c, n: 0, add: 0, same: 0, change: 0, bytes: 0, write: [] };
    Object.entries(docs || {}).forEach(([id, d]) => {
      const s = safeOrc(c, id, d);
      if (s.error) { refused.push({ c, id, why: s.error }); return; }
      r.n++; r.bytes += JSON.stringify(s.value).length;
      if (!(id in have)) { r.add++; r.write.push([id, s.value]); }
      else if (JSON.stringify(have[id]) === JSON.stringify(s.value)) r.same++;
      else { r.change++; r.write.push([id, s.value]); }
    });
    rows.push(r);
  });
  rows.sort((a, b) => ORC_COLLS.indexOf(a.c) - ORC_COLLS.indexOf(b.c));
  return { rows, refused, unknown, total: rows.reduce((a, r) => a + r.n, 0), toWrite: rows.reduce((a, r) => a + r.write.length, 0) };
}
// Données de référence (étapes des gammes, nomenclatures, listes) extraites du code d'origine : un document config/reference
export function referenceDoc(ref) {
  const data = ref && ref.data; if (!data || !data.MODELS || !data.STEPS_180LTV3) return { error: "Fichier de référence incomplet (MODELS, STEPS_… attendus)" };
  return safeOrc("config", "reference", { ...data, extractedAt: ref.extractedAt || "", source: ref.source || "" });
}
