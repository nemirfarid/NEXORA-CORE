# NEXORA CORE — Modèle ABAC v0.1 (proposition de politique)

Status: initial ABAC policy is integrated for the CORE module registry read/manage permissions. It supplements, and never replaces, OIDC authentication, active identity/membership checks, application-scoped RBAC, repository scoping or PostgreSQL RLS. Other permission families remain on their existing RBAC path.

## 1. Purpose and boundary

Attribute-Based Access Control (ABAC) adds contextual constraints to an already-authorized operation. It must never replace authentication, application membership, application enablement, application-scoped RBAC, or PostgreSQL row-level security.

The registry decision pipeline is cumulative:
1. Verify the OIDC access token and construct the server-side Principal.
2. Resolve the application from its route slug on the server.
3. Load identity, membership and application state from CORE database records.
4. Require the existing application-scoped RBAC permission.
5. Evaluate ABAC-001 through ABAC-003; any missing, invalid or unknown attribute denies access.
6. Apply repository scope and database RLS independently. Individual module lookups and mutations include the resolved application ID in their database predicates.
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

OIDC claims identify the caller, but they do not grant application roles or membership by themselves.

## 3. Initial policy set

The first ABAC release is deliberately small and deny by default.

- ABAC-001 — Application boundary: resource.application_id must equal the server-resolved application ID. A mismatch denies.
- ABAC-002 — Active subject: identity and membership must both be active at decision time. A missing row denies.
- ABAC-003 — Enabled application: disabled or missing application denies.
- ABAC-004 — Resource state: mutation is denied when the persisted resource state is not in the explicitly allowed state set for that operation.
- ABAC-005 — Ownership: any future owner-only operation compares the verified subject to the persisted owner subject; request-body owner fields are ignored.
- ABAC-006 — Sensitive classification: access to a future restricted resource requires an explicit classification permission and an allowed classification; missing classification denies.
- ABAC-007 — Approval: a future high-impact operation requires a workflow record bound to application, actor, action, resource and a non-reusable approval identifier. Approval must be performed by an authorized approver distinct from the requester. No approval endpoint is exposed today.
- ABAC-008 — Unknown attributes: null, malformed, stale, unrecognized or unavailable attributes deny; no permissive fallback.

ABAC-004 through ABAC-007 remain future policy requirements and are not wired to hypothetical fields.

## 4. Decision contract

The evaluator in `backend/app/auth/abac.py` returns a typed decision containing:
- allow: boolean;
- policy_id: stable identifier;
- reason_code: non-sensitive machine-readable code;
- evaluated_at: server-generated UTC timestamp;
- application_id: server-resolved internal scope;
- resource_id: nullable identifier from the persisted resource.

It does not return raw token claims, secrets, full resource payloads or arbitrary attribute values. The API must not reveal whether a cross-application resource exists: use the established non-disclosing not-found/denial behavior.

## 5. Required test matrix and current coverage

| Scenario | Expected result | Current coverage |
| --- | --- | --- |
| Valid permission + active membership + matching app scope | Allow | Evaluator + registry HTTP CRUD |
| Valid permission but inactive membership | Deny | Evaluator + revocation HTTP test |
| Valid permission but disabled application | Deny | Evaluator + RBAC tests |
| Resource belongs to another application | Deny without disclosing existence | Registry HTTP cross-app tests + scoped repository predicates |
| Client forges application ID or owner subject | Ignore forged value | HTTP rejects unknown create fields |
| Required attribute is absent or malformed | Deny | Evaluator unit tests |
| Resource state is not allowed for requested mutation | Deny | Future policy; no such attribute/model yet |
| Sensitive classification without explicit permission | Deny | Future policy; no such attribute/model yet |
| High-impact action without approval | Deny | Future policy; no approval workflow |
| Requester attempts to approve own action | Deny | Future policy; no approval workflow |
| Approval refers to another app/action/resource | Deny | Future policy; no approval workflow |
| Approval identifier is replayed or expired | Deny | Future policy; no approval workflow |
| Role or membership is revoked between requests | Next request denies | Existing immediate-revocation tests |
| Unknown policy or unsupported operation | Deny | Evaluator unit tests |

PostgreSQL RLS and restricted-role checks remain part of CI. Approval/replay concurrency tests are required before any approval semantics are implemented.

## 6. Implementation sequence and release gates

1. Agree the resource types and their persisted attributes; do not invent generic claims.
2. [x] Implement a pure evaluator prototype with typed inputs, explicit policy IDs and fail-closed behavior (`backend/app/auth/abac.py`).
3. [x] Load trusted identity, membership and application attributes from CORE database records in the authorization layer.
4. [x] Integrate evaluation after RBAC for the two CORE registry operations (`registry:read`, `registry:manage`), before repository access/mutation. Other permission families remain RBAC-only.
5. [x] Exercise the integrated path through registry HTTP tests and PostgreSQL/RLS CI.
6. Add policy decision observability without exposing sensitive attributes; preserve append-only audit governance.
7. Implement resource-state, ownership, classification and approval policies only when their real persisted models and workflows exist.
8. Complete independent review before enabling any high-impact operation.

## 7. Current implementation status

Implemented: OIDC RS256 token verification, server-side identity/membership lookup, application-scoped deny-by-default RBAC, ABAC enforcement for CORE registry read/manage permissions using server-loaded facts, server-derived application scope, module-level application-scoped repository predicates, PostgreSQL RLS for the CORE registry/audit tables, and immediate membership-revocation tests. CI validates backend tests, PostgreSQL migrations/restricted role, frontend type-check/build and dependency/secret audits.

Not implemented: ABAC for other permission families, resource attributes for ecosystem business data, resource-state/ownership/classification policies, approval workflow, device/network posture, token/session revocation semantics and export isolation. Registry ABAC is not a claim that these future policies are active or that the system is production-ready.
