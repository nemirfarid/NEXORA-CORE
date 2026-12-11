import pytest
from pydantic import ValidationError

from app.config import Settings


def test_wildcard_cors_is_rejected():
    with pytest.raises(ValidationError):
        Settings(app_env="test", cors_origins=["*"])


def test_empty_cors_is_rejected():
    with pytest.raises(ValidationError):
        Settings(app_env="test", cors_origins=[])


def test_production_requires_https_non_local_origins():
    with pytest.raises(ValidationError):
        Settings(app_env="production", cors_origins=["http://localhost:3000"])


def test_production_accepts_explicit_https_origin():
    settings = Settings(app_env="production", cors_origins=["https://console.example.dz"])
    assert settings.cors_origins == ["https://console.example.dz"]
