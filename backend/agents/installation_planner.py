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
