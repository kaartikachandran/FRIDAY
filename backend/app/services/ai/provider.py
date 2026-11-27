"""
Modular AI Provider Interface and Concrete Adapters (Stage 11).

Provides an abstract BaseAIProvider interface and implementations:
- GeminiProvider: uses Google Gemini models (default gemini-2.5-flash) via official REST API with httpx.
- Configurable fallback / mock providers for testing without consuming live API quotas.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional
import httpx

from app.config import (
    AI_GEMINI_API_KEY,
    AI_GEMINI_MODEL,
    AI_HTTP_TIMEOUT_SECONDS,
    AI_MAX_OUTPUT_TOKENS,
    AI_TEMPERATURE,
)


class BaseAIProvider(ABC):
    """Abstract base class for all LLM providers (Gemini, OpenAI, Anthropic, etc.)."""

    def __init__(self, provider_name: str, model_name: str):
        self.provider_name = provider_name
        self.model_name = model_name

    @abstractmethod
    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        system_instruction: Optional[str] = None,
        context_documents: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Generates conversational response given conversation history, system prompt, and context docs.
        
        Returns:
            {
                "content": str,
                "provider": str,
                "model": str,
                "sources_cited": List[Dict[str, Any]],
                "usage": Dict[str, Any]
            }
        """
        pass

    @abstractmethod
    async def summarize_article(
        self,
        article_title: str,
        article_content: str,
        source_name: Optional[str] = None,
        article_url: Optional[str] = None,
        summary_style: str = "balanced",  # "short", "detailed", "why_it_matters", "technical", "takeaways"
    ) -> Dict[str, Any]:
        """Generates structured or targeted article summary without fabricating facts."""
        pass


