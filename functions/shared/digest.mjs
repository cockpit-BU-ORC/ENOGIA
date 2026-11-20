// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v448 (« GO pour le résumé du matin par e-mail ») : ce que chaque personne trouve dans son résumé — ses demandes ouvertes (commentaires
// avec échéance, actions de RAI), les retards en tête, puis la semaine de l'atelier (débuts de tests et départs sous 7 jours).
// Logique pure, partagée avec la fonction serveur (copie dans functions/shared par scripts/sync-functions.js) : aucun import hors de
// ./demandes, aucune API du navigateur. Un mail ne part que pour une personne qui a au moins une demande ouverte.
import { demandesFor, isClosedAsk, lateDays } from "./demandes.mjs";

const lc = v => String(v || "").trim().toLowerCase();
const day = v => (v ? String(v).slice(0, 10) : "");
const fr = iso => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "");
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plus = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// personnes à qui le résumé peut partir : comptes @enogia.com de Personnes et rôles, non retirés
export function digestPeople(profiles) {
  return Object.values((profiles && profiles.byEmail) || {}).filter(p => p && !p.removed && /^[a-z0-9._%+-]+@enogia\.com$/.test(lc(p.email)))
    .map(p => ({ email: lc(p.email), name: p.name || "", pole: p.pole || "" })).sort((a, b) => a.email.localeCompare(b.email));
}

// semaine de l'atelier, commune à tous : débuts de tests et départs d'aujourd'hui à J+7
export function weekOf(rows, today) {
  const lim = plus(today, 7), pick = k => (rows || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && r.etat !== "SHIPPED" && day(r[k]) >= today && day(r[k]) <= lim)
    .map(r => ({ pj: r.pj, gamme: r.gamme || "", date: day(r[k]) })).sort((a, b) => a.date.localeCompare(b.date) || a.pj.localeCompare(b.pj));
  return { tests: pick("tests"), departs: pick("depart") };
}

export function digestFor(person, { comments, rai, rows, today }) {
  const open = demandesFor({ comments, rai, me: person.email, myName: "", pole: person.pole }).inbox.filter(d => !isClosedAsk(d))
    .map(d => ({ pj: d.pj, text: d.text, due: d.due, late: lateDays(d.due, today), src: d.src, from: d.from, bloq: !!d.bloq }))
    .sort((a, b) => b.late - a.late || (a.due || "9999").localeCompare(b.due || "9999"));
  return { name: person.name, dem: open, late: open.filter(d => d.late > 0).length, week: weekOf(rows, today), today };
}

export const digestSubject = d => "Cockpit : " + d.dem.length + " demande" + (d.dem.length > 1 ? "s vous attendent" : " vous attend") + (d.late ? ", dont " + d.late + " en retard" : "");
const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const dueTxt = d => (d.due ? (d.late ? "pour le " + fr(d.due) + ", " + d.late + " j de retard" : "pour le " + fr(d.due)) : "sans échéance");

export function digestText(d, { appUrl }) {
  const L = ["Bonjour" + (first(d.name) ? " " + first(d.name) : "") + ",", "", d.dem.length ? "Ce qu'on attend de vous :" : "Aucune demande ne vous attend."];
  d.dem.forEach(q => L.push("- " + q.pj + " : " + q.text + " (" + (q.src === "rai" ? "RAI" + (q.bloq ? ", bloquante" : "") : q.from || "demande") + " · " + dueTxt(q) + ")"));
  if (d.week.tests.length) L.push("", "Débuts de tests sous 7 jours : " + d.week.tests.map(t => t.pj + " le " + fr(t.date)).join(", "));
  if (d.week.departs.length) L.push("", "Départs sous 7 jours : " + d.week.departs.map(t => t.pj + " le " + fr(t.date)).join(", "));
  L.push("", "Ouvrir les demandes : " + appUrl + "/?p=demandes", "", "Ce message part du lundi au vendredi tant qu'une demande vous attend.");
  return L.join("\n");
}

export function digestHtml(d, { appUrl, beta }) {
  const td = "padding:6px 8px;border-bottom:1px solid #DDE2EA;vertical-align:top;font:14px/1.4 Arial,sans-serif;color:#18202E";
  const rows = d.dem.map(q => "<tr><td style=\"" + td + ";white-space:nowrap;font-weight:bold\">" + x(q.pj) + "</td><td style=\"" + td + "\">" + x(q.text)
    + "<div style=\"font-size:12px;color:#52607A\">" + x(q.src === "rai" ? "RAI" + (q.bloq ? ", bloquante" : "") : q.from || "") + "</div></td><td style=\"" + td + ";white-space:nowrap;" + (q.late ? "color:#A82F15;font-weight:bold" : "") + "\">" + x(dueTxt(q)) + "</td></tr>").join("");
  const wk = (t, L) => (L.length ? "<p style=\"font:14px/1.4 Arial,sans-serif;color:#18202E;margin:14px 0 0\"><b>" + t + "</b> : " + L.map(z => x(z.pj) + " le " + x(fr(z.date))).join(", ") + "</p>" : "");
  return "<div style=\"max-width:640px;font:14px/1.45 Arial,sans-serif;color:#18202E\">" + (beta ? "<p style=\"color:#8A5700\">Version bêta</p>" : "")
    + "<p>Bonjour" + (first(d.name) ? " " + x(first(d.name)) : "") + ",</p>"
    + (d.dem.length ? "<p><b>Ce qu'on attend de vous</b>" + (d.late ? " — " + d.late + " en retard" : "") + "</p><table style=\"border-collapse:collapse;width:100%\">" + rows + "</table>" : "<p>Aucune demande ne vous attend.</p>")
    + wk("Débuts de tests sous 7 jours", d.week.tests) + wk("Départs sous 7 jours", d.week.departs)
    + "<p style=\"margin-top:18px\"><a href=\"" + x(appUrl) + "/?p=demandes\" style=\"color:#076477;font-weight:bold\">Ouvrir les demandes</a></p>"
    + "<p style=\"font-size:12px;color:#52607A\">Ce message part du lundi au vendredi tant qu'une demande vous attend. ENOGIA – 43, avenue de Boisbaudran, 13015 Marseille</p></div>";
}
