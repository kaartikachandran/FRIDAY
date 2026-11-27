"""Health check API router."""

from fastapi import APIRouter
from app.schemas.common import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="System Health Check")
async def health_check() -> HealthResponse:
    """Returns the operational health and version status of the FRIDAY backend."""
    return HealthResponse(
        application="FRIDAY",
        status="healthy",
        backend="running",
        version="1.0.0",
    )
