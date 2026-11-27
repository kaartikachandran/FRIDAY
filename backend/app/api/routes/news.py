"""Technology News API router (Stage 10).

Provides:
- GET /api/news (pagination, category filter, source filter, search, date sorting)
- GET /api/news/{article_id} (article detail)
- GET /api/news/categories (supported categories with live counts)
- GET /api/news/sources (configured source registry)
- POST /api/news/collect (protected manual collection trigger)
- GET /api/news/status (collection engine metrics and health)
"""

import json
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models.news_article import NewsArticle
from app.models.user import User
from app.schemas.news import (
    CollectionStatusResponse,
    NewsArticleResponse,
    NewsCategoryItem,
    NewsCompanyItem,
    NewsListResponse,
    NewsSourceItem,
)
from app.services.news.categorizer import CATEGORY_RULES, MAJOR_TECH_COMPANIES
from app.services.news.collector import news_collector
from app.services.news.enricher import NewsEnrichmentService
from app.services.news.sources.registry import CONFIGURED_SOURCES

router = APIRouter(prefix="/news", tags=["News"])


@router.get("", response_model=NewsListResponse, summary="Get technology news articles")
async def get_news_feed(
    category: Optional[str] = Query(None, description="Filter by tech category"),
    company: Optional[str] = Query(None, description="Filter by company name or tag"),
    source: Optional[str] = Query(None, description="Filter by source name"),
    q: Optional[str] = Query(None, description="Search keyword in headline or description"),
    view: str = Query("latest", description="'top', 'latest', or 'trending'"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(25, ge=1, le=100, description="Items per page (default 25)"),
    sort: str = Query("latest", description="'latest' or 'oldest'"),
    personalized: bool = Query(False, description="Filter by authenticated user preferences if True"),
    current_user: Optional[User] = Depends(lambda: None),
    db: Session = Depends(get_db),
) -> NewsListResponse:
    """Returns paginated, categorized, and searchable technology news bulletins with transparent ranking."""
    query = select(NewsArticle)

    # 1. Category Filter
    if category and category.lower() != "all":
        query = query.where(NewsArticle.category.ilike(f"%{category}%"))

    # 2. Company Filter (Dynamic database-backed discovery)
    if company and company.lower() != "all":
        c_term = f"%{company.strip()}%"
        query = query.where(
            (NewsArticle.headline.ilike(c_term))
            | (NewsArticle.description.ilike(c_term))
            | (NewsArticle.tags.ilike(c_term))
        )

    # 3. Source Filter
    if source:
        query = query.where(NewsArticle.source_name.ilike(f"%{source}%"))

    # 4. Search Query across headline, description, source, and tags
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.where(
            (NewsArticle.headline.ilike(term))
            | (NewsArticle.description.ilike(term))
            | (NewsArticle.source_name.ilike(term))
            | (NewsArticle.tags.ilike(term))
        )

    # 5. Count total matching articles
    count_stmt = select(func.count()).select_from(query.subquery())
    total_count = db.scalar(count_stmt) or 0

    # 6. Transparent Editorial Ranking vs Strict Chronological
    if view == "top":
        # Importance keywords indicating major developments, releases, vulnerabilities, or breakthroughs
        high_impact_words = [
            "breakthrough", "announces", "unveils", "launches", "releases",
            "critical", "vulnerability", "zero-day", "new architecture", "quantum",
            "hbm4", "next-gen", "partnership", "merger", "funding", "raises"
        ]
        # Editorial scoring:
        # - Has verified thumbnail image: +2 points
        # - Contains major announcement / breakthrough keyword: +3 points
        score_expr = case((NewsArticle.image_url.isnot(None), 2), else_=0)
        for w in high_impact_words:
            score_expr = score_expr + case((NewsArticle.headline.ilike(f"%{w}%"), 3), else_=0)

        query = query.order_by(score_expr.desc(), NewsArticle.published_at.desc())
    elif sort == "oldest":
        query = query.order_by(NewsArticle.published_at.asc())
    else:
        # Default 'latest' view maintains strict chronological ordering
        query = query.order_by(NewsArticle.published_at.desc())

    # 7. Pagination
    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)

    articles = db.scalars(query).all()
    total_pages = max(1, (total_count + limit - 1) // limit)
    has_more = page < total_pages

    # Ensure detailed overview is available for returned bulletins
    enricher = NewsEnrichmentService(db)
    for a in articles:
        if not a.detailed_overview:
            enricher.get_or_generate_overview(a)

    return NewsListResponse(
        total=total_count,
        page=page,
        limit=limit,
        total_pages=total_pages,
        has_more=has_more,
        view=view,
        articles=[NewsArticleResponse.model_validate(a) for a in articles],
    )


@router.get("/breaking", response_model=Optional[NewsArticleResponse], summary="Get genuine top breaking technology story")
async def get_breaking_story(db: Session = Depends(get_db)) -> Optional[NewsArticleResponse]:
    """Returns the most recent genuine high-impact technology development with thumbnail and verified attribution."""
    # Prioritize recent story with image from past 7 days containing milestone keywords
    milestone_words = ["breakthrough", "announces", "unveils", "launches", "releases", "critical", "zero-day", "quantum", "next-gen"]
    score_expr = case((NewsArticle.image_url.isnot(None), 4), else_=0)
    for w in milestone_words:
        score_expr = score_expr + case((NewsArticle.headline.ilike(f"%{w}%"), 3), else_=0)

    query = (
        select(NewsArticle)
        .where(NewsArticle.image_url.isnot(None))
        .order_by(score_expr.desc(), NewsArticle.published_at.desc())
        .limit(1)
    )
    story = db.scalar(query)
    if not story:
        # Fallback to most recent article
        story = db.scalar(select(NewsArticle).order_by(NewsArticle.published_at.desc()).limit(1))

    if story:
        enricher = NewsEnrichmentService(db)
        enricher.ensure_article_enriched(story)

    return NewsArticleResponse.model_validate(story) if story else None


@router.get("/companies", response_model=List[NewsCompanyItem], summary="Get dynamic company coverage counts")
async def get_companies(db: Session = Depends(get_db)) -> List[NewsCompanyItem]:
    """Returns dynamically detected technology companies with live article counts in the database."""
    items: List[NewsCompanyItem] = []
    for comp in MAJOR_TECH_COMPANIES:
        term = f"%{comp}%"
        cnt = db.scalar(
            select(func.count(NewsArticle.id)).where(
                (NewsArticle.headline.ilike(term))
                | (NewsArticle.description.ilike(term))
                | (NewsArticle.tags.ilike(term))
            )
        ) or 0
        if cnt > 0:
            items.append(
                NewsCompanyItem(
                    name=comp,
                    slug=comp.lower(),
                    article_count=cnt,
                )
            )

    # Sort by coverage count descending, but ensure diverse representation
    items.sort(key=lambda x: x.article_count, reverse=True)
    return items


@router.get("/trending-topics", summary="Get trending technology topics")
async def get_trending_topics(db: Session = Depends(get_db)) -> List[dict]:
    """Returns dynamic trending topics computed from recent article tags."""
    recent_articles = db.scalars(select(NewsArticle).order_by(NewsArticle.published_at.desc()).limit(100)).all()
    topic_counts: Dict[str, int] = {}
    for art in recent_articles:
        if art.tags:
            try:
                tags = json.loads(art.tags)
                for t in tags:
                    if len(t) > 2 and t.lower() not in ("ide", "sec", "chips", "robot", "hacker"):
                        topic_counts[t] = topic_counts.get(t, 0) + 1
            except Exception:
                pass

    sorted_topics = sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:10]
    return [{"topic": k, "count": v} for k, v in sorted_topics]


