from fastapi.testclient import TestClient
from sqlalchemy import select
import pytest

from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.config import Settings
from app.db.base import Base
from app.db.models import (
    Application,
    ApplicationModule,
    AuditEvent,
    Identity,
    Membership,
    MembershipRole,
    Permission,
    Role,
    RolePermission,
)
from app.db.session import get_db_session
from app.main import create_app

PRINCIPAL = AuthenticatedPrincipal("https://issuer.example", "http-api-user")


def build_client(tmp_path):
    database = tmp_path / "http-registry.sqlite"
    settings = Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}")
    application = create_app(settings)
    Base.metadata.create_all(application.state.engine)
    factory = application.state.session_factory

    with factory() as session:
        identity = Identity(issuer=PRINCIPAL.issuer, subject=PRINCIPAL.subject)
        beautizy = Application(slug="beautizy", name="BEAUTIZY")
        medizy = Application(slug="medizy", name="MEDIZY")
        manager = Role(code="registry_manager")
        reader = Role(code="registry_reader")
        manage = Permission(code="registry:manage")
        read = Permission(code="registry:read")
        audit_read = Permission(code="audit:read")
        users_read = Permission(code="users:read")
        roles_read = Permission(code="roles:read")
        session.add_all([identity, beautizy, medizy, manager, reader, manage, read, audit_read, users_read, roles_read])
        session.flush()
        membership = Membership(identity_id=identity.id, application_id=beautizy.id)
        session.add(membership)
        session.flush()
        session.add_all([
            MembershipRole(membership_id=membership.id, role_id=manager.id),
            MembershipRole(membership_id=membership.id, role_id=reader.id),
            RolePermission(role_id=manager.id, permission_id=manage.id),
            RolePermission(role_id=reader.id, permission_id=read.id),
            RolePermission(role_id=reader.id, permission_id=audit_read.id),
            RolePermission(role_id=reader.id, permission_id=users_read.id),
            RolePermission(role_id=reader.id, permission_id=roles_read.id),
        ])
        session.commit()

    def override_principal():
        return PRINCIPAL

    def override_session():
        with factory() as session:
            yield session

    application.dependency_overrides[get_current_principal] = override_principal
    application.dependency_overrides[get_db_session] = override_session
    return TestClient(application), application


