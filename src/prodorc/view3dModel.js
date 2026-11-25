// v583 — Production ORC, lot 5b : 3D des étapes (viewer THREE.JS de l'app « Checklist Montage », index.html l. 2415-3635), partie logique.
// Lecture des fichiers OBJ (objets nommés, numéros de pièce), couleurs de base par type de fichier (turbines, boucle chaude, cycle ORC,
// cycle Lub), pièce(s) de la prochaine sous-étape non validée en rouge, flèches de sens du flux sur le cycle ORC, règles du cycle Lub,
// enregistrement des fichiers en morceaux versionnés (orc_stepModels / orc_stepModelChunks pour un montage, orc_machineModelFiles /
// orc_machineModelFileChunks pour toute une gamme). Les listes de pièces viennent de la référence. Le rendu WebGL est un service du Cockpit.
export const HI = { color: 0xe05555, emissive: 0x6b0000, specular: 0xff4444, shininess: 80 }; // pièce suivante (rouge de l'origine)
export const ARROW = { color: 0xe05555, emissive: 0x6b0000, specular: 0xff4444, shininess: 80 };
const COL = ref => ({ dark: (ref && ref.PART_COLOR_DARKGRAY) ?? 0x4d4d4d, beige: (ref && ref.PART_COLOR_BEIGE) ?? 0xd9c7a3, black: (ref && ref.PART_COLOR_BLACK) ?? 0x1a1a1a, light: (ref && ref.PART_COLOR_LIGHTGRAY) ?? 0xb0b0b0 });
const L = (ref, k) => (ref && Array.isArray(ref[k]) ? ref[k] : []);

// ── Lecture d'un OBJ : sommets globaux, objets « o » / « g », faces triangulées (quadrangles coupés en deux)
export function parseObj(text) {
  const verts = [], uvs = [], normals = [], objects = []; let cur = null;
  String(text || "").split("\n").forEach(line => { const p = line.trim().split(/\s+/);
    if (p[0] === "v") verts.push(parseFloat(p[1]), parseFloat(p[2]), parseFloat(p[3]));
    else if (p[0] === "vt") uvs.push(parseFloat(p[1]), parseFloat(p[2]));
    else if (p[0] === "vn") normals.push(parseFloat(p[1]), parseFloat(p[2]), parseFloat(p[3]));
    else if (p[0] === "o" || p[0] === "g") { cur = { name: p.slice(1).join(" "), faces: [] }; objects.push(cur); }
    else if (p[0] === "f") { if (!cur) { cur = { name: "__default__", faces: [] }; objects.push(cur); } cur.faces.push(p.slice(1)); } });
  const out = [];
  objects.forEach(o => { const pos = [], nm = [], uv = [], vidx = [];
    o.faces.forEach(fv => { (fv.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]).forEach(tri => {
      if (tri.some(i => !fv[i] || isNaN(verts[(parseInt(fv[i].split("/")[0], 10) - 1) * 3]))) return;
      tri.forEach(i => { const q = fv[i].split("/"), vi = (parseInt(q[0], 10) - 1) * 3; vidx.push(vi); pos.push(verts[vi], verts[vi + 1], verts[vi + 2]);
        if (q[2] && normals.length) { const ni = (parseInt(q[2], 10) - 1) * 3; nm.push(normals[ni], normals[ni + 1], normals[ni + 2]); }
        if (q[1] && uvs.length) { const ui = (parseInt(q[1], 10) - 1) * 2; uv.push(uvs[ui], uvs[ui + 1]); } }); }); });
    if (!pos.length) return; const m = o.name.match(/\.(\d+)$/);
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
    out.push({ name: o.name, part: m ? m[1] : null, pos, nm: nm.length === pos.length ? nm : null, uv: uv.length ? uv : null, vidx, min: mn, max: mx, diag: Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) }); });
  return { objects: out, empty: !verts.length || !out.length };
}
// normales lissées avec angle de coupure (surfaces courbes lisses, arêtes vives gardées) — modèle du cycle Lub, qui n'a pas de normales
export function smoothNormalsCrease(pos, vidx, creaseDeg) {
  const nF = vidx.length / 3, fn = new Float32Array(nF * 3), fa = new Float32Array(nF * 3);
  for (let f = 0; f < nF; f++) { const a = f * 9, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; fa[f * 3] = nx; fa[f * 3 + 1] = ny; fa[f * 3 + 2] = nz; const l = Math.hypot(nx, ny, nz) || 1; fn[f * 3] = nx / l; fn[f * 3 + 1] = ny / l; fn[f * 3 + 2] = nz / l; }
  const byV = new Map(); for (let c = 0; c < vidx.length; c++) { const v = vidx[c]; let a = byV.get(v); if (!a) { a = []; byV.set(v, a); } a.push(Math.floor(c / 3)); }
  const cosT = Math.cos(creaseDeg * Math.PI / 180), out = new Array(vidx.length * 3);
  for (let c = 0; c < vidx.length; c++) { const f = Math.floor(c / 3); let sx = 0, sy = 0, sz = 0;
    for (const g of byV.get(vidx[c])) if (fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2] >= cosT) { sx += fa[g * 3]; sy += fa[g * 3 + 1]; sz += fa[g * 3 + 2]; }
    const l = Math.hypot(sx, sy, sz) || 1; out[c * 3] = sx / l; out[c * 3 + 1] = sy / l; out[c * 3 + 2] = sz / l; }
  return out;
}

