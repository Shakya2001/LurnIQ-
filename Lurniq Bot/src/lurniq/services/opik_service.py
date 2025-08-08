"""Opik observability service for LurnIQ."""

import logging
from typing import Optional, Dict, Any
from functools import wraps
import asyncio

logger = logging.getLogger(__name__)


class OpikService:
    """Service for managing Opik observability."""
    
    def __init__(self):
        """Initialize the Opik service."""
        self.client = None
        self.track_decorator = None
        self.track_openai = None
        self.is_enabled = False
        self.project_name = "lurniq-chatbot"
    
    async def initialize(
        self, 
        api_key: Optional[str] = None,
        url: Optional[str] = None,
        workspace: Optional[str] = None,
        project_name: str = "lurniq-chatbot",
        enable_opik: bool = True
    ) -> bool:
        """
        Initialize Opik tracking.
        
        Args:
            api_key: Opik API key
            url: Opik server URL
            workspace: Opik workspace
            project_name: Project name for tracking
            enable_opik: Whether to enable Opik tracking
            
        Returns:
            True if successful, False otherwise
        """
        if not enable_opik:
            logger.info("Opik observability is disabled")
            return True
            
        try:
            # Import Opik modules
            from opik import track, configure
            from opik.integrations.openai import track_openai
            import os
            
            # Set the project name as environment variable (recommended approach)
            if project_name:
                os.environ["OPIK_PROJECT_NAME"] = project_name
                logger.info(f"Set OPIK_PROJECT_NAME environment variable to: {project_name}")
            
            # Configure Opik if credentials are provided
            if api_key or url or workspace:
                configure(
                    api_key=api_key,
                    url=url,
                    workspace=workspace
                )
                logger.info(f"Opik configured with custom settings: workspace={workspace}, url={url}")
            else:
                logger.info("Using default Opik configuration")
            
            # Store the decorators and functions
            self.track_decorator = track
            self.track_openai = track_openai
            self.is_enabled = True
            self.project_name = project_name
            
            logger.info(f"✅ Opik observability initialized for project: {project_name}")
            return True
            
        except ImportError:
            logger.warning("Opik not installed, observability disabled")
            return False
        except Exception as e:
            logger.error(f"Error initializing Opik: {str(e)}")
            return False
    
    def track(self, name: Optional[str] = None, project_name: Optional[str] = None, **kwargs):
        """
        Decorator for tracking function calls.
        
        Args:
            name: Optional name for the tracked operation
            project_name: Project name for the trace
            **kwargs: Additional tracking parameters
            
        Returns:
            Tracking decorator that checks enabled status at runtime
        """
        def decorator(func):
            @wraps(func)
            def wrapper(*args, **func_kwargs):
                # Check if Opik is enabled at runtime (not at decoration time)
                if not self.is_enabled or not self.track_decorator:
                    # Just call the original function if Opik is disabled
                    return func(*args, **func_kwargs)
                
                # Use the provided project_name or fall back to the instance project_name
                final_project_name = project_name or getattr(self, 'project_name', None)
                track_kwargs = kwargs.copy()
                if final_project_name:
                    track_kwargs['project_name'] = final_project_name
                
                # Apply the actual Opik track decorator at runtime
                tracked_func = self.track_decorator(name=name, **track_kwargs)(func)
                return tracked_func(*args, **func_kwargs)
            
            @wraps(func)
            async def async_wrapper(*args, **func_kwargs):
                # Check if Opik is enabled at runtime (not at decoration time)
                if not self.is_enabled or not self.track_decorator:
                    # Just call the original function if Opik is disabled
                    return await func(*args, **func_kwargs)
                
                # Use the provided project_name or fall back to the instance project_name
                final_project_name = project_name or getattr(self, 'project_name', None)
                track_kwargs = kwargs.copy()
                if final_project_name:
                    track_kwargs['project_name'] = final_project_name
                
                # Apply the actual Opik track decorator at runtime
                tracked_func = self.track_decorator(name=name, **track_kwargs)(func)
                return await tracked_func(*args, **func_kwargs)
            
            # Return appropriate wrapper based on whether function is async
            import asyncio
            if asyncio.iscoroutinefunction(func):
                return async_wrapper
            else:
                return wrapper
        
        return decorator
    
    def track_openai_client(self, openai_client):
        """
        Wrap OpenAI client for tracking.
        
        Args:
            openai_client: OpenAI client instance
            
        Returns:
            Tracked OpenAI client or original if disabled
        """
        if not self.is_enabled or not self.track_openai:
            return openai_client
        
        try:
            return self.track_openai(openai_client)
        except Exception as e:
            logger.error(f"Error wrapping OpenAI client: {str(e)}")
            return openai_client
    
    async def health_check(self) -> bool:
        """
        Check if Opik service is healthy.
        
        Returns:
            True if healthy, False otherwise
        """
        if not self.is_enabled:
            return True
            
        try:
            # Simple health check - verify we can import and use Opik
            from opik import track
            return True
        except Exception as e:
            logger.error(f"Opik health check failed: {str(e)}")
            return False
    
    def log_custom_event(
        self, 
        event_name: str, 
        data: Dict[str, Any],
        tags: Optional[Dict[str, str]] = None
    ) -> bool:
        """
        Log a custom event to Opik.
        
        Args:
            event_name: Name of the event
            data: Event data
            tags: Optional tags for the event
            
        Returns:
            True if logged successfully, False otherwise
        """
        if not self.is_enabled:
            return True
            
        try:
            # For now, just log the event
            # In future versions, Opik might have direct event logging
            logger.info(f"Opik event: {event_name}, data: {data}, tags: {tags}")
            return True
        except Exception as e:
            logger.error(f"Error logging custom event to Opik: {str(e)}")
            return False


# Global instance
opik_service = OpikService()
