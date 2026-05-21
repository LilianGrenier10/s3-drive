# S3 Drive — Interface web pour Amazon S3

Application web React permettant de gérer un bucket S3 comme un drive : lister, uploader, télécharger et supprimer des fichiers.

## Fonctionnalités

- **Liste des buckets** (Bonus 1) : affiche tous les buckets accessibles par le compte AWS
- **Navigateur de fichiers** : browse les dossiers avec métadonnées (type, taille, date)
- **Upload** : envoi de fichiers vers le bucket (multi-fichiers supporté)
- **Téléchargement** : via URL présignée (valide 5 min)
- **Suppression** : avec confirmation
- **Paramètres configurables** (Bonus 2) : credentials AWS (Access Key, Secret, Région) saisis dans l'interface et stockés dans le `localStorage`

## Technologies

- React 19 + Vite
- AWS SDK for JavaScript v3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`)
- React Router v7
- Tailwind CSS v3

## Installation & démarrage

```bash
npm install
npm run dev
```

Ouvrir http://localhost:5173

## Configuration AWS

1. Ouvrir l'onglet **Paramètres** dans l'application
2. Saisir votre **Access Key ID**, **Secret Access Key** et la **Région**
3. Cliquer sur **Enregistrer** — les credentials sont stockés dans le navigateur (localStorage)

## Configuration CORS du bucket S3

Pour que l'application puisse accéder à S3 depuis le navigateur, configurez la politique CORS de votre bucket :

Dans AWS Console → S3 → votre bucket → Permissions → Cross-origin resource sharing (CORS) :

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedOrigins": ["http://localhost:5173"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

> En production, remplacez `http://localhost:5173` par l'URL de déploiement.

## Build production

```bash
npm run build
```

Les fichiers sont générés dans `dist/`.
