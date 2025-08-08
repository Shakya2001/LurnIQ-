"""Configuration settings for LurnIQ chatbot."""

import os
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )
    
    # OpenAI Configuration
    openai_api_key: str = "dummy-key-for-testing"
    embedding_model: str = "text-embedding-3-small"
    chat_model: str = "gpt-4"
    
    # Opik Configuration
    opik_api_key: Optional[str] = None
    opik_url: Optional[str] = None
    opik_workspace: Optional[str] = None
    opik_project_name: str = "lurniq-chatbot"
    enable_opik: bool = True
    
    # Qdrant Configuration
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: Optional[str] = None
    collection_name: str = "graphic_design_knowledge"
    
    # MongoDB Configuration
    mongodb_url: str = "mongodb://admin:password@localhost:27017"
    mongodb_database: str = "lurniq"
    
    # Bot Configuration
    bot_name: str = "LurnIQ"
    debug: bool = False
    max_memory_days: int = 30
    environment: str = "development"
    admin_api_key: str = "admin-key-change-in-production"
    
    # RAG Configuration
    max_chunks_per_query: int = 5
    similarity_threshold: float = 0.7
    chunk_size: int = 1000
    chunk_overlap: int = 200
    
    # FastAPI Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:8080"]


# Global settings instance
settings = Settings()
