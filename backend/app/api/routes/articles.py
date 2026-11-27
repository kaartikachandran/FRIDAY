"""Saved articles API router."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models.saved_article import SavedArticle
from app.models.user import User
from app.schemas.article import SavedArticleCreate, SavedArticleResponse

router = APIRouter(prefix="/articles", tags=["Saved Articles"])


@router.get(
    "/saved",
    response_model=List[SavedArticleResponse],
    summary="Get saved articles for current user",
)
async def get_saved_articles(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[SavedArticleResponse]:
    """Returns all saved/bookmarked articles belonging to the authenticated user."""
    stmt = (
        select(SavedArticle)
        .where(SavedArticle.user_id == current_user.id)
        .order_by(SavedArticle.saved_at.desc())
    )
    articles = db.scalars(stmt).all()
    return [SavedArticleResponse.model_validate(a) for a in articles]


@router.post(
    "/saved",
    response_model=SavedArticleResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save/bookmark an article",
)
async def save_article(
    payload: SavedArticleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedArticleResponse:
    """Saves an article to user bookmarks. Avoids duplicates by article_url."""
    # Check if already saved by this user
    stmt = select(SavedArticle).where(
        SavedArticle.user_id == current_user.id,
        SavedArticle.article_url == payload.article_url,
    )
    existing = db.scalar(stmt)
    if existing:
        return SavedArticleResponse.model_validate(existing)

    article = SavedArticle(
        user_id=current_user.id,
        article_title=payload.article_title.strip(),
        article_url=payload.article_url.strip(),
        source=payload.source.strip(),
        category=payload.category.strip(),
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return SavedArticleResponse.model_validate(article)


@router.delete(
    "/saved/{article_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a saved article",
)
async def delete_saved_article(
    article_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Removes an article from the user's saved list. Ensures cross-user safety."""
    stmt = select(SavedArticle).where(
        SavedArticle.id == article_id,
        SavedArticle.user_id == current_user.id,
    )
    article = db.scalar(stmt)
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved article not found or does not belong to you.",
        )

    db.delete(article)
    db.commit()
    return None
