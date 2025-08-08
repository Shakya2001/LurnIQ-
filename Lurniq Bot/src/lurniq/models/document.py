"""Document processing related Pydantic models."""

from datetime import datetime
from typing import Optional, List, Dict, Any, Literal, Union
from pydantic import BaseModel, Field
from enum import Enum


class DocumentFormat(str, Enum):
    """Supported document formats."""
    JSON = "json"
    MARKDOWN = "markdown"
    PDF = "pdf"
    TXT = "txt"


class ProcessingStatus(str, Enum):
    """Document processing status."""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    SKIPPED = "skipped"


class ReferenceLink(BaseModel):
    """Model for reference links in documents."""
    title: str = Field(..., description="Title of the reference")
    url: str = Field(..., description="URL of the reference")
    description: Optional[str] = Field(None, description="Description of the reference")
    difficulty: Optional[str] = Field(None, description="Difficulty level of the reference")


class DocumentMetadata(BaseModel):
    """Metadata for documents."""
    title: Optional[str] = Field(None, description="Document title")
    author: Optional[str] = Field(None, description="Document author")
    created_date: Optional[datetime] = Field(None, description="Document creation date")
    language: str = Field("en", description="Document language")
    category: Optional[str] = Field(None, description="Document category")
    difficulty: Optional[str] = Field(None, description="Content difficulty level")
    topics: List[str] = Field(default_factory=list, description="Document topics")
    source_url: Optional[str] = Field(None, description="Original source URL")
    reference_links: List[ReferenceLink] = Field(default_factory=list, description="Reference links from the document")
    file_size_bytes: Optional[int] = Field(None, ge=0, description="File size in bytes")
    page_count: Optional[int] = Field(None, ge=0, description="Number of pages (for PDFs)")


class DocumentChunk(BaseModel):
    """Model for document chunks."""
    chunk_id: str = Field(..., description="Unique chunk identifier")
    document_id: str = Field(..., description="Parent document ID")
    content: str = Field(..., description="Chunk text content")
    chunk_index: int = Field(..., ge=0, description="Chunk position in document")
    start_position: int = Field(..., ge=0, description="Start character position")
    end_position: int = Field(..., ge=0, description="End character position")
    word_count: int = Field(..., ge=0, description="Number of words in chunk")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Chunk metadata")
    section_title: Optional[str] = Field(None, description="Section or heading title")
    page_number: Optional[int] = Field(None, description="Page number (for PDFs)")


class ProcessedDocument(BaseModel):
    """Model for fully processed documents."""
    document_id: str = Field(..., description="Unique document identifier")
    file_path: str = Field(..., description="Original file path")
    format: DocumentFormat = Field(..., description="Document format")
    status: ProcessingStatus = Field(..., description="Processing status")
    title: str = Field(..., description="Document title")
    content: str = Field(..., description="Full document content")
    chunks: List[DocumentChunk] = Field(default_factory=list, description="Document chunks")
    metadata: DocumentMetadata = Field(..., description="Document metadata")
    processing_time_ms: Optional[float] = Field(None, ge=0, description="Processing time")
    error_message: Optional[str] = Field(None, description="Error message if failed")
    processed_at: datetime = Field(default_factory=datetime.utcnow)
    checksum: Optional[str] = Field(None, description="File checksum for change detection")


class ProcessingJob(BaseModel):
    """Model for document processing jobs."""
    job_id: str = Field(..., description="Unique job identifier")
    file_paths: List[str] = Field(..., description="Files to process")
    status: ProcessingStatus = Field(ProcessingStatus.PENDING, description="Job status")
    total_files: int = Field(..., ge=0, description="Total number of files")
    processed_files: int = Field(0, ge=0, description="Number of processed files")
    failed_files: int = Field(0, ge=0, description="Number of failed files")
    start_time: Optional[datetime] = Field(None, description="Job start time")
    end_time: Optional[datetime] = Field(None, description="Job completion time")
    error_messages: List[str] = Field(default_factory=list, description="Error messages")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ProcessingConfig(BaseModel):
    """Configuration for document processing."""
    chunk_size: int = Field(1000, ge=100, le=5000, description="Target chunk size in characters")
    chunk_overlap: int = Field(200, ge=0, le=500, description="Overlap between chunks")
    min_chunk_size: int = Field(100, ge=50, le=500, description="Minimum chunk size")
    preserve_formatting: bool = Field(True, description="Whether to preserve text formatting")
    extract_metadata: bool = Field(True, description="Whether to extract metadata")
    skip_images: bool = Field(True, description="Whether to skip image content")
    languages: List[str] = Field(["en"], description="Supported languages")


class ChunkingStrategy(str, Enum):
    """Document chunking strategies."""
    FIXED_SIZE = "fixed_size"
    SENTENCE_BOUNDARY = "sentence_boundary"
    PARAGRAPH = "paragraph"
    SECTION = "section"
    SEMANTIC = "semantic"


class ExtractionResult(BaseModel):
    """Result of text extraction from a document."""
    success: bool = Field(..., description="Whether extraction succeeded")
    content: str = Field("", description="Extracted text content")
    metadata: DocumentMetadata = Field(..., description="Extracted metadata")
    extraction_time_ms: float = Field(..., ge=0, description="Time taken to extract")
    error_message: Optional[str] = Field(None, description="Error message if failed")
    format_detected: Optional[DocumentFormat] = Field(None, description="Detected format")


class ProcessingStats(BaseModel):
    """Statistics for document processing operations."""
    total_documents: int = Field(0, ge=0)
    processed_documents: int = Field(0, ge=0)
    failed_documents: int = Field(0, ge=0)
    total_chunks: int = Field(0, ge=0)
    average_processing_time_ms: float = Field(0.0, ge=0)
    documents_by_format: Dict[str, int] = Field(default_factory=dict)
    last_processed: Optional[datetime] = Field(None)
