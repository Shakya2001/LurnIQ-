"""Chat API endpoints for LurnIQ."""

import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import JSONResponse

from lurniq.models.chat import ChatRequest, ChatResponse, HealthStatus, ChatError, ResponseType
from lurniq.models.memory import ConversationSession, ConversationStatus
from lurniq.services.rag_service import rag_service
from lurniq.services.mongodb_service import mongodb_service
from lurniq.services.opik_service import opik_service
from lurniq.config import settings

router = APIRouter(prefix="/api/v1", tags=["chat"])


async def get_or_create_session(user_id: Optional[str], session_id: Optional[str]) -> str:
    """Get existing session or create a new one."""
    if session_id:
        # Check if session exists
        session = await mongodb_service.get_session(session_id)
        if session:
            return session_id
    
    # Create new session
    new_session_id = f"session_{uuid.uuid4().hex[:12]}"
    
    session = ConversationSession(
        session_id=new_session_id,
        user_id=user_id or f"user_{uuid.uuid4().hex[:8]}",
        status=ConversationStatus.ACTIVE,
        start_time=datetime.utcnow(),
        end_time=None,
        interaction_count=0,
        topics_covered=[],
        satisfaction_rating=None,
        metadata={}
    )
    
    await mongodb_service.create_session(session)
    return new_session_id


@opik_service.track(name="chat_endpoint")
@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Main chat endpoint for LurnIQ.
    
    Processes user messages and returns AI-generated responses focused on
    graphic design fundamentals.
    """
    try:
        # Validate input
        if not request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        # Get or create session
        session_id = await get_or_create_session(request.user_id, request.session_id)
        user_id = request.user_id or f"user_{uuid.uuid4().hex[:8]}"
        
        # Get conversation history if available
        conversation_history = []
        if session_id:
            try:
                history = await mongodb_service.get_conversation_history(user_id, session_id, limit=6)
                conversation_history = history
            except Exception as e:
                # Log but don't fail if history retrieval fails
                print(f"Warning: Could not retrieve conversation history: {e}")
        
        # Build search filters if needed
        filters = {}
        # You could add user preference-based filtering here
        
        # Generate response using RAG pipeline
        response = await rag_service.generate_rag_response(
            user_query=request.message,
            user_id=user_id,
            session_id=session_id,
            conversation_history=conversation_history,
            filters=filters
        )
        
        # Update session with new interaction
        if session_id:
            try:
                session = await mongodb_service.get_session(session_id)
                if session:
                    session.interaction_count += 1
                    session.end_time = datetime.utcnow()
                    # Add topics if this was a graphic design question
                    if response.is_graphic_design_related and response.topics:
                        for topic in response.topics:
                            if topic not in session.topics_covered:
                                session.topics_covered.append(topic)
                    await mongodb_service.update_session(session)
            except Exception as e:
                print(f"Warning: Could not update session: {e}")
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in chat endpoint: {str(e)}")
        
        # Return error response in the expected format
        return ChatResponse(
            message="I apologize, but I'm experiencing technical difficulties. Please try again in a moment.",
            response_type=ResponseType.SIMPLE,
            confidence=0.0,
            topics=[],
            study_links=[],
            ref_links=[],
            is_graphic_design_related=False,
            session_id=session_id if 'session_id' in locals() else None
        )


@router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str, limit: int = 20):
    """
    Get conversation history for a session.
    
    Args:
        session_id: Session identifier
        limit: Maximum number of messages to return
    """
    try:
        # Check if session exists
        session = await mongodb_service.get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get conversation history
        messages = await mongodb_service.get_conversation_history(session.user_id, session_id, limit=limit)
        
        return {
            "session_id": session_id,
            "message_count": len(messages),
            "messages": [
                {
                    "message_id": msg.message_id,
                    "user_message": msg.user_message,
                    "bot_response": msg.bot_response,
                    "timestamp": msg.timestamp,
                    "topics": msg.topics,
                    "confidence": msg.confidence_score,
                    "was_helpful": msg.was_helpful
                }
                for msg in messages
            ],
            "session_info": {
                "user_id": session.user_id,
                "status": session.status,
                "start_time": session.start_time,
                "interaction_count": session.interaction_count,
                "topics_covered": session.topics_covered
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error retrieving chat history: {str(e)}")
        raise HTTPException(status_code=500, detail="Could not retrieve chat history")


@router.post("/chat/feedback")
async def provide_feedback(
    session_id: str,
    message_id: str,
    was_helpful: bool,
    feedback_text: Optional[str] = None
):
    """
    Provide feedback on a chat response.
    
    Args:
        session_id: Session identifier
        message_id: Message identifier
        was_helpful: Whether the response was helpful
        feedback_text: Optional feedback text
    """
    try:
        # Update message with feedback
        # Note: This would require implementing a method to update specific messages
        # For now, we'll log the feedback
        
        feedback_data = {
            "session_id": session_id,
            "message_id": message_id,
            "was_helpful": was_helpful,
            "feedback_text": feedback_text,
            "timestamp": datetime.utcnow()
        }
        
        # Log feedback (in a real implementation, store this in database)
        print(f"Feedback received: {feedback_data}")
        
        return {
            "status": "success",
            "message": "Thank you for your feedback!"
        }
        
    except Exception as e:
        print(f"Error processing feedback: {str(e)}")
        raise HTTPException(status_code=500, detail="Could not process feedback")


@router.get("/chat/health", response_model=HealthStatus)
async def health_check():
    """
    Health check endpoint for the chat service.
    
    Returns the health status of all dependent services.
    """
    try:
        # Check health of all services
        health_status = await rag_service.health_check()
        
        overall_status = "healthy" if health_status["overall"] else "unhealthy"
        
        return HealthStatus(
            status=overall_status,
            bot_name="LurnIQ",
            version="1.0.0",
            services={
                "openai": "healthy" if health_status["openai"] else "unhealthy",
                "qdrant": "healthy" if health_status["qdrant"] else "unhealthy",
                "mongodb": "healthy" if health_status["mongodb"] else "unhealthy",
                "rag_pipeline": "healthy" if health_status["overall"] else "unhealthy"
            },
            timestamp=datetime.utcnow()
        )
        
    except Exception as e:
        print(f"Error in health check: {str(e)}")
        return HealthStatus(
            status="unhealthy",
            bot_name="LurnIQ",
            version="1.0.0",
            services={
                "openai": "unknown",
                "qdrant": "unknown", 
                "mongodb": "unknown",
                "rag_pipeline": "unhealthy"
            },
            timestamp=datetime.utcnow()
        )
