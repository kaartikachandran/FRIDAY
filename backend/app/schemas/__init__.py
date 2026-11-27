"""Schemas package exporting all request & response models."""

from app.schemas.common import HealthResponse, RootResponse
from app.schemas.user import (
    UserProfileUpdate,
    UserPreferenceBase,
    UserPreferenceResponse,
    UserPreferenceUpdate,
    UserResponse,
)
from app.schemas.auth import TokenResponse, UserLogin, UserRegister
from app.schemas.article import SavedArticleCreate, SavedArticleResponse
from app.schemas.chat import ChatMessageCreate, ChatMessageResponse

__all__ = [
    "RootResponse",
    "HealthResponse",
    "UserResponse",
    "UserProfileUpdate",
    "UserPreferenceBase",
    "UserPreferenceUpdate",
    "UserPreferenceResponse",
    "UserRegister",
    "UserLogin",
    "TokenResponse",
    "SavedArticleCreate",
    "SavedArticleResponse",
    "ChatMessageCreate",
    "ChatMessageResponse",
]
