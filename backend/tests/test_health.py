from fastapi.testclient import TestClient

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
