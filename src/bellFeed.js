// v365 (maquette maquettes-design/v364-cloche.html, piste B « fil par jour, actions au survol » choisie) : contenu du pop-up de la cloche.
// Chaque ligne (mention, affectation aux tests, projet modifié, vidéo) peut être marquée :
//   · « Vu »       → la ligne sort du fil (section « Vues », gardée 30 jours) ;
//     v442 (demandé : « quand j'ai vu une notification elle doit disparaître ») : plus de « Traité » à part, « Vu » suffit —
//     les anciennes marques « seen » et « done » se lisent toutes les deux comme vues ;
//   · « Plus tard »→ la ligne disparaît jusqu'au lendemain 8 h, puis revient.
// Une mention garde ses marques sur le commentaire (seen / resolved, visibles de tous, comme en V271) ; une réaction de la personne citée
// vaut « Traité » (règle V319). « Plus tard » et les marques des autres lignes sont propres au poste : localStorage enogia_bell_<adresse>
// = { [clé]: { s: "seen" | "done" | "later", at, until? } }.
import { mentionsOf, isSeenFor, isResolvedFor, reactedBy } from "./mentions";

const lc = s => String(s || "").trim().toLowerCase();
const KEEP_DONE_MS = 30 * 86400000;

// lendemain à 8 h (heure locale)
export function laterUntil(now = new Date()) { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); return d.toISOString(); }

export function dayLabel(at, now = new Date()) {
  const d = new Date(at); if (isNaN(d)) return "Plus ancien";
  const a = new Date(now); a.setHours(0, 0, 0, 0); const b = new Date(d); b.setHours(0, 0, 0, 0);
  const n = Math.round((a - b) / 86400000);
  if (n <= 0) return "Aujourd'hui"; if (n === 1) return "Hier"; if (n < 7) return "Cette semaine";
  return "Plus ancien";
}

// état d'une ligne : "new" | "later" | "done" (vue)
function stateOf(local, key, now) {
  const x = local && local[key]; if (!x) return null;
  if (x.s === "later") return x.until && new Date(x.until) > now ? "later" : null;
  return x.s === "seen" || x.s === "done" ? "done" : null;
}

export function buildFeed({ comments, me, canSeePrivate, assignments, pjChanges, video, local = {}, now = new Date() }) {
  const items = [], email = lc(me);
  if (email) Object.entries(comments || {}).forEach(([pj, list]) => (list || []).forEach((c, idx) => {
    if (!c || !mentionsOf(c).includes(email) || (c.private && !canSeePrivate)) return;
    const key = "m:" + pj + ":" + idx + ":" + (c.date || "");
    const done = isResolvedFor(c, email) || reactedBy(c, email) || isSeenFor(c, email);
    const lat = stateOf(local, key, now) === "later";
    const s = done ? "done" : lat ? "later" : "new";
    const doneAt = done ? (((c.resolved || []).find(x => lc(x.email) === email) || (c.seen || []).find(x => lc(x.email) === email) || {}).at || c.date) : null;
    items.push({ key, kind: "mention", pj, idx, c, at: c.date, doneAt, s });
  }));
  (assignments || []).forEach(a => { const key = "a:" + a.pj + ":" + (a.at || ""); items.push({ key, kind: "assign", pj: a.pj, a, at: a.at, s: stateOf(local, key, now) || "new" }); });
  (pjChanges || []).forEach(c => { const key = "c:" + c.pj + ":" + (c.at || ""); items.push({ key, kind: "change", pj: c.pj, ch: c, at: c.at, s: stateOf(local, key, now) || "new" }); });
  if (video) { const key = "v:" + (video.id || video.url || "video"); items.push({ key, kind: "video", video, at: video.at || now.toISOString(), s: stateOf(local, key, now) || "new" }); }
  items.forEach(x => { if (x.s === "done" && x.kind !== "mention") x.doneAt = (local[x.key] && local[x.key].at) || x.at; });
  const byDate = (p, q) => new Date(q.at || 0) - new Date(p.at || 0);
  const feed = items.filter(x => x.s === "new").sort(byDate);
  const later = items.filter(x => x.s === "later").sort(byDate);
  const done = items.filter(x => x.s === "done" && !(now - new Date(x.doneAt || now) >= KEEP_DONE_MS)).sort(byDate);
  // pastille rouge : ce qui attend une action (mentions, affectations) et n'a été ni vu, ni reporté, ni traité ; le reste est de l'information
  const red = feed.filter(x => x.s === "new" && (x.kind === "mention" || x.kind === "assign")).length;
  const info = feed.filter(x => x.s === "new" && (x.kind === "change")).length;
  return { feed, later, done, red, info };
}

// nouvelles marques locales (sans toucher aux autres) ; s = null efface la marque
export function markLocal(local, key, s, now = new Date()) {
  const n = { ...(local || {}) };
  if (!s) delete n[key]; else n[key] = s === "later" ? { s, at: now.toISOString(), until: laterUntil(now) } : { s, at: now.toISOString() };
  // ménage : marques de plus de 60 jours, reports échus
  Object.keys(n).forEach(k => { const x = n[k]; if (!x || (x.s === "later" && x.until && new Date(x.until) <= now) || (x.at && now - new Date(x.at) > 60 * 86400000)) delete n[k]; });
  return n;
}

// v380 (demandé : « dans les notifications, je ne peux pas supprimer les infos ni les marquer vues ») : les « Demandes à valider » (S/N,
// PO en retard, besoins turbine, demandes SAV…) ont aussi Vu / Masquer / Plus tard, gardés sur ce poste. La clé suit le contenu de la
// demande : si la liste change (un nouveau PO en retard, une nouvelle réponse), la demande revient d'elle-même.
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
// v479 (demandé : « j'ai vu la notif, elle ne doit pas revenir ») : la clé ne suit plus le texte ni le nombre — une demande vue reste vue
// quand son libellé change (un retard qui grossit) ; elle ne revient que si un nouveau PJ s'y ajoute.
export const actionKey = a => "q:" + a.id + ":" + hash(JSON.stringify((a.items || []).map(x => x.pj || x.text || "").sort()));
export function splitActions(actions, local = {}, now = new Date()) {
  const out = { open: [], seen: [], later: [], done: [] };
  (actions || []).forEach(a => { const key = actionKey(a), s = stateOf(local, key, now) || "new"; out[s === "new" ? "open" : s].push({ ...a, key, s }); });
  return out;
}
// ce qui compte dans la pastille rouge : les demandes ni vues, ni masquées, ni reportées
export const actionsRed = (actions, local, now) => splitActions(actions, local, now).open.reduce((t, a) => t + (a.n || 1), 0);
// v782 (maquette v782, A1) : la pastille de la cloche est à l'encre, rouge seulement si une demande ouverte est en retard (a.late)
export const actionsLate = (actions, local, now) => splitActions(actions, local, now).open.some(a => a.late);
