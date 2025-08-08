"""Knowledge base ingestion script for LurnIQ."""

import asyncio
import argparse
import logging
import sys
from pathlib import Path
from typing import List, Dict, Any
import time

# Add the src directory to the Python path
script_dir = Path(__file__).parent
src_dir = script_dir.parent.parent / "src"
sys.path.insert(0, str(src_dir))

from lurniq.config import settings
from lurniq.services.document_processor import document_processor
from lurniq.services.rag_service import rag_service
from lurniq.models.document import ProcessedDocument, DocumentFormat

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class KnowledgeBaseIngester:
    """Handles ingestion of knowledge base documents."""
    
    def __init__(self):
        """Initialize the ingester."""
        self.supported_extensions = {".json", ".md", ".markdown", ".pdf", ".txt"}
        
    def scan_directory(self, directory: Path) -> List[str]:
        """
        Scan directory for supported document files.
        
        Args:
            directory: Directory to scan
            
        Returns:
            List of file paths
        """
        files = []
        
        if not directory.exists():
            logger.warning(f"Directory does not exist: {directory}")
            return files
            
        for file_path in directory.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in self.supported_extensions:
                files.append(str(file_path))
                
        logger.info(f"Found {len(files)} supported files in {directory}")
        return files
    
    async def ingest_files(self, file_paths: List[str]) -> Dict[str, Any]:
        """
        Ingest a list of files into the knowledge base.
        
        Args:
            file_paths: List of file paths to ingest
            
        Returns:
            Dictionary with ingestion results
        """
        start_time = time.time()
        
        logger.info(f"Starting ingestion of {len(file_paths)} files...")
        
        # Initialize RAG service
        if not await rag_service.initialize():
            logger.error("Failed to initialize RAG service")
            return {"success": False, "error": "RAG service initialization failed"}
        
        # Process documents
        logger.info("Processing documents...")
        processed_docs = await document_processor.process_documents_batch(file_paths)
        
        # Separate successful and failed documents
        successful_docs = [doc for doc in processed_docs if doc.status.value == "completed"]
        failed_docs = [doc for doc in processed_docs if doc.status.value == "failed"]
        
        logger.info(f"Successfully processed: {len(successful_docs)} documents")
        logger.info(f"Failed to process: {len(failed_docs)} documents")
        
        # Extract chunks from successful documents
        all_chunks = []
        for doc in successful_docs:
            all_chunks.extend(doc.chunks)
        
        logger.info(f"Extracted {len(all_chunks)} chunks for embedding")
        
        # Embed and store chunks
        if all_chunks:
            logger.info("Generating embeddings and storing in vector database...")
            embed_success = await rag_service.embed_and_store_documents(all_chunks)
            
            if not embed_success:
                logger.error("Failed to embed and store documents")
                return {
                    "success": False,
                    "error": "Embedding and storage failed",
                    "processed_docs": len(successful_docs),
                    "failed_docs": len(failed_docs)
                }
        
        processing_time = time.time() - start_time
        
        # Log details about failed documents
        if failed_docs:
            logger.warning("Failed documents:")
            for doc in failed_docs:
                logger.warning(f"  - {doc.file_path}: {doc.error_message}")
        
        # Count documents by format
        format_counts = {}
        for doc in successful_docs:
            format_name = doc.format.value
            format_counts[format_name] = format_counts.get(format_name, 0) + 1
        
        logger.info(f"Ingestion completed in {processing_time:.2f} seconds")
        
        return {
            "success": True,
            "total_files": len(file_paths),
            "processed_successfully": len(successful_docs),
            "failed_processing": len(failed_docs),
            "total_chunks": len(all_chunks),
            "documents_by_format": format_counts,
            "processing_time_seconds": processing_time,
            "failed_files": [doc.file_path for doc in failed_docs]
        }
    
    async def ingest_directory(self, directory: str) -> Dict[str, Any]:
        """
        Ingest all supported files from a directory.
        
        Args:
            directory: Directory path to ingest
            
        Returns:
            Dictionary with ingestion results
        """
        directory_path = Path(directory)
        file_paths = self.scan_directory(directory_path)
        
        if not file_paths:
            logger.warning(f"No supported files found in {directory}")
            return {
                "success": False,
                "error": "No supported files found",
                "directory": directory
            }
        
        return await self.ingest_files(file_paths)
    
    async def ingest_knowledge_base(self) -> Dict[str, Any]:
        """
        Ingest the default knowledge base directories.
        
        Returns:
            Dictionary with ingestion results
        """
        knowledge_base_path = Path("knowledge_base")
        
        # Get all subdirectories
        subdirs = ["json", "markdown", "pdfs"]
        all_files = []
        
        for subdir in subdirs:
            subdir_path = knowledge_base_path / subdir
            files = self.scan_directory(subdir_path)
            all_files.extend(files)
        
        if not all_files:
            logger.warning("No files found in knowledge base directories")
            return {
                "success": False,
                "error": "No files found in knowledge base",
                "directories_scanned": subdirs
            }
        
        return await self.ingest_files(all_files)


async def main():
    """Main function for the ingestion script."""
    parser = argparse.ArgumentParser(description="Ingest documents into LurnIQ knowledge base")
    parser.add_argument(
        "--directory", 
        type=str,
        help="Directory to ingest (default: knowledge_base)"
    )
    parser.add_argument(
        "--file",
        type=str,
        action="append",
        help="Specific file to ingest (can be used multiple times)"
    )
    parser.add_argument(
        "--clear",
        action="store_true",
        help="Clear existing knowledge base before ingestion"
    )
    
    args = parser.parse_args()
    
    ingester = KnowledgeBaseIngester()
    
    try:
        # Clear existing knowledge base if requested
        if args.clear:
            logger.info("Clearing existing knowledge base...")
            from lurniq.services.qdrant_service import qdrant_service
            await qdrant_service.clear_collection()
            logger.info("Knowledge base cleared")
        
        # Determine what to ingest
        if args.file:
            # Ingest specific files
            logger.info(f"Ingesting {len(args.file)} specific files...")
            result = await ingester.ingest_files(args.file)
        elif args.directory:
            # Ingest from specific directory
            logger.info(f"Ingesting from directory: {args.directory}")
            result = await ingester.ingest_directory(args.directory)
        else:
            # Ingest default knowledge base
            logger.info("Ingesting default knowledge base...")
            result = await ingester.ingest_knowledge_base()
        
        # Print results
        if result["success"]:
            logger.info("✅ Ingestion completed successfully!")
            logger.info(f"📁 Total files: {result['total_files']}")
            logger.info(f"✅ Successfully processed: {result['processed_successfully']}")
            logger.info(f"❌ Failed to process: {result['failed_processing']}")
            logger.info(f"📝 Total chunks created: {result['total_chunks']}")
            logger.info(f"⏱️  Processing time: {result['processing_time_seconds']:.2f} seconds")
            
            if result.get("documents_by_format"):
                logger.info("📊 Documents by format:")
                for format_name, count in result["documents_by_format"].items():
                    logger.info(f"  - {format_name}: {count}")
            
            if result.get("failed_files"):
                logger.warning("❌ Failed files:")
                for file_path in result["failed_files"]:
                    logger.warning(f"  - {file_path}")
        else:
            logger.error("❌ Ingestion failed!")
            logger.error(f"Error: {result.get('error', 'Unknown error')}")
    
    except Exception as e:
        logger.error(f"Unexpected error during ingestion: {str(e)}")
        return 1
    
    return 0


if __name__ == "__main__":
    import sys
    sys.exit(asyncio.run(main()))
