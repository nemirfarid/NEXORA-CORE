from dataclasses import dataclass
from functools import lru_cache
from typing import Any

import jwt
from jwt import PyJWKClient

from app.config import Settings

MAX_ACCESS_TOKEN_LENGTH = 16 * 1024
MAX_OIDC_SUBJECT_LENGTH = 255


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

    # Bound untrusted header input before parsing it or making a JWKS network request.
    if not isinstance(token, str) or not token or len(token) > MAX_ACCESS_TOKEN_LENGTH:
        raise jwt.InvalidTokenError("Access token is empty or exceeds the accepted size")
    if any(char.isspace() for char in token):
        raise jwt.InvalidTokenError("Access token contains whitespace")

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
    if (
        not isinstance(subject, str)
        or not subject
        or len(subject) > MAX_OIDC_SUBJECT_LENGTH
        or not subject.isascii()
        or not subject.isprintable()
        or subject != subject.strip()
    ):
        raise jwt.InvalidTokenError("Token subject is invalid")
    return AuthenticatedPrincipal(issuer=settings.oidc_issuer, subject=subject)