// ── Type de fichier (d'après son nom, comme l'origine) et réglages d'affichage
export function fileKind(name) { const n = String(name || "").toLowerCase();
  const lub = n.includes("cycle_lub") || n.includes("cyc_lub") || n.includes("cyclelub"), boucle = n.includes("bouclechaude") || n.includes("bouche_chaude") || n.includes("hotloop");
  return { lub, boucle, orc: !lub && (n.includes("orc") || n.includes("etape")), exploded: n.includes("eclat") || n.includes("éclat") || n.includes("explod") }; }
// distance de caméra au chargement (× la plus grande dimension) ; les pièces 5xxx d'un cycle ORC (éclatées au loin) ne comptent pas
export const zoomK = k => k.lub ? 1.45 : k.exploded ? 0.7 : (k.boucle || k.orc) ? 1.25 : 1.8;
export const farPart = (k, part) => !!(k.orc && part && parseInt(part, 10) >= 5000);

// ── Cycle Lub : objets nommés « <ensemble>__<pièce> »
const lubGroup = n => String(n).split("__")[0];
const lubPart = n => { const s = String(n).split("__"); return s.length > 1 ? s.slice(1).join("__") : s[0]; };
const lubFlex = n => { const m = lubGroup(n).match(/Flexible(\d+)/); return m ? parseInt(m[1], 10) : null; };
const lubHose = n => lubFlex(n) !== null && /Flexible/.test(lubPart(n));
export const LUB_RULES = {
  retour: n => { const k = lubFlex(n); return (k === 11 || k === 12) && lubHose(n); },
  depart: n => /Vanne_FF_1_2NPT/.test(lubPart(n)),
  vidange: n => lubGroup(n) === "Te_vanne_purge" && /BE009-913-002|BE009-912-002|BE009-916-008/.test(lubPart(n)),
  pompe: n => /PumpLub/.test(lubPart(n)),
  filtre: n => { const k = lubFlex(n); return (k !== null && k >= 1 && k <= 4 && lubHose(n)) || /FiltreLub/.test(lubPart(n)); },
  capteur: n => { const k = lubFlex(n); return (k !== null && k >= 5 && k <= 11 && lubHose(n)) || (lubGroup(n) === "Manometre" && /Capillaire|Vanne_MM_1_4SAE_Lub|Psi_1_4SAE/.test(lubPart(n))); },
  clarinette: n => { const k = lubFlex(n), p = lubPart(n); return /TubeClarinetLub/.test(p) || (k !== null && k >= 7 && k <= 11 && (lubHose(n) || /DM_/.test(p))) || (lubGroup(n) === "FIXE" && /DM_1_2NPT-3_8SAE/.test(p)); },
};
function lubColor(ref, name) { const C = COL(ref), p = lubPart(name); if (lubHose(name)) return C.light; if (/Vis_H|Rondelle|Ecrou/i.test(p)) return C.black;
  if (/PumpLub|SupportPompeLub|FiltreLub|Collier|Capillaire|Psi_|Vanne|Te_MMM|Raccord_FF|Bouchon_F|SupportRobinetLube/i.test(p) || lubGroup(name) === "Te_vanne_purge") return C.dark; return C.light; }
// couleur de base d'une pièce
export function baseColor(ref, k, o) { const C = COL(ref), num = o.part, diag = o.diag, small = (ref && ref.SMALL_PART_DIAG_THRESHOLD) || 60;
  if (k.lub) return lubColor(ref, o.name);
  if (k.boucle) { if (num === null) return C.dark; if (L(ref, "PARTS_BLACK_BOUCLECHAUDE").includes(num)) return C.black; if (L(ref, "PARTS_GRAY_BOUCLECHAUDE").includes(num)) return C.light; if (L(ref, "PARTS_DARKGRAY_BOUCLECHAUDE").includes(num)) return C.dark; return C.light; }
  if (k.orc) { if (num === null) return C.light; if (L(ref, "PARTS_DARKGRAY_ORC").includes(num)) return C.dark; if (diag != null && diag < small) return C.black; return C.light; }
  if (L(ref, "PARTS_DARKGRAY").includes(num)) return C.dark; if (L(ref, "PARTS_BEIGE_TURBINE").includes(num)) return C.beige; if (L(ref, "PARTS_BLACK").includes(num)) return C.black;
  if (diag != null && diag < small) return C.black; return C.light; }

