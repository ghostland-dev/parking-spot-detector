"""
Script de test complet du système de détection de parking
"""
import cv2
import numpy as np
from object_detector import ObjectDetector
from parking_detector import ParkingDetector
import sys
import os


def create_test_image():
    """Crée une image de test avec des rectangles simulant des voitures"""
    # Crée une image de parking (800x600)
    img = np.ones((600, 800, 3), dtype=np.uint8) * 240  # Fond gris clair
    
    # Dessine des lignes de parking (simulation)
    for i in range(4):
        y = 150 * (i + 1)
        cv2.line(img, (0, y), (800, y), (200, 200, 200), 2)
    
    for j in range(5):
        x = 160 * (j + 1)
        cv2.line(img, (x, 0), (x, 600), (200, 200, 200), 2)
    
    # Ajoute quelques "voitures" (rectangles sombres)
    # Rangée 1 - quelques voitures
    cv2.rectangle(img, (20, 20), (140, 130), (50, 50, 50), -1)  # Voiture 1
    cv2.rectangle(img, (180, 20), (300, 130), (60, 60, 60), -1)  # Voiture 2
    # Place 3 vide
    cv2.rectangle(img, (500, 20), (620, 130), (55, 55, 55), -1)  # Voiture 3
    
    # Rangée 2
    cv2.rectangle(img, (20, 170), (140, 280), (50, 50, 50), -1)  # Voiture 4
    # Place 2 vide
    cv2.rectangle(img, (340, 170), (460, 280), (60, 60, 60), -1)  # Voiture 5
    
    # Rangée 3 - toutes libres sauf une
    cv2.rectangle(img, (180, 320), (300, 430), (55, 55, 55), -1)  # Voiture 6
    
    # Rangée 4
    cv2.rectangle(img, (20, 470), (140, 580), (50, 50, 50), -1)  # Voiture 7
    cv2.rectangle(img, (340, 470), (460, 580), (60, 60, 60), -1)  # Voiture 8
    
    return img


def test_detection_system():
    """Teste le système complet de détection"""
    print("=" * 60)
    print("🧪 TEST COMPLET DU SYSTÈME DE DÉTECTION DE PARKING")
    print("=" * 60)
    
    # Crée une image de test
    print("\n1️⃣ Création d'une image de test...")
    test_image = create_test_image()
    print(f"   ✅ Image créée: {test_image.shape[1]}x{test_image.shape[0]} pixels")
    
    # Initialise les détecteurs
    print("\n2️⃣ Initialisation des détecteurs...")
    try:
        object_detector = ObjectDetector()
        parking_detector = ParkingDetector(object_detector)
        print("   ✅ Détecteurs initialisés")
    except Exception as e:
        print(f"   ❌ Erreur lors de l'initialisation: {e}")
        return False
    
    # Test 1: Détection automatique des places
    print("\n3️⃣ Test de détection automatique des places...")
    try:
        parking_spots = parking_detector.detect_parking_spots_auto(test_image)
        print(f"   ✅ {len(parking_spots)} places détectées")
        if len(parking_spots) == 0:
            print("   ⚠️  Aucune place détectée - problème potentiel")
            return False
    except Exception as e:
        print(f"   ❌ Erreur lors de la détection des places: {e}")
        return False
    
    # Test 2: Détection des véhicules
    print("\n4️⃣ Test de détection des véhicules...")
    try:
        vehicles = object_detector.detect_vehicles(test_image)
        print(f"   ✅ {len(vehicles)} véhicule(s) détecté(s)")
        if len(vehicles) > 0:
            for i, v in enumerate(vehicles):
                print(f"      Véhicule {i+1}: {v['class']} (confiance: {v['confidence']:.2f})")
    except Exception as e:
        print(f"   ❌ Erreur lors de la détection des véhicules: {e}")
        return False
    
    # Test 3: Vérification de la disponibilité
    print("\n5️⃣ Test de vérification de disponibilité...")
    try:
        result = parking_detector.check_availability(test_image, parking_spots)
        print(f"   ✅ Analyse terminée")
        print(f"      - Places totales: {result['total_spots']}")
        print(f"      - Places occupées: {result['occupied_spots']}")
        print(f"      - Places libres: {result['available_spots']}")
        print(f"      - Taux de disponibilité: {result['availability_rate']*100:.1f}%")
        print(f"      - Véhicules détectés: {result.get('vehicles_detected', 0)}")
        
        # Vérifie que le résultat est cohérent
        if result['total_spots'] != result['occupied_spots'] + result['available_spots']:
            print("   ⚠️  Incohérence dans les statistiques!")
            return False
        
    except Exception as e:
        print(f"   ❌ Erreur lors de la vérification: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    # Test 4: Visualisation
    print("\n6️⃣ Test de visualisation...")
    try:
        # Test avec points
        img_points = parking_detector.draw_parking_spots(test_image, result, style='points')
        print("   ✅ Visualisation avec points: OK")
        
        # Test avec rectangles
        img_rects = parking_detector.draw_parking_spots(test_image, result, style='rectangles')
        print("   ✅ Visualisation avec rectangles: OK")
        
        # Sauvegarde les images de test
        cv2.imwrite('test_result_points.jpg', img_points)
        cv2.imwrite('test_result_rectangles.jpg', img_rects)
        print("   ✅ Images de test sauvegardées")
        
    except Exception as e:
        print(f"   ❌ Erreur lors de la visualisation: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    print("\n" + "=" * 60)
    print("✅ TOUS LES TESTS SONT PASSÉS AVEC SUCCÈS!")
    print("=" * 60)
    return True


if __name__ == '__main__':
    success = test_detection_system()
    sys.exit(0 if success else 1)

