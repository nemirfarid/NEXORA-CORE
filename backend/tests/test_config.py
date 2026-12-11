import pytest
from pydantic import ValidationError

from app.config import Settings

POSTGRES_URL = "postgresql+psycopg://nexora:placeholder@db.example.invalid/nexora"


def test_wildcard_cors_is_rejected():
    with pytest.raises(ValidationError):
        Settings(app_env="test", cors_origins=["*"])


def test_empty_cors_is_rejected():
    with pytest.raises(ValidationError):
        Settings(app_env="test", cors_origins=[])


@pytest.mark.parametrize("origin", ["https://example.com/path", "https://example.com?x=1", "https://user:pass@example.com"])
def test_cors_rejects_non_origin_urls(origin):
    with pytest.raises(ValidationError):
        Settings(app_env="test", cors_origins=[origin])


def test_api_prefix_must_be_normalized():
    with pytest.raises(ValidationError):
        Settings(app_env="test", api_v1_prefix="/api//v1")


def test_production_requires_https_non_local_origins():
    with pytest.raises(ValidationError):
        Settings(app_env="production", cors_origins=["http://localhost:3000"], database_url=POSTGRES_URL)


def test_production_accepts_explicit_https_origin_and_postgresql():
    settings = Settings(
        app_env="production",
        cors_origins=["https://console.example.dz"],
        database_url=POSTGRES_URL,
    )
    assert settings.cors_origins == ["https://console.example.dz"]


def test_production_rejects_sqlite_database():
    with pytest.raises(ValidationError):
        Settings(app_env="production", cors_origins=["https://console.example.dz"], database_url="sqlite:///./prod.db")


def test_unknown_database_driver_is_rejected():
    with pytest.raises(ValidationError):
        Settings(app_env="test", database_url="mysql://localhost/nexora")


def test_postgresql_url_requires_host():
    with pytest.raises(ValidationError):
        Settings(app_env="test", database_url="postgresql+psycopg:///nexora")
