# NEXORA CORE — Plan de réalisation v0.2

Status: engineering work plan derived from the audit. A task is complete only when its code and acceptance evidence exist.

## Lot 0 — Baseline and preservation
- [x] Read access to private repository confirmed.
- [x] Record current `main` commit: `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- [x] Create isolated working branch `work/technical-foundation-v0.2`.
- [x] Static audit of the current frontend and demo service.
- [x] Reproducible frontend type-check/build in GitHub Actions.
- [x] Add automated Python and JavaScript dependency vulnerability scans (`pip-audit`, `npm audit`) in the scheduled security workflow.
- [x] Add full-history Gitleaks scanning; two generic-key false positives in README-only historical commits were manually reviewed and narrowly allowlisted by commit.
- [x] Commit `package-lock.json` and use `npm ci` in CI so frontend dependency resolution is reproducible.

## Lot 1 — Backend skeleton
- [x] Add FastAPI app under `backend/`.
- [x] Add pinned Python dependencies and reproducible environment instructions.
- [x] Add versioned API, health endpoints and structured error envelope.
- [x] Add configuration validation; production refuses missing mandatory database and identity-provider configuration.
- [x] Add request IDs, safe logging and CORS allowlist.
- [x] Add Pytest smoke tests and CI.

Acceptance: backend starts in local development, health endpoints behave correctly, invalid production config fails closed, tests pass in CI. Initial checkpoint: 20 tests passed.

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
- [x] Add immediate authorization-revocation tests for removed role grants, removed membership-role assignments, inactive memberships, inactive identities and disabled applications; an HTTP test verifies that a membership revocation denies the next request.
- [x] Add a negative HTTP guard proving role, membership and role-permission administration endpoints are not exposed for self-service escalation.
- [x] Implement fail-closed ABAC evaluation after RBAC for CORE registry `registry:read` and `registry:manage`, using server-loaded identity, membership and application attributes.
- [ ] Extend ABAC to other resource families only after their attributes and policies are defined; add controlled-administration privilege-escalation scenarios and explicit token/session-revocation semantics.
- [x] Write the fail-closed ABAC policy baseline and attribute-provenance/test matrix. The registry policy subset is implemented and tested; the remaining policy families are design requirements. See `docs/ABAC_POLICY_MODEL_V0.1.md`.

Acceptance: authentication and permission primitives are implemented and unit-tested. The lot is **not complete** until an identity provider is selected and connected, PKCE is implemented, administrative provisioning is controlled, and remaining ABAC/session controls pass.

## Lot 4 — Isolation proof
- [x] Apply explicit application scope to every app-owned repository operation currently implemented (CORE module registry).
- [x] Add PostgreSQL row-level security to the CORE module registry; relational constraints and foreign keys are present.
- [x] Test direct object-reference attacks against module IDs; forged application IDs are not accepted by repository APIs.
- [x] Test cross-app denial for module list, read, create, update and delete.
- [ ] Test export isolation (no export endpoint is currently exposed).
- [x] Implement authenticated HTTP registry CRUD routes with server-derived application scope and no business payload fields.
- [x] Add request validation: strict fields, 16 KiB config limit, six-level nesting limit, credential-like key rejection and empty/null PATCH rejection.
- [x] Add HTTP tests for CRUD, authentication, validation, duplicate conflicts, cross-app IDOR attempts and immediate membership revocation.

Acceptance: repository-level isolation proof includes live PostgreSQL RLS for the module registry and audit log using a restricted non-owner role. Lot 4 remains open for export tests and equivalent controls on future app-owned tables.

## Lot 5 — Governance and audit
- [x] Generate server-side audit events in the same transaction as successful registry writes.
- [x] Prevent audit-event UPDATE/DELETE with SQLite and PostgreSQL database triggers.
- [x] Store actor, application scope, action, outcome, timestamp and optional request correlation ID.
- [x] Allowlist audit metadata; exclude arbitrary payloads, tokens and credentials.
- [ ] Require human approval before enabling high-impact operations.
- [ ] Design a separate, explicitly scoped security telemetry channel if persistent denial events are required; do not bypass application RLS.

Acceptance: registry writes create verifiable append-only audit events; CI proves mutation is blocked. Denied requests are rejected but are not currently persisted in the application-scoped audit table. Lot 5 remains open until human approval exists before high-impact operations are exposed.

## Lot 6 — Frontend adapter
- [x] Keep current local demo mode as the default.
- [x] Add typed HTTP adapter implementing the existing service boundary.
- [x] Add loading, connection error, unauthorized, permission-denied and expired-session states.
- [x] Add configuration-based API selection; inject access tokens in memory and do not persist them in browser storage.
- [ ] Remove misleading production status labels until backed by server evidence.

Acceptance: demo mode remains functional; TypeScript and Vite build pass in CI. API mode is deliberately not production-ready until OIDC browser bootstrap, the complete frontend snapshot contract and provider provisioning exist.

## Lot 7 — Release readiness
- [x] Backend test suite, PostgreSQL migration/RLS integration checks, frontend TypeScript type-check and Vite production build run in CI.
- [ ] Accessibility, responsive and FR/AR/EN regression checks.
- [x] Dependency and secret scans (Python `pip-audit`, JavaScript `npm audit`, full-history Gitleaks).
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

- Working branch: `work/technical-foundation-v0.2`; `main` remains at baseline `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Provider-neutral OIDC RS256 verifier, `/api/v1/me`, identity/application/membership/role/permission schema, and app-scoped authorization dependency are implemented. No identity provider is selected or connected.
- `ApplicationScopedModuleRepository` derives application IDs server-side, scopes each CRUD query, and passes negative cross-app tests. PostgreSQL RLS is enabled and forced on `application_modules` and `audit_events`, verified using a restricted non-owner database role in CI. See `docs/MODELE_ISOLATION_V0.3.md`.
- Successful module writes create append-only audit events; SQLite/PostgreSQL triggers reject updates and deletes; metadata is allowlisted. Denied requests are not persisted through an RLS bypass. See `docs/AUDIT_GOVERNANCE_V0.4.md`.
- HTTP registry CRUD is implemented under `/api/v1/applications/{application_slug}/modules`; strict request validation and credential-like config-key rejection are in place. Immediate membership-revocation behavior is tested over HTTP.
- Authenticated read-only `GET /api/v1/core/context` (`nexora.core.context.v1`) performs exact issuer/subject lookup and returns only active memberships in enabled applications. It does not provision identities, grant roles or read ecosystem business data. See `docs/API_CORE_CONTEXT_V1.md`.
- The frontend has a separate TypeScript `CoreContext` contract and `HttpKernelService.getCoreContext()`; the local demo adapter remains unchanged. API mode remains opt-in because OIDC browser bootstrap and the complete frontend snapshot contract are pending. See `docs/FRONTEND_CORE_CONTEXT_V1.md` and `docs/ADAPTATEUR_FRONTEND_V0.5.md`.
- The frontend demo `KernelSnapshot` is not yet a server DTO; the API snapshot route is deliberately withheld rather than returning fabricated users, roles, alerts or settings.
- Security audit workflow `.github/workflows/security-audit.yml` runs on pushes, PRs and weekly schedule. At run #48828502391 / commit `6c54cc1`, Python dependency audit, JavaScript dependency audit and full-history Gitleaks all passed; the two README findings were confirmed as generic-pattern false positives and allowlisted only for their exact historical commits.
- Dependency audit initially identified advisories affecting older PyJWT, Starlette and pytest pins. The branch now pins PyJWT 2.15.1, FastAPI 0.167.0, Starlette 1.10.0 and pytest 9.0.3. A committed npm lockfile is present and CI uses `npm ci`.
- Latest verified functional CI checkpoint after dependency hardening and the anti-escalation regression test: GitHub Actions run #48828782491, commit `4c57f330eb1841fbb68d384315f6bbb8da729baa`: 53 backend tests passed with no Starlette TestClient deprecation warning; PostgreSQL migrations and restricted-role provisioning succeeded, and frontend TypeScript/Vite build succeeded.
- Security audit run #48828782531 on the same commit passed Python dependency audit, JavaScript dependency audit and full-history Gitleaks scanning. The two generic-key detections were confirmed as false positives in README-only historical commits and are allowlisted by exact commit IDs, not by path or broad pattern.
- Vulnerable pinned Python dependencies were upgraded: FastAPI 0.167.0, Starlette 1.10.0, PyJWT 2.15.1 and pytest 9.0.3. Test tooling now uses `httpx2==2.18.1` to avoid Starlette's deprecated legacy httpx TestClient path.
- Documentation follow-up: denial telemetry still requires a separate security channel; it is not persisted by bypassing application-scoped RLS.

