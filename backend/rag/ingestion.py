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
