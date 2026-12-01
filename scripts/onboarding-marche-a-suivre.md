# Page « Onboarding RH » — marche à suivre

Le responsable RH fait évoluer le fond de la page sur son Claude. Gabriel garde la forme du site et intègre ses retours. Le fonctionnement est le même que pour les pages Achats / Appro et Production ORC.

## 1. Mise en route (Gabriel, une fois)

1. **Publier les règles Firestore** : console Firebase › Firestore › Règles, coller le contenu de `firestore.rules` du dépôt, puis Publier.
   - Les lignes `onboarding` sont nouvelles.
   - Seuls le propriétaire et la liste « Accès à la page » lisent ces données.
   - Sans cette publication, la page ne s'enregistre pas.
2. **Déployer** le site : `npm run deploy:beta` pour essayer, puis `npm run deploy`.
3. Ouvrir **Administration › Onboarding RH › Réglages** et saisir l’adresse @enogia.com du responsable RH dans « Accès à la page ».
   - Il voit alors la page dans son menu et peut la modifier.
   - La liste d'accès vous reste réservée.

## 2. Envoyer le kit au responsable RH

1. Dans le dossier du site, lancer `npm run kit:onboarding`. Le dossier `kit-onboarding/` contient :
   - `OnboardingRh-kit.jsx` : la page, à ouvrir dans Claude ;
   - `Consignes-pour-Claude.md` : les règles à coller au début de sa conversation ;
   - ce fichier.
2. Lui envoyer `OnboardingRh-kit.jsx` et `Consignes-pour-Claude.md` (mail, Teams). Le kit ne contient que des données d'exemple fictives : Personne A, B, C, D.

## 3. Côté responsable RH (sur son Claude)

1. Ouvrir une nouvelle conversation sur claude.ai et joindre les deux fichiers.
2. Coller le contenu de `Consignes-pour-Claude.md` en premier message, puis écrire : « Ouvre le kit comme artifact React. »
3. Demander les changements en français, un sujet à la fois. Exemples :
   - « ajoute une phase Avant la signature » ;
   - « ajoute un champ Site (Marseille ou autre) dans la fiche » ;
   - « ajoute un onglet Calendrier des arrivées » ;
   - « mets une tâche par défaut Remise de la mutuelle ».
4. Vérifier le rendu dans l'aperçu, en clair et en sombre.
5. Quand c'est bon :
   - demander à Claude de **rendre le fichier complet** ;
   - l'enregistrer sous `OnboardingRh-kit.jsx` ;
   - le renvoyer à Gabriel avec la liste des changements, et les nouveaux champs s'il y en a.
6. Toujours repartir du **dernier kit envoyé par Gabriel** : un kit plus ancien est refusé à l'intégration.
7. Ne jamais coller de vraies données de salariés dans Claude pour essayer : l'aperçu a ses données d'exemple.

## 4. Intégrer un retour (Gabriel)

1. Vérifier sans rien écrire : `npm run import:onboarding -- "C:\chemin\OnboardingRh-kit.jsx" --dry`. La commande refuse :
   - les imports ;
   - les exports manquants ;
   - les appels extérieurs ;
   - le stockage dans le navigateur ;
   - le HTML brut ;
   - l'écriture de la liste d'accès ;
   - un kit périmé.

   Elle signale aussi les couleurs codées en dur et les nouvelles collections.
2. Si c'est accepté, relancer la même commande sans `--dry`. Elle écrit la page, lance le build et les tests de la page, et remet l'ancienne page en cas d'échec.
3. Lancer tous les tests et `npm run check:contrast`, vérifier la page dans la galerie (`npm start` puis `/?demo&page=onboarding`), puis committer.
4. Lancer `npm run kit:onboarding` et renvoyer le nouveau kit : c'est la nouvelle base pour la suite.

## Données

Document Firestore `planning/onboarding` (`planning/beta_onboarding` en bêta) :
- `arrivees` : une fiche par personne, les tâches faites et les tâches non concernées ;
- `taches` : le parcours type ;
- `params` : le délai « Bientôt » ;
- `access` : les adresses, réglées par le site seulement.

Ce sont des données personnelles : jamais de vraie donnée dans le dépôt, qui est public, ni dans `src/onboardingDemo.js`.
