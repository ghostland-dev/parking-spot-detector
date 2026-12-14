"""
Application Flask principale pour le système de détection de parking
"""
import os
import cv2
import numpy as np
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import base64

from object_detector import ObjectDetector
from parking_detector import ParkingDetector

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
RESULTS_FOLDER = 'results'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp'}

# Crée les dossiers nécessaires
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULTS_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max

# Initialise les détecteurs (lazy loading pour éviter les erreurs au démarrage)
object_detector = None
parking_detector = None

def init_detectors():
    """Initialise les détecteurs (appelé à la première utilisation)"""
    global object_detector, parking_detector
    if object_detector is None:
        try:
            object_detector = ObjectDetector()
            parking_detector = ParkingDetector(object_detector)
        except Exception as e:
            print(f"⚠️  Erreur lors de l'initialisation des détecteurs: {e}")
            raise


def allowed_file(filename):
    """Vérifie si le fichier a une extension autorisée"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def image_to_base64(image: np.ndarray) -> str:
    """Convertit une image numpy en base64"""
    _, buffer = cv2.imencode('.jpg', image)
    img_base64 = base64.b64encode(buffer).decode('utf-8')
    return img_base64


@app.route('/')
def index():
    """Page d'accueil - Redirige vers React si disponible, sinon template HTML"""
    # Vérifie si le build React existe
    react_build_path = os.path.join(os.path.dirname(__file__), 'frontend', 'build')
    if os.path.exists(react_build_path):
        return send_from_directory(react_build_path, 'index.html')
    # Sinon, utilise le template HTML
    return render_template('index.html')

@app.route('/static/<path:path>')
def serve_react_static(path):
    """Sert les fichiers statiques du build React"""
    react_build_path = os.path.join(os.path.dirname(__file__), 'frontend', 'build', 'static')
    if os.path.exists(react_build_path):
        return send_from_directory(react_build_path, path)
    return '', 404


@app.route('/api/detect', methods=['POST'])
def detect_parking():
    """
    API endpoint pour détecter la disponibilité des places de parking
    
    Accepte:
    - Fichier image dans le champ 'image'
    - Optionnel: 'auto_detect' (true/false) pour la détection automatique des places
    """
    global object_detector, parking_detector
    init_detectors()
    
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if file and allowed_file(file.filename):
        try:
            # Lit l'image
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # Charge l'image avec OpenCV
            image = cv2.imread(filepath)
            if image is None:
                return jsonify({'error': 'Could not read the image'}), 400
            
            # Vérifie la disponibilité des places
            auto_detect = request.form.get('auto_detect', 'true').lower() == 'true'
            show_vehicles = request.form.get('show_vehicles', 'false').lower() == 'true'
            
            if auto_detect:
                # Détection automatique des places
                parking_spots = parking_detector.detect_parking_spots_auto(image)
            else:
                parking_spots = None
            
            result = parking_detector.check_availability(image, parking_spots)
            
            # Style de visualisation (points ou rectangles) - par défaut: points
            visualization_style = request.form.get('style', 'points').lower()
            if visualization_style not in ['points', 'rectangles']:
                visualization_style = 'points'  # Par défaut si valeur invalide
            
            # Dessine les résultats sur l'image (avec option pour afficher les véhicules)
            annotated_image = parking_detector.draw_parking_spots(
                image, result, 
                show_vehicles=show_vehicles,
                style=visualization_style
            )
            
            # Convertit l'image annotée en base64
            image_base64 = image_to_base64(annotated_image)
            
            # Sauvegarde l'image résultante
            result_filename = f"result_{filename}"
            result_path = os.path.join(RESULTS_FOLDER, result_filename)
            cv2.imwrite(result_path, annotated_image)
            
            # Prépare la réponse
            response = {
                'success': True,
                'total_spots': result['total_spots'],
                'occupied_spots': result['occupied_spots'],
                'available_spots': result['available_spots'],
                'availability_rate': round(result['availability_rate'] * 100, 2),
                'spots': result['spots'],
                'annotated_image': image_base64,
                'result_image_url': f'/results/{result_filename}',
                'vehicles_detected': result.get('vehicles_detected', 0)  # Info de debug
            }
            
            return jsonify(response)
            
        except Exception as e:
            return jsonify({'error': f'Processing error: {str(e)}'}), 500
    
    return jsonify({'error': 'File type not allowed'}), 400


@app.route('/api/detect/base64', methods=['POST'])
def detect_parking_base64():
    """
    API endpoint pour détecter via une image en base64
    """
    global object_detector, parking_detector
    init_detectors()
    
    try:
        data = request.get_json()
        
        if 'image' not in data:
            return jsonify({'error': 'No image provided'}), 400
        
        # Décode l'image base64
        image_data = data['image']
        if ',' in image_data:
            image_data = image_data.split(',')[1]
        
        image_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Could not decode the image'}), 400
        
        # Vérifie la disponibilité
        auto_detect = data.get('auto_detect', True)
        
        if auto_detect:
            parking_spots = parking_detector.detect_parking_spots_auto(image)
        else:
            parking_spots = None
        
        result = parking_detector.check_availability(image, parking_spots)
        
        # Style de visualisation (par défaut: points)
        visualization_style = data.get('style', 'points')
        if visualization_style not in ['points', 'rectangles']:
            visualization_style = 'points'
        
        # Dessine les résultats
        annotated_image = parking_detector.draw_parking_spots(image, result, style=visualization_style)
        image_base64 = image_to_base64(annotated_image)
        
        response = {
            'success': True,
            'total_spots': result['total_spots'],
            'occupied_spots': result['occupied_spots'],
            'available_spots': result['available_spots'],
            'availability_rate': round(result['availability_rate'] * 100, 2),
            'spots': result['spots'],
            'annotated_image': image_base64,
            'vehicles_detected': result.get('vehicles_detected', 0)  # Info de debug
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'error': f'Processing error: {str(e)}'}), 500


@app.route('/results/<filename>')
def result_file(filename):
    """Sert les images de résultats"""
    return send_from_directory(RESULTS_FOLDER, filename)


@app.route('/api/health', methods=['GET'])
def health():
    """Endpoint de santé pour vérifier que l'API fonctionne"""
    return jsonify({
        'status': 'healthy',
        'message': 'Parking Detector API is running'
    })


if __name__ == '__main__':
    import sys
    
    # Permet de spécifier un port différent via variable d'environnement ou argument
    port = int(os.environ.get('PORT', 5000))
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            print(f"⚠️  Port invalide: {sys.argv[1]}, utilisation du port par défaut: {port}")
    
    print("🚗 Démarrage du système de détection de parking...")
    print(f"📡 API disponible sur http://localhost:{port}")
    print(f"🌐 Interface web disponible sur http://localhost:{port}")
    
    try:
        app.run(debug=os.environ.get('FLASK_DEBUG') == '1', host='0.0.0.0', port=port)
    except OSError as e:
        if "Address already in use" in str(e) or "Port already in use" in str(e):
            print(f"\n❌ Erreur: Le port {port} est déjà utilisé.")
            print(f"💡 Solution: Utilisez un autre port avec:")
            print(f"   python app.py {port + 1}")
            print(f"   ou définissez la variable d'environnement PORT:")
            print(f"   PORT={port + 1} python app.py")
        else:
            raise

