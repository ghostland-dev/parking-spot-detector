# Container used by the Hugging Face Space (also works locally).
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 user
WORKDIR /home/user/app
RUN chown user:user /home/user/app

COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-cache-dir -r requirements.txt gunicorn

COPY --chown=user . .
USER user
# Download the YOLOv8n weights at build time so the first request is fast.
RUN python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"

ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "gunicorn -b 0.0.0.0:${PORT} -w 1 --timeout 180 app:app"]
