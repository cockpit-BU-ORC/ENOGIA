// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v440 (maquette v440-demandes.html, « A et ok pour 3 pour la RAI ») : une demande = un commentaire avec une échéance (c.ask) ou une
// action du plan d'action d'une RAI. Rien n'est recopié : la page Demandes lit les deux sources et écrit dans la leur.
//   commentaire : c.ask = { to: [adresses], due: "AAAA-MM-JJ", st: "" | "pris" | "fait" | "refus", by, at, note, nudge }
//   action de RAI : { id, t, bloq, pole, at, by, done, due, who (adresse) }
// Logique pure, sans React ni Firestore.
import { poleName } from "./raiPoles.mjs"; // v573
const lc = v => String(v || "").trim().toLowerCase();
const day = v => String(v || "").slice(0, 10);
const DAY = 86400000;
const noon = iso => new Date(day(iso) + "T12:00:00").getTime();

// échéance proposée : n jours ouvrés (samedi et dimanche sautés) après aujourd'hui
export function dueDefault(today = new Date(), n = 3) {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  for (let k = 0; k < n;) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) k++; }
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export const lateDays = (due, today) => (due && day(due) < day(today) ? Math.round((noon(today) - noon(due)) / DAY) : 0);
export const ASK_LABEL = { "": "Demandée", pris: "Prise", fait: "Faite", refus: "Refusée" };
export const isClosedAsk = x => x.st === "fait" || x.st === "refus";

// état d'une demande de commentaire après une action de la personne taguée ou du demandeur
// v442 : patch null = annuler la demande (le commentaire redevient une simple mention) ; { nudge: true } = relancer — la date de relance
// est notée et les « vu » des destinataires sont retirés, pour que la demande revienne dans leur cloche.
export function setAskState(list, idx, patch, by, at = new Date().toISOString()) {
  return (list || []).map((c, i) => {
    if (i !== idx || !c || !c.ask) return c;
    if (patch === null) { const { ask, ...rest } = c; return rest; }
    if (patch.nudge) { const to = (c.ask.to || []).map(lc), keep = L => (L || []).filter(x => !to.includes(lc(x.email))), n = { ...c, ask: { ...c.ask, nudge: at } };
      ["seen", "resolved"].forEach(k => { const L = keep(c[k]); if (L.length) n[k] = L; else delete n[k]; }); return n; }
    return { ...c, ask: { ...c.ask, ...patch, by: by || "", at } };
  });
}

// Toutes les demandes, à plat. `nameOf(adresse)` donne le nom affiché d'une personne.
export function allDemandes({ comments, rai, nameOf = e => e }) {
  const out = [];
  Object.entries(comments || {}).forEach(([pj, list]) => (list || []).forEach((c, idx) => {
    if (!c || !c.ask || !c.ask.due) return;
    const a = c.ask, to = (a.to || []).map(lc);
    out.push({ key: "c:" + pj + ":" + idx, src: "com", pj, idx, text: c.text || "", from: c.author || "", to, toLabel: to.map(nameOf).join(", "), due: day(a.due), st: a.st || "",
      seen: Array.isArray(c.seen) && c.seen.length > 0, at: c.date || "", doneAt: isClosedAsk(a) ? a.at || "" : "", note: a.note || "", doneBy: a.by || "", priv: !!c.private, nudge: a.nudge || "" });
  }));
  Object.entries(rai || {}).forEach(([pj, R]) => ((R && R.actions) || []).forEach(a => {
    if (!a || !a.t) return;
    out.push({ key: "r:" + pj + ":" + a.id, src: "rai", pj, aid: a.id, text: a.t, from: a.by || "", to: a.who ? [lc(a.who)] : [], toLabel: a.who ? nameOf(lc(a.who)) : "", pole: a.pole || "", bloq: !!a.bloq,
      due: day(a.due), st: a.done ? "fait" : "", seen: false, at: a.at || "", whoAt: a.whoAt || "", doneAt: a.done || "", note: "", doneBy: "", priv: false });
  }));
  return out;
}

const byDue = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || String(a.at).localeCompare(String(b.at));
// Rangement d'une liste ouverte : en retard, cette semaine (7 jours), plus tard (ou sans échéance)
export function groupOpen(list, today) {
  const t = day(today), lim = day(new Date(noon(t) + 7 * DAY).toISOString());
  const open = list.filter(x => !isClosedAsk(x)).sort(byDue);
  return [["late", "En retard", open.filter(x => x.due && x.due < t)], ["week", "Cette semaine", open.filter(x => x.due && x.due >= t && x.due <= lim)], ["later", "Plus tard", open.filter(x => !x.due || x.due > lim)]].filter(g => g[2].length);
}

// Les deux volets d'une personne : ce qu'on lui demande (citée, ou action de RAI de son pôle sans personne nommée) et ce qu'elle a demandé
// (auteur du commentaire ou de l'action, reconnu par son nom affiché, comme partout dans le site).
export function demandesFor({ comments, rai, me, myName, pole, nameOf }) {
  const all = allDemandes({ comments, rai, nameOf }), m = lc(me), n = lc(myName);
  // v573 (revue) : pôles comparés sous leur nom actuel (v540 : SCCM / CS → OP, Perf. industrielle → PERF INDUS…)
  const inbox = all.filter(x => x.to.includes(m) || (x.src === "rai" && !x.to.length && pole && poleName(x.pole) === poleName(pole)));
  const sent = all.filter(x => n && lc(x.from) === n && !x.to.includes(m));
  return { inbox, sent, team: all.filter(x => !x.priv) };
}
export const openCount = list => (list || []).filter(x => !isClosedAsk(x)).length;

