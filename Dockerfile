FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_ROOT=/var/data \
    HOME=/var/data/home \
    XDG_DATA_HOME=/var/data/xdg \
    PORT=8000

WORKDIR /app

# Create persistent mount target and restrictive directories
RUN mkdir -p /var/data/home /var/data/xdg /var/data/cloud_state && \
    chmod 700 /var/data /var/data/home /var/data/xdg /var/data/cloud_state

COPY pyproject.toml README.md LICENSE ./
COPY src/ ./src/
COPY cloud_backend/ ./cloud_backend/

RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -e . && \
    pip install --no-cache-dir -r cloud_backend/requirements.txt

EXPOSE 8000

CMD ["sh", "-c", "mkdir -p /var/data/home /var/data/xdg /var/data/cloud_state && chmod 700 /var/data /var/data/home /var/data/xdg /var/data/cloud_state && exec uvicorn cloud_backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
