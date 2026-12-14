# Installation du Frontend React

## 📋 Prérequis

- Node.js (version 14 ou supérieure)
- npm (généralement inclus avec Node.js)

Vérifiez l'installation :
```bash
node --version
npm --version
```

## 🚀 Installation

### 1. Installer les dépendances React

```bash
cd frontend
npm install
```

Cela installera :
- React 18.2.0
- React DOM
- React Scripts
- Axios (pour les appels API)

### 2. Démarrer le serveur de développement

```bash
npm start
```

L'application React sera accessible sur `http://localhost:3000`

**Note:** Le proxy est configuré pour rediriger les appels API vers `http://localhost:5000` (votre API Flask).

## 🔧 Configuration

### Mode Développement

1. **Terminal 1 - API Flask:**
```bash
source venv/bin/activate
python app.py
```

2. **Terminal 2 - Frontend React:**
```bash
cd frontend
npm start
```

### Mode Production

1. **Build React:**
```bash
cd frontend
npm run build
```

2. **Démarrer Flask (qui servira aussi le build React):**
```bash
source venv/bin/activate
python app.py
```

L'application sera accessible sur `http://localhost:5000` et servira automatiquement le frontend React.

## 📁 Structure du Frontend

```
frontend/
├── public/
│   └── index.html          # Template HTML
├── src/
│   ├── components/          # Composants React
│   │   ├── Header.js        # En-tête
│   │   ├── UploadSection.js # Zone d'upload
│   │   ├── StatsCard.js     # Cartes de statistiques
│   │   ├── ResultsSection.js # Section résultats
│   │   └── SpotsList.js     # Liste des places
│   ├── styles/             # Fichiers CSS
│   ├── App.js              # Composant principal
│   └── index.js            # Point d'entrée
├── package.json            # Dépendances
└── README.md               # Documentation
```

## 🎨 Fonctionnalités

- ✅ Upload d'images (clic ou glisser-déposer)
- ✅ Options de détection configurables
- ✅ Affichage des statistiques en temps réel
- ✅ Visualisation des résultats avec points de couleur
- ✅ Liste détaillée des places
- ✅ Design responsive et moderne
- ✅ Gestion des erreurs
- ✅ Animations et transitions fluides

## 🔗 Communication avec l'API

Le frontend communique avec l'API Flask via :
- `POST /api/detect` - Détection des places de parking
- `GET /api/health` - Vérification de l'état

Le proxy dans `package.json` redirige automatiquement les appels vers `http://localhost:5000`.

## 🐛 Dépannage

### Erreur: "Cannot find module"
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Erreur: Port 3000 déjà utilisé
Le serveur React vous proposera automatiquement d'utiliser un autre port.

### L'API ne répond pas
Vérifiez que l'API Flask est bien démarrée sur le port 5000 :
```bash
curl http://localhost:5000/api/health
```

## 📦 Build pour Production

```bash
cd frontend
npm run build
```

Les fichiers optimisés seront dans `frontend/build/` et seront automatiquement servis par Flask.

## 🎯 Prochaines Étapes

1. Installer les dépendances : `cd frontend && npm install`
2. Démarrer l'API Flask : `python app.py`
3. Démarrer React : `cd frontend && npm start`
4. Ouvrir `http://localhost:3000` dans votre navigateur

