"""Authentication request & token schemas."""

from pydantic import BaseModel, EmailStr, Field
from app.schemas.user import UserResponse


class UserRegister(BaseModel):
    """User registration payload."""
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    """User login payload."""
    email: EmailStr
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    """JWT access token response."""
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse
