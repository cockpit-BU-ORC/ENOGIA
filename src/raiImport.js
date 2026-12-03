// v663 (demandé : « j'ai des RAI sous format Excel et je souhaite qu'on prenne les données et qu'on les importe automatiquement dans les RAI
// du passeport avec les photos ») : lecture d'un fichier « PJxxx-741-RA001 » (modèle Excel du rapport d'acceptation interne) vers la RAI.
//   · N° de série → Identification (S/N, OK / NOK) ; Documentation et Dossier qualité → reçu / manquant + emplacement ;
//     Inspection visuelle → constat + commentaire ; Plan d'actions → actions (bloquante, pôle, dates) ; Information → configuration, référence.
//   · Une image posée sur la ligne d'un point devient la photo de ce point (ref = id du point, étape « rai »). Les bandeaux et logos du modèle
//     (en tête de feuille) ne correspondent à aucun point : ils sont ignorés.
//   · Les signatures ne sont jamais reprises (une signature = le compte de celui qui signe, V568), ni les noms du fichier.
// Partie pure (testée) : readRaiSheets(feuilles) → { info, items, actions, unmatched, photos } ; applyRaiImport(R, imp, { by, overwrite }).
// La lecture du fichier (ExcelJS, chargé à la demande) est dans readRaiXlsx.
import { raiSections, setRow, splitNameSn } from "./rai";
import { RAI_POLES, poleName } from "./raiPoles";

const STOP = new Set(["de", "du", "des", "la", "le", "les", "l", "d", "et", "a", "au", "aux", "en", "pour", "sur"]);
export const nrm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const toks = s => nrm(s).split(" ").filter(w => w && !STOP.has(w)).map(w => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
const cellS = v => (v == null ? "" : v instanceof Date ? v.toISOString() : String(v)).replace(/\s+/g, " ").trim();
// date Excel (numéro de série ou date) → AAAA-MM-JJ
export function xlDate(v) {
  if (v == null || v === "") return "";
  if (v instanceof Date) return isNaN(v) ? "" : v.toISOString().slice(0, 10);
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); if (m) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  const n = +s; if (n > 20000 && n < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5).toISOString().slice(0, 10);
  return "";
}
export function okOf(v) {
  const s = nrm(v).replace(/ /g, "");
  return s === "ok" || s === "conforme" || s === "oui" ? "OK" : s === "nok" || s === "nonconforme" || s === "non" ? "NOK" : s === "so" || s === "na" || s === "sansobjet" ? "SO" : "";
}
// score : part des mots du point de la RAI retrouvés dans la ligne Excel (et inversement, pour départager)
function score(label, text) {
  const a = toks(label), b = new Set(toks(text)); if (!a.length || !b.size) return 0;
  const hit = a.filter(w => b.has(w)).length; return hit / a.length + hit / b.size / 10;
}
const GROUPS = { skid: "Skid", bypass: "Bypass", electricite: "Électricité", tuyauterie: "Tuyauterie", auxiliaire: "Auxiliaires", auxiliaires: "Auxiliaires" };
const SHEETS = { "n serie": "comps", "no serie": "comps", "numero serie": "comps", documentation: "docs", "dossier qualite": "qual", "inspection visuelle": "visu", "plan actions": "actions", "plan action": "actions", information: "info", informations: "info" };
const kindOf = name => { const k = nrm(name).replace(/\b(de|d)\b/g, " ").replace(/\s+/g, " ").trim(); return SHEETS[k] || ""; };
const col = (row, L) => cellS((row || [])[L.charCodeAt(0) - 65]);

