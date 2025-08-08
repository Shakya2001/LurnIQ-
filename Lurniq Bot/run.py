#!/usr/bin/env python3
"""
Setup and run script for LurnIQ.
This script handles the setup and running of the LurnIQ application.
"""

import os
import sys
import subprocess
from pathlib import Path


def setup_environment():
    """Set up the development environment."""
    print("🔧 Setting up LurnIQ development environment...")
    
    # Get the project root directory
    project_root = Path(__file__).parent
    
    # Check if .env exists, if not copy from .env.example
    env_file = project_root / ".env"
    env_example = project_root / ".env.example"
    
    if not env_file.exists() and env_example.exists():
        print("📄 Creating .env file from .env.example...")
        with open(env_example, 'r') as src, open(env_file, 'w') as dst:
            dst.write(src.read())
        print("⚠️  Please update the .env file with your actual configuration values!")
    
    # Add src to Python path
    src_path = project_root / "src"
    if str(src_path) not in sys.path:
        sys.path.insert(0, str(src_path))
    
    print("✅ Environment setup complete!")


def run_server():
    """Run the LurnIQ server."""
    setup_environment()
    
    print("🚀 Starting LurnIQ server...")
    
    # Import and run the application
    try:
        from lurniq.main import app
        import uvicorn
        from lurniq.config import settings
        
        uvicorn.run(
            "lurniq.main:app",
            host=settings.host,
            port=settings.port,
            reload=settings.debug,
            log_level="info"
        )
    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("Make sure all dependencies are installed: uv sync")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Error starting server: {e}")
        sys.exit(1)


def run_tests():
    """Run the test suite."""
    setup_environment()
    
    print("🧪 Running LurnIQ tests...")
    
    try:
        subprocess.run(["python", "-m", "pytest", "tests/"], check=True)
    except subprocess.CalledProcessError:
        print("❌ Tests failed!")
        sys.exit(1)
    except FileNotFoundError:
        print("❌ pytest not found! Install dev dependencies: uv sync --group dev")
        sys.exit(1)


def ingest_knowledge_base():
    """Run the knowledge base ingestion script."""
    setup_environment()
    
    print("📚 Ingesting knowledge base...")
    
    script_path = Path(__file__).parent / "knowledge_base" / "scripts" / "ingest_knowledge_base.py"
    
    try:
        subprocess.run(["python", str(script_path)], check=True)
    except subprocess.CalledProcessError:
        print("❌ Knowledge base ingestion failed!")
        sys.exit(1)


def main():
    """Main entry point."""
    if len(sys.argv) < 2:
        print("Usage: python run.py [server|test|ingest|setup]")
        print("  server  - Run the LurnIQ server")
        print("  test    - Run the test suite")
        print("  ingest  - Ingest knowledge base")
        print("  setup   - Set up environment only")
        sys.exit(1)
    
    command = sys.argv[1].lower()
    
    if command == "server":
        run_server()
    elif command == "test":
        run_tests()
    elif command == "ingest":
        ingest_knowledge_base()
    elif command == "setup":
        setup_environment()
    else:
        print(f"❌ Unknown command: {command}")
        sys.exit(1)


if __name__ == "__main__":
    main()
