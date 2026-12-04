# L'app de l'agent · Twenty Uno

Petite app web, à installer sur l'écran d'accueil, qui montre ce que fait l'agent de prospection de Twenty Uno : le journal de chaque matin, les prospects à noter d'un geste, le suivi à deux et un fil pour écrire des consignes à l'agent.

- **Aucune donnée ici.** Les prospects restent dans le tableau Google de l'agent. L'app ne les affiche qu'avec une clé privée, transmise par un lien d'installation (jamais publié).
- **Démo** avec des prospects inventés : ajoutez `?demo` à l'adresse.

## Développer

```bash
npm install
npm run dev     # http://localhost:4620
npm run build   # avant de publier : le dossier build/ est servi tel quel
```

Crédits : [three.js](https://threejs.org) (licence MIT) pour la mascotte 3D.
