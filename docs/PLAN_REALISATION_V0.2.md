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
- [x] Add PostgreSQL concurrent duplicate-module creation coverage.
- [x] Add an isolated PostgreSQL 16 migration + custom-format backup/restore rehearsal, including restored application/module/audit records, Alembic version, RLS and append-only trigger checks.

Acceptance: SQLite migrations upgrade and downgrade cleanly; schema parity is checked against ORM metadata; uniqueness and foreign-key constraints are tested. PostgreSQL concurrency and isolated backup/restore rehearsal passed in CI run `48863503450`. Production-like recovery certification remains a release-readiness gate.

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
- [x] Remove misleading production status labels until backed by server evidence.
- [x] In API mode, show the authenticated context independently and render an explicit context-only state when the full server snapshot is unavailable; never fall back to mock data.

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

- Current validated implementation commit: `0ac854141365bc7d1864a3ddd536d71eb1124205` on `work/technical-foundation-v0.2`.
- OIDC verifier hardening: reject empty, whitespace-containing and over-16-KiB bearer tokens before JWKS lookup; enforce OIDC `sub` as non-empty printable ASCII, no surrounding whitespace and at most 255 characters. Regression tests cover oversize input, malformed whitespace and invalid subject values.
- Backend CI passed on push run `48868969391` and PR run `48868979009`: PostgreSQL initialization, migrations and restricted-role provisioning passed; **89 backend tests passed**; the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Both frontend jobs passed lockfile reproducibility, TypeScript check and Vite build.
- Security Audit passed on push run `48868969370` and PR run `48868979126`: full-history Gitleaks, Python dependency audit and JavaScript dependency audit all passed.
- The OIDC test fixture's weak HMAC key was lengthened in commit `0ac8541`; the previous PyJWT `InsecureKeyLengthWarning` no longer appears in the 89-test run. GitHub Actions still emits upstream Node.js 20 deprecation notices for the pinned `actions/checkout@v4` and `actions/setup-python@v5` actions; these are workflow-runtime warnings, not application test failures.
- PostgreSQL restore rehearsal remains an isolated automated CI check, not production recovery certification.
- PR #1 remains open and draft, not merged; base `main` remains at `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Remaining gates: identity-provider selection and browser Authorization Code + PKCE integration; controlled identity/membership provisioning; complete frontend snapshot migration; export isolation; ABAC for non-registry resources; human approvals; accessibility/localization regression; production-like backup/restore and incident runbooks; TLS, monitoring and deployment configuration; independent security review.
- No changes were made to BEAUTIZY, MEDIZY or ILMIZY repositories or production systems.

## Latest CI maintenance — 2026-12-11

- Updated GitHub Actions references in both workflows from `actions/checkout@v4` to `actions/checkout@v7` and from `actions/setup-python@v5` to `actions/setup-python@v7`, using the maintained Node.js 24-compatible action majors documented upstream.
- Backend CI passed on push run `48869772148` and PR run `48869776156`: PostgreSQL initialization, migrations, restricted-role provisioning, backend tests, restore rehearsal, frontend lockfile/type-check/build all succeeded.
- Security Audit passed on push run `48869772065` and PR run `48869776015`: Gitleaks, Python dependency audit and JavaScript dependency audit all succeeded.
- This maintenance changes workflow action versions only; it does not change application runtime behavior. The PR remains draft and all external identity, provisioning, production recovery and release-readiness gates remain open.

## Registry authorization regression coverage — 2026-12-11

- Added HTTP integration regression cases proving that a previously authorized registry caller is denied immediately when the persisted identity is deactivated or the application is disabled. Existing membership-revocation coverage remains in place.
- Code/test commit: `7681618de2b7fdd6058f5919886d9642a183660b`.
- Backend CI passed on push run `48870484047` and PR run `48870488030`; PR test job reports `91 passed` and the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Frontend lockfile, TypeScript and Vite build checks passed in both workflows.
- Security Audit passed on push run `48870484099` and PR run `48870488036` (Gitleaks, Python and JavaScript dependency audits).
- This adds regression coverage only; no identity provider, provisioning endpoint, new role-grant capability or production configuration was introduced.


## Frontend demo-state wording — 2026-12-11

- Updated French, English and Arabic dashboard labels: kernel health is now explicitly `not evaluated (demo)`, and isolation labels identify an illustrative local-demo rule rather than claiming runtime verification.
- The dashboard subtitle and isolation explanation now state that the displayed indicators and namespaces are fictitious and do not prove backend runtime state or isolation.
- Frontend code commit: `fd182414c6a3d984964ab2922fc046d9ef40a503`.
- This is a wording/safety-boundary correction only. It does not create a server snapshot endpoint, change the demo dataset, or claim full frontend migration. The authenticated context endpoint remains the only server-backed frontend data currently exposed.

- API-mode frontend follow-up: commits `eccbb9e9a7adb82e3c0cc76f82eb225e0b1247ad`, `3e0065fee9c0e95e0b6a48da1e3a8db2f70b6488` and `eb69cbbe59386b1a87864b740d082677f64d1a13` expose the selected backend mode, suppress the demo banner in API mode, and display a localized FR/AR/EN context-only message when `/api/v1/core/snapshot` is not available. The API mode still does not silently load local demo data. CI evidence is pending for these commits.


## CORE registry read endpoint — 2026-12-11

- Added authenticated `GET /api/v1/core/registry` returning contract `nexora.core.registry.v1`.
- The endpoint includes only active memberships with `registry:read`, and sets PostgreSQL transaction-local application scope before querying each app's modules.
- The DTO intentionally omits `config_json`, business records, identities, roles, secrets and cross-application data.
- Added regression tests for permission-filtered app visibility, config omission and inactive identity behavior.
- Frontend defines a separate typed DTO, calls the endpoint in API mode, and renders the authorized registry as server data without casting it into demo snapshot types.
- Legacy integrations, users, roles, audit, alerts and settings remain unavailable in API mode pending dedicated contracts.
- Implementation commits: `0120a8c2410a8923c146cea507fa9249bf7f0ab8`, `356a14a9779e29a1c98bf020ba624cc311580680`, `5938db9a9f0a8798b9f4e0acd74c0aa8e59d3783`, `b36d66d9d2878912460730e873893133d3f321f0`, `a9b36f1d19d0b3da102b791767d260d09f187908`, `b7cfc11efaecd377e6d52ddd3dffff94e65018a2`, `7e262ceed33ee095513b83d3bddda17d2eecbcb6`, `8386f0d55ac43d960a8e7ce23317332109452a15`.
- CI validation pending for this implementation.


## Frontend registry screens — 2026-12-11

- In API mode, the Applications navigation now renders only application metadata returned by authenticated `GET /api/v1/core/registry`; it no longer opens the local demo application list.
- The Modules navigation now renders only modules nested in those authorized registry applications, including the server-provided enabled/disabled state.
- Both screens remain usable when the legacy full demo snapshot endpoint is unavailable. They show loading, permission-filtered empty, or API error states without substituting mock data.
- Demo mode continues to use the existing ApplicationsSection and ModulesSection unchanged.
- No create/update controls are exposed for the read-only registry contract. Other API-mode sections remain gated pending their own backend contracts.
- Implementation commits: `f3a4029b99502fff83c96ca36ef8a3ba62b763c0`, `a8fcba97fc90cf9203dbea04fed4ddd3f340ab1c`.
- Frontend CI validation is pending for this change; no build or test pass is claimed until GitHub Actions completes.

- Follow-up commit `d4769c44ba60837aa4cd18ba99f84d9de5130aef` ensures a failed legacy snapshot request does not route these two API-backed screens into the generic snapshot error view; their registry-specific loading/error/empty states remain visible.

- CI initially caught TypeScript nullability errors because the new API-only navigation path bypasses the legacy snapshot guard. Commit `3492ffbbbb4dd44653f1565fd7917f230e6a044e` adds non-null assertions only inside the remaining demo-snapshot render branch; this does not add a fallback or alter API registry data. Revalidation is pending.


## API-mode isolation of unmigrated sections — 2026-12-11

- Corrected the API-mode navigation gate so the Dashboard, Integrations, Users, Roles, Audit and Settings sections always display the localized snapshot-unavailable state until each has a real server contract. They no longer render demo-shaped snapshot data even if the legacy snapshot endpoint returns a payload.
- Applications and Modules remain the only sections rendering server data, sourced from the permission-filtered CORE registry DTO. Demo mode is unchanged.
- Code commit: `afd750649d28ef62f3239456e7c421e838262829`; documentation commit: `dd650a6c872d631daba068f294e1023ceaac5951`.
- Backend CI push run `48873292863` and Security Audit push run `48873292847` were still running at documentation time. No result is claimed until they finish.


## CORE audit read API v1 — 2026-12-11

- Added authenticated read-only `GET /api/v1/core/audit-events`, requiring explicit `audit:read` permission for the requested application.
- Query scope is derived from the application slug after authorization; PostgreSQL transaction-local RLS scope is set before reading.
- Result limit is bounded (1–100), events are ordered newest-first, and response omits actor issuer and unrelated application data.
- Added HTTP tests for authenticated access, permission denial across applications, bounded limit, and response minimization.
- Implementation commits: `c8d11dde910c45d9729ae88efd75ab84bf9d2537`, `c506ae126b91f41f8b8b806d42b7e0c2656d6b42`.
- CI validation pending; no test/build pass is claimed until workflows complete.


## Frontend audit screen — 2026-12-11

- Implemented a typed frontend contract for `nexora.core.audit.v1` and an authenticated HTTP adapter for `GET /api/v1/core/audit-events?application_slug=...&limit=50`.
- API-mode Audit now uses a dedicated server-backed screen. The application selector is populated only from the authenticated CORE registry; the user must select an application explicitly. No slug, permission or identity is inferred.
- The screen renders the authorized event page, provides CSV export, and handles loading, empty, API/network and permission-denied states. French, English and Arabic strings are included.
- The demo Audit screen and its local sample data remain available only in demo mode; API mode no longer passes the demo snapshot audit log to the Audit component.
- Implementation commits: `eecaa950c2a7b03842cf1e05f897ebf9345029d4` (screen), `34b6ab9c0647e9017766d40c2dda279145ff6386` (localization), `8b241d60b5fbdd1a4fbce02728350ec63e176a31` (API routing), `94f4a0209e75405f722a64fc05b5974071598d1f` (documentation). Contract and HTTP adapter commits precede these changes.
- CI for this frontend integration is running. The Security Audit passed for the screen commit, while Backend CI and subsequent commit validations are still in progress. Do not treat this lot as validated until the latest PR-head runs complete.
- This remains a read-only integration, not production readiness. No identity provider, permission grants, deployment, or ecosystem app repository was changed.


