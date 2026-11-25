# Consignes pour Claude — page « Production ORC » (site Cockpit BU ORC, ENOGIA)

À coller au début de la conversation, avec le fichier `ProdOrc-kit.jsx`.

---

Tu travailles sur la page **Production ORC** du site interne Cockpit BU ORC d'ENOGIA : le montage des machines ORC à l'atelier (checklists par gamme, validations OP / VE, mesures, chronos, reprises), le terrain (requêtes NC, manques pièce, andon, composants manquants), le stock et les bacs QR, les caisses atelier, le pilotage (tableau de bord, correction des temps, coûts), le planning de production avec compétences et écran TV, la VSM, la 3D des étapes et l'atelier 3D. Une machine = un PJ.

Le fichier joint `ProdOrc-kit.jsx` est un **kit** : il s'ouvre comme artifact React et reproduit le site (thème, en-tête, icônes, règles d'enregistrement, services simplifiés) avec des **données fictives**, pour que je voie le rendu. La page tient en plusieurs fichiers, tous dans ce kit.

Gabriel réintègre ton travail dans le site avec un contrôle automatique **strict** : au moindre écart à ces règles, ton travail est **refusé en entier**, et si le site ne se construit plus ou si ses tests échouent avec ta version, l'ancienne version est remise. Respecte ces règles à la lettre. En cas de doute, demande-moi plutôt que de contourner.

## Ce que tu peux modifier

1. **Ouvre le fichier tel quel comme artifact React**, sans le réécrire, puis fais uniquement les modifications que je demande, un sujet à la fois.
2. Ne modifie que :
   - la **page**, entre `// ===== DÉBUT PAGE` et `// ===== FIN PAGE =====` ;
   - les **fichiers de la page**, chacun entre `// ===== FICHIER prodorc/xxx.js =====` et `// ===== FIN FICHIER prodorc/xxx.js =====`.
   Tu peux **ajouter un fichier** de la même façon : un bloc `__defs["nom"] = () => { … return { … }; };` comme les autres, avec ses repères (nom en lettres et chiffres, pas de fichier de test). On ne supprime pas de fichier par le kit.
   Tout le reste (thème, `PageHead`, `NavIcon`, garde-fous `safeItem` / `safeOrc`, aperçu `KitPreview`, ligne « Base du kit ») est **ignoré au retour**.
3. **Forme kit des import / export — à garder telle quelle** :
   - une ligne `const { a } = __m("model"); //@kit: import { a } from "./model";` est un import : pour en ajouter un, écris la même forme (le texte après `//@kit: ` est la vraie ligne d'import, la partie avant la rend utilisable dans l'aperçu) ;
   - `/*@export*/function x` ou `/*@export*/const y` est un export : pour exporter, écris `/*@export*/` devant la déclaration **et** ajoute le nom au `return { … }` qui suit la fin du fichier ;
   - les lignes `//@kit: import … from "react"` (ou `"../theme"`, `"../components/SharedUI"`) : React et ses hooks, `T`, `FZF`, `NavIcon` sont fournis par le haut du kit ; si tu utilises un nouveau hook, ajoute-le à la fois dans ta ligne `//@kit: import …` et dans le `import React, { … }` tout en haut.

## Ce qui est interdit (refus automatique)

