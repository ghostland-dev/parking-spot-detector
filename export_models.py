"""
Download YOLO11n (COCO) and YOLO11n-OBB (DOTA aerial) and export them to ONNX in models/.
Needs `pip install -r requirements-export.txt` (PyTorch + Ultralytics). Only run once.
"""
import os
import shutil

from ultralytics import YOLO

OUT = os.environ.get("MODEL_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "models"))
os.makedirs(OUT, exist_ok=True)

# COCO model: fixed 640 input. OBB model: dynamic input (1024 for the whole image, 640 for tiles).
for name, kw in (("yolo11n", dict(imgsz=640)), ("yolo11n-obb", dict(imgsz=1024, dynamic=True))):
    path = YOLO(f"{name}.pt").export(format="onnx", opset=12, simplify=True, **kw)
    shutil.move(path, os.path.join(OUT, f"{name}.onnx"))
    print("saved", os.path.join(OUT, f"{name}.onnx"))
