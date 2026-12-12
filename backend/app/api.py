import json
from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.db.models import ApplicationModule
from app.db.session import get_db_session
from app.repositories.application_modules import (
    AccessDeniedError,
    ApplicationScopedModuleRepository,
    ScopedResourceNotFoundError,
)

router = APIRouter(prefix="/applications/{application_slug}/modules", tags=["application registry"])

# Path parameters are validated before any database lookup. The slug rule matches
# the query-parameter rule used by the /core endpoints; module IDs are UUID strings.
ApplicationSlug = Annotated[str, Path(min_length=2, max_length=80, pattern=r"^[a-z][a-z0-9-]*$")]
ModuleId = Annotated[str, Path(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9-]+$")]

_FORBIDDEN_CONFIG_KEY_PARTS = (
    "secret", "password", "credential", "token", "api_key", "apikey",
    "private_key", "privatekey", "passwd", "pwd", "authorization", "cookie", "client_secret",
)


def _validate_safe_config(value: Any, depth: int = 0) -> None:
    if depth > 6:
        raise ValueError("config_json nesting exceeds six levels")
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = str(key).lower().replace("-", "_")
            compact = normalized.replace("_", "")
            if any(
                part in normalized or part.replace("_", "") in compact
                for part in _FORBIDDEN_CONFIG_KEY_PARTS
            ):
                raise ValueError("config_json must not contain credential-like keys")
            _validate_safe_config(child, depth + 1)
    elif isinstance(value, list):
        for child in value:
            _validate_safe_config(child, depth + 1)


class ModuleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    module_key: str = Field(min_length=2, max_length=100, pattern=r"^[a-z][a-z0-9._-]*$")
    display_name: str = Field(min_length=1, max_length=160)
    config_json: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_config_size(self):
        _validate_safe_config(self.config_json)
        if len(json.dumps(self.config_json, ensure_ascii=False).encode("utf-8")) > 16_384:
            raise ValueError("config_json exceeds 16 KiB")
        return self


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    display_name: str | None = Field(default=None, min_length=1, max_length=160)
    is_enabled: bool | None = None
    config_json: dict[str, Any] | None = None

    @model_validator(mode="after")
    def validate_patch(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")
        if self.config_json is not None:
            _validate_safe_config(self.config_json)
            if len(json.dumps(self.config_json, ensure_ascii=False).encode("utf-8")) > 16_384:
                raise ValueError("config_json exceeds 16 KiB")
        return self


class ModuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_key: str
    display_name: str
    is_enabled: bool
    config_json: dict[str, Any]
    created_at: datetime


def _repository_error(exc: Exception) -> HTTPException:
    if isinstance(exc, AccessDeniedError):
        return HTTPException(status_code=403, detail="Permission denied")
    if isinstance(exc, ScopedResourceNotFoundError):
        return HTTPException(status_code=404, detail="Resource not found")
    return HTTPException(status_code=500, detail="Registry operation failed")


def _request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


@router.get("", response_model=list[ModuleRead])
def list_modules(
    application_slug: ApplicationSlug,
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    try:
        return ApplicationScopedModuleRepository(session).list_modules(principal, application_slug)
    except (AccessDeniedError, ScopedResourceNotFoundError) as exc:
        raise _repository_error(exc) from exc


@router.get("/{module_id}", response_model=ModuleRead)
def get_module(
    application_slug: ApplicationSlug,
    module_id: ModuleId,
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    try:
        return ApplicationScopedModuleRepository(session).get_module(principal, application_slug, module_id)
    except (AccessDeniedError, ScopedResourceNotFoundError) as exc:
        raise _repository_error(exc) from exc


@router.post("", response_model=ModuleRead, status_code=status.HTTP_201_CREATED)
def create_module(
    application_slug: ApplicationSlug,
    payload: ModuleCreate,
    request: Request,
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    try:
        module = ApplicationScopedModuleRepository(session).create_module(
            principal=principal,
            application_slug=application_slug,
            module_key=payload.module_key,
            display_name=payload.display_name,
            config_json=payload.config_json,
            request_id=_request_id(request),
        )
        session.commit()
        session.refresh(module)
        return module
    except (AccessDeniedError, ScopedResourceNotFoundError) as exc:
        session.rollback()
        raise _repository_error(exc) from exc
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(status_code=409, detail="Module key already exists") from exc


@router.patch("/{module_id}", response_model=ModuleRead)
def update_module(
    application_slug: ApplicationSlug,
    module_id: ModuleId,
    payload: ModuleUpdate,
    request: Request,
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    changes = payload.model_dump(exclude_unset=True)
    if any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Null values are not accepted")
    try:
        module = ApplicationScopedModuleRepository(session).update_module(
            principal=principal,
            application_slug=application_slug,
            module_id=module_id,
            request_id=_request_id(request),
            **changes,
        )
        session.commit()
        session.refresh(module)
        return module
    except (AccessDeniedError, ScopedResourceNotFoundError) as exc:
        session.rollback()
        raise _repository_error(exc) from exc
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(status_code=409, detail="Module update conflicts with an existing registry entry") from exc


@router.delete("/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_module(
    application_slug: ApplicationSlug,
    module_id: ModuleId,
    request: Request,
    principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    session: Annotated[Session, Depends(get_db_session)],
):
    try:
        ApplicationScopedModuleRepository(session).delete_module(
            principal, application_slug, module_id, request_id=_request_id(request)
        )
        session.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except (AccessDeniedError, ScopedResourceNotFoundError) as exc:
        session.rollback()
        raise _repository_error(exc) from exc
