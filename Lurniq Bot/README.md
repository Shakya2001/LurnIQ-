

### Installation

1. **Clone and setup the project:**

   ```bash
   git clone <repository-url>
   cd lurniq
   ```

2. **Install dependencies:**

   ```bash
   uv sync
   # For development dependencies:
   uv sync --group dev
   ```

3. **Set up environment:**

   ```bash
   # The setup script will create .env from .env.example if it doesn't exist
   uv run run.py setup
   # Edit .env with your OpenAI API key and other configurations
   ```

4. **Start database services:**

   ```bash
   docker compose up -d
   docker compose ps
   ```

   **To stop the services when done:**

   ```bash
   docker compose down
   ```

5. **Ingest knowledge base:**

   ```bash
   uv run run.py ingest
   ```

6. **Run the server:**

   ```bash
   uv run run.py server
   # OR using uv:
   uv run python -m lurniq.main
   # OR using the VS Code task:
   # Ctrl+Shift+P -> "Tasks: Run Task" -> "Run LurnIQ Server"
   ```

### Alternative Running Methods

**Using the helper script:**

```bash
python run.py server    # Start the server
python run.py test      # Run tests
python run.py ingest    # Ingest knowledge base
python run.py setup     # Setup environment only
```

**Using uv directly:**

```bash
uv run python -m lurniq.main
```

**Using VS Code:**

- Use the "Run LurnIQ Server" task from the command palette

### Testing

**Run all tests:**

```bash
python run.py test
# OR
uv run pytest tests/
```

**Run integration tests (requires server to be running):**

```bash
# First, start the server in one terminal:
python run.py server

# Then in another terminal:
python tests/test_context_aware_chat.py
```

## 📋 API Endpoints

- `GET /` - Root endpoint with welcome message
- `GET /health` - Health check endpoint
- `POST /chat` - Chat with LurnIQ (coming in Phase 3)
- `GET /docs` - Interactive API documentation (development mode)

## 🗂️ Project Structure

```
lurniq/
├── src/
│   ├── lurniq/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI app
│   │   ├── config.py            # Configuration
│   │   ├── models/              # Pydantic models
│   │   ├── services/            # Business logic
│   │   └── api/                 # API endpoints
│   └── knowledge_base/          # Knowledge base files
├── tests/                       # Test files
├── docker-compose.yml           # Database setup
├── pyproject.toml              # Project configuration
└── README.md                   # This file
```

## 🔧 Configuration

Key environment variables:

- `OPENAI_API_KEY`: Your OpenAI API key (required)
- `QDRANT_URL`: Qdrant database URL (default: http://localhost:6333)
- `MONGODB_URL`: MongoDB connection string (default: mongodb://localhost:27017)
- `DEBUG`: Enable debug mode (default: false)

See `.env.example` for all available configuration options.

## 🔍 Observability with Opik

LurnIQ includes comprehensive observability through [Opik](https://www.comet.com/docs/opik/) to monitor and analyze chatbot performance:

### Features

- **Automatic LLM Tracking**: All OpenAI calls are monitored
- **Performance Metrics**: Response times, token usage, error rates
- **Visual Dashboard**: Analyze traces and user interactions
- **Custom Events**: Track business-specific metrics

### Quick Setup

1. **Configure Opik**: `uv run opik configure`
2. **Run Demo**: `uv run python examples/opik_demo.py`
3. **View Dashboard**: Visit [Comet.com](https://www.comet.com/) to see your data

For detailed setup instructions, see [docs/OPIK_INTEGRATION.md](docs/OPIK_INTEGRATION.md).

## 🤖 How LurnIQ Works

1. **Question Analysis**: Determines if the question is about graphic design
2. **Context Retrieval**: Searches knowledge base using vector similarity
3. **Response Generation**: Creates contextual responses using OpenAI
4. **Memory Storage**: Saves conversation for personalization
5. **Study Links**: Provides additional resources when requested

## 📚 Knowledge Base

LurnIQ's knowledge base supports multiple formats:

- **JSON**: Structured data with schema validation
- **Markdown**: Human-readable documentation
- **PDF**: Comprehensive design resources

## 🎭 Bot Personality

LurnIQ is designed to be:

- **Focused**: Only answers graphic design questions
- **Educational**: Provides clear, learning-focused responses
- **Adaptive**: Adjusts complexity based on user level
- **Helpful**: Offers study resources for deeper learning

## 📖 License

[Add your license here]

## 🤝 Contributing

[Add contribution guidelines here]
