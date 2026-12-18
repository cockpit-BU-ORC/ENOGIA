// Catalogue des nouveautés depuis la V146.5 : on y coche ce qu'on veut annoncer (Manager › Réglages › Nouveautés).
// Chaque ligne : [titre court, une phrase, "admin" si réservée au super admin]. À compléter à chaque version.
export const RELEASE_CATALOG = [
  { v: "146.5", t: "Colonne « État »", items: [
    ["Couleurs d'état d'avant", "La colonne État de la Liste et les pastilles d'état retrouvent leurs couleurs d'avant la V146.2."],
  ] },
  { v: "146.6", t: "Icône du site", items: [
    ["Icône aux couleurs d'ENOGIA", "L'onglet du navigateur et l'icône d'installation reprennent le signe ENOGIA sur fond bleu-vert."],
  ] },
  { v: "146.7", t: "Alerte de mise à jour", items: [
    ["Alerte « Le planning a été mis à jour » en direct", "Elle s'affiche tout de suite chez toutes les personnes connectées, sans actualiser."],
    ["Alerte qui ne disparaît plus avec Ctrl + R", "Elle revient à chaque chargement tant qu'elle n'a pas été lue ; l'onglet du navigateur affiche « ● (1) » en attendant."],
  ] },
  { v: "146.8", t: "Repères, écran atelier, raccourcis", items: [
    ["Repères « nouveau / modifié »", "Après un import, les PJ touchés portent une pastille (+3 j, −2 j, nouveau…) dans la Liste et le Calendrier, avec un bouton « Modifiés » pour ne voir qu'eux."],
    ["Écran atelier pour la TV", "Un diaporama plein écran (icône écran à gauche) : Échap pour fermer, flèches pour changer de page, Espace pour la pause."],
    ["Touche T", "Elle recentre le Gantt ou le Calendrier sur aujourd'hui."],
    ["Dernière vue retrouvée", "L'onglet ouvert en dernier est rouvert à la prochaine visite."],
    ["PJXXX écartés des modifications", "Les estimations n'apparaissent plus dans « Modifications du planning » ni dans le message de mise à jour."],
  ] },
  { v: "146.9", t: "Pop-up Nouveautés", items: [
    ["Pop-up « Nouveautés » à la connexion", "Après un déploiement, chacun voit une fois un résumé des améliorations (les 3 dernières s'il en a raté plusieurs)."],
  ] },
  { v: "146.10", t: "Étapes de production", items: [
    ["Étapes Montage, Élec, Tests, Packaging", "Elles remplacent « Production ENOGIA » ; l'avancement suit l'état choisi."],
    ["Bouton « i » à côté des filtres d'état", "Il ouvre une frise qui détaille chaque étape et ce qu'elle couvre."],
    ["Couleurs plus contrastées", "États et étapes plus lisibles ; le Gantt garde ses teintes."],
    ["Éditeur du pop-up Nouveautés", "Manager › Réglages › Nouveautés : on coche, reformule, ajoute les lignes, puis on publie.", "admin"],
  ] },
  { v: "146.11", t: "États simplifiés, écran atelier refait", items: [
    ["Avancement déduit de l'état", "Plus de cases à cocher ni d'onglet Avancement : Montage 20 %, Élec 60 %, Tests 85 %, Packaging 93 %, Expédiée 100 %."],
    ["Écran atelier refait", "Une page toutes les 15 s : semaine, mois, semaines suivantes et chiffres clés depuis le 19/05."],
    ["Menus allégés", "Le mode sombre rejoint le bouton palette ; le bouton Manager passe en haut à droite."],
    ["Calendrier sans vert ni rouge", "Fin prod en violet, Départ en orange."],
    ["Pastille « modifié » qui ne recouvre plus le N° de série", "Elle est maintenant sur la deuxième ligne."],
    ["Dates client et NOBO", "Dans Statut & état, une date pour le client et une pour NOBO, affichées dans le Calendrier, les fiches, la Liste et les rapports."],
  ] },
  { v: "146.12", t: "Tri, fiches, statuts à risque", items: [
    ["Tri depuis les flèches des colonnes", "On trie directement depuis la flèche de chaque en-tête de la Liste ; les anciens menus disparaissent."],
    ["Gamme en grand sur l'écran atelier", "La gamme de chaque machine s'affiche en grand."],
    ["N° de série et gamme toujours visibles", "Dans le Calendrier et le Gantt, la colonne Machine ne les coupe plus."],
    ["Actions de la semaine avec échéance", "Chaque action a une date ; les retards ressortent en rouge, y compris dans les rapports."],
    ["« À risque » : commentaire obligatoire", "Passer un statut au rouge demande un commentaire (et un plan de mitigation pour le Planning)."],
    ["Cash in dans les fiches", "Les administrateurs voient les jalons de paiement dans les fiches synthèse, en lecture seule.", "admin"],
    ["Major components modifiables", "Les administrateurs peuvent renommer, ajouter ou retirer les composants d'une fiche.", "admin"],
    ["Exports PowerPoint plus sûrs", "Les zones de commentaire s'adaptent au texte : plus de texte qui sort du cadre."],
    ["Mode sombre plus lisible", "Les états et les étapes se détachent mieux du fond."],
  ] },
  { v: "146.13", t: "Calendrier bicolore, rapports ENOGIA", items: [
    ["Calendrier : tuiles en diagonale", "Quand plusieurs étapes tombent dans la même semaine, la tuile est coupée en diagonale aux couleurs de chaque étape."],
    ["Nom complet dans la colonne Machine", "Le nom du projet s'affiche en entier dans le Calendrier et le Gantt."],
    ["Écran atelier : 4 semaines et calendrier", "Toutes les machines attendues sur 4 semaines, un calendrier arrivées / tests / départs et des chiffres clés tournés vers le mois prochain."],
    ["Bouton Manager plus discret", "Une icône mêlant cadenas, projet et roue crantée."],
    ["Rapports PowerPoint et CODIR au gabarit ENOGIA", "Page de garde, bandeau, tableaux et page de contact reprennent le gabarit de l'entreprise."],
  ] },
  { v: "146.14", t: "Jalons par machine, causes de retard", items: [
    ["Jalons de paiement machine par machine", "Pour un contrat général (ex. PJ461) avec plusieurs machines, chaque jalon peut être global ou réservé à certaines machines.", "admin"],
    ["Créer une cause de retard à la volée", "La liste des causes propose « ＋ Nouvelle cause… »."],
    ["« Réceptionné » à la place de « Installé »", "La 3e colonne des Major components couvre une pièce reçue à ENOGIA comme installée."],
    ["Écran atelier : légende et étapes en toutes lettres", "Légende des couleurs en bas de page, étape écrite dans le calendrier, couleurs par gamme sur les chiffres clés."],
    ["PowerPoint : Abel et Roboto", "Titres en Abel, texte en Roboto, textes secondaires plus contrastés."],
    ["Rapport CODIR réservé au super admin", "Le bouton n'apparaît que pour le super admin."],
  ] },
  { v: "146.15", t: "Téléphone, étapes, jalons communs", items: [
    ["Application sur téléphone et tablette", "Barre de navigation en bas sur téléphone, en-tête compact, fiche sous la liste ; installable sur l'écran d'accueil."],
    ["Étapes « Montage Méca » et « Montage Élec »", "Avec « Pose de l'armoire », « FAT » dans les Tests et une note sur le remplissage."],
    ["Tri par date : prochaine date d'abord", "La date la plus proche à venir passe en tête ; « Date la plus tardive d'abord » inverse."],
    ["Nouvelle cause de retard partout", "Proposée aussi dans l'onglet Retards et dans la fiche du planning."],
    ["Jalons communs à plusieurs machines", "Un jalon « Commun » (ex. l'acompte de PJ461) n'est pas divisé et porte la mention « ne pas additionner ».", "admin"],
    ["Calendrier de l'écran atelier complet", "Toutes les étapes de chaque jour, avec retour à la ligne."],
    ["Boutons de rapport au-dessus de la fiche", "Ils sont dans une barre au-dessus de la fiche synthèse ; le bouton Manager ouvre toujours « Fiche projet »."],
    ["Synthèse PowerPoint avec pays et montant", "Colonnes Pays et Montant, montant cumulé, et roadmap du CODIR sans texte superposé."],
  ] },
  { v: "146.16", t: "Catalogue des nouveautés", items: [
    ["Choisir les nouveautés à annoncer", "Manager › Réglages › Nouveautés : toutes les évolutions depuis la V146.5 se cochent ; depuis la bêta, la sélection se publie vers la production.", "admin"],
  ] },
  { v: "146.17", t: "Écran atelier corrigé", items: [
    ["Écran atelier : jours de production suivis", "Les jours désactivés (Manager › Production) et les fermetures sont pris en compte dans la page « Cette semaine »."],
    ["Écran atelier : « machines à fabriquer »", "Ne compte plus que les machines en production (Montage, Élec, Tests, Packaging)."],
  ] },
  { v: "146.18", t: "Saisie multi-projets, états, expédiées masquées", items: [
    ["Saisie sur plusieurs projets", "Action, plan de mitigation, commentaire ou statut global ajoutés d'un coup à tous les PJ cochés, avec clôture groupée des actions."],
    ["Nouveaux états avec couleur", "Suivi › Statut & état : « ＋ Créer / gérer les états… » dans la liste déroulante.", "admin"],
    ["Expédiées masquées de base", "Les machines expédiées sont masquées par défaut ; le filtre État permet de les afficher."],
    ["Composant réceptionné", "Cocher « Réceptionné » coche aussi Design et PO."],
    ["Date du dernier import", "L'en-tête montre la date et l'heure du dernier import ; l'indice n'est plus demandé."],
    ["Écran atelier : jours non prod", "Un jour « non prod » ou fermé n'affiche plus rien pour la machine."],
  ] },
  { v: "146.19", t: "Actions et risques structurés, retards en lot", items: [
    ["Actions : action, état, date", "Chaque action de la semaine a sa zone d'action, son état (À faire, En cours, Bloqué, Terminé) et sa date."],
    ["Plan de mitigation structuré", "Risque, ce qu'on fait pour l'éviter, état et date remplacent la zone de commentaire unique."],
    ["Retards sur plusieurs projets", "Nouvel onglet Retard dans la saisie multi-projets : même cause et mêmes jours sur tous les PJ cochés."],
    ["Créer un état depuis la liste", "L'option « ＋ Créer / gérer les états… » de Statut & état montre les états existants et leurs couleurs et permet d'en créer.", "admin"],
    ["Pop-up Nouveautés stable", "Il ne s'ouvre plus puis se referme à l'actualisation."],
  ] },
  { v: "146.20", t: "Version téléphone", items: [
    ["En-tête compact sur téléphone", "Logo et titre sur une ligne ; import, Manager et profil en icônes."],
    ["Vue d'ensemble repliée sur téléphone", "On arrive directement sur la liste ; le chevron rouvre les camemberts."],
    ["Liste, Gantt, Calendrier lisibles", "Colonne des noms étroite, plus de fiche vide ni de message parasite."],
  ] },
  { v: "146.21", t: "Import réservé, en-tête de la Liste", items: [
    ["Import du planning réservé aux admins", "Le bouton d'import n'apparaît plus pour les autres comptes.", "admin"],
    ["En-tête de la Liste", "Le filet sombre entre Chef de Projet et Gamme disparaît."],
  ] },
  { v: "146.22", t: "Pool de turbines", items: [
    ["Onglet Turbines (Manager)", "Pool 100LT / 20LT avec date de MàD, attribution et ré-attribution en direct aux PJ ou au SAV.", "admin"],
    ["Roue et injecteur par nom", "Nom pris dans une liste ; case cochée = réservé pour la turbine, décochée = disponible.", "admin"],
    ["Stock virtuel sur 12 semaines", "Turbines arrivées, libres et attribuées, avec alertes avant les tests et le départ.", "admin"],
    ["Import Excel des turbines", "Un fichier simple (type, date ou semaine, réf., quantité) met le pool à jour chaque semaine ; modèle téléchargeable.", "admin"],
  ] },
  { v: "146.23", t: "Certifications, prix et pénalités", items: [
    ["Certification dans la fiche synthèse", "Liste déroulante de certifications créées par vous, chacune avec sa couleur ; visibles dans l'en-tête de la fiche."],
    ["Prix de la fiche et dates contractuelles", "Prix par fiche, livraison contractuelle / prévue en plus de la MaD ORC.", "admin"],
    ["Pénalités de retard", "% par semaine, période de grâce, jalon de départ (MaD ORC, livraison) et plafond ; calcul automatique selon les dates.", "admin"],
    ["Plusieurs fiches par PJ", "Total du PJ affiché et copie des conditions sur les autres fiches (PJ461-1, -2, -3…).", "admin"],
    ["Projets SAV pour les turbines", "Liste de projets SAV créée au fil de l'eau, proposée dans l'attribution des turbines.", "admin"],
  ] },
  { v: "146.24", t: "Turbines en glisser-déposer", items: [
    ["Tableau d'attribution", "Glisser les turbines entre stock, stock virtuel, PJ et projets SAV ; 1 ou 2 turbines par PJ selon la gamme.", "admin"],
    ["Roue et injecteur sur la turbine", "Se glissent comme des sous-ensembles ; alerte rouge s'il manque dans la semaine qui arrive.", "admin"],
    ["Certification dans son propre cadre", "Séparée du cadre Prix & pénalités dans la fiche synthèse."],
    ["Pénalités simplifiées", "Période de grâce en semaines, semaine entamée = semaine entière, plus de dates MES."],
  ] },
  { v: "146.25", t: "Turbines : dates, export, communication", items: [
    ["Cartes projet colorées et plus claires", "Couleur de gamme, état, dates et échéances de la roue / de l'injecteur ; projets expédiés ou installés masqués.", "admin"],
    ["MàD modifiable en direct", "Corrigée sur la turbine, conservée au ré-import tant que le fichier n'a pas changé.", "admin"],
    ["Export / import Excel sans casse", "L'export porte l'attribution ; le ré-import ne touche que type et date.", "admin"],
    ["Pré-remplir depuis le planning", "Turbines à prévoir selon les gammes, datées de l'arrivée des ORC ; ajout par quantité.", "admin"],
    ["À communiquer au responsable turbines", "Liste et message prêt à copier pour les attributions pas encore transmises.", "admin"],
  ] },
  { v: "146.26", t: "Turbines : stock en colonnes, SAV, import", items: [
    ["Stock réel / virtuel côte à côte", "Colonnes multiples, vert pour le stock réel, violet pour le futur ; échéance et retard visibles.", "admin"],
    ["Roues et injecteurs dans la zone", "Ajout direct et choix au clic sur la turbine, en plus du glisser-déposer.", "admin"],
    ["Projet SAV par fenêtre", "Cadre SAVxxx créé depuis le n° du PJ avec la turbine demandée ; suppression réservée au super admin.", "admin"],
    ["Import du fichier du responsable turbines", "Format « Livraisons turbines ORC » reconnu automatiquement, sans toucher aux attributions existantes.", "admin"],
  ] },
  { v: "146.27", t: "Turbines : règles d'arrivée et stock du fichier", items: [
    ["Échéances depuis l'arrivée de la machine", "Turbine à l'arrivée, roue connue 1 semaine avant, injecteur le jour de l'arrivée.", "admin"],
    ["« Complet » seulement si tout est rempli", "Turbines, roues et injecteurs ; sinon la carte liste ce qui manque.", "admin"],
    ["Roue / injecteur seul sur un projet", "Déposable sans turbine ; repris par la turbine à son arrivée.", "admin"],
    ["Stock réel / virtuel d'après le Google Sheet", "Import direct : livré = réel, à venir = virtuel ; projets expédiés ou installés ignorés.", "admin"],
  ] },
  { v: "146.28", t: "Fiche par zones, turbines repliables, export responsable", items: [
    ["Fiche de synthèse en 4 zones", "Pilotage, Planning, Finance, Suivi en pleine largeur, empilés."],
    ["Certification comme le N° de série", "Élément d'en-tête à côté du S/N, sans cadre à part."],
    ["Prix de la fiche d'init.", "Zone Finance : prix de la fiche d'initialisation (objectif de marge), pénalités, achats, paiements.", "admin"],
    ["Turbines : PJ repliés, 2/3 PJ – 1/3 SAV", "Nom du PJ seul, mois en cours ouvert ; SAV à droite.", "admin"],
    ["Export au format du responsable", "Même fichier que l'import avec vos MàD, ré-importable.", "admin"],
  ] },
  { v: "147", t: "Fiche en colonnes, stock turbines réel", items: [
    ["Fiche de synthèse en colonnes", "Chaque zone en 3 ou 4 colonnes côte à côte : fiche beaucoup plus courte."],
    ["Certification machine en liste déroulante", "Dans l'en-tête de la fiche, avec son libellé."],
    ["Stock virtuel = appros attendus", "Turbines du fichier du responsable, 12 semaines ; estimations du planning hors stock.", "admin"],
    ["SAV411-1", "Le nom du cadre SAV garde le tiret du PJ.", "admin"],
  ] },
  { v: "148", t: "Stock « À venir », certification en couleur, CODIR", items: [
    ["Stock « À venir »", "Toutes les turbines du fichier du responsable jusqu'en mars ; « virtuel » renommé ; livrées = stock réel.", "admin"],
    ["Certification machine en couleur", "Pastille à la couleur de la certification, liste colorée."],
    ["CODIR : pénalités et fiche d'init.", "Montants dans chaque page PJ et dans la synthèse, sur une page."],
  ] },
  { v: "149", t: "@mentions, pénalités activées, rapport CdP complet", items: [
    ["Taguer un manager (@)", "Dans le fil de commentaires de la fiche, avec suivi « traité »."],
    ["Pénalités activées par le client", "Case à cocher ; plafond et unité sur la même ligne."],
    ["Rapport CdP : fiche complète", "Prix de la fiche d'init., livraison, pénalités, certification."],
  ] },
  { v: "150", t: "Composants, livraison contractuelle, Tf final", items: [
    ["Liste des composants gérable", "Ajouter, renommer, réordonner, retirer ; ajout rapide dans chaque fiche."],
    ["Livraison à côté de la MaD ORC", "Dates de livraison (transport inclus) dans Contrat & roadmap."],
    ["Tf final", "Remplace « Fin projetée » une fois le projet expédié."],
    ["Pénalités compactes, en rouge si activées", "Bloc plus court ; la case passe au rouge."],
    ["CODIR sans doublons", "Plus de répétition du montant ni du % payé ; vocabulaire « fiche d'init. » supprimé."],
  ] },
  { v: "151", t: "État et présence client/NOBO dans la Liste, privés masqués", items: [
    ["État modifiable dans la Liste", "Les administrateurs changent l'état d'un PJ directement dans le tableau."],
    ["Présence client / NOBO dans la Liste", "Éditeur flottant : client, NOBO ou les deux, une date chacun dans la période de tests."],
    ["Commentaires privés masqués", "Cachés à l'ouverture d'un PJ ; bouton « Afficher les privés (n) »."],
  ] },
  { v: "152", t: "Taguer partout, cloche de notifications", items: [
    ["@ dans tous les commentaires", "Fenêtre projet de la Liste et page Commentaires, en plus de la fiche Manager."],
    ["Cloche dans l'en-tête", "Compteur des demandes où l'on est cité, « Ouvrir la fiche » et « ✓ Traité »."],
    ["Prévenir par e-mail", "Case optionnelle : e-mail préparé dans la messagerie de l'auteur."],
  ] },
  { v: "153", t: "Taguer comme sur Gmail", items: [
    ["Saisie @ avec suggestions", "Flèches + Entrée ; la liste complète des personnes n'est plus affichée."],
    ["Tous les comptes déjà connectés", "Registre planning/knownUsers alimenté à chaque connexion."],
    ["Cloche pour tous", "Messages privés toujours réservés aux managers."],
  ] },
  { v: "154", t: "Onglet Tests, chef de projet prévenu", items: [
    ["Manager › Tests", "Testeurs, affectation aux périodes de tests, tests FAT interne / client / NOBO."],
    ["Chef de projet notifié", "Chaque commentaire sur son PJ arrive dans sa cloche."],
    ["Tag @ sans managers", "Seuls les comptes déjà connectés sont suggérés."],
  ] },
  { v: "155", t: "Page Tests à gauche, fiches par machine", items: [
    ["Page Tests dans le rail de gauche", "Administrateurs + testeurs de la liste (consultation)."],
    ["Fiches de test par machine", "Modèle de la checklist FAT : qui teste, présence, tests à réaliser."],
    ["Planning des testeurs", "Frise sur 6 semaines, « À affecter », chevauchements."],
    ["Dates client / NOBO", "Lecture seule dans cette page (Liste uniquement)."],
  ] },
  { v: "156", t: "Tag @ par prénom, testeurs et choix des tests", items: [
    ["Fenêtre de suggestions", "Recherche sur le prénom seulement, avatar + nom + adresse, comme Gmail."],
    ["Testeurs : cocher / décocher", "Un testeur affecté choisit les tests de sa machine et commente."],
  ] },
  { v: "157", t: "Tests en consultation, message dans la fenêtre @", items: [
    ["Testeurs en lecture seule", "Seuls les administrateurs cochent / décochent les tests et commentent."],
    ["Fenêtre @ vide expliquée", "Message si personne d'autre ne s'est encore connecté ou si aucun prénom ne correspond."],
  ] },
  { v: "158", t: "Menu Manager en rail, Ctrl K", items: [
    ["Rail latéral groupé", "Pilotage / Projets / Admin, sous-onglets en accordéon, réductible (mémorisé sur le poste)."],
    ["Aller à… (Ctrl K)", "Recherche d'un onglet, d'un sous-onglet ou d'un PJ, avec les 3 derniers choix."],
    ["Fil d'Ariane et fondu", "Position toujours visible, transition douce à chaque changement d'écran."],
  ] },
  { v: "159", t: "Menu libellé, Ctrl K partout, fiche en pop-up", items: [
    ["Menu principal libellé", "Groupes Planning / Suivi, réductible en icônes (mémorisé sur le poste)."],
    ["Ctrl K sur toutes les pages", "Pages et fiches PJ ; loupe dans l'en-tête."],
    ["Fiche en volet ou en pop-up", "Choix personnel, dans la fiche ou dans les réglages d'affichage."],
    ["Icône Manager", "Bouclier avec coche ; case « e-mail » des commentaires retirée."],
  ] },
  { v: "160", t: "Étiquette Client + NOBO", items: [
    ["Tuile Tests de la fiche PJ", "L'étiquette de présence ne déborde plus."],
  ] },
  { v: "161", t: "Couleurs « Ardoise »", items: [
    ["Fond gris froid, bleu acier", "Thème par défaut plus sobre (clair et sombre)."],
    ["Une rampe de couleurs", "États et étapes : bleu marine → bleu → sarcelle → vert ; rouge réservé au retard."],
  ] },
  { v: "162", t: "Accueil « Aujourd'hui » et finitions", items: [
    ["Page d'accueil", "Chiffres animés, mentions à traiter, mes projets, prochains départs, ce qui a bougé."],
    ["Actions rapides", "Clic droit ou ⋯ sur une ligne de la liste : ouvrir, commenter, copier le n°, changer l'état (admin)."],
    ["Gantt", "Zoom continu (Ctrl + molette), regroupement par projet, aperçu enrichi."],
  ] },
  { v: "163", t: "Palette B, accueil par profil, liste explicite", items: [
    ["Couleurs", "Étapes plus marquées, liseré coloré sur les cadres, mode sombre plus clair."],
    ["Accueil par profil", "Blocs selon manager / chef de projet / testeur, réglables avec « Personnaliser »."],
    ["Liste", "Bulles au survol (étapes, écart de départ, avancement) et liseré d'état sur la ligne."],
    ["Cohérence", "Roboto partout, en-tête commun, densité compacte par défaut."],
  ] },
  { v: "164", t: "Couleurs sur le texte, liste redimensionnable", items: [
    ["Couleurs d'état", "N° de PJ, pourcentage et barre aux couleurs de l'état (fiches synthèse, accueil)."],
    ["Liste des projets", "Colonne de gauche redimensionnable (poignée) et repliable en mini-liste."],
    ["Accessibilité", "Lien d'évitement, tri annoncé, poignée au clavier."],
  ] },
  { v: "165", t: "Fiche pleine largeur, accessibilité partout", items: [
    ["Fiche synthèse", "Pleine largeur quand la liste de gauche est réduite."],
    ["Accessibilité", "Champs, listes et boutons nommés ; zones de clic élargies ; plus de texte sous 11 px."],
    ["Manager", "Un titre de page sur chaque onglet."],
  ] },
  { v: "166", t: "Calendrier réparé", items: [
    ["Calendrier", "Ne plante plus à l'ouverture quand le zoom mémorisé est illisible."],
  ] },
  { v: "167", t: "Calendrier fluide", items: [
    ["Calendrier", "Seules les colonnes visibles sont dessinées : ouverture rapide, plus de blocage."],
    ["Survol et commentaires", "Ne redessinent plus tout le calendrier."],
  ] },
  { v: "168", t: "Calendrier instantané, Manager plus lisible", items: [
    ["Calendrier", "Seules les machines et dates visibles sont dessinées."],
    ["Manager", "Causes de retard lisibles dans tous les thèmes, couleurs du thème dans les graphiques."],
    ["Accessibilité", "Volet « Déclarer un retard » au clavier (Échap), état des boutons de choix annoncé."],
  ] },
  { v: "169", t: "Un accueil plus direct", items: [
    ["À traiter", "Mentions, tests et dérives réunis dans un seul bloc, une pastille par ligne."],
    ["Départs", "Colonne à droite avec accès au calendrier."],
    ["Parcours", "Machines ouvertes par étape sur une seule barre."],
  ] },
  { v: "170", t: "Calendrier recentré, tout au clavier", items: [
    ["Calendrier", "Semaine passée à gauche, 3 semaines à venir à droite ; commentaires par jour retirés."],
    ["Clavier", "Filtres, listes et lignes utilisables avec Tab et Entrée ; Échap ferme les fenêtres."],
  ] },
  { v: "171", t: "Liste, Gantt et fiche plus lisibles", items: [
    ["Liste", "Vue d'ensemble en barres triées, en-tête du tableau allégé."],
    ["Gantt", "Une couleur par niveau d'écart, trait du planning initial."],
    ["Fiche projet", "En-tête PJ + nom + état, informations clés, étapes en une barre."],
  ] },
  { v: "172", t: "Calendrier sans bulles, étapes nommées", items: [
    ["Calendrier", "Plus d'infobulle au survol ; chaque jour affiche son étape, abrégée si la colonne est étroite."],
  ] },
  { v: "173", t: "Nouveau style « Atelier »", items: [
    ["Style", "Fond crème, menu marine avec repère jaune, grands titres et chiffres ; anciens thèmes toujours disponibles."],
    ["Accueil et liste", "N° de PJ en plaques, couleur d'état sur chaque ligne, chiffres animés."],
    ["Transitions", "Fondus, barres qui se remplissent, désactivés si l'ordinateur demande moins d'animations."],
  ] },
  { v: "174", t: "Gantt, Calendrier et fiche au style « Atelier »", items: [
    ["Plaques", "N° de PJ en plaques dans le Gantt et le Calendrier."],
    ["Commandes", "Boutons actifs et « Aujourd'hui » en bleu marine."],
    ["Fiche projet", "Grande plaque, nom du projet en titre, onglets soulignés."],
  ] },
  { v: "175", t: "Le style « Atelier » sur tout le site", items: [
    ["Suivi et Manager", "Plaques de PJ, intitulés d'atelier et grands chiffres sur Modifications, Commentaires, Tests et Manager."],
  ] },
  { v: "176", t: "Vue d'ensemble compacte, accès à la fiche synthèse", items: [
    ["Liste", "Camemberts colorés de retour, en plus compact ; plaques de PJ sur fond clair."],
    ["Fiche synthèse", "Bouton dans la fiche projet pour ouvrir la fiche synthèse (admins)."],
    ["Thèmes", "Forêt et Cuivre retirés."],
  ] },
  { v: "177", t: "Nouvelles couleurs, police et icônes", items: [
    ["Couleurs", "Nouvelle palette pour les étapes, états, gammes et alertes, sur toutes les pages."],
    ["Police", "Cabinet Grotesk (titres, chiffres) et Satoshi (texte)."],
    ["Icônes", "Famille Phosphor partout."],
  ] },
  { v: "178", t: "Plus de place pour le contenu", items: [
    ["En-tête", "Grand titre retiré ; la barre s'efface au défilement, seul le logo reste."],
    ["Liste", "Vue d'ensemble repliée automatiquement en descendant."],
    ["Manager", "Fiche synthèse plein écran, sous-pages au survol des icônes ; Pilotage aligné."],
  ] },
  { v: "179", t: "Écran de connexion et en-tête allégé", items: [
    ["Connexion", "Nouvel écran en un clic ; session fermée chaque soir à minuit."],
    ["En-tête", "Logo en haut du menu ; informations d'import réservées aux admins."],
  ] },
  { v: "180", t: "Messages clairs et planning plus lisible", items: [
    ["Messages", "Notifications discrètes au lieu des fenêtres bloquantes ; bandeau si les données ne sont plus synchronisées."],
    ["Liste", "Vues prêtes Atelier et Direction dans le menu Colonnes."],
    ["Gantt et calendrier", "Prochain jalon mis en avant ; abréviations rappelées dans la légende."],
  ] },
  { v: "181", t: "Des mouvements plus fluides", items: [
    ["Animations", "Fondu entre les vues, lignes et barres qui arrivent, retour au clic ; courtes et désactivables."],
  ] },
  { v: "182", t: "Nouveau thème « Salle de contrôle »", items: [
    ["Thèmes", "Salle de contrôle (ardoise dense, écran d'atelier) en plus d'Atelier et Ardoise ; fin de l'effet en relief."],
  ] },
  { v: "183", t: "ORDO & OPS – BU ORC", items: [
    ["Nom", "Nouveau nom du site et sous-titre, partout."],
    ["Titres", "Titres de page plus grands, sans sur-titre."],
    ["Connexion", "Carte du monde en fond ; nouvel écran après connexion ; thème Atelier retiré."],
  ] },
  { v: "184", t: "Un Gantt lisible", items: [
    ["Gantt", "Barres découpées par étape, écart écrit en clair, planning initial en pointillés, lignes alignées."],
  ] },
  { v: "185", t: "Thème mixte, titres en couleur, droits des admins", items: [
    ["Thème", "Ardoise : clair gris froid, sombre marine et or ; par défaut."],
    ["Titres", "Une couleur de trait par page ; camemberts animés, totaux en gras."],
    ["Admins", "Mêmes droits que le super admin, sauf le Cash in."],
  ] },
  { v: "186", t: "Une page Tests par semaine", items: [
    ["Tests", "Colonnes par semaine, une carte par machine, avancement des tests."],
    ["Volet de détail", "Testeurs et tests à cocher une fois réalisés."],
  ] },
  { v: "187", t: "Les testeurs renseignent leurs tests", items: [
    ["Tests", "Statut par test (en cours, réussi, échec) avec nom, date et heure ; gamme sur les cartes."],
    ["Titres", "Plus grands ; plus de titre répété sur la page Tests."],
  ] },
  { v: "188", t: "Un accueil pour chaque rôle", items: [
    ["Accueil", "Testeur, chef de projet, chef d'atelier, direction : chacun ses blocs."],
    ["Notifications", "Nouvelles affectations aux tests dans la cloche, ajout à l'agenda Google."],
    ["Manager", "Personnes et rôles : rôle et PJ de chaque compte."],
  ] },
  { v: "189", t: "Tests en pop-up, calendrier et fiche PDF signée", items: [
    ["Tests", "Fiche de la machine en pop-up central ; signature des testeurs ; fiche PDF au format ENOGIA."],
    ["Calendrier", "Deux semaines par testeur, avancement dans les barres, affectation par glisser-déposer."],
  ] },
  { v: "190", t: "Fiches par chef de projet, fiche PJ plus claire", items: [
    ["Fiche PJ", "En-tête sur une ligne, parcours en 5 étapes, chiffres clés, actions en bas."],
    ["Fiches projet", "Liste par chef de projet, vue d'ensemble de tous ses projets."],
  ] },
  { v: "191", t: "Menus discrets, projets EPC, plusieurs chefs de projet", items: [
    ["Menus", "Repliés par défaut, ouverts au survol."],
    ["Projets", "Plusieurs chefs de projet ; pastille EPC avec le chef de projet ORC ; expédiées masquées."],
    ["Accueil", "Réglé par personne dans le Manager ; chiffres du Cash in pour la direction."],
  ] },
  { v: "192", t: "Des couleurs d'état bien distinctes", items: [
    ["Couleurs", "Nouvelle palette d'état, étiquettes Client / NOBO, camemberts plus contrastés."],
  ] },
  { v: "193", t: "Le Cash in intégré au site", items: [
    ["Cash in", "Chiffres, À traiter, jalons et volet d'édition dans le Manager ; import et export Excel."],
  ] },
  { v: "194", t: "Cash in complet dans le site", items: [
    ["Cash in", "Vues Projets, Cash par mois et Écarts intégrées."],
  ] },
  { v: "195", t: "Menu, signatures en image, accueil plus fluide", items: [
    ["Menu", "Mini-barre ; la flèche l'ouvre en entier."],
    ["Tests", "Signature : nom, fonction et image ; PDF simplifié."],
    ["Accueil", "Tuiles dimensionnées et apparition plus douce."],
  ] },
  { v: "196", t: "Un espace Manager plus aéré", items: [
    ["Manager", "Un seul menu, en-tête commun, sous-pages en onglets, filtres repliés, liste des fiches en tiroir."],
  ] },
  { v: "197", t: "Un seul thème, tests plus compacts", items: [
    ["Thème", "Un thème unique (clair Ardoise, sombre Salle de contrôle)."],
    ["Tests", "Machines sur deux lignes, proportionnées au contenu."],
    ["Liste", "Point de dérive retiré ; chef ORC pour les projets EPC."],
  ] },
  { v: "198", t: "Le tableau du Cash in, comme dans l'artefact", items: [
    ["Cash in", "Grand tableau modifiable au format de l'artefact, dans le site."],
  ] },
  { v: "199", t: "Le détail d'un PJ se déplie dans la Liste", items: [
    ["Liste", "Détail déplié sous la ligne, à la place du pop-up et du volet."],
  ] },
  { v: "200", t: "Fiche PDF en trois pages, tests terminés", items: [
    ["Tests", "PDF : page de garde, informations machine, résultats et validation ; colonne « Terminés »."],
  ] },
  { v: "201", t: "La fiche suiveuse, des cadres à la bonne taille", items: [
    ["Liste", "Détail en fiche suiveuse : étapes nommées, infos utiles, trois actions."],
    ["Tous les écrans", "Cadres proportionnés au contenu."],
  ] },
  { v: "202", t: "Fiche PJ en pop-up central, PV de debug au format ENOGIA", items: [
    ["Liste", "Fiche au centre avec flou, ouverture et fermeture animées."],
    ["Tests", "PV de debug machine interne au format du modèle ENOGIA."],
  ] },
  { v: "203", t: "Une seule fiche PJ, qui explique où en est la machine", items: [
    ["Fiche PJ", "Même fenêtre partout ; avancement, étape expliquée, sous-étapes, mini-frise, pastilles."],
  ] },
  { v: "204", t: "Le planificateur, rien que pour vous", items: [
    ["Planificateur", "Onglet réservé : ordre, dates, durées, liens, forçages, charge ; modèles par gamme."],
  ] },
  { v: "205", t: "La page Tests prend vie", items: [
    ["Tests", "Bandeau « Au banc maintenant », barre découpée test par test, fil des derniers résultats."],
  ] },
  { v: "206", t: "Le planificateur repart de vos dates", items: [
    ["Planificateur", "Reprise des dates du planning ; heures manquantes estimées par gamme pour la charge."],
  ] },
  { v: "207", t: "Les tests en grand calendrier", items: [
    ["Tests", "Calendrier de 3 semaines à la place des colonnes ; barres par machine, venues client / NOBO, fériés."],
  ] },
  { v: "208", t: "Un planificateur plus lisible", items: [
    ["Planificateur", "Charge collée en bas, capacité par semaine, libellés sur les barres, couloirs et liste réglables, mode sombre."],
  ] },
  { v: "209", t: "La page Tests en grille", items: [
    ["Tests", "Planning des bancs (une ligne par machine), Par testeur sur la même grille, catalogue en tableaux."],
  ] },
  { v: "210", t: "Cash in pour les chefs de projet, tous les PJ dans les bancs", items: [
    ["Cash in", "Ouvert aux admins, bloc sur leur accueil ; plus de sauvegarde / reprise JSON."],
    ["Tests", "Tous les PJ en ligne, colonnes PJ · gamme · testeur · client · NOBO · tests."],
  ] },
  { v: "211", t: "Planificateur : nouveaux PJ et tâches, 2 bancs, liens en deux clics", items: [
    ["Planificateur", "Nouveau PJ avec tâches et ressources, ajout et ordre des tâches, Packing, 2 bancs, liens en deux clics, clic droit pour se déplacer."],
  ] },
  { v: "212", t: "Un Manager plus simple, Cash in à portée de clic", items: [
    ["Menu", "Cash in et Turbines dans le menu de gauche ; sous-menus du Manager en surimpression."],
    ["Manager", "Machines ORC (S/N, chef, pays, état) ; Point hebdo dans Fiche projet ; Personnes, rôles et accès ; plus de Suivi ni d'Imports."],
  ] },
  { v: "213", t: "Les jours de production se règlent dans le Calendrier", items: [
    ["Calendrier", "Clic sur un jour : fermer l'atelier ou retirer la production de PJ ; Gantt coupé et charge recalculée."],
  ] },
  { v: "214", t: "Planificateur : lignes plus basses, liens en tirant, phase et ressource", items: [
    ["Planificateur", "Hauteur des lignes du Gantt, lien en tirant une barre sur une autre, phase et ressource modifiables sur chaque tâche."],
  ] },
  { v: "215", t: "KPI : un tableau de pilotage", items: [
    ["KPI", "Synthèse : 5 chiffres, PJ à risque, charge des 6 semaines, portefeuille par état."],
  ] },
  { v: "216", t: "Les pages KPI parlent la même langue", items: [
    ["KPI", "Charge, Dérives, Avancement, Retards : mêmes chiffres clés que la Synthèse, classements à une couleur, graphiques nets."],
  ] },
  { v: "217", t: "Cash in et Turbines en pages, un Manager mieux rangé", items: [
    ["Menu", "Cash in et Turbines sont des pages du site."],
    ["Manager", "Machines ORC sur une page avec la présence ; Pilotage / Projets / Réglages regroupés ; Retards › Analyse."],
    ["Import", "Les PJ absents du planning initial sont signalés après un import."],
  ] },
  { v: "218", t: "Un clic sur la tuile d'un PJ, et le planificateur suit", items: [
    ["Calendrier", "Clic sur la tuile d'un PJ : pas de production ce jour, fiche, fermeture ; le planificateur allonge les tâches et retire la charge."],
  ] },
  { v: "219", t: "KPI : charge du planificateur, camemberts, Explorer", items: [
    ["KPI", "Charge d'après le planificateur ; répartitions en camemberts ; sous-page Explorer."],
  ] },
  { v: "220", t: "ENOGIA – BU ORC", items: [
    ["Site", "Nouveau nom « ENOGIA – BU ORC » et nouveau sous-titre."],
  ] },
  { v: "221", t: "Machines ORC réparé, fiches regroupées, liens plus simples", items: [
    ["Manager", "Machines ORC réparé ; fiches regroupées par PJ (PJ461-1, -2…) avec synthèse commune."],
    ["Calendrier", "Fiche du PJ avec un bouton « production ce jour »."],
    ["Planificateur", "Fenêtre de liens à listes ; slots libres masqués ; Cash in, Turbines et Planificateur réservés au propriétaire."],
  ] },
  { v: "222", t: "Disposez vos cadrans", items: [
    ["Accueil, KPI, Tests", "Cadrans déplaçables et redimensionnables, disposition gardée sur le poste."],
  ] },
  { v: "223", t: "Isothermes sur l'accueil", items: [
    ["Accueil", "Courbes isothermes légères en coin, en clair et en sombre."],
  ] },
  { v: "224", t: "Bancs d'essai, zoom du planificateur, résumé des projets à plusieurs machines", items: [
    ["Planificateur", "Zoom (− + et Ctrl + molette), fenêtre Bancs d'essai (une machine par banc), charge masquable, barre compacte, liens d'un rond à l'autre réparés, insertion d'une tâche qui reprend les liens."],
    ["Manager", "KPI et Personnes et site réservés au propriétaire ; résumé en tête des fiches communes."],
    ["Cadrans", "Disposition réservée au propriétaire, glisser en direct, largeur au bord droit."],
  ] },
  { v: "225", t: "Un fond léger pour chaque page", items: [
    ["Toutes les pages", "Motif discret par page (cycle ORC, tuyauterie, traces de mesure, isothermes, rotor)."],
  ] },
  { v: "226", t: "Page Production turbines", items: [
    ["Production turbines", "Nouvelle page réservée (propriétaire + comptes autorisés) : accueil, planning turbines / arbres / pièces, stocks roues et injecteurs, gamme et durées."],
    ["Planificateur", "Bancs d'essai : « Allouer automatiquement » en un clic."],
    ["Cadrans", "Le cadran se saisit n'importe où et suit la souris."],
  ] },
  { v: "227", t: "Production turbines : fiches corrigées, kit pour le directeur", items: [
    ["Production turbines", "Éléments enregistrés rouverts correctement ; kit d'échange avec le Claude du directeur de production turbines."],
  ] },
  { v: "228", t: "États plus clairs, planificateur (priorité, archives), cadrans sobres", items: [
    ["États", "Fabrication fournisseurs (ex-Fabrication FNR), Design en cours (ex-Non désignée)."],
    ["Planificateur", "Priorité par PJ, archives (expédiés masqués), tableau des couloirs masquable, plus de pointillés, plus d'alerte après l'allocation des bancs."],
    ["Production turbines", "Une erreur dans la page ne touche plus le reste du site ; contrôle de version des retours du kit."],
  ] },
  { v: "229", t: "Un accueil pour chaque poste", items: [
    ["Accueil", "5 accueils par poste (chef de projet, testeur, chef d'atelier, directeur production turbines, autres) avec leur phrase ; disposition figée par poste, réglée par le propriétaire, catalogue « Ajouter un cadran »."],
  ] },
  { v: "230", t: "Cadrans libres, états modifiables, bancs et couloirs", items: [
    ["Cadrans", "Placement libre et hauteur réglable (bord bas, bord droit, coin)."],
    ["États", "Fabrication/Montage Fournisseurs ; états existants renommables, recolorables, avec explication."],
    ["Planificateur", "⚠ des bancs sans PJ masqués ni tests terminés ; priorité à gauche, Priorité et S/N masquables ; charge alignée en Couloirs."],
  ] },
  { v: "231", t: "Tout se fait sur le site, accueils de chaque poste visibles", items: [
    ["Planning", "Plus d'import MS Project ni de planning initial ; publication depuis le Planificateur ; journal des publications."],
    ["Accueil", "Choix de l'accueil d'un poste et de la personne vue (propriétaire) ; catalogue des cadrans par page du site."],
    ["Tests", "Machine expédiée = tests faits."],
    ["Fond", "Papier millimétré, motif annoté, second motif."],
  ] },
  { v: "232", t: "Le site s'appelle « BU ORC – Pilotage »", items: [
    ["Nom du site", "BU ORC – Pilotage (ex-ENOGIA – BU ORC)."],
  ] },
  { v: "233", t: "Un fond plus discret", items: [
    ["Fond", "Papier millimétré + un seul motif pâle sans texte (T-s, Mollier h-s ou rotor) ; papier millimétré très léger sur les tableaux."],
    ["Barre du haut", "Plus de « N unités · Mis à jour le … · N PJ modifiés »."],
  ] },
  { v: "234", t: "Le site s'appelle « Cockpit ORC »", items: [
    ["Nom du site", "Cockpit ORC (« Cockpit » en gras, « ORC » au surligneur) ; ex-BU ORC – Pilotage."],
  ] },
  { v: "235", t: "Plus de cadrans, disposition commune, règles de sécurité", items: [
    ["Cadrans", "7 nouveaux cadrans (expédiées, visites, banc de la semaine, états, départs par mois, fermetures, raccourcis) ; accueil « Autres personnes » enrichi."],
    ["Disposition", "KPI et Tests : disposition partagée (planning/profiles.pageLayouts), réglée par le propriétaire seul."],
    ["Sécurité", "firestore.rules (comptes @enogia.com, droits par document) + SECURITE.md, à publier dans la console."],
  ] },
  { v: "236", t: "Le site s'appelle « Cockpit BU ORC »", items: [
    ["Nom du site", "Cockpit BU ORC (« BU ORC » au surligneur) ; ex-Cockpit ORC."],
  ] },
  { v: "237", t: "Nouvelle adresse du site", items: [
    ["Adresse", "cockpit-bu-orc.github.io/ENOGIA (compte GitHub cockpit-BU-ORC, dépôt ENOGIA) ; ex-planning-enogia-bu-orc.github.io/planning-enogia-2026."],
  ] },
  { v: "238", t: "Personnes, rôles et responsable des testeurs", items: [
    ["Responsable des testeurs", "Rôle resptest : page Tests et accueil avec les machines de tous les testeurs ; avancement des tests modifiable."],
    ["Personnes et rôles", "Retirer / Rétablir (profil removed) ; « Coller une liste » d'adresses @enogia.com."],
    ["Mentions", "Personnes de planning/profiles taguables avant leur première connexion ; personnes retirées exclues."],
  ] },
  { v: "239", t: "Les PJXX ne comptent nulle part", items: [
    ["PJXX", "isEstimatePj élargi (PJXX, PJ4XX…) ; exclus de planToRows, diffRows, summarizeChanges, diffPlans, atelierPhases (charge) et de toutes les pages (dataWithOverrides).", "admin"],
  ] },
  { v: "240", t: "Cloche en rouge", items: [
    ["Cloche", "MentionBell : icône, pastille et compteur en T.red600 (texte de la pastille en T.card) quand il y a des demandes."],
  ] },
  { v: "241", t: "Projets EPC : chef de projet EPC, chef ORC en soutien", items: [
    ["EPC", "chefsOf : chefProjet + autres chefs, jamais chefOrc (remplace la règle V197) ; orcSupportOf ; pastille EPC sans nom ; « soutien ORC » dans les fiches ; libellé « Chef de projet ORC en soutien »."],
  ] },
  { v: "242", t: "Vidéo de présentation à la connexion", items: [
    ["Vidéo", "TutoVideo.js : profiles.tutoVideo { id, url, until, title } réglé dans Manager › Réglages › Nouveautés ; ouverture une fois par personne (localStorage enogia_tuto_seen_<id>_<adresse>), revue depuis la cloche (MentionBell, sans compter dans la pastille) jusqu'à la date de fin ; lien Drive, YouTube ou .mp4."],
  ] },
  { v: "243", t: "Machines livrées = machines expédiées", items: [
    ["Machines livrées", "countShippedYTD compte l'état « Expédiée » (départ dans l'année) ; departedNotShipped (départ passé, pas « Expédiée », hors PJXX) signalé sous le chiffre de la Liste et dans l'accueil."],
  ] },
  { v: "244", t: "Lecteur vidéo et réglage des nouveautés", items: [
    ["Vidéo toujours fermable", "La fenêtre de la vidéo est dimensionnée sur la hauteur de l'écran ; le bouton « Fermer » reste visible pendant la lecture."],
    ["Un seul réglage du pop-up Nouveautés", "Manager › Réglages › Nouveautés : on coche les lignes, on les reformule sur place, on ajoute des lignes libres ; « Enregistrer » corrige sans réafficher, « Publier » réaffiche à tous. Plus de numéro de version dans le pop-up.", "admin"],
  ] },
  { v: "245", t: "Tout voir avec un affichage agrandi", items: [
    ["Conseil de zoom", "Quand Windows agrandit l'affichage (125 %, 150 %), un bandeau indique le zoom du navigateur (Ctrl et −) qui redonne toutes les colonnes ; il disparaît une fois le zoom fait ou avec « Compris »."],
  ] },
  { v: "246", t: "KPI refaits (maquettes Claude Design)", items: [
    ["KPI › Synthèse", "Production, départs du mois, PJ en retard sur l'initial, charge 4 semaines, livrées cette année ; PJ à risque avec la pastille d'état ; charge en heures avec les dates ; portefeuille en barre à 100 %.", "admin"],
    ["KPI › Semaines", "Les 8 prochaines semaines en colonnes : charge atelier face à la capacité, départs avec leur dérive, machines au banc, et « À décider » (semaines en surcharge, plus forte dérive).", "admin"],
    ["KPI › Dérives", "En tête : « N machines partiront plus tard que prévu », classement des plus fortes dérives (clic = fiche), départs des 30 prochains jours, dérive moyenne et retards déclarés.", "admin"],
  ] },
  { v: "247", t: "Ouvertures et fermetures harmonisées", items: [
    ["Fenêtres", "Une seule ouverture (240 ms, sans rebond) et une seule fermeture (170 ms) pour toutes les fenêtres ; menus et sélecteurs en 160 ms."],
    ["Clavier", "Tab reste dans la fenêtre ouverte ; à la fermeture, le focus revient sur le bouton qui l'avait ouverte."],
  ] },
  { v: "248", t: "Fond flouté et cascades au même rythme", items: [
    ["Fond des fenêtres", "Toutes les fenêtres qui bloquent la page floutent légèrement l'arrière-plan ; jamais les menus."],
    ["Apparitions", "Les cadrans de l'accueil et les lignes des tableaux apparaissent au même rythme partout (40 ms d'écart, 200 ms au plus)."],
  ] },
  { v: "249", t: "Fenêtres vérifiées une par une", items: [
    ["Volet « Déclarer un retard »", "Il s'ouvre de nouveau en pleine hauteur, depuis la droite, avec un fond qui s'efface en douceur."],
    ["Fiche de tests", "Elle s'ouvre en haut, en-tête visible."],
    ["États des machines", "La fenêtre s'ouvre sur son titre au lieu de défiler jusqu'au champ du bas."],
    ["Fonds des fenêtres", "États, feux, saisie multiple, composants, rapport CODIR, Cash in, SAV, écran atelier : le fond se fond et se floute, seule la fenêtre monte."],
  ] },
  { v: "250", t: "Critique design : un sens par pastille, cadrans entiers", items: [
    ["Pastille « +N j »", "La pastille rouge est réservée à l'écart avec le planning initial ; le décalage dû à la dernière mise à jour s'affiche « ↻ +N j » sur fond gris (expliqué dans la légende du Calendrier)."],
    ["Cadrans entiers", "Sur l'accueil et la page Tests, un cadran n'est plus coupé avec une barre de défilement : il prend la hauteur de son contenu."],
    ["Chiffres de l'accueil", "Même règle que les KPI : vert pour les machines livrées, rouge pour les PJ en retard, encre sinon."],
  ] },
  { v: "251", t: "Gantt épuré (maquette Claude Design)", items: [
    ["Départ initial", "Un losange gris marque le départ prévu au planning initial ; un pointillé de la couleur de l'écart le relie au départ actuel."],
    ["En-tête", "Deux lignes seulement : le mois, puis la semaine et la date de son lundi."],
  ] },
  { v: "252", t: "Cash in pour les admins, commentaires, première connexion", items: [
    ["Cash in pour les admins", "Les admins ouvrent le Cash in (page, pastille de la fiche, blocs de l'accueil).", "admin"],
    ["Prévu jusqu'à fin 2026", "Dans « À traiter » du Cash in : toutes les factures à émettre et les encaissements attendus d'ici le 31 décembre, mois par mois, avec les totaux.", "admin"],
    ["Supprimer un commentaire", "Les admins suppriment un commentaire avec une simple confirmation, sans code.", "admin"],
    ["Vidéo de présentation", "Ouverte d'elle-même à la connexion, elle se ferme bien avec « Fermer »."],
    ["Première connexion", "Plus de bandeau « connexion aux données interrompue » : les données se chargent après la connexion Google."],
  ] },
  { v: "253", t: "Calendrier affiné (maquette Claude Design)", items: [
    ["Production en bande", "La production est une bande continue sur les semaines ou les jours, avec sa date de fin au début."],
    ["Jalons en pastilles", "Arrivée, tests, fin de production et départ sont des pastilles ; client et NOBO aux tests, deux ronds « C » et « N »."],
  ] },
  { v: "254", t: "Couloirs éditables, chefs ORC, cloche des projets modifiés", items: [
    ["Couloirs du planificateur", "Un clic sur une tâche ouvre une fenêtre : début, fin, durée en jours ouvrés et charge en heures, ou libérer la date imposée.", "admin"],
    ["Fiches projet", "Les chefs de projet affichés et les regroupements « Par chef » sont les chefs ORC ; pour un projet EPC, le chef EPC est indiqué en mention.", "admin"],
    ["Cloche", "Un chef de projet est prévenu quand une publication du planning modifie un de ses projets (nouveau, départ repoussé ou avancé, dates modifiées)."],
  ] },
  { v: "255", t: "Livraison prévue calculée, demandes en tête des commentaires, journal des modifications", items: [
    ["Livraison prévue", "Avec une durée de transport dans la fiche, la livraison prévue = fin projetée + transport, recalculée à chaque publication ; mention « date de livraison, transport compris ».", "admin"],
    ["Commentaires", "En tête de page, les demandes qui attendent une réponse (personnes citées avec @ qui n'ont pas marqué « traité »), avec Répondre et Marquer traité ; Kanban et Fil en dessous."],
    ["Modifications", "Le journal des publications à gauche, le détail à droite avec une phrase qui résume (départs, plus grands écarts, ajouts et retraits)."],
  ] },
  { v: "256", t: "Cash in au format artefact", items: [
    ["Cash in", "Le Cash in s'ouvre au format de l'artefact d'origine (mêmes données) ; « Prévu jusqu'à fin 2026 » y est aussi ; « Cash in du site » reste à un clic.", "admin"],
  ] },
  { v: "257", t: "Turbines par PJ, Cash in unique", items: [
    ["Turbines par PJ", "Une feuille dans l'onglet Turbines : pour chaque PJ, le type de turbine, la quantité, la ou les roues et le ou les injecteurs prévus.", "admin"],
    ["Cash in", "Un seul Cash in (le format d'origine) ; « Prévu jusqu'à fin 2026 » est dans le cadran « À traiter », à côté de « Mois prochain ».", "admin"],
  ] },
  { v: "258", t: "Planificateur : publication, annonces, dates imposées", items: [
    ["Publication", "Les jours sans production de chaque PJ sont pris en compte à la publication : les dates publiées sont celles affichées.", "admin"],
    ["Annonces", "À la publication, on coche les changements annoncés aux utilisateurs ; les heures ne le sont pas par défaut.", "admin"],
    ["Modèles par gamme", "Ils ne s'appliquent qu'aux PJ dont la production n'a pas commencé.", "admin"],
    ["Début d'une tâche", "On voit ce qui fixe le début (lien, date imposée, ordre de passage) et on choisit le début en gardant les liens du PJ.", "admin"],
  ] },
  { v: "259", t: "Bancs en frise, nivellement réglable, clic droit pour se déplacer", items: [
    ["Bancs d'essai", "Frise des 2 bancs l'un au-dessus de l'autre ; on glisse une machine sur l'autre banc pour l'y affecter.", "admin"],
    ["Nivellement", "On choisit la période et la capacité avant de niveler la charge atelier.", "admin"],
    ["Se déplacer", "Clic droit maintenu et glisser : fait défiler la zone sous la souris, partout sur le site."],
    ["Machines livrées", "Comptées depuis mai (et non depuis le 1er janvier)."],
    ["Répartitions", "Les camemberts indiquent toutes les valeurs, sans regroupement « Autres »."],
  ] },
  { v: "260", t: "Bancs dans le temps, retards contractuels, Cash in lié au planning, agenda des testeurs", items: [
    ["Bancs d'essai", "Sur la frise, on glisse une machine à gauche ou à droite pour changer la date de ses tests (liens gardés).", "admin"],
    ["Retards contractuels", "L'aperçu de publication signale les PJ qui dépassent leur date contractuelle, avec les pénalités estimées.", "admin"],
    ["Cash in lié au planning", "Un jalon peut suivre le départ ou les tests ; quand le planning bouge, le Cash in propose de mettre la date de facturation à jour.", "admin"],
    ["Agenda des testeurs", "Les périodes de banc de chaque testeur se téléchargent en fichier .ics pour Outlook ou Google Agenda."],
  ] },
  { v: "261", t: "Réorganisation du code", items: [
    ["Sous le capot", "Le code principal du site est réorganisé (lectures des données, filtres de la Liste) ; rien ne change à l'écran.", "admin"],
  ] },
  { v: "262", t: "Page Achats / Appro", items: [
    ["Achats / Appro", "Nouvelle page (menu Gestion) pour suivre l'appro des composants des ORC, PJ par PJ : commandes, livraisons prévues, retards sur la date de besoin.", "admin"],
  ] },
  { v: "263", t: "Glisser-déposer plus fluide", items: [
    ["Glisser-déposer", "Dans Tests › Par testeur, le tableau des turbines et le planificateur, l'élément suit la souris, la cible s'allume, et il revient à sa place si on lâche ailleurs (Échap annule)."],
    ["Planificateur", "Dans les Couloirs, la barre suit la souris en continu puis se pose sur son jour ; dans les Bancs d'essai, elle glisse jusqu'à sa nouvelle place.", "admin"],
    ["Menus", "Les menus s'ouvrent depuis le bouton cliqué."],
  ] },
  { v: "264", t: "Checklist de debug", items: [
    ["Checklist de debug", "Dans la fiche de tests de chaque machine : la checklist de debug à cocher ligne par ligne (OK / NOK), à signer, et à exporter en Word au format de la procédure."],
  ] },
  { v: "265", t: "Fiche d'un PJ à onglets, dates des fiches projet, liaisons Cash in", items: [
    ["Fiche d'un PJ", "Nouvelle fiche : étape et départ en une ligne, barre de parcours, onglets Résumé, Tests et Commentaires ; dates clés, livraison prévue et état des tests et de la checklist en un coup d'œil."],
    ["Dates des fiches projet", "Un tableau sépare le contrat, le planning initial (figé) et la prévision actuelle (mise à jour à chaque publication) pour la fin projetée (MàD ORC) et la livraison sur site client.", "admin"],
    ["Liaisons Cash in", "Jalon par jalon : « réparti » (divisé entre les machines) ou « machines cochées » (montant entier sur une machine ou paiement unique du contrat), avec des exemples.", "admin"],
  ] },
  { v: "266", t: "Production turbines : gammes 100 kW et 20 kW, roues, reconditionnement", items: [
    ["Production turbines", "Retour de Jérémie : une gamme 100 kW et une gamme 20 kW séparées, lots de roues à équilibrer, turbines reconditionnées avec contrôles OK / NOK, consommation des pièces par étape.", "admin"],
  ] },
  { v: "267", t: "Un seul onglet Turbines", items: [
    ["Turbines", "Un seul onglet : la production turbines (seul endroit où l'on saisit turbines, roues et injecteurs) et les besoins des ORC, calculés à partir d'elle.", "admin"],
    ["Turbines › Besoins des ORC", "Pour chaque PJ en cours : turbines nécessaires d'après la gamme, turbines attribuées (champ « Affaire »), date de fin prévue et ce qui coince ; stocks de roues et d'injecteurs.", "admin"],
  ] },
  { v: "268", t: "Import des données de production ouvert à l'équipe turbines", items: [
    ["Turbines › Production", "Le bouton « Importer des données (JSON) » est disponible pour toutes les personnes qui ont accès à la production turbines.", "admin"],
  ] },
  { v: "269", t: "Sous-étapes au clic, dates contractuelles calculées", items: [
    ["Fiche d'un PJ", "Un clic sur une étape du parcours (Montage méca…) affiche de nouveau ses sous-étapes."],
    ["Fiches projet · contrat", "Échéance du contrat = T0 + une durée en semaines ; case « Livraison sur site client (avec transport) » et nombre de jours : la MàD ORC contractuelle se calcule toute seule.", "admin"],
    ["Fiches projet · dates", "MàD ORC et livraison sur site : date contractuelle, prévisionnelle (mise à jour à chaque publication) et effectuée, avec l'écart au contrat.", "admin"],
  ] },
  { v: "270", t: "Turbines : besoins PJ et SAV, turbines glissées, roue et injecteur", items: [
    ["Turbines › Besoins ORC et SAV", "Les PJ en cours et les besoins SAV d'un côté, les turbines disponibles de la production de l'autre : glissez une turbine sur un besoin. Une turbine prête sort du stock de la production (avec un injecteur).", "admin"],
    ["Turbines › Production", "Nouvel encart « Demandes ORC et SAV » : date, turbine, roue et injecteur attendus, turbines déjà attribuées.", "admin"],
    ["Fiches projet", "Turbine (2 × 100 kW, 100 kW, 20 kW, 2 × 40 kW), roue et injecteur, choisis dans les listes de la production turbines.", "admin"],
    ["Fiche d'un PJ", "Les sous-étapes de l'étape en cours sont toujours affichées ; cliquez sur une autre étape pour voir les siennes."],
    ["Notifications", "Un clic sur un commentaire de la cloche ouvre la fiche du PJ sur ses commentaires."],
    ["Tests · checklist de debug", "Les cases cochées sont bien enregistrées."],
  ] },
  { v: "271", t: "Cloche plus visible, « Vu » sur les commentaires, besoins turbines refaits", items: [
    ["Cloche", "« N à traiter » écrit à côté de la cloche ; elle tinte à chaque nouvelle demande et un aperçu de la mention s'affiche quelques secondes."],
    ["Commentaires", "Quand on vous cite : « Vu » montre à l'auteur que vous l'avez pris en compte, « Traité » quand c'est réglé. Les deux sont visibles de tous."],
    ["Turbines › Besoins ORC et SAV", "Chaque turbine attendue est un emplacement turbine + roue + injecteur ; glissez-y les turbines (prêtes avec roue, sans roue, en fabrication), les roues et les injecteurs du stock : le stock de la production se met à jour.", "admin"],
    ["Fiches projet", "Turbine choisie sur des cartes, roue et injecteur en pastilles avec leur stock, nombre de bouchages de l'injecteur.", "admin"],
  ] },
  { v: "272", t: "Checklist de debug en PDF, section Turbine compacte", items: [
    ["Tests · checklist de debug", "« Exporter en PDF » : même mise en page que le modèle (A4 paysage), à enregistrer en PDF depuis la fenêtre d'impression. L'export Word est retiré."],
    ["Fiches projet · Turbine", "Section plus compacte : turbine, roue et injecteur sur trois lignes courtes.", "admin"],
  ] },
  { v: "273", t: "Besoins turbines en plateaux, fiches projet plus lisibles", items: [
    ["Turbines › Besoins ORC et SAV", "Chaque turbine attendue est un plateau turbine · roue · injecteur ; la pièce prévue est écrite dans son logement et s'allume en vert quand on glisse la bonne. « Remplir automatiquement » propose le stock (annulable). Toucher une tuile puis un logement marche aussi.", "admin"],
    ["Fiches projet", "Onglets collés en haut (Pilotage, Planning, Machine, Finance, Suivi), chiffres clés sous l'en-tête, zone Machine (S/N, certification, tests, turbine), « Enregistré » après chaque saisie, feux plus grands.", "admin"],
  ] },
  { v: "274", t: "Bilan mensuel des KPI, roues imposées, fiches sans trous", items: [
    ["KPI › Bilan mensuel", "Ce qui a été fait les deux derniers mois et ce qui est prévu ce mois-ci et le suivant (départs, fins de production, tests, arrivées), avec l'écart à l'initial et une note par mois.", "admin"],
    ["Turbines › Besoins", "Turbines prêtes avec roue et sans roue séparées ; une turbine ou une roue d'une autre référence que celle prévue est refusée avec un message. Couleurs ORC (marine) et SAV (violet), drapeaux.", "admin"],
    ["Fiches projet", "Les blocs se rangent en colonnes sans trous ; textes harmonisés ; livraison sur site : « en transport, non confirmée » avec la date estimée, puis « confirmée ».", "admin"],
  ] },
  { v: "275", t: "Vue CODIR compacte, jalons par mois, fiches mieux remplies", items: [
    ["KPI › Dérives", "Résumé « PJ tenus à date, par étape » (compact, prêt pour une capture), choix des machines (toutes, en cours, expédiées) pour toute la vue CODIR, graphiques des arrivées, tests, fins de production et départs par mois, cadrans resserrés.", "admin"],
    ["KPI › Bilan mensuel", "Graphique des départs, tests terminés et arrivées sur les quatre mois.", "admin"],
    ["Fiches projet", "Planning : contrat à gauche, frise des jalons à droite ; Machine et Finance côte à côte.", "admin"],
  ] },
  { v: "276", t: "Période de la vue CODIR, fiche projet plus compacte", items: [
    ["KPI › Dérives", "Vue CODIR : choix des mois pris en compte (mois promis au planning initial) — Tout, année en cours, 6 derniers mois, mois passés, ou du … au …", "admin"],
    ["Fiches projet", "Statut global en une ligne par axe, indicateurs clés sur une rangée, frises plus basses, jalons de paiement payés repliés.", "admin"],
  ] },
  { v: "277", t: "Fiche projet resserrée", items: [
    ["Fiches projet", "Finance sur toute la largeur en trois colonnes, Machine à côté de Suivi, section Turbine plus basse, composants plus serrés, actions et mitigations : les deux premières ouvertes, le reste derrière « Afficher tout ».", "admin"],
  ] },
  { v: "278", t: "Répartition des machines, alertes KPI, checklist de debug modifiable", items: [
    ["KPI › Synthèse", "Camemberts de répartition des machines (état, gamme, pays, chef de projet ; en cours, expédiées ou toutes), bloc « À surveiller », méthode de calcul de chaque chiffre au survol du « i ».", "admin"],
    ["Tests · checklist de debug", "« Modifier la liste » : retirer une ligne ou en ajouter une, pour cette machine seulement, ou pour toutes (modèle commun, administrateurs). Les lignes retirées se rétablissent."],
  ] },
  { v: "279", t: "Objectifs chiffrés sur tous les KPI", items: [
    ["KPI", "Chaque sous-onglet dit la question à laquelle il répond, sa période et sa méthode, et met ses chiffres face à des objectifs (PJ tenus à date, dérive moyenne, charge, jalons du mois tenus, machines expédiées) : vert si tenu, rouge avec l'écart sinon. Bouton « Objectifs » pour les régler.", "admin"],
  ] },
  { v: "280", t: "Page Checklists, période des objectifs, vue CODIR corrigée", items: [
    ["Tests › Checklists", "Modèle de la checklist de debug : importer un Word au format du modèle ou un tableau collé depuis Excel, ajouter, modifier, déplacer ou supprimer des sections et des contrôles. Il ne se modifie plus depuis un PJ.", "admin"],
    ["KPI", "Objectifs calculés sur la période choisie : mois dernier, mois en cours, 3 derniers mois, année, ou du … au ….", "admin"],
    ["KPI › Dérives", "Vue CODIR : « Mois dernier » ne prend plus que les jalons promis le mois dernier (l'ancien « Mois passés » prenait tous les mois précédents).", "admin"],
  ] },
  { v: "281", t: "Refonte des KPI : réponse, preuve, action", items: [
    ["KPI", "Chaque sous-onglet commence par la réponse en une phrase, calculée sur le planning publié, puis les chiffres face aux objectifs (barre, trait d'objectif, écart) et un graphique choisi pour la question, enfin « À faire » avec les PJ concernés. « Voir en tableau » sur chaque graphique ; l'ancien contenu reste dessous en « Détail ».", "admin"],
    ["KPI › Explorer", "Une mesure (machines, départs, arrivées, tests terminés, fins de production) par mois, gamme, pays, chef de projet ou état, en barres triées.", "admin"],
  ] },
  { v: "282", t: "Confort : cibles plus grandes, textes plus lisibles, une seule capacité atelier", items: [
    ["Partout", "Les petits boutons ont une zone de clic d'au moins 28 × 28 px (sans changer leur dessin) ; les textes de 11 px passent à 12 px, ceux de 12,5 px à 13 px ; les initiales des avatars ne descendent plus sous 9 px.", "all"],
    ["Accueil et KPI", "Une seule capacité atelier : celle du planificateur (175 h par semaine s'il n'y a pas de plan). L'accueil compte aussi les jours sans production, comme les KPI.", "admin"],
  ] },
  { v: "283", t: "Pages plus lisibles : Liste, Planificateur, Gantt, Retards, Personnes", items: [
    ["Liste", "La vue d'ensemble tient en une ligne de chiffres ; « Répartitions » déplie les quatre graphiques. Le tableau commence plus haut.", "all"],
    ["Gantt", "La légende est en haut, toujours visible ; chaque machine tient sur deux lignes (le n° de série s'affiche au survol), on en voit davantage.", "all"],
    ["Planificateur", "Une seule barre d'outils avec les menus « Affichage », « Outils » et « ＋ Ajouter » ; la charge atelier est repliée en une ligne (« Déplier » pour le graphique).", "owner"],
    ["Retards", "Une cause sans retard devient une bande étroite avec « + » : toutes les autres tiennent à l'écran.", "admin"],
    ["Personnes et site", "Une ligne par personne, filtres par rôle ; les accès Manager ont leur propre onglet « Accès ».", "owner"],
  ] },
  { v: "284", t: "Cash in et accueil plus faciles à lire", items: [
    ["Cash in", "Bouton « Haut de page » en bas à droite dès qu'on a défilé d'un écran ; cases à cocher plus grandes.", "admin"],
    ["Accueil", "Chiffres clés plus lisibles ; le cadran Tests tient en une ligne de chiffres (au banc, sans testeur, échecs, en retard, conflits).", "all"],
  ] },
  { v: "285", t: "Cloche plus juste, mode sombre automatique, lecture améliorée", items: [
    ["Cloche", "Le rouge et « à traiter » ne comptent plus que ce qui vous attend (cité, affecté aux tests). Les projets modifiés par le planning s'affichent en gris, comme des mises à jour.", "all"],
    ["Apparence", "Nouveau choix « Auto » : le Cockpit passe en clair ou en sombre comme votre ordinateur (réglage par défaut).", "all"],
    ["Accueil et Liste", "« Expédiées depuis mai » au lieu de « livrées » (livrée = arrivée chez le client) ; les chiffres s'affichent directement, sans compter depuis zéro.", "all"],
    ["Partout", "Police des boutons harmonisée, liens et initiales plus contrastés, texte complet au survol des noms coupés ; au téléphone, la ligne de chiffres de la Liste ne chevauche plus le bouton.", "all"],
  ] },
  { v: "286", t: "Un seul système de design : formes, boutons, polices, bulles", items: [
    ["Partout", "Les infos au survol s'affichent dans une bulle maison : plus rapide à la souris, et maintenant aussi au clavier (Tab) et d'un appui au doigt.", "all"],
    ["Partout", "Trois arrondis seulement (petit, contrôle, cadre), une seule couleur pour l'action principale, et des étiquettes dans la même police que le texte.", "all"],
    ["Planificateur", "Sur un écran plus étroit, la barre d'outils passe sur deux lignes au lieu de cacher ses menus.", "owner"],
  ] },
  { v: "287", t: "Fenêtres du Planificateur au clavier", items: [
    ["Planificateur", "Les fenêtres Publier, Modèles par gamme, Historique, Plan vierge, Nouveau PJ, Nouvelle tâche et Niveler se ferment avec Échap, reçoivent le focus clavier et s'ouvrent comme les autres fenêtres du site.", "owner"],
  ] },
  { v: "288", t: "Actions plus sûres : confirmations claires, brouillon, annulation", items: [
    ["Partout", "Les confirmations s'ouvrent dans une fenêtre du site : la question, sa conséquence, et un bouton qui nomme l'action (« Retirer les pénalités », « Supprimer l'étape »…) ; pour une suppression, Entrée ne valide pas par mégarde.", "all"],
    ["Fiches projet", "« ＋ Définir les pénalités » ouvre un brouillon : rien n'est enregistré ni compté avant « Enregistrer les pénalités ».", "admin"],
    ["Fiches projet", "Après chaque enregistrement, « Annuler » reste proposé 5 secondes à côté de « ✓ Enregistré ».", "admin"],
  ] },
  { v: "289", t: "Démarrage plus rapide", items: [
    ["Partout", "Le site se charge presque deux fois plus vite à la connexion : le Planificateur, l'espace Manager, Tests, Turbines, Achats, le Cash in et les autres grandes pages ne se chargent qu'à leur première ouverture.", "all"],
    ["Tests", "Le planning des bancs s'affiche sans animer chaque barre de machine en même temps.", "all"],
  ] },
  { v: "290", t: "Rapport CODIR : la réponse et les décisions d'abord", items: [
    ["Rapport CODIR", "La synthèse commence par la réponse en une phrase, puis « À décider aujourd'hui » (3 sujets au plus, reformulables avant l'export), 4 chiffres et le tableau. Chaque page PJ dit en une phrase où en est la machine, puis où en est-on · ce qui coince · ce qu'on fait, et le contrat sur une ligne.", "admin"],
    ["Rapport CODIR", "Texte plus lisible : 5 tailles, casse normale, couleurs de texte foncées (le gabarit ENOGIA ne change pas).", "admin"],
    ["KPI", "Dérives et Bilan mensuel : le détail est replié derrière un bouton ; les écarts en vert sont plus lisibles.", "admin"],
  ] },
  { v: "291", t: "Boutons et textes harmonisés", items: [
    ["Fiches projet, Tests, Retards", "Mêmes boutons partout : une seule action principale pleine (encre), les autres bordées, mêmes hauteurs et mêmes arrondis.", "admin"],
    ["Partout", "Les fiches et le Manager utilisent la même échelle de texte (12 · 13 · 14 · 16 px).", "all"],
  ] },
  { v: "292", t: "Jours sans production : même date de fin, charge répartie", items: [
    ["Planificateur", "Un jour sans production (Calendrier) ne repousse plus la fin de la production du PJ : ses heures se répartissent sur ses autres jours de production.", "owner"],
    ["Planificateur", "Bandeau : les modifications du brouillon (dont celles du calendrier de production) n'apparaissent dans le Gantt, le Calendrier et la Liste qu'après « Publier ».", "owner"],
    ["Calendrier", "Le menu « Production du … » rappelle l'effet sur le planning et le moment où le Gantt change.", "admin"],
    ["Planificateur", "Mêmes couleurs d'étape que le Gantt ; une tâche ajoutée prend la couleur de sa phase et son nom reste lisible dans la liste.", "owner"],
    ["Liste", "Les chiffres se comptent à nouveau depuis zéro ; plus de mention « départ passé pas encore Expédiée ».", "all"],
  ] },
  { v: "293", t: "Achats / Appro refait par le responsable achats", items: [
    ["Achats / Appro", "Nouvelle page : fiches machine (projets), nomenclatures, articles, fournisseurs, PO, configuration ; rétro-planning des commandes (besoin − marge − délai fournisseur − transport).", "admin"],
    ["Achats / Appro", "Réglages : connexion Odoo préparée pour importer les PO (la clé API reste sur le serveur, jamais dans la page).", "owner"],
    ["Planificateur", "Un jour sans production au début de la production en recule le début ; la fin ne change pas.", "owner"],
  ] },
  { v: "294", t: "Synchronisation Odoo des PO", items: [
    ["Achats / Appro", "Les commandes d'achat d'Odoo arrivent dans l'onglet PO chaque nuit et sur « Synchroniser maintenant » (après la mise en service du serveur).", "admin"],
  ] },
  { v: "295", t: "Synchronisation Odoo débloquée", items: [
    ["Achats / Appro", "Une demande de synchronisation restée sans réponse plus de 5 minutes ne bloque plus le bouton « Synchroniser maintenant ».", "admin"],
  ] },
  { v: "296", t: "Compte rendu de la synchronisation Odoo", items: [
    ["Achats / Appro", "Le compte rendu dit combien de commandes et de lignes ont été lues dans Odoo, et pourquoi des lignes ont été écartées (pas de fiche machine, pas de n° de projet), avec des exemples.", "admin"],
  ] },
  { v: "297", t: "Réglages des achats ouverts au responsable achats", items: [
    ["Achats / Appro", "Les personnes qui ont accès à la page voient aussi Réglages (marge, connexion Odoo, synchronisation) ; la liste d'accès reste au propriétaire.", "admin"],
  ] },
  { v: "298", t: "Kits Achats et Production turbines réparés", items: [
    ["Kits", "Les kits envoyés au responsable achats et au directeur de production turbines s'ouvrent de nouveau dans Claude ; le kit Achats a des données d'exemple à jour et simule la synchronisation Odoo.", "owner"],
  ] },
  { v: "299", t: "Besoins turbines : onglets ORC / SAV, cartes et frise", items: [
    ["Turbines", "Besoins ORC et SAV en deux onglets, une carte par besoin : roue et injecteur en grand, numéro de série en petit.", "owner"],
    ["Turbines", "Turbine allouée (bleu) ou installée (vert, avec sa date) : bouton « Marquer installée ».", "owner"],
    ["Turbines", "Date de disponibilité de chaque turbine (estimée pour un emplacement vide) et écart avec le besoin, sur une petite frise.", "owner"],
  ] },
  { v: "300", t: "Besoins turbines compacts : une seule feuille, états lisibles", items: [
    ["Turbines", "Production et Besoins ORC et SAV : deux grands boutons avec leurs chiffres (en fabrication, prêtes ; à attribuer, en retard).", "owner"],
    ["Turbines", "ORC et SAV dans la même feuille (filtre Tout · ORC · SAV), cartes compactes : une turbine par ligne, trois colonnes à l'écran.", "owner"],
    ["Turbines", "Chaque roue, injecteur et turbine montre son état : pointillé à attribuer, teinté et coché attribué, vert installé, rouge refusé.", "owner"],
    ["Turbines", "Stock : roues et injecteurs d'abord, puis turbines prêtes avec roue, sans roue, en fabrication. Une turbine sans roue s'alloue, la roue reste à poser.", "owner"],
  ] },
  { v: "301", t: "Besoins turbines : noms complets, ordre de besoin, stock lisible", items: [
    ["Turbines", "Chaque besoin porte son rang (ordre de besoin par date) ; cartes ORC bleu-gris pâle, SAV violet pâle.", "owner"],
    ["Turbines", "Noms complets des roues, injecteurs et turbines (sur deux lignes si besoin), avec le détail : montée, prise dans le stock, bouchages, prête, fin prévue.", "owner"],
    ["Turbines", "« Marquer installée » dès qu'une turbine est allouée ; s'il manque une pièce, le site le demande avant.", "owner"],
    ["Turbines", "Stock : injecteurs regroupés par référence avec leurs variantes ; turbines prêtes affichées par leur roue ; une turbine qui a déjà sa roue ne touche pas au stock de roues.", "owner"],
  ] },
  { v: "302", t: "Besoins turbines : priorité modifiable, par mois, installée verrouillée", items: [
    ["Turbines", "Ordre de priorité modifiable (▲ ▼ dans le mois) ; il sert aussi aux dates estimées et à « Remplir automatiquement ». Cartes regroupées par mois.", "owner"],
    ["Turbines", "Turbine installée : sa roue et son injecteur sont verrouillés, on ne peut plus agir que sur la turbine.", "owner"],
    ["Turbines", "Plus de frise : « Turbine disponible le …, besoin le … » avec la marge ou le retard. Fonds ORC bleu léger, SAV violet léger ; la configuration passe dans le bouton ⋯.", "owner"],
    ["Turbines", "Stock en trois sections séparées : roues équilibrées, injecteurs, turbines libres.", "owner"],
  ] },
  { v: "303", t: "Besoins turbines : titres de mois collants en verre dépoli", items: [
    ["Turbines", "Barre d'outils et titres de mois en verre dépoli, collés en haut pendant que les cartes défilent dessous ; les logements à remplir s'enfoncent légèrement à l'appui. Le stock reste visible à gauche.", "owner"],
  ] },
  { v: "304", t: "Menu par métier : Travailler, Suivre, Régler", items: [
    ["Menu", "Un seul menu en trois rubriques : Travailler (Aujourd'hui, Planning, Tests, Turbines, Achats), Suivre (Projets, Finance, Pilotage, Commentaires), Régler (Calendrier de production, Personnes et site)."],
    ["Planning", "Liste, Gantt, Calendrier, Planificateur et Modifications sont réunis sous « Planning », avec des onglets en haut de la page."],
    ["Menu", "L'Espace Manager n'est plus une entrée à part : ses pages sont dans Projets, Pilotage et Régler.", "admin"],
  ] },
  { v: "305", t: "Accès par rôle et par page", items: [
    ["Accès", "Nouvelle page Régler › Accès : un rôle par personne, et pour chaque rôle un niveau par page (Masqué, Lecture, Modifier, Admin), avec l'aperçu du menu.", "owner"],
    ["Accès", "Les nouveaux accès ne s'appliquent qu'après « Activer » ; d'ici là, chacun garde ses droits d'avant.", "owner"],
    ["Menu", "Chacun ne voit dans le menu que les pages permises par son rôle (une fois les accès activés)."],
  ] },
  { v: "306", t: "Menu masqué, sélecteur de vues, sombre graphite", items: [
    ["Menu", "Le menu se cache comme la barre des tâches Windows : il apparaît quand la souris touche le bord gauche, avec ☰ en haut ou Ctrl + B. « Épingler le menu » le garde ouvert."],
    ["Menu", "Les sous-pages d'une entrée se déplient sous elle (page active, ou au survol)."],
    ["Planning", "Liste, Gantt et Calendrier se choisissent dans un sélecteur à côté du titre (touches 1, 2, 3) ; Planificateur et Modifications sont des boutons à part."],
    ["Thème", "Mode sombre en gris neutres (graphite) au lieu de l'ardoise bleue."],
  ] },
  { v: "307", t: "Le même sélecteur de vues partout", items: [
    ["Navigation", "Tests, Turbines, Projets, KPI, Retards, Calendrier de production et Personnes et site changent de vue avec le même sélecteur que le Planning."],
    ["Menu", "Les vues de Tests et de Turbines sont aussi dans le menu de gauche."],
    ["Projets", "Fiches projet, Point hebdo et Machines ORC réunis sous « Projets »."],
  ] },
  { v: "308", t: "Accès plus simples : Rôles, puis Accès par page", items: [
    ["Accès", "Sous-page Rôles : créer, renommer, supprimer un rôle ; voir ses membres, en ajouter, en retirer.", "owner"],
    ["Accès", "Sous-page Accès par page : un rôle à la fois, un niveau pour chaque page et chaque sous-page, copie depuis un autre rôle, aperçu du menu.", "owner"],
  ] },
  { v: "309", t: "La fiche d'un PJ montre sa turbine et ses achats", items: [
    ["Fiche d'un PJ", "Onglet et tuile Turbine : turbines attribuées, roue, injecteur, installée, date de disponibilité face au besoin."],
    ["Fiche d'un PJ", "Onglet et tuile Achats : lignes par statut, commandes (PO) avec leur livraison et leurs retards."],
  ] },
  { v: "310", t: "Calendrier : vue Mois ; la fiche d'un PJ ouvre ses tests", items: [
    ["Calendrier", "Vue Mois : le mois sur une page, jalons en plaques pleines, production et tests chaque jour en plaques claires, « + N autres » pour déplier un jour."],
    ["Fiche d'un PJ", "Clic sur la tuile Tests : la page Tests s'ouvre sur la fiche de tests du PJ (si vous avez accès à Tests)."],
  ] },
  { v: "311", t: "Briques communes : survols, pastilles, puces", items: [
    ["Site", "Survols du menu, de la Liste, du Gantt, du Calendrier et des Commentaires en CSS : plus fluides, et rien ne reste allumé sous le doigt sur tablette."],
    ["Site", "Pastilles et puces de choix dessinées une seule fois et réutilisées (fiche d'un PJ, accueil, fiches projet, séries, personnes)."],
  ] },
  { v: "312", t: "Calendrier en barres continues, début de production, départ modifiable", items: [
    ["Calendrier", "Vues Jour et Semaine : une barre par machine (réception, production, tests, packaging) avec les dates écrites ; visites client / NOBO en étiquettes ; planning initial derrière un bouton."],
    ["Liste", "Nouvelle colonne « Début prod » (date du planificateur, après publication) ; aussi dans la fiche d'un PJ, le Gantt et le Calendrier."],
    ["Planning", "Les admins changent la date de départ dans la Liste (crayon) ou dans la fiche d'un PJ ; elle est reprise dans le planificateur."],
  ] },
  { v: "313", t: "Tableaux et filtres communs", items: [
    ["Site", "En-têtes de tableau, lignes et filtres dessinés une seule fois : KPI, fiches projet, point hebdo, modifications, tests, Cash in prévu."],
  ] },
  { v: "314", t: "Tablette et écran tactile ; menu Opérations, Gestion, Administration", items: [
    ["Site", "Densité « Auto » : confortable sur tablette et écran tactile (boutons et lignes de 44 px), compacte à la souris."],
    ["Site", "Au doigt : un toucher sur une entrée du menu déplie ses sous-pages, un toucher sur une bulle d'info l'ouvre."],
    ["Menu", "Rubriques renommées : Opérations, Gestion, Administration."],
    ["Liste", "La colonne « Début prod » est entre Arrivée et Tests."],
  ] },
  { v: "315", t: "Page « À traiter » et S/N automatiques", items: [
    ["À traiter", "Nouvelle page « À traiter » (menu Opérations) : demandes à valider, mentions, affectations aux tests, puis informations. La cloche y mène et ne compte que ce qui attend une action."],
    ["Machines ORC", "S/N prévus d'après l'ordo (année d'arrivée · n° dans l'année · gamme, ex. 2026-034-180), affichés en italique ; « Attribuer les S/N » les fixe à l'arrivée des machines.", "admin"],
  ] },
  { v: "316", t: "Commentaires dans Opérations", items: [
    ["Menu", "Commentaires passe dans la rubrique Opérations."],
  ] },
  { v: "317", t: "Commentaires plus simples et réactions", items: [
    ["Commentaires", "Une liste des machines et le fil du PJ choisi ; filtres À répondre, Mes PJ et Tous (direction et admins). Un chef de projet voit ses PJ et les fils où on le cite."],
    ["Réactions", "Réagissez à un commentaire d'un emoji (👍 ✅ 👀 🙏 🎉 ❗), sur la page Commentaires et dans la fiche d'un PJ."],
    ["Envoyer à…", "Un même message peut partir sur plusieurs PJ depuis le fil (remplace la sélection multiple et le Kanban)."],
  ] },
  { v: "318", t: "Production turbines : mise à jour de Jérémie", items: [
    ["Turbines", "Production : charge de l'équipe (personnes × heures), lancements lissés sur cette capacité, banc d'essai commun aux deux gammes avec ordre de passage, attentes de table et de banc dans les dates prévisionnelles, retards par étape, cadrans de l'accueil réordonnables, export et import des données."],
  ] },
  { v: "319", t: "Réactions à la place de Vu / Traité, version anglaise", items: [
    ["Commentaires", "Plus de boutons « Vu » et « Traité » : quand on vous cite, réagissez d'un emoji ; la demande se ferme et l'auteur voit votre réaction."],
    ["Langue", "Drapeaux FR / EN en haut à droite : le site passe en anglais (menu, Commentaires, À traiter, états des machines ; les autres pages suivent)."],
  ] },
  { v: "320", t: "Stock des turbines, priorités, S/N en un clic", items: [
    ["Turbines", "Besoins ORC et SAV : stock dans l'ordre turbines prêtes avec roue, sans roue, roues, injecteurs, en fabrication ; chaque section se replie. Le n° de priorité se clique pour l'échanger avec un autre besoin, même d'un autre mois."],
    ["Machines ORC", "« ✓ Oui » à côté d'un S/N proposé pour le garder, aussi dans la page À traiter.", "admin"],
    ["Administration", "« Personnes et accès » réunit Personnes, Rôles et Accès par page ; les Nouveautés et la version passent dans « Réglages du site ».", "admin"],
  ] },
  { v: "321", t: "Vérification automatique des pages", items: [
    ["Qualité", "Chaque page principale est désormais vérifiée automatiquement, en clair et en sombre, avant chaque mise à jour du site.", "admin"],
  ] },
  { v: "322", t: "Anglais : planning, fiches, accueil, tests, turbines", items: [
    ["English", "En anglais, la Liste, le Gantt, le Calendrier, la fiche d'un PJ, Modifications, l'accueil, les Tests, les Turbines (besoins) et les pages d'administration sont traduits."],
  ] },
  { v: "323", t: "Jalons cash liés aux livrables du Produit", items: [
    ["Cash in", "Nouvelle case « Produit » sur chaque jalon : cochez-la quand le jalon dépend d'un livrable du Produit (ex. P&ID).", "admin"],
    ["Accueil", "Le responsable produit voit ces jalons sur son accueil : PJ, projet, jalon, montant, facture initiale et prévue."],
  ] },
  { v: "324", t: "Cloche en pop-up, site plus rapide", items: [
    ["Cloche", "Un clic sur la cloche ouvre ce qui est à traiter (demandes, mentions, affectations, informations) dans un pop-up ; plus de page « À traiter » ni de message à côté de la cloche."],
    ["Rapidité", "Le site s'ouvre plus vite : moins de choses à charger au démarrage."],
  ] },
  { v: "325", t: "Gestion des accès et Réglages", items: [
    ["Administration", "« Gestion des accès » (Personnes, Rôles, Accès par page) avec le même titre et le même sélecteur sur les trois sous-pages ; « Réglages » pour les Nouveautés et la version.", "admin"],
  ] },
  { v: "326", t: "SAV / MES dans le Cockpit", items: [
    ["SAV / MES", "Nouvelle page dans Opérations : tickets (chaque type de demande suit ses étapes), interventions (équipe, dates, préparation, clôture, coûts), planning des équipes et parc (machines, contrats de maintenance)."],
    ["Chefs de projet", "Le planning du SAV en une ligne : cliquez un jour libre pour demander une intervention ; le responsable SAV accepte ou refuse, la réponse arrive dans votre cloche."],
    ["Fiche d'un PJ", "Onglet SAV : tickets, interventions et contrat du PJ, « Demander une intervention »."],
  ] },
  { v: "327", t: "SAV : planning à la semaine ou au mois, fiches plus courtes", items: [
    ["SAV / MES", "Planning des équipes à la semaine ou au mois ; glisser une barre sur un autre jour ou une autre ligne change ses dates ou son technicien."],
    ["SAV / MES", "Ticket et intervention plus courts : la préparation, la clôture, les pièces et les coûts se déplient après la création."],
  ] },
  { v: "328", t: "SAV : deux plannings, étapes du ticket", items: [
    ["SAV / MES", "Deux plannings : « Techniciens » (équipe SAV, barres à glisser) et « Demandes d'intervention » (jours libres, demandes des chefs de projet) ; mois et semaines (S46) en tête de chaque planning."],
    ["SAV / MES", "Ticket : toutes les étapes visibles, l'étape en cours surlignée ; cliquer une étape y place le ticket, « Passer à … » nomme l'étape suivante."],
  ] },
  { v: "329", t: "Achats / Appro : mise à jour d'Alexis", items: [
    ["Achats / Appro", "Synthèse Appro par scope (à commander, à livrer, livrées), avance ou retard de livraison à côté du statut, choix d'une ligne de PO filtré (projet, article, fournisseur), fournisseur des PO repris d'Odoo, options « choisir 1 » à préciser dans les fiches machine."],
  ] },
  { v: "330", t: "SAV : demandes, carte du parc, historique", items: [
    ["SAV / MES", "Planning des demandes : une ligne « Équipe SAV / MES » avec les jours déjà réservés (PJ), un « + » sur chaque jour pour demander une intervention ; la demande apparaît rayée jusqu'à la réponse du responsable SAV, qui la reçoit dans la cloche."],
    ["SAV / MES", "Parc : carte du monde des sites (coordonnées GPS facultatives, sinon centre du pays)."],
    ["SAV / MES", "Reprise de l'historique du fichier SAV (tickets, interventions, parc, contrats) en une fois.", "admin"],
  ] },
  { v: "331", t: "Textes plus légers et plus nets", items: [
    ["Affichage", "Textes en gras allégés partout (titres et étiquettes) ; plus d'étiquettes en majuscules espacées."],
    ["Accueil", "Charge atelier : une phrase quand aucune heure n'est prévue, au lieu de colonnes vides."],
  ] },
  { v: "332", t: "SAV : planning unique, KPI, carte et fournitures", items: [
    ["SAV / MES", "Tableaux triables : un clic sur le nom d'une colonne trie dans un sens, un second clic dans l'autre."],
    ["SAV / MES", "Un commentaire possible à chaque étape d'un ticket."],
    ["SAV / MES", "Un seul planning, qui défile comme le Calendrier (‹ ›, zoom, Aujourd'hui) ; les chefs de projet le voient grisé, jours occupés rayés, sans nom de PJ."],
    ["SAV / MES", "Carte du parc : régions, zoom et déplacement ; le site se place avec la ville et le pays."],
    ["SAV / MES", "Parc : fournitures ENOGIA par projet (ORC, drycooler, conteneur…), à ajouter ou supprimer."],
    ["SAV / MES", "Nouvelle sous-page KPI : affectation de l'équipe, interventions, tickets et coûts."],
  ] },
  { v: "333", t: "Tablette : boutons au doigt et pages resserrées", items: [
    ["Tablette", "Boutons des barres d'outils à 44 px et zones de toucher élargies sur les petites cibles."],
    ["Tablette", "Glisser au doigt dans Tests et le Planificateur."],
    ["Tablette", "Liste : état en pastille compacte ; Turbines › Besoins : stock dans un tiroir en bas de l'écran ; planning des bancs plus large en portrait."],
  ] },
  { v: "334", t: "Turbines : clore un besoin", items: [
    ["Turbines", "Besoins ORC et SAV : « Clore » retire un PJ dont les turbines sont installées ; « Besoins clos » pour le rouvrir."],
  ] },
  { v: "335", t: "Menu plus stable, planning SAV et carte", items: [
    ["Menu", "Les sous-pages ne s'ouvrent plus au survol : un clic sur la petite flèche les déplie ; le menu reste ouvert plus longtemps."],
    ["SAV / MES", "Ticket : un PJ pas encore dans l'ordo peut être saisi."],
    ["SAV / MES", "Planning : samedi et dimanche visibles (sans demande possible), demandes en une seule barre, interventions à planifier en pointillés."],
    ["SAV / MES", "Carte : bulles par pays, liste des sites à côté, fiche au survol."],
  ] },
  { v: "336", t: "Carte routière du parc, tests sur 4 semaines", items: [
    ["SAV / MES", "Carte du parc : vraie carte routière, toujours claire, quel que soit le mode clair ou sombre."],
    ["SAV / MES", "Planning : le nom du PJ d'une demande n'est plus barré."],
    ["Tests", "Le planning des bancs couvre les 4 prochaines semaines."],
  ] },
  { v: "337", t: "Fiche de tests refaite, livret de configuration", items: [
    ["Tests", "La fiche de tests d'une machine se suit étape par étape : qui teste, présence, configuration ORC, checklist de debug, checklist de tests, signature."],
    ["Tests", "Livret de configuration (manuel découpé en chapitres et étapes) : validation, statut OK ou Problème, commentaire, filtres, synthèse des problèmes, exports CSV, JSON et PDF, reprise d'une session."],
    ["Tests", "Checklist de tests au même format que la checklist de debug ; les chefs de projet y ajoutent les demandes spécifiques du client."],
    ["Tests", "Fréquences turbines et vibrations dans la checklist de debug ; signature au doigt ; créneaux des bancs mieux séparés."],
    ["Tests", "Import du manuel Word et réglage des fréquences dans Tests › Checklists.", "admin"],
  ] },
  { v: "338", t: "Bancs séparés, planning des tests qui défile", items: [
    ["Tests", "Planning des bancs : machines regroupées par banc (Banc 1, Banc 2) et défilement sur plusieurs mois, comme les autres calendriers."],
    ["Tests", "Fréquences turbines et vibrations dans la checklist de debug et son PDF."],
    ["SAV / MES", "Carte du parc : noms en français, elle ne passe plus par-dessus le menu."],
    ["Général", "Les pages Turbines, Tests et SAV s'ouvrent plus vite (préchargées en arrière-plan)."],
  ] },
  { v: "339", t: "Écran atelier réparé, objectifs, demandes client dans la fiche projet", items: [
    ["Écran atelier", "L'écran atelier ne se referme plus tout seul ; nouvelle page « Objectifs de la semaine et du mois »."],
    ["Projets", "Fiche projet : demandes spécifiques du client pour le FAT interne ; cochées, elles s'ajoutent à la checklist de tests."],
    ["Réglages", "Les fermetures de l'atelier passent dans Réglages ; l'entrée Calendrier de production est retirée (jours sans production : depuis le Calendrier)."],
    ["Général", "Titres des pages du Manager et de la gestion des accès au même format que les autres pages."],
  ] },
  { v: "340", t: "Clavier, suppressions confirmées, brouillons protégés", items: [
    ["Projets", "Fiche projet : supprimer une action, un plan de mitigation, un composant ou un jalon demande confirmation."],
    ["Général", "Les lignes et cases cliquables s'ouvrent aussi au clavier (Tab, puis Entrée) ; focus visible dans les menus."],
    ["Général", "Le navigateur prévient avant de fermer la page si des accès, une checklist ou des pénalités ne sont pas enregistrés."],
  ] },
  { v: "341", t: "Tablette plus confortable", items: [
    ["Général", "Au doigt : le clavier ne s'ouvre plus tout seul à l'ouverture d'une fenêtre, plus de délai ni de flash gris au toucher."],
    ["Général", "Faire défiler une fenêtre ne fait plus défiler la page derrière ; titres sans mot isolé en fin de ligne."],
  ] },
  { v: "342", t: "La page affichée est dans l'adresse", items: [
    ["Général", "Le bouton Précédent du navigateur revient à la page d'avant ; un lien copié ouvre la même page, la même sous-page et la même fiche de PJ."],
  ] },
  { v: "343", t: "Lisibilité : sombre, gras, chiffres clés", items: [
    ["Calendrier", "Étiquettes Client et NOBO lisibles en mode sombre."],
    ["Général", "Textes en gras ramenés à la graisse du site ; chiffres clés de l'accueil et de la Liste moins grands, le retard sur l'initial mis en avant."],
  ] },
  { v: "344", t: "Finitions : arrondis, gras, couleurs du thème", items: [
    ["Général", "Arrondis, gras et couleurs harmonisés sur tout le site (mêmes règles partout, en clair comme en sombre)."],
    ["Planificateur", "Textes du planificateur plus lisibles : plus de petits caractères ni de majuscules."],
  ] },
  { v: "345", t: "Moins d'effets de verre et de flou", items: [
    ["Général", "Fenêtres sans flou derrière ; barres collées de Turbines › Besoins et onglets de la fiche projet en surface pleine."],
    ["Tests", "Au banc maintenant : avancement en barre au lieu de l'anneau (aussi sur les cartes des besoins turbines)."],
  ] },
  { v: "346", t: "KPI lisibles en sombre, rapports harmonisés", items: [
    ["Pilotage", "KPI : les encadrés « réponse » restaient blancs en mode sombre ; corrigé (et dans Gestion des accès, Checklists, SAV)."],
    ["Projets", "Fiche projet : bouton « Définir les pénalités » et pourcentages de la liste lisibles en sombre ; titres de zones pour les lecteurs d'écran."],
    ["Général", "Rapports CODIR, PV et rapport chef de projet : graisses harmonisées, plus de lignes zébrées."],
  ] },
  { v: "347", t: "Fiche projet : la vue « Cette semaine »", items: [
    ["Projets", "La fiche projet s'ouvre sur « Cette semaine » : statut, commentaire général, actions, mitigations, retards et commentaires sur un seul écran."],
    ["Projets", "Contrat et dates, Finance et Machine dans leurs onglets ; « À compléter » mène au bon onglet."],
    ["Projets", "Actions et mitigations : Entrée pour ajouter ; le commentaire d'un axe n'est demandé qu'en vigilance ou à risque."],
  ] },
  { v: "348", t: "Accessibilité : champs, titres, échecs visibles sans couleur", items: [
    ["Général", "Bord des champs de saisie plus marqué (repérables d'un coup d'œil) ; titres de page dans le bon ordre pour les lecteurs d'écran."],
    ["Tests", "Échecs et retards hachurés en plus du rouge, « ✓ terminé » sur les bancs, nombre d'échecs écrit à côté de la barre des tests."],
    ["Tests", "Couverture du livret de configuration lisible en mode sombre."],
  ] },
  { v: "349", t: "Pastilles d'état mieux détourées", items: [
    ["Planning", "Liste : les pastilles d'état ont un contour de la couleur du texte, visible en clair comme en sombre."],
  ] },
  { v: "350", t: "Site plus léger à l'ouverture", items: [
    ["Général", "Le site télécharge moins au démarrage (icônes allégées, Gantt chargé seulement quand on l'ouvre, polices réduites)."],
    ["Général", "L'accueil se met à jour plus légèrement à chaque changement dans la base."],
  ] },
  { v: "351", t: "Texte plus lisible : une échelle, une hiérarchie", items: [
    ["Général", "Tailles de texte harmonisées sur tout le site ; petits textes et étiquettes moins gras, titres et chiffres qui ressortent."],
    ["Général", "Un seul bouton principal par écran ; en changeant de page, le lecteur d'écran se place sur le titre."],
  ] },
  { v: "352", t: "Deux nouveaux cadrans d'accueil : ligne d'atelier et fiches suiveuses", items: [
    ["Accueil", "« Ligne d'atelier » : les sept postes de la commande à l'expédition, chaque machine posée sur son poste, retard écrit dessous."],
    ["Accueil", "« Fiches suiveuses » : une fiche par machine en cours, ses étapes en barrettes et son départ ; à ajouter avec « Disposer les cadrans »."],
  ] },
  { v: "353", t: "Sept cadrans de plus, animations plus vives", items: [
    ["Accueil", "Nouveaux cadrans à ajouter : tableau des départs, écarts au planning initial, machines par chef, par pays, par gamme, fins de production et arrivées à venir."],
    ["Général", "Toutes les animations durent entre 150 et 300 ms ; les signaux d'attention ne clignotent plus qu'une fois."],
  ] },
  { v: "354", t: "Sécurité : signature du PDF de debug et connexion Odoo", items: [
    ["Tests", "PDF de la checklist de debug : seule une vraie image de signature est acceptée."],
    ["Achats / Appro", "La synchronisation Odoo n'envoie la clé qu'à un domaine Odoo autorisé."],
  ] },
  { v: "355", t: "L'accueil en widgets", items: [
    ["Accueil", "Widgets de taille fixe sur une grille qui se remplit seule : « Modifier l'accueil », glisser pour déplacer, « − » pour retirer, bouton de taille."],
    ["Accueil", "Piles : poser un widget au centre d'un autre de même taille ; on passe de l'un à l'autre en faisant défiler."],
    ["Accueil", "Galerie « Ajouter un widget » avec aperçu dans la taille choisie, et sept petits widgets (chiffres et repères)."],
  ] },
  { v: "356", t: "Gestes et retours plus fluides (audit apple-design)", items: [
    ["Général", "Lignes, cartes et plaques cliquables réagissent dès l'appui ; les menus prennent le focus (flèches haut / bas) et le rendent en se fermant."],
    ["Général", "Échap ferme d'abord le volet ouvert dans la fiche d'un PJ ; le défilement doux respecte « réduire les animations »."],
    ["Planificateur", "Barres du Gantt glissées au doigt ou à la souris, collées au pointeur entre deux jours ; détail de la charge au toucher."],
    ["Téléphone", "Fiche d'un PJ : on la tire vers le bas par son en-tête pour la fermer."],
  ] },
  { v: "357", t: "La page Tests en widgets", items: [
    ["Tests", "Au banc maintenant, Derniers résultats et Planning des bancs : widgets à tailles fixes, à déplacer, empiler, agrandir ou retirer (« Modifier la page »)."],
    ["Tests", "Nouvelle taille « Pleine hauteur » : toute la largeur, hauteur du contenu (planning des bancs)."],
  ] },
  { v: "358", t: "Accueil, téléphone et lisibilité (audit apple-design, taste, UI/UX)", items: [
    ["Accueil", "Widgets : « Annuler » pendant 6 secondes après chaque modification, « Réinitialiser », pile feuilletée de gauche à droite (la molette reste à la page), widget sans contenu masqué."],
    ["Accueil", "« Ma semaine » montre la semaine qui vient le samedi et le dimanche ; « expédiée depuis mai » partout."],
    ["Téléphone", "Fiche de tests : étapes en bande au-dessus du contenu ; SAV : onglets et boutons sur l'écran ; Calendrier du mois : lettre de l'étape sur chaque plaque."],
    ["Général", "Surligneur des titres éclairci quand la couleur de la page est foncée (SAV / MES, Projets, À traiter) ; un seul bouton plein par écran dans la fiche de tests et les Réglages."],
    ["KPI", "Détail replié sur tous les onglets ; graphiques animés en 0,3 s ; charge par mois dans l'ordre du temps ; pas de statut « tenu » sans heures planifiées."],
    ["Machines ORC", "Le tableau tient dans un écran de 1 280 px."],
  ] },
  { v: "359", t: "Des widgets à la hauteur de leur contenu", items: [
    ["Accueil", "La hauteur d'un widget suit son contenu : plus de cadres à moitié vides, plus de listes coupées."],
    ["Accueil", "Trois tailles, qui règlent la largeur : Petit (1 colonne), Moyen (2), Large (toute la largeur)."],
    ["Tests", "Mêmes règles pour les cadres de Tests › Par semaine."],
  ] },
  { v: "360", t: "Trier la Liste d'un clic", items: [
    ["Liste", "Clic sur le nom d'une colonne : ↓ décroissant, puis ↑ croissant, puis plus de tri ; toutes les colonnes, Commentaires compris."],
  ] },
  { v: "361", t: "Besoins turbines plus compacts", items: [
    ["Turbines", "Besoins ORC et SAV : logements sur 2 lignes (40 px au lieu de 50), cartes plus étroites et resserrées."],
    ["Turbines", "Les besoins complets restent affichés par défaut ; la case « À compléter » les masque et se souvient du choix."],
  ] },
  { v: "362", t: "Jalons d'arrivée et de départ au calendrier", items: [
    ["Calendrier", "Jour et Semaine : repère d'arrivée (triangle) avant la barre et de départ (losange) après, même quand la barre est très courte."],
    ["Calendrier", "Machine hors de la partie affichée : « Arrivée jj/mm → » ou « ← Départ jj/mm » reste collé au bord pendant le défilement."],
    ["Calendrier", "Mois : les plaques Arrivée et Départ portent la même forme ; légendes complétées."],
  ] },
  { v: "363", t: "Fréquences par vitesse de turbine dans la checklist de debug", items: [
    ["Tests", "Checklist de debug : tableau « Fréquences par vitesse (Hz) », lignes = turbines, colonnes = vitesses ; case verte « ✓ dans la plage », rouge « hors plage »."],
    ["Tests", "Tests › Checklists › Fréquences et vibrations : vitesses de turbine et plage min – max par turbine et par vitesse (bornes comprises)."],
    ["Tests", "PDF de la checklist de debug : même tableau, mêmes couleurs et signes ; étape signalée « fréquences hors plage » dans la fiche."],
  ] },
  { v: "364", t: "Gestion des accueils par rôle sur un seul écran", items: [
    ["Accueil", "« Gérer les accueils par rôle » (propriétaire) : liste des rôles avec « modifié / par défaut » et le nombre de widgets, aperçu réel de l'accueil du rôle choisi."],
    ["Accueil", "Actions « Copier depuis un autre rôle », « Partir de zéro », « Rétablir l'accueil par défaut », « Voir comme » ; chaque action s'annule pendant 6 s."],
    ["Accueil", "Galerie « Ajouter des widgets » : « Choisir » sur plusieurs widgets puis « Ajouter N widgets » (une seule annulation)."],
  ] },
  { v: "365", t: "Cloche : Vu, Traité et Plus tard sur chaque notification", items: [
    ["Cloche", "Pop-up en fil par jour : mentions, affectations aux tests, projets modifiés et vidéo, demandes à valider en tête."],
    ["Cloche", "Sur chaque ligne (au survol, au focus, toujours au doigt) : « Vu », « Traité », « Plus tard » ; « Tout marquer vu » ; au doigt, glisser à droite = Traité, à gauche = Plus tard."],
    ["Cloche", "« Plus tard » revient le lendemain à 8 h ; « Traités » repliés en bas (30 jours) avec « Rouvrir » ; les réactions émojis restent."],
  ] },
  { v: "366", t: "Bancs de tests séparés, planning par banc et historiques validés", items: [
    ["Tests", "Au banc maintenant : un cadre par banc (en cours ou « Libre jusqu'au … »), puis les 4 prochaines machines de ce banc avec leur date."],
    ["Tests", "Planning des bancs : une ligne par banc où les machines se suivent comme des créneaux, trait « aujourd'hui », zoom 2 sem. / 6 sem. / 3 mois."],
    ["Tests", "« Tests validés » repliable sous le planning : machines aux tests faits ou validés, par mois, avec testeurs et résultats."],
    ["Turbines", "Besoins ORC et SAV : cartes plus étroites ; besoins installés et complets dans « Besoins validés » (par mois, « Voir la carte ») ; case « À compléter » retirée."],
  ] },
  { v: "367", t: "Fiches projet : dossiers dépliés seuls, projets EPC dans le rapport, clôturées réduites", items: [
    ["Fiches projet", "Liste de gauche : le groupe du chef et le dossier (machines d'un même PJ) du PJ choisi se déplient seuls ; la ligne vient à l'écran en douceur, sans mouvement si « réduire les animations »."],
    ["Fiches projet", "Actions et plans de mitigation : les clôturés passent dans « Clôturées (N) », replié, une ligne compacte chacun avec « Rouvrir »."],
    ["Rapport chef de projet", "Un projet EPC est rangé chez son chef ORC (comme les fiches projet) ; le chef de l'EPC est rappelé en mention."],
  ] },
  { v: "368", t: "Rapport chef de projet plus lisible, bancs en deux jaunes", items: [
    ["Rapport chef de projet", "Passe apple-design : plus de majuscules espacées, titres de section 11 pt, petits textes à 8,5–9 pt au moins, gras réservé aux titres et aux valeurs."],
    ["Rapport chef de projet", "Comme la fiche : mitigation = risque puis « ce qu'on fait pour l'éviter », actions et mitigations ouvertes en entier, clôturées résumées sur une ligne."],
    ["Rapport chef de projet", "Un commentaire trop long pour sa diapositive est repris en entier sur « Textes complets de la fiche » (plus rien d'abrégé sans suite)."],
    ["Tests", "Planning des bancs : « en cours » en jaune sur le banc 1, en jaune ambré sur le banc 2 (légende à jour)."],
  ] },
  { v: "369", t: "Cash in : sous-page Encaissements pour le DAF", items: [
    ["Cash in", "Sous-page « Encaissements » à côté du tableau complet : factures émises non payées, groupées En retard / Cette semaine / Plus tard, avec montant, date de facture et encaissement prévu."],
    ["Cash in", "« Encaissé aujourd'hui » ou une autre date ; « Annuler » 6 s ; « Reçus ces 30 jours » avec « Remettre à encaisser ». Seule la date de paiement change, avec les mêmes recalculs que le tableau."],
    ["Accueil", "Widget « À encaisser » dans le catalogue (Gestion) : total, retards, prochaines factures ; un appui ouvre Cash in › Encaissements."],
  ] },
  { v: "370", t: "Nouveau rôle DAF", items: [
    ["Rôles", "Rôle « DAF » dans Personnes et rôles et dans Gestion des accès ; Finance en « Modifier » par défaut pour saisir les encaissements."],
    ["Accueil", "Accueil du DAF : phrase sur les factures en attente de paiement (en retard, cette semaine), widgets « À encaisser », Cash in, chiffres clés, prochains départs."],
    ["Gestion des accès", "Un rôle intégré ajouté après l'enregistrement de la liste des rôles y apparaît désormais (à la fin)."],
  ] },
  { v: "371", t: "Export Excel du Cash in plus clair", items: [
    ["Cash in", "Export Excel : « Synthèse » en tête (titre, date, encaissé, facturé en attente, en retard, reste à facturer, % encaissé, puis un PJ par ligne et le total)."],
    ["Cash in", "Feuille « Jalons » : écarts en jours repliés dans un groupe de colonnes (bouton + d'Excel), projets EPC en gris, commentaires renvoyés à la ligne."],
    ["Cash in", "En-têtes clairs au lieu du bandeau marine, impression en paysage sur une page de large (A3 pour Jalons), en-tête répété et pages numérotées ; bouton « Exporter en Excel » en secondaire, « Préparation… » pendant la création."],
  ] },
  { v: "372", t: "Besoins turbines : une ligne par turbine, Rouvrir", items: [
    ["Turbines", "Cartes de besoin compactes : une ligne de 36 px par turbine (turbine · roue · injecteur), libellés des colonnes une seule fois, bouton rond « installée » au bout de la ligne."],
    ["Turbines", "Pied de carte : marge (ou retard) de la turbine la plus juste, détail de disponibilité dans la bulle, nombre de pièces posées."],
    ["Turbines", "Besoins validés : « Rouvrir » annule l'installation et remet le besoin dans la liste (confirmé)."],
  ] },
  { v: "373", t: "Besoins turbines — ordre des cartes à la poignée, place choisie dans une liste", items: [
    ["Glisser une carte de besoin", "Poignée ⋮⋮ sur chaque carte de Turbines › Besoins, Alt + flèches au clavier."],
    ["Choisir la place d'un besoin", "Le numéro ouvre la liste du mois ; « Rang global » pour un autre mois."],
  ] },
  { v: "374", t: "Cash in — la fiche du lundi part du site : l'année, le mois en cours, le mois qui arrive", items: [
    ["Fiche du lundi du Cash in", "Envoyée par le site chaque lundi à 7 h, avec un PDF : année, mois en cours, mois qui arrive."],
    ["Réglages de l'envoi", "Destinataires, test, envoi immédiat annulable et historique dans Cash in › Fiche du lundi."],
  ] },
  { v: "375", t: "Encaissements — noter un montant reçu différent du montant prévu", items: [
    ["Montant reçu différent", "Cash in › Encaissements : « Montant différent ? » pour noter la somme réellement reçue."],
    ["Encaissé réel", "Les totaux encaissés du Cash in et de la fiche du lundi comptent la somme reçue."],
  ] },
  { v: "376", t: "Fiche du lundi — mois en cours et mois prochain en listes pratiques, avec les commentaires du Cash in", items: [
    ["Fiche du lundi en listes", "Factures, encaissements prévus et reçus, datés, pour le mois en cours et le mois prochain."],
    ["Commentaires dans la fiche", "L'explication des écarts et les causes du retard du Cash in sous chaque jalon."],
  ] },
  { v: "377", t: "SAV — une seule ligne pour les chefs de projet, créneaux réglés en direct par le responsable SAV", items: [
    ["Planning SAV des chefs de projet", "Une seule ligne : complet en bleu, de la place en pointillé, libre = proposer sa date."],
    ["Règle des créneaux SAV", "Ressources disponibles par jour et périodes particulières, réglées en direct par le responsable SAV."],
  ] },
  { v: "378", t: "Menu — rubriques repliables au clic, plus lisibles, bouton « Apparence » nommé", items: [
    ["Rubriques du menu repliables", "Clic sur Opérations, Gestion ou Administration ; la rubrique de la page ouverte se déplie seule."],
    ["Bouton Apparence nommé", "Le bouton palette du menu affiche « Apparence »."],
  ] },
  { v: "379", t: "SAV — disponibilités de l'équipe (ressources, jours off, congés) ; « possible sous réserve » pour les chefs de projet", items: [
    ["Disponibilités de l'équipe SAV", "Ressources sélectionnées, jours off chaque semaine, congés : calendrier de 12 semaines."],
    ["Planning SAV des chefs de projet", "Complet, possible sous réserve, libre — sans nombre de places."],
  ] },
  { v: "380", t: "Cloche — les demandes à valider se marquent vues, se masquent ou se reportent", items: [
    ["Demandes de la cloche marquables", "Vu, Masquer et Plus tard sur les demandes à valider ; une demande masquée revient si elle change."],
  ] },
  { v: "381", t: "Menu — rubriques en couleur, sous-pages qui se déplient au clic", items: [
    ["Rubriques du menu en couleur", "Or dans le menu sombre, bleu-vert dans le clair."],
    ["Sous-pages dépliées au clic", "Le menu reste ouvert sur une page à sous-pages pour en choisir une."],
  ] },
  { v: "382", t: "Le titre de chaque page monte dans la barre du haut", items: [
    ["Titre dans la barre du haut", "Titre, sous-pages et trait de couleur de la page dans la barre : environ 90 px gagnés en haut de chaque page."],
  ] },
  { v: "383", t: "Turbines › Besoins — nouvelle demande de turbines SAV (ORC, nombre, liaison, ticket, hypothétique ou confirmée)", items: [
    ["Demande de turbines SAV", "Un ou plusieurs ORC du même PJ, nombre de turbines, ORC de chaque turbine ou à préciser."],
    ["Hypothétique ou confirmée", "Statut modifiable ; les hypothétiques ne sont ni servies automatiquement ni signalées en retard."],
    ["Turbines liées au SAV", "Ticket et intervention SAV liés à la demande, visibles des deux côtés."],
  ] },
  { v: "384", t: "Turbines — ORC indiqués par le SAV, extract Excel des besoins", items: [
    ["ORC des turbines côté SAV", "Ticket ou intervention SAV : l'ORC de chaque turbine demandée se choisit sur place."],
    ["Extract des besoins turbines", "Excel : type, nombre, date, SAV ou Prod ORC, roue, injecteur."],
  ] },
  { v: "385", t: "Moins d'espaces perdus, titre de la page Turbines, fiche du lundi plus lisible", items: [
    ["Outils de page dans la barre", "Liste : affichage des dates, export Excel et colonnes dans la barre du haut."],
    ["Fiche du lundi allégée", "Mail : courbe de l'année et chiffres clés des deux mois ; PDF : barres, sommes, sans commentaires."],
  ] },
  { v: "386", t: "Plus de « i » à côté des titres ; ORC des demandes SAV closes indiqués sans les rouvrir", items: [
    ["ORC des demandes closes", "Après l'intervention, l'ORC de chaque turbine s'indique sans rouvrir la demande."],
  ] },
  { v: "387", t: "Turbines › Besoins — cartes repliables, date et gamme lisibles, ordre de priorité en pop-up", items: [
    ["Cartes Besoins repliables", "Date en gros, gamme en clair, avancement des pièces ; dépliage au clic."],
    ["Ordre de priorité en pop-up", "Le rang ouvre la liste complète des besoins, à droite."],
  ] },
  { v: "388", t: "Turbines › Besoins — une ligne pleine largeur par besoin, pièces plus grandes, « Tout réduire »", items: [
    ["Besoins turbines en lignes", "Une ligne pleine largeur par besoin, date en grand, pièces de 52 px."],
    ["Tout réduire", "Chaque besoin se réduit, ou tous d'un coup."],
  ] },
  { v: "389", t: "Calendrier et Gantt — arrivée et départ en losanges, barre « Tests » juste, départ avant la fin du travail signalé", items: [
    ["Jalons en losanges", "Arrivée et départ en losanges dans le Calendrier et le Gantt."],
    ["Départ avant la fin des tests", "Signalé en rouge."],
  ] },
  { v: "390", t: "Livret de configuration ORC — pas à pas, une étape à la fois, OK ou Problème en un geste", items: [
    ["Livret pas à pas", "Une étape à la fois, OK ou Problème en un geste."],
  ] },
  { v: "391", t: "Accueil — le « − » ferme tous les widgets ; courbe annuelle du Cash in et widgets pour la direction", items: [
    ["Courbe annuelle du Cash in", "Widget d'accueil : cumul de l'année face à l'initial."],
    ["Widgets direction", "Cash in du mois, retards du Cash in, départs du trimestre, départs à l'heure."],
  ] },
  { v: "392", t: "Accueil d'un chef de projet — tous les widgets ne comptent que ses PJ", items: [
    ["Accueil chef de projet", "Les widgets ne comptent que les PJ du chef de projet."],
  ] },
  { v: "393", t: "Machines ORC — passeport machine (configuration prévue et réelle, six phases, historique) et standards par gamme", items: [
    ["Passeport machine", "Configuration prévue et réelle de chaque machine, phase par phase, avec l'historique."],
    ["Standards par gamme", "Éléments suivis et valeurs standard ; import du tableau de configuration."],
  ] },
  { v: "394", t: "Rapport d'acceptation interne (RAI) dans le passeport machine", items: [
    ["RAI", "Rapport d'acceptation interne avant le départ, avec verdict, plan d'actions et signatures."],
  ] },
  { v: "395", t: "Photos des machines aux étapes clés (passeport et RAI), rangées dans Firebase Storage", items: [
    ["Photos des machines", "Photos attendues à chaque étape, prises depuis la tablette, reprises dans le RAI."],
  ] },
  { v: "396", t: "Achats / Appro — retour du kit du responsable achats (fiches reliées à l'ordo par la machine, vue par scope, livré sans PO, fournisseur par défaut du scope)", items: [
    ["Achats : vue par scope", "Fiches reliées à la machine de l'ordo, vue par scope, livré sans PO, fournisseur par défaut du scope."],
  ] },
  { v: "397", t: "Passeport machine — le réel se remplit tout seul depuis Turbines et Achats / Appro (lots 2 et 3)", items: [
    ["Passeport relié", "Turbines et achats remplissent le réel du passeport."],
  ] },
  { v: "398", t: "Le RAI, feu vert du départ — Liste, fiche d'un PJ, accueil, passage à « Expédiée »", items: [
    ["RAI = feu vert du départ", "Signalé dans la Liste, la fiche d'un PJ et l'accueil ; confirmation avant « Expédiée »."],
  ] },
  { v: "399", t: "Passeport machine allégé — « À traiter » en tête, groupes repliés, une ligne par élément", items: [
    ["Passeport allégé", "« À traiter » en tête, sous-ensembles repliés, une ligne par élément."],
  ] },
  { v: "400", t: "Achats / Appro — transport en jours ouvrés (PO et rétro-planning), « Livré sans PO » pour le responsable achats, option retirée = à préciser", items: [
    ["Achats : transport en jours ouvrés", "Livraison prévue des PO = date fournisseur + transport ; « Livré sans PO » pour le responsable achats ; option retirée à préciser."],
  ] },
  { v: "401", t: "Passeport machine — Tests et SAV / MES y écrivent, RAI dans la fiche de tests, dossier machine en PDF, « À traiter » regroupé", items: [
    ["Passeport complet", "Tests et SAV / MES remplissent le passeport ; RAI dans la fiche de tests ; dossier machine en PDF."],
  ] },
  { v: "402", t: "Passeport machine — plus de page figée, panneau de modification clair, lecture seule annoncée", items: [
    ["Passeport plus simple à remplir", "Panneau de modification sous la ligne, lecture seule annoncée, page protégée des erreurs."],
  ] },
  { v: "403", t: "Passeport machine — les clics marchent de nouveau", items: [
    ["Passeport cliquable", "Correction de la zone invisible qui bloquait tous les clics du passeport."],
  ] },
  { v: "404", t: "Passeport complet de la machine, fiche de lancement de fab et réglages du passeport", items: [
    ["Passeport complet et fiche de lancement de fab", "Une page de haut en bas pour toute la vie de la machine ; fiche de lancement de fab remplie par le CdP ; réglages en cartes."],
  ] },
  { v: "405", t: "SAV / MES › Compétences : la matrice des compétences de l'équipe SAV dans le Cockpit", items: [
    ["Compétences SAV", "Matrice des compétences de l'équipe SAV, fiche par personne et auto-évaluation, dans SAV / MES."],
  ] },
  { v: "406", t: "Passeport : les clics marchent de nouveau ; Compétences SAV au format du site", items: [
    ["Passeport et compétences", "Passeport de nouveau cliquable ; Compétences SAV au format du site."],
  ] },
  { v: "407", t: "Menu de gauche : sous-pages d'Achats / Appro et Compétences dans SAV / MES", items: [
    ["Sous-pages dans le menu", "Achats / Appro et SAV / MES (Compétences) dans le menu de gauche."],
  ] },
  { v: "408", t: "Passeport machine en livre : on tourne les pages de gauche à droite", items: [
    ["Passeport en livre", "Pages tournées de gauche à droite ; fiche de lancement de fab et RAI à ouvrir, RAI pré-rempli."],
  ] },
  { v: "409", t: "Passeport en livre : flèches à portée, pages sur toute la largeur", items: [
    ["Passeport plus lisible", "Flèches à côté du titre et au bord de la page, pages sur toute la largeur, rubriques en cartes."],
  ] },
  { v: "410", t: "Passeport en livre plus premium, documents en pop-up, Machines ORC sans chargement", items: [
    ["Passeport premium", "Pages en deux colonnes, documents en pop-up ouverts sur la première rubrique, Machines ORC sans chargement."],
  ] },
  { v: "411", t: "Compétences SAV : l'enregistrement fonctionne", items: [
    ["Compétences SAV enregistrées", "Correction de l'enregistrement des compétences SAV."],
  ] },
  { v: "412", t: "Compétences SAV : une vraie page du Cockpit", items: [
    ["Compétences SAV en page du site", "SAV / MES › Compétences au format du Cockpit (équipe, fiche, référentiel), sans cadre."],
  ] },
  { v: "413", t: "Suppressions par les admins, transports ClickUp sur l'accueil, machines d'avant l'ordo dans le passeport", items: [
    ["Suppressions par les admins", "Demandes SAV, parc, PO (Odoo compris), fiches et lignes d'achat supprimables par les admins de la page."],
    ["Transports ClickUp sur l'accueil", "Cadran « Demandes de transport » relié à la liste ClickUp Logistique."],
    ["Machines d'avant l'ordo", "Passeport des machines du parc SAV absentes du planning."],
  ] },
  { v: "414", t: "Demandes de transport en suivi colis (ClickUp LOGISTIQUE V2)", items: [
    ["Transports en suivi colis", "Cadran « Demandes de transport » relié à ClickUp LOGISTIQUE V2, frise de suivi par demande."],
  ] },
  { v: "415", t: "Passeport : choix rangés par grandeur, plus de référence turbine par gamme", items: [
    ["Choix rangés, pas de standard turbine", "Listes de choix triées par grandeur ; plus de référence turbine par gamme."],
  ] },
  { v: "416", t: "Demandes de transport : camion, avion ou bateau, infos d'envoi et détail au clic", items: [
    ["Transports : véhicules et détail", "Camion / avion / bateau sur la frise, infos d'envoi, résumé et détail au clic."],
  ] },
  { v: "417", t: "Accueil chaque matin, « Ma vue », transports des PJ suivis, chiffres SAV allégés", items: [
    ["Accueil chaque matin", "Première ouverture du jour sur l'accueil, renommé « Accueil », hors des rubriques."],
    ["Transports des PJ suivis", "Demandes de transport limitées aux PJ de l'ordo et du parc SAV."],
  ] },
  { v: "418", t: "Accueil plus vivant : fil « En direct », la journée, visages et tuiles colorées", items: [
    ["Accueil vivant", "Fil « En direct », « La journée », testeurs et responsables en visages, tuiles teintées."],
  ] },
  { v: "419", t: "Achats / Appro : délai de commande et délai de transport séparés dans le Gantt", items: [
    ["Gantt achats : commande + transport", "Barre réelle des PO coupée entre délai de commande et délai de transport."],
  ] },
  { v: "420", t: "Retour en haut de la première sous-page, Cash par PJ et par mois, paiements mensuels, planificateur allégé et buffers", items: [
    ["Navigation : première sous-page", "Une page rouverte par le menu revient sur sa première sous-page, en haut."],
    ["Cash in : retards et mensualités", "Cash par PJ et par mois : retards en rouge, nom du projet ; jalons payés chaque mois."],
    ["Planificateur : buffers par gamme", "Buffers de production et de tests, affichés ou pris en compte ; ressource masquée ; packing non allongé."],
  ] },
  { v: "421", t: "Cash in : statut « payé » forcé (projets EPC)", items: [
    ["Cash in : payé forcé", "Case « payé » dans la colonne Statut : jalon payé sans montant ni date, retiré du widget Livrables Produit."],
  ] },
  { v: "422", t: "SAV / MES : non dispo et congés, règle des équipes, réservations fermées à T0 + X semaines", items: [
    ["SAV : équipes et réservations", "Non dispo et congés, règle des équipes de 2, réservations des chefs de projet fermées à T0 + X semaines."],
  ] },
  { v: "423", t: "Avancement global ORC pondéré, export Excel pour le DAF, retour vers le passé dans les calendriers", items: [
    ["Avancement global pondéré", "7 phases pondérées (KOM à MES), export Excel pour le DAF."],
    ["Calendriers : le passé", "Défilement vers le passé dans tous les calendriers, Gantt et plannings."],
  ] },
  { v: "424", t: "SAV / MES : demandes sur tous les PJ, refus automatique sans ressource, ma demande en jaune", items: [
    ["SAV : demandes contrôlées", "Tous les PJ (ordo et parc, nouveau PJ à valider), refus automatique sans ressource, ma demande en jaune."],
  ] },
  { v: "425", t: "SAV / MES : une personne ne peut plus être sur 2 interventions en même temps", items: [
    ["SAV : pas de double affectation", "Conflits de personnes en rouge ; enregistrement et déplacement refusés."],
  ] },
  { v: "426", t: "Export de l'avancement : un bouton sur l'accueil du DAF", items: [
    ["Export avancement sur l'accueil DAF", "Bouton d'export de l'avancement sur l'accueil du DAF seulement."],
  ] },
  { v: "427", t: "Cash in : mensualités retirées, loyer du PJ457 seulement", items: [
    ["Cash in : loyer PJ457", "Mensualités génériques retirées ; loyer de 11 200 € × 24 sur le jalon 4 du PJ457."],
  ] },
  { v: "428", t: "Cash in : plus de mensualités", items: [
    ["Cash in sans mensualités", "Loyer réparti retiré, chaque jalon compte en une fois."],
  ] },
  { v: "429", t: "Compétences SAV : chacun ne voit que sa fiche", items: [
    ["Compétences : ma fiche seulement", "Chaque personne ne voit que sa fiche ; le manager voit l'équipe."],
  ] },
  { v: "430", t: "Pages rechargées seules après une mise à jour du site", items: [
    ["Rechargement après mise à jour", "Plus d'erreur « Loading chunk failed » après un déploiement."],
  ] },
  { v: "431", t: "Copie de la production vers la bêta : complète", items: [
    ["Copie vers la bêta complète", "Toutes les données de production sont copiées, les échecs sont nommés."],
  ] },
  { v: "432", t: "Production turbines : annulation et rééquilibrage", items: [
    ["Turbines : annuler et rééquilibrer", "Annulation des 20 dernières opérations, arbre renvoyé en équilibrage, PO sur les pièces non conformes."],
  ] },
  { v: "433", t: "Audit complet, lot 1 : carte du parc, contrastes, onglets au téléphone", items: [
    ["Audit, lot 1", "Erreur de la carte du parc corrigée, onglets qui défilent au téléphone, cinq textes illisibles corrigés."],
  ] },
  { v: "434", t: "Audit, lots 2 et 3 : Liste, accueils Achats et SAV", items: [
    ["Liste plus large", "La Liste se resserre avant de masquer une colonne ; bouton de visite au survol."],
    ["Accueils Achats et SAV / MES", "Commandes en retard, livraisons attendues, tickets, interventions, demandes."],
  ] },
  { v: "435", t: "Audit, lot 5 : site plus léger au démarrage", items: [
    ["Démarrage plus léger", "Fiche d'un PJ et cloche chargées à la demande."],
  ] },
  { v: "436", t: "Audit, lot 4 : le Cockpit au téléphone", items: [
    ["Le Cockpit au téléphone", "Liste en cartes, Calendrier en liste, passeport et cloche lisibles."],
  ] },
  { v: "437", t: "Audit : derniers points", items: [
    ["Audit : derniers points", "Boutons de 40 px au doigt, accueil court au téléphone, sous-pages des accès repliées."],
  ] },
  { v: "438", t: "PV de tests : adresse du site", items: [
    ["PV de tests : adresse", "43, avenue de Boisbaudran dans le pied du PV."],
  ] },
  { v: "439", t: "PV de tests : un seul nom", items: [
    ["PV de tests : un seul nom", "Le document porte le même nom que son bouton."],
  ] },
  { v: "440", t: "Demandes : ce qu'on attend de vous, sur une page", items: [
    ["Demandes", "Une page pour ce qu'on vous demande et ce que vous avez demandé : commentaires avec échéance et actions de RAI."],
  ] },
  { v: "441", t: "Demandes : cloche, accueil et fiche d'un PJ", items: [
    ["Demandes : cloche, accueil, fiche d'un PJ", "Relance des demandes en retard, widget « Mes demandes », pastille dans la fiche."],
  ] },
  { v: "442", t: "Cloche : « Vu » fait disparaître la notification", items: [
    ["Cloche : « Vu » suffit", "Une notification vue disparaît ; plus de « Traité » ni de « Masquer »."],
  ] },
  { v: "443", t: "Audit : Cash in, rapports, exports", items: [
    ["Audit : Cash in, rapports, exports", "Cash in plus lisible, colonne « Début prod » dans l'export, rapports imprimés en caractères plus gros."],
  ] },
  { v: "444", t: "Usage du site", items: [
    ["Usage du site", "Pages ouvertes par poste et par semaine, sans nom, pour savoir ce qui sert."],
  ] },
  { v: "445", t: "KPI : qualité des tests et fiabilité du planning", items: [
    ["KPI : qualité et fiabilité", "Tests réussis du premier coup et jalons tenus par rapport au planning initial."],
  ] },
  { v: "446", t: "Planificateur : durées constatées dans les modèles", items: [
    ["Planificateur : durées constatées", "Les modèles par gamme se corrigent d'après les machines expédiées."],
  ] },
  { v: "447", t: "Bilan de fin de PJ et liste de colisage", items: [
    ["Bilan de fin de PJ et liste de colisage", "Deux documents d'une page, ouverts depuis la fiche d'un PJ."],
  ] },
  { v: "448", t: "Résumé du matin par e-mail", items: [
    ["Résumé du matin", "Un e-mail du lundi au vendredi pour ceux qui ont une demande ouverte."],
  ] },
  { v: "449", t: "Fond, mode sombre, plaques et mouvement", items: [
    ["Fond, sombre, plaques, mouvement", "Quadrillage plus pâle, sombre anthracite, plaque à la couleur de l'état, pages qui arrivent plus nettement."],
  ] },
  { v: "450", t: "Écran de connexion : le cycle ORC", items: [
    ["Écran de connexion", "Un cycle ORC animé qui démarre avec la connexion Google."],
  ] },
  { v: "451", t: "Messages avec « Annuler »", items: [
    ["Messages avec « Annuler »", "Une action qui se défait propose « Annuler » dans son message."],
  ] },
  { v: "452", t: "On arrive sur l'accueil", items: [
    ["On arrive sur l'accueil", "L'ouverture du site mène à l'accueil, qui a le même haut de page que les autres."],
  ] },
  { v: "453", t: "Nouveautés : le journal", items: [
    ["Nouveautés : le journal", "La fenêtre des nouveautés rangée par page, aux couleurs du site."],
  ] },
  { v: "454", t: "Connexion : la carte Google ne cache plus le cycle", items: [
    ["Connexion par carte Google", "Une petite carte en haut à droite remplace la grande fenêtre de connexion."],
  ] },
  { v: "455", t: "Fiche d'un PJ : boutons du site", items: [
    ["Fiche d'un PJ : boutons du site", "Les boutons de la fiche d'un PJ reprennent le bouton commun."],
  ] },
  { v: "456", t: "Calendrier, Gantt, Liste, Turbines : mêmes boutons", items: [
    ["Planning et Turbines : mêmes boutons", "Liste, Gantt, Calendrier et Turbines reprennent les boutons et filtres communs."],
  ] },
  { v: "457", t: "Tableaux et Manager : mêmes en-têtes, mêmes boutons", items: [
    ["Tableaux et Manager aux briques", "Mêmes en-têtes de tableau et mêmes boutons dans l'accueil, les tests et le Manager."],
  ] },
  { v: "458", t: "Fiche d'un PJ et pages des kits aux briques", items: [
    ["Fiche d'un PJ et kits aux briques", "Onglets, tuiles et ruban communs dans la fiche ; en-têtes de tableau communs dans Achats et Turbines › Production."],
  ] },
  { v: "459", t: "Liste : filtres retrouvés et vues enregistrées", items: [
    ["Liste : filtres et vues", "Filtres gardés d'une visite à l'autre, et vues enregistrées sous un nom."],
  ] },
  { v: "460", t: "« Annuler » après un changement d'état, une suppression ou un retard", items: [
    ["« Annuler » sur les actions courantes", "Changement d'état, commentaire supprimé, retard déclaré ou supprimé : un clic pour revenir en arrière."],
  ] },
  { v: "461", t: "Mêmes boutons et mêmes en-têtes dans le Planificateur et la Liste", items: [
    ["Briques : Planificateur et Liste", "Derniers boutons et en-têtes passés aux briques communes."],
  ] },
  { v: "462", t: "Liste sans liseré, « Tout marquer vu » réparé, accueil à la reconnexion", items: [
    ["Liste, cloche, reconnexion", "Liseré de la Liste retiré, « Tout marquer vu » réparé, accueil après reconnexion."],
  ] },
  { v: "463", t: "Derniers boutons aux briques communes", items: [
    ["Briques : derniers boutons", "23 boutons passés aux briques communes ; 96 % du site."],
  ] },
  { v: "464", t: "Cloche : « Vu » et « Plus tard » retirent enfin la ligne", items: [
    ["Cloche réparée", "« Vu » et « Plus tard » retirent la ligne ; « Accueil » décollé du nom du site dans le menu."],
  ] },
  { v: "465", t: "Écran de connexion : un fond moins vide", items: [
    ["Connexion : fond habillé", "Rotor, diagramme T-s et Mollier, pâles, dans les coins du panneau du cycle."],
  ] },
  { v: "466", t: "Connexion : on voit le cycle démarrer", items: [
    ["Connexion : démarrage du cycle", "Circuit gris à l'arrêt, couleur qui avance, cadran de puissance, fluide en traits, halo."],
  ] },
  { v: "467", t: "Connexion : échangeurs, pompe et tuyaux redessinés", items: [
    ["Connexion : cycle redessiné", "Tuyaux en volume, échangeurs à plaques, pompe à roue, fond plus marqué."],
  ] },
  { v: "468", t: "Connexion : échangeurs à serpentin", items: [
    ["Connexion : échangeurs à serpentin", "Calandre translucide, serpentin enroulé autour du tuyau ; galerie de démonstration sur une ligne."],
  ] },
  { v: "469", t: "Connexion : échangeurs à plaques, fond vivant, étapes sous le cycle", items: [
    ["Connexion : plaques, fond, étapes", "Échangeurs à plaques brasées, rotor et diagramme T-s animés, frise des étapes sous le cycle."],
  ] },
  { v: "470", t: "Menu : un panneau flottant en verre", items: [
    ["Menu en verre", "Panneau flottant en verre dépoli quand le menu n'est pas épinglé."],
  ] },
  { v: "471", t: "SAV / MES dans le sous-titre du site", items: [
    ["Sous-titre du site", "SAV / MES ajouté au sous-titre (menu, accueil, connexion)."],
  ] },
  { v: "472", t: "Passport ORC : une entrée à part dans Gestion", items: [
    ["Passport ORC", "Ex-Machines ORC : entrée à part dans Gestion, hors de Projets."],
  ] },
  { v: "473", t: "Menu : de nouvelles icônes", items: [
    ["Icônes du menu", "Une image par métier ; icône pleine sur la page ouverte."],
  ] },
  { v: "474", t: "Menu : trois entrées renommées", items: [
    ["Noms du menu", "Cash in, KPI et retards, Personnes et accès."],
  ] },
  { v: "475", t: "Menu : Finance, KPI et quatre nouvelles icônes", items: [
    ["Menu : Finance et KPI", "Noms Finance et KPI ; nouvelles icônes Tests, Turbines, Finance, KPI."],
  ] },
  { v: "476", t: "Menu : rubrique Pilotage, icônes choisies", items: [
    ["Menu : Pilotage", "Rubrique Gestion renommée Pilotage ; icônes Tests, Turbines, Finance, KPI choisies."],
  ] },
  { v: "477", t: "Cloche : des notifications refaites", items: [
    ["Cloche refaite", "Fil unique, pastilles, filtres, actions en icônes, panneau en verre."],
  ] },
  { v: "478", t: "Accueil : des cadrans sur fond neutre", items: [
    ["Accueil : fonds neutres", "Cadrans sans teinte de fond ; couleur dans les liserés, plaques et pastilles."],
  ] },
  { v: "479", t: "Cloche : plus légère, et une notification vue ne revient plus", items: [
    ["Cloche compacte", "Deux lignes par notification, détail au clic ; une notification vue ne revient plus."],
  ] },
  { v: "480", t: "Accueil : un bloc principal en tête", items: [
    ["Accueil : bloc principal", "Ce qui vous attend et le prochain départ, en tête de l'accueil."],
  ] },
  { v: "481", t: "Accueil : des cadrans plus calmes", items: [
    ["Accueil : cadrans allégés", "Fil sans pastilles, initiales neutres, cadrans redondants retirés des accueils par défaut."],
  ] },
  { v: "482", t: "Accueil : la charge de l'atelier en grand", items: [
    ["Accueil : charge de l'atelier", "Graphique principal sur huit semaines, taux de charge, capacité en pointillé."],
  ] },
  { v: "483", t: "Accueil : une page mieux construite", items: [
    ["Accueil : structure", "En-tête (date, bonjour, phrase du jour), outils dans la barre du haut, largeur limitée."],
  ] },
  { v: "484", t: "Accueil : des cadrans plus doux, qui bougent", items: [
    ["Accueil : cadrans adoucis", "Grands arrondis, ombre légère, entrée en cascade, survol, chiffres qui se comptent."],
  ] },
  { v: "485", t: "Accueil : plus affirmé", items: [
    ["Accueil : plus affirmé", "Bonjour en grand, chiffres en pastilles, icônes de cadran, halos, entrée plus marquée."],
  ] },
  { v: "486", t: "Accueil : halos, reflets et un camion qui roule", items: [
    ["Accueil : halos et reflets", "Halos qui dérivent, reflet qui suit la souris, camion vers l'étape en cours."],
  ] },
  { v: "487", t: "Accueil : halos aux quatre coins, reflets retirés, véhicules refaits", items: [
    ["Accueil : halos et véhicules", "Halos pâles aux quatre coins, reflets retirés, véhicules des transports en pastilles."],
  ] },
  { v: "488", t: "Fond aux halos, plus léger, sur toutes les pages", items: [
    ["Fond aux halos partout", "Halos plus pâles aux quatre coins, sur toutes les pages."],
  ] },
  { v: "489", t: "Accueil : quatre cadrans refaits", items: [
    ["Accueil : quatre cadrans refaits", "En direct, La journée, Charge de l'atelier et À surveiller."],
  ] },
  { v: "490", t: "Accueil : RAI, départs et tests refaits", items: [
    ["Accueil : RAI, départs, tests", "Comptes à rebours, cases par machine, anneau d'objectif, tuiles des tests."],
  ] },
  { v: "491", t: "Accueil : chiffres clés, testeurs et transports refaits", items: [
    ["Accueil : chiffres, testeurs, transports", "Chiffres clés en tuiles, une tuile par testeur et par transport."],
  ] },
  { v: "492", t: "Accueil : cadrans des chefs de projet, testeurs et chef d'atelier", items: [
    ["Accueil : cadrans par poste", "Chef de projet, testeur et chef d'atelier sur la même forme que la direction."],
  ] },
  { v: "493", t: "Accueil : cadrans achats, SAV, DAF, turbines et autres", items: [
    ["Accueil : derniers cadrans", "Achats, SAV, DAF, turbines et autres personnes sur la forme commune."],
  ] },
  { v: "494", t: "Accueil : cadrans DAF vérifiés et retouchés", items: [
    ["Accueil : cadrans DAF", "Avancement des projets, À encaisser, Cash in du mois et Prochains départs retouchés."],
  ] },
  { v: "495", t: "Demandes : la forme des cadrans de l'accueil", items: [
    ["Demandes : forme de l'accueil", "Deux cadrans, repère en tête de ligne, visages, « Fait » en bouton plein, pastilles de chiffres."],
  ] },
  { v: "496", t: "SAV / MES : la forme des cadrans de l'accueil", items: [
    ["SAV : forme de l'accueil", "Tuiles, cartes douces, âge du ticket et date d'intervention en tête de ligne."],
  ] },
  { v: "497", t: "Tests : la forme des cadrans de l'accueil", items: [
    ["Tests : forme de l'accueil", "Bancs en cartes douces, date en tête des machines à suivre, ✓ / ✕ des résultats."],
  ] },
  { v: "498", t: "Achats / Appro : la forme des cadrans de l'accueil", items: [
    ["Achats : forme de l'accueil", "Cartes douces, repère en tête des fiches machine."],
  ] },
  { v: "499", t: "Liste : forme de l'accueil ; police Funnel Display", items: [
    ["Police Funnel Display", "Titres, chiffres et plaques en Funnel Display."],
    ["Liste : forme de l'accueil", "Tableau en carte douce, chiffres en pastilles."],
  ] },
  { v: "500", t: "Commentaires et Modifications : la forme des cadrans de l'accueil", items: [
    ["Commentaires et Modifications", "Cartes douces, lignes sans filet, tuiles avec icône."],
  ] },
  { v: "501", t: "Gantt et Calendrier : cartes douces", items: [
    ["Gantt et Calendrier", "Posés dans une carte douce."],
  ] },
  { v: "502", t: "Passport ORC et Turbines : cartes douces", items: [
    ["Passport et Turbines", "Cartes douces sur le Passport ORC, les Besoins et la Production turbines."],
  ] },
  { v: "503", t: "Manager : cartes douces", items: [
    ["Manager : cartes douces", "KPI, fiches projet, retards et point hebdo en cartes douces."],
  ] },
  { v: "504", t: "Personnes et accès, Réglages : cartes douces", items: [
    ["Personnes et Réglages", "Dernières pages en cartes douces."],
  ] },
  { v: "505", t: "Fenêtres (pop-ups) : la forme de l'accueil", items: [
    ["Fenêtres douces", "Pop-ups en coins ronds, sans contour."],
  ] },
  { v: "506", t: "Menus, bulles et feuilles : la forme de l'accueil", items: [
    ["Menus et feuilles", "Derniers panneaux et feuilles à la forme de l'accueil."],
  ] },
  { v: "507", t: "Cash in : la forme de l'accueil ; sous-pages vérifiées", items: [
    ["Cash in : forme de l'accueil", "Cartes douces et polices du site sur le Cash in."],
  ] },
  { v: "508", t: "Menu en icônes seules, même repère partout", items: [
    ["Menu en icônes seules", "Menu épinglé réductible aux icônes ; même repère de couleur partout."],
  ] },
  { v: "509", t: "Audit d'écran : débordement et contrastes corrigés", items: [
    ["Audit d'écran", "Débordement de l'accueil et contrastes du sombre corrigés."],
  ] },
  { v: "510", t: "Accueil sur toute la largeur ; suite de l'audit", items: [
    ["Accueil pleine largeur", "Cadrans sur toute la largeur ; visages et zones de clic plus lisibles."],
  ] },
  { v: "511", t: "Zones de commentaire qui s'agrandissent ; fin de l'audit", items: [
    ["Commentaires qui s'agrandissent", "Trois lignes au départ, puis la zone suit le texte."],
  ] },
  { v: "512", t: "Audit : derniers petits textes et zones de clic", items: [
    ["Audit : derniers points", "Plus de texte sous 12 px ; poignées et liens de la carte agrandis."],
  ] },
  { v: "513", t: "Apparence réparée, menu en icônes seules, fenêtres à la forme douce", items: [
    ["Apparence et fenêtres", "Panneau Apparence réparé ; fenêtres et menus à la forme douce dans leur code."],
  ] },
  { v: "514", t: "RAI cliquable, menu épinglé en verre, fiche d'un PJ en verre", items: [
    ["RAI cliquable, verre", "Pastille RAI qui ouvre la RAI ; menu épinglé et fiche d'un PJ en verre."],
  ] },
  { v: "515", t: "Le verre un peu partout ; transports embellis", items: [
    ["Verre partout", "Menu épinglé, barre du haut, fenêtres et menus en verre ; transports embellis."],
  ] },
  { v: "516", t: "Phrase du jour pour tout le monde, véhicules redessinés", items: [
    ["Phrase du jour, véhicules", "Phrase du jour pour tous, véhicules redessinés, plus de menu en icônes seules."],
  ] },
  { v: "517", t: "Passport ORC : la machine choisie en haut, page 1 = le dossier", items: [
    ["Passport ORC : dossier", "Machine choisie en haut, page 1 = le dossier (phases, à traiter, modifications), chapitres en tuiles sur toute la page."],
  ] },
  { v: "518", t: "Passport : les pages liées s'ouvrent en pop-up ; menu sans défilement", items: [
    ["Liens du passport, menu fixe", "Pages liées du passport en pop-up, menu de gauche sans défilement, Accueil en titre."],
  ] },
  { v: "519", t: "La RAI comme un état des lieux : photos, documents, actions taguées, validation à deux", items: [
    ["RAI : état des lieux", "Pièces, cartes à photo, pile de documents, actions taguées, validation à deux."],
  ] },
  { v: "520", t: "Fiche de lancement de fab sur une page, RAI hors des tests, rappels photo, PDF de la RAI refait", items: [
    ["Lancement de fab, RAI, photos", "Fiche de lancement de fab sur une page, RAI hors des tests, rappels photo, PDF de la RAI refait."],
  ] },
  { v: "521", t: "Ajouter des widgets ne fige plus la page", items: [
    ["Galerie des widgets fluide", "Ajouter des widgets ne fige plus la page."],
  ] },
  { v: "522", t: "Planificateur plus clair, Nouveaux PJ multi-ORC, carte des PJ", items: [
    ["Planificateur et carte", "Nouveaux PJ multi-ORC placés dans l'ordo, informations de la tâche, barre calme ; carte des PJ sur l'accueil."],
  ] },
  { v: "523", t: "Fiche projet : la page 1 est le point de la semaine", items: [
    ["Fiche projet : point de la semaine", "Page 1 synthétique, saisie hebdomadaire en 4 choses, « Rien n'a changé »."],
  ] },
  { v: "524", t: "Animations de validation, rôles à jour dans Personnes, Passeport ORC", items: [
    ["Animations, rôles, Passeport", "Animations de validation, rôles à jour dans Personnes, fenêtre de l'initial réparée, Passeport ORC."],
  ] },
  { v: "525", t: "Trois tailles pour chaque widget, carte des PJ plus claire, nouvelle icône avec pastille", items: [
    ["Widgets, carte, icône", "Trois tailles par widget, carte par pays, icône bleu nuit avec pastille."],
  ] },
  { v: "526", t: "Icône d'onglet : le logo ENOGIA sur bleu nuit, avec la pastille", items: [
    ["Icône ENOGIA", "Logo ENOGIA sur bleu nuit, pastille de notifications."],
  ] },
  { v: "527", t: "Gantt sans l'écart à l'initial, Point hebdo retiré", items: [
    ["Gantt et Projets", "Plus d'écart à l'initial sur le Gantt ; Point hebdo retiré."],
  ] },
  { v: "528", t: "Achats : plusieurs projets par commande Odoo, transport suivi, références à version", items: [
    ["Achats", "Projets multiples par commande Odoo, transport suivi, références à version."],
  ] },
  { v: "529", t: "Fiche projet sur une page, semaine saisie à droite, Livrables produit", items: [
    ["Fiches projet", "Page 1 sur une page, 5 feux, semaine saisie dans un panneau, historique des semaines."],
    ["Livrables produit", "Demandes au Produit, dates annoncées avec historique, livré et écart."],
  ] },
  { v: "530", t: "Icône d'onglet : la flamme ENOGIA sur bleu nuit", items: [
    ["Site", "Icône : flamme ENOGIA sur bleu nuit, avec la pastille de la cloche."],
  ] },
  { v: "531", t: "Livrables par projet, semaine en pop-up, voyants", items: [
    ["Livrables produit", "Demande par projet, option une seule machine, nom du projet, fenêtre au centre."],
    ["Fiches projet", "Semaine en pop-up, voyants avec commentaire à chaque changement."],
  ] },
  { v: "532", t: "Fiche projet compacte : un en-tête, trois onglets, modules repliables", items: [
    ["Fiches projet", "Fiche compacte : en-tête unique, 3 onglets, ce qui a bougé, modules repliables et masquables."],
  ] },
  { v: "533", t: "Turbines : retard hachuré, urgence en couleur, filtre 20 / 100 kW ; flamme blanche", items: [
    ["Turbines", "Retard hachuré, urgence en couleur, besoin prêt non compté en retard, filtre 20 / 100 kW."],
    ["Site", "Icône : flamme blanche sur bleu nuit."],
  ] },
  { v: "534", t: "Fiche projet multi-ORC et page 1 du rapport ; CR turbines de la semaine", items: [
    ["Fiches projet", "Projet multi-ORC, point en un coup d'œil, semaine en 5 parties, fiche projet en lecture."],
    ["Rapport chef de projet", "Page 1 = point de la semaine, annexes à cocher."],
    ["Turbines", "CR de la semaine en PDF, comparé à la semaine d'avant."],
  ] },
  { v: "535", t: "Rapport avec aperçu, liste de colisage du CdP, documents MES, semaine plus visible", items: [
    ["Rapport chef de projet", "Aperçu avant téléchargement, textes nettoyés."],
    ["Fiche d'un PJ", "Liste de colisage du CdP ORC en Excel ; Bilan de fin de PJ retiré."],
    ["Passeport ORC", "Documents pré-MES et MES : envoyé, reçu signé, emplacement."],
    ["Fiches projet", "Semaine plus visible, fenêtre pleine hauteur, Historique sans formulaires."],
  ] },
  { v: "536", t: "Fiche projet : rail des jalons, Historique en fil des semaines, modification sur place", items: [
    ["Fiches projet", "Rail des jalons, Historique en fil des semaines, modification sur place."],
  ] },
  { v: "537", t: "Gantt en couloirs nets, calendrier du mois en barres continues", items: [
    ["Gantt et Calendrier", "Gantt en couloirs nets avec zoom par période ; calendrier du mois en barres continues."],
  ] },
  { v: "538", t: "Fiche d'un PJ selon le rôle : CdP ORC, CdP EPC et autres, responsable atelier", items: [
    ["Fiche d'un PJ", "Contenu selon le rôle (CdP ORC, CdP EPC et autres, responsable atelier), détail repliable."],
  ] },
  { v: "539", t: "Widgets : carte en visite des régions, transports dessinés et animés, arrivée en cascade", items: [
    ["Accueil", "Carte en visite des régions, transports dessinés et animés, widgets en cascade."],
  ] },
  { v: "540", t: "Turbines en pastilles, pôles et tri des personnes, Finance, une vidéo par rôle", items: [
    ["Turbines", "Pastilles prêtes / à attribuer, « Besoins Prod et SAV », import JSON retiré ; pôles et tri des personnes ; Finance ; vidéo par rôle ; résumé du matin retiré."],
  ] },
  { v: "541", t: "Menu en icônes, objectifs de la semaine de l'atelier, Passeport ORC page 1 résumé", items: [
    ["Passeport ORC", "Page 1 résumé (photo de la machine, frise, à faire, J-14 de la fiche de lancement de fab) ; objectifs de l'atelier ; menu en icônes."],
  ] },
  { v: "542", t: "CoTech : sujets, validation, séances et actions dans le Cockpit", items: [
    ["CoTech", "Page CoTech : sujets, validation, séances tous les 15 jours, actions suivies, rappels dans la cloche, cadran « Mes actions CoTech »."],
  ] },
  { v: "543", t: "CoTech : import du tableur ; Achats : ORC à faire livrer à l'atelier", items: [
    ["CoTech", "Import du tableur CoTech (propriétaire), personne d'une action modifiable ; cadran Achats « ORC à faire livrer à l'atelier »."],
  ] },
  { v: "544", t: "Kit « Production atelier » : une page développée par une autre personne, sans risque pour le site", items: [
    ["Production atelier", "Page Production atelier développée par kit, avec import strict et garde-fous."],
  ] },
  { v: "545", t: "Gantt au jour près, calendrier en agenda, Passeport en fenêtres centrales, SKID ORC à livrer, corrections", items: [
    ["Calendrier", "Agenda, zoom Mois du Gantt, jours sans production dans la barre, Passeport (Synthèse, fenêtres centrales, sources courtes), SKID ORC, objectifs, corrections."],
  ] },
  { v: "546", t: "Chiffre rouge sur l'onglet, client et NOBO en initiales, carte claire, Finance sans double titre", items: [
    ["Liste", "Initiales client / NOBO, carte claire à épingles chiffrées, chiffre rouge animé sur l'onglet, Finance sans « Cash in »."],
  ] },
  { v: "547", t: "Passeport ORC : configurations de tous les PJ sur une page", items: [
    ["Passeport ORC", "Onglet Configurations : tous les PJ, écarts à la gamme, répartition, export Excel."],
  ] },
  { v: "548", t: "Fiche projet multi-ORC : une vraie fiche « Tout le projet »", items: [
    ["Fiches projet", "Fiche « Tout le projet » : titre du projet, onglet Machines, repère sur la machine dont la fiche projet est affichée."],
  ] },
  { v: "549", t: "Rapports : PowerPoint du chef de projet et PDF CODIR redessinés", items: [
    ["Fiches projet", "Rapport CdP (page Point de la semaine) et PDF CODIR (une page par projet) redessinés."],
  ] },
  { v: "550", t: "Planificateur : tâches enchaînées, banc automatique, aperçu avant publication ; CoTech depuis Excel", items: [
    ["Planificateur", "Tâches enchaînées, banc automatique et aperçu des impacts avant publication ; CoTech importée depuis Excel ; noms de projet dans Configurations."],
  ] },
  { v: "551", t: "CoTech : import Excel par titres de colonnes, types Quick win / Deep stuff ; icône d'onglet comme Gmail", items: [
    ["CoTech", "Import Excel par titres de colonnes (qui / quoi), types Quick win / Deep stuff ; icône d'onglet à pastille ronde."],
  ] },
  { v: "552", t: "Icône d'onglet : pastille blanche, nombre noir", items: [
    ["Site", "Pastille de l'icône d'onglet en blanc et noir."],
  ] },
  { v: "553", t: "Icône d'onglet : pastille en bas à droite", items: [
    ["Site", "Pastille de l'icône d'onglet en bas à droite."],
  ] },
  { v: "554", t: "Icône d'onglet : chiffre blanc cerné de noir, sans pastille", items: [
    ["Site", "Icône d'onglet : chiffre blanc à contour noir, sans pastille."],
  ] },
  { v: "555", t: "CoTech : plusieurs porteurs par action, statuts en couleur", items: [
    ["CoTech", "Plusieurs porteurs par action (managers) ; statuts GO / NO GO / actions en couleur, animés."],
  ] },
  { v: "556", t: "Icône d'onglet : la flamme s'anime, chiffre bleu ciel cerné de noir", items: [
    ["Site", "Icône d'onglet : flamme animée à chaque nouvelle alerte, chiffre bleu ciel cerné de noir."],
  ] },
  { v: "557", t: "Ampoule de retour sur chaque page", items: [
    ["Site", "Ampoule de retour dans le coin de chaque page ; liste des retours dans Manager › Réglages › Retours et dans la cloche."],
  ] },
  { v: "558", t: "Icône d'onglet : chiffre or royal", items: [
    ["Site", "Icône d'onglet : chiffre or royal cerné de noir."],
  ] },
  { v: "559", t: "Carte des PJ : carte dessinée dans le site, visite des continents", items: [
    ["Accueil", "Carte des PJ dessinée dans le site (palette Graphite), visite automatique des continents, PJ en étiquettes à côté des pays."],
  ] },
  { v: "560", t: "Carte des PJ : plus fine et au format de la carte", items: [
    ["Accueil", "Carte des PJ affinée (épingles, noms, routes, étiquettes) ; cadre au format de la carte."],
  ] },
  { v: "561", t: "Accueil : rôles créés (ex. Chef de projet EPC) ; icônes de l'application installée", items: [
    ["Accueil", "Rôles créés dans Personnes et accès : accueil propre, parti du rôle intégré le plus proche."],
    ["Site", "Icônes de l'application installée régénérées (nouveaux noms, version maskable)."],
  ] },
  { v: "562", t: "Accueil : rôles à jour et accueil personnel", items: [
    ["Accueil", "Accueil personnel (planning/homeMe_<adresse>), catalogue limité aux widgets du poste ; rôles supprimés ou renommés pris en compte."],
  ] },
  { v: "563", t: "Galerie : accueil vitrine", items: [
    ["Galerie", "Page « Accueil · vitrine » : prochain départ, carte des PJ, fiches suiveuses et transports."],
  ] },
  { v: "564", t: "Cloche : pastille toujours rouge", items: [
    ["Site", "Cloche : pastille rouge plein dans tous les cas (mentions et mises à jour), cloche neutre."],
  ] },
  { v: "565", t: "Accueil : les widgets Cash in comptent pareil", items: [
    ["Accueil", "Widgets Cash in alignés (même moteur, même périmètre, mêmes libellés), règle de calcul sous chaque cadran."],
  ] },
  { v: "566", t: "Achats : le fournisseur des commandes Odoo remonte", items: [
    ["Achats / Appro", "Synchronisation Odoo : fournisseur (partner_id de purchase.order) lu et écrit sur chaque ligne de PO."],
  ] },
  { v: "567", t: "Accueil : chacun garde la main sur le sien", items: [
    ["Accueil", "Ligne sous les widgets : accueil du poste ou accueil personnel, retour à l'accueil du poste avec « Annuler »."],
  ] },
  { v: "568", t: "Sécurité : règles Firestore durcies", items: [
    ["Sécurité", "Règles Firestore : documents partagés sans suppression ni retrait de clé, lectures réservées (retours, Production atelier, jalons Produit), signatures RAI et fiche de lancement de fab protégées (adresse du signataire)."],
  ] },
  { v: "569", t: "Sécurité : fonctions serveur (Odoo, ClickUp)", items: [
    ["Sécurité", "Connexion Odoo réservée au propriétaire (page + règle Firestore), domaine Odoo exact côté serveur (ODOO_ALLOWED_HOSTS), liens ClickUp vérifiés."],
  ] },
  { v: "570", t: "Sécurité : nodemailer mis à jour (fonctions serveur)", items: [
    ["Sécurité", "Fonctions serveur : nodemailer 6.10.1 → 10.4.1 (toutes les alertes de sécurité corrigées)."],
  ] },
  { v: "571", t: "Sécurité : firebase-admin et firebase-functions mis à jour (fonctions serveur)", items: [
    ["Sécurité", "Fonctions serveur : firebase-admin 13.10.0 → 14.5.0, firebase-functions 6.6.0 → 7.4.0 ; npm audit : 0 faille."],
  ] },
  { v: "572", t: "Pages : contrastes et affichage sur téléphone", items: [
    ["Pages", "Audit des pages : 0 contraste insuffisant (pastilles d'onglets Turbines en sombre, GO de la CoTech) ; grilles empilées sur téléphone (fiche projet, point hebdo, historique, CoTech à valider), Synthèse Appro à la largeur de l'écran, équipe des testeurs qui passe à la ligne."],
  ] },
  { v: "573", t: "Revue de code : point hebdo, signatures, pôles, CoTech", items: [
    ["Revue de code", "Tranche 2 (V497 → V542) : feux actuels et échéances (due / deadline) dans le point hebdo, mitigation exigée pour un Planning rouge, signatures de lancement par rôle et anciens rôles affichés, pôles RAI comparés sous leur nom actuel, droits CoTech dans les règles, accès « Livrables produit », openPop par référence, « + N autres » du calendrier."],
  ] },
  { v: "574", t: "Production ORC : socle de la page (lot 0)", items: [
    ["Production ORC", "Lot 0 : page Production ORC (ex-Production atelier), collections orc_* avec mêmes identifiants, accès et correcteurs des temps, import de la sauvegarde de la Checklist Montage avec aperçu."],
  ] },
  { v: "575", t: "Production ORC : le montage (lot 1)", items: [
    ["Production ORC", "Lot 1 : montage porté de la Checklist Montage — accueil (gamme, composants, suivi), checklist (actions, couples, Ohm obligatoires, champs, OP / VE, NC, photos, chrono, reprises NVA, tout vérifier, graissage), rapport."],
  ] },
  { v: "576", t: "Production ORC : le terrain (lot 2)", items: [
    ["Production ORC", "Lot 2 : terrain porté de la Checklist Montage — requêtes NC / manque pièce (photos, notification), e-Andon (escalade), manquants composants (jours ouvrés, bloquants), remplacements, cloche, onglet Terrain."],
  ] },
  { v: "577", t: "Production ORC : stock, bacs QR et conditionnement (lot 3a)", items: [
    ["Production ORC", "Lot 3a : stock (3 vues, fiche article, bac au pavé, bac vide, commandes copiées ou marquées), étiquettes QR et scan, flux machine après checklist, ordre de conditionnement."],
  ] },
  { v: "578", t: "Production ORC : caisses atelier (lot 3b)", items: [
    ["Production ORC", "Lot 3b : caisses atelier — rapprochement nomenclature ↔ stock (réf. ENOGIA, emplacement, réf. fournisseur, nom tolérant), liens confirmés, salve et toutes gammes, caisses physiques (PJ, lignes remplies), commandes et CSV."],
  ] },
  { v: "579", t: "Production ORC : tableau de bord et correction des temps (lot 4a)", items: [
    ["Production ORC", "Lot 4a : tableau de bord (Synthèse, Machines, Qualité, Temps, Flux et andon, Stock, Coûts), export CSV du mois, dates prévues et commentaires par machine, correction des temps (écarts, temps imposé, reprises, correction rapide), équipes et renforts pour les coûts."],
  ] },
  { v: "580", t: "Production ORC : planning de production, écran TV, compétences (lot 4b)", items: [
    ["Production ORC", "Lot 4b : planning de production (réservoir des tâches, glisser au pointeur, binômes, charge par jour, état lu dans la checklist), équipe et capacité, matrice de compétences, planification automatique avec annulation, écran TV, respect du planning dans le Pilotage."],
  ] },
  { v: "581", t: "Production ORC : cartographie de la chaîne de valeur (lot 4c)", items: [
    ["Production ORC", "Lot 4c : VSM — étapes en série et productions sous-traitées en parallèle, flux d'information, goulots, frise du lead time, indicateurs, analyse triée, valeurs enregistrées, export SVG."],
  ] },
  { v: "582", t: "Production ORC : QR code machine et lecture du n° de série (lot 5a)", items: [
    ["Production ORC", "Lot 5a : QR code machine (étiquette imprimée, lien direct ?s=), lecture du n° de série (code-barres / QR en direct, OCR local sur la tablette, photo, correction d'après l'historique du composant)."],
  ] },
  { v: "583", t: "Production ORC : vue 3D des étapes (lot 5b)", items: [
    ["Production ORC", "Lot 5b : vue 3D des étapes — fichiers OBJ en morceaux versionnés (montage et gamme), couleurs par type de fichier, pièce suivante en rouge, flèches du cycle ORC, règles du cycle Lub, gestes souris et tactiles, import des modèles et images intégrés à l'app d'origine."],
  ] },
  { v: "584", t: "Production ORC : atelier 3D en direct et écran TV (lot 5c)", items: [
    ["Production ORC", "Lot 5c : atelier 3D en direct (machines par zone et niveau de construction, andons, stock, fil d'activité), ouverture de la checklist et des photos depuis la scène, écran TV avec visite guidée."],
  ] },
  { v: "585", t: "Production ORC : kit pour le responsable production (lot 6)", items: [
    ["Production ORC", "Lot 6 : kit Production ORC (page et ses fichiers en un seul artifact, données fictives, aperçu), import strict multi-fichiers (contrôle par l'arbre du code, build et tests, retour arrière), consignes et marche à suivre."],
  ] },
  { v: "586", t: "Retrait de l'ancienne page Production atelier", items: [
    ["Production ORC", "Retrait de l'ancienne page Production atelier (V544), remplacée par Production ORC ; ses garde-fous restent en service."],
  ] },
  { v: "587", t: "Production ORC : checklist en deux colonnes et montage en cours dans l'en-tête", items: [
    ["Production ORC", "Checklist en deux colonnes quand la vue 3D est ouverte (3D à gauche qui reste visible), badge « En cours » du montage ouvert sur l'appareil dans l'en-tête."],
  ] },
  { v: "588", t: "Livrables produit : date de demande choisie et livrables à demander", items: [
    ["Livrables produit", "Date de demande choisie et corrigeable, livrables notés « à demander » (onglet dédié, deadline facultative jusqu'à la demande)."],
  ] },
  { v: "589", t: "SAV / MES : congés modifiables et changement de date d'une demande acceptée", items: [
    ["SAV / MES", "Correction : congés et jours non dispo retirés pour de bon ; demandes des CdP : intervention et dates réelles visibles, modification d'une demande en attente, demande d'une autre date après acceptation (acceptée ou refusée par le responsable SAV)."],
  ] },
  { v: "590", t: "Achats : projets des commandes Odoo lus correctement (PJ424)", items: [
    ["Achats / Appro", "Synchronisation Odoo : étiquettes de projet (champ Many2many x_project_ids) lues par leur nom, PJ0424 ramené à PJ424, plusieurs projets par commande."],
  ] },
  { v: "591", t: "CoTech : sujets par séance, fiche au format de la slide, PowerPoint", items: [
    ["CoTech", "Sujets par séance (ordre de passage, glisser, renvois tracés), fiche au format de la slide avec aperçu, PowerPoint d'une séance ou d'un sujet, filtres de colonne, actions sous chaque sujet, chiffres des actions, émojis des statuts."],
  ] },
  { v: "592", t: "Émojis discrets sur toutes les pages", items: [
    ["Interface", "Émojis de niveau A : titre de page, pastilles de statut, messages de réussite, états vides ; règle commune dans src/emoji.js."],
  ] },
  { v: "593", t: "Filtres de colonne sur les tableaux", items: [
    ["Interface", "Filtres de colonne (ColFilter) sur SAV / MES (tickets, interventions, parc), Livrables produit, Modifications, Passeport ORC (S/N et états), Cash in prévu et tableaux du Manager (charge par PJ, initial vs révisé)."],
  ] },
  { v: "594", t: "Filtres de colonne dans Achats, Production turbines et Production ORC", items: [
    ["Achats / Appro", "Filtres de colonne : PO (fournisseur, statut, projet, source), lignes par machine, transports, articles."],
    ["Production turbines", "Filtres étape, projet, type au-dessus de chaque tableau."],
    ["Production ORC", "Filtres de colonne : à l'atelier, composants manquants, stock."],
  ] },
  { v: "595", t: "CoTech : slide avant la décision ; tri au clic sur les colonnes", items: [
    ["CoTech", "Validation = À présenter (décision en séance, slide support) ; bouton Slide dans À valider ; vue Liste ; tri des sujets et des actions."],
    ["Interface", "Tri au clic sur les colonnes de tous les tableaux filtrables, y compris Achats, Production turbines et Production ORC."],
  ] },
  { v: "596", t: "Émojis des titres choisis", items: [
    ["Interface", "Émojis des titres de page selon le choix de Gabriel (maquette V595)."],
  ] },
  { v: "597", t: "CoTech : tri sur tous les sujets ; Passeport ORC filtré par CdP ORC et gamme", items: [
    ["CoTech", "Tri sur tous les sujets (sans regroupement par séance)."],
    ["Passeport ORC", "Filtres CdP ORC et gamme (Passeport, Configurations) ; colonne CdP ORC filtrable dans S/N et états."],
  ] },
  { v: "598", t: "Copie vers la bêta : CoTech et Production ORC", items: [
    ["Réglages", "Copie production → bêta : CoTech, livrables, retours, Production ORC (documents et collections orc_*)."],
  ] },
  { v: "599", t: "CoTech : un PowerPoint pensé pour décider", items: [
    ["CoTech", "PowerPoint direction B (question au centre) : garde, déroulé en frise, actions par urgence, note de décision par sujet ; niveau des impacts."],
  ] },
  { v: "600", t: "Liste : tri par arrivée, dates passées en tête", items: [
    ["Liste", "Tri par arrivée : dates passées en tête."],
  ] },
  { v: "601", t: "Tableaux à pleine hauteur, plus de barre de défilement inutile", items: [
    ["Liste", "Tableaux à pleine hauteur ; plus de barre de défilement de page inutile."],
  ] },
  { v: "602", t: "Gantt : l'année en un coup d'œil, à présenter et à exporter en PDF", items: [
    ["Gantt", "Vue de l'année (fil arrivée → tests → départ, gamme, pays, charge par mois), export PDF, mode sans noms de clients."],
  ] },
  { v: "603", t: "Accueil : la gestion des accueils par rôle passe dans Réglages", items: [
    ["Réglages", "Onglet Accueils par rôle (ex-barre de l'accueil « Voir l'accueil de… / Gérer les accueils »)."],
  ] },
  { v: "604", t: "Gantt de l'année : épuré, aux couleurs du calendrier", items: [
    ["Gantt", "Vue de l'année épurée : couleurs du calendrier, barres de 12 px, départ écrit sur le fil, sans charge ni décompte."],
  ] },
  { v: "605", t: "Finance : le tableau complet devient une page du site", items: [
    ["Finance", "Tableau complet en page du site (CashBoard) : 4 onglets, saisie dans les cellules, À traiter, export Excel ; ancien tableau accessible pendant la transition."],
  ] },
  { v: "606", t: "Finance : toute la page défile, plus seulement le tableau des jalons", items: [
    ["Finance", "Défilement de toute la page au lieu du seul tableau des jalons."],
  ] },
  { v: "607", t: "Finance : statut changé sur place, délais de paiement, cash par mois avec totaux", items: [
    ["Finance", "Tableau complet repensé : Vue d'ensemble, menu de statut sur place, colonne Échéance, délai de paiement par client, balance âgée, Cash par mois avec totaux, fiche du jalon au centre."],
  ] },
  { v: "608", t: "Finance : l'initial de Cash par mois suit la même règle que l'export Excel", items: [
    ["Finance", "Initial de Cash par mois, de la courbe de l'année et du chiffre « Encaissé » aligné sur l'export Excel (à défaut, date prévue) ; montant reçu pour les jalons payés."],
  ] },
  { v: "609", t: "Finance : retards en rouge dans Cash par mois, un paiement ne touche plus qu'un jalon", items: [
    ["Finance", "Cash par mois : retards en rouge, ligne « dont en retard », ouverture sur le mois en cours ; identifiants des jalons réparés, une action « payé » ne touche qu'un jalon."],
  ] },
  { v: "610", t: "Finance : le graphique de Cash par mois se réduit", items: [
    ["Finance", "Cash par mois : bouton « Réduire le graphique » / « Afficher le graphique », mémorisé sur le poste."],
  ] },
  { v: "611", t: "Finance : une colonne par information dans le tableau des jalons", items: [
    ["Finance", "Jalons : une colonne par information, titres de groupe et filets (Facture, Délai, Encaissement, Où on en est), ligne survolée surlignée."],
  ] },
  { v: "612", t: "Livrables produit : une couleur par projet", items: [
    ["Livrables produit", "Une couleur par projet (bande et fond de la case Projet), palette catégorielle du site."],
  ] },
  { v: "613", t: "Retards : le retard du départ affiché quand on déclare un retard", items: [
    ["Retards", "Déclarer un retard : retard du départ vs initial, déjà déclaré, reste à expliquer, bouton « Mettre N j » ; Livrables produit : bande de couleur seule."],
  ] },
  { v: "614", t: "Synthèse du lundi des chefs de projet, par mail à 10 h", items: [
    ["Manager", "Synthèse du lundi des chefs de projet : mail du lundi 10 h (fonction serveur syntheseCdpLundi), réglage et test dans Manager › Personnes et accès."],
  ] },
  { v: "615", t: "Passeport ORC : un seul défilement sur les écrans à 150 %", items: [
    ["Passeport ORC", "Hauteur du livre adaptée aux petits écrans (minimum 280 px au lieu de 460) : plus de double défilement à 150 %."],
  ] },
  { v: "616", t: "Fiches projet, rapport, livrables produit et accès CoTech", items: [
    ["Fiches projet", "Brouillon du point de la semaine, voyants séparés par machine ; rapport : commentaires des voyants entiers, livrables produit, contact du chef de projet ; Livrables : recherche du projet ; CoTech dans Accès par page."],
  ] },
  { v: "617", t: "Rapports PowerPoint sans message « Réparer »", items: [
    ["Fiches projet", "Rapports PowerPoint (CdP, CoTech) remis au format avant téléchargement : plus de message « Réparer » ; nom de fichier sans accent coupé."],
  ] },
  { v: "618", t: "SAV / MES : l'onglet Compétences pour toute l'équipe SAV", items: [
    ["SAV / MES", "Compétences visible pour le rôle SAV / MES (même en Lecture) et réglable dans Accès par page."],
  ] },
  { v: "619", t: "Passeport ORC : roues et injecteurs tirés de Production turbines", items: [
    ["Passeport ORC", "Roue et injecteur choisis parmi le stock de Production turbines (gamme du PJ), plus de liste écrite à la main ni de saisie libre."],
  ] },
  { v: "620", t: "Passeport ORC › Configurations : la configuration machine par familles", items: [
    ["Passeport ORC", "Configurations : volute, jacket water, connecteurs, électronique de puissance, Schaffner, flexible, aérotherme, pompe de lub, mitraillettes par familles, saisie sur place et référence par gamme."],
  ] },
  { v: "621", t: "Passeport ORC : import du tableau de configuration plus juste", items: [
    ["Passeport ORC", "Import du Tableau configuration machines : « TBC with PM » ignoré, Schaffner « -------- » / « N/A » = Aucun."],
  ] },
  { v: "622", t: "Passeport ORC : « Autre valeur » pour la fréquence et la tension", items: [
    ["Passeport ORC", "Fréquence et tension : « Autre valeur » pour une plage ; reference.json de Production ORC régénéré par script."],
  ] },
  { v: "623", t: "Passeport ORC : page « Configuration machine » par familles", items: [
    ["Passeport ORC", "Page « Configuration machine » dans le passeport de chaque PJ, par familles, modifiable sur place."],
  ] },
  { v: "624", t: "Production ORC : la disposition de la Checklist Montage", items: [
    ["Production ORC", "Disposition de l'app d'origine (menu « Menu », accueil, sélection de gamme, boutons de l'étape, 3D à gauche) aux couleurs du Cockpit."],
  ] },
  { v: "625", t: "RAI : S/N doublés pour les 180 et lecture du S/N à la caméra", items: [
    ["RAI", "S/N doublés selon la gamme (180 LT : turbines ; 180 MT : turbines, pompe cycle, drives) ; lecture du S/N à la caméra."],
  ] },
  { v: "626", t: "Production ORC : mise en service des données en trois étapes", items: [
    ["Production ORC", "Réglages de la page : import des données en trois étapes guidées, avec le fichier attendu et l'état de chacune."],
  ] },
  { v: "627", t: "Production ORC : l'import des étapes des gammes est accepté par la base", items: [
    ["Production ORC", "Étapes des gammes enregistrées en texte quand elles contiennent des tableaux imbriqués (refusés par Firestore)."],
  ] },
  { v: "628", t: "Production ORC : sous-pages comme les autres pages", items: [
    ["Production ORC", "Sous-pages dans l'en-tête (sélecteur des autres pages) et dans le menu de gauche ; plus de bouton « Menu »."],
  ] },
  { v: "629", t: "Production ORC : les réglages dans leur sous-page", items: [
    ["Production ORC", "Sous-page « Réglages » (propriétaire) pour l'accès, les correcteurs et l'import des données."],
  ] },
  { v: "630", t: "Production ORC : caisses atelier dans l'ordre de l'ordo", items: [
    ["Production ORC", "Caisses de l'ordo : prêtes à J-14, priorité modifiable, suppression, appros longs (Achats / Appro), nouveau logo."],
  ] },
  { v: "631", t: "Passeport ORC : configuration installée et nécessaire", items: [
    ["Passeport ORC", "Configuration installée et nécessaire : grille de pastilles, familles repliables, fiche de contrôle dans le passeport."],
  ] },
  { v: "632", t: "Passeport ORC : toutes les cases de la configuration se règlent", items: [
    ["Passeport ORC", "Toutes les cases réglables (roues, injecteurs, bouchages, pompes, vannes), en-têtes en diagonale, icônes de famille, passeport sur deux lignes."],
  ] },
  { v: "633", t: "Passeport ORC : colonnes en couleur et configuration en tuiles", items: [
    ["Passeport ORC", "Configurations : couleur par famille, cases régulières, tous les PJ triés ; passeport : tuiles Réf. / Installé."],
  ] },
  { v: "634", t: "Passeport ORC : tous les projets dans Configurations", items: [
    ["Passeport ORC", "Tous les projets (parc SAV et tableau de configuration compris), en-têtes lisibles, électrique et logiciel sans « Installé »."],
  ] },
  { v: "635", t: "Passeport ORC : Configurations ne se fige plus", items: [
    ["Passeport ORC", "Configurations fluide avec tous les projets (tableau calculé une fois, bulle sans redessin)."],
  ] },
  { v: "636", t: "Passeport ORC : Configurations s’affiche tout de suite ; copie bêta sans photos", items: [
    ["Passeport ORC", "Affichage progressif de Configurations (lignes par paquets, chacune mémorisée)."],
    ["Version bêta", "Copie production → bêta sans les photos (livret, étapes des machines, Production ORC)."],
  ] },
  { v: "637", t: "Onboarding RH (page et kit) ; Configurations aux en-têtes figés", items: [
    ["Onboarding RH", "Page Onboarding RH (arrivées, parcours, réglages) et kit pour le Claude du responsable RH."],
    ["Passeport ORC", "Configurations : en-têtes et colonne Machine figés au défilement."],
  ] },
  { v: "638", t: "Passeport ORC : configuration appliquée à plusieurs machines du même projet", items: [
    ["Passeport ORC", "« Appliquer aussi à » : un choix de configuration sur plusieurs machines du même projet, un seul « Annuler »."],
  ] },
  { v: "639", t: "Passeport ORC : Configurations fluide avec tous les projets", items: [
    ["Passeport ORC", "Lignes visibles seulement et recalcul machine par machine : plus de gel avec tous les projets."],
  ] },
  { v: "640", t: "Passeport ORC : Configurations famille par famille, relevé des temps", items: [
    ["Passeport ORC", "Une famille à la fois, export complet, relevé des temps (propriétaire), colonne figée sous le menu."],
  ] },
  { v: "641", t: "Passeport ORC : Configurations du Parc Machines reprend tout le passeport", items: [
    ["Passeport ORC", "Infos Turbines, SAV et Achats dans la configuration machine et le tableau du parc ; multi-ORC réparé ; mitraillettes Oui / Non."],
  ] },
  { v: "642", t: "Passeport ORC : parc par tranches, toutes les colonnes, machines liées ; S/N et états dans Projets", items: [
    ["Passeport ORC", "Toutes les colonnes, en cours par défaut, expédiées par tranches de 100 PJ ; machines liées (même configuration)."],
    ["Projets", "S/N et états dans Projets."],
  ] },
  { v: "643", t: "Passeport ORC : la configuration écrit dans la fiche de lancement de fab ; armoire supplémentaire", items: [
    ["Passeport ORC", "Configuration et fiche de lancement de fab synchronisées ; infos électriques de l’armoire supplémentaire (EPC)."],
  ] },
  { v: "644", t: "Passeport ORC : catégories et réponses de la configuration machine réglables", items: [
    ["Passeport ORC", "Catégories, éléments et réponses de la configuration machine réglables dans les Réglages du passeport."],
  ] },
  { v: "645", t: "Onboarding RH : nouvelle page du responsable RH intégrée", items: [
    ["Onboarding RH", "Retour du kit du responsable RH intégré (parcours par étapes, vues manager / ressource, annuaire, rapport d’étonnement)."],
  ] },
  { v: "646", t: "Tests : jours précis par testeur et invitations ; organigramme de la BU", items: [
    ["Tests", "Jours précis par testeur (séquencer un test), une invitation Google par suite de jours, « Choisir mes jours » pour le testeur."],
    ["Onboarding RH", "Organigramme de la BU construit depuis l’annuaire."],
  ] },
  { v: "647", t: "Planificateur : toutes les tâches sont publiées (Gantt et Calendrier)", items: [
    ["Planificateur", "Tâches ajoutées publiées et dessinées dans le Gantt et le Calendrier ; une tâche déplacée est un changement à publier."],
  ] },
  { v: "648", t: "Organigramme en arbre ; test mis en avant dans la Liste", items: [
    ["Onboarding RH", "Organigramme en arbre (cartes, liens, effectif, repli, « Voir les pôles »)."],
    ["Liste", "Test mis en avant au choix parmi les tests du planificateur."],
  ] },
  { v: "649", t: "Onboarding RH : import de l’équipe fiable, doublons", items: [
    ["Onboarding RH", "Import de l’équipe fiable (service = BU), suppression des doublons, vider l’équipe."],
  ] },
  { v: "650", t: "Onboarding RH : organigramme « Arbre par pôles »", items: [
    ["Onboarding RH", "Organigramme « Arbre par pôles » (maquette n° 1) ; colonne Pôle dans l’annuaire."],
  ] },
  { v: "651", t: "Onboarding RH : organigramme fidèle à la maquette, suppression rapide", items: [
    ["Onboarding RH", "Organigramme identique à la maquette 1 ; suppression rapide (un clic, Annuler, sélection) ; Réglages en pleine largeur."],
  ] },
  { v: "652", t: "Onboarding RH : l’organigramme ouvre la page de chacun", items: [
    ["Onboarding RH", "Organigramme relié aux parcours : un nom ouvre la page de la personne (parcours ou carte d’équipe)."],
  ] },
  { v: "653", t: "Animations : les 10 de la page Onboarding RH dans tout le Cockpit", items: [
    ["Cockpit", "10 animations de réussite (maquette v653) ; rien ne bouge si « réduire les animations »."],
  ] },
  { v: "654", t: "Production turbines : retour de Jérémie fusionné", items: [
    ["Production turbines", "Retour du kit de Jérémie fusionné avec les changements du site (aucun perdu)."],
  ] },
  { v: "655", t: "Calendrier : Grille et Frise par machine", items: [
    ["Calendrier", "Vues Grille et Frise par machine : tâches du planificateur, jalons clés, avancement dans le temps."],
  ] },
  { v: "656", t: "Calendrier : Agenda et Mois retirés", items: [
    ["Calendrier", "Vues Agenda et Mois retirées ; la Grille remplace le mois au téléphone."],
  ] },
  { v: "657", t: "Calendrier de production et Gantt de production", items: [
    ["Calendrier", "Calendrier de production en blocs (opérations du planificateur à la suite, codes et couleurs)."],
    ["Gantt", "Gantt de production en jours, semaines, mois ou trimestre."],
  ] },
  { v: "658", t: "Planificateur : codes et couleurs des opérations", items: [
    ["Planificateur", "Réglage des codes et couleurs des opérations (Calendrier de production, Gantt)."],
  ] },
  { v: "659", t: "Production turbines : projets propres à la production turbines", items: [
    ["Production turbines", "Projets prod turbines (retour de Jérémie)."],
  ] },
  { v: "660", t: "Calendrier et Gantt : jours, semaines, mois, noms des tâches en entier", items: [
    ["Calendrier", "Jours, semaines, mois ; tâches du planificateur en toutes lettres (maquette v662)."],
    ["Gantt", "Jours, semaines, mois ; une ligne par tâche sous chaque PJ (maquette v662)."],
  ] },
  { v: "661", t: "Calendrier et Gantt : défilement libre, « Production » seulement, PJ repliables", items: [
    ["Calendrier", "Défilement libre (30 semaines, 66 semaines, 22 mois), glisser à la souris, « Production » au lieu de montage méca / élec."],
    ["Gantt", "Glisser à la souris, « Tout replier / Tout déplier », noms des tâches en italique sous la barre de chaque PJ."],
  ] },
  { v: "662", t: "Configuration turbine partagée (passeport, fiche projet, Besoins turbines), projets installés, moins de défilements", items: [
    ["Passeport ORC", "Bouchages en − / + sur place ; configuration turbine commune avec la fiche projet et les Besoins turbines."],
    ["Turbines", "« Projets installés » dans Besoins turbines."],
    ["Configurations du Parc Machines", "Moins de défilements inutiles (hauteur des zones qui défilent)."],
  ] },
  { v: "663", t: "RAI : import d'un rapport d'acceptation interne au format Excel", items: [
    ["Passeport ORC", "Import d'un RAI Excel dans la RAI du passeport, avec aperçu et photos."],
  ] },
  { v: "664", t: "RAI : import avec les photos du dossier, lecture plus souple", items: [
    ["Passeport ORC", "Import d'un RAI avec les photos de son dossier, rattachées aux points."],
  ] },
  { v: "665", t: "Turbines : attributions des mails à valider, bouchages selon l'injecteur", items: [
    ["Turbines", "Attributions des turbines relevées dans les mails, validées par oui / non."],
    ["Passeport ORC", "Bouchages selon les ouvertures de l'injecteur ; cadran Turbine unique."],
  ] },
  { v: "666", t: "Passeport : turbines des PJ expédiés et clos, injecteur des mails", items: [
    ["Passeport ORC", "Turbines des PJ expédiés et clos dans le passeport."],
  ] },
  { v: "667", t: "Turbines : unique source de la roue, de l'injecteur et des bouchages", items: [
    ["Turbines", "Configuration turbine réglée seulement dans Turbines, lue partout ailleurs."],
  ] },
  { v: "668", t: "Fiche projet : les pénalités dans la carte Finance", items: [
    ["Fiche projet", "Pénalités lues dans la carte Finance."],
  ] },
  { v: "669", t: "Turbines : configurations des anciens projets reprises du tableau ; pages à pleine hauteur", items: [
    ["Turbines", "Configurations des anciens projets reprises du Tableau configuration machines (CSV, oui / non)."],
    ["Besoins turbines", "Pages à pleine hauteur (useFitHeight)."],
  ] },
  { v: "670", t: "KPI : Capacité de l'atelier (CA, charge, leviers) ; configuration « 2 × 20 kW »", items: [
    ["KPI", "Sous-page Capacité : simulateur de capacité de l'atelier (artefact intégré, maquette B)."],
    ["Turbines", "Configuration « 2 × 40 kW » renommée « 2 × 20 kW »."],
  ] },
  { v: "671", t: "Passeport ORC : roue, injecteur et bouchages réglés sur place ; retour au passeport", items: [
    ["Passeport ORC", "Roue, injecteur, bouchages réglés sur place (prévu de Turbines + fiche de lancement de fab lancée)."],
    ["Passeport ORC", "Bouton « Retour au passeport » après l'ouverture de Turbines (navBack.js)."],
  ] },
  { v: "672", t: "Passeport ORC : étapes clôturées, fiche de lancement de fab validée par rubrique, RAI (désignation et S/N, photos rangées par S/N)", items: [
    ["Passeport ORC", "Étapes clôturées mais modifiables (P.closed) ; sous-domaine tout OK au vert ; animations OK / NOK et à l'enregistrement."],
    ["Fiche de lancement de fab", "Fermer / Valider par fenêtre (L.valid), équipe et ressources, révision + lien réseau."],
    ["RAI", "Désignation et S/N séparés (row.nm), composants ajoutés / retirés (compAdd / compOff), photos rangées par S/N (OCR) ou par recherche ; import refusé proprement si le site a été mis à jour."],
  ] },
  { v: "673", t: "Passeport ORC : page d'accueil", items: [
    ["Passeport ORC", "Accueil animé (PassportHome.js, calculs passportHome.js) : recherche, à la une, 4 chiffres, à traiter, récents, conformité, parc par étape."],
  ] },
  { v: "674", t: "Finance : liste des jalons d'un mois plus grande, sans défilement horizontal", items: [
    ["Finance", "Fenêtre des jalons : 1280 px, libellés à la ligne, défilement vertical seulement."],
  ] },
  { v: "675", t: "Fenêtres plus grandes, sans défilement horizontal", items: [
    ["Tests", "Checklists de debug et de tests : colonnes en largeur fixe, libellés à la ligne, défilement vertical seulement."],
    ["Turbines", "Fenêtres agrandies (1100 à 1400 px), sans défilement horizontal."],
  ] },
  { v: "676", t: "Passeport ORC : pompes cycle proposées, fiche de lancement de fab allégée", items: [
    ["Passeport ORC", "Pompes cycle proposées par gamme (récapitulatif BE003-DC004 repris dans les Réglages, sans les prix)."],
    ["Passeport ORC", "Fiche de lancement de fab : équipe et ressources retirées, tuiles qui ouvrent leur rubrique, tampon « Validé » posé sur la rubrique."],
  ] },
  { v: "677", t: "Passeport ORC : Design et configuration machine réunis, fiche de lancement de fab reliée", items: [
    ["Passeport ORC", "Design fusionné dans la configuration machine ; fiche de lancement de fab qui reprend la configuration et le même projet ; N/A ; achats saisissables à la main."],
    ["Passeport ORC", "Étape 06 au vert selon la fiche ; Fabrication sans composants ; Tests réduit avec retour sur la checklist de debug et le PV de FAT."],
  ] },
  { v: "678", t: "Passeport ORC : fiche de lancement de fab en tuiles, une ligne = un « Valider »", items: [
    ["Passeport ORC", "Fiche de lancement de fab en tuiles : lignes lues dans la configuration machine, un « Valider » par ligne, blocages (à définir, monté ≠ nécessaire, pièce en retard), « Revalider » si la valeur change."],
    ["Passeport ORC", "Lignes ajoutées ou retirées ; état des lieux des caisses atelier (Production ORC) ; « Lancer en production » quand tout est validé."],
  ] },
  { v: "679", t: "Turbines : les projets SAV (SAV468, suite du PJ468) se choisissent comme les PJ", items: [
    ["Turbines", "Projets SAV (SAV468 = suite du PJ468) dans la demande de turbines SAV et dans « Affaire / client » ; une turbine affectée à SAV468 revient à la demande SAV468."],
  ] },
  { v: "680", t: "Turbines : la demande SAV dit de quoi on a besoin (turbines, roue, injecteur)", items: [
    ["Turbines", "Coches Turbines / Roue / Injecteur dans la demande de turbines SAV ; besoins, compteurs et remplissage automatique ne comptent que les pièces demandées."],
  ] },
  { v: "681", t: "Passeport ORC : les tuiles de la fiche de lancement de fab directement dans l'étape", items: [
    ["Passeport ORC", "Tuiles et lignes à valider de la fiche de lancement de fab directement dans l'étape du passeport ; les rubriques du dossier et les signatures restent en dessous."],
  ] },
  { v: "682", t: "Passeport ORC : le panneau de gauche des étapes se réduit", items: [
    ["Passeport ORC", "Panneau de gauche des étapes réductible à une ligne (pictogramme, titre, état), choix mémorisé sur le poste."],
  ] },
  { v: "683", t: "Planificateur, les noms des tâches se changent", items: [
    ["Planificateur", "Toutes les tâches se renomment d'un clic sur leur nom (vide = nom d'origine)"],
  ] },
  { v: "684", t: "Passeport ORC, la RAI en tuiles comme la fiche de lancement de fab", items: [
    ["Passeport ORC", "RAI en tuiles : six tuiles avec anneau et coche, détail en dessous, « Tout OK », « Aller aux signatures »"],
  ] },
  { v: "685", t: "Passeport ORC, la RAI directement dans son étape", items: [
    ["Passeport ORC", "RAI directement dans l'étape du passeport (plus de fenêtre)"],
  ] },
  { v: "686", t: "Menu, les sous-pages de la page ouverte se replient", items: [
    ["Menu", "Sous-pages de la page ouverte repliables (flèche), choix gardé sur le poste"],
  ] },
  { v: "687", t: "Planificateur, les tâches se comptent à la demi-journée", items: [
    ["Planificateur", "Durées et décalages par 0,5 j, début l'après-midi, barres coupées à midi"],
  ] },
  { v: "688", t: "Passeport ORC, l'avancement des achats dans l'étape Appro / Achats", items: [
    ["Passeport ORC", "Avancement des achats : barre globale, gros composants, familles, PO repliés"],
  ] },
  { v: "689", t: "Planificateur, les Couloirs à la demi-journée", items: [
    ["Planificateur", "Couloirs : barres coupées à midi, glisser et durée par 0,5 j"],
  ] },
  { v: "690", t: "Achats / Appro, la synchronisation Odoo ne bute plus sur la limite d'index de Firestore", items: [
    ["Achats / Appro", "Synchro Odoo : exemptions d'index Firestore (po, lignes, composants, projets, fournisseurs), message d'erreur clair"],
  ] },
  { v: "691", t: "Sécurité et lisibilité, le lot P1 de l'audit", items: [
    ["Sécurité", "Bibliothèques servies par le site (SheetJS 0.20.3, ExcelJS, Leaflet, three.js, pptxgenjs), photos supprimées par l'auteur ou un admin, contrastes en sombre et débordements sur téléphone"],
  ] },
  { v: "692", t: "Lot P2 de l'audit : plus de code PIN, connexion, passeport et charge du planificateur", items: [
    ["Sécurité", "Plus de code PIN (suppressions confirmées sur place), faille critique des fonctions serveur corrigée"],
    ["Connexion", "Valeurs au repos en gris, schéma sans étiquettes illisibles sur téléphone"],
    ["Planificateur", "Charge par semaine juste avec les demi-journées et les réserves"],
    ["Passeport ORC", "Étape Appro / Achats en retard tant qu'une commande l'est"],
  ] },
  { v: "693", t: "Nouveautés, les notes de version reprennent", items: [
    ["Nouveautés", "Entrées V573 → V692 reprises du catalogue des versions ; le script de version les ajoute de nouveau"],
  ] },
  { v: "694", t: "Passeport ORC, désignations de la RAI reprises et configuration machine « prévu / monté »", items: [
    ["Passeport ORC", "RAI : désignation reprise de la configuration machine ou d'Achats (raiNamesOf)"],
    ["Passeport ORC", "Configuration machine : Référence / Prévu / Monté, turbine « pas encore montée » (turbPlanMount)"],
    ["Passeport ORC", "Armoire supplémentaire à droite, masquée sans armoire, « Non » l'emporte sur EPC"],
  ] },
  { v: "695", t: "Fiche projet, le fil du retard ; Passeport ORC, composants ajoutés ou retirés par machine", items: [
    ["Fiche projet", "Fil du retard : décalage du départ, jours expliqués et à expliquer, frise, journal, déclaration en trois étapes"],
    ["Passeport ORC", "Composants ajoutés ou retirés par machine, colonnes grisées dans Configurations"],
  ] },
  { v: "696", t: "Sécurité et vitesse, tests des règles Firestore et paquet de départ allégé", items: [
    ["Sécurité", "Tests des règles Firestore avec l'émulateur (npm run test:rules)"],
    ["Accueil", "Paquet de départ allégé : Liste et cadrans de l'accueil chargés à la demande"],
  ] },
  { v: "697", t: "SAV / MES, retours de l'équipe : tickets, interventions, planning et compétences", items: [
    ["SAV / MES", "Retours de l'équipe SAV : tickets, interventions, planning, feuillet, compétences"],
    ["Personnes et accès", "Animations des boutons"],
  ] },
  { v: "698", t: "Accès, un seul système : le rôle de chacun, page par page", items: [
    ["Sécurité", "Un seul système d'accès (audit R1) : rôle par page, Production ORC dans les accès, plus d'admins par liste"],
  ] },
  { v: "699", t: "KPI Capacité, prix par machine ; Accès par page, sous-pages manquantes", items: [
    ["KPI", "Capacité : prix par machine (part des jalons de Finance, hors EPC)"],
    ["Personnes et accès", "Sous-pages de Production ORC, Achats, Finance et S/N et états"],
  ] },
  { v: "700", t: "Planificateur, « Atelier calme » : une seule barre, Gantt allégé", items: [
    ["Planificateur", "« Atelier calme » (maquette piste A) : barre unique, Gantt sans quadrillage, charge en colonnes"],
  ] },
  { v: "701", t: "KPI Capacité, plus clair : un seul panneau Hypothèses, le détail replié", items: [
    ["KPI", "Capacité : panneau Hypothèses en 4 étapes (fin des petites fenêtres), détails repliés"],
  ] },
  { v: "702", t: "Audit, lot suivant : lissage à la demi-journée, écran de connexion, transports", items: [
    ["Planificateur", "Lissage à la demi-journée (audit C2)"],
    ["Connexion", "État du cycle une seule fois, colonne de 420 px (audit L3, L4)"],
    ["Accueil", "Véhicules des transports déplacés par transform (audit A2)"],
  ] },
  { v: "703", t: "Audit d'écran : zones de clic, petits textes, titres", items: [
    ["Accessibilité", "Audit d'écran : zones de clic élargies (liens, onglets), textes ≥ 11 px, sauts de titre corrigés"],
  ] },
  { v: "704", t: "Passeport ORC : configuration machine des anciens PJ du parc SAV", items: [
    ["Passeport ORC", "Configuration machine pour les anciens PJ du parc SAV"],
  ] },
  { v: "705", t: "SAV, carte du parc : plus d'erreur en quittant pendant un zoom", items: [
    ["SAV", "Carte du parc : zoom en cours terminé avant de retirer la carte (audit d'écran)"],
  ] },
  { v: "706", t: "Audit d'écran, dernières petites zones de clic", items: [
    ["Accessibilité", "Dernières petites cibles de l'audit d'écran : cases à cocher, menu d'état, champs fichier, épingles de carte"],
  ] },
  { v: "707", t: "Personnes et accès, compétences cochables en plus du rôle", items: [
    ["Personnes et accès", "Compétences cochables (testeur, CoTech, correcteur des temps) au même endroit que le rôle (audit R3)"],
  ] },
  { v: "708", t: "Personnes et accès, tableau « Qui a quoi »", items: [
    ["Personnes et accès", "Tableau personnes × pages « Qui a quoi » (audit R4)"],
  ] },
  { v: "709", t: "Connexion, compte refusé : message clair et « Changer de compte »", items: [
    ["Connexion", "Compte hors @enogia.com : message dédié et bouton « Changer de compte » (audit L6)"],
  ] },
  { v: "710", t: "Audit d'écran, plus aucun texte sous 12 px", items: [
    ["Accessibilité", "Plus aucun texte d'écran sous 12 px (audit d'écran : 580 → 0)"],
  ] },
  { v: "711", t: "Liste, accueil et KPI, alerte des achats en retard sur le lancement", items: [
    ["Achats", "PJ à risque quand ses achats arrivent après le lancement de la production (Liste, accueil, KPI)"],
  ] },
  { v: "712", t: "Fiche d'un PJ, journal des modifications", items: [
    ["Traçabilité", "Journal par PJ : passeport, RAI, fiche de lancement de fab et achats (qui, quand, avant → après)"],
  ] },
  { v: "713", t: "Sauvegarde quotidienne de toute la base", items: [
    ["Données", "Sauvegarde quotidienne exportée de toute la base (fonction serveur → Cloud Storage)"],
  ] },
  { v: "714", t: "Mode atelier hors ligne", items: [
    ["Atelier", "Mode hors ligne : données gardées sur l'appareil, modifications envoyées au retour du réseau"],
  ] },
  { v: "715", t: "Commentaires, texte protégé par le serveur", items: [
    ["Sécurité", "Garde serveur des commentaires : texte et auteur figés, suppression réservée aux admins (audit S5)"],
  ] },
  { v: "716", t: "Trois petits mouvements : % livré, onglets, changement de page", items: [
    ["Interface", "« % livré » qui se compte (passeport), trait qui glisse sous les onglets, fondu de 150 ms entre les pages (audit A4)"],
  ] },
  { v: "717", t: "Dépendances des crochets revues (audit D3)", items: [
    ["Qualité", "Exceptions exhaustive-deps revues : 31 inutiles retirées, 19 précisées, aujourd'hui recalculé au changement de jour (audit D3)"],
  ] },
  { v: "718", t: "Pages de kit, boutons alignés sur le site (audit D2)", items: [
    ["Qualité", "Pages de kit (Production turbines, Achats, Onboarding RH) : boutons et graisses alignés sur les briques du site (audit D2)"],
  ] },
  { v: "719", t: "Animations, choix de Gabriel appliqués", items: [
    ["Qualité", "Animations : choix de Gabriel appliqués (2 boucles retirées, 7 définitions mortes supprimées, halo de la case raccourci)"],
  ] },
  { v: "720", t: "Animations d'Onboarding RH sur CoTech, SAV, Demandes, cloche et Achats", items: [
    ["Animations", "Effets de réussite d'Onboarding RH étendus à CoTech, SAV, Demandes, cloche et Achats (validateFx, copie locale dans le kit Achats)"],
  ] },
  { v: "721", t: "Liste et Gantt plus lisibles", items: [
    ["Liste", "Colonne « À surveiller » (RAI, achats) à la place d'Avancement, états entiers"],
    ["Gantt", "Week-ends réduits en vue Jours, en-tête du Gantt détaillé dégagé"],
  ] },
  { v: "722", t: "Liste, Gantt et fiche d'un PJ plus clairs", items: [
    ["Liste", "Dates en lettres et plus légères, colonne Commentaires retirée"],
    ["Gantt", "Choix Tâches / Retards commun aux deux Gantt"],
    ["Fiche d'un PJ", "À traiter par urgence, Voyants sans pastilles vides"],
  ] },
  { v: "723", t: "Boutons « Encre » : moins de formes partout", items: [
    ["Tout le site", "Boutons, puces, choix, liens et filtres en style Encre"],
    ["Gantt", "Interrupteurs Week-ends et Par projet, échelle en mots"],
  ] },
  { v: "724", t: "Encre partout : filtres, pastilles, menus, fenêtres", items: [
    ["Tout le site", "Pastilles en point + mot, menus de filtre en texte"],
    ["Liste", "Filtres, outils et repères sans cadre"],
    ["Tests", "En-tête et pied de la fiche de tests allégés"],
  ] },
  { v: "725", t: "Fenêtres et compteurs en Encre", items: [
    ["Liste", "Compteurs en ligne de chiffres"],
    ["Retards", "Vues, filtre et formulaire en Encre"],
    ["RAI", "Outils et tuiles sans boîtes"],
  ] },
  { v: "726", t: "L'accueil en Encre", items: [
    ["Accueil", "Cadrans sans pastilles ni carrés d'icônes"],
  ] },
  { v: "727", t: "Fenêtres et checklists en Encre", items: [
    ["Tests", "Fiche de tests et checklists sans boîtes"],
    ["Fiche d'un PJ", "État en point + mot"],
    ["Commentaires", "Mentions et réactions en texte"],
  ] },
  { v: "728", t: "Retouche ciblée unslop", items: [
    ["Accueil", "Chiffres clés en une bande"],
    ["Fenêtres", "Fond plein, cartes sans ombre"],
    ["Tests", "Dernières pastilles en point + mot"],
  ] },
  { v: "729", t: "Checklists de Tests en liste et livret en mode d'emploi", items: [
    ["Tests", "Checklists en liste, détails sur un NOK"],
    ["Tests", "Récapitulatif des checklists dans la fiche"],
    ["Tests", "Livret en mode d'emploi"],
  ] },
  { v: "730", t: "Jalons écrits sur le Gantt et vue CODIR", items: [
    ["Gantt", "Jalons écrits avec leur date"],
    ["Gantt", "Vue CODIR de l'ordonnancement"],
  ] },
  { v: "731", t: "Le livret de configuration se modifie dans le site", items: [
    ["Tests", "Modifier le livret sur place"],
  ] },
  { v: "732", t: "Le planificateur en Encre", items: [
    ["Planificateur", "Planificateur en Encre"],
  ] },
  { v: "733", t: "Écran de connexion revu et ouverture sur l'accueil", items: [
    ["Connexion", "Écran de connexion revu (audit premium) et ouverture par le cadran"],
  ] },
  { v: "734", t: "Ouverture de l'accueil : le papier reste", items: [
    ["Connexion", "Relève « le papier reste » à la place de l'ouverture par le cadran"],
  ] },
  { v: "735", t: "Accueil : charge en gris et lignes lisibles sur téléphone", items: [
    ["Accueil", "Charge atelier en gris, lignes et étapes lisibles sur téléphone"],
  ] },
  { v: "736", t: "Menu : nombres à droite, sous-page marquée, suite signalée", items: [
    ["Menu", "Audit du menu : nombres à droite, sous-page marquée, suite signalée, pied sans cadre"],
  ] },
  { v: "737", t: "Liste : points visibles en sombre, en-têtes allégés, cartes en mots", items: [
    ["Liste", "Audit de la Liste : points visibles en sombre, en-têtes allégés, Projet sur une ligne, cartes en mots ; écran de connexion de nouveau neutre"],
  ] },
  { v: "738", t: "Gantt : légende complète, départ écrit une fois, téléphone en deux lignes", items: [
    ["Gantt", "Audit du Gantt (vue Retards) : légende, départ unique, étape dans la barre, flèches hors fenêtre, aujourd'hui en encre, téléphone"],
  ] },
  { v: "739", t: "Checklists et livret : OK lisible en sombre, animations de validation, livret modifiable pendant un contrôle", items: [
    ["Tests", "Checklists et livret : OK lisible en sombre, animations de validation, « Modifier » le livret pendant un contrôle"],
  ] },
  { v: "740", t: "Tests : un référent et un suppléant pour chaque test FAT", items: [
    ["Tests", "Référent et suppléant par test FAT (Catalogue, checklist de tests)"],
  ] },
  { v: "741", t: "Tests : livret, checklist de debug et checklist de tests en un seul parcours", items: [
    ["Tests", "Livret et checklists : frise, étape verrouillée, récap et signature du livret, passage automatique au debug puis aux tests"],
    ["Tests", "Livret : blocs graphique, validation et schéma annoté"],
  ] },
  { v: "742", t: "Calendrier : aujourd'hui en encre, jalons en mots, Semaines en bandes", items: [
    ["Calendrier", "Aujourd'hui en encre, trois états de tâche légendés, jalons en mots avec leur date, événement hors de la vue au bord, étape du jour en mots"],
    ["Calendrier", "Semaines en bandes continues, période écrite dans la barre, téléphone en deux lignes avec filtres repliés"],
  ] },
  { v: "743", t: "Liste : colonne « À surveiller » réservée aux achats, CdP ORC et admins", items: [
    ["Liste", "Colonne « À surveiller » et repères RAI / Achats des cartes réservés aux achats, CdP ORC et admins"],
  ] },
  { v: "744", t: "SAV : la reprise de l'historique ne remet que les lignes cochées", items: [
    ["SAV", "Reprise de l'historique au choix : tickets et interventions cochés un à un, projets du parc en option"],
  ] },
  { v: "745", t: "Planificateur : aujourd'hui en encre, rien de coupé au bord, dates en mots", items: [
    ["Planificateur", "Aujourd'hui en encre, jalons et barres écrits au bord de la vue (← / →), PJ écrit une fois, durée écrite une fois"],
    ["Planificateur", "Tableau : rang du PJ, plaque, dates en mots, « Commence après » en mots ; planning sur toute la hauteur ; Couloirs : charge des semaines légendée ; téléphone : une ligne par PJ"],
  ] },
  { v: "746", t: "Planificateur : colonne des PJ resserrée", items: [
    ["Planificateur", "Poignée de priorité dans la colonne N°, priorité seulement si un PJ en a une, nom avant le S/N, jalons proches sur une seule étiquette"],
  ] },
  { v: "747", t: "SAV : la reprise n'efface plus rien, restauration depuis la sauvegarde", items: [
    ["SAV", "Reprise de l'historique : plus d'effacement d'une liste vide ; restauration des tickets et interventions depuis la sauvegarde quotidienne"],
  ] },
  { v: "748", t: "Fiche d'un PJ : départ écrit une fois, dates en mots, tuiles qui s'ouvrent", items: [
    ["Fiche d'un PJ", "Court repère d'état, dates en mots, départ dans sa tuile seulement, tuiles en défaut cliquables et absentes d'« À traiter », tuiles à filet, commentaire daté, pied en mots, téléphone en lignes"],
  ] },
  { v: "749", t: "SAV : restaurer les tickets depuis la copie bêta", items: [
    ["SAV", "Restauration des tickets et interventions depuis la copie bêta (planning/beta_sav)"],
  ] },
  { v: "750", t: "SAV / MES : priorités P1 à P5 ; livret écrit sans fichier Word", items: [
    ["SAV / MES", "Priorité des tickets de P1 à P5 (anciens : Haute = P1, Moyenne = P3, Basse = P5), « Priorité P1 ou P2 » dans les chiffres"],
    ["Tests", "« Écrire le livret » sans import Word, import Word en bouton secondaire"],
  ] },
  { v: "751", t: "Tests : invitations aux bonnes dates", items: [
    ["Tests", "Agenda .ics d'un testeur : un événement par suite de jours (identifiant unique) ; jours écrits dans l'invitation Google"],
  ] },
  { v: "752", t: "Tests : livret versionné, étapes libres", items: [
    ["Tests", "Livret commun à tous les PJ, versions numérotées ; modifié depuis un PJ : « tous les PJ » ou « seulement ce PJ »"],
    ["Tests", "Livret et debug : étapes libres avec rappel 📝 ; signature seulement quand tout est rempli"],
  ] },
  { v: "753", t: "Tests : le problème s'écrit sous le NOK", items: [
    ["Tests", "Livret : zone « Problème constaté » sous le NOK, plus de colonne de droite"],
  ] },
  { v: "754", t: "Tablette : plus de bande blanche à gauche", items: [
    ["Site", "Lien « Aller au contenu » rangé hors de l'écran sur tablette (position écrite sur place)"],
  ] },
  { v: "755", t: "Onboarding RH dans les accès par page ; Réglages en lecture", items: [
    ["Personnes et accès", "Onboarding RH (Arrivées, Parcours, Organigramme, Réglages) dans ACCESS_PAGES, Masqué par défaut ; Admin = vue RH complète"],
    ["Onboarding RH", "Lecture / écriture aussi par le niveau du rôle (règles Firestore) ; la liste access ne change que par le propriétaire"],
    ["Manager", "Entrée Réglages réservée au niveau Modifier du Calendrier de production (sinon elle ouvrait les fiches projet)"],
  ] },
  { v: "756", t: "Modifications plus lisibles ; référent des tests par machine", items: [
    ["Modifications", "Maquette v750 : un seul en-tête, blocs à filet, une ligne « Publiée le … par … », départs seuls dans la phrase, filtre Segmented, barre d'outils unique, plaques, écarts en chiffre, dates en mots, Ouvrir au survol, cartes au téléphone"],
    ["Tests", "Référent et suppléant des tests par machine (plans[PJ].ref / sup, peopleOfPlan, setPlanPeople)"],
  ] },
  { v: "757", t: "Tests : planning des bancs plus lisible", items: [
    ["Tests", "Maquette v757 : « Modifier la page » dans la barre du haut, bancs en cartes à filet avec leur état en tête (retard, jour n sur m, libre jusqu'au), référent et suppléant, dates en mots, « Derniers résultats » en une ligne s'il n'y en a pas"],
    ["Tests", "Planning des bancs : barres pâles à liseré (softTone), aujourd'hui en encre, machine suivante au bord droit (« PJ, date → »), téléphone = semaine jour par jour (PhoneWeek)"],
    ["Cadrans", "Pages Tests et KPI : grille des cadrans au pas fin (WidgetBoard fine), plus de bande vide sous une case"],
  ] },
  { v: "758", t: "Tests : Par testeur, Catalogue et Checklists plus lisibles", items: [
    ["Tests", "Par testeur (maquette v758) : machine en retard prolongée jusqu'à aujourd'hui sur la ligne de son testeur, barres softTone, nom seul, Agenda / Modifier au survol, « Sans testeur · N à affecter », aujourd'hui en encre, fériés hachurés, téléphone jour par jour"],
    ["Tests", "Catalogue : lecture d'abord, ligne modifiable sur place (nom, objectifs, référent, suppléant), ↑ ↓ Retirer au survol avec « Annuler », « Rétablir le modèle » dans le menu ⋯ (MoreMenu), cartes au téléphone"],
    ["Tests", "Checklists : sous-onglets Tabs, checklist de debug en liste avec une ligne modifiable, bascule « Contrôle optionnel », « Enregistré » en texte, Importer / Modèle d'origine dans ⋯ ; livret en un cadre ; fréquences aux colonnes étroites"],
  ] },
  { v: "759", t: "Commentaires plus lisibles", items: [
    ["Commentaires", "Maquette v759 : demande lisible sous le message (askLine : échéance en mots, en retard en rouge avec losange, faite / refusée / bien reçu), liste « vous attend d'ici … » (waitWords), dates en mots (whenWords), machines sans commentaire sur une ligne"],
    ["Commentaires", "Fil : pas de rond d'initiales, jours sur un filet, messages posés en bas, 72 caractères par ligne, privé = trait ambré, Réagir / Répondre / Supprimer en e-act ; cartes à filet ; Masquer les privés et Privé en interrupteurs"],
    ["Commentaires", "« Aussi sur d'autres PJ… » (AlsoMenu : machines du même projet en tête, sans « tout sélectionner ») ; aide de saisie corrigée (plus de « marquer traitée ») ; téléphone : saisie et Envoyer sur une ligne, en-tête sur une ligne"],
  ] },
  { v: "760", t: "Gantt CODIR plus clair", items: [
    ["Gantt", "Maquette v760 : vue CODIR, aujourd'hui en encre (trait fin, date soulignée, V742), machine partie en gris « ✓ parti le … », fabrication faite = plein, à venir = pâle avec liseré (lisible en sombre), légende dessinée, carte à filet rayon 12"],
    ["Gantt", "Frise jusqu'à un mois après le dernier départ (6 à 12 mois, codirSpan), chiffres « Départs à venir · jusqu'au … » et « et N déjà partie » (codirStats, testé), trimestres « · N machines », « Masquer les clients » en interrupteur, Présenter en action principale ; PDF aux mêmes repères ; téléphone : liste par trimestre avec barre d'avancement"],
  ] },
  { v: "761", t: "Gantt des tâches plus lisible", items: [
    ["Gantt", "Maquette v761 : barre de synthèse du PJ à la forme des tâches (fait gris, en cours plein, à venir pâle avec filet), ✓ sur ce qui est fini (filet visible en sombre, opLook), dates en mots (taskWhen, testé : « ✓ fini le … », « jusqu'au … »), départ en losange daté avec pointillés d'attente, épingles sur deux rangées sans chevauchement"],
    ["Gantt", "Barre d'outils : modes à gauche, échelle, Aujourd'hui en lien et filtres à droite ; « Tout replier » en tête de la colonne des PJ ; pas de libellé sous la barre d'un PJ déplié ; carte à filet rayon 12 ; téléphone : une carte par PJ, tâches en liste avec avancement"],
  ] },
  { v: "762", t: "Fiche d'un PJ, les infos de la Liste pour les autres", items: [
    ["Fiche d'un PJ", "Accès par ficheAccess (testé) : fiche complète pour le propriétaire, les admins, le rôle cdp (bandeau « PJ de X » sur le PJ d'un collègue) et le CdP ORC nommé ; chef d'atelier = Liste + jours de production + « Signaler un problème » ; autres (direction comprise) = Liste seulement"],
    ["Fiche d'un PJ", "Vue Liste : étape, ruban, dates de la Liste en tuiles (arrivée, début de production, tests, fin de production, départ avec l'écart à l'initial), contact du chef de projet ; « Poser une question à … » ouvre une saisie (AskBox) qui envoie un commentaire sans montrer le fil"],
  ] },
  { v: "763", t: "Turbines plus lisibles ; Transport des Achats", items: [
    ["Turbines", "Maquette v763 : Production (kit de Jérémie) — cartes à filet rayon 12, chiffres libellé au-dessus sur toute la largeur, flèches d'ordre seulement avec « Modifier la page », gamme en Segmented, sous-onglets sans chevauchement au téléphone, frise datée en mots avec aujourd'hui en encre et attentes d'arbre en gris, charge sans « 0 h » et suivant le sombre, repères du planning sans fond rose, Appro / CQ / NC sur une ligne quand tout est vide, Stock sur deux colonnes"],
    ["Turbines", "Besoins Prod et SAV : actions rares dans ⋯ (MoreMenu), légende sous la barre, carte à filet avec trait rouge en tête pour un retard, date en mots, « 55 j de retard », logements vides gris « Choisir », « aucune pièce posée sur 3 »"],
    ["Fiche d'un PJ", "Les dates de la Liste aussi dans la fiche complète (CdP, admin) ; la tuile Départ y est remplacée par la tuile du même nom des dates"],
    ["Achats / Appro", "Sous-page Transport ajoutée aux accès par page (achats.transport) et au menu : elle était renvoyée vers un autre onglet faute de niveau"],
  ] },
  { v: "765", t: "Production ORC plus lisible", items: [
    ["Production ORC", "Maquette v765 codée : cartes à filet sans ombre, boutons sans fond au repos ; Montage en deux colonnes (plus de carte « Prochainement » ni de bouton « Tableau de bord »), En cours / Historique en onglets soulignés, corbeille au survol ; Tableau de bord : 8 chiffres sur un cadre à filets (KpiBand), règles de calcul repliées, « À traiter » en liens avec trait rouge en tête ; Planning : « Planifier la semaine » seule action pleine, Écran TV, Équipe, Compétences et l'annulation dans ⋯ (OrcMore), aujourd'hui en encre, compétences dans la bulle du nom ; Stock : filtres d'état en onglets, familles en liste, vue en segmenté, actions de ligne au survol ; Caisses : point + mot, dates en mots, ordre et suppression dans ⋯ ; Requêtes et andon : 4 chiffres utiles, date des manquants en mots modifiable d'un clic ; À l'atelier (phase), Arrivées (en-têtes), Tâches (saisie, + PJ)"],
    ["Navigation", "PlanSwitch : le nombre d'un onglet s'écrit en gris (rouge pour un andon), plus de pastille encadrée"],
  ] },
  { v: "764", t: "Ressort en fin de défilement", items: [
    ["Liste", "installOverscroll (src/overscroll.js, rubber testé) : à la molette ou au pavé tactile, une zone qui défile arrivée en haut ou en bas étire son contenu (transform, 56 px au plus) puis revient (--e-dur-menu) ; pas sur Mac / iPhone (natif), pas au doigt, rien si « réduire les animations », ni quand un parent peut encore défiler ; data-no-spring pour refuser"],
  ] },
  { v: "766", t: "Achats / Appro plus lisible", items: [
    ["Achats / Appro", "Maquette v766 codée : cartes à filet, pastilles point + mot, notes sans fond à trait en tête, dates en mots (« 20 janv. », « 1 j de retard », « 33 j d'avance »), pluriels écrits ; onglets sur une ligne qui défile au téléphone"],
    ["Achats / Appro", "Projets : tableau d'une fiche resserré (réf. et désignation, besoin et cible, délai « 30 + 5 j », PO / ligne, statut et livraison prévue), Affecter une PO et Sous-ligne dans ⋯, Modifier la fiche et Verrouiller dans ⋯, écart avec l'ordo dit une seule fois"],
    ["Achats / Appro", "Synthèse Appro : un seul tableau groupé par scope avec les compteurs sur la ligne du groupe ; Transport : colonnes Pick-up et Arrivée en mots, règle de calcul repliée ; Configuration : Monter, Descendre, Renommer, Supprimer dans ⋯, scopes en casse normale ; Réglages : la liste d'adresses est retirée (Accès par page)"],
  ] },
  { v: "767", t: "Photos en direct dans la RAI ; retour entre les pages", items: [
    ["Passeport ORC", "RAI : « Photos en direct » (RaiLiveCam) — caméra ouverte, le point à photographier écrit en haut (plaques puis constats), chaque photo rangée sur ce point (step rai, ref = id du point), passage automatique au point suivant sans photo (réglable), ◀ ▶, Espace / Entrée, « Choisir une photo » sans caméra"],
    ["SAV / MES", "Parc : un clic sur une machine ouvre son passeport ORC (« Retour au Parc SAV ») ; la fiche du parc s'ouvre par « Modifier » au survol"],
    ["Navigation", "Une page ouverte depuis une autre (cadran, lien, pastille) montre « ← Retour : page d'avant » ; pas après un clic du menu, de la palette, du retour ou du bouton Précédent, ni entre deux vues du Planning"],
  ] },
  { v: "768", t: "RAI par famille ; code machine", items: [
    ["Passeport ORC", "RAI : un point S.O. est grisé et sort du total (rai.js raiSection, raiTiles) ; Inspection en tuiles de familles avec bandeau ; Documentation et Qualité rangées par famille avec « Relancer » sur un manquant ; une photo se prend en touchant la tuile de l'élément (RaiLiveCam sur ce seul point) ; tournée, import et PDF dans ⋯"],
    ["Passeport ORC", "Album photo par moment (À l'arrivée du skid, RAI, Au banc de test, Au départ, Sur le site du client) : les photos du montage se prennent dans la RAI, plus en double (albumSteps)"],
    ["Passeport ORC", "Fiche de lancement de fab : code machine calculé (machineCode.js, table ENOGIA : gamme, variateur, fluide, PLC, normes, vannes boucle chaude, machine spéciale), « ? » pour un choix manquant, modifiable à la main avec écart signalé ; repris dans la RAI (Informations, PDF) et le PV de tests"],
    ["Passeport ORC", "Signatures de la RAI : « Absent ? » → motif et « Signer à sa place » (signature marquée « à la place, absent »)"],
    ["SAV / MES", "Le demandeur d'une MES reste sur l'intervention (« Demandée par ») et se lit sur le planning pour tous"],
  ] },
  { v: "769", t: "Modifier la RAI ; ressort plus doux", items: [
    ["Passeport ORC", "« Modifier la RAI » (RaiEditor, menu ⋯ de la RAI, propriétaire et admins) : titres des pages, familles, points (nom et précision, contrôlé / vérifié par, photos demandées), ordre, retirer / rétablir ; enregistrement pour toutes les gammes, certaines gammes (une gamme de base couvre ses versions) ou seulement ce PJ, avec versions et journal (planning/raiModel, raiModel.js)"],
    ["Passeport ORC", "Une RAI entièrement signée fige son modèle (R.model) ; un point retiré garde ses réponses ; un point qui demande N photos reste à faire sans elles (réservoir : 2 photos)"],
    ["Navigation", "Ressort en fin de défilement : ressort physique sans rebond suivi image par image (springStep), plus d'à-coups d'un cran de molette à l'autre"],
  ] },
  { v: "770", t: "Ressort seulement en bas", items: [
    ["Navigation", "Ressort en fin de défilement : plus d'étirement en haut d'une zone, seulement en bas (installOverscroll)"],
  ] },
  { v: "771", t: "SAV / MES plus lisible", items: [
    ["SAV / MES", "Tickets : chiffres clés en une bande sans rond d'icône (deux chiffres et une ligne au téléphone), dates en mots, type en gris et priorité seule en couleur (PrioPill / TypePill), avancement en mots, « ＋ Nouveau ticket » dans l'en-tête de la liste"],
    ["SAV / MES", "Fiche d'un ticket : étape en cours marquée d'un trait, « Commenter » au survol, « Passer à : … »"],
    ["SAV / MES", "Planning des équipes : ouverture sur la semaine en cours, aujourd'hui en encre, « ＋ » des demandes au survol, barres sur deux lignes et lisibles en sombre, légende courte et « Comment faire ? », une seule action pleine dans les demandes (trait ambre)"],
    ["SAV / MES", "Disponibilités : interrupteurs, « Non dispo ou congés » au survol, règle de réservation repliée ; KPI : phrase si personne n'est encore allé sur site, graphiques à une couleur"],
  ] },
  { v: "772", t: "Projets plus lisible", items: [
    ["Projets", "Point de la semaine : bandeau de la semaine en trait ambre, étapes en mots ; voyants en liste légère à filets (« à renseigner ») ; quatre chiffres clés en bande ; jalons : écart en chiffre (rouge seulement s'il est mauvais), point cerclé à l'encre ; cadrans qui passent à la ligne, Livrables en chiffre et phrase"],
    ["Projets", "En-tête de la fiche : état en point + mot, « S/N à saisir », seul « Rapport » visible (CODIR et « Sur plusieurs projets… » dans ⋯) ; plus de pseudo-onglet du n° de PJ ; « Fiche plein écran » et « Aller à… » sans cadre"],
    ["Projets", "Liste des projets : interrupteurs (Expédiées, Slots libres, Regrouper), « en retard » en texte rouge, repères expliqués au survol ; au téléphone, le projet se choisit en haut de la fiche"],
    ["Projets", "S/N et états : tableau en lecture, une ligne s'ouvre en modification au clic, « Garder » le S/N prévu, « Attribuer les S/N » seule action pleine, « Coller une liste » et « Gérer les états » dans ⋯"],
    ["Projets", "Historique : « Supprimer » au survol (avec confirmation), étiquettes de la frise à filet gris ; Fiche projet en quatre colonnes, « À compléter » en trait ; Livrables produit : chiffres en bande, « Livré » en case pleine ; dates en mots"],
  ] },
  { v: "773", t: "CoTech plus lisible", items: [
    ["CoTech", "Fiche d'un sujet : la décision se prend en un seul choix en haut (À présenter, GO, NO GO, Renvoyé), priorité et séance à côté, « Clore » dans ⋯ ; la slide montre la décision sans la modifier ; « ＋ Confier une action » en lien"],
    ["CoTech", "Sujets : statut et priorité en point + mot, plus d'émojis dans les en-têtes de séance, « PowerPoint de la séance » au survol, mode d'emploi replié (« Comment faire ? ») ; au téléphone, cartes groupées par séance"],
    ["CoTech", "Séances : une liste, la date s'ouvre d'un clic (aussi « Changer la date » dans ⋯), « Retirer la séance » dans ⋯ ; À valider : trait ambre, Valider seule action pleine ; Actions : chiffres en bande, retard en trait rouge"],
    ["Tout le site", "Nombre d'un onglet en gris, rouge seulement pour une alerte ; « Comment faire ? » commun (HowTo)"],
  ] },
  { v: "774", t: "Mail à chaque demande ; ticket d'une intervention", items: [
    ["Demandes", "Mail immédiat à chaque personne citée dans une nouvelle demande (commentaire avec échéance, action de RAI nommée), à chaque destinataire ajouté et à chaque relance ; adresses @enogia.com seulement"],
    ["SAV / MES", "Ticket lié d'une intervention : la liste n'était vide que parce que le n° de PJ s'écrivait autrement (PJ411, PJ411-1, SAV411) ; elle propose les tickets du projet, puis tous les autres, avec leur objet"],
  ] },
  { v: "775", t: "Finance plus lisible", items: [
    ["Finance", "Maquette v775 codée en gardant la page : statuts en point + mot sans fond (losange pour un retard), écarts et cases en retard en chiffre rouge sans fond, dates en mots, aujourd'hui en trait d'encre (courbe, frise, mois en cours souligné), un seul libellé de fin sur la courbe, « Encaissé » en encre"],
    ["Finance", "Jalons : champs de l'en-tête d'un PJ sans cadre jusqu'au survol, « ＋ Jalon » et ⋯ au survol, EPC et options en interrupteurs ; fiche d'un jalon : « Changer de PJ » et « Supprimer » dans ⋯ ; « Ancien tableau » dans ⋯"],
    ["Finance", "Encaissements : « 291 400 € · 4 factures », groupes en point + mot ; fiche du lundi : envoi automatique en interrupteur, envois datés en mots ; téléphone : deux chiffres clés par ligne"],
  ] },
  { v: "776", t: "KPI plus lisible", items: [
    ["KPI", "Maquette v776 codée en gardant la page : contexte de la réponse en ligne grise, statuts en point + mot (losange pour un écart), semaines avec leur date en mots (« cette sem. » soulignée), toutes les semaines creuses citées, retards en rouge partout, Bilan sans italique avec ses valeurs"],
    ["KPI", "Semaines : cases pâles et chiffre en encre, surcharge sans fond en rouge avec ◆ ; consigne CODIR dans « Comment faire ? » ; Explorer : listes écrites en texte"],
    ["KPI", "Qualité et fiabilité : question, chiffres et tableaux affichés d'emblée ; Capacité : question en tête, capacité en trait d'encre ; téléphone : période dans une liste"],
  ] },
  { v: "777", t: "Passeport ORC plus lisible", items: [
    ["Passeport ORC", "Synthèse : la ligne reprend les 9 étapes du passeport (Arrivée, Configuration, Appro, Fiche de lancement de fab, Fabrication, Tests, RAI, Départ, MES et SAV), chaque étape ouvre sa page ; la Synthèse défile d'un bloc ; retard de la fiche de lancement de fab sans fond ; état en point + mot, liens soulignés ; « Dossier machine (PDF) » en bouton sec"],
    ["Passeport ORC", "Accueil : À traiter en point + mot (losange rouge pour un délai), nombre gris, filtres en Segmented ; le parc étape par étape sans caisses grises, « ◆ à traiter » écrit ; dates en mots partout"],
    ["Passeport ORC", "Pages d'étape en liste à filets ; carte « à modifier » sans fond ; Réglages en lecture, une ligne s'ouvre au clic, actions rares dans ⋯ ; téléphone par requête de conteneur (‹ machine › sur une ligne)"],
  ] },
  { v: "778", t: "Demandes plus lisible", items: [
    ["Demandes", "Repère d'échéance sans fond (chiffre dans la couleur du jugement : rouge « +3 j retard », jour et mois en mots sinon), date en mots (dateWords), retard dit une seule fois"],
    ["Demandes", "Plus de bouton plein : « Fait » et « Relancer » à filet ; chiffres du haut en ligne de texte (retard en rouge), nombres des onglets en gris ; plus de rond d'icône dans le titre des volets"],
    ["Demandes", "« Je m'en occupe » / « Ouvrir la RAI » / « Relancer » au survol (toujours au doigt) ; téléphone : volets empilés par requête de conteneur (edem)"],
  ] },
  { v: "779", t: "Une ligne par ORC dans le passeport", items: [
    ["Passeport ORC", "Machine du parc SAV à plusieurs ORC (nbOrc, sinon nombre de S/N) = une ligne par machine PJxxx-1 à PJxxx-N, S/N dans l'ordre (legacyRows)"],
  ] },
  { v: "780", t: "Calendrier plus lisible", items: [
    ["Calendrier", "Étiquettes du bord (« départ … → ») sur la bande des jalons, jamais sur une barre ; un jalon proche du bord visible devient l'étiquette du bord (jalBand)"],
    ["Calendrier", "Colonne des PJ et mise en page étroite selon la largeur du calendrier (container ecal) ; une ligne d'outils et légende repliée au téléphone ; S49 collé au bord"],
    ["Calendrier", "Cadre à filet ; mode d'emploi dans « Comment faire ? » ; menu d'un jour : boutons communs, cases à l'encre, « pas de production » seulement si retiré"],
  ] },
  { v: "781", t: "PJ337 et PJ446 à part dans Configurations", items: [
    ["Passeport ORC", "Configurations : tranches d'expédiées « PJ337 » et « PJ446 » à part (SHIP_ALONE), la centaine écrit « sauf PJ337 / PJ446 »"],
  ] },
  { v: "782", t: "Cloche plus lisible, couleurs du cash par mois", items: [
    ["Notifications", "Maquette v782 (A1, B1) : plus de rond d'icône teinté, point non lu à l'encre (◆ rouge = retard), dates en mots (spanWords, whenNotif), PO en retard une par ligne, ✓ ⏱ dans une colonne à droite, « Confirmer » à filet, plus de bouton plein dans le fil, @Nom en violet ; pastille de la cloche à l'encre, rouge seulement si retard (actionsLate, remplace V564) ; « Bien reçu » sans émoji"],
    ["Finance", "Cash par mois : une part par statut dans chaque case (cells[m].parts), trait et fond pâle de la couleur de la légende, retard en rouge ◆ ; un clic sur une part liste ses seuls jalons"],
    ["Calendrier", "Glisser (clic droit maintenu partout, clic gauche dans le Calendrier et le Gantt) verrouillé sur son sens dominant (axeOf)"],
  ] },
  { v: "783", t: "OK en vert, NOK en rouge", items: [
    ["Tests", "Checklists (CheckDialog) et livret (TestFiche) : OK choisi en vert forêt (T.emerald600), NOK en rouge, texte par inkOn ; même code couleur que la RAI et le passeport (demandé : un peu de couleur sur l'effet encre)"],
  ] },
  { v: "784", t: "Retards plus lisibles", items: [
    ["Retards", "Maquette v784 (A1, B1, C1) : phrase-réponse en tête, bloc « À expliquer » (delayGaps : décalage du départ − jours déclarés, « Déclarer N j » prérempli), causes sans retard en une ligne de liens, cartes à filet sans ombre, « +9 j » sans fond, dates en mots, suppression par askConfirm au survol, avertissement en gris, « Gérer les causes » dans ⋯ ; téléphone par @container edelay"],
    ["Retards", "Analyse : question en tête, chiffres en bande, « À expliquer », Retard par PJ en classement déclaré + à expliquer (GapBar)"],
  ] },
  { v: "785", t: "Personnes et accès plus lisibles", items: [
    ["Personnes et accès", "Maquette v785 (A1, B1, C1) : Personnes en tableau à lire (nom, adresse, rôle, pôle, compétences, PJ), ligne ouverte au clic (rôle, pôle, compétences en Chip toggle, accueil et PJ, « Retirer » en texte rouge) ; explication dans HowTo, « Coller une liste » et « Personnes retirées » dans ⋯, filtre par rôle en liste, tri en Segmented"],
    ["Personnes et accès", "Accès par page : liste des rôles à gauche (roleNav, comme Rôles), niveaux en mots à l'encre (LevelPicker), pages non enregistrées sur une ligne à trait orange, barre d'enregistrement seulement avec un changement ; Rôles : nom en titre, Renommer / Supprimer dans ⋯ ; Qui a quoi en mots, propriétaire par son nom, clic sur un rôle ouvre bien ses accès ; largeur étroite par @container eacc / epeople"],
  ] },
  { v: "786", t: "Fermetures de l'atelier plus lisibles", items: [
    ["Réglages", "Maquette v786 (A1, B1, C1) : fermetures triées (à venir, passées repliées), dates en mots (closureSpan), jours ouvrés perdus ; « Ajouter une fermeture » ouvre une ligne de saisie sur place (ClosureForm, « Ajouter » dit pourquoi il est grisé) ; clic sur une ligne = modification ; Supprimer dans ⋯ avec « Annuler » ; plus de carte à ombre ; @container eclo au téléphone"],
  ] },
  { v: "787", t: "Carte des PJ plus lisible", items: [
    ["Accueil", "Maquette v787 (A1, B1, C1), style Graphite gardé : épingles, chiffres et noms en px d'écran (12 px, plus de texte de 4 px) ; étiquettes espacées de 8 px sur une hauteur plus juste, « machine(s) », dates en mots ; « et N autres » mène à la liste ; onglets en mots avec le nombre en gris et le trait de la visite ; liste par pays sous la carte (plaques cliquables + départ) à la place de la phrase, seule au téléphone"],
  ] },
  { v: "788", t: "Retours plus lisibles", items: [
    ["Retours", "Maquette v788 (A1, B1, C1), ampoule et couleurs de la V557 gardées : liste par date sans carte, type en point + mot dans sa couleur (retourInk), date en mots (whenWords), rôle en clair (roleLabel), page en lien (onOpenView) ; « ✓ Fait » / « Rouvrir » en action de ligne (e-act) avec « Annuler » ; mode d'emploi dans HowTo ; fenêtre : choix = liseré de sa couleur (plus d'aplat plein), « Annuler » sans cadre, page par son nom (pageL, src/pageNames.js) ; @container eret au téléphone"],
  ] },
  { v: "789", t: "Écran atelier plus lisible", items: [
    ["Écran atelier", "Maquette v789 (A1, B1, C1) : aujourd'hui en encre souligné (plus de rouge), dates en mots (dateWords, spanW), « Fin prod » → Packing (stageWord) ; case à deux étapes en deux étages (fini la diagonale) ; client sur deux lignes ; chiffres clés : trois chiffres (libellé au-dessus), barres à l'encre sans zéros, « Le mois prochain » en phrases ; touches de clavier masquées après 5 s, de retour à la souris ou au clavier"],
  ] },
  { v: "790", t: "Nouveautés plus simples à préparer", items: [
    ["Réglages", "Maquette v790 (A1, B1, C1) : une version qui a sa note (releaseNotes.js) propose les lignes de la note (catalogLines, clés « v#n0 »), le texte du catalogue se replie en « Détail technique » ; groupe = nom + date en mots ; ligne cochée = case à l'encre + trait à gauche ; « Tout décocher » dans ⋯ ; barre de publication collée en bas, bouton grisé expliqué ; vidéos : liste « Vidéo pour » (● = en ligne), mode d'emploi dans HowTo", "admin"],
  ] },
  { v: "791", t: "Onboarding RH plus lisible", items: [
    ["Onboarding RH", "Maquette v791 (A1, B1, C1), page du kit : liste en cinq colonnes (poste · service · contrat · manager sous le nom, prochaine échéance et rapport sous l'étape, filtres au-dessus), filtres en mots + point, statuts sans fond (pill, Dot), dates en mots (fd), cartes à filet, zéro à l'encre ; fiche : identité en lecture puis « Modifier », Repasser en préparation / Supprimer dans ⋯, mode d'emploi replié ; checklist : case Validé verte pleine, état en point + mot, « Qui » en texte (champ au survol), « Non concerné » au survol"],
  ] },
  { v: "792", t: "Rapport CODIR plus lisible", items: [
    ["Rapport CODIR", "Maquette v792 (A1, B1, C1), écran de préparation seulement (pages imprimées inchangées) : barre sur une ligne (« Rapport CODIR du 9 déc. », « changer la date », Chip toggle, un seul compte, Btn pri, IconBtn croix) ; raccourcis en liens « Choisir : tous · hors expédiés · à risque · à risque et vigilance · aucun » ; ligne sans fond, voyant le plus grave en point + mot (À risque / Vigilance), « expédiée » en gris ; textes ≥ 12 px ; téléphone (< 700 px) : Segmented Projets / Aperçu / Réglages, Exporter collé en bas"],
  ] },
  { v: "793", t: "SAV / MES, sous-pages plus lisibles", items: [
    ["SAV / MES", "Maquette v793 (B1, C1 ; Compétences inchangée à la demande) : Disponibilités — cases de 46 px, en-tête « lu 7 » (semaine au-dessus des lundis), cases en mots courts (n° du PJ, « pas d'int. », « congés », « form. »), « Disponibles » gris, rouge sous la taille d'une équipe ; Parc — cinq colonnes avec deuxième ligne grise (fournitures et tickets sous le PJ, application, mise en service, n° de contrat), zones de la carte en mots + point ; KPI — KRow nomme les valeurs absentes dans une phrase, HBars vide masquée, Reçus et Clos séparés, double point corrigé ; Planning — demandes sans trait orange, date rouge seulement une fois dépassée, nombre en gris"],
  ] },
  { v: "794", t: "Une couleur par étape, horloge pour les retards", items: [
    ["Tout le site", "Maquette v794 (A2, B1, C2) : étapes du Gantt / Calendrier = couleurs des états (STAGE_HUES : arrivée #8ECAE6, production #1D3557 seule couleur, tests #FFB703, packing #2A9D8F, départ #2D6A4F) ; Montage élec #3A6494 (ex-#48CAE4) ; confettis aux mêmes couleurs"],
    ["Tout le site", "Retard = LateMark (horloge Phosphor, SharedUI) au lieu du losange ; Pill bad en point rond sauf texte de retard (isLateWord) ; autres défauts rouges (risque, problème, P1, bug) en point rond ; surcharge KPI « ! » ; T.fontMono = Satoshi (JetBrains Mono retirée) ; kits Onboarding, Achats, Production turbines et Production ORC régénérés"],
  ] },
  { v: "795", t: "Montants au centime dans Finance", items: [
    ["Finance", "eur (cashBoardUi) affiche les centimes quand le montant en a (cents, test src/cashEur.test.js) ; parseEur de CashBoard et CashInEncaissements arrondit au centime ; corrige le champ qui réenregistrait un montant arrondi à l'euro après un simple passage dans la case"],
  ] },
  { v: "796", t: "Livret sans numéros devant les titres", items: [
    ["Tests", "réglage book.noNum du livret (bascule « Numéros devant les titres » de BookEditor, setNoNum) ; numéros lus par stepNums / withNum (bookEdit.js, testé) dans l'éditeur et BookReader ; noNum suit snapOf et les versions, bookDiff le signale (« numéros des titres retirés »)"],
  ] },
  { v: "797", t: "Configuration machine : noms des composants et N/A", items: [
    ["Passeport ORC", "achatScopes garde la désignation (names) ; liveOfPj et raiPrefill écrivent le nom (compName : réponse connue contenue dans la désignation, sinon la désignation), jamais le code article ; NA / isNa / naWord (passportConfigs.js, testés) : « Non requis » s'écrit N/A, case grisée (tone na) dans Configurations"],
  ] },
  { v: "798", t: "Vitesses turbines en rpm, turbine B N/A", items: [
    ["Tests", "libellés vitesses / rpm (TestFiche VibBlock, SpeedTable, ChecklistsView, DebugChecklist, debugPdf, passeport) ; oneTurbine / isTurbB (testFiche.js, testés) : vibRows(model, gamme) marque na la turbine B des gammes 20 et 100, exclue de vibProgress / speedProgress(debug, model, gamme), N/A grisé à l'écran et dans le PDF"],
  ] },
  { v: "799", t: "Checklist de debug plus lisible", items: [
    ["Tests", "DebugChecklistStep à la forme de BookStep (couverture, rubriques cliquables, « Reprendre la checklist · rubrique », signature obligatoire) ; total = contrôles + vibrations + vitesses (étape, fenêtre, rail de la fiche) ; CheckDialog start = rubrique où ouvrir ; CheckRecap n'est plus utilisé par la checklist de debug"],
  ] },
  { v: "800", t: "Couverture du livret à la machine", items: [
    ["Tests", "DocCover (src/components/DocCover.js) commun au livret (BookStep) et à la checklist de debug : n° de PJ, nom du projet (getPjMeta), bandeau et marque-page à la couleur de la gamme (gammeColorOf sur GAMME_COLORS), puissance en kW (powerOf) en filigrane ; test src/docCover.test.js"],
  ] },
  { v: "801", t: "Livret à la couleur de la gamme, checklists sur porte-bloc", items: [
    ["Tests", "DocCover teinté par la gamme (coverTint : couleur de gamme mêlée au marine foncé) ; ClipCover (porte-bloc, premières lignes cochées) pour la checklist de debug et la checklist de tests"],
    ["Tests", "Étape Checklist de tests à la forme de la checklist de debug : avancement global, une ligne par famille (ouvre la fenêtre sur sa rubrique, CheckDialog start), signature des testeurs, « Reprendre la checklist »"],
    ["Tests", "BenchCard (Au banc maintenant) : Configuration, Debug et Tests (usePjBook, debugProgress, vibrations et vitesses comprises) et le total"],
  ] },
  { v: "802", t: "Toutes les interventions datées au planning SAV", items: [
    ["SAV / MES", "normInters remet les dates en forme (interDates : jour seul, une date = un jour, dates inversées) ; offTeam : ligne « hors équipe » pour une personne absente de l'équipe ; planDays(today, inters) s'étend aux interventions (3 ans en arrière au plus) ; test src/savV802.test.js"],
  ] },
  { v: "803", t: "Tests plus lisibles, recherche rapide SAV", items: [
    ["Tests", "VibBlock : un seul tableau, une colonne par turbine (vitesse figée, vibrations, limite, résultat, vitesses relevées) ; SpeedTable retiré"],
    ["Tests", "Étape « Présence » fusionnée dans « Qui teste ? » (fiche de tests à 5 étapes) ; okFieldOf / okField (CheckList) : n° de carte SIM obligatoire sur un test Carte SIM OK ; BenchCard en couleur"],
    ["SAV / MES", "savMatch (recherche sans casse ni accents, tous les mots) dans Tickets et Interventions ; HistoryImport et BackupRestore seulement en bêta (DOC_PFX) ; test src/v803.test.js"],
  ] },
  { v: "804", t: "Planning SAV, interventions en même temps et absences", items: [
    ["SAV / MES", "PlanningView : couloirs par personne (laneUp sur planBars, hauteur de ligne selon le nombre de couloirs) ; offRuns : absences regroupées en périodes (week-end compris entre deux jours d'une même absence), bloc hachuré nommé ; légende « Absence » ; démo : INT-089 en conflit, congés et formation"],
  ] },
  { v: "805", t: "Ticket et intervention du même projet", items: [
    ["SAV / MES", "sameProject / linkProblem (savFlow.js, testés) ; ticketChoices ne propose plus d'autres projets ; InterDialog : liste limitée, lien incohérent en rouge, Enregistrer bloqué, ticket retiré si le PJ change de projet ; saveInter refuse ; TicketDialog : PJ du ticket bloqué si une intervention liée est d'un autre projet"],
  ] },
  { v: "806", t: "Vibrations par turbine, signature réparée, alerte de lien SAV", items: [
    ["Tests", "VibBlock : un tableau par turbine (Mesure, Relevé, Plage ou limite, Résultat), turbine N/A en une ligne grisée ; TestDialog : « Étape suivante » bornée à steps.length (plantage à Signature depuis la fusion Présence de la V803)"],
    ["SAV / MES", "InterDialog : PJ toujours visible en tête, « Ticket lié » à côté ; PlanningView : warnWeeks / badLinks (linkProblem) → icône warning dans l'en-tête de semaine et sur la barre ; démo : INT-089 liée à un ticket du PJ906"],
  ] },
  { v: "807", t: "Certification dans Équipe et client", items: [
    ["Fiches projet", "Bloc Équipe et client en modification : CertifTag (même enregistrement que Machine) au-dessus de ChefsEpcEditor"],
  ] },
  { v: "808", t: "Bulles de Configurations qui défilent", items: [
    ["Passeport ORC", "PassportConfigs : popBox et CellPop bornés à la hauteur de l'écran (maxHeight, overflowY auto, overscroll contain, data-no-spring)"],
  ] },
  { v: "809", t: "Lignes Design réglables", items: [
    ["Passeport ORC", "designFieldsOf / designFieldsAll (launchFab.js, testés) : doc.designFields { id, label, opts, off } sinon DESIGN_FIELDS ; DesignSettings dans Réglages du passeport (saveDesignFields) ; lu par PassportBook, PassportFull, LaunchBoard et le PDF de la fiche de lancement de fab"],
  ] },
  { v: "810", t: "Échéance des actions modifiable", items: [
    ["Fiches projet", "WeekFill › Actions : champ date par action (due, deadline effacé, première date gardée dans due0, bulle « Date initiale ») ; WeeklyPoint : Item cliquable (onOpen → onFill(\"actions\"))"],
  ] },
  { v: "811", t: "Rappel du point de la semaine", items: [
    ["Accueil", "RoleHome (rôle cdp) : bandeau « Point de la semaine N à remplir » — projets de mes PJ en cours (un par projet multi-ORC) dont getPjMeta().pointAt n'est pas dans la semaine (weekKey de cdpWeekly) ; plaque cliquable → enogia:openSynthese"],
  ] },
  { v: "812", t: "Signer et valider en grand", items: [
    ["Passeport ORC", "ActionDock / NextStep / DockLink (src/components/ActionDock.js) : barre collée en bas, ce qui reste en mots, traits d'avancement, une action pleine 44 px ; RAI (SignRoom), signatures de la fiche de lancement de fab (PassportFull), clôture d'étape (PassportBook, retirée du panneau), Valider d'une rubrique (LaunchBoard), Valider la signature (TestsTab SignForm)"],
  ] },
  { v: "813", t: "Signer la checklist en grand", items: [
    ["Tests", "DebugChecklist : pied de la checklist — action principale BIG (44 px, 15 px), grisée si désactivée, consigne à gauche ; le livret avait déjà son bouton de 44 px et son pager"],
  ] },
  { v: "814", t: "Remettre une case à définir", items: [
    ["Passeport ORC", "UNDEF (\"__undef\", passport.js) dans pass[PJ].cfg[el] : rowOf / setCfg / machineState → prévu vide, état undef (sauf monté signalé ensuite) ; MachinePop « Remettre à définir (?) » → pickUndef (machines cochées, monté effacé, Annuler) ; test passportUndef.test.js"],
  ] },
  { v: "815", t: "Site plus fluide", items: [
    ["Accueil", "useAppData : mises à jour des gros documents (machines, SAV, demandes SAV, achats, prodTurbines) en startTransition (later) ; App : livret de Tests lu sur Tests, transports et Cash in produit sur l'accueil, livrables dans le Manager ou la fiche projet en fenêtre (popPage déclaré plus haut)"],
  ] },
  { v: "816", t: "Configurations plus fluide", items: [
    ["Passeport ORC", "PassportConfigs : colSig mémorisé par document (plus de JSON.stringify des réglages à chaque image du défilement) ; signature d'une ligne sans P.hist ; fenêtre de lignes mise à jour en startTransition"],
  ] },
  { v: "817", t: "Cadrans d'accueil triés", items: [
    ["Accueil", "Tri de Gabriel : 18 cadrans retirés (chiffres seuls, Machines par état, Fiches suiveuses, Écarts, Mentions, Raccourcis, Derniers résultats, Postes de test, Tests, Au banc cette semaine, Fins de production, Prochaines arrivées) ; fusions : Tableau des départs → Prochains départs (Grande), Départs par mois → Départs du trimestre (Grande), répartitions → « Machines en cours » (chef / pays / gamme), Alertes → À surveiller, À traiter → À faire, Visites → FAT client / NOBO, Cash in → À encaisser ; HOME_ALIAS reprend les dispositions enregistrées"],
  ] },
  { v: "818", t: "Cadrans d'accueil plus lisibles", items: [
    ["Accueil", "Maquette v818 validée : WidgetBoard fine sur l'accueil (hauteur au contenu) ; Head : titre + nombre, phrase dessous ; règles de calcul en HowTo ; Prochaines arrivées (gamme, testeur, lien bancs) ; Départs du trimestre (date, étape ou retard) ; À encaisser (total à l'encre, retard / encaissé / 30 j) ; Départs à l'heure (pas de taux sous 3 départs) ; Charge (semaines au-dessus en mots) ; Jalons, RAI avant départ (une date, point + mot) ; Fiches à signer (échec en rouge) ; Ma semaine et Au banc (filet, « libre »)"],
  ] },
  { v: "819", t: "Le test en cours sur l'accueil", items: [
    ["Accueil", "testPlan.currentTest (testé) : test « en cours », sinon le prochain à faire, dans l'ordre de progressOf ; cadran « Au banc aujourd'hui » : nom de la machine puis « en cours : … » / « à suivre : … », barre et compte empilés à droite"],
  ] },
  { v: "820", t: "Derniers cadrans d'accueil triés", items: [
    ["Accueil", "Cadrans « à voir » tranchés : retirés Ligne d'atelier (→ parcours), Mes demandes (→ focus), Avancement moyen (→ pjs) via HOME_ALIAS ; gardés La journée, Avancement des projets (Excel) ; Objectifs de la semaine dans l'accueil atelier, SKID ORC à faire livrer (livAtelier) dans l'accueil achats"],
  ] },
  { v: "821", t: "Planificateur allégé", items: [
    ["Planificateur", "PlannerGantt : SerieTag retiré (et la case « N° de série » du menu, ui.hideSn ignoré), plus de « jalon » écrit sur l'arrivée et le départ, plus de rang « n° N » (ordre de passage) à côté de Production et du banc"],
  ] },
  { v: "822", t: "Fin de l'audit du code", items: [
    ["Code", "Audit V690, point D3 fini : les 72 exceptions react-hooks/exhaustive-deps sans raison (60 du site, 12 des pages de kit : Production turbines, Onboarding RH, Production ORC, Achats) disent pourquoi après « -- » ; kits régénérés"],
  ] },
  { v: "823", t: "Planning SAV plus fluide", items: [
    ["SAV / MES", "PlanningView : la période vue est tenue par VisTitle (seul redessiné au défilement, plus de setVis sur tout le planning) ; planBars / clashSet / dayLoad mémorisés ; « N interventions en même temps » et la barre rouge de conflit ne comptent que les interventions qui ne sont pas finies (to ≥ aujourd'hui)"],
  ] },
  { v: "824", t: "Calendrier et Gantt plus fluides", items: [
    ["Calendrier", "CalendarMachines : la partie visible (vp) n'est relue qu'à l'arrêt du défilement (readVpLate, 120 ms) au lieu de chaque image ; galerie : 31 tâches longues (≈ 2 s) → 2 sur 30 pas de défilement"],
    ["Gantt", "GanttView : syncFromBottom relit la fenêtre visible (vw) à l'arrêt du défilement (120 ms), plus à chaque image"],
  ] },
  { v: "825", t: "Mesure de vitesse", items: [
    ["Site", "SpeedProbe (propriétaire, ?mesure=1 / « Arrêter la mesure ») : gels du navigateur (tâches longues > 50 ms) rangés par page (pageL) et par action (clic, défilement, clavier, ouverture de page, données reçues) ; calculs dans speedLog.js (testé) ; relevé dans localStorage, copié par « Copier le relevé », rien n'est envoyé"],
  ] },
  { v: "826", t: "Connecteur Claude (MCP)", items: [
    ["Personnes et accès", "Fonctions mcpCockpit / mcpCockpitBeta (functions/mcp.js, MCP Streamable HTTP sans état, lecture seule) ; outils chercher_pj, fiche_pj, departs, retards dans src/mcpCockpit.js (testé, copié par sync-functions) : niveau Lecture de la page Planning, fiche selon ficheAccess, Onboarding jamais exposé ; jetons personnels (empreinte SHA-256 dans planning/mcpTokens, propriétaire seul) créés et révoqués dans Manager › Accès (McpTokensPanel)"],
  ] },
  { v: "827", t: "Connexion de Claude avec le compte ENOGIA", items: [
    ["Personnes et accès", "OAuth 2.1 dans functions/mcp.js : découverte (oauth-protected-resource, oauth-authorization-server, openid-configuration ; en-tête WWW-Authenticate resource_metadata), enregistrement dynamique (/register, retours https ou localhost), /authorize → site ?mcpAuth=…, écran McpConsent (jeton Firebase vérifié par /consent : compte @enogia.com connu du Cockpit), code à usage unique + PKCE S256, /token (accès 1 h, renouvellement tournant 30 j) ; collection mcpAuth (empreintes, fermée aux règles) ; adresse modifiable dans le panneau (planning/mcpTokens.url)"],
  ] },
  { v: "828", t: "Le Cockpit s'ouvre sans réseau", items: [
    ["Accueil", "Service worker (src/service-worker.js, InjectManifest de react-scripts) : tout le site (index.html, CSS, JS de toutes les pages, logos et icônes de public/) gardé sur l'appareil à la première visite et mis à jour à chaque déploiement ; une page du site sans réseau = index.html gardé ; bibliothèques de public/vendor, images et polices gardées après la première utilisation. Production et bêta séparées (swMine, src/swScope.js, testé). Enregistré par src/swRegister.js, jamais en développement ni sur localhost. Les données restent celles du cache Firestore persistant (V714)."],
  ] },
  { v: "829", t: "KPI Capacité : le CA possible l'an prochain", items: [
    ["KPI", "Maquette v828-capacite-ca-possible : la page s'ouvre sur l'année suivante et répond en CA (au planning → pipe à signer → place libre jusqu'à la charge visée) ; barre du CA possible, 4 chiffres (CA au planning, CA si le pipe signe, charge avec le pipe, CA encore possible) ; le pipe se règle par gamme avec + et − ; charge visée 85 / 90 / 100 % sur place ; place libre remplie plus grosses machines d'abord (capFill) et tableau « un seul modèle » (oneModel) ; charge mois par mois avec la place libre ; leviers en tableau. Modèles = gammes du planning (gammeModel : 10LT à 180MT) au lieu des configurations turbine : les anciens réglages par configuration ne sont plus lus."],
  ] },
  { v: "830", t: "KPI Capacité en trois onglets", items: [
    ["KPI", "Sous-onglets (Tabs) sous la réponse : Chiffre d'affaires (barre du CA possible, 3 chiffres, pipe par gamme, CA cumulé), Charge de l'atelier (charge, heures libres, mois le plus chargé, combien de machines, charge mois par mois, leviers, machines fabricables), Détails (ressources, coût d'un arrêt, temps et charge par gamme, détail mensuel, machines reprises). Chaque onglet porte son chiffre clé (CA possible, charge en %, rouge au-delà de la tolérance) ; « voir la charge » sous CA encore possible. Maquette v830-capacite-onglets validée. Hypothèses dans une fenêtre (portail, aria-modal, Échap, en-tête et boutons fixes, contenu qui défile) ; « Régler » d'un bloc l'ouvre sur son étape."],
  ] },
  { v: "831", t: "Le S/N dans Configurations", items: [
    ["Passeport ORC", "Maquette v831-configurations-colonne-sn, forme B : S/N en 12 px gris sous le nom du projet dans la colonne Machine (snOf : numSerie de la fiche du PJ, sinon S/N du parc SAV), dans la signature de la ligne (rowCache). Menu ⋯ « Importer des S/N… » : même ImportPanel que Machines ORC › S/N et états, sur toutes les machines du parc (anciennes comprises), écrit numSerie par savePjMetaOverride. Lecture de la liste sortie dans src/serieList.js (testée) : le S/N à tirets est trouvé même suivi d'autres colonnes (année, gamme, « Y »). MoreMenu s'ouvre du côté où il a la place."],
  ] },
  { v: "833", t: "Chercher un composant dans le Passeport ORC", items: [
    ["Passeport ORC", "Accueil du passeport : la recherche lit aussi les composants de la configuration machine de tout le parc (compIndex : mêmes valeurs que Configurations, prévu et monté, sans Oui / Non ni N/A ; index calculé à la première recherche de 2 caractères). Résultats groupés par valeur (compMatches : sans casse, accents, espaces ni tirets ; plus de machines d'abord), avec l'élément, le nombre de machines et les plaques des PJ, un clic ouvre le passeport."],
  ] },
  { v: "834", t: "La Liste ne laisse plus passer les lignes au-dessus des titres", items: [
    ["Liste", "Le tableau de la Liste n'a plus de marge au-dessus de son en-tête figé (padding haut à 0) et l'en-tête couvre la bande au-dessus de lui (ombre pleine de la couleur de la carte) : les lignes qui défilent ne se voient plus entre la barre d'outils et les titres des colonnes."],
  ] },
  { v: "835", t: "Le sizer de chaque PJ dans le Passeport ORC", items: [
    ["Passeport ORC", "Configuration machine › Design : tuile Sizer (référence + indice lu dans le nom du fichier) qui se déplie (chiffres clés, boucles, échangeurs, turbine, pompe, indices précédents et ce qui a changé). Import du .xlsm dans le navigateur (readSizer : feuille « Output Projet » et pompe recommandée de « Main Inlet », jamais les prix), aperçu puis « Enregistrer », dans pass[PJ].sizer par savePass, avec « Annuler ». Ligne « Sizer B » sous Prévu / Monté pour roue, injecteur, bouchages et pompe cycle (= prévu / ≠ prévu, rien n'est recopié) ; écarts dans « Ce qu'il reste à faire » ; recherche par composant des recommandations du sizer."],
  ] },
  { v: "836", t: "Le sizer en PDF, la recherche par élément", items: [
    ["Passeport ORC", "Import du sizer depuis le PDF : pdf.js servi par le site (public/vendor/pdfjs-6.5.438, chargé seulement à l'import), texte de la première page lu ligne par ligne (readSizerText), indice lu dans le titre ; .xlsm toujours accepté. Recherche de l'accueil : le nom de l'élément de la configuration compte aussi (compMatches), un composant trouvé par sa valeur passe d'abord, « et N autres » quand la liste est coupée."],
  ] },
  { v: "837", t: "Un vrai menu au téléphone", items: [
    ["Téléphone", "Sous 700 px, le menu latéral laisse la place à PhoneNav : Accueil + 3 entrées choisies (localStorage enogia_phone_nav_<adresse>, au départ selon le poste) + « Plus » (feuille qui monte du bas : rubriques, recherche, ＋ / Dans le menu). Le ☰ ouvre la même feuille. Barre du haut sur une ligne qui se cache en descendant ; « ← Retour », messages et barre d'action (ActionDock) posés au-dessus du menu du bas (--e-bottom-safe)."],
  ] },
  { v: "838", t: "Le Passeport ORC au téléphone", items: [
    ["Passeport ORC", "Sous 700 px : plus de livre à pages absolues (pb-book / pb-page en flux, seule la page en cours est affichée, retour en haut au changement de page), liste des 11 pages (pb-psel) avec ‹ ›, machine et ⋯ sur une ligne (Dossier machine PDF dans MoreMenu), En cours / Expédiées cachés (la recherche couvre toutes les machines), CdP ORC et gamme derrière « Filtres », onglets courts (Configurations, Réglages). RAI sans cadre intérieur. ActionDock au téléphone : titre et action seulement, bouton pleine largeur."],
  ] },
  { v: "839", t: "La Liste et l'accueil au téléphone", items: [
    ["Liste", "Sous 700 px : recherche (PJ, client, pays, S/N, chef, gamme), filtres rapides Tous / En retard / Départ 30 j avec leur nombre, « Filtres » en feuille (état, chef de projet, gamme = mêmes filtres que l'ordinateur ; tri Planning / Départ / Écart / N° de PJ), carte à état sur une ligne (point + mot), Affichage et Colonnes cachés (src/components/ListPhone.js)."],
    ["Accueil", "Sous 700 px : chiffres clés en 2 × 2, Prochains départs (grand) en J-x / plaque puis client / écart, liens d'un cadran séparés à 44 px."],
    ["Onglets", "Tabs et PlanSwitch : une barre plus large que l'écran se fond au bord qui continue et ramène l'onglet ouvert au milieu (trackTabs), onglets de 44 px au téléphone."],
  ] },
  { v: "840", t: "SAV et Tests au téléphone", items: [
    ["SAV / MES", "Sous 700 px : le planning devient la semaine lue jour par jour (weekDays de savModel, testé : interventions datées et non annulées, l'équipe avec le responsable d'abord, absences avec leur dernier jour, une fois par semaine), filtres Toute l'équipe / Moi / Demandes, ‹ › par semaine ; vue chef de projet : l'état du jour et « Proposer ce jour ». Tickets en cartes (plaque, client, priorité, type · étape · responsable, mise à jour), la fiche dessous, « ＋ Nouveau ticket » fixé au-dessus du menu."],
    ["Tests", "Sous 700 px : checklist (CheckDialog) et livret (BookReader) en plein écran, rubriques / sommaire dans une liste (.e-flow-psel), une seule zone qui défile, OK / NOK en deux boutons de 44 px sur toute la largeur."],
  ] },
  { v: "841", t: "Calendrier et Gantt au téléphone", items: [
    ["Calendrier", "Sous 700 px (CalendarPhone) : Jours = un jour à la fois (bande des 5 jours ouvrés, ‹ › par semaine, point = il se passe quelque chose), « En cours » PJ par PJ (phase, jour N / M en jours ouvrés, fin en mots, barre d'avancement), jalons du jour ou prochain jalon, jour fermé et PJ sans production en une ligne, « Production de ce jour… » pour les administrateurs ; Semaines (10) et Mois (6) = agenda des jalons avec filtres Départs / Arrivées / Visites. Calculs dans src/calPhone.js (testé)."],
    ["Gantt", "Retards sous 700 px (GanttLatePhone) : une carte par PJ non expédié avec un écart connu, le plus en retard d'abord, filtres En retard / À expliquer / Tous ; mini-frise du PJ (initial pointillé, tâches, départ), déclaré / à expliquer ; « Voir la frise » ramène la frise centrée sur aujourd'hui, « Cartes » y revient."],
  ] },
  { v: "842", t: "En-têtes, Livrables, Achats et Turbines au téléphone", items: [
    ["Menu", "Sous 700 px, PageHead met dans la barre la sous-page ouverte en titre (activeSub : views / tabs / options + value) et la page au-dessus en petit (toucher = première sous-page) ; les onglets et le résumé (right) passent dans la page (.e-ph-subs). « Aller à… » n'est plus dans Projets au téléphone."],
    ["Livrables produit", "Sous 700 px : chiffres clés en 3, règle dans « Comment c'est calculé ? », une carte par livrable (deadline, annoncé, écart), « Demander un livrable » en bas."],
    ["Achats / Appro", "Sous 700 px : vue Cartes d'office (Tableau et Gantt à l'ordinateur), cartes en une colonne avec référence, fournisseur, besoin et livraison ; arrivée retenue et commentaire se changent par ⋯ › Modifier la fiche ; onglets fondus au bord."],
    ["Turbines", "Production turbines, sous 700 px : chaque tableau d'étapes (turbines, arbres, roues, reconditionnement) devient une carte par ligne avec l'étape en cours et les étapes de la gamme en traits ; le glisser reste à l'ordinateur."],
  ] },
  { v: "843", t: "RAI : noms des composants, S/N et album photo", items: [
    ["RAI", "Identification : nom d'un composant modifiable sur sa carte (R.labels, setCompLabel ; vide ou nom d'origine = retour au modèle), cartes rangées par nom ; le S/N vit dans la RAI (rows[id].sn) et n'écrit plus la valeur montée du passeport, qui sert de désignation (un ancien S/N écrit par la RAI, source « RAI », est relu puis retiré du passeport au prochain enregistrement)."],
    ["Passeport ORC", "Album photo : page du passeport juste après la Synthèse (PhotosView), aussi pour le parc SAV ; la RAI n'a plus de pièce Album photo, son bouton ouvre la page."],
    ["RAI", "Documentation sans « fourni par » ; la ligne Photos ORC dit « Sur le Cockpit · N photos » ; « Plaque CE » devient « Plaque signalétique », aussi dans un modèle de RAI enregistré."],
  ] },
  { v: "844", t: "RAI : ranger les anciens S/N, album depuis la fenêtre", items: [
    ["RAI", "Identification : « Ranger les S/N » (admins, ligne au-dessus des cartes et menu ⋯) remet dans la RAI les S/N que la RAI d'avant la V843 avait écrits comme valeur montée du passeport (source « RAI ») et les retire du passeport (oldSns / snToRai, src/rai.js, testés), avec « Annuler » ; un S/N déjà saisi dans la RAI garde la main."],
    ["RAI", "RAI en fenêtre : bouton « Album photo » → passeport du PJ ouvert sur la page Album (openPage(\"passport\", { pj, page }), reopenPass(pj, page) / takePassPage)."],
  ] },
  { v: "845", t: "Finance, Demandes et KPI au téléphone", items: [
    ["Finance", "Sous 700 px : Jalons en cartes rangées par PJ (encaissé sur total, facture, encaissement, statut avec son menu, toucher = fiche du jalon) au lieu du tableau de 1 240 px ; Cash par mois en une ligne par mois (barre encaissé / prévu / en retard, mois en cours marqué, mois passés repliés, toucher = jalons du mois)."],
    ["Demandes", "Sous 700 px : sélecteur « On me demande » / « J'ai demandé » (choix gardé : enogia_dem_side), un seul volet ; retards de l'autre côté signalés en une ligne."],
    ["KPI", "Synthèse et Charge, sous 700 px : charge des semaines en barres couchées (une semaine par ligne, date en mots, trait de capacité, heures à droite)."],
  ] },
  { v: "846", t: "Le PLC dans la configuration machine", items: [
    ["Passeport ORC", "Le PLC (élément plc, V768) n'était dans aucune catégorie : il est maintenant dans « Contrôle-commande et capteurs », aussi quand les catégories ont été enregistrées dans les Réglages du passeport (LATE_IDS dans familiesOf, tant qu'il n'est rangé nulle part)."],
  ] },
  { v: "847", t: "Finance et Demandes, fin du lot téléphone", items: [
    ["Finance", "Jalons sous 700 px : pastilles Non payés, Paiements en retard, À facturer, Tous (et le filtre choisi), bouton « Filtres » (nombre de filtres actifs) qui ouvre une feuille du bas (JalonFilterSheet : tous les filtres, responsable, masquer les PJ tout EPC, « Tout effacer », « Voir N jalons »)."],
    ["Demandes", "Sous 700 px : « Je m'en occupe » et « Refuser » (côté « On me demande »), « Annuler la demande » (côté « J'ai demandé ») passent dans un menu ⋯ (MoreMenu) ; « Fait » et « Relancer » restent visibles."],
  ] },
  { v: "848", t: "SAV, KPI Semaines, S/N et CoTech au téléphone", items: [
    ["SAV / MES", "Sous 700 px : Interventions en cartes (PJ, dates, objectif, équipe, préparation ou clôture, statut, n°) ; Parc en cartes (lieu, mise en service ou départ, contrat, préventive en rouge si dépassée, tickets) : la page ne s'élargit plus à 705 px ; Disponibilités = « Disponibilités du jour » (◀ ▶, une ligne par personne, état en mots, toucher = état suivant) au lieu du calendrier de 100 jours."],
    ["KPI", "Semaines, sous 700 px : une carte par semaine (charge en barre couchée avec trait de capacité, départs, au banc, « À décider »)."],
    ["Projets", "S/N et états, sous 700 px : une carte par PJ ; toucher = la ligne de modification posée en colonne avec ses libellés (.e-sn-ph)."],
    ["CoTech", "Actions, sous 700 px : une carte par action (quoi, échéance, sujet, qui, statut, repères, dernier mot, séance)."],
  ] },
  { v: "849", t: "L'équipe SAV / MES voit son planning", items: [
    ["SAV / MES", "Planning des équipes : un membre de l'équipe (rôle SAV / MES ou nom dans l'équipe, `teamView`) voit la vue Équipe en Lecture — noms, interventions, absences, demandes ; le glisser reste à Modifier / Admin. Les autres lecteurs (chefs de projet, direction) gardent la vue chef de projet. Galerie : « SAV · technicien (lecture) »."],
  ] },
  { v: "850", t: "Les dernières pages lisibles au téléphone", items: [
    ["Personnes et accès", "Sous 700 px : la liste des rôles (Rôles, Accès par page) devient un sélecteur ; « Qui a quoi » une carte par personne (rôle, pages groupées par niveau)."],
    ["KPI", "Capacité, sous 700 px : pipe par gamme, « Si je ne prends que des… », coût d'un arrêt, détail mois par mois et machines reprises du planning en lignes (PhRow)."],
    ["Finance", "Délais de paiement : une carte par facture (échéance, retard en rouge, statut) et une ligne par client ; Projets : une carte par PJ (encaissé en barre, reste à facturer, prochain encaissement)."],
    ["Achats / Appro", "Page du kit : Synthèse Appro, Transport, PO, Fournisseurs, Articles, Configuration en cartes (PhCard) ; Nomenclatures n'élargit plus la page."],
    ["Production ORC", "Page du kit : service ui.isPhone (prodOrcHost, kit) ; Planning un jour à la fois, Stock, Caisses, Requêtes et andon, À l'atelier en cartes ; VSM derrière « Voir la frise »."],
    ["Onboarding RH", "Page du kit : Arrivées, Parcours, Réglages en cartes, Organigramme en liste emboîtée."],
  ] },
  { v: "851", t: "Les derniers écrans d'Achats et des caisses au téléphone", items: [
    ["Achats / Appro", "Sous 700 px : composants d'une nomenclature en cartes (PhCard, quantité et option sur place, « Retirer » dans ⋯) ; calendrier des transports en agenda (TransportAgenda, trié par pick-up au plus tard), frise et légende derrière « Voir la frise »."],
    ["Production ORC", "Caisses › Salves par gamme, sous 700 px (ui.isPhone) : « À commander » et « Nomenclature et liens stock » en lignes, Confirmer / Relier en 44 px. Le détail d'une caisse tenait déjà à 375 px."],
    ["Galerie", "Achats : une nomenclature fictive (ORC-DEMO-40) pour voir l'onglet Nomenclatures."],
  ] },
  { v: "852", t: "Plus rien ne défile de côté au téléphone", items: [
    ["Tests", "Sous 700 px : le fil des étapes de la fiche (StepRail) devient une liste « Étape N sur M » (règle V838) ; versions du livret (BookVersions) en lignes avec Lire / Rétablir en 44 px."],
    ["Accueil", "Cadran Livrables Produit (resp. produit) : une ligne par jalon au téléphone (PJ, projet, montant, jalon, factures initiale et prévue)."],
    ["Passeport ORC", "Accueil : passeports récents (.ph-recent) en grille de deux sous 640 px de conteneur."],
    ["Galerie", "Relevé à 375 px de toutes les pages et de leurs onglets : plus aucun débordement de côté (hors planches internes Briques et Planche)."],
  ] },
  { v: "853", t: "Les fenêtres tiennent dans l'écran du téléphone", items: [
    ["Téléphone", "Relevé à 375 px des fenêtres ouvertes depuis chaque page de la galerie (jusqu'à 18 boutons par page) : 8 fenêtres dépassaient."],
    ["SAV / MES", "Modal : marges comprises dans la largeur (box-sizing, largeur + 32 px pour garder l'ordinateur) et colonne de grille minmax(0, 1fr) : 592 px → 343 px au téléphone."],
    ["Connecteur Claude", "McpConsent : même correction (391 px → 343 px), nom du client coupé au besoin."],
    ["Finance", "Fiche d'un jalon (Pop : minWidth 0, champs en auto-fit) et StatusMenu (box-sizing, date sous le libellé au téléphone)."],
    ["KPI", "Capacité › Hypothèses : une hypothèse sur deux lignes au téléphone (libellé, puis valeur et source)."],
    ["Tests", "Lecteur du livret : le titre passe à la ligne."],
    ["Liste", "Panneau des Vues (.e-views-pop) : posé en bas de l'écran sous 700 px (il sortait de 78 px à gauche)."],
  ] },
  { v: "854", t: "Des cibles plus faciles à toucher au téléphone", items: [
    ["Téléphone", "Relevé à 375 px sur toutes les pages de la galerie des boutons, liens, champs et onglets de moins de 24 px."],
    ["Navigation", "Retour vers la page dans la barre du haut (PhoneBarHead) : 24 px sans changer la hauteur de la barre."],
    ["Fiche d'un PJ", "Ruban des étapes (StepRibbon) : 24 px même quand son libellé est caché."],
    ["Briques", "linkBtn : largeur de 24 px au moins ; cases à cocher au doigt 24 px (ex-22)."],
    ["Pages", "Recherche de la Liste et de Finance sur toute la hauteur de leur cadre ; lignes de Finance, PJ des KPI, problèmes de la fiche de tests, versions du livret et liens de Capacité à 24 px."],
  ] },
  { v: "855", t: "Rien ne se cache plus sous le menu du bas du téléphone", items: [
    ["Téléphone", "Relevé à 375 px des éléments fixes ou collants au bas de l'écran sur les 64 pages de la galerie, puis recherche dans le code des messages et barres qui n'apparaissent qu'après une action."],
    ["Zone sûre", "Ampoule (.e-fb-btn), messages (.e-wg-toast, .e-vfx-toast, Achats, Cash in, Onboarding RH, Production turbines, Turbines), mesure de vitesse, barre de Nouveautés, d'Accès par page, des encaissements, de Montage (Production ORC), charge du planificateur et stock de Turbines : bas = var(--e-bottom-safe) (0 sur ordinateur)."],
    ["Kits", "Kits Achats, Production ORC, Onboarding RH et Production turbines régénérés."],
  ] },
  { v: "856", t: "La galerie des pages ne bloque plus le cache", items: [
    ["Galerie", "firebase.js : avec ?demo, cache Firestore en mémoire (memoryLocalCache) au lieu du cache persistant partagé entre onglets ; des dizaines de cadres de la galerie (relevés) faisaient échouer Firestore 10.14 (INTERNAL ASSERTION FAILED: Unexpected state). Le site réel garde son cache hors ligne."],
  ] },
  { v: "857", t: "Téléphone couché et mode sombre", items: [
    ["Relevé", "check:audit gagne la configuration ll (téléphone couché, 812 × 375, tactile) et signale les éléments fixes ou collants de plus d’un tiers de l’écran et les fenêtres plus hautes que l’écran."],
    ["Couché", "useFitHeight : sous 500 px de haut, une zone qui défile prend la hauteur de l’écran moins la barre du haut (au lieu de la place restante, une ligne) ; styles.css : barre du haut d’une ligne qui se cache en descendant (701 px et plus, 500 px de haut au plus)."],
    ["Sombre", "Styles déclarés hors composant figés sur le clair passés en accesseurs : CalendarPhone (sec, small), GanttLatePhone (small), SavPage (phLab), MachineCodeBox (link)."],
  ] },
  { v: "858", t: "La RAI au téléphone, modifications et photos d’ensemble", items: [
    ["Inspection visuelle", "compAdd porte sec (« visu », ids vx-N), compOff et labels valent aussi pour l’inspection (EDITABLE) ; carte « Ajouter une étape », nom modifiable, « Retirer »."],
    ["Modifications", "R.mods = [{ id: mod-N, t, by, at }] (addMod / setMod / delMod) ; photos step « rai », ref = id ; section 6 du PDF. Photos d’ensemble : ref rai-gen (GEN_REF)."],
    ["Propositions", "nameHints (désignations des autres RAI, même gamme d’abord) et addHints (points ajoutés ailleurs dans le même groupe), testés."],
    ["Copie", "copyAdds(src, dst) : ajouts, retraits, noms recopiés sans rien remplacer ; ⋯ › « Copier les ajouts vers … » (machines du même projet, pjBase), avec « Annuler »."],
    ["Téléphone", "Passeport sans changement de page au glisser (isPhone) ; page du livre et machine ouverte gardées 30 min en sessionStorage (enogia_pb_page_<PJ>, enogia_pass_open, enogia_rai_room_<PJ>) ; galerie (input sans capture) pour les points, la caméra en direct et le lecteur de S/N ; lecteur de S/N en portrait (portraitLock : plein écran + orientation.lock, sinon vue tournée) et image gardée comme photo de la plaque."],
  ] },
  { v: "859", t: "Téléphone et tablette, derniers détails", items: [
    ["Relevé", "Relevé complet pl, pd, ll, tl (65 pages) : défauts réels corrigés ; check:audit n’alerte plus sur les fonds de fenêtre plein écran ni sur un élément collant de côté seulement."],
    ["Corrections", "Vitesses (ChecklistsView, .e-vib-grid en cartes ≤ 700 px) ; touches de l’Écran atelier à 12 px au moins ; KPI › Capacité : pas à pas et liens à 40 px au doigt (--e-tap) ; « Ouvrir la CoTech » (CotechMine) à 40 px au doigt."],
  ] },
  { v: "860", t: "Planificateur : avance et retard en couleur, bancs qui s’échangent", items: [
    ["Couleurs", "MoveStrip (Planner.js) : « Aperçu » pendant un glisser, « Dernière modification » ensuite (Effacer) ; PJ retardés en rouge, avancés en vert, changements de banc ; trait rouge / vert en tête de la ligne du PJ et écart « +N j » dans le Gantt (pjMoves, engine.js)."],
    ["Bancs", "splitBenches : file réelle de chaque banc en demi-journées ; les PJ non modifiés passent d’abord (banc gardé à égalité), les PJ modifiés (movedTests) se glissent là où ils retardent le moins les autres ; un test commencé garde son banc ; normalizePlan(plan, cal, prev)."],
  ] },
  { v: "861", t: "Planificateur : écart du départ dans les Couloirs", items: [
    ["Couloirs", "PlannerLanes reçoit moves (pjMoves) : « +N j » / « −N j » après la date du jalon de départ, rouge = plus tard, vert = plus tôt ; la place de l’étiquette en tient compte."],
  ] },
  { v: "862", t: "Planificateur : la place d’avant en pointillé", items: [
    ["Place d’avant", "Planner.js calcule ghost = schedule du plan de référence (aperçu : le plan ; sinon le plan d’avant la dernière modification) ; PlannerGantt (tâches, jalons, ligne de synthèse du PJ) et PlannerLanes dessinent un contour pointillé gris à l’ancienne place d’une tâche qui a bougé, sous la barre, sans clic."],
  ] },
  { v: "863", t: "Tests › Par testeur : 2 semaines, 4 semaines ou 3 mois", items: [
    ["Période", "TesterTimeline : Segmented « Période affichée » (TL_SPAN 10 / 20 / 65 jours ouvrés, localStorage enogia_tl_span, 4 sem. par défaut) ; en 3 mois l’en-tête ne garde que les semaines, les barres le n° sans « PJ », ‹ › avance de 4 semaines. Reste de l’audit V758."],
  ] },
  { v: "864", t: "Tests : l’ordre par glisser", items: [
    ["Poignée", "OrderGrip / dropLine (src/components/OrderGrip.js, usePointerDnD) : poignée ⋮⋮ au survol (e-act) dans Tests › Catalogue (tests d’une section) et Checklists › Checklist de debug (contrôles d’une section) ; glisser ou flèches haut / bas ; trait d’encre là où la ligne se pose ; ↑ ↓ gardés ; ordinateur et tablette (le téléphone garde ↑ ↓). Dernier reste de l’audit V758."],
  ] },
  { v: "865", t: "Derniers restes du téléphone : Gantt, Production turbines, menus ⋯", items: [
    ["Gantt", "GanttView : au téléphone, frise ouverte, période (mois à année, coche) et légende (afficher / masquer) dans un MoreMenu ; reste de la V841."],
    ["Production turbines", "ProdTurbines (kit Jérémie, régénéré) : cadran « Turbines prêtes en stock » en une ligne au téléphone à partir de deux turbines, « voir le détail » (isPhoneW) ; reste de la V842."],
    ["Menus ⋯", "MoreMenu : au téléphone, le menu se pose en bas de l’écran par un portail (règle V853) ; il n’est plus coupé par une carte à bords arrondis."],
  ] },
  { v: "866", t: "Achats / Appro : filtres des cartes au téléphone", items: [
    ["Filtres", "Achats.js (page du kit Achats, régénéré) : vue Cartes au téléphone, choix « À suivre · N » (pas livrées, par défaut) / « En retard · N » (st.k = late) / « Toutes · N » (phF, PH_F) ; message si rien ne reste. Dernier reste de la V842."],
  ] },
  { v: "867", t: "Relevé des menus et fenêtres ; deux menus hors de l’écran corrigés", items: [
    ["Relevé", "scripts/audit/crawl.js : avec AUDIT_POPUPS=1, chaque page ouvre aussi ses boutons à menu (aria-haspopup, aria-expanded=false), mesure le menu ou la fenêtre ouverte (portail compris : contraste, tailles, cibles, boîte hors de l’écran, défilement de côté) ; run.js le signale (« fenêtre · … »). 83 menus relevés (téléphone, ordinateur)."],
    ["Filtre de colonne", "ColFilter : boxSizing border-box (280 px réels pour 260 prévus, sortait de 4 à 12 px à droite)."],
    ["Production ORC", "NotifBell (kit, régénéré) : ouverte vers la droite, largeur bornée à l’écran ; au téléphone posée en bas (ui.isPhone)."],
  ] },
  { v: "868", t: "Relevé des fenêtres ouvertes depuis une ligne ; livret et livrables corrigés", items: [
    ["Relevé", "crawl.js (AUDIT_POPUPS=1) : ouvre aussi la 1re ligne de tableau cliquable, le 1er « Ouvrir… » et la 1re carte cliquable de chaque page, mesure la fenêtre (aria-modal) ; couleurs color(srgb …) lues, texte transparent ignoré (faux positifs « DEMO-001 » et coches des Livrables). 20 fenêtres de ligne relevées."],
    ["Livret", "inkTone (theme.js) : couleur de famille foncée vers l’encre jusqu’à 3:1 pour le grand numéro d’étape (TestFiche, CheckList ; 2,4:1 avant) ; traits de la frise des étapes : zone de clic 24 px (40 au doigt), data-hit + --hy dans styles.css."],
    ["Livrables", "LivrablesProduit : <small> de l’auteur à 12 px (10,8 px par défaut du navigateur)."],
  ] },
  { v: "869", t: "Connexion sans internet (code personnel, Windows Hello / empreinte)", items: [
    ["Module", "src/offlineLogin.js (testé) : weakCode (6 à 12 chiffres, suites, répétitions, miroirs, dates, codes courants refusés), empreinte PBKDF2-SHA-256 calibrée à ~1 s (calibrate, 200 000 itérations au moins), essai compté avant le calcul, 5 codes faux → wipeDevice, 7 jours après lastSignInTime, authGate (signout / soft / in), WebAuthn de l’appareil vérifié par sa signature (helloEnroll / helloOpen, derToRaw)."],
    ["Écrans", "OfflineLoginSetup (menu du compte : activer, changer le code, Windows Hello, désactiver) ; OfflineLoginPanel dans l’écran de connexion quand il n’y a pas d’internet ou que Google ne répond pas ; « Effacer de cet appareil » en ligne."],
    ["App", "appareil activé : « Se déconnecter », minuit et la déconnexion du jour gardent la session (enogia_soft_out) ; un autre compte efface l’activation (forgetOther) ; sans activation, rien ne change. offline.js : wipeDevice."],
  ] },
  { v: "870", t: "L’assistant propose, vous validez (cadran d’accueil)", items: [
    ["Module", "src/assistant.js (testé) : relanceProposals (mes demandes de commentaire en retard, sans relance depuis 2 jours), referentProposals (machine au banc sous 14 jours sans référent : testeur le moins chargé à ±3 semaines), pickProposals (3 au plus, réglages, ignorées), decide (journal de 30 décisions), réglages et journal en localStorage par personne."],
    ["Cadran", "AssistantCard (RoleHome W.assistant, catalogue « Demandes », accueils par défaut) : question en mots, « Comment c’est calculé ? » (HowTo), action pleine · Ouvrir le PJ · Ignorer (avec un mot) ; écriture après 5 s (« Annuler »), écrite aussi si l’accueil se ferme ; relance = setAsk { nudge }, référent = saveTests (admins de Tests)."],
  ] },
  { v: "871", t: "Disponibilités SAV jusqu’à la fin de l’année suivante", items: [
    ["SAV / MES", "DispoView (SavPage.js) : jours ouvrés du lundi 8 semaines avant aujourd’hui jusqu’au 31 décembre de l’année suivante (600 au plus), au lieu de 100 jours ouvrés (arrêt vers février) ; même borne que planDays (planning des équipes)."],
  ] },
  { v: "872", t: "Cadran Équipe et ressources repliable (SAV / MES › Disponibilités)", items: [
    ["SAV / MES", "DispoView : bouton « Réduire / Afficher » (aria-expanded) dans l’en-tête du cadran ; replié, une ligne « N dans les ressources sur M · K disponibles aujourd’hui » ; localStorage enogia_sav_team_open."],
  ] },
];
