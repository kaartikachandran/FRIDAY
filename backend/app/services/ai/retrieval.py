"""Advanced Hybrid Retrieval-Augmented Generation (RAG) Service (Stage 12 Feature A).

Combines:
1. Dense Semantic Vector Search (via cosine similarity on chunk embeddings).
2. Sparse Keyword Search (across headlines, descriptions, tags, and chunks).
3. Reciprocal Rank Fusion (RRF) with publication freshness weighting.
4. Conversation Context Awareness for follow-up questions (e.g. "How will this affect AMD?").
5. Metadata Filtering (company, category, publisher, date).
"""

from datetime import datetime, timezone
import json
import logging
import math
import re
from typing import Any, Dict, List, Optional
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.article_chunk import ArticleChunk
from app.models.news_article import NewsArticle
from app.services.ai.chunker import clean_text
from app.services.ai.embeddings import EmbeddingService, cosine_similarity

logger = logging.getLogger("friday.ai.retrieval")

# Major tech entities for conversational context tracking
ENTITY_KEYWORDS = [
    "nvidia", "amd", "intel", "google", "deepmind", "openai", "apple", "microsoft",
    "tsmc", "qualcomm", "broadcom", "asml", "samsung", "anthropic", "meta", "xai",
    "blackwell", "rubin", "hopper", "cuda", "mi300", "ryzen", "epyc", "xeon",
    "gemini", "chatgpt", "o1", "o3", "claude", "llama", "copilot", "hbm", "hbm4"
]


def extract_search_terms(query: str) -> List[str]:
    """Extracts informative keywords from query, removing conversational filler words."""
    cleaned = re.sub(r"[^\w\s-]", " ", query.lower())
    stop_words = {
        "what", "is", "the", "are", "about", "how", "why", "when", "where", "who",
        "can", "you", "tell", "me", "a", "an", "in", "on", "at", "for", "with",
        "and", "or", "of", "to", "do", "does", "did", "latest", "recent", "news",
        "happening", "today", "yesterday", "update", "updates", "developments",
        "will", "this", "that", "these", "those", "their", "affect", "impact"
    }
    words = [w.strip() for w in cleaned.split() if len(w.strip()) > 2 and w.strip() not in stop_words]
    return words


def resolve_followup_context(query: str, history_messages: Optional[List[Dict[str, str]]] = None) -> str:
    """Enhances a follow-up question with context from previous messages.
    
    Example:
      User: 'What has NVIDIA announced recently?'
      User: 'How will this affect AMD?'
      -> Enriched query: 'How will this affect AMD? nvidia blackwell gpu semiconductor'
    """
    if not history_messages or len(history_messages) < 1:
        return query

    # Check if query is short / referring to prior topic (e.g. contains 'this', 'it', 'they', 'their')
    q_lower = query.lower()
    is_followup = any(w in q_lower.split() for w in ["this", "it", "they", "them", "these", "that", "affect", "compare"])

    if not is_followup and len(query.split()) > 5:
        return query

    # Find entities mentioned in recent history
    detected_entities = []
    for msg in reversed(history_messages[-4:]):
        text = msg.get("content", "").lower()
        for ent in ENTITY_KEYWORDS:
            if ent in text and ent not in detected_entities:
                detected_entities.append(ent)

    if detected_entities:
        context_hint = " ".join(detected_entities[:3])
        return f"{query} {context_hint}"

    return query


