# Déploiement — Planning Ordonnancement ENOGIA 2026

## ⚠️ Avant de commencer : 2 choses à remplacer

### 1. `src/firebase.js`
Remplace les valeurs `TON_API_KEY`, `TON_PROJET`, etc. par celles de ton
projet Firebase existant :
- Console Firebase → ⚙️ Paramètres du projet → Tes applications
- Si tu n'as pas d'app "Web" (icône `</>`), crée-la → choisis "Pas besoin
  de Firebase Hosting" (on utilise GitHub Pages)
- Copie l'objet `firebaseConfig` fourni, colle-le dans le fichier
- Vérifie que **Firestore Database** est activé (Build → Firestore
  Database) — c'est lui qui stocke les données du planning

### 2. `package.json`
Remplace `TON-USERNAME` dans le champ `"homepage"` par ton nom
d'utilisateur GitHub :
```json
"homepage": "https://TON-USERNAME.github.io/planning-enogia-2026",
```

---

## Étapes de déploiement

### 1. Créer le repository GitHub
- Va sur [github.com](https://github.com) → **New repository**
- Nom : `planning-enogia-2026`
- Visibilité : **Public** (nécessaire pour GitHub Pages gratuit)
- Ne pas cocher "Add README" → **Create repository**

### 2. Installer Node.js (si pas déjà fait)
- [nodejs.org](https://nodejs.org) → télécharger la version LTS → installer

### 3. Préparer le projet en local
Dans un terminal, à l'intérieur de ce dossier `planning-enogia-2026/` :
```bash
npm install
```
Cela installe React, Firebase et les autres dépendances (peut prendre 1-2 minutes).

### 4. Tester en local (optionnel mais recommandé)
```bash
npm start
```
Le dashboard s'ouvre sur `http://localhost:3000`. Vérifie que la connexion
Firestore fonctionne (pas d'erreur dans la console du navigateur) avant de
déployer.

### 5. Connecter le projet à GitHub
```bash
git init
git add .
git commit -m "Premier déploiement du dashboard"
git branch -M main
git remote add origin https://github.com/TON-USERNAME/planning-enogia-2026.git
git push -u origin main
```

### 6. Déployer sur GitHub Pages
```bash
npm run deploy
```
Cette commande build le projet et publie automatiquement le contenu sur
une branche `gh-pages`.

### 7. Activer GitHub Pages
- Sur GitHub → ton repo → **Settings** → **Pages**
- Source : branche `gh-pages` / dossier `/ (root)` → **Save**
- Attends 1-2 minutes, l'URL apparaît en haut de la page

Ton dashboard sera accessible à :
**`https://TON-USERNAME.github.io/planning-enogia-2026`**

---

## Mettre à jour le dashboard plus tard

Si tu modifies le code (`src/App.js` ou autre) :
```bash
git add .
git commit -m "Description de la modif"
git push
npm run deploy
```

---

## Règles de sécurité Firestore (recommandé)

Par défaut, Firestore peut être configuré en mode "test" qui autorise tout
le monde à lire/écrire sans restriction — pratique pour démarrer, mais à
sécuriser avant un usage en production avec toute l'équipe. Dans la
console Firebase → Firestore Database → Règles, tu peux par exemple
restreindre l'écriture aux seules requêtes contenant le bon PIN côté
applicatif (déjà fait dans le dashboard avec le code "2214"), ou mettre en
place une authentification Firebase plus robuste si besoin.

## Problèmes fréquents

- **Page blanche après déploiement** : vérifie que `homepage` dans
  `package.json` correspond exactement à l'URL GitHub Pages.
- **Erreur Firestore "permission-denied"** : les règles de sécurité
  Firestore bloquent l'accès — vérifie les règles dans la console Firebase.
- **Le bouton "Importer" ne sauvegarde rien** : vérifie que Firestore
  Database est bien activé et que `firebaseConfig` est correctement rempli.

---

## Version bêta (essais) et retour arrière

### Principe
- **Production** : https://cockpit-bu-orc.github.io/ENOGIA/ (`npm run deploy`) — depuis v237 ; avant : Planning-ENOGIA-BU-ORC.github.io/planning-enogia-2026.
- **Bêta** : https://cockpit-bu-orc.github.io/ENOGIA/beta/ (`npm run deploy:beta`).
- La bêta a **ses propres données** (documents Firestore préfixés `beta_`) : tout ce qui est saisi ou importé dans la bêta
  n'affecte jamais la production. Un bandeau orange « VERSION BÊTA » est affiché en haut de chaque écran.
- Un déploiement de la production **conserve** le dossier `beta/`, et un déploiement de la bêta **ne touche pas** la production.

### Utiliser la bêta
1. `npm run deploy:beta` (construit puis publie dans `/beta/`).
2. Ouvrir l'adresse /beta/, se connecter, puis cliquer sur **« Copier la production vers la bêta »** (bandeau orange, comptes
   propriétaires uniquement) pour charger des données réelles dans la bêta. À refaire quand on veut repartir des données à jour
   (les données de la bêta sont alors remplacées ; la production n'est jamais modifiée).
3. Tester. Quand c'est validé : `npm run deploy` publie la même version en production.
4. Si la bêta ne convient pas : ne rien faire côté production (elle n'a pas bougé), ou redéployer une bêta corrigée.

### Revenir à la version précédente de la production
Avant chaque mise en production, poser un repère : `git tag prod-AAAA-MM-JJ` (ex. `prod-2026-10-08`).
Pour revenir en arrière : `git checkout prod-AAAA-MM-JJ` puis `npm run deploy` (puis `git checkout main`).
Alternative sans le code source : la branche `gh-pages` garde chaque déploiement ; on peut y annuler le dernier (`git revert`).

### À savoir
- Les règles de sécurité Firestore doivent autoriser les documents `beta_*` du dossier `planning` (c'est le cas si la règle porte sur tout `planning/{document}`).
- Les données de la bêta ne sont pas synchronisées avec la production : un import MS Project fait en production ne se voit en bêta qu'après une nouvelle copie.

## Onglet Modifications (suivi entre deux imports)

Le module « Planification » (Gantt éditable, plan, publication) a été retiré à la v114. Il reste un seul outil de suivi : l'onglet **Modifications** (icône à deux flèches dans le rail de gauche), visible par tous.

- À chaque **import d'un planning MS Project** (bouton « Importer un planning »), l'application relit l'ancienne version juste avant de l'écraser et enregistre l'écart avec la nouvelle (document Firestore `planning/changeLog`, 20 versions gardées ; `beta_changeLog` en bêta). Elle ouvre ensuite directement cet onglet.
- Synthèse : une ligne par PJ qui a bougé (départ le plus en retard en premier), écart en jours (rouge = plus tard, vert = plus tôt) pour Arrivée, Tests, Fin tests, Fin prod. et Départ, heures modifiées, PJ ajoutés ou retirés. Tuiles Retards / Avancés / Heures / Nouveaux (cliquables = filtre), recherche d'un PJ, bouton « Copier la synthèse » (texte pour un mail ou le CODIR), clic sur une ligne = ouvre le PJ dans la Liste.
- Le menu déroulant permet de revoir les imports précédents. Le premier import n'a pas de version précédente : la comparaison apparaît à partir du deuxième.
- Si les règles Firestore listent les documents un par un, ajouter `changeLog` (comme les autres documents du dossier `planning`).
- Les anciens documents `plan` et `planHistory` ne sont plus lus : ils peuvent être supprimés dans la console Firebase (sans conséquence).

## Nouveautés v115

- **États** « Non désignée » et « Slot libre » : disponibles dans les filtres, le sélecteur d'état (Manager) et les camemberts.
- **Camemberts** à la place des barres : dérive des PJ (Manager › Suivi) et retard par PJ (jours cumulés).
- **Dernier import** : bandeau sur la vue d'ensemble et section « Depuis le dernier import » dans la fiche projet (lien avec l'onglet Modifications).
- **Fiche projet** (Manager › Fiches) :
  - **Avancement global** = moyenne des volets renseignés (production, gros composants, jalons de paiement).
  - **Gros composants** : tableau de cases à cocher Désigné / Commandé / Installé (Pompe, Échangeur, Skid, Turbine, Générateur, Armoire par défaut ; on peut en ajouter ou retirer).
  - **Jalons de paiement** : cases à cocher + barre d'avancement (pondérée par le % du contrat si renseigné).
  - **Actions de la semaine** : nouvelle catégorie de commentaire, datée.
  - « Commentaire CODIR » supprimé ; « Fin contractuelle » devient **MaD ORC**.
- **Rapport chef de projet (PowerPoint)** : bouton dans le Manager, à côté de « Rapport CODIR ». Choix du chef de projet (ou tous), génération dans le navigateur d'un .pptx. La bibliothèque pptxgenjs est chargée à la demande depuis cdnjs : connexion internet nécessaire au clic.
- Les saisies (composants, paiements, actions) sont stockées dans `pjMetaOverrides` et ne sont jamais écrasées par un import.

## Corrections v116

- **Liste** : le bloc « avancement global » est retiré de la vue d'ensemble.
- **Avancement global** (fiche projet) : moyenne automatique par défaut, mais modifiable à la main (champ % dans la tuile). « ↺ revenir à l'auto » rétablit la moyenne. Ce chiffre alimente aussi le rapport PowerPoint.
- **Montant global du contrat** : champ dans « Contrat & roadmap » (en €). Si les jalons de paiement ont un % du contrat, le montant de chaque jalon est calculé ; le PPT reprend ces montants.
- **État** « Non Designée » (nouvelle graphie). **Slot libre** : aucune gamme affichée (les PJ en slot libre sont exclus des graphes par gamme).
- **Onglets Suivi › Avancement et Statut** : colonne S/N dédiée, alignée avec les lignes.
- **Fiche projet** compactée (deux colonnes) pour tenir sur un écran.
- **Gros composants** : une couleur par étape (Désigné ambre, Commandé bleu, Installé vert), reprise dans le PPT.

## Corrections v117

- **MaD ORC** = fin contractuelle, hors transport vers le site client (libellés fiche, CODIR, PPT).
- **Slot libre** : exclu de tous les KPI (Manager, vue d'ensemble) et des rapports (CODIR, PPT chef de projet). Il reste dans la liste, la fiche, le statut & état et la charge atelier.
- **Avancement global** : saisi uniquement à la main (signature → mise en service), plus aucune formule.
- **PowerPoint** : la bibliothèque est embarquée dans le site (`public/vendor/pptxgen.bundle.js`, publiée avec le site) : plus besoin d'internet ni de CDN. Le dossier `vendor/` part avec `npm run deploy` / `deploy:beta`.
- **Rapport CODIR** : montant du contrat, avancement global, jalons de paiement (cases, barre, montants), gros composants colorés par étape, colonnes Global / Paiem. / Contrat dans la synthèse, total des contrats.
- **S/N** : colonne dédiée aussi dans Suivi › Santé projets.

## v118 — Comparer deux fichiers

Onglet **Modifications** › « Comparer deux fichiers MS Project » : on choisit un ancien et un nouvel export (.xlsx), le site affiche l'écart (PJ qui ont bougé, jours de retard/avance, heures, nouveaux/retirés). Lecture dans le navigateur, **rien n'est importé ni enregistré**. Utile pour les versions antérieures à la mise en ligne du journal d'imports.

## v119 — Plans de mitigation, fiche synthèse et rapport CDP complet

- **Plans de mitigation** : nouvel encart sur la fiche projet (à côté des « Actions de la semaine »), repris dans le rapport CODIR et le PowerPoint chef de projet.
- **Commentaires** : les « commentaires de synthèse » (cadres pointillés laiton, repris dans les rapports) sont distincts du « Fil de commentaires » (discussion datée, hors fiche synthèse) — légende ajoutée sous l'identité du projet.
- **Major components** : titre renommé, colonnes **Design / PO / Installé**.
- **Rapport CDP (PowerPoint)** : 2 diapositives par PJ (3 s'il y a des retards/commentaires) reprenant toute la fiche : statut global + commentaires, indicateurs, jalons, MaD ORC, contrat, major components, jalons de paiement avec montants, dernier import, retards, actions, mitigation, fil de commentaires (hors privés).
- **Slots libres** masqués par défaut dans la liste des fiches (case « Slots libres » pour les afficher).
- Corrections de design : frise du contrat (libellés MaD ORC / Fin proj. qui se chevauchaient), en-têtes de section tronqués.

## v120 — Puces clôturables, rapport CdP identique à la fiche, CODIR allégé

- **Actions de la semaine / Plans de mitigation** : ce sont maintenant des listes de puces. Cocher une puce la clôture (date du jour, modifiable) ; les puces closes passent en bas, barrées. Les anciens textes libres sont repris ligne par ligne comme puces ; dès la première modification, la liste devient la référence (champs `actions` / `mitigations`, jamais écrasés par un import).
- **Commentaire général** (nouveau, en haut de la fiche) : le seul commentaire repris dans le rapport CODIR.
- **Rapport CODIR** : plus de commentaires de synthèse ni de fil de commentaires ; il contient le commentaire général, les actions et les plans de mitigation (avec clôtures datées).
- **Rapport CdP (PowerPoint)** : reproduit la fiche synthèse (commentaire général, statut global avec feux, indicateurs en anneaux, frise des jalons, contrat & roadmap, actions, mitigation, major components, jalons de paiement, dernier import, causes de retard, fil de commentaires complet hors privés avec diapositives de suite si besoin) — 3 diapositives par PJ, suites éventuelles.
- **Onglet Suivi** : S/N affiché en entier (Avancement, Statut & état, Santé) ; barre d'avancement réduite.
- **Onglet Modifications** : l'outil « Comparer 2 plannings » devient un petit bouton ; l'historique des imports reste affiché en dessous.

## v122 — Finitions UX (à tester en bêta)

- **Contrastes** : séparateurs plus visibles, gris des petits textes plus lisibles (clair et sombre).
- **Boutons principaux** pleins (plus de dégradé), survol plus soutenu, léger enfoncement au clic.
- **Clavier** : anneau de focus visible ; **chiffres alignés** (dates, %, montants) ; coches animées ; mouvement réduit respecté.
- **En-tête** : « Import 14/10 11:26 · 35 PJ modifiés › » est cliquable et ouvre Modifications ; squelette de chargement.
- Fiche : champs de saisie lisibles en mode sombre (jalons de paiement).
- Retour arrière facile : tout est dans `src/theme.js` (2 valeurs) et la fin de `src/styles.css`.

## v123 — Étape 1 : lisibilité et confiance (à tester en bêta)

Rien ne change dans la mise en page. Cinq retouches locales :

- **Feux lisibles sans la couleur** : à risque = carré, vigilance = losange, bon = rond (fiche, onglet Santé, légende). Zone cliquable de 24 px.
- **Un seul orange** pour « Vigilance » (fini le jaune `#E3B505` à 1,9:1) ; le texte « Vigilance » est en orange foncé lisible.
- **Accusé d'enregistrement** : « ✓ Enregistré à 14:32 » sous le nombre d'unités, en haut à droite, après chaque enregistrement d'infos projet réussi.
- **Légende des commentaires repliée** sous l'identité du projet : un clic sur « ? Légende des commentaires » l'affiche.
- **Cases à cocher** de la fiche (actions, composants, paiements) de 17 à 20 px avec marge (24 px d'emprise) ; « MaD ORC » a une définition au survol.
- Retour arrière : `git revert` du commit v123, ou voir `src/components/Feux.js` (`feuColor`, `feuText`, `feuShape`).

## v123b — Date de saisie sur les actions et les plans de mitigation
- Chaque puce (Actions de la semaine, Plans de mitigation) affiche la date de saisie en petit italique (JJ/MM/AA) à droite du texte ; l'heure exacte est dans l'infobulle.
- Les puces reprises de l'ancien texte libre n'ont pas de vraie date de saisie : rien n'est affiché pour elles.
- Fichiers : `src/components/ManagerFiche.js`, `src/App.js` (version). Retour arrière : `git revert` du commit.

## v124 — Étape 2 : synthèse en tête de fiche
- Nouveau bandeau de trois chiffres sous l'identité du projet : **Départ** (date + écart au planning initial, en jours et en mots), **Prochain jalon** (étape, date, dans N j), **À traiter** (actions + mitigations ouvertes).
- Aucune donnée nouvelle : tout vient des dates et des listes déjà saisies.
- Dans « Statut global », les axes **Non évalué** ne sont plus quatre cartes vides : une ligne unique « Non évalués » garde les sélecteurs de feu ; dès qu'un axe est évalué il passe en carte, avec son commentaire.
- Le reste de la fiche est inchangé. Fichiers : `src/components/ManagerFiche.js`, `src/App.js` (version).
- Retour arrière : `git revert` du commit v124.

## v125 — Étape 3 : écran Modifications plus lisible
- Dans chaque date décalée, un **trait proportionnel à l'écart** sous la pastille (milieu = date d'origine ; droite = plus tard, gauche = plus tôt). L'écart reste écrit en jours dans la pastille.
- Le filtre « Nouveaux PJ » devient **« Ajoutés ou retirés »** : il liste aussi les PJ retirés (départ d'origine barré). Un rappel « Filtre : … · Tout afficher » apparaît dès qu'un filtre est actif. Les filtres Retards et Avancés existaient déjà (cartes cliquables) et sont conservés.
- Bouton **« Prévenir le CdP »** sur chaque ligne : ouvre un message pré-rempli (objet + ce qui a bougé pour ce PJ, appel par le prénom du chef de projet). Aucune adresse n'est enregistrée dans l'application : vous choisissez le destinataire, et votre messagerie ajoute la signature.
- Rien n'est stocké ni envoyé par l'application. Fichiers : `src/components/ChangesTable.js`, `src/App.js` (version). Retour arrière : `git revert` du commit v125.

## v125b — Retrait du bouton « Prévenir le CdP »
- Le bouton et le générateur de message ont été retirés de l'écran Modifications (`src/components/ChangesTable.js`). Le trait d'écart et le filtre « Ajoutés ou retirés » de la v125 sont conservés.

## v126 — Étape 4 : la liste se trie et se filtre par dérive, avec des vues enregistrées
- Au-dessus du tableau de la liste (aucun bandeau de chiffres ajouté) :
  - **En dérive seulement** : n'affiche que les PJ dont le départ est plus tard que dans le planning initial. Comme les autres filtres, il suit aussi le Gantt et le calendrier.
  - **Tri** : ordre du planning (par défaut, inchangé), dérive la plus forte d'abord, départ le plus proche, N° PJ. Le tri ne change que l'ordre d'affichage ; l'export Excel suit l'ordre affiché.
  - **Vues** : deux vues prêtes à l'emploi (« Toute la liste », « En dérive, les plus en retard d'abord ») et « Mes vues » : enregistre les filtres, le tri et « En dérive seulement » sous un nom. Le bouton affiche « Vue : … » quand l'état correspond à une vue.
- Les vues personnelles sont gardées **dans le navigateur** (localStorage) : propres à chaque personne et à chaque poste, rien n'est envoyé à Firebase.
- Aucune donnée du planning n'est modifiée. Fichiers : `src/App.js`, `src/components/TableView.js`, `src/components/SavedViews.js` (nouveau), `src/components/ChangesTable.js`.
- Retour arrière : `git revert` du commit v126.

## v127 — Étape 5 : une seule échelle de texte et des gris lisibles
**Tailles de texte.** Il y avait une quarantaine de tailles différentes (de 7 à 66 px). Elles sont ramenées à **sept** (`FZ` dans `src/theme.js`) : `FZ.xs` 12 · `FZ.sm` 14 · `FZ.md` 16 · `FZ.lg` 20 · `FZ.xl` 28 · `FZ.xxl` 40 · `FZ.hero` 64. Chaque ancienne taille a été ramenée à la plus proche (tout ce qui faisait moins de 12 px passe à 12 px, ce qui rend les petites étiquettes lisibles). Roboto est conservée.
- Effet visible : les petits libellés sont un peu plus grands, la fiche est environ 5 % plus longue ; les libellés en majuscules ont un espacement de lettres réduit pour rester compacts. Le petit libellé « de retard » au centre des petits anneaux n'est plus affiché (il tient dans la légende).
- **Non touchés** (volontairement) : les rapports CODIR / CdP (mise en page imprimée et PowerPoint), le Gantt et le Calendrier (tailles liées à la géométrie des barres), et les tailles calculées dans les graphiques (anneaux, courbes). À traiter séparément si vous le souhaitez.
- Règle pour la suite : toute nouvelle taille se prend dans `FZ` (`fontSize: FZ.sm`), jamais en dur.

**Contrastes.** Les gris de texte étaient trop pâles (le gris tertiaire était à 3,1:1 en mode clair, le minimum d'accessibilité étant 4,5:1) :
- clair : `ink500` `#5A616A` (6:1), `ink300` `#676D74` (≥ 4,7:1), `red500` `#BE3A3A` (≥ 4,9:1, texte blanc dessus 5,7:1) ;
- sombre : `ink500` `#B2BBC6`, `ink300` `#A0AAB6` (≥ 4,8:1 sur les trois fonds).
- Limite connue : le rouge de texte en mode sombre reste un peu sous 4,5:1 (le changer rendrait les boutons rouges à texte blanc moins lisibles).

Fichiers : `src/theme.js`, `src/App.js`, `src/pjMeta.js` et 17 composants de `src/components/`. Retour arrière : `git revert` du commit v127 (rien d'autre n'est modifié : aucune donnée, aucun enregistrement).

## v128 — Export Excel en vrai tableau, aux couleurs du site
- Le bouton « Export Excel » de la liste produit maintenant un **tableau Excel** : boutons de filtre dans l'en-tête, lignes alternées, en-tête et colonne PJ figés, impression paysage sur une page de large.
- Couleurs du site (version claire, même si l'écran est en mode sombre) : en-tête bleu marine, **État** avec la pastille de l'état, **Gamme** dans la couleur de la gamme, **Départ** en rouge s'il a glissé, **dérive** en rouge / vert, **avancement** avec barre.
- Données plus utiles : vraies **dates** (triables et filtrables dans Excel), Tests en deux colonnes (début / fin), nouvelle colonne **Dérive du départ (j)**, avancement en pourcentage.
- L'export suit ce qui est affiché : filtres, « En dérive seulement » et tri de la liste.
- La bibliothèque (ExcelJS) est chargée à la demande depuis jsDelivr (puis cdnjs en secours). Si elle ne peut pas se charger (hors ligne, réseau filtré), l'ancien export simple prend le relais : rien n'est perdu.
- Fichiers : `src/exportExcel.js` et `src/exportExcelBuild.js` (nouveaux), `src/components/TableView.js`, `src/App.js` (version). Aucune dépendance à installer. Retour arrière : `git revert` du commit v128.

## v129 — Fiche synthèse plus claire (cadres par thème, une seule police)

- **Cadres par thème** : la fiche est découpée en 6 cadres crème au filet fin — Pilotage (synthèse, commentaire général, statut global, indicateurs), Planning (jalons, contrat, dernier import), Suivi (actions, mitigations), Achats et finance (composants, paiements), Retards, Échanges (fil de commentaires). Titre de cadre en gras avec repère laiton ; les tuiles intérieures sont blanches (plus de crème sur crème).
- **Hiérarchie des titres** : cadre (16 px gras) > sous-titre de bloc (14 px gras, sans majuscules) > libellé de tuile (12 px, majuscules).
- **Une seule police** : le N° PJ et le N° de série n'utilisent plus la police à chasse fixe dans la fiche, le volet, la liste de gauche et le tableau (même police que le reste, chiffres alignés). Les autres vues (Gantt, Calendrier, Retards, Commentaires…) gardent leur police actuelle.
- Aucune donnée ni règle de calcul modifiée. Fichiers : ManagerFiche.js, ProjectModal.js, TableView.js, pjMeta.js, App.js (numéro de version).
- Retour arrière : `git revert <commit v129>`.

## v130 — Liste à gauche sans défilement horizontal

- **Plus de barre de défilement horizontale** : la liste s'adapte à sa largeur. Le N° de série passe sous le N° PJ (petit, gris), le pays devient un drapeau (nom au survol) dès que la place manque.
- **Si cela ne suffit pas** (écran étroit, volet de droite ouvert), les colonnes les moins importantes sont masquées une à une, dans cet ordre : Arrivée, Fin prod, Chef de projet, Gamme, Pays, Commentaires, Tests, Avancement. Le tableau est mesuré réellement (pas d'estimation), et une ligne « N colonnes masquées faute de place » l'indique avec un lien « Réduire le volet de droite pour les afficher ».
- Les colonnes reviennent d'elles-mêmes dès qu'il y a de la place (volet réduit, écran plus large). Le sélecteur « Colonnes » reste maître : une colonne décochée n'est jamais réaffichée ; « N° de série (sous le PJ) » y pilote la 2ᵉ ligne du N° PJ.
- Fichiers : TableView.js, App.js (numéro de version). Aucune donnée modifiée.
- Retour arrière : `git revert <commit v130>`.

## v131 — Fiche plus large, liste de gauche sans barre horizontale, « Échanges » clarifié

- **Fiche plus large** : elle n'est plus plafonnée à 880 px ni centrée ; elle occupe toute la largeur disponible (jusqu'à 1500 px), collée à la liste. Les deux colonnes de cadres s'élargissent en conséquence (moins de défilement vertical).
- **Liste de gauche (onglet Fiche)** : 280 px au lieu de 250, plus aucune barre de défilement horizontale. Le N° de série passe sur la 2ᵉ ligne, devant le nom du projet.
- **Cadre « Échanges » renommé « Fil de commentaires »** (sous-titre : « Discussion entre managers, propre à ce projet »), compteur « N messages », texte d'aide réécrit : la discussion est distincte de la synthèse, seuls les derniers messages non privés peuvent être joints au CODIR. Aucune donnée ni règle modifiée.
- Fichiers : ManagerFiche.js, App.js (numéro de version). Retour arrière : `git revert <commit v131>`.

## v132 — Police réduite sur les fiches synthèse, échelle de tailles étendue au Gantt et au Calendrier

- **Fiches synthèse plus compactes** (fiche de l'onglet Manager et volet de droite de la liste) : échelle de police réduite d'un cran — texte courant 12,5 px (au lieu de 14), libellés 11 px (au lieu de 12), sous-titres 14,5 px, gros chiffres 17 px (au lieu de 20), N° PJ de la fiche 24 px (au lieu de 28). La fiche est environ 10 % plus courte. Contraste inchangé (texte toujours ≥ 4,5:1). L'échelle est définie une seule fois dans `theme.js` (`FZF`) : on peut la rééchelonner en changeant ces 7 chiffres.
- **Gantt et Calendrier** : toutes leurs tailles de texte (jusque-là 9,5 à 18 px, à la main) passent sur la même échelle ; plus aucun texte sous 11 px. Calendrier : la mesure des largeurs de colonnes utilise les mêmes tailles, donc les libellés (« Production »…) ne sont toujours jamais coupés. Les rapports (CODIR, chef de projet) ne sont pas touchés : ils sont faits pour l'impression.
- **Volet de droite** : le mini-calendrier (3 mois) ne déborde plus à droite.
- **Fiche Manager** : le × d'une action clôturée ne passe plus seul à la ligne.
- Fichiers : theme.js, ManagerFiche.js, ProjectModal.js, GanttView.js, CalendarView.js, App.js (numéro de version). Aucune donnée modifiée.
- Retour arrière : `git revert <commit v132>`.

## v133 — Tri « Passage au banc »

- **Nouveau tri** dans la liste : « Passage au banc : prochain d'abord » (menu « Tri »), et une vue prête à l'emploi « Ordre de passage au banc » (menu « Vues »). Le tri s'applique aussi à l'export Excel (il exporte ce qui est affiché).
- **Règle** : l'ordre de passage se lit sur les dates de la phase « Tests » (début, puis fin). D'abord les PJ dont les tests sont en cours ou à venir (le plus proche en tête), puis les passages déjà terminés (le plus récent d'abord), enfin les PJ sans date de tests.
- Aucune donnée modifiée. Fichiers : TableView.js, App.js (numéro de version). Retour arrière : `git revert <commit v133>`.

## v134 — Point hebdo + fiche à la hauteur de l'écran

- **Nouvel onglet Manager « Point hebdo »** (entre « Fiche projet » et « KPI ») : toutes les actions de la semaine et tous les plans de mitigation **ouverts**, PJ par PJ, sur un seul écran. Chaque ligne montre la date de saisie (petite, en italique) et l'ancienneté (en jours ; orange à partir de 14 j, rouge à partir de 30 j). Les anciennes notes sans date de saisie n'ont pas d'ancienneté (« — »).
  - Cocher une ligne la **clôture à la date du jour** (comme dans la fiche) ; la case « Clôturés ces 7 derniers jours » permet de rouvrir par erreur.
  - Filtres : Tout / Actions / Mitigations, « Plus de 7 jours seulement », recherche (PJ, projet, chef, mot), tri (plus ancien d'abord, départ le plus proche, ordre du planning).
  - Un clic sur l'en-tête d'un PJ ouvre sa fiche. « Copier le point » met la liste affichée en texte dans le presse-papiers (compte rendu, e-mail).
  - Mêmes données que les fiches : rien de nouveau côté stockage.
- **Fiche synthèse à la taille de l'écran** : la fiche prend la hauteur de la fenêtre (comme la liste de gauche) et défile à l'intérieur ; l'en-tête (PJ, état, statut global) reste figé en haut. Plus de défilement de la page entière.
- Fichiers : PointHebdo.js (nouveau), ManagerFiche.js, ManagerPanel.js, App.js (numéro de version). Retour arrière : `git revert <commit v134>`.

## v135 — Notification des modifications (message à la connexion + pastille sur l'icône)

- **Pastille rouge sur l'icône « Modifications »** : nombre de versions (imports / publications) publiées depuis la dernière fois que la personne a ouvert l'onglet. Elle disparaît dès l'ouverture de l'onglet.
- **Message à la connexion** : une fenêtre « Le planning a été mis à jour » résume ce qui a bougé (PJ modifiés, départs repoussés / avancés, PJ ajoutés / retirés, les 3 plus gros décalages) avec deux boutons : « Voir les modifications » (ouvre l'onglet) ou « Plus tard » (la pastille reste). Échap ou clic à côté = « Plus tard ». Elle ne s'affiche qu'une fois par session de navigateur.
- **Mémorisation par personne et par poste** (stockage du navigateur, rien n'est envoyé à Firebase) : une personne qui change de poste ou vide son navigateur reverra la dernière version si elle a moins de 14 jours. Aucune règle Firestore à modifier ; le journal « Modifications » existant sert de source.
- Fichiers : ChangesNotice.js (nouveau), App.js. Retour arrière : `git revert <commit v135>`.

## v137 — Transitions et micro-animations

(La V136 « fiche en 4 vues » a été annulée : cette version part de la V135.)

- **Déjà en place et conservé** : fondu à chaque changement de vue principale (Liste, Gantt, Calendrier…), ouverture des fenêtres et tiroirs, retour au clic sur les boutons, écran de connexion.
- **Ajouté** :
  - **Espace Manager** : chaque onglet (et sous-onglet KPI) apparaît en fondu léger (0,26 s).
  - **Fiche projet** : changement de PJ dans la liste = la fiche réapparaît en fondu, en haut.
  - **Barres d'avancement** (fiche, liste de gauche, onglets KPI/Avancement) : elles se remplissent de gauche à droite à l'affichage (0,7 s) et glissent en douceur quand la valeur change. **Anneaux d'avancement** : ils se dessinent.
  - **Tableau de bord** : les 4 camemberts arrivent l'un après l'autre (40 ms d'écart).
  - **Pastille « nouveautés »** (V135) : elle jaillit puis émet 3 ondes discrètes, ensuite elle reste fixe ; le message de connexion apparaît avec fond teinté et fenêtre qui « pop ».
  - **Boutons** : transitions de survol / appui un peu plus douces (courbe commune).
- **Règle** : rien ne dure plus de 0,8 s, rien ne boucle. Tout est coupé automatiquement quand le système demande « réduire les animations » (Windows : Paramètres > Accessibilité > Effets visuels). Aucune animation ne laisse de décalage résiduel (les éléments collants ou fixes restent corrects).
- Fichiers : styles.css, ManagerFiche.js, ManagerParts.js, ManagerPanel.js, DashboardSummary.js, ChangesNotice.js, App.js (numéro de version). Aucune donnée modifiée. Retour arrière : `git revert <commit v137>`.

## v138 — Fiche synthèse sur trois colonnes, plus compacte

- **Trois colonnes** (au lieu d'une grande colonne + deux demi-colonnes) : **Pilotage** | **Planning + Retards** | **Achats et finance + Suivi**. Sur un écran plus étroit la fiche passe à deux puis une colonne (chaque colonne fait au moins 340 px).
- **Plus compact** : tuiles de synthèse côte à côte (Départ / Prochain jalon = la date, avec « Tests · dans 25 j » dessous / À traiter), cadres et espacements resserrés, camembert des retards ramené de 90 à 64 px, champs du contrat sur trois colonnes, la phrase répétée « MaD ORC = fin contractuelle… » supprimée (l'info-bulle sur « MaD ORC » la donne toujours).
- **Fil de commentaires replié par défaut** : une seule ligne avec le dernier message, le nombre de messages et un bouton « Ouvrir ». Le choix (ouvert / replié) est mémorisé sur le poste. Aucun message n'est supprimé.
- **Mesuré** (jeu d'essai avec un PJ moyennement rempli) : hauteur totale du contenu de la fiche 1 680 px → **890 px** à 1650×772 ; à 1920×1080 elle tient **sans défilement**. Sur un écran plus petit (ex. 1650×772, 1440×800) ou pour un PJ très rempli (nombreuses actions, composants), la fiche défile encore à l'intérieur, en-tête figé.
- Fichiers : ManagerFiche.js, App.js (numéro de version). Aucune donnée modifiée. Retour arrière : `git revert <commit v138>`.

## v139 — Palette centrale, accent unique, 5 thèmes sélectionnables, contrastes vérifiés

- **Sélecteur de thème** : nouveau bouton « palette » en bas de la barre latérale (au-dessus du soleil / de la lune). 5 thèmes, chacun en clair **et** en sombre : **Marine** (défaut : bleu acier, fond crème), **Bleu nuit** (bleu profond, fond blanc-bleuté), **Ardoise** (gris-bleu industriel), **Forêt** (vert foncé), **Cuivre** (marron chaud, fond sable). Le choix est mémorisé par personne et par poste (navigateur), rien n'est envoyé à Firebase. La couleur de la barre d'adresse des mobiles suit le thème.
- **Le laiton disparaît** : l'accent (barres de titre des cadres, repère « prochain jalon », cadres de commentaires, actions de la semaine…) est maintenant **un seul jeton `T.accent`** propre à chaque thème : sarcelle (Marine, Cuivre), magenta (Bleu nuit), violet (Ardoise), rose antique (Forêt). Ces teintes ont été choisies **hors** des couleurs de statut pour ne jamais être prises pour un état. Les rapports (CODIR, PowerPoint chef de projet) et l'export Excel gardent la charte Marine, quel que soit le thème affiché.
- **Une couleur par sens, la même partout** : rouge = retard / risque ; vert = conforme / en avance ; ambre = vigilance ; bleu = information (nouveau jeton `info`) ; orange braise = retard important (15–30 j). Migrés vers ces jetons : l'orange de la dérive, le bleu des barres « Production », le rouge des mitigations, les 3 couleurs Design / PO / Installé des composants, le bandeau BÊTA, les boutons rouges de confirmation de suppression (nouveau jeton `redFill`, texte blanc lisible aussi en sombre).
- **Audit des couleurs en dur** : il en restait ≈ 300 hors du fichier de thème. ≈ 80 % sont des **palettes de catégories voulues** (couleurs des gammes, des états, de la présence client / NOBO, des phases du calendrier, drapeaux, logo Google, rapports imprimés) : conservées. Le reste (≈ 15 couleurs de sens) est migré, voir ci-dessus.
- **Contrastes (≥ 4,5:1)** : script `npm run check:contrast` (557 contrôles : tous les textes sur tous les fonds de chaque thème, clair et sombre, textes de statut, texte blanc sur boutons pleins, pastilles d'état, présence et phases du calendrier). Corrections apportées : gris discret (`ink300`) un peu plus contrasté, rouge de texte en sombre éclairci, 3 textes d'état et 3 textes de phase assombris, boutons pleins sombres des thèmes Bleu nuit / Forêt / Cuivre assombris.
- **Correctif au passage** : les fenêtres et panneaux « flottants » (message de connexion, choix de thème…) se calent désormais sur l'écran et non sur la page (l'animation d'apparition de l'application ne laisse plus de décalage résiduel).
- Fichiers : theme.js, ThemePicker.js (nouveau), App.js, SharedUI.js, ManagerFiche.js, PointHebdo.js, ChangesNotice.js, ManagerPanel.js, ManagerParts.js, CommentsKanban.js, CommentsView.js, ProjectModal.js, pjMeta.js, CalendarView.js, CodirReport.js, reports/cdpPptx.js, exportExcel.js, styles.css, package.json, scripts/check-contrast.mjs. Aucune donnée modifiée. Retour arrière : `git revert <commit v139>`.

## v139.1 — Couleurs plus vives + correctif de superposition des menus

- **Couleurs plus marquées** sur les 5 thèmes (clair et sombre) : accents plus saturés (sarcelle, magenta, violet, rose, vert-de-gris), couleur principale de chaque thème plus intense (Bleu nuit plus électrique, Forêt plus verte, Cuivre plus chaud), fonds légèrement plus teintés, statuts ambre / vert plus francs. Contrastes revérifiés : `npm run check:contrast` → 557 contrôles, 0 échec.
- **Correctif** : le sélecteur de thème passait sous un menu ouvert (ex. filtre « PJ »). Désormais **un seul menu ouvert à la fois** (ouvrir le sélecteur de thème ferme les filtres / colonnes / import ouverts, et inversement), le sélecteur passe au-dessus de tout, et un clic à côté ou la touche Échap le referme.
- Fichiers : theme.js, ThemePicker.js, SharedUI.js, TableView.js, App.js. Aucune donnée modifiée. Retour arrière : `git revert <commit v139.1>`.

## v140 — Hiérarchie et finition (ombres, grille, états vides, chargement, tableaux, icônes)

- **Trois niveaux d'ombre, pas un de plus** : *plat* (simple filet : boutons, champs, pastilles), *carte* (filet + ombre douce : cadres, panneaux, fiche) et *flottant* (menus, fenêtres, tiroirs, sélecteur de thème). Jetons `shadowFlat` / `shadowCard` / `shadowFloat` dans theme.js ; les anciens noms (`shadowSm`, `shadowMd`, `neuOut`…) pointent vers ces trois niveaux, donc plus aucune ombre « intermédiaire » (clair et sombre).
- **Une grille pour les rayons et les espacements** : rayons 4 / 8 / 12 / 16 + pastille (≈ 200 valeurs ramenées : 5-7-9-10-11-14 → valeurs de la grille) ; espacements (`gap`, `padding`) en multiples de 4 (2 et 6 tolérés pour les micro-ajustements : ≈ 470 valeurs alignées). Constantes `R` et `SP` exportées par theme.js pour le code à venir. Calendrier, Gantt et rapports imprimés non touchés (réservés à la V142). Effet mesuré : fiche synthèse 892 → 872 px de haut.
- **Un seul style d'état vide** (`EmptyState`) : petit pictogramme du jeu d'icônes + message + action facultative, en trois tons : « rien pour l'instant » (boîte), « aucun résultat pour ces filtres » (loupe, avec « Tout afficher »), « tout est à jour » (coche verte). Remplace les messages secs d'une ligne : liste filtrée, fiche sans sélection, composants, commentaires, point hebdo, séries, changements, colonnes des retards, Manager.
- **Chargement** : à l'ouverture, à la place du cercle qui tourne et du texte « Connexion à la base… », un **squelette gris animé** qui reprend la forme de la liste (barre d'outils, en-tête, 9 lignes qui s'estompent, volet de droite). Coupé automatiquement si le système demande « réduire les animations ».
- **Tableaux** (liste des PJ) : en-tête **détaché** (bande teintée séparée des lignes par un espace, plus de trait dessous), **ligne survolée mise en évidence** (teinte de l'accent du thème), **zébrage très discret** (teinte opaque : rien ne transparaît sous la colonne N° PJ figée), plus de filets entre les lignes.
- **Un seul jeu d'icônes** : les croix « ✕ » / « × » écrites en texte (14 boutons de suppression ou de fermeture) sont remplacées par l'icône « fermer » du jeu (même épaisseur de trait que le reste) ; nouvelle icône « loupe » pour les états vides.
- Fichiers : theme.js, SharedUI.js (EmptyState, LoadingSkeleton, icône loupe), App.js, TableView.js, ProjectModal.js, ManagerFiche.js, ManagerParts.js, ManagerPanel.js, CommentsKanban.js, CommentsView.js, PointHebdo.js, Series.js, ChangesTable.js, SavedViews.js + valeurs de rayons / espacements dans la plupart des composants. Aucune donnée modifiée. Retour arrière : `git revert <commit v140>`.

## v141 — Mode sombre soigné, densité d'affichage, mode présentation

- **Correctif de la v140** : lors de l'alignement des espacements sur la grille, la marge intérieure des cellules de la liste des PJ (N° PJ, projet, dates…) avait été perdue (texte collé aux bords). Rétablie, et désormais pilotée par la densité (voir plus bas). Aucune autre zone n'était touchée.
- **Bouton « palette » = menu « Affichage »** (barre latérale) : thème de couleurs, **densité** (Confortable / Compacte) et **mode présentation**.
- **Mode sombre soigné** : fonds bleu-gris (jamais noir pur) ; **couleurs de statut désaturées** (rouge, ambre, vert, orange, bleu : plus douces, moins fatigantes, mêmes sens) ; **relief par filets clairs** au lieu d'ombres noires (seuls menus et fenêtres gardent une ombre, plus un filet) ; barres de défilement teintées selon le thème (elles étaient grises claires en sombre). Contrastes ≥ 4,5:1 revérifiés.
- **Densité** : *Confortable* (défaut) ou *Compacte* (mémorisée sur le poste). La compacte réduit : hauteur de ligne de la liste (52 → 40 px) et marges des cellules, marge autour du contenu (20/28 → 12/20 px), cadres et écarts de la fiche synthèse. Les textes ne changent pas de taille.
- **Mode présentation** (réunion, vidéoprojecteur) : **contraste maximal** (encres noir pur sur clair / blanc pur sur sombre), **filets francs** autour des cartes, statuts plus profonds (clair) ou plus lumineux (sombre), **textes agrandis de 15 %**. Une pastille « Mode présentation · Quitter (Échap) » reste en bas à droite. Propre à l'onglet (on n'y reste pas après fermeture / rechargement du navigateur), combinable avec tous les thèmes, clair ou sombre. Les exports Excel et rapports gardent leur charte normale.
- **Contrôle** : `npm run check:contrast` couvre maintenant aussi le mode présentation (1 087 contrôles, 0 échec).
- Fichiers : theme.js, App.js, ThemePicker.js, TableView.js, ManagerFiche.js, exportExcel.js, styles.css, scripts/check-contrast.mjs. Aucune donnée modifiée. Retour arrière : `git revert <commit v141>`.

## v142 — Gantt et Calendrier plus lisibles + cloche sur « Modifications »

- **🔔 sur l'icône « Modifications »** (barre latérale) : tant qu'une mise à jour (nouvel import) n'a pas été vue, une petite cloche apparaît sur l'icône, en plus de la pastille rouge avec le nombre de nouvelles versions. Elle disparaît dès que les modifications sont consultées.
- **Gantt**
  - **Couleurs de phases bien distinctes** : Arrivée = violet, Tests = ambre, Fin prod = vert, Départ = rouge (l'Arrivée n'est plus de la couleur principale du thème, trop proche des encres). Lettres des pastilles plus foncées donc lisibles.
  - **Barre arrivée → départ en dégradé continu de la dérive vs planning initial** : vert (en avance) → bleu-gris (au plan) → ambre → braise → rouge (jusqu'à +45 j) ; gris neutre si le PJ n'a pas de planning initial. Légende du dégradé sous le tableau.
  - **Barres qui se déploient** de gauche à droite à l'affichage (0,7 s, léger décalage d'une ligne à l'autre ; coupé si « réduire les animations »).
  - **Repère « Aujourd'hui » net** : trait plein (plus de transparence) + pastille rouge datée posée sur le bord de l'en-tête.
  - **Infobulle propre** au survol d'une ligne : PJ et projet, les 4 dates (plage des tests), écart vs planning initial et date de départ initiale ; elle suit la souris et reste dans l'écran. Remplace les bulles du navigateur.
- **Calendrier**
  - **Palette des étapes plus tranchée** (violet Arrivée · bleu Production · ambre Tests · vert Fin prod · corail Départ), en clair et en sombre, contrastes ≥ 4,5:1 vérifiés (`npm run check:contrast`).
  - **Colonne « aujourd'hui »** : en-tête rouge, filets rouges de chaque côté, fond légèrement teinté (au lieu du bleu du thème).
  - **Même infobulle propre** que le Gantt : PJ, période (semaine ou jour), étapes concernées, présence aux tests, écart vs planning initial.
- Fichiers : GanttView.js, CalendarView.js, ChangesNotice.js, App.js. Aucune donnée modifiée. Retour arrière : `git revert <commit v142>`.


## v142.1 — Trois thèmes seulement : Marine, Forêt, Cuivre

- Les thèmes **Bleu nuit** et **Ardoise** sont retirés (le menu « Affichage » n'en propose plus que trois, chacun en clair et en sombre). Un poste qui avait choisi l'un des deux retombe automatiquement sur **Marine** (défaut) ; aucune donnée touchée.
- Contrôle de contraste relancé : 663 vérifications, 0 échec.
- Fichiers : theme.js, App.js (commentaire, numéro de version). Retour arrière : `git revert <commit v142.1>`.

## v143 — Rôle super admin + couleurs des étapes alignées sur la charte

- **Trois niveaux d'accès** (src/roles.js, rôle posé par App à chaque rendu) :
  - **Super admin** = les adresses de `OWNER_EMAILS` (App.js : `gabriel.vincent@enogia.com`) : **voit toutes les tuiles** (dont l'onglet Réglages), entre toujours dans l'espace Manager sans PIN, **peut tout supprimer** et **changer le site**. Une pastille « Super admin » apparaît dans le menu du compte (en haut à droite).
  - **Admin** (adresse listée dans « Accès Manager », ou code PIN) : **utilise** le site : consulte, ajoute et modifie (commentaires, avancement, statut, causes de retard, notes de la fiche…). **Il ne supprime plus rien et n'a plus l'onglet Réglages** (Accès Manager, N° de série, Production, Vacances) ni les boutons d'import / d'ajout du planning initial. Pastille « Admin ».
  - Les autres comptes : lecture et commentaires, sans espace Manager (inchangé).
- **Suppressions réservées au super admin** : commentaires (liste, tableau Kanban, fiche), causes de retard et leurs commentaires, causes de la liste, puces d'actions / mitigations, jalons de paiement, composants. Les boutons disparaissent pour les admins, et les trois fonctions de suppression refusent aussi l'appel (message « réservée au super admin »). Le super admin garde la confirmation par code PIN pour éviter les fausses manœuvres. Non concerné : l'import du planning courant et les vues enregistrées personnelles.
- **Important** : c'est une protection de l'interface. Pour qu'elle soit **garantie côté base**, il faut aussi des règles Firestore qui refusent les suppressions aux autres comptes (à faire dans la console Firebase, hors de ce dépôt).
- **Couleurs des étapes** (Calendrier + Gantt) alignées sur la charte : elles se déduisent maintenant du thème actif (Marine, Forêt, Cuivre, clair / sombre / présentation) : Arrivée = accent du thème, Production = teinte légère de la couleur principale, Tests = ambre, Fin prod = vert, **Départ = couleur principale pleine** (le rouge reste réservé au retard). Fin de la palette « arc-en-ciel » de la V142. Contrastes ≥ 4,5:1 vérifiés (`npm run check:contrast` : 713 contrôles, 0 échec).
- Fichiers : roles.js (nouveau), theme.js, App.js, SharedUI.js, ManagerPanel.js, ManagerFiche.js, ManagerParts.js, ProjectModal.js, CommentsView.js, CommentsKanban.js, CalendarView.js, GanttView.js, scripts/check-contrast.mjs. Aucune donnée modifiée. Retour arrière : `git revert <commit v143>`.

## v144 — Couleurs d'étapes et d'états plus douces (pastel)

- **Retour à des tons doux** : l'ambre et le vert « émeraude » reprennent leurs valeurs d'avant la V139.1 (ambre `#C1831E`, émeraude `#2B9C78`) ; les autres teintes vives de la V139.1 (accents des thèmes) sont conservées.
- **Étapes Arrivée / Tests / Fin prod / Départ en pastel partout** : aplat très clair + liseré doux + texte foncé (au lieu de disques et de jours pleins en blanc sur couleur vive). Concerne la **fiche** (4 tuiles de dates, mini-calendrier, légende), le **Gantt** (marqueurs A/T/F/D et légende) et le **Calendrier** (Tests et Fin prod ne sont plus en gras sur aplat soutenu ; le Départ reste la teinte la plus marquée, mais claire).
- **Points et camemberts d'état** (Expédiée, Production ENOGIA, etc.) : teintes éclaircies de 20 % en mode clair ; les pastilles d'état de la liste restent inchangées (déjà pastel).
- Nouvelle fonction `stageSoft()` (theme.js) : une seule source pour les couleurs douces des étapes, déduite du thème actif (Marine, Forêt, Cuivre ; clair, sombre, présentation).
- Contrôle de contraste relancé : 809 vérifications, 0 échec (texte des étapes sur leur fond ≥ 4,5:1 dans tous les thèmes).
- Fichiers : theme.js, pjMeta.js, GanttView.js, ProjectModal.js, App.js (numéro de version), scripts/check-contrast.mjs. Aucune donnée modifiée. Retour arrière : `git revert <commit v144>`.

## v144.1 — Étapes : une teinte pastel distincte par étape (Calendrier surtout)

- **Calendrier** : les tuiles ne dérivent plus de la couleur du thème (elles tiraient vers le gris-bleu et ne se distinguaient plus). Chaque étape a maintenant sa **propre teinte pastel** : Arrivée = lavande, Production = bleu ciel, Tests = beurre, Fin prod = menthe, Départ = pêche ; texte foncé de la même famille (en sombre : fond sombre teinté + texte clair). Légende avec un fin liseré pour que les pastilles restent visibles.
- **Colonne « aujourd'hui »** : en-tête rose pâle avec texte rouge foncé (au lieu d'un aplat rouge plein avec texte blanc) ; le liseré rouge de la colonne reste.
- **Gantt et fiche** : mêmes teintes que le Calendrier (une seule source : `stageSoft()` dans theme.js).
- Contrôle de contraste : 833 vérifications, 0 échec.
- Fichiers : theme.js, CalendarView.js, DEPLOIEMENT.md. Retour arrière : `git revert <commit v144.1>`.

## v144.2 — Calendrier : teintes poudrées d'après les palettes Pantone

- Les cinq étapes reprennent des teintes **poudrées, peu saturées**, tirées des deux palettes Pantone fournies : Arrivée = lavande grisée, Production = bleu glacier, Tests = beurre, Fin prod = vert sauge, Départ = pêche rosée. Texte foncé de la même famille ; en mode sombre, fond sombre teinté et texte clair. Même source (`stageSoft()`) pour le Calendrier, le Gantt et la fiche.
- Pastilles de présence des tests (Client / NOBO / Client + NOBO) adoucies dans le même esprit.
- Contrôle de contraste : 833 vérifications, 0 échec.
- Fichiers : theme.js, pjMeta.js. Retour arrière : `git revert <commit v144.2/v145>`.

## v145 — Import quotidien sans risque

- **Copie automatique avant chaque import** : avant d'écraser le planning courant, le site en garde une copie (documents Firestore `backup_<date>` + un index `importIndex`). Les **14 dernières copies** sont conservées, les plus anciennes sont supprimées.
- **Réglages › Imports** (super admin uniquement) : tableau des copies (date du planning, indice, nombre d'unités, date de copie, cause, auteur) et bouton **« Restaurer cette version »** (avec confirmation). La restauration **copie d'abord le planning actuel** : elle se défait elle-même. Les saisies faites sur le site (commentaires, statuts, retards, avancement…) ne sont jamais touchées.
- La restauration est inscrite dans « Modifications » (source « Restauration »).
- **Si la copie ne peut pas être écrite** (par exemple règles Firestore qui refusent les nouveaux documents `backup_*` / `importIndex`), le site demande une confirmation avant d'importer, au lieu de bloquer l'import quotidien. **À vérifier une fois en beta** : lancer un import puis ouvrir Réglages › Imports. Si la liste reste vide, ajouter aux règles Firestore l'écriture sur ces deux documents.
- 5 tests automatiques de la logique de copie / rotation / restauration (`npm test`) ; l'écriture réelle dans Firestore n'a pas pu être testée hors du site.
- Fichiers : importBackups.js (nouveau), importBackups.test.js (nouveau), components/ImportHistory.js (nouveau), ManagerPanel.js, App.js, ChangesNotice.js, ChangesView.js. Retour arrière : `git revert <commit v144.2/v145>` (les copies déjà créées restent dans Firestore, sans effet).

## v146 — Cash in dans le Manager, fin du clavier PIN, palette Pantone B

- **Palette B (Pantone 2 adoucie)** pour les étapes du Calendrier, du Gantt et de la fiche : Quiet Violet (Arrivée), Baltic Sea (Production), Golden Mist (Tests), Veiled Vista (Fin prod), Raindrops on Roses (Départ), éclaircies en mode clair, mélangées au fond en mode sombre. Contrôle de contraste : 833 vérifications, 0 échec.
- **Plus de clavier PIN** à l'entrée de l'espace Manager. L'accès se fait uniquement par adresse : liste « Accès Manager » (comparaison insensible à la casse) + super admin. Les autres comptes voient un écran « Espace Manager réservé ». Un compte retiré de la liste perd l'accès. Le bouton « Verrouiller » disparaît. Le code PIN ne sert plus qu'à confirmer certaines suppressions (inchangé).
- **Onglet Manager › Cash in** (super admin uniquement) : votre page « Cash in PJ » reprise **à l'identique** (jalons, alertes à traiter, cash par mois, écarts, projets, glisser-déposer, colonnes masquables, export Excel, annulation, causes de retard, responsables). Elle s'affiche dans un cadre (`public/cashin.html`) ; le site fait le pont avec Firestore (`src/components/CashInTab.js`, `src/cashinData.js`).
  - Données : document Firestore **`planning/cashin`** (en bêta : `planning/beta_cashin`), même forme que dans l'artefact : `{ rows, labels, totals, owners, updatedAt }` (+ `updatedBy`). Le bouton « copier la production vers la bêta » copie aussi ce document.
  - Couleurs : les statuts reprennent celles du Calendrier (Payé = Fin prod, Facture émise = Production, À facturer = Arrivée, Relancé = Tests ; En retard reste rouge), selon le thème (Marine / Forêt / Cuivre, clair / sombre). Les polices et la mise en page de la page restent celles de l'artefact.
  - **Reprise de vos données (une seule fois)** : Manager › Cash in › « Reprendre un fichier… » → choisir `cashin-reprise.json` (envoyé à part, hors du dépôt : ce sont vos chiffres). Le site refuse un fichier invalide et demande confirmation avant de remplacer des données existantes. « Sauvegarde JSON » télécharge l'état actuel.
  - Votre artefact reste en place, sans modification, tant que vous n'avez pas validé la bêta.
  - Vos préférences d'affichage (colonnes masquées, mode compact, délai d'alerte) sont mémorisées par navigateur : elles repartent de zéro sur le site, une seule fois.
- **À faire dans la console Firebase (règles Firestore)** : autoriser lecture et écriture de `planning/cashin` et `planning/beta_cashin` **uniquement à votre adresse**. Si vos règles actuelles autorisent déjà tout `planning/{doc}` aux comptes connectés, il faut **exclure** ces deux documents de cette règle (les règles Firestore s'additionnent : une règle plus stricte ne suffit pas). Exemple à adapter :
  ```
  match /planning/{docId} {
    allow read, write: if request.auth != null && docId != 'cashin' && docId != 'beta_cashin';
  }
  match /planning/{docId} {
    allow read, write: if request.auth != null
      && request.auth.token.email.lower() == 'gabriel.vincent@enogia.com'
      && (docId == 'cashin' || docId == 'beta_cashin');
  }
  ```
  Tant que ces règles manquent, l'onglet affiche un bandeau « Lecture / Écriture refusée par les règles Firestore » : rien n'est perdu. Même remarque pour la sauvegarde d'import de la v145 (`backup_*`, `importIndex`).
- **Vérification en bêta** : 1) Manager › Cash in ; 2) « Reprendre un fichier… » avec `cashin-reprise.json` ; 3) comparer les 4 chiffres du haut avec l'artefact (Encaissé, Facturé en attente, À facturer sous 30 jours, Reste à encaisser) ; 4) modifier une date, recharger la page, vérifier qu'elle est conservée ; 5) tester « Exporter en Excel ».
- Tests : `npm test` (validation du fichier de reprise, lisibilité des couleurs dans les 3 thèmes × clair / sombre). Banc d'essai local avec vos 114 jalons dans un Firestore simulé : lecture, ajout, refus d'écriture, reprise. L'écriture réelle dans Firebase n'a pas pu être testée hors du site.
- Fichiers : public/cashin.html (nouveau), src/components/CashInTab.js (nouveau), src/cashinData.js (nouveau), src/cashinData.test.js (nouveau), theme.js, App.js, ManagerPanel.js, SharedUI.js (écran d'accès + icône €). Retour arrière : `git revert <commit v146>` (le document Firestore `cashin` reste, sans effet).

## v146.1 — Cash in relié aux jalons de paiement, avec rouge et orange doux

**Réservé au super admin** (les données de Cash in restent privées) : pour les autres comptes, les jalons de paiement saisis dans la fiche restent la référence.

- **Fiche projet › Achats et finance › Jalons de paiement** : si le PJ figure dans Cash in, les jalons viennent de Cash in (lecture seule) avec statut coloré, % du total, montant réel, dates de facture et d'encaissement, retard en jours. Bouton **Ouvrir dans Cash in** (ouvre l'onglet sur ce PJ).
- **Synthèse de tête** : nouvelle tuile « Prochain paiement » (rouge si retard, orange si échéance ≤ 15 j, vert si tout est soldé).
- **Avancement paiements, CODIR (synthèse + fiche PJ) et PowerPoint CDP** : pondérés par le montant réel ; retards en rouge, échéances proches en orange ; les lignes EPC sont exclues.
- **Couleurs** (même grain pastel que la palette B) : payé = vert Fin prod, facture émise = bleu Production, à facturer = lilas Arrivée, **à surveiller = orange doux** (à facturer depuis plus d'un jour ou échéance ≤ 15 j), **en retard = rouge doux**, à venir/EPC = gris. Contrastes vérifiés (1049 contrôles, 0 échec) ; la page Cash in reprend les mêmes teintes.
- **Rapprochement PJ** : même numéro, ou numéro suivi d'un suffixe (PJ405 ↔ PJ405-Y34, PJ461 ↔ PJ461 Etude) ; PJ46 ne reprend pas PJ460.
- Aucune nouvelle règle Firestore (lecture du document `cashin` déjà prévu en v146).

À vérifier en bêta : ouvrir la fiche d'un PJ présent dans Cash in (jalons colorés), un PJ absent (jalons manuels inchangés), un compte admin non super (aucun jalon Cash in), puis le rapport CODIR.

## v146.2 — Couleurs Liste = Calendrier, liaisons Cash in ↔ ordo choisies à la main, répartition ÷ X

- **Couleurs** : la Liste (pastilles de dates Arrivée / Tests / Fin prod / Départ, pastilles d'état, repères dans les en-têtes) reprend exactement les teintes du Calendrier et de la fiche (palette B). Départ proche (≤ 15 j) en orange doux, expédié en vert. **Gantt inchangé.**
- **Lier un PJ du Cash in à un PJ de l'ordo** (super admin) :
  - Onglet **Cash in › Liaisons avec l'ordo** : liste de tous les PJ du Cash in avec leur rattachement ; **Modifier** → cocher un ou plusieurs PJ de l'ordo. Les PJ sans correspondance sont en orange.
  - **Fiche projet › Jalons de paiement** : **Lier à un PJ du Cash in** (ou **Modifier la liaison**) → un clic « Lier à PJxxxx / Délier ».
  - **Répartition ÷ X** : un PJ du Cash in coché sur X PJ de l'ordo est divisé à parts égales ; chaque fiche reçoit 1/X des montants (les % ne changent pas), et l'en-tête indique « réparti sur X PJ ». Fiche, avancement, CODIR et PowerPoint CDP utilisent ces montants.
  - Sans choix de votre part, le rapprochement par numéro reste automatique (le numéro exact l'emporte : PJ405 ↔ PJ405, PJ405-Y34 ↔ PJ405-Y34 s'il existe dans l'ordo). « Remettre en automatique » annule un choix.
- **Données** : nouveau document `planning/cashinLinks` (en bêta `planning/beta_cashinLinks`) : `{ links: { "PJ405-Y34": ["PJ405", "PJ406"] }, updatedBy, updatedAt }`. Document séparé car la page Cash in réécrit `cashin` en entier.
- **À faire dans la console Firebase (règles)** : ajouter `cashinLinks` / `beta_cashinLinks` à la règle réservée à votre adresse, comme `cashin` :
  ```
  docId != 'cashin' && docId != 'beta_cashin' && docId != 'cashinLinks' && docId != 'beta_cashinLinks'   // règle générale
  (docId == 'cashin' || docId == 'beta_cashin' || docId == 'cashinLinks' || docId == 'beta_cashinLinks')  // règle réservée
  ```
  Tant que ce n'est pas fait, la boîte de liaison affiche « Écriture refusée par les règles Firestore » : rien n'est perdu, le rapprochement automatique continue de fonctionner.

## v146.3 — Liste sans couleurs d'étape, Arrivée / Départ mieux distincts

- **Liste** : retour aux dates neutres (les pastilles de couleur de la v146.2 sont retirées).
- **Arrivée** passe au **bleu-gris**, **Départ** au **rose soutenu** (Calendrier, fiche, rapports CODIR / CDP, statuts Cash in). Le lilas et le rose pâle se ressemblaient trop.
- **Gantt** : ses teintes restent exactement celles de la v146 (il garde sa propre palette, `ganttSoft()` dans theme.js).
- Contrastes vérifiés (1035 contrôles, 0 échec).

## v146.4 — Liste : statuts sans couleur

La colonne **État** de la Liste redevient neutre (pastille grise, point gris, sans clignotement pour « Non commandée »). Les autres vues (fiche, Gantt, Calendrier, filtres) gardent leurs teintes.

## v146.5 — Colonne « État » : couleurs d'avant

La colonne État de la Liste (et les pastilles d'état partout ailleurs) retrouve exactement ses couleurs d'avant la v146.2 : vert Expédiée, bleu Production ENOGIA, sable Fabrication FNR, violet Non désignée, turquoise Slot libre, rouge Non commandée, gris Stockage externe. Les dates de la Liste restent neutres (v146.3).

## v146.6 — Icône du site aux couleurs d'ENOGIA

Le carré « ORC » est remplacé par le **signe ENOGIA** (les deux feuilles du logo, en blanc) sur un carré arrondi bleu-vert dégradé. Fichiers : `public/icon.svg` (onglet du navigateur, net à toute taille), `favicon.ico` (16/32/48), `logo192.png` et `logo512.png` (écran d'accueil mobile / raccourci), `manifest.json` (nom « Planning Ordonnancement ENOGIA 2026 »). Le navigateur garde parfois l'ancienne icône en cache : actualiser avec Ctrl + F5, ou fermer et rouvrir l'onglet.

## v146.7 — Message « Le planning a été mis à jour » : impossible à rater

- **En direct** : dès qu'un import (ou une publication / restauration) est enregistré, le message s'affiche chez toutes les personnes connectées, sans actualiser.
- **Ctrl + R ne le fait plus disparaître** : il revient à chaque chargement de la page tant que la personne n'a pas cliqué sur « Voir les modifications » ou « J'ai pris connaissance ». « Plus tard » ne le masque que jusqu'à la prochaine actualisation.
- **Onglet du navigateur** : « ● (1) Planning Ordonnancement ENOGIA 2026 » tant qu'il y a des modifications non lues.
- La personne qui lance l'import ne reçoit pas son propre message.
- Le « lu / non lu » reste mémorisé par personne et par poste (comme avant).

## v146.8 — Repères « modifié », écran atelier, touche T, vue mémorisée

- **Repères Liste / Calendrier** : après un import, les PJ touchés portent une pastille (« nouveau », « +3 j », « −2 j », « modifié »), visible 14 jours ou jusqu'à « Tout marquer comme vu ». Bouton **Modifiés (N)** dans la Liste pour ne garder que ces PJ. Mémorisé par personne et par poste (`enogia_changesMarks_<user>`). Le Gantt n'est pas touché.
- **Écran atelier** (icône écran dans la barre de gauche, ou adresse `…/?ecran=1`) : diaporama plein écran pour une TV, 4 écrans qui tournent toutes les 20 s (Cette semaine, Départs 30 jours, Retards, Dernière mise à jour). Échap pour fermer, ← → pour changer, Espace pour pause.
- **Touche T** : recentre le Gantt ou le Calendrier sur aujourd'hui (sans effet dans un champ de saisie).
- **Dernière vue mémorisée** par poste (Liste, Gantt, Calendrier, Modifications, Commentaires) : `enogia_view`.
- **PJXXX** (estimations) : jamais affichés dans « Modifications du planning », ni dans les listes de PJ retirés, ni dans le message de mise à jour.
- Aucune règle Firestore à ajouter.

## v146.9 — Pop-up « Nouveautés » à la connexion

- Après un déploiement, chaque personne voit **une seule fois** (par poste) une fenêtre qui résume les améliorations. « C'est compris », Entrée, Échap ou un clic à côté la ferme définitivement. Si une personne a raté plusieurs déploiements, elle voit les 3 plus récents.
- Elle passe **avant** le message « Le planning a été mis à jour » (qui s'affiche juste après). Pas affichée en mode écran atelier.
- **À chaque mise en production** : ajouter une entrée **en tête** de `RELEASES` dans `src/releaseNotes.js` (`id` unique jamais réutilisé, `date`, `title`, `items` avec `t` = titre court et `d` = une phrase). `admin: true` sur un item le réserve au super admin (ex. Cash in). Sans nouvelle entrée, rien ne s'affiche.
- Texte de départ déjà rédigé pour la v146 (repères, alerte en direct, écran atelier, touche T, couleurs, icône, Cash in pour l'admin). Fichiers : `src/releaseNotes.js`, `src/components/ReleaseNotes.js`.
- Pour le revoir en test : supprimer la clé `enogia_releaseSeen_<email>` dans le localStorage du navigateur.

## v146.10 — Étapes de production, frise « i », couleurs plus contrastées, éditeur du pop-up

- **Nouveaux états** : « Production ENOGIA » est remplacée par **Montage → Élec → Tests → Packaging** (puis Expédiée). Les PJ qui étaient en « Production ENOGIA » sont reclassés à l'affichage selon leur ancien avancement (< 40 % Montage, < 80 % Élec, < 90 % Tests, sinon Packaging), sans rien écrire dans la base ; ils gardent leur % tant qu'aucune case n'est cochée. Les vues enregistrées contenant l'ancien état sont converties.
- **Avancement automatique** (Manager › Suivi › Avancement) : Montage 0–40 % (lubrification, refroidissement, **test de pression**), Élec 40–80 % (tirage de câbles, câblage), Tests 80–90 % (« Tests réalisés »), Packaging 90–95 % (RAI, mise des carters, emballage), Expédiée 100 %. Pourcentage = début de l'étape + cases cochées / total. Pour les autres états (Non commandée, FNR, stockage…) l'avancement reste saisi à la main.
- **Test de pression obligatoire** : sans lui, impossible de passer à Élec / Tests / Packaging (ni d'expédier depuis une étape), que ce soit par le bouton « Passer à… » ou par le sélecteur d'état (Statut & état). Les PJ déjà en Élec ou au-delà ne sont pas bloqués.
- Les cases cochées sont dans `planning/overrides` (champ `prodSteps`, avec la date de chaque case) : aucune nouvelle règle Firestore.
- **Bouton « i »** à côté des filtres d'état (Liste, Gantt, Calendrier, Manager) : frise des 5 étapes avec leurs cases.
- **Couleurs** : fonds, liserés et textes des états et des étapes du Calendrier / fiches / rapports un cran plus soutenus. **Le Gantt garde ses teintes** (palette désormais figée à part). Contrastes vérifiés (1055 contrôles, 0 échec).
- **Pop-up Nouveautés rédigé dans l'appli** : Manager › Réglages › **Nouveautés** (super admin). On coche les lignes à afficher, on les reformule, on en ajoute ; « Aperçu », « Enregistrer » (corrige sans réafficher) ou « Publier et réafficher à tous ». Le réglage est propre à chaque site (test / production : publier depuis la production pour qu'il y apparaisse). Les entrées de `src/releaseNotes.js` restent affichées si rien n'est publié depuis l'appli.

## v146.11 — États simplifiés, écran atelier refait, menus allégés, dates client / NOBO

- **Plus de cases à cocher ni d'onglet « Avancement »** (Manager › Suivi) : on ne garde que **Statut & état**. L'avancement de production se déduit de l'état : Montage 20 %, Élec 60 %, Tests 85 %, Packaging 93 %, Expédiée 100 % (milieu de chaque plage ; modifiable dans `src/prodStages.js`). Les autres états gardent l'avancement déjà saisi. Plus de règle « test de pression obligatoire » : les éléments entre parenthèses (lub, cooling, test de pression…) ne sont qu'une information dans la frise « i ». Le champ `prodSteps` écrit par la v146.10 n'est plus lu (inoffensif).
- **Frise « i »** : s'ouvre au premier plan (elle passait sous l'en-tête du tableau), plus de phrase en bas, textes qui ne dépassent plus des cadres.
- **Liste des états** : le menu déroulant est blanc ; seule la pastille de l'état choisi est colorée.
- **Écran atelier** (une page toutes les **15 s**) : Cette semaine · **Ce mois-ci** (même forme, une colonne par semaine ; pages de 9 PJ) · **Semaines suivantes** (4 semaines : dates d'arrivée, de tests et de départ) · **Chiffres clés depuis le 19/05** (machines expédiées, types de machines, pays, machines en cours, répartition par type / pays / mois). Les retards et la dernière mise à jour du planning ne sont plus affichés. Les PJXXX sont exclus des deux dernières pages. « Fabriquée » = état Expédiée avec une date de départ entre le 19/05 et aujourd'hui.
- **Rail de gauche allégé** : le mode sombre rejoint le bouton palette (section « Mode »). **Bouton Manager** en haut à droite (nouvelle icône, avec son libellé).
- **Donuts** (répartition au-dessus de la liste) : légende et nombre côte à côte.
- **Calendrier** : plus de vert ni de rouge — **Fin prod en violet, Départ en orange** (Production bleu, Arrivée gris-bleu, Tests jaune inchangés). Le Gantt et les statuts de paiement du Cash in (Payé = vert) ne changent pas.
- **Superposition corrigée** (Calendrier) : la pastille « modifié / +N j » ne recouvre plus le N° de série (elle est sur la 2e ligne ; le N° de série se tronque proprement).
- **Dates client / NOBO** (Statut & état) : une date pour le client et une date pour NOBO, chacune dans la période de tests ; affichées dans le Calendrier, les fiches, la liste et les rapports (« C 21/10 · N 23/10 »). Les anciennes saisies (une seule date) restent valables.
- **Pop-up Nouveautés** redessiné (bandeau, icônes, lignes aérées) et texte mis à jour.

## v146.12 — Tri dans les en-têtes, fiches complétées, statuts à risque encadrés, Cash in pour les admins

- **Liste** : le tri se fait depuis la flèche de chaque colonne (croissant / décroissant ; Départ propose aussi « les plus en retard d'abord (dérive) », Tests = ordre de passage au banc ; Avancement : petite flèche cliquable). Retirés : menu « Tri », bouton « En dérive seulement », menu « Vues ».
- **Écran atelier** : gamme de chaque machine en grand (pastille à la couleur de la gamme) ; page 2 = les **4 semaines à partir de la semaine actuelle** (S, S+1, S+2, S+3), de même que la page « Arrivées, tests et départs ».
- **Calendrier / Gantt, colonne Machine** : ligne 1 = code PJ + gamme (jamais tronqués) ; ligne 2 = N° de série (jamais tronqué) + drapeau + nom du projet (seul élément abrégé).
- **Bouton Manager** : simple icône (infobulle « Espace Manager »).
- **Mode sombre** : fonds des états et des étapes plus soutenus (≥ 1,5:1 / ≥ 1,9:1 par rapport à la carte) ; `npm run check:contrast` contrôle désormais aussi cet écart (1145 vérifications).
- **Actions de la semaine** : **échéance obligatoire** (champ date à côté du texte ; les anciennes actions sans date sont signalées en rouge) ; « en retard » en rouge ; reprise dans les rapports CODIR et PowerPoint chef de projet.
- **Major components** : le nom d'un composant se modifie directement (en plus de l'ajout et du retrait) ; réservé aux comptes admin, comme le reste de la fiche.
- **Statut « À risque » (rouge)** : une fenêtre demande un **commentaire** (obligatoire) ; pour le **Planning**, un **plan de mitigation** associé aussi (sauf s'il en existe déjà un ouvert). Tout est enregistré en une seule écriture. Vaut dans la fiche synthèse et dans Manager › Santé projets. Un feu déjà rouge sans commentaire / plan est signalé en rouge dans la fiche.
- **Cash in visible pour les admins** : le super admin publie automatiquement (2 s après un changement, uniquement si le contenu a changé) une **copie réduite** dans le document `planning/cashinShared` (bêta : `planning/beta_cashinShared`) : seulement les PJ du Cash in rattachés à un PJ de l'ordo, avec jalons, libellés, totaux et liaisons. Les admins la lisent (lecture seule) dans les fiches et les rapports ; le document complet `cashin` reste réservé au super admin.
  - **Règles Firestore** : la règle générale `planning/{docId}` (hors `cashin`, `beta_cashin`, `cashinLinks`) autorise déjà ce document à tout compte connecté ; l'accès est donc limité aux admins **dans l'appli seulement**. Pour une vraie restriction côté base, ajouter une règle limitant `cashinShared` / `beta_cashinShared` à la lecture par les comptes admin et à l'écriture par votre adresse seule.
  - Pour que les admins voient le Cash in, **ouvrir le site une fois avec votre compte** après le déploiement (c'est lui qui publie la copie).
- **Export PowerPoint (fiches projet)** : les zones de commentaire (commentaire général, feux, indicateurs, contrat, actions, mitigations, fil de commentaires) sont dimensionnées sur le texte réel ; au-delà du plafond de lignes, le texte est abrégé par « … » (le texte complet reste dans la fiche). Vérifié par rendu PDF.
- Fichiers : SharedUI.js, TableView.js, WorkshopScreen.js, pjMeta.js, theme.js, App.js, cashinData.js, Feux.js, ManagerFiche.js, CdpReport.js, CodirReport.js, reports/cdpPptx.js, releaseNotes.js, scripts/check-contrast.mjs.

## v146.13 — Calendrier bicolore, écran atelier remanié, rapports sur le gabarit ENOGIA

- **Tri (Liste)** : libellés renommés pour la colonne Tests (« Du plus ancien au plus récent » / « Du plus récent au plus ancien » / « Prochain passage au banc d'abord »), cohérents avec l'ordre réellement appliqué.
- **Calendrier / mode présentation** : si une semaine contient plusieurs étapes, la tuile est partagée **en diagonale** aux couleurs de chaque étape (`stageFill`, CalendarView.js). Colonne Machine : 3 lignes (PJ + gamme + marque / drapeau + **nom complet** / N° de série), largeur calculée sur le texte ; hauteur de ligne 58 px (Calendrier et Gantt).
- **Écran atelier** : page « Semaine » (toutes les lignes), page « 4 semaines » (toutes les machines qui arrivent, sur une page), page « Arrivées, tests et départs » en **calendrier** (4 semaines × 7 jours), page **chiffres clés** = depuis le 19/05 + **le mois prochain** (machines à construire, par gamme ; arrivées ; départs), sans information chef de projet.
- **Bouton Manager** : icône discrète (cadenas + roue crantée), sans cadre.
- **Rapport PowerPoint chef de projet** : refait sur `Template_slide.pptx` — page de garde (fond forêt, vague, logo, pastilles), bandeau photo + plume + titre blanc sur chaque diapositive, tableaux en-tête 004659 / lignes alternées E6F3F2, numéro de page en bas à droite, **diapositive de contact** en fin. Polices du gabarit : titres **Abel**, texte **Aptos Narrow** (à défaut sur le poste, PowerPoint les remplace ; installer ces polices pour un rendu identique). Les images sont dans `public/report/` (chargées à la demande par `reports/reportAssets.js` ; une image absente est simplement omise).
- **Rapport CODIR (PDF)** : même gabarit (bandeau, page de garde, tableau, page de contact finale) ; police Roboto conservée. La page de contact suit la case « Page de garde ». Coordonnées : Gabriel VINCENT (signature), adresse 43 avenue de Boisbaudran.
- Fichiers : SharedUI.js, TableView.js, CalendarView.js, GanttView.js, WorkshopScreen.js, pjMeta.js, App.js, CdpReport.js, CodirReport.js, reports/cdpPptx.js, reports/reportAssets.js, public/report/*, releaseNotes.js.

## v146.14 — Jalons par machine, causes de retard créables, rapports dans la fiche projet

- **Cash in : jalon par jalon** — pour un PJ du Cash in réparti sur plusieurs PJ de l'ordo (contrat général + machines), la fenêtre « Liaisons » (bouton Modifier) affiche un bloc **Jalon par jalon** : on coche les PJ concernés par chaque jalon. Tout coché = jalon **global** (suit la liaison du PJ du Cash in) ; sinon il est **réservé** aux PJ cochés (montant ÷ nombre de PJ cochés). Stockage : mêmes documents `cashinLinks` / `cashinShared`, clés `"row:<id du jalon>"` — aucune règle Firestore à changer. Sans jalon réservé, le calcul est celui d'avant (total ÷ n). Tests : `cashinRows.test.js`.
- **Retards** : dans la fiche projet (Manager), le sélecteur de cause propose **« ＋ Nouvelle cause… »** (écrit dans `delayTypes`, comme l'onglet Retards).
- **Major components** : la 3e colonne s'appelle **Réceptionné** (pièce reçue à ENOGIA ou installée).
- **Écran atelier** : légende des couleurs en bas des pages « semaine » et « 4 semaines » ; calendrier : l'étape est écrite en toutes lettres (« Arrivée PJ… ») ; chiffres clés : barres et colonnes mensuelles **colorées par gamme** (+ légende).
- **Bouton Manager** → ouvre toujours Manager › KPI › Synthèse.
- **Rapports** : boutons « Rapport chef de projet » et « Rapport CODIR » déplacés dans l'**en-tête de la fiche projet** (plus dans la barre du Manager) ; le CODIR n'apparaît que pour le super admin ; le rapport s'ouvre pré-réglé sur ce PJ (CODIR) / son chef de projet (PowerPoint).
- **PowerPoint chef de projet** : polices **Abel** (titres) et **Roboto** (texte) ; textes secondaires plus foncés. **CODIR** : roadmap sans texte superposé quand le T0 est ancien ; mêmes gris plus foncés.
- Fichiers : App.js, ManagerFiche.js, ManagerPanel.js, CashLinks.js, cashinLink.js, cashinData.js, pjProgress.js, WorkshopScreen.js, CdpReport.js, CodirReport.js, reports/cdpPptx.js, releaseNotes.js.

## v146.15 — Téléphone / tablette, étapes Montage Méca / Élec, jalons communs, tri par date

- **Responsive** : feuille `styles.css` (classes `enogia-nav`, `enogia-bar`, `enogia-main`…). ≤ 900 px : marges réduites ; ≤ 700 px : le rail d'icônes devient une **barre d'onglets fixe en bas**, l'en-tête se compacte, la synthèse et les fiches s'empilent, le panneau de détail de la Liste s'ouvre sous le tableau (défilement automatique). `index.html` : `viewport-fit=cover`, lien `manifest.json`, balises « application web » iOS/Android ; `manifest.json` : `lang`, `scope`, `purpose`. Installation : Android (Chrome) « Installer l'application », iPhone (Safari) « Sur l'écran d'accueil ». Pas de service worker (pas de mode hors ligne).
- **Application iOS / Android (App Store / Play Store)** : non incluse. Possible plus tard en enveloppant le site avec Capacitor ; coûts : Apple Developer ≈ 99 $/an, Google Play ≈ 25 $ (une fois).
- **Étapes** : « Montage Méca » (lubrification, refroidissement, test de pression, tirage au vide, remplissage*) ; « Montage Élec » (tirage de câbles, **pose de l'armoire**, câblage) ; Tests : essais de la machine + **FAT** ; note * sous la frise. Les identifiants d'état ne changent pas.
- **Tri des dates (Liste)** : « Prochaine date d'abord (à venir) » = dates à venir par ordre croissant, puis dates passées (la plus récente d'abord), puis sans date ; « Date la plus tardive d'abord » ; « Date la plus ancienne d'abord ». Les menus de filtre s'affichent dans `document.body` (ils n'étaient plus recouverts par l'en-tête de la colonne voisine).
- **Causes de retard** : « ＋ Nouvelle cause » aussi dans l'onglet Retards (Manager) et dans l'onglet Retards de la fiche du planning (`NewDelayType`, SharedUI.js).
- **Cash in — jalons communs** : dans « Jalon par jalon », deux modes par jalon : **Réparti** (÷ nombre de PJ liés, comme avant) ou **Commun** (machines cochées ; montant complet sur chacune, jamais divisé, marqué « commun à N machines — ne pas additionner » dans la fiche, le CODIR et le PowerPoint). Les liaisons `row:<id>` déjà enregistrées en v146.14 sont lues comme « Commun » (plus de division).
- **Manager** : le bouton de l'en-tête ouvre toujours Manager › Fiche projet. **Rapports** : boutons « Rapport chef de projet » / « Rapport CODIR » dans une barre au-dessus de la fiche synthèse.
- **Écran atelier** : calendrier « Arrivées, tests, départs » — plus de limite à 4 étapes par jour ; hauteur de ligne proportionnelle au jour le plus chargé, texte à la ligne.
- **PowerPoint CDP** : synthèse avec colonnes Pays et Montant + montant cumulé ; page de garde avec montant cumulé. **CODIR** : roadmap (étiquettes de trimestre, T0 ancien, bords) sans chevauchement ; colonne « Réceptionné » entière.
- Fichiers : App.js, styles.css, public/index.html, public/manifest.json, prodStages.js, pjMeta.js, TableView.js, SharedUI.js, ManagerFiche.js, ManagerParts.js, ProjectModal.js, GanttView.js, DashboardSummary.js, ThemePicker.js, CashLinks.js, cashinLink.js, WorkshopScreen.js, CdpReport.js, CodirReport.js, reports/cdpPptx.js, releaseNotes.js.

## v146.16 — Catalogue des nouveautés : choisir ce qu'on annonce à la production

- **Où** : Manager › Réglages › **Nouveautés** (super admin), bloc « Nouveautés à annoncer » au-dessus de l'éditeur existant. Il liste **toutes les nouveautés depuis la V146.5** (`src/releaseCatalog.js`, à compléter à chaque version : `[titre, phrase, "admin"?]`), regroupées par version, avec « Toutes / Aucune » par version, « Masquer les lignes admin », Aperçu, **Copier le texte** et **Enregistrer la sélection** (mémorisée dans `overrides.releaseSelection` du site courant).
- **Depuis le site bêta** : « Publier vers la production » (avec une confirmation) écrit le pop-up dans le document de la **production** (`planning/overrides`, champ `releaseNotes`, sans préfixe `beta_`). Chaque personne le voit une fois à sa prochaine connexion sur le site de production. Sur la production, le bouton s'appelle « Publier et réafficher à tous ».
- **Règles Firestore** : la bêta écrit dans `planning/overrides` (production). Cette écriture doit être permise à votre compte, comme l'est déjà l'écriture des réglages depuis la production. Si elle est refusée, le message « écriture refusée par les règles Firestore » s'affiche et rien n'est publié.
- **Préparer sans afficher** : « Préparer pour la production (sans pop-up) » écrit le pop-up sur la production avec `off: true` (et la sélection dans `releaseSelection`). Personne ne le voit, et il masque déjà les notes du code : on peut donc déployer la production sans aucun pop-up. Pour l'activer plus tard **depuis la production** : Manager › Réglages › Nouveautés › éditeur « Pop-up Nouveautés à la connexion » → cocher « Afficher ce pop-up aux utilisateurs » → « Publier et réafficher à tous » (ou « Enregistrer »). Ordre conseillé : préparer depuis la bêta **avant** de déployer la production. « Enregistrer la sélection » seul ne fait que mémoriser les coches sur le site courant : rien n'est écrit sur la production.
- **Priorité sur le code** : la publication porte `replaceCode: true` → les notes de `src/releaseNotes.js` datées du même jour ou avant ne sont plus affichées (on n'annonce que ce qui a été coché). Une publication préparée ou désactivée (`off`) masque aussi ces notes, sans rien afficher.
- Fichiers : releaseCatalog.js (nouveau), releaseCatalog.test.js (nouveau), components/ReleaseNotes.js, components/ManagerPanel.js, App.js, releaseNotes.js.

## v146.17 — Écran atelier : jours de production et machines à fabriquer

- **Écran atelier / jours de production** : la page « Cette semaine » ignorait le calendrier de production (elle recevait une liste vide). Elle reçoit maintenant `productionExclusions` (jours désactivés par PJ, Manager › Production) et `closurePeriods` (fermetures, Manager › Vacances) : ces jours ne montrent plus de « Production ». Les pages « 4 semaines » restent hebdomadaires.
- **Écran atelier / dernière page** : « machines à fabriquer » ne compte que les machines dont l'état est Montage Méca, Montage Élec, Tests ou Packaging (`isInProduction`) ; plus les machines non commandées, en attente, stockées ou expédiées.
- Fichiers : App.js, components/WorkshopScreen.js, workshopScreen.test.js (nouveau), releaseNotes.js, releaseCatalog.js, releaseCatalog.test.js.

## v146.18 — Saisie multi-projets, états personnalisés, corrections

- **Pop-up « nouveautés » qui revenait** : (1) dès qu'une publication « catalogue » existe (Réglages › Nouveautés), les notes du code ne s'affichent plus du tout (avant, une note de code plus récente que la publication réapparaissait) ; (2) la date de la dernière nouveauté vue est mémorisée avec son identifiant : si l'identifiant disparaît (publication remplacée), seules les nouveautés plus récentes s'affichent. La mémorisation reste par navigateur et par site (la bêta et la prod ont chacune la leur).
- **Erreur « Unsupported field value: undefined (planning/delays) »** : le retard d'un seul PJ écrivait `groupPjs: undefined`. Corrigé (`null`) et Firestore est initialisé avec `ignoreUndefinedProperties` (firebase.js) pour toutes les écritures. Au passage : `addCommentMulti` avait un `undefined` du même genre.
- **Écran atelier** : un jour « Désactivé » (Manager › Production) ou une fermeture n'affiche plus rien pour la machine, ni dans « Cette semaine » ni dans le calendrier arrivées / tests / départs.
- **Expédiées masquées** : l'état « Expédiée » est décoché de base dans le filtre État (comme « Slot libre »).
- **Import MS Project** : plus de champ ni d'affichage de l'indice ; l'en-tête affiche « Dernier import » avec date et heure. Les anciennes entrées gardent leur indice en base (non affiché).
- **Major components** : cocher « Réceptionné » (ligne ou colonne) coche aussi Design et PO.
- **Saisie sur plusieurs projets** : bouton « ＋ Sur plusieurs projets… » au-dessus de la fiche (`MultiApply.js`) : action (échéance obligatoire), plan de mitigation, commentaire (privé possible), statut global (un « à risque » exige un commentaire, et pour le Planning un plan de mitigation). Une seule écriture Firestore (`savePjMetaMulti`). Les lignes d'un même envoi portent `groupId` / `groupPjs` : badge « × N PJ » ; clôturer ou rouvrir l'une propose de l'appliquer aux autres.
- **États personnalisés** : Manager › Réglages › États (super admin). Enregistrés dans `planning/overrides.customEtats` (`[{id,label,color}]`) ; couleurs claire / sombre calculées avec un texte toujours lisible (≥ 4,5:1). Un état utilisé par un PJ ne peut pas être supprimé ; un état inconnu retombe sur « À définir ».
- Fichiers : App.js, firebase.js, pjMeta.js, SharedUI.js, components/{MultiApply,ManagerFiche,ManagerPanel,ReleaseNotes,WorkshopScreen,ChangesView,ChangesNotice,ImportHistory}.js, reports/cdpPptx.js, releaseNotes.js, releaseCatalog.js + tests.

## v146.19 — Actions / mitigations structurées, retards en lot, création d'état depuis la liste

- **Actions de la semaine** : trois zones (action, état, date) ; état ∈ À faire / En cours / Bloqué / Terminé (`status`). `done` / `doneAt` restent la référence « ouvert / clôturé » des rapports : passer à Terminé clôture, repasser à un autre état rouvre (`statusPatch` dans `pjProgress.js`).
- **Plan de mitigation** : champs `risk` (risque), `measure` (ce qu'on fait pour l'éviter), état, date (obligatoire). `text` = « risque → mesure » (`mitText`) pour que les anciens affichages et rapports continuent de fonctionner ; une ancienne mitigation sans `risk` s'affiche comme risque. Le feu rouge Planning (RedGateDialog) demande les mêmes champs.
- **Saisie multi-projets** : formulaires alignés (action / risque + mesure / état / date), nouvel onglet **Retard** (cause de `delayTypes`, jours, précision → `addDelayAllocationMulti`).
- **États** : l'onglet Réglages › États disparaît. Dans Suivi › Statut & état, la liste déroulante se termine par « ＋ Créer / gérer les états… » (super admin) qui ouvre `EtatsDialog.js` : états existants avec couleurs, états créés (renommer, recolorer, supprimer si inutilisés) et formulaire de création.
- **Pop-up « Nouveautés »** : il s'ouvrait puis se fermait à l'actualisation (beta) car les notes du code s'affichaient avant l'arrivée des réglages Firestore. Le pop-up (et l'avis de modifications) attend maintenant le premier snapshot serveur de `overrides` (`overridesLoaded`).
- Fichiers : App.js, pjProgress.js, components/{ManagerFiche,ManagerPanel,ManagerParts,MultiApply,Feux,EtatsDialog}.js, releaseNotes.js, releaseCatalog.js, tests (multiApply, releaseCatalog).

## v146.20 — Version téléphone plus claire

- Constat sur un viewport iPhone (402 × 874) : en-tête sur 4 lignes (~¼ d'écran), 4 camemberts avant la liste, message « colonnes masquées… volet de droite » et carte « Aucun PJ sélectionné » inutiles, colonne des noms du Gantt / Calendrier qui écrasait la frise.
- Corrections (téléphone ≤ 700 px uniquement ; le bureau ne change pas) : en-tête compact (classes `enogia-bar-right`, `enogia-bar-meta`, `enogia-user-name`, `enogia-import-label`, `enogia-hide-phone` dans `styles.css`) ; « Vue d'ensemble » repliée par défaut si l'utilisateur n'a jamais choisi ; Liste : pas de message de colonnes masquées, Export en icône, volet de droite visible seulement quand un PJ est sélectionné ; Gantt (124 px) et Calendrier (112 px) : colonne des noms étroite, gamme masquée dans le libellé.
- Nouveau `src/useIsPhone.js` (`isPhone()`, `useIsPhone()`).
- Fichiers : App.js, styles.css, pjMeta.js, useIsPhone.js, components/{SharedUI,DashboardSummary,TableView,GanttView,CalendarView}.js, releaseNotes.js, releaseCatalog.js, releaseCatalog.test.js.

## v146.21 — Import réservé aux admins, en-tête de la Liste

- Le bouton « Importer un planning MS Project » (en-tête) n'est rendu que si `pinOk` (adresse listée dans « Accès Manager » ou super admin). Les autres comptes voient « Le planning sera visible dès qu'un administrateur l'aura importé » si la base est vide. Protection d'interface : les règles Firestore doivent aussi refuser l'écriture de `planning/current` aux autres comptes.
- Liste : un filet sombre apparaissait entre deux en-têtes (arrondis de largeur des colonnes) ; chaque en-tête reçoit une ombre de 1 px à sa couleur qui le recouvre (`thBase`, TableView.js).
- Fichiers : App.js, components/TableView.js, releaseNotes.js, releaseCatalog.js, releaseCatalog.test.js.

## v146.22 — Manager › Turbines (pool 100LT / 20LT)

- **Onglet** « Turbines » (admins et super admin) : `components/TurbinesTab.js`, logique pure et testée dans `turbines.js` / `turbines.test.js`.
- **Données** : un seul document Firestore `planning/turbines` (beta : `planning/beta_turbines`, ajouté à `BETA_DOCS`) : `{ turbines:[{id,type,ref,mad,target,wheel:{name,ok},injector:{name,ok},note}], wheelNames:[], injectorNames:[], importedAt, importedBy, importFile, updatedAt, updatedBy }`. **Vérifier les règles Firestore** : l'écriture de ce document doit être autorisée aux comptes Manager.
- **Modèle** : la turbine est l'objet attribué (`target` = null/libre, `{kind:"PJ",ref}` ou `{kind:"SAV",ref:texte}`). La roue et l'injecteur portent un nom pris dans une liste ; la case cochée réserve l'élément pour CETTE turbine (un nom coché ne peut servir qu'une fois), décochée il est libre. Repasser une turbine en « Libre » décoche aussi sa roue et son injecteur.
- **Alertes** (PJ attribué) : MàD après le début des tests ; roue non cochée alors que les tests sont dans ≤ 14 jours ; injecteur non coché alors que le départ est dans ≤ 14 jours.
- **Stock virtuel** : 12 semaines à partir de la semaine courante ; par type : arrivent / libres (cumul, MàD ≤ fin de semaine, non attribuées) / attribuées (cumul).
- **Import Excel (proposition)** : une ligne = une turbine ; colonnes reconnues par leur titre : Type (100, 100LT, 100 kW, 20…), Date MàD (date, n° de série Excel, jj/mm/aaaa, ou semaine « S46 », « 2026-S46 »), Réf. (facultatif), Quantité (facultatif, duplique la ligne). Sans titres : ordre type, date, réf., quantité. « Modèle Excel » télécharge un exemple. À l'import : les turbines **libres** sont remplacées par celles du fichier ; les turbines **attribuées** sont conservées (leur date est mise à jour si la réf. correspond). Sans réf., ne mettre dans le fichier que les turbines pas encore attribuées pour éviter les doublons.
- Droits : tout admin attribue, ré-attribue et ajoute ; seul le super admin supprime une turbine ou retire un nom des listes.
- Fichiers : App.js, components/{ManagerPanel,TurbinesTab}.js, turbines.js, turbines.test.js, releaseNotes.js, releaseCatalog.js, releaseCatalog.test.js.

## v146.23 — Certifications, prix et pénalités par fiche, projets SAV (turbines)

- **Fiche synthèse** (Manager › Fiche projet) : nouveau cadre « Certification, prix & pénalités » (`components/FicheContrat.js`). Chaque fiche (PJ461-1, -2, -3…) porte ses propres valeurs ; les fiches d'un même PJ sont repérées par ce qui précède le premier « - » (`pjBase`, `siblingsOf` dans `penalties.js`).
- **Certifications** : catalogue global `certifCatalog:[{id,name,color}]` dans `planning/overrides` (même mécanisme que les états personnalisés) ; par fiche `meta.certifs:[id]`. La liste déroulante propose « ＋ Créer / gérer les certifications… » (renommer, recolorer, supprimer si inutilisée). Les pastilles sont reprises dans l'en-tête de la fiche.
- **Prix** : `meta.prixFiche` (distinct du « Montant global » du bloc Contrat, repris par défaut si le prix est vide). Dates : `contratLivr`, `livrPrevue`, `contratMES`, `mesPrevue`.
- **Pénalités** : `meta.penalite = {ref:"mad"|"livr"|"mes", ratePct, graceWeeks, grace:"deduct"|"all", unit:"started"|"full", capType:"pct"|"eur", cap}`. Calcul pur et testé (`penalties.js`, `penalties.test.js`) : retard = prévision − date contractuelle (MaD ORC : fin projetée du planning ; livraison / MES : date prévue saisie, à défaut aujourd'hui si l'échéance est passée) ; semaines facturables après franchise ; montant = semaines × taux × prix, plafonné. Recalcul à chaque changement de date. Hypothèses à confirmer : franchise « déduite » par défaut, semaine entamée comptée.
- **Multi-fiches** : tableau « toutes fiches » avec total du PJ ; boutons « Copier sur les autres fiches du PJ » (certifications, conditions de pénalité).
- **Turbines** : `savProjects:[nom]` dans `planning/turbines` ; liste « Projets SAV », création à la volée (« ＋ Nouveau projet SAV… ») ; l'ancienne saisie libre reste lisible (« hors liste », bouton « ＋ liste »).
- Fichiers : App.js, penalties.js(+test), components/{FicheContrat,ManagerFiche,ManagerPanel,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v146.24 — Turbines en glisser-déposer, certification à part, pénalités simplifiées

- **Tableau d'attribution** (`components/TurbineBoard.js`) en tête de Manager › Turbines : zones Stock (MàD passée) et Stock virtuel (MàD à venir) — les deux sont dérivées de la date, y déposer une turbine la remet simplement « libre » —, une carte par PJ et par projet SAV. Glisser-déposer HTML5 (souris ; sur tablette / téléphone, le détail en tableau reste disponible, replié par défaut).
- **Gamme → turbines** (`turbinesNeeded`, `turbines.js`) : 100 / 100 (LT, MT) = 1 × 100 kW ; 180 = 2 × 100 kW ; 20 = 1 × 20 kW ; 40 = 2 × 20 kW ; autres gammes (10, conteneur…) : pas de turbine attendue. Les types de données restent `100LT` / `20LT` (affichés « 100 kW » / « 20 kW »).
- **Roue / injecteur** : glissés sur la turbine (`placeElement` : un nom ne sert qu'à une turbine, la pose met `ok:true`) ; remettre la turbine en stock les libère. Contrôle `pjCheck` : erreur rouge si, dans les 7 jours, il manque une turbine ou la roue (échéance = début des tests) ou l'injecteur (échéance = départ) ; avertissement orange jusqu'à 21 jours. Hypothèse à confirmer : « semaine qui arrive » = 7 jours.
- **Fiche synthèse** : cadre « Certification » seul, cadre « Prix & pénalités » séparé. Dates MES supprimées ; « À partir de » = MaD ORC ou Livraison ; période de grâce en semaines (déduite) ; semaine entamée = semaine entière (plus de choix de franchise / d'unité).
- Fichiers : App.js, penalties.js(+test), turbines.js(+test), components/{TurbineBoard,TurbinesTab,FicheContrat,ManagerFiche}.js, releaseNotes.js, releaseCatalog.js(+test).

## v146.25 — Turbines : cartes lisibles, MàD en direct, export / import, communication

- **Cartes** : couleur de gamme (`GAMME_COLORS`), état (Badge), dates Tests / Départ en pastilles (rouge ≤ 7 j, orange ≤ 21 j), roue et injecteur avec leur échéance, état global (« ✓ Complet », « ⚠ n à traiter »). Les PJ expédiés (`etat === "SHIPPED"`) ou marqués « Turbines installées » (`planning/turbines.installedPj`) sortent de la liste (rubrique repliée « Expédiés / installés », bouton « Réafficher »). Texte d'alerte corrigé (« tests tests commencés »).
- **MàD en direct** : champ date sur chaque turbine ; `withMad` garde `madSrc` (date d'origine du dernier import / export).
- **Export / import** (`exportRows`, `mergeImport`, `stampExport`) : l'export contient Réf., Type, MàD, Semaine, Attribué à, Roue, Injecteur et l'Id technique ; le ré-import retrouve les lignes par Id puis Réf., ne met à jour que type et date, fusion à trois (fichier inchangé → correction locale conservée ; fichier modifié → il gagne, signalé), ne supprime rien (option « retirer les libres absentes »). Références automatiques `T100-001` / `T20-001`.
- **Pré-remplir depuis le planning** (`planningNeeds`) : une turbine libre par besoin non couvert, daté de l'arrivée de l'ORC (`origin` = PJ). « ＋ Turbines » accepte une quantité.
- **À communiquer** (`pendingShare`, `markShared`, `shareMessage`) : chaque turbine garde `shared` = dernière attribution / roue / injecteur transmis ; le bandeau liste les écarts, propose un message à copier et « C'est communiqué ».
- Fichiers : App.js, turbines.js(+test), components/{TurbineBoard,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v146.26 — Turbines : stock en colonnes, SAV par fenêtre, import du fichier du responsable

- **Stock** : « Stock réel » (MàD ≤ aujourd'hui, vert) et « Stock virtuel » (MàD future, violet, bordure pointillée) côte à côte, grilles multi-colonnes (hauteur max, défilement interne). Retard = `lateDays` (MàD après l'échéance du fichier).
- **Roues / injecteurs** : champ d'ajout dans chaque zone ; sur la turbine, liste déroulante des noms libres en plus du glisser-déposer ; retrait des noms inutilisés réservé au super admin.
- **SAV** : fenêtre « Nouveau projet SAV » (n° du PJ → `savName` = SAVxxx, turbine demandée 1×/2× 100 ou 20 kW, date de besoin facultative) ; métadonnées dans `planning/turbines.savMeta`. Suppression du cadre : super admin uniquement (turbines rendues au stock).
- **Import** : détection automatique du fichier « Livraisons_Turbines_ORC » (feuille large `Dates_livraison_turbines` ou feuilles `IMPORT_Sxx`) via `parseBossRows` ; choix de la feuille dans l'aperçu ; type déduit du modèle, sinon de la turbine existante, sinon de la gamme du PJ ; les cadres SAV rencontrés sont créés. Les attributions / roues / injecteurs existants ne sont jamais modifiés.
- Fichiers : App.js, turbines.js(+test), components/{TurbineBoard,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v146.27 — Turbines : règles d'arrivée, « Complet », éléments seuls, stock du fichier

- **Échéances** (`dueDates`) : turbine MàD ≤ arrivée du PJ (`arrivee`, ou date de besoin d'un SAV), roue connue ≤ arrivée − 7 j, injecteur disponible le jour de l'arrivée ; sans date d'arrivée, repli sur tests (turbine, roue) et départ (injecteur). Erreur ≤ 7 j, alerte ≤ 21 j.
- **« Complet »** (`pjCheck().complete`) : toutes les turbines attendues ET chacune avec roue + injecteur, sans alerte ; sinon « À compléter : … » liste le manque (`missing`).
- **Éléments seuls** : `planning/turbines.looseEls = [{kind, name, target:{kind,ref}}]` ; déposés sur une carte, ils vont sur la 1re turbine à laquelle il manque l'élément, sinon restent « seuls » (comptés dans `pjCheck`), puis sont absorbés par une turbine qui arrive (`absorbLoose`). Un nom ne sert qu'une fois (turbine ou seul).
- **Import du Google Sheet** : feuille `Dates_livraison_turbines` préférée ; les nouvelles turbines arrivent **libres** (option « rattacher au PJ du fichier ») : MàD ≤ aujourd'hui = stock réel, sinon stock virtuel ; lignes ignorées si projet expédié / installé, ou ancienne livraison dont le PJ n'est plus au planning ; option « retirer les turbines libres absentes » cochée par défaut pour ce format.
- Fichiers : App.js, turbines.js(+test), components/{TurbineBoard,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v146.28 — Fiche de synthèse par zones, turbines repliables, export au format du responsable

- **Fiche de synthèse** (`ManagerFiche.js`) : plus de colonnes ; quatre cadres pleine largeur empilés — Pilotage, Planning, **Finance** (prix de la fiche d'init. avec objectif de marge, livraison contractuelle, pénalités, composants, paiements) et **Suivi** (actions, mitigation, retards, fil de commentaires, en sections).
- **Certification** : plus de cadre ; `CertifTag` (FicheContrat.js) affiche les puces et un sélecteur « ＋ » à côté du N° de série dans l'en-tête (copie vers les autres fiches du PJ et gestion du catalogue dans le menu).
- **Turbines** : cartes PJ repliées (en-tête seul : nom, gamme, n/N, arrivée, statut) ; ouvertes par défaut si l'arrivée (à défaut les tests) tombe dans le mois en cours ; clic sur l'en-tête, « Tout ouvrir / Tout replier » ; PJ 2/3 (colonnes type « maçonnerie ») et SAV 1/3 côte à côte (empilés sur écran étroit). Le glisser-déposer reste actif sur une carte repliée.
- **Export** (`exportRows(turbines, today)`) : même présentation que le fichier du responsable — Projet | Modèle | N° Série | Échéance | Livraison Sxx (= MàD saisie ici) | Status (Livré / OK / En retard / Critique > 10 j) | Retard (j) — plus Ancienne date, Date modifiée ?, Attribué à, Roue, Injecteur, Id technique. Le ré-import (feuille « Projet / Livraison ») retrouve les lignes par Id, sans toucher aux attributions ; le modèle d'origine (« 100kW MT ») est conservé (`model`).
- Fichiers : App.js, turbines.js(+test), components/{ManagerFiche,FicheContrat,TurbineBoard,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v147 — Fiche de synthèse en colonnes, stock turbines = appros réels

- **Fiche de synthèse** : dans chaque zone, 3 ou 4 colonnes verticales (`Cols` / `Col`, grille auto-fit 300 px, empilées sur écran étroit) — Pilotage : synthèse + commentaire général | statut global | indicateurs ; Planning : jalons | contrat & roadmap | dernier import ; Finance : prix de la fiche d'init. + pénalités | composants | paiements ; Suivi : actions | mitigation | retards | fil de commentaires.
- **En-tête** : première ligne centrée (PJ, gamme, S/N) ; « Certification machine : [liste déroulante] » sur la ligne de l'état / du pays (menu : Aucune, certifications du catalogue, copier sur les autres fiches, créer / gérer).
- **Stock virtuel** : uniquement les appros connus (fichier du responsable, saisie) ; horizon d'affichage 12 semaines (bouton pour tout voir) ; les turbines « estimées d'après le planning » (`origin`, bouton « Estimer les besoins depuis le planning ») ne comptent ni dans le stock ni dans le tableau par semaine : zone repliée à part, suppression en bloc réservée au super admin.
- **SAV** : `savName("PJ411-1") = "SAV411-1"`.
- Fichiers : App.js, turbines.js(+test), components/{ManagerFiche,FicheContrat,TurbineBoard,TurbinesTab}.js, releaseNotes.js, releaseCatalog.js(+test).

## v148 — Stock « À venir », certification en couleur, CODIR avec pénalités

- **Stock « À venir »** (ex-« virtuel ») : plus d'horizon de 12 semaines — toutes les turbines du fichier du responsable (montage, livraisons jusqu'en mars) sont affichées, une ligne = une turbine ; MàD passée = stock réel. Les estimations du planning (`origin`) restent hors stock. Le tableau « Stock à venir par semaine » s'étend jusqu'à la dernière MàD connue (12 semaines minimum, 52 maximum).
- **Certification machine** : `CertifTag` devient un bouton-pastille à la couleur de la certification (pointillé « Choisir… » si aucune) ouvrant une liste de pastilles colorées (Aucune, catalogue, copier sur les autres fiches, créer / gérer) ; fermeture au clic extérieur / Échap.
- **Rapport CODIR** : `pjInfo` calcule `base` (`ficheBase`) et `pen` (`penaltyCalc` → `penView`) ; page PJ : bandeau Contrat avec « Fiche d'init. (objectif de marge inclus) » et « Pénalités » (montant, jours de retard, à ce jour / prévision, « à compléter » si incomplètes) ; synthèse : colonnes « Fiche init. » et « Pénalités » + total des pénalités ; roadmap légèrement resserrée pour que la page PJ reste sur une seule feuille.
- Fichiers : App.js, turbines.js, components/{TurbineBoard,TurbinesTab,FicheContrat,CodirReport}.js, releaseNotes.js, releaseCatalog.js(+test).

## v149 — @mentions, pénalités activées par le client, fiche complète dans le rapport CdP

- **@mentions** (`mentions.js`, +test) : dans le fil de commentaires, des puces « @ Prénom Nom » (managers déclarés, nom tiré de l'email) ajoutent `@Prénom Nom` au texte ; le commentaire garde `mentions: [email]` et `resolved: [{email, at}]`. La personne taguée voit un badge « @ n » dans la liste des PJ, le filtre « @ Pour moi (n à traiter) », et « Marquer traité ✓ » / « Rouvrir » (`resolveComment` dans App.js). Pas de notification par email (pas de serveur) : le suivi se fait dans l'appli.
- **Pénalités** : `penalite.actif` (case « Pénalités activées par le client », vrai par défaut pour les fiches existantes) ; `penaltyCalc` renvoie `status: "inactive"` (aucun montant) quand décochée ; plafond + unité fusionnés dans un champ (`CapInput`), grille 2 × 2 ; CODIR : « non activées ».
- **Rapport chef de projet** : nouvelle diapositive 3 par PJ (`pjSlideFin`) — prix de la fiche d'init. (objectif de marge inclus), montant du contrat, livraison contractuelle / prévue, conditions et résultats des pénalités, certification machine (pastilles colorées), tableau des fiches du PJ ; la certification est aussi rappelée sous le titre.
- Fichiers : App.js, mentions.js(+test), penalties.js(+test), reports/cdpPptx.js, components/{ManagerFiche,ManagerPanel,FicheContrat,CdpReport,CodirReport}.js, releaseNotes.js, releaseCatalog.js(+test).

## v150 — Liste des composants, livraison contractuelle, Tf final

- **Pénalités** : bloc compact (grille 2 × 2, plafond avec son montant dans le libellé, résultats sur une ligne) ; case « Pénalités activées par le client » en rouge quand cochée.
- **Major components** : liste générale gérée par les administrateurs (`composantCatalog` dans planning/overrides ; `setDefaultComposants` dans pjProgress.js) — dialogue `CompCatalog.js` (ajouter, renommer, monter / descendre, retirer, « Ajouter aux PJ en cours » qui complète les listes déjà démarrées sans rien retirer) ; boutons « ＋ » dans chaque fiche pour les composants de la liste absents. Les PJ sans liste propre partent de la liste générale.
- **Dates** : `contratLivr` / `livrPrevue` quittent Finance et vont dans Planning › Contrat & roadmap à côté de la MaD ORC (hors transport / transport inclus).
- **Tf final** : pour un PJ expédié, « Fin projetée » devient « Tf final » (fiche, frise, CODIR, rapport chef de projet).
- **CODIR** : plus de doublons (montant du contrat, % payé) ; « fiche d'init. » et « objectif de marge » supprimés partout (le champ prix de la fiche reste, simplement nommé « Prix de la fiche », base des pénalités).
- Fichiers : App.js, pjProgress.js(+test), components/{CompCatalog,FicheContrat,ManagerFiche,ManagerPanel,CodirReport,CdpReport}.js, reports/cdpPptx.js, releaseNotes.js, releaseCatalog.js(+test).

## v151 — Édition de l'état et de la présence client/NOBO dans la Liste, privés masqués

- **Liste (TableView)** : pour les administrateurs (`pinOk`), la colonne État devient un sélecteur compact (`EtatSelect compact`, exporté de ManagerParts.js) et la pastille de présence ouvre un éditeur flottant (`PresenceCell` → `PresenceEditor`, nouveau, réutilisé aussi par Manager › Statut). Enregistrement via `setEtatFor` / `setClientPresenceFor` (App.js) ; les clics ne déclenchent pas l'ouverture du PJ. Les non-admins gardent l'affichage en lecture seule.
- **Commentaires privés** : masqués par défaut à l'ouverture d'un PJ (ManagerFiche et ProjectComments) ; bouton « Afficher les privés (n) » / « Masquer les privés » ; réinitialisé à chaque changement de PJ. Le filtre « @ Pour moi » inclut toujours les messages qui citent l'utilisateur.
- Fichiers : App.js, components/{TableView,ManagerParts,ManagerFiche,ProjectModal}.js, releaseNotes.js, releaseCatalog.js(+test).

## v152 — Taguer (@) partout, cloche de notifications

- **Tags** : `MentionPicker` (components/MentionPicker.js) est utilisé dans la fiche Manager, `ProjectComments` (fenêtre projet de la Liste / Gantt) et `CommentsView` ; les personnes taguables viennent de `MentionCtx` (mentionContext.js, fourni par App : managers déclarés + soi-même). `addCommentMulti` accepte aussi `mentions`.
- **Cloche** (`MentionBell`, en-tête, managers) : demandes ouvertes où l'on est cité (`openMentionsFor`), « Ouvrir la fiche » (App `managerJump` → ManagerPanel `jumpFiche`) et « ✓ Traité » (`resolveComment`).
- **E-mail** : pas de serveur d'envoi ; la case « Prévenir aussi par e-mail » ouvre un `mailto:` prérempli (`mailtoFor`) dans la messagerie de l'auteur. Une vraie notification automatique demanderait une fonction serveur (non incluse).
- Fichiers : App.js, mentions.js(+test), mentionContext.js, components/{MentionPicker,MentionBell,ManagerFiche,ManagerPanel,ProjectModal,CommentsView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v153 — Taguer « comme sur Gmail »

- **Saisie** : `MentionTextarea` (components/MentionPicker.js) remplace les zones de texte des commentaires (fiche Manager, fenêtre projet, page Commentaires) : on tape `@` + quelques lettres, suggestions (6 max, flèches / Entrée / Tab / clic, Échap ferme). La liste complète n'est plus affichée. Logique pure dans mentions.js (`mentionQueryAt`, `suggestMentions`, `insertMention`).
- **Qui peut être tagué** : tout compte déjà connecté au site. App écrit à chaque connexion `{ byEmail: { <email> : { email, name, at } } }` dans **`planning/knownUsers`** (document commun bêta / production, sans préfixe) et le lit en direct ; s'y ajoutent les managers déclarés et soi-même (`peopleOptions`). Les comptes ne sont proposés qu'après leur première connexion avec cette version.
- **Règles Firestore** : `planning/knownUsers` suit la règle générale `planning/{docId}` (lecture / écriture pour tout compte connecté). Si elle est refusée, la liste se limite aux managers déclarés (avertissement en console, rien de bloquant).
- **Cloche** : visible par tous les comptes ; sans accès Manager, « Ouvrir le PJ » mène à la Liste et les messages privés sont exclus.
- Fichiers : App.js, mentions.js(+test), components/{MentionPicker,MentionBell,ManagerFiche,ProjectModal,CommentsView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v154 — Onglet Tests (FAT), chef de projet prévenu, tags sans managers

- **Manager › Tests** (`components/TestsTab.js`, logique pure `testPlan.js` + tests) : trois sous-onglets — *Planning des tests* (une carte par PJ ayant une période de tests : testeurs affectés avec dates propres facultatives, alerte de chevauchement d'un même testeur sur deux PJ, éditeur de présence client / NOBO, cases des tests à réaliser), *Testeurs* (nom, e-mail facultatif, affectations), *Catalogue des tests* (FAT interne / client / NOBO, préchargé d'après OP022-DP001-A : 6 / 2 / 3 tests, modifiable, « Rétablir le modèle du fichier »). La partie interne est toujours active ; client et NOBO ne le sont que si la présence correspondante est définie (`activeSections`). Champ « Autre test » en texte libre par partie.
- **Données** : nouveau document **`planning/tests`** (`planning/beta_tests` en bêta, ajouté à la copie bêta) : `{ testers, catalog, plans }`, lu en direct par les administrateurs (`pinOk`). **Règles Firestore** : la règle générale `planning/{docId}` couvre ce document ; si vos règles listent les documents un par un, ajouter `tests` / `beta_tests`.
- **Chef de projet** : à chaque commentaire (`addComment`, `addCommentMulti`), son compte est ajouté d'office aux personnes citées (sauf s'il est l'auteur) → il le voit dans la cloche et peut le marquer « traité ». Le chef est rapproché d'un compte connecté ou manager déclaré par son nom (`chefAccount` : accents, casse et ordre prénom / nom ignorés, ou adresse prénom.nom@…). Sans compte connu, la saisie l'indique (« pas encore connecté »). Ne concerne que les commentaires écrits à partir de cette version.
- **Tags @** : les managers ne sont plus proposés d'office (`peopleOptions(knownUsers, [], …)`) ; seuls les comptes déjà connectés, et soi-même exclu des suggestions.
- Fichiers : App.js, mentions.js(+test), testPlan.js(+test), components/{TestsTab,MentionPicker,MentionBell,ManagerPanel,ManagerFiche,ProjectModal,CommentsView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v155 — Page Tests dans le rail de gauche, fiches par machine

- **Emplacement** : l'onglet « Tests » quitte Manager ; c'est une vue du rail de gauche (icône ✓, `view==="tests"`). Visible des administrateurs (`pinOk`, modification) et des **testeurs de la liste dont l'adresse est renseignée** (`testerOfEmail`, consultation seule : leurs affectations sont repérées « Mon test », filtre « Mes tests »). Le document `planning/tests` est donc lu par tous les comptes connectés (petit document) ; l'écriture est refusée côté interface aux non-admins.
- **Fiches par machine** (`TestsTab.js`) : filtres À venir / Sans testeur / Mes tests / Tous ; fiche dépliable au modèle de la checklist OP022-DP001-A (en-tête PJ, ORC, certification, FAT client, FAT NOBO ; puis ① qui teste : clic sur un nom pour affecter à toute la période, « Limiter à des dates » ; ② présence en lecture seule ; ③ tests par partie avec objectifs et **commentaire propre au PJ** (`plan.notes`), ligne « Autre »).
- **Planning des testeurs** : frise de 6 semaines (◀ ▶ par 4 semaines), une ligne par testeur (✎ pour modifier nom / e-mail ou retirer), ligne « À affecter » (périodes sans testeur), 2e ligne et ⚠ si un testeur est pris deux fois ; clic sur une barre = ouvre la fiche de la machine ; ajout d'un testeur en pied de page (comptes connectés suggérés).
- **Dates de venue client / NOBO** : plus modifiables depuis cette page (Liste uniquement).
- Fichiers : App.js, testPlan.js(+test), components/{TestsTab,ManagerPanel}.js, releaseNotes.js, releaseCatalog.js(+test).

## v156 — Tag @ par prénom (fenêtre Gmail), testeurs qui choisissent leurs tests

- **Tag @** (`MentionTextarea`, `mentions.js`) : la recherche ne porte que sur le **prénom** (accents et casse ignorés ; « Nom, Prénom » géré) et s'arrête au premier espace. Une fenêtre s'ouvre **sous le curseur** (position calculée dans la zone de texte) : avatar à initiale, nom avec le début du prénom en gras, adresse, liste défilante (5 lignes visibles), flèches / Entrée / Tab / clic, Échap pour fermer. Le texte inséré reste le nom complet (`@Prénom NOM`) pour éviter les homonymes.
- **Tests** : un testeur de la liste affecté à une machine peut cocher / décocher les tests, écrire les commentaires et la ligne « Autre » de **cette** machine (`commitTests`) ; affectations, testeurs et catalogue restent aux administrateurs. Contrôle côté interface (les règles Firestore générales de `planning/{docId}` s'appliquent comme pour les autres documents).
- Fichiers : mentions.js(+test), components/{MentionPicker,TestsTab}.js, releaseNotes.js, releaseCatalog.js(+test), App.js.

## v157 — Testeurs en consultation seule, message dans la fenêtre @

- **Tests** : retour en arrière sur la v156. Un testeur (même affecté à la machine) ne peut **ni cocher / décocher, ni commenter, ni remplir « Autre »** ; il consulte ses machines et les tests à réaliser (« Mon test », filtre « Mes tests »). Seuls les administrateurs (`pinOk`) modifient la page ; `commit` refuse l'écriture pour les autres. `commitTests` supprimé.
- **Tag @** : si la fenêtre ne trouve personne, elle l'explique (« Aucune autre personne ne s'est encore connectée… » ou « Aucun prénom ne commence par … »). Rappel : le registre `planning/knownUsers` est **commun à la préprod et à la prod** (non préfixé) et ne se remplit qu'à la connexion d'une personne sur une version ≥ v153 ; on ne se tague pas soi-même et les managers ne sont pas proposés tant qu'ils ne se sont pas connectés.
- Fichiers : components/{TestsTab,MentionPicker}.js, releaseNotes.js, releaseCatalog.js(+test), App.js.

## v158 — Menu Manager en rail latéral + palette Ctrl K

- **Rail** (`components/ManagerNav.js`, `ManagerRail`) : les onglets Manager passent dans une colonne à gauche, par famille — Pilotage (KPI, Suivi, Retards), Projets (Fiche projet, Point hebdo, Turbines), Admin (Cash in, Réglages ; super admin seulement). Les sous-onglets (KPI, Suivi, Réglages) se déplient en accordéon sous l'entrée active ; le bouton ‹ réduit le rail en icônes (état mémorisé dans `localStorage`, clé `enogia_manager_rail_min`). Sur téléphone, le rail redevient une barre horizontale et les sous-onglets restent en pastilles.
- **Fil d'Ariane** (`ManagerCrumb`) au-dessus du contenu : Manager › KPI › Dérives. La tuile « Planning initial » reste à droite.
- **Aller à…** (`ManagerPalette`) : Ctrl K (ou Cmd K), ou le bouton « Aller à… ». Recherche sur le début des mots (accents ignorés) dans les onglets et sous-onglets, et sur le n° / nom d'un PJ (ouvre sa fiche). Flèches, Entrée, Échap ; 3 derniers choix mémorisés (`enogia_manager_recent`). Les entrées Admin n'existent que pour le super admin.
- Contenu des onglets **inchangé** ; seule la navigation change (`ManagerPanel.js` : `navGroups`, plus de barre `TOP`). Fondu existant (`enogia-view-in`) conservé ; nouvelles animations `enogiaFadeIn` / `enogiaPop` dans `styles.css`. Pas de pastille sur « Retards » : l'onglet n'a pas de compteur de PJ en retard (le rail sait afficher un `badge` si on en ajoute un).
- Fichiers : components/{ManagerNav,ManagerPanel}.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), App.js.

## v159 — Menu principal libellé, Ctrl K global, fiche PJ en volet ou pop-up

- **Menu principal** (`App.js`, `<nav className="enogia-nav">`) : mêmes codes que le rail Manager. Entrées libellées par famille (Planning : Liste, Gantt, Calendrier ; Suivi : Modifications, Commentaires, Tests), page active en teinte, bouton ‹ pour réduire en icônes (`localStorage` `enogia_nav_min`). Dans l'espace Manager il passe automatiquement en icônes (un seul grand menu à l'écran). Téléphone : inchangé, barre d'icônes en bas (libellés masqués par `styles.css`).
- **Aller à… (Ctrl K / Cmd K)** sur toutes les pages hors Manager (celui-ci garde sa propre palette) : pages, Espace Manager (administrateurs) et recherche d'un PJ (ouvre sa fiche). Loupe dans l'en-tête. Récents : `enogia_nav_recent`. Même composant que le Manager (`ManagerPalette`, paramètre `storageKey`).
- **Fiche d'un PJ : volet ou pop-up** (`detailMode.js`, `localStorage` `enogia_detail_mode`, par poste) : « Volet à droite » = comportement précédent (volet fixe dans la Liste, tiroir dans Gantt / Calendrier) ; « Pop-up central » = fenêtre centrée sur fond flouté (Échap ou clic à l'extérieur pour fermer), dans toutes les vues ; la Liste prend alors toute la largeur. Bascule dans l'en-tête de la fiche (bouton Volet / Pop-up) et dans le panneau palette › « Fiche d'un PJ ».
- **Commentaires** : case « Prévenir aussi par e-mail » retirée (`MentionPicker`, `mailTagged` supprimé) ; les personnes taguées et le chef de projet sont prévenus par la cloche.
- **Icône Manager** : bouclier avec coche (`NavIcon "manager"`).
- Fichiers : App.js, detailMode.js, components/{ManagerNav,MentionPicker,ManagerFiche,CommentsView,ProjectModal,TableView,ThemePicker,SharedUI}.js, styles.css, releaseNotes.js, releaseCatalog.js(+test).

## v160 — Étiquette Client + NOBO, plus de source maps publiées

- **Fiche PJ** : dans la tuile « Tests », l'étiquette de présence passe en version courte (`tiny` : « C + N » quand client et NOBO sont présents) et ne peut plus déborder (`overflow:hidden`).
- **Sécurité du déploiement** : nouveau fichier `.env` à la racine avec `GENERATE_SOURCEMAP=false`. Avant, `npm run build` produisait `build/static/js/main.*.js.map`, publié sur GitHub Pages avec le site : ce fichier permet de relire le code d'origine (noms de fichiers, commentaires, structure) depuis les outils du navigateur. Après ce déploiement, ce fichier n'existe plus. À faire une fois : vérifier sur GitHub que le dépôt est **privé** (Settings › General › Danger zone › visibilité) et, côté Firebase, que les règles Firestore exigent une connexion.
- Fichiers : components/ProjectModal.js, .env, releaseNotes.js, releaseCatalog.js(+test), App.js.

## v161 — Palette « Ardoise » (proposition A)

- **Thème par défaut** (`theme.js`, id `marine`, renommé « Ardoise » ; les choix de thème déjà mémorisés restent valables) : fond gris froid `#F3F5F8` au lieu de la crème, cartes blanches, encre `#101828`, filets `#DDE2EA` ; sombre `#0E141F` / `#141C2B`. Couleur de marque et accent sarcelle inchangés. Les thèmes Forêt et Cuivre ne bougent pas.
- **États** (`pjMeta.js`, `ETAT_META`) : les cinq étapes de production suivent une rampe (Montage Méca `#3E4F86` → Montage Élec `#2F6F9E` → Tests `#1F8CA0` → Packaging `#2A9C8A` → Expédiée `#3C9A68`) ; Fabrication FNR, Stockage externe et Non désignée en gris ; « Non commandée » passe en ambre (le rouge n'est plus que pour les retards) ; « Slot libre » en bleu marine. Fonds très clairs, texte foncé de la même teinte, point de couleur.
- **Étapes** (Calendrier, Gantt, fiche) : `STAGE_HUES` et `GANTT_HUES` suivent la même rampe (Arrivée → Production → Tests → Fin prod → Départ). Le Gantt, qui gardait ses teintes propres depuis la v146, est donc aligné sur le reste.
- Contrastes (`npm run check:contrast`) : 1145 vérifications, 0 échec ; liste des cartes sombres mise à jour dans le script.
- Fichiers : theme.js, pjMeta.js, scripts/check-contrast.mjs, releaseNotes.js, releaseCatalog.js(+test), App.js.

## v162 — Accueil « Aujourd'hui », actions rapides, Gantt, finitions

- **Accueil** (`components/HomeView.js`, nouvelle vue `home`, première du menu et page d'ouverture par défaut ; une vue déjà mémorisée par la personne est conservée) : machines livrées (compteur animé), repères En production / Départs sous 30 j / En retard / Mentions à traiter, puis cartes « Pour moi » (mentions ouvertes), « Depuis ma dernière visite » (journal des modifications non vues), « Mes projets » (chef de projet = moi, rapprochement par nom comme les notifications), « Prochains départs » et « À surveiller » (dérive > 0). Lecture seule ; chaque ligne ouvre la fiche. Aucune nouvelle donnée Firestore.
- **Chiffres animés** (`AnimatedNumber` dans `SharedUI.js`) : décompte de 0 à la valeur, désactivé si « réduire les animations » est demandé.
- **Actions rapides** (`components/RowMenu.js`, `TableView.js`) : clic droit ou bouton ⋯ (visible au survol) sur une ligne → Ouvrir la fiche, Commenter (ouvre la fiche et place le curseur dans la zone de commentaire), Copier le n° de PJ, Changer l'état (seulement si `pinOk`). Même fonction `setEtatFor` que le sélecteur de la colonne État.
- **Gantt** : zoom continu 4–56 px/jour (boutons ×1,28 et Ctrl + molette centré sur le curseur), bouton « Par projet » (mémorisé dans `enogia_gantt_group`) avec en-tête de groupe et étendue arrivée → départ, infobulle enrichie (état, chef, gamme).
- **Icônes** : nouveaux pictogrammes `home`, `more`, `copy`, `arrow`, `at`, `flag`, `edit`, `trash`, `bell` ; remplacement des émojis restants (🔔, 🗑, ✎, ⬆️, ⚠ de l'onglet Tests).
- **Typographie** : lissage, chiffres tabulaires sur tableaux et champs, interlettrage des en-têtes de colonne (`styles.css`).
- Fichiers : components/HomeView.js, RowMenu.js, TableView.js, GanttView.js, SharedUI.js, ChangesNotice.js, TurbineBoard.js, ProjectModal.js, TestsTab.js, App.js, styles.css, releaseNotes.js, releaseCatalog.js(+test).


## v163 — Palette B, accueil par profil, liste explicite, cohérence

- **Palette B** (`theme.js`, `pjMeta.js`) : étapes violet `#7C4DDB` / bleu `#1D63E0` / turquoise `#0C8AA8` / vert `#0F9D74` / vert vif `#4CA81E` ; helpers `stripeBg` et `stripeHues` (liseré de 4 px sur le haut des cartes : accueil, fiche — couleur de l'état —, Gantt, Modifications, Manager). **Mode sombre éclairci** (surface `#1C2536`, carte `#27324A`), états/étapes recalculés ; `scripts/check-contrast.mjs` : `CARD_DARK` mis à jour, 1145 vérifications, 0 échec.
- **Polices** : Roboto partout (`fontMontserrat` pointe désormais sur Roboto, Georgia retirée du bouton « i »), `index.html` ne charge plus que Roboto + JetBrains Mono.
- **Densité compacte par défaut** : clé `enogia_density2` (les anciens choix « confortable » enregistrés sous `enogia_density` sont volontairement ignorés une fois).
- **Liste** (`TableView.js`, `RowPops.js`, `HoverPop` dans `SharedUI.js`) : plus de zébrage ; survol = liseré 3 px + teinte 7 % de la couleur d'état ; bulles au survol d'État (étapes + dates), d'écart de départ (« +N j » : initial vs actuel, initial = départ − écart) et d'Avancement (méca/élec/tests déduits de la valeur).
- **Accueil** (`HomeView.js`) : phrase-bilan, 4 repères (Livrées avec « +N sur 28 j » calculé, les autres avec un sous-texte factuel), blocs numérotés par profil (manager `pinOk`, chef de projet, testeur via `testerOfEmail`), « Personnaliser » (`localStorage` `enogia_home_<email>`), « Le parcours d'une machine » (répartition par étape).
- **Cohérence** : `PageHead` (rubrique + titre + sous-titre) au-dessus de chaque vue, repère `::before` sur l'entrée de menu active, tuiles d'étapes numérotées et liseré d'état dans la fiche, mode présentation : masque ⋯ / Personnaliser, texte du tableau agrandi.
- Fichiers : theme.js, pjMeta.js, App.js, styles.css, index.html, scripts/check-contrast.mjs, components/{HomeView,RowPops,TableView,SharedUI,ProjectModal,GanttView,ChangesView,ManagerFiche,ProdStagesUI}.js, releaseNotes.js, releaseCatalog.js(+test).

## v164 — Couleurs sur le texte, liste des fiches synthèse redimensionnable, accessibilité

- **Couleur d'état sur le texte** (`pjMeta.js` : `etatInk(etat)` — clair : encre foncée de la teinte ; sombre : teinte éclaircie) : n° de PJ et % de la liste des fiches synthèse (`ManagerFiche.js`), n° de PJ des lignes de l'accueil ; barre d'avancement à la couleur de l'état ; le point d'état utilise `ec.bar` (il utilisait `ec.text`, blanc en sombre). Chiffres de la phrase-bilan : `background:none` + `WebkitTextFillColor` pour rester colorés même sous extension de mode sombre.
- **Liste des fiches synthèse** : largeur 340 px par défaut, poignée `.enogia-mhandle` (glisser, flèches ← → au clavier, double-clic = 340 px), plage 220–640 px (`localStorage` `enogia_mlist_w`) ; bouton Réduire/Agrandir → mini-liste de 76 px (n° de PJ + barre, `enogia_mlist_mini`). Masquée sous 760 px.
- **Accessibilité** (règles issues des skills UI/UX Pro Max et Taste, ajoutés au compte) : lien d'évitement `.enogia-skip`, `<main id="enogia-main">`, `aria-sort` sur les en-têtes triables de la Liste, focus visible sur la poignée.
- Fichiers : pjMeta.js, App.js, styles.css, components/{ManagerFiche,HomeView,TableView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v165 — Fiche pleine largeur, accessibilité sur toutes les pages, garde-fous Claude Code

- **Fiche synthèse** (`ManagerFiche.js`) : plafond `maxWidth:1500` retiré → la fiche occupe toute la largeur quand la liste est réduite.
- **Filet d'accessibilité** (`src/a11yFallback.js`, hook `useA11yFallback` appelé dans `App.js`) : `MutationObserver` (350 ms) qui (1) donne un `aria-label` aux champs/listes sans étiquette (en-tête de colonne + 1re cellule de la ligne, texte voisin, placeholder), (2) nomme les boutons icône sans nom (ex. « Trier ou filtrer : Projet »), (3) marque `data-hit` les boutons de moins de 24 px → `styles.css` élargit leur zone de clic de 5 px (`::after`, aspect inchangé). Audit avant/après (Chromium, 1400 px) : champs sans étiquette 8→0 (Liste), 52 champs de la Fiche projet dont 18 sans étiquette → 0, boutons sans nom 6→0, textes < 11 px 43→0.
- **Titres** : `ManagerCrumb` rend le dernier élément du fil d'Ariane en `<h1>` (un titre sur chaque onglet Manager).
- **Textes < 11 px** remontés à 11 px dans l'interface (hors rapports PDF/PowerPoint) ; `✕`/`⚠` remplacés par `NavIcon` (TableView, ReleaseNotes, TurbinesTab). Les caractères `✓ ⚠` placés dans des libellés texte (options de listes, infobulles) sont conservés.
- **Claude Code** : `CLAUDE.md` (règles du projet, version, design) et `.claude/settings.json` (refus de `git push`, `npm run deploy*`, `npm run predeploy*`, `node scripts/deploy.js`, `gh-pages`) ajoutés à la racine.
- Fichiers : a11yFallback.js, App.js, styles.css, components/{ManagerFiche,ManagerNav,TestsTab,FicheContrat,TableView,ReleaseNotes,MentionBell,ChangesNotice,RowPops,TurbinesTab}.js, pjMeta.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, .claude/settings.json.

## v166 — Correction du crash de l'onglet Calendrier

- **Cause** : le zoom du calendrier (`localStorage` `enogia_calZoom`) était relu par `parseInt` sans contrôle. Une valeur illisible donnait `NaN` → `nWeeks`/`nDays` indéfinis → l'en-tête (`weekNum(weeks[NaN])`) levait `TypeError: Cannot read properties of undefined (reading 'getFullYear')`. La valeur `NaN` étant réenregistrée, l'onglet plantait à chaque ouverture sur le poste concerné.
- **Correction** : `App.js` ignore un zoom non numérique ou négatif (défaut 2) et une date d'ancre illisible (`enogia_calAnchor`, `enogia_calDayAnchor`) ; `CalendarView.js` normalise aussi le zoom reçu (défaut 2) et les boutons + / − partent de la valeur normalisée. Aucune clé `localStorage` nouvelle ; les postes touchés se réparent seuls au premier affichage.
- **Outil** : `.claude/launch.json` (configuration `dev` = `npm start`, port 3000) pour l'aperçu local.
- Fichiers : App.js, components/CalendarView.js, releaseNotes.js, releaseCatalog.js(+test), .claude/launch.json.

## v167 — Calendrier : fin du gel de l'application

- **Cause** : la V166 corrigeait le zoom illisible, mais l'onglet figeait encore la page. Le Calendrier dessinait toutes les colonnes (300 jours ou 60 semaines) pour chaque machine : avec 120 machines, environ 39 000 éléments en vue Jour (1er rendu ≈ 31 s sous jsdom). L'infobulle (`tip`) et la saisie de commentaire étaient des états de `CalendarView` : chaque mouvement de souris ou chaque touche redessinait toute la grille (≈ 226 ms par mouvement en vue Semaine).
- **Correction** (`components/CalendarView.js`) :
  - Fenêtrage horizontal : seules les colonnes visibles + 8 de marge de chaque côté sont dessinées (position relue au plus une fois par image via `requestAnimationFrame`). Toutes les cases ont désormais une position explicite (`gridColumn`/`gridRow`), en-têtes compris ; les pistes de la grille sont inchangées, donc l'affichage et la largeur de défilement restent identiques.
  - Infobulle déplacée dans `CalTip` (état propre, alimenté par une ref) et fenêtre de commentaire dans `CalCommentPopup` (champs, Échap, remise à zéro par `key` à chaque ouverture).
  - Mesure (120 machines, jsdom) : vue Jour 39 128 → 5 528 éléments, 31 s → 2,7 s ; vue Semaine 226 ms → 2 ms par mouvement de souris.
- Aucune clé `localStorage` nouvelle.
- Fichiers : components/CalendarView.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v168 — Calendrier instantané, audit Manager (ui-ux-pro-max)

- **Calendrier** (`components/CalendarView.js`) : la V167 ne fenêtrait que les colonnes ; toutes les lignes machine restaient dessinées et la grille se redessinait à chaque image de défilement.
  - Lignes fenêtrées aussi : hauteur des lignes figée dans `gridTemplateRows` (`rowH + 1` px) pour que la barre de défilement reste juste.
  - Position de défilement arrondie par paliers de 240 px (`SCROLL_Q`), marge de 720 px (`VIEW_BUF`) : la grille ne se redessine qu'en changeant de palier.
  - `rowOf` (Map PJ → 1re ligne) remplace les `data.find` répétés (tri, largeur de colonne, lignes).
  - Mesure (jsdom) : vue Semaine 120 PJ, 1er rendu 2,4 s (V166) → 0,36 s ; vue Jour 31 s → 0,7 s ; 400 PJ : identique (33 lignes dessinées) ; ≈ 15 ms par palier de défilement.
- **Audit Manager** (`ManagerPanel.js`, `ManagerParts.js`, `ManagerNav.js`) et corrections :
  - Cause de retard sélectionnée : le texte blanc tombait à 1,8–3,4:1 → nouvel utilitaire `inkOn(bg)` dans `theme.js` (blanc ou encre foncée, le plus contrasté) ; minimum mesuré 4,5:1 sauf `navy600` du thème Forêt clair (4,26:1, aucune encre ne fait mieux).
  - Camembert « par PJ » : 8 teintes pastel codées en dur (2,3–3,1:1 sur la carte en clair) → `getDelayColors()` (jetons du thème).
  - Volet « Déclarer un retard » : `role="dialog"`, `aria-modal`, titre relié, focus à l'ouverture, Échap, retour du focus.
  - Boutons de choix (étape analysée, sous-onglets téléphone, causes) : `aria-pressed` ; groupe « Étape analysée » nommé.
  - Graphique « initial vs révisé » : `role="img"` + résumé (retard / avance / total), textes 10,5 → 11 px, points « date initiale » en `T.card` (étaient blancs en sombre). Camembert : `role="img"` + liste des valeurs.
  - Bouton « Effacer » : zone de clic ≥ 24 px ; hauteurs de listes en `100dvh`.
  - Rien à corriger dans le menu latéral (`aria-current`, bouton nommé, sous-onglets hors tabulation quand repliés).
- Aucune clé `localStorage` nouvelle.
- Fichiers : theme.js, components/{CalendarView,ManagerPanel,ManagerParts}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v169 — Accueil refait d'après la maquette validée (taste-skill)

- **Structure** (`components/HomeView.js`, affichage seulement ; calculs inchangés) :
  - En-tête : date en casse normale (plus de majuscules espacées), phrase-bilan conservée, « Personnaliser » conservé.
  - 4 repères : liseré 4 px conservé, libellé au-dessus, valeur 28 px semi-gras en chiffres tabulaires.
  - Bloc principal « À traiter » : mentions ouvertes (4 max), mes tests à venir (3 max), dérives (4 max), une pastille par ligne (teinte pâle + texte foncé de la même teinte), puis « Depuis votre dernière visite » ; « Départs à venir » (5) dans une colonne à droite (`flex` 3/2, repli sous ~760 px).
  - « Mes projets » garde sa carte (non présent dans la maquette, conservé pour les chefs de projet).
  - « Le parcours d'une machine » → « Où en sont les N machines ouvertes » : une barre empilée (méca, élec, tests, packaging, pas encore lancées) avec effectifs, `role="img"` + résumé.
  - Numéros 01, 02… supprimés ; cartes plates (bordure 1 px, plus d'ombre) ; lignes ≥ 40 px, séparées par un filet.
- **Thème** : teinte douce `note` ajoutée à `alertSoft()` (pastille « Mention » ; 8,9:1 en clair, 7,4:1 en sombre).
- **Préférences** : même clé `localStorage` `enogia_home_<email>` ; les cases Pour moi / Mes tests / À surveiller / Depuis ma dernière visite pilotent désormais les lignes du bloc « À traiter ».
- Vérifié par rendu statique (jsdom → HTML) en clair, en sombre, à 500 et 768 px de large ; pas testé dans l'appli connectée.
- Fichiers : components/HomeView.js, theme.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v170 — Calendrier recentré et allégé, audit complet (ui-ux-pro-max)

- **Calendrier** (`components/CalendarView.js`, `App.js`, `styles.css`) :
  - Commentaires par jour retirés : bouton sur chaque case, fenêtre `CalCommentPopup`, styles `.enogia-cal-commentbtn`, props `comments` / `addComment` / `pinOk` / `authorName` du Calendrier. Les commentaires datés existants restent en base et visibles dans la fiche projet et la page Commentaires.
  - Cadrage (demandé) : à l'ouverture, au changement Semaine/Jour et sur « Aujourd'hui », la plage commence à J-7 (vue Jour) ou à la semaine passée (vue Semaine), et le zoom revient au niveau « J-7 → J+21 » : `WEEK_COUNTS[0]=5` semaines, `DAY_COUNTS[3]=29` jours (`HOME_ZOOM`). Les niveaux +/− restent disponibles.
  - Vue Jour : largeur minimale de colonne abaissée à 28 px pour faire tenir 29 jours ; sous la largeur d'un mot, la case ne garde que la couleur d'étape (`showWords`), le détail reste dans l'infobulle.
  - Code mort retiré : `PJ_PALETTE`, `usePjColors`.
- **Audit du site** (scan de tous les composants) et corrections :
  - Clavier : nouvel utilitaire `pressable(fn, extra)` dans `SharedUI.js` (rôle, `tabIndex`, Entrée/Espace). Appliqué aux options de `DropFilter` et `PjChecklist` (`role="checkbox"` + `aria-checked`), au choix des colonnes et du format de date de la Liste, aux lignes du Gantt (`aria-pressed`), du Calendrier, des Commentaires, des en-têtes du Kanban et de la liste des fiches synthèse (`aria-current`).
  - Dialogues : `role="dialog"` + `aria-modal` + nom sur la fiche projet en panneau latéral (déjà présent en mode centré), « Ajouter à l'initial » (+ Échap), rapport chef de projet, rapport CODIR.
  - `100vh` → `100dvh` (11 composants) ; `transition: all` retiré dans `Feux.js`.
  - Laissé volontairement : couleurs du logo Google (`LoginScreen`), nuancier de choix d'état (`EtatsDialog`), palette pastel des camemberts de `DashboardSummary` (demandée explicitement), tailles < 11 px des rapports imprimés.
- Aucune clé `localStorage` nouvelle (le zoom du calendrier `enogia_calZoom` est réécrit au niveau J-7 → J+21 à chaque ouverture).
- Fichiers : App.js, styles.css, components/{CalendarView,SharedUI,TableView,GanttView,CommentsView,CommentsKanban,ManagerFiche,ProjectModal,InitialAdd,CdpReport,CodirReport,Feux,CashInTab,LoginScreen,Series,ThemePicker}.js, releaseNotes.js, releaseCatalog.js(+test).

## v171 — Maquettes taste-skill appliquées : Liste, Gantt, fiche projet

- **Liste** (`components/DashboardSummary.js`, `TableView.js`, `SharedUI.js`) :
  - Vue d'ensemble : les 4 camemberts deviennent des barres horizontales triées (gamme, pays, chef de projet, une teinte `T.teal500`, 5 valeurs + « Autres ») et une barre découpée aux couleurs d'état (`ETAT_META[].bar`) avec sa légende chiffrée. Recharts n'y est plus utilisé ; la palette pastel `PALETTE` est retirée (choix validé avec la maquette). Titre « Vue d'ensemble » en casse normale, bouton replier nommé (`aria-expanded`). Clé `enogia-dashboard-collapsed` inchangée.
  - Tableau : en-tête sur le fond des lignes avec un filet de 1 px (plus de bandeau `surfaceAlt`) ; « Chef de projet » en casse normale ; pastille d'état sans ombre (`Badge`).
- **Gantt** (`components/GanttView.js`) : `DRIFT_STOPS`/`driftGradientColor` (dégradé continu) remplacés par `DRIFT_LEVELS`/`driftColor` : ≤ 3 j ou en avance = vert, 4–10 j = orange, > 10 j = rouge, sans initial = gris ; barre unie (50 % de la teinte sur la surface) ; trait de 2 px sous la barre = planning initial (arrivée → départ − écart) ; légende à 4 pastilles + trait.
- **Fiche projet** (`components/ProjectModal.js`) : en-tête n° de PJ (JetBrains Mono) + nom du projet + pastille d'état ; grille Chef de projet / Gamme / Pays / Départ (+ écart) ; les 4 étapes restent sur une ligne à largeur égale (demande d'origine) mais en barre segmentée (segment coloré une fois la date passée) avec libellé et date dessous, sans numéros ni majuscules ; libellés du formulaire et compteur de commentaires en casse normale.
- Vérifié par rendu statique (jsdom → HTML) en clair et en sombre, 768 px ; pas testé dans l'appli connectée.
- Fichiers : components/{DashboardSummary,TableView,SharedUI,GanttView,ProjectModal}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v172 — Calendrier : plus d'infobulle, nom d'étape dans chaque case

- **Infobulle retirée** (demandé : « il y a toujours les petits pop-up ») : composant `CalTip`, `tipRef`/`setTip` et les `onMouseMove` des cases supprimés (`components/CalendarView.js`). Le survol garde la teinte de fond ; le clic ouvre toujours la fiche.
- **Nom d'étape rétabli en vue Jour** (demandé : « plus les noms des status par jours ») : la V170 n'affichait que la couleur sous la largeur d'un mot. Désormais mot entier quand il tient, sinon abréviation `STAGE_SHORT` (Arr., Prod, Tests, Fin, Dép.) ; largeur minimale de colonne = abréviation la plus longue mesurée (`SHORT_COL`) au lieu de 28 px. `aria-label` = libellé complet.
- Imports inutilisés retirés (`PRESENCE_META`, `fmt`).
- Fichiers : components/CalendarView.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v173 — Direction « Éditorial industriel » : fondations, accueil et liste

- **Thème « Atelier »** (`theme.js`, par défaut) : fond crème `#FAF7F1`, cartes blanches, filets `#E4DCCB`, encres marine (`#14203F`…), accent ocre (`#7A5C12` / encre `#6A4F0F`) ; sombre = surfaces du mode sombre validé + accent jaune `#F3C35B`. `check:contrast` : 1 509 vérifications, 0 échec (le nouveau thème ajoute 364 vérifications).
- **Clé de thème** : `enogia_theme` → `enogia_theme2` (`THEME_KEY`). L'ancienne clé était réécrite pour tout le monde à chaque visite : sans changement de clé, personne n'aurait vu le nouveau thème. Ardoise, Forêt et Cuivre restent au choix dans « Apparence ».
- **Menu latéral industriel** (`navTokens()` dans `theme.js`, `App.js`, `styles.css`) : pour le thème Atelier seulement, fond marine `#1B2A55` (sombre `#121A2E`), libellés `#C3CCE0` (8,6:1), titres de groupe en JetBrains Mono jaune, repère jaune de 4 px sur la page active (`--nav-mark`), anneau de focus jaune ; `ThemePicker` reçoit une couleur d'icône (`ink`). Les autres thèmes gardent le menu clair.
- **En-tête de page** (`PageHead`, toutes les pages sauf l'accueil) : sur-titre JetBrains Mono ocre en capitales, titre Roboto 300 de 32 px, filet marine de 3 px, apparition en fondu.
- **Plaque de n° de PJ** (`PjPlate` dans `SharedUI.js`) : JetBrains Mono, fond marine (clair) / `teal600` (sombre, 12:1).
- **Accueil** (`HomeView.js`) : sur-titre d'atelier (date · import · BU ORC), phrase du jour en Roboto 300 jusqu'à 34 px, repères en bande éditoriale (filet marine de 3 px, chiffres 40–56 px en trait fin qui se comptent, séparateurs verticaux), n° de PJ en plaques (liseré intérieur couleur d'état), parcours en blocs pleins de 32 px avec effectifs (encre `inkOn`), barre qui se déploie.
- **Liste** (`TableView.js`, `DashboardSummary.js`) : bordure gauche permanente de 4 px à la couleur d'état sur chaque ligne (la sélection reste marine), n° de PJ en plaque ; vue d'ensemble : sur-titre d'atelier, compteur des livraisons en grand chiffre léger animé, séparateur marine, barres plus épaisses qui se remplissent.
- **Transitions** (`styles.css`) : glissement des lignes de l'accueil au survol, soulèvement des repères ; tout est coupé sous `prefers-reduced-motion`.
- `CLAUDE.md` : section Design mise à jour (direction validée, taste-skill n'est plus la direction principale).
- Vérifié par rendu statique (jsdom → HTML, 1 100 px) en clair et en sombre ; pas testé dans l'appli connectée.
- Fichiers : theme.js, App.js, styles.css, components/{SharedUI,ThemePicker,HomeView,TableView,DashboardSummary}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v174 — Direction « Éditorial industriel » : Gantt, Calendrier, fiche projet

- **Plaque partagée** : `PjPlate` déplacé de `SharedUI.js` vers `pjMeta.js` (ré-exporté par `SharedUI`) pour servir `ProjectLabelCell`, la colonne « Machine » du Gantt et du Calendrier : plaque marine + liseré intérieur de 3 px à la couleur d'état (remplace la pastille ronde).
- **Gantt** (`GanttView.js`) : liseré marine en haut du cadre, titre « PLANNING » en sur-titre d'atelier + année en Roboto 300, note d'usage sans italique, en-tête de colonne « MACHINE » en sur-titre d'atelier ; « Par projet » actif en marine plein ; « Aujourd'hui » en bouton contour marine qui se remplit au survol.
- **Calendrier** (`CalendarView.js`) : cadre à liseré marine, apparition en fondu ; Semaine / Jour actif en marine plein ; période en Roboto 300 ; « MACHINE », « ÉTAPES » et « PRÉSENCE TESTS » en sur-titres d'atelier ; « Aujourd'hui » comme dans le Gantt.
- **Fiche projet** (`ProjectModal.js`) : grande plaque (`size="lg"`), nom du projet en Roboto 300 de 24 px, onglets soulignés (`role="tab"`, `aria-selected`, trait marine de 3 px) au lieu de pastilles.
- **Mode sombre** : les fonds marine pleins passent à `teal600` (`#C6D0EE`) avec texte `#0B1130` (12:1) ; survol des boutons via `--e-ind-bg` / `--e-ind-ink` posées par `App.js` (`.enogia-btn-ind`).
- Vérifié par rendu statique (jsdom → HTML, 1 100 px) en clair et en sombre ; pas testé dans l'appli connectée.
- Fichiers : pjMeta.js, App.js, styles.css, components/{SharedUI,GanttView,CalendarView,ProjectModal}.js, releaseNotes.js, releaseCatalog.js(+test).

## v175 — Direction « Éditorial industriel » : Modifications, Commentaires, Tests, Manager

- **Sur-titres d'atelier** : les petits libellés gris en capitales grasses (≈ 18) passent en JetBrains Mono 11 px, ocre (`T.accentInk`), espacement .1em — ChangesTable, CompareFiles, CommentsView, TestsTab (`Cap`, en-tête « Testeur »), ManagerPanel (en-têtes de tableaux, « Version du site »), ManagerParts, ManagerNav (titres de groupe), ManagerFiche (`Cap`, montants, « Projets », boutons de colonnes des composants).
- **Plaques de PJ** (`PjPlate`) : 14 n° de PJ affichés en texte dans les listes (ChangesTable, CommentsView, CommentsKanban, ManagerParts, ManagerPanel, ManagerFiche — grande plaque dans l'en-tête de la fiche synthèse). Le n° du graphique SVG « initial vs révisé » reste en texte (pas de HTML dans un SVG).
- **Chiffres clés du Manager** (`KpiRow`) : filet marine de 3 px en haut, chiffre Roboto 300 de 30–40 px, libellé dessous avec un petit carré de la couleur d'accent (au lieu de la bordure gauche colorée), apparition en fondu.
- **Commentaires** : titres en capitales grasses → Roboto 300 de 22 px.
- **Modifications** : le titre interne (doublon de l'en-tête de page) devient le sur-titre « JOURNAL DES IMPORTS » ; carte à liseré marine, sans ombre.
- Vérifié : rendu statique des chiffres clés et des Commentaires (thème Atelier, clair) ; build, tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : components/{ChangesView,ChangesTable,CompareFiles,CommentsView,CommentsKanban,TestsTab,ManagerPanel,ManagerParts,ManagerNav,ManagerFiche}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v176 — Retours bêta : vue d'ensemble compacte, plaques claires, accès fiche synthèse, thèmes

- **Vue d'ensemble de la Liste** (`DashboardSummary.js`) : retour aux camemberts colorés (demandé : « hauteur trop importante, je préfère les camemberts avec les couleurs »). Anneau Recharts de 76 px avec la légende à côté (4 valeurs + « Autres »), compteur des livraisons réduit (36–46 px), marges réduites. Couleurs : gammes `GAMME_COLORS`, états `ETAT_META[].bar`, pays et chefs de projet palette douce `PALETTE` (rétablie).
- **Plaques de PJ** (`PjPlate`, `pjMeta.js`) : fond `T.surfaceAlt` + filet `T.line` + texte `T.ink900` au lieu du marine plein (jugé « fond bleu bizarre »). Le liseré intérieur couleur d'état reste.
- **Accès direct à la fiche synthèse** (`ProjectModal.js`, `App.js`) : si `pinOk`, bouton « Fiche synthèse » dans l'en-tête de la fiche projet (Liste, Gantt, Calendrier) ; il émet l'événement `enogia:openSynthese` { pj } qu'`App` écoute pour ouvrir Manager › Fiche sur ce PJ (même mécanisme que la cloche des mentions : `managerJump`).
- **Thèmes** : Forêt et Cuivre retirés de `THEMES`. Un thème enregistré qui n'existe plus (`enogia_theme2` = foret/cuivre) retombe sur « Atelier ». `check:contrast` : 781 vérifications (2 thèmes en moins), 0 échec.
- Aucune nouvelle clé `localStorage`.
- Fichiers : components/{DashboardSummary,ProjectModal}.js, pjMeta.js, theme.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v177 — Nouvelle palette, police Cabinet Grotesk + Satoshi, icônes Phosphor (maquette validée, police A)

- **Palette** (deux nuanciers fournis par Gabriel : Regal Navy #0D3B66, Cornsilk #FAF0CA, Royal Gold #F4D35E, Sandy Brown #EE964B, Tomato #F95738, Light Blue #A8D5E2, Orange #F9A620, Mustard #FFD449, Forest Green #548C2F, Black Forest #104911) :
  - Thème Atelier (`theme.js`) : fond `#FCF8EA` (Cornsilk adouci), filets `#EBE2C4`, marine `#0D3B66` (structure, `teal500`/`navy700`), encres `#0D2238`…, accent or/ocre (`#8A6400`, sombre `#F4D35E`) ; menu latéral `#0D3B66` (sombre `#0B2440`) avec repère et titres de groupe or `#F4D35E`.
  - Étapes (`STAGE_HUES`, champ `solid` ajouté) : arrivée Light Blue · production Regal Navy · tests Royal Gold · fin prod Forest Green (aplat `#4A7D29` pour le contraste) · départ Black Forest. `stagePalette()` = aplats pleins (calendrier) avec encre `inkOn()`.
  - États (`pjMeta.js`) : une couleur par état via `etatFromColor()` → `etatColors()` (fond, encre, liseré dérivés, lisibles en clair et en sombre) : Expédiée Black Forest, Montage méca Regal Navy, Montage élec Light Blue, Tests Royal Gold, Packaging Forest Green, Fabrication FNR Sandy Brown, Stockage externe Mustard, Non commandée Tomato, Non désignée Orange, Slot libre gris.
  - Gammes (`GAMME_COLORS`) et camemberts (`PALETTE` de `DashboardSummary`) sur la même palette.
  - Alertes (communes aux thèmes) : `amber500` Orange, `emerald500` Forest Green, `ember500` Sandy Brown, `red500`/`redFill` tomate assombrie `#B8331A` (texte ≥ 4,5:1) ; variantes sombres éclaircies ; `stripeHues()` mis à jour.
  - **Correctif** : `lum`/`contrastRatio`/`readable`/`etatColors` remontés au-dessus de `ETAT_META` dans `pjMeta.js` (ils sont désormais appelés au chargement ; sinon l'appli plantait au démarrage — détecté par les tests).
- **Police** : Fontshare chargé dans `public/index.html` (Cabinet Grotesk 400–800, Satoshi 400–700) ; `T.fontDisplay` = Cabinet Grotesk, `T.font` = Satoshi (et `ROBOTO` de l'écran de connexion). JetBrains Mono reste chargé pour les identifiants, Roboto pour les rapports imprimés. Plaques de PJ en Cabinet Grotesk 800 ; sur-titres d'atelier (27) en Satoshi gras ocre, sans capitales (maquette) ; titres de groupe du menu en casse normale.
- **Icônes** : dépendance `@phosphor-icons/react` **2.1.7** (version fixée, intégrée au build) ; `NavIcon` garde ses 42 noms et rend l'icône Phosphor correspondante (`PH_ICONS`), aucun appel modifié.
- `check:contrast` : 731 vérifications, 0 échec. Bundle : 538 kB gzip.
- Vérifié par rendu statique (accueil, liste, calendrier) en clair et en sombre avec les vraies polices ; pas testé dans l'appli connectée.
- Fichiers : theme.js, pjMeta.js, App.js, public/index.html, package.json, package-lock.json, components/{SharedUI,LoginScreen,DashboardSummary,HomeView,CalendarView,GanttView,ChangesTable,ChangesView,CommentsView,CompareFiles,ManagerFiche,ManagerNav,ManagerPanel,ManagerParts,TestsTab}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v178 — Plus de place pour le contenu : en-tête, vue d'ensemble, Manager, Pilotage

- **En-tête** (`App.js`) : grand titre « Planning Ordonnancement » + « BU ORC » retirés (chaque page a son `PageHead`) ; barre collante (`position: sticky`) qui s'efface en fondu quand on descend (`hdrHidden` : fond et filet transparents, partie droite en opacité 0 / `visibility: hidden`, logo réduit sur une pastille) et revient dès qu'on remonte ou en haut de page (écoute de `window.scroll`, une lecture par image).
- **En-tête de page** (`PageHead`) : sur-titre, titre (26 px, Cabinet Grotesk 500) et sous-titre sur une même ligne de base, marges réduites.
- **Surligneur décalé** (`Hl` dans `SharedUI.js`, demandé : « les lignes de couleur sous la police, en décalé ») : trait épais (`text-decoration-thickness: .3em`, `text-underline-offset: -.08em`) posé sous le bas des lettres ; titres de page (or) et phrase du jour de l'accueil (couleur de l'étape / de l'alerte à 53 %).
- **Vue d'ensemble de la Liste** (`DashboardSummary.js`) : repli automatique au défilement (au-delà de 180 px), réouverture en haut de page (< 8 px), animé (`grid-template-rows` 1fr → 0fr + fondu) ; le choix manuel `enogia-dashboard-collapsed` est inchangé.
- **Manager** : bouton « Fiche plein écran » (clé `localStorage` `enogia_manager_focus`) — menu réduit aux icônes + liste des projets masquée en fondu (largeur 0, opacité 0) ; au survol ou au focus d'une icône du menu réduit, panneau des sous-pages (portail `role="menu"`, Échap pour fermer), clic = navigation (`ManagerNav.js`, `ManagerPanel.js`, `ManagerFiche.js`).
- **Pilotage aligné** (`ManagerFiche.js`, `styles.css`) : en-tête « Synthèse » sur la 1re colonne (les trois colonnes commencent au même niveau) ; cartes Statut global et Indicateurs clés en hauteur égale, « Commentaire de synthèse » calé en bas (`.enogia-pilot-card`) ; Indicateurs en grille 2 × 2 au lieu de 3 + 1.
- Nouvelle clé `localStorage` : `enogia_manager_focus`.
- Vérifié : test isolé du panneau des sous-pages (survol → menu → clic → navigation, fermeture) ; rendu statique de l'en-tête de page et de la phrase du jour. Pas testé dans l'appli connectée (défilement réel, Manager complet).
- Fichiers : App.js, styles.css, components/{SharedUI,HomeView,DashboardSummary,ManagerNav,ManagerPanel,ManagerFiche}.js, releaseNotes.js, releaseCatalog.js(+test).

## v179 — En-tête allégé, logo dans le menu, connexion refaite, déconnexion quotidienne

- **En-tête** (`App.js`) : logo retiré de la barre du haut et placé en haut du menu latéral (blanc sur le marine, bouton vers l'accueil) pour que la page commence au même niveau que le menu ; la barre ne garde que les outils, sans fond ni filet (toujours masquée au défilement). Nombre d'unités, dernier import et « Enregistré à » **réservés aux admins** (`pinOk`), sur une ligne compacte ; le bouton d'import l'était déjà.
- **Accueil** (`HomeView.js`) : ligne « date · import · BU ORC » et phrase « Vue adaptée à votre profil » retirées.
- **Connexion** (`LoginScreen.js`) : écran refait en direction Atelier — panneau marine (logo, « Toutes les machines ORC, de l'atelier à la livraison » avec surligneur sur « atelier », les trois usages du site avec icônes Phosphor), connexion Google en un clic (étape « Entrer » supprimée), messages d'erreur explicites (fenêtre bloquée, réseau), mention de la session quotidienne ; plus d'ombres internes néomorphiques. `LoginTransition` inchangée.
- **Déconnexion quotidienne** (`App.js`) : à la restauration de session, si `user.metadata.lastSignInTime` n'est pas aujourd'hui → `signOut` ; si le site reste ouvert, minuteur jusqu'à minuit + 5 s → `signOut`. Aucune écriture en base.
- Vérifié : rendu statique de la connexion (bureau) ; build, tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : App.js, styles.css, components/{HomeView,LoginScreen}.js, releaseNotes.js, releaseCatalog.js(+test).

## v180 — Problèmes de l'audit ui-ux-pro-max (1/2)

- **Notifications** (`notify()` + `<Toaster/>` dans `SharedUI.js`, monté dans `App.js`) : les 34 `alert()` natifs (App, ManagerPanel, TableView) deviennent des notifications non bloquantes en bas à droite (`role="alert"` pour les erreurs, `role="status"` sinon), fermeture auto 4,5 s (8 s pour une erreur) ou manuelle, 4 au plus à l'écran. Le type est déduit du texte (« Erreur », « réservée », « incorrect »…). Les `confirm()` de suppression restent (choix explicite requis).
- **Synchronisation perdue** (`App.js`) : bandeau « hors ligne » (événements `online`/`offline`) ou « connexion aux données interrompue » (erreur de l'abonnement principal `DOC_REF`), avec bouton « Recharger ».
- **Liste — vues prêtes** (`TableView.js`, `COLUMN_PRESETS`) : « Atelier » (masque N° de série, pays, chef, gamme), « Direction » (masque série, commentaires, arrivée, tests, fin prod), « Tout afficher » ; même stockage des colonnes masquées qu'avant.
- **Gantt** (`GanttView.js`) : prochain jalon de chaque ligne mis en avant (22 px + anneau), jalons passés à 50 % d'opacité ; libellé « PLANNING » retiré (doublon de l'en-tête de page), années conservées.
- **Calendrier** : en vue Jour avec colonnes étroites, la légende rappelle l'abréviation de chaque étape.
- Déjà en place (vérifié) : squelette de chargement sur toutes les vues pendant le premier chargement (`LoadingSkeleton`), états vides sur 11 écrans.
- Reste à faire (audit) : vue tablette dédiée « mes machines du jour », abonnements Firestore secondaires sans gestion d'erreur (14), couleurs codées en dur hors thème (65, dont logo Google, nuancier et rapports).
- Vérifié : test isolé des notifications ; build, tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : App.js, components/{SharedUI,ManagerPanel,TableView,GanttView,CalendarView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v181 — Mouvement sobre et fonctionnel (ui-ux-pro-max)

- **Règles** (`styles.css`, bloc « v181 ») : 150–300 ms, uniquement `transform` / `opacity` / `scale`, fin sans transform résiduel, tout coupé par `prefers-reduced-motion` (règle globale existante).
- **Animations prévues et appliquées** :
  1. Changement de vue (`.enogia-main > *`) : fondu + glissement de 8 px, 240 ms.
  2. Barres (avancement, Gantt, répartition, parcours) : déploiement par `scale` depuis la gauche, 300 ms (remplace `clip-path` 700 ms) ; plus de transition de `width`.
  3. Anneaux d'avancement : fondu 300 ms (remplace le tracé `stroke-dasharray` 800 ms).
  4. Liste : les 12 premières lignes apparaissent avec 20 ms d'écart (`.enogia-table`).
  5. Squelettes de chargement : respiration d'opacité (remplace le reflet `background-position`).
  6. Clic : enfoncement `scale(.97)` ; survol des lignes et cartes conservé.
  7. Notifications : glissement depuis la droite 240 ms ; panneau des sous-pages du Manager : ouverture depuis l'icône 180 ms.
  8. Alertes (« Non commandée », pastille nouveautés) : 3 pulsations d'échelle puis immobiles (remplace le halo `box-shadow` infini).
- **Transitions de taille retirées** : largeur du menu latéral, du menu Manager et de la liste des fiches ; hauteur de la vue d'ensemble (désormais opacité + glissement) ; accordéon des sous-pages du menu Manager (fondu).
- Restent hors règle : transitions de couleur au survol (peinture seule, sans recalcul de mise en page) ; indicateur de diapositive de l'écran atelier (largeur).
- Aucune modification de logique ni de Firebase.
- Fichiers : styles.css, App.js, components/{ManagerNav,ManagerFiche,DashboardSummary,TableView}.js, releaseNotes.js, releaseCatalog.js(+test).

## v182 — 2e direction « Salle de contrôle », fin du néomorphisme

- **Thème « Salle de contrôle »** (`theme.js`, id `controle`) : sombre = ardoise dense (surface `#16202E`, carte `#1F2B3D`, filets `#33435C`, accent or `#F4D35E`, `teal500` `#4A73A3` pour le texte blanc ≥ 4,5:1) ; clair = gris industriel (`#EEF1F4`, cartes blanches, marine `#0D3B66`). Mêmes étapes, états et alertes que le thème Atelier. Menu latéral ardoise très sombre avec repère or (`navTokens`). Au choix dans « Apparence » ; « Atelier » reste par défaut.
- **Néomorphisme abandonné** : jetons renommés partout (59 occurrences, `src/` et `scripts/check-contrast.mjs`) — `neuPanel`→`panel`, `neuPanelDim`→`panelDim`, `neuOutSm`→`outline`, `neuOut`→`outlineSoft`, `neuInSm`→`insetSm`, `neuIn`→`inset`. Valeurs inchangées (déjà plates depuis V140).
- `check:contrast` : 1 095 vérifications (3 thèmes), 0 échec.
- `CLAUDE.md` : thèmes, néomorphisme et règles d'animation mis à jour.
- Vérifié : rendu statique de l'accueil en « Salle de contrôle » sombre ; build, tests, contraste.
- Fichiers : theme.js, scripts/check-contrast.mjs, components/{CommentsKanban,CommentsView,ManagerPanel,ProjectModal,SavedViews,SharedUI,TableView}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v183 — ORDO & OPS – BU ORC, titres, connexion, transition, thème, courbes d'animation

- **Nom du site** (`src/siteName.js`, nouveau) : `SITE_NAME` « ORDO & OPS », `SITE_SCOPE` « BU ORC », `SITE_SUB` « Ordonnancement · Planning de production · Suivi des tests · Pilotage projets ». Repris dans le menu (sous le logo, menu déplié), le titre de l'accueil (+ sous-titre, la phrase du jour passe en paragraphe), l'écran de connexion, l'écran de transition, le titre de l'onglet (`document.title`, `public/index.html`) et `public/manifest.json`.
- **Titres de page** (`PageHead`, `App.js`) : sur-titre « Planning / Suivi » retiré ; titre 28–36 px, Cabinet Grotesk 600.
- **Thème Atelier retiré** (`theme.js`) : `DEFAULT_THEME` = `controle` ; une préférence `enogia_theme2 = atelier` retombe sur « Salle de contrôle ». `check:contrast` : 731 vérifications (2 thèmes), 0 échec.
- **Connexion** (`LoginScreen.js`) : carte du monde (`world-map-bg.svg`) en filigrane blanc à 12 % dans le panneau marine ; nom + sous-titre au-dessus de la phrase d'accroche.
- **Écran de transition** (`LoginTransition`) : refait (l'ancien « verre dépoli » jugé kitsch) — fond du menu, carte en filigrane, logo, nom surligné or, sous-titre, « Bienvenue, Prénom. Chargement du planning… », barre or de 1,8 s ; entrée échelonnée (60 ms), fondu de sortie à 1,95 s (avant le retrait à 2,2 s par `App`).
- **Animations, revue avec les skills animation-principles et motion-framer** : courbe d'entrée `--e-ease` = `cubic-bezier(.16,1,.3,1)`, courbe de sortie `--e-ease-in` = `cubic-bezier(.7,0,.84,0)` ; notifications avec sortie animée (180 ms) ; chiffres animés (`AnimatedNumber`) 700 → 300 ms. Motion (framer-motion) non ajouté : ~30 ko pour des sorties faisables en CSS.
- Vérifié : rendu statique de la connexion, de la transition et de l'accueil ; build, tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : siteName.js, App.js, theme.js, styles.css, public/index.html, public/manifest.json, components/{SharedUI,HomeView,LoginScreen}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v184 — Gantt lisible (maquette validée)

- **Barres par étape** (`GanttView.js`) : une barre par machine (arrivée → départ) découpée en trois segments aux couleurs d'étape (`stageSoft().x.solid`) — production (arrivée → tests), tests (tests → fin prod), fin de prod (fin prod → départ) ; segments absents si la date manque. Machine « Non commandée » : barre en pointillés « dates prévisionnelles ». Les pastilles A/T/F/D sur la barre sont retirées (détail toujours dans l'infobulle).
- **Écart en clair** au bout de la barre : « à l'heure » / « −3 j » (vert), « +5 j » (orange, 4–10 j), « +12 j » (rouge, > 10 j), sur pastille pâle ; `aria-label` de la barre = étapes + écart.
- **Planning initial** : pointillés de 2 px sous la barre (au lieu d'un trait plein).
- **Lignes** : 60 px. **Correctif d'alignement** : les cellules de la colonne « Machine » faisaient 73 px (60 + marges intérieures, `content-box`) contre 61 px pour les lignes de barres — le décalage s'accumulait vers le bas. `box-sizing: border-box` sur les lignes et regroupements des deux colonnes : 60 / 34 px exacts, et la ligne « aujourd'hui » descend jusqu'en bas.
- **Légende** : segments d'étape, planning initial, aujourd'hui, dates prévisionnelles, paliers d'écart.
- Vérifié : rendu statique clair/sombre, alignement mesuré (positions identiques ligne à ligne). Pas testé dans l'appli connectée.
- Fichiers : components/GanttView.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v185 — Panneau Manager, thème mixte, couleur des titres, camemberts animés, droits des admins

- **Panneau des sous-pages (Manager)** (`ManagerNav.js`) : le nom de la page est lui-même le lien ; plus de bouton « Ouvrir » (les sous-pages restent listées dessous).
- **Thème Ardoise mixte** (`theme.js`) : clair inchangé ; sombre = celui de l'ex-thème Atelier (accent `#F4D35E` / encre `#F7DE84`, menu marine `#0B2440` à repère or via `navTokens`). Thème par défaut = `marine` ; **nouvelle clé `localStorage` `enogia_theme3`** (l'ancienne `enogia_theme2` valait « controle » pour tous ceux qui ont ouvert la bêta). « Salle de contrôle » reste au choix.
- **Couleur du trait sous le titre** (`PageHead` prop `accent`, `App.js`) : Liste marine, Gantt or, Calendrier vert forêt, Modifications brun sable, Commentaires magenta, Tests bleu clair ; accueil orange.
- **Vue d'ensemble** (`DashboardSummary.js`, `styles.css`) : cartes en cascade (90 ms), anneaux Recharts dessinés l'un après l'autre (600 ms, départ 120 ms + 120 ms par carte), total au centre de l'anneau en Cabinet Grotesk 800 avec petit rebond, lignes de légende en cascade (40 ms), part survolée légèrement agrandie ; **total d'en-tête en gras** (il ne l'était pas, contrairement au titre). Exception assumée à la règle 150–300 ms, à la demande de Gabriel (« effets plus poussés »).
- **Droits** (`roles.js`, `App.js`, `ManagerPanel.js`) : `isSuperAdmin()` = propriétaire **ou** admin → Réglages, suppressions, modification des fiches projet, rapport CODIR, turbines, puces… ouverts aux admins ; nouveau `isOwner()` = propriétaire seul → onglet Cash in, lien vers le Cash in depuis la fiche, lecture du Cash in complet et publication de la copie réduite (inchangé pour les admins : copie réduite en lecture seule), copie des données vers la bêta, lignes de nouveautés « réservées ». Le PIN reste demandé pour les suppressions. **À vérifier côté Firestore** : si les règles de sécurité réservent certaines écritures ou suppressions à l'adresse du propriétaire, elles refuseront encore les admins (l'interface les autorise désormais).
- Fichiers : roles.js, theme.js, App.js, styles.css, components/{ManagerNav,ManagerPanel,SharedUI,HomeView,DashboardSummary}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v186 — Page Tests par semaine (maquette validée)

- **Vue « Par semaine »** (`TestsTab.js`, `WeekBoard` + `TestCard`), nouvelle vue par défaut : trois colonnes (cette semaine, semaine prochaine, dans 2 semaines, n° de semaine ISO) ; une carte par machine dont la période de tests (`tests` → `testsFin`) touche la semaine, rangée dans la première semaine concernée. Carte : plaque PJ, présence client/NOBO, dates, projet, avatars des testeurs, « Sans testeur » / « Conflit » / « En retard », barre et compteur « faits / à réaliser ». Liseré gauche : rouge (sans testeur ou en retard), or (en cours), vert (tout fait). Les machines dont la période est passée sans que tout soit fait restent dans la 1re colonne (« En retard »). Case « Seulement mes tests » pour les testeurs.
- **Volet de détail** à droite (collant) : la fiche existante (`FatSheet`, mode `panel`) — infos, testeurs et dates, présence, puis une **checklist** (`Checklist`) des seuls tests retenus avec une case « fait » ; « Modifier la liste des tests » (admins) réaffiche tout le catalogue pour choisir les tests à réaliser. Commentaires par test et test libre conservés. Testeurs : consultation.
- **Onglets** : Par semaine / Par testeur / Catalogue (admins). L'ancienne liste de fiches dépliables est retirée ; un clic sur une barre du planning des testeurs ouvre la machine dans la vue par semaine.
- **Données** (`testPlan.js`) : nouveau champ `plans[pj].done = { interne: [ids], client: [ids], nobo: [ids] }` dans le document Tests existant ; helpers `doneIds`, `toggleDone`, `progressOf` (+2 tests). Rétrocompatible, aucune migration ; pas de nouvelle clé `localStorage`.
- Vérifié : rendu statique clair/sombre, build (13 avertissements existants), 115 tests, contraste 0 échec. Pas testé dans l'appli connectée.
- Fichiers : testPlan.js(+test), components/TestsTab.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v187 — Les testeurs renseignent leurs tests, validation forcée, gamme, titres

- **Statut par test** (`testPlan.js`) : `plans[pj].st = { interne: { idTest: "wip"|"ok"|"ko" } }` et `plans[pj].stBy = { interne: { idTest: { by, at } } }` (nom et horodatage, pour la future fiche PDF). « Fait » = réussi ou échec ; `progressOf` renvoie aussi `ok`, `ko`, `wip`. Les listes `plans[pj].done` de la V186 (non publiée) restent lues comme « réussi ». +2 tests.
- **Droits** (`TestsTab.js`) : le testeur affecté à une machine renseigne le statut et les commentaires de ses tests (sélecteur À faire / En cours / Réussi / Échec) ; le choix des tests et des testeurs reste aux admins. L'écriture passe par le même document `planning/tests` : **à vérifier côté règles Firestore** que les testeurs (non admins) ont le droit d'y écrire, sinon leur enregistrement échouera avec un message.
- **Validation forcée** (admins) : `plans[pj].forced = { by, at }`, proposée dans le volet quand la période de tests est terminée ; la carte passe « Validé (forcé) » (liseré vert), sort de « En retard » et de « Sans testeur ». Annulable.
- **Cartes** : gamme affichée (pastille) ; pastille « N échecs ». Volet : gamme à côté du nom du projet.
- **Étiquettes** de la fiche (PJ, ORC, Certification, FAT client…) : Cabinet Grotesk 500 grise au lieu de Satoshi gras ocre.
- **Titres** : `PageHead` 32–44 px (au lieu de 28–36) ; le titre « Tests (FAT) » répété sous l'en-tête de la page Tests est retiré.
- Pas de nouvelle clé `localStorage`, pas de migration.
- Vérifié : rendu statique (vue testeur), build (13 avertissements existants), 117 tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : testPlan.js(+test), components/{TestsTab,SharedUI}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v188 — Accueils par rôle, personnes et rôles, notifications d'affectation, Google Agenda, police des étiquettes

- **Profils** (`src/profiles.js`, nouveau) : document Firestore `planning/profiles` (bêta `beta_profiles`, ajouté à `BETA_DOCS`) : `{ byEmail: { [userKey(email)]: { email, name, role, pjs:[], chefs:[] } } }`. `role` = `direction` | `cdp` | `testeur` | `atelier` | `""` (automatique : propriétaire → direction, testeur de la liste → testeur, nom sur des fiches → chef de projet). `chefs` = noms de chef de projet des fiches → tous leurs PJ, y compris les futurs. Lu par tous les comptes connectés, écrit depuis le Manager. La règle générale `planning/{docId}` couvre ce document (comme les autres).
- **Manager › Réglages › Personnes et rôles** (`components/PeopleRoles.js`, nouveau) : liste des comptes connus (et ajout par e-mail), rôle, PJ un par un ou par chef de projet.
- **Accueil** (`HomeView.js` + `components/RoleHome.js`, nouveau) : blocs validés — testeur (tests du jour avec avancement, fiches à signer, sa semaine, ses remarques ; sans les 4 grands chiffres) ; chef de projet (PJ et retards, jalons des 3 semaines, FAT client/NOBO à venir, mentions) ; direction (tests : en test, sans testeur, échecs, en retard, conflits ; turbines : critiques, en retard, à communiquer ; raccourci Cash in ; alertes ; charge atelier sur 4 semaines ; postes de test ; départs ; parcours) ; chef d'atelier (arrivées et départs de la semaine, postes de test). Sans rôle : l'accueil d'avant (« Général », personnalisable). Les admins ont un sélecteur « Mon accueil / Direction / Chef de projet / Testeur / Chef d'atelier / Général » (`localStorage` **`enogia_home_role_<email>`**). Pas de fond (choix de Gabriel).
- **Cloche** (`MentionBell.js`) : nouvelles affectations aux tests depuis le dernier « Vu » (`localStorage` **`enogia_assign_seen_<email>`**), avec « Ajouter à mon agenda ». Les affectations portent désormais `by` / `at` (`assignTester`, `assignmentsSince`) ; celles d'avant la v188 ne notifient pas.
- **Google Agenda** (`src/gcal.js`, nouveau) : lien « nouvel événement » prérempli (journée entière, période de tests, testeurs invités, lieu). Aucune clé d'API : l'événement s'ouvre dans le compte Google de la personne, qui clique « Enregistrer » pour envoyer les invitations. Bouton « Inviter les testeurs (Google Agenda) » sur la fiche de tests (admins).
- **Police des étiquettes** : IBM Plex Sans (Google Fonts, `public/index.html`), jeton `T.fontLabel` ; étiquettes de la fiche de tests, pastilles des cartes, sélecteur de statut.
- +2 tests (119). Vérifié : rendu statique des 4 accueils et du réglage, build (13 avertissements existants), contraste. Pas testé dans l'appli connectée.
- Fichiers : profiles.js, gcal.js, testPlan.js(+test), theme.js, App.js, public/index.html, components/{HomeView,RoleHome,PeopleRoles,MentionBell,ManagerPanel,TestsTab}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v189 — Tests : pop-up central, calendrier refait, fiche PDF signée (maquettes validées)

- **Pop-up central** (`TestsTab.js`, `TestDialog`) : le tableau par semaine passe en pleine largeur ; un clic sur une carte ouvre la fiche au centre (fond assombri, entrée 200 ms fondu + montée, Échap / clic à côté pour fermer, défilement de la page bloqué) : plaque, gamme, projet, période, 4 chiffres (avancement, réussis, échecs, en cours), barre d'avancement, puis la fiche (validation forcée, testeurs, présence, tests, signatures). Survol des cartes : léger soulèvement (transform). `prefers-reduced-motion` respecté (`styles.css`, bloc v189).
- **Calendrier des tests** (`TesterTimeline`, onglet « Par testeur ») : 10 jours ouvrés (2 semaines, navigation par 2 semaines), une ligne par testeur ; barres colorées (interne or, client bleu clair, NOBO couleur NOBO) avec PJ, gamme et « faits / total » ; chevauchement encadré orange ; ligne « Sans testeur » en pointillés rouges (hors validations forcées). **Glisser-déposer** (admins) : une barre lâchée sur un testeur l'affecte (depuis un autre testeur, la machine change de testeur).
- **Signatures** (`Signatures`, `SignaturePad`) : « Réalisé par » = chaque testeur affecté (il ne signe que pour lui) ; « Vérifié par » = l'admin connecté ; signature au doigt ou à la souris (pointer events, repère 300 × 100, tracés compacts). **Stockage** : le tracé va dans un document par PJ, `planning/testsign_<PJ>` (bêta `beta_testsign_<PJ>`) via `signApi` (`App.js`), pour ne pas alourdir `planning/tests` ; `plans[pj].signs = { "t:<id>" | "v:<nom>": { name, fn, at } }` garde l'état « signé ». L'accueil testeur « Fiches à signer » ne montre plus que celles qu'il n'a pas signées. Règle Firestore : la règle générale `planning/{docId}` couvre ces documents.
- **Fiche PDF** (`src/testReport.js`, nouveau) : procès-verbal d'après « Template Word CdC » — bandeau ENOGIA du modèle (`public/report/cdc-banner.jpg`, + `cdc-logo.png`), identification (document, projet, gamme, client, chef de projet, période, présence, début / fin des saisies, certification, testeurs, validation forcée), compteurs, tableau des tests par partie (résultat, par, date · heure, commentaire), tableau de validation Nom / Fonction / Visa (signatures, case Client / NOBO à signer sur papier), pied de page société. Ouverte dans un nouvel onglet : « Imprimer / Enregistrer en PDF ».
- Pas de nouvelle clé `localStorage`. Vérifié : rendu statique du pop-up, du calendrier et de la fiche PDF ; build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée (signature au doigt à essayer sur tablette).
- Fichiers : testReport.js, testPlan.js, App.js, styles.css, public/report/cdc-banner.jpg, public/report/cdc-logo.png, components/{TestsTab,RoleHome}.js, releaseNotes.js, releaseCatalog.js(+test).

## v190 — Fiches projet par chef de projet (maquette A) et fiche PJ de la Liste redessinée (maquette B)

- **Fiches projet** (`ManagerFiche.js`) : la liste de gauche se regroupe « Par chef » (défaut), « Tous » ou « Mes PJ » (PJ associés dans Personnes et rôles + ceux à votre nom ; `localStorage` **`enogia_mlist_group`**). Chaque groupe a un en-tête collant (replier / déplier, nombre de PJ, « N en retard »). Un clic sur le nom du chef affiche **tous ses projets en cartes** (`ChefOverview`) à la place de la fiche : étape, gamme, pays, écart, prochain jalon, avancement ; en-tête avec le nombre de projets, en cours, en retard, FAT client / NOBO à venir. Un clic sur une carte ou une ligne ouvre la fiche. `profiles` est passé de `ManagerPanel` à `ProjectFileManager`.
- **Fiche PJ de la Liste / Gantt / Calendrier** (`ProjectModal.js`, volet et pop-up) : en-tête sur une ligne (plaque, état, gamme, projet ; pays, chef, n° de série, présence, « Modifier » dessous) ; **parcours en 5 étapes** (Arrivée, Production, Tests, Fin prod, Départ — étapes atteintes en couleur pleine, étape en cours encadrée, écart au départ) à la place des 4 barres ; **4 chiffres clés** (prochain jalon, écart initial, client / NOBO, commentaires) ; aperçu du dernier commentaire (clic → onglet Commentaires) ; calendrier des mois inchangé ; **barre d'actions collée en bas** (Commenter, Déclarer un retard, Fiche synthèse) ; le bouton « Fiche synthèse » quitte l'en-tête.
- Pas de nouvelle donnée Firestore. Vérifié : rendu de la liste regroupée + vue d'ensemble (rendu client jsdom) et du volet ; build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : components/{ManagerFiche,ManagerPanel,ProjectModal}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v191 — Menus repliés, accueil réglé par le super admin, Cash in à l'accueil, chefs multiples, EPC, expédiées masquées

- **Menu principal** (`App.js`) : réduit (64 px) par défaut, il s'ouvre **par-dessus** la page au survol ou au clavier (délai 120 ms, fermeture 180 ms) ; le bouton du bas l'épingle ouvert. Nouvelle clé `localStorage` **`enogia_nav_pin`** (remplace `enogia_nav_min`, ignorée). Dans le Manager : même comportement.
- **Menu du Manager** (`ManagerNav.js`, `useRailCollapsed`) : réduit par défaut (icônes + sous-pages au survol) ; « agrandir » l'épingle. Nouvelle clé **`enogia_manager_rail_pin`** (remplace `enogia_manager_rail_min`).
- **Accueil** (`HomeView.js`) : plus de sélecteur « Mon accueil / Direction / … » ; le rôle vient du profil (Manager › Réglages › Personnes et rôles), et le super admin coche pour chaque personne **les blocs de son accueil** (`profiles.byEmail.*.blocks`, absent = tous ; `ROLE_BLOCKS`, `blockOn` dans `profiles.js`). La clé `enogia_home_role_<email>` n'est plus lue.
- **Cash in sur l'accueil direction** (`RoleHome.js`, `cashOverview` dans `cashinLink.js`, +1 test) : encaissé, facturé en attente, en retard de paiement, à facturer, attendu sous 30 jours (hors EPC), et les 3 paiements les plus en retard. Lit le Cash in déjà chargé par l'appli pour le propriétaire (aucune nouvelle lecture). Avant : simple raccourci, d'où « pas d'info ».
- **Plusieurs chefs de projet / EPC / chef ORC** (`pjMeta.js` : `chefsOf`, `isEpc`, `EpcTag` ; `components/ChefsEpc.js`, nouveau) : nouveaux champs de fiche dans `planning/pjMetaOverrides` : `chefsExtra:[noms]`, `epc:true`, `chefOrc:"nom"`. Saisie dans « Modifier » de la fiche PJ (Liste / Gantt / Calendrier) et « Chefs / EPC » dans l'en-tête de la fiche projet du Manager (super admin). Pastille **EPC · chef ORC** sur la fiche, la liste du Manager, la vue d'ensemble d'un chef et la colonne PJ de la Liste. Un PJ apparaît chez chacun de ses chefs (regroupement par chef, « Mes PJ », accueil chef de projet, profils, filtre Chef de la Liste, liste des chefs connus).
- **Machines expédiées** : masquées de base dans la liste des fiches projet du Manager (case « Expédiées »). Liste, Gantt, Calendrier (filtre État) et Tests les masquaient déjà.
- **Camemberts** (`DashboardSummary.js`) : total au centre retiré.
- Vérifié : build (13 avertissements existants), 120 tests, contraste ; rendu de la fiche EPC et de l'accueil direction avec Cash in. Pas testé dans l'appli connectée.
- Fichiers : App.js, pjMeta.js, profiles.js, cashinLink.js(+test), components/{ChefsEpc,HomeView,RoleHome,PeopleRoles,ManagerNav,ManagerFiche,ProjectModal,TableView,DashboardSummary}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v192 — Palette d'état A, étiquettes Client / NOBO, palette des camemberts (choix de Gabriel)

- **États** (`pjMeta.js`, `ETAT_META`) : Non commandée `#D62839`, Non désignée `#C77DFF`, Fabrication FNR `#E76F51`, Stockage externe `#8D99AE`, Montage méca `#1D3557`, Montage élec `#48CAE4`, Tests `#FFB703`, Packaging `#2A9D8F`, Expédiée `#2D6A4F`, Slot libre `#CED4DA`. Fonds et textes toujours dérivés par `etatColors()` ; en sombre, la barre / le point est désormais éclairci jusqu'à 3:1 sur la surface (`visibleOn`) — un marine foncé disparaissait. Les états créés dans Réglages gardent leur couleur. Les couleurs d'étape (Gantt, calendrier, accueil) ne changent pas.
- **Présence** (`PresenceChip`, `PRESENCE_META`) : étiquette d'atelier — fond de carte, filet, liseré gauche bleu acier `#457B9D` (client) / rouge `#C1121F` (NOBO), icône personne / bouclier, libellé IBM Plex Sans et date ; « Client + NOBO » = deux étiquettes. `bg` / `ink` de `PRESENCE_META` ajustés aux nouvelles teintes (rapport CODIR, tests, Manager).
- **Camemberts** (`DashboardSummary.js`) : palette catégorielle `#4E79A7 #F28E2B #E15759 #76B7B2 #59A14F #B07AA1 #EDC948 #FF9DA7 #9C755F` pour pays et chefs ; « État » suit la nouvelle palette d'état.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : rendu des états et des étiquettes en clair / sombre, build (13 avertissements existants), 120 tests, contraste 0 échec.
- Fichiers : pjMeta.js, components/DashboardSummary.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v193 — Cash in intégré au site, étape 1 (maquette validée)

- **Manager › Cash in** (`components/CashInNative.js`, nouveau) : la page n'est plus `public/cashin.html` dans un cadre. En haut : état d'enregistrement, Liaisons avec l'ordo, Sauvegarde JSON, Importer un fichier… (reprise JSON, comme avant), **Exporter en Excel**, « Ancienne page ». Chiffres clés (encaissé, facturé en attente, en retard, reste à facturer, attendu sous 30 j — hors EPC, `cashOverview`). **À traiter** : paiements en retard, factures à émettre en retard, échéances dans les 15 j (clic → volet). Onglet **Jalons** : recherche (PJ, jalon, n° de facture, commentaire, nom du projet), filtre par statut, « Masquer les payés » (par défaut), « Masquer EPC », groupes par PJ repliables (encaissé / montant du projet, « ＋ jalon »), « ＋ PJ ». **Volet** à droite : jalon, montant, délai, n° de facture, dates de facture (initiale, prévue, émise) et de paiement (initial calculé, prévu, reçu), EPC, commentaire, causes (lecture), nom et montant du projet, « Marquer payé aujourd'hui », suppression en deux clics. Onglets Projets / Cash par mois / Écarts : étape 2 (renvoi vers l'ancienne page).
- **Règles de calcul** (`src/cashinModel.js`, nouveau, +4 tests) : reprises à l'identique de l'ancienne page (`applyEdit` : délai de 30 j par défaut, facture prévue = initiale, encaissement prévu = facture + délai, encaissement initial recalculé, statut dérivé). **Enregistrement** : document entier `planning/cashin`, 500 ms après la dernière modification, validé (`validateCashin`, taille ≤ 900 Ko) — même forme qu'avant ({ rows, labels, totals, owners, updatedAt }), rien à migrer. Une modification venue d'ailleurs n'écrase pas une saisie en cours.
- **Export Excel** : ExcelJS 4.4.0 chargé à la demande (cdnjs, comme l'ancienne page), feuilles « Suivi cash in » et « Synthèse PJ ».
- **Ancienne page** : toujours disponible (bouton « Ancienne page », `localStorage` **`enogia_cashin_legacy`** ; « Version intégrée » pour revenir). À retirer après l'étape 2.
- Vérifié : rendu de l'onglet (jsdom) et parcours « ouvrir un jalon → Marquer payé → enregistrement » ; build (13 avertissements existants), 124 tests, contraste. Pas testé dans l'appli connectée avec vos vraies données.
- Fichiers : cashinModel.js(+test), components/{CashInNative,CashInTab}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v194 — Cash in intégré au site, étape 2 : Projets, Cash par mois, Écarts

- **Calculs** (`src/cashinModel.js`, +3 tests) repris de l'ancienne page : `groupStats` (payés, encaissé, facturé en attente, reste à facturer, prochain encaissement), `punctual` (tenue de la date vs encaissement initial), `monthKeys` / `monthly` (initial vs réel + actualisé par mois), `matrixItems` / `monthRange` (PJ × mois), `retard` / `retardFact`, les 6 indicateurs `ECARTS`, `ecartGroups` (mois, semaine, PJ, CdP, jalon ; moyenne ou pire écart) et `ecartKpis`.
- **Vues** (`components/CashInViews.js`, nouveau), branchées dans `CashInNative.js` :
  - **Projets** : une ligne par PJ (jalons payés, montant du projet dont EPC, encaissé, facturé en attente, reste à facturer, prochain encaissement, barre encaissé / facturé), total ; clic → onglet Jalons filtré sur le PJ.
  - **Cash par mois** : initial vs réel et actualisé (encaissé + prévu), écart, tenue des dates ; mois passés regroupés par année (dépliables), « Sans date » ; clic sur un mois → jalons « réel et actualisé » et « prévu au départ ». **Cash par PJ et par mois** : tableau en k€ (vert = reçu, gris = prévu, mois en cours encadré), clic sur une case ou un total → jalons concernés.
  - **Écarts** : 4 chiffres clés (retard moyen de paiement, % payés en retard, glissement moyen des encaissements, plus gros retard), barres divergentes par indicateur / regroupement / mesure (clic → jalons), détail par PJ et par jalon des 6 écarts.
  - Un clic sur un jalon, dans n'importe quelle liste, l'ouvre dans l'onglet Jalons avec son volet.
- L'ancienne page reste accessible (« Ancienne page ») le temps de comparer ; à retirer quand vous l'aurez validé.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : rendu et parcours des trois onglets (jsdom), build (13 avertissements existants), 127 tests, contraste. Pas testé avec vos vraies données.
- Fichiers : cashinModel.js(+test), components/{CashInViews,CashInNative}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v195 — Menu à la flèche, légende des camemberts, signature en image, chefs libres, accueil en grille, Cash in au format artefact

- **Menu principal** (`App.js`) : toujours en mini-barre (64 px) ; plus d'ouverture au survol (il fallait garder la souris 1 s dessus). La flèche du bas ouvre le menu complet **par-dessus** la page ; il se replie quand on choisit une page, quand la souris le quitte (350 ms) ou avec Échap. La clé `enogia_nav_pin` n'est plus utilisée.
- **Camemberts** (`DashboardSummary.js`) : légende en grille — colonne des noms à la largeur du plus long (18 caractères max), chiffre juste après au lieu d'être rejeté à droite ; total du bloc collé au titre.
- **Fiche PDF des tests** (`testReport.js`) : plus de « Client » dans l'identification, plus de « Vérifié par » ni de case Client / NOBO ; tableau « Signatures » = un « Réalisé par » par testeur affecté, avec le nom et la fonction saisis et l'**image** de la signature.
- **Signature** (`TestsTab.js`, `Signatures` / `SignForm`) : le testeur (ou un admin) saisit Nom, Fonction et dépose une image PNG / JPG de sa signature, réduite à 360 × 120 px (PNG, ≤ 150 Ko) et stockée dans `planning/testsign_<PJ>` (`{ name, fn, at, img }`) ; « Remplacer la signature » possible. Les anciennes signatures tracées (`paths`) s'impriment toujours. Le bloc de tracé à la souris est retiré.
- **Chef de projet** (`ProjectModal.js`, « Modifier ») : champ libre avec la liste des chefs connus en suggestion (au lieu d'une liste fermée) ; les « autres chefs » l'étaient déjà.
- **Accueil** (`RoleHome.js`, `styles.css`) : tuiles en grille (`.enogia-home-grid`, colonnes de 300 px min., remplissage dense) ; listes longues (tests du jour, ma semaine, mes PJ, arrivées et départs, alertes) sur 2 colonnes à partir de 980 px. Apparition : fondu + montée de 12 px et léger zoom, 420 ms, cascade de 70 ms (exception assumée à la règle 150–300 ms, à la demande de Gabriel) ; `prefers-reduced-motion` respecté.
- **Cash in** (`CashInTab.js`) : le format de l'artefact (page `public/cashin.html` dans le site) est de nouveau affiché par défaut ; « Nouvelle présentation » ouvre la version refaite (V193-V194), « Format artefact » y revient. Nouvelle clé `localStorage` **`enogia_cashin_format`** (`artefact` / `nouveau`), qui remplace `enogia_cashin_legacy`.
- Vérifié : build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée (dépôt d'une image de signature à essayer).
- Fichiers : App.js, styles.css, testReport.js, components/{DashboardSummary,TestsTab,ProjectModal,RoleHome,CashInTab,CashInNative}.js, releaseNotes.js, releaseCatalog.js(+test).

## v196 — Espace Manager réorganisé (maquette validée)

- **Un seul menu** (`App.js`, `ManagerPanel.js`) : sur ordinateur, le rail du Manager n'est plus affiché ; `ManagerPanel` publie ses rubriques (`onNav` → état `mgrNav` d'App) et le menu du site les affiche à la place des pages du planning (icônes en mini-barre, libellés quand on l'ouvre avec la flèche), avec « Revenir au planning » en haut. En quittant le Manager, le menu redevient celui du site. Sur téléphone, le rail horizontal reste.
- **En-tête commun** à toutes les sous-pages : titre de la rubrique, une phrase de description (`PAGE_DESC`), à droite « Plein écran » (Fiche projet), « Filtres · N » (KPI et Suivi) et « Aller à… Ctrl K ». Le fil d'Ariane est retiré.
- **Sous-pages en onglets soulignés** sous le titre (KPI : Synthèse, Dérives, Charge, Avancement, Retards ; Suivi ; Réglages…), défilables horizontalement si besoin.
- **Filtres** (Statut, Gamme) repliés dans le bouton « Filtres », qui affiche le nombre de filtres actifs.
- **Planning initial** : la tuile (état, import initial, ajout de PJ) passe en haut de **Réglages › Imports**.
- **Fiche projet** : la liste se replie en languette verticale « Projets · N » (44 px) ; la fiche prend alors toute la largeur. (Le mode « mini-liste » de numéros est remplacé par cette languette.)
- **Règles communes** : contenu du Manager limité à 1 440 px de large.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : rendu de l'espace Manager (jsdom : menu publié, titre, phrase, onglets), build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : App.js, components/{ManagerPanel,ManagerFiche}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v197 — Thème unique, Manager pleine largeur, tests compacts, Liste sans point de dérive, EPC → chef ORC

- **Thème unique** (`theme.js`) : `THEMES` ne contient plus que `marine` (libellé « ENOGIA ») — clair = Ardoise, sombre = ex-« Salle de contrôle » ; `navTokens` : menu clair en clair, menu ardoise très sombre à repère or en sombre. Le choix de thème disparaît du sélecteur (`ThemePicker`), il reste clair / sombre. Une ancienne préférence `controle` retombe sur le thème unique. `check:contrast` : 367 vérifications (1 thème), 0 échec.
- **Accueil** : la phrase du jour tient sur une ligne (taille 18–28 px, plus de largeur max) ; les montants des tuiles ne passent plus à la ligne (« € » collé au nombre, tuile Cash in en colonnes de 150 px min.).
- **Manager** : plus de largeur max (pleine largeur) ; règles communes dans toutes les sous-pages (`styles.css`, `.enogia-mgr-main`) — en-têtes de tableau 12 px gris, casse normale, collés en haut au défilement ; lignes ≥ 36 px ; chiffres tabulaires ; filets de 1 px ; grilles au pas de 12 px.
- **Tests** (`TestsTab.js`, `TestCard`) : chaque semaine est une carte, chaque machine une ligne compacte (≈ 44 px) — plaque, gamme, projet, dates ; puis testeurs, présence, signaux (sans testeur, en retard, échecs, conflit, validé), barre et « faits/total » à droite. Colonnes de 300 px min.
- **Liste** (`TableView.js`) : le point de dérive à côté du PJ est retiré (l'écart est déjà affiché dans la colonne Départ) ; l'étiquette de l'import (nouveau / modifié) reste.
- **EPC** (`pjMeta.js`, `chefsOf`) : pour un projet EPC avec un chef de projet ORC, c'est lui qui figure dans les listes, regroupements par chef, filtres et accueil, à la place du chef classique (les autres chefs restent).
- Vérifié : rendu de la page Tests en clair / sombre, build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : theme.js, pjMeta.js, styles.css, App.js (version), components/{ThemePicker,HomeView,RoleHome,ManagerPanel,TestsTab,TableView}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v198 — Cash in : le grand tableau modifiable de l'artefact, reconstruit dans le site

- **Onglet Jalons** (`components/CashInGrid.js`, nouveau, branché dans `CashInNative.js`) : mêmes colonnes que l'artefact — Jalon · Montant · % · EPC | **Prévu au départ** (facture, délai, encaissement calculé) | **Prévu, actualisé** (facture, encaissement) | **Réel** (facture émise, paiement client) | Statut · Commentaire · ✕. Toutes les cellules se modifient sur place (texte et nombres à la sortie du champ, dates et cases à cocher tout de suite), avec les règles de calcul de l'artefact (`cashinModel.applyEdit`). En-têtes collés en haut, colonne Jalon collée à gauche, tableau défilant (hauteur de l'écran).
- **Ligne de groupe par PJ** : numéro modifiable (renomme le PJ : jalons, nom, montant du projet et chef suivent ; refusé si le numéro existe), nom du projet, montant du projet, chef de projet (`owners`, avec la liste des chefs connus), « PJ EPC » (tous les jalons du PJ), encaissé / total et %, « ＋ jalon », repli.
- **Commentaire** : la cellule ouvre le volet du jalon (commentaire, causes, « Marquer payé aujourd'hui », suppression). Suppression aussi depuis la colonne ✕ (deux clics).
- **Affichage par défaut** (`CashInTab.js`) : le Cash in du site (avec ce tableau) ; « Ancienne page » ouvre toujours `public/cashin.html` ; clé `enogia_cashin_format` (`artefact` pour garder l'ancienne page).
- Données inchangées (`planning/cashin`, même forme). Vérifié : rendu du tableau et parcours « Commentaire → Marquer payé », renommage d'un PJ, enregistrement (jsdom) ; build (13 avertissements existants), tests, contraste. Pas testé avec vos vraies données.
- Fichiers : components/{CashInGrid,CashInNative,CashInTab}.js, styles.css, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v199 — Liste : détail déplié sous la ligne (maquette A validée)

- **Liste** (`TableView.js`) : un clic sur une ligne insère, juste dessous, une ligne de détail (`.enogia-row-detail`, pleine largeur visible, 1 100 px max, collée à gauche au défilement horizontal) ; un second clic, la croix ou Échap la replie ; une seule ligne ouverte à la fois ; la page fait défiler jusqu'au détail. **Le volet de droite et le pop-up central sont retirés de la Liste** (la Liste prend toute la largeur ; le lien « Réduire le volet » des colonnes masquées disparaît ; clé `enogia_panelCollapsed` plus lue). Le menu « Actions » (clic droit) ouvre aussi le détail.
- **Détail** (`ProjectModal.js`, mode `embedded`) : sans fenêtre ni en-tête répété (ni plaque, ni état, ni bascule Volet / Pop-up) ; liseré de la couleur d'état à gauche ; métadonnées (pays, chefs, n° de série, présence, Modifier), parcours en 5 étapes, chiffres clés, onglets Aperçu / Commentaires / Retards (dernier commentaire en aperçu, sans le calendrier des mois), actions Commenter / Déclarer un retard / Fiche synthèse.
- Gantt et Calendrier gardent leur fiche (volet ou pop-up, au choix).
- Pas de nouvelle donnée. Vérifié : clic → détail déplié, re-clic → replié, aucune fenêtre (jsdom) ; build (13 avertissements existants), tests, contraste. Pas testé dans l'appli connectée.
- Fichiers : components/{TableView,ProjectModal}.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v200 — Fiche PDF des tests en trois pages, colonne « Terminés »

- **Fiche PDF** (`testReport.js`) : 1) **page de garde** — bandeau ENOGIA, « Procès-verbal de tests FAT », PJ et projet, gamme et période, **résultat** encadré (Conforme si tous les tests sont réussis, Non conforme s'il y a un échec, Tests non terminés sinon, Validé manuellement si la validation a été forcée) avec les compteurs, tableau « Suivi du document » (document, version A, date, objet, rédigé par, pages) ; 2) **informations de la machine** — PJ, gamme, projet, n° de série, chef de projet, pays, certification ; planning (arrivée, tests, fin de production, départ, présence) ; équipe de test (testeurs, début / fin des saisies, validation forcée) ; 3) **résultats des tests et validation** — compteurs, tableaux par partie, puis « Validation » (phrase d'attestation et signatures). Saut de page entre chaque partie à l'impression.
- **Page Tests** (`TestsTab.js`, `WeekBoard`) : 4e colonne **« Terminés »** (liseré vert) — une machine dont tous les tests retenus sont faits, ou dont la validation a été forcée, quitte les colonnes de semaine et y passe (fins de tests des 60 derniers jours, la plus récente en haut). Colonnes de 260 px min.
- Pas de nouvelle donnée. Vérifié : rendu du PDF (3 pages, « Conforme ») et de la colonne (jsdom / aperçu) ; build (13 avertissements existants), tests, contraste.
- Fichiers : testReport.js, components/TestsTab.js, App.js (version), releaseNotes.js, releaseCatalog.js(+test).

## v201 — Fiche suiveuse dans la Liste, cadres proportionnés (maquette validée, skill frontend-design)

- **Liste** (`components/RowDetail.js`, nouveau ; `TableView.js`) : le détail déplié sous la ligne devient la « fiche suiveuse » — ruban des étapes nommées (Commande, Fabrication FNR, Montage méca, Montage élec, Tests, Packaging, Expédiée) : faites = cochées sur fond vert pâle avec leur date, en cours = couleur de l'état + dates, à venir = date prévue, écart au départ en rouge ; dessous, chefs de projet (avec EPC), présence, n° de série, pays, « Modifier » (admins), dernier commentaire (clic → commentaires) ; actions **Commentaires (n)**, **Déclarer un retard**, **Ouvrir la fiche projet**, replier (Échap). Commentaires, retards et modification s'ouvrent dans un cadre sous la fiche, sans fenêtre. Hauteur ≈ 100 px fermée. `ProjectComments`, `DelayAllocations` et `EditMetaForm` sont exportés de `ProjectModal.js` pour être réutilisés.
- **Cadres proportionnés, tous écrans** (`styles.css`, sous `#enogia-main`) : marges internes de 16–20 px ramenées à 12–14 px, rayons 12 / 14 / 16 px ramenés à 10 px (pastilles inchangées) ; `CARD` à 10 px. **Manager** : grilles de graphiques en 320 px min. (au lieu de 380), graphiques en barres à la hauteur de leurs données (28 px par ligne, au lieu de 160–180 px minimum). **Point hebdo** : colonnes de 360 px min. (au lieu de 460).
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : fiche suiveuse en clair / sombre (étape en cours, commentaires ouverts sur place) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/{RowDetail,TableView,ProjectModal,ManagerPanel,ManagerParts,PointHebdo}.js, styles.css, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v202 — Fiche PJ en pop-up central, PV de debug au format du modèle Word, écrans proportionnés

- **Liste** (`RowDetail.js` : `RowDialog` ; `TableView.js`) : un clic sur une ligne ouvre la fiche **au centre** de la page — fond assombri et **flouté** (6 px), fenêtre de 860 px max, coins de 20 px, liseré de la couleur d'état en haut, ombre douce ; **entrée** 240 ms (fondu + montée de 14 px + zoom de 96,5 %) et **sortie** 180 ms avant de disparaître ; Échap, clic à côté ou la croix ferment, le focus revient à la ligne. En-tête : plaque, état, gamme, projet. Contenu : la fiche suiveuse (ruban des étapes nommées en segments arrondis, l'étape en cours légèrement surélevée ; infos ; dernier commentaire ; Commentaires / Déclarer un retard / Ouvrir la fiche projet, ouverts dans la fenêtre). Le détail déplié sous la ligne (V199–V201) est retiré.
- **PV de debug machine** (`testReport.js`, demandé : « PV de debug machine interne, à la forme du modèle Word ») : référence `PV-DEBUG-<PJ>` ; **page de garde** — grand bandeau, « PV de debug machine · PJ », projet / gamme / document interne, tableau Version · Date · Rédacteur · Objet · Pages, sommaire, pied de page société (siège, capital, Siren, Siret, APE) ; **pages suivantes** — en-tête avec le logo ENOGIA (`cdc-logo.png`) et la référence, titres numérotés (1 Informations de la machine ; 2 Résultats du debug ; 3 Validation), pied « Document / Projet / Version » en tableau. **Retirés** : l'encadré de résultat, la phrase d'attestation et les phrases au-dessus des tableaux ; les parties de tests sont en sous-titres. Bouton « PV de debug (PDF) » (`TestsTab.js`).
- **Écrans** (précisé : « pas la taille du contenu, mais bien positionné et proportionné par rapport à l'écran ») : grilles de graphiques du Manager en `minmax(min(100%, 380px), 1fr)` (remplissent la largeur), graphiques en barres ≥ 180 px, colonnes du Point hebdo à 420 px ; marges et rayons harmonisés de la V201 conservés.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : pop-up (jsdom, aperçu) et PV (aperçu des 3 pages) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/{RowDetail,TableView,TestsTab,ManagerPanel,PointHebdo}.js, testReport.js, styles.css, App.js (version), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v203 — Une seule fiche PJ (Liste, Gantt, Calendrier, accueil), qui explique l'étape et ses sous-étapes (maquette validée)

- **Fiche unique** (`components/RowDetail.js` : `RowDialog`, `PjDialog`, `PjDialogCtx`) : la Liste (`TableView.js`), le Gantt (`GanttView.js`) et App (accueil, Calendrier, cloche, recherche → `calSel`) ouvrent la **même** fenêtre ; l'ancienne fiche `ProjectModal` n'est plus utilisée par ces vues (elle reste dans le code). Fenêtre centrale floutée, 720 px, coins de 22 px ; entrée / sortie animées ; **sur téléphone (≤ 640 px) elle monte du bas** (bottom sheet) et le ruban passe sur deux lignes.
- **Contenu** : en-tête (plaque, projet, drapeau, gamme · pays, fermer) ; **anneau d'avancement** (avancement de l'étape, qui se dessine) avec le **nom de l'étape en clair et ce qu'elle signifie** + l'étape suivante (`MEANING`, une phrase par état) ; **ruban** Avant production · Montage méca · Montage élec · Tests · Packaging · Départ (faites cochées, en cours en couleur et surélevée, dates, écart au départ) — **survol ou clic d'une étape : ses sous-étapes** (reprises de `prodStages.js` : lubrification… remplissage*, tirage de câbles / pose de l'armoire / câblage, essais / FAT, RAI / carters / emballage, avec la note du remplissage) ; **mini-frise** arrivée → départ avec « aujourd'hui », départ initial en pointillés (départ − écart) et « Départ dans N jours · écart » ; **pastilles** : chefs (EPC), présence, tests « faits/total · échecs » (document Tests), cash du PJ (propriétaire seulement), turbine attribuée, n° de série, « Modifier » ; dernier commentaire ; actions Commentaires / Déclarer un retard / Ouvrir la fiche projet (ouverts dans la fenêtre).
- Les sous-étapes sont **informatives** (aucune donnée ne dit lesquelles sont faites) : pour l'étape en cours elles sont toutes marquées « en cours ».
- **App** : `PjDialogCtx` fournit le document Tests (si l'utilisateur y a accès) et les turbines aux fiches.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : fiche en clair, sombre et téléphone (jsdom + aperçu) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/{RowDetail,TableView,GanttView}.js, App.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v204 — Planificateur (propriétaire seul), modèles par gamme ; fiche PJ : sous-étapes au clic

- **Onglet « Planificateur »** (`App.js`, menu « Suivi », sous Tests) : visible et accessible **uniquement par le propriétaire** (`isOwner` ; un autre compte qui y arrive est renvoyé à la Liste). Il rebranche le module de planification déjà présent dans le dépôt (`src/planner`, inutilisé depuis la V165) : Gantt façon MS Project modifiable en direct (début, durée, travail, prédécesseurs, ordre des PJ = priorité), liens entre étapes du même PJ ou d'autres PJ (fin → début, début → début…, avec décalage en jours ouvrés), **dates imposées** pour forcer une tâche, règles « une production à la fois » / « un test au banc à la fois » qui **décalent automatiquement** les PJ suivants, charge atelier par semaine face à la capacité (personnes × heures), lissage, vues Gantt / Liste / Couloirs, onglet Modifications, annuler / rétablir, import d'un export MS Project (avec ses liens), jours fériés et fermetures du site exclus.
- **Données** : brouillon `planning/plan` (bêta `beta_plan`), enregistré automatiquement — **il ne change rien pour les autres** ; « **Publier** » (avec aperçu des changements) écrit dans `planning/current` (le planning lu par tous), garde les 8 dernières publications dans `planning/planHistory` et permet de les **annuler**, et alimente le journal des modifications. Le planning initial (figé) n'est jamais touché. Le plan n'est lu que lorsque l'onglet est ouvert. **Règles Firestore** : ces documents relèvent de la règle générale `planning/{docId}` ; pour les réserver au propriétaire côté base, ajoutez une règle comme pour le Cash in.
- **Modèles par gamme** (`Planner.js`, `TemplatesDialog`, bouton « Modèles par gamme… ») : durée (jours ouvrés) et travail (heures) de Production, Tests et Fin de production pour chaque gamme présente dans le plan ; « Proposer » = moyenne des PJ de la gamme ; « Appliquer » (une gamme ou tous les PJ) recalcule les PJ en gardant les dates imposées. Enregistrés dans le plan (`plan.templates`).
- **Fiche PJ** (`RowDetail.js`) : les sous-étapes d'une étape du ruban s'affichent au **clic** seulement (plus au survol).
- +2 tests (`src/planner/engine.test.js` : plan depuis le planning, calcul, charge, lissage, décalage d'un PJ). Vérifié : onglet et dialogue des modèles (jsdom + aperçu), build (13 avertissements existants), 129 tests, contraste. Pas testé dans l'appli connectée ; la présentation du module garde son ancien style (à rafraîchir).
- Fichiers : App.js, planner/{Planner.js, engine.test.js}, components/RowDetail.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v205 — Page Tests plus vivante : « Au banc maintenant », barre découpée test par test, derniers résultats (maquette validée)

- **Bandeau « Au banc maintenant »** (`TestsTab.js`, `BenchStrip`, en tête de la vue « Par semaine », respecte « Seulement mes tests ») : une carte par machine dont la période de tests couvre aujourd'hui, ou terminée depuis 30 jours au plus sans que tout soit fait (« en retard N j », liseré rouge). Carte : plaque, gamme, projet, « jour N / M » de la période, anneau d'avancement (faits / à réaliser), test en cours (sinon le prochain à faire), testeurs (ou « sans testeur » en rouge), barre découpée et décompte « réussis · en cours · échecs · à faire ». Une carte en pointillés annonce la **prochaine machine au banc** et sa date. Un clic ouvre la fiche de tests.
- **Barre découpée** (`SegBar`) : un segment par test retenu — réussi vert forêt, en cours or, échec rouge, à faire gris ; remplace la barre fine des cartes des colonnes et la barre du pop-up. Les segments se déroulent à l'ouverture (transform, `prefers-reduced-motion` respecté).
- **Derniers résultats** (`ResultsFeed`, à droite du bandeau, dessous sur téléphone et tablette) : les 7 derniers tests marqués réussis ou en échec sur 14 jours (d'après l'horodatage des statuts), avec le test, le PJ, le testeur et l'heure ; un clic ouvre la fiche.
- Pas de nouvelle donnée ni clé `localStorage` (lecture de `planning/tests`). Vérifié : rendu en clair, sombre et téléphone (jsdom + aperçu, pas de défilement horizontal à 375 px) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/TestsTab.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v206 — Planificateur : reprendre les dates du planning, charge complétée par gamme

- **« Reprendre les dates du planning »** (`Planner.js`, barre d'en-tête) : après confirmation, recrée le plan depuis le planning actuel (`refreshPlanFromRows` : mêmes dates qu'aujourd'hui, liens de chaîne de chaque PJ) en gardant la **capacité**, les **modèles par gamme** et le réglage des jours fériés ; les règles « un à la fois » repartent désactivées pour ne rien décaler. Annulable (Ctrl+Z). Le brouillon est enregistré ; rien ne change pour les autres avant « Publier ».
- **Charge complétée** (`engine.js`, `fillMissingHours`) : à la création du plan et à la reprise, un PJ sans heures atelier prend les heures du modèle de sa gamme (Production + Fin de production), sinon la moyenne des PJ de la même gamme qui en ont. Ces PJ sont marqués `hEst` et signalés en tête (« N PJ aux heures estimées · N PJ sans heures (hors charge) ») ; **les heures estimées ne sont jamais publiées** dans le planning, et saisir des heures efface l'estimation.
- Vérifié avec 14 PJ sur sept.–févr. : plan identique au planning (aucune modification à publier), Gantt et charge hebdomadaire avec surcharges ; +1 test (`engine.test.js`). Build (13 avertissements existants), 130 tests, contraste.
- Fichiers : planner/{engine.js, engine.test.js, Planner.js}, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v207 — Vue Tests en grand calendrier (maquette validée)

- **Grand calendrier** (`TestsTab.js`, `TestCalendar`) à la place des colonnes Kanban (« Cette semaine », « Semaine prochaine », « Dans 2 semaines », « Terminés ») : trois semaines, du lundi au vendredi, une ligne d'en-tête par semaine (n° de semaine, nombre de machines). Chaque machine est une **barre posée sur ses jours de tests** (rangée sur la première ligne libre) : n° de PJ, gamme, testeurs (ou « sans testeur » en rouge), « jour N / M » ou « en retard N j », « terminé » / « validé », et la barre découpée test par test. Une période qui commence la semaine précédente est marquée « suite ».
- **Couleurs** (jetons d'étape) : or = en cours, rouge = en retard (étalée de lundi à aujourd'hui), vert = terminé, neutre = à venir ; **contour orange** si un testeur est en conflit. **Venues client / NOBO** : pastilles d'un jour (bleu acier / rouge). **Aujourd'hui** surligné, **jours fériés** grisés (calendrier du planificateur).
- Le bandeau « Au banc maintenant » et « Derniers résultats » restent au-dessus ; « Seulement mes tests » s'applique aussi au calendrier ; un clic sur une barre ouvre la fiche de tests. Sur téléphone, les barres n'affichent que le n° de PJ.
- L'ancienne carte de colonne (`TestCard`) est retirée. Pas de nouvelle donnée ni clé `localStorage`. Vérifié : clair, sombre et téléphone (jsdom + aperçu, pas de défilement horizontal à 375 px) ; build (13 avertissements existants), 130 tests, contraste.
- Fichiers : components/TestsTab.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v208 — Planificateur : charge toujours visible, capacité par semaine, libellés, couloirs et liste réglables, mode sombre

- **Charge atelier collée en bas de l'écran** (`PlannerLoad.js`, section `.pg-load` en `position: sticky`) dans les vues Liste, Liste + Gantt, Gantt et Couloirs (en Couloirs, elle suit les couloirs) ; bouton « Réduire / Agrandir » (graphique de 150 → 78 px). Le Gantt et les couloirs prennent `100dvh − 430 px` pour laisser la place.
- **Capacité d'une semaine** (`engine.js` : `plan.capWeeks` = { lundi ISO : heures }, `setCapWeek`, `capDayFn`, `weekKeyOf`) : en mode Semaine, un clic (ou Entrée) sur une semaine du graphique ouvre « Capacité » (heures disponibles cette semaine) avec « Appliquer », « Revenir à la normale », « Fermer ». Cadre en pointillés orange et mention dans l'infobulle pour une semaine spéciale. `loadModel`, le graphique par semaine / mois et le **nivellement** utilisent cette capacité.
- **Libellés** : chaque barre du Gantt porte « PJ · nom de la tâche » (dans la barre si elle est assez large, sinon juste après, avec la durée), les jalons aussi ; la barre de synthèse d'un PJ est suivie de « PJ · projet ». Dans les **Couloirs**, le n° de PJ est écrit à côté des barres trop courtes.
- **Hauteur des couloirs** : « Serrés / Normaux / Larges » dans la barre d'outils en vue Couloirs (`ui.laneH`). **Largeur de la liste** en Liste + Gantt : poignée sur le bord droit de la liste (glisser, flèches ← →, double-clic = largeur normale ; `ui.listW`, 380 à 1 200 px) ; la colonne Tâche s'élargit, et en dessous de la largeur normale Prédécesseurs, Travail puis Fin sont masquées.
- **Mode sombre** : les styles du module étaient figés au chargement (boutons, champs, cartes, CSS) et les couloirs avaient une palette claire fixe ; ils relisent maintenant le thème à chaque rendu. Boutons actifs et « Publier » en encre / carte (lisibles dans les deux modes), flèches de liens et repères en `T.ink500` / `T.teal600`, infobulle de charge sur fond carte. Polices du site dans les couloirs (plus de Roboto).
- Clés `localStorage` : `planUi105` gagne `listW`, `laneH`, `loadSmall`. Données : `capWeeks` dans le brouillon `planning/plan` (jamais publié dans le planning).
- Vérifié : Liste + Gantt clair (liste élargie) et sombre, Gantt sombre, Couloirs serrés sombre et normaux clair (jsdom + aperçu) ; +1 test (`engine.test.js`) ; build (13 avertissements existants), 131 tests, contraste.
- Fichiers : planner/{engine.js, engine.test.js, Planner.js, PlannerGantt.js, PlannerLanes.js, PlannerLoad.js}, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v209 — Page Tests : planning des bancs en grille, Par testeur sur la même grille, catalogue en tableaux (maquette A validée)

- **Planning des bancs** (`TestsTab.js`, `BenchGrid`) à la place du grand calendrier V207, sous le bandeau « Au banc maintenant » et les derniers résultats : une **ligne par machine**, 15 jours ouvrés (3 semaines) avec la semaine en tête (« cette semaine », « semaine prochaine »), aujourd'hui surligné, jours fériés marqués. Étiquette : plaque, gamme, testeurs (ou « sans testeur » en rouge), barre découpée et « faits / total » ; barre d'état sur les jours de tests : **or** en cours (« jour N / M »), **rouge** en retard (jusqu'à aujourd'hui, « en retard de N j », 30 jours au plus), **vert** terminé / validé, **contour** = prévu ; halo orange = testeur en conflit ; **points** bleu acier / rouge = venue client / NOBO. Tri : retards, en cours, prévus, terminés. ◀ Aujourd'hui ▶ par semaine. Clic sur l'étiquette ou la barre = fiche de tests.
- **Par testeur** (`TesterTimeline`) : même grille (`GridHead`, `TrackBg`, légende, navigation), 3 semaines au lieu de 2, lignes de 36 px, couleur des barres = état des tests (plus la couleur de présence), « libre » sur une ligne vide, nombre de machines sous le nom. Inchangé : glisser une barre sur un testeur pour l'affecter, ligne « Sans testeur », ajout / modification / retrait d'un testeur.
- **Catalogue** (`CatalogView`) : un tableau par partie (interne, client, NOBO) — N°, Test, Objectifs, actions (↑ ↓ Supprimer) — en-têtes 12 px gris collés, lignes ≥ 36 px, champs sans cadre qui en prennent un au survol et à la saisie.
- Téléphone : étiquette réduite au n° de PJ, la grille défile dans son cadre (pas de défilement de la page). Pas de nouvelle donnée ni clé `localStorage`. Le calendrier V207 (`TestCalendar`, styles `.enogia-tcal`) est retiré.
- Vérifié : Par semaine, Par testeur et Catalogue en clair et sombre, Par semaine sur téléphone (jsdom + aperçu) ; build (13 avertissements existants), 131 tests, contraste.
- Fichiers : components/TestsTab.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v210 — Cash in pour les chefs de projet admins ; planning des bancs avec tous les PJ en colonnes

- **Cash in ouvert aux admins** (`roles.js` : `canCash()` = propriétaire OU admin ; `App.js` : `canCash`) : les comptes de la liste « Accès Manager » (dont les chefs de projet Clément et Myy) ont l'onglet Manager › Admin › Cash in, lisent et écrivent le document complet (`planning/cashin`, `planning/cashinLinks`, préfixe `beta_` en bêta), voient la pastille cash dans la fiche PJ et le **bloc Cash in sur leur accueil** (direction et maintenant **chef de projet** : bloc `cash` ajouté aux blocs du rôle, décochable dans Personnes et rôles). Ils ne passent plus par la copie réduite `cashinShared` (toujours publiée pour compatibilité).
- **À faire par Gabriel — règles Firestore** : aujourd'hui les documents Cash in sont réservés au propriétaire. Pour que les admins puissent écrire, ouvrez-les aux adresses de `planning/managerEmails` (champ `emails`), par exemple :
  `match /planning/{d} { allow read, write: if d in ['cashin','cashinLinks','beta_cashin','beta_cashinLinks'] && (request.auth.token.email in ['<propriétaire>'] || request.auth.token.email in get(/databases/$(database)/documents/planning/managerEmails).data.emails || request.auth.token.email in get(/databases/$(database)/documents/planning/beta_managerEmails).data.emails); }`
  (à fusionner avec vos règles existantes). Sans cela, l'onglet s'ouvre mais l'enregistrement échoue pour eux.
- **Cash in allégé** (`CashInNative.js`, `CashInTab.js`) : retrait de « Sauvegarde JSON », « Importer un fichier… » / « Reprendre un fichier… » et de la mention « Réservé au super admin. Données : document … ». L'export Excel reste.
- **Planning des bancs** (`TestsTab.js`, `BenchGrid`) : **tous les PJ** en cours (non expédiés) ayant une période de tests, chacun sur sa ligne, même hors des 3 semaines (« tests le 07/12 → » à droite, « ← terminé (…) » à gauche) ; case « PJ sans période (N) » pour ajouter les autres. À gauche, de vraies **colonnes séparées avec en-tête** : PJ · Gamme · Testeur · Client (point + date) · NOBO (point + date) · Tests (barre + faits / total). Sur tablette, colonnes plus étroites ; sur téléphone, PJ · Testeur · Tests. La grille défile dans son cadre (en-tête collé).
- Vérifié : grille en clair et sombre (jsdom + aperçu) ; build (13 avertissements existants), tests, contraste.
- Fichiers : roles.js, App.js, profiles.js, components/{CashInNative,CashInTab,ManagerPanel,RowDetail,HomeView,RoleHome,TestsTab}.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v211 — Planificateur : nouveaux PJ et tâches, ordre des tâches, Packing, 2 bancs, liens en deux clics, navigation

- **« ＋ Nouveau PJ »** (`Planner.js`, `NewPjDialog` ; `engine.js`, `newPjPlan`) à la place du champ « Ajouter un PJ » (qui créait un PJ vide quand il n'était pas dans le planning) : n° (liste des PJ du planning absents du plan → leurs dates sont reprises), projet, gamme (durées / heures préremplies par le modèle de la gamme), arrivée ; tâches Production (atelier, durée, heures), Tests (Banc 1 / 2, testeur), Packing (atelier) et **tâches supplémentaires** (nom, phase, durée, heures, ressource). Le tout enchaîné Arrivée → Production → … → Packing → … → Départ, et placé dans les ordres de passage.
- **« ＋ Tâche à PJ… »** (`TaskDialog`, `addPhaseTask`) : tâche libre avec phase (Production / Tests / Packing), ressource (Atelier, Testeur à désigner, un testeur nommé), durée, heures, « Après » (lien fin → début). Une tâche faite par l'atelier compte ses heures dans la **charge**. Les ressources s'affichent sur la ligne de chaque tâche.
- **Ordre des tâches** : poignée ⋮⋮ sur chaque ligne de tâche, glisser sur une autre tâche du même PJ (`p.seq`, `moveStepOrder` ; ordre d'affichage, les liens ne changent pas).
- **Packing** : « Fin de production » est renommée Packing dans tout le planificateur (même étape `finProd`).
- **2 bancs de tests** : chaque ligne Tests porte « Banc 1 / Banc 2 » (clic pour changer ; `steps.tests.banc`) ; la règle devient « Un test à la fois **par banc** » (une file d'attente par banc) ; « Répartir les tests sur les 2 bancs » (Règles, aperçu avant d'appliquer, `splitBenches`) ; vue Couloirs avec deux couloirs Banc 1 et Banc 2.
- **Liens en deux clics** : bouton « Lier » au survol d'une tâche, puis clic sur la ligne ou la barre de la tâche qui suit → lien fin → début, message « Lien créé : … » (Échap / Annuler pour sortir). Le glisser depuis les poignées reste possible (poignées plus grandes, visibles sur la tâche sélectionnée). À noter : un lien ne déplace une tâche que s'il l'oblige à commencer plus tard que sa date actuelle (les dates reprises du planning sont imposées).
- **Navigation** : **clic droit maintenu** (ou molette maintenue) pour faire glisser le Gantt, la liste et les couloirs dans tous les sens ; **tâche mère** (barre de synthèse du PJ) plus fine ; **hauteur des couloirs** au curseur (8 à 30 px ; `ui.laneH` devient un nombre, les anciennes valeurs s / m / l sont reprises) ; en Liste + Gantt, la liste prend au plus ~42 % de l'écran tant qu'on ne l'a pas réglée (sur un petit écran elle masquait le Gantt : « pas de différence entre Liste et Liste + Gantt »).
- **Correctif** : les styles du module (V208) étaient passés tels quels à certains champs et boutons des fenêtres ; React (mode développement) les gèle, ce qui faisait planter les fenêtres. Ils sont maintenant copiés.
- `App.js` passe les testeurs de l'onglet Tests au planificateur. Données : dans le brouillon `planning/plan` (`seq`, `banc`, `res`, `phase`, `work` des tâches) — jamais publiées dans le planning. Clé `localStorage` `planUi105` : `laneH` numérique.
- Vérifié : moteur (+1 test : nouveau PJ, ordre, 2 bancs), Liste + Gantt sombre avec lien en deux clics et fenêtre Nouveau PJ, Couloirs clair (jsdom + aperçu) ; build (13 avertissements existants), 132 tests, contraste.
- Fichiers : planner/{engine.js, engine.test.js, Planner.js, PlannerGantt.js, PlannerLanes.js}, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v212 — Menu : Cash in et Turbines ; Manager : sous-menus en surimpression, Machines ORC, Point hebdo dans les fiches, Personnes et accès

- **Menu de gauche** (`App.js`, `VIEWS`) : nouvelle rubrique **Gestion** avec **Cash in** (comptes `canCash` : propriétaire et admins) et **Turbines** (propriétaire) ; un clic ouvre la page correspondante du Manager (entrées `mgr`), repère actif sur la bonne entrée. Aussi dans la recherche « Aller à… ».
- **Sous-menus en surimpression** (`App.js`, état `fly` ; `styles.css` `.enogia-fly`) : dans le Manager, survoler (ou atteindre au clavier) une rubrique qui a des sous-pages ouvre un panneau à droite du menu avec ses sous-pages ; il se ferme en le quittant ou avec Échap.
- **Manager réorganisé** (`ManagerPanel.js`) :
  - **Machines ORC** (Projets) : sous-page **Machines** = l'ancien tableau des N° de série enrichi des colonnes **Chef de projet**, **Pays** (enregistrés dans les corrections de fiche, `chefProjet` / `pays`) et **État** (même liste que Statut & état) — ouvert à tous les accès Manager ; sous-page **Statut & présence** (l'ancien Suivi › Statut & état).
  - **Suivi** supprimé (Santé projets est dans les fiches synthèses).
  - **Fiche projet** › Fiches projet / **Point hebdo**.
  - **Réglages** › **Personnes, rôles et accès** (fusion de Personnes et rôles + Accès Manager + version du site), Production, Vacances, Nouveautés. **Imports** supprimé : le repère « Planning initial » (son seul usage : ancrer de nouveaux PJ dans l'initial, base des dérives) est en tête de **KPI › Synthèse** ; l'historique des imports n'est plus affiché.
  - Les anciens onglets mémorisés (acces, imports, sante, suivi) ramènent à leur nouvelle place.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : build (13 avertissements existants), tests, contraste. Pas vérifié dans l'appli connectée (menu et Manager demandent la connexion).
- Fichiers : App.js, components/{ManagerPanel,Series}.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v213 — Jours de production réglés depuis le Calendrier ; Gantt fractionné ; charge recalculée

- **Calendrier** (`CalendarView.js`, `DayProdMenu`) : en vue **Jour**, pour les accès Manager (`canEditMeta`), un clic (ou Entrée) sur la date d'un jour ouvré ouvre ses options : « **Jour non travaillé pour tout l'atelier** » / « Rouvrir ce jour » (ajoute une période d'un jour aux fermetures, ou coupe la période qui le couvre — `closurePeriods`, même donnée que Réglages › Vacances), et la liste des **PJ en production ce jour** avec une case par PJ (décochée = pas de production ce jour — `productionExclusions`, même donnée que Réglages › Production), « Aucune production » / « Tout rétablir ». Les réglages des pages Production et Vacances du Manager restent disponibles.
- **Gantt** (`GanttView.js`) : les jours fermés (sur toute la barre) et les jours sans production du PJ (pendant sa production) **coupent la barre** (hachures, info-bulle « Atelier fermé » / « Pas de production »).
- **Charge atelier des KPI** (`ManagerPanel.js`) : les heures atelier d'un PJ se répartissent sur ses **jours ouvrés** d'arrivée à fin de production, hors week-ends, fermetures et jours sans production (avant : au prorata du temps calendaire). Le planificateur tenait déjà compte des fermetures.
- Nouveau module `src/workDays.js` (+ `workDays.test.js`, 2 tests). Pas de nouvelle clé `localStorage`. Vérifié : menu d'un jour et Gantt coupé (jsdom + aperçu) ; build (13 avertissements existants), 134 tests, contraste.
- Fichiers : workDays.js(+test), App.js, components/{CalendarView,GanttView,ManagerPanel}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v214 — Planificateur : hauteur des lignes, lien en tirant, phase et ressource sur chaque tâche

- **Hauteur des lignes du Gantt** (`PlannerGantt.js`, `ROW_H` calculé à partir de `ui.rowH`) : curseur « Hauteur des lignes » dans la barre d'outils (vues Liste, Liste + Gantt, Gantt), de 24 à 44 px ; barres, jalons, poignées et libellés suivent. Les couloirs gardent leur propre curseur.
- **Lien en tirant** : tirer une barre **verticalement** (plus que horizontalement, d'au moins ~¾ de ligne) puis la lâcher sur la barre ou la ligne d'une autre tâche crée un lien fin → début, avec le message « Lien créé ». Un glisser horizontal déplace toujours la tâche. « Lier » (deux clics) et les poignées restent disponibles.
- **Phase et ressource** : sur chaque tâche (sauf jalons), la ressource affichée est un menu : **Phase** (Production / Tests / Packing, pour les tâches ajoutées) et **Ressource** (Atelier, Testeur à désigner, testeurs de l'onglet Tests) — `setStepMeta`. « ＋ Ajouter une tâche » (sous un PJ déplié, et dans son menu ⋯) ouvre la fenêtre complète (nom, phase, ressource, durée, heures, après quelle tâche).
- Clé `localStorage` `planUi105` : `rowH`. Vérifié : lignes à 24 px en sombre, menu Phase / Ressource, lien par glisser vertical (jsdom + aperçu) ; build (13 avertissements existants), tests, contraste.
- Fichiers : planner/{Planner,PlannerGantt}.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v215 — KPI › Synthèse en tableau de pilotage (maquette A validée)

- **Nouveau composant `KpiPilotage.js`** en tête de Manager › KPI › Synthèse (filtres État / Gamme appliqués), à la place de l'ancienne rangée de chiffres et du graphique « Répartition par état » :
  - **5 chiffres** (libellé, valeur, une ligne d'explication ; rouge seulement quand c'est mauvais) : En production · Départs d'ici 30 jours (dont N en dérive) · Dérive moyenne du départ vs planning initial (rouge au-delà de +3 j) · Charge des 4 prochaines semaines en % de la capacité (heures planifiées / capacité, rouge au-delà de 100 %) · PJ avec un retard déclaré et leur 1re cause (jours cumulés).
  - **PJ à risque** : PJ en cours dont le départ dérive, triés par dérive (6 premiers), colonnes PJ · Projet · État · Départ · Dérive (pastille orange ≤ 10 j, rouge au-delà) ; clic ou Entrée = fiche projet ; « Voir les N PJ en dérive » ouvre KPI › Dérives. Sans planning initial : un message l'explique.
  - **Charge atelier** des 6 prochaines semaines : colonnes d'une seule couleur (rouge si la semaine dépasse), trait pointillé = capacité (175 h × jours ouverts / 5), heures au-dessus ; même calcul que KPI › Charge depuis la V213 (jours fermés et sans production déduits).
  - **Portefeuille par état** : une barre à 100 % (4 états les plus fournis + autres) avec la légende chiffrée.
  - Ensuite « Pour aller plus loin » : répartition par pays et explorateur libre (inchangés).
- Les sous-pages **Dérives, Charge, Avancement, Retards ne sont pas modifiées** dans cette version.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : clair, sombre, téléphone (jsdom + aperçu, pas de défilement horizontal à 375 px) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/{KpiPilotage,ManagerPanel}.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v216 — Sous-pages KPI (Charge, Dérives, Avancement, Retards) aux règles de la Synthèse

- **`KpiRow`** (`ManagerParts.js`, utilisé par toutes les sous-pages KPI) : libellé 12,5 px gris au-dessus, chiffre 28 px en encre (chiffres tabulaires), ligne d'explication facultative (4e élément) ; plus de liseré ni de petit carré de couleur — la couleur d'un chiffre ne dit plus que « mauvais » (rouge) ou « bon » (vert).
- **Retards** : « Répartition par cause » et « Retard par PJ » passent de camemberts (jusqu'à 9 parts) à des **classements en barres triées d'une seule couleur** (`RankBars`, valeurs à droite) ; chiffres clés avec explication (1re cause…).
- **Avancement** : chiffres clés avec explication.
- **Charge / Dérives** (`ManagerPanel.js`) : grille horizontale légère (plus de pointillés), courbes en lignes droites de 2 px sans points, barres à angles nets (2 px), charge par étape aux **couleurs des étapes** (palette V177), atelier / autom en bleu production et ocre (plus de violet), plus de lignes alternées dans le graphique initial / révisé, anneau de sévérité **sans total au centre** (comme V192) ; tableaux : en-têtes 12 px gris sans bandeau, heures et écarts alignés à droite en chiffres tabulaires.
- `PieBlock` : anneau plus fin, total au centre seulement si on le demande explicitement.
- Pas de nouvelle donnée ni clé `localStorage`. Vérifié : Avancement et Retards en clair et sombre (jsdom + aperçu) ; les graphiques Recharts de Charge et Dérives ne se dessinent pas en jsdom — à regarder dans l'appli. Build (13 avertissements existants), tests, contraste.
- Fichiers : components/{ManagerParts,ManagerPanel}.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v217 — Cash in et Turbines en pages ; Manager regroupé ; Machines ORC sur une page ; nouveaux PJ signalés à l'import

- **Cash in et Turbines** (`App.js`) : les entrées de la rubrique **Gestion** du menu ouvrent de vraies pages du site (`view` = `cashin` / `turbines`, avec leur en-tête) au lieu des onglets du Manager. Cash in : comptes `canCash` ; Turbines : accès Manager (`pinOk`). « Ouvrir le Cash in » de l'accueil et le lien paiements d'une fiche projet ouvrent la page Cash in (sur le PJ). Ces deux onglets sont retirés du Manager (un ancien onglet mémorisé ramène aux KPI).
- **Manager regroupé** (`ManagerPanel.js`) :
  - **Pilotage** : KPI (Synthèse, Dérives, Charge, Avancement) ; **Retards** (Déclarer, **Analyse** — l'ancien KPI › Retards).
  - **Projets** : Fiches projet (Fiches projet, Point hebdo) ; **Machines ORC**.
  - **Réglages** : **Calendrier de production** (Jours sans production, Fermetures de l'atelier) ; **Personnes et site** (Personnes, rôles et accès ; Nouveautés).
- **Machines ORC sur une page** (`Series.js`) : le tableau gagne la colonne **Présence aux tests** (client / NOBO et leurs dates, même éditeur que la Liste) et le bouton **Gérer les états** (états personnalisés) ; la sous-page « Statut & présence » disparaît.
- **Nouveaux PJ à l'import** (`App.js`) : après l'import du planning révisé, les PJ (hors slots libres) absents du planning initial sont signalés par un bandeau pour les accès Manager ; « Les ancrer dans l'initial… » ouvre l'examen d'ajout à l'initial (`InitialAddReview`, les PJ déjà présents ne sont jamais modifiés), « Plus tard » le ferme. Avant, il fallait réimporter le fichier avec le bouton ＋ du repère « Planning initial ».
- Pas de nouvelle donnée ni clé `localStorage` (`enogia_view` accepte `cashin` et `turbines`). Vérifié : build (13 avertissements existants), tests, contraste. Pas vérifié dans l'appli connectée (menu, Manager et import demandent la connexion).
- Fichiers : App.js, components/{ManagerPanel,Series}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v218 — Calendrier : clic sur la tuile d'un PJ ; le planificateur suit les jours sans production

- **Calendrier** (`CalendarView.js`) : en vue Jour, pour les accès Manager, un clic sur la **tuile d'un PJ** (un jour ouvré entre son arrivée et sa fin de production, ou un jour fermé) ouvre le menu du jour avec, en tête, ce PJ : « **Pas de production ce jour** » / « Rétablir la production ce jour » et « Ouvrir la fiche » ; puis « Jour non travaillé pour tout l'atelier » et la liste des PJ en production. Une case vide (jour retiré) est aussi cliquable pour rétablir. Le clic sur la date en haut reste disponible. Hors production, la tuile ouvre la fiche comme avant.
- **Planificateur** (`engine.js`) : `makeCalendar` reçoit les jours sans production de chaque PJ (`pjOff` = `productionExclusions`) ; ses tâches d'atelier (Production, Packing, tâches libres de l'atelier) **s'allongent** pour garder leur durée en jours travaillés, ces jours sont **hachurés** sur la barre et **ne portent pas de charge** (graphique de charge, nivellement). Les fermetures de l'atelier étaient déjà prises en compte. `App.js` passe `productionExclusions` au planificateur.
- +1 test (`engine.test.js`). Pas de nouvelle donnée ni clé `localStorage`. Vérifié : clic sur une tuile (jsdom), build (13 avertissements existants), 135 tests, contraste.
- Fichiers : planner/{engine.js, engine.test.js, Planner.js, PlannerGantt.js, PlannerLoad.js}, components/CalendarView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v219 — KPI : charge d'après le planificateur, répartitions en camemberts, sous-page Explorer

- **Charge d'après le planificateur** (`KpiPilotage.js`, `planWeeks`) : si un plan existe (`planning/plan`), la charge de KPI › Synthèse (chiffre « Charge S… → S… » et colonnes des 6 semaines) et le nouveau bloc **« Charge atelier — 12 semaines »** en tête de KPI › Charge viennent du planificateur : heures planifiées de ses tâches d'atelier, **capacité de chaque semaine** (personnes × heures, semaines à capacité spéciale), jours fermés et jours sans production déduits. Sans plan : repli sur l'ancien calcul (planning + 175 h / semaine), indiqué sous le titre. `App.js` lit le plan aussi quand un accès Manager ouvre le Manager (**règles Firestore** : `planning/plan` doit être lisible par les admins, comme `planning/{docId}`).
- **Camemberts** (`ManagerParts.js` : `CAT_COLORS` = palette V192, `topSlices` = les N plus grandes parts + « Autres ») : portefeuille par état (Synthèse), répartition par pays et par gamme (Explorer), répartition par cause et retard par PJ (Retards › Analyse). Sans total au centre. Les séries dans le temps (charge, départs par mois) et les moyennes (dérive par gamme / jalon, avancement) restent en colonnes ou barres.
- **Sous-page KPI « Explorer »** (`ManagerPanel.js`) : la Synthèse ne garde que le tableau de pilotage ; répartition par pays, départs par mois, par gamme et l'explorateur libre passent dans **KPI › Explorer**.
- Pas de nouvelle clé `localStorage`. Vérifié : Synthèse avec un plan (jsdom) ; les camemberts Recharts ne se dessinent pas en jsdom — à regarder dans l'appli. Build (13 avertissements existants), tests, contraste.
- Fichiers : components/{KpiPilotage,ManagerParts,ManagerPanel}.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v220 — Nouveau nom du site : « ENOGIA – BU ORC »

- **Nom** (`siteName.js`) : `SITE_NAME` = « ENOGIA », `SITE_SCOPE` = « BU ORC » → « ENOGIA – BU ORC » ; sous-titre « Ordonnancement · Production · Tests · Projets · Cash in ». Repris par le menu, la connexion, l'écran de transition et le titre de l'onglet (`App.js`, sans « · ENOGIA » en double ; bêta : « [BÊTA] ENOGIA – BU ORC »), `public/index.html` (titre, description) et `public/manifest.json` (nom de l'application installée).
- **Dépôt GitHub — à faire par Gabriel, si vous voulez aussi le renommer** (je ne pousse rien) :
  1. Sur GitHub : Settings › General › Repository name (ex. `bu-orc-enogia`). GitHub redirige l'ancien dépôt pour git, **mais pas l'adresse GitHub Pages** : l'ancienne adresse du site ne répondra plus.
  2. Dans `package.json`, remplacer `"homepage": "https://Planning-ENOGIA-BU-ORC.github.io/planning-enogia-2026"` par la nouvelle adresse (`…github.io/<nouveau-nom>`), puis `git remote set-url origin https://github.com/Planning-ENOGIA-BU-ORC/<nouveau-nom>.git`.
  3. Redéployer (`npm run deploy:beta` puis `npm run deploy`) et prévenir les utilisateurs de la nouvelle adresse. Firebase n'est pas concerné (même domaine `…github.io`, seul le chemin change) ; les données Firestore restent les mêmes.
- Vérifié : build (13 avertissements existants), tests, contraste.
- Fichiers : siteName.js, App.js, public/{index.html, manifest.json}, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v221 — Machines ORC réparé ; Cash in / Turbines au propriétaire ; fiches regroupées ; Calendrier et planificateur

- **Machines ORC** (`ManagerPanel.js`) : depuis la V217 l'entrée du menu ouvrait l'onglet `orc`, qui n'avait pas de contenu (page vide sous l'en-tête des KPI) ; elle ouvre maintenant `serie` (et un ancien `orc` mémorisé y ramène).
- **Cash in et Turbines réservés au propriétaire pour l'instant** (`roles.js` : `CASH_FOR_ADMINS = false`, `canCash()` ; `App.js`) : menu Gestion, pages, bloc Cash in de l'accueil et pastille cash de la fiche ne s'affichent que pour le propriétaire. Le planificateur l'était déjà. Pour rouvrir le Cash in aux admins : `CASH_FOR_ADMINS = true` (+ règles Firestore, cf. v210).
- **Fiches projet** (`ManagerFiche.js`) : les machines d'un même PJ (code « PJ461-1 », « PJ461-2 »… = même base « PJ461 ») sont **regroupées** dans la liste (ligne « PJ461 · projet · N machines · avancement moyen », ▸ pour déplier) ; un clic sur le groupe affiche leur **synthèse commune** (même vue que « tous les projets d'un chef »). Case « Regrouper les machines d'un même PJ » (clé `localStorage` `enogia_mlist_cluster`).
- **Calendrier** (`CalendarView.js`, `RowDetail.js`, `App.js`) : la tuile d'un PJ (jour ouvré de sa production) ouvre de nouveau la **fiche habituelle** du PJ, avec un bouton **« Pas de production le JJ/MM »** / « Rétablir la production le JJ/MM » pour ce PJ seulement (Gantt, charge et planificateur suivent). Le clic sur la date en haut garde son menu (atelier entier, plusieurs PJ).
- **Planificateur** : « Lier » ouvre une **fenêtre à listes déroulantes** (`LinkDialog`) — « Commence après… », « Doit être finie avant… », type (fin → début…), décalage, liste des liens de la tâche avec « Supprimer », et « Ou cliquer la tâche suivante dans le Gantt ». **Slots libres masqués** par défaut (case « Slots libres (N) » ; `planUi105.hideSlots`), dans la liste, le Gantt et les couloirs (la charge les compte toujours).
- **À savoir** : les tâches ajoutées dans le planificateur (tâches libres) ne sont **pas publiées** dans la Liste, le Gantt ou le Calendrier : le planning publié ne connaît que les 5 jalons de chaque PJ (arrivée, tests, fin des tests, fin de production, départ). Elles servent à calculer ces dates et la charge.
- Vérifié : fiches regroupées (jsdom), build (13 avertissements existants), tests, contraste.
- Fichiers : roles.js, App.js, components/{ManagerPanel,ManagerFiche,CalendarView,RowDetail}.js, planner/{Planner,PlannerGantt}.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v222 — Cadrans déplaçables et redimensionnables (accueil, KPI › Synthèse, Tests › Par semaine)

- **Nouveau composant `Arrange.js`** : grille de 12 colonnes ; bouton « **Disposer les cadrans** » (en haut à droite de la zone) → chaque cadran porte une barre : poignée ⋮⋮ (glisser-déposer sur un autre cadran), ◀ ▶ (déplacer au clavier), − + (largeur : 25 %, 33 %, 42 %, 50 %, 58 %, 67 %, 100 %) ; « Terminer » ; « **Réinitialiser** » revient à la disposition d'origine. Sur un écran de moins de 900 px, chaque cadran prend toute la largeur.
- Appliqué à : **l'accueil** de chaque rôle (`RoleHome.js` ; disposition propre à chaque rôle), **KPI › Synthèse** (`KpiPilotage.js` : Chiffres clés, PJ à risque, Charge atelier, Portefeuille par état), **Tests › Par semaine** (`TestsTab.js` : Au banc maintenant, Derniers résultats, Planning des bancs).
- Clés `localStorage` : `enogia_arr_home-<rôle>`, `enogia_arr_kpi-synthese`, `enogia_arr_tests-semaine` (disposition propre à chaque poste et navigateur).
- Vérifié : KPI (redimensionnement enregistré) et accueil (jsdom + aperçu) ; build (13 avertissements existants), tests, contraste.
- Fichiers : components/{Arrange,KpiPilotage,RoleHome,TestsTab}.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v223 — Isothermes sur l'accueil (option B validée)

- **Accueil** (`HomeView.js`) : composant `Isotherms` — 10 courbes de niveau en quart de cercle irrégulier autour du coin haut droit, trait 1,2 px, de plus en plus pâles vers le contenu ; décoratif (`aria-hidden`, sans clic), placé sous les cartes (`isolation: isolate`, `z-index: -1`), largeur `min(620px, 75%)`.
- Nouveau jeton de thème `T.contour` : `#C7D2DE` (clair), `#36445F` (sombre).
- Pas de clé `localStorage`.
- Vérifié : rendu clair et sombre (jsdom + aperçu), build (13 avertissements existants), tests, contraste.
- Fichiers : components/HomeView.js, theme.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v224 — KPI au propriétaire, cadrans fluides, résumé des projets multi-machines, planificateur (zoom, bancs, place, liens)

- **KPI et Personnes et site** (`ManagerPanel.js`) : réservés au **propriétaire** (`isOwner()`). Un admin arrive sur Fiches projet ; le Calendrier de production reste ouvert aux admins. Après un import, le bandeau « Les ancrer dans l'initial » mène un admin aux fiches (l'examen s'ouvre quand même).
- **Cadrans** (`Arrange.js`) : bouton « Disposer les cadrans » visible par le propriétaire seul ; on glisse la poignée ⋮⋮ et les autres cadrans se rangent en direct (animation 180 ms, `prefers-reduced-motion` respecté) ; la largeur se règle en tirant le bord droit (1 colonne = 1/12, de 2 à 12) ou avec − + ; **accueil** : les chiffres clés et « Départs à venir » (direction) sont maintenant des cadrans (`HomeView.js` → `RoleHome` `lead` / `tail`).
- **Fiches projet** (`ManagerFiche.js`) : la fiche commune d'un PJ à plusieurs machines s'ouvre sur un **Résumé du projet** (`ProjectSummary`) : projet, pays, gammes, chefs ; machines, avancement moyen, plus grande dérive, retards déclarés, FAT client / NOBO ; barre des états ; jalons de la première à la dernière machine ; 3 derniers messages publics (clic = fiche de la machine).
- **Planificateur** :
  - **Zoom** : − + autour de Jour / Sem. / Mois, et **Ctrl + molette** sur le Gantt (la date sous la souris reste en place) ; clé `planUi105.px` (1,5 à 48 px par jour).
  - **Bancs d'essai** (bouton de la barre, ⚠ = nombre de chevauchements) : une ligne par banc, ses machines dans l'ordre avec leurs dates, chevauchements en rouge, « → Banc 2 », « Passer avant » ; **« Interdire les chevauchements »** active la règle « un test à la fois par banc » avec l'ordre des tests (`benchOrderByStart`), « Répartir automatiquement » ; changer de banc sur la ligne Tests réordonne aussi la file.
  - **Place pour le Gantt** : bouton « Charge » pour masquer la charge atelier (clé `planUi105.loadHide`), barres d'outils compactes, hauteur du Gantt adaptée.
  - **Slots libres et PJ « …XXX… »** jamais affichés (toujours comptés dans la charge).
  - **Liens** : tirer d'un rond vers le rond d'une autre tâche crée bien le lien (rond de début = vers son début, rond de fin = vers sa fin ; lâcher sur la ligne marche aussi).
  - **Insertion** : une tâche ajoutée « après » une tâche reprend ses liens (A → C devient A → nouvelle → C).
  - **Publication** : un PJ publié qui n'est pas dans le planning initial déclenche le bandeau « N PJ ne sont pas dans le planning initial » → les ancrer : leurs dates deviennent les dates initiales (figées) ; les publications suivantes changent les dates actuelles et la dérive se calcule par rapport à l'initial.
- Vérifié : moteur (insertion, bancs) et rendu du planificateur et des bancs (jsdom + aperçu), build (13 avertissements existants), tests, contraste. Non vérifié dans l'appli connectée : glisser des cadrans, Ctrl + molette, lien rond → rond à la souris.
- Fichiers : components/{Arrange,HomeView,RoleHome,ManagerPanel,ManagerFiche}.js, planner/{engine,Planner,PlannerGantt,store}.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v225 — Un fond léger pour chaque page

- Nouveau `src/pageBackdrop.js` : `backdropStyle(view)` peint un motif SVG en image de fond de `<main>` (coin haut droit, `min(620px, 75%)`), trait 1,2 px au jeton `T.contour` (clair `#C7D2DE`, sombre `#36445F`) — même opacité que les isothermes de la V223. En image de fond : il reste sous les cartes et ne change pas l'empilement des fenêtres.
- Motifs (`PAGE_MOTIF`) : accueil et Cash in = diagramme T-s du cycle ORC ; Liste et Modifications = tuyauterie (P&ID) ; Gantt et Tests = traces de banc d'essai ; Calendrier, Commentaires et Planificateur = isothermes ; Turbines et Manager = rotor de turbine.
- Les isothermes de l'accueil (V223, `Isotherms` dans `HomeView.js`) sont retirées au profit de ce mécanisme commun.
- Pas de clé `localStorage`.
- Vérifié : planche des motifs en clair et en sombre (aperçu), build (13 avertissements existants), tests, contraste.
- Fichiers : pageBackdrop.js, App.js, components/HomeView.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v226 — Page Production turbines ; bancs alloués en un clic ; cadrans plus libres

- **Production turbines** (nouvelle page `prodturb`, menu de gauche › Gestion, `components/ProdTurbines.js`) : reprise, dans le design du site, de l'outil « Production turbines » du directeur de production turbines (artifact claude.ai). Elle **s'ajoute** à la page Turbines (pool), qui ne change pas.
  - Sous-pages : **Accueil** (turbines prêtes, testées sans roue, roues équilibrées et injecteurs par référence, dates prévisionnelles des prochaines turbines), **Planning** (pièces : Appro, Contrôle qualité, Non-conformités ; tableau des turbines et des arbres — glisser une carte sur sa ligne pour changer d'étape, clic = fiche), **Stocks roues & injecteurs** (quantités ±, bouchages), **Gamme & durées** (noms et durées des étapes ; **Accès à la page**, propriétaire seul).
  - Règles reprises telles quelles : jours ouvrés lundi–vendredi ; durée de l'étape en cours moins le temps déjà passé ; un arbre « Disponible » est requis pour l'assemblage (affecté automatiquement, le premier carter terminé prend le premier arbre prêt) ; une roue est requise pour le banc avec roue, sinon la turbine s'arrête en « Stock testée sans roue » ; date de retour de l'équilibrage sous-traité prioritaire.
  - **Accès** : le propriétaire + les adresses ajoutées dans Gamme & durées › Accès (ajouter l'e-mail du directeur). Tous ces comptes peuvent modifier.
  - **Données** : document Firestore `planning/prodTurbines` (`beta_prodTurbines` en bêta), une entrée par turbine / arbre / pièce / référence (écritures fusionnées, pas d'écrasement entre deux personnes qui modifient des éléments différents). Les données de l'artifact d'origine (stockées dans claude.ai) **ne sont pas reprises** : à ressaisir, ou à importer sur demande.
  - **Règles Firestore** : le directeur doit pouvoir lire et écrire `planning/prodTurbines` (et `beta_prodTurbines`). Si les règles limitent l'écriture aux managers, ajouter son adresse ou une règle dédiée à ce document. Tous les comptes connectés lisent ce document pour savoir s'ils ont accès (à restreindre dans les règles si besoin).
- **Planificateur › Bancs d'essai** : un seul bouton **« Allouer automatiquement »** — chaque machine va sur le banc libre le plus tôt et, si les deux bancs sont pris, ses tests attendent la fin de la machine précédente sur son banc. La case « Une machine à la fois par banc » remplace « Interdire / Autoriser les chevauchements ».
- **Cadrans** (`Arrange.js`) : en mode disposition, le cadran se saisit n'importe où et suit la souris ; sa place se calcule d'après la position des autres cadrans (plus d'oscillation) ; la page défile seule près des bords.
- Vérifié : calculs (affectation des arbres, garde-fous arbre / roue), rendu des 4 sous-pages en clair et en sombre (jsdom + aperçu), build (13 avertissements existants), tests, contraste. Non vérifié dans l'appli connectée : écritures Firestore de la page, glisser des cartes et des cadrans à la souris.
- Fichiers : components/{ProdTurbines,ProdTurbines.test,Arrange}.js, planner/Planner.js, pageBackdrop.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v227 — Production turbines : fiches corrigées ; kit d'échange avec le Claude de Jérémie

- **Correction** (`ProdTurbines.js`) : Firestore enregistre chaque turbine / arbre / pièce / référence sans son champ `id` ; la page le reprend maintenant depuis la clé (sans cela, rouvrir ou glisser un élément enregistré ne marchait pas).
- **Kit pour Jérémie** (directeur de production turbines), pour qu'il fasse évoluer la page dans son Claude et la renvoie :
  1. `npm run kit:jeremie` → dossier `kit-jeremie/` (non versionné) : **`ProdTurbines-kit.jsx`** (un seul fichier, s'ouvre comme artifact React dans claude.ai : thème du site recopié, en-tête et icônes simplifiés, la page entre les repères `// ===== DÉBUT PAGE` et `// ===== FIN PAGE =====`, aperçu avec données d'exemple, boutons Mode sombre / Voir comme le directeur) et **`Consignes-pour-Claude.md`** (règles à coller en tête de sa conversation).
  2. Jérémie modifie et renvoie le fichier **complet**.
  3. `npm run import:jeremie -- "C:\chemin\ProdTurbines-kit.jsx"` (ajouter `--dry` pour voir sans écrire) : remet sa partie dans `src/components/ProdTurbines.js`. **Refusé** si la partie contient des `import`, utilise `window.claude` / le stockage de l'artifact, ou ne garde pas les exports `ProdTurbines`, `makeModel`, `moveTurbine`, `EMPTY_PROD`, `T_STEPS`, `A_STEPS`. **Signalé** : couleurs codées en dur ajoutées, nouvelles collections de données.
  4. Build, tests, contraste, commit, `npm run deploy:beta` ; puis `npm run kit:jeremie` pour lui renvoyer la version intégrée.
- Vérifié : aller-retour sans modification (aucun changement), retour modifié (1 ligne), retour refusé (`import`), kit rendu seul (jsdom) ; build, tests, contraste.
- Fichiers : scripts/{prodturb-kit,prodturb-import}.js, scripts/prodturb-consignes.md, components/ProdTurbines.js, package.json, .gitignore, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v228 — États plus clairs ; garde-fous Production turbines ; cadrans sobres ; planificateur (priorité, archives, couloirs, pointillés)

- **États** (`pjMeta.js`, `RowDetail.js`) : « Fabrication FNR » → **« Fabrication fournisseurs »** (l'ORC, armoire et skid, est fabriqué et monté chez les fournisseurs) ; « Non désignée » → **« Design en cours »** (le design de l'ORC n'est pas complètement défini : la commande ne peut pas être passée ; étape suivante : la commande). Les identifiants des états ne changent pas (aucune donnée à migrer).
- **Production turbines** : `components/PageGuard.js` — une erreur dans la page s'affiche dans la page seulement (« Réessayer »), le reste du site continue. **Kit** : ligne « Base du kit : <empreinte> » ; `import:jeremie` **refuse** un retour fait à partir d'une version plus ancienne de la page (vos modifications ou un autre retour seraient perdues) — fusion à faire, `--force` pour écraser.
- **Cadrans** (`Arrange.js`) : plus de barre (flèches, −, +) sur les cadrans ; en mode disposition on glisse le cadran et on tire son bord droit (la largeur s'affiche pendant le geste) ; au clavier : ← → pour déplacer, Maj + ← → pour la largeur.
- **Planificateur** :
  - **Priorité** : « P n » sur la ligne de chaque PJ (cliquer pour saisir) ; plus le numéro est grand, plus ses tâches passent en premier (la liste se range du plus grand au plus petit, les PJ sans numéro ensuite ; ordre « une production à la fois » mis à jour).
  - **Archives** : menu ⋯ d'un PJ › « Archiver » — il garde ses dernières dates (publiées telles quelles) mais disparaît de la liste, du Gantt et des couloirs ; les PJ **expédiés** sont masqués de la même façon ; case « Archivés (N) » pour les revoir, « Sortir des archives » pour revenir.
  - **Couloirs** : le tableau des tâches sous les couloirs est masqué ; bouton « Tableau des tâches » pour l'afficher.
  - **Pointillés** supprimés (liens automatiques de l'ordre de passage : ils agissent toujours, ils ne sont plus dessinés).
  - **Alerte après « Allouer automatiquement »** : le ⚠ à côté d'une date de test signalait qu'une date imposée n'était plus tenue parce que la machine attend son banc — normal après une allocation ; il n'apparaît plus dans ce cas (il reste pour les liens que vous créez).
- Clés `localStorage` (`planUi105`) : `showArch`, `lanesTable`.
- Vérifié : build (13 avertissements existants), tests (priorité, archives), contraste.
- Fichiers : pjMeta.js, components/{RowDetail,Arrange,PageGuard}.js, planner/{engine,Planner,PlannerGantt,bench.test}.js, scripts/{prodturb-kit,prodturb-import}.js, scripts/prodturb-consignes.md, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v229 — Un accueil pour chaque poste (maquettes validées)

- **5 accueils** (`RoleHome.js`, `HomeView.js`), chacun avec sa phrase d'ouverture liée au poste :
  - **Chef de projet** : Mes PJ (par départ, dérive), Jalons des 3 semaines, À traiter (retards à déclarer, mentions), FAT client / NOBO, Avancement. Phrase : « Sur tes N PJ, … avancent, … glissent ; prochain départ … ».
  - **Testeur** : Au banc aujourd'hui (jour N / M, avancement des tests), Fiches à signer, Ma semaine, Prochaines arrivées au banc, Derniers résultats.
  - **Chef d'atelier** : Charge atelier sur 4 semaines (heures et capacité ; d'après le planificateur quand il est lisible, sinon les heures atelier du planning réparties sur les jours ouvrés, capacité 175 h), Arrivées et départs, En montage, Postes de test. Phrase : machines en montage, charge en %, arrivées et départs.
  - **Directeur de production turbines** (nouveau rôle `turbines`, automatique pour un compte qui a accès à Production turbines) : Turbines prêtes, Testées sans roue, Pièces à suivre, Dates prévisionnelles, Roues équilibrées, Injecteurs.
  - **Autres personnes** (nouveau rôle `autre`, accueil par défaut d'un compte sans rôle) : Chiffres clés, Prochains départs, Où en sont les machines.
  - La **Direction** garde ses cadrans (chiffres, tests, turbines, cash in, alertes, charge, postes, départs, parcours) et sa phrase.
- **Disposition figée par poste** : la même pour toutes les personnes du poste, enregistrée dans `planning/profiles` (`homeLayouts.<rôle>` : ordre, largeurs, cadrans ajoutés ou retirés). **Seul le propriétaire** la règle : « Disposer les cadrans » sur l'accueil du poste affiché (choisir son propre rôle dans Manager › Personnes et site pour voir un autre poste), « Ajouter un cadran… » (catalogue de tous les cadrans), « Retirer », « Réinitialiser ».
- Rôles : Manager › Personnes et site › Personnes, rôles et accès propose maintenant « Directeur production turbines » et « Autres personnes ».
- Le plan du planificateur est lu aussi sur l'accueil pour les admins (charge atelier).
- Vérifié : rendu des 5 accueils (jsdom + aperçu, clair et sombre), build (13 avertissements existants), tests, contraste. Non vérifié dans l'appli connectée : enregistrement de la disposition partagée.
- Fichiers : components/{RoleHome,HomeView,Arrange}.js, profiles.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v230 — Cadrans libres, états modifiables, bancs et couloirs

- **Cadrans** (`Arrange.js`) : placement libre — chaque cadran a une place `{ x, y, w, h }` (colonnes sur 12, pas de 8 px) ; on le pose où l'on veut, seuls les cadrans recouverts descendent. Hauteur au bord bas, largeur au bord droit, les deux au coin ; clavier : flèches = déplacer, Maj + flèches = taille. La disposition actuelle est relevée au premier déplacement (pas de saut). Écran < 900 px : pleine largeur dans l'ordre des places. Les dispositions partagées (accueils par poste) s'appliquent maintenant à tout le monde, pas seulement au propriétaire. Clés `localStorage` inchangées (`enogia_arr_<id>`, champ `pos` ajouté).
- **États** : « Fabrication/Montage Fournisseurs » ; Stockage externe = avant le montage interne ou après les tests et le packaging. « Gérer les états » (admins) : les états intégrés se renomment, se recolorent et reçoivent une explication affichée dans la fiche du PJ ; « Rétablir ». Stockage : `planning/overrides.etatEdits` (`{ [id]: { label, color, desc } }`).
- **Planificateur** : le ⚠ rouge des « Bancs d'essai » ignore les PJ archivés / expédiés, les slots libres et les tests terminés (on ne peut plus les corriger) ; « Règles › Répartir les tests sur les 2 bancs » active aussi « une machine à la fois par banc ». Priorité (P n) à gauche du n° de PJ ; boutons « Priorité » et « S/N » pour les masquer (`ui.hidePrio`, `ui.hideSn`). Couloirs : la charge atelier suit le défilement horizontal et s'aligne sur la colonne des couloirs.
- Fichiers : components/{Arrange,Arrange.test,RoleHome,EtatsDialog,RowDetail,ManagerPanel,ManagerParts,Series}.js, pjMeta.js, styles.css, planner/{engine,Planner,PlannerGantt,PlannerLanes}.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v231 — Tout se fait sur le site

- **Plus d'import** : bouton « Importer un planning » (en-tête), import et ajout du planning initial (Manager › KPI, tuile Planning initial), import MS Project du Planificateur et « Comparer 2 plannings » (Modifications) retirés. Les dates actuellement en base (`planning/current`) font foi ; elles ne changent plus que par « Publier » dans le Planificateur. Avant la prochaine modification : Planificateur › « Reprendre les dates du planning » pour repartir exactement des dates en base. Textes : « Dernier import » → « Mis à jour le », « Journal des imports » → « Journal des publications », « dernier import » → « dernière mise à jour ». Les PJ nouveaux s'ancrent dans l'initial via le bandeau qui suit une publication.
- **Accueil** : le propriétaire choisit l'accueil affiché (« Accueil de : » chaque poste) et, pour un chef de projet ou un testeur, la personne vue. Clé `localStorage` `enogia_home_viewas`. La disposition réglée sur un poste vaut pour tout le poste.
- **Ajouter un cadran** : catalogue rangé par page du site (Vue d'ensemble, Projets, Tests, Atelier, Production turbines, Gestion, Échanges), chaque cadran avec ce qu'il montre.
- **Tests** : une machine expédiée a ses tests validés (« Tests faits : machine expédiée ») ; calcul à l'affichage, jamais écrit en base.
- **Fond des pages** (`pageBackdrop.js`) : papier millimétré (maille 32 px, trait 160 px), motif de la page avec annotations (repères du cycle, étiquettes P&ID, unités, cotes, températures) en haut à droite, second motif retourné en bas à gauche (`PAGE_SECOND`), même opacité.
- Fichiers : App.js, pageBackdrop.js, components/{HomeView,RoleHome,Arrange,TestsTab,ChangesView,ChangesNotice,ManagerPanel,ManagerFiche,KpiPilotage,CdpReport,Series}.js, reports/cdpPptx.js, planner/Planner.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v232 — Nom du site « BU ORC – Pilotage »

- `src/siteName.js` : SITE_NAME « BU ORC », SITE_SCOPE « Pilotage » (menu, accueil, écran de connexion, titre de l'onglet) ; `public/index.html` (titre, description, titre iOS) ; `public/manifest.json` (« BU ORC – Pilotage », court « BU ORC Pilotage ») ; titre bêta dans `App.js`. Le sous-titre ne change pas. Le dépôt et `homepage` (`planning-enogia-2026`) restent inchangés : l'adresse du site ne bouge pas.
- Une appli déjà installée sur un téléphone peut garder l'ancien nom jusqu'à sa réinstallation.

## v233 — Un fond plus discret

- **Fond** (`pageBackdrop.js`) : deux couches seulement — papier millimétré sur toute la page et **un seul motif pâle, sans texte** dans le coin haut droit (diagramme T-s du cycle ORC, diagramme de Mollier h-s, rotor de turbine). Retirés : tuyauterie P&ID, traces de banc, isothermes, second motif en bas à gauche, annotations.
- **Tableaux** : papier millimétré très léger sous les lignes (`#enogia-main table`, variable `--enogia-grid` posée sur `<main>`).
- **Barre du haut** : plus de « N unités · Mis à jour le … · N PJ modifiés » (le journal reste dans Modifications ; « ✓ Enregistré » reste).
- Pas de nouvelle clé `localStorage`.
- Fichiers : pageBackdrop.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v234 — Le site s'appelle « Cockpit ORC »

- `siteName.js` : `SITE_NAME` = « Cockpit », `SITE_SCOPE` = « ORC », `SITE_TITLE` = « Cockpit ORC ».
- Menu, accueil et écran de connexion : « Cockpit » en gras, « ORC » au surligneur (`Hl`, or).
- `public/index.html` (titre, description, titre iOS), `public/manifest.json` (nom et nom court), titre bêta « [BÊTA] Cockpit ORC ».
- Une appli déjà installée sur un téléphone peut garder l'ancien nom jusqu'à sa réinstallation. Dépôt et adresse inchangés.
- Pas de nouvelle clé `localStorage`.
- Fichiers : siteName.js, App.js, components/{HomeView,LoginScreen}.js, public/{index.html,manifest.json}, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v235 — Plus de cadrans, disposition commune, règles de sécurité

- **Cadrans** (`RoleHome.js`) : Dernières expédiées, Visites client / NOBO (toutes machines), Au banc cette semaine, Machines par état, Départs par mois (6 mois), Fermetures à venir, Raccourcis. Rangés dans le catalogue « Ajouter un cadran ». Accueil « Autres personnes » par défaut : chiffres clés, départs, parcours, banc de la semaine, visites, expédiées, états, fermetures.
- **Disposition commune** : `ArrangeCtx` (Arrange.js) fourni par App autour de `<main>` ; les pages sans disposition propre (KPI › Synthèse, Tests › semaine) lisent `planning/profiles.pageLayouts[id]` ; seul le propriétaire enregistre (`savePageLayout`). Les anciennes dispositions locales (`enogia_arr_kpi-synthese`, `enogia_arr_tests-semaine`) ne sont plus lues : à refaire une fois par le propriétaire.
- **Sécurité** : `firestore.rules` (nouveau) et `SECURITE.md` (procédure). **Non publiées** : Gabriel les colle et les publie dans la console Firebase après test dans le terrain de jeu des règles. Tout nouveau document de `planning/` devra être ajouté aux règles.
- Fichiers : components/{Arrange,RoleHome}.js, App.js, firestore.rules, SECURITE.md, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v236 — Le site s'appelle « Cockpit BU ORC »

- `siteName.js` : `SITE_SCOPE` = « BU ORC » (surligneur, sans retour à la ligne entre BU et ORC) ; titre, manifeste et titre bêta « Cockpit BU ORC ».
- Adresse web visée : `https://cockpit-bu-orc.github.io/ENOGIA/` — **pas encore changée**. Il faut d'abord renommer l'organisation GitHub (Planning-ENOGIA-BU-ORC → cockpit-BU-ORC) et le dépôt (planning-enogia-2026 → ENOGIA), puis `homepage` dans `package.json`, le domaine autorisé dans Firebase Authentication et la restriction de la clé API. L'ancienne adresse cessera de fonctionner (pas de redirection des pages GitHub).
- Fichiers : siteName.js, App.js, components/{HomeView,LoginScreen}.js, public/{index.html,manifest.json}, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md.

## v237 — Nouvelle adresse : cockpit-bu-orc.github.io/ENOGIA

- Compte GitHub renommé `cockpit-BU-ORC` et dépôt `ENOGIA` (par Gabriel). `package.json` : `homepage` = `https://cockpit-bu-orc.github.io/ENOGIA` ; adresse git `origin` = `https://github.com/cockpit-BU-ORC/ENOGIA.git` (réglage local, hors commit).
- **Avant le premier déploiement** : Firebase › Authentication › Paramètres › Domaines autorisés → ajouter `cockpit-bu-orc.github.io` (sinon la connexion Google est refusée). Restriction de la clé API (Google Cloud › Identifiants) sur `https://cockpit-bu-orc.github.io/*`.
- L'ancienne adresse ne fonctionne plus (pas de redirection des pages GitHub) : prévenir les utilisateurs, réinstaller l'appli sur téléphone.
- Alerte GitHub « Google API Key » (secret scanning) : c'est la clé web Firebase, publique par nature (elle est dans le code envoyé au navigateur). Elle est protégée par les règles Firestore, la restriction de domaine et, plus tard, App Check. Le fichier `.map` signalé date de juin ; `.env` désactive les `.map` depuis, et le déploiement production efface les anciens fichiers. Fermer l'alerte en « Won't fix » une fois la clé restreinte.
- Fichiers : package.json, releaseNotes.js, releaseCatalog.js(+test), App.js, CLAUDE.md, DEPLOIEMENT.md, SECURITE.md.

## v238 — Personnes, rôles et responsable des testeurs

- **Responsable des testeurs** : nouveau rôle `resptest` (Manager › Réglages › Personnes et rôles). Donne la page Tests sans être admin ni testeur, avec toutes les machines (pas de filtre « mes tests ») ; il renseigne l'avancement et le résultat de chaque test. Affecter les testeurs et le catalogue restent aux admins. Accueil : cadrans testeur sur l'ensemble des testeurs + Postes de test + Tests (chiffres).
- **Personnes et rôles** : bouton « Retirer » (confirmation ; profil gardé avec `removed: true`, liste « Personnes retirées » avec « Rétablir ») et « Coller une liste » (une personne par ligne, `Prénom NOM <adresse>` ou l'adresse seule ; seules les @enogia.com sont gardées).
- **Mentions** : les personnes de `planning/profiles` (non retirées) sont proposées dans la saisie @ avant leur première connexion ; une personne retirée n'est plus proposée.
- Données : uniquement `planning/profiles` (écrit par le propriétaire, déjà couvert par les règles Firestore). Pas de nouvelle clé `localStorage`.
- La liste des collègues n'est pas dans le code (dépôt public) : elle se colle dans la page.
- Fichiers : profiles.js, mentions.js, App.js, components/PeopleRoles.js, components/TestsTab.js, components/RoleHome.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v239 — Les PJXX ne comptent nulle part

- Demandé : « quand je fais des modifications sur le planificateur, ne jamais prendre en compte les PJXX (ni dans les modifications, nulle part) ».
- `isEstimatePj` (changeDiff.js) reconnaît aussi PJXX, PJ4XX, PJXX-2 (avant : PJXXX seulement).
- Planificateur (engine.js) : pas publiés (`planToRows` les retire, même s'ils étaient déjà dans le planning actuel), pas dans les écarts (`diffRows`, `summarizeChanges`, `diffPlans`), pas dans la charge atelier (`atelierPhases` → `loadModel`, donc aussi KPI et accueils). **Changement** : depuis la V224 ils restaient comptés dans la charge ; ce n'est plus le cas.
- App : exclus de toutes les pages (`dataWithOverrides`) et du bandeau « ancrer dans l'initial » après une publication.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : changeDiff.js(+test), planner/engine.js(+test), planner/Planner.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v240 — Cloche en rouge

- Demandé : « mettre la notification de la cloche en rouge ». `MentionBell.js` : quand il y a des demandes, l'icône, la pastille et le compteur « (n) » passent du violet au rouge (`T.red600`) ; le chiffre de la pastille prend la couleur de carte (`T.card`), lisible en clair comme en sombre.
- Pas de nouvelle clé `localStorage`, pas de donnée Firestore.
- Fichiers : components/MentionBell.js, releaseNotes.js, releaseCatalog.js(+test), App.js, CLAUDE.md, DEPLOIEMENT.md.

## v241 — Projets EPC : chef de projet EPC, chef ORC en soutien

- Demandé : « pour un projet EPC, le chef de projet est la personne qui doit être dans la liste ; le chef de projet ORC est en soutien ; impossible d'avoir un lien entre Clément MARTOUZET et EPC ».
- `pjMeta.js` : `chefsOf` renvoie le chef de projet de la fiche + les autres chefs, sans jamais le chef ORC en soutien (l'ancienne règle V197 mettait le chef ORC à la place). Conséquences : Liste, regroupements des fiches projet, camembert « Par chef de projet », Personnes et rôles (PJ d'un chef), accueils chef de projet.
- `orcSupportOf(meta)` : nom du chef ORC en soutien, affiché « soutien ORC : … » dans la fiche projet (ProjectModal) et la fiche synthèse (ManagerFiche). Pastille EPC : « EPC » seul.
- Saisie (`ChefsEpc.js`) : « Chef de projet ORC en soutien » + phrase d'explication. Données inchangées (`epc`, `chefOrc`).
- Test ajouté (143 tests). Pas de nouvelle clé `localStorage`.
- Fichiers : pjMeta.js, components/ChefsEpc.js, components/ProjectModal.js, components/ManagerFiche.js, customEtats.test.js, releaseNotes.js, releaseCatalog.js(+test), App.js, CLAUDE.md, DEPLOIEMENT.md.

## v242 — Vidéo de présentation à la connexion

- Demandé : « intégrer cette vidéo à l'ouverture des prochaines connexions des gens et la laisser disponible pendant 1 semaine ».
- `components/TutoVideo.js` : fenêtre vidéo (Drive `/preview`, YouTube `youtube-nocookie`, ou fichier .mp4), bouton « Vidéo » de la barre du haut, réglage propriétaire.
- Ensuite (demandé : « ne pas s'ouvrir à chaque connexion, la laisser dispo dans l'onglet notification, sans laisser le 1 apparent ») : proposée une seule fois, puis ligne « Regarder » dans la cloche ; elle ne compte pas dans la pastille. Plus de bouton « Vidéo » dans la barre.
- Réglage : Manager › Réglages › Nouveautés › « Vidéo de présentation » : lien, titre, date de fin (par défaut : dans 7 jours). « Publier » = nouvel identifiant → s'ouvre à la prochaine connexion de chacun ; « Enregistrer sans rouvrir » ; « Retirer ».
- Données : `planning/profiles.tutoVideo` (écrit par le propriétaire, déjà couvert par les règles Firestore). Clé `localStorage` : `enogia_tuto_seen_<id>_<adresse>` (vidéo déjà vue sur ce poste).
- **La vidéo n'est pas dans le dépôt** : le dépôt et GitHub Pages sont publics et la vidéo montre de vraies données. La déposer sur le Google Drive ENOGIA, partage « ENOGIA : toute personne ayant le lien », et coller le lien.
- Fichiers : components/TutoVideo.js, components/SharedUI.js (icône play), components/ManagerPanel.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v243 — Machines livrées = machines expédiées

- Demandé : « pourquoi 12 machines livrées mais seulement 10 expédiées ? » → aligner.
- `pjMeta.js` : `countShippedYTD` compte l'état « Expédiée » (départ dans l'année) au lieu de tout départ passé ; nouveau `departedNotShipped` (départ passé, pas « Expédiée », hors PJXX et slots libres).
- Liste (`DashboardSummary`) et accueil (`HomeView`) : ligne orange « + N départs passés pas encore « Expédiée » » avec les n° de PJ.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : pjMeta.js, components/DashboardSummary.js, components/HomeView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v244 — Lecteur vidéo et pop-up Nouveautés

- Demandé : « je n'arrive pas à fermer le lecteur lorsque la vidéo se lance » ; « pourquoi il y a 2 pop-up (Nouveautés) : en avoir un seul, sélectionner ce que je veux afficher et pouvoir le modifier, sans le numéro de version ».
- `TutoVideo.js` : largeur limitée par la hauteur de l'écran (`(100vh - 150px) × 16/9`), bouton « Fermer » visible ; clic en dehors / Échap ferment.
- `ReleaseNotes.js` : `ReleaseManager` remplace les deux blocs (catalogue + éditeur) — coches, reformulation sur place, lignes libres, aperçu ; « Enregistrer » corrige le pop-up publié sans le réafficher, « Publier » le réaffiche. `ReleasePopup` : lignes à la suite, sans titre ni numéro de version.
- Données : `planning/overrides.releaseSelection` gagne `edits` et `extra` (document déjà couvert par les règles). Pas de nouvelle clé `localStorage`.
- Fichiers : components/ReleaseNotes.js, components/ManagerPanel.js, components/TutoVideo.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v245 — Tout voir avec un affichage agrandi par Windows

- Demandé : « garder le même format mais avoir la vision globale même si les gens ont une résolution plus grande (150 %) sur Windows ».
- Un site ne peut pas régler le zoom du navigateur ; un zoom CSS forcé sur la page a été essayé et décale les menus flottants (filtres, pop-ups) et le glisser-déposer. On guide donc vers le zoom du navigateur, que Chrome et Edge retiennent par site.
- `components/ZoomHint.js` : bandeau en tête de page quand Windows agrandit l'affichage (devicePixelRatio ≥ 1,2, largeur < 1900 px) : « Ctrl et − (N fois, zoom X %) » ; disparaît de lui-même une fois le zoom fait, ou avec « Compris ». Même conseil dans le message « N colonnes masquées » de la Liste.
- Clé `localStorage` : `enogia_zoomhint_off` (bandeau masqué).
- Fichiers : components/ZoomHint.js, components/TableView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v246 — KPI refaits (maquettes Claude Design)

- Demandé : maquettes de la page KPI dans Claude Design, puis « je veux les 3 ».
- A — `KpiPilotage.js` (KPI › Synthèse) : 5 chiffres (en production, départs d'ici 30 jours, en retard sur l'initial, charge 4 semaines avec la semaine la plus chargée, livrées cette année) ; « PJ à risque » avec la pastille d'état ; charge plus haute, en heures, avec la date de chaque semaine ; portefeuille par état en barre à 100 % avec légende chiffrée. `loadWeeks` (charge sur n semaines) et `weekLabel` exportés.
- B — `KpiViews.js` › `KpiDerivesHead` en tête de KPI › Dérives : titre-réponse, classement des 14 plus fortes dérives (clic = fiche), départs des 30 prochains jours, dérive moyenne et retards déclarés.
- C — `KpiViews.js` › `KpiSemaines`, nouvelle sous-page KPI › Semaines : 8 colonnes (charge vs capacité, départs avec dérive, machines au banc), « À décider ».
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : components/KpiPilotage.js, components/KpiViews.js (nouveau), components/ManagerPanel.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v247 — Ouvertures et fermetures de fenêtres harmonisées

- Demandé : audit UX/UI des transitions et ouvertures de pop-up, puis « next step » (mise en œuvre des propositions).
- `styles.css` (bloc v247) : jetons de durée (micro 120 ms, menus 160 ms, fenêtres 240 ms / 170 ms en sortie) ; toutes les fenêtres modales entrent de la même façon (montée de 14 px + léger agrandissement, sans rebond), leur fond en fondu, les menus et sélecteurs en 160 ms ; doublons retirés (transition des boutons, règle « réduire les animations »).
- `src/motion.js` (appelé dans `index.js`) : sortie animée de toute fenêtre modale (copie inerte `.enogia-ghost` jouée 170 ms puis supprimée ; la fiche d'un PJ garde sa propre sortie), focus clavier placé dans la fenêtre, Tab / Maj+Tab gardés dans la fenêtre du dessus, focus rendu à l'élément d'origine à la fermeture. « Réduire les animations » : pas de copie de sortie.
- `aria-modal="true"` ajouté aux fenêtres Bancs d'essai et Liens du planificateur.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : motion.js (nouveau), index.js, styles.css, planner/Planner.js, planner/PlannerGantt.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v248 — Fond flouté et cascades au même rythme

- Suite de l'audit des transitions (« next step ») : points 4 et 5.
- `styles.css` (bloc v248) : flou léger (4 px) de l'arrière-plan sous toutes les fenêtres modales — avant, seules 5 fenêtres le faisaient ; la fiche d'un PJ garde son flou de 6 px ; jamais sous un menu ou un sélecteur. Cascades d'apparition au même rythme : 40 ms entre deux éléments, 200 ms de retard au plus (accueil : 350 ms avant).
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v249 — Fenêtres vérifiées une par une

- Demandé : vérifier toutes les fenêtres touchées par la V247. Ouvertes et fermées dans le site local : Étapes (Liste), Aller à…, États des machines, feux de statut, saisie sur plusieurs projets, rapports chef de projet et CODIR, liste des composants, Déclarer un retard, fiche de tests, Bancs d'essai, Écran atelier, Liaisons Cash in, Nouveau projet SAV, vidéo, fiche d'un PJ.
- Corrigé :
  - `styles.css` : le flou et le fondu du fond ne s'appliquent qu'à un vrai fond (`position: fixed`) ; sur le conteneur de la page, le flou décalait le volet « Déclarer un retard » (215 px du haut au lieu de 0).
  - fenêtres dont le fond porte lui-même `aria-modal` (8 fenêtres) : le fond se fond et se floute, seul le contenu monte (avant, tout le fond glissait) ; sortie assortie.
  - volet à droite : entrée et sortie latérales ; son fond (élément voisin) se fond, se floute et s'efface avec lui (`motion.js`).
  - `TestsTab.js` : focus sans défilement (la fiche de tests s'ouvrait remontée de 74 px).
  - `EtatsDialog.js` : plus de focus automatique sur le champ du bas (la fenêtre s'ouvrait défilée, titre masqué).
- Non ouvertes (il faut des données ou une action précise) : Liens du planificateur, alerte de modifications, ajout à l'initial, certifications. Elles suivent les mêmes règles.
- Fichiers : styles.css, motion.js, components/TestsTab.js, components/EtatsDialog.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v250 — Critique design : un sens par pastille, cadrans entiers

- Demandé : une critique design avec un autre skill (design-critique), puis « les trois » recommandations.
- `ChangesNotice.js` (`NewMark`) : le décalage dû à la dernière mise à jour s'affiche « ↻ +N j » sur fond gris ; la pastille rouge « +N j » reste réservée à l'écart avec le planning initial (avant : PJ461-1 à +113 j dans le Calendrier, +160 j ailleurs). `CalendarView.js` : légende « ↻ = décalage de la dernière mise à jour », « Client + NOBO » retiré (doublon).
- `Arrange.js` : hors mode disposition, un cadran prend au moins la hauteur de son contenu (les cadrans qu'il recouvre descendent) ; la disposition enregistrée ne change pas. `styles.css` : pas de marge basse ni de barre de défilement dans un cadran placé librement.
- `HomeView.js` : chiffres clés de l'accueil — livrées en vert, en retard en rouge, départs en encre (avant : départs en vert, retard en ocre).
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : components/ChangesNotice.js, components/CalendarView.js, components/Arrange.js, components/HomeView.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v251 — Gantt épuré (maquette Claude Design)

- Demandé : trois pistes pour le Gantt dans Claude Design (canevas « Cockpit — Gantt »), puis « Piste A ».
- `GanttView.js` : le départ prévu au planning initial devient un losange gris, relié au départ actuel par un pointillé de la couleur de l'écart (rouge plus de 10 j, ambre 4 à 10 j, vert sinon) ; il remplace la barre initiale en pointillés sous chaque ligne. En-tête sur deux lignes : le mois (en gras, aligné à gauche), puis « S45 · 2 » (semaine et date du lundi) ; l'ancienne ligne des jours est retirée. Légende : « Départ initial », « Glissement ».
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : components/GanttView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v252 — Cash in pour les admins, commentaires, première connexion

- Demandé : « déployer le Cash in aussi aux admins », « un bouton dans À traiter pour voir toutes les facturations et encaissements prévus jusqu'à fin 2026 », « les admins peuvent supprimer des commentaires », « la vidéo de la première connexion ne se fermait pas », « comment éviter le bandeau (connexion interrompue) lors des premières connexions ? ».
- **À faire par Gabriel : republier `firestore.rules`** (console Firebase › Firestore › Règles, voir SECURITE.md). Sans cela, les admins voient le Cash in mais la lecture est refusée.
- `roles.js` : `CASH_FOR_ADMINS = true`. `firestore.rules` : `cashin` / `cashinLinks` lisibles et modifiables par les admins (`isAdmin`), plus seulement le propriétaire.
- `cashinModel.js` : `plannedUntil(rows, until)`. `CashInNative.js` : « À traiter » toujours affiché, bouton « Prévu jusqu'à fin 2026 » → fenêtre mois par mois (déjà en retard, puis chaque mois), totaux à facturer / à encaisser, filtre Tout / Facturations / Encaissements, clic = le jalon.
- Commentaires : `deleteComment` sans code Manager ; dans la Liste des commentaires, le tableau et la fiche, « Supprimer ce commentaire ? » + Confirmer.
- Vidéo : une vidéo ouverte d'elle-même à la connexion restait affichée après « Fermer » (aucun état ne changeait) ; `tutoClosedId` la retire tout de suite.
- Première connexion : les lectures temps réel (planning, initial, réglages, commentaires, fiches, retards, types de retard, accès Manager, journal) démarrent après la connexion Google (`authUid`). Avant, elles partaient sans compte, étaient refusées par les règles et ne repartaient plus : bandeau « connexion interrompue » et données figées jusqu'au rechargement.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : roles.js, firestore.rules, cashinModel.js, components/CashInNative.js, components/CommentsKanban.js, components/CommentsView.js, components/ProjectModal.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v253 — Calendrier affiné (maquette Claude Design)

- Demandé : trois pistes pour le Calendrier dans Claude Design (canevas « Cockpit — Calendrier »), la piste A vue aussi en mode Jours, puis « Oui, intègre ».
- `CalendarView.js` : la production devient une bande continue d'une case à l'autre (semaines ou jours), arrondie seulement au début et à la fin, avec « Production → date de fin » au début ; les jalons (arrivée, tests, fin de prod, départ, et leurs combinaisons) deviennent des pastilles ; la présence client / NOBO devient deux petits ronds « C » / « N » (aussi dans la légende). La grille, la colonne du jour, les fermetures, les clics (fiche, jour sans production) ne changent pas.
- Vérifié ensuite dans le site local (Semaines et Jours) : les pastilles combinées (« Tests + Fin prod ») sont séparées en une pastille par étape (le fond en diagonale rendait le texte illisible sur le vert foncé) ; en mode Jours étroit, la pastille remplit la case avec un texte abrégé.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : components/CalendarView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v254 — Couloirs éditables, chefs ORC dans les fiches, cloche des projets modifiés

- Demandé : « en mode couloirs, cliquer sur la tâche pour un pop-up où modifier les dates, la durée et la charge » ; « dans les fiches projet, les chefs de projet sont uniquement les CdP ORC » ; « quand mon projet (chef de projet) subit une modification, je devrais avoir une notification sur la cloche ».
- `planner/PlannerLanes.js` : `StepDialog` (fenêtre rendue dans `<body>`) — début (date imposée « pas avant »), fin ou durée en jours ouvrés, charge en heures (atelier pour Production / Packing, essai pour les bancs), « Libérer la date imposée » ; ouverte au clic ou avec Entrée, pas juste après un glisser. Rien ne change pour les autres avant « Publier ».
- `pjMeta.js` : `orcChefsOf`, `epcChefOf`. `ManagerFiche.js` : chefs affichés, liste « Par chef », vue d'un chef et « Mes PJ » sur les chefs ORC ; projet EPC : « chef EPC : … » en mention (au lieu de « soutien ORC »). Les autres pages gardent la règle V241.
- Cloche : `App.js` `myPjChanges` (publications du planning touchant mes PJ depuis mon dernier « Vu », 14 jours par défaut) ; `MentionBell.js` : section « Vos projets modifiés par le planning » (nouveau, départ ± N j, dates modifiées), « Vu », lien vers Modifications ; comptée dans la pastille rouge.
- Clé `localStorage` : `enogia_mypjchg_seen_<adresse>`.
- Fichiers : planner/PlannerLanes.js, pjMeta.js, components/ManagerFiche.js, components/MentionBell.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v255 — Livraison prévue calculée, Commentaires (piste B), Modifications (piste A)

- Demandé : « livraison prévue : marqué en italique qu'il s'agit de la date de livraison transport compris ; mettre la date de fin projetée + durée transport » ; « B en commentaires avec un Kanban ou une vision globale » ; « A en modifications » (canevas Claude Design « Cockpit — Commentaires et Modifications »).
- `penalties.js` : `livrPrevueOf(meta, depart)` = départ prévu + `meta.transportJ` jours, sinon `meta.livrPrevue` ; utilisé par `penaltyCalc` (référence « Livraison ») et `CdpReport`. `ManagerFiche.js` : `LivrPrevueField` — durée « transport … j », date calculée (ou saisie si pas de durée), mention en italique.
- `CommentsView.js` : `OpenAsks` — demandes en attente (cité avec @, pas encore « traité »), cartes avec Répondre / Marquer traité, 6 visibles puis « Voir les N autres » ; sans demande, une ligne explique comment en créer. Kanban et Fil en dessous. `App.js` passe `resolveComment`.
- `ChangesView.js` : journal des publications à gauche, détail à droite (phrase de synthèse + tableau) ; `ChangesTable.js` : la liste « Version à afficher » n'apparaît que si `refs` est donné.
- Donnée Firestore : `pjMetaOverrides` gagne `transportJ` (document déjà couvert par les règles). Pas de nouvelle clé `localStorage`.
- Fichiers : penalties.js, components/ManagerFiche.js, components/CdpReport.js, components/CommentsView.js, components/ChangesView.js, components/ChangesTable.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v256 — Cash in au format artefact

- Demandé : « garder le format et le design du Cash in en format artefact et non la solution du site » ; « les modifications du Cash in ne sont visibles que sur la version du site ».
- `CashInTab.js` : le format artefact (page d'origine `public/cashin.html`, mêmes données `planning/cashin`) s'ouvre par défaut pour tout le monde ; « Cash in du site » reste à un clic (choix mémorisé dans la nouvelle clé `enogia_cashin_format2` : un ancien choix ne l'empêche plus). Bouton « Prévu jusqu'à fin 2026 » ajouté à la barre de ce format (même fenêtre que dans la version du site ; clic sur une ligne = le PJ dans la page).
- Clé `localStorage` : `enogia_cashin_format2` (`artefact` par défaut, `site`).
- Fichiers : components/CashInTab.js, components/CashInNative.js (PlannedDialog exporté), App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v257 — Turbines par PJ, Cash in unique

- Demandé : « enlever le Cash in du site » ; « le bouton Prévu jusqu'à fin 2026 dans le cadran À traiter, à côté de Mois prochain » ; Turbines : « enlever la communication au responsable des turbines ainsi que tout système d'import ou d'export pour l'instant » et « une feuille qui me permet de dire, par PJ, quelles turbines, la quantité, la ou les roues et le ou les injecteurs ».
- Cash in : seul le format d'origine (`public/cashin.html`) reste ; le bouton « Prévu jusqu'à fin 2026 » de la page envoie `{src:'cashin', type:'planned'}` au site, qui ouvre la fenêtre. `CASHIN_PAGE_VERSION` = 257 (recharge la page). Clé `enogia_cashin_format2` plus lue.
- Turbines : plus d'import / export Excel ni de liste « À communiquer » (onglet, tableau d'attribution, cadran Turbines de l'accueil). Feuille « Turbines par PJ » : une ligne par PJ en cours (« Afficher les PJ expédiés » pour tout voir), turbine (100LT / 20LT / Aucune ; proposition d'après la gamme), quantité, roues, injecteurs (plusieurs séparés par des virgules, noms connus proposés), note. Données : `planning/turbines.pjSheet[PJ] = { type, qty, wheels, injectors, note, at }` — document déjà couvert par les règles.
- Fichiers : public/cashin.html, cashinData.js, components/CashInTab.js, components/TurbinesTab.js, components/TurbineBoard.js, components/RoleHome.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v258 — Planificateur : publication, annonces, dates imposées

- Demandé : « choisir les modifications que j'annonce aux utilisateurs (les heures n'intéressent pas les autres) » ; « les modèles par gamme ne s'appliquent qu'aux PJ non commencés en production » ; « à certains moments cela ne se publie pas ; je ne sais pas quand la date est imposée ni laquelle ; avoir la main sur le début d'une tâche tant qu'elle est liée ».
- Publication : la cause était le calendrier — l'écran compte les jours sans production de chaque PJ (Calendrier), la publication ne les comptait pas ; elle recalculait d'autres dates (souvent celles déjà publiées), d'où des changements qui revenaient. `publishPlan` reçoit maintenant `productionExclusions`.
- Annonces : une case par changement dans « Publier » (heures décochées par défaut) ; tout est publié, seuls les changements cochés vont au journal des modifications (page Modifications, cloche, repères ↻).
- Modèles par gamme : seulement les PJ dont la production n'a pas commencé (début ≤ aujourd'hui ou état Montage, Élec, Tests, Packaging, Expédiée) ; la fenêtre affiche « N / M PJ à venir ».
- Début d'une tâche : la fenêtre d'une tâche (Couloirs) et l'infobulle des barres disent ce qui fixe le début et la date imposée (et si elle est sans effet) ; le début choisi est respecté en gardant les liens du PJ (plus tard = date imposée, plus tôt = avance sur le lien). Même règle dans la colonne Début du Gantt.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : planner/engine.js (+test), planner/store.js, planner/Planner.js, planner/PlannerLanes.js, planner/PlannerGantt.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v259 — Bancs en frise, nivellement réglable, clic droit pour se déplacer

- Demandé : « livrées depuis le mois de mai » ; « pas de légende Autres, tout indiquer » ; « Bancs d'essai : une frise avec les 2 bancs l'un au-dessus de l'autre, allouer en glisser-déposer » ; « le clic droit enfoncé pour se déplacer sur tout le site » ; « choisir de quand à quand je nivelle la charge et sur quelle capacité ».
- Machines livrées : état Expédiée avec départ depuis le 1er mai 2026 (`SHIPPED_SINCE`, pjMeta.js) ; libellés « Livrées depuis mai » (accueil, KPI › Synthèse), « depuis le 1er mai 2026 » (Liste).
- Camemberts de la Liste et du Manager : toutes les valeurs, légende sur 2 colonnes au-delà de 6 (noms abrégés avec « … » si la place manque).
- Planificateur › Bancs d'essai : frise des 2 bancs ; glisser une machine sur l'autre banc (ou flèche haut / bas) l'y affecte ; chevauchements en rouge.
- Planificateur › Niveler la charge : fenêtre « Du / Au / Capacité (h par semaine) », puis aperçu à appliquer ou annuler comme avant.
- Clic droit maintenu + glisser : fait défiler la zone sous la souris sur tout le site (`src/pan.js`) ; un clic droit sans bouger garde son menu.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : pan.js (nouveau), index.js, pjMeta.js, components/DashboardSummary.js, components/ManagerParts.js, components/HomeView.js, components/KpiPilotage.js, planner/engine.js (+test), planner/Planner.js, planner/PlannerLoad.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v260 — Bancs dans le temps, retards contractuels, Cash in lié au planning, agenda des testeurs, ménage

- Demandé : « glisser les tests dans le temps sur la frise des bancs » ; « alertes de retard contractuel avec pénalités dans l'aperçu avant publication » ; « Cash in relié au planning : jalon qui suit le départ ou les tests, signal quand un glissement repousse un encaissement » ; « agenda des testeurs (.ics) » ; « supprimer le code mort » ; « corriger les 13 avertissements et découper App.js ».
- Planificateur › Bancs d'essai : glisser une machine à gauche / droite décale le début de ses tests en jours ouvrés, en gardant les liens du PJ (flèches ← → au clavier).
- Planificateur › Publier : encadré rouge des PJ qui dépassent (davantage) leur date contractuelle, retard avant → après et pénalités estimées ; encadré des facturations liées au planning qui reculent.
- Cash in : bouton « Jalons liés au planning » (date suivie + décalage en jours, jalon par jalon ; enregistré dans le document `cashinLinks`, clé `anc:<id>` — pas de nouveau document, règles inchangées) ; bandeau « N jalons ne suivent plus le planning » avec « Mettre à jour les dates » (écrit la facturation prévue dans `planning/cashin`, l'encaissement prévu suit le délai du jalon). Les jalons facturés ne bougent jamais.
- Tests › Par testeur : « Mon agenda (.ics) » (testeur connecté) et une icône par testeur : fichier pour Outlook / Google Agenda. Réimporter le fichier après une publication met les événements à jour (même identifiant). Un abonnement qui se met à jour seul demande un service en ligne (même décision que les e-mails).
- Ménage : anciens composants du Cash in du site supprimés (CashInNative, CashInGrid, CashInViews ; la fenêtre « Prévu jusqu'à fin 2026 » passe dans CashInPlanned.js) ; lecture Excel, fichier du responsable, import / export et « à communiquer » retirés de turbines.js (et leurs 14 tests). 0 avertissement ESLint. App.js : documents Firestore dans `src/appDocs.js`, bandeau bêta et compte connecté dans `components/AppChrome.js` (1 321 → 1 248 lignes).
- Tests : 134 / 23 suites (nouveau : ics.test.js).
- Pas de nouvelle clé `localStorage`.
- Fichiers : planner/Planner.js, penalties.js, cashinLink.js, components/CashAnchors.js (nouveau), components/CashInTab.js, components/CashInPlanned.js (nouveau), components/CashInNative.js / CashInGrid.js / CashInViews.js (supprimés), ics.js (nouveau), ics.test.js (nouveau), components/TestsTab.js, turbines.js (+test), cashinData.js, components/CalendarView.js, components/GanttView.js, components/ManagerPanel.js, components/TableView.js, parsers.js, appDocs.js (nouveau), components/AppChrome.js (nouveau), App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v261 — Découpage d'App.js (rien ne change à l'écran)

- Demandé : « continuer le découpage d'App.js ».
- `src/useAppData.js` (nouveau) : lectures temps réel et enregistrements du pool de turbines, des tests, de Production turbines, des retards et du Cash in, sortis d'App.js à l'identique.
- `src/listFilters.js` (nouveau) : état des 11 filtres de la Liste, valeurs proposées, calcul de la liste filtrée (+ `listFilters.test.js`).
- App.js : 1 248 → 1 134 lignes (1 321 avant la V260). 0 avertissement ESLint ; 135 tests / 24 suites.
- Vérifié dans le site local : Liste (33 machines, filtres), Tests, Turbines, Production turbines, Cash in, accueil.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : App.js, useAppData.js (nouveau), listFilters.js (nouveau), listFilters.test.js (nouveau), releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v262 — Page Achats / Appro et kit du responsable achats

- Demandé : « un onglet spécial pour les Achats / Appro, pour le suivi des appros des composants qu'on installe sur nos ORC ; le responsable achats travaille le fond sur son Claude, je lui fournis la forme, comme pour Jérémie ».
- Page `achats` (menu Gestion) : propriétaire + adresses de la liste « access » (Achats › Réglages). Accueil, Par PJ, Commandes, Composants, Fournisseurs, Réglages (marge avant l'arrivée du PJ, accès). Date de besoin = arrivée du PJ dans le planning − marge, sauf date saisie ; ligne en retard si la livraison prévue dépasse le besoin.
- **Règles Firestore à republier** : nouvelle ligne `achats` (même principe que `prodTurbines`). Sans elle, la page s'affiche mais n'enregistre rien. Nouveau document `planning/achats` (`beta_achats` en bêta, ajouté à la copie production → bêta).
- Kit : `npm run kit:achats` → `kit-achats/` (ignoré par git) ; retour : `npm run import:achats -- "<fichier>" --dry` puis sans `--dry`. Marche à suivre complète : `kit-achats/Marche-a-suivre.md` (source `scripts/achats-marche-a-suivre.md`).
- Production turbines et Achats / Appro : un seul titre (l'en-tête du site n'est plus ajouté au-dessus de celui de la page).
- Clé `localStorage` : `enogia_achats_tab` (sous-page ouverte).
- Fichiers : components/Achats.js (nouveau), useAppData.js, appDocs.js, App.js, firestore.rules, achats.test.js (nouveau), scripts/achats-kit.js, achats-import.js, achats-consignes.md, achats-marche-a-suivre.md (nouveaux), scripts/prodturb-kit.js (en-tête commun SHARED, kit de Jérémie inchangé), package.json, .gitignore, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v263 — Audit apple-design : glisser-déposer, menus, accessibilité

- Demandé : « toutes » (les 8 retouches de l'audit apple-design).
- Glisser-déposer maison (`src/pointerDrag.js`, avec défilement automatique près des bords comme le glisser du navigateur) dans Tests › Par testeur, le tableau des turbines et le Gantt du planificateur : l'élément suit la souris, la cible s'allume, retour au départ si refusé, Échap annule ; flèches haut / bas au clavier dans Par testeur et le Gantt.
- Planificateur : barre des Couloirs qui suit la souris en continu puis se pose sur son jour ; frise des bancs qui atterrit depuis l'endroit du lâcher.
- Menus ancrés sur le bouton cliqué (motion.js) ; « Réduire la transparence » et « Contraste élevé » du système respectés ; pastille « Non commandée » : 3 pulsations puis fixe ; doublons CSS des boutons retirés ; petits textes très légèrement espacés.
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : pointerDrag.js (nouveau), components/TestsTab.js, components/TurbineBoard.js, planner/PlannerGantt.js, planner/PlannerLanes.js, planner/Planner.js, motion.js, theme.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v264 — Checklist de debug (Tests)

- Demandé : « dans l'onglet Tests, une checklist de debug — un système de cochage de cellule par ligne, pour chaque machine, au début des phases de tests ; le testeur la remplit puis la signe ; exportée sous le même format » (modèle `PI105-047-XX0003-A-Check list debug.docx`).
- Fiche de tests d'un PJ : nouvelle étape 3 « Checklist de debug (début des tests) » (avancement, NOK, signature) ; « Remplir la checklist » ouvre le tableau : 36 contrôles en 6 sections, OK / NOK (S.O. pour les 7 lignes « Option »), problème rencontré, causalité, correctif, temps correctif, consigne du modèle ; date et nom en tête ; signature (nom, fonction, image) comme les fiches FAT. Les étapes Tests et Signatures deviennent 4 et 5.
- Export Word au format du modèle (A4 paysage, en-tête ENOGIA, tableaux gris), avec en plus le bloc « Validation » signé.
- Données : `planning/tests` (`plans[PJ].debug`) et `planning/testsign_<PJ>` (clé `debug`) — documents déjà couverts par les règles, rien à republier.
- Pas de nouvelle clé `localStorage`.
- Fichiers : debugChecklist.js, debugDocx.js, debugLogo.js, zipStore.js, components/DebugChecklist.js, debugChecklist.test.js (nouveaux), components/TestsTab.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v265 — Fiche d'un PJ (maquette B), dates des fiches projet, liaisons Cash in

- Demandé : « la piste B, mais attention certaines données ne doivent pas être mises à disposition de tout le monde, comme le cash ; les blocs appro et turbines sont encore en cours de dev » ; « dans les fiches synthèse, je suis perdu entre toutes les dates : différencier les dates initiales et les nouvelles dates automatiques ; une livraison prévue sur site client selon le temps de transport, et la date de fin projetée = MàD ORC actuelle » ; « quand je lie du cash à un PJ, pas clair quand répartir un jalon et quand c'est commun ».
- Fiche d'un PJ (Liste, Gantt, Calendrier, accueil) : ligne d'état, barre de parcours, onglets Résumé · Tests · Cash · Commentaires. Cash : seulement avec l'accès Cash in ; contrat : admins (pénalités en euros : accès Cash in). Appro et turbines non affichés.
- Fiches projet › Planning : tableau « Dates de fin et de livraison » (contrat / planning initial / prévision actuelle / écart) et durée du transport ; la livraison prévue se recalcule à chaque publication.
- Liaisons Cash in : « Réparti ÷ N » ou « Machines cochées » jalon par jalon, explications et exemples ; résumé corrigé (le montant « par machine » ne tenait pas compte des jalons non divisés).
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : components/RowDetail.js, components/ManagerFiche.js, components/CashLinks.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v266 — Production turbines : retour de Jérémie (gammes 100 kW / 20 kW)

- Demandé : intégrer le fichier renvoyé par Jérémie (`ProdTurbines-kit (1).jsx`).
- Intégré avec `npm run import:jeremie` : son kit partait de la V227 (sans ligne « Base du kit ») et la page du site n'avait pas changé depuis, donc rien n'est perdu.
- Nouveautés de la page : gamme 100 kW / 20 kW (sélecteur ; accueil, planning, stocks et durées propres à chaque gamme ; les données existantes comptent en 100 kW), lots de roues à équilibrer, turbines reconditionnées avec contrôles OK / NOK à chaque étape, consommation des pièces par étape.
- Données : même document `planning/prodTurbines`, mêmes collections (nouveaux champs `gamme`, `checks`, `conso`, `params.r20`) — règles Firestore inchangées.
- Clé `localStorage` : `enogia_prodturb_gamme` (gamme affichée).
- Kit régénéré (`npm run kit:jeremie`) : à renvoyer à Jérémie, c'est sa nouvelle base.
- Fichiers : components/ProdTurbines.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v267 — Un seul onglet Turbines (production + besoins des ORC), reprise des données de Jérémie

- Demandé : « un seul onglet Turbines, avec la prod turbine et la gestion des turbines pour les ORC ; les infos des turbines, roues et injecteurs ne sont vraies que dans la production turbines » ; « récupérer les infos que Jérémie avait dans son outil Claude ».
- Menu Gestion : « Turbines » remplace « Turbines » (ancien pool) et « Production turbines ». Accès : propriétaire + adresses de la liste d'accès de la production.
- Production : la page de Jérémie, seule saisie ; le champ « Affaire / client » d'une turbine propose les PJ du planning.
- Besoins des ORC : calculé, sans saisie (turbines nécessaires, attribuées, date de fin prévue, alertes ; turbines non attribuées ; stocks de roues et d'injecteurs).
- Importer des données (JSON), propriétaire : reprend le fichier exporté de l'outil de Jérémie ; ajoute seulement les éléments nouveaux, aperçu avant d'écrire.
- Ancienne page Turbines retirée (ses données `planning/turbines` restent dans Firestore). Cadran « Turbines (pool) » de l'accueil masqué.
- Clé `localStorage` : `enogia_turbines_tab` (sous-page ouverte).
- Kit de Jérémie régénéré (consigne : garder la propriété `pjs`).
- Fichiers : components/TurbinesHub.js (nouveau), turbinesHub.test.js (nouveau), components/ProdTurbines.js, components/TurbinesTab.js et TurbineBoard.js (supprimés), components/RoleHome.js, App.js, scripts/prodturb-consignes.md, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v268 — Import des données de production ouvert à Jérémie

- Demandé : « mettre à disposition le bouton importer à Jérémie ».
- Turbines › Production : « Importer des données (JSON) » visible pour toutes les personnes de la liste d'accès de la production (en plus du propriétaire). Les règles Firestore autorisent déjà leurs écritures sur `planning/prodTurbines` : rien à republier.
- Pas de nouvelle clé `localStorage`.
- Fichiers : components/TurbinesHub.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v269 — Sous-étapes au clic, dates contractuelles calculées

- Demandé : « on ne voit plus les sous-étapes quand on clique dessus » ; « la Tf contractuelle à côté du T0, calculée par un ajout de semaines ; une ligne MàD ORC et une ligne Livraison sur site avec date contractuelle, prévisionnelle et effectuée ; cocher s'il y a un transport et de combien de jours, la MàD contractuelle se met à jour ».
- Fiche d'un PJ : clic sur une étape du parcours → ses sous-étapes (re-clic pour fermer).
- Fiches projet › Contrat & roadmap : T0, durée en semaines, Tf (échéance = T0 + semaines), case « Livraison sur site client (avec transport) » + jours. Avec transport : MàD contractuelle = échéance − transport ; sans : MàD = livraison = échéance. Les dates calculées sont enregistrées dans les champs habituels (pénalités, rapports, alertes).
- Fiches projet › Dates de fin et de livraison : contractuelle, prévisionnelle (à chaque publication), effectuée (départ réel ; livraison réelle saisie quand il y a transport), écart au contrat.
- Nouveaux champs de fiche (`planning/pjMetaOverrides`) : `contratSemaines`, `transport`, `livrReelle` — document déjà couvert par les règles.
- Pas de nouvelle clé `localStorage`.
- Fichiers : penalties.js, contractDates.test.js (nouveau), components/ManagerFiche.js, components/RowDetail.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v270 — Turbines par PJ et SAV, checklist de debug, sous-étapes, notifications

- Demandé : « le cochage de la checklist de debug ne fonctionne pas » ; « les sous-étapes doivent être toujours visibles » ; « une notification de commentaire ouvre la fiche pop-up à l'endroit des commentaires » ; « dans les besoins turbines, une liste des PJ et des besoins SAV, on glisse dessus des turbines disponibles de la production ; sur chaque fiche projet la turbine, la roue et l'injecteur ; une turbine libre / terminée prise doit sortir de son stock ; les besoins doivent remonter dans son planning ».
- Checklist de debug : chaque case cochée est gardée (la précédente était écrasée).
- Fiche d'un PJ : sous-étapes de l'étape en cours affichées d'office ; clic sur une autre étape = les siennes.
- Cloche : commentaire → fiche du PJ, onglet Commentaires ; projet modifié → fiche, Résumé.
- Turbines › Besoins ORC et SAV : PJ en cours + besoins SAV (« ＋ Besoin SAV »), turbines disponibles à glisser (ou « Attribuer… ») ; une turbine prête attribuée sort du stock de la production (marquée livrée, arbre livré, 1 injecteur vierge décompté) ; × = retour au stock.
- Turbines › Production : encart « Demandes ORC et SAV » (date, turbine, roue, injecteur, stock, turbines attribuées).
- Fiches projet : section « Turbine » (configuration, roue, injecteur parmi les références de la production).
- Données : `planning/pjMetaOverrides` (`turbCfg`, `turbRoue`, `turbInj`) ; `planning/prodTurbines` : collection `besoins`, champs de turbine `besoin`, `sortieOrc`, `injPris`, `injDemande` — documents déjà couverts par les règles.
- Kit de Jérémie : à régénérer (`npm run kit:jeremie`) ; consignes : garder la prop `demandes` et ces champs.
- Pas de nouvelle clé `localStorage`.
- Fichiers : turbineNeeds.js (+ test, nouveaux), components/TurbinesHub.js, components/ProdTurbines.js, components/ManagerFiche.js, components/RowDetail.js, components/MentionBell.js, testPlan.js, App.js, turbinesHub.test.js, scripts/prodturb-kit.js, scripts/prodturb-consignes.md, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v271 — Cloche plus visible, « Vu » sur les commentaires, besoins turbines par emplacement

- Demandé : « cloche pas assez visible » (piste C retenue) ; « montrer que j'ai pris en compte un commentaire » (« Vu ») ; « besoins ORC : design pas clair ; turbines prêtes avec / sans roue ; stock de roues et d'injecteurs aussi en glisser-déposer, qui met à jour le stock de Jérémie ; roue et injecteur à installer signalés par PJ » ; « rien dans l'onglet de Jérémie » ; « fiche projet : piste A, et nombre de bouchages de l'injecteur borné par l'injecteur ».
- Cloche : « N à traiter » écrit, tintement et halo à chaque nouvelle demande, aperçu 6 s de la nouvelle mention (Ouvrir / Vu).
- Commentaires : « Vu » et « Traité » pour la personne citée, visibles de tous (fiche pop-up et fiches projet). Données : `seen` à côté de `resolved` dans `planning/comments`.
- Turbines › Besoins ORC et SAV : stock de la production en tuiles (turbines prêtes / sans roue / en fabrication, roues, injecteurs vierges ou bouchés) ; chaque turbine attendue = emplacement turbine + roue + injecteur ; glisser = sortie du stock (quantités de Jérémie mises à jour), × = retour. Nouvelle collection `allocs` dans `planning/prodTurbines` (déjà couvert par les règles).
- Turbines › Production : encart « Demandes ORC et SAV » retiré.
- Fiches projet › Turbine : cartes, pastilles avec stock, bouchages (`turbInjB`).
- Kit de Jérémie à régénérer (`npm run kit:jeremie`) : consignes 7 bis mises à jour (champs `besoin`, `sortieOrc`, collections `besoins` et `allocs`).
- Pas de nouvelle clé `localStorage`.
- Fichiers : turbineNeeds.js (+ test), components/TurbinesHub.js, components/ProdTurbines.js (retour V269), components/ManagerFiche.js, components/CommentMarks.js (nouveau), components/ProjectModal.js, components/RowDetail.js, components/MentionBell.js, mentions.js, styles.css, App.js, scripts/prodturb-kit.js, scripts/prodturb-consignes.md, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v272 — Checklist de debug en PDF, section Turbine compacte

- Demandé : « exporter la checklist de debug en PDF uniquement » ; « la place pour les turbines est trop importante dans la fiche synthèse ».
- Tests › checklist de debug : « Exporter en PDF » ouvre la checklist au format du modèle (A4 paysage) et lance l'impression : choisir « Enregistrer au format PDF ». Le nom proposé est celui du modèle. Si le navigateur bloque la fenêtre, un message le dit.
- Fiches projet › Turbine : trois lignes courtes (turbine, roue, injecteur + bouchages).
- Pas de nouvelle clé `localStorage`, pas de nouvelle donnée.
- Fichiers : debugPdf.js (nouveau), debugDocx.js et zipStore.js (supprimés), debugChecklist.test.js, components/DebugChecklist.js, components/ManagerFiche.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v273 — Besoins turbines en plateaux, fiches projet plus lisibles (audit apple-design)

- Demandé : « Oui, tout » sur la maquette « Besoins v2 et audit des fiches synthèse ».
- Turbines › Besoins ORC et SAV : un plateau par turbine attendue (turbine · roue · injecteur) ; la pièce prévue est écrite dans son logement ; pendant le glisser, les logements compatibles s'allument et celui de la bonne référence passe en vert ; toucher une tuile puis un logement marche aussi ; « Remplir automatiquement » propose une affectation du stock, annulable ; anneau d'avancement par PJ et barre de progression.
- Fiches projet : onglets collés en haut (Pilotage, Planning, Machine, Finance, Suivi) ; chiffres clés sous l'en-tête ; nouvelle zone Machine (S/N, certification, présence aux tests, turbine) ; zones sans bordure ; étiquettes grises ; feux plus grands ; « ✓ Enregistré » (ou l'échec) après chaque saisie.
- Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : turbineNeeds.js (+ test), needsView.test.js (nouveau), components/TurbinesHub.js, components/ManagerFiche.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v274 — Bilan mensuel des KPI, roues imposées, fiches sans trous

- Demandé : « liste des accomplissements du mois dernier et du mois d'avant, objectifs du mois en cours et du suivant » ; « livraison sur site effectuée pas claire, on ne la maîtrise pas » ; « cadrans disproportionnés, beaucoup de blancs » ; « séparer les turbines prêtes avec et sans roue ; message d'erreur si la roue ne correspond pas » ; « couleurs SAV / ORC, taille des cadrans, drapeaux » ; « pousser l'audit au max ».
- KPI › Bilan mensuel : quatre colonnes (deux mois passés, mois en cours, mois suivant), jalons faits / en retard / prévus, écart à l'initial, note libre par mois (enregistrée dans `planning/profiles.monthNotes`).
- Turbines › Besoins : trois groupes de turbines ; mauvaise roue refusée avec message ; ORC en marine, SAV en violet ; drapeaux.
- Fiches projet : blocs rangés en colonnes sans trous ; tailles de texte harmonisées ; livraison sur site « en transport · non confirmée » (date estimée) puis « confirmée ».
- Pas de nouvelle clé `localStorage`. Règles Firestore inchangées (`profiles` déjà écrit par le propriétaire).
- Fichiers : monthReview.js (+ test), components/KpiBilan.js (nouveaux), components/ManagerPanel.js, components/ManagerFiche.js, components/TurbinesHub.js, turbineNeeds.js (+ test), styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v275 — Vue CODIR compacte, jalons par mois, fiches mieux remplies

- Demandé : « cadrans de Dérives trop grands ; sur la vue CODIR un résumé des PJ tenus à date par étape pour des captures PowerPoint » ; « la sévérité des retards ne porte-t-elle que sur les expédiées ? je dois pouvoir choisir » ; « plus de graphiques : arrivées par mois, tests par mois… » ; « fiche projet : trop de zones sans information, finance et machine côte à côte, frise à droite » ; « un graphique des départs, tests et arrivées sur les mois du bilan ».
- Réponse sur la sévérité : elle portait sur toutes les machines qui ont un planning initial (filtres du Manager appliqués), expédiées ou non. Un choix Toutes / En cours / Expédiées s'applique maintenant à toute la vue CODIR.
- KPI › Dérives : résumé compact par étape, jalons par mois, cadrans resserrés. KPI › Bilan mensuel : graphique des quatre mois.
- Fiches projet : Planning (contrat | jalons), Machine | Finance.
- Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : components/ManagerPanel.js, components/KpiBilan.js, components/ManagerFiche.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v276 — Période de la vue CODIR, fiche projet plus compacte

- Demandé : « Promesse vs Réalité : choisir les mois pris en compte » ; « mieux gérer les cadrans des fiches projet (audit apple-design) » ; « installer wshobson/agents et l'utiliser pour les KPI à chaque fois ».
- KPI › Dérives : période (mois promis) pour toute la vue CODIR et le résumé par étape.
- Fiches projet : statut global en lignes, indicateurs en une rangée, frises plus basses, jalons payés repliés.
- Skills installés : `kpi-dashboard-design`, `data-storytelling` (dans `.claude/skills/`, non versionnés).
- Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : components/ManagerPanel.js, components/ManagerFiche.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v277 — Fiche projet resserrée (fin de l'audit apple-design)

- Demandé : « Oui, fais-les » (Machine plus basse, composants plus serrés, Suivi plus court).
- Fiches projet : Finance sur toute la largeur (3 colonnes), Machine à côté de Suivi ; Turbine en lignes courtes ; composants en lignes de 30 px, ajout replié ; actions et mitigations : deux lignes ouvertes visibles, le reste derrière « Afficher tout ». Hauteur d'une fiche type : environ 2 320 → 2 060 px.
- Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : components/ManagerFiche.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v278 — Répartition des machines, alertes KPI, checklist de debug modifiable

- Demandé : « des camemberts pour la répartition des machines ; utiliser le skill KPI pour l'onglet KPI » ; « pouvoir ajouter ou enlever des éléments de la liste de debug ».
- KPI › Synthèse : méthode de calcul au survol de chaque chiffre, bloc « À surveiller », répartition des machines (état, gamme, pays, chef de projet) avec le choix En cours / Expédiées / Toutes.
- Checklist de debug : « Modifier la liste » — pour cette machine (testeur) ou pour toutes (administrateurs, modèle commun) ; l'export PDF suit la liste modifiée.
- Données : `planning/tests.debugModel`, `plans[PJ].debug.hide` / `extra` — document déjà couvert par les règles.
- Pas de nouvelle clé `localStorage`.
- Fichiers : debugChecklist.js (+ test), debugPdf.js, components/DebugChecklist.js, components/TestsTab.js, components/RowDetail.js, components/KpiPilotage.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v279 — Objectifs chiffrés sur tous les KPI

- Demandé : « objectifs chiffrés, et passer tous les sous-onglets KPI au skill KPI ».
- KPI : en-tête commun sur chaque sous-onglet (question, période, méthode, objectifs : valeur, objectif, écart) ; « Objectifs » pour les régler (propriétaire, `planning/profiles.kpiTargets`).
- Pas de nouvelle clé `localStorage`. Règles Firestore inchangées.
- Fichiers : kpiTargets.js (+ test), components/KpiHead.js (nouveaux), components/ManagerPanel.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v280 — Page Checklists, période des objectifs, vue CODIR corrigée

- Demandé : « une page pour importer une checklist, ajouter ou modifier des lignes ; impossible sur les PJ » ; « choisir les données des objectifs par mois ou sur plusieurs mois » ; « vue CODIR : le mois passé ne devrait pas donner 6/22 arrivées tenues ».
- Tests › Checklists (administrateurs) : import Word (format du modèle) ou Excel collé, édition des sections et contrôles, « Enregistrer », « Modèle d'origine ». Les fiches de tests des PJ n'ont plus « Modifier la liste ».
- KPI : sélecteur de période sur les objectifs.
- Vue CODIR : « Mois passés » prenait tous les mois jusqu'au mois dernier (d'où 22 arrivées) ; remplacé par « Mois dernier », « Mois en cours », « 3 derniers mois », « Année », « Tout ».
- Données : `planning/tests.debugModel.sections` (document déjà couvert par les règles).
- Pas de nouvelle clé `localStorage`.
- Fichiers : checklistImport.js, components/ChecklistsView.js (nouveaux), debugChecklist.js (+ test), components/DebugChecklist.js, components/TestsTab.js, components/RowDetail.js, kpiTargets.js (+ test), components/KpiHead.js, components/ManagerPanel.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v281 — Refonte des KPI (réponse, preuve, action)

- Demandé : « Oui, code-la » (maquette « Refonte KPI »).
- KPI : sur chaque sous-onglet, la réponse en une phrase calculée sur le planning publié, les chiffres face aux objectifs, un graphique adapté à la question (avec « Voir en tableau »), puis « À faire ». L'ancien contenu reste dessous (« Détail »), sauf la Synthèse dont l'ancien tableau de pilotage est remplacé.
- Explorer : mesure × découpage × machines en barres triées.
- Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : kpiStory.js (+ test), components/KpiStory.js (nouveaux), components/ManagerPanel.js, components/KpiHead.js, theme.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v282 — Audit apple-design, lot 1 (sans changement visible)

- Demandé : « Lots 1 et 2 » (lot 2 = maquette à valider d'abord).
- Zones de clic d'au moins 28 × 28 px pour tous les petits boutons (dessin inchangé) ; cases à cocher ≥ 16 px.
- Textes 11 / 11,5 / 10,5 px → 12 px et 12,5 → 13 px sur tout le site ; initiales des avatars ≥ 9 px.
- Une seule capacité atelier (planificateur, 175 h sans plan) pour l'accueil et les KPI ; l'accueil compte les jours sans production.
- Plus d'animation de largeur (Besoins turbines, barres de progression) ; tableau des Modifications sans double cadre.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : a11yFallback.js, styles.css, pjMeta.js, components/KpiPilotage.js, RoleHome.js, HomeView.js, ManagerPanel.js, TurbinesHub.js, ChangesTable.js, ChangesView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v283 — Audit apple-design, lot 2 (mise en page)

- Demandé : « Go, les cinq » (maquette du lot 2).
- Liste : vue d'ensemble en une ligne, « Répartitions » déplie les 4 graphiques (repliée par défaut).
- Planificateur : une ligne d'état + une ligne d'outils (menus Affichage, Outils, ＋ Ajouter) ; charge atelier repliée en une ligne.
- Retards : causes sans retard en bande étroite.
- Personnes et site : onglet « Accès » séparé, une ligne par personne, filtres par rôle.
- Gantt : légende en haut, lignes de 44 px, n° de série au survol.
- Clé `localStorage` : `enogia-dashboard-collapsed2` (remplace `enogia-dashboard-collapsed`) ; réglage du planificateur `ui.loadFold`.
- Fichiers : components/DashboardSummary.js, planner/Planner.js, planner/PlannerLoad.js, components/ManagerParts.js, components/PeopleRoles.js, components/ManagerPanel.js, components/GanttView.js, pjMeta.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v284 — Audit apple-design, lot 3

- Demandé : « Oui, le lot 3 ».
- Cash in : bouton « Haut de page » flottant, cases à cocher 16 px (format artefact gardé ; `CASHIN_PAGE_VERSION` 284).
- Accueil : chiffres clés en poids 500 ; cadran Tests en une ligne de chiffres.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : public/cashin.html, cashinData.js, components/HomeView.js, components/RoleHome.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v285 — Audit croisé, lots A et B

- Demandé : « Oui, A et B » (audit multi-skills).
- Police héritée par les boutons et champs ; contrastes corrigés (liens de l'accueil, initiales des avatars, « i » de la Liste) ; titres h2 et en-tête de page ; texte complet au survol des textes coupés ; Liste au téléphone sans chevauchement.
- Cloche : rouge = demandes qui vous attendent ; projets modifiés en gris.
- Mode Clair / Sombre / Auto (comme l'ordinateur, par défaut).
- « Expédiées depuis mai » ; chiffres affichés directement ; « touchez » sur écran tactile.
- Clé `localStorage` : `enogia_darkPref` (light / dark / system), `enogia_darkMode` encore écrit.
- Fichiers : styles.css, a11yFallback.js, pjMeta.js, App.js, components/HomeView.js, TableView.js, DashboardSummary.js, TestsTab.js, MentionBell.js, ThemePicker.js, SharedUI.js, KpiPilotage.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v286 — Système de design (lot D de l'audit croisé)

- Demandé : « B, B, B, bulle maison » (maquette v286-systeme).
- Rayons 4 / 8 / 12 + pilule partout (313 valeurs ramenées) ; bouton commun `btn()` / `Btn`, action principale en encre ; étiquettes en Satoshi (IBM Plex Sans retirée).
- Bulle maison (`src/tips.js`) à la place des bulles du navigateur : souris, clavier, doigt.
- Planificateur : barre d'outils sur deux lignes quand l'écran est étroit.
- Pas de nouvelle donnée ni de clé `localStorage`. Kits de Jérémie et du responsable achats à renvoyer (rayons changés dans leurs pages).
- Fichiers : theme.js, tips.js (nouveau), index.js, styles.css, components/SharedUI.js, ManagerFiche.js, ReleaseNotes.js, SavedViews.js, planner/Planner.js, public/index.html, + rayons dans la plupart des composants, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v287 — Fenêtres du Planificateur au clavier

- Demandé : « Fait les corrections + continue l'audit » (audit par skill).
- Planificateur : les 7 fenêtres (Publier, Modèles par gamme, Historique, Plan vierge, Nouveau PJ, Nouvelle tâche, Niveler) sont modales et nommées, prennent le focus, se ferment avec Échap.
- Rapport : maquettes-design/audit-par-skill.html (publié).
- À faire par Gabriel : retirer les pénalités ajoutées par erreur sur PJ473 (Fiches projet › PJ473 › Pénalités de retard › Retirer).
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : planner/Planner.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v288 — Actions plus sûres (lot E)

- Demandé : « Oui, le lot E ».
- Fenêtre de confirmation du site (`src/confirm.js`) à la place de 18 confirmations et d'une saisie du navigateur ; restent les 3 de Production turbines (kit de Jérémie).
- Pénalités : brouillon avant enregistrement. Fiche projet : « Annuler » 5 s après chaque enregistrement.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : confirm.js (nouveau), components/AppChrome.js, ChecklistsView.js, CompCatalog.js, EtatsDialog.js, FicheContrat.js, ImportHistory.js, ManagerFiche.js, PeopleRoles.js, PointHebdo.js, TurbinesHub.js, SharedUI.js, planner/Planner.js, PlannerGantt.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v289 — Démarrage plus rapide (lot G)

- Demandé : « Lot G (rapidité) ».
- Paquet JavaScript de départ : 759 → 399 Ko compressé (−47 %). Les grandes pages sont chargées à leur première ouverture ; la bibliothèque de graphiques n'est plus chargée au démarrage.
- Écoutes du défilement passives ; Tests : barres de la grille sans animation d'entrée.
- Non fait : sortir les états d'App.js (69) — gain faible, risque élevé.
- Après déploiement : le premier clic sur une grande page la télécharge (≈ 10 à 115 Ko), ensuite elle est en cache.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : App.js, loadWeeks.js (nouveau), components/EtatControls.js (nouveau), components/MiniPie.js (nouveau), KpiPilotage.js, ManagerParts.js, RoleHome.js, TableView.js, DashboardSummary.js, TestsTab.js, RowMenu.js, SharedUI.js, tips.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v290 — Rapport CODIR plus clair (lot F)

- Demandé : « Go » (maquette du lot F).
- Rapport CODIR : réponse en une phrase, « À décider aujourd'hui » (reformulable avant l'export), 4 chiffres, tableau ; page PJ en trois colonnes ; 5 tailles de texte, casse normale, couleurs de texte lisibles. Gabarit ENOGIA inchangé.
- KPI › Dérives (886 px replié au lieu de 5 659) et Bilan mensuel : détail derrière un bouton.
- Point hebdo, Machines ORC, Couloirs : couleurs de texte et casse corrigées.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : components/CodirReport.js, ManagerPanel.js, PointHebdo.js, Series.js, planner/PlannerLanes.js, styles.css, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v291 — Cohérence finale (lot H)

- Demandé : « Oui, le lot H ».
- Boutons : style commun dans Fiches projet, Tests et Retards (une seule action principale pleine).
- Texte : jetons `FZF` à l'échelle 12 · 13 · 14 · 16 ; tailles en dur alignées dans ces pages.
- Graphiques : déjà conformes (valeurs écrites, une couleur par graphique dans les récits) — pas de changement.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : theme.js, components/ManagerFiche.js, FicheContrat.js, TestsTab.js, ManagerParts.js, TableView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v292 — Jours sans production, lien calendrier / planificateur, tâches ajoutées

- Demandé : bouton commun sur les pages restantes ; jour sans production = charge répartie sans changer la date de fin ; avertissement sur le lien Planificateur / Calendrier / Gantt ; noms et couleurs des tâches ajoutées ; comptage des chiffres de la Liste ; retrait de « départ passé pas encore Expédiée » sur la Liste.
- Planificateur : un jour sans production garde la fin de la production et répartit les heures sur les autres jours ; bandeau « modifications pas encore publiées ».
- Calendrier : note dans le menu « Production du … ».
- Couleurs d'étape du planificateur = celles du Gantt ; tâches ajoutées à la couleur de leur phase, nom lisible.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : planner/engine.js (+test), planner/Planner.js, PlannerGantt.js, PlannerLoad.js, PlannerLanes.js, components/CalendarView.js, DashboardSummary.js, SharedUI.js, TableView.js, CommentsView.js, CommentsKanban.js, TurbinesHub.js, ChangesView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v293 — Achats / Appro (retour du kit) et début de production

- Demandé : intégrer la mise à jour du kit achats ; « la production peut avoir sa date de début qui change ».
- Achats / Appro : page du responsable achats (fiches machine, nomenclatures, articles, fournisseurs, PO, configuration, connexion Odoo sans clé API).
- Nouvelles collections dans le même document `planning/achats` : `projets`, `po`, `odooSync` ; `params.odoo`, `params.odooDemande`, `params.scopes`. Règles Firestore inchangées.
- Synchronisation Odoo : la page n'appelle jamais Odoo ; une fonction serveur (à écrire) lit `params.odoo` et la clé API dans un coffre de secrets, écrit `po` et `odooSync`.
- Planificateur : jours sans production en tête de la production → début reculé, fin inchangée.
- Fichiers : components/Achats.js, achats.test.js, planner/engine.js (+test), components/CalendarView.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v294 — Synchronisation Odoo des PO (Cloud Function)

- Demandé : « faire la synchronisation avec Odoo sur la page achats / appros » (choix : Cloud Function Firebase).
- Nouveau dossier `functions/` (fonctions `odooSyncDemandeProd`, `odooSyncDemandeBeta`, `odooSyncNuit`), `firebase.json`, `.firebaserc` ; mode d'emploi `functions/LISEZMOI.md`.
- À faire par Gabriel : compte technique + clé API Odoo, forfait Blaze, `firebase functions:secrets:set ODOO_API_KEY`, `firebase deploy --only functions`, puis Réglages › Connexion Odoo dans la page (bêta d'abord).
- Le site lui-même ne change pas (page Achats déjà prête depuis la V293) ; pas de nouvelle règle Firestore (la fonction écrit avec les droits du serveur).
- Fichiers : functions/index.js, odoo.js, convert.js, test/*.js, package.json, LISEZMOI.md ; firebase.json, .firebaserc, .gitignore, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v295 — Synchronisation Odoo débloquée

- Constat : demande faite le 09/11 avant le déploiement des fonctions → jamais traitée, bouton « Synchroniser maintenant » désactivé pour toujours.
- Correctif : une demande sans réponse depuis plus de 5 min ne bloque plus le bouton ; message « restée sans réponse du serveur ».
- Pas de nouvelle donnée ni de clé `localStorage`. Kit achats régénéré (`npm run kit:achats`).
- Fichiers : components/Achats.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v296 — Compte rendu de la synchronisation Odoo

- Constat : « 0 ligne(s) » sans explication.
- Compte rendu : commandes et lignes lues, lignes de commandes annulées, sans n° de projet, écartées faute de fiche machine (exemples de valeurs Odoo).
- À déployer : `firebase deploy --only functions` (serveur) et le site (affichage du message).
- Fichiers : functions/convert.js, functions/index.js, functions/test/convert.test.js, components/Achats.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v297 — Réglages des achats ouverts au responsable achats

- Demandé : « que Alexis ait accès à la page Réglages dans l'onglet Achats / Appro ».
- Réglages visibles par toute personne de la liste d'accès ; la liste d'accès elle-même reste au propriétaire.
- Règles Firestore inchangées (la liste d'accès pouvait déjà écrire le document). Kit achats régénéré.
- Fichiers : components/Achats.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v298 — Kits Achats et Production turbines réparés

- Demandé : « le nouveau kit pour Alexis afin qu'il l'utilise sur son Claude ».
- Défaut trouvé en le testant : depuis la V286, les kits ne s'ouvraient plus (`btn` déclaré deux fois). Corrigé pour les deux kits (`themeFor`).
- Kit Achats : données d'exemple au format actuel, synchronisation Odoo simulée dans l'aperçu ; consignes mises à jour (Odoo, collections, rayons, Réglages).
- Rien ne change dans le site. Kits régénérés : `kit-achats/` et `kit-jeremie/` (à renvoyer).
- Fichiers : scripts/prodturb-kit.js, achats-kit.js, achats-import.js, achats-consignes.md, achats-marche-a-suivre.md, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v299 — Besoins turbines : onglets ORC / SAV, cartes et frise (piste B)

- Demandé : autre présentation des Besoins ORC et SAV ; roues et injecteurs plus visibles que le S/N ; différencier turbine allouée / installée ; date estimée de mise à disposition face au besoin. Maquette V299, piste B validée.
- Onglets Besoins ORC / Besoins SAV, cartes par besoin, roue et injecteur en grand, Allouée (bleu) / Installée (vert, date, bouton « Marquer installée »), disponibilité et écart sur une frise.
- Nouvelle donnée : `planning/prodTurbines.turbines[id].installee` (date ISO), écrite seulement par le bouton (même document, règles inchangées). Nouvelle clé `localStorage` : `enogia_nd_kind` (onglet ORC / SAV).
- Fichiers : turbineNeeds.js (+test), components/TurbinesHub.js, needsView.test.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v300 — Besoins turbines compacts (maquette V300)

- Demandé : ORC et SAV dans la même feuille ; autre passage Production → Besoins ; cadrans trop grands ; l'attribution cassait la mise en page ; pas d'indication visuelle de l'attribution ; roues et injecteurs en premier dans le stock ; pouvoir allouer une turbine sans roue (déjà possible, gardé et rendu visible).
- Bascule Production / Besoins en deux grands boutons chiffrés ; une feuille ORC + SAV filtrable ; cartes compactes, logements de hauteur fixe à 4 états ; stock réordonné.
- Clé `localStorage` `enogia_nd_kind` : valeurs all / pj / sav (défaut all). Pas de nouvelle donnée.
- Fichiers : components/TurbinesHub.js, needsView.test.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v301 — Besoins turbines lisibles (retours V300)

- Demandé : nom complet de l'injecteur ; valider (installer) une turbine allouée ; voir l'ordre de besoin des PJ ; injecteur aussi clair que roue et turbine ; turbine déjà montée avec roue = stock de roues inchangé, stock plus clair ; roue et injecteur avant les turbines prêtes ; cadrans ORC / SAV en couleur légère.
- Rang de besoin sur chaque carte, fonds ORC / SAV, logements sur 3 lignes avec noms complets, « Marquer installée » dès l'allocation (confirmation s'il manque une pièce), stock d'injecteurs par référence, turbines prêtes titrées par leur roue.
- Pas de nouvelle donnée ni de clé `localStorage`.
- Fichiers : components/TurbinesHub.js, turbineNeeds.js (+test), needsView.test.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v302 — Besoins turbines : priorité modifiable, regroupement par mois

- Demandé : turbine installée = roue et injecteur non modifiables ; fonds plus légers (ORC bleu, SAV violet) ; changer l'ordre de priorité et regrouper par mois ; frise peu claire ; retirer « 2 × 100 kW (gamme) » des tuiles ; bien séparer les types de stock.
- Nouvelle donnée : `planning/prodTurbines.ordre.besoins = { keys, at }` (ordre choisi), même document, règles inchangées. Pas de nouvelle clé `localStorage`.
- Fichiers : turbineNeeds.js (+test), components/TurbinesHub.js, needsView.test.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v303 — Besoins turbines : titres de mois collants en verre dépoli

- Maquette `maquettes-design/v303-effets-skills.html` (effets des autres skills) ; choix : apple-design sans cacher le stock.
- Barre d'outils et titres de mois en verre dépoli, collés en haut ; appui 0,97 sur les logements à remplir. Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : components/TurbinesHub.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v304 — Menu par métier

- Maquette `maquettes-design/v304-menu-acces.html` (onglet « Le menu » validé).
- Menu en trois rubriques (Travailler, Suivre, Régler) ; Planning réunit Liste, Gantt, Calendrier, Planificateur et Modifications (onglets en tête de page) ; l'Espace Manager n'est plus une entrée : Projets, Pilotage, Calendrier de production, Personnes et site ouvrent ses pages. Droits inchangés. Pas de nouvelle donnée, pas de nouvelle clé `localStorage`.
- Fichiers : App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v305 — Accès par rôle et par page

- Maquette `maquettes-design/v304-menu-acces.html` (onglet « Les accès » validé).
- Page Régler › Accès (propriétaire seul) : rôle de chaque personne (planning/profiles, le même que l'accueil), niveau par page et par rôle (Masqué, Lecture, Modifier, Admin), aperçu du menu.
- Nouveau document `planning/access` (`beta_access` en bêta) : `{ on, roles, levels, at, by }`. Rien ne change tant que « Activer les nouveaux accès » n'a pas été cliqué.
- **Règles Firestore à republier avant d'activer** (firestore.rules, voir SECURITE.md) : sinon les personnes qui reçoivent un accès Modifier sur Turbines, Achats ou Finance ne pourront pas enregistrer, et les anciens admins garderont leurs droits côté base.
- Après activation : la liste « Accès Manager » (managerEmails) et les listes « Accès » des Turbines et des Achats ne comptent plus.
- Fichiers : access.js (+test), components/AccessPage.js, App.js, components/ManagerPanel.js, profiles.js, appDocs.js, useAppData.js, firestore.rules, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v306 — Menu masqué, sélecteur de vues, sombre graphite

- Maquette `maquettes-design/v306-navigation.html` (choix A + 1 + 2).
- Menu caché au bord gauche (zone de 8 px, ☰, Ctrl + B), épinglable ; sous-pages dépliées sous l'entrée active et au survol.
- Planning : sélecteur segmenté Liste · Gantt · Calendrier (touches 1, 2, 3) + boutons Planificateur et Modifications.
- Mode sombre en gris neutres (graphite).
- Nouvelle clé `localStorage` : `enogia_nav_pin2` (menu épinglé). Pas de nouvelle donnée.
- Fichiers : App.js, components/PlanSwitch.js, theme.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v307 — Le même sélecteur de vues partout

- Sélecteur segmenté (PlanSwitch) dans Tests, Turbines, Projets (Fiches projet · Point hebdo · Machines ORC), KPI, Retards, Calendrier de production, Personnes et site ; vues de Tests et de Turbines dans le menu. Titre « Espace Manager » et bouton mallette retirés. Achats / Appro inchangé (page du kit).
- Pas de nouvelle donnée ni de nouvelle clé `localStorage`.
- Fichiers : App.js, components/PlanSwitch.js, ManagerPanel.js, TestsTab.js, TurbinesHub.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v308 — Accès : Rôles, puis Accès par page

- Page Régler › Accès en deux sous-pages : Rôles (création, renommage, membres) et Accès par page (un rôle à la fois, niveau par page et par sous-page).
- `planning/access.levels` contient aussi les sous-pages (« planning.gantt », « tests.catalog »…) ; le niveau d'une page reste le plus haut de ses sous-pages (règles Firestore inchangées depuis la V305 : toujours à republier avant d'activer).
- Fichiers : access.js (+test), components/AccessPage.js, App.js, ManagerPanel.js, TestsTab.js, TurbinesHub.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v309 — La fiche d'un PJ montre sa turbine et ses achats

- Fiche d'un PJ (Liste, Gantt, Calendrier, accueil) : onglets et tuiles Turbine (Turbines › Besoins) et Achats (Achats / Appro), en lecture, pour les personnes qui ont accès à ces pages ; bouton pour ouvrir la page d'origine.
- Pas de nouvelle donnée ni de nouvelle clé `localStorage`.
- Fichiers : pjDossier.js (+test), components/RowDetail.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v310 — Calendrier en vue Mois, fiche d'un PJ → Tests

- Calendrier : bouton « Mois » (à côté de Semaine / Jour) — jalons, production et tests jour par jour, « + N autres », clic = fiche du PJ. Clé `enogia_calMode` peut valoir `month`.
- Fiche d'un PJ : tuile Tests et bouton « Ouvrir dans Tests » → Tests › Par semaine, fiche de tests du PJ ouverte (selon les accès).
- Brique commune `OpenIn` (SharedUI.js) pour les liens « Ouvrir dans … ».
- Pas de nouvelle donnée Firestore.
- Fichiers : components/CalendarMonth.js (nouveau), CalendarView.js, RowDetail.js, SharedUI.js, TestsTab.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v311 — Briques communes (revue, point 4, lot 1)

- SharedUI.js : `hoverVars`, `Pill`, `PILL_TONES`, `Chip`, `chipStyle`, `Panel` ; styles.css : classes `e-hov`, `e-hov-ink`, `e-lift`, `e-chip`.
- Survols JavaScript remplacés par du CSS : App (menu), TableView, GanttView, CalendarView, CommentsView, Feux, ManagerParts, ManagerFiche, bouton d'import.
- Pastilles / puces locales branchées sur les briques : RowDetail, HomeView, ManagerFiche, Series, MultiApply, PeopleRoles.
- Pas de nouvelle donnée ni de nouvelle clé `localStorage`.

## v312 — Calendrier en barres continues, début de production, départ modifiable

- Calendrier (Jour / Semaine) : une barre par machine (réception, production, tests, packaging), visites en étiquettes, bouton « Planning initial » (clé `localStorage` `enogia_cal_ini`).
- Début de production : champ `debutProd` des lignes de `planning/current`, rempli **à la prochaine publication** du planificateur ; colonne « Début prod » de la Liste, fiche d'un PJ, Gantt, Calendrier.
- Départ modifiable par les admins (Liste, fiche d'un PJ) : écrit dans `planning/current` (+ `pendingDeparts`) et le journal des modifications ; repris dans le plan à l'ouverture du planificateur ou à la publication. Règles Firestore inchangées.
- Fichiers : planner/engine.js (+test), planner/store.js, planner/Planner.js, components/CalendarView.js, TableView.js, RowDetail.js, GanttView.js, App.js, styles.css, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v313 — Tableaux et filtres communs (revue, point 4, lot 2)

- SharedUI.js : `tableTh`, `tableTd`, `SortTh`, `useSort`, `Segmented`, `ChipGroup`.
- Tableaux branchés : CashInPlanned, KpiPilotage, KpiStory, ManagerFiche, InitialAdd, ImportHistory, ChangesTable, PlannerChanges, TestsTab.
- Filtres branchés : ManagerPanel, KpiPilotage, PointHebdo, KpiHead.
- Pas de nouvelle donnée ni de nouvelle clé `localStorage`.

## v314 — Tablette et écran tactile (revue, point 5) ; noms des rubriques du menu

- Densité « Auto » (nouvelle clé `localStorage` `enogia_density3`) : confortable au doigt, compacte à la souris.
- `@media (pointer: coarse)` (styles.css) : cibles ≥ 44 px, champs 16 px ; a11yFallback : zones de clic 44 px au doigt.
- Menu : sous-pages au premier toucher ; HoverPop : ouverture au toucher. Bandeau « Ctrl et − » retiré.
- Menu : Opérations, Gestion, Administration. Liste : « Début prod » entre Arrivée et Tests.
- Fichiers : App.js, ThemePicker.js, SharedUI.js, a11yFallback.js, styles.css, access.js, AccessPage.js, TableView.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v315 — Page « À traiter » (revue, point 6) et S/N automatiques

- Page « À traiter » (`view` inbox) : demandes à valider (S/N à attribuer, départs à reprendre, PO en retard, besoins turbine en retard), mentions, affectations, informations ; la cloche y mène.
- S/N : `serialNumbers.js` (+test) — prévus d'après l'ordo (`AAAA-NNN-CCC`), affichés en italique, fixés par « Attribuer les S/N » (écrit `numSerie` dans `planning/pjMetaOverrides`, après confirmation).
- Pas de nouvelle clé `localStorage` ; règles Firestore inchangées.
- Fichiers : serialNumbers.js (+test), components/InboxPage.js (nouveau), MentionBell.js, Series.js, RowDetail.js, TableView.js, pjMeta.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v316 — Commentaires dans Opérations

- Menu : Commentaires passe de Gestion à Opérations (App.js `NAV_TREE`, access.js).

## v317 — Commentaires simplifiés et réactions

- Page Commentaires réécrite : liste des machines + fil ; filtres À répondre / Mes PJ / Tous (Tous : admins, propriétaire, rôle direction) ; un CdP voit ses PJ et les fils où il est cité.
- Réactions emoji sur un commentaire : champ `reactions` des commentaires (`planning/comments`, déjà écrit par tous les comptes : règles inchangées).
- « Envoyer à… » remplace la sélection multiple ; Kanban retiré (CommentsKanban.js supprimé).
- Nouvelles clés `localStorage` : `enogia_cmt_filter`, `enogia_cmt_seen_<adresse>` (anciennes `enogia_commentsMode` plus lue).
- Fichiers : components/CommentsView.js, components/Reactions.js (nouveau), commentThreads.js (+test), mentions.js, components/ProjectModal.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v318 — Production turbines : retour de Jérémie

- Kit renvoyé par Jérémie (parti de la V271) fusionné avec la page du site (rayons V286 gardés).
- Nouveaux champs dans `planning/prodTurbines` : `params.equipe` (personnes, heures / semaine), `turbines[id].rangBanc` ; collections inchangées, règles inchangées.
- Export / import JSON dans la page (« Tout remplacer » réservé au propriétaire).
- Clé `localStorage` : `enogia_prodturb_order` (ordre des cadrans de la page).
- Fichiers : components/ProdTurbines.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md. Kit régénéré (`npm run kit:jeremie`).

## v319 — Réactions à la place de Vu / Traité, version anglaise (lot 1)

- Commentaires : boutons « Vu » / « Traité » retirés (cloche, À traiter, fiches) ; une réaction de la personne citée ferme la demande (anciens vu / traité toujours lus).
- Anglais : `src/i18n.js` + dictionnaire `src/i18n/en.js` (traduction de l'affichage à la volée), drapeaux FR / EN dans la barre du haut.
- Nouvelle clé `localStorage` : `enogia_lang` (fr / en).
- Fichiers : i18n.js, i18n/en.js (nouveaux), index.js, mentions.js(+test), components/CommentMarks.js, MentionBell.js, InboxPage.js, ManagerFiche.js, ProjectModal.js, CommentsView.js, AppChrome.js, App.js, releaseNotes.js, releaseCatalog.js(+test), CLAUDE.md, DEPLOIEMENT.md.

## v320 — Stock et priorités des besoins turbines, S/N « Oui », Personnes et accès

- Besoins turbines : stock réordonné et repliable, priorité globale échangeable entre mois (`planning/prodTurbines.ordre.besoins.keys`, même champ).
- S/N : bouton « ✓ Oui » (Machines ORC, À traiter) → `numSerie` dans `planning/pjMetaOverrides`.
- Menu Administration : « Personnes et accès » (Personnes, Rôles, Accès par page) et « Réglages du site » (Nouveautés, version).
- Clés `localStorage` : `enogia_nd_fold`, `enogia_fiche_shipped`, `enogia_cdp_shipped`. Règles Firestore inchangées.
- Fichiers : turbineNeeds.js(+test), components/TurbinesHub.js, CommentMarks.js, Series.js, InboxPage.js, ManagerFiche.js, CdpReport.js, ManagerPanel.js, AccessPage.js, App.js, versions.

## v321 — Galerie ?demo et vérification automatique des pages (revue, point 7)

- `src/demo/` : données fictives, liste des pages, galerie (http://localhost:3000/?demo, développement seulement), test `pages.test.js` (10 pages × clair / sombre).
- Script `npm run check:pages`. Rien ne change dans le site publié (la galerie n'est pas dans le build).
- Fichiers : src/demo/* (nouveaux), index.js, package.json, App.js, versions, CLAUDE.md.

## v322 — Anglais, lots 2 et 3

- Dictionnaires `src/i18n/en-planning.js` et `src/i18n/en-pages.js` (+ test `src/i18n/i18n.test.js`).
- Restent à traduire : Manager (fiches projet, KPI, Retards, Point hebdo, rapports), Planificateur, Achats, Production turbines, Cash in.
- Aucune clé `localStorage` nouvelle ; règles Firestore inchangées.

## v323 — Jalons cash « Produit » sur l'accueil du responsable produit

- Cash in (public/cashin.html, version 323) : case « Produit » par jalon.
- Nouveau document `planning/cashinProduit` (copie des jalons cochés : PJ, nom, jalon, montant, factures initiale / prévue / émise), écrit par la page Cash in à chaque enregistrement.
- **Règles Firestore à republier** : `allow write` sur `cashinProduit` pour les admins et la Finance (Modifier) ; lecture ouverte aux comptes ENOGIA.
- Accueil du rôle « Responsable des testeurs » : cadran « Livrables Produit » (ajoutable aussi aux autres postes par « Ajouter un cadran »).
- Fichiers : public/cashin.html, cashinData.js(+test), components/CashInTab.js, useAppData.js, App.js, HomeView.js, RoleHome.js, demo/demoPages.js, firestore.rules, versions.

## v324 — Cloche en pop-up, anglais retiré, paquet de départ allégé (audit Vercel)

- Cloche : pop-up « À traiter » ; page et entrée de menu « À traiter » retirées ; plus d'étiquette « N à traiter ».
- Anglais et choix de langue retirés (clé `enogia_lang` plus lue).
- Paquet de départ 430 → 340 Ko compressés : Nouveautés et calculs turbines chargés à la demande (`releaseSeen.js`, `prodModel.js`, `prodDocCtx.js`).
- Règles Firestore inchangées par cette version (celles de la V323 restent à republier).
- Fichiers : App.js, index.js, components/MentionBell.js, InboxPage.js, AppChrome.js, ReleaseNotes.js, RoleHome.js, RowDetail.js, pjDossier.js(+test), turbineNeeds.js, releaseSeen.js, prodModel.js, prodDocCtx.js (nouveaux), demo/demoPages.js ; supprimés : i18n.js, i18n/*.

## v325 — Gestion des accès, Réglages

- Menu et Manager : « Gestion des accès » (Personnes, Rôles, Accès par page), « Réglages » (Nouveautés, version).
- Page Accès : même en-tête que le Manager (titre en haut à gauche, sélecteur dessous).
- Fichiers : App.js, components/AccessPage.js, components/ManagerPanel.js, versions. Rien à republier.

## v326 — SAV / MES

- Page SAV / MES (Opérations) : Tickets, Interventions, Planning des équipes, Parc ; onglet SAV dans la fiche d'un PJ ; demandes des chefs de projet (vue d'une ligne) acceptées ou refusées par le SAV.
- Nouveaux documents : `planning/sav` (tickets, inters, parc, techs) et `planning/savDemandes` (items) — préfixe `beta_` en bêta.
- **Règles Firestore à republier** : écriture `sav` (propriétaire, rôle SAV / niveau Modifier sur SAV), `savDemandes` (tout compte ENOGIA).
- Page Accès : nouvelle page « SAV / MES » (sous-pages Tickets, Interventions, Planning des équipes, Parc).
- Aucune nouvelle clé `localStorage`.
- Fichiers : savModel.js(+test), components/SavPage.js (nouveaux), appDocs.js, useAppData.js, access.js, App.js, RowDetail.js, SharedUI.js (icône), styles.css, demo/*, firestore.rules, versions.

## v327 — SAV : planning à la semaine / au mois, glisser-déposer, fiches plus courtes

- Planning des équipes : Semaine / Mois, glisser une barre (dates, technicien).
- Ticket et intervention : formulaires courts, détails en sections repliées après création.
- Clé `localStorage` : `enogia_sav_plan` (week / month). Règles inchangées depuis la V326 (à republier si ce n'est pas fait).
- Fichiers : components/SavPage.js, demo/demoPages.js, versions.

## v328 — SAV : deux plannings, en-tête commun, étapes du ticket

- Planning : en-tête mois · semaine · jour ; deux plannings (Techniciens / Demandes d'intervention) ; échelle 2 semaines / Mois.
- En-tête de page commun (PageHead), boutons d'ajout à gauche ; étapes du ticket en liste cliquable.
- Clé `localStorage` `enogia_sav_plan` inchangée. Règles inchangées depuis la V326 (à republier si ce n'est pas fait).
- Fichiers : components/SavPage.js, demo/demoPages.js, versions.

## v329 — Achats / Appro : retour du kit d'Alexis

- Page Achats / Appro mise à jour par Alexis (Synthèse Appro, avance de livraison, choix filtré des lignes de PO, fournisseurs des PO, options à préciser).
- Mêmes données (`planning/achats`), règles inchangées. Kit achats régénéré (`kit-achats/`) à lui renvoyer.
- Fichiers : components/Achats.js, versions.

## v330 — SAV : demandes sur une ligne, carte du parc, reprise de l'historique

- Planning des demandes : ligne « Équipe SAV / MES », jours réservés, « + » pour demander, demandes rayées en attente.
- Parc : carte du monde (fond chargé depuis cdn.jsdelivr.net : topojson-client 3.1.0, world-atlas 2.0.2) ; latitude / longitude facultatives par projet.
- Reprise unique de l'historique : bouton « Reprendre l'historique (fichier SAV) » (propriétaire) — exporter le Google Sheet en .xlsx, le choisir, vérifier l'aperçu, confirmer. Écrit dans `planning/sav` (règles V326 à republier avant).
- Fichiers : savImport.js(+test) (nouveau), components/SavPage.js, useAppData.js, demo/demoPages.js, versions.

## v331 — retouche « unslop » : graisses, majuscules, cadran vide, points finaux, croix

- Graisses 700 / 800 / 900 → 600 dans le site (pages des kits, rapport CODIR et PV non touchés) ; Satoshi chargée en police variable (public/index.html, lien Fontshare séparé).
- Plus d'étiquettes en majuscules espacées ; pop-up Nouveautés sans dégradé.
- Accueil › Charge atelier : phrase quand aucune heure n'est prévue.
- Points finaux retirés des messages courts ; boutons Fermer en icône.
- Aucune clé localStorage, aucune donnée ni règle Firestore modifiée.
- Fichiers : public/index.html, styles.css, ~90 composants (graisses), RoleHome.js, ReleaseNotes.js, versions.

## v332 — SAV : tri des tableaux, commentaires d'étape, planning unique, carte par régions, fournitures, KPI

- Tableaux SAV triables ; commentaires sur chaque étape d'un ticket (`stepNotes`).
- Planning unique (défilement continu, ‹ ›, zoom, Aujourd'hui) ; vue chef de projet grisée, jours occupés rayés sans nom de PJ.
- Carte : régions, Ctrl + molette, glisser ; fiche du parc par ville et pays (recherche de la ville sur OpenStreetMap Nominatim à l'enregistrement : seuls la ville et le pays sont envoyés).
- Parc : fournitures ENOGIA par projet, types réglables (`planning/sav.fournTypes`), forfait annuel du contrat.
- Sous-page KPI (accès `sav.kpi`).
- Clés localStorage : `enogia_sav_zoom` (nouvelle), `enogia_sav_plan` (plus lue).
- Règles Firestore inchangées (même document `planning/sav`).
- Fichiers : components/SavPage.js, savModel.js(+test), savImport.js, access.js, App.js, demo/demoPages.js, versions.

## v333 — tablette (audit responsive-craft)

- Au doigt : barres d'outils à 44 px (classe `e-tb`), zones de toucher élargies, glisser au doigt (`touch-action: none` sur les éléments à glisser).
- Liste : état en pastille compacte sous 1 100 px. Turbines › Besoins : stock en tiroir bas sous 860 px. Bancs : colonnes secondaires masquées en portrait.
- SAV : fiche du ticket à côté de la liste jusqu'à 980 px. Menu : toucher à côté le referme. Fenêtres en `dvh`.
- Aucune clé localStorage, aucune donnée ni règle Firestore.
- Fichiers : styles.css, a11yFallback.js, pointerDrag.js, App.js, components/EtatControls.js, TableView.js, GanttView.js, CalendarView.js, TestsTab.js, TurbinesHub.js, SavPage.js, ~20 fenêtres (vh → dvh), versions.

## v334 — Turbines › Besoins : clore un besoin

- Bouton « Clore » sur chaque carte ; « Besoins clos (N) » pour rouvrir.
- Données : `planning/prodTurbines.clos[PJ]` (PJ), `besoins[id].done` (SAV) ; règles Firestore inchangées.
- Fichiers : turbineNeeds.js(+test), components/TurbinesHub.js, App.js, demo/demoData.js, versions.

## v335 — menu stable, SAV : PJ libre, week-ends, demandes en barre, planifiée / à planifier, carte

- Menu : sous-pages dépliées au clic sur le chevron (plus au survol), fermeture après 0,7 s.
- SAV : PJ saisi librement dans le ticket et l'intervention ; planning avec samedi et dimanche (pas de demande possible) ; demandes en barres continues ; « Dates validées avec le client » dans l'intervention (Planifiée / À planifier) ; une demande acceptée = intervention À planifier ; carte avec bulles par pays et liste des sites.
- Aucune clé localStorage nouvelle ; règles Firestore inchangées.
- Fichiers : App.js, components/SavPage.js, savModel.js(+test), styles.css, versions.

## v336 — carte routière du parc, demandes non barrées, tests sur 4 semaines (D11)

- Carte du parc : Leaflet 1.9.4 (cdn.jsdelivr.net) + tuiles OpenStreetMap (tile.openstreetmap.org), chargées à l'ouverture du Parc ; toujours claire.
- Planning SAV : nom du PJ des demandes non barré. Tests : planning sur 20 jours ouvrés.
- Maquette de la fiche de tests (D12 à D14, D10) : maquettes-design/v336-fiche-tests.html, en attente du go.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : components/SavPage.js, components/TestsTab.js, versions.

## v337 — fiche de tests refaite, livret de configuration (D13), D10, D12, D14

- Fiche de tests : fil des 6 étapes (qui teste, présence, configuration ORC, checklist de debug + fréquences et vibrations, checklist de tests + demandes du client, signature au doigt).
- Livret de configuration : import du manuel Word dans Tests › Checklists › Livret de configuration (administrateurs) ; validation, statut, commentaire par étape ; filtres, synthèse des problèmes ; exports CSV / JSON / PDF ; reprise d'une session.
- **À faire par Gabriel avant l'import du manuel : republier firestore.rules** (documents `testbook` et `testbook_img_*`).
- D14 : régler les fréquences figées et les limites dans Tests › Checklists › Fréquences et vibrations.
- Données : `planning/testbook`, `planning/testbook_img_<clé>` (nouveaux) ; dans `planning/tests` : `vibModel`, `plans[PJ].book / tres / asks / debug.vib`.
- Aucune clé localStorage.
- Fichiers : components/TestsTab.js, components/TestFiche.js (nouveau), components/ChecklistsView.js, manualImport.js(+test) (nouveau), testFiche.js (nouveau), testPlan.js, checklistImport.js, useAppData.js, appDocs.js, App.js, firestore.rules, demo, versions.

## v338 — livret enregistrable, carte en français, fréquences dans la checklist de debug, bancs 1 / 2, planning des tests qui défile

- Livret : correction de l'enregistrement (« Nested arrays are not supported ») ; réimporter le manuel dans Tests › Checklists.
- Carte du parc : fond OpenStreetMap France (tile.openstreetmap.fr), ne passe plus sur le menu.
- Tests : planning des bancs regroupé par banc (lu dans planning/plan, publié dans rows[].banc à la prochaine publication) et défilant sur 100 jours ouvrés ; fréquences et vibrations dans la checklist de debug et son PDF.
- Pages lourdes préchargées après la connexion (plus de latence au premier clic).
- Aucune clé localStorage ; règles Firestore inchangées depuis la V337 (à republier si ce n'est pas fait).
- Fichiers : manualImport.js(+test), components/TestFiche.js, DebugChecklist.js, debugPdf.js, TestsTab.js, SavPage.js, planner/engine.js, App.js, demo, versions.

## v339 — écran atelier réparé, objectifs, D12 dans la fiche projet, Réglages

- Écran atelier : ne se ferme plus tout seul ; page « Objectifs de la semaine et du mois ».
- Fiche projet (zone Machine) : demandes spécifiques du client pour le FAT interne (`meta.fatAsks`), ajoutées à la checklist de tests.
- Réglages : fermetures de l'atelier (ex-Calendrier de production, entrée retirée) ; titres au format commun.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : components/WorkshopScreen.js, ManagerFiche.js, ManagerPanel.js, AccessPage.js, TestFiche.js, TestsTab.js, testPlan.js, testFiche.js, access.js, App.js, demo, versions.

## v340 — audit Web Interface Guidelines (lots 1 à 4)

- Fiche projet : confirmation avant de supprimer une action, une mitigation, un composant ou un jalon.
- Clavier : éléments cliquables atteignables (filet a11yFallback), focus visible dans les menus, boutons de zoom nommés.
- Alerte du navigateur avant de quitter avec un brouillon (accès, checklists, pénalités).
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : a11yFallback.js(+test), unsavedGuard.js, styles.css, components/ManagerFiche.js, ManagerNav.js, FicheContrat.js, CalendarView.js, GanttView.js, AccessPage.js, ChecklistsView.js, versions.

## v341 — audit Web Interface Guidelines (lot 5)

- Fenêtres : défilement contenu (overscroll-behavior), plus de défilement de la page derrière.
- Toucher : touch-action manipulation, pas de flash gris ; au doigt, pas de clavier ouvert automatiquement (autoFocusOk.js, motion.js).
- Titres équilibrés (text-wrap: balance) ; points de suspension « … ».
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : autoFocusOk.js, motion.js, styles.css, 12 composants (autoFocus), ProjectModal.js, SharedUI.js, versions.

## v342 — audit Web Interface Guidelines (lot 6) : page dans l'adresse

- Adresse : ?p=<page>&s=<sous-page>&pj=<PJ> (urlState.js) ; Précédent / Suivant du navigateur ; liens partageables (l'accès reste vérifié par le rôle).
- Liste : pas de virtualisation (content-visibility sans effet sur les lignes de tableau ; ~100 PJ).
- Aucune nouvelle clé localStorage (enogia_view reste lue si l'adresse ne dit rien) ; règles Firestore inchangées.
- Fichiers : urlState.js(+test), App.js, versions.

## v343 — audit taste (lots 1 à 3)

- Calendrier : étiquettes Client / NOBO lisibles en sombre.
- Gras : <b> / <strong> à 600 (styles.css).
- Accueil : chiffres clés 36 px, retard sur l'initial 46 px ; vue d'ensemble de la Liste 36 px.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : styles.css, components/CalendarView.js, HomeView.js, DashboardSummary.js, TurbinesHub.js, versions.

## v344 — audit taste (lots 4 et 5)

- Rayons 4 / 8 / 12 partout (hors kits et rapports) ; colonnes de graphiques à angles nets.
- Graisses : plus aucun 700+ hors kits et rapports ; planificateur sans majuscules ni texte < 11 px.
- Couleurs : jetons T.onFill / T.onInd (theme.js), planificateur et Nouveautés branchés sur le thème.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : theme.js, styles.css, App.js, ~40 composants et planner/*, versions.

## v345 — choix sur l'audit taste

- Fenêtres sans flou (voile seul) ; barres collées de Besoins turbines et onglets de la fiche projet pleins.
- Avancement en barre dans les listes (Tests › Au banc maintenant, Besoins turbines).
- Gardés : liseré des cartes, lignes alternées des bancs, camemberts, « Bonsoir Prénom ».
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : styles.css, components/TurbinesHub.js, TestsTab.js, RowDetail.js, ManagerNav.js, ProjectModal.js, ReleaseNotes.js, versions.

## v346 — rapports, pages du Manager dans la galerie, sombre

- Rapports imprimés : graisses 600, PowerPoint sans lignes zébrées.
- Galerie ?demo : Manager (KPI, fiche projet, point hebdo) et Planificateur ; test des pages sans base réelle.
- Sombre : styles de module en accesseurs (KPI, accès, checklists, SAV…) ; fiche projet : pénalités et pourcentages lisibles, titres h2 / h3.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : CodirReport.js, testReport.js, debugPdf.js, reports/cdpPptx.js, demo/demoPages.js, demo/pages.test.js, KpiStory.js, AccessPage.js, CashAnchors.js, CashLinks.js, ChecklistsView.js, CompCatalog.js, ManagerFiche.js, FicheContrat.js, ReleaseNotes.js, RowPops.js, SavedViews.js, SavPage.js, versions.

## v347 — fiche projet : vue « Cette semaine »

- Fiche projet en vues : Cette semaine (par défaut), Contrat et dates, Finance, Machine ; bloc « À compléter ».
- Enregistrement : témoin unique dans les onglets ; commentaire d'axe seulement en vigilance / à risque ; Entrée pour ajouter une action.
- Aucune clé localStorage ; règles Firestore inchangées ; données inchangées.
- Fichiers : components/ManagerFiche.js, styles.css, demo/demoPages.js, versions.

## v348 — audit accessibilité (WCAG 2.1 AA)

- Bord des champs à 3:1 (jeton fieldLine, variable --e-field-line).
- Échecs / retards hachurés, « ✓ terminé », nombre d'échecs écrit ; couverture du livret lisible en sombre.
- Titres sans saut (Panel level, KPI, Besoins turbines) ; libellés de champs à la source.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : theme.js, App.js, styles.css, components/TestFiche.js, TestsTab.js, SharedUI.js, SavPage.js, InboxPage.js, KpiStory.js, TurbinesHub.js, ManagerFiche.js, EtatControls.js, versions.

## v349 — pastilles d'état de la Liste

- Bord des pastilles d'état en encre de l'état (≥ 3:1, WCAG 1.4.11).
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : components/EtatControls.js, versions.

## v350 — audit de performance (impeccable + Vercel React Best Practices)

- Paquet de départ 337 → 306 Ko compressés : icônes en une seule graisse (src/iconPaths.js, scripts/gen-icons.js), Gantt chargé à la demande (src/ganttPhases.js), moteur chargé à la publication.
- Composants internes remontés hors des composants (accueil, KPI, Turbines, écran atelier, fenêtre projet) ; polices réduites ; copie bêta en parallèle.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : scripts/gen-icons.js, src/iconPaths.js, src/ganttPhases.js, components/SharedUI.js, GanttView.js, ProjectModal.js, HomeView.js, RoleHome.js, KpiPilotage.js, TurbinesHub.js, WorkshopScreen.js, AppChrome.js, planner/store.js, public/index.html, versions.

## v351 — direction design (UI UX Pro Max) : échelle, graisses, bouton principal, règles UX

- Une seule échelle de tailles (12 · 13 · 14 · 16 · 20 · 28 · 36 · 44) ; graisses 400 / 500 / 600 selon le rôle.
- Un bouton principal par écran ; focus sur le titre après un changement de page ; textes d'aide ≤ 75 caractères ; durées sur les jetons.
- DESIGN.md et .impeccable/design.json mis à jour (régénérés sans Impeccable).
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : theme.js, styles.css, App.js, ~70 composants et planner/*, DESIGN.md, versions.

## v352 — cadrans « Ligne d'atelier » et « Fiches suiveuses »

- Deux cadrans dans le catalogue de l'accueil, actifs sur aucun poste par défaut (« Disposer les cadrans » › « Ajouter un cadran »).
- Aucune clé localStorage ; données inchangées (dispositions dans planning/profiles.homeLayouts, comme avant) ; règles Firestore inchangées.
- Fichiers : components/RoleHome.js, demo/demoPages.js, versions.

## v353 — sept cadrans de plus, animations entre 150 et 300 ms

- Cadrans d'accueil : tableau des départs, écarts au planning initial, machines par chef / pays / gamme, fins de production à venir, prochaines arrivées (inactifs par défaut).
- Mouvement : jetons --e-dur-* entre 150 et 300 ms, signaux d'attention joués une fois, plus de transition sur la mise en page ; aucune bibliothèque d'animation.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : components/RoleHome.js, styles.css, SharedUI.js, TurbinesHub.js, ManagerNav.js, WorkshopScreen.js, demo/demoPages.js, versions.

## v354 — corrections de sécurité (revue security-review)

- PDF de la checklist de debug : signature limitée à une image PNG / JPEG et échappée (XSS stockée corrigée).
- Fonction Odoo : la clé API n'est envoyée qu'à *.odoo.com ou aux domaines de ODOO_ALLOWED_HOSTS (functions/.env). **Redéployer les fonctions** : `firebase deploy --only functions` (après avoir créé functions/.env si l'Odoo n'est pas en *.odoo.com).
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : src/debugPdf.js (+test), functions/odoo.js, functions/test/odoo.test.js, functions/LISEZMOI.md, versions.

## v355 — l'accueil en widgets (maquette v354-cadrans-widgets validée)

- Nouveau composant components/WidgetBoard.js : grille de 4 colonnes (2 sous 900 px), tailles Petit 1×2, Moyen 2×2, Grand 2×4, Bandeau 4×2, Grand bandeau 4×4 (lignes de 112 px) ; mode édition (« Modifier l'accueil » ou appui long, propriétaire) ; glisser 1:1 avec animation FLIP ; piles ; galerie d'ajout avec aperçu ; clavier (Entrée, flèches, Suppr).
- Données : planning/profiles.homeLayouts[poste].widgets = [{ t, z } | { stack: [ids], z }] ; sans cette liste, la disposition est reprise de l'ancienne (cadrans par défaut + ajoutés − retirés, largeur → taille). Une seule écriture au lâcher. Règles Firestore inchangées.
- Sept petits widgets (RoleHome.js) : jour, nextDep, nProd, nDep30, nLate, nBanc, nShipped. Les pages KPI et Tests gardent Arrange.js.
- Aucune clé localStorage.
- Fichiers : components/WidgetBoard.js, components/RoleHome.js, styles.css, demo/demoPages.js, versions.

## v356 — audit apple-design de toutes les pages et pop-ups (lots 1 à 4)

- Galerie ?demo complétée (fiche d'un PJ, Modifications, Gestion des accès, Achats, Retards, Machines ORC, Fermetures, Personnes, Nouveautés).
- Gestes : barres du Gantt du planificateur en événements pointeur (doigt, stylet), collées au pointeur entre deux jours ; fiche d'un PJ en feuille (≤ 640 px) fermée en la tirant vers le bas par son en-tête (> 120 px ou geste rapide) ; détail de la charge du planificateur au toucher et au clavier.
- Retour à l'appui (styles.css) : éléments role=button / data-kbd enfoncés à 0,98, lignes voilées.
- Fenêtres et menus (motion.js) : un menu ouvert par un clic ou une touche reçoit le focus, flèches haut / bas, focus rendu à la fermeture de tout menu, liste ou bulle ; Échap ferme d'abord le volet ouvert dans la fiche d'un PJ ; bulle Présence collée à son bouton.
- Finitions : src/scrollMode.js `smooth()` (défilement doux coupé si réduire les animations) ; grands chiffres (≥ 28 px) resserrés à -0,02 em, police d'affichage pour les chiffres des KPI.
- Aucune clé localStorage ; données et règles Firestore inchangées.
- Fichiers : planner/PlannerGantt.js, planner/PlannerLoad.js, planner/PlannerLanes.js, components/RowDetail.js, TableView.js, CalendarView.js, GanttView.js, SavPage.js, TestsTab.js, KpiStory.js, KpiViews.js, ManagerPanel.js, WorkshopScreen.js, RoleHome.js, motion.js, scrollMode.js, styles.css, demo/demoPages.js, versions.

## v357 — la page Tests en widgets

- `WidgetArrange` (components/WidgetBoard.js) remplace `Arrange` : chaque enfant devient un widget ; disposition `planning/profiles.pageLayouts[id].widgets` (même ArrangeCtx qu'avant, propriétaire seul, bouton « Modifier la page »). Les anciennes dispositions Arrange (pos / order) ne sont plus lues : tailles par défaut au premier affichage.
- Tests › Par semaine : Au banc maintenant et Derniers résultats en Moyen côte à côte, Planning des bancs en « Pleine hauteur » (nouvelle taille `auto` : toute la largeur, lignes calculées d'après le contenu).
- KPI : la Synthèse n'a plus de cadrans disposables depuis la V281 (récit validé) ; KpiPilotage (inutilisé) passé lui aussi sur WidgetArrange.
- Aucune clé localStorage ; règles Firestore inchangées.
- Fichiers : components/WidgetBoard.js, TestsTab.js, KpiPilotage.js, styles.css, demo/demoPages.js, versions.

## v358 — les 4 lots de l'audit apple-design / taste-skill / UI-UX Pro Max

- Widgets (WidgetBoard.js) : « Annuler » 6 s après chaque modification, « Réinitialiser » (`onReset` → `widgets: null`), message 4 s, pile horizontale (points cliquables, ← →), widget sans contenu sans case, catalogue de la galerie construit à l'ouverture, plus de `overscroll-behavior: contain` dans les tuiles, boutons d'édition de 44 px au doigt.
- Accueil : « Ma semaine » = semaine suivante le week-end ; « expédiée depuis mai ».
- Téléphone : fiche de tests (fil des étapes en bande sous 720 px, livret empilé), SAV (bouton d'étape sur plusieurs lignes, ligne « À planifier »), onglets en piste sur une ligne (PlanSwitch défile), Calendrier › Mois (n° sans « PJ » + lettre d'étape, légende assortie), onglets de la fiche d'un PJ.
- Lisibilité : `Hl` éclaircit le surligneur quand son contraste avec le titre est inférieur à 4 (clair seulement) ; Liste (« Chef », « ＋ Client/NOBO » décollé) ; boutons pleins en double passés en secondaire (fiche de tests, PV, Nouveautés, SAV, Checklists « ✓ Enregistré ») ; Machines ORC (largeurs) ; planificateur (colonne Tâche 304 px) ; Gestion des accès (titre de niveau 2).
- KPI : `chartAnim()` (scrollMode.js) sur tous les graphiques recharts (300 ms, sans délai, coupé si réduire les animations) ; « Détail » replié sur tous les sous-onglets ; Semaines : 0 % en gris ; Charge « Toutes années » en mois réels ; charge sans heures = pas de donnée ; KPI du SAV en une teinte.
- Aucune clé localStorage ; données : `homeLayouts[poste].widgets` et `pageLayouts[id].widgets` peuvent valoir `null` (disposition d'origine) ; règles Firestore inchangées.
- Fichiers : components/WidgetBoard.js, RoleHome.js, HomeView.js, TestFiche.js, TestsTab.js, DebugChecklist.js, SavPage.js, PlanSwitch.js, CalendarMonth.js, RowDetail.js, SharedUI.js, TableView.js, TutoVideo.js, ChecklistsView.js, ManagerFiche.js, ManagerPanel.js, ManagerParts.js, MiniPie.js, KpiBilan.js, KpiStory.js, Series.js, AccessPage.js, planner/PlannerGantt.js, theme.js, scrollMode.js, styles.css, demo/DemoGallery.js, demo/demoPages.js, versions.

## v359 — widgets à la hauteur de leur contenu (maquette v359-accueil-avant-apres validée : « Go, applique »)

- WidgetBoard.js : la taille règle la largeur seulement (`WG_SIZES` s Petit · m Moyen · xl Large) ; hauteur = contenu (`fitRows`, lignes de 49 px + écart 14 px, 2 lignes au moins, mesurée à l'image suivante par ResizeObserver). Anciennes tailles lues sans perte (`WIDE` : l → m, xxl / auto → xl).
- Sur les 7 accueils de la galerie : tuiles à moitié vides 33 → 6 sur 42, listes coupées 4 → 0.
- RoleHome, TestsTab, KpiPilotage : tailles permises ramenées à s / m / xl.
- Aucune clé localStorage ; données et règles Firestore inchangées.
- Fichiers : components/WidgetBoard.js, RoleHome.js, TestsTab.js, KpiPilotage.js, styles.css, versions.

## v360 — trier la Liste d'un clic sur l'en-tête

- TableView.js : le nom de chaque colonne est un bouton (`SL`, `cycleSort`, classe `enogia-sort-lbl`) — 1er clic ↓ (décroissant), 2e ↑ (croissant), 3e = plus de tri ; flèche ↕ grise sinon ; `aria-sort` sur l'en-tête (N° PJ compris) ; tri par nombre de commentaires ajouté ; les anciens petits boutons de Début prod et Avancement remplacés par le même nom cliquable. L'entonnoir garde les filtres et les tris spéciaux (date la plus ancienne, dérive).
- Aucune clé localStorage ; données et règles Firestore inchangées.
- Fichiers : components/TableView.js, versions.

## v361 — besoins turbines plus compacts, besoins complets visibles

- TurbinesHub.js : logement (`Sock`) 50 → 40 px, 2 lignes (la 3e ligne « prévue / prochaine libre » passe dans la bulle) ; `Piece` : détail sur la ligne du libellé, référence 13 px ; cartes minmax 420 → 340 px, padding 6 / 8 px ; cartes de la galerie 157 → 134 px et 245 → 202 px.
- « À compléter » décochée par défaut : les besoins complets restent affichés. Clé localStorage **`enogia_nd_open`** (« 1 » = n'afficher que les besoins à compléter).
- Données et règles Firestore inchangées. Fichiers : components/TurbinesHub.js, versions.

## v362 — jalons d'arrivée et de départ au calendrier

- CalendarView.js : `MilestoneGlyph` (SVG, triangle = arrivée, losange = départ, couleurs `stagePalette`) ; `RowTrack` pose les repères contre le bord du jour (avant la barre / après), reçoit `viewL` / `viewR` / `stickL` : barre hors de la partie visible → rappel collé (sticky) « Arrivée jj/mm → » ou « ← Départ jj/mm » ; légende « Arrivée (réception) · Départ ».
- CalendarMonth.js : forme dans les plaques Arrivée / Départ (`onFill`) et dans la légende.
- Aucune clé localStorage ; données et règles Firestore inchangées. Fichiers : components/CalendarView.js, components/CalendarMonth.js, versions.

## v363 — fréquences par vitesse de turbine (checklist de debug)

- testFiche.js : `vibSpeeds`, `speedRange`, `freqStatus(val, plage)` (empty / norange / in / out, bornes comprises, une seule borne possible), `speedProgress` ; test `src/vibSpeeds.test.js`.
- Données (même document `planning/tests`, objets seulement) : `vibModel.speeds = [{ id, label }]`, `vibModel.ranges = { [turbine]: { [vitesse]: { min, max } } }` ; par PJ `plans[PJ].debug.spd = { [turbine]: { [vitesse]: "valeur" } }`.
- TestFiche.js : `SpeedTable` sous le bloc vibrations (`VibBlock model`), `FREQ_LOOK` ; ChecklistsView.js : vitesses + plages dans « Fréquences et vibrations » ; DebugChecklist.js : avancement « fréquences n / m » et données du PDF ; debugPdf.js : tableau `spd` (valeurs échappées par `x()`, classes `.in` / `.out`) ; TestsTab.js : étape en rouge si une fréquence est hors plage.
- Aucune clé localStorage ; règles Firestore inchangées. Galerie : vitesses fictives dans `demoData.js`.

## v364 — gestion des accueils par rôle

- components/HomeRoles.js (nouveau) : `HomeRoles` (rôles à gauche, actions, aperçu = `RoleHome` du rôle), `layoutModified`, `layoutCount`, `copyLayout` (widgets du rôle source, sinon ses widgets par défaut) ; « Partir de zéro » = `widgets: []` (askConfirm), « Rétablir » = `{}` ; Annuler 6 s.
- HomeView.js : bouton « Gérer les accueils par rôle » dans la ligne « Accueil de : » (point ambre = rôle modifié) ; clé localStorage **`enogia_home_manage`** (« 1 » = écran de gestion ouvert).
- WidgetBoard.js : galerie en choix multiple (`Choisir` / « Ajouter N widgets », `add(picks)`), bouton « ＋ Ajouter des widgets ».
- Données inchangées (`planning/profiles.homeLayouts[rôle]`, propriétaire) ; règles Firestore inchangées. Galerie : « Accueil · gestion par rôle » (`home-roles`).

## v365 — cloche : Vu, Traité, Plus tard (piste B)

- src/bellFeed.js (nouveau, testé `bellFeed.test.js`) : `buildFeed` (fil, reportés, traités, pastille), `markLocal`, `laterUntil` (lendemain 8 h), `dayLabel`.
- Mention : « Vu » / « Traité » écrits sur le commentaire (`seen` / `resolved`, via `resolveComment`, visibles de tous) ; une réaction de la personne citée = Traité (V319). Autres lignes et « Plus tard » : sur le poste, clé localStorage **`enogia_bell_<adresse>`** = `{ [clé]: { s: seen | done | later, at, until } }` (ménage après 60 jours).
- InboxPage.js réécrit (fil par jour, `FeedRow` : glisser au doigt, seuil 80 px) ; MentionBell.js : pastille = `buildFeed().red` + demandes à valider, marques passées au pop-up (`bell`) ; styles.css : `.e-bell-acts` (survol / focus, toujours visible si `hover: none`), `.e-bell-swipe` (au doigt).
- Règles Firestore inchangées. Galerie : « Cloche » interactive.

## v366 — bancs séparés, planning par banc, historiques validés

- src/benchModel.js (nouveau, testé `benchModel.test.js`) : `BENCHES`, `benchOf` (planificateur, sinon planning publié, sinon banc 1), `nextByBench` (n par banc, ordre de passage), `packRows` (sous-lignes sans chevauchement), `byMonth`.
- TestsTab.js : `BenchStrip` (un cadre par banc, `BenchCard`, 4 suivantes), `BenchGrid` réécrit (piste A : ligne par banc, zoom `enogia_bg_zoom` = 2w / 6w / 3m, texte des barres collé au bord visible, PJ sans période en pied, `details` « Tests validés » par mois, 3 mois puis « Afficher les mois précédents ») ; « Au banc maintenant » en pleine largeur par défaut.
- TurbinesHub.js (`NeedsView`) : `isValid` / `instOf`, besoins validés hors du fil dans `details` « Besoins validés » (« Voir la carte » = carte complète), carte extraite en `card(n)`, cartes ≥ 310 px ; case « À compléter » et clé `enogia_nd_open` retirées.
- Galerie : PJ906 validé (expédiée) dans `DEMO_TESTS`. Données et règles Firestore inchangées.

## v367 — fiches projet : dépliage automatique, EPC dans le rapport, clôturées réduites

- ManagerFiche.js : effet sur `selPj` (groupe du chef retiré de `folded`, dossier ajouté à `openCl`, ligne `data-pj` amenée à l'écran par `scrollBy` + `smooth()` seulement si hors de vue) ; clic sur la synthèse d'un dossier = le déplier ; chevron des dossiers = icône qui pivote ; `ItemsSection` : ouvertes (2 puis « Afficher les N autres ouvertes »), clôturées dans « Clôturées (N) » repliable (ligne compacte, « Rouvrir » = `statusPatch(x, "todo")`) ; rapport chef de projet ouvert sur le chef ORC (`orcChefsOf`).
- CdpReport.js : `chef` = `orcChefsOf(meta)[0]` (EPC : chef ORC), `epcChef` ; cdpPptx.js : « (chef EPC : …) » dans l'en-tête des fiches.
- styles.css : `.enogia-cl-in` (fondu 180 ms, coupé si réduire les animations).
- Aucune clé localStorage ; données et règles Firestore inchangées.

## v368 — rapport chef de projet (apple-design), bancs en deux jaunes

- reports/cdpPptx.js : `cap` / `capT` / en-têtes de tableaux en casse normale sans espacement (11 pt / 9 pt) ; tailles minimales 8,5–9 pt ; `itemRows` réécrit (ouvertes en entier, mitigation = `risk` en gras puis `measure`, échéance à droite, clôturées résumées « ✓ N clôturées · dernière le … ») ; `fitNote` renvoie `cut` ; `layout1(i)` (mise en page de la diapositive 1) ; `needsFull(i)` → diapositive « Textes complets de la fiche » (`pjSlideFull`) comptée dans `slidesForPj`.
- CdpReport.js : `infoOf` exporté ; mitigations avec `risk`, `measure`, `deadline`.
- TestsTab.js : `BENCH_C` = jaune des tests (banc 1) / mélange avec `T.amber500` (banc 2, `mixHex`), barres « en cours » et liseré des barres prévues à la couleur du banc, `GridLegend benches`.
- Fichiers de contrôle (hors dépôt) : maquettes-design/v368-rapport-cdp-avant.pptx, -apres.pptx, -apres-textes-longs.pptx (données fictives). Données et règles Firestore inchangées.
- Suite (vérifiée en exportant les diapositives par PowerPoint) : `clip` coupe à la fin d'un mot ; « Textes complets de la fiche » en deux colonnes continues (un seul bloc de texte par colonne).

## v369 — Cash in › Encaissements (saisie DAF) + widget « À encaisser »

- cashinModel.js : `toCollect(rows, today)` (factures émises non payées hors EPC, groupes late / week / later, encaissement prévu = facture + délai à défaut), `recentlyPaid`, `setEncReelle` (via `applyEdit` : statut et dates recalculés comme public/cashin.html) ; test `src/cashinCollect.test.js`.
- components/CashInEncaissements.js (nouveau) : liste, saisie de la date de paiement, « Annuler » 6 s, « Reçus ces 30 jours » ; écriture `saveEncReelle` = `runTransaction` sur `planning/cashin` (seul `encReelle` du jalon change ; le tableau complet reçoit la mise à jour par sa lecture temps réel).
- CashInTab.js : sélecteur « Tableau complet / Encaissements » (`sub`, `onSub`, `canEdit`) ; App.js : `cashSub` (clé localStorage **`enogia_cash_sub`**), `cashEdit` = Modifier sur Finance (sinon droits d'avant), `onOpenCash("enc")`.
- RoleHome.js : widget `encaisser` (catalogue « Gestion — Turbines et Cash in »).
- Droits : le DAF doit avoir « Modifier » sur Finance (rôle Direction par défaut, ou un rôle « DAF » à créer). Règles Firestore inchangées ; la restriction « seulement la date de paiement » est assurée par l'écran (les règles donnent Modifier sur tout le document).
- Galerie : « Cash in · encaissements » (`DEMO_CASHIN`, en mémoire). public/cashin.html inchangé.

## v370 — rôle DAF

- profiles.js : rôle `daf` « DAF » dans `ROLES` ; access.js : `DEFAULT_LEVELS.finance.daf = "w"`, `rolesOf` ajoute à une liste enregistrée les rôles intégrés manquants ; RoleHome.js : `HOME_DEFAULTS.daf` (encaisser, cash, kpis, departs) et phrase d'ouverture `roleLead("daf")` (factures émises à encaisser, en retard, cette semaine) ; test `src/dafRole.test.js`.
- **À faire par Gabriel** : 1) Gestion des accès › Personnes : donner le rôle « DAF » à la personne ; 2) Gestion des accès › Accès par page : vérifier Finance = Modifier pour DAF puis **Enregistrer** (les règles Firestore lisent les niveaux enregistrés dans `planning/access`, pas les valeurs par défaut du code) ; 3) les accès doivent être activés (« Activer les nouveaux accès ») : avant, le Cash in reste réservé au propriétaire et aux admins. Règles Firestore inchangées.
- Galerie : « Accueil · gestion par rôle » avec accès Finance et Cash in fictif (accueil DAF complet).

## v371 — export Excel du Cash in (taste + apple-design + UI/UX Pro Max)

- public/cashin.html (`exportXlsx`) : feuilles Synthèse (titre, date, 5 chiffres clés, tableau à partir de la ligne 7, total, PJ entièrement EPC en gris), Jalons (écarts repliés `outlineLevel` 1, EPC en gris, renvoi à la ligne), Cash par mois, PJ par mois ; en-têtes `C.head` clairs, filets fins, montants `#,##0 "€"` avec « – » pour zéro ; `sheetSetup` (paysage, une page de large, A3 pour Jalons, ligne d'en-tête répétée, pied « Page x / n ») ; bouton « Exporter en Excel » non plein, « Préparation… » pendant la génération ; fichier `Cash-in_AAAA-MM-JJ.xlsx`. `CASHIN_PAGE_VERSION` 371.
- Piège évité : `outlineProperties` + `fitToPage` sur une même feuille → ExcelJS écrit `sheetPr` dans le désordre et Excel refuse d'ouvrir le fichier (vérifié par ouverture dans Excel) ; `outlineProperties` n'est donc pas utilisé.
- Fichier de contrôle (hors dépôt) : maquettes-design/v371-cash-in-export.xlsx et .pdf (données fictives).

## v372 — besoins turbines compacts (apple-design)

- TurbinesHub.js : `Sock` sur une ligne de 36 px (icône + référence, libellé et détail dans la bulle), `Piece` sur une ligne ; carte = en-tête sans barre d'avancement, ligne des libellés (Turbine · Roue · Injecteur), une ligne par turbine + bouton rond « Marquer installée / Annuler l'installation », pied (pire écart des turbines non installées avec la disponibilité en bulle, « n / m pièces ») ; besoins validés : `reopen` (« Rouvrir », `installOps(…, false)` sur les turbines installées, confirmé) à la place de « Voir la carte » ; phrase d'aide de la barre retirée (dans la bulle des n° de priorité) ; `ProgBar`, `REF_ST` retirés.
- Galerie : page Turbines vivante en mémoire (attribuer, installer, rouvrir), jamais écrite en base.
- Données et règles Firestore inchangées.
- Test `needsView.test.js` adapté : état et détail des pièces lus dans les bulles (`title`), « Marquer installée » dans le nom du bouton rond, « n / m pièces » dans le pied.

## V373 — Besoins turbines : ordre à la poignée et place choisie dans une liste

Demandé : « le skill apple design peut faire mieux, surtout sur les petites flèches ou les numéros (5 maquettes) » ; maquette `maquettes-design/v373-besoins-ordre-5-pistes.html`, choix **A + E**.

- **A** : poignée ⋮⋮ (`.enogia-nd-grip`, `dnd.dragProps({ kind: "need", key })`, copie = la carte) ; chaque carte reçoit (`dropProps("need:" + key)`, contour `T.accentInk` au survol) → `placeNeed` → `placeNeedKey(needs, clé, cible)` (turbineNeeds.js, testé : avant si on monte, après si on descend) ; Alt + ↑ / ↓ = `moveNeed`.
- **E** : numéro discret (`.enogia-nd-rank`) → `RankPicker` (besoins du même mois, « avant / ici / après », « Rang global » = `setRank`, échange comme avant), Échap / clic à côté ferment.
- Retirés : flèches ▲ ▼ (`arrowB`), pastille noire et saisie `rankEdit`.
- Même document `planning/prodTurbines.ordre.besoins.keys` : règles inchangées.
- Fichiers : src/components/TurbinesHub.js, src/turbineNeeds.js, src/placeNeed.test.js.
- Clés localStorage : aucune.

## V374 — Cash in › Fiche du lundi, envoyée par le site

Demandé : « il part de l'artefact, je veux qu'il parte directement du site » ; maquette `maquettes-design/v375-fiche-lundi-G.html` (piste G : « une page sur l'année, une sur le mois en cours avec les retards, une sur le mois qui arrive »), « Oui, code G ».

- **Calculs** `src/cashWeekly.js` (testé) : `weeklyReport(cashin, aujourd'hui, envoi précédent)` — année (encaissé / facturé depuis janvier face à l'initial, fin d'année prévue, si les retards sont payés, courbe cumulée `curveGeom` / `curveSvg`), mois en cours (`monthView` : comme l'onglet « Cash par mois »), retards (onglet « Écarts » : `ecartKpis`, jalons en retard, comparaison avec lundi dernier `snapshotOf`), mois qui arrive (par semaine, jalons partis plus tard, à surveiller) ; `mailHtml` (tableaux, styles en ligne, texte échappé), `mailText`, `subject`, `cleanRecipients` (@enogia.com seulement).
- **Page** `src/components/CashInWeekly.js` : sous-page « Fiche du lundi » du Cash in (Admin sur Finance, sinon propriétaire / admins) — aperçu exact du mail, envoi automatique, destinataires, « M'envoyer un test », « Envoyer maintenant » (10 s pour annuler), état de la demande (« sans réponse du serveur » après 5 min), derniers envois. Galerie : « Cash in · fiche du lundi ».
- **Serveur** `functions/` : `cashWeeklyLundi` (lundi 7 h, Europe/Paris, production, si « on »), `cashWeeklyDemandeProd` / `cashWeeklyDemandeBeta` (à chaque nouvelle demande `ask`) ; `functions/weekly.js` : PDF A4 de 3 pages (pdfkit), courbe en PNG (resvg, sans texte), envoi SMTP Google Workspace (nodemailer) ; `functions/shared/*.mjs` recopiés par `node scripts/sync-functions.js` (lancé avant chaque déploiement, `firebase.json › predeploy` ; un test vérifie que les copies sont à jour). Tests `cd functions && npm test` (11).
- **Données** : `planning/cashinWeekly` (beta_ en bêta) = `{ on, recipients, ask, sent, history, last }`.
- **À faire par Gabriel** : 1) compte d'envoi Google Workspace + mot de passe d'application ; 2) `firebase functions:secrets:set MAIL_USER` et `MAIL_PASS` ; 3) `cd functions && npm install` ; 4) publier `firestore.rules` (document `cashinWeekly`) ; 5) `firebase deploy --only functions` ; 6) essai sur la bêta avec « M'envoyer un test ». Mode d'emploi : `functions/LISEZMOI.md`.
- Clés localStorage : `enogia_cash_sub` accepte « lundi ».
- Fichiers : src/cashWeekly.js (+ test), src/components/CashInWeekly.js, CashInTab.js, App.js, cashinData.js, demo/, scripts/sync-functions.js, functions/index.js, functions/weekly.js, functions/shared/, functions/package.json, functions/test/weekly.test.js, functions/LISEZMOI.md, firestore.rules, firebase.json.

## V375 — Encaissements : montant reçu différent du montant prévu

Demandé : « indiquer si on a reçu la somme mais différente de la somme prévue ; une case à côté pour mettre à jour une somme (de base ne rien changer) ».

- **Données** : nouveau champ facultatif `montantRecu` sur un jalon de `planning/cashin.rows` (absent = payé au montant prévu ; le champ `montant`, montant de la facture, n'est jamais modifié). La page Cash in (public/cashin.html) garde les champs qu'elle ne connaît pas : rien n'est perdu à l'enregistrement.
- **Modèle** (cashinModel.js, testé `montantRecu.test.js`) : `setEncReelle(rows, id, iso, today, recu)` (noté seulement s'il diffère du montant, effacé quand on remet à encaisser), `paidAmount(r)`, `paidGap(r)` ; l'encaissé de `groupStats` et de `monthly` (onglets Projets et Cash par mois du site) et de la fiche du lundi (`cashWeekly.js`) compte la somme reçue.
- **Page** (CashInEncaissements.js) : bouton discret « Montant différent ? » → case « Reçu » (montant prévu pré-rempli, écart en direct, « montant illisible » refusé, × ou Échap = garder le montant prévu), bouton « Encaissé aujourd'hui · 45 500 € », message et « Reçus ces 30 jours » avec l'écart.
- **Cash in (cashin.html, `CASHIN_PAGE_VERSION` 375)** : `paidAmt` dans les chiffres (Encaissé), Projets et Cash par mois ; mention « reçu … (écart) » sous le montant du jalon.
- **Fonctions** : `functions/shared` recopié (`node scripts/sync-functions.js`) — redéployer les fonctions (`firebase deploy --only functions`) pour que la fiche du lundi compte la somme reçue.
- Règles Firestore inchangées. Fichiers : src/cashinModel.js, src/cashWeekly.js, src/components/CashInEncaissements.js, public/cashin.html, src/cashinData.js, src/demo/demoPages.js, functions/shared/, src/montantRecu.test.js.

## V376 — Fiche du lundi : listes pratiques et commentaires

Demandé : « garder la première page ; sur le mois en cours, voir les factures émises, les encaissements prévus et les encaissements réels (avec les dates) ; mettre les commentaires si décrits dans l'outil ; pareil pour le mois prochain ».

- **Modèle** (`src/cashWeekly.js`, testé) : `monthLists(doc, mois, aujourd'hui, avecRetards)` → `factures` (émises dans le mois / à émettre, retards des mois précédents repris pour le mois en cours), `prevus` (paiements non reçus, retards en tête), `recus` (date, écart de date au prévu, montant reçu V375), totaux ; `commentOf(r)` = « Explication des écarts » (`note`) + « Causes du retard » (`causes`) du Cash in. `rep.cur.lists`, `rep.next.lists`.
- **Mail** : partie 1 inchangée ; parties 2 et 3 = une ligne de résumé (émis, à émettre, reçus, attendus, initial du mois) puis les listes, commentaire en italique sous le jalon. Les blocs Retards / Cette semaine / Par semaine / À surveiller sont retirés.
- **PDF** (`functions/weekly.js`) : page 1 inchangée ; pages 2 et 3 en listes (statut, PJ, jalon, client, date, montant, commentaire dessous) ; une liste trop longue continue sur une page « (suite) », pages numérotées à la fin ; caractères absents de la police du PDF retirés des commentaires (émojis).
- **Fonctions à redéployer** : `firebase deploy --only functions`.
- Fichiers : src/cashWeekly.js (+ test), functions/weekly.js, functions/shared/.

## V377 — SAV : une seule ligne pour les chefs de projet, règle des créneaux en direct

Demandé : « en tant que chef de projet, uniquement une ligne pour le SAV avec les créneaux déjà réservés (en bleu, plus de MES possible), en pointillé ceux où une intervention est possible suivant une règle définie par le responsable SAV, et quand il n'y a rien le CdP met sa date ; la règle liée au nombre de ressources disponibles, avec un réglage en direct ».

- **Règle** (`src/savModel.js`, testé) : `planning/sav.capa = { n, periods: [{ id, from, to, n }] }` — `capacityOn` (n absent = nombre de techniciens ; une période particulière le remplace, la plus basse si plusieurs) ; `slotDays` : une intervention datée (hors annulée) prend une ressource par technicien (au moins 1), une demande en attente en prend 1 ; état `full` / `some` / `free`.
- **Vue chef de projet** (`PlanningView`, SavPage.js) : une ligne « SAV / MES » — bleu plein « Complet », pointillé « N places », libre = rien ; clic sur un jour ouvré à venir non complet = demande d'intervention (`DemandeDialog` inchangé) ; « + » discret sur les jours libres ; légende. Les lignes par technicien et la ligne Demandes ne sont plus montrées aux chefs de projet.
- **Responsable SAV** : bouton « Règle des créneaux · N ressources » → `CapaPanel` (− / + enregistré après 0,35 s, « Revenir au nombre de techniciens », périodes particulières du / au / ressources, Retirer) ; sélecteur « Équipe / Vue chef de projet ».
- Même document `planning/sav` (écrit par l'équipe SAV) : règles Firestore inchangées. Galerie : SAV · planning (réglage en mémoire), SAV · chef de projet.
- Fichiers : src/savModel.js (+ test), src/components/SavPage.js, src/styles.css, src/demo/demoPages.js.

## V378 — Menu : rubriques repliables au clic

Demandé : « pouvoir déplier et replier dans le panneau à gauche les gros dossiers (police plus grosse) ; j'aimais bien le dépliage automatique et smooth mais pas un truc qui s'ouvre et se ferme quand je passe la souris dessus » + capture du bouton palette « il n'y a pas de texte ».

- App.js : en-têtes de rubrique (`NAV_TREE`) = boutons 14 px demi-gras (`aria-expanded`, chevron qui tourne), clic seulement ; état replié gardé sur le poste (`enogia_nav_grp_closed`) ; la rubrique de la page ouverte se déplie seule quand on y arrive (`activeGrp`) ; contenu qui apparaît en fondu (`.enogia-cl-in`, 180 ms, coupé si réduire les animations), aussi pour les sous-pages ; pastille rouge de la rubrique repliée = somme des pastilles de ses pages. Au téléphone (barre d'icônes), rien n'est masqué.
- ThemePicker : `withLabel` (icône + « Apparence », même style qu'« Écran atelier »), panneau ouvert à droite du menu large.
- Clé localStorage : `enogia_nav_grp_closed`. Fichiers : src/App.js, src/components/ThemePicker.js, src/styles.css.

## V379 — SAV : disponibilités de l'équipe

Demandé : « le système de ressources n'est pas complètement opérationnel : dans l'équipe, sélectionner ou non les personnes et avoir leur calendrier pour indiquer leurs jours off et leurs congés (un onglet) ; pour la vue chef de projet, pas le nombre de places ; les pointillés = MES possible sous réserve du type, de l'emplacement et de ce qu'il y a à faire ».

- **Données** : `planning/sav.dispo = { [nom]: { exclu, weekOff: [1–5], days: { AAAA-MM-JJ: "off" | "conge" } } }` — remplace la règle `capa` de la V377 (plus lue).
- **Modèle** (savModel.js, testé) : `unavailableWhy`, `isAvailable`, `availTechs`, `setAbsence` (jours ouvrés d'une période) ; `slotDays(inters, techs, demandes, jours, dispo)` : capacité = personnes sélectionnées et disponibles ; occupé = personnes disponibles en intervention + interventions sans personne disponible + demandes en attente.
- **Page** : sous-page « Disponibilités » (`DispoView`, équipe SAV seulement — Modifier / Admin ; jamais aux chefs de projet) : équipe (case « compte dans les ressources », jours off chaque semaine Lu–Ve, « ＋ Congés ou absence » du / au), calendrier 12 semaines (clic = off → congés → disponible, « • » = en intervention), ligne « Disponibles ». Planning (équipe) : jours d'absence rayés sur la ligne de chaque technicien ; bouton « Disponibilités · N aujourd'hui ». Vue chef de projet : « Complet » / « Possible sous réserve », sans nombre.
- access.js : sous-page `sav.dispo` ; App : menu SAV › Disponibilités. Même document `planning/sav` : règles Firestore inchangées. Galerie : « SAV · disponibilités ».
- Fichiers : src/savModel.js (+ test), src/components/SavPage.js, src/App.js, src/access.js, src/demo/demoPages.js.

## V380 — Cloche : Vu / Masquer / Plus tard sur les demandes à valider

Demandé (capture de la cloche, 278 demandes) : « je ne peux toujours pas supprimer les infos ni les marquer vues ».

- `src/bellFeed.js` (testé) : `actionKey(demande)` = identifiant + empreinte du contenu (nombre, titre, détail, éléments) ; `splitActions(demandes, marques)` → `open` / `seen` / `later` / `done` ; `actionsRed` = ce qui compte dans la pastille. Marques sur ce poste (`enogia_bell_<adresse>`, comme le fil de la V365).
- InboxPage : sous chaque demande, « ✓ Vu » (grisée, hors compte ; « Non vu » pour annuler), « Masquer » (jusqu'à ce que le contenu change), « Plus tard » (demain 8 h) ; « N masquées ou reportées · Afficher » → « Remettre ».
- MentionBell : prop `actions` (App lui passe `inboxActions`) → pastille rouge sans les demandes vues, masquées ou reportées.
- Fichiers : src/bellFeed.js (+ test), src/components/InboxPage.js, src/components/MentionBell.js, src/App.js, src/demo/demoPages.js.

## V381 — Menu : rubriques en couleur, sous-pages au clic

Demandé : « les titres du panneau à gauche doivent avoir une couleur différente ; le déploiement automatique des sous-dossiers ne fonctionne pas, est-ce normal ? » — non : en menu non épinglé, un clic sur une page à sous-pages l'ouvrait et refermait aussitôt le menu, on ne voyait jamais les sous-pages.

- App.js : en-têtes de rubrique en `NAV.group` (or dans le menu sombre) / `T.accentInk` (clair) ; une entrée à sous-pages ne referme plus le menu (`setNavPeek(false)` seulement sans sous-pages).
- Maquette `maquettes-design/v381-haut-de-page.html` (espace en haut des pages : A resserré, B titre dans la barre, C barre qui s'efface) en attente du choix.
- Fichiers : src/App.js.

## V382 — Le titre des pages dans la barre du haut

Demandé : « l'espace en haut de chaque page pourrait être réduit » ; maquette `maquettes-design/v381-haut-de-page.html`, option **B** choisie : « B, titre dans la barre ».

- `PageHead` (SharedUI.js) : sur le site, rendu dans la barre (`createPortal` vers `#enogia-bar-title`) — titre 22–28 px surligné, bulle « i » (`title` = phrase de la page, lue au survol, au clavier, au doigt par tips.js), `right` (sous-pages, boutons) ; pose `--page-accent` sur la barre (trait de 3 px de la couleur de la page) ; sans barre (galerie hors site, tests, `inline`) : en-tête sur place comme avant.
- App.js : barre `#enogia-bar` (56 px, fond plein, collée en haut, trait `--page-accent`), emplacement `#enogia-bar-title` après ☰ ; marge au-dessus du contenu 12 px ; focus sur le h1 de la barre au changement de page.
- ManagerPanel (Projets, Pilotage, Réglages…) et Gestion des accès : en-têtes faits à la main remplacés par `PageHead` (titre, phrase, sous-pages, boutons dans la barre).
- Galerie : barre du haut identique (le titre y monte).
- Fichiers : src/components/SharedUI.js, src/App.js, src/components/ManagerPanel.js, src/components/AccessPage.js, src/demo/DemoGallery.js.

## V383 — Demande de turbines SAV refaite

Demandé : « pouvoir mettre un nombre de turbines et dire sur quel PJ c'est associé ; hypothétique ou confirmée ; exemple PJ406 (3 ORC 180LT, 2 turbines par ORC), SAV406 demande 5 turbines sans savoir encore sur quelle machine : lier les turbines à un ORC ou laisser vide, à marquer par le SAV après l'intervention ; lier aux ticket et intervention SAV ; pouvoir revenir sur la demande ».

- **Données** : `planning/prodTurbines.besoins[id] = { label, pj, scope: "one" | "multi", orcs, qty, gamme, alloc: [ORC | ""], statut: "hypo" | "conf", ticket, inter, roue, inj, injB, date, note }` — l'ancien format `{ cfg }` reste lu.
- **Modèle** (turbineNeeds.js, testé) : `machinesOf(rows, pj)` (PJ406, PJ406-1…, pas PJ4061 ; turbines par ORC d'après la gamme), `proposeAlloc`, `savCfg`, `SAV_STATUTS` ; `buildNeeds` : besoin SAV avec `pj`, `statut`, `ticket`, `inter`, `slots[].machine` ; estimation des dates : les demandes confirmées d'abord ; `autoFill` ignore les hypothétiques.
- **Fenêtre** (`SavDialog`, TurbinesHub.js) : statut, PJ (liste du planning), n° SAV, date, un ORC / plusieurs ORC (cases), nombre et turbine 100 / 20 kW, « Proposer la répartition », ORC de chaque turbine (« À préciser »), ticket et intervention SAV (listes du SAV, filtrées sur le PJ ; saisie libre sans accès au SAV), roue, injecteur, bouchages, note. Carte : pastille Hypothétique (pointillé) / Confirmée, PJ · ticket · intervention, colonne « ORC » de chaque turbine (« à préciser » en ambre).
- **SAV** : `TurbLinks` dans le ticket et l'intervention (demandes liées : nombre, statut, ORC ou « N à lier »), « Ouvrir dans Turbines › Besoins ». Cloche : pas d'alerte de retard pour une demande hypothétique.
- Même document `planning/prodTurbines` : règles Firestore inchangées. Fichiers : src/turbineNeeds.js (+ test), src/components/TurbinesHub.js, src/components/SavPage.js, src/App.js.

## V384 — Turbines : ORC indiqués par le SAV, extract des besoins

Demandé : « ajoute la modification des ORC côté SAV (uniquement sur des ORC liés à des demandes d'intervention) ; pour aider le responsable des turbines, un extract des besoins (ORC / SAV) facile avec uniquement le type de turbine, le nombre, la date, SAV ou Prod ORC, la roue et l'injecteur ».

- **SAV** (SavPage.js, `TurbLinks`) : dans un ticket ou une intervention, pour chaque demande de turbines liée, une liste « ORC » par turbine (ORC choisis dans la demande, sinon ceux du PJ ; « À préciser ») — équipe SAV seulement (Modifier / Admin) ; `prodApi.setAlloc(id, alloc)` (useAppData.js) n'écrit que `besoins.<id>.alloc` (+ `allocAt`, `allocBy`).
- **Règles Firestore** : `prodTurbines` modifiable par l'équipe SAV (niveau Modifier sur SAV, ou rôle « SAV / MES » avant l'activation des accès) **seulement** sur le champ `besoins` — **à republier par Gabriel**.
- **Extract** : `needsExport(besoins)` (turbineNeeds.js, testé) ; `exportTurbineNeedsXlsx` (exportExcel.js, ExcelJS chargé à la demande) : feuille « Besoins turbines » (Type de turbine, Nombre, Date du besoin, SAV ou Prod ORC — « SAV (hypothétique) » pour une demande hypothétique —, Roue, Injecteur avec bouchages), en-tête figé, filtres, totaux par type ; bouton « Exporter les besoins (Excel) » dans la barre de Turbines › Besoins (besoins ouverts, hors clos). Fichier `Besoins_turbines_<date>.xlsx`.
- Fichiers : src/components/SavPage.js, src/useAppData.js, src/App.js, src/turbineNeeds.js (+ test), src/exportExcel.js, src/components/TurbinesHub.js, firestore.rules, src/demo/demoPages.js.

## V385 — Espaces, titre Turbines, fiche du lundi

Demandé : capture de la ligne « Affichage : Jours · Export Excel · Colonnes » — « pareil sur cet espace qui est de trop (faire la chasse aux espaces inutiles) » ; « il manque le titre sur l'espace Turbines » ; « rapport Cash in : les sommes en bas de chaque tableau et des graphiques (barres ou camembert) pour le mois en cours et le mois prochain, sans les commentaires » ; « le mail moins chargé : juste la courbe de l'année avec en gros encaissements mois en cours et mois prochain, pareil factures ».

- **SharedUI** : `BarTools` (portail vers `#enogia-bar-tools`, à droite du titre dans la barre ; sur place sans barre) ; `PageHeadOff` (contexte : un `PageHead` imbriqué ne s'affiche pas — Turbines › Production). App et galerie : emplacement `#enogia-bar-tools`.
- **Liste** (TableView) : la ligne d'outils disparaît (outils dans `BarTools`) ; il ne reste que « modifiés » quand il y en a.
- **Turbines** (TurbinesHub) : `PageHead` « Turbines » (sous-pages, chiffres, import) ; le titre « Production turbines » du kit n'est plus affiché en double.
- **Mail** (cashWeekly.js) : phrase, courbe de l'année, puis « Encaissements » et « Factures » en gros chiffres pour le mois en cours (reçus / attendus / en retard, émises / à émettre) et le mois prochain, initial et écart dessous ; plus de listes ni de commentaires (détail dans le PDF).
- **PDF** (functions/weekly.js) : barres de situation en tête des pages 2 et 3 (segments + trait de l'initial), « Total » sous chaque tableau, commentaires retirés. **Fonctions à redéployer** : `firebase deploy --only functions`.
- Fichiers : src/components/SharedUI.js, src/App.js, src/demo/DemoGallery.js, src/components/TableView.js, src/components/TurbinesHub.js, src/cashWeekly.js (+ test), functions/weekly.js, functions/shared/.

## V386 — Titres sans « i », demandes SAV closes

Demandé : « enlève le i à côté des titres » ; « la gestion des demandes closes n'est pas claire : le SAV doit juste indiquer après intervention où ils ont mis les turbines mais ne devrait pas rouvrir la tuile ».

- SharedUI (`BarHead`) : plus de bouton « i » ; la phrase de la page passe en `title` du titre.
- SavPage (`TurbLinks`) : les demandes closes (`done`) restent listées dans le ticket et l'intervention liés, avec la pastille « Close » et les listes « ORC » modifiables par l'équipe SAV (même écriture `setAlloc`).
- TurbinesHub (« Besoins clos ») : pour une demande SAV, listes « ORC » de chaque turbine (sans rouvrir) ; « Rouvrir » passe en bouton discret.
- Maquette `maquettes-design/v386-cartes-besoins.html` (cartes Besoins : A cartes repliables neutres, date en gros, gamme en clair, pop-up de priorité à droite ; B liste dépliable) en attente du choix.
- Fichiers : src/components/SharedUI.js, src/components/SavPage.js, src/components/TurbinesHub.js.

## V387 — Cartes Besoins turbines (piste A)

Demandé : « les tuiles ne sont pas à mon goût en clair et en sombre ; date de besoin pas assez claire, la gamme non plus ; le chiffre de la liste d'importance : un petit pop-up à droite pour montrer l'ordre ; les tuiles ne se déplient pas » ; maquette `maquettes-design/v386-cartes-besoins.html`, piste **A** choisie : « A, cartes ».

- TurbinesHub (`card`) : carte `T.card`, filet `T.line` (rouge si retard / problème), liseré gauche 4 px (`T.info600` ORC, `T.violet600` SAV) ; en-tête : poignée, rang (`.enogia-nd-rk`), bouton nom (PJ, nom, drapeau ; ORC / SAV, Hypothétique / Confirmée, gamme `cfg.l · gamme`, PJ · ticket · intervention), date 18 px + « dans N j » / « dépassé de N j » + marge turbine, chevron ; barre d'avancement (un segment par pièce : posée bleu, installée verte) ; corps déplié en fondu (`.enogia-cl-in`) : problèmes, turbines (inchangé), pied « N / M pièces posées » + Modifier la demande, Configuration, Clore.
- Ouverture : repliée par défaut, ouverte si en retard ou avec un problème ; choix gardé sur le poste (`enogia_nd_open2`).
- `RankPicker` : pop-up ancré à droite du numéro (à gauche s'il n'y a pas la place), ordre complet de priorité, ligne du besoin surlignée ; plus de « rang global » (toute la liste est là).
- Fichiers : src/components/TurbinesHub.js, src/needsView.test.js.

## V388 — Besoins turbines en lignes (piste B)

Demandé : « les tuiles des turbines Prod ORC et SAV ne sont pas belles, trop petites » ; maquette `maquettes-design/v388-cartes-besoins-4-pistes.html`, piste **B** choisie : « B avec la possibilité de réduire chaque tuile (mettre un bouton pour réduire tout) ».

- TurbinesHub (`card`) : ligne en grille `minmax(230px, 280px) 150px 1fr` (`.enogia-nd-row`) — colonne qui (poignée, rang, PJ 20 px, drapeau, flèche, client, ORC / SAV, statut SAV, gamme, PJ · ticket · intervention, barre d'avancement), colonne date (« Besoin le », date 28 px, année, « dans N j » / « dépassé de N j », marge), colonne pièces (en-têtes, turbines, pied).
- `Sock` 52 px sur deux lignes (pièce prévue en 15 px, indication dessous) ; `Piece` : référence 16 px (n° de turbine 15 px mono), détail dessous.
- Repliée : client, « Besoin le » et année masqués ; pièces résumées « N / M pièces posées » + premier problème (clic = déplier). Dépliée par défaut ; état gardé dans `enogia_nd_closed` (remplace `enogia_nd_open2`).
- Barre : « Tout réduire » / « Tout déplier » (besoins affichés).
- Sous 860 px : colonnes empilées.
- Fichiers : src/components/TurbinesHub.js.

## V389 — Jalons en losanges, Tests / Packaging justes

Demandé : « pourquoi j'ai des jalons de départ avant la fin des tests ? » ; « pourquoi des losanges et des barres pour l'arrivée ? je veux que des losanges ».

- Cause : la barre « Tests » allait jusqu'à `finProd` (fin du Packing) au lieu de `testsFin` ; là où le packing (ou les tests) finit après le départ publié, le losange de départ tombait dans la barre.
- CalendarView (`RowTrack`) : plus de segment « Réception » ; Tests = `tests` → `testsFin` ; Packaging = lendemain de `testsFin` → max(`finProd`, veille du départ) ; `depEarly` (départ < fin des tests / du packing) : losange au contour rouge + « avant la fin des tests / du packaging » ; losange de départ posé après la barre. `MilestoneGlyph` : arrivée = losange (couleur de l'arrivée), prop `warn`. Légende sans « Réception ».
- GanttView : barre du début de production à max(départ, `testsFin`, `finProd`) ; Tests jusqu'à `testsFin` ; « Packaging → départ » ; losanges d'arrivée et de départ (contour rouge si départ trop tôt) ; départ initial = losange vide ; légende Arrivée · Départ · Départ initial.
- Maquette `maquettes-design/v389-livret-4-pistes.html` (livret de configuration : A liste de contrôle, B pas à pas, C document annoté, D tableau des réglages) en attente du choix.
- Fichiers : src/components/CalendarView.js, src/components/GanttView.js.

## V390 — Livret de configuration pas à pas (piste B)

Demandé : « pas fan du livret manuel de configuration ORC et comment il rend en live, propose plusieurs maquettes » ; maquette `maquettes-design/v389-livret-4-pistes.html`, piste **B** choisie : « B, pas à pas ».

- TestFiche (`BookReader` réécrit) : fenêtre plein écran (`role=dialog`, `aria-modal`) — en-tête (Sommaire, titre · PJ, validées / OK / problèmes, « Étape N / M », Quitter), `ChapBand` (un segment par étape, vert OK, rouge problème ; clic = premier pas du chapitre), étape : fil (chapitre › sections), statut, titre 32 px, consigne en 18 px (`Blocks big`), images à droite ; pied : ‹ Précédente, commentaire (Entrée = enregistrer), Problème (P), OK, suivante (O), Suivante ›.
- Un geste : OK / Problème écrivent `{ s, v: true }` (`setStep`) ; OK passe à l'étape suivante ; Problème garde l'étape et met le focus sur le commentaire, « Suivante » refusée tant que le problème n'est pas décrit.
- Ouverture sur la première étape « À faire » (ou l'étape / le chapitre demandé). « Sommaire » = volet à gauche (filtres, liste, synthèse des problèmes, exports, reprise d'une session). Échap ferme le volet puis le livret.
- `StepCtl` (case + statut en 3 choix) et la double page retirés. Sous 760 px : image sous la consigne.
- Données inchangées (`plans[PJ].book.rows`) ; exports et PV inchangés.
- Fichiers : src/components/TestFiche.js, src/components/TestsTab.js (phrase), src/styles.css.

## V391 — Widgets : fermeture, Cash in, direction

Demandé : « je n'arrive pas à fermer certains widgets sur la home page ; rajouter en widget la courbe annuelle du Cash in et des widgets pour la direction ».

- Cause : `.e-wg-edit .e-wg-cell:active { transform: scale(.97) }` — à l'appui sur le « − », la tuile rétrécissait ; sur une tuile large, le bouton (au coin) se déplaçait d'environ 15 px et le relâcher tombait à côté : pas de clic. Corrigé par `:not(:has([data-wg-act]:active))` (styles.css).
- WidgetBoard : le brouillon est remis à zéro sur le contenu de la disposition (`JSON.stringify`), plus sur l'identité du tableau (la disposition par défaut est recalculée à chaque rendu).
- RoleHome : `CashCurve` (courbe de `curveGeom` de cashWeekly.js aux couleurs du thème, légende, mois) ; widgets `cashCurve` (Large / Moyen), `cashMonth`, `cashLate` (Cash in : visibles avec le droit Finance), `depQuarter`, `onTime` ; calculs `weeklyReport` (même chiffres que la fiche du lundi, hors EPC) ; catalogue « Gestion — Turbines et Cash in » et « Vue d'ensemble » ; `HOME_DEFAULTS.direction` (+ cashCurve, depQuarter, onTime) et `daf` (+ cashCurve, cashLate, cashMonth) — seulement pour un accueil jamais modifié.
- Fichiers : src/styles.css, src/components/WidgetBoard.js, src/components/RoleHome.js.

## V392 — Accueil chef de projet limité à ses PJ

Demandé : « les widgets doivent prendre en compte les PJ des chefs de projet ».

- HomeView : `rowsAll` / `openAll` (tout le parc) pour reconnaître la personne et son rôle ; puis `scope` (rôle `cdp` : PJ du chef affiché par le propriétaire, sinon mes PJ — profil, chef du PJ —, en cours et expédiés) → `rows`, `open`, `late`, `departs`, chiffres clés, parcours et widgets calculés sur ce périmètre ; les autres accueils inchangés.
- RoleHome : prop `scope` ; `cashDoc()` = Cash in limité aux jalons d'un PJ du périmètre (un jalon « PJ401/PJ402 » compte s'il touche l'un d'eux) pour Cash in, À encaisser, Cash in de l'année / du mois, Retards.
- Maquette `maquettes-design/v392-machines-orc-4-pistes.html` (Machines ORC : A tableau comme le Google Sheets, B fiche en onglets, C standards par gamme, D machine en blocs ; liens Turbines / Achats, kits extractibles) en attente du choix.
- Fichiers : src/components/HomeView.js, src/components/RoleHome.js.

## V393 — Passeport machine (lot 1)

Demandé : « La B est bien… à prendre comme un passeport qui vit et se remplit lors des phases de design, d'appro, de fab, tests, MES et SAV » puis « Oui lot 1 » ; maquette `maquettes-design/v393-passeport-machine.html`.

- `src/passport.js` (testé, passport.test.js) : `DEFAULT_ELEMENTS` (colonnes du « Tableau configuration machines » + composants du RAI ; groupe, choix, phase du réel — appro pour un élément acheté —, suivi achat / scope, suivi turbines), `elementsOf`, `gammeKey` (180LTV3 → 180LT), `stdOf`, `rowOf` / `passportRows` (prévu = cfg sinon standard ; `dev` = écart au standard ; réel { v, phase, src, by, at } ; `gap` = réel ≠ prévu, un réel plus précis n'en est pas un), `phaseProgress`, `setCfg` (valeur égale au standard = retirée), `setReal`, historique (300 lignes), `parseConfigTable` (onglet Tableau : TARGET = prévu, ACTUEL = réel fabrication), `parseReference` (onglet Référence), `importPlan` (n'écrase rien).
- Document `planning/machines` = { elements, standards, pass: { PJ: { cfg, real, hist } } } (`MACHINES_DOC_REF`, `BETA_DOCS`) ; `useMachines(on, auteur)` (useAppData.js : chaque PJ écrit en entier par `FieldPath`).
- `components/MachinePassport.js` : `MachinesHub` (Manager › Projets › Machines ORC : Passeport · S/N et états (ancien tableau) · Standards par gamme, `enogia_mach_sub`) ; passeport : liste (recherche, en cours / expédiées, fil des phases), en-tête, six phases cliquables, tableau par groupe (prévu / réel, édition sur place, source), historique, export CSV ; injecteur / roue / bouchages prévus repris de la fiche projet tant qu'ils n'y sont pas ; standards : gamme, standard, choix, phase, suivi achat + scope, suivi turbines, machines en écart, « ＋ Élément », import Excel (aperçu + confirmation). Écriture : admins (et Modifier / Admin sur Projets une fois les accès activés).
- **Règles Firestore** : `machines` écrit par les admins ou Modifier / Admin sur Projets — **à republier par Gabriel**.
- Galerie : Machines ORC avec un passeport en mémoire (`MachinesDemoCtx`).
- Maquette `maquettes-design/v393-rai-photos.html` (RAI d'après le modèle Excel, plan d'actions, validation par service, photos aux étapes clés, idées) en attente.
- Fichiers : src/passport.js, src/passport.test.js, src/components/MachinePassport.js, src/components/ManagerPanel.js, src/useAppData.js, src/appDocs.js, src/demo/demoPages.js, firestore.rules.

## V394 — Rapport d'acceptation interne (RAI)

Demandé : « après les tests on aura une RAI à rajouter avec le modèle suivant » (modèle Excel PJXXX-74X-RA001) puis « Oui, le RAI » ; maquette `maquettes-design/v393-rai-photos.html`.

- `src/rai.js` (testé, rai.test.js) : `RAI_SECTIONS` (composants reliés aux éléments du passeport, documentation, dossier qualité, inspection visuelle), `RAI_SIGNERS` (service + fonction, jamais de nom dans le code), `RAI_POLES`, `raiSection`, `raiVerdict` (non acceptée / avec réserves / acceptée), `compSn` (S/N du passeport d'abord), `setRow`, `addAction` / `setAction` / `delAction`, `sign`, `raiHtml` (PDF imprimable, valeurs échappées).
- Données : `planning/machines.rai[PJ] = { rows, actions, signs, config, ref, created }` (`saveRai` de `useMachines`).
- `components/RaiView.js` : sections à gauche (avancement, NOK, actions bloquantes, signatures), verdict en tête, informations (planning + passeport ; configuration du produit et référence saisissables), tableaux OK / NOK / S.O. avec S/N, emplacement réseau ou commentaire, « ＋ action » sur un NOK, plan d'actions (bloquant, pôle, valider / rouvrir, NC ClickUp, suppression confirmée), validation (signer depuis son compte : nom + date, remarque, retirer), « Exporter le RAI (PDF) ».
- Passeport (MachinePassport.js) : phase RAI entre Tests et MES (contrôles + signatures), vue « RAI » ; un S/N saisi dans le RAI est écrit dans le passeport par un admin (phase fabrication, source « RAI »), sinon gardé dans le RAI.
- **Règles Firestore** : `machines` — mise à jour du seul champ `rai` par tout compte ENOGIA — **à republier par Gabriel** (avec la règle V393).
- Photos : pas encore (choix du stockage à faire : Firebase Storage conseillé).
- Fichiers : src/rai.js, src/rai.test.js, src/components/RaiView.js, src/components/MachinePassport.js, src/useAppData.js, src/demo/demoPages.js, firestore.rules.

## V395 — Photos des machines (Firebase Storage)

Demandé : « il y a bien sûr plein de photos à prendre : intégrer des photos aux étapes clés » puis « Oui, Storage ».

- `src/photos.js` (testé, photos.test.js) : `PHOTO_STEPS` (étapes et photos attendues), `photoProgress`, `photosOfShot`, `freePhotos`, `safeImgUrl` (seules les adresses Firebase Storage entrent dans un document HTML), `shrinkImage` (JPEG 1 600 px / vignette 360 px dans le navigateur).
- Fichiers : Firebase Storage `machines/<beta_><PJ>/<id>.jpg` et `<id>_t.jpg` ; liste `planning/machines.photos[PJ]` (ajout / retrait atomiques `arrayUnion` / `arrayRemove`) — `uploadPhoto` / `deletePhoto` de `useMachines` (module `firebase/storage` chargé à la demande ; `app` exporté par firebase.js).
- `components/PhotosView.js` : onglet « Photos » du passeport — étapes à gauche (attendues prises), cases « ＋ Prendre la photo » (appareil photo de la tablette, `capture=environment`, plusieurs à la fois), photos libres, agrandissement (ouvrir l'original, supprimer avec confirmation : auteur ou admin).
- RAI : section « Photos » dans le PDF (`raiHtml({ photos })`, vignettes par étape, légendes échappées).
- **À faire par Gabriel** : activer Storage dans la console Firebase (projet enogia-planning, emplacement europe-west1), puis publier `storage.rules` (`firebase deploy --only storage`) et `firestore.rules` (champ `photos` du document machines écrit par tout compte ENOGIA, avec `rai`).
- `storage.rules` : comptes @enogia.com vérifiés ; dossier `machines/` ; JPEG < 4 Mo ; `firebase.json` : entrée `storage`.
- Galerie : photos en mémoire (adresses locales), aucun envoi.
- Fichiers : src/photos.js, src/photos.test.js, src/components/PhotosView.js, src/components/MachinePassport.js, src/components/RaiView.js, src/rai.js, src/useAppData.js, src/firebase.js, src/demo/demoPages.js, storage.rules, firestore.rules, firebase.json.

## V396 — Retour du kit achats (Achats-kit (7).jsx)

Demandé : « avant de continuer sur cette partie, intègre le nouveau kit achats ».

- `npm run import:achats` (kit parti de la page actuelle : import direct) — `Achats.js` 1 512 → 1 660 lignes.
- Fiches machine (`projets`) : `machine` = n° de machine choisi dans l'ordo (liste des machines du projet, une fiche par machine) ; plus de repli sur le n° de projet ; machine absente de l'ordo = erreur affichée, fiche conservée ; `familleOrc` des articles ORC (180LT, 180MT…) : seuls les modèles de la famille de la machine sont proposés.
- Vue « Par scope » (lecture seule, scopes N2 masquables, `enogia_achats_scn2`) ; `enogia_achats_vue` accepte « scopes ».
- Lignes : `livreSansPo` / `livreSansPoLe` (« Marquer livré sans PO », propriétaire de la page ; verrouille la ligne, affecter un PO l'efface) ; `params.scopeFournisseurs` (fournisseur par défaut d'un scope : LT et rétro-planning avant le choix de l'article) ; « Retirer le choix » d'une option (redevient à définir).
- Même document `planning/achats` : règles Firestore inchangées. Kit régénéré (`npm run kit:achats`).
- Fichiers : src/components/Achats.js.

## V397 — Passeport : liens Turbines et Achats (lots 2 et 3)

Demandé : « on peut reprendre le passeport et RAI ? ».

- passport.js (testé) : `SCOPE_OF` = scope Achats par défaut des éléments achetés (liste de départ des scopes d'Achats) ; élément « Turbines montées (n°) » ; `achatScopes(achatsDoc, pj)` (lignes de la fiche machine dont `machine` = PJ, par scope, statut d'après le PO — livré sans PO compris —, retards, n° de PO) ; `turbLive(turbineOf…)` (n° des turbines allouées / installées, roue, injecteur, bouchages) ; `liveRows` (réel saisi à la main d'abord, sinon réel « vivant » ; état d'achat par scope) ; `phaseProgress(…, live)` (un élément acheté dont toutes les lignes du scope sont livrées compte pour l'appro).
- MachinePassport.js : `MachinesHub` lit `planning/prodTurbines` et `planning/achats` (lecture seule, seulement sur la vue Passport) ; `turbineOf` (pjDossier) avec le calcul chargé à la demande (`useProdModel`) ; `AchatChip` sous le réel ; le RAI reçoit les réels vivants.
- rai.js : composant « Turbine » relié à l'élément `turbines`.
- Rien n'est écrit dans Turbines ni dans Achats ; les pages et les kits restent inchangés.
- Galerie : une fiche d'achats fictive (PJ902) et une turbine allouée au PJ901.
- Fichiers : src/passport.js, src/passport.test.js, src/rai.js, src/components/MachinePassport.js, src/demo/demoPages.js.

## V398 — Le RAI, feu vert du départ

Demandé : « Oui, feu vert » (idée 1 de la maquette v393-rai-photos).

- `src/raiStatus.js` (testé, raiStatus.test.js) : `setRaiDoc` / `useRai` (état partagé, App y dépose `planning/machines`), `raiGate(pj, départ, état)` → k ok / reserve / no / none, libellé, jours avant le départ, `alert` (départ dans ≤ 14 jours, `RAI_SOON`, sans RAI accepté ni avec réserves).
- App : `useMachines` lit le passeport ; `setEtatFor` → « Expédiée » sans RAI accepté (ou avec réserves) = `askConfirm` (« Expédiée quand même »).
- Liste (TableView) : `RaiMark` après la date de départ ; `TableView` = enveloppe qui se redessine avec `useRai`.
- Fiche d'un PJ (RowDetail) : ligne RAI sous les dates (hors expédiées).
- Accueil (RoleHome) : widget `raiDue` « RAI avant départ » (21 jours, triés par départ) ; ajouté aux accueils `cdp` et `direction` par défaut.
- Galerie : RAI fictifs (PJ902 avec réserves, PJ901 en cours).
- Fichiers : src/raiStatus.js, src/raiStatus.test.js, src/App.js, src/components/TableView.js, src/components/RowDetail.js, src/components/RoleHome.js, src/demo/demoPages.js.

## V399 — Passeport allégé (piste A)

Demandé : « la page passeport est beaucoup trop lourde et pas assez design pour l'utilisation (reprendre les 3 skills principaux) » ; maquette `maquettes-design/v399-passeport-allege.html` (constats : 2 395 px, 51 lignes ouvertes, 70 textes gris « renseigné en … », 7 cartes de phases, 3 niveaux de navigation), piste **A** choisie : « A, à traiter ».

- passport.js (testé) : `rowIssue` (rouge : réel ≠ prévu, non conforme, achat en retard ; ambre : design à définir — sauf élément facultatif `opt`, ex. « Autres modifications à faire » —, à commander) et `rowState` (livré, commandé, turbines allouées, conforme).
- MachinePassport.js : `Passport` réécrit — titre 28 px + identité sur une ligne + onglets (Passeport · RAI · Photos · Historique) ; fil des phases sur une ligne (cercles reliés, phase en cours, clic sur RAI = onglet RAI ; plus de filtre par phase) ; bloc « À traiter » (rouges d'abord) ; groupes repliés (avancement, nombre d'alertes, `enogia-cl-in`) ; `PassRow` en grille sur une ligne de 44 px (élément · prévu + « écart » · réel · état), valeur absente = « — », source et phase au survol ; export CSV en pied ; liste des machines : plaque, point rouge, phase en cours ; filtre En cours / Expédiées (la recherche couvre tout). Page de démonstration : 2 395 → ~1 090 px.
- Fichiers : src/passport.js, src/passport.test.js, src/components/MachinePassport.js.

## V400 — Achats / Appro : transport, livré sans PO, options retirées

Demandé (retours du responsable achats) : « remettre le warning Options à préciser quand une option est retirée » ; « déclarer une ligne livrée sans PO : c'est pour mon rôle dans le Cockpit » ; « pour les fournisseurs avec un LT transport, ajouter le transport à la PO (ex. date de livraison Odoo 29/01 + 5 jours ouvrés) ; idem pour le théorique, en jours ouvrés ».

- Achats.js : `addWorkDays` (exporté) ; `lineState` — `prevue` d'une PO = `dateLivraison` + `ltTransportJ` jours ouvrés (`prevueFour` = date chez le fournisseur), `auPlusTard` = cible − transport (jours ouvrés) − LT fournisseur ; libellés « jours ouvrés » (fiche fournisseur, rétro-planning) ; prop `admin` → `regulOk` (« Marquer livré sans PO » : propriétaire ou admin de la page) ; `planOf(…, retires)` + `config.retires` (choix retirés, facultatifs compris, « à préciser » jusqu'à un nouveau choix) dans `aPreciser`, la configuration et `appliquerConfig`.
- App : `admin` = Admin sur Achats (accès par rôle), sinon la liste d'accès de la page (responsable achats).
- Tests : achats.test.js (rétro-planning en jours ouvrés, livraison prévue d'une PO avec transport).
- Kit : consignes (signature `admin`, jours ouvrés, `config.retires`), aperçu avec `admin` ; kit régénéré.
- Fichiers : src/components/Achats.js, src/App.js, src/achats.test.js, scripts/achats-consignes.md, scripts/achats-kit.js.

## V401 — Passeport : Tests, MES / SAV, RAI dans la fiche de tests, dossier machine

Demandé : « reprendre le passeport et toutes les étapes liées » — choix : « utilisation des bons skills design pour rendre le passeport léger et facile », « Tests → passeport », « MES et SAV → passeport », « Dossier machine PDF ».

- `src/passportLive.js` (testé) : `testsLive(testsDoc, pj)` (livret ok / problèmes, checklist de debug, fréquences par vitesse, vibrations, tests FAT interne ; `bad` = à traiter) et `savLive(savDoc, pj)` (interventions réalisées / validées : mise en service, dernière intervention, `changes` = pièces changées → réel de l'élément, la plus récente l'emporte ; tickets ouverts).
- passport.js : groupes « Tests » et « MES et SAV » (éléments facultatifs, ajoutés aussi à une liste d'éléments enregistrée) ; `liveRows` — une pièce changée par le SAV après la saisie à la main l'emporte ; `rowIssue` reprend les `bad` ; `rowState` affiche la source d'un réel vivant.
- MachinePassport.js : lit aussi `planning/tests` et `planning/sav` (lecture seule) ; « À traiter » regroupé (`todoGroups` : un achat par scope, le design à compléter en une ligne, chaque ligne se déplie) ; pied de chaque groupe = sources (`groupSource`) ; bouton « Dossier machine (PDF) ».
- `src/dossierMachine.js` (testé) : `dossierHtml` — couverture, identité, configuration prévu / réel / source par sous-ensemble, RAI (verdict, plan d'actions, signatures), photos par étape ; valeurs échappées, images `safeImgUrl`.
- SavPage : section « Pièces changées (passeport) » de l'intervention (`PassChanges` : élément du passeport, nouvelle pièce, note) → `inters[id].changes` (même document `planning/sav`).
- TestsTab : étape 7 « RAI » de la fiche de tests (`RaiView`, même `planning/machines.rai`).
- `src/machinesCtx.js` : `MachinesDemoCtx` (galerie : passeport, RAI, tests et SAV en mémoire pour toutes les pages).
- Fichiers : src/passportLive.js, src/passportLive.test.js, src/dossierMachine.js, src/machinesCtx.js, src/passport.js, src/components/MachinePassport.js, src/components/SavPage.js, src/components/TestsTab.js, src/demo/demoPages.js, src/demo/DemoGallery.js.

## V402 — Passeport : page protégée, panneau de modification, lecture seule annoncée

Demandé : « quand je clique sur la page il ne se passe rien, tout est buggué (page passeport) ; aller plus loin dans le design, l'accessibilité et l'utilisation ».

- MachinePassport.js : `Passport` dans `PageGuard` (erreur limitée au passeport de la machine, « Réessayer ») ; calculs vivants protégés (`safe` autour de `turbineOf`, `turbLive`, `testsLive`, `savLive`, `achatScopes` : une source en erreur est ignorée avec un avertissement en console).
- `PassRow` : valeurs prévue / réelle = vrais boutons (`.enogia-pp-cell`, ≥ 36 px, 44 px au doigt, crayon au survol / focus, `aria-expanded`, nom accessible complet) ; plus de boutons désactivés en silence : en lecture seule, `notify` explique pourquoi ; pastille « Lecture seule » dans l'en-tête.
- `EditPanel` (remplace `EditBox`) : panneau pleine largeur sous la ligne, libellés visibles (valeur, phase, source), propositions (`datalist`), « Revenir au standard » / « Effacer », Entrée = enregistrer, Échap = annuler, focus rendu à la cellule ; le panneau reste ouvert si l'enregistrement échoue.
- styles.css : `.enogia-pp-cell` (survol, focus visible, doigt).
- Rappel : les règles Firestore V393–V395 (document `machines`) doivent être publiées, sinon l'enregistrement échoue sur le site.
- Fichiers : src/components/MachinePassport.js, src/styles.css.

## V403 — Passeport : les clics marchent de nouveau

Demandé : « la page bug toujours, aucun clic ne marche » (passeport, en bêta).

- Cause (constatée sur la bêta, `elementFromPoint`) : `a11yFallback` élargit la zone de clic des petits boutons (`data-hit` + `::after` en position absolue). Les boutons du fil des phases du passeport sont en `all: unset` : la position en ligne (`unset`) l'emporte sur `[data-hit] { position: relative }`, la pseudo-zone se calait sur un parent lointain et le dernier bouton (« SAV ») recouvrait toute la fiche.
- Correction : src/a11yFallback.js — pas de zone élargie sur un bouton dont le style en ligne donne une position autre que relative / absolute / fixed / sticky (test v403 dans src/a11yFallback.test.js). Seuls les 7 boutons des phases du passeport étaient touchés sur la bêta.
- Fichiers : src/a11yFallback.js, src/a11yFallback.test.js.

## V404 — Passeport complet, fiche de lancement de fab, réglages du passeport

Maquette `maquettes-design/v407-passeport-complet.html` validée (« Go, code-la ») ; demandé ensuite : « gardons au max l'effet passeport : au défilement, la page ne fait que défiler vers le bas ».

- `src/launchFab.js` (testé) : catalogue des composants (`DEFAULT_COMPONENTS`, `componentsOf`, sortes « choix » / « achat » / « option » avec « Non requis »), choix électriques (`ELEC_DEFAULT`, `elecListsOf`), dimensions par gamme (`dimsOf`), fiche `launch[PJ]` (`setLaunch`, `plugsOf` / `plugCount` sur 8 trous, `signLaunch` / `launchState` : 4 rôles, lancée quand tous ont signé), `offRef` (écart à la référence = avertissement seulement), `piecesArrived` (part des lignes livrées dans Achats / Appro, « Prêt à lancer » dès 90 %), `achatOfComp`, `phaseOfEtat`, `launchHtml` (PDF, valeurs échappées).
- `src/components/PassportFull.js` : passeport complet sur une page verticale (fil des phases collé à gauche, suit la lecture, emmène au clic ; « À traiter » en tête : commandes en retard ou à commander, tests en échec, tickets, RAI bloquant) ; valeurs modifiables sur place (choix à toucher, Entrée / Échap) ; fiche de lancement de fab repliable dans la phase Fabrication ; RAI, photos et historique dans le même défilement.
- `src/components/PassportSettings.js` : Réglages du passeport (composants en cartes + volet, référence turbine, dimensions et poids, choix électriques, import du tableau de configuration).
- MachinePassport.js : `MachinesHub` (Passeport · S/N et états · Réglages du passeport ; ancien `enogia_mach_sub` = `std` relu), liste des machines (point rouge = achat en retard, phase d'après l'état) ; ancien passeport ligne à ligne retiré.
- Droits : la fiche de lancement de fab et les valeurs du passeport sont remplies par le CdP du PJ (chef de projet ou chef ORC) et les admins ; les signatures par tout compte. **Règle Firestore** : champ `launch` du document `machines` écrit par tout compte ENOGIA (avec `rai` et `photos`) — **à republier par Gabriel**.
- Données : `planning/machines.launch`, `.components`, `.dims`, `.elecLists` (les dimensions et choix électriques sont à remplir une fois dans les Réglages du passeport).
- Fichiers : src/launchFab.js, src/launchFab.test.js, src/components/PassportFull.js, src/components/PassportSettings.js, src/components/MachinePassport.js, src/components/ManagerPanel.js, src/useAppData.js, src/demo/demoPages.js, src/styles.css, firestore.rules.

## V405 — SAV / MES › Compétences

Demandé : « je souhaite que tu rajoutes ces compétences SAV dans l'onglet SAV / MES » (page `competences-sav.html` fournie, faite comme artefact Claude).

- `public/competences-sav.html` : la page reprise telle quelle (doctype et encodage ajoutés) + un petit pont : `window.claude.use("db" | "user")` est fourni par la page parente.
- `src/savSkills.js` (testé) : `makeSkillsBridge` traduit les chemins de la page (`people/…`, `assess/…`, `objectives/…`, `snapshots/…`, `categories/…`, `view/<adresse>`, `selfeval/<adresse>`) vers trois sortes de documents Firestore — `planning/savSkills` (équipe, évaluations, objectifs, trimestres figés), `planning/savSkillsCat` (référentiel), `planning/savSkillsMe_<adresse>` (fiche visible par la personne + son auto-évaluation) ; `memoryBackend` pour la galerie et les tests ; compte = adresse ENOGIA, recherche d'un compte dans les profils.
- `src/components/SavSkills.js` : le cadre (clair / sombre transmis à la page), chargé à la demande ; SavPage : sous-page « Compétences » (`competences`) ; App : visible par l'équipe SAV (Modifier / Admin sur SAV) et le propriétaire ; gestion de toute l'équipe = Admin sur SAV ou propriétaire.
- **Données reprises** : rien n'est importé de l'artefact d'origine (sa base reste sur claude.ai) : équipe et référentiel à ressaisir, ou à importer plus tard.
- **Règles Firestore** (à republier par Gabriel) : `savSkills` et toutes les fiches `savSkillsMe_*` exclues de la lecture générale ; lecture / écriture par le propriétaire ou Admin sur SAV ; chacun lit `savSkillsMe_<son adresse>` et n'y écrit que `selfeval`. Avant l'activation des nouveaux accès, seul le propriétaire gère l'équipe.
- Fichiers : public/competences-sav.html, src/savSkills.js, src/savSkills.test.js, src/components/SavSkills.js, src/components/SavPage.js, src/App.js, src/demo/demoPages.js, firestore.rules.

## V406 — Passeport cliquable, Compétences SAV au format du site

Demandé : « le passeport a le même bug que tout à l'heure (rien ne fonctionne) et le système de compétences doit reprendre le même format que le site ».

- **Cause constatée sur la bêta** (`elementFromPoint`) : les boutons « Retirer » des pastilles (`.pp2-tags span button`, 22 px) recevaient la zone de clic élargie de `a11yFallback` (`data-hit` + `::after` absolu) alors que leur classe CSS (`all: unset`) annulait `position: relative` : la zone se calait sur un parent lointain et couvrait la page. La V403 ne regardait que le style en ligne.
- `src/a11yFallback.js` : pas de zone élargie si la **position calculée** du bouton reste `static` (classe CSS comprise) ; sonde `hitRuleOn` (la règle `[data-hit]` de styles.css est-elle chargée ?) pour que le contrôle ne joue pas dans les tests. styles.css : `position: relative` sur `.pp2-lhead`, `.pp2-x`, `.pp2-link`, `.pp2-tags span button`.
- Compétences SAV : `public/competences-sav.html` — polices du site (Cabinet Grotesk, Satoshi, JetBrains Mono via Fontshare / Google Fonts à la place de Barlow / IBM Plex), bloc `#cockpit-format` (casse normale, tailles 13–22 px, rayons 4 / 8 / 12, onglet actif et bouton principal en encre) ; `SavSkills.js` pose les couleurs du thème du site (`T.surface`, `T.card`, `T.ink900`, `T.accentInk`…) sur `<html>` du cadre, en clair et en sombre.
- Fichiers : src/a11yFallback.js, src/styles.css, public/competences-sav.html, src/components/SavSkills.js.

## V407 — Sous-pages d'Achats / Appro et de SAV / MES dans le menu

Demandé : « mettre bien les sous-pages dans le panel à gauche pour les achats et pour les SAV / MES (rajouter compétences) ».

- App.js : entrée **Achats / Appro** avec ses sous-pages (Projets, Synthèse Appro, PO, Fournisseurs, Articles, Nomenclatures, Configuration, Réglages — Réglages pour ceux qui modifient la page ou le propriétaire), état `achTab` (même clé `enogia_achats_tab` que la page), sous-page dans l'adresse (`&s=`) ; **SAV / MES** : sous-page Compétences ajoutée au menu.
- Achats.js (page du kit) : props facultatives `tab` / `onTab` (onglet piloté par le menu ; sans elles, la page garde son propre onglet). Consignes du kit mises à jour, **kit achats régénéré** (`kit-achats/`, à renvoyer au responsable achats).
- Fichiers : src/App.js, src/components/Achats.js, scripts/achats-consignes.md.

## V408 — Passeport machine en livre

Maquette `maquettes-design/v410-passeport-pages.html` validée (« Go, code-la » ; « c'est ça que je voulais : le défilement de gauche à droite »).

- `src/components/PassportBook.js` : couverture (identité, phase, départ, pièces arrivées, à traiter avec liens vers la page) puis une page par phase (Arrivée, Design, Appro / Achats, Fiche de lancement de fab, Fabrication et turbine, Tests, RAI, Départ, MES et SAV, Historique). **Tourner les pages** : position continue en pages, la page qui part pivote sur sa reliure (`rotateY`), la suivante arrive de droite ; glisser au doigt / à la souris (suivi 1:1 au-delà de 8 px horizontaux, le défilement vertical d'une page reste libre, élan projeté, une page par geste, résistance aux deux bouts, ressort amorti sans rebond), pavé tactile (deltaX), ‹ ›, ← →, puces ; pages cachées `inert` ; « réduire les animations » = changement net.
- Lignes groupées (`Row`) et **feuille par le bas** (`Sheet`, `aria-modal`, tirée vers le bas pour fermer) pour les valeurs du CdP (design, électrique, roue, injecteur, composants, version software).
- **Feuillets** (`Insert`) : fiche de lancement de fab par rubrique (`LaunchSheet only=…`, PassportFull.js) et RAI (`RaiView` + `PhotosView`). **RAI pré-rempli** : `raiPrefill` (launchFab.js) — référence · n° de PO d'Achats (par le scope des lignes du passeport), choix du CdP dans la fiche de lancement de fab, roue / injecteur ; puis Turbines, tests, SAV ; ce qui est saisi à la main l'emporte.
- MachinePassport.js : la vue Passeport affiche `PassportBook`. styles.css : bloc `.pb-*` (tous les boutons `all: unset` gardent `position: relative`).
- Fichiers : src/components/PassportBook.js, src/components/PassportFull.js, src/components/MachinePassport.js, src/launchFab.js, src/styles.css.

## V409 — Passeport en livre : flèches à portée, pages pleines

Retour bêta : « les flèches en haut sont trop loin, l'info au centre est perdue dans le vide ».

- PassportBook.js : flèches ‹ › et « n / N » groupées à côté du n° de PJ (`.pb-navg`), « Dossier machine (PDF) » en bouton secondaire à droite ; grandes flèches au bord de la page (`.pb-edge`, 64 px, au-delà de 1 000 px de large) ; page Fiche de lancement de fab = 8 cartes de rubrique (avancement + valeur clé ; un appui ouvre la rubrique) ; page RAI = cartes des sections (avancement).
- styles.css : contenu des pages jusqu'à 1 120 px, listes groupées sur deux colonnes (`minmax(380px, 1fr)`, une colonne sous 1 000 px).
- MachinePassport.js : le passeport ne déborde plus de sa colonne (bouton Dossier coupé à droite).
- Fichiers : src/components/PassportBook.js, src/components/MachinePassport.js, src/styles.css.

## V410 — Passeport premium, documents en pop-up, Machines ORC sans chargement

Demandé : « encore trop vide sur les côtés, retravailler le positionnement pour faire moins vide et plus premium ; quand j'ouvre un doc comme la fiche de lancement de fab, ça doit m'ouvrir sur la première page et je dois voir que c'est un pop-up ; quand j'arrive sur Machines ORC, je dois arriver en haut de la page sans chargement ».

- PassportBook.js : pages en deux colonnes — à gauche (`.pb-aside`, collée) grand n° de page, titre, état, avancement de la page (`STAT` : informations connues, points renseignés, lignes livrées, rubriques complètes, turbine et composants, étapes des tests, contrôles du RAI) ; à droite le contenu ; couverture en grand (titre jusqu'à 96 px, 4 chiffres). `Insert` = **pop-up** rendu dans `<body>` (fond voilé, fenêtre centrée 1 180 × 880 px, rayon 20, ×, Échap, clic à côté), rubriques numérotées « 1 / 8 », rubrique précédente / suivante et « Terminer » en bas ; « Ouvrir la fiche de lancement de fab » ouvre toujours la rubrique 1.
- useAppData.js : `useMachines` garde la dernière lecture (`MACH_CACHE`) — App lit déjà le document au démarrage, Machines ORC s'affiche sans « Chargement du passeport ».
- App.js : retour en haut de la page à chaque changement de page ou de sous-page du Manager ; Manager préchargé avec les autres pages lourdes.
- styles.css : `.pb-pin` en grille 290 px + contenu, listes sur deux colonnes dès 300 px, styles du pop-up (`.pb-pop*`, police du site transmise par `--pp-font`).
- Fichiers : src/components/PassportBook.js, src/useAppData.js, src/App.js, src/styles.css.

## V411 — Compétences SAV : l'enregistrement fonctionne

Signalé : « Enregistrement impossible : Function updateDoc() called with invalid data. Unsupported field value: a custom Object object (found in field people.p-… in document planning/savSkills) ».

- Cause : la page Compétences tourne dans un cadre (`public/competences-sav.html`) ; ses objets viennent d'une autre fenêtre JavaScript, leur prototype n'est pas `Object.prototype` de la page du Cockpit, et Firestore les refuse.
- `src/savSkills.js` : `plain` (recopie par JSON) avant chaque écriture du pont (`doc(…).set`) ; test v411 (`savSkills.test.js`).
- Fichiers : src/savSkills.js, src/savSkills.test.js.

## V412 — Compétences SAV : une vraie page du Cockpit

Demandé : « je veux que ça fonctionne comme les autres cadres et pages du Cockpit ».

- `src/savSkillsModel.js` (testé) : calculs repris de la page d'origine (niveau d'une catégorie d'après les compétences du manager, trimestres, objectifs par pas de 0,5, pré-remplissage depuis un score importé, trimestre figé, fiche miroir de la personne, écarts auto / manager).
- `src/useSavSkills.js` : lecture temps réel des mêmes documents que la V405 (`planning/savSkills`, `savSkillsCat`, `savSkillsMe_<adresse>`), écritures champ par champ (`updateDoc` + `FieldPath`, valeurs recopiées par JSON), base en mémoire pour la galerie.
- `src/components/SavSkillsPage.js` : vues Équipe · Fiche · Référentiel (`Segmented`, `btn`, `Pill`, `tableTh` / `tableTd`, `askConfirm`, `notify`), radars et courbes en SVG, pastilles 44 × 36 px avec `aria-label` ; fiche de la personne recalculée et réécrite seulement si elle change ; vue mémorisée `enogia_skills_view`.
- Retirés : `public/competences-sav.html`, `src/components/SavSkills.js`, `src/savSkills.js` (+ test). Règles Firestore inchangées (V405, toujours à publier).
- Fichiers : src/savSkillsModel.js (+ test), src/useSavSkills.js, src/components/SavSkillsPage.js, src/components/SavPage.js, src/styles.css.

## V413 — Suppressions par les admins, transports ClickUp, machines d'avant l'ordo

Demandé : « donner la possibilité aux admins de supprimer des éléments dans leurs pages (demandes des CdP pour intervention, création d'un PO dans les achats) » ; « intégrer dans les home pages l'avancement des demandes de transport ClickUp, et cliquer pour aller sur ClickUp » ; « des machines sont sorties avant l'ordo : les mettre dans le passeport sans infos d'ordo ni de tests, d'après les machines du SAV ».

- **SAV / MES** (`SavPage.js`) : admins de la page (`level` a) — corbeille sur chaque demande des chefs de projet (`onDelete`, `askConfirm`, `demApi.del`), « Supprimer du parc » dans la fiche du parc (`api.del("parc")`). Tickets et interventions l'étaient déjà.
- **Achats / Appro** (`Achats.js`) : admins de la page (`regulOk`) — `FormDialog delOk` (suppression même en lecture seule) ; ligne de PO Odoo supprimée et ajoutée à `params.poIgnores[id]` ; fiche machine verrouillée ou avec des PO attribués, ligne avec sous-lignes commandées. `functions/convert.js` : `plan` ignore `params.poIgnores` (test v413).
- **ClickUp** : `functions/clickup.js` (testé : `buildTransports`, `pjOf` ; liste SCCM › Logistique `38157935` ; demandes ouvertes + closes depuis 60 jours ; ni e-mail, ni téléphone, ni prix recopiés) et fonction `clickupTransports` (toutes les 15 min) → `planning/transports` et `planning/beta_transports` ; secret `CLICKUP_TOKEN`. Site : `src/transports.js` (testé : `transportList`, `stepOf`), `useTransports` (useAppData.js, `TRANSPORTS_DOC_REF`), cadran `transports` de `RoleHome` (chef de projet, direction, autres par défaut ; thème « Logistique — ClickUp »), liens `target=_blank`. Lecture ouverte à tout compte ENOGIA (règle générale), écriture par le serveur seul.
- **Passeport** : `src/legacyMachines.js` (testé : `legacyRows`) — machines de `planning/sav.parc` absentes du planning ; `MachinePassport.js` choix « Avant l'ordo » ; `PassportBook.js` `LEGACY_PAGES` (couverture, identité depuis le parc, design, turbine et composants, MES et SAV, historique).
- **À faire par Gabriel** : créer un jeton personnel ClickUp (Paramètres › Apps › API Token) puis `firebase functions:secrets:set CLICKUP_TOKEN` et `firebase deploy --only functions` (déploie aussi le filtre `poIgnores` de la synchro Odoo).
- Fichiers : src/components/SavPage.js, src/components/Achats.js, functions/convert.js, functions/clickup.js, functions/index.js, functions/package.json, functions/test/*, src/transports.js (+ test), src/useAppData.js, src/appDocs.js, src/components/RoleHome.js, src/components/HomeView.js, src/App.js, src/legacyMachines.js (+ test), src/components/MachinePassport.js, src/components/PassportBook.js, src/demo/demoPages.js.

## V414 — Demandes de transport en suivi colis (ClickUp LOGISTIQUE V2)

Demandé : lien de la liste « https://app.clickup.com/2618431/v/li/901524181433 », maquette avant déploiement (`maquettes-design/v414-transports-clickup.html`), choix « C, parcel tracking ».

- `functions/clickup.js` : liste SCCM › LOGISTIQUE V2 (`901524181433`), champs Projet(s) / Stock, Type de demande (Urgent), dates d'enlèvement et de livraison souhaitées / prévues / réelles, Transporteur, Nombre de colis, Demandeur ; trajet lu dans le nom (`routeOf` : « PJ | origine > destination | N colis ») ; terminé = colis livré ou clôture doc frn (`isDone`) ; jamais d'adresse, de contact, de valeur, de prix ni de détail douanier (test v414).
- `src/transports.js` : `TRACK`, `trackOf` (point 0–4, `bad` = infos demandées), `whenOf`, `pickupOf` / `deliveryOf`, tri : infos demandées, urgent, date d'enlèvement (test v414).
- `RoleHome.js` : `TrackSteps`, `TransportTrack`, `TransportCounts` (niveau du fichier) ; cadran `transports` tailles m / xl / l / s.
- **À faire par Gabriel** : jeton ClickUp (`firebase functions:secrets:set CLICKUP_TOKEN`), puis `firebase deploy --only functions` (Cloud Scheduler à accepter au premier déploiement).
- Fichiers : functions/clickup.js, functions/index.js, functions/test/clickup.test.js, src/transports.js (+ test), src/components/RoleHome.js, src/demo/demoPages.js.

## V415 — Passeport : choix rangés par grandeur, plus de référence turbine par gamme

Demandé : « classer par grandeur ou par alphabet les éléments » (capture : Tension 400 V, 415 V, 480 V, 690 V, 440 V) ; « il n'y a pas de standard par gamme de machine pour les turbines ».

- `src/launchFab.js` : `sortOpts` (tri naturel `localeCompare` numérique, doublons retirés) ; `elecListsOf` renvoie les listes triées.
- `PassportSettings.js` : `Tags` range à l'ajout et à l'affichage ; résumé et suggestions des composants triés ; section « Turbine : référence par gamme » et `setStd` retirés.
- `PassportBook.js` (volet de choix), `PassportFull.js` (`Choice` de la fiche de lancement de fab) : choix triés.
- `src/passport.js` : `TURB_STD_OFF` (éléments Turbines + turbine) — `stdOf` ne renvoie plus de référence turbine : plus d'avertissement « ≠ référence » sur roue / injecteur / bouchages, ni de « prévu » tiré d'un standard (données `standards` existantes gardées, non lues). Test v415 (launchFab.test.js).
- Fichiers : src/launchFab.js, src/passport.js, src/components/PassportSettings.js, src/components/PassportBook.js, src/components/PassportFull.js, src/launchFab.test.js.

## V416 — Demandes de transport : camion, avion ou bateau, infos d'envoi et détail au clic

Maquette `maquettes-design/v416-transports-plus.html` (« Go, code it »).

- `functions/clickup.js` : `modeOf` (liste « Mode de transport » si elle existe dans ClickUp, sinon déduit du nom, de la description et du commentaire : maritime / navire / conteneur / port / booking → bateau ; avion / aérien → avion ; sinon camion, `modeEst`) — le texte n'est pas recopié ; champs Export hors EU, Incoterm, Conditionnement, Poids total, Matière dangereuse, Code UN (`un`, libellé court). Test v416.
- `src/transports.js` : `MODE_LABEL`, `vehicleOf`, `gapOf` (dépassé de N j, +N j / −N j sur le souhaité), `metaOf`, `weightTxt`, `summaryOf`. Test v416.
- Icônes `truck`, `plane`, `boat` (Phosphor Truck, AirplaneTilt, Boat ; `node scripts/gen-icons.js`).
- `RoleHome.js` : `TrackSteps` (véhicule, pointillé vers « Livré » en route), `TransportTrack` (ligne d'infos, étiquettes, détail repliable, « Ouvrir dans ClickUp », fiche du PJ), `TransportSummary` ; styles.css `.enogia-veh-go` (300 ms, coupé si réduire les animations).
- **À faire** : ajouter une liste « Mode de transport » (Route / Aérien / Maritime / Express) au formulaire ClickUp LOGISTIQUE V2 pour un mode exact ; redéployer les fonctions (`firebase deploy --only functions`).
- Fichiers : functions/clickup.js, functions/test/clickup.test.js, scripts/gen-icons.js, src/iconPaths.js, src/transports.js (+ test), src/components/RoleHome.js, src/styles.css, src/demo/demoPages.js.

## V417 — Accueil chaque matin, « Ma vue », transports des PJ suivis, chiffres SAV allégés

Demandé : « quand les gens se connectent chaque jour, ça doit ouvrir sur la homepage (changer le nom) et la sortir des Opérations » ; « créer une vue uniquement pour moi » ; « widget transport : uniquement les PJ de l'ordo ou du parc SAV » ; « ne mettre les chiffres que sur Tickets et Interventions ».

- `App.js` : vue de départ — première ouverture du jour (`enogia_open_day`, date locale) = accueil, sauf lien vers une fiche (`&pj=`) ; libellé « Accueil » (VIEWS, menu, palette Ctrl K) ; groupe sans titre en tête de `NAV_TREE` (`g: ""` : pas de bouton de rubrique, jamais replié) ; `access.js` : page `home` = « Accueil ».
- **« Ma vue »** : poste `moi` (propriétaire seul, jamais dans `ROLES`) — `HomeView` : `autoRole` du propriétaire = `moi`, puce « Ma vue » en tête de « Accueil de : » et dans la gestion des accueils ; `HOME_DEFAULTS.moi` (chiffres, transports, alertes, RAI, Cash in, départs du trimestre, à l'heure, tests, turbines, charge, mentions, départs) ; disposition `planning/profiles.homeLayouts.moi` (« Modifier l'accueil »).
- Transports : `HomeView` filtre `transports.items` sur les PJ du planning et de `planning/sav.parc` (`parcPjs`, App).
- `SavPage.js` : grille des chiffres seulement si `sub` = tickets ou inters.
- Galerie : accueils du propriétaire sur `homeLayouts.moi`.
- Fichiers : src/App.js, src/access.js, src/components/HomeView.js, src/components/RoleHome.js, src/components/SavPage.js, src/demo/demoPages.js.

## V418 — Accueil plus vivant : fil « En direct », la journée, visages et tuiles colorées

Maquette `maquettes-design/v419-accueil-vivant.html`, pistes A + C (« A + C »).

- `src/liveFeed.js` (testé) : `buildFeed` — statuts de tests (`plans[PJ].stBy`, libellés du catalogue), affectations de testeurs, commentaires (hors privés), publications du planning (`changeLog`, plus gros décalage de départ), demandes de transport (`updatedAt`) ; 7 derniers jours ; `whenTxt` (« 10:42 », « hier 16:05 », « 17 nov »). Rien n'est écrit.
- `RoleHome.js` : cadrans `direct` (« En direct », `LiveFeed` : un événement arrivé pendant qu'on regarde s'éclaire 300 ms, `.enogia-feed-new`), `journee` (« La journée » : 3 jours ouvrés), `equipe` (« Au banc et cette semaine », `Face` = initiales en couleur), `surveiller` (« À surveiller ») ; `Ring` (anneau) sur « Prochain départ » ; trois compteurs dans « Aujourd'hui » ; chef de projet : fil limité à ses PJ. Par défaut en tête de « Ma vue », de la direction et du chef de projet ; thème « En direct — la journée » dans la galerie de widgets.
- `HomeView.js` : `cardS` = teinte pâle de l'étape (`color-mix` 7 % dans le fond de carte, liseré gardé) ; passe `comments` et `changeLog` (App).
- `functions/clickup.js` : `updatedAt` (heure exacte de la dernière mise à jour) — fonctions à redéployer.
- Fichiers : src/liveFeed.js (+ test), src/components/RoleHome.js, src/components/HomeView.js, src/App.js, src/styles.css, functions/clickup.js.

## V419 — Achats / Appro : délai de commande et délai de transport séparés dans le Gantt

Demandé (responsable achats) : « dans la vue Gantt, distinguer le LT transport et le LT commande pour les PO concernées — la PO finie le 29/01, puis 5 jours ouvrés de transport ; voir le délai de commande et le délai de transport ; garder le vert et le rouge ».

- `Achats.js` `renderGantt` : `four` = fin de la PO chez le fournisseur (`lineState().prevueFour`, date Odoo / saisie) ; si commande, fin de PO et livraison prévue sont connues : barre pleine `cde → four` (« Commande ») puis barre hachurée `four → liv` (« Transport », `ltT` jours ouvrés), même couleur (vert / rouge / gris si livrée) ; étiquette sous la jonction « PO jj/mm · +N j transport » ; ligne de 54 px ; légende mise à jour. Sans fin de PO : barre unique comme avant. Partie théorique inchangée.
- Galerie « Achats / Appro » : fiche PJ902 avec un fournisseur à 5 j ouvrés de transport, une PO à temps et une en retard.
- Fichiers : src/components/Achats.js, src/demo/demoPages.js. **Kit achats à régénérer** (`npm run kit:achats`) avant le prochain échange avec le responsable achats.

## V420 — Retour en haut de la première sous-page, Cash par PJ et par mois, paiements mensuels, planificateur allégé et buffers

- **Navigation** (App.js) : l'entrée principale du menu ouvre la première sous-page (Planning = Liste ; Tests, Turbines, Achats, SAV, Finance = première sous-page) et tout clic du menu remonte en haut (`window.scrollTo`).
- **Cash in** (public/cashin.html, `CASHIN_PAGE_VERSION` 420) : matrice « Cash par PJ et par mois » — case `l` (rouge) si un jalon non reçu est en retard ; nom du projet (`labels`) dans le survol, le titre et le tableau des fenêtres (`popTable`, `.pjn`) ; colonne **Mensualités** (`r.mens`, `parts`, `addMonths`) : montant ÷ mens chaque mois à partir de l'encaissement prévu dans `monthly()` et `matrixItems()` ; pas d'alerte « encaissement dépassé » pour un jalon mensuel (suivi par la finance). La fiche du lundi compte encore le jalon en une fois.
- **PJ457** : jalon 4 = montant total du loyer (24 × 11 200 € = 268 800 €), encaissement prévu = premier mois après la MES, Mensualités = 24 ; jalon 5 à la date de fin des 2 ans — à saisir dans le Cash in.
- **Planificateur** (PlannerGantt.js) : ressource retirée (menu « Phase » seul pour une tâche ajoutée), ligne « ＋ tâche » de 16 px (`ADD_H`).
- **Packing** (GanttView.js, CalendarView.js) : segment Packaging jusqu'à `finProd`, puis « Attente du départ » hachurée jusqu'au départ.
- **Buffers** (engine.js, Planner.js, PlannerGantt.js) : `steps[k].buf` (production, tests) réglé par gamme dans Modèles par gamme (tous les PJ de la gamme), `plan.bufOn` (« Buffers pris en compte », Affichage) — pris en compte : durée + buffer, la charge atelier ne compte pas les jours de buffer (`workedDays`, `workEnd`) ; sinon hachuré en pointillé après la tâche. Test v420 (engine.test.js).
- Fichiers : src/App.js, public/cashin.html, src/cashinData.js, src/planner/PlannerGantt.js, src/planner/Planner.js, src/planner/engine.js (+ test), src/components/GanttView.js, src/components/CalendarView.js.

## V421 — Cash in : statut « payé » forcé (projets EPC)

Demandé : « dans le Cash in, pouvoir forcer le statut sur les projets EPC pour dire si ça a été payé, sans prendre en compte le montant ou la date ; le but est que le jalon ne remonte plus dans le widget Livrable produit ».

- `public/cashin.html` (`CASHIN_PAGE_VERSION` 421) : `r.payeForce` — case « payé » dans la cellule Statut (aussi sur les jalons EPC), pastille « Payé (forcé) » ; `status()` = paid ; exclu de `kpis`, `monthKeys`, `monthly` (mensualités), `matrixItems`.
- `src/cashinLink.js` `statusOf` (paid forcé), `src/cashinModel.js` (`toCollect`, `plannedUntil`, `punctual`, `monthKeys`, `matrixItems`), `src/cashWeekly.js` (`live`) : jalons forcés exclus ; `node scripts/sync-functions.js` (copie functions/shared) — **fonctions à redéployer** pour la fiche du lundi.
- `src/cashinData.js` `produitItems` : jalons forcés exclus — la copie `planning/cashinProduit` est republiée au prochain enregistrement du Cash in.
- Tests v421 (cashinData.test.js, cashinCollect.test.js).
- Fichiers : public/cashin.html, src/cashinData.js, src/cashinLink.js, src/cashinModel.js, src/cashWeekly.js, functions/shared/*.

## V422 — SAV / MES : non dispo et congés, règle des équipes, réservations fermées à T0 + X semaines

Demandé : « dans le calendrier Disponibilités, le responsable SAV / MES choisit des jours de non dispo et / ou de congés (enlever le jour off) ; non dispo = un jour travaillé mais pas sur une intervention » ; « 4 gars, 2 équipes de 2 : les 2 équipes prises = pas réservable ; 3 sur 4 en intervention = sous réserve d'acceptation ; au moins 1 équipe ou 3 gars dispo = réservable » ; « bloquer à T0 + X semaines la réservation des CdP ».

- `src/savModel.js` (testé) : `DISPO_KINDS` nondispo / conge (ancien « off » lu comme non dispo), `weekOff` n'est plus lu ; `slotDays(…, team)` : une intervention sans personne et une demande en attente prennent une équipe ; état `free` (≥ une équipe libre), `some` (moins d'une équipe : sous réserve), `full` (personne) ; `SAV_TEAM` 2, `resaOf(doc)` = `planning/sav.resa = { lockWeeks, team }`, `lockUntil`.
- `SavPage.js` : Disponibilités — boutons « Off chaque semaine » retirés, clic sur un jour = non dispo → congés → disponible, période « Non dispo ou congés » ; panneau **Réservation par les chefs de projet** (`ResaPanel` : semaines fermées, taille d'équipe) ; Planning, vue chef de projet : jours fermés hachurés gris non cliquables (« Réservation fermée · à partir du … »), légende de la règle des équipes.
- **Kit Production turbines** régénéré pour Jérémie (`npm run kit:jeremie`, dossier kit-jeremie/).
- Fichiers : src/savModel.js (+ test), src/components/SavPage.js, src/demo/demoPages.js.

## V423 — Avancement global ORC pondéré, export Excel pour le DAF, retour vers le passé dans les calendriers

Demandé : « dans tous les calendriers / Gantt / plannings, pouvoir retourner vers le passé en défilement » ; « pour l'avancement global (ORC) voici les règles (KOM 5 %, Design 20 %, Achats et approvisionnements 20 %, Fabrication et assemblage atelier 25 %, FAT 10 %, Livraison et expédition 15 %, MES 5 %) + un export Excel avec le PJ, son nom et l'avancement global, pour le DAF ».

- `src/orcAdvance.js` (testé) : `ADV_PHASES`, `orcAdvance(r, meta, { testsPct, achatsPct, mesDone })` — KOM = T0 du contrat ou machine commandée ; Design = terminé dès « Fabrication fournisseurs », avant = composants dont le design est coché ; Achats = terminé dès le montage, avant = lignes livrées d'Achats / Appro (`piecesArrived`), sinon composants réceptionnés ; Fabrication = terminée dès les tests, montage méca / élec = temps écoulé entre le début de production et le début des tests ; FAT = terminée dès le packaging, pendant les tests = avancement de la fiche de tests ; Livraison = packaging 50 %, expédiée 100 % ; MES = date de MES du parc SAV passée ou ticket de MES clos (`mesDoneOf`).
- `App.js` : `advance` (une fois pour toutes les machines) partagé par `AdvanceCtx` (`src/advanceCtx.js`) ; fiche projet : tuile « Avancement global » calculée (plus de saisie `avGlobal`), barre des 7 phases, export ; Finance (`CashInTab`) : bouton « Avancement des projets (Excel) » → `exportAdvanceXlsx` (ExcelJS à la demande, `loadExcel`).
- **Passé** : Calendrier Jour / Semaine (`PAST_W` 26 semaines, `PAST_D` 120 jours, ouverture calée sur J-7), Gantt (depuis le 1er janvier de l'an dernier), Planificateur (6 mois), planning des bancs (26 semaines), planning SAV (26 semaines), disponibilités SAV (8 semaines).
- Fichiers : src/orcAdvance.js (+ test), src/advanceCtx.js, src/exportExcel.js, src/App.js, src/components/ManagerFiche.js, src/components/CashInTab.js, src/components/CalendarView.js, src/components/GanttView.js, src/planner/PlannerGantt.js, src/components/TestsTab.js, src/components/SavPage.js.

## V424 — SAV / MES : demandes sur tous les PJ, refus automatique sans ressource, ma demande en jaune

Demandé : « quand un CdP demande une intervention, tous les PJ doivent être disponibles (même les anciens du parc SAV) ; si le PJ n'existe pas, la demande est validée ou non par le responsable SAV » ; « une demande de 5 jours dont les 2 derniers sont complets ne peut pas être validée : refus automatique en expliquant qu'il n'y a pas de ressource » ; « la demande du CdP apparaît en jaune hachuré dans le calendrier ».

- `src/savModel.js` (testé) : `demandeCheck` — jours ouvrés demandés, `full` (personne de libre), `lock` (avant T0 + N semaines), `some` (moins d'une équipe).
- `SavPage.js` : `DemandeDialog` — `PjInput` (liste ordo + parc, mes PJ en tête, nouveau n° possible → `newPj: true`, pastille « nouveau PJ » côté responsable SAV) ; chef de projet (`strict`) : bouton désactivé et message rouge si un jour est complet ou fermé, avertissement jaune si un jour est sous réserve ; équipe SAV : simple avertissement ; vue chef de projet : mes demandes en attente en barre jaune hachurée (« Ma demande · PJ… »), légende.
- Fichiers : src/savModel.js (+ test), src/components/SavPage.js.

## V425 — SAV / MES : une personne ne peut plus être sur 2 interventions en même temps

Demandé : « mettre en rouge quand 2 interventions se superposent avec la même ressource ; ça doit être impossible de mettre la même ressource sur 2 interventions en même temps ».

- `src/savModel.js` (testé) : `techClashes(inters, id, i)` (responsable + appui déjà sur une autre intervention non annulée qui chevauche), `clashSet(inters)` (barres en conflit).
- `SavPage.js` : barres en conflit en rouge (`clash`, info-bulle « CONFLIT ») ; `InterDialog` : message rouge et bouton désactivé ; `saveInter` et `onMove` (glisser une barre) refusés avec un message (`notify`).
- Fichiers : src/savModel.js (+ test), src/components/SavPage.js.

## V426 — Export de l'avancement : un bouton sur l'accueil du DAF

Demandé : « l'export pour l'avancement doit être juste un bouton pour le DAF (à mettre sur sa home page) ».

- `RoleHome.js` : widget `avExport` « Avancement des projets (Excel) » (Petit / Moyen : nombre de machines, moyenne, bouton « Exporter (Excel) » → `exportAdvanceXlsx`, données `AdvanceCtx`), en tête de `HOME_DEFAULTS.daf`, thème « Finance — DAF » de la galerie de widgets.
- Retiré : bouton de la page Finance (`CashInTab`) et lien de la tuile « Avancement global » de la fiche projet.
- Galerie : accueil avec `AdvanceCtx` (données d'exemple).
- Fichiers : src/components/RoleHome.js, src/components/CashInTab.js, src/components/ManagerFiche.js, src/demo/demoPages.js.

## V427 — Cash in : mensualités retirées, loyer du PJ457 seulement

Demandé : « dans le Cash in, le système de mensualités casse tout : l'enlever, et le mettre uniquement pour le jalon 4 du PJ457 où on va recevoir 11 200 € par mois dès le mois après la MES et pendant 2 ans ».

- `public/cashin.html` (`CASHIN_PAGE_VERSION` 427) : colonne et saisie « Mensualités » retirées ; l'ancien champ `mens` est effacé à la lecture (`normalize`) ; `RENT = { pj: PJ457, n: 4, monthly: 11 200, months: 24 }`, `isRent(r)` = 4e jalon du PJ457 dans l'ordre du tableau ; `parts(r)` = 24 mensualités de 11 200 € à partir du mois qui suit « Enc. prévu » du jalon (date de MES) — Cash par mois, Cash par PJ et par mois (même sans montant saisi sur le jalon) ; pas d'alerte « encaissement dépassé » sur ce jalon ; mention « loyer » dans les fenêtres et le survol.
- Fichiers : public/cashin.html, src/cashinData.js.

## V428 — Cash in : plus de mensualités

Demandé : « enlève la mensualité du Cash in et des tableaux car c'est trop lourd ».

- `public/cashin.html` (`CASHIN_PAGE_VERSION` 428) : `RENT`, `isRent`, `parts` retirés ; `monthly()`, `matrixItems()`, alertes, fenêtres et survol reviennent à un jalon = un paiement. L'effacement de l'ancien champ `mens` à la lecture est gardé.
- Fichiers : public/cashin.html, src/cashinData.js.

## V429 — Compétences SAV : chacun ne voit que sa fiche

Demandé : « dans l'onglet Compétences, uniquement les personnes voient leur fiche (Arthur PRIGENT ne voit que la sienne), pareil sur la vue Équipe ; la personne modifie son auto-évaluation mais pas celle du manager, qu'elle peut voir ».

- `SavSkillsPage.js` : `canManage` (Admin sur SAV ou propriétaire) ; `linkedSelf` = compte relié à une fiche du référentiel (`people[].uid`) et pas propriétaire → vue personnelle (`stateOfView`, fiche miroir `savSkillsMe_<adresse>`) : Fiche seule, auto-évaluation modifiable, pastilles Manager en lecture ; seuls le propriétaire et un responsable non relié à une fiche ont Équipe / Fiche / Référentiel.
- À savoir : le responsable SAV ne doit pas être relié à une fiche du référentiel s'il doit voir toute l'équipe ; les fiches miroirs sont réécrites quand le responsable ouvre la page.
- Fichiers : src/components/SavSkillsPage.js.

## V430 — Pages rechargées seules après une mise à jour du site

Signalé : « La page SAV / MES a rencontré une erreur — Loading chunk 918 failed » (bêta).

Cause : la page était ouverte avant le déploiement ; le nouveau déploiement a supprimé l'ancien morceau de code (`918.….chunk.js`) qu'elle allait chercher.

- `src/chunkReload.js` (testé) : `isChunkError`, `reloadOnce` (un rechargement au plus par minute, clé `sessionStorage` `enogia_chunk_reload`), `lazyPage` (remplace `React.lazy` dans App.js, SavPage, DashboardSummary), `initChunkReload` (index.js : autres `import()` non rattrapés).
- `PageGuard` : recharge sur une erreur de chunk ; si le rechargement vient d'avoir lieu, message « Le site a été mis à jour » + « Recharger la page ».
- Fichiers : src/chunkReload.js, src/chunkReload.test.js, src/App.js, src/index.js, src/components/PageGuard.js, src/components/SavPage.js, src/components/DashboardSummary.js.

## V431 — Copie de la production vers la bêta : complète

Signalé : « des fois, quand je copie la production vers la bêta, il n'y a pas toutes les informations qui sont copiées ».

Cause : la copie suivait une liste écrite à la main (`BETA_DOCS`) où manquaient les documents ajoutés depuis — `plan` et `planHistory` (planificateur), `cashinShared`, `cashinProduit`, `savSkills`, `savSkillsCat`, `savSkillsMe_<adresse>`, `testsign_<PJ>` (signatures), `testbook_img_<clé>` (images du livret), `importIndex`, `initialBackup`. Et un seul document en échec arrêtait le message sans dire lequel.

- `src/betaCopy.js` (testé) : `betaCopyPlan(ids)` part de la liste réelle des documents de la collection `planning` — tout document de production est copié, un document de bêta sans équivalent en production est retiré ; jamais copiés : `knownUsers`, `backup_*`, `transports` (le serveur écrit déjà `beta_transports`), `cashinWeekly` (les destinataires recevraient les mails de la bêta). Repli si la liste ne peut pas être lue : `fallbackIds` (noms connus + signatures des PJ du planning).
- `BetaBanner` (AppChrome.js) : chaque document est copié à part ; message « N copiés, M en échec : noms ».
- Les photos des machines (Firebase Storage) ne sont pas copiées.
- Fichiers : src/betaCopy.js, src/betaCopy.test.js, src/components/AppChrome.js.

## V432 — Production turbines : annulation et rééquilibrage

Retour du kit de Jérémie (`ProdTurbines-kit (5).jsx`, parti de la page actuelle : import direct par `npm run import:jeremie`).

- `ProdTurbines.js` (1 149 → 1 183 lignes) : annulation — toutes les écritures passent par `A` (`recWrite`), 20 dernières opérations gardées en mémoire, bouton « Annuler : … » et Ctrl + Z hors champ et hors fenêtre (`undoLast`) ; arbre à l'étape `b3` : « Équilibrage non conforme » → retour à `bp` (`nbReequil`) ; turbine reconditionnée dont seul le contrôle d'équilibrage est NOK → arbre créé à `bp` (`reequil`) ; champ obligatoire selon une fonction (`f.req(r)`) ; n° de PO sur une pièce NC.
- Mêmes collections du document `planning/prodTurbines` : règles inchangées. Kit régénéré.
- Fichiers : src/components/ProdTurbines.js.

## V433 — Audit complet, lot 1

Audit `maquettes-design/v433-audit-complet.html` (924 états mesurés dans la galerie : toutes les pages et sous-pages, clair et sombre, ordinateur, tablette, téléphone). « Oui, lot 1 ».

- **A1** `SavPage.js` : `map.stop()` + `map.off()` avant `map.remove()` — la carte Leaflet était retirée pendant son zoom d'ouverture (`Cannot read properties of undefined (reading '_leaflet_pos')`).
- **B1** `PlanSwitch.js`, `BarHead` (SharedUI.js) : `minWidth: 0` / `maxWidth: 100%` sur les conteneurs — la piste d'onglets défile dans son cadre au lieu d'élargir la page (page de 715 px pour 390 dans SAV / MES).
- **C1** `AccessPage.js` : style `h3` en accesseur (règle V346) — titre « Menu de … » à 1,0:1 en sombre.
- **C2 / E4** `SavSkillsPage.js` : lettre des pastilles en `inkOn(fond)` (1,3:1 en sombre), libellés des radars à 12 px (10 px), sections en `h2` (saut h1 → h3).
- **C3** `TableView.js` : tiret des valeurs vides en `T.ink500` (1,1:1).
- **C4** `TestsTab.js` : jour « aujourd'hui » du planning des bancs en `inkOn` (2,1:1 en sombre).
- **F6** `Planner.js` : n° de PJ des barres des bancs d'essai en `inkOn(couleur)` (1,5:1 en clair).
- Galerie : pages Connexion, Cash in · tableau complet, Rapports (CODIR, PV de tests, checklist de debug, RAI, dossier machine) — `src/demo/demoExtra.js`.
- Mesuré après correction sur 163 états : 0 erreur JavaScript (8 par configuration avant), 0 texte sous le contraste, 6 états qui débordent au téléphone (91 avant ; restent SAV › KPI, Tests › Fréquences, passeport, Turbines › Stock du kit).
- Fichiers : src/components/SavPage.js, PlanSwitch.js, SharedUI.js, AccessPage.js, SavSkillsPage.js, TableView.js, TestsTab.js, src/planner/Planner.js.

## V434 — Audit, lots 2 et 3

Audit `maquettes-design/v433-audit-complet.html`. « Lots 2 et 3 ».

**Lot 2, Liste** (`TableView.js`, `styles.css`)
- **A2** : la mesure des colonnes est refaite quand les polices sont chargées (`fontsOk` dans `fitKey`) ; avant de masquer une colonne, la Liste passe en présentation resserrée (`squeezed` : marges de 10 px, dates de tests sur 2 lignes — celle des écrans de moins de 1 280 px). Mesuré dans la galerie : 5 colonnes masquées → 1 (Début prod) à 1 440 et 1 366 px, en clair comme en sombre.
- **D2** : « ＋ Client/NOBO » remplacé par un « ＋ » de 24 px (`.enogia-pres-add`), montré au survol ou au focus de la ligne, toujours visible au doigt.
- **D3** : `tStart` — l'année du début des tests n'est pas écrite quand début et fin sont la même année (« 30/11 → 04/12/26 »).

**Lot 3**
- **D1** `RoleHome.js` : `HOME_DEFAULTS.achats` et `.sav` ; widgets `poLate`, `poSoon` (document Achats), `savTickets`, `savInters`, `savAsk` (documents SAV), proposés seulement si la personne a accès à la page (`only`) ; `HomeView` reçoit `savDoc`, `savDem`, `achatsDoc` d'App (selon `canSav` / `canAchats`).
- **D5** `HomeView.js` : liste déroulante « Voir l'accueil de » à la place des 11 pastilles.
- **D6** `SharedUI.js` : `EmptyState inline` (une ligne), utilisé par les widgets de l'accueil.
- **D7** `ManagerFiche.js` : « non évalué » seulement dans l'en-tête de Statut global.
- **D8** `RowDetail.js` : tuiles de dates à 112 px mini (5 sur une ligne).
- **D9** `TurbinesHub.js` : marge de la turbine masquée quand elle répète le retard du besoin.
- **D10** `SavPage.js` : bouton « Étape suivante », nom de l'étape dessous.
- Non faits : D4 (titres de page, à vérifier sur le site), D11 (Gestion des accès repliée), D12 (libellé du Calendrier au bord).
- Le paquet de départ passe de 362 à 368 Ko compressés (`savModel` importé par l'accueil) : à reprendre dans le lot 5.
- Fichiers : src/components/TableView.js, RoleHome.js, HomeView.js, SharedUI.js, ManagerFiche.js, RowDetail.js, TurbinesHub.js, SavPage.js, src/App.js, src/profiles.js, src/styles.css, src/demo/demoPages.js.

## V435 — Audit, lot 5 : ménage

Audit `maquettes-design/v433-audit-complet.html`, section J. « Oui, lot 5 ».

- **Paquet de départ : 368 → 339 Ko compressés** (362 avant la V434). `PjDialog` (App) et `RowDialog` (Liste) chargés par `lazyPage` + `React.Suspense`, `InboxPage` (cloche) aussi ; tous deux préchargés 2 s après la connexion avec les autres pages. Petits modules : `src/pjDialogCtx.js` (contexte de la fiche, ré-exporté par RowDetail), `src/savFlow.js` (`TICKET_TYPES`, `typeOf`, `flowOf`, `isClosed`, ré-exportés par savModel), `READY_PCT` / `piecesArrived` déplacés dans `src/pjDossier.js` (ré-exportés par launchFab). La cible de 310 Ko n'est pas atteinte : il resterait à charger à la demande les calculs du Cash in de l'accueil (`cashWeekly`, `cashinModel`).
- **Fichiers supprimés** (plus aucun importeur, restes des imports retirés en V231) : `src/components/CompareFiles.js`, `ImportHistory.js`, `SavedViews.js`, `src/components/parsers.js` (doublon de `src/parsers.js`), `src/readPlanning.js`, `src/importBackups.js` et son test. 34 Ko de source.
- **CLAUDE.md : 199 → 31 Ko.** Les 198 notes de version antérieures à la V429 sont dans `HISTORIQUE.md`, mot pour mot ; CLAUDE.md garde les choix de design, une section « Règles en vigueur » (44 règles, chacune avec sa version) et les six dernières notes.
- **Outil d'audit gardé** : `npm run check:audit` (`scripts/audit/run.js`, `crawl.js`) rejoue les mesures sur la galerie (site lancé par `npm start`, Google Chrome) ; résultats dans `audit-out/` (ignoré par git) ; sort en erreur s'il reste une erreur JavaScript, un texte sous le contraste ou un débordement sur ordinateur.
- Non faits : module `prefs.js` pour les 169 clés `localStorage`, plan d'exemple du Planificateur dans la galerie.
- Tests : 369 dans 64 suites (le test de `importBackups` est parti avec son fichier).
- Fichiers : src/App.js, src/pjDialogCtx.js, src/savFlow.js, src/savModel.js, src/pjDossier.js, src/launchFab.js, src/components/RowDetail.js, TableView.js, RoleHome.js, scripts/audit/*, package.json, .gitignore, CLAUDE.md, HISTORIQUE.md.

## V436 — Audit, lot 4 : téléphone

Audit `maquettes-design/v433-audit-complet.html`, section B. « Oui, lot 4 ».

- **B5** `TableView.js` : sous 700 px (`useIsPhone`), une carte par machine (plaque, projet, état · avancement · gamme, départ, écart, `RaiMark`) ; le tableau est masqué.
- **B2** `CalendarMonth.js` : au téléphone, une section par jour ouvré du mois — jalons en boutons de 40 px (n° de PJ entier, libellé complet), puis « au banc : … · en production : … ».
- **B3** `CalendarView.js` : au téléphone, le Calendrier est toujours en vue Mois (`phoneCal`) ; les boutons Semaine / Jour / Mois sont masqués.
- **B4** `styles.css` : `.enogia-pp` en une colonne sous 700 px, liste des machines au-dessus du livre (168 px de haut, défilante).
- **B6** `styles.css` : `.e-bell-head` sans marge droite et `.e-bell-acts` sous le message sous 700 px.
- **B8** `ManagerPanel.js` : `ManagerRail` retiré au téléphone.
- **B9** : frise des transports jamais en trois colonnes au téléphone (`RoleHome.js`), `minmax(min(420px, 100%), 1fr)` dans SAV › KPI, colonnes des fréquences à 70 px mini (`ChecklistsView.js`).
- Mesuré par `npm run check:audit` au téléphone (156 états) : 5 états qui débordent, tous dans les pages des kits (Achats, Turbines › Stock) — 91 avant l'audit.
- Non faits : B7 (accueil limité à 4 widgets au téléphone), B10 (cibles au doigt sous 40 px), F8 (message du Planificateur sous 900 px).
- Fichiers : src/components/TableView.js, CalendarMonth.js, CalendarView.js, ManagerPanel.js, RoleHome.js, SavPage.js, ChecklistsView.js, src/styles.css.

## V437 — Audit : derniers points

Audit `maquettes-design/v433-audit-complet.html`. « Oui, termine ».

- **B10** `styles.css` : au doigt (`pointer: coarse`), boutons et listes dont le style écrit une hauteur de 28 à 36 px, et tous les champs, montent à 40 px ; `ReleaseNotes.js` : zone de 40 px autour des cases de Réglages › Nouveautés. Cibles sous 40 px au téléphone : 8 423 → 4 678 sur 156 états ; le reste vient surtout des cases du calendrier des disponibilités SAV (26 px de large, 3 200 à elles seules).
- **B7** `RoleHome.js` : au téléphone, 4 widgets puis « Tout afficher (N de plus) » — sauf pour le propriétaire, qui règle la disposition.
- **F8** `Planner.js` : note « se règle sur un ordinateur » sous 900 px.
- **D11** `AccessPage.js` : sous-pages repliées (`openSubs`), lien « N sous-pages · même niveau / M réglées à part ». Page de 2 117 → 1 415 px.
- **D12** `CalendarView.js` : marge gauche du libellé d'une barre calée sur le bord visible (`viewL`).
- **D4** : vérifié dans le code — `App.js` rend `PageHead` pour Liste, Gantt, Calendrier, Tests, Commentaires, Modifications et Cash in ; la galerie ne le montrait pas. Rien à corriger.
- `npm run check:audit` : ordinateur clair 156 états, 0 erreur, 0 texte sous le contraste, 0 débordement ; téléphone 5 débordements, tous dans les pages des kits.
- Fichiers : src/styles.css, src/components/ReleaseNotes.js, RoleHome.js, AccessPage.js, CalendarView.js, src/planner/Planner.js.

## V438 — PV de tests : adresse

Audit V433, point F10 : deux adresses différentes dans les documents. Décision de Gabriel : « 43, av. de Boisbaudran ».

- `src/testReport.js` : pied du PV — « ENOGIA – 43, avenue de Boisbaudran, 13015 Marseille » à la place de « Siège social : 19 Avenue Paul Héroult 13015 Marseille ». La mention « Siège social : » est retirée (je ne peux pas vérifier où est le siège) ; la ligne légale (capital, Siren, Siret, APE) est inchangée.
- Reste F11 : le bouton « PV de tests (PDF) » ouvre un document intitulé « PV de debug machine ».
- Fichiers : src/testReport.js.

## V439 — PV de tests : un seul nom

Audit V433, point F11 : le bouton « PV de tests (PDF) » ouvrait un document intitulé « PV de debug machine ». Décision de Gabriel : « PV de tests ».

- `src/testReport.js` : titre « PV de tests », référence du document `PV-TESTS-<PJ>` (ex-`PV-DEBUG-`), section 2 « Résultats des tests », ligne du planning « Tests ». La checklist de debug garde son nom : c'est un autre document.
- Remplace sur ce point la V202 (« PV de debug machine »).
- Fichiers : src/testReport.js.

## V440 — Demandes

Maquette `maquettes-design/v440-demandes.html`, présentation A (deux volets) et section 3 (RAI) validées : « A et ok pour 3 pour la RAI ».

- **Principe** : rien n'est recopié. Une demande est soit un commentaire qui porte `ask`, soit une action du plan d'action d'une RAI ; la page lit les deux et écrit dans la source.
- `src/demandes.js` (+ test, 6 cas) : `allDemandes`, `demandesFor` (volets « On me demande » / « J'ai demandé » / équipe), `groupOpen` (en retard, cette semaine, plus tard), `dueDefault` (3 jours ouvrés), `setAskState`.
- **Commentaire** : `c.ask = { to: [adresses tapées avec @], due, st: "" | "pris" | "fait" | "refus", by, at, note }`. Le chef de projet prévenu d'office (`withChef`) n'est pas destinataire. `addComment` / `addCommentMulti` reçoivent `ask` en 7e argument ; `setAsk` dans `App.js`. La ligne d'échéance est dans `MentionPicker` (`due`, `onDue`), branchée dans les trois zones de saisie (Commentaires, fiche d'un PJ, fiche projet du Manager).
- **RAI** : une action gagne `due` et `who` (adresse) ; colonnes « Personne » et « Échéance » dans `RaiView.js`, colonne « Échéance » dans le PDF. `setAction` passe dans `src/raiAction.js` et `RAI_POLES` dans `src/raiPoles.js` (petits modules : `rai.js` reste hors du paquet de départ).
- **Pôle** : `planning/profiles.byEmail[…].pole`, réglé dans Personnes et rôles. Sans pôle, seules les actions de RAI qui nomment la personne lui apparaissent (la page le dit).
- `src/components/DemandesPage.js` (`lazyPage`) : filtres Ouvertes / Faites / Toute l'équipe (sans les commentaires privés) ; boutons « Je m'en occupe », « Fait », « Refuser » (raison obligatoire), « Rouvrir ». Vue `demandes` (menu Opérations, avec le nombre de demandes reçues ouvertes ; `URL_VIEWS`), visible avec l'accès Commentaires.
- Galerie : `?demo&page=demandes`.
- Pas de nouveau document Firestore, pas de règle à publier, pas de clé `localStorage`.
- **Non fait** (prévu par la maquette) : relance dans la cloche le lendemain de l'échéance, widget d'accueil « Mes demandes », pastille dans la fiche d'un PJ, boutons « Relancer » et « Annuler » côté demandeur, « Ouvrir la RAI » (la plaque du PJ ouvre sa fiche).
- Fichiers : src/demandes.js, demandes.test.js, raiAction.js, raiPoles.js, rai.js, profiles.js, urlState.js, styles.css, App.js, src/components/DemandesPage.js, MentionPicker.js, CommentsView.js, ProjectModal.js, ManagerFiche.js, RaiView.js, PeopleRoles.js, src/demo/demoExtra.js.

## V441 — Demandes : cloche, accueil et fiche d'un PJ

Suite de la V440 (« Oui, la suite »).

- `App.js` : `demInbox` (demandes ouvertes qu'on me fait), calculée une fois pour le menu, la cloche et l'accueil. Cloche : ligne `demlate` dans `inboxActions` dès le lendemain de l'échéance (« N demandes en retard », bouton « Ouvrir les demandes ») ; comme les autres demandes à valider, elle se marque Vu / Masquer / Plus tard sur le poste et revient si la liste change.
- `RoleHome.js` : widget `demandes` (« Mes demandes », tailles s / m / xl = 2 / 3 / 6 lignes, masqué s'il n'y en a pas), en tête des accueils par défaut de tous les postes sauf Production turbines et DAF ; `HomeView` reçoit `demandes`. Un accueil dont la disposition a déjà été réglée par poste peut demander « Ajouter un cadran… ».
- `RowDetail.js` : pastille « N demande(s) ouverte(s) » (rouge s'il y a un retard) sous le RAI, qui ouvre la page Demandes ; `raiOf(pj)` dans `raiStatus.js`.
- Galerie : demandes fictives dans l'accueil et la fiche d'un PJ (`demoData.js`, `demoPages.js`).
- Pas de nouveau document Firestore, pas de clé `localStorage`.
- **Non fait** : boutons « Relancer » et « Annuler » côté demandeur, « Ouvrir la RAI » depuis la page Demandes.
- Fichiers : src/App.js, src/raiStatus.js, src/components/HomeView.js, RoleHome.js, RowDetail.js, src/demo/demoData.js, demoPages.js.

## V442 — Cloche : « Vu » fait disparaître la notification ; Demandes : relancer, annuler, ouvrir la RAI

Demandé : « Ce n'est pas clair pour moi : quand j'ai vu une notification elle doit disparaître », et les trois points restants de la V441.

- **Cloche** (`bellFeed.js`, `InboxPage.js`) : deux boutons par ligne, « ✓ Vu » et « Plus tard ». « Vu » sort la ligne du fil (section repliée « Vues », 30 jours, bouton « Remettre ») ; « Traité » et, pour les demandes à valider, « Masquer » sont retirés. Les anciennes marques `seen` et `done` se lisent toutes les deux comme vues : rien à migrer. Une mention vue n'est donc plus affichée grisée. Au doigt : glisser à droite = Vu. `mentions.js` : rouvrir une ancienne demande « traitée » retire aussi son « vu ».
- **Remplace** la règle de la V365 (« Vu » = reste grisée, « Traité » = sort du fil) et le « Masquer » de la V380.
- **Demandes** (`demandes.js`, `DemandesPage.js`) : côté demandeur, « Relancer » (`{ nudge: true }` : date de relance notée dans `ask.nudge`, « vu » des destinataires retiré pour que la demande revienne dans leur cloche) et « Annuler » (`setAskState(…, null)` retire `ask`, après `askConfirm` ; le commentaire reste). « Ouvrir la RAI » sur une action de RAI : ouvre la fiche de tests du PJ à l'étape RAI (`TestDialog step0`, `testsFocus.step`), pour ceux qui ont accès à Tests.
- Tests : `bellFeed.test.js` mis à la nouvelle règle, un cas de plus dans `demandes.test.js` (378 tests).
- Pas de nouveau document Firestore, pas de clé `localStorage` (même clé `enogia_bell_<adresse>`).
- Fichiers : src/bellFeed.js, bellFeed.test.js, mentions.js, demandes.js, demandes.test.js, App.js, src/components/InboxPage.js, DemandesPage.js, TestsTab.js, src/demo/demoExtra.js.

## V443 — Audit : restes (Cash in, rapports, exports, disponibilités SAV)

Audit `maquettes-design/v433-audit-complet.html`. « GO pour les restes de l'audit ».

- **F2 à F5** `public/cashin.html` (bloc CSS v443, `CASHIN_PAGE_VERSION` 428 → 443) : 12 px au moins et casse normale sur les libellés, cases à cocher de 18 px, boutons et flèches à 28 px, cartes « À traiter » sur une colonne sous 640 px avec le montant sous le texte, « ✕ » d'un jalon affiché au survol ou au focus de sa ligne, ouverture sur « Cash par mois » sous 640 px. Les autres actions de ligne restent affichées.
- **F12** `rai.js`, `dossierMachine.js` : corps à 12,5 px (ex-11), petits textes à 10,5 / 11 px. Le RAI imprimé prend environ une page de plus.
- **G1** `src/xlPrint.js` : en-tête d'impression (titre, « Extrait du Cockpit BU ORC le … »), pied « Page n / N », ligne d'en-tête répétée — appelé par les exports Planning, Avancement et Besoins turbines. Rien n'est ajouté dans les feuilles.
- **G2** `exportExcelBuild.js`, `TableView.js` : colonne « Début prod » entre Arrivée et Tests ; test `exportExcelBuild.test.js` (classeur factice : ExcelJS est chargé du réseau).
- **G3** : vérifié dans le code — les filtres s'arrêtent à la dernière ligne de données ; les lignes en dessous sont les totaux et la note. Rien à corriger.
- **G4** : vérifié — le site lit le nom du projet dans la fiche du PJ ; seule la galerie lisait un champ inexistant (corrigé dans `demoPages.js`).
- **G5 / G6** `reports/cdpPptx.js` : 62 corps ramenés sur 9 · 10,5 · 12,5 · 15 (plus rien sous 9 pt ; écart d'un demi-point au plus, sauf 8 → 9). Les titres (18 à 38 pt) ne sont pas touchés. **Rendu non vu** : ouvrir un rapport et regarder si un tableau déborde.
- **Disponibilités SAV** `SavPage.js` : au doigt (`pointer: coarse`), cases de 40 px et colonne des noms à 150 px.
- **« Ouvrir la RAI »** vérifié à l'écran : page de galerie `tests-fiche-rai`.
- Fichiers : public/cashin.html, src/cashinData.js, rai.js, dossierMachine.js, xlPrint.js, exportExcel.js, exportExcelBuild.js (+ test), advanceCtx.js, reports/cdpPptx.js, src/components/SavPage.js, TableView.js, src/demo/demoPages.js.

## V444 — Usage du site

« GO pour la mesure de l'usage ».

- **Donnée** : nouveau document `planning/usage` (`beta_usage` en bêta) = `{ w: { "2026-S47": { "poste|page": n } } }`. Une unité = une personne qui ouvre une page (ou une sous-page) dans sa journée. **Aucun nom ni adresse** : seulement le poste réglé dans Personnes et rôles (« auto » sinon).
- `src/usage.js` (+ test, 4 cas) : `weekKey` (semaine ISO), `usageField`, `shouldLog` (une écriture par page et par jour, clé `sessionStorage` `enogia_usage_<jour>`), `usageTable`.
- `useAppData.js` : `logUsage` (incrément Firestore, silencieux en cas d'échec, jamais sur localhost) et `useUsage` (lecture à l'ouverture du panneau) ; appelé par un effet d'`App.js` à chaque changement de page ou de sous-page.
- `components/UsagePanel.js` : tableau des 8 dernières semaines, pages triées par total, répartition par poste — dans Manager › Réglages › « Version et usage du site » (propriétaire).
- `betaCopy.js` : `usage` n'est pas copié de la production vers la bêta.
- **À faire par Gabriel** : publier `firestore.rules` (`usage` ajouté aux documents que tout compte ENOGIA peut écrire) ; sans cela, le comptage échoue sans message et le tableau reste vide.
- Non vu à l'écran : le panneau lit Firestore, la galerie ne l'affiche pas.
- Fichiers : src/usage.js, usage.test.js, appDocs.js, useAppData.js, App.js, betaCopy.js, src/components/UsagePanel.js, ManagerPanel.js, firestore.rules.

## V445 — KPI : qualité des tests et fiabilité du planning

« GO pour les deux KPI ». Skill `kpi-dashboard-design` chargé (règle écrite sous chaque bloc, rouge = mauvais, vert = bon, accès au détail).

- `src/kpiQuality.js` (+ test, 3 cas) :
  - `firstPass` : tests réussis jamais passés par « échec » / tests terminés, par gamme, et classement des tests qui échouent. Seuils d'affichage : vert à partir de 90 %, rouge sous 75 %.
  - `planReliability` : jalons passés (arrivée, début des tests, fin de production, départ) à 2 jours près de la date du planning initial / jalons passés ayant une date initiale ; par étape, et plus grands écarts. Vert à partir de 80 %, rouge sous 60 %.
- `testPlan.js` : `setStatus` garde le premier échec d'un test dans `plan.ko1[partie][test]` (date), et `planOf` le conserve. **Limite** : avant cette version, un test repassé d'« échec » à « réussi » n'a pas laissé de trace ; le taux est donc optimiste pour le passé, et l'écran l'écrit (« gardé depuis le 20/11/2026 »).
- `components/KpiQualite.js` : sous-page Manager › KPI › « Qualité et fiabilité » (`kpiTab` `qualite`) ; lit les tests par `PjDialogCtx`.
- Galerie : `?demo&page=kpi-qualite`.
- Pas de nouveau document Firestore (`ko1` est dans `planning/tests`, déjà autorisé), pas de clé `localStorage`.
- Fichiers : src/kpiQuality.js, kpiQuality.test.js, testPlan.js, src/components/KpiQualite.js, ManagerPanel.js, src/demo/demoExtra.js.

## V446 — Planificateur : durées constatées dans les modèles par gamme

« GO pour la boucle du réel vers le Planificateur ».

- `src/planner/realDurations.js` (+ test, 3 cas) : pour les machines à l'état Expédiée, durée de chaque phase d'après les dates publiées — production (du début de production à la veille des tests), tests (du début à la fin), packing (du lendemain des tests à la fin du packing), en jours ouvrés du lundi au vendredi. **Médiane** par gamme. Les fermetures de l'atelier et les jours sans production ne sont pas retirés.
- `Planner.js`, fenêtre « Modèles par gamme » : sous chaque gamme, « Constaté sur N machines expédiées : Production x j (modèle y) … » ; bouton « Reprendre le constaté » qui remplace les durées du modèle (les heures et les buffers restent). Rien n'est appliqué aux PJ avant « Appliquer ». Sous 3 machines : « peu de machines : à prendre avec prudence ».
- **Limite** : les dates sont celles du dernier planning publié, pas un pointage d'atelier. Elles valent le réel si le planning a été tenu à jour jusqu'à l'expédition.
- Non vu à l'écran : la galerie ouvre le Planificateur sans plan.
- Fichiers : src/planner/realDurations.js, realDurations.test.js, Planner.js.

## V447 — Bilan de fin de PJ et liste de colisage

« GO pour le bilan de fin de PJ et la liste de colisage ».

- `src/pjDocs.js` (+ test, 2 cas), chargé au clic : `bilanHtml` (identité, dates, dérive du départ, retards déclarés et total par cause, jours non expliqués, tests réussis du premier coup, verdict et plan d'actions du RAI, demandes, cadre « À retenir pour les prochains projets ») et `colisageHtml` (identité, départ, destination, tableau de 8 colis dont la machine avec les dimensions et le poids de sa gamme, validation). Valeurs échappées, adresse unique, impression automatique.
- `RowDetail.js` : boutons « Liste de colisage » (tous) et « Bilan de fin de PJ » (admins) dans les actions de la fiche d'un PJ.
- `raiStatus.js` : `dimsOfGamme` (dimensions réglées dans la fiche de lancement de fab ; « 20LTV3 » retombe sur « 20LT »).
- **Limites** : la liste de colisage ne reprend pas les demandes de transport ClickUp (transporteur, incoterm et colis se remplissent à la main) ; le bilan n'a pas les heures passées (le site ne les pointe pas).
- Galerie : `rep-bilan`, `rep-colisage`.
- Fichiers : src/pjDocs.js, pjDocs.test.js, raiStatus.js, src/components/RowDetail.js, src/demo/demoExtra.js.

## V448 — Résumé du matin par e-mail

« GO pour le résumé du matin par e-mail ».

- `src/digest.js` (+ test, 4 cas), logique pure partagée avec le serveur : `digestPeople` (comptes @enogia.com de Personnes et rôles, non retirés), `digestFor` (demandes ouvertes de la personne, retards en tête ; semaine de l'atelier : débuts de tests et départs sous 7 jours), `digestSubject`, `digestHtml` (valeurs échappées), `digestText`.
- `functions/index.js` : `resumeMatin` (lundi à vendredi, 7 h 30, heure de Paris, production seulement, un envoi automatique par jour) et `resumeMatinDemandeProd` / `resumeMatinDemandeBeta` (« M'envoyer un test »). Un mail ne part que pour une personne qui a au moins une demande ouverte ; le test part toujours. Mêmes secrets que la fiche du lundi (`MAIL_USER`, `MAIL_PASS`).
- `scripts/sync-functions.js` : `demandes` et `digest` recopiés dans `functions/shared` (5 modules).
- Nouveau document `planning/digest` (`beta_digest`) = `{ on, ask: { at, to }, sent: { at, ok, message, n, auto } }` ; `useDigest` (`useAppData.js`), `components/DigestPanel.js` dans Réglages › Version et usage du site (propriétaire) : case « Envoyer le résumé du matin », « M'envoyer un test », dernier envoi. Non copié vers la bêta.
- **Limites** : le résumé ne contient pas les machines au banc par testeur ni les PO en retard ; la semaine de l'atelier est la même pour tous (elle n'est pas filtrée par chef de projet).
- **À faire par Gabriel** : publier `firestore.rules` (`digest`, écrit par le propriétaire) ; `firebase deploy --only functions` ; cocher la case, puis « M'envoyer un test ». Le lien du mail pointe sur l'adresse actuelle du site (`APP_URL` de `functions/index.js`), à changer avec le nom de domaine.
- Non essayé : aucun mail n'est parti, la fonction n'est pas déployée ; sa syntaxe est vérifiée et le module partagé se charge sous Node.
- Fichiers : src/digest.js, digest.test.js, appDocs.js, useAppData.js, betaCopy.js, src/components/DigestPanel.js, ManagerPanel.js, functions/index.js, functions/shared/demandes.mjs, digest.mjs, scripts/sync-functions.js, firestore.rules.

## V449 — Fond, mode sombre, plaques et mouvement (chantier « premium », lot 1)

Maquettes `v450-questions.html` et `v451-connexion.html` ; réponses de Gabriel : 1b, 2b, 4c, 6b, 7a, Bc. Le ton général et le menu ne changent pas.

- **Fond** (`pageBackdrop.js`) : maille de 40 px (ex-32), traits à 0,13 (ex-0,22), trait marqué à 0,26 (ex-0,45). **Toutes les pages** ont le fond : Demandes, SAV / MES, Achats et Gestion des accès n'avaient ni quadrillage ni motif (`PAGE_MOTIF` complété ; une page nouvelle prend le diagramme T-s).
- **Sombre anthracite** (`theme.js`) : fond `#1A1C20` (ex-`#111214`), cartes `#22252A`, fond secondaire `#2A2D33`, filets `#33373F`, menu `#121316` ; gris de texte relevés d'un cran. Contraste : 367 vérifications, 0 échec.
- **Plaque de PJ** (`pjMeta.js`, `src/pjEtat.js`) : bord gauche de 4 px à la couleur de l'état, pour toutes les plaques communes (`PjPlate`), sans que chaque page passe l'état : `App.js` dépose l'état des PJ dans `pjEtat` à chaque rendu. L'état est écrit au survol. `etat={false}` retire le bord.
- **Mouvement « net »** (`styles.css`, bloc v449) : arrivée d'une page en 260 ms avec 16 px de glissement (ex-240 ms, 8 px), blocs en cascade de 35 ms ; `--e-dur-in` à 260 ms. Toujours `transform` / `opacity`, sous 300 ms, arrêté si l'appareil demande moins de mouvement.
- Taille du texte inchangée (14 px).
- **Reste du chantier** : écran de connexion (maquette en cours), planche des 8 briques communes puis passage sur chaque page avec un tableau de couverture.
- Fichiers : src/pageBackdrop.js, theme.js, pjMeta.js, pjEtat.js, styles.css, App.js, src/demo/demoPages.js.

## V450 — Écran de connexion : le cycle ORC (chantier « premium », lot 2)

Maquettes `v451` à `v453` ; schéma de cycle fourni par Gabriel. Demandé : « dans les 2 fonds avec le fond à gauche aussi », « enlève le survol des composants et les numéros dans les bulles », « le lancement se fait en même temps que la connexion Google ».

- `components/LoginCycle.js` (chargé à la demande) : cycle d'après le schéma — pompe en bas, échangeurs verticaux à serpentin, turbine en haut, encadrés Source chaude / Refroidissement / Énergie électrique, rouge pour le chaud et turquoise pour le froid. Le fluide circule (points serrés en liquide, plus gros en vapeur), les serpentins coulent, bulles dans l'évaporateur, gouttes dans le condenseur, roue de turbine et pompe qui tournent ; température, pression et puissance affichées sur le schéma (valeurs d'illustration). Pas de numéros, pas de survol des organes. Le débit suit légèrement la souris ; un clic sur la turbine la relance.
- `components/LoginScreen.js` refait : connexion à gauche (logo, nom du site, bouton, liste des cinq étapes du démarrage), cycle à droite, **même fond quadrillé des deux côtés, en clair comme en sombre**. Le cycle est à l'arrêt à l'arrivée ; le clic sur « Continuer avec Google » le démarre ; il s'arrête si la connexion est abandonnée ou refusée.
- `App.js` : après la connexion, le même écran reste affiché avec « Bienvenue, Prénom » pendant le chargement (le cycle finit son démarrage en accéléré) ; l'écran de transition marine de la V183 (`LoginTransition`) est supprimé.
- `theme.js` : `cycleTokens()` (couleurs du cycle, clair et sombre). `styles.css` : `.e-login`, `.e-cyc-coil` ; sous 900 px les deux panneaux s'empilent.
- **Exception assumée** aux règles de mouvement du site (150 à 300 ms, CSS seul) : cet écran a une animation continue pilotée image par image, sans bibliothèque. Elle se met à l'arrêt si l'appareil demande moins de mouvement et quand l'onglet est caché.
- Remplace l'écran de connexion V179 (panneau marine, carte du monde) et la transition V183.
- Galerie : `login` (à l'arrêt), `login-run` (démarrage).
- **Non essayé** : la vraie connexion Google (la fenêtre Google ne s'ouvre pas dans la galerie) ; l'arrêt après un abandon ; l'enchaînement « Bienvenue ».
- Fichiers : src/components/LoginCycle.js, LoginScreen.js, src/theme.js, styles.css, App.js, src/demo/demoExtra.js.

## V451 — Planche des briques communes, message avec « Annuler » (chantier « premium », lot 3)

Réponse 7a de Gabriel : « d'abord les briques, puis toutes les pages ».

- **Planche** : page de galerie `?demo&page=briques` (`src/demo/Briques.js`), faite des composants réels — 1 titre de page (`PageHead`), 2 boutons (`Btn` / `btn()`), 3 filtres (`Segmented`, `ChipGroup`, `Chip`), 4 tableau (`tableTh`, `tableTd`, `SortTh`, `PjPlate`, `Pill`), 5 carte (`Panel`, `stripeBg`), 6 état vide (`EmptyState`), 7 fenêtre (`askConfirm`), 8 message (`notify`). Chaque brique porte sa règle en une phrase. C'est la référence du chantier.
- **Brique « message »** (`SharedUI.js`) : `notify(message, kind, { label, onClick })` — bouton d'action dans le message, affiché 7 s. Deux premiers usages : « Fait » d'une demande (`DemandesPage.js`) et « Vu » d'une notification (`InboxPage.js`), tous deux avec « Annuler ».
- **Tableau de couverture** : `npm run check:briques` (`scripts/audit/briques.js`, `--html` → `audit-out/briques.html`). Comptage approximatif sur le code, par page : boutons et en-têtes de tableau écrits à la main ou communs, titres `h1` à la main, états vides, couleurs en dur. Au 20/11 : 353 boutons communs sur 562 (63 %) ; 18 en-têtes communs sur 204 ; pages les plus éloignées de la planche : fiche d'un PJ (31 boutons à la main), Tests (26), Turbines (26), Planificateur (23), Calendrier (14), Manager (12 + 12).
- **Suite** : poser les briques page par page, en commençant par les plus éloignées, et rendre le tableau à chaque lot. Les pages des kits (Achats, Turbines › Production) se corrigent par les consignes des kits.
- Fichiers : src/components/SharedUI.js, DemandesPage.js, InboxPage.js, src/demo/Briques.js, demoExtra.js, scripts/audit/briques.js, package.json.

## V452 — On arrive sur l'accueil ; même haut de page que les autres

Demandé : « quand j'ouvre Cockpit je dois arriver sur la home page », « attention à l'espace en haut qui doit être le même que sur les autres pages ».

- `App.js` : à l'ouverture, la page est l'accueil, sauf si l'adresse nomme une page (`?p=…` : lien d'un e-mail, lien copié, rechargement) ou une fiche (`?pj=…`). La dernière page visitée n'est plus reprise ; les clés `localStorage` `enogia_view` et `enogia_open_day` ne sont plus écrites ni lues. Remplace la V417 (accueil seulement à la première ouverture du jour).
- `HomeView.js` : le nom du site est le titre de la page (`PageHead`), donc dans la barre du haut avec le trait orange ; le titre et la ligne de sous-titre qui étaient dans la page sont retirés (le sous-titre reste la description du titre).
- `SharedUI.js` : `PageHead plain` (titre déjà mis en forme, sans surligneur ajouté).
- **Limite** : un favori enregistré sur une adresse qui contient `?p=…` ouvre cette page, pas l'accueil.
- Fichiers : src/App.js, src/components/HomeView.js, SharedUI.js.

## V453 — Nouveautés : le journal (chantier « premium »)

Maquette `v453-nouveautes.html`, version A validée : « Ok pour le journal ».

- `ReleaseNotes.js`, `ReleasePopup` refait : en-tête sur quadrillage pâle (« Depuis votre dernière visite · N nouveautés », « Bonjour Prénom, quoi de neuf » au surligneur), lignes regroupées par libellé (`journalGroups`), repère à la couleur de la page et bouton « Voir » quand le libellé correspond à une page que la personne peut ouvrir (`pageOfLabel`, `onGo`, `canGo`), bouton commun « C'est compris ». Rayon de 12 px, ombre commune, entrée en cascade. Le bandeau marine, les ronds de décor et l'icône dans un carré teinté sont retirés.
- Entrée ne ferme la fenêtre que si le bouton « C'est compris » a le focus (avant : toujours, ce qui gênait « Voir » au clavier).
- `App.js` : `onGo` ouvre la page et ferme la fenêtre.
- Galerie : `?demo&page=nouveautes-pop`.
- Fichiers : src/components/ReleaseNotes.js, src/App.js, src/demo/demoExtra.js.

## V454 — Connexion : la carte Google ne cache plus le cycle

Demandé : « est-ce que le SSO peut être un pop-up qui ne cache pas le cycle de Rankine ». Identifiant client Web fourni par Gabriel.

- `src/googleOneTap.js` : connexion par la carte du navigateur (Google Identity Services, « One Tap » / FedCM). Le script `accounts.google.com/gsi/client` n'est chargé qu'au clic sur « Continuer avec Google ». La carte renvoie un jeton d'identité, échangé contre la session Firebase par `signInWithCredential`. Le contrôle du domaine @enogia.com après connexion est inchangé.
- `firebase.js` : `GOOGLE_CLIENT_ID` (identifiant public, pas un secret).
- `LoginScreen.js` : le clic demande la carte et démarre le cycle ; sous le bouton, « Choisissez votre compte dans la carte Google, en haut à droite » et un lien « Elle n'apparaît pas : ouvrir la fenêtre de connexion ». Si la carte ne s'affiche pas ou est fermée : message et bouton « Ouvrir la fenêtre de connexion » (l'ancienne fenêtre, gardée en secours).
- **Disposition inversée** : cycle à gauche, connexion à droite, pour que la carte Google (toujours en haut à droite) s'ouvre au-dessus de la connexion et pas du cycle. Au téléphone, la connexion reste en haut.
- **À faire par Gabriel, sinon la carte ne s'affiche pas** : dans Google Cloud Console › API et services › Identifiants › ce client Web › « Origines JavaScript autorisées », ajouter `https://cockpit-bu-orc.github.io` (et plus tard le nouveau domaine). Les « domaines autorisés » de Firebase ne suffisent pas pour cette carte.
- **Limites** : la carte n'apparaît que si la personne a un compte Google ouvert dans son navigateur ; si elle l'a fermée plusieurs fois, Google la masque un temps. Dans ces cas, le secours prend le relais.
- **Non essayé** : aucune connexion réelle (ni carte, ni secours) — à vérifier sur la bêta.
- Fichiers : src/googleOneTap.js, src/firebase.js, src/components/LoginScreen.js, src/styles.css.

## V455 — Briques, lot 1 : la fiche d'un PJ (chantier « premium »)

« Ok pour les briques ». Référence : la planche `?demo&page=briques`.

- `RowDetail.js` : les boutons d'action de la fiche passent par le bouton commun (`btn()` du thème : rayon de 8 px, 14 px, graisse 600) au lieu d'une pilule écrite sur place.
- `ProjectModal.js` : 16 boutons passés au bouton commun — Enregistrer / Annuler de la fiche, Publier un commentaire, Allouer un retard, Envoyer, les confirmations de suppression (rôle « dan ») et les trois raccourcis du résumé. Les boutons désactivés disent pourquoi au survol (« Écrivez d'abord votre commentaire »).
- Non touchés, car ce ne sont pas des boutons de la planche : onglets, tuiles (Tests, Turbine, Achats, Cash), ruban des étapes, croix de fermeture, liens discrets.
- **Couverture** (`npm run check:briques`) : fiche d'un PJ 31 → 17 boutons à la main, 10 → 24 communs (24 % → 59 %) ; tout le site 209 → 196 à la main, 63 % → 65 % de boutons communs.
- Lots suivants : Tests (26 à la main), Turbines (26), Planificateur (23), SAV / MES (15), Calendrier (14), Manager (12 + 12), puis les en-têtes de tableau (186 à la main).
- Fichiers : src/components/RowDetail.js, ProjectModal.js.

## V456 — Briques, lot 2 : Calendrier, Gantt, Liste, Turbines, Tests (chantier « premium »)

« Oui, continue ». Référence : la planche `?demo&page=briques`.

- `CalendarView.js` : choix de vue Semaine / Jour / Mois en piste commune (`Segmented`), flèches, zoom et « Aujourd'hui » en bouton commun, « Planning initial » en puce (`chipStyle`). Les boutons de zoom désactivés disent pourquoi au survol.
- `GanttView.js` : « Par projet » en puce, zoom et « Aujourd'hui » en bouton commun.
- `TableView.js` : « Affichage », « Export Excel », « Colonnes » en bouton commun ; bascules en puce.
- `TurbinesHub.js` : zoom, import et choix d'option en briques. `TestsTab.js`, `TestFiche.js` : un bouton et une puce.
- **Compteur corrigé** (`scripts/audit/briques.js`) : il comptait comme « boutons à la main » des barres de planning, des tuiles, des lignes cliquables et des cases de calendrier, et ne reconnaissait pas `themeBtn`. Il ne compte plus qu'un vrai bouton (filet, rayon, hauteur ou marge). **Les 63 % annoncés en V451 étaient donc sous-estimés** : avec le compteur corrigé, le site était à 82 % avant ce lot.
- **Couverture** après ce lot : 417 boutons communs, 73 à la main, soit 85 %. Calendrier 92 %, Gantt 100 %, Liste 83 %, Turbines 85 %, Tests 91 %.
- Restent : Planificateur (11 à la main), Manager (9 + 8), fiche d'un PJ (9), Accueil (6), et surtout les en-têtes de tableau (186 à la main contre 18 communs).
- Fichiers : src/components/CalendarView.js, GanttView.js, TableView.js, TurbinesHub.js, TestsTab.js, TestFiche.js, scripts/audit/briques.js.

## V457 — Briques, lot 3 : en-têtes de tableau, Manager, Accueil (chantier « premium »)

« Oui, continue ». Référence : la planche `?demo&page=briques`.

- **En-têtes de tableau** : la constante locale part maintenant de `tableTh()` dans `RoleHome.js` (2 tableaux), `TestFiche.js` (3 tableaux, dont un collé en haut) et `ManagerPanel.js` (2 tableaux : heures par PJ, dérives). Effet visible : en-têtes à 12 px en graisse 600 et gris commun, là où ils étaient en 500, parfois en gris foncé ou à 13 px avec espacement des lettres.
- **Boutons et filtres** : `ManagerPanel.js` (Filtres et bascules en puce, « Aller à… », Ajouter, Retirer), `ManagerFiche.js` (« Mes mentions », « Privés » en puce), `HomeView.js` (« Gérer les accueils par rôle », « Personnaliser »), `RoleHome.js`.
- **Compteur** (`scripts/audit/briques.js`) : un en-tête dont le style est une constante bâtie sur `tableTh()` est maintenant reconnu comme commun (Tests, fiches projet, KPI et Modifications l'étaient déjà depuis la V313, sans être comptés).
- **Couverture** : boutons 428 communs, 62 à la main, soit 87 % (85 % avant ce lot). En-têtes : 60 communs et 144 à la main, dont 124 dans les deux pages des kits ; hors kits, 60 communs et 20 à la main, soit 75 %.
- **Laissés tels quels, avec leur raison** : les 13 en-têtes de la Liste (leur style entre dans la mesure qui décide quelles colonnes tiennent à l'écran : les changer peut masquer des colonnes), les 5 du Planificateur (module aux styles propres, règle V208).
- Restent : Planificateur (11 boutons), fiche d'un PJ (9, surtout des liens discrets), fiches projet (6), et les pages des kits par leurs consignes.
- Fichiers : src/components/RoleHome.js, TestFiche.js, ManagerPanel.js, ManagerFiche.js, HomeView.js, scripts/audit/briques.js.

## V458 — Briques, lot 4 : la fiche d'un PJ en entier, les pages des kits (chantier « premium »)

Demandé : « tu dois y toucher » (onglets, tuiles, ruban de la fiche) et « tu dois faire les 124 en-têtes des pages Achats et Turbines › Production, je renverrai les kits ».

- **Cinq briques de plus** dans `SharedUI.js`, ajoutées à la planche (`?demo&page=briques`, sections 9 à 11) : `Tabs` (onglets soulignés, pastille de nombre, rouge si attention), `tileBtn()` (tuile : carte cliquable ; `soft` pour une citation), `linkBtn()` (lien discret), `IconBtn` / `iconBtn()` (bouton d'une icône, toujours nommé), `StepRibbon` (ruban d'étapes).
- **Fiche d'un PJ** : `RowDetail.js` (onglets, tuiles Tests / Turbine / Achats / Cash, dernier commentaire, « Modifier », croix, ruban) et `ProjectModal.js` (onglets, bascule volet / fenêtre, croix, « Modifier », « Privés », croix de suppression, fil d'un retard). Plus aucun bouton écrit à la main dans ces deux fichiers.
- **Pages des kits** : `Achats.js` et `ProdTurbines.js` reçoivent, dans leur partie échangée, une copie de la brique `tableTh({ num, sticky, bg })` (mêmes valeurs que celle du site : une page de kit ne peut rien importer de `SharedUI`) ; tous leurs en-têtes passent par elle (103 et 21). Effet visible : en-têtes en graisse 600 et marge de 6 × 8 px, comme ailleurs.
- **Consignes des kits** (`scripts/prodturb-consignes.md`, `scripts/achats-consignes.md`) : règle « Tableaux » ajoutée. **Kits régénérés** : `kit-jeremie/` et `kit-achats/` — à renvoyer à Jérémie et à Alexis, sinon leur prochaine version reviendrait avec les anciens en-têtes.
- **Compteur** : reconnaît les nouvelles briques et les constantes dérivées (`thS = { ...th(…) }`).
- **Couverture** : boutons 446 communs, 53 à la main, soit 89 % (fiche d'un PJ 100 %) ; en-têtes 184 communs, 20 à la main, soit 90 % (Liste 13, Planificateur 5, Tests 2).
- Fichiers : src/components/SharedUI.js, RowDetail.js, ProjectModal.js, Achats.js, ProdTurbines.js, src/demo/Briques.js, demoExtra.js, scripts/audit/briques.js, scripts/prodturb-consignes.md, scripts/achats-consignes.md.

## V459 — Liste : filtres mémorisés et vues sauvegardées

« Toute la partie 4 », point 1 (manque relevé dans les tendances : personnalisation).

- `src/listViews.js` (+ test, 4 cas) : état des filtres rangé (`snapOf` / `setsOf`). Pour les états, les gammes et les mois, on range ce qui est **décoché** : un état ou une gamme ajoutés plus tard s'affichent d'eux-mêmes. Pour les PJ, projets, pays et chefs, on range le choix fait.
- `listFilters.js` : `useListFilters` part de ce qui est rangé et le range à chaque changement ; `applyAll` pose tous les filtres d'un coup.
- `components/ListViews.js` : bouton « Vues » dans la barre du haut de la Liste — nombre de filtres actifs (« Vues · 2 filtres », bouton teinté), liste des filtres actifs en clair, « Réinitialiser les filtres », vues nommées (20 au plus, même nom = remplacée), suppression avec « Annuler », rappel d'une vue avec « Annuler ».
- Les filtres État et PJ étant partagés avec le Gantt et le Calendrier, ils y sont retrouvés aussi.
- **Clés `localStorage`** (sur le poste, non partagées) : `enogia_list_filters`, `enogia_list_views`.
- Limite : les vues ne suivent pas la personne d'un poste à l'autre.
- Essayé à l'écran dans la galerie (`?demo&page=liste-vues`) : filtre compté, vue enregistrée, remise à zéro, rappel de la vue.
- Fichiers : src/listViews.js, listViews.test.js, listFilters.js, App.js, src/components/ListViews.js, src/demo/demoExtra.js.

## V460 — « Annuler » sur les autres actions

« Toute la partie 4 », point 2.

- `App.js` : après l'écriture, `notify(message, "ok", { label: "Annuler", onClick })` dans `setEtatFor` (revient à l'état affiché juste avant, lu dans `dataShownRef`), `deleteComment`, `addDelayAllocation` et `deleteDelayAllocation` (remettent la liste du PJ telle qu'elle était).
- Pas de message quand l'état choisi est déjà celui affiché.
- Limite assumée : l'annulation remet la liste du PJ d'avant ; un commentaire ou un retard ajouté par quelqu'un d'autre sur ce même PJ pendant les 7 secondes du message serait perdu.
- Annuler un changement d'état écrit l'ancien état comme choix manuel du PJ (même s'il venait de la couleur du planning).
- Aucune clé `localStorage`. Non essayé à l'écran : la galerie n'écrit pas en base, et localhost écrit dans la base de production.
- Fichiers : src/App.js.

## V461 — Briques, lot 5 : Planificateur et en-têtes de la Liste

« Toute la partie 4 », point 3.

- Planificateur : les 11 boutons écrits à la main passent à `btn()`, `iconBtn()`, `linkBtn()` (`Planner.js`, `PlannerGantt.js`, `PlannerLanes.js`) ; Semaine / Mois de la charge = `Segmented` (`PlannerLoad.js`) ; en-têtes des modèles par gamme et de « Nouveau PJ » = `tableTh()`. « Créer le lien » désactivé explique pourquoi (règle V402).
- Liste : `thBase` part de `tableTh({ sticky: true })` ; marges, taille et retour à la ligne gardés, donc la mesure des colonnes ne change pas (largeurs relues à l'écran dans la galerie).
- `scripts/audit/briques.js` : une cellule d'en-tête vide (`<th />`) n'est plus comptée.
- Couverture : boutons 92 % (457 communs, 42 à la main), en-têtes 99 % (201 communs, 2 à la main, dans Tests).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Liste et Planificateur (Liste + Gantt). Non ouverts : fenêtres « Créer le lien », modèles par gamme, « Nouveau PJ ».
- Fichiers : src/planner/Planner.js, PlannerGantt.js, PlannerLanes.js, PlannerLoad.js, src/components/TableView.js, scripts/audit/briques.js.

## V462 — Liste sans liseré, cloche, accueil à la reconnexion

Demandé : « enlever les couleurs à gauche de la liste car déjà sur les PJ + je n'arrive pas à supprimer les notif en bêta + quand je me déconnecte et reconnecte ça ne me met pas sur l'accueil ».

- `TableView.js` : liseré de 4 px à gauche des lignes (et des cartes au téléphone) retiré ; il reste le repère de la ligne ouverte.
- `App.js`, `resolveComment` : chaque « Vu » repart du dernier état connu (`commentsLiveRef`) et n'écrit que le PJ touché. Avant, plusieurs « Vu » à la suite (« Tout marquer vu ») partaient tous de la même copie : seul le dernier restait, les autres lignes revenaient.
- `App.js` : à la reconnexion (sans rechargement de la page), retour à l'accueil, sauf lien direct vers un PJ.
- Non reproduit en bêta : si une notification ne part toujours pas avec « ✓ Vu » seul, dire de quel type elle est (mention, demande à valider, affectation, projet modifié).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : la Liste sans liseré. Non essayés : la cloche et la reconnexion (écrivent en base / vraie connexion).
- Fichiers : src/components/TableView.js, src/App.js.

## V463 — Briques, lot 6 : derniers boutons à la main

Demandé : « dernier bouton à la main ».

- 23 boutons convertis : `btn()` (Modifications « Copier la synthèse », Tests « Forcer la validation », SAV « Aujourd'hui », cloche, Manager « Fiche plein écran », Cash in « Mettre à jour les dates »), `chipStyle()` (SAV compétences et régions, Commentaires « Masquer les privés », rôles de la Gestion des accès, composants manquants d'une fiche), `Segmented` (Tests « Façon de signer », Turbines gamme et type de besoin), `tileBtn()` (tuiles de Modifications, « Afficher les pièces », chiffre cliquable de l'accueil), `iconBtn()` / `linkBtn()` (croix et liens du Manager).
- KPI › Charge : le n° de PJ au banc est une `PjPlate` (règle V449).
- `CashInTab.js` : le `btn` local est bâti sur le bouton commun (principal en encre, plus en bleu canard).
- Changements visibles : puces actives en bleu canard au lieu du noir (régions SAV, rôles des accès) ; compétences SAV cochées en puce bleu canard au lieu du vert.
- Restent 19, laissés exprès : 5 dans les pages de kit (Achats, Production turbines — à faire au prochain échange de kit), et 14 qui ne sont pas des boutons de la planche (cases de grille SAV, croix de la fiche de tests, gros boutons OK / KO, lignes de calendrier, choix colorés par niveau ou par gamme).
- Couverture : boutons 96 % (479 communs, 19 à la main), en-têtes 99 %.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Modifications, Turbines › besoins, Gestion des accès (pas d'erreur). Non regardés un par un : SAV, Manager, Cash in, Tests (signature).
- Fichiers : src/components/ChangesTable.js, TestsTab.js, TurbinesHub.js, SavPage.js, CommentsView.js, InboxPage.js, ManagerFiche.js, ManagerPanel.js, CashInTab.js, AccessPage.js, RoleHome.js, KpiViews.js.

## V464 — Cloche : « Vu » et « Plus tard » réparés

Demandé : « ça ne marche toujours pas sur les notifications », « logo accueil trop haut ».

- Cause : depuis la V435, le pop-up de la cloche est chargé à la demande, donc enveloppé dans un `React.Suspense`. `MentionBell` donnait ses marques (`bell.local`, `bell.mark`) par `cloneElement` au Suspense, pas à `InboxPage` : « Vu » et « Plus tard » ne faisaient rien, sauf pour les mentions (écrites sur le commentaire). La galerie passait la page sans Suspense, d'où un essai trompeur.
- `MentionBell.js` : `panel` peut être une fonction qui reçoit les marques ; `App.js` : `panel={bell => <Suspense><InboxPage bell={bell} …/></Suspense>}`.
- `MentionBell.test.js` (1 cas) : les marques arrivent à la page à travers un Suspense et sont rangées dans `enogia_bell_<adresse>`.
- `App.js` : 12 px au-dessus de « Accueil » dans le menu.
- Aucune nouvelle clé `localStorage`. Non vu à l'écran : le menu et la vraie cloche ne sont pas dans la galerie.
- Fichiers : src/components/MentionBell.js, MentionBell.test.js, src/App.js.

## V465 — Écran de connexion : fond habillé

Demandé : « l'écran de connexion est bien mais peut être amélioré dans le fond pour éviter du vide ».

- `pageBackdrop.js` : `loginBackdrop()` — les trois motifs du site (rotor en haut à droite, diagramme T-s en bas à gauche, Mollier en bas à droite), sans texte, à la couleur `T.contour`, tailles en pourcentage du panneau.
- `LoginScreen.js` : le panneau du cycle reçoit ce fond ; le quadrillage et le cycle ne changent pas.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie, à l'arrêt et en marche, en clair et en sombre. Non vu au téléphone (la page ne déborde pas).
- Fichiers : src/pageBackdrop.js, src/components/LoginScreen.js.

## V466 — Connexion : le démarrage du cycle se voit

Demandé : « ça manque de fluidité dans le cycle, avec des éléments plus design et des animations plus poussées », « quand on se connecte, je dois bien voir que le cycle se lance ».

- `LoginCycle.js` réécrit autour de la même boucle image par image (aucune bibliothèque) :
  - tuyauterie grise à l'arrêt (`cycleTokens().idle`) ; la couleur est révélée par un masque dont le trait avance depuis la pompe, dans le sens du fluide (`REVEAL` par étape), et se retire à l'arrêt ;
  - halo flou sous la tuyauterie en couleur et derrière la turbine ;
  - évaporateur qui se charge en chaleur, condenseur en froid ; le serpentin de refroidissement ne s'allume qu'avec la turbine ;
  - fluide en traits qui filent (64, chacun à sa vitesse), plus longs quand le débit monte ;
  - cadran central : puissance de 0 à 100 kW et état du cycle en toutes lettres ;
  - impulsions de la turbine vers « Énergie électrique » ; onde qui part du cadran à « Cycle stabilisé ».
- Mouvement réduit : pas d'animation, le cycle passe directement de l'arrêt à l'état stabilisé.
- `theme.js` : `idle` dans `cycleTokens()` (clair et sombre).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : arrêt, démarrage (plusieurs instants), marche, en clair et en sombre. Non essayé avec une vraie connexion Google ni au téléphone.
- Fichiers : src/components/LoginCycle.js, src/theme.js.

## V467 — Connexion : éléments du cycle redessinés

Demandé : « tu pourrais revoir les éléments comme les échangeurs et la pompe, les images derrière sont un peu fades, les tuyaux ne sont pas super beaux ».

- `LoginCycle.js` :
  - tuyaux en volume (`tube` : contour, couleur, reflet), boucle aux angles arrondis (`LOOP`, trois tronçons `SEGS` pour les dégradés) ;
  - brides aux raccords (`flangeH`, `flangeV`) ;
  - échangeurs à calandre arrondie et plaques (`exch`), charge de chaleur et de froid découpée à leur forme ;
  - pompe : socle, volute, roue à six aubes ; turbine : carter, couronne, arbre ;
  - source chaude, refroidissement et électricité : tubes pleins où file un trait clair (`feed`), plus de pointillés ;
  - étiquettes aux coins arrondis.
- `pageBackdrop.js`, `loginBackdrop()` : trait de 2,4 (ex-1,5), rotor plus grand.
- `theme.js` : `edge` et `shine` dans `cycleTokens()`.
- L'animation de la V466 ne change pas. Aucune clé `localStorage`. Vu à l'écran dans la galerie : arrêt et marche, clair et sombre. Non vu au téléphone.
- Fichiers : src/components/LoginCycle.js, src/pageBackdrop.js, src/theme.js.

## V468 — Connexion : échangeurs à serpentin, galerie réduite

Demandé : « tu peux réduire la galerie ?demo », « les échangeurs ne sont pas beaux ».

- `LoginCycle.js` : `helix(cx, y0, dir)` trace le serpentin en deux tracés (devant : tube plein avec trait qui file ; derrière : trait pâle) ; `coil` le dessine ; la calandre (`exch`) devient translucide, avec deux fonds, et le tuyau du fluide se voit au travers. Entrées et sorties de la source chaude et du refroidissement en tubes droits (`feed`). Les plaques et le serpentin plat de la V467 sont retirés.
- `demo/DemoGallery.js` : la barre de la galerie tient sur une ligne — liste déroulante des pages, flèches précédente / suivante, compteur — à la place des 55 boutons. Les adresses `?demo&page=` ne changent pas (`check:pages`, `check:audit`).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : cycle en marche, clair et sombre. Non vu au téléphone.
- Fichiers : src/components/LoginCycle.js, src/demo/DemoGallery.js.

## V469 — Connexion : échangeurs à plaques, fond vivant, étapes sous le cycle

Demandé : « les échangeurs sont des échangeurs à plaques de chez SWEP », « pas assez visible le fond (trop terne ou moche) », « en bas à droite, ce n'est pas assez clair par rapport à la connexion au site et à l'animation ».

- `LoginCycle.js` : échangeur à plaques brasées (`exch` : bloc d'inox, plaque à chevrons, cadre ; `port` : quatre piquages aux coins — le fluide du cycle d'un côté, la source ou le refroidissement de l'autre). Le serpentin de la V468, les bulles et les gouttes sont retirés. Les piquages du cycle prennent la couleur avec la tuyauterie. Schéma un peu moins haut pour laisser la place à la frise.
- `LoginScreen.js` :
  - `LoginBackdrop` : grand rotor de turbine derrière le cycle, qui tourne lentement et six fois plus vite dès que la turbine démarre ; diagramme T-s en haut à gauche, dont la boucle se colore et qu'un point parcourt quand le cycle tourne. Dessinés dans la page pour pouvoir bouger ; immobiles si l'appareil demande moins de mouvement. Le diagramme T-s est masqué sous 900 px.
  - `LoginSteps` : frise des cinq étapes sous le cycle — une phrase en grand (« Étape 2 sur 5 · Le liquide bout, la pression monte », puis « Cycle stabilisé, vous êtes connecté ») et cinq segments qui se remplissent. La petite liste en bas à droite est retirée ; le titre et le bouton se centrent dans leur colonne.
- `pageBackdrop.js` : `loginBackdrop()` (V465) retiré, remplacé par `LoginBackdrop`.
- `theme.js` : `plate`, `plateLine` dans `cycleTokens()`.
- Aucun nom de marque à l'écran. Aucune clé `localStorage`. Vu à l'écran dans la galerie : arrêt, étape 2, marche, clair et sombre, téléphone. Non essayé avec une vraie connexion Google.
- Fichiers : src/components/LoginCycle.js, LoginScreen.js, src/pageBackdrop.js, src/theme.js, src/styles.css.

## V470 — Menu : panneau flottant en verre

Demandé : « j'aime bien la barre effet verre sur le côté, mais elle doit aussi disparaître ».

- Le menu se cachait déjà et revenait au bord gauche (non épinglé, `enogia_nav_pin2`). Seul son aspect change dans ce cas : classe `e-nav-float` (`styles.css`) — décollé de 12 px, rayon 20 px, fond translucide et flou d'arrière-plan, ombre portée ; il sort complètement de l'écran quand il est fermé.
- `theme.js`, `navTokens()` : `glass` et `glassBd` (clair et sombre). `App.js` passe ces teintes en variables CSS au menu.
- Épinglé : menu plein, collé à gauche, inchangé. Téléphone : barre du bas, inchangée. Transparence réduite demandée par l'appareil : fond plein, sans flou.
- Revient sur le choix V182 (« pas de verre ») pour ce seul élément flottant, à la demande de Gabriel.
- Aucune clé `localStorage` nouvelle. Le menu n'est pas dans la galerie : rendu du verre contrôlé à l'écran sur un panneau simulé, en clair et en sombre ; le vrai menu (ouverture au bord, fermeture, clavier) n'a pas été essayé.
- Fichiers : src/App.js, src/styles.css, src/theme.js.

## V471 — SAV / MES dans le sous-titre

Demandé : « rajouter SAV / MES dans le sous-titre », « je veux aussi pouvoir réduire les gros menus ».

- `siteName.js` : `SITE_SUB` = « Ordonnancement · Production · Tests · SAV / MES · Projets · Cash in » (menu, accueil, écran de connexion).
- Réduire les gros menus : c'est déjà possible dans le site depuis la V378 (clic sur le titre d'une rubrique, gardé sur le poste) et la V335 (chevron d'une entrée à sous-pages). La maquette de la galerie (`demo/MenuVerre.js`, page « Menu · verre flottant ») ne le montrait pas : elle le fait maintenant, avec les sous-pages du Planning et du SAV / MES.
- Aucune clé `localStorage` nouvelle. Vu à l'écran dans la galerie.
- Fichiers : src/siteName.js, src/demo/MenuVerre.js, src/demo/demoPages.js.

## V472 — Passport ORC dans Gestion, propositions d'icônes

Demandé : « mettre la page Machines ORC dans Gestion et renommer en Passport ORC », « les logos ne sont pas ouf, fais-moi des propositions ».

- `App.js` : entrée « Passport ORC » dans Gestion (après Projets), visible si la sous-page `serie` est accordée ; Projets ne garde que Fiches projet et Point hebdo.
- `ManagerPanel.js` : la page a son propre titre « Passport ORC » et n'affiche plus les onglets de Projets ; la palette de recherche suit.
- Renommage : `access.js` (Gestion des accès), `Series.js`, `PassportBook.js`, `PassportFull.js` (source « Passport ORC »), galerie.
- Les droits ne changent pas : c'est toujours la sous-page `serie` de Projets dans la Gestion des accès ; aucune donnée à migrer.
- Icône `passport` (Phosphor `IdentificationCard`) ajoutée à `scripts/gen-icons.js`, `iconPaths.js` régénéré (49 icônes).
- Galerie : page « Menu · icônes proposées » (`demo/MenuIcones.js`, tracés dans `demo/iconSets.js`) — le jeu actuel et quatre propositions côte à côte. Rien n'est changé dans le vrai menu en attendant le choix.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Passport ORC et la page d'icônes. Le vrai menu n'a pas été essayé.
- Fichiers : src/App.js, src/access.js, src/iconPaths.js, scripts/gen-icons.js, src/components/ManagerPanel.js, Series.js, PassportBook.js, PassportFull.js, src/demo/MenuIcones.js, iconSets.js, MenuVerre.js, demoPages.js.

## V473 — Menu : nouvelles icônes (jeu D)

Choisi par Gabriel dans la galerie (« D, plein sur la page »).

- `scripts/gen-icons.js` : icônes propres au menu (`NAV` : `navPlanning` calendrier, `navTests` fiole, `navTurbines` hélice, `navAchats` colis, `navSav` casque, `navDemandes` bloc-notes, `navProjets` dossiers, `navPilotage` boussole, `navAcces` clé, `navReglages` curseurs) et graisse pleine (`FILL`, `ICON_FILL`) pour celles du menu. `iconPaths.js` régénéré (59 icônes, 26 Ko).
- `SharedUI.js` : `NavIcon` accepte `fill` (graisse pleine si elle existe, sinon le trait).
- `App.js` : le menu prend ces icônes, pleines sur la page ouverte. Les icônes des autres endroits du site (boutons, états vides, palette de recherche du Manager) ne changent pas.
- Aucune clé `localStorage`. Vu à l'écran dans la maquette de la galerie (`Menu · verre flottant`) ; le vrai menu n'a pas été essayé.
- Fichiers : scripts/gen-icons.js, src/iconPaths.js, src/components/SharedUI.js, src/App.js, src/demo/MenuVerre.js.

## V474 — Menu : trois entrées renommées

Proposé à Gabriel, accepté (« Oui, renomme »).

- « Finance » → **« Cash in »** : l'entrée ouvrait une page qui s'appelait déjà Cash in.
- « Pilotage » → **« KPI et retards »** : dit ce que la page contient.
- « Gestion des accès » → **« Personnes et accès »** : une rubrique du menu s'appelle déjà « Gestion ».
- Faits partout où le nom apparaît : menu (`App.js`), page et commutateur (`AccessPage.js`), palette de recherche du Manager (`ManagerPanel.js`), liste des pages de la Gestion des accès (`access.js`), mesure d'usage (`UsagePanel.js`), galerie.
- Non renommés : le cadre « Finance » d'une fiche projet et celui du SAV (ce sont d'autres choses) ; « Passport ORC », « SAV / MES », « Achats / Appro » (laissés tels quels).
- Les identifiants des pages ne changent pas : aucun droit ni réglage à refaire.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (page des accès) ; le vrai menu n'a pas été essayé.
- Fichiers : src/App.js, src/access.js, src/components/AccessPage.js, ManagerPanel.js, UsagePanel.js, src/demo/demoPages.js, MenuIcones.js, MenuVerre.js.

## V475 — Menu : Finance, KPI, quatre icônes

Demandé : « change le logo pour les tests, les turbines, le cash in = finance, juste KPI ».

- Noms : « Cash in » (V474) redevient **« Finance »** ; « KPI et retards » (V474) devient **« KPI »** — menu (`App.js`), liste des pages des accès (`access.js`), recherche du Manager (`ManagerPanel.js`). « Personnes et accès » reste.
- Icônes (`scripts/gen-icons.js`, `iconPaths.js` régénéré, 60 icônes) : Tests = manomètre (`Gauge`), Turbines = roue à aubes (`Pinwheel`), Finance = pièces (`Coins`, nouvelle clé `navFinance`), KPI = barres (`ChartBar`).
- Galerie, page « Menu · icônes proposées » (`demo/MenuIcones.js`) : sept candidates numérotées pour chacune de ces quatre entrées, en trait fin et en plein ; la première de chaque ligne est celle du menu. `demo/iconSets.js` régénéré avec ces candidates.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (page des icônes) ; le vrai menu n'a pas été essayé.
- Fichiers : src/App.js, src/access.js, src/iconPaths.js, scripts/gen-icons.js, src/components/ManagerPanel.js, src/demo/MenuIcones.js, iconSets.js, MenuVerre.js, demoPages.js.

## V476 — Menu : rubrique Pilotage, icônes choisies

Choisi par Gabriel dans la galerie : « tests 5, turbines 2, finance : on garde l'euro, KPI 6, Pilotage ».

- Rubrique « Gestion » → **« Pilotage »** : menu (`App.js`), groupes de la page des accès (`access.js`, `AccessPage.js`). Le repli des rubriques est gardé par nom sur chaque poste (`enogia_nav_grp_closed`) : une rubrique « Gestion » repliée se retrouve dépliée une fois, sous son nouveau nom.
- Icônes (`scripts/gen-icons.js`, `iconPaths.js` régénéré, 59 icônes) : Tests = mesure (`Pulse`), Turbines = rotor (`Aperture`), Finance = euro (clé `euro`, `navFinance` retirée), KPI = camembert (`ChartPieSlice`).
- Galerie : la page « Menu · icônes proposées » met les icônes retenues en premier de chaque ligne.
- Non touché : le sur-titre « Gestion » de la page Achats (page de kit).
- Vu à l'écran dans la maquette du menu de la galerie ; le vrai menu n'a pas été essayé.
- Fichiers : src/App.js, src/access.js, src/iconPaths.js, scripts/gen-icons.js, src/components/AccessPage.js, src/demo/MenuIcones.js, MenuVerre.js, demoPages.js.

## V477 — Cloche : notifications refaites

Demandé : « change-moi ces notifications avec la cloche, fais un truc plus 2026 ».

- `InboxPage.js` : le rendu est refait, la logique ne change pas (`bellFeed.js`, marques, `resolveComment`).
  - Un seul fil : les demandes à valider en tête (« À valider »), puis les notifications par jour.
  - `FeedRow` : pastille ronde à gauche (initiales de l'auteur d'une mention ; icône Tests, Planning, vidéo ou alerte), point rouge tant que ce n'est pas vu, heure à droite ; au survol, l'heure laisse la place à deux icônes (coche = Vu, horloge = Plus tard). Au doigt, on glisse toujours.
  - Filtres `Segmented` : Tout, À faire (demandes, mentions, affectations), Infos (projets modifiés, vidéo), avec leur compte.
  - Une ligne marquée vue ou reportée glisse à droite et s'efface (200 ms, `transform` / `opacity`) avant de disparaître ; immédiat si l'appareil demande moins de mouvement.
  - Phrases dites en clair : « … vous cite », « Vous êtes affecté aux tests », « Le planning a modifié ce projet ».
  - Pied : reportées, demandes vues, « Vues (n) », en liens discrets.
- `MentionBell.js` : panneau de 460 px (ex-560), rayon 20 px, verre (`glassPanel()` dans `theme.js`), entrée animée ; le titre devient « Notifications ».
- `styles.css` : l'heure se cache au survol ; fond plein si l'appareil demande moins de transparence.
- Aucune clé `localStorage` nouvelle. Vu à l'écran dans la galerie (page Cloche) : clair, sombre, « Vu » sur une ligne. Non essayé au téléphone ni dans le vrai site.
- Fichiers : src/components/InboxPage.js, MentionBell.js, src/theme.js, src/styles.css, src/demo/demoPages.js.

## V478 — Accueil : cadrans sur fond neutre

Demandé : « passe à l'accueil », après « les couleurs doivent être plus premium, noir et crème avec des touches de couleur ».

- `HomeView.js`, `cardS` : le fond des cadrans redevient `T.card` ; la teinte pâle à la couleur du cadran (7 %, ajoutée en V418 pour un accueil « plus vivant ») est retirée. Le liseré de couleur en haut de chaque cadran est gardé.
- Première étape seulement : le contenu et la disposition des cadrans ne changent pas.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair).
- Fichiers : src/components/HomeView.js.

## V479 — Cloche : compacte, vue pour de bon, nouvelle icône

Demandé : « la notif je l'aime bien mais le logo non », « quand j'ouvre il y a beaucoup trop d'info », « j'ai vu la notif, elle ne doit pas revenir ».

- `InboxPage.js` : chaque ligne tient en deux lignes (une phrase, un extrait coupé) ; un clic sur la phrase déplie le détail (texte entier, « Répondre », réactions, lien vers les Tests, agenda ; pour une demande à valider : la liste des PJ et le bouton d'action). Six notifications affichées, puis « Afficher les N autres ».
- `bellFeed.js`, `actionKey` : la clé d'une demande à valider ne suit plus son texte ni son nombre, seulement son identifiant et les PJ concernés. Une demande vue reste vue quand son libellé change (un retard qui grossit) ; elle ne revient que si un nouveau PJ s'y ajoute. Test mis à jour.
- Conséquence au déploiement : les demandes déjà marquées vues avec l'ancienne clé reparaissent une fois (marques gardées par poste dans `enogia_bell_<adresse>`).
- « Plus tard » ramène toujours la notification le lendemain à 8 h : c'est son rôle.
- Icône : `bell` = Phosphor `BellSimple` (`scripts/gen-icons.js`, pleine quand quelque chose attend), bouton rond de 36 px (`MentionBell.js`). Elle reste rouge quand il y a quelque chose à traiter (V240).
- Vu à l'écran dans la galerie (page Cloche). Non essayé au téléphone ni dans le vrai site.
- Fichiers : src/components/InboxPage.js, MentionBell.js, src/bellFeed.js, bellFeed.test.js, scripts/gen-icons.js, src/iconPaths.js.

## V480 — Accueil : bloc principal

Demandé : « ok pour la suite » (un bloc principal), « utilise le skill Unslop ».

- `RoleHome.js` : cadran `focus` (« À faire et prochaine échéance », largeur entière).
  - À gauche : « N choses vous attendent » — les demandes (commentaires avec demande, actions de RAI), en retard d'abord, quatre au plus, lien vers la page Demandes ; « Vous êtes à jour » quand il n'y en a pas.
  - À droite, seule surface sombre de la page : le prochain départ (plaque de PJ, projet, nombre de jours, date, gamme) et le chemin Arrivée → Production → Tests → Packing → Départ, rempli jusqu'à l'étape en cours d'après les dates du planning.
- Il remplace « Mes demandes » en tête des accueils par défaut de tous les postes ; « Mes demandes » reste au catalogue des cadrans.
- Limite : un poste dont la disposition a été réglée à la main (`planning/profiles.homeLayouts`) garde sa disposition ; le bloc est à ajouter par « Modifier l'accueil ».
- Direction écrite avec Unslop pour la suite (cadrans) : un seul élément fort par écran, chiffres sans décor, un graphique principal ; à valider avant de toucher aux cadrans.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil), clair et sombre. Non vu au téléphone.
- Fichiers : src/components/RoleHome.js.

## V481 — Accueil : cadrans, première passe (Unslop)

Direction validée par Gabriel (« Oui, vas-y ») : un seul élément fort par écran, le reste discret, la couleur seulement quand elle dit quelque chose.

- `RoleHome.js` :
  - `LiveFeed` (« En direct ») : la pastille teintée devant chaque ligne devient une petite icône grise, colorée seulement pour un échec ou une alerte.
  - `Face` : initiales sur fond neutre (`T.surfaceAlt`) ; la palette vive `FACE` et `faceOf` sont retirées.
  - Accueils par défaut : « Mentions » et « Prochains départs » sortent de la vue du propriétaire, « Prochains départs » de celle de la direction (le bloc principal et la cloche les disent déjà). Ils restent au catalogue des cadrans.
- Revient sur deux choix de la V418 (visages colorés, pastilles du fil), à la demande de Gabriel.
- Reste à faire dans cette direction : un graphique principal (charge de l'atelier), les chiffres clés avec leur comparaison, « Modifier l'accueil » plus simple, les animations des cadrans.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair).
- Fichiers : src/components/RoleHome.js.

## V482 — Accueil : charge de l'atelier, graphique principal

Direction Unslop validée : un seul graphique soigné, une teinte, le rouge pour ce qui dépasse.

- `RoleHome.js` : `charge8` (8 semaines, planificateur sinon heures du planning) ; `charge` = ses 4 premières semaines, pour les autres cadrans et la phrase d'ouverture. Cadran `charge` en largeur entière : taux de charge, heures prévues sur la capacité, nombre de semaines au-dessus, colonnes à l'encre (rouge au-dessus de la capacité), pointillé de capacité, semaines « S47 », règle de calcul écrite dessous (règle V445). `isoWeek` pour le numéro de semaine.
- Accueils par défaut : la charge passe juste après les chiffres clés (propriétaire), en largeur entière (direction, atelier).
- Consigne reçue pendant ce lot : « ne pas se focaliser sur les vues que je ferai de mon côté » — les listes de cadrans par poste ne seront plus modifiées ; Gabriel les compose lui-même.
- Galerie : heures d'atelier fictives dans `demo/demoData.js`, pour voir le graphique.
- Chiffres clés : laissés tels quels, chacun porte déjà son explication.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair).
- Fichiers : src/components/RoleHome.js, src/demo/demoData.js.

## V483 — Accueil : structure de la page

Demandé : « ce qui est important, c'est de faire la page en fond », précisé : « la structure ».

- `HomeView.js` :
  - en-tête de page pour la direction, la vue du propriétaire et l'accueil sans poste : la date du jour, « Bonjour Prénom » en titre, puis la phrase du jour (machines qui avancent, qui glissent, qui partent) en texte courant. Pour les autres postes, la phrase d'ouverture propre au poste (`roleLead`) reste celle de `RoleHome`.
  - outils du propriétaire (« Voir l'accueil de », choix du chef de projet ou du testeur, « Gérer les accueils par rôle ») dans la barre du haut par `BarTools` (règle V385) ; la ligne d'outils dans la page disparaît. La note « vue telle que la personne la voit » reste dans la page, quand on regarde un autre poste que le sien.
  - contenu limité à 1600 px et centré.
- Ordre de la page : en-tête, bloc principal (V480), cadrans.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil) : ordinateur et téléphone, clair.
- Fichiers : src/components/HomeView.js.

## V484 — Accueil : cadrans adoucis et animés

Demandé : « la structure est un peu vieillotte, les cadrans sont dans le dur et les animations manquent ».

- `HomeView.js` : carte des cadrans — rayon 20 px, plus de trait de contour, ombre légère (`T.shadowCard`), marges internes 18 / 20 px ; le liseré de couleur pleine largeur devient un court repère (36 px) en haut à gauche ; les chiffres clés passent dans une carte du même style (plus de filet épais au-dessus).
- `RoleHome.js` : bloc principal aux mêmes arrondis ; le nombre de jours du prochain départ et le taux de charge se comptent (`AnimatedNumber`).
- `styles.css` (`.e-home`) : entrée des cadrans en cascade (260 ms, 45 ms d'écart), soulèvement de 3 px au survol avec une ombre plus profonde ; `transform` / `opacity` seulement ; rien si l'appareil demande moins de mouvement ; pas d'entrée pendant « Modifier l'accueil ».
- Revient sur deux choix validés, à la demande de Gabriel : le liseré de couleur pleine largeur en haut des cartes (gardé ailleurs dans le site) et les rayons 4 / 8 / 12 (V286) pour les cadrans de l'accueil.
- Reste : la forme de chaque cadran un par un (icônes, émojis autorisés), et leurs animations propres.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair). Non vu en sombre ni au téléphone.
- Fichiers : src/components/HomeView.js, RoleHome.js, src/styles.css.

## V485 — Accueil : plus affirmé

Demandé : « encore trop sage ».

- `HomeView.js` :
  - en-tête : « Bonjour Prénom » de 30 à 46 px ; la phrase du jour devient trois pastilles (en production, en retard sur l'initial, départs sous 30 jours) avec une icône ronde et un chiffre qui se compte.
  - `Head` des cadrans : une icône ronde en tête, choisie d'après le titre (`HEAD_IC`, première règle qui correspond).
  - `cardS` : halo à la couleur du cadran dans le coin haut gauche, en plus du court repère.
- `RoleHome.js`, bloc principal : carte du prochain départ avec deux halos (or, accent), nombre de jours en 64 px, étape en cours qui bat (`e-home-pulse`).
- `styles.css` : entrée des cadrans plus marquée (`eHomeIn` : 460 ms, 28 px, léger zoom, 70 ms d'écart), soulèvement de 6 px au survol.
- Exceptions assumées, pour l'accueil et à la demande de Gabriel : une animation continue hors écran de connexion (l'étape en cours qui bat) et une entrée de plus de 300 ms (règles V450 et V353).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, vue du propriétaire et testeur, clair). Non vu en sombre ni au téléphone.
- Fichiers : src/components/HomeView.js, RoleHome.js, src/styles.css.

## V486 — Accueil : halos, reflets, camion

Demandé : « pousse encore ».

- `HomeView.js` : deux halos (or et accent) derrière l'en-tête (`e-home-halos`), qui dérivent lentement ; `cardS` reçoit une couche de reflet à la couleur du cadran, placée par les variables `--mx` / `--my` que `spot` / `unspot` posent sur le cadran survolé.
- `RoleHome.js`, carte du prochain départ : un camion roule de l'arrivée jusqu'à l'étape en cours à l'ouverture (`e-truck`) ; un reflet balaie la carte une fois à l'ouverture, puis au survol (`e-sheen`).
- `styles.css` : `eHomeDrift`, `eTruck`, `eSheen` ; `transform` et `opacity` seulement ; tout s'arrête si l'appareil demande moins de mouvement ; les halos disparaissent si l'appareil demande moins de transparence.
- Exceptions assumées, pour l'accueil et à la demande de Gabriel : animations continues (halos) et dégradés décoratifs, que les règles du site réservent ailleurs à l'écran de connexion.
- À surveiller sur un poste ancien : le flou des halos (90 px) ; à retirer s'il fait ramer la page.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, vue du propriétaire, clair), reflet au survol compris. Non vu en sombre ni au téléphone.
- Fichiers : src/components/HomeView.js, RoleHome.js, src/styles.css.

## V487 — Accueil : halos aux coins, reflets retirés, véhicules

Demandé : « enlève le halo qui ne prend pas toute la page (sauf si tu veux le rendre plus léger et qui prend vraiment toute la page, dans les coins) », « le reflet est de trop », « les véhicules des demandes de transport ne sont pas assez beaux ».

- `styles.css` : `e-home-halos` fixé à la fenêtre, quatre halos aux coins (or, accent), opacité 0,13 (ex-0,22), dérive réduite ; règles `e-sheen` retirées.
- `HomeView.js` : plus de reflet qui suit la souris (`spot` / `unspot` et la couche `--mx` / `--my` de `cardS` retirés) ; quatre halos au lieu de deux.
- `RoleHome.js` : la carte du prochain départ n'a plus de reflet (le camion qui roule reste) ; `TrackSteps` — le véhicule d'une demande de transport est une pastille ronde de 30 px à la couleur de la demande, avec l'icône pleine en réserve, grise quand il est à l'arrêt.
- `scripts/gen-icons.js` : graisse pleine pour `truck`, `plane`, `boat` ; `iconPaths.js` régénéré.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair) : en-tête et cadran des transports. Non vu en sombre ni au téléphone.
- Fichiers : src/components/HomeView.js, RoleHome.js, src/styles.css, scripts/gen-icons.js, src/iconPaths.js.

## V488 — Fond aux halos sur toutes les pages

Demandé : « le fond est bien (mettre plus léger) et le mettre sur toutes les pages ».

- `pageBackdrop.js` : `halosStyle()` — quatre dégradés ronds aux coins de la fenêtre (or, accent), à 8 % (ex-13 %), peints dans le fond de la coquille du site (`background-attachment: fixed`). Pas de calque, pas de flou, pas d'animation : aucun effet sur l'empilement des fenêtres, et plus de dérive continue.
- `App.js` : la coquille (`enogia-shell`) prend `halosStyle()` à la place du fond uni ; le papier millimétré et le motif de `<main>` restent par-dessus.
- `HomeView.js`, `styles.css` : le calque `e-home-halos` de l'accueil et ses règles sont retirés (`eHomeDrift` compris).
- `DemoGallery.js` : même fond dans la galerie.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, clair et sombre). Non vu au téléphone ; sur iPhone, le fond fixe peut suivre la page au lieu de la fenêtre.
- Fichiers : src/pageBackdrop.js, src/App.js, src/components/HomeView.js, src/styles.css, src/demo/DemoGallery.js.

## V489 — Accueil : quatre cadrans refaits

Demandé : reprendre les cadrans (forme, icônes, animations), « on peut en faire plusieurs à la fois ». `HOME_DEFAULTS` n'est pas touché.

- `RoleHome.js` :
  - **En direct** (`LiveFeed`, reçoit `today`) : intertitres par jour (Aujourd'hui, Hier, puis la date), pastille ronde neutre pour l'icône (colorée seulement si l'événement est une alerte), heure seule à droite ; plus de filets entre les lignes.
  - **La journée** : en tête de chaque jour, le quantième en grand et le nombre d'événements ; aujourd'hui sur un fond plus soutenu ; une icône par type (`DAY_IC`) ; chaque ligne réagit au survol.
  - **Charge de l'atelier** : colonnes arrondies dans une gouttière, qui montent l'une après l'autre (`e-col`) ; 15 % d'air au-dessus de la plus haute ; semaine en cours marquée d'un point or ; sous chaque semaine, le taux de charge ou « +N h » au-dessus de la capacité (second signe du rouge).
  - **À surveiller** : l'écart en tête de ligne dans une étiquette (rouge au-delà de 10 jours, orange sinon, camion pour un transport en attente) ; la personne à droite.
- `styles.css` : `e-col` / `eColUp` (500 ms, `transform` seulement, arrêté si l'appareil demande moins de mouvement) — exception de durée assumée pour l'accueil, comme en V485.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, vue du propriétaire, clair et sombre). Non vu au téléphone ni pour les autres postes.
- Fichiers : src/components/RoleHome.js, src/styles.css.

## V490 — Accueil : RAI, départs et tests refaits

Suite de la V489 (« lot suivant »). `HOME_DEFAULTS` n'est pas touché.

- `RoleHome.js` :
  - `LeadChip` / `LeadRow` / `toneOf` (niveau du module) : étiquette en tête de ligne et ligne d'accueil qui la porte ; « À surveiller » (V489) passe dessus.
  - **RAI avant départ** : « J-N » en tête (rouge ≤ 7 j, orange ≤ 14 j), date et état du RAI à droite.
  - **Départs du trimestre** : « N / M expédiées » en grand ; une case par machine (verte expédiée, rouge départ passé, contour à venir), cliquable, qui apparaît l'une après l'autre (`e-cell`) ; légende chiffrée ; jours restants dans le trimestre ; prochains départs en compte à rebours.
  - **Départs à l'heure** : anneau (`Ring`) avec un repère à 80 %, phrase « objectif tenu / sous l'objectif », une case par expédition (verte à l'heure, rouge en retard) ; pires retards en `LeadRow`.
  - **Tests** : cinq tuiles (icône, chiffre compté, libellé), fond teinté seulement si le chiffre demande une action ; `StatLine` retiré (plus utilisé).
- `styles.css` : `e-cell` / `eCellIn` (300 ms, `transform` et `opacity`, arrêté si l'appareil demande moins de mouvement).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, vue du propriétaire, clair et sombre). Non vu au téléphone ni pour les autres postes.
- Fichiers : src/components/RoleHome.js, src/styles.css.

## V491 — Accueil : chiffres clés, testeurs et transports

Suite des V489-V490 (« lot suivant »). `HOME_DEFAULTS` n'est pas touché.

- `HomeView.js` : `Kpi` devient une tuile (rayon 20, `T.shadowCard`, soulèvement `e-lift`) avec une icône ronde teintée de sa couleur (`icon`, `color`), chiffre compté, libellé, précision ; la rangée `kpiEl` n'est plus une bande mais une grille de tuiles (16 px d'écart).
- `RoleHome.js` :
  - **Au banc et cette semaine** : une tuile par testeur ; état en second signe (point or « au banc », gris « arrive le … », vert « libre ») ; au banc, une barre découpée test par test (vert réussi, rouge échec) et « N / M tests · j N / M » ; sinon le nom de la machine qui arrive ou « rien de prévu cette semaine ».
  - **Demandes de transport** (`TransportTrack`) : chaque demande dans une tuile à contour (rayon 14), fond plus soutenu quand elle est dépliée ; plus de filet entre les lignes.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Accueil, vue du propriétaire, clair et sombre) ; la galerie n'a pas de testeur au banc aujourd'hui : l'état « au banc » du cadran n'est pas vu.
- Fichiers : src/components/HomeView.js, src/components/RoleHome.js.

## V492 — Accueil : cadrans des autres postes

Demandé : « oui, autres postes ». `HOME_DEFAULTS` n'est pas touché.

- `RoleHome.js` :
  - briques : `LeadChip` gagne une variante sur deux lignes (`col`) et la teinte encre (`ink`) ; nouvelles `DateChip` (quantième + mois), `StageMini` (une case par poste de `LINE_STATIONS`, à la couleur de l'état), `IconChip`.
  - **Chef de projet** : Mes PJ (date de départ en tête, mini-frise, écart ou « à l'heure »), Jalons (date en tête, icône par jalon), FAT (date ou « date à fixer »), À traiter (écart ou @ en tête), Avancement (anneau + barre en avance / à l'heure / en retard avec légende chiffrée).
  - **Testeur** : Au banc aujourd'hui (« N / M j » en tête, barre test par test), Fiches à signer, La semaine (quantième en grand comme « La journée », plaques et gamme), Prochaines arrivées (date en tête), Derniers résultats (✓ / ✕ / en cours en tête).
  - **Chef d'atelier** : Arrivées et départs (date en tête, icône), En montage (date de fin de production en tête, mini-frise, écart), Postes de test (visage du testeur ou alerte « sans testeur »).
- `HomeView.js` : la ligne commune `Row` (cadrans pas encore repris) n'a plus de filet ; arrondie, 44 px.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : chef de projet et responsable des testeurs en clair, chef d'atelier en sombre. Non vu au téléphone.
- Fichiers : src/components/RoleHome.js, src/components/HomeView.js.

## V493 — Accueil : derniers cadrans

Demandé : « oui, on finit ». `HOME_DEFAULTS` n'est pas touché.

- `RoleHome.js` :
  - `line()` (SAV, Achats) devient une `LeadRow` : repère en tête, plaque si l'identifiant est un PJ, n° de commande en mono sinon ; un appui ouvre la page SAV ou Achats.
  - **SAV** : tickets (âge en jours en tête, orange si priorité haute, rouge au-delà de 30 j), interventions (date en tête, responsable avec visage), demandes des chefs de projet (visage du demandeur).
  - **Achats** : commandes en retard (« +N j »), livraisons attendues (date en tête).
  - **DAF** : À encaisser (retard ou date en tête, montant à droite), Retards du Cash in (« +N j », paiement ou facture à émettre, montant), Alertes (« +N j »).
  - **Turbines** : prêtes (✓), testées sans roue (date d'entrée en stock), pièces (NC / CQ / Appro en tête), dates prévisionnelles (barres de 14 px arrondies qui s'étirent, `e-seg`), roues et injecteurs (quantité en tête, « rupture » à zéro).
  - **Autres personnes** : dernières expédiées (date verte, écart à droite), visites, au banc cette semaine (date de début, « jusqu'au »), fermetures (date en tête).
- `styles.css` : `e-seg` / `eSegIn` (400 ms, `transform`, arrêté si l'appareil demande moins de mouvement).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : SAV (clair), turbines (sombre), achats et autres (liste des cadrans, sans erreur). La galerie n'a pas de données Cash in : les cadrans DAF ne sont pas vus. Non vu au téléphone.
- Fichiers : src/components/RoleHome.js, src/styles.css.

## V494 — Accueil : cadrans DAF vérifiés et retouchés

Demandé : « go cadran DAF et prendre les données de Cash in, l'état au banc d'un testeur ».

- Galerie (`src/demo/demoPages.js`, `demoData.js`) : l'accueil lit un Cash in fictif sur l'année (`demoWeeklyCash()`, `setCashinDoc`, `cash` et `onOpenCash` actifs) ; un testeur fictif est affecté au PJ au banc aujourd'hui (`DEMO_TESTS.plans["PJ903-1"]`). Données fictives uniquement.
- `RoleHome.js` :
  - **Avancement des projets** (DAF) : en-tête de cadran, anneau de la moyenne, bouton d'export avec icône.
  - **À encaisser** : « paiement attendu aujourd'hui » (date en tête à l'encre) ou « paiement attendu » au lieu d'une date répétée ; `fd` retiré.
  - **Cash in du mois** : anneau de la part déjà reçue à côté du montant des encaissements.
- `HomeView.js` : **Prochains départs** — date en tête (quantième + mois ; orange sous 7 jours, encre le jour même), « dans N j » ou la date à droite.
- Vu à l'écran dans la galerie : vue DAF (clair et sombre, tous les cadrans Cash in), « Au banc et cette semaine » avec un testeur au banc (barre test par test, « j 2 / 4 »). Non vu au téléphone.
- Aucune clé `localStorage`.
- Fichiers : src/components/RoleHome.js, src/components/HomeView.js, src/demo/demoPages.js, src/demo/demoData.js.

## V495 — Demandes : la forme des cadrans de l'accueil

Demandé : porter la forme de l'accueil sur le reste du site, en commençant par une page ; maquette `maquettes-design/v495-demandes.html` validée (« go »).

- `DemandesPage.js` :
  - titre de page par `PageHead` (« Demandes », trait or) — la page n'en avait pas (règle V382) ;
  - `Volet` = carte douce (rayon 20, `T.shadowCard`, court repère de couleur), icône ronde et compteur en tête ; intitulés de groupe suivis d'un filet ;
  - `DueChip` en tête de ligne : « +N jours » en rouge, date (encre aujourd'hui, orange demain, gris ensuite), horloge sans échéance, ✓ / ✕ pour une demande close ;
  - visage (`Avatar`) de la personne qui demande ou à qui l'on a demandé ; « Prise », « Vue » en vert, « Pas encore vue » en orange ;
  - actions : « Fait » en bouton plein arrondi, « Relancer » plein quand la demande est en retard, « Je m'en occupe » / « Ouvrir la RAI » discrets (`e-dem-sec`), « Refuser » / « Annuler » en croix (`IconBtn`, étiquetés) ; lignes sans filet, fond au survol ;
  - trois pastilles en haut (on me demande, en retard, j'ai demandé).
- `styles.css` : `e-dem-row` (survol), `e-dem-sec`, `e-dem-grp` ; l'ancienne règle de grille des lignes sur écran étroit est retirée (la ligne passe à la ligne d'elle-même).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : ordinateur clair, téléphone (375 px) sombre, sans débordement.
- Fichiers : src/components/DemandesPage.js, src/styles.css.

## V496 — SAV / MES : la forme des cadrans de l'accueil

Demandé : « SAV » (suite de la V495 : même forme page par page).

- `src/components/leadChips.js` (nouveau) : `toneOf`, `LeadChip`, `ChipUnit`, `DateChip`, `IconChip` — étiquettes de tête de ligne communes ; `RoleHome.js` les importe (définitions locales retirées).
- `SharedUI.js` : `Panel` gagne `soft` (carte douce : rayon 20, `T.shadowCard`, sans contour ; marge du titre quand `pad={0}`) et `icon` (icône ronde devant le titre). Sans `soft`, rien ne change ailleurs.
- `SavPage.js` :
  - chiffres du haut : tuiles (icône ronde teintée quand le chiffre demande une action, chiffre, libellé) ;
  - tous les blocs en `Panel soft` (Tickets et Interventions avec icône) ; planning en carte douce ;
  - Tickets : colonne « Depuis » en tête avec l'âge en jours (rouge priorité haute, orange moyenne, vert si clos), responsable avec son visage, n° de ticket en dernière colonne ;
  - Interventions : colonne « Dates » en tête (date de début, encre aujourd'hui, orange sous 7 jours, « à planifier » sinon), n° en fin de ligne ;
  - Planning : demandes des chefs de projet, à planifier, mes demandes avec la date en tête, lignes sans filet (`e-dem-row`).
- `styles.css` : `tbody tr` reçoit `border-left-width: 0` — la règle de la V165 (liseré de la Liste) donnait un trait sombre de 3 px à gauche des lignes des autres tableaux.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Tickets, Interventions, Planning (clair), Tickets au téléphone (375 px, sombre). Compétences, Parc, KPI et Disponibilités : cartes douces seulement, non regardées une à une.
- Fichiers : src/components/leadChips.js, SharedUI.js, SavPage.js, RoleHome.js, src/styles.css.

## V497 — Tests : la forme des cadrans de l'accueil

Demandé : « Tests » (suite des V495-V496).

- `TestsTab.js` :
  - **Au banc maintenant** : chaque banc = carte douce (rayon 20, `T.shadowCard`), pastille ronde à la couleur du banc (`inkOn`) ; la carte de la machine au banc est posée en fond doux sans ombre (liseré rouge en haut si en retard) ;
  - **À suivre sur le banc** : date de début des tests en tête (`DateChip`, orange sous 7 jours), « dans N j » à droite, plus de filet ;
  - **Derniers résultats** : carte douce avec icône et « 14 derniers jours » ; ✓ vert / ✕ rouge en tête de ligne (`IconChip`), nom du test puis « réussi » / « échec » en texte ;
  - **Planning des bancs** : carte douce.
- `DemandesPage.js` : retrait du `PageHead` ajouté en V495 — App pose déjà le titre de chaque page (doublon, invisible seulement dans la galerie).
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : vue par semaine (clair), téléphone 375 px (sombre). La galerie n'a pas de résultat de moins de 14 jours : les lignes de « Derniers résultats » ne sont pas vues. Par testeur, Catalogue, Checklists et la fiche de tests ne changent pas.
- Fichiers : src/components/TestsTab.js, src/components/DemandesPage.js.

## V498 — Achats / Appro : la forme des cadrans de l'accueil

Demandé : « Achats » (suite des V495-V497).

- `Achats.js` (page du kit Achats : rien d'importé en plus de React, theme, PageHead, NavIcon) :
  - `CARD()` = carte douce (rayon 20, `T.shadowCard`, sans contour, marges 16 / 18) : toutes les cartes de la page suivent ;
  - `leadTag(k)` (nouveau, local au kit) : étiquette en tête de ligne ; liste des fiches machine — retards (rouge), à configurer (orange) ou nombre de lignes (gris), avec le texte complet pour les lecteurs d'écran ; lignes de 52 px, arrondies ;
  - vues Cartes et Par scope : ombre au lieu du contour, rayon 14 ; liseré rouge (1,5 px) si la ligne est à configurer ou en retard, liseré encre (2 px) sur le scope choisi.
- Kit régénéré (`npm run kit:achats`) : à renvoyer au Claude du responsable achats.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie (Projets › Tableau et Par scope, clair). Les autres sous-pages (Synthèse, PO, Fournisseurs…) suivent `CARD()` sans autre changement.
- Fichiers : src/components/Achats.js.

## V499 — Liste : forme de l'accueil ; police Funnel Display

Demandé : « Liste et + change la typo de tout le site vers Funnel Display ». Le site n'utilisait pas Space Grotesk : la police des titres était Cabinet Grotesk (V177) ; c'est elle qui est remplacée. Le texte courant reste en Satoshi.

- Police : `theme.js` `fontDisplay` = 'Funnel Display' (titres, chiffres, plaques, tout ce qui lit `T.fontDisplay`) ; `public/index.html` charge Funnel Display (Google Fonts, 400 à 700) et ne charge plus Cabinet Grotesk (Fontshare) ; `styles.css` : les 7 règles du Passport ORC (`.pb-*`) passent à Funnel Display. Kits Production turbines et Achats régénérés (ils recopient `theme.js`).
- Liste (`TableView.js`) : le tableau est dans une carte douce (rayon 20, `T.shadowCard`) ; lignes et en-tête collé au fond de la carte (`T.card`) ; au téléphone, une carte douce par machine. `DashboardSummary.js` : les chiffres (machines, états, expédiées) en pastilles ; plus de filet sous le bandeau.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Liste en clair et en sombre ; police vérifiée chargée (`document.fonts`). Non vu au téléphone. DESIGN.md mentionne encore Cabinet Grotesk (à régénérer si besoin, Impeccable seulement sur demande).
- Fichiers : src/theme.js, public/index.html, src/styles.css, src/components/TableView.js, src/components/DashboardSummary.js.

## V500 — Commentaires et Modifications : la forme des cadrans de l'accueil

Demandé : « on continue sur les pages ».

- `CommentsView.js` : colonne des machines et fil = cartes douces (rayon 20, `T.shadowCard`) ; fils de la liste en lignes arrondies sans filet ni liseré gauche, le fil choisi sur `T.surfaceAlt` ; état vide en carte douce.
- `ChangesView.js` : journal des publications, résumé et carte du tableau en cartes douces (plus de liseré `stripeBg`) ; publication choisie sur fond doux arrondi (plus de liseré orange) ; `stripeBg` n'est plus importé.
- `ChangesTable.js` : les cinq chiffres (PJ modifiés, départs en retard / avancés, heures, ajoutés ou retirés) en tuiles — icône ronde teintée quand le chiffre n'est pas nul, chiffre en Funnel Display, libellé, précision ; tuile choisie cerclée d'encre ; une ligne de cinq dès 520 px.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Modifications (clair et sombre), Commentaires (sombre). Non vu au téléphone.
- Fichiers : src/components/CommentsView.js, ChangesView.js, ChangesTable.js.

## V501 — Gantt et Calendrier : cartes douces

Demandé : « Calendrier et Gantt » (suite des pages).

- `GanttView.js`, `CalendarView.js` : le conteneur de la vue passe en carte douce (rayon 20, `T.shadowCard`, sans contour ni liseré `stripeBg`) ; fond intérieur inchangé (`T.surface`), barres, grilles et légendes inchangées. La vue Mois (`CalendarMonth`) est à l'intérieur de la même carte.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Gantt (clair), Calendrier semaine et mois (sombre). Non vu au téléphone.
- Fichiers : src/components/GanttView.js, src/components/CalendarView.js.

## V502 — Passport ORC et Turbines : cartes douces

Demandé : « Passport et Turbines » (suite des pages).

- `MachinePassport.js` : le cadre du passeport (liste + livre) en carte douce (rayon 20, `T.shadowCard`, sans contour).
- `TurbinesHub.js` (Besoins ORC et SAV) : l'appli, les blocs du stock et « Besoins clos » en cartes douces ; chaque carte de besoin garde son liseré de couleur à gauche, perd son contour et prend l'ombre légère, ou un liseré rouge de 1,5 px si elle est en retard ou incomplète ; rayon 16.
- `ProdTurbines.js` (page du kit de Jérémie) : `card()` = carte douce (rayon 20, ombre, marges 16 / 18) ; rien d'importé. Kit régénéré (`npm run kit:jeremie`) : à renvoyer à Jérémie.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Besoins (clair), Production (sombre), Passport ORC (sombre). Non vu au téléphone.
- Fichiers : src/components/MachinePassport.js, TurbinesHub.js, ProdTurbines.js.

## V503 — Manager : cartes douces

Demandé : « oui, Manager » (suite des pages). Skill `kpi-dashboard-design` chargé (règle de Gabriel) : seuls les cadres changent, aucun indicateur ni calcul.

- `ManagerParts.js` : `CARD` = carte douce (rayon 20, `T.shadowCard`, sans contour) ; toutes les pages qui étalent `CARD` suivent (fiches projet, point hebdo, retards, Feux, Passport S/N, tiroir des retards…).
- `KpiStory.js` (`card`), `KpiPilotage.js`, `KpiHead.js`, `KpiBilan.js`, `KpiViews.js`, `ManagerPanel.js` : cartes à contour → cartes douces ; les fenêtres et cadres qui ont déjà leur ombre ne changent pas.
- `ManagerFiche.js` : résumé du projet en carte douce.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : KPI › Synthèse (clair), fiche projet (sombre). Les autres sous-pages (Bilan mensuel, Semaines, Dérives, Charge, Avancement, Qualité, Explorer, Point hebdo, Retards) ne sont pas regardées une à une. Non vu au téléphone.
- Fichiers : src/components/ManagerParts.js, KpiStory.js, KpiPilotage.js, KpiHead.js, KpiBilan.js, KpiViews.js, ManagerPanel.js, ManagerFiche.js.

## V504 — Personnes et accès, Réglages : cartes douces

Demandé : « oui, on finit » (dernières pages de la série V495-V504).

- `PeopleRoles.js` : Personnes et rôles, liste des personnes et personnes retirées en cartes douces (rayon 20, `T.shadowCard`).
- `ManagerPanel.js` : les 16 cadres restants à contour (Fermetures de l'atelier, anciennes vues KPI, tableau CODIR « PJ tenus à date ») en cartes douces ; les cadres qui ont déjà une ombre ne changent pas.
- `AccessPage.js` (Personnes et accès) : déjà sur `CARD` / `Panel` (V503) ; seul l'encadré intérieur de la liste garde son contour.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : Personnes (clair), Fermetures (sombre). Non vu au téléphone.
- Fichiers : src/components/PeopleRoles.js, src/components/ManagerPanel.js.

## V505 — Fenêtres (pop-ups) : la forme de l'accueil

Demandé : « oui, les pop-ups ».

- `styles.css` : règle commune pour les fenêtres modales (`[role="dialog"][aria-modal="true"]` dont le style porte un rayon de 12 px) — rayon 20, contour transparent ; doublée d'une version `#enogia-main …` qui passe avant la règle des rayons 12 posée sur la page. Couvre la trentaine de fenêtres du site sans toucher à leurs fichiers ; leur ombre et leur contenu ne changent pas.
- `confirm.js` (`askConfirm`) : la boîte de confirmation devient douce (rayon 20, sans contour) et s'ouvre avec la même animation que les autres fenêtres (`enogia-modal-pop`).
- La fiche d'un PJ (`RowDetail`) et la cloche avaient déjà la forme (rayon 22 / 20, ombre) : inchangées.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : fenêtre Nouveautés (rayon 20 et contour transparent mesurés). Les autres fenêtres ne sont pas ouvertes une à une. Non vu au téléphone.
- Fichiers : src/styles.css, src/confirm.js.

## V506 — Menus, bulles et feuilles : la forme de l'accueil

Demandé : « oui, les derniers » (après la V505 sur les fenêtres).

- `styles.css` :
  - règle commune pour les panneaux ouverts sur place (`[role="dialog"]` sans `aria-modal`, `[role="menu"]`) dont le style porte un rayon de 12 px : rayon 16, contour transparent, ombre gardée ; doublée d'une version `#enogia-main …`. Couvre le menu des vues de la Liste, Affichage, la bulle de présence client / NOBO, le menu « Production du jour » du Calendrier, l'aperçu et le choix de priorité des Turbines, le formulaire de Production turbines, le menu du Manager, les réactions et le clic droit.
  - `.e-wg-sheet` (Disposer les cadrans) et `.pb-sheet` (feuille du Passport ORC) : coins de 20 px ; `.pb-sheet` perd son filet au profit d'une ombre ; `.pp2-sheet` (réglages du passeport) : ombre et coins de 20 px côté page au lieu du filet.
- La page du kit de Jérémie n'est pas modifiée (la règle CSS s'applique d'elle-même) : rien à renvoyer.
- L'écran atelier (plein écran) et l'aperçu du rapport CODIR restent tels quels.
- Aucune clé `localStorage`. Vu à l'écran dans la galerie : menu des vues de la Liste (rayon 16 et contour transparent mesurés). Les autres panneaux ne sont pas ouverts un à un. Non vu au téléphone.
- Fichiers : src/styles.css.

## V507 — Cash in : la forme de l'accueil ; sous-pages vérifiées

Demandé : « ok pour le 1 + les sous-pages ».

- `public/cashin.html` (règle V256) : polices du site (Funnel Display via Google Fonts pour titres et chiffres, Satoshi via Fontshare pour le texte ; Barlow retirée) ; variable `--shadow` (clair / sombre) ; `.kpi`, `.panel`, `.tablewrap`, `.mxwrap` en cartes douces (rayon 20, ombre, sans contour) ; menu `.pop` en panneau doux (rayon 16) ; alertes en rayon 12 sans contour ; boutons `.btn` en pilule. `CASHIN_PAGE_VERSION` = 507.
- Sous-pages regardées dans la galerie (cartes douces bien appliquées, rien qui casse) : Manager › KPI (Synthèse, Bilan mensuel, Dérives, Charge), KPI qualité, Point hebdo ; SAV › Parc, KPI, Compétences ; Achats › Synthèse Appro, PO ; Tests › Par testeur, Catalogue.
- `TestsTab.js` (Catalogue) : le trait de 3 px en haut de chaque section devient le court repère de 36 px de l'accueil.
- Restent avec un trait pleine largeur : les cartes « à décider » des KPI (`KpiViews`) et les cartes de test de la fiche projet (`ManagerFiche`) — le trait y porte un sens (rouge / orange / vert).
- Aucune clé `localStorage`. Non vu au téléphone (non demandé).
- Fichiers : public/cashin.html, src/cashinData.js, src/components/TestsTab.js.

## V508 — Menu en icônes seules, même repère partout

Demandé : « mets tout partout pareil », « enlever le sur-titre Gestion », « Passport ORC », « mode icône ? », « mets à jour DESIGN.md ».

- `App.js` : mode « icônes seules » du menu épinglé — `navIcons` (clé `localStorage` **`enogia_nav_icons`**), `navCompact = navPin && navIcons && !coarse` (le rendu compact existait déjà : icônes centrées, séparateurs de rubrique, nom en bulle `title`) ; largeur 72 px au lieu de 216 ; bouton « Icônes seules » au-dessus de « Détacher le menu », seulement quand le menu est épinglé et pas au doigt.
- Même repère partout : `KpiViews.js` (cartes « à décider ») et `ManagerFiche.js` (cartes de test de la fiche projet) prennent le court repère de couleur (36 × 4 px) au lieu du trait pleine largeur ; la fiche projet passe en carte douce.
- `Achats.js` (kit) : plus de sur-titre « Gestion » ; kit Achats régénéré (à renvoyer).
- « Passport ORC » : le nom est déjà « Passport ORC » partout dans l'interface (aucun « Passeport ORC ») ; la couverture du livre garde « Passeport machine ».
- `DESIGN.md` mis à jour à la main (sans Impeccable) : Funnel Display, cartes douces (rayon 20, ombre « Carte », sans contour), rayons 4 · 8 · 12 · 16 · 20, court repère de couleur, repères de tête de ligne, halos de fond, menu en verre (noms ou icônes seules). `.impeccable/design.json` n'est pas régénéré.
- `CLAUDE.md` : la règle V345 parle du court repère de couleur au lieu du liseré pleine largeur.
- Non vu à l'écran : le menu en icônes seules (le menu du site n'existe pas dans la galerie) ; à regarder en bêta.
- Fichiers : src/App.js, src/components/KpiViews.js, ManagerFiche.js, Achats.js, DESIGN.md.

## V509 — Audit d'écran : débordement et contrastes corrigés

Demandé : « lance audit ». `npm run check:audit` sur ordinateur, clair et sombre (47 pages, 300 états ; téléphone non demandé).

- Avant : 5 pages débordaient en largeur (accueils : 1739 px pour 1440) et 17 textes passaient sous le contraste en sombre. Après : **0 erreur, 0 texte sous le contraste, 0 débordement** en clair et en sombre.
- `RoleHome.js` : la bande du camion de « Prochain départ » (`e-truck`, déplacée par `translateX`) est enfermée dans un cadre `overflow: hidden` ; c'était elle qui élargissait la page.
- `ChangesTable.js` : `TONE` en accesseurs (le sombre lisait les couleurs du clair : légende « rouge = plus tard » à 2,6:1) ; rouge à l'encre 600.
- `Achats.js` (kit) : `LBL` en accesseur (libellés des champs à 1,5:1 en sombre). Kit Achats régénéré (à renvoyer).
- `pjMeta.js` (`personTint`) : initiales des visages à l'encre 600 de leur teinte, dernière teinte en `info` (4,3:1 → ≥ 4,5:1 en sombre).
- Restent signalés par l'audit, sans être bloquants : des textes de 11 px environ, des cibles de moins de 24 px (souvent des liens dans le texte) et 2 à 3 sauts de niveau de titre — même ordre de grandeur qu'avant la série.
- Fichiers : src/components/RoleHome.js, ChangesTable.js, Achats.js, src/pjMeta.js.

## V510 — Accueil sur toute la largeur ; suite de l'audit

Demandé : « fais les modifs » (points signalés par l'audit V509) et « mets bien les widgets sur toute la largeur de la page d'accueil ».

- `HomeView.js` : plus de `maxWidth: 1600` sur l'accueil ; les cadrans suivent la largeur de la page.
- `pjMeta.js` : `Avatar` — deux lettres (`initials2`) sous 34 px, police de 12 px au moins (les initiales en 9 px étaient la plus grosse part des « textes sous 12 px »).
- Cibles d'au moins 24 px : `styles.css` (`th > button` — tri des tableaux —, `[role="tab"]`), bouton « + » du planning SAV (22 → 24 px), lien « Voir en tableau » des KPI.
- `ProdTurbines.js` (kit) : titres des cadrans en `h2` (saut h1 → h3 signalé) ; kit de Jérémie régénéré (à renvoyer).
- Audit rejoué (ordinateur, clair et sombre) : 0 erreur, 0 contraste, 0 débordement, 0 saut de titre ; textes sous 12 px 97 → 30 (clair) et 81 → 21 (sombre), petites cibles 1526 → 334 et 1471 → 283.
- Restent signalés par l'audit, sans être bloquants : des plaques de PJ cliquables de 17 à 21 px de haut posées dans des lignes elles-mêmes cliquables, quelques champs de commentaire de 23 px, les liens de la carte du parc (Leaflet) et des textes d'axe de graphiques en 11 px.
- Aucune clé `localStorage`.
- Fichiers : src/components/HomeView.js, src/pjMeta.js, src/styles.css, src/components/SavPage.js, KpiStory.js, ProdTurbines.js.

## V511 — Zones de commentaire qui s'agrandissent ; fin de l'audit

Demandé : « fais les modifs (je veux aussi laisser de la place pour les commentaires — la zone de commentaire doit s'agrandir si le commentaire est plus grand) ».

- `styles.css` : toute `textarea` du site a `field-sizing: content` (elle grandit avec son texte), au moins 64 px (trois lignes) et au plus 60 vh, puis défile.
- `ManagerFiche.js` (`NoteField`, commentaires de la fiche projet et du point hebdo) : 52 px au départ (72 px pour le commentaire général), la hauteur automatique existante continue de suivre le texte (vérifié : 72 → 139 px avec sept lignes).
- `pjMeta.js` (`PjPlate`) : 24 px de haut (marges 5 px au lieu de 3) — cible de clic suffisante partout où la plaque ouvre la fiche.
- Textes de 10–11 px passés à 12 px : étiquettes du graphique des retards (`ManagerPanel`), légende des compétences SAV (`SavSkillsPage`).
- `CalendarMonth.js` : n° de semaine à l'encre 700 (4,4:1 → ≥ 4,5:1, apparu avec les plaques plus hautes).
- Audit (ordinateur) : clair — 0 erreur, 0 contraste, 0 débordement, 0 saut de titre, 18 textes sous 12 px, 256 petites cibles ; sombre — 0 / 0 / 0 / 0, 9 textes, 218 cibles. Restent : les cases des jours du calendrier mensuel, les liens de la carte du parc (Leaflet, bibliothèque externe), quelques textes de graphiques.
- Aucune clé `localStorage`.
- Fichiers : src/styles.css, src/components/ManagerFiche.js, src/pjMeta.js, src/components/ManagerPanel.js, SavSkillsPage.js, CalendarMonth.js.

## V512 — Audit : derniers petits textes et zones de clic

Demandé : « fais le reste (qui n'est pas bloquant) ».

- `styles.css` : `#root small` jamais sous 12 px (le navigateur réduit `<small>` à 83 % : 10,8 px dans Production turbines) ; poignée de glisser des besoins de turbines (`.enogia-nd-grip`) à 24 px de large ; liens de la carte du parc (attribution Leaflet) à 24 px de haut.
- `ManagerFiche.js` : pourcentage au centre de l'anneau d'avancement au moins 12 px (11,3 px avant).
- `ProdTurbines.js` (kit) : aides des champs et pastilles en 12 px (11 / 11,5 px avant) ; kit de Jérémie régénéré (à renvoyer).
- Les autres « petites cibles » que liste l'audit sont des boutons déjà élargis à l'usage par `a11yFallback` (zone de clic invisible de 5 px tout autour, `data-hit`) : l'audit mesure la boîte visible, pas cette zone. Restent hors de cette règle : rien de bloquant.
- Audit rejoué (pages corrigées, ordinateur clair et sombre) : 0 erreur, 0 contraste, 0 débordement, 0 texte sous 12 px, 0 saut de titre.
- Aucune clé `localStorage`.
- Fichiers : src/styles.css, src/components/ManagerFiche.js, src/components/ProdTurbines.js.

## V513 — Apparence réparée, menu en icônes seules, fenêtres à la forme douce

Demandé : « Apparence ne marche plus. Fais le menu des icônes seules. La zone de commentaire à checker en live. 3 check, 4 check. Répare la fragilité technique ».

- **Apparence** (`ThemePicker.js`) : depuis le menu en verre (V470), le flou (`backdrop-filter`) et le `overflow: hidden` du menu enfermaient le panneau, ouvert en `position: fixed` à côté du menu : il était coupé, donc invisible. Le panneau et son voile sont maintenant rendus dans `<body>` (portail), placés à droite du bouton au moment de l'ouverture.
- **Icônes seules** (`App.js`) : le bouton « Détacher le menu » n'affiche que l'icône (nom pour les lecteurs d'écran) et se centre dans les 72 px.
- **Fragilité** : les règles CSS V505 / V506 qui devinaient les fenêtres et menus à leur rayon de 12 px sont retirées ; chaque fenêtre (rayon 20) et chaque menu ou bulle (rayon 16) porte sa forme dans son propre style, sans contour — 36 fenêtres et menus dans 35 fichiers, dont 8 qui n'étaient pas couvertes (rôle posé sur le voile : composants, états, feux, contrat, application multiple, photos, liens du Cash in, planificateur), la vidéo d'aide, le clic droit de la Liste, les fenêtres du planificateur. Les fenêtres des Achats, le tiroir des retards et les livres du Passport avaient déjà leur forme (`CARD`, classes `pb-*`).
- Vérifié dans la galerie : zone de commentaire (64 px au départ, 126 px avec six lignes), plaques de PJ dans le Gantt et le Calendrier (lisibles, sans alourdir), Cash in avec données fictives. Non vu : le menu réel (Apparence, icônes seules), qui n'existe pas dans la galerie.
- Aucune clé `localStorage`.
- Fichiers : src/components/ThemePicker.js, src/App.js, src/styles.css, RowMenu.js, TutoVideo.js et les fenêtres de 33 composants (CalendarView, CashAnchors, CashInPlanned, CashLinks, CdpReport, ChangesNotice, ChecklistsView, CompCatalog, DebugChecklist, EtatsDialog, Feux, FicheContrat, InitialAdd, KpiHead, ListViews, ManagerNav, MentionBell, MultiApply, PhotosView, ProdStagesUI, ProdTurbines, Reactions, ReleaseNotes, SavPage, TableView, TestFiche, TestsTab, TurbinesHub, planner/Planner, PlannerGantt, PlannerLanes, PlannerLoad, PlannerMenu).

## V514 — RAI cliquable, menu épinglé en verre, fiche d'un PJ en verre

Demandé : « la RAI : je dois pouvoir cliquer sur le logo depuis la Liste ou le pop-up fiche », « il y a un menu avec seulement des icônes ? je ne le vois pas ; épinglé non en verre, à changer », « quand je clique sur le projet de la Liste, le fond change de couleur ; le pop-up doit être en verre aussi ».

- RAI : `App.js` — `openPage("rai", pj)` ouvre Tests › Par semaine avec la fiche de tests du PJ à l'étape RAI (`setTestsFocus({ pj, step: "rai" })`) ; `TableView.js` — `RaiMark` devient un bouton (lit `PjDialogCtx`, ne déclenche pas l'ouverture de la ligne) quand la page Tests est permise ; `RowDetail.js` — la pastille RAI de la fiche est un bouton « … › ». Sans accès à Tests, la pastille reste un repère.
- Menu : `App.js` — la classe `e-nav-float` (verre) s'applique aussi au menu épinglé (`e-nav-pinned` : posé à 12 px du bord, colonne de 240 px, 96 px en icônes seules) ; `navCompact = navIcons` (épinglé ou flottant, souris ou doigt) ; le bouton « Icônes seules » est toujours affiché (sauf la barre du bas du téléphone).
- Fiche d'un PJ (`RowDetail.js`) : fenêtre en verre (`glassPanel()`), voile à 14 % flouté (4 px) au lieu de 42 % ; `TableView.js` : ligne choisie sur `T.surfaceAlt` (le bleu se voyait à travers le voile).
- Vérifié dans la galerie : fiche d'un PJ en verre, pastille RAI cliquable de la fiche. Non vu : le menu réel (épinglé en verre, icônes seules) et la pastille RAI de la Liste dans le site (la galerie n'a pas la page Tests).
- Clé `localStorage` inchangée (`enogia_nav_icons`, V508).
- Fichiers : src/App.js, src/components/TableView.js, RowDetail.js, src/styles.css.

## V515 — Le verre un peu partout ; transports embellis

Demandé : « les logos et emojis transport méritent une petite beauté », « épingler le menu de gauche n'est pas en verre ! je le souhaite en verre », « quand je clique sur RAI dans le pop-up ça ne s'ouvre pas », « le modèle verre doit être un peu partout ».

- Menu épinglé (`App.js`, `styles.css`) : le verre posé en V514 était trop opaque (52 %) pour se voir sur le fond ; épinglé, il passe à 34 % (42 % en sombre) avec un reflet doux en haut et un flou plus fort (`--nav-glass-pin`, `.e-nav-pinned`).
- Barre du haut (`App.js`) : fond à 62 % flouté (18 px) au lieu du fond plein.
- Fenêtres, menus et bulles : leur style lit `glassPanel()` (fond à 86 %, flou 22 px) au lieu de `T.card` — 33 fenêtres dans 31 fichiers (pas les kits, le Passport, l'écran atelier ni l'aperçu CODIR) ; `askConfirm` compris.
- Transports (`RoleHome.js`) : véhicule en pastille à reflet radial, liseré clair de 3 px, icône pleine ; résumé (`TransportSummary`) avec une icône ronde par état (camion, calendrier, horloge, alerte, drapeau).
- RAI dans la fiche d'un PJ : le bouton ouvre la page Tests dans le site ; dans la galerie, il ne mène nulle part (pas de navigation) — la galerie l'indique maintenant par un message (`demoPages.js`).
- Vérifié dans la galerie : fenêtre Nouveautés en verre, transports de l'accueil. Non vu : le menu réel épinglé, la barre du haut réelle.
- Aucune clé `localStorage`.
- Fichiers : src/App.js, src/styles.css, src/components/RoleHome.js, src/demo/demoPages.js, src/confirm.js et 30 composants (fenêtres).

## V516 — Phrase du jour pour tout le monde, véhicules redessinés

Demandé : « supprime le menu seulement avec des logos », « j'aimais bien la phrase sur la page d'accueil, elle peut revenir pour tout le monde », « les emojis camions, bateau et avion ne sont pas très beaux ».

- `App.js` : mode « icônes seules » retiré (état, bouton, clé `enogia_nav_icons` plus lue) ; colonne du menu épinglé à 240 px.
- `RoleHome.js` : `roleLead` donne une phrase à la direction et au propriétaire (avant : `null`) et salue tous les autres postes — machines en production, départs d'ici un mois, machines en retard sur l'initial (`lateN`) ; `TransportGlyph` : silhouettes pleines du camion, de l'avion et du bateau (dessins Material, licence Apache 2.0) à la place des icônes Phosphor.
- `HomeView.js` : l'en-tête de la direction et du propriétaire garde la date ; le grand « Bonjour » et les trois pastilles laissent la place à la phrase (qui les reprend).
- Vu dans la galerie (accueil du propriétaire, transports).
- Clé `localStorage` abandonnée : `enogia_nav_icons`.
- Fichiers : src/App.js, src/components/RoleHome.js, src/components/HomeView.js.

## V517 — Passport ORC : la machine choisie en haut, page 1 = le dossier

Maquette `maquettes-design/v517-passport.html` validée (« Go »). Demandé : « liste des machines à gauche qui doit disparaître pour laisser la place au passport », garder le livre à tourner « en plus de la première page », « bien faire attention que les pages / tableaux prennent toute la largeur et longueur d'une page en évitant le défilement ».

- `MachinePassport.js` : `PassportView` sans la colonne de gauche ; `MachinePick` (bouton plaque + client + phase, liste en verre dans un portail avec recherche PJ / client / S/N, Entrée = première machine, Échap ; ‹ › dans le filtre ; `Segmented` En cours · N / Expédiées / Avant l'ordo) passé au livre par la prop `picker`.
- `PassportBook.js` : la couverture devient la page « Dossier » (`pb-dos`) — identité (PJ, état, client, pays, gamme, S/N, chef de projet, départ dans N j), actions (RAI, fiche de lancement de fab, fiche projet via `enogia:openSynthese`), six phases (Design, Appro, Fabrication, Tests, MES, SAV : informations connues reprises des compteurs des pages, phase en cours en noir, clic = page), « À traiter » (repères `LeadChip` : commandes en retard, lignes à commander, écarts roue / injecteur / composants à la référence de la gamme, tests en échec, J-N avant un départ sans RAI acceptée, tickets SAV, version software vide au banc, fiche de lancement de fab non lancée), « Dernières modifications » (6 dernières de l'historique) ; chapitres ‹ n / N › à droite des pastilles ; PDF en bouton principal ; hauteur du livre calculée jusqu'au bas de la fenêtre.
- `styles.css` : pages en carte douce (rayon 20, sans contour), lignes des chapitres en tuiles (libellé + source au-dessus, valeur entière dessous) sur autant de colonnes que la largeur le permet, dossier en grille ; règle téléphone de l'ancienne liste retirée.
- Vu dans la galerie (clair et sombre, sélecteur, Dossier, Design, Fabrication).
- Aucune clé `localStorage`.
- Fichiers : src/components/MachinePassport.js, src/components/PassportBook.js, src/styles.css.

## V518 — Passport : les pages liées s'ouvrent en pop-up ; menu sans défilement

Demandé : « bien faire les liens dans le passport entre toutes les pages (turbines, achats, plannings, fiche projets, SAV etc.) ; quand je clique sur un bouton dans le passport ça doit m'ouvrir la page en pop-up (page originelle) », « je ne veux pas que le panel de gauche ait des défilements (je dois toujours voir le logo et l'accueil) ; mettre le nom Accueil en gras comme un titre ».

- `App.js` : les pages sont rendues par `pagesFor(view)` et le Manager par `managerEl(onglet, setter, saut)` ; la même fonction sert à la page affichée et à la fenêtre `PagePop` (état `popPage`, `openPop(v, pj)` dans `PjDialogCtx` : place le PJ — tests / RAI, SAV, turbines, ligne de la Liste, Cash in — puis ouvre ; « Ouvrir la page » y va pour de bon ; fiche projet = Manager › Fiche projet dans la fenêtre). Menu : logo et Accueil dans `.enogia-nav-top`, rubriques dans `.enogia-nav-mid` (se tassent, défilement sans barre en dernier recours), Accueil en Funnel Display 17 px.
- `PagePop.js` (nouveau) : grande fenêtre en verre (rayon 20, `aria-modal`), × / Échap / clic à côté.
- `PassportBook.js` : liens « ↗ » dans la colonne de chaque chapitre et une ligne de liens sur le Dossier ; « Fiche projet ↗ » s'ouvre en pop-up. Dans la galerie, un lien affiche un message (pas de navigation).
- `styles.css` : `.pb-links`, `.pb-link`, menu `.enogia-nav-top` / `.enogia-nav-mid`, hauteurs tassées sous 860 et 720 px de haut.
- Le rapport du lundi « [CASH IN BU ORC] - Semaine NN » ne change pas dans le code : il s'arrête en décochant « Envoi automatique chaque lundi à 7 h » (Cash in › Fiche du lundi).
- Vu : le Dossier dans la galerie, le menu sur le site local. Non vu : la fenêtre ouverte depuis le passport sur le vrai site.
- Aucune clé `localStorage`.
- Fichiers : src/App.js, src/components/PagePop.js, src/components/PassportBook.js, src/styles.css.

## V519 — La RAI comme un état des lieux

Maquette `maquettes-design/v519-rai-etat-des-lieux.html` validée (« La RAI d'abord »). Demandé : « le défilement dans la RAI est pénible, de même que le remplissage ; rendre ça plus ludique avec des images ou les photos à côté des S/N », « à chaque étape nous devons prendre des photos du skid, de l'armoire électrique (si livrée, pour chaque composant on pourrait dire oui ou non) », « les tableaux de documentation ou dossier qualité ne sont pas motivants à remplir », « dans le plan d'action on doit pouvoir taguer des personnes (alerte, tâche dans leur to-do avec une deadline) », « la validation doit être entre le responsable perfo indus et le responsable de l'atelier », « l'inspection visuelle doit être liée à des photos comme dans un état des lieux d'appartement ».

- `RaiView.js` réécrit : pièces à gauche (anneau d'avancement, NOK / manquants / bloquantes), vue de la pièce à droite (seule elle défile). Identification : cartes avec photo de la plaque (`photos[PJ]` avec `ref` = id du point, étape « rai »), S/N (passeport ou RAI), « Livré avec la machine ? » (`rows[id].liv`, « Non » met S.O.) pour Électricité et Auxiliaires. Inspection : attendu (point, consigne, service) + photo du constat, Conforme / À reprendre / S.O., remarque et « Créer l'action » (atelier, échéance J+7, `src` = point). Documents : cartes reçu / manquant / S.O., lien (« Ouvrir » si adresse web), « Relancer » = action pour le pôle du service. Photos du projet : `PhotosView` dans une pièce. Plan d'action : ajout avec @personne + échéance + bloquante (« Ajouter et prévenir » ; la personne la voit dans Demandes et la cloche via `demandes.js`), lignes triées (bloquantes, échéance), repère `LeadChip` J-N / retard. Validation : deux cartes de signature, « Signer » bloqué tant qu'une action bloquante est ouverte.
- `rai.js` : `RAI_SIGNERS` = Perf. industrielle + PROD (chef d'atelier) ; `setRow` garde `liv`. Les anciennes signatures des autres services restent dans les données mais ne comptent plus.
- `PassportBook.js`, `PassportFull.js`, `TestsTab.js` : la RAI reçoit `api` (photos) ; la RAI du passeport prend toute la fenêtre (`.pb-pop:has(.rai2)`), les photos ne sont plus affichées en dessous (pièce « Photos du projet »).
- `styles.css` : `.rai2-*`.
- `rai.test.js` : deux signataires.
- Vu dans la galerie (clair et sombre : identification, inspection, documentation, plan d'action tagué, validation). Non vu : l'envoi d'une vraie photo vers Firebase Storage (même fonction que les photos du passeport).
- Aucune clé `localStorage`.
- Fichiers : src/components/RaiView.js, src/rai.js, src/rai.test.js, src/components/PassportBook.js, src/components/PassportFull.js, src/components/TestsTab.js, src/styles.css.

## V520 — Fiche de lancement de fab sur une page, RAI hors des tests, rappels photo, PDF de la RAI

Demandé : « pour les tests, les pop-up sont trop petits par rapport à la checklist ; problème de défilement », « la RAI ne doit pas être dans les tests », « des notifications pour me rappeler de prendre des photos à certaines étapes (arrivée machine, montage méca ou élec) », « bosser le rapport PDF, pas beau et trop ligne à ligne », « j'aime bien le lancement de fab : faisons un test pour voir à quoi ça ressemble en vrai (avec toutes les pages, sous-pages ou pop-up où on peut marquer les infos) » (maquette `v520-lancement-fab.html`).

- `LaunchBoard.js` (nouveau) : la fiche de lancement de fab dans le passeport — 9 conditions (configuration figée `cfgOk`, révisions BOM / P&ID / schéma `docs`, pièces ≥ 90 % `piecesArrived`, turbine allouée, créneau du planning, équipe `team`, exigences client `txt.client`, points d'arrêt `holds`, retours lus `rexOk`), 3 signatures, six blocs et leurs fenêtres de saisie (`EditPop` : reprennent les rubriques de `LaunchSheet` + nouveaux champs `txt.config`, `diffs`, `hours`, `docs`, `holds`, `team`, `txt.client`). Écarts à la série calculés (références de la gamme, machine précédente `prevLaunchOf`) ; retours = actions et NOK des RAI des machines de la même gamme ; « Copier depuis PJxxx » (`copyLaunch`).
- `launchFab.js` : `SIGN_ROLES` = Responsable projet, Chef d'atelier, Achats / Appro ; une fiche signée par les quatre rôles d'avant (`LEGACY_SIGN_ROLES`) reste lancée ; `prevLaunchOf`, `copyLaunch`.
- `TestsTab.js`, `TestFiche.js`, `DebugChecklist.js` : fenêtres à 96 dvh (hauteur fixe : la zone centrale défile) et 1 680 px ; étape RAI retirée.
- `RaiPop.js` (nouveau, chargé à la demande) + `App.js` : `openRai(pj, pièce)` pour la pastille RAI, la fiche d'un PJ, les Demandes et `openPop("rai")` ; rappels photo dans la cloche (`inboxActions`, id `photos` : arrivée passée → « Réception du skid », état MONTAGE / ELEC / TESTS / PACKAGING → l'étape ; pour le propriétaire, les admins, le chef d'atelier et le CdP du PJ).
- `rai.js` : `raiHtml` refait (synthèse, cartes avec photo `ref`, documents en deux colonnes, plan d'action, photos par étape ; logo du site).
- Galerie : `tests-fiche-rai` → `rai-pop`.
- Vu dans la galerie : fiche de lancement de fab (page et fenêtre « Quoi ? »), PDF de la RAI. Non vu : la cloche réelle, la fenêtre de tests sur le vrai site.
- Aucune clé `localStorage`.
- Fichiers : src/components/LaunchBoard.js, src/components/RaiPop.js, src/components/PassportBook.js, src/components/PassportFull.js, src/components/RaiView.js, src/components/TestsTab.js, src/components/TestFiche.js, src/components/DebugChecklist.js, src/launchFab.js, src/launchFab.test.js, src/rai.js, src/App.js, src/demo/demoPages.js, src/styles.css.

## V521 — Ajouter des widgets ne fige plus la page

Demandé : « quand je veux ajouter des widgets, la page se fige et rien ne se passe ».

- Cause : la galerie dessinait d'un coup les ~70 aperçus (graphiques compris), recalculait le catalogue à chaque rendu de la page et redessinait tous les aperçus à chaque « Choisir ».
- `WidgetBoard.js` : catalogue construit une fois à l'ouverture (`gallery` garde la liste) ; `Preview` (React.memo) dessine un aperçu quand il approche de l'écran (IntersectionObserver, marge 200 px) et ne le redessine plus ; un aperçu en erreur reste vide au lieu d'arrêter la galerie.
- `RoleHome.js` : `hasBody(id)` — un widget en erreur n'empêche plus de construire le catalogue.
- Vu dans la galerie (`home-widgets`) : ouverture en 0,1 s (7 aperçus dessinés sur 63), deux « Choisir » en 0,1 s, « Ajouter 2 widgets » ajoute bien les deux (message avec « Annuler »).
- Maquette `maquettes-design/v521-pilotage-saisie.html` (non codée) : comment le chef de projet met à jour son point de la semaine dans le pilotage.
- Aucune clé `localStorage`.
- Fichiers : src/components/WidgetBoard.js, src/components/RoleHome.js.

## V522 — Planificateur plus clair, Nouveaux PJ multi-ORC, carte des PJ

Demandé : « GO pour le planificateur » (prototype `v523-planificateur.html`, unslop + apple-design ; « la demande de PJ est top », maquette `v522-planificateur.html`), « rajouter en widget une carte du monde avec les PJ des chefs de projet qui clignote (léger) ».

- `src/planner/NewPjs.js` (nouveau) : `NewPjsDialog` — projet + machines (`codes` = PJxxx ou PJxxx-1, -2…), gamme (durées et heures de `plan.templates`), banc ; placement « derrière le dernier PJ » (fin de production la plus tardive + 1 jour ouvré), « après un PJ choisi », « à une date » ; « à la suite » (chaque machine arrive après la fin de production de la précédente) ou « en même temps » ; aperçu calculé par `schedule` (arrivée, production, tests, départ) et nombre de PJ dont le départ bouge ; un PJ du planning (une machine) reprend ses dates (`addPj`). Remplace `NewPjDialog`.
- `src/planner/PlannerInspector.js` (nouveau) : informations de la tâche sélectionnée à droite du Gantt — dates calculées, durée (`setStep`), travail (`setWork`), « commencer au plus tôt le » (`snet`), liens entrants et sortants (type et décalage modifiables, retirer : `updateLink`, `removeLink`), ressource et banc, « ＋ Tâche ».
- `Planner.js` : en-tête (titre, état du brouillon cliquable → changements, Annuler / Rétablir, Voir les changements, Publier) ; barre : vues Gantt / Couloirs / Liste, « Tout déplier », « ＋ Nouveaux PJ » direct, « Tâche… » dans Outils ; PJ repliés par défaut au-delà de 3 PJ ; styles `pgCss` en pilules (unslop / apple-design).
- `PjWorldMap.js` (nouveau) + `leafletLoad.js` (chargeur Leaflet partagé avec la page SAV, centres des pays `COUNTRY_CENTER`) : widget `carte` de l'accueil (catalogue « Projets — Fiches projet ») ; fond OpenStreetMap France adouci, inversé en sombre ; halo `ePjPulse` 2,4 s (seule animation continue hors écran de connexion, demandée ; immobile si « réduire les animations »).
- Maquette `v522-animations-validation.html` (non codée) : six animations de validation à choisir.
- Vu dans la galerie : planificateur (en-tête, barre, PJ repliés, informations de PJ901), « Nouveaux PJ » avec 2 ORC de gammes différentes derrière PJ904 puis ajout au brouillon ; carte des PJ ajoutée à l'accueil (7 points).
- Aucune clé `localStorage`.
- Fichiers : src/planner/NewPjs.js, src/planner/PlannerInspector.js, src/planner/Planner.js, src/components/PjWorldMap.js, src/leafletLoad.js, src/components/SavPage.js, src/components/RoleHome.js, src/styles.css.

## V523 — Fiche projet : la page 1 est le point de la semaine

Demandé : « la fiche projet est bien, mais j'ai peur que ce soit une usine à gaz pour tout remplir et mettre à jour » → conseils (saisir seulement ce qui change, une fois par semaine) ; « ok pour la fiche projet, fais-moi cette nouvelle page en fonction de tes conseils » (maquettes `v522-fiche-projet.html`, `v521-pilotage-saisie.html`).

- `WeeklyPoint.js` (nouveau) : page 1 — état du point (à jour / à faire, `pointUpToDate` : semaine ISO de `pointAt`), mot (`notes.gen`) et décision (`decision { t, due }`), 5 tuiles cliquables (étape, départ + dérive vs initial, production, composants `compPct`, cash `payPct` + RAI `raiGate`), feux avec ceux de la semaine d'avant (`pointPrev`), jalons initial → prévu, actions ouvertes avec repère J-N / retard, ce qui a bougé (dérive, retards déclarés), qualité du point (6 contrôles). `PointDialog` : mot (« Repartir de ce texte »), feux (rouge = explication obligatoire, écrite dans `notes[axe]`), actions (cocher = `done` / `doneAt`, ajouter avec échéance `due`), décision ; « Rien n'a changé » = `pointAt` seulement ; à la première mise à jour d'une nouvelle semaine, le point d'avant passe dans `pointPrev`.
- `ManagerFiche.js` : onglet « Point de la semaine » en premier et ouvert par défaut ; « Cette semaine » devient « Feux, actions, retards ».
- Galerie : `fiche` attend « Point de la semaine », « Qualité du point », « Jalons ».
- Vu dans la galerie : la page 1 et la fenêtre de saisie (la galerie n'enregistre pas la fiche). Non vu : l'enregistrement réel dans la fiche projet.
- Aucune clé `localStorage`.
- Fichiers : src/components/WeeklyPoint.js, src/components/ManagerFiche.js, src/demo/demoPages.js.

## V524 — Animations de validation, rôles à jour dans Personnes, Passeport ORC

Demandé : « A B E F » (maquette `v522-animations-validation.html`), « quand j'ouvre Gestion des accès ça m'ouvre le pop-up pour ajouter à l'initial », « les rôles ne se mettent pas à jour sur la sous-page Personnes », « bien mettre Passeport ORC et non Passport ORC ».

- `validateFx.js` (nouveau) : `checkOn(bouton)` (A), `stampOn(élément, mot)` (B), `burstAt(élément)` (E), `validated({ el, text, big, word })` = B ou E + message (F, `notify`) ; éléments posés sur le `<body>` puis retirés ; rien si « réduire les animations ». Styles `.e-vfx-*` dans styles.css.
- Accroches : RAI (`RaiView` : OK, Fait, Signer ; acceptée = étincelles, signée avec réserves = tampon « AVEC RÉSERVES ») ; fiche de lancement de fab (`LaunchBoard` : signature = coche, dernière = tampon « LANCÉE ») ; PV de tests (`TestsTab` › Signatures : dernière signature = tampon « SIGNÉ ») ; machine passée en Expédiée (`App.setEtatFor`) = étincelles.
- `ManagerPanel.js` : la demande « ajouter à l'initial » (`initialAddFromImport`) ne s'ouvre qu'une fois (`initialAddSeen.n`), plus à chaque affichage du Manager.
- `PeopleRoles.js` : liste des rôles reçue de `rolesOf(accessDoc)` (App → `ManagerPanel accessRoles`), au lieu de la liste figée `ROLES`.
- « Passport ORC » → « Passeport ORC » (menu, en-têtes, sources, galerie, accès) ; les anciennes notes de version ne changent pas.
- Maquette `v524-icone-onglet.html` (non codée) : quatre icônes d'onglet et la pastille de notifications.
- Vu dans la galerie : coche sur OK (RAI), tampon à la dernière signature de la RAI. Non vu : la liste des rôles réelle, le PV de tests signé en vrai.
- Aucune clé `localStorage`.
- Fichiers : src/validateFx.js, src/components/RaiView.js, src/components/LaunchBoard.js, src/components/TestsTab.js, src/App.js, src/components/ManagerPanel.js, src/components/PeopleRoles.js, src/access.js, src/components/PassportBook.js, src/components/PassportFull.js, src/components/Series.js, src/demo/demoPages.js, src/demo/MenuVerre.js, src/styles.css.

## V525 — Trois tailles pour chaque widget, carte des PJ plus claire, nouvelle icône avec pastille

Demandé : « chaque widget peut être petit, moyen ou large », « la carte du monde ne me convient pas en widget, on ne voit rien et ce n'est pas clair, et elle est par-dessus le panneau de gauche », « pour l'icône je veux garder la pastille de notification et une couleur bien sombre bleu premium, proche d'ENOGIA ».

- `WidgetBoard.js` : `widths()` propose toujours Petit, Moyen et Large (la taille préférée du widget reste la première).
- `PjWorldMap.js` : une bulle par pays (drapeau, nombre de machines, halo), info-bulle avec les PJ et leurs départs ; en Large, la liste des pays avec les plaques des PJ (clic = fiche) ; en Petit, la liste seule ; carte isolée (`isolation: isolate`) : les calques Leaflet ne passent plus au-dessus du menu. `RoleHome` : widget `carte` en Large par défaut.
- `favicon.js` (nouveau) : `iconSvg(n)` (cadran turquoise ENOGIA #0096A8 → #3FD0C9 sur bleu nuit #0A2E45 → #03131F, tiré du pétrole du logo) et `setFaviconBadge(n)` ; `MentionBell` met à jour la pastille avec le nombre de la cloche. `public/icon.svg`, `logo192.png`, `logo512.png`, `favicon.ico` régénérés (Chrome sans fenêtre) ; couleur du site `#03131F` (index.html, manifest.json).
- Maquette `v525-fiche-jour.html` (non codée) : quatre pistes pour la fiche projet au jour le jour.
- Vu dans la galerie : carte des PJ en Large (5 pays, liste à droite) ; icône rendue en 192 px. Non vu : la pastille dans un vrai onglet.
- Aucune clé `localStorage`.
- Fichiers : src/components/WidgetBoard.js, src/components/PjWorldMap.js, src/components/RoleHome.js, src/favicon.js, src/components/MentionBell.js, src/styles.css, public/icon.svg, public/logo192.png, public/logo512.png, public/favicon.ico, public/index.html, public/manifest.json.

## V526 — Icône d'onglet : le logo ENOGIA sur bleu nuit, avec la pastille

Demandé : « la couleur c'est mieux mais le logo non : prendre le logo ENOGIA avec le système de pastille de notifications ».

- `public/icon.svg` : le « e » ENOGIA de l'icône d'avant (V525-1), en blanc, sur le bleu nuit de la V525 (#0A2E45 → #03131F) avec un liseré clair très fin ; `logo192.png`, `logo512.png`, `favicon.ico` régénérés.
- `favicon.js` : lit `public/icon.svg` une fois et y pose la pastille rouge (nombre de la cloche) ; sans rien à voir, l'icône de base.
- Maquette `v526-fiche-hebdo.html` (non codée) : fiche projet = données fixes à gauche, suivi semaine par semaine à droite.
- Vu : l'icône rendue en 192 px. Non vu : la pastille dans un vrai onglet.
- Aucune clé `localStorage`.
- Fichiers : public/icon.svg, public/logo192.png, public/logo512.png, public/favicon.ico, src/favicon.js.

## V527 — Gantt sans l'écart à l'initial, Point hebdo retiré

Demandé : « enlever les jours vs l'initial dans le Gantt », « supprimer Point hebdo qui ne sert à rien ».

- `GanttView.js` : plus d'étiquette « +N j » au bout des barres, plus de losange ni de pointillé du départ initial (« dates prévisionnelles » reste) ; le détail au survol garde l'écart.
- Point hebdo : `PointHebdo.js` supprimé ; retiré du menu (Projets sans sous-pages), du Manager (un ancien lien « hebdo » ouvre les fiches projet), de Gestion des accès (`access.js`) et de la galerie (418 tests au lieu de 420).
- Maquette `v527-fiche-une-page.html` (non codée) : fiche projet sur une page, qui sert aussi de page 1 du rapport CdP — bandeau des données fixes et feux, point de la semaine, suivi des jalons (initial / S-1 / S / réel / écart) et des paiements, composants achetés, évolution sur 6 semaines, frise.
- Aucune clé `localStorage`.
- Fichiers : src/components/GanttView.js, src/components/PointHebdo.js (supprimé), src/components/ManagerPanel.js, src/App.js, src/access.js, src/demo/demoPages.js.

## V528 — Achats : plusieurs projets par commande Odoo, transport suivi, références à version

Kit Achats reçu (`Achats-kit (9).jsx`), intégré par `npm run import:achats`.

- DEV #13 : champ projet Odoo en Many2many (`normProjet`, `poDeProjet`) — une commande liée à plusieurs projets apparaît dans chacun ; statuts de transport `TR_ST` (à planifier / planifié / livré), `transportNonGere`, calendrier du transport. `functions/odoo.js` lit déjà le champ tel quel : rien à redéployer côté serveur.
- DEV #14 : références d'article E12345-01-A (`versionErr`, `optionErr`).
- Compteur des opérations de nomenclature passé en objet (`cpt.n`) : 0 avertissement `no-loop-func`.
- Kit régénéré (`npm run kit:achats`).
- Aucune clé `localStorage`.
- Fichiers : src/components/Achats.js.

## V529 — Fiche projet sur une page, semaine saisie à droite, Livrables produit

Demandé : « B pour la fiche saisie », « ok pour livrables produit (remonter les infos dans les fiches projets) », « rajouter un feu technique », « les composants achetés viendront de la page Achats, le jalon cash du Cash in et le planning de l'ordo », « garder le principe de la maquette 526 pour écrire les évolutions par semaine ».

- `WeeklyPoint.js` réécrit (maquettes v527 + v528 B) : bandeau des 5 feux avec ceux de la semaine d'avant ; 1 le point (mot, décision, production / composants / cash reçu / départ comparés à S-1, actions et risques) ; 2 suivi des jalons (initial · S-1 · S · réel · écart, MaD contractuelle et marge) et jalons de paiement (`paiementsOf`, Cash in) ; 3 composants achetés (`piecesArrived`, Achats, repli sur la fiche) et évolution sur 6 semaines ; 4 livrables produit du PJ ; 5 frise (initial hachuré, prévu par étape, départ, MaD, paiements, aujourd'hui).
- Saisie : panneau à droite « Semaine N » (`WeekPanel`), pré-rempli avec la semaine d'avant, changements surlignés, données automatiques rappelées ; « Rien n'a changé » reprend la semaine d'avant. Chaque semaine validée est gardée dans la fiche : `weeks["AAAA-SS"] = { at, by, gen, feux, why, decision, prod, comps, cash, dates, same }` (26 semaines au plus) ; `pointAt`, `pointPrev`, `notes`, `feux`, `actions`, `decision` restent écrits comme avant.
- Feux : `FEUX` passe à 5 (`tech` « Technique », entre Cash in et Risques) ; `NOTE_LABELS` / `NOTE_ORDER` à jour ; tableau Santé à autant de colonnes que de feux.
- Livrables produit : sous-page Projets › Livrables produit (`LivrablesProduit.js`, `src/livrables.js`) — « Demander un livrable » (fenêtre : PJ, livrable, demande datée automatiquement, deadline, pour qui, précision), tableau triable (dates annoncées, les précédentes barrées, écart à la deadline, case Livré, écart vs 1ʳᵉ annonce), 5 chiffres, panneau d'un livrable (historique, nouvelle date avec commentaire obligatoire, livré, suppression avec Annuler).
- Nouveau document Firestore `planning/livrables` (`LIVRABLES_DOC_REF`, crochet `useLivrables` dans `useAppData.js`) ; **`firestore.rules` : `livrables` ajouté au travail de tous les jours (tout compte ENOGIA) — à publier dans la console Firebase.**
- Menu Projets : sous-pages Fiches projet et Livrables produit ; Gestion des accès : sous-page `livrables`.
- Galerie : page `livrables`, attentes de la fiche mises à jour (420 tests).
- Pas encore fait : la même page comme page 1 du rapport CdP (PowerPoint).
- Aucune clé `localStorage`.
- Fichiers : src/components/WeeklyPoint.js, src/components/LivrablesProduit.js (nouveau), src/livrables.js (nouveau), src/components/Feux.js, src/components/ManagerFiche.js, src/components/ManagerPanel.js, src/App.js, src/access.js, src/appDocs.js, src/useAppData.js, firestore.rules, src/styles.css, src/demo/demoPages.js.

## V530 — Icône d'onglet : la flamme ENOGIA sur bleu nuit

Demandé : « mettre bien le nouveau logo aussi pour Chrome (le bleu foncé avec la flamme d'ENOGIA) ».

- `public/icon.svg` : les deux feuilles du logo ENOGIA (chemins repris de `enogia-logo-color-crop.svg`, dégradé turquoise → bleu éclairci en haut pour rester lisible sur le fond) sur le bleu nuit de la V525 (#0A2E45 → #03131F).
- `logo192.png`, `logo512.png`, `favicon.ico` régénérés depuis `icon.svg` ; `favicon.js` inchangé (la pastille de la cloche se pose toujours dessus).
- Maquette `v530-fiche-compacte.html` (non codée) : fiche projet sur un écran — un seul en-tête (5 feux, départ et écarts), 3 onglets (Synthèse, Historique, Projet), « ce qui a bougé depuis S-1 » calculé, modules repliables et masquables (Jalons avec ruban, Composants, Paiements, Livrables), densité compacte.
- Aucune clé `localStorage`.
- Fichiers : public/icon.svg, public/logo192.png, public/logo512.png, public/favicon.ico.

## V531 — Livrables par projet, semaine en pop-up, voyants

Demandé : « PJ482-1, PJ482-2 et PJ482-3 = PJ482 (cocher une option si c'est uniquement sur 1 PJ) », « c'est toujours pour le pôle Produit, on peut supprimer la case », « je préfère un pop-up que le panneau à droite », « rajouter le nom du PJ », « pareil pour la fiche projet, un pop-up avec un design plus joli dans le choix des feux ; un espace commentaire pour la modification des feux ; change le nom, je n'aime pas feux ».

- `src/livrables.js` : `pjBase` (PJ482-2 → PJ482), `livFor` ; une demande enregistre `pj` = le projet, ou la machine avec `seul: true`. Les fiches projet de chaque machine reprennent les demandes du projet.
- `LivrablesProduit.js` : liste des projets regroupés (« · 3 machines »), case « Uniquement pour une machine » + choix de la machine ; champ « Pour qui » retiré ; colonne Projet = plaque + nom du projet (`pjNameOf`) ; recherche sur le nom ; détail d'un livrable en fenêtre centrée ; « Mes PJ » reconnaît les demandes au niveau du projet.
- `WeeklyPoint.js` : `WeekPanel` devient une fenêtre centrée en deux colonnes ; choix du niveau `LevelPick` (Bon / Vigilance / À risque, teinte douce et liseré du niveau, repère S-1) ; un champ commentaire sous chaque voyant — demandé dès que le niveau change (le commentaire de la semaine d'avant est alors vidé), obligatoire à risque. Libellés « feux » → « voyants » dans la fiche (onglet « Voyants, actions, retards »).
- Aucune clé `localStorage`.
- Fichiers : src/livrables.js, src/components/LivrablesProduit.js, src/components/WeeklyPoint.js, src/components/ManagerFiche.js, src/styles.css.

## V532 — Fiche projet compacte : un en-tête, trois onglets, modules repliables

Demandé : « Go v530 » (maquette `v530-fiche-compacte.html`).

- `ManagerFiche.js` : en-tête unique (plaque, nom du projet, étape, gamme, S/N, chefs, pays, Chefs / EPC ; « Remplir / Modifier la SNN », Rapport, CODIR, Sur plusieurs projets) avec `VoyantsBand` (5 voyants + S-1, départ, écart à l'initial, à S-1, marge sur la MaD) ; la barre « Rapports pour… » et les tuiles Départ / Prochain jalon / À traiter disparaissent. Onglets : Synthèse (`point`), Historique (`suivi`), Projet (`projet`) ; les anciens identifiants (`week`, `planning`, `finance`, `machine`) mènent au bon onglet. Retirés : légende des commentaires, commentaire général et statut global (saisis dans la fenêtre de la semaine), « Indicateurs clés », « À compléter » (devenu une ligne en tête de Projet). Code mort retiré (`Synthese`, `StatutGlobal`, `GlobalTile`, `Big`, `Donut`).
- `WeeklyPoint.js` : `ficheData`, `VoyantsBand`, `WeeklyPoint` (Synthèse : Cette semaine + « ce qui a bougé depuis S-1 » calculé par `changesOf` — ordo, production, Achats, Cash in, PO en retard, livrables repoussés — ; À traiter ; modules `Mod` Jalons (frise + tableau), Composants, Paiements, Livrables), `FicheHistory` (évolution sur 8 semaines, le mot de chaque semaine), `WeekFill` (fenêtre de la semaine ouverte depuis l'en-tête).
- Clé `localStorage` : `enogia_fiche_mods` = { open: { id: bool }, hidden: [id] } — modules ouverts / masqués, par personne (sans choix : un module en alerte est ouvert).
- Pas encore fait : l'onglet Projet garde les éditeurs existants (la maquette les montrait en lecture avec « Modifier ») ; la page 1 du rapport CdP.
- Galerie : attentes de la fiche mises à jour.
- Fichiers : src/components/ManagerFiche.js, src/components/WeeklyPoint.js, src/demo/demoPages.js.

## V533 — Turbines : retard hachuré, urgence en couleur, filtre 20 / 100 kW ; flamme blanche

Demandé : « allocation en retard sur la date de besoin : hachurée rouge et bleu », « filtre 20 kW / 100 kW / global », « si turbines, roues et injecteurs sont alloués et prêts avant le besoin, le KPI n'est pas dépassé », « rouge en retard, orange bientôt, vert c'est bon », « le logo dans Chrome doit avoir sa flamme blanche ».

- `turbineNeeds.js` (`buildNeeds`) : `sl.prete` (turbine prête ou sortie du stock + roue + injecteur) → écart ramené à 0, plus de retard ; `n.allReady` quand tous les emplacements restants sont prêts.
- `TurbinesHub.js` : tonalité `late` (hachures `T.red100` / `T.info100`, bord rouge) pour une turbine allouée dont la fin est après le besoin, détail « N j après le besoin », légende « allouée en retard » ; colonne de date teintée selon l'urgence (`SOON_D` = 30 j : En retard / Bientôt / Dans les temps / Prêt / Installé) ; « prêt, à installer » ; filtre Toutes / 100 kW / 20 kW (clé `localStorage` `enogia_nd_gamme`).
- `public/icon.svg` : flamme blanche ; `logo192.png`, `logo512.png`, `favicon.ico` régénérés.
- Maquettes (non codées) : `v533-fiche-projet.html` (fiche projet et page 1 du rapport) et `v533-cr-turbines.html` (CR hebdomadaire des turbines en PDF).
- Clé `localStorage` : `enogia_nd_gamme`.
- Fichiers : src/turbineNeeds.js, src/components/TurbinesHub.js, public/icon.svg, public/logo192.png, public/logo512.png, public/favicon.ico.

## V534 — Fiche projet multi-ORC et page 1 du rapport ; CR turbines de la semaine

Demandé : « Go les deux » (maquettes `v533-fiche-projet.html` et `v533-cr-turbines.html`).

- `WeeklyPoint.js` réécrit : `groupOf` (machines d'un projet qui partagent le point, sans celles en `pointSolo`), `viewData` (projet entier ou machine : prochain départ, production moyenne, composants Achats sans doublon, cash, livrables, ce qui a bougé), `WeeklyPoint` (barre de la semaine, coup d'œil : voyants sur fond `T.navy900`, 4 chiffres, `Frise` par machine ; mot, actions, risques ; 4 petits cadrans ; `MachinesTable`), `FicheHistory`, `WeekFill` / `WeekPanel` (5 parties ; actions et mitigations fusionnées sur les machines du projet ; `scope` par élément ; `feuxScope` ; écrit dans chaque machine par `savePjMetaMulti`), `weekReport` (données de la page 1 du rapport). Risques : `level` élevé / moyen / faible.
- `ManagerFiche.js` : rangée « Tout le projet / PJ482-1 / … » dans l'en-tête, onglets Point / Historique / Fiche projet, `FicheRead` (lecture, « Modifier » par bloc ouvre l'éditeur existant), case « point séparé » par machine (`meta.pointSolo`).
- `cdpPptx.js` : `weekSlide` (voyants, 4 chiffres, mot et décision, actions, risques, frise, ce qui a bougé) ; `slidesForPj` = page 1 + annexes si cochées (`annexCount`). `CdpReport.js` : calcule le point de chaque projet (`weekReport`), une seule page 1 par projet à point commun, case « Ajouter les annexes » (clé `localStorage` `enogia_cdp_annex`). Test `src/reports/cdpWeek.test.js`.
- Turbines : `src/turbineCr.js` (`crSnapshot`, `crChanges`, `crHtml`) ; la première ouverture de la semaine par une personne qui peut modifier enregistre la photo dans `planning/prodTurbines.crSnaps["AAAA-SS"]` (12 semaines) ; bouton « CR de la semaine » (PDF à imprimer, valeurs échappées). Test `src/turbineCr.test.js`. L'envoi automatique par e-mail du lundi demandera une fonction serveur (non faite).
- Clés `localStorage` : `enogia_cdp_annex`.
- 422 tests.
- Fichiers : src/components/WeeklyPoint.js, src/components/ManagerFiche.js, src/reports/cdpPptx.js, src/components/CdpReport.js, src/reports/cdpWeek.test.js, src/turbineCr.js, src/turbineCr.test.js, src/components/TurbinesHub.js, src/demo/demoPages.js.

## V535 — Rapport avec aperçu, liste de colisage du CdP, documents MES, semaine plus visible

Demandé : « le rapport PowerPoint ne s'ouvre pas après téléchargement, utile d'avoir une preview », « le bouton remplir la semaine doit être plus visible », « pourquoi dans Historique j'ai le formulaire des actions, retards et fil de commentaires », « la fenêtre doit prendre toute la hauteur », « documents de MES / pré-MES : envoyé, reçu rempli et signé à telle date et tel emplacement réseau », « couleur uniquement sur le texte » (turbines), « enlever Bilan de fin de PJ », « liste de colisage : ajouts par le CdP ORC, format Excel de la checklist interne départ ».

- `cdpPptx.js` : `safeDeck` / `cleanText` — chaque texte d'une diapositive perd les caractères interdits en XML (tabulation verticale d'Excel, caractères de contrôle) et les emoji coupés ; les cotes NaN ou négatives sont ramenées à 0. Le fichier généré avec les données de démonstration est valide (XML, relations, médias contrôlés) : la panne n'a pas pu être reproduite, ce filtre traite les causes connues. `CdpReport.js` : fenêtre élargie, `SlidePreview` (aperçu 16:9 de la page 1 du projet choisi).
- `WeeklyPoint.js` : barre de la semaine teintée orange avec un grand bouton tant que la semaine n'est pas validée ; fenêtre de la semaine pleine hauteur (`calc(100dvh - 24px)`, 1 320 px).
- `ManagerFiche.js` : Historique sans éditeurs d'actions / mitigations ni fil de commentaires ; « ＋ Déclarer un retard » ouvre le formulaire ; code mort retiré (`ItemsSection`, `CommentComposer`, fil).
- `ColisageDialog.js` (nouveau) : liste de colisage = la machine + `meta.colisage` [{ id, desc, ref, qty }] ; ajout / modification par le chef de projet ORC (ou le propriétaire) ; export Excel au format « Checklist interne départ » (OP002-DP004 : titre, date, Description · Supplier reference · Quantity · Check ENOGIA, « Controlled by »), sans signatures. `RowDetail.js` : « Bilan de fin de PJ » retiré, « Liste de colisage » ouvre l'éditeur.
- `MesDocs.js` (nouveau) : passeport ORC, chapitre MES et SAV — Questionnaire pré-MES et Document de MES : envoyé au client (date, qui), reçu rempli et signé (date, qui, emplacement réseau) ; `planning/machines.pass[pj].mesDocs` ; rappel dans « À traiter » du passeport à partir des tests.
- `TurbinesHub.js` : plus de fond teinté sur la colonne de date ; le texte sous la date porte l'état (En retard / Bientôt / Dans les temps…) en couleur.
- Maquettes (non codées) : `v535-fiche-projet.html` (une vue par onglet, rail de jalons, Historique en lecture, bloc ouvert en édition, fenêtre pleine hauteur), `v535-gantt-calendrier.html` (audit + 2 pistes chacun), `v535-fiche-pj-roles.html` (CdP ORC, CdP EPC et autres, responsable atelier), `v535-widgets.html` (carte en visite automatique, transport dessiné et animé, animations).
- Aucune nouvelle clé `localStorage`. 423 tests.
- Fichiers : src/reports/cdpPptx.js, src/reports/cdpWeek.test.js, src/components/CdpReport.js, src/components/WeeklyPoint.js, src/components/ManagerFiche.js, src/components/ColisageDialog.js, src/components/RowDetail.js, src/components/MesDocs.js, src/components/PassportBook.js, src/components/TurbinesHub.js, src/styles.css.

## V536 — Fiche projet : rail des jalons, Historique en fil des semaines, modification sur place

Demandé : « Toutes, reco incluse » (maquette `v535-fiche-projet.html`).

- `WeeklyPoint.js` : `Rail` (8 jalons : commande T0, arrivée, début prod., tests, fin des tests, départ, MaD contractuelle avec marge, livraison contractuelle ; prévu / initial / écart ; le jalon en cours suit le dernier jalon passé ; tableau par machine pour un projet multi-ORC) à la place de la frise ; `FicheHistory` réécrite (fil des semaines lu depuis `weeks`, voyants changés avec leur commentaire, actions faites / ajoutées dans la semaine, évolution, colonne de droite `aside` + « Actions et risques clos » sur 30 jours) ; fenêtre de la semaine : colonne gauche (déjà à jour + voyants) collée, colonne droite (mot, actions, risques, décision).
- `ManagerFiche.js` : les retards passent dans la colonne de droite de l'Historique ; dans Fiche projet le bloc modifié s'ouvre en tête avec un liseré et « Fermer », la carte lue correspondante se masque ; « Équipe et client » ouvre l'éditeur des chefs.
- `styles.css` : `enogiaRail` (remplissage du rail), fil des semaines sur petit écran.
- Aucune clé `localStorage`.
- Fichiers : src/components/WeeklyPoint.js, src/components/ManagerFiche.js, src/styles.css.

## V537 — Gantt en couloirs nets, calendrier du mois en barres continues

Demandé : « Toutes, reco incluse » (maquette `v535-gantt-calendrier.html`, pistes Gantt A et Calendrier A).

- `GanttView.js` : lignes de 52 px ; colonne « Projet · départ · écart » (`PjPlate`, nom du projet, date de départ, pastille d'écart vert / orange / rouge) ; étape écrite dans la barre quand elle a la place (`inkOn`) ; planning initial en pointillé au-dessus (arrivée → départ initial) ; un seul repère, le losange du départ avec sa date ; losange d'arrivée retiré ; aujourd'hui = trait atténué + « auj. jj/mm » ; zoom Trimestre / Semestre / Année (`fitDays`) à la place de − / + (Ctrl + molette reste) ; bande des semaines et traits des semaines seulement à partir de 12 px par jour ; légende : production, tests, packaging, planning initial, départ.
- `CalendarMonth.js` (vue mois, ordinateur) : par semaine, les jalons dans la case du jour, puis une ligne par PJ avec des barres continues (production, au banc) sur les jours concernés ; 8 lignes au plus, « + N autres PJ » ; plus de « Production » répété ni de « + N autres » par jour. Le téléphone garde sa vue par jour.
- Aucune clé `localStorage`.
- Fichiers : src/components/GanttView.js, src/components/CalendarMonth.js.

## V538 — Fiche d'un PJ selon le rôle

Demandé : « Toutes, reco incluse » (maquette `v535-fiche-pj-roles.html`).

- `RowDetail.js` : vue choisie par le rôle (`ctx.myRole`) — `cdp` (propriétaire, admins, rôles chef de projet et direction, chef ORC du PJ), `atl` (rôle atelier), `info` (les autres) ; en-tête commun + 3 chiffres (`big3`) ; `RoleSec` / `RoleLine` ; CdP : « À traiter » (`todo`), voyants, mot de la semaine ou dernier commentaire ; autres : « Où en est la machine » (`whereIs`) et contact ; atelier : jours de production (`ctx.noProd`) et « Pas de production aujourd'hui » ; les onglets (Résumé, Tests, Turbine, Achats, Cash, Commentaires) passent sous « Tout le détail » (`showAll`) ; sous-étapes affichées au clic sur le ruban (toujours pour l'atelier) ; actions selon la vue.
- `App.js` : `PjDialogCtx` reçoit `myRole`, `isOwnerMe` et `noProd` (liste et bascule des jours sans production, `setProductionExclusionDays`).
- Galerie : `?role=cdp|autre|atelier` sur la page « Fiche d'un PJ ».
- Aucune clé `localStorage`.
- Fichiers : src/components/RowDetail.js, src/App.js, src/demo/demoPages.js.

## V539 — Widgets : carte en visite des régions, transports dessinés et animés, arrivée en cascade

Demandé : « Toutes, reco incluse » (maquette `v535-widgets.html`).

- `PjWorldMap.js` : `REGIONS` / `regionOf` ; visite automatique des régions qui ont des machines (`flyToBounds`, 6 s, vol de 1,2 s), surimpression (région, nombre de PJ, pays), points des régions (clic = la région, la visite s'arrête ; « reprendre »), arrêt au survol, aucune visite si « réduire les animations » ; carte plus haute (260 / 340 px) ; couleurs par jetons.
- `RoleHome.js` : `TrackSteps` réécrit — piste teintée par mode (`MODE_TONE`), trajet en pointillé, part parcourue, départ et arrivée, `Vehicle` (camion, cargo, avion dessinés), 5 étapes dessous ; ancien glyphe retiré ; `sec` ajoute `enogia-wcard` (arrivée en cascade, 70 ms d'écart).
- `styles.css` : `enogia-veh2-*` (roule, tangue, plane, seulement en route), `enogia-wcard` / `enogiaWIn`, arrêt si `prefers-reduced-motion`.
- Règle des animations continues élargie (CLAUDE.md, V522 → V539).
- Aucune clé `localStorage`.
- Fichiers : src/components/PjWorldMap.js, src/components/RoleHome.js, src/styles.css.

## V540 — Turbines en pastilles, pôles et tri des personnes, Finance, une vidéo par rôle

Demandé : retours du 24/11 (TURBINES, PANEL GAUCHE, ACCÈS et RÔLES, FINANCE, RÉGLAGES).

- `TurbinesHub.js` : onglet « Besoins Prod et SAV » ; compte des prêtes = turbines libres de `buildNeeds` (`free`, disponibles, non livrées) ; pastilles rondes (`badgeDot` info / bad) ; bouton et fenêtre « Importer des données (JSON) » retirés. `PlanSwitch.js` : `badgeDot`, `badgeTitle`. Menu (`access.js`, `App.js`) renommé.
- Menu : l'épingle n'est plus qu'une icône (36 px, texte en infobulle et pour les lecteurs d'écran).
- `raiPoles.js` : nouveaux pôles + `POLE_ALIAS` / `poleName` (anciens pôles relus sous leur nouveau nom) ; `PeopleRoles.js` : tri Nom / Rôle / Pôle, rôles en ordre alphabétique.
- Finance : `PageHead` « Finance » (même nom que le menu), plus de titre dans le tableau (`public/cashin.html`, `CASHIN_PAGE_VERSION` 540).
- `TutoVideo.js` : `profiles.tutoVideos[rôle]` + `tutoFor` (repli sur la vidéo « Tout le monde ») ; réglage par rôle dans Réglages › Nouveautés.
- `DigestPanel.js` : réglage du résumé du matin retiré ; s'il est encore actif, un seul bouton « Arrêter l'envoi ». La fonction serveur reste déployée tant que vous ne la retirez pas.
- Maquettes (non versionnées) : `v540-menu.html`, `v540-passeport.html`, `v540-objectifs-atelier.html`, `v540-cotech.html`.
- Aucune clé `localStorage`.
- Fichiers : src/components/TurbinesHub.js, src/components/PlanSwitch.js, src/access.js, src/App.js, src/needsView.test.js, src/raiPoles.js, src/components/PeopleRoles.js, src/components/CashInTab.js, public/cashin.html, src/cashinData.js, src/components/TutoVideo.js, src/components/DigestPanel.js, src/components/ManagerPanel.js.

## V541 — Menu en icônes, objectifs de la semaine de l'atelier, Passeport ORC page 1 résumé

Demandé : « Menu : A », « Objectifs : OK », Passeport « pas mal mais doucement sur les emoji ; les images des machines du site ENOGIA à la place du schéma » (maquettes `v540-menu.html`, `v540-objectifs-atelier.html`, `v540-passeport.html`).

- `App.js` : pied du menu = une rangée d'icônes (Écran atelier, clair / sombre en un clic, Apparence, épingle), en colonne quand le menu est replié ; `ThemePicker.js` : bouton icône de 36 px.
- `src/atelierGoals.js` (nouveau) : `planning/atelierGoals` = `{ w: { "AAAA-Wss": [{ id, t, pj, due, done }] } }`, 5 objectifs au plus, `useAtelierGoals`, `weekKey`. `components/AtelierGoals.js` : cadran (ajouter, cocher, retirer avec « Annuler », reprendre ceux non atteints de la semaine passée). `RoleHome.js` : cadran `objectifs` (à ajouter à la disposition du rôle atelier depuis « Ajouter un cadran… »). `WorkshopScreen.js` : diapositive « Nos objectifs · semaine N » en tête. `firestore.rules` : écriture par le rôle atelier et les admins — **à déployer** (`firebase deploy --only firestore:rules`).
- `PassportBook.js` : page 1 refaite — bandeau (plaque, gamme, drapeau, pays, client, CdP, état, prochaine étape, 4 chiffres, actions) avec l'image de la machine de la gamme (`public/img/orc/orc-10|40|100|180|1mw.png`, reprises de enogia.com), frise de 7 jalons (commande, fiche de lancement de fab à J-14, arrivée du skid, production, tests, départ, MES ; icônes, clic = la page), « Ce qu'il reste à faire » (nouvelle ligne : fiche de lancement de fab à remplir 2 semaines avant l'arrivée), carte J-14 avec photos du skid, dates clés. Le bandeau des 6 phases et « Dernières modifications » quittent la page 1 (Historique reste en dernière page). `styles.css` : `pb-hero`, `pb-frise`, `pb-ms`, `pb-fabcard`, `pb-keyd`.
- Aucune clé `localStorage`.
- Fichiers : src/App.js, src/components/ThemePicker.js, src/atelierGoals.js, src/components/AtelierGoals.js, src/components/RoleHome.js, src/components/WorkshopScreen.js, firestore.rules, src/components/PassportBook.js, src/styles.css, public/img/orc/.

## V542 — CoTech : sujets, validation, séances et actions dans le Cockpit

Demandé : « Cotech : OK » (maquette `v540-cotech.html`, colonnes reprises des onglets Cotech et Suivi des actions du tableur).

- `src/cotech.js` (nouveau, testé) : modèle `planning/cotech` = `{ sessions, topics, actions }` ; numéros `CT_0xx` (donné à la validation) et `ACT-0xx` ; statuts des sujets (À valider, GO, Renvoyé, Refusé, Clos) et des actions (À faire, En cours, Fait, Bloqué) ; séance suivante 14 jours après la dernière ; `actionFlags` (en retard, sans date, pas à jour depuis 10 j) ; `cotechAlerts` (3 jours avant une séance : toutes mes actions ouvertes ; valideur : sujets à valider) ; `editAction` (la première date reste dans `due0`, un changement de date demande un commentaire, historique).
- `useAppData.js` : `useCotech` ; `appDocs.js` : `COTECH_DOC_REF` ; `firestore.rules` : écriture par toute personne connectée — **à déployer**.
- `components/CotechPage.js` (page chargée à la demande) : en-tête, bandeau de rappel, séances (prochaine en évidence), onglets Sujets (filtre par statut), À valider (valideurs : priorité, séance, Valider / Renvoyer / Refuser avec « Annuler »), Séances (ordre du jour, ajout de la séance suivante, date modifiable), Actions (mes actions / toutes, date initiale, à surveiller, dernier mot) ; fenêtres Proposer un sujet (porteur, pôle, date et statut remplis seuls), Sujet (détail, réglages des valideurs, « Confier l'action » à une personne), Action (statut, date, commentaire, historique).
- Droits : profil `cotech` dans Personnes et rôles (« CoTech : propose » = manager, « CoTech : valide » = valideur) ; le propriétaire valide toujours. `profiles.js` : `profileOf` renvoie `cotech`.
- `App.js` : menu Pilotage › CoTech (nombre = mes actions à mettre à jour + sujets à valider), rappels dans la cloche. `RoleHome.js` + `components/CotechMine.js` : cadran « Mes actions CoTech » (à ajouter aux dispositions par rôle). Galerie : page « CoTech » (données en mémoire).
- Passeport : photos du skid = étape « Réception du skid » (`recep`). Fiche d'un PJ : clé en double corrigée (atelier).
- Pas d'import du tableur : à faire après accord.
- Aucune clé `localStorage`.
- Fichiers : src/cotech.js, src/cotech.test.js, src/useAppData.js, src/appDocs.js, firestore.rules, src/components/CotechPage.js, src/components/CotechMine.js, src/components/RoleHome.js, src/components/PeopleRoles.js, src/profiles.js, src/App.js, src/pageBackdrop.js, src/demo/demoPages.js, src/components/PassportBook.js, src/components/RowDetail.js.

## V543 — CoTech : import du tableur ; Achats : ORC à faire livrer à l'atelier

Demandé : « Oui importe les sujets et actions (je me chargerai de mettre les responsables) » ; « un widget pour les achats pour leur dire qu'ils doivent faire livrer des ORC à l'atelier en fonction de l'ordo, avec un bouton pris en compte ».

- CoTech : `cotech.js` — statut « À présenter », type « Deep stuff », priorités P1 à P5, `importPatch` (n'ajoute que les éléments absents, jamais d'écrasement ; testé) ; `useCotech` renvoie aussi `merge`. `CotechPage.js` : bouton propriétaire « Importer le tableur (fichier JSON) » (onglet Séances, confirmation), choix de la personne d'une action par un valideur (« Confiée à », noté dans l'historique avec le nom du tableur), filtre « Sans personne ».
- Le fichier d'import est fait hors du dépôt (`maquettes-design/cotech-import.json`, dossier ignoré, vraies données) par `maquettes-design/cotech-import-build.js` : 21 sujets (CT_001 à CT_021), 23 actions (ACT-001 à ACT-023), séances N°1 (29/10) et N°2 (12/11) ; échéances « W46 » → vendredi de la semaine ; commentaires → historique ; une action sur « CT_013, CT_014 » est rattachée au premier.
- Achats : `src/livAtelier.js` (testé) — machines pas encore à l'atelier (état avant Montage méca) dont l'arrivée au planning tombe dans les 6 semaines ou est dépassée ; `planning/achats.livAtelier[pj] = { date, at, by }` ; si la date d'arrivée change, la prise en compte est redemandée. `components/LivAtelierCard.js` + cadran `livAtelier` de `RoleHome.js` (à ajouter à la disposition du rôle Achats) ; `achatsApi` passé par App et HomeView aux personnes qui peuvent modifier Achats ; « Annuler » dans le message.
- Aucune clé `localStorage`.
- Fichiers : src/cotech.js, src/cotech.test.js, src/useAppData.js, src/components/CotechPage.js, src/livAtelier.js, src/livAtelier.test.js, src/components/LivAtelierCard.js, src/components/RoleHome.js, src/components/HomeView.js, src/App.js.

## V544 — Kit « Production atelier »

Demandé : « Fais un kit pour qu'une autre personne avec son propre Claude développe une grosse partie production. Je dois lui envoyer le kit et que ça le bloque pour rien casser sur le site ».

- `components/ProdAtelier.js` (nouveau) : page entre les repères DÉBUT PAGE / FIN PAGE (échangée par kit) — onglets À l'atelier, Arrivées (6 semaines), Tâches (collection `taches`, suppression annulable) ; exports `ProdAtelier`, `atelierRows`, `ATELIER_ETATS`. Après FIN PAGE, partie du site seulement : `ProdAtelierAccess` (liste d'accès, propriétaire).
- `src/prodAtelierSafe.js` (nouveau) : `safeItem` (collection et identifiant simples, JSON pur, 50 ko et 8 niveaux au plus, `access` / `updatedAt` / `updatedBy` refusés) et `frozenRows` (planning en copie gelée, champs utiles seulement).
- `useAppData.js` : `useProdAtelier` (chaque écriture filtrée, élément remplacé en entier) ; `appDocs.js` : `PRODAT_DOC_REF` ; `firestore.rules` : `prodAtelier` écrit par le propriétaire et les adresses de sa liste, la liste ne change que par le propriétaire — **à déployer**.
- `App.js` : menu Opérations › Production atelier (propriétaire + liste d'accès), page dans un `PageGuard`, `api` réduite à put / del / setParams.
- Kit : `npm run kit:production` → `kit-production/` (ignoré par git) : `ProdAtelier-kit.jsx` (thème, en-tête, icônes, garde-fous et planning gelé recopiés, données fictives), `Consignes-pour-Claude.md` (`scripts/prodatelier-consignes.md`), `Marche-a-suivre.md` (`scripts/prodatelier-marche-a-suivre.md`).
- Import : `npm run import:production -- "<fichier>" [--dry] [--force]` (`scripts/prodatelier-import.js`) — refuse import / require / export default, accès au navigateur et au stockage, appels extérieurs et adresses http, HTML injecté, eval, accès à la base, autre chose que `api.put/del/setParams`, clés réservées, écriture dans `rows` ou `doc`, exports retirés, page de plus de 400 ko, kit périmé ; puis build et tests de la page, ancienne page remise si l'un échoue (vérifié avec un retour volontairement cassé).
- Tests : `src/prodAtelier.test.js` (règles de la page, garde-fous, contrôle de l'import). Galerie : page « Production atelier ».
- Aucune clé `localStorage`.
- Fichiers : src/components/ProdAtelier.js, src/prodAtelierSafe.js, src/prodAtelier.test.js, src/useAppData.js, src/appDocs.js, firestore.rules, src/App.js, src/pageBackdrop.js, src/demo/demoPages.js, scripts/prodatelier-kit.js, scripts/prodatelier-import.js, scripts/prodatelier-consignes.md, scripts/prodatelier-marche-a-suivre.md, package.json, .gitignore.

## V545 — Gantt au jour près, calendrier en agenda, Passeport en fenêtres centrales, SKID ORC à livrer, corrections

Demandé : retours du 24/11 (pastille de l'onglet, widgets, Finance, Passeport, Liste, Gantt, Calendrier, fiches projet, CODIR).

- `favicon.js` : toutes les icônes d'onglet retirées puis une neuve posée à chaque changement (Chrome gardait `favicon.ico`) ; pastille de l'application installée (`navigator.setAppBadge`).
- `CashInTab.js` : sous-titre sans « Cash in » (le titre de la page Cash in avait disparu en V540 ; la bêta n'était peut-être pas redéployée).
- `ColisageDialog.js` : couche 2100 (au-dessus de la fiche d'un PJ, 2000).
- `App.js` : bandeau de chiffres (`DashboardSummary`) retiré de la Liste. `TableView.js` : « RAI ! » avec un halo qui revient (`e-rai-alert`, transform / opacity, immobile si « réduire les animations »).
- Accueil : cadran « SKID ORC à faire livrer à l'atelier » — l'arrivée passée au planning retire la ligne (`livAtelier.js`), la prise en compte replie la ligne en historique avec une coche animée (`e-liv-done`). Objectifs de la semaine : `who` (équipe ou personne, liste proposée) et `pjs` (plusieurs PJ, « 512, 518 ») ; `pjsOf` lit les anciens objectifs à un PJ ; écran atelier mis à jour.
- `GanttView.js` : jours sans production dessinés dans la barre (à sa hauteur, sous le texte, seulement pendant la production) ; écart sur l'initial en petit texte (rouge au-delà de 10 j) ; zoom « Mois » avec la bande des jours et les week-ends grisés ; « Aujourd'hui » centre le repère dessiné (le calcul tombait à côté au zoom Mois).
- Calendrier : vue « Agenda » (`CalendarAgenda`, maquette v535 Calendrier B) — 4 semaines, événements par jour, jauge des PJ en production, jours sans événement regroupés ; ‹ › par semaine. Galerie : « Calendrier · agenda ».
- Passeport : page 1 « Synthèse » (ex-Dossier) ; saisie en fenêtre centrale dans un portail avec pictogramme au trait (`Picto`, `pictoOf`) au lieu de la feuille par le bas ; source = point de couleur + un mot (`SRC_SHORT`), détail en infobulle ; pictogramme en tête de chaque page.
- Fiche projet : cadre Finance en modification en trois colonnes qui remplissent la largeur (`enogia-fin3`) ; `Cols` / `Col` retirés.
- CODIR : l'aperçu prend le focus et défile lui-même si la molette ou le clavier ne le font pas. Galerie : « Rapport CODIR ».
- CoTech : sujets et actions du tableur importés dans la base de production (bouton d'import, à la demande de Gabriel).
- Maquettes (non versionnées) : `v545-rapports.html` (PowerPoint CdP, PDF CODIR), `v545-pages.html` (configurations des PJ, client / NOBO, carte, fiche multi-ORC).
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js, src/components/CashInTab.js, src/components/ColisageDialog.js, src/App.js, src/components/TableView.js, src/styles.css, src/livAtelier.js, src/livAtelier.test.js, src/components/LivAtelierCard.js, src/components/RoleHome.js, src/atelierGoals.js, src/atelierGoals.test.js, src/components/AtelierGoals.js, src/components/WorkshopScreen.js, src/workshopScreen.test.js, src/components/GanttView.js, src/components/CalendarMonth.js, src/components/CalendarView.js, src/components/PassportBook.js, src/components/ManagerFiche.js, src/components/CodirReport.js, src/demo/demoPages.js.

## V546 — Chiffre rouge sur l'onglet, client et NOBO en initiales, carte claire, Finance sans double titre

Demandé : « la pastille de l'onglet n'est pas lisible : uniquement le chiffre en rouge, animé » ; « Client NOBO : B (initiales rondes), NOBO d'une autre couleur, le rouge est réservé aux urgences (jaune) » ; « carte claire mais qu'on puisse reconnaître les pays » ; « toujours la présence de CASH IN ».

- `favicon.js` : le chiffre seul, rouge cerné de blanc, en grand sur le logo ; deux pulsations quand il augmente (immobile si « réduire les animations »).
- `pjMeta.js` : `PresenceChip` en initiales rondes qui se chevauchent (C bleu acier, N jaune `#E8B023`, texte `inkOn`), date la plus proche à côté ; NOBO passe du rouge au jaune (`PRESENCE_META`) ; `ShieldIcon` retiré.
- `PjWorldMap.js` : fond CARTO clair (sombre en mode sombre) avec noms et frontières des pays ; épingle = nombre de PJ (`e-pjmap-pin`), sans drapeau ni halo ; plus de visite automatique (maquette A).
- `App.js` : la page Finance n'a plus l'en-tête générique « Cash in » en plus du sien.
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js, src/pjMeta.js, src/components/PjWorldMap.js, src/App.js, src/styles.css.

## V547 — Passeport ORC : configurations de tous les PJ sur une page

Demandé : « Page configuration : OK » (maquette `v545-pages.html`, option A + bandeau B).

- `src/passportConfigs.js` (nouveau, testé) : `configColumns` (Électrique : tension, fréquence, neutre ; Turbine : roue, injecteur, bouchés ; Composants : ceux de la fiche de lancement de fab hors achats ; Logiciel et fiche : software, état de la fiche), `configRows` (valeur, référence de la gamme, écart `offRef`), `distribution`.
- `components/PassportConfigs.js` (nouveau) : filtres gamme / état / écarts seulement, bandeau de répartition (tension, roue, premiers composants), table à en-têtes groupés et première colonne collés, « ≠ » surligné sur un écart (référence en infobulle), « ? » pour une fiche non remplie, export Excel (`xlPrint`, écarts surlignés avec note) ; clic = le passeport du PJ.
- `MachinePassport.js` : onglet « Configurations » ; `PassportView` reçoit `pick0` (PJ ouvert depuis Configurations).
- Aucune nouvelle donnée : tout est lu dans `planning/machines` (fiches de lancement de fab, réglages du passeport).
- Clé `localStorage` : `enogia_mach_sub` accepte « conf ».
- Fichiers : src/passportConfigs.js, src/passportConfigs.test.js, src/components/PassportConfigs.js, src/components/MachinePassport.js.

## V548 — Fiche projet multi-ORC : une vraie fiche « Tout le projet »

Demandé : « Multi ORC : OK » (maquette `v545-pages.html`, partie 4).

- `ManagerFiche.js` : avec « Tout le projet », les onglets portent « PJ461 · tout le projet » (plus « PJ461-1 ») ; nouvel onglet **Machines** (plaque, étape, départ, écart sur l'initial, S/N, point commun ou séparé ; clic = la fiche de la machine) ; dans Fiche projet, un bandeau dit quelle machine est affichée et renvoie vers Machines. Le Point et l'Historique restaient communs (V534) : « Remplir la semaine » écrit pour toutes les machines en point commun.
- Aucune clé `localStorage`.
- Fichiers : src/components/ManagerFiche.js.

## V549 — Rapports : PowerPoint du chef de projet et PDF CODIR redessinés

Demandé : « code les 2 pages » (maquette `v545-rapports.html` ; « plus de liberté, tu peux sortir du thème ENOGIA » ; « une page par projet (multi-ORC compris), PDF de qualité premium CODIR »).

- `reports/cdpPptx.js` : `weekSlide` réécrit — papier chaud, bandeau bleu nuit (semaine, CdP, projet et pays, plaques des machines, état global), voyants teintés à gauche, au centre le mot de la semaine, actions et risques puis la décision attendue (signal orange), à droite les chiffres en grand (départ et écart, production avec barre, composants, cash), en bas le rail des jalons avec aujourd'hui et le départ initial ; les blocs vides disparaissent ; police Segoe UI (présente sur les PC) ; texte modifiable. Exemple fictif : `maquettes-design/v549-exemple-rapport-cdp.pptx` (non versionné).
- `components/CdpReport.js` : aperçu de la page 1 au même dessin.
- `components/CodirReport.js` : les PJ choisis sont regroupés par projet (`projectsOf`, base du PJ) ; synthèse (`SummaryPage2`) : 4 chiffres, projets par niveau de risque (une ligne par projet), « À décider aujourd'hui » repris des décisions des fiches (reformulables avant l'export) ; une page par projet (`ProjectPage`) : bandeau (CdP, pays, verdict, départ et écart), situation (mot de la semaine), décision attendue, risques et actions, 4 chiffres, voyants, une ligne par machine sur le même calendrier (8 au plus). Page de garde et page de contact inchangées. Anciennes pages retirées.
- Aucune clé `localStorage`.
- Fichiers : src/reports/cdpPptx.js, src/components/CdpReport.js, src/components/CodirReport.js.

## V550 — Planificateur : tâches enchaînées, banc automatique, aperçu avant publication ; CoTech depuis Excel

Demandé : « Planificateur : quand je mets à jour la tâche de production ça doit aussi agir sur la tâche de tests (déplacement en live) ; le choix du banc doit se faire automatiquement ; quand je change la date d'arrivée, tout doit se mettre à jour mais les durées ne changent jamais ; créer une preview avant publication pour voir les impacts » ; « dans le tableau configuration, rajouter les noms des PJ » ; « je ne vois pas les actions et les sujets dans le CoTech (rajouter un bouton pour intégrer les données en Excel) ».

- `planner/engine.js` : `chainPins` — seule la première tâche d'un PJ (l'arrivée) garde une date imposée ; chaque autre date imposée devient le décalage du lien avec la tâche d'avant (lien créé s'il manque), calculé pour garder exactement les mêmes dates (une date imposée un jour non ouvré est gardée). `autoBench` — banc libre le plus tôt (`splitBenches`, ordre de passage suivi si la règle est active), sauf `plan.autoBanc === false`. `normalizePlan` = les deux ; `plan.chained` marque le brouillon converti.
- `planner/Planner.js` : conversion une fois au chargement, puis `normalizePlan` à chaque modification (`apply`, propositions acceptées) et pendant le glisser (aperçu en direct). Bancs d'essai : case « Choisir le banc automatiquement » ; choisir un banc ou « Passer avant » à la main coupe l'allocation automatique ; « Allouer automatiquement » la rallume. Bouton « Voir et publier ».
- `planner/PublishPreview.js` (nouveau) : dans la fenêtre « Aperçu avant publication », une ligne par PJ changé : frise du planning actuel (gris) et du brouillon (couleurs d'étape), départ et écart en jours, trié par écart.
- `cotechSheet.js` (nouveau, testé) : lit le tableur CoTech en .xlsx (lignes CT_… = sujets, ACT-… = actions, colonnes dans l'ordre du tableur ; séances « N°2 12/11 », échéances W48 ou jj/mm/aaaa) → fichier d'import, puis `importPatch` (ajouts seulement). `CotechPage.js` : bouton « Importer le tableur (Excel) » dans l'en-tête (propriétaire), .xlsx ou .json.
- `PassportConfigs.js` : nom du projet à côté de la plaque ; colonne « Projet » dans l'export Excel.
- Note : la CoTech de production contient bien les 21 sujets et 23 actions ; sur la bêta, il faut d'abord « Copier la production vers la bêta » ou importer le fichier Excel.
- Aucune clé `localStorage`.
- Fichiers : src/planner/engine.js, src/planner/Planner.js, src/planner/PublishPreview.js, src/planner/bench.test.js, src/cotechSheet.js, src/cotechSheet.test.js, src/components/CotechPage.js, src/components/PassportConfigs.js.

## V551 — CoTech : import Excel par titres de colonnes, types Quick win / Deep stuff ; icône d'onglet comme Gmail

Demandé : « l'import des actions c'est nimp, c'est interverti entre le quoi et le qui » ; « dans le type il doit y avoir quick win ou deep stuff » ; « la notification sur l'icône n'est pas belle du tout, la mettre comme Gmail (l'icône de base plus grand) ».

- `cotechSheet.js` : `headerMap` — la ligne de titres (au moins 3 titres reconnus avant la première ligne CT_ / ACT-) donne la colonne de chaque champ (qui, quoi, échéance, statut, commentaire, CoTech, sujet ; pour les sujets : priorité, type, statut, sujet, gamme, porteur…) ; l'ordre du tableur ne sert qu'à défaut ; type ramené à Quick win / Deep stuff.
- `cotech.js` : `TOPIC_TYPES` = Quick win, Deep stuff ; `typeOf` ; `importPatch` corrige aussi les éléments déjà là : une action venue du tableur (`by` = « Tableur CoTech ») reprend son texte et son porteur du fichier, un sujet son type ; personne choisie, statut et historique gardés (`n.fixed`).
- `CotechPage.js` : message de confirmation et d'import avec les corrections.
- `favicon.js` : pastille ronde rouge en haut à droite (nombre blanc, « 99+ » au-delà), cerclée du bleu nuit du fond ; respiration plus douce. `public/icon.svg` : flamme agrandie.
- Pour réparer les actions déjà importées à l'envers : réimporter le même fichier Excel.
- Aucune clé `localStorage`.
- Fichiers : src/cotechSheet.js, src/cotechSheet.test.js, src/cotech.js, src/cotech.test.js, src/components/CotechPage.js, src/favicon.js, public/icon.svg.

## V552 — Icône d'onglet : pastille blanche, nombre noir

Demandé : « je ne souhaite pas avoir la pastille en rouge mais plutôt blanc noir ».

- `favicon.js` : pastille blanche (#FFFFFF) cerclée du bleu nuit du fond, nombre bleu nuit très sombre (#03131F) ; même forme et même place qu'en V551.
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js.

## V553 — Icône d'onglet : pastille en bas à droite

Demandé : « mettre la pastille du logo en bas à droite ».

- `favicon.js` : centre de la pastille en bas à droite (362, 362 sur 512) ; couleurs de la V552 (blanche, nombre noir).
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js.

## V554 — Icône d'onglet : chiffre blanc cerné de noir, sans pastille

Demandé : « sans le rond mais faire un liseré noir (contour) avec un chiffre en blanc ».

- `favicon.js` : plus de pastille ; le nombre seul, aligné en bas à droite, blanc avec un contour noir (stroke 48 sur 512, `paint-order: stroke`), taille selon le nombre de chiffres (« 99+ » au-delà) ; respiration gardée quand le nombre augmente.
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js.

## V555 — CoTech : plusieurs porteurs par action, statuts en couleur

Demandé : « on peut attribuer une tâche du CoTech à plusieurs personnes (que la liste des managers) » ; « ça manque d'animation et de couleur pour les GO, NO GO ou pour les statuts ».

- `cotech.js` : `whos` (adresses des porteurs) ; `whosOf`, `withWhos` (garde `who` = premier porteur et `whoName` = noms séparés par des virgules pour les données d'avant et les écrans), `isMine` ; `mineOf` (Mes actions, rappels de la cloche) suit tous les porteurs. Statut « Refusé » affiché « NO GO ».
- `CotechPage.js` : `WhoPicker` (puces à cocher) dans « Confier l'action » et la fiche d'une action ; choix parmi les managers du CoTech (profil `cotech` « m » ou « v » ; tout le monde si aucun n'est réglé) ; « Sans personne », droits de mise à jour et « Mes actions » suivent les porteurs. `StPill` : pastille pleine (GO / Fait vert, NO GO / Bloqué rouge, Renvoyé / En cours orange, À présenter bleu, sinon neutre) avec icône (coche, croix, horloge, alerte) et entrée animée à chaque changement (`.e-st-pop`, `--e-dur-in`, immobile si « réduire les animations »).
- Maquette (non versionnée) : `maquettes-design/v555-pastille-onglet.html` — 4 propositions pour la pastille d'onglet (point or, capsule or, flamme qui s'allume, liseré or).
- Aucune clé `localStorage`.
- Fichiers : src/cotech.js, src/cotech.test.js, src/components/CotechPage.js, src/styles.css.

## V556 — Icône d'onglet : la flamme s'anime, chiffre bleu ciel cerné de noir

Demandé : « chiffre cerné C mais tu as une idée de la couleur pour que ça ressorte bien ? » (maquette `maquettes-design/v556-icone-animee.html`, variante C).

- `favicon.js` : chiffre bleu ciel `#48CAE4` (couleur Montage élec ; pas d'or, demandé) cerné de noir, en bas à droite ; quand le nombre augmente, animation de 1,1 s image par image (toutes les 40 ms) : la flamme vacille ~0,7 s (rotation, étirement), puis le chiffre apparaît en rebondissant. Une seule fois, immobile ensuite ; aucune animation si « réduire les animations ».
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js.

## V557 — Ampoule de retour sur chaque page

Demandé : « un petit emoji ampoule en overlay sur chaque page pour faire un retour (ça va pas, bug, je souhaite améliorer) » ; maquette `maquettes-design/v557-ampoule-retour.html`, variante C (« dans le coin »), en couleur sans or.

- `FeedbackBulb.js` : ampoule jaune (verre `BULB_GLASS`, culot `T.ink700`) fixée en bas à droite, invisible tant que la souris n'est pas dans le coin (160 × 130 px, écoute `mousemove` passive : rien ne bloque les clics de la page) ; visible au clavier (focus) et, au doigt, toujours là à 50 %. Fenêtre « Un retour sur cette page » : Ça ne va pas / Bug / Idée + une phrase ; envoyé avec la page (vue et titre h1), le poste, la personne, l'heure et le type d'écran.
- Données : nouveau document `planning/retours` (`RETOURS_DOC_REF`, `useRetours`), règle Firestore : écriture par tout compte connecté — **à déployer** (`firestore.rules`).
- `RetoursPanel.js` : Manager › Réglages › **Retours** (propriétaire) — filtres À traiter / Traités / Tous, bouton « Traité » avec « Annuler ». Cloche du propriétaire : « N retours sur les pages à lire ».
- Galerie : page « Retours (ampoule) ».
- Aucune clé `localStorage`.
- Fichiers : src/components/FeedbackBulb.js, src/components/RetoursPanel.js, src/App.js, src/appDocs.js, src/useAppData.js, src/components/ManagerPanel.js, src/styles.css, src/demo/demoPages.js, firestore.rules.

## V558 — Icône d'onglet : chiffre or royal

Demandé : « Pastille couleur OR mais propose des tons différents », puis « partir sur le Or royal » (maquette `maquettes-design/v558-tons-or.html`).

- `favicon.js` : chiffre `#F4D35E` (or royal, repère du menu) cerné de noir ; animation de la flamme inchangée.
- Aucune clé `localStorage`.
- Fichiers : src/favicon.js.

## V559 — Carte des PJ dessinée dans le site

Demandé : « Widget carte ne marche pas, tu as une autre idée pour avoir une carte du monde basique ? », puis maquettes v558 / v559 (`maquettes-design/v559-carte-continents.html`), choix « Graphite + mes options ».

- `PjWorldMap.js` réécrit : plus de Leaflet ni de fonds CARTO (bloqués selon le réseau) ; carte SVG en projection équirectangulaire, données `src/worldMapData.js` (pays Natural Earth 1:110m, domaine public, via world-atlas 2.0.2 ; 85 ko, import dynamique). Palette `MAP_GRAPHITE` (theme.js) : océan noir, terres sans machine en points, pays qui ont des machines en blanc, ombre des terres, noms des pays, routes depuis Marseille (pointillés animés), épingles blanches à halo.
- Visite automatique : Monde puis chaque continent qui a des machines (6 s par arrêt, vol de 1,3 s) ; chaque arrêt cadre le continent entier (`BOX`, hors Russie et Groenland), les pays sans machine s'effacent ; onglets Monde / continents avec nombre et barre de temps ; pause au survol, « Reprendre la visite » ; immobile si « réduire les animations ».
- Étiquettes des PJ à côté des pays, en deux colonnes sur les bords (jamais de chevauchement ; « + N pays » si ça ne tient pas) ; plaque = ouvre la fiche. Taille « s » : la liste, comme avant.
- `leafletLoad.js` reste pour la carte du parc SAV ; `COUNTRY_CENTER` sert aussi à la nouvelle carte.
- Galerie : page « Carte des PJ ».
- Aucune clé `localStorage`.
- Fichiers : src/components/PjWorldMap.js, src/worldMapData.js, src/theme.js, src/styles.css, src/demo/demoPages.js.

## V560 — Carte des PJ : plus fine et au format de la carte

Demandé : « le widget carte manque de clarté et de classe, c'est trop gras ; permettre d'avoir un widget à la taille de la map ou réduire pour avoir une map bien cadrée ».

- `PjWorldMap.js` : cadre `aspect-ratio: 2.59 / 1` (format de la carte : la hauteur suit la largeur, le monde entier tient) au lieu d'une hauteur fixe ; épingles 7 px (halo 9), chiffre 8,5 px, siège 3,5 px, noms 9 px gris, routes 0,8 px plus pâles, points des terres plus petits, ombre plus légère ; étiquettes plus compactes (176 / 150 px, ombre de carte, titres 12 px en 500) ; onglets plus petits.
- `theme.js` : `MAP_GRAPHITE.pj` gris perle `#D9DADE`, points `#3E3F44`.
- Aucune clé `localStorage`.
- Fichiers : src/components/PjWorldMap.js, src/theme.js, src/styles.css.

## V561 — Accueil des rôles créés ; icônes de l'application installée

Demandé : « Accueil par rôle dans la home page ne reprend pas les nouveaux rôles comme chef de projet EPC » et « le logo ne se met pas à jour quand on installe l'extension bureau via Chrome ».

- `profiles.js` : `homeBase(rôle)` — un rôle créé dans Personnes et accès (identifiant tiré de son nom) part de l'accueil du rôle intégré le plus proche (chef de projet / EPC → cdp, test → testeur, SAV / MES → sav, achats, turbines, atelier, DAF, direction ; sinon « autre »).
- `HomeView.js` : nouvelle prop `accessRoles` (`rolesOf(accessDoc)`, App.js) ; les rôles créés s'ajoutent à « Voir l'accueil de » et à « Gérer les accueils par rôle » (avant « Autres personnes ») ; le contenu suit `hrole = homeBase(role)` (Voir comme un chef de projet, PJ du chef…), la disposition reste propre au rôle (`homeLayouts[rôle]`). `HomeRoles.js` : nombre de cadrans et copie partent aussi du rôle de base. Test `src/homeBase.test.js`.
- Application installée (PWA) : `logo192.png` / `logo512.png` (ancienne flamme) remplacés par `app-icon-192-v561.png`, `app-icon-512-v561.png` et `app-icon-maskable-512-v561.png` (rendus depuis `icon.svg`, flamme agrandie de la V551) ; `favicon.ico` régénéré ; `manifest.json` : nouvelles icônes, `id: "./"` (même identité qu'avant), fond `#03131F`. Les nouveaux noms font voir le changement à Chrome : l'application déjà installée se met à jour à son prochain lancement (Chrome peut demander de confirmer) ; sinon la désinstaller et la réinstaller.
- Galerie : rôle « Chef de projet EPC » dans « Accueil · gestion par rôle ».
- Aucune clé `localStorage`.
- Fichiers : src/profiles.js, src/components/HomeView.js, src/components/HomeRoles.js, src/App.js, src/homeBase.test.js, src/demo/demoPages.js, public/manifest.json, public/index.html, public/favicon.ico, public/app-icon-*-v561.png.

## V562 — Accueil : rôles à jour et accueil personnel

Demandé : « les rôles ne sont pas mis à jour dans la home page (j'ai toujours un chef d'atelier) » et « laisser aux gens la possibilité de faire leur propre home page, mais avec seulement les widgets liés à leur rôle ».

- `access.js` : `rolesOf` ne rajoute plus un rôle intégré supprimé (liste `removed` du document `planning/access`, écrite par `AccessPage` à l'enregistrement : rôles intégrés absents de la liste). Avant, « Chef d'atelier » supprimé revenait à la lecture (mécanisme de la V370 pour les rôles intégrés ajoutés après coup).
- `HomeView.js` : la liste « Voir l'accueil de » / « Gérer les accueils par rôle » suit `rolesOf(accessDoc)` (noms renommés, rôles supprimés absents, rôles créés) ; sans document d'accès, les rôles intégrés.
- Accueil personnel : chaque personne (hors propriétaire) modifie son accueil avec « Modifier l'accueil » ; enregistré dans `planning/homeMe_<adresse>` (`HOME_ME_REF`, `useHomeMine`, règle Firestore : chacun écrit seulement le sien) ; « Rétablir » revient à l'accueil du poste. Le catalogue « Ajouter des widgets » se limite aux widgets du poste (`allowed` = accueil par défaut du rôle de base + widgets ajoutés par le propriétaire à l'accueil du poste). Le propriétaire règle toujours l'accueil de chaque poste.
- Galerie : « Accueil · resp. produit » utilise un accueil personnel en mémoire (`mineStore`), sans base.
- **Règles Firestore à déployer** (`homeMe_`).
- Aucune clé `localStorage`.
- Fichiers : src/access.js, src/components/AccessPage.js, src/components/HomeView.js, src/components/RoleHome.js, src/useAppData.js, src/appDocs.js, firestore.rules, src/homeBase.test.js, src/demo/demoPages.js.

## V563 — Galerie : accueil vitrine

Pour la vidéo des nouveautés (`brag-output/`, hors dépôt).

- `src/demo/demoPages.js` : page « Accueil · vitrine » (`home-vitrine`) — accueil du propriétaire en mémoire avec Prochain départ, Carte des PJ, Fiches suiveuses et Demandes de transport (données fictives), personnalisable avec « Modifier l'accueil ».
- Rien ne change pour les utilisateurs ; aucune note de Nouveautés.
- Aucune clé `localStorage`.
- Fichiers : src/demo/demoPages.js.

## V564 — Cloche : pastille toujours rouge

Demandé : « la pastille de notification dans le cockpit (niveau de la cloche) doit rester rouge (uniquement la pastille) ».

- `MentionBell.js` : pastille en rouge plein `T.redFill` avec le chiffre en `T.onFill` (blanc), en clair comme en sombre (avant : `T.red600`, saumon pâle en sombre), aussi pour les simples mises à jour (avant : grise) ; la cloche reste de la couleur du texte (`T.ink700`), non remplie (avant : rouge et pleine quand il y avait des mentions).
- Aucune clé `localStorage`.
- Fichiers : src/components/MentionBell.js.

## V565 — Accueil : les widgets Cash in comptent pareil

Demandé : « pour le cash, j'ai des widgets mais ils donnent tous des chiffres différents ».

Causes : le widget « Cash in » utilisait `cashOverview` (encaissé de toutes les années, payés forcés compris, montant prévu au lieu du montant reçu, « en retard » = paiements seuls), la courbe, le mois et les retards `weeklyReport` (année en cours, hors payés forcés), et la courbe affichait `lateCash` (paiements attendus non reçus, factures non émises comprises) ; « Retards du Cash in » additionnait paiements et factures à émettre sans le dire ; le grand chiffre de « Cash in du mois » (reçu + attendu) était libellé « Encaissements ».

- `RoleHome.js` : « Cash in » lit `weeklyReport` comme les autres — encaissé depuis janvier (`ytd.paid`), facturé en attente (= total d'« À encaisser », `toCollect`), paiements en retard (`late.enc`), factures à émettre en retard (`late.bill`), attendu sous 30 j ; titre « Cash in 2026 ». Courbe : « paiements en retard » = `late.enc`. Retards : sous-titre avec les deux montants (paiements, factures). Mois : « Encaissements prévus dans le mois », « dont … déjà reçus (61 %) », « Factures du mois (émises + à émettre) ». À encaisser et Retards disent combien de lignes ne sont pas montrées.
- Règle de calcul écrite sous chaque widget (`cashRule`, règle V445).
- Aucune clé `localStorage`.
- Fichiers : src/components/RoleHome.js.

## V566 — Achats : le fournisseur des commandes Odoo remonte

Demandé : « avec la clé API Odoo on n'arrive pas à récupérer le nom du fournisseur : champ partner_id, modèle purchase.order ».

Cause : la fonction serveur ne demandait pas `partner_id` à Odoo (lecture de `purchase.order` limitée à name, date_approve, date_order, state) et la conversion ne remplissait pas `fournisseur`, pourtant prévu par le contrat en tête de `Achats.js`.

- `functions/odoo.js` : `partner_id` lu avec chaque commande.
- `functions/convert.js` : `fournisseur` = nom du `partner_id` (many2one, vide si absent), `fournisseurOdooId` = son id ; ces deux champs comptent dans la comparaison, donc les lignes déjà synchronisées sans fournisseur sont mises à jour au prochain passage. Test ajouté (`functions/test/convert.test.js`, 17 tests).
- La page Achats affichait déjà `fournisseur` et le relie à une fiche fournisseur par son « Nom dans Odoo » : rien à changer côté site.
- **À déployer par Gabriel : la fonction serveur** (`firebase deploy --only functions`), puis lancer une synchronisation Odoo.
- Aucune clé `localStorage`.
- Fichiers : functions/odoo.js, functions/convert.js, functions/test/convert.test.js.

## V567 — Accueil : chacun garde la main sur le sien

Demandé : « les utilisateurs peuvent modifier leur accueil même si je fais préconfigurer une home page. Leur laisser la main (uniquement par rapport à leurs rôles) ».

Le mécanisme existe depuis la V562 (accueil personnel `planning/homeMe_<adresse>`, catalogue limité aux widgets du poste) et a été vérifié dans la galerie avec un accueil de poste préconfiguré : « Modifier l'accueil » s'affiche, le catalogue ne propose que les widgets du poste, l'ajout donne un accueil personnel qui prime sur celui du poste.

- `HomeView.js` : sous les widgets (personnes autres que le propriétaire), une ligne dit « Accueil prévu pour votre poste : « Modifier l'accueil » pour l'adapter » ou « Votre accueil personnel » avec **Revenir à l'accueil du poste** (message avec « Annuler »).
- Galerie « Accueil · resp. produit » : accueil du poste préconfiguré (`homeLayouts.resptest`) pour montrer le cas.
- Rappel : la règle Firestore `homeMe_` (V562) doit être déployée pour que l'enregistrement marche en ligne.
- Aucune clé `localStorage`.
- Fichiers : src/components/HomeView.js, src/demo/demoPages.js.

## V568 — Sécurité : règles Firestore durcies (audit, points 1 à 3)

Demandé : « Oui, points 1 à 3 » (audit des règles Firestore).

1. **Documents partagés** (`comments`, `tests`, `testsign_*`, `delays`, `overrides`, `pjMetaOverrides`, `pjMetaSync`, `knownUsers`, `usage`, `livrables`, `retours`, `cotech`, `savDemandes`) : création et modification par tout compte ENOGIA ; plus de suppression (propriétaire seul) ni de clé retirée, ni de PJ retiré de `byPj` (`shared`, `keepsAll`). Le site n'écrit qu'en fusion ou par champ : rien ne change pour les utilisateurs.
2. **Lectures réservées** : `retours` (propriétaire), `prodAtelier` (propriétaire + liste `access`), `cashinProduit` (admins, Finance, rôles `resptest` et `direction`). `achats`, `prodTurbines` et `sav` restent lisibles par tous : leurs données servent ailleurs (pastille turbine, achats de la fiche PJ, parc SAV des transports) — les fermer demande une copie réduite, à faire à part.
3. **Signatures** RAI (`Perf. industrielle`, `PROD`) et fiche de lancement de fab (rôles actuels et anciens) : `email` du signataire écrit dans chaque signature (`src/myMail.js`, `sign`, `signLaunch`) ; le site écrit `lastPj` avec chaque écriture de `rai` / `launch` ; règle `pjSignsOk` : un seul PJ modifié, et une signature ne se pose, ne change ou ne s'enlève que par son auteur (admins et propriétaire : règle d'écriture complète). Signatures d'avant la V568 (sans adresse) : retirées par un admin seulement.
- Pas d'émulateur sur le poste (Java absent) : règles relues, non exécutées. **À tester dans le Terrain de jeu des règles puis à publier par Gabriel** (`SECURITE.md`, section V568).
- Aucune clé `localStorage`.
- Fichiers : firestore.rules, SECURITE.md, src/myMail.js, src/rai.js, src/launchFab.js, src/useAppData.js, src/components/RaiView.js, LaunchBoard.js, PassportFull.js.

## V569 — Sécurité : fonctions serveur (audit, points 1 et 3)

Demandé : « Oui, corrige » (audit des fonctions serveur).

1. **Domaine Odoo** : la clé API partait vers le domaine de `planning/achats.params.odoo`, modifiable par l'équipe Achats, filtré seulement sur `*.odoo.com` (n'importe qui peut ouvrir une instance Odoo.sh sous ce nom).
   - Règle Firestore : domaine, base, identifiant et protocole ne changent que par le propriétaire (`odooConn`, `odooConnSame`).
   - Page Achats › Réglages : ces champs en lecture seule pour les autres (`OdooReglages canConn`), avec une phrase d'explication ; les autres réglages (champ projet, depuis, fiches, nuit) restent modifiables.
   - `functions/odoo.js` : si `ODOO_ALLOWED_HOSTS` est renseigné (`functions/.env`), seuls ses domaines **exacts** sont acceptés ; sinon `*.odoo.com` comme avant. Tests ajoutés.
   - **À faire par Gabriel** : créer `functions/.env` avec `ODOO_ALLOWED_HOSTS=<domaine exact>` (ex. `enogia.odoo.com`), puis déployer fonctions et règles.
3. **ClickUp** : le lien d'une demande de transport n'est gardé que s'il mène à `https://app.clickup.com/` (sinon lien recalculé depuis l'id). Test ajouté.
2. nodemailer (vulnérabilités « high », exposition faible : adresses filtrées @enogia.com) et firebase-admin / firebase-functions (« moderate ») : mises à jour majeures à faire à part, avec un test d'envoi.
- Tests des fonctions : 18. Aucune clé `localStorage`.
- Fichiers : firestore.rules, src/components/Achats.js, functions/odoo.js, functions/clickup.js, functions/test/odoo.test.js, functions/test/clickup.test.js, functions/LISEZMOI.md.

## V570 — Sécurité : nodemailer 6.10.1 → 10.4.1 (fonctions serveur)

Demandé : « Passe à la mise à jour de nodemailer » (audit des fonctions serveur, point 2).

- `npm audit` signalait 22 failles sur nodemailer 6.10.1 (dont 6 « high »), toutes corrigées à partir de la 10.1.4. Version **10.4.1 épinglée** (`--save-exact`) : publiée le 10/11/2026, plus de deux semaines (la 10.6.1, du 20/11, est trop récente). Plus aucune alerte nodemailer.
- Changements cassants 7 → 10 relus : SES retiré, code d'erreur `ENOAUTH`, certificats TLS vérifiés pour le contenu distant, Node 20 minimum (runtime 22) — aucun ne touche notre usage (SMTP Gmail 465, pièces jointes en mémoire, `require`).
- Test ajouté `functions/test/mail.test.js` (sans réseau : mail de la fiche du lundi avec courbe `cid` et PDF joint, transport Gmail) ; 20 tests des fonctions.
- Reste : 9 alertes « moderate » sur firebase-admin / firebase-functions (mises à jour majeures, à faire à part).
- **À faire par Gabriel** : déployer les fonctions, puis « M'envoyer un test » (fiche du lundi et résumé du matin).
- Fichiers : functions/package.json, functions/package-lock.json, functions/test/mail.test.js.

## V571 — Sécurité : firebase-admin 14.5.0 et firebase-functions 7.4.0 (fonctions serveur)

Demandé : « Passe à la mise à jour de firebase-admin et firebase-functions ».

- firebase-admin 13.10.0 → **14.5.0** (23/09/2026 ; la 14.5.1 du 12/11 est trop récente) et firebase-functions 6.6.0 → **7.4.0** (15/09/2026), versions épinglées. `npm audit --omit=dev` : **0 faille** (avant : 9 « moderate » via google-gax / uuid).
- Compatibilité : firebase-admin 14 demande Node 22 (runtime des fonctions : 22) ; firebase-functions 7 retire l'API v1 et `functions.config()`, que le code n'utilise pas (tout en v2 : `v2/scheduler`, `v2/firestore`, `params`, `logger`).
- Vérifié sans déployer : les 10 fonctions se chargent, en 2e génération, région europe-west1, mêmes horaires, mêmes documents déclencheurs, mêmes secrets ; 20 tests des fonctions.
- **À faire par Gabriel** : déployer les fonctions (`firebase deploy --only functions`), puis lancer une synchronisation Odoo et « M'envoyer un test ».
- Fichiers : functions/package.json, functions/package-lock.json.

## V572 — Pages : contrastes et débordements (audit des pages)

Demandé : « Passe à l'audit des pages », puis « Oui, corrige ».

Audit `npm run check:audit` (54 pages × 5 configurations) : 0 erreur JavaScript. Corrigé :
- **Contraste** : pastille de chiffre des onglets (`PlanSwitch`, Turbines) — texte `inkOn(fond)` (sombre : 1,9:1 avant) ; statut « GO » / « Fait » de la CoTech sur `T.emerald600` (4,4:1 avant).
- **Débordements téléphone** : la classe `enogia-g3` n'avait aucune règle CSS — elle empile maintenant la grille sous 700 px (`styles.css`) : fiche projet, point hebdo, historique, et la ligne « À valider » de la CoTech (classe ajoutée). Titres du point hebdo qui passent à la ligne (`WeeklyPoint` `H`). Ligne d'un testeur (cadran équipe de l'accueil) qui passe à la ligne. `.enogia-sr` (texte pour lecteur d'écran) reçoit `left: 0` : posé dans un tableau qui défile, il élargissait la page.
- **Tablette** : Achats › Synthèse Appro — colonne de la grille à la largeur de l'écran (`minmax(0, 1fr)`, 979 px pour 768 avant ; règle aussi l'accueil Achats au téléphone).
- Après correction : 0 contraste insuffisant, 0 débordement sur ordinateur et tablette ; téléphone : restent la page Production turbines › Stock (kit de Jérémie, tableaux à mettre dans une zone qui défile), Production atelier (kit, 429 px), Achats › Nomenclatures (5 px mesurés, la page ne défile pas) et la maquette « Menu · verre flottant » de la galerie.
- Non traité ici : cibles sous 24 px, textes sous 12 px, sauts de titre (déjà présents, à faire par lots).
- Aucune clé `localStorage`.
- Fichiers : src/styles.css, src/components/PlanSwitch.js, CotechPage.js, WeeklyPoint.js, RoleHome.js, Achats.js.

## V573 — Revue de code, tranche 2 (V497 → V542) : 10 correctifs

Demandé : « Oui, corrige tout » (constats de `/code-review ultra`, tranche 2, et de la revue de `.claude/settings.json`).

1. **Point hebdo — feux écrasés** (`WeeklyPoint.js` `WeekPanel`) : feux et commentaires partent des valeurs actuelles (`feuxOf(meta)`, `meta.notes`) ; le point précédent ne sert plus que de repère S-1. « Rien n'a changé » garde les feux actuels.
2. **Échéances** : `dueOf = a.due || a.deadline` dans le point, la fenêtre et le rapport CdP (`weekReport`) ; `MultiApply` écrit aussi `due`.
3. **Planning rouge** : la fenêtre de la semaine exige un plan de mitigation ouvert (règle v146.12 ; celui ajouté dans la fenêtre compte).
4. **Fiche de lancement de fab** (`LaunchBoard`) : chacun signe son rôle depuis son compte ; retirer = l'auteur (adresse ou nom), le chef de projet ou un admin.
5. **Anciennes fiches** : `signRolesOf(L)` (launchFab.js) — PDF, tableau de lancement et passeport affichent les quatre rôles d'avant quand la fiche a été lancée ainsi.
6. **Pôles RAI** : `demandesFor` compare `poleName(x.pole) === poleName(pole)` ; `poleOf` (RaiView) lit les anciens noms et se replie sur « OP ». `raiPoles` ajouté à `scripts/sync-functions.js` (résumé du matin) et recopié.
7. **CoTech** (`firestore.rules`) : valideurs (`cotech = 'v'`) et propriétaire : tout, sans vider le document ; les autres : leur sujet proposé (« à valider », sans priorité ni séance, puis sans toucher statut / priorité / séance / n°) et les actions dont ils sont porteurs (sans changer porteurs, sujet, n°, date d'origine). Un élément par écriture : `useCotech` écrit `lastId`.
8. **Accès** : `MGR_SUB.livrables = "projets.livrables"` (masquer « Livrables produit » a un effet) ; entrée morte `hebdo` retirée.
9. **`openPop`** : le contexte de la fiche PJ le lit par `openPopRef` (déclaré après les retours anticipés de l'écran de bienvenue).
10. **Calendrier mois** : « + N autres PJ » est un bouton qui déplie la semaine (N = PJ distincts).
- `.claude/settings.json` (non commité) : interdits durcis — `git add -f/--force`, push par `git -C/-c`, déploiements sans espace avant `*` (`npm run deploy*`, `yarn run`, `pnpm`, `npx *gh-pages*`, `firebase * deploy*`…), plus de `git * push` (bloquait un message de commit contenant « push »).
- Tests : `src/review573.test.js` (pôle renommé, rôles de signature d'avant).
- **À déployer par Gabriel** : site, règles Firestore (avec V568 / V569), fonctions (résumé du matin : `raiPoles`).
- Fichiers : firestore.rules, scripts/sync-functions.js, functions/shared/*.mjs, src/App.js, src/demandes.js, src/launchFab.js, src/useAppData.js, src/components/WeeklyPoint.js, MultiApply.js, LaunchBoard.js, PassportFull.js, RaiView.js, CalendarMonth.js, src/review573.test.js.

## V574 — Production ORC : socle (lot 0)

Demandé : intégrer l'app « Checklist Montage » du responsable production au Cockpit comme un kit React complet, sans perte ni doublon ; une seule page « Production ORC » (avec Production atelier) ; accès : propriétaire + responsable production ; correction des temps : lui seul ; 3D et lecture du n° de série dès la v1 ; Google Sheets abandonné ; qualité fournisseur plus tard.

Check-list du portage : `maquettes-design/production-orc/inventaire.md (hors dépôt)` (sans nom ni donnée réelle). Données de référence (étapes des 4 gammes : 47 étapes, 194 points, 559 actions ; nomenclatures, listes) extraites du code d'origine par évaluation (`reference.json`, jamais dans le dépôt), importées en base dans `orc_config/reference`.

- `src/prodOrcSafe.js` : 22 collections (`ORC_COLLS`, dont qualité gardée telle quelle), `orcCollName` (orc_ / beta_orc_), `safeOrc` (identifiant Firestore valide, JSON pur, < 1 Mo), `readOrcExport` (refuse une sauvegarde sans images), `planOrcImport` (aperçu nouveaux / remplacés / identiques, mêmes identifiants : relancer = 0 écriture), `referenceDoc`. Tests `prodOrcSafe.test.js`.
- `useAppData.js` `useProdOrc(on)` : collections `ORC_LIVE` lues en direct seulement page ouverte ; `get` / `list` à la demande (photos, modèles 3D) ; `importDocs` par lots de 400 (un par un si le lot dépasse 9 Mo).
- `src/components/ProdOrc.js` : page du kit (marqueurs DÉBUT / FIN PAGE) — onglets Montages (sessions importées), À l'atelier, Arrivées, Tâches (repris de Production atelier, mêmes données planning/prodAtelier), Modules (ce qui reste à porter). Après FIN PAGE : `ProdOrcAdmin` (propriétaire) — accès, correcteurs des temps, import de la sauvegarde complète (aperçu puis « Importer »), import des données de référence.
- Menu : « Production ORC » (même adresse `prodatelier`). `planning/prodAtelier.correcteurs` (réservé, comme `access`).
- `firestore.rules` : collections `(beta_)orc_*` — lecture / écriture propriétaire + `access` ; `orc_timeCorrections` : propriétaire + `correcteurs` ; la liste `correcteurs` ne se modifie que par le propriétaire.
- **À faire par Gabriel** : déployer règles + site ; ajouter l'adresse du responsable production dans Accès et Correcteurs ; lui demander la « Sauvegarde complète » ; importer `maquettes-design/production-orc/reference.json` puis la sauvegarde.
- Fichiers : src/prodOrcSafe.js (+ test), src/useAppData.js, src/components/ProdOrc.js, src/App.js, src/prodAtelierSafe.js, src/demo/demoPages.js, firestore.rules.

## V575 — Production ORC : le montage (lot 1)

Demandé : « Lot 1 et commit » (portage de la Checklist Montage en kit React).

Code d'origine relu ligne à ligne (session, historique, rendu d'étape, photos, chrono, graissage, rapport, ergonomie, reprises, vérificateur) ; check-list : `maquettes-design/production-orc/inventaire.md (hors dépôt)` (21 cases cochées).

- `src/prodorc/model.js` : logique pure, mêmes règles que l'origine — `newSession` (OF, composants manquants → manque pièce), `alignSession` (étapes ajoutées / scindées sans perte), `calcProgress`, `actionInfo`, mesures ohmiques obligatoires (`missingOhm`, `ohmBlock` ; dispense = liste `OHM_EXEMPT_EMAILS` de la référence), chrono de sous-étape (début / pause / reprise / fin à la dernière action), `validateOP` / `validateVE` / annulations, `veState` / `veValidateAll`, reprises NVA (`rwStart` met en pause les chronos de l'étape, `rwEnd` les relance), rappel de graissage (`actionTriggersLube`). Tests `model.test.js` (4).
- `src/prodorc/Montage.js` : écrans `MontageHome` (gamme, nouveau montage, composants disponible / manquant, suivi en cours / historique par gamme, suppression réservée au correcteur), `Checklist` (progression, étapes, OP / VE de l'étape, reprise, tout vérifier, sous-étapes, actions ≥ 40 px, Ω, champs, validations, statut NC, photos NC, n° de série, commentaire, rappel de graissage 4 s), `Report`.
- `src/prodorc/MontageSection.js` : enregistrement dans `orc_sessions` (600 ms après la saisie, tout de suite en quittant), reprise du montage en cours sur l'appareil (`enogia_orc_active`, gamme : `enogia_orc_model`), photos dans `orc_photos` (même forme que l'origine), suppression du montage et de ses modèles 3D d'étape.
- `src/prodOrcHost.js` (`ORC_UI`) : services du Cockpit pour le kit — confirm, notify, print, mémoire de l'appareil, compression des photos (1 280 px, JPEG 0,62 comme l'origine).
- Icônes ajoutées (`gen-icons.js`) : caretRight, caretLeft, checkCircle, circle, undo, plus, image, printer.
- Galerie : gamme FICTIVE « ENO 40 (démo) » (aucune vraie étape dans le dépôt). Vérifié : reprise d'un montage, chrono, validation OP, blocage Ohm (retour à l'étape 2), graissage, reprise NVA, tout vérifier, rapport, tablette sans débordement.
- Reste pour les lots suivants : viewer 3D et mémo image (lot 5), scan du n° de série (lot 5), barres requêtes / andon / manquants (lot 2), flux machine et conditionnement (lot 3).
- Clés `localStorage` : `enogia_orc_active`, `enogia_orc_model`.
- Fichiers : src/prodorc/model.js (+ test), Montage.js, MontageSection.js, src/prodOrcHost.js, src/components/ProdOrc.js, src/App.js, src/demo/demoPages.js, scripts/gen-icons.js, src/iconPaths.js, maquettes-design/production-orc/inventaire.md (hors dépôt).

## V576 — Production ORC : le terrain (lot 2)

Demandé : « Go lot 2 » (portage de la Checklist Montage en kit React).

Code d'origine relu (requêtes terrain, notifications, jours ouvrés, e-Andon, i40OnRequest, prélèvement du kit, mouvements de stock, manquants, arrêts, remplacements, crochet du démarrage).

- `src/prodorc/terrainModel.js` (nommé ainsi : sous Windows `terrain.js` et `Terrain.js` sont le même fichier) : `buildRequest`, `requestNotif`, `stockOnRequest` (article marqué manquant ou créé « à référencer »), `kitDeduct`, `stockMove` (réappro → andons liés résolus), `newAndon` / `andonNotif` / `andonToEscalate` / `andonColorFor` / `andonReactToday`, jours ouvrés et fériés français (`workDaysBetween`, `workHoursBetween`, heures d'atelier 7 h 30 – 16 h 30), manquants (`MANQ_NEED`, `manqNeed`, `manqCalc`), `arretList`, `buildReplacement`, `artPrice`. Tests `terrainModel.test.js` (4).
- `src/prodorc/useTerrain.js` : listes en direct (andon, manquants, stock, remplacements, notifications de la personne) et écritures ; mêmes enchaînements que l'origine : manque pièce « rupture » → stock marqué + andon orange automatique ; NC bloquante → andon rouge ; andon → notification au 1er niveau, escalade au 2e après le délai (vérifiée toutes les 30 s page ouverte) ; démarrage → prélèvement du kit + manquants d'ouverture.
- `src/prodorc/Terrain.js` : `TerrainBars` (dans l'en-tête de l'étape : requêtes + formulaire avec 3 photos, andon orange / rouge + formulaire, manquants + déclaration, pièce remplacée + formulaire avec surcoût et sortie de stock), `NotifBell` (cloche, non lues, tout marquer lu, ouverture du montage à l'étape), `TerrainTab` (machines en cours, andon ouverts, réaction moyenne du jour, articles à commander, prise en charge / résolution pour les niveaux 1 et 2, suivi des manquants avec dates corrigibles par le correcteur).
- Page : onglet « Terrain » (nombre d'andons ouverts), cloche dans l'en-tête (destinataires NOTIF_TO et niveaux d'andon), ouverture d'un montage depuis une alerte ou une notification.
- Galerie (fictif) : vérifié — Terrain, prise en charge, ouverture du montage, manque pièce → andon orange auto + article à commander, NC bloquante → andon rouge, 5 notifications, ouverture depuis la cloche, remplacement (prix proposé, surcoût), téléphone sans débordement.
- Reste pour les lots suivants : QR machine (lot 5), sections Arrêts / Remplacements / Manquants du tableau de bord (lot 4), écrans Stock (lot 3).
- Fichiers : src/prodorc/terrainModel.js (+ test), Terrain.js, useTerrain.js, MontageSection.js, Montage.js, src/components/ProdOrc.js, src/demo/demoPages.js.

## V577 — Production ORC : stock, bacs QR et conditionnement (lot 3a)

Demandé : « Oui, lot 3 ». Le lot 3 est coupé en deux : 3a (stock, bacs, flux, conditionnement), 3b (caisses atelier : rapprochement nomenclature ↔ stock, salves).

- `src/prodorc/stockModel.js` : familles (`guessCat`), quantités à commander (`toOrder`, seuil MAX / MOQ), couverture en machines, filtres et tri de la liste, vue « À commander » par fournisseur (`orderGroups`, `orderText`, `orderedPatch`), fiche article (`articleFromForm`, `dupArticle`, `seedArticles`), bac (`binKeyApply`, `binEmptyPatch`, `binMessage`), flux machine (`flowOf`, `flowDoc`), conditionnement (`condBlank`, `condSummary`). Tests `stockModel.test.js` (3).
- `src/prodorc/Stock.js` : onglet Stock — 6 filtres d'état, familles, recherche, Liste (tri par colonne, 120 lignes puis +200), À commander (copier la commande, marquer commandé, réceptionner), Kanban (5 colonnes, sortie / entrée / inventaire / commandé), bac (pavé numérique, raccourcis, « 1 machine », machine destinataire, bac vide → à commander, 4 derniers mouvements), fiche article (créer, modifier, dupliquer, supprimer avec « Annuler »), « Créer les articles de base » depuis `STOCK_SEED` (référence, hors dépôt).
- `src/prodorc/Cond.js` : ordre de conditionnement (identification, inventaire, emballage, transport, contrôles `COND_CHECKLIST`, validations) ; l'origine ne l'enregistrait pas : brouillon gardé sur l'appareil (`enogia_orc_cond`). ⚠ Recoupe la liste de colisage du Cockpit (V535) : à arbitrer.
- Flux après checklist (`orc_machineFlow`) : pastille et bouton « → Conditionnement / → Expédiée » dans l'historique (checklists sans étape de livraison).
- `src/prodOrcHost.js` : `qrDataUrl` (qrcode 1.5.4, chargé à la demande), `printBinLabels` (gabarit de l'origine, valeurs échappées), `scanQR` (caméra, BarcodeDetector), `copy`, `link` (?p=prodatelier&stk=…), `takeParam` (lien d'étiquette ouvert : onglet Stock + bac). Dépendance ajoutée : `qrcode@1.5.4` (exacte).
- Vérifié dans la galerie (fictif) : filtres, entrée de 60 au pavé (à commander → en stock), vues, flux, conditionnement, téléphone sans débordement.
- Clé `localStorage` : `enogia_orc_cond`.
- Fichiers : src/prodorc/stockModel.js (+ test), Stock.js, Cond.js, Montage.js, MontageSection.js, useTerrain.js, src/prodOrcHost.js, src/components/ProdOrc.js, src/demo/demoPages.js, package.json, package-lock.json.

## V578 — Production ORC : caisses atelier (lot 3b)

Demandé : « Oui, lot 3b ». Code d'origine relu (l. 7179-7451 : rapprochement, réglages, salve, toutes gammes, caisses physiques, liens, commandes, CSV, dessin de caisse).

- `src/prodorc/caisseModel.js` : `nameTok` / `nameScore` / `nameCompat` (accents, Té/Te, Ø, dimensions, genres M/F, mots de type de pièce), `bomMatchInfo` (ordre de l'origine : lien manuel ou « non suivi », livré avec la machine, réf. ENOGIA, emplacement, réf. fournisseur, nom ≥ 0,55 ; « à confirmer » sous 0,85), `gcfgOf` (liens remis à zéro quand l'indice de nomenclature change), `caisseCompute` (stock réservé caisse après caisse), `caisseComputeMix` (stock partagé, priorité alternée ou par gamme), `cdat` (cases remises à zéro au changement d'indice), `caisseToggle` (cocher = sortie de stock, décocher = retour), commandes (`ordersBySupplier`, `caisseOrderText`, `caisseCsvRows`). Tests `caisseModel.test.js` (3).
- `src/prodorc/Caisses.js` : onglet Caisses — gamme ou toutes gammes, salve (− / +, 1 à 50), indicateurs, caisses dessinées (vue isométrique de l'origine en couleurs du thème, remplie / dispo), À commander (copier, marquer commandé, CSV), Nomenclature et liens (par sous-ensemble, origine du lien, couverture en caisses, confirmer, confirmer tout, changer, ne pas suivre, lien automatique), détail d'une caisse (N° de PJ, anneaux, filtres À remplir / Manquants / Remplies / Tout, tri par emplacement, tout remplir par sous-ensemble).
- Données : réglages `orc_planConfig/caisses` ({ gamme: { n, links, ver } }), caisses `orc_caisses/<gamme>_<n°>` (mêmes identifiants que l'origine).
- `src/prodOrcHost.js` : `downloadCsv` (« ; », BOM UTF-8).
- Vérifié dans la galerie (nomenclature fictive) : 10 caisses, 3 références à commander, liens, détail d'une caisse, remplissage (stock 4 → 2), téléphone sans débordement.
- Fichiers : src/prodorc/caisseModel.js (+ test), Caisses.js, src/prodOrcHost.js, src/components/ProdOrc.js, src/demo/demoPages.js.

## V579 — Production ORC : tableau de bord et correction des temps (lot 4a)

Demandé : « Oui, lot 4 » (découpé en 4a / 4b / 4c). Code d'origine relu : renderDashboard (l. 4600-4773), Gantt (4791), requêtes (4907), NC (4943), temps (4969-5162), carte machine (5164), export (5227), temps standard / retards / machines en cours (5970-6040), correction des temps (6381-6488), NVA (6742), manquants (7127-7160), arrêts (7465), coûts (7659-7724), fournisseurs (7726), Industrie 4.0 (8444).

- `src/prodorc/dashModel.js` (logique pure) : période année / mois (montages par date de démarrage), `monthKpis` (1er passage, NC, nomenclatures, planification, livrées à temps, fiabilité stock, avancement OP), `todoList` (andons, NC ouvertes, reprises en cours, chronos restés en marche, manquants, ruptures, sous-étapes laissées, retards > 130 % du standard, dates de fin dépassées), `stdTimes` / `lateInfo` / `machinesLive` (zones méca / élec / banc / conditionnement), `nvaStats`, `arretStats`, `manqStats` (jours bloquants, impact livraison), `leadByModel`, `timeTables`, `opComparison`, `i40Stats` (appels andon, réaction, résolution, lead time, Pareto, temps standard), `requestRows`, `machineCard`, `exportRows` (colonnes de l'origine), `ganttModel` (jours ouvrés, arrêts et manquants hachurés), coûts (`costOfSession`, `costSummary`, équipe par machine, renforts par étape), correction des temps (`corrGroups`, `setRowPatch`, `setRwPatch`, `quickPatch`, `undoKeyPatch`, `undoRwPatch`, `parseHM`). Tests `dashModel.test.js` (3).
- `src/prodorc/Dashboard.js` : onglet Pilotage — année et mois, export CSV, sous-onglets Synthèse, Machines (Gantt + cartes avec dates prévues et commentaire modifiables par les correcteurs), Qualité, Temps, Flux et andon, Stock, Coûts (taux, équipe, renforts par étape, suppression d'un remplacement avec « Annuler »), Fournisseurs (avec la qualité fournisseur, plus tard). Règle de calcul écrite sous chaque bloc ; couleurs bon / à surveiller / mauvais doublées d'un mot.
- `src/prodorc/TimeCorr.js` : fenêtre de correction des temps (correcteurs seuls) — étape → sous-étape → lignes, temps imposé pour un chrono resté en marche, reprises, correction rapide (retirer / ajouter, cocher les sous-étapes plus longues), journal.
- Données : `orc_dashboard/<id montage>` (plannedStart, plannedEnd, comment), `orc_timeCorrections/<id montage>` (items, abs, rw, log), `orc_planConfig/costs` (rate, crew, machineCrew, stepCrew) — mêmes formes que l'origine.
- Écarts voulus : le graphique « NC par type » de l'origine comptait des clés inexistantes (toujours vide) → il compte les NC déclarées par type ; les dates prévues se lisent partout d'abord au tableau de bord, sinon dans le montage ; « Respect du planning » attend le planning de production (lot 4b).
- `src/prodorc/Montage.js` : `rwLabel` exporté. Galerie : dates prévues, arrêt, remplacement, chronos et reprise fictifs.
- Vérifié dans la galerie : 8 sous-onglets, correction d'une ligne (1 h 30 → 1 h 00, total 5 h 50) et retour au chrono, téléphone sans débordement.
- Fichiers : src/prodorc/dashModel.js (+ test), Dashboard.js, TimeCorr.js, Montage.js, src/components/ProdOrc.js, src/demo/demoPages.js.

## V580 — Production ORC : planning de production, écran TV, compétences (lot 4b)

Demandé : « Oui, lot 4b ». Code d'origine relu : planning (index.html l. 6491-6656), écran TV (6658-6680), compétences et planification automatique (7485-7586).

- `src/prodorc/planModel.js` (logique pure) : semaine (`mondayOf`, `weekKeys`, `lastDays`), équipe (`teamOf` : équipe par défaut de la référence quand le document n'est pas à la version 2, `sortTechs` par nom de famille), éditeurs (`isPlanEditor` = PLAN_EDITORS de la référence), compétences (`skillsOf`, `defaultStepSkill`, `skillOfStep`, `skillLvl`, `polyvalence`), tâches (`taskStatus` lu dans la checklist, `planBacklog`, `dropTask` avec binômes, `removeTech`, `techLoad`), `planRespect`, `doneToday`, planification automatique (`autoPlanCompute` : ordre des étapes, compétence ≥ Autonome, capacité par jour, priorité par date de fin ; `autoTasks`, `undoAutoIds`). Tests `planModel.test.js` (3).
- `src/prodorc/Planning.js` : onglet Planning — semaine, respect du jour et 7 jours, réservoir par PJ / étape / sous-étape (filtre), grille technicien × jour (charge, surcharge, fériés, aujourd'hui), glisser au pointeur collé au doigt ou toucher puis toucher, binôme, retrait avec « Annuler », équipe et capacité, compétences (cartes en étoile, matrice avec couverture de l'équipe, étape → compétence), planification automatique (aperçu par technicien, tâches non planifiées et pourquoi) et son annulation, écran TV (plein écran, horloge, tâche en cours et chrono, andons, réalisées aujourd'hui, Échap pour quitter).
- `src/prodorc/Dashboard.js` : « Respect du planning » (Synthèse, Flux et andon), tableau par technicien, tâches planifiées en retard dans « À traiter ».
- `src/prodOrcHost.js` : services `cellAt` (case sous le pointeur) et `fullscreen` (la page du kit ne touche pas au navigateur). Icône `users` (UsersThree).
- Données : tâches `orc_planning/<id>`, équipe / compétences / capacité / dernière planif auto `orc_planConfig/team` — mêmes champs que l'origine. Noms de l'équipe et éditeurs : référence importée (jamais dans le dépôt). Le propriétaire est aussi éditeur.
- Vérifié dans la galerie (équipe fictive) : placement au toucher, glisser d'un technicien à un autre (alerte de niveau), retrait, planification automatique appliquée, écran TV et Échap, matrice de compétences, chiffre du Pilotage, téléphone sans débordement.
- Fichiers : src/prodorc/planModel.js (+ test), Planning.js, Dashboard.js, src/prodOrcHost.js, src/components/ProdOrc.js, src/demo/demoPages.js, scripts/gen-icons.js, src/iconPaths.js.

## V581 — Production ORC : cartographie de la chaîne de valeur (lot 4c)

Demandé : « Oui, lot 4c ». Code d'origine relu : écran et module VSM (index.html l. 5544-5935).

- `src/prodorc/vsmModel.js` (logique pure) : `vsmSteps` (étapes de la référence VSM_STEPS + valeurs enregistrées), `vsmKpis` (lead time = série + plus longue branche parallèle, temps VA / NVA, ratio, qualité moyenne, attentes), `vsmScores` (cycle 50 %, attente 30 %, non-qualité 20 % ; goulot > 0,6, à surveiller > 0,35), `setStepPatch`, `vsmLayout` (mesures de l'origine), `vsmTimeline`, `vsmFmt`. Test `vsmModel.test.js`.
- `src/prodorc/Vsm.js` : onglet VSM — panneau Données (édition par étape, valeurs de départ avec « Annuler »), Indicateurs, Analyse ; dessin SVG en couleurs du thème (boîtes VA / goulot / sous-traitant, flux d'information, OMT et fiche de conditionnement vers les sous-traitants, frise), détail au survol ou au focus, toucher une étape = la modifier, export SVG.
- Écarts voulus : les valeurs saisies sont enregistrées dans `orc_planConfig/vsm` ({ steps: { id: { tc, ta, op, qual, va } } }) — l'origine les perdait au rechargement ; l'analyse est triée du plus fort au plus faible (l'origine oubliait la clé de tri). Édition réservée aux éditeurs du planning et aux correcteurs.
- `src/prodOrcHost.js` : service `download` (export SVG). Galerie : cartographie fictive.
- Vérifié dans la galerie : dessin complet (branches parallèles, flux d'information), modification d'une attente (lead time 18,5 j → 24,4 j, ratio 29 % → 22 %), analyse triée, téléphone sans débordement. Export SVG non lancé (téléchargement).
- Fichiers : src/prodorc/vsmModel.js (+ test), Vsm.js, src/prodOrcHost.js, src/components/ProdOrc.js, src/demo/demoPages.js.

## V582 — Production ORC : QR code machine et lecture du n° de série (lot 5a)

Demandé : « Oui, lot 5 » (découpé en 5a / 5b / 5c). Code d'origine relu : QR machine (index.html l. 6117-6138), lecture du n° de série (6955-7090).

- `src/prodorc/serialModel.js` (logique pure) : `snHistory` (numéros déjà saisis pour un composant), `snCandidates` (après S/N, SERIAL, N° SÉRIE d'abord, puis lignes et mots), `snFixWithHistory` (O/0, I/1, S/5, B/8… d'après le gabarit), `lev`, `snSimilar`, `snClean`. Test `serialModel.test.js`.
- `src/prodOrcSerial.js` (service du Cockpit, chargé à la demande) : caméra arrière (zoom, mise au point continue), code-barres / QR / Data Matrix lus en direct (BarcodeDetector), cadre « Ligne » ou « Zone large », OCR local (`tesseract.js` 6.0.1, paquet séparé ; contraste local contre les reflets, 3 passes), photo de la galerie, choix et assemblage des morceaux, numéros déjà vus. Le moteur et la langue sont téléchargés du CDN de tesseract.js à la première lecture ; aucune image ne quitte la tablette. La lecture renforcée Google de l'origine passait par la feuille Google Sheets, abandonnée : non reprise.
- `src/prodorc/Montage.js` : bouton caméra à côté de chaque n° de série ; bouton « QR machine » (`MachineQr` : QR, copier le lien, imprimer l'étiquette). `src/prodorc/MontageSection.js` : historique des numéros. `src/components/ProdOrc.js` : lien `?p=prodatelier&s=<id>` → la checklist s'ouvre.
- `src/prodOrcHost.js` : `printMachineLabel` (gabarit de l'origine, valeurs échappées), `SerialScan` (lazyPage).
- Les étiquettes déjà collées par l'app d'origine pointent vers l'ancienne adresse : à réimprimer depuis le Cockpit.
- Vérifié dans la galerie : QR affiché, photo d'un numéro lue (« TB-2026-0415 ») puis enregistrée dans la checklist ; caméra non testable dans l'aperçu (bloquée).
- Fichiers : src/prodorc/serialModel.js (+ test), src/prodOrcSerial.js, src/prodOrcHost.js, src/prodorc/Montage.js, src/prodorc/MontageSection.js, src/components/ProdOrc.js, package.json, package-lock.json.

## V583 — Production ORC : vue 3D des étapes (lot 5b)

Demandé : « Oui, lot 5b ». Code d'origine relu : viewer THREE.JS (index.html l. 2415-3635 : scène, gestes, enregistrement en morceaux, modèles permanents de gamme, pièces par sous-étape, flèches du cycle ORC, cycle Lub, couleurs, lecture OBJ, restauration).

- `src/prodorc/view3dModel.js` (logique pure) : `parseObj` (objets nommés, n° de pièce, faces triangulées, boîtes), `smoothNormalsCrease`, `fileKind` / `zoomK` / `farPart`, `baseColor` (turbines, boucle chaude, cycle ORC, cycle Lub ; listes de pièces de la référence), `highlightFor` (pièce de la 1re sous-étape non validée OP), `arrowsFor` (pompe, filtre, clapet), `LUB_RULES`, `saveModel` / `fetchModel` (morceaux de 700 Ko versionnés, manifeste écrit en dernier, fichier incomplet refusé). Tests `view3dModel.test.js` (2).
- `src/prodorc/Step3D.js` : bloc « Vue 3D de l'étape » de la checklist (replié par défaut, retenu sur l'appareil) — fichier du montage, sinon de la gamme ; « Charger un fichier .obj » l'enregistre pour les deux ; légende de la pièce suivante.
- `src/prodOrcViewer.js` (service du Cockpit, chargé à la demande, `three` 0.169.0 dans son propre paquet) : scène, lumières, grille (sauf cycle Lub), glisser = tourner, clic droit = déplacer, molette = zoom vers le pointeur, deux doigts = zoom, double clic = cadrer la pièce, boutons vue de départ / filaire / rotation auto / face / dessus / iso.
- Fichiers intégrés à la page d'origine (absents de sa sauvegarde) : `scripts/orc-extract-assets.js` les extrait hors dépôt (modèle `Cycle_Lub_180_eclate.obj`, `assets.json` avec le plan des flexibles) ; la partie propriétaire de la page les importe (modèle permanent d'une étape de gamme, images des mémos dans `orc_config/assets`). Le modèle de l'étape 3 du cycle ORC (`orc_etape3_data.js`) reste à fournir : il s'importera de la même façon.
- Écarts voulus : GLB refusé (l'origine n'en montrait qu'une forme de remplacement) ; le modèle de la gamme n'est plus recopié dans chaque montage (fichiers de plusieurs Mo) ; plus de purge automatique au démarrage.
- Données : `orc_stepModels` / `orc_stepModelChunks`, `orc_machineModelFiles` / `orc_machineModelFileChunks` (nouvelle collection connue de `prodOrcSafe`), `orc_config/assets`. La sauvegarde de l'origine ne contient pas les modèles de gamme : à recharger une fois.
- Vérifié dans la galerie (modèle fictif) : rendu, rotation, zoom, chargement d'un .obj ; three.js hors du paquet principal.
- Fichiers : src/prodorc/view3dModel.js (+ test), Step3D.js, Montage.js, MontageSection.js, src/prodOrcViewer.js, src/prodOrcHost.js, src/prodOrcSafe.js, src/components/ProdOrc.js, src/demo/demoPages.js, scripts/orc-extract-assets.js, package.json, package-lock.json.

## V584 — Production ORC : atelier 3D en direct et écran TV (lot 5c)

Demandé : « Oui, lot 5c ». Code d'origine relu : `atelier.html` (scène three.js de l'atelier en U, zones, machines, andons, personnes animées, visite guidée, mode TV, état reçu par messages) et, dans index.html, i40State (l. 6027), photos des machines (l. 8422).

- `public/orc-atelier.html` : la page d'origine, fabriquée par `scripts/orc-atelier-build.js` (à relancer si la page d'origine change). Le dépôt étant public, le script retire les prénoms des techniciens (« Technicien 1 » à 6), les n° de PJ réels (PJ9xx fictifs) et les consignes de montage détaillées des textes d'exemple ; les noms d'étapes arrivent de la page. Corrigé au passage : messages limités à la même origine et au cadre parent, valeurs reçues échappées avant d'être écrites dans le HTML, boutons « Ouvrir la checklist » / « Photos » du panneau (ils appelaient des fonctions hors de portée et ne marchaient pas), scène en pause si « réduire les animations ». three.js r128 reste chargé depuis cdnjs par la page (comme l'origine).
- `src/prodorc/Atelier.js` : `atelierState` (machines en cours par zone avec niveau de construction, andons ouverts, alertes stock, fil des 8 derniers andons, noms d'étapes), `machinePhotoRefs`, `MachinePhotos` (photos NC et requêtes par étape, agrandissement), onglet `AtelierTab` (cadre + « Écran TV »). Test `Atelier.test.js`.
- `src/prodorc/dashModel.js` : `machinesLive` donne aussi le niveau de construction (`level`) et le nombre de photos (`nph`).
- `src/prodOrcAtelier.js` (service du Cockpit, chargé à la demande) : cadre vers la page, envoi de l'état à chaque changement, demandes reçues filtrées (origine, cadre, identifiants recopiés en texte), écran TV plein écran avec Échap / « Quitter ».
- Nouvelle règle : l'atelier 3D est une scène animée en continu (personnes, andons qui clignotent) ; elle est immobile si « réduire les animations ».
- Vérifié dans la galerie : « En direct », fil des andons, zone Banc d'essai avec sa machine, Photos et Ouvrir la checklist depuis la scène, écran TV puis Échap.
- Fichiers : public/orc-atelier.html, scripts/orc-atelier-build.js, src/prodorc/Atelier.js (+ test), src/prodorc/dashModel.js, src/prodOrcAtelier.js, src/prodOrcHost.js, src/prodOrcViewer.js, src/components/ProdOrc.js.

## V585 — Production ORC : kit pour le responsable production (lot 6)

Demandé : « Oui, lot 6 » (scripts du kit et consignes pour Claude).

- `scripts/orc-kit-lib.js` : lecture de la page (ProdOrc.js entre DÉBUT / FIN PAGE) et des fichiers `src/prodorc/*.js` (hors tests), mise en forme kit réversible (`import` → `const … = __m("…"); //@kit: <ligne d'origine>`, `export` → `/*@export*/`, imports du site commentés), découpage d'un kit renvoyé, empreinte « Base du kit » (page + tous les fichiers).
- `scripts/orc-kit.js` (`npm run kit:orc`, et `kit:production`) : `kit-orc/ProdOrc-kit.jsx` — un seul fichier artifact React : thème recopié, PageHead / NavIcon simplifiés, garde-fous `safeItem` / `frozenRows` / `safeOrc` recopiés, chaque fichier dans sa fonction entre « FICHIER prodorc/… » et sa fin, la page, un aperçu (données fictives de `src/prodorc/demoData.js`, enregistrement en mémoire filtré comme le site, services `ui` simplifiés ; caméra, 3D et atelier 3D seulement sur le site), clair / sombre, vue technicien ou responsable. Plus `Consignes-pour-Claude.md` et `Marche-a-suivre.md` (sources `scripts/orc-consignes.md`, `scripts/orc-marche-a-suivre.md`). `kit-orc/` est hors dépôt.
- `scripts/orc-import.js` (`npm run import:orc -- "<fichier>" [--dry] [--force]`, et `import:production`) : reprend la page et les fichiers ; refuse kit périmé, fichier retiré, fichier de test, import autre que react / thème / NavIcon / fichiers de la page, et — par l'arbre du code (Babel), pas par expressions régulières — tout accès au navigateur, appel extérieur, HTML injecté ou lu, code exécuté depuis du texte, adresse internet, balise script / iframe, autre chose que `orcApi` put / del / get / list et `api` put / del / setParams ; exige les exports utilisés par le site ; signale les couleurs codées en dur ; écrit, lance le build et les tests de la page, et remet tous les fichiers d'avant si l'un échoue.
- `src/prodorc/demoData.js` : jeu fictif de la galerie, sorti de `src/demo/demoPages.js`, partagé avec le kit.
- `src/prodorc/Vsm.js` : l'export SVG passe par le nouveau service `ui.downloadSvg` (`src/prodOrcHost.js`) ; `src/prodorc/view3dModel.js` : paramètre `orcApi` (règle du kit).
- Test `src/orcKit.test.js` : aller-retour exact de chaque fichier, fichiers du site acceptés par l'import, cas refusés.
- Vérifié : kit fabriqué (23 fichiers, 480 Ko), syntaxe, aperçu rendu sans erreur sur tous les onglets, import à blanc « Aucun changement », 8 retours piégés refusés, un vrai import (écriture, build, tests) puis retour à l'état d'avant.
- Fichiers : scripts/orc-kit-lib.js, orc-kit.js, orc-import.js, orc-consignes.md, orc-marche-a-suivre.md, src/prodorc/demoData.js, src/demo/demoPages.js, src/prodorc/Vsm.js, src/prodorc/view3dModel.js, src/prodOrcHost.js, src/orcKit.test.js, package.json, .gitignore.

## V586 — Retrait de l'ancienne page Production atelier

Demandé : « Retire l'ancienne page Production atelier ».

- Supprimés : `src/components/ProdAtelier.js` (plus affichée depuis la V574), `scripts/prodatelier-kit.js`, `scripts/prodatelier-import.js`, `scripts/prodatelier-consignes.md`, `scripts/prodatelier-marche-a-suivre.md`, `src/prodAtelier.test.js`.
- Gardés (servent à Production ORC) : `src/prodAtelierSafe.js` (`safeItem`, `frozenRows`), `useProdAtelier` (document `planning/prodAtelier` : tâches, accès, correcteurs), la règle Firestore `prodAtelier`, la vue `prodatelier`. Les tests des garde-fous et de `atelierRows` passent dans `src/prodAtelierSafe.test.js` (`atelierRows` vient de `ProdOrc.js`).
- `kit:production` / `import:production` lancent le kit Production ORC (V585). Le dossier local `kit-production/` (hors dépôt) peut être supprimé à la main.
- Fichiers : src/prodAtelierSafe.test.js, CLAUDE.md ; fichiers supprimés ci-dessus.

## V587 — Production ORC : checklist en deux colonnes et montage en cours dans l'en-tête

Demandé (réponses de Gabriel) : garder le style du Cockpit ; checklist en deux colonnes sur tablette paysage comme l'app d'origine ; badge « session en cours » dans l'en-tête ; accès des techniciens plus tard ; personnes clés de la référence confirmées.

- `src/prodorc/Montage.js` : quand la vue 3D est ouverte, la checklist passe en grille deux colonnes dès que la place le permet (deux fois 440 px : tablette paysage, ordinateur) — 3D à gauche, collée en haut pendant le défilement, hauteur 520 px ; étapes, sous-étapes, n° de série et navigation à droite ; une seule colonne sinon (tablette portrait, téléphone). L'ouverture de la 3D est retenue sur l'appareil.
- `src/prodorc/Step3D.js` : état ouvert / fermé et hauteur fournis par la checklist (sinon état interne).
- `src/prodorc/MontageSection.js` + `src/components/ProdOrc.js` : badge « En cours : PJ · technicien » dans l'en-tête de la page (sessionBadge de l'origine), montage ouvert sur cet appareil et pas terminé ; le toucher rouvre la checklist depuis n'importe quel onglet. Le badge « EN LIGNE » de l'origine n'est pas repris (le Cockpit signale déjà la perte de connexion).
- Vérifié dans la galerie : deux colonnes sur ordinateur, une colonne en tablette portrait, téléphone sans débordement, badge qui rouvre le montage depuis l'onglet VSM.
- Fichiers : src/prodorc/Montage.js, Step3D.js, MontageSection.js, src/components/ProdOrc.js.

## V588 — Livrables produit : date de demande choisie et livrables à demander

Demandé : « que la date de demande ne soit pas automatique… pour ajouter ceux que nous avons déjà… et si nous pensons à un livrable mais que la demande ne se fait que lors du point de lundi, pouvoir le noter et mettre la date de demande en fonction de quand on la fait ».

- `src/livrables.js` : `isAsked` (date de demande renseignée) ; `livStats` compte « en attente » seulement les livrables demandés et donne `todo` (notés, à demander).
- `src/components/LivrablesProduit.js` :
  - fenêtre « Demander un livrable » : date de demande en champ date (aujourd'hui proposé, modifiable pour saisir les demandes déjà faites) ; case « Pas encore demandé » (date vide, deadline facultative) ; bouton « Noter le livrable » ou « Enregistrer la demande » ;
  - fenêtre d'un livrable : bloc « Demande au Produit » / « À demander au Produit » — date de demande corrigeable, « Demandé aujourd'hui », « Pas encore demandé », deadline à renseigner tant qu'elle manque (obligatoire dès qu'il y a une date de demande) ;
  - page : onglet « À demander · N » en tête, pastille « à demander » dans la colonne « Demandé le ».
- Galerie : livrables de la page Manager gardés en mémoire (essais).
- Test `src/livrablesAsk.test.js`.
- Vérifié dans la galerie : livrable noté à demander (onglet « À demander · 1 »), puis passé « Demandé le 26/11/2026 » avec deadline exigée à ce moment.
- Fichiers : src/livrables.js, src/components/LivrablesProduit.js, src/demo/demoPages.js, src/livrablesAsk.test.js.

## V589 — SAV / MES : congés modifiables et changement de date d'une demande acceptée

Demandé : « BUG : le responsable SAV ne peut pas changer les congés sur la dispo des équipes » ; « quand un CdP a fait une demande de MES, il doit toujours la retrouver et pouvoir faire une demande de mise à jour de date même après validation du chef ».

- **Bug des congés** (`src/useAppData.js`, `setField` des documents SAV) : l'écriture fusionnait le champ avec l'existant (`setDoc` merge) ; un jour remis « disponible » (clé retirée de `dispo.<nom>.days`) restait en base et le congé revenait. Le champ est maintenant remplacé (`updateDoc`, création si le document n'existe pas). Concerne aussi `resa`, `techs`, `fournTypes` (remplacements voulus). Touchait tout le monde, pas seulement le responsable SAV.
- **Demandes de MES** (`src/savModel.js` : `changeOf`, `askChange`, `answerChange` ; `src/components/SavPage.js`) :
  - « Mes demandes » (vue chef de projet) : une demande acceptée montre son intervention (n°, dates actuelles, dates validées ou non avec le client, technicien) ; dernier changement de date accepté / refusé avec la réponse ;
  - demande en attente : « Modifier les dates » (vérifie qu'il reste des ressources) ;
  - demande acceptée : « Demander une autre date » (date, nombre de jours ouvrés, pourquoi — obligatoire) → `chg` en attente, « Annuler ce changement » possible ;
  - responsable SAV : changements de date en tête de « Demandes des chefs de projet » (dates actuelles → demandées, motif), « Accepter les nouvelles dates » (l'intervention prend les dates ; si elle était « Planifiée », elle repasse « À planifier » pour revalidation client) ou « Refuser » avec réponse.
- Galerie : SAV avec demandes et interventions en mémoire, une demande acceptée (INT-086) et un changement de date en attente (INT-084).
- Test `src/savChange.test.js`.
- Vérifié dans la galerie : CdP demande une autre date (affichée en attente), responsable SAV accepte (INT-084 déplacée du 27/11 au 04/12 → 08/12, « à confirmer avec le client »).
- Fichiers : src/useAppData.js, src/savModel.js, src/components/SavPage.js, src/demo/demoData.js, src/demo/demoPages.js, src/savChange.test.js.

## V590 — Achats : projets des commandes Odoo lus correctement

Demandé : « problème au niveau de l'extraction des projets dans les PO. Le champ s'appelle x_project_ids / modèle purchase.order / type many2many / widget étiquettes. L'info à remonter est celle contenue dans chacune des étiquettes ; actuellement on a un n° (8, 9…), on doit avoir PJ0424 (PJ424 dans le reste de l'outil) ».

- Cause : un Many2many se lit comme une liste d'id ; le serveur prenait cette liste pour un many2one [id, nom] et gardait un id (8, 9…). Le contrat de la page (DEV #13) prévoyait la lecture des noms, jamais écrite côté serveur.
- `functions/odoo.js` : `fieldsInfo` (fields_get avec type et modèle lié) ; `readPurchases` repère le champ sur la ligne ou la commande, lit en lots le `display_name` des étiquettes dans le modèle lié et renvoie `projetNames`.
- `functions/convert.js` : `projetsOf` (Many2many avec noms, many2one, texte séparé par des virgules), `normProjet` (majuscules, sans espace, **sans zéros en tête** : PJ0424 → PJ424, PJ0424-2 → PJ424-2) ; chaque PO porte `projets` (liste) et `projet` (projets joints par « , ») ; périmètre « seulement les fiches » : une des étiquettes est le n° d'une fiche ou une de ses machines. `functions/index.js` passe les noms à la conversion.
- `src/components/Achats.js` : même normalisation côté page (`normProjet` sans zéros en tête), pour les PO déjà enregistrés.
- Test : `functions/test/convert.test.js` (étiquettes 8, 9 → PJ424, PJ461-2 ; périmètre des fiches). 21 tests serveur.
- **À faire par Gabriel** : `firebase deploy --only functions`, puis relancer une synchronisation (Achats › Odoo) ; le champ projet des réglages doit être `x_project_ids`.
- Fichiers : functions/odoo.js, functions/convert.js, functions/index.js, functions/test/convert.test.js, src/components/Achats.js.

## V591 — CoTech : sujets par séance, fiche au format de la slide, PowerPoint

Demandé : « que les sujets aient les infos de la slide Google et qu'on puisse extraire la slide ; filtrer les colonnes ; drag & drop ; regrouper les sujets par n° de CoTech ; plus de visibilité sur les actions ; garder la trace d'un sujet passé d'un CoTech à l'autre » + « mettre toujours la possibilité de filtrer les colonnes des tableaux ». Maquette `maquettes-design/v591-cotech.html` validée (« Go émojis »).

- `src/cotech.js` : champs de la slide sur un sujet — `question`, `desc` (01 situation), `enjeux`, `proposition`, `impacts { cout, stock, technique, planning }`, `timing` (application) ; `order` (ordre de passage dans la séance) ; `hist` du sujet (`renvoi`, `place`, `retire`, `statut`, `fiche`). Fonctions `sessionTopics`, `moveTopic` (déplacé + sujets réordonnés, historique si la séance change), `lastRenvoi`, `topicActs`, `actionKpis`, `histText`, `withHist` ; émojis `TOPIC_EMO` / `ACT_EMO`.
- `src/components/CotechPage.js` : onglet Sujets = un tableau groupé par séance (à venir, « À placer », passées repliées) ; ⋮⋮ à glisser (`usePointerDnD`) ou flèches haut / bas : même séance = ordre, autre séance = renvoi (« 🔁 renvoyé du N°2 »), « Annuler » dans le message ; résumé des actions par sujet (ouvertes, en retard) qui se déplie sous la ligne ; recherche + filtres de colonne. Fiche d'un sujet = `SlideCard` (même découpage que la slide), décision / priorité / séance pour les valideurs, actions, historique en frise ; « Modifier la fiche » (valideur ou porteur) et « Proposer un sujet » = `TopicForm` avec aperçu de la slide en direct. Onglet Actions : 4 chiffres cliquables (ouvertes, en retard, pas à jour 10 j, faites ce mois) avec leur règle, colonnes Sujet et Séance, filtres de colonne.
- `src/reports/cotechPptx.js` (chargé à la demande) : PowerPoint d'une séance à la forme du modèle « BU_ORC - CoTech n°X » — garde (sujets renvoyés), ordre du jour (bloc, sujet, porteur, durée, décision ; Quick win 4 min, sujet de fond 10 min, cadrage 2, suivi 5, synthèse 3), actions en cours (12 par slide), une slide par sujet (question, 01-03, 04 impacts, 05 GO / NO GO / RENVOYÉ, application, actions) ; une seule slide pour un sujet. Textes passés par `safeDeck` (V535). `src/reports/pptxLoad.js` : chargement de pptxgenjs sorti de `CdpReport.js` (partagé).
- `src/components/ColFilter.js` (nouvelle brique) : `useColFilters(rows, getters)`, `FilterTh` (en-tête avec ⏷ : cases à cocher, recherche au-delà de 6 valeurs, « Tout cocher » / « Effacer » ; les valeurs proposées tiennent compte des autres filtres), `FilterChips` (filtres actifs, « Tout effacer »).
- Galerie : sujets d'exemple avec fiche complète et un renvoi.
- Tests : `src/cotech.test.js` (ordre, renvoi, retrait, chiffres des actions), `src/cotechPptx.test.js` (slides d'une séance et d'un sujet, PptxGenJS simulé).
- Fichiers : src/cotech.js, src/components/CotechPage.js, src/components/ColFilter.js, src/reports/cotechPptx.js, src/reports/pptxLoad.js, src/components/CdpReport.js, src/demo/demoPages.js, tests.

## V592 — Émojis discrets sur toutes les pages (niveau A)

Demandé : « mettre aussi des emoji sur toutes les autres pages mais pas trop pour pas que ça fasse trop lourd et IA » ; maquette `maquettes-design/v592-emojis.html`, niveau A choisi (« Niveau A (discret) »).

- `src/emoji.js` (nouveau) : `PAGE_EMO` / `pageEmo` (un émoji par page), `STATUS_EMO` / `statusEmo` (libellé exact d'une pastille : ✅ fait / réussi / validé, ⏳ en cours / en attente, 📝 à faire, ❌ échec, ⛔ NO GO / bloqué, 🔁 renvoyé, 🚨 en retard / arrêt, 🔥 haute, 🚚 expédiée, 📦 livré, 📨 envoyée, 📌 planifiée, 🕓 à planifier), `isSuccessMsg`, `startsWithEmo`, `emptyEmo` (🎉 rien à traiter, 🔎 recherche vide, 📭 sinon).
- `src/components/SharedUI.js` : `PageHead` / `BarHead` mettent l'émoji de la page devant le titre (sauf titre déjà mis en forme, accueil) ; `Pill` ajoute l'émoji d'un statut reconnu (`emo={false}` pour l'éviter) ; `EmptyState` montre l'émoji au lieu de l'icône ; le message (`Toaster`) montre ✅ pour une réussite, rien de plus si le texte commence déjà par un émoji.
- Règles : jamais seul (toujours avec le mot), jamais dans un chiffre, un seul par élément, le même partout ; le menu garde ses icônes Phosphor ; onglets et titres des cadrans sans émoji (niveau B non retenu).
- `CotechPage.js` : titre sans émoji écrit à la main (il vient de `pageEmo`).
- Test : `src/emoji.test.js`.
- Fichiers : src/emoji.js, src/components/SharedUI.js, src/components/CotechPage.js, src/emoji.test.js.

## V593 — Filtres de colonne sur les tableaux

Demandé : « mets les filtres de colonne sur les autres tableaux » (suite de la V591, règle « tout tableau de données propose le filtre par colonne »).

- `src/components/ColFilter.js` : `FilterTh` trie aussi (`sort`, `onSort`, `sortCol`, comme `SortTh`, `aria-sort`) ; `WithColFilters` (le crochet dans un petit composant, pour les gros composants) ; menu des valeurs au-dessus des fenêtres (z-index 10040).
- SAV / MES (`SavPage.js`) : `SortHead` accepte `fc` / `filt` — tickets (PJ, type, priorité, avancement, responsable), interventions (PJ, objectif, type, équipe, statut), parc (lieu, ORC, fournitures, application, contrat) ; tri et filtres ensemble.
- Livrables produit : projet, livrable, livré. Modifications (`ChangesTable.js`) : PJ, départ (retardé, avancé, modifié, inchangé). Passeport ORC › S/N et états (`Series.js`) : gamme, chef de projet, pays, état, S/N renseigné ou manquant. Cash in › prévu (`CashInPlanned.js`) : PJ, jalon, type. Manager (`ManagerPanel.js`) : charge par PJ et initial vs révisé (PJ, gamme).
- Hors champ : les pages de kit (Achats / Appro, Production turbines, Production ORC) n'importent que React, theme, PageHead, NavIcon ; à faire par leur kit. La Liste garde ses filtres (`listViews.js`). Les tableaux de saisie, les matrices (compétences, usage) et les documents imprimés n'ont pas de filtre.
- Fichiers : src/components/ColFilter.js, SavPage.js, LivrablesProduit.js, ChangesTable.js, Series.js, CashInPlanned.js, ManagerPanel.js.

## V594 — Filtres de colonne dans les pages de kit

Demandé : « Oui, dans les kits » (suite de la V593).

- Les pages de kit n'importent que React, theme, PageHead, NavIcon (et leurs fichiers pour Production ORC) et ne touchent pas au navigateur : version **kit** du filtre, sans portail ni `document` — `useColF(lignes, getters)`, `FBtn` / `FTh` (bouton ⏷), `FBar` (au-dessus du tableau : valeurs de la colonne ouverte en cases à cocher, recherche au-delà de 6, « Tout cocher », « Effacer », « Fermer », puis filtres actifs en puces), `WithColF` (le crochet dans un petit composant, pour les tableaux rendus dans une fonction). La liste s'ouvre au-dessus du tableau, donc jamais coupée par son défilement.
- **Achats / Appro** (`Achats.js`, dans la page) : PO (fournisseur, statut PO, projet, source ; « Afficher plus » garde sa limite), lignes par machine (machine, fournisseur, statut appro), transports (machine, fournisseur, statut transport), articles (type, famille ORC, scope, fournisseur, actif).
- **Production turbines** (`ProdTurbines.js`, dans la page) : rangée « Filtrer : Étape ⏷ · Projet ⏷ · Type ⏷ » au-dessus de chaque tableau (`board` : turbines, reconditionnement, arbres, roues).
- **Production ORC** : nouveau fichier du kit `src/prodorc/colFilter.js` ; à l'atelier (`ProdOrc.js` : client, gamme, étape), composants manquants (`Terrain.js` : PJ, composant, reçu), stock (`Stock.js` : emplacement, fournisseur, à côté du tri).
- Kits régénérés (`npm run kit:achats`, `kit:jeremie`, `kit:orc`) ; les trois imports à blanc passent leurs contrôles (« Aucun changement par rapport au site »).
- Fichiers : src/components/Achats.js, src/components/ProdTurbines.js, src/components/ProdOrc.js, src/prodorc/colFilter.js, src/prodorc/Terrain.js, src/prodorc/Stock.js.

## V595 — CoTech : slide avant la décision ; tri au clic sur les colonnes

Demandé : « je dois pouvoir faire un PowerPoint avant de savoir si c'est GO, NO GO… le PowerPoint sert de support à la décision » ; « un moyen de trier par topics à renvoyer (dans tout le Cockpit on doit pouvoir trier en cliquant sur le nom de la colonne) » ; « me laisser choisir les émojis des titres (avec maquette) ».

- **CoTech** (`CotechPage.js`) : « Valider » (onglet À valider) met le sujet **« À présenter »** (il reçoit son n° CT_xxx) au lieu de GO ; GO / NO GO / Renvoyé se décident en séance (fiche du sujet). Bouton **« Slide »** sur chaque sujet à valider. Le n° est donné dès que le sujet quitte « À valider ». Ordre du jour du PowerPoint : décision « À décider » tant qu'elle n'est pas prise (`reports/cotechPptx.js`). Les sujets déjà passés à GO par l'ancien bouton gardent leur statut.
- **CoTech, tri** : vue **« Par séance / Liste »** (liste = toutes séances, colonne Séance) ; tri au clic sur Ordre, N°, Sujet, Type, Gamme, Porteur, Priorité, Statut (ordre : renvoyé, à présenter, à valider, GO, NO GO, clos), Actions ; actions triables (ID, quoi, sujet, qui, échéance, statut, séance, dernier mot). Le glisser-déposer ne marche qu'en vue par séance sans tri ; « Revenir à l'ordre de passage ».
- **`ColFilter.js`** : `useColFilters(rows, getters, { sortBy, sort })` filtre puis trie ; le libellé de chaque `FilterTh` trie (croissant, décroissant, ordre d'origine ; vides en bas) ; `FilterTh nofilter` = tri seul ; `WithColFilters sortBy`. Ajouté : Cash in prévu (date, montant), Passeport ORC (N° PJ, projet), Modifications (écart du départ), Manager (heures atelier / autom). Test `src/colFilter.test.js`.
- **Kits** : `useColF(rows, getters, sortBy)` trie aussi, `FTh` trie au clic (`nofilter` = tri seul). Achats : PO (n°, commande, livraison), lignes (réf, cde au plus tard, liv. cible, liv. prévue), transports (pick-up, arrivée, livraison attendue), articles (réf, désignation) ; Production ORC : à l'atelier (PJ, tests, départ), manquants (depuis, attente, bloquant). Kits régénérés, imports à blanc acceptés.
- **Maquette** `maquettes-design/v595-emojis-titres.html` : choix de l'émoji de chaque titre de page (actuel + 5 propositions, « Aucun », le sien), aperçu du titre, « Copier mon choix ».
- Fichiers : src/components/CotechPage.js, src/reports/cotechPptx.js, src/components/ColFilter.js, CashInPlanned.js, Series.js, ChangesTable.js, ManagerPanel.js, Achats.js, ProdTurbines.js, ProdOrc.js, src/prodorc/colFilter.js, Terrain.js, src/colFilter.test.js.

## V596 — Émojis des titres choisis

Choix de Gabriel dans `maquettes-design/v595-emojis-titres.html`, appliqué dans `PAGE_EMO` (`src/emoji.js`) :

- Avec émoji : Planning 🗓️ (aussi titre de la Liste, du Gantt et du Calendrier dans le site), Tests ⚡, Production ORC 🏭, Turbines ⚙️, Achats / Appro 📦, SAV / MES 🛠️, Commentaires 💬, Projets 📁, Passeport ORC 🪪, Finance 💶, KPI 📈, CoTech 🗣️, Personnes et accès 🗝️, Réglages 🔧, Demandes 📥.
- Sans émoji : Accueil, Liste, Gantt, Calendrier, Planificateur, Production turbines, Modifications, Livrables produit, Retards.
- Statuts, messages de réussite et états vides inchangés (niveau A).
- Fichiers : src/emoji.js, src/emoji.test.js.

## V597 — CoTech : tri sur tous les sujets ; Passeport ORC filtré par CdP ORC et gamme

Demandé : « CoTech : je veux trier aussi les colonnes sans le regroupement par séance » ; « Passeport ORC : pouvoir filtrer par CdP ORC, par gamme ».

- **CoTech** (`CotechPage.js`) : dès qu'une colonne est triée, la liste n'est plus regroupée par séance (vue Liste, colonne Séance) ; « Par séance » ou « Revenir à l'ordre de passage » enlève le tri. `ColFilter.js` : `fc.clearSort()`.
- **Passeport ORC** (`MachinePassport.js`) : sélecteurs **CdP ORC** (`orcChefsOf`, chef ORC pour un EPC) et **Gamme** en haut des vues Passeport et Configurations, « Tout effacer » ; le choix de la machine (‹ ›, liste cherchable) ne propose que les machines filtrées, message « Aucune machine pour ce CdP ORC et cette gamme ». `PassportConfigs.js` : son sélecteur de gamme est remplacé par celui du haut (`gLabel`). S/N et états (`Series.js`) : le filtre de la colonne chef porte sur le CdP ORC.
- Fichiers : src/components/CotechPage.js, src/components/ColFilter.js, src/components/MachinePassport.js, src/components/PassportConfigs.js, src/components/Series.js.

## V598 — Copie vers la bêta : CoTech et Production ORC

Signalé : « quand je copie la prod vers la bêta, les infos CoTech ne se copient pas ».

- Cause : la copie (bandeau bêta, `AppChrome.js`) lit d'abord la liste de tous les documents ; si cette lecture est refusée, elle repart d'une liste écrite à la main (`BETA_DOCS` + `BETA_EXTRA`) où manquaient les documents ajoutés depuis la V431 : `cotech`, `livrables`, `retours`, `prodAtelier`, `atelierGoals`, `changeLog`. Ils y sont (`src/betaCopy.js`).
- Production ORC vit dans ses propres collections (`orc_sessions`, `orc_photos`, modèles 3D…), jamais copiées : la copie les reprend vers `beta_orc_*` à l'identique (documents absents de la production retirés), par lots de 400 écritures et d'environ 6 Mo (`orcCopyPlan`).
- Le message final dit si la liste de secours a servi et compte les éléments de Production ORC ; un échec nomme la collection.
- À vérifier par Gabriel en bêta : relancer « Copier la production vers la bêta » et lire le message.
- Test : `src/betaCopy.test.js`.
- Maquette (hors version) : `maquettes-design/v598-cotech-slides.html`, trois directions pour le PowerPoint du CoTech.
- Fichiers : src/betaCopy.js, src/components/AppChrome.js, src/betaCopy.test.js.

## V599 — CoTech : un PowerPoint pensé pour décider (direction B)

Demandé : « retravaille à fond le PowerPoint afin qu'il soit bien lisible et bien compréhensible par tout le monde » ; maquette `maquettes-design/v598-cotech-slides.html`, direction **B · la question au centre** choisie.

- `src/reports/cotechPptx.js` réécrit :
  - **garde** : bandeau sarcelle « Comité technique n°X », date en toutes lettres, « Aujourd'hui on tranche » = les questions des sujets (6 au plus, 22 pt jusqu'à 4, sinon 16 pt), puis renvoyés et point sur les actions (retards en rouge) ;
  - **déroulé** : frise du temps (cadrage 2 min, actions 5, sujet de fond 10, quick win 4, synthèse 3), puis tableau sujet / porteur / priorité / décision (« ☐ GO ☐ NO GO ☐ Renvoyé » tant que rien n'est décidé, la décision en couleur sinon) ;
  - **actions en cours** sur une slide : en retard ou sans date (rouge), cette semaine (orange), plus tard ; « + N dans le Cockpit » au-delà ;
  - **sujet** = note de décision : à gauche (fond sarcelle clair) n°, priorité, porteur, gamme, type, renvoi, titre, **la question** (24 pt, 21 ou 18 pt si longue), ce que propose le porteur, application ; à droite les faits et « si on ne fait rien », **ce que ça change** (point de couleur = niveau), actions décidées ; en bas la **décision** GO / NO GO / RENVOYÉ (pleine si prise, sinon « à prendre en séance ») et le n° de slide « 4 / 7 ».
  - Lisibilité : 13 pt au moins, textes trop longs coupés avec « (suite dans la fiche) » ; géométrie contrôlée (aucun débordement ni chevauchement, même avec 7 sujets aux textes très longs).
- **Niveau des impacts** : `topic.impactLvl = { cout, stock, technique, planning }` (« faible », « moyen », « fort », facultatif), choisi dans la fiche à côté de chaque impact.
- **Aperçu** dans le Cockpit (`SlideCard`) au même format.
- Exemple : `maquettes-design/v599-exemple-cotech.pptx` (données fictives, hors dépôt).
- Test : `src/cotechPptx.test.js`.
- Fichiers : src/reports/cotechPptx.js, src/components/CotechPage.js, src/cotechPptx.test.js.

## V600 — Liste : tri par arrivée, dates passées en tête

Demandé : « quand je trie par date d'arrivée sur la liste, les dates dans le passé doivent être en premier ».

- `TableView.js` : pour la colonne **Arrivée**, le tri croissant (2e clic sur le nom de la colonne, ou « Dates passées d'abord » dans le menu de la colonne) est chronologique : dates passées en tête, puis à venir, PJ sans date en bas. L'ancien choix « Date la plus ancienne d'abord » est fusionné. Les autres colonnes de date gardent « Prochaine date d'abord ».
- Fichiers : src/components/TableView.js.

## V601 — Tableaux à pleine hauteur, plus de barre de défilement inutile

Demandé : « les tableaux ne prennent pas toujours toute la taille de page ; ne pas mettre de barre de défilement sur la page si cela ne sert à rien ».

- Cause 1 : `body` gardait la marge du navigateur (8 px) alors que l'enveloppe fait `100vh` → toute page défilait de 16 px. `styles.css` : `html, body { margin: 0 }`.
- Cause 2 : hauteurs réglées à la main (`calc(100dvh - 170px)`, `- 300px`…), fausses dès que l'en-tête change. Nouveau crochet `useFitHeight` (`src/fitHeight.js`) : la zone qui défile s'arrête au bas de la fenêtre, en gardant visible ce qui est dessous (barre du Gantt, marges) ; recalculé au redimensionnement et quand le haut de la page change. Appliqué à la Liste (`TableView.js`, `boxSizing: border-box`), au Gantt (`GanttView.js`), au Calendrier (`CalendarView.js`), à S/N et états (`Series.js`) et aux Configurations du Passeport (`PassportConfigs.js`). L'ancien `calc` reste en repli avant la première mesure.
- Fichiers : src/fitHeight.js, src/styles.css, src/components/TableView.js, GanttView.js, CalendarView.js, Series.js, PassportConfigs.js.

## V602 — Gantt : l'année en un coup d'œil, à présenter et à exporter en PDF

Demandé : « le Gantt doit être plus un outil de présentation » ; maquette v604 « A · Le fil de l'année » retenue : « rendons ça plus pro pour montrer aux utilisateurs, CODIR et même client l'avancée et comment ENOGIA est chargé ; export PDF ; couleurs en fonction de la gamme ; drapeau du pays ».

- Nouveau `src/components/GanttYear.js` (chargé à la demande) : l'année de janvier à décembre (◀ ▶ pour changer d'année), trimestres marqués, mois en cours surligné, trait d'aujourd'hui. Une ligne par machine présente à l'atelier dans l'année (triée par départ) : plaque de PJ, drapeau (`CountryFlag`), client, gamme ; fil à la couleur de la gamme (`gammeInk` : `GAMME_COLORS` foncée jusqu'à 3:1), plein jusqu'au début des tests puis clair ; rond creux = arrivée, rond or = début des tests, losange = départ (plein si partie) ; dates d'arrivée et de tests écrites sur le fil, date de départ dans une colonne à droite. En tête : machines parties / départs de l'année, à l'atelier aujourd'hui, départs d'ici le 31/12, machines suivies. **Charge de l'atelier** : machines présentes par mois, empilées par gamme (`monthLoad`, règle écrite sous le bloc). Clic sur une ligne = fiche du PJ.
- **Pays seulement** (`enogia_gy_anon`) : remplace le nom du client par le pays, pour une présentation externe.
- **Exporter en PDF** (`printYear`) : impression A4 paysage de la seule carte de l'année (`body.e-print-gy`, styles.css), titre du document « ENOGIA - Planning des machines ORC AAAA ».
- Page Gantt (`App.js`) : vue de l'année par défaut, **Vue détaillée** = l'ancien Gantt (bouton « Vue de l'année » pour revenir) ; choix mémorisé sur le poste (`enogia_gantt_mode`). Galerie : `gantt-annee`.
- Clés localStorage : `enogia_gantt_mode`, `enogia_gy_anon`.
- Fichiers : src/components/GanttYear.js, src/components/GanttView.js, src/App.js, src/styles.css, src/demo/demoPages.js.

## V603 — Accueil : la gestion des accueils par rôle passe dans Réglages

Demandé : « depuis ma home page je ne veux plus voir “Accueil de” et “Gérer les accueils” (mettre cette info dans Réglages) ».

- `HomeView.js` : plus de barre « Voir l'accueil de [poste] / chef / testeur / Gérer les accueils par rôle » ni de phrase « Vue telle que la personne la voit » ; hors gestion, le propriétaire voit son propre accueil (`role` ne lit `viewAs` qu'en mode gestion). En quittant la gestion (`onCloseManage`), retour à Manager › Réglages › Accueils par rôle.
- `ManagerPanel.js` : onglet **Accueils par rôle** dans Réglages (propriétaire), carte `HomeRolesEntry` + bouton « Gérer les accueils par rôle » (`onOpenHomeRoles`) qui ouvre l'écran `HomeRoles` existant sur l'accueil (`enogia_home_manage` = 1).
- Fichiers : src/components/HomeView.js, src/components/ManagerPanel.js, src/App.js.

## V604 — Gantt de l'année : épuré, aux couleurs du calendrier

Demandé (maquettes v605 à v609) : « sans la charge, le départ doit être comme la date d'arrivée, enlève le décompte en haut » ; « barres plus épaisses, on ne change pas la police du site » ; « les couleurs qu'on utilise dans le calendrier ».

- `GanttYear.js` : plus de bloc Charge de l'atelier (`monthLoad`, `LoadStrip` retirés) ni de chiffres en tête ; plus de colonne Départ : la date de départ est écrite au-dessus du fil, finissant au losange (à droite du losange si le fil est court ; « jj/mm/aa → » au bout de l'année). Barres de 12 px, lignes de 58 px : production (arrivée → tests) en marine et tests / finition en or, couleurs d'étape du calendrier (`stageSoft`) ; anneau d'arrivée bleu (foncé en clair pour rester visible), rond or des tests, losange vert du départ (plein si partie), cerclés de la couleur de la carte. Plus de couleur par gamme (`gammeInk` retiré) : la gamme est écrite en gris sous le client. Polices du site inchangées.
- Galerie `gantt-annee` : attentes mises à jour.
- Fichiers : src/components/GanttYear.js, src/demo/demoPages.js.

## V605 — Finance : le tableau complet devient une page du site

Demandé : « comment faire pour que Cash in ne soit plus un artefact ? » ; maquette `maquettes-design/v610-finance-tableau.html`, « code moi la première version ».

- Nouveau `src/components/CashBoard.js` (onglet Jalons) + `CashBoardTabs.js` (Cash par mois, Projets, Écarts, fenêtre liste de jalons) + `src/cashBoardModel.js` (chiffres, À traiter, repère des dates, modifier / ajouter / renommer, testé : `cashBoardModel.test.js`) + `src/cashBoardUi.js` (formats) + `src/cashinExport.js` (export Excel Synthèse / Jalons / Cash par mois, `xlPrint`). Mêmes données (`planning/cashin` : rows, labels, totals, owners) et mêmes règles d'édition (`cashinModel.applyEdit`) que l'artefact.
- **Jalons** : 4 chiffres, À traiter (Tout / À facturer / À encaisser, Prévenir 7 j à mois prochain, Prévu jusqu'à fin 2026), recherche, statuts avec compteurs, responsable, masquer payés / PJ tout EPC, dates jour / semaine / mois, tableau par PJ (en-tête : numéro, nom, responsable, montant, PJ EPC, barre encaissé / facturé, prochain encaissement, repli, ajouter un jalon), colonnes regroupées et triables, saisie dans les cellules, payé forcé, Produit, EPC, fenêtre du jalon (écarts, causes du retard, explication, changer de PJ — remplace le glisser), suppression avec « Annuler », ajout de PJ. Enregistrement 600 ms après la dernière saisie (document entier, validé), jalons Produit recopiés pour l'accueil du responsable produit.
- **Cash par mois** (initial / encaissé / prévu, tenue des dates, clic = jalons du mois ; matrice PJ × mois), **Projets** (triable, clic = jalons du PJ), **Écarts** (4 chiffres, écart choisi par mois / semaine / PJ / responsable / jalon, moyenne ou pire).
- `CashInTab.js` : `CashBoardHost` (Jalons liés au planning, Liaisons avec l'ordo, bandeau des jalons liés décalés) ; **Ancien tableau** = l'artefact `public/cashin.html` dans son cadre, gardé pendant la transition (`enogia_ci_legacy`). Les responsables ne sont plus une liste écrite dans le code : saisie libre avec propositions tirées des responsables déjà choisis.
- Galerie `cash-full` : la nouvelle page, enregistrement simulé.
- Clés localStorage : `enogia_ci_tab`, `enogia_ci_aview`, `enogia_ci_horizon`, `enogia_ci_hidepaid`, `enogia_ci_hideepc`, `enogia_ci_dmode`, `enogia_ci_legacy`.
- Fichiers : src/components/CashBoard.js, src/components/CashBoardTabs.js, src/cashBoardModel.js, src/cashBoardModel.test.js, src/cashBoardUi.js, src/cashinExport.js, src/components/CashInTab.js, src/demo/demoExtra.js.

## V606 — Finance : toute la page défile

Demandé : « dans la version codée, il faut qu'on défile sur toute la page et pas que sur le tableau des jalons ».

- `CashBoard.js` : le conteneur du tableau des jalons n'a plus de hauteur maximale (`useFitHeight` retiré) ; seule la largeur défile (`overflowX: auto`), la page défile en hauteur. Les en-têtes de colonnes ne restent donc plus collés en haut en descendant.
- Fichiers : src/components/CashBoard.js.

## V607 — Finance : statut changé sur place, délais de paiement, cash par mois avec totaux

Demandé : « je dois avoir rapidement les infos de délais de paiement », « je dois aller dans le pop-up (mets le central) pour changer le statut », « ambitieuse ne veut pas dire le moins d'info mais le plus optimisé à l'utilisation », retrouver « le cash in par mois avec un tableau et le montant global en bas de chaque colonne » ; maquette `maquettes-design/v612-finance-pilotage.html`, « code la V612 ». Les vues Encaissements et Fiche du lundi ne changent pas.

- **Onglets** : Vue d'ensemble, Jalons, Cash par mois, Délais de paiement (pastille = paiements en retard), Écarts, Projets ; Export Excel et « Ajouter un PJ » dans la barre du haut.
- **Six chiffres** (Vue d'ensemble, Cash par mois ; un clic ouvre l'onglet qui les détaille) : encaissé de l'année (attendu fin déc., initial), paiements en retard, encours client, à facturer sous 30 j, délai de paiement réel moyen (vs contrat), part payée dans le délai.
- **Vue d'ensemble** : cumul de l'année (encaissé, prévu, initial), « Ce qui bloque » (retards classés par montant, statut modifiable sur la ligne), 8 prochaines semaines + « Échu » (clic = jalons), bouton « Prévu jusqu'à fin 2026 ».
- **Jalons** : tableau en lecture, modifiable d'un clic (montant, délai, date de facture, date d'encaissement) ; colonnes Jalon, Montant (% du PJ), Facture (émise ou prévue, écart, initiale), Délai, Encaissement (reçu ou prévu, écart, initial), **Échéance** (« dans 12 j », « +18 j de retard », « payé en 37 j, contrat 30 j »), Statut, Commentaire ; filtres À traiter cette semaine / Paiements en retard / À facturer / Non payés / Payés / Tous (mémorisé), point rouge = retard, orange = à traiter cette semaine. En-tête du PJ : frise des encaissements, **délai moyen de paiement du client**, barre encaissé / facturé (numéro, nom, responsable, montant, EPC, ajout d'un jalon gardés).
- **Menu de statut** (`StatusMenu`, clic sur la pastille, partout) : Facture émise le…, Décaler la facture prévue, Paiement reçu le…, Relance envoyée (notée dans le commentaire), Nouvelle date promise, Retirer la facture / le paiement / le payé forcé ; date du jour remplie ; chaque action propose « Annuler » (`quickAction`).
- **Fiche du jalon au centre** (`Pop` centrée) : parcours Facture initiale → émise → Échéance → Payé avec écarts, nom, montant, délai, toutes les dates, EPC, Produit, payé forcé, écarts, causes du retard, commentaire, changer de PJ, supprimer, ◀ ▶ pour passer au jalon suivant de la liste.
- **Cash par mois** (`CashMoisGrid`) : graphique et tableau PJ × mois sur les mêmes colonnes, en bas de chaque colonne total, initial et écart cumulé ; Encaissements / Facturation ; clic sur une barre ou une case = ses jalons. Remplace l'ancien Cash par mois.
- **Délais de paiement** : encours et balance âgée (non échu, 1–30, 31–60, plus de 60 j), liste des factures en attente avec statut modifiable, comportement de paiement par client (contrat, délai réel moyen, écart, un point par paiement, factures en attente).
- Calculs ajoutés à `cashBoardModel.js` (testés) : `payDelay`, `dueInfo`, `clientDelay`, `agedBalance`, `financeKpis`, `yearCurve`, `weeksAhead`, `cashMonths`, `quickAction`.
- Retirés : bloc « À traiter » (remplacé par le filtre et « Ce qui bloque »), affichage des dates en semaine / mois, case « Masquer les payés » (filtre « Non payés »).
- Clés localStorage : `enogia_ci_tab2` (remplace `enogia_ci_tab`), `enogia_ci_flt`, `enogia_ci_mmode` ; plus lues : `enogia_ci_aview`, `enogia_ci_horizon`, `enogia_ci_hidepaid`, `enogia_ci_dmode`.
- Fichiers : src/components/CashBoard.js, src/components/CashBoardViews.js (nouveau), src/components/CashBoardTabs.js, src/cashBoardModel.js, src/cashBoardModel.test.js, src/demo/demoExtra.js.

## V608 — Finance : l'initial de Cash par mois suit la même règle que l'export Excel

Demandé : « teste l'export Excel avec la nouvelle page ». Export déclenché depuis la galerie (`cash-full`), fichier capturé et relu : 3 feuilles (Synthèse, Jalons, Cash par mois), en-têtes d'impression, pas de plan avec ajustement à la page (V371), totaux identiques à la page (encours 291 400 €, cash 611 k€). Un écart trouvé et corrigé : la page prenait l'initial uniquement dans l'encaissement initial ; l'export (et l'ancien tableau, `monthKeys`) prend l'encaissement initial, **à défaut le prévu, à défaut le reçu**.

- `cashBoardModel.js` : `encIni` / `factIni` (même règle que `monthKeys`) utilisés par `cashMonths`, `yearCurve` et l'initial de `financeKpis` ; un jalon payé compte pour son montant reçu (`paidAmount`) dans Cash par mois, comme l'export.
- Règle écrite sous Cash par mois et sous la courbe de l'année.
- Test ajouté (`cashBoardModel.test.js`).
- Fichiers : src/cashBoardModel.js, src/cashBoardModel.test.js, src/components/CashBoardViews.js.

## V609 — Finance : retards en rouge dans Cash par mois, un paiement ne touche plus qu'un jalon

Demandé : « mettre une couleur rouge quand les jalons sont en retard sur le cash in par mois (se mettre directement sur le mois en cours) » et « attention, il y a des jalons marqués payés alors qu'avant ils étaient prévus et non faits ».

- **Jalons passés « payé » par erreur** : la règle du statut est la même que dans l'ancien tableau (payé = paiement reçu saisi, ou payé forcé). La cause trouvée dans le code : les modifications par identifiant (`editRow`, `quickAction`, `setEncReelle` de la vue Encaissements) touchaient **tous** les jalons portant cet identifiant — un jalon sans identifiant ou qui partage celui d'un autre faisait passer plusieurs jalons « payé » d'un coup (l'ancien tableau ne modifiait que le premier). Corrigé : une action ne touche qu'un jalon et jamais un jalon sans identifiant ; `ensureIds` (cashinModel) donne à chaque jalon un identifiant propre et stable (rang + PJ + jalon + montant), appliqué à la lecture par le Tableau complet et la vue Encaissements (et dans sa transaction), enregistré avec la prochaine modification ; bandeau dans le Tableau complet quand des identifiants ont été réparés. Les jalons déjà passés « payé » à tort ne sont pas remis automatiquement : à vérifier (filtre « Payés », tri par Encaissement, même date de paiement).
- **Cash par mois** : en retard = pas payé et encaissement prévu dépassé (facture émise ou non ; en facturation : facture pas émise et date dépassée) ; cases rouges avec « ! », part rouge dans la barre, ligne « dont en retard » en bas des colonnes ; la table s'ouvre sur le mois en cours (défilement horizontal) ; cases un peu plus claires (contraste).
- Tests ajoutés (`cashBoardModel.test.js`).
- Fichiers : src/cashinModel.js, src/cashBoardModel.js, src/cashBoardModel.test.js, src/components/CashBoard.js, src/components/CashBoardViews.js, src/components/CashInEncaissements.js.

## V610 — Finance : le graphique de Cash par mois se réduit

Demandé : « pouvoir réduire le graphique au-dessus du tableau cash par mois ».

- `CashMoisGrid` : bouton « Réduire le graphique » / « Afficher le graphique » (aria-expanded) ; replié, seule la ligne du graphique disparaît (tableau PJ × mois et totaux inchangés).
- Clé localStorage : `enogia_ci_mchart` (« 0 » = graphique réduit).
- Fichiers : src/components/CashBoardViews.js.

## V611 — Finance : une colonne par information dans le tableau des jalons

Demandé : « j'ai du mal à voir la démarcation entre les colonnes » ; maquette `maquettes-design/v613-finance-colonnes.html`, choix « C, une colonne par info ».

- `CashBoard.js` (`Row`, `COLS`, `GROUPS`, `SORT`) : colonnes Jalon, Montant | Facture : Date, Initiale, Écart | Délai : Jours | Encaissement : Date, Initial, Écart | Où on en est : Échéance, Statut ; ligne de titres de groupe au-dessus des en-têtes ; filet vertical au début de chaque groupe ; toutes les colonnes triables (écarts compris).
- Le commentaire (causes + note) passe sous le nom du jalon (clic = fiche) ; « % du PJ » dans la bulle du montant ; l'explication de l'échéance (« échue le… ») dans la bulle de la case.
- Ligne survolée surlignée (classe `enogia-kpi-row`).
- Fichiers : src/components/CashBoard.js.

## V612 — Livrables produit : une couleur par projet

Demandé : « dans les livrables produit, mettre des couleurs pour différencier les PJ ».

- `LivrablesProduit.js` : chaque projet (PJ de base, toutes machines comprises, `pjBase`) reçoit une couleur de la palette catégorielle `CAT_COLORS` (V192), dans l'ordre des PJ ; la case Projet porte une bande de 4 px et un fond pâle de cette couleur (mêlé à `T.card`, suit le clair / sombre). Le numéro de PJ reste écrit (second signe). Au-delà de 9 projets, les couleurs reviennent.
- Fichiers : src/components/LivrablesProduit.js.

## V613 — Retards : le retard du départ affiché quand on déclare un retard

Demandé : « quand je déclare un retard je dois avoir le nombre de retard à côté afin de mettre le bon nombre de jours » et « ne pas mettre de fond pâle sur la cellule projet ».

- **Déclarer un retard** (Manager › Retards, tiroir `DelaysTab` de `ManagerParts.js` ; fiche d'un PJ et fenêtre projet, `DelayAllocations` de `ProjectModal.js`) : au-dessus de la durée, « Départ +N j vs initial · déjà déclaré M j · reste K j à expliquer » (départ actuel − départ du planning initial, `r.drift` ; somme des retards déjà déclarés du PJ) ; bouton « Mettre K j » qui remplit la durée. En « Plusieurs PJ », une ligne par PJ choisi (6 au plus affichées). Sans départ initial : « retard du départ inconnu ».
- **Livrables produit** : la case Projet garde la bande de couleur du projet, sans fond pâle.
- Fichiers : src/components/ManagerParts.js, src/components/ProjectModal.js, src/components/RowDetail.js, src/components/LivrablesProduit.js.

## V614 — Synthèse du lundi des chefs de projet, par mail à 10 h

Demandé : « une synthèse pour les projets d'Emmy et de Clément chaque lundi matin à 10 h… un résumé des modifications entre la semaine n-1 et la semaine actuelle », contenu choisi : dates et état, retards et commentaires, point de la semaine, finance ; « juste un résumé par cdp » ; destinataire : « que moi ». Maquette `maquettes-design/v614-synthese-lundi-cdp.html`.

- **Calcul** `src/cdpWeekly.js` (pur, testé `cdpWeekly.test.js`, copié dans `functions/shared` par `scripts/sync-functions.js`) : pour chaque chef de projet (`chefOf` : correction du site, puis synchro Suivi ORC, puis base `PJ_META`), ses PJ et, pour chacun, Dates (arrivée, tests, départ face à la photo du lundi précédent), État, Retard (retards déclarés depuis, reste à expliquer = départ − départ initial − retards), Commentaires (hors privés), Point (voyants de la fiche projet S vs S-1, actions closes, nouvelles actions, nouveaux risques, point non rempli, livrables produit livrés ou annoncés), Finance (jalons facturés ou payés, nouveaux retards de paiement) ; projets triés par importance, « Sans changement » en une ligne ; 4 chiffres en tête. `cdpHtml` (mail, valeurs échappées), `cdpText`, `cdpSubject`, `snapshotOf`.
- **Envoi** `functions/index.js` : `syntheseCdpLundi` (lundi 10 h, heure de Paris, production, sauf `off`, une fois par lundi) → `gabriel.vincent@enogia.com` (ou `cdpWeekly.to`, @enogia.com seulement) ; chefs suivis `cdpWeekly.chefs` (défaut Emmy, Clément) ; après l'envoi automatique, la photo de la semaine est enregistrée (`cdpWeekly.last`). Test à la demande : `syntheseCdpDemandeProd` / `syntheseCdpDemandeBeta` sur `cdpWeekly.ask` (ne change pas la photo). Mêmes secrets que la fiche du lundi (`MAIL_USER`, `MAIL_PASS`). Le premier mail compare retards, commentaires, point et finance ; les dates et états à partir du deuxième.
- `PJ_META` sort dans `src/pjMetaBase.js` (module pur, repris par `pjMeta.js`) pour être lu par le serveur.
- **Réglage** : Manager › Personnes et accès, bloc « Synthèse du lundi des chefs de projet » (`CdpWeeklyPanel.js`, crochet `useCdpWeekly`) : destinataire, chefs suivis, dernier envoi, « M'envoyer un test », « Suspendre / Reprendre l'envoi ».
- Document `planning/cdpWeekly` (+ `beta_`) : lu et écrit par le propriétaire seul (`firestore.rules`).
- Galerie : `cdp-lundi` (le mail avec des données fictives).
- **À faire par Gabriel** : `firebase deploy --only firestore:rules,functions` (le predeploy recopie `functions/shared`), puis « M'envoyer un test ».
- Fichiers : src/cdpWeekly.js, src/cdpWeekly.test.js, src/pjMetaBase.js, src/pjMeta.js, src/components/CdpWeeklyPanel.js, src/components/ManagerPanel.js, src/useAppData.js, src/appDocs.js, src/demo/demoExtra.js, scripts/sync-functions.js, functions/index.js, functions/shared/cdpWeekly.mjs, functions/shared/pjMetaBase.mjs, firestore.rules.

## V615 — Passeport ORC : un seul défilement sur les écrans à 150 %

Demandé : « défilement de la barre à droite n'est pas bon quand les gens ont un écran en ×150 sur Windows : Passeport ORC ».

- Cause : le livre du passeport (`.pb-frame`, `PassportBook.js`) descend jusqu'au bas de la fenêtre, mais avec un minimum de 460 px (480 px dans `styles.css`). Sur un écran 1920 × 1080 à 150 % (fenêtre d'environ 610 px de haut, 300 px d'en-tête), le livre dépassait : la page entière défilait (166 px) en plus de la page du livre.
- Correction : minimum `BOOK_MIN` = 280 px dans le calcul de `PassportBook` et dans `styles.css`. Vérifié dans la galerie (`serie`) : à 1280 × 610, la page ne défile plus, livre de 294 px ; à 1920 × 950, inchangé (634 px, pas de défilement de la page).
- Fichiers : src/components/PassportBook.js, src/styles.css.

## V616 — Fiches projet, rapport, livrables produit et accès CoTech

Demandé : « rechercher en tapant directement au lieu d'avoir que un menu déroulant sur livrables produit », « on ne voit pas le CoTech dans accès par page (à voir) », « la zone de commentaires sur les voyants dans les rapports n'est pas assez grande, prendre en compte tous les commentaires », « faire remonter les livrables produits dans les rapports », « la dernière slide du rapport doit être liée à la personne », « le rapport en PowerPoint bug quand c'est des projets EPC », « garder les commentaires et la sélection des voyants dans les fiches projets même si on ne les valide pas », « bien séparer les machines dans les voyants si on fait des points hebdo par machine (exemple PJ424) ».

- **Livrables produit** (`LivrablesProduit.js`, « Demander un livrable ») : le projet se tape (n° de PJ ou nom) dans un champ à suggestions (`datalist`) ; il est retenu dès que le texte correspond à une suggestion ; « N projets : choisissez dans la liste » / « Aucun projet en cours ne correspond ».
- **CoTech dans Accès par page** (`access.js` : page `cotech`, défaut « Modifier » pour tous comme avant) : Masqué = la page et ses alertes disparaissent ; Lecture = consulter sans proposer ni valider (`CotechPage readOnly`) ; les valideurs restent réglés par personne. Les règles Firestore de la CoTech ne changent pas (droits par personne).
- **Point de la semaine, brouillon** (`WeeklyPoint.js`, `WeekPanel`) : voyants, commentaires, mot, portée et décision enregistrés 0,9 s après chaque saisie dans `meta.weekDraft` (chaque machine du point), repris à la réouverture de la même semaine, effacés à « Valider la semaine » ; mention « brouillon gardé (pas encore validé) ».
- **Voyants séparés par machine** : un voyant dont la portée vise une machine (`feuxScope`) ne s'écrit que sur elle à la validation ; les autres machines gardent leur voyant et leur commentaire (avant : le même voyant était écrit sur toutes les machines du point).
- **Rapport chef de projet** (`reports/cdpPptx.js`, diapositive « Point de la semaine ») : colonne des voyants élargie (3,2 po), commentaire entier (plus de coupe à 52 caractères), hauteur de chaque voyant selon son texte (police 9 → 7 si besoin) ; point commun à plusieurs machines : voyant affiché = le pire, commentaire de chaque machine quand elles diffèrent (`weekReport.perFeux`). **Livrables produit** du projet (en attente, puis livrés depuis 14 jours ; échéance, date annoncée, retard) (`weekReport.liv`). **Dernière diapositive** = le chef de projet du rapport (nom, « Chef de projet », adresse de sa fiche Personnes et rôles) ; rapport « Tous » : le propriétaire comme avant (`buildCdpDeck contact`, `CdpDialog profiles`).
- **Projets EPC** : non reproduit — un rapport avec un projet EPC fictif (paiements EPC, chef EPC et chef ORC) se génère sans valeur invalide ; à reprendre avec l'exemple réel (message d'erreur ou fichier refusé).
- Tests : `reports/cdpWeek.test.js` (voyants par machine, commentaire entier, livrables, contact).
- Fichiers : src/components/LivrablesProduit.js, src/access.js, src/App.js, src/components/CotechPage.js, src/components/WeeklyPoint.js, src/reports/cdpPptx.js, src/reports/cdpWeek.test.js, src/components/CdpReport.js, src/components/ManagerFiche.js.

## V617 — Rapports PowerPoint sans message « Réparer »

Demandé : « J'avais le même problème de mon côté avant, fais un check global et re teste le PowerPoint » (rapport de Clément Martouzet : PowerPoint « a détecté un problème… Réparer »).

- **Cause** : pptxgenjs 3.12 écrit un `<a:pPr>` par morceau de texte dans un même paragraphe (et deux à la suite pour un morceau vide, ex. un risque sans texte) ; le format n'en permet qu'un, en tête. Selon la quantité, PowerPoint propose de réparer le fichier.
- **Correction** (`src/reports/pptxFix.js`) : `savePptx(pptx, nom)` écrit le fichier en mémoire, l'ouvre avec JSZip (fourni par `public/vendor/pptxgen.bundle.js`), garde un seul `<a:pPr>` en tête de chaque paragraphe (`fixSlideXml`) dans les diapositives, dispositions, masques et notes, puis télécharge. Affichage inchangé. Repli sur `writeFile` si JSZip manque.
- Utilisé par le rapport CdP (`CdpReport.js`) et le CoTech (`cotechPptx.js` : séance, sujet).
- **Nom du fichier** : accents retirés (« Clement » au lieu de « Cle_ment »).
- Vérifié : copie corrigée du rapport réel ouverte sans message par PowerPoint.
- Tests : `src/reports/pptxFix.test.js`.
- Fichiers : src/reports/pptxFix.js, src/reports/pptxFix.test.js, src/components/CdpReport.js, src/reports/cotechPptx.js.

## V618 — SAV / MES : l'onglet Compétences pour toute l'équipe SAV

Demandé : « Quand on est un utilisateur SAV/MES on n'a pas accès à ces compétences dans l'onglet SAV/MES (l'onglet n'existe pas) ».

- **Cause** : l'onglet Compétences n'était montré qu'aux niveaux Modifier / Admin sur SAV / MES ; un compte SAV réglé en Lecture dans Accès par page ne l'avait pas, et l'onglet n'apparaissait pas dans Accès par page.
- **Accès par page** (`access.js`) : sous-page `sav.competences` ajoutée. Par défaut (`TEAM_SUBS`) : le rôle SAV / MES au niveau de sa page SAV, même en Lecture (il y voit sa fiche), les niveaux Modifier / Admin aussi ; les autres lecteurs (direction, chefs de projet) ne l'ont pas, sauf réglage explicite.
- **Menu et page** (`App.js`, `savAllowed`) : accès activés → niveau de `sav.competences` ; accès non activés → Modifier / Admin ou rôle SAV / MES.
- La page reste la même : le responsable (Admin) gère l'équipe, chacun voit sa fiche une fois relié dans Compétences › Référentiel.
- Tests : `src/access.test.js`.
- Fichiers : src/access.js, src/access.test.js, src/App.js.

## V619 — Passeport ORC : roues et injecteurs tirés de Production turbines

Demandé : « les noms des turbines dans le passeport sont faux, il doit uniquement se baser sur les roues injecteurs déjà existants d'après la prod turbine ».

- **Avant** : la roue et l'injecteur se choisissaient dans une liste écrite dans `passport.js` (W0250…, I0250…), plus une saisie libre.
- **Maintenant** (`src/turbRefs.js`, `useTurbRefs`) : références des roues et des injecteurs de `planning/prodTurbines` (`stockTiles`), pour la gamme de turbine du PJ (`pjCfg` : 20 ou 100 kW, comme la fiche projet), sans doublon ; plus de saisie libre. La valeur déjà enregistrée reste affichée et proposée pour ne rien perdre. Sans accès au document Production turbines : ancienne liste du Passeport.
- Fiche de lancement de fab (`LaunchSheet`, Passeport et page de la fiche) : mêmes choix ; message si aucune roue ou aucun injecteur de la gamme n'est en stock. Livret du Passeport (`PassportBook`, Roue / Injecteur) : mêmes choix.
- Vérifié dans la galerie (`?demo&page=serie`) : R1, R2 et MT11 (stock fictif) proposés.
- Tests : `src/turbRefs.test.js`.
- Fichiers : src/turbRefs.js, src/turbRefs.test.js, src/components/PassportFull.js, src/components/PassportBook.js.

## V620 — Passeport ORC › Configurations : la configuration machine par familles

Demandé : « dans la configuration des Passport ORC il manque les volutes, la jacket water des volutes, connecteur, élec de puissance, le Schafner, type de flexible, aérotherme de cooling, la pompe de lub, mitraillette fluide, mitraillette eau » (Tableau configuration machines), « essaye de faire des familles », maquette `maquettes-design/v620-passeport-familles.html`, « ce n'est pas dans le lancement de fab mais dans la configuration machine », « le A est le meilleur choix », « c'est où que je peux mettre la ref ? ».

- **Familles** (`passport.js`, `MACHINE_FAMILIES`) : Turbine et volute (volute, jacket water), Électronique de puissance (marque, modèle drive, choke, Schaffner, optimisé CEM), Contrôle-commande et capteurs (connecteurs, capteurs de vibration, TT03, contrôle V2V), Lubrification (pompe de lub, type de flexible, cooling de lub), Refroidissement et fluides (aérotherme, mitraillettes fluide et eau). Choix repris du tableau (volute 20-V1 / 100-V1 / 100-V2, choke 0,035 / 0,1 mH, drive MD520…, Schaffner HV, aérotherme Stefani / DHFTS / EBM PAPST, connecteurs WAGO / IFM T°C / Phoenix). Mitraillettes : pas de valeur dans le tableau, saisie libre.
- **Configurations** (`passportConfigs.js` `machineColumns`, `PassportConfigs.js`) : colonnes groupées sous le nom de la famille (filet marine, séparateur entre familles) ; pastilles pour masquer / afficher une famille (`localStorage` `enogia_conf_hide`). Valeur d'une case = réel du passeport, sinon configuration voulue (`pass[PJ].cfg`), sinon le choix de la fiche de lancement de fab du même nom (choke, drive, capteurs de vibration, plus en double dans « Composants »), sinon la référence de la gamme en clair (pas comptée comme renseignée).
- **Saisie sur place** (modifier sur le Passeport) : clic sur une case → bulle (choix, « Autre valeur », « Effacer ») ; écrit la configuration voulue (`setCfg`) et le réel s'il existait (`setReal`, source « Configurations ») ; « Annuler » dans le message.
- **Référence** : gamme choisie dans le filtre Gamme → ligne « Référence <gamme> » en tête du tableau, chaque case modifiable (`standards[gamme]`, `saveStandards`, « Annuler ») ; une valeur différente de la référence est marquée « ≠ ».
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passport.js, src/passportConfigs.js, src/passportConfigs.test.js, src/components/PassportConfigs.js, src/components/MachinePassport.js, maquettes-design/v620-passeport-familles.html.

## V621 — Passeport ORC : import du tableau de configuration plus juste

Demandé : « remplis les PJ avec les infos qu'il y a sur le Google Sheet » (Tableau configuration machines).

- Le site ne peut pas être rempli depuis un script (règle : pas d'écriture en base depuis un script). L'import existant (Passeport ORC › Réglages du passeport › « Importer le tableau de configuration (Excel) », V393) lit les onglets Tableau et Référence et ne remplace jamais une valeur déjà saisie.
- **Lecture corrigée** (`passport.js`, `cellOf`) : « TBC with PM », « à confirmer », « ? » ne sont plus repris comme valeurs ; pour le Schaffner, « -------- » et « N/A » = « Aucun » (avant : vide).
- Vérifié sur les en-têtes du Google Sheet actuel : toutes les colonnes sont reconnues ; les lignes SAV… sont ignorées (seuls les PJ).
- Tests : `src/passport.test.js`.
- Fichiers : src/passport.js, src/passport.test.js.

## V622 — Passeport ORC : « Autre valeur » pour la fréquence et la tension

Demandé : « j'ai une tranche de fréquence et de tension, c'est possible d'avoir une option autre sur fréquence et tension (catégorie passport) » ; retour du responsable production pour Production ORC (gamme Cooling fusionnée, régénérer reference.json).

- **Passeport** (`PassportBook.js`, livret › Description) : la fenêtre de choix de la fréquence et de la tension propose « Autre valeur » (champ libre, ex. « 50–60 Hz », « 380–415 V »), comme la fiche de lancement de fab qui l'avait déjà ; régime de neutre inchangé.
- **Production ORC** : `scripts/orc-reference.js` (repris de l'extraction du 25/11) régénère `maquettes-design/production-orc/reference.json` (hors dépôt) depuis le nouvel index.html — ENO 180 LTV3 et 180 MTV3 en 11 étapes (« Cycle Cooling », 6 sous-étapes) ; une constante disparue de l'index (STOCK_SEED) est reprise de l'ancien fichier ; l'ancien est gardé en `reference-avant.json`. Marche à suivre mise à jour (A3.1, A3.5).
- Contrôle à blanc de la sauvegarde du 30/11 (`planOrcImport`) : 916 documents, aucun refusé, aucune collection inconnue, aucun document au-dessus de 1 000 ko. Les modèles 3D (rangés par numéro d'étape) n'ont pas été renumérotés par la fusion Cooling dans l'app d'origine : à corriger chez le responsable production avant l'import.
- Fichiers : src/components/PassportBook.js, scripts/orc-reference.js, scripts/orc-marche-a-suivre.md.

## V623 — Passeport ORC : page « Configuration machine » par familles

Demandé : « je ne retrouve pas dans le passport les familles en section ».

- **Livret du passeport** (`PassportBook.js`) : nouvelle page « Configuration machine » après « Design » — les familles de `MACHINE_FAMILIES` (piste A de la maquette v620), une liste par famille avec son compte (« 1 / 5 »), écart à la référence de la gamme signalé (« ≠ référence 180LT : … »), avancement de la page (`STAT.config`). Mêmes valeurs que Passeport ORC › Configurations (`machineColumns`).
- **Saisie** : clic sur une ligne → fenêtre de choix (choix du tableau, « Autre valeur », référence de la gamme marquée) ; écrit la configuration voulue (`setCfg`) et le réel s'il existait (`setReal`, source « Passeport ») ; « Annuler » dans le message ; chef de projet du PJ et admins (`canL`).
- Production ORC : nouvel index.html du responsable production (renumérotation des modèles 3D après la fusion Cooling) ; reference.json régénéré, identique.
- Fichiers : src/components/PassportBook.js.

## V624 — Production ORC : la disposition de la Checklist Montage

Demandé : « garder son visuel (sauf l'arrière-plan, mais garder l'emplacement des pages, boutons, etc.) », « garder uniquement la connexion des règles du Cockpit (adresses enogia only) », « garder sous React », maquette `maquettes-design/v624-prod-orc-visuel.html`, piste **B** validée (« B · couleurs Cockpit »).

- **Navigation** (`ProdOrc.js`, `OrcMenu`) : un bandeau « ☰ Menu ▾ » à la place des onglets, mêmes rubriques et même ordre que le menu de l'app d'origine — Montage (Accueil — checklists, Sélection gamme), Pilotage (Tableau de bord, Planning de production, Atelier 3D en direct, Stock, Caisses atelier, Requêtes et andon, VSM), Atelier (machines à l'atelier, arrivées, tâches : planning du Cockpit), Écrans atelier (Planning TV, Atelier 3D TV) ; compteurs à droite ; écran courant et « En ligne » dans le bandeau ; menu fermé par Échap, clic à côté ou choix. Écrans de montage centrés (1 040 px).
- **Accueil** (`Montage.js`, `MontageHome`) : ordre de l'origine — gamme sélectionnée + « Changer », intertitres « Nouveau montage » et « Planification et stock » (filet), champs deux par deux, disponibilité des composants, « Démarrer le montage » pleine largeur (grisé tant que tout n'est pas renseigné), « Suivi des montages » + « Tableau de bord », deux onglets de même largeur. **Sélection gamme** : une carte par gamme (référence, description, puissance, nombre d'étapes), « Prochainement », ordre de conditionnement ; ouverte aussi depuis le menu (`pick0`).
- **Checklist** : progression et pastilles d'étapes ; carte de l'étape sur toute la largeur — OP / VE, puis NC | manque pièce, aide | arrêt | QR machine, reprise, pièce remplacée, « Tout vérifier (VE) » et « Déclarer un composant manquant » (`TerrainBars slots` : la checklist lui passe QR, reprise et VE par une fonction, jamais `cloneElement`) ; puis **vue 3D à gauche** (ouverte par défaut, refermée = retenu sur l'appareil, `enogia_orc_3d` = « 0 ») et sous-étapes à droite ; numéros de série, commentaire, Précédent / Suivant collés en bas.
- **Clair / sombre** : les objets de style hors composant des fichiers de la page (`lab`, `muted`, `th`, `td`, `COL`…) deviennent des accesseurs (règle V346) : libellés lisibles en sombre.
- Icônes ajoutées : `menu`, `cube`, `box`, `flow` (`scripts/gen-icons.js`).
- Kit Production ORC régénéré (`npm run kit:orc`) : l'import à blanc ne voit aucun écart.
- Clés `localStorage` : `enogia_orc_3d` (« 1 » / « 0 »).
- Fichiers : src/components/ProdOrc.js, src/prodorc/Montage.js, src/prodorc/MontageSection.js, src/prodorc/Terrain.js, src/prodorc/Step3D.js, src/prodorc/Atelier.js, src/prodorc/Caisses.js, src/prodorc/Cond.js, src/prodorc/Dashboard.js, src/prodorc/Planning.js, src/prodorc/Stock.js, src/prodorc/TimeCorr.js, src/prodorc/Vsm.js, scripts/gen-icons.js, src/iconPaths.js.

## V625 — RAI : S/N doublés pour les 180 et lecture du S/N à la caméra

Demandé : « dans la RAI : doubler les numéros de série pour les 180 LT / MT pour les turbines ; 180 MT : doubler les SN pour pompe, drives pompe, drives turbines » et « est-ce que tu as bien l'aide IA pour la prise de S/N via des photos ? ».

- **S/N doublés** (`rai.js`, `raiDoubles`, `raiSections(gamme)`) : gamme 180 LT… → « Turbine 1 » / « Turbine 2 » ; 180 MT… → en plus « Pompe cycle 1 / 2 », « Drive pompe cycle 1 / 2 », « Drive turbine 1 / 2 ». Le 1er garde son identifiant (données déjà saisies conservées) et son lien au passeport ; le 2e (`…-2`) s'enregistre dans la RAI. Comptés dans l'avancement et le verdict (`raiVerdict(R, gamme)`, gamme aussi gardée dans la RAI `R.gamme` pour les vues qui ne la connaissent pas), le PDF de la RAI, le passeport et le dossier machine.
- **Lecture du S/N à la caméra** (`RaiView.js`) : bouton à côté de chaque S/N (`.rai2-cam`, saisie autorisée) → même lecteur que Production ORC (`prodOrcSerial.js` : code-barres / QR lus en direct, sinon photo « Ligne » / « Zone large » lue par OCR local tesseract.js, rien n'est envoyé à un service extérieur), affiché au-dessus de la fenêtre de la RAI (portail) ; la valeur choisie s'enregistre comme une saisie.
- Tests : `src/rai.test.js`.
- Fichiers : src/rai.js, src/rai.test.js, src/components/RaiView.js, src/components/PassportBook.js, src/components/PassportFull.js, src/dossierMachine.js.

## V626 — Production ORC : mise en service des données en trois étapes

Demandé : « alors où sont les fichiers ? dans les réglages c'est pas compréhensible ».

- **Réglages de la page** (`ProdOrcAdmin`, propriétaire) : bloc « Mettre les données de la Checklist Montage dans le Cockpit » en trois étapes numérotées (`Step`) — 1. Étapes des gammes : fichier `reference-production-orc.json` (sur le Bureau, préparé par Claude depuis l'index.html du responsable) ; 2. Montages, stock, planning, modèles 3D : `enogia-checklist-complet-AAAA-MM-JJ.json` (envoyé par le responsable) ; 3. Modèle 3D fourni à part (facultatif). Chaque étape montre son état lu dans le Cockpit (référence importée et sa version, nombre de montages), un bouton « Choisir le fichier », et se coche une fois faite. Le bloc s'ouvre tout seul tant que la page n'a pas ses données ; message clair si les règles Firestore refusent l'écriture.
- Galerie : réglages de la page visibles sous Production ORC (`?demo&page=prodatelier`, données fictives).
- Kit Production ORC régénéré (partie du site seulement : aucun changement dans le kit).
- Fichiers : src/components/ProdOrc.js, src/demo/demoPages.js.

## V627 — Production ORC : l'import des étapes des gammes est accepté par la base

Signalé : « Erreur lors de l'enregistrement (Production ORC) : Function setDoc() called with invalid data. Nested arrays are not supported (found in document beta_orc_config/reference) ».

- **Cause** : Firestore refuse un tableau dans un tableau ; la référence en contient (ex. `START_COMPS`, listes de pièces).
- **Correction** (`prodOrcSafe.js` `encOrc` / `decOrc`, `useAppData.js` `useProdOrc`) : un document Production ORC qui contient un tableau imbriqué est enregistré sous la forme `{ _json: "…" }` et relu tel quel (lecture en direct, `get`, `list`) ; les autres documents ne changent pas. S'applique aussi à l'import de la sauvegarde. Vérifié sur la vraie référence : 109 ko, relue à l'identique.
- Tests : `src/prodOrcSafe.test.js`.
- Fichiers : src/prodOrcSafe.js, src/prodOrcSafe.test.js, src/useAppData.js.

## V628 — Production ORC : sous-pages comme les autres pages

Demandé : « je souhaite que le modèle de menu soit le même que les autres pages ; pareil sur le panel à gauche avec les sous-tâches ».

- **En-tête** (`ProdOrc.js`) : le sélecteur de sous-pages des autres pages (`PlanSwitch`, fourni par le site en `ui.PlanSwitch`, comme SAV / MES) en haut à droite de `PageHead`, avec les compteurs (montages en cours, machines à l'atelier, arrivées, requêtes et andon, stock, tâches) ; le badge du montage en cours et la cloche à côté. Le bouton « Menu » de la V624 est retiré. Dans l'aperçu du kit (sans `ui.PlanSwitch`) : une rangée d'onglets simple (`SubTabs`).
- **Menu de gauche** (`App.js`) : sous-menus de « Production ORC » (Montage, Tableau de bord, Planning, Atelier 3D, Stock, Caisses, Requêtes et andon, VSM, À l'atelier, Arrivées, Tâches), sous-page dans l'adresse (`prodSub`, `urlSubs.prodatelier`) ; liste dans le petit module `src/prodorc/subs.js` (`ORC_SUBS`, aussi dans le kit).
- Écrans TV : depuis Planning (« Écran TV ») et Atelier 3D, comme avant la V624. Disposition de l'origine gardée dans les écrans (accueil, checklist).
- Kit Production ORC régénéré ; l'import à blanc ne voit aucun écart.
- Fichiers : src/components/ProdOrc.js, src/prodorc/subs.js, src/prodOrcHost.js, src/App.js.

## V629 — Production ORC : les réglages dans leur sous-page

Demandé : « mettre la page réglage qu'à une sous-page ».

- `ORC_SUBS` : sous-page « Réglages » (`reglages`), montrée au propriétaire seul dans l'en-tête et le menu de gauche (`App.js`, `ProdOrc.js` `owner`).
- `App.js` : le bloc `ProdOrcAdmin` (accès, correcteurs des temps, mise en service des données en trois étapes) ne s'affiche plus que sur cette sous-page.
- Maquette pour la suite (caisses dans l'ordre de l'ordo, prêtes à J-14, appros longs, logos) : `maquettes-design/v629-caisses-ordo.html`.
- Fichiers : src/App.js, src/components/ProdOrc.js, src/prodorc/subs.js.

## V630 — Production ORC : caisses atelier dans l'ordre de l'ordo

Demandé : « la gestion des caisses atelier doit prendre en compte l'arrivée des PJ via l'ordo et vérifier que la caisse est prête 2 semaines avant l'arrivée du skid », « un plus joli logo pour la caisse » (maquette `maquettes-design/v629-caisses-ordo.html`, logo **C** choisi), « la priorité se fait par l'ordre de l'ordo, modifiable à la main (moi et Nordine) ; pouvoir supprimer les caisses », « une catégorie pour les appros longs, liés à la page Achats / Appro via le PJ ».

- **Caisses de l'ordo** (nouvel onglet par défaut de Caisses, `OrdoView` ; l'ancien écran reste en « Salves par gamme ») : une caisse par PJ du planning dont le skid arrive entre il y a 60 jours et dans 12 semaines, pas encore en tests / packaging / expédié, et dont la gamme a une nomenclature (`gammeModel` : 180LTV3 → eno180ltv3, 180LT SW → eno180ltv3). « Prête pour le » = arrivée − 14 jours ; statuts Prête, En préparation, À commencer, **En retard** (date passée, pas prête). Chiffres : à préparer, prêtes, en retard, appros longs en attente.
- **Priorité** : ordre des arrivées ; flèches ▲▼ pour le propriétaire et les correcteurs des temps (`canPrio`), ligne « déplacée à la main », « Revenir à l'ordre de l'ordo » ; nouveaux PJ insérés à leur place (`ordoOrder`). Le stock est réservé caisse après caisse dans cet ordre (`ordoCrates`). Le tableau garde l'ordre de priorité (pas de tri par colonne : l'ordre est l'information).
- **Suppression** : confirmation, le PJ passe « Sans caisse » (« Recréer »), « Annuler » dans le message ; document de la caisse effacé s'il n'a aucune ligne remplie (sinon gardé : les pièces sont sorties du stock). Réglages dans `orc_planConfig/caisses._ordo = { order, removed, longWeeks }` ; caisse d'un PJ : `orc_caisses/pj_<PJ>`.
- **Appros longs** : le site lit Achats / Appro (`src/prodOrcAppros.js`, `approsByPj` : lignes de la fiche machine, LT de l'article s'il vaut plus de 1 sinon LT du fournisseur, n° de PO, livraison prévue, statut) et les transmet gelées à la page (`appros`) ; seuil réglable 4 à 12 semaines (6 par défaut) ; livraison prévue après la date « prête pour le » en rouge ; « Ouvrir Achats / Appro » (`onAchats`, si accès Achats). Sans accès à Achats / Appro : « Achats non lus ».
- **Logo C** (`CrateLogo`) : caisse au trait dans un anneau de remplissage (bleu, rouge si en retard), teintée et cochée en vert quand elle est prête.
- Galerie : nomenclature de démonstration pour la gamme 180 LT et appros fictifs (`ORC_DEMO_APPROS`).
- Tests : `src/prodorc/caisseOrdo.test.js`, `src/prodOrcAppros.test.js`.
- Fichiers : src/prodorc/caisseModel.js, src/prodorc/Caisses.js, src/prodorc/demoData.js, src/prodOrcAppros.js, src/components/ProdOrc.js, src/App.js, src/demo/demoPages.js.

## V631 — Passeport ORC : configuration installée et nécessaire

Demandé : « on doit avoir un moyen de voir la config actuelle et celle qui est nécessaire », maquettes `maquettes-design/v631-config-actuelle-necessaire.html` puis `v632-config-pistes.html` ; pistes **A2** (« attention pour la fermeture des menus, un élément bien smooth avec de bonnes animations ») et **P1** (« la configuration machine peut être bonne du premier coup… un petit bouton qui indique que le composant installé n'est pas le bon et choisir le bon dans la liste »).

- **Règle** (`passportConfigs.js`, `machineState`) : nécessaire = configuration voulue (`pass[PJ].cfg`), sinon choix de la fiche de lancement de fab, sinon référence de la gamme ; installé = valeur relevée (`pass[PJ].real`) si quelqu'un a signalé autre chose, sinon le nécessaire (bon du premier coup) ; états conforme / à modifier / à définir ; « choix propre » = nécessaire ≠ référence (plus compté comme écart).
- **Configurations** (`PassportConfigs.js`, piste A2) : une pastille par élément et par machine (vert conforme, ambre à modifier avec la valeur nécessaire écrite, bleu choix propre, hachuré à définir, gris = fiche de lancement de fab) ; en-tête par famille cliquable pour la replier en mini-barres (repli retenu : `enogia_conf_fold`) ; animations courtes (colonnes qui glissent en apparaissant, flèche qui tourne, pastille qui réagit au survol et à l'appui ; `styles.css` bloc v633, immobiles si « réduire les animations ») ; filtres « À modifier » et « Choix propres » ; compteur par machine et par famille ; bulle d'une case : nécessaire, composant installé (« Pas le bon composant » → liste, « Modification faite »), « Annuler » dans le message. Le bandeau de répartition (v547) est retiré au profit de la grille.
- **Passeport › Configuration machine** (`PassportBook.js`, `ConfigCheck`, piste P1) : barre conforme / à modifier / à définir, filtre « À faire / Conformes / Tout », une ligne par élément « Installé → Nécessaire » avec sa source (ou qui l'a signalé et quand), état, et le petit bouton **« Pas le bon composant »** (choisir le composant réellement monté) ; « Modification faite » et « Autre composant » sur une ligne à modifier ; « Changer » / « Définir » pour le nécessaire.
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passportConfigs.js, src/passportConfigs.test.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/styles.css.

## V632 — Passeport ORC : toutes les cases de la configuration se règlent

Demandé : « le choix pour les roues, injecteurs et bouchages, pompe, vannes (pour tous les éléments) · tous les projets en un tableau · noms des colonnes en diagonale, petits logos sur les titres · cliquer sur toutes les cellules, bien pouvoir lire la donnée · pas clair le système de composant pas bon sur le passport, peut-on avoir 2 lignes ? ».

- **Familles** (`passport.js`, `MACHINE_FAMILIES`) : + Électrique (tension, fréquence, régime de neutre), roue / injecteur / bouchages dans Turbine et volute, + Pompes et vannes (pompe cycle, pompe cooling, pompe BF, vannes proportionnelles, vanne flush, vannes et actionneurs bypass) ; `FAMILY_ICON` (icônes ajoutées à `gen-icons.js` : lightning, cpu, drop, pipe, snowflake, code).
- **Une seule règle** (`passportConfigs.js`) : toutes les colonnes (y compris composants de la fiche et software) passent par `machineState` ; `fabOf` lit la valeur de la fiche de lancement de fab (élec, injecteur, bouchages, design, composants) ; référence : standards de la gamme, sinon références du composant, aucune pour la turbine (V415). Seule « Fiche fab » reste une case d’information.
- **Tableau** (`PassportConfigs.js`) : « Tous les projets » par défaut, en-têtes inclinés à 45°, icône par famille (aussi repliée), valeurs écrites en entier (coupées au-delà de 16 caractères), toute case ouvre sa bulle (lecture seule sans droit) ; bulle : Nécessaire puis Installé en grand, choix de la liste + valeurs déjà posées sur les autres machines, roues et injecteurs depuis Production turbines (`useTurbRefs`, `prodDoc` chargé aussi pour Configurations) ; « Ouvrir le passeport ». Ligne Référence : un composant de la fiche se règle dans ses références (`saveComponents`).
- **Passeport › Configuration machine** (`PassportBook.js`, `ConfigCheck`) : chaque élément sur deux lignes — Nécessaire (valeur, source, « Changer ») et Installé (valeur, « Pas le bon composant » / « Modification faite », « Autre composant ») ; familles avec icône, y compris Composants et Logiciel.
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passport.js, src/passportConfigs.js, src/passportConfigs.test.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/components/MachinePassport.js, scripts/gen-icons.js, src/iconPaths.js.

## V633 — Passeport ORC : colonnes en couleur et configuration en tuiles

Demandé : « les colonnes manquent de couleur, je dois voir tous les projets en une fois, les ranger par ordre alphabétique, les cellules ne sont pas conformes » et, pour le passeport, « on ne peut rien réduire, gagner de la place avec des tuiles ; marquer le composant installé et le composant de réf qui doit être installé ». Maquette `maquettes-design/v633-config-tuiles.html`, pistes **T1** et **P2** validées.

- **Configurations** (`PassportConfigs.js`, T1) : `FAMILY_COLOR` (passport.js, palette catégorielle V192) — en-tête de famille teinté avec trait de 3 px et icône sur la couleur, libellés inclinés sur la teinte, trait de 2 px au début de chaque famille ; une case conforme prend la teinte de sa famille, à modifier = ambre, à définir = hachuré, choix propre = cerclé bleu ; cases de 80 × 22 px en police à chiffres (valeur coupée au-delà de 11 caractères, « MD520- » retiré), lignes de 27 px ; plus de défilement vertical (tous les PJ visibles, `useFitHeight` retiré) ; tri « Par PJ » / « Par nom de projet ».
- **Passeport › Configuration machine** (`PassportBook.js`, `ConfigTile`, P2) : une tuile par élément (grille de 190 px), deux lignes cliquables — « Réf. » (choisir le composant de référence à installer) et « Installé » (marquer le composant monté, toute la liste, la référence comprise) ; coche si conforme, « à modifier » / « à définir » en tête, « Modification faite » sur une tuile à modifier ; trait à la couleur de la famille.
- Fichiers : src/passport.js, src/components/PassportConfigs.js, src/components/PassportBook.js.

## V634 — Passeport ORC : tous les projets dans Configurations

Demandé : « régler ce problème récurrent [noms de colonnes qui débordent], pareil sur la fin du tableau · tous les projets (même ceux du parc SAV), du début à la fin · pas besoin d’installé pour la partie électrique et logiciel · compléter tous les projets avec le Google Sheet ».

- **En-têtes** (`PassportConfigs.js`) : libellé incliné à 60°, sur deux lignes au besoin, qui reste dans sa colonne (plus de débordement sur la colonne ni la famille suivantes) ; colonne vide de fin retirée ; « Fiche fab » en texte simple.
- **Tous les projets** (`legacyMachines.js`, `confAllRows`) : planning + parc SAV sorti avant l’ordo + PJ connus seulement du passeport (repris du tableau de configuration, avec leur nom et leur gamme) ; plaque sans couleur d’état pour ces machines ; `useSav` chargé aussi pour Configurations.
- **Import du tableau** (`passport.js`) : nom (« Nom PJ ») et gamme (« ORC ») gardés dans `pass[PJ]` pour une machine hors planning ; rien n’est écrasé.
- **Passeport** (`PassportBook.js`, `ConfigTile`) : familles Électrique et Logiciel sans ligne « Installé » (`NEED_ONLY`).
- Tests : `src/confAllRows.test.js`.
- Fichiers : src/components/PassportConfigs.js, src/components/MachinePassport.js, src/components/PassportBook.js, src/legacyMachines.js, src/passport.js, src/confAllRows.test.js.

## V635 — Passeport ORC : Configurations ne se fige plus

Demandé : « ça bug sur les pages configurations, tout se fige ».

Cause : depuis la V634 le tableau montre tous les projets (~250 machines × ~45 cases). La liste filtrée était recréée à chaque rendu (`confRows.filter(keep)`), donc chaque clic (ouvrir une bulle, la fermer) et chaque mise à jour reçue recalculait `configRows` et redessinait ~10 000 cases.

- `MachinePassport.js` : liste filtrée mémorisée (`confData`), `onOpen` stable (`openConf`).
- `PassportConfigs.js` : comptes par ligne (`nd`, `no`) calculés avec les lignes ; tri, filtres et familles en `useMemo` ; corps du tableau mémorisé (`rowsEl`) : ouvrir une bulle ne redessine plus le tableau ; repli d’une famille : un seul rendu (plus de second rendu 450 ms après pour retirer l’animation).
- Mesure galerie (270 machines, mode développement) : ouverture d’une bulle 59 ms, repli 420 ms (un seul rendu).
- Fichiers : src/components/PassportConfigs.js, src/components/MachinePassport.js.

## V636 — Configurations par paquets ; copie bêta sans photos

Demandé : « toujours lent au premier affichage, peux-tu accélérer ? · lors de la copie de la production vers la bêta, ne pas copier les éléments comme les photos ».

- **Configurations** (`PassportConfigs.js`) : 30 premières lignes tout de suite, puis 40 de plus à chaque image (`FIRST_ROWS`, `MORE_ROWS`, `requestAnimationFrame`) ; chaque ligne est un composant mémorisé (`ConfRow`, `React.memo`) : un paquet ne dessine que ses lignes ; `cellStyle` au niveau du module, clic de case stable (`onCell`). Galerie, 270 machines, mode développement : premières lignes en 0,11 s (1 s avant).
- **Copie production → bêta** (`betaCopy.js`, `AppChrome.js`) : images du livret (`testbook_img_*`) ni copiées ni retirées ; `machines.photos` vidé dans la bêta (`stripMedia` : ces fichiers Storage sont communs aux deux versions, la bêta ne doit pas pouvoir les supprimer) ; collections Production ORC `photos` et `qaPhotos` laissées (`ORC_NO_COPY`, `orcCopyColls`) ; message « sans les photos ».
- Tests : `src/betaCopy.test.js`.
- Fichiers : src/components/PassportConfigs.js, src/betaCopy.js, src/betaCopy.test.js, src/components/AppChrome.js.

## V637 — Onboarding RH ; Configurations aux en-têtes figés

Demandé : « quand je défile vers le bas je dois garder la colonne nom figée · crée-moi un kit pour le responsable RH pour la gestion des onboarding RH, il utilise Claude aussi de son côté ».

- **Configurations** (`PassportConfigs.js`) : le tableau défile dans sa zone (`useFitHeight`, jusqu’au bas de la fenêtre) ; noms de colonnes figés en haut, colonne Machine à gauche. Remplace « pas de défilement vertical » (V633).
- **Page Onboarding RH** (`src/components/OnboardingRh.js`, partie DÉBUT / FIN PAGE échangée par kit) : Arrivées (chiffres, tableau trié / filtré par colonne, fiche de chaque arrivée : identité, tâches par phase à cocher, « Non concernée », suppression confirmée), Parcours (tâches par phase, responsable, échéance en jours depuis l’arrivée, ordre ; parcours de départ `PARCOURS_DEPART` enregistré au premier changement), Réglages (délai « Bientôt »). Menu Administration › Onboarding RH (icône users), sous-pages dans le menu, adresse `?p=onboarding`.
- **Données** : `planning/onboarding` (`beta_onboarding`) — `arrivees`, `taches`, `params`, `access` ; `useOnboarding` (useAppData.js, écritures par `safeItem`) ; **règle Firestore** : lecture et écriture par le propriétaire et la liste `access` seulement (données personnelles), liste `access` par le propriétaire seul (`OnboardingAccess.js`, sous Réglages). **Règles à publier.**
- **Kit** : `npm run kit:onboarding` → `kit-onboarding/` (`OnboardingRh-kit.jsx`, `Consignes-pour-Claude.md`, `Marche-a-suivre.md`) ; données fictives `src/onboardingDemo.js` ; retour : `npm run import:onboarding -- "<fichier>"` (`--dry`, `--force`) — refuse imports, exports manquants, appels extérieurs, stockage navigateur, HTML brut, écriture de `access`, kit périmé ; build + tests de la page, ancienne page remise en cas d’échec.
- Galerie : `?demo&page=onboarding` ; motif de fond `ts`.
- Pas dans Accès par page (`ACCESS_PAGES`) : accès par liste nominative, comme Production ORC (données RH).
- Tests : `src/onboarding.test.js`.
- Fichiers : src/components/OnboardingRh.js, src/components/OnboardingAccess.js, src/onboardingDemo.js, src/onboarding.test.js, src/useAppData.js, src/appDocs.js, src/App.js, src/urlState.js, src/pageBackdrop.js, src/demo/demoPages.js, firestore.rules, scripts/onboarding-kit.js, scripts/onboarding-import.js, scripts/onboarding-consignes.md, scripts/onboarding-marche-a-suivre.md, package.json, .gitignore, src/components/PassportConfigs.js.

## V638 — Passeport ORC : configuration sur plusieurs machines du même projet

Demandé : « pouvoir matcher la configuration machine sur plusieurs machines du même projet (case à cocher), par exemple sur PJ461 ».

- **Bulle d’une case** (`PassportConfigs.js`, `MachinePop`) : bloc « Appliquer aussi à » avec une case par autre machine du projet (même n° sans le suffixe -1, -2…, `sibsOf`), sa valeur nécessaire actuelle, « Tout cocher ». Le choix du nécessaire, « Pas le bon composant » (valeur installée) et « Modification faite » (chaque machine reçoit SA valeur nécessaire) s’appliquent aux machines cochées.
- Enregistrement : `saveMany`, un message « PJ461-1 et 2 autres · … » et un seul « Annuler » qui remet chaque machine.
- Bulle : `boxSizing: border-box` (elle débordait de 28 px à droite de l’écran).
- Fichiers : src/components/PassportConfigs.js.

## V639 — Passeport ORC : Configurations fluide avec tous les projets

Demandé : « ça bug encore quand je vais sur la page avec toutes les PJ » → pistes 1 et 2 retenues.

- **Piste 1 — lignes visibles seulement** (`PassportConfigs.js`) : la zone qui défile ne dessine que les lignes à l’écran plus 12 de marge au-dessus et au-dessous (`first` / `last` d’après `scrollTop`, hauteur réelle d’une rangée mesurée, `tr[data-row]`) ; deux rangées vides gardent la hauteur totale ; remplace l’affichage par paquets de la V636. La bulle se ferme au défilement.
- **Piste 2 — recalcul machine par machine** : les colonnes ne se refont que si leurs réglages changent (`colSig` : composants, éléments, listes électriques, références) ; chaque machine garde son calcul tant que sa ligne du planning, sa fiche de lancement de fab et son passeport sont identiques (`rowCache`, signature JSON) : une mise à jour de la base ne redessine que la machine touchée. Compteurs de l’en-tête mémorisés.
- Mesure galerie (270 machines, mode développement) : ouverture 0,11 s (1 s avant), modification d’une case sans blocage, défilement ~100 ms par saut de 400 px.
- Fichiers : src/components/PassportConfigs.js.

## V640 — Passeport ORC : Configurations famille par famille, relevé des temps

Demandé : « toujours lent sur la vraie page, ajoute le relevé des temps, je pense qu’il faut séparer les pages · attention, l’overlay de la colonne est sur le panel à gauche ».

- **Une famille à la fois** (`PassportConfigs.js`) : choix de la famille au-dessus du tableau (`ChipGroup`, Électrique par défaut, « Toutes (plus lent) »), mémorisé (`enogia_conf_famsel`) ; seules les colonnes de la famille sont calculées et dessinées (~5 colonnes au lieu de ~45). Les compteurs « à modifier » portent sur la famille affichée. Tableau à sa largeur naturelle.
- **Export Excel** : toujours toutes les familles (`configRows` sur `allColsFull`).
- **Relevé des temps** (`src/perfProbe.js`, propriétaire, bouton « Relevé des temps ») : remis à zéro à l’ouverture de Configurations ; note l’arrivée des données (passeport, SAV, Production turbines, planning, taille en ko), la liste des machines, le calcul des lignes (recalculées / total, colonnes), chaque rendu de plus de 8 ms, le premier affichage et les gels du navigateur (tâches longues > 50 ms) ; « Copier le relevé » (texte à coller dans la conversation), « Remettre à zéro ». Rien n’est envoyé.
- **Colonne figée** : la zone du tableau isole ses calques (`isolation: isolate`) : la colonne Machine et les en-têtes ne passent plus au-dessus du menu de gauche.
- Fichiers : src/components/PassportConfigs.js, src/components/MachinePassport.js, src/perfProbe.js.

## V641 — Passeport ORC : Configurations du Parc Machines reprend tout le passeport

Demandé : « si j’ai l’info dans le reste du passeport (roues, injecteurs, tension, pompe cycle…), elle doit être aussi dans la configuration machine et dans le tableau · Configurations = Configurations du Parc Machines · le choix multi-ORC ne marche pas · mitraillettes eau ou fluide : oui ou non pour l’instant ».

- **Infos des autres pages** (`passportConfigs.js`, `machineState` + `liveOfPj`) : `live.act` = ce qui est monté (Turbines › Besoins : roue, injecteur, bouchages ; SAV : pièces changées) → installé s’il n’y a pas de relevé à la main ; `live.fill` = article commandé (Achats, scope de l’élément) → seulement quand rien ne dit le nécessaire. Sans configuration voulue, fiche de lancement de fab ni référence, le nécessaire vient de ces pages (« repris de Turbines / SAV / Achats »). Tension, fréquence, régime de neutre et composants choisis venaient déjà de la fiche de lancement de fab.
- **Tableau du parc** (`PassportConfigs.js`) : un seul calcul des besoins turbine pour toutes les machines (`turbinesByPj`, pjDossier.js), SAV et Achats par machine, mesuré dans le relevé des temps ; la signature d’une ligne inclut ces infos (recalcul de la seule machine touchée). Export Excel avec ces infos.
- **Fiche du passeport** (`PassportBook.js`) : même calcul (`liveCfg`) dans « Configuration machine ».
- **Multi-ORC** : machines du même projet = même n° avant le premier tiret (`PJ461-1`, `PJ461-Y34`…), comme `siblingsOf` ; l’ancien `-d+$` ratait les suffixes à lettres.
- **Nom** : sous-page « Configurations du Parc Machines ».
- **Mitraillettes** eau et fluide : choix Oui / Non seulement (`YES_NO`, pas de valeur libre).
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passportConfigs.js, src/pjDossier.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/components/MachinePassport.js, src/passportConfigs.test.js.

## V642 — Parc par tranches, toutes les colonnes, machines liées ; S/N et états dans Projets

Demandé : « mettre S/N et état dans la page projet · toutes les colonnes dispo et visibles (pas de bouton supplémentaire) · pas lent : automatiquement sur les projets en cours, diviser les expédiés par 100 de PJ · dans la fiche configuration machine du passeport, lier des machines pour dire que c’est la même configuration (PJ461-1, PJ461-2…) ».

- **S/N et états** : sous-page de Projets (`ManagerPanel.js` : onglet `sn`, mêmes droits que `projets.serie` ; menu Projets › S/N et états) ; retirée du Passeport ORC (`MachinePassport.js`).
- **Toutes les colonnes** (`PassportConfigs.js`) : plus de choix de famille (V640) ; les familles se replient toujours dans l’en-tête.
- **Machines affichées** : « En cours » par défaut, puis « Expédiées · PJ1–99 », « PJ100–199 »… (`shipBucket`, n° après PJ ; autres n° à part), avec leur nombre. Le choix est fait avant tout calcul (`dataSel`) : seules ces machines sont calculées ; besoins turbine calculés une fois pour tout le planning (`turbAll`), SAV et Achats pour les machines affichées.
- **Machines liées** (`passportConfigs.js` : `linksOf`, `linkPlan` ; `PassportBook.js`) : dans « Configuration machine », bloc « Même configuration que » avec une case par machine du projet (`siblingsOf`). Cocher lie les machines (`pass[PJ].links`, symétrique, groupe entier) et leur copie la configuration voulue de la machine courante ; décocher retire la machine du groupe. Ensuite un choix (nécessaire, composant installé, modification faite) s’applique à tout le groupe, un seul « Annuler ». Dans le tableau, la bulle coche d’office les machines liées (« liée »).
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/components/PassportConfigs.js, src/components/PassportBook.js, src/components/MachinePassport.js, src/components/ManagerPanel.js, src/App.js, src/passportConfigs.js, src/passportConfigs.test.js.

## V643 — La configuration écrit dans la fiche de lancement de fab ; armoire supplémentaire

Demandé : « si je mets à jour des infos dans la configuration machine, ça doit se mettre à jour dans la fiche de lancement de fab (tout doit se parler) · si le projet est EPC ou dispose d’une armoire supplémentaire, indiquer dans cette armoire les infos électriques ».

- **Une seule source** (`passportConfigs.js`) : `fabPathOf` donne le champ de la fiche de lancement de fab d’un élément (électrique, armoire sup., roue, injecteur, software, design, composants de la fiche) ; `needWrites` écrit le nécessaire dans la fiche (et retire une ancienne configuration voulue de cet élément), sinon dans la configuration voulue (volute, jacket, pompes hors fiche…) ; `saveNeedWrites` enregistre machines liées comprises, un seul « Annuler », message « fiche de lancement de fab mise à jour ». Pour ces éléments la fiche fait foi (`fabFirst`) : une modification faite dans la fiche se voit tout de suite dans la configuration. Bouchages : toujours par la fiche (trous à cocher).
- Branché dans le tableau du parc (`PassportConfigs.js`, `pickNeed`) et la fiche du passeport (`PassportBook.js`, `cfgNeed`).
- **Armoire supplémentaire** (`launchFab.js`) : champ de design « Armoire supplémentaire » (Non / Oui) ; `hasArmoireSup(L, epc)` = projet EPC (fiche projet) ou armoire sup. = Oui ; infos électriques dans `L.elecSup` (tension, fréquence, régime de neutre, mêmes listes). Passeport › Design : trois lignes de plus ; configuration machine et tableau : trois colonnes dans Électrique (`tensionSup`, `freqSup`, `neutreSup`), « — » sans objet pour les autres machines ; résumé de la fiche de lancement de fab.
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passportConfigs.js, src/launchFab.js, src/passport.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/components/LaunchBoard.js, src/passportConfigs.test.js.

## V644 — Catégories et réponses de la configuration machine réglables

Demandé : « je veux pouvoir modifier les catégories et les réponses de la configuration machine (dans les réglages du passeport) ».

- **Catégories** (`passportConfigs.js`) : `familiesOf(doc)` = `doc.machineFamilies` [{ id, l, ids, color, icon }] sinon les catégories de départ (MACHINE_FAMILIES + Composants + Logiciel et fiche) ; couleur et icône portées par la catégorie (`fcolor`, `ficon` sur chaque colonne ; palette `FAM_PALETTE` pour une nouvelle). Un composant de la fiche de lancement de fab rangé dans aucune catégorie va dans « Composants » ; la colonne « Fiche fab » suit « Logiciel et fiche ». Libellés renommés : `doc.cfgLabels`.
- **Réponses** (`answersOf`) : listes électriques (armoire sup. comprise), composants de la fiche de lancement de fab (mêmes choix que la fiche), éléments du passeport ; roue / injecteur = références de Production turbines (règle V619), bouchages 0 à 8 (non modifiables). Les réponses d’un composant de la fiche s’ajoutent maintenant à celles de l’élément. Mitraillettes : Oui / Non tant que rien n’est réglé.
- **Réglages du passeport** (`PassportSettings.js`, `ConfigSettings`) : section « Configuration machine : catégories et réponses » — par catégorie : nom, ↑ ↓, Retirer (vide seulement, avec confirmation) ; par élément : nom, réponses (pastilles, Entrée pour ajouter), catégorie (liste), ↑ ↓, retirer ; « Ajouter un élément existant… » ou « Nouvel élément » (créé dans les éléments du passeport) ; « ＋ Catégorie ». Chaque changement de catégorie propose « Annuler ».
- API : `saveFamilies`, `saveCfgLabels` (useAppData.js, document planning/machines, mêmes droits).
- Tests : `src/passportConfigs.test.js`.
- Fichiers : src/passportConfigs.js, src/components/PassportSettings.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/useAppData.js, src/demo/demoPages.js, src/passportConfigs.test.js.

## V645 — Onboarding RH : retour du kit du responsable RH

Demandé : « intègre le kit onboarding RH » (fichier OnboardingRh-kit.jsx renvoyé par le responsable RH).

- Intégré par `npm run import:onboarding` (contrôle strict accepté, build et tests de la page passés) : page de 287 → 1 045 lignes (`src/components/OnboardingRh.js`).
- Nouveautés de la page (travail du responsable RH) : arrivées à confirmer (brouillon / confirmée), parcours d’intégration en étapes (Côté RH et manager, Accueil et fondations, Immersion métier, Appropriation, Rapport d’étonnement), vue manager et vue de la ressource, rapport d’étonnement, matériel et formations, célébrations animées (immobiles si « réduire les animations »).
- Nouvelles collections (même document `planning/onboarding`, mêmes droits) : `annuaire` (équipe : nom, poste, BU, manager, service, e-mail ; collée depuis Excel dans Réglages › Annuaire) et `mails` (mail de confirmation déposé avec le statut « a_envoyer »). **Aucun envoi n’est branché** : la page n’envoie rien ; il faudrait une fonction serveur (non faite).
- **Dépôt public** (règle V238) : la page contenait en dur l’équipe BU ORC (34 personnes avec poste et manager), les responsables de pôle et les gestionnaires (« qui gère les arrivées »). Retirés du code : `EQUIPE_BU_ORC = []`, `POLES = []`, `GESTION_DEPART = []` ; une tâche « Point avec … » rendue anonyme. L’équipe se colle dans Réglages › Annuaire, les gestionnaires se règlent dans Réglages (propriétaire toujours gestionnaire). Liste à coller remise au propriétaire hors du dépôt.
- Nettoyage : une constante inutilisée (`ST_TXT`) retirée (0 avertissement) ; galerie : attente « Ressources en onboarding » (demoPages.js).
- Kit régénéré (`npm run kit:onboarding`) : nouvelle base à renvoyer au responsable RH.
- Fichiers : src/components/OnboardingRh.js, src/demo/demoPages.js.

## V646 — Tests : jours précis par testeur ; organigramme de la BU

Demandé : « séquencer les tests : Teva dispo sur le test du 7 au 9 et encore le 14 ; l’invitation Google uniquement sur les dates sélectionnées ; rendre la vie facile aux testeurs · enlever l’adresse teva.le.ruyet@enogia.com (fausse) · reprendre l’organigramme de la BU ORC du code de Benoit ».

- **Jours précis** (`testPlan.js`) : une affectation peut porter `days` (AAAA-MM-JJ) ; `from` / `to` = premier et dernier jour (anciens écrans) ; `effDays` (sans liste : jours ouvrés de la période), `runsOf` (suites de jours, un week-end ne coupe pas), `setAssignDays` ; `setAssignDates` efface la liste. Chevauchement d’un testeur = au moins un jour en commun (`findConflicts`) ; planning par testeur : un morceau par suite de jours (`assignmentsOf`).
- **Fiche de test** (`TestsTab.js`, `DayPick`) : « Choisir les jours » → une case par jour de la période (lun. 7, mar. 8…), « + un autre jour » (date hors période, ex. le 14), « Toute la période ». Le testeur lui-même peut choisir ses jours sur ses tests (« Choisir mes jours » ; le document des tests est partagé).
- **Invitations Google** : une par suite de jours, les testeurs qui ont exactement les mêmes jours ensemble ; libellé « Inviter Teva · 07/12 → 09/12 » ; seules les adresses valides sont invitées, la bulle les liste.
- **Adresse de Teva** : elle n’est pas dans le code ; elle est enregistrée dans la liste des testeurs (base) → à corriger dans Tests › Par testeur (clic sur le nom, champ E-mail).
- **Organigramme** (`OnboardingRh.js`, onglet « Organigramme », menu Onboarding RH) : le kit du responsable RH avait l’équipe en liste (34 personnes, manager, pôle), sans schéma. Schéma construit à partir de l’annuaire (direction en tête, un cadre par pôle avec responsable et équipe, chacun sous son manager), garde-fou contre une boucle de managers. Les noms restent dans les données (Réglages › Annuaire), jamais dans le code. Annuaire fictif dans `src/onboardingDemo.js` (galerie, kit).
- Galerie : la fiche de test garde ses changements en mémoire.
- Kit Onboarding RH régénéré.
- Tests : `src/testPlan.test.js`.
- Fichiers : src/testPlan.js, src/components/TestsTab.js, src/components/OnboardingRh.js, src/onboardingDemo.js, src/App.js, src/demo/demoPages.js, src/testPlan.test.js.

## V647 — Planificateur : toutes les tâches sont publiées

Signalé : « quand j’ai mis à jour le planificateur, ça ne se met pas à jour dans le Calendrier, le Gantt et la Liste » (PJ472 : Pré Heater, Tests, Démontage Pré heater, Test Mitraillette, Machine conforme CE, Tests FAT, Packing). Cause : la publication ne recopiait que cinq dates (arrivée, tests, fin des tests, fin de prod, départ) ; les tâches ajoutées n’étaient pas publiées, le Gantt et le Calendrier reconstruisaient « Production jusqu’aux tests, puis Packaging jusqu’au départ », et déplacer seulement une tâche ajoutée ne comptait pas comme un changement.

- **Publication** (`planner/engine.js`) : `planToRows` écrit `row.steps` = toutes les tâches du PJ dans l’ordre du plan (`publishedSteps` : `{ k, l, ph, ms, from, to }`, phase production / tests / finProd, jalons). Les cinq dates restent publiées comme avant (Liste, KPI, alertes).
- **Changements** (`diffRows`) : une tâche déplacée, ajoutée ou renommée est un changement « Tâches (détail) », publié sans être annoncé par défaut ; une ligne publiée avant la V647 sans tâche ajoutée n’est pas comptée.
- **Gantt** (`GanttView.js`) : avec `row.steps`, la barre suit le plan tâche par tâche (couleur de la phase, hachures « Rien de prévu » entre deux tâches, puis « Attente du départ ») ; sinon comme avant.
- **Calendrier** (`CalendarView.js`) : barre d’une ligne = une étape par tâche ; statut d’un jour / d’une semaine (Production, Tests) d’après les tâches (pas de production entre deux tâches).
- La Liste garde ses colonnes de dates (arrivée, tests, fin de prod, départ), qui suivaient déjà la publication.
- Galerie : tâches publiées sur PJ905 (`src/demo/demoData.js`).
- Tests : `src/planner/engine.test.js`.
- Fichiers : src/planner/engine.js, src/planner/Planner.js, src/components/GanttView.js, src/components/CalendarView.js, src/demo/demoData.js, src/planner/engine.test.js.

## V648 — Organigramme en arbre ; test mis en avant dans la Liste

Demandé : « voici l’organigramme, mettre à jour le kit et la beauté de l’organigramme · me permettre de choisir la date de tests que je veux mettre en avant dans la liste ».

- **Organigramme** (`OnboardingRh.js`, partie du kit) : arbre de haut en bas d’après le modèle fourni — carte par personne (initiales, badge M si elle a une équipe, nom et poste en capitales, étiquette de BU : bleue pour une BU ORC, ambre sinon, pôle sous la direction), traits de liaison (CSS `ORG_CSS`), effectif sous chaque manager, bouton « N ▴ / ▾ » pour replier une équipe, « Tout déplier », « Voir les pôles » ; plusieurs têtes côte à côte (BU ORC, Back office), plus grosses équipes d’abord. Données : annuaire seulement. Annuaire fictif de l’aperçu complété (Back office).
- **Test mis en avant** (`TableView.js`) : si un PJ a au moins deux tâches de tests publiées (`row.steps`, phase tests), la cellule Tests propose un choix (flèche) ; il est gardé dans la fiche du PJ (`testVedette`, fiches projet partagées, droits de modification des fiches) ; la Liste affiche, trie, filtre et exporte les dates de ce test et écrit son nom à côté. Le reste du site (KPI, planning des bancs) garde le test principal.
- Liste à coller remise au propriétaire (hors dépôt) complétée avec le Back office visible sur l’organigramme fourni.
- Kit Onboarding RH régénéré.
- Tests : `src/testVedette.test.js`.
- Fichiers : src/components/OnboardingRh.js, src/onboardingDemo.js, src/components/TableView.js, src/testVedette.test.js.

## V649 — Onboarding RH : import de l’équipe fiable, doublons

Signalé : « l’import ne marche pas bien ; le nom du service doit être BU ORC ou BU Back Office ; supprimer les doublons dans la bêta (pouvoir supprimer les lignes) ; l’organigramme n’est pas joli, 5 maquettes ».

- **Import** (`OnboardingRh.js`, `Annuaire`) : une ligne = au moins nom et poste (tabulations) ; titres et notes ignorés (ex. « Pôles (à garder pour mémoire) : » de la liste remise en V645, qui écrasait poste et manager de 7 responsables) ; une case vide ne remplace jamais une valeur connue ; un même nom collé deux fois n’est pris qu’une fois ; **service = BU** de la 3e colonne, normalisée (`buNorm` : « orc » → « BU ORC », « back office » → « BU Back Office »), aussi à la saisie dans le tableau (colonne « Service (BU) »).
- **Doublons** : « Supprimer les doublons · N » (même nom ; la ligne la plus complète est gardée, avec confirmation) ; **« Vider l’équipe »** (confirmation) pour repartir d’une liste propre ; une ligne se retire toujours par la croix.
- Liste à coller remise au propriétaire (hors dépôt) : partie « Pôles » retirée.
- Organigramme : 5 maquettes locales (`maquettes-design/v649-organigramme.html`, jamais commité) en attente du choix.
- Kit Onboarding RH régénéré.
- Fichiers : src/components/OnboardingRh.js.

## V650 — Onboarding RH : organigramme « Arbre par pôles »

Choix du propriétaire : maquette n° 1 de `maquettes-design/v649-organigramme.html`.

- **Organigramme** (`OnboardingRh.js`, partie du kit) : une tête par BU (la plus grosse d’abord) ; sous elle, une carte par pôle (largeur 232 px, liseré et initiales à la couleur du pôle — jetons du thème `orgCols`), responsable en tête avec badge M, nom du pôle, équipe complète en liste (« sous X » quand le manager direct n’est pas le responsable), étiquette de BU et effectif en pied ; traits de liaison (`ORG_CSS`), défilement horizontal. Remplace l’arbre de la V648.
- **Annuaire** : colonne « Pôle (responsable) » (`pole`), sur la ligne du responsable ; sans elle, la carte affiche son poste.
- Aperçu : annuaire fictif avec pôles.
- Kit Onboarding RH régénéré.
- Fichiers : src/components/OnboardingRh.js, src/onboardingDemo.js.

## V651 — Onboarding RH : organigramme fidèle à la maquette, suppression rapide

Demandé : « pouvoir supprimer plus rapidement les équipes, rendre la page plus large ; la maquette de l’arbre par pôles était top mais la réalité est moche sur la bêta : fais vraiment le même design ».

- **Organigramme** (`OnboardingRh.js`) : mêmes mesures et traits que la maquette — direction en carte blanche (ombre de carte), trait vertical de 26 px, barre horizontale, cartes de pôle de 232 px espacées de 34 px, liseré de 4 px en haut, initiales et pastilles à la couleur du pôle, équipe en liste, pied BU + effectif ; plus de fond gris autour. Couleurs des pôles = palette catégorielle du Cockpit, ajoutée au thème (`CAT_PALETTE`, `CAT_SOFT`, `CAT_SOFT_DARK` dans theme.js) pour que la page du kit puisse s’en servir.
- **Suppression rapide** (annuaire) : la croix retire tout de suite, « Annuler » remet les lignes ; cases à cocher (dont « Tout sélectionner ») et « Retirer la sélection » ; « Supprimer les doublons » sans seconde confirmation (Annuler possible) ; tableau plus haut (560 px).
- **Réglages** en pleine largeur (plus de largeur maximale).
- Kit Onboarding RH régénéré.
- Fichiers : src/components/OnboardingRh.js, src/theme.js.

## V652 — Onboarding RH : l’organigramme ouvre la page de chacun

Demandé : « tout lier entre l’organigramme et les parcours : quand je clique sur le nom de la personne, ça doit ouvrir en pop-up sa page ».

- **Noms cliquables** (`OnboardingRh.js`, `nomBtn`) : direction, responsables de pôle et équipes.
- **Fenêtre** (`PersonPop`, modale, Échap ou clic à côté pour fermer) : la personne (initiales, poste, pôle, BU) puis, si une arrivée porte son nom, **sa fiche de parcours** complète (`Fiche`, vue RH et direction) ; sinon sa carte : manager et équipe directe (chaque nom ouvre sa page), service, e-mail, et « Créer son parcours d’intégration » (arrivée en préparation pré-remplie : nom, poste, manager, service — `nouvelleArrivee`, partagée avec le bouton « Nouvelle arrivée »).
- L’en-tête de l’organigramme indique combien de personnes ont un parcours.
- Aperçu : une personne de l’annuaire fictif a un parcours.
- Kit Onboarding RH régénéré.
- Fichiers : src/components/OnboardingRh.js, src/onboardingDemo.js.

## V653 — Animations : les 10 de la page Onboarding RH dans tout le Cockpit

Choix du propriétaire : « toutes les 10 » de la maquette `maquettes-design/v653-animations.html` (animations de la page Onboarding RH du responsable RH).

- **Socle** (`validateFx.js`, `styles.css`) : `fxPlay(el, classe, variables)` rejoue une animation, `useFxOnChange(valeur, classe, quand)` la lance quand une valeur change (jamais au premier affichage), `installCheckboxFx`, `riseAt`, `confetti`, `celebrate` ; ondes ajoutées à `burstAt` ; tampon aux courbes de la page Onboarding RH (2,6 s). Tout s’arrête si « réduire les animations » (le message de félicitations redevient un message simple).
- **1 Case qui rebondit** : toute case à cocher du site quand on la coche (un écouteur, `index.js`).
- **2 Compteur qui bondit** : badge des nouveautés du menu (`ChangesNotice.js`).
- **3 Ligne qui s’éclaire** : Liste quand les dates ou l’état d’un PJ changent (`TableView.js`) ; tableau du parc quand une machine est recalculée (`PassportConfigs.js`).
- **4 Carte terminée qui s’illumine** : étape de la fiche de test terminée (`StepRail`) ; famille du passeport devenue conforme (`ConfigCheck`).
- **5 « +1 »** : un test passé OK dans la checklist de tests.
- **6 Anneau qui pulse** : anneau d’avancement de la fiche de test quand il progresse (`Ring`).
- **7 Ondes et étincelles** : RAI acceptée, machine expédiée (`burstAt`, déjà branché).
- **8 Confettis** : machine passée en Expédiée.
- **9 Tampon « VALIDÉ » / « LANCÉE »** : fiche de lancement de fab lancée, PV de tests signé (`stampOn`, déjà branché).
- **10 Message de félicitations** : publication du planificateur, point de la semaine enregistré (`celebrate`).
- Fichiers : src/validateFx.js, src/styles.css, src/index.js, src/App.js, src/components/ChangesNotice.js, src/components/TableView.js, src/components/PassportConfigs.js, src/components/PassportBook.js, src/components/TestFiche.js, src/components/TestsTab.js, src/planner/Planner.js, src/components/WeeklyPoint.js.

## V654 — Production turbines : retour de Jérémie fusionné

Demandé : « voici le kit de Jérém, fais attention il ne faut pas supprimer ce que j’ai mis en place ».

- Le kit reçu partait de la page de la V318 ; le site l’avait modifiée depuis (V432, V458 briques, V502 cartes douces, V510 à V513 audit, V594 filtres de colonne, V595 tri au clic). **Fusion à trois voies** (base = page V318 retrouvée par l’empreinte du kit, la nôtre, la sienne) : 6 conflits, réglés en gardant la version de Jérémie quand elle contient la nôtre (annulation étendue à l’équipe et à l’exemple fictif, import par collection, paramètres conservés, décisions sur les arbres, non-conformités) et la forme de carte douce du site (V502) avec ses nouvelles constantes. Vérifié : aucune ligne ajoutée par le site depuis la V318 n’est perdue (les 14 lignes remplacées venaient de son retour V432).
- Passé par `npm run import:jeremie` (contrôles stricts). Nouvelles collections du document `planning/prodTurbines` (équipe, réservations) : même document, mêmes droits.
- Correction : une variable locale `tableTh` (objet) de son onglet Équipe masquait l’en-tête commun et aurait fait planter un tableau à l’ouverture → `thE = tableTh({ bg })`.
- Galerie : tous les onglets s’ouvrent sans erreur. Kit régénéré (`npm run kit:jeremie`) : nouvelle base à lui renvoyer.
- Fichiers : src/components/ProdTurbines.js.

## V655 — Calendrier : Grille et Frise par machine

Demandé : « A et B mais pas ce qui a bougé depuis l’initial pour ne pas surcharger le planning ; les tâches de production doivent venir du planificateur (Production, en dessous en italique un sous-état comme montage méca ou élec) » (maquettes `maquettes-design/v657-calendrier-machines.html`, A « Grille machine × jour » et B « Frise par machine »).

- Nouveau `src/components/CalendarMachines.js` : `machineTasks(r)` (tâches publiées `row.steps`, sinon les dates du planning ; une tâche de production prend le nom de la tâche du planificateur en sous-état, sinon l’état Montage méca / Montage élec / Fabrication fournisseurs), `machineMilestones` (arrivée, début production, FAT client, visite NOBO, fin des tests, départ), `Jalon`, `CalendarMachines({ kind: "grid" | "frise" })`.
- Une ligne par machine active sur la période, triée par départ ; colonnes = jours ouvrés (3, 5 ou 8 semaines, clé `enogia_cal_weeks`) ; tâche pleine = jours passés, claire = à faire ; atelier fermé et jours sans production hachurés ; un jalon du week-end se range le vendredi. Pas de planning initial dans ces vues.
- Frise : drapeaux nommés au-dessus des tâches, colonne « Prochain jalon » (date, dans N jours ouvrés).
- `CalendarView` : Grille et Frise en tête du choix de vue, avec leur propre barre de dates ; les autres vues ne changent pas. Vue par défaut = Grille (nouvelle clé `localStorage` `enogia_calMode2`, l’ancienne `enogia_calMode` n’est plus lue).
- Galerie : `calendar` = Grille, nouvelles pages `calfrise` et `calweek` ; PJ901 d’exemple découpé en Montage méca / Montage élec avec visites client et NOBO.
- Fichiers : src/components/CalendarMachines.js, src/components/CalendarView.js, src/App.js, src/demo/demoPages.js, src/demo/demoData.js.

## V656 — Calendrier : Agenda et Mois retirés

Demandé : « enlève l’agenda et la vue par mois déjà (propose-moi d’autres maquettes) ».

- `CalendarView` : choix de vue = Grille, Frise, Jour, Semaine ; un mode mémorisé « agenda » ou « month » (clé `enogia_calMode2`) retombe sur la Grille ; au téléphone, Grille (ex-mois en liste, V436) avec une colonne Machine de 150 px. État et boutons des vues retirées supprimés.
- `src/components/CalendarMonth.js` supprimé (vues Mois V310 et Agenda V545) ; galerie : pages `calmonth` et `calagenda` retirées.
- Maquettes d’un calendrier calqué sur le planificateur (tâches nommées, phases, bancs, testeurs, tâches en parallèle) : `maquettes-design/v658-calendrier-planificateur.html`, en attente du choix de Gabriel.
- Fichiers : src/components/CalendarView.js, src/components/CalendarMachines.js, src/demo/demoPages.js, src/components/CalendarMonth.js (supprimé).

## V657 — Calendrier de production et Gantt de production

Demandé : « B + Gantt » (maquette `maquettes-design/v661-calendrier-production.html` : vue B « Calendrier en blocs », vue G « Gantt jours · semaines · mois · trimestre »).

- Nouveau `src/prodOps.js` : `machineTasks` et `machineMilestones` (déplacés de CalendarMachines), `opOf(nom, phase, état)` (code, libellé, couleur d’une tâche : REC, MM, TY, CA, ME, RE, PH, TE, TM, PK, PR ; une tâche « Production » prend l’état Montage méca / Montage élec ; une tâche inconnue prend ses initiales et la couleur de sa phase), `machineOps(row)` (opérations à la suite, `lane` > 0 = en parallèle), `opToday`. Couleurs : `OP_COLORS` dans `theme.js`.
- `CalendarMachines.js` réécrit : Calendrier de production (une ligne par PJ triée par arrivée, une colonne par jour ouvré sur 4, 8 ou 12 semaines — clé `enogia_cal_weeks2` —, blocs nommés ou codés, opération en parallèle dessous, jalons ▲ C N ◆, atelier fermé et jours sans production hachurés, légende des opérations présentes). Exporte `Jalon`, `OpLegend`, `jalColor`. La Grille et la Frise de la V655 sont remplacées.
- `CalendarView` : vues Production (par défaut, ex-Grille / Frise), Jour, Semaine.
- Nouveau `src/components/GanttOps.js` : Gantt de production (échelle Jours / Semaines / Mois / Trimestre, clé `enogia_gantt_zoom` ; de 3 mois avant à 12 mois après aujourd’hui, élargi aux dates des PJ ; n° de PJ au bout de la barre en mois et trimestre ; clic = fiche du PJ). Page Gantt : mode `ops` par défaut (nouvelle clé `enogia_gantt_mode2`), boutons « Gantt de l’année » et « Gantt détaillé (retards) » ; ces deux vues ont un bouton « Gantt de production ».
- Galerie : `calendar` = Calendrier de production, nouvelle page `gantt-prod`, page `calfrise` retirée.
- Les codes et couleurs viennent du nom des tâches ; un réglage dans le planificateur reste à faire.
- Fichiers : src/prodOps.js, src/components/CalendarMachines.js, src/components/GanttOps.js, src/components/CalendarView.js, src/components/GanttView.js, src/components/GanttYear.js, src/App.js, src/theme.js, src/demo/demoPages.js.

## V658 — Planificateur : codes et couleurs des opérations

Demandé : « ajoute-le, mais je dois pouvoir choisir les couleurs ».

- Planificateur › Outils › « Codes et couleurs des opérations… » (`OpCodesDialog`, Planner.js) : une ligne par opération (les tâches habituelles d’`OP_DEFAULTS` + les tâches ajoutées aux PJ du plan), code de 4 caractères au plus, couleur choisie dans la palette (`OP_COLORS` + `CAT_PALETTE`) ou au sélecteur libre, « Par défaut » efface le réglage ; « Enregistrer » écrit tout d’un coup, fermer avec des changements demande confirmation.
- Nouveau document `planning/opCodes` (`{ ops: { clé: { code, color } }, updatedAt, updatedBy }`, clé = nom de la tâche sans accent ni casse) : lu par tous les connectés, écrit par le propriétaire (`firestore.rules`, à publier) ; crochet `useOpCodes` (useAppData.js), référence `OPCODES_DOC_REF` (appDocs.js).
- `prodOps.js` : `opOf(nom, phase, état, cfg)` et `machineOps(row, cfg)` appliquent le réglage (couleur `#RRGGBB` et code nettoyés : `safeOpCode`) ; `opKey`, `OP_DEFAULTS`. Le Calendrier de production et le Gantt de production reçoivent `opCfg` d’App.
- Fichiers : src/planner/Planner.js, src/prodOps.js, src/useAppData.js, src/appDocs.js, src/App.js, src/components/CalendarView.js, src/components/CalendarMachines.js, src/components/GanttOps.js, firestore.rules.

## V659 — Production turbines : retour de Jérémie (projets prod turbines)

Demandé : « Rajoute le kit de Jérémie (check que ça ne casse rien) ».

- Le kit (9) partait encore de la base V318 (empreinte 22a4a237ff3c), comme le kit (7) déjà fusionné en V654. **Fusion à trois voies** avec le kit (7) comme base (la sienne précédente) : 0 conflit ; seules 4 lignes du site changent, toutes modifiées par Jérémie. Passé par `npm run import:jeremie` (contrôles stricts, `--force` sur le fichier fusionné seulement).
- Nouveautés de Jérémie : liste `params.projets` (onglet Équipe, « Projets prod turbines » : ajout, retrait, nombre d'utilisations) proposée en tête des listes de PJ (calendrier, demandes de créneau) avant les PJ du planning ; gardée à l'import des paramètres ; lecture du capteur « C8 » dans un nom de fichier corrigée (un suffixe « _c8f364 » n'est plus pris pour le capteur 8).
- Même document `planning/prodTurbines`, mêmes droits. Vérifié : build, 558 tests, rendu de tous les onglets et ajout d'un projet (essai temporaire, retiré). Kit régénéré (`npm run kit:jeremie`) : nouvelle base à lui renvoyer.
- Fichiers : src/components/ProdTurbines.js.

## V660 — Calendrier et Gantt simples (maquette v662)

Demandé : « reprendre les couleurs classiques pour la prod et les tests, éviter d'avoir trop de choses différentes et d'options, une sous-page calendrier (jours, semaines et mois), une sous-page Gantt pareil » ; puis « les nouvelles tâches (ajoutées à partir du planificateur) doivent être écrites pareil que les tâches habituelles. Ok pour le Gantt et ok pour le calendrier ».

- **Trois couleurs**, celles des étapes (`stageSoft` : Production, Tests, Packing) ; une tâche terminée est pleine, une tâche en cours ou à venir a un fond doux et un liseré à gauche. Plus de code ni de couleur par opération : `prodOps.js` → `opOf(nom, phase, état)` garde le nom tel qu'il est écrit dans le planificateur (une tâche « Production » sans nom prend l'état : Montage méca / élec) ; `machineOps(row)` ; phase « finProd » nommée Packing.
- **Calendrier** (`CalendarMachines.js`, page Calendrier) : échelles Jours (6 semaines de jours ouvrés, blocs nommés, tâche parallèle dessous, jalons, jours fermés / sans production hachurés), Semaines (14 semaines) et Mois (6 mois) en cases où les tâches de la période sont écrites avec leurs jours ; ‹ › et « Aujourd'hui » ; clé `localStorage` `enogia_cal_scale`. Le clic sur un jour ou une case (admins) ouvre toujours le menu de production du jour (V213, `DayProdMenu`). Les vues Jour et Semaine (barre par étape, planning initial) et leurs clés (`enogia_calMode2`, `enogia_calAnchor`, `enogia_calDayAnchor`, `enogia_calZoom`, `enogia_cal_weeks2`) ne servent plus.
- **Gantt** (`GanttOps.js`) : échelles Jours, Semaines, Mois (`enogia_gantt_zoom`, plus de Trimestre) ; une ligne par PJ (barre de synthèse, jalons) et dessous une ligne par tâche (nom et dates à gauche, nom sur la barre ou juste après) ; ▾ replie un PJ, les PJ partis sont repliés ; les noms restent visibles au bord quand la barre commence avant la zone affichée (`position: sticky` + `overflow: clip`). Le Gantt de l'année (V602, `GanttYear.js` et son style d'impression) est supprimé ; le Gantt détaillé (déclaration des retards) reste par son lien (`enogia_gantt_mode2` = ops / detail).
- Retiré : le réglage « Codes et couleurs des opérations » du planificateur (V658 : `OpCodesDialog`, `useOpCodes`, `OPCODES_DOC_REF`, `opCodes` dans `firestore.rules`, `OP_COLORS` du thème). Le document `planning/opCodes` n'est plus lu (règles à republier quand vous voulez, rien ne casse sans).
- Galerie : `calendar` et `gantt-prod` refaits, `gantt-annee` et `calweek` retirés (554 tests).
- Fichiers : src/prodOps.js, src/components/CalendarMachines.js, src/components/GanttOps.js, src/components/CalendarView.js, src/App.js, src/planner/Planner.js, src/useAppData.js, src/appDocs.js, src/theme.js, src/styles.css, src/demo/demoPages.js, firestore.rules, src/components/GanttYear.js (supprimé).

## V661 — Calendrier et Gantt : défilement, « Production », PJ repliables

Demandé : « Je ne vois que les ORC sur 2026 et je n'arrive pas à défiler vers la droite ou gauche. Pour le gantt et calendrier, je ne dois voir que production (pas de montage méca ou élec) et sur les productions supplémentaires le nom que j'ai mis dans la tâche / Dans le gantt je veux pouvoir réduire les projets et avoir en italique en dessous des lignes de tâche le nom de la tâche ».

- **Libellés** (`prodOps.js`, `opOf(nom, phase, ajoutée)`) : une étape du planificateur s'écrit par sa phase (Production, Tests, Packing) ; une tâche ajoutée (clé `x1`, `x2`…, `machineTasks` → `custom`) garde le nom qu'on lui a donné. Plus de montage méca / élec tirés de l'état.
- **Calendrier** (`CalendarMachines.js`) : une seule zone continue — Jours = 30 semaines depuis 4 semaines avant, Semaines = 66 semaines depuis 13 semaines avant, Mois = 22 mois depuis 3 mois avant ; ouverture sur aujourd'hui, « Aujourd'hui » y revient, ‹ › avancent d'une page (`smooth()`).
- **Glisser à la souris** : `src/dragPan.js` (`attachDragPan`) — au-delà de 6 px, la zone suit le pointeur et le clic qui suit est annulé ; au doigt, le défilement natif. Utilisé par le Calendrier et le Gantt.
- **Gantt** (`GanttOps.js`) : « Tout replier / Tout déplier » ; la ligne d'un PJ (58 px) porte sa barre de synthèse et, dessous, le nom de chaque tâche en italique (si la place le permet).
- Pas de nouvelle clé `localStorage`.
- Fichiers : src/prodOps.js, src/dragPan.js (nouveau), src/components/CalendarMachines.js, src/components/GanttOps.js.

## V662 — Configuration turbine partagée, projets installés, moins de défilements

Demandé : « PASSPORT : quand je clique sur les bouchages ça m'ouvre la fiche de lancement. Mais toutes les informations des turbines sont dans la page Turbines et/ou dans les fiches projets (tout doit discuter). Warning sur l'ouverture des pop-up au-dessus de pop-up » ; « GLOBAL : supprimer au max les défilements inutiles comme sur la page Configuration parc machines » ; « Pour les besoins turbines, j'ai besoin d'avoir un bouton pour voir les projets installés et il doit bien y avoir une communication entre fiche projet et besoin turbine sur la configuration de la turbine (roues, injecteur et bouchages) ».

- **Configuration turbine commune** (`src/turbCfg.js`, nouveau) : `turbCfgOf(L, meta, monté)` lit roue, injecteur et bouchages dans la fiche de lancement de fab (`launch[PJ].inj`), sinon dans la fiche projet (`turbRoue`, `turbInj`, `turbInjB`, les mêmes champs que les Besoins turbines), sinon dans ce que Turbines a monté. `syncTurbFromLaunch(pj, avant, après)` recopie dans la fiche projet ce qui change dans la fiche de lancement de fab (passeport et fiche de lancement), par `setTurbMetaSaver(savePjMetaOverride)` posé dans App.js. Fiche projet et Besoins turbines écrivaient déjà les mêmes champs.
- **Passeport › Fabrication et turbine** (`PassportBook.js`) : bouchages en − / + sur place (`StepRow`, `plugsFor`), plus d'ouverture de la fiche de lancement de fab par-dessus le passeport ; roue, injecteur et bouchages affichent leur source (Fab, Fiche projet, Turbines).
- **Fiche de lancement de fab** (`PassportFull.js`, `LaunchSheet`) : « prévu (fiche projet) : … » sous Roue, Injecteur et Bouchages tant qu'ils sont vides ; « Reprendre N de la fiche projet » pour les bouchages.
- **Besoins turbines** (`TurbinesHub.js`) : bouton « Projets installés » → fenêtre cherchable (PJ, projet, configuration prévue, pièces montées, statut : expédié, besoin clos, turbines posées) ; calcul `installedProjects` (turbineNeeds.js, testé).
- **Défilements** (`src/fitHeight.js`) : `spaceBelow` compte l'écart (`gap`) des conteneurs flex / grille ; le minimum d'une zone qui défile ne dépasse pas 40 % de la fenêtre ; recalcul quand un parent proche change de taille et une fois les polices chargées. Configurations du Parc Machines, Calendrier et Gantt n'ont plus de barre de page en plus de la leur (vérifié en 1280 × 620).
- Pas de nouvelle clé `localStorage`, pas de nouveau document Firestore.
- Fichiers : src/turbCfg.js (nouveau), src/App.js, src/components/PassportBook.js, src/components/PassportFull.js, src/components/TurbinesHub.js, src/turbineNeeds.js, src/turbineNeeds.test.js, src/fitHeight.js.

## V663 — RAI : import d'un rapport Excel

Demandé : « j'ai des RAI sous format Excel et je souhaite qu'on prenne les données et qu'on les importe automatiquement dans les RAI du passeport avec les photos ».

- **Lecture** (`src/raiImport.js`, nouveau, testé) : `readRaiXlsx` (ExcelJS chargé à la demande) donne les feuilles et les images ancrées ; `readRaiSheets` reconnaît le modèle PJxxx-741-RA001 :
  - N° de série → Identification (S/N sans « // SN : » vide, OK / NOK / S.O.), par groupe Skid / Bypass / Électricité / Auxiliaires ;
  - Documentation et Dossier qualité → reçu / manquant et emplacement (N/A ignoré) ;
  - Inspection visuelle → constat et commentaire, par groupe (les « Propreté » de chaque groupe restent distincts) ;
  - Plan d'actions → actions (bloquante, pôle ramené aux pôles du site, dates de création et de validation) ;
  - Information → configuration du produit, date, PJ (contrôle : fichier d'un autre PJ = « Importer quand même ») ; référence du document d'après le nom du fichier.
  Correspondance par les mots du libellé (accents, pluriels, ponctuation ignorés). Essai sur un vrai rapport (PJ456) : 57 points sur 57 reconnus.
- **Photos** : une image posée sur la ligne d'un point devient la photo de ce point (étape « rai », `ref` = id du point, compressée comme une photo prise dans le site). Les bandeaux et logos du modèle, en tête de feuille, sont ignorés. Le rapport essayé ne contient pas de photo de machine (lien vers un dossier partagé, repris dans Documentation › Photos ORC).
- **Aperçu dans la page** (`RaiView.js`, `ImportPanel`) : pas de fenêtre par-dessus le passeport ; nombre de points par partie, actions nouvelles, photos, lignes non reprises, détail des points (« déjà : … » quand la RAI a autre chose) ; par défaut seules les cases vides sont remplies, « Remplacer aussi ce qui est déjà saisi » écrase ; « Importer dans la RAI » puis « Annuler » dans le message.
- Jamais repris : les signatures (une signature = le compte de celui qui signe, V568) et les noms du fichier.
- Fichiers : src/raiImport.js, src/raiImport.test.js (nouveaux), src/components/RaiView.js.

## V664 — RAI : import avec les photos du dossier

Suite de la V663 (« autre exemple » : un RAI PJxxx-742-RA001 dont les photos sont dans un dossier à part, 740-Photos).

- **Photos d'un dossier** (`RaiView.js`, `ImportPanel`) : le bouton « Importer un RAI (Excel, photos) » accepte le fichier Excel et des photos, ensemble ou l'un après l'autre ; « Un dossier… » prend un dossier entier (les fichiers qui ne sont pas des images, Thumbs.db, raccourcis, sont ignorés). Vignettes dans l'aperçu, chacune avec la liste des points de la RAI (`raiSections(gamme)`) : rattachée = photo du point (`ref`), sinon photo de la RAI. « Retirer » enlève une photo de l'import. Import de photos seules possible (« Ajouter N photos à la RAI »). Envoi compté (« Envoi des photos : i / n »), photos illisibles signalées ; « Annuler » défait la RAI, pas les photos envoyées (dit dans le message).
- **Lecture plus souple** (`raiImport.js`, testé) : un point rangé sous un autre groupe dans le fichier est cherché dans tous les groupes (« Traits de serrage » sous SKID) ; en inspection visuelle, NOK avec « N/A » en commentaire = sans objet ; « RAS », « néant », « aucune action » ne sont pas des actions. Essai sur un deuxième rapport réel (PJ429) : 61 points, un seul non repris (« Obturateurs » de la boucle froide, absent de la RAI).
- Fichiers : src/raiImport.js, src/raiImport.test.js, src/components/RaiView.js, src/styles.css (`.rai2-imx`).

## V665 — Turbines : attributions des mails, bouchages selon l'injecteur

Demandé : « Mon nombre de bouchages dépend de l'injecteur (se rapprocher des infos de la prod turbines) » ; « check mes mails pour l'attribution des turbines aux PJ, on pourra les mettre dans le cockpit. Si tu as des doutes prépare-moi un mode pour dire oui ou non. Ça permettra de mettre à jour les anciens projets » ; « il y a 2 fois un cadran turbines ».

- **Bouchages selon l'injecteur** (`turbCfg.js` : `injHoles`, `holesInfo` ; `turbRefs.js` : `useInjHoles`) : trous = ouvertures de l'injecteur dans Production turbines (`injecteurs[].ouvertures`), sinon 8 comme avant (signalé « ouvertures inconnues ») ; au plus ouvertures − 1 bouchages, comme la production. Passeport en livre (− / +), fiche de lancement de fab (anneau à N trous), carte Fabrication et turbine ; `plugsOf(L, holes)`, `plugsFor(L, n, holes)`, `plugCount` compte tout le tableau ; Configurations : bouchages de 0 à 12.
- **Un seul cadran Turbine** : n° de turbine suivi de « installée le … » ; le cadran « Turbine installée » est retiré (passeport en livre et passeport complet).
- **Attributions des mails** (`turbMailImport.js` testé, `components/TurbMailDlg.js`) : bouton du propriétaire dans Besoins turbines. Le relevé des rapports d'essai (« attribuée au châssis PJ… », injecteur, bouchages) est un fichier JSON tenu hors du dépôt (vraies données) que l'on charge dans la fenêtre. Listes : À confirmer (PJ ambigu, rapport non conforme, turbine déjà attribuée ailleurs dans le site, PJ absent du planning, gamme différente, réservée SAV), Sûres (« Oui à toutes les sûres »), Déjà dans le site, Écartées, Sans PJ. « Oui » : la turbine reçoit `besoin = pj:PJ` dans Production turbines (créée si absente, `source: "mail"`, déjà livrée ; installée à la date de départ si le PJ est expédié) et la fiche projet reçoit injecteur et bouchages s'ils sont vides ; « Annuler » dans le message n'est pas proposé, on retire la turbine du besoin comme d'habitude.
- Fichiers : src/turbCfg.js, src/turbRefs.js, src/launchFab.js, src/passportConfigs.js, src/components/PassportBook.js, src/components/PassportFull.js, src/turbMailImport.js, src/turbMailImport.test.js, src/components/TurbMailDlg.js (nouveaux), src/components/TurbinesHub.js.

## V666 — Passeport : turbines des PJ expédiés et clos

Demandé : « Après validation, les infos ne sont pas dans les passeports ? »

- **Cause** : le passeport (et la fiche d'un PJ, Configurations) lisait la turbine dans les besoins turbine (`buildNeeds`), qui ne couvrent que les PJ en cours : un PJ expédié ou clos n'avait plus rien, même avec une turbine attribuée.
- **Correction** (`pjDossier.js`) : `turbineOf` et `turbinesByPj` calculent aussi les PJ expédiés et clos (comme `installedProjects`, V662) ; à défaut de besoin (PJ hors planning, gamme inconnue), lecture directe des turbines dont le besoin est ce PJ (`turbFromRaw`).
- **Injecteur et bouchages relevés** : un « Oui » des Attributions des mails écrit aussi `injRef` et `injB` sur la turbine ; les turbines validées avant (seulement `injDemande` « EDP · 3/11 bouchages ») sont relues. Le passeport les montre comme injecteur monté (source Turbines) quand la fiche de lancement de fab et la fiche projet sont vides ; les trous suivent cet injecteur (V665).
- Fichiers : src/pjDossier.js, src/pjDossier.test.js, src/turbMailImport.js, src/components/PassportBook.js.

## V667 — Turbines : unique vérité de la configuration turbine

Demandé : « J'ai l'impression que c'est un peu le bazar pour les turbines et qui a l'info. La vraie info et unique vérité doit être dans la page Turbines, les autres pages vont chercher l'info dans Turbines. »

- **Lecture commune** (`turbCfg.js`) : `turbCfgOf(L, meta, mounted)` renvoie roue, injecteur, bouchages dans l'ordre Turbines monté (`tur`, allocations / turbine attribuée) › Turbines prévu (`fp`, Besoins turbines = `meta.turbRoue / turbInj / turbInjB`) › ancienne saisie de la fiche de lancement de fab (`old`, `L.inj`, en attendant d'être reprise dans Turbines). Nouveau `mountedOf(turb)` (forme de `turbineOf`). L'ancienne règle « la fiche de lancement de fab fait foi » (V643, V662) ne vaut plus pour la turbine. `syncTurbFromLaunch` n'est plus appelé (plus rien à recopier).
- **Lecture seule** : passeport en livre (lignes Roue, Injecteur, Bouchages et Turbine → ouvrent Turbines › Besoins ; plus de − / +), fiche de lancement de fab (`LaunchSheet` : valeurs affichées, anneau non modifiable, « Modifier dans Turbines » ; impression avec les valeurs de Turbines), tableau de la fiche (`LaunchBoard`), passeport complet, fiche projet du Manager (`TurbineSection` : résumé + « Modifier dans Turbines »), Configurations du Parc Machines (`TURB_RO` : colonnes roue, injecteur, bouchages `ro`, sans `fabPath`, nécessaire = prévu dans Turbines, installé = monté ; bulle en lecture seule, choix refusés avec « se règle dans la page Turbines »).
- Les anciennes saisies (`L.inj`) restent lues en dernier recours, marquées « ancienne saisie… à reprendre dans Turbines » ; aucune donnée n'est déplacée.
- Fichiers : src/turbCfg.js, src/turbCfg.test.js (nouveau), src/passportConfigs.js, src/passportConfigs.test.js, src/launchFab.js, src/components/PassportBook.js, src/components/PassportFull.js, src/components/LaunchBoard.js, src/components/PassportConfigs.js, src/components/ManagerFiche.js.

## V668 — Fiche projet : pénalités dans la carte Finance

Demandé : « les pénalités sont dans Finance » (capture de la carte Contrat : « Pénalités : non définies »).

- La ligne Pénalités quitte la carte Contrat (dont « Modifier » ne règle que T0 et les dates) pour la carte Finance, dont « Modifier » ouvre le bloc où elles se saisissent (`FicheContratPanel`, `meta.penalite`).
- Libellé plus juste : non définies, non activées par le client (`actif: false`), taux à saisir, ou « x % / sem., plafond … ».
- Fichier : src/components/ManagerFiche.js.

## V669 — Turbines : tableau des configurations ; pages à pleine hauteur

Demandé : « Pourquoi tu n'utilises pas ce fichier pour mettre à jour les roues et injecteurs des anciens projets » (Google Sheets « Tableau configuration machines ») et « il y a toujours un problème sur toutes les pages qui ne prennent pas toute la hauteur ».

- **Tableau des configurations** (Besoins turbines, propriétaire) : l'onglet Tableau se télécharge en CSV (Fichier › Télécharger › CSV) et se charge dans la fenêtre `TurbSheetDlg`. Colonnes lues par leur titre : PJ, S/N, ORC, ACTUEL : Injecteur, ACTUEL : Nb bouchages (« 3/12 » = 3 bouchages sur 12 ouvertures), ACTUELLE : Roue ; les colonnes TARGET ne sont pas reprises. Chaque machine se valide par « Oui » (ou « Non ») ; « Oui à toutes les sûres ». Un « Oui » écrit dans la fiche projet la roue, l'injecteur et les bouchages prévus (`turbRoue`, `turbInj`, `turbInjB`), lus partout par `turbCfgOf` (V667) ; cases vides seulement, sauf « Remplacer les valeurs du site ». Doutes signalés : PJ hors planning, référence absente de Production turbines, ouvertures différentes de l'injecteur connu, valeur déjà différente dans le site. Les références suivent l'écriture de Production turbines (« min » → « Min »). Le site ne lit jamais Google (V413) ; le fichier (vraies données) reste hors du dépôt.
- **Hauteur** : `useFitHeight` remplace les hauteurs écrites à la main dans Besoins turbines (`min(80vh, 940px)`), Commentaires, l'ancien tableau Finance (iframe) et la fiche projet du Manager (fiche et liste). `useFitHeight` ne reporte plus sans fin sa mesure quand un observateur se déclenche à chaque image (la mesure prévue n'est plus annulée).
- Fichiers : src/turbSheetImport.js, src/turbSheetImport.test.js, src/components/TurbSheetDlg.js, src/components/TurbSheetDlg.test.js (nouveaux), src/components/TurbinesHub.js, src/fitHeight.js, src/components/CommentsView.js, src/components/CashInTab.js, src/components/ManagerFiche.js.

## V670 — KPI › Capacité ; configuration « 2 × 20 kW »

Demandé : « Go pour intégrer l'artefact » (maquette B complète, `maquettes-design/v670-kpi-capacite.html`) et « Pourquoi j'ai toujours une configuration de 2 × 40 kW dans la page Turbines ? (PJ376) ».

- **KPI › Capacité** (`KpiCapacite.js`, chargée à la demande ; onglet visible par le propriétaire et les admins, `canCash`, car il montre les prix) : 4 chiffres (CA de l'année, machines, charge, CA encore possible), d'où vient le CA (au planning / pipe à signer / place libre), charge avec anneau et barre annuelle (cible, 100 %, toléré), mois par mois, machines par configuration, CA cumulé, leviers (+1 personne en janvier ou juillet, −5 / −10 % de temps), puis « Détail du calcul » : capacité restante à la cible, machines fabricables par mois, ressources, coût d'un jour d'arrêt, temps et charge par configuration, détail mensuel, machines reprises du planning. Règle de calcul sous chaque bloc ; « Régler » ouvre seulement les réglages du bloc.
- **Auto / Fixé** : machines = PJ dont la production (arrivée → fin de production) tombe dans l'année, configuration turbine de la fiche (`pjCfg`), prix = jalons Finance du PJ (sinon du projet, partagés entre ses machines) ; heures et prix auto par configuration = moyennes du planning et de Finance ; effectif de janvier = capacité hebdomadaire du planificateur ÷ durée hebdomadaire ; semaines = jours ouvrés hors fermetures ÷ 5. Une machine peut être décomptée (« Compté : Non »). Le pipe à signer, la cible, les surfaces, etc. sont fixés.
- Calculs purs dans `src/capacite.js` (testés : `capacite.test.js`) ; réglages par année dans `planning/capacite` (`years[AAAA]`, crochet `useCapacite`, règle Firestore propriétaire / admins) ; dans la galerie (`?demo&page=kpi-capacite`), mémoire seulement.
- **2 × 20 kW** : un ORC 40 kW porte deux turbines de la ligne 20 kW ; le libellé de `TURB_CFGS` « 2 × 40 kW » devient « 2 × 20 kW » (l'identifiant `2x40` reste, déjà enregistré dans les fiches projet).
- Fichiers : src/capacite.js, src/capacite.test.js, src/components/KpiCapacite.js (nouveaux), src/components/ManagerPanel.js, src/useAppData.js, src/appDocs.js, firestore.rules, src/turbineNeeds.js, src/demo/demoPages.js.

## V671 — Passeport ORC : configuration turbine réglée sur place ; retour au passeport

Demandé : « quand je clique sur roue, ça m'ouvre la page Turbines mais je n'ai pas de moyen de revenir en arrière rapidement ; je veux valider la roue MT EDP sur 07 mais ça m'ouvre la page Turbines, pareil sur configuration machine » et « si je mets à jour la configuration machine, il faut le mettre dans la fiche de lancement de FAB pour les projets déjà lancés ».

- **Sur place** : dans le passeport (rubrique Turbine et fiche de contrôle de la configuration) et dans Configurations du Parc Machines, roue, injecteur et bouchages ouvrent le même choix que les autres éléments (références de Production turbines, bouchages 0 à 12). Le choix « Nécessaire » écrit le **prévu de Turbines** (`turbRoue`, `turbInj`, `turbInjB` de la fiche projet, même champ que Turbines › Besoins, `saveTurbPrevu`) ; « Pas le bon composant » / « Modification faite » relèvent l'installé comme pour les autres éléments. Ce que Turbines a monté reste prioritaire à la lecture (`turbCfgOf`). Assouplit la règle V667 à la demande de Gabriel.
- **Fiche de lancement de fab** : si la fiche du PJ existe déjà (projet lancé), la valeur y est recopiée (`inj.roue`, `inj.injecteur`, `inj.plugs`) ; les autres éléments de la fiche s'y écrivaient déjà (V643). « Annuler » remet le prévu, la fiche et le passeport (`needWrites` → `M` / `M0`, `saveNeedWrites`).
- **Retour** : la ligne Turbine du passeport ouvre toujours Turbines, avec un bouton « Retour au passeport PJ… » en bas de l'écran (`src/navBack.js` : `setNavBack`, `useNavBack`, `reopenPass` / `takePassPj` ; MachinesHub rouvre le passeport de la machine).
- Maquette de l'accueil Passeport ORC proposée (`maquettes-design/v671-passeport-accueil.html`), en attente du « go ».
- Fichiers : src/navBack.js (nouveau), src/turbCfg.js, src/passportConfigs.js, src/passportConfigs.test.js, src/components/PassportBook.js, src/components/PassportConfigs.js, src/components/MachinePassport.js, src/App.js.

## V672 — Passeport ORC : étapes clôturées, fiche de lancement de fab validée, RAI (désignation / S/N, photos rangées)

Demandé : « pouvoir dire que les étapes sont clôturées mais revenir mettre des données à jour », « un sous-domaine tout OK reste rouge », « pas d'équipe désignée ni de ressource », « chaque pop-up : fermer ou valider, validé = vert », « pas d'animation sur OK / NOK », « le Comment n'est pas clair : une case révision et le lien réseau à côté », « plus d'animation quand je mets une nouvelle info », « lier le S/N aux photos pour les pré-positionner, et une recherche par nom de composant », « bien différencier le nom du composant et son S/N dans la RAI, pouvoir en ajouter ou en supprimer ». Signalé : « Loading chunk 751 failed » à l'import d'une RAI.

- **Clôture d'étape** : `pass[PJ].closed[étape] = { by, at }` (`closeStep` dans PassportBook, « Clôturer l'étape » / « Rouvrir l'étape », message avec « Annuler ») ; une étape clôturée compte comme faite (`stOf`) et ses achats ne vont plus dans « À traiter », mais reste modifiable.
- **Fiche de lancement de fab** (LaunchBoard) : chaque fenêtre a Fermer / Valider (`L.valid[k] = { by, at }`, tampon « VALIDÉ », liseré vert, « Retirer la validation ») ; une condition passe au vert si sa rubrique est validée (« Pièces pour démarrer » aussi si l'étape Appro est clôturée) ; « Points d'arrêt qualité » vert quand tous les contrôles QUALITY sont OK ; « Équipe et ressources désignées » (noms proposés d'après les autres fiches, champ Ressources `txt.res`) ; « Comment ? » = grille Document / Révision / Lien réseau, « Copier le lien » pour un chemin réseau.
- **Animations** : OK / NOK (pop, secousse), vert qui apparaît, valeur enregistrée (`savedAt` dans validateFx.js : impulsion + « ✓ »), valeur changée (`useFxOnChange`) ; rien si « réduire les animations ».
- **RAI, identification** : champ « Désignation (marque, modèle) » (`rows[id].nm`) séparé du S/N ; l'import Excel sépare « CRN15 // SN: A-1 » (`splitNameSn`) ; « Retirer » un composant (`R.compOff`) et carte « Ajouter un composant » par groupe (`R.compAdd`, `newCompId`), lus par `raiSections(gamme, R)` (verdict, PDF, passeport).
- **RAI, photos importées** : rangées à l'ajout d'après le S/N ou le composant cités dans le nom du fichier ; bouton « Ranger par S/N des plaques » (code-barres, sinon OCR local tesseract, `readSnFromFile` dans prodOrcSerial.js) qui range chez le composant portant ce S/N (`placeBySn`, src/photoPlace.js) ; emplacement choisi en tapant le nom du composant (`PlaceIn`, `searchPoints`).
- **Chunk disparu** : l'import vérifie le module d'envoi des photos avant d'écrire (`api.photoReady`) ; si le site a été déployé pendant que la page était ouverte, il demande de recharger au lieu d'une erreur par photo.
- Maquette de l'accueil Passeport ORC animée : `maquettes-design/v672-passeport-accueil.html`, en attente du « go ».
- Fichiers : src/photoPlace.js (nouveau), src/photoPlace.test.js (nouveau), src/rai.js, src/raiImport.js, src/raiImport.test.js, src/prodOrcSerial.js, src/useAppData.js, src/validateFx.js, src/styles.css, src/components/RaiView.js, src/components/LaunchBoard.js, src/components/PassportBook.js, src/components/PassportFull.js.

## V673 — Passeport ORC : page d'accueil

Demandé (V671) : « quand on arrive sur Passeport ORC, propose-moi plutôt une page d'accueil », puis « pas assez jolie, ça manque d'animation de design, fais-toi plaisir » ; maquette `maquettes-design/v672-passeport-accueil.html` validée (« Go, code l'accueil »).

- **Sous-page Accueil** (première de Passeport ORC, ouverte à chaque arrivée sauf retour de Turbines) : `src/components/PassportHome.js`, calculs `src/passportHome.js` (`homeModel`, testé dans `passportHome.test.js`).
- **Bandeau** : recherche PJ / nom / S/N (Ctrl K, exemples qui s'écrivent, Entrée = premier résultat), départs les plus proches en pastilles, jusqu'à 3 machines à la une (au banc d'abord) avec l'image de la gamme qui flotte et trois étiquettes (phase, configuration ou RAI, départ).
- **Chiffres** : machines en cours, éléments de configuration à modifier (clic = Configurations du Parc Machines), étapes clôturées (`pass[PJ].closed`), fiches de lancement de fab lancées (`launchState`) ; chiffres qui se comptent, anneaux qui entrent en tournant.
- **À traiter** (filtrable) : élément « À modifier » (`configRows`), RAI pas acceptée à moins de 30 jours du départ, achat en retard (sauf étape Appro clôturée), fiche de lancement de fab pas lancée à moins de 14 jours de l'arrivée ; règle écrite sous le bloc.
- **Ouverts récemment** : passeports ouverts sur ce poste (`localStorage` `enogia_pass_recent`, `pushRecentPass` dans PassportView), barre = étapes clôturées. **Conformité** : anneau conformes / à modifier / à définir. **Le parc, étape par étape** : avant production, fabrication, tests, départ, expédiées, avant l'ordo ; point rouge = à traiter.
- Animations : transform / opacity ; continues (image qui flotte, point « à jour », rail du parc, repère rouge) immobiles si « réduire les animations ». Mise en page par requêtes de conteneur (`container: ph`).
- Clé `localStorage` : `enogia_pass_recent` (12 derniers PJ ouverts).
- Fichiers : src/components/PassportHome.js (nouveau), src/passportHome.js (nouveau), src/passportHome.test.js (nouveau), src/components/MachinePassport.js, src/styles.css.

## V674 — Finance : fenêtre des jalons sans défilement horizontal

Demandé : « je ne veux plus de pop-up qui ont des défilements horizontaux ; mets le pop-up plus grand » (fenêtre « nov. 26 · facturation »).

- `Pop` des jalons (CashBoard) : largeur 1280 px (au lieu de 920), au plus la largeur de l'écran ; `JalonList` ne défile plus qu'en hauteur (70 dvh), le nom du projet et le libellé du jalon passent à la ligne, les en-têtes aussi.
- Règle ajoutée : une fenêtre ne défile jamais de côté.
- Fichiers : src/components/CashBoard.js, src/components/CashBoardTabs.js.

## V675 — Fenêtres sans défilement horizontal

Demandé : « passe en revue les autres pop-up du site » (règle V674 : une fenêtre ne défile jamais de côté).

- Checklists de debug et de tests (`DebugChecklist`, `TestFiche`) : plus de `minWidth: 1180`, tableau en `tableLayout: fixed` avec colonnes en pourcentages, textes à la ligne, `overflowX: hidden`.
- Achats, « Affecter une ligne de PO » : 1280 px. Cash in prévu (`CashInPlanned`) : 1280 px, jalon à la ligne. Liste de colisage : 1100 px. Ajouts au planning initial (`InitialAdd`) : 900 px.
- Turbines : `TurbinesHub` (éléments montés) 1100 px, `TurbMailDlg` 1200 px, `TurbSheetDlg` 1240 px ; Production turbines, fenêtre des vibrations 1400 px, en-têtes à la ligne.
- Kits de Jérémie et d'Achats régénérés (`npm run kit:jeremie`, `npm run kit:achats`).
- Fichiers : src/components/Achats.js, CashInPlanned.js, ColisageDialog.js, DebugChecklist.js, InitialAdd.js, ProdTurbines.js, TestFiche.js, TurbMailDlg.js, TurbSheetDlg.js, TurbinesHub.js.

## V676 — Passeport ORC : pompes cycle proposées, fiche de lancement de fab allégée

Demandé : « il y a toujours les équipes et ressources dans les fiches de lancement : à enlever » ; « quand je clique sur Valider, l'animation reste en fond après que le pop-up soit parti » ; « quand on clique sur les tuiles dans 06, ça ouvre la page de fiche de lancement mais pas la partie qui doit être mise à jour » ; « pour le choix des pompes cycle voici le document qui permet d'avoir toutes les possibilités (rajoute-les automatiquement dans les passeports en proposition) ».

- **Équipe et ressources retirées** de la fiche de lancement de fab : condition « Équipe et ressources désignées » (8 conditions au lieu de 9), grille de l'équipe, champ Ressources (bloc, fenêtre, feuille du passeport, export PDF). Le bloc devient « Pour qui ? » (client, logistique, risques). Les données déjà saisies (`L.team`, `L.txt.res`) restent en base, plus affichées.
- **Valider** : le tampon « VALIDÉ » se pose sur la rubrique qui passe au vert, après la fermeture de la fenêtre (il restait à l'emplacement du bouton).
- **Tuiles de l'étape 06** (passeport) : `setFabTab` ne faisait plus rien depuis la V520 ; la tuile ouvre maintenant la fenêtre de sa rubrique (`LaunchBoard open`, `OPEN_OF` : informations → Quand, description → Quoi, données de fabrication → Comment, turbine et composants → Avec quoi, qualité → Qualité, logistique → Pour qui). « Ouvrir la fiche » ouvre la fiche sans fenêtre.
- **Pompes cycle** : `src/pumpCycle.js` (`readPumpRows`, `gammeParts`, `pumpProposals`, testé) ; Réglages du passeport › « Pompes cycle proposées » (`PumpCycleSettings`) : le propriétaire choisit l'Excel BE003-DC004 (feuille Détail), aperçu, « Oui, proposer ces pompes » → `machines.pumpCycle` { list, src, at, by } (« Annuler » dans le message). Jamais les prix. Propositions selon la taille et LT / MT de la gamme, en tête des choix de la pompe cycle dans le passeport (configuration machine, composants), la fiche de lancement de fab et la bulle de Configurations, avec point de fonctionnement, bascule et référence.
- Le vrai récapitulatif n'est jamais dans le dépôt ; galerie : pompes fictives.
- Fichiers : src/pumpCycle.js (nouveau), src/pumpCycle.test.js (nouveau), src/components/PumpCycleSettings.js (nouveau), src/components/LaunchBoard.js, PassportBook.js, PassportFull.js, PassportConfigs.js, PassportSettings.js, MachinePassport.js, src/launchFab.js, src/useAppData.js, src/demo/demoPages.js.

## V677 — Passeport ORC : Design et configuration machine réunis, fiche de lancement de fab reliée

Demandé : « tout est vert dans le pop-up mais pas derrière » ; « proposer dans la configuration machine de la fiche de lancement les mêmes configurations que l'ORC du même projet (ex. PJ461) » ; « design et configuration machine se ressemblent : fusionne les deux ; reprends les infos de la configuration machine dans la fiche de lancement et, si la configuration est vide, on peut remplir dans la fiche » ; « dans configuration machine, je peux dire N/A » ; « dans les achats tout vient de la page Achats / Appro mais on peut le bypasser » ; « enlever la liste des composants installés de Fabrication » ; « la page Tests doit juste avoir les infos principales et revenir sur la checklist de debug et le PV de FAT ».

- **Étape 06** : une tuile dont la rubrique est validée dans la fiche (`L.valid`, correspondance `VAL_OF`) ou une fiche lancée compte complète (« validé · … ») ; la pastille de l'étape passe à « terminée » quand la fiche est lancée.
- **Design fusionné** : plus de page Design (sauf parc SAV) ; la page « Configuration machine » commence par un groupe Design (application, intégration, multi-ORC, P&ID, armoire supplémentaire, dimensions, poids ; les éléments déjà dans la configuration — électrique, CEM, V2V — n'y sont pas répétés). L'électrique y était déjà (famille Électrique). Pastille de la page = phase Design. Accueil du passeport : une page Configuration clôturée retire aussi la fiche de lancement de fab « à traiter ».
- **Fiche de lancement de fab ↔ configuration** : `cfgFallback(doc, pj, gamme, id, cid)` (passportConfigs.js) — champ vide de la fiche = configuration voulue, sinon référence de la gamme ; montré choisi avec « config. machine » (un clic l'enregistre dans la fiche). Les conditions « Configuration figée » et le bloc Quoi le comptent.
- **Même projet** : `sibLaunchOf(doc, pj)` — fiche de l'autre machine du même n° (PJ461-1 / PJ461-2) ; chaque choix montre « comme PJ461-2 » ; « Copier depuis … (même projet) » passe avant la dernière machine de la même gamme.
- **N/A** : proposé pour tout élément de la configuration machine (passeport, bulle de Configurations) ; compte comme conforme.
- **Achats contournables** : un composant « Achats » de la fiche peut être saisi à la main (« Saisir à la main », `comps[id]`), affiché « Saisi à la main ».
- **Fabrication** : plus de liste « Composants installés » ; compteur = roue, injecteur, bouchages.
- **Tests** : banc, période, checklist de debug, PV de FAT, version software ; boutons « Revenir sur la checklist de debug » et « Ouvrir le PV de FAT » (`openPop(v, pj, step)`, fiche de tests ouverte sur l'étape debug ou sign).
- Fichiers : src/passportConfigs.js, src/passportHome.js, src/App.js, src/components/PassportBook.js, PassportFull.js, LaunchBoard.js, PassportConfigs.js.

## V678 — Passeport ORC : fiche de lancement de fab en tuiles

Demandé (maquette `maquettes-design/v678f-lancement-tuiles.html`, « Oui, go ») : « la fiche de lancement, une todo list qu'on vérifie et qu'on coche » ; « la liste en fonction d'une catégorie pour dire ce qui sera installé sur la machine, un validé par ligne, pouvoir rajouter des lignes (composants ou éléments propres au projet comme le départ, la logistique, un élément supplémentaire) » ; « des tuiles pour voir tout d'un coup : électricité, mécanique, extra, logistique » ; « la caisse atelier : juste un état des lieux pour savoir ce qu'il manque » ; « laisse la possibilité de supprimer toutes les lignes, même celles déjà écrites ».

- **Onglets** de la fiche : « Lignes à valider » (nouveau, par défaut) et « Dossier et signatures » (l'ancienne page V520 : conditions, rubriques, signatures ; ouvert directement quand une tuile de l'étape 06 demande une rubrique).
- **Tuiles** (`src/components/LaunchTiles.js`, calculs `src/launchTiles.js` + test) : Électricité = familles elec, pow, ctl, soft ; Mécanique = turb, hyd, lub, cool, comp et toute catégorie ajoutée ; Extra = sup (armoire supplémentaire si EPC / armoire sup., lignes ajoutées) ; Logistique = dep (départ du planning, exigences du client, lignes ajoutées) ; Caisses atelier. Anneau qui se remplit (part rouge = lignes qui bloquent), filet du haut, pastilles « à valider / bloque / à revalider », coche et étincelles quand la tuile se complète (jamais au premier affichage), chiffre « N / M validées » qui se compte ; tout est immobile si « réduire les animations ».
- **Lignes** : ce qui sera installé = `machineState` (mVals de PassportBook, mêmes valeurs que la page Configuration machine), source en clair (configuration machine, fiche de lancement de fab, Turbines, Achats), état de la pièce (Achats / Appro par scope : livré, attendu le …, à commander ; `achatScopes` porte maintenant `due` = dernière livraison attendue). Une ligne **bloque** si elle est à définir, si le monté diffère du nécessaire, ou si la pièce arrive après le début de la production (`debutProd`). « Valider » enregistre la valeur validée ; si elle change ensuite, la ligne passe « à revalider » et montre l'ancienne valeur. « Tout valider » par tuile (avec « Annuler »).
- **Ajouter / retirer** : « ＋ Ajouter une ligne » (famille au choix, idées : Emballage, Conteneur, Grue au déchargement, Documents de transport, Assurance ; Armoire supplémentaire, Skid de pompage, Échangeur supplémentaire, Kit de pièces de rechange ; Bride d'épreuve, Manomètre étalonné…). Toute ligne se retire (✕) avec « Annuler » ; une ligne de la configuration machine retirée ne change pas la configuration.
- **Caisses atelier** (`src/launchCaisse.js`, lecture ponctuelle `src/useLaunchCaisse.js`) : caisse du PJ dans Production ORC › Caisses de l'ordo (`ordoCrates`, même calcul que la page) — lignes en caisse par sous-ensemble, ce qui manque au stock, appros longs non livrés (rouge s'ils arrivent après la date de la caisse, J-14 du skid), phrase de synthèse, « État des lieux vu » (bloqué si un appro long arrive trop tard ; « Revoir » si la caisse a changé). Lecture réservée au propriétaire et à « Accès à la page » de Production ORC (règle Firestore existante) : sans accès, la tuile le dit. « Ouvrir dans Production ORC » ouvre la sous-page Caisses (`openPage("prodatelier", "caisses")`, retour au passeport).
- **Lancer en production** : s'ouvre quand toutes les lignes et l'état des lieux sont validés ; tampon « LANCÉE » ; enregistré dans `launch[PJ].go = { by, at }` (« Annuler » dans le message). Les signatures du dossier ne changent pas.
- **Données** : `planning/machines.launch[PJ]` — `checks[id] = { v, by, at }`, `lines[id] = { f, l, v, note, by, at }`, `off[id] = true`, `go`. Pas de nouveau document Firestore.
- Galerie : Passeport ORC › PJ901 › Fiche de lancement de fab (caisses fictives de `src/prodorc/demoData.js`).
- Fichiers : `src/launchTiles.js`, `src/launchTiles.test.js`, `src/launchCaisse.js`, `src/useLaunchCaisse.js`, `src/components/LaunchTiles.js`, `src/components/LaunchBoard.js`, `src/components/PassportBook.js`, `src/passport.js`, `src/App.js`, `src/styles.css`.

## V679 — Turbines : projets SAV

Demandé : « Dans la partie Turbine, on peut prendre aussi des projets venant du SAV comme SAV468 qui est la suite du PJ468 ».

- **Demande de turbines SAV** : le champ devient « PJ ou projet SAV » ; la liste propose les PJ du planning et les projets SAV (machines expédiées, parc, tickets et interventions SAV : `savProjects`). « SAV468 » se lit comme PJ468 (`pjOfSav`) : ORC du PJ, tickets et interventions liés ; n° SAV prérempli « SAV468 » ; phrase « SAV468 est la suite du PJ468 ».
- **Production › Affaire / client** : les demandes SAV ouvertes (« SAV468 - SAV PJ468 ») sont proposées ; une turbine dont l'affaire commence par le n° d'une demande SAV ouverte lui revient dans les besoins (`buildNeeds`).
- Données inchangées : la demande garde `pj` = PJ468 et `label` = SAV468.
- Fichiers : `src/turbineNeeds.js` (+ test), `src/components/TurbinesHub.js`.

## V680 — Turbines : coches du besoin SAV

Demandé : « lors des ajouts de turbines par le SAV dans les besoins, rajouter des coches pour dire de quoi on a besoin (turbines, roue, injecteur) ».

- **Demande de turbines SAV** : ligne « Besoin de » avec trois coches (Turbines, Roue, Injecteur ; au moins une). Le nombre devient « Nombre de roues », « Nombre d'injecteurs » ou « Nombre de jeux roue + injecteur » sans turbine ; les champs Roue / Injecteur / Bouchages n'apparaissent que si la pièce est cochée (valeurs vidées sinon).
- **Besoins** : une pièce non demandée s'affiche « Pas demandé » ; pas de « turbines à attribuer » ni d'estimation de turbine si les turbines ne sont pas cochées ; manques roue / injecteur, « N / M pièces posées », barre d'avancement, « prêt » et « fait » ne comptent que les pièces demandées ; une turbine, une roue ou un injecteur non demandé est refusé (`assignOps`, `allocOps`) et le remplissage automatique les saute ; libellé « 2 roues · 100 kW » (`partsCfg`).
- **Données** : `planning/prodTurbines.besoins[id].parts = { turb, roue, inj }` ; absent = tout demandé (`savParts`).
- Fichiers : `src/turbineNeeds.js` (+ test), `src/components/TurbinesHub.js`.

## V681 — Passeport ORC : tuiles dans l'étape

Signalé : « je ne vois pas » les nouveautés de la V678. Les tuiles n'apparaissaient qu'après « Ouvrir la fiche de lancement de fab ↗ » ; l'étape du passeport montrait encore les anciennes cartes de rubriques, qui ouvrent l'onglet « Dossier et signatures ».

- L'étape « Fiche de lancement de fab » du passeport affiche directement `LaunchTiles` (tuiles, lignes, ajout / retrait, caisses, « Lancer en production ») ; les cartes de rubriques passent sous un titre « Dossier et signatures ».
- Ouverture des caisses de Production ORC partagée (`onOrcCaisses`) entre l'étape et la fiche.
- Fichiers : `src/components/PassportBook.js`.

## V682 — Passeport ORC : panneau de gauche réductible

Demandé : « je veux pouvoir réduire les titres du panel à gauche ».

- Bouton « Réduire » en tête du panneau de gauche de chaque étape du passeport (`pb-amini`) : le panneau devient une ligne au-dessus du contenu (pictogramme, titre en 20 px, état « en cours / terminée / Clôturée », « Déplier ») et le contenu prend toute la largeur. Le numéro, la phrase, « Clôturer l'étape », l'avancement et les liens sont masqués tant que le panneau est réduit.
- Choix gardé pour toutes les étapes et sur le poste : `localStorage` `enogia_pb_aside_mini`.
- Fichiers : `src/components/PassportBook.js`, `src/styles.css`.

## V683 — Planificateur : les noms des tâches se changent
- Ce qui change : les étapes de base (Arrivée, Production, Tests, Packing, Départ) se renomment comme les tâches ajoutées, d'un clic sur leur nom dans la liste du Gantt ; vide = nom d'origine. Le nom suit dans les barres, les couloirs, le panneau d'informations et la liste des changements (« renommée »).
- Données : `steps[k].name` dans le brouillon `planning/plan` (absent = nom d'origine). Aucune clé `localStorage`.
- Fichiers : `src/planner/engine.js` (`stepLabel`, diff), `src/planner/engine.test.js`, `src/planner/PlannerGantt.js`, `src/planner/PlannerLanes.js`.

## V684 — Passeport ORC : la RAI en tuiles
- Ce qui change (maquette `maquettes-design/v683-rai-tuiles.html` validée) : la colonne des pièces de la RAI est remplacée par un en-tête (contrôles faits, verdict, signatures, « Aller aux signatures » ou tampon « Acceptée ») et six tuiles au style de la fiche de lancement de fab (anneau, coche, étincelles quand une tuile se complète) : Identification des composants, Documentation, Dossier qualité, Inspection visuelle, Plan d'action, Signatures. Le détail de la tuile ouverte reprend les cartes existantes (photos, S/N, NOK, relances), avec les groupes en pastilles et « Tout « OK » » (avec « Annuler »). Photos du projet et Informations de la machine passent en boutons.
- Données : inchangées (`planning/machines.rai[PJ]`). Aucune clé `localStorage`.
- Fichiers : `src/raiTiles.js` (+ test), `src/components/RaiView.js`, `src/styles.css`, `src/demo/demoPages.js`.

## V685 — Passeport ORC : la RAI directement dans son étape
- Ce qui change : l'étape RAI du passeport affiche la RAI en tuiles sur place (`RaiView inline`), comme la fiche de lancement de fab (V681) ; plus de bouton « Ouvrir le RAI » ni de fenêtre par-dessus. Les boutons « RAI » de l'accueil du passeport et des choses à traiter mènent à l'étape. La fenêtre de la RAI reste utilisée ailleurs (Liste, Tests : `RaiPop`).
- Données : inchangées. Aucune clé `localStorage`.
- Fichiers : `src/components/PassportBook.js`, `src/components/RaiView.js`, `src/styles.css`.

## V686 — Menu : les sous-pages de la page ouverte se replient
- Ce qui change : dans le menu de gauche, la flèche à droite d'une page ouverte devient un bouton « Replier / Déplier les pages de … » ; jusqu'ici les sous-pages de la page ouverte restaient toujours dépliées. Les autres pages gardent leur flèche « Déplier ».
- Clé `localStorage` : `enogia_nav_subs_closed` (pages dont les sous-pages sont repliées quand la page est ouverte).
- Fichiers : `src/App.js`.

## V687 — Planificateur : les tâches se comptent à la demi-journée
- Ce qui change : durées et décalages de liens par 0,5 j (`halfDur`, affichage `fmtDur` « 1,5 j ») ; case « Commence l'après-midi » (saisie rapide du Gantt, fenêtre d'une tâche des Couloirs) qui pose une date imposée + `pm` ; une tâche qui suit une fin à midi commence l'après-midi (« ap.-m. » dans la colonne Début). Le moteur calcule en demi-journées (`s2` / `f2` = 2 × jour ouvré, + 1 l'après-midi) ; `s` / `f` restent des jours ; `n.pm` (commence l'après-midi), `n.am` (finit à midi). Barres coupées au milieu du jour, trait de midi en vue Jour, charge atelier : moitié de la charge du jour pour une demi-journée ; la publication garde `pm` / `am` dans `row.steps`. Le lissage reste au jour.
- Clés `localStorage` : aucune.
- Fichiers : `src/planner/engine.js`, `src/planner/engine.test.js`, `src/planner/PlannerGantt.js`, `src/planner/PlannerLanes.js`, `src/planner/PlannerInspector.js`, `src/planner/Planner.js`.

## V688 — Passeport ORC : l'avancement des achats dans l'étape Appro / Achats
- Ce qui change : maquette `v687-achats-passeport.html` (« Les trois réunis », « Go achats »). L'étape « Appro / Achats » du passeport (`ApproBoard`) montre le % de lignes livrées, une barre empilée livré / en attente de livraison / commandé / à commander (hachuré), les retards et la dernière livraison prévue ; les gros composants = éléments achetés de la configuration machine (`el.achat`, `el.scope`) — leurs lignes sont celles de leur famille qui portent leur nom ou leur valeur prévue, sinon toute la famille (« famille … ») ; un clic sur une tuile montre ses lignes ; une barre par famille d'Achats (scope) ; les commandes (PO) repliées. Calculs : `src/approBoard.js` (`approLines`, `approBoard`, testé). Lecture seule.
- Clés `localStorage` : aucune.
- Fichiers : `src/approBoard.js`, `src/approBoard.test.js`, `src/components/ApproBoard.js`, `src/components/PassportBook.js`, `src/styles.css`.

## V689 — Planificateur : les Couloirs à la demi-journée
- Ce qui change : dans la vue Couloirs, les barres commencent au milieu du jour (`n.pm`) et s'arrêtent à midi (`n.am`), comme le Gantt depuis la V687 ; glisser une barre la déplace par demi-journée (`halfTarget` : date imposée + `pm`, un jour non ouvré donne le matin du jour ouvré suivant) ; tirer son bord droit change la durée par 0,5 j (`halfDurTo`).
- Clés `localStorage` : aucune.
- Fichiers : `src/planner/PlannerLanes.js`.

## V690 — Achats / Appro : la synchronisation Odoo ne bute plus sur la limite d'index de Firestore
- Ce qui change : erreur de la synchro Odoo du 04/12/2026 13:28 « 3 INVALID_ARGUMENT: too many index entries for entity /planning/achats ». Firestore limite un document à 40 000 entrées d'index ; `planning/achats` (un seul document) indexe chaque champ de chaque PO, ligne, article. Nouveau `firestore.indexes.json` (déclaré dans `firebase.json`) : exemptions d'index sur la collection `planning` pour les cartes `po`, `lignes`, `composants`, `projets`, `fournisseurs` (le site ne fait aucune requête sur ces champs, il lit le document entier). La fonction de synchro traduit cette erreur en message clair.
- **À faire par Gabriel** : `firebase deploy --only firestore:indexes` (ou, dans la console Firebase › Firestore › Index › Champ unique › Exemptions : collection `planning`, champs `po`, `lignes`, `composants`, `projets`, `fournisseurs`, toutes les indexations désactivées), attendre la fin de la construction, puis « Synchroniser maintenant ». Le message clair demande en plus `firebase deploy --only functions`.
- Clés `localStorage` : aucune.
- Fichiers : `firestore.indexes.json`, `firebase.json`, `functions/index.js`.

## V691 — Sécurité et lisibilité : le lot P1 de l'audit (maquettes-design/audit-v690.md)
- Ce qui change :
  - **S1 + S2** : SheetJS passe de 0.18.5 (cdnjs, failles CVE-2023-30533 et ReDoS à la lecture d'un fichier piégé) à **0.20.3** ; ExcelJS 4.4.0, Leaflet 1.9.4, three.js r128 (+ OrbitControls) sont recopiés dans `public/vendor/` depuis les paquets officiels (npm, cdn.sheetjs.com) et chargés de la même origine ; plus de repli sur cdnjs pour pptxgenjs. Seul le script de connexion Google reste extérieur. `public/cashin.html` (CASHIN_PAGE_VERSION 691) et `public/orc-atelier.html` (et `scripts/orc-atelier-build.js`) pointent sur `vendor/`.
  - **S4** : une photo porte l'adresse de son auteur (`email`, champ et métadonnée Storage). `storage.rules` : suppression par l'auteur, le propriétaire ou un admin (`managerEmails`, lu dans Firestore) ; `firestore.rules` (`photosOk`) : hors admins et « Modifier » sur Projets, un seul PJ par écriture (`lastPj`), on ajoute librement, on ne retire que sa propre photo. Les photos d'avant la V691 (sans adresse) ne se suppriment plus que par un admin. Le bouton « Supprimer » suit la même règle.
  - **Contraste en sombre** : semaine / jour courants du Gantt production et du Calendrier (`T.redFill`), montants de KPI › Capacité (`inkOn`), Onboarding RH (pastille « M », libellés des Réglages lus au rendu).
  - **Téléphone** : KPI › Capacité (tableau du coût d'arrêt), Turbines › Production › Stock (injecteurs), Achats › Projets (liste des fiches au-dessus de la fiche, date d'arrivée, boutons, sélecteur d'affichage qui était coupé), maquette du menu en verre.
- **À faire par Gabriel** : `firebase deploy --only firestore:rules,storage` (Firebase demande d'accorder à Storage la lecture de Firestore : accepter). Kits Production turbines, Achats et Onboarding RH régénérés.
- Clés `localStorage` : aucune.
- Fichiers : `public/vendor/*`, `public/cashin.html`, `public/orc-atelier.html`, `scripts/orc-atelier-build.js`, `src/components/SharedUI.js`, `src/exportExcel.js`, `src/leafletLoad.js`, `src/reports/pptxLoad.js`, `src/components/CdpReport.js`, `src/cashinData.js`, `src/useAppData.js`, `src/components/PhotosView.js`, `storage.rules`, `firestore.rules`, `src/components/GanttOps.js`, `src/components/CalendarMachines.js`, `src/components/KpiCapacite.js`, `src/components/OnboardingRh.js`, `src/components/ProdTurbines.js`, `src/components/Achats.js`, `src/demo/MenuVerre.js`.

## V692 — Lot P2 de l'audit (maquettes-design/audit-v690.md)
- Ce qui change :
  - **S3** : plus de code PIN (`PIN` et `PinGate` retirés de `SharedUI.js`) ; la suppression d'une cause de retard ou d'une réponse se confirme sur place (« Supprimer … ? Confirmer / Annuler »), réservée au super admin comme avant ; textes de la liste « Accès Manager » mis à jour.
  - **S7** : `npm audit fix` dans `functions/` (websocket-driver, critique) : 0 alerte ; 21 tests des fonctions passent.
  - **R2** : la page Demandes suit l'accès Commentaires (écrit dans Personnes et accès). La Carte des PJ est un cadran de l'accueil, pas une page.
  - **L1** : connexion — au repos, « 20 °C », « 1,0 bar », Source chaude et Énergie électrique en gris ; le rouge arrive avec le cycle (source chaude, puis pression, puis énergie).
  - **L2** : sur téléphone (≤ 600 px), le schéma garde ses formes et la puissance ; étiquettes (~8 px) et cadres vides retirés (`.lc-svg`, styles.css).
  - **C1** : Passeport — l'étape Appro / Achats est « commande en retard » (repère rouge) tant qu'une commande est en retard, sauf si elle est clôturée à la main.
  - **C4** : glisser à la demi-journée des Couloirs (V689) essayé dans la galerie : la barre avance d'une demi-journée, même durée. Ce faisant, deux erreurs de charge corrigées : la barre de charge du planificateur (`bucketsOf`, PlannerLoad.js) comptait une demi-journée comme une journée entière (V687), et `atelierPhases` comptait une demi-journée de trop pour une tâche avec réserve qui commence l'après-midi (`workEnd2`). Deux tests.
- Restent à décider (Gabriel) : S6 (lecture des achats), R1 (un seul système d'accès), C3 (Nouveautés depuis la V572), D1 (mesure du paquet de départ), S9 (tests des règles avec l'émulateur), S10 (console).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/SharedUI.js`, `src/App.js`, `src/components/ProjectModal.js`, `src/components/ManagerPanel.js`, `src/roles.js`, `functions/package-lock.json`, `src/access.js`, `src/components/LoginCycle.js`, `src/styles.css`, `src/components/PassportBook.js`, `src/planner/PlannerLoad.js`, `src/planner/engine.js`, `src/planner/engine.test.js`.

## V693 — Nouveautés : les notes de version reprennent
- Ce qui change : audit C3 — `src/releaseNotes.js` n'avait plus d'entrée depuis la V572 : le script de version cherchait une fin de ligne Unix et le fichier est en fins de ligne Windows (ajout silencieusement raté). 120 entrées V573 → V692 reprises du catalogue des versions (`releaseCatalog.js`), date = date du commit ; textes des V683 → V692 repris des notes rédigées pour l'utilisateur. Les entrées « Revue de code », « Onboarding RH » et « Finance » sont réservées au super admin (`admin: true`). Le script ajoute de nouveau une entrée à chaque version (identifiant `AAAA-MM-vNNN`). Ceux qui ont raté plusieurs versions ne voient que les 3 plus récentes à la connexion ; Gabriel peut masquer ou réécrire une entrée dans Réglages › Nouveautés.
- Clés `localStorage` : aucune.
- Fichiers : `src/releaseNotes.js`.

## V694 — Passeport ORC : désignations de la RAI reprises, configuration machine « prévu / monté »
- Ce qui change : demandé par Gabriel (« la référence du composant doit être automatiquement indiquée dans la RAI » ; « du mal à comprendre quand c'est une réf et quand c'est installé » ; « les lignes extra (armoire supplémentaire) à mettre à droite et à enlever si pas sur l'ORC » ; « relecture réf / installé des turbines, roues et injecteurs »).
  - RAI : la désignation d'un composant relié à un élément (`x.el`, ou `x.nameEl` pour le 2e d'un composant doublé) est reprise par `raiNamesOf` (src/passportConfigs.js) : monté (relevé, Turbines, SAV), sinon prévu (configuration voulue, fiche de lancement de fab, référence de la gamme), sinon article commandé dans Achats ; la turbine = « roue … · injecteur … ». Affichée tant que `row.nm` est vide, avec « repris : … » ; aussi dans l'impression (`raiHtml({ names })`). Le passeport passe `live` (Turbines, SAV, Achats) à `RaiView`.
  - Configuration machine : vocabulaire Référence (de la gamme) / Prévu (ce qui doit être monté sur la machine, ex-« Nécessaire » / « Réf. ») / Monté (ex-« Installé »). Bulle du tableau Configurations : trois marches en tête ; tuiles du passeport : « Prévu » et « Monté », « = réf. » / « ≠ réf. ».
  - Roue, injecteur, bouchages : `machineState(..., { track })` porte `wait` (prévu, pas encore monté par la page Turbines) : case en pointillé dans le tableau, « pas encore » dans la tuile. Passeport › Fabrication et turbine : prévu et monté séparés (`turbPlanMount`, `turbPmText` dans src/turbCfg.js), avertissement si le monté diffère du prévu.
  - Armoire supplémentaire : ses colonnes forment la catégorie « Armoire supplémentaire » (`SUP_FAM`), toujours en dernier ; masquées dans Configurations quand aucune machine affichée n'en a ; dans la fiche de lancement de fab, elles passent dans la tuile Extra. `hasArmoireSup` : « Non » écrit dans la fiche l'emporte sur le projet EPC. Réglages du passeport : ces éléments restent rangés dans leur catégorie.
  - Maquettes pour les retards de la fiche projet : `maquettes-design/v694-retards-fiche-projet.html` (A pont du départ, B fil du retard, C pourquoi en retard), en attente du choix de Gabriel.
- Clés `localStorage` : aucune.
- Fichiers : `src/passportConfigs.js`, `src/turbCfg.js`, `src/launchFab.js`, `src/launchTiles.js`, `src/rai.js`, `src/components/RaiView.js`, `src/components/PassportBook.js`, `src/components/PassportConfigs.js`, `src/components/PassportSettings.js`, tests `passportConfigs.test.js`, `turbCfg.test.js`.

## V695 — Fiche projet : le fil du retard ; Passeport ORC : composants ajoutés ou retirés par machine
- Ce qui change : demandé par Gabriel (« L'option B mais avec le cadran déclarer un retard du C » ; « avoir la possibilité de rajouter des composants dans la configuration machine (ou en supprimer si besoin). Les éléments rajoutés seront dans le parc machine mais grisés si pas sélectionnés pour les autres projets »).
  - Retards (fiche projet › Suivi) : `src/components/DelayTrack.js` remplace l'ancien formulaire et le camembert. En tête : Décalage (départ actuel − départ initial), Expliqués (jours déclarés), À expliquer (jamais négatif) et « Expliquer les N j ». Frise : départ initial, départ actuel, déclarations (épingles), part non expliquée hachurée. Journal : déclarations (Supprimer, confirmé) et déplacements du départ relevés aux imports (`changeLog`). À droite : causes groupées externe / interne, ou la déclaration en 3 étapes (cause, jours avec « les N j restants », note + autres machines du projet, aperçu). Calculs dans `src/delayModel.js` (testé).
  - Configuration machine : `pass[PJ].add = { [id]: { l, f } }` (ids `x_…`, `addedId`) et `pass[PJ].off = { [id]: true }` ; `addElement` / `setOff` / `addedOf` (src/passportConfigs.js). Un élément ajouté devient une colonne à la fin de sa catégorie (Composants par défaut) ; case « — » grisée sur les machines qui ne l'ont pas (clic = l'ajouter), « retiré » sur une machine où il est retiré (clic = le remettre), avec « Annuler ». Passeport : « ＋ Ajouter un composant » (nom libre ou déjà ajouté ailleurs, catégorie), « Retirer » sur chaque tuile, « Retirés de cette machine : … · remettre » ; machines liées reçoivent le même choix.
  - Galerie : retards fictifs pour PJ901 (départ initial 42 j plus tôt).
- Clés `localStorage` : aucune.
- Fichiers : `src/delayModel.js`, `src/delayModel.test.js`, `src/components/DelayTrack.js`, `src/components/ManagerFiche.js`, `src/passportConfigs.js`, `src/passportConfigs.test.js`, `src/components/PassportConfigs.js`, `src/components/PassportBook.js`, `src/demo/demoPages.js`.

## V696 — Sécurité et vitesse : tests des règles Firestore, paquet de départ allégé
- Ce qui change : audit V690, points S9 et D1 (choisis par Gabriel : « S9 puis D1 »).
  - **S9** : `rules-test/firestore.rules.test.js` (node:test + `@firebase/rules-unit-testing` 3, ajouté en devDependency) — 17 tests sur `firestore.rules` : connexion @enogia.com vérifiée, lecture / écriture du planning, admins (`managerEmails`, aussi en bêta), réglages du propriétaire, autres collections refusées, Cash in et Capacité, retours, Production ORC (`access`, `correcteurs`), documents partagés (ni vidés ni supprimés), accueil personnel, RAI (un PJ par écriture, pas la configuration), signatures, photos, CoTech, connexion Odoo des Achats, accès par page activés. Lancement : `npm run test:rules` (`firebase emulators:exec --only firestore --project demo-cockpit`, projet fictif : jamais la vraie base). **Java 11+ requis** (Temurin 21 installé le 04/12/2026). Lancé par `scripts/test-rules.js` : sous Windows, donne à Java un dossier simple pour ses canaux internes (`-Djdk.net.unixdomain.tmpdir=C:/Users/Public/jtmp`, sinon l'émulateur s'arrête) et ajoute Temurin au PATH s'il manque. Résultat : 17 / 17 ; contrôle à rebours : une règle relâchée exprès (suppression d'un document partagé par tout compte) fait échouer le test correspondant.
  - **D1** : mesuré avec les cartes de source (build à part, `GENERATE_SOURCEMAP=true`, rien de publié) : `main.js` 1,29 Mo (392 ko gzip) dont 780 ko de code du site, 342 ko Firebase, 137 ko React. `RoleHome` (cadrans de l'accueil, ~120 ko avec cashWeekly, cashinModel, PjWorldMap, transports, loadWeeks, planner/engine…) se charge à la demande depuis `HomeView` (`lazyPage` + `Suspense` local : l'en-tête de l'accueil s'affiche tout de suite) ; `HOME_DEFAULTS` passe dans `src/homeDefaults.js` (lu par HomeView et HomeRoles, réexporté par RoleHome) ; la Liste (`TableView`, avec exportExcel) est une `lazyPage` dans App. Résultat : `main.js` 0,99 Mo (306 ko gzip), code du site 481 ko, 30 fichiers en moins dans le paquet de départ.
- Clés `localStorage` : aucune.
- Fichiers : `rules-test/firestore.rules.test.js`, `scripts/test-rules.js`, `.gitignore`, `package.json`, `package-lock.json`, `src/homeDefaults.js`, `src/components/RoleHome.js`, `src/components/HomeView.js`, `src/components/HomeRoles.js`, `src/App.js`.

## V697 — SAV / MES : retours de l'équipe
- Ce qui change (retours du SAV transmis par Gabriel) :
  - **Planning** : il s'arrête au 31/12 de l'année suivante (`planDays`) ; ligne **« Non attribué »** (`unassigned` : interventions datées sans technicien, à glisser sur une personne) ; **Formation** comme type d'absence (`DISPO_KINDS.formation`, hachure verte, cycle du clic : non dispo → congés → formation → disponible).
  - **Ressource déjà prise** : l'affectation passe après « Affecter quand même » (`askConfirm`), à l'enregistrement comme au glisser.
  - **Tickets** : colonne « Mis à jour » (`ticketUpdated`, champ `upd` posé à chaque écriture, ambre au-delà de 30 j si ouvert) à la place de « Depuis » ; **date de clôture** modifiable à la dernière étape ; détails facultatifs ; **types réglables** par l'admin du SAV (`TicketTypesDialog`, `planning/sav.ticketTypes`, `setTicketTypes` / `validTypes`, retour aux types d'origine) ; une intervention changée de ticket quitte l'ancien (`staleTicketLinks` à l'enregistrement, `ticketInters` à l'affichage — cas du ticket 406).
  - **Interventions** : **feuillet d'intervention** (`src/savSheet.js` : 8 champs dans `i.fe`, page A4 imprimable échappée, « Exporter le feuillet (PDF) ») ; noms de l'équipe sans doublon de casse (`nameKey`, `dedupeNames`, `canonOf`, `normInters` — ex. Mrakic / MRAKIC) ; une intervention supprimée va dans `trash` (date, auteur) et se restaure (filtre « Supprimées », ligne en pointillés dans le ticket). INT-053 et INT-054 ont été supprimées avant cette version : pas récupérables depuis le site (seulement par une restauration Firestore à une date passée, console Google Cloud).
  - **Compétences** : le radar dessine l'auto-évaluation (`selfScore`, violet en tirets) ; légende « auto-évaluation ».
  - **Personnes et accès** : boutons aux classes communes (`e-btn`, `e-chip`, `e-hov`) : mêmes animations que le reste du site.
- Clés `localStorage` : aucune. Données : `planning/sav.ticketTypes`, `planning/sav.trash`, `inters[id].fe`, `tickets[id].upd`.
- Fichiers : `src/components/SavPage.js`, `src/savModel.js`, `src/savFlow.js`, `src/savSheet.js` (+ test), `src/savV697.test.js`, `src/savSkillsModel.js`, `src/components/SavSkillsPage.js`, `src/useAppData.js`, `src/components/PeopleRoles.js`, `src/components/AccessPage.js`.

## V698 — Accès : un seul système (audit R1)
- Ce qui change (audit V690, R1 ; Gabriel : accès par page déjà activés en production) :
  - **Règles Firestore** : plus d'interrupteur « on » (`accOn` retiré : le niveau du rôle de `planning/access` s'applique toujours), plus d'admins par liste (`isAdmin` / `managerEmails` retirés : ce qui était « admin » est le propriétaire, ou le niveau du rôle — Finance, Planning, Projets…), plus de listes « access » pour Production turbines, Achats et Production ORC (`prodTurbAccess` retiré). Production ORC (`prodAtelier`, collections `orc_*`) suit le niveau du rôle sur la nouvelle page `prodorc` ; les correcteurs de temps restent une liste de la page ; Onboarding RH garde sa liste (données personnelles). Le rôle SAV n'écrit plus sans niveau sur SAV. `managerEmails` n'est plus écrit par le site.
  - **Site** : `access.js` — page « Production ORC » (`prodorc`, défaut : Direction Lecture, Chef d'atelier Modifier), `myAccess` toujours appliqué ; App.js — plus de lecture de `managerEmails`, `pinOk` = propriétaire ou Admin sur Planning / Projets, Production ORC ouverte par `accAt("prodorc")` (Modifier pour écrire) ; Manager › Réglages › Version et usage : liste « Accès Manager » retirée ; Personnes et accès : plus de bouton Activer / Désactiver, bandeau « page nouvelle, niveaux pas encore enregistrés » + « Enregistrer les niveaux ».
  - Tests des règles : 18 (`npm run test:rules`), dont « anciennes listes ne comptent plus » et « Lecture ne suffit pas pour écrire ».
- **À faire par Gabriel, dans cet ordre** : 1) déployer le site ; 2) Personnes et accès › Accès par page : régler Production ORC (le rôle du responsable production et de ceux de l'ancienne liste « Accès à la page ») puis « Enregistrer les niveaux » ; 3) seulement ensuite `firebase deploy --only firestore:rules` (avant l'étape 2, seul le propriétaire entrerait dans Production ORC). En bêta : copier production → bêta (le document `beta_access` doit porter les niveaux).
- Reste : les pages de kit (Production turbines, Achats, Production ORC) montrent encore leur liste « Accès à la page » dans leurs Réglages ; elle ne donne plus de droits (à retirer à la prochaine intégration de chaque kit).
- Clés `localStorage` : aucune.
- Fichiers : `firestore.rules`, `rules-test/firestore.rules.test.js`, `src/access.js`, `src/access.test.js`, `src/App.js`, `src/components/AccessPage.js`, `src/components/ManagerPanel.js`, `src/components/ManagerFiche.js`, `src/demo/demoPages.js`.

## V699 — KPI Capacité : prix par machine ; Accès par page : sous-pages manquantes
- Ce qui change :
  - **Capacité** (demandé : « le prix des machines dans la sous-page Capacité est le prix par machine et non par contrat ») : `machinePrice` (capacite.js, testé) = somme des jalons de Finance qui reviennent au PJ par `cashGroupsFor` (jalons propres à la machine, sinon contrat ÷ nombre de machines liées), sans les jalons EPC ; remplace `pricesFromFinance` dans `KpiCapacite` (montant du contrat entier quand le contrat portait le n° d'une seule machine). Textes « Comment c'est calculé » mis à jour.
  - **Accès par page** (demandé : « il manque des fois les sous-pages ») : sous-pages ajoutées à `ACCESS_PAGES` — Production ORC (`ORC_SUBS` sans Réglages), Achats / Appro (7, sans Réglages), Projets › S/N et états (`projets.sn`, jusqu'ici lié au Passeport ORC), Finance (Tableau complet, Encaissements, Fiche du lundi). Le menu les filtre (`subOk`), une sous-page fermée renvoie à la première permise ; Finance : `cashSubOk`, prop `subOk` de `CashInTab`. Une sous-page non réglée suit sa page (aucun changement de droits tant qu'on ne la règle pas).
- Reste : la barre d'onglets interne de la page Achats (kit) montre encore toutes ses sous-pages ; à filtrer à la prochaine intégration du kit.
- Clés `localStorage` : aucune.
- Fichiers : `src/capacite.js`, `src/capacite.test.js`, `src/components/KpiCapacite.js`, `src/access.js`, `src/App.js`, `src/components/CashInTab.js`.

## V700 — Planificateur : « Atelier calme » (maquette piste A)
- Ce qui change (maquette `maquettes-design/v700-planificateur-capacite.html`, Gabriel : « Piste A ») :
  - **Barre unique** (`.pg-bar1 e-tb`) : Gantt / Couloirs / Liste, Jour / Semaine / Mois (boutons − + retirés : Ctrl + molette reste), Aujourd'hui, recherche, puis menu **« … »** (`Pop` 340 px) qui reprend Bancs d'essai, Affichage, Outils, Règles et l'aide (le nombre de conflits et chevauchements reste sur le bouton) ; « ＋ Nouveaux PJ » à droite.
  - **En-tête** : statut du brouillon = point (vert publié, ambre brouillon) + texte, qui ouvre les changements ; bouton « Voir les changements » et bandeau « N modifications du brouillon » retirés (redits).
  - **Gantt** : plus de trait par jour — un filet pâle par semaine en vue Jour (`LINE_SOFT`, `color-mix` de `T.line`), par période sinon ; lignes et en-têtes en filet pâle ; midi (V687) plus discret ; barres rayon 6.
  - **Fiche de la tâche** à droite : 340 px (ex-300), rayon 20.
  - **Charge atelier repliée** : une colonne par période (hauteur = charge / capacité, trait pointillé = 100 %, rouge en surcharge, ambre ≥ 90 %) au lieu des carrés.
- Clés `localStorage` : aucune.
- Fichiers : `src/planner/Planner.js`, `src/planner/PlannerGantt.js`, `src/planner/PlannerLoad.js`.

## V701 — KPI Capacité : un seul panneau Hypothèses, le détail replié
- Ce qui change (maquette `maquettes-design/v700-planificateur-capacite.html`, onglet Capacité ; Gabriel : « Oui, Capacité » ; demandé : « les pop-up sont trop petits et il y a trop d'info de base sur la page, on ne sait plus où noter l'info ») :
  - **En tête** : 4 chiffres — machines encore possibles (+ N de la plus grosse configuration et le CA correspondant), CA de l'année, charge de l'atelier, mois le plus chargé (rouge au-delà de la tolérance) ; puis le seul graphique **Mois par mois** (300 px).
  - **Panneau « Hypothèses »** (bouton en haut à droite, « · N fixées ») : à côté du graphique (en dessous sur écran étroit), en 4 étapes — 1 L'atelier (effectif, semaines, durée, cible, tolérance, appoint, embauche, gain), 2 Temps et prix par configuration, 3 Machines de l'année (pipe à signer, machines comptées : `PjTable compact`), 4 Coût d'un arrêt (facultatif) ; « Tout remettre en auto » (`askConfirm` : heures, prix, effectif et semaines). Les 5 petites fenêtres (`Dlg`) sont retirées.
  - **Détails** (`<details>`, fermé par défaut, rendu seulement ouvert) : tous les anciens blocs, inchangés ; leur « Régler » ouvre le panneau à la bonne étape (`openHyp`).
- Calculs inchangés (`capacite.js`). Clés `localStorage` : aucune.
- Fichiers : `src/components/KpiCapacite.js`.

## V702 — Audit (maquettes-design/audit-v690.md) : C2, L3, L4, A2 ; S5, S6, S8 examinés
- Ce qui change (Gabriel : « Oui, V702 ») :
  - **C2** : `levelPlan` (engine.js) compte la charge et cherche le créneau par demi-journée (matin 2 i, après-midi 2 i + 1 ; début l'après-midi si `n.pm`, fin à midi si `n.am`, comme la charge V687) ; un début lissé l'après-midi s'écrit `steps[k].lvlPm` (lu par `schedule`, effacé avec `lvl`). Deux tests.
  - **L3** : connexion — l'état du cycle (« à l'arrêt ») n'est plus écrit en haut à droite, seulement sous la jauge du cycle.
  - **L4** : colonne de connexion à 420 px au moins (`.e-login`, ex-340).
  - **A2** : véhicules du cadran transports — une piste (`.enogia-veh2-track`, largeur du rail) avance par `transform: translateX(%)` au lieu de `left` ; le véhicule garde ses animations (tangage, roulis) sur son propre élément.
- Examinés, sans changement :
  - **S8** : déjà fait (CashInTab vérifie `e.source === iframe.contentWindow`, `public/cashin.html` vérifie `e.source === parent`).
  - **S5** : le site ne propose pas de modifier le texte d'un commentaire (ajout, réactions, Vu, demande seulement) ; les règles Firestore ne peuvent pas contrôler l'auteur de chaque élément d'une liste (`comments.byPj[PJ]` est une liste). Verrou réel = passer chaque commentaire en entrée de carte (`byPj[PJ][id]`) : changement de format, gardé pour plus tard (P3).
  - **S6** : le document `achats` est lu par le passeport (approBoard, caisse atelier), la fiche d'un PJ, Production ORC et les alertes de retard de PO ; réserver sa lecture au niveau Achats casserait ces vues pour les chefs de projet. À faire dans une version à part : copie réduite sans prix (`achatsSuivi`, statuts et dates par PJ) écrite avec `achats`, lue par tous ; `achats` lu seulement avec Lecture sur Achats.
- Clés `localStorage` : aucune.
- Fichiers : `src/planner/engine.js`, `src/planner/engine.test.js`, `src/components/LoginScreen.js`, `src/components/RoleHome.js`, `src/styles.css`.

## V703 — Audit d'écran (maquettes-design/audit-v690.md, « Résultat de l'audit d'écran automatique »)
- Ce qui change (Gabriel : « Oui, audit d'écran ») :
  - **Galerie** : `useA11yFallback` tourne aussi dans `DemoGallery` — l'audit mesurait des cibles que le site élargit déjà (Liste : 23 → 0).
  - **Zones de clic** (`a11yFallback.js`) : l'élargissement `data-hit` vaut aussi pour `a[href]`, `[role=tab]`, `[role=checkbox]`, `[role=switch]` ; au doigt, jusqu'à 16 px par côté (ex-14).
  - **Textes < 11 px** : jalons du Gantt production et du Calendrier (`Jalon`, 11 px au moins), carte VSM (`prodorc/Vsm.js`, étiquettes élargies), radar des compétences (`prodorc/Planning.js`), réservations de Production turbines (cellules 11 px). Kits Production turbines et Production ORC régénérés.
  - **Sauts de titre** : KPI › Capacité (blocs en h2, étapes des Hypothèses en h3), tableau de bord de Production ORC (`Block` en h2), CoTech (séance en h2), fiche projet (blocs et « Retards » en h2). `crawl.js` compte un titre réservé aux lecteurs d'écran (`.enogia-sr`).
- Mesure (ordinateur clair, 212 états) : cibles trop petites 257 → 84, sauts de titre 15 → 2 (puis corrigés), 0 erreur, 0 contraste, 0 débordement. Restent : cases à cocher sans libellé cliquable (livrables, Onboarding RH), filtre de la Liste (21 px de haut), pastilles de la carte des PJ.
- Clés `localStorage` : aucune.
- Fichiers : `src/a11yFallback.js`, `src/demo/DemoGallery.js`, `scripts/audit/crawl.js`, `src/components/CalendarMachines.js`, `src/components/KpiCapacite.js`, `src/components/CotechPage.js`, `src/components/ManagerFiche.js`, `src/components/DelayTrack.js`, `src/components/ProdTurbines.js`, `src/prodorc/Dashboard.js`, `src/prodorc/Planning.js`, `src/prodorc/Vsm.js`.

## V704 — Passeport ORC : configuration machine des anciens PJ du parc SAV
- Ce qui change (demandé : « dans les passeports il manque la configuration machine pour les anciens projets du parc SAV ») : le passeport d'une machine « avant l'ordo » (`legacy`, parc SAV) montrait encore l'ancienne page Design (fondue dans la configuration machine en V677) et pas la page Configuration machine. `LEGACY_PAGES` (PassportBook.js) : `config` à la place de `design` ; la page montre le Design (champs du CdP, dimensions, poids) puis la configuration (`ConfigCheck`) comme pour les autres machines.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/PassportBook.js`.

## V705 — SAV : carte du parc, erreur `_leaflet_pos` (audit d'écran)
- Ce qui change : l'audit d'écran sur téléphone relevait une erreur sur SAV › Parc (`Cannot read properties of undefined (reading '_leaflet_pos')`) quand la carte était retirée pendant une animation de zoom. `WorldMap` (SavPage.js) termine le zoom en cours (`_onZoomTransitionEnd`) avant `remove()`, le tout dans le `try`, et le `invalidateSize` différé ne s'applique plus à une carte retirée. Audit `pl,dl` sur `sav-cdp,sav` : 0 erreur.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/SavPage.js`.

## V706 — Audit d'écran : dernières petites cibles
- Ce qui change (audit V690, audit d'écran) :
  - **Cases à cocher** de Livrables produit (Livré) et d'Onboarding RH › Réglages (annuaire) dans un `label` de 4 px de marge : zone de clic 26 / 24 px (kit Onboarding régénéré).
  - **Menu d'état** compact (`EtatControls`, Liste) : `minHeight: 24`.
  - **Production ORC** (partie du site, Réglages du propriétaire) : champs fichier (.obj, assets.json) à 28 px.
  - **Carte des PJ** (`PjWorldMap`) : cercle invisible sous chaque épingle, rayon 13 px à la souris, 20 px au doigt, ramené aux unités de la carte par sa largeur (`HIT_PX`). En Europe, au doigt, les zones de pays voisins se recouvrent : l'épingle dessinée la dernière l'emporte.
  - Audit `dl,pl` complet avant correction : 84 / 33 cibles ; après, 0 sur les pages corrigées.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/LivrablesProduit.js`, `src/components/OnboardingRh.js`, `src/components/EtatControls.js`, `src/components/ProdOrc.js`, `src/components/PjWorldMap.js`.

## V707 — Personnes et accès : compétences cochables (audit R3)
- Ce qui change (audit V690, R3 : « un seul rôle par personne, les exceptions passent par des listes ailleurs ») : dans Manager › Personnes, la liste « CoTech » de chaque ligne devient une rangée de **compétences** à cocher, en plus du rôle : **Testeur**, **CoTech : propose**, **CoTech : valide**, **Correcteur des temps**.
  - Rien n'est recopié : chaque case lit et écrit sa source (`src/skills.js`, testé) — testeur = `planning/tests.testers` (`setTesterSkill` : ajoute, ou rattache l'adresse à un testeur du même nom sans adresse ; refuse de retirer un testeur qui a des tests affectés), CoTech = `profiles.byEmail[…].cotech` (`cotechNext` : propose et valide s'excluent), correcteur = `planning/prodAtelier.correcteurs` (`setCorrecteurSkill`).
  - Les compétences ne sont proposées qu'au propriétaire (`skillSrc` passé par App au Manager ; les règles Firestore réservent déjà les correcteurs au propriétaire). Les listes des pages (Tests › Par testeur, Réglages de Production ORC) restent en place et montrent la même chose.
  - Galerie : profils, testeurs et correcteurs en mémoire dans la page Personnes.
- Clés `localStorage` : aucune.
- Fichiers : `src/skills.js`, `src/skills.test.js`, `src/components/PeopleRoles.js`, `src/components/ManagerPanel.js`, `src/App.js`, `src/demo/demoPages.js`.

## V708 — Personnes et accès : « Qui a quoi » (audit R4)
- Ce qui change (audit V690, R4 : « un écran qui a quels droits, pour relire d'un coup d'œil » ; la liste des admins a disparu en V698) : sous-page **Qui a quoi** de Personnes et accès (aussi dans le menu de gauche) — une ligne par personne (propriétaire en tête, Admin partout), son rôle, une colonne par page avec le niveau (lettre L / M / A sur la couleur du niveau, tiret = masqué) et « Admin sur N ». Phrase de tête : combien de personnes sont Admin sur au moins une page en dehors du propriétaire. Lecture seule, brouillon compris (un rôle ou un niveau changé et pas encore enregistré s'y voit) ; clic sur un rôle = ses accès dans Accès par page. Tri par colonne, filtre par rôle, en-têtes et colonne Personne figés.
  - Calcul `peoplePages` (access.js, testé).
- Clés `localStorage` : aucune.
- Fichiers : `src/access.js`, `src/access.test.js`, `src/components/AccessPage.js`, `src/App.js`.

## V709 — Connexion : compte refusé (audit L6)
- Ce qui change (audit V690, L6) : un compte Google hors @enogia.com n'affiche plus une phrase dans le bandeau d'erreur général mais un message à part — « Ce compte n'ouvre pas le Cockpit », l'adresse choisie, la règle (@enogia.com seulement) et un bouton **Changer de compte** qui rouvre la fenêtre Google avec le choix du compte (`prompt: select_account`). Le message s'efface dès qu'on relance la connexion. Galerie : page « Connexion · compte refusé » (`demoWrong`).
- À vérifier en vrai par Gabriel : se connecter avec un compte personnel, puis « Changer de compte ».
- Clés `localStorage` : aucune.
- Fichiers : `src/components/LoginScreen.js`, `src/demo/demoExtra.js`.

## V710 — Audit d'écran : plus aucun texte sous 12 px
- Ce qui change (audit V690, audit d'écran) : les textes d'écran de 10,5 à 11,5 px passent au palier de 12 px (`FZ.xs`) — 99 réglages dans 30 fichiers (graphiques de Finance et du KPI Capacité, Gantt, CoTech, passeport, fiches, livrables, Production ORC, Production turbines, Onboarding, planificateur, `styles.css`). Cas à part : jalons du calendrier `Math.max(12, …)` ; pastille « M » de l'organigramme d'Onboarding 18 px / 12 px ; VSM : étiquettes de flux à 12 px (largeur `t.length * 7 + 10`) et pastilles VA / ST à 12 px posées à cheval sur le bord haut de la case. Les documents imprimés, PowerPoint et e-mails ne changent pas (`src/reports/`, CodirReport, CdpReport, compte rendus, fiches SAV, synthèses).
  - Audit `dl,pl` complet (214 états) : textes sous 12 px 580 / 565 → 0 / 0 ; 0 erreur, 0 contraste, 0 débordement, 0 cible, 0 saut de titre.
  - Kits régénérés : Production turbines, Production ORC, Onboarding.
- Clés `localStorage` : aucune.
- Fichiers : voir le commit (30 fichiers `src/`).

## V711 — Alerte achats → planning
- Ce qui change (audit V690, §7 n° 1) : nouveau module testé `src/achatsRisk.js` (`achatsRisk(achatsDoc, row, today)`, `achatsRiskText`, `ACHATS_RISK_RULE`, `NOT_ORDERED_DAYS` = 45) qui lit les lignes d'achat d'un PJ par `approLines` (même statut que Achats / Appro) : une ligne non livrée compte si sa livraison attendue tombe après le début de production (sinon l'arrivée), si elle est en retard, ou si elle n'est pas commandée à moins de 45 jours du lancement ; niveau rouge si la production a commencé ou si une livraison est en retard, sinon orange.
  - App calcule `ach` dans le mémo `advance` et le passe par `AdvanceCtx` (`adv.ach[PJ]`).
  - Liste : pastille « Achats ! » (`AchMark`, trait plein rouge / pointillé orange) après « RAI ! », bulle avec les lignes et la règle.
  - Accueil chef de projet : jusqu'à 3 lignes « Achats : … » dans « À traiter » (ses PJ).
  - KPI › Synthèse : action « Sécuriser les achats de N PJ » dans « À faire » (`storySynthese({ ach })`).
  - Bulles d'info (`HoverPop`) : `boxSizing: border-box`, elles ne débordent plus de 28 px à droite de l'écran.
  - Galerie : achats à risque calculés sur les données fictives (PJ902).
- Clés `localStorage` : aucune.
- Fichiers : `src/achatsRisk.js` (+ test), `src/App.js`, `src/components/TableView.js`, `src/components/RoleHome.js`, `src/components/KpiStory.js`, `src/kpiStory.js` (+ test), `src/components/SharedUI.js`, `src/demo/demoPages.js`.

## V712 — Journal des modifications par PJ
- Ce qui change (audit V690, §7 n° 4) : chaque enregistrement du passeport (`savePass`), de la RAI (`saveRai`), de la fiche de lancement de fab (`saveLaunch`) et d'Achats / Appro (`put` / `del` des lignes et des commandes) ajoute une entrée au journal du PJ : `{ pj, src, t, by, email, ch: [{ k, a, b }], n }`. Les saisies d'une même source sur un même PJ sont regroupées (`makeLogBuffer` : premier état, dernier état, écriture après 20 s sans saisie ou à la sortie de la page) ; rien n'est écrit si l'état revient au départ. Valeurs courtes (80 caractères), images masquées, signatures notées « signée » sans nom ni adresse (`src/pjLog.js`, testé).
  - Une ligne d'achat se note sur le PJ de sa fiche machine (`achatsPjOfLine`), une commande sur les PJ de ses lignes (`achatsPjsOfPo`).
  - Fiche d'un PJ › Tout le détail › onglet **Journal** (`PjLogPanel`, lecture à la demande par `usePjLog`) : par jour, plus récent d'abord, filtre par source, « avant → après ».
  - Firestore : nouvelle collection `pjlog` (`beta_pjlog` en bêta) — lue par tout compte ENOGIA, chacun crée ses entrées (adresse = la sienne, forme fixe, 20 changements au plus), aucune modification, suppression par le propriétaire seul. **Publier `firestore.rules`** avant de déployer (sinon les écritures du journal sont refusées, sans gêner le reste). Test ajouté (`npm run test:rules` : 19 tests).
  - La copie production → bêta ne reprend pas le journal.
  - Galerie : journal fictif sur PJ902.
- Clés `localStorage` : aucune.
- Fichiers : `src/pjLog.js` (+ test), `src/useAppData.js`, `src/components/PjLogPanel.js`, `src/components/RowDetail.js`, `src/demo/demoPages.js`, `firestore.rules`, `rules-test/firestore.rules.test.js`.

## V713 — Sauvegarde quotidienne exportée
- Ce qui change (audit V690, §7 n° 6) : nouvelle fonction programmée `sauvegardeNuit` (3 h, Europe/Paris, 1 Gio, 540 s) : lit toutes les collections Firestore (production et bêta) et écrit `sauvegardes/cockpit-AAAA-MM-JJ.json.gz` dans le stockage du projet (`functions/backup.js` : `toPlain` garde le type des dates / références / octets, `toDelete` garde 30 jours + le premier fichier de chacun des 12 derniers mois, `runBackup`). Résultat dans `planning/backupStatus.last` (lu par le propriétaire seul, règle + test `npm run test:rules` : 20 tests) ; e-mail au propriétaire en cas d'échec.
  - `scripts/sauvegarde-lire.js` : relit un fichier téléchargé (résumé ou un document), lecture seule.
  - Mode d'emploi : `functions/LISEZMOI.md` › Sauvegarde quotidienne.
- **À faire par Gabriel** : `firebase deploy --only firestore:rules,functions:sauvegardeNuit`, puis « Forcer l'exécution » dans Cloud Scheduler pour un premier essai.
- Clés `localStorage` : aucune.
- Fichiers : `functions/backup.js`, `functions/index.js`, `functions/test/backup.test.js`, `functions/package.json`, `functions/LISEZMOI.md`, `firestore.rules`, `rules-test/firestore.rules.test.js`, `scripts/sauvegarde-lire.js`.

## V714 — Mode atelier hors ligne
- Ce qui change (audit V690, §7 n° 5) : Firestore passe au cache local persistant (`persistentLocalCache` + `persistentMultipleTabManager`, `src/firebase.js` ; cache en mémoire si le navigateur n'a pas IndexedDB). Sans réseau, les lectures en direct (planning, passeport, fiche de lancement de fab…) gardent les dernières données reçues et les écritures attendent sur l'appareil, même après un rechargement de l'onglet, puis partent au retour du réseau.
  - `src/offline.js` : `cacheForUser(uid)` vide le cache quand un autre compte que le dernier se connecte sur l'appareil (règle `mustClearCache`, `src/cacheUser.js`, testée ; clé `localStorage` `enogia_cache_uid`) ; `signOutClean` attend l'envoi des modifications (4 s), demande confirmation hors ligne, déconnecte puis vide le cache ; `flushPending` au retour du réseau (message « De retour en ligne… »).
  - Déconnexion de minuit et déconnexion « autre jour » repoussées tant que l'appareil est hors ligne (des modifications partiraient sans compte).
  - Bandeau hors ligne : nouveau texte, sans « Recharger » (une page rechargée sans réseau ne s'ouvre pas).
  - Limite : l'onglet doit avoir été ouvert avec le réseau (pas de service worker) ; ouvrir le site à froid sans réseau ne marche pas.
- Clés `localStorage` : `enogia_cache_uid` (dernier compte connecté sur l'appareil).
- Fichiers : `src/firebase.js`, `src/offline.js`, `src/cacheUser.js` (+ test), `src/App.js`.

## V715 — Garde des commentaires (audit S5)
- Ce qui change : nouvelles fonctions serveur `gardeCommentairesProd` / `gardeCommentairesBeta` (`onDocumentWrittenWithAuthContext` sur `planning/comments` et `planning/beta_comments`). Pour chaque écriture d'un compte (hors propriétaire et hors serveur), `guardComments` (`functions/commentGuard.js`, testé) compare avant / après : un commentaire existant (repéré par date + auteur) dont un champ figé change (`author`, `text`, `date`, `linkedDate`, `private`, `mentions`, `groupId`, `groupPjs`) reprend sa valeur ; un commentaire disparu revient à sa place si l'auteur de l'écriture n'est pas admin (`isAdminEmail` : propriétaire, ou niveau « a » sur Planning ou Projets, même calcul que le site). « Vu », « Traité », réactions, état d'une demande restent libres.
  - Trace : `planning/commentGuard.events` (lue par le propriétaire seul ; règle + test, `npm run test:rules` : 21 tests) et journaux de la fonction.
  - Choix (Gabriel, 06/12) : garde serveur plutôt qu'une migration « un document par commentaire ».
- **À faire par Gabriel** : `firebase deploy --only firestore:rules,functions:gardeCommentairesProd,functions:gardeCommentairesBeta`.
- Clés `localStorage` : aucune.
- Fichiers : `functions/commentGuard.js`, `functions/index.js`, `functions/test/commentGuard.test.js`, `functions/package.json`, `functions/LISEZMOI.md`, `firestore.rules`, `rules-test/firestore.rules.test.js`.

## V716 — Trois petits mouvements (audit A4, maquette `maquettes-design/v716-a4-mouvements.html` validée : « Les trois »)
- Ce qui change :
  - Passeport ORC › Appro / Achats : le « % livré » (`ApproBoard`) se compte de 0 à sa valeur en 300 ms (ease-out), comme la barre `abGrow`, quand il arrive à l'écran ; ensuite il se compte depuis la valeur affichée si elle change. Crochet `useCountUp(valeur, depuisZero, ref)` (`src/countUp.js`, test `countUp.test.js`) : `IntersectionObserver` si `ref`, immobile si « réduire les animations ».
  - Brique `Tabs` (SharedUI) : un seul trait (`.e-tab-ind`) posé sous l'onglet choisi, déplacé par `transform: translateX() scaleX()` en 200 ms (`--e-ease`) ; posé sans mouvement au premier affichage ; suit les changements de taille (`ResizeObserver`). Les onglets n'ont plus de bordure basse propre ; la liste porte `overflow-y: hidden`.
  - Changement de page (App, `<div key={view}>`) : classe `enogia-page-in` = fondu d'opacité 150 ms (`--e-dur-micro`), au lieu de `enogia-float-in` (280 ms, montée de 6 px et agrandissement), gardée pour les autres fenêtres.
- Clés `localStorage` : aucune.
- Fichiers : `src/countUp.js`, `src/countUp.test.js`, `src/components/ApproBoard.js`, `src/components/SharedUI.js`, `src/App.js`, `src/styles.css`.

## V717 — Dépendances des crochets revues (audit D3)
- Ce qui change : ESLint relancé sans les commentaires (`--no-inline-config`) sur tout `src` hors pages de kit (Production turbines, Achats, Production ORC, Onboarding RH, inchangées : elles reviennent par leur import) pour voir ce que chaque `eslint-disable` cachait vraiment.
  - 31 exceptions ne cachaient plus rien : retirées (une raison écrite après `--` reste en commentaire).
  - 19 `eslint-disable-line` nus (toutes les règles coupées) ne cachaient que `react-hooks/exhaustive-deps` : la règle est maintenant nommée, les autres règles s'appliquent de nouveau sur ces lignes.
  - Valeurs périmées corrigées : accueil (`HomeView`) — « aujourd'hui » (`today0`) est mémorisé par jour (`dayKey`) et entre dans les dépendances des tests du jour et des prochains départs ; planificateur — `todayIso` dans les dépendances des conflits de banc.
  - Les autres exceptions (75 hors kits) ont été relues : volontaires (signature `colSig`, compteur de version, effet au seul changement d'un PJ, fonctions recréées à chaque rendu qui ne lisent que les valeurs listées) ; `useCashinSync` se relance bien quand le planning change (`setOrdoPjs` fait monter la version).
  - Total des exceptions du dépôt : 126 → 93 (dont 18 dans les kits).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/HomeView.js`, `src/planner/Planner.js` et les fichiers où une exception est retirée ou précisée (App, Arrange, CashBoard, Feux, MachinePassport, ManagerFiche, ManagerPanel, PassportBook, PassportFull, PassportHome, RowDetail, SharedUI, PlannerGantt, prodOrcAtelier, useAppData…).

## V718 — Pages de kit, boutons alignés sur le site (audit D2)
- Ce qui change : dans les pages échangées par kit, les briques locales reprennent les mesures du site (les kits n'importent que React, theme, PageHead, NavIcon : pas de `btn()` partagé).
  - Production turbines : `btn(kind)` local = bouton `sm` du site (inline-flex, gap 6, hauteur min 28, padding 0 10, `FZF.sm`, 600, texte secondaire `ink900`) ; 43 graisses 700 → 600.
  - Achats : `btn(primary)` local = bouton `md` du site (hauteur min 34, padding 0 14, 600, `ink900`) ; `sbtn` garde 26 px ; 54 graisses 700 → 600.
  - Onboarding RH : `bt(kind)` = bouton `md` (34 px, 600 ; fantôme à contour transparent, texte `ink700`) ; `card()` = carte douce V504 (`T.card`, `T.shadowCard`, rayon 20, sans contour).
  - Restent volontairement à la main : filtres de colonnes du kit, cellules, segment de gamme, « Annuler » du message sur fond sombre.
  - Kits régénérés (`kit:jeremie`, `kit:achats`, `kit:onboarding`) : à renvoyer à leurs détenteurs avant leur prochain retour.
  - Animations d'Onboarding RH : en attente des choix de Gabriel (récapitulatif `maquettes-design/animations-a-choisir.html`).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/ProdTurbines.js`, `src/components/Achats.js`, `src/components/OnboardingRh.js`.

## V719 — Animations, choix de Gabriel appliqués
- Ce qui change : Gabriel a choisi animation par animation (récapitulatif `maquettes-design/animations-a-choisir.html`, 130 entrées) ; tout est gardé sauf :
  - Retirées : `eHomePulse` (point qui clignote de l'étape en cours, accueil `RoleHome`, classe `e-home-pulse`) et `ph-sev` (repère rouge qui pulse, accueil du Passeport ORC : `.ph-sev` et `.ph-m b` restent rouges, immobiles).
  - Supprimées car jamais jouées (écrasées par des règles plus loin dans `styles.css` ou inutilisées) : `enogiaBarGrow`, `enogiaRingDraw`, `enogiaModalPop`, `enogiaModalPopOut`, `enogiaBackdropFade`, `enogiaPulseRing`, `enogiaLogoPulse`, et leurs anciennes règles (`.enogia-modal-*`, `.enogia-pulse-urgent`, `.enogia-bar-fill`, `.enogia-ring`, `.enogia-badge-pop` de tête) ; rendu inchangé.
  - Raccourci : `eFxGlow` (halo de la case cochée) 700 → 300 ms, 12 → 10 px.
  - Les animations de plus de 300 ms que Gabriel garde (réussites, Onboarding RH, accueil du passeport…) restent telles quelles par son choix.
- Clés `localStorage` : aucune.
- Fichiers : `src/styles.css`, `src/components/RoleHome.js`.

## V720 — Animations d'Onboarding RH sur d'autres pages
- Ce qui change : Gabriel a choisi d'étendre les animations de réussite d'Onboarding RH (déjà reprises dans `src/validateFx.js` en V653) à quatre pages :
  - CoTech (`CotechPage.js`) : décision passée à GO dans la fiche du sujet → `burstAt` sur le choix + `stampOn(fenêtre, "GO")` ; « Valider » (à l'ordre du jour) → `checkOn` ; action passée à Fait → `checkOn` + `riseAt("+1")` sur « Enregistrer ».
  - SAV (`SavPage.js`) : « Étape suivante » → `checkOn` ; « Clore le ticket » → `burstAt` + `stampOn("CLOS")` ; statut d'une intervention passé à Réalisée / Validée → `savedAt` (pulsation + « +1 » / « ✓ »).
  - Demandes (`DemandesPage.js`) : « Fait » → `checkOn` + `riseAt("+1")` ; dernière demande ouverte reçue → `celebrate` « Plus aucune demande à faire ». Cloche (`InboxPage.js`) : « Vu » → `checkOn` ; dernière notification à voir → `celebrate` « Cloche à jour ».
  - Achats (page de kit : pas d'import de `validateFx`, copie locale `ACH_FX_CSS` + `useLivreFx`) : une ligne qui passe Livré pendant qu'on regarde clignote en vert (`ach-fx-row`, 1,4 s) ; une fiche dont toutes les lignes sont livrées s'entoure de vert avec un reflet (`ach-fx-card`, `ach-fx-sweep`) ; jamais au premier affichage, rien si « réduire les animations ». Deux graisses 700 oubliées en V718 → 600. Kit Achats régénéré : à renvoyer au responsable achats.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/CotechPage.js`, `src/components/SavPage.js`, `src/components/DemandesPage.js`, `src/components/InboxPage.js`, `src/components/Achats.js`.

## V721 — Liste et Gantt plus lisibles
- Ce qui change (maquette `maquettes-design/v721-liste-gantt.html`, go de Gabriel ; « supprimer avancement et mettre à surveiller à la place ») :
  - Liste (`TableView.js`) : la colonne Avancement devient « À surveiller » (`alertes`, après Départ) ; les repères quittent la cellule Départ et s'écrivent en entier dans la colonne (`RaiMark` / `AchMark` avec `col` : « RAI à faire » (halo gardé), « RAI avec réserves », « Achats en retard », « Achats à surveiller » ; une RAI acceptée n'y figure pas) ; tri par gravité (`alertScore` : RAI à faire 3, achats en retard 2, sinon 1). L'avancement reste dans l'export Excel et la fiche du PJ ; la carte téléphone garde les repères courts.
  - États entiers : la pastille d'état (`EtatSelect pill`, `EtatControls.js`) n'est plus coupée à 118 px, le libellé passe à la ligne (rayon 14) ; la Liste l'utilise à toutes les largeurs, `Badge wrap` en lecture.
  - Gantt production (`GanttOps.js`), vue Jours : week-end = bande grise de 8 px (4 px par jour), jours ouvrés à 44 px avec « lun 30 » ; positions par cumul (`offs`) ; bouton « Week-ends » (`Chip`) qui les remet en entier, grisés sur toute la hauteur ; une tâche qui traverse un week-end reste d'un seul tenant. Les week-ends réduits sont gris plein (et non hachurés comme dans la maquette) pour ne pas se confondre avec les jours fermés.
  - Gantt détaillé (`GanttView.js`) : pastille « Aujourd'hui 6 déc » au pied du trait rouge (bas de la partie visible), plus de fond sur le mois en cours, nom du premier mois visible collé au bord gauche (`position: sticky` dans une case `overflow: clip`).
- Clés `localStorage` : `enogia_gantt_we` (« 1 » = week-ends affichés).
- Fichiers : `src/components/TableView.js`, `src/components/EtatControls.js`, `src/components/GanttOps.js`, `src/components/GanttView.js`.

## V722 — Liste, Gantt et fiche d'un PJ plus clairs
- Ce qui change (maquette `maquettes-design/v722-restes.html`, points 4, 7, 8, 9 validés ; « mettre le mois en lettre genre déc, fév, juil ») :
  - Dates : `fmtMode` (parsers.js) en mode jour écrit « 27 déc » (`MOIS3`), l'année (« 2 fév 27 ») seulement hors de l'année en cours ; concerne la Liste et ses bulles, la fiche projet.
  - Liste (`TableView.js`) : Arrivée, Début prod, Tests, Fin prod en gris (`ink500`) ; Départ en noir (gris si expédiée), plus d'orange à moins de 30 j ; écart en rouge s'il est en retard, gris s'il est en avance. Colonne Commentaires retirée (choix de Gabriel : « ne sert à rien ») ; les commentaires restent dans la fiche du PJ.
  - Gantt : `Segmented` « Tâches / Retards » en tête de `GanttOps` et de `GanttView` (remplace le lien « Gantt détaillé (retards) » et le bouton « Gantt de production ») ; même clé `enogia_gantt_mode2`.
  - Fiche d'un PJ (`RowDetail.js`) : « À traiter » sans étiquettes (`TodoLine`) ; urgent = demande en retard, RAI à 7 jours ou moins du départ, commandes en retard : point et texte rouges, en tête, « 4, dont 2 urgents » ; le texte dit pourquoi (« RAI à faire, départ dans 2 jours »). Voyants : sans point de la semaine, une phrase et « Faire le point » (ouvre la fiche projet) ; avec un point, seulement les voyants pas au vert et « les N autres au vert ».
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/parsers.js`, `src/components/TableView.js`, `src/components/GanttOps.js`, `src/components/GanttView.js`, `src/components/RowDetail.js`, `src/demo/demoPages.js`.

## V723 — Boutons « Encre »
- Ce qui change (planche `maquettes-design/v723-planche-boutons.html`, famille « 3 · Encre » choisie par Gabriel) :
  - `btn()` (theme.js) : sec = texte gris foncé + filet fin sur fond transparent, ghost = texte seul, dan = texte rouge (fond rouge pâle au survol), pri = encre pleine (seule action pleine) ; 30 / 36 px ; graisse 500 (600 pour pri) ; icônes en `--e-btn-ico` (gris) qui passent à l'accent au survol (`.e-btn svg`, styles.css).
  - `Btn arrow` : flèche dans une case à droite qui glisse de 2 px au survol (`.e-btn-ar`) ; « Ouvrir la fiche projet » de la fiche d'un PJ l'utilise ; pied de la fiche en boutons discrets (ghost).
  - `chipStyle` / `Chip` : sans contour ni fond au repos, choisi = fond gris doux et texte encre ; `Chip toggle` = interrupteur (`.e-sw`) — Week-ends (Gantt production), Par projet (Gantt).
  - `Segmented` : plus de piste, des mots ; le choix en encre 600 avec un point d'accent dessous. Période du Gantt passée en `Segmented`.
  - `linkBtn` : encre soulignée d'un trait gris (plus de bleu ni de « › »). `IconBtn` / `iconBtn` : gris, fond pâle au survol. `DropFilter` : texte, valeur filtrée soulignée.
  - `.enogia-btn-ind` : survol = fond pâle, texte encre (`--e-ind-bg`, App.js). Passeport : pagineur sans boîte (`.pb-navg`), filtres `.pb-chip` en texte.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/theme.js`, `src/components/SharedUI.js`, `src/styles.css`, `src/App.js`, `src/components/GanttView.js`, `src/components/GanttOps.js`, `src/components/RowDetail.js`.

## V724 — Encre ailleurs (points 1 à 6)
- Ce qui change (maquette `maquettes-design/v724-encre-ailleurs.html`, les six points validés par Gabriel) :
  - 1 Filtres : `selInk()` (SharedUI) = liste de choix en texte (sans cadre, valeur en encre 600, chevron gris, fond pâle au survol `.e-sel`) — CdP ORC et Gamme du Passeport ; bouton de filtre de colonne actif en encre (ColFilter).
  - 2 Pastilles : `Pill` des tons de statut = point puis mot (bad : rouge 600 et losange) ; neutral / muted et fond imposé restent en pilule ; `EtatSelect pill` = point + mot ; repères RAI / Achats de la colonne « À surveiller » en losange ou point + mot.
  - 3 Actions au survol : `.e-act` dans `.e-act-scope` ou `.enogia-wcard` visible au survol, au clavier, toujours au doigt ; « À traiter » de la fiche d'un PJ : seule l'action d'une ligne urgente reste visible.
  - 4 Fenêtres : fiche de tests — gamme en texte, croix sans cadre, « Étape suivante » avec flèche (`.e-btn-ar`).
  - 5 Menus : `DropFilter` — rayon 16, sans filets ni fond turquoise, fond pâle au survol, cases en encre, coche sur le tri choisi, OK = `btn("pri")`.
  - 6 Outils : `#enogia-bar-tools button` sans cadre, fond pâle au survol.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/components/SharedUI.js`, `src/components/ColFilter.js`, `src/components/EtatControls.js`, `src/components/MachinePassport.js`, `src/components/RowDetail.js`, `src/components/TableView.js`, `src/components/TestsTab.js`, `src/styles.css`.

## V725 — Fenêtres et compteurs en Encre
- Ce qui change (maquette `maquettes-design/v725-fenetres-compteurs.html`, points A à E validés par Gabriel) :
  - A Liste (`DashboardSummary.js`) : compteurs sans pastilles (chiffre 20 px Funnel 400, mot gris), filets entre total, états et expédiées ; « Répartitions » en bouton discret. Les compteurs restent non cliquables (comme avant).
  - B RAI (`RaiView.js`, styles.css `.lt-*`) : outils en `btn("ghost")` + icône (`tool()`, le choisi sur fond doux) ; « Aller aux signatures » avec `.e-btn-ar` ; `.lt-tile` sans ombre, `.lt-ico` sans carré teinté, `.lt-pill` en texte (point pour ok / warn, losange pour bad) — vaut aussi pour les tuiles de la fiche de lancement de fab.
  - C Déclarer un retard (`ManagerParts.js`) : causes et durées en `chipStyle` (point de la couleur de la cause), « Plusieurs PJ » et « ＋ Nouvelle cause » (`NewDelayType`) en liens, croix sans fond, enregistrer = `btn("pri")`, simple contour tant qu'il manque quelque chose (`aria-describedby` vers « Il manque »).
  - D `PlanSwitch` : plus de piste, point d'accent qui glisse sous la vue ; outils sans cadre. Retards : `Segmented` Par cause / Par PJ / Fil, filtre PJ en `selInk()`, « + » des colonnes sans boîte.
  - E `ProdStagesUI`, `TutoVideo` : « Fermer » = `IconBtn` croix.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/components/DashboardSummary.js`, `src/components/RaiView.js`, `src/components/ManagerParts.js`, `src/components/SharedUI.js`, `src/components/PlanSwitch.js`, `src/components/ProdStagesUI.js`, `src/components/TutoVideo.js`, `src/styles.css`.

## V726 — L'accueil en Encre
- Ce qui change (maquette `maquettes-design/v726-accueil-encre.html`, points A à G validés par Gabriel) :
  - A `Head` (HomeView) : icône seule en gris, plus de rond encre.
  - B `Pill` de l'accueil : point + mot (losange rouge pour « En retard », émoji de statut gardé) ; `link` de l'accueil souligné (ink700, sans flèche ; `more` sans flèche) ; « Ouvrir » apparaît au survol des lignes `Row` (`.e-act`).
  - C `LiveFeed` : icône sans rond.
  - D La journée : trois colonnes séparées par un filet, quantième en 400, point d'accent sous aujourd'hui.
  - E `Kpi` (HomeView) : plus de rond d'icône, libellé gris au-dessus, chiffre 400 dessous.
  - F `LeadChip` (leadChips.js) : plus de carré teinté, chiffre dans la couleur du jugement — vaut aussi pour Demandes, SAV, Commandes en retard.
  - G Transports : `TransportSummary` en ligne de chiffres ; étiquettes `Tag` (point / losange + mot) à la place de `TAG`.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/components/HomeView.js`, `src/components/RoleHome.js`, `src/components/leadChips.js`.

## V727 — Fenêtres et checklists en Encre
- Ce qui change (maquette `maquettes-design/v727-presentation-fenetres.html`, points B à F validés ; A, la vue Présentation, écartée par Gabriel) :
  - B `RowDetail.js` : état = point de la couleur + mot + pourcentage gris (plus de pilule pleine, `inkOn` retiré) ; `TodoLine` : action `btn("ghost")` + `.e-act` pour toutes les lignes.
  - C `TestFiche.js` : rail des étapes sans ronds ni trait (n° coloré, coche verte si fait, fond doux sur l'étape ouverte) ; problèmes du livret en ligne rouge avec losange ; « Reprendre le livret » / « Continuer la checklist » en ghost ; sections FAT en lignes à filet.
  - D Checklist de tests : cases OK / NOK remplies d'encre ou de rouge avec coche / croix, ligne NOK = trait rouge en tête + libellé rouge (plus de fond rose), intertitre « Demandes du client » sans bandeau bleu, « Ajouter une demande » en `linkBtn`, « Fermer » = `IconBtn`. `DebugChecklist.js` : `btn()` secondaire sans cadre.
  - E `CommentMarks.js` : « @Nom » en violet 600 sans pastille ; `Reactions.js` : réactions sans contour (la mienne sur fond doux), « Réagir » sans ＋ ; `CommentsView.js` : « Ouvrir la fiche » en `linkBtn`, « Envoyer à… » en ghost.
  - F `confirm.js` : « Annuler » en ghost.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/components/RowDetail.js`, `src/components/TestFiche.js`, `src/components/DebugChecklist.js`, `src/components/CommentMarks.js`, `src/components/Reactions.js`, `src/components/CommentsView.js`, `src/confirm.js`.

## V728 — Retouche ciblée unslop
- Ce qui change (maquette `maquettes-design/v728-retouche-unslop.html` ; Gabriel garde le point 1, la carte « Prochain départ » et ses halos, et valide 2 à 5) :
  - 2 Dernières pastilles teintées : « Admin » (`ManagerNav`) et « mon PJ » (`TestsTab`) en texte gris ; « À affecter », « Signé le … » (`TestsTab`), « à demander » (`LivrablesProduit`), étiquettes de `WeeklyPoint` en point + mot ; compteurs de `PassportConfigs` et `PlanSwitch` en chiffre coloré ; mentions de `MentionPicker` en « @Nom » violet. Pages de kit (Production ORC, Production turbines, Onboarding RH) inchangées jusqu'à leur prochain retour.
  - 3 `T.shadowCard` (clair) = un filet seul (`0 0 0 1px rgba(16,24,34,.08)`), plus d'ombre douce.
  - 4 `HomeView` : chiffres clés dans une seule carte, filets entre les chiffres (`Kpi first`), « En retard sur l'initial » en tête ; survol = fond doux (`e-hov`) au lieu de la levée.
  - 5 `glassPanel()` = fond plein `T.card` + filet, sans `backdropFilter` (46 composants) ; le menu latéral (`navTokens`) garde son verre.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/theme.js`, `src/components/HomeView.js`, `ManagerNav.js`, `TestsTab.js`, `LivrablesProduit.js`, `WeeklyPoint.js`, `PassportConfigs.js`, `MentionPicker.js`, `PlanSwitch.js`.

## V729 — Checklists de Tests en liste et livret en mode d'emploi
- Ce qui change (maquette `maquettes-design/v730-checklists-livret.html` ; Gabriel valide 1A, 1C et 2D ; le point E de la maquette Gantt V729, boutons « Aujourd'hui » / « Tout replier » en texte, est aussi appliqué) :
  - 1A `src/components/CheckList.js` (nouveau) : `CheckDialog`, fenêtre commune des checklists de debug et de tests — rubriques à gauche avec avancement, une ligne par contrôle (nom, consigne, OK / NOK, S.O. si optionnel), détails (`DEBUG_FIELDS`) seulement sur un NOK ou s'ils sont remplis, trait rouge en tête ; raccourcis O / N / S, ↓ ↑ ; « Aller au premier vide » ; fréquences et vibrations en fin de checklist de debug.
  - 1C `CheckRecap` : l'étape de la fiche de tests montre Renseignés, À reprendre (NOK cités, « Voir les NOK » ouvre la fenêtre filtrée) et Signature (debug) ou Demandes du client (tests), avec un seul bouton « Continuer · rubrique ».
  - 2D `BookReader` (TestFiche.js, exporté) : fenêtre en trois colonnes — sommaire numéroté (n.m) avec recherche et point d'état, étape au centre (instructions numérotées, tableau à en-tête gris, figures, encadré « Attention » pour les paragraphes qui commencent par Attention / Important…, Précédente / Suivante), « Pour cette machine » à droite en mode Contrôler (OK / Problème, commentaire, problèmes du PJ, exports) ; « Lire » sans contrôle ; Tests › Checklists › Livret : « Lire le livret » (sans PJ). Le contenu reste celui importé du Word (`planning/testbook`).
  - Gantt : `GanttOps` et `GanttView`, « Aujourd'hui » et « Tout replier » en `btn("ghost")`.
- Clés `localStorage` : aucune nouvelle.
- Fichiers : `src/components/CheckList.js`, `DebugChecklist.js`, `TestFiche.js`, `ChecklistsView.js`, `GanttOps.js`, `GanttView.js`, `src/styles.css`.

## V730 — Jalons écrits sur le Gantt et vue CODIR
- Ce qui change (maquette `maquettes-design/v732-jalons-codir.html` ; Gabriel valide B et C) :
  - B `GanttOps` : chaque jalon (`machineMilestones`) = trait vertical de sa couleur (`jalColor` ; départ en encre, plus épais) et libellé « FAT 18 déc » au-dessus de la barre (`jalPins`) ; deux libellés trop proches passent sur une deuxième ligne ; jalons hors de la fenêtre ignorés ; légende `PhaseLegend pins` (CalendarMachines).
  - C `src/components/GanttCodir.js` (nouveau, `lazyPage`) : mode « CODIR » du Gantt à côté de Tâches / Retards (`ganttMode` = codir, `enogia_gantt_mode2`) — titre « Ordonnancement BU ORC », trois chiffres (En fabrication, Départs ce trimestre, Départs sur 12 mois), une ligne par machine (nom du projet, pays · gamme · PJ) de la première tâche du planificateur (sinon l'arrivée) au départ, plein jusqu'à aujourd'hui puis clair, losange daté au départ, trait rouge = aujourd'hui, groupes « Départs du 4e trimestre 2026 » ; douze mois à partir du mois précédent ; « Masquer les clients » (remplace le nom par « Machine <gamme> », ne garde que le pays) ; « Présenter » = plein écran ; « Exporter en PDF » = fenêtre d'impression A4 paysage, valeurs échappées. Galerie : `gantt-codir`.
- Clés `localStorage` : `enogia_codir_hide` (1 = clients masqués) ; `enogia_gantt_mode2` accepte `codir`.
- Fichiers : `src/components/GanttCodir.js`, `GanttOps.js`, `GanttView.js`, `CalendarMachines.js`, `src/App.js`, `src/demo/demoPages.js`.

## V731 — Le livret de configuration se modifie dans le site
- Ce qui change (maquette `maquettes-design/v733-livret-editeur.html` ; Gabriel valide A, « Modifier sur place ») :
  - `src/components/BookEditor.js` (nouveau) : fenêtre du livret en mode « Modifier » — titre de l'étape et textes écrits sur place (zones qui grandissent), outils au survol de chaque bloc (↑ ↓, Texte / Instruction / Attention / Légende, Supprimer ; tableau : + Ligne, + Colonne, retirer une ligne ou une colonne ; image : Remplacer), « Ajouter : Texte · Instructions numérotées · Attention · Tableau · Image » en bas de l'étape ; sommaire : titres de chapitre modifiables, ↑ ↓ et suppression (confirmée) des étapes et chapitres, « + Ajouter une étape / un chapitre » ; pied : « Annuler les modifications » et « Enregistrer le livret » (`bookApi.save`, images d'abord) ; quitter avec des modifications demande confirmation (`useUnsavedGuard`, `askConfirm`).
  - `src/bookEdit.js` (nouveau, testé) : opérations pures sur le livret ; l'identifiant d'une étape ne change jamais (réponses des PJ gardées) ; nouvelles étapes / chapitres `e-…` / `c-…` ; tableaux en lignes `{ c }` ; `cleanBook` avant l'enregistrement.
  - `src/bookImg.js` (nouveau) : `shrink` (réduction des images) sorti de ChecklistsView, partagé par l'import du Word et l'éditeur ; image ajoutée = clé `ed-…`, source `ed/<clé>`.
  - Tests › Checklists › Livret : « Modifier le livret » (« Écrire le livret » s'il est vide) ; dans le lecteur, « Lire / Modifier » ; un paragraphe porte `warn: true` pour l'encadré Attention (le lecteur le lit aussi).
  - Galerie : `tests-livret-edit` (mémoire seule). Le contenu reste dans Firestore (`planning/testbook`), jamais dans le dépôt.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/BookEditor.js`, `src/bookEdit.js`, `src/bookEdit.test.js`, `src/bookImg.js`, `ChecklistsView.js`, `TestFiche.js`, `src/demo/demoPages.js`.

## V732 — Le planificateur en Encre
- Ce qui change (maquette `maquettes-design/v734-planificateur-encre.html` ; Gabriel valide les 5 points) :
  - Barre du haut (`Planner.js`) : vues et échelle en `Segmented`, « Aujourd'hui » et annuler / rétablir sans cadre, « N alertes » en rouge (conflits de banc + chevauchements, ouvre Bancs d'essai), menu « Affichage et outils », « N changements non publiés » souligné, « ＋ Nouveaux PJ » en filet ; « Voir et publier » reste la seule action pleine.
  - Liste et Gantt (`PlannerGantt.js`) : poignées, « Lier » et croix au survol ; banc écrit « banc 1 » en gris ; ligne d'un PJ en trait d'encre fin à deux butées ; jalons = trait de couleur + « Départ 27 déc. » ; étiquette d'une tâche sans le n° de PJ (« Tests · banc 1 ») ; « ＋ Ajouter une tâche » souligné.
  - Charge atelier (`PlannerLoad.js`) : pic en chiffre, barres grises (rouges au-dessus de la capacité), capacité en pointillé, phrase « N semaines au-dessus de la capacité (X h par semaine) », « Niveler… » et « Déplier » en liens.
  - Couloirs (`PlannerLanes.js`) : n° de PJ en Funnel dans la barre, durée écrite après (« · 22 j »), flèches de l'en-tête sans cadre.
  - Fenêtre d'une tâche : plaque du PJ, lien en mots (`startReason` : « Le début suit la fin de … », plus de « FS »), champs à filet bas, « Commence l'après-midi » en interrupteur (`Chip toggle`), croix seule, « Annuler » sans cadre. Menu : lignes de texte avec coche (`.pg-menu`), groupes Afficher / Outils / Règles.
- Écart à la maquette : les barres gardent leur vraie largeur (pas de largeur minimale, qui fausserait les dates).
- Clés `localStorage` : aucune.
- Fichiers : `src/planner/Planner.js`, `PlannerGantt.js`, `PlannerLanes.js`, `PlannerLoad.js`, `engine.js`.

## V733 — Écran de connexion revu et ouverture sur l'accueil
- Ce qui change (audit premium de l'écran de connexion, maquette `maquettes-design/v735-connexion.html`, version A validée) :
  - `LoginScreen.js` : colonne de connexion en un bloc centré (logo, titre, phrase, bouton, mention ; plus d'adresse) ; nouvelle phrase `SITE_TAGLINE` « Chaque ORC, de la commande au premier kilowatt » (`siteName.js`, aussi sous le titre de l'accueil ; le menu garde `SITE_SUB`) ; bouton plein en encre avec le G sur pastille blanche ; « Le cycle démarre avec votre connexion » sous le bouton ; compte refusé = trait rouge, titre rouge, le bouton principal devient « Choisir un autre compte » ; frise des étapes seulement au démarrage (place réservée) ; diagramme T-h du R1233zd(E) calculé (Peng-Robinson : 1→2, évaporation 120 °C / 15,8 bar, surchauffe +20 K → 3 à 140 °C, détente jusqu'à 77 °C, 4 = vapeur saturée à 30 °C) en haut à gauche, à la place de l'ancien T-s ; rotor plus pâle, entier dans la colonne du cycle.
  - `LoginCycle.js` : tout gris au repos (refroidissement compris, flèches cachées) ; « À l'arrêt » / « Démarrage » / « Cycle stabilisé » ; plus d'effet de la souris ni de clic sur la turbine ; valeurs en Funnel Display ; 150 °C, 15,8 bar, 1,1 bar au repos ; « Turbine », « Pompe » en casse normale.
  - Transition (`App.js`) : l'écran de connexion devient un calque (`.e-login-layer`) au-dessus du site ; après la connexion il reste en place (le cycle ne repart pas de zéro) pendant que l'accueil se monte derrière. « Bonjour Prénom », puis Session ouverte / Planning (N PJ en cours) / Tests et bancs / Votre accueil se cochent quand leur donnée arrive ; au moins 1,2 s, au plus 6 s (plus de 2,2 s fixes). Puis les textes s'effacent et le cadran s'ouvre en cercle jusqu'à remplir l'écran (760 ms), le cycle avance (× 1,5), l'accueil recule de 6 % à sa place, un trait turquoise borde l'ouverture. Moins de mouvement : fondu de 150 ms.
  - Session déjà ouverte : `AuthWait` (fond quadrillé, logo après 400 ms) au lieu d'un écran vide.
  - Galerie : `login-welcome` (chargement) et `login-open` (ouverture rejouable).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/LoginScreen.js`, `LoginCycle.js`, `HomeView.js`, `src/siteName.js`, `src/App.js`, `src/styles.css`, `src/demo/demoExtra.js`.

## V734 — Ouverture de l'accueil : le papier reste
- Ce qui change (retour de Gabriel : l'ouverture par le cadran de la V733 « fait un peu cheap » ; variante C de `maquettes-design/v735-connexion.html` choisie) :
  - `LoginScreen.js` : plus de masque circulaire, d'anneau ni de recul de l'accueil. Phase `leave` : la colonne de connexion glisse de 12 px et s'efface, le cycle s'efface (`scale(.985)`), 220 ms ; à 230 ms le calque disparaît d'un coup (même fond que la page) et le menu, la barre du haut puis les blocs visibles de l'accueil (12 au plus, dans l'ordre de lecture, on descend dans les grands conteneurs jusqu'aux cadrans) entrent par l'API Web Animations : opacité 300 ms, glissement de 8 px 380 ms, 45 ms d'écart, `cubic-bezier(.16,1,.3,1)`, rien à nettoyer. « Réduire les animations » : fondu de 150 ms.
  - Même papier que les pages : `paperStyle(ox, oy)` (nouveau, `pageBackdrop.js`) = halos de la coquille + maille de `<main>` (160 px, sans motif), calée sur le coin de `#enogia-main` ; utilisé par la connexion et `AuthWait` (ex-quadrillage `C.grid` de 40 px sur `C.pan`).
  - `styles.css` : `.e-login.leave` remplace `.e-login.zoom`.
  - Galerie : `login-open` montre l'accueil de démonstration derrière (`LoginOpen({ Behind })`, branché dans `demoPages.js`).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/LoginScreen.js`, `src/pageBackdrop.js`, `src/styles.css`, `src/demo/demoExtra.js`, `src/demo/demoPages.js`.

## V735 — Accueil : charge en gris et lignes lisibles sur téléphone
- Ce qui change (audit de l'accueil ; Gabriel garde l'accueil et règle lui-même la disposition des cadrans, la maquette v736 n'est pas codée) :
  - `RoleHome.js` › cadran « Charge de l'atelier » : plus de gouttière `surfaceAlt` ni de colonne à l'encre (blanche en sombre) ; colonnes de 56 px au plus, gris `color-mix(ink300 55 %, card)` (80 % pour la semaine en cours), rouge au-dessus de la capacité, filet de base, comme la charge du planificateur (V732).
  - `RoleHome.js` › « Prochain départ » : les étapes du ruban gardent au moins la largeur de leur mot (`minmax(max-content, 1fr)`), « Production » n'est plus coupé.
  - `HomeView.js` › lignes des cadrans (`Row`, classes `e-home-row` / `e-home-row-main`) + `styles.css` : sous 600 px, le texte passe sous le PJ (2 lignes au plus), la date reste à droite, « Ouvrir » est masqué (toute la ligne s'ouvre).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/RoleHome.js`, `src/components/HomeView.js`, `src/styles.css`.

## V736 — Menu : nombres à droite, sous-page marquée, suite signalée
- Ce qui change (audit premium du menu, maquette `maquettes-design/v737-menu.html` validée sauf le point 5 : les rubriques gardent leur dessin) :
  - 1. Plus de sous-titre `SITE_SUB` sous « Cockpit BU ORC » (il citait encore Cash in).
  - 2. Un nombre = `it.badge` écrit à droite de l'entrée (`.enogia-nav-n`, gris, chiffres tabulaires, rouge `T.red600` si `it.late`) : Planning (modifications non vues ; plus de `ChangesBadge` sur l'icône), Demandes (`demN`, rouge s'il y a une demande échue, `demLate`), CoTech (`cotechN`) ; plus de « Demandes · 3 » dans le libellé ; une rubrique repliée montre la somme en texte (plus de pastille rouge).
  - 3. Quand les rubriques continuent sous le bord (ordinateur), la zone `.enogia-nav-mid` s'efface vers le bas (`mask-image`, classe `e-nav-more`) et « Suite plus bas » s'écrit au-dessus du pied (`navMore`, `navMoreUp`, `ResizeObserver`).
  - 4. Sous-page ouverte : trait de 2 px sur le filet (`.enogia-nav-sub[aria-current="page"]::before`).
  - 6. Une entrée ouvre toujours sa page, au doigt aussi (plus de premier appui qui déplie) ; seul le chevron déplie.
  - 7. Pied : boutons sans fond ni cadre ; l'épingle se remplit quand le menu est épinglé.
  - 8. Accueil en Satoshi 14 px comme les autres entrées (ex-Funnel 17 px).
  - Galerie `menu-verre` (`src/demo/MenuVerre.js`) alignée (titre seul, nombres, Gantt marqué).
- Clés `localStorage` : aucune.
- Fichiers : `src/App.js`, `src/styles.css`, `src/demo/MenuVerre.js`.

## V737 — Liste : points visibles en sombre, en-têtes allégés, cartes en mots
- Ce qui change (audit premium de Planning › Liste, maquette `maquettes-design/v738-liste.html` validée) :
  - 1. En sombre, un contour `T.ink500` de 1,5 px autour du point de gamme (`dotRing`, TableView) et du point d'état (`Badge`, SharedUI) : 180LTV3 et Montage Méca se voient ; le chef s'écrit en initiales (texte), plus de pastille teintée (`personTint` n'est plus importé).
  - 2. Téléphone : `CardMarks` écrit « RAI à faire / RAI avec réserves / Achats en retard » (point ou losange + mot) sur une ligne à part en bas de la carte ; nom du projet et ligne d'état à la ligne au lieu d'être coupés.
  - 3. Bandeau : « 1 en tests », « 1 en montage méca » (`etatPhrase`, DashboardSummary) ; sous 600 px, grille de deux chiffres sans filets (`.e-dash-row`, `.e-dash-nums`).
  - 4. En-têtes : la flèche ↕ d'une colonne non triée (`.e-sort-ic`) et le filtre des colonnes N° PJ, Projet, Arrivée, Tests, Fin prod, Départ (`More`, `.e-th-more`) n'apparaissent qu'au survol, au clavier ou quand ils agissent ; toujours visibles au doigt ; Pays, Chef, Gamme, État gardent leur filtre.
  - 5. Projet sur une ligne (ellipse, nom entier au survol) ; largeur par défaut 15 % (Tests 12 %) ; état non modifiable sur une ligne.
  - 6. Tests : même mois = « 17 → 21 déc » (`tStart`) ; sur une ligne quand il y a la place ; présence client / NOBO en pastilles de 24 px (plus `compact tiny`).
  - 7. La règle de l'écart du départ est dans la bulle de l'en-tête Départ.
  - 8. Téléphone : « Répartitions » prend la case libre de la grille des chiffres.
  - Correction : `paperStyle` (pageBackdrop.js) donne une taille / répétition / position par couche ; avec deux valeurs pour cinq couches, deux halos dorés se répétaient en carrés de 160 px (écran de connexion marron et rayé depuis la V734).
- Clés `localStorage` : aucune.
- Fichiers : `src/components/TableView.js`, `src/components/SharedUI.js`, `src/components/DashboardSummary.js`, `src/pageBackdrop.js`, `src/styles.css`.

## V738 — Gantt : légende complète, départ écrit une fois, téléphone en deux lignes
- Ce qui change (audit premium du Gantt, vue Retards — `GanttView.js` ; maquette `maquettes-design/v739-gantt.html` validée) :
  - 1. Téléphone (≤ 700 px) : barre en deux lignes (vues + « Aujourd'hui », puis période + « Filtres ») ; État, ⓘ, PJ, Par projet repliés derrière « Filtres » (`fOpen`, `.e-gantt-flt[data-open]`) ; l'année est masquée ; « Ctrl + molette » masqué au doigt (`.e-gantt-hint`, `hover: none`).
  - 2. Téléphone : colonne de 96 px (ex-124) = plaque du PJ et écart dessous ; le nom s'ouvre avec la fiche.
  - 3. Légende : « Rien de prévu ou atelier fermé » (hachures).
  - 4. Plus de « départ jj/mm » dans la colonne (le losange daté au bout de la barre suffit) ; en-tête « Projet » ; « sans date de départ » reste.
  - 5. Libellé de barre = l'étape (« Production »), plus l'état ; une tâche « Montage … » s'écrit « Production » (V661).
  - 6. Départ hors de la vue : bouton « mars → » au bord droit (ou « ← oct » à gauche) qui fait défiler jusqu'à la barre (`vw`, relu au défilement).
  - 7. Année en gris après la période (plus entre les deux sélecteurs) ; « Aujourd'hui » à côté.
  - 8. Aujourd'hui : trait d'encre fin (`T.ink900`, 35 %) et étiquette à filet sur fond de carte ; le rouge reste aux retards.
  - 10. Plus de barre de défilement en haut.
- Clés `localStorage` : aucune.
- Fichiers : `src/components/GanttView.js`, `src/styles.css`.

## V739 — Checklists et livret : OK lisible en sombre, animations de validation, livret modifiable pendant un contrôle
- Ce qui change (demande de Gabriel : « il manque les animations de validation et en mode sombre le OK est blanc », « le livret doit pouvoir être modifié en live ») :
  - OK / NOK choisis : texte `inkOn(fond)` au lieu de `T.onFill` (en sombre l'encre `T.ink900` est claire : texte blanc sur fond clair) — `CheckList.js` (`segBtn`) et `TestFiche.js` (`BookReader`, `seg`).
  - Animations (`validateFx.js`) : coche `checkOn` sur OK (clic ou touche O) ; rubrique devenue complète sans NOK = `e-fx-glowcard` sur sa ligne du sommaire ; checklist complète sans NOK = `validated({ big: true })` (étincelles + message) ; livret : coche sur OK, étincelles + message quand toutes les étapes sont validées sans problème ; éditeur : `savedAt` sur « Enregistrer le livret ». Jamais au premier affichage, rien si « réduire les animations ».
  - Livret pendant un contrôle (fiche de tests d'un PJ) : `Segmented` Lire / Contrôler PJ / **Modifier** pour les admins des tests (`canAdmin` et `bookApi`) ; `BookEditor` chargé à la demande (`lazyPage`) dans `BookStep` ; « Lire » revient au livret sur l'étape.
- Bêta : l'éditeur du livret (V731, 6 déc.) n'y est pas encore — dernier `deploy:beta` le 4 déc. (≈ V679) ; les images du livret ne sont jamais copiées en bêta (`betaCopy.js`, SKIP `testbook_img_`).
- Fichiers : `src/components/CheckList.js`, `src/components/TestFiche.js`, `src/components/BookEditor.js`.

## V740 — Tests : un référent et un suppléant pour chaque test FAT
- Ce qui change (demande de Gabriel : « un référent pour chaque FAT avec un suppléant, ex. Téva en référent sur la FAT 1 et Tristan en suppléant ») :
  - Tests › Catalogue : colonne « Référent · suppléant » (deux listes `selInk` / `e-sel`, testeurs triés ; le suppléant ne peut pas être le référent) ; champs `ref` / `sup` (id du testeur) sur chaque test de `planning/tests.catalog`, via `setTestPeople` (testPlan.js).
  - Checklist de tests d'une machine : « Référent X · suppléant Y » sous le nom du test (`peopleOfTest`, `testRows` rend `ref` / `sup`).
  - Galerie : la page Tests garde ses réglages en mémoire.
- Test : `src/testPeople.test.js`.
- Fichiers : `src/testPlan.js`, `src/testFiche.js`, `src/components/TestsTab.js`, `src/components/TestFiche.js`, `src/demo/demoPages.js`.

## V741 — Tests : livret, checklist de debug et checklist de tests en un seul parcours
- Ce qui change (maquette `maquettes-design/v743-livret-debug.html` validée : « Go pour le code ») :
  - Pièces communes `src/components/FlowParts.js` : couleur de famille (`famColor`, palette catégorielle sans le rouge), `Frise` (un segment par étape ou contrôle, cliquable jusqu'à l'étape en cours), `FlowRing`, `FamBars`, `FlowCrumb` (Livret › Debug › Tests › Signature), `FamDone` (carte « famille / rubrique terminée »), `Finale` (sceau, barre de 3 s, « Y aller maintenant », « Rester ici »), `Kbd`.
  - Checklists de debug et de tests (`CheckDialog`) : une page par rubrique, frise, contrôle en cours encadré, contrôles suivants grisés, rubrique suivante verrouillée tant que tout n'est pas renseigné (un NOK demande son problème, `itemDone`), carte « Rubrique terminée » puis rubrique suivante, ouverture sur la première rubrique à reprendre, anneau et avancement par rubrique à droite. Rien n'est verrouillé en consultation ni dans la vue « NOK ».
  - Livret (`BookReader`) : frise et sommaire par famille, pastilles OK / problème, numéro dans la couleur de la famille, carte de validation (OK / NOK, valeur lue si une valeur est attendue, `rows[id].val`), étape suivante verrouillée, carte « Famille terminée », page « Récapitulatif et signature » (`BookRecap` : étapes, familles, problèmes à suivre, nom, signature, confirmation), puis « Configuration finalisée » et ouverture de la checklist de debug (`onDone`). Signature : image dans `planning/testsign_<PJ>` clé `book` (signApi), nom et date dans `plans[PJ].book.signed`.
  - Fiche de tests (`TestDialog`) : livret signé → étape Checklist de debug ouverte d'office ; debug signée → « Continuer : checklist de tests → » (`autoOpen`, `onNext`). Bouton « Reprendre le livret · 2.1 MD050N ».
  - Éditeur du livret : blocs Graphique (`chart`), Validation (`check`) et Schéma (`sch` : boîtes, repères, textes, flèches, photo de fond ; on glisse les éléments) — `src/components/BookBlocks.js`, opérations dans `bookEdit.js`.
  - Galerie : le livret de démonstration a une famille « Mise en route » (schéma, graphique, validations).
- Test : `src/bookBlocks.test.js`.
- Fichiers : `src/components/FlowParts.js`, `src/components/BookBlocks.js`, `src/components/CheckList.js`, `src/components/TestFiche.js`, `src/components/BookEditor.js`, `src/components/DebugChecklist.js`, `src/components/TestsTab.js`, `src/bookEdit.js`, `src/styles.css`, `src/demo/demoData.js`.

## V742 — Calendrier : aujourd'hui en encre, jalons en mots, Semaines en bandes
- Ce qui change (maquette `maquettes-design/v744-calendrier.html` validée : « Go pour le code ») :
  - Aujourd'hui en encre (date soulignée, trait fin) dans le Calendrier et le Gantt des tâches : le rouge reste aux retards.
  - Trois états de tâche, les mêmes aux trois échelles et dans le Gantt des tâches : fait = gris et ✓, en cours = plein, à venir = pâle avec liseré (`opState`, `opLook`) ; légende `PhaseLegend states`.
  - Jalons écrits en mots avec leur date (`JalMark` : losange pour le départ, trait de couleur pour les autres) ; deux jalons trop proches sur une seule étiquette (« FAT client 19 déc · NOBO 20 déc »). Plus de carrés ▲ C N ◆.
  - Départ écrit une fois, dans le calendrier ; le premier événement après la partie visible est signalé au bord droit (« départ 28 déc → »), un clic y fait défiler.
  - Colonne : plaque, nom et étape du jour en mots (`stepOf` : « En tests », « Prêt à partir », « Arrive le 9 déc », « Packing le 10 déc »), aussi dans le Gantt des tâches.
  - Semaines : bandes continues sur les colonnes de semaines, une tâche écrite une fois avec ses dates. Mois : cases gardées (V660), mêmes états.
  - Barre : période affichée écrite (« Novembre – décembre 2026 »), aide « Faites glisser » dans le pied.
  - Téléphone : barre en deux lignes (échelle + Aujourd'hui, puis ‹ période › + Filtres), filtres repliés, colonne de 96 px (plaque + étape), Jours à l'ouverture.
- Fichiers : `src/components/CalendarMachines.js`, `src/components/GanttOps.js`, `src/styles.css`.
- Clé `localStorage` : `enogia_cal_scale` (inchangée ; ignorée à l'ouverture au téléphone).

## V743 — Liste : colonne « À surveiller » réservée aux achats, CdP ORC et admins
- Ce qui change (demande de Gabriel : « La colonne à surveiller dans liste doit être disponible uniquement aux achats, cdp ORC et admin ») :
  - `TableView` reçoit `canWatch` ; sans ce droit, la colonne `alertes` n'est ni affichée, ni proposée dans « Colonnes », ni comptée dans le repli automatique, et les cartes de téléphone n'ont plus les repères RAI / Achats (`CardMarks`).
  - `canWatch` (App.js) = propriétaire, admin (`isSuperAdmin()`) ou rôle de profil `achats` / `cdp` (Manager › Personnes, rôles et accès).
  - Galerie : la Liste est montrée avec le droit (compte admin).
- Fichiers : `src/components/TableView.js`, `src/App.js`, `src/demo/demoPages.js`.
- Pas de nouvelle clé `localStorage`.

## V744 — SAV : la reprise de l'historique ne remet que les lignes cochées
- Ce qui change (demande de Gabriel : « remet les ticket INT-053 et INT-054, ils ont été supprimés dans le passé ») :
  - `HistoryImport` (SavPage.js) : l'aperçu liste les tickets et interventions absents du Cockpit (n°, PJ, type, date, objectif), chacun avec sa case (tout coché par défaut, « Tout cocher » / « Tout décocher ») ; case « Reprendre aussi les projets du parc et l'équipe » ; le bouton dit combien de lignes reviennent. Seules les lignes cochées sont écrites (`api.merge`), rien de ce qui existe n'est écrasé (`historyPlan` inchangé).
  - Usage pour INT-053 / INT-054 : Google Sheets « [SAV] Tickets et interventions 2026 » › Fichier › Télécharger › Microsoft Excel, puis SAV › Reprendre l'historique (fichier SAV), « Tout décocher », cocher INT-053 et INT-054, décocher le parc, valider.
- Fichier : `src/components/SavPage.js`.

## V745 — Planificateur : aujourd'hui en encre, rien de coupé au bord, dates en mots
- Ce qui change (maquette `maquettes-design/v745-planificateur.html` validée : « Go pour le code ») :
  - Aujourd'hui en encre (règle V742) dans le Gantt et les Couloirs : trait fin, semaine en cours et jour soulignés (`TODAY_TXT`), plus de trait rouge ni de pastille.
  - Rien de coupé au bord : la partie visible de la frise est suivie (`vp`, `visL` / `visR`) ; un jalon ou une barre commencés avant la vue s'écrivent collés au bord avec « ← », le premier jalon après la vue s'écrit au bord droit avec « → » (clic = défilement jusqu'à lui). Couloirs : même règle pour les jalons et les barres.
  - Le n° de PJ n'est plus répété après le départ ; la durée n'est plus écrite dans la barre en plus de l'étiquette ; les jalons d'un PJ déplié portent leur date ; virgule décimale (`fmtDur`).
  - Tableau : rang du PJ (1, 2, 3…) au lieu du n° de ligne, n° de ligne en gris sur les tâches (saisie des liens), `PjPlate`, dates en mots (`fmtDay` : année seulement hors année en cours), chiffres en Satoshi tabulaires, colonnes resserrées ; « Prédécesseurs » devient « Commence après », écrit en mots (`predWords`, predecessors.js), la saisie garde « 2 ; 7SS+3j ».
  - Le Gantt et les Couloirs prennent la hauteur de l'écran (`useFitHeight`), la charge reste en bas.
  - Couloirs : jauge de charge des semaines légendée (pied), trait plus épais au-dessus de la capacité, aide dans la bulle ⓘ.
  - Fenêtre d'une tâche : dates en mots, heures arrondies, charge saisie avec une virgule, aide en une phrase sous le Début.
  - Liste : « Échelle » et « Aujourd'hui » masqués (ils n'agissent pas) ; l'en-tête compte les PJ affichés et dit combien sont masqués (slots libres, archivés, expédiés, recherche).
  - Téléphone (≤ 640 px) : lecture seule, une ligne par PJ (`PhoneList` : plaque, arrivée → départ, heures, jours ouvrés, état), puis la charge repliée.
  - Lien et saisie rapide en mots (« Commence après la fin », plus de FS / SS).
- Fichiers : `src/planner/PlannerGantt.js`, `src/planner/PlannerLanes.js`, `src/planner/Planner.js`, `src/planner/PlannerLoad.js`, `src/planner/predecessors.js`.
- Pas de nouvelle clé `localStorage`.

## V746 — Planificateur : colonne des PJ resserrée
- Ce qui change (demande de Gabriel : « améliore la vue en supprimant les espaces », capture de la colonne « PJ et tâches ») :
  - La poignée ⋮⋮ (priorité par glisser) passe dans la colonne N°, visible au survol ; la plaque suit directement la flèche.
  - La case de priorité (P n) n'occupe de place que si au moins un PJ affiché a une priorité ; sinon « Passer ses tâches en premier » dans le menu ⋯ du PJ.
  - Le nom du projet passe avant le S/N, qui se raccourcit en premier ; S/N à 12 px (règle V710, il était à 9,5 px).
  - Un jalon visible dont l'étiquette toucherait celle du bord droit la rejoint (« Arrivée 6 janv. · Départ 1 mars → »).
- Fichier : `src/planner/PlannerGantt.js`.
- Pas de nouvelle clé `localStorage`.

## V747 — SAV : la reprise n'efface plus rien, restauration depuis la sauvegarde
- Incident (V744) : une reprise sans ticket coché envoyait `tickets: {}` en `setDoc(…, { merge: true })` : Firestore remplace alors le champ entier par une carte vide (même chose pour les interventions). Tous les tickets ont été effacés.
- Correction : `cleanMerge` (src/savRestore.js, testé) retire toute carte vide avant une fusion ; appliqué dans `api.merge` du SAV (useAppData) et dans la reprise.
- Nouveau : SAV › « Restaurer une sauvegarde » (admins) lit le fichier `sauvegardes/cockpit-AAAA-MM-JJ.json.gz` (console Firebase › Storage, sauvegarde de 3 h, V713) dans le navigateur, montre les tickets et interventions absents aujourd'hui et ne remet que ceux-là (`restorePlan` : rien n'est écrasé, une intervention à la corbeille y reste ; dates `$t` remises en dates).
- Marche à suivre : 1) Restaurer une sauvegarde (fichier du jour) ; 2) Reprendre l'historique (export Excel du Google Sheet), Tout décocher, cocher les interventions voulues, décocher le parc.
- Fichiers : `src/savRestore.js`, `src/savRestore.test.js`, `src/useAppData.js`, `src/components/SavPage.js`.

## V748 — Fiche d'un PJ : départ écrit une fois, dates en mots, tuiles qui s'ouvrent
- Ce qui change (audit premium, maquette `v746-fiche-pj.html` validée : « Go pour le code ») :
  - Court repère d'état (44 × 4 px) en haut à gauche de la fenêtre au lieu du liseré sur toute la largeur (même signe que les cartes, V508) ; croix sans fond (V727).
  - Dates en mots dans toute la fiche (« 9 déc. », l'année si ce n'est pas l'année en cours) ; délais en mots (« dans 2 jours », « demain »).
  - Le départ ne s'écrit plus dans la ligne d'état (étape et avancement seulement) : la tuile Départ dit la date, le délai et l'écart à l'initial.
  - Tuiles Tests et RAI en défaut cliquables (« ouvrir » : page Tests, RAI) ; leurs lignes ne sont plus répétées dans « À traiter ». La tuile RAI dit « À faire » (plus « RAI à faire » sous le titre RAI).
  - Tuiles à filet, sans aplat (V728), valeur en Funnel 20 px, sous-texte entier (plus de « … »).
  - Dernier commentaire : filet à gauche, auteur et date relative dessous.
  - Pied : actions en mots, sans icône (Commenter, Déclarer un retard, Liste de colisage) ; seule « Ouvrir la fiche projet » reste pleine.
  - Téléphone (≤ 640 px) : gamme et pays sous le titre, croix sur la ligne du titre ; ruban sur une ligne (barres + « Packaging · étape 5 / 6 · ensuite le départ ») ; chiffres en lignes (libellé à gauche, valeur à droite) ; libellés courts (Retard, Colisage, Fiche projet) et pied collé en bas de la feuille.
- Fichiers : `src/components/RowDetail.js`, `src/styles.css` (classes `e-fiche-*`).
- Pas de nouvelle clé `localStorage`.

## V749 — SAV : restaurer les tickets depuis la copie bêta
- Pourquoi : pas de sauvegarde de nuit dans le Storage (la fonction V713 n'est pas déployée) ; la copie production → bêta (AppChrome, `betaCopy.js`) recopie `planning/sav` dans `planning/beta_sav`.
- Ce qui change : à côté de « Restaurer une sauvegarde », « Restaurer depuis la copie bêta » (admins, production seulement) lit `planning/beta_sav` sur le serveur et passe par le même aperçu (`restorePlan` : seuls les tickets et interventions absents reviennent, rien n'est écrasé). La date de la copie est affichée.
- Attention : ne pas relancer la copie production → bêta avant la restauration (elle écraserait la copie bêta par le SAV vide).
- Fichier : `src/components/SavPage.js`.

## V750 — SAV / MES : priorités P1 à P5 ; livret écrit sans fichier Word
- Ce qui change (demandes de Gabriel : « mettre P1 à P5 » pour les tickets SAV / MES ; « on ne veut plus mettre le fichier Word dans le livret, le modifier en live ») :
  - Tickets SAV / MES : priorité P1 (la plus urgente) à P5, comme les sujets CoTech (`PRIOS`, `prioOf`, `prioRank`, `isHighPrio` dans `src/savFlow.js`, testés). Les anciens tickets (`h` / `m` / `b`) se lisent sans réécriture : Haute = P1, Moyenne = P3, Basse = P5. Nouveau ticket : P3. « Haute priorité » devient « Priorité P1 ou P2 » (chiffres, KPI, cadran Tickets SAV ouverts de l'accueil). Import Excel : « P1 »…« P5 » reconnus, Haute / Basse repris.
  - Livret de configuration : « Écrire le livret » est l'action principale de Tests › Checklists › Livret, même sans livret (`EMPTY_BOOK`) ; l'import Word devient secondaire (« Partir d'un manuel Word… » / « Remplacer par un manuel Word… ») ; la fiche de tests d'un PJ ne demande plus d'importer le Word.
- Fichiers : `src/savFlow.js`, `src/savModel.js`, `src/savImport.js`, `src/components/SavPage.js`, `src/components/RoleHome.js`, `src/demo/demoData.js`, `src/components/ChecklistsView.js`, `src/components/TestFiche.js`, tests `src/savModel.test.js`, `src/savImport.test.js`.
- Pas de nouvelle clé `localStorage` ; aucune donnée réécrite en base.

## V751 — Tests : invitations aux bonnes dates
- Ce qui change (signalé par Gabriel : « quand on sélectionne une personne et une durée pour les tests et qu'on envoie une invitation, ça ne respecte pas les dates choisies ») :
  - Agenda d'un testeur (.ics, Tests › Par testeur) : chaque suite de jours d'un même PJ avait le même identifiant (`PJ-testeur`) ; l'agenda ne gardait que la dernière. L'identifiant porte maintenant la date de début (`PJ-testeur-AAAA-MM-JJ`).
  - Invitation Google Agenda (fiche de tests d'un PJ) : les jours sont aussi écrits dans la description (« Jours : du 7 déc. au 9 déc. »), au cas où l'application Agenda ouvre l'événement sans ses dates (Android).
- Fichier : `src/components/TestsTab.js`.
- Pas de nouvelle clé `localStorage`. Un agenda .ics déjà importé : le réimporter (les anciens événements gardent l'ancien identifiant, à supprimer à la main s'ils restent).

## V752 — Tests : livret versionné, étapes libres avec rappel
- Ce qui change (demandes de Gabriel : « la version Word déjà imbriquée partout pareil ; dès qu'on modifie sur 1 PJ, proposer si ça s'applique à tous les autres (versionning) » ; « passer à une étape suivante même si l'étape N n'est pas terminée, un émoji pour rappeler ; impossible de valider la configuration machine et le debug si tout n'est pas rempli ») :
  - Livret de configuration : un seul livret commun (`planning/testbook`, champ `v` = version commune, `top` = plus grand n° donné, `log` = journal des versions). Chaque enregistrement écrit aussi `planning/testbook_v<N>` (texte seul, les images restent dans `testbook_img_<clé>`) ; au premier enregistrement versionné, le livret actuel est gardé en V1.
  - Modifier le livret depuis la fiche de tests d'un PJ : « Enregistrer » demande (`askChoice`, nouveau dans `confirm.js`) « Appliquer à tous les PJ » (nouvelle version commune) ou « Seulement PJxxx » (version propre au PJ, `plans[PJ].book.v`). Le pied de l'éditeur dit quelle version on modifie ; la fiche dit « Livret commun, version Vn » ou « Livret Vn, propre à ce PJ » avec « Revenir à la version commune ».
  - Tests › Checklists › Livret : tableau « Versions du livret » (version, date, auteur, pour qui, changement calculé par `bookDiff`) ; « Lire », « Rétablir » (version commune) ou « Appliquer à tous » (version d'un PJ) = nouvelle version commune, rien n'est écrasé ; liste des PJ sur leur propre version avec « Remettre la version commune ».
  - Livret et checklist de debug : plus d'étape verrouillée ; une étape ou rubrique laissée incomplète derrière soi porte 📝 (`REMIND_EMO`, emoji.js) ; le récapitulatif du livret liste les étapes « À reprendre avant de signer ». Signature du livret : toutes les étapes validées (inchangé) ; signature du debug : bouton désactivé tant qu'il reste des lignes vides (contrôles, vibrations, fréquences), avec la raison.
- Règles Firestore : écriture de `testbook_v<N>` aux mêmes droits que `testbook` (propriétaire ou Admin de la page Tests) ; test ajouté (22 tests). **Déployer les règles avant le site** (`firebase deploy --only firestore:rules`, à faire par Gabriel).
- Fichiers : `src/bookVersions.js` (+ test), `src/components/BookVersions.js`, `src/useAppData.js`, `src/appDocs.js`, `src/confirm.js`, `src/components/BookEditor.js`, `src/components/TestFiche.js`, `src/components/TestsTab.js`, `src/components/ChecklistsView.js`, `src/components/CheckList.js`, `src/components/DebugChecklist.js`, `src/emoji.js`, `src/demo/demoPages.js` (galerie `tests-livret-versions`), `firestore.rules`, `rules-test/firestore.rules.test.js`.
- Pas de nouvelle clé `localStorage`.

## V753 — Tests : le problème s'écrit sous le NOK
- Ce qui change (demandé par Gabriel : « la zone commentaire du NOK sur le livret devrait être en dessous du NOK, elle devrait apparaître si on clique sur NOK et non sur le côté. La fiche à droite est inutile ») :
  - Livret en mode « Contrôler » : la zone « Problème constaté » (obligatoire sur un NOK) s'ouvre dans le cadre Validation, sous OK / NOK, et prend le focus après le clic sur NOK ; un commentaire déjà écrit reste visible au même endroit ; l'auteur et la date de la validation sont dessous.
  - Colonne de droite retirée (PJ, anneau, avancement par famille, raccourcis clavier, exports) : elle était déjà masquée sous 1 200 px, ce qui cachait la zone du problème sur tablette. Les exports restent dans la fiche de tests du PJ ; l'avancement est dans la frise et le sommaire.
- Fichier : `src/components/TestFiche.js`.
- Pas de nouvelle clé `localStorage`.

## V754 — Tablette : plus de bande blanche à gauche
- Ce qui change (signalé par Gabriel, photo de la tablette : « la bande qui est là quand je me connecte, pas présente sur la page de connexion », sur Chrome et l'appli Google) : la bande était le lien d'accessibilité « Aller au contenu » (`.enogia-skip`, 129 px de large, filet `--e-accent` de 2 px). Sur cette tablette, sa règle `position: fixed` de styles.css ne s'appliquait pas : le lien devenait un élément de la rangée `.enogia-shell` (flex), étiré sur toute la hauteur, et poussait le menu et la page de 129 px vers la droite. Sa position (`fixed`, `left: 12`, `top: -48`, `z-index`) est maintenant écrite sur le lien lui-même (App.js) ; l'apparition au clavier (`:focus`, styles.css) ne change pas.
- À vérifier après le déploiement : sur la tablette, recharger la page (vider le cache si la bande reste).
- Fichier : `src/App.js`.
- Pas de nouvelle clé `localStorage`.

## V755 — Onboarding RH dans les accès par page ; Réglages en lecture
- Ce qui change (signalé par Gabriel, compte d'un collègue : « quand il clique sur Onboarding il n'a aucune info à l'intérieur et quand il clique sur Réglages ça ouvre les fiches projets » ; « dans les accès par page je dois avoir toutes les sous-pages et pages, comme Onboarding RH ») :
  - Onboarding vide : la personne était dans la liste `access` de la page mais pas dans sa gestion (`params.gestion`), elle ne voyait que ses propres arrivées (aucune). Onboarding RH entre dans `ACCESS_PAGES` (rubrique Administration, sous-pages Arrivées, Parcours, Organigramme, Réglages ; Réglages réservé au niveau Admin, `ADMIN_SUBS`) ; niveau par défaut Masqué pour tous les rôles. Lecture = voir la page, Modifier = saisir, Admin = vue RH complète (toutes les arrivées, comme la gestion). La liste `access` de la page reste valable (données personnelles, règle V698).
  - Réglages → fiches projet : l'entrée Réglages du Manager s'affichait avec le seul niveau Lecture du Calendrier de production, alors que la page demande Modifier ; le Manager retombait sur Fiches projet. L'entrée n'apparaît plus qu'avec le niveau Modifier (ou pour le propriétaire).
- Règles Firestore : `onboarding` lu aussi par `canRead(id,'onboarding')` et écrit par `canWrite(id,'onboarding')`, sans pouvoir changer la liste `access` (propriétaire seul) ; test ajouté (23 tests). **Déployer les règles avant le site** (`firebase deploy --only firestore:rules`, à faire par Gabriel), puis régler le niveau du rôle de la personne dans Personnes et accès › Accès par page › Onboarding RH.
- Kit Onboarding RH régénéré (`npm run kit:onboarding`) : nouvelles props `gestion` et `tabs` de la page.
- Fichiers : `src/access.js`, `src/App.js`, `src/components/OnboardingRh.js`, `firestore.rules`, `rules-test/firestore.rules.test.js`, `kit-onboarding/`.
- Pas de nouvelle clé `localStorage`.

## V756 — Modifications plus lisibles ; référent des tests par machine
- Planning › Modifications (audit premium, maquette `maquettes-design/v750-modifications.html` validée, « go pour le code ») :
  - un seul en-tête (le PageHead du site) ; journal, résumé et tableau en blocs à filet ; publication choisie = trait d'encre à gauche et fond pâle ; « Plus ancienne comparaison conservée » seulement quand les 20 publications sont atteintes ;
  - résumé : « Publiée le 7 déc. à 16 h 38 par …, comparée à la version précédente », « 3 PJ modifiés : 2 départs repoussés, 1 avancé », puis « Départs : PJ901 +5 j, … » (départs seuls, chiffres dans la couleur du jugement) ;
  - les cinq tuiles deviennent un filtre en mots (`Segmented` : Tous, Départ repoussé, Départ avancé, Heures, Ajoutés ou retirés, avec leur nombre en gris) ; filtre, recherche et « Copier la synthèse » sur une seule barre ;
  - plaques de PJ (`PjPlate`) et nom du projet repris de la fiche quand la publication ne le porte pas ; écart = chiffre seul rouge / vert, dates en mots dessous ; cases sans changement vides ; « Voir › » remplacé par « Ouvrir » au survol (`e-act`) ; légende courte ;
  - téléphone : publication choisie dans une liste, une carte par PJ (Départ puis les autres étapes), recherche et copie en bas ; plus de tableau qui défile de côté.
- Tests (demandé par Gabriel : « pour savoir qui teste les machines, un référent des tests sur les tests de la machine et un suppléant au cas où ») : dans « Qui teste cette machine ? », deux listes « Référent des tests » et « Suppléant » (testeurs de la page ; le suppléant ne peut pas être le référent). Données `planning/tests.plans[PJ].ref` / `.sup` (id de testeur), lues par `peopleOfPlan`, écrites par `setPlanPeople` (src/testPlan.js, testé dans src/testPeople.test.js) ; affichés dans le sommaire de la fiche, l'en-tête du volet et la ligne repliée. Pas de changement de règles Firestore.
- Fichiers : `src/components/ChangesView.js`, `src/components/ChangesTable.js`, `src/testPlan.js`, `src/testPeople.test.js`, `src/components/TestsTab.js`.
- Pas de nouvelle clé `localStorage`.

## V757 — Tests : planning des bancs plus lisible
- Tests › Par semaine (audit premium, maquette `maquettes-design/v757-tests.html` validée, « Go pour le code ») :
  - « Modifier la page » passe dans la barre du haut (`BarTools`, prop `inBar` de `WidgetBoard` / `WidgetArrange`) ; la phrase d'explication ne reste que pour les non-administrateurs ; le compte des machines (« 2 machines en test · … ») suit le titre « Au banc maintenant » ;
  - une carte à filet par banc, avec son état en tête : « En retard de N jours » (losange), « Jour n sur m · fin des tests le … » ou « Libre jusqu'au … » ; référent et suppléant de la machine (`peopleOfPlan`), sinon ses testeurs ; dates en mots ; « dans N jours / semaines » ; plus de textes coupés ;
  - « Derniers résultats » : une ligne sous les bancs quand il n'y en a aucun ces 14 jours, sinon son cadran ;
  - planning des bancs : carte à filet, barres pâles à liseré (`softTone` : en cours or pâle, retard rouge pâle avec trait rouge, terminé plein, prévu en contour), légende assortie, aujourd'hui en encre (V742), plage en mots, infos « en retard de N jours » / « jour n sur m » / « prévu le … » ; au bord droit, la machine suivante s'écrit « PJ, date → » (clic = la frise y va), jamais par-dessus une autre barre ;
  - téléphone : ◀ / ▶ par semaine et la semaine jour par jour (`PhoneWeek`), une pastille par machine au banc.
- Cadrans (`WidgetBoard fine`, utilisé par `WidgetArrange` : Tests › Par semaine et KPI › Synthèse) : la grille passe au pas de 7 px (au lieu de 49), une case suit son contenu à 21 px près ; plus de bande vide sous une case.
- Fichiers : `src/components/TestsTab.js`, `src/components/WidgetBoard.js`, `src/styles.css`.
- Pas de nouvelle clé `localStorage`.

## V758 — Tests : Par testeur, Catalogue et Checklists plus lisibles
- Suite de l'audit de la page Tests (maquette `maquettes-design/v758-tests-suite.html` validée, « Go pour le code »). Principe commun : on lit d'abord, on modifie sur place ; les actions d'une ligne apparaissent au survol, au clavier et toujours au doigt (`e-act`).
- Par testeur (`TesterTimeline`) :
  - corrigé : une machine en retard restait hors de la vue (période finie) et son testeur était dit « libre » ; son dernier morceau s'étire jusqu'à aujourd'hui (comme le planning des bancs) et la ligne dit « PJ903-2 en retard de 8 jours » ;
  - barres du planning des bancs (`softTone`, PJ et gamme, « jour n sur m », « prévu le … », « en retard de N jours », texte court sur une barre de 1 ou 2 jours, détail dans la bulle) ; plus de police à chasse fixe ni de rond d'initiales ;
  - sous le nom : « 1 machine · libre le 11 déc. » ou « libre jusqu'au … » ; Agenda et Modifier au survol ; « sans e-mail » seulement dans la bulle de l'agenda ; retirer un testeur passe par `askConfirm` ;
  - « Sans testeur » avec le losange et « N machines à affecter », barres en contour « à affecter » ; « ＋ Ajouter un testeur » en bas de la liste (le champ s'ouvre sur place) ;
  - en-tête : « Testeurs », dates en mots, ‹ Aujourd'hui › comme Par semaine ; aujourd'hui en encre (date soulignée, trait fin, V742), fériés hachurés avec leur date ; légende et « Glissez une barre… » en bas ;
  - téléphone : la semaine de chaque testeur jour par jour (pastilles), ‹ › par semaine.
- Catalogue (`CatalogView`) : tableau en lecture (nom, objectifs en texte, « référent · suppléant » en mots, « à choisir ») ; un clic ouvre la ligne en modification (nom, objectifs, référent, suppléant, « Terminé », Échap = annuler) ; ↑ ↓ et « Retirer » au survol, retirer propose « Annuler » ; « Rétablir le modèle du fichier » dans le menu ⋯ (`askConfirm`) ; « ＋ Ajouter un test » en ligne de texte ; téléphone : une carte par test.
- Checklists (`ChecklistsView`) : sous-onglets `Tabs` ; checklist de debug en liste (contrôle, consigne en gris, « option, peut être sans objet »), une seule ligne modifiable à la fois (bascule `Chip toggle` « Contrôle optionnel ») ; titre de section renommé au clic ; ↑ ↓ et « Retirer » au survol (retirer un contrôle propose « Annuler ») ; « Enregistré » en texte, « Enregistrer » seulement quand il y a des modifications ; « Importer une checklist… » et « Revenir au modèle d'origine » dans ⋯ ; livret : sommaire dans le même cadre, « Remplacer par un manuel Word… » dans ⋯ ; fréquences : colonnes étroites, « Retirer » en texte, « Enregistré » en texte.
- Nouveau : `src/components/MoreMenu.js` (menu ⋯ des actions rares : fond plein, rayon 16, Échap, clic dehors, focus rendu).
- Pas encore fait : l'ordre par glisser (poignée ⋮⋮) du Catalogue et des Checklists ; l'ordre reste aux flèches ↑ ↓.
- Fichiers : `src/components/TestsTab.js`, `src/components/ChecklistsView.js`, `src/components/MoreMenu.js`.
- Pas de nouvelle clé `localStorage`.

## V759 — Commentaires plus lisibles
- Audit de la page Commentaires (maquette `maquettes-design/v759-commentaires.html` validée, « Go pour le code »).
- Demande lisible dans le fil : sous un message qui cite quelqu'un, `askLine` (src/commentThreads.js, testé) écrit « Camille Durand doit répondre d'ici jeudi 10 décembre », en rouge avec un losange et « en retard d'un jour » une fois passée, « Prise en charge par … », « Faite par … », « Refusée … » ou « Bien reçu par … » (réaction). Remplace la marque « @Nom » (`CommentMarks`, gardé pour la fiche projet).
- Liste : dates en mots (`whenWords` : heure aujourd'hui, « hier », jour de la semaine, « 18 nov. ») ; « vous attend d'ici jeudi » / « depuis hier » (`waitWords`, échéance la plus proche `myDueOf`) en violet ou en rouge, « N nouveaux » en encre, « privé » en ambre (plus de pastilles à point) ; les machines sans commentaire sur une seule ligne en bas ; fil choisi = fond pâle et trait d'encre à gauche.
- Fil : plus de ronds d'initiales ; jours en mots sur un filet (majuscule) ; messages posés en bas, 72 caractères par ligne ; message privé = trait ambré et « privé » (plus de fond) ; Réagir, Répondre, Supprimer (en mot) en `e-act` ; cartes à filet, rayon 12 (plus d'ombre).
- Saisie : « Masquer les privés » et « Privé » en interrupteurs (`Chip toggle`) ; « Envoyer à… » devient « Aussi sur d'autres PJ… » (`AlsoMenu` : menu au-dessus du lien, plaques, machines du même projet en tête, recherche au-delà de 8, Échap / clic dehors, sans « Tout sélectionner ») et les PJ choisis s'écrivent à côté avec × ; « Envoyer » désactivé explique pourquoi (bulle).
- `MentionPicker` (aussi dans la fiche projet) : plus de « Tapez @… » ni de « marquer traitée » (supprimé en V319) ; une ligne « Sam Petit la verra dans sa cloche, à faire pour [date] · Sans échéance » ; « Le chef de projet … est prévenu » sans ✓, seulement quand on écrit.
- `Reactions` : « Réagir » porte `e-act` (au survol dans un fil, toujours visible ailleurs).
- Téléphone : en-tête du fil sur une ligne (‹, plaque, client, « Fiche »), saisie et « Envoyer » sur une ligne, fil à la hauteur de l'écran (`useFitHeight`).
- Fichiers : `src/components/CommentsView.js`, `src/commentThreads.js` (+ test), `src/components/MentionPicker.js`, `src/components/Reactions.js`.
- Pas de nouvelle clé `localStorage`.

## V760 — Gantt CODIR plus clair
- Audit de la vue CODIR du Gantt (maquette `maquettes-design/v760-gantt-codir.html` validée, « Go pour le code »).
- Aujourd'hui en encre : trait fin et date soulignée dans l'en-tête des mois (plus de trait rouge, à l'écran comme dans le PDF ; V742).
- Machine déjà partie : barre et losange gris, « ✓ parti le 13 nov. » ; fabrication faite = plein, à venir = pâle avec liseré (lisible en sombre).
- Frise : du mois précédent à un mois après le dernier départ, 6 mois au moins, 12 au plus (`codirSpan`) ; mois en trait très pâle, début de trimestre plus marqué ; « Départs du 4e trimestre 2026 · 5 machines ».
- Chiffres : « Départs ce trimestre 4 · et 1 déjà partie », « Départs à venir 7 · jusqu'au 2 mars » (`codirStats`, testé ; une machine partie ne compte plus dans les départs à venir).
- Barre d'outils : « Masquer les clients » en interrupteur (`Chip toggle`) à droite, « Exporter en PDF » en lien, « Présenter » en action principale ; carte à filet, rayon 12 (plus d'ombre) ; légende dessinée (le PDF reprend les mêmes repères).
- Téléphone : une liste par trimestre (nom, pays · gamme, « départ 10 déc. » ou « ✓ parti le … », barre d'avancement `codirDone`) ; Présenter et PDF réservés à l'ordinateur.
- Fichiers : `src/components/GanttCodir.js` (+ `GanttCodir.test.js`).
- Pas de nouvelle clé `localStorage` (`enogia_codir_hide` inchangée).

## V761 — Gantt des tâches plus lisible
- Audit de Planning › Gantt › Tâches (maquette `maquettes-design/v761-gantt-taches.html` validée, « Go pour le code »).
- Barre de synthèse d'un PJ : même forme que ses tâches (fait gris, en cours plein, à venir pâle avec filet) ; plus de libellé en italique sous la barre d'un PJ déplié (un PJ replié garde ses libellés, droits, seulement s'ils tiennent).
- Tâche finie : ✓ devant son nom, à gauche et sur la barre ; `opLook` ajoute un filet aux tâches faites (visible en sombre ; vaut aussi pour le Calendrier).
- Dates en mots : « ✓ fini le 25 nov », « jusqu'au 10 déc » (en gras pour la tâche du jour), « 11 déc → 12 déc » pour la suite (`taskWhen`, testé).
- Départ : losange daté au bout de la barre (« Départ 10 déc », « ✓ parti le … » en gris), pointillés entre la fin de la dernière tâche et le départ ; près du bord droit, l'étiquette passe à gauche du losange. Arrivée, FAT, NOBO : épingles sur deux rangées sans chevauchement.
- Barre d'outils : modes à gauche ; à droite Week-ends (vue Jours), échelle en petit `Segmented`, « Aujourd'hui » en lien, filtres ; « Tout replier » en tête de la colonne « PJ et leurs tâches » ; phrase d'aide du pied retirée (bulles) ; carte à filet, rayon 12.
- Téléphone : une carte par PJ (plaque, client, étape, ◆ départ), ses tâches en liste avec la barre d'avancement de la tâche du jour.
- Fichiers : `src/components/GanttOps.js` (+ `GanttOps.test.js`), `src/components/CalendarMachines.js` (`opLook`).
- Pas de nouvelle clé `localStorage`.

## V762 — Fiche d'un PJ : les infos de la Liste pour les autres
- Demande de Gabriel : dans la fiche d'un PJ (pop-up de la Liste, du Gantt, du Calendrier et de l'accueil), seuls les chefs de projet ORC et les admins voient tout ; maquettes `maquettes-design/v762-fiche-lecture.html`, `v762a`, `v762b`, `v762c` ; choix A1 / B3 / C1.
- `src/ficheAccess.js` (+ test) : propriétaire, admin ou CdP ORC nommé sur le PJ = fiche complète ; rôle `cdp` = fiche complète avec le bandeau « PJ de X · vous le voyez en entier parce que vous êtes chef de projet » ; rôle `atelier` = vue Liste + « Jours de production » + « Signaler un problème » ; tous les autres (direction non admin comprise) = vue Liste.
- Vue Liste : en-tête, étape et ruban inchangés ; dates de la Liste en tuiles à filet (arrivée, début de production, tests, fin de production « faite », départ avec « dans N jours » et l'écart à l'initial) ; contact du chef de projet ORC ; plus de tuiles tests / RAI, d'« À traiter », de voyants, de dernier commentaire ni d'onglets (sauf Commentaires quand une notification y mène).
- « Poser une question à X » / « Signaler un problème » : saisie dans la fiche (`AskBox`), envoyée comme commentaire du PJ (le chef de projet est prévenu), sans montrer le fil. « Commenter », « Déclarer un retard » et « Liste de colisage » restent à la fiche complète.
- Téléphone : dates sur deux colonnes, départ sur toute la largeur.
- Fichiers : `src/components/RowDetail.js`, `src/ficheAccess.js` (+ `ficheAccess.test.js`).
- Pas de nouvelle clé `localStorage`.

## V763 — Turbines plus lisibles ; Transport des Achats
- Audit de Turbines (maquette `maquettes-design/v763-turbines.html` validée, « Go, les deux »).
- Production (kit de Jérémie, `ProdTurbines.js`) : cartes à filet (rayon 12, plus d'ombre), chiffres de l'accueil libellé au-dessus et sur toute la largeur, injecteurs « MT11 vierge » / « MT11 · 3 bouchages sur 12 », « Modifier la page » / « Terminer » pour les flèches d'ordre (Accueil, Planning, Stock), gamme en Segmented, sous-onglets qui ne se chevauchent plus au téléphone, frise datée en mots (« aujourd'hui 8 déc. »), aujourd'hui en encre, attente d'arbre et arbre manquant hachurés gris, « ◆ Arbre manquant » ; charge : semaines en mots, plus de « 0 h », 100 kW / 20 kW aux couleurs du thème (sombre) ; planning : repères sans fond rose, Appro / CQ / NC sur une ligne quand tout est vide ; Stock : deux colonnes. Kit régénéré (`npm run kit:jeremie`).
- Besoins Prod et SAV (`TurbinesHub.js`) : Export Excel, CR, Projets installés, Tableau des configurations, Attributions des mails, Besoins clos dans ⋯ (`MoreMenu`) ; légende en ligne sous la barre ; carte à filet, trait rouge en tête pour un retard ; date en mots (année seulement si autre que l'année en cours) ; « ◆ 55 j de retard » ; logements vides pointillé gris « Choisir » ; « aucune pièce posée sur 3 », barre d'avancement à partir de la première pièce.
- Fiche d'un PJ (demandé : « rajouter cette partie dans la pop-up CdP et admin ») : les dates de la Liste s'affichent aussi dans la fiche complète ; la tuile Départ de la fiche complète est retirée (elle est dans les dates), restent Tests et RAI.
- Achats / Appro (signalé : « l'onglet transport ne s'ouvre plus ») : `achats.transport` manquait dans `ACCESS_PAGES`, donc le garde d'App renvoyait vers le premier onglet permis ; ajouté (niveau de la page par défaut), et Transport ajouté au menu des Achats.
- Fichiers : `src/components/ProdTurbines.js`, `src/components/TurbinesHub.js`, `src/components/RowDetail.js`, `src/access.js`, `src/App.js`, `kit-jeremie/`.
- Pas de nouvelle clé `localStorage`.

## V764 — Ressort en fin de défilement
- Demandé : « quand on défile sur des listes, un système de ressort quand on arrive à la fin » ; « Oui, sur les listes ».
- `src/overscroll.js` (`installOverscroll`, appelé dans `src/index.js`) : écoute la molette (passive) ; quand la zone qui défile sous le pointeur est au bout et qu'aucun parent ni la page ne peut plus défiler dans ce sens, son premier enfant glisse de `rubber(…)` (résistance croissante, 56 px au plus) puis revient en 240 ms (`--e-dur-menu`, `--e-ease`) 140 ms après le dernier cran.
- Pas sur Mac / iPhone / iPad (le navigateur le fait déjà), pas au doigt, rien si « réduire les animations » ; un contenu déjà transformé par la page n'est pas touché ; `data-no-spring` sur une zone pour la refuser. La page elle-même n'est pas concernée.
- Fichiers : `src/overscroll.js` (+ `overscroll.test.js`), `src/index.js`.
- Pas de nouvelle clé `localStorage`.

## V765 — Production ORC plus lisible
- Audit de Production ORC (maquette `maquettes-design/v765-production-orc.html` validée, « Go, comme proposé » : radars dans la bulle du nom, ordre des caisses par ⋯, carte « Prochainement » retirée).
- Tous les écrans (`src/prodorc/*.js`) : cartes à filet (rayon 12, plus d'ombre), fenêtres pleines (rayon 20, ombre), boutons secondaires sans fond.
- Nouveau `src/prodorc/OrcMore.js` : menu ⋯ des actions rares, sans `document` (voile transparent, Échap) — utilisé par Planning (Écran TV, Équipe, Compétences, Annuler la planification automatique), Caisses (monter, descendre, supprimer) et VSM (export SVG).
- Montage : deux colonnes, plus de carte « Prochainement » ni de bouton « Tableau de bord », En cours / Historique soulignés, « Commencé le 8 déc. par … · 1 point sur 4 », pourcentage à droite, corbeille au survol (`e-act`).
- Tableau de bord : `KpiBand` (8 chiffres, 4 colonnes à filets), `Rule` repliée (« Règle de calcul »), mois en onglets soulignés, « À traiter » en liens (« Voir le stock », « Voir le planning ») avec trait rouge en tête pour l'urgent.
- Planning : « Planifier la semaine » seule action pleine, respect du jour coloré et règle dans ⓘ, aujourd'hui = date soulignée et filets d'encre, charge en encre, nom du technicien = bouton vers les compétences (bulle = niveaux).
- Stock : filtres d'état en onglets soulignés avec leur nombre, familles en liste déroulante, vue Liste / À commander / Kanban en segmenté, Imprimer / Modifier au survol, « Scanner un bac » en dernier.
- Caisses : `Chip` = point (losange si mauvais) + mot, `fdO` en mots, « N j de retard », trait rouge en tête des caisses en retard.
- Requêtes et andon : chiffres Andons ouverts, Temps de réaction du jour, Composants manquants, Jours bloqués ; andon avec trait de sa couleur et losange ; date des manquants en mots, champ ouvert d'un clic ; « Marquer reçu ».
- À l'atelier : colonne Phase (Production, Tests, Packing — `ETAT_LABEL`), dates en mots ; Arrivées en tableau avec en-têtes ; Tâches : saisie avec Entrée, « + PJ », croix au survol.
- `PlanSwitch` (toutes les pages) : nombre d'un onglet en gris, rouge en gras pour `badgeBad`. Cloche de Production ORC sans cadre. Galerie : réglages de la page seulement sous l'onglet Réglages (comme le site).
- Fichiers : `src/components/ProdOrc.js`, `src/prodorc/{Montage,Dashboard,Planning,Stock,Caisses,Terrain,Vsm,OrcMore,Atelier,Cond,Step3D,TimeCorr}.js`, `src/components/PlanSwitch.js`, `src/demo/demoPages.js`, `kit-orc/`.
- Pas de nouvelle clé `localStorage`.

## V766 — Achats / Appro plus lisible
- Audit d'Achats / Appro (maquette `maquettes-design/v766-achats.html` validée, « Go, comme proposé » : A scopes affichés en casse normale, B liste d'adresses des Réglages retirée, C Synthèse en un seul tableau groupé).
- Page du kit du responsable achats (`src/components/Achats.js`, entre DÉBUT / FIN PAGE) : nouvelles briques locales `fd` en mots (année seulement à plus de six mois), `pl` (pluriel), `scN` (scope en casse normale à l'affichage), `NOTE` (note sans fond, trait en tête), `lnk` / `gbtn`, `AchMore` (menu ⋯ sans `document`) ; `CARD` à filet rayon 12 sans ombre ; `Pill` = point + mot (losange pour un retard) ; repère de la liste sans fond.
- Projets : tableau d'une fiche resserré pour tenir à 1440 px (statut toujours visible), champ de décalage retiré du tableau (il reste dans la fenêtre de la ligne), Affecter / Changer la PO et ＋ Sous-ligne dans ⋯, ligne en retard = trait rouge en tête ; en-tête : ＋ Ligne sans cadre, Modifier la fiche / Options machine / Verrouiller dans ⋯ ; écart d'arrivée avec l'ordo une seule fois avec le lien « Reprendre la date de l'ordo » ; bandeaux en notes sans fond ; scopes absents en une ligne.
- Synthèse Appro : un seul tableau, lignes de groupe par scope (compteurs), filtres Tout voir / À commander / À livrer / Livrées en onglets soulignés avec leur nombre, filtres et tri de colonne une seule fois (filtre Scope ajouté).
- Transport : statuts en onglets soulignés, Pick-up et Arrivée en mots sur deux lignes, statut = point + liste sans cadre, livraison prévue en texte (modifiable par « Modifier »), « Composants sans PO » et « transports non gérés » dans ⋯, règle de calcul repliée sous le tableau.
- Configuration : # au lieu des flèches, Monter / Descendre / Renommer / Supprimer dans ⋯ (Supprimer séparé, en rouge, expliqué s'il est désactivé), explication repliée, scopes en casse normale. PO : recherche et liste sans police mono, livraison passée en « N j de retard ». Fournisseurs : « Modifier » sans cadre. Articles / Nomenclatures : import et actions rares dans ⋯. Réglages : plus de liste d'adresses ; l'accès se règle dans Personnes et accès › Accès par page (le champ `access` du document reste lu par App en repli).
- Clé `localStorage` : `enogia_achats_synth` accepte aussi `livree`.
- Fichiers : `src/components/Achats.js`, `kit-achats/`.

## V767 — Photos en direct dans la RAI ; retour entre les pages
- Demandé : « rajouter la possibilité de prendre des photos en live pour remplir la RAI » ; « quand je clique sur une machine du parc SAV, ça doit m'ouvrir son passeport ORC » ; « toujours mettre en place un retour en arrière quand il y a passage d'une page à une autre ».
- RAI : bouton « Photos en direct » (outils de la RAI, si l'on peut modifier) → `RaiLiveCam` (nouveau, chargé à la demande) : `getUserMedia` caméra arrière, points = plaques (Identification, sans les composants retirés) puis constats (Inspection visuelle), départ sur le premier point sans photo de la pièce ouverte ; chaque photo passe par `shrinkImage` puis `api.uploadPhoto` (step « rai », shot, ref = id du point, note « Prise en direct ») ; « Passer ensuite au point sans photo » ; caméra refusée ou absente → message et « Choisir une photo » (appareil photo du téléphone ou fichier). Fond du viseur = `T.navy900`.
- SAV › Parc : `onOpenPass` (App : `reopenPass(pj)`, Manager › serie, `setNavBack` « Parc SAV » qui rouvre l'onglet Parc) ; la fiche du parc s'ouvre par « Modifier » (`e-act`).
- App : retour automatique — tout changement de `view` hors menu, palette, bouton Retour, Précédent du navigateur et redirections pose `navBack` { auto, label = nom de la page d'avant (`viewLabel`), mgrTab } ; un retour posé par la page est gardé ; rien entre deux vues du Planning.
- Fichiers : `src/components/RaiLiveCam.js` (nouveau), `src/components/RaiView.js`, `src/components/SavPage.js`, `src/App.js`.
- Pas de nouvelle clé `localStorage`.

## V768 — RAI par famille ; code machine
- Maquettes `maquettes-design/v768-rai.html` et `v768b-rai-modele.html` validées (« Go, comme proposé ») ; la carte d'Identification ne change pas.
- RAI : `raiSection` renvoie `so` et sort les S.O. du total (`raiTiles` : `by[id].so`) ; carte S.O. hachurée et grisée ; Inspection en tuiles de familles (`rai2-fnav`) + bandeau de la famille ouverte (`rai2-band`) ; Documentation et Qualité par famille (`rai2-dl`, préfixe avant « · ») ; « Relancer » seulement sur un manquant ; tournée, import et PDF dans `MoreMenu` ; « Aller aux signatures » plein seulement quand tout est contrôlé.
- Photo d'un élément : toucher sa tuile ouvre `RaiLiveCam` sur ce seul point (`openOne`, sans ◀ ▶) ; repli sur la prise de photo du navigateur sans caméra.
- Album photo par moment (`PHOTO_STEPS` : `when`, `old` pour montage méca / élec et SAV, `albumSteps`) : plus de photo de montage demandée hors de la RAI.
- Signatures : `sign(…, proxy)` → `proxy: { why }`, « Absent ? » (qui peut modifier) → motif → « Signer à sa place » ; PDF : « (à la place, absent · motif) ».
- SAV : `acceptDemande` garde `by` / `byAt` sur l'intervention ; « Demandée par » dans la fenêtre d'une intervention ; barre de demande en attente : « Demande de X » pour tous.
- Code machine : `src/machineCode.js` (testé) + `src/machineCodeOf.js` (fiche d'abord, sinon configuration machine par `cfgFallback`) ; choix ajoutés à la fiche (`DESIGN_FIELDS` : fluide, normes, vannesBC, special) ; variateur (+ Yaskawa, KEB, Mavel, résistances de freinage) et PLC (5 modèles) dans la configuration machine ; code à la main = `L.code = { v, by, at }` ; `MachineCodeBox` en tête des tuiles de la fiche (`.lt-code`), dans la case « Quoi ? » du dossier, dans les Informations et le PDF de la RAI et dans le PV de tests (`machinesCache`).
- Reste pour la V769 : « Modifier la RAI » par gamme (versions, à qui appliquer).
- Fichiers : `src/rai.js`, `src/raiTiles.js`, `src/photos.js`, `src/components/{RaiView,RaiLiveCam,PhotosView,SavPage,MachineCodeBox,LaunchTiles,LaunchBoard,PassportBook,PassportFull,TestsTab}.js`, `src/{savModel,launchFab,passport,machineCode,machineCodeOf,testReport,useAppData}.js`, `src/styles.css`, `src/App.js`.
- Pas de nouvelle clé `localStorage`.

## V769 — Modifier la RAI ; ressort plus doux
- Suite de la maquette v768b validée (« Go, comme proposé » : D une RAI commencée suit le changement, une RAI signée jamais ; E un point qui demande N photos reste à faire sans elles ; F propriétaire et admins).
- Nouveau document `planning/raiModel` = { top, log, all: { v, m }, g: { [gamme]: { v, m } }, snaps: { [v]: m } } (`src/raiModel.js`, testé) ; règle Firestore : écriture propriétaire ou Admin sur Planning / Projets, lecture par tous (test dans `rules-test`) ; exemptions d'index `snaps`, `g`, `all` (`firestore.indexes.json`). **À déployer avant le site : `firebase deploy --only firestore:rules,firestore:indexes`.**
- Lecture : `useMachines` s'abonne aussi à `raiModel` (`setRaiModelDoc`) ; `raiSections` suit le modèle résolu (`raiModelOf` : RAI propre au PJ ou figée → gamme précise → gamme de base → toutes → modèle du code) ; les groupes portent leur clé d'origine (les composants ajoutés à un PJ restent dans leur famille renommée).
- `sign()` fige le modèle quand tout le monde a signé (`R.model = { v, m, frozen }`), le libère si une signature est retirée ; un modèle propre à un PJ = `R.model` (« Revenir au modèle commun »).
- `raiSection(R, sec, pics)` / `raiTileStats(R, gamme, pics)` : un point qui demande N photos (`photos`) n'est compté fait qu'avec N photos (réservoir : 2).
- `src/components/RaiEditor.js` (chargé à la demande) : pages et familles à gauche, points en lignes qui s'ouvrent une à une, « Enregistrer… » → toutes les gammes / ces gammes / seulement ce PJ, note de version, journal « Versions ».
- Ressort : `src/overscroll.js` — cible + ressort critique (`springStep`, `RESP_PULL` 0,11 s, `RESP_BACK` 0,42 s) animé par `requestAnimationFrame`, plafond 48 px.
- Fichiers : `src/{raiModel,rai,raiTiles,useAppData,appDocs,overscroll}.js`, tests, `src/components/{RaiEditor,RaiView}.js`, `src/demo/demoPages.js`, `firestore.rules`, `firestore.indexes.json`, `rules-test/firestore.rules.test.js`.
- Pas de nouvelle clé `localStorage`.

## V770 — Ressort seulement en bas
- Demandé : « pas d'effet ressort vers le haut, uniquement en bas ». `src/overscroll.js` : un geste vers le haut en haut d'une zone ne l'étire plus (un étirement en cours en bas revient en place).
- Fichiers : `src/overscroll.js`. Pas de nouvelle clé `localStorage`.

## V771 — SAV / MES plus lisible
- Maquette `maquettes-design/v771-sav.html` validée (« Go, comme proposé » : A chiffres clés seulement sur Tickets, B frise sur la semaine en cours, C phrase si l'affectation est vide).
- Tickets : `Kpi` sans rond d'icône, en bande (`.e-sav-kband`, filets) ; au téléphone deux chiffres + une ligne (`.e-sav-kline`) ; `PrioPill` / `TypePill` (point + mot, P1 losange rouge, P2 ambre, P3 à P5 gris, type en gris) ; avancement « 4 / 7 · étape » ; « ＋ Nouveau ticket », « ＋ Intervention sur site », « ＋ Projet du parc » dans l'en-tête de leur tableau, « Types de ticket » / « Types de fournitures » dans ⋯ (`MoreMenu`).
- Fiche d'un ticket : étape en cours = trait d'encre (plus de fond ambre), étapes faites cochées à l'encre, « Commenter » au survol (`e-act`), nombre de commentaires seulement s'il y en a ; « Passer à : … ».
- Dates en mots partout dans la page (`fd`, `fdd`, `fspan` : « du 9 au 11 déc. »), l'année seulement hors année en cours.
- Planning des équipes : aujourd'hui en encre (date soulignée, deux traits) dans l'en-tête et les lignes ; ouverture sur le lundi de la semaine en cours ; « ＋ » de la ligne Demandes au survol (`.e-sav-add`) ; barres sur deux lignes (PJ / site) ; en sombre, barre plus claire et texte foncé ; légende courte + « Comment faire ? » (`HowTo`) ; Équipe et Disponibilités dans ⋯ et en lien ; demandes en attente = trait ambre, une seule action pleine (`firstAct`), « Refuser » sans cadre.
- Disponibilités : interrupteurs (`Chip toggle`), état du jour en mots, « Non dispo ou congés » au survol, règle de réservation dans « Comment ça marche ? », aujourd'hui en encre.
- KPI : « depuis le 1 janv. », phrase quand personne n'est allé sur site (avec les jours prévus), graphiques en encre (pas de bleu / orange), « par type » en une ligne quand chaque type vaut 1, mois vides du début retirés.
- Parc : dates en mots, aide de la carte dans « Comment faire ? », plus de « ville non saisie ».
- Pas fait : liste de la semaine au téléphone pour le planning (la frise reste, ouverte sur la semaine en cours), tickets en cartes au téléphone (le tableau défile).
- Fichiers : `src/components/SavPage.js`, `src/styles.css`. Pas de nouvelle clé `localStorage`.

## V772 — Projets plus lisible
- Maquette `maquettes-design/v772-projets.html` validée (« Go, comme proposé » : A voyants en liste légère, B S/N et états en lecture avec ligne qui s'ouvre, C au téléphone le projet se choisit en haut de la fiche).
- Point de la semaine (`WeeklyPoint.js`) : bandeau de la semaine sans fond, trait ambre tant qu'elle n'est pas validée, étapes en mots (✓ en gris) ; voyants en liste à filets (plus de bloc marine), « à renseigner » ; chiffres clés en bande (`.enogia-kpi4`, filets) ; jalons : écart en chiffre (gris, rouge s'il est mauvais), jalon en cours cerclé à l'encre, liste verticale au téléphone (`.wp-rail-v`) ; « Ce qui a bougé » passe à la ligne, sources au survol ; Livrables produit en chiffre + phrase.
- Dates en mots : nouveau `src/dateWords.js` (testé) repris par `WeeklyPoint`, `DelayTrack`, `LivrablesProduit`, `FicheContrat`.
- Fiche (`ManagerFiche.js`) : état en `Pill` point + mot, « S/N à saisir » en gris, « Rapport » seul + `MoreMenu` (CODIR, Sur plusieurs projets…), plus de pseudo-onglet du n° de PJ, « À compléter » en trait ambre, Fiche projet en 4 colonnes (`.enogia-g4` : 2 sous 1 100 px, 1 sous 480 px) ; liste : `Chip toggle` (Expédiées, Slots libres, Regrouper), « N en retard » en texte rouge, commentaires / retards expliqués au survol ; au téléphone (< 600 px) la liste disparaît et un choix du projet (`.enogia-pjpick`) s'affiche en haut de la fiche.
- `ManagerPanel.js` : « Fiche plein écran » et « Aller à… » sans cadre (ghost).
- S/N et états (`Series.js`) : `ReadRow` en lecture (clic = la ligne s'ouvre, une seule à la fois, « Fermer »), « Garder » en lien, compteur en gris, « Seulement les manquants » en interrupteur, « Attribuer les S/N (n) » action pleine, `MoreMenu` (Coller une liste, Gérer les états).
- Historique (`DelayTrack.js`) : « Supprimer » en `e-act` (confirmation inchangée), étiquettes de la frise à filet gris, la couleur reste sur le point. `KpiRow` accepte `band` (Livrables produit) ; « Livré » = case pleine (`role="checkbox"`).
- Fichiers : `src/components/{WeeklyPoint,ManagerFiche,ManagerPanel,ManagerParts,Series,DelayTrack,LivrablesProduit,FicheContrat}.js`, `src/dateWords.js` (+ test), `src/styles.css`. Pas de nouvelle clé `localStorage`.


## V773 — CoTech plus lisible
Maquette v773 validée (« Go, comme proposé » : A cartes au téléphone, B décision en un seul choix, C date de séance au clic).
- Fiche d'un sujet (`TopicDialog`) : `Segmented` « Décision » (À présenter · GO · NO GO · Renvoyé, tampon sur GO), Priorité et Séance en `selInk`, `MoreMenu` (Clore le sujet, Remettre « À valider ») ; la slide (`SlideCard`) montre la décision en lecture ; « ＋ Confier une action » ouvre le formulaire.
- Sujets : `StPill` / `PrioPill` (point + mot, sans émoji), en-têtes de séance en mots (`fdw`), « PowerPoint de la séance » en `e-act`, aide repliée dans `HowTo` ; au téléphone (< 600 px) `.ct-table` cède la place à `.ct-cards` (cartes par séance).
- Séances : une carte, une ligne par séance (`.ct-ses`), date en bouton qui ouvre un champ (`dateEd`), `MoreMenu` (Changer la date, Retirer la séance). À valider : trait ambre, Valider seule action pleine. Actions : chiffres en bande `.ct-kband`, règle dans `HowTo`, retard = trait rouge.
- `Tabs` (SharedUI) : nombre en gris, rouge seulement pour `warn`. `HowTo` passe de SavPage à SharedUI.
- Fichiers : `src/components/{CotechPage,SharedUI,SavPage}.js`, `src/styles.css`. Pas de nouvelle clé `localStorage`.


## V774 — Mail à chaque demande ; ticket d'une intervention
- **Mail à chaque demande** (demandé : « quand il y a une demande pour une personne dans Cockpit, lui envoyer un mail pour qu'il l'ait dans sa boîte Gmail ENOGIA ») : fonctions serveur `mailDemandesCommentairesProd/Beta` (écriture de `planning/comments`) et `mailDemandesRaiProd/Beta` (écriture de `planning/machines`, actions de RAI). Calcul dans `src/askMail.js` (testé, copié dans `functions/shared/askMail.mjs` par `node scripts/sync-functions.js`) : nouvelle demande, destinataire ajouté ou relance → un mail par adresse @enogia.com ; rien pour une demande créée (ou attribuée) il y a plus de 3 jours, ni pour une demande faite ou refusée ; 20 mails au plus par écriture. Mêmes secrets que la fiche du lundi (`MAIL_USER`, `MAIL_PASS`).
- Arrêt : `planning/digest.instant = false` (production). Bêta : seulement si `planning/beta_digest.instant = true` (la copie production → bêta n'écrit à personne).
- Action de RAI : `setAction` note `whoAt` quand la personne change (`src/raiAction.js`), lu par `allDemandes`.
- **À déployer** : `firebase deploy --only functions` (en plus du site).
- **SAV / MES** : « Ticket lié » d'une intervention par `ticketChoices` (`src/savFlow.js`, testé) : tickets du même projet (n° avant le premier tiret, SAV411 = PJ411) dans « Ce projet », puis « Autres projets », libellé n° · PJ · objet ; le ticket lié reste proposé s'il a disparu. Avant, seuls les tickets au n° de PJ identique s'affichaient.
- Fichiers : `src/askMail.js` (+ test), `src/demandes.js`, `src/raiAction.js`, `src/savFlow.js`, `src/savFlowChoices.test.js`, `src/savModel.js`, `src/components/SavPage.js`, `scripts/sync-functions.js`, `functions/index.js`, `functions/shared/*.mjs`. Pas de nouvelle clé `localStorage`.
