from functools import lru_cache
from typing import Literal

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

    @field_validator("cors_origins")
    @classmethod
    def validate_origins(cls, origins: list[str]) -> list[str]:
        cleaned = list(dict.fromkeys(origin.strip().rstrip("/") for origin in origins if origin.strip()))
        if not cleaned or "*" in cleaned:
            raise ValueError("CORS_ORIGINS must contain explicit origins; wildcard is forbidden")
        for origin in cleaned:
            if not origin.startswith(("http://", "https://")):
                raise ValueError("Each CORS origin must be an absolute http(s) origin")
            if any(char in origin for char in ("*", "\\n", "\\r")):
                raise ValueError("Invalid character in CORS origin")
        return cleaned

    @model_validator(mode="after")
    def validate_production_origins(self):
        if self.app_env == "production":
            if any("localhost" in origin or "127.0.0.1" in origin for origin in self.cors_origins):
                raise ValueError("Production CORS origins must not point to localhost")
            if any(not origin.startswith("https://") for origin in self.cors_origins):
                raise ValueError("Production CORS origins must use HTTPS")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
