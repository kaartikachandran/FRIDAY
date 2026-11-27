"""Automated Technology News Collector Engine (Stage 10).

Orchestrates fetching across all configured sources, normalizes URLs & text,
assigns rule-based categories, filters duplicates, and writes new articles to SQLite.
"""

import asyncio
from datetime import datetime, timezone
import json
import logging
from typing import Any, Dict, List, Set
import httpx
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.news_article import NewsArticle
from app.services.news.categorizer import categorize_article
from app.services.news.deduplicator import is_duplicate
from app.services.news.normalizer import normalize_url
from app.services.news.sources.registry import CONFIGURED_SOURCES

logger = logging.getLogger("friday.news_collector")


class NewsCollectorEngine:
    """Singleton collection engine managing background scheduling and state."""

    def __init__(self):
        self.is_running: bool = False
        self.last_run_time: datetime | None = None
        self.last_run_stats: Dict[str, Any] = {
            "articles_added": 0,
            "articles_fetched": 0,
            "sources_attempted": 0,
            "sources_succeeded": 0,
            "sources_failed": 0,
            "source_details": {},
        }
        self._lock = asyncio.Lock()
        self._background_task: asyncio.Task | None = None

    def get_status(self) -> Dict[str, Any]:
        """Returns the current status of the collection engine."""
        return {
            "is_collecting": self.is_running,
            "last_collection_time": self.last_run_time.isoformat() if self.last_run_time else None,
            "total_configured_sources": len(CONFIGURED_SOURCES),
            "latest_stats": self.last_run_stats,
        }

    async def run_collection(self) -> Dict[str, Any]:
        """Executes a complete news collection cycle across all sources."""
        if self._lock.locked():
            return {
                "status": "already_running",
                "message": "A collection cycle is currently in progress.",
                "stats": self.last_run_stats,
            }

        async with self._lock:
            self.is_running = True
            start_time = datetime.now(timezone.utc)
            db: Session = SessionLocal()

            articles_added = 0
            articles_fetched = 0
            sources_succeeded = 0
            sources_failed = 0
            source_details = {}
            seen_urls_in_batch: Set[str] = set()

            try:
                async with httpx.AsyncClient(follow_redirects=True) as client:
                    for source in CONFIGURED_SOURCES:
                        s_name = getattr(source, "name", "Unknown Source")
                        try:
                            raw_items = await source.fetch(client)
                            count_fetched = len(raw_items)
                            articles_fetched += count_fetched
                            added_from_source = 0

                            for item in raw_items:
                                if is_duplicate(item.article_url, item.headline, db, seen_urls_in_batch):
                                    continue

                                # Categorize and extract tags
                                category, tags = categorize_article(
                                    item.headline,
                                    item.description or "",
                                    item.source_category_hint or "",
                                )

                                article = NewsArticle(
                                    headline=item.headline,
                                    description=item.description,
                                    article_url=item.article_url,
                                    normalized_url=normalize_url(item.article_url),
                                    image_url=item.image_url,
                                    source_name=item.source_name,
                                    category=category,
                                    published_at=item.published_at,
                                    author=item.author,
                                    source_identifier=item.source_identifier,
                                    tags=json.dumps(tags),
                                )
                                db.add(article)
                                added_from_source += 1

                            db.commit()
                            articles_added += added_from_source
                            sources_succeeded += 1
                            source_details[s_name] = {
                                "status": "ok",
                                "fetched": count_fetched,
                                "saved": added_from_source,
                            }
                        except Exception as e:
                            sources_failed += 1
                            source_details[s_name] = {
                                "status": "failed",
                                "error": str(e),
                            }
                            logger.warning(f"News source {s_name} failed: {e}")

                self.last_run_time = datetime.now(timezone.utc)
                self.last_run_stats = {
                    "duration_seconds": (self.last_run_time - start_time).total_seconds(),
                    "articles_added": articles_added,
                    "articles_fetched": articles_fetched,
                    "sources_attempted": len(CONFIGURED_SOURCES),
                    "sources_succeeded": sources_succeeded,
                    "sources_failed": sources_failed,
                    "source_details": source_details,
                }
                return {
                    "status": "completed",
                    "articles_added": articles_added,
                    "stats": self.last_run_stats,
                }
            finally:
                db.close()
                self.is_running = False

    async def start_scheduler(self, interval_seconds: int = 900):
        """Starts a background loop that periodically triggers run_collection."""
        async def loop():
            # Initial run on startup after brief 2-second warm up
            await asyncio.sleep(2)
            while True:
                try:
                    await self.run_collection()
                except Exception as ex:
                    logger.error(f"Error in background news collection task: {ex}")
                await asyncio.sleep(interval_seconds)

        self._background_task = asyncio.create_task(loop())

    def stop_scheduler(self):
        """Stops the background scheduler cleanly."""
        if self._background_task and not self._background_task.done():
            self._background_task.cancel()


# Global engine instance
news_collector = NewsCollectorEngine()
