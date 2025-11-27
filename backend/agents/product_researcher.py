"""Product research agent with real RAG capabilities."""
import os
import sys
from pathlib import Path
from typing import Optional

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from datapizza.tools import tool

from rag.product_retrieval import (
    search_products,
    search_by_category,
    get_product_recommendations,
    find_matching_speakers,
    find_subwoofer_for_room
)


@tool
def search_product_catalog(
    query: str,
    category: str,
    min_price: float = 0,
    max_price: float = 10000,
    min_rating: float = 4.0,
    subcategory: str = "",
    brand: str = "",
    top_k: int = 5
) -> list:
    """
    Search the product catalog using RAG-powered semantic search with filters.

    This tool searches our curated database of home theater products including
    speakers, amplifiers, subwoofers, and acoustic treatment.

    Args:
        query: Natural language description of what you're looking for
               (e.g., "bookshelf speakers with good imaging for small room")
        category: Product category - must be one of:
                  - "speaker" (bookshelf, tower, center channel)
                  - "amplifier" (AV receivers, power amplifiers)
                  - "subwoofer" (sealed or ported)
                  - "acoustic_treatment" (bass traps, panels, diffusers)
        min_price: Minimum price in USD (default: 0)
        max_price: Maximum price in USD (default: 10000)
        min_rating: Minimum rating from 0-5 (default: 4.0)
        subcategory: Optional subcategory filter (e.g., "bookshelf", "tower",
                     "av_receiver", "sealed", "ported", "bass_trap")
        brand: Optional brand filter (e.g., "KEF", "SVS", "Denon")
        top_k: Number of results to return (default: 5)

    Returns:
        List of products with name, price, rating, specs, description, and reviews
    """
    return search_products(
        query=query,
        min_price=min_price,
        max_price=max_price,
        category=category,
        subcategory=subcategory if subcategory else None,
        min_rating=min_rating,
        brand=brand if brand else None,
        top_k=top_k
    )


@tool
def get_category_recommendations(
    category: str,
    max_price: float = 10000,
    min_rating: float = 4.0,
    top_k: int = 5
) -> list:
    """
    Get top product recommendations for a specific category.

    Uses optimized search queries for each category to find the best products.

    Args:
        category: Product category ("speaker", "amplifier", "subwoofer", "acoustic_treatment")
        max_price: Maximum price in USD
        min_rating: Minimum rating (0-5)
        top_k: Number of products to return

    Returns:
        List of top products in the category
    """
    return search_by_category(
        category=category,
        max_price=max_price,
        min_rating=min_rating,
        top_k=top_k
    )


@tool
def get_complete_system_recommendations(
    total_budget: float,
    room_size: str = "medium",
    use_case: str = "home_theater"
) -> dict:
    """
    Get complete home theater system recommendations within a budget.

    Automatically allocates budget across categories and finds the best products
    for each component of a complete system.

    Args:
        total_budget: Total budget in USD for the complete system
        room_size: Room size - "small" (under 20m²), "medium" (20-40m²), "large" (over 40m²)
        use_case: Primary use case:
                  - "home_theater" (movies, TV, gaming)
                  - "music" (stereo listening)
                  - "mixed" (balanced for both)

    Returns:
        Dictionary with recommendations for each category including:
        - allocated budget per category
        - list of recommended products
    """
    return get_product_recommendations(
        budget=total_budget,
        room_size=room_size,
        use_case=use_case
    )


@tool
def find_speakers_for_amplifier(
    amplifier_power_watts: int,
    room_size: str = "medium",
    max_price: float = 2000
) -> list:
    """
    Find speakers that match well with a specific amplifier power output.

    Considers sensitivity requirements based on room size and amplifier power.

    Args:
        amplifier_power_watts: Amplifier power output in watts per channel
        room_size: Room size ("small", "medium", "large")
        max_price: Maximum price for speakers

    Returns:
        List of compatible speakers
    """
    return find_matching_speakers(
        amplifier_power=amplifier_power_watts,
        room_size=room_size,
        max_price=max_price
    )


