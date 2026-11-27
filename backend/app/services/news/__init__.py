"""News services package."""

from app.services.news.collector import news_collector, NewsCollectorEngine
from app.services.news.categorizer import categorize_article
from app.services.news.normalizer import normalize_url, sanitize_text
from app.services.news.deduplicator import is_duplicate

__all__ = [
    "news_collector",
    "NewsCollectorEngine",
    "categorize_article",
    "normalize_url",
    "sanitize_text",
    "is_duplicate",
]
