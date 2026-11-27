"""Hacker News official Firebase API source adapter."""

from datetime import datetime, timezone
from typing import List, Optional
import httpx

from app.config import NEWS_HTTP_TIMEOUT_SECONDS
from app.services.news.sources.base import RawNewsItem


class HackerNewsSource:
    """Official Hacker News API integration (free, no API key required)."""

    def __init__(self, name: str = "Hacker News", limit: int = 15):
        self.name = name
        self.limit = limit
        self.top_stories_url = "https://hacker-news.firebaseio.com/v0/topstories.json"
        self.item_url_template = "https://hacker-news.firebaseio.com/v0/item/{}.json"

    async def fetch(self, client: httpx.AsyncClient) -> List[RawNewsItem]:
        """Fetches top Hacker News stories with external article URLs."""
        resp = await client.get(self.top_stories_url, timeout=NEWS_HTTP_TIMEOUT_SECONDS)
        resp.raise_for_status()

        story_ids = resp.json()[: self.limit * 2]  # fetch extra in case some are Ask HN without URL
        items: List[RawNewsItem] = []

        for sid in story_ids:
            if len(items) >= self.limit:
                break
            try:
                item_resp = await client.get(
                    self.item_url_template.format(sid),
                    timeout=NEWS_HTTP_TIMEOUT_SECONDS,
                )
                if item_resp.status_code != 200:
                    continue
                story = item_resp.json()
                if not story or story.get("type") != "story":
                    continue

                url = story.get("url")
                # If internal discussion (Ask HN / Show HN), fallback to HN item thread URL
                if not url:
                    url = f"https://news.ycombinator.com/item?id={sid}"

                title = story.get("title", "").strip()
                if not title:
                    continue

                pub_time = story.get("time")
                published_dt = (
                    datetime.fromtimestamp(pub_time, timezone.utc)
                    if pub_time
                    else datetime.now(timezone.utc)
                )

                score = story.get("score", 0)
                by = story.get("by")

                items.append(
                    RawNewsItem(
                        headline=title,
                        article_url=url,
                        source_name=self.name,
                        published_at=published_dt,
                        description=f"Hacker News discussion ({score} points) submitted by {by}.",
                        author=by,
                        source_identifier=str(sid),
                        source_category_hint="Software and Developer Technology",
                    )
                )
            except Exception:
                continue

        return items
