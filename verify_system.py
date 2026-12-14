"""
Script de vérification complète du système
Vérifie que tous les composants fonctionnent correctement
"""
import sys
import os

def verify_imports():
    """Vérifie que tous les modules peuvent être importés"""
    print("🔍 Vérification des imports...")
    try:
        import cv2
        import numpy as np
        from flask import Flask
        from ultralytics import YOLO
        from object_detector import ObjectDetector
        from parking_detector import ParkingDetector
        from app import app
        print("   ✅ Tous les imports réussis")
        return True
    except Exception as e:
        print(f"   ❌ Erreur d'import: {e}")
        return False

def verify_structure():
    """Vérifie la structure des fichiers"""
    print("\n🔍 Vérification de la structure...")
    required_files = [
        'app.py',
        'object_detector.py',
        'parking_detector.py',
        'templates/index.html',
        'static/style.css',
        'static/script.js',
        'requirements.txt'
    ]
    
    missing = []
    for file in required_files:
        if not os.path.exists(file):
            missing.append(file)
    
    if missing:
        print(f"   ❌ Fichiers manquants: {', '.join(missing)}")
        return False
    else:
        print("   ✅ Tous les fichiers requis sont présents")
        return True

def verify_directories():
    """Vérifie que les répertoires nécessaires existent"""
    print("\n🔍 Vérification des répertoires...")
    dirs = ['templates', 'static', 'uploads', 'results']
    for d in dirs:
        if not os.path.exists(d):
            os.makedirs(d, exist_ok=True)
            print(f"   ✅ Créé: {d}/")
        else:
            print(f"   ✅ Existe: {d}/")
    return True

def verify_code_syntax():
    """Vérifie la syntaxe du code Python"""
    print("\n🔍 Vérification de la syntaxe...")
    files = ['app.py', 'object_detector.py', 'parking_detector.py']
    for file in files:
        try:
            with open(file, 'r') as f:
                compile(f.read(), file, 'exec')
            print(f"   ✅ {file}: syntaxe valide")
        except SyntaxError as e:
            print(f"   ❌ {file}: erreur de syntaxe - {e}")
            return False
    return True

def main():
    print("=" * 60)
    print("🔧 VÉRIFICATION COMPLÈTE DU SYSTÈME")
    print("=" * 60)
    
    checks = [
        verify_structure,
        verify_directories,
        verify_code_syntax,
        verify_imports,
    ]
    
    all_passed = True
    for check in checks:
        if not check():
            all_passed = False
    
    print("\n" + "=" * 60)
    if all_passed:
        print("✅ TOUTES LES VÉRIFICATIONS SONT PASSÉES!")
        print("🚀 Le système est prêt à être utilisé")
    else:
        print("❌ CERTAINES VÉRIFICATIONS ONT ÉCHOUÉ")
        print("⚠️  Veuillez corriger les erreurs avant d'utiliser le système")
    print("=" * 60)
    
    return all_passed

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)

