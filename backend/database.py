"""Database connection and models."""
from sqlalchemy import create_engine, Column, Integer, Float, String, JSON, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

# Database URL from environment
DATABASE_URL = os.getenv(
    "POSTGRES_URL",
    "postgresql://postgres:postgres@localhost:5432/hometheater"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class PlanimetryUpload(Base):
    """Table for uploaded floor plans and their interpretations."""
    __tablename__ = "planimetry_uploads"

    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(String, unique=True, index=True)  # UUID
    filename = Column(String)
    file_path = Column(String)  # Path to stored image
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    # AI interpretation (JSON)
    ai_interpretation = Column(JSON)  # Raw GPT-4V response
    confidence_score = Column(Float)  # Overall confidence 0-1

    # Extracted structured data (JSON)
    extracted_data = Column(JSON)  # Parsed room data

    # User corrections (JSON)
    user_corrections = Column(JSON, nullable=True)  # Manual overrides
    is_verified = Column(Integer, default=0)  # 0=pending, 1=verified


class Product(Base):
    """Product catalog table."""
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String, unique=True, index=True)  # SKU or unique ID
    name = Column(String, index=True)
    brand = Column(String, index=True)
    category = Column(String, index=True)  # speaker, amplifier, subwoofer, acoustic_treatment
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


class RoomConfiguration(Base):
    """Table for finalized room configurations."""
    __tablename__ = "room_configurations"

    id = Column(Integer, primary_key=True, index=True)
    config_id = Column(String, unique=True, index=True)  # UUID
    planimetry_upload_id = Column(String, nullable=True)  # Link to upload
    created_at = Column(DateTime, default=datetime.utcnow)

    # Room dimensions
    length = Column(Float)
    width = Column(Float)
    height = Column(Float)

    # Materials
    wall_material = Column(String)
    floor_material = Column(String)
    ceiling_material = Column(String)

    # Features (JSON)
    doors = Column(JSON)  # [{"location": "north", "width": 0.9}, ...]
    windows = Column(JSON)
    furniture = Column(JSON)  # [{"type": "sofa", "x": 2.5, "y": 3.0}, ...]

    # Room shape
    room_shape = Column(String)  # rectangular, L-shaped, irregular

    # Source
    source = Column(String)  # "upload" or "manual" or "canvas"


def init_db():
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """Get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
