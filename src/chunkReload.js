// v430 (signalé : « Loading chunk 918 failed » sur SAV / MES) : une page ouverte avant un déploiement va chercher
// un morceau de code (chunk) que le nouveau déploiement a supprimé. On recharge alors la page une fois (l'adresse
// garde la page et la sous-page) ; si le rechargement a déjà eu lieu il y a moins d'une minute, on n'insiste pas.
import React from "react";

const KEY = "enogia_chunk_reload";

export function isChunkError(e) {
  const s = e ? String((e.name || "") + " " + (e.message || e)) : "";
  return /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|dynamically imported module|Importing a module script failed/i.test(s);
}

export function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(KEY)) || 0;
    if (Date.now() - last < 60000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch (_) { /* stockage indisponible : on recharge quand même */ }
  window.location.reload();
  return true;
}

// Remplace React.lazy : en cas de chunk disparu, recharge la page au lieu d'afficher une erreur.
export const lazyPage = (load) => React.lazy(() => load().catch(e => {
  if (isChunkError(e) && reloadOnce()) return new Promise(() => {});
  throw e;
}));

// Autres chargements à la demande (import() hors React.lazy) restés sans traitement.
export function initChunkReload() {
  window.addEventListener("unhandledrejection", ev => { if (isChunkError(ev.reason)) reloadOnce(); });
}
