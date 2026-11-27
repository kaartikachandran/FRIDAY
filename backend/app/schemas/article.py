"""Saved article schemas."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class SavedArticleCreate(BaseModel):
    article_title: str = Field(..., min_length=1, max_length=500)
    article_url: str = Field(..., min_length=1, max_length=1000)
    source: str = Field(..., min_length=1, max_length=255)
    category: str = Field(..., min_length=1, max_length=100)


class SavedArticleResponse(SavedArticleCreate):
    id: int
    user_id: int
    saved_at: datetime

    model_config = ConfigDict(from_attributes=True)
