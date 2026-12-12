# NEXORA CORE — HTTP registry API v0.3

This document describes the first authenticated HTTP surface for CORE-owned application-module metadata.

## Base path

`/api/v1/applications/{application_slug}/modules`

Every route requires an OIDC Bearer access token. The API resolves the application ID from the slug on the server and then evaluates the caller's membership and permission for that application. No route accepts a client-supplied application ID.

## Routes

| Method | Path | Permission | Result |
|---|---|---|---|
| GET | `/{base}` | `registry:read` | List module metadata |
| GET | `/{base}/{module_id}` | `registry:read` | Read one scoped module |
| POST | `/{base}` | `registry:manage` | Create module metadata |
| PATCH | `/{base}/{module_id}` | `registry:manage` | Update module metadata |
| DELETE | `/{base}/{module_id}` | `registry:manage` | Delete module metadata |

Here, `{base}` means the complete base path above, including the selected application slug.

## Input constraints

- Module keys: 2–100 characters, lowercase letters, digits, dots, underscores and hyphens; first character must be a lowercase letter.
- Display names: 1–160 characters.
- Unknown JSON fields are rejected.
- PATCH requires at least one field; null values are rejected.
- `config_json` is limited to 16 KiB and six nested levels.
- Credential-like keys (secret, password, credential, token, API key, private key, authorization and cookie variants) are rejected recursively. Credentials must never be stored in registry metadata.
- Duplicate module keys within one application return HTTP 409.
- Successful writes and their server-generated audit events commit in one database transaction.

## Isolation and response behavior

- Missing Bearer credentials return 401.
- A valid identity without application permission returns 403.
- An unknown module or a module ID outside the authorized application's scope returns 404.
- Invalid payloads return 422.
- Registry responses contain CORE module metadata only; they do not read or proxy BEAUTIZY, MEDIZY or ILMIZY business data.
- PostgreSQL RLS remains an additional database boundary for the registry and audit tables.

## Deliberate limitations

The routes are not production-usable until an OIDC provider, browser authorization-code + PKCE flow, identity provisioning, memberships and permissions are configured and tested. No provider or administrator bootstrap has been selected.

The current frontend `KernelSnapshot` is a demo-oriented aggregate containing users, roles, alerts, integrations and settings. The current backend schema does not yet own all of those resources. Therefore `/api/v1/core/snapshot` is intentionally not fabricated or exposed; a versioned server-backed snapshot DTO and frontend adapter migration are required first.

## Validation status

HTTP integration tests cover CRUD, authentication, app-scope/IDOR denial, duplicate conflicts, malformed payloads, payload-size limits, credential-like config keys, empty/null PATCH bodies, immediate membership revocation and the absence of self-service role/membership administration routes. GitHub Actions run #48828722688 passed 53 backend tests, PostgreSQL migrations and restricted-role RLS setup; frontend type-check and Vite build also passed. A subsequent test-environment update to `httpx2` passed 53 tests in run #48828782491. This is evidence for the tested engineering scope, not production certification.
