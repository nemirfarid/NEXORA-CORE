from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.auth.authorization import has_permission
from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import Application, ApplicationModule, Identity, Membership
from app.db.session import get_db_session

router = APIRouter(prefix="/core", tags=["core context"])


@router.get("/context")
def read_core_context(
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    """Return the caller's identity and active memberships, with permission-gated registry counts.

    This endpoint never provisions identities, grants roles, or reads application
    business data. An authenticated but unprovisioned subject receives an empty
    membership list and remains unauthorized for app-scoped operations.
    """
    identity = session.scalar(
        select(Identity).where(
            Identity.issuer == principal.issuer,
            Identity.subject == principal.subject,
        )
    )

    if identity is None:
        return {
            "contract_version": "nexora.core.context.v1",
            "principal": {"issuer": principal.issuer, "subject": principal.subject},
            "identity": {"registered": False, "active": False},
            "applications": [],
        }

    memberships = session.execute(
        select(Application.id, Application.slug, Application.name)
        .join(Membership, Membership.application_id == Application.id)
        .where(
            Membership.identity_id == identity.id,
            Membership.is_active.is_(True),
            Application.is_enabled.is_(True),
        )
        .order_by(Application.slug)
    ).all() if identity.is_active else []

    applications = []
    for application_id, slug, name in memberships:
        module_count = None
        if has_permission(session, principal, slug, "registry:read"):
            # RLS requires an explicit transaction-local scope even for a
            # permission-authorized aggregate read. SET LOCAL resets on commit.
            if session.get_bind().dialect.name == "postgresql":
                session.execute(
                    text("SELECT set_config('app.current_application_id', :application_id, true)"),
                    {"application_id": application_id},
                )
            module_count = session.scalar(
                select(func.count(ApplicationModule.id)).where(
                    ApplicationModule.application_id == application_id
                )
            )
        applications.append({
            "slug": slug,
            "name": name,
            "membership_active": True,
            "module_count": module_count,
        })

    return {
        "contract_version": "nexora.core.context.v1",
        "principal": {"issuer": principal.issuer, "subject": principal.subject},
        "identity": {"registered": True, "active": identity.is_active},
        "applications": applications,
    }
