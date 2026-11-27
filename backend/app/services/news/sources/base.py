"""Data models for raw incoming news items before database insertion."""

from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class RawNewsItem:
    """Standardized intermediate item produced by any source adapter."""
    headline: str
    article_url: str
    source_name: str
    published_at: datetime
    description: Optional[str] = None
    image_url: Optional[str] = None
    author: Optional[str] = None
    source_identifier: Optional[str] = None
    source_category_hint: Optional[str] = None
