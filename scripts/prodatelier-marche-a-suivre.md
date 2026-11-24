# Page « Production atelier » — marche à suivre

Une autre personne développe le fond de la page sur son propre Claude ; Gabriel garde le site et intègre ses retours. Même fonctionnement que les pages Production turbines et Achats / Appro, avec des garde-fous plus stricts.

## Ce qui protège le site

- **Le kit ne contient que la page** et des données fictives : rien d'autre du site ne sort de l'entreprise.
- **La page n'écrit que dans son document** `planning/prodAtelier` (`planning/beta_prodAtelier` en bêta), par `api.put` / `api.del` / `api.setParams`. Chaque écriture est filtrée (`src/prodAtelierSafe.js` : noms simples, JSON pur, 50 ko au plus, clés du site interdites).
- **Le planning lui est donné en lecture seule** (copie gelée) : elle ne peut rien changer au planning ni aux autres pages.
- **La page tourne dans un `PageGuard`** : si elle plante, seule elle affiche une erreur, le reste du site continue.
- **Firestore** : seuls Gabriel et les adresses de la liste « Accès à la page » écrivent ce document ; la liste elle-même n'est modifiable que par Gabriel.
- **L'import est strict** (`npm run import:production`) : il refuse tout fichier qui sort du cadre (imports, navigateur, appels extérieurs, HTML injecté, accès à la base, kit périmé…), puis lance le build et les tests de la page ; s'ils échouent, l'ancienne page est remise.

## 1. Mise en route (Gabriel, une fois)

1. **Publier les règles Firestore** : console Firebase › Firestore › Règles, coller `firestore.rules` du dépôt, Publier (ligne `prodAtelier`).
2. **Déployer** le site (`npm run deploy:beta`, puis `npm run deploy`).
3. Ouvrir **Opérations › Production atelier** (visible de Gabriel seul au départ), déplier « Accès à la page » et ajouter l'adresse @enogia.com de la personne. Elle voit alors la page dans son menu et peut y enregistrer.

## 2. Envoyer le kit

1. Dans le dossier du site : `npm run kit:production`. Le dossier `kit-production/` (jamais versionné) contient :
   - `ProdAtelier-kit.jsx` — la page, à ouvrir dans Claude ;
   - `Consignes-pour-Claude.md` — les règles à coller au début de sa conversation ;
   - ce fichier.
2. Lui envoyer `ProdAtelier-kit.jsx` et `Consignes-pour-Claude.md` (mail, Teams).

## 3. Côté de la personne (sur son Claude)

1. Nouvelle conversation sur claude.ai, joindre les deux fichiers, coller le contenu de `Consignes-pour-Claude.md` en premier message, puis : « Ouvre le kit comme artifact React. »
2. Demander les changements en français, un sujet à la fois. Vérifier le rendu dans l'aperçu : clair, sombre, lecture seule.
3. Quand c'est bon : demander à Claude de **rendre le fichier complet**, l'enregistrer sous `ProdAtelier-kit.jsx` et le renvoyer à Gabriel avec la liste des changements.
4. Toujours repartir du **dernier kit envoyé par Gabriel**.

## 4. Intégrer un retour (Gabriel)

1. `npm run import:production -- "C:\chemin\ProdAtelier-kit.jsx" --dry` : contrôles seuls, rien n'est écrit.
2. Si c'est accepté : la même commande sans `--dry`. Elle écrit la page, lance le build puis les tests de la page, et remet l'ancienne page si l'un échoue.
3. Tous les tests, `npm run check:contrast`, vérifier la page dans la galerie (`npm start` puis `?demo&page=prodatelier`), committer.
4. `npm run kit:production` et renvoyer le nouveau kit : c'est la nouvelle base.

Si une version intégrée pose problème une fois en ligne : `git log -- src/components/ProdAtelier.js`, puis `git checkout <commit> -- src/components/ProdAtelier.js` pour revenir à la version précédente de la page seule.
