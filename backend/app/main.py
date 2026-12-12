import logging
import re
import uuid
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.auth.dependencies import get_current_principal
from app.auth.oidc import AuthenticatedPrincipal
from app.config import Settings, get_settings
from app.db.session import build_engine, build_session_factory
from app.api import router as registry_router
from app.context_api import router as core_context_router

REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
logger = logging.getLogger("nexora.api")


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or get_settings()
    engine = build_engine(config)

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        logging.basicConfig(
            level=getattr(logging, config.log_level),
            format="%(asctime)s %(levelname)s %(name)s %(message)s",
        )
        yield
        engine.dispose()

    application = FastAPI(
        title=config.app_name,
        version=config.app_version,
        docs_url="/docs" if config.app_env != "production" else None,
        redoc_url=None,
        openapi_url="/openapi.json" if config.app_env != "production" else None,
        lifespan=lifespan,
    )
    application.state.engine = engine
    application.state.session_factory = build_session_factory(engine)
    application.state.settings = config

    application.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "HEAD", "OPTIONS", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-Request-ID", "Authorization"],
        expose_headers=["X-Request-ID"],
    )

    @application.middleware("http")
    async def request_context(request: Request, call_next):
        supplied_id = request.headers.get("X-Request-ID", "")
        request_id = supplied_id if REQUEST_ID_PATTERN.fullmatch(supplied_id) else str(uuid.uuid4())
        request.state.request_id = request_id
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("Unhandled request failure request_id=%s", request_id)
            response = JSONResponse(
                status_code=500,
                content={
                    "error": {
                        "code": "INTERNAL_ERROR",
                        "message": "An unexpected error occurred.",
                        "request_id": request_id,
                    }
                },
            )
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Cache-Control"] = "no-store"
        if config.app_env == "production":
            # HTTPS is terminated in front of the API in production; tell browsers
            # to keep using HTTPS for this host. No includeSubDomains/preload on purpose.
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        return response

    application.include_router(registry_router, prefix=config.api_v1_prefix)
    application.include_router(core_context_router, prefix=config.api_v1_prefix)

    @application.get("/health/live", tags=["health"])
    async def liveness():
        return {"status": "ok", "service": "nexora-core-api"}

    @application.get("/health/ready", tags=["health"])
    def readiness():
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
        except Exception:
            logger.exception("Database readiness check failed")
            return JSONResponse(
                status_code=503,
                content={"status": "not_ready", "checks": {"database": "error"}},
            )
        return {"status": "ready", "checks": {"database": "ok"}}

    @application.get(f"{config.api_v1_prefix}/health", tags=["health"])
    async def versioned_health():
        return {
            "status": "ok",
            "service": "nexora-core-api",
            "version": config.app_version,
            "environment": config.app_env,
        }

    @application.get(f"{config.api_v1_prefix}/me", tags=["identity"])
    def current_identity(
        principal: Annotated[AuthenticatedPrincipal, Depends(get_current_principal)],
    ):
        return {
            "authenticated": True,
            "issuer": principal.issuer,
            "subject": principal.subject,
        }

    return application


app = create_app()
