"""
Module de détection de places de parking et leur disponibilité
"""
import cv2
import numpy as np
from typing import List, Tuple, Dict, Optional
from object_detector import ObjectDetector


class ParkingDetector:
    """Détecteur de places de parking avec calcul de disponibilité"""
    
    def __init__(self, object_detector: ObjectDetector):
        """
        Initialise le détecteur de parking
        
        Args:
            object_detector: Instance de ObjectDetector pour détecter les voitures
        """
        self.object_detector = object_detector
        self.parking_spots = []  # Liste des places de parking définies
    
    def detect_parking_spots_auto(self, image: np.ndarray) -> List[Dict]:
        """
        Détecte automatiquement les places de parking dans l'image
        Utilise la détection de lignes et de contours
        
        Args:
            image: Image numpy array (BGR)
            
        Returns:
            Liste de places de parking détectées
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Applique un flou gaussien
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Détection de bords avec Canny
        edges = cv2.Canny(blurred, 50, 150)
        
        # Détection de lignes avec HoughLinesP
        lines = cv2.HoughLinesP(edges, 1, np.pi/180, 100, 
                               minLineLength=50, maxLineGap=10)
        
        # Groupe les lignes pour former des rectangles (places de parking)
        parking_spots = self._group_lines_to_spots(lines, image.shape)
        
        return parking_spots
    
    def _group_lines_to_spots(self, lines: Optional[np.ndarray],
                              image_shape: Tuple) -> List[Dict]:
        """
        Groupe les lignes détectées en places de parking
        Si aucune ligne n'est détectée, crée une grille automatique
        
        Args:
            lines: Lignes détectées par HoughLinesP (peut être None)
            image_shape: Dimensions de l'image (height, width, channels)
            
        Returns:
            Liste de places de parking
        """
        # Pour une détection simple, on divise l'image en grille
        # Même sans lignes détectées, on crée une grille par défaut
        height, width = image_shape[:2]
        
        # Calcule automatiquement le nombre de lignes et colonnes basé sur la taille de l'image
        # Assume qu'une place de parking fait environ 200-300 pixels de large
        estimated_spot_width = 250
        estimated_spot_height = 150
        
        cols = max(4, int(width / estimated_spot_width))
        rows = max(3, int(height / estimated_spot_height))
        
        # Limite le nombre de places pour éviter une grille trop fine
        cols = min(cols, 8)
        rows = min(rows, 6)
        
        spot_height = height // rows
        spot_width = width // cols
        
        spots = []
        for i in range(rows):
            for j in range(cols):
                x1 = j * spot_width
                y1 = i * spot_height
                x2 = (j + 1) * spot_width
                y2 = (i + 1) * spot_height
                
                # Vérifie que la place a une taille minimale raisonnable
                if (x2 - x1) > 20 and (y2 - y1) > 20:
                    spots.append({
                        'id': len(spots),
                        'bbox': [int(x1), int(y1), int(x2), int(y2)],
                        'occupied': False
                    })
        
        return spots
    
    def set_parking_spots(self, spots: List[Dict]):
        """
        Définit manuellement les places de parking
        
        Args:
            spots: Liste de dictionnaires avec 'bbox' [x1, y1, x2, y2]
        """
        self.parking_spots = spots
    
    def check_availability(self, image: np.ndarray, 
                          parking_spots: Optional[List[Dict]] = None) -> Dict:
        """
        Vérifie la disponibilité des places de parking
        
        Args:
            image: Image numpy array
            parking_spots: Places de parking (optionnel, utilise self.parking_spots si None)
            
        Returns:
            Dictionnaire avec les résultats:
            {
                'total_spots': int,
                'occupied_spots': int,
                'available_spots': int,
                'spots': [{'id': int, 'bbox': [...], 'occupied': bool, 'confidence': float}]
            }
        """
        if parking_spots is None:
            if not self.parking_spots:
                # Détection automatique si aucune place n'est définie
                parking_spots = self.detect_parking_spots_auto(image)
            else:
                parking_spots = self.parking_spots.copy()
        
        # Détecte les véhicules dans l'image
        vehicle_detections = self.object_detector.detect_vehicles(image)
        
        # Debug: stocke le nombre de véhicules détectés
        num_vehicles_detected = len(vehicle_detections)
        
        # Vérifie chaque place de parking
        for spot in parking_spots:
            spot['occupied'] = False
            spot['confidence'] = 0.0
            spot['status'] = 'available'  # Par défaut, la place est disponible
            
            spot_x1, spot_y1, spot_x2, spot_y2 = spot['bbox']
            spot_area = (spot_x2 - spot_x1) * (spot_y2 - spot_y1)
            
            if spot_area == 0:
                continue
            
            spot_center_x = (spot_x1 + spot_x2) / 2
            spot_center_y = (spot_y1 + spot_y2) / 2
            
            # Vérifie si un véhicule chevauche cette place
            best_match_confidence = 0.0
            best_match_coverage = 0.0
            
            for vehicle in vehicle_detections:
                veh_x1, veh_y1, veh_x2, veh_y2 = vehicle['bbox']
                
                # Calcul de l'intersection (zone commune)
                inter_x1 = max(spot_x1, veh_x1)
                inter_y1 = max(spot_y1, veh_y1)
                inter_x2 = min(spot_x2, veh_x2)
                inter_y2 = min(spot_y2, veh_y2)
                
                if inter_x1 < inter_x2 and inter_y1 < inter_y2:
                    inter_area = (inter_x2 - inter_x1) * (inter_y2 - inter_y1)
                    
                    # Calcule le pourcentage de la place couverte par le véhicule
                    coverage_ratio = inter_area / spot_area if spot_area > 0 else 0.0
                    
                    # Calcule aussi l'IoU pour une meilleure détection
                    veh_area = (veh_x2 - veh_x1) * (veh_y2 - veh_y1)
                    union_area = spot_area + veh_area - inter_area
                    iou = inter_area / union_area if union_area > 0 else 0.0
                    
                    # Calcule les centres (déjà calculés plus haut, mais on les recalcule ici pour clarté)
                    veh_center_x = (veh_x1 + veh_x2) / 2
                    veh_center_y = (veh_y1 + veh_y2) / 2
                    
                    # Distance du centre du véhicule au centre de la place
                    center_distance = ((veh_center_x - spot_center_x)**2 + (veh_center_y - spot_center_y)**2)**0.5
                    spot_diagonal = ((spot_x2 - spot_x1)**2 + (spot_y2 - spot_y1)**2)**0.5
                    normalized_distance = center_distance / spot_diagonal if spot_diagonal > 0 else 1.0
                    
                    # Calcule un score d'occupation basé sur plusieurs facteurs
                    detection_confidence = vehicle['confidence']
                    
                    # Score combiné pour déterminer si la place est occupée
                    # Plus le score est élevé, plus la place est probablement occupée
                    occupation_score = 0.0
                    
                    # Facteur 1: Pourcentage de recouvrement (poids: 50% - plus important)
                    occupation_score += coverage_ratio * 0.5
                    
                    # Facteur 2: IoU (poids: 25%)
                    occupation_score += iou * 0.25
                    
                    # Facteur 3: Proximité du centre (poids: 15%)
                    if normalized_distance < 0.6:  # Zone plus large
                        proximity_score = (0.6 - normalized_distance) / 0.6
                        occupation_score += proximity_score * 0.15
                    
                    # Facteur 4: Confiance de détection du véhicule (poids: 10%)
                    occupation_score += detection_confidence * 0.1
                    
                    # Seuil d'occupation ajustable (plus bas = plus sensible)
                    # Ajusté pour mieux détecter les places occupées
                    # Seuil plus bas pour détecter même les chevauchements partiels
                    occupation_threshold = 0.12
                    
                    if occupation_score > occupation_threshold:
                        spot['occupied'] = True
                        # Utilise la confiance du véhicule pondérée par le score d'occupation
                        weighted_confidence = detection_confidence * min(occupation_score * 2, 1.0)
                        spot['confidence'] = max(spot['confidence'], weighted_confidence)
                        spot['status'] = 'occupied'
                        
                        # Garde trace du meilleur match pour les statistiques
                        if coverage_ratio > best_match_coverage:
                            best_match_coverage = coverage_ratio
                            best_match_confidence = weighted_confidence
        
        # Calcule les statistiques
        occupied_count = sum(1 for spot in parking_spots if spot['occupied'])
        available_count = len(parking_spots) - occupied_count
        
        return {
            'total_spots': len(parking_spots),
            'occupied_spots': occupied_count,
            'available_spots': available_count,
            'availability_rate': available_count / len(parking_spots) if parking_spots else 0,
            'spots': parking_spots,
            'vehicles_detected': num_vehicles_detected  # Debug info
        }
    
    def draw_parking_spots(self, image: np.ndarray, 
                          result: Dict, show_vehicles: bool = False, 
                          style: str = 'points') -> np.ndarray:
        """
        Dessine les places de parking sur l'image avec leur statut
        
        Args:
            image: Image numpy array
            result: Résultat de check_availability
            show_vehicles: Si True, dessine aussi les véhicules détectés
            style: 'points' pour des points de couleur, 'rectangles' pour des rectangles
            
        Returns:
            Image avec les places de parking dessinées
        """
        img_copy = image.copy()
        
        # Dessine d'abord les véhicules détectés (optionnel, pour debug)
        if show_vehicles:
            vehicle_detections = self.object_detector.detect_vehicles(image)
            for vehicle in vehicle_detections:
                x1, y1, x2, y2 = vehicle['bbox']
                # Dessine les véhicules en bleu clair
                cv2.rectangle(img_copy, (x1, y1), (x2, y2), (255, 200, 0), 2)
        
        # Dessine les places de parking
        for spot in result['spots']:
            x1, y1, x2, y2 = spot['bbox']
            occupied = spot['occupied']
            confidence = spot.get('confidence', 0.0)
            
            # Calcule le centre de la place
            center_x = (x1 + x2) // 2
            center_y = (y1 + y2) // 2
            
            if style == 'points':
                # Style avec points de couleur (comme dans l'exemple)
                # Rouge si occupé, vert si libre
                if occupied:
                    # Occupé - point rouge bien visible
                    color = (0, 0, 255)  # Rouge BGR
                    radius = 10  # Point plus grand pour meilleure visibilité
                else:
                    # Libre - point vert bien visible
                    color = (0, 255, 0)  # Vert BGR
                    radius = 10  # Point plus grand pour meilleure visibilité
                
                # Dessine le point avec un contour blanc pour meilleure visibilité
                cv2.circle(img_copy, (center_x, center_y), radius + 2, (255, 255, 255), -1)  # Fond blanc
                cv2.circle(img_copy, (center_x, center_y), radius, color, -1)  # Point coloré
                cv2.circle(img_copy, (center_x, center_y), radius, (255, 255, 255), 2)  # Contour blanc épais
            
            else:
                # Style avec rectangles (ancien style)
                color = (0, 0, 255) if occupied else (0, 255, 0)
                thickness = 2
                
                # Dessine le rectangle
                cv2.rectangle(img_copy, (x1, y1), (x2, y2), color, thickness)
                
                # Ajoute le label
                status = "OCCUPIED" if occupied else "FREE"
                label = f"#{spot['id']} - {status}"
                
                # Fond pour le texte
                (w, h), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
                cv2.rectangle(img_copy, (x1, y1 - h - 10), (x1 + w, y1), color, -1)
                cv2.putText(img_copy, label, (x1, y1 - 5), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        
        # Ajoute les statistiques en haut de l'image avec meilleur contraste
        stats_text = f"Free: {result['available_spots']}/{result['total_spots']} " \
                    f"({result['availability_rate']*100:.1f}%)"
        # Fond semi-transparent sombre pour le texte
        (w, h), baseline = cv2.getTextSize(stats_text, cv2.FONT_HERSHEY_SIMPLEX, 1.2, 3)
        text_x, text_y = 15, 40
        cv2.rectangle(img_copy, (text_x - 5, text_y - h - 5), 
                     (text_x + w + 5, text_y + baseline + 5), (0, 0, 0), -1)
        cv2.putText(img_copy, stats_text, (text_x, text_y), 
                   cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)
        
        return img_copy

