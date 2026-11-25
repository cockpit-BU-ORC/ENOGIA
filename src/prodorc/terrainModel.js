// v576 — Production ORC, lot 2 (Terrain) : logique pure reprise de l'app « Checklist Montage » (index.html d'origine : requêtes terrain
// 4104-4201, notifications 4203-4291, jours ouvrés 4779-4790, e-Andon 5943-6115, i40OnRequest / prélèvement du kit 6276-6291,
// mouvements de stock 6297, manquants composants 7094-7178, arrêts de production 7452-7484, remplacements 7588-7626, démarrage 8474).
// Les fonctions ne modifient rien : elles renvoient de nouveaux objets que la page enregistre. Fichier du kit : n'importe rien.
// (Nom « terrainModel » : sous Windows, terrain.js et Terrain.js seraient le même fichier.)
const iso = () => new Date().toISOString();
export const minsSince = t => t ? Math.max(0, Math.round((Date.now() - new Date(t)) / 60000)) : 0;
export const fmtMin = m => m >= 60 ? Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") : m + " min";
const lc = s => String(s || "").toLowerCase();

// ── Requêtes terrain : NC qualité / manque pièce
export const REQ_MAX_PHOTOS = 3;
export const ncTypesOf = ref => (ref && ref.NC_TYPES) || { assemblage: "Défaut d'assemblage", piece_nc: "Pièce non conforme", tolerance: "Hors tolérance", gamme: "Erreur de gamme / doc", autre: "Autre" };
export const stockCausesOf = ref => (ref && ref.STOCK_CAUSES) || { rupture: "Manque en stock", nomenclature: "Non-respect de la nomenclature" };
// draft : { kind: "nc" | "stock", type, cause, itemId, desc, by, ref, qty, bloquante, photos: [dataURL] } → { r } ou { error }
export function buildRequest(d, user) {
  const r = { id: "r" + Date.now().toString(36), kind: d.kind, itemId: d.itemId || "", desc: (d.desc || "").trim(), by: (d.by || "").trim(), date: iso(), status: "open", user: user || "" };
  if (d.kind === "nc") { if (!d.type) return { error: "Choisissez le type de non-conformité" }; if (!r.desc) return { error: "Décrivez la non-conformité" }; r.type = d.type; r.bloquante = !!d.bloquante; }
  else { if (!d.cause) return { error: "Choisissez la cause" }; r.ref = (d.ref || "").trim(); r.qty = (d.qty || "").trim(); if (!r.ref) return { error: "Indiquez la pièce manquante" }; r.cause = d.cause; }
  r.photos = (d.photos || []).map((_, i) => r.id + "_" + i); // photos rangées à part (orc_photos), sous ces identifiants
  return { r };
}
export function requestTitle(r, ref) { return r.kind === "nc" ? "NC — " + (ncTypesOf(ref)[r.type] || r.type) : (stockCausesOf(ref)[r.cause] || r.cause) + " — " + (r.ref || "") + (r.qty ? " ×" + r.qty : ""); }
export const sessionRequests = s => (s.steps || []).flatMap((st, si) => (st.requests || []).map(r => ({ ...r, si })));
// notification d'une requête (collection notifications, même forme que l'origine)
export function requestNotif(r, { session, step, si, modelName, to, ref }) {
  const sub = (step.items.find(i => i.id === r.itemId) || {}).label || "Étape entière";
  const title = r.kind === "nc" ? "⚠️ NC qualité — " + ncTypesOf(ref)[r.type] : "📦 " + stockCausesOf(ref)[r.cause] + " — " + r.ref + (r.qty ? " ×" + r.qty : "");
  const body = (modelName || "") + " " + (session.serie && session.serie !== "–" ? session.serie : "") + " · Étape " + (si + 1) + " " + step.name + " › " + sub + (r.desc ? " — " + r.desc : "");
  return { id: r.id, doc: { to: to || [], kind: r.kind, title, body, by: r.by || "", user: r.user || "", photos: (r.photos || []).length, sessionId: session.id, si, itemId: r.itemId || "", requestId: r.id, createdAt: r.date, readBy: [] } };
}
export const unreadFor = (list, me) => (list || []).filter(n => !(n.readBy || []).includes(lc(me)));

