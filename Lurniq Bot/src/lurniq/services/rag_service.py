"""RAG (Retrieval Augmented Generation) pipeline service for LurnIQ."""

import asyncio
import logging
from typing import List, Dict, Any, Optional, Union
from datetime import datetime

from lurniq.config import settings
from lurniq.models.rag import SearchQuery, RAGContext, EmbeddingResponse
from lurniq.models.chat import ChatResponse, ResponseType, StudyLink
from lurniq.models.memory import ConversationMessage, InteractionType
from lurniq.models.document import DocumentChunk
from lurniq.services.openai_service import openai_service
from lurniq.services.qdrant_service import qdrant_service
from lurniq.services.mongodb_service import mongodb_service
from lurniq.services.opik_service import opik_service

logger = logging.getLogger(__name__)


class RAGService:
    """Service for RAG pipeline operations."""
    
    def __init__(self):
        """Initialize the RAG service."""
        self.context_window_size = 4000  # Characters for context
        self.max_search_results = 5
        self.relevance_threshold = 0.5  # Lowered threshold to find more relevant documents
    
    async def initialize(self) -> bool:
        """
        Initialize all required services.
        
        Returns:
            True if successful, False otherwise
        """
        try:
            # Initialize Qdrant collection
            if not await qdrant_service.initialize_collection():
                logger.error("Failed to initialize Qdrant collection")
                return False
            
            # MongoDB is initialized automatically when needed
            logger.info("RAG pipeline initialized successfully")
            return True
            
        except Exception as e:
            logger.error(f"Error initializing RAG pipeline: {str(e)}")
            return False
    
    async def embed_and_store_documents(self, documents: List[DocumentChunk]) -> bool:
        """
        Generate embeddings for documents and store in vector database.
        
        Args:
            documents: List of document chunks to embed and store
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Generate embeddings for all document chunks
            embedding_tasks = []
            for doc in documents:
                embedding_tasks.append(openai_service.generate_embedding(doc.content))
            
            embedding_responses = await asyncio.gather(*embedding_tasks, return_exceptions=True)
            
            # Create Qdrant points
            points = []
            for i, (doc, embedding_response) in enumerate(zip(documents, embedding_responses)):
                if isinstance(embedding_response, Exception):
                    logger.warning(f"Failed to generate embedding for chunk {doc.chunk_id}: {embedding_response}")
                    continue
                    
                # Type check to ensure we have an EmbeddingResponse
                if isinstance(embedding_response, EmbeddingResponse):
                    try:
                        if hasattr(embedding_response, 'embedding') and len(embedding_response.embedding) > 0:
                            # Prepare payload with metadata
                            payload = {
                                "content": doc.content,
                                "document_id": doc.document_id,
                                "chunk_id": doc.chunk_id,
                                "chunk_index": doc.chunk_index,
                                "word_count": doc.word_count,
                                **doc.metadata  # Include any additional metadata
                            }
                            
                            # Add section title if available
                            if doc.section_title:
                                payload["section_title"] = doc.section_title
                            
                            # Add page number if available
                            if doc.page_number:
                                payload["page_number"] = doc.page_number
                            
                            from lurniq.models.rag import QdrantPoint
                            point = QdrantPoint(
                                id=doc.chunk_id,
                                vector=embedding_response.embedding,
                                payload=payload
                            )
                            points.append(point)
                        else:
                            logger.warning(f"Invalid embedding response for chunk {doc.chunk_id}")
                    except Exception as e:
                        logger.warning(f"Error processing embedding for chunk {doc.chunk_id}: {e}")
                else:
                    logger.warning(f"Unexpected response type for chunk {doc.chunk_id}: {type(embedding_response)}")
            
            # Store in Qdrant
            if points:
                success = await qdrant_service.add_points(points)
                if success:
                    logger.info(f"Successfully embedded and stored {len(points)} document chunks")
                    return True
                else:
                    logger.error("Failed to store points in Qdrant")
                    return False
            else:
                logger.warning("No valid embeddings generated")
                return False
                
        except Exception as e:
            logger.error(f"Error embedding and storing documents: {str(e)}")
            return False
    
    @opik_service.track(name="retrieve_context")
    async def retrieve_context(self, query: str, filters: Optional[Dict[str, Any]] = None) -> RAGContext:
        """
        Retrieve relevant context for a query.
        
        Args:
            query: User query
            filters: Optional filters for search (category, difficulty)
            
        Returns:
            RAGContext with search results
        """
        try:
            # Create search query
            search_query = SearchQuery(
                query=query,
                limit=self.max_search_results,
                threshold=self.relevance_threshold,
                filter_category=filters.get("category") if filters else None,
                filter_difficulty=filters.get("difficulty") if filters else None
            )
            
            # Perform search using Qdrant service
            context = await qdrant_service.search_by_query(search_query)
            
            logger.info(f"Retrieved {len(context.results)} relevant documents for query: {query[:50]}...")
            return context
            
        except Exception as e:
            logger.error(f"Error retrieving context: {str(e)}")
            return RAGContext(query=query, results=[], total_results=0, search_time_ms=0.0)
    
    def prepare_context_for_llm(self, context: RAGContext) -> str:
        """
        Prepare retrieved context for LLM prompt.
        
        Args:
            context: RAG context with search results
            
        Returns:
            Formatted context string
        """
        if not context.results:
            return "No relevant information found in the knowledge base."
        
        context_parts = ["Based on the following information from our graphic design knowledge base:"]
        
        for i, result in enumerate(context.results, 1):
            # Format each result with metadata
            result_text = f"\n{i}. {result.content}"
            
            # Add metadata if available
            metadata_parts = []
            if result.category:
                metadata_parts.append(f"Category: {result.category}")
            if result.difficulty:
                metadata_parts.append(f"Difficulty: {result.difficulty}")
            
            if metadata_parts:
                result_text += f" [{', '.join(metadata_parts)}]"
            
            context_parts.append(result_text)
        
        # Trim context if too long
        full_context = "\n".join(context_parts)
        if len(full_context) > self.context_window_size:
            # Truncate and add note
            truncated_context = full_context[:self.context_window_size]
            # Try to end at a sentence boundary
            last_period = truncated_context.rfind('. ')
            if last_period > self.context_window_size * 0.8:
                truncated_context = truncated_context[:last_period + 1]
            
            full_context = truncated_context + "\n\n[Note: Context truncated for length]"
        
        return full_context
    
    def extract_reference_links(self, context: RAGContext) -> List[StudyLink]:
        """
        Extract and deduplicate reference links from search results.
        
        Args:
            context: RAG context with search results
            
        Returns:
            List of deduplicated reference links
        """
        links_dict = {}  # Use dict to deduplicate by URL
        
        for result in context.results:
            # Extract reference links from metadata
            reference_links = result.metadata.get('reference_links', [])
            
            if reference_links and isinstance(reference_links, list):
                for link_data in reference_links:
                    if isinstance(link_data, dict):
                        url = link_data.get('url')
                        # Clean up URL - remove title text that may be appended
                        if url:
                            # Remove anything after a space and quote (from markdown parsing)
                            url = url.split(' "')[0] if ' "' in url else url
                            
                        if url and url not in links_dict:
                            study_link = StudyLink(
                                title=link_data.get('title', 'Reference'),
                                url=url,
                                description=link_data.get('description'),
                                difficulty=link_data.get('difficulty')
                            )
                            links_dict[url] = study_link
            
            # Also check for source_url in metadata
            source_url = result.metadata.get('source_url')
            if source_url and source_url not in links_dict:
                study_link = StudyLink(
                    title=f"Source: {result.category or 'Document'}",
                    url=source_url,
                    description=f"Original source for {result.category or 'this content'}",
                    difficulty=result.difficulty
                )
                links_dict[source_url] = study_link
        
        # Return sorted by title for consistency
        return sorted(links_dict.values(), key=lambda x: x.title)
    
    @opik_service.track(name="generate_rag_response")
    async def generate_rag_response(
        self,
        user_query: str,
        user_id: str,
        session_id: str,
        conversation_history: Optional[List[ConversationMessage]] = None,
        filters: Optional[Dict[str, Any]] = None
    ) -> ChatResponse:
        """
        Generate a response using the RAG pipeline.
        
        Args:
            user_query: User's question
            user_id: User identifier
            session_id: Chat session identifier
            conversation_history: Previous conversation messages
            filters: Optional search filters
            
        Returns:
            ChatResponse with generated answer
        """
        import time
        start_time = time.time()
        
        try:
            # Step 1: Check if query is graphic design related
            classification_response = await openai_service.classify_question(user_query)
            
            if not classification_response.get("is_graphic_design", False):
                # Return polite refusal
                refusal_message = (
                    "I'm LurnIQ, a specialized graphic design learning assistant. "
                    "I can only help with graphic design related questions like design principles, "
                    "color theory, typography, layout, tools, and techniques. "
                    "Please ask me something about graphic design and I'll be happy to help!"
                )
                
                processing_time_ms = (time.time() - start_time) * 1000
                
                return ChatResponse(
                    message=refusal_message,
                    response_type=ResponseType.REFUSAL,
                    confidence=1.0,
                    topics=[],
                    study_links=[],
                    ref_links=[],
                    is_graphic_design_related=False,
                    session_id=session_id
                )
            
            # Step 2: Retrieve relevant context
            context = await self.retrieve_context(user_query, filters)
            
            # Step 3: Prepare context for LLM
            formatted_context = self.prepare_context_for_llm(context)
            
            # Step 4: Build conversation history for context
            conversation_history_list = []
            if conversation_history:
                recent_messages = conversation_history[-3:]  # Last 3 messages for context
                for msg in recent_messages:
                    # Convert to the format expected by OpenAI service
                    conversation_history_list.append({"role": "user", "content": msg.user_message})
                    conversation_history_list.append({"role": "assistant", "content": msg.bot_response})
            
            # Step 5: Generate response using OpenAI
            response = await openai_service.generate_lurniq_response(
                user_question=user_query,
                context=formatted_context,
                conversation_history=conversation_history_list
            )
            
            # Step 6: Store interaction in memory
            await self._store_interaction(
                user_id=user_id,
                session_id=session_id,
                user_query=user_query,
                assistant_response=response,  # response is a string
                context_sources=context.results,
                classification=classification_response
            )
            
            processing_time_ms = (time.time() - start_time) * 1000
            
            # Step 7: Format sources for response
            sources = []
            for result in context.results:
                source = {
                    "chunk_id": result.id,
                    "content_preview": result.content[:200] + "..." if len(result.content) > 200 else result.content,
                    "score": result.score,
                    "category": result.category,
                    "difficulty": result.difficulty
                }
                sources.append(source)
            
            # Extract topics from classification if available
            topics = classification_response.get("topics", [])
            
            # Extract reference links from retrieved context
            ref_links = self.extract_reference_links(context)
            
            return ChatResponse(
                message=response,  # response is already a string
                response_type=ResponseType.DETAILED if len(response) > 300 else ResponseType.SIMPLE,
                confidence=classification_response.get("confidence", 0.8),
                topics=topics,
                study_links=[],  # Keep for future additional study resources
                ref_links=ref_links,  # Reference links from retrieved documents
                is_graphic_design_related=True,
                session_id=session_id
            )
            
        except Exception as e:
            logger.error(f"Error in RAG response generation: {str(e)}")
            processing_time_ms = (time.time() - start_time) * 1000
            
            return ChatResponse(
                message="I apologize, but I encountered an error while processing your question. Please try again.",
                response_type=ResponseType.SIMPLE,
                confidence=0.0,
                topics=[],
                study_links=[],
                ref_links=[],
                is_graphic_design_related=False,
                session_id=session_id
            )
    
    async def _store_interaction(
        self,
        user_id: str,
        session_id: str,
        user_query: str,
        assistant_response: str,
        context_sources: List[Any],
        classification: Any
    ) -> bool:
        """Store interaction data for learning and analytics."""
        try:
            # Create a conversation message
            message = ConversationMessage(
                message_id=f"msg_{session_id}_{int(datetime.utcnow().timestamp())}",
                session_id=session_id,
                user_id=user_id,
                interaction_type=InteractionType.QUESTION,
                user_message=user_query,
                bot_response=assistant_response,
                response_type="detailed" if len(assistant_response) > 300 else "simple",
                topics=classification.get("topics", []),
                confidence_score=classification.get("confidence", 0.8),
                was_helpful=None,  # User hasn't provided feedback yet
                processing_time_ms=0.0,  # Will be set by caller if needed
                timestamp=datetime.utcnow()
            )
            
            # Store the message
            await mongodb_service.save_message(message)
            
            # Update user's learning progress if it was a graphic design query
            if classification.get("is_graphic_design", False) and classification.get("topics"):
                from lurniq.models.memory import LearningProgress, UserLevel
                for topic in classification["topics"]:
                    progress = LearningProgress(
                        user_id=user_id,
                        topic=topic,
                        current_level=UserLevel.UNKNOWN,  # Default level
                        questions_asked=1,
                        concepts_learned=[],
                        mastery_score=0.1  # Small increment for asking questions
                    )
                    await mongodb_service.update_learning_progress(progress)
            
            return True
            
        except Exception as e:
            logger.error(f"Error storing interaction: {str(e)}")
            return False
    
    async def health_check(self) -> Dict[str, bool]:
        """
        Check health of all RAG pipeline components.
        
        Returns:
            Dictionary with health status of each component
        """
        health_status = {
            "openai": False,
            "qdrant": False,
            "mongodb": False,
            "overall": False
        }
        
        try:
            # Check OpenAI service
            try:
                test_response = await openai_service.generate_embedding("test")
                health_status["openai"] = len(test_response.embedding) > 0
            except:
                health_status["openai"] = False
            
            # Check Qdrant service
            health_status["qdrant"] = await qdrant_service.health_check()
            
            # Check MongoDB service
            health_status["mongodb"] = await mongodb_service.health_check()
            
            # Overall health
            health_status["overall"] = all([
                health_status["openai"],
                health_status["qdrant"],
                health_status["mongodb"]
            ])
            
            return health_status
            
        except Exception as e:
            logger.error(f"Error in health check: {str(e)}")
            return health_status


# Global instance
rag_service = RAGService()
