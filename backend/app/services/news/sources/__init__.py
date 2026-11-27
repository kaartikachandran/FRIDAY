"""News sources package."""

from app.services.news.sources.base import RawNewsItem
from app.services.news.sources.rss_source import RSSNewsSource
from app.services.news.sources.api_source import HackerNewsSource
from app.services.news.sources.registry import CONFIGURED_SOURCES

__all__ = ["RawNewsItem", "RSSNewsSource", "HackerNewsSource", "CONFIGURED_SOURCES"]
