"""
AI Intelligence, News Assistant, Summarization & Female Voice API Router (Stage 11).

Provides:
- POST /api/ai/chat: Conversational tech assistant with database RAG grounding.
- POST /api/ai/summarize: AI-powered article summarization in multiple depth styles with caching.
- GET /api/ai/voice-config: Configured female voice details and speech synthesis settings.
"""

from datetime import datetime, timezone
import json
import logging
import uuid
from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models.chat_message import ChatMessage
from app.models.user import User
from app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    AISourceCitation,
    ArticleSummarizeRequest,
    ArticleSummarizeResponse,
    VoiceConfigResponse,
)
from app.services.ai.provider import GeminiProvider
from app.services.ai.retrieval import NewsRetrievalService
from app.services.tts.voice_service import get_tts_provider

logger = logging.getLogger("friday.ai")

router = APIRouter(prefix="/ai", tags=["AI Intelligence & Voice"])

# In-memory summary cache to avoid redundant API calls for identical requests
_SUMMARY_CACHE: Dict[str, ArticleSummarizeResponse] = {}

# Global assistant system persona prompt
FRIDAY_SYSTEM_PROMPT = """You are FRIDAY, an elite global technology AI companion and research assistant.
Your personality is intelligent, calm, friendly, confident, professional, and endlessly curious about technology.
You assist both beginner developers and seasoned technology executives.

Your knowledge covers the entirety of technology, including:
- Artificial Intelligence, machine learning, foundation models (Gemini, GPT, Claude, LLaMA), agentic architectures, and inference systems.
- Semiconductor engineering, chip manufacturing, GPUs, CPUs, TPUs, NPUs, lithography, wafer fabrication, advanced packaging, and memory (HBM, DDR5).
- Major and emerging semiconductor organizations (NVIDIA, AMD, Intel, Qualcomm, TSMC, ASML, Broadcom, Apple Silicon, Samsung, ARM).
- Frontier AI research institutes (Google DeepMind, OpenAI, Anthropic, Meta AI, Microsoft AI, Mistral, xAI).
- Cybersecurity, zero-trust infrastructure, cryptography, and systems vulnerability analysis.
- Cloud computing, distributed data centers, serverless architecture, Kubernetes, AWS, Azure, GCP.
- Software engineering, developer tooling, programming languages (Python, Rust, Go, C++, TypeScript), compilers, and open source.
- Robotics, humanoids, sensor fusion, autonomous transport, and embodied intelligence.
- Technology startups, venture funding, IPOs, platform regulations, and engineering workforce trends.

RULES OF ENGAGEMENT:
1. When verified recent news context is provided from the FRIDAY database:
   - Ground your statements in that evidence.
   - Mention the publisher and key details accurately.
   - Distinguish verified recent news from general background knowledge.
2. When the user asks about recent developments and NO relevant articles exist in the database:
   - Clearly inform the user that no recent stories on that specific query were found in FRIDAY's collected news feed.
   - You may still offer timeless general technical explanations, but DO NOT fabricate recent news events, quotes, or partnerships.
3. Be concise and structured. Use Markdown formatting (bolding, short lists) for readability.
4. When asked to explain complex concepts, offer clear analogies while retaining technical accuracy.
5. You speak with a natural, intelligent, and warm conversational tone."""


