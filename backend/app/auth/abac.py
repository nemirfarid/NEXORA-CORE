"""Fail-closed ABAC policy evaluator for CORE registry authorization.

The evaluator is invoked by the authorization layer for registry read/manage
operations after RBAC. It evaluates only server-loaded authorization facts and
persisted resource scope; callers must never construct trusted attributes from
request payloads. Other permission families remain RBAC-only until their
resource attributes and policies are explicitly designed.
"""
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Final


SUPPORTED_OPERATIONS: Final[frozenset[str]] = frozenset(
    {"registry:read", "registry:manage"}
)


@dataclass(frozen=True, slots=True)
class ABACAttributes:
    """Trusted facts loaded by the server, never copied from client input."""

    application_id: str | None
    resource_application_id: str | None
    identity_active: bool | None
    membership_active: bool | None
    application_enabled: bool | None
    rbac_allowed: bool | None


@dataclass(frozen=True, slots=True)
class ABACDecision:
    allow: bool
    policy_id: str
    reason_code: str
    evaluated_at: datetime
    application_id: str | None
    resource_id: str | None


def evaluate_access(
    *,
    operation: str,
    attributes: ABACAttributes,
    resource_id: str | None = None,
) -> ABACDecision:
    """Evaluate the initial policy set; unknown/missing facts always deny."""
    evaluated_at = datetime.now(timezone.utc)

    def deny(policy_id: str, reason_code: str) -> ABACDecision:
        return ABACDecision(
            allow=False,
            policy_id=policy_id,
            reason_code=reason_code,
            evaluated_at=evaluated_at,
            application_id=attributes.application_id,
            resource_id=resource_id,
        )

    if operation not in SUPPORTED_OPERATIONS:
        return deny("ABAC-008", "unsupported_operation")

    if not attributes.application_id or not attributes.resource_application_id:
        return deny("ABAC-001", "application_scope_missing")

    if attributes.application_id != attributes.resource_application_id:
        return deny("ABAC-001", "application_scope_mismatch")

    if attributes.identity_active is not True or attributes.membership_active is not True:
        return deny("ABAC-002", "subject_inactive_or_unknown")

    if attributes.application_enabled is not True:
        return deny("ABAC-003", "application_disabled_or_unknown")

    if attributes.rbac_allowed is not True:
        return deny("ABAC-008", "rbac_permission_missing")

    return ABACDecision(
        allow=True,
        policy_id="ABAC-001",
        reason_code="all_required_attributes_satisfied",
        evaluated_at=evaluated_at,
        application_id=attributes.application_id,
        resource_id=resource_id,
    )
