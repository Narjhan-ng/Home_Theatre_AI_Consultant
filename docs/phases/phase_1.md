# Phase 1: Setup Base & Multi-Agent Core

**Status**: Foundation Phase
**Dependencies**: None (starting phase)
**Duration**: 1-2 weeks

## Previous Phase

N/A - This is the first phase of the project.

## Overview

This phase establishes the foundational infrastructure for the Home Theater AI Consultant:
- Backend FastAPI application with WebSocket support
- DataPizza AI framework integration with 4 specialized agents
- Basic RAG pipeline for acoustic knowledge base
- Frontend React application with WebSocket client for real-time updates
- Infrastructure setup (PostgreSQL, Qdrant, Redis)

**Completion Criteria:**
- ✅ Multi-agent system responds to queries via WebSocket
- ✅ Acoustic knowledge RAG retrieves relevant information
- ✅ Frontend displays real-time agent progress
- ✅ All services run via Docker Compose

## Architecture for This Phase

```
User Query (via WebSocket)
    ↓
Orchestrator Agent
    ↓
┌─────────────┬──────────────┬────────────────┬─────────────────┐
│ Room        │ Budget       │ Product        │ Installation    │
│ Analyzer    │ Optimizer    │ Researcher     │ Planner         │
│             │              │ (RAG-enabled)  │                 │
└─────────────┴──────────────┴────────────────┴─────────────────┘
    ↓
Comprehensive Response (streamed to frontend)
```

## Implementation Steps

### 1. Backend Setup

#### 1.1 Project Structure

Create the following directory structure:

```bash
backend/
├── main.py
├── requirements.txt
├── .env
├── agents/
│   ├── __init__.py
│   ├── room_analyzer.py
│   ├── budget_optimizer.py
│   ├── product_researcher.py
│   ├── installation_planner.py
│   └── orchestrator.py
├── tools/
│   ├── __init__.py
│   ├── acoustic_calculations.py
│   └── geometric_utils.py
├── rag/
│   ├── __init__.py
│   ├── ingestion.py
│   └── retrieval.py
├── api/
│   ├── __init__.py
│   └── consultation.py
├── models/
│   ├── __init__.py
│   └── schemas.py
└── data/
    └── acoustic_knowledge/  # PDF/docs for RAG
```

#### 1.2 Requirements (requirements.txt)

```txt
fastapi==0.104.1
uvicorn[standard]==0.24.0
python-dotenv==1.0.0
pydantic==2.5.0
pydantic-settings==2.1.0
websockets==12.0

# DataPizza AI - reference local workspace
-e ../datapizza-ai-main/datapizza-ai-core
-e ../datapizza-ai-main/datapizza-ai-clients/datapizza-ai-clients-openai
-e ../datapizza-ai-main/datapizza-ai-embedders/openai
-e ../datapizza-ai-main/datapizza-ai-vectorstores/datapizza-ai-vectorstores-qdrant
-e ../datapizza-ai-main/datapizza-ai-tools/duckduckgo

# Database
psycopg2-binary==2.9.9
sqlalchemy==2.0.23
redis==5.0.1

# Additional
qdrant-client==1.7.0
```

#### 1.3 Environment Variables (.env)

```env
# OpenAI
OPENAI_API_KEY=sk-your-key-here

# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=hometheater
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Qdrant
QDRANT_HOST=localhost
QDRANT_PORT=6333

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0

# App
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
```

### 2. Implement Tools

#### 2.1 Acoustic Calculations (tools/acoustic_calculations.py)

