#!/bin/sh
set -e

echo "==> Log2Def Backend Service Starting..."

# Apply database migrations (retry while the database is starting). A failed migration
# must stop the container: serving traffic on a stale schema corrupts data.
# Set RUN_MIGRATIONS=false on instances that should not migrate (e.g. extra replicas).
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "==> Running database migrations..."
  MAX_TRIES=5
  COUNT=0
  until python manage.py migrate --noinput; do
    COUNT=$((COUNT + 1))
    if [ "$COUNT" -ge "$MAX_TRIES" ]; then
      echo "ERROR: migrations failed after $MAX_TRIES attempts; refusing to start." >&2
      exit 1
    fi
    echo "Migration attempt $COUNT/$MAX_TRIES failed, retrying in 3 seconds..."
    sleep 3
  done
fi

# Collect static files for WhiteNoise (errors are shown, not hidden)
echo "==> Collecting static assets..."
python manage.py collectstatic --noinput

PORT="${PORT:-8000}"
WORKERS="${WEB_CONCURRENCY:-1}"
THREADS="${GUNICORN_THREADS:-2}"

echo "==> Starting Gunicorn production server on port ${PORT} with ${WORKERS} worker(s) and ${THREADS} thread(s)..."
exec gunicorn core.wsgi:application \
    --bind "0.0.0.0:${PORT}" \
    --workers "${WORKERS}" \
    --threads "${THREADS}" \
    --worker-class gthread \
    --timeout 120 \
    --keep-alive 5 \
    --access-logfile - \
    --error-logfile -
