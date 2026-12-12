from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, select

from app.config import Settings
from app.db.base import Base
from app.db.models import CoreSetting
from app.db.session import build_engine, build_session_factory


def test_sqlite_engine_enforces_foreign_keys(tmp_path):
    database = tmp_path / "fk.sqlite"
    settings = Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}")
    engine = build_engine(settings)
    try:
        with engine.connect() as connection:
            assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar_one() == 1
    finally:
        engine.dispose()


def test_core_setting_can_be_persisted(tmp_path):
    database = tmp_path / "settings.sqlite"
    settings = Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}")
    engine = build_engine(settings)
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            session.add(CoreSetting(key="platform.locale_default", value_json={"value": "fr"}, description="Default UI locale"))
            session.commit()
        with factory() as session:
            setting = session.scalar(select(CoreSetting).where(CoreSetting.key == "platform.locale_default"))
            assert setting is not None
            assert setting.value_json == {"value": "fr"}
    finally:
        engine.dispose()


def test_alembic_upgrade_and_downgrade(tmp_path):
    database = tmp_path / "migration.sqlite"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database.as_posix()}")

    command.upgrade(config, "head")
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    try:
        table_names = set(inspect(engine).get_table_names())
        expected = {
            "core_settings",
            "applications",
            "identities",
            "memberships",
            "roles",
            "permissions",
            "membership_roles",
            "role_permissions",
            "application_modules",
            "audit_events",
        }
        assert expected.issubset(table_names)
        command.check(config)
        command.downgrade(config, "base")
        assert "core_settings" not in inspect(engine).get_table_names()
        command.upgrade(config, "head")
        assert expected.issubset(set(inspect(engine).get_table_names()))
    finally:
        engine.dispose()

def test_unique_identity_and_foreign_key_constraints_are_enforced(tmp_path):
    import pytest
    from sqlalchemy.exc import IntegrityError

    from app.db.models import Identity, Membership

    database = tmp_path / "constraints.sqlite"
    engine = build_engine(Settings(app_env="test", database_url=f"sqlite:///{database.as_posix()}"))
    Base.metadata.create_all(engine)
    factory = build_session_factory(engine)
    try:
        with factory() as session:
            session.add(Identity(issuer="https://issuer.example", subject="duplicate-subject"))
            session.commit()
        with factory() as session:
            session.add(Identity(issuer="https://issuer.example", subject="duplicate-subject"))
            with pytest.raises(IntegrityError):
                session.commit()
            session.rollback()
        with factory() as session:
            session.add(Membership(identity_id="missing-identity", application_id="missing-application"))
            with pytest.raises(IntegrityError):
                session.commit()
            session.rollback()
    finally:
        engine.dispose()


def test_alembic_forward_migrations_preserve_existing_authorization_data(tmp_path):
    """Later schema migrations must preserve rows created by the prior revision."""
    from sqlalchemy import text

    database = tmp_path / "historical-data.sqlite"
    database_url = f"sqlite:///{database.as_posix()}"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", database_url)

    # Stop at the last revision before modules and audit tables are introduced.
    command.upgrade(config, "0002_identity_authz")
    engine = build_engine(Settings(app_env="test", database_url=database_url))
    try:
        with engine.begin() as connection:
            connection.execute(
                text("INSERT INTO applications (id, slug, name) VALUES (:id, :slug, :name)"),
                {"id": "app-historical-1", "slug": "beautizy", "name": "BEAUTIZY"},
            )
            connection.execute(
                text("INSERT INTO identities (id, issuer, subject) VALUES (:id, :issuer, :subject)"),
                {"id": "identity-historical-1", "issuer": "https://issuer.example", "subject": "subject-historical-1"},
            )
            connection.execute(
                text("INSERT INTO roles (id, code, description) VALUES (:id, :code, :description)"),
                {"id": "role-historical-1", "code": "historical_reader", "description": "Synthetic migration fixture"},
            )
            connection.execute(
                text("INSERT INTO permissions (id, code, description) VALUES (:id, :code, :description)"),
                {"id": "permission-historical-1", "code": "historical:read", "description": "Synthetic migration fixture"},
            )
            connection.execute(
                text("INSERT INTO memberships (id, identity_id, application_id) VALUES (:id, :identity_id, :application_id)"),
                {"id": "membership-historical-1", "identity_id": "identity-historical-1", "application_id": "app-historical-1"},
            )
            connection.execute(
                text("INSERT INTO membership_roles (membership_id, role_id) VALUES (:membership_id, :role_id)"),
                {"membership_id": "membership-historical-1", "role_id": "role-historical-1"},
            )
            connection.execute(
                text("INSERT INTO role_permissions (role_id, permission_id) VALUES (:role_id, :permission_id)"),
                {"role_id": "role-historical-1", "permission_id": "permission-historical-1"},
            )

        # Reopen the same disposable database and apply only forward migrations.
        command.upgrade(config, "head")
        with engine.connect() as connection:
            expected_rows = {
                "applications": ("app-historical-1", "BEAUTIZY"),
                "identities": ("identity-historical-1", "subject-historical-1"),
                "roles": ("role-historical-1", "historical_reader"),
                "permissions": ("permission-historical-1", "historical:read"),
                "memberships": ("membership-historical-1", "app-historical-1"),
            }
            for table, (row_id, expected_value) in expected_rows.items():
                column = "name" if table == "applications" else (
                    "subject" if table == "identities" else (
                        "code" if table in {"roles", "permissions"} else "application_id"
                    )
                )
                id_column = "id" if table != "memberships" else "id"
                actual = connection.execute(
                    text(f"SELECT {column} FROM {table} WHERE {id_column} = :row_id"),
                    {"row_id": row_id},
                ).scalar_one()
                assert actual == expected_value

            assert connection.execute(
                text(
                    "SELECT identity_id, application_id FROM memberships "
                    "WHERE id = :membership_id"
                ),
                {"membership_id": "membership-historical-1"},
            ).one() == ("identity-historical-1", "app-historical-1")
            assert connection.execute(
                text(
                    "SELECT membership_id, role_id FROM membership_roles "
                    "WHERE membership_id = :membership_id"
                ),
                {"membership_id": "membership-historical-1"},
            ).one() == ("membership-historical-1", "role-historical-1")
            assert connection.execute(
                text(
                    "SELECT role_id, permission_id FROM role_permissions "
                    "WHERE role_id = :role_id"
                ),
                {"role_id": "role-historical-1"},
            ).one() == ("role-historical-1", "permission-historical-1")
            assert connection.execute(text("SELECT count(*) FROM application_modules")).scalar_one() == 0
            assert connection.execute(text("SELECT count(*) FROM audit_events")).scalar_one() == 0
    finally:
        engine.dispose()
