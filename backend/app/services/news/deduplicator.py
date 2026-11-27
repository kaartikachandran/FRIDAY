"""Deduplication and headline similarity detection."""

import re
from typing import Set
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.news_article import NewsArticle
from app.services.news.normalizer import normalize_url


def clean_headline_for_comparison(headline: str) -> str:
    """Strips punctuation, stop words, and normalizes headline for conservative duplicate comparison."""
    clean = re.sub(r"[^\w\s]", "", headline.lower())
    words = [w for w in clean.split() if len(w) > 2 and w not in {"the", "and", "for", "with", "from", "that", "this"}]
    return " ".join(words)


def is_duplicate(
    article_url: str,
    headline: str,
    db: Session,
    seen_urls_in_batch: Set[str],
) -> bool:
    """Checks whether an article already exists by normalized URL or identical normalized headline."""
    norm_url = normalize_url(article_url)

    # 1. Check in-memory batch set
    if norm_url in seen_urls_in_batch:
        return True

    # 2. Check exact URL in database
    stmt = select(NewsArticle.id).where(
        (NewsArticle.article_url == article_url) | (NewsArticle.normalized_url == norm_url)
    )
    if db.scalar(stmt) is not None:
        seen_urls_in_batch.add(norm_url)
        return True

    # 3. Check for identical headline published recently (conservative match)
    clean_title = clean_headline_for_comparison(headline)
    if len(clean_title) >= 15:
        headline_stmt = select(NewsArticle.headline).order_by(NewsArticle.published_at.desc()).limit(100)
        recent_headlines = db.scalars(headline_stmt).all()
        for prev in recent_headlines:
            if clean_headline_for_comparison(prev) == clean_title:
                return True

    seen_urls_in_batch.add(norm_url)
    return False