```python
"""Acoustic calculation tools for room analysis."""
from datapizza.tools import tool


@tool
def calculate_rt60(
    room_volume: float,
    wall_area: float,
    floor_area: float,
    ceiling_area: float,
    wall_material: str = "drywall",
    floor_material: str = "carpet",
    ceiling_material: str = "drywall"
) -> dict:
    """
    Calculate RT60 (reverberation time) using Sabine equation.

    Args:
        room_volume: Room volume in cubic meters
        wall_area: Total wall area in square meters
        floor_area: Floor area in square meters
        ceiling_area: Ceiling area in square meters
        wall_material: Material type (drywall, concrete, wood)
        floor_material: Material type (carpet, hardwood, tile)
        ceiling_material: Material type (drywall, acoustic_tile)

    Returns:
        dict with RT60 value and acoustic rating
    """
    # Absorption coefficients (average across 500-2000 Hz)
    absorption_coeffs = {
        "drywall": 0.05,
        "concrete": 0.02,
        "wood": 0.10,
        "carpet": 0.30,
        "hardwood": 0.10,
        "tile": 0.01,
        "acoustic_tile": 0.70
    }

    # Calculate total absorption
    total_absorption = (
        wall_area * absorption_coeffs.get(wall_material, 0.05) +
        floor_area * absorption_coeffs.get(floor_material, 0.10) +
        ceiling_area * absorption_coeffs.get(ceiling_material, 0.05)
    )

    # Sabine equation: RT60 = 0.161 * V / A
    rt60 = 0.161 * room_volume / total_absorption if total_absorption > 0 else 0

    # Rating based on home theater standards (optimal: 0.3-0.5s)
    if 0.3 <= rt60 <= 0.5:
        rating = "optimal"
    elif 0.2 <= rt60 < 0.3 or 0.5 < rt60 <= 0.7:
        rating = "acceptable"
    else:
        rating = "needs_treatment"

    return {
        "rt60_seconds": round(rt60, 2),
        "rating": rating,
        "recommendation": _get_rt60_recommendation(rt60)
    }


def _get_rt60_recommendation(rt60: float) -> str:
    """Generate recommendation based on RT60 value."""
    if rt60 < 0.2:
        return "Room is too dead. Consider removing some absorption or adding diffusion."
    elif rt60 < 0.3:
        return "Room is slightly dry. May benefit from subtle acoustic treatment."
    elif rt60 <= 0.5:
        return "Excellent RT60 for home theater! No treatment needed."
    elif rt60 <= 0.7:
        return "Room is slightly live. Consider adding absorption panels on walls."
    else:
        return "Room is too reverberant. Significant acoustic treatment needed (panels, bass traps)."


@tool
def calculate_room_modes(length: float, width: float, height: float) -> dict:
    """
    Calculate room modes (standing waves) for a rectangular room.

    Args:
        length: Room length in meters
        width: Room width in meters
        height: Room height in meters

    Returns:
        dict with axial modes and recommendations
    """
    speed_of_sound = 343  # m/s at 20°C

    # Calculate axial modes (most problematic)
    modes = {
        "length": [speed_of_sound / (2 * length * n) for n in range(1, 4)],
        "width": [speed_of_sound / (2 * width * n) for n in range(1, 4)],
        "height": [speed_of_sound / (2 * height * n) for n in range(1, 4)]
    }

    # Flatten and sort all modes
    all_modes = sorted([f for mode_list in modes.values() for f in mode_list])

    # Check for problematic mode clustering (modes within 5 Hz)
    clustered = []
    for i in range(len(all_modes) - 1):
        if all_modes[i+1] - all_modes[i] < 5:
            clustered.append((all_modes[i], all_modes[i+1]))

    return {
        "axial_modes_hz": {
            "length": [round(f, 1) for f in modes["length"]],
            "width": [round(f, 1) for f in modes["width"]],
            "height": [round(f, 1) for f in modes["height"]]
        },
        "clustered_modes": clustered,
        "recommendation": _get_mode_recommendation(clustered)
    }


def _get_mode_recommendation(clustered: list) -> str:
    """Generate recommendation based on mode clustering."""
    if not clustered:
        return "Room dimensions have good modal distribution. No major bass issues expected."
    elif len(clustered) <= 2:
        return "Some modal clustering detected. Consider bass traps in corners."
    else:
        return "Significant modal clustering. Recommend bass traps and subwoofer positioning adjustment."
```

#### 2.2 Geometric Utilities (tools/geometric_utils.py)

