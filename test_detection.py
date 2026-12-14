"""
Script de test pour le système de détection de parking
"""
import cv2
import numpy as np
from object_detector import ObjectDetector
from parking_detector import ParkingDetector


def test_detection(image_path: str):
    """
    Teste la détection sur une image
    
    Args:
        image_path: Chemin vers l'image à tester
    """
    print(f"🔍 Test de détection sur: {image_path}")
    
    # Charge l'image
    image = cv2.imread(image_path)
    if image is None:
        print(f"❌ Impossible de charger l'image: {image_path}")
        return
    
    print(f"✅ Image chargée: {image.shape[1]}x{image.shape[0]} pixels")
    
    # Initialise les détecteurs
    print("🤖 Initialisation des détecteurs...")
    object_detector = ObjectDetector()
    parking_detector = ParkingDetector(object_detector)
    
    # Détecte les places de parking
    print("📍 Détection des places de parking...")
    parking_spots = parking_detector.detect_parking_spots_auto(image)
    print(f"✅ {len(parking_spots)} places détectées")
    
    # Vérifie la disponibilité
    print("🚗 Vérification de la disponibilité...")
    result = parking_detector.check_availability(image, parking_spots)
    
    # Affiche les résultats
    print("\n📊 RÉSULTATS:")
    print(f"   Places totales: {result['total_spots']}")
    print(f"   Places libres: {result['available_spots']}")
    print(f"   Places occupées: {result['occupied_spots']}")
    print(f"   Taux de disponibilité: {result['availability_rate']*100:.1f}%")
    
    # Dessine les résultats
    annotated_image = parking_detector.draw_parking_spots(image, result)
    
    # Sauvegarde l'image annotée
    output_path = image_path.replace('.', '_result.')
    cv2.imwrite(output_path, annotated_image)
    print(f"\n💾 Image annotée sauvegardée: {output_path}")
    
    # Affiche l'image (nécessite un environnement graphique)
    try:
        cv2.imshow('Résultat de la détection', annotated_image)
        print("👀 Appuyez sur une touche pour fermer la fenêtre...")
        cv2.waitKey(0)
        cv2.destroyAllWindows()
    except:
        print("ℹ️  Affichage graphique non disponible (mode headless)")


if __name__ == '__main__':
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python test_detection.py <chemin_vers_image>")
        print("Exemple: python test_detection.py test_image.jpg")
    else:
        test_detection(sys.argv[1])

