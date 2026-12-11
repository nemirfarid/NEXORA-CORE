from dataclasses import dataclass
from functools import lru_cache
from typing import Any

import jwt
from jwt import PyJWKClient

from app.config import Settings


class OIDCConfigurationError(RuntimeError):
    pass


@dataclass(frozen=True)
class AuthenticatedPrincipal:
    issuer: str
    subject: str


@lru_cache(maxsize=16)
def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    """Reuse a JWKS client so its bounded key-set cache survives requests."""
    return PyJWKClient(jwks_url, timeout=5, cache_jwk_set=True, lifespan=300)


def decode_access_token(token: str, settings: Settings) -> AuthenticatedPrincipal:
    if not settings.oidc_issuer or not settings.oidc_audience or not settings.oidc_jwks_url:
        raise OIDCConfigurationError("OIDC is not configured")

    jwks_client = _get_jwks_client(settings.oidc_jwks_url)
    signing_key = jwks_client.get_signing_key_from_jwt(token).key
    claims: dict[str, Any] = jwt.decode(
        token,
        signing_key,
        algorithms=["RS256"],
        issuer=settings.oidc_issuer,
        audience=settings.oidc_audience,
        options={"require": ["exp", "iat", "iss", "aud", "sub"]},
        leeway=30,
    )
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject.strip():
        raise jwt.InvalidTokenError("Token subject is missing")
    return AuthenticatedPrincipal(issuer=settings.oidc_issuer, subject=subject)
