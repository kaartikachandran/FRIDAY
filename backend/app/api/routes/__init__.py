"""API Routes Package."""

from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.users import router as users_router
from app.api.routes.articles import router as articles_router
from app.api.routes.chat import router as chat_router
from app.api.routes.news import router as news_router
from app.api.routes.ai import router as ai_router

__all__ = [
    "health_router",
    "auth_router",
    "users_router",
    "articles_router",
    "chat_router",
    "news_router",
    "ai_router",
]
