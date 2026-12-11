# NEXORA CORE API — Lots 1, 2 & 3

The backend foundation includes FastAPI, SQLAlchemy/Alembic persistence, provider-neutral OIDC token verification and application-scoped role/permission checks.

## Requirements

- Python 3.11 or newer
- A virtual environment

## Local setup (Windows)

From the `backend` directory:

```powershell
py -3.12 -m venv .venv
.venv\\Scripts\\activate
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

Apply database migrations and start the API:

```powershell
python -m alembic -c alembic.ini upgrade head
python -m app
```

Run tests:

```powershell
python -m pytest
```

API: http://127.0.0.1:8000  
Liveness: http://127.0.0.1:8000/health/live  
Readiness (includes a real database connection check): http://127.0.0.1:8000/health/ready  
Versioned health: http://127.0.0.1:8000/api/v1/health  
Current identity (requires OIDC): http://127.0.0.1:8000/api/v1/me

## Database policy

- Local development defaults to SQLite at `./nexora_core.db`.
- Production requires PostgreSQL using the `postgresql+psycopg://` driver.
- Supply production connection details through the `DATABASE_URL` environment variable or a managed secret store. Never commit real credentials.
- Schema changes are versioned under `alembic/versions`; apply them explicitly with `python -m alembic -c alembic.ini upgrade head`.
- The API does not create or modify schema automatically at startup.
- SQLite foreign-key enforcement is enabled for each connection.
- `core_settings` stores non-secret platform settings only.

## Identity and authorization policy

- OIDC is provider-neutral. No identity provider has been selected or connected.
- Configure `OIDC_ISSUER`, `OIDC_AUDIENCE` and `OIDC_JWKS_URL` together; production refuses to start without all three.
- Access tokens are verified server-side using RS256, signature/JWKS, issuer, audience, expiry, issued-at and subject checks.
- Use an API-specific audience; do not configure the browser application's client ID as the API audience unless the identity provider explicitly issues API access tokens for it.
- Identities are keyed by the exact issuer + subject pair; no email-based identity matching is performed.
- Access is denied unless the identity is active, has an active membership in the requested application, the application is enabled, and an assigned role grants the requested permission.
- There is no default administrator, seeded role, self-service role assignment or client-side role mutation.
- The role/permission assignment API and administrative approval workflow are intentionally not exposed yet.

## Scope not yet implemented

Identity-provider selection and registration, role administration, audit logging of privilege changes, ABAC attributes, PostgreSQL integration tests, production backups, deployment and secret-manager integration remain future work. A successful unit test does not certify a live identity provider or production environment.
