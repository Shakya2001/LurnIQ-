"""Document processing service for multiple file formats."""

import asyncio
import json
import hashlib
import logging
import uuid
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
import markdown
import pdfplumber
import pypdf

from lurniq.config import settings
from lurniq.models.document import (
    DocumentFormat, ProcessingStatus, DocumentMetadata, 
    DocumentChunk, ProcessedDocument, ProcessingJob,
    ProcessingConfig, ChunkingStrategy, ExtractionResult,
    ReferenceLink
)

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Service for processing documents in multiple formats."""
    
    def __init__(self, config: Optional[ProcessingConfig] = None):
        """Initialize the document processor."""
        self.config = config or ProcessingConfig(
            chunk_size=1000,
            chunk_overlap=200,
            min_chunk_size=100,
            preserve_formatting=True,
            extract_metadata=True,
            skip_images=True,
            languages=["en"]
        )
    
    def _create_default_metadata(self, title: Optional[str] = None) -> DocumentMetadata:
        """Create DocumentMetadata with default values."""
        return DocumentMetadata(
            title=title,
            author=None,
            created_date=None,
            language="en",
            category=None,
            difficulty=None,
            topics=[],
            source_url=None,
            file_size_bytes=None,
            page_count=None
        )
    
    def detect_format(self, file_path: str) -> DocumentFormat:
        """Detect document format from file extension."""
        path = Path(file_path)
        extension = path.suffix.lower()
        
        format_mapping = {
            '.json': DocumentFormat.JSON,
            '.md': DocumentFormat.MARKDOWN,
            '.markdown': DocumentFormat.MARKDOWN,
            '.pdf': DocumentFormat.PDF,
            '.txt': DocumentFormat.TXT
        }
        
        return format_mapping.get(extension, DocumentFormat.TXT)
    
    def calculate_checksum(self, file_path: str) -> str:
        """Calculate MD5 checksum for a file."""
        hash_md5 = hashlib.md5()
        try:
            with open(file_path, "rb") as f:
                for chunk in iter(lambda: f.read(4096), b""):
                    hash_md5.update(chunk)
            return hash_md5.hexdigest()
        except Exception as e:
            logger.error(f"Error calculating checksum for {file_path}: {str(e)}")
            return ""
    
    async def extract_text_from_json(self, file_path: str) -> ExtractionResult:
        """Extract text content from JSON files."""
        import time
        start_time = time.time()
        
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            # Extract text content based on common JSON structures
            content = ""
            metadata = self._create_default_metadata(title=Path(file_path).stem)
            
            if isinstance(data, dict):
                # Try to extract title and content
                metadata.title = data.get('title', Path(file_path).stem)
                
                # Common content fields
                content_fields = ['content', 'text', 'body', 'description']
                for field in content_fields:
                    if field in data and isinstance(data[field], str):
                        content += data[field] + "\n\n"
                
                # Extract metadata
                if 'author' in data:
                    metadata.author = data['author']
                if 'category' in data:
                    metadata.category = data['category']
                if 'difficulty' in data:
                    metadata.difficulty = data['difficulty']
                if 'topics' in data and isinstance(data['topics'], list):
                    metadata.topics = data['topics']
                if 'source_url' in data:
                    metadata.source_url = data['source_url']
                
                # Extract reference links
                if 'reference_links' in data and isinstance(data['reference_links'], list):
                    for link_data in data['reference_links']:
                        if isinstance(link_data, dict) and 'title' in link_data and 'url' in link_data:
                            ref_link = ReferenceLink(
                                title=link_data['title'],
                                url=link_data['url'],
                                description=link_data.get('description'),
                                difficulty=link_data.get('difficulty')
                            )
                            metadata.reference_links.append(ref_link)
                
                # If no content found in specific fields, stringify the whole object
                if not content.strip():
                    content = json.dumps(data, indent=2)
            
            elif isinstance(data, list):
                # Handle list of objects
                metadata.title = Path(file_path).stem
                for item in data:
                    if isinstance(item, dict):
                        for field in ['content', 'text', 'title', 'description']:
                            if field in item:
                                content += str(item[field]) + "\n"
                    else:
                        content += str(item) + "\n"
            
            else:
                content = str(data)
                metadata.title = Path(file_path).stem
            
            extraction_time = (time.time() - start_time) * 1000
            
            return ExtractionResult(
                success=True,
                content=content.strip(),
                metadata=metadata,
                extraction_time_ms=extraction_time,
                error_message=None,
                format_detected=DocumentFormat.JSON
            )
            
        except Exception as e:
            extraction_time = (time.time() - start_time) * 1000
            logger.error(f"Error extracting from JSON {file_path}: {str(e)}")
            
            return ExtractionResult(
                success=False,
                content="",
                metadata=self._create_default_metadata(title=Path(file_path).stem),
                extraction_time_ms=extraction_time,
                error_message=str(e),
                format_detected=DocumentFormat.JSON
            )
    
    async def extract_text_from_markdown(self, file_path: str) -> ExtractionResult:
        """Extract text content from Markdown files."""
        import time
        import re
        start_time = time.time()
        
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                md_content = f.read()
            
            # Parse markdown
            md = markdown.Markdown(extensions=['meta', 'toc'])
            html_content = md.convert(md_content)
            
            # Extract metadata from markdown meta extension
            metadata = self._create_default_metadata(title=Path(file_path).stem)
            
            # Handle metadata extraction more carefully
            if hasattr(md, 'Meta'):
                meta = getattr(md, 'Meta', {})
                if 'title' in meta:
                    metadata.title = ' '.join(meta['title'])
                if 'author' in meta:
                    metadata.author = ' '.join(meta['author'])
                if 'category' in meta:
                    metadata.category = ' '.join(meta['category'])
                if 'difficulty' in meta:
                    metadata.difficulty = ' '.join(meta['difficulty'])
                if 'topics' in meta:
                    metadata.topics = meta['topics']
                if 'source_url' in meta:
                    metadata.source_url = ' '.join(meta['source_url'])
            
            # Extract links from markdown content
            seen_urls = set()  # Track URLs to avoid duplicates
            
            # Pattern for markdown links: [text](url) or [text](url "title")
            link_pattern = r'\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)'
            links = re.findall(link_pattern, md_content)
            
            for link_text, link_url, link_title in links:
                # Skip relative links, internal anchors, and duplicates
                if link_url.startswith('http') and link_url not in seen_urls:
                    seen_urls.add(link_url)
                    ref_link = ReferenceLink(
                        title=link_title if link_title else link_text,
                        url=link_url,
                        description=f"Referenced in document: {link_text}"
                    )
                    metadata.reference_links.append(ref_link)
            
            # Also look for reference-style links [text]: url "title"
            ref_link_pattern = r'^\[([^\]]+)\]:\s*([^\s]+)(?:\s+"([^"]*)")?'
            ref_links = re.findall(ref_link_pattern, md_content, re.MULTILINE)
            
            for ref_text, ref_url, ref_title in ref_links:
                if ref_url.startswith('http') and ref_url not in seen_urls:
                    seen_urls.add(ref_url)
                    ref_link = ReferenceLink(
                        title=ref_title if ref_title else ref_text,
                        url=ref_url,
                        description=f"Reference link: {ref_text}"
                    )
                    metadata.reference_links.append(ref_link)
            
            # Use the original markdown content as it's more readable
            content = md_content
            
            extraction_time = (time.time() - start_time) * 1000
            
            return ExtractionResult(
                success=True,
                content=content,
                metadata=metadata,
                extraction_time_ms=extraction_time,
                error_message=None,
                format_detected=DocumentFormat.MARKDOWN
            )
            
        except Exception as e:
            extraction_time = (time.time() - start_time) * 1000
            logger.error(f"Error extracting from Markdown {file_path}: {str(e)}")
            
            return ExtractionResult(
                success=False,
                content="",
                metadata=self._create_default_metadata(title=Path(file_path).stem),
                extraction_time_ms=extraction_time,
                error_message=str(e),
                format_detected=DocumentFormat.MARKDOWN
            )
    
    async def extract_text_from_pdf(self, file_path: str) -> ExtractionResult:
        """Extract text content from PDF files."""
        import time
        start_time = time.time()
        
        try:
            content = ""
            metadata = self._create_default_metadata(title=Path(file_path).stem)
            
            # Try with pdfplumber first (better for complex layouts)
            try:
                with pdfplumber.open(file_path) as pdf:
                    metadata.page_count = len(pdf.pages)
                    
                    for page_num, page in enumerate(pdf.pages, 1):
                        page_text = page.extract_text()
                        if page_text:
                            content += f"\n\n--- Page {page_num} ---\n{page_text}"
                    
                    # Try to extract metadata
                    if pdf.metadata:
                        metadata.title = pdf.metadata.get('Title', metadata.title)
                        metadata.author = pdf.metadata.get('Author')
                        if pdf.metadata.get('CreationDate'):
                            metadata.created_date = pdf.metadata['CreationDate']
            
            except Exception as e:
                logger.warning(f"pdfplumber failed for {file_path}, trying pypdf: {str(e)}")
                
                # Fallback to pypdf
                with open(file_path, 'rb') as f:
                    pdf_reader = pypdf.PdfReader(f)
                    metadata.page_count = len(pdf_reader.pages)
                    
                    for page_num, page in enumerate(pdf_reader.pages, 1):
                        page_text = page.extract_text()
                        if page_text:
                            content += f"\n\n--- Page {page_num} ---\n{page_text}"
                    
                    # Try to extract metadata
                    if pdf_reader.metadata:
                        metadata.title = pdf_reader.metadata.get('/Title', metadata.title)
                        metadata.author = pdf_reader.metadata.get('/Author')
            
            # Get file size
            metadata.file_size_bytes = Path(file_path).stat().st_size
            
            extraction_time = (time.time() - start_time) * 1000
            
            return ExtractionResult(
                success=True,
                content=content.strip(),
                metadata=metadata,
                extraction_time_ms=extraction_time,
                error_message=None,
                format_detected=DocumentFormat.PDF
            )
            
        except Exception as e:
            extraction_time = (time.time() - start_time) * 1000
            logger.error(f"Error extracting from PDF {file_path}: {str(e)}")
            
            return ExtractionResult(
                success=False,
                content="",
                metadata=self._create_default_metadata(title=Path(file_path).stem),
                extraction_time_ms=extraction_time,
                error_message=str(e),
                format_detected=DocumentFormat.PDF
            )
    
    def chunk_text(self, text: str, metadata: Optional[Dict[str, Any]] = None) -> List[DocumentChunk]:
        """Split text into chunks for embedding."""
        chunks = []
        chunk_size = self.config.chunk_size
        chunk_overlap = self.config.chunk_overlap
        
        # Simple character-based chunking
        start = 0
        chunk_index = 0
        
        while start < len(text):
            end = start + chunk_size
            
            # Try to break at sentence or paragraph boundaries
            if end < len(text):
                # Look for good break points (sentence endings)
                for break_char in ['\n\n', '. ', '.\n', '! ', '?\n']:
                    break_pos = text.rfind(break_char, start, end)
                    if break_pos > start + chunk_size // 2:  # Don't make chunks too small
                        end = break_pos + len(break_char)
                        break
            
            chunk_content = text[start:end].strip()
            
            if len(chunk_content) >= self.config.min_chunk_size:
                chunk = DocumentChunk(
                    chunk_id=str(uuid.uuid4()),  # Generate UUID for Qdrant compatibility
                    document_id="",  # Will be set by caller
                    content=chunk_content,
                    chunk_index=chunk_index,
                    start_position=start,
                    end_position=end,
                    word_count=len(chunk_content.split()),
                    metadata=metadata or {},
                    section_title=None,
                    page_number=None
                )
                chunks.append(chunk)
                chunk_index += 1
            
            # Move start position with overlap
            start = max(start + 1, end - chunk_overlap)
        
        return chunks
    
    async def process_document(self, file_path: str) -> ProcessedDocument:
        """Process a single document."""
        import time
        start_time = time.time()
        
        document_id = f"doc_{Path(file_path).stem}_{int(time.time())}"
        file_format = self.detect_format(file_path)
        
        try:
            # Extract text based on format
            if file_format == DocumentFormat.JSON:
                extraction_result = await self.extract_text_from_json(file_path)
            elif file_format == DocumentFormat.MARKDOWN:
                extraction_result = await self.extract_text_from_markdown(file_path)
            elif file_format == DocumentFormat.PDF:
                extraction_result = await self.extract_text_from_pdf(file_path)
            else:
                # Plain text file
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                
                extraction_result = ExtractionResult(
                    success=True,
                    content=content,
                    metadata=self._create_default_metadata(title=Path(file_path).stem),
                    extraction_time_ms=0.0,
                    error_message=None,
                    format_detected=DocumentFormat.TXT
                )
            
            if not extraction_result.success:
                return ProcessedDocument(
                    document_id=document_id,
                    file_path=file_path,
                    format=file_format,
                    status=ProcessingStatus.FAILED,
                    title=extraction_result.metadata.title or Path(file_path).stem,
                    content="",
                    chunks=[],
                    metadata=extraction_result.metadata,
                    processing_time_ms=None,
                    error_message=extraction_result.error_message,
                    checksum=self.calculate_checksum(file_path)
                )
            
            # Create chunks with enhanced metadata including reference links
            chunk_metadata = {
                "category": extraction_result.metadata.category,
                "difficulty": extraction_result.metadata.difficulty,
                "topics": extraction_result.metadata.topics,
                "source_url": extraction_result.metadata.source_url,
                "reference_links": [link.dict() for link in extraction_result.metadata.reference_links]
            }
            chunks = self.chunk_text(
                extraction_result.content,
                metadata=chunk_metadata
            )
            
            # Update chunk document IDs
            for chunk in chunks:
                chunk.document_id = document_id
            
            processing_time = (time.time() - start_time) * 1000
            
            return ProcessedDocument(
                document_id=document_id,
                file_path=file_path,
                format=file_format,
                status=ProcessingStatus.COMPLETED,
                title=extraction_result.metadata.title or Path(file_path).stem,
                content=extraction_result.content,
                chunks=chunks,
                metadata=extraction_result.metadata,
                processing_time_ms=processing_time,
                error_message=None,
                checksum=self.calculate_checksum(file_path)
            )
            
        except Exception as e:
            processing_time = (time.time() - start_time) * 1000
            logger.error(f"Error processing document {file_path}: {str(e)}")
            
            return ProcessedDocument(
                document_id=document_id,
                file_path=file_path,
                format=file_format,
                status=ProcessingStatus.FAILED,
                title=Path(file_path).stem,
                content="",
                chunks=[],
                metadata=self._create_default_metadata(title=Path(file_path).stem),
                processing_time_ms=processing_time,
                error_message=str(e),
                checksum=self.calculate_checksum(file_path)
            )
    
    async def process_documents_batch(self, file_paths: List[str]) -> List[ProcessedDocument]:
        """Process multiple documents in batch."""
        tasks = [self.process_document(path) for path in file_paths]
        return await asyncio.gather(*tasks)


# Global instance
document_processor = DocumentProcessor()
