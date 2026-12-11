import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.audit.events import AuditEventRepository, sanitize_audit_metadata
from app.auth.oidc import AuthenticatedPrincipal
from app.config import Settings
from app.db.models import Application, AuditEvent
from app.db.session import build_engine, build_session_factory


def test_audit_metadata_is_allowlisted_and_credentials_are_omitted():
    safe = sanitize_audit_metadata({
        "module_key": "catalog",
        "changed_fields": ["display_name", "config_json"],
        "access_token": "secret-token",
        "password": "secret-password",
        "unapproved_payload": {"patient": "must not be logged"},
    })
    assert safe == {
        "module_key": "catalog",
        "changed_fields": ["display_name", "config_json"],
    }


def test_audit_metadata_rejects_untyped_or_unbounded_values():
    safe = sanitize_audit_metadata({
        "module_key": {"secret": "not-a-string"},
        "changed_fields": ["display_name", {"password": "secret"}, "unknown_field", "is_enabled"],
        "reason_code": "Bearer secret-token",
        "approval_reference": "approval\nwith-newline",
    })
    assert safe == {"changed_fields": ["display_name", "is_enabled"]}
    assert sanitize_audit_metadata(["unexpected", "container"]) == {}


def test_audit_metadata_accepts_bounded_governance_references():
    safe = sanitize_audit_metadata({
        "module_key": "appointments",
        "changed_fields": ["display_name", "display_name", "config_json"],
        "reason_code": "policy.reviewed",
        "approval_reference": "CAB/2026-0042",
    })
    assert safe == {
        "module_key": "appointments",
        "changed_fields": ["display_name", "config_json"],
        "reason_code": "policy.reviewed",
        "approval_reference": "CAB/2026-0042",
    }


def test_audit_events_are_append_only_in_sqlite(tmp_path):
    database = tmp_path / "audit.sqlite"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database.as_posix()}")
    command.upgrade(config, "head")

    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    factory = build_session_factory(engine)
    principal = AuthenticatedPrincipal("https://issuer.example", "audit-actor")
    try:
        with factory() as session:
            application = Application(slug="audit-beautizy", name="Audit BEAUTIZY")
            session.add(application)
            session.flush()
            event = AuditEventRepository(session).append(
                principal=principal,
                application_id=application.id,
                action="module.created",
                resource_type="application_module",
                resource_id="module-123",
                request_id="request-123",
                metadata={
                    "module_key": "catalog",
                    "changed_fields": ["display_name"],
                    "authorization": "Bearer secret",
                    "private_payload": {"anything": "sensitive"},
                },
            )
            event_id = event.id
            session.commit()

        with factory() as session:
            event = session.scalar(select(AuditEvent).where(AuditEvent.id == event_id))
            assert event is not None
            assert event.actor_subject == "audit-actor"
            assert event.request_id == "request-123"
            assert event.metadata_json == {
                "module_key": "catalog",
                "changed_fields": ["display_name"],
            }
            event.action = "tampered.action"
            with pytest.raises(IntegrityError):
                session.commit()
            session.rollback()

        with factory() as session:
            event = session.scalar(select(AuditEvent).where(AuditEvent.id == event_id))
            session.delete(event)
            with pytest.raises(IntegrityError):
                session.commit()
            session.rollback()

        with factory() as session:
            event = session.scalar(select(AuditEvent).where(AuditEvent.id == event_id))
            assert event is not None
            assert event.action == "module.created"
    finally:
        engine.dispose()



