// ── Nouveautés affichées une seule fois à la connexion, après un déploiement ───────────────────────────────
// À CHAQUE MISE EN PRODUCTION : ajouter une entrée EN TÊTE du tableau (id unique, jamais réutilisé), puis déployer.
// Chaque personne la voit une fois par poste (mémorisé dans localStorage) ; ceux qui ont raté plusieurs versions voient les 3 plus récentes.
//   • id      : identifiant stable (ex. "2026-10-v146")
//   • date    : "AAAA-MM-JJ"
//   • title   : titre court
//   • items   : [{ t: "titre court", d: "une phrase", admin?: true }]  — admin:true = réservé au super admin (ex. Cash in)
export const RELEASES = [
  {
    id: "2026-12-v872",
    date: "2026-12-18",
    title: "V872 : cadran Équipe repliable dans Disponibilités",
    items: [
      { t: "SAV / MES", d: "Dans Disponibilités, « Équipe et ressources » se replie (« Réduire ») en une ligne : combien comptent dans les ressources et combien sont disponibles aujourd’hui. Le choix est gardé sur l’appareil." },
    ] },
  {
    id: "2026-12-v871",
    date: "2026-12-18",
    title: "V871 : disponibilités SAV sur toute l’année suivante",
    items: [
      { t: "SAV / MES", d: "Le calendrier des disponibilités va jusqu’au 31 décembre de l’année suivante (toute l’année 2027), comme le planning des équipes : congés et formations se posent aussi loin que nécessaire." },
    ] },
  {
    id: "2026-12-v870",
    date: "2026-12-15",
    title: "V870 : l’assistant propose, vous validez",
    items: [
      { t: "Accueil", d: "Nouveau cadran « L’assistant propose » : relancer une demande que vous avez faite et qui est en retard, nommer le référent des tests d’une machine qui arrive au banc." },
      { t: "Accueil", d: "Rien ne s’écrit sans votre clic, « Annuler » pendant 5 s, « Comment c’est calculé ? » sous chaque proposition ; journal et réglages dans le cadran." },
    ] },
  {
    id: "2026-12-v869",
    date: "2026-12-15",
    title: "V869 : se connecter sans internet",
    items: [
      { t: "Connexion", d: "Menu de votre compte › « Connexion sans internet » : choisissez un code sur votre appareil (avec du réseau). Sans internet, l’écran de connexion vous le demandera, ou Windows Hello / l’empreinte." },
      { t: "Connexion", d: "Valable 7 jours après votre dernière connexion Google ; au 5e code faux, les données de l’appareil sont effacées." },
    ] },
  {
    id: "2026-12-v868",
    date: "2026-12-15",
    title: "V868 : livret et livrables plus lisibles",
    items: [
      { t: "Tests", d: "Dans le livret et la checklist, le grand numéro d’étape est plus lisible, et les traits des étapes en haut se touchent plus facilement." },
      { t: "Livrables produit", d: "Dans la fiche d’un livrable, le nom de l’auteur d’une date annoncée n’est plus écrit trop petit." },
    ] },
  {
    id: "2026-12-v867",
    date: "2026-12-15",
    title: "V867 : menus qui ne sortent plus de l’écran",
    items: [
      { t: "Tableaux", d: "Le menu de filtre d’une colonne tient dans l’écran, même pour la dernière colonne." },
      { t: "Production ORC", d: "La liste des notifications s’ouvre dans l’écran ; au téléphone, elle se pose en bas." },
    ] },
  {
    id: "2026-12-v866",
    date: "2026-12-15",
    title: "V866 : Achats / Appro, filtres au téléphone",
    items: [
      { t: "Achats / Appro", d: "Au téléphone, les lignes d’une fiche se filtrent : à suivre (par défaut), en retard ou toutes, avec leur nombre." },
    ] },
  {
    id: "2026-12-v865",
    date: "2026-12-15",
    title: "V865 : derniers réglages du téléphone (Gantt, Production turbines, menus ⋯)",
    items: [
      { t: "Gantt", d: "Au téléphone, la période et la légende de la frise passent dans le menu ⋯ : la frise garde la place." },
      { t: "Production turbines", d: "Au téléphone, les turbines prêtes tiennent sur une ligne ; « voir le détail » ouvre la liste." },
    ] },
  {
    id: "2026-12-v864",
    date: "2026-12-15",
    title: "V864 : Tests, l’ordre par glisser",
    items: [
      { t: "Tests", d: "Dans le Catalogue et la checklist de debug, une poignée ⋮⋮ apparaît au survol : glissez la ligne à sa nouvelle place (ou flèches haut / bas au clavier)." },
    ] },
  {
    id: "2026-12-v863",
    date: "2026-12-15",
    title: "V863 : Tests › Par testeur sur 2 semaines, 4 semaines ou 3 mois",
    items: [
      { t: "Tests", d: "Par testeur : choisissez la période affichée (2 sem., 4 sem. ou 3 mois) ; le choix est gardé. En 3 mois, ‹ › avance de 4 semaines." },
    ] },
  {
    id: "2026-12-v862",
    date: "2026-12-15",
    title: "V862 : planificateur, la place d’avant en pointillé",
    items: [
      { t: "Planificateur", d: "Pendant un glisser et après une modification, chaque tâche qui a bougé garde sa place d’avant en pointillé gris, dans le Gantt et les Couloirs." },
    ] },
  {
    id: "2026-12-v861",
    date: "2026-12-15",
    title: "V861 : planificateur, écart du départ dans les Couloirs",
    items: [
      { t: "Planificateur", d: "Dans les Couloirs aussi, le départ d’un PJ qui a bougé à la dernière modification porte son écart : +N j en rouge, −N j en vert." },
    ] },
  {
    id: "2026-12-v860",
    date: "2026-12-15",
    title: "V860 : planificateur, avance et retard en couleur, bancs qui s’échangent",
    items: [
      { t: "Planificateur", d: "Pendant un glisser et après chaque modification, une ligne montre les départs retardés en rouge et avancés en vert (+N j / −N j), aussi sur la ligne du PJ dans le Gantt." },
      { t: "Planificateur", d: "Quand un PJ bouge, ses tests changent de banc tout seuls pour que les autres machines gardent leurs dates." },
    ] },
  {
    id: "2026-12-v859",
    date: "2026-12-15",
    title: "V859 : téléphone et tablette, derniers détails",
    items: [
      { t: "Tests", d: "Au téléphone, les Vitesses de Tests › Checklists se lisent en une carte par point de mesure, sans dépasser de l’écran." },
      { t: "KPI", d: "Dans Capacité, les boutons + / − et les liens se touchent facilement au doigt ; sur l’Écran atelier, les touches du clavier restent lisibles." },
    ] },
  {
    id: "2026-12-v858",
    date: "2026-12-15",
    title: "V858 : la RAI au téléphone, modifications et photos d’ensemble",
    items: [
      { t: "RAI", d: "Nouveaux espaces « Modifications » (un texte et ses photos, repris dans le PDF) et « Photos d’ensemble ». L’inspection visuelle se modifie comme les composants : renommer, retirer ou ajouter une étape." },
      { t: "RAI", d: "Les désignations déjà écrites dans les autres RAI sont proposées d’un appui, et ⋯ › « Copier les ajouts » recopie les points ajoutés, retirés ou renommés vers les autres machines du projet." },
      { t: "RAI", d: "Au téléphone : la page ne change plus en glissant, le passeport rouvre la RAI après l’appareil photo, les photos se prennent aussi depuis la galerie et le lecteur de S/N reste droit et garde la photo de la plaque." },
    ] },
  {
    id: "2026-12-v857",
    date: "2026-12-14",
    title: "V857 : téléphone couché et mode sombre",
    items: [
      { t: "Téléphone", d: "Téléphone couché : la barre du haut tient en une ligne et se cache en descendant, et le Gantt, la Liste ou le Calendrier prennent toute la hauteur de l’écran au lieu d’une seule ligne." },
      { t: "Téléphone", d: "En sombre, les libellés du SAV, du Calendrier et des retards du Gantt sont de nouveau lisibles." },
    ] },
  {
    id: "2026-12-v856",
    date: "2026-12-14",
    title: "V856 : la galerie des pages ne bloque plus le cache",
    items: [
      { t: "Galerie", d: "La galerie des pages (?demo) garde ses données en mémoire : ouverte dans plusieurs onglets ou cadres, elle ne déclenche plus l’erreur « INTERNAL ASSERTION FAILED » de Firestore." },
    ] },
  {
    id: "2026-12-v855",
    date: "2026-12-14",
    title: "V855 : rien ne se cache plus sous le menu du bas du téléphone",
    items: [
      { t: "Téléphone", d: "L'ampoule « Faire un retour », les messages de confirmation et les barres d'enregistrement (Nouveautés, Accès, Cash in, Montage) se posent au-dessus du menu du bas ; le stock de Turbines aussi." },
    ] },
  {
    id: "2026-12-v854",
    date: "2026-12-14",
    title: "V854 : des cibles plus faciles à toucher au téléphone",
    items: [
      { t: "Téléphone", d: "Le retour vers la page dans la barre du haut, le ruban de la fiche d'un PJ, les liens et les cases à cocher font au moins 24 px : plus de toucher à côté." },
    ] },
  {
    id: "2026-12-v853",
    date: "2026-12-14",
    title: "V853 : les fenêtres tiennent dans l'écran du téléphone",
    items: [
      { t: "SAV / MES", d: "Au téléphone, la création et la fiche d'un ticket ne dépassent plus de l'écran." },
      { t: "Finance", d: "Au téléphone, la fiche d'un jalon et le menu de son statut tiennent dans l'écran ; les champs passent les uns sous les autres." },
      { t: "Liste", d: "Au téléphone, le panneau des Vues s'ouvre en bas de l'écran ; les hypothèses de KPI › Capacité et le livret de Tests se lisent sans défiler de côté." },
    ] },
  {
    id: "2026-12-v852",
    date: "2026-12-14",
    title: "V852 : plus rien ne défile de côté au téléphone",
    items: [
      { t: "Tests", d: "Au téléphone, les étapes de la fiche de tests se choisissent dans une liste et les versions du livret se lisent ligne par ligne." },
      { t: "Accueil", d: "Au téléphone, les livrables Produit se lisent ligne par ligne, et les passeports récents du Passeport ORC passent en grille de deux." },
    ] },
  {
    id: "2026-12-v851",
    date: "2026-12-14",
    title: "V851 : les derniers écrans d'Achats et des caisses au téléphone",
    items: [
      { t: "Achats / Appro", d: "Au téléphone, les composants d'une nomenclature passent en cartes (quantité et option modifiables) et le calendrier des transports devient un agenda, la frise restant à un bouton." },
      { t: "Production ORC", d: "Au téléphone, la commande d'une salve et les liens de la nomenclature avec le stock se lisent ligne par ligne." },
    ] },
  {
    id: "2026-12-v850",
    date: "2026-12-14",
    title: "V850 : les dernières pages lisibles au téléphone",
    items: [
      { t: "Personnes et accès", d: "Au téléphone, le rôle se choisit dans une liste et « Qui a quoi » montre une carte par personne." },
      { t: "Finance", d: "Au téléphone, Délais de paiement et Projets se lisent en cartes ; KPI › Capacité passe en lignes." },
      { t: "Achats / Appro", d: "Au téléphone, Synthèse Appro, Transport, PO, Fournisseurs, Articles et Configuration se lisent en cartes. Production ORC (planning un jour à la fois, stock, caisses, andon) et Onboarding RH suivent." },
    ] },
  {
    id: "2026-12-v849",
    date: "2026-12-14",
    title: "V849 : l'équipe SAV / MES voit son planning",
    items: [
      { t: "SAV / MES", d: "Les techniciens de l'équipe voient le Planning des équipes en entier (noms et interventions), même avec un accès en lecture. Seuls Modifier et Admin déplacent les interventions." },
    ] },
  {
    id: "2026-12-v848",
    date: "2026-12-14",
    title: "V848 : SAV, KPI Semaines, S/N et CoTech au téléphone",
    items: [
      { t: "SAV / MES", d: "Au téléphone, les interventions et le parc se lisent en cartes, et les disponibilités un jour à la fois : toucher une personne change son état." },
      { t: "KPI", d: "Au téléphone, l'onglet Semaines montre une semaine par ligne : charge, départs, machines au banc, décisions." },
      { t: "Projets", d: "Au téléphone, S/N et états et les actions du CoTech se lisent en cartes." },
    ] },
  {
    id: "2026-12-v847",
    date: "2026-12-14",
    title: "V847 : Finance et Demandes, fin du lot téléphone",
    items: [
      { t: "Finance", d: "Au téléphone, les filtres des jalons (responsable, PJ tout EPC, autres choix) s'ouvrent dans une feuille depuis « Filtres »." },
      { t: "Demandes", d: "Au téléphone, « Je m'en occupe », « Refuser » et « Annuler la demande » sont dans le menu ⋯ de chaque demande." },
    ] },
  {
    id: "2026-12-v846",
    date: "2026-12-14",
    title: "V846 : le PLC dans la configuration machine",
    items: [
      { t: "Passeport ORC", d: "Le PLC (automate) se choisit dans la configuration machine, catégorie « Contrôle-commande et capteurs »." },
    ] },
  {
    id: "2026-12-v845",
    date: "2026-12-14",
    title: "V845 : Finance, Demandes et KPI au téléphone",
    items: [
      { t: "Finance", d: "Au téléphone, les jalons se lisent en cartes rangées par PJ, et le cash par mois en une ligne par mois." },
      { t: "Demandes", d: "Au téléphone, un côté à la fois : « On me demande » ou « J'ai demandé »." },
      { t: "KPI", d: "Au téléphone, la charge des semaines se lit en barres couchées, une semaine par ligne." },
    ] },
  {
    id: "2026-12-v844",
    date: "2026-12-14",
    title: "V844 : RAI, ranger les anciens S/N et album depuis la fenêtre",
    items: [
      { t: "RAI", d: "Les S/N saisis dans l'ancienne RAI, encore rangés comme composant monté dans le passeport, se remettent dans la RAI d'un clic (« Ranger les S/N », admins, avec « Annuler »)." },
      { t: "RAI", d: "Dans la RAI ouverte en fenêtre, « Album photo » ouvre le passeport de la machine sur sa page Album." },
    ] },
  {
    id: "2026-12-v843",
    date: "2026-12-14",
    title: "V843 : RAI, noms des composants, S/N et album photo",
    items: [
      { t: "RAI", d: "Identification : le nom d'un composant se change sur sa carte, et les cartes sont rangées par nom. Un S/N lu ou saisi ne remplit plus la désignation." },
      { t: "Passeport ORC", d: "L'album photo de la machine a sa propre page, juste après la Synthèse ; il n'est plus dans la RAI." },
      { t: "RAI", d: "Documentation : plus de « fourni par », les photos ORC sont sur le Cockpit ; « Plaque signalétique » au lieu de « Plaque CE »." },
    ] },
  {
    id: "2026-12-v842",
    date: "2026-12-14",
    title: "V842 : en-têtes, Livrables, Achats et Turbines au téléphone",
    items: [
      { t: "Menu", d: "Au téléphone, la barre du haut écrit la sous-page ouverte en titre, la page au-dessus en petit ; les onglets passent sous la barre." },
      { t: "Livrables produit", d: "Au téléphone, une carte par livrable : deadline, date annoncée et écart." },
      { t: "Achats / Appro", d: "Au téléphone, la nomenclature s'ouvre en cartes, avec le besoin et la livraison prévue." },
      { t: "Turbines", d: "Au téléphone, le planning se lit en cartes : étape en cours et avancement dans la gamme." },
    ] },
  {
    id: "2026-12-v841",
    date: "2026-12-14",
    title: "V841 : Calendrier et Gantt au téléphone",
    items: [
      { t: "Calendrier", d: "Au téléphone, un jour à la fois : ce qui est en cours PJ par PJ (jour N / M, fin en mots) et les jalons du jour. Semaines et Mois deviennent l'agenda des départs, arrivées et visites." },
      { t: "Gantt", d: "Au téléphone, Retards se lit en cartes, le plus en retard d'abord : écart du départ, petite frise du PJ et ce qui reste à expliquer. « Voir la frise » ramène la frise." },
    ] },
  {
    id: "2026-12-v840",
    date: "2026-12-11",
    title: "V840 : SAV et Tests au téléphone",
    items: [
      { t: "SAV / MES", d: "Au téléphone, le planning se lit jour par jour (qui, quel PJ, jusqu'à quand, les absences) et les tickets en cartes, « Nouveau ticket » toujours en bas." },
      { t: "Tests", d: "Au téléphone, la checklist de debug et le livret s'ouvrent en plein écran : rubrique ou étape choisie dans une liste, OK et NOK en grands boutons." },
    ] },
  {
    id: "2026-12-v839",
    date: "2026-12-11",
    title: "V839 : la Liste et l'accueil au téléphone",
    items: [
      { t: "Liste", d: "Au téléphone, une recherche (PJ, client, pays, S/N) et des filtres rapides (En retard, Départ 30 j) en tête des cartes ; « Filtres » ouvre l'état, le chef de projet, la gamme et le tri." },
      { t: "Accueil", d: "Au téléphone, les chiffres clés tiennent en 2 × 2, le client des prochains départs se lit en entier et les onglets glissent au doigt, l'onglet ouvert au milieu." },
    ] },
  {
    id: "2026-12-v838",
    date: "2026-12-11",
    title: "V838 : le Passeport ORC au téléphone",
    items: [
      { t: "Passeport ORC", d: "Au téléphone, chaque page du passeport (fiche de lancement de fab, RAI…) se lit en entier en faisant défiler l'écran, sans petit cadre. Les pages se choisissent dans une liste, les filtres CdP ORC et gamme sont derrière « Filtres », le PDF dans ⋯." },
    ] },
  {
    id: "2026-12-v837",
    date: "2026-12-11",
    title: "V837 : un vrai menu au téléphone",
    items: [
      { t: "Téléphone", d: "En bas : Accueil, trois pages que vous choisissez et « Plus », qui ouvre tout le menu avec une recherche ; « ＋ » met une page dans le menu du bas. La barre du haut tient sur une ligne et se cache quand on descend." },
    ] },
  {
    id: "2026-12-v836",
    date: "2026-12-11",
    title: "V836 : le sizer en PDF, la recherche par élément",
    items: [
      { t: "Passeport ORC", d: "Le sizer s'importe maintenant depuis son PDF (le .xlsm reste accepté). La recherche de l'accueil trouve aussi un élément par son nom : « filtre » donne le Filtre Schaffner de chaque machine." },
    ] },
  {
    id: "2026-12-v835",
    date: "2026-12-11",
    title: "V835 : le sizer de chaque PJ dans le Passeport ORC",
    items: [
      { t: "Passeport ORC", d: "Dans Configuration machine › Design, importez le sizer (.xlsm du dossier 041-Sizer) : indice, puissances, boucles, turbine et pompe. Le sizer est comparé au prévu (roue, injecteur, bouchages, pompe) et les écarts remontent dans « Ce qu'il reste à faire »." },
    ] },
  {
    id: "2026-12-v834",
    date: "2026-12-11",
    title: "V834 : la Liste ne laisse plus passer les lignes au-dessus des titres",
    items: [
      { t: "Liste", d: "En faisant défiler la Liste, les lignes ne se voient plus au-dessus de la ligne de titre des colonnes." },
    ] },
  {
    id: "2026-12-v833",
    date: "2026-12-11",
    title: "V833 : chercher un composant dans le Passeport ORC",
    items: [
      { t: "Passeport ORC", d: "La recherche de l'accueil trouve aussi les composants de la configuration machine (ex. « CRN 20-12 ») et donne la liste des PJ qui l'ont, prévu ou monté. Un clic sur un PJ ouvre son passeport." },
    ] },
  {
    id: "2026-12-v831",
    date: "2026-12-11",
    title: "V831 : le S/N dans Configurations",
    items: [
      { t: "Passeport ORC", d: "Configurations du Parc Machines montre le S/N de chaque machine sous son nom ; « Importer des S/N… » (menu ⋯) reprend une liste collée depuis Excel, anciennes machines comprises", admin: true },
    ],
  },
  {
    id: "2026-12-v830",
    date: "2026-12-11",
    title: "V830 : KPI Capacité en trois onglets",
    items: [
      { t: "KPI", d: "Capacité se range en trois onglets, Chiffre d'affaires, Charge de l'atelier et Détails, et les hypothèses s'ouvrent dans une fenêtre : plus besoin de descendre", admin: true },
    ],
  },
  {
    id: "2026-12-v829",
    date: "2026-12-11",
    title: "V829 : KPI Capacité, le CA possible l'an prochain",
    items: [
      { t: "KPI", d: "Capacité répond à « quel CA l'an prochain ? » : machines au planning, pipe à signer réglé par gamme avec + et −, puis combien de machines on peut encore mettre et ce qu'elles rapportent", admin: true },
    ],
  },
  {
    id: "2026-12-v828",
    date: "2026-12-11",
    title: "V828 : le Cockpit s'ouvre sans réseau",
    items: [
      { t: "Accueil", d: "Le Cockpit s'ouvre maintenant même sans réseau, sur un appareil où il a déjà été ouvert : vous voyez les dernières données reçues et vos modifications partent au retour du réseau" },
    ],
  },
  {
    id: "2026-12-v827",
    date: "2026-12-11",
    title: "V827 : connexion de Claude avec le compte ENOGIA",
    items: [
      { t: "Personnes et accès", d: "Le connecteur Claude s'ajoute avec une seule adresse dans claude.ai, Claude Desktop ou Claude Code : chacun se connecte avec son compte ENOGIA et accepte dans le Cockpit, sans jeton à transmettre", admin: true },
    ],
  },
  {
    id: "2026-12-v826",
    date: "2026-12-11",
    title: "V826 : connecteur Claude",
    items: [
      { t: "Personnes et accès", d: "Connecteur Claude : un jeton personnel permet d'interroger le Cockpit depuis Claude (PJ, départs, retards), en lecture seule et avec les mêmes droits que sur le site", admin: true },
    ],
  },
  {
    id: "2026-12-v825",
    date: "2026-12-10",
    title: "V825 : mesure de vitesse",
    items: [
      { t: "Site", d: "Mesure de vitesse de tout le site pour le propriétaire : chaque gel est noté avec sa page et l'action, à copier pour l'analyse", admin: true },
    ],
  },
  {
    id: "2026-12-v824",
    date: "2026-12-10",
    title: "V824 : Calendrier et Gantt plus fluides",
    items: [
      { t: "Calendrier", d: "Le Calendrier et le Gantt défilent sans à-coups ; les repères du bord se mettent à jour quand on s'arrête" },
    ],
  },
  {
    id: "2026-12-v823",
    date: "2026-12-10",
    title: "V823 : planning SAV plus fluide",
    items: [
      { t: "SAV / MES", d: "Le planning défile sans à-coups ; des interventions passées qui se chevauchaient ne sont plus signalées « en même temps » ni en rouge" },
    ],
  },
  {
    id: "2026-12-v822",
    date: "2026-12-10",
    title: "V822 : fin de l'audit du code",
    items: [
      { t: "Site", d: "Rien ne change à l'écran : chaque exception de règle du code dit maintenant pourquoi elle existe, pages des kits comprises" },
    ],
  },
  {
    id: "2026-12-v821",
    date: "2026-12-10",
    title: "V821 : planificateur allégé",
    items: [
      { t: "Planificateur", d: "Plus de n° de série à côté des PJ, plus de mention « jalon » ni de « n° » à côté du banc dans la liste des tâches" },
    ],
  },
  {
    id: "2026-12-v820",
    date: "2026-12-10",
    title: "V820 : derniers cadrans d'accueil triés",
    items: [
      { t: "Accueil", d: "Les objectifs de la semaine arrivent sur l'accueil du chef d'atelier, les SKID ORC à faire livrer sur celui des achats ; trois cadrans en double sont retirés" },
    ],
  },
  {
    id: "2026-12-v819",
    date: "2026-12-10",
    title: "V819 : le test en cours sur l'accueil",
    items: [
      { t: "Accueil", d: "« Au banc aujourd'hui » dit le test en cours de chaque machine, sinon le prochain à faire" },
    ],
  },
  {
    id: "2026-12-v818",
    date: "2026-12-10",
    title: "V818 : cadrans d'accueil plus lisibles",
    items: [
      { t: "Accueil", d: "Moins de vide dans les cadrans, une seule date par ligne, le rouge réservé aux retards, et les explications de calcul repliées dans « Comment c'est calculé ? »" },
    ],
  },
  {
    id: "2026-12-v817",
    date: "2026-12-10",
    title: "V817 : cadrans d'accueil triés",
    items: [
      { t: "Accueil", d: "Moins de cadrans en double : les chiffres seuls et les cadrans redondants sont retirés, et plusieurs cadrans proches sont réunis (départs, répartition des machines, FAT et visites, Cash in)" },
    ],
  },
  {
    id: "2026-12-v816",
    date: "2026-12-10",
    title: "V816 : Configurations plus fluide",
    items: [
      { t: "Passeport ORC", d: "Configurations du Parc Machines défile et se met à jour plus vite, sans changement de mise en page" },
    ],
  },
  {
    id: "2026-12-v815",
    date: "2026-12-10",
    title: "V815 : site plus fluide",
    items: [
      { t: "Accueil", d: "Le site se fige moins quand un collègue modifie le passeport, le SAV, les Achats ou Production turbines, et lit moins de données hors des pages qui en ont besoin" },
    ],
  },
  {
    id: "2026-12-v814",
    date: "2026-12-10",
    title: "V814 : remettre une case à définir",
    items: [
      { t: "Passeport ORC", d: "Configurations du Parc Machines : « Remettre à définir (?) » dans la bulle d'une case la vide (ni référence, ni monté) ; un nouveau choix la remplit" },
    ],
  },
  {
    id: "2026-12-v813",
    date: "2026-12-10",
    title: "V813 : signer la checklist en grand",
    items: [
      { t: "Tests", d: "Checklist de debug : « Signer la checklist » et « Continuer » en grand bouton, grisé tant qu'il reste des lignes, avec le nombre de lignes à remplir à côté" },
    ],
  },
  {
    id: "2026-12-v812",
    date: "2026-12-10",
    title: "V812 : signer et valider en grand",
    items: [
      { t: "Passeport ORC", d: "Signer, valider et clôturer se font avec un grand bouton en bas de la page, qui dit ce qui reste à faire (RAI, fiche de lancement de fab, étapes du passeport, signature des PV)" },
    ],
  },
  {
    id: "2026-12-v811",
    date: "2026-12-10",
    title: "V811 : rappel du point de la semaine",
    items: [
      { t: "Accueil", d: "Chefs de projet : un rappel en haut de l'accueil liste les projets dont le point de la semaine n'est pas encore rempli ; un clic ouvre la fiche projet" },
    ],
  },
  {
    id: "2026-12-v810",
    date: "2026-12-10",
    title: "V810 : échéance des actions modifiable",
    items: [
      { t: "Fiches projet", d: "L'échéance d'une action se change dans « Remplir la semaine » ; un clic sur une action du point de la semaine ouvre cette fenêtre" },
    ],
  },
  {
    id: "2026-12-v809",
    date: "2026-12-10",
    title: "V809 : lignes Design réglables",
    items: [
      { t: "Passeport ORC", d: "Les lignes du bloc Design (Application, Fluide, Normes…) se règlent dans Réglages du passeport : renommer, choix proposés, ordre, retirer ou rétablir, ajouter" },
    ],
  },
  {
    id: "2026-12-v808",
    date: "2026-12-10",
    title: "V808 : bulles de Configurations qui défilent",
    items: [
      { t: "Passeport ORC", d: "Dans Configurations du Parc Machines, la bulle d'une case ne dépasse plus de l'écran : elle défile, même avec beaucoup de machines du même projet à cocher" },
    ],
  },
  {
    id: "2026-12-v807",
    date: "2026-12-10",
    title: "V807 : certification dans Équipe et client",
    items: [
      { t: "Fiches projet", d: "La certification attendue se règle de nouveau depuis « Modifier » du bloc Équipe et client (elle reste aussi dans Machine)" },
    ],
  },
  {
    id: "2026-12-v806",
    date: "2026-12-10",
    title: "V806 : vibrations par turbine, signature réparée, alerte de lien SAV",
    items: [
      { t: "Tests", d: "Vitesses et vibrations : un tableau par turbine (A puis B), toutes les colonnes visibles sans défiler ; l'étape Signature de la fiche de tests s'ouvre de nouveau (écran noir corrigé)" },
      { t: "SAV / MES", d: "Le PJ de l'intervention est en haut de la fenêtre, à côté du ticket lié ; une intervention liée à un ticket d'un autre projet porte un triangle d'alerte au planning, sur sa barre et sur sa semaine" },
    ],
  },
  {
    id: "2026-12-v805",
    date: "2026-12-10",
    title: "V805 : ticket et intervention du même projet",
    items: [
      { t: "SAV / MES", d: "Une intervention ne se lie plus qu'à un ticket de son projet (PJ411, PJ411-1 et SAV411 = même projet) ; un lien vers un autre projet est signalé en rouge et bloque l'enregistrement" },
    ],
  },
  {
    id: "2026-12-v804",
    date: "2026-12-10",
    title: "V804 : planning SAV, interventions en même temps et absences",
    items: [
      { t: "SAV / MES", d: "Deux interventions d'une même personne aux mêmes dates s'affichent l'une sous l'autre (en rouge, conflit) au lieu de se cacher ; les jours d'absence qui se suivent forment un seul bloc nommé (Congés, Formation)" },
    ],
  },
  {
    id: "2026-12-v803",
    date: "2026-12-10",
    title: "V803 : tests plus lisibles, recherche rapide SAV",
    items: [
      { t: "Tests", d: "Vitesses et vibrations en tableau, turbine A à gauche et turbine B à droite ; la présence client / NOBO est dans « Qui teste ? » ; un test Carte SIM OK demande le n° de la carte" },
      { t: "Tests", d: "L'avancement des machines au banc est en couleur (or en cours, vert fini, rouge NOK)" },
      { t: "SAV / MES", d: "Recherche rapide dans les interventions et les tickets, sur tous les champs ; les boutons de reprise et de restauration ne s'affichent plus en production" },
    ],
  },
  {
    id: "2026-12-v802",
    date: "2026-12-10",
    title: "V802 : toutes les interventions datées au planning SAV",
    items: [
      { t: "SAV / MES", d: "Une intervention dont le technicien n'est plus dans l'équipe s'affiche sur une ligne « hors équipe » ; une intervention avec une seule date, des dates inversées ou lointaines apparaît aussi au planning" },
    ],
  },
  {
    id: "2026-12-v801",
    date: "2026-12-10",
    title: "V801 : livret à la couleur de la gamme, checklists sur porte-bloc",
    items: [
      { t: "Tests", d: "Le livret de configuration prend la couleur de la gamme de la machine ; les checklists de debug et de tests se présentent en porte-bloc, avec à côté leur avancement par famille et au total" },
      { t: "Tests", d: "Sur la page Tests, chaque machine au banc montre l'avancement du livret, du debug et des tests, et le total" },
    ],
  },
  {
    id: "2026-12-v800",
    date: "2026-12-10",
    title: "V800 : couverture du livret à la machine",
    items: [
      { t: "Tests", d: "La couverture du livret de configuration et de la checklist de debug porte le n° du PJ en grand, le nom du projet, la gamme et sa puissance, à la couleur de la gamme" },
    ],
  },
  {
    id: "2026-12-v799",
    date: "2026-12-10",
    title: "V799 : checklist de debug plus lisible",
    items: [
      { t: "Tests", d: "L'étape Checklist de debug se présente comme le livret : le document à ouvrir, ses rubriques à reprendre d'un clic (vitesses et vibrations comprises dans le total) et la signature, obligatoire avant la checklist de tests" },
    ],
  },
  {
    id: "2026-12-v798",
    date: "2026-12-10",
    title: "V798 : vitesses turbines en rpm, turbine B N/A",
    items: [
      { t: "Tests", d: "La checklist de debug parle de vitesses turbines en rpm (plus de fréquences en Hz) ; sur les ORC à une seule turbine (20 kW, 100 kW), la turbine B est grisée en N/A et ne compte plus dans ce qui reste à remplir" },
    ],
  },
  {
    id: "2026-12-v797",
    date: "2026-12-10",
    title: "V797 : configuration machine, noms des composants et N/A",
    items: [
      { t: "Passeport ORC", d: "Un composant commandé dans Achats s'écrit par son nom (CRN45-3) et non plus par son code article ; « Non requis » devient « N/A » partout, et une case N/A est grisée" },
    ],
  },
  {
    id: "2026-12-v796",
    date: "2026-12-10",
    title: "V796 : livret sans numéros devant les titres",
    items: [
      { t: "Tests", d: "Dans « Modifier le livret », la bascule « Numéros devant les titres » retire 2.1, 4.5… devant les étapes et les chapitres, partout où le livret se lit" },
    ],
  },
  {
    id: "2026-12-v795",
    date: "2026-12-10",
    title: "V795 : montants au centime dans Finance",
    items: [
      { t: "Finance", d: "Les montants de jalon, de contrat et d'encaissement acceptent deux chiffres après la virgule (1 234,56 €) ; un montant rond s'affiche toujours sans centimes" },
    ],
  },
  {
    id: "2026-12-v794",
    date: "2026-12-09",
    title: "V794 : une couleur par étape, horloge pour les retards",
    items: [
      { t: "Tout le site", d: "Une seule couleur par étape partout : la Liste, la fiche, le Gantt et le Calendrier montrent Tests, Packaging et Expédiée de la même couleur ; Montage élec devient un bleu proche du Montage méca" },
      { t: "Tout le site", d: "Un retard se repère à une petite horloge rouge (plus de losange) ; les n° de PJ et S/N s'écrivent dans la police du texte" },
    ],
  },
  {
    id: "2026-12-v793",
    date: "2026-12-09",
    title: "V793 : SAV / MES, sous-pages plus lisibles",
    items: [
      { t: "SAV / MES", d: "Disponibilités : chaque case dit ce qu'elle est (n° du PJ, congés, pas d'intervention) et le nombre de disponibles ne passe en rouge que sous une équipe" },
      { t: "SAV / MES", d: "Parc en cinq colonnes sans défilement de côté ; KPI sans cases vides ; demandes des chefs de projet sans trait orange" },
    ],
  },
  {
    id: "2026-12-v792",
    date: "2026-12-09",
    title: "V792 : Rapport CODIR plus lisible",
    items: [
      { t: "Rapport CODIR", d: "La barre tient sur une ligne : date en mots, page de garde et de synthèse en interrupteurs, un seul compte, une croix pour fermer" },
      { t: "Rapport CODIR", d: "Chaque projet dit s'il est à risque ou en vigilance ; au téléphone, trois onglets Projets, Aperçu et Réglages" },
    ],
  },
  {
    id: "2026-12-v791",
    date: "2026-12-09",
    title: "V791 : Onboarding RH plus lisible",
    items: [
      { t: "Onboarding RH", d: "La liste des arrivées tient sans défiler de côté : poste, service et manager sous le nom, prochaine échéance sous l'étape, dates en mots" },
      { t: "Onboarding RH", d: "La fiche d'une arrivée se lit d'abord (« Modifier » ouvre les champs) ; dans le parcours, la case Validé passe au vert et l'état s'écrit en mots" },
    ],
  },
  {
    id: "2026-12-v790",
    date: "2026-12-09",
    title: "V790 : Nouveautés plus simples à préparer",
    items: [
      { t: "Réglages", d: "Nouveautés : chaque ligne proposée reprend la note de version, écrite pour vous ; la vidéo se choisit par rôle dans une liste", admin: true },
    ],
  },
  {
    id: "2026-12-v789",
    date: "2026-12-09",
    title: "V789 : Écran atelier plus lisible",
    items: [
      { t: "Écran atelier", d: "Une semaine à deux étapes se lit en deux étages, chacun avec son mot ; « Fin prod » devient Packing et les dates s'écrivent en mots" },
      { t: "Écran atelier", d: "Chiffres clés resserrés : trois chiffres, les expéditions par mois et ce qui arrive le mois prochain en clair" },
    ],
  },
  {
    id: "2026-12-v788",
    date: "2026-12-09",
    title: "V788 : Retours plus lisibles",
    items: [
      { t: "Retours", d: "Dans la fenêtre de l'ampoule, le type choisi se marque d'un liseré de sa couleur et la page s'écrit par son nom" },
      { t: "Retours", d: "Réglages › Retours : dates en mots, page en lien, « ✓ Fait » / « Rouvrir » sur la ligne", admin: true },
    ],
  },
  {
    id: "2026-12-v787",
    date: "2026-12-09",
    title: "V787 : Carte des PJ plus lisible",
    items: [
      { t: "Accueil", d: "Carte des PJ : chiffres et noms lisibles, dates de départ en mots, et la liste de tous les PJ par pays sous la carte (aussi au téléphone)" },
    ],
  },
  {
    id: "2026-12-v786",
    date: "2026-12-09",
    title: "V786 : Fermetures de l'atelier plus lisibles",
    items: [
      { t: "Réglages", d: "Fermetures de l'atelier : les fermetures à venir d'abord, avec leurs dates en mots et les jours ouvrés perdus ; un clic sur une ligne la modifie, et une suppression s'annule", admin: true },
    ],
  },
  {
    id: "2026-12-v785",
    date: "2026-12-09",
    title: "V785 : Personnes et accès plus lisibles",
    items: [
      { t: "Personnes et accès", d: "Personnes se lit en tableau ; un clic sur une ligne l'ouvre pour changer le rôle, le pôle ou les compétences (interrupteurs)", admin: true },
      { t: "Personnes et accès", d: "Accès par page : les rôles à gauche, les niveaux en mots ; Qui a quoi écrit « lecture », « modifier », « admin » en clair", admin: true },
    ],
  },
  {
    id: "2026-12-v784",
    date: "2026-12-09",
    title: "V784 : Retards plus lisibles",
    items: [
      { t: "Retards", d: "En tête de Déclarer, les PJ dont le départ a glissé sans cause, avec « Déclarer N j » déjà rempli ; les causes sans retard tiennent sur une ligne", admin: true },
      { t: "Retards", d: "Analyse : chaque PJ décalé montre la part déclarée et la part à expliquer", admin: true },
    ],
  },
  {
    id: "2026-12-v783",
    date: "2026-12-09",
    title: "V783 : OK en vert, NOK en rouge",
    items: [
      { t: "Tests", d: "Dans les checklists et le livret, un OK choisi est en vert et un NOK en rouge, comme dans la RAI" },
    ],
  },
  {
    id: "2026-12-v782",
    date: "2026-12-09",
    title: "V782 : Cloche plus lisible, couleurs du cash par mois",
    items: [
      { t: "Notifications", d: "La cloche est plus lisible : dates en mots, commandes en retard une par ligne, ✓ et ⏱ à droite (toujours visibles au téléphone) ; la pastille n'est rouge que s'il y a un retard" },
      { t: "Finance", d: "Dans Cash par mois, chaque case montre une part par statut (payé, facture émise, à facturer, en retard) : deux jalons du même mois ne se confondent plus" },
      { t: "Calendrier", d: "Glisser avec le clic droit (ou gauche) suit le sens du geste : les lignes ne bougent plus de haut en bas quand on glisse de côté" },
    ],
  },
  {
    id: "2026-12-v781",
    date: "2026-12-09",
    title: "V781 : PJ337 et PJ446 à part dans Configurations",
    items: [
      { t: "Passeport ORC", d: "Dans Configurations, les machines expédiées de PJ337 et de PJ446 ont leur propre filtre : la page ne calcule que ces machines" },
    ],
  },
  {
    id: "2026-12-v780",
    date: "2026-12-09",
    title: "V780 : Calendrier plus lisible",
    items: [
      { t: "Calendrier", d: "Les dates hors de la vue (« départ 28 janv → ») s'écrivent en haut de la ligne et ne cachent plus aucune tâche" },
      { t: "Calendrier", d: "Au téléphone, une seule ligne d'outils, la légende repliée et une colonne des PJ étroite ; le mode d'emploi est dans « Comment faire ? »" },
    ],
  },
  {
    id: "2026-12-v779",
    date: "2026-12-09",
    title: "V779 : Une ligne par ORC dans le passeport",
    items: [
      { t: "Passeport ORC", d: "Une machine du parc sortie avant l'ordo avec plusieurs ORC a une ligne par machine : PJ337-1 à PJ337-40, chacune avec son S/N" },
    ],
  },
  {
    id: "2026-12-v778",
    date: "2026-12-09",
    title: "V778 : Demandes plus lisible",
    items: [
      { t: "Demandes", d: "Les échéances s'écrivent en mots et le retard ne se dit qu'une fois, en rouge ; « Fait » et « Relancer » sont des boutons sobres" },
      { t: "Demandes", d: "Au téléphone, les deux volets passent l'un sous l'autre et rien n'est coupé" },
    ],
  },
  {
    id: "2026-12-v777",
    date: "2026-12-09",
    title: "V777 : Passeport ORC plus lisible",
    items: [
      { t: "Passeport ORC", d: "La ligne de la Synthèse reprend les étapes du passeport, RAI comprise ; la Synthèse défile d'un bloc et les dates s'écrivent en mots" },
      { t: "Passeport ORC", d: "Au téléphone, le passeport se lit sans rien de coupé ; les Réglages se lisent d'abord et une ligne s'ouvre au clic" },
    ],
  },
  {
    id: "2026-12-v776",
    date: "2026-12-09",
    title: "V776 : KPI plus lisible",
    items: [
      { t: "KPI", d: "Chaque onglet commence par sa question et sa réponse, Qualité et Capacité compris ; les semaines portent leur date en mots", admin: true },
      { t: "KPI", d: "Semaines : cases pâles, chiffre en encre, surcharge en rouge avec ◆ ; au téléphone, la période se choisit dans une liste", admin: true },
    ],
  },
  {
    id: "2026-12-v775",
    date: "2026-12-09",
    title: "V775 : Finance plus lisible",
    items: [
      { t: "Finance", d: "Statuts en point et mot, dates en mots, aujourd'hui en trait d'encre ; les actions rares (supprimer un jalon, changer de PJ, ancien tableau) passent dans ⋯", admin: true },
      { t: "Finance", d: "Encaissements : le montant d'abord (« 291 400 € · 4 factures ») ; au téléphone, deux chiffres clés par ligne", admin: true },
    ],
  },
  {
    id: "2026-12-v774",
    date: "2026-12-09",
    title: "V774 : Mail à chaque demande ; ticket d'une intervention",
    items: [
      { t: "Demandes", d: "Quand une demande vous cite (commentaire avec échéance ou action de RAI), un mail part tout de suite dans votre boîte ENOGIA, et à chaque relance" },
      { t: "SAV / MES", d: "Le ticket d'une intervention se change de nouveau : la liste propose les tickets du projet, puis tous les autres" },
    ],
  },
  {
    id: "2026-12-v773",
    date: "2026-12-09",
    title: "V773 : CoTech plus lisible",
    items: [
      { t: "CoTech", d: "Décision d'un sujet en un seul choix en haut de sa fiche (À présenter, GO, NO GO, Renvoyé), la slide la montre ; statuts et priorités en point + mot, dates en mots" },
      { t: "CoTech", d: "Séances en liste : la date se change d'un clic, actions rares dans ⋯ ; au téléphone, les sujets s'affichent en cartes par séance" },
    ],
  },
  {
    id: "2026-12-v772",
    date: "2026-12-08",
    title: "V772 : Projets plus lisible",
    items: [
      { t: "Projets", d: "Point de la semaine plus calme : voyants en liste légère, chiffres clés en bande, jalons avec l'écart en chiffre et dates en mots ; au téléphone, le projet se choisit en haut de la fiche" },
      { t: "Projets", d: "S/N et états : tableau en lecture, un clic sur une ligne l'ouvre en modification, « Garder » le S/N prévu ; Fiche projet en quatre colonnes" },
    ],
  },
  {
    id: "2026-12-v771",
    date: "2026-12-08",
    title: "V771 : SAV / MES plus lisible",
    items: [
      { t: "SAV / MES", d: "Chiffres clés en une bande sur Tickets, dates en mots, priorité seule en couleur ; « ＋ Nouveau ticket » dans l'en-tête de la liste" },
      { t: "SAV / MES", d: "Planning des équipes : s'ouvre sur la semaine en cours, aujourd'hui en encre, barres lisibles en sombre, une seule action pleine dans les demandes" },
    ],
  },
  {
    id: "2026-12-v770",
    date: "2026-12-08",
    title: "V770 : Ressort seulement en bas",
    items: [
      { t: "Navigation", d: "L'effet ressort ne se fait plus en haut d'une liste, seulement en bas." },
    ],
  },
  {
    id: "2026-12-v769",
    date: "2026-12-08",
    title: "V769 : Modifier la RAI ; ressort plus doux",
    items: [
      { t: "Passeport ORC", d: "« Modifier la RAI » (menu ⋯, admins) : pages, familles, points et photos demandées, pour toutes les gammes, certaines gammes ou un seul PJ. Les RAI signées ne changent pas." },
      { t: "Navigation", d: "Le ressort en fin de défilement suit la molette sans à-coups et revient en douceur." },
    ],
  },
  {
    id: "2026-12-v768",
    date: "2026-12-08",
    title: "V768 : RAI par famille ; code machine",
    items: [
      { t: "Passeport ORC", d: "RAI rangée par famille ; un point « S.O. » est grisé et sort du total ; une photo se prend en touchant la tuile de l'élément." },
      { t: "Passeport ORC", d: "La fiche de lancement de fab calcule le code machine (ex. LT180-3-I-S-B-E-X-X) à partir des choix, modifiable à la main." },
      { t: "SAV / MES", d: "Le demandeur d'une MES est visible par toute l'équipe ; à la signature de la RAI, un chef de projet peut signer à la place d'un absent." },
    ],
  },
  {
    id: "2026-12-v767",
    date: "2026-12-08",
    title: "V767 : Photos en direct dans la RAI ; retour entre les pages",
    items: [
      { t: "Passeport ORC", d: "« Photos en direct » dans la RAI : la caméra reste ouverte, chaque photo se range sur le point affiché puis on passe au suivant." },
      { t: "SAV / MES", d: "Un clic sur une machine du Parc ouvre son passeport ORC, avec un bouton pour revenir au parc." },
      { t: "Navigation", d: "Une page ouverte depuis une autre propose « Retour » vers la page d'où l'on vient." },
    ],
  },
  {
    id: "2026-12-v766",
    date: "2026-12-08",
    title: "V766 : Achats / Appro plus lisible",
    items: [
      { t: "Achats / Appro", d: "Le tableau d'une fiche tient dans l'écran avec son statut, la Synthèse Appro devient un seul tableau groupé par scope, les dates s'écrivent en mots et les actions rares passent dans le menu ⋯." },
    ],
  },
  {
    id: "2026-12-v765",
    date: "2026-12-08",
    title: "V765 : Production ORC plus lisible",
    items: [
      { t: "Production ORC", d: "Montage sur toute la largeur, chiffres du tableau de bord sur deux rangées, une seule action pleine par écran ; les actions rares passent dans le menu ⋯ et les dates s'écrivent en mots." },
    ],
  },
  {
    id: "2026-12-v764",
    date: "2026-12-08",
    title: "V764 : Ressort en fin de défilement",
    items: [
      { t: "Liste", d: "Arrivée au bout d'une liste ou d'un tableau, la molette étire légèrement le contenu, qui revient en place." },
    ],
  },
  {
    id: "2026-12-v763",
    date: "2026-12-08",
    title: "V763 : Turbines plus lisibles ; Transport des Achats",
    items: [
      { t: "Turbines", d: "Besoins : deux actions visibles, les autres dans ⋯ ; dates en mots, « 55 j de retard », logements vides en pointillé gris. Production : dates en mots, aujourd'hui en encre, flèches d'ordre derrière « Modifier la page »." },
      { t: "Fiche d'un PJ", d: "Les dates de la Liste (arrivée, production, tests, fin, départ) s'affichent aussi dans la fiche complète." },
      { t: "Achats / Appro", d: "L'onglet Transport s'ouvre de nouveau et apparaît dans le menu." },
    ],
  },
  {
    id: "2026-12-v762",
    date: "2026-12-08",
    title: "V762 : Fiche d'un PJ, les infos de la Liste pour les autres",
    items: [
      { t: "Fiche d'un PJ", d: "La fiche complète est réservée aux chefs de projet ORC et aux admins ; les autres voient l'étape, les dates de la Liste et le chef de projet à contacter." },
      { t: "Fiche d'un PJ", d: "« Poser une question » écrit directement au chef de projet du PJ ; le chef d'atelier garde les jours de production et peut signaler un problème." },
    ],
  },
  {
    id: "2026-12-v761",
    date: "2026-12-08",
    title: "V761 : Gantt des tâches plus lisible",
    items: [
      { t: "Gantt", d: "Une tâche finie porte ✓ et sa date de fin, la tâche du jour dit « jusqu'au … » ; la barre d'un PJ montre ce qui est fait, en cours et à venir, puis un losange daté pour le départ." },
      { t: "Gantt", d: "Au téléphone, chaque PJ devient une carte avec ses tâches en liste." },
    ],
  },
  {
    id: "2026-12-v760",
    date: "2026-12-08",
    title: "V760 : Gantt CODIR plus clair",
    items: [
      { t: "Gantt", d: "Vue CODIR : aujourd'hui en trait fin (plus en rouge), une machine déjà partie en gris « ✓ parti le … », la frise s'arrête un mois après le dernier départ." },
      { t: "Gantt", d: "Au téléphone, la vue CODIR devient une liste par trimestre avec la date de départ et l'avancement de la fabrication." },
    ],
  },
  {
    id: "2026-12-v759",
    date: "2026-12-08",
    title: "V759 : Commentaires plus lisibles",
    items: [
      { t: "Commentaires", d: "Une demande montre son échéance sous le message, en rouge quand elle est passée ; la liste dit « vous attend d'ici jeudi » ou « depuis hier »." },
      { t: "Commentaires", d: "« Aussi sur d'autres PJ… » ouvre un petit menu (les machines du même projet en tête) ; Réagir, Répondre et Supprimer apparaissent au survol." },
    ],
  },
  {
    id: "2026-12-v758",
    date: "2026-12-08",
    title: "V758 : Tests, Par testeur, Catalogue et Checklists plus lisibles",
    items: [
      { t: "Tests", d: "Par testeur : une machine en retard reste sur la ligne de son testeur jusqu'à aujourd'hui ; au téléphone, la semaine de chaque testeur jour par jour." },
      { t: "Tests", d: "Catalogue et Checklists se lisent d'abord : un clic sur une ligne l'ouvre en modification, les actions apparaissent au survol." },
    ],
  },
  {
    id: "2026-12-v757",
    date: "2026-12-07",
    title: "V757 : Tests, planning des bancs plus lisible",
    items: [
      { t: "Tests", d: "Chaque banc dit en tête s'il est en retard, à quel jour de ses tests il en est ou jusqu'à quand il est libre ; le référent et le suppléant s'affichent sur la machine." },
      { t: "Tests", d: "Planning des bancs : barres pâles, retard en rouge, dates en mots, la machine suivante écrite au bord droit ; au téléphone, la semaine jour par jour." },
    ],
  },
  {
    id: "2026-12-v756",
    date: "2026-12-07",
    title: "V756 : Modifications plus lisibles ; référent des tests par machine",
    items: [
      { t: "Modifications", d: "Dates en mots, écart en chiffre rouge ou vert, filtre en mots au lieu des tuiles, plaques de PJ ; au téléphone, une carte par PJ." },
      { t: "Tests", d: "Chaque machine a son référent des tests et un suppléant, choisis dans « Qui teste cette machine ? »." },
    ],
  },
  {
    id: "2026-12-v755",
    date: "2026-12-07",
    title: "V755 : Onboarding RH dans les accès par page",
    items: [
      { t: "Personnes et accès", d: "Onboarding RH et ses sous-pages (Arrivées, Parcours, Organigramme, Réglages) se règlent rôle par rôle dans Accès par page ; le niveau Admin donne la vue RH complète." },
      { t: "Manager", d: "Réglages ne s'affiche plus pour ceux qui ne peuvent pas le modifier : il ouvrait les fiches projet à la place." },
    ],
  },
  {
    id: "2026-12-v754",
    date: "2026-12-07",
    title: "V754 : Tablette : plus de bande blanche à gauche",
    items: [
      { t: "Accueil", d: "Sur tablette (Chrome, Google), une bande blanche bordée de bleu décalait le site vers la droite après la connexion : elle a disparu." },
    ],
  },
  {
    id: "2026-12-v753",
    date: "2026-12-07",
    title: "V753 : Tests : le problème s'écrit sous le NOK",
    items: [
      { t: "Tests", d: "Livret de configuration : un clic sur NOK ouvre la zone « Problème constaté » juste en dessous, prête à écrire. La colonne de droite disparaît : l'étape prend toute la largeur, aussi sur tablette." },
    ],
  },
  {
    id: "2026-12-v752",
    date: "2026-12-07",
    title: "V752 : Tests : livret versionné, étapes libres",
    items: [
      { t: "Tests", d: "Le livret de configuration est le même pour tous les PJ. Si vous le modifiez depuis un PJ, le site demande : appliquer à tous les PJ, ou seulement à ce PJ. Chaque enregistrement crée une version, consultable et rétablissable dans Tests › Checklists." },
      { t: "Tests", d: "Livret et checklist de debug : on peut passer à l'étape suivante sans finir la courante ; 📝 rappelle les étapes à reprendre. La signature reste impossible tant que tout n'est pas rempli." },
    ],
  },
  {
    id: "2026-12-v751",
    date: "2026-12-07",
    title: "V751 : Tests : invitations aux bonnes dates",
    items: [
      { t: "Tests", d: "L'agenda d'un testeur (.ics) garde chaque suite de jours choisie : avant, quand on choisissait des jours séparés sur un même PJ, l'agenda n'en gardait qu'une. L'invitation Google écrit aussi les jours dans sa description." },
    ],
  },
  {
    id: "2026-12-v750",
    date: "2026-12-07",
    title: "V750 : SAV / MES : priorités P1 à P5 ; livret écrit sans fichier Word",
    items: [
      { t: "SAV / MES", d: "La priorité d'un ticket va de P1 (la plus urgente) à P5, comme les sujets CoTech. Les anciens tickets se lisent Haute = P1, Moyenne = P3, Basse = P5." },
      { t: "Tests", d: "Le livret de configuration s'écrit et se modifie directement dans Tests › Checklists, sans fichier Word ; l'import Word reste possible pour repartir d'un manuel." },
    ],
  },
  {
    id: "2026-12-v749",
    date: "2026-12-07",
    title: "V749 : SAV : restaurer les tickets depuis la copie bêta",
    items: [
      { t: "SAV", d: "« Restaurer depuis la copie bêta » remet les tickets et interventions manquants depuis la dernière copie production → bêta, sans toucher à ceux qui existent." },
    ],
  },
  {
    id: "2026-12-v748",
    date: "2026-12-07",
    title: "V748 : Fiche d'un PJ : départ écrit une fois, dates en mots, tuiles qui s'ouvrent",
    items: [
      { t: "Fiche d'un PJ", d: "Le départ ne s'écrit plus que dans sa tuile (« 9 déc. · dans 2 jours ») et toutes les dates sont en mots. Une tuile Tests ou RAI en défaut s'ouvre d'un clic et n'est plus répétée dans « À traiter ». Au téléphone, la croix reste sur la ligne du titre et les chiffres se lisent en lignes." },
    ],
  },
  {
    id: "2026-12-v747",
    date: "2026-12-07",
    title: "V747 : SAV : la reprise n'efface plus rien, restauration depuis la sauvegarde",
    items: [
      { t: "SAV", d: "Correction : reprendre seulement des interventions (ou seulement des tickets) n'efface plus l'autre liste. Le bouton « Restaurer une sauvegarde » remet les tickets et interventions manquants depuis la sauvegarde de la nuit, sans toucher à ceux qui existent." },
    ],
  },
  {
    id: "2026-12-v746",
    date: "2026-12-07",
    title: "V746 : Planificateur : colonne des PJ resserrée",
    items: [
      { t: "Planificateur", d: "La plaque du PJ suit directement la flèche : la poignée de priorité passe dans la colonne N° et la priorité ne prend de place que si un PJ en a une. Le nom du projet passe avant le S/N, et deux jalons trop proches s'écrivent sur une seule étiquette." },
    ],
  },
  {
    id: "2026-12-v745",
    date: "2026-12-07",
    title: "V745 : Planificateur : aujourd'hui en encre, rien de coupé au bord, dates en mots",
    items: [
      { t: "Planificateur", d: "Aujourd'hui est un trait fin à l'encre et la semaine en cours est soulignée. Un jalon ou une barre qui commence avant la vue s'écrit au bord (« ← Arrivée 17 nov. ») et un départ plus loin s'annonce à droite (« Départ 1 mars → », un clic y mène)." },
      { t: "Planificateur", d: "Le tableau donne le rang de chaque PJ, sa plaque et des dates en mots ; « Commence après » remplace « Prédécesseurs » et se lit en mots. Le planning prend toute la hauteur de l'écran, et au téléphone il se lit en une ligne par PJ." },
    ],
  },
  {
    id: "2026-12-v744",
    date: "2026-12-07",
    title: "V744 : SAV : la reprise de l'historique ne remet que les lignes cochées",
    items: [
      { t: "SAV", d: "Dans « Reprendre l'historique », chaque ticket et chaque intervention absents du Cockpit se cochent un à un : on peut remettre une intervention supprimée sans faire revenir les autres." },
    ],
  },
  {
    id: "2026-12-v743",
    date: "2026-12-07",
    title: "V743 : Liste : colonne « À surveiller » réservée aux achats, CdP ORC et admins",
    items: [
      { t: "Liste", d: "La colonne « À surveiller » (RAI à faire, achats en retard) n'apparaît plus que pour les achats, les chefs de projet ORC et les admins." },
    ],
  },
  {
    id: "2026-12-v742",
    date: "2026-12-07",
    title: "V742 : Calendrier : aujourd'hui en encre, jalons en mots, Semaines en bandes",
    items: [
      { t: "Calendrier", d: "Les tâches faites sont en gris avec ✓, celles en cours en couleur pleine et celles à venir en pâle, aux trois échelles. Les jalons s'écrivent en mots avec leur date (« Départ 9 déc »), et un événement hors de la vue est signalé au bord droit : un clic y mène." },
      { t: "Calendrier", d: "En Semaines, une tâche longue est une seule bande écrite une fois. La période affichée est écrite dans la barre, et au téléphone la barre tient en deux lignes, avec les filtres repliés." },
    ],
  },
  {
    id: "2026-12-v741",
    date: "2026-12-07",
    title: "V741 : Tests : livret, checklist de debug et checklist de tests en un seul parcours",
    items: [
      { t: "Tests", d: "Le livret de configuration et les checklists s'ouvrent là où vous vous êtes arrêté, avec une frise des familles. L'étape suivante reste fermée tant que l'étape en cours n'est pas validée. Après la dernière étape du livret, un récapitulatif permet de signer, puis la checklist de debug s'ouvre seule." },
      { t: "Tests", d: "Le livret accepte maintenant des graphiques, des validations (avec la valeur attendue) et des schémas annotés, modifiables en direct." },
    ],
  },
  {
    id: "2026-12-v740",
    date: "2026-12-07",
    title: "V740 : Tests : un référent et un suppléant pour chaque test FAT",
    items: [
      { t: "Tests", d: "Dans Tests › Catalogue, chaque test FAT (interne, client, NOBO) a maintenant un référent et un suppléant choisis parmi les testeurs. Ils s'affichent sous le test dans la checklist de tests de chaque machine." },
    ],
  },
  {
    id: "2026-12-v739",
    date: "2026-12-07",
    title: "V739 : Checklists et livret : OK lisible en sombre, animations de validation, livret modifiable pendant un contrôle",
    items: [
      { t: "Tests", d: "Dans les checklists et le livret, le OK choisi se lit en mode sombre ; une coche se dessine à chaque OK, une rubrique complète s'illumine et une checklist ou un livret entièrement validé le signale. Le livret se modifie aussi depuis la fiche de tests d'un PJ (« Modifier »)." },
    ],
  },
  {
    id: "2026-12-v738",
    date: "2026-12-07",
    title: "V738 : Gantt : légende complète, départ écrit une fois, téléphone en deux lignes",
    items: [
      { t: "Gantt", d: "Le Gantt est plus clair : les hachures sont dans la légende, le départ n'est écrit qu'au bout de la barre, et une flèche « mars → » mène aux départs hors de la vue. Sur téléphone, la barre tient en deux lignes et les filtres sont derrière « Filtres »." },
    ],
  },
  {
    id: "2026-12-v737",
    date: "2026-12-07",
    title: "V737 : Liste : points visibles en sombre, en-têtes allégés, cartes en mots",
    items: [
      { t: "Liste", d: "La Liste est plus calme : en-têtes sans flèches tant qu'on ne trie pas, nom du projet sur une ligne, dates de tests « 17 → 21 déc ». Sur téléphone, les repères RAI et Achats s'écrivent en mots sous la carte. Correction : l'écran de connexion n'est plus marron." },
    ],
  },
  {
    id: "2026-12-v736",
    date: "2026-12-07",
    title: "V736 : Menu : nombres à droite, sous-page marquée, suite signalée",
    items: [
      { t: "Menu", d: "Le menu est plus net : les nombres (Demandes, CoTech, modifications du planning) sont à droite, en rouge seulement s'il y a un retard, et la sous-page ouverte est marquée d'un trait. Une entrée ouvre toujours sa page, la flèche déplie ses sous-pages, et « Suite plus bas » apparaît quand la liste continue." },
    ],
  },
  {
    id: "2026-12-v735",
    date: "2026-12-06",
    title: "V735 : Accueil : charge en gris et lignes lisibles sur téléphone",
    items: [
      { t: "Accueil", d: "La charge de l'atelier s'affiche en colonnes grises fines, sans blocs blancs en mode sombre. Sur téléphone, le texte d'une demande passe sous le PJ au lieu d'être coupé." },
    ],
  },
  {
    id: "2026-12-v734",
    date: "2026-12-06",
    title: "V734 : Ouverture de l'accueil : le papier reste",
    items: [
      { t: "Connexion", d: "Après la connexion, l'écran ne s'ouvre plus par le cadran : la connexion s'efface sur place et votre accueil se pose sur le même papier, bloc après bloc." },
    ],
  },
  {
    id: "2026-12-v733",
    date: "2026-12-06",
    title: "V733 : Écran de connexion revu et ouverture sur l'accueil",
    items: [
      { t: "Connexion", d: "L'écran de connexion est plus clair : un seul bouton plein, tout reste gris tant que le cycle n'a pas démarré, et un diagramme T-h du R1233zd(E) en haut à gauche. Après la connexion, ce qui se charge se coche ligne par ligne, puis le cadran du cycle s'ouvre comme une fenêtre sur votre accueil." },
    ],
  },
  {
    id: "2026-12-v732",
    date: "2026-12-06",
    title: "V732 : Le planificateur en Encre",
    items: [
      { t: "Planificateur", d: "Le planificateur est plus calme : une seule action pleine (« Voir et publier »), les alertes en rouge en haut, des jalons écrits (« Départ 27 déc. ») et une charge atelier qui montre le pic et la capacité en pointillé. La fenêtre d'une tâche dit le lien en mots (« Le début suit la fin de « Arrivée » ») au lieu de « FS »." },
    ],
  },
  {
    id: "2026-12-v731",
    date: "2026-12-06",
    title: "V731 : Le livret de configuration se modifie dans le site",
    items: [
      { t: "Tests", d: "Le livret de configuration se corrige directement dans le site : on écrit dans l'étape (titre, textes, instructions numérotées, encadrés Attention, tableaux, images), on ajoute, déplace ou supprime étapes et chapitres, puis « Enregistrer le livret ». Plus besoin de repasser par le Word ; les réponses déjà saisies sur les PJ restent attachées à leur étape." },
    ],
  },
  {
    id: "2026-12-v730",
    date: "2026-12-06",
    title: "V730 : Jalons écrits sur le Gantt et vue CODIR",
    items: [
      { t: "Gantt", d: "Les jalons s'écrivent au-dessus de la barre de chaque PJ : FAT, NOBO, Départ, Arrivée avec leur date, chacun repéré par un trait de sa couleur." },
      { t: "Gantt", d: "Nouvelle vue CODIR, à montrer aux dirigeants et aux clients : une ligne par machine de la fabrication au départ sur douze mois, groupée par trimestre, sans tests ni retards. Les clients peuvent être masqués ; « Présenter » passe en plein écran et « Exporter en PDF » l'imprime." },
    ],
  },
  {
    id: "2026-12-v729",
    date: "2026-12-06",
    title: "V729 : Checklists de Tests en liste et livret en mode d'emploi",
    items: [
      { t: "Tests", d: "Checklists de debug et de tests plus simples : une ligne par contrôle avec sa consigne et OK / NOK ; les champs Problème, Cause, Correctif et Temps n'apparaissent que sur un NOK. Raccourcis O, N et ↓." },
      { t: "Tests", d: "Dans la fiche de tests, chaque checklist se résume en trois chiffres et cite ses NOK en clair." },
      { t: "Tests", d: "Le livret de configuration se lit comme un mode d'emploi : sommaire numéroté avec recherche, étapes, paramètres et figures ; depuis un PJ, OK / Problème dans la colonne de droite." },
    ],
  },
  {
    id: "2026-12-v728",
    date: "2026-12-06",
    title: "V728 : Retouche ciblée unslop",
    items: [
      { t: "Accueil", d: "Les chiffres clés tiennent dans une seule bande, « En retard sur l'initial » en tête." },
      { t: "Fenêtres", d: "Fenêtres, menus et bulles en fond plein, cartes avec un simple filet ; le menu latéral garde son verre." },
      { t: "Tests", d: "Dernières pastilles colorées en point + mot (À affecter, Signé le…), comme partout." },
    ],
  },
  {
    id: "2026-12-v727",
    date: "2026-12-06",
    title: "V727 : Fenêtres et checklists en Encre",
    items: [
      { t: "Tests", d: "Fiche de tests : étapes en numéros colorés, problèmes en ligne rouge ; la checklist de tests coche OK en encre et NOK en rouge, la ligne NOK marquée d'un trait rouge." },
      { t: "Fiche d'un PJ", d: "L'état s'écrit en point + mot + pourcentage ; « Voir » et « Ouvrir » apparaissent au survol." },
      { t: "Commentaires", d: "Mentions en violet sans pastille, réactions et « Ouvrir la fiche » en texte." },
    ],
  },
  {
    id: "2026-12-v726",
    date: "2026-12-06",
    title: "V726 : L'accueil en Encre",
    items: [
      { t: "Accueil", d: "Les cadrans perdent leurs carrés et ronds d'icônes : titres avec une icône simple, « En retard » en losange rouge + mot, écarts (+11 j) en chiffre coloré, liens soulignés." },
      { t: "Accueil", d: "La journée en trois colonnes séparées par un filet, chiffres clés avec le libellé au-dessus, comptes des transports en ligne de chiffres." },
    ],
  },
  {
    id: "2026-12-v725",
    date: "2026-12-06",
    title: "V725 : Fenêtres et compteurs en Encre",
    items: [
      { t: "Liste", d: "Les compteurs en tête deviennent une ligne de chiffres, sans pastilles ; « Répartitions » en texte." },
      { t: "Retards", d: "Vues et filtre PJ en mots ; la fenêtre « Déclarer un retard » propose causes et durées en mots, le bouton d'enregistrement reste un simple contour tant qu'il manque quelque chose." },
      { t: "RAI", d: "Outils en mots avec leur icône, tuiles sans ombre ni carré teinté ; « Aller aux signatures » porte sa flèche." },
    ],
  },
  {
    id: "2026-12-v724",
    date: "2026-12-06",
    title: "V724 : Encre partout : filtres, pastilles, menus, fenêtres",
    items: [
      { t: "Tout le site", d: "Les pastilles d'état deviennent un point de couleur et le mot ; un retard garde son rouge et un losange. Les menus de filtre sont des lignes de texte avec une coche." },
      { t: "Liste", d: "Filtres, outils (Export, Colonnes, Affichage) et repères « À surveiller » sans cadre." },
      { t: "Tests", d: "La fiche de tests perd ses boîtes d'en-tête ; « Étape suivante » porte sa flèche." },
    ],
  },
  {
    id: "2026-12-v723",
    date: "2026-12-06",
    title: "V723 : Boutons « Encre » : moins de formes partout",
    items: [
      { t: "Tout le site", d: "Les boutons, filtres et choix perdent leurs cadres : du texte et des icônes, la forme n'apparaît qu'au survol. Une seule action pleine par écran, en encre." },
      { t: "Gantt", d: "« Week-ends » et « Par projet » deviennent des interrupteurs ; l'échelle se choisit d'un mot, marqué d'un point." },
    ],
  },
  {
    id: "2026-12-v722",
    date: "2026-12-06",
    title: "V722 : Liste, Gantt et fiche d'un PJ plus clairs",
    items: [
      { t: "Liste", d: "Dates en lettres (« 27 déc ») et en gris ; le départ en noir, en rouge seulement l'écart d'un retard. La colonne Commentaires est retirée (ils restent dans la fiche)." },
      { t: "Gantt", d: "Un choix « Tâches / Retards » en tête des deux Gantt, à la place du lien." },
      { t: "Fiche d'un PJ", d: "« À traiter » met les urgences en rouge et en tête ; Voyants n'affiche que ce qui n'est pas au vert." },
    ],
  },
  {
    id: "2026-12-v721",
    date: "2026-12-06",
    title: "V721 : Liste et Gantt plus lisibles",
    items: [
      { t: "Liste", d: "Nouvelle colonne « À surveiller » à la place d'Avancement : RAI à faire, RAI avec réserves, achats en retard ou à surveiller. Les états s'affichent en entier." },
      { t: "Gantt", d: "En vue Jours, les week-ends se réduisent à une fine bande ; « Week-ends » les remet en entier. Le Gantt détaillé n'a plus d'étiquette du jour sur le nom du mois." },
    ],
  },
  {
    id: "2026-12-v720",
    date: "2026-12-06",
    title: "V720 : Animations d'Onboarding RH sur CoTech, SAV, Demandes, cloche et Achats",
    items: [
      { t: "CoTech", d: "Un GO pose un tampon et des étincelles ; « Valider » et une action faite se cochent." },
      { t: "SAV", d: "Clore un ticket pose un tampon « CLOS » ; une intervention réalisée fait monter un « +1 »." },
      { t: "Demandes", d: "« Fait » se coche avec un « +1 » ; la dernière demande traitée affiche un message de réussite, comme la cloche vidée." },
      { t: "Achats / Appro", d: "Une ligne qui passe Livré clignote en vert ; une fiche entièrement livrée s'entoure de vert." },
    ],
  },
  {
    id: "2026-12-v719",
    date: "2026-12-06",
    title: "V719 : Animations, choix de Gabriel appliqués",
    items: [
      { t: "Accueil", d: "Le repère de l'étape en cours ne clignote plus." },
      { t: "Passeport ORC", d: "Sur l'accueil du passeport, les repères rouges ne pulsent plus." },
    ],
  },
  {
    id: "2026-12-v718",
    date: "2026-12-06",
    title: "V718 : Pages de kit, boutons alignés sur le site (audit D2)",
    items: [
      { t: "Achats / Appro", d: "Les boutons ont la même taille et la même graisse que dans le reste du site." },
      { t: "Turbines", d: "Production turbines : boutons et titres alignés sur le reste du site." },
      { t: "Onboarding RH", d: "Boutons et cartes à la forme du reste du site (cartes douces sans contour)." },
    ],
  },
  {
    id: "2026-12-v717",
    date: "2026-12-06",
    title: "V717 : Dépendances des crochets revues (audit D3)",
    items: [
      { t: "Accueil", d: "Un accueil resté ouvert la nuit met à jour ses prochains départs et ses tests au changement de jour." },
    ],
  },
  {
    id: "2026-12-v716",
    date: "2026-12-06",
    title: "V716 : Trois petits mouvements : % livré, onglets, changement de page",
    items: [
      { t: "Passeport ORC", d: "Dans Appro / Achats, le « % livré » se compte en même temps que la barre se remplit." },
      { t: "Tout le site", d: "Le trait sous l'onglet choisi glisse d'un onglet à l'autre, et le passage d'une page à une autre se fait par un simple fondu." },
    ],
  },
  {
    id: "2026-12-v715",
    date: "2026-12-06",
    title: "V715 : Commentaires, texte protégé par le serveur",
    items: [
      { t: "Commentaires", d: "Le texte d'un commentaire ne peut plus être réécrit par quelqu'un d'autre : le serveur remet l'original. Seuls les admins suppriment un commentaire." },
    ],
  },
  {
    id: "2026-12-v714",
    date: "2026-12-06",
    title: "V714 : Mode atelier hors ligne",
    items: [
      { t: "Hors ligne", d: "Sans réseau, la tablette garde le planning, la fiche de lancement de fab et les autres pages déjà ouvertes ; les modifications restent sur l'appareil et partent au retour du réseau. Un autre compte qui se connecte sur la même tablette repart d'un appareil vide." },
    ],
  },
  {
    id: "2026-12-v713",
    date: "2026-12-06",
    title: "V713 : Sauvegarde quotidienne de toute la base",
    items: [
      { t: "Données", d: "Chaque nuit, une copie complète des données du Cockpit est rangée à part (30 jours et un exemplaire par mois sur un an), en plus des sauvegardes de Firebase." },
    ],
  },
  {
    id: "2026-12-v712",
    date: "2026-12-06",
    title: "V712 : Fiche d'un PJ, journal des modifications",
    items: [
      { t: "Fiche d'un PJ", d: "Nouvel onglet « Journal » : qui a modifié le passeport, la RAI, la fiche de lancement de fab ou les achats du PJ, quand, et quelles valeurs ont changé. Le journal démarre avec cette version." },
    ],
  },
  {
    id: "2026-12-v711",
    date: "2026-12-06",
    title: "V711 : Liste, accueil et KPI, alerte des achats en retard sur le lancement",
    items: [
      { t: "Liste", d: "Une pastille « Achats ! » signale un PJ dont des achats arrivent après le début de production, sont en retard ou ne sont pas encore commandés à moins de 45 jours. Le détail s'affiche au survol ; le chef de projet le retrouve dans « À traiter » et la Synthèse des KPI le propose dans « À faire »." },
    ],
  },
  {
    id: "2026-12-v710",
    date: "2026-12-05",
    title: "V710 : Audit d'écran, plus aucun texte sous 12 px",
    items: [
      { t: "Lisibilité", d: "Les petits textes (graphiques, Gantt, calendrier, Production ORC, Turbines, livrables) passent tous à 12 px au moins." },
    ],
  },
  {
    id: "2026-12-v709",
    date: "2026-12-05",
    title: "V709 : Connexion, compte refusé : message clair et « Changer de compte »",
    items: [
      { t: "Connexion", d: "Avec un compte qui n'est pas @enogia.com, l'écran de connexion le dit clairement et propose « Changer de compte »." },
    ],
  },
  {
    id: "2026-12-v708",
    date: "2026-12-05",
    title: "V708 : Personnes et accès, tableau « Qui a quoi »",
    items: [
      { t: "Personnes et accès", d: "Nouvel onglet « Qui a quoi » : le niveau de chaque personne sur chaque page, d'un coup d'œil." },
    ],
  },
  {
    id: "2026-12-v707",
    date: "2026-12-05",
    title: "V707 : Personnes et accès, compétences cochables en plus du rôle",
    items: [
      { t: "Personnes et accès", d: "Chaque personne garde un rôle et reçoit en plus des compétences à cocher : testeur, CoTech (propose ou valide), correcteur des temps." },
    ],
  },
  {
    id: "2026-12-v706",
    date: "2026-12-05",
    title: "V706 : Audit d'écran, dernières petites zones de clic",
    items: [
      { t: "Liste", d: "Les cases à cocher, le menu d'état et les épingles de la carte des PJ se touchent plus facilement." },
    ],
  },
  {
    id: "2026-12-v705",
    date: "2026-12-05",
    title: "V705 : SAV, carte du parc : plus d'erreur en quittant pendant un zoom",
    items: [
      { t: "SAV", d: "Carte du parc : quitter la page pendant un zoom ne provoque plus d'erreur." },
    ],
  },
  {
    id: "2026-12-v704",
    date: "2026-12-05",
    title: "V704 : Passeport ORC : configuration machine des anciens PJ du parc SAV",
    items: [
      { t: "Passeport ORC", d: "Les machines sorties avant l'ordo (parc SAV) ont maintenant leur page Configuration machine, design compris." },
    ],
  },
  {
    id: "2026-12-v703",
    date: "2026-12-05",
    title: "V703 : Audit d'écran : zones de clic, petits textes, titres",
    items: [
      { t: "Accessibilité", d: "Les liens, onglets et cases s'agrandissent pour le clic comme les boutons ; plus de texte sous 11 px dans la carte VSM, le radar des compétences et les réservations de Production turbines ; titres de page dans l'ordre." },
    ],
  },
  {
    id: "2026-12-v702",
    date: "2026-12-04",
    title: "V702 : Audit, lot suivant : lissage à la demi-journée, écran de connexion, transports",
    items: [
      { t: "Planificateur", d: "« Niveler la charge » compte et décale à la demi-journée : une tâche lissée peut commencer l'après-midi." },
      { t: "Connexion", d: "L'état du cycle n'est plus écrit deux fois et la colonne de connexion est plus large." },
    ],
  },
  {
    id: "2026-12-v701",
    date: "2026-12-04",
    title: "V701 : KPI Capacité, plus clair : un seul panneau Hypothèses, le détail replié",
    items: [
      { t: "KPI", d: "Capacité : en tête, combien de machines on peut encore faire, puis un seul graphique mois par mois. Toutes les valeurs se saisissent dans le panneau « Hypothèses », en 4 étapes ; le reste est dans « Détails »." },
    ],
  },
  {
    id: "2026-12-v700",
    date: "2026-12-04",
    title: "V700 : Planificateur, « Atelier calme » : une seule barre, Gantt allégé",
    items: [
      { t: "Planificateur", d: "Une seule barre d'outils : vues, échelle, Aujourd'hui et recherche ; Bancs d'essai, affichage, outils, règles et aide sont dans le menu « … »." },
      { t: "Planificateur", d: "Gantt plus lisible : un filet pâle par semaine au lieu du quadrillage, barres arrondies, fiche de la tâche plus large ; la charge atelier repliée montre une colonne par semaine et le trait de capacité." },
    ],
  },
  {
    id: "2026-12-v699",
    date: "2026-12-04",
    title: "V699 : KPI Capacité, prix par machine ; Accès par page, sous-pages manquantes",
    items: [
      { t: "KPI", d: "Capacité : le prix d'une machine est sa part des jalons de Finance (contrat partagé entre ses machines, sans l'EPC), plus le montant du contrat entier." },
      { t: "Personnes et accès", d: "Accès par page : les sous-pages de Production ORC, Achats / Appro, Finance et « S/N et états » de Projets se règlent une par une." },
    ],
  },
  {
    id: "2026-12-v698",
    date: "2026-12-04",
    title: "V698 : Accès, un seul système : le rôle de chacun, page par page",
    items: [
      { t: "Personnes et accès", d: "Les droits ne viennent plus que du rôle de chacun, page par page. Production ORC se règle ici comme les autres pages ; l'ancienne liste « Accès Manager » disparaît." },
    ],
  },
  {
    id: "2026-12-v697",
    date: "2026-12-04",
    title: "V697 : SAV / MES, retours de l'équipe : tickets, interventions, planning et compétences",
    items: [
      { t: "SAV / MES", d: "Tickets : colonne « Mis à jour », date de clôture modifiable, détails facultatifs, types réglables. Une intervention changée de ticket le quitte vraiment ; une intervention supprimée se restaure." },
      { t: "SAV / MES", d: "Planning des équipes : ligne « Non attribué » et jours de formation ; un technicien déjà pris peut être affecté quand même. Feuillet d'intervention rempli dans le Cockpit et exporté en PDF." },
      { t: "SAV / MES", d: "Compétences : l'auto-évaluation apparaît sur le radar." },
    ],
  },
  {
    id: "2026-12-v696",
    date: "2026-12-04",
    title: "V696 : Sécurité et vitesse, tests des règles Firestore et paquet de départ allégé",
    items: [
      { t: "Accueil", d: "Le site démarre plus vite : la Liste et les cadrans de l'accueil se chargent à la demande (paquet de départ réduit d'environ un quart)." },
    ],
  },
  {
    id: "2026-12-v695",
    date: "2026-12-04",
    title: "V695 : Fiche projet, le fil du retard ; Passeport ORC, composants ajoutés ou retirés par machine",
    items: [
      { t: "Fiche projet", d: "Onglet Suivi : le décalage du départ est comparé aux retards déclarés (frise, journal, « à expliquer »), et un retard se déclare en trois étapes avec un aperçu." },
      { t: "Passeport ORC", d: "Configuration machine : « ＋ Ajouter un composant » ou « Retirer » un élément sur une machine ; un composant ajouté devient une colonne du tableau Configurations, grisée sur les machines qui ne l'ont pas." },
    ],
  },
  {
    id: "2026-12-v694",
    date: "2026-12-04",
    title: "V694 : Passeport ORC, désignations de la RAI reprises et configuration machine « prévu / monté »",
    items: [
      { t: "Passeport ORC", d: "Dans la RAI, la désignation de chaque composant est reprise de la configuration machine ou des achats ; il reste possible de l'écrire à la main." },
      { t: "Passeport ORC", d: "Configuration machine : chaque élément se lit en trois mots, Référence de la gamme, Prévu pour la machine, Monté. La roue, l'injecteur et les bouchages indiquent s'ils sont déjà montés dans Turbines." },
      { t: "Passeport ORC", d: "Les colonnes de l'armoire supplémentaire passent à droite du tableau Configurations et disparaissent quand aucune machine n'en a. Un « Non » dans la fiche de lancement de fab les retire aussi d'un projet EPC." },
    ],
  },
  {
    id: "2026-12-v693",
    date: "2026-12-04",
    title: "V693 : Nouveautés, les notes de version reprennent",
    items: [
      { t: "Nouveautés", d: "Les nouveautés de la V573 à aujourd'hui sont de nouveau dans le journal et la fenêtre de connexion." },
    ],
  },
  // v692 : entrées V573 → V692 reprises du catalogue des versions (le script de version n'écrivait plus ici : fins de ligne Windows)
  {
    id: "2026-12-v692",
    date: "2026-12-04",
    title: "V692 : Lot P2 de l'audit : plus de code PIN, connexion, passeport et charge du planificateur",
    items: [
      { t: "Planificateur", d: "La charge atelier compte une tâche qui commence l'après-midi ou finit à midi pour une demi-journée." },
      { t: "Passeport ORC", d: "L'étape Appro / Achats n'est plus « terminée » tant qu'une commande est en retard." },
    ],
  },
  {
    id: "2026-12-v691",
    date: "2026-12-04",
    title: "V691 : Sécurité et lisibilité, le lot P1 de l'audit",
    items: [
      { t: "Sécurité", d: "Les bibliothèques Excel, cartes, 3D et PowerPoint sont servies par le site, plus par des serveurs extérieurs. La lecture des Excel importés passe à une version sans faille connue. Une photo de machine ne se supprime plus que par son auteur ou un admin." },
    ],
  },
  {
    id: "2026-12-v690",
    date: "2026-12-04",
    title: "V690 : Achats / Appro, la synchronisation Odoo ne bute plus sur la limite d'index de Firestore",
    items: [
      { t: "Achats / Appro", d: "La synchronisation Odoo peut de nouveau enregistrer les commandes (PO) : le document des achats dépassait une limite technique de Firestore." },
    ],
  },
  {
    id: "2026-12-v689",
    date: "2026-12-04",
    title: "V689 : Planificateur, les Couloirs à la demi-journée",
    items: [
      { t: "Planificateur", d: "Dans les Couloirs, une tâche qui commence l'après-midi ou finit à midi s'affiche sur la demi-journée. On la glisse et on change sa durée par demi-journée." },
    ],
  },
  {
    id: "2026-12-v688",
    date: "2026-12-04",
    title: "V688 : Passeport ORC, l'avancement des achats dans l'étape Appro / Achats",
    items: [
      { t: "Passeport ORC", d: "L'étape Appro / Achats montre où en sont les achats de la machine : une barre de toutes les lignes (livré, en attente, commandé, à commander), les gros composants de la configuration machine avec leur date de livraison, puis une barre par famille. Les commandes (PO) sont repliées en bas." },
    ],
  },
  {
    id: "2026-12-v687",
    date: "2026-12-04",
    title: "V687 : Planificateur, les tâches se comptent à la demi-journée",
    items: [
      { t: "Planificateur", d: "Les durées et les décalages se saisissent par demi-journée (0,5 ; 1,5 j…). Une tâche peut commencer l'après-midi : case « Commence l'après-midi » sur la tâche, et la tâche qui suit une fin à midi démarre l'après-midi d'elle-même." },
    ],
  },
  {
    id: "2026-12-v686",
    date: "2026-12-04",
    title: "V686 : Menu, les sous-pages de la page ouverte se replient",
    items: [
      { t: "Menu", d: "Les sous-pages de la page ouverte se replient d'un clic sur la flèche à droite de son nom, dans le menu de gauche. Le choix est gardé sur ce poste." },
    ],
  },
  {
    id: "2026-12-v685",
    date: "2026-12-04",
    title: "V685 : Passeport ORC, la RAI directement dans son étape",
    items: [
      { t: "Passeport ORC", d: "La RAI s'affiche directement dans son étape du passeport, comme la fiche de lancement de fab : plus de fenêtre à ouvrir." },
    ],
  },
  {
    id: "2026-12-v684",
    date: "2026-12-04",
    title: "V684 : Passeport ORC, la RAI en tuiles comme la fiche de lancement de fab",
    items: [
      { t: "Passeport ORC", d: "La RAI s'ouvre sur six tuiles (composants, documentation, dossier qualité, inspection visuelle, plan d'action, signatures) qui se remplissent au fil des contrôles. Un clic ouvre le détail, avec « Tout OK » pour aller vite." },
    ],
  },
  {
    id: "2026-12-v683",
    date: "2026-12-04",
    title: "V683 : Planificateur, les noms des tâches se changent",
    items: [
      { t: "Planificateur", d: "Toutes les tâches, étapes de base comprises, se renomment d'un clic sur leur nom. Un nom vidé reprend le nom d'origine." },
    ],
  },
  {
    id: "2026-12-v682",
    date: "2026-12-04",
    title: "V682 : Passeport ORC : le panneau de gauche des étapes se réduit",
    items: [
      { t: "Passeport ORC", d: "Panneau de gauche des étapes réductible à une ligne (pictogramme, titre, état), choix mémorisé sur le poste." },
    ],
  },
  {
    id: "2026-12-v681",
    date: "2026-12-04",
    title: "V681 : Passeport ORC : les tuiles de la fiche de lancement de fab directement dans l'étape",
    items: [
      { t: "Passeport ORC", d: "Tuiles et lignes à valider de la fiche de lancement de fab directement dans l'étape du passeport ; les rubriques du dossier et les signatures restent en dessous." },
    ],
  },
  {
    id: "2026-12-v680",
    date: "2026-12-04",
    title: "V680 : Turbines : la demande SAV dit de quoi on a besoin (turbines, roue, injecteur)",
    items: [
      { t: "Turbines", d: "Coches Turbines / Roue / Injecteur dans la demande de turbines SAV ; besoins, compteurs et remplissage automatique ne comptent que les pièces demandées." },
    ],
  },
  {
    id: "2026-12-v679",
    date: "2026-12-04",
    title: "V679 : Turbines : les projets SAV (SAV468, suite du PJ468) se choisissent comme les PJ",
    items: [
      { t: "Turbines", d: "Projets SAV (SAV468 = suite du PJ468) dans la demande de turbines SAV et dans « Affaire / client » ; une turbine affectée à SAV468 revient à la demande SAV468." },
    ],
  },
  {
    id: "2026-12-v678",
    date: "2026-12-03",
    title: "V678 : Passeport ORC : fiche de lancement de fab en tuiles, une ligne = un « Valider »",
    items: [
      { t: "Passeport ORC", d: "Fiche de lancement de fab en tuiles : lignes lues dans la configuration machine, un « Valider » par ligne, blocages (à définir, monté ≠ nécessaire, pièce en retard), « Revalider » si la valeur change." },
      { t: "Passeport ORC", d: "Lignes ajoutées ou retirées ; état des lieux des caisses atelier (Production ORC) ; « Lancer en production » quand tout est validé." },
    ],
  },
  {
    id: "2026-12-v677",
    date: "2026-12-03",
    title: "V677 : Passeport ORC : Design et configuration machine réunis, fiche de lancement de fab reliée",
    items: [
      { t: "Passeport ORC", d: "Design fusionné dans la configuration machine ; fiche de lancement de fab qui reprend la configuration et le même projet ; N/A ; achats saisissables à la main." },
      { t: "Passeport ORC", d: "Étape 06 au vert selon la fiche ; Fabrication sans composants ; Tests réduit avec retour sur la checklist de debug et le PV de FAT." },
    ],
  },
  {
    id: "2026-12-v676",
    date: "2026-12-03",
    title: "V676 : Passeport ORC : pompes cycle proposées, fiche de lancement de fab allégée",
    items: [
      { t: "Passeport ORC", d: "Pompes cycle proposées par gamme (récapitulatif BE003-DC004 repris dans les Réglages, sans les prix)." },
      { t: "Passeport ORC", d: "Fiche de lancement de fab : équipe et ressources retirées, tuiles qui ouvrent leur rubrique, tampon « Validé » posé sur la rubrique." },
    ],
  },
  {
    id: "2026-12-v675",
    date: "2026-12-03",
    title: "V675 : Fenêtres plus grandes, sans défilement horizontal",
    items: [
      { t: "Tests", d: "Checklists de debug et de tests : colonnes en largeur fixe, libellés à la ligne, défilement vertical seulement." },
      { t: "Turbines", d: "Fenêtres agrandies (1100 à 1400 px), sans défilement horizontal." },
    ],
  },
  {
    id: "2026-12-v674",
    date: "2026-12-03",
    title: "V674 : Finance : liste des jalons d'un mois plus grande, sans défilement horizontal",
    items: [
      { t: "Finance", d: "Fenêtre des jalons : 1280 px, libellés à la ligne, défilement vertical seulement.", admin: true },
    ],
  },
  {
    id: "2026-12-v673",
    date: "2026-12-03",
    title: "V673 : Passeport ORC : page d'accueil",
    items: [
      { t: "Passeport ORC", d: "Accueil animé (PassportHome.js, calculs passportHome.js) : recherche, à la une, 4 chiffres, à traiter, récents, conformité, parc par étape." },
    ],
  },
  {
    id: "2026-12-v672",
    date: "2026-12-03",
    title: "V672 : Passeport ORC : étapes clôturées, fiche de lancement de fab validée par rubrique, RAI (désignation et S/N, photos rangées par S/N)",
    items: [
      { t: "Passeport ORC", d: "Étapes clôturées mais modifiables (P.closed) ; sous-domaine tout OK au vert ; animations OK / NOK et à l'enregistrement." },
      { t: "Fiche de lancement de fab", d: "Fermer / Valider par fenêtre (L.valid), équipe et ressources, révision + lien réseau." },
      { t: "RAI", d: "Désignation et S/N séparés (row.nm), composants ajoutés / retirés (compAdd / compOff), photos rangées par S/N (OCR) ou par recherche ; import refusé proprement si le site a été mis à jour." },
    ],
  },
  {
    id: "2026-12-v671",
    date: "2026-12-03",
    title: "V671 : Passeport ORC : roue, injecteur et bouchages réglés sur place ; retour au passeport",
    items: [
      { t: "Passeport ORC", d: "Roue, injecteur, bouchages réglés sur place (prévu de Turbines + fiche de lancement de fab lancée)." },
      { t: "Passeport ORC", d: "Bouton « Retour au passeport » après l'ouverture de Turbines (navBack.js)." },
    ],
  },
  {
    id: "2026-12-v670",
    date: "2026-12-03",
    title: "V670 : KPI : Capacité de l'atelier (CA, charge, leviers) ; configuration « 2 × 20 kW »",
    items: [
      { t: "KPI", d: "Sous-page Capacité : simulateur de capacité de l'atelier (artefact intégré, maquette B)." },
      { t: "Turbines", d: "Configuration « 2 × 40 kW » renommée « 2 × 20 kW »." },
    ],
  },
  {
    id: "2026-12-v669",
    date: "2026-12-03",
    title: "V669 : Turbines : configurations des anciens projets reprises du tableau ; pages à pleine hauteur",
    items: [
      { t: "Turbines", d: "Configurations des anciens projets reprises du Tableau configuration machines (CSV, oui / non)." },
      { t: "Besoins turbines", d: "Pages à pleine hauteur (useFitHeight)." },
    ],
  },
  {
    id: "2026-12-v668",
    date: "2026-12-03",
    title: "V668 : Fiche projet : les pénalités dans la carte Finance",
    items: [
      { t: "Fiche projet", d: "Pénalités lues dans la carte Finance." },
    ],
  },
  {
    id: "2026-12-v667",
    date: "2026-12-03",
    title: "V667 : Turbines : unique source de la roue, de l'injecteur et des bouchages",
    items: [
      { t: "Turbines", d: "Configuration turbine réglée seulement dans Turbines, lue partout ailleurs." },
    ],
  },
  {
    id: "2026-12-v666",
    date: "2026-12-03",
    title: "V666 : Passeport : turbines des PJ expédiés et clos, injecteur des mails",
    items: [
      { t: "Passeport ORC", d: "Turbines des PJ expédiés et clos dans le passeport." },
    ],
  },
  {
    id: "2026-12-v665",
    date: "2026-12-03",
    title: "V665 : Turbines : attributions des mails à valider, bouchages selon l'injecteur",
    items: [
      { t: "Turbines", d: "Attributions des turbines relevées dans les mails, validées par oui / non." },
      { t: "Passeport ORC", d: "Bouchages selon les ouvertures de l'injecteur ; cadran Turbine unique." },
    ],
  },
  {
    id: "2026-12-v664",
    date: "2026-12-03",
    title: "V664 : RAI : import avec les photos du dossier, lecture plus souple",
    items: [
      { t: "Passeport ORC", d: "Import d'un RAI avec les photos de son dossier, rattachées aux points." },
    ],
  },
  {
    id: "2026-12-v663",
    date: "2026-12-03",
    title: "V663 : RAI : import d'un rapport d'acceptation interne au format Excel",
    items: [
      { t: "Passeport ORC", d: "Import d'un RAI Excel dans la RAI du passeport, avec aperçu et photos." },
    ],
  },
  {
    id: "2026-12-v662",
    date: "2026-12-03",
    title: "V662 : Configuration turbine partagée (passeport, fiche projet, Besoins turbines), projets installés, moins de défilements",
    items: [
      { t: "Passeport ORC", d: "Bouchages en − / + sur place ; configuration turbine commune avec la fiche projet et les Besoins turbines." },
      { t: "Turbines", d: "« Projets installés » dans Besoins turbines." },
      { t: "Configurations du Parc Machines", d: "Moins de défilements inutiles (hauteur des zones qui défilent)." },
    ],
  },
  {
    id: "2026-12-v661",
    date: "2026-12-03",
    title: "V661 : Calendrier et Gantt : défilement libre, « Production » seulement, PJ repliables",
    items: [
      { t: "Calendrier", d: "Défilement libre (30 semaines, 66 semaines, 22 mois), glisser à la souris, « Production » au lieu de montage méca / élec." },
      { t: "Gantt", d: "Glisser à la souris, « Tout replier / Tout déplier », noms des tâches en italique sous la barre de chaque PJ." },
    ],
  },
  {
    id: "2026-12-v660",
    date: "2026-12-03",
    title: "V660 : Calendrier et Gantt : jours, semaines, mois, noms des tâches en entier",
    items: [
      { t: "Calendrier", d: "Jours, semaines, mois ; tâches du planificateur en toutes lettres (maquette v662)." },
      { t: "Gantt", d: "Jours, semaines, mois ; une ligne par tâche sous chaque PJ (maquette v662)." },
    ],
  },
  {
    id: "2026-12-v659",
    date: "2026-12-03",
    title: "V659 : Production turbines : projets propres à la production turbines",
    items: [
      { t: "Production turbines", d: "Projets prod turbines (retour de Jérémie)." },
    ],
  },
  {
    id: "2026-12-v658",
    date: "2026-12-02",
    title: "V658 : Planificateur : codes et couleurs des opérations",
    items: [
      { t: "Planificateur", d: "Réglage des codes et couleurs des opérations (Calendrier de production, Gantt)." },
    ],
  },
  {
    id: "2026-12-v657",
    date: "2026-12-02",
    title: "V657 : Calendrier de production et Gantt de production",
    items: [
      { t: "Calendrier", d: "Calendrier de production en blocs (opérations du planificateur à la suite, codes et couleurs)." },
      { t: "Gantt", d: "Gantt de production en jours, semaines, mois ou trimestre." },
    ],
  },
  {
    id: "2026-12-v656",
    date: "2026-12-02",
    title: "V656 : Calendrier : Agenda et Mois retirés",
    items: [
      { t: "Calendrier", d: "Vues Agenda et Mois retirées ; la Grille remplace le mois au téléphone." },
    ],
  },
  {
    id: "2026-12-v655",
    date: "2026-12-02",
    title: "V655 : Calendrier : Grille et Frise par machine",
    items: [
      { t: "Calendrier", d: "Vues Grille et Frise par machine : tâches du planificateur, jalons clés, avancement dans le temps." },
    ],
  },
  {
    id: "2026-12-v654",
    date: "2026-12-02",
    title: "V654 : Production turbines : retour de Jérémie fusionné",
    items: [
      { t: "Production turbines", d: "Retour du kit de Jérémie fusionné avec les changements du site (aucun perdu)." },
    ],
  },
  {
    id: "2026-12-v653",
    date: "2026-12-02",
    title: "V653 : Animations : les 10 de la page Onboarding RH dans tout le Cockpit",
    items: [
      { t: "Cockpit", d: "10 animations de réussite (maquette v653) ; rien ne bouge si « réduire les animations »." },
    ],
  },
  {
    id: "2026-12-v652",
    date: "2026-12-02",
    title: "V652 : Onboarding RH : l’organigramme ouvre la page de chacun",
    items: [
      { t: "Onboarding RH", d: "Organigramme relié aux parcours : un nom ouvre la page de la personne (parcours ou carte d’équipe).", admin: true },
    ],
  },
  {
    id: "2026-12-v651",
    date: "2026-12-02",
    title: "V651 : Onboarding RH : organigramme fidèle à la maquette, suppression rapide",
    items: [
      { t: "Onboarding RH", d: "Organigramme identique à la maquette 1 ; suppression rapide (un clic, Annuler, sélection) ; Réglages en pleine largeur.", admin: true },
    ],
  },
  {
    id: "2026-12-v650",
    date: "2026-12-02",
    title: "V650 : Onboarding RH : organigramme « Arbre par pôles »",
    items: [
      { t: "Onboarding RH", d: "Organigramme « Arbre par pôles » (maquette n° 1) ; colonne Pôle dans l’annuaire.", admin: true },
    ],
  },
  {
    id: "2026-12-v649",
    date: "2026-12-02",
    title: "V649 : Onboarding RH : import de l’équipe fiable, doublons",
    items: [
      { t: "Onboarding RH", d: "Import de l’équipe fiable (service = BU), suppression des doublons, vider l’équipe.", admin: true },
    ],
  },
  {
    id: "2026-12-v648",
    date: "2026-12-02",
    title: "V648 : Organigramme en arbre ; test mis en avant dans la Liste",
    items: [
      { t: "Onboarding RH", d: "Organigramme en arbre (cartes, liens, effectif, repli, « Voir les pôles »).", admin: true },
      { t: "Liste", d: "Test mis en avant au choix parmi les tests du planificateur." },
    ],
  },
  {
    id: "2026-12-v647",
    date: "2026-12-02",
    title: "V647 : Planificateur : toutes les tâches sont publiées (Gantt et Calendrier)",
    items: [
      { t: "Planificateur", d: "Tâches ajoutées publiées et dessinées dans le Gantt et le Calendrier ; une tâche déplacée est un changement à publier." },
    ],
  },
  {
    id: "2026-12-v646",
    date: "2026-12-02",
    title: "V646 : Tests : jours précis par testeur et invitations ; organigramme de la BU",
    items: [
      { t: "Tests", d: "Jours précis par testeur (séquencer un test), une invitation Google par suite de jours, « Choisir mes jours » pour le testeur." },
      { t: "Onboarding RH", d: "Organigramme de la BU construit depuis l’annuaire.", admin: true },
    ],
  },
  {
    id: "2026-12-v645",
    date: "2026-12-02",
    title: "V645 : Onboarding RH : nouvelle page du responsable RH intégrée",
    items: [
      { t: "Onboarding RH", d: "Retour du kit du responsable RH intégré (parcours par étapes, vues manager / ressource, annuaire, rapport d’étonnement).", admin: true },
    ],
  },
  {
    id: "2026-12-v644",
    date: "2026-12-01",
    title: "V644 : Passeport ORC : catégories et réponses de la configuration machine réglables",
    items: [
      { t: "Passeport ORC", d: "Catégories, éléments et réponses de la configuration machine réglables dans les Réglages du passeport." },
    ],
  },
  {
    id: "2026-12-v643",
    date: "2026-12-01",
    title: "V643 : Passeport ORC : la configuration écrit dans la fiche de lancement de fab ; armoire supplémentaire",
    items: [
      { t: "Passeport ORC", d: "Configuration et fiche de lancement de fab synchronisées ; infos électriques de l’armoire supplémentaire (EPC)." },
    ],
  },
  {
    id: "2026-12-v642",
    date: "2026-12-01",
    title: "V642 : Passeport ORC : parc par tranches, toutes les colonnes, machines liées ; S/N et états dans Projets",
    items: [
      { t: "Passeport ORC", d: "Toutes les colonnes, en cours par défaut, expédiées par tranches de 100 PJ ; machines liées (même configuration)." },
      { t: "Projets", d: "S/N et états dans Projets." },
    ],
  },
  {
    id: "2026-12-v641",
    date: "2026-12-01",
    title: "V641 : Passeport ORC : Configurations du Parc Machines reprend tout le passeport",
    items: [
      { t: "Passeport ORC", d: "Infos Turbines, SAV et Achats dans la configuration machine et le tableau du parc ; multi-ORC réparé ; mitraillettes Oui / Non." },
    ],
  },
  {
    id: "2026-12-v640",
    date: "2026-12-01",
    title: "V640 : Passeport ORC : Configurations famille par famille, relevé des temps",
    items: [
      { t: "Passeport ORC", d: "Une famille à la fois, export complet, relevé des temps (propriétaire), colonne figée sous le menu." },
    ],
  },
  {
    id: "2026-12-v639",
    date: "2026-12-01",
    title: "V639 : Passeport ORC : Configurations fluide avec tous les projets",
    items: [
      { t: "Passeport ORC", d: "Lignes visibles seulement et recalcul machine par machine : plus de gel avec tous les projets." },
    ],
  },
  {
    id: "2026-12-v638",
    date: "2026-12-01",
    title: "V638 : Passeport ORC : configuration appliquée à plusieurs machines du même projet",
    items: [
      { t: "Passeport ORC", d: "« Appliquer aussi à » : un choix de configuration sur plusieurs machines du même projet, un seul « Annuler »." },
    ],
  },
  {
    id: "2026-12-v637",
    date: "2026-12-01",
    title: "V637 : Onboarding RH (page et kit) ; Configurations aux en-têtes figés",
    items: [
      { t: "Onboarding RH", d: "Page Onboarding RH (arrivées, parcours, réglages) et kit pour le Claude du responsable RH.", admin: true },
      { t: "Passeport ORC", d: "Configurations : en-têtes et colonne Machine figés au défilement." },
    ],
  },
  {
    id: "2026-12-v636",
    date: "2026-12-01",
    title: "V636 : Passeport ORC : Configurations s’affiche tout de suite ; copie bêta sans photos",
    items: [
      { t: "Passeport ORC", d: "Affichage progressif de Configurations (lignes par paquets, chacune mémorisée)." },
      { t: "Version bêta", d: "Copie production → bêta sans les photos (livret, étapes des machines, Production ORC)." },
    ],
  },
  {
    id: "2026-12-v635",
    date: "2026-12-01",
    title: "V635 : Passeport ORC : Configurations ne se fige plus",
    items: [
      { t: "Passeport ORC", d: "Configurations fluide avec tous les projets (tableau calculé une fois, bulle sans redessin)." },
    ],
  },
  {
    id: "2026-12-v634",
    date: "2026-12-01",
    title: "V634 : Passeport ORC : tous les projets dans Configurations",
    items: [
      { t: "Passeport ORC", d: "Tous les projets (parc SAV et tableau de configuration compris), en-têtes lisibles, électrique et logiciel sans « Installé »." },
    ],
  },
  {
    id: "2026-12-v633",
    date: "2026-12-01",
    title: "V633 : Passeport ORC : colonnes en couleur et configuration en tuiles",
    items: [
      { t: "Passeport ORC", d: "Configurations : couleur par famille, cases régulières, tous les PJ triés ; passeport : tuiles Réf. / Installé." },
    ],
  },
  {
    id: "2026-12-v632",
    date: "2026-12-01",
    title: "V632 : Passeport ORC : toutes les cases de la configuration se règlent",
    items: [
      { t: "Passeport ORC", d: "Toutes les cases réglables (roues, injecteurs, bouchages, pompes, vannes), en-têtes en diagonale, icônes de famille, passeport sur deux lignes." },
    ],
  },
  {
    id: "2026-12-v631",
    date: "2026-12-01",
    title: "V631 : Passeport ORC : configuration installée et nécessaire",
    items: [
      { t: "Passeport ORC", d: "Configuration installée et nécessaire : grille de pastilles, familles repliables, fiche de contrôle dans le passeport." },
    ],
  },
  {
    id: "2026-12-v630",
    date: "2026-12-01",
    title: "V630 : Production ORC : caisses atelier dans l'ordre de l'ordo",
    items: [
      { t: "Production ORC", d: "Caisses de l'ordo : prêtes à J-14, priorité modifiable, suppression, appros longs (Achats / Appro), nouveau logo." },
    ],
  },
  {
    id: "2026-12-v629",
    date: "2026-12-01",
    title: "V629 : Production ORC : les réglages dans leur sous-page",
    items: [
      { t: "Production ORC", d: "Sous-page « Réglages » (propriétaire) pour l'accès, les correcteurs et l'import des données." },
    ],
  },
  {
    id: "2026-12-v628",
    date: "2026-12-01",
    title: "V628 : Production ORC : sous-pages comme les autres pages",
    items: [
      { t: "Production ORC", d: "Sous-pages dans l'en-tête (sélecteur des autres pages) et dans le menu de gauche ; plus de bouton « Menu »." },
    ],
  },
  {
    id: "2026-11-v627",
    date: "2026-11-30",
    title: "V627 : Production ORC : l'import des étapes des gammes est accepté par la base",
    items: [
      { t: "Production ORC", d: "Étapes des gammes enregistrées en texte quand elles contiennent des tableaux imbriqués (refusés par Firestore)." },
    ],
  },
  {
    id: "2026-11-v626",
    date: "2026-11-30",
    title: "V626 : Production ORC : mise en service des données en trois étapes",
    items: [
      { t: "Production ORC", d: "Réglages de la page : import des données en trois étapes guidées, avec le fichier attendu et l'état de chacune." },
    ],
  },
  {
    id: "2026-11-v625",
    date: "2026-11-30",
    title: "V625 : RAI : S/N doublés pour les 180 et lecture du S/N à la caméra",
    items: [
      { t: "RAI", d: "S/N doublés selon la gamme (180 LT : turbines ; 180 MT : turbines, pompe cycle, drives) ; lecture du S/N à la caméra." },
    ],
  },
  {
    id: "2026-11-v624",
    date: "2026-11-30",
    title: "V624 : Production ORC : la disposition de la Checklist Montage",
    items: [
      { t: "Production ORC", d: "Disposition de l'app d'origine (menu « Menu », accueil, sélection de gamme, boutons de l'étape, 3D à gauche) aux couleurs du Cockpit." },
    ],
  },
  {
    id: "2026-11-v623",
    date: "2026-11-30",
    title: "V623 : Passeport ORC : page « Configuration machine » par familles",
    items: [
      { t: "Passeport ORC", d: "Page « Configuration machine » dans le passeport de chaque PJ, par familles, modifiable sur place." },
    ],
  },
  {
    id: "2026-11-v622",
    date: "2026-11-30",
    title: "V622 : Passeport ORC : « Autre valeur » pour la fréquence et la tension",
    items: [
      { t: "Passeport ORC", d: "Fréquence et tension : « Autre valeur » pour une plage ; reference.json de Production ORC régénéré par script." },
    ],
  },
  {
    id: "2026-11-v621",
    date: "2026-11-30",
    title: "V621 : Passeport ORC : import du tableau de configuration plus juste",
    items: [
      { t: "Passeport ORC", d: "Import du Tableau configuration machines : « TBC with PM » ignoré, Schaffner « -------- » / « N/A » = Aucun." },
    ],
  },
  {
    id: "2026-11-v620",
    date: "2026-11-30",
    title: "V620 : Passeport ORC › Configurations : la configuration machine par familles",
    items: [
      { t: "Passeport ORC", d: "Configurations : volute, jacket water, connecteurs, électronique de puissance, Schaffner, flexible, aérotherme, pompe de lub, mitraillettes par familles, saisie sur place et référence par gamme." },
    ],
  },
  {
    id: "2026-11-v619",
    date: "2026-11-30",
    title: "V619 : Passeport ORC : roues et injecteurs tirés de Production turbines",
    items: [
      { t: "Passeport ORC", d: "Roue et injecteur choisis parmi le stock de Production turbines (gamme du PJ), plus de liste écrite à la main ni de saisie libre." },
    ],
  },
  {
    id: "2026-11-v618",
    date: "2026-11-30",
    title: "V618 : SAV / MES : l'onglet Compétences pour toute l'équipe SAV",
    items: [
      { t: "SAV / MES", d: "Compétences visible pour le rôle SAV / MES (même en Lecture) et réglable dans Accès par page." },
    ],
  },
  {
    id: "2026-11-v617",
    date: "2026-11-30",
    title: "V617 : Rapports PowerPoint sans message « Réparer »",
    items: [
      { t: "Fiches projet", d: "Rapports PowerPoint (CdP, CoTech) remis au format avant téléchargement : plus de message « Réparer » ; nom de fichier sans accent coupé." },
    ],
  },
  {
    id: "2026-11-v616",
    date: "2026-11-30",
    title: "V616 : Fiches projet, rapport, livrables produit et accès CoTech",
    items: [
      { t: "Fiches projet", d: "Brouillon du point de la semaine, voyants séparés par machine ; rapport : commentaires des voyants entiers, livrables produit, contact du chef de projet ; Livrables : recherche du projet ; CoTech dans Accès par page." },
    ],
  },
  {
    id: "2026-11-v615",
    date: "2026-11-30",
    title: "V615 : Passeport ORC : un seul défilement sur les écrans à 150 %",
    items: [
      { t: "Passeport ORC", d: "Hauteur du livre adaptée aux petits écrans (minimum 280 px au lieu de 460) : plus de double défilement à 150 %." },
    ],
  },
  {
    id: "2026-11-v614",
    date: "2026-11-30",
    title: "V614 : Synthèse du lundi des chefs de projet, par mail à 10 h",
    items: [
      { t: "Manager", d: "Synthèse du lundi des chefs de projet : mail du lundi 10 h (fonction serveur syntheseCdpLundi), réglage et test dans Manager › Personnes et accès." },
    ],
  },
  {
    id: "2026-11-v613",
    date: "2026-11-30",
    title: "V613 : Retards : le retard du départ affiché quand on déclare un retard",
    items: [
      { t: "Retards", d: "Déclarer un retard : retard du départ vs initial, déjà déclaré, reste à expliquer, bouton « Mettre N j » ; Livrables produit : bande de couleur seule." },
    ],
  },
  {
    id: "2026-11-v612",
    date: "2026-11-30",
    title: "V612 : Livrables produit : une couleur par projet",
    items: [
      { t: "Livrables produit", d: "Une couleur par projet (bande et fond de la case Projet), palette catégorielle du site." },
    ],
  },
  {
    id: "2026-11-v611",
    date: "2026-11-30",
    title: "V611 : Finance : une colonne par information dans le tableau des jalons",
    items: [
      { t: "Finance", d: "Jalons : une colonne par information, titres de groupe et filets (Facture, Délai, Encaissement, Où on en est), ligne survolée surlignée.", admin: true },
    ],
  },
  {
    id: "2026-11-v610",
    date: "2026-11-27",
    title: "V610 : Finance : le graphique de Cash par mois se réduit",
    items: [
      { t: "Finance", d: "Cash par mois : bouton « Réduire le graphique » / « Afficher le graphique », mémorisé sur le poste.", admin: true },
    ],
  },
  {
    id: "2026-11-v609",
    date: "2026-11-27",
    title: "V609 : Finance : retards en rouge dans Cash par mois, un paiement ne touche plus qu'un jalon",
    items: [
      { t: "Finance", d: "Cash par mois : retards en rouge, ligne « dont en retard », ouverture sur le mois en cours ; identifiants des jalons réparés, une action « payé » ne touche qu'un jalon.", admin: true },
    ],
  },
  {
    id: "2026-11-v608",
    date: "2026-11-27",
    title: "V608 : Finance : l'initial de Cash par mois suit la même règle que l'export Excel",
    items: [
      { t: "Finance", d: "Initial de Cash par mois, de la courbe de l'année et du chiffre « Encaissé » aligné sur l'export Excel (à défaut, date prévue) ; montant reçu pour les jalons payés.", admin: true },
    ],
  },
  {
    id: "2026-11-v607",
    date: "2026-11-27",
    title: "V607 : Finance : statut changé sur place, délais de paiement, cash par mois avec totaux",
    items: [
      { t: "Finance", d: "Tableau complet repensé : Vue d'ensemble, menu de statut sur place, colonne Échéance, délai de paiement par client, balance âgée, Cash par mois avec totaux, fiche du jalon au centre.", admin: true },
    ],
  },
  {
    id: "2026-11-v606",
    date: "2026-11-27",
    title: "V606 : Finance : toute la page défile, plus seulement le tableau des jalons",
    items: [
      { t: "Finance", d: "Défilement de toute la page au lieu du seul tableau des jalons.", admin: true },
    ],
  },
  {
    id: "2026-11-v605",
    date: "2026-11-27",
    title: "V605 : Finance : le tableau complet devient une page du site",
    items: [
      { t: "Finance", d: "Tableau complet en page du site (CashBoard) : 4 onglets, saisie dans les cellules, À traiter, export Excel ; ancien tableau accessible pendant la transition.", admin: true },
    ],
  },
  {
    id: "2026-11-v604",
    date: "2026-11-27",
    title: "V604 : Gantt de l'année : épuré, aux couleurs du calendrier",
    items: [
      { t: "Gantt", d: "Vue de l'année épurée : couleurs du calendrier, barres de 12 px, départ écrit sur le fil, sans charge ni décompte." },
    ],
  },
  {
    id: "2026-11-v603",
    date: "2026-11-27",
    title: "V603 : Accueil : la gestion des accueils par rôle passe dans Réglages",
    items: [
      { t: "Réglages", d: "Onglet Accueils par rôle (ex-barre de l'accueil « Voir l'accueil de… / Gérer les accueils »)." },
    ],
  },
  {
    id: "2026-11-v602",
    date: "2026-11-27",
    title: "V602 : Gantt : l'année en un coup d'œil, à présenter et à exporter en PDF",
    items: [
      { t: "Gantt", d: "Vue de l'année (fil arrivée → tests → départ, gamme, pays, charge par mois), export PDF, mode sans noms de clients." },
    ],
  },
  {
    id: "2026-11-v601",
    date: "2026-11-27",
    title: "V601 : Tableaux à pleine hauteur, plus de barre de défilement inutile",
    items: [
      { t: "Liste", d: "Tableaux à pleine hauteur ; plus de barre de défilement de page inutile." },
    ],
  },
  {
    id: "2026-11-v600",
    date: "2026-11-27",
    title: "V600 : Liste : tri par arrivée, dates passées en tête",
    items: [
      { t: "Liste", d: "Tri par arrivée : dates passées en tête." },
    ],
  },
  {
    id: "2026-11-v599",
    date: "2026-11-26",
    title: "V599 : CoTech : un PowerPoint pensé pour décider",
    items: [
      { t: "CoTech", d: "PowerPoint direction B (question au centre) : garde, déroulé en frise, actions par urgence, note de décision par sujet ; niveau des impacts." },
    ],
  },
  {
    id: "2026-11-v598",
    date: "2026-11-26",
    title: "V598 : Copie vers la bêta : CoTech et Production ORC",
    items: [
      { t: "Réglages", d: "Copie production → bêta : CoTech, livrables, retours, Production ORC (documents et collections orc_*)." },
    ],
  },
  {
    id: "2026-11-v597",
    date: "2026-11-26",
    title: "V597 : CoTech : tri sur tous les sujets ; Passeport ORC filtré par CdP ORC et gamme",
    items: [
      { t: "CoTech", d: "Tri sur tous les sujets (sans regroupement par séance)." },
      { t: "Passeport ORC", d: "Filtres CdP ORC et gamme (Passeport, Configurations) ; colonne CdP ORC filtrable dans S/N et états." },
    ],
  },
  {
    id: "2026-11-v596",
    date: "2026-11-26",
    title: "V596 : Émojis des titres choisis",
    items: [
      { t: "Interface", d: "Émojis des titres de page selon le choix de Gabriel (maquette V595)." },
    ],
  },
  {
    id: "2026-11-v595",
    date: "2026-11-26",
    title: "V595 : CoTech : slide avant la décision ; tri au clic sur les colonnes",
    items: [
      { t: "CoTech", d: "Validation = À présenter (décision en séance, slide support) ; bouton Slide dans À valider ; vue Liste ; tri des sujets et des actions." },
      { t: "Interface", d: "Tri au clic sur les colonnes de tous les tableaux filtrables, y compris Achats, Production turbines et Production ORC." },
    ],
  },
  {
    id: "2026-11-v594",
    date: "2026-11-26",
    title: "V594 : Filtres de colonne dans Achats, Production turbines et Production ORC",
    items: [
      { t: "Achats / Appro", d: "Filtres de colonne : PO (fournisseur, statut, projet, source), lignes par machine, transports, articles." },
      { t: "Production turbines", d: "Filtres étape, projet, type au-dessus de chaque tableau." },
      { t: "Production ORC", d: "Filtres de colonne : à l'atelier, composants manquants, stock." },
    ],
  },
  {
    id: "2026-11-v593",
    date: "2026-11-26",
    title: "V593 : Filtres de colonne sur les tableaux",
    items: [
      { t: "Interface", d: "Filtres de colonne (ColFilter) sur SAV / MES (tickets, interventions, parc), Livrables produit, Modifications, Passeport ORC (S/N et états), Cash in prévu et tableaux du Manager (charge par PJ, initial vs révisé)." },
    ],
  },
  {
    id: "2026-11-v592",
    date: "2026-11-26",
    title: "V592 : Émojis discrets sur toutes les pages",
    items: [
      { t: "Interface", d: "Émojis de niveau A : titre de page, pastilles de statut, messages de réussite, états vides ; règle commune dans src/emoji.js." },
    ],
  },
  {
    id: "2026-11-v591",
    date: "2026-11-26",
    title: "V591 : CoTech : sujets par séance, fiche au format de la slide, PowerPoint",
    items: [
      { t: "CoTech", d: "Sujets par séance (ordre de passage, glisser, renvois tracés), fiche au format de la slide avec aperçu, PowerPoint d'une séance ou d'un sujet, filtres de colonne, actions sous chaque sujet, chiffres des actions, émojis des statuts." },
    ],
  },
  {
    id: "2026-11-v590",
    date: "2026-11-26",
    title: "V590 : Achats : projets des commandes Odoo lus correctement (PJ424)",
    items: [
      { t: "Achats / Appro", d: "Synchronisation Odoo : étiquettes de projet (champ Many2many x_project_ids) lues par leur nom, PJ0424 ramené à PJ424, plusieurs projets par commande." },
    ],
  },
  {
    id: "2026-11-v589",
    date: "2026-11-26",
    title: "V589 : SAV / MES : congés modifiables et changement de date d'une demande acceptée",
    items: [
      { t: "SAV / MES", d: "Correction : congés et jours non dispo retirés pour de bon ; demandes des CdP : intervention et dates réelles visibles, modification d'une demande en attente, demande d'une autre date après acceptation (acceptée ou refusée par le responsable SAV)." },
    ],
  },
  {
    id: "2026-11-v588",
    date: "2026-11-26",
    title: "V588 : Livrables produit : date de demande choisie et livrables à demander",
    items: [
      { t: "Livrables produit", d: "Date de demande choisie et corrigeable, livrables notés « à demander » (onglet dédié, deadline facultative jusqu'à la demande)." },
    ],
  },
  {
    id: "2026-11-v587",
    date: "2026-11-25",
    title: "V587 : Production ORC : checklist en deux colonnes et montage en cours dans l'en-tête",
    items: [
      { t: "Production ORC", d: "Checklist en deux colonnes quand la vue 3D est ouverte (3D à gauche qui reste visible), badge « En cours » du montage ouvert sur l'appareil dans l'en-tête." },
    ],
  },
  {
    id: "2026-11-v586",
    date: "2026-11-25",
    title: "V586 : Retrait de l'ancienne page Production atelier",
    items: [
      { t: "Production ORC", d: "Retrait de l'ancienne page Production atelier (V544), remplacée par Production ORC ; ses garde-fous restent en service." },
    ],
  },
  {
    id: "2026-11-v585",
    date: "2026-11-25",
    title: "V585 : Production ORC : kit pour le responsable production (lot 6)",
    items: [
      { t: "Production ORC", d: "Lot 6 : kit Production ORC (page et ses fichiers en un seul artifact, données fictives, aperçu), import strict multi-fichiers (contrôle par l'arbre du code, build et tests, retour arrière), consignes et marche à suivre." },
    ],
  },
  {
    id: "2026-11-v584",
    date: "2026-11-25",
    title: "V584 : Production ORC : atelier 3D en direct et écran TV (lot 5c)",
    items: [
      { t: "Production ORC", d: "Lot 5c : atelier 3D en direct (machines par zone et niveau de construction, andons, stock, fil d'activité), ouverture de la checklist et des photos depuis la scène, écran TV avec visite guidée." },
    ],
  },
  {
    id: "2026-11-v583",
    date: "2026-11-25",
    title: "V583 : Production ORC : vue 3D des étapes (lot 5b)",
    items: [
      { t: "Production ORC", d: "Lot 5b : vue 3D des étapes — fichiers OBJ en morceaux versionnés (montage et gamme), couleurs par type de fichier, pièce suivante en rouge, flèches du cycle ORC, règles du cycle Lub, gestes souris et tactiles, import des modèles et images intégrés à l'app d'origine." },
    ],
  },
  {
    id: "2026-11-v582",
    date: "2026-11-25",
    title: "V582 : Production ORC : QR code machine et lecture du n° de série (lot 5a)",
    items: [
      { t: "Production ORC", d: "Lot 5a : QR code machine (étiquette imprimée, lien direct ?s=), lecture du n° de série (code-barres / QR en direct, OCR local sur la tablette, photo, correction d'après l'historique du composant)." },
    ],
  },
  {
    id: "2026-11-v581",
    date: "2026-11-25",
    title: "V581 : Production ORC : cartographie de la chaîne de valeur (lot 4c)",
    items: [
      { t: "Production ORC", d: "Lot 4c : VSM — étapes en série et productions sous-traitées en parallèle, flux d'information, goulots, frise du lead time, indicateurs, analyse triée, valeurs enregistrées, export SVG." },
    ],
  },
  {
    id: "2026-11-v580",
    date: "2026-11-25",
    title: "V580 : Production ORC : planning de production, écran TV, compétences (lot 4b)",
    items: [
      { t: "Production ORC", d: "Lot 4b : planning de production (réservoir des tâches, glisser au pointeur, binômes, charge par jour, état lu dans la checklist), équipe et capacité, matrice de compétences, planification automatique avec annulation, écran TV, respect du planning dans le Pilotage." },
    ],
  },
  {
    id: "2026-11-v579",
    date: "2026-11-25",
    title: "V579 : Production ORC : tableau de bord et correction des temps (lot 4a)",
    items: [
      { t: "Production ORC", d: "Lot 4a : tableau de bord (Synthèse, Machines, Qualité, Temps, Flux et andon, Stock, Coûts), export CSV du mois, dates prévues et commentaires par machine, correction des temps (écarts, temps imposé, reprises, correction rapide), équipes et renforts pour les coûts." },
    ],
  },
  {
    id: "2026-11-v578",
    date: "2026-11-25",
    title: "V578 : Production ORC : caisses atelier (lot 3b)",
    items: [
      { t: "Production ORC", d: "Lot 3b : caisses atelier — rapprochement nomenclature ↔ stock (réf. ENOGIA, emplacement, réf. fournisseur, nom tolérant), liens confirmés, salve et toutes gammes, caisses physiques (PJ, lignes remplies), commandes et CSV." },
    ],
  },
  {
    id: "2026-11-v577",
    date: "2026-11-25",
    title: "V577 : Production ORC : stock, bacs QR et conditionnement (lot 3a)",
    items: [
      { t: "Production ORC", d: "Lot 3a : stock (3 vues, fiche article, bac au pavé, bac vide, commandes copiées ou marquées), étiquettes QR et scan, flux machine après checklist, ordre de conditionnement." },
    ],
  },
  {
    id: "2026-11-v576",
    date: "2026-11-25",
    title: "V576 : Production ORC : le terrain (lot 2)",
    items: [
      { t: "Production ORC", d: "Lot 2 : terrain porté de la Checklist Montage — requêtes NC / manque pièce (photos, notification), e-Andon (escalade), manquants composants (jours ouvrés, bloquants), remplacements, cloche, onglet Terrain." },
    ],
  },
  {
    id: "2026-11-v575",
    date: "2026-11-25",
    title: "V575 : Production ORC : le montage (lot 1)",
    items: [
      { t: "Production ORC", d: "Lot 1 : montage porté de la Checklist Montage — accueil (gamme, composants, suivi), checklist (actions, couples, Ohm obligatoires, champs, OP / VE, NC, photos, chrono, reprises NVA, tout vérifier, graissage), rapport." },
    ],
  },
  {
    id: "2026-11-v574",
    date: "2026-11-25",
    title: "V574 : Production ORC : socle de la page (lot 0)",
    items: [
      { t: "Production ORC", d: "Lot 0 : page Production ORC (ex-Production atelier), collections orc_* avec mêmes identifiants, accès et correcteurs des temps, import de la sauvegarde de la Checklist Montage avec aperçu." },
    ],
  },
  {
    id: "2026-11-v573",
    date: "2026-11-25",
    title: "V573 : Revue de code : point hebdo, signatures, pôles, CoTech",
    items: [
      { t: "Revue de code", d: "Tranche 2 (V497 → V542) : feux actuels et échéances (due / deadline) dans le point hebdo, mitigation exigée pour un Planning rouge, signatures de lancement par rôle et anciens rôles affichés, pôles RAI comparés sous leur nom actuel, droits CoTech dans les règles, accès « Livrables produit », openPop par référence, « + N autres » du calendrier.", admin: true },
    ],
  },
  {
    id: "2026-11-v572",
    date: "2026-11-25",
    title: "V572 : Pages : contrastes et affichage sur téléphone",
    items: [
      { t: "Fiches projet", d: "Les fiches projet, le point hebdo, la CoTech et les achats s'affichent sans déborder sur téléphone et tablette." },
    ],
  },
  {
    id: "2026-11-v571",
    date: "2026-11-25",
    title: "V571 : Sécurité : firebase-admin et firebase-functions mis à jour (fonctions serveur)",
    items: [
      { t: "Sécurité", d: "Les bibliothèques Firebase du serveur sont mises à jour." },
    ],
  },
  {
    id: "2026-11-v570",
    date: "2026-11-25",
    title: "V570 : Sécurité : nodemailer mis à jour (fonctions serveur)",
    items: [
      { t: "Sécurité", d: "La bibliothèque d'envoi des mails du serveur est mise à jour." },
    ],
  },
  {
    id: "2026-11-v569",
    date: "2026-11-25",
    title: "V569 : Sécurité : fonctions serveur (Odoo, ClickUp)",
    items: [
      { t: "Achats / Appro", d: "La connexion Odoo (domaine, base, identifiant) ne se modifie plus que par le propriétaire." },
    ],
  },
  {
    id: "2026-11-v568",
    date: "2026-11-25",
    title: "V568 : Sécurité : règles Firestore durcies",
    items: [
      { t: "Sécurité", d: "Les documents partagés ne peuvent plus être vidés ni supprimés, et une signature ne se change que par son auteur." },
    ],
  },
  {
    id: "2026-11-v567",
    date: "2026-11-25",
    title: "V567 : Accueil : chacun garde la main sur le sien",
    items: [
      { t: "Accueil", d: "L'accueil prévu pour votre poste se modifie avec « Modifier l'accueil », parmi les widgets de votre poste. « Revenir à l'accueil du poste » le remet à tout moment." },
    ],
  },
  {
    id: "2026-11-v566",
    date: "2026-11-25",
    title: "V566 : Achats : le fournisseur des commandes Odoo remonte",
    items: [
      { t: "Achats / Appro", d: "Le fournisseur de chaque commande Odoo remonte avec la synchronisation." },
    ],
  },
  {
    id: "2026-11-v565",
    date: "2026-11-25",
    title: "V565 : Accueil : les widgets Cash in comptent pareil",
    items: [
      { t: "Accueil", d: "Les widgets Cash in donnent les mêmes chiffres : encaissé depuis janvier, paiements et factures en retard séparés, et la règle de calcul sous chaque widget." },
    ],
  },
  {
    id: "2026-11-v564",
    date: "2026-11-25",
    title: "V564 : Cloche : pastille toujours rouge",
    items: [
      { t: "Site", d: "La pastille de la cloche est toujours rouge, chiffre en blanc ; la cloche garde sa couleur." },
    ],
  },
  {
    id: "2026-11-v563",
    date: "2026-11-24",
    title: "V563 : Galerie : accueil vitrine",
    off: true, // rien pour les utilisateurs (galerie seulement)
    items: [],
  },
  {
    id: "2026-11-v562",
    date: "2026-11-24",
    title: "V562 : Accueil : rôles à jour et accueil personnel",
    items: [
      { t: "Accueil", d: "Chacun peut maintenant modifier son propre accueil (« Modifier l'accueil »), avec les widgets de son poste." },
      { t: "Accueil", d: "La liste des accueils par rôle suit Personnes et accès : rôles renommés sous leur nom, rôles supprimés absents." },
    ],
  },
  {
    id: "2026-11-v561",
    date: "2026-11-24",
    title: "V561 : Accueil : rôles créés (ex. Chef de projet EPC) ; icônes de l'application installée",
    items: [
      { t: "Accueil", d: "Les rôles créés dans Personnes et accès (par exemple Chef de projet EPC) ont leur accueil, réglable à part dans « Gérer les accueils par rôle »." },
      { t: "Site", d: "L'application installée depuis Chrome reprend le logo actuel." },
    ],
  },
  {
    id: "2026-11-v560",
    date: "2026-11-24",
    title: "V560 : Carte des PJ : plus fine et au format de la carte",
    items: [
      { t: "Accueil", d: "La carte des PJ est plus légère (épingles, noms et routes plus fins) et le cadre suit le format de la carte : le monde entier tient sans bandes ni coupe." },
    ],
  },
  {
    id: "2026-11-v559",
    date: "2026-11-24",
    title: "V559 : Carte des PJ : carte dessinée dans le site, visite des continents",
    items: [
      { t: "Accueil", d: "La carte des PJ s'affiche toujours (plus rien à charger sur internet) : elle visite seule chaque continent et affiche les PJ à côté de leur pays." },
    ],
  },
  {
    id: "2026-11-v558",
    date: "2026-11-24",
    title: "V558 : Icône d'onglet : chiffre or royal",
    items: [
      { t: "Site", d: "Le nombre sur l'icône de l'onglet passe en or, cerné de noir." },
    ],
  },
  {
    id: "2026-11-v557",
    date: "2026-11-24",
    title: "V557 : Ampoule de retour sur chaque page",
    items: [
      { t: "Site", d: "Approchez la souris du coin en bas à droite : une petite ampoule permet d'envoyer un retour sur la page (ça ne va pas, bug ou idée)." },
    ],
  },
  {
    id: "2026-11-v556",
    date: "2026-11-24",
    title: "V556 : Icône d'onglet : la flamme s'anime, chiffre bleu ciel cerné de noir",
    items: [
      { t: "Site", d: "Quand une alerte arrive, la flamme de l'icône d'onglet vacille puis le nombre apparaît, en bleu ciel cerné de noir." },
    ],
  },
  {
    id: "2026-11-v555",
    date: "2026-11-24",
    title: "V555 : CoTech : plusieurs porteurs par action, statuts en couleur",
    items: [
      { t: "CoTech", d: "Une action peut être confiée à plusieurs managers ; chacun la retrouve dans « Mes actions » et peut la mettre à jour." },
      { t: "CoTech", d: "GO, NO GO et les statuts des actions s'affichent en couleur avec une icône, et s'animent quand ils changent." },
    ],
  },
  {
    id: "2026-11-v554",
    date: "2026-11-24",
    title: "V554 : Icône d'onglet : chiffre blanc cerné de noir, sans pastille",
    items: [
      { t: "Site", d: "Sur l'icône de l'onglet, le nombre s'affiche en blanc cerné de noir, en bas à droite, sans pastille." },
    ],
  },
  {
    id: "2026-11-v553",
    date: "2026-11-24",
    title: "V553 : Icône d'onglet : pastille en bas à droite",
    items: [
      { t: "Site", d: "La pastille de l'icône de l'onglet passe en bas à droite du logo." },
    ],
  },
  {
    id: "2026-11-v552",
    date: "2026-11-24",
    title: "V552 : Icône d'onglet : pastille blanche, nombre noir",
    items: [
      { t: "Site", d: "La pastille de l'icône de l'onglet est blanche, le nombre en noir." },
    ],
  },
  {
    id: "2026-11-v551",
    date: "2026-11-24",
    title: "V551 : CoTech : import Excel par titres de colonnes, types Quick win / Deep stuff ; icône d'onglet comme Gmail",
    items: [
      { t: "CoTech", d: "L'import Excel reconnaît les colonnes par leur titre (Qui, Quoi, Échéance…) ; réimporter le fichier corrige le texte et le porteur des actions déjà importées." },
      { t: "CoTech", d: "Le type d'un sujet est Quick win ou Deep stuff." },
      { t: "Site", d: "Icône de l'onglet : logo en grand et pastille ronde rouge avec le nombre, comme Gmail." },
    ],
  },
  {
    id: "2026-11-v550",
    date: "2026-11-24",
    title: "V550 : Planificateur : tâches enchaînées, banc automatique, aperçu avant publication ; CoTech depuis Excel",
    items: [
      { t: "Planificateur", d: "Les tâches s'enchaînent : changer l'arrivée ou la production déplace aussitôt les tests, le packing et le départ, sans changer les durées ; le banc est choisi automatiquement." },
      { t: "Planificateur", d: "« Voir et publier » montre l'aperçu des impacts : pour chaque PJ, le planning actuel et le brouillon, et l'écart du départ." },
      { t: "CoTech", d: "Bouton « Importer le tableur (Excel) » en haut de la page : ajoute les sujets et actions qui n'y sont pas encore." },
      { t: "Passeport ORC", d: "Configurations : le nom du projet s'affiche à côté du PJ, aussi dans l'export Excel." },
    ],
  },
  {
    id: "2026-11-v549",
    date: "2026-11-24",
    title: "V549 : Rapports : PowerPoint du chef de projet et PDF CODIR redessinés",
    items: [
      { t: "Fiches projet", d: "Le rapport PowerPoint s'ouvre sur un « Point de la semaine » plus lisible : voyants, chiffres en grand, décision attendue en orange, jalons sur un rail." },
      { t: "Fiches projet", d: "Le PDF CODIR fait une page par projet, machines comprises, après une synthèse du portefeuille avec ce qu'il faut décider." },
    ],
  },
  {
    id: "2026-11-v548",
    date: "2026-11-24",
    title: "V548 : Fiche projet multi-ORC : une vraie fiche « Tout le projet »",
    items: [
      { t: "Fiches projet", d: "Projet à plusieurs machines : « Tout le projet » a son point de la semaine commun et un onglet Machines (étape, départ, écart, S/N)." },
    ],
  },
  {
    id: "2026-11-v547",
    date: "2026-11-24",
    title: "V547 : Passeport ORC : configurations de tous les PJ sur une page",
    items: [
      { t: "Passeport ORC", d: "Nouvel onglet Configurations : ce qui est installé sur chaque PJ (électrique, turbine, composants, logiciel), les écarts à la gamme surlignés, export Excel." },
    ],
  },
  {
    id: "2026-11-v546",
    date: "2026-11-24",
    title: "V546 : Chiffre rouge sur l'onglet, client et NOBO en initiales, carte claire, Finance sans double titre",
    items: [
      { t: "Liste", d: "Présence client et NOBO en initiales rondes (C bleu, N jaune) avec la date ; le rouge reste réservé aux urgences." },
      { t: "Accueil", d: "Carte des PJ sur un fond clair qui garde les pays, une épingle chiffrée par pays ; le nombre de la cloche s'affiche en rouge sur l'onglet." },
    ],
  },
  {
    id: "2026-11-v545",
    date: "2026-11-24",
    title: "V545 : Gantt au jour près, calendrier en agenda, Passeport en fenêtres centrales, SKID ORC à livrer, corrections",
    items: [
      { t: "Calendrier", d: "Nouvelle vue Agenda : les événements des 4 semaines jour par jour, avec le nombre de machines en production ; le Gantt gagne un zoom Mois au jour près." },
      { t: "Passeport ORC", d: "La page 1 s'appelle Synthèse ; les choix (tension, roue…) s'ouvrent au centre de l'écran ; la source de chaque information est écrite en petit." },
      { t: "Accueil", d: "SKID ORC à faire livrer : la prise en compte replie la ligne en historique ; objectifs de la semaine avec « qui » et plusieurs PJ." },
    ],
  },
  {
    id: "2026-11-v544",
    date: "2026-11-24",
    title: "V544 : Kit « Production atelier » : une page développée par une autre personne, sans risque pour le site",
    items: [
      { t: "Production atelier", d: "Nouvelle page Production atelier (machines à l'atelier, arrivées, tâches), ouverte aux personnes choisies par Gabriel." },
    ],
  },
  {
    id: "2026-11-v543",
    date: "2026-11-24",
    title: "V543 : CoTech : import du tableur ; Achats : ORC à faire livrer à l'atelier",
    items: [
      { t: "Accueil", d: "Nouveau cadran Achats « ORC à faire livrer à l'atelier » : les arrivées à l'atelier des 6 prochaines semaines, d'après le planning, avec un bouton « Pris en compte »." },
      { t: "CoTech", d: "Les sujets et actions du tableur sont repris ; chaque action importée attend sa personne (filtre « Sans personne »)." },
    ],
  },
  {
    id: "2026-11-v542",
    date: "2026-11-24",
    title: "V542 : CoTech : sujets, validation, séances et actions dans le Cockpit",
    items: [
      { t: "CoTech", d: "Nouvelle page CoTech (Pilotage) : les managers proposent un sujet, les valideurs le priorisent et le placent sur une séance, puis confient des actions." },
      { t: "CoTech", d: "Chacun met à jour ses actions (statut, date, commentaire) ; la cloche rappelle celles en retard, sans date ou pas à jour, et toutes 3 jours avant la séance." },
    ],
  },
  {
    id: "2026-11-v541",
    date: "2026-11-24",
    title: "V541 : Menu en icônes, objectifs de la semaine de l'atelier, Passeport ORC page 1 résumé",
    items: [
      { t: "Passeport ORC", d: "La page 1 résume la machine : pays et drapeau, photo de la machine de sa gamme, frise de sa vie, ce qu'il reste à faire, dates clés ; la fiche de lancement de fab est rappelée 2 semaines avant l'arrivée." },
      { t: "Accueil", d: "Nouveau cadran « Objectifs de la semaine » : le chef d'atelier les écrit et les coche, ils passent sur l'écran atelier." },
      { t: "Menu", d: "Écran atelier, clair / sombre, Apparence et épingle en une rangée d'icônes en bas du menu." },
    ],
  },
  {
    id: "2026-11-v540",
    date: "2026-11-24",
    title: "V540 : Turbines en pastilles, pôles et tri des personnes, Finance, une vidéo par rôle",
    items: [
      { t: "Turbines", d: "« Besoins Prod et SAV » : pastille bleue = turbines prêtes et libres, rouge = à attribuer ; plus d'import JSON." },
      { t: "Personnes", d: "Nouveaux pôles (OP, PROD, PERF INDUS, PRODUIT, ACHATS, SAV/MES, TUI, DIRECTION, EPC, AUTRE) et tri par nom, rôle ou pôle." },
      { t: "Réglages", d: "Une vidéo de démarrage par rôle ; le résumé du matin est retiré." },
    ],
  },
  {
    id: "2026-11-v539",
    date: "2026-11-24",
    title: "V539 : Widgets : carte en visite des régions, transports dessinés et animés, arrivée en cascade",
    items: [
      { t: "Accueil", d: "La carte des PJ passe seule d'une région à l'autre (Europe, Afrique et Moyen-Orient, Asie, Amériques), zoomée sur les machines, avec le nom de la région et ses pays ; les points en bas choisissent une région et arrêtent la visite." },
      { t: "Accueil", d: "Demandes de transport : une piste teintée par mode avec le camion, le cargo ou l'avion dessiné à sa place sur le trajet ; il bouge quand la demande est en route." },
      { t: "Accueil", d: "Les widgets arrivent en glissant, l'un après l'autre ; tout reste immobile si « réduire les animations » est activé." },
    ],
  },
  {
    id: "2026-11-v538",
    date: "2026-11-24",
    title: "V538 : Fiche d'un PJ selon le rôle : CdP ORC, CdP EPC et autres, responsable atelier",
    items: [
      { t: "Fiche d'un PJ", d: "En tête pour tous : l'étape, l'anneau, le ruban des étapes et 3 chiffres ; les sous-étapes s'affichent en cliquant sur le ruban." },
      { t: "Fiche d'un PJ", d: "CdP ORC : « À traiter » (demandes, RAI, achats, turbine, tests) avec le bouton qui règle la chose, les voyants et le mot de la semaine ; tout le détail se déplie." },
      { t: "Fiche d'un PJ", d: "CdP EPC et autres : « Où en est la machine » (tests, RAI, étape, départ et livraison) et le contact, sans rien à modifier ; « Poser une question au CdP »." },
      { t: "Fiche d'un PJ", d: "Responsable atelier : prochain jalon, avancement, sous-étapes, jours de production des 5 prochains jours à barrer et « Pas de production aujourd'hui »." },
    ],
  },
  {
    id: "2026-11-v537",
    date: "2026-11-24",
    title: "V537 : Gantt en couloirs nets, calendrier du mois en barres continues",
    items: [
      { t: "Gantt", d: "Une ligne de 52 px par PJ : plaque, nom du projet, départ et écart en pastille ; l'étape est écrite dans la barre, le planning initial en pointillé au-dessus, un seul repère : le départ daté." },
      { t: "Gantt", d: "Zoom par période : Trimestre, Semestre, Année ; les mois sont lisibles, les semaines n'apparaissent qu'en zoomant ; légende réduite à 5 repères." },
      { t: "Calendrier", d: "Vue mois : la production et le banc sont des barres continues par PJ sur les jours concernés ; seuls les jalons du jour sont écrits dans les cases." },
    ],
  },
  {
    id: "2026-11-v536",
    date: "2026-11-24",
    title: "V536 : Fiche projet : rail des jalons, Historique en fil des semaines, modification sur place",
    items: [
      { t: "Fiches projet", d: "Le Point montre les jalons sur un rail (commande → livraison) : date prévue, date initiale, écart et l'étape en cours ; pour un projet à plusieurs machines, les mêmes jalons machine par machine." },
      { t: "Fiches projet", d: "L'Historique se lit : le fil des semaines (voyants, mot, décisions, voyants qui ont changé, actions faites et ajoutées), l'évolution, les retards et ce qui a été clos." },
      { t: "Fiches projet", d: "Dans Fiche projet, « Modifier » ouvre le bloc en tête, encadré, avec « Fermer »." },
      { t: "Fiches projet", d: "La fenêtre de la semaine met à gauche ce qui a bougé et les voyants, à droite le mot, les actions, les risques et la décision." },
    ],
  },
  {
    id: "2026-11-v535",
    date: "2026-11-24",
    title: "V535 : Rapport avec aperçu, liste de colisage du CdP, documents MES, semaine plus visible",
    items: [
      { t: "Rapport chef de projet", d: "La fenêtre du rapport montre un aperçu de la page 1 avant le téléchargement ; les textes sont nettoyés pour que le fichier s'ouvre dans PowerPoint." },
      { t: "Fiches projet", d: "Tant que la semaine n'est pas validée, une bannière orange avec un grand bouton « Remplir la semaine » ; la fenêtre de la semaine prend toute la hauteur." },
      { t: "Fiches projet", d: "L'onglet Historique n'a plus de formulaires d'actions ni de fil de commentaires ; « Déclarer un retard » ouvre le formulaire." },
      { t: "Fiche d'un PJ", d: "« Bilan de fin de PJ » est retiré ; la liste de colisage s'édite (le chef de projet ORC ajoute les équipements) et s'exporte au format de la checklist interne départ." },
      { t: "Passeport ORC", d: "Suivi des documents de pré-MES et de MES : envoyé au client (date), reçu rempli et signé (date et emplacement sur le réseau)." },
      { t: "Turbines", d: "Seul le texte sous la date du besoin prend la couleur de l'urgence." },
    ],
  },
  {
    id: "2026-11-v534",
    date: "2026-11-24",
    title: "V534 : Fiche projet multi-ORC et page 1 du rapport ; CR turbines de la semaine",
    items: [
      { t: "Fiches projet", d: "Un projet à plusieurs machines (PJ482-1, -2, -3) s'ouvre en entier : le point de la semaine se fait une fois et vaut pour toutes ses machines ; chaque action, risque ou voyant peut viser une seule machine, et une machine peut avoir son propre point." },
      { t: "Fiches projet", d: "L'onglet Point montre le projet en un coup d'œil : les 5 voyants, 4 chiffres comparés à la semaine d'avant et la frise avec le départ de chaque machine, puis le mot, les actions, les risques et mitigations, ce qui a bougé, les composants, les paiements, les livrables et les machines." },
      { t: "Fiches projet", d: "La fenêtre de la semaine se remplit en 5 parties (voyants, mot, actions, risques et mitigations, décision) et rappelle ce qui a bougé sans saisie." },
      { t: "Fiches projet", d: "L'onglet Fiche projet se lit d'abord (contrat, équipe et client, finance, machine, machines du projet) ; « Modifier » ouvre le bloc." },
      { t: "Rapport chef de projet", d: "La page 1 de chaque projet reprend l'onglet Point ; la fiche complète de chaque machine devient une annexe à cocher." },
      { t: "Turbines", d: "« CR de la semaine » : un PDF de 2 pages qui compare la page à la semaine d'avant (changements, retards, à venir sous 30 jours, tendance, stock)." },
    ],
  },
  {
    id: "2026-11-v533",
    date: "2026-11-24",
    title: "V533 : Turbines : retard hachuré, urgence en couleur, filtre 20 / 100 kW ; flamme blanche",
    items: [
      { t: "Turbines", d: "Une turbine allouée qui sera prête après la date de besoin est hachurée rouge et bleu." },
      { t: "Turbines", d: "La date de chaque besoin prend la couleur de son urgence : rouge en retard, orange pour bientôt (30 jours ou moins), vert dans les temps." },
      { t: "Turbines", d: "Un besoin dont les turbines, roues et injecteurs sont tous prêts n'est plus compté en retard : il reste à installer." },
      { t: "Turbines", d: "Filtre Toutes / 100 kW / 20 kW sur la liste des besoins." },
      { t: "Site", d: "L'icône de l'onglet passe à la flamme ENOGIA blanche sur bleu nuit." },
    ],
  },
  {
    id: "2026-11-v532",
    date: "2026-11-24",
    title: "V532 : Fiche projet compacte : un en-tête, trois onglets, modules repliables",
    items: [
      { t: "Fiches projet", d: "Un seul en-tête pour toute la fiche : identité, étape, les 5 voyants comparés à la semaine d'avant, le départ et ses écarts, et les boutons Remplir la semaine et Rapport." },
      { t: "Fiches projet", d: "Trois onglets au lieu de cinq : Synthèse, Historique (évolution, points de chaque semaine, actions, risques, retards, fil de commentaires) et Projet (contrat, finance, machine)." },
      { t: "Fiches projet", d: "La Synthèse montre le mot et la décision de la semaine, ce qui a bougé depuis la semaine d'avant (ordo, production, Achats, Cash in, Produit) et ce qu'il reste à traiter." },
      { t: "Fiches projet", d: "Jalons, Composants, Paiements et Livrables sont des modules repliés sur une ligne : un module en alerte s'ouvre seul, « Masquer » le retire." },
    ],
  },
  {
    id: "2026-11-v531",
    date: "2026-11-24",
    title: "V531 : Livrables par projet, semaine en pop-up, voyants",
    items: [
      { t: "Livrables produit", d: "Une demande porte sur le projet (PJ482 = PJ482-1, -2, -3) ; « Uniquement pour une machine » la limite à un seul PJ." },
      { t: "Livrables produit", d: "Le nom du projet s'affiche à côté du PJ ; plus de champ « pour qui » (c'est toujours le pôle Produit)." },
      { t: "Livrables produit", d: "Le détail d'un livrable s'ouvre dans une fenêtre au centre." },
      { t: "Fiches projet", d: "La semaine se remplit dans une fenêtre au centre : à gauche les 5 voyants (Bon, Vigilance, À risque) avec un commentaire sous chacun, à droite le mot, la décision et les actions." },
      { t: "Fiches projet", d: "Les « feux » s'appellent désormais « voyants »." },
    ],
  },
  {
    id: "2026-11-v530",
    date: "2026-11-23",
    title: "V530 : Icône d'onglet : la flamme ENOGIA sur bleu nuit",
    items: [
      { t: "Site", d: "L'icône de l'onglet et de l'écran d'accueil est la flamme ENOGIA sur le bleu nuit ; la pastille rouge de la cloche reste." },
    ],
  },
  {
    id: "2026-11-v529",
    date: "2026-11-23",
    title: "V529 : Fiche projet sur une page, semaine saisie à droite, Livrables produit",
    items: [
      { t: "Fiches projet", d: "La page 1 tient sur une page : les 5 feux, le point de la semaine, le suivi des jalons (initial, semaine d'avant, cette semaine, réel, écart), les paiements du Cash in, les composants d'Achats, l'évolution sur 6 semaines et la frise." },
      { t: "Fiches projet", d: "Un 5e feu « Technique » s'ajoute à Planning, Cash in, Risques et Client." },
      { t: "Fiches projet", d: "« Remplir la semaine » ouvre un panneau à droite, pré-rempli avec la semaine d'avant ; ce qui change est surligné et chaque semaine validée est gardée." },
      { t: "Livrables produit", d: "Nouvelle sous-page de Projets : demander un livrable au Produit, suivre la date annoncée (chaque changement est commenté et gardé), cocher « Livré » avec l'écart à la première date annoncée." },
      { t: "Livrables produit", d: "Les livrables d'un PJ apparaissent dans sa fiche projet." },
    ],
  },
  {
    id: "2026-11-v528",
    date: "2026-11-23",
    title: "V528 : Achats : plusieurs projets par commande Odoo, transport suivi, références à version",
    items: [
      { t: "Achats", d: "Une commande Odoo liée à plusieurs projets est retrouvée dans chacun d'eux." },
      { t: "Achats", d: "Le transport a ses statuts (à planifier, planifié, livré) et son calendrier." },
      { t: "Achats", d: "Les références d'article suivent la forme E12345-01-A (version et option vérifiées à la saisie)." },
    ],
  },
  {
    id: "2026-11-v527",
    date: "2026-11-23",
    title: "V527 : Gantt sans l'écart à l'initial, Point hebdo retiré",
    items: [
      { t: "Gantt", d: "Les barres n'affichent plus l'écart en jours au planning initial (ni le losange du départ initial)." },
      { t: "Projets", d: "La sous-page Point hebdo est retirée : Projets ouvre directement les fiches projet." },
    ],
  },
  {
    id: "2026-11-v526",
    date: "2026-11-23",
    title: "V526 : Icône d'onglet : le logo ENOGIA sur bleu nuit, avec la pastille",
    items: [
      { t: "Site", d: "L'icône de l'onglet reprend le logo ENOGIA, en blanc sur un bleu nuit ; la pastille rouge du nombre de choses qui vous attendent s'y pose toujours." },
    ],
  },
  {
    id: "2026-11-v525",
    date: "2026-11-23",
    title: "V525 : Trois tailles pour chaque widget, carte des PJ plus claire, nouvelle icône avec pastille",
    items: [
      { t: "Accueil", d: "Chaque widget peut être petit, moyen ou large (bouton de taille en « Modifier l'accueil »)." },
      { t: "Accueil", d: "La carte des PJ montre une bulle par pays (drapeau et nombre de machines) et, en large, la liste des pays avec leurs PJ à ouvrir ; en petit, la liste seule. Elle ne passe plus par-dessus le menu de gauche." },
      { t: "Site", d: "Nouvelle icône d'onglet : un cadran turquoise ENOGIA sur un bleu nuit ; une pastille rouge y affiche le nombre de choses qui vous attendent dans la cloche." },
    ],
  },
  {
    id: "2026-11-v524",
    date: "2026-11-23",
    title: "V524 : Animations de validation, rôles à jour dans Personnes, Passeport ORC",
    items: [
      { t: "Site", d: "Petites animations de validation : une coche verte sur le bouton quand on coche OK, signe ou marque une action faite ; un tampon « Signé » ou « Lancée » sur le PV de tests, la RAI ou la fiche de lancement de fab quand la dernière signature tombe ; quelques étincelles quand une RAI est acceptée ou qu'une machine passe en Expédiée ; le message dit ce qui reste (« 2 / 3 signatures »)." },
      { t: "Gestion des accès", d: "La sous-page Personnes propose les rôles de Gestion des accès › Rôles (rôles ajoutés ou renommés compris)." },
      { t: "Gestion des accès", d: "Ouvrir Personnes et accès ne rouvre plus la fenêtre « ajouter au planning initial »." },
      { t: "Passeport ORC", d: "« Passport ORC » s'écrit désormais « Passeport ORC » partout." },
    ],
  },
  {
    id: "2026-11-v523",
    date: "2026-11-23",
    title: "V523 : Fiche projet : la page 1 est le point de la semaine",
    items: [
      { t: "Projets", d: "La fiche projet s'ouvre sur « Point de la semaine » : le mot du chef de projet et la décision demandée, l'étape, le départ et sa dérive, la production, les composants, le cash, les feux comparés à la semaine dernière, les jalons, les actions, ce qui a bougé et la qualité du point. Chaque bloc mène à son onglet." },
      { t: "Projets", d: "« Mettre à jour mon point » : 4 choses à dire (le mot, qui repart de celui de la semaine dernière ; les feux, un rouge demande une explication ; les actions à cocher ou ajouter ; une décision à demander). « Rien n'a changé cette semaine » valide en un clic. Si le départ a glissé sans cause déclarée, la fenêtre le signale." },
    ],
  },
  {
    id: "2026-11-v522",
    date: "2026-11-23",
    title: "V522 : Planificateur plus clair, Nouveaux PJ multi-ORC, carte des PJ",
    items: [
      { t: "Planificateur", d: "« ＋ Nouveaux PJ » : un projet et autant d'ORC que voulu, chacun avec sa gamme et son banc ; placés derrière le dernier PJ de l'ordo, après un PJ choisi ou à une date, à la suite ou en même temps. Les dates de chaque machine et les départs qui bougent se voient avant d'ajouter." },
      { t: "Planificateur", d: "En-tête plus clair : l'état du brouillon (« 3 changements non publiés », un clic pour les voir), Annuler / Rétablir et Publier. Barre d'outils en pilules : Gantt, Couloirs, Liste, zoom, Tout déplier. Les PJ s'affichent sur une ligne, les tâches s'ouvrent au clic." },
      { t: "Planificateur", d: "Les informations de la tâche choisie s'ouvrent à droite du Gantt, comme dans MS Project : dates, durée, travail, « commencer au plus tôt le », liens (FS / SS / FF / SF et décalage) et ressource." },
      { t: "Accueil", d: "Nouveau widget « Carte des PJ » : les machines en cours sur une carte du monde, un point par PJ à la couleur de son état, qui respire doucement ; un clic ouvre la fiche. Le chef de projet y voit ses PJ." },
    ],
  },
  {
    id: "2026-11-v521",
    date: "2026-11-23",
    title: "V521 : Ajouter des widgets ne fige plus la page",
    items: [
      { t: "Accueil", d: "« Ajouter des widgets » s'ouvre tout de suite et « Choisir » répond sans attendre : les aperçus se dessinent au fur et à mesure qu'on fait défiler la galerie." },
    ],
  },
  {
    id: "2026-11-v520",
    date: "2026-11-23",
    title: "V520 : Fiche de lancement de fab sur une page, RAI hors des tests, rappels photo, PDF de la RAI refait",
    items: [
      { t: "Passport ORC", d: "La fiche de lancement de fab tient sur une page : « Peut-on lancer ? » (9 conditions calculées et 3 signatures : chef de projet, chef d'atelier, Achats / Appro), puis Quoi, Quand, Avec quoi, Comment, Qualité et Qui ; chaque bloc s'ouvre pour être rempli. « Copier depuis » reprend la dernière machine de la même gamme et la fiche montre ce qui change par rapport à elle." },
      { t: "Tests", d: "La fiche de tests et les checklists s'ouvrent en plus grand et la zone centrale défile normalement. La RAI n'est plus dans les tests." },
      { t: "RAI", d: "La RAI s'ouvre dans sa propre fenêtre depuis la Liste, la fiche d'un PJ, les Demandes et le passeport. Son PDF est refait : la synthèse en première page, puis des cartes avec photos, les documents, le plan d'action et les photos du projet." },
      { t: "Cloche", d: "Rappel des photos à prendre : à l'arrivée de la machine et à chaque étape (méca, élec, tests, packaging), tant que les photos attendues manquent ; « Photos » ouvre directement la bonne pièce de la RAI." },
    ],
  },
  {
    id: "2026-11-v519",
    date: "2026-11-23",
    title: "V519 : La RAI comme un état des lieux : photos, documents, actions taguées, validation à deux",
    items: [
      { t: "RAI", d: "La RAI se parcourt pièce par pièce (Skid, Bypass, Électricité, Auxiliaires, puis l'inspection visuelle, les dossiers, les photos, le plan d'action et la validation), sans tableau : seule la pièce ouverte défile." },
      { t: "RAI", d: "Identification : une carte par composant, avec la photo de la plaque à côté du S/N déjà repris du passeport, OK / NOK / S.O. et « Livré avec la machine ? » pour l'armoire et les auxiliaires." },
      { t: "RAI", d: "Inspection visuelle : le point attendu à côté de la photo du constat, puis Conforme ou À reprendre ; « Créer l'action » envoie le point à l'atelier avec une échéance." },
      { t: "RAI", d: "Documentation et dossier qualité : une pile de documents (reçu, manquant, sans objet, lien) ; « Relancer » crée l'action pour le service qui doit le fournir." },
      { t: "RAI", d: "Plan d'action : taguez une personne (@) avec une échéance ; elle est prévenue et retrouve l'action dans ses demandes. La validation se fait maintenant à deux : Performance industrielle et chef d'atelier." },
    ],
  },
  {
    id: "2026-11-v518",
    date: "2026-11-23",
    title: "V518 : Passport : les pages liées s'ouvrent en pop-up ; menu sans défilement",
    items: [
      { t: "Passport ORC", d: "Chaque page du passeport a ses liens (Planning, Fiche projet, Achats / Appro, Turbines, Tests, RAI, SAV / MES, Cash in) : la page d'origine s'ouvre dans une grande fenêtre, sur le PJ, et « Ouvrir la page » y va pour de bon." },
      { t: "Site", d: "Le menu de gauche ne défile plus : le logo et « Accueil » restent toujours visibles en haut, les rubriques se tassent quand l'écran est bas. « Accueil » s'écrit en titre." },
    ],
  },
  {
    id: "2026-11-v517",
    date: "2026-11-23",
    title: "V517 : Passport ORC : la machine choisie en haut, page 1 = le dossier",
    items: [
      { t: "Passport ORC", d: "La liste des machines à gauche disparaît : la machine se choisit en haut (liste à chercher par PJ, client ou S/N, ‹ › machine précédente ou suivante, En cours / Expédiées / Avant l'ordo). Le passeport prend toute la largeur." },
      { t: "Passport ORC", d: "Page 1 = le dossier de la machine : identité, RAI, fiche de lancement de fab et fiche projet, les six phases (ce qui est connu, la phase en cours en noir), ce qu'il reste à traiter (écarts à la référence, départ proche sans RAI, commandes en retard…) et les dernières modifications." },
      { t: "Passport ORC", d: "Les pages se tournent toujours une par une ; chaque chapitre range ses informations en tuiles sur toute la largeur, sans valeur coupée, et le livre tient dans la hauteur de l'écran." },
    ],
  },
  {
    id: "2026-11-v516",
    date: "2026-11-23",
    title: "V516 : Phrase du jour pour tout le monde, véhicules redessinés",
    items: [
      { t: "Accueil", d: "La phrase du jour revient pour tout le monde, sous la date : « Bonjour Camille. 4 machines sont en production, 4 partent d'ici un mois et 2 sont en retard sur l'initial. »" },
      { t: "Accueil", d: "Demandes de transport : le camion, l'avion et le bateau ont de nouveaux dessins, pleins et nets." },
      { t: "Site", d: "Le menu en icônes seules est retiré." },
    ],
  },
  {
    id: "2026-11-v515",
    date: "2026-11-23",
    title: "V515 : Le verre un peu partout ; transports embellis",
    items: [
      { t: "Site", d: "Le menu épinglé est vraiment en verre (plus transparent, avec un reflet doux) ; la barre du haut, les fenêtres, les menus et les bulles sont aussi en verre." },
      { t: "Accueil", d: "Demandes de transport : le véhicule est une pastille avec un léger reflet et un liseré clair ; chaque chiffre du résumé (en route, programmés, en consultation, infos demandées, hors UE) a son icône." },
    ],
  },
  {
    id: "2026-11-v514",
    date: "2026-11-23",
    title: "V514 : RAI cliquable, menu épinglé en verre, fiche d'un PJ en verre",
    items: [
      { t: "Planning", d: "La pastille RAI de la Liste et celle de la fiche d'un PJ s'ouvrent d'un clic : la page Tests s'affiche sur la RAI de la machine. La ligne choisie dans la Liste garde un fond discret." },
      { t: "Site", d: "Le menu épinglé est lui aussi en verre, posé à 12 px du bord. Le bouton « Icônes seules » est toujours proposé en bas du menu, épinglé ou non." },
      { t: "Site", d: "La fiche d'un PJ s'ouvre en verre, sur un voile léger : la page derrière ne s'assombrit plus." },
    ],
  },
  {
    id: "2026-11-v513",
    date: "2026-11-23",
    title: "V513 : Apparence réparée, menu en icônes seules, fenêtres à la forme douce",
    items: [
      { t: "Site", d: "Le panneau Apparence (mode clair ou sombre, densité, fiche d'un PJ, présentation) s'ouvre de nouveau : il restait caché derrière le menu en verre." },
      { t: "Site", d: "En menu épinglé et « Icônes seules », le bouton pour détacher le menu ne montre plus que son icône." },
      { t: "Site", d: "Toutes les fenêtres et tous les menus portent eux-mêmes leur forme douce (coins ronds, sans contour), y compris quelques fenêtres qui gardaient encore l'ancien cadre." },
    ],
  },
  {
    id: "2026-11-v512",
    date: "2026-11-23",
    title: "V512 : Audit : derniers petits textes et zones de clic",
    items: [
      { t: "Site", d: "Plus aucun texte sous 12 px : petites mentions de Production turbines, pourcentage au centre des anneaux de la fiche projet. Les poignées pour glisser les besoins de turbines et les liens de la carte du parc ont une zone de clic de 24 px." },
    ],
  },
  {
    id: "2026-11-v511",
    date: "2026-11-23",
    title: "V511 : Zones de commentaire qui s'agrandissent ; fin de l'audit",
    items: [
      { t: "Site", d: "Les zones de commentaire laissent de la place pour écrire (trois lignes au départ) et s'agrandissent avec le texte, sans barre de défilement, jusqu'à 60 % de la hauteur de l'écran." },
      { t: "Site", d: "Les plaques de PJ sont un peu plus hautes (24 px), plus faciles à cliquer ; quelques petits textes de graphiques passent à 12 px." },
    ],
  },
  {
    id: "2026-11-v510",
    date: "2026-11-23",
    title: "V510 : Accueil sur toute la largeur ; suite de l'audit",
    items: [
      { t: "Accueil", d: "Les cadrans de l'accueil occupent toute la largeur de la page, même sur un grand écran (plus de limite à 1600 px)." },
      { t: "Site", d: "Les petits visages affichent deux lettres lisibles au lieu de trois lettres minuscules ; les boutons de tri des tableaux, les onglets et quelques petits boutons ont une zone de clic d'au moins 24 px." },
    ],
  },
  {
    id: "2026-11-v509",
    date: "2026-11-22",
    title: "V509 : Audit d'écran : débordement et contrastes corrigés",
    items: [
      { t: "Accueil", d: "Le petit camion de la carte « Prochain départ » ne fait plus dépasser la page sur la droite." },
      { t: "Site", d: "En sombre, quelques textes trop pâles sont corrigés : les initiales des chefs de projet dans la Liste, la légende des écarts des Modifications et les libellés des champs des Achats." },
    ],
  },
  {
    id: "2026-11-v508",
    date: "2026-11-22",
    title: "V508 : Menu en icônes seules, même repère partout",
    items: [
      { t: "Site", d: "Quand le menu est épinglé, le bouton « Icônes seules » le réduit à ses icônes (le nom de chaque page s'affiche au survol) ; un second appui rend les noms. Le choix est gardé sur le poste." },
      { t: "KPI", d: "Les cartes « à décider » portent le court repère de couleur, comme toutes les autres cartes." },
      { t: "Achats / Appro", d: "Le sur-titre « Gestion » au-dessus du titre de la page est retiré." },
    ],
  },
  {
    id: "2026-11-v507",
    date: "2026-11-22",
    title: "V507 : Cash in : la forme de l'accueil ; sous-pages vérifiées",
    items: [
      { t: "Finance", d: "Le Cash in prend la forme du reste du site : chiffres, blocs et tableaux en cartes douces, titres et chiffres en Funnel Display, texte en Satoshi, boutons arrondis." },
      { t: "Tests", d: "Le Catalogue des tests : chaque section porte le court repère de couleur de l'accueil au lieu du trait pleine largeur." },
    ],
  },
  {
    id: "2026-11-v506",
    date: "2026-11-22",
    title: "V506 : Menus, bulles et feuilles : la forme de l'accueil",
    items: [
      { t: "Site", d: "Les derniers petits panneaux (menus des vues et d'affichage, clic droit, réactions, bulle de présence, menu des jours du calendrier, aperçus des turbines) ont des coins plus ronds et plus de contour. Les feuilles qui montent du bas (disposer les cadrans, Passport ORC) et le volet des réglages du passeport prennent aussi la nouvelle forme." },
    ],
  },
  {
    id: "2026-11-v505",
    date: "2026-11-22",
    title: "V505 : Fenêtres (pop-ups) : la forme de l'accueil",
    items: [
      { t: "Site", d: "Toutes les fenêtres qui s'ouvrent par-dessus la page (nouveautés, modifications, confirmations, formulaires du SAV, des turbines, des tests, des KPI, des Achats…) ont maintenant des coins plus ronds et plus de contour, comme les cartes de l'accueil." },
    ],
  },
  {
    id: "2026-11-v504",
    date: "2026-11-22",
    title: "V504 : Personnes et accès, Réglages : cartes douces",
    items: [
      { t: "Personnes et accès", d: "Personnes et rôles et la liste des personnes passent en cartes douces." },
      { t: "Réglages", d: "Fermetures de l'atelier et les autres blocs des réglages passent en cartes douces, comme le reste du site." },
    ],
  },
  {
    id: "2026-11-v503",
    date: "2026-11-22",
    title: "V503 : Manager : cartes douces",
    items: [
      { t: "KPI", d: "Les cartes des KPI (question de la page, chiffres, graphiques) passent en cartes douces, comme les cadrans de l'accueil ; les indicateurs ne changent pas." },
      { t: "Fiches projet", d: "Les cartes du Manager (fiches projet, point hebdo, retards, Passport S/N…) passent en cartes douces." },
    ],
  },
  {
    id: "2026-11-v502",
    date: "2026-11-22",
    title: "V502 : Passport ORC et Turbines : cartes douces",
    items: [
      { t: "Passport ORC", d: "Le passeport est posé dans une carte douce, comme les cadrans de l'accueil." },
      { t: "Turbines", d: "Besoins ORC et SAV : l'appli, les blocs du stock et les cartes de besoin passent en cartes douces (liseré rouge gardé pour un besoin en retard). Production : toutes les cartes passent en cartes douces." },
    ],
  },
  {
    id: "2026-11-v501",
    date: "2026-11-22",
    title: "V501 : Gantt et Calendrier : cartes douces",
    items: [
      { t: "Planning", d: "Le Gantt et le Calendrier sont posés dans une carte douce, comme les cadrans de l'accueil : coins plus ronds, ombre légère, plus de contour ni de liseré en haut." },
    ],
  },
  {
    id: "2026-11-v500",
    date: "2026-11-22",
    title: "V500 : Commentaires et Modifications : la forme des cadrans de l'accueil",
    items: [
      { t: "Commentaires", d: "La liste des machines et le fil passent en cartes douces ; les fils de la liste n'ont plus de filet ni de liseré, le fil choisi est sur un fond doux." },
      { t: "Modifications", d: "Le journal des publications, le résumé et le tableau passent en cartes douces ; les cinq chiffres deviennent des tuiles avec une icône, teintée quand le chiffre compte." },
    ],
  },
  {
    id: "2026-11-v499",
    date: "2026-11-22",
    title: "V499 : Liste : forme de l'accueil ; police Funnel Display",
    items: [
      { t: "Site", d: "Les titres, les grands chiffres et les plaques de PJ passent à la police Funnel Display sur tout le site (le texte courant reste en Satoshi)." },
      { t: "Liste", d: "La Liste prend la forme de l'accueil : le tableau est posé dans une carte douce et les chiffres du haut deviennent des pastilles. Au téléphone, chaque machine est une carte douce." },
    ],
  },
  {
    id: "2026-11-v498",
    date: "2026-11-22",
    title: "V498 : Achats / Appro : la forme des cadrans de l'accueil",
    items: [
      { t: "Achats / Appro", d: "Les blocs de la page Achats deviennent des cartes douces. Dans la liste des fiches machine, chaque fiche a un repère en tête : le nombre de lignes en retard (rouge), à configurer (orange) ou de lignes (gris). Les cartes des vues Cartes et Par scope perdent leur contour au profit d'une ombre légère, avec un liseré rouge si quelque chose manque." },
    ],
  },
  {
    id: "2026-11-v497",
    date: "2026-11-22",
    title: "V497 : Tests : la forme des cadrans de l'accueil",
    items: [
      { t: "Tests", d: "La vue par semaine prend la forme de l'accueil : chaque banc est une carte douce avec sa pastille ronde, les machines à suivre ont leur date de test en tête de ligne (orange sous 7 jours), les derniers résultats ont un ✓ ou un ✕ en tête, et le planning des bancs passe en carte douce." },
    ],
  },
  {
    id: "2026-11-v496",
    date: "2026-11-22",
    title: "V496 : SAV / MES : la forme des cadrans de l'accueil",
    items: [
      { t: "SAV / MES", d: "Le SAV prend la forme de l'accueil : chiffres du haut en tuiles avec icône, blocs en cartes douces, âge du ticket en tête de ligne (rouge en priorité haute, orange en moyenne), date de l'intervention en tête de ligne (orange sous 7 jours), demandes des chefs de projet et interventions à planifier avec leur date en tête. Le trait sombre qui apparaissait à gauche des lignes de certains tableaux a disparu." },
    ],
  },
  {
    id: "2026-11-v495",
    date: "2026-11-22",
    title: "V495 : Demandes : la forme des cadrans de l'accueil",
    items: [
      { t: "Demandes", d: "La page Demandes prend la forme de l'accueil : deux cadrans « On me demande » et « J'ai demandé », un repère en tête de chaque ligne (jours de retard en rouge, date en noir pour aujourd'hui, en orange pour demain), le visage de la personne, « Fait » en seul bouton plein et « Refuser » / « Annuler » en croix. Trois pastilles en haut : on me demande, en retard, j'ai demandé." },
    ],
  },
  {
    id: "2026-11-v494",
    date: "2026-11-22",
    title: "V494 : Accueil : cadrans DAF vérifiés et retouchés",
    items: [
      { t: "Accueil", d: "Les cadrans du DAF sont retouchés : « Avancement des projets » devient un vrai cadran avec son anneau, « À encaisser » écrit « paiement attendu aujourd'hui », « Cash in du mois » montre la part déjà reçue dans un anneau. « Prochains départs » met la date en tête, comme les autres cadrans." },
    ],
  },
  {
    id: "2026-11-v493",
    date: "2026-11-22",
    title: "V493 : Accueil : cadrans achats, SAV, DAF, turbines et autres",
    items: [
      { t: "Accueil", d: "Les derniers cadrans prennent la forme commune : un repère en tête de ligne (date, âge d'un ticket, jours de retard, état d'une pièce, stock), plus de filets, et chaque ligne ouvre la page concernée (SAV, Achats, Production turbines, Cash in ou la fiche du PJ). Les barres des dates prévisionnelles des turbines sont plus épaisses et s'étirent à l'ouverture." },
    ],
  },
  {
    id: "2026-11-v492",
    date: "2026-11-22",
    title: "V492 : Accueil : cadrans des chefs de projet, testeurs et chef d'atelier",
    items: [
      { t: "Accueil", d: "Les cadrans des chefs de projet, des testeurs et du chef d'atelier prennent la même forme que ceux de la direction : une date ou un repère en tête de ligne (quantième et mois, jour de test, écart), une mini-frise de l'étape pour les machines, une barre test par test, et des lignes sans filet." },
    ],
  },
  {
    id: "2026-11-v491",
    date: "2026-11-22",
    title: "V491 : Accueil : chiffres clés, testeurs et transports refaits",
    items: [
      { t: "Accueil", d: "Les chiffres clés deviennent quatre tuiles séparées, chacune avec son icône. « Au banc et cette semaine » montre une tuile par testeur : au banc, la barre test par test et le jour en cours ; sinon sa prochaine arrivée ou « libre ». Chaque demande de transport est dans sa propre tuile." },
    ],
  },
  {
    id: "2026-11-v490",
    date: "2026-11-22",
    title: "V490 : Accueil : RAI, départs et tests refaits",
    items: [
      { t: "Accueil", d: "Quatre autres cadrans sont refaits. RAI avant départ : un compte à rebours en tête de ligne (J-2, J-7…), rouge sous 7 jours. Départs du trimestre : une case par machine, cliquable, légende chiffrée, jours restants, prochains départs en compte à rebours. Départs à l'heure : un anneau avec le repère de l'objectif de 80 % et une case par expédition. Tests : cinq tuiles, teintées seulement quand un chiffre demande d'agir." },
    ],
  },
  {
    id: "2026-11-v489",
    date: "2026-11-22",
    title: "V489 : Accueil : quatre cadrans refaits",
    items: [
      { t: "Accueil", d: "Quatre cadrans sont refaits. En direct : les événements sont rangés par jour, avec une pastille ronde et l'heure à droite. La journée : le jour en grand chiffre, aujourd'hui mis en avant, une icône par type d'événement. Charge de l'atelier : colonnes arrondies qui montent l'une après l'autre, semaine en cours marquée, taux de charge ou heures en trop sous chaque semaine. À surveiller : le retard en tête de ligne, en grand." },
    ],
  },
  {
    id: "2026-11-v488",
    date: "2026-11-22",
    title: "V488 : Fond aux halos, plus léger, sur toutes les pages",
    items: [
      { t: "Site", d: "Les halos de couleur aux quatre coins, jusqu'ici réservés à l'accueil, sont plus pâles et forment maintenant le fond de toutes les pages." },
    ],
  },
  {
    id: "2026-11-v487",
    date: "2026-11-22",
    title: "V487 : Accueil : halos aux quatre coins, reflets retirés, véhicules refaits",
    items: [
      { t: "Accueil", d: "Les halos sont plus pâles et occupent les quatre coins de la page au lieu du seul en-tête. Les reflets sur les cadrans et sur la carte du prochain départ sont retirés. Dans les demandes de transport, le camion, l'avion et le bateau sont dessinés en plein dans une pastille ronde." },
    ],
  },
  {
    id: "2026-11-v486",
    date: "2026-11-22",
    title: "V486 : Accueil : halos, reflets et un camion qui roule",
    items: [
      { t: "Accueil", d: "L'accueil prend vie : deux halos de couleur dérivent derrière l'en-tête, un reflet à la couleur du cadran suit la souris, un camion roule jusqu'à l'étape en cours sur la carte du prochain départ, et un reflet balaie cette carte à l'ouverture et au survol." },
    ],
  },
  {
    id: "2026-11-v485",
    date: "2026-11-22",
    title: "V485 : Accueil : plus affirmé",
    items: [
      { t: "Accueil", d: "L'accueil gagne en présence : « Bonjour » en grand, les trois chiffres du jour en pastilles, une icône en tête de chaque cadran, un halo à sa couleur dans le coin, une carte du prochain départ plus riche dont l'étape en cours bat doucement, et une entrée des cadrans plus marquée." },
    ],
  },
  {
    id: "2026-11-v484",
    date: "2026-11-22",
    title: "V484 : Accueil : des cadrans plus doux, qui bougent",
    items: [
      { t: "Accueil", d: "Les cadrans changent de forme : grands arrondis, plus de trait de contour ni de liseré sur toute la largeur, une ombre légère et un court repère de couleur. Ils entrent en cascade à l'ouverture, se soulèvent au survol, et les chiffres du prochain départ et de la charge se comptent." },
    ],
  },
  {
    id: "2026-11-v483",
    date: "2026-11-22",
    title: "V483 : Accueil : une page mieux construite",
    items: [
      { t: "Accueil", d: "La page d'accueil a une ossature claire : en tête, la date, « Bonjour » et la phrase du jour ; puis le bloc principal ; puis les cadrans. Les réglages du propriétaire (voir l'accueil d'un poste, gérer les accueils) montent dans la barre du haut, et la page ne s'étale plus sur les très grands écrans." },
    ],
  },
  {
    id: "2026-11-v482",
    date: "2026-11-22",
    title: "V482 : Accueil : la charge de l'atelier en grand",
    items: [
      { t: "Accueil", d: "La charge de l'atelier devient le graphique principal de l'accueil : huit semaines au lieu de quatre, le taux de charge en chiffre, une colonne par semaine, en rouge seulement quand la semaine dépasse la capacité." },
    ],
  },
  {
    id: "2026-11-v481",
    date: "2026-11-22",
    title: "V481 : Accueil : des cadrans plus calmes",
    items: [
      { t: "Accueil", d: "Les cadrans perdent leur décor : le fil « En direct » n'a plus de pastille colorée devant chaque ligne, les initiales des personnes sont sur fond neutre, et les cadrans que le bloc principal dit déjà (prochains départs, mentions) ne sont plus affichés d'office. La couleur reste là où elle signale un retard ou un problème." },
    ],
  },
  {
    id: "2026-11-v480",
    date: "2026-11-22",
    title: "V480 : Accueil : un bloc principal en tête",
    items: [
      { t: "Accueil", d: "L'accueil s'ouvre sur un bloc principal : à gauche ce qui vous attend, les demandes les plus urgentes d'abord ; à droite le prochain départ, avec le nombre de jours, la date et le chemin de la machine de l'arrivée au départ." },
    ],
  },
  {
    id: "2026-11-v479",
    date: "2026-11-22",
    title: "V479 : Cloche : plus légère, et une notification vue ne revient plus",
    items: [
      { t: "Cloche", d: "Le panneau s'ouvre sur l'essentiel : deux lignes par notification, et le détail quand on clique sur la phrase. Six notifications au plus d'un coup. Une demande marquée « Vu » ne revient plus quand son texte change ; elle ne revient que si un nouveau PJ s'y ajoute. La cloche a une nouvelle icône, pleine quand quelque chose vous attend." },
    ],
  },
  {
    id: "2026-11-v478",
    date: "2026-11-22",
    title: "V478 : Accueil : des cadrans sur fond neutre",
    items: [
      { t: "Accueil", d: "Les cadrans de l'accueil n'ont plus de fond coloré. La couleur reste là où elle renseigne : le liseré du haut, les plaques de PJ, les pastilles et les chiffres en retard." },
    ],
  },
  {
    id: "2026-11-v477",
    date: "2026-11-22",
    title: "V477 : Cloche : des notifications refaites",
    items: [
      { t: "Cloche", d: "Le panneau des notifications est refait : un seul fil, avec ce qui est à valider en tête puis les jours ; une pastille par nature (les initiales de la personne qui vous cite, une icône pour un test ou le planning) ; l'heure à droite ; trois filtres (Tout, À faire, Infos). « Vu » et « Plus tard » sont deux icônes qui apparaissent au survol, et la ligne glisse dehors quand on la marque vue." },
    ],
  },
  {
    id: "2026-11-v476",
    date: "2026-11-22",
    title: "V476 : Menu : rubrique Pilotage, icônes choisies",
    items: [
      { t: "Menu", d: "La rubrique « Gestion » s'appelle maintenant « Pilotage ». Les icônes choisies sont en place : une courbe de mesure pour les Tests, un rotor pour les Turbines, l'euro pour la Finance, un camembert pour les KPI." },
    ],
  },
  {
    id: "2026-11-v475",
    date: "2026-11-22",
    title: "V475 : Menu : Finance, KPI et quatre nouvelles icônes",
    items: [
      { t: "Menu", d: "L'entrée du Cash in s'appelle de nouveau « Finance », et « KPI et retards » devient « KPI ». Quatre icônes changent : un manomètre pour les Tests, une roue à aubes pour les Turbines, des pièces pour la Finance, des barres pour les KPI." },
    ],
  },
  {
    id: "2026-11-v474",
    date: "2026-11-22",
    title: "V474 : Menu : trois entrées renommées",
    items: [
      { t: "Menu", d: "Trois entrées changent de nom pour dire ce qu'on y trouve : « Finance » devient « Cash in », « Pilotage » devient « KPI et retards », « Gestion des accès » devient « Personnes et accès »." },
    ],
  },
  {
    id: "2026-11-v473",
    date: "2026-11-22",
    title: "V473 : Menu : de nouvelles icônes",
    items: [
      { t: "Menu", d: "Chaque entrée du menu a une icône qui dit son métier : fiole pour les Tests, hélice pour les Turbines, casque pour le SAV / MES, boussole pour le Pilotage, clé pour les accès. L'icône de la page ouverte est pleine, pour voir d'un coup d'œil où l'on est." },
    ],
  },
  {
    id: "2026-11-v472",
    date: "2026-11-22",
    title: "V472 : Passport ORC : une entrée à part dans Gestion",
    items: [
      { t: "Passport ORC", d: "La page « Machines ORC » s'appelle maintenant « Passport ORC » et a sa propre entrée dans la rubrique Gestion du menu, avec son icône. Elle n'est plus une sous-page de Projets." },
    ],
  },
  {
    id: "2026-11-v471",
    date: "2026-11-22",
    title: "V471 : SAV / MES dans le sous-titre du site",
    items: [
      { t: "Menu", d: "Le sous-titre du site cite maintenant le SAV / MES : « Ordonnancement · Production · Tests · SAV / MES · Projets · Cash in »." },
    ],
  },
  {
    id: "2026-11-v470",
    date: "2026-11-22",
    title: "V470 : Menu : un panneau flottant en verre",
    items: [
      { t: "Menu", d: "Le menu qui se cache et revient quand la souris touche le bord gauche devient un panneau flottant en verre dépoli, décollé des bords, aux coins arrondis. Épinglé, il reste comme avant." },
    ],
  },
  {
    id: "2026-11-v469",
    date: "2026-11-22",
    title: "V469 : Connexion : échangeurs à plaques, fond vivant, étapes sous le cycle",
    items: [
      { t: "Connexion", d: "Les échangeurs sont des échangeurs à plaques brasées, avec leurs chevrons et leurs quatre piquages. Derrière le cycle, un grand rotor de turbine tourne et s'emballe au démarrage, et un point parcourt le diagramme T-s. Les cinq étapes de la montée en puissance s'affichent en grand sous le cycle, à mesure que la connexion avance." },
    ],
  },
  {
    id: "2026-11-v468",
    date: "2026-11-22",
    title: "V468 : Connexion : échangeurs à serpentin",
    items: [
      { t: "Connexion", d: "Les échangeurs sont redessinés : une calandre translucide laisse voir le tuyau du fluide, et le circuit de la source chaude ou du refroidissement s'enroule autour en serpentin." },
    ],
  },
  {
    id: "2026-11-v467",
    date: "2026-11-22",
    title: "V467 : Connexion : échangeurs, pompe et tuyaux redessinés",
    items: [
      { t: "Connexion", d: "Le cycle est redessiné : tuyaux en volume aux angles arrondis, brides aux raccords, échangeurs à plaques, pompe à roue sur son socle, turbine sur son arbre. Les circuits de la source chaude et du refroidissement sont des tubes pleins. Les diagrammes du fond sont plus marqués." },
    ],
  },
  {
    id: "2026-11-v466",
    date: "2026-11-22",
    title: "V466 : Connexion : on voit le cycle démarrer",
    items: [
      { t: "Connexion", d: "À l'arrêt, le circuit est gris. Quand vous vous connectez, la couleur remonte la tuyauterie depuis la pompe, l'évaporateur se charge, la turbine s'emballe et un cadran au centre monte de 0 à 100 kW. Le fluide file en traits, la tuyauterie chaude s'entoure d'un halo et une onde part du cadran quand le cycle est stabilisé." },
    ],
  },
  {
    id: "2026-11-v465",
    date: "2026-11-22",
    title: "V465 : Écran de connexion : un fond moins vide",
    items: [
      { t: "Connexion", d: "Le fond du cycle est habillé : un rotor de turbine, un diagramme T-s et un diagramme de Mollier, très pâles, occupent les coins restés vides." },
    ],
  },
  {
    id: "2026-11-v464",
    date: "2026-11-20",
    title: "V464 : Cloche : « Vu » et « Plus tard » retirent enfin la ligne",
    items: [
      { t: "Cloche", d: "« ✓ Vu » et « Plus tard » retirent bien la ligne pour les demandes à valider, les affectations aux tests, les projets modifiés et la vidéo. Ces deux boutons ne faisaient plus rien depuis que la cloche se charge à la demande." },
      { t: "Accueil", d: "Dans le menu, « Accueil » est décollé du nom du site." },
    ],
  },
  {
    id: "2026-11-v463",
    date: "2026-11-20",
    title: "V463 : Derniers boutons aux briques communes",
    items: [
      { t: "Planche des briques", d: "Les derniers boutons écrits à part (Modifications, Tests, Turbines, SAV, Commentaires, Manager, Cash in, Gestion des accès, accueil) prennent la forme commune : mêmes boutons, mêmes puces, mêmes choix de vue partout." },
    ],
  },
  {
    id: "2026-11-v462",
    date: "2026-11-20",
    title: "V462 : Liste sans liseré, « Tout marquer vu » réparé, accueil à la reconnexion",
    items: [
      { t: "Liste", d: "Le trait de couleur à gauche de chaque ligne est retiré : la plaque du PJ porte déjà la couleur de l'état." },
      { t: "Cloche", d: "« Tout marquer vu » retire bien toutes les mentions, et plus seulement la dernière." },
      { t: "Connexion", d: "Après une déconnexion puis une reconnexion, vous arrivez sur l'accueil." },
    ],
  },
  {
    id: "2026-11-v461",
    date: "2026-11-20",
    title: "V461 : Mêmes boutons et mêmes en-têtes dans le Planificateur et la Liste",
    items: [
      { t: "Planificateur", d: "Les boutons du Planificateur et les en-têtes de la Liste sont ceux du reste du site. Le choix Semaine / Mois de la charge atelier prend la forme des autres choix de vue." },
    ],
  },
  {
    id: "2026-11-v460",
    date: "2026-11-20",
    title: "V460 : « Annuler » après un changement d'état, une suppression ou un retard",
    items: [
      { t: "Liste", d: "Après un changement d'état, la suppression d'un commentaire, un retard déclaré ou supprimé, le message propose « Annuler » pendant quelques secondes : un clic remet les choses comme avant." },
    ],
  },
  {
    id: "2026-11-v459",
    date: "2026-11-20",
    title: "V459 : Liste : filtres retrouvés et vues enregistrées",
    items: [
      { t: "Liste", d: "Vos filtres sont gardés : vous retrouvez la Liste comme vous l'avez laissée. Le bouton « Vues » dit combien de filtres sont actifs, les remet à zéro et enregistre un affichage sous un nom pour le rappeler d'un clic." },
    ],
  },
  {
    id: "2026-11-v458",
    date: "2026-11-20",
    title: "V458 : Fiche d'un PJ et pages des kits aux briques",
    items: [
      { t: "Fiche d'un PJ", d: "Les onglets, les tuiles, le ruban des étapes, les liens et la croix de la fiche reprennent les éléments communs du site." },
      { t: "Achats / Appro", d: "Les en-têtes des tableaux sont ceux du reste du site." },
      { t: "Turbines", d: "Les en-têtes des tableaux de la production sont ceux du reste du site." },
    ],
  },
  {
    id: "2026-11-v457",
    date: "2026-11-20",
    title: "V457 : Tableaux et Manager : mêmes en-têtes, mêmes boutons",
    items: [
      { t: "Tableaux", d: "Les tableaux de l'accueil, des fiches de tests et du Manager ont les mêmes en-têtes que le reste du site." },
      { t: "Manager", d: "Les boutons et les filtres du Manager et de l'accueil reprennent ceux du site." },
    ],
  },
  {
    id: "2026-11-v456",
    date: "2026-11-20",
    title: "V456 : Calendrier, Gantt, Liste, Turbines : mêmes boutons",
    items: [
      { t: "Planning", d: "La Liste, le Gantt et le Calendrier ont maintenant les mêmes boutons et les mêmes filtres : choix de vue, zoom, « Aujourd'hui », « Par projet », « Planning initial »." },
      { t: "Turbines", d: "Les boutons de la page Turbines reprennent ceux du reste du site." },
    ],
  },
  {
    id: "2026-11-v455",
    date: "2026-11-20",
    title: "V455 : Fiche d'un PJ : boutons du site",
    items: [
      { t: "Fiche d'un PJ", d: "Les boutons de la fiche (retard, liste de colisage, bilan, commentaires) ont la même forme que partout ailleurs dans le site." },
    ],
  },
  {
    id: "2026-11-v454",
    date: "2026-11-20",
    title: "V454 : Connexion : la carte Google ne cache plus le cycle",
    items: [
      { t: "Connexion", d: "La connexion passe par une petite carte Google en haut à droite, au lieu d'une grande fenêtre au milieu de l'écran. Le cycle est à gauche et reste visible." },
    ],
  },
  {
    id: "2026-11-v453",
    date: "2026-11-20",
    title: "V453 : Nouveautés : le journal",
    items: [
      { t: "Nouveautés", d: "Cette fenêtre a changé : les nouveautés sont rangées par page du site, avec un bouton « Voir » qui y mène." },
    ],
  },
  {
    id: "2026-11-v452",
    date: "2026-11-20",
    title: "V452 : On arrive sur l'accueil",
    items: [
      { t: "Accueil", d: "À l'ouverture du site, vous arrivez toujours sur l'accueil. Son titre est dans la barre du haut, comme sur les autres pages : plus d'espace perdu en haut." },
    ],
  },
  {
    id: "2026-11-v451",
    date: "2026-11-20",
    title: "V451 : Messages avec « Annuler »",
    items: [
      { t: "Messages", d: "Après « Fait » sur une demande ou « Vu » sur une notification, le message en bas à droite propose « Annuler » pendant quelques secondes." },
    ],
  },
  {
    id: "2026-11-v450",
    date: "2026-11-20",
    title: "V450 : Écran de connexion : le cycle ORC",
    items: [
      { t: "Connexion", d: "Nouvel écran : la connexion à gauche, un cycle ORC animé à droite. Le cycle démarre quand vous cliquez « Continuer avec Google » et se stabilise quand vous êtes connecté." },
    ],
  },
  {
    id: "2026-11-v449",
    date: "2026-11-20",
    title: "V449 : Fond, mode sombre, plaques et mouvement",
    items: [
      { t: "Fond des pages", d: "Le quadrillage est plus large et plus pâle. Toutes les pages l'ont maintenant, avec leur motif." },
      { t: "Mode sombre", d: "Le fond n'est plus noir mais anthracite, avec les cartes un ton au-dessus." },
      { t: "Plaques de PJ", d: "Le bord gauche d'une plaque prend la couleur de l'état de la machine, sur toutes les pages." },
      { t: "Mouvement", d: "Une page arrive plus nettement, et ses blocs se suivent." },
    ],
  },
  {
    id: "2026-11-v448",
    date: "2026-11-20",
    title: "V448 : Résumé du matin par e-mail",
    items: [
      { t: "Résumé du matin", d: "Du lundi au vendredi à 7 h 30, chaque personne qui a une demande ouverte reçoit un e-mail : ses demandes, les retards en tête, puis les débuts de tests et les départs de la semaine. À activer dans Réglages › Version et usage." },
    ],
  },
  {
    id: "2026-11-v447",
    date: "2026-11-20",
    title: "V447 : Bilan de fin de PJ et liste de colisage",
    items: [
      { t: "Fiche d'un PJ", d: "Deux documents à imprimer : « Bilan de fin de PJ » (dates, retards et leurs causes, tests, RAI, demandes) et « Liste de colisage » (la machine en première ligne, puis les colis à remplir)." },
    ],
  },
  {
    id: "2026-11-v446",
    date: "2026-11-20",
    title: "V446 : Planificateur : durées constatées dans les modèles",
    items: [
      { t: "Planificateur", d: "Dans « Modèles par gamme », chaque gamme affiche les durées constatées sur ses machines expédiées. « Reprendre le constaté » les met dans le modèle." },
    ],
  },
  {
    id: "2026-11-v445",
    date: "2026-11-20",
    title: "V445 : KPI : qualité des tests et fiabilité du planning",
    items: [
      { t: "KPI", d: "Nouvelle sous-page « Qualité et fiabilité » : part des tests réussis du premier coup, par gamme, et part des jalons tenus par rapport au planning initial, par étape." },
    ],
  },
  {
    id: "2026-11-v444",
    date: "2026-11-20",
    title: "V444 : Usage du site",
    items: [
      { t: "Usage du site", d: "Le site compte les pages ouvertes, par poste et par semaine, sans enregistrer de nom. Le tableau est dans Réglages › Version et usage (propriétaire)." },
    ],
  },
  {
    id: "2026-11-v443",
    date: "2026-11-20",
    title: "V443 : Audit : Cash in, rapports, exports",
    items: [
      { t: "Cash in", d: "Textes plus lisibles (12 px au moins, plus de majuscules), cases à cocher et boutons plus grands. Au téléphone, la page s'ouvre sur « Cash par mois »." },
      { t: "Exports Excel", d: "Le planning exporté contient la colonne « Début prod ». Les exports s'impriment avec un titre, la date et le numéro de page." },
      { t: "Rapports", d: "Le RAI et le dossier machine s'impriment en caractères plus gros. Le PowerPoint des chefs de projet n'a plus de texte sous 9 points." },
      { t: "SAV", d: "Sur tablette et téléphone, les cases du calendrier des disponibilités sont plus larges." },
    ],
  },
  {
    id: "2026-11-v442",
    date: "2026-11-20",
    title: "V442 : Cloche : « Vu » fait disparaître la notification",
    items: [
      { t: "Cloche", d: "Une notification marquée « Vu » quitte la liste. Il n'y a plus que deux boutons : « Vu » et « Plus tard ». Les notifications vues restent 30 jours dans « Vues », en bas." },
      { t: "Demandes", d: "Côté demandeur : « Relancer » remet la demande dans la cloche de la personne, « Annuler » la retire. « Ouvrir la RAI » ouvre la RAI de la machine." },
    ],
  },
  {
    id: "2026-11-v441",
    date: "2026-11-20",
    title: "V441 : Demandes : cloche, accueil et fiche d'un PJ",
    items: [
      { t: "Cloche", d: "Une demande dont l'échéance est dépassée revient dans la cloche, avec un lien vers la page Demandes." },
      { t: "Accueil", d: "Nouveau widget « Mes demandes » : ce qu'on attend de vous, par échéance. Il se masque quand il n'y a rien." },
      { t: "Fiche d'un PJ", d: "Une pastille indique les demandes ouvertes de la machine et ouvre la page Demandes." },
    ],
  },
  {
    id: "2026-11-v440",
    date: "2026-11-20",
    title: "V440 : Demandes : ce qu'on attend de vous, sur une page",
    items: [
      { t: "Demandes", d: "Nouvelle page (menu Opérations) : à gauche ce qu'on vous demande, à droite ce que vous avez demandé, par échéance, les retards en tête." },
      { t: "Commentaires", d: "Quand vous taguez quelqu'un avec @, une échéance est proposée (3 jours ouvrés). « Simple mention, sans échéance » garde le fonctionnement d'avant." },
      { t: "RAI", d: "Chaque action du plan d'action peut recevoir une échéance et une personne ; elle apparaît dans les Demandes de cette personne, ou de tout le pôle." },
      { t: "Personnes et rôles", d: "Une liste « Pôle » par personne, pour recevoir les actions de RAI de son pôle." },
    ],
  },
  {
    id: "2026-11-v439",
    date: "2026-11-20",
    title: "V439 : PV de tests : un seul nom",
    items: [
      { t: "PV de tests", d: "Le document ouvert par « PV de tests (PDF) » s'intitule maintenant « PV de tests », comme son bouton." },
    ],
  },
  {
    id: "2026-11-v438",
    date: "2026-11-20",
    title: "V438 : PV de tests : adresse du site",
    items: [
      { t: "PV de tests", d: "Le pied du PV porte la même adresse que le reste du site : 43, avenue de Boisbaudran, 13015 Marseille." },
    ],
  },
  {
    id: "2026-11-v437",
    date: "2026-11-20",
    title: "V437 : Audit : derniers points",
    items: [
      { t: "Tablette et téléphone", d: "Boutons et champs plus hauts au doigt (40 px). Sur l'accueil au téléphone, les quatre premiers widgets puis « Tout afficher »." },
      { t: "Gestion des accès", d: "Les sous-pages de chaque page sont repliées ; un lien les ouvre et dit si certaines sont réglées à part." },
      { t: "Calendrier", d: "Le nom d'une barre commencée avant la partie affichée reste lisible au bord de l'écran." },
    ],
  },
  {
    id: "2026-11-v436",
    date: "2026-11-20",
    title: "V436 : Audit, lot 4 : le Cockpit au téléphone",
    items: [
      { t: "Liste au téléphone", d: "Une carte par machine : n° de PJ, projet, état, avancement, départ et écart. Plus de tableau à faire glisser de côté." },
      { t: "Calendrier au téléphone", d: "Le mois s'affiche en liste, un jour par ligne : les jalons sont écrits en clair avec le n° de PJ entier, puis les machines au banc et en production." },
      { t: "Passeport, cloche, Manager", d: "Le passeport d'une machine prend toute la largeur. Dans la cloche, « Vu · Traité · Plus tard » passent sous le message. La seconde barre d'onglets du Manager est retirée." },
    ],
  },
  {
    id: "2026-11-v435",
    date: "2026-11-20",
    title: "V435 : Audit, lot 5 : site plus léger au démarrage",
    items: [
      { t: "Démarrage plus léger", d: "Le site charge moins de code à l'ouverture : la fiche d'un PJ et la cloche ne sont téléchargées qu'au moment où on les ouvre (elles sont préparées en arrière-plan deux secondes après la connexion)." },
    ],
  },
  {
    id: "2026-11-v434",
    date: "2026-11-20",
    title: "V434 : Audit, lots 2 et 3 : Liste, accueils Achats et SAV",
    items: [
      { t: "Liste", d: "Plus de colonnes visibles sur un écran d'ordinateur : la Liste se resserre avant de masquer une colonne. Les dates de tests n'écrivent l'année qu'une fois. Le « ＋ » d'ajout d'une visite client ou NOBO n'apparaît qu'au survol de la ligne." },
      { t: "Accueils Achats et SAV / MES", d: "Ces deux postes ont leur accueil : commandes en retard et livraisons attendues pour les Achats ; tickets ouverts, interventions à venir et demandes des chefs de projet pour le SAV." },
      { t: "Accueil", d: "Une liste déroulante « Voir l'accueil de » remplace les onze pastilles. Un cadre sans contenu tient sur une ligne." },
      { t: "Petits points", d: "Fiche d'un PJ : les cinq dates sur une ligne. SAV : bouton « Étape suivante ». Turbines : le retard n'est plus écrit deux fois. Fiche projet : « non évalué » n'est plus répété sur chaque axe." },
    ],
  },
  {
    id: "2026-11-v433",
    date: "2026-11-20",
    title: "V433 : Audit complet, lot 1 : carte du parc, contrastes, onglets au téléphone",
    items: [
      { t: "Carte du parc SAV", d: "Quitter l'onglet Parc ne provoque plus d'erreur." },
      { t: "Onglets au téléphone", d: "La barre d'onglets du titre (SAV / MES, KPI, Turbines, Réglages, Projets) ne dépasse plus de l'écran : elle défile dans son cadre." },
      { t: "Lisibilité", d: "Textes devenus lisibles : titre du menu dans la Gestion des accès en sombre, pastilles des Compétences SAV, tiret des valeurs vides de la Liste, date du jour du planning des bancs, n° de PJ des bancs d'essai du Planificateur." },
    ],
  },
  {
    id: "2026-11-v432",
    date: "2026-11-19",
    title: "V432 : Production turbines : annulation et rééquilibrage",
    items: [
      { t: "Annuler", d: "Dans Turbines › Production, un bouton « Annuler : … » (ou Ctrl + Z) revient sur la dernière opération, jusqu'aux 20 dernières." },
      { t: "Rééquilibrage", d: "Un arbre dont l'équilibrage n'est pas conforme repart à « Préparation envoi équilibrage », depuis sa fiche ou depuis le contrôle d'une turbine reconditionnée." },
      { t: "Non-conformités", d: "Le n° de PO peut être saisi sur une pièce non conforme et s'affiche dans la liste." },
    ],
  },
  {
    id: "2026-11-v431",
    date: "2026-11-19",
    title: "V431 : Copie de la production vers la bêta : complète",
    items: [
      { t: "Copie vers la bêta", d: "« Copier la production vers la bêta » prend maintenant toutes les données : brouillon du planificateur, compétences SAV, signatures des fiches de tests, images du livret, copies du Cash in… Les documents en échec sont nommés." },
    ],
  },
  {
    id: "2026-11-v430",
    date: "2026-11-19",
    title: "V430 : Pages rechargées seules après une mise à jour du site",
    items: [
      { t: "Mise à jour du site", d: "Une page laissée ouverte pendant une mise à jour du site ne s'arrête plus sur « Loading chunk … failed » : elle se recharge seule une fois, sur la même page." },
    ],
  },
  {
    id: "2026-11-v429",
    date: "2026-11-19",
    title: "V429 : Compétences SAV : chacun ne voit que sa fiche",
    items: [
      { t: "Ma fiche seulement", d: "Dans SAV / MES › Compétences, une personne reliée à une fiche du référentiel ne voit plus que la sienne : pas de vue Équipe, pas de Référentiel, pas les fiches des autres." },
      { t: "Auto-évaluation", d: "Elle modifie son auto-évaluation ; l'évaluation du manager reste visible mais elle ne peut pas la changer." },
      { t: "Manager", d: "Le propriétaire et le responsable SAV (Admin sur SAV, non relié à une fiche) voient toujours toute l'équipe et les auto-évaluations." },
    ],
  },
  {
    id: "2026-11-v428",
    date: "2026-11-19",
    title: "V428 : Cash in : plus de mensualités",
    items: [
      { t: "Cash in", d: "Plus aucune mensualité : le loyer du PJ457 n'est plus réparti mois par mois, chaque jalon compte en une fois dans le Cash in et dans les tableaux Cash par mois et Cash par PJ et par mois." },
    ],
  },
  {
    id: "2026-11-v427",
    date: "2026-11-19",
    title: "V427 : Cash in : mensualités retirées, loyer du PJ457 seulement",
    items: [
      { t: "Mensualités retirées", d: "La colonne « Mensualités » du Cash in est retirée : les jalons se paient de nouveau en une fois." },
      { t: "Loyer du PJ457", d: "Seul le jalon 4 du PJ457 est un loyer : 11 200 € par mois pendant 2 ans (24 mois), à partir du mois qui suit la date du jalon (date de MES), dans Cash par mois et Cash par PJ et par mois." },
    ],
  },
  {
    id: "2026-11-v426",
    date: "2026-11-19",
    title: "V426 : Export de l'avancement : un bouton sur l'accueil du DAF",
    items: [
      { t: "Accueil du DAF", d: "L'export Excel de l'avancement des projets (PJ, nom, avancement global et les 7 phases) est maintenant un seul bouton, sur l'accueil du DAF : tuile « Avancement des projets » avec le nombre de machines et la moyenne." },
      { t: "Retiré ailleurs", d: "Le bouton n'est plus sur la page Finance ni dans la fiche projet." },
    ],
  },
  {
    id: "2026-11-v425",
    date: "2026-11-19",
    title: "V425 : SAV / MES : une personne ne peut plus être sur 2 interventions en même temps",
    items: [
      { t: "Conflits en rouge", d: "Dans le planning des équipes, deux interventions qui se chevauchent pour la même personne apparaissent en rouge sur sa ligne (le survol l'explique)." },
      { t: "Impossible de doubler", d: "On ne peut plus enregistrer une intervention, ni déplacer une barre, si une des personnes (responsable ou appui) est déjà sur une autre intervention à ces dates : le message dit qui, sur quelle intervention et à quelles dates." },
    ],
  },
  {
    id: "2026-11-v424",
    date: "2026-11-19",
    title: "V424 : SAV / MES : demandes sur tous les PJ, refus automatique sans ressource, ma demande en jaune",
    items: [
      { t: "Tous les PJ", d: "Un chef de projet peut demander une intervention sur n'importe quel PJ de l'ordo ou du parc SAV (les anciens compris), ses PJ en tête de liste ; un PJ qui n'existe pas encore peut être saisi : la demande arrive marquée « nouveau PJ » et le responsable SAV / MES la valide ou non." },
      { t: "Refus automatique", d: "Si un des jours demandés n'a plus de ressource (équipes complètes ou réservations fermées), la demande ne peut pas être envoyée : le message dit lesquels et propose de raccourcir la demande ou de changer de date." },
      { t: "Ma demande", d: "Une demande envoyée apparaît en jaune hachuré « Ma demande · PJ… » sur la ligne SAV / MES du calendrier, jusqu'à la réponse." },
    ],
  },
  {
    id: "2026-11-v423",
    date: "2026-11-19",
    title: "V423 : Avancement global ORC pondéré, export Excel pour le DAF, retour vers le passé dans les calendriers",
    items: [
      { t: "Avancement global", d: "L'avancement global d'une machine est calculé : KOM 5 %, Design 20 %, Achats et approvisionnements 20 %, Fabrication et assemblage atelier 25 %, FAT 10 %, Livraison et expédition 15 %, MES 5 %. Dans la fiche projet, le détail des 7 phases s'affiche sous le chiffre et au survol." },
      { t: "Export pour le DAF", d: "« Avancement des projets (Excel) » sur la page Finance (et dans la fiche projet) : PJ, nom du projet, avancement global, puis le détail des 7 phases et l'état de l'ordo." },
      { t: "Passé", d: "Calendrier (Jour, Semaine), Gantt, Planificateur, planning des bancs, planning SAV et disponibilités : on peut maintenant défiler vers le passé (environ 6 mois) ; l'ouverture reste calée sur aujourd'hui." },
    ],
  },
  {
    id: "2026-11-v422",
    date: "2026-11-19",
    title: "V422 : SAV / MES : non dispo et congés, règle des équipes, réservations fermées à T0 + X semaines",
    items: [
      { t: "Disponibilités", d: "Le responsable SAV / MES pose des jours « non dispo » (journée travaillée mais pas d'intervention) et des congés, à la journée ou sur une période ; le jour off de chaque semaine disparaît." },
      { t: "Règle des équipes", d: "Pour un chef de projet : au moins une équipe libre (2 personnes) = réservable sans message ; une seule personne libre (3 sur 4 en intervention) = possible sous réserve d'acceptation ; personne de libre (les 2 équipes prises) = complet." },
      { t: "Réservations fermées", d: "Le responsable SAV règle « Réservations fermées sur les N prochaines semaines » : jusque-là, les jours sont grisés pour les chefs de projet (ex. le 19/11 avec 4 semaines : réservable à partir du 17/12)." },
    ],
  },
  {
    id: "2026-11-v421",
    date: "2026-11-19",
    title: "V421 : Cash in : statut « payé » forcé (projets EPC)",
    items: [
      { t: "Payé (forcé)", d: "Dans le tableau des jalons du Cash in, la colonne Statut a une case « payé » : elle marque le jalon « Payé (forcé) » sans demander de montant ni de date (utile pour les projets EPC)." },
      { t: "Effets", d: "Un jalon payé (forcé) sort des suivis : plus d'alerte, plus dans le prévisionnel, Cash par mois, Cash par PJ et par mois, la fiche du lundi, ni dans le widget « Livrables Produit » de l'accueil." },
    ],
  },
  {
    id: "2026-11-v420",
    date: "2026-11-19",
    title: "V420 : Retour en haut de la première sous-page, Cash par PJ et par mois, paiements mensuels, planificateur allégé et buffers",
    items: [
      { t: "Navigation", d: "Quand on revient sur une page par le menu, elle s'ouvre sur sa première sous-page, tout en haut." },
      { t: "Cash par PJ et par mois", d: "Les cases en retard (encaissement prévu dépassé, non reçu) sont en rouge ; le survol et les fenêtres de détail donnent le nom du projet à côté du n° de PJ." },
      { t: "Paiements mensuels", d: "Nouvelle colonne « Mensualités » dans les jalons : un jalon payé chaque mois (ex. loyer sur 2 ans) se répartit, à parts égales, un mois après l'autre à partir de son encaissement prévu, dans Cash par mois et Cash par PJ et par mois." },
      { t: "Planificateur", d: "La ressource (atelier, testeur) n'est plus affichée ; l'ajout de tâche tient sur une ligne fine « ＋ tâche »." },
      { t: "Packing", d: "Décaler un départ n'allonge plus le packing dans le Gantt ni le Calendrier : le packing s'arrête à sa fin, l'attente jusqu'au départ est hachurée." },
      { t: "Buffers", d: "Modèles par gamme : un buffer (jours ouvrés) pour la production et pour les tests. Il est dessiné en hachuré après la tâche ; « Buffers pris en compte » (menu Affichage) allonge les tâches et décale les dates suivantes." },
    ],
  },
  {
    id: "2026-11-v419",
    date: "2026-11-19",
    title: "V419 : Achats / Appro : délai de commande et délai de transport séparés dans le Gantt",
    items: [
      { t: "Gantt des achats", d: "Pour chaque PO, la barre réelle est coupée en deux : la commande (barre pleine, de la date de commande à la fin de la PO chez le fournisseur), puis le transport (barre hachurée, les jours ouvrés de transport du fournisseur jusqu'à la livraison prévue). Sous la jonction : « PO 29/01 · +5 j transport »." },
      { t: "Couleurs", d: "Vert si la livraison arrive à temps, rouge si elle arrive après la livraison cible, comme avant ; au survol, chaque partie donne ses dates et sa durée." },
    ],
  },
  {
    id: "2026-11-v418",
    date: "2026-11-19",
    title: "V418 : Accueil plus vivant : fil « En direct », la journée, visages et tuiles colorées",
    items: [
      { t: "En direct", d: "Nouveau cadran : ce qui vient de se passer, mis à jour en temps réel — tests réussis ou en échec, commentaires, publications du planning, transports. Ce qui arrive pendant qu'on regarde s'éclaire un instant ; un clic ouvre la fiche du PJ (ou la demande ClickUp)." },
      { t: "La journée", d: "Aujourd'hui, demain et le jour ouvré suivant : machines au banc, arrivées, fins de production, départs, visites client et NOBO, enlèvements et livraisons." },
      { t: "Visages", d: "« Au banc et cette semaine » montre chaque testeur avec sa machine et l'avancement de ses tests ; « À surveiller » montre les retards sur l'initial et les transports en attente avec leur responsable." },
      { t: "Tuiles colorées", d: "Chaque tuile de l'accueil prend la teinte pâle de son étape ; le prochain départ a un anneau de compte à rebours ; « Aujourd'hui » montre en production, au banc et en retard." },
    ],
  },
  {
    id: "2026-11-v417",
    date: "2026-11-19",
    title: "V417 : Accueil chaque matin, « Ma vue », transports des PJ suivis, chiffres SAV allégés",
    items: [
      { t: "Accueil", d: "Chaque jour, la première ouverture du Cockpit arrive sur l'accueil. L'entrée « Aujourd'hui » s'appelle maintenant « Accueil » et se trouve en tête du menu, hors de la rubrique Opérations." },
      { t: "Demandes de transport", d: "Le cadran ne montre plus que les demandes des PJ de l'ordo ou du parc SAV (plus les envois de stock ou hors projet)." },
      { t: "SAV / MES", d: "Les chiffres (tickets ouverts, haute priorité, interventions à planifier, demandes, coût) ne s'affichent plus que sur Tickets et Interventions." },
    ],
  },
  {
    id: "2026-11-v416",
    date: "2026-11-19",
    title: "V416 : Demandes de transport : camion, avion ou bateau, infos d'envoi et détail au clic",
    items: [
      { t: "Un véhicule sur la frise", d: "Chaque demande de transport montre un camion, un avion ou un bateau : garé en gris à l'étape en cours tant que le colis n'est pas parti, en couleur sur la route, arrivé au bout une fois livré." },
      { t: "Plus d'infos", d: "Sous le trajet : transporteur, colis et conditionnement, poids, incoterm ; étiquettes « hors UE » et « matière dangereuse » avec le code UN ; retard ou avance sur la date souhaitée. En tête : en route, programmés, en consultation, infos demandées, hors UE." },
      { t: "Détail au clic", d: "Un clic sur une demande la déplie : mode, transporteur, colis, poids, incoterm, demandeur et dates souhaitées / prévues / réelles, avec « Ouvrir dans ClickUp » et la fiche du PJ." },
    ],
  },
  {
    id: "2026-11-v415",
    date: "2026-11-19",
    title: "V415 : Passeport : choix rangés par grandeur, plus de référence turbine par gamme",
    items: [
      { t: "Choix rangés", d: "Dans les réglages du passeport et dans la fiche de lancement de fab, les choix (tension, fréquence, régime de neutre, composants) sont rangés par grandeur puis par ordre alphabétique : 400 V, 415 V, 440 V, 480 V, 690 V." },
      { t: "Turbines", d: "Il n'y a plus de référence de roue, d'injecteur ou de bouchages par gamme : le tableau « Turbine : référence par gamme » est retiré et aucun avertissement d'écart n'apparaît plus sur la turbine." },
    ],
  },
  {
    id: "2026-11-v414",
    date: "2026-11-19",
    title: "V414 : Demandes de transport en suivi colis (ClickUp LOGISTIQUE V2)",
    items: [
      { t: "Demandes de transport", d: "Le cadran d'accueil montre chaque demande ClickUp avec sa frise Demande · Consultation · Programmé · En route · Livré, comme un suivi de colis : PJ, trajet, nombre de colis, urgent, date d'enlèvement ou de livraison. Un clic ouvre la demande dans ClickUp." },
      { t: "En tête", d: "Les demandes où la logistique attend des informations du demandeur passent en premier, en rouge, puis les urgentes." },
      { t: "Trois tailles", d: "Moyen (frise sous le trajet), Bandeau (frise sur la ligne) et Petit (chiffres : en cours, infos demandées, départs programmés, en route)." },
    ],
  },
  {
    id: "2026-11-v413",
    date: "2026-11-19",
    title: "V413 : Suppressions par les admins, transports ClickUp sur l'accueil, machines d'avant l'ordo dans le passeport",
    items: [
      { t: "Suppressions par les admins", d: "SAV / MES : les admins de la page suppriment les demandes d'intervention des chefs de projet (icône corbeille) et une fiche du parc. Achats / Appro : ils suppriment une ligne de PO, même importée d'Odoo (elle ne revient plus à la synchronisation), une fiche machine ou une ligne verrouillée." },
      { t: "Demandes de transport", d: "Nouveau cadran d'accueil « Demandes de transport » : l'avancement des demandes ClickUp (Demande reçue, En consultation, Départ programmé, Infos demandées, Colis ramassé, Colis livré), un clic ouvre la demande dans ClickUp. Le chef de projet voit celles de ses PJ." },
      { t: "Machines d'avant l'ordo", d: "Machines ORC › Passeport : nouveau choix « Avant l'ordo » avec les machines du parc SAV qui ne sont pas dans le planning, sans planning ni tests (identité, design, turbine et composants, MES et SAV, historique)." },
    ],
  },
  {
    id: "2026-11-v412",
    date: "2026-11-19",
    title: "V412 : Compétences SAV : une vraie page du Cockpit",
    items: [
      { t: "Compétences SAV", d: "La page Compétences de SAV / MES fonctionne désormais comme les autres pages du Cockpit : mêmes boutons, mêmes tableaux, clair et sombre, plus de cadre à part." },
      { t: "Trois vues", d: "Équipe (un radar par personne, situation par catégorie, tableau détaillé, « Figer le trimestre »), Fiche (radar, catégories, compétences niveau par niveau : auto-évaluation et manager, objectifs − / +) et Référentiel (personnes, comptes reliés, catégories, niveaux, compétences)." },
      { t: "Chacun sa fiche", d: "Une personne reliée à son compte voit sa fiche et fait son auto-évaluation ; le responsable SAV voit toute l'équipe." },
    ],
  },
  {
    id: "2026-11-v411",
    date: "2026-11-19",
    title: "V411 : Compétences SAV : l'enregistrement fonctionne",
    items: [
      { t: "Compétences SAV", d: "L'enregistrement était refusé (« Unsupported field value: a custom Object object ») : c'est corrigé, les personnes, catégories et évaluations s'enregistrent." },
    ],
  },
  {
    id: "2026-11-v410",
    date: "2026-11-18",
    title: "V410 : Passeport en livre plus premium, documents en pop-up, Machines ORC sans chargement",
    items: [
      { t: "Pages", d: "Chaque page a sa colonne de gauche (grand numéro, titre, état, avancement) et son contenu sur le reste de la largeur ; la couverture est en grand." },
      { t: "Documents en pop-up", d: "La fiche de lancement de fab et le RAI s'ouvrent dans une fenêtre au-dessus du passeport, sur la première rubrique ; on passe à la rubrique suivante en bas, × ou Échap pour fermer." },
      { t: "Machines ORC", d: "On arrive en haut de la page, sans « Chargement du passeport »." },
    ],
  },
  {
    id: "2026-11-v409",
    date: "2026-11-18",
    title: "V409 : Passeport en livre : flèches à portée, pages sur toute la largeur",
    items: [
      { t: "Navigation", d: "Les flèches et le numéro de page sont à côté du n° de PJ, et deux grandes flèches se tiennent au bord de la page." },
      { t: "Pages pleines", d: "Les pages occupent toute la largeur : listes sur deux colonnes, rubriques de la fiche de lancement de fab et sections du RAI en cartes qui ouvrent directement la bonne rubrique." },
    ],
  },
  {
    id: "2026-11-v408",
    date: "2026-11-18",
    title: "V408 : Passeport machine en livre : on tourne les pages de gauche à droite",
    items: [
      { t: "Un livre", d: "Le passeport se feuillette : une couverture puis une page par phase. On tourne les pages au doigt ou à la souris (la page suit le geste), au pavé tactile, avec ‹ › ou les flèches du clavier ; les puces emmènent directement à une page." },
      { t: "Modifier", d: "Chaque page est une liste : un appui ouvre une feuille par le bas avec les choix ; on la tire vers le bas pour la fermer." },
      { t: "Fiche de lancement de fab et RAI", d: "Ce sont des pages qui s'ouvrent : la fiche de lancement de fab en 8 rubriques, le RAI avec ses photos et ses composants déjà remplis par Achats, Turbines et la fiche du chef de projet." },
    ],
  },
  {
    id: "2026-11-v407",
    date: "2026-11-18",
    title: "V407 : Menu de gauche : sous-pages d'Achats / Appro et Compétences dans SAV / MES",
    items: [
      { t: "Menu", d: "Achats / Appro montre ses sous-pages dans le menu de gauche (Projets, Synthèse Appro, PO, Fournisseurs, Articles, Nomenclatures, Configuration, Réglages) ; SAV / MES y gagne Compétences." },
    ],
  },
  {
    id: "2026-11-v406",
    date: "2026-11-18",
    title: "V406 : Passeport : les clics marchent de nouveau ; Compétences SAV au format du site",
    items: [
      { t: "Passeport", d: "Plus aucun clic ne répondait (vu sur la bêta) : les petits boutons « Retirer » des choix électriques des Réglages du passeport avaient une zone de clic invisible qui couvrait toute la page. C'est corrigé partout sur le site." },
      { t: "Compétences SAV", d: "La page reprend le format du Cockpit : polices, couleurs (clair et sombre), boutons et rayons du site, sans majuscules." },
    ],
  },
  {
    id: "2026-11-v405",
    date: "2026-11-18",
    title: "V405 : SAV / MES › Compétences : la matrice des compétences de l'équipe SAV dans le Cockpit",
    items: [
      { t: "Compétences SAV", d: "Nouvel onglet Compétences dans SAV / MES : matrice équipe × catégories, fiche de chacun (radar, niveaux, objectifs par trimestre), référentiel modifiable." },
      { t: "Qui voit quoi", d: "Le responsable SAV gère toute l'équipe ; chaque technicien relié à son compte voit sa fiche et fait son auto-évaluation. Les évaluations ne sont pas visibles des autres comptes." },
    ],
  },
  {
    id: "2026-11-v404",
    date: "2026-11-18",
    title: "V404 : Passeport complet de la machine, fiche de lancement de fab et réglages du passeport",
    items: [
      { t: "Passeport complet", d: "Toute la vie de la machine sur une seule page qui se lit de haut en bas : arrivée dans l'outil, design (infos client), appro / achats, fabrication et turbine, tests, RAI, départ, MES et SAV, photos, historique. Chaque valeur dit d'où elle vient." },
      { t: "Fiche de lancement de fab", d: "Dans la phase Fabrication : vos rubriques habituelles avec OK / NOK, ce que le Cockpit sait déjà rempli tout seul (certification, dimensions et poids de la gamme, dates), choix électriques et composants à toucher, injecteur à 8 trous à boucher d'un clic, part des pièces arrivées, quatre signatures, export PDF." },
      { t: "Réglages du passeport", d: "Remplace « Standards par gamme » : composants en cartes (ajouter, retirer, optionnels « Non requis », suivis par Achats), référence turbine, dimensions et poids par gamme, choix électriques. La référence d'une gamme n'est plus qu'un avertissement." },
    ],
  },
  {
    id: "2026-11-v403",
    date: "2026-11-18",
    title: "V403 : Passeport machine — les clics marchent de nouveau",
    items: [
      { t: "Passeport", d: "Plus aucun clic ne répondait dans le passeport d'une machine : une zone de clic invisible du bouton « SAV » des phases couvrait toute la page. C'est corrigé." },
    ],
  },
  {
    id: "2026-11-v402",
    date: "2026-11-18",
    title: "V402 : Passeport machine — plus de page figée, panneau de modification clair, lecture seule annoncée",
    items: [
      { t: "Passeport fiable", d: "Une donnée inattendue des turbines, des tests, du SAV ou des achats n'empêche plus le passeport de s'afficher ; en cas d'erreur, seul le passeport de la machine affiche le message et un bouton « Réessayer »." },
      { t: "Modifier une valeur", d: "Un clic sur une valeur (crayon au survol) ouvre un panneau sous la ligne : libellés visibles, propositions, « Revenir au standard » ou « Effacer » ; Entrée enregistre, Échap annule." },
      { t: "Lecture seule", d: "Sans droit de modification, la pastille « Lecture seule » s'affiche et un clic explique pourquoi, au lieu de ne rien faire." },
    ],
  },
  {
    id: "2026-11-v401",
    date: "2026-11-18",
    title: "V401 : Passeport machine — Tests et SAV / MES y écrivent, RAI dans la fiche de tests, dossier machine en PDF, « À traiter » regroupé",
    items: [
      { t: "Tests → passeport", d: "Le livret de configuration, la checklist de debug, les fréquences, les vibrations et les tests FAT remontent dans le passeport ; un problème, une fréquence hors plage ou un test en échec passe dans « À traiter »." },
      { t: "MES et SAV → passeport", d: "Date de mise en service, dernière intervention et tickets ouverts ; dans une intervention SAV, « Pièces changées (passeport) » : une fois l'intervention réalisée, la nouvelle pièce devient la valeur réelle de la machine." },
      { t: "RAI et dossier", d: "Le RAI est la 7e étape de la fiche de tests (le même que dans le passeport). « Dossier machine (PDF) » assemble la configuration, le RAI et les photos. « À traiter » regroupe les achats par scope et les valeurs de design à compléter." },
    ],
  },
  {
    id: "2026-11-v400",
    date: "2026-11-18",
    title: "V400 : Achats / Appro — transport en jours ouvrés (PO et rétro-planning), « Livré sans PO » pour le responsable achats, option retirée = à préciser",
    items: [
      { t: "Transport en jours ouvrés", d: "Le LT transport d'un fournisseur s'ajoute en jours ouvrés à la date de livraison d'une PO (date chez le fournisseur) : la livraison prévue tient compte du transport. Sans PO, le rétro-planning retire aussi le transport en jours ouvrés." },
      { t: "Livré sans PO", d: "« Marquer livré sans PO » est ouvert au responsable achats (admin de la page Achats), plus seulement au propriétaire." },
      { t: "Options à préciser", d: "Une option retirée après la configuration (choix retiré ou option facultative décochée) remet la fiche en « Options à préciser » jusqu'à un nouveau choix." },
    ],
  },
  {
    id: "2026-11-v399",
    date: "2026-11-18",
    title: "V399 : Passeport machine allégé — « À traiter » en tête, groupes repliés, une ligne par élément",
    items: [
      { t: "À traiter d'abord", d: "En tête du passeport, seulement ce qui cloche : réel différent du prévu, achats en retard ou à commander, valeurs du design à définir." },
      { t: "Plus léger", d: "Les sous-ensembles (Identité, Turbines, Skid, Électrique…) sont repliés avec leur avancement et leurs alertes ; une ligne par élément (prévu, réel, état), la source au survol ; les phases tiennent sur une ligne." },
      { t: "Navigation", d: "Passeport, RAI, Photos et Historique en onglets à droite du nom de la machine ; la liste des machines montre la phase en cours et un point rouge en cas d'alerte." },
    ],
  },
  {
    id: "2026-11-v398",
    date: "2026-11-18",
    title: "V398 : Le RAI, feu vert du départ — Liste, fiche d'un PJ, accueil, passage à « Expédiée »",
    items: [
      { t: "Liste", d: "À côté de la date de départ : « RAI ✓ » quand le RAI est accepté, « RAI ~ » avec réserves, et « RAI ! » en rouge quand le départ est dans moins de 14 jours sans RAI accepté." },
      { t: "Fiche d'un PJ", d: "Sous les dates : l'état du RAI (à faire, non accepté avec les signatures et actions bloquantes, avec réserves, accepté)." },
      { t: "Accueil et Expédiée", d: "Nouveau widget « RAI avant départ » (départs des 3 semaines sans RAI accepté), sur les accueils chef de projet et direction. Passer une machine en « Expédiée » sans RAI accepté demande une confirmation." },
    ],
  },
  {
    id: "2026-11-v397",
    date: "2026-11-18",
    title: "V397 : Passeport machine — le réel se remplit tout seul depuis Turbines et Achats / Appro (lots 2 et 3)",
    items: [
      { t: "Turbines", d: "Le passeport reprend les turbines allouées et installées, la roue et l'injecteur réellement posés depuis Turbines › Besoins ; une roue différente de la roue prévue est signalée." },
      { t: "Achats", d: "Chaque élément acheté montre l'état de son scope dans la fiche machine d'Achats / Appro : à commander, commandé, livraison en retard, livré, avec les PO." },
      { t: "RAI", d: "Le composant « Turbine » du RAI reprend les n° des turbines du passeport. Une valeur saisie à la main dans le passeport l'emporte toujours." },
    ],
  },
  {
    id: "2026-11-v396",
    date: "2026-11-18",
    title: "V396 : Achats / Appro — retour du kit du responsable achats (fiches reliées à l'ordo par la machine, vue par scope, livré sans PO, fournisseur par défaut du scope)",
    items: [
      { t: "Machine de l'ordo", d: "Le n° de machine d'une fiche se choisit dans l'ordo (une fiche par machine) ; une machine qui disparaît de l'ordo est signalée, la fiche est gardée. Les modèles proposés sont ceux de la famille ORC de la machine." },
      { t: "Vue par scope", d: "Nouvelle vue « Par scope » d'une fiche machine, avec les scopes N2 masquables." },
      { t: "Régularisations", d: "« Marquer livré sans PO » (propriétaire de la page) ; fournisseur par défaut d'un scope pour une ligne sans article ; un choix d'option peut être retiré." },
    ],
  },
  {
    id: "2026-11-v395",
    date: "2026-11-18",
    title: "V395 : Photos des machines aux étapes clés (passeport et RAI), rangées dans Firebase Storage",
    items: [
      { t: "Photos aux étapes clés", d: "Passeport › Photos : pour chaque étape (réception du skid, montage mécanique et électrique, tests, RAI, packaging, MES, SAV), les photos attendues, à prendre depuis la tablette ; « ＋ Autre photo » pour le reste." },
      { t: "Dans le RAI", d: "Les photos sont reprises dans le PDF du RAI, par étape." },
      { t: "Légères", d: "Chaque photo est réduite dans le navigateur avant l'envoi (1 600 px), avec une vignette pour l'affichage. Son auteur ou un admin peut la supprimer." },
    ],
  },
  {
    id: "2026-11-v394",
    date: "2026-11-18",
    title: "V394 : Rapport d'acceptation interne (RAI) dans le passeport machine",
    items: [
      { t: "RAI", d: "Le passeport a une phase RAI entre les tests et la MES : identification des composants, documentation, dossier qualité, inspection visuelle (OK / NOK / S.O.), plan d'actions et validation par service, comme le modèle Excel." },
      { t: "Verdict", d: "En tête : « Non acceptée pour départ » tant qu'une action bloquante est ouverte ou qu'un service n'a pas signé, puis « Acceptée avec réserves » ou « Acceptée pour départ »." },
      { t: "Rien à ressaisir", d: "Projet, client, gamme, S/N, version software et numéros de série des composants viennent du planning et du passeport ; un S/N saisi dans le RAI retourne dans le passeport. Un NOK crée une action en un clic. Export PDF." },
    ],
  },
  {
    id: "2026-11-v393",
    date: "2026-11-18",
    title: "V393 : Machines ORC — passeport machine (configuration prévue et réelle, six phases, historique) et standards par gamme",
    items: [
      { t: "Passeport machine", d: "Manager › Projets › Machines ORC › Passeport : pour chaque machine, la configuration prévue (standard de la gamme et écarts) et ce qui est réellement sur la machine, avec la phase, la source et l'auteur de chaque valeur, et l'historique." },
      { t: "Six phases", d: "En tête du passeport, l'avancement du design, de l'appro, de la fabrication, des tests, de la MES et du SAV ; un clic sur une phase montre ce qu'elle renseigne." },
      { t: "Standards par gamme", d: "La valeur standard de chaque élément par gamme, ses choix possibles, la phase qui renseigne le réel et le suivi achat / turbines. Import du « Tableau configuration machines » (Excel), sans écraser ce qui est déjà saisi." },
    ],
  },
  {
    id: "2026-11-v392",
    date: "2026-11-18",
    title: "V392 : Accueil d'un chef de projet — tous les widgets ne comptent que ses PJ",
    items: [
      { t: "Mes PJ seulement", d: "Sur l'accueil d'un chef de projet, les chiffres clés, les départs, le parcours et tous les widgets (Cash in compris) ne comptent que ses PJ, en cours et expédiés." },
    ],
  },
  {
    id: "2026-11-v391",
    date: "2026-11-18",
    title: "V391 : Accueil — le « − » ferme tous les widgets ; courbe annuelle du Cash in et widgets pour la direction",
    items: [
      { t: "Fermer un widget", d: "Le « − » ferme maintenant aussi les grands widgets : à l'appui, la tuile rétrécissait et le bouton glissait sous le doigt ou la souris." },
      { t: "Courbe du Cash in", d: "Nouveau widget « Cash in de l'année » : encaissements cumulés face à l'initial, prévu jusqu'à la fin de l'année, retards de paiement." },
      { t: "Pour la direction", d: "Nouveaux widgets « Cash in du mois » (encaissements et factures face à l'initial, mois en cours et suivant), « Retards du Cash in », « Départs du trimestre » (expédiés, prévus, initial) et « Départs à l'heure » (90 derniers jours). Ajoutés aux accueils Direction et DAF par défaut." },
    ],
  },
  {
    id: "2026-11-v390",
    date: "2026-11-17",
    title: "V390 : Livret de configuration ORC — pas à pas, une étape à la fois, OK ou Problème en un geste",
    items: [
      { t: "Une étape à la fois", d: "Le livret s'ouvre en plein écran sur la première étape à faire : le titre et la consigne en grand, l'image du manuel à droite, l'avancement de chaque chapitre en haut." },
      { t: "Un seul geste", d: "« OK, suivante » valide l'étape et passe à la suivante ; « Problème » la marque et demande ce qui a été constaté. Plus de case « Étape validée » à cocher en plus. Au clavier : O, P, ← →." },
      { t: "Sommaire", d: "Le bouton « Sommaire » ouvre la liste des étapes, les filtres, la synthèse des problèmes, les exports et la reprise d'une session." },
    ],
  },
  {
    id: "2026-11-v389",
    date: "2026-11-17",
    title: "V389 : Calendrier et Gantt — arrivée et départ en losanges, barre « Tests » juste, départ avant la fin du travail signalé",
    items: [
      { t: "Arrivée en losange", d: "L'arrivée n'est plus une barre « Réception » : un losange bleu clair sur son jour ; la barre commence au début de la production. Calendrier et Gantt." },
      { t: "Tests et Packaging justes", d: "La barre « Tests » s'arrête à la fin des tests (elle allait jusqu'à la fin du packaging) ; le packaging a sa propre barre jusqu'au départ." },
      { t: "Départ trop tôt signalé", d: "Un départ prévu avant la fin des tests ou du packaging a un contour rouge et la mention « avant la fin des tests »." },
      { t: "Gantt", d: "Losange de départ au bout de la barre ; le départ initial devient un losange vide, pour ne plus le confondre avec l'arrivée." },
    ],
  },
  {
    id: "2026-11-v388",
    date: "2026-11-17",
    title: "V388 : Turbines › Besoins — une ligne pleine largeur par besoin, pièces plus grandes, « Tout réduire »",
    items: [
      { t: "Une ligne par besoin", d: "Chaque besoin prend toute la largeur : à gauche le rang, le PJ, ORC ou SAV, la gamme et l'avancement ; au milieu la date du besoin en grand ; à droite les pièces en colonnes." },
      { t: "Pièces plus grandes", d: "Turbine, roue et injecteur passent à 52 px de haut, sur deux lignes : la référence en grand, l'état dessous." },
      { t: "Réduire", d: "Chaque ligne se réduit avec sa flèche ; « Tout réduire » / « Tout déplier » dans la barre. Le choix est gardé sur le poste." },
    ],
  },
  {
    id: "2026-11-v387",
    date: "2026-11-17",
    title: "V387 : Turbines › Besoins — cartes repliables, date et gamme lisibles, ordre de priorité en pop-up",
    items: [
      { t: "Cartes repliables", d: "Chaque carte de besoin se replie : en tête, le rang, le PJ, ORC ou SAV, la gamme en clair (« 2 × 100 kW · 180LT »), la date du besoin en gros avec « dans N j » ou « dépassé de N j », et une barre d'avancement des pièces. Un clic déplie les turbines ; les cartes en retard s'ouvrent seules." },
      { t: "Clair et sombre", d: "Fond de carte neutre avec un liseré à gauche (bleu ORC, violet SAV) au lieu des fonds teintés." },
      { t: "Ordre de priorité", d: "Le numéro de rang ouvre un pop-up à droite avec tout l'ordre de priorité : on touche la ligne où placer le besoin." },
    ],
  },
  {
    id: "2026-11-v386",
    date: "2026-11-17",
    title: "V386 : Plus de « i » à côté des titres ; ORC des demandes SAV closes indiqués sans les rouvrir",
    items: [
      { t: "Titres", d: "La bulle « i » à côté du titre des pages est retirée ; la phrase de la page reste lisible au survol du titre." },
      { t: "Demandes closes", d: "Une demande de turbines SAV close reste visible dans son ticket et son intervention SAV : l'équipe SAV y indique l'ORC de chaque turbine après l'intervention, sans rouvrir la demande. Même chose dans Turbines › Besoins clos." },
    ],
  },
  {
    id: "2026-11-v385",
    date: "2026-11-17",
    title: "V385 : Moins d'espaces perdus, titre de la page Turbines, fiche du lundi plus lisible",
    items: [
      { t: "Outils dans la barre", d: "Dans la Liste, « Affichage », « Export Excel » et « Colonnes » montent dans la barre du haut, à droite du titre : la ligne vide au-dessus du tableau disparaît." },
      { t: "Titre de Turbines", d: "La page Turbines a son titre dans la barre, avec Production / Besoins, les chiffres et l'import." },
      { t: "Fiche du lundi", d: "Le mail ne garde que la courbe de l'année et, en gros, les encaissements et les factures du mois en cours et du mois prochain. Le PDF ajoute des barres de situation par mois, une somme sous chaque tableau, et n'affiche plus les commentaires." },
    ],
  },
  {
    id: "2026-11-v384",
    date: "2026-11-17",
    title: "V384 : Turbines — ORC indiqués par le SAV, extract Excel des besoins",
    items: [
      { t: "ORC côté SAV", d: "Dans un ticket ou une intervention SAV, l'équipe SAV indique l'ORC de chaque turbine des demandes liées (ou laisse « À préciser ») : c'est enregistré tout de suite dans Turbines › Besoins." },
      { t: "Extract des besoins", d: "Turbines › Besoins : « Exporter les besoins (Excel) » donne une ligne par besoin ouvert — type de turbine, nombre, date, SAV ou Prod ORC, roue et injecteur — avec filtres et totaux par type, pour préparer les approvisionnements." },
    ],
  },
  {
    id: "2026-11-v383",
    date: "2026-11-17",
    title: "V383 : Turbines › Besoins — nouvelle demande de turbines SAV (ORC, nombre, liaison, ticket, hypothétique ou confirmée)",
    items: [
      { t: "Demande de turbines SAV", d: "« ＋ Demande de turbines SAV » : le PJ, un ORC ou plusieurs ORC du même PJ, le nombre de turbines, puis l'ORC de chaque turbine (proposé automatiquement) ou « à préciser » si on ne le sait pas encore." },
      { t: "Hypothétique ou confirmée", d: "Chaque demande est hypothétique ou confirmée, et se modifie à tout moment (« modifier » sur la carte), comme la liaison des turbines aux ORC après l'intervention. Une demande hypothétique n'est pas servie par « Remplir automatiquement » et ne déclenche pas d'alerte de retard." },
      { t: "Lien avec le SAV", d: "La demande se lie à un ticket et à une intervention SAV ; le ticket et l'intervention affichent les turbines demandées." },
    ],
  },
  {
    id: "2026-11-v382",
    date: "2026-11-17",
    title: "V382 : Le titre de chaque page monte dans la barre du haut",
    items: [
      { t: "Plus de place", d: "Le titre de la page, ses sous-pages et ses boutons sont maintenant dans la barre du haut, avec le trait de couleur de la page dessous : le contenu commence environ 90 px plus haut." },
      { t: "La phrase de la page", d: "L'explication de chaque page passe dans une bulle « i » à côté du titre (survol, clavier ou doigt)." },
      { t: "Partout", d: "Toutes les pages : Planning, Tests, SAV, Projets, Pilotage, Gestion des accès, Achats, Production turbines… L'accueil garde son « Bonjour »." },
    ],
  },
  {
    id: "2026-11-v381",
    date: "2026-11-17",
    title: "V381 : Menu — rubriques en couleur, sous-pages qui se déplient au clic",
    items: [
      { t: "Rubriques en couleur", d: "Opérations, Gestion et Administration s'écrivent en or dans le menu sombre (bleu-vert dans le clair) : on les distingue des pages." },
      { t: "Sous-pages visibles", d: "Un clic sur une page qui a des sous-pages (Planning, Tests, SAV…) l'ouvre et garde le menu ouvert : ses sous-pages se déplient dessous. Le menu se referme quand on choisit une sous-page ou qu'on le quitte." },
    ],
  },
  {
    id: "2026-11-v380",
    date: "2026-11-17",
    title: "V380 : Cloche — les demandes à valider se marquent vues, se masquent ou se reportent",
    items: [
      { t: "Vu, Masquer, Plus tard", d: "Chaque demande à valider de la cloche (PO en retard, besoins turbine, S/N, réponses SAV…) a maintenant ses boutons : « Vu » la grise, « Masquer » la retire, « Plus tard » la fait revenir demain à 8 h." },
      { t: "Retour automatique", d: "Une demande masquée revient d'elle-même si son contenu change (un nouveau PO en retard, une nouvelle réponse)." },
      { t: "Compte juste", d: "Le nombre rouge de la cloche ne compte plus ce qui a été vu, masqué ou reporté ; « N masquées ou reportées · Afficher » permet de les remettre." },
    ],
  },
  {
    id: "2026-11-v379",
    date: "2026-11-17",
    title: "V379 : SAV — disponibilités de l'équipe (ressources, jours off, congés) ; « possible sous réserve » pour les chefs de projet",
    items: [
      { t: "Disponibilités", d: "Nouvel onglet SAV / MES › Disponibilités (équipe SAV) : cocher qui compte dans les ressources, ses jours off de chaque semaine, et poser des congés ou absences. Calendrier de 12 semaines : un clic sur un jour = jour off, puis congés, puis disponible." },
      { t: "Capacité réelle", d: "Le planning des chefs de projet suit le nombre de personnes réellement disponibles chaque jour, mis à jour tout de suite." },
      { t: "Chefs de projet", d: "Plus de nombre de places : bleu = complet, pointillé = intervention possible sous réserve du type, du lieu et de ce qu'il y a à faire, rien = libre." },
    ],
  },
  {
    id: "2026-11-v378",
    date: "2026-11-17",
    title: "V378 : Menu — rubriques repliables au clic, plus lisibles, bouton « Apparence » nommé",
    items: [
      { t: "Rubriques repliables", d: "Opérations, Gestion et Administration se replient et se déplient d'un clic sur leur nom, écrit plus grand. Rien ne s'ouvre ni ne se ferme au simple passage de la souris." },
      { t: "Dépliage automatique", d: "En allant sur une page dont la rubrique est repliée, elle se rouvre d'elle-même, en douceur. Une rubrique repliée garde ses pastilles de nouveautés." },
      { t: "Apparence", d: "Le bouton palette en bas du menu porte maintenant son nom : « Apparence »." },
    ],
  },
  {
    id: "2026-11-v377",
    date: "2026-11-17",
    title: "V377 : SAV — une seule ligne pour les chefs de projet, créneaux réglés en direct par le responsable SAV",
    items: [
      { t: "Une ligne SAV / MES", d: "Les chefs de projet ne voient plus qu'une ligne : en bleu plein les jours complets, en pointillé les jours déjà réservés où il reste de la place (« 1 place »), et rien quand le jour est libre." },
      { t: "Proposer sa date", d: "Un clic sur un jour libre ou avec de la place ouvre la demande d'intervention ; les jours complets ne sont pas proposés." },
      { t: "Règle des créneaux", d: "Le responsable SAV règle le nombre de ressources disponibles par jour (et des périodes particulières : congés, salon…). C'est enregistré tout de suite ; « Vue chef de projet » montre ce que voient les chefs de projet." },
    ],
  },
  {
    id: "2026-11-v376",
    date: "2026-11-17",
    title: "V376 : Fiche du lundi — mois en cours et mois prochain en listes pratiques, avec les commentaires du Cash in",
    items: [
      { t: "Mois en cours", d: "Trois listes datées : les factures du mois (émises, ou à émettre avec leur retard), les encaissements prévus (les retards en tête) et les encaissements reçus (date, écart de date, montant reçu)." },
      { t: "Mois prochain", d: "Les factures à émettre et les encaissements prévus, avec leur date et s'ils sont déjà facturés." },
      { t: "Commentaires", d: "Sous chaque jalon, l'explication des écarts et les causes du retard saisies dans le Cash in. La première page (l'année) ne change pas." },
    ],
  },
  {
    id: "2026-11-v375",
    date: "2026-11-17",
    title: "V375 : Encaissements — noter un montant reçu différent du montant prévu",
    items: [
      { t: "Montant différent", d: "Dans Cash in › Encaissements, « Montant différent ? » à côté du montant ouvre une case pour noter la somme réellement reçue. Sans y toucher, rien ne change : le jalon est payé au montant prévu." },
      { t: "Écart visible", d: "L'écart s'affiche avant de valider, sur le bouton, dans « Reçus ces 30 jours » et sous le montant dans le tableau complet du Cash in. Le montant de la facture n'est pas modifié." },
      { t: "Totaux justes", d: "L'encaissé du Cash in et de la fiche du lundi compte la somme reçue. « Remettre à encaisser » efface aussi le montant noté." },
    ],
  },
  {
    id: "2026-11-v374",
    date: "2026-11-17",
    title: "V374 : Cash in — la fiche du lundi part du site : l'année, le mois en cours, le mois qui arrive",
    items: [
      { t: "Fiche du lundi", d: "Cash in › Fiche du lundi : chaque lundi à 7 h, le site envoie lui-même la synthèse du Cash in par mail, avec un PDF de 3 pages. L'artefact n'est plus nécessaire." },
      { t: "Ce qu'on y lit", d: "L'année (courbe des encaissements face à l'initial), le mois en cours avec les retards et ce qui a bougé depuis lundi dernier, puis le mois qui arrive, semaine par semaine." },
      { t: "Destinataires et essais", d: "Liste des destinataires, « M'envoyer un test », « Envoyer maintenant » (annulable 10 s) et l'historique des envois. L'aperçu montre exactement le mail de la semaine." },
    ],
  },
  {
    id: "2026-11-v373",
    date: "2026-11-16",
    title: "V373 : Besoins turbines — ordre des cartes à la poignée, place choisie dans une liste",
    items: [
      { t: "Glisser une carte", d: "Dans Turbines › Besoins, chaque carte a une poignée ⋮⋮ : on la glisse sur une autre carte pour la placer avant ou après. Au clavier : Alt + flèche haut / bas." },
      { t: "Choisir sa place", d: "Le numéro de priorité, plus discret, ouvre la liste des besoins du mois : on touche la place voulue. En bas, « Rang global » pour l'envoyer dans un autre mois." },
      { t: "Moins de boutons", d: "Les petites flèches ▲ ▼ et la pastille noire du numéro disparaissent des cartes." },
    ],
  },
  {
    id: "2026-11-v372",
    date: "2026-11-16",
    title: "V372 : besoins turbines : une ligne par turbine, Rouvrir",
    items: [
      { t: "Turbines", d: "Besoins ORC et SAV : turbine, roue et injecteur sur une ligne de 36 px, marge et pièces posées en bas de carte ; « Rouvrir » sur un besoin validé." },
    ],
  },
  {
    id: "2026-11-v371",
    date: "2026-11-16",
    title: "V371 : export Excel du Cash in plus clair",
    items: [
      { t: "Cash in", d: "Export Excel retravaillé : la feuille « Synthèse » en premier avec les chiffres clés, en-têtes plus légers, écarts repliés, impression prête." },
    ],
  },
  {
    id: "2026-11-v370",
    date: "2026-11-16",
    title: "V370 : nouveau rôle DAF",
    items: [
      { t: "Rôles", d: "Nouveau rôle « DAF » : accès Finance en Modifier, accueil centré sur les factures à encaisser (widget « À encaisser », Cash in)." },
    ],
  },
  {
    id: "2026-11-v369",
    date: "2026-11-16",
    title: "V369 : Cash in : sous-page Encaissements pour le DAF",
    items: [
      { t: "Cash in", d: "Nouvelle sous-page « Encaissements » : les factures émises en attente de paiement, par urgence ; un geste pour saisir la date de paiement reçu, « Annuler » pendant 6 s." },
      { t: "Accueil", d: "Widget « À encaisser » (à ajouter à un accueil) qui ouvre directement la saisie." },
    ],
  },
  {
    id: "2026-11-v368",
    date: "2026-11-16",
    title: "V368 : rapport chef de projet plus lisible, bancs en deux jaunes",
    items: [
      { t: "Rapport chef de projet", d: "Titres en casse normale, textes plus lisibles, mitigations en risque puis mesure comme la fiche, clôturées résumées, commentaires jamais abrégés sans être repris en entier." },
      { t: "Tests", d: "Planning des bancs : banc 1 en jaune, banc 2 en jaune ambré." },
    ],
  },
  {
    id: "2026-11-v367",
    date: "2026-11-16",
    title: "V367 : fiches projet : dossiers dépliés seuls, projets EPC dans le rapport, clôturées réduites",
    items: [
      { t: "Fiches projet", d: "Le PJ choisi a son groupe et son dossier dépliés tout seuls dans la liste de gauche, amenés à l'écran en douceur. Actions et mitigations clôturées réduites à une ligne." },
      { t: "Rapport chef de projet", d: "Les projets EPC apparaissent chez leur chef de projet ORC." },
    ],
  },
  {
    id: "2026-11-v366",
    date: "2026-11-16",
    title: "V366 : bancs de tests séparés, planning par banc et historiques validés",
    items: [
      { t: "Tests", d: "« Au banc maintenant » : un cadre par banc avec la machine en cours et les 4 suivantes. Planning des bancs sur une ligne par banc, avec zoom et historique « Tests validés »." },
      { t: "Turbines", d: "Besoins ORC et SAV : cartes plus resserrées ; les besoins terminés passent dans « Besoins validés », repliable." },
    ],
  },
  {
    id: "2026-11-v365",
    date: "2026-11-16",
    title: "V365 : cloche : Vu, Traité et Plus tard sur chaque notification",
    items: [
      { t: "Cloche", d: "Chaque notification se marque « Vu » (reste grisée, hors pastille), « Traité » (rangée dans « Traités ») ou « Plus tard » (revient le lendemain à 8 h). Fil groupé par jour." },
    ],
  },
  {
    id: "2026-11-v364",
    date: "2026-11-16",
    title: "V364 : gestion des accueils par rôle sur un seul écran",
    items: [
      { t: "Accueil", d: "Nouvel écran « Gérer les accueils par rôle » : rôles modifiés ou par défaut, copie depuis un autre rôle, départ de zéro, retour à l'accueil par défaut, aperçu réel." },
      { t: "Accueil", d: "La galerie des widgets permet d'en choisir plusieurs et de les ajouter en une fois." },
    ],
  },
  {
    id: "2026-11-v363",
    date: "2026-11-16",
    title: "V363 : fréquences par vitesse de turbine dans la checklist de debug",
    items: [
      { t: "Tests", d: "Checklist de debug : tableau turbines × vitesses ; la fréquence saisie passe en vert dans la plage réglée, en rouge hors plage. Repris dans le PDF." },
    ],
  },
  {
    id: "2026-11-v362",
    date: "2026-11-16",
    title: "V362 : jalons d'arrivée et de départ au calendrier",
    items: [
      { t: "Calendrier", d: "Arrivée (triangle) et départ (losange) sont posés sur leur jour dans les vues Jour, Semaine et Mois ; une machine hors de la partie affichée rappelle sa date au bord." },
    ],
  },
  {
    id: "2026-11-v361",
    date: "2026-11-16",
    title: "V361 : besoins turbines plus compacts",
    items: [
      { t: "Turbines", d: "Besoins ORC et SAV : cartes plus compactes, et les besoins complets restent affichés (« À compléter » pour les masquer)." },
    ],
  },
  {
    id: "2026-11-v360",
    date: "2026-11-16",
    title: "V360 : trier la Liste d'un clic",
    items: [
      { t: "Liste", d: "Cliquez sur le nom d'une colonne pour trier : un clic ↓, un deuxième ↑, un troisième retire le tri. L'entonnoir garde les filtres." },
    ],
  },
  {
    id: "2026-11-v359",
    date: "2026-11-16",
    title: "V359 : des widgets à la hauteur de leur contenu",
    items: [
      { t: "Accueil", d: "Chaque widget prend la hauteur de ce qu'il montre : plus de cadres à moitié vides ni de listes coupées. La taille ne règle plus que la largeur (Petit, Moyen, Large)." },
    ],
  },
  {
    id: "2026-11-v358",
    date: "2026-11-16",
    title: "V358 : accueil, téléphone et lisibilité",
    items: [
      { t: "Accueil", d: "Une modification des widgets s'annule pendant 6 secondes ; « Réinitialiser » revient à la disposition d'origine ; une pile se feuillette de gauche à droite." },
      { t: "Téléphone", d: "La fiche de tests, le SAV et le calendrier du mois se lisent correctement sur un petit écran." },
      { t: "Général", d: "Titres de page plus lisibles (surligneur éclairci), graphiques qui s'affichent sans attendre." },
    ],
  },
  {
    id: "2026-11-v357",
    date: "2026-11-15",
    title: "V357 : la page Tests en widgets",
    items: [
      { t: "Tests", d: "Les cadrans de Tests › Par semaine deviennent des widgets, comme l'accueil ; le planning des bancs prend toute la hauteur de son contenu." },
    ],
  },
  {
    id: "2026-11-v356",
    date: "2026-11-15",
    title: "V356 : gestes et retours plus fluides",
    items: [
      { t: "Général", d: "Tout ce qui se clique réagit dès l'appui ; Échap ferme d'abord le volet ouvert dans une fiche, puis la fiche." },
      { t: "Planificateur", d: "Les barres du Gantt suivent la souris ou le doigt au pixel près, puis se posent sur le jour." },
      { t: "Téléphone", d: "La fiche d'un PJ se ferme en la tirant vers le bas." },
    ],
  },
  {
    id: "2026-11-v355",
    date: "2026-11-15",
    title: "V355 : l'accueil en widgets",
    items: [
      { t: "Accueil", d: "L'accueil passe en widgets de taille fixe (petit, moyen, grand, bandeau) : on les déplace en les glissant, on les empile en posant l'un sur l'autre." },
      { t: "Accueil", d: "Sept petits widgets : aujourd'hui, prochain départ, en production, départs à 30 jours, en retard, au banc, expédiées depuis mai." },
    ],
  },
  {
    id: "2026-11-v354",
    date: "2026-11-15",
    title: "V354 : sécurité",
    items: [
      { t: "Général", d: "Deux corrections de sécurité (PDF de la checklist de debug, synchronisation Odoo)." },
    ],
  },
  {
    id: "2026-11-v353",
    date: "2026-11-15",
    title: "V353 : cadrans et fluidité",
    items: [
      { t: "Accueil", d: "Sept nouveaux cadrans à ajouter à l'accueil (départs, écarts, chefs, pays, gammes, fins de production, arrivées)." },
      { t: "Général", d: "Animations plus courtes et plus nettes partout." },
    ],
  },
  {
    id: "2026-11-v352",
    date: "2026-11-15",
    title: "V352 : ligne d'atelier",
    items: [
      { t: "Accueil", d: "Deux nouveaux cadrans à ajouter à l'accueil : la ligne d'atelier (chaque machine sur son poste) et les fiches suiveuses." },
    ],
  },
  {
    id: "2026-11-v351",
    date: "2026-11-15",
    title: "V351 : texte plus lisible",
    items: [
      { t: "Général", d: "Tailles et graisses de texte harmonisées : les titres, les n° de PJ et les chiffres ressortent mieux." },
    ],
  },
  {
    id: "2026-11-v350",
    date: "2026-11-15",
    title: "V350 : plus léger",
    items: [
      { t: "Général", d: "Le site s'ouvre en téléchargeant moins de données." },
    ],
  },
  {
    id: "2026-11-v349",
    date: "2026-11-15",
    title: "V349 : pastilles d'état",
    items: [
      { t: "Planning", d: "Les pastilles d'état de la Liste sont mieux détourées." },
    ],
  },
  {
    id: "2026-11-v348",
    date: "2026-11-15",
    title: "V348 : accessibilité",
    items: [
      { t: "Général", d: "Champs de saisie plus faciles à repérer ; échecs et retards visibles même sans distinguer les couleurs." },
    ],
  },
  {
    id: "2026-11-v347",
    date: "2026-11-15",
    title: "V347 : fiche projet « Cette semaine »",
    items: [
      { t: "Projets", d: "La fiche projet s'ouvre sur ce qu'on remplit chaque semaine, sur un seul écran ; le reste est dans ses onglets." },
      { t: "Projets", d: "Ajoutez une action ou une mitigation avec la touche Entrée." },
    ],
  },
  {
    id: "2026-11-v346",
    date: "2026-11-15",
    title: "V346 : KPI en sombre",
    items: [
      { t: "Pilotage", d: "Les KPI s'affichent correctement en mode sombre." },
    ],
  },
  {
    id: "2026-11-v345",
    date: "2026-11-15",
    title: "V345 : plus net",
    items: [
      { t: "Général", d: "Plus de flou derrière les fenêtres ni d'effet de verre : l'écran reste net et défile plus léger." },
    ],
  },
  {
    id: "2026-11-v344",
    date: "2026-11-15",
    title: "V344 : finitions",
    items: [
      { t: "Général", d: "Arrondis, graisses et couleurs harmonisés sur tout le site, en clair comme en sombre." },
    ],
  },
  {
    id: "2026-11-v343",
    date: "2026-11-15",
    title: "V343 : lisibilité",
    items: [
      { t: "Général", d: "Chiffres clés de l'accueil plus sobres, retard sur l'initial mis en avant, étiquettes du Calendrier lisibles en sombre." },
    ],
  },
  {
    id: "2026-11-v342",
    date: "2026-11-15",
    title: "V342 : liens vers une page",
    items: [
      { t: "Général", d: "Le bouton Précédent du navigateur fonctionne, et vous pouvez envoyer le lien d'une page ou d'une fiche de PJ." },
    ],
  },
  {
    id: "2026-11-v341",
    date: "2026-11-15",
    title: "V341 : tablette plus confortable",
    items: [
      { t: "Tablette", d: "Le clavier ne s'ouvre plus tout seul dans les fenêtres, et le toucher répond sans délai." },
    ],
  },
  {
    id: "2026-11-v340",
    date: "2026-11-15",
    title: "V340 : clavier et suppressions",
    items: [
      { t: "Projets", d: "Supprimer une ligne de la fiche projet demande désormais confirmation." },
      { t: "Général", d: "Le site s'utilise mieux au clavier, et vous êtes prévenu avant de quitter une page non enregistrée." },
    ],
  },
  {
    id: "2026-11-v339",
    date: "2026-11-13",
    title: "V339 : écran atelier et objectifs",
    items: [
      { t: "Écran atelier", d: "L'écran atelier fonctionne de nouveau et montre les objectifs de la semaine et du mois." },
      { t: "Projets", d: "Les demandes spécifiques du client se saisissent dans la fiche projet et passent dans la checklist de tests." },
    ],
  },
  {
    id: "2026-11-v338",
    date: "2026-11-13",
    title: "V338 : bancs et planning des tests",
    items: [
      { t: "Tests", d: "Le planning des bancs sépare le Banc 1 et le Banc 2 et défile sur plusieurs mois." },
      { t: "Tests", d: "Les fréquences turbines et les vibrations sont dans la checklist de debug." },
    ],
  },
  {
    id: "2026-11-v337",
    date: "2026-11-13",
    title: "V337 : la fiche de tests, étape par étape",
    items: [
      { t: "Tests", d: "La fiche de tests se suit en six étapes, avec le livret de configuration qui s'ouvre comme un livre." },
      { t: "Tests", d: "Checklist de tests au format de la checklist de debug ; signature au doigt." },
    ],
  },
  {
    id: "2026-11-v336",
    date: "2026-11-13",
    title: "V336 : carte routière, tests sur 4 semaines",
    items: [
      { t: "SAV / MES", d: "La carte du parc est une vraie carte routière, toujours claire." },
      { t: "Tests", d: "Le planning des bancs montre les 4 prochaines semaines." },
    ],
  },
  {
    id: "2026-11-v335",
    date: "2026-11-13",
    title: "V335 : menu, planning SAV et carte",
    items: [
      { t: "Menu", d: "Plus de sous-menus qui s'ouvrent au survol : la petite flèche les déplie." },
      { t: "SAV / MES", d: "Week-ends visibles, demandes en une barre, interventions à confirmer en pointillés, carte par pays." },
    ],
  },
  {
    id: "2026-11-v334",
    date: "2026-11-13",
    title: "V334 : clore un besoin turbine",
    items: [
      { t: "Turbines", d: "« Clore » retire de Besoins ORC et SAV un PJ dont les turbines sont installées ; « Besoins clos » pour le rouvrir." },
    ],
  },
  {
    id: "2026-11-v333",
    date: "2026-11-13",
    title: "V333 : le Cockpit sur tablette",
    items: [
      { t: "Tablette", d: "Boutons plus grands au doigt, glisser-déposer au doigt dans Tests et le Planificateur." },
      { t: "Tablette", d: "Turbines › Besoins : le stock s'ouvre dans un tiroir en bas de l'écran." },
    ],
  },
  {
    id: "2026-11-v332",
    date: "2026-11-13",
    title: "V332 : SAV, planning, carte et KPI",
    items: [
      { t: "SAV / MES", d: "Un seul planning qui défile comme le Calendrier ; les chefs de projet y demandent un jour d'un « + »." },
      { t: "SAV / MES", d: "Carte du parc par régions et zoomable, fournitures ENOGIA par projet, nouvelle page KPI." },
    ],
  },
  {
    id: "2026-11-v331",
    date: "2026-11-13",
    title: "V331 : textes plus légers",
    items: [
      { t: "Affichage", d: "Les textes en gras sont allégés et les étiquettes ne sont plus en majuscules." },
    ],
  },
  {
    id: "2026-11-v330",
    date: "2026-11-13",
    title: "V330 : SAV, demandes et carte",
    items: [
      { t: "SAV / MES", d: "Demandez une intervention d'un « + » sur le planning des demandes ; elle reste rayée jusqu'à la réponse du SAV." },
      { t: "SAV / MES", d: "Le parc a sa carte du monde." },
    ],
  },
  {
    id: "2026-11-v329",
    date: "2026-11-13",
    title: "V329 : Achats / Appro",
    items: [
      { t: "Achats / Appro", d: "Synthèse de l'appro par scope, avance ou retard des livraisons, choix des lignes de PO plus rapide." },
    ],
  },
  {
    id: "2026-11-v328",
    date: "2026-11-13",
    title: "V328 : SAV, deux plannings",
    items: [
      { t: "SAV / MES", d: "Un planning des techniciens et un planning des demandes d'intervention, avec les mois et les semaines en tête." },
      { t: "SAV / MES", d: "Les étapes du ticket sont toutes visibles : cliquez celle où il en est." },
    ],
  },
  {
    id: "2026-11-v327",
    date: "2026-11-13",
    title: "V327 : planning SAV",
    items: [
      { t: "SAV / MES", d: "Planning des équipes à la semaine ou au mois ; glissez une barre pour la déplacer." },
      { t: "SAV / MES", d: "Tickets et interventions plus courts : le détail se déplie après la création." },
    ],
  },
  {
    id: "2026-11-v326",
    date: "2026-11-13",
    title: "V326 : SAV / MES",
    items: [
      { t: "SAV / MES", d: "Le SAV a sa page : tickets, interventions, planning des équipes et parc des machines." },
      { t: "Chefs de projet", d: "Demandez une intervention sur un jour libre du planning SAV ; la réponse arrive dans votre cloche." },
    ],
  },
  {
    id: "2026-11-v325",
    date: "2026-11-13",
    title: "V325 : Gestion des accès",
    items: [
      { t: "Administration", d: "« Gestion des accès » et « Réglages » : mêmes titres et mêmes boutons au même endroit.", admin: true },
    ],
  },
  {
    id: "2026-11-v324",
    date: "2026-11-13",
    title: "V324 : cloche en pop-up",
    items: [
      { t: "Cloche", d: "Cliquez sur la cloche : tout ce qui vous attend s'ouvre dans un pop-up." },
      { t: "Rapidité", d: "Le site s'ouvre plus vite." },
    ],
  },
  {
    id: "2026-11-v323",
    date: "2026-11-13",
    title: "V323 : jalons Produit",
    items: [
      { t: "Cash in", d: "Cochez « Produit » sur un jalon lié à un livrable du Produit (ex. P&ID)." },
      { t: "Accueil", d: "Le responsable produit retrouve ces jalons, leur montant et leurs dates de facture sur son accueil." },
    ],
  },
  {
    id: "2026-11-v322",
    date: "2026-11-12",
    title: "V322 : English, suite",
    items: [
      { t: "English", d: "Liste, Gantt, Calendrier, fiches des PJ, accueil, Tests et Turbines passent en anglais avec le drapeau EN." },
    ],
  },
  {
    id: "2026-11-v321",
    date: "2026-11-12",
    title: "V321 : pages vérifiées automatiquement",
    items: [
      { t: "Qualité", d: "Les pages principales sont vérifiées automatiquement avant chaque mise à jour." },
    ],
  },
  {
    id: "2026-11-v320",
    date: "2026-11-12",
    title: "V320 : stock des turbines et priorités",
    items: [
      { t: "Turbines", d: "Les turbines prêtes en premier dans le stock, sections repliables, et une priorité qu'on échange d'un clic, même d'un mois à l'autre." },
      { t: "S/N", d: "Un S/N proposé vous va ? « ✓ Oui » le fixe." },
    ],
  },
  {
    id: "2026-11-v319",
    date: "2026-11-12",
    title: "V319 : réactions et version anglaise",
    items: [
      { t: "Commentaires", d: "Plus de « Vu » ni de « Traité » : quand on vous cite, un 👍 suffit, la demande se ferme." },
      { t: "English", d: "Drapeaux FR / EN en haut à droite : le site passe en anglais, page par page." },
    ],
  },
  {
    id: "2026-11-v318",
    date: "2026-11-12",
    title: "V318 : Production turbines mise à jour",
    items: [
      { t: "Turbines", d: "La page Production de Jérémie évolue : charge de l'équipe, lancements lissés, banc d'essai commun aux deux gammes, retards par étape." },
    ],
  },
  {
    id: "2026-11-v317",
    date: "2026-11-12",
    title: "V317 : Commentaires plus simples",
    items: [
      { t: "Commentaires", d: "Les machines à gauche, le fil à droite. Filtres À répondre, Mes PJ et Tous : chacun voit d'abord ce qui le concerne." },
      { t: "Réactions", d: "Un 👍 ou un ✅ suffit souvent : réagissez d'un clic à un commentaire, ici ou dans la fiche d'un PJ." },
      { t: "Envoyer à…", d: "Le même message peut partir sur plusieurs PJ à la fois." },
    ],
  },
  {
    id: "2026-11-v316",
    date: "2026-11-12",
    title: "V316 : Commentaires dans Opérations",
    items: [
      { t: "Menu", d: "La page Commentaires est maintenant dans la rubrique Opérations." },
    ],
  },
  {
    id: "2026-11-v315",
    date: "2026-11-12",
    title: "V315 : une seule page « À traiter »",
    items: [
      { t: "À traiter", d: "Tout ce qui vous attend au même endroit : demandes à valider, mentions, affectations aux tests, puis les informations. La cloche y mène." },
      { t: "Machines", d: "Les S/N sont proposés d'après le planning (année · n° · gamme) et fixés à l'arrivée de la machine." },
    ],
  },
  {
    id: "2026-11-v314",
    date: "2026-11-12",
    title: "V314 : plus confortable sur tablette",
    items: [
      { t: "Tablette", d: "Sur tablette et écran tactile, boutons et lignes plus grands (réglage « Auto » de la densité), menus et bulles d'info qui s'ouvrent au toucher." },
      { t: "Menu", d: "Les rubriques s'appellent maintenant Opérations, Gestion et Administration." },
    ],
  },
  {
    id: "2026-11-v313",
    date: "2026-11-12",
    title: "V313 : tableaux et filtres harmonisés",
    items: [
      { t: "Site", d: "Les tableaux et les filtres ont la même allure d'une page à l'autre (KPI, fiches projet, point hebdo, tests, modifications)." },
    ],
  },
  {
    id: "2026-11-v312",
    date: "2026-11-12",
    title: "V312 : le Calendrier en barres, le début de production et le départ modifiable",
    items: [
      { t: "Calendrier", d: "Vues Jour et Semaine : une barre par machine, avec réception, production, tests et packaging, et les dates écrites dessus." },
      { t: "Liste", d: "Nouvelle colonne « Début prod », aussi dans la fiche d'un PJ, le Gantt et le Calendrier." },
      { t: "Départ", d: "Les admins peuvent changer la date de départ dans la Liste ou dans la fiche d'un PJ." },
    ],
  },
  {
    id: "2026-11-v311",
    date: "2026-11-12",
    title: "V311 : un site plus homogène",
    items: [
      { t: "Site", d: "Survols plus fluides dans le menu, la Liste, le Gantt et le Calendrier ; pastilles et puces identiques d'une page à l'autre." },
    ],
  },
  {
    id: "2026-11-v310",
    date: "2026-11-12",
    title: "V310 : le Calendrier en vue Mois",
    items: [
      { t: "Calendrier", d: "Nouvelle vue Mois : tous les jalons du mois sur une page, et la production chaque jour tant qu'elle dure." },
      { t: "Fiche d'un PJ", d: "Un clic sur Tests ouvre directement sa fiche dans la page Tests." },
    ],
  },
  {
    id: "2026-11-v309",
    date: "2026-11-12",
    title: "V309 : la fiche d'un PJ rassemble tout",
    items: [
      { t: "Fiche d'un PJ", d: "Nouveaux onglets Turbine et Achats : où en sont la turbine et les commandes de la machine, sans changer de page." },
    ],
  },
  {
    id: "2026-11-v308",
    date: "2026-11-12",
    title: "V308 : accès par rôle",
    items: [
      { t: "Accès", d: "Les accès se règlent par rôle, page par page et sous-page par sous-page.", admin: true },
    ],
  },
  {
    id: "2026-11-v307",
    date: "2026-11-12",
    title: "V307 : un seul sélecteur de vues",
    items: [
      { t: "Navigation", d: "Tests, Turbines, Projets et les KPI changent de vue avec le même sélecteur que le Planning ; leurs vues sont aussi dans le menu." },
    ],
  },
  {
    id: "2026-11-v306",
    date: "2026-11-12",
    title: "V306 : menu et vues",
    items: [
      { t: "Menu", d: "Le menu se cache au bord gauche : approchez la souris du bord, cliquez ☰ ou faites Ctrl + B. « Épingler le menu » le garde ouvert." },
      { t: "Planning", d: "Liste, Gantt et Calendrier se choisissent à côté du titre (ou avec les touches 1, 2, 3)." },
      { t: "Mode sombre", d: "Plus neutre : du gris graphite au lieu du bleu." },
    ],
  },
  {
    id: "2026-11-v305",
    date: "2026-11-12",
    title: "V305 : accès par rôle",
    items: [
      { t: "Menu", d: "Bientôt, chacun ne verra dans le menu que les pages utiles à son rôle." },
    ],
  },
  {
    id: "2026-11-v304",
    date: "2026-11-11",
    title: "V304 : nouveau menu",
    items: [
      { t: "Menu", d: "Les pages sont rangées en trois rubriques : Travailler, Suivre, Régler." },
      { t: "Planning", d: "Liste, Gantt, Calendrier et Modifications sont réunis sous « Planning », avec des onglets en haut de la page." },
    ],
  },
  {
    id: "2026-11-v303",
    date: "2026-11-11",
    title: "V303 : besoins turbines, titres de mois collants",
    items: [
      { t: "Turbines", d: "Les titres de mois restent visibles en haut pendant le défilement des besoins." },
    ],
  },
  {
    id: "2026-11-v302",
    date: "2026-11-10",
    title: "V302 : priorité des besoins turbines",
    items: [
      { t: "Turbines", d: "Ordre de priorité modifiable, cartes par mois, turbine installée verrouillée, stock en sections." },
    ],
  },
  {
    id: "2026-11-v301",
    date: "2026-11-10",
    title: "V301 : besoins turbines lisibles",
    items: [
      { t: "Turbines", d: "Ordre de besoin, noms complets, installation dès l'allocation, stock d'injecteurs plus clair." },
    ],
  },
  {
    id: "2026-11-v300",
    date: "2026-11-10",
    title: "V300 : besoins turbines compacts",
    items: [
      { t: "Turbines", d: "Une seule feuille ORC et SAV, plus de cartes à l'écran, état de chaque pièce visible d'un coup d'œil." },
    ],
  },
  {
    id: "2026-11-v299",
    date: "2026-11-10",
    title: "V299 : besoins turbines",
    items: [
      { t: "Turbines", d: "Besoins ORC et SAV en onglets, turbine allouée ou installée, date de disponibilité face au besoin." },
    ],
  },
  {
    id: "2026-11-v298",
    date: "2026-11-10",
    title: "V298 : kits",
    items: [
      { t: "Kits", d: "Kits Achats et Production turbines réparés et mis à jour." },
    ],
  },
  {
    id: "2026-11-v297",
    date: "2026-11-10",
    title: "V297 : réglages des achats",
    items: [
      { t: "Achats / Appro", d: "Le responsable achats a accès aux Réglages (marge, connexion Odoo)." },
    ],
  },
  {
    id: "2026-11-v296",
    date: "2026-11-10",
    title: "V296 : compte rendu Odoo",
    items: [
      { t: "Achats / Appro", d: "Le compte rendu de la synchronisation explique ce qui a été lu et écarté." },
    ],
  },
  {
    id: "2026-11-v295",
    date: "2026-11-10",
    title: "V295 : synchronisation Odoo",
    items: [
      { t: "Achats / Appro", d: "Le bouton « Synchroniser maintenant » ne reste plus bloqué si une demande n'a pas eu de réponse." },
    ],
  },
  {
    id: "2026-11-v294",
    date: "2026-11-09",
    title: "V294 : Odoo et Achats / Appro",
    items: [
      { t: "Achats / Appro", d: "Les commandes d'achat d'Odoo peuvent maintenant arriver dans l'onglet PO." },
    ],
  },
  {
    id: "2026-11-v293",
    date: "2026-11-09",
    title: "V293 : Achats / Appro",
    items: [
      { t: "Achats / Appro", d: "Nomenclatures par machine et rétro-planning des approvisionnements." },
    ],
  },
  {
    id: "2026-11-v292",
    date: "2026-11-09",
    title: "V292 : jours sans production et planificateur",
    items: [
      { t: "Jours sans production", d: "La date de fin ne bouge plus : les heures se répartissent sur les autres jours." },
      { t: "Liste", d: "Les chiffres se comptent à nouveau à l'ouverture." },
    ],
  },
  {
    id: "2026-11-v291",
    date: "2026-11-09",
    title: "V291 : boutons et textes harmonisés",
    items: [
      { t: "Apparence", d: "Mêmes boutons et même échelle de texte dans les fiches projet, Tests et Retards." },
    ],
  },
  {
    id: "2026-11-v290",
    date: "2026-11-09",
    title: "V290 : Rapport CODIR plus clair",
    items: [
      { t: "Rapport CODIR", d: "La réponse et les décisions d'abord, puis les preuves ; une page PJ en trois colonnes.", admin: true },
      { t: "KPI", d: "Dérives et Bilan mensuel : le détail est replié derrière un bouton.", admin: true },
    ],
  },
  {
    id: "2026-11-v289",
    date: "2026-11-09",
    title: "V289 : démarrage plus rapide",
    items: [
      { t: "Rapidité", d: "Le site se charge presque deux fois plus vite : les grandes pages se chargent à leur première ouverture." },
    ],
  },
  {
    id: "2026-11-v288",
    date: "2026-11-09",
    title: "V288 : actions plus sûres",
    items: [
      { t: "Confirmations", d: "Une fenêtre claire qui dit ce qui va se passer, avec un bouton qui nomme l'action." },
      { t: "Fiches projet", d: "Pénalités en brouillon avant d'enregistrer, et « Annuler » 5 s après chaque enregistrement.", admin: true },
    ],
  },
  {
    id: "2026-11-v287",
    date: "2026-11-06",
    title: "V287 : fenêtres du Planificateur au clavier",
    items: [
      { t: "Planificateur", d: "Les fenêtres se ferment avec Échap et se manient au clavier.", owner: true },
    ],
  },
  {
    id: "2026-11-v286",
    date: "2026-11-06",
    title: "V286 : un seul système de design",
    items: [
      { t: "Bulles d'information", d: "Plus rapides à la souris, et aussi au clavier et au doigt." },
      { t: "Apparence", d: "Arrondis, boutons et polices harmonisés sur tout le site." },
    ],
  },
  {
    id: "2026-11-v285",
    date: "2026-11-06",
    title: "V285 : cloche plus juste, mode sombre automatique",
    items: [
      { t: "Cloche", d: "En rouge seulement ce qui vous attend ; les projets modifiés par le planning sont en gris." },
      { t: "Apparence", d: "Choix « Auto » : clair ou sombre comme votre ordinateur." },
      { t: "Chiffres", d: "« Expédiées depuis mai », et les chiffres s'affichent directement." },
    ],
  },
  {
    id: "2026-11-v284",
    date: "2026-11-06",
    title: "V284 : Cash in et accueil plus faciles à lire",
    items: [
      { t: "Cash in", d: "Un bouton « Haut de page » apparaît quand on descend dans la page.", admin: true },
      { t: "Accueil", d: "Chiffres clés plus lisibles, cadran Tests en une ligne." },
    ],
  },
  {
    id: "2026-11-v283",
    date: "2026-11-06",
    title: "V283 : pages plus lisibles",
    items: [
      { t: "Liste", d: "La vue d'ensemble tient en une ligne ; « Répartitions » déplie les graphiques." },
      { t: "Gantt", d: "Légende en haut et lignes plus basses : plus de machines visibles d'un coup." },
      { t: "Retards", d: "Les causes sans retard ne prennent plus de place.", admin: true },
    ],
  },
  {
    id: "2026-11-v282",
    date: "2026-11-05",
    title: "V282 : cibles plus grandes, textes plus lisibles",
    items: [
      { t: "Partout", d: "Les petits boutons se cliquent plus facilement et les petits textes sont un peu plus grands." },
      { t: "Charge atelier", d: "L'accueil et les KPI utilisent la même capacité, celle du planificateur.", admin: true },
    ],
  },
  {
    id: "2026-11-v281",
    date: "2026-11-05",
    title: "V281 : refonte des KPI",
    items: [
      { t: "KPI", d: "Chaque page répond d'abord en une phrase, montre les chiffres face aux objectifs, puis ce qu'il faut faire.", admin: true },
    ],
  },
  {
    id: "2026-11-v280",
    date: "2026-11-05",
    title: "V280 : page Checklists et période des objectifs",
    items: [
      { t: "Tests › Checklists", d: "Importez une checklist de debug (Word ou Excel) et modifiez ses lignes ; elle s'applique à toutes les machines.", admin: true },
      { t: "KPI", d: "Objectifs sur un mois ou plusieurs ; vue CODIR « Mois dernier » corrigée.", admin: true },
    ],
  },
  {
    id: "2026-11-v279",
    date: "2026-11-05",
    title: "V279 : objectifs chiffrés des KPI",
    items: [
      { t: "KPI", d: "Objectifs chiffrés sur chaque sous-onglet, avec l'écart et la méthode de calcul.", admin: true },
    ],
  },
  {
    id: "2026-11-v278",
    date: "2026-11-05",
    title: "V278 : checklist de debug modifiable",
    items: [
      { t: "Checklist de debug", d: "« Modifier la liste » : ajoutez ou retirez des lignes, pour une machine ou pour toutes." },
      { t: "KPI", d: "Répartition des machines en camemberts, alertes « À surveiller », méthode de chaque chiffre.", admin: true },
    ],
  },
  {
    id: "2026-11-v277",
    date: "2026-11-05",
    title: "V277 : fiche projet resserrée",
    items: [
      { t: "Fiches projet", d: "Moins de hauteur : Finance en trois colonnes, Machine à côté de Suivi, listes repliées.", admin: true },
    ],
  },
  {
    id: "2026-11-v276",
    date: "2026-11-04",
    title: "V276 : période de la vue CODIR",
    items: [
      { t: "KPI", d: "Vue CODIR : choisissez les mois pris en compte.", admin: true },
      { t: "Fiches projet", d: "Statut global et indicateurs plus compacts, jalons payés repliés.", admin: true },
    ],
  },
  {
    id: "2026-11-v275",
    date: "2026-11-04",
    title: "V275 : vue CODIR et jalons par mois",
    items: [
      { t: "KPI", d: "PJ tenus à date par étape, choix des machines, graphiques par mois.", admin: true },
      { t: "Fiches projet", d: "Frise des jalons à droite, Machine et Finance côte à côte.", admin: true },
    ],
  },
  {
    id: "2026-11-v274",
    date: "2026-11-04",
    title: "V274 : bilan mensuel et besoins turbines",
    items: [
      { t: "KPI", d: "Bilan mensuel : réalisé des deux derniers mois, objectifs du mois en cours et du suivant.", admin: true },
      { t: "Turbines", d: "Prêtes avec / sans roue séparées, mauvaise roue refusée, ORC et SAV en couleur.", admin: true },
      { t: "Fiches projet", d: "Mise en page sans trous, livraison sur site plus claire.", admin: true },
    ],
  },
  {
    id: "2026-11-v273",
    date: "2026-11-04",
    title: "V273 : besoins turbines et fiches projet",
    items: [
      { t: "Turbines", d: "Besoins en plateaux turbine · roue · injecteur, remplissage automatique depuis le stock.", admin: true },
      { t: "Fiches projet", d: "Onglets en haut, chiffres clés sous l'en-tête, zone Machine, confirmation « Enregistré ».", admin: true },
    ],
  },
  {
    id: "2026-11-v272",
    date: "2026-11-04",
    title: "V272 : checklist de debug en PDF",
    items: [
      { t: "Checklist de debug", d: "Export en PDF, au format du modèle." },
      { t: "Fiches projet", d: "Section Turbine plus compacte.", admin: true },
    ],
  },
  {
    id: "2026-11-v271",
    date: "2026-11-04",
    title: "V271 : cloche, « Vu » et besoins turbines",
    items: [
      { t: "Cloche", d: "« N à traiter » en toutes lettres, et un aperçu de chaque nouvelle mention." },
      { t: "Commentaires", d: "Cité ? Cliquez « Vu » pour montrer à l'auteur que c'est pris en compte, puis « Traité »." },
      { t: "Turbines", d: "Besoins par emplacement turbine + roue + injecteur, à remplir par glisser-déposer depuis le stock de la production.", admin: true },
    ],
  },
  {
    id: "2026-11-v270",
    date: "2026-11-04",
    title: "V270 : turbines par PJ et SAV, checklist de debug",
    items: [
      { t: "Checklist de debug", d: "Les cases cochées sont bien enregistrées." },
      { t: "Fiche d'un PJ", d: "Les sous-étapes sont toujours visibles." },
      { t: "Notifications", d: "Un commentaire de la cloche ouvre la fiche du PJ sur ses commentaires." },
      { t: "Turbines", d: "Besoins PJ et SAV : glissez une turbine disponible sur un besoin ; roue et injecteur sur la fiche projet ; demandes visibles dans la production.", admin: true },
    ],
  },
  {
    id: "2026-11-v269",
    date: "2026-11-04",
    title: "V269 : sous-étapes et dates du contrat",
    items: [
      { t: "Fiche d'un PJ", d: "Cliquez sur une étape du parcours pour voir ses sous-étapes." },
      { t: "Fiches projet", d: "Dates du contrat calculées (T0 + semaines, transport) et tableau contractuelle / prévisionnelle / effectuée.", admin: true },
    ],
  },
  {
    id: "2026-11-v268",
    date: "2026-11-04",
    title: "V268 : import des données de production",
    items: [
      { t: "Turbines › Production", d: "« Importer des données (JSON) » est disponible pour toute l'équipe qui a accès à la production turbines.", admin: true },
    ],
  },
  {
    id: "2026-11-v267",
    date: "2026-11-04",
    title: "V267 : un seul onglet Turbines",
    items: [
      { t: "Turbines", d: "La production turbines et les besoins des ORC réunis dans un seul onglet ; une turbine est attribuée à un ORC par son champ « Affaire ».", admin: true },
    ],
  },
  {
    id: "2026-11-v266",
    date: "2026-11-04",
    title: "V266 : Production turbines, gammes 100 kW et 20 kW",
    items: [
      { t: "Production turbines", d: "Deux gammes (100 kW et 20 kW), lots de roues à équilibrer, turbines reconditionnées et consommation des pièces par étape.", admin: true },
    ],
  },
  {
    id: "2026-11-v265",
    date: "2026-11-04",
    title: "V265 : nouvelle fiche d'un PJ",
    items: [
      { t: "Fiche d'un PJ", d: "Plus claire : l'étape et le départ en une ligne, les dates clés, la livraison prévue, et des onglets Tests et Commentaires." },
      { t: "Dates des fiches projet", d: "Contrat, planning initial et prévision actuelle côte à côte, pour la fin projetée et la livraison sur site client.", admin: true },
      { t: "Liaisons Cash in", d: "Plus clair : jalon réparti entre les machines, ou montant entier sur les machines cochées.", admin: true },
    ],
  },
  {
    id: "2026-11-v264",
    date: "2026-11-04",
    title: "V264 : checklist de debug",
    items: [
      { t: "Checklist de debug", d: "Tests › fiche d'une machine : la checklist de debug se coche ligne par ligne, se signe et s'exporte en Word au format de la procédure." },
    ],
  },
  {
    id: "2026-11-v263",
    date: "2026-11-04",
    title: "V263 : glisser-déposer plus fluide",
    items: [
      { t: "Glisser-déposer", d: "Ce qu'on déplace suit la souris et revient à sa place si on lâche ailleurs ; Échap annule." },
      { t: "Menus", d: "Les menus s'ouvrent depuis le bouton cliqué." },
    ],
  },
  {
    id: "2026-11-v262",
    date: "2026-11-04",
    title: "V262 : page Achats / Appro",
    items: [
      { t: "Achats / Appro", d: "Nouvelle page du menu Gestion : l'appro des composants de chaque PJ, avec les retards sur la date de besoin.", admin: true },
    ],
  },
  {
    id: "2026-11-v261",
    date: "2026-11-03",
    title: "V261 : site plus rapide à faire évoluer",
    items: [
      { t: "Sous le capot", d: "Le code principal du site est réorganisé ; rien ne change à l'écran.", admin: true },
    ],
  },
  {
    id: "2026-11-v260",
    date: "2026-11-03",
    title: "V260 : agenda des testeurs, Cash in lié au planning, retards contractuels",
    items: [
      { t: "Agenda des testeurs", d: "Page Tests › Par testeur : vos périodes de banc en fichier .ics, à ouvrir dans Outlook ou Google Agenda." },
      { t: "Cash in lié au planning", d: "Un jalon peut suivre le départ ou les tests ; la date de facturation se met à jour d'un clic.", admin: true },
      { t: "Retards contractuels", d: "Avant de publier, les PJ qui dépassent leur date contractuelle sont signalés avec les pénalités estimées.", admin: true },
      { t: "Bancs d'essai", d: "Glisser une machine dans le temps sur la frise des bancs.", admin: true },
    ],
  },
  {
    id: "2026-11-v259",
    date: "2026-11-03",
    title: "V259 : bancs en frise, nivellement réglable, clic droit pour se déplacer",
    items: [
      { t: "Se déplacer", d: "Clic droit maintenu et glisser fait défiler la zone sous la souris, partout sur le site." },
      { t: "Machines livrées", d: "Comptées depuis mai." },
      { t: "Répartitions", d: "Les camemberts indiquent toutes les valeurs, sans « Autres »." },
      { t: "Bancs d'essai", d: "Frise des 2 bancs : glisser une machine sur l'autre banc pour l'y affecter.", admin: true },
      { t: "Nivellement", d: "Période et capacité choisies avant de niveler la charge.", admin: true },
    ],
  },
  {
    id: "2026-11-v258",
    date: "2026-11-03",
    title: "V258 : planificateur — publication, annonces, dates imposées",
    items: [
      { t: "Publication", d: "Les dates publiées depuis le planificateur sont exactement celles affichées (jours sans production compris).", admin: true },
      { t: "Annonces", d: "On choisit les changements annoncés aux utilisateurs au moment de publier.", admin: true },
      { t: "Début d'une tâche", d: "La fenêtre d'une tâche dit ce qui fixe son début et permet de le choisir en gardant les liens.", admin: true },
    ],
  },
  {
    id: "2026-11-v257",
    date: "2026-11-03",
    title: "V257 : turbines par PJ, Cash in unique",
    items: [
      { t: "Turbines par PJ", d: "Dans l'onglet Turbines, une feuille pour noter par PJ la turbine, la quantité, les roues et les injecteurs prévus.", admin: true },
      { t: "Cash in", d: "Un seul Cash in ; « Prévu jusqu'à fin 2026 » est dans le cadran « À traiter ».", admin: true },
    ],
  },
  {
    id: "2026-11-v256",
    date: "2026-11-03",
    title: "V256 : Cash in au format artefact",
    items: [
      { t: "Cash in", d: "Le Cash in s'ouvre dans son format d'origine, avec le bouton « Prévu jusqu'à fin 2026 ».", admin: true },
    ],
  },
  {
    id: "2026-11-v255",
    date: "2026-11-02",
    title: "V255 : commentaires et modifications plus lisibles",
    items: [
      { t: "Commentaires", d: "Les demandes qui attendent une réponse (vous ou un collègue cité avec @) s'affichent en tête de la page, avec « Répondre » et « Marquer traité »." },
      { t: "Modifications", d: "Le journal des publications est à gauche ; à droite, une phrase résume ce qui a bougé avant le tableau détaillé." },
      { t: "Livraison prévue", d: "Saisissez la durée du transport dans la fiche projet : la livraison prévue se calcule depuis la fin projetée.", admin: true },
    ],
  },
  {
    id: "2026-11-v254",
    date: "2026-11-02",
    title: "V254 : vos projets modifiés dans la cloche",
    items: [
      { t: "Cloche", d: "Quand une mise à jour du planning modifie un de vos projets (chef de projet), la cloche vous prévient, avec le décalage du départ." },
      { t: "Planificateur", d: "En mode Couloirs, un clic sur une tâche permet de changer ses dates, sa durée et sa charge.", admin: true },
    ],
  },
  {
    id: "2026-11-v253",
    date: "2026-11-02",
    title: "V253 : Calendrier plus lisible",
    items: [
      { t: "Calendrier", d: "La production est une bande continue avec sa date de fin ; les arrivées, tests et départs sont des pastilles, et la présence client / NOBO deux petits ronds « C » et « N »." },
    ],
  },
  {
    id: "2026-11-v252",
    date: "2026-11-02",
    title: "V252 : Cash in pour les admins et corrections",
    items: [
      { t: "Cash in", d: "Ouvert aux admins, avec une vue de tout ce qui reste à facturer et à encaisser d'ici fin 2026.", admin: true },
      { t: "Commentaires", d: "Les admins suppriment un commentaire sans code, avec une simple confirmation.", admin: true },
      { t: "Connexion", d: "La vidéo de présentation se ferme correctement, et le bandeau « connexion interrompue » n'apparaît plus à la première connexion." },
    ],
  },
  {
    id: "2026-11-v251",
    date: "2026-11-02",
    title: "V251 : Gantt plus lisible",
    items: [
      { t: "Gantt", d: "Un losange gris montre le départ prévu au départ ; un pointillé le relie au départ actuel pour voir le glissement d'un coup d'œil. L'en-tête est plus léger." },
    ],
  },
  {
    id: "2026-10-v250",
    date: "2026-10-31",
    title: "V250 : des repères plus clairs",
    items: [
      { t: "Dérives", d: "La pastille rouge « +N j » indique toujours l'écart avec le planning initial. Le décalage de la dernière mise à jour est maintenant gris, avec une flèche « ↻ »." },
      { t: "Accueil", d: "Les cadrans ne sont plus coupés, et les chiffres clés suivent les mêmes couleurs que les KPI." },
    ],
  },
  {
    id: "2026-10-v249",
    date: "2026-10-31",
    title: "V249 : fenêtres vérifiées",
    items: [
      { t: "Fenêtres", d: "Le volet « Déclarer un retard », la fiche de tests et la fenêtre des états s'ouvrent de nouveau correctement, en entier et sur leur titre." },
    ],
  },
  {
    id: "2026-10-v248",
    date: "2026-10-31",
    title: "V248 : finitions des fenêtres",
    items: [
      { t: "Fenêtres", d: "L'arrière-plan est légèrement flouté sous toutes les fenêtres, et l'accueil apparaît plus vite." },
    ],
  },
  {
    id: "2026-10-v247",
    date: "2026-10-31",
    title: "V247 : fenêtres plus fluides",
    items: [
      { t: "Fenêtres", d: "Toutes les fenêtres s'ouvrent et se ferment de la même façon, en douceur. Au clavier, Tab reste dans la fenêtre ouverte et, à la fermeture, vous retrouvez le bouton d'où vous veniez." },
    ],
  },
  {
    id: "2026-10-v246",
    date: "2026-10-31",
    title: "V246 : KPI refaits",
    items: [
      { t: "KPI › Synthèse", d: "Cinq chiffres (production, départs du mois, PJ en retard, charge, livrées), les PJ à risque avec leur état, la charge plus lisible et le portefeuille en une barre.", admin: true },
      { t: "KPI › Semaines", d: "Nouvelle page : les 8 prochaines semaines en colonnes, avec la charge de l'atelier, les départs, les machines au banc et ce qui est à décider.", admin: true },
      { t: "KPI › Dérives", d: "La page s'ouvre sur la réponse : combien de machines partiront plus tard que prévu, le classement des dérives et les départs du mois.", admin: true },
    ],
  },
  {
    id: "2026-10-v245",
    date: "2026-10-30",
    title: "V245 : tout voir avec un affichage agrandi",
    items: [
      { t: "Affichage agrandi", d: "Si Windows agrandit l'affichage (125 %, 150 %), le site vous indique le zoom à faire (Ctrl et −) pour retrouver toutes les colonnes de la Liste. Le navigateur s'en souvient." },
    ],
  },
  {
    id: "2026-10-v244",
    date: "2026-10-30",
    title: "V244 : lecteur vidéo et pop-up Nouveautés",
    items: [
      { t: "Vidéo", d: "La fenêtre de la vidéo tient dans l'écran et garde toujours son bouton « Fermer »." },
      { t: "Nouveautés", d: "Le pop-up des nouveautés présente toutes les lignes à la suite, sans numéro de version.", admin: true },
    ],
  },
  {
    id: "2026-10-v243",
    date: "2026-10-30",
    title: "V243 : machines livrées = machines expédiées",
    items: [
      { t: "Machines livrées", d: "Le compteur des machines livrées compte maintenant les machines à l'état « Expédiée ». Les machines dont le départ est passé sans être « Expédiée » sont signalées juste en dessous, pour mettre leur état à jour." },
    ],
  },
  {
    id: "2026-10-v242",
    date: "2026-10-30",
    title: "V242 : la vidéo de présentation",
    items: [
      { t: "Vidéo", d: "Une vidéo de présentation du Cockpit vous est proposée à votre prochaine connexion. Pendant une semaine, vous la retrouvez dans la cloche en haut à droite." },
    ],
  },
  {
    id: "2026-10-v241",
    date: "2026-10-30",
    title: "V241 : projets EPC, le chef de projet est celui de l'EPC",
    items: [
      { t: "Projets EPC", d: "Pour un projet EPC, le chef de projet de la fiche (celui de l'EPC) est celui qui figure dans la Liste, les regroupements et les accueils. Le chef de projet ORC est en soutien : il apparaît seulement dans la fiche (« soutien ORC »), sans lien avec le projet EPC." },
    ],
  },
  {
    id: "2026-10-v240",
    date: "2026-10-30",
    title: "V240 : la cloche passe au rouge",
    items: [
      { t: "Cloche", d: "Quand une demande vous attend, la cloche en haut à droite et sa pastille passent en rouge." },
    ],
  },
  {
    id: "2026-10-v239",
    date: "2026-10-30",
    title: "V239 : les PJXX ne comptent nulle part",
    items: [
      { t: "Planificateur", d: "Les PJXX (estimations, pas des PJ vendus) ne sont plus publiés, ne comptent plus dans la charge atelier et n'apparaissent plus dans les modifications ni dans les écarts avant publication.", admin: true },
    ],
  },
  {
    id: "2026-10-v238",
    date: "2026-10-29",
    title: "V238 : personnes, rôles et responsable des testeurs",
    items: [
      { t: "Responsable des testeurs", d: "Nouveau rôle : il voit les machines en test de tous les testeurs (accueil et page Tests) et renseigne l'avancement de chaque test." },
      { t: "Personnes et rôles", d: "Retirer une personne de la liste (et la rétablir), ou coller une liste d'adresses @enogia.com pour ajouter plusieurs personnes d'un coup." },
      { t: "Mentions", d: "Les personnes ajoutées dans Personnes et rôles peuvent être taguées avec @, même si elles ne se sont jamais connectées." },
    ],
  },
  {
    id: "2026-10-v237",
    date: "2026-10-29",
    title: "V237 : nouvelle adresse du site",
    items: [
      { t: "Adresse", d: "Le site est maintenant à l'adresse cockpit-bu-orc.github.io/ENOGIA (bêta : cockpit-bu-orc.github.io/ENOGIA/beta). L'ancienne adresse ne fonctionne plus : mettez à jour vos favoris et réinstallez l'appli sur téléphone." },
    ],
  },
  {
    id: "2026-10-v236",
    date: "2026-10-29",
    title: "V236 : le site s'appelle « Cockpit BU ORC »",
    items: [
      { t: "Nom du site", d: "« Cockpit BU ORC » : « Cockpit » en gras, « BU ORC » surligné." },
    ],
  },
  {
    id: "2026-10-v235",
    date: "2026-10-29",
    title: "V235 : plus de cadrans, disposition commune",
    items: [
      { t: "Cadrans", d: "Nouveaux cadrans : dernières expédiées, visites client / NOBO, au banc cette semaine, machines par état, départs par mois, fermetures à venir, raccourcis vers les pages." },
      { t: "Disposition", d: "La disposition des cadrans (accueil, KPI, Tests) est la même pour tout le monde et seul le propriétaire peut la changer." },
    ],
  },
  {
    id: "2026-10-v234",
    date: "2026-10-29",
    title: "V234 : le site s'appelle « Cockpit ORC »",
    items: [
      { t: "Nom du site", d: "Le site s'appelle maintenant « Cockpit ORC » : « Cockpit » en gras, « ORC » surligné, dans le menu, l'accueil, l'écran de connexion et l'onglet du navigateur." },
    ],
  },
  {
    id: "2026-10-v233",
    date: "2026-10-29",
    title: "V233 : un fond plus discret",
    items: [
      { t: "Fond", d: "Le fond est plus discret : papier millimétré et un seul dessin pâle par page (cycle ORC, diagramme de Mollier ou rotor de turbine), sans texte. Les tableaux ont eux aussi un papier millimétré très léger." },
      { t: "Barre du haut", d: "Le nombre d'unités et la date de mise à jour ne sont plus affichés en haut de page." },
    ],
  },
  {
    id: "2026-10-v232",
    date: "2026-10-29",
    title: "V232 : le site s'appelle « BU ORC – Pilotage »",
    items: [
      { t: "Nom du site", d: "« BU ORC – Pilotage » remplace « ENOGIA – BU ORC » (menu, accueil, connexion, onglet du navigateur, appli installée). Le sous-titre ne change pas." },
    ],
  },
  {
    id: "2026-10-v231",
    date: "2026-10-29",
    title: "V231 : tout se fait sur le site, accueils de chaque poste visibles",
    items: [
      { t: "Planning", d: "Plus d'import de planning MS Project ni de planning initial : le planning actuel fait foi et ne change plus que par « Publier » dans le Planificateur. L'onglet Modifications devient le journal des publications." },
      { t: "Accueil", d: "Le propriétaire choisit l'accueil affiché (direction, chef de projet, testeur, chef d'atelier, directeur turbines, autres) et la personne vue. « Ajouter un cadran » range les cadrans par page du site, avec ce que chacun montre." },
      { t: "Tests", d: "Une machine expédiée a ses tests faits : elle n'apparaît plus en retard ni à faire." },
      { t: "Fond des pages", d: "Papier millimétré léger, motif de la page annoté (repères, cotes) en haut à droite et second motif en bas à gauche." },
    ],
  },
  {
    id: "2026-10-v230",
    date: "2026-10-29",
    title: "V230 : cadrans libres, états modifiables, bancs et couloirs",
    items: [
      { t: "Cadrans", d: "Placement libre : un cadran se pose où l'on veut (y compris en laissant du vide) ; seuls les cadrans qu'il recouvre descendent. La hauteur se règle en tirant le bord bas, la largeur au bord droit, les deux au coin." },
      { t: "États", d: "« Fabrication/Montage Fournisseurs » ; le Stockage externe peut être avant le montage interne ou après les tests et le packaging. Dans « Gérer les états », les états existants se renomment, se recolorent et reçoivent une explication (fiche du PJ) ; « Rétablir » revient à l'origine." },
      { t: "Planificateur", d: "Le ⚠ rouge des bancs ne compte plus les PJ archivés, expédiés, les slots libres ni les tests terminés ; « Répartir les tests sur les 2 bancs » active aussi « une machine à la fois par banc ». La priorité passe à gauche du n° de PJ ; boutons Priorité et S/N pour les masquer. En Couloirs, la charge atelier suit le défilement et s'aligne sur les couloirs." },
    ],
  },
  {
    id: "2026-10-v229",
    date: "2026-10-29",
    title: "V229 : un accueil pour chaque poste",
    items: [
      { t: "Accueil", d: "Chaque poste a son accueil et sa phrase d'ouverture : chef de projet (mes PJ, jalons, à traiter, FAT, avancement), testeur (au banc aujourd'hui, fiches à signer, ma semaine, arrivées au banc, résultats), chef d'atelier (charge, arrivées et départs, en montage, postes de test), directeur de production turbines (turbines prêtes, sans roue, pièces, dates prévisionnelles, stocks) et une page de base pour les autres personnes." },
    ],
  },
  {
    id: "2026-10-v228",
    date: "2026-10-29",
    title: "V228 : états plus clairs",
    items: [
      { t: "États", d: "« Fabrication FNR » devient « Fabrication fournisseurs » : l'ORC (armoire et skid) est fabriqué et monté chez les fournisseurs. « Non désignée » devient « Design en cours » : le design de l'ORC n'est pas encore complètement défini, la commande ne peut pas être passée." },
      { t: "Cadrans", d: "Disposition plus sobre : on glisse le cadran, on tire son bord droit ; plus de flèches ni de boutons sur les cadrans." },
    ],
  },
  {
    id: "2026-10-v227",
    date: "2026-10-29",
    title: "V227 : Production turbines — correction des fiches",
    items: [
      { t: "Production turbines", d: "Les turbines, arbres, pièces et références enregistrées se rouvrent et se modifient correctement.", admin: true },
    ],
  },
  {
    id: "2026-10-v226",
    date: "2026-10-29",
    title: "V226 : page Production turbines",
    items: [
      { t: "Production turbines", d: "Nouvelle page (menu Gestion) pour le suivi du montage des turbines : turbines prêtes et testées sans roue, stocks de roues et d'injecteurs, dates prévisionnelles, pièces (appro, contrôle qualité, non-conformités), tableau des turbines et des arbres où l'on glisse une carte pour changer d'étape, gamme et durées.", admin: true },
    ],
  },
  {
    id: "2026-10-v225",
    date: "2026-10-29",
    title: "V225 : un fond léger pour chaque page",
    items: [
      { t: "Fonds de page", d: "Chaque page a son motif discret dans le coin haut droit, en clair comme en sombre : cycle ORC sur l'accueil, tuyauterie sur la Liste, traces de mesure sur le Gantt et les Tests, isothermes sur le Calendrier, rotor de turbine sur le Manager." },
    ],
  },
  {
    id: "2026-10-v224",
    date: "2026-10-29",
    title: "V224 : bancs d'essai, zoom du planificateur, résumé des projets à plusieurs machines",
    items: [
      { t: "Fiches projet", d: "La fiche commune d'un PJ à plusieurs machines (PJ461-1, -2…) commence par un résumé : machines, avancement moyen, plus grande dérive, retards déclarés, FAT à venir, états, jalons et derniers messages.", admin: true },
      { t: "Accueil", d: "Les chiffres clés font partie des cadrans de l'accueil." },
    ],
  },
  {
    id: "2026-10-v223",
    date: "2026-10-28",
    title: "V223 : isothermes sur l'accueil",
    items: [
      { t: "Accueil", d: "Des courbes isothermes légères dans le coin haut droit donnent du relief au fond de l'accueil, en clair comme en sombre." },
    ],
  },
  {
    id: "2026-10-v222",
    date: "2026-10-28",
    title: "V222 : disposez vos cadrans",
    items: [
      { t: "Disposer les cadrans", d: "Sur l'accueil, KPI › Synthèse et Tests › Par semaine : « Disposer les cadrans » permet de les déplacer (glisser, ou ◀ ▶) et de les élargir ou rétrécir (− +). Votre disposition est gardée sur ce poste ; « Réinitialiser » revient à l'origine." },
    ],
  },
  {
    id: "2026-10-v221",
    date: "2026-10-28",
    title: "V221 : Machines ORC réparé, fiches regroupées par projet, liens plus simples",
    items: [
      { t: "Machines ORC", d: "Le menu du Manager ouvre bien la page Machines ORC (elle s'affichait vide).", admin: true },
      { t: "Fiches regroupées", d: "Dans Fiches projet, les machines d'un même PJ (PJ461-1, PJ461-2…) sont regroupées ; un clic sur le groupe affiche leur synthèse commune. Case pour désactiver.", admin: true },
      { t: "Calendrier", d: "Un clic sur la tuile d'un PJ ouvre sa fiche habituelle, avec un bouton « Pas de production le JJ/MM » (ou « Rétablir ») pour ce PJ seulement.", admin: true },
      { t: "Planificateur", d: "« Lier » ouvre une fenêtre à listes : commence après…, doit être finie avant…, type et décalage, liens existants supprimables. Slots libres masqués (case pour les afficher).", admin: true },
    ],
  },
  {
    id: "2026-10-v220",
    date: "2026-10-28",
    title: "V220 : le site devient « ENOGIA – BU ORC »",
    items: [
      { t: "Nouveau nom", d: "L'outil couvre maintenant toute la BU ORC : il s'appelle « ENOGIA – BU ORC », avec le sous-titre « Ordonnancement · Production · Tests · Projets · Cash in » (menu, connexion, titre de l'onglet, icône installée)." },
    ],
  },
  {
    id: "2026-10-v219",
    date: "2026-10-28",
    title: "V219 : KPI — la charge du planificateur, des camemberts, une sous-page Explorer",
    items: [
      { t: "Charge du planificateur", d: "La charge des KPI (Synthèse et Charge) vient du planificateur : heures planifiées, capacité de chaque semaine (y compris les semaines spéciales), jours fermés et sans production déduits.", admin: true },
      { t: "Camemberts", d: "Les répartitions (états, pays, gammes, causes et PJ en retard) sont en camemberts, avec les plus grandes parts et « Autres ».", admin: true },
      { t: "Plus clair", d: "La Synthèse ne garde que le pilotage ; répartitions et explorateur libre ont leur sous-page « Explorer ».", admin: true },
    ],
  },
  {
    id: "2026-10-v218",
    date: "2026-10-28",
    title: "V218 : un clic sur la tuile d'un PJ, et le planificateur suit",
    items: [
      { t: "Clic sur la tuile", d: "Dans le Calendrier (vue Jour), un clic sur la tuile d'un PJ un jour ouvré de sa production ouvre : pas de production ce jour pour ce PJ (ou la rétablir), ouvrir sa fiche, ou fermer l'atelier ce jour-là.", admin: true },
      { t: "Le planificateur suit", d: "Les jours sans production d'un PJ allongent ses tâches d'atelier d'autant (hachures sur la barre) et ne comptent pas dans la charge ; les fermetures de l'atelier étaient déjà prises en compte.", admin: true },
    ],
  },
  {
    id: "2026-10-v217",
    date: "2026-10-28",
    title: "V217 : Cash in et Turbines en pages, un Manager mieux rangé",
    items: [
      { t: "Cash in et Turbines", d: "Dans le menu de gauche, ce sont maintenant de vraies pages du site (plus des onglets du Manager).", admin: true },
      { t: "Machines ORC sur une page", d: "N° de série, chef de projet, pays, état et présence client / NOBO aux tests dans le même tableau ; « Gérer les états » y est aussi.", admin: true },
      { t: "Manager regroupé", d: "Pilotage : KPI et Retards (Déclarer, Analyse). Projets : Fiches projet (et Point hebdo), Machines ORC. Réglages : Calendrier de production (jours sans production, fermetures) et Personnes et site.", admin: true },
      { t: "Nouveaux PJ à l'import", d: "Après un import du planning, les PJ absents du planning initial sont signalés avec un bouton pour les y ancrer.", admin: true },
    ],
  },
  {
    id: "2026-10-v216",
    date: "2026-10-28",
    title: "V216 : les pages KPI parlent la même langue",
    items: [
      { t: "Chiffres clés", d: "Sur Charge, Dérives, Avancement et Retards : libellé, chiffre, une ligne d'explication, comme la Synthèse ; rouge seulement quand c'est mauvais.", admin: true },
      { t: "Retards en classement", d: "Causes et PJ les plus touchés en barres triées d'une seule couleur, à la place des camemberts à 8 parts.", admin: true },
      { t: "Graphiques plus nets", d: "Grille légère horizontale, lignes fines sans points, barres nettes, couleurs des étapes pour la charge, plus de lignes alternées ni de total au centre des anneaux.", admin: true },
    ],
  },
  {
    id: "2026-10-v215",
    date: "2026-10-28",
    title: "V215 : KPI — un tableau de pilotage",
    items: [
      { t: "Cinq chiffres", d: "En tête de KPI › Synthèse : machines en production, départs d'ici 30 jours (et combien en dérive), dérive moyenne du départ, charge des 4 prochaines semaines face à la capacité, PJ avec un retard déclaré et leur 1re cause.", admin: true },
      { t: "PJ à risque", d: "Les PJ dont le départ dérive le plus, triés, avec leur état et leur date de départ ; un clic ouvre la fiche projet.", admin: true },
      { t: "Charge et portefeuille", d: "La charge atelier des 6 prochaines semaines face à la capacité (jours fermés et sans production déduits) et le portefeuille par état en une barre.", admin: true },
    ],
  },
  {
    id: "2026-10-v214",
    date: "2026-10-28",
    title: "V214 : planificateur — lignes plus basses, liens en tirant, phase et ressource",
    items: [
      { t: "Hauteur des lignes", d: "Un curseur « Hauteur des lignes » règle la hauteur des lignes du Gantt (Arrivée, Production, Tests…), de 24 à 44 px.", admin: true },
      { t: "Lier en tirant", d: "Tirez une barre vers le haut ou le bas et lâchez-la sur la tâche qui suit : le lien fin → début est créé (« Lier » reste disponible).", admin: true },
      { t: "Phase et ressource", d: "Sur chaque tâche, un clic sur sa ressource choisit la phase (Production, Tests, Packing) et la ressource (atelier, testeur, un testeur nommé). « ＋ Ajouter une tâche » ouvre la fenêtre complète.", admin: true },
    ],
  },
  {
    id: "2026-10-v213",
    date: "2026-10-28",
    title: "V213 : les jours de production se règlent dans le Calendrier",
    items: [
      { t: "Un clic sur un jour", d: "Dans le Calendrier (vue Jour), un clic sur la date ouvre ses options : jour non travaillé pour tout l'atelier, ou pas de production pour certains PJ ce jour-là.", admin: true },
      { t: "Le Gantt suit", d: "Les jours fermés ou sans production coupent les barres du Gantt (hachures) ; une info-bulle dit pourquoi." },
      { t: "La charge suit", d: "La charge atelier des KPI se répartit sur les jours réellement travaillés : un jour retiré n'est plus compté.", admin: true },
    ],
  },
  {
    id: "2026-10-v212",
    date: "2026-10-28",
    title: "V212 : un Manager plus simple, Cash in à portée de clic",
    items: [
      { t: "Cash in et Turbines dans le menu", d: "Les personnes qui ont accès au Cash in le trouvent directement dans le menu de gauche (rubrique Gestion), avec les Turbines pour le propriétaire.", admin: true },
      { t: "Sous-menus en surimpression", d: "Dans le Manager, survolez une rubrique du menu : ses sous-pages s'ouvrent à côté, un clic suffit.", admin: true },
      { t: "Machines ORC", d: "Une seule page pour chaque machine : N° de série, chef de projet, pays et état, plus « Statut & présence ». L'onglet Suivi disparaît (la santé des projets est dans les fiches).", admin: true },
      { t: "Fiche projet et Point hebdo", d: "Le point hebdo devient une sous-page de Fiche projet.", admin: true },
      { t: "Réglages", d: "« Accès Manager » et « Personnes et rôles » ne font plus qu'une page ; l'onglet Imports est supprimé (le repère Planning initial est en tête des KPI › Synthèse).", admin: true },
    ],
  },
  {
    id: "2026-10-v211",
    date: "2026-10-28",
    title: "V211 : planificateur — nouveaux PJ et tâches, 2 bancs, liens en deux clics",
    items: [
      { t: "Nouveau PJ", d: "« ＋ Nouveau PJ » crée un PJ avec ses tâches Arrivée → Production → Tests → Packing → Départ, enchaînées, durées du modèle de la gamme, ressources (atelier, banc, testeur) et tâches supplémentaires. Un PJ du planning reprend ses dates.", admin: true },
      { t: "Tâches", d: "« ＋ Tâche » ajoute une tâche à un PJ (phase Production / Tests / Packing, ressource, durée, heures, placée après une autre) ; ⋮⋮ pour changer l'ordre des tâches ; « Fin de production » s'appelle Packing.", admin: true },
      { t: "Liens en deux clics", d: "« Lier » sur une tâche, puis clic sur la tâche qui doit suivre ; un message confirme le lien.", admin: true },
      { t: "2 bancs de tests", d: "Chaque PJ a son banc (Banc 1 / 2 sur la ligne Tests), deux couloirs de bancs, et « Répartir les tests sur les 2 bancs » dans Règles.", admin: true },
      { t: "Navigation", d: "Clic droit maintenu pour faire glisser le Gantt et les couloirs ; tâche mère plus fine ; hauteur des couloirs au curseur ; la liste laisse la place au Gantt sur un petit écran.", admin: true },
    ],
  },
  {
    id: "2026-10-v210",
    date: "2026-10-28",
    title: "V210 : Cash in pour les chefs de projet, tous les PJ dans le planning des bancs",
    items: [
      { t: "Cash in ouvert aux admins", d: "Les chefs de projet admins remplissent et mettent à jour le Cash in depuis leur session, et retrouvent le bloc Cash in sur leur accueil.", admin: true },
      { t: "Cash in allégé", d: "Plus de boutons « Sauvegarde JSON » ni « Importer / Reprendre un fichier », plus de mention technique.", admin: true },
      { t: "Planning des bancs", d: "Tous les PJ en cours avec une période de tests, chacun sur sa ligne, en colonnes séparées : PJ, gamme, testeur, client, NOBO, tests. Hors des 3 semaines, une flèche dit quand ; option « PJ sans période »." },
    ],
  },
  {
    id: "2026-10-v209",
    date: "2026-10-28",
    title: "V209 : la page Tests en grille, claire et alignée",
    items: [
      { t: "Planning des bancs", d: "Sous le bandeau « Au banc maintenant », une ligne par machine sur 3 semaines : n° de PJ, gamme, testeurs, avancement, puis la barre de ses jours de tests (or en cours, rouge en retard, vert terminé, contour = prévu) et les venues client / NOBO. ◀ ▶ pour avancer d'une semaine." },
      { t: "Par testeur", d: "La même grille, une ligne par testeur : ses machines, ou « libre ». On affecte toujours en glissant une barre sur un testeur." },
      { t: "Catalogue", d: "Un tableau par partie (interne, client, NOBO) : n°, test, objectifs, actions." },
    ],
  },
  {
    id: "2026-10-v208",
    date: "2026-10-28",
    title: "V208 : un planificateur plus lisible",
    items: [
      { t: "La charge toujours sous les yeux", d: "Le graphique de charge atelier reste collé en bas de l'écran (Gantt, liste et couloirs) ; « Réduire » le rend plus bas.", admin: true },
      { t: "Capacité d'une semaine", d: "Cliquez une semaine du graphique pour lui donner sa propre capacité (absences, renfort, fermeture) ; « Revenir à la normale » l'efface. Le nivellement en tient compte.", admin: true },
      { t: "On se repère", d: "Chaque barre du Gantt porte le n° du PJ et le nom de la tâche (dedans, ou juste après si elle est courte) ; dans les couloirs, le n° de PJ est toujours écrit.", admin: true },
      { t: "À votre taille", d: "Couloirs serrés, normaux ou larges ; largeur de la liste réglable en « Liste + Gantt » en glissant son bord (double-clic : largeur normale).", admin: true },
      { t: "Mode sombre", d: "Textes, boutons, flèches de liens, couloirs et infobulles relisent les couleurs du thème : plus de texte invisible.", admin: true },
    ],
  },
  {
    id: "2026-10-v207",
    date: "2026-10-27",
    title: "V207 : les tests en grand calendrier",
    items: [
      { t: "Un calendrier à la place des colonnes", d: "Trois semaines du lundi au vendredi : chaque machine est une barre posée sur ses jours de tests, avec la gamme, le testeur, « jour 2 / 4 » ou le retard et sa barre test par test." },
      { t: "Lisible d'un coup d'œil", d: "Or en cours, rouge en retard, vert terminé, neutre à venir ; contour orange si un testeur est pris ailleurs. Aujourd'hui est surligné, les jours fériés grisés, les venues client et NOBO posées sur leur jour." },
      { t: "Toujours en tête", d: "Le bandeau « Au banc maintenant » et les derniers résultats restent au-dessus du calendrier ; un clic sur une barre ouvre la fiche de tests." },
    ],
  },
  {
    id: "2026-10-v206",
    date: "2026-10-27",
    title: "V206 : le planificateur repart de vos dates",
    items: [
      { t: "Reprendre les dates du planning", d: "Un bouton recrée le plan avec les dates actuelles de tous les PJ, en gardant la capacité et les modèles par gamme (Ctrl+Z pour revenir).", admin: true },
      { t: "Une charge plus complète", d: "Un PJ sans heures atelier reprend le modèle de sa gamme, sinon la moyenne des PJ de la même gamme ; c'est signalé en tête et ces estimations ne sont jamais publiées.", admin: true },
    ],
  },
  {
    id: "2026-10-v205",
    date: "2026-10-27",
    title: "V205 : la page Tests prend vie",
    items: [
      { t: "Au banc maintenant", d: "En tête de la vue par semaine, une carte par machine en test aujourd'hui : avancement en anneau, test en cours, testeurs, « jour 3 / 5 » ou le retard, et la prochaine machine attendue." },
      { t: "Une barre par test", d: "La barre d'avancement est découpée test par test : vert réussi, or en cours, rouge échec, gris à faire (cartes, bandeau et fiche de tests)." },
      { t: "Derniers résultats", d: "Le fil des réussites et des échecs des 14 derniers jours, avec le testeur et l'heure ; un clic ouvre la fiche de la machine." },
    ],
  },
  {
    id: "2026-10-v204",
    date: "2026-10-27",
    title: "V204 : le planificateur, rien que pour vous",
    items: [
      { t: "Onglet Planificateur", d: "Sous Tests, réservé au propriétaire : ordre des machines, arrivées, durées, liens entre PJ, dates forcées et charge par semaine, dans un brouillon qui ne change rien pour les autres avant « Publier ».", admin: true },
      { t: "Modèles par gamme", d: "Durées et heures habituelles de chaque phase par gamme, modifiables et applicables aux PJ en un clic.", admin: true },
      { t: "Fiche PJ", d: "Les sous-étapes d'une étape s'affichent quand on clique dessus (plus au survol)." },
    ],
  },
  {
    id: "2026-10-v203",
    date: "2026-10-27",
    title: "V203 : une seule fiche PJ, qui explique où en est la machine",
    items: [
      { t: "La même fiche partout", d: "Liste, Gantt, Calendrier et accueil ouvrent la même fiche au centre de l'écran (sur téléphone, elle monte du bas)." },
      { t: "Où en est la machine", d: "L'avancement en anneau, le nom de l'étape et ce qu'elle signifie, l'étape suivante, puis les sous-étapes (survolez une étape pour voir les siennes)." },
      { t: "Le calendrier en un coup d'œil", d: "Une mini-frise avec aujourd'hui, le départ et l'écart au planning initial, et les pastilles utiles : présence, tests, turbine." },
    ],
  },
  {
    id: "2026-10-v202",
    date: "2026-10-27",
    title: "V202 : la fiche PJ en pop-up central, PV de debug au format ENOGIA",
    items: [
      { t: "Fiche PJ au centre de l'écran", d: "Dans la Liste, la fiche s'ouvre au centre avec un flou derrière, en douceur, et se referme de la même façon. On y retrouve le parcours avec le nom de chaque étape." },
      { t: "PV de debug machine", d: "Le PDF des tests devient le PV de debug machine interne, à la forme du modèle ENOGIA : page de garde, informations de la machine, résultats et validation." },
      { t: "Écrans mieux proportionnés", d: "Les graphiques et les grilles du Manager reprennent une taille adaptée à l'écran." },
    ],
  },
  {
    id: "2026-10-v201",
    date: "2026-10-27",
    title: "V201 : la fiche suiveuse, des cadres à la bonne taille",
    items: [
      { t: "Fiche suiveuse dans la Liste", d: "Le détail d'un PJ montre le parcours avec le nom de chaque étape (faites, en cours, à venir et leurs dates), puis le chef de projet, la présence, le dernier commentaire et trois actions." },
      { t: "Moins de blanc", d: "Les cadres prennent la taille de leur contenu : marges réduites, graphiques à la hauteur de leurs données, angles harmonisés." },
    ],
  },
  {
    id: "2026-10-v200",
    date: "2026-10-27",
    title: "V200 : fiche PDF en trois pages, tests terminés",
    items: [
      { t: "Fiche PDF des tests", d: "Une page de garde avec le résultat (conforme, non conforme ou non terminé), une page d'informations sur la machine, puis les résultats des tests et la validation signée." },
      { t: "Colonne « Terminés »", d: "Sur la page Tests, une machine dont tous les tests sont faits (ou validée) passe dans une colonne « Terminés », comme dans un Kanban." },
    ],
  },
  {
    id: "2026-10-v199",
    date: "2026-10-27",
    title: "V199 : le détail d'un PJ se déplie dans la Liste",
    items: [
      { t: "Plus de fenêtre ni de volet dans la Liste", d: "Un clic sur une ligne déplie le détail juste dessous : parcours, chiffres clés, commentaires, retards et actions. Un second clic ou Échap le replie." },
      { t: "Plus de place pour les colonnes", d: "Sans le volet de droite, la Liste occupe toute la largeur." },
    ],
  },
  {
    id: "2026-10-v198",
    date: "2026-10-27",
    title: "V198 : le tableau du Cash in, comme dans l'artefact",
    items: [
      { t: "Grand tableau modifiable", d: "Le Cash in reprend le tableau de l'artefact, directement dans le site : montant, dates prévues au départ, actualisées et réelles, statut et commentaire se modifient dans la cellule.", admin: true },
    ],
  },
  {
    id: "2026-10-v197",
    date: "2026-10-27",
    title: "V197 : un seul thème, tests plus compacts",
    items: [
      { t: "Un seul thème", d: "Le clair d'Ardoise et le sombre de Salle de contrôle forment désormais un thème unique ; il ne reste que le choix clair / sombre." },
      { t: "Page Tests plus compacte", d: "Chaque machine tient sur deux lignes : PJ, gamme, projet, dates, testeurs, signaux et avancement." },
      { t: "Liste plus lisible", d: "Le point de dérive à côté du PJ disparaît (l'écart est déjà dans la colonne Départ) ; les étiquettes de l'import restent." },
      { t: "Projets EPC", d: "Pour un projet EPC, c'est le chef de projet ORC qui apparaît dans les listes et les regroupements." },
      { t: "Manager en pleine largeur", d: "Les pages du Manager prennent tout l'écran, avec des tableaux plus réguliers.", admin: true },
    ],
  },
  {
    id: "2026-10-v196",
    date: "2026-10-27",
    title: "V196 : un espace Manager plus aéré",
    items: [
      { t: "Un seul menu", d: "Dans le Manager, le menu de gauche affiche directement ses rubriques (KPI, Suivi, Retards, Fiches…) ; « Revenir au planning » en haut.", admin: true },
      { t: "Sous-pages en onglets", d: "Chaque page a le même en-tête : titre, une phrase, actions à droite, puis ses sous-pages en onglets. Les filtres se rangent dans un bouton.", admin: true },
      { t: "Fiches projet", d: "La liste des projets se replie en languette : la fiche prend toute la largeur.", admin: true },
    ],
  },
  {
    id: "2026-10-v195",
    date: "2026-10-27",
    title: "V195 : menu, signatures en image, accueil plus fluide",
    items: [
      { t: "Menu de gauche", d: "Il reste en mini-barre ; la flèche du bas l'ouvre en entier, et il se replie dès que vous choisissez une page." },
      { t: "Signer une fiche de tests", d: "Chaque testeur indique son nom, sa fonction et dépose l'image de sa signature. La fiche PDF ne garde que ces signatures." },
      { t: "Accueil", d: "Les tuiles apparaissent plus en douceur et prennent la place qu'il leur faut." },
      { t: "Chefs de projet", d: "Le chef de projet d'une fiche se saisit librement : un nouveau nom peut être ajouté." },
      { t: "Cash in", d: "Le Cash in retrouve le format de l'artefact ; la nouvelle présentation reste à un clic.", admin: true },
    ],
  },
  {
    id: "2026-10-v194",
    date: "2026-10-27",
    title: "V194 : Cash in complet dans le site",
    items: [
      { t: "Projets, Cash par mois, Écarts", d: "Les trois vues du Cash in sont maintenant dans le site : synthèse par PJ, cash mois par mois (initial vs réel, tenue des dates, tableau PJ × mois) et écarts en jours.", admin: true },
    ],
  },
  {
    id: "2026-10-v193",
    date: "2026-10-27",
    title: "V193 : le Cash in intégré au site",
    items: [
      { t: "Cash in dans le site", d: "Plus de page à part : chiffres clés, « À traiter », jalons par PJ et volet d'édition, aux couleurs du site. Import, sauvegarde et export Excel conservés.", admin: true },
    ],
  },
  {
    id: "2026-10-v192",
    date: "2026-10-27",
    title: "V192 : des couleurs d'état bien distinctes",
    items: [
      { t: "Chaque état a sa couleur", d: "Plus de couleurs presque identiques : avant production en rouge, lilas et orange, montage en bleus, tests en or, packaging en sarcelle, expédiée en vert foncé." },
      { t: "Étiquettes Client et NOBO", d: "Nouvelles étiquettes avec icône, liseré (bleu acier pour le client, rouge pour NOBO) et date." },
      { t: "Camemberts plus lisibles", d: "Les parts par pays et par chef de projet ont chacune une teinte franche." },
    ],
  },
  {
    id: "2026-10-v191",
    date: "2026-10-27",
    title: "V191 : menus discrets, projets EPC, plusieurs chefs de projet",
    items: [
      { t: "Menus qui se replient seuls", d: "Le menu de gauche et celui du Manager restent réduits et s'ouvrent au survol ; une épingle les garde ouverts." },
      { t: "Plusieurs chefs de projet", d: "Un projet peut avoir plusieurs chefs ; il apparaît chez chacun d'eux (fiches, filtres, accueil)." },
      { t: "Projets EPC", d: "Une pastille EPC, avec le chef de projet ORC, signale les projets EPC dans la liste et les fiches." },
      { t: "Machines expédiées masquées", d: "Les machines expédiées n'apparaissent plus dans la liste des fiches projet (case « Expédiées » pour les revoir)." },
      { t: "Accueil réglé par le super admin", d: "Rôle et blocs de l'accueil de chaque personne dans Manager › Réglages › Personnes et rôles ; le Cash in apparaît sur l'accueil direction.", admin: true },
    ],
  },
  {
    id: "2026-10-v190",
    date: "2026-10-27",
    title: "V190 : fiches par chef de projet, fiche PJ plus claire",
    items: [
      { t: "Une fiche PJ plus claire", d: "En-tête sur une ligne, parcours en 5 étapes avec l'étape en cours, prochain jalon, écart, client / NOBO et dernier commentaire ; actions en bas." },
      { t: "Tous les projets d'un chef d'un coup", d: "Dans les fiches projet, la liste se range par chef de projet ; un clic sur son nom affiche tous ses projets en cartes.", admin: true },
    ],
  },
  {
    id: "2026-10-v189",
    date: "2026-10-27",
    title: "V189 : tests en pop-up, calendrier et fiche PDF signée",
    items: [
      { t: "La fiche de tests en grand", d: "Un clic sur une machine ouvre sa fiche au centre de l'écran : avancement, réussis, échecs, testeurs et tests." },
      { t: "Signer ses tests", d: "Chaque testeur signe au doigt ou à la souris ; la fiche PDF reprend le projet, les tests, les heures et les signatures, au format ENOGIA." },
      { t: "Nouveau calendrier des tests", d: "Deux semaines par testeur, une barre par machine avec sa gamme et son avancement ; ligne « Sans testeur » en évidence." },
      { t: "Affecter en glissant", d: "Glissez une barre du calendrier sur un testeur pour lui confier la machine.", admin: true },
    ],
  },
  {
    id: "2026-10-v188",
    date: "2026-10-27",
    title: "V188 : un accueil pour chaque rôle",
    items: [
      { t: "Votre accueil selon votre rôle", d: "Testeur : vos tests du jour, fiches à signer, votre semaine. Chef de projet : vos PJ et retards, jalons des 3 semaines, FAT client. Chef d'atelier : arrivées, départs et postes de test." },
      { t: "Affecté aux tests ? Vous êtes prévenu", d: "La cloche signale les nouvelles affectations aux tests, avec un lien pour les ajouter à votre agenda Google." },
      { t: "Personnes et rôles", d: "Manager › Réglages : rôle de chaque compte et ses PJ, un par un ou tous ceux d'un chef de projet d'un coup.", admin: true },
      { t: "Invitations Google Agenda", d: "Sur la fiche de tests, « Inviter les testeurs » ouvre Google Agenda avec la période et les testeurs déjà invités.", admin: true },
    ],
  },
  {
    id: "2026-10-v187",
    date: "2026-10-27",
    title: "V187 : les testeurs renseignent leurs tests",
    items: [
      { t: "Avancement par les testeurs", d: "Le testeur affecté indique pour chaque test : à faire, en cours, réussi ou échec. Son nom, la date et l'heure sont enregistrés." },
      { t: "Gamme sur chaque carte", d: "La gamme de la machine (ORC 50, ORC 100…) apparaît sur la carte et dans le volet de détail." },
      { t: "Anciennes machines", d: "Une fois la période de tests passée, un admin peut forcer la validation, même sans testeur ni test coché.", admin: true },
      { t: "Titres", d: "Titres de page plus grands ; le titre répété sous l'en-tête de la page Tests est retiré." },
    ],
  },
  {
    id: "2026-10-v186",
    date: "2026-10-27",
    title: "V186 : une page Tests par semaine",
    items: [
      { t: "Les tests de la semaine en un coup d'œil", d: "Trois colonnes : cette semaine, la semaine prochaine, dans deux semaines. Chaque machine en test y a sa carte : testeurs, présence client ou NOBO, avancement." },
      { t: "Cocher les tests faits", d: "Cliquez une carte : le volet de droite montre les testeurs et la liste des tests à réaliser, à cocher une fois faits." },
      { t: "Rien n'est oublié", d: "Les cartes signalent « Sans testeur », « Conflit » et « En retard » (période passée, tests pas tous faits). « Seulement mes tests » pour les testeurs." },
    ],
  },
  {
    id: "2026-10-v185",
    date: "2026-10-27",
    title: "V185 : thème mixte, titres en couleur, droits des admins",
    items: [
      { t: "Thème Ardoise revu", d: "En clair, le gris froid d'Ardoise ; en sombre, le marine et l'or. C'est le thème par défaut ; « Salle de contrôle » reste au choix." },
      { t: "Chaque page a sa couleur", d: "Le trait sous le titre change de couleur selon la page : liste, Gantt, calendrier, modifications, commentaires, tests." },
      { t: "Vue d'ensemble animée", d: "Les camemberts se dessinent l'un après l'autre, avec leur total au centre ; les totaux sont en gras." },
      { t: "Admins", d: "Les admins ont désormais les mêmes droits que le super admin (réglages, suppressions, fiches, rapport CODIR), sauf le Cash in.", admin: true },
    ],
  },
  {
    id: "2026-10-v184",
    date: "2026-10-26",
    title: "V184 : un Gantt lisible",
    items: [
      { t: "Une barre par machine, par étape", d: "Chaque barre se découpe en production, tests et fin de production jusqu'au départ, au lieu des pastilles qui se chevauchaient." },
      { t: "L'écart écrit en clair", d: "Au bout de chaque barre : « à l'heure », « +5 j » ou « +12 j », en vert, orange ou rouge ; le planning initial apparaît en pointillés." },
      { t: "Lignes alignées", d: "Chaque nom de machine est maintenant exactement en face de sa barre, même en bas d'une longue liste." },
    ],
  },
  {
    id: "2026-10-v183",
    date: "2026-10-26",
    title: "V183 : ORDO & OPS – BU ORC",
    items: [
      { t: "Nouveau nom", d: "Le site s'appelle désormais ORDO & OPS – BU ORC : ordonnancement, planning de production, suivi des tests et pilotage des projets." },
      { t: "Titres plus lisibles", d: "Chaque page affiche son titre en plus grand, sans le mot « Planning » au-dessus." },
      { t: "Connexion et accueil", d: "Écran de connexion avec une carte du monde en fond et un écran d'accueil après connexion dans le style du site." },
      { t: "Thème", d: "Le thème « Salle de contrôle » est utilisé par défaut ; « Ardoise » reste disponible dans le menu Apparence." },
    ],
  },
  {
    id: "2026-10-v182",
    date: "2026-10-26",
    title: "V182 : nouveau thème « Salle de contrôle »",
    items: [
      { t: "Salle de contrôle", d: "Un second style au choix dans le menu Apparence : ardoise sombre et dense, pensé pour l'écran d'atelier et la tablette, avec les mêmes couleurs d'étapes." },
      { t: "Style plus net", d: "Les derniers restes de l'ancien effet « en relief » ont disparu : filets fins et fonds plats partout." },
    ],
  },
  {
    id: "2026-10-v181",
    date: "2026-10-26",
    title: "V181 : des mouvements plus fluides",
    items: [
      { t: "Passage d'une vue à l'autre", d: "Accueil, liste, Gantt et calendrier apparaissent en fondu ; les lignes de la liste arrivent l'une après l'autre." },
      { t: "Réponse au clic", d: "Les boutons s'enfoncent légèrement, les barres se déploient, les messages glissent depuis la droite." },
      { t: "Plus léger pour l'ordinateur", d: "Toutes les animations sont courtes et désactivées si l'ordinateur demande moins de mouvement." },
    ],
  },
  {
    id: "2026-10-v180",
    date: "2026-10-26",
    title: "V180 : messages clairs et planning plus lisible",
    items: [
      { t: "Messages discrets", d: "Les erreurs et confirmations s'affichent en bas à droite, sans bloquer la page, et se ferment seules." },
      { t: "Hors ligne signalé", d: "Si la connexion aux données est perdue, un bandeau le dit et propose de recharger, au lieu d'afficher des données figées." },
      { t: "Vues prêtes dans la liste", d: "Le menu Colonnes propose une vue Atelier et une vue Direction en un clic." },
      { t: "Gantt et calendrier", d: "Dans le Gantt, le prochain jalon de chaque machine ressort et les jalons passés s'estompent ; la légende du calendrier rappelle les abréviations." },
    ],
  },
  {
    id: "2026-10-v179",
    date: "2026-10-26",
    title: "V179 : écran de connexion et en-tête allégé",
    items: [
      { t: "Nouvel écran de connexion", d: "Plus clair et en un seul clic : « Continuer avec Google », avec ce que l'on trouve dans le site." },
      { t: "Session d'une journée", d: "Pour la sécurité, la session se ferme chaque soir à minuit ; il suffit de se reconnecter le lendemain." },
      { t: "Logo en haut du menu", d: "Le logo ENOGIA passe en haut du menu de gauche et la page commence tout de suite, sans bandeau." },
    ],
  },
  {
    id: "2026-10-v178",
    date: "2026-10-26",
    title: "V178 : plus de place pour le contenu",
    items: [
      { t: "En-tête discret", d: "Le grand titre disparaît : chaque page a le sien. En descendant dans la page, la barre du haut s'efface et seul le logo reste ; elle revient dès qu'on remonte." },
      { t: "Vue d'ensemble qui se replie", d: "Dans la liste, la vue d'ensemble se replie toute seule quand on descend et se rouvre en haut de page." },
      { t: "Fiche synthèse plein écran", d: "Un bouton replie le menu du Manager et la liste des projets pour laisser toute la place à la fiche ; au survol d'une icône, ses sous-pages s'affichent et s'ouvrent d'un clic.", admin: true },
      { t: "Pilotage aligné", d: "Les trois colonnes du bloc Pilotage commencent au même niveau et leurs cartes ont la même hauteur." },
    ],
  },
  {
    id: "2026-10-v177",
    date: "2026-10-26",
    title: "V177 : nouvelles couleurs, nouvelle police, nouvelles icônes",
    items: [
      { t: "Une palette pour tout le site", d: "Bleu marine, bleu clair, or, vert forêt et vert sombre pour les étapes ; orange et tomate pour les alertes ; chaque état et chaque gamme a sa couleur, partout la même." },
      { t: "Nouvelle police", d: "Cabinet Grotesk pour les titres et les chiffres, Satoshi pour le texte." },
      { t: "Nouvelles icônes", d: "Toutes les icônes viennent désormais de la famille Phosphor, plus nettes et homogènes." },
    ],
  },
  {
    id: "2026-10-v176",
    date: "2026-10-26",
    title: "V176 : vue d'ensemble compacte, accès à la fiche synthèse",
    items: [
      { t: "Camemberts de retour", d: "La vue d'ensemble de la liste reprend ses camemberts en couleur, en plus compact : légende à côté de chaque anneau." },
      { t: "Plaques plus claires", d: "Les n° de PJ gardent leur plaque, sur fond clair au lieu du bleu marine." },
      { t: "Vers la fiche synthèse", d: "Depuis la fiche d'un projet, un bouton « Fiche synthèse » ouvre directement sa fiche dans le Manager.", admin: true },
      { t: "Thèmes", d: "Les thèmes Forêt et Cuivre sont retirés ; Atelier et Ardoise restent au choix." },
    ],
  },
  {
    id: "2026-10-v175",
    date: "2026-10-26",
    title: "V175 : le style « Atelier » sur tout le site",
    items: [
      { t: "Suivi et Manager", d: "Modifications, Commentaires, Tests et Manager adoptent le même style : n° de PJ sur plaques, intitulés d'atelier, grands chiffres." },
      { t: "Chiffres clés du Manager", d: "Chaque indicateur s'affiche en grand chiffre sous un filet bleu marine, avec un petit repère de couleur à côté de son libellé." },
    ],
  },
  {
    id: "2026-10-v174",
    date: "2026-10-26",
    title: "V174 : Gantt, Calendrier et fiche au style « Atelier »",
    items: [
      { t: "Plaques de machine partout", d: "Dans le Gantt et le Calendrier, chaque n° de PJ est sur sa plaque, avec un liseré à la couleur de son état." },
      { t: "Commandes plus franches", d: "Semaine / Jour, « Par projet » et « Aujourd'hui » passent en bleu marine quand ils sont actifs ou survolés." },
      { t: "Fiche projet", d: "Grande plaque de PJ, nom du projet en titre, onglets soulignés." },
    ],
  },
  {
    id: "2026-10-v173",
    date: "2026-10-26",
    title: "V173 : nouveau style « Atelier »",
    items: [
      { t: "Un nouveau style", d: "Fond crème, menu latéral bleu marine avec repère jaune, grands titres et grands chiffres : le planning prend l'allure d'un journal d'atelier. Les anciens thèmes restent disponibles dans le menu Apparence." },
      { t: "Accueil et liste refaits", d: "Les n° de PJ apparaissent sur des plaques, chaque ligne de la liste porte la couleur de son état, et les chiffres se comptent à l'ouverture." },
      { t: "Des transitions douces", d: "Pages qui apparaissent en fondu, barres qui se remplissent, lignes qui glissent au survol — désactivées si votre ordinateur demande moins d'animations." },
    ],
  },
  {
    id: "2026-10-v172",
    date: "2026-10-26",
    title: "V172 : Calendrier sans bulles, étapes nommées",
    items: [
      { t: "Plus de bulles au survol", d: "Le calendrier n'affiche plus d'infobulle quand on passe la souris sur une case ; un clic ouvre toujours la fiche." },
      { t: "Chaque jour nomme son étape", d: "En vue Jour, chaque case affiche à nouveau l'étape : en entier quand la place le permet, sinon en abrégé (Arr., Prod, Tests, Fin, Dép.)." },
    ],
  },
  {
    id: "2026-10-v171",
    date: "2026-10-26",
    title: "V171 : Liste, Gantt et fiche plus lisibles",
    items: [
      { t: "Liste : vue d'ensemble en barres", d: "La répartition par gamme, pays et chef de projet se lit en barres triées, l'état en une barre découpée ; l'en-tête du tableau est plus discret." },
      { t: "Gantt : une couleur par niveau d'écart", d: "Barre verte à l'heure (≤ 3 j), orange de 4 à 10 j de retard, rouge au-delà ; un trait fin montre le planning initial." },
      { t: "Fiche projet plus claire", d: "N° de PJ, nom du projet et état en tête, puis chef de projet, gamme, pays et départ ; les 4 étapes en une barre qui se remplit au fil du projet." },
    ],
  },
  {
    id: "2026-10-v170",
    date: "2026-10-26",
    title: "V170 : Calendrier recentré, tout au clavier",
    items: [
      { t: "Calendrier : la semaine passée et les 3 suivantes", d: "À l'ouverture et sur « Aujourd'hui », le calendrier montre la semaine passée à gauche puis les 3 prochaines semaines. En vue Jour, les cases étroites gardent la couleur de l'étape et le détail s'affiche au survol." },
      { t: "Calendrier allégé", d: "Les commentaires par jour et leur fenêtre sont retirés du calendrier ; les commentaires restent dans la fiche projet et la page Commentaires." },
      { t: "Utilisable au clavier", d: "Filtres, listes de PJ, lignes du Gantt, du Calendrier et des Commentaires s'ouvrent avec Tab puis Entrée ; les fenêtres se ferment avec Échap." },
    ],
  },
  {
    id: "2026-10-v169",
    date: "2026-10-26",
    title: "V169 : un accueil plus direct",
    items: [
      { t: "« À traiter » d'abord", d: "Vos mentions, vos tests à venir et les départs qui glissent sont réunis dans un seul bloc, une pastille par ligne, avec ce qui a changé depuis votre dernière visite." },
      { t: "Départs à côté", d: "Les prochains départs s'affichent dans une colonne à droite, avec un accès direct au calendrier." },
      { t: "Parcours en une barre", d: "La répartition des machines ouvertes par étape tient maintenant sur une seule barre, avec le nombre sous chaque étape." },
    ],
  },
  {
    id: "2026-10-v168",
    date: "2026-10-26",
    title: "V168 : Calendrier instantané, Manager plus lisible",
    items: [
      { t: "Calendrier instantané", d: "Seules les machines et les dates visibles sont dessinées : l'onglet s'ouvre et défile sans attendre, même avec beaucoup de projets." },
      { t: "Causes de retard lisibles", d: "La cause choisie reste lisible dans tous les thèmes, y compris en mode sombre ; les graphiques utilisent les couleurs du thème." },
      { t: "Déclarer un retard au clavier", d: "Le volet s'ouvre avec le curseur dedans et se ferme avec Échap ; les boutons de choix annoncent leur état aux lecteurs d'écran." },
    ],
  },
  {
    id: "2026-10-v167",
    date: "2026-10-26",
    title: "V167 : Calendrier fluide, plus de blocage",
    items: [
      { t: "Calendrier beaucoup plus léger", d: "Seules les colonnes visibles sont dessinées : l'onglet s'ouvre vite, même en vue Jour, et ne fige plus l'application." },
      { t: "Survol et commentaires sans ralentir", d: "Passer la souris sur les cases ou écrire un commentaire ne redessine plus tout le calendrier." },
    ],
  },
  {
    id: "2026-10-v166",
    date: "2026-10-26",
    title: "V166 : le Calendrier ne plante plus",
    items: [
      { t: "Calendrier réparé", d: "L'onglet Calendrier pouvait planter à l'ouverture quand le zoom mémorisé sur le poste était illisible ; il reprend maintenant le zoom par défaut." },
    ],
  },
  {
    id: "2026-10-v165",
    date: "2026-10-26",
    title: "V165 : fiche pleine largeur et accessibilité partout",
    items: [
      { t: "Fiche synthèse pleine largeur", d: "Quand la liste de gauche est réduite, la fiche prend toute la largeur de l'écran (plus de plafond)." },
      { t: "Champs et boutons identifiés", d: "Tous les champs, listes et boutons icônes ont maintenant un nom pour les lecteurs d'écran, et les petits boutons ont une zone de clic plus large." },
      { t: "Textes plus lisibles, titres partout", d: "Plus aucun texte sous 11 px ; chaque onglet du Manager a son titre de page ; ✕ et ⚠ remplacés par des icônes aux endroits concernés." },
    ],
  },
  {
    id: "2026-10-v164",
    date: "2026-10-26",
    title: "V164 : couleurs sur le texte, liste des projets redimensionnable",
    items: [
      { t: "Couleurs d'état sur le texte", d: "Le n° de PJ, le pourcentage et la barre d'avancement prennent la couleur de l'état, dans la liste des fiches synthèse comme sur l'accueil ; le point d'état ne s'affiche plus en blanc en mode sombre." },
      { t: "Plus de place pour la fiche", d: "Dans Fiche projet, la colonne de gauche s'élargit ou se réduit en glissant la poignée (double-clic : taille d'origine), ou se replie en mini-liste d'un clic." },
      { t: "Accessibilité", d: "Lien « Aller au contenu », zone principale repérée pour les lecteurs d'écran, tri des colonnes annoncé, poignée utilisable aux flèches du clavier." },
    ],
  },
  {
    id: "2026-10-v163",
    date: "2026-10-23",
    title: "V163 : palette B, accueil par profil, liste plus explicite",
    items: [
      { t: "Nouvelles couleurs", d: "Cinq étapes bien distinctes (violet, bleu, turquoise, vert, vert vif), liseré coloré sur le haut des cadres, et un mode sombre nettement plus clair." },
      { t: "Accueil adapté à votre profil", d: "Une phrase-bilan du jour, quatre repères, des blocs numérotés selon que vous êtes manager, chef de projet ou testeur — et « Personnaliser » pour choisir les vôtres." },
      { t: "Liste : survolez pour comprendre", d: "Au survol d'un état, d'un écart de départ ou de l'avancement : étapes avec dates, départ initial vs actuel, détail méca / élec / tests. Liseré à la couleur de l'état sur la ligne survolée." },
      { t: "Un seul style partout", d: "Police Roboto sur toutes les pages, en-tête commun (rubrique + titre), densité compacte par défaut, menu latéral avec repère sur la page active." },
    ],
  },
  {
    id: "2026-10-v162",
    date: "2026-10-23",
    title: "V162 : page d'accueil « Aujourd'hui » et finitions",
    items: [
      { t: "Nouvelle page d'accueil", d: "« Aujourd'hui » : machines livrées, départs sous 30 jours, retards, vos mentions à traiter, vos projets, les prochains départs et ce qui a bougé depuis votre dernière visite. Un clic ouvre la fiche." },
      { t: "Actions rapides sur la liste", d: "Clic droit sur une ligne (ou bouton ⋯ au survol) : ouvrir la fiche, commenter, copier le n° de PJ et, pour les administrateurs, changer l'état." },
      { t: "Gantt plus lisible", d: "Ctrl + molette pour zoomer en continu, bouton « Par projet » pour regrouper les lignes, aperçu enrichi au survol (état, chef de projet, gamme)." },
      { t: "Chiffres animés et icônes unifiées", d: "Les repères montent jusqu'à leur valeur ; les derniers pictogrammes (cloche, corbeille, crayon, alerte) suivent le même trait que le reste." },
    ],
  },
  {
    id: "2026-10-v161",
    date: "2026-10-23",
    title: "V161 : nouvelles couleurs « Ardoise »",
    items: [
      { t: "Un site plus sobre", d: "Fond gris froid à la place de la crème, bleu acier de la marque, et fini l'effet pastel multicolore." },
      { t: "États et étapes lisibles d'un coup d'œil", d: "Arrivée, Production, Tests, Fin prod et Départ suivent une seule rampe bleu → vert ; le rouge n'apparaît que pour un retard, l'ambre pour « Non commandée »." },
    ],
  },
  {
    id: "2026-10-v160",
    date: "2026-10-23",
    title: "V160 : étiquette Client + NOBO corrigée",
    items: [
      { t: "Fiche d'un PJ", d: "L'étiquette de présence client / NOBO ne déborde plus de la tuile « Tests » (affichage « C + N » quand les deux sont présents)." },
    ],
  },
  {
    id: "2026-10-v159",
    date: "2026-10-23",
    title: "V159 : menu principal libellé, Ctrl K partout, fiche en volet ou en pop-up",
    items: [
      { t: "Menu à gauche avec les noms", d: "Liste, Gantt, Calendrier, Modifications, Commentaires et Tests sont rangés par famille ; le menu se réduit en icônes d'un clic." },
      { t: "Aller à… (Ctrl K) sur toutes les pages", d: "Une recherche pour passer d'une page à l'autre ou ouvrir directement la fiche d'un PJ ; la loupe en haut à droite fait la même chose." },
      { t: "Fiche d'un PJ : volet ou pop-up", d: "Choisissez où s'ouvre la fiche : volet à droite (comme avant) ou fenêtre centrale. Le choix se change dans la fiche ou dans le panneau des réglages d'affichage." },
      { t: "Commentaires", d: "Retrait de la case « Prévenir aussi par e-mail » : les personnes taguées sont prévenues dans leur cloche." },
    ],
  },
  {
    id: "2026-10-v158",
    date: "2026-10-23",
    title: "V158 : nouveau menu de l'espace Manager et recherche Ctrl K",
    items: [
      { t: "Menu Manager à gauche", d: "Les onglets sont rangés par famille (Pilotage, Projets, Admin) ; les sous-onglets se déplient sous l'onglet actif, et le menu se réduit en icônes." },
      { t: "Aller à… (Ctrl K)", d: "Tapez Ctrl K pour aller directement à un onglet, un sous-onglet ou la fiche d'un PJ ; vos derniers choix sont proposés en premier." },
      { t: "Fil d'Ariane", d: "Au-dessus de chaque page Manager, vous voyez où vous êtes (Manager › KPI › Dérives)." },
    ],
  },
  {
    id: "2026-10-v157",
    date: "2026-10-23",
    title: "V157 : tests en consultation pour les testeurs, message dans la fenêtre @",
    items: [
      { t: "Tests : consultation pour les testeurs", d: "Les testeurs voient leurs machines et les tests à réaliser, sans pouvoir cocher / décocher : seuls les administrateurs modifient la page." },
      { t: "Tag @ plus clair", d: "Si personne n'est trouvé, la fenêtre @ explique pourquoi (la personne doit s'être connectée une fois au site)." },
    ],
  },
  {
    id: "2026-10-v156",
    date: "2026-10-23",
    title: "V156 : tag @ par prénom avec fenêtre de suggestions, testeurs qui choisissent leurs tests",
    items: [
      { t: "Tag @ par prénom", d: "Tapez @ puis le début d'un prénom : une petite fenêtre s'ouvre sous le curseur (avatar, nom, adresse), comme dans Gmail. Seul le prénom compte pour la recherche." },
      { t: "Les testeurs choisissent leurs tests", d: "Un testeur affecté à une machine peut cocher / décocher les tests à y réaliser et écrire les commentaires ; les affectations et le catalogue restent aux administrateurs." },
    ],
  },
  {
    id: "2026-10-v155",
    date: "2026-10-23",
    title: "V155 : page Tests dans le rail de gauche, fiches par machine plus claires",
    items: [
      { t: "Page « Tests » à gauche", d: "Elle quitte l'espace Manager : une icône dans le rail de gauche, visible des administrateurs et des testeurs de la liste (qui consultent)." },
      { t: "Fiches de test par machine", d: "Même présentation que la checklist FAT : en-tête PJ / ORC / certification / dates FAT, puis 1 · Qui teste (clic sur un nom), 2 · Présence, 3 · Tests à réaliser avec objectifs et commentaires." },
      { t: "Planning des testeurs", d: "Frise sur 6 semaines : une ligne par testeur, une ligne « À affecter », chevauchements signalés ; ajout et retrait des testeurs au même endroit." },
      { t: "Dates client / NOBO en lecture seule", d: "Elles se règlent uniquement dans la Liste." },
    ],
  },
  {
    id: "2026-10-v154",
    date: "2026-10-23",
    title: "V154 : onglet Tests (testeurs, FAT) et chef de projet prévenu",
    items: [
      { t: "Nouvel onglet Manager › Tests", d: "Liste des testeurs, affectation aux périodes de tests de chaque PJ (alerte en cas de chevauchement) et tests FAT à réaliser : interne toujours, client et/ou NOBO selon la présence." },
      { t: "Catalogue des tests modifiable", d: "Le contenu de la checklist FAT (interne, client, NOBO) est préchargé ; ajoutez, renommez, réordonnez ou supprimez des tests." },
      { t: "Chef de projet prévenu automatiquement", d: "Tout commentaire sur un PJ arrive dans la cloche du chef de projet, sans avoir à le taguer." },
      { t: "Tag @ : plus de managers proposés d'office", d: "Seuls les comptes qui se sont déjà connectés au site sont suggérés, et uniquement quand vous tapez @." },
    ],
  },
  {
    id: "2026-10-v153",
    date: "2026-10-23",
    title: "V153 : taguer comme sur Gmail",
    items: [
      { t: "Tapez @ pour taguer", d: "Une liste de suggestions apparaît pendant la frappe (flèches + Entrée), sans afficher toute la liste des personnes." },
      { t: "Tous les comptes connectés", d: "On peut taguer toute personne qui s'est déjà connectée au site au moins une fois, pas seulement les managers." },
      { t: "Cloche pour tous", d: "Chacun voit ses demandes dans la cloche de l'en-tête ; les messages privés restent réservés aux managers." },
    ],
  },
  {
    id: "2026-10-v152",
    date: "2026-10-23",
    title: "V152 : taguer (@) partout et cloche de notifications",
    items: [
      { t: "Taguer dans tous les commentaires", d: "Les puces « @ Prénom » sont maintenant dans la fenêtre projet de la Liste et dans la page Commentaires, plus seulement dans la fiche Manager." },
      { t: "Cloche de notifications", d: "Les managers voient dans l'en-tête, avec un compteur, les demandes où ils sont cités ; ouvrir la fiche ou « ✓ Traité » en un clic." },
      { t: "Prévenir par e-mail", d: "Case optionnelle : un e-mail prêt à envoyer aux personnes taguées s'ouvre dans votre messagerie à la publication." },
    ],
  },
  {
    id: "2026-10-v151",
    date: "2026-10-23",
    title: "V151 : état et présence client/NOBO modifiables dans la Liste, privés masqués",
    items: [
      { t: "Changer l'état depuis la Liste", d: "Les administrateurs choisissent l'état d'un PJ directement dans la colonne État, sans passer par Manager › Statut." },
      { t: "Dates client / NOBO dans la Liste", d: "Un clic sur la pastille de présence (ou « ＋ Client/NOBO ») ouvre l'éditeur : client, NOBO ou les deux, avec une date chacun dans la période de tests." },
      { t: "Commentaires privés masqués", d: "À l'ouverture d'un PJ (fiche et fenêtre projet), les messages privés sont cachés ; « Afficher les privés (n) » les révèle à la demande." },
    ],
  },
  {
    id: "2026-10-v150",
    date: "2026-10-21",
    title: "V150 : liste des composants, livraison contractuelle, Tf final",
    items: [
      { t: "Pénalités plus compactes", d: "Le bloc tient en moins de place ; la case « Pénalités activées par le client » passe au rouge quand elle est cochée." },
      { t: "Liste des composants", d: "« Gérer la liste des composants » : ajouter, renommer, réordonner ou retirer des composants proposés à tous les PJ ; boutons « ＋ » pour ajouter ceux qui manquent à une fiche." },
      { t: "Livraison contractuelle à côté de la MaD ORC", d: "Les dates de livraison (transport inclus) sont maintenant dans Planning › Contrat & roadmap, à côté de la MaD ORC." },
      { t: "Tf final", d: "Pour un projet expédié, « Fin projetée » devient « Tf final » (fiche, CODIR, rapport chef de projet)." },
      { t: "CODIR sans doublons", d: "Montant et pourcentage de paiement ne sont plus répétés ; plus de « fiche d'init. » ni d'objectif de marge." },
    ],
  },
  {
    id: "2026-10-v149",
    date: "2026-10-21",
    title: "V149 : @mentions, pénalités activées par le client, fiche complète dans le rapport CdP",
    items: [
      { t: "Taguer un manager (@)", d: "Dans le fil de commentaires, cliquez sur un nom pour le taguer : il voit un badge @ dans la liste des PJ, filtre « Pour moi » et marque la demande « traitée »." },
      { t: "Pénalités activées par le client", d: "Une case à cocher indique si le client a activé les pénalités ; décochée, aucun montant n'est compté. Plafond et unité sur la même ligne." },
      { t: "Rapport chef de projet complet", d: "Nouvelle diapositive par PJ : prix de la fiche d'init., livraison contractuelle, pénalités, certification machine et fiches du PJ." },
    ],
  },
  {
    id: "2026-10-v148",
    date: "2026-10-21",
    title: "V148 : stock « À venir », certification en couleur, CODIR avec pénalités",
    items: [
      { t: "Stock « À venir »", d: "Toutes les turbines du fichier du responsable (montage, livraisons jusqu'en mars) sont visibles, une ligne = une turbine. « Stock virtuel » devient « À venir » ; les turbines livrées restent en stock réel.", admin: true },
      { t: "Certification machine en couleur", d: "La certification choisie s'affiche dans sa couleur et la liste propose chaque certification en pastille colorée." },
      { t: "Rapport CODIR : pénalités et fiche d'init.", d: "Chaque page PJ et le tableau de synthèse montrent le prix de la fiche d'init. (objectif de marge inclus) et les pénalités ; tout tient sur une page." },
    ],
  },
  {
    id: "2026-10-v147",
    date: "2026-10-21",
    title: "V147 : fiche de synthèse en colonnes, stock turbines réel",
    items: [
      { t: "Fiche de synthèse plus courte", d: "Chaque zone (Pilotage, Planning, Finance, Suivi) est découpée en 3 ou 4 colonnes côte à côte au lieu d'une longue liste." },
      { t: "Certification machine", d: "Une liste déroulante « Certification machine » dans l'en-tête de la fiche, à côté de l'état et du pays." },
      { t: "Stock virtuel = appros attendus", d: "Le stock virtuel ne reprend que les turbines attendues du fichier du responsable (12 semaines affichées) ; les estimations du planning sont à part, hors stock.", admin: true },
      { t: "Projet SAV avec tiret", d: "Le cadre SAV reprend le numéro complet du PJ : PJ411-1 donne SAV411-1.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-28",
    date: "2026-10-21",
    title: "Fiche de synthèse par zones, turbines repliables, export responsable",
    items: [
      { t: "Fiche de synthèse en 4 zones pleine largeur", d: "Pilotage, Planning, Finance, puis Suivi (actions, mitigation, retards, commentaires), empilées les unes sous les autres." },
      { t: "Certification comme le N° de série", d: "Plus de cadre à part : la certification est un simple élément à côté du N° de série dans l'en-tête de la fiche." },
      { t: "Prix de la fiche d'init.", d: "Le prix de la fiche correspond à la fiche d'initialisation (objectif de marge inclus) ; il se trouve dans la zone Finance avec les pénalités, les achats et les paiements.", admin: true },
      { t: "Turbines : PJ repliés, PJ 2/3 – SAV 1/3", d: "Chaque PJ se réduit à son nom (ouvert par défaut pour le mois en cours) ; les projets SAV s'affichent à droite sur un tiers de l'écran.", admin: true },
      { t: "Export au format du responsable turbines", d: "Même fichier que l'import (Projet, Modèle, N° série, Échéance, Livraison, Status, Retard) avec vos nouvelles MàD, l'ancienne date et un repère « modifiée » ; il se ré-importe sans rien casser.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-27",
    date: "2026-10-20",
    title: "Turbines : règles d'arrivée, « Complet », éléments seuls, stock du fichier",
    items: [
      { t: "Échéances calées sur l'arrivée de la machine", d: "La turbine doit être disponible à l'arrivée du PJ, la roue connue au plus tard 1 semaine avant et l'injecteur disponible le jour de l'arrivée ; alertes rouges / orange en conséquence.", admin: true },
      { t: "« Complet » seulement quand tout est rempli", d: "Un PJ n'est complet qu'avec toutes ses turbines, chacune avec sa roue et son injecteur ; sinon la carte indique ce qui manque.", admin: true },
      { t: "Roue ou injecteur seul sur un PJ / SAV", d: "On peut déposer une roue ou un injecteur sur un projet même sans turbine ; il passe sur la turbine dès qu'elle arrive.", admin: true },
      { t: "Stock réel et virtuel d'après le fichier du responsable", d: "L'import du Google Sheet remplit le stock réel (déjà livré) et virtuel (à venir), sans les projets expédiés ou installés.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-26",
    date: "2026-10-20",
    title: "Turbines : stock en colonnes, SAV, import du fichier turbines",
    items: [
      { t: "Stock réel et stock virtuel en colonnes", d: "Plus besoin de défiler : le stock réel (vert, déjà arrivé) et le stock virtuel (violet, à venir) sont côte à côte, avec l'échéance et le retard du fichier.", admin: true },
      { t: "Roues et injecteurs ajoutés dans la zone", d: "Un champ « Nouvelle roue / injecteur » directement sous la liste ; sur chaque turbine, on clique pour choisir la roue ou l'injecteur disponible.", admin: true },
      { t: "Nouveau projet SAV par fenêtre", d: "On saisit le n° du PJ (cadre « SAVxxx »), la turbine demandée et la date de besoin ; seul le super admin peut supprimer un cadre SAV.", admin: true },
      { t: "Import du fichier du responsable turbines", d: "Le fichier « Livraisons turbines ORC » est reconnu tel quel : une turbine par ligne, MàD = dernière date de livraison, rattachée à son PJ ou SAV.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-25",
    date: "2026-10-20",
    title: "Turbines : dates modifiables, export / import, à communiquer",
    items: [
      { t: "Projets plus lisibles", d: "Cartes colorées par gamme, état et dates en pastilles, roue et injecteur avec leur échéance ; les projets expédiés ou marqués « installés » quittent la liste.", admin: true },
      { t: "Date de MàD modifiable en direct", d: "Sur chaque turbine, sans casser le prochain import : une date corrigée ici est conservée tant que le fichier n'a pas changé.", admin: true },
      { t: "Export et ré-import Excel", d: "L'export contient toutes les turbines avec leur attribution ; le ré-import ne touche que le type et la date, jamais les attributions, roues ou injecteurs.", admin: true },
      { t: "Pré-remplir depuis le planning", d: "Crée les turbines à prévoir d'après les gammes, datées de l'arrivée des ORC ; le responsable turbines ajuste et peut en ajouter.", admin: true },
      { t: "À communiquer au responsable turbines", d: "Les attributions pas encore transmises sont listées avec un message prêt à copier, puis marquées « communiquées ».", admin: true },
    ],
  },
  {
    id: "2026-10-v146-24",
    date: "2026-10-20",
    title: "Turbines : glisser-déposer, pénalités simplifiées",
    items: [
      { t: "Tableau d'attribution des turbines", d: "On glisse les turbines entre le stock, le stock virtuel, les PJ et les projets SAV. Un PJ attend 1 ou 2 turbines selon sa gamme (100 kW : gammes 100 et 180 ; 20 kW : gammes 20 et 40).", admin: true },
      { t: "Roue et injecteur", d: "Ils se glissent sur la turbine comme des sous-ensembles ; une alerte rouge apparaît si la turbine, la roue ou l'injecteur manque dans la semaine qui arrive.", admin: true },
      { t: "Certification dans un cadre à part", d: "La fiche synthèse a maintenant un cadre « Certification » séparé du cadre « Prix & pénalités »." },
      { t: "Pénalités simplifiées", d: "Plus de dates MES ni de choix de franchise : une période de grâce en semaines, et toute semaine entamée compte pour une semaine entière.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-23",
    date: "2026-10-20",
    title: "Certifications, prix et pénalités par fiche",
    items: [
      { t: "Certification du projet", d: "Dans la fiche synthèse, liste déroulante des certifications (ATEX, CE…) : on en crée de nouvelles avec leur couleur, et elles s'affichent dans l'en-tête de la fiche." },
      { t: "Prix de la fiche et dates contractuelles", d: "Prix par fiche, livraison contractuelle et prévue, en plus de la MaD ORC.", admin: true },
      { t: "Pénalités de retard", d: "Taux en % par semaine, période de grâce, jalon de départ (MaD ORC ou livraison) et plafond : le montant se recalcule seul avec les dates de la fiche.", admin: true },
      { t: "Plusieurs fiches par PJ", d: "Chaque fiche (PJ461-1, -2, -3…) a ses valeurs ; le total du PJ est affiché et les conditions se recopient sur les autres fiches.", admin: true },
      { t: "Turbines : projets SAV", d: "Liste de projets SAV qui s'enrichit au fil de l'eau, proposée à côté des PJ dans l'attribution des turbines.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-22",
    date: "2026-10-20",
    title: "Nouvel onglet Turbines",
    items: [
      { t: "Pool de turbines 100LT / 20LT", d: "Manager › Turbines : on importe les dates de MàD, puis on attribue chaque turbine à un PJ ou au SAV, et on la ré-attribue en direct.", admin: true },
      { t: "Roue et injecteur", d: "Chacun porte un nom pris dans une liste ; la case cochée le réserve pour la turbine, décochée il redevient disponible.", admin: true },
      { t: "Stock virtuel par semaine", d: "Turbines qui arrivent, libres et attribuées sur 12 semaines, avec alertes si la roue ou l'injecteur n'est pas sécurisé avant les tests / le départ.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-21",
    date: "2026-10-20",
    title: "Import réservé aux administrateurs",
    items: [
      { t: "Bouton d'import du planning", d: "Il n'est plus visible que pour les administrateurs et le super admin." },
      { t: "En-tête de la Liste", d: "Le filet sombre entre « Chef de Projet » et « Gamme » a disparu." },
    ],
  },
  {
    id: "2026-10-v146-20",
    date: "2026-10-20",
    title: "Version téléphone plus claire",
    items: [
      { t: "En-tête compact", d: "Sur téléphone, le logo et le titre tiennent sur une ligne ; l'import, le Manager et le profil passent en icônes." },
      { t: "Vue d'ensemble repliée", d: "Les camemberts ne prennent plus l'écran : on arrive directement sur la liste (le chevron les rouvre)." },
      { t: "Liste, Gantt et Calendrier", d: "Plus de message « colonnes masquées », pas de fiche vide sous la liste, et la colonne des noms est étroite pour laisser la place à la frise." },
    ],
  },
  {
    id: "2026-10-v146-19",
    date: "2026-10-20",
    title: "Actions et risques mieux structurés, retards en lot, nouveaux états",
    items: [
      { t: "Actions : action, état, date", d: "Chaque action de la semaine a maintenant sa zone d'action, son état (À faire, En cours, Bloqué, Terminé) et sa date." },
      { t: "Plan de mitigation : risque, mesure, état, date", d: "Plus de zone de commentaire unique : on indique le risque, ce qu'on fait pour l'éviter, un état et une date." },
      { t: "Retards sur plusieurs projets", d: "Dans « ＋ Sur plusieurs projets… », un nouvel onglet Retard applique la même cause et le même nombre de jours à tous les PJ cochés." },
      { t: "Créer un état depuis la liste", d: "Dans Suivi › Statut & état, l'option « ＋ Créer / gérer les états… » ouvre la liste des états existants avec leurs couleurs et permet d'en créer un." },
      { t: "Pop-up Nouveautés", d: "Il ne s'ouvre plus puis se referme à l'actualisation de la page." },
    ],
  },
  {
    id: "2026-10-v146-18",
    date: "2026-10-20",
    title: "Saisie sur plusieurs projets, nouveaux états, expédiées masquées",
    items: [
      { t: "Plusieurs projets à la fois", d: "Dans la fiche projet, « ＋ Sur plusieurs projets… » ajoute une action, un plan de mitigation, un commentaire ou un statut global à tous les PJ cochés (ex. PJ461-1 à -5) ; clôturer une action commune peut se faire d'un coup." },
      { t: "Nouveaux états", d: "Dans Suivi › Statut & état, la liste déroulante propose « ＋ Créer / gérer les états… » : créez un état et choisissez sa couleur." },
      { t: "Expédiées masquées", d: "Les machines expédiées ne s'affichent plus de base ; elles se retrouvent en cochant « Expédiée » dans le filtre État." },
      { t: "Composants réceptionnés", d: "Cocher « Réceptionné » coche aussi Design et PO." },
      { t: "Import MS Project", d: "L'en-tête affiche la date et l'heure du dernier import ; l'indice n'est plus demandé." },
      { t: "Retard enregistré sans erreur", d: "L'ajout d'un retard sur une fiche projet fonctionne à nouveau." },
    ],
  },
  {
    id: "2026-10-v146-17",
    date: "2026-10-20",
    title: "Écran atelier : jours de production et machines à fabriquer",
    items: [
      { t: "Écran atelier", d: "Les jours de production désactivés et les fermetures du Manager apparaissent dans « Cette semaine » ; « machines à fabriquer » ne compte que les machines en production." },
    ],
  },
  {
    id: "2026-10-v146-16",
    date: "2026-10-19",
    title: "Choisir les nouveautés à annoncer",
    items: [
      { t: "Catalogue des nouveautés", d: "Manager › Réglages › Nouveautés : toutes les évolutions depuis la V146.5 se cochent ; depuis la bêta, la sélection se publie vers la production.", admin: true },
    ],
  },
  {
    id: "2026-10-v146-15",
    date: "2026-10-19",
    title: "Téléphone et tablette, étapes Montage Méca / Élec, jalons communs, tri par date",
    items: [
      { t: "Téléphone et tablette", d: "L'application s'adapte : barre de navigation en bas sur téléphone, en-tête compact, fiche projet sous la liste. Elle peut aussi s'ajouter à l'écran d'accueil comme une application." },
      { t: "Étapes de production", d: "« Montage Méca » et « Montage Élec » (avec « Pose de l'armoire »), « FAT » dans les Tests, et une note sur le remplissage, possible à tout moment une fois test de pression et tirage au vide terminés." },
      { t: "Tri par date", d: "« Prochaine date d'abord » met en tête la date la plus proche à venir ; « Date la plus tardive d'abord » inverse." },
      { t: "Causes de retard partout", d: "« ＋ Nouvelle cause » est aussi proposé dans l'onglet Retards et dans la fiche du planning.", admin: true },
      { t: "Jalons communs à plusieurs machines", d: "Un jalon choisi « Commun » (ex. l'acompte de PJ461) n'est pas divisé : chaque machine le voit en entier, avec la mention « ne pas additionner ».", admin: true },
      { t: "Écran atelier", d: "Le calendrier affiche toutes les étapes de chaque jour, avec retour à la ligne." },
      { t: "Rapports", d: "Les boutons sont au-dessus de la fiche synthèse ; le Manager ouvre toujours « Fiche projet » ; la synthèse PowerPoint ajoute pays et montant ; roadmap du CODIR sans texte superposé." },
    ],
  },
  {
    id: "2026-10-v146-14",
    date: "2026-10-19",
    title: "Jalons par machine, causes de retard à créer, rapports depuis la fiche",
    items: [
      { t: "Jalons de paiement machine par machine", d: "Pour un contrat général (ex. PJ461) avec plusieurs machines, chaque jalon peut être global ou réservé à certaines machines.", admin: true },
      { t: "Nouvelles causes de retard", d: "Dans la fiche, la liste des causes propose « ＋ Nouvelle cause… » pour en créer une à la volée." },
      { t: "« Réceptionné » à la place de « Installé »", d: "La 3e colonne des Major components couvre aussi bien une pièce reçue à ENOGIA qu'installée." },
      { t: "Écran atelier", d: "Légende des couleurs en bas de page, étape écrite en toutes lettres dans le calendrier, couleurs par gamme sur les chiffres clés." },
      { t: "Bouton Manager", d: "Il ouvre directement la page Synthèse." },
      { t: "Rapports dans la fiche projet", d: "Les boutons « Rapport chef de projet » et « Rapport CODIR » sont dans la fiche projet ; le CODIR n'est visible que par le super admin." },
      { t: "Rapports plus lisibles", d: "PowerPoint : titres en Abel, texte en Roboto ; textes secondaires plus contrastés ; roadmap du CODIR sans texte superposé." },
    ],
  },
  {
    id: "2026-10-v146-13",
    date: "2026-10-19",
    title: "Calendrier à tuiles bicolores, écran atelier remanié, rapports aux couleurs ENOGIA",
    items: [
      { t: "Tri plus clair", d: "Les choix de tri des dates sont renommés (« du plus ancien… », « prochain passage au banc d'abord ») pour ne plus prêter à confusion." },
      { t: "Calendrier : étapes en diagonale", d: "Quand plusieurs étapes tombent dans la même semaine, la tuile est coupée en diagonale aux couleurs de chaque étape (aussi en mode présentation)." },
      { t: "Colonne Machine : nom complet", d: "Le nom du projet s'affiche de nouveau en entier dans le Calendrier et le Gantt." },
      { t: "Écran atelier", d: "Une page avec toutes les machines attendues dans les 4 semaines, un vrai calendrier « arrivées, tests, départs » et des chiffres clés tournés vers la fabrication du mois prochain (machines à construire par gamme)." },
      { t: "Bouton Manager plus discret", d: "Une icône mêlant cadenas, projet et roue crantée." },
      { t: "Rapports PowerPoint et CODIR sur le gabarit ENOGIA", d: "Page de garde, bandeau, tableaux et page de contact reprennent le gabarit de l'entreprise." },
    ],
  },
  {
    id: "2026-10-v146-12",
    date: "2026-10-19",
    title: "Tri direct, fiches plus complètes, statuts à risque encadrés",
    items: [
      { t: "Tri depuis les flèches des colonnes", d: "Dans la Liste, on trie directement depuis la flèche de chaque en-tête. Les menus « Tri », « En dérive seulement » et « Vues » disparaissent." },
      { t: "Écran atelier : gammes en grand", d: "La gamme de chaque machine s'affiche en grand, et la page 2 montre les 4 semaines à partir de la semaine actuelle." },
      { t: "N° de série et gamme toujours visibles", d: "Dans le Calendrier et le Gantt, la colonne Machine affiche le code PJ, la gamme et le N° de série sans les couper." },
      { t: "Actions de la semaine avec échéance", d: "Chaque action doit avoir une date d'échéance ; les actions en retard ressortent en rouge, y compris dans les rapports." },
      { t: "Statut « À risque » : commentaire obligatoire", d: "Passer un statut au rouge demande un commentaire ; pour le Planning, un plan de mitigation en plus." },
      { t: "Cash in dans les fiches pour les admins", d: "Les administrateurs voient les jalons de paiement dans les fiches synthèse (lecture seule)." },
      { t: "Major components modifiables", d: "Les administrateurs peuvent renommer, ajouter ou retirer les composants d'une fiche." },
      { t: "Exports PowerPoint plus sûrs", d: "Les zones de commentaire s'adaptent au texte : plus de commentaire qui sort du cadre." },
      { t: "Mode sombre plus lisible", d: "Les états et les étapes se détachent mieux du fond. Le bouton Manager devient une simple icône." },
    ],
  },
  {
    id: "2026-10-v146-10",
    date: "2026-10-19",
    title: "Nouvelles étapes de production",
    items: [
      { t: "Montage, Élec, Tests, Packaging", d: "Ces 4 étapes remplacent « Production ENOGIA ». L'avancement suit l'état choisi : Montage 0–40 %, Élec 40–80 %, Tests 80–90 %, Packaging 90–95 %, Expédiée 100 %." },
      { t: "Bouton « i » à côté des filtres d'état", d: "Il ouvre une frise qui montre chaque étape, son avancement et le détail de ce qu'elle couvre." },
      { t: "Écran atelier remanié", d: "Une page toutes les 15 secondes : la semaine, le mois, les semaines suivantes (arrivées, tests, départs) et les chiffres clés depuis le 19/05." },
      { t: "Dates client et NOBO", d: "Dans Statut & état, on choisit désormais une date pour le client et une date pour NOBO." },
      { t: "Couleurs plus lisibles", d: "États plus contrastés, Calendrier sans vert ni rouge (Fin prod en violet, Départ en orange). Le Gantt ne change pas." },
      { t: "Menus simplifiés", d: "Le bouton Manager passe en haut à droite ; mode sombre et thème sont regroupés dans le bouton palette." },
    ],
  },
  {
    id: "2026-10-v146",
    date: "2026-10-19",
    title: "Ce qui change dans le planning",
    items: [
      { t: "Repères « nouveau / modifié »", d: "Après un import, les PJ touchés portent une pastille (+3 j, −2 j, nouveau…) dans la Liste et le Calendrier. Bouton « Modifiés » pour ne voir qu'eux." },
      { t: "Alerte de mise à jour en direct", d: "Le message « Le planning a été mis à jour » s'affiche tout de suite et ne disparaît plus avec Ctrl + R tant qu'il n'est pas lu." },
      { t: "Écran atelier", d: "Un diaporama plein écran pour la TV (icône écran, à gauche) : cette semaine, départs à 30 jours, retards, dernière mise à jour." },
      { t: "Touche T et dernière vue", d: "T recentre le Gantt ou le Calendrier sur aujourd'hui. L'onglet ouvert en dernier est retrouvé à la prochaine visite." },
      { t: "Couleurs harmonisées", d: "Arrivée en bleu-gris et Départ en rose, identiques dans le Calendrier, les fiches et les rapports." },
      { t: "Nouvelle icône", d: "L'onglet du navigateur et l'icône d'installation reprennent le signe ENOGIA." },
      { t: "Cash in relié aux jalons de paiement", d: "Les fiches synthèse affichent l'avancement des encaissements, avec liaison manuelle et répartition d'un paiement sur plusieurs PJ.", admin: true },
    ],
  },
];
