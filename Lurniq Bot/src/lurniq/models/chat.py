"""Chat-related Pydantic models for LurnIQ."""

from datetime import datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, Field
from enum import Enum


class ResponseType(str, Enum):
    """Types of responses the bot can provide."""
    SIMPLE = "simple"
    DETAILED = "detailed"
    REFUSAL = "refusal"


class ChatRequest(BaseModel):
    """Request model for chat endpoint."""
    message: str = Field(..., min_length=1, max_length=2000, description="User's message")
    user_id: Optional[str] = Field(None, description="User identifier for memory tracking")
    session_id: Optional[str] = Field(None, description="Session identifier")
    response_type: Optional[ResponseType] = Field(None, description="Preferred response type")
    include_study_links: bool = Field(False, description="Whether to include study links")


class StudyLink(BaseModel):
    """Model for study resource links."""
    title: str = Field(..., description="Title of the resource")
    url: str = Field(..., description="URL to the resource")
    description: Optional[str] = Field(None, description="Brief description of the resource")
    difficulty: Optional[Literal["beginner", "intermediate", "advanced"]] = Field(None)


class ChatResponse(BaseModel):
    """Response model for chat endpoint."""
    message: str = Field(..., description="Bot's response message")
    response_type: ResponseType = Field(..., description="Type of response provided")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score for the response")
    topics: List[str] = Field(default_factory=list, description="Topics covered in the response")
    study_links: List[StudyLink] = Field(default_factory=list, description="Additional study resources")
    ref_links: List[StudyLink] = Field(default_factory=list, description="Reference links from retrieved documents")
    is_graphic_design_related: bool = Field(..., description="Whether the question was about graphic design")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    session_id: Optional[str] = Field(None)


class ChatError(BaseModel):
    """Error model for chat responses."""
    error: str = Field(..., description="Error message")
    error_code: str = Field(..., description="Error code")
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class HealthStatus(BaseModel):
    """Health check response model."""
    status: Literal["healthy", "unhealthy"] = Field(..., description="Overall health status")
    bot_name: str = Field(..., description="Name of the bot")
    version: str = Field(..., description="API version")
    services: dict[str, str] = Field(..., description="Status of individual services")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
