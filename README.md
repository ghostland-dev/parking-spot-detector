# Parking Spot Detector

Drop any photo of a car park (**aerial or angled, portrait or landscape, cars close up or far away**) and get the number of **free** and **occupied** spots, drawn on the image.
Two YOLO11 models find the vehicles, rows of parked cars are rebuilt, and every gap that fits a car becomes a free spot.
It runs **in your browser** (ONNX Runtime Web), and the same engine runs in Python behind a Flask API.

[![Try it in your browser](https://img.shields.io/badge/Live%20demo-GitHub%20Pages-2ea44f?logo=githubpages&logoColor=white)](https://ghostland-dev.github.io/parking-spot-detector/)
[![Showcase](https://img.shields.io/badge/All%20projects-GitHub%20Pages-blue)](https://ghostland-dev.github.io/opencv-projects/)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB)
![License](https://img.shields.io/badge/license-AGPL--3.0-green)

![Rows of parked cars at an angle: occupied spots in red, inferred free spots in green](docs/result.jpg)
[![Author](https://img.shields.io/badge/Author-Ismail%20Mouyahada-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/ismail-mouyahada)

---

## Try it

**In your browser:** [ghostland-dev.github.io/parking-spot-detector](https://ghostland-dev.github.io/parking-spot-detector/).
Pick one of the sample car parks or drop your own photo. Nothing is uploaded: the models (~20 MB) are downloaded once and run on your machine, on the GPU when your browser supports WebGPU.

- **Guess first:** lock in how many free spots you see, then see if you beat the AI. Close guesses build a streak and earn XP and badges.
- **Smart rows**, **Grid** or **Draw**: switch how spots are built. Click any spot to correct it.
- Export the annotated image (PNG) or every spot and vehicle as JSON.

**Locally with Docker** (same page plus the API):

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
pip install -r requirements.txt                    # runtime: Flask, OpenCV, ONNX Runtime
pip install -r requirements-export.txt             # one-off: PyTorch + Ultralytics to export the models
python export_models.py                            # writes models/yolo11n.onnx and models/yolo11n-obb.onnx
python app.py                                      # http://localhost:5000
```

## How it works

```
photo ──► YOLO11n (COCO, 640)            cars / motorbikes / buses / trucks seen from the ground or at an angle
      ├─► YOLO11n-OBB (DOTA aerial, 1024)  rotated "small / large vehicle" boxes seen from above
      ├─► YOLO11n-OBB zoomed out           close-up drone shots, where cars look bigger than in satellite images
      └─► zoom-in tiles (when cars look small)  far-away cars on overlapping tiles
                         │
                         ▼
          rotated NMS (polygon IoU) ──► vehicles
                         │
                         ▼
   rows: cars side by side or nose to tail ──► gaps that fit a car = free spots
```

1. **Two detectors.** COCO models are trained on photos taken from the ground; they barely see cars from above. The OBB model is trained on aerial images (DOTA) and returns *rotated* boxes, so tilted rows work. Both run on every image, and their detections are merged.
2. **Any distance.** If vehicles look small in the model input (or nothing is found on a large image), the image is cut into overlapping tiles and each tile is analysed zoomed in (up to ~12 tiles). Close-up aerial photos get an extra zoomed-out pass for the aerial model.
3. **Rotated NMS.** Overlapping boxes are merged with real polygon intersections (`cv2.intersectConvexConvex` in Python, Sutherland–Hodgman clipping in JavaScript). Boxes crossing a stronger one at another angle (tile artefacts) and tiny outliers are dropped.
4. **Rows → free spots.** Two vehicles are in the same row when they point the same way and sit side by side, or nose to tail (street parking). Each row is ordered along its main axis, the usual spot pitch is measured from close neighbours (relative to car size, so perspective works), and a gap that fits *n* cars gets *n* free spots, rotated and sized like the cars around it.
5. **Other layouts.** *Grid* is the original fixed grid; *Draw* and custom spots sent to the API are scored with the original overlap rule: coverage 50 %, IoU 25 %, centre proximity 15 %, YOLO confidence 10 %, occupied above 0.12.

> **Limitations**
> - Free spots are inferred **between** parked cars. Empty spots at the end of a row, or a completely empty car park, can't be guessed from cars alone. Use *Draw* (or send `spots` to the API) for a fixed camera.
> - YOLO11n is the smallest model: fast, but it misses some cars in difficult light or heavy occlusion. Lower the confidence in *Fine-tune* or swap in a larger model in `export_models.py`.
> - The sample images are synthetic (drawn by `scripts/make_samples.py`); real photos work the same way.

## API

| Method | Endpoint | Body | Description |
|---|---|---|---|
| `GET` | `/api/health` | – | Health check and the models found |
| `POST` | `/api/detect` | `multipart/form-data`: `image` (file), `mode` (`rows` / `grid`), `min_conf` (default `0.2`), `spots` (optional JSON list of polygons), `annotate` (`false` to skip the image) | Detect vehicles and spots |

```bash
curl -F "image=@parking.jpg" http://localhost:7860/api/detect
curl -F "image=@parking.jpg" -F 'spots=[[[100,100],[200,100],[200,220],[100,220]]]' http://localhost:7860/api/detect
```

Example response (shortened):

```json
{
  "success": true,
  "total_spots": 73, "available_spots": 28, "occupied_spots": 45, "availability_rate": 38.4,
  "vehicles_detected": 45, "rows": 4, "tiles": 8, "aerial": true,
  "spots": [{ "id": 0, "status": "occupied", "occupied": true, "inferred": false, "confidence": 0.81, "polygon": [[...]] }],
  "vehicles": [{ "label": "small vehicle", "confidence": 0.81, "source": "obb", "polygon": [[...]], "bbox": [x1, y1, x2, y2] }],
  "annotated_image": "/9j/4AAQSk... (JPEG, base64)"
}
```

## Project structure

```
parking_engine.py        Detection + spot inference (Python, ONNX Runtime)
app.py                   Flask: serves site/ and the /api/detect API
export_models.py         Exports YOLO11n and YOLO11n-OBB to ONNX (models/)
site/                    The web demo (GitHub Pages)
  index.html             UI: samples, guessing game, viewer, editing, export
  engine.js              Same engine in JavaScript
  worker.js              Runs detection in a Web Worker (ONNX Runtime Web, WebGPU or WASM)
  samples/               Synthetic sample car parks
  kit/arcade.js          Shared XP / badges / top bar for all the demos
scripts/make_samples.py  Draws the synthetic samples
tests/test_engine.py     Geometry, rows, NMS and end-to-end tests
frontend/                Optional React UI (uses /api/detect)
Dockerfile               Exports the models, then a small runtime image
```

## Tests

```bash
pip install pytest
python -m pytest tests          # the end-to-end tests run when models/ exists
```

## Deployment

- **GitHub Pages:** `.github/workflows/pages.yml` exports the ONNX models and publishes `site/` on every push to `main`.
- **Server / API:** `docker build -t parking-spot-detector . && docker run -p 7860:7860 parking-spot-detector` runs the same page plus `/api/detect` on any Docker host.

## Tech stack

Python · OpenCV · ONNX Runtime (Python and Web) · Ultralytics YOLO11 / YOLO11-OBB · Flask · WebGPU / WebAssembly · Docker

## License

[AGPL-3.0](LICENSE), the same license as Ultralytics YOLO, which this project depends on.

---

## Author

**Ismail Mouyahada**, software engineer and DevOps engineer: CI/CD, Kubernetes, cloud platforms and open-source security tools. Open to DevOps, platform engineering and software roles.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-ismail--mouyahada-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/ismail-mouyahada)
[![GitHub](https://img.shields.io/badge/GitHub-ghostland--dev-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ghostland-dev)
[![Website](https://img.shields.io/badge/Website-ismail--mouyahada.com-111111?style=for-the-badge&logo=googlechrome&logoColor=white)](https://www.ismail-mouyahada.com)
