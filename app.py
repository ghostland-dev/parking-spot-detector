"""
Parking Spot Detector: Flask server.

- `/` serves the web demo from site/ (the same page as GitHub Pages; detection runs in the browser).
- `/api/detect` runs the same engine on the server (parking_engine.py) for scripts and the React frontend.
"""
import base64
import json
import os

import cv2
import numpy as np
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

import parking_engine as pe

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, "site")

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
CORS(app)

_detector = None


def detector():
    global _detector
    if _detector is None:
        _detector = pe.Detector()
    return _detector


@app.get("/")
def index():
    return send_from_directory(SITE, "index.html")


@app.get("/model/<path:name>")
def model(name):
    return send_from_directory(pe.MODEL_DIR, name)


@app.get("/<path:path>")
def site_files(path):
    return send_from_directory(SITE, path)


@app.get("/api/health")
def health():
    return jsonify(status="ok", models=sorted(os.listdir(pe.MODEL_DIR)) if os.path.isdir(pe.MODEL_DIR) else [])


@app.post("/api/detect")
def detect():
    """
    Form fields:
      image      required, the photo
      mode       "rows" (default) or "grid"
      min_conf   vehicle confidence threshold, default 0.2
      spots      optional JSON list of polygons [[[x, y], ...], ...] to score instead of inferring spots
      annotate   "false" to skip the annotated image
    """
    if "image" not in request.files:
        return jsonify(success=False, error="No image in the request (field 'image')."), 400
    data = np.frombuffer(request.files["image"].read(), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if img is None:
        return jsonify(success=False, error="Could not read the image."), 400
    try:
        min_conf = float(request.form.get("min_conf", 0.2))
        spots = json.loads(request.form["spots"]) if request.form.get("spots") else None
    except (ValueError, json.JSONDecodeError):
        return jsonify(success=False, error="Invalid min_conf or spots."), 400

    r = pe.analyse(detector(), img, mode=request.form.get("mode", "rows"), min_conf=min_conf, spots=spots)
    total, free = r["total_spots"], r["free_spots"]
    out = {
        "success": True,
        "total_spots": total,
        "available_spots": free,
        "occupied_spots": total - free,
        "availability_rate": round(100 * free / total, 1) if total else 0,  # percent
        "vehicles_detected": len(r["vehicles"]),
        "rows": r["rows"],
        "tiles": r["tiles"],
        "aerial": r["aerial"],
        "spots": [{"id": i, "occupied": s["status"] == "occupied", "status": s["status"],
                   "inferred": bool(s.get("inferred")), "confidence": s.get("confidence", 0.0),
                   "polygon": np.round(s["polygon"], 1).tolist()} for i, s in enumerate(r["spots"])],
        "vehicles": [v.to_dict() for v in r["vehicles"]],
    }
    if request.form.get("annotate", "true").lower() != "false":
        ok, buf = cv2.imencode(".jpg", pe.draw(img, r), [cv2.IMWRITE_JPEG_QUALITY, 88])
        out["annotated_image"] = base64.b64encode(buf).decode()  # JPEG, base64
    return jsonify(out)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=os.environ.get("FLASK_DEBUG") == "1")