// ── Pièce suivante : 1re sous-étape non validée OP de l'étape
const STEPS_3D = ["turbineA", "tA_mtv3", "turbineB", "tB_mtv3", "boucleChd", "boucleChd_mtv3", "boucleChd_40", "cycleORC", "cycleORC_100", "cycleORC_40", "cycleORC_mtv3", "instrORC", "instrORC_100", "instrORC_40", "instrORC_mtv3"];
export const isPartsStep = step => !!step && STEPS_3D.includes(step.id);
export const isLubStep = step => !!step && (step.id === "cycleLub" || step.id === "cycleLub_mtv3");
export const nextOpen = (step, ss) => { const items = (step && step.items) || []; for (let i = 0; i < items.length; i++) if (!(((ss && ss.items) || [])[i] || {}).opDone) return items[i]; return null; };
// { label, test(objet) } ou null : ce qui passe en rouge pour la sous-étape à faire
export function highlightFor(ref, step, ss, fileName) { const k = fileKind(fileName), it = nextOpen(step, ss); if (!it) return null;
  if (k.lub) { if (!isLubStep(step)) return null; const rule = LUB_RULES[((ref && ref.LUB_ITEM_RULE) || {})[it.id]]; return rule ? { label: it.label, test: o => rule(o.name) } : null; }
  if (!isPartsStep(step)) return null; const parts = ((ref && ref.TURBINE_A_STEP_PARTS) || {})[it.id] || []; return parts.length ? { label: it.label, test: o => !!o.part && parts.includes(o.part) } : null; }
// flèches de sens du flux (cycle ORC), dans l'axe des tuyaux : [x, y, z, dx, dy, dz, longueur]
export function arrowsFor(step, ss, fileName) { const k = fileKind(fileName), it = nextOpen(step, ss); if (!k.orc || !it || !isPartsStep(step)) return [];
  const id = it.id;
  if (["orc2", "orc100_2", "orc40_2", "mtvorc2"].includes(id)) return [[128, -80, 1132, 1, 0, 0, 220]]; // pompe ORC
  if (["orc5", "orc100_5", "mtvorc5"].includes(id)) return [[-592, 60, -420, 0, 0, 1, 220]]; // filtre
  if (["orc6", "orc100_6", "orc100_7", "mtvorc6"].includes(id)) return [[508, 60, 680, 1, 0, 0, 220]]; // clapet
  if (id === "orc40_5") return [[-592, 60, -420, 0, 0, 1, 200], [508, 60, 680, 1, 0, 0, 200]]; // ENO 40 : filtre + clapet
  return []; }

// ── Enregistrement en morceaux versionnés : les morceaux d'une nouvelle version sont écrits d'abord, le manifeste ne pointe vers elle
// qu'ensuite (un rechargement pendant l'envoi relit l'ancienne version complète, jamais un mélange)
export const CHUNK = 700000, MAX_CHUNKS = 12;
export const STORES = { session: ["stepModels", "stepModelChunks"], machine: ["machineModelFiles", "machineModelFileChunks"] };
export function chunksOf(text) { const n = Math.ceil(String(text).length / CHUNK); if (n > MAX_CHUNKS) return null; const out = []; for (let i = 0; i < n; i++) out.push(text.slice(i * CHUNK, (i + 1) * CHUNK)); return out; }
export async function saveModel(orcApi, kind, baseId, meta, text) { const [mc, cc] = STORES[kind], parts = chunksOf(text); if (!parts) return { error: "Fichier trop volumineux (8 Mo au plus)" };
  const version = Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  for (let i = 0; i < parts.length; i++) if (!(await orcApi.put(cc, baseId + "_v" + version + "_" + i, { text: parts[i] }))) return { error: "Morceau " + (i + 1) + " non enregistré" };
  if (!(await orcApi.put(mc, baseId, { ...meta, totalChunks: parts.length, version, updated: new Date().toISOString() }))) return { error: "Manifeste non enregistré" };
  return { ok: true, version }; }
export async function fetchModel(orcApi, kind, baseId) { const [mc, cc] = STORES[kind], m = await orcApi.get(mc, baseId); if (!m || !m.totalChunks) return null;
  const pre = m.version ? baseId + "_v" + m.version : baseId, texts = await Promise.all(Array.from({ length: m.totalChunks }, (_, i) => orcApi.get(cc, pre + "_" + i).then(d => (d && typeof d.text === "string" ? d.text : null))));
  if (texts.some(t => t === null)) return null; // morceau manquant : on n'affiche pas un fichier incomplet
  return { name: m.name, ext: m.ext || "obj", text: texts.join("") }; }
export const sessionKey = (sid, si) => sid + "_" + si, machineKey = (modelId, si) => modelId + "_" + si;
