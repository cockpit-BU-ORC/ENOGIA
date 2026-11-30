# Page « Production ORC » — marche à suivre

La Checklist Montage du responsable production (Nordine) est reprise dans le Cockpit : page **Production ORC** (menu Opérations). Ce document a trois parties : **A. mise en service** (Gabriel, une fois), **B. bascule** de l'ancienne app vers le Cockpit, **C. échange du kit** (Nordine fait évoluer la page sur son Claude, Gabriel réintègre).

---

## A. Mise en service (Gabriel, une fois)

### A1. Déployer en bêta

1. Dans le dossier du site : `npm run deploy:beta` (site de test `/ENOGIA/beta`, données préfixées `beta_`).
2. **Règles Firestore** : console Firebase › Firestore › Règles, coller `firestore.rules` du dépôt, **Publier** (ou `firebase deploy --only firestore:rules`). Elles ouvrent les collections `orc_*` (et `beta_orc_*`) au propriétaire et à la liste « Accès à la page », la correction des temps aux seuls correcteurs.
3. Si ce n'est pas déjà fait pour les versions précédentes : `firebase deploy --only functions`.

### A2. Régler l'accès

1. Ouvrir **Opérations › Production ORC** (visible de Gabriel seul au départ).
2. En bas, déplier **« Réglages de la page (vous seul) »** :
   - **Accès à la page** : ajouter l'adresse @enogia.com de Nordine (plus tard : celles des techniciens qui remplissent les checklists sur tablette) ;
   - **Correcteurs des temps** : ajouter Nordine (lui seul corrige les chronos, comme dans son app).

### A3. Importer les données (dans cet ordre)

Les fichiers préparés sont dans `maquettes-design/production-orc/` (dossier hors dépôt : ils contiennent des données réelles, ne pas les envoyer ailleurs).

1. **Données de référence** — `reference.json`, à régénérer à chaque nouvelle version de son `index.html` : `node scripts/orc-reference.js "<chemin>/index.html"` (écrit `maquettes-design/production-orc/reference.json`, garde l’ancien en `reference-avant.json`) ; contenu : étapes des gammes, nomenclatures de caisses, listes de pièces 3D, personnes clés (éditeurs du planning, andon 1er et 2e niveau, destinataires des requêtes, dispensés de mesures ohmiques), équipe. Réglages de la page › « Données de référence (reference.json) ».
2. **Sauvegarde complète de la Checklist Montage** : Nordine l'exporte depuis son app (« Inventaire des données » › « Sauvegarde complète », fichier .json). Réglages de la page › « Sauvegarde complète (.json) » : un **aperçu** compte ce qui sera ajouté, remplacé ou identique (mêmes identifiants qu'à l'origine : jamais de doublon), puis « Importer ».
3. **Modèle 3D du cycle Lub** — `Cycle_Lub_180_eclate.obj` : Réglages de la page › « Modèles 3D et images des mémos » › gamme **ENO 180 LTV3**, étape **Cycle Lub**, choisir le fichier ; recommencer pour **ENO 180 MTV3**.
4. **Image du mémo** (plan des flexibles du cycle Lub) — `assets.json` : même bloc, « Images des mémos (assets.json) ».
5. Les modèles 3D chargés dans son app sont dans la sauvegarde (collections `machineModelFiles` et `stepModels`, rangés par **numéro d’étape**). Un modèle fourni à part (ex. `éclaté_ORC_etape3.obj`, étapes Cycle ORC et Instrumentation Cycle ORC de l’ENO 180 LTV3) se charge depuis la checklist (« Vue 3D de l’étape » › « Charger un fichier .obj ») : il remplace celui de la gamme.

### A4. Essayer sur une tablette (bêta)

- Ouvrir un montage, valider OP / VE, chrono, reprise, requête NC avec photo, andon, manque pièce.
- **Caméra** : lecture d'un n° de série (photo et code-barres), scan d'un QR de bac.
- **Vue 3D** ouverte en paysage (deux colonnes), pièce suivante en rouge sur le cycle Lub.
- Onglets Pilotage, Planning (glisser une tâche), Atelier 3D et **écran TV**.
- Si tout va bien : `npm run deploy` (production), puis refaire A1.2, A2 et A3 sur la production (les données bêta et production sont séparées).

---

