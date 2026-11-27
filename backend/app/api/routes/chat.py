"""Chat history API router."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models.chat_message import ChatMessage
from app.models.user import User
from app.schemas.chat import ChatMessageCreate, ChatMessageResponse

router = APIRouter(prefix="/chat", tags=["Chat History"])


@router.get(
    "/history",
    response_model=List[ChatMessageResponse],
    summary="Get all chat messages for current user",
)
async def get_all_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ChatMessageResponse]:
    """Retrieves all chat messages for the current user ordered by timestamp."""
    stmt = (
        select(ChatMessage)
        .where(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.timestamp.asc())
    )
    messages = db.scalars(stmt).all()
    return [ChatMessageResponse.model_validate(m) for m in messages]


@router.get(
    "/history/{conversation_id}",
    response_model=List[ChatMessageResponse],
    summary="Get messages for a specific conversation thread",
)
async def get_conversation_history(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ChatMessageResponse]:
    """Retrieves messages for a particular conversation belonging to the user."""
    stmt = (
        select(ChatMessage)
        .where(
            ChatMessage.user_id == current_user.id,
            ChatMessage.conversation_id == conversation_id,
        )
        .order_by(ChatMessage.timestamp.asc())
    )
    messages = db.scalars(stmt).all()
    return [ChatMessageResponse.model_validate(m) for m in messages]


@router.post(
    "/history",
    response_model=ChatMessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a chat message to history",
)
async def save_chat_message(
    payload: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatMessageResponse:
    """Stores a user or assistant message to database history."""
    msg = ChatMessage(
        user_id=current_user.id,
        conversation_id=payload.conversation_id.strip(),
        role=payload.role.strip(),
        content=payload.content.strip(),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return ChatMessageResponse.model_validate(msg)


@router.delete(
    "/history/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a conversation thread",
)
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Deletes all messages in a conversation thread for the current user."""
    stmt = delete(ChatMessage).where(
        ChatMessage.user_id == current_user.id,
        ChatMessage.conversation_id == conversation_id,
    )
    res = db.execute(stmt)
    db.commit()

    if res.rowcount == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or does not belong to you.",
        )
    return None
