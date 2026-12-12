# Frontend integration — CORE context v1

## Implemented

The frontend contract now defines a dedicated `CoreContext` DTO matching `nexora.core.context.v1`. It is separate from the demo-only `KernelSnapshot` and is not cast or merged into it.

`HttpKernelService.getCoreContext()` calls the authenticated read-only endpoint `GET /api/v1/core/context` using the same injected in-memory access-token provider, Bearer header, `credentials: omit` and `cache: no-store` behavior as the other HTTP calls.

The application loads this context independently from the legacy snapshot request and displays:
- whether the external identity is registered and active in CORE;
- the names of applications for which the caller has active memberships;
- the exact context contract version.

The context panel is displayed even if the legacy snapshot request fails. This makes the limited backend context visible without pretending that demo-only dashboard resources are server-backed.

The panel is localized in French, English and Arabic. The local demo adapter has no context implementation and remains unchanged; therefore the panel is not shown in demo mode.

The demo dashboard's health and isolation labels explicitly identify themselves as illustrative. They do not claim that the backend is operational or that runtime isolation has been verified by the frontend.

## Deliberate boundaries

- This does not implement OIDC browser authorization-code + PKCE or configure an identity provider.
- It does not provision identities, memberships, roles or permissions.
- A membership in the context is informational; each protected application API still enforces its own permission checks.
- The dashboard, users, roles, integrations, alerts and settings still depend on the separate demo-oriented `KernelSnapshot`; no server snapshot is claimed.
- API mode remains opt-in and is not production-ready until identity bootstrap, backend coverage and full frontend migration are completed.

## Validation

TypeScript/Vite CI is running for the commit that introduced this integration. Do not treat the frontend change as validated until that run completes successfully.


## CORE registry read v1

The backend exposes authenticated `GET /api/v1/core/registry` as a minimal read-only registry DTO. It returns only applications for which the caller has an active membership and the `registry:read` permission. Each returned application includes only its UUID, slug, name, module count, and module identifiers/keys/display names/enabled flags/creation timestamps. Module `config_json` is intentionally excluded.

For PostgreSQL, the endpoint sets the transaction-local application scope before each module query, preserving the existing RLS boundary. Applications without registry-read permission are omitted rather than exposed as empty or partially visible records. An inactive or unprovisioned identity receives an empty registry response.

The frontend HTTP adapter now calls this endpoint and renders the server registry separately from the legacy demo snapshot in API mode. It does not coerce this DTO into the demo `RegisteredApplication` or `RegisteredModule` types. The remaining legacy sections remain unavailable in API mode until their own server contracts exist.


## API-mode demo-data isolation — 2026-12-11

The frontend now gates every section that has not yet received a server-backed contract. In API mode, only Applications and Modules render the authenticated CORE registry DTO. Dashboard, Integrations, Users, Roles, Audit and Settings show the localized snapshot-unavailable state regardless of whether the legacy snapshot endpoint happens to return a payload. This prevents a demo-shaped response from being mistaken for authoritative server data. Demo mode continues to use the local mock snapshot and its existing sections.

Implementation commit: `afd750649d28ef62f3239456e7c421e838262829`. CI validation pending.


## CORE audit read API — frontend integration

The Audit navigation screen now has a distinct API-mode implementation backed only by `GET /api/v1/core/audit-events`. It offers an explicit selector populated from the authenticated CORE registry; it does not assume that any application is authorized and does not automatically query a guessed slug.

Selecting an application requests at most 50 events for that exact slug. The screen displays the server DTO fields (timestamp, action, resource, outcome, actor subject and request ID), supports CSV export of the returned page, and handles loading, empty, network, authentication and permission-denied states. A 403 is surfaced as a missing `audit:read` grant; the UI does not attempt to create or infer permissions.

API mode no longer renders the local demo audit events. The existing `AuditSection` and its mock dataset remain unchanged for local demo mode. The API contract is typed separately and no audit DTO is cast into the demo `AuditEvent` type. Labels and states are localized in French, English and Arabic.

The API route is read-only and application-scoped; the frontend does not provide audit mutation or cross-application aggregation.
