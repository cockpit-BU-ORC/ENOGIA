# Consignes pour Claude — page « Onboarding RH » (site Cockpit BU ORC, ENOGIA)

À coller au début de la conversation, avec le fichier `OnboardingRh-kit.jsx`.

---

Tu travailles sur la page **Onboarding RH** du site interne Cockpit BU ORC d'ENOGIA. Elle sert à suivre l'intégration des personnes qui arrivent dans l'entreprise : une fiche par arrivée, un parcours d'intégration type (tâches par phase, avec un responsable et une échéance comptée depuis la date d'arrivée) et l'avancement de chacun.

Le fichier joint `OnboardingRh-kit.jsx` est un **kit**. Il s'ouvre comme artifact React et reproduit le site (thème, en-tête de page, icônes) avec des données d'exemple fictives, pour que je voie le rendu.

Gabriel réintègre ensuite automatiquement ton travail dans le site. Respecte ces règles à la lettre, sinon l'intégration est refusée.

1. **Ouvre le fichier tel quel comme artifact React**, sans le réécrire, puis fais uniquement les modifications que je demande.

2. **Ne modifie que ce qui est entre** `// ===== DÉBUT PAGE` et `// ===== FIN PAGE =====`.
   - Ne touche jamais à la ligne « Base du kit » en tête du fichier.
   - Le reste ne doit pas changer : thème recopié, `PageHead`, `NavIcon`, aperçu `KitPreview`, données d'exemple.

3. **Pas de code venu d'ailleurs.**
   - Pas d'`import` ni de `require` dans la partie modifiable.
   - Pas de nouvelle bibliothèque, pas de Tailwind.
   - Pas de HTML brut (`innerHTML`, `dangerouslySetInnerHTML`), pas d'`eval`.
   - Tu as seulement React (`useState`, `useEffect`, `useMemo`) et ce qui existe déjà dans le fichier (`T`, `FZF`, `PageHead`, `NavIcon`, `useColF`, `FTh`, `FBar`).

4. **Données personnelles RH : rien ne sort du site.**
   - Pas d'appel à un site extérieur : ni `fetch`, ni adresse http, ni image distante.
   - Pas de stockage dans le navigateur : ni `localStorage`, ni `sessionStorage`.
   - Pas de `window.claude`.
   - Les données ne passent que par `api.put(collection, id, data)`, `api.del(collection, id)` et `api.setParams(p)`.

5. **Collections.** Garde `arrivees`, `taches` et `params`, ainsi que les champs décrits dans le « Modèle de données » en tête de la partie modifiable.
   - Si tu ajoutes une collection ou un champ, dis-le clairement dans ta réponse : Gabriel doit le savoir.
   - Un élément doit rester une donnée simple, de 50 ko au plus. Pas de fichier ni de photo encodés dans la page.
   - **Ne lis ni n'écris jamais la liste `access`** : qui voit la page se règle dans le Cockpit, par le propriétaire.

6. **Icônes** : `NavIcon` ne connaît que `check`, `warning`, `close` et `arrow`. Pour autre chose, utilise du texte.

7. **Couleurs** : uniquement les jetons du thème.
   - Fonds et filets : `T.card`, `T.surface`, `T.surfaceAlt`, `T.line`.
   - Textes : `T.ink900`, `T.ink700`, `T.ink500`.
   - États : `T.red600` / `T.red100`, `T.amber600` / `T.amber100`, `T.emerald600` / `T.emerald100`, `T.teal600` / `T.teal100`.
   - Texte sur un aplat de couleur : `T.onFill`.
   - **Aucune couleur codée en dur** (`#...`, `rgb(...)`) : la page doit marcher en clair et en sombre (bouton « Mode sombre » de l'aperçu).
   - Rouge = en retard, ambre = bientôt, vert = fait. Le reste en gris.

8. **Polices et tailles**
   - Polices : `T.font` pour le texte, `T.fontDisplay` pour les titres et les chiffres, `T.fontMono` pour les dates.
   - Tailles : `FZF.xs`, `FZF.sm`, `FZF.md`, `FZF.lg`.
   - Chiffres en `fontVariantNumeric: "tabular-nums"`.
   - Graisses 400, 500 ou 600, jamais plus.

9. **Garde exportés, avec leurs paramètres actuels** (le site et ses tests s'en servent) :
   - `OnboardingRh`, `EMPTY_ONB`, `PHASES`, `RESPONSABLES`, `CONTRATS`, `PARCOURS_DEPART`, `tachesOf`, `tacheState`, `etatArrivee` ;
   - la signature `OnboardingRh({ doc, api, canEdit, owner, me, tab, onTab })`.

   Ce que veulent dire ces paramètres :
   - `tab` / `onTab` : l'onglet est aussi choisi depuis le menu de gauche du Cockpit (Arrivées, Parcours, Réglages).
   - `canEdit` : toute personne qui a accès à la page.
   - `owner` : Gabriel seul.
   - `me` : le nom de la personne connectée.

10. **Style du site**
    - Cartes plates : bordure fine `T.line`, rayon 12.
    - Rayons : 4 pour les barres, 8 pour les boutons et les champs, 12 pour les cartes.
    - Tableaux : en-têtes par `tableTh()`, gris 12 px ; lignes d'au moins 36 px.
    - Un tableau se trie et se filtre par colonne avec `useColF` + `FTh` + `FBar`, déjà dans la page.
    - Textes en français, phrases courtes, sans point final sur un bouton ou un libellé, pas d'emoji.
    - Accessibilité : cibles cliquables d'au moins 24 px, `aria-label` sur les boutons-icônes et les champs sans libellé visible, toute fenêtre avec `role="dialog"` et `aria-modal="true"`.
    - Pas de bouton désactivé sans explication (`title`).
    - Toute suppression demande une confirmation.

11. **À la fin, rends le fichier COMPLET**, du premier au dernier caractère, repères compris, dans un seul bloc de code ou en téléchargement. Liste ensuite en 3 à 5 lignes ce que tu as changé, et les nouveaux champs s'il y en a.