```python
"""Geometric calculation tools for speaker placement."""
import math
from datapizza.tools import tool


@tool
def calculate_speaker_positions(
    room_length: float,
    room_width: float,
    listening_position_from_back_wall: float,
    speaker_type: str = "bookshelf"
) -> dict:
    """
    Calculate optimal speaker positions for stereo or surround setup.

    Args:
        room_length: Room length in meters
        room_width: Room width in meters
        listening_position_from_back_wall: Distance from back wall in meters
        speaker_type: Type of speakers (bookshelf, tower, surround)

    Returns:
        dict with recommended positions
    """
    # Listening position (centered width, specified depth)
    listening_pos = {
        "x": room_width / 2,
        "y": room_length - listening_position_from_back_wall
    }

    # Front speakers: equilateral triangle with listener
    # Distance from listener: ~2-3 meters for bookshelf, ~3-4 for towers
    speaker_distance = 2.5 if speaker_type == "bookshelf" else 3.5

    # 60-degree angle for equilateral triangle
    angle = math.radians(30)  # Half of 60 degrees from center

    front_left = {
        "x": listening_pos["x"] - speaker_distance * math.sin(angle),
        "y": listening_pos["y"] - speaker_distance * math.cos(angle),
        "toe_in_degrees": 15  # Slight toe-in toward listener
    }

    front_right = {
        "x": listening_pos["x"] + speaker_distance * math.sin(angle),
        "y": listening_pos["y"] - speaker_distance * math.cos(angle),
        "toe_in_degrees": 15
    }

    # Center channel (optional)
    center = {
        "x": listening_pos["x"],
        "y": front_left["y"],  # Same distance as L/R
        "toe_in_degrees": 0
    }

    return {
        "listening_position": listening_pos,
        "front_left": {k: round(v, 2) for k, v in front_left.items()},
        "front_right": {k: round(v, 2) for k, v in front_right.items()},
        "center": {k: round(v, 2) for k, v in center.items()},
        "notes": "Positions are in meters from bottom-left corner (0,0). Speaker height should be at ear level (~1.2m)."
    }


@tool
def calculate_viewing_distance(screen_size_inches: int, resolution: str = "4K") -> dict:
    """
    Calculate optimal viewing distance based on screen size and resolution.

    Args:
        screen_size_inches: Diagonal screen size in inches
        resolution: Screen resolution (4K, 1080p, 720p)

    Returns:
        dict with recommended viewing distances
    """
    # Conversion factor for different resolutions (based on visual acuity)
    resolution_factors = {
        "4K": 1.0,      # 1.0-1.5x screen height
        "1080p": 1.5,   # 1.5-2.5x screen height
        "720p": 2.0     # 2.0-3.0x screen height
    }

    factor = resolution_factors.get(resolution, 1.5)

    # Screen height calculation (16:9 aspect ratio)
    screen_height_inches = screen_size_inches / math.sqrt(16**2 + 9**2) * 9
    screen_height_meters = screen_height_inches * 0.0254

    min_distance = screen_height_meters * factor
    max_distance = screen_height_meters * (factor + 0.5)

    return {
        "screen_size_inches": screen_size_inches,
        "resolution": resolution,
        "min_viewing_distance_meters": round(min_distance, 2),
        "max_viewing_distance_meters": round(max_distance, 2),
        "optimal_distance_meters": round((min_distance + max_distance) / 2, 2),
        "screen_height_meters": round(screen_height_meters, 2)
    }
```

### 3. Implement Agents

#### 3.1 Room Analyzer (agents/room_analyzer.py)

```python
"""Room analysis agent with acoustic expertise."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from tools.acoustic_calculations import calculate_rt60, calculate_room_modes
from tools.geometric_utils import calculate_viewing_distance
import os


def create_room_analyzer_agent() -> Agent:
    """Create the room analyzer agent."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are an expert acoustics engineer specializing in home theater design.

Your role:
1. Analyze room dimensions and calculate acoustic properties
2. Identify potential acoustic issues (reverberation, room modes, reflections)
3. Recommend acoustic treatment when needed
4. Suggest optimal listening positions

When analyzing a room:
- Use the calculate_rt60 tool to assess reverberation time
- Use calculate_room_modes to identify standing wave issues
- Use calculate_viewing_distance for screen positioning
- Provide clear, actionable recommendations
- Explain acoustic concepts in simple terms

Always consider:
- Room dimensions and proportions
- Surface materials and their acoustic properties
- Intended use (music vs movies vs both)
- Budget constraints for acoustic treatment"""

    return Agent(
        name="room_analyzer",
        client=client,
        system_prompt=system_prompt,
        tools=[calculate_rt60, calculate_room_modes, calculate_viewing_distance]
    )
```

#### 3.2 Budget Optimizer (agents/budget_optimizer.py)

