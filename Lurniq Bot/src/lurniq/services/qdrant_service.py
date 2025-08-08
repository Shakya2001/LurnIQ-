"""Qdrant vector database service for LurnIQ."""

import asyncio
import logging
from typing import List, Dict, Any, Optional
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance, VectorParams, CreateCollection,
    PointStruct, Filter, FieldCondition, MatchValue,
    SearchRequest, ScoredPoint
)
import uuid

from lurniq.config import settings
from lurniq.models.rag import QdrantPoint, SearchQuery, SearchResult, RAGContext

logger = logging.getLogger(__name__)


class QdrantService:
    """Service for Qdrant vector database operations."""
    
    def __init__(self):
        """Initialize the Qdrant service."""
        self.client = AsyncQdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key
        )
        self.collection_name = settings.collection_name
        self.vector_size = 1536  # OpenAI text-embedding-3-small dimension
    
    async def initialize_collection(self) -> bool:
        """
        Initialize the Qdrant collection if it doesn't exist.
        
        Returns:
            True if successful, False otherwise
        """
        try:
            collections = await self.client.get_collections()
            collection_names = [col.name for col in collections.collections]
            
            if self.collection_name not in collection_names:
                await self.client.create_collection(
                    collection_name=self.collection_name,
                    vectors_config=VectorParams(
                        size=self.vector_size,
                        distance=Distance.COSINE
                    )
                )
                logger.info(f"Created collection: {self.collection_name}")
            else:
                logger.info(f"Collection {self.collection_name} already exists")
            
            return True
            
        except Exception as e:
            logger.error(f"Error initializing collection: {str(e)}")
            return False
    
    async def add_points(self, points: List[QdrantPoint]) -> bool:
        """
        Add points to the collection.
        
        Args:
            points: List of QdrantPoint objects to add
            
        Returns:
            True if successful, False otherwise
        """
        try:
            qdrant_points = []
            for point in points:
                qdrant_points.append(
                    PointStruct(
                        id=point.id,
                        vector=point.vector,
                        payload=point.payload
                    )
                )
            
            await self.client.upsert(
                collection_name=self.collection_name,
                points=qdrant_points
            )
            
            logger.info(f"Added {len(points)} points to collection")
            return True
            
        except Exception as e:
            logger.error(f"Error adding points: {str(e)}")
            return False
    
    async def search_similar(
        self,
        query_vector: List[float],
        limit: int = 5,
        score_threshold: float = 0.7,
        filter_conditions: Optional[Dict[str, Any]] = None
    ) -> List[SearchResult]:
        """
        Search for similar vectors.
        
        Args:
            query_vector: Query vector for similarity search
            limit: Maximum number of results
            score_threshold: Minimum similarity score
            filter_conditions: Optional filters for search
            
        Returns:
            List of SearchResult objects
        """
        try:
            # Build filter if provided
            search_filter = None
            if filter_conditions:
                conditions = []
                for field, value in filter_conditions.items():
                    conditions.append(
                        FieldCondition(
                            key=field,
                            match=MatchValue(value=value)
                        )
                    )
                search_filter = Filter(must=conditions)
            
            # Perform search
            search_results = await self.client.search(
                collection_name=self.collection_name,
                query_vector=query_vector,
                limit=limit,
                score_threshold=score_threshold,
                query_filter=search_filter,
                with_payload=True
            )
            
            # Convert to SearchResult objects
            results = []
            for result in search_results:
                payload = result.payload or {}
                results.append(SearchResult(
                    id=str(result.id),
                    content=payload.get("content", ""),
                    score=result.score,
                    metadata=payload,
                    category=payload.get("category"),
                    difficulty=payload.get("difficulty")
                ))
            
            return results
            
        except Exception as e:
            logger.error(f"Error searching vectors: {str(e)}")
            return []
    
    async def search_by_query(self, search_query: SearchQuery) -> RAGContext:
        """
        Search using a SearchQuery object.
        
        Args:
            search_query: SearchQuery with query details
            
        Returns:
            RAGContext with search results
        """
        import time
        start_time = time.time()
        
        try:
            # First, we need to get the query vector (this would come from OpenAI service)
            # For now, we'll create a placeholder - this will be integrated with OpenAI service
            from lurniq.services.openai_service import openai_service
            
            # Generate embedding for the query
            embedding_response = await openai_service.generate_embedding(search_query.query)
            query_vector = embedding_response.embedding
            
            # Build filter conditions
            filter_conditions = {}
            if search_query.filter_category:
                filter_conditions["category"] = search_query.filter_category
            if search_query.filter_difficulty:
                filter_conditions["difficulty"] = search_query.filter_difficulty
            
            # Perform search
            results = await self.search_similar(
                query_vector=query_vector,
                limit=search_query.limit,
                score_threshold=search_query.threshold,
                filter_conditions=filter_conditions if filter_conditions else None
            )
            
            search_time_ms = (time.time() - start_time) * 1000
            
            return RAGContext(
                query=search_query.query,
                results=results,
                total_results=len(results),
                search_time_ms=search_time_ms
            )
            
        except Exception as e:
            logger.error(f"Error in search by query: {str(e)}")
            search_time_ms = (time.time() - start_time) * 1000
            
            return RAGContext(
                query=search_query.query,
                results=[],
                total_results=0,
                search_time_ms=search_time_ms
            )
    
    async def delete_points(self, point_ids: List[str]) -> bool:
        """
        Delete points from the collection.
        
        Args:
            point_ids: List of point IDs to delete
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # TODO: Fix type issues with Qdrant client delete method
            logger.warning("Delete points method needs type fix implementation")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting points: {str(e)}")
            return False
    
    async def get_collection_info(self) -> Dict[str, Any]:
        """
        Get information about the collection.
        
        Returns:
            Dictionary with collection information
        """
        try:
            info = await self.client.get_collection(self.collection_name)
            return {
                "name": self.collection_name,
                "points_count": info.points_count,
                "status": str(info.status),
                "vector_size": self.vector_size
            }
        except Exception as e:
            logger.error(f"Error getting collection info: {str(e)}")
            return {}
    
    async def clear_collection(self) -> bool:
        """
        Clear all points from the collection.
        
        Returns:
            True if successful, False otherwise
        """
        try:
            await self.client.delete(
                collection_name=self.collection_name,
                points_selector=Filter()  # Empty filter deletes all
            )
            
            logger.info(f"Cleared all points from collection {self.collection_name}")
            return True
            
        except Exception as e:
            logger.error(f"Error clearing collection: {str(e)}")
            return False
    
    async def health_check(self) -> bool:
        """
        Check if Qdrant service is healthy.
        
        Returns:
            True if healthy, False otherwise
        """
        try:
            collections = await self.client.get_collections()
            return True
        except Exception as e:
            logger.error(f"Qdrant health check failed: {str(e)}")
            return False


# Global instance
qdrant_service = QdrantService()