@pytest.mark.parametrize(
    ("action", "resource_type", "resource_id", "application_id"),
    [
        ("identity.promoted", "application_module", "module-123", "valid-application-id"),
        ("module.created", "x" * 101, "module-123", "valid-application-id"),
        ("module.created", "application_module", "x" * 121, "valid-application-id"),
        ("module.created", "application_module", "module-123", "x" * 37),
        ([], "application_module", "module-123", "valid-application-id"),
        ("module.created", 123, "module-123", "valid-application-id"),
        ("module.created", "application_module", None, "valid-application-id"),
        ("module.created", "application_module", "module-123", []),
    ],
)
def test_audit_repository_rejects_unapproved_actions_and_unbounded_identifiers(
    tmp_path, action, resource_type, resource_id, application_id
):
    database = tmp_path / "audit-validation.sqlite"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database.as_posix()}")
    command.upgrade(config, "head")

    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    factory = build_session_factory(engine)
    principal = AuthenticatedPrincipal("https://issuer.example", "audit-actor")
    try:
        with factory() as session:
            with pytest.raises(ValueError):
                AuditEventRepository(session).append(
                    principal=principal,
                    application_id=application_id,
                    action=action,
                    resource_type=resource_type,
                    resource_id=resource_id,
                )
            assert session.scalar(select(AuditEvent.id)) is None
    finally:
        engine.dispose()


@pytest.mark.parametrize(
    ("issuer", "subject"),
    [("", "audit-actor"), ("https://issuer.example", ""), ("x" * 501, "audit-actor"), ("https://issuer.example", "x" * 256)],
)
def test_audit_repository_rejects_invalid_actor_identity_bounds(tmp_path, issuer, subject):
    database = tmp_path / "audit-actor-validation.sqlite"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database.as_posix()}")
    command.upgrade(config, "head")

    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            application = Application(slug="audit-actor-validation", name="Audit Actor Validation")
            session.add(application)
            session.flush()
            principal = AuthenticatedPrincipal(issuer, subject)
            with pytest.raises(ValueError, match="Invalid audit actor identity"):
                AuditEventRepository(session).append(
                    principal=principal,
                    application_id=application.id,
                    action="module.created",
                    resource_type="application_module",
                    resource_id="module-123",
                )
            assert session.scalar(select(AuditEvent.id)) is None
    finally:
        engine.dispose()


def test_audit_repository_discards_malformed_request_ids(tmp_path):
    database = tmp_path / "audit-request-id.sqlite"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database.as_posix()}")
    command.upgrade(config, "head")

    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    factory = build_session_factory(engine)
    principal = AuthenticatedPrincipal("https://issuer.example", "audit-request-id-actor")
    try:
        with factory() as session:
            application = Application(slug="audit-request-id", name="Audit Request ID")
            session.add(application)
            session.flush()
            invalid = AuditEventRepository(session).append(
                principal=principal,
                application_id=application.id,
                action="module.created",
                resource_type="application_module",
                resource_id="module-invalid-request-id",
                request_id="request-id-with-newline\\n",
            )
            valid = AuditEventRepository(session).append(
                principal=principal,
                application_id=application.id,
                action="module.created",
                resource_type="application_module",
                resource_id="module-valid-request-id",
                request_id="R" * 64,
            )
            session.commit()
            invalid_id, valid_id = invalid.id, valid.id

        with factory() as session:
            invalid = session.scalar(select(AuditEvent).where(AuditEvent.id == invalid_id))
            valid = session.scalar(select(AuditEvent).where(AuditEvent.id == valid_id))
            assert invalid is not None and invalid.request_id is None
            assert valid is not None and valid.request_id == "R" * 64
    finally:
        engine.dispose()


def test_audit_metadata_enforces_identifier_and_collection_boundaries():
    safe = sanitize_audit_metadata({
        "module_key": "m" + "a" * 99,
        "reason_code": "r" * 64,
        "approval_reference": "A" * 80,
        "changed_fields": ["display_name"] * 25,
    })
    assert safe == {
        "module_key": "m" + "a" * 99,
        "reason_code": "r" * 64,
        "approval_reference": "A" * 80,
        "changed_fields": ["display_name"],
    }

    rejected = sanitize_audit_metadata({
        "module_key": "m" + "a" * 100,
        "reason_code": "r" * 65,
        "approval_reference": "A" * 81,
    })
    assert rejected == {}
