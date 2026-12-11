from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import Application, Identity, Membership
from app.db.session import get_db_session

router = APIRouter(prefix="/core", tags=["core context"])


@router.get("/context")
def read_core_context(
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    """Return only the caller's registered CORE identity and active app memberships.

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
        select(Application.slug, Application.name)
        .join(Membership, Membership.application_id == Application.id)
        .where(
            Membership.identity_id == identity.id,
            Membership.is_active.is_(True),
            Application.is_enabled.is_(True),
        )
        .order_by(Application.slug)
    ).all() if identity.is_active else []

    return {
        "contract_version": "nexora.core.context.v1",
        "principal": {"issuer": principal.issuer, "subject": principal.subject},
        "identity": {"registered": True, "active": identity.is_active},
        "applications": [
            {"slug": slug, "name": name, "membership_active": True}
            for slug, name in memberships
        ],
    }
