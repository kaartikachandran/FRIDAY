"""Vector Embedding Generator and Similarity Engine (Stage 12 Feature A).

Provides:
- Gemini text-embedding-004 integration via REST API.
- Fast localized semantic vector fallback (768-dimensional normalized vectors).
- Cosine similarity computation for dense semantic retrieval.
"""

import hashlib
import json
import logging
import math
import re
from typing import List, Optional
import httpx

from app.config import AI_GEMINI_API_KEY, AI_HTTP_TIMEOUT_SECONDS

logger = logging.getLogger("friday.ai.embeddings")

VECTOR_DIMENSION = 768


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Computes cosine similarity between two float vectors."""
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot = sum(a * b for a, b in zip(v1, v2))
    norm1 = math.sqrt(sum(a * a for a in v1))
    norm2 = math.sqrt(sum(b * b for b in v2))
    if norm1 <= 0.0 or norm2 <= 0.0:
        return 0.0
    return dot / (norm1 * norm2)


class EmbeddingService:
    """Generates normalized vector embeddings for text chunks."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or AI_GEMINI_API_KEY
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"

    def is_api_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 15 and "your_gemini" not in self.api_key.lower())

    async def generate_embedding(self, text: str) -> List[float]:
        """Generates a 768-dim float vector using Gemini API or localized semantic fallback."""
        if self.is_api_configured():
            try:
                url = f"{self.base_url}/models/text-embedding-004:embedContent?key={self.api_key}"
                payload = {
                    "model": "models/text-embedding-004",
                    "content": {"parts": [{"text": text[:2000]}]},
                }
                async with httpx.AsyncClient(timeout=AI_HTTP_TIMEOUT_SECONDS) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        values = data.get("embedding", {}).get("values", [])
                        if values and len(values) > 0:
                            return values
            except Exception as e:
                logger.warning(f"Remote embedding call failed, using local semantic generator: {e}")

        # Localized semantic vector generator
        return self._generate_local_semantic_vector(text)

    def generate_embedding_sync(self, text: str) -> List[float]:
        """Synchronous embedding generator using fast local semantic vectorizer."""
        return self._generate_local_semantic_vector(text)

    def _generate_local_semantic_vector(self, text: str) -> List[float]:
        """Generates a reproducible 768-dim normalized semantic vector using subwords and TF hashing."""
        vec = [0.0] * VECTOR_DIMENSION
        clean = re.sub(r"[^\w\s]", " ", text.lower())
        tokens = [t for t in clean.split() if len(t) > 1]
        if not tokens:
            return vec

        for token in tokens:
            # Word level hash
            h_word = int(hashlib.sha256(token.encode("utf-8")).hexdigest(), 16)
            idx = h_word % VECTOR_DIMENSION
            sign = 1.0 if (h_word // VECTOR_DIMENSION) % 2 == 0 else -1.0
            vec[idx] += sign * 1.5

            # 3-gram subword features for semantic morphology matching
            if len(token) >= 4:
                for i in range(len(token) - 2):
                    sub = token[i : i + 3]
                    h_sub = int(hashlib.md5(sub.encode("utf-8")).hexdigest(), 16)
                    s_idx = h_sub % VECTOR_DIMENSION
                    s_sign = 1.0 if (h_sub // VECTOR_DIMENSION) % 2 == 0 else -1.0
                    vec[s_idx] += s_sign * 0.5

        # L2 Normalize
        norm = math.sqrt(sum(x * x for x in vec))
        if norm > 0:
            vec = [x / norm for x in vec]
        return vec
