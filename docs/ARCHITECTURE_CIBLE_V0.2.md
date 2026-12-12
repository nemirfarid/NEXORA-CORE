# NEXORA CORE — Architecture cible v0.2

Status: implemented engineering baseline for the bounded CORE registry and identity-context slice. This document is not a production approval or deployment authorization; the remaining release gates are tracked in `docs/PLAN_REALISATION_V0.2.md`.

## 1. Product boundary

NEXORA CORE is the control plane for registering and governing independent applications. It stores application metadata, module descriptors, integration contracts, identities/assignments, permissions and governance events.

It is not a shared business-data warehouse. BEAUTIZY, MEDIZY and ILMIZY retain their own repositories, databases, domains, secrets, deployment environments and application-level users.

## 2. Non-negotiable isolation

- Default deny for every cross-application operation.
- A request must be authenticated and authorized before application scope is resolved.
- The server derives the permitted app scope from trusted membership/claims; it never trusts a client-supplied `appId` as proof of access.
- Every app-owned record carries an application scope identifier.
- Every repository query and mutation is scoped server-side.
- Database constraints and, where supported, row-level security provide defence in depth.
- Cross-app access is unavailable by default. Any future exception requires a separately defined, narrow, audited, human-approved contract.
- The core stores descriptors and governance metadata, not application business records or patient/student/customer payloads.

## 3. Logical architecture

```text
Browser UI (existing React/TypeScript)
          |
          | HTTPS / JSON / versioned API
          v
API Gateway / FastAPI application
          |
          +-- Identity adapter (OIDC provider; provider selection pending)
          +-- Authorization policy service (RBAC + app-scoped ABAC)
          +-- Application registry
          +-- Module registry
          +-- Integration contract registry
          +-- Governance audit service
          +-- Settings service
          |
          v
Persistence adapter (SQLAlchemy)
          |
          +-- SQLite for isolated local development only
          +-- PostgreSQL for shared/staging/production environments
```

No Kubernetes, mandatory Docker, paid API, or external integration is required for the first local development milestone.

## 4. Proposed technology baseline

| Layer | Proposed choice | Reason |
|---|---|---|
| Frontend | Keep React 19 + TypeScript + Vite | Preserve existing UI |
| Backend | Python + FastAPI | Typed REST API and OpenAPI |
| Validation | Pydantic | Request/response validation |
| Persistence | SQLAlchemy 2 + Alembic | Database portability and migrations |
| Local database | SQLite | Zero-cost local development |
| Shared/production database | PostgreSQL | Concurrency, constraints and stronger isolation options |
| Tests | Pytest; frontend tests selected after runtime audit | Repeatable quality gates |
| API | REST under `/api/v1` | Explicit versioning |
| Identity | OIDC-compatible adapter | Avoid inventing a proprietary identity system; provider to be selected |
| Secrets | Environment/secret manager, never committed | Credential hygiene |

Backend and frontend dependencies are pinned and verified by CI for the current engineering baseline. No cloud provider or paid identity service is selected by this document.

## 5. API boundaries

### Implemented HTTP surface (engineering baseline, not production certification)

- `GET /health/live` and `GET /health/ready` — process liveness and database readiness.
- `GET /api/v1/health` — versioned service health.
- `GET /api/v1/me` — authenticated issuer + subject.
- `GET /api/v1/core/context` — authenticated, read-only identity and active application-membership context.
- `GET|POST /api/v1/applications/{application_slug}/modules` — scoped module metadata list/create.
- `GET|PATCH|DELETE /api/v1/applications/{application_slug}/modules/{module_id}` — scoped module metadata read/update/delete.

Registry operations require a verified OIDC Bearer token and app-scoped permissions. The server resolves the application ID from the slug; callers cannot supply an authoritative application ID. The exact contract is documented in `docs/API_REGISTRY_V0.3.md`.

### Future proposals (not implemented)

- Application descriptor registration and management.
- Integration contract registry.
- Governance audit query endpoints.
- Privileged CORE settings endpoints.

The former `/api/v1/core/applications/{app_id}/...` route sketches are proposals only; they are not aliases for the implemented registry paths. Role/membership administration and high-impact operations are deliberately not exposed.

## 6. Identity and authorization

- Server-side RS256 OIDC token verification and a provider-neutral Principal are implemented; no identity provider is selected or connected.
- Browser authorization-code + PKCE remains pending until a provider is selected.
- No default ADMIN account and no hard-coded password.
- No client-side role writes or role/membership administration endpoint is exposed.
- Deny-by-default, application-scoped RBAC is implemented. Fail-closed ABAC is enforced after RBAC for CORE registry `registry:read` and `registry:manage`; other resource families remain pending until their attributes and policies are defined.
- Privileged actions require explicit scopes and server-side policy evaluation.
- Session/token lifetime, revocation, MFA and recovery policy must be documented before production.
- Human approval is required for ownership transfer, permission elevation, bulk export/deletion, security-policy changes and production changes.

## 7. Data model (first bounded context)

- `Application`: immutable UUID, unique code, status, namespace key, policy version, timestamps.
- `ModuleDescriptor`: UUID, application UUID or CORE scope, key, semantic version, status.
- `IntegrationContract`: UUID, application UUID, protocol, schema version, target scope, status; no secret values.
- `Principal`: external identity subject from OIDC; no locally invented password store in the first milestone.
- `AppMembership`: principal, application, status.
- `Role` and `Permission`: capability definitions.
- `RoleAssignment`: principal, role, application scope.
- `AuditEvent`: server-generated actor, action, resource, app scope, timestamp, outcome, correlation ID; append-only application behaviour.

No customer, patient, student, appointment, clinical, educational or other business payload tables belong in NEXORA CORE.

## 8. Security controls

- deny-by-default authorization;
- input validation and bounded payload sizes;
- parameterized database operations;
- CORS allowlist and secure headers;
- CSRF protection when cookie-based sessions are used;
- rate limits for authentication and sensitive writes;
- audit logging with secret and personal-data redaction;
- no credentials in logs, API responses or source control;
- TLS at every non-local network boundary;
- pinned backend requirements, a committed frontend npm lockfile, reproducible `npm ci`, and automated Python/JavaScript vulnerability scans;
- backup encryption and restore drills;
- separate development, staging and production configurations.

## 9. Integration policy

Integrations are registered as metadata first. A real connector is a separate adapter with:
- least-privilege credentials scoped to one application;
- explicit request/response schema and version;
- timeout, retry, idempotency and rate-limit policy;
- signature validation for webhooks;
- secret rotation and revocation;
- audit events without sensitive payloads.

No scraping, credential sharing between ecosystems or cross-app token reuse.

## 10. Migration strategy

1. Keep v0.1 UI and demo service intact.
2. Add backend in a separate `backend/` directory.
3. Add API client adapter behind the existing frontend service interface.
4. Add feature flag/configuration so local demo mode remains available.
5. Migrate only registry metadata after backup and explicit review.
6. Do not migrate or connect business data from BEAUTIZY, MEDIZY or ILMIZY.
7. Switch to API mode only after all acceptance tests pass.
