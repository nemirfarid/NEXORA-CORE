# NEXORA CORE — Modèle ABAC v0.1 (proposition de politique)

Status: design baseline plus an isolated, unintegrated evaluator prototype. ABAC is NOT yet enforced by HTTP routes. The existing deny-by-default application-scoped RBAC remains the active authorization mechanism.

## 1. Purpose and boundary

Attribute-Based Access Control (ABAC) may add contextual constraints to an already-authorized operation. It must never replace authentication, application membership, application enablement, application-scoped RBAC, or PostgreSQL row-level security.

The decision pipeline is cumulative:
1. Verify the OIDC access token and construct the server-side Principal.
2. Resolve the application from its route slug on the server.
3. Require an active identity, active membership and enabled application.
4. Require the existing application-scoped RBAC permission.
5. Evaluate every applicable ABAC constraint; any missing, invalid or unknown attribute denies access.
6. Apply repository scope and database RLS independently.
7. Record successful high-impact mutations through the governed audit path.

No browser-supplied role, permission, tenant/application ID, approval state or trusted attribute may influence the decision.

## 2. Attribute provenance

| Attribute | Trusted source | Rule |
| --- | --- | --- |
| issuer + subject | Verified OIDC token | Exact pair; never email-only matching |
| identity active | CORE identity record | Server-side lookup |
| application enabled | CORE application record | Server-side lookup |
| membership active | CORE membership record | Server-side lookup |
| roles and permissions | CORE authorization records | Server-side lookup; deny when absent |
| application scope | Server route-slug resolution | Never accept a client-supplied internal application ID |
| resource owner / classification | Persisted resource record | Never trust request-body claims |
| approval state | Future approval record | Server-generated and bound to the exact action/resource |
| request time | Server clock | UTC; never trust client timestamp |
| network/device posture | Not currently implemented | Must not be treated as present or trusted |

OIDC claims may identify the caller, but they do not grant application roles or membership by themselves.

## 3. Initial policy set

The first ABAC release should be deliberately small and deny by default.

- ABAC-001 — Application boundary: resource.application_id must equal the server-resolved application ID. A mismatch denies.
- ABAC-002 — Active subject: identity and membership must both be active at decision time. A missing row denies.
- ABAC-003 — Enabled application: disabled or missing application denies.
- ABAC-004 — Resource state: mutation is denied when the persisted resource state is not in the explicitly allowed state set for that operation.
- ABAC-005 — Ownership: any future owner-only operation compares the verified subject to the persisted owner subject; request-body owner fields are ignored.
- ABAC-006 — Sensitive classification: access to a future restricted resource requires an explicit classification permission and an allowed classification; missing classification denies.
- ABAC-007 — Approval: a future high-impact operation requires a workflow record bound to application, actor, action, resource and a non-reusable approval identifier. Approval must be performed by an authorized approver distinct from the requester. No approval endpoint is exposed today.
- ABAC-008 — Unknown attributes: null, malformed, stale, unrecognized or unavailable attributes deny; no permissive fallback.

ABAC-004 through ABAC-007 are policy requirements for future resource types and must not be wired to hypothetical fields before the corresponding data model exists.

## 4. Decision contract

The isolated prototype in `backend/app/auth/abac.py` returns a typed decision containing:
- allow: boolean;
- policy_id: stable identifier;
- reason_code: non-sensitive machine-readable code;
- evaluated_at: server-generated UTC timestamp;
- application_id: server-resolved internal scope;
- resource_id: nullable identifier from the persisted resource.

It must not return raw token claims, secrets, full resource payloads or arbitrary attribute values. The API must not reveal whether a cross-application resource exists: use the established non-disclosing not-found/denial behavior.

## 5. Required test matrix before activation

| Scenario | Expected result |
| --- | --- |
| Valid permission + active membership + matching app scope | Allow, subject to resource policy |
| Valid permission but inactive membership | Deny |
| Valid permission but disabled application | Deny |
| Resource belongs to another application | Deny without disclosing existence |
| Client forges application ID or owner subject | Ignore forged value; resolve from server/persisted data |
| Required attribute is absent or malformed | Deny |
| Resource state is not allowed for requested mutation | Deny |
| Sensitive classification without explicit permission | Deny |
| High-impact action without approval | Deny |
| Requester attempts to approve own action | Deny |
| Approval refers to another app/action/resource | Deny |
| Approval identifier is replayed or expired | Deny |
| Role or membership is revoked between requests | Next request denies |
| Unknown policy or unsupported operation | Deny |

Tests must include positive and negative cases and run against SQLite unit fixtures plus PostgreSQL integration/RLS using the restricted non-owner role. Add HTTP-level tests for every exposed route. Concurrency/replay tests are mandatory for approval semantics.

## 6. Implementation sequence and release gates

1. Agree the resource types and their persisted attributes; do not invent generic claims.
2. [x] Implement a pure evaluator prototype with typed inputs, explicit policy IDs and fail-closed behavior (`backend/app/auth/abac.py`).
3. Add server-side attribute loaders; do not let route handlers construct trusted attributes from request bodies. This is still pending.
4. Integrate evaluation after RBAC and before repository mutation. This is still pending.
5. Add policy decision tests, HTTP tests, PostgreSQL RLS tests and revocation tests.
6. Add append-only governance events for approval lifecycle and high-impact actions.
7. Complete independent review before enabling any high-impact operation.

Until all gates pass, the evaluator must not be used to grant access and no high-impact administrative route may be enabled.

## 7. Current implementation status

Implemented today: OIDC RS256 token verification, server-side identity/membership lookup, application-scoped deny-by-default RBAC, server-derived application scope, PostgreSQL RLS for the CORE registry/audit tables, and immediate membership-revocation tests.

Implemented but not integrated: pure ABAC evaluator prototype and SQLite unit tests for matching scope, inactive/unknown attributes, disabled applications, missing RBAC permission and unsupported operations. Not implemented: trusted server-side attribute loaders, HTTP/RBAC integration, PostgreSQL ABAC tests, resource attributes for ecosystem business data, approval workflow, device/network posture, token/session revocation semantics and export isolation. The prototype is not used to grant access; this document is not evidence that ABAC is active.
