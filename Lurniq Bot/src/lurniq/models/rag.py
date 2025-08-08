"""RAG and vector-related Pydantic models."""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class VectorEmbedding(BaseModel):
    """Model for vector embeddings."""
    vector: List[float] = Field(..., description="The embedding vector")
    dimension: int = Field(..., gt=0, description="Dimension of the vector")
    model: str = Field(..., description="Model used to generate the embedding")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class QdrantPoint(BaseModel):
    """Model for a Qdrant vector point."""
    id: str = Field(..., description="Unique point identifier")
    vector: List[float] = Field(..., description="Vector embedding")
    payload: Dict[str, Any] = Field(default_factory=dict, description="Associated metadata")


class SearchQuery(BaseModel):
    """Model for search queries."""
    query: str = Field(..., min_length=1, description="Search query text")
    limit: int = Field(5, ge=1, le=50, description="Maximum number of results")
    threshold: float = Field(0.7, ge=0.0, le=1.0, description="Similarity threshold")
    filter_category: Optional[str] = Field(None, description="Category filter")
    filter_difficulty: Optional[str] = Field(None, description="Difficulty filter")


class SearchResult(BaseModel):
    """Model for search results."""
    id: str = Field(..., description="Document/chunk identifier")
    content: str = Field(..., description="Matched content")
    score: float = Field(..., ge=0.0, le=1.0, description="Similarity score")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Document metadata")
    category: Optional[str] = Field(None, description="Content category")
    difficulty: Optional[str] = Field(None, description="Content difficulty")


class RAGContext(BaseModel):
    """Model for RAG context retrieved from vector search."""
    query: str = Field(..., description="Original query")
    results: List[SearchResult] = Field(..., description="Search results")
    total_results: int = Field(..., ge=0, description="Total number of results found")
    search_time_ms: float = Field(..., ge=0, description="Search time in milliseconds")
    retrieved_at: datetime = Field(default_factory=datetime.utcnow)


class EmbeddingRequest(BaseModel):
    """Request model for generating embeddings."""
    text: str = Field(..., min_length=1, description="Text to embed")
    model: str = Field("text-embedding-3-small", description="Embedding model to use")
    normalize: bool = Field(True, description="Whether to normalize the embedding")


class EmbeddingResponse(BaseModel):
    """Response model for embedding generation."""
    embedding: List[float] = Field(..., description="Generated embedding vector")
    dimension: int = Field(..., description="Embedding dimension")
    model: str = Field(..., description="Model used")
    usage: Dict[str, int] = Field(default_factory=dict, description="Token usage info")


class VectorSearchStats(BaseModel):
    """Statistics for vector search operations."""
    total_searches: int = Field(..., ge=0)
    average_search_time_ms: float = Field(..., ge=0)
    average_results_per_search: float = Field(..., ge=0)
    most_common_queries: List[str] = Field(default_factory=list)
    last_search: Optional[datetime] = Field(None)
