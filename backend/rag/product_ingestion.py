"""Product catalog ingestion for RAG."""
import os
import json
import sys
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.core.vectorstore import VectorConfig
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.type import Chunk, DenseEmbedding
from database import SessionLocal, Product


def setup_product_vectorstore() -> QdrantVectorstore:
    """Initialize Qdrant collection for products."""
    vectorstore = QdrantVectorstore(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", 6333))
    )

    # Create collection with vector config
    try:
        vectorstore.create_collection(
            collection_name="products",
            vector_config=[
                VectorConfig(name="embeddings", dimensions=1536)  # OpenAI text-embedding-3-small
            ]
        )
        print("Created 'products' collection in Qdrant")
    except Exception as e:
        # Collection might already exist
        print(f"Collection setup: {e}")

    return vectorstore


def prepare_product_embedding_text(product: dict) -> str:
    """
    Prepare text for embedding from product data.

    Combines all relevant product information into a single text
    that will be embedded for semantic search.
    """
    specs_text = ""
    if product.get("specs"):
        specs_items = []
        for key, value in product["specs"].items():
            # Handle boolean values
            if isinstance(value, bool):
                specs_items.append(f"{key}: {'Yes' if value else 'No'}")
            else:
                specs_items.append(f"{key}: {value}")
        specs_text = ", ".join(specs_items)

    parts = [
        f"Product: {product['name']}",
        f"Brand: {product['brand']}",
        f"Category: {product['category']}",
        f"Subcategory: {product.get('subcategory', 'N/A')}",
        f"Price: ${product['price']} USD",
        f"Rating: {product.get('rating', 'N/A')} out of 5 stars ({product.get('review_count', 0)} reviews)",
        f"Description: {product['description']}",
        f"Specifications: {specs_text}",
        f"Reviews Summary: {product.get('reviews_summary', 'N/A')}"
    ]
    return "\n".join(parts)


def ingest_products_from_json(json_path: str, vectorstore: QdrantVectorstore) -> int:
    """
    Ingest products from JSON file into both PostgreSQL and Qdrant.

    Args:
        json_path: Path to the JSON file with product data
        vectorstore: Qdrant vectorstore instance

    Returns:
        Number of products ingested
    """
    db = SessionLocal()

    # Load products from JSON
    with open(json_path, 'r') as f:
        products_data = json.load(f)

    print(f"Loading {len(products_data)} products from {json_path}")

    # Initialize embedder
    embedder = OpenAIEmbedder(
        api_key=os.getenv("OPENAI_API_KEY"),
        model_name="text-embedding-3-small"
    )

    ingested_count = 0

    for product_data in products_data:
        try:
            # Prepare embedding text
            embedding_text = prepare_product_embedding_text(product_data)

            # Check if product already exists in PostgreSQL
            existing = db.query(Product).filter(
                Product.product_id == product_data["product_id"]
            ).first()

            if existing:
                print(f"  Skipping existing product: {product_data['product_id']}")
                continue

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
                manufacturer_url=product_data.get("manufacturer_url"),
                data_source=product_data.get("data_source", "manual")
            )
            db.add(product)

            # Generate embedding
            embedding_vector = embedder.embed(embedding_text)

            # Handle case where embed returns list of lists
            if isinstance(embedding_vector[0], list):
                embedding_vector = embedding_vector[0]

            # Create chunk with embedding for Qdrant
            chunk = Chunk(
                id=product_data["product_id"],
                text=embedding_text,
                embeddings=[
                    DenseEmbedding(name="embeddings", vector=embedding_vector)
                ],
                metadata={
                    "product_id": product_data["product_id"],
                    "name": product_data["name"],
                    "brand": product_data["brand"],
                    "category": product_data["category"],
                    "subcategory": product_data.get("subcategory", ""),
                    "price": product_data["price"],
                    "rating": product_data.get("rating", 0),
                    "review_count": product_data.get("review_count", 0),
                    "description": product_data["description"],
                    "specs": json.dumps(product_data.get("specs", {})),
                    "reviews_summary": product_data.get("reviews_summary", ""),
                    "image_url": product_data.get("image_url", ""),
                }
            )

            # Store in Qdrant
            vectorstore.add(chunk, collection_name="products")

            ingested_count += 1
            print(f"  Ingested: {product_data['name']} (${product_data['price']})")

        except Exception as e:
            print(f"  Error ingesting {product_data.get('product_id', 'unknown')}: {e}")
            continue

    # Commit PostgreSQL changes
    db.commit()
    db.close()

    print(f"\nIngestion complete! {ingested_count} products added.")
    return ingested_count


def clear_products_collection(vectorstore: QdrantVectorstore):
    """Clear all products from Qdrant collection."""
    try:
        vectorstore.delete_collection(collection_name="products")
        print("Deleted 'products' collection")
    except Exception as e:
        print(f"Error deleting collection: {e}")


def get_product_count(vectorstore: QdrantVectorstore) -> int:
    """Get count of products in Qdrant."""
    try:
        collections = vectorstore.get_collections()
        # This is a simplified check - actual implementation may vary
        return len(collections)
    except Exception as e:
        print(f"Error getting count: {e}")
        return 0


if __name__ == "__main__":
    import argparse
    from dotenv import load_dotenv

    # Load environment variables
    load_dotenv()

    parser = argparse.ArgumentParser(description="Product ingestion for RAG")
    parser.add_argument("--json", default="data/products_initial.json",
                        help="Path to products JSON file")
    parser.add_argument("--clear", action="store_true",
                        help="Clear existing collection before ingestion")
    args = parser.parse_args()

    # Setup vectorstore
    vectorstore = setup_product_vectorstore()

    if args.clear:
        clear_products_collection(vectorstore)
        vectorstore = setup_product_vectorstore()

    # Ingest products
    json_path = Path(__file__).parent.parent / args.json
    ingest_products_from_json(str(json_path), vectorstore)