// ── Stock (ce que le terrain touche : manque pièce, kit au démarrage, sorties)
export function stockStatus(a) { if (a.qty == null) return "inv"; if (a.manque || a.qty <= 0) return "rupture"; if (a.commande) return "commande"; if (a.forceOrder) return "a_commander"; if (a.qty <= (a.seuil || 0)) return "a_commander"; return "ok"; }
// manque pièce « rupture » : l'article est marqué manquant (ou créé « à référencer »), et un andon orange est levé
export function stockOnRequest(stockList, r, session, si) {
  const key = lc(r.ref).trim();
  let a = stockList.find(x => lc(x.ref) === key || lc(x.designation) === key) || stockList.find(x => key && (lc(x.designation).includes(key) || (key.includes(lc(x.ref)) && x.ref)));
  const link = { reqId: r.id, sessionId: session.id, sn: session.serie, si, at: iso() };
  a = a ? { ...a, manque: true, commande: false, linked: [...(a.linked || []), link] }
    : { id: "st" + Date.now().toString(36), designation: r.ref, ref: r.ref, qty: 0, unit: "pcs", seuil: 1, parMachine: parseFloat(r.qty) || 0, emplacement: "", history: [], linked: [link], manque: true, aReferencer: true };
  return a;
}
// prélèvement du kit au démarrage d'un montage : chaque article « par machine » est décompté
export const kitDeduct = (stockList, s) => stockList.filter(a => a.parMachine > 0 && a.qty != null)
  .map(a => ({ ...a, qty: Math.max(0, a.qty - a.parMachine), history: [{ at: iso(), d: -a.parMachine, by: "Kit " + (s.serie || s.projet || "") }, ...(a.history || [])].slice(0, 30) }));
// mouvement (inv / in / out) ; un réapprovisionnement d'un article manquant résout les andons liés (resolve : identifiants)
export function stockMove(a0, mode, n, machine, who, andonList) {
  const a = { ...a0 }, before = a.qty == null ? 0 : a.qty, resolve = [];
  if (mode === "inv") a.qty = n; else if (mode === "in") a.qty = before + n; else a.qty = Math.max(0, before - n);
  const d = mode === "inv" ? n - before : (mode === "in" ? n : -Math.min(n, before));
  a.history = [{ at: iso(), mode, d, qty: a.qty, by: who || "", machine: machine || "" }, ...(a.history || [])].slice(0, 40);
  if (mode !== "out") { if (a.qty > (a.seuil || 0)) { a.commande = false; a.forceOrder = false; }
    if (a.manque && a.qty > 0) { a.manque = false; (a.linked || []).forEach(l => (andonList || []).filter(x => !x.resolvedAt && (x.reqId === l.reqId || (x.ref && x.ref === a.ref))).forEach(x => resolve.push(x.id))); a.linked = []; } }
  return { a, resolve };
}

// ── e-Andon : orange (besoin d'aide), rouge (arrêt) ; escalade sans prise en charge ; couleurs d'état d'une machine
export const andonCfg = ref => ({ L1: (ref && ref.ANDON_L1) || [], L2: (ref && ref.ANDON_L2) || [], delay: (ref && ref.ANDON_DELAY_MIN) || { red: 5, orange: 15 },
  reasons: (ref && ref.ANDON_REASONS) || { red: [], orange: [] }, txt: (ref && ref.ANDON_TXT) || {} });
export const openAndonFor = (list, sid) => (list || []).filter(a => String(a.sessionId) === String(sid) && !a.resolvedAt);
export function newAndon(color, reason, opts, { session, steps, si, modelName, user }) {
  return { id: "an" + Date.now().toString(36), color, reason, comment: opts.comment || "", sessionId: session.id, sn: session.serie && session.serie !== "–" ? session.serie : session.projet,
    model: modelName || "", si, stepName: (steps[si] || {}).name || "", by: (session.steps[si] && session.steps[si].stepOp) || session.op || "", user: user || "", createdAt: iso(),
    ackAt: null, ackBy: "", resolvedAt: null, resolvedBy: "", escalatedAt: null, auto: !!opts.auto, reqId: opts.reqId || "", ref: opts.ref || "" };
}
export function andonNotif(to, a, prefix) {
  return { id: (prefix || "a_") + a.id, doc: { to, kind: "andon", title: "🚨 " + (prefix ? "ESCALADE · " : "") + "Andon " + (a.color === "red" ? "ROUGE — arrêt" : "ORANGE — aide") + " · " + (a.sn || ""),
    body: (a.model || "") + " · " + (a.stepName || "") + " — " + a.reason + (a.comment ? " : " + a.comment : ""), by: a.by || "", user: a.user || "", photos: 0, sessionId: a.sessionId, si: a.si || 0, itemId: "", requestId: a.id, createdAt: iso(), readBy: [] } };
}
export const andonToEscalate = (list, delay) => (list || []).filter(a => !a.resolvedAt && !a.ackAt && !a.escalatedAt && delay[a.color] && minsSince(a.createdAt) >= delay[a.color]);
export const andonAckPatch = who => ({ ackAt: iso(), ackBy: who || "" });
export const andonResolvePatch = (a, who) => ({ resolvedAt: iso(), resolvedBy: who || "", ackAt: (a && a.ackAt) || iso(), ackBy: (a && a.ackBy) || who || "" });
export function andonColorFor(s, list) {
  const open = openAndonFor(list, s.id); if (open.some(a => a.color === "red")) return "red"; if (open.some(a => a.color === "orange")) return "orange";
  const running = (s.steps || []).some(st => (st.items || []).some(it => { const t = it.actionTimers && it.actionTimers.item; return t && t.started && !t.stopped && !t.paused; }));
  const waitVE = (s.steps || []).some(st => (st.items || []).some(it => it.opDone && !it.veDone));
  return running ? "green" : waitVE ? "blue" : "idle";
}
// réaction moyenne du jour (minutes entre l'alerte et la prise en charge)
export function andonReactToday(list) { const day = iso().slice(0, 10), L = (list || []).filter(a => String(a.createdAt).slice(0, 10) === day && a.ackAt);
  return L.length ? Math.round(L.reduce((s, a) => s + (new Date(a.ackAt) - new Date(a.createdAt)), 0) / L.length / 60000) : null; }

