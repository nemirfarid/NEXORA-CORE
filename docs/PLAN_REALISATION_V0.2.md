# NEXORA CORE — Plan de réalisation v0.2

Status: engineering work plan derived from the audit. A task is complete only when its code and acceptance evidence exist.

## Lot 0 — Baseline and preservation
- [x] Read access to private repository confirmed.
- [x] Record current `main` commit: `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- [x] Create isolated working branch `work/technical-foundation-v0.2`.
- [x] Static audit of the current frontend and demo service.
- [ ] Reproducible build/type-check in a controlled runtime.
- [ ] Dependency inventory and vulnerability scan.
- [ ] Confirm no secrets are committed using a dedicated secret scanner.

## Lot 1 — Backend skeleton
- [ ] Add FastAPI app under `backend/`.
- [ ] Add pinned Python dependencies and reproducible environment instructions.
- [ ] Add versioned API, health endpoints and structured error envelope.
- [ ] Add configuration validation; fail startup on missing required settings.
- [ ] Add request IDs, safe logging and CORS allowlist.
- [ ] Add Pytest smoke tests and CI.

Acceptance: backend starts in local development, health endpoints behave correctly, invalid config fails closed, tests pass in CI.

## Lot 2 — Persistence and migrations
- [ ] Add SQLAlchemy models and Alembic migrations.
- [ ] Use SQLite only for local development; support PostgreSQL for shared environments.
- [ ] Add UUID primary keys, unique constraints, foreign keys and indexes.
- [ ] Add repository methods that require explicit authorized application scope.
- [ ] Add concurrency and migration tests.

Acceptance: clean database can be migrated up; constraints reject duplicates and invalid references; backup/restore procedure is tested.

## Lot 3 — Identity and authorization
- [ ] Select an OIDC identity provider after reviewing cost, availability and data location.
- [ ] Implement OIDC authorization-code + PKCE.
- [ ] Map external subject to Principal and app memberships.
- [ ] Implement RBAC + app-scoped ABAC on the server.
- [ ] Deny all protected requests without valid identity and scope.
- [ ] Add role escalation, revoked session and unauthorized app access tests.

Acceptance: no default admin; unauthorized calls return 401/403; a user authorized for one app cannot read or mutate another app.

## Lot 4 — Isolation proof
- [ ] Apply app scope to every app-owned repository operation.
- [ ] Add database constraints and PostgreSQL row-level security where suitable.
- [ ] Test direct object reference attacks and forged app IDs.
- [ ] Test cross-app denial for list, read, create, update, delete and export.
- [ ] Verify core metadata routes cannot expose business payloads.

Acceptance: automated negative tests prove isolation; no release based only on UI filtering.

## Lot 5 — Governance and audit
- [ ] Generate audit events on the server after authorized actions.
- [ ] Prevent normal update/delete of audit events.
- [ ] Add correlation IDs, actor, scope, outcome and timestamps.
- [ ] Redact tokens, credentials and sensitive payloads.
- [ ] Require human approval for high-impact operations.

Acceptance: every privileged write creates a verifiable audit event; normal API identities cannot rewrite history.

## Lot 6 — Frontend adapter
- [ ] Keep current local demo mode.
- [ ] Add typed HTTP adapter implementing the existing service boundary.
- [ ] Add loading, error, unauthorized and expired-session states.
- [ ] Add configuration-based API selection; no secret in browser bundle.
- [ ] Remove misleading production status labels until backed by server evidence.

Acceptance: UI works in demo mode and API mode; all mutations are server-authorized; no browser storage is treated as authoritative.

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
