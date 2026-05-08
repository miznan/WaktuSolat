#!/bin/bash
set -euo pipefail

APP_DIR="/mnt/pool/apps/waktusolat"
cd "$APP_DIR"

echo "Pulling latest images..."
docker compose pull backend frontend

echo "Restarting services..."
docker compose up -d --no-build --remove-orphans

echo "Cleaning old images..."
docker image prune -f

echo "Checking health..."
sleep 10
curl -sf http://localhost:3000/api/health && echo " Backend OK" || echo " WARNING: Backend health check failed"
curl -sf http://localhost:80/ > /dev/null && echo " Frontend OK" || echo " WARNING: Frontend health check failed"

echo "Deploy complete."
