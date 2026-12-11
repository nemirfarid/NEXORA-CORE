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
