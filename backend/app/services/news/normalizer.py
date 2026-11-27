"""URL and text normalization utilities for news articles."""

import html
import re
from typing import Optional
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

# Common tracking and redirect query parameters to strip
TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "gclid", "fbclid", "mc_cid", "mc_eid", "ref", "source", "ncid",
    "guccounter", "guce_referrer", "guce_referrer_sig", "ocid"
}


def normalize_url(url: str) -> str:
    """Normalizes an article URL by removing tracking query parameters, hashes, and trailing slashes."""
    if not url:
        return ""
    try:
        parsed = urlparse(url.strip())
        # Filter query params
        query_items = parse_qsl(parsed.query, keep_blank_values=False)
        clean_query = [(k, v) for k, v in query_items if k.lower() not in TRACKING_PARAMS]
        clean_query_str = urlencode(clean_query)

        # Standardize scheme and netloc to lowercase
        scheme = parsed.scheme.lower()
        netloc = parsed.netloc.lower()
        path = parsed.path.rstrip("/")

        return urlunparse((scheme, netloc, path, parsed.params, clean_query_str, ""))
    except Exception:
        return url.strip()


def sanitize_text(text: Optional[str]) -> str:
    """Cleans HTML tags, unescapes entities, and collapses excessive whitespace."""
    if not text:
        return ""

    # Unescape HTML entities
    unescaped = html.unescape(text)

    # Strip HTML tags
    clean = re.sub(r"<[^>]+>", " ", unescaped)

    # Normalize space before punctuation marks like '.' or ',' or ';' or ':'
    clean = re.sub(r"\s+([.,;:!?])", r"\1", clean)

    # Collapse whitespace
    clean = re.sub(r"\s+", " ", clean).strip()

    return clean
