# NEXORA CORE API — Lot 1

This is the first executable backend foundation. It does not yet implement authentication, persistence, RBAC/ABAC, application data access, or production deployment.

## Requirements

- Python 3.11 or newer
- A virtual environment

## Local setup

From this directory:

```bash
python -m venv .venv
# Windows:
.venv\\Scripts\\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
pip install pytest httpx
cp .env.example .env
python -m app
```

API: http://127.0.0.1:8000  
Liveness: http://127.0.0.1:8000/health/live  
Readiness: http://127.0.0.1:8000/health/ready  
Versioned health: http://127.0.0.1:8000/api/v1/health

Run tests with `pytest`.

## Security baseline

- CORS is an explicit allowlist; wildcard origins are rejected.
- Production requires HTTPS origins and rejects localhost origins.
- Request IDs are validated or replaced by server-generated UUIDs.
- Responses include baseline security and no-store headers.
- Production API documentation endpoints are disabled.
- No credentials, tokens, or production secrets are included.

Readiness currently validates configuration only. Database and identity checks must be added when those components are implemented; this endpoint must not be interpreted as proof that a production stack is ready.
