# 🚗 Parking Spot Detector

Upload a photo of a car park and get back how many spots are **free** and **occupied**, with an annotated image.
Vehicles are detected with **YOLOv8**, and the image processing is done with **OpenCV**. A small **Flask** app serves the web UI and a JSON API.

[![Try it in your browser](https://img.shields.io/badge/▶%20Try%20it-GitHub%20Pages-2ea44f)](https://ghostland-dev.github.io/parking-spot-detector/)
[![Live demo](https://img.shields.io/badge/🤗%20Live%20demo-Hugging%20Face-yellow)](https://huggingface.co/spaces/__HF_USER__/parking-spot-detector)
[![Showcase](https://img.shields.io/badge/All%20projects-GitHub%20Pages-blue)](https://ghostland-dev.github.io/opencv-projects/)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB)
![License](https://img.shields.io/badge/license-AGPL--3.0-green)

---

## Try it

**In your browser:** [ghostland-dev.github.io/parking-spot-detector](https://ghostland-dev.github.io/parking-spot-detector/) runs YOLOv8n (exported to ONNX) and the spot scoring in JavaScript. Nothing is uploaded.

**Online, no install:** open the [live demo](https://huggingface.co/spaces/__HF_USER__/parking-spot-detector), upload a CCTV-style photo of a car park (taken from a pole or a building, at an angle), and click **Detect parking spots**.
The demo runs on a free CPU instance. The first request after the Space wakes up can take 30–60 seconds.

**Locally with Docker:**

```bash
git clone https://github.com/ghostland-dev/parking-spot-detector.git
cd parking-spot-detector
docker build -t parking-spot-detector .
docker run -p 7860:7860 parking-spot-detector
# open http://localhost:7860
```

**Locally with Python (3.10+):**

```bash
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements-cpu.txt                # or requirements.txt if you have a CUDA GPU
python app.py                                      # http://localhost:5000  (python app.py 8080 to change the port)
```

The YOLOv8n weights (`yolov8n.pt`, ~6 MB) are downloaded automatically the first time you run a detection.

## How it works

```
image ──► OpenCV preprocessing ──► grid of candidate spots
      └─► YOLOv8n (COCO) ──► vehicles: car, motorcycle, bus, truck
                     │
                     ▼
     for each spot: occupancy score from the overlap with each vehicle
                     │
                     ▼
     free / occupied + annotated image (dots or rectangles)
```

1. **Spot layout.** `ParkingDetector.detect_parking_spots_auto()` runs Canny edge detection and a Hough line transform, then splits the image into a grid of candidate spots (4–8 columns × 3–6 rows, sized from the image dimensions).
2. **Vehicle detection.** `ObjectDetector` runs a pre-trained YOLOv8n model and keeps the COCO vehicle classes (car, motorcycle, bus, truck) above a confidence of 0.15.
3. **Occupancy score.** For every spot and every vehicle, the score combines:
   - how much of the spot the vehicle covers (50 %),
   - IoU between the spot and the vehicle box (25 %),
   - how close the vehicle is to the spot's centre (15 %),
   - the YOLO confidence (10 %).

   A spot is marked **occupied** when its score is above `0.12`.
4. **Output.** The annotated image is drawn with OpenCV (green = free, red = occupied, with a `Free: x/y` summary), and the counts and availability rate are returned.

> **Limitations**
> - Spots come from a regular grid, not from the painted lines. For a fixed camera you can define the real spots yourself with `ParkingDetector.set_parking_spots()`.
> - YOLOv8n is trained on COCO (photos taken from the ground), so it works best on **angled CCTV-style views**. On straight top-down aerial or drone shots it often finds no cars, and every spot then shows as free. A model fine-tuned on aerial data (for example on the PKLot or CARPK datasets) would fix this.

## API

| Method | Endpoint | Body | Description |
|---|---|---|---|
| `GET` | `/api/health` | – | Health check |
| `POST` | `/api/detect` | `multipart/form-data`: `image` (file), `auto_detect` (`true`/`false`), `show_vehicles` (`true`/`false`), `style` (`points`/`rectangles`) | Detect spots in an uploaded file |
| `POST` | `/api/detect/base64` | JSON: `{"image": "<base64>", "auto_detect": true, "style": "points"}` | Same, with a base64 image |

```bash
curl -F "image=@parking.jpg" -F "style=rectangles" http://localhost:7860/api/detect
```

Example response (the base64 image is shortened):

```json
{
  "success": true,
  "total_spots": 24,
  "occupied_spots": 15,
  "available_spots": 9,
  "availability_rate": 37.5,
  "vehicles_detected": 17,
  "spots": [{ "id": 0, "bbox": [0, 0, 250, 150], "occupied": true, "confidence": 0.71 }],
  "annotated_image": "/9j/4AAQSk..."
}
```

## Project structure

```
app.py                Flask app: web UI + REST API
object_detector.py    YOLOv8 vehicle detector
parking_detector.py   Spot grid, occupancy scoring, OpenCV drawing
templates/, static/   Web UI (HTML/CSS/JS)
frontend/             Optional React UI (served by Flask once built with `npm run build`)
test_*.py             Detection and system checks
verify_system.py      Checks that dependencies are installed
Dockerfile            Image used by the Hugging Face Space
docs/fr/              Original notes in French
```

## Tests

```bash
python verify_system.py                 # dependencies
python test_detection.py path/to/img.jpg
python test_system.py
```

## Deployment

The live demo is a Docker [Hugging Face Space](https://huggingface.co/docs/hub/spaces-sdks-docker).
`.github/workflows/sync-to-hf.yml` pushes every commit on `main` to the Space. To enable it, add an `HF_TOKEN` secret (a Hugging Face **write** token) and an `HF_SPACE` variable (for example `__HF_USER__/parking-spot-detector`) in the repository settings.

## Tech stack

Python · OpenCV · Ultralytics YOLOv8 · PyTorch · Flask · NumPy · React (optional UI) · Docker

## License

[AGPL-3.0](LICENSE), the same license as Ultralytics YOLOv8, which this project depends on.

---

Made by **Ismail Mouyahada** · [GitHub](https://github.com/ghostland-dev)
