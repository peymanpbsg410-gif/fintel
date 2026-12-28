FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FINTELMP_HOST=0.0.0.0 \
    FINTELMP_PORT=5000 \
    FINTELMP_AUTH_FILE=/data/auth.json \
    FINTELMP_COOKIE_SECURE=1 \
    FINTELMP_ALLOW_WEB_SETUP=0 \
    FINTELMP_TRUST_PROXY=1
WORKDIR /app
COPY server.py tablo_watch.py bootstrap_admin.py index.html script.js shareholders.js ytm-calculator.js bond-calculator.html tablo-watch.html tablo-watch.js bond-yield.js bond-database.js calculator-messages.js style.css fjord-jade.css fintelmp-logo.svg market-symbols.svg ./
RUN mkdir -p /data && chown -R 10001:10001 /app /data
USER 10001:10001
VOLUME ["/data"]
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/healthz', timeout=4).read(1)"
CMD ["python", "server.py"]
