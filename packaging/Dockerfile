FROM python:3.12-slim
LABEL org.opencontainers.image.source="https://github.com/Harmann60/ReLink" \
      org.opencontainers.image.title="ReLink" \
      org.opencontainers.image.description="Classroom road restoration simulator, 3D terrain, presentation and phone voting" \
      org.opencontainers.image.licenses="Apache-2.0"

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOME=/home/relink
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir --disable-pip-version-check -r requirements.txt \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin relink
COPY ReLink.html LICENSE VERSION ./
COPY backend ./backend
COPY frontend ./frontend
COPY docs ./docs
USER 10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8000/api/networks', timeout=4).close()"]
CMD ["python", "-m", "uvicorn", "backend.api:app", "--host", "0.0.0.0", "--port", "8000"]
