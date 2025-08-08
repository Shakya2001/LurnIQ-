"""Long-term memory related Pydantic models."""

from datetime import datetime
from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field
from enum import Enum


class UserLevel(str, Enum):
    """User expertise levels."""
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    UNKNOWN = "unknown"


class ConversationStatus(str, Enum):
    """Status of conversations."""
    ACTIVE = "active"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class InteractionType(str, Enum):
    """Types of user interactions."""
    QUESTION = "question"
    FOLLOW_UP = "follow_up"
    CLARIFICATION = "clarification"
    FEEDBACK = "feedback"


class UserProfile(BaseModel):
    """Model for user profiles and preferences."""
    user_id: str = Field(..., description="Unique user identifier")
    expertise_level: UserLevel = Field(UserLevel.UNKNOWN, description="User's expertise level")
    preferred_response_type: Optional[str] = Field(None, description="Preferred response style")
    interests: List[str] = Field(default_factory=list, description="User's interests/topics")
    learning_goals: List[str] = Field(default_factory=list, description="User's learning objectives")
    interaction_count: int = Field(0, ge=0, description="Total number of interactions")
    last_seen: Optional[datetime] = Field(None, description="Last interaction timestamp")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional user data")


class ConversationSession(BaseModel):
    """Model for conversation sessions."""
    session_id: str = Field(..., description="Unique session identifier")
    user_id: str = Field(..., description="User identifier")
    status: ConversationStatus = Field(ConversationStatus.ACTIVE, description="Session status")
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = Field(None, description="Session end time")
    interaction_count: int = Field(0, ge=0, description="Number of interactions in session")
    topics_covered: List[str] = Field(default_factory=list, description="Topics discussed")
    satisfaction_rating: Optional[int] = Field(None, ge=1, le=5, description="User satisfaction")
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ConversationMessage(BaseModel):
    """Model for individual conversation messages."""
    message_id: str = Field(..., description="Unique message identifier")
    session_id: str = Field(..., description="Session identifier")
    user_id: str = Field(..., description="User identifier")
    interaction_type: InteractionType = Field(..., description="Type of interaction")
    user_message: str = Field(..., description="User's message")
    bot_response: str = Field(..., description="Bot's response")
    response_type: str = Field(..., description="Type of response given")
    topics: List[str] = Field(default_factory=list, description="Topics in the message")
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Response confidence")
    was_helpful: Optional[bool] = Field(None, description="User feedback on helpfulness")
    processing_time_ms: float = Field(..., ge=0, description="Time to process the message")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class LearningProgress(BaseModel):
    """Model for tracking user learning progress."""
    user_id: str = Field(..., description="User identifier")
    topic: str = Field(..., description="Learning topic")
    current_level: UserLevel = Field(..., description="Current understanding level")
    questions_asked: int = Field(0, ge=0, description="Number of questions on this topic")
    concepts_learned: List[str] = Field(default_factory=list, description="Learned concepts")
    last_interaction: datetime = Field(default_factory=datetime.utcnow)
    mastery_score: float = Field(0.0, ge=0.0, le=1.0, description="Mastery level")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class UserAnalytics(BaseModel):
    """Model for user analytics and insights."""
    user_id: str = Field(..., description="User identifier")
    total_sessions: int = Field(0, ge=0)
    total_messages: int = Field(0, ge=0)
    average_session_length_minutes: float = Field(0.0, ge=0)
    most_asked_topics: List[str] = Field(default_factory=list)
    preferred_difficulty: Optional[str] = Field(None)
    engagement_score: float = Field(0.0, ge=0.0, le=1.0)
    last_updated: datetime = Field(default_factory=datetime.utcnow)


class MemoryQuery(BaseModel):
    """Model for querying conversation history."""
    user_id: str = Field(..., description="User identifier")
    session_id: Optional[str] = Field(None, description="Specific session")
    topic: Optional[str] = Field(None, description="Topic filter")
    limit: int = Field(10, ge=1, le=100, description="Maximum results")
    days_back: int = Field(30, ge=1, le=365, description="Days to look back")


class MemoryResult(BaseModel):
    """Model for memory query results."""
    messages: List[ConversationMessage] = Field(..., description="Retrieved messages")
    user_profile: Optional[UserProfile] = Field(None, description="User profile")
    learning_progress: List[LearningProgress] = Field(default_factory=list)
    total_found: int = Field(..., ge=0, description="Total matching messages")
    query_time_ms: float = Field(..., ge=0, description="Query execution time")