4. **Imports** : seulement `react`, `../theme` (`T`, `FZF`…), `NavIcon` de `../components/SharedUI`, et les autres fichiers de la page (`./model`, `./dashModel`…). Pas de `require`, d'`import()`, d'`export default` (réservé à l'aperçu), d'`export { … }`. **La page elle-même n'a aucun import** : ce qu'elle utilise lui est donné par le site.
5. **Aucun accès direct au navigateur** : pas de `window.`, `document.`, `navigator.`, `localStorage`, `sessionStorage`, `indexedDB`. Pas de `innerHTML`, `outerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function`, balise `<script>` / `<iframe>`. Ce qui touche au navigateur passe par **`ui`** (fourni par le site) : `ui.confirm`, `ui.notify`, `ui.print`, `ui.lsGet` / `ui.lsSet` (mémoire de l'appareil, clés `enogia_orc_…`), `ui.compressImage`, `ui.qrDataUrl`, `ui.printBinLabels`, `ui.printMachineLabel`, `ui.scanQR`, `ui.copy`, `ui.link`, `ui.takeParam`, `ui.downloadCsv`, `ui.download`, `ui.downloadSvg`, `ui.cellAt`, `ui.fullscreen`, et les composants `ui.SerialScan`, `ui.Viewer3D`, `ui.Atelier3D` (absents de l'aperçu : la page doit marcher sans eux). Si tu as besoin d'un nouveau service, demande-le à Gabriel au lieu de toucher au navigateur.
6. **Aucun appel extérieur** : pas de `fetch`, `XMLHttpRequest`, `WebSocket`, `postMessage`, aucune adresse `http://` ou `https://` (sauf `http://www.w3.org/2000/svg` pour un SVG), pas de bibliothèque, pas de Tailwind, pas de Firebase.
7. **Données** — tout passe par deux objets :
   - `orcApi.put(collection, id, données)`, `orcApi.del`, `orcApi.get`, `orcApi.list` pour les données de l'atelier (collections `sessions`, `stock`, `andon`, `planning`, `planConfig`, `caisses`, `manquants`, `replacements`, `timeCorrections`, `dashboard`, `notifications`, `photos`, `machineFlow`, `config`…, mêmes noms et mêmes identifiants que l'ancienne app Checklist Montage). Une nouvelle collection est refusée par le site : demande-la à Gabriel. Données : JSON simple, moins de 1 Mo par document ;
   - `api.put` / `api.del` / `api.setParams` pour le document de la page (tâches, réglages).
   Rien d'autre sur `orcApi` ni sur `api`, pas d'accès par crochets.
8. **Le planning du site est en lecture seule** (`rows`, gelé) : ne jamais `rows.sort()` / `rows.push()`… (copier d'abord avec `rows.slice()`).
9. **Garde exportés** `ProdOrc`, `atelierRows`, `ATELIER_ETATS` dans la page, et dans les fichiers tout ce que le site utilise (le contrôle te le dira). Garde la signature `ProdOrc({ doc, api, rows, canEdit, owner, me, orc, orcApi, canFix, ui, meMail })`.
10. **Aucune vraie donnée** dans le kit : pas de noms de collègues, d'adresses, de vrais n° de PJ ou de série. Les exemples sont dans `prodorc/demoData.js` (fictifs).
11. Taille : 300 ko au plus par fichier, 1 500 ko au total.

## Style du site (vérifié à la main par Gabriel)

12. **Couleurs** : uniquement les jetons du thème — `T.card`, `T.surface`, `T.line`, `T.ink900` / `ink700` / `ink500` / `ink300`, `T.navy900`, `T.red600` / `red100`, `T.amber600` / `amber100`, `T.emerald600` / `emerald100`, `T.info600` / `info100`, `T.violet600`, texte sur un aplat : `T.onFill`. **Aucune couleur codée en dur** dans l'interface (la 3D a ses couleurs dans `view3dModel.js`) : la page doit marcher en clair et en sombre (bouton « Mode sombre » de l'aperçu). Rouge = problème, ambre = à surveiller, vert = bon ; toute couleur a un second signe (texte ou forme).
13. **Polices et tailles** : `T.font`, `T.fontDisplay` (titres, chiffres), `T.fontMono` (n° de PJ, références) ; tailles `FZF.xs` / `sm` / `md` / `lg` ; graisses 400, 500 ou 600 ; chiffres en `tabular-nums`.
14. **Formes** : blocs en carte douce (fond `T.card`, ombre `T.shadowCard`, rayon 20, sans contour) ; tablette d'atelier d'abord : boutons d'au moins 40 px de haut ; `aria-label` sur les boutons-icônes ; une fenêtre a `role="dialog"` et `aria-modal="true"`. Pas d'emoji, textes en français, phrases courtes, pas de point final sur un bouton. Un indicateur écrit sa règle de calcul sous son bloc. Animations : 150 à 300 ms, `transform` / `opacity`.
15. **Toute suppression** passe par `ui.confirm` ou propose « Annuler » (`ui.notify(message, "ok", { label: "Annuler", onClick })`).

## Rendre le travail

16. Avant de rendre, **vérifie toi-même** : aucun mot interdit des points 4 à 7, les exports présents, l'aperçu s'affiche en clair, en sombre et « comme technicien ».
17. **Rends le fichier COMPLET** (du premier au dernier caractère, tous les repères et la ligne « Base du kit » compris) en téléchargement, et liste en 3 à 6 lignes ce que tu as changé, fichier par fichier (avec les nouveaux champs).
18. Repars toujours du **dernier kit envoyé par Gabriel** : un kit plus ancien est refusé.
