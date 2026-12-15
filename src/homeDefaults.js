// v696 (audit D1) : cadrans par défaut de chaque poste, dans un petit module : HomeRoles et HomeView les lisent sans charger RoleHome
// (RoleHome se charge à la demande, hors du paquet de départ).
// Cadrans par défaut de chaque poste (id, largeur sur 12)
export const HOME_DEFAULTS = {
  // v817 (tri des cadrans par Gabriel) : « À traiter » est dans « À faire », « Derniers résultats », « Postes de test », « Tests (chiffres) » retirés
  cdp: [["focus", 12], ["assistant", 6], ["direct", 6], ["journee", 6], ["pjs", 7], ["jalons", 5], ["raiDue", 6], ["transports", 6], ["fat", 6]], // v820 : « Avancement moyen » retiré (Mes PJ montre chaque PJ)
  testeur: [["focus", 12], ["assistant", 6], ["today", 8], ["sign", 4], ["week", 12], ["arrivees", 12]],
  resptest: [["focus", 12], ["assistant", 6], ["today", 8], ["sign", 4], ["produit", 12], ["week", 12], ["arrivees", 12]], // v238 ; v323 : livrables Produit
  atelier: [["focus", 12], ["assistant", 6], ["objectifs", 12], ["charge", 12], ["arrdep", 5], ["montage", 7]], // v820 : objectifs de la semaine du chef d'atelier
  turbines: [["ptReady", 3], ["ptNoWheel", 3], ["ptPieces", 6], ["ptDates", 12], ["ptRoues", 6], ["ptInj", 6]],
  autre: [["focus", 12], ["assistant", 6], ["kpis", 12], ["departs", 6], ["parcours", 6], ["transports", 6], ["fat", 6], ["shipped", 6], ["fermetures", 6]], // v817 : visites → FAT client / NOBO
  // v434 (audit, D1) : les rôles Achats et SAV / MES ont leur accueil (ils voyaient l'accueil commun)
  achats: [["focus", 12], ["assistant", 6], ["poLate", 6], ["poSoon", 6], ["livAtelier", 12], ["transports", 12], ["kpis", 12], ["departs", 6], ["parcours", 6]], // v820 : SKID ORC à faire livrer
  sav: [["focus", 12], ["assistant", 6], ["savTickets", 6], ["savInters", 6], ["savAsk", 6], ["shipped", 6], ["transports", 12], ["kpis", 12]],
  daf: [["avExport", 3], ["encaisser", 9], ["cashCurve", 12], ["cashLate", 6], ["cashMonth", 6], ["kpis", 12], ["departs", 6]], // v370
  // v417 : vue réservée au propriétaire (« Ma vue »), jamais attribuée à une autre personne
  moi: [["focus", 12], ["assistant", 6], ["direct", 6], ["journee", 6], ["kpis", 12], ["charge", 12], ["equipe", 6], ["surveiller", 6], ["transports", 12], ["raiDue", 6], ["cashCurve", 12], ["cashLate", 6], ["depQuarter", 6], ["onTime", 6], ["turbines", 6], ["cotech", 6]],
  direction: [["focus", 12], ["assistant", 6], ["direct", 6], ["journee", 6], ["kpis", 12], ["surveiller", 6], ["equipe", 6], ["cashCurve", 12], ["depQuarter", 6], ["onTime", 6], ["raiDue", 6], ["transports", 6], ["turbines", 6], ["encaisser", 6], ["charge", 12], ["parcours", 12]], // v817 : Cash in → À encaisser, Alertes → À surveiller
};
