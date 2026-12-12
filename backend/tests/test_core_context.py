from fastapi.testclient import TestClient

from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.config import Settings
from app.db.base import Base
from app.db.models import (
    Application, ApplicationModule, Identity, Membership, MembershipRole,
    Permission, Role, RolePermission,
)
from app.db.session import get_db_session
from app.main import create_app

PRINCIPAL = AuthenticatedPrincipal("https://issuer.example", "context-user")


def build_context_client(tmp_path):
    database = tmp_path / "core-context.sqlite"
    settings = Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}")
    application = create_app(settings)
    Base.metadata.create_all(application.state.engine)
    factory = application.state.session_factory

    def override_principal():
        return PRINCIPAL

    def override_session():
        with factory() as session:
            yield session

    application.dependency_overrides[get_current_principal] = override_principal
    application.dependency_overrides[get_db_session] = override_session
    return TestClient(application), application


def test_context_returns_empty_memberships_for_unprovisioned_identity(tmp_path):
    client, application = build_context_client(tmp_path)
    try:
        response = client.get("/api/v1/core/context")
        assert response.status_code == 200
        payload = response.json()
        assert payload["contract_version"] == "nexora.core.context.v1"
        assert payload["identity"] == {"registered": False, "active": False}
        assert payload["applications"] == []
        assert payload["principal"]["subject"] == PRINCIPAL.subject
    finally:
        client.close()
        application.state.engine.dispose()


def test_context_lists_only_active_memberships_for_enabled_applications(tmp_path):
    client, application = build_context_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            identity = Identity(issuer=PRINCIPAL.issuer, subject=PRINCIPAL.subject)
            active_app = Application(slug="beautizy", name="BEAUTIZY", is_enabled=True)
            disabled_app = Application(slug="medizy", name="MEDIZY", is_enabled=False)
            inactive_membership_app = Application(slug="ilmizy", name="ILMIZY", is_enabled=True)
            session.add_all([identity, active_app, disabled_app, inactive_membership_app])
            session.flush()
            session.add_all([
                Membership(identity_id=identity.id, application_id=active_app.id, is_active=True),
                Membership(identity_id=identity.id, application_id=disabled_app.id, is_active=True),
                Membership(identity_id=identity.id, application_id=inactive_membership_app.id, is_active=False),
            ])
            session.commit()

        response = client.get("/api/v1/core/context")
        assert response.status_code == 200
        payload = response.json()
        assert payload["identity"] == {"registered": True, "active": True}
        assert payload["applications"] == [
            {"slug": "beautizy", "name": "BEAUTIZY", "membership_active": True, "module_count": None}
        ]
    finally:
        client.close()
        application.state.engine.dispose()


def test_context_does_not_return_memberships_for_inactive_identity(tmp_path):
    client, application = build_context_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            identity = Identity(
                issuer=PRINCIPAL.issuer,
                subject=PRINCIPAL.subject,
                is_active=False,
            )
            app = Application(slug="beautizy", name="BEAUTIZY")
            session.add_all([identity, app])
            session.flush()
            session.add(Membership(identity_id=identity.id, application_id=app.id))
            session.commit()

        response = client.get("/api/v1/core/context")
        assert response.status_code == 200
        payload = response.json()
        assert payload["identity"] == {"registered": True, "active": False}
        assert payload["applications"] == []
    finally:
        client.close()
        application.state.engine.dispose()


def test_context_requires_authentication(tmp_path):
    client, application = build_context_client(tmp_path)
    try:
        application.dependency_overrides.pop(get_current_principal)
        response = client.get("/api/v1/core/context")
        assert response.status_code == 401
    finally:
        client.close()
        application.state.engine.dispose()



def test_context_exposes_module_count_only_with_registry_read_permission(tmp_path):
    client, application = build_context_client(tmp_path)
    try:
        with application.state.session_factory() as session:
            identity = Identity(issuer=PRINCIPAL.issuer, subject=PRINCIPAL.subject)
            app = Application(slug="beautizy", name="BEAUTIZY")
            session.add_all([identity, app])
            session.flush()
            membership = Membership(identity_id=identity.id, application_id=app.id)
            role = Role(code="beautizy_registry_reader")
            permission = Permission(code="registry:read")
            session.add_all([membership, role, permission])
            session.flush()
            session.add_all([
                MembershipRole(membership_id=membership.id, role_id=role.id),
                RolePermission(role_id=role.id, permission_id=permission.id),
                ApplicationModule(application_id=app.id, module_key="catalogue", display_name="Catalogue"),
                ApplicationModule(application_id=app.id, module_key="booking", display_name="Booking"),
            ])
            session.commit()

        response = client.get("/api/v1/core/context")
        assert response.status_code == 200
        assert response.json()["applications"] == [{
            "slug": "beautizy",
            "name": "BEAUTIZY",
            "membership_active": True,
            "module_count": 2,
        }]
    finally:
        client.close()
        application.state.engine.dispose()
