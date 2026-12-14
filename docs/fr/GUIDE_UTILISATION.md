# Guide d'Utilisation - Parking Detector

## 🚀 Démarrage Rapide

### 1. Activer l'environnement virtuel
```bash
source venv/bin/activate
```

### 2. Démarrer l'application
```bash
python app.py
```

L'application sera accessible sur `http://localhost:5000`

### 3. Utiliser l'interface web
1. Ouvrez votre navigateur sur `http://localhost:5000`
2. Cliquez ou glissez-déposez une image de parking
3. Choisissez les options :
   - ✅ Détection automatique des places
   - ✅ Afficher les véhicules détectés (optionnel)
   - Style de visualisation : Points de couleur (recommandé) ou Rectangles
4. Cliquez sur "Détecter les places de parking"

## 📊 Comprendre les Résultats

### Points de Couleur
- 🔴 **Point Rouge** : Place occupée avec haute confiance
- 🟢 **Point Vert** : Place libre/disponible
- 🟡 **Point Jaune** : Place occupée avec faible confiance (statut ambigu)

### Statistiques Affichées
- **Places totales** : Nombre total de places détectées
- **Places libres** : Nombre de places disponibles
- **Places occupées** : Nombre de places prises
- **Taux de disponibilité** : Pourcentage de places libres

## 🔧 Paramètres Avancés

### Via l'API

#### Endpoint: `/api/detect`
```bash
curl -X POST \
  -F "image=@votre_image.jpg" \
  -F "auto_detect=true" \
  -F "show_vehicles=false" \
  -F "style=points" \
  http://localhost:5000/api/detect
```

#### Paramètres disponibles:
- `auto_detect`: true/false - Détection automatique des places
- `show_vehicles`: true/false - Afficher les rectangles des véhicules
- `style`: points/rectangles - Style de visualisation

## 🎯 Améliorer la Précision

### Pour de meilleurs résultats:
1. **Utilisez des images de bonne qualité** (résolution minimale recommandée: 800x600)
2. **Vue aérienne ou élevée** : Le système fonctionne mieux avec des vues du dessus
3. **Éclairage uniforme** : Évitez les ombres trop prononcées
4. **Définir manuellement les places** : Pour une précision maximale, définissez les places manuellement via l'API

### Ajuster les Seuils (Code)

Si la détection n'est pas assez précise, vous pouvez ajuster dans `parking_detector.py`:

```python
# Ligne 216 - Seuil d'occupation
occupation_threshold = 0.15  # Plus bas = plus sensible

# Ligne 30 dans object_detector.py - Seuil de confiance YOLO
conf_threshold = 0.2  # Plus bas = détecte plus de véhicules
```

## 🐛 Dépannage

### Problème: Aucune place détectée
- Vérifiez que l'image est valide
- Essayez une image avec une vue plus claire du parking
- Vérifiez les logs dans le terminal

### Problème: Toutes les places marquées comme libres
- Activez "Afficher les véhicules détectés" pour voir si YOLO détecte les voitures
- Si aucun véhicule n'est détecté, le problème vient de YOLO (vue aérienne difficile)
- Essayez de réduire le seuil de confiance dans `object_detector.py`

### Problème: Port 5000 déjà utilisé
```bash
python app.py 5001
# ou
PORT=5001 python app.py
```

## 📝 Notes Importantes

- YOLO est entraîné sur des vues latérales de voitures, donc la détection peut être moins précise avec des vues aériennes
- Le système divise automatiquement l'image en grille si aucune ligne n'est détectée
- Pour une précision maximale, définissez manuellement les places de parking

## 🔄 Mise à Jour

Pour mettre à jour les dépendances:
```bash
pip install --upgrade -r requirements.txt
```

## 📞 Support

En cas de problème, vérifiez:
1. Les logs dans le terminal
2. La console du navigateur (F12)
3. Les fichiers de test générés dans `results/`

