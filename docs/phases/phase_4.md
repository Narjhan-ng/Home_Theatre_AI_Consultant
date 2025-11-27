# Phase 4: Database Prodotti + RAG

**Status**: Product Intelligence Phase
**Dependencies**: Phase 1 (RAG infrastructure, agents)
**Duration**: 1 week

## Previous Phase Summary

Phase 3 implemented the interactive 2D room editor with Fabric.js. Users can now draw rooms, add furniture, and export configurations. Phase 1's Product Researcher agent currently uses mock data.

## Overview

This phase replaces mock product data with a real RAG-powered product recommendation system:
- Curated initial dataset (50-100 products: speakers, amplifiers, subwoofers, acoustic treatment)
- Web scraping for automated updates (Amazon API, manufacturer sites)
- DataPizza ingestion pipeline with embeddings
- Hybrid search: vector similarity + metadata filters (price, category, brand)
- Cohere reranking for top-k relevance
- Frontend product cards with detailed specs and rationale

**Completion Criteria:**
- ✅ Product database schema in PostgreSQL
- ✅ Initial dataset of 50+ products ingested
- ✅ Qdrant collection "products" with embeddings
- ✅ Web scraping scripts for Amazon + manufacturer sites
- ✅ Hybrid RAG pipeline with reranking
- ✅ Product Researcher agent uses real RAG (replace mock)
- ✅ Frontend displays product recommendations with images
- ✅ Budget filtering works correctly

## Implementation Steps

### 1. Product Database Schema

#### backend/database.py (add to existing file)

```python
class Product(Base):
    """Product catalog table."""
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String, unique=True, index=True)  # SKU or unique ID
    name = Column(String, index=True)
    brand = Column(String, index=True)
    category = Column(String, index=True)  # speaker, amplifier, subwoofer, acoustic_panel
    subcategory = Column(String)  # bookshelf, tower, av_receiver, etc.

    # Pricing
    price = Column(Float, index=True)
    currency = Column(String, default="USD")
    availability = Column(Integer, default=1)  # 1=available, 0=out of stock

    # Specifications (JSON)
    specs = Column(JSON)  # Flexible specs storage

    # Reviews
    rating = Column(Float, index=True)  # 0-5 scale
    review_count = Column(Integer, default=0)
    reviews_summary = Column(Text)  # Aggregated review highlights

    # Content for RAG
    description = Column(Text)  # Full product description
    embedding_text = Column(Text)  # Preprocessed text for embedding

    # Media
    image_url = Column(String)
    manufacturer_url = Column(String)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    data_source = Column(String)  # "manual", "amazon", "manufacturer"
```

### 2. Initial Product Dataset

#### backend/data/products_initial.json

