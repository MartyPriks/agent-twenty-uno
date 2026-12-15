# L'app de l'agent · Twenty Uno

Petite app web, à installer sur l'écran d'accueil : l'espace de travail de Martin et Nino, et le tableau de bord de leur agent de prospection.

- **Aujourd'hui** : ce que l'autre a fait pendant ton absence, ta journée, la prospection préparée par l'agent.
- **Projets** : un parcours d'étapes tout prêt (la maquette de l'accueil d'abord, ou le devis d'abord), que chaque projet adapte ; la prochaine tâche bien en vue, avec vos Memoji ; « la balle est chez… » (Martin, Nino ou le client), l'argent à encaisser, un fil par projet. La fiche du prospect est dans son projet : site actuel, infos, message à envoyer. Elle vient de l'agent, ou vous la remplissez vous-mêmes.
- **Notes** : partagées, enregistrées toutes seules. Si vous modifiez la même en même temps, les deux versions sont gardées.
- **Agenda** : qui bosse quand, les moments à deux, rendez-vous, livraisons, rappels.
- **Prospects** et **Agent** : avis, suivi, consignes, journal, crédits.

Ajout rapide : « maquette @nino vendredi #galet » crée la tâche, pour la bonne personne, à la bonne date, dans le bon projet. Avec une heure, c'est un rendez-vous. Sans réseau, les changements attendent sur l'appareil et partent dès que possible.

- **Aucune donnée ici.** Les prospects restent dans le tableau Google de l'agent. L'app ne les affiche qu'avec une clé privée, transmise par un lien d'installation (jamais publié).
- **Démo** avec des données inventées : ajoutez `?demo` à l'adresse.

## Développer

```bash
npm install
npm run dev     # http://localhost:4620
npm run build   # avant de publier : le dossier build/ est servi tel quel
```

Crédits :
- [three.js](https://threejs.org) (licence MIT) pour l'affichage 3D.
- La mascotte est le modèle [« 3D Jelly Blob »](https://sketchfab.com/3d-models/3d-jelly-blob-735bc16dbf73482587223c41629a3265) de harish.monolith, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Il a été modifié : allégé (18 000 faces au lieu de 300 000), intérieur de la bouche teinté, yeux et joues ajoutés par l'app (`mascotte.glb`, réglages dans `mascotte.json`).
