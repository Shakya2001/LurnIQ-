"""Unit tests for LurnIQ configuration and basic functionality."""

import pytest
import sys
from pathlib import Path

# Add src to path
test_dir = Path(__file__).parent
src_dir = test_dir.parent / "src"
sys.path.insert(0, str(src_dir))


@pytest.mark.unit
def test_config_import():
    """Test that configuration can be imported successfully."""
    from lurniq.config import settings
    
    assert settings is not None
    assert hasattr(settings, 'bot_name')
    assert hasattr(settings, 'openai_api_key')
    assert hasattr(settings, 'mongodb_url')
    assert hasattr(settings, 'qdrant_url')


@pytest.mark.unit
def test_main_app_creation():
    """Test that FastAPI app can be created."""
    from lurniq.main import app
    
    assert app is not None
    assert app.title == "LurnIQ API"
    assert app.version == "1.0.0"


@pytest.mark.unit
def test_models_import():
    """Test that all model classes can be imported."""
    from lurniq.models.chat import ChatRequest, ChatResponse
    from lurniq.models.document import ProcessedDocument, DocumentFormat
    from lurniq.models.knowledge import KnowledgeEntry, KnowledgeFormat
    from lurniq.models.memory import UserProfile, ConversationSession
    from lurniq.models.rag import SearchQuery, SearchResult, RAGContext
    
    # Basic instantiation test
    assert ChatRequest is not None
    assert ChatResponse is not None
    assert ProcessedDocument is not None
    assert DocumentFormat is not None
    assert KnowledgeEntry is not None
    assert KnowledgeFormat is not None
    assert UserProfile is not None
    assert ConversationSession is not None
    assert SearchQuery is not None
    assert SearchResult is not None
    assert RAGContext is not None


@pytest.mark.unit
def test_services_import():
    """Test that all service classes can be imported."""
    from lurniq.services.document_processor import document_processor
    from lurniq.services.mongodb_service import mongodb_service
    from lurniq.services.openai_service import openai_service
    from lurniq.services.qdrant_service import qdrant_service
    from lurniq.services.rag_service import rag_service
    
    assert document_processor is not None
    assert mongodb_service is not None
    assert openai_service is not None
    assert qdrant_service is not None
    assert rag_service is not None


@pytest.mark.unit
def test_api_routers_import():
    """Test that API routers can be imported."""
    from lurniq.api.chat import router as chat_router
    from lurniq.api.admin import router as admin_router
    
    assert chat_router is not None
    assert admin_router is not None
