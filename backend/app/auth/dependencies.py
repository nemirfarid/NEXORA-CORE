from collections.abc import Callable, Generator
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClientConnectionError
from sqlalchemy.orm import Session

from app.auth.authorization import has_permission
from app.auth.oidc import AuthenticatedPrincipal, OIDCConfigurationError, decode_access_token
from app.db.session import get_db_session

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_principal(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> AuthenticatedPrincipal:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Bearer access token required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        return decode_access_token(credentials.credentials, request.app.state.settings)
    except OIDCConfigurationError as exc:
        raise HTTPException(status_code=503, detail="Identity provider is not configured") from exc
    except PyJWKClientConnectionError as exc:
        raise HTTPException(status_code=503, detail="Identity provider is temporarily unavailable") from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid access token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def require_permission(application_slug: str, permission_code: str) -> Callable:
    def permission_dependency(
        principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
        session: Annotated[Session, Depends(get_db_session)],
    ) -> AuthenticatedPrincipal:
        if not has_permission(session, principal, application_slug, permission_code):
            raise HTTPException(status_code=403, detail="Permission denied")
        return principal

    return permission_dependency
