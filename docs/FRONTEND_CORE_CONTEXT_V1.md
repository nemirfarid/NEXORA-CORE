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
