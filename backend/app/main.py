"""FRIDAY FastAPI Application Entry Point.

Builds the FastAPI application with CORS middleware, automatic database table
creation, root status endpoint, and modular routers for auth, users, articles, and chat.
"""

from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import (
    ai_router,
    articles_router,
    auth_router,
    chat_router,
    health_router,
    news_router,
    users_router,
)
from app.config import (
    APP_DESCRIPTION,
    APP_NAME,
    APP_VERSION,
    CORS_ORIGINS,
    ENABLE_NEWS_SCHEDULER,
    NEWS_COLLECTION_INTERVAL_SECONDS,
    PROJECT_ROOT,
)
from app.database.base import Base
from app.database.connection import engine
from app.database.migrations import run_schema_upgrades
# Import models to ensure they register on Base metadata before create_all
import app.models  # noqa: F401
from app.schemas.common import RootResponse
from app.services.news.collector import news_collector


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: creates database tables, runs upgrades, and starts background news scheduler."""
    import app.models  # noqa: F401
    run_schema_upgrades(engine)

    # Start automated background news collector loop (Stage 10) if enabled
    if ENABLE_NEWS_SCHEDULER:
        await news_collector.start_scheduler(interval_seconds=NEWS_COLLECTION_INTERVAL_SECONDS)

    yield

    # Clean shutdown of scheduler
    if ENABLE_NEWS_SCHEDULER:
        news_collector.stop_scheduler()


def create_app() -> FastAPI:
    """Factory function to build and configure the FastAPI application."""
    app = FastAPI(
        title=APP_NAME,
        version=APP_VERSION,
        description=APP_DESCRIPTION,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # Configure CORS for local development (supports localhost, 127.0.0.1, Live Server & file origin)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD"],
        allow_headers=["*"],
    )

    # Include API Routers under /api prefix
    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(users_router, prefix="/api")
    app.include_router(articles_router, prefix="/api")
    app.include_router(chat_router, prefix="/api")
    app.include_router(news_router, prefix="/api")
    app.include_router(ai_router, prefix="/api")

    # API Root Status Endpoint
    @app.get("/api", response_model=RootResponse, tags=["General"], summary="Root API Status Endpoint")
    async def api_root() -> RootResponse:
        """Returns the basic welcome status and application version."""
        return RootResponse(
            message="Welcome to FRIDAY API",
            application="FRIDAY",
            version="1.0.0",
            status="running",
        )

    # Temporarily disable direct access to frontend login & registration pages (public access mode)
    @app.get("/pages/login.html", include_in_schema=False)
    @app.get("/pages/register.html", include_in_schema=False)
    async def disable_auth_pages() -> RedirectResponse:
        return RedirectResponse(url="/pages/dashboard.html", status_code=status.HTTP_307_TEMPORARY_REDIRECT)

    # Mount Frontend Static Directory (Render unified deployment)
    frontend_dir = PROJECT_ROOT / "frontend"
    if frontend_dir.is_dir():
        app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
    else:
        # Fallback root endpoint when frontend folder is not present
        @app.get("/", response_model=RootResponse, tags=["General"], summary="Root Status Endpoint")
        async def root() -> RootResponse:
            return RootResponse(
                message="Welcome to FRIDAY API",
                application="FRIDAY",
                version="1.0.0",
                status="running",
            )

    return app


# Application instance for Uvicorn
app = create_app()
