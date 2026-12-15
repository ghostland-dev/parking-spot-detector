# Docker image: the web demo and the API on one port (http://localhost:7860).

# 1) Export the YOLO models to ONNX (PyTorch is only needed here).
FROM python:3.11-slim AS export
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
WORKDIR /export
COPY requirements-export.txt export_models.py ./
RUN pip install --no-cache-dir -r requirements-export.txt && MODEL_DIR=/export/models python export_models.py

# 2) Small runtime image: Flask + OpenCV + ONNX Runtime.
FROM python:3.11-slim
RUN useradd -m -u 1000 user
WORKDIR /home/user/app
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn
COPY --chown=user . .
COPY --from=export --chown=user /export/models ./models
USER user
ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "gunicorn -b 0.0.0.0:${PORT} -w 1 --threads 4 --timeout 180 app:app"]