class GeminiProvider(BaseAIProvider):
    """Google Gemini AI implementation using the official v1beta REST API."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None,
    ):
        model = model_name or AI_GEMINI_MODEL or "gemini-2.5-flash"
        super().__init__(provider_name="gemini", model_name=model)
        self.api_key = api_key or AI_GEMINI_API_KEY
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"

    def is_configured(self) -> bool:
        """Returns True if a valid non-placeholder API key is configured."""
        if not self.api_key:
            return False
        cleaned = self.api_key.strip()
        # Check against empty or default placeholder strings
        if len(cleaned) < 15 or "your_gemini_api_key" in cleaned.lower():
            return False
        return True

    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        system_instruction: Optional[str] = None,
        context_documents: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> Dict[str, Any]:
        if not self.is_configured():
            raise ValueError(
                "Gemini API key is not configured. Please set FRIDAY_GEMINI_API_KEY in your backend .env file."
            )

        # Build contents payload in Gemini format
        contents = []
        for msg in messages:
            role = "user" if msg.get("role") in ("user", "human") else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg.get("content", "")}]
            })

        # Inject RAG context into prompt if provided
        effective_system = system_instruction or ""
        sources_cited = []
        if context_documents:
            context_block = "\n\n--- VERIFIED RECENT NEWS FROM FRIDAY DATABASE ---\n"
            for idx, doc in enumerate(context_documents, start=1):
                doc_title = doc.get("headline", "")
                doc_desc = doc.get("description", "")
                doc_src = doc.get("source_name", "Technology Feed")
                doc_date = doc.get("published_at", "")
                doc_url = doc.get("article_url", "")
                doc_id = doc.get("id")

                sources_cited.append({
                    "id": doc_id,
                    "title": doc_title,
                    "publisher": doc_src,
                    "published_at": doc_date,
                    "url": doc_url,
                })

                context_block += (
                    f"[{idx}] \"{doc_title}\"\n"
                    f"Publisher: {doc_src} | Date: {doc_date}\n"
                    f"URL: {doc_url}\n"
                    f"Summary: {doc_desc}\n\n"
                )
            context_block += (
                "--- END OF VERIFIED NEWS ---\n"
                "INSTRUCTION FOR SOURCES: When referencing the above verified news, mention the source and key findings clearly. "
                "Distinguish verified recent news from general background knowledge. Do not invent facts."
            )
            effective_system = f"{effective_system}\n\n{context_block}".strip()

        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature if temperature is not None else AI_TEMPERATURE,
                "maxOutputTokens": max_tokens or AI_MAX_OUTPUT_TOKENS,
            }
        }

        if effective_system:
            payload["systemInstruction"] = {
                "parts": [{"text": effective_system}]
            }

        url = f"{self.base_url}/models/{self.model_name}:generateContent?key={self.api_key}"

        async with httpx.AsyncClient(timeout=AI_HTTP_TIMEOUT_SECONDS) as client:
            resp = await client.post(url, json=payload, headers={"Content-Type": "application/json"})
            if resp.status_code == 400:
                err_detail = resp.json().get("error", {}).get("message", "Invalid request to Gemini API")
                raise ValueError(f"Gemini API Error (400): {err_detail}")
            elif resp.status_code == 403 or resp.status_code == 401:
                raise PermissionError("Gemini API key is invalid or unauthorized. Please verify FRIDAY_GEMINI_API_KEY.")
            elif resp.status_code == 429:
                raise RuntimeError("Gemini API rate limit exceeded. Please retry in a moment.")
            elif resp.status_code >= 500:
                raise RuntimeError(f"Gemini service error ({resp.status_code}): {resp.text}")

            resp.raise_for_status()
            data = resp.json()

        # Extract model text
        candidates = data.get("candidates", [])
        if not candidates:
            return {
                "content": "I apologize, but I could not generate a response for that query.",
                "provider": self.provider_name,
                "model": self.model_name,
                "sources_cited": sources_cited,
                "usage": data.get("usageMetadata", {})
            }

        first_candidate = candidates[0]
        content_parts = first_candidate.get("content", {}).get("parts", [])
        response_text = "".join(part.get("text", "") for part in content_parts)

        return {
            "content": response_text.strip(),
            "provider": self.provider_name,
            "model": self.model_name,
            "sources_cited": sources_cited,
            "usage": data.get("usageMetadata", {})
        }

    async def summarize_article(
        self,
        article_title: str,
        article_content: str,
        source_name: Optional[str] = None,
        article_url: Optional[str] = None,
        summary_style: str = "balanced",
    ) -> Dict[str, Any]:
        """Summarizes a technology article according to requested style."""
        style_instructions = {
            "short": "Provide a concise 2-3 sentence executive briefing of this technology news.",
            "detailed": "Provide a comprehensive, multi-paragraph breakdown of this technology story covering the technical details, background, and current status.",
            "why_it_matters": "Explain clearly why this technology news matters for software engineers, enterprise tech leaders, and the broader industry.",
            "technical": "Provide a deep technical explanation focusing on architecture, hardware/software specifications, and implementation details.",
            "takeaways": "Extract 3 to 5 clear, actionable bullet points outlining the core facts and implications.",
            "balanced": "Provide a balanced briefing including a 2-sentence overview, why it matters, and key technical takeaways.",
        }

        chosen_instruction = style_instructions.get(summary_style, style_instructions["balanced"])

        system_prompt = (
            "You are FRIDAY, an elite global technology AI companion. "
            "Your task is to summarize and analyze technology news accurately without inventing facts. "
            "Always cite the source and preserve original meaning."
        )

        user_prompt = (
            f"Please analyze and summarize the following technology article:\n\n"
            f"Title: {article_title}\n"
            f"Source: {source_name or 'Verified Publisher'}\n"
            f"URL: {article_url or 'N/A'}\n"
            f"Content:\n{article_content}\n\n"
            f"Task Style ({summary_style}): {chosen_instruction}"
        )

        messages = [{"role": "user", "content": user_prompt}]
        return await self.generate_response(messages=messages, system_instruction=system_prompt)