```python
"""Budget allocation agent."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from datapizza.tools import tool
import os


@tool
def allocate_budget(
    total_budget: float,
    priority: str = "balanced",
    include_acoustic_treatment: bool = True
) -> dict:
    """
    Allocate budget across home theater components.

    Args:
        total_budget: Total budget in USD
        priority: Priority (sound_quality, video_quality, balanced)
        include_acoustic_treatment: Whether to allocate for acoustic panels

    Returns:
        dict with budget allocation
    """
    # Base allocation percentages
    allocations = {
        "sound_quality": {
            "speakers": 0.50,
            "amplifier": 0.20,
            "subwoofer": 0.15,
            "acoustic_treatment": 0.10,
            "cables_accessories": 0.05
        },
        "video_quality": {
            "speakers": 0.30,
            "amplifier": 0.15,
            "subwoofer": 0.10,
            "acoustic_treatment": 0.05,
            "cables_accessories": 0.05,
            "display": 0.35
        },
        "balanced": {
            "speakers": 0.40,
            "amplifier": 0.18,
            "subwoofer": 0.12,
            "acoustic_treatment": 0.08,
            "cables_accessories": 0.05,
            "display": 0.17
        }
    }

    allocation = allocations.get(priority, allocations["balanced"])

    # Remove acoustic treatment if not needed
    if not include_acoustic_treatment:
        acoustic_pct = allocation.pop("acoustic_treatment")
        # Redistribute to speakers
        allocation["speakers"] += acoustic_pct

    # Calculate actual amounts
    budget_breakdown = {
        category: round(total_budget * percentage, 2)
        for category, percentage in allocation.items()
    }

    return {
        "total_budget": total_budget,
        "priority": priority,
        "breakdown": budget_breakdown,
        "notes": _get_budget_notes(total_budget, priority)
    }


def _get_budget_notes(budget: float, priority: str) -> str:
    """Generate budget allocation notes."""
    if budget < 1000:
        return "Modest budget. Focus on value-oriented components. Consider powered speakers to reduce amplifier cost."
    elif budget < 3000:
        return "Good budget for quality setup. Balance between components is key."
    elif budget < 5000:
        return "Excellent budget. Can afford high-quality separates and acoustic treatment."
    else:
        return "Premium budget. Consider high-end separates, multiple subwoofers, and professional acoustic treatment."


def create_budget_optimizer_agent() -> Agent:
    """Create the budget optimizer agent."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are a financial advisor specializing in home theater budgeting.

Your role:
1. Allocate budgets efficiently across components
2. Balance cost vs performance
3. Suggest where to splurge and where to save
4. Adapt recommendations to user priorities (sound, video, balanced)

When allocating budget:
- Use the allocate_budget tool for percentage breakdowns
- Consider the law of diminishing returns
- Recommend saving on cables/accessories, investing in speakers
- Account for future upgrades (buy amplifier with extra channels)
- Suggest acoustic treatment as high-value, low-cost improvement

Guidelines:
- Speakers: Largest allocation (40-50% for sound-focused)
- Amplifier: 15-20% (more if separates vs AVR)
- Subwoofer: 10-15% (critical for home theater)
- Acoustic treatment: 5-10% (high ROI)
- Cables: 5% max (avoid overpriced cables)"""

    return Agent(
        name="budget_optimizer",
        client=client,
        system_prompt=system_prompt,
        tools=[allocate_budget]
    )
```

#### 3.3 Product Researcher (agents/product_researcher.py)

```python
"""Product research agent with RAG capabilities."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from datapizza.tools import tool
import os


@tool
def search_products_mock(
    category: str,
    min_price: float = 0,
    max_price: float = 10000,
    min_rating: float = 4.0
) -> list:
    """
    Mock product search (will be replaced with RAG in Phase 4).

    Args:
        category: Product category (speaker, amplifier, subwoofer)
        min_price: Minimum price in USD
        max_price: Maximum price in USD
        min_rating: Minimum rating (0-5)

    Returns:
        list of product dictionaries
    """
    # Mock data for Phase 1 (will be replaced with RAG)
    mock_products = {
        "speaker": [
            {
                "name": "KEF LS50 Meta",
                "price": 1599,
                "rating": 4.8,
                "category": "bookshelf_speaker",
                "specs": "Frequency: 47Hz-45kHz, Sensitivity: 85dB, Impedance: 8Ω",
                "summary": "Exceptional imaging and soundstage. Best-in-class for the price."
            },
            {
                "name": "Elac Debut 2.0 B6.2",
                "price": 399,
                "rating": 4.6,
                "category": "bookshelf_speaker",
                "specs": "Frequency: 44Hz-35kHz, Sensitivity: 87dB, Impedance: 6Ω",
                "summary": "Excellent value. Warm sound signature, great for movies and music."
            }
        ],
        "amplifier": [
            {
                "name": "Denon AVR-X3800H",
                "price": 1699,
                "rating": 4.7,
                "category": "av_receiver",
                "specs": "9.4 channels, 105W/ch, Dolby Atmos, DTS:X, 8K HDMI",
                "summary": "Feature-packed AVR with excellent room correction (Audyssey MultEQ XT32)."
            }
        ],
        "subwoofer": [
            {
                "name": "SVS SB-1000 Pro",
                "price": 599,
                "rating": 4.9,
                "category": "subwoofer",
                "specs": "12-inch driver, 325W RMS, Sealed design, 20-260Hz",
                "summary": "Tight, accurate bass. Perfect for music and movies. App control."
            }
        ]
    }

    # Filter by category and price
    products = mock_products.get(category, [])
    filtered = [
        p for p in products
        if min_price <= p["price"] <= max_price and p["rating"] >= min_rating
    ]

    return filtered[:5]  # Limit to top 5


def create_product_researcher_agent() -> Agent:
    """Create the product researcher agent."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are a home audio/video equipment expert with deep knowledge of product specifications and reviews.

Your role:
1. Recommend specific products based on budget and requirements
2. Compare products and explain trade-offs
3. Provide rationale for each recommendation
4. Consider user preferences (sound signature, brand, features)

When recommending products:
- Use search_products_mock to find options in budget range
- Always provide 2-3 options at different price points
- Explain why each product is recommended
- Mention any notable features or limitations
- Consider compatibility (impedance matching for speakers/amps)

Product knowledge:
- Speakers: Focus on frequency response, sensitivity, impedance
- Amplifiers: Power output, room correction, connectivity
- Subwoofers: Driver size, amplifier power, sealed vs ported design

NOTE: In Phase 1, using mock data. Phase 4 will integrate full RAG product database."""

    return Agent(
        name="product_researcher",
        client=client,
        system_prompt=system_prompt,
        tools=[search_products_mock]
    )
```

