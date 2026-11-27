"""User & preferences Pydantic schemas."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- USER SCHEMAS ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=255)
    role: Optional[str] = Field(None, max_length=100)
    bio: Optional[str] = Field(None, max_length=2000)


class UserResponse(UserBase):
    id: int
    role: Optional[str] = None
    bio: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- USER PREFERENCE SCHEMAS ---
class UserPreferenceBase(BaseModel):
    interests: List[str] = Field(default_factory=list)
    preferred_categories: List[str] = Field(default_factory=list)
    explanation_style: str = "Balanced"
    explanation_depth: str = "Intermediate"
    briefing_cadence: str = "Morning Briefing"
    recommendations_enabled: bool = True
    voice_enabled: bool = True
    notifications_enabled: bool = True


class UserPreferenceUpdate(UserPreferenceBase):
    pass


class UserPreferenceResponse(UserPreferenceBase):
    id: int
    user_id: int
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
