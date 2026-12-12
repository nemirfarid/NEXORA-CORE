from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.abac import ABACAttributes, evaluate_access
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
    rbac_allowed = session.scalar(statement) is not None

    # ABAC is currently enforced for the two implemented CORE registry
    # operations. Other permission families retain their existing RBAC path
    # until their resource attributes and policies are explicitly designed.
    if permission_code not in {"registry:read", "registry:manage"}:
        return rbac_allowed

    application = session.scalar(
        select(Application).where(Application.slug == application_slug)
    )
    identity = session.scalar(
        select(Identity).where(
            Identity.issuer == principal.issuer,
            Identity.subject == principal.subject,
        )
    )
    membership = None
    if application is not None and identity is not None:
        membership = session.scalar(
            select(Membership).where(
                Membership.application_id == application.id,
                Membership.identity_id == identity.id,
            )
        )

    attributes = ABACAttributes(
        application_id=application.id if application is not None else None,
        # The registry collection is the resource boundary at this stage.
        # Individual module rows are additionally constrained by application_id
        # in every repository lookup before they can be read or changed.
        resource_application_id=application.id if application is not None else None,
        identity_active=identity.is_active if identity is not None else None,
        membership_active=membership.is_active if membership is not None else None,
        application_enabled=application.is_enabled if application is not None else None,
        rbac_allowed=rbac_allowed,
    )
    return evaluate_access(
        operation=permission_code,
        attributes=attributes,
    ).allow
