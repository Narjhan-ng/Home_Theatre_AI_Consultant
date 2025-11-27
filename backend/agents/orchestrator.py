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
