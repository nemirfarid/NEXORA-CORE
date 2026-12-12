from typing import Any

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.audit.events import AuditEventRepository
from app.auth.authorization import has_permission
from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import Application, ApplicationModule


class AccessDeniedError(PermissionError):
    pass


class ScopedResourceNotFoundError(LookupError):
    pass


class ApplicationScopedModuleRepository:
    """CRUD for CORE registry metadata, always derived from an authorized app slug."""

    def __init__(self, session: Session):
        self.session = session
        self.audit = AuditEventRepository(session)

    def _authorized_application_id(
        self,
        principal: AuthenticatedPrincipal,
        application_slug: str,
        permission_code: str,
    ) -> str:
        if not has_permission(self.session, principal, application_slug, permission_code):
            raise AccessDeniedError("Application permission denied")
        application_id = self.session.scalar(
            select(Application.id).where(
                Application.slug == application_slug,
                Application.is_enabled.is_(True),
            )
        )
        if application_id is None:
            raise ScopedResourceNotFoundError("Application not found")
        if self.session.get_bind().dialect.name == "postgresql":
            self.session.execute(
                text("SELECT set_config('app.current_application_id', :application_id, true)"),
                {"application_id": application_id},
            )
        return application_id

    def list_modules(
        self, principal: AuthenticatedPrincipal, application_slug: str
    ) -> list[ApplicationModule]:
        application_id = self._authorized_application_id(principal, application_slug, "registry:read")
        statement = (
            select(ApplicationModule)
            .where(ApplicationModule.application_id == application_id)
            .order_by(ApplicationModule.module_key)
        )
        return list(self.session.scalars(statement).all())

    def get_module(
        self, principal: AuthenticatedPrincipal, application_slug: str, module_id: str
    ) -> ApplicationModule:
        application_id = self._authorized_application_id(principal, application_slug, "registry:read")
        module = self.session.scalar(
            select(ApplicationModule).where(
                ApplicationModule.id == module_id,
                ApplicationModule.application_id == application_id,
            )
        )
        if module is None:
            raise ScopedResourceNotFoundError("Module not found")
        return module

    def create_module(
        self,
        principal: AuthenticatedPrincipal,
        application_slug: str,
        module_key: str,
        display_name: str,
        config_json: dict[str, Any] | None = None,
        request_id: str | None = None,
    ) -> ApplicationModule:
        application_id = self._authorized_application_id(principal, application_slug, "registry:manage")
        module = ApplicationModule(
            application_id=application_id,
            module_key=module_key,
            display_name=display_name,
            config_json=config_json or {},
        )
        self.session.add(module)
        self.session.flush()
        self.audit.append(
            principal=principal,
            application_id=application_id,
            action="module.created",
            resource_type="application_module",
            resource_id=module.id,
            request_id=request_id,
            metadata={"module_key": module.module_key, "changed_fields": ["module_key", "display_name"]},
        )
        return module

    def update_module(
        self,
        principal: AuthenticatedPrincipal,
        application_slug: str,
        module_id: str,
        *,
        display_name: str | None = None,
        is_enabled: bool | None = None,
        config_json: dict[str, Any] | None = None,
        request_id: str | None = None,
    ) -> ApplicationModule:
        application_id = self._authorized_application_id(principal, application_slug, "registry:manage")
        module = self.session.scalar(
            select(ApplicationModule).where(
                ApplicationModule.id == module_id,
                ApplicationModule.application_id == application_id,
            )
        )
        if module is None:
            raise ScopedResourceNotFoundError("Module not found")
        changed_fields: list[str] = []
        if display_name is not None:
            module.display_name = display_name
            changed_fields.append("display_name")
        if is_enabled is not None:
            module.is_enabled = is_enabled
            changed_fields.append("is_enabled")
        if config_json is not None:
            module.config_json = config_json
            changed_fields.append("config_json")
        if changed_fields:
            self.session.flush()
            self.audit.append(
                principal=principal,
                application_id=application_id,
                action="module.updated",
                resource_type="application_module",
                resource_id=module.id,
                request_id=request_id,
                metadata={"module_key": module.module_key, "changed_fields": changed_fields},
            )
        return module

    def delete_module(
        self,
        principal: AuthenticatedPrincipal,
        application_slug: str,
        module_id: str,
        request_id: str | None = None,
    ) -> None:
        application_id = self._authorized_application_id(principal, application_slug, "registry:manage")
        module = self.session.scalar(
            select(ApplicationModule).where(
                ApplicationModule.id == module_id,
                ApplicationModule.application_id == application_id,
            )
        )
        if module is None:
            raise ScopedResourceNotFoundError("Module not found")
        self.audit.append(
            principal=principal,
            application_id=application_id,
            action="module.deleted",
            resource_type="application_module",
            resource_id=module.id,
            request_id=request_id,
            metadata={"module_key": module.module_key, "changed_fields": []},
        )
        self.session.delete(module)
        self.session.flush()