// ── Jours ouvrés (hors week-ends et jours fériés français) et heures d'atelier
const ferCache = {};
function easterSunday(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
  i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
function feries(y) { if (ferCache[y]) return ferCache[y]; const e = easterSunday(y), add = n => { const d = new Date(e); d.setDate(d.getDate() + n); return d; };
  const L = [[0, 1, "Jour de l’an"], [4, 1, "Fête du travail"], [4, 8, "Victoire 1945"], [6, 14, "Fête nationale"], [7, 15, "Assomption"], [10, 1, "Toussaint"], [10, 11, "Armistice"], [11, 25, "Noël"]].map(([m, d, n]) => [new Date(y, m, d), n]);
  L.push([add(1), "Lundi de Pâques"], [add(39), "Ascension"], [add(50), "Lundi de Pentecôte"]);
  const map = {}; L.forEach(([d, n]) => { map[d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate()] = n; }); return (ferCache[y] = map); }
export function ferieName(d) { d = new Date(d); return feries(d.getFullYear())[d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate()] || null; }
export function isWorkday(d) { d = new Date(d); const w = d.getDay(); return w !== 0 && w !== 6 && !ferieName(d); }
export function workDaysBetween(a, b) { a = new Date(a); b = new Date(b); if (!(b > a)) return 0; let n = 0; const cur = new Date(a); cur.setHours(0, 0, 0, 0);
  while (cur < b) { const next = new Date(cur); next.setDate(next.getDate() + 1); if (isWorkday(cur)) { const s = Math.max(cur, a), e = Math.min(next, b); n += Math.max(0, (e - s) / 86400000); } cur.setTime(next.getTime()); } return n; }
export const fmtWd = n => { const r = Math.round(n * 2) / 2; return (r % 1 ? r.toFixed(1).replace(".", ",") : r) + " j"; };
export const ATELIER_H = { debut: 7.5, fin: 16.5 };
export function workHoursBetween(a, b, H = ATELIER_H) { a = new Date(a); b = new Date(b); if (!(b > a)) return 0; let h = 0; const d = new Date(a); d.setHours(0, 0, 0, 0);
  while (d < b) { if (isWorkday(d)) { const s = new Date(d.getTime() + H.debut * 3600e3), e = new Date(d.getTime() + H.fin * 3600e3); const x = Math.max(s, a), y = Math.min(e, b); if (y > x) h += (y - x) / 3600e3; } d.setDate(d.getDate() + 1); }
  return h; }
export const fmtH = h => { const m = Math.round(h * 60); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); };

