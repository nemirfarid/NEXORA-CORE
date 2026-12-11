from sqlalchemy import select

from app.config import Settings
from app.db.base import Base
from app.db.models import (
    Application,
    Identity,
    Membership,
    MembershipRole,
    Permission,
    Role,
    RolePermission,
)
from app.db.session import build_engine, build_session_factory
from app.auth.dependencies import require_permission


def test_permission_is_denied_without_membership_or_role(tmp_path):
    database = tmp_path / "authz.sqlite"
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            identity = Identity(issuer="https://issuer.example", subject="user-123")
            application = Application(slug="beautizy", name="BEAUTIZY")
            permission = Permission(code="catalog:read", description="Read catalog")
            role = Role(code="catalog_reader", description="Catalog reader")
            session.add_all([identity, application, permission, role])
            session.flush()
            membership = Membership(identity_id=identity.id, application_id=application.id)
            session.add(membership)
            session.flush()
            session.add(RolePermission(role_id=role.id, permission_id=permission.id))
            session.commit()

        with factory() as session:
            # A permission definition alone never grants access.
            from app.auth.oidc import AuthenticatedPrincipal
            from fastapi import HTTPException

            dependency = require_permission("beautizy", "catalog:read")
            try:
                dependency(AuthenticatedPrincipal("https://issuer.example", "user-123"), session)
                assert False, "Permission should be denied until a role is assigned"
            except HTTPException as exc:
                assert exc.status_code == 403

            membership = session.scalar(select(Membership))
            role = session.scalar(select(Role).where(Role.code == "catalog_reader"))
            session.add(MembershipRole(membership_id=membership.id, role_id=role.id))
            session.commit()
            assert dependency(AuthenticatedPrincipal("https://issuer.example", "user-123"), session).subject == "user-123"
    finally:
        engine.dispose()


def test_disabled_application_denies_permission(tmp_path):
    database = tmp_path / "disabled.sqlite"
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            identity = Identity(issuer="https://issuer.example", subject="user-456")
            application = Application(slug="medizy", name="MEDIZY", is_enabled=False)
            permission = Permission(code="directory:read", description="Read directory")
            role = Role(code="directory_reader")
            session.add_all([identity, application, permission, role])
            session.flush()
            membership = Membership(identity_id=identity.id, application_id=application.id)
            session.add(membership)
            session.flush()
            session.add_all([
                MembershipRole(membership_id=membership.id, role_id=role.id),
                RolePermission(role_id=role.id, permission_id=permission.id),
            ])
            session.commit()

        with factory() as session:
            from app.auth.oidc import AuthenticatedPrincipal
            from fastapi import HTTPException

            dependency = require_permission("medizy", "directory:read")
            try:
                dependency(AuthenticatedPrincipal("https://issuer.example", "user-456"), session)
                assert False, "Disabled applications must deny access"
            except HTTPException as exc:
                assert exc.status_code == 403
    finally:
        engine.dispose()


def test_membership_role_is_scoped_to_one_application(tmp_path):
    database = tmp_path / "scope.sqlite"
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            identity = Identity(issuer="https://issuer.example", subject="user-789")
            app_a = Application(slug="beautizy", name="BEAUTIZY")
            app_b = Application(slug="medizy", name="MEDIZY")
            permission = Permission(code="records:read", description="Read records")
            role = Role(code="records_reader")
            session.add_all([identity, app_a, app_b, permission, role])
            session.flush()
            membership_a = Membership(identity_id=identity.id, application_id=app_a.id)
            membership_b = Membership(identity_id=identity.id, application_id=app_b.id)
            session.add_all([membership_a, membership_b])
            session.flush()
            session.add_all([
                MembershipRole(membership_id=membership_a.id, role_id=role.id),
                RolePermission(role_id=role.id, permission_id=permission.id),
            ])
            session.commit()

        with factory() as session:
            from app.auth.oidc import AuthenticatedPrincipal
            from fastapi import HTTPException

            principal = AuthenticatedPrincipal("https://issuer.example", "user-789")
            assert require_permission("beautizy", "records:read")(principal, session).subject == "user-789"
            try:
                require_permission("medizy", "records:read")(principal, session)
                assert False, "A BEAUTIZY membership must not grant MEDIZY access"
            except HTTPException as exc:
                assert exc.status_code == 403
    finally:
        engine.dispose()
