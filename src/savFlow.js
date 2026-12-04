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