// sheets : [{ name, rows: [[valeur par colonne, A = 0]] (index = n° de ligne Excel - 1) }] ; images : [{ sheet, row (0 = ligne 1), idx }]
export function readRaiSheets(sheets, gamme, images = []) {
  const SECS = raiSections(gamme), used = new Set(), items = [], unmatched = [], actions = [], photos = [], info = {}, rowRef = {};
  const pick = (secId, group, text) => {
    const sec = SECS.find(s => s.id === secId); if (!sec) return null;
    const cand = sec.groups.filter(([g]) => !group || !g || g === group).flatMap(([g, L]) => L.map(x => ({ ...x, group: g }))).filter(x => !used.has(x.id));
    let best = null, bs = 0;
    cand.forEach(x => { const lab = secId === "docs" || secId === "qual" ? String(x.label).split(" · ").slice(-1)[0] : x.label, s = score(lab, text); if (s > bs) { bs = s; best = x; } });
    return bs >= 0.6 ? best : group ? pick(secId, "", text) : null; // v664 : un point rangé ailleurs dans le fichier (« Traits de serrage » sous SKID)
  };
  (sheets || []).forEach(sh => {
    const kind = kindOf(sh.name), rows = sh.rows || []; if (!kind) return;
    if (kind === "info") {
      rows.forEach((r, i) => { const b = nrm(col(r, "B")), n = rows[i + 1];
        if (b === "date" && n) { info.date = xlDate((n || [])[1]); info.pj = col(n, "C"); info.client = col(n, "E"); info.gamme = col(n, "G"); }
        if (b.startsWith("configur") && n) { info.config = col(n, "B"); info.sn = col(n, "C"); } });
      return;
    }
    if (kind === "actions") {
      let on = false; // les actions commencent sous l'en-tête « Actions »
      rows.forEach(r => { const t = col(r, "B"); if (!on) { on = nrm(t) === "actions"; return; } if (!t) return;
        const p = col(r, "D"), P = poleName(p.toUpperCase()), pole = RAI_POLES.find(x => nrm(x) === nrm(P) || nrm(x).split(" ").includes(nrm(P))) || (p ? "AUTRE" : "");
        if (/^(ras|neant|aucune?( action)?|n a)$/.test(nrm(t))) return; // v664 : « RAS » n'est pas une action
        actions.push({ t, bloq: /^oui/i.test(col(r, "C")), pole, at: xlDate((r || [])[4]), done: xlDate((r || [])[5]) }); });
      return;
    }
    let group = "", started = false;
    rows.forEach((r, i) => {
      const b = col(r, "B"), c = col(r, "C"), d = col(r, "D"), h = col(r, "H");
      if (!started) { if (/^(validation)$/i.test(h) || /^(composant|categorie|designation)$/i.test(nrm(b))) started = true; return; }
      if (!b && !c) return;
      const gk = nrm(b); if (GROUPS[gk] && !c && !h) { group = GROUPS[gk]; return; }
      const text = kind === "docs" || kind === "qual" ? c || b : kind === "visu" ? b + " " + c : b;
      const x = pick(kind, kind === "comps" || kind === "visu" ? group : "", text);
      const where = sh.name + " · ligne " + (i + 1);
      if (!x) { unmatched.push({ where, text: [b, c].filter(Boolean).join(" · ") }); return; }
      used.add(x.id); rowRef[sh.name + ":" + i] = x;
      const na = /^n\/?a$/i.test(d), patch = {}, ok = okOf(h); if (ok) patch.ok = ok === "NOK" && na && kind === "visu" ? "SO" : ok; // v664 : NOK + « N/A » = sans objet
      if (kind === "comps") { const x2 = splitNameSn(c.replace(/\/\/\s*S\s*\/?\s*N\s*:?\s*$/i, "")); if (x2.sn) patch.sn = x2.sn; if (x2.nm) patch.nm = x2.nm; } // v672 : désignation et S/N séparés
      if ((kind === "docs" || kind === "qual") && d && !/^n\/?a$/i.test(d)) patch.loc = d;
      if (kind === "visu" && d && !na) patch.c = d;
      items.push({ id: x.id, label: x.label, sec: kind, group: x.group, where, text, patch });
    });
  });
  (images || []).forEach(im => { const x = rowRef[im.sheet + ":" + im.row]; if (x) photos.push({ idx: im.idx, ref: x.id, shot: (x.id.startsWith("c-") ? "Plaque · " : "") + x.label }); });
  return { info, items, actions, unmatched, photos };
}

// fusion dans la RAI : par défaut, seulement ce qui est vide (overwrite = remplace aussi ce qui est déjà saisi) ; actions déjà présentes (même texte) ignorées
export function applyRaiImport(R, imp, { by = "", overwrite = false, ref = "", at = new Date().toISOString() } = {}) {
  let next = { ...(R || {}) }, n = 0, nAct = 0;
  (imp.items || []).forEach(it => {
    const cur = ((next.rows || {})[it.id]) || {}, patch = {};
    Object.entries(it.patch).forEach(([k, v]) => { if (v && (overwrite || !cur[k]) && cur[k] !== v) patch[k] = v; });
    if (Object.keys(patch).length) { next = setRow(next, it.id, patch, by, at); n += Object.keys(patch).length; }
  });
  const have = new Set(((next.actions) || []).map(a => nrm(a.t)));
  (imp.actions || []).forEach(a => { if (have.has(nrm(a.t))) return; have.add(nrm(a.t));
    const L = next.actions || [], id = "a" + (L.reduce((m, x) => Math.max(m, +String(x.id).slice(1) || 0), 0) + 1);
    next = { ...next, actions: [...L, { id, t: a.t, bloq: !!a.bloq, pole: a.pole || "", at: a.at || at, by, done: a.done || "", nc: "" }] }; nAct++; });
  const info = imp.info || {};
  if (info.config && (overwrite || !next.config)) next.config = info.config;
  if (ref && (overwrite || !next.ref)) next.ref = ref;
  if (info.date && !next.created) next.created = info.date;
  return { next: { ...next, at }, fields: n, actions: nAct };
}
// référence du document d'après le nom du fichier (« PJ456-741-RA001-A-Rapport… » → « PJ456-741-RA001-A »)
export const refOfFile = name => { const m = /^(PJ[\w-]*?-RA\d+-[A-Z])\b/i.exec(String(name || "")); return m ? m[1] : ""; };
// même projet ? (PJ456 et PJ456-2 : même numéro avant le tiret)
export const samePj = (a, b) => !!a && !!b && nrm(String(a).split("-")[0]) === nrm(String(b).split("-")[0]);

// Lecture du fichier dans le navigateur : feuilles en valeurs simples + images ancrées (ExcelJS chargé à la demande)
export async function readRaiXlsx(file, loadExcel) {
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const val = v => (v == null ? "" : typeof v === "object" && !(v instanceof Date) ? (v.richText ? v.richText.map(t => t.text).join("") : v.text != null ? v.text : v.result != null ? v.result : "") : v);
  const sheets = [], images = [], media = [];
  wb.worksheets.forEach(ws => {
    const rows = []; ws.eachRow({ includeEmpty: false }, (row, i) => { const a = []; row.eachCell({ includeEmpty: false }, (c, j) => { a[j - 1] = val(c.value); }); rows[i - 1] = a; });
    sheets.push({ name: ws.name, rows });
    (ws.getImages ? ws.getImages() : []).forEach(im => { const m = wb.getImage(im.imageId); if (!m || !m.buffer || !im.range || !im.range.tl) return;
      const idx = media.length; media.push({ buffer: m.buffer, ext: m.extension || "png" }); images.push({ sheet: ws.name, row: Math.round(im.range.tl.nativeRow != null ? im.range.tl.nativeRow : im.range.tl.row || 0), idx }); });
  });
  return { sheets, images, media };
}
