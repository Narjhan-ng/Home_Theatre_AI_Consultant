# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Home Theater AI Consultant** - A multi-agent AI system that helps users design optimal home theater configurations by analyzing room dimensions, budget constraints, and acoustic properties to recommend specific audio equipment and installation plans.

This project demonstrates AI versatility across:
- Multi-agent orchestration for complex decision-making
- RAG systems for acoustic knowledge and product catalogs
- Computer vision for floor plan interpretation
- Interactive 2D/3D room visualization

## Tech Stack

**Backend:**
- FastAPI with WebSocket support
- DataPizza AI framework (multi-agent + RAG)
- PostgreSQL, Qdrant, Redis
- GPT-4V (OpenAI) for vision interpretation

**Frontend:**
- React + TypeScript + Vite
- Fabric.js (2D room editor)
- Three.js (3D visualization)
- Zustand + React Query

## Architecture

### Multi-Agent System

Four specialized agents orchestrated by DataPizza AI:

1. **Room Analyzer** - Vision-based floor plan interpretation + acoustic analysis
2. **Budget Optimizer** - Budget allocation across components
3. **Product Researcher** - RAG-based product recommendations
4. **Installation Planner** - Speaker positioning with geometric calculations

### Data Flow

```
User Input (upload planimetry OR draw room)
    ↓
Vision Agent (GPT-4V) OR Canvas Export
    ↓
Multi-Agent Consultation (WebSocket streaming)
    ↓
Product RAG + Acoustic Calculations + Budget Optimization
    ↓
Installation Plan + 3D Visualization + Report
```

## Development Commands

### DataPizza AI Framework (datapizza-ai-main/)

```bash
make test                 # Run all tests
make watch-tests          # Auto-run tests on changes
make format               # Format with ruff
make linter-check         # Check linting
make linter-fix           # Auto-fix issues
make dependency-check     # Check unused deps
make run_docs             # Serve docs locally
```

### Backend (FastAPI)

```bash
cd backend/
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Development
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Testing
pytest tests/ -v
pytest tests/test_agents.py::test_room_analyzer -v  # Single test
```

### Frontend (React + Vite)

```bash
cd frontend/
npm install

npm run dev              # Dev server (http://localhost:5173)
npm run build            # Production build
npm run preview          # Preview build
npm run test             # Run tests
npm run lint             # ESLint check
```

### Infrastructure (Docker)

```bash
docker-compose up -d         # Start services
docker-compose logs -f       # View logs
docker-compose down          # Stop services
```

## Project Phases

The project is divided into 6 independent phases. Each phase is documented in `docs/phases/`:

- **Phase 1**: Setup Base & Multi-Agent Core
- **Phase 2**: Upload Planimetrie + Vision AI
- **Phase 3**: Editor Interattivo 2D (Fabric.js)
- **Phase 4**: Database Prodotti + RAG
- **Phase 5**: Visualizzazione 3D (Three.js)
- **Phase 6**: Integration & Deployment

**Work on one phase at a time.** Read the corresponding phase file in `docs/phases/phase_N.md` for detailed implementation instructions.

## DataPizza AI Framework Guide

### Key Concepts

**Agents** - Autonomous units with system prompts, tools, and LLM client
**Tools** - Python functions decorated with `@tool` for agent capabilities
**Pipelines** - DAG-based workflows for RAG (ingestion + retrieval)
**Tracing** - OpenTelemetry observability for debugging

### Creating an Agent

```python
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from datapizza.tools import tool

@tool
def calculate_rt60(volume: float, absorption: float) -> float:
    """Calculate reverberation time using Sabine equation"""
    return 0.161 * volume / absorption

client = OpenAIClient(api_key=API_KEY, model="gpt-4")
agent = Agent(
    name="room_analyzer",
    client=client,
    system_prompt="You are an acoustics expert.",
    tools=[calculate_rt60]
)

response = agent.run("What's the RT60 for a 50m³ room with 20m² absorption?")
```

### Vision Agent (GPT-4V)

```python
from datapizza.type import Media, MediaBlock, TextBlock

media = Media(
    media_type="image",
    source_type="path",
    source="uploads/floor_plan.jpg",
    extension="jpg"
)

response = await agent.a_run(
    input=[
        TextBlock(content="Analyze this floor plan and extract dimensions."),
        MediaBlock(media=media)
    ]
)
```

### Multi-Agent Communication

```python
# Agent A can call Agent B and C
planner_agent.can_call([weather_agent, search_agent])

# When planner needs info, it automatically invokes sub-agents
response = planner_agent.run("Plan a home theater for Seattle")
```

### RAG Pipeline - Ingestion

```python
from datapizza.pipeline import IngestionPipeline
from datapizza.modules.parsers.docling import DoclingParser
from datapizza.modules.splitters import NodeSplitter
from datapizza.embedders import ChunkEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore

vectorstore = QdrantVectorstore(host="localhost", port=6333)
vectorstore.create_collection("products", vector_config=[...])

pipeline = IngestionPipeline(
    modules=[
        DoclingParser(),
        NodeSplitter(max_char=800),
        ChunkEmbedder(client=OpenAIEmbedder(api_key=API_KEY)),
    ],
    vector_store=vectorstore,
    collection_name="products"
)

pipeline.run("product_catalog.pdf")
```

