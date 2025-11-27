## 🏠 PROGETTO BONUS: HOME THEATER AI CONSULTANT

### Overview
**Purpose**: Demonstrate AI skill versatility in non-insurance domain
**Timeline**: Week 5-6 (1 week implementation)
**Value**: Personal story + broader appeal + same core AI skills

### Problem Statement
Users with large/complex rooms don't know:
- What audio equipment to buy
- How many devices needed
- Where to position them
- Budget allocation

### Solution Architecture
Multi-agent system for home theater consultation:

```
User Input (room planimetry + preferences)
    ↓
Room Analyzer Agent
  - Analyzes room dimensions, acoustics
  - RAG: acoustic principles database
    ↓
Budget Optimizer Agent
  - Allocates budget across components
  - Considers user preferences (quality vs quantity)
    ↓
Product Research Agent
  - RAG: product catalog + reviews database
  - Recommends specific models
    ↓
Installation Planner Agent
  - Generates positioning recommendations
  - Tool: geometric calculations
    ↓
Orchestrator (LangGraph)
  - Synthesizes all agent outputs
  - Generates comprehensive report
```

### Tech Stack
- **DataPizza AI**: Multi-agent orchestration
- **RAG**:
  - Acoustic knowledge base
  - Product catalog database
  - User reviews corpus
- **Tools**: Geometric/spatial calculations
- **Frontend**: Interactive room planner (canvas/SVG)
- **Backend**: FastAPI

### Key Features
1. **Room Planner**: Upload/draw room dimensions
2. **Preference Input**: Budget, use case, preferences
3. **Multi-Agent Analysis**: Comprehensive evaluation
4. **Product Recommendations**: Specific models with rationale
5. **Installation Guide**: Step-by-step positioning
6. **Budget Breakdown**: Cost allocation explanation

### Demonstrates (Same Skills as Insurance Projects)
- ✅ Multi-agent orchestration (LangGraph)
- ✅ RAG systems (multiple knowledge bases)
- ✅ Tool calling (calculations)
- ✅ Production deployment
- ✅ Clean architecture

### Differentiation Value
- **Personal story**: Authentic problem-solving
- **Broader appeal**: Not all recruiters are insurance-focused
- **Memorability**: "The home theater AI guy"
- **Versatility proof**: Can apply AI to any domain

### Implementation Notes
*Detailed architecture to be designed during Week 5 based on Insurance CRM learnings*