def test_registry_http_crud_is_authenticated_scoped_and_audited(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        created = client.post(base, json={
            "module_key": "appointments",
            "display_name": "Appointments",
            "config_json": {"visible": True},
        })
        assert created.status_code == 201
        module = created.json()
        assert module["module_key"] == "appointments"
        module_id = module["id"]

        listed = client.get(base)
        assert listed.status_code == 200
        assert [item["id"] for item in listed.json()] == [module_id]

        fetched = client.get(f"{base}/{module_id}")
        assert fetched.status_code == 200
        assert fetched.json()["config_json"] == {"visible": True}

        updated = client.patch(f"{base}/{module_id}", json={
            "display_name": "Appointment Center",
            "is_enabled": False,
        })
        assert updated.status_code == 200
        assert updated.json()["display_name"] == "Appointment Center"
        assert updated.json()["is_enabled"] is False

        duplicate = client.post(base, json={
            "module_key": "appointments",
            "display_name": "Duplicate",
        })
        assert duplicate.status_code == 409

        # A valid module ID cannot be used through another application's URL.
        assert client.get(f"/api/v1/applications/medizy/modules/{module_id}").status_code == 403
        assert client.patch(
            f"/api/v1/applications/medizy/modules/{module_id}",
            json={"display_name": "Forged"},
        ).status_code == 403
        assert client.delete(f"/api/v1/applications/medizy/modules/{module_id}").status_code == 403

        deleted = client.delete(f"{base}/{module_id}")
        assert deleted.status_code == 204
        assert client.get(f"{base}/{module_id}").status_code == 404

        with application.state.session_factory() as session:
            actions = list(session.scalars(select(AuditEvent.action)).all())
            assert actions.count("module.created") == 1
            assert actions.count("module.updated") == 1
            assert actions.count("module.deleted") == 1
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_http_requires_authentication(tmp_path):
    client, application = build_client(tmp_path)
    try:
        application.dependency_overrides.pop(get_current_principal)
        response = client.get("/api/v1/applications/beautizy/modules")
        assert response.status_code == 401
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_http_rejects_invalid_module_payload(tmp_path):
    client, application = build_client(tmp_path)
    try:
        response = client.post("/api/v1/applications/beautizy/modules", json={
            "module_key": "Invalid Key",
            "display_name": "Invalid",
        })
        assert response.status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()



def test_registry_http_rejects_unknown_create_fields_and_oversized_config(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        unknown = client.post(base, json={
            "module_key": "unknown-field",
            "display_name": "Unknown",
            "application_id": "forged-id",
        })
        assert unknown.status_code == 422

        oversized = client.post(base, json={
            "module_key": "large-config",
            "display_name": "Large",
            "config_json": {"blob": "x" * 17_000},
        })
        assert oversized.status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_http_rejects_empty_or_null_patch(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        created = client.post(base, json={
            "module_key": "patch-target",
            "display_name": "Patch target",
        })
        assert created.status_code == 201
        module_id = created.json()["id"]

        assert client.patch(f"{base}/{module_id}", json={}).status_code == 422
        assert client.patch(
            f"{base}/{module_id}", json={"display_name": None}
        ).status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()



@pytest.mark.parametrize("unsafe_key", ["api_token", "privateKey", "private_key", "clientSecret", "passwd", "pwd"])
def test_registry_http_rejects_credential_like_config_keys(tmp_path, unsafe_key):
    client, application = build_client(tmp_path)
    try:
        response = client.post("/api/v1/applications/beautizy/modules", json={
            "module_key": "unsafe-config",
            "display_name": "Unsafe",
            "config_json": {"nested": {unsafe_key: "must-not-be-stored"}},
        })
        assert response.status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_http_denies_requests_immediately_after_membership_revocation(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        assert client.get(base).status_code == 200

        with application.state.session_factory() as session:
            membership = session.scalar(select(Membership))
            assert membership is not None
            membership.is_active = False
            session.commit()

        denied = client.get(base)
        assert denied.status_code == 403
        assert denied.json()["detail"] == "Permission denied"

        # Denied requests must not bypass application-scoped audit RLS.
        with application.state.session_factory() as session:
            assert session.scalar(select(AuditEvent.id)) is None
    finally:
        client.close()
        application.state.engine.dispose()



def test_role_and_membership_administration_endpoints_are_not_exposed(tmp_path):
    client, application = build_client(tmp_path)
    try:
        # There is deliberately no self-service route for granting roles,
        # changing memberships or editing role-permission mappings.
        forbidden_admin_paths = (
            "/api/v1/roles",
            "/api/v1/memberships",
            "/api/v1/applications/beautizy/memberships",
            "/api/v1/applications/beautizy/role-permissions",
        )
        for path in forbidden_admin_paths:
            response = client.post(path, json={"role": "admin", "identity_id": PRINCIPAL.subject})
            assert response.status_code == 404, path
    finally:
        client.close()
        application.state.engine.dispose()

@pytest.mark.parametrize("suspended_record", ["identity", "application"])
def test_registry_http_denies_when_identity_or_application_is_suspended(tmp_path, suspended_record):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        assert client.get(base).status_code == 200

        with application.state.session_factory() as session:
            if suspended_record == "identity":
                record = session.scalar(select(Identity))
                assert record is not None
                record.is_active = False
            else:
                record = session.scalar(
                    select(Application).where(Application.slug == "beautizy")
                )
                assert record is not None
                record.is_enabled = False
            session.commit()

        denied = client.get(base)
        assert denied.status_code == 403
        assert denied.json()["detail"] == "Permission denied"
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_registry_read_returns_only_authorized_metadata_and_omits_config(tmp_path):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            identity = session.scalar(select(Identity))
            beautizy = session.scalar(select(Application).where(Application.slug == "beautizy"))
            medizy = session.scalar(select(Application).where(Application.slug == "medizy"))
            assert identity is not None and beautizy is not None and medizy is not None
            # An active membership without registry:read must not disclose that app.
            session.add(Membership(identity_id=identity.id, application_id=medizy.id))
            session.add_all([
                ApplicationModule(
                    application_id=beautizy.id,
                    module_key="appointments",
                    display_name="Appointments",
                    config_json={"internal_flag": True},
                ),
                ApplicationModule(
                    application_id=medizy.id,
                    module_key="private-module",
                    display_name="Private module",
                    config_json={"private": True},
                ),
            ])
            session.commit()

        response = client.get("/api/v1/core/registry")
        assert response.status_code == 200
        payload = response.json()
        assert payload["contract_version"] == "nexora.core.registry.v1"
        assert [item["slug"] for item in payload["applications"]] == ["beautizy"]
        assert payload["applications"][0]["module_count"] == 1
        module = payload["applications"][0]["modules"][0]
        assert module["module_key"] == "appointments"
        assert module["display_name"] == "Appointments"
        assert "config_json" not in module
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_registry_read_returns_empty_for_unregistered_or_inactive_identity(tmp_path):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            identity = session.scalar(select(Identity))
            assert identity is not None
            identity.is_active = False
            session.commit()

        response = client.get("/api/v1/core/registry")
        assert response.status_code == 200
        assert response.json() == {
            "contract_version": "nexora.core.registry.v1",
            "applications": [],
        }
    finally:
        client.close()
        application.state.engine.dispose()



def test_core_audit_read_is_permission_and_application_scoped(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        created = client.post(base, json={
            "module_key": "audit-target",
            "display_name": "Audit target",
        })
        assert created.status_code == 201

        with application.state.session_factory() as session:
            medizy = session.scalar(select(Application).where(Application.slug == "medizy"))
            assert medizy is not None
            session.add(AuditEvent(
                application_id=medizy.id,
                actor_issuer=PRINCIPAL.issuer,
                actor_subject=PRINCIPAL.subject,
                action="module.created",
                resource_type="application_module",
                resource_id="medizy-private-module",
                outcome="success",
                metadata_json={"module_key": "private"},
            ))
            session.commit()

        response = client.get("/api/v1/core/audit-events", params={
            "application_slug": "beautizy",
            "limit": 10,
        })
        assert response.status_code == 200
        payload = response.json()
        assert payload["contract_version"] == "nexora.core.audit.v1"
        assert payload["application_slug"] == "beautizy"
        assert len(payload["events"]) == 1
        event = payload["events"][0]
        assert event["action"] == "module.created"
        assert event["actor_subject"] == PRINCIPAL.subject
        assert event["metadata"] == {"module_key": "audit-target", "changed_fields": ["module_key", "display_name"]}
        assert "actor_issuer" not in event
        assert "medizy-private-module" not in str(payload)

        denied = client.get("/api/v1/core/audit-events", params={
            "application_slug": "medizy",
        })
        assert denied.status_code == 403

        assert client.get("/api/v1/core/audit-events", params={
            "application_slug": "beautizy", "limit": 101,
        }).status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_audit_read_requires_authentication(tmp_path):
    client, application = build_client(tmp_path)
    try:
        application.dependency_overrides.pop(get_current_principal)
        response = client.get("/api/v1/core/audit-events", params={
            "application_slug": "beautizy",
        })
        assert response.status_code == 401
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_users_read_is_application_scoped_and_permission_gated(tmp_path):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            medizy = session.scalar(select(Application).where(Application.slug == "medizy"))
            assert medizy is not None
            other_identity = Identity(issuer="https://issuer.example", subject="private-medizy-subject")
            session.add(other_identity)
            session.flush()
            session.add(Membership(identity_id=other_identity.id, application_id=medizy.id))
            session.commit()

        response = client.get("/api/v1/core/users", params={"application_slug": "beautizy"})
        assert response.status_code == 200
        payload = response.json()
        assert payload["contract_version"] == "nexora.core.users.v1"
        assert payload["application_slug"] == "beautizy"
        assert len(payload["users"]) == 1
        user = payload["users"][0]
        assert user["subject"] == PRINCIPAL.subject
        assert set(user["role_codes"]) == {"registry_manager", "registry_reader"}
        assert "issuer" not in user

        denied = client.get("/api/v1/core/users", params={"application_slug": "medizy"})
        assert denied.status_code == 403
        assert "private-medizy-subject" not in str(denied.json())
        assert client.get("/api/v1/core/users", params={"application_slug": "invalid slug"}).status_code == 422
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_roles_read_returns_only_roles_assigned_in_requested_application(tmp_path):
    client, application = build_client(tmp_path)
    try:
        response = client.get("/api/v1/core/roles", params={"application_slug": "beautizy"})
        assert response.status_code == 200
        payload = response.json()
        assert payload["contract_version"] == "nexora.core.roles.v1"
        assert payload["application_slug"] == "beautizy"
        by_code = {role["code"]: role for role in payload["roles"]}
        assert set(by_code) == {"registry_manager", "registry_reader"}
        assert set(by_code["registry_reader"]["permissions"]) == {
            "registry:read", "audit:read", "users:read", "roles:read",
        }

        denied = client.get("/api/v1/core/roles", params={"application_slug": "medizy"})
        assert denied.status_code == 403
    finally:
        client.close()
        application.state.engine.dispose()


def test_core_users_and_roles_reads_require_authentication(tmp_path):
    client, application = build_client(tmp_path)
    try:
        application.dependency_overrides.pop(get_current_principal)
        assert client.get("/api/v1/core/users", params={"application_slug": "beautizy"}).status_code == 401
        assert client.get("/api/v1/core/roles", params={"application_slug": "beautizy"}).status_code == 401
    finally:
        client.close()
        application.state.engine.dispose()

def test_core_roles_read_excludes_roles_from_inactive_memberships_and_identities(tmp_path):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            beautizy = session.scalar(select(Application).where(Application.slug == "beautizy"))
            assert beautizy is not None

            inactive_membership_identity = Identity(
                issuer="https://issuer.example",
                subject="inactive-membership-user",
            )
            inactive_identity = Identity(
                issuer="https://issuer.example",
                subject="inactive-identity-user",
                is_active=False,
            )
            inactive_membership_role = Role(code="inactive_membership_only")
            inactive_identity_role = Role(code="inactive_identity_only")
            session.add_all([
                inactive_membership_identity,
                inactive_identity,
                inactive_membership_role,
                inactive_identity_role,
            ])
            session.flush()

            inactive_membership = Membership(
                identity_id=inactive_membership_identity.id,
                application_id=beautizy.id,
                is_active=False,
            )
            inactive_identity_membership = Membership(
                identity_id=inactive_identity.id,
                application_id=beautizy.id,
                is_active=True,
            )
            session.add_all([inactive_membership, inactive_identity_membership])
            session.flush()
            session.add_all([
                MembershipRole(
                    membership_id=inactive_membership.id,
                    role_id=inactive_membership_role.id,
                ),
                MembershipRole(
                    membership_id=inactive_identity_membership.id,
                    role_id=inactive_identity_role.id,
                ),
            ])
            session.commit()

        response = client.get(
            "/api/v1/core/roles",
            params={"application_slug": "beautizy"},
        )
        assert response.status_code == 200
        returned_codes = {role["code"] for role in response.json()["roles"]}
        assert returned_codes == {"registry_manager", "registry_reader"}
        assert "inactive_membership_only" not in returned_codes
        assert "inactive_identity_only" not in returned_codes
    finally:
        client.close()
        application.state.engine.dispose()

def test_core_users_read_excludes_inactive_memberships_and_identities(tmp_path):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            beautizy = session.scalar(select(Application).where(Application.slug == "beautizy"))
            assert beautizy is not None
            inactive_membership_identity = Identity(
                issuer="https://issuer.example",
                subject="inactive-membership-user",
            )
            inactive_identity = Identity(
                issuer="https://issuer.example",
                subject="inactive-identity-user",
                is_active=False,
            )
            inactive_membership_role = Role(code="inactive_membership_user_role")
            inactive_identity_role = Role(code="inactive_identity_user_role")
            session.add_all([
                inactive_membership_identity, inactive_identity,
                inactive_membership_role, inactive_identity_role,
            ])
            session.flush()
            inactive_membership = Membership(
                identity_id=inactive_membership_identity.id,
                application_id=beautizy.id,
                is_active=False,
            )
            inactive_identity_membership = Membership(
                identity_id=inactive_identity.id,
                application_id=beautizy.id,
                is_active=True,
            )
            session.add_all([inactive_membership, inactive_identity_membership])
            session.flush()
            session.add_all([
                MembershipRole(membership_id=inactive_membership.id, role_id=inactive_membership_role.id),
                MembershipRole(membership_id=inactive_identity_membership.id, role_id=inactive_identity_role.id),
            ])
            session.commit()

        response = client.get(
            "/api/v1/core/users",
            params={"application_slug": "beautizy"},
        )
        assert response.status_code == 200
        users = response.json()["users"]
        assert len(users) == 1
        assert users[0]["subject"] == PRINCIPAL.subject
        returned_subjects = {user["subject"] for user in users}
        assert "inactive-membership-user" not in returned_subjects
        assert "inactive-identity-user" not in returned_subjects
    finally:
        client.close()
        application.state.engine.dispose()

@pytest.mark.parametrize("suspended_record", ["identity", "membership"])
@pytest.mark.parametrize("endpoint", ["users", "roles"])
def test_core_users_and_roles_reads_deny_inactive_calling_identity_or_membership(
    tmp_path, suspended_record, endpoint,
):
    client, application = build_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            if suspended_record == "identity":
                record = session.scalar(
                    select(Identity).where(Identity.subject == PRINCIPAL.subject)
                )
            else:
                record = session.scalar(select(Membership))
            assert record is not None
            record.is_active = False
            session.commit()

        response = client.get(
            f"/api/v1/core/{endpoint}",
            params={"application_slug": "beautizy"},
        )
        assert response.status_code == 403
        assert response.json()["detail"] == "Permission denied"
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_audit_persists_middleware_request_id(tmp_path):
    client, application = build_client(tmp_path)
    try:
        base = "/api/v1/applications/beautizy/modules"
        created = client.post(
            base,
            json={"module_key": "request-trace", "display_name": "Request trace"},
            headers={"X-Request-ID": "bad value!"},
        )
        assert created.status_code == 201
        generated_request_id = created.headers["X-Request-ID"]
        assert generated_request_id != "bad value!"

        module_id = created.json()["id"]
        with application.state.session_factory() as session:
            event = session.scalar(
                select(AuditEvent).where(
                    AuditEvent.action == "module.created",
                    AuditEvent.resource_id == module_id,
                )
            )
            assert event is not None
            assert event.request_id == generated_request_id

        valid_request_id = "trace-2026.12_registry"
        updated = client.patch(
            f"{base}/{module_id}",
            json={"display_name": "Request trace updated"},
            headers={"X-Request-ID": valid_request_id},
        )
        assert updated.status_code == 200
        assert updated.headers["X-Request-ID"] == valid_request_id

        with application.state.session_factory() as session:
            event = session.scalar(
                select(AuditEvent).where(
                    AuditEvent.action == "module.updated",
                    AuditEvent.resource_id == module_id,
                )
            )
            assert event is not None
            assert event.request_id == valid_request_id
    finally:
        client.close()
        application.state.engine.dispose()


def test_registry_http_rejects_malformed_path_parameters(tmp_path):
    client, application = build_client(tmp_path)
    try:
        assert client.get("/api/v1/applications/Bad_Slug/modules").status_code == 422
        assert client.get("/api/v1/applications/b/modules").status_code == 422
        assert client.get("/api/v1/applications/beautizy/modules/" + "a" * 65).status_code == 422
        assert client.get("/api/v1/applications/beautizy/modules/bad%20id").status_code == 422
        # A well-formed but unknown module ID still reaches the scoped lookup.
        assert client.get("/api/v1/applications/beautizy/modules/00000000-0000-0000-0000-000000000000").status_code == 404
    finally:
        client.close()
        application.state.engine.dispose()
