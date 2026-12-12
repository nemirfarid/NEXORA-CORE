from functools import lru_cache
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "NEXORA CORE API"
    app_version: str = "0.2.0"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"])
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    database_url: str = "sqlite:///./nexora_core.db"
    oidc_issuer: str | None = None
    oidc_audience: str | None = None
    oidc_jwks_url: str | None = None

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, url: str) -> str:
        parsed = urlsplit(url)
        if parsed.scheme not in {"sqlite", "postgresql+psycopg"}:
            raise ValueError("DATABASE_URL must use sqlite or postgresql+psycopg")
        if parsed.scheme == "postgresql+psycopg" and not parsed.hostname:
            raise ValueError("PostgreSQL DATABASE_URL must include a host")
        return url

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_api_prefix(cls, prefix: str) -> str:
        if not prefix.startswith("/") or prefix == "/" or prefix.endswith("/") or "//" in prefix:
            raise ValueError("API_V1_PREFIX must be a normalized absolute path")
        return prefix

    @field_validator("cors_origins")
    @classmethod
    def validate_origins(cls, origins: list[str]) -> list[str]:
        cleaned = list(dict.fromkeys(origin.strip().rstrip("/") for origin in origins if origin.strip()))
        if not cleaned or "*" in cleaned:
            raise ValueError("CORS_ORIGINS must contain explicit origins; wildcard is forbidden")
        for origin in cleaned:
            parsed = urlsplit(origin)
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.netloc
                or parsed.path
                or parsed.query
                or parsed.fragment
                or parsed.username
                or parsed.password
                or "*" in origin
                or any(ord(char) < 32 for char in origin)
            ):
                raise ValueError("Each CORS origin must be a valid bare http(s) origin")
        return cleaned

    @model_validator(mode="after")
    def validate_security_configuration(self):
        if self.app_env == "production":
            if not self.database_url.startswith("postgresql+psycopg://"):
                raise ValueError("Production requires a PostgreSQL DATABASE_URL")
            for origin in self.cors_origins:
                parsed = urlsplit(origin)
                if parsed.scheme != "https" or parsed.hostname in {"localhost", "127.0.0.1", "::1"}:
                    raise ValueError("Production CORS origins must use HTTPS and must not point to localhost")

        oidc_values = (self.oidc_issuer, self.oidc_audience, self.oidc_jwks_url)
        if any(oidc_values) and not all(oidc_values):
            raise ValueError("OIDC_ISSUER, OIDC_AUDIENCE and OIDC_JWKS_URL must be configured together")
        if self.app_env == "production" and not all(oidc_values):
            raise ValueError("Production requires complete OIDC configuration")

        if all(oidc_values):
            issuer = urlsplit(self.oidc_issuer or "")
            jwks = urlsplit(self.oidc_jwks_url or "")
            for parsed in (issuer, jwks):
                if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.password:
                    raise ValueError("OIDC issuer and JWKS URLs must be absolute HTTPS URLs")
                if parsed.query or parsed.fragment:
                    raise ValueError("OIDC issuer and JWKS URLs must not contain query or fragment components")
            if not (self.oidc_audience or "").strip():
                raise ValueError("OIDC_AUDIENCE must not be empty")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
