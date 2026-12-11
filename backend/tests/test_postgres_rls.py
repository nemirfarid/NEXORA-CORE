import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import sessionmaker

from app.auth.oidc import AuthenticatedPrincipal
from app.context_api import read_core_context
from app.config import Settings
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
from app.db.session import build_engine
from app.repositories.application_modules import (
    AccessDeniedError,
    ApplicationScopedModuleRepository,
)


def test_postgresql_row_level_security_enforces_application_scope():
    admin_url = os.getenv("NEXORA_ADMIN_DATABASE_URL")
    app_url = os.getenv("NEXORA_APP_DATABASE_URL")
    if not admin_url or not app_url:
        pytest.skip("PostgreSQL RLS integration environment is not configured")

    admin_engine = build_engine(Settings(app_env="test", database_url=admin_url))
    admin_factory = sessionmaker(bind=admin_engine, autoflush=False, expire_on_commit=False)
    principal = AuthenticatedPrincipal("https://issuer.integration.test", "rls-integration-user")

    try:
        with admin_factory() as admin:
            app_a = Application(slug="rls-beautizy", name="RLS BEAUTIZY")
            app_b = Application(slug="rls-medizy", name="RLS MEDIZY")
            identity = Identity(issuer=principal.issuer, subject=principal.subject)
            role = Role(code="rls_registry_reader")
            permission = Permission(code="registry:read")
            manage_permission = Permission(code="registry:manage")
            admin.add_all([app_a, app_b, identity, role, permission, manage_permission])
            admin.flush()
            membership = Membership(identity_id=identity.id, application_id=app_a.id)
            admin.add(membership)
            admin.flush()
            admin.add_all([
                MembershipRole(membership_id=membership.id, role_id=role.id),
                RolePermission(role_id=role.id, permission_id=permission.id),
                RolePermission(role_id=role.id, permission_id=manage_permission.id),
                ApplicationModule(application_id=app_a.id, module_key="alpha", display_name="Alpha"),
                ApplicationModule(application_id=app_b.id, module_key="beta", display_name="Beta"),
            ])
            admin.commit()
            app_a_id = app_a.id
            app_b_id = app_b.id

        app_engine = build_engine(Settings(app_env="test", database_url=app_url))
        app_factory = sessionmaker(bind=app_engine, autoflush=False, expire_on_commit=False)
        try:
            with app_factory() as session:
                # The restricted database role sees no rows without a transaction-local scope.
                assert session.scalars(select(ApplicationModule)).all() == []
                assert session.scalars(select(AuditEvent)).all() == []
                repository = ApplicationScopedModuleRepository(session)
                modules = repository.list_modules(principal, "rls-beautizy")
                assert [module.module_key for module in modules] == ["alpha"]
                with pytest.raises(AccessDeniedError):
                    repository.list_modules(principal, "rls-medizy")
                created = repository.create_module(
                    principal, "rls-beautizy", "gamma", "Gamma"
                )
                assert created.module_key == "gamma"
                events = session.scalars(select(AuditEvent)).all()
                assert len(events) == 1
                assert events[0].application_id == app_a_id

                # The context API must set the same app scope before its aggregate
                # read; otherwise PostgreSQL RLS would silently report zero rows.
                context = read_core_context(principal, session)
                assert context["applications"] == [{
                    "slug": "rls-beautizy",
                    "name": "RLS BEAUTIZY",
                    "membership_active": True,
                    "module_count": 2,
                }]
                session.commit()

            # The database trigger blocks mutation even for the privileged migration owner.
            with admin_factory() as admin:
                event = admin.scalar(select(AuditEvent))
                event.action = "tampered.action"
                with pytest.raises(DBAPIError):
                    admin.commit()
                admin.rollback()
            with admin_factory() as admin:
                event = admin.scalar(select(AuditEvent))
                admin.delete(event)
                with pytest.raises(DBAPIError):
                    admin.commit()
                admin.rollback()

            with app_factory() as session:
                # A forged app B audit insert without app B authorization is rejected by RLS.
                session.add(AuditEvent(
                    application_id=app_b_id,
                    actor_issuer=principal.issuer,
                    actor_subject=principal.subject,
                    action="module.created",
                    resource_type="application_module",
                    resource_id="forged-resource",
                    outcome="success",
                    metadata_json={},
                ))
                with pytest.raises(DBAPIError):
                    session.commit()
                session.rollback()

            with app_factory() as session:
                # SET LOCAL scope is reset at transaction end.
                assert session.scalars(select(ApplicationModule)).all() == []
                assert session.scalars(select(AuditEvent)).all() == []
        finally:
            app_engine.dispose()
    finally:
        admin_engine.dispose()



def test_postgresql_concurrent_duplicate_module_creation_is_serialized():
    admin_url = os.getenv("NEXORA_ADMIN_DATABASE_URL")
    if not admin_url:
        pytest.skip("PostgreSQL integration environment is not configured")

    engine = build_engine(Settings(app_env="test", database_url=admin_url))
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    slug = f"concurrency-{uuid4().hex[:12]}"
    try:
        with factory() as session:
            application = Application(slug=slug, name="Concurrency test")
            session.add(application)
            session.commit()
            application_id = application.id

        # Both transactions are ready before either attempts its insert.
        # PostgreSQL's unique index must serialize the competing commits.
        start_together = Barrier(2)

        def create_duplicate() -> str:
            with factory() as session:
                session.add(ApplicationModule(
                    application_id=application_id,
                    module_key="same-module",
                    display_name="Concurrent module",
                ))
                start_together.wait(timeout=10)
                try:
                    session.commit()
                    return "created"
                except IntegrityError:
                    session.rollback()
                    return "conflict"

        with ThreadPoolExecutor(max_workers=2) as executor:
            outcomes = list(executor.map(lambda _: create_duplicate(), range(2)))

        assert sorted(outcomes) == ["conflict", "created"]
        with factory() as session:
            from sqlalchemy import func

            count = session.scalar(
                select(func.count(ApplicationModule.id)).where(
                    ApplicationModule.application_id == application_id,
                    ApplicationModule.module_key == "same-module",
                )
            )
            assert count == 1
    finally:
        engine.dispose()


def test_postgresql_runtime_role_is_not_owner_superuser_or_bypassrls():
    """The application connection must use a restricted non-owner role."""
    from sqlalchemy import text

    admin_url = os.getenv("NEXORA_ADMIN_DATABASE_URL")
    app_url = os.getenv("NEXORA_APP_DATABASE_URL")
    if not admin_url or not app_url:
        pytest.skip("PostgreSQL RLS integration environment is not configured")

    admin_engine = build_engine(Settings(app_env="test", database_url=admin_url))
    app_engine = build_engine(Settings(app_env="test", database_url=app_url))
    try:
        with app_engine.connect() as connection:
            runtime_role = connection.execute(text("SELECT current_user")).scalar_one()
        with admin_engine.connect() as connection:
            role = connection.execute(
                text("SELECT rolsuper, rolbypassrls, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolname = :role"),
                {"role": runtime_role},
            ).mappings().one()
            assert role["rolsuper"] is False
            assert role["rolbypassrls"] is False
            assert role["rolcreaterole"] is False
            assert role["rolcreatedb"] is False

            owners = connection.execute(
                text("SELECT tableowner FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('application_modules', 'audit_events')")
            ).scalars().all()
            assert len(owners) == 2
            assert runtime_role not in owners
    finally:
        app_engine.dispose()
        admin_engine.dispose()