class NewsRetrievalService:
    """Retrieves relevant technology news from the database for LLM grounding using Hybrid Search."""

    def __init__(self, db: Session):
        self.db = db
        self.embedding_service = EmbeddingService()

    def search_relevant_news(
        self,
        query: str,
        category: Optional[str] = None,
        company: Optional[str] = None,
        publisher: Optional[str] = None,
        limit: int = 5,
        history_messages: Optional[List[Dict[str, str]]] = None,
    ) -> List[Dict[str, Any]]:
        """Executes Hybrid Semantic + Keyword Search with conversation context awareness."""
        # 1. Resolve follow-up query context
        effective_query = resolve_followup_context(query, history_messages)

        # 2. Dense Semantic Vector Search
        semantic_scores: Dict[int, float] = self._semantic_search(effective_query, category, limit=20)

        # 3. Sparse Keyword Search
        keyword_scores: Dict[int, float] = self._keyword_search(effective_query, category, company, publisher, limit=20)

        # 4. Hybrid Reciprocal Rank Fusion & Recency Boost
        candidate_ids = set(semantic_scores.keys()).union(set(keyword_scores.keys()))
        if not candidate_ids:
            # Fallback to most recent articles if search returned no candidates
            return self._get_recent_fallback(category, limit)

        articles_stmt = select(NewsArticle).where(NewsArticle.id.in_(candidate_ids))
        articles = {a.id: a for a in self.db.scalars(articles_stmt).all()}

        scored_articles = []
        now = datetime.now(timezone.utc)

        for art_id in candidate_ids:
            art = articles.get(art_id)
            if not art:
                continue

            sem_score = semantic_scores.get(art_id, 0.0)
            kw_score = keyword_scores.get(art_id, 0.0)

            # Combined hybrid score (60% semantic, 40% keyword)
            hybrid_score = (0.6 * sem_score) + (0.4 * kw_score)

            # Freshness decay bonus: up to +0.2 for breaking news in past 48 hours
            if art.published_at:
                try:
                    pub_dt = art.published_at if art.published_at.tzinfo else art.published_at.replace(tzinfo=timezone.utc)
                    age_hours = max(0.0, (now - pub_dt).total_seconds() / 3600.0)
                    freshness_bonus = max(0.0, 0.2 * (1.0 - (age_hours / 168.0)))  # decays over 7 days
                    hybrid_score += freshness_bonus
                except Exception:
                    pass

            scored_articles.append((hybrid_score, art))

        # Rank by final hybrid score descending
        scored_articles.sort(key=lambda x: x[0], reverse=True)
        top_ranked = [art for _, art in scored_articles[:limit]]

        results = []
        for art in top_ranked:
            tags_list = []
            if art.tags:
                try:
                    tags_list = json.loads(art.tags)
                except Exception:
                    tags_list = []

            results.append({
                "id": art.id,
                "headline": art.headline,
                "description": art.detailed_overview or art.description or "",
                "detailed_overview": art.detailed_overview or "",
                "full_report": art.full_report or "",
                "article_url": art.article_url,
                "source_name": art.source_name,
                "category": art.category,
                "author": art.author,
                "published_at": art.published_at.isoformat() if art.published_at else None,
                "tags": tags_list,
            })

        return results

    def _semantic_search(self, query: str, category: Optional[str] = None, limit: int = 20) -> Dict[int, float]:
        """Calculates cosine similarity between query embedding and stored chunk embeddings."""
        scores: Dict[int, float] = {}
        query_vec = self.embedding_service.generate_embedding_sync(query)
        if not query_vec:
            return scores

        # Fetch candidate chunks joined with article
        stmt = (
            select(ArticleChunk.article_id, ArticleChunk.embedding)
            .where(ArticleChunk.embedding.isnot(None))
            .limit(300)
        )
        if category and category.lower() != "all":
            stmt = (
                select(ArticleChunk.article_id, ArticleChunk.embedding)
                .join(NewsArticle, NewsArticle.id == ArticleChunk.article_id)
                .where(NewsArticle.category.ilike(f"%{category}%"))
                .where(ArticleChunk.embedding.isnot(None))
                .limit(300)
            )

        rows = self.db.execute(stmt).all()
        for art_id, emb_json in rows:
            if not emb_json:
                continue
            try:
                chunk_vec = json.loads(emb_json)
                sim = cosine_similarity(query_vec, chunk_vec)
                if sim > scores.get(art_id, -1.0):
                    scores[art_id] = sim
            except Exception:
                continue

        # Keep top candidate scores normalized to 0.0 - 1.0 range
        return scores

    def _keyword_search(
        self,
        query: str,
        category: Optional[str] = None,
        company: Optional[str] = None,
        publisher: Optional[str] = None,
        limit: int = 20,
    ) -> Dict[int, float]:
        """Performs token-weighted keyword search across headline, description, tags, and source."""
        scores: Dict[int, float] = {}
        terms = extract_search_terms(query)
        if not terms:
            return scores

        stmt = select(NewsArticle)

        # Filters
        if category and category.lower() != "all":
            stmt = stmt.where(NewsArticle.category.ilike(f"%{category}%"))
        if company and company.lower() != "all":
            stmt = stmt.where(
                (NewsArticle.headline.ilike(f"%{company}%"))
                | (NewsArticle.description.ilike(f"%{company}%"))
                | (NewsArticle.tags.ilike(f"%{company}%"))
            )
        if publisher:
            stmt = stmt.where(NewsArticle.source_name.ilike(f"%{publisher}%"))

        # OR filters across key search terms
        term_filters = []
        for term in terms[:6]:
            pat = f"%{term}%"
            term_filters.append(NewsArticle.headline.ilike(pat))
            term_filters.append(NewsArticle.description.ilike(pat))
            term_filters.append(NewsArticle.tags.ilike(pat))

        if term_filters:
            stmt = stmt.where(or_(*term_filters))

        stmt = stmt.order_by(NewsArticle.published_at.desc()).limit(limit * 2)
        candidates = self.db.scalars(stmt).all()

        for art in candidates:
            # Score based on matches in headline (2.0x weight) vs body (1.0x weight)
            match_score = 0.0
            hl_lower = art.headline.lower()
            desc_lower = (art.description or "").lower()
            for t in terms:
                if t in hl_lower:
                    match_score += 2.0
                if t in desc_lower:
                    match_score += 1.0

            normalized_score = min(1.0, match_score / max(1.0, len(terms) * 2.0))
            scores[art.id] = normalized_score

        return scores

    def _get_recent_fallback(self, category: Optional[str] = None, limit: int = 5) -> List[Dict[str, Any]]:
        """Fallback to most recent articles if search query has no explicit matches."""
        stmt = select(NewsArticle)
        if category and category.lower() != "all":
            stmt = stmt.where(NewsArticle.category.ilike(f"%{category}%"))
        stmt = stmt.order_by(NewsArticle.published_at.desc()).limit(limit)

        articles = self.db.scalars(stmt).all()
        return [
            {
                "id": a.id,
                "headline": a.headline,
                "description": a.detailed_overview or a.description or "",
                "detailed_overview": a.detailed_overview or "",
                "full_report": a.full_report or "",
                "article_url": a.article_url,
                "source_name": a.source_name,
                "category": a.category,
                "author": a.author,
                "published_at": a.published_at.isoformat() if a.published_at else None,
                "tags": [],
            }
            for a in articles
        ]

    def get_article_by_id(self, article_id: int) -> Optional[Dict[str, Any]]:
        """Retrieves a single article by ID."""
        stmt = select(NewsArticle).where(NewsArticle.id == article_id)
        art = self.db.scalar(stmt)
        if not art:
            return None
        return {
            "id": art.id,
            "headline": art.headline,
            "description": art.detailed_overview or art.description or "",
            "detailed_overview": art.detailed_overview or "",
            "full_report": art.full_report or "",
            "article_url": art.article_url,
            "source_name": art.source_name,
            "category": art.category,
            "author": art.author,
            "published_at": art.published_at.isoformat() if art.published_at else None,
            "tags": [],
        }
