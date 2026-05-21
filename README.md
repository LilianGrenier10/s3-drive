# ☁️ S3 Drive — Interface web pour Amazon S3

Application web React + Express permettant de gérer un bucket S3 comme un drive : lister, uploader, télécharger, prévisualiser et supprimer des fichiers.

## ✨ Fonctionnalités

- 🪣 **Liste des buckets** (Bonus 1) : affiche tous les buckets accessibles par le compte AWS
- 📂 **Navigateur de fichiers** : browse les dossiers avec métadonnées (type, taille, date de modification)
- ⬆️ **Upload** : envoi de fichiers vers le bucket (multi-fichiers supporté)
- ⬇️ **Téléchargement** : via URL présignée (valide 5 min)
- 🗑️ **Suppression** : avec confirmation
- 🖼️ **Prévisualisation d'images** : modale avec navigation précédent/suivant et raccourcis clavier
- ⚙️ **Paramètres configurables** (Bonus 2) : credentials AWS (Access Key, Secret, Région) saisis dans l'interface et stockés dans le `localStorage`

## 🛠️ Technologies

- **Frontend** : React 19 + Vite, React Router v7, Tailwind CSS v3
- **Backend** : Node.js + Express 5 (proxy S3, évite les problèmes CORS)
- **AWS** : AWS SDK for JavaScript v3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`)

## 🏗️ Architecture

```
Navigateur (React) ──► Express (port 3001) ──► AWS S3
```

Le backend Express fait office de proxy : les credentials AWS transitent dans les headers HTTP et ne sont jamais stockés côté serveur.

## 🚀 Lancer en local (développement)

Il faut **deux terminaux** :

**Terminal 1 — Backend :**
```bash
npm install
node server.js
```

**Terminal 2 — Frontend :**
```bash
npm run dev
```

Ouvrir http://localhost:5173

## 🔑 Configuration AWS

1. Ouvrir l'onglet **Paramètres** dans l'application
2. Saisir votre **Access Key ID**, **Secret Access Key** et la **Région**
3. Cliquer sur **Enregistrer**

L'utilisateur IAM doit avoir la policy **AmazonS3FullAccess** (ou les permissions `s3:ListAllMyBuckets`, `s3:ListBucket`, `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject`).

## ☁️ Déploiement sur EC2 (production)

```bash
# Sur l'EC2 :
git clone https://github.com/LilianGrenier10/s3-drive.git
cd s3-drive
npm install
npm run build      # génère dist/ — servi par Express
node server.js     # frontend + backend sur le port 3001
```

L'app est accessible sur `http://<IP-PUBLIQUE>:3001`

### 🔄 Garder le serveur actif avec PM2

```bash
sudo npm install -g pm2
pm2 start server.js --name s3-drive
pm2 save
pm2 startup        # copier-coller la commande affichée
```
