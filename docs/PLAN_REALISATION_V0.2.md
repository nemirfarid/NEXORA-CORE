# NEXORA CORE — Plan de réalisation v0.2

Status: engineering work plan derived from the audit. A task is complete only when its code and acceptance evidence exist.

## Lot 0 — Baseline and preservation
- [x] Read access to private repository confirmed.
- [x] Record current `main` commit: `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- [x] Create isolated working branch `work/technical-foundation-v0.2`.
- [x] Static audit of the current frontend and demo service.
- [ ] Reproducible frontend build/type-check in a controlled runtime.
- [ ] Dependency inventory and vulnerability scan.
- [ ] Confirm no secrets are committed using a dedicated secret scanner.

## Lot 1 — Backend skeleton
- [x] Add FastAPI app under `backend/`.
- [x] Add pinned Python dependencies and reproducible environment instructions.
- [x] Add versioned API, health endpoints and structured error envelope.
- [x] Add configuration validation; production refuses missing mandatory database and identity-provider configuration.
- [x] Add request IDs, safe logging and CORS allowlist.
- [x] Add Pytest smoke tests and CI.

Acceptance: backend starts in local development, health endpoints behave correctly, invalid production config fails closed, tests pass in CI. **Validated by GitHub Actions: 20 tests passed at the Lot 2 checkpoint.**

## Lot 2 — Persistence and migrations
- [x] Add SQLAlchemy models and Alembic migrations.
- [x] Use SQLite for local development; configure PostgreSQL for production.
- [x] Add UUID primary keys, unique constraints, foreign keys and indexes.
- [x] Add a CORE registry repository whose operations require an explicit Principal, application slug and permission.
- [ ] Add concurrency tests and a production PostgreSQL migration/restore rehearsal.

Acceptance: SQLite migrations upgrade and downgrade cleanly; schema parity is checked against ORM metadata; uniqueness and foreign-key constraints are tested. PostgreSQL deployment, concurrency and backup/restore rehearsal remain release-readiness gates.

## Lot 3 — Identity and authorization
- [ ] Select an OIDC identity provider after reviewing cost, availability and data location.
- [ ] Implement browser authorization-code + PKCE flow.
- [ ] Provision verified external subjects and app memberships through an administrative workflow.
- [x] Implement RS256 OIDC token verification and a provider-neutral Principal.
- [x] Add deny-by-default RBAC checks scoped to an enabled application.
- [x] Add tests proving no role means no access, disabled applications deny access, and one application's membership does not grant access to another.
- [ ] Add ABAC attribute policies, role-escalation tests and revoked-session tests.

Acceptance: authentication and permission primitives are implemented and unit-tested. The lot is **not complete** until an identity provider is selected and connected, PKCE is implemented, administrative provisioning is controlled, and ABAC/revocation tests pass.

## Lot 4 — Isolation proof
- [x] Apply explicit application scope to every app-owned repository operation currently implemented (CORE module registry).
- [x] Add PostgreSQL row-level security to the CORE module registry; relational constraints and foreign keys are present.
- [x] Test direct object-reference attacks against module IDs; forged application IDs are not accepted by repository APIs.
- [x] Test cross-app denial for module list, read, create, update and delete.
- [ ] Test export isolation.
- [x] Implement authenticated HTTP registry CRUD routes with server-derived application scope and no business payload fields.
- [x] Add request validation: strict fields, 16 KiB config limit, six-level nesting limit, credential-like key rejection and empty/null PATCH rejection.
- [x] Add HTTP tests for CRUD, authentication, validation, duplicate conflicts and cross-app IDOR attempts. **Validated in GitHub Actions run 48820261524: 45 backend tests passed.**

Acceptance: repository-level isolation proof is green (39 CI tests, including live PostgreSQL RLS for the module registry and audit log with a restricted non-owner role). Lot 4 remains open for export tests and equivalent controls on future app-owned tables.

## Lot 5 — Governance and audit
- [x] Generate server-side audit events in the same transaction as successful registry writes.
- [x] Prevent audit-event UPDATE/DELETE with SQLite and PostgreSQL database triggers.
- [x] Store actor, application scope, action, outcome, timestamp and optional request correlation ID.
- [x] Allowlist audit metadata; exclude arbitrary payloads, tokens and credentials.
- [ ] Require human approval before enabling high-impact operations.

Acceptance: registry writes create verifiable append-only audit events; CI proves mutation is blocked. Lot 5 remains open until a human-approval workflow exists before any high-impact action is exposed.

## Lot 6 — Frontend adapter
- [x] Keep current local demo mode as the default.
- [x] Add typed HTTP adapter implementing the existing service boundary.
- [x] Add loading, connection error, unauthorized, permission-denied and expired-session states.
- [x] Add configuration-based API selection; inject access tokens in memory and do not persist them in browser storage.
- [ ] Remove misleading production status labels until backed by server evidence.

Acceptance: demo mode remains functional; TypeScript and Vite build pass in CI. API mode is deliberately not production-ready until OIDC browser bootstrap, the complete frontend snapshot contract and provider provisioning exist.

## Lot 7 — Release readiness
- [ ] Accessibility, responsive and FR/AR/EN regression checks.
- [ ] Backend, frontend, integration and security tests.
- [ ] Dependency and secret scans.
- [ ] Backup/restore and incident response runbooks.
- [ ] TLS, monitoring, logs and deployment configuration.
- [ ] Independent security review before real users or production data.

Acceptance: all mandatory gates pass, findings are resolved or formally accepted, and deployment has a rollback path.

## Explicit exclusions

- No edits to BEAUTIZY, MEDIZY or ILMIZY repositories.
- No access to their databases, production accounts, API keys or customer/patient/student data.
- No paid service, cloud deployment or API provider selected without cost and legal review.
- No claim of production readiness before test evidence exists.

## Latest verified implementation

- Working branch: `work/technical-foundation-v0.2`.
- Latest Lot 3 checkpoint: provider-neutral OIDC RS256 verifier, `/api/v1/me`, identity/application/membership/role/permission schema, and app-scoped authorization dependency.
- Lot 4 initial proof: `ApplicationScopedModuleRepository` derives application IDs server-side, scopes each CRUD query, and passes negative cross-app tests. PostgreSQL RLS is enabled and forced on `application_modules` and `audit_events`, verified using a restricted non-owner database role in CI. See `docs/MODELE_ISOLATION_V0.3.md`.
- Lot 5 audit foundation: successful module writes create append-only events; SQLite/PostgreSQL triggers reject updates and deletes; metadata is allowlisted. See `docs/AUDIT_GOVERNANCE_V0.4.md`.
- Lot 6 frontend foundation: demo/API service selection, typed HTTP adapter, injected in-memory token provider and localized error states. Frontend TypeScript and Vite build pass in CI. API mode remains opt-in because OIDC browser bootstrap and OIDC browser bootstrap and full frontend snapshot contract are pending; see `docs/ADAPTATEUR_FRONTEND_V0.5.md`.
- HTTP registry CRUD is implemented under `/api/v1/applications/{application_slug}/modules`; strict request validation and credential-like config-key rejection are in place. GitHub Actions run `48820261524` passed: 45 backend tests, PostgreSQL migrations/RLS setup, frontend type-check and Vite build. See `docs/API_REGISTRY_V0.3.md`.
- Added authenticated read-only `GET /api/v1/core/context` (`nexora.core.context.v1`): exact issuer/subject lookup, active identity state and only active memberships in enabled applications. It never provisions identities, grants roles or reads ecosystem business data. Four focused tests are authored (unprovisioned identity, active/disabled/inactive membership filtering, inactive identity and authentication required); validated in GitHub Actions run `48822120687`: backend 49 tests passed, PostgreSQL migrations/RLS checks passed. See `docs/API_CORE_CONTEXT_V1.md`.
- Added a separate TypeScript `CoreContext` contract and `HttpKernelService.getCoreContext()`. The app loads and displays the authenticated context independently from the legacy demo snapshot, with FR/AR/EN labels. The local demo adapter remains unchanged. See `docs/FRONTEND_CORE_CONTEXT_V1.md`; TypeScript type-check and Vite production build passed in GitHub Actions run `48822120687`.
- The frontend demo `KernelSnapshot` is not yet a server DTO; the API snapshot route is deliberately withheld rather than returning fabricated users, roles, alerts or settings. The new context DTO is deliberately separate and must not be cast to `KernelSnapshot`.
- No identity provider is connected, no real user credentials are configured, no default administrator is seeded, and no production deployment has occurred.
