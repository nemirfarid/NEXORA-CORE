import re
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import AuditEvent

REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
MODULE_KEY_PATTERN = re.compile(r"^[a-z][a-z0-9._-]{1,99}$")
SAFE_CODE_PATTERN = re.compile(r"^[a-z][a-z0-9._-]{0,63}$")
APPROVAL_REFERENCE_PATTERN = re.compile(r"^[A-Za-z0-9._:/-]{1,80}$")
ALLOWED_ACTIONS = {"module.created", "module.updated", "module.deleted"}
ALLOWED_METADATA_KEYS = {"module_key", "changed_fields", "reason_code", "approval_reference"}
ALLOWED_CHANGED_FIELDS = {"module_key", "display_name", "is_enabled", "config_json"}


def sanitize_audit_metadata(metadata: dict[str, Any] | None) -> dict[str, Any]:
    """Keep only typed, bounded identifiers; never stringify arbitrary objects."""
    safe: dict[str, Any] = {}
    for key, value in (metadata or {}).items():
        if key not in ALLOWED_METADATA_KEYS:
            continue
        if key == "module_key":
            if isinstance(value, str) and MODULE_KEY_PATTERN.fullmatch(value):
                safe[key] = value
        elif key == "changed_fields":
            if isinstance(value, list):
                fields = [
                    item for item in value
                    if isinstance(item, str) and item in ALLOWED_CHANGED_FIELDS
                ]
                if fields:
                    safe[key] = list(dict.fromkeys(fields))[:20]
        elif key == "reason_code":
            if isinstance(value, str) and SAFE_CODE_PATTERN.fullmatch(value):
                safe[key] = value
        elif key == "approval_reference":
            if isinstance(value, str) and APPROVAL_REFERENCE_PATTERN.fullmatch(value):
                safe[key] = value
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
