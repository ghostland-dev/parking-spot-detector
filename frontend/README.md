# Frontend React - Parking Detector

Interface React moderne pour le système de détection de places de parking.

## 🚀 Installation

```bash
cd frontend
npm install
```

## 🎯 Démarrage

```bash
npm start
```

L'application sera accessible sur `http://localhost:3000`

## 📦 Build pour Production

```bash
npm run build
```

Les fichiers optimisés seront dans le dossier `build/`

## 🔧 Configuration

Le proxy est configuré pour pointer vers `http://localhost:5000` (API Flask).

Pour changer l'URL de l'API, modifiez le fichier `package.json` :

```json
"proxy": "http://localhost:5000"
```

Ou modifiez directement les appels API dans les composants.

## 📁 Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Header.js
│   │   ├── UploadSection.js
│   │   ├── StatsCard.js
│   │   ├── ResultsSection.js
│   │   └── SpotsList.js
│   ├── styles/
│   │   ├── index.css
│   │   ├── App.css
│   │   ├── Header.css
│   │   ├── UploadSection.css
│   │   ├── StatsCard.css
│   │   ├── ResultsSection.css
│   │   └── SpotsList.css
│   ├── App.js
│   └── index.js
└── package.json
```

## 🎨 Fonctionnalités

- ✅ Upload d'images (clic ou glisser-déposer)
- ✅ Options de détection configurables
- ✅ Affichage des statistiques en temps réel
- ✅ Visualisation des résultats avec points de couleur
- ✅ Liste détaillée des places
- ✅ Design responsive et moderne
- ✅ Gestion des erreurs

## 🔗 Intégration avec l'API Flask

L'application communique avec l'API Flask via les endpoints :
- `POST /api/detect` - Détection des places de parking
- `GET /api/health` - Vérification de l'état de l'API

