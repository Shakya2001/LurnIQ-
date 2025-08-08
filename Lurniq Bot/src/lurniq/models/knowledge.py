"""Knowledge base related Pydantic models."""

from datetime import datetime
from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field
from enum import Enum


class KnowledgeFormat(str, Enum):
    """Supported knowledge base file formats."""
    JSON = "json"
    MARKDOWN = "markdown"
    PDF = "pdf"


class DifficultyLevel(str, Enum):
    """Difficulty levels for knowledge content."""
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class KnowledgeCategory(str, Enum):
    """Categories of graphic design knowledge."""
    DESIGN_PRINCIPLES = "design_principles"
    COLOR_THEORY = "color_theory"
    TYPOGRAPHY = "typography"
    LAYOUT = "layout"
    VISUAL_HIERARCHY = "visual_hierarchy"
    COMPOSITION = "composition"
    DESIGN_LAWS = "design_laws"
    BRANDING = "branding"
    BASICS = "basics"


class KnowledgeEntry(BaseModel):
    """Base model for a knowledge base entry."""
    id: str = Field(..., description="Unique identifier for the entry")
    title: str = Field(..., description="Title of the knowledge entry")
    content: str = Field(..., description="Main content text")
    category: KnowledgeCategory = Field(..., description="Category of the knowledge")
    difficulty: DifficultyLevel = Field(..., description="Difficulty level")
    topics: List[str] = Field(default_factory=list, description="Related topics/tags")
    source_file: str = Field(..., description="Original source file path")
    source_format: KnowledgeFormat = Field(..., description="Format of the source file")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional metadata")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class ProcessedDocument(BaseModel):
    """Model for a processed document chunk."""
    chunk_id: str = Field(..., description="Unique identifier for the chunk")
    document_id: str = Field(..., description="Parent document identifier")
    content: str = Field(..., description="Chunk content")
    chunk_index: int = Field(..., ge=0, description="Index of chunk in document")
    start_char: int = Field(..., ge=0, description="Starting character position")
    end_char: int = Field(..., ge=0, description="Ending character position")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Chunk-specific metadata")


class StudyResource(BaseModel):
    """Model for study resources and links."""
    id: str = Field(..., description="Unique identifier")
    title: str = Field(..., description="Resource title")
    url: str = Field(..., description="Resource URL")
    description: Optional[str] = Field(None, description="Resource description")
    category: KnowledgeCategory = Field(..., description="Related category")
    difficulty: DifficultyLevel = Field(..., description="Difficulty level")
    topics: List[str] = Field(default_factory=list, description="Related topics")
    resource_type: Literal["article", "tutorial", "video", "book", "course", "tool"] = Field(
        ..., description="Type of resource"
    )
    is_free: bool = Field(True, description="Whether the resource is free")
    rating: Optional[float] = Field(None, ge=0.0, le=5.0, description="Resource rating")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class KnowledgeStats(BaseModel):
    """Statistics about the knowledge base."""
    total_entries: int = Field(..., ge=0)
    entries_by_category: Dict[str, int] = Field(default_factory=dict)
    entries_by_difficulty: Dict[str, int] = Field(default_factory=dict)
    entries_by_format: Dict[str, int] = Field(default_factory=dict)
    last_updated: datetime = Field(default_factory=datetime.utcnow)
