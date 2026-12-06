import logging
import time
from collections.abc import Awaitable, Callable
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Request, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import register_error_handlers
from app.modules.auth.router import router as auth_router
from app.modules.categories.router import router as categories_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.hierarchy.router import router as hierarchy_router
from app.modules.projects.router import router as projects_router
from app.modules.tasks.router import router as tasks_router

API_PREFIX = "/api/v1"

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
request_logger = logging.getLogger("mytrack.request")

health_router = APIRouter(tags=["health"])


@health_router.get("/health")
def health(db: Annotated[Session, Depends(get_db)]) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


def create_app() -> FastAPI:
    app = FastAPI(title="MyTrack API", version="1.0.0")
    register_error_handlers(app)

    @app.middleware("http")
    async def log_requests(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        started = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - started) * 1000
        request_logger.info(
            "%s %s %s %.1fms", request.method, request.url.path, response.status_code, duration_ms
        )
        return response

    app.include_router(health_router, prefix=API_PREFIX)
    for router in (
        auth_router,
        projects_router,
        categories_router,
        hierarchy_router,
        tasks_router,
        dashboard_router,
    ):
        app.include_router(router, prefix=API_PREFIX)
    return app


app = create_app()
