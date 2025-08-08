# LurnIQ Architecture Documentation

## System Overview

LurnIQ is a specialized Graphic Design Chatbot built with a Retrieval-Augmented Generation (RAG) architecture, featuring long-term memory capabilities and observability. The system is designed to provide intelligent, context-aware responses to graphic design queries by leveraging a knowledge base and maintaining conversation history.

## Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Interface]
        API_CLIENT[API Client]
    end

    subgraph "API Gateway & Application Layer"
        FASTAPI[FastAPI Application]
        CORS[CORS Middleware]
        LIFESPAN[Lifespan Manager]
    end

    subgraph "API Endpoints"
        CHAT_API[Chat API /api/v1/chat]
        ADMIN_API[Admin API /api/v1/admin]
        HEALTH[Health Check /health]
        ROOT[Root /]
    end

    subgraph "Service Layer"
        RAG_SERVICE[RAG Service]
        OPENAI_SERVICE[OpenAI Service]
        MONGODB_SERVICE[MongoDB Service]
        QDRANT_SERVICE[Qdrant Service]
        OPIK_SERVICE[Opik Service]
        DOC_PROCESSOR[Document Processor]
    end

    subgraph "Data & Storage Layer"
        QDRANT_DB[(Qdrant Vector DB)]
        MONGODB[(MongoDB)]
        KNOWLEDGE_BASE[Knowledge Base Files]
    end

    subgraph "External Services"
        OPENAI[OpenAI API]
        OPIK[Opik Observability]
    end

    subgraph "Knowledge Base Sources"
        JSON_KB[JSON Files<br/>color_theory_basics.json<br/>visual_hierarchy.json]
        MD_KB[Markdown Files<br/>typography_fundamentals.md]
        PDF_KB[PDF Files<br/>1-C- content.pdf]
    end

    %% Client connections
    WEB --> FASTAPI
    API_CLIENT --> FASTAPI

    %% FastAPI internal routing
    FASTAPI --> CORS
    FASTAPI --> LIFESPAN
    FASTAPI --> CHAT_API
    FASTAPI --> ADMIN_API
    FASTAPI --> HEALTH
    FASTAPI --> ROOT

    %% Service connections
    CHAT_API --> RAG_SERVICE
    ADMIN_API --> MONGODB_SERVICE
    ADMIN_API --> QDRANT_SERVICE
    HEALTH --> MONGODB_SERVICE
    HEALTH --> QDRANT_SERVICE
    HEALTH --> OPIK_SERVICE

    RAG_SERVICE --> OPENAI_SERVICE
    RAG_SERVICE --> QDRANT_SERVICE
    RAG_SERVICE --> MONGODB_SERVICE
    RAG_SERVICE --> OPIK_SERVICE

    DOC_PROCESSOR --> QDRANT_SERVICE
    DOC_PROCESSOR --> OPENAI_SERVICE

    %% Storage connections
    MONGODB_SERVICE --> MONGODB
    QDRANT_SERVICE --> QDRANT_DB
    DOC_PROCESSOR --> KNOWLEDGE_BASE

    %% External service connections
    OPENAI_SERVICE --> OPENAI
    OPIK_SERVICE --> OPIK

    %% Knowledge base ingestion
    JSON_KB --> DOC_PROCESSOR
    MD_KB --> DOC_PROCESSOR
    PDF_KB --> DOC_PROCESSOR

    %% Styling
    classDef client fill:#e1f5fe
    classDef api fill:#f3e5f5
    classDef service fill:#e8f5e8
    classDef storage fill:#fff3e0
    classDef external fill:#ffebee
    classDef knowledge fill:#f1f8e9

    class WEB,API_CLIENT client
    class FASTAPI,CORS,LIFESPAN,CHAT_API,ADMIN_API,HEALTH,ROOT api
    class RAG_SERVICE,OPENAI_SERVICE,MONGODB_SERVICE,QDRANT_SERVICE,OPIK_SERVICE,DOC_PROCESSOR service
    class QDRANT_DB,MONGODB,KNOWLEDGE_BASE storage
    class OPENAI,OPIK external
    class JSON_KB,MD_KB,PDF_KB knowledge
