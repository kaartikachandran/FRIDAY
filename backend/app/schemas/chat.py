"""Chat history schemas."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ChatMessageCreate(BaseModel):
    conversation_id: str = Field(..., min_length=1, max_length=100)
    role: str = Field(..., pattern="^(user|assistant|bot)$")
    content: str = Field(..., min_length=1)


class ChatMessageResponse(ChatMessageCreate):
    id: int
    user_id: int
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)
