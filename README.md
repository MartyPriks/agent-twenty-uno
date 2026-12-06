# L'app de l'agent · Twenty Uno

Petite app web, à installer sur l'écran d'accueil, qui montre ce que fait l'agent de prospection de Twenty Uno : le journal de chaque matin, les prospects à noter d'un geste, le suivi à deux, un fil pour écrire des consignes à l'agent, et les rappels (renouvellements, expirations, relances) que l'agent met en tête de son e-mail du matin.

- **Aucune donnée ici.** Les prospects restent dans le tableau Google de l'agent. L'app ne les affiche qu'avec une clé privée, transmise par un lien d'installation (jamais publié).
- **Démo** avec des prospects inventés : ajoutez `?demo` à l'adresse.

## Développer

```bash
npm install
npm run dev     # http://localhost:4620
npm run build   # avant de publier : le dossier build/ est servi tel quel
```

Crédits :
- [three.js](https://threejs.org) (licence MIT) pour l'affichage 3D.
- La mascotte est le modèle [« 3D Jelly Blob »](https://sketchfab.com/3d-models/3d-jelly-blob-735bc16dbf73482587223c41629a3265) de harish.monolith, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Il a été modifié : allégé (18 000 faces au lieu de 300 000), intérieur de la bouche teinté, yeux et joues ajoutés par l'app (`mascotte.glb`, réglages dans `mascotte.json`).