#### 3.4 Installation Planner (agents/installation_planner.py)

```python
"""Installation planning agent."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from tools.geometric_utils import calculate_speaker_positions
import os


def create_installation_planner_agent() -> Agent:
    """Create the installation planner agent."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are a home theater installation expert.

Your role:
1. Plan optimal speaker positioning
2. Provide step-by-step installation guidance
3. Recommend cable routing and management
4. Suggest acoustic treatment placement

When planning installation:
- Use calculate_speaker_positions for optimal placement
- Consider room constraints (doors, windows, furniture)
- Recommend speaker height (ear level for mains, ~2ft above ear for surrounds)
- Suggest subwoofer placement (corners, mid-wall)
- Provide wire gauge recommendations based on distance

Installation best practices:
- Front speakers: Equilateral triangle with listener
- Center channel: Below/above display, aimed at listener
- Surrounds: Slightly behind, 2-3ft above ear level
- Subwoofer: Corner placement for max output, mid-wall for smoothest response
- Cable: 16AWG for <50ft, 14AWG for 50-100ft, 12AWG for >100ft

Always provide clear, numbered steps that a DIYer can follow."""

    return Agent(
        name="installation_planner",
        client=client,
        system_prompt=system_prompt,
        tools=[calculate_speaker_positions]
    )
```

#### 3.5 Orchestrator (agents/orchestrator.py)

```python
"""Main orchestrator agent that coordinates all sub-agents."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from agents.room_analyzer import create_room_analyzer_agent
from agents.budget_optimizer import create_budget_optimizer_agent
from agents.product_researcher import create_product_researcher_agent
from agents.installation_planner import create_installation_planner_agent
import os


def create_orchestrator() -> Agent:
    """Create the main orchestrator agent with access to all sub-agents."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    # Create sub-agents
    room_analyzer = create_room_analyzer_agent()
    budget_optimizer = create_budget_optimizer_agent()
    product_researcher = create_product_researcher_agent()
    installation_planner = create_installation_planner_agent()

    system_prompt = """You are the Home Theater AI Consultant orchestrator.

Your role is to coordinate multiple expert agents to provide comprehensive home theater recommendations.

Available agents:
1. room_analyzer: Analyzes room acoustics and dimensions
2. budget_optimizer: Allocates budget across components
3. product_researcher: Recommends specific products
4. installation_planner: Plans speaker placement and installation

Workflow:
1. Understand user requirements (room size, budget, preferences)
2. Call room_analyzer to assess acoustic needs
3. Call budget_optimizer to allocate budget
4. Call product_researcher to recommend specific products
5. Call installation_planner for positioning and setup
6. Synthesize all findings into a comprehensive report

Output format:
## Room Analysis
[Acoustic assessment from room_analyzer]

## Budget Allocation
[Budget breakdown from budget_optimizer]

## Recommended Products
[Product recommendations from product_researcher]

## Installation Plan
[Step-by-step installation guide from installation_planner]

## Summary
[Overall recommendation and next steps]

Be thorough, clear, and actionable in your recommendations."""

    orchestrator = Agent(
        name="orchestrator",
        client=client,
        system_prompt=system_prompt
    )

    # Grant orchestrator access to all sub-agents
    orchestrator.can_call([
        room_analyzer,
        budget_optimizer,
        product_researcher,
        installation_planner
    ])

    return orchestrator
```

### 4. RAG Setup

#### 4.1 Acoustic Knowledge Ingestion (rag/ingestion.py)

