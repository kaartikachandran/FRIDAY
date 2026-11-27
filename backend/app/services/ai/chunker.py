"""Article text cleaning, normalization, and semantic chunking (Stage 12 Feature A).

Extracts and slices collected news articles and enriched reports into coherent,
information-dense chunks suitable for vector embedding and semantic retrieval.
"""

import re
from typing import Dict, List, Optional


def clean_text(text: str) -> str:
    """Removes HTML tags, excessive whitespace, and non-printable control characters."""
    if not text:
        return ""
    # Strip HTML tags
    cleaned = re.sub(r"<[^>]+>", " ", text)
    # Normalize Markdown headers & bolding
    cleaned = re.sub(r"#{1,6}\s*", "", cleaned)
    cleaned = re.sub(r"\*\*|\*|__|_", "", cleaned)
    # Replace multiple spaces/newlines with single space
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def chunk_article(
    headline: str,
    detailed_overview: Optional[str] = None,
    full_report: Optional[str] = None,
    description: Optional[str] = None,
    category: Optional[str] = None,
    source_name: Optional[str] = None,
    max_chunk_words: int = 150,
    overlap_words: int = 30,
) -> List[Dict[str, str]]:
    """Splits an article into structured chunks preserving entity and headline context."""
    chunks = []
    
    clean_hl = clean_text(headline)
    cat_str = f"Category: {category}." if category else ""
    src_str = f"Publisher: {source_name}." if source_name else ""
    context_prefix = f"[{clean_hl} | {src_str} {cat_str}]"

    # Chunk 0: Lead Context & Overview (Highest priority semantic chunk)
    lead_text = clean_text(detailed_overview or description or clean_hl)
    if lead_text:
        chunks.append({
            "chunk_index": 0,
            "chunk_text": f"{context_prefix} {lead_text}".strip(),
            "chunk_type": "overview",
        })

    # Additional Chunks from Full Report if available
    if full_report and len(full_report.strip()) > 100:
        cleaned_report = clean_text(full_report)
        words = cleaned_report.split()
        if len(words) > max_chunk_words:
            step = max_chunk_words - overlap_words
            idx = 1
            for i in range(0, len(words), step):
                chunk_slice = " ".join(words[i : i + max_chunk_words])
                if len(chunk_slice.split()) > 25:  # Avoid trailing tiny fragments
                    chunks.append({
                        "chunk_index": idx,
                        "chunk_text": f"{context_prefix} {chunk_slice}".strip(),
                        "chunk_type": "report_section",
                    })
                    idx += 1
        else:
            chunks.append({
                "chunk_index": 1,
                "chunk_text": f"{context_prefix} {cleaned_report}".strip(),
                "chunk_type": "report_section",
            })

    return chunks
