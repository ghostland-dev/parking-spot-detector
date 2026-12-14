"""
Module de détection d'objets (voitures) utilisant YOLO
"""
import cv2
import numpy as np
from ultralytics import YOLO
from typing import List, Tuple, Dict
import os


class ObjectDetector:
    """Détecteur d'objets pour identifier les voitures dans les images"""
    
    def __init__(self, model_path: str = None):
        """
        Initialise le détecteur d'objets
        
        Args:
            model_path: Chemin vers le modèle YOLO personnalisé (optionnel)
        """
        if model_path and os.path.exists(model_path):
            self.model = YOLO(model_path)
        else:
            # Utilise YOLOv8 pré-entraîné (téléchargé automatiquement)
            self.model = YOLO('yolov8n.pt')
        
        # Classes COCO pour les véhicules (voiture, bus, camion, moto)
        self.vehicle_classes = [2, 3, 5, 7]  # car, motorcycle, bus, truck
    
    def detect_vehicles(self, image: np.ndarray, conf_threshold: float = 0.15) -> List[Dict]:
        """
        Détecte les véhicules dans une image
        
        Args:
            image: Image numpy array (BGR)
            conf_threshold: Seuil de confiance minimum (défaut: 0.25)
            
        Returns:
            Liste de dictionnaires contenant les détections:
            [{
                'bbox': [x1, y1, x2, y2],
                'confidence': float,
                'class': str
            }]
        """
        # Effectue la détection avec un seuil de confiance
        results = self.model(image, conf=conf_threshold, verbose=False)
        
        detections = []
        for result in results:
            boxes = result.boxes
            for box in boxes:
                # Vérifie si c'est un véhicule
                if int(box.cls) in self.vehicle_classes:
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    confidence = float(box.conf[0].cpu().numpy())
                    
                    # Filtre par seuil de confiance
                    if confidence >= conf_threshold:
                        # Nom de la classe
                        class_name = self.model.names[int(box.cls)]
                        
                        detections.append({
                            'bbox': [int(x1), int(y1), int(x2), int(y2)],
                            'confidence': confidence,
                            'class': class_name
                        })
        
        return detections
    
    def draw_detections(self, image: np.ndarray, detections: List[Dict]) -> np.ndarray:
        """
        Dessine les détections sur l'image
        
        Args:
            image: Image numpy array
            detections: Liste de détections
            
        Returns:
            Image avec les détections dessinées
        """
        img_copy = image.copy()
        
        for det in detections:
            x1, y1, x2, y2 = det['bbox']
            confidence = det['confidence']
            class_name = det['class']
            
            # Dessine le rectangle
            cv2.rectangle(img_copy, (x1, y1), (x2, y2), (0, 255, 0), 2)
            
            # Ajoute le label
            label = f"{class_name}: {confidence:.2f}"
            (w, h), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(img_copy, (x1, y1 - h - 10), (x1 + w, y1), (0, 255, 0), -1)
            cv2.putText(img_copy, label, (x1, y1 - 5), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)
        
        return img_copy

