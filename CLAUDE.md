# Guide pour Claude

L'app de Martin et Nino (Twenty Uno). Ils s'en servent tous les jours, et ils la modifient chacun depuis leur ordinateur avec Claude. Ce qu'elle fait : voir `README.md`.

## Avec qui tu parles

- Martin ou Nino. Ils ne sont pas développeurs : réponds en français, simplement, en 2 ou 3 étapes, sans jargon.
- Occupe-toi de la technique (git, npm, tests) et montre le résultat à l'écran.
- Si une idée fait doublon avec ce qui existe, ou complique l'app pour rien, dis-le avant de la construire.
- Supprimer un écran ou changer la navigation : l'autre doit être d'accord aussi. Demande si c'est le cas.

## À chaque fois

1. **Avant de toucher au code** : `git status`, puis `git pull --ff-only`. L'autre a peut-être publié depuis. S'il reste des changements pas publiés, demande quoi en faire : n'efface rien.
2. **Construis et teste en démo** : http://localhost:4620/?demo (données inventées). Essaie vraiment la nouveauté en cliquant, et regarde l'app en 1440, 1200, 810 et 390 px de large.
3. **Montre le résultat et attends un « oui » clair avant de publier.** Publier change tout de suite l'app des deux. Un « oui » vaut pour cette publication, pas pour les suivantes.

## Publier

```bash
git pull --ff-only
npm run build
git add -A && git status --short   # relis la liste : rien de privé, rien d'inattendu
git commit -m "Ce qui change, en une phrase"
git push
```

- GitHub Pages sert la branche `main` telle quelle, dossier `build/` compris : sans `npm run build`, rien ne change en ligne.
- Une à deux minutes plus tard, vérifie que https://martypriks.github.io/agent-twenty-uno/?demo montre bien la nouveauté.
- Si `git pull` refuse parce que l'autre a publié entre-temps : enregistre ton travail dans un commit, fais `git pull --rebase`, garde les changements des deux dans `src/` et `style.css`, puis relance `npm run build` (un conflit dans `build/` ne se règle jamais à la main). Reteste avant de publier. Jamais de `git push --force`.
- Un problème en ligne : `git revert` du commit fautif, `npm run build`, commit, push. Puis cherche la cause.
- `sw.js` : si tu ajoutes ou renommes un fichier de sa liste, augmente aussi le numéro de `CACHE`.

## Ce projet est public

Tout ce qui est publié ici est visible par tout le monde, y compris l'historique.

- Jamais de clé, de mot de passe, de lien d'installation, d'adresse e-mail, ni de vrai nom de client ou de prospect : ni dans le code, ni dans la démo, ni dans les messages de commit.
- Le **lien d'installation contient la clé de l'app**. Ne le demande pas, ne l'affiche pas, ne le mets pas dans une capture. Pour développer, la démo suffit.
- Pas de service externe, de traceur ni de script chargé d'un autre site.

## Les données : ce qui passe par Martin

Les données sont dans un tableau Google. L'app lui parle par un script qui est sur le compte Google de Martin, pas dans ce projet.

**Piège : la démo accepte tout, le vrai script non.** Il ignore sans rien dire les champs qu'il ne connaît pas. Un nouveau champ a l'air de marcher en démo, puis disparaît avec les vraies données.

Ce que le script sait enregistrer (`app_ecrire`) :

