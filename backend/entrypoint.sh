#!/bin/sh
# Stop on the first error
set -e

echo "Applying database migrations..."
python manage.py migrate --noinput

echo "Seeding the movie catalog (skipped if it already has data; no user accounts are created)..."
python manage.py seed_data

echo "Starting server..."
# "$@" is the CMD from the Dockerfile (gunicorn ...)
exec "$@"
