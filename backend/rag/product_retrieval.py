"""Hybrid RAG retrieval for product search."""
import os
import json
from typing import Optional

from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from qdrant_client.models import Filter, FieldCondition, Range, MatchValue

# Import cache decorator
import sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from cache import cache_result


def get_vectorstore() -> QdrantVectorstore:
    """Get Qdrant vectorstore instance."""
    return QdrantVectorstore(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", 6333))
    )


def get_embedder() -> OpenAIEmbedder:
    """Get OpenAI embedder instance."""
    return OpenAIEmbedder(
        api_key=os.getenv("OPENAI_API_KEY"),
        model_name="text-embedding-3-small"
    )


def build_metadata_filter(
    min_price: float = 0,
    max_price: float = 100000,
    category: Optional[str] = None,
    subcategory: Optional[str] = None,
    min_rating: float = 0,
    brand: Optional[str] = None
) -> Filter:
    """
    Build Qdrant filter for metadata-based filtering.

    Args:
        min_price: Minimum price filter
        max_price: Maximum price filter
        category: Product category filter (speaker, amplifier, subwoofer, acoustic_treatment)
        subcategory: Product subcategory filter
        min_rating: Minimum rating filter (0-5)
        brand: Brand name filter

    Returns:
        Qdrant Filter object
    """
    filter_conditions = []

    # Price range filter
    filter_conditions.append(
        FieldCondition(key="price", range=Range(gte=min_price, lte=max_price))
    )

    # Rating filter
    if min_rating > 0:
        filter_conditions.append(
            FieldCondition(key="rating", range=Range(gte=min_rating))
        )

    # Category filter
    if category:
        filter_conditions.append(
            FieldCondition(key="category", match=MatchValue(value=category))
        )

    # Subcategory filter
    if subcategory:
        filter_conditions.append(
            FieldCondition(key="subcategory", match=MatchValue(value=subcategory))
        )

    # Brand filter
    if brand:
        filter_conditions.append(
            FieldCondition(key="brand", match=MatchValue(value=brand))
        )

    return Filter(must=filter_conditions)


@cache_result("product_search", ttl=1800)  # Cache for 30 minutes
def search_products(
    query: str,
    min_price: float = 0,
    max_price: float = 100000,
    category: Optional[str] = None,
    subcategory: Optional[str] = None,
    min_rating: float = 0,
    brand: Optional[str] = None,
    top_k: int = 10
) -> list:
    """
    Search products using hybrid RAG (vector similarity + metadata filters).
    Results are cached for 30 minutes.

    Args:
        query: Natural language search query
        min_price: Minimum price in USD
        max_price: Maximum price in USD
        category: Product category (speaker, amplifier, subwoofer, acoustic_treatment)
        subcategory: Product subcategory (bookshelf, tower, center, av_receiver, etc.)
        min_rating: Minimum rating (0-5)
        brand: Brand name filter
        top_k: Number of results to return

    Returns:
        List of product dictionaries with scores
    """
    vectorstore = get_vectorstore()
    embedder = get_embedder()

    # Embed the query
    query_vector = embedder.embed(query)

    # Handle case where embed returns list of lists
    if isinstance(query_vector[0], list):
        query_vector = query_vector[0]

    # Build metadata filter
    metadata_filter = build_metadata_filter(
        min_price=min_price,
        max_price=max_price,
        category=category,
        subcategory=subcategory,
        min_rating=min_rating,
        brand=brand
    )

    # Search with filters
    try:
        results = vectorstore.search(
            collection_name="products",
            query_vector={"embeddings": query_vector},
            k=top_k,
            vector_name="embeddings",
            filter=metadata_filter
        )
    except Exception as e:
        print(f"Search error: {e}")
        return []

    # Format results
    products = []
    for chunk in results:
        metadata = chunk.metadata or {}

        # Parse specs from JSON string if needed
        specs = metadata.get("specs", {})
        if isinstance(specs, str):
            try:
                specs = json.loads(specs)
            except json.JSONDecodeError:
                specs = {}

        products.append({
            "product_id": metadata.get("product_id", chunk.id),
            "name": metadata.get("name", "Unknown"),
            "brand": metadata.get("brand", "Unknown"),
            "category": metadata.get("category", "Unknown"),
            "subcategory": metadata.get("subcategory", ""),
            "price": metadata.get("price", 0),
            "rating": metadata.get("rating", 0),
            "review_count": metadata.get("review_count", 0),
            "description": metadata.get("description", ""),
            "specs": specs,
            "reviews_summary": metadata.get("reviews_summary", ""),
            "image_url": metadata.get("image_url", ""),
            "score": getattr(chunk, 'score', 0)  # Similarity score
        })

    return products


