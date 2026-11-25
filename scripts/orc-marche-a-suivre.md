# Page « Production ORC » — marche à suivre

Le responsable production fait évoluer la page sur son propre Claude ; Gabriel garde le site et intègre ses retours. Même fonctionnement que les kits Production turbines et Achats, avec les garde-fous de Production atelier, pour une page en plusieurs fichiers.

## Ce qui protège le site

- **Le kit ne contient que la page et ses fichiers** (`src/components/ProdOrc.js` entre DÉBUT / FIN PAGE et `src/prodorc/*.js`) avec des données fictives (`src/prodorc/demoData.js`) : rien d'autre du site ne sort de l'entreprise.
- **Les données passent par des écritures filtrées** : collections `orc_*` connues (`src/prodOrcSafe.js`), document de la page `planning/prodAtelier` (`src/prodAtelierSafe.js`), planning du site gelé.
- **Le navigateur passe par les services du site** (`ui`, `src/prodOrcHost.js` : caméra, impression, QR, 3D, atelier 3D…) : la page n'y touche pas elle-même.
- **La page tourne dans un `PageGuard`** : si elle plante, seule elle affiche une erreur.
- **Firestore** : seuls Gabriel et la liste « Accès à la page » lisent et écrivent ; la correction des temps est réservée aux correcteurs.
- **L'import est strict** (`npm run import:orc`) : il refuse tout ce qui sort du cadre (imports, navigateur, appels extérieurs, HTML, accès à la base, exports dont le site a besoin, kit périmé, fichier retiré…), puis lance le build et les tests de la page ; s'ils échouent, **tous** les fichiers d'avant sont remis.

## 1. Envoyer le kit

1. Dans le dossier du site : `npm run kit:orc`. Le dossier `kit-orc/` (jamais versionné) contient :
   - `ProdOrc-kit.jsx` — la page et ses fichiers, à ouvrir dans Claude ;
   - `Consignes-pour-Claude.md` — les règles à coller au début de sa conversation ;
   - ce fichier.
2. Lui envoyer `ProdOrc-kit.jsx` et `Consignes-pour-Claude.md`.

## 2. Côté du responsable production (sur son Claude)

1. Nouvelle conversation sur claude.ai, joindre les deux fichiers, coller `Consignes-pour-Claude.md` en premier message, puis : « Ouvre le kit comme artifact React. »
2. Demander les changements en français, un sujet à la fois. Vérifier le rendu dans l'aperçu : clair, sombre, « comme technicien ». La caméra, la 3D et l'atelier 3D ne fonctionnent que sur le site.
3. Quand c'est bon : demander à Claude de **rendre le fichier complet**, l'enregistrer sous `ProdOrc-kit.jsx` et le renvoyer à Gabriel avec la liste des changements.
4. Toujours repartir du **dernier kit envoyé par Gabriel**.

## 3. Intégrer un retour (Gabriel)

1. `npm run import:orc -- "C:\chemin\ProdOrc-kit.jsx" --dry` : contrôles seuls, rien n'est écrit ; la liste des fichiers changés s'affiche.
2. Si c'est accepté : la même commande sans `--dry`. Elle écrit la page et les fichiers changés, lance le build puis les tests de la page, et remet tout si l'un échoue.
3. Tous les tests, `npm run check:contrast`, vérifier la page dans la galerie (`npm start` puis `?demo&page=prodatelier`), committer.
4. `npm run kit:orc` et renvoyer le nouveau kit : c'est la nouvelle base.
5. Une nouvelle collection, un nouveau service `ui` ou un fichier à retirer se font dans le site (Gabriel), puis nouveau kit.