### Validation follow-up — CORE audit frontend

The first frontend CI attempts on intermediate commits identified a malformed import line introduced during the API-screen wiring. That syntax defect was corrected; the final implementation commit is `5fbb935172efab64c55309042bc113fd92ff29ee`. On that commit, Backend CI passed on push run `48876221368` and PR run `48876231122`; both backend test jobs, PostgreSQL migration/restricted-role setup and backup/restore rehearsal passed. Frontend TypeScript and Vite build passed in both runs. Security Audit passed on push run `48876221323` and PR run `48876231189` (Gitleaks, Python dependency audit and JavaScript dependency audit). This evidence applies to the audit frontend integration at the implementation commit; subsequent documentation-only commits still require their own CI checks.


## CORE users and roles — read-only integration (2026-12-11)

- Added `GET /api/v1/core/users?application_slug=...`, requiring an explicit app-scoped `users:read` permission. It returns identity subject, identity/membership active flags, and assigned role codes for memberships in that application only. It deliberately omits issuer, email, display names, credentials and business data.
- Added `GET /api/v1/core/roles?application_slug=...`, requiring an explicit app-scoped `roles:read` permission. It returns only roles assigned to active memberships of active identities in the selected application, with persisted permission codes.
- Neither endpoint provisions identities, memberships, roles, permission catalogue entries, grants or assignments. No write endpoints were added. The test fixture explicitly grants users:read and roles:read to its reader role solely to validate the read routes; this is not a production grant.
- Added frontend DTO contracts and HTTP adapters, plus API-only Users and Roles screens. Both require explicit application selection from the authenticated registry and render only backend responses. Permission-denied, loading and empty states are localized in French, English and Arabic.
- The pre-existing fictitious user directory and illustrative role matrix remain unchanged and are shown only in demo mode. API mode no longer attempts to load or display the demo snapshot for Users or Roles.
- Added `docs/API_CORE_USERS_ROLES_V1.md` with the route, DTO, authorization and provisioning boundaries.
- Validation on final implementation/documentation head `a2162402325fd271c8717606deeb5f6612cd00da`: Backend CI passed on push run `48877755012` and PR run `48877763000`; frontend type-check/build, backend tests, PostgreSQL migrations and backup/restore rehearsal passed. Security Audit passed on push run `48877755011` and PR run `48877763023` (Gitleaks and Python/JavaScript dependency audits). No production OIDC provider, administrative approval process, production grants, deployment or ecosystem application repository has been configured or changed.


## Identity access governance — design baseline (2026-12-11)

- [x] Inspect the current identity, membership, role, permission, membership-role and append-only audit schema.
- [x] Document the missing access-request lifecycle, approval actors, decision history, revocation metadata and idempotency controls.
- [x] Define fail-closed governance invariants, separation of duties, anti-self-approval, least privilege, transaction/audit requirements and abuse-case acceptance tests.
- [ ] Select and configure an OIDC provider and define a verified identity lifecycle.
- [ ] Approve the application-scoped approver model and role eligibility policy.
- [ ] Implement access-request schema, migration, RLS and append-only workflow history.
- [ ] Implement and test request, decision, provisioning and revocation services/routes as separate guarded operations.

Design document: `docs/IDENTITY_ACCESS_GOVERNANCE_V0.1.md`. This is a documentation-only checkpoint; no schema, route, permission, identity, membership, grant, OIDC setting or deployment was changed. Existing read-only Users/Roles APIs remain read-only.

## Access-request persistence design — 2026-12-11
- Inspected the ORM identity, membership, role, membership-role and audit models.
- Added `docs/ACCESS_REQUEST_SCHEMA_DESIGN_V0.1.md` with a proposed access-request table, dedicated append-only workflow event log, FK/retention constraints, transaction/RLS requirements, responsibility matrix and mandatory abuse/concurrency tests.
- Identified a concrete schema blocker: roles are globally unique and are not currently scoped or declared eligible per application. Role-to-application eligibility, role risk classification, IdP identity resolution and independent approver policy must be decided before migration.
- Design only: no migration, runtime code, route, permission, identity, membership or role grant was added.


## Role catalogue and application eligibility review — 2026-12-11
- Inspected ORM, initial authorization migration and authorization/API test fixtures.
- Added `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md`: the repository has no production role seed/catalogue; role codes observed in tests are fixtures only. The current Role model is global and has no application eligibility or risk metadata.
- Recommended (not implemented) an explicit `application_roles` eligibility relation and risk-based approval classes. The BEAUTIZY/MEDIZY/ILMIZY production role matrix remains undefined because no authorized production database inventory is available.
- No runtime code, migration, permission, role, identity or grant was changed.


## Plan de migration de gouvernance des accès — 2026-12-11
- Ajout de `docs/ACCESS_GOVERNANCE_MIGRATION_PLAN_V0.1.md` : inventaire préalable, compatibilité SQLite/PostgreSQL, stratégie Expand/Migrate/Contract, conservation de l'historique, sauvegarde/restauration, rollback, tests RLS avec rôle PostgreSQL non propriétaire et gates GO/NO-GO.
- Le plan s'appuie sur l'ORM et les migrations existantes : les rôles et permissions sont globaux, les memberships sont liées aux applications, SQLite active les FK, et Alembic utilise le metadata SQLAlchemy et l'URL configurée par environnement.
- Aucun inventaire de base de production n'est disponible ; la matrice rôle/application et les politiques d'approbation restent à valider.
- Documentation uniquement : aucune migration, table, route, permission, identité, membership, rôle, grant, politique RLS ou donnée de production n'a été modifié. Pas de déploiement.


