// v592 (maquette v592-emojis.html, niveau A validé : « Niveau A (discret) ») : émojis du Cockpit, en un seul endroit.
// Niveau A = titre de page, états vides, messages de réussite, pastilles de statut. Règles : jamais seul (toujours avec le mot),
// jamais dans un chiffre, un seul par élément, le même partout ; le menu garde ses icônes Phosphor ; onglets et cadrans sans émoji.
const norm = s => String(s == null ? "" : s).trim().toLowerCase().replace(/\s+/g, " ");

// un émoji par page (titre de la page, PageHead)
// v596 (choix de Gabriel, maquette v595-emojis-titres.html) : pas d'émoji pour Accueil, Liste, Gantt, Calendrier, Planificateur,
// Production turbines, Modifications, Livrables produit, Retards
export const PAGE_EMO = {
  "planning": "🗓️", "tests": "⚡", "production orc": "🏭", "turbines": "⚙️", "achats / appro": "📦", "sav / mes": "🛠️", "commentaires": "💬",
  "projets": "📁", "fiches projet": "📁", "passeport orc": "🪪", "finance": "💶", "cash in": "💶", "kpi": "📈", "cotech": "🗣️",
  "personnes et accès": "🗝️", "réglages": "🔧", "demandes": "📥",
};
export const pageEmo = title => (typeof title === "string" ? PAGE_EMO[norm(title)] || "" : "");

// pastilles de statut : libellé exact (casse ignorée) → émoji
export const STATUS_EMO = {
  "fait": "✅", "faite": "✅", "réussi": "✅", "réussie": "✅", "validé": "✅", "validée": "✅", "go": "✅", "livré": "📦", "livrée": "📦", "terminé": "✅", "terminée": "✅", "signée": "✅", "signé": "✅",
  "en cours": "⏳", "en attente": "⏳", "attente livraison": "⏳",
  "à faire": "📝", "à demander": "📝", "cde à passer": "📝", "brouillon": "📝",
  "échec": "❌", "refusé": "❌", "refusée": "❌", "no go": "⛔", "bloqué": "⛔", "bloquée": "⛔",
  "renvoyé": "🔁", "en retard": "🚨", "arrêt": "🚨", "haute": "🔥", "urgent": "🔥", "urgente": "🔥",
  "expédiée": "🚚", "expédié": "🚚", "envoyée": "📨", "envoyé": "📨", "planifiée": "📌", "planifié": "📌", "à planifier": "🕓",
};
export const statusEmo = text => (typeof text === "string" ? STATUS_EMO[norm(text)] || "" : "");

// le texte commence-t-il déjà par un émoji ? (on n'en ajoute pas un second)
export const startsWithEmo = s => /^\s*(\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(String(s || ""));

// message de réussite : enregistré, ajouté, envoyé… (pas une erreur, pas une question)
const OK_RE = /\b(enregistrée?s?|ajoutée?s?|envoyée?s?|créée?s?|mise?s? à jour|importée?s?|validée?s?|signée?s?|copiée?s?|téléchargée?s?|exportée?s?|publiée?s?|appliquée?s?|acceptée?s?|confiée?s?|terminée?s?|fait|faite|planifiée?s?)\b/i;
export const isSuccessMsg = (msg, kind) => kind === "ok" || (kind !== "error" && OK_RE.test(String(msg || "")) && !/\?|impossible|erreur|échec|refus/i.test(String(msg || "")));

// état vide : 🎉 quand c'est une bonne nouvelle (rien à traiter), 🔎 pour une recherche sans résultat, 📭 sinon
export const emptyEmo = ({ tone, icon }) => (tone === "ok" ? "🎉" : icon === "search" ? "🔎" : "📭");

// v752 (demandé par Gabriel) : rappel d'une étape laissée derrière soi dans le livret ou une checklist de Tests (« à reprendre »)
export const REMIND_EMO = "📝";
