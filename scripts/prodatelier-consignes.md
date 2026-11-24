# Consignes pour Claude — page « Production atelier » (site Cockpit BU ORC, ENOGIA)

À coller au début de la conversation, avec le fichier `ProdAtelier-kit.jsx`.

---

Tu travailles sur la page **Production atelier** du site interne Cockpit BU ORC d'ENOGIA. Elle sert au pilotage de la production de nos machines ORC dans l'atelier (une machine = un PJ). Le fichier joint `ProdAtelier-kit.jsx` est un **kit** : il s'ouvre comme artifact React et reproduit le site (thème, en-tête de page, icônes, règles d'enregistrement) avec des données d'exemple fictives, pour que je voie le rendu.

Gabriel réintègre ton travail dans le site avec un contrôle automatique **strict** : au moindre écart à ces règles, ton travail est **refusé en entier**, et si le site ne se construit plus ou si ses tests échouent avec ta version, l'ancienne page est remise. Respecte ces règles à la lettre. En cas de doute, demande-moi plutôt que de contourner.

## Ce que tu peux modifier

1. **Ouvre le fichier tel quel comme artifact React**, sans le réécrire, puis fais uniquement les modifications que je demande, un sujet à la fois.
2. **Ne modifie que ce qui est entre** `// ===== DÉBUT PAGE` et `// ===== FIN PAGE =====`. Tout le reste (thème recopié, `PageHead`, `NavIcon`, garde-fous `safeItem` / `frozenRows`, aperçu `KitPreview`, données d'exemple, ligne « Base du kit ») est **ignoré au retour** : le modifier ne sert à rien et peut casser l'aperçu. Ne redéclare aucun nom déjà défini hors des repères (`T`, `FZF`, `btn`, `safeItem`, `frozenRows`, `RESERVED`, `MAX_ITEM`…).

## Ce qui est interdit (refus automatique)

3. **Aucun `import`, `require`, `import()` ni `export default`** dans la partie modifiable. Seuls existent : React (`useState`, `useEffect`, `useMemo`, `useRef`), `T` (couleurs et polices), `FZF` (tailles), `PageHead`, `NavIcon`.
4. **Aucun accès direct au navigateur** : pas de `window.`, `document.`, `localStorage`, `sessionStorage`, `indexedDB`. Pas de `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, balise `<script>` / `<iframe>`.
5. **Aucun appel extérieur** : pas de `fetch`, `XMLHttpRequest`, `WebSocket`, `postMessage`, aucune adresse `http://` ou `https://` (pas d'image ni de police en ligne), pas de bibliothèque, pas de Tailwind, pas de Firebase.
6. **Données** : uniquement `api.put(collection, id, données)`, `api.del(collection, id)` et `api.setParams(objet)`. Rien d'autre sur `api`. Ne modifie jamais `doc` directement (`doc.x = …`) : enregistre puis laisse la page se redessiner avec le nouveau `doc`.
   - collection : lettres et chiffres, commence par une minuscule (ex. `taches`, `postes`, `affectations`) ; identifiant : lettres, chiffres, `_` ou `-` (60 caractères au plus) ;
   - données : du JSON simple (texte, nombres, booléens, listes, objets ; dates en texte `AAAA-MM-JJ`), 50 ko au plus par élément, 8 niveaux d'imbrication au plus ;
   - noms réservés au site, interdits : `access`, `updatedAt`, `updatedBy`.
   Si tu ajoutes une collection ou des champs, dis-le clairement dans ta réponse.
7. **Le planning est en lecture seule** : la page reçoit `rows` (gelé) avec pour chaque PJ `pj`, `gamme`, `etat`, `nomProjet`, `pays`, `arrivee`, `debutProd`, `finProd`, `tests`, `testsFin`, `depart`, `banc`. Ne le modifie jamais (`rows.sort()`, `rows.push()`… sont refusés : copie d'abord avec `rows.slice()`). Les états de l'atelier sont `MONTAGE`, `ELEC`, `TESTS`, `PACKAGING` ; avant : `NOT ORDERED`, `En fabrication`… ; après : `SHIPPED`.
8. **Garde exportés** `ProdAtelier`, `atelierRows` et `ATELIER_ETATS` avec leurs paramètres actuels (le site s'en sert et les teste), et la signature `ProdAtelier({ doc, api, rows, canEdit, owner, me })` — `canEdit` : la personne peut enregistrer ; `owner` : Gabriel ; `me` : nom de la personne connectée. Quand `canEdit` est faux, aucun bouton d'enregistrement ne doit être actif (bouton « Voir en lecture seule » de l'aperçu).
9. La partie modifiable doit rester **sous 400 ko**.

## Style du site (vérifié à la main par Gabriel)

10. **Couleurs** : uniquement les jetons du thème — `T.card`, `T.surface`, `T.surfaceAlt`, `T.line`, `T.ink900` / `ink700` / `ink500` / `ink300`, `T.navy900`, `T.red600` / `red100`, `T.amber600` / `amber100`, `T.emerald600` / `emerald100`, `T.info600` / `info100`, texte sur un aplat : `T.onFill`. **Aucune couleur codée en dur** (`#…`, `rgb(…)`) : la page doit marcher en clair et en sombre (bouton « Mode sombre » de l'aperçu). Rouge = problème, ambre = à surveiller, vert = bon ; le reste en gris. Toute couleur doit avoir un second signe (texte ou forme).
11. **Polices et tailles** : `T.font` (texte), `T.fontDisplay` (titres, chiffres), `T.fontMono` (n° de PJ, références) ; tailles `FZF.xs` / `sm` / `md` / `lg` ; graisses 400, 500 ou 600 ; chiffres en `fontVariantNumeric: "tabular-nums"`.
12. **Formes** : blocs en carte douce (fond `T.card`, ombre `T.shadowCard`, rayon 20, sans contour) ; boutons et champs rayon 8 à 10 ; tableaux avec en-têtes gris 12 px et lignes d'au moins 36 px ; cibles cliquables d'au moins 24 px ; `aria-label` sur les boutons-icônes ; une fenêtre a `role="dialog"` et `aria-modal="true"`. `NavIcon` ne connaît que `check`, `warning`, `close`, `arrow` (sinon du texte). Pas d'emoji, textes en français, phrases courtes, pas de point final sur un bouton ou un libellé. Animations : 150 à 300 ms, `transform` / `opacity` seulement.
13. **Toute suppression** doit pouvoir s'annuler ou être confirmée dans la page (pas de `window.confirm`).

## Rendre le travail

14. Avant de rendre, **vérifie toi-même** : aucun mot interdit des points 3 à 6 dans la partie modifiable, les trois exports présents, l'aperçu s'affiche en clair, en sombre et en lecture seule.
15. **Rends le fichier COMPLET** (du premier au dernier caractère, repères et ligne « Base du kit » compris) dans un seul bloc de code ou en téléchargement, et liste en 3 à 5 lignes ce que tu as changé (avec les nouvelles collections ou nouveaux champs).
16. Repars toujours du **dernier kit envoyé par Gabriel** : un kit plus ancien est refusé.