## Revue de couverture des tests de migration — 2026-12-11
- Ajout de docs/DATABASE_MIGRATION_TEST_GAP_REVIEW_V0.1.md après inspection des migrations 0002–0004, de l'environnement Alembic, du moteur SQLite, de test_database.py et de test_postgres_rls.py.
- Couverture confirmée : cycle Alembic SQLite upgrade/downgrade/re-upgrade sur base de test, activation des FK SQLite, tests de contraintes, RLS PostgreSQL modules/audit avec rôle applicatif restreint, append-only et concurrence.
- Écarts documentés : absence de jeu historique pré-rempli dans le test de migration, absence de RLS workflow (les tables workflow n'existent pas), politique de conservation à distinguer des cascades historiques existantes et downgrade avec données métier non qualifié.
- Matrice de dix tests futurs définie pour la conservation des données, les deux moteurs, l'idempotence, l'isolation RLS, l'append-only, les suppressions et la restauration.
- Revue documentaire uniquement ; aucun test, migration, modèle, endpoint, rôle, permission, grant, identité, membership ou donnée de production n'a été modifié. Aucun dépôt applicatif n'a été touché.


## Test de conservation des données de migration — 2026-12-11

- Ajout d'un test SQLite isolé qui applique Alembic jusqu'à `0002_identity_authz`, insère un jeu synthétique lié (application, identité, rôle, permission, membership et associations), puis applique les migrations suivantes jusqu'à `head`.
- Le test vérifie que les enregistrements et relations historiques sont toujours présents et inchangés après l'ajout des tables modules et audit. Il confirme également que les nouvelles tables sont créées sans données artificielles.
- Le test utilise exclusivement une base temporaire pytest ; aucune base de production ou de développement partagée n'est ouverte. Il n'effectue aucun downgrade sur des données pré-remplies.
- Commit de test : `673fbd309fd693814380c2e19bd5d9d9651d1c52`. La validation CI de ce nouveau commit est en attente de résultat ; ne pas considérer le test comme passé avant les workflows correspondants.
- Le test PostgreSQL équivalent n'est pas ajouté dans ce lot : la suite existante utilise un rôle runtime restreint et un environnement PostgreSQL CI, mais l'étendre correctement à un scénario de migration historique demande un harness dédié et une validation des privilèges de migration. Aucun test PostgreSQL factice ou silencieusement ignoré n'est ajouté.


## Vérification des attributs du rôle PostgreSQL runtime — 2026-12-11

- Ajout d'un test d'intégration PostgreSQL qui identifie le rôle réellement utilisé par `NEXORA_APP_DATABASE_URL`, puis vérifie dans `pg_roles` qu'il n'est ni superuser, ni `BYPASSRLS`, ni autorisé à créer des rôles ou des bases.
- Le test vérifie également que le rôle runtime n'est propriétaire ni de `application_modules` ni de `audit_events`, afin que les assertions RLS s'exécutent bien sous un rôle non-owner.
- Le test s'appuie sur les deux connexions PostgreSQL déjà configurées par le workflow CI (admin et runtime) et n'altère aucune donnée ni aucun privilège.
- Commit test : `5c96401536483296f8b7cfa1911a3d25f3e6479d`. Validation CI en attente pour ce nouveau HEAD.


## PostgreSQL runtime privilege matrix — 2026-12-11

- Added a CI integration assertion for the effective table privileges of the configured runtime connection.
- The runtime role must retain read access to the current CORE identity/authorization metadata tables, while having no INSERT, UPDATE, DELETE or TRUNCATE privilege on applications, identities, memberships, roles, permissions, membership_roles or role_permissions.
- The test also records the deliberately narrow current write contract: INSERT/UPDATE/DELETE on application_modules; INSERT only on audit_events, with UPDATE/DELETE/TRUNCATE denied so append-only history cannot be altered through table grants.
- This test inspects PostgreSQL effective privileges only. It does not change grants, roles, schema, rows or application behavior. It does not claim the existing broad SELECT grants are least-privilege; reducing those requires a separately reviewed query-access matrix.
- Test commit: `b6359f7d8493e01079530bc0439b9fd1621b9023`. CI validation for this head is pending; no pass is claimed until all push and PR workflows complete.


## PostgreSQL restore RLS-policy verification — 2026-12-11
- Extended the isolated custom-format restore rehearsal to verify that both application-scoped policies (application_modules_app_scope and audit_events_app_scope) survive restoration.
- The assertion checks each policy is present, applies to all commands, and retains both USING and WITH CHECK expressions referencing the transaction-local app.current_application_id setting. Existing checks for ENABLE/FORCE RLS and append-only audit triggers remain in place.
- Test-script commit: 1cc0043b53ce36326dc7a7f7a79372c5ce3387bd. CI for this change is pending; no restore-policy pass is claimed until the exact head completes both push and PR workflows.
- This changes only the disposable CI rehearsal script and documentation. No migration, live database, grant, role, identity, membership, application repository or deployment was changed.


## Vérification comportementale RLS après restauration — 2026-12-11

- Le rehearsal de restauration vérifie désormais le comportement effectif des politiques restaurées sous le rôle PostgreSQL runtime restreint `nexora_app`, en plus de leur présence dans `pg_policies`.
- Après restauration dans une base temporaire, le script accorde uniquement USAGE sur le schéma public et SELECT sur les deux tables de test, passe localement au rôle runtime, puis vérifie : zéro ligne sans contexte applicatif, une ligne avec l'identifiant applicatif restauré, et zéro ligne avec un autre identifiant.
- Le test s'exécute dans une transaction annulée (`ROLLBACK`) et la base cible est supprimée par le nettoyage du rehearsal. Aucun rôle, grant, schéma ou donnée persistant hors des bases temporaires du CI n'est modifié.
- Commits du script : `62e261942fdd33a2c7fa330c29304e811af37a32`, correctif du privilège USAGE du schéma `be9f397b19a95e85fb7252c6c67a3ba1ce9b6d21`, puis correction du délimiteur dollar-quoté PL/pgSQL `21e9361e3ec1dc5c65ea8f5abc2bfd6ba752f4e2`. La première exécution CI a échoué sur le délimiteur mal formé (`DO # NEXORA CORE — Plan de réalisation v0.2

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
- [x] Add PostgreSQL concurrent duplicate-module creation coverage.
- [x] Add an isolated PostgreSQL 16 migration + custom-format backup/restore rehearsal, including restored application/module/audit records, Alembic version, RLS and append-only trigger checks.

Acceptance: SQLite migrations upgrade and downgrade cleanly; schema parity is checked against ORM metadata; uniqueness and foreign-key constraints are tested. PostgreSQL concurrency and isolated backup/restore rehearsal passed in CI run `48863503450`. Production-like recovery certification remains a release-readiness gate.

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
- [x] Remove misleading production status labels until backed by server evidence.
- [x] In API mode, show the authenticated context independently and render an explicit context-only state when the full server snapshot is unavailable; never fall back to mock data.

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

- Current validated implementation commit: `0ac854141365bc7d1864a3ddd536d71eb1124205` on `work/technical-foundation-v0.2`.
- OIDC verifier hardening: reject empty, whitespace-containing and over-16-KiB bearer tokens before JWKS lookup; enforce OIDC `sub` as non-empty printable ASCII, no surrounding whitespace and at most 255 characters. Regression tests cover oversize input, malformed whitespace and invalid subject values.
- Backend CI passed on push run `48868969391` and PR run `48868979009`: PostgreSQL initialization, migrations and restricted-role provisioning passed; **89 backend tests passed**; the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Both frontend jobs passed lockfile reproducibility, TypeScript check and Vite build.
- Security Audit passed on push run `48868969370` and PR run `48868979126`: full-history Gitleaks, Python dependency audit and JavaScript dependency audit all passed.
- The OIDC test fixture's weak HMAC key was lengthened in commit `0ac8541`; the previous PyJWT `InsecureKeyLengthWarning` no longer appears in the 89-test run. GitHub Actions still emits upstream Node.js 20 deprecation notices for the pinned `actions/checkout@v4` and `actions/setup-python@v5` actions; these are workflow-runtime warnings, not application test failures.
- PostgreSQL restore rehearsal remains an isolated automated CI check, not production recovery certification.
- PR #1 remains open and draft, not merged; base `main` remains at `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Remaining gates: identity-provider selection and browser Authorization Code + PKCE integration; controlled identity/membership provisioning; complete frontend snapshot migration; export isolation; ABAC for non-registry resources; human approvals; accessibility/localization regression; production-like backup/restore and incident runbooks; TLS, monitoring and deployment configuration; independent security review.
- No changes were made to BEAUTIZY, MEDIZY or ILMIZY repositories or production systems.

## Latest CI maintenance — 2026-12-11

- Updated GitHub Actions references in both workflows from `actions/checkout@v4` to `actions/checkout@v7` and from `actions/setup-python@v5` to `actions/setup-python@v7`, using the maintained Node.js 24-compatible action majors documented upstream.
- Backend CI passed on push run `48869772148` and PR run `48869776156`: PostgreSQL initialization, migrations, restricted-role provisioning, backend tests, restore rehearsal, frontend lockfile/type-check/build all succeeded.
- Security Audit passed on push run `48869772065` and PR run `48869776015`: Gitleaks, Python dependency audit and JavaScript dependency audit all succeeded.
- This maintenance changes workflow action versions only; it does not change application runtime behavior. The PR remains draft and all external identity, provisioning, production recovery and release-readiness gates remain open.

## Registry authorization regression coverage — 2026-12-11

- Added HTTP integration regression cases proving that a previously authorized registry caller is denied immediately when the persisted identity is deactivated or the application is disabled. Existing membership-revocation coverage remains in place.
- Code/test commit: `7681618de2b7fdd6058f5919886d9642a183660b`.
- Backend CI passed on push run `48870484047` and PR run `48870488030`; PR test job reports `91 passed` and the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Frontend lockfile, TypeScript and Vite build checks passed in both workflows.
- Security Audit passed on push run `48870484099` and PR run `48870488036` (Gitleaks, Python and JavaScript dependency audits).
- This adds regression coverage only; no identity provider, provisioning endpoint, new role-grant capability or production configuration was introduced.


## Frontend demo-state wording — 2026-12-11

- Updated French, English and Arabic dashboard labels: kernel health is now explicitly `not evaluated (demo)`, and isolation labels identify an illustrative local-demo rule rather than claiming runtime verification.
- The dashboard subtitle and isolation explanation now state that the displayed indicators and namespaces are fictitious and do not prove backend runtime state or isolation.
- Frontend code commit: `fd182414c6a3d984964ab2922fc046d9ef40a503`.
- This is a wording/safety-boundary correction only. It does not create a server snapshot endpoint, change the demo dataset, or claim full frontend migration. The authenticated context endpoint remains the only server-backed frontend data currently exposed.

- API-mode frontend follow-up: commits `eccbb9e9a7adb82e3c0cc76f82eb225e0b1247ad`, `3e0065fee9c0e95e0b6a48da1e3a8db2f70b6488` and `eb69cbbe59386b1a87864b740d082677f64d1a13` expose the selected backend mode, suppress the demo banner in API mode, and display a localized FR/AR/EN context-only message when `/api/v1/core/snapshot` is not available. The API mode still does not silently load local demo data. CI evidence is pending for these commits.


## CORE registry read endpoint — 2026-12-11

- Added authenticated `GET /api/v1/core/registry` returning contract `nexora.core.registry.v1`.
- The endpoint includes only active memberships with `registry:read`, and sets PostgreSQL transaction-local application scope before querying each app's modules.
- The DTO intentionally omits `config_json`, business records, identities, roles, secrets and cross-application data.
- Added regression tests for permission-filtered app visibility, config omission and inactive identity behavior.
- Frontend defines a separate typed DTO, calls the endpoint in API mode, and renders the authorized registry as server data without casting it into demo snapshot types.
- Legacy integrations, users, roles, audit, alerts and settings remain unavailable in API mode pending dedicated contracts.
- Implementation commits: `0120a8c2410a8923c146cea507fa9249bf7f0ab8`, `356a14a9779e29a1c98bf020ba624cc311580680`, `5938db9a9f0a8798b9f4e0acd74c0aa8e59d3783`, `b36d66d9d2878912460730e873893133d3f321f0`, `a9b36f1d19d0b3da102b791767d260d09f187908`, `b7cfc11efaecd377e6d52ddd3dffff94e65018a2`, `7e262ceed33ee095513b83d3bddda17d2eecbcb6`, `8386f0d55ac43d960a8e7ce23317332109452a15`.
- CI validation pending for this implementation.


## Frontend registry screens — 2026-12-11

- In API mode, the Applications navigation now renders only application metadata returned by authenticated `GET /api/v1/core/registry`; it no longer opens the local demo application list.
- The Modules navigation now renders only modules nested in those authorized registry applications, including the server-provided enabled/disabled state.
- Both screens remain usable when the legacy full demo snapshot endpoint is unavailable. They show loading, permission-filtered empty, or API error states without substituting mock data.
- Demo mode continues to use the existing ApplicationsSection and ModulesSection unchanged.
- No create/update controls are exposed for the read-only registry contract. Other API-mode sections remain gated pending their own backend contracts.
- Implementation commits: `f3a4029b99502fff83c96ca36ef8a3ba62b763c0`, `a8fcba97fc90cf9203dbea04fed4ddd3f340ab1c`.
- Frontend CI validation is pending for this change; no build or test pass is claimed until GitHub Actions completes.

- Follow-up commit `d4769c44ba60837aa4cd18ba99f84d9de5130aef` ensures a failed legacy snapshot request does not route these two API-backed screens into the generic snapshot error view; their registry-specific loading/error/empty states remain visible.

- CI initially caught TypeScript nullability errors because the new API-only navigation path bypasses the legacy snapshot guard. Commit `3492ffbbbb4dd44653f1565fd7917f230e6a044e` adds non-null assertions only inside the remaining demo-snapshot render branch; this does not add a fallback or alter API registry data. Revalidation is pending.


## API-mode isolation of unmigrated sections — 2026-12-11

- Corrected the API-mode navigation gate so the Dashboard, Integrations, Users, Roles, Audit and Settings sections always display the localized snapshot-unavailable state until each has a real server contract. They no longer render demo-shaped snapshot data even if the legacy snapshot endpoint returns a payload.
- Applications and Modules remain the only sections rendering server data, sourced from the permission-filtered CORE registry DTO. Demo mode is unchanged.
- Code commit: `afd750649d28ef62f3239456e7c421e838262829`; documentation commit: `dd650a6c872d631daba068f294e1023ceaac5951`.
- Backend CI push run `48873292863` and Security Audit push run `48873292847` were still running at documentation time. No result is claimed until they finish.


## CORE audit read API v1 — 2026-12-11

- Added authenticated read-only `GET /api/v1/core/audit-events`, requiring explicit `audit:read` permission for the requested application.
- Query scope is derived from the application slug after authorization; PostgreSQL transaction-local RLS scope is set before reading.
- Result limit is bounded (1–100), events are ordered newest-first, and response omits actor issuer and unrelated application data.
- Added HTTP tests for authenticated access, permission denial across applications, bounded limit, and response minimization.
- Implementation commits: `c8d11dde910c45d9729ae88efd75ab84bf9d2537`, `c506ae126b91f41f8b8b806d42b7e0c2656d6b42`.
- CI validation pending; no test/build pass is claimed until workflows complete.


## Frontend audit screen — 2026-12-11

- Implemented a typed frontend contract for `nexora.core.audit.v1` and an authenticated HTTP adapter for `GET /api/v1/core/audit-events?application_slug=...&limit=50`.
- API-mode Audit now uses a dedicated server-backed screen. The application selector is populated only from the authenticated CORE registry; the user must select an application explicitly. No slug, permission or identity is inferred.
- The screen renders the authorized event page, provides CSV export, and handles loading, empty, API/network and permission-denied states. French, English and Arabic strings are included.
- The demo Audit screen and its local sample data remain available only in demo mode; API mode no longer passes the demo snapshot audit log to the Audit component.
- Implementation commits: `eecaa950c2a7b03842cf1e05f897ebf9345029d4` (screen), `34b6ab9c0647e9017766d40c2dda279145ff6386` (localization), `8b241d60b5fbdd1a4fbce02728350ec63e176a31` (API routing), `94f4a0209e75405f722a64fc05b5974071598d1f` (documentation). Contract and HTTP adapter commits precede these changes.
- CI for this frontend integration is running. The Security Audit passed for the screen commit, while Backend CI and subsequent commit validations are still in progress. Do not treat this lot as validated until the latest PR-head runs complete.
- This remains a read-only integration, not production readiness. No identity provider, permission grants, deployment, or ecosystem app repository was changed.


### Validation follow-up — CORE audit frontend

The first frontend CI attempts on intermediate commits identified a malformed import line introduced during the API-screen wiring. That syntax defect was corrected; the final implementation commit is `5fbb935172efab64c55309042bc113fd92ff29ee`. On that commit, Backend CI passed on push run `48876221368` and PR run `48876231122`; both backend test jobs, PostgreSQL migration/restricted-role setup and backup/restore rehearsal passed. Frontend TypeScript and Vite build passed in both runs. Security Audit passed on push run `48876221323` and PR run `48876231189` (Gitleaks, Python dependency audit and JavaScript dependency audit). This evidence applies to the audit frontend integration at the implementation commit; subsequent documentation-only commits still require their own CI checks.


## CORE users and roles — read-only integration (2026-12-11)

- Added `GET /api/v1/core/users?application_slug=...`, requiring an explicit app-scoped `users:read` permission. It returns identity subject, identity/membership active flags, and assigned role codes for memberships in that application only. It deliberately omits issuer, email, display names, credentials and business data.
- Added `GET /api/v1/core/roles?application_slug=...`, requiring an explicit app-scoped `roles:read` permission. It returns only roles assigned to active memberships of active identities in the selected application, with persisted permission codes.
- Neither endpoint provisions identities, memberships, roles, permission catalogue entries, grants or assignments. No write endpoints were added. The test fixture explicitly grants users:read and roles:read to its reader role solely to validate the read routes; this is not a production grant.
- Added frontend DTO contracts and HTTP adapters, plus API-only Users and Roles screens. Both require explicit application selection from the authenticated registry and render only backend responses. Permission-denied, loading and empty states are localized in French, English and Arabic.
- The pre-existing fictitious user directory and illustrative role matrix remain unchanged and are shown only in demo mode. API mode no longer attempts to load or display the demo snapshot for Users or Roles.
- Added `docs/API_CORE_USERS_ROLES_V1.md` with the route, DTO, authorization and provisioning boundaries.
- Validation on final implementation/documentation head `a2162402325fd271c8717606deeb5f6612cd00da`: Backend CI passed on push run `48877755012` and PR run `48877763000`; frontend type-check/build, backend tests, PostgreSQL migrations and backup/restore rehearsal passed. Security Audit passed on push run `48877755011` and PR run `48877763023` (Gitleaks and Python/JavaScript dependency audits). No production OIDC provider, administrative approval process, production grants, deployment or ecosystem application repository has been configured or changed.


## Identity access governance — design baseline (2026-12-11)

- [x] Inspect the current identity, membership, role, permission, membership-role and append-only audit schema.
- [x] Document the missing access-request lifecycle, approval actors, decision history, revocation metadata and idempotency controls.
- [x] Define fail-closed governance invariants, separation of duties, anti-self-approval, least privilege, transaction/audit requirements and abuse-case acceptance tests.
- [ ] Select and configure an OIDC provider and define a verified identity lifecycle.
- [ ] Approve the application-scoped approver model and role eligibility policy.
- [ ] Implement access-request schema, migration, RLS and append-only workflow history.
- [ ] Implement and test request, decision, provisioning and revocation services/routes as separate guarded operations.

Design document: `docs/IDENTITY_ACCESS_GOVERNANCE_V0.1.md`. This is a documentation-only checkpoint; no schema, route, permission, identity, membership, grant, OIDC setting or deployment was changed. Existing read-only Users/Roles APIs remain read-only.

## Access-request persistence design — 2026-12-11
- Inspected the ORM identity, membership, role, membership-role and audit models.
- Added `docs/ACCESS_REQUEST_SCHEMA_DESIGN_V0.1.md` with a proposed access-request table, dedicated append-only workflow event log, FK/retention constraints, transaction/RLS requirements, responsibility matrix and mandatory abuse/concurrency tests.
- Identified a concrete schema blocker: roles are globally unique and are not currently scoped or declared eligible per application. Role-to-application eligibility, role risk classification, IdP identity resolution and independent approver policy must be decided before migration.
- Design only: no migration, runtime code, route, permission, identity, membership or role grant was added.


## Role catalogue and application eligibility review — 2026-12-11
- Inspected ORM, initial authorization migration and authorization/API test fixtures.
- Added `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md`: the repository has no production role seed/catalogue; role codes observed in tests are fixtures only. The current Role model is global and has no application eligibility or risk metadata.
- Recommended (not implemented) an explicit `application_roles` eligibility relation and risk-based approval classes. The BEAUTIZY/MEDIZY/ILMIZY production role matrix remains undefined because no authorized production database inventory is available.
- No runtime code, migration, permission, role, identity or grant was changed.


## Plan de migration de gouvernance des accès — 2026-12-11
- Ajout de `docs/ACCESS_GOVERNANCE_MIGRATION_PLAN_V0.1.md` : inventaire préalable, compatibilité SQLite/PostgreSQL, stratégie Expand/Migrate/Contract, conservation de l'historique, sauvegarde/restauration, rollback, tests RLS avec rôle PostgreSQL non propriétaire et gates GO/NO-GO.
- Le plan s'appuie sur l'ORM et les migrations existantes : les rôles et permissions sont globaux, les memberships sont liées aux applications, SQLite active les FK, et Alembic utilise le metadata SQLAlchemy et l'URL configurée par environnement.
- Aucun inventaire de base de production n'est disponible ; la matrice rôle/application et les politiques d'approbation restent à valider.
- Documentation uniquement : aucune migration, table, route, permission, identité, membership, rôle, grant, politique RLS ou donnée de production n'a été modifié. Pas de déploiement.


## Revue de couverture des tests de migration — 2026-12-11
- Ajout de docs/DATABASE_MIGRATION_TEST_GAP_REVIEW_V0.1.md après inspection des migrations 0002–0004, de l'environnement Alembic, du moteur SQLite, de test_database.py et de test_postgres_rls.py.
- Couverture confirmée : cycle Alembic SQLite upgrade/downgrade/re-upgrade sur base de test, activation des FK SQLite, tests de contraintes, RLS PostgreSQL modules/audit avec rôle applicatif restreint, append-only et concurrence.
- Écarts documentés : absence de jeu historique pré-rempli dans le test de migration, absence de RLS workflow (les tables workflow n'existent pas), politique de conservation à distinguer des cascades historiques existantes et downgrade avec données métier non qualifié.
- Matrice de dix tests futurs définie pour la conservation des données, les deux moteurs, l'idempotence, l'isolation RLS, l'append-only, les suppressions et la restauration.
- Revue documentaire uniquement ; aucun test, migration, modèle, endpoint, rôle, permission, grant, identité, membership ou donnée de production n'a été modifié. Aucun dépôt applicatif n'a été touché.


## Test de conservation des données de migration — 2026-12-11

- Ajout d'un test SQLite isolé qui applique Alembic jusqu'à `0002_identity_authz`, insère un jeu synthétique lié (application, identité, rôle, permission, membership et associations), puis applique les migrations suivantes jusqu'à `head`.
- Le test vérifie que les enregistrements et relations historiques sont toujours présents et inchangés après l'ajout des tables modules et audit. Il confirme également que les nouvelles tables sont créées sans données artificielles.
- Le test utilise exclusivement une base temporaire pytest ; aucune base de production ou de développement partagée n'est ouverte. Il n'effectue aucun downgrade sur des données pré-remplies.
- Commit de test : `673fbd309fd693814380c2e19bd5d9d9651d1c52`. La validation CI de ce nouveau commit est en attente de résultat ; ne pas considérer le test comme passé avant les workflows correspondants.
- Le test PostgreSQL équivalent n'est pas ajouté dans ce lot : la suite existante utilise un rôle runtime restreint et un environnement PostgreSQL CI, mais l'étendre correctement à un scénario de migration historique demande un harness dédié et une validation des privilèges de migration. Aucun test PostgreSQL factice ou silencieusement ignoré n'est ajouté.


## Vérification des attributs du rôle PostgreSQL runtime — 2026-12-11

- Ajout d'un test d'intégration PostgreSQL qui identifie le rôle réellement utilisé par `NEXORA_APP_DATABASE_URL`, puis vérifie dans `pg_roles` qu'il n'est ni superuser, ni `BYPASSRLS`, ni autorisé à créer des rôles ou des bases.
- Le test vérifie également que le rôle runtime n'est propriétaire ni de `application_modules` ni de `audit_events`, afin que les assertions RLS s'exécutent bien sous un rôle non-owner.
- Le test s'appuie sur les deux connexions PostgreSQL déjà configurées par le workflow CI (admin et runtime) et n'altère aucune donnée ni aucun privilège.
- Commit test : `5c96401536483296f8b7cfa1911a3d25f3e6479d`. Validation CI en attente pour ce nouveau HEAD.


## PostgreSQL runtime privilege matrix — 2026-12-11

- Added a CI integration assertion for the effective table privileges of the configured runtime connection.
- The runtime role must retain read access to the current CORE identity/authorization metadata tables, while having no INSERT, UPDATE, DELETE or TRUNCATE privilege on applications, identities, memberships, roles, permissions, membership_roles or role_permissions.
- The test also records the deliberately narrow current write contract: INSERT/UPDATE/DELETE on application_modules; INSERT only on audit_events, with UPDATE/DELETE/TRUNCATE denied so append-only history cannot be altered through table grants.
- This test inspects PostgreSQL effective privileges only. It does not change grants, roles, schema, rows or application behavior. It does not claim the existing broad SELECT grants are least-privilege; reducing those requires a separately reviewed query-access matrix.
- Test commit: `b6359f7d8493e01079530bc0439b9fd1621b9023`. CI validation for this head is pending; no pass is claimed until all push and PR workflows complete.


## PostgreSQL restore RLS-policy verification — 2026-12-11
- Extended the isolated custom-format restore rehearsal to verify that both application-scoped policies (application_modules_app_scope and audit_events_app_scope) survive restoration.
- The assertion checks each policy is present, applies to all commands, and retains both USING and WITH CHECK expressions referencing the transaction-local app.current_application_id setting. Existing checks for ENABLE/FORCE RLS and append-only audit triggers remain in place.
- Test-script commit: 1cc0043b53ce36326dc7a7f7a79372c5ce3387bd. CI for this change is pending; no restore-policy pass is claimed until the exact head completes both push and PR workflows.
- This changes only the disposable CI rehearsal script and documentation. No migration, live database, grant, role, identity, membership, application repository or deployment was changed.


## Vérification comportementale RLS après restauration — 2026-12-11

- Le rehearsal de restauration vérifie désormais le comportement effectif des politiques restaurées sous le rôle PostgreSQL runtime restreint `nexora_app`, en plus de leur présence dans `pg_policies`.
- Après restauration dans une base temporaire, le script accorde uniquement USAGE sur le schéma public et SELECT sur les deux tables de test, passe localement au rôle runtime, puis vérifie : zéro ligne sans contexte applicatif, une ligne avec l'identifiant applicatif restauré, et zéro ligne avec un autre identifiant.
- Le test s'exécute dans une transaction annulée (`ROLLBACK`) et la base cible est supprimée par le nettoyage du rehearsal. Aucun rôle, grant, schéma ou donnée persistant hors des bases temporaires du CI n'est modifié.
- ), alors que les 101 tests pytest et le frontend avaient réussi. Le script utilise maintenant un délimiteur nommé (`$restore_check# NEXORA CORE — Plan de réalisation v0.2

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
- [x] Add PostgreSQL concurrent duplicate-module creation coverage.
- [x] Add an isolated PostgreSQL 16 migration + custom-format backup/restore rehearsal, including restored application/module/audit records, Alembic version, RLS and append-only trigger checks.

Acceptance: SQLite migrations upgrade and downgrade cleanly; schema parity is checked against ORM metadata; uniqueness and foreign-key constraints are tested. PostgreSQL concurrency and isolated backup/restore rehearsal passed in CI run `48863503450`. Production-like recovery certification remains a release-readiness gate.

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
- [x] Remove misleading production status labels until backed by server evidence.
- [x] In API mode, show the authenticated context independently and render an explicit context-only state when the full server snapshot is unavailable; never fall back to mock data.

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

- Current validated implementation commit: `0ac854141365bc7d1864a3ddd536d71eb1124205` on `work/technical-foundation-v0.2`.
- OIDC verifier hardening: reject empty, whitespace-containing and over-16-KiB bearer tokens before JWKS lookup; enforce OIDC `sub` as non-empty printable ASCII, no surrounding whitespace and at most 255 characters. Regression tests cover oversize input, malformed whitespace and invalid subject values.
- Backend CI passed on push run `48868969391` and PR run `48868979009`: PostgreSQL initialization, migrations and restricted-role provisioning passed; **89 backend tests passed**; the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Both frontend jobs passed lockfile reproducibility, TypeScript check and Vite build.
- Security Audit passed on push run `48868969370` and PR run `48868979126`: full-history Gitleaks, Python dependency audit and JavaScript dependency audit all passed.
- The OIDC test fixture's weak HMAC key was lengthened in commit `0ac8541`; the previous PyJWT `InsecureKeyLengthWarning` no longer appears in the 89-test run. GitHub Actions still emits upstream Node.js 20 deprecation notices for the pinned `actions/checkout@v4` and `actions/setup-python@v5` actions; these are workflow-runtime warnings, not application test failures.
- PostgreSQL restore rehearsal remains an isolated automated CI check, not production recovery certification.
- PR #1 remains open and draft, not merged; base `main` remains at `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Remaining gates: identity-provider selection and browser Authorization Code + PKCE integration; controlled identity/membership provisioning; complete frontend snapshot migration; export isolation; ABAC for non-registry resources; human approvals; accessibility/localization regression; production-like backup/restore and incident runbooks; TLS, monitoring and deployment configuration; independent security review.
- No changes were made to BEAUTIZY, MEDIZY or ILMIZY repositories or production systems.

## Latest CI maintenance — 2026-12-11

- Updated GitHub Actions references in both workflows from `actions/checkout@v4` to `actions/checkout@v7` and from `actions/setup-python@v5` to `actions/setup-python@v7`, using the maintained Node.js 24-compatible action majors documented upstream.
- Backend CI passed on push run `48869772148` and PR run `48869776156`: PostgreSQL initialization, migrations, restricted-role provisioning, backend tests, restore rehearsal, frontend lockfile/type-check/build all succeeded.
- Security Audit passed on push run `48869772065` and PR run `48869776015`: Gitleaks, Python dependency audit and JavaScript dependency audit all succeeded.
- This maintenance changes workflow action versions only; it does not change application runtime behavior. The PR remains draft and all external identity, provisioning, production recovery and release-readiness gates remain open.

## Registry authorization regression coverage — 2026-12-11

- Added HTTP integration regression cases proving that a previously authorized registry caller is denied immediately when the persisted identity is deactivated or the application is disabled. Existing membership-revocation coverage remains in place.
- Code/test commit: `7681618de2b7fdd6058f5919886d9642a183660b`.
- Backend CI passed on push run `48870484047` and PR run `48870488030`; PR test job reports `91 passed` and the PostgreSQL 16 migration + custom-format backup/restore rehearsal passed. Frontend lockfile, TypeScript and Vite build checks passed in both workflows.
- Security Audit passed on push run `48870484099` and PR run `48870488036` (Gitleaks, Python and JavaScript dependency audits).
- This adds regression coverage only; no identity provider, provisioning endpoint, new role-grant capability or production configuration was introduced.


## Frontend demo-state wording — 2026-12-11

- Updated French, English and Arabic dashboard labels: kernel health is now explicitly `not evaluated (demo)`, and isolation labels identify an illustrative local-demo rule rather than claiming runtime verification.
- The dashboard subtitle and isolation explanation now state that the displayed indicators and namespaces are fictitious and do not prove backend runtime state or isolation.
- Frontend code commit: `fd182414c6a3d984964ab2922fc046d9ef40a503`.
- This is a wording/safety-boundary correction only. It does not create a server snapshot endpoint, change the demo dataset, or claim full frontend migration. The authenticated context endpoint remains the only server-backed frontend data currently exposed.

- API-mode frontend follow-up: commits `eccbb9e9a7adb82e3c0cc76f82eb225e0b1247ad`, `3e0065fee9c0e95e0b6a48da1e3a8db2f70b6488` and `eb69cbbe59386b1a87864b740d082677f64d1a13` expose the selected backend mode, suppress the demo banner in API mode, and display a localized FR/AR/EN context-only message when `/api/v1/core/snapshot` is not available. The API mode still does not silently load local demo data. CI evidence is pending for these commits.


## CORE registry read endpoint — 2026-12-11

- Added authenticated `GET /api/v1/core/registry` returning contract `nexora.core.registry.v1`.
- The endpoint includes only active memberships with `registry:read`, and sets PostgreSQL transaction-local application scope before querying each app's modules.
- The DTO intentionally omits `config_json`, business records, identities, roles, secrets and cross-application data.
- Added regression tests for permission-filtered app visibility, config omission and inactive identity behavior.
- Frontend defines a separate typed DTO, calls the endpoint in API mode, and renders the authorized registry as server data without casting it into demo snapshot types.
- Legacy integrations, users, roles, audit, alerts and settings remain unavailable in API mode pending dedicated contracts.
- Implementation commits: `0120a8c2410a8923c146cea507fa9249bf7f0ab8`, `356a14a9779e29a1c98bf020ba624cc311580680`, `5938db9a9f0a8798b9f4e0acd74c0aa8e59d3783`, `b36d66d9d2878912460730e873893133d3f321f0`, `a9b36f1d19d0b3da102b791767d260d09f187908`, `b7cfc11efaecd377e6d52ddd3dffff94e65018a2`, `7e262ceed33ee095513b83d3bddda17d2eecbcb6`, `8386f0d55ac43d960a8e7ce23317332109452a15`.
- CI validation pending for this implementation.


## Frontend registry screens — 2026-12-11

- In API mode, the Applications navigation now renders only application metadata returned by authenticated `GET /api/v1/core/registry`; it no longer opens the local demo application list.
- The Modules navigation now renders only modules nested in those authorized registry applications, including the server-provided enabled/disabled state.
- Both screens remain usable when the legacy full demo snapshot endpoint is unavailable. They show loading, permission-filtered empty, or API error states without substituting mock data.
- Demo mode continues to use the existing ApplicationsSection and ModulesSection unchanged.
- No create/update controls are exposed for the read-only registry contract. Other API-mode sections remain gated pending their own backend contracts.
- Implementation commits: `f3a4029b99502fff83c96ca36ef8a3ba62b763c0`, `a8fcba97fc90cf9203dbea04fed4ddd3f340ab1c`.
- Frontend CI validation is pending for this change; no build or test pass is claimed until GitHub Actions completes.

- Follow-up commit `d4769c44ba60837aa4cd18ba99f84d9de5130aef` ensures a failed legacy snapshot request does not route these two API-backed screens into the generic snapshot error view; their registry-specific loading/error/empty states remain visible.

- CI initially caught TypeScript nullability errors because the new API-only navigation path bypasses the legacy snapshot guard. Commit `3492ffbbbb4dd44653f1565fd7917f230e6a044e` adds non-null assertions only inside the remaining demo-snapshot render branch; this does not add a fallback or alter API registry data. Revalidation is pending.


## API-mode isolation of unmigrated sections — 2026-12-11

- Corrected the API-mode navigation gate so the Dashboard, Integrations, Users, Roles, Audit and Settings sections always display the localized snapshot-unavailable state until each has a real server contract. They no longer render demo-shaped snapshot data even if the legacy snapshot endpoint returns a payload.
- Applications and Modules remain the only sections rendering server data, sourced from the permission-filtered CORE registry DTO. Demo mode is unchanged.
- Code commit: `afd750649d28ef62f3239456e7c421e838262829`; documentation commit: `dd650a6c872d631daba068f294e1023ceaac5951`.
- Backend CI push run `48873292863` and Security Audit push run `48873292847` were still running at documentation time. No result is claimed until they finish.


## CORE audit read API v1 — 2026-12-11

- Added authenticated read-only `GET /api/v1/core/audit-events`, requiring explicit `audit:read` permission for the requested application.
- Query scope is derived from the application slug after authorization; PostgreSQL transaction-local RLS scope is set before reading.
- Result limit is bounded (1–100), events are ordered newest-first, and response omits actor issuer and unrelated application data.
- Added HTTP tests for authenticated access, permission denial across applications, bounded limit, and response minimization.
- Implementation commits: `c8d11dde910c45d9729ae88efd75ab84bf9d2537`, `c506ae126b91f41f8b8b806d42b7e0c2656d6b42`.
- CI validation pending; no test/build pass is claimed until workflows complete.


## Frontend audit screen — 2026-12-11

- Implemented a typed frontend contract for `nexora.core.audit.v1` and an authenticated HTTP adapter for `GET /api/v1/core/audit-events?application_slug=...&limit=50`.
- API-mode Audit now uses a dedicated server-backed screen. The application selector is populated only from the authenticated CORE registry; the user must select an application explicitly. No slug, permission or identity is inferred.
- The screen renders the authorized event page, provides CSV export, and handles loading, empty, API/network and permission-denied states. French, English and Arabic strings are included.
- The demo Audit screen and its local sample data remain available only in demo mode; API mode no longer passes the demo snapshot audit log to the Audit component.
- Implementation commits: `eecaa950c2a7b03842cf1e05f897ebf9345029d4` (screen), `34b6ab9c0647e9017766d40c2dda279145ff6386` (localization), `8b241d60b5fbdd1a4fbce02728350ec63e176a31` (API routing), `94f4a0209e75405f722a64fc05b5974071598d1f` (documentation). Contract and HTTP adapter commits precede these changes.
- CI for this frontend integration is running. The Security Audit passed for the screen commit, while Backend CI and subsequent commit validations are still in progress. Do not treat this lot as validated until the latest PR-head runs complete.
- This remains a read-only integration, not production readiness. No identity provider, permission grants, deployment, or ecosystem app repository was changed.


### Validation follow-up — CORE audit frontend

The first frontend CI attempts on intermediate commits identified a malformed import line introduced during the API-screen wiring. That syntax defect was corrected; the final implementation commit is `5fbb935172efab64c55309042bc113fd92ff29ee`. On that commit, Backend CI passed on push run `48876221368` and PR run `48876231122`; both backend test jobs, PostgreSQL migration/restricted-role setup and backup/restore rehearsal passed. Frontend TypeScript and Vite build passed in both runs. Security Audit passed on push run `48876221323` and PR run `48876231189` (Gitleaks, Python dependency audit and JavaScript dependency audit). This evidence applies to the audit frontend integration at the implementation commit; subsequent documentation-only commits still require their own CI checks.


## CORE users and roles — read-only integration (2026-12-11)

- Added `GET /api/v1/core/users?application_slug=...`, requiring an explicit app-scoped `users:read` permission. It returns identity subject, identity/membership active flags, and assigned role codes for memberships in that application only. It deliberately omits issuer, email, display names, credentials and business data.
- Added `GET /api/v1/core/roles?application_slug=...`, requiring an explicit app-scoped `roles:read` permission. It returns only roles assigned to active memberships of active identities in the selected application, with persisted permission codes.
- Neither endpoint provisions identities, memberships, roles, permission catalogue entries, grants or assignments. No write endpoints were added. The test fixture explicitly grants users:read and roles:read to its reader role solely to validate the read routes; this is not a production grant.
- Added frontend DTO contracts and HTTP adapters, plus API-only Users and Roles screens. Both require explicit application selection from the authenticated registry and render only backend responses. Permission-denied, loading and empty states are localized in French, English and Arabic.
- The pre-existing fictitious user directory and illustrative role matrix remain unchanged and are shown only in demo mode. API mode no longer attempts to load or display the demo snapshot for Users or Roles.
- Added `docs/API_CORE_USERS_ROLES_V1.md` with the route, DTO, authorization and provisioning boundaries.
- Validation on final implementation/documentation head `a2162402325fd271c8717606deeb5f6612cd00da`: Backend CI passed on push run `48877755012` and PR run `48877763000`; frontend type-check/build, backend tests, PostgreSQL migrations and backup/restore rehearsal passed. Security Audit passed on push run `48877755011` and PR run `48877763023` (Gitleaks and Python/JavaScript dependency audits). No production OIDC provider, administrative approval process, production grants, deployment or ecosystem application repository has been configured or changed.


## Identity access governance — design baseline (2026-12-11)

- [x] Inspect the current identity, membership, role, permission, membership-role and append-only audit schema.
- [x] Document the missing access-request lifecycle, approval actors, decision history, revocation metadata and idempotency controls.
- [x] Define fail-closed governance invariants, separation of duties, anti-self-approval, least privilege, transaction/audit requirements and abuse-case acceptance tests.
- [ ] Select and configure an OIDC provider and define a verified identity lifecycle.
- [ ] Approve the application-scoped approver model and role eligibility policy.
- [ ] Implement access-request schema, migration, RLS and append-only workflow history.
- [ ] Implement and test request, decision, provisioning and revocation services/routes as separate guarded operations.

Design document: `docs/IDENTITY_ACCESS_GOVERNANCE_V0.1.md`. This is a documentation-only checkpoint; no schema, route, permission, identity, membership, grant, OIDC setting or deployment was changed. Existing read-only Users/Roles APIs remain read-only.

## Access-request persistence design — 2026-12-11
- Inspected the ORM identity, membership, role, membership-role and audit models.
- Added `docs/ACCESS_REQUEST_SCHEMA_DESIGN_V0.1.md` with a proposed access-request table, dedicated append-only workflow event log, FK/retention constraints, transaction/RLS requirements, responsibility matrix and mandatory abuse/concurrency tests.
- Identified a concrete schema blocker: roles are globally unique and are not currently scoped or declared eligible per application. Role-to-application eligibility, role risk classification, IdP identity resolution and independent approver policy must be decided before migration.
- Design only: no migration, runtime code, route, permission, identity, membership or role grant was added.


## Role catalogue and application eligibility review — 2026-12-11
- Inspected ORM, initial authorization migration and authorization/API test fixtures.
- Added `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md`: the repository has no production role seed/catalogue; role codes observed in tests are fixtures only. The current Role model is global and has no application eligibility or risk metadata.
- Recommended (not implemented) an explicit `application_roles` eligibility relation and risk-based approval classes. The BEAUTIZY/MEDIZY/ILMIZY production role matrix remains undefined because no authorized production database inventory is available.
- No runtime code, migration, permission, role, identity or grant was changed.


## Plan de migration de gouvernance des accès — 2026-12-11
- Ajout de `docs/ACCESS_GOVERNANCE_MIGRATION_PLAN_V0.1.md` : inventaire préalable, compatibilité SQLite/PostgreSQL, stratégie Expand/Migrate/Contract, conservation de l'historique, sauvegarde/restauration, rollback, tests RLS avec rôle PostgreSQL non propriétaire et gates GO/NO-GO.
- Le plan s'appuie sur l'ORM et les migrations existantes : les rôles et permissions sont globaux, les memberships sont liées aux applications, SQLite active les FK, et Alembic utilise le metadata SQLAlchemy et l'URL configurée par environnement.
- Aucun inventaire de base de production n'est disponible ; la matrice rôle/application et les politiques d'approbation restent à valider.
- Documentation uniquement : aucune migration, table, route, permission, identité, membership, rôle, grant, politique RLS ou donnée de production n'a été modifié. Pas de déploiement.


## Revue de couverture des tests de migration — 2026-12-11
- Ajout de docs/DATABASE_MIGRATION_TEST_GAP_REVIEW_V0.1.md après inspection des migrations 0002–0004, de l'environnement Alembic, du moteur SQLite, de test_database.py et de test_postgres_rls.py.
- Couverture confirmée : cycle Alembic SQLite upgrade/downgrade/re-upgrade sur base de test, activation des FK SQLite, tests de contraintes, RLS PostgreSQL modules/audit avec rôle applicatif restreint, append-only et concurrence.
- Écarts documentés : absence de jeu historique pré-rempli dans le test de migration, absence de RLS workflow (les tables workflow n'existent pas), politique de conservation à distinguer des cascades historiques existantes et downgrade avec données métier non qualifié.
- Matrice de dix tests futurs définie pour la conservation des données, les deux moteurs, l'idempotence, l'isolation RLS, l'append-only, les suppressions et la restauration.
- Revue documentaire uniquement ; aucun test, migration, modèle, endpoint, rôle, permission, grant, identité, membership ou donnée de production n'a été modifié. Aucun dépôt applicatif n'a été touché.


## Test de conservation des données de migration — 2026-12-11

- Ajout d'un test SQLite isolé qui applique Alembic jusqu'à `0002_identity_authz`, insère un jeu synthétique lié (application, identité, rôle, permission, membership et associations), puis applique les migrations suivantes jusqu'à `head`.
- Le test vérifie que les enregistrements et relations historiques sont toujours présents et inchangés après l'ajout des tables modules et audit. Il confirme également que les nouvelles tables sont créées sans données artificielles.
- Le test utilise exclusivement une base temporaire pytest ; aucune base de production ou de développement partagée n'est ouverte. Il n'effectue aucun downgrade sur des données pré-remplies.
- Commit de test : `673fbd309fd693814380c2e19bd5d9d9651d1c52`. La validation CI de ce nouveau commit est en attente de résultat ; ne pas considérer le test comme passé avant les workflows correspondants.
- Le test PostgreSQL équivalent n'est pas ajouté dans ce lot : la suite existante utilise un rôle runtime restreint et un environnement PostgreSQL CI, mais l'étendre correctement à un scénario de migration historique demande un harness dédié et une validation des privilèges de migration. Aucun test PostgreSQL factice ou silencieusement ignoré n'est ajouté.


## Vérification des attributs du rôle PostgreSQL runtime — 2026-12-11

- Ajout d'un test d'intégration PostgreSQL qui identifie le rôle réellement utilisé par `NEXORA_APP_DATABASE_URL`, puis vérifie dans `pg_roles` qu'il n'est ni superuser, ni `BYPASSRLS`, ni autorisé à créer des rôles ou des bases.
- Le test vérifie également que le rôle runtime n'est propriétaire ni de `application_modules` ni de `audit_events`, afin que les assertions RLS s'exécutent bien sous un rôle non-owner.
- Le test s'appuie sur les deux connexions PostgreSQL déjà configurées par le workflow CI (admin et runtime) et n'altère aucune donnée ni aucun privilège.
- Commit test : `5c96401536483296f8b7cfa1911a3d25f3e6479d`. Validation CI en attente pour ce nouveau HEAD.


## PostgreSQL runtime privilege matrix — 2026-12-11

- Added a CI integration assertion for the effective table privileges of the configured runtime connection.
- The runtime role must retain read access to the current CORE identity/authorization metadata tables, while having no INSERT, UPDATE, DELETE or TRUNCATE privilege on applications, identities, memberships, roles, permissions, membership_roles or role_permissions.
- The test also records the deliberately narrow current write contract: INSERT/UPDATE/DELETE on application_modules; INSERT only on audit_events, with UPDATE/DELETE/TRUNCATE denied so append-only history cannot be altered through table grants.
- This test inspects PostgreSQL effective privileges only. It does not change grants, roles, schema, rows or application behavior. It does not claim the existing broad SELECT grants are least-privilege; reducing those requires a separately reviewed query-access matrix.
- Test commit: `b6359f7d8493e01079530bc0439b9fd1621b9023`. CI validation for this head is pending; no pass is claimed until all push and PR workflows complete.


## PostgreSQL restore RLS-policy verification — 2026-12-11
- Extended the isolated custom-format restore rehearsal to verify that both application-scoped policies (application_modules_app_scope and audit_events_app_scope) survive restoration.
- The assertion checks each policy is present, applies to all commands, and retains both USING and WITH CHECK expressions referencing the transaction-local app.current_application_id setting. Existing checks for ENABLE/FORCE RLS and append-only audit triggers remain in place.
- Test-script commit: 1cc0043b53ce36326dc7a7f7a79372c5ce3387bd. CI for this change is pending; no restore-policy pass is claimed until the exact head completes both push and PR workflows.
- This changes only the disposable CI rehearsal script and documentation. No migration, live database, grant, role, identity, membership, application repository or deployment was changed.


## Vérification comportementale RLS après restauration — 2026-12-11

- Le rehearsal de restauration vérifie désormais le comportement effectif des politiques restaurées sous le rôle PostgreSQL runtime restreint `nexora_app`, en plus de leur présence dans `pg_policies`.
- Après restauration dans une base temporaire, le script accorde uniquement USAGE sur le schéma public et SELECT sur les deux tables de test, passe localement au rôle runtime, puis vérifie : zéro ligne sans contexte applicatif, une ligne avec l'identifiant applicatif restauré, et zéro ligne avec un autre identifiant.
- Le test s'exécute dans une transaction annulée (`ROLLBACK`) et la base cible est supprimée par le nettoyage du rehearsal. Aucun rôle, grant, schéma ou donnée persistant hors des bases temporaires du CI n'est modifié.
- Cette étape avait été en attente lors de la rédaction initiale ; la validation finale du rehearsal a ensuite été confirmée sur le HEAD `effbb59394cc37a22229fae579d019544a0cde78` (Backend CI et Security Audit, push et PR réussis).


## PostgreSQL restore rehearsal — append-only behavior (2026-12-11)

- Extended `backend/scripts/postgres_restore_rehearsal.sh` beyond checking that the restored audit triggers exist: it now attempts an UPDATE and a DELETE against the restored probe event and requires both statements to fail.
- The rehearsal then confirms the original audit event remains present. These negative checks run as the migration/test database role, so they exercise the database trigger rather than relying only on runtime-role grants.
- Code commit: `8258e1de9c10b6d36b2f658c1f8ce6a108fc6732`.
- This validates trigger behavior in the isolated restored CI database only. It is not production recovery certification and does not change audit schema, application routes, permissions, production data or ecosystem repositories.
- Validation on final head `effbb59394cc37a22229fae579d019544a0cde78`: Backend CI passed on push run `48884241137` and PR run `48884249108`; backend tests, PostgreSQL migration/restricted-role setup, restore rehearsal and frontend type-check/build all succeeded. Security Audit passed on push run `48884241166` and PR run `48884249021` (Gitleaks, Python and JavaScript dependency audits).


## Vérification comportementale RLS après restauration — append-only et écritures runtime (2026-12-11)

- Le rehearsal PostgreSQL restaure désormais une base temporaire puis vérifie les écritures sous le rôle restreint `nexora_app`, avec contexte transactionnel applicatif.
- Le rôle runtime peut ajouter un module et un événement d'audit dans l'application autorisée.
- Les insertions visant une autre application doivent être rejetées pour les modules comme pour les événements d'audit.
- Les contrôles de lecture sans contexte, avec le bon contexte et avec un autre contexte restent exécutés. Les opérations de vérification sont annulées par `ROLLBACK`, et les bases temporaires sont supprimées par le nettoyage du script.
- Commit de test : `3eecfded6c66202cda4a37fbb93c7c33174bacdc`.
- Validation sur ce HEAD : Backend CI push `48886186445` et PR `48886195578` réussis (tests backend, migration PostgreSQL, rôle runtime restreint, restauration, type-check et build frontend). Security Audit push `48886186333` et PR `48886195595` réussis (Gitleaks, audit des dépendances Python et JavaScript).
- Cette preuve porte sur le scénario CI isolé ; elle ne constitue ni une certification de restauration en production, ni une autorisation de déploiement. Aucun schéma de production, fournisseur OIDC, privilège persistant ou dépôt applicatif n'a été modifié.


## Correction des privilèges après restauration PostgreSQL — 2026-12-11

- Le test de restauration avait échoué après l'ajout de la vérification des privilèges effectifs du rôle runtime : le contrôle des sept tables de gouvernance s'exécutait avant l'octroi des droits de lecture nécessaires dans la base restaurée.
- Correction dans `backend/scripts/postgres_restore_rehearsal.sh` : déplacer les seuls `GRANT USAGE` et `GRANT SELECT` requis avant l'assertion des privilèges ; conserver les droits d'écriture séparés sur `application_modules` et `audit_events`.
- Aucun privilège d'écriture n'est accordé sur `applications`, `identities`, `memberships`, `roles`, `permissions`, `membership_roles` ou `role_permissions`.
- Commit correctif : `27e72cf5de9a14ebeb47db02f445b18edfe0ac27`.
- Validation confirmée sur ce commit : Backend CI push `48890143960` et PR `48890149376` réussis (tests backend et frontend) ; Security Audit push `48890143892` et PR `48890149298` réussis (Gitleaks, audit Python et audit JavaScript).
- La preuve reste limitée au rehearsal PostgreSQL dans les bases temporaires du CI. Elle ne certifie pas une restauration de production et n'autorise aucun déploiement.


## Validation du correctif documentaire — 2026-12-11

- Le commit documentaire `8a38bf9b282b72f715460fa27bc00dcae99281ef` a été validé par les quatre workflows GitHub Actions : Backend CI push `48890669293`, Security Audit push `48890669337`, Backend CI pull request `48890676006` et Security Audit pull request `48890676009`.
- Les quatre workflows sont terminés avec la conclusion `success`. Les contrôles couvrent les tests/backend et vérifications frontend du Backend CI, ainsi que Gitleaks et les audits de dépendances Python/JavaScript du Security Audit.
- Ce résultat valide le commit documentaire concerné uniquement ; il ne constitue ni une certification de restauration en production, ni une approbation de déploiement. La PR reste en brouillon et non fusionnée.


## Validation CI du commit documentaire 10aa0a0 — 2026-12-11

- Le commit `10aa0a057dab2ff583edab720b2b971fbdbd3ce7` a terminé avec succès les quatre workflows GitHub Actions : Backend CI push `48890926100`, Security Audit push `48890926033`, Backend CI pull request `48890931605` et Security Audit pull request `48890931530`.
- Les quatre exécutions sont terminées avec la conclusion `success`. Cette validation porte sur le HEAD exact indiqué et ne constitue ni une certification de restauration en production, ni une approbation de déploiement.
- La PR #1 reste ouverte en brouillon et non fusionnée ; la branche `main` et les dépôts applicatifs restent hors périmètre.

## Documentation consistency follow-up — API role examples (2026-12-11)
- Cross-reviewed the identity-access governance, access-request schema, role-catalogue governance, migration plan, migration test-gap review and read-only Users/Roles API contract.
- The documents consistently leave the production role inventory, application-role eligibility, permission scoping, risk classification, IdP and independent approver policy unresolved. No implementation gate is cleared by the test fixtures or illustrative API payloads.
- Clarified `docs/API_CORE_USERS_ROLES_V1.md`: example role/permission codes are contract examples only, not a production catalogue or proof of deployed grants. The read-only roles endpoint reports existing assignments; it does not enumerate assignable roles or establish application eligibility.
- Documentation only. No runtime code, schema, migration, permission, role, identity, membership, grant, production data, ecosystem application repository or deployment was changed.


## Vérification de gouvernance et CI — 2026-12-12

- HEAD d'implémentation précédemment validé : `eb8122cfaa1765c6763a1630542632bd30923f4c`. Ses quatre workflows CI avaient réussi.
- Le commit documentaire suivant `476f5c2dc3152216388d01e5f82c5f3e713cc864` met à jour ce plan uniquement ; il ne modifie aucun runtime, schéma, migration, endpoint, permission, identité, membership, rôle, grant, secret ou donnée de production.
- Les quatre workflows portant sur le HEAD documentaire exact `476f5c2dc3152216388d01e5f82c5f3e713cc864` sont terminés avec succès :
  - Backend CI push : `48898559935`
  - Security Audit push : `48898559955`
  - Backend CI pull request : `48898567170`
  - Security Audit pull request : `48898567229`
- Tous les jobs ont réussi : tests backend, contrôles frontend (TypeScript/build), répétition PostgreSQL isolée, Gitleaks et audits des dépendances Python/JavaScript.
- La répétition PostgreSQL est une preuve CI isolée ; elle ne constitue pas une certification de reprise après sinistre en production.
- PR #1 reste ouverte, en brouillon et non fusionnée ; son HEAD est `476f5c2dc3152216388d01e5f82c5f3e713cc864`. La base `main` reste au SHA `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Les décisions GOV-01 à GOV-08 restent **NON DÉCIDÉES** dans `docs/GOVERNANCE_DECISION_REGISTER_V0.1.md`. Aucun workflow d'approbation ni migration du catalogue de rôles ne doit être implémenté avant les décisions et preuves requises.
- Aucun dépôt BEAUTIZY, MEDIZY ou ILMIZY n'a été touché ; aucun déploiement n'a eu lieu.
- Prochaine étape autorisée : obtenir et consigner les décisions GOV-01 à GOV-08 auprès des responsables compétents, puis réévaluer les gates GO / NO-GO. En leur absence, conserver le périmètre en lecture seule et ne pas inventer de configuration métier ou d'exploitation.

## Checkpoint courant — 2026-12-12 — commit 9ec272f

- Le commit documentaire courant est `9ec272f49c257b48939e1948ab826260eed24d25`. Il met à jour ce plan uniquement ; aucun runtime, modèle, schéma, migration, endpoint, permission, identité, membership, rôle, grant, secret ou donnée de production n'a été modifié.
- Les quatre workflows portant sur ce HEAD exact sont terminés avec succès :
  - Backend CI push : `48899145219`
  - Security Audit push : `48899145220`
  - Backend CI pull request : `48899150762`
  - Security Audit pull request : `48899150816`
- Les quatre exécutions sont terminées avec la conclusion `success`. Les jobs Backend CI et Security Audit ont tous réussi.
- PR #1 est ouverte, en brouillon et non fusionnée ; son HEAD est `9ec272f49c257b48939e1948ab826260eed24d25`. La base `main` reste au SHA `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- GOV-01 à GOV-08 restent **NON DÉCIDÉES**. Ce checkpoint CI ne lève aucune gate de gouvernance, n'autorise aucune migration ni route d'écriture et ne constitue pas une autorisation de déploiement.
- Aucun dépôt BEAUTIZY, MEDIZY ou ILMIZY n'a été touché ; aucun déploiement n'a eu lieu.


## Checkpoint gouvernance acceptée et alignement des risques — 2026-12-12

- Le responsable initial du projet a accepté les huit principes de conception GOV-01 à GOV-08. Cet accord est consigné dans `docs/GOVERNANCE_DECISION_REGISTER_V0.1.md` au commit `68a80ee1bc637ce31eb09d0739a80eb1675c6ab6`.
- Cette validation porte sur les principes, pas sur les paramètres opérationnels encore à établir : fournisseur OIDC/issuer, inventaire et matrice des rôles par application, mapping de chaque rôle au niveau de risque, personnes habilitées à approuver, seconde personne de confiance, modalités de quorum et durées de conservation.
- Le principe de permissions isolées par application et le standard OIDC sont acceptés ; aucun fournisseur n'est encore configuré et aucune permission/grant n'est créé.
- Le document `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md` a été aligné sur les trois niveaux acceptés : faible, élevé et critique. Les quatre anciennes classes R0–R3 ne constituent plus la matrice proposée. Aucun rôle réel n'est classé faute d'inventaire de production autorisé.
- Le commit d'alignement documentaire `48f9aa8858c5fd2a8c4a6c1731e11c98a3484faa` a terminé avec succès ses quatre workflows : Backend CI push `48900424483`, Security Audit push `48900424457`, Backend CI pull request `48900432628`, Security Audit pull request `48900432617`. Tous les jobs sont terminés avec la conclusion `success`, y compris tests backend, répétition PostgreSQL migration/sauvegarde/restauration, contrôles frontend, Gitleaks et audits des dépendances.
- PR #1 reste ouverte, en brouillon et non fusionnée ; son HEAD vérifié est `48f9aa8858c5fd2a8c4a6c1731e11c98a3484faa`. La base `main` reste au SHA `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- Les validations acceptées ne lèvent pas les gates nécessitant les éléments opérationnels listés ci-dessus. Aucune migration, route d'écriture, attribution de rôle, configuration IdP, donnée de production ou déploiement n'est autorisé par ce checkpoint.
- Aucun dépôt BEAUTIZY, MEDIZY ou ILMIZY n'a été touché.


## Checkpoint CI et matrice des rôles — 2026-12-12 — commit 645edae

- Le commit documentaire `645edaeb73657a9490d7ab98d7430adcb027ea5e` corrige la dernière formulation résiduelle R2/R3 dans `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md`. Les niveaux affichés sont désormais Faible, Élevé et Critique ; aucune référence R2/R3 ne subsiste dans cette matrice.
- Les quatre workflows du HEAD exact `645edaeb73657a9490d7ab98d7430adcb027ea5e` sont terminés avec succès : Backend CI push `48903018504`, Security Audit push `48903018467`, Backend CI pull request `48903023577`, Security Audit pull request `48903023612`. Tous les jobs sont terminés avec la conclusion `success`, sans étape en échec.
- Vérification PR #1 : ouverte, en brouillon, non fusionnée ; HEAD `645edaeb73657a9490d7ab98d7430adcb027ea5e`. La base `main` reste au SHA `994be26dbb5aa0d436cb4b7593b04880f0ea070d`.
- La revue du catalogue confirme qu'aucune matrice réelle d'éligibilité BEAUTIZY/MEDIZY/ILMIZY ne peut être déduite des fixtures de test ou des exemples de contrat. Les endpoints Users/Roles restent en lecture seule ; aucun catalogue assignable de production n'est attesté.
- Prochaine gate : obtenir un inventaire contrôlé et autorisé des rôles et mappings réellement utilisés par chaque application, puis faire valider leur éligibilité, leurs permissions et leur classe de risque. Tant que ces preuves manquent, ne pas créer de table `application_roles`, migration, route d'écriture, grant ou attribution. Les dépôts applicatifs ne sont pas modifiés dans ce lot.
- Aucun IdP n'est configuré, aucune identité ou membership de production n'est modifiée et aucun déploiement n'est effectué.


## Revue du périmètre RBAC existant — 2026-12-12 — commit e4d84ea

- Les migrations du dépôt établissent que le socle RBAC central existe déjà : `roles`, `permissions`, `memberships`, `membership_roles` et `role_permissions` sont créées par `0002_identity_and_authorization.py`. Il serait inexact de présenter le RBAC comme absent.
- Limite vérifiée : `roles` ne porte pas d'identifiant d'application et `role_permissions` ne porte pas de scope applicatif. Une affectation est attachée à une membership d'application, mais le schéma n'exprime pas l'éligibilité du rôle pour cette application. Le mapping permission d'un rôle reste commun lorsqu'il est réutilisé.
- Le document `docs/ROLE_CATALOG_GOVERNANCE_V0.1.md` précise désormais cette distinction : socle RBAC présent, catalogue d'éligibilité par application absent. La table candidate `application_roles` demeure une proposition, pas une migration approuvée.
- Aucun changement runtime, modèle, migration, endpoint, rôle, permission, grant, identité, membership ou donnée persistante n'a été effectué. Aucun dépôt BEAUTIZY, MEDIZY ou ILMIZY n'a été modifié ; aucun déploiement.
- Validation CI du HEAD précédent `c8b11b09d06a9d5770a35d617f290822ef024948` : Backend CI push `48903253416`, Security Audit push `48903253476`, Backend CI pull request `48903259529`, Security Audit pull request `48903259539` — les quatre workflows sont terminés avec succès.
- Nouveau commit documentaire : `e4d84ea3067e56b67655a353f460d7e95dbe4733`. Sa CI doit être entièrement terminée et inspectée avant toute nouvelle modification.
- La PR #1 reste ouverte en brouillon et non fusionnée ; `main` reste au SHA `994be26dbb5aa0d436cb4b7593b04880f0ea070d` au dernier contrôle préalable. Vérifier à nouveau ces invariants après la CI.
- Prochaine gate : inventaire réel, autorisé et sans données métier superflues des rôles/permissions/memberships par application ; ensuite validation de l'éligibilité, du scope des permissions et du risque. Pas de migration ou de route d'écriture avant ces preuves.