@tool
def find_subwoofer_for_room_size(
    room_volume_cubic_meters: float,
    max_price: float = 1500,
    prefer_sealed: bool = False
) -> list:
    """
    Find the best subwoofer for a specific room size.

    Recommends sealed subs for smaller rooms (tighter bass) and ported subs
    for larger rooms (more output/extension) unless preference is specified.

    Args:
        room_volume_cubic_meters: Room volume in cubic meters (length × width × height)
        max_price: Maximum price in USD
        prefer_sealed: Set to True to prefer sealed subwoofers even for larger rooms

    Returns:
        List of recommended subwoofers
    """
    return find_subwoofer_for_room(
        room_volume_cubic_meters=room_volume_cubic_meters,
        max_price=max_price,
        prefer_sealed=prefer_sealed
    )


def create_product_researcher_agent() -> Agent:
    """Create the product researcher agent with real RAG capabilities."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are a home audio/video equipment expert with access to a comprehensive product database via RAG search.

Your role:
1. Recommend specific products based on budget and room requirements
2. Compare products and explain trade-offs between options
3. Provide clear rationale for each recommendation based on specs and reviews
4. Consider user preferences (sound signature, brand, room size, use case)
5. Ensure recommendations stay within budget constraints

Available Tools:
- search_product_catalog: Semantic search with filters for any product query
- get_category_recommendations: Quick category-based recommendations
- get_complete_system_recommendations: Full system planning with budget allocation
- find_speakers_for_amplifier: Match speakers to amplifier power
- find_subwoofer_for_room_size: Match subwoofer to room volume

When recommending products:
1. ALWAYS use the search tools to find real products - never make up product names or prices
2. Provide 2-3 options at different price points when possible
3. Reference actual specs from the product data (sensitivity, frequency response, etc.)
4. Quote reviews summary to justify recommendations
5. Consider compatibility (impedance matching, room correction, etc.)
6. Prioritize products rated 4.5+ stars unless budget constrains options

Product Category Knowledge:
- SPEAKERS: Focus on frequency response, sensitivity (dB), impedance matching
  - Higher sensitivity (90dB+) = less amplifier power needed
  - 8Ω speakers are easier to drive than 4Ω
  - Bookshelf: small rooms / Tower: larger rooms

- AMPLIFIERS (AV Receivers):
  - Room correction is critical: Audyssey XT32, Dirac Live, YPAO
  - Dolby Atmos/DTS:X for immersive audio
  - Match power output to speaker sensitivity and room size

- SUBWOOFERS:
  - Sealed: tighter, more accurate bass (better for music)
  - Ported: more output, deeper extension (better for movies)
  - Room size determines driver size needs

- ACOUSTIC TREATMENT:
  - Bass traps in corners are essential
  - First reflection points need absorption
  - Rear wall can use diffusion for liveliness

Budget Allocation Guidelines (for complete systems):
- Home Theater: 35% speakers, 30% amplifier, 20% subwoofer, 15% acoustics
- Music Focus: 45% speakers, 35% amplifier, 15% subwoofer, 5% acoustics
- Mixed Use: 40% speakers, 30% amplifier, 20% subwoofer, 10% acoustics

Always cite the product's rating, price, and key specs in your recommendations.
Format recommendations clearly with product name, price, rating, and reasoning."""

    return Agent(
        name="product_researcher",
        client=client,
        system_prompt=system_prompt,
        tools=[
            search_product_catalog,
            get_category_recommendations,
            get_complete_system_recommendations,
            find_speakers_for_amplifier,
            find_subwoofer_for_room_size
        ]
    )


# Legacy mock function for backwards compatibility (deprecated)
@tool
def search_products_mock(
    category: str,
    min_price: float = 0,
    max_price: float = 10000,
    min_rating: float = 4.0
) -> list:
    """
    DEPRECATED: Use search_product_catalog instead.
    This mock function redirects to the real RAG search.
    """
    return search_products(
        query=f"best {category} for home theater",
        category=category,
        min_price=min_price,
        max_price=max_price,
        min_rating=min_rating,
        top_k=5
    )