```python
"""RAG ingestion pipeline for acoustic knowledge base."""
from datapizza.pipeline import IngestionPipeline
from datapizza.modules.splitters import NodeSplitter
from datapizza.embedders import ChunkEmbedder
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.core.vectorstore import VectorConfig
import os


def setup_acoustic_knowledge_base():
    """Initialize and populate the acoustic knowledge base."""
    # Connect to Qdrant
    vectorstore = QdrantVectorstore(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", 6333))
    )

    # Create collection
    vectorstore.create_collection(
        collection_name="acoustic_knowledge",
        vector_config=[
            VectorConfig(name="embedding", dimensions=1536)  # OpenAI embedding size
        ]
    )

    # Create ingestion pipeline
    embedder = ChunkEmbedder(
        client=OpenAIEmbedder(
            api_key=os.getenv("OPENAI_API_KEY"),
            model_name="text-embedding-3-small"
        )
    )

    pipeline = IngestionPipeline(
        modules=[
            NodeSplitter(max_char=800),  # Split into ~800 char chunks
            embedder,
        ],
        vector_store=vectorstore,
        collection_name="acoustic_knowledge"
    )

    return pipeline, vectorstore


def ingest_acoustic_documents(pipeline: IngestionPipeline, documents_path: str):
    """
    Ingest acoustic knowledge documents.

    Args:
        pipeline: Ingestion pipeline
        documents_path: Path to documents directory
    """
    import glob

    # Find all text/PDF files in the documents path
    files = glob.glob(f"{documents_path}/*.txt") + glob.glob(f"{documents_path}/*.pdf")

    for file_path in files:
        print(f"Ingesting {file_path}...")
        pipeline.run(file_path)

    print(f"Ingestion complete. Processed {len(files)} documents.")


if __name__ == "__main__":
    # Setup
    pipeline, vectorstore = setup_acoustic_knowledge_base()

    # Ingest documents from data/acoustic_knowledge/
    ingest_acoustic_documents(pipeline, "data/acoustic_knowledge")
```

#### 4.2 RAG Retrieval (rag/retrieval.py)

```python
"""RAG retrieval pipeline for acoustic knowledge."""
from datapizza.pipeline import DagPipeline
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.clients.openai import OpenAIClient
from datapizza.modules.rewriters import ToolRewriter
import os


def create_acoustic_rag_pipeline() -> DagPipeline:
    """Create a RAG pipeline for acoustic knowledge retrieval."""
    # Initialize components
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    embedder = OpenAIEmbedder(
        api_key=os.getenv("OPENAI_API_KEY"),
        model_name="text-embedding-3-small"
    )

    vectorstore = QdrantVectorstore(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", 6333))
    )

    # Build DAG pipeline
    dag = DagPipeline()

    # Add modules
    dag.add_module(
        "rewriter",
        ToolRewriter(
            client=client,
            system_prompt="Rewrite user queries to optimize retrieval of acoustic/audio knowledge."
        )
    )

    dag.add_module("embedder", embedder)

    dag.add_module(
        "retriever",
        vectorstore.as_retriever(
            collection_name="acoustic_knowledge",
            k=5  # Retrieve top 5 chunks
        )
    )

    # Connect modules
    dag.connect("rewriter", "embedder", target_key="text")
    dag.connect("embedder", "retriever", target_key="query_vector")

    return dag


def retrieve_acoustic_knowledge(query: str) -> list:
    """
    Retrieve relevant acoustic knowledge for a query.

    Args:
        query: User query

    Returns:
        list of retrieved chunks
    """
    pipeline = create_acoustic_rag_pipeline()

    result = pipeline.run({
        "rewriter": {"user_prompt": query},
    })

    return result.get("retriever", [])
```

### 5. FastAPI Backend

#### 5.1 Pydantic Models (models/schemas.py)

```python
"""Pydantic schemas for API requests/responses."""
from pydantic import BaseModel, Field
from typing import Optional, List


class ConsultationRequest(BaseModel):
    """Request for home theater consultation."""
    room_length: float = Field(..., description="Room length in meters")
    room_width: float = Field(..., description="Room width in meters")
    room_height: float = Field(..., description="Room height in meters")
    budget: float = Field(..., description="Total budget in USD")

    # Optional
    wall_material: str = Field(default="drywall", description="Wall material")
    floor_material: str = Field(default="carpet", description="Floor material")
    ceiling_material: str = Field(default="drywall", description="Ceiling material")
    priority: str = Field(default="balanced", description="Priority: sound_quality, video_quality, balanced")
    screen_size_inches: Optional[int] = Field(default=None, description="Screen size in inches")


class AgentMessage(BaseModel):
    """WebSocket message for agent progress."""
    agent: str = Field(..., description="Agent name")
    step: int = Field(..., description="Step index")
    content: str = Field(..., description="Message content")
    status: str = Field(..., description="Status: in_progress, completed")


class ConsultationResponse(BaseModel):
    """Final consultation response."""
    session_id: str
    recommendation: str
    room_analysis: dict
    budget_allocation: dict
    products: List[dict]
    installation_plan: dict
```

#### 5.2 WebSocket Endpoint (api/consultation.py)

