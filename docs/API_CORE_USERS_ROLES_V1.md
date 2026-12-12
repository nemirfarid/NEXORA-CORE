# NEXORA CORE — users and roles read API v1

## Scope

The two routes below are read-only control-plane APIs. Each requires a valid OIDC Bearer access token and a permission grant scoped to the requested enabled application.

- `GET /api/v1/core/users?application_slug={slug}` requires `users:read`.
- `GET /api/v1/core/roles?application_slug={slug}` requires `roles:read`.

The slug is validated using the same lowercase application-slug constraint as the CORE audit API. Missing permission returns HTTP 403; an enabled application that does not exist returns HTTP 404 after permission evaluation.

## Users response

```json
{
  "contract_version": "nexora.core.users.v1",
  "application_slug": "beautizy",
  "users": [
    {
      "identity_id": "database-identity-id",
      "subject": "opaque-oidc-subject",
      "identity_active": true,
      "membership_id": "database-membership-id",
      "membership_active": true,
      "role_codes": ["registry_reader"]
    }
  ]
}
```

The response contains only identities with a membership in the requested application. It does not expose issuer URLs, email addresses, names, credentials, tokens, or application business data. Identity and membership active flags are shown separately. The subject is an opaque external identity identifier, not a display name.

## Roles response

```json
{
  "contract_version": "nexora.core.roles.v1",
  "application_slug": "beautizy",
  "roles": [
    {
      "id": "database-role-id",
      "code": "registry_reader",
      "description": null,
      "is_system": false,
      "permissions": ["registry:read", "users:read"]
    }
  ]
}
```

Only roles currently assigned to active memberships of active identities in the requested application are returned. Permission codes are read from the persisted role-permission mappings. The route does not create roles, modify mappings, or assign permissions.

## Provisioning and authorization boundary

- These endpoints do not provision identities or memberships.
- They do not create, revoke, or modify role assignments.
- They do not infer a grant from registry visibility or another permission.
- `users:read` and `roles:read` must exist in the permission catalogue and be explicitly granted through persisted RBAC mappings. The test fixture grants them only to exercise the read paths; this does not create a production grant.
- No user/role administration write endpoint is exposed by this change.
- The frontend requires an explicit application selection from the authenticated registry and displays server responses only. The demo directory and illustrative permission matrix remain restricted to demo mode.
- The API does not claim that an external identity provider, production provisioning workflow, or administrative approval process is configured.

## Example-data and catalogue boundary

The JSON examples above are illustrative contract examples only. In particular, values such as `registry_reader`, `registry:read` and `users:read` are not a production role catalogue, an approved application-role eligibility matrix, or evidence that these grants exist in any deployed environment. Test fixtures may create such values solely to exercise the read-only API.

The roles endpoint reports persisted roles and permission mappings that are currently assigned to active memberships of active identities in the selected application. It does not enumerate all assignable roles, establish that a role is eligible for that application, classify role risk, or authorize a new assignment. Those decisions remain blocked on the governed inventory and explicit application-role policy described in `ROLE_CATALOG_GOVERNANCE_V0.1.md`.
