import pytest
from sqlalchemy import select

from app.auth.authorization import has_permission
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
from app.db.session import build_engine, build_session_factory
from app.repositories.application_modules import (
    AccessDeniedError,
    ApplicationScopedModuleRepository,
    ScopedResourceNotFoundError,
)


def make_scope(tmp_path):
    database = tmp_path / "registry.sqlite"
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    return engine, factory


def seed_registry_access(session):
    principal = AuthenticatedPrincipal("https://issuer.example", "registry-user")
    identity = Identity(issuer=principal.issuer, subject=principal.subject)
    beautizy = Application(slug="beautizy", name="BEAUTIZY")
    medizy = Application(slug="medizy", name="MEDIZY")
    reader = Role(code="registry_reader")
    manager = Role(code="registry_manager")
    read_permission = Permission(code="registry:read")
    manage_permission = Permission(code="registry:manage")
    session.add_all([identity, beautizy, medizy, reader, manager, read_permission, manage_permission])
    session.flush()
    membership = Membership(identity_id=identity.id, application_id=beautizy.id)
    session.add(membership)
    session.flush()
    session.add_all([
        MembershipRole(membership_id=membership.id, role_id=reader.id),
        MembershipRole(membership_id=membership.id, role_id=manager.id),
        RolePermission(role_id=reader.id, permission_id=read_permission.id),
        RolePermission(role_id=manager.id, permission_id=manage_permission.id),
    ])
    session.flush()
    return principal, beautizy, medizy


def test_list_and_get_are_scoped_to_authorized_application(tmp_path):
    engine, factory = make_scope(tmp_path)
    try:
        with factory() as session:
            principal, beautizy, medizy = seed_registry_access(session)
            module_a = ApplicationModule(application_id=beautizy.id, module_key="catalog", display_name="Catalog")
            module_b = ApplicationModule(application_id=medizy.id, module_key="directory", display_name="Directory")
            session.add_all([module_a, module_b])
            session.commit()
            module_b_id = module_b.id

        with factory() as session:
            repository = ApplicationScopedModuleRepository(session)
            modules = repository.list_modules(principal, "beautizy")
            assert [module.module_key for module in modules] == ["catalog"]
            with pytest.raises(ScopedResourceNotFoundError):
                repository.get_module(principal, "beautizy", module_b_id)
            with pytest.raises(AccessDeniedError):
                repository.list_modules(principal, "medizy")
    finally:
        engine.dispose()


def test_create_update_delete_derive_scope_from_authorized_slug(tmp_path):
    engine, factory = make_scope(tmp_path)
    try:
        with factory() as session:
            principal, beautizy, medizy = seed_registry_access(session)
            repository = ApplicationScopedModuleRepository(session)
            created = repository.create_module(
                principal,
                "beautizy",
                "appointments",
                "Appointments",
                {"visible": True},
            )
            assert created.application_id == beautizy.id
            created_id = created.id
            session.commit()

        with factory() as session:
            repository = ApplicationScopedModuleRepository(session)
            updated = repository.update_module(
                principal, "beautizy", created_id, display_name="Appointment Center", is_enabled=False
            )
            assert updated.display_name == "Appointment Center"
            assert updated.is_enabled is False
            session.commit()
            with pytest.raises(AccessDeniedError):
                repository.create_module(principal, "medizy", "records", "Records")
            with pytest.raises(AccessDeniedError):
                repository.update_module(principal, "medizy", created_id, display_name="Forged")
            repository.delete_module(principal, "beautizy", created_id)
            session.commit()
            assert session.scalar(select(ApplicationModule).where(ApplicationModule.id == created_id)) is None
            audit_actions = list(session.scalars(select(AuditEvent.action)).all())
            assert len(audit_actions) == 3
            assert set(audit_actions) == {"module.created", "module.updated", "module.deleted"}
    finally:
        engine.dispose()


def test_permission_lookup_requires_active_identity_membership_and_application(tmp_path):
    engine, factory = make_scope(tmp_path)
    try:
        with factory() as session:
            principal, beautizy, _ = seed_registry_access(session)
            assert has_permission(session, principal, "beautizy", "registry:read") is True
            assert has_permission(session, principal, "medizy", "registry:read") is False
            identity = session.scalar(select(Identity).where(Identity.subject == principal.subject))
            identity.is_active = False
            session.flush()
            assert has_permission(session, principal, "beautizy", "registry:read") is False
    finally:
        engine.dispose()
