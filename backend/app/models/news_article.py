"""NewsArticle ORM database model for Stage 10 Global Tech News Collection."""

from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import DateTime, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class NewsArticle(Base):
    """Collected technology news article from RSS feeds or APIs."""
    __tablename__ = "news_articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    headline: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    article_url: Mapped[str] = mapped_column(String(1000), unique=True, index=True, nullable=False)
    normalized_url: Mapped[str] = mapped_column(String(1000), index=True, nullable=False)
    image_url: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)
    source_name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        index=True,
        nullable=False,
    )
    collected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    author: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    source_identifier: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    tags: Mapped[Optional[str]] = mapped_column(Text, default="[]", nullable=True)  # JSON-encoded list of tags

    # Stage 12 Detailed Overview & Comprehensive Report fields
    detailed_overview: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    full_report: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    overview_generated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    overview_status: Mapped[Optional[str]] = mapped_column(String(50), default="pending", nullable=True)

    # Composite indexes for fast dashboard feeds and category filtering
    __table_args__ = (
        Index("ix_news_category_published", "category", "published_at"),
        Index("ix_news_source_published", "source_name", "published_at"),
    )
