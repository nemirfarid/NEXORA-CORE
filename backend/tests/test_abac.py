import pytest

from app.auth.abac import ABACAttributes, evaluate_access


def valid_attributes(**overrides):
    values = {
        "application_id": "app-beautizy",
        "resource_application_id": "app-beautizy",
        "identity_active": True,
        "membership_active": True,
        "application_enabled": True,
        "rbac_allowed": True,
    }
    values.update(overrides)
    return ABACAttributes(**values)


def test_abac_allows_only_when_scope_and_all_trusted_facts_match():
    decision = evaluate_access(
        operation="registry:read",
        attributes=valid_attributes(),
        resource_id="module-123",
    )

    assert decision.allow is True
    assert decision.policy_id == "ABAC-001"
    assert decision.reason_code == "all_required_attributes_satisfied"
    assert decision.application_id == "app-beautizy"
    assert decision.resource_id == "module-123"
    assert decision.evaluated_at.tzinfo is not None


@pytest.mark.parametrize(
    ("overrides", "policy_id", "reason"),
    [
        ({"application_id": None}, "ABAC-001", "application_scope_missing"),
        ({"resource_application_id": None}, "ABAC-001", "application_scope_missing"),
        ({"resource_application_id": "app-medizy"}, "ABAC-001", "application_scope_mismatch"),
        ({"identity_active": False}, "ABAC-002", "subject_inactive_or_unknown"),
        ({"identity_active": None}, "ABAC-002", "subject_inactive_or_unknown"),
        ({"membership_active": False}, "ABAC-002", "subject_inactive_or_unknown"),
        ({"membership_active": None}, "ABAC-002", "subject_inactive_or_unknown"),
        ({"application_enabled": False}, "ABAC-003", "application_disabled_or_unknown"),
        ({"application_enabled": None}, "ABAC-003", "application_disabled_or_unknown"),
        ({"rbac_allowed": False}, "ABAC-008", "rbac_permission_missing"),
        ({"rbac_allowed": None}, "ABAC-008", "rbac_permission_missing"),
    ],
)
def test_abac_denies_mismatched_or_missing_attributes(overrides, policy_id, reason):
    decision = evaluate_access(
        operation="registry:read",
        attributes=valid_attributes(**overrides),
    )

    assert decision.allow is False
    assert decision.policy_id == policy_id
    assert decision.reason_code == reason


def test_abac_denies_unknown_operation():
    decision = evaluate_access(
        operation="users:promote",
        attributes=valid_attributes(),
    )

    assert decision.allow is False
    assert decision.policy_id == "ABAC-008"
    assert decision.reason_code == "unsupported_operation"


def test_abac_does_not_disclose_resource_payload_or_attributes():
    decision = evaluate_access(
        operation="registry:read",
        attributes=valid_attributes(resource_application_id="app-medizy"),
        resource_id="secret-resource-id",
    )

    assert decision.allow is False
    assert not hasattr(decision, "token")
    assert not hasattr(decision, "resource")
    assert not hasattr(decision, "attributes")