### RAG Pipeline - Retrieval

```python
from datapizza.pipeline import DagPipeline
from datapizza.modules.rewriters import ToolRewriter
from datapizza.modules.rerankers.cohere import CohereReranker

dag = DagPipeline()
dag.add_module("rewriter", ToolRewriter(client=client))
dag.add_module("embedder", OpenAIEmbedder(api_key=API_KEY))
dag.add_module("retriever", vectorstore.as_retriever(collection_name="products", k=10))
dag.add_module("reranker", CohereReranker(top_n=5))

dag.connect("rewriter", "embedder", target_key="text")
dag.connect("embedder", "retriever", target_key="query_vector")
dag.connect("retriever", "reranker", target_key="chunks")

result = dag.run({
    "rewriter": {"user_prompt": "best bookshelf speakers under $1000"},
    "retriever": {"filters": {"price": {"$lte": 1000}}}
})
```

### Tracing & Observability

```python
from datapizza.tracing import ContextTracing

with ContextTracing().trace("home_theater_consultation"):
    response = orchestrator.run(user_query)

# Outputs: token usage, duration, spans per agent
```

## Environment Variables

**Backend (.env):**
```
OPENAI_API_KEY=sk-...
QDRANT_HOST=localhost
QDRANT_PORT=6333
POSTGRES_URL=postgresql://user:pass@localhost:5432/hometheater
REDIS_URL=redis://localhost:6379/0
```

**Frontend (.env):**
```
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
```

## Project Structure (Target)

```
Home Theater/
├── backend/
│   ├── main.py                          # FastAPI app
│   ├── agents/                          # 4 specialized agents
│   ├── tools/                           # Acoustic/geometric calculations
│   ├── rag/                             # Ingestion + retrieval
│   ├── api/                             # REST + WebSocket endpoints
│   └── models/schemas.py                # Pydantic models
├── frontend/
│   ├── src/components/
│   │   ├── RoomPlanner/                 # Fabric.js 2D editor
│   │   ├── PlanimetryUpload/            # Image upload + AI review
│   │   ├── Recommendations/             # Product cards
│   │   └── Visualization3D/             # Three.js
│   ├── hooks/                           # useWebSocket, useRoomStore
│   └── api/client.ts
├── datapizza-ai-main/                   # AI framework
├── docs/
│   ├── project.md                       # Original spec
│   └── phases/                          # Phase-by-phase guides
│       ├── phase_1.md
│       ├── phase_2.md
│       └── ...
└── docker-compose.yml
```

## Key Implementation Notes

### Acoustic Calculations

```python
@tool
def estimate_rt60(room_volume: float, surface_areas: dict, absorption_coeffs: dict) -> float:
    """Sabine equation: RT60 = 0.161 * V / A"""
    total_absorption = sum(
        surface_areas[surface] * absorption_coeffs[surface]
        for surface in surface_areas
    )
    return 0.161 * room_volume / total_absorption
```

### WebSocket Agent Streaming

```python
@app.websocket("/ws/consultation/{session_id}")
async def consultation_ws(websocket: WebSocket, session_id: str):
    await websocket.accept()
    async for step in orchestrator.a_stream_invoke(query):
        await websocket.send_json({
            "agent": step.agent_name,
            "step": step.index,
            "content": step.text,
            "status": "in_progress" | "completed"
        })
```

### Canvas Export Format

```typescript
interface RoomData {
  dimensions: { length: number; width: number; height: number };
  walls: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  doors: Array<{ x: number; y: number; width: number }>;
  windows: Array<{ x: number; y: number; width: number }>;
  furniture: Array<{ type: string; x: number; y: number; rotation: number }>;
  scale: number; // pixels to meters
}
```

## Testing Strategy

**Unit Tests:**
- Acoustic calculation accuracy
- Budget allocation logic
- Product filtering algorithms

**Integration Tests:**
- Agent communication flows
- RAG retrieval quality
- Vision interpretation accuracy

**E2E Tests:**
- Full consultation workflow
- Upload → interpretation → recommendation
- Canvas export → backend analysis

## Performance Best Practices

- Use Redis caching for repeated calculations and product searches
- Implement request debouncing for canvas updates
- Lazy load furniture assets
- Use Fabric.js `renderOnAddRemove = false` for batch operations
- Limit WebSocket message frequency
- Use Cohere reranker for top-k product refinement

## Common Pitfalls

1. **Vision interpretation**: Always provide manual input fallback
2. **Canvas performance**: Disable auto-render during batch adds
3. **Agent timeouts**: Set appropriate timeouts for multi-agent flows
4. **RAG relevance**: Combine vector search + metadata filters + reranking
5. **Budget constraints**: Enforce hard budget limits in product search
6. **Disclaimer**: Recommendations are estimates, not professional acoustic analysis

## Resources

- DataPizza AI Docs: https://docs.datapizza.ai
- DataPizza AI GitHub: https://github.com/datapizza-labs/datapizza-ai
- Fabric.js Docs: http://fabricjs.com/docs/
- Three.js Docs: https://threejs.org/docs/
- Qdrant Docs: https://qdrant.tech/documentation/
