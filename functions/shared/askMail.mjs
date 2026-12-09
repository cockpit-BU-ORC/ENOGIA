// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v774 (demandé : « quand il y a une demande pour une personne dans Cockpit, lui envoyer un mail pour qu'il l'ait dans sa boîte Gmail
// ENOGIA ») : mail immédiat à chaque personne citée dans une nouvelle demande (commentaire avec échéance ou action de RAI nommée),
// à chaque destinataire ajouté et à chaque relance. Rien n'est recopié : on compare l'avant et l'après du document écrit.
// Logique pure, partagée avec la fonction serveur (copie dans functions/shared par scripts/sync-functions.js) : aucun import hors de
// ./demandes, aucune API du navigateur.
import { allDemandes, isClosedAsk } from "./demandes.mjs";

const lc = v => String(v || "").trim().toLowerCase();
const DAY = 86400000;
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
// « vendredi 12 décembre » (l'année seulement si elle n'est pas celle d'aujourd'hui)
export function dayWords(iso, today) {
  const s = String(iso || "").slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const d = new Date(s + "T12:00:00Z"), y = s.slice(0, 4);
  return JOURS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()] + (today && String(today).slice(0, 4) !== y ? " " + y : "");
}
export const isEnogia = e => /^[a-z0-9._%+-]+@enogia\.com$/.test(lc(e));
// une demande se reconnaît d'une écriture à l'autre par sa source, son PJ, sa date de création et son auteur (l'indice bouge si un
// commentaire est retiré) ; une action de RAI par son identifiant
const keyOf = d => (d.src === "rai" ? "r|" + d.pj + "|" + d.aid : "c|" + d.pj + "|" + d.at + "|" + lc(d.from));

// Mails à envoyer après une écriture : [{ to, pj, text, from, due, src, bloq, nudge }]
// `recentDays` : une demande créée (ou relancée) il y a plus longtemps n'envoie rien (restauration, copie vers la bêta, reprise).
export function newAskMails(before, after, { now = new Date().toISOString(), recentDays = 3 } = {}) {
  const B = new Map(allDemandes(before || {}).map(d => [keyOf(d), d])), out = [], lim = new Date(now).getTime() - recentDays * DAY;
  const recent = iso => { const t = new Date(iso || 0).getTime(); return Number.isFinite(t) && t >= lim; };
  allDemandes(after || {}).forEach(d => {
    if (isClosedAsk(d) || !d.to.length) return;
    const b = B.get(keyOf(d)), nudged = !!(b && d.nudge && d.nudge !== b.nudge && recent(d.nudge));
    const to = nudged ? d.to : d.to.filter(e => !(b ? b.to : []).includes(e));
    if (!to.length || (!nudged && !recent(d.whoAt || d.at))) return;
    to.filter(isEnogia).forEach(e => out.push({ to: e, pj: d.pj, text: d.text, from: d.from, due: d.due, src: d.src, bloq: !!d.bloq, nudge: nudged }));
  });
  return out;
}

const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const dueTxt = (m, today) => (m.due ? "pour le " + dayWords(m.due, today) : "sans échéance");
const who = m => (m.src === "rai" ? "Action de RAI" + (m.bloq ? " bloquante" : "") : m.from || "Quelqu'un");
export const askSubject = m => (m.nudge ? "Relance : " : "") + "Cockpit · " + m.pj + " : " + (m.src === "rai" ? "une action de RAI vous attend" : (m.from || "on") + " vous demande quelque chose");
export function askText(m, { name, appUrl, today }) {
  return ["Bonjour" + (first(name) ? " " + first(name) : "") + ",", "",
    (m.nudge ? "Relance — " : "") + who(m) + " · " + m.pj + " · " + dueTxt(m, today) + " :", m.text, "",
    "Répondre dans le Cockpit : " + appUrl + "/?p=demandes"].join("\n");
}
export function askHtml(m, { name, appUrl, today, beta }) {
  return "<div style=\"max-width:600px;font:14px/1.45 Arial,sans-serif;color:#18202E\">" + (beta ? "<p style=\"color:#8A5700\">Version bêta</p>" : "")
    + "<p>Bonjour" + (first(name) ? " " + x(first(name)) : "") + ",</p>"
    + "<p style=\"margin:0 0 4px;color:#52607A\">" + (m.nudge ? "<b style=\"color:#A82F15\">Relance</b> · " : "") + x(who(m)) + " · <b style=\"color:#18202E\">" + x(m.pj) + "</b> · " + x(dueTxt(m, today)) + "</p>"
    + "<p style=\"margin:0;padding:10px 12px;border-left:3px solid #18202E;background:#F3F5F8;white-space:pre-wrap\">" + x(m.text) + "</p>"
    + "<p style=\"margin-top:18px\"><a href=\"" + x(appUrl) + "/?p=demandes\" style=\"color:#076477;font-weight:bold\">Répondre dans le Cockpit</a></p>"
    + "<p style=\"font-size:12px;color:#52607A\">Ce message part à chaque nouvelle demande qui vous cite. ENOGIA – 43, avenue de Boisbaudran, 13015 Marseille</p></div>";
}