| Table | Champs |
| --- | --- |
| `projets` | nom, client, etape, balle, balleDepuis, qui, echeance, montant, encaisse, contact, liens, prospect, termineLe, suiviTemps, facturation, tauxHeure, phase, reponse, motif, reponseLe |
| `taches` | projet, titre, qui, echeance, etape, ordre, faitLe, faitPar, prevu |
| `notes` | projet, titre, texte, epingle |
| `agenda` | genre, date, debut, fin, titre, qui, projet, lieu |
| `fil` | genre, projet, texte |
| `fiches` | projet, activite, site, instagram, siteActuel, pourquoi, aSavoir, offre, angle, accroche, message, relance (une par projet, pour un prospect trouvé sans l'agent) |
| `temps` | projet, tache, qui, debut, fin, note (une ligne par séance de travail ; `fin` vide = le timer tourne) |

- Les étapes d'un projet n'ont pas de table : chaque tâche porte le nom de son étape (`taches.etape`, texte libre) et sa place (`taches.ordre`, un nombre). Renommer, ajouter ou retirer une étape ne change que les tâches. Les parcours tout prêts sont dans `src/parcours.js`.
- `projets.etape` ne sert plus qu'aux anciens projets : le nombre de jalons cochés à la main avant les parcours (0 à 6). Le niveau de vente se calcule avec les tâches cochées, et ne descend jamais sous cet ancien nombre.
- Le temps : `projets.suiviTemps` (« non » pour couper le timer d'un projet), `projets.facturation` (« forfait » ou « heure »), `projets.tauxHeure` (en €), `taches.prevu` (en minutes). Le calcul est dans `src/temps.js`, les écrans dans `src/vues-temps.js`, les actions dans `src/actions-temps.js`.
- La prospection (avant le oui d'un prospect) : `projets.phase` vaut « prospection », vide (le vrai projet) ou « archive ». `projets.reponse` : « oui », « non », « plus tard » ou « sans réponse » ; `projets.motif` : la raison du non, ou la date où le recontacter (plus tard) ; `projets.reponseLe` : le jour de la réponse (en prospection : jusqu'à quand on attend avant de redemander). Cocher l'e-mail pose les dates des relances (J+5 et J+12, un week-end passe au lundi). Le calcul est dans `src/prospection.js`, les écrans dans `src/vues-prospection.js`, les actions dans `src/actions-prospection.js`. Les projets d'avant encore prospects passent en prospection tout seuls à l'ouverture, avec « Annuler ».
- Tout est enregistré en texte, 45 000 caractères au plus par champ. Supprimer = remplir `supprimeLe` : la ligne reste dans le tableau.
- Les autres actions (`app_lire`, `app_vu`, `app_noter`, `app_fait`, `app_retirer`, `app_rappel…`, `app_consigne…`, `app_credits`) sont imitées dans `src/demo.js`.
- La prospection du jour : `app_retirer` met une ligne de côté pour vous deux jusqu'à la prochaine tournée de l'agent. Les lignes d'un prospect « Perdu » ou « Ne plus contacter » sont cachées, et supprimer un projet venu de l'agent passe son prospect en « Perdu » (Annuler remet tout).
- L'idée a besoin d'un nouveau champ, d'une nouvelle table ou d'une nouvelle action ? Cherche d'abord si un champ existant suffit. Sinon, prépare-la en démo, **ne la publie pas**, et écris un court message à envoyer à Martin : ce que fait la nouveauté, la table, le champ, un exemple de valeur. Son Claude met le script à jour, et on publie ensuite.
- L'agent de prospection (celui qui cherche les prospects et envoie l'e-mail du matin) est un autre projet, chez Martin.

## Le style

- Sobre et net : cartes blanches sur gris très clair, boutons noirs en pilule, grands arrondis. Jamais de beige ni de crème.
- Pas d'ombre portée : des aplats, et un fin contour quand il faut détacher quelque chose.
- Au survol, chaque bouton s'inverse en douceur : les noirs passent en blanc avec un contour noir, les blancs et les ronds passent en noir.
- Utilise les couleurs et arrondis déjà définis en haut de `style.css` (`var(--encre)`, `var(--bleu)`, `var(--rayon)`…).
- Bleu = Martin, orange = Nino. Textes courts, en français, avec « tu ».
- Téléphone d'abord : zones à toucher d'au moins 40 px, rien qui dépasse en largeur. Menu à gauche à partir de 1000 px, onglets en bas en dessous.

## Le code

JavaScript simple, sans framework : three.js pour la mascotte, esbuild pour assembler. N'ajoute pas de dépendance sans bonne raison.

| Fichier | Rôle |
| --- | --- |
| `src/main.js` | démarrage, affichage, clics |
| `src/vues-espace.js`, `src/actions-espace.js` | Aujourd'hui, Projets, Notes, Agenda : écrans et actions |
| `src/espace.js` | données partagées, envoi au tableau, attente sans réseau |
| `src/parcours.js` | les parcours tout prêts d'un projet : étapes et tâches |
| `src/prospection.js`, `src/vues-prospection.js`, `src/actions-prospection.js` | avant le oui : l'attente, les relances, oui, non, plus tard, les archives |
| `src/glisser.js` | glisser une tâche pour la ranger : poignée à la souris, appui long au doigt |
| `src/curseur.js` | la pilule noire des sélecteurs et des onglets, qui glisse d'un choix à l'autre |
| `src/editeur.js` | éditeur de notes |
| `src/temps.js`, `src/vues-temps.js`, `src/actions-temps.js` | le timer, la page Temps, le focus |
| `src/vues.js`, `src/calculs.js` | Prospects, Agent, Rappels |
| `src/api.js`, `src/demo.js` | connexion au tableau, données de démo |
| `src/mascotte.js` | mascotte 3D |

- Les écrans sont du texte HTML : tout ce qui vient des données passe par `esc()` (ou `escLiens()`, `lienSur()`).
- Les dates sont à l'heure de Paris : `jourParis()` dans `src/outils.js`.
- Une écriture s'affiche tout de suite, puis part au tableau dans l'ordre. Passe par `src/espace.js`, sans appeler l'API à côté.
- Garde les données de démo à jour quand tu ajoutes quelque chose.

## Première fois sur un ordinateur

1. Vérifie que `git`, Node.js (20 ou plus) et `gh` sont là. S'il en manque un, dis ce que tu veux installer et demande avant.
2. `gh auth login` : la personne se connecte elle-même, avec le compte GitHub invité sur ce projet.
3. Récupère le projet (`gh repo clone MartyPriks/agent-twenty-uno`), puis fais `npm ci` dedans.
4. Règle l'adresse des commits, pour ce projet seulement, sur l'adresse « noreply » de son compte GitHub : l'historique est public.
5. Dans l'app Claude, l'aperçu a besoin de `.claude/launch.json` (pas publié, propre à chaque ordinateur) :

```json
{
  "version": "0.0.1",
  "configurations": [{ "name": "agent-app", "runtimeExecutable": "npm", "runtimeArgs": ["run", "dev"], "port": 4620 }]
}
```
