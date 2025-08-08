"""
Main FastAPI application for LurnIQ chatbot.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
from lurniq.config import settings
from lurniq.api.chat import router as chat_router
from lurniq.api.admin import router as admin_router
from lurniq.services.mongodb_service import mongodb_service
from lurniq.services.qdrant_service import qdrant_service
from lurniq.services.opik_service import opik_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle application startup and shutdown events."""
    # Startup
    try:
        # Initialize Opik observability
        await opik_service.initialize(
            api_key=settings.opik_api_key,
            url=settings.opik_url,
            workspace=settings.opik_workspace,
            project_name=settings.opik_project_name,
            enable_opik=settings.enable_opik
        )
        
        # Connect to MongoDB
        await mongodb_service.connect()
        
        # Initialize Qdrant collection
        await qdrant_service.initialize_collection()
        
        print("✅ LurnIQ services initialized successfully")
    except Exception as e:
        print(f"❌ Error during startup: {e}")
    
    yield
    
    # Shutdown
    try:
        await mongodb_service.disconnect()
        print("✅ LurnIQ services shutdown successfully")
    except Exception as e:
        print(f"❌ Error during shutdown: {e}")


# Create FastAPI app
app = FastAPI(
    title="LurnIQ API",
    description="Specialized Graphic Design Chatbot with RAG and Long-term Memory",
    version="1.0.0",
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(chat_router)
app.include_router(admin_router)


@app.get("/")
async def root():
    """Root endpoint for health check."""
    return {
        "name": "LurnIQ API",
        "description": "Specialized Graphic Design Learning Chatbot",
        "version": "1.0.0",
        "status": "online",
        "timestamp": datetime.now(timezone.utc),
        "docs": "/docs" if settings.debug else "disabled",
        "chat_endpoint": "/api/v1/chat",
        "health_check": "/api/v1/chat/health"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    # Check service health
    mongodb_healthy = await mongodb_service.health_check()
    qdrant_healthy = await qdrant_service.health_check()
    opik_healthy = await opik_service.health_check()
    
    services_status = {
        "api": "running",
        "mongodb": "healthy" if mongodb_healthy else "unhealthy",
        "qdrant": "healthy" if qdrant_healthy else "unhealthy",
        "opik": "healthy" if opik_healthy else "unhealthy",
    }
    
    overall_status = "healthy" if all([mongodb_healthy, qdrant_healthy, opik_healthy]) else "degraded"
    
    return {
        "status": overall_status,
        "bot_name": settings.bot_name,
        "timestamp": datetime.now(timezone.utc),
        "services": services_status
    }


def main():
    """Entry point for the application when run as a script."""
    import uvicorn
    uvicorn.run(
        "lurniq.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )


if __name__ == "__main__":
    main()