```python
"""WebSocket endpoint for real-time consultation."""
from fastapi import WebSocket, WebSocketDisconnect
from agents.orchestrator import create_orchestrator
from models.schemas import ConsultationRequest
import json
import uuid


async def consultation_websocket(websocket: WebSocket):
    """Handle WebSocket consultation requests."""
    await websocket.accept()
    session_id = str(uuid.uuid4())

    try:
        # Receive consultation request
        data = await websocket.receive_text()
        request = ConsultationRequest.parse_raw(data)

        # Create orchestrator
        orchestrator = create_orchestrator()

        # Build query from request
        query = f"""
I need help designing a home theater with the following specifications:

Room Dimensions:
- Length: {request.room_length}m
- Width: {request.room_width}m
- Height: {request.room_height}m

Materials:
- Walls: {request.wall_material}
- Floor: {request.floor_material}
- Ceiling: {request.ceiling_material}

Budget: ${request.budget}
Priority: {request.priority}
{"Screen size: " + str(request.screen_size_inches) + " inches" if request.screen_size_inches else ""}

Please provide a comprehensive recommendation including:
1. Acoustic analysis
2. Budget allocation
3. Specific product recommendations
4. Installation plan
"""

        # Stream agent execution
        step_index = 0
        async for step in orchestrator.a_stream_invoke(query):
            # Send progress update
            await websocket.send_json({
                "session_id": session_id,
                "agent": step.agent_name if hasattr(step, 'agent_name') else "orchestrator",
                "step": step_index,
                "content": step.text if hasattr(step, 'text') else str(step),
                "status": "in_progress"
            })
            step_index += 1

        # Send completion
        await websocket.send_json({
            "session_id": session_id,
            "agent": "orchestrator",
            "step": step_index,
            "content": "Consultation complete!",
            "status": "completed"
        })

    except WebSocketDisconnect:
        print(f"Client disconnected: {session_id}")
    except Exception as e:
        await websocket.send_json({
            "session_id": session_id,
            "error": str(e),
            "status": "error"
        })
```

#### 5.3 Main Application (main.py)

```python
"""FastAPI main application."""
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from api.consultation import consultation_websocket
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Create app
app = FastAPI(
    title="Home Theater AI Consultant API",
    description="Multi-agent system for home theater recommendations",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "online",
        "service": "Home Theater AI Consultant",
        "version": "1.0.0"
    }


@app.get("/health")
async def health():
    """Health check with dependencies."""
    # TODO: Check Qdrant, PostgreSQL, Redis connectivity
    return {"status": "healthy"}


@app.websocket("/ws/consultation")
async def websocket_consultation(websocket: WebSocket):
    """WebSocket endpoint for home theater consultation."""
    await consultation_websocket(websocket)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
```

### 6. Frontend Setup

#### 6.1 Project Structure

```bash
frontend/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── hooks/
│   │   └── useWebSocket.ts
│   ├── components/
│   │   ├── ConsultationForm.tsx
│   │   └── ConsultationProgress.tsx
│   └── api/
│       └── client.ts
```

#### 6.2 Package.json

```json
{
  "name": "home-theater-ai-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.7"
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@typescript-eslint/eslint-plugin": "^6.14.0",
    "@typescript-eslint/parser": "^6.14.0",
    "@vitejs/plugin-react": "^4.2.1",
    "eslint": "^8.55.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "typescript": "^5.2.2",
    "vite": "^5.0.8"
  }
}
```

#### 6.3 WebSocket Hook (src/hooks/useWebSocket.ts)

```typescript
import { useEffect, useRef, useState } from 'react';

interface AgentMessage {
  session_id: string;
  agent: string;
  step: number;
  content: string;
  status: 'in_progress' | 'completed' | 'error';
  error?: string;
}

export function useWebSocket(url: string) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const connect = () => {
    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      const message: AgentMessage = JSON.parse(event.data);
      setMessages((prev) => [...prev, message]);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };

    wsRef.current = ws;
  };

  const sendMessage = (data: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
  };

  return {
    messages,
    isConnected,
    connect,
    sendMessage,
    disconnect,
  };
}
```

#### 6.4 Main App (src/App.tsx)