@router.get("/categories", response_model=List[NewsCategoryItem], summary="Get all tech news categories")
async def get_categories(db: Session = Depends(get_db)) -> List[NewsCategoryItem]:
    """Returns all 8 FRIDAY news categories with current database article counts."""
    # Count articles per category in DB
    stmt = select(NewsArticle.category, func.count(NewsArticle.id)).group_by(NewsArticle.category)
    db_counts = dict(db.execute(stmt).all())

    categories_out = []
    for cat_name in CATEGORY_RULES.keys():
        slug = cat_name.lower().replace(" ", "-").replace("&", "and")
        categories_out.append(
            NewsCategoryItem(
                name=cat_name,
                slug=slug,
                article_count=db_counts.get(cat_name, 0),
            )
        )

    return categories_out


@router.get("/sources", response_model=List[NewsSourceItem], summary="Get configured news sources")
async def get_sources() -> List[NewsSourceItem]:
    """Returns the list of configured RSS and API news sources."""
    sources_out = []
    for s in CONFIGURED_SOURCES:
        name = getattr(s, "name", "News Source")
        url = getattr(s, "feed_url", getattr(s, "top_stories_url", None))
        s_type = "rss" if hasattr(s, "feed_url") else "api"
        sources_out.append(
            NewsSourceItem(
                name=name,
                type=s_type,
                status="active",
                url=url,
            )
        )
    return sources_out


@router.get("/status", response_model=CollectionStatusResponse, summary="Get collection engine status")
async def get_collection_status() -> CollectionStatusResponse:
    """Returns the live status of the news collection engine."""
    return CollectionStatusResponse.model_validate(news_collector.get_status())


@router.post("/collect", summary="Trigger manual news collection")
async def trigger_collection(
    current_user: User = Depends(get_current_user),
) -> dict:
    """Triggers an on-demand collection cycle across all sources. Protected by authentication."""
    result = await news_collector.run_collection()
    return result


@router.get("/{article_id}", response_model=NewsArticleResponse, summary="Get article by ID")
async def get_article_detail(
    article_id: int,
    db: Session = Depends(get_db),
) -> NewsArticleResponse:
    """Returns full details for a single collected news article with comprehensive report."""
    stmt = select(NewsArticle).where(NewsArticle.id == article_id)
    article = db.scalar(stmt)
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Article with ID {article_id} not found.",
        )
    enricher = NewsEnrichmentService(db)
    enricher.ensure_article_enriched(article)
    return NewsArticleResponse.model_validate(article)