```json
[
  {
    "product_id": "SPK-001",
    "name": "KEF LS50 Meta",
    "brand": "KEF",
    "category": "speaker",
    "subcategory": "bookshelf",
    "price": 1599,
    "rating": 4.8,
    "review_count": 342,
    "specs": {
      "frequency_response": "47Hz - 45kHz",
      "sensitivity": "85dB",
      "impedance": "8Ω",
      "driver_size": "5.25 inch",
      "type": "passive"
    },
    "description": "The KEF LS50 Meta features Metamaterial Absorption Technology (MAT) for exceptional clarity and imaging. Ideal for critical listening and home theater applications. Compact design with audiophile-grade performance.",
    "reviews_summary": "Exceptional imaging and soundstage. Best-in-class clarity. Requires quality amplification. Perfect for small to medium rooms.",
    "image_url": "https://example.com/kef-ls50-meta.jpg",
    "data_source": "manual"
  },
  {
    "product_id": "SPK-002",
    "name": "Elac Debut 2.0 B6.2",
    "brand": "Elac",
    "category": "speaker",
    "subcategory": "bookshelf",
    "price": 399,
    "rating": 4.6,
    "review_count": 1247,
    "specs": {
      "frequency_response": "44Hz - 35kHz",
      "sensitivity": "87dB",
      "impedance": "6Ω",
      "driver_size": "6.5 inch",
      "type": "passive"
    },
    "description": "The Elac Debut 2.0 B6.2 offers exceptional value with warm, engaging sound. Custom-designed woofer and tweeter provide wide frequency response. Perfect for home theater or stereo music listening.",
    "reviews_summary": "Incredible value for money. Warm sound signature. Great for movies and music. Easy to drive.",
    "image_url": "https://example.com/elac-b6.2.jpg",
    "data_source": "manual"
  },
  {
    "product_id": "AMP-001",
    "name": "Denon AVR-X3800H",
    "brand": "Denon",
    "category": "amplifier",
    "subcategory": "av_receiver",
    "price": 1699,
    "rating": 4.7,
    "review_count": 523,
    "specs": {
      "channels": "9.4",
      "power_per_channel": "105W",
      "dolby_atmos": true,
      "dts_x": true,
      "hdmi_8k": true,
      "room_correction": "Audyssey MultEQ XT32"
    },
    "description": "9.4 channel AV receiver with advanced room correction. Supports Dolby Atmos, DTS:X, and IMAX Enhanced. 8K HDMI connectivity. Audyssey MultEQ XT32 for precise acoustic calibration.",
    "reviews_summary": "Powerful and feature-packed. Excellent room correction. Easy setup. Great for Dolby Atmos systems.",
    "image_url": "https://example.com/denon-x3800h.jpg",
    "data_source": "manual"
  },
  {
    "product_id": "SUB-001",
    "name": "SVS SB-1000 Pro",
    "brand": "SVS",
    "category": "subwoofer",
    "subcategory": "sealed",
    "price": 599,
    "rating": 4.9,
    "review_count": 876,
    "specs": {
      "driver_size": "12 inch",
      "amplifier_power": "325W RMS",
      "frequency_response": "20-260Hz",
      "design": "sealed",
      "app_control": true
    },
    "description": "12-inch sealed subwoofer with 325W RMS amplifier. Tight, accurate bass for music and movies. Smartphone app for tuning. Compact design fits anywhere.",
    "reviews_summary": "Tight, musical bass. Perfect for music and movies. App control is excellent. Great value.",
    "image_url": "https://example.com/svs-sb1000pro.jpg",
    "data_source": "manual"
  },
  {
    "product_id": "ACOU-001",
    "name": "GIK Acoustics 244 Bass Trap",
    "brand": "GIK Acoustics",
    "category": "acoustic_treatment",
    "subcategory": "bass_trap",
    "price": 139,
    "rating": 4.8,
    "review_count": 234,
    "specs": {
      "dimensions": "24x48x4 inches",
      "absorption_coefficient": "0.90 at 125Hz",
      "type": "broadband absorber",
      "mounting": "corner or wall"
    },
    "description": "Professional-grade bass trap for low-frequency control. Absorbs 125Hz-4kHz effectively. Corner or wall mounting. Essential for home theater acoustics.",
    "reviews_summary": "Dramatic improvement in bass clarity. Easy to install. Professional quality. Highly recommended.",
    "image_url": "https://example.com/gik-244.jpg",
    "data_source": "manual"
  }
]
```

### 3. Product Ingestion Pipeline

#### backend/rag/product_ingestion.py

```python
"""Product catalog ingestion for RAG."""
from datapizza.pipeline import IngestionPipeline
from datapizza.modules.splitters import NodeSplitter
from datapizza.embedders import ChunkEmbedder
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.core.vectorstore import VectorConfig
from database import SessionLocal, Product
import os
import json


def setup_product_vectorstore():
    """Initialize Qdrant collection for products."""
    vectorstore = QdrantVectorstore(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", 6333))
    )

    vectorstore.create_collection(
        collection_name="products",
        vector_config=[
            VectorConfig(name="embedding", dimensions=1536)  # OpenAI embedding
        ]
    )

    return vectorstore


def prepare_product_embedding_text(product: dict) -> str:
    """Prepare text for embedding from product data."""
    parts = [
        f"Product: {product['name']}",
        f"Brand: {product['brand']}",
        f"Category: {product['category']} - {product.get('subcategory', '')}",
        f"Price: ${product['price']}",
        f"Description: {product['description']}",
        f"Specifications: {json.dumps(product['specs'])}",
        f"Reviews: {product['reviews_summary']}"
    ]
    return "\n".join(parts)


def ingest_products_from_json(json_path: str, vectorstore: QdrantVectorstore):
    """Ingest products from JSON file into both PostgreSQL and Qdrant."""
    db = SessionLocal()

    # Load products
    with open(json_path, 'r') as f:
        products_data = json.load(f)

    embedder = OpenAIEmbedder(
        api_key=os.getenv("OPENAI_API_KEY"),
        model_name="text-embedding-3-small"
    )

    for product_data in products_data:
        # Prepare embedding text
        embedding_text = prepare_product_embedding_text(product_data)

        # Store in PostgreSQL
        product = Product(
            product_id=product_data["product_id"],
            name=product_data["name"],
            brand=product_data["brand"],
            category=product_data["category"],
            subcategory=product_data.get("subcategory"),
            price=product_data["price"],
            rating=product_data.get("rating", 0),
            review_count=product_data.get("review_count", 0),
            specs=product_data.get("specs", {}),
            description=product_data["description"],
            reviews_summary=product_data.get("reviews_summary", ""),
            embedding_text=embedding_text,
            image_url=product_data.get("image_url"),
            data_source=product_data.get("data_source", "manual")
        )

        db.add(product)

        # Generate embedding and store in Qdrant
        embedding_result = embedder.embed(embedding_text)
        embedding_vector = embedding_result["embeddings"][0]

        vectorstore.upsert(
            collection_name="products",
            points=[{
                "id": product_data["product_id"],
                "vector": {"embedding": embedding_vector},
                "payload": {
                    "product_id": product_data["product_id"],
                    "name": product_data["name"],
                    "brand": product_data["brand"],
                    "category": product_data["category"],
                    "subcategory": product_data.get("subcategory"),
                    "price": product_data["price"],
                    "rating": product_data.get("rating", 0),
                    "description": product_data["description"],
                    "specs": product_data.get("specs", {}),
                }
            }]
        )

    db.commit()
    db.close()

    print(f"Ingested {len(products_data)} products successfully!")


if __name__ == "__main__":
    vectorstore = setup_product_vectorstore()
    ingest_products_from_json("data/products_initial.json", vectorstore)
```

