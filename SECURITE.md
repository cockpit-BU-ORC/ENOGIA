# Sécurité de Cockpit ORC — mise en place des règles Firestore

Le fichier `firestore.rules` décrit qui peut lire et écrire chaque document de la base. Tant qu'il n'est pas publié dans la
console Firebase, il ne protège rien. Le publier est à faire **par Gabriel** (Claude ne publie pas).

## Ce que disent les règles
| Qui | Lecture | Écriture |
|---|---|---|
| Personne non connectée, ou compte hors @enogia.com | rien | rien |
| Tout compte @enogia.com | tout, sauf le Cash in | commentaires, tests, signatures, retards, états et fiches PJ (`overrides`, `pjMeta*`), comptes connus |
| Admins (liste `managerEmails`) | + copie réduite du Cash in | + planning publié, planning initial, journal, sauvegardes, types de retard, pool de turbines |
| Adresses « access » de Production turbines | — | + Production turbines |
| Propriétaire (gabriel.vincent@enogia.com) | tout | tout, dont rôles et cadrans (`profiles`), accès Manager, planificateur, Cash in |

Toute autre collection est refusée.

## Étapes (≈ 20 min)
1. **Sauvegarder les règles actuelles** : console Firebase › Firestore Database › onglet **Règles** › copier tout le texte dans un fichier `regles-avant.txt`. C'est le retour arrière.
2. **Tester avant de publier** : dans le même onglet, coller le contenu de `firestore.rules`, puis ouvrir **Terrain de jeu des règles** (Rules Playground) :
   - « get » sur `planning/current`, authentifié, e-mail `quelquun@enogia.com`, e-mail vérifié → **autorisé** ;
   - « get » sur `planning/current`, e-mail `x@gmail.com` → **refusé** ;
   - « get » sur `planning/cashin`, e-mail `quelquun@enogia.com` → **refusé** ;
   - « update » sur `planning/profiles`, e-mail `gabriel.vincent@enogia.com` → **autorisé** ; avec un autre @enogia.com → **refusé**.
3. **Publier** (bouton « Publier »).
4. **Vérifier sur la bêta puis la production** : se connecter, ouvrir l'accueil, la Liste, Tests, le Manager, Cash in, Production turbines ; écrire un commentaire. Demander à un testeur et à un admin de faire de même.
5. **En cas de souci** : un message « Missing or insufficient permissions » dans la console du navigateur (F12) indique le document bloqué. Recoller `regles-avant.txt` et publier pour revenir en arrière, puis envoyer le message à Claude.

## Autres réglages rapides (console, par Gabriel)
- **Authentication › Méthodes de connexion** : ne garder que Google.
- **Google Cloud › API et services › Identifiants** : restreindre la clé API du site aux référents `https://cockpit-bu-orc.github.io/*`, `https://enogia-planning.firebaseapp.com/*` (page de connexion Google, sinon la connexion casse) et `http://localhost:3000/*` ; restrictions d’API : laisser les API Firebase cochées (Identity Toolkit, Token Service, Firestore, Storage, Installations).
- **Double authentification** sur le compte Google propriétaire et sur GitHub.
- **Sauvegardes** : depuis la V713, la fonction `sauvegardeNuit` en fait une chaque nuit (30 j + 12 mois) une fois déployée ; la sauvegarde planifiée de la console (Firestore › Reprise après sinistre, quotidienne, 7 jours) reste un filet en plus, facultatif.
- **Facturation › Budgets et alertes** : une alerte à un petit montant, pour repérer un abus.

## V568 — règles durcies (audit sécurité)
1. **Documents partagés** (commentaires, tests, signatures de tests, retards, états, fiches PJ, comptes connus, usage, livrables, retours, CoTech, demandes SAV) : tout compte ENOGIA crée et modifie, mais ne peut plus **supprimer** le document ni en **retirer une clé** (ni un PJ de `byPj`). Le propriétaire garde tout.
2. **Lecture réservée** : `retours` (propriétaire), `prodAtelier` (propriétaire + sa liste « access »), `cashinProduit` (admins, Finance, postes Responsable des testeurs et Direction).
3. **Signatures** de la RAI et de la fiche de lancement de fab : chaque signature porte l'adresse de son auteur ; seul lui la pose, la modifie ou la retire (admins et propriétaire : tout). Les signatures posées avant la V568 n'ont pas d'adresse : seul un admin peut les retirer.

À tester dans le **Terrain de jeu des règles** avant de publier (compte `quelquun@enogia.com`, e-mail vérifié, sauf mention) :
- `delete` sur `planning/comments` → **refusé** ; avec `gabriel.vincent@enogia.com` → **autorisé** ;
- `update` sur `planning/comments` avec des données `{ byPj: {} }` (document existant non vide) → **refusé** ;
- `get` sur `planning/retours` → **refusé** ; avec le propriétaire → **autorisé** ;
- `get` sur `planning/current` → **autorisé** (rien ne change pour le reste).
Si une page affiche « Missing or insufficient permissions » après publication : recoller la version précédente de `firestore.rules` et envoyer le message à Claude.