@router.post("/chat", response_model=AIChatResponse, summary="Chat with FRIDAY AI Assistant")
async def chat_with_friday(
    payload: AIChatRequest,
    current_user: Optional[User] = Depends(lambda: None),
    db: Session = Depends(get_db),
) -> AIChatResponse:
    """Conversational endpoint with automatic news retrieval and context maintenance."""
    provider = GeminiProvider()
    retrieval_service = NewsRetrievalService(db)

    # Resolve or create conversation thread ID
    conversation_id = payload.conversation_id or f"convo-{uuid.uuid4().hex[:12]}"

    # Step 1: Build prior conversation context for follow-up resolution
    history_messages = []
    if current_user:
        stmt = (
            select(ChatMessage)
            .where(
                ChatMessage.user_id == current_user.id,
                ChatMessage.conversation_id == conversation_id,
            )
            .order_by(ChatMessage.timestamp.desc())
            .limit(6)
        )
        recent_db_msgs = list(reversed(db.scalars(stmt).all()))
        for m in recent_db_msgs:
            history_messages.append({
                "role": "user" if m.role == "user" else "assistant",
                "content": m.content,
            })
    elif payload.history:
        for h in payload.history[-6:]:
            history_messages.append({"role": h.role, "content": h.content})

    # Step 2: Advanced Hybrid Semantic & Keyword RAG Search with Context Awareness
    relevant_articles = retrieval_service.search_relevant_news(
        query=payload.message,
        category=payload.category_hint,
        limit=4,
        history_messages=history_messages,
    )

    # If user provided an article context ID (e.g. "Discuss with FRIDAY")
    if payload.article_context_id:
        specific_article = retrieval_service.get_article_by_id(payload.article_context_id)
        if specific_article:
            relevant_articles = [specific_article] + [a for a in relevant_articles if a["id"] != payload.article_context_id]

    # Add current user message to conversation history
    history_messages.append({"role": "user", "content": payload.message})

    # Step 3: Call AI Provider with Graceful Grounded Fallback
    ai_res = None
    if provider.is_configured():
        try:
            ai_res = await provider.generate_response(
                messages=history_messages,
                system_instruction=FRIDAY_SYSTEM_PROMPT,
                context_documents=relevant_articles,
                temperature=payload.temperature,
            )
        except Exception as ex:
            logger.warning(f"Live Gemini provider returned error, falling back to verified RAG grounding: {ex}")
            ai_res = None

    # If Gemini is unconfigured or unavailable, generate verified RAG-grounded synthesis
    if not ai_res:
        citations_list = []
        doc_summaries = []
        if relevant_articles:
            for d in relevant_articles[:3]:
                citations_list.append({
                    "id": d.get("id"),
                    "title": d.get("headline", ""),
                    "publisher": d.get("source_name", "Verified Publisher"),
                    "published_at": d.get("published_at"),
                    "url": d.get("article_url", ""),
                })
                snippet = d.get("detailed_overview") or d.get("description") or d.get("headline")
                # Format first 250 characters of snippet
                clean_snippet = snippet.split("\n")[0] if "\n" in snippet else snippet
                doc_summaries.append(
                    f"**{d.get('headline')}** (Reported by *{d.get('source_name')}*):\n{clean_snippet}"
                )

            synthesis_text = (
                f"Based on verified reporting from FRIDAY's technology news database, here are the most recent developments:\n\n"
                + "\n\n".join(doc_summaries)
                + "\n\n*Grounding: These findings are retrieved directly from verified technology publisher feeds in FRIDAY's database. Click the cited source links below to read the primary documentation.*"
            )
        else:
            synthesis_text = (
                "I searched FRIDAY's collected technology news database, but found no recent articles matching your specific query. "
                "You can explore recent industry bulletins across Artificial Intelligence, Semiconductors, Cybersecurity, and Cloud on the main dashboard."
            )

        ai_res = {
            "content": synthesis_text,
            "provider": "rag_grounding_engine",
            "model": "FRIDAY RAG Grounding Engine",
            "sources_cited": citations_list,
        }

    # Step 4: Persist conversation in database if user is authenticated
    if current_user:
        user_msg = ChatMessage(
            user_id=current_user.id,
            conversation_id=conversation_id,
            role="user",
            content=payload.message,
        )
        assistant_msg = ChatMessage(
            user_id=current_user.id,
            conversation_id=conversation_id,
            role="assistant",
            content=ai_res["content"],
        )
        db.add(user_msg)
        db.add(assistant_msg)
        db.commit()

    citations = [
        AISourceCitation(
            id=s.get("id"),
            title=s.get("title", ""),
            publisher=s.get("publisher", ""),
            published_at=s.get("published_at"),
            url=s.get("url", ""),
        )
        for s in ai_res.get("sources_cited", [])
    ]

    return AIChatResponse(
        success=True,
        response=ai_res["content"],
        conversation_id=conversation_id,
        sources_cited=citations,
        has_database_grounding=len(citations) > 0,
        provider=ai_res["provider"],
        model=ai_res["model"],
    )


@router.post("/summarize", response_model=ArticleSummarizeResponse, summary="Summarize a news article")
async def summarize_article(
    payload: ArticleSummarizeRequest,
    db: Session = Depends(get_db),
) -> ArticleSummarizeResponse:
    """Generates structured or targeted AI summaries with caching."""
    provider = GeminiProvider()
    retrieval_service = NewsRetrievalService(db)

    # Resolve headline, content, and publisher
    headline = payload.headline or ""
    content = payload.content or ""
    publisher = payload.publisher or "Verified Tech Source"
    article_url = payload.article_url

    if payload.article_id:
        db_art = retrieval_service.get_article_by_id(payload.article_id)
        if db_art:
            headline = db_art["headline"]
            content = db_art["description"] or headline
            publisher = db_art["source_name"]
            article_url = db_art["article_url"]

    if not headline:
        raise HTTPException(status_code=400, detail="Article headline or valid article_id is required for summarization.")

    cache_key = f"{payload.article_id}:{payload.style}:{headline}"
    if cache_key in _SUMMARY_CACHE:
        cached_resp = _SUMMARY_CACHE[cache_key]
        cached_resp.cached = True
        return cached_resp

    if not provider.is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini API key is not configured for article summarization. Set FRIDAY_GEMINI_API_KEY in .env.",
        )

    ai_res = await provider.summarize_article(
        article_title=headline,
        article_content=content,
        source_name=publisher,
        article_url=article_url,
        summary_style=payload.style,
    )

    summary_text = ai_res.get("content", "")

    # Parse key takeaways if available
    takeaways = [
        line.lstrip("•*-123456789. ")
        for line in summary_text.splitlines()
        if line.strip().startswith(("-", "*", "•", "1.", "2.", "3.", "4.", "5."))
    ]

    response = ArticleSummarizeResponse(
        success=True,
        article_id=payload.article_id,
        headline=headline,
        publisher=publisher,
        article_url=article_url,
        style=payload.style,
        summary=summary_text,
        key_takeaways=takeaways[:5],
        why_it_matters=None,
        cached=False,
    )

    _SUMMARY_CACHE[cache_key] = response
    return response


@router.get("/voice-config", response_model=VoiceConfigResponse, summary="Get voice configuration")
async def get_voice_configuration(
    gender: Optional[str] = None,
) -> VoiceConfigResponse:
    """Returns the active voice profile, speaking rate, and recommended neural voice identifiers."""
    tts_provider = get_tts_provider(gender_override=gender)
    info = tts_provider.get_voice_info()
    return VoiceConfigResponse(
        success=True,
        provider=info["provider"],
        voice_name=info["voice_name"],
        voice_id=info["voice_id"],
        gender=info.get("gender", "male"),
        language=info.get("language", "en-US"),
        speaking_rate=info.get("speaking_rate", 1.0),
        playback_mode=info.get("playback_mode", "client_speech_synthesis_with_neural_selection"),
        recommended_voices=info.get("recommended_voices", []),
    )
