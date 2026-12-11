# NEXORA CORE — authenticated context API v1

## Endpoint

`GET /api/v1/core/context`

Requires a valid OIDC Bearer access token. The endpoint is read-only and returns the authenticated external principal, whether that issuer/subject pair is registered in CORE, and the caller's active memberships in enabled applications.

## Response contract

```json
{
  "contract_version": "nexora.core.context.v1",
  "principal": {
    "issuer": "https://identity.example",
    "subject": "opaque-provider-subject"
  },
  "identity": {
    "registered": true,
    "active": true
  },
  "applications": [
    {
      "slug": "beautizy",
      "name": "BEAUTIZY",
      "membership_active": true,
      "module_count": 3
    }
  ]
}
```

The example is illustrative only; the API returns database-backed values for the authenticated caller. The sample module count is shown for a caller who has `registry:read` in that application.

## Security and lifecycle

- The caller's identity is matched by the exact OIDC issuer and subject pair.
- This endpoint never creates identities or memberships and never assigns roles or permissions.
- Unknown identities receive `registered=false` and an empty applications array.
- Inactive identities receive no memberships.
- Only active memberships to enabled applications are returned.
- `module_count` is an integer only when the caller has the app-scoped `registry:read` permission; otherwise it is `null`. Counts include registry metadata only, never application business data.
- No role grants, audit records, settings, integration secrets or application business records are returned.
- Each application operation must still perform its own permission check; presence in this context is not a substitute for RBAC.
- The endpoint does not claim that OIDC PKCE, provider provisioning or production identity lifecycle is complete.

## Frontend migration boundary

This DTO is intentionally separate from the demo-only `KernelSnapshot`. It must not be cast to `KernelSnapshot`. The local demo adapter remains the default and unchanged. A later frontend change may consume this context independently while the registry routes continue to require their own app-scoped permissions.
