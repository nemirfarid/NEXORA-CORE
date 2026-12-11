from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import (
    Application,
    Identity,
    Membership,
    MembershipRole,
    Permission,
    Role,
    RolePermission,
)


def has_permission(
    session: Session,
    principal: AuthenticatedPrincipal,
    application_slug: str,
    permission_code: str,
) -> bool:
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
    return session.scalar(statement) is not None
