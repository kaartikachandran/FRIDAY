"""UserPreference ORM database model."""

from datetime import datetime, timezone
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.user import User


class UserPreference(Base):
    """Personalization and onboarding preferences model."""
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    interests: Mapped[str] = mapped_column(Text, default="[]", nullable=False)  # Stored as JSON string
    preferred_categories: Mapped[str] = mapped_column(Text, default="[]", nullable=False)  # Stored as JSON string
    explanation_style: Mapped[str] = mapped_column(String(50), default="Balanced", nullable=False)
    explanation_depth: Mapped[str] = mapped_column(String(50), default="Intermediate", nullable=False)
    briefing_cadence: Mapped[str] = mapped_column(String(50), default="Morning Briefing", nullable=False)
    recommendations_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    voice_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="preferences")
