"""RSS Feed news source adapter using feedparser and httpx."""

from datetime import datetime, timezone
import time
from typing import List, Optional
import feedparser
import httpx

from app.config import NEWS_HTTP_TIMEOUT_SECONDS, NEWS_MAX_ARTICLES_PER_SOURCE
from app.services.news.normalizer import sanitize_text
from app.services.news.sources.base import RawNewsItem


class RSSNewsSource:
    """Fetches and parses standard RSS / Atom feeds."""

    def __init__(self, name: str, feed_url: str, category_hint: Optional[str] = None):
        self.name = name
        self.feed_url = feed_url
        self.category_hint = category_hint

    async def fetch(self, client: httpx.AsyncClient) -> List[RawNewsItem]:
        """Fetches the RSS feed over HTTP and parses items into RawNewsItem objects."""
        headers = {
            "User-Agent": "FRIDAY-NewsCompanion/1.0 (+https://github.com/friday-ai-companion)",
            "Accept": "application/rss+xml, application/xml, text/xml, application/atom+xml, text/html",
        }

        response = await client.get(self.feed_url, headers=headers, timeout=NEWS_HTTP_TIMEOUT_SECONDS)
        response.raise_for_status()

        feed = feedparser.parse(response.text)
        items: List[RawNewsItem] = []

        for entry in feed.entries[:NEWS_MAX_ARTICLES_PER_SOURCE]:
            title = sanitize_text(entry.get("title", ""))
            link = entry.get("link", "").strip()

            if not title or not link:
                continue

            # Description / summary
            summary = sanitize_text(entry.get("summary") or entry.get("description") or "")

            # Published timestamp (UTC)
            published_dt = self._extract_datetime(entry)

            # Author
            author = entry.get("author") or entry.get("creator") or None
            if author:
                author = sanitize_text(author)[:100]

            # Image extraction (enclosures or media content)
            image_url = self._extract_image(entry)

            # Unique source ID (e.g. entry.id or guid)
            identifier = entry.get("id") or entry.get("guid") or None

            items.append(
                RawNewsItem(
                    headline=title,
                    article_url=link,
                    source_name=self.name,
                    published_at=published_dt,
                    description=summary,
                    image_url=image_url,
                    author=author,
                    source_identifier=identifier,
                    source_category_hint=self.category_hint,
                )
            )

        return items

    def _extract_datetime(self, entry) -> datetime:
        """Parses feed timestamps into UTC datetime."""
        for field in ("published_parsed", "updated_parsed", "created_parsed"):
            val = entry.get(field)
            if val:
                try:
                    return datetime.fromtimestamp(time.mktime(val), timezone.utc)
                except Exception:
                    pass
        return datetime.now(timezone.utc)

    def _extract_image(self, entry) -> Optional[str]:
        """Extracts article hero image from media:content, media:thumbnail, enclosures, links, or HTML summary."""
        # 1. Media content & media thumbnail tags
        for key in ("media_content", "media_thumbnail"):
            media_list = entry.get(key)
            if media_list and isinstance(media_list, list):
                for m in media_list:
                    if isinstance(m, dict):
                        url = m.get("url")
                        if url and url.startswith("http") and not self._is_tracker(url):
                            return url

        # 2. Enclosures
        enclosures = entry.get("enclosures")
        if enclosures and isinstance(enclosures, list) and len(enclosures) > 0:
            for enc in enclosures:
                if enc.get("type", "").startswith("image/") and enc.get("href"):
                    href = enc["href"]
                    if not self._is_tracker(href):
                        return href

        # 3. Links with image type
        for l in entry.get("links", []):
            if isinstance(l, dict) and l.get("type", "").startswith("image/") and l.get("href"):
                if not self._is_tracker(l["href"]):
                    return l["href"]

        # 4. Direct image attribute
        img_dict = entry.get("image")
        if img_dict and isinstance(img_dict, dict) and img_dict.get("href"):
            if not self._is_tracker(img_dict["href"]):
                return img_dict["href"]

        # 5. HTML img tags in description, summary, or content
        html_blocks = []
        if entry.get("summary"):
            html_blocks.append(entry.get("summary"))
        if entry.get("description"):
            html_blocks.append(entry.get("description"))
        if entry.get("content") and isinstance(entry["content"], list):
            for c in entry["content"]:
                if isinstance(c, dict) and c.get("value"):
                    html_blocks.append(c["value"])

        import re
        img_pattern = re.compile(r'<img[^>]+src=["\'](https?://[^"\'>]+)["\']', re.IGNORECASE)
        for block in html_blocks:
            matches = img_pattern.findall(block)
            for m in matches:
                if not self._is_tracker(m):
                    return m

        return None

    @staticmethod
    def _is_tracker(url: str) -> bool:
        """Filters out tracking pixels, feedburner icons, and 1x1 spacer GIFs."""
        u = url.lower()
        tracker_indicators = [
            "feedburner.com", "doubleclick.net", "gravatar.com", "1x1", "spacer",
            "tracker", "tracking", "pixel.gif", "beacon", "statcounter", "advertisement"
        ]
        return any(ind in u for ind in tracker_indicators)
