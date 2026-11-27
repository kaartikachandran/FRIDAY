"""RAG Vector & Chunk Indexing Service (Stage 12 Feature A).

Maintains the `article_chunks` table, avoiding redundant chunking or re-embedding
of unchanged articles, cleaning up orphans, and providing full index rebuild mechanisms.
"""

from datetime import datetime, timezone
import json
import logging
from typing import List, Optional
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.article_chunk import ArticleChunk
from app.models.news_article import NewsArticle
from app.services.ai.chunker import chunk_article
from app.services.ai.embeddings import EmbeddingService

logger = logging.getLogger("friday.ai.indexer")


class ArticleIndexService:
    """Manages the semantic chunking and vector indexing of news articles."""

    def __init__(self, db: Session):
        self.db = db
        self.embedding_service = EmbeddingService()

    def index_article(self, article: NewsArticle, force: bool = False) -> int:
        """Indexes a single article into chunks and embeddings if not already indexed."""
        # Check if already indexed
        if not force:
            existing_count = self.db.scalar(
                select(func.count(ArticleChunk.id)).where(ArticleChunk.article_id == article.id)
            )
            if existing_count and existing_count > 0:
                return 0

        # Remove previous chunks if forcing re-index
        if force:
            self.db.query(ArticleChunk).filter(ArticleChunk.article_id == article.id).delete()

        chunks_data = chunk_article(
            headline=article.headline,
            detailed_overview=article.detailed_overview,
            full_report=article.full_report,
            description=article.description,
            category=article.category,
            source_name=article.source_name,
        )

        created_count = 0
        for item in chunks_data:
            text = item["chunk_text"]
            embedding_vec = self.embedding_service.generate_embedding_sync(text)
            chunk = ArticleChunk(
                article_id=article.id,
                chunk_index=item["chunk_index"],
                chunk_text=text,
                embedding=json.dumps(embedding_vec),
                token_count=len(text.split()),
                created_at=datetime.now(timezone.utc),
            )
            self.db.add(chunk)
            created_count += 1

        if created_count > 0:
            self.db.commit()

        return created_count

    def index_all_unindexed(self, limit: int = 100) -> int:
        """Indexes up to `limit` unindexed articles."""
        # Find articles that do not have any chunks
        subquery = select(ArticleChunk.article_id).distinct()
        stmt = (
            select(NewsArticle)
            .where(NewsArticle.id.not_in(subquery))
            .order_by(NewsArticle.published_at.desc())
            .limit(limit)
        )
        articles = self.db.scalars(stmt).all()
        indexed_total = 0
        for art in articles:
            try:
                cnt = self.index_article(art)
                if cnt > 0:
                    indexed_total += 1
            except Exception as e:
                logger.error(f"Error indexing article {art.id}: {e}")

        return indexed_total

    def rebuild_index(self) -> int:
        """Completely purges and rebuilds the article_chunks index."""
        logger.warning("Initiating full RAG vector index rebuild...")
        self.db.query(ArticleChunk).delete()
        self.db.commit()

        articles = self.db.scalars(select(NewsArticle).order_by(NewsArticle.published_at.desc())).all()
        rebuilt = 0
        for art in articles:
            cnt = self.index_article(art, force=True)
            if cnt > 0:
                rebuilt += 1

        logger.info(f"RAG vector index rebuilt: {rebuilt} articles indexed.")
        return rebuilt

    def get_index_stats(self) -> dict:
        """Returns statistics on the RAG index."""
        total_chunks = self.db.scalar(select(func.count(ArticleChunk.id))) or 0
        indexed_articles = self.db.scalar(select(func.count(func.distinct(ArticleChunk.article_id)))) or 0
        total_articles = self.db.scalar(select(func.count(NewsArticle.id))) or 0
        return {
            "total_articles": total_articles,
            "indexed_articles": indexed_articles,
            "total_chunks": total_chunks,
            "coverage_percent": round((indexed_articles / max(1, total_articles)) * 100, 1),
        }
