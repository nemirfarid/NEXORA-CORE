from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.auth.authorization import has_permission
from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import Application, ApplicationModule, AuditEvent, Identity, Membership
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


@router.get("/registry")
def read_core_registry(
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    """Return minimal registry metadata for applications the caller may read.

    The response deliberately excludes config_json and all application business data.
    Every module query is scoped to one authorized application before touching RLS data.
    """
    identity = session.scalar(
        select(Identity).where(
            Identity.issuer == principal.issuer,
            Identity.subject == principal.subject,
        )
    )
    if identity is None or not identity.is_active:
        return {
            "contract_version": "nexora.core.registry.v1",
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
    ).all()

    applications = []
    for application_id, slug, name in memberships:
        if not has_permission(session, principal, slug, "registry:read"):
            continue
        if session.get_bind().dialect.name == "postgresql":
            session.execute(
                text("SELECT set_config('app.current_application_id', :application_id, true)"),
                {"application_id": application_id},
            )
        modules = session.execute(
            select(
                ApplicationModule.id,
                ApplicationModule.module_key,
                ApplicationModule.display_name,
                ApplicationModule.is_enabled,
                ApplicationModule.created_at,
            )
            .where(ApplicationModule.application_id == application_id)
            .order_by(ApplicationModule.module_key)
        ).all()
        applications.append({
            "id": application_id,
            "slug": slug,
            "name": name,
            "module_count": len(modules),
            "modules": [
                {
                    "id": module_id,
                    "module_key": module_key,
                    "display_name": display_name,
                    "is_enabled": is_enabled,
                    "created_at": created_at.isoformat() if created_at else None,
                }
                for module_id, module_key, display_name, is_enabled, created_at in modules
            ],
        })

    return {
        "contract_version": "nexora.core.registry.v1",
        "applications": applications,
    }


@router.get("/audit-events")
def read_core_audit_events(
    application_slug: Annotated[str, Query(min_length=2, max_length=80, pattern=r"^[a-z][a-z0-9-]*$")],
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
):
    """Read a bounded, application-scoped audit stream for authorized members."""
    if not has_permission(session, principal, application_slug, "audit:read"):
        raise HTTPException(status_code=403, detail="Permission denied")

    application_id = session.scalar(
        select(Application.id).where(
            Application.slug == application_slug,
            Application.is_enabled.is_(True),
        )
    )
    if application_id is None:
        raise HTTPException(status_code=404, detail="Application not found")

    if session.get_bind().dialect.name == "postgresql":
        session.execute(
            text("SELECT set_config('app.current_application_id', :application_id, true)"),
            {"application_id": application_id},
        )

    events = session.execute(
        select(AuditEvent)
        .where(AuditEvent.application_id == application_id)
        .order_by(AuditEvent.occurred_at.desc(), AuditEvent.id.desc())
        .limit(limit)
    ).scalars().all()

    return {
        "contract_version": "nexora.core.audit.v1",
        "application_slug": application_slug,
        "events": [
            {
                "id": event.id,
                "action": event.action,
                "resource_type": event.resource_type,
                "resource_id": event.resource_id,
                "outcome": event.outcome,
                "actor_subject": event.actor_subject,
                "request_id": event.request_id,
                "metadata": event.metadata_json,
                "occurred_at": event.occurred_at.isoformat() if event.occurred_at else None,
            }
            for event in events
        ],
    }
