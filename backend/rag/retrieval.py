"""RAG retrieval pipeline for acoustic knowledge."""
from datapizza.pipeline import DagPipeline
from datapizza.embedders.openai import OpenAIEmbedder
from datapizza.vectorstores.qdrant import QdrantVectorstore
from datapizza.clients.openai import OpenAIClient
from datapizza.modules.rewriters import ToolRewriter
import os


def create_acoustic_rag_pipeline() -> DagPipeline:
    """Create a RAG pipeline for acoustic knowledge retrieval."""
    # Initialize components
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

    # Build DAG pipeline
    dag = DagPipeline()

    # Add modules
    dag.add_module(
        "rewriter",
        ToolRewriter(
            client=client,
            system_prompt="Rewrite user queries to optimize retrieval of acoustic/audio knowledge."
        )
    )

    dag.add_module("embedder", embedder)

    dag.add_module(
        "retriever",
        vectorstore.as_retriever(
            collection_name="acoustic_knowledge",
            k=5  # Retrieve top 5 chunks
        )
    )

    # Connect modules
    dag.connect("rewriter", "embedder", target_key="text")
    dag.connect("embedder", "retriever", target_key="query_vector")

    return dag


def retrieve_acoustic_knowledge(query: str) -> list:
    """
    Retrieve relevant acoustic knowledge for a query.

    Args:
        query: User query

    Returns:
        list of retrieved chunks
    """
    pipeline = create_acoustic_rag_pipeline()

    result = pipeline.run({
        "rewriter": {"user_prompt": query},
    })

    return result.get("retriever", [])