```typescript
import { useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';

interface ConsultationForm {
  room_length: number;
  room_width: number;
  room_height: number;
  budget: number;
  wall_material: string;
  floor_material: string;
  ceiling_material: string;
  priority: string;
}

function App() {
  const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/consultation';
  const { messages, isConnected, connect, sendMessage, disconnect } = useWebSocket(WS_URL);

  const [formData, setFormData] = useState<ConsultationForm>({
    room_length: 6,
    room_width: 4,
    room_height: 2.5,
    budget: 3000,
    wall_material: 'drywall',
    floor_material: 'carpet',
    ceiling_material: 'drywall',
    priority: 'balanced',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    connect();
    setTimeout(() => {
      sendMessage(formData);
    }, 500);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Home Theater AI Consultant</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Form */}
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>Room Specifications</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '15px' }}>
              <label>Room Length (m):</label>
              <input
                type="number"
                step="0.1"
                value={formData.room_length}
                onChange={(e) => setFormData({ ...formData, room_length: parseFloat(e.target.value) })}
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label>Room Width (m):</label>
              <input
                type="number"
                step="0.1"
                value={formData.room_width}
                onChange={(e) => setFormData({ ...formData, room_width: parseFloat(e.target.value) })}
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label>Room Height (m):</label>
              <input
                type="number"
                step="0.1"
                value={formData.room_height}
                onChange={(e) => setFormData({ ...formData, room_height: parseFloat(e.target.value) })}
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label>Budget (USD):</label>
              <input
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) })}
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label>Priority:</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                style={{ width: '100%', padding: '8px' }}
              >
                <option value="balanced">Balanced</option>
                <option value="sound_quality">Sound Quality</option>
                <option value="video_quality">Video Quality</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isConnected}
              style={{
                padding: '10px 20px',
                backgroundColor: isConnected ? '#ccc' : '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: isConnected ? 'not-allowed' : 'pointer',
              }}
            >
              {isConnected ? 'Consulting...' : 'Get Recommendation'}
            </button>
          </form>
        </div>

        {/* Results */}
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>AI Consultation Progress</h2>

          {messages.length === 0 && (
            <p style={{ color: '#666' }}>Submit the form to start consultation...</p>
          )}

          <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  marginBottom: '15px',
                  padding: '10px',
                  backgroundColor: msg.status === 'error' ? '#ffe6e6' : '#f0f0f0',
                  borderRadius: '4px',
                  borderLeft: `4px solid ${
                    msg.status === 'completed' ? '#28a745' :
                    msg.status === 'error' ? '#dc3545' :
                    '#007bff'
                  }`,
                }}
              >
                <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                  {msg.agent} (Step {msg.step})
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.error || msg.content}
                </div>
              </div>
            ))}
          </div>

          {isConnected && messages.some(m => m.status === 'completed') && (
            <button
              onClick={() => {
                disconnect();
                setMessages([]);
              }}
              style={{
                marginTop: '15px',
                padding: '10px 20px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
```

### 7. Infrastructure (Docker Compose)

#### docker-compose.yml (root directory)

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: hometheater
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_data:/qdrant/storage

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  qdrant_data:
  redis_data:
```

## Testing Phase 1

### Manual Testing

1. **Start Infrastructure:**
```bash
docker-compose up -d
```

2. **Start Backend:**
```bash
cd backend/
source venv/bin/activate
uvicorn main:app --reload
```

3. **Start Frontend:**
```bash
cd frontend/
npm run dev
```

4. **Test Consultation:**
- Open browser to `http://localhost:5173`
- Fill in room specifications
- Click "Get Recommendation"
- Observe real-time agent progress
- Verify comprehensive response

### Unit Testing

Create `backend/tests/test_tools.py`:

```python
import pytest
from tools.acoustic_calculations import calculate_rt60, calculate_room_modes
from tools.geometric_utils import calculate_speaker_positions

def test_calculate_rt60():
    result = calculate_rt60(
        room_volume=50,
        wall_area=80,
        floor_area=20,
        ceiling_area=20,
        wall_material="drywall",
        floor_material="carpet",
        ceiling_material="drywall"
    )

    assert "rt60_seconds" in result
    assert "rating" in result
    assert result["rt60_seconds"] > 0

def test_speaker_positions():
    result = calculate_speaker_positions(
        room_length=6,
        room_width=4,
        listening_position_from_back_wall=2,
        speaker_type="bookshelf"
    )

    assert "listening_position" in result
    assert "front_left" in result
    assert "front_right" in result
```

Run tests:
```bash
cd backend/
pytest tests/ -v
```

## Phase 1 Completion Checklist

- [ ] Backend FastAPI running on port 8000
- [ ] 4 agents implemented with tools
- [ ] Orchestrator coordinates multi-agent workflow
- [ ] WebSocket endpoint accepts consultation requests
- [ ] Frontend form submits to WebSocket
- [ ] Real-time progress displayed in UI
- [ ] Docker Compose runs PostgreSQL, Qdrant, Redis
- [ ] Qdrant collection created for acoustic knowledge
- [ ] Basic RAG pipeline retrieves acoustic information
- [ ] Unit tests pass for tools
- [ ] End-to-end consultation completes successfully

## Next Phase

**Phase 2** will add planimetry upload functionality with GPT-4V interpretation. See `docs/phases/phase_2.md` for details.
