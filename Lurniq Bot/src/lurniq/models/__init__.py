"""Pydantic models for LurnIQ chatbot."""

# Chat models
from .chat import (
    ResponseType,
    ChatRequest,
    StudyLink,
    ChatResponse,
    ChatError,
    HealthStatus,
)

# Knowledge models
from .knowledge import (
    KnowledgeFormat,
    DifficultyLevel,
    KnowledgeCategory,
    KnowledgeEntry,
    ProcessedDocument as KnowledgeProcessedDocument,
    StudyResource,
    KnowledgeStats,
)

# RAG models
from .rag import (
    VectorEmbedding,
    QdrantPoint,
    SearchQuery,
    SearchResult,
    RAGContext,
    EmbeddingRequest,
    EmbeddingResponse,
    VectorSearchStats,
)

# Memory models
from .memory import (
    UserLevel,
    ConversationStatus,
    InteractionType,
    UserProfile,
    ConversationSession,
    ConversationMessage,
    LearningProgress,
    UserAnalytics,
    MemoryQuery,
    MemoryResult,
)

# Document models
from .document import (
    DocumentFormat,
    ProcessingStatus,
    DocumentMetadata,
    DocumentChunk,
    ProcessedDocument,
    ProcessingJob,
    ProcessingConfig,
    ChunkingStrategy,
    ExtractionResult,
    ProcessingStats,
)

__all__ = [
    # Chat models
    "ResponseType",
    "ChatRequest",
    "StudyLink",
    "ChatResponse", 
    "ChatError",
    "HealthStatus",
    # Knowledge models
    "KnowledgeFormat",
    "DifficultyLevel",
    "KnowledgeCategory",
    "KnowledgeEntry",
    "KnowledgeProcessedDocument",
    "StudyResource",
    "KnowledgeStats",
    # RAG models
    "VectorEmbedding",
    "QdrantPoint",
    "SearchQuery",
    "SearchResult",
    "RAGContext",
    "EmbeddingRequest",
    "EmbeddingResponse",
    "VectorSearchStats",
    # Memory models
    "UserLevel",
    "ConversationStatus",
    "InteractionType",
    "UserProfile",
    "ConversationSession",
    "ConversationMessage",
    "LearningProgress",
    "UserAnalytics",
    "MemoryQuery",
    "MemoryResult",
    # Document models
    "DocumentFormat",
    "ProcessingStatus",
    "DocumentMetadata",
    "DocumentChunk",
    "ProcessedDocument",
    "ProcessingJob",
    "ProcessingConfig",
    "ChunkingStrategy",
    "ExtractionResult",
    "ProcessingStats",
]
