// v628 (demandé : « le modèle de menu doit être le même que les autres pages ; pareil sur le panel à gauche avec les sous-tâches ») :
// sous-pages de Production ORC — sélecteur en haut à droite de l'en-tête (comme SAV / MES) et sous-menus du menu latéral du site.
// Fichier du kit : aucune importation.
export const ORC_SUBS = [["montages", "Montage"], ["pilotage", "Tableau de bord"], ["planning", "Planning"], ["atelier3d", "Atelier 3D"], ["stock", "Stock"],
  ["caisses", "Caisses"], ["terrain", "Requêtes et andon"], ["vsm", "VSM"], ["atelier", "À l'atelier"], ["arrivees", "Arrivées"], ["taches", "Tâches"], ["reglages", "Réglages"]]; // v629 : réglages de la page (propriétaire seul)
export const ORC_SUB_IDS = ORC_SUBS.map(x => x[0]);
