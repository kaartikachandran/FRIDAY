"""News article and collection status Pydantic schemas (Stage 10)."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class NewsArticleResponse(BaseModel):
    """Clean public schema for collected news article."""
    id: int
    headline: str
    description: Optional[str] = None
    article_url: str
    image_url: Optional[str] = None
    source_name: str
    category: str
    published_at: datetime
    collected_at: datetime
    author: Optional[str] = None
    tags: Optional[str] = None
    detailed_overview: Optional[str] = None
    full_report: Optional[str] = None
    overview_status: Optional[str] = "ready"
    overview_generated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class NewsListResponse(BaseModel):
    """Paginated list of news articles."""
    total: int
    page: int
    limit: int
    total_pages: int = 1
    has_more: bool = False
    view: str = "latest"
    articles: List[NewsArticleResponse]


class NewsCompanyItem(BaseModel):
    name: str
    slug: str
    article_count: int


class NewsCategoryItem(BaseModel):
    name: str
    slug: str
    article_count: int


class NewsSourceItem(BaseModel):
    name: str
    type: str
    status: str
    url: Optional[str] = None


class CollectionStatusResponse(BaseModel):
    is_collecting: bool
    last_collection_time: Optional[str] = None
    total_configured_sources: int
    latest_stats: Dict[str, Any]
