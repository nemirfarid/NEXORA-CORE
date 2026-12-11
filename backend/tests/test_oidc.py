import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from app.auth.oidc import OIDCConfigurationError, _get_jwks_client, decode_access_token
from app.config import Settings


@pytest.fixture(autouse=True)
def clear_jwks_client_cache():
    _get_jwks_client.cache_clear()
    yield
    _get_jwks_client.cache_clear()


class FakeSigningKey:
    def __init__(self, key):
        self.key = key


class FakeJWKClient:
    def __init__(self, key):
        self.key = key

    def get_signing_key_from_jwt(self, _token):
        return FakeSigningKey(self.key)


def test_decode_access_token_verifies_signature_and_claims(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(public_key),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": "subject-abc",
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )

    principal = decode_access_token(token, settings)
    assert principal.issuer == settings.oidc_issuer
    assert principal.subject == "subject-abc"


def test_jwks_client_is_reused_for_same_provider(monkeypatch):
    created = []

    def factory(url, timeout, cache_jwk_set, lifespan):
        client = object()
        created.append((url, client))
        return client

    monkeypatch.setattr("app.auth.oidc.PyJWKClient", factory)
    first = _get_jwks_client("https://identity.example.dz/jwks")
    second = _get_jwks_client("https://identity.example.dz/jwks")
    other = _get_jwks_client("https://other.example.dz/jwks")

    assert first is second
    assert first is not other
    assert len(created) == 2


def test_decode_access_token_rejects_wrong_audience(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": "another-api",
            "sub": "subject-abc",
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )

    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(token, settings)


def test_decode_access_token_requires_oidc_configuration():
    settings = Settings(app_env="test")
    with pytest.raises(OIDCConfigurationError):
        decode_access_token("token", settings)


def test_current_identity_endpoint_returns_only_verified_identity(monkeypatch, tmp_path):
    from fastapi.testclient import TestClient

    from app.main import create_app

    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{(tmp_path / 'api.sqlite').as_posix()}",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": "verified-subject",
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )
    with TestClient(create_app(settings)) as client:
        response = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json() == {
        "authenticated": True,
        "issuer": "https://identity.example.dz/issuer",
        "subject": "verified-subject",
    }


@pytest.mark.parametrize(
    ("claim_changes", "expected_error"),
    [
        ({"iss": "https://attacker.example/issuer"}, jwt.InvalidIssuerError),
        ({"exp": int(time.time()) - 60}, jwt.ExpiredSignatureError),
        ({"exp": None}, jwt.MissingRequiredClaimError),
        ({"iat": None}, jwt.MissingRequiredClaimError),
        ({"sub": None}, jwt.MissingRequiredClaimError),
    ],
)
def test_decode_access_token_rejects_invalid_required_claims(
    monkeypatch, claim_changes, expected_error
):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    claims = {
        "iss": settings.oidc_issuer,
        "aud": settings.oidc_audience,
        "sub": "subject-abc",
        "iat": now,
        "exp": now + 300,
    }
    claims.update(claim_changes)
    claims = {key: value for key, value in claims.items() if value is not None}
    token = jwt.encode(claims, private_key, algorithm="RS256")

    with pytest.raises(expected_error):
        decode_access_token(token, settings)


def test_decode_access_token_rejects_non_rs256_algorithm(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": "subject-abc",
            "iat": now,
            "exp": now + 300,
        },
        "not-a-valid-rsa-key-material-with-32-bytes-minimum",
        algorithm="HS256",
    )

    with pytest.raises(jwt.InvalidAlgorithmError):
        decode_access_token(token, settings)


def test_decode_access_token_rejects_oversized_input_before_jwks_lookup(monkeypatch):
    from app.auth.oidc import MAX_ACCESS_TOKEN_LENGTH

    def unexpected_lookup(*_args, **_kwargs):
        raise AssertionError("Oversized token must be rejected before JWKS lookup")

    monkeypatch.setattr("app.auth.oidc.PyJWKClient", unexpected_lookup)
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )

    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token("x" * (MAX_ACCESS_TOKEN_LENGTH + 1), settings)


def test_decode_access_token_rejects_whitespace_before_jwks_lookup(monkeypatch):
    def unexpected_lookup(*_args, **_kwargs):
        raise AssertionError("Malformed token must be rejected before JWKS lookup")

    monkeypatch.setattr("app.auth.oidc.PyJWKClient", unexpected_lookup)
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )

    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token("header. payload.signature", settings)


@pytest.mark.parametrize("subject", ["", " subject", "subject ", "sujet-é", "s" * 256])
def test_decode_access_token_rejects_invalid_oidc_subject(monkeypatch, subject):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": subject,
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )

    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(token, settings)


@pytest.mark.parametrize("subject", [123, True, ["subject"], {"value": "subject"}])
def test_decode_access_token_rejects_non_string_subject_claims(monkeypatch, subject):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": subject,
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )

    with pytest.raises(jwt.InvalidTokenError, match="Token subject is invalid"):
        decode_access_token(token, settings)


def test_decode_access_token_accepts_maximum_length_oidc_subject(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        "app.auth.oidc.PyJWKClient",
        lambda _url, timeout, cache_jwk_set, lifespan: FakeJWKClient(private_key.public_key()),
    )
    settings = Settings(
        app_env="test",
        oidc_issuer="https://identity.example.dz/issuer",
        oidc_audience="nexora-core-api",
        oidc_jwks_url="https://identity.example.dz/jwks",
    )
    subject = "s" * 255
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": settings.oidc_issuer,
            "aud": settings.oidc_audience,
            "sub": subject,
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
    )

    principal = decode_access_token(token, settings)
    assert principal.subject == subject