- ABAC design baseline is in `docs/ABAC_POLICY_MODEL_V0.1.md`; fail-closed enforcement for registry read/manage is implemented after RBAC. ABAC for non-registry resource families remains pending.
- No real user credentials are configured, no default administrator is seeded, and no production deployment has occurred.


## Latest verification — 2026-12-11

- Latest fully validated implementation checkpoint: `0fd532a6860deb268a9501fcc9bee7161c089ff1` on `work/technical-foundation-v0.2`.
- Backend CI passed on both push (run `48839587408`) and pull request (run `48839596024`). PostgreSQL container startup, migrations, restricted application-role provisioning and the complete backend test step succeeded.
- Frontend CI passed on both push and pull request: npm lockfile reproducibility, dependency installation, TypeScript check and Vite production build.
- Security Audit passed on both push (run `48839587417`) and pull request (run `48839596000`): Python dependency audit, JavaScript dependency audit and full-history Gitleaks.
- Subsequent commits `03cb2d0` and `baa1bf6` update only the realization plan and architecture documentation; no runtime application code was changed in those commits.
- CI for the documentation refresh is not yet complete: workflows for `03cb2d0` are in progress, and push workflows for `baa1bf6` are queued. The plan refresh itself will also trigger CI. Do not mark these documentation commits validated until their runs complete.
- The previous explicitly counted backend baseline `4b23fb4e2d77380899584e1e8b8af236177920d3` reported 81 tests passed. The latest implementation CI test step also succeeded; no new numeric test count is asserted here.
- PR #1 remains open and draft, not merged; base `main` remains at `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Remaining gates: PostgreSQL concurrency tests and migration/restore rehearsal; identity-provider selection and PKCE; controlled provisioning; complete frontend snapshot migration; export isolation; ABAC for non-registry resources; human approvals; accessibility/localization regression; backup/restore, deployment and independent security review.
- No changes were made to BEAUTIZY, MEDIZY or ILMIZY repositories or production systems.