## B. Bascule de l'ancienne app vers le Cockpit (avec Nordine)

1. **Fixer une date** avec Nordine. À partir de là, plus aucune saisie dans l'ancienne app.
2. Juste après l'arrêt : nouvelle **sauvegarde complète** de son app et **réimport** (A3.2) — l'aperçu montre ce qui a changé depuis le premier import ; rien n'est perdu ni en double.
3. **Réimprimer les étiquettes QR** depuis le Cockpit : les anciennes ouvrent l'ancienne app.
   - Bacs : onglet **Stock** › étiquettes ;
   - Machines : dans la checklist, bouton **« QR machine »** › Imprimer l'étiquette.
4. Prévenir l'atelier : la tablette s'ouvre sur le Cockpit, page Production ORC. Le montage en cours sur l'appareil s'affiche en haut (« En cours : … »).
5. Garder l'ancienne app en lecture quelques semaines, puis l'arrêter.

---

## C. Échange du kit (Nordine fait évoluer la page)

### Ce qui protège le site

- **Le kit ne contient que la page et ses fichiers** (`src/components/ProdOrc.js` entre DÉBUT / FIN PAGE et `src/prodorc/*.js`) avec des données fictives (`src/prodorc/demoData.js`) : rien d'autre du site ne sort de l'entreprise.
- **Les données passent par des écritures filtrées** : collections `orc_*` connues (`src/prodOrcSafe.js`), document de la page `planning/prodAtelier` (`src/prodAtelierSafe.js`), planning du site gelé.
- **Le navigateur passe par les services du site** (`ui`, `src/prodOrcHost.js` : caméra, impression, QR, 3D, atelier 3D…) : la page n'y touche pas elle-même.
- **La page tourne dans un `PageGuard`** : si elle plante, seule elle affiche une erreur.
- **L'import est strict** (`npm run import:orc`) : il lit la structure du code (pas seulement le texte) et refuse tout ce qui sort du cadre (imports, navigateur, appels extérieurs, HTML, accès à la base, exports dont le site a besoin, kit périmé, fichier retiré…), puis lance le build et les tests de la page ; s'ils échouent, **tous** les fichiers d'avant sont remis.

### C1. Envoyer le kit (Gabriel)

1. Dans le dossier du site : `npm run kit:orc`. Le dossier `kit-orc/` (jamais versionné) contient :
   - `ProdOrc-kit.jsx` — la page et ses fichiers, à ouvrir dans Claude ;
   - `Consignes-pour-Claude.md` — les règles à coller au début de sa conversation ;
   - ce fichier.
2. Envoyer à Nordine `ProdOrc-kit.jsx` et `Consignes-pour-Claude.md`.

### C2. Côté de Nordine (sur son Claude)

1. Nouvelle conversation sur claude.ai, joindre les deux fichiers, coller le contenu de `Consignes-pour-Claude.md` en premier message, puis : « Ouvre le kit comme artifact React. »
2. Demander les changements en français, un sujet à la fois. Vérifier le rendu dans l'aperçu : clair, sombre, « Voir comme technicien ». La caméra, la 3D et l'atelier 3D ne fonctionnent que sur le site.
3. Quand c'est bon : demander à Claude de **rendre le fichier complet**, l'enregistrer sous `ProdOrc-kit.jsx` et le renvoyer à Gabriel avec la liste des changements, fichier par fichier.
4. Toujours repartir du **dernier kit envoyé par Gabriel**.

### C3. Intégrer un retour (Gabriel)

1. `npm run import:orc -- "C:\chemin\ProdOrc-kit.jsx" --dry` : contrôles seuls, rien n'est écrit ; la liste des fichiers changés s'affiche.
2. Si c'est accepté : la même commande sans `--dry`. Elle écrit la page et les fichiers changés, lance le build puis les tests de la page, et remet tout si l'un échoue.
3. Tous les tests, `npm run check:contrast`, vérifier la page dans la galerie (`npm start` puis `?demo&page=prodatelier`), committer, déployer.
4. `npm run kit:orc` et renvoyer le nouveau kit : c'est la nouvelle base.
5. Une nouvelle collection, un nouveau service `ui` ou un fichier à retirer se font dans le site (Gabriel), puis nouveau kit.
6. Si l'import refuse : renvoyer à Nordine le message d'erreur tel quel, son Claude saura corriger.