```

## Component Architecture

### 1. Application Layer (FastAPI)

#### Main Application (`main.py`)

- **FastAPI Instance**: Core web framework with lifespan management
- **Middleware**: CORS configuration for cross-origin requests
- **Router Integration**: Chat and Admin API endpoints
- **Health Monitoring**: Service health checks and status reporting

#### Configuration (`config.py`)

- **Environment Management**: Pydantic settings with `.env` file support
- **Service Configuration**: OpenAI, Qdrant, MongoDB, Opik settings
- **RAG Parameters**: Chunk size, similarity thresholds, search limits

### 2. API Layer

#### Chat API (`api/chat.py`)

- **Session Management**: Create and manage conversation sessions
- **Message Processing**: Handle user inputs and generate responses
- **Context Integration**: Leverage RAG context for enhanced responses
- **Error Handling**: Structured error responses with appropriate HTTP codes

#### Admin API (`api/admin.py`)

- **Knowledge Base Management**: Upload and manage documents
- **System Administration**: Service control and monitoring
- **Analytics**: Conversation and performance metrics

### 3. Service Layer

#### RAG Service (`services/rag_service.py`)

- **Document Embedding**: Generate and store vector embeddings
- **Semantic Search**: Query vector database for relevant content
- **Context Retrieval**: Aggregate search results for LLM context
- **Response Generation**: Orchestrate LLM calls with retrieved context

#### OpenAI Service (`services/openai_service.py`)

- **Embedding Generation**: Create vector embeddings using OpenAI models
- **Chat Completion**: Generate responses using GPT models
- **Token Management**: Monitor and optimize token usage
- **Rate Limiting**: Handle API rate limits and retries

#### Qdrant Service (`services/qdrant_service.py`)

- **Vector Storage**: Manage vector embeddings in Qdrant
- **Collection Management**: Initialize and maintain collections
- **Search Operations**: Perform similarity searches
- **Health Monitoring**: Service connectivity and status checks

#### MongoDB Service (`services/mongodb_service.py`)

- **Session Management**: Store and retrieve conversation sessions
- **Message History**: Maintain long-term conversation memory
- **User Analytics**: Track user interactions and preferences
- **Connection Management**: Handle database connections and pooling

#### Opik Service (`services/opik_service.py`)

- **Observability**: Track system performance and usage
- **Tracing**: Monitor request flows and latencies
- **Metrics Collection**: Gather system and business metrics
- **Alerting**: Notify on system issues and anomalies

#### Document Processor (`services/document_processor.py`)

- **Multi-format Support**: Process JSON, Markdown, and PDF files
- **Text Extraction**: Extract and clean text content
- **Chunking Strategy**: Split documents into optimal chunks
- **Metadata Extraction**: Preserve document structure and metadata

### 4. Data Models

#### Chat Models (`models/chat.py`)

- **Request/Response**: Structured chat interaction models
- **Session Management**: Conversation session models
- **Error Handling**: Standardized error response models

#### RAG Models (`models/rag.py`)

- **Vector Operations**: Embedding and search result models
- **Context Models**: RAG context aggregation models
- **Query Models**: Search query and filter models

#### Memory Models (`models/memory.py`)

- **Conversation History**: Long-term memory persistence
- **Session State**: Active conversation state management
- **User Preferences**: Personalization and learning models

#### Document Models (`models/document.py`)

- **Content Structure**: Document and chunk representation
- **Metadata Models**: Document attributes and categorization
- **Processing State**: Document ingestion status tracking

### 5. Storage Layer

#### Qdrant Vector Database

- **Purpose**: Store and search document embeddings
- **Configuration**: Collection setup with vector dimensions
- **Performance**: Optimized for similarity search operations
- **Scalability**: Horizontal scaling support

#### MongoDB Document Database

- **Purpose**: Store conversation history and user data
- **Collections**: Sessions, messages, user preferences
- **Indexing**: Optimized for time-based queries
- **Replication**: Support for replica sets

### 6. Knowledge Base

#### Content Sources

- **JSON Files**: Structured design knowledge (color theory, visual hierarchy)
- **Markdown Files**: Formatted documentation (typography fundamentals)
- **PDF Files**: Rich content documents with images and layouts

#### Processing Pipeline

1. **Ingestion**: Load documents from various sources
2. **Parsing**: Extract text and preserve structure
3. **Chunking**: Split into semantic units
4. **Embedding**: Generate vector representations
5. **Storage**: Store in vector database with metadata

## Data Flow

### 1. Chat Request Flow

```mermaid
sequenceDiagram
    participant Client
    participant FastAPI
    participant RAG
    participant OpenAI
    participant Qdrant
    participant MongoDB
    participant Opik

    Client->>FastAPI: POST /api/v1/chat
    FastAPI->>Opik: Start trace
    FastAPI->>RAG: Process chat request
    RAG->>OpenAI: Generate query embedding
    OpenAI-->>RAG: Return embedding
    RAG->>Qdrant: Search similar vectors
    Qdrant-->>RAG: Return relevant chunks
    RAG->>MongoDB: Get conversation history
    MongoDB-->>RAG: Return session context
    RAG->>OpenAI: Generate response with context
    OpenAI-->>RAG: Return generated response
    RAG->>MongoDB: Store interaction
    RAG-->>FastAPI: Return chat response
    FastAPI->>Opik: End trace
    FastAPI-->>Client: Return response
