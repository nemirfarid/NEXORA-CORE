# NEXORA CORE — Adaptateur frontend v0.5

## Modes

- `VITE_NEXORA_BACKEND_MODE=demo` is the default. It preserves the existing local mock service and browser-only demonstration data.
- `VITE_NEXORA_BACKEND_MODE=api` selects the typed HTTP adapter.
- `VITE_NEXORA_API_BASE_URL` supplies the backend origin. Production requires HTTPS; URL credentials are rejected.

## Authentication boundary

- The HTTP adapter requests an access token from an injected asynchronous provider.
- The provider is configured through `configureAccessTokenProvider` in `src/services/accessTokenProvider.ts`.
- No token is persisted in localStorage or sessionStorage by this adapter.
- Requests use the Authorization Bearer header, `credentials: omit` and `cache: no-store`.
- The token provider returns null by default. Until an OIDC browser flow is selected and connected, API mode fails closed with an authentication-required state.

## Error handling

The UI distinguishes missing authentication, expired sessions, denied permissions, unavailable services, network failures, server errors and unimplemented endpoints. Connection failures are shown in the active FR/AR/EN language with a retry action.

## Server-owned operations

- The browser cannot append audit events; the HTTP adapter rejects that operation because audit events are server-generated.
- Demo-user creation and demo reset remain local-only; they do not create or delete real accounts or server data.
- The HTTP methods for application, module, integration, alert and settings operations are typed against the planned API paths.

## Explicit limitation

The backend currently exposes health and verified identity endpoints plus tested repository services. It does not yet expose the complete snapshot or all CRUD routes referenced by the frontend adapter. Therefore API mode is opt-in and is not a production-ready connected experience. The demo remains the default and is not silently migrated to the backend.

## Verification

GitHub Actions runs dependency installation, TypeScript `tsc --noEmit` and `vite build` for the frontend. A lockfile is still required before claiming fully reproducible frontend dependency resolution.
