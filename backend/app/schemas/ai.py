"""Pydantic schemas for AI queries, summarization, and female voice settings (Stage 11)."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AIChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text")


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User's query")
    conversation_id: Optional[str] = Field(None, description="Thread identifier to maintain conversation context")
    article_context_id: Optional[int] = Field(None, description="Optional article ID for contextual discussions")
    category_hint: Optional[str] = Field(None, description="Optional technology domain hint")
    temperature: Optional[float] = Field(None, ge=0.0, le=1.0)
    history: Optional[List[AIChatMessage]] = Field(default_factory=list, description="Prior conversation messages for follow-up context")


class AISourceCitation(BaseModel):
    id: Optional[int] = None
    title: str
    publisher: str
    published_at: Optional[str] = None
    url: str


class AIChatResponse(BaseModel):
    success: bool = True
    response: str
    conversation_id: str
    sources_cited: List[AISourceCitation] = []
    has_database_grounding: bool = False
    provider: str
    model: str


class ArticleSummarizeRequest(BaseModel):
    article_id: Optional[int] = Field(None, description="Existing article ID from news database")
    headline: Optional[str] = Field(None, description="Headline if summarizing external or demo article")
    content: Optional[str] = Field(None, description="Text snippet to summarize")
    publisher: Optional[str] = Field(None, description="Publisher name")
    article_url: Optional[str] = Field(None, description="Original source link")
    style: str = Field("balanced", description="One of: 'short', 'detailed', 'why_it_matters', 'technical', 'takeaways', 'balanced'")


class ArticleSummarizeResponse(BaseModel):
    success: bool = True
    article_id: Optional[int] = None
    headline: str
    publisher: str
    article_url: Optional[str] = None
    style: str
    summary: str
    key_takeaways: List[str] = []
    why_it_matters: Optional[str] = None
    cached: bool = False


class VoiceConfigResponse(BaseModel):
    success: bool = True
    provider: str
    voice_name: str
    voice_id: str
    gender: str = "male"
    language: str = "en-US"
    speaking_rate: float
    playback_mode: str
    recommended_voices: List[str] = []