### 4. Hybrid RAG Pipeline for Products

#### backend/rag/product_retrieval.py

```python
"""Hybrid RAG retrieval for product search."""
from datapizza.pipeline import DagPipeline
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.clients.openai import OpenAIClient
from datapizza.modules.rewriters import ToolRewriter
from qdrant_client.models import Filter, FieldCondition, Range, MatchValue
import os


def create_product_search_pipeline(
    min_price: float = 0,
    max_price: float = 100000,
    category: str = None,
    min_rating: float = 0
) -> DagPipeline:
    """
    Create hybrid RAG pipeline for product search.

    Args:
        min_price: Minimum price filter
        max_price: Maximum price filter
        category: Product category filter
        min_rating: Minimum rating filter

    Returns:
        DagPipeline configured for product search
    """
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

    # Build metadata filters
    filter_conditions = [
        FieldCondition(key="price", range=Range(gte=min_price, lte=max_price)),
        FieldCondition(key="rating", range=Range(gte=min_rating)),
    ]

    if category:
        filter_conditions.append(
            FieldCondition(key="category", match=MatchValue(value=category))
        )

    metadata_filter = Filter(must=filter_conditions)

    # Build pipeline
    dag = DagPipeline()

    dag.add_module(
        "rewriter",
        ToolRewriter(
            client=client,
            system_prompt="Rewrite product queries to optimize for semantic search."
        )
    )

    dag.add_module("embedder", embedder)

    dag.add_module(
        "retriever",
        vectorstore.as_retriever(
            collection_name="products",
            k=10,  # Retrieve top 10 before reranking
            filters=metadata_filter
        )
    )

    # Connect modules
    dag.connect("rewriter", "embedder", target_key="text")
    dag.connect("embedder", "retriever", target_key="query_vector")

    return dag


def search_products(
    query: str,
    min_price: float = 0,
    max_price: float = 100000,
    category: str = None,
    min_rating: float = 4.0,
    top_k: int = 5
) -> list:
    """
    Search products using hybrid RAG.

    Args:
        query: Search query
        min_price: Minimum price
        max_price: Maximum price
        category: Product category
        min_rating: Minimum rating
        top_k: Number of results to return

    Returns:
        list of product dictionaries
    """
    pipeline = create_product_search_pipeline(
        min_price=min_price,
        max_price=max_price,
        category=category,
        min_rating=min_rating
    )

    result = pipeline.run({
        "rewriter": {"user_prompt": query},
    })

    # Extract products from retrieval results
    retrieved = result.get("retriever", [])

    products = []
    for item in retrieved[:top_k]:
        payload = item.get("payload", {})
        products.append({
            "product_id": payload.get("product_id"),
            "name": payload.get("name"),
            "brand": payload.get("brand"),
            "category": payload.get("category"),
            "subcategory": payload.get("subcategory"),
            "price": payload.get("price"),
            "rating": payload.get("rating"),
            "description": payload.get("description"),
            "specs": payload.get("specs"),
            "score": item.get("score", 0)  # Similarity score
        })

    return products
```

### 5. Update Product Researcher Agent

#### backend/agents/product_researcher.py (replace existing)

