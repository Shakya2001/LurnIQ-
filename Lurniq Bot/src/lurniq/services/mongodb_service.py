"""MongoDB service for long-term memory and conversation storage."""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase, AsyncIOMotorCollection
import pymongo

from lurniq.config import settings
from lurniq.models.memory import (
    UserProfile, ConversationSession, ConversationMessage, 
    LearningProgress, UserAnalytics, MemoryQuery, MemoryResult,
    UserLevel, ConversationStatus, InteractionType
)

logger = logging.getLogger(__name__)


class MongoDBService:
    """Service for MongoDB operations and long-term memory."""
    
    def __init__(self):
        """Initialize the MongoDB service."""
        self.client: Optional[AsyncIOMotorClient] = None
        self.database: Optional[AsyncIOMotorDatabase] = None
        self.collections: Dict[str, AsyncIOMotorCollection] = {}
    
    async def connect(self) -> bool:
        """
        Connect to MongoDB and initialize collections.
        
        Returns:
            True if successful, False otherwise
        """
        try:
            self.client = AsyncIOMotorClient(settings.mongodb_url)
            self.database = self.client[settings.mongodb_database]
            
            # Initialize collections
            self.collections = {
                "users": self.database.users,
                "sessions": self.database.sessions,
                "messages": self.database.messages,
                "learning_progress": self.database.learning_progress,
                "analytics": self.database.analytics
            }
            
            # Create indexes for better performance
            await self._create_indexes()
            
            logger.info("Connected to MongoDB successfully")
            return True
            
        except Exception as e:
            logger.error(f"Error connecting to MongoDB: {str(e)}")
            return False
    
    async def _create_indexes(self):
        """Create database indexes for better performance."""
        try:
            # User indexes
            await self.collections["users"].create_index("user_id", unique=True)
            await self.collections["users"].create_index("last_seen")
            
            # Session indexes
            await self.collections["sessions"].create_index("session_id", unique=True)
            await self.collections["sessions"].create_index("user_id")
            await self.collections["sessions"].create_index("start_time")
            
            # Message indexes
            await self.collections["messages"].create_index("message_id", unique=True)
            await self.collections["messages"].create_index("session_id")
            await self.collections["messages"].create_index("user_id")
            await self.collections["messages"].create_index("timestamp")
            await self.collections["messages"].create_index([("user_id", 1), ("timestamp", -1)])
            
            # Learning progress indexes
            await self.collections["learning_progress"].create_index([("user_id", 1), ("topic", 1)], unique=True)
            await self.collections["learning_progress"].create_index("last_interaction")
            
            # Analytics indexes
            await self.collections["analytics"].create_index("user_id", unique=True)
            await self.collections["analytics"].create_index("last_updated")
            
            logger.info("Created MongoDB indexes")
            
        except Exception as e:
            logger.warning(f"Could not create indexes (this is OK in development): {str(e)}")
            # Don't fail the connection if index creation fails
    
    async def disconnect(self):
        """Disconnect from MongoDB."""
        if self.client:
            self.client.close()
            logger.info("Disconnected from MongoDB")
    
    async def health_check(self) -> bool:
        """Check if MongoDB connection is healthy."""
        try:
            if self.client is None or self.database is None:
                return False
            
            # Try to ping the database
            await self.client.admin.command('ping')
            return True
            
        except Exception as e:
            logger.error(f"MongoDB health check failed: {str(e)}")
            return False
    
    # User Profile Methods
    async def get_user_profile(self, user_id: str) -> Optional[UserProfile]:
        """Get user profile by ID."""
        try:
            doc = await self.collections["users"].find_one({"user_id": user_id})
            if doc:
                doc.pop("_id", None)  # Remove MongoDB ObjectId
                return UserProfile(**doc)
            return None
        except Exception as e:
            logger.error(f"Error getting user profile: {str(e)}")
            return None
    
    async def create_or_update_user_profile(self, profile: UserProfile) -> bool:
        """Create or update user profile."""
        try:
            profile.updated_at = datetime.utcnow()
            
            await self.collections["users"].update_one(
                {"user_id": profile.user_id},
                {"$set": profile.model_dump()},
                upsert=True
            )
            return True
        except Exception as e:
            logger.error(f"Error updating user profile: {str(e)}")
            return False
    
    # Session Methods
    async def create_session(self, session: ConversationSession) -> bool:
        """Create a new conversation session."""
        try:
            await self.collections["sessions"].insert_one(session.model_dump())
            return True
        except Exception as e:
            logger.error(f"Error creating session: {str(e)}")
            return False
    
    async def get_session(self, session_id: str) -> Optional[ConversationSession]:
        """Get session by ID."""
        try:
            doc = await self.collections["sessions"].find_one({"session_id": session_id})
            if doc:
                doc.pop("_id", None)
                return ConversationSession(**doc)
            return None
        except Exception as e:
            logger.error(f"Error getting session: {str(e)}")
            return None
    
    async def update_session(self, session: ConversationSession) -> bool:
        """Update an existing session."""
        try:
            await self.collections["sessions"].update_one(
                {"session_id": session.session_id},
                {"$set": session.model_dump()}
            )
            return True
        except Exception as e:
            logger.error(f"Error updating session: {str(e)}")
            return False
    
    # Message Methods
    async def save_message(self, message: ConversationMessage) -> bool:
        """Save a conversation message."""
        try:
            await self.collections["messages"].insert_one(message.model_dump())
            
            # Update session interaction count
            await self.collections["sessions"].update_one(
                {"session_id": message.session_id},
                {"$inc": {"interaction_count": 1}}
            )
            
            # Update user interaction count
            await self.collections["users"].update_one(
                {"user_id": message.user_id},
                {
                    "$inc": {"interaction_count": 1},
                    "$set": {"last_seen": datetime.utcnow()}
                }
            )
            
            return True
        except Exception as e:
            logger.error(f"Error saving message: {str(e)}")
            return False
    
    async def get_conversation_history(
        self, 
        user_id: str, 
        session_id: Optional[str] = None,
        limit: int = 50
    ) -> List[ConversationMessage]:
        """Get conversation history for a user."""
        try:
            query = {"user_id": user_id}
            if session_id:
                query["session_id"] = session_id
            
            cursor = self.collections["messages"].find(query).sort("timestamp", -1).limit(limit)
            messages = []
            
            async for doc in cursor:
                doc.pop("_id", None)
                messages.append(ConversationMessage(**doc))
            
            return list(reversed(messages))  # Return in chronological order
            
        except Exception as e:
            logger.error(f"Error getting conversation history: {str(e)}")
            return []
    
    # Learning Progress Methods
    async def update_learning_progress(self, progress: LearningProgress) -> bool:
        """Update learning progress for a user."""
        try:
            progress.updated_at = datetime.utcnow()
            
            await self.collections["learning_progress"].update_one(
                {"user_id": progress.user_id, "topic": progress.topic},
                {"$set": progress.model_dump()},
                upsert=True
            )
            return True
        except Exception as e:
            logger.error(f"Error updating learning progress: {str(e)}")
            return False
    
    async def get_learning_progress(self, user_id: str) -> List[LearningProgress]:
        """Get all learning progress for a user."""
        try:
            cursor = self.collections["learning_progress"].find({"user_id": user_id})
            progress_list = []
            
            async for doc in cursor:
                doc.pop("_id", None)
                progress_list.append(LearningProgress(**doc))
            
            return progress_list
            
        except Exception as e:
            logger.error(f"Error getting learning progress: {str(e)}")
            return []
    
    # Memory Query Methods
    async def query_memory(self, query: MemoryQuery) -> MemoryResult:
        """Query conversation memory based on criteria."""
        try:
            import time
            start_time = time.time()
            
            # Build MongoDB query
            mongo_query: Dict[str, Any] = {"user_id": query.user_id}
            
            if query.session_id:
                mongo_query["session_id"] = query.session_id
            
            if query.topic:
                mongo_query["topics"] = {"$in": [query.topic]}
            
            # Time filter
            if query.days_back:
                cutoff_date = datetime.utcnow() - timedelta(days=query.days_back)
                mongo_query["timestamp"] = {"$gte": cutoff_date}
            
            # Get messages
            cursor = self.collections["messages"].find(mongo_query).sort("timestamp", -1).limit(query.limit)
            messages = []
            
            async for doc in cursor:
                doc.pop("_id", None)
                messages.append(ConversationMessage(**doc))
            
            # Get user profile
            user_profile = await self.get_user_profile(query.user_id)
            
            # Get learning progress
            learning_progress = await self.get_learning_progress(query.user_id)
            
            query_time_ms = (time.time() - start_time) * 1000
            
            return MemoryResult(
                messages=list(reversed(messages)),
                user_profile=user_profile,
                learning_progress=learning_progress,
                total_found=len(messages),
                query_time_ms=query_time_ms
            )
            
        except Exception as e:
            logger.error(f"Error querying memory: {str(e)}")
            return MemoryResult(
                messages=[],
                user_profile=None,
                learning_progress=[],
                total_found=0,
                query_time_ms=0.0
            )
    
    # Analytics Methods
    async def update_user_analytics(self, analytics: UserAnalytics) -> bool:
        """Update user analytics."""
        try:
            analytics.last_updated = datetime.utcnow()
            
            await self.collections["analytics"].update_one(
                {"user_id": analytics.user_id},
                {"$set": analytics.model_dump()},
                upsert=True
            )
            return True
        except Exception as e:
            logger.error(f"Error updating analytics: {str(e)}")
            return False
    
    async def get_user_analytics(self, user_id: str) -> Optional[UserAnalytics]:
        """Get user analytics."""
        try:
            doc = await self.collections["analytics"].find_one({"user_id": user_id})
            if doc:
                doc.pop("_id", None)
                return UserAnalytics(**doc)
            return None
        except Exception as e:
            logger.error(f"Error getting analytics: {str(e)}")
            return None
    
    # Cleanup Methods
    async def cleanup_old_data(self, days_to_keep: int = 30) -> Dict[str, int]:
        """Clean up old conversation data."""
        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days_to_keep)
            
            # Delete old messages
            messages_result = await self.collections["messages"].delete_many(
                {"timestamp": {"$lt": cutoff_date}}
            )
            
            # Delete old sessions
            sessions_result = await self.collections["sessions"].delete_many(
                {"start_time": {"$lt": cutoff_date}}
            )
            
            return {
                "deleted_messages": messages_result.deleted_count,
                "deleted_sessions": sessions_result.deleted_count
            }
            
        except Exception as e:
            logger.error(f"Error cleaning up old data: {str(e)}")
            return {"deleted_messages": 0, "deleted_sessions": 0}


# Global instance
mongodb_service = MongoDBService()
