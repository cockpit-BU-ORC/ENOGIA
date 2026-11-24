// v542 (maquette v540-cotech.html, validée : « Cotech : OK ») : CoTech, réunion technique tous les 15 jours.
// planning/cotech = {
//   sessions: { [id]: { id, n, date } }                                  séances (n = numéro, date AAAA-MM-JJ)
//   topics:   { [id]: { id, ref: "CT_024", t, type, gamme, desc, timing, docs, prep, by, byName, pole, at,
//                       status: "avalider" | "go" | "renvoye" | "refuse" | "clos", prio: "P1" | "P2" | "P3", session } }
//   actions:  { [id]: { id, ref: "ACT-018", topic, session, t, who, whoName, due, due0, status, hist: [{ at, by, t, due }] } }
// }
// Un manager (profil cotech « m ») propose ; un valideur (« v », ou le propriétaire) valide, priorise, place sur une séance et crée les
// actions ; le porteur d'une action change son statut, sa date (la première date, due0, est gardée) et écrit un commentaire.
export const TOPIC_TYPES = ["Quick win", "Deep stuff"]; // v551 (demandé : « dans le type il doit y avoir quick win ou deep stuff »)
export const typeOf = v => (/deep/i.test(String(v || "")) ? "Deep stuff" : "Quick win");
export const TOPIC_ST = { avalider: ["À valider", "neutral"], apresenter: ["À présenter", "accent"], go: ["GO", "ok"], renvoye: ["Renvoyé", "warn"], refuse: ["NO GO", "bad"], clos: ["Clos", "neutral"] };
export const ACT_ST = { afaire: ["À faire", "neutral"], encours: ["En cours", "warn"], fait: ["Fait", "ok"], bloque: ["Bloqué", "bad"] };
export const PRIOS = ["P1", "P2", "P3", "P4", "P5"];
export const STALE_DAYS = 10; // une action ouverte sans mise à jour depuis 10 jours est signalée

const pad = (n, w) => String(n).padStart(w, "0");
const maxNum = (list, re) => list.reduce((m, x) => { const k = String((x && x.ref) || "").match(re); return k ? Math.max(m, Number(k[1])) : m; }, 0);
export const nextTopicRef = doc => "CT_" + pad(maxNum(Object.values((doc && doc.topics) || {}), /^CT_(\d+)$/) + 1, 3);
export const nextActionRef = doc => "ACT-" + pad(maxNum(Object.values((doc && doc.actions) || {}), /^ACT-(\d+)$/) + 1, 3);
export const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export const sessionsOf = doc => Object.values((doc && doc.sessions) || {}).filter(x => x && x.date).sort((a, b) => a.date.localeCompare(b.date));
export const sessionLabel = x => (x ? "N°" + x.n + " · " + String(x.date).slice(8, 10) + "/" + String(x.date).slice(5, 7) : "à placer");
export const nextSession = (doc, today) => sessionsOf(doc).find(x => x.date >= today) || null;
// séance suivante : 14 jours après la dernière (réunion tous les 15 jours)
export function proposeSession(doc, today) {
  const L = sessionsOf(doc), last = L[L.length - 1];
  const d = new Date(String(last ? last.date : today).slice(0, 10) + "T12:00:00"); if (last) d.setDate(d.getDate() + 14);
  return { n: (last ? Number(last.n) || L.length : 0) + 1, date: d.toISOString().slice(0, 10) };
}