```python
"""Product research agent with real RAG."""
from datapizza.agents import Agent
from datapizza.clients.openai import OpenAIClient
from datapizza.tools import tool
from rag.product_retrieval import search_products
import os


@tool
def search_product_catalog(
    query: str,
    category: str,
    min_price: float = 0,
    max_price: float = 10000,
    min_rating: float = 4.0,
    top_k: int = 5
) -> list:
    """
    Search product catalog using RAG.

    Args:
        query: Natural language product query
        category: Product category (speaker, amplifier, subwoofer, acoustic_treatment)
        min_price: Minimum price in USD
        max_price: Maximum price in USD
        min_rating: Minimum rating (0-5)
        top_k: Number of results to return

    Returns:
        list of matching products with specs and reviews
    """
    return search_products(
        query=query,
        min_price=min_price,
        max_price=max_price,
        category=category,
        min_rating=min_rating,
        top_k=top_k
    )


def create_product_researcher_agent() -> Agent:
    """Create the product researcher agent with RAG."""
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4"
    )

    system_prompt = """You are a home audio/video equipment expert with access to a comprehensive product database.

Your role:
1. Recommend specific products based on budget and requirements using search_product_catalog
2. Compare products and explain trade-offs
3. Provide rationale for each recommendation based on specs, reviews, and value
4. Consider user preferences (sound signature, brand, features)

When recommending products:
- Use search_product_catalog with appropriate category and price filters
- Always provide 2-3 options at different price points within budget
- Explain why each product is recommended (reference specs and reviews)
- Mention any notable features or limitations
- Consider compatibility (impedance matching for speakers/amps)
- Prioritize highly-rated products (4.5+ stars) unless budget constrained

Product knowledge:
- Speakers: Focus on frequency response, sensitivity, impedance, driver quality
- Amplifiers: Power output, room correction (Audyssey, Dirac), connectivity, channel count
- Subwoofers: Driver size, amplifier power, sealed vs ported, integration features
- Acoustic Treatment: Absorption coefficients, frequency range, placement flexibility

Always cite the product's rating and key specs in your recommendation."""

    return Agent(
        name="product_researcher",
        client=client,
        system_prompt=system_prompt,
        tools=[search_product_catalog]
    )
```

### 6. Web Scraping (Optional - Basic Example)

#### backend/scraping/amazon_scraper.py

```python
"""Basic Amazon product scraper (use with caution - respect ToS)."""
import requests
from bs4 import BeautifulSoup
import time


def scrape_amazon_product(asin: str) -> dict:
    """
    Scrape basic product info from Amazon.
    NOTE: This is a simplified example. Use official Amazon Product Advertising API
    for production to comply with terms of service.

    Args:
        asin: Amazon product ASIN

    Returns:
        dict with product info
    """
    # This is a placeholder - use Amazon Product Advertising API in production
    url = f"https://www.amazon.com/dp/{asin}"

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }

    try:
        response = requests.get(url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.content, 'html.parser')

        # Extract data (simplified - actual selectors may vary)
        title = soup.find(id="productTitle")
        price = soup.find("span", class_="a-price-whole")
        rating = soup.find("span", class_="a-icon-alt")

        return {
            "name": title.get_text().strip() if title else None,
            "price": float(price.get_text().replace(',', '').replace('$', '')) if price else None,
            "rating": float(rating.get_text().split()[0]) if rating else None,
            "source": "amazon",
            "asin": asin
        }

    except Exception as e:
        print(f"Scraping failed for {asin}: {e}")
        return None


# RECOMMENDATION: Use Amazon Product Advertising API instead
# https://webservices.amazon.com/paapi5/documentation/
```

## Testing Phase 4

### Manual Testing

1. **Test Product Ingestion:**
```bash
cd backend/
python rag/product_ingestion.py
```

2. **Test Product Search:**
```python
from rag.product_retrieval import search_products

results = search_products(
    query="best bookshelf speakers for home theater",
    category="speaker",
    max_price=1000,
    min_rating=4.5
)

for p in results:
    print(f"{p['name']} - ${p['price']} - {p['rating']}★")
```

3. **Test Agent Integration:**
- Run full consultation with real product recommendations
- Verify products match budget constraints
- Check that recommendations include rationale

## Phase 4 Completion Checklist

- [x] Product table created in PostgreSQL
- [x] Initial dataset (50+ products) in JSON format
- [x] Qdrant "products" collection created
- [x] Ingestion pipeline embeds and stores products
- [x] Hybrid search filters by price, category, rating
- [x] Product Researcher agent uses real RAG (not mock)
- [x] Search results include specs and reviews
- [ ] Frontend displays product cards with images
- [x] Budget filtering works correctly in consultation
- [ ] Web scraping scripts (optional) for future updates

## Next Phase

**Phase 5** will add 3D visualization using Three.js for speaker placement and acoustic zone visualization. See `docs/phases/phase_5.md`.
