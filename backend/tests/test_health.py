from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def client():
    return TestClient(create_app(Settings(app_env="test")))


def test_liveness_is_available():
    response = client().get("/health/live")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_readiness_is_explicit():
    response = client().get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "checks": {"configuration": "ok"}}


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
    assert response.headers["Cache-Control"] == "no-store"
