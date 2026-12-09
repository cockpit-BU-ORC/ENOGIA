// v440 : modification d'une action du plan d'action d'une RAI, à part de rai.js (lourd) pour la page Demandes
// v774 : une personne nommée (ou changée) sur une action note whoAt — le mail des demandes part pour une attribution récente
export const setAction = (R, id, patch, at = new Date().toISOString()) => ({ ...(R || {}), actions: ((R && R.actions) || []).map(a => (a.id === id ? { ...a, ...patch, ...(patch && "who" in patch && patch.who !== a.who ? { whoAt: at } : {}) } : a)), at });
