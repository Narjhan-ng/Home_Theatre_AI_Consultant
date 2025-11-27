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
