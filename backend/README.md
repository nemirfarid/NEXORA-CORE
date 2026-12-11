# NEXORA CORE API — Lots 1 & 2

The backend foundation includes a versioned FastAPI service and a SQLAlchemy persistence layer with Alembic migrations.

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

Apply the database migration and start the API:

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

## Database policy

- Local development defaults to SQLite at `./nexora_core.db`.
- Production configuration requires a PostgreSQL URL using the `postgresql+psycopg://` driver.
- Supply production connection details through the `DATABASE_URL` environment variable or a managed secret store. Never commit real credentials.
- Schema changes are versioned under `alembic/versions`; apply them explicitly with `python -m alembic -c alembic.ini upgrade head`.
- The API does not create or modify schema automatically at startup.
- SQLite foreign-key enforcement is enabled for each connection.
- The initial `core_settings` table stores non-secret platform settings only. Passwords, API keys, tokens and application business data do not belong here.

## Security baseline

- CORS is an explicit allowlist; wildcard origins are rejected.
- Production requires HTTPS CORS origins and PostgreSQL.
- Request IDs are validated or replaced by server-generated UUIDs.
- Responses include baseline security and no-store headers.
- Production API documentation endpoints are disabled.
- Database readiness returns HTTP 503 when the configured database cannot be reached.

## Scope not yet implemented

Authentication, RBAC/ABAC, application data isolation, append-only audit storage, production backups, deployment and secret-manager integration are future lots. A successful database readiness check does not certify the production environment.