```

### 2. Knowledge Base Ingestion Flow

```mermaid
sequenceDiagram
    participant Admin
    participant FastAPI
    participant DocProcessor
    participant OpenAI
    participant Qdrant

    Admin->>FastAPI: POST /api/v1/admin/upload
    FastAPI->>DocProcessor: Process documents
    DocProcessor->>DocProcessor: Extract and chunk text
    loop For each chunk
        DocProcessor->>OpenAI: Generate embedding
        OpenAI-->>DocProcessor: Return embedding
        DocProcessor->>Qdrant: Store vector + metadata
    end
    DocProcessor-->>FastAPI: Confirm ingestion
    FastAPI-->>Admin: Return success status
```

## Configuration Management

### Environment Variables

- **OpenAI**: API keys and model configurations
- **Databases**: Connection strings and credentials
- **Services**: Endpoint URLs and authentication
- **Application**: Debug mode, CORS origins, port settings

### Settings Hierarchy

1. Environment variables
2. `.env` file
3. Default values in `config.py`

## Security Considerations

### API Security

- **API Keys**: Secure storage of external service credentials
- **CORS**: Configured allowed origins
- **Admin Access**: Protected admin endpoints
- **Input Validation**: Pydantic model validation

### Data Security

- **Database Access**: Authenticated connections
- **Vector Storage**: Isolated collections
- **Memory Management**: Session-based data isolation
- **Observability**: Secure tracing and monitoring

## Scalability Features

### Horizontal Scaling

- **Stateless Design**: API servers can be load balanced
- **Database Sharding**: MongoDB supports sharding
- **Vector Search**: Qdrant cluster support
- **Caching**: Redis integration ready

### Performance Optimization

- **Async Operations**: Non-blocking I/O throughout
- **Connection Pooling**: Database connection management
- **Batch Processing**: Bulk embedding operations
- **Caching Strategy**: Response and context caching

## Monitoring & Observability

### Opik Integration

- **Request Tracing**: End-to-end request tracking
- **Performance Metrics**: Response times and throughput
- **Error Tracking**: Exception monitoring and alerting
- **Business Metrics**: User engagement and satisfaction

### Health Checks

- **Service Health**: Individual service status monitoring
- **Database Connectivity**: Connection health verification
- **External Dependencies**: API availability checks
- **System Resources**: Memory and CPU monitoring

## Deployment Architecture

### Container Strategy

- **Docker Compose**: Local development environment
- **Kubernetes**: Production container orchestration
- **Service Mesh**: Inter-service communication
- **Load Balancing**: Traffic distribution

### Infrastructure

- **Database Hosting**: Managed database services
- **Vector Database**: Qdrant cloud or self-hosted
- **API Gateway**: External API management
- **CDN**: Static content delivery

This architecture provides a robust foundation for a specialized AI chatbot with advanced RAG capabilities, comprehensive monitoring, and scalable design patterns.
