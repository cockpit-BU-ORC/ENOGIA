// v317 — page Commentaires simplifiée (maquette v316 validée : « Go, code-la ») : une ligne par machine, filtres À répondre / Mes PJ / Tous.
// Un chef de projet ne voit que ses PJ et les fils où on le cite ; « Tous » est réservé à la direction et aux admins (seeAll).
import { mentionsOf, isOpenFor, lc } from "./mentions";

// lastSeen = { PJ: iso } (dernière ouverture du fil sur ce poste) ; sans date : nouveaux = 7 derniers jours.
export function threadsOf({ comments, pjs, me, myName, myPjs, seeAll, seePrivate, lastSeen, now = Date.now() }) {
  const mine = new Set(myPjs || []), seen = lastSeen || {}, nm = lc(myName), out = [];
  const def = new Date(now - 7 * 864e5).toISOString();
  (pjs || []).forEach(pj => {
    const list = ((comments || {})[pj] || []).map((c, idx) => ({ c, idx })).filter(x => x.c && (seePrivate || !x.c.private));
    const cited = !!me && list.some(x => mentionsOf(x.c).includes(lc(me)));
    if (!seeAll && !mine.has(pj) && !cited) return;
    const since = seen[pj] || def;
    let last = null, atMe = 0, newN = 0, priv = false;
    list.forEach(({ c }) => {
      if (!last || String(c.date || "") > String(last.date || "")) last = c;
      if (isOpenFor(c, me)) atMe++;
      if (String(c.date || "") > since && lc(c.author) !== nm) newN++;
      if (c.private) priv = true;
    });
    out.push({ pj, count: list.length, last, atMe, newN, priv, mine: mine.has(pj), cited });
  });
  return out.sort((a, b) => String((b.last && b.last.date) || "").localeCompare(String((a.last && a.last.date) || "")) || a.pj.localeCompare(b.pj));
}
export function filterThreads(threads, filter) {
  if (filter === "at") return threads.filter(t => t.atMe > 0);
  if (filter === "mine") return threads.filter(t => t.mine || t.cited);
  return threads;
}

// v759 (maquette v759-commentaires.html validée : « Go pour le code ») : dates en mots et demande lisible dans le fil.
const day10 = v => String(v || "").slice(0, 10);
const noonOf = d => new Date(day10(d) + "T12:00:00").getTime();
const isoDay = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const gap = (a, b) => Math.round((noonOf(a) - noonOf(b)) / 864e5); // a − b en jours
const WD = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MO = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MO3 = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const pad = n => String(n).padStart(2, "0");
// « lundi 7 décembre » (année ajoutée si ce n'est pas celle d'aujourd'hui)
export function dayWords(iso, now = Date.now()) {
  const s = day10(iso); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const d = new Date(s + "T12:00:00"), y = d.getFullYear() !== new Date(now).getFullYear();
  return WD[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()] + (y ? " " + d.getFullYear() : "");
}
// date d'un dernier message dans la liste : « 11:15 » aujourd'hui, « hier », le jour de la semaine (moins de 7 jours), sinon « 18 nov. »
export function whenWords(iso, now = Date.now()) {
  const d = new Date(iso); if (!iso || isNaN(d)) return "";
  const g = gap(isoDay(now), isoDay(d));
  if (g <= 0) return pad(d.getHours()) + ":" + pad(d.getMinutes());
  if (g === 1) return "hier";
  if (g < 7) return WD[d.getDay()];
  return d.getDate() + " " + MO3[d.getMonth()] + (d.getFullYear() !== new Date(now).getFullYear() ? " " + d.getFullYear() : "");
}
// échéance la plus proche des demandes qui m'attendent (sans échéance : "")
export function myDueOf(list, me) {
  let best = null;
  (list || []).forEach(c => { if (c && isOpenFor(c, me) && c.ask && c.ask.due && c.ask.st !== "fait" && c.ask.st !== "refus") { const d = day10(c.ask.due); if (!best || d < best) best = d; } });
  return best || "";
}
// marque de la liste : { text, late }
export function waitWords(due, now = Date.now()) {
  if (!due) return { text: "vous attend", late: false };
  const g = gap(due, isoDay(now));
  if (g < 0) return { text: g === -1 ? "vous attend depuis hier" : "vous attend, en retard de " + -g + " jours", late: true };
  if (g === 0) return { text: "vous attend aujourd'hui", late: false };
  if (g === 1) return { text: "vous attend d'ici demain", late: false };
  if (g < 7) return { text: "vous attend d'ici " + WD[new Date(day10(due) + "T12:00:00").getDay()], late: false };
  return { text: "vous attend d'ici le " + dayWords(due, now).replace(/^\S+ /, ""), late: false };
}
// ligne sous un message qui cite quelqu'un : { tone: "open" | "late" | "done", text } ou null
export function askLine(c, nameOf, now = Date.now()) {
  const to = mentionsOf(c); if (!to.length) return null;
  const nm = e => (nameOf && nameOf(e)) || e;
  const a = c.ask || null, st = a ? a.st || "" : "";
  if (st === "fait") return { tone: "done", text: "Faite" + (a.by ? " par " + a.by : "") };
  if (st === "refus") return { tone: "done", text: "Refusée" + (a.by ? " par " + a.by : "") + (a.note ? " : " + a.note : "") };
  const open = to.filter(e => isOpenFor(c, e));
  if (!open.length && st !== "pris") return { tone: "done", text: "Bien reçu par " + to.map(nm).join(", ") };
  const who = (open.length ? open : to).map(nm).join(", "), many = (open.length ? open : to).length > 1;
  if (!a || !a.due) return { tone: "open", text: "En attente de " + who };
  const g = gap(a.due, isoDay(now)), dw = dayWords(a.due, now);
  const pre = st === "pris" ? "Prise en charge par " + (a.by || who) + ", pour " : "";
  if (g < 0) return { tone: "late", text: (pre ? pre + dw : who + (many ? " devaient" : " devait") + " répondre d'ici " + dw) + " · en retard " + (g === -1 ? "d'un jour" : "de " + -g + " jours") };
  return { tone: "open", text: pre ? pre + dw : who + (many ? " doivent" : " doit") + " répondre d'ici " + dw };
}
