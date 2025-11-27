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
