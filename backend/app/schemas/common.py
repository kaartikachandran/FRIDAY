"""Common Pydantic data schemas and response models."""

from pydantic import BaseModel, Field


class RootResponse(BaseModel):
    """Schema for root endpoint response."""
    message: str = Field(..., example="Welcome to FRIDAY API")
    application: str = Field(..., example="FRIDAY")
    version: str = Field(..., example="1.0.0")
    status: str = Field(..., example="running")


class HealthResponse(BaseModel):
    """Schema for health check endpoint response."""
    application: str = Field(..., example="FRIDAY")
    status: str = Field(..., example="healthy")
    backend: str = Field(..., example="running")
    version: str = Field(..., example="1.0.0")
