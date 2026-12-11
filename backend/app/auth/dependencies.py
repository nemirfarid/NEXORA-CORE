from collections.abc import Callable, Generator
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClientConnectionError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.oidc import AuthenticatedPrincipal, OIDCConfigurationError, decode_access_token
from app.db.models import (
    Application,
    Identity,
    Membership,
    MembershipRole,
    Permission,
    Role,
    RolePermission,
)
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
        statement = (
            select(Permission.id)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .join(Role, Role.id == RolePermission.role_id)
            .join(MembershipRole, MembershipRole.role_id == Role.id)
            .join(Membership, Membership.id == MembershipRole.membership_id)
            .join(Identity, Identity.id == Membership.identity_id)
            .join(Application, Application.id == Membership.application_id)
            .where(
                Identity.issuer == principal.issuer,
                Identity.subject == principal.subject,
                Identity.is_active.is_(True),
                Membership.is_active.is_(True),
                Application.slug == application_slug,
                Application.is_enabled.is_(True),
                Permission.code == permission_code,
            )
            .limit(1)
        )
        if session.scalar(statement) is None:
            raise HTTPException(status_code=403, detail="Permission denied")
        return principal

    return permission_dependency
