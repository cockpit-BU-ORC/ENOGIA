// v435 (audit, lot 5) : types de ticket SAV et leurs étapes, sortis de savModel.js — l'accueil ne charge que ce module.
export const DEFAULT_TICKET_TYPES = [
  ["cur", "Maintenance curative", ["En attente de prise en charge", "Diagnostic", "Échange avec le client", "Planification et préparation d'intervention", "Clôture d'intervention", "Compte rendu client et discussion finale", "Terminé"]],
  ["prev", "Maintenance préventive", ["En attente de prise en charge", "Mail d'échéance et facture", "Discussion client pour planification", "Planification et préparation d'intervention", "Clôture d'intervention", "Compte rendu préventif", "Terminé"]],
  ["mes", "Mise en service", ["En attente de prise en charge", "Réception des informations de MES", "Pré-commissioning", "Planification et préparation d'intervention", "Clôture d'intervention", "Documents au client et en interne", "Clôture du projet et passation SAV", "Terminé"]],
  ["dev", "Devis", ["En attente de prise en charge", "Traitement de la demande", "Réalisation du chiffrage", "Validation du chiffrage", "Chiffrage envoyé", "Chiffrage validé", "Ouverture d'un ticket de maintenance", "Terminé"]],
  ["qtech", "Question technique", ["En attente de prise en charge", "Traitement", "Réponse envoyée", "Terminé"]],
  ["qcom", "Question commerciale", ["En attente de prise en charge", "Traitement", "Réponse envoyée", "Terminé"]],
  ["audit", "Audit machine", ["En attente de prise en charge", "Planification et préparation d'intervention", "Clôture d'intervention", "Rapport envoyé", "Terminé"]],
  ["diag", "Diagnostic uniquement", ["En attente de prise en charge", "Diagnostic", "Retour au client", "Terminé"]],
  ["autre", "Autre", ["En attente de prise en charge", "En cours", "Terminé"]],
];
// v697 (retours du SAV : « modifier les types ») : types réglables par le SAV (planning/sav.ticketTypes = [[clé, libellé, [étapes]]]) ;
// la liste lue partout est TICKET_TYPES (lien vivant), remplacée par setTicketTypes dès que le document SAV arrive. Un type retiré mais encore
// porté par un ticket reste lisible (liste par défaut), sinon « Autre ».
export let TICKET_TYPES = DEFAULT_TICKET_TYPES;
export function validTypes(L) { return Array.isArray(L) && L.length > 0 && L.every(t => Array.isArray(t) && t[0] && t[1] && Array.isArray(t[2]) && t[2].length >= 2); }
export function setTicketTypes(L) { TICKET_TYPES = validTypes(L) ? L : DEFAULT_TICKET_TYPES; return TICKET_TYPES; }
export const typeOf = k => TICKET_TYPES.find(t => t[0] === k) || DEFAULT_TICKET_TYPES.find(t => t[0] === k) || TICKET_TYPES.find(t => t[0] === "autre") || TICKET_TYPES[TICKET_TYPES.length - 1];
export const flowOf = k => typeOf(k)[2];
export const isClosed = t => !!t && (!!t.closedAt || (t.step || 0) >= flowOf(t.type).length - 1);

// v750 (demandé : « mettre P1 à P5 » pour les tickets SAV / MES, comme les sujets CoTech) : priorité d'un ticket de P1 (la plus urgente) à P5.
// Les anciens tickets (h / m / b) se lisent sans réécriture : Haute = P1, Moyenne = P3, Basse = P5. « Haute priorité » = P1 ou P2.
export const PRIOS = [["P1", "P1 · la plus urgente"], ["P2", "P2"], ["P3", "P3"], ["P4", "P4"], ["P5", "P5 · la moins urgente"]];
export const DEFAULT_PRIO = "P3";
export const prioOf = t => { const p = String((t && t.prio) || "").trim().toUpperCase(); return /^P[1-5]$/.test(p) ? p : p === "H" ? "P1" : p === "B" ? "P5" : DEFAULT_PRIO; };
export const prioRank = t => Number(prioOf(t).slice(1));
export const isHighPrio = t => prioRank(t) <= 2;
// v774 (retour du SAV : « on ne peut pas changer le ticket dans les interventions » — la liste ne gardait que les tickets
// au n° de PJ écrit à l'identique : PJ411 / PJ411-1 / SAV411 n'allaient pas ensemble, la liste restait vide) :
// tickets proposés pour une intervention = ceux du même projet (même n° avant le premier tiret, SAV411 = PJ411) d'abord,
// puis tous les autres ; le ticket déjà lié est toujours proposé, même absent.
const projOf = pj => { const t = String(pj == null ? "" : pj).trim().toUpperCase().replace(/^SAV\s*/, "PJ"); return t.split("-")[0]; };
// v805 (demandé : « on peut lier des tickets à des interventions même si ce n'est pas le même PJ ou famille de PJ ») :
// un ticket et une intervention ne se lient que dans le même projet (PJ411 = PJ411-1 = SAV411)
export const sameProject = (a, b) => { const p = projOf(a); return !!p && p === projOf(b); };
export function linkProblem(tickets, pj, tk) { const t = tk && (tickets || {})[tk]; return t && t.pj && !sameProject(pj, t.pj) ? "Le ticket " + tk + " est du " + t.pj + " : une intervention du " + (pj || "PJ vide") + " ne peut pas y être liée" : ""; }
export function ticketChoices(tickets, pj, cur) {
  const T0 = tickets || {}, p = projOf(pj), lab = id => { const t = T0[id]; return t ? id + (t.pj ? " · " + t.pj : "") + (t.det ? " · " + String(t.det).slice(0, 60) : "") : id + " · ticket introuvable"; };
  const ids = Object.keys(T0).sort((a, b) => String(b).localeCompare(String(a), "fr", { numeric: true }));
  const same = p ? ids.filter(id => projOf(T0[id].pj) === p) : [];
  if (cur && !same.includes(cur)) same.unshift(cur); // le lien actuel reste lisible (introuvable ou à corriger), jamais un autre projet à choisir
  return { same: same.map(id => [id, lab(id)]), other: [] };
}
