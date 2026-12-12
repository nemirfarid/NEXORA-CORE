from fastapi.testclient import TestClient
import jwt
from jwt import PyJWKClientConnectionError
from jwt.exceptions import PyJWKClientError

from app.config import Settings
from app.main import create_app


def client(database_url="sqlite:///./nexora_core_test.db"):
    return TestClient(create_app(Settings(app_env="test", database_url=database_url)))


def test_liveness_is_available():
    response = client().get("/health/live")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_readiness_checks_database_connection():
    response = client().get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "checks": {"database": "ok"}}


def test_readiness_returns_503_when_database_is_unavailable(tmp_path):
    missing_database = tmp_path / "missing" / "database.sqlite"
    response = client(f"sqlite:///{missing_database.as_posix()}").get("/health/ready")
    assert response.status_code == 503
    assert response.json()["status"] == "not_ready"


def test_versioned_health_contains_version():
    response = client().get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["version"] == "0.2.0"


def test_request_id_is_returned_and_invalid_value_is_replaced():
    response = client().get("/health/live", headers={"X-Request-ID": "bad value!"})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] != "bad value!"


def test_safe_headers_are_present():
    response = client().get("/health/live")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert response.headers["Content-Security-Policy"] == (
        "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    )
    assert response.headers["Permissions-Policy"] == "camera=(), microphone=(), geolocation=()"
    assert response.headers["Cache-Control"] == "no-store"


def test_current_identity_requires_bearer_token():
    response = client().get("/api/v1/me")
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"


def test_current_identity_is_unavailable_until_oidc_is_configured():
    response = client().get("/api/v1/me", headers={"Authorization": "Bearer placeholder"})
    assert response.status_code == 503


def oidc_settings(database_url):
    return Settings(
        app_env="test",
        database_url=database_url,
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )


def test_current_identity_returns_503_when_jwks_provider_is_unavailable(monkeypatch, tmp_path):
    def unavailable(*_args, **_kwargs):
        raise PyJWKClientConnectionError("provider unavailable")

    monkeypatch.setattr("app.auth.dependencies.decode_access_token", unavailable)
    app_client = TestClient(create_app(oidc_settings(f"sqlite:///{(tmp_path / 'jwks-down.sqlite').as_posix()}")))
    response = app_client.get("/api/v1/me", headers={"Authorization": "Bearer valid-shaped-token"})
    assert response.status_code == 503
    assert response.json()["detail"] == "Identity provider is temporarily unavailable"
    app_client.close()


def test_current_identity_returns_401_when_jwks_has_no_matching_signing_key(monkeypatch, tmp_path):
    def unknown_signing_key(*_args, **_kwargs):
        raise PyJWKClientError("Unable to find a signing key that matches the token")

    monkeypatch.setattr("app.auth.dependencies.decode_access_token", unknown_signing_key)
    app_client = TestClient(create_app(oidc_settings(f"sqlite:///{(tmp_path / 'unknown-key.sqlite').as_posix()}")))
    response = app_client.get("/api/v1/me", headers={"Authorization": "Bearer signed-with-unknown-key"})
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json()["detail"] == "Invalid access token"
    app_client.close()


def test_current_identity_returns_401_for_invalid_access_token(monkeypatch, tmp_path):
    def invalid(*_args, **_kwargs):
        raise jwt.InvalidTokenError("invalid token")

    monkeypatch.setattr("app.auth.dependencies.decode_access_token", invalid)
    app_client = TestClient(create_app(oidc_settings(f"sqlite:///{(tmp_path / 'invalid-token.sqlite').as_posix()}")))
    response = app_client.get("/api/v1/me", headers={"Authorization": "Bearer invalid-token"})
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json()["detail"] == "Invalid access token"
    app_client.close()


def test_current_identity_rejects_non_bearer_authorization_scheme(tmp_path):
    app_client = TestClient(
        create_app(
            Settings(
                app_env="test",
                database_url=f"sqlite:///{(tmp_path / 'non-bearer.sqlite').as_posix()}",
            )
        )
    )
    response = app_client.get(
        "/api/v1/me",
        headers={"Authorization": "Basic dXNlcjpwYXNzd29yZA=="},
    )
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json()["detail"] == "Bearer access token required"
    app_client.close()


def test_valid_request_id_is_preserved_exactly():
    request_id = "client.trace_2026-12-12"
    response = client().get("/health/live", headers={"X-Request-ID": request_id})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == request_id


def test_unhandled_exception_returns_generic_error_and_safe_request_id(tmp_path):
    application = create_app(
        Settings(
            app_env="test",
            database_url=f"sqlite:///{(tmp_path / 'middleware-error.sqlite').as_posix()}",
        )
    )

    def fail_with_sensitive_detail():
        raise RuntimeError("internal database password must not be disclosed")

    application.add_api_route("/test/unhandled", fail_with_sensitive_detail, methods=["GET"])
    app_client = TestClient(application, raise_server_exceptions=False)
    try:
        request_id = "middleware-error-42"
        response = app_client.get("/test/unhandled", headers={"X-Request-ID": request_id})
        assert response.status_code == 500
        assert response.headers["X-Request-ID"] == request_id
        assert response.headers["Cache-Control"] == "no-store"
        assert response.json() == {
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected error occurred.",
                "request_id": request_id,
            }
        }
        assert "password" not in response.text
        assert "database" not in response.text
    finally:
        app_client.close()
        application.state.engine.dispose()


def test_hsts_header_is_not_sent_outside_production():
    response = client().get("/health/live")
    assert "Strict-Transport-Security" not in response.headers


def test_hsts_header_is_sent_in_production():
    settings = Settings(
        app_env="production",
        database_url="postgresql+psycopg://nexora@db.example.invalid/nexora",
        cors_origins=["https://app.example.invalid"],
        oidc_issuer="https://identity.example.invalid/realms/nexora",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.invalid/realms/nexora/certs",
    )
    response = TestClient(create_app(settings)).get("/health/live")
    assert response.status_code == 200
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000"

