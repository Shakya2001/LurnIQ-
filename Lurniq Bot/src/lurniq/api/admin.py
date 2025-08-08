"""Admin API endpoints for LurnIQ."""

from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import JSONResponse

from lurniq.services.qdrant_service import qdrant_service
from lurniq.services.mongodb_service import mongodb_service
from lurniq.services.rag_service import rag_service
from lurniq.models.memory import UserAnalytics, MemoryQuery
from lurniq.config import settings

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


# Simple authentication check (in production, use proper auth)
async def verify_admin_access(api_key: str = Query(..., description="Admin API key")):
    """Verify admin access with API key."""
    if api_key != settings.admin_api_key:
        raise HTTPException(status_code=403, detail="Invalid admin API key")
    return True


@router.get("/stats/overview")
async def get_overview_stats(authenticated: bool = Depends(verify_admin_access)):
    """
    Get overview statistics for the LurnIQ system.
    
    Returns metrics about users, sessions, messages, and knowledge base.
    """
    try:
        # Get collection info from Qdrant
        qdrant_info = await qdrant_service.get_collection_info()
        
        # Get basic MongoDB stats (would need to implement these methods)
        # For now, return mock data structure
        stats = {
            "knowledge_base": {
                "total_documents": qdrant_info.get("points_count", 0),
                "collection_status": qdrant_info.get("status", "unknown"),
                "vector_size": qdrant_info.get("vector_size", 1536)
            },
            "users": {
                "total_users": 0,  # Would implement count method
                "active_users_24h": 0,
                "active_users_7d": 0
            },
            "conversations": {
                "total_sessions": 0,
                "total_messages": 0,
                "avg_session_length": 0.0,
                "successful_queries": 0
            },
            "health": await rag_service.health_check(),
            "last_updated": datetime.utcnow()
        }
        
        return stats
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving stats: {str(e)}")


