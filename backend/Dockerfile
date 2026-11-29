# ---- Base image: small official Python image ----
FROM python:3.12-slim

# Don't write .pyc files, print logs straight away (no buffering)
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Copy requirements first: this layer is cached and pip install only
# re-runs when requirements.txt changes, not on every code change.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the source code
COPY . .

# Collect static files (CSS/JS for admin, Swagger, browsable API)
RUN DJANGO_SECRET_KEY=build-only python manage.py collectstatic --noinput

# Run as a non-root user for better security
RUN useradd --create-home appuser && chmod +x /app/entrypoint.sh
USER appuser

# Documents which port the app listens on inside the container
EXPOSE 8000

# entrypoint.sh applies migrations, then starts the server (CMD)
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "2"]
