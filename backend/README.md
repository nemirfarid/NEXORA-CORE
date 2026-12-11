# NEXORA CORE API — Lots 1 to 5 (foundation)

The backend foundation includes FastAPI, SQLAlchemy/Alembic persistence, provider-neutral OIDC token verification, application-scoped RBAC, and an isolated CORE module registry.

## Requirements

- Python 3.11 or newer
- A virtual environment

## Local setup (Windows)

From the `backend` directory:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\activate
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
Current identity (requires OIDC): http://127.0.0.1:8000/api/v1/me  \nApplication module registry (requires OIDC + app-scoped permissions): `/api/v1/applications/{application_slug}/modules`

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

## Application isolation

- The CORE module registry stores metadata only; it is not a home for BEAUTIZY, MEDIZY or ILMIZY business records.
- Registry CRUD requires a Principal, an application slug and a specific permission. The internal application ID is resolved server-side.
- Every registry query is constrained by both the module ID and the authorized application ID.
- PostgreSQL migrations `0003_app_modules` and `0004_audit_events` enable and force row-level security on the module registry and audit log. The repositories set a transaction-local scope only after permission verification.
- GitHub Actions starts a PostgreSQL service, migrates it, provisions a restricted non-owner application role, and exercises the RLS policy.
- Future app-owned tables must receive equivalent scope enforcement and RLS policies where suitable.

## Audit and governance

- Successful module creation, update and deletion write server-generated audit events in the same database transaction.
- Audit metadata is allowlisted; arbitrary payloads, tokens and credentials are excluded.
- SQLite and PostgreSQL triggers reject audit-event UPDATE and DELETE.
- PostgreSQL RLS scopes audit rows to the authorized application.
- Denied requests are not written through an RLS bypass: audit writes remain scoped to an authorized application transaction. Denial telemetry across scopes requires a separate, explicitly designed security channel and is not implemented yet.
- High-impact operations are not exposed until a human-approval workflow exists.

## HTTP registry API\n\n- `GET /api/v1/applications/{application_slug}/modules` lists metadata after `registry:read`.\n- `GET /api/v1/applications/{application_slug}/modules/{module_id}` reads one scoped module.\n- `POST /api/v1/applications/{application_slug}/modules` creates metadata after `registry:manage`.\n- `PATCH /api/v1/applications/{application_slug}/modules/{module_id}` updates allowed metadata fields.\n- `DELETE /api/v1/applications/{application_slug}/modules/{module_id}` deletes a scoped registry entry.\n- The application slug comes from the route; the database application ID is always resolved server-side. No endpoint accepts an application ID.\n- Writes commit the registry change and server-generated audit event in the same transaction. Duplicate module keys return HTTP 409.\n- These endpoints remain unusable until an OIDC provider is configured and membership roles/permissions are provisioned through a controlled process.\n\n## Remaining work

Identity-provider selection and browser PKCE, administrative role provisioning, ABAC attributes, audit logging of privilege changes, RLS for future app-owned tables, export isolation, PostgreSQL backup/restore, deployment and secret-manager integration remain future work. A green CI run is evidence for the tested scope only; it is not production certification.
