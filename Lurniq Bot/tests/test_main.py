"""Basic tests for LurnIQ application setup."""

import pytest
from fastapi.testclient import TestClient


def test_import_main():
    """Test that we can import the main module."""
    from lurniq.main import app
    assert app is not None


def test_import_config():
    """Test that we can import the config module."""
    from lurniq.config import settings
    assert settings.bot_name == "LurnIQ"


def test_root_endpoint():
    """Test the root endpoint."""
    from lurniq.main import app
    client = TestClient(app)
    
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "LurnIQ API"
    assert data["status"] == "online"
    assert "Graphic Design" in data["description"]


def test_health_endpoint():
    """Test the health check endpoint."""
    from lurniq.main import app
    client = TestClient(app)
    
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    # Status will be degraded because external services aren't running
    assert data["status"] in ["healthy", "degraded"]
    assert data["bot_name"] == "LurnIQ"
    assert "services" in data
