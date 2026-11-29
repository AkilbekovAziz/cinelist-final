#!/bin/sh
# Stop on the first error
set -e

echo "Applying database migrations..."
python manage.py migrate --noinput

echo "Seeding demo data (skipped if the database already has data)..."
python manage.py seed_data

echo "Starting server..."
# "$@" is the CMD from the Dockerfile (gunicorn ...)
exec "$@"