@router.get("/knowledge-base/info")
async def get_knowledge_base_info(authenticated: bool = Depends(verify_admin_access)):
    """
    Get detailed information about the knowledge base.
    
    Returns information about documents, chunks, and collection status.
    """
    try:
        collection_info = await qdrant_service.get_collection_info()
        
        return {
            "collection_name": collection_info.get("name", "lurniq_knowledge"),
            "total_chunks": collection_info.get("points_count", 0),
            "status": collection_info.get("status", "unknown"),
            "vector_dimensions": collection_info.get("vector_size", 1536),
            "last_updated": datetime.utcnow()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving knowledge base info: {str(e)}")


@router.post("/knowledge-base/clear")
async def clear_knowledge_base(
    confirm: bool = Query(False, description="Confirmation flag"),
    authenticated: bool = Depends(verify_admin_access)
):
    """
    Clear the entire knowledge base.
    
    This is a destructive operation that removes all documents and chunks.
    Requires explicit confirmation.
    """
    if not confirm:
        raise HTTPException(
            status_code=400, 
            detail="This operation requires confirmation. Add ?confirm=true to proceed."
        )
    
    try:
        success = await qdrant_service.clear_collection()
        
        if success:
            return {
                "status": "success",
                "message": "Knowledge base cleared successfully",
                "timestamp": datetime.utcnow()
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to clear knowledge base")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error clearing knowledge base: {str(e)}")


@router.get("/users/{user_id}/analytics")
async def get_user_analytics(
    user_id: str,
    authenticated: bool = Depends(verify_admin_access)
):
    """
    Get analytics for a specific user.
    
    Returns detailed analytics about user interactions and learning progress.
    """
    try:
        # Get user analytics
        analytics = await mongodb_service.get_user_analytics(user_id)
        
        if not analytics:
            raise HTTPException(status_code=404, detail="User analytics not found")
        
        # Get learning progress
        learning_progress = await mongodb_service.get_learning_progress(user_id)
        
        return {
            "user_id": user_id,
            "analytics": {
                "total_sessions": analytics.total_sessions,
                "total_messages": analytics.total_messages,
                "average_session_length_minutes": analytics.average_session_length_minutes,
                "most_asked_topics": analytics.most_asked_topics,
                "preferred_difficulty": analytics.preferred_difficulty,
                "engagement_score": analytics.engagement_score,
                "last_updated": analytics.last_updated
            },
            "learning_progress": [
                {
                    "topic": progress.topic,
                    "current_level": progress.current_level,
                    "questions_asked": progress.questions_asked,
                    "concepts_learned": progress.concepts_learned,
                    "mastery_score": progress.mastery_score,
                    "last_interaction": progress.last_interaction
                }
                for progress in learning_progress
            ]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving user analytics: {str(e)}")


@router.get("/users")
async def list_users(
    limit: int = Query(50, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    authenticated: bool = Depends(verify_admin_access)
):
    """
    List users with pagination.
    
    Returns a paginated list of users and their basic information.
    """
    try:
        # This would require implementing a list_users method in MongoDB service
        # For now, return a mock structure
        
        return {
            "users": [],  # Would populate with actual user data
            "total": 0,
            "limit": limit,
            "offset": offset,
            "message": "User listing not yet implemented - requires MongoDB service enhancement"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error listing users: {str(e)}")


@router.get("/sessions/recent")
async def get_recent_sessions(
    hours: int = Query(24, ge=1, le=168),  # 1 hour to 1 week
    limit: int = Query(50, ge=1, le=500),
    authenticated: bool = Depends(verify_admin_access)
):
    """
    Get recent conversation sessions.
    
    Returns sessions from the specified time period.
    """
    try:
        # This would require implementing a get_recent_sessions method
        # For now, return a mock structure
        
        return {
            "sessions": [],  # Would populate with actual session data
            "time_period_hours": hours,
            "limit": limit,
            "message": "Recent sessions listing not yet implemented - requires MongoDB service enhancement"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving recent sessions: {str(e)}")


@router.post("/maintenance/cleanup")
async def run_cleanup(
    days_to_keep: int = Query(30, ge=1, le=365),
    dry_run: bool = Query(True, description="Run in dry-run mode (no actual deletion)"),
    authenticated: bool = Depends(verify_admin_access)
):
    """
    Run maintenance cleanup operations.
    
    Cleans up old data based on retention policy.
    """
    try:
        if dry_run:
            return {
                "status": "dry_run",
                "message": f"Dry run mode - would clean up data older than {days_to_keep} days",
                "days_to_keep": days_to_keep,
                "timestamp": datetime.utcnow()
            }
        
        cleanup_result = await mongodb_service.cleanup_old_data(days_to_keep)
        
        return {
            "status": "completed",
            "cleanup_result": cleanup_result,
            "days_to_keep": days_to_keep,
            "timestamp": datetime.utcnow()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error running cleanup: {str(e)}")


@router.get("/health/detailed")
async def detailed_health_check(authenticated: bool = Depends(verify_admin_access)):
    """
    Detailed health check for all system components.
    
    Returns comprehensive health information for monitoring.
    """
    try:
        # Get detailed health from RAG service
        health_status = await rag_service.health_check()
        
        # Get additional system info
        qdrant_info = await qdrant_service.get_collection_info()
        
        return {
            "overall_status": "healthy" if health_status["overall"] else "unhealthy",
            "services": {
                "openai": {
                    "status": "healthy" if health_status["openai"] else "unhealthy",
                    "details": "OpenAI API connectivity"
                },
                "qdrant": {
                    "status": "healthy" if health_status["qdrant"] else "unhealthy",
                    "details": {
                        "collection_exists": len(qdrant_info) > 0,
                        "document_count": qdrant_info.get("points_count", 0)
                    }
                },
                "mongodb": {
                    "status": "healthy" if health_status["mongodb"] else "unhealthy",
                    "details": "MongoDB connectivity and operations"
                }
            },
            "system_info": {
                "version": "1.0.0",
                "environment": settings.environment,
                "timestamp": datetime.utcnow()
            }
        }
        
    except Exception as e:
        return {
            "overall_status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.utcnow()
        }
