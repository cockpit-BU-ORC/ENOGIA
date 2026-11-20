// v440 : modification d'une action du plan d'action d'une RAI, à part de rai.js (lourd) pour la page Demandes
export const setAction = (R, id, patch, at = new Date().toISOString()) => ({ ...(R || {}), actions: ((R && R.actions) || []).map(a => (a.id === id ? { ...a, ...patch } : a)), at });