def search_by_category(
    category: str,
    max_price: float = 100000,
    min_rating: float = 4.0,
    top_k: int = 5
) -> list:
    """
    Search products by category with sensible defaults.

    Args:
        category: Product category
        max_price: Maximum price
        min_rating: Minimum rating
        top_k: Number of results

    Returns:
        List of products
    """
    # Category-specific query optimization
    category_queries = {
        "speaker": "best speakers for home theater with good frequency response and imaging",
        "amplifier": "AV receiver with room correction Dolby Atmos support",
        "subwoofer": "powerful subwoofer with deep bass for movies and music",
        "acoustic_treatment": "acoustic panels and bass traps for room treatment"
    }

    query = category_queries.get(category, f"best {category} for home theater")

    return search_products(
        query=query,
        category=category,
        max_price=max_price,
        min_rating=min_rating,
        top_k=top_k
    )


@cache_result("product_recommendations", ttl=3600)  # Cache for 1 hour
def get_product_recommendations(
    budget: float,
    room_size: str = "medium",
    use_case: str = "home_theater"
) -> dict:
    """
    Get comprehensive product recommendations for a home theater setup.
    Results are cached for 1 hour.

    Args:
        budget: Total budget in USD
        room_size: Room size (small, medium, large)
        use_case: Use case (home_theater, music, mixed)

    Returns:
        Dictionary with recommended products by category
    """
    # Budget allocation percentages
    allocations = {
        "home_theater": {
            "speaker": 0.35,
            "amplifier": 0.30,
            "subwoofer": 0.20,
            "acoustic_treatment": 0.15
        },
        "music": {
            "speaker": 0.45,
            "amplifier": 0.35,
            "subwoofer": 0.15,
            "acoustic_treatment": 0.05
        },
        "mixed": {
            "speaker": 0.40,
            "amplifier": 0.30,
            "subwoofer": 0.20,
            "acoustic_treatment": 0.10
        }
    }

    allocation = allocations.get(use_case, allocations["mixed"])
    recommendations = {}

    for category, percentage in allocation.items():
        category_budget = budget * percentage

        # Adjust top_k based on room size
        top_k = 3 if room_size == "small" else 5

        products = search_products(
            query=f"best {category} for {room_size} room {use_case}",
            category=category,
            max_price=category_budget,
            min_rating=4.0,
            top_k=top_k
        )

        recommendations[category] = {
            "budget": category_budget,
            "products": products
        }

    return recommendations


# Convenience functions for specific use cases
def find_matching_speakers(
    amplifier_power: int,
    room_size: str = "medium",
    max_price: float = 2000
) -> list:
    """Find speakers that match amplifier power output."""
    # Larger rooms need higher sensitivity speakers
    sensitivity_query = "high sensitivity speakers" if room_size == "large" else "bookshelf speakers"

    return search_products(
        query=f"{sensitivity_query} that work well with {amplifier_power}W amplifier",
        category="speaker",
        max_price=max_price,
        min_rating=4.0,
        top_k=5
    )


def find_subwoofer_for_room(
    room_volume_cubic_meters: float,
    max_price: float = 1500,
    prefer_sealed: bool = False
) -> list:
    """Find appropriate subwoofer for room size."""
    # Larger rooms benefit from ported, smaller from sealed
    if room_volume_cubic_meters < 50:
        subcategory = "sealed"
        query = "compact sealed subwoofer tight bass for small rooms"
    else:
        subcategory = "ported" if not prefer_sealed else "sealed"
        query = f"powerful {subcategory} subwoofer for large rooms deep bass extension"

    return search_products(
        query=query,
        category="subwoofer",
        subcategory=subcategory,
        max_price=max_price,
        min_rating=4.0,
        top_k=5
    )


if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()

    # Test search
    print("Testing product search...")
    print("\n=== Bookshelf speakers under $1000 ===")
    results = search_products(
        query="best bookshelf speakers for home theater",
        category="speaker",
        subcategory="bookshelf",
        max_price=1000,
        min_rating=4.5,
        top_k=5
    )

    for p in results:
        print(f"  {p['name']} - ${p['price']} - {p['rating']}★")

    print("\n=== AV Receivers with Dolby Atmos ===")
    results = search_products(
        query="AV receiver with Dolby Atmos room correction",
        category="amplifier",
        max_price=2000,
        min_rating=4.5,
        top_k=5
    )

    for p in results:
        print(f"  {p['name']} - ${p['price']} - {p['rating']}★")

    print("\n=== Full recommendations for $5000 budget ===")
    recs = get_product_recommendations(budget=5000, room_size="medium")
    for category, data in recs.items():
        print(f"\n{category.upper()} (Budget: ${data['budget']:.0f}):")
        for p in data['products'][:2]:
            print(f"  - {p['name']} - ${p['price']}")