export const topicsOf = doc => Object.values((doc && doc.topics) || {}).filter(Boolean).sort((a, b) => String(b.ref || "").localeCompare(String(a.ref || "")));
export const actionsOf = doc => Object.values((doc && doc.actions) || {}).filter(Boolean).sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999")));
export const isOpenAct = a => a && a.status !== "fait";
export const daysSince = (iso, today) => (iso ? Math.round((new Date(today + "T12:00:00") - new Date(String(iso).slice(0, 10) + "T12:00:00")) / 864e5) : 999);
export const lastTouch = a => ((a.hist || []).length ? a.hist[a.hist.length - 1].at : a.at) || "";
// ce qui cloche sur une action ouverte : en retard, sans date, pas mise à jour depuis STALE_DAYS jours
export function actionFlags(a, today) {
  if (!isOpenAct(a)) return [];
  const f = [];
  if (!a.due) f.push("sans date"); else if (a.due < today) f.push("en retard");
  if (daysSince(lastTouch(a), today) >= STALE_DAYS) f.push("pas à jour");
  return f;
}
const lc = s => String(s || "").trim().toLowerCase();
// v555 (demandé : « attribuer une tâche du CoTech à plusieurs personnes ») : whos = adresses des porteurs ; who / whoName gardés
// (premier porteur / noms séparés par des virgules) pour les écrans et les données d'avant.
export const whosOf = a => (Array.isArray(a && a.whos) && a.whos.length ? a.whos.map(lc) : a && a.who ? [lc(a.who)] : []);
export const withWhos = (a, ps) => ({ ...a, whos: ps.map(p => lc(p.email)), who: ps[0] ? lc(ps[0].email) : "", whoName: ps.length ? ps.map(p => p.name).join(", ") : a.whoName || "" });
export const isMine = (a, me) => !!me && whosOf(a).includes(lc(me));
export const mineOf = (doc, me) => actionsOf(doc).filter(a => isOpenAct(a) && isMine(a, me));
// rappels : mes actions qui clochent ; 3 jours avant une séance, toutes mes actions ouvertes ; pour un valideur, les sujets à valider
export function cotechAlerts(doc, me, today, validator) {
  const mine = mineOf(doc, me), nx = nextSession(doc, today), dn = nx ? daysSince(today, nx.date) : null, soon = dn != null && dn >= 0 && dn <= 3; // dn = jours avant la séance
  const bad = mine.filter(a => actionFlags(a, today).length), toCheck = soon ? mine : bad;
  return { actions: toCheck, beforeSession: soon ? nx : null, toValidate: validator ? topicsOf(doc).filter(t => t.status === "avalider") : [] };
}
// modification d'une action par son porteur : la première date reste dans due0 ; un changement de date demande un commentaire
export function editAction(a, patch, by, at) {
  const dueChanged = patch.due !== undefined && patch.due !== a.due;
  if (dueChanged && !String(patch.note || "").trim() && a.due) return { error: "Écrivez pourquoi la date change" };
  const next = { ...a, ...patch }; delete next.note;
  if (dueChanged && !a.due0 && a.due) next.due0 = a.due;
  if (patch.note || dueChanged || patch.status) next.hist = [...(a.hist || []), { at, by, t: String(patch.note || "").trim(), ...(dueChanged ? { due: patch.due } : {}), ...(patch.status ? { status: patch.status } : {}) }];
  return { action: next };
}

// v543 (demandé : « importe les sujets et actions » du tableur) : fichier { kind: "cotech-import", sessions, topics, actions } ;
// seuls les éléments absents sont ajoutés (un élément déjà là, peut-être modifié depuis, n'est jamais écrasé).
// v551 (« l'import des actions c'est interverti entre le quoi et le qui ») : une action déjà importée du tableur reprend son texte
// (quoi) et son porteur (qui) du fichier ; un sujet reprend son type. Le reste (personne choisie, statut, historique) est gardé.
export function importPatch(doc, file) {
  if (!file || file.kind !== "cotech-import") return { error: "Ce fichier n'est pas un import CoTech" };
  const patch = {}, n = { fixed: 0 };
  ["sessions", "topics", "actions"].forEach(k => { const have = (doc && doc[k]) || {}, add = {};
    Object.values(file[k] || {}).forEach(x => { if (!x || typeof x.id !== "string" || !x.id) return;
      const o = have[x.id];
      if (!o) { add[x.id] = JSON.parse(JSON.stringify(k === "topics" && x.type ? { ...x, type: typeOf(x.type) } : x)); return; }
      const fix = {};
      if (k === "actions" && o.by === "Tableur CoTech") { if (x.t && x.t !== o.t) fix.t = x.t; if (x.whoName !== undefined && x.whoName !== o.whoName) fix.whoName = x.whoName; }
      if (k === "topics" && x.type && typeOf(x.type) !== o.type) fix.type = typeOf(x.type);
      if (Object.keys(fix).length) { patch[k] = { ...(patch[k] || {}), [x.id]: fix }; n.fixed++; } });
    n[k] = Object.keys(add).length; if (n[k]) patch[k] = { ...(patch[k] || {}), ...add }; });
  return { patch, n };
}