// ── Composants manquants : suivi daté et impact sur les délais
// composant → étape où il devient indispensable (repérée par son nom, pour toutes les gammes) ; motifs repris de MANQ_NEED (l. 7096)
export const MANQ_NEED = [["Turbines", /^turbine/i, "Étape Turbine A"], ["Volutes", /^cycle orc$/i, "Étape Cycle ORC"], ["Pompes", /^cycle orc$/i, "Étape Cycle ORC"], ["Armoire électrique", /assemblage [ée]lectrique/i, "Étape Assemblage électrique"]];
export const manqFromStart = (s, who) => (s.missingAtStart || []).map((c, i) => ({ id: "mq" + Date.now().toString(36) + i, sessionId: s.id, pj: s.projet || "", sn: s.serie || "", comp: c, declaredAt: iso(), receivedAt: null, source: "ouverture", by: who || "" }));
export const manqNew = (s, comp, at, who) => ({ id: "mq" + Date.now().toString(36), sessionId: s.id, pj: s.projet || "", sn: s.serie || "", comp, declaredAt: (at ? new Date(at) : new Date()).toISOString(), receivedAt: null, source: "manuel", by: who || "" });
// moment où la machine a réellement eu besoin du composant : 1re sous-étape commencée de l'étape concernée, ou fin des étapes d'avant
export function manqNeed(m, s, steps) {
  if (!s) return null; const rule = MANQ_NEED.find(r => r[0] === m.comp); if (!rule) return null;
  const si = steps.findIndex(st => rule[1].test(st.name || "")); if (si < 0) return null;
  const at = it => it.opAt || (it.actionTimers && it.actionTimers.item && it.actionTimers.item.started) || null;
  let first = null; (((s.steps || [])[si] || {}).items || []).forEach(it => { const a = at(it); if (a && (!first || a < first)) first = a; });
  let prevDone = null, allPrev = true;
  for (let i = 0; i < si; i++) for (const it of (((s.steps || [])[i] || {}).items || [])) { if (!it.opDone) allPrev = false; else { const a = it.opAt || null; if (a && (!prevDone || a > prevDone)) prevDone = a; } }
  let need = [first, allPrev && prevDone ? prevDone : null].filter(Boolean).sort()[0] || null; if (need && need < m.declaredAt) need = m.declaredAt;
  return { at: need, step: si + 1, stepName: steps[si].name };
}
export function manqCalc(m, s, steps) { const end = m.receivedAt ? new Date(m.receivedAt) : new Date(), n = manqNeed(m, s, steps);
  return { wait: workDaysBetween(new Date(m.declaredAt), end), block: n && n.at && new Date(n.at) < end ? workDaysBetween(new Date(n.at), end) : 0, need: n, open: !m.receivedAt }; }
export const manqLabelOf = comp => (MANQ_NEED.find(r => r[0] === comp) || [])[2] || "étape concernée";

// ── Arrêts de production (andon rouge) en heures d'atelier
export function arretList(andonList, sessionsById, modelNameOf, subsetIds) {
  return (andonList || []).filter(a => a.color === "red" && (!subsetIds || subsetIds.has(String(a.sessionId)))).map(a => { const s = sessionsById[String(a.sessionId)], end = a.resolvedAt ? new Date(a.resolvedAt) : new Date();
    return { a, pj: (s && s.projet && s.projet !== "–" ? s.projet : "") || a.sn || "", model: s ? modelNameOf(s) : "", h: workHoursBetween(a.createdAt, end), open: !a.resolvedAt, reason: String(a.reason || "Arrêt").replace(/^Arrêt\s*[:—-]?\s*/i, "") || "Arrêt", step: a.stepName || "" }; })
    .sort((x, y) => (y.open ? 1 : 0) - (x.open ? 1 : 0) || String(y.a.createdAt).localeCompare(String(x.a.createdAt)));
}

// ── Remplacements de fournitures / matière (surcoût non-qualité)
export const REPL_REASONS_DEFAULT = ["Pièce non conforme", "Casse / détérioration au montage", "Erreur de montage", "Modification technique", "Pièce perdue", "Autre"];
export const artPrice = a => { if (!a) return null; for (const k of ["prix", "pu", "prixUnitaire", "price", "cout", "coût"]) if (a[k] != null && !isNaN(parseFloat(String(a[k]).replace(",", ".")))) return parseFloat(String(a[k]).replace(",", ".")); return null; };
export const artLabel = a => (a.ref ? a.ref + " – " : "") + a.designation;
// f : { sessionId, session, stepName, text, art, qty, unit, reason, comment, user } → { r } ou { error }
export function buildReplacement(f) {
  const q = +f.qty || 0, p = f.unit === "" || f.unit == null ? NaN : +f.unit;
  if (!(f.text || "").trim()) return { error: "Indiquez l’article remplacé" }; if (!(q > 0)) return { error: "Quantité invalide" };
  if (isNaN(p)) return { error: "Indiquez le prix unitaire" }; if (!f.reason) return { error: "Choisissez un motif" };
  const s = f.session, a = f.art;
  return { r: { id: "rp" + Date.now().toString(36), sessionId: f.sessionId, pj: s ? ((s.projet && s.projet !== "–" ? s.projet : "") || s.serie || "") : "", model: s ? s.modelId : "", stepName: f.stepName || "",
    artId: a ? a.id : null, ref: a ? a.ref || "" : "", designation: a ? a.designation : f.text.trim(), qty: q, unit: p, total: Math.round(q * p * 100) / 100, reason: f.reason, comment: (f.comment || "").trim(), by: f.user || "", at: iso() } };
}
