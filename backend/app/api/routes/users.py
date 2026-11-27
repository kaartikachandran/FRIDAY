"""Users and preferences API router."""

import json
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.models.user_preference import UserPreference
from app.schemas.user import (
    UserProfileUpdate,
    UserPreferenceResponse,
    UserPreferenceUpdate,
    UserResponse,
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    response_model=UserResponse,
    summary="View authenticated user profile",
)
async def get_profile(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Retrieves the profile of the authenticated user."""
    return UserResponse.model_validate(current_user)


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Update authenticated user profile",
)
async def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Updates the full name, role headline, or bio of the authenticated user."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.role is not None:
        current_user.role = payload.role.strip()
    if payload.bio is not None:
        current_user.bio = payload.bio.strip()

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.get(
    "/me/preferences",
    response_model=UserPreferenceResponse,
    summary="Get user personalization preferences",
)
async def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPreferenceResponse:
    """Retrieves or creates default personalization settings for the user."""
    pref = current_user.preferences
    if not pref:
        pref = UserPreference(
            user_id=current_user.id,
            interests=json.dumps(["Artificial Intelligence", "Semiconductors and Chips", "Cybersecurity"]),
            preferred_categories=json.dumps(["Artificial Intelligence", "Semiconductors and Chips"]),
        )
        db.add(pref)
        db.commit()
        db.refresh(pref)

    interests_list = json.loads(pref.interests) if pref.interests else []
    cats_list = json.loads(pref.preferred_categories) if pref.preferred_categories else []

    return UserPreferenceResponse(
        id=pref.id,
        user_id=pref.user_id,
        interests=interests_list,
        preferred_categories=cats_list,
        explanation_style=pref.explanation_style,
        explanation_depth=pref.explanation_depth,
        briefing_cadence=pref.briefing_cadence,
        recommendations_enabled=pref.recommendations_enabled,
        voice_enabled=pref.voice_enabled,
        notifications_enabled=pref.notifications_enabled,
        updated_at=pref.updated_at,
    )


@router.put(
    "/me/preferences",
    response_model=UserPreferenceResponse,
    summary="Update user personalization preferences",
)
async def update_preferences(
    payload: UserPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPreferenceResponse:
    """Updates user interests, explanation styles, and notification toggles."""
    pref = current_user.preferences
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)

    pref.interests = json.dumps(payload.interests)
    pref.preferred_categories = json.dumps(payload.preferred_categories)
    pref.explanation_style = payload.explanation_style
    pref.explanation_depth = payload.explanation_depth
    pref.briefing_cadence = payload.briefing_cadence
    pref.recommendations_enabled = payload.recommendations_enabled
    pref.voice_enabled = payload.voice_enabled
    pref.notifications_enabled = payload.notifications_enabled

    db.commit()
    db.refresh(pref)

    return UserPreferenceResponse(
        id=pref.id,
        user_id=pref.user_id,
        interests=payload.interests,
        preferred_categories=payload.preferred_categories,
        explanation_style=pref.explanation_style,
        explanation_depth=pref.explanation_depth,
        briefing_cadence=pref.briefing_cadence,
        recommendations_enabled=pref.recommendations_enabled,
        voice_enabled=pref.voice_enabled,
        notifications_enabled=pref.notifications_enabled,
        updated_at=pref.updated_at,
    )
