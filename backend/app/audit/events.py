import re
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import AuditEvent

REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
ALLOWED_ACTIONS = {"module.created", "module.updated", "module.deleted"}
ALLOWED_METADATA_KEYS = {"module_key", "changed_fields", "reason_code", "approval_reference"}


def sanitize_audit_metadata(metadata: dict[str, Any] | None) -> dict[str, Any]:
    """Allowlist metadata fields; never persist arbitrary request payloads or credentials."""
    safe: dict[str, Any] = {}
    for key, value in (metadata or {}).items():
        if key not in ALLOWED_METADATA_KEYS:
            continue
        if key == "changed_fields" and isinstance(value, list):
            safe[key] = [str(item)[:80] for item in value[:20]]
        elif isinstance(value, str):
            safe[key] = value[:160]
    return safe


class AuditEventRepository:
    """Append-only writes. This repository intentionally has no update/delete methods."""

    def __init__(self, session: Session):
        self.session = session

    def append(
        self,
        *,
        principal: AuthenticatedPrincipal,
        application_id: str,
        action: str,
        resource_type: str,
        resource_id: str,
        request_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> AuditEvent:
        if action not in ALLOWED_ACTIONS:
            raise ValueError("Unsupported audit action")
        if not application_id or len(application_id) > 36:
            raise ValueError("Invalid application scope")
        if not resource_type or len(resource_type) > 100:
            raise ValueError("Invalid audit resource type")
        if not resource_id or len(resource_id) > 120:
            raise ValueError("Invalid audit resource identifier")
        safe_request_id = request_id if request_id and REQUEST_ID_PATTERN.fullmatch(request_id) else None

        if self.session.get_bind().dialect.name == "postgresql":
            self.session.execute(
                text("SELECT set_config('app.current_application_id', :application_id, true)"),
                {"application_id": application_id},
            )

        event = AuditEvent(
            application_id=application_id,
            actor_issuer=principal.issuer,
            actor_subject=principal.subject,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            outcome="success",
            request_id=safe_request_id,
            metadata_json=sanitize_audit_metadata(metadata),
        )
        self.session.add(event)
        self.session.flush()
        return event
