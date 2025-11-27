# Phase 2: Upload Planimetrie + Vision AI

**Status**: Vision Integration Phase
**Dependencies**: Phase 1 (Backend FastAPI + Agent infrastructure)
**Duration**: 1 week

## Previous Phase Summary

Phase 1 established the multi-agent foundation with 4 specialized agents (Room Analyzer, Budget Optimizer, Product Researcher, Installation Planner) coordinated by an orchestrator. WebSocket-based real-time consultation is working with manual room input.

## Overview

This phase adds the ability for users to upload floor plan images (planimetrie) which are automatically interpreted by GPT-4V to extract:
- Room dimensions (length, width, height)
- Room shape and architectural features
- Doors and windows positions
- Existing furniture locations
- Surface materials

Users can review and correct AI interpretations before proceeding with consultation.

**Completion Criteria:**
- ✅ Image upload endpoint accepts PNG/JPG/PDF files
- ✅ GPT-4V vision agent extracts structured data from floor plans
- ✅ Frontend displays AI interpretation with confidence scores
- ✅ Users can review and manually correct extracted data
- ✅ Corrected data stored in PostgreSQL for consultation

## Architecture for This Phase

```
User uploads floor plan image
    ↓
FastAPI /api/planimetry/upload
    ↓
Store image (S3/local filesystem)
    ↓
Vision Agent (GPT-4V + DataPizza MediaBlock)
    ↓
Extract structured JSON data
    ↓
Store in PostgreSQL + return to frontend
    ↓
User reviews/corrects interpretation
    ↓
Save corrected data → proceed to consultation (Phase 1 workflow)
```

## Implementation Steps

### 1. Database Schema

#### 1.1 PostgreSQL Setup

Create `backend/database.py`:

```python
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
```

Run database initialization:
```python
# backend/init_db.py
from database import init_db

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully!")
```

### 2. Vision Agent for Floor Plan Interpretation

#### 2.1 Vision Tool (tools/vision_analysis.py)

```python
"""Vision-based floor plan analysis using GPT-4V."""
from datapizza.clients.openai import OpenAIClient
from datapizza.type import Media, MediaBlock, TextBlock
import os
import json


FLOOR_PLAN_ANALYSIS_PROMPT = """Analyze this floor plan image and extract the following information in JSON format:

{
  "dimensions": {
    "length": <length in meters>,
    "width": <width in meters>,
    "height": <height in meters, if shown>,
    "unit": "<unit used: meters, feet>",
    "confidence": <confidence 0-1>
  },
  "room_shape": "<rectangular, L-shaped, square, irregular>",
  "doors": [
    {
      "location": "<north, south, east, west wall>",
      "width": <width in meters>,
      "position_from_corner": <distance in meters>
    }
  ],
  "windows": [
    {
      "location": "<wall>",
      "width": <width in meters>,
      "position_from_corner": <distance in meters>
    }
  ],
  "furniture": [
    {
      "type": "<sofa, table, bed, etc>",
      "location": "<description of position>",
      "approximate_x": <x coordinate in meters>,
      "approximate_y": <y coordinate in meters>
    }
  ],
  "materials": {
    "walls": "<drywall, concrete, wood, brick, unknown>",
    "floor": "<carpet, hardwood, tile, unknown>",
    "ceiling": "<drywall, acoustic_tile, unknown>"
  },
  "architectural_features": [
    "<alcove, column, sloped_ceiling, etc>"
  ],
  "notes": "<any additional observations>",
  "overall_confidence": <0-1 scale indicating interpretation confidence>
}

IMPORTANT:
- If dimensions are shown with labels/measurements, extract them accurately
- If no measurements shown, estimate based on typical room proportions
- Use meters as the default unit (convert if feet are shown)
- For furniture, estimate positions relative to walls
- Set confidence low (0.3-0.5) if image quality is poor or ambiguous
- If height is not shown, omit it from dimensions
- Provide clear notes about assumptions made

Return ONLY the JSON object, no additional text.
"""


async def analyze_floor_plan(image_path: str) -> dict:
    """
    Analyze a floor plan image using GPT-4V.

    Args:
        image_path: Path to the floor plan image

    Returns:
        dict with extracted floor plan data
    """
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4o"  # GPT-4 with vision
    )

    # Create media object
    media = Media(
        media_type="image",
        source_type="path",
        source=image_path,
        extension=image_path.split('.')[-1]
    )

    # Analyze with vision model
    response = await client.a_invoke(
        input=[
            TextBlock(content=FLOOR_PLAN_ANALYSIS_PROMPT),
            MediaBlock(media=media)
        ]
    )

    # Parse JSON response
    try:
        # Extract JSON from response (may have markdown code blocks)
        response_text = response.text.strip()

        # Remove markdown code blocks if present
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()

        analysis = json.loads(response_text)
        return analysis
    except json.JSONDecodeError as e:
        print(f"Failed to parse JSON: {e}")
        print(f"Raw response: {response.text}")
        return {
            "error": "Failed to parse vision model response",
            "raw_response": response.text,
            "overall_confidence": 0.0
        }


def parse_vision_to_room_config(vision_data: dict) -> dict:
    """
    Convert vision analysis to RoomConfiguration format.

    Args:
        vision_data: Output from analyze_floor_plan

    Returns:
        dict compatible with RoomConfiguration table
    """
    # Handle errors
    if "error" in vision_data:
        return None

    dimensions = vision_data.get("dimensions", {})
    materials = vision_data.get("materials", {})

    return {
        "length": dimensions.get("length"),
        "width": dimensions.get("width"),
        "height": dimensions.get("height"),
        "wall_material": materials.get("walls", "unknown"),
        "floor_material": materials.get("floor", "unknown"),
        "ceiling_material": materials.get("ceiling", "unknown"),
        "doors": vision_data.get("doors", []),
        "windows": vision_data.get("windows", []),
        "furniture": vision_data.get("furniture", []),
        "room_shape": vision_data.get("room_shape", "rectangular"),
        "source": "upload"
    }
```

### 3. FastAPI Upload Endpoint

#### 3.1 File Storage (api/storage.py)

```python
"""File storage utilities."""
import os
import uuid
from pathlib import Path
from fastapi import UploadFile


UPLOAD_DIR = Path("uploads/planimetries")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


async def save_uploaded_file(file: UploadFile) -> tuple[str, str]:
    """
    Save uploaded file to disk.

    Args:
        file: FastAPI UploadFile

    Returns:
        tuple of (upload_id, file_path)
    """
    # Generate unique ID
    upload_id = str(uuid.uuid4())

    # Get file extension
    ext = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'

    # Create file path
    filename = f"{upload_id}.{ext}"
    file_path = UPLOAD_DIR / filename

    # Save file
    contents = await file.read()
    with open(file_path, 'wb') as f:
        f.write(contents)

    return upload_id, str(file_path)
```

#### 3.2 Planimetry Endpoints (api/planimetry.py)

```python
"""Planimetry upload and interpretation endpoints."""
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, PlanimetryUpload, RoomConfiguration
from api.storage import save_uploaded_file
from tools.vision_analysis import analyze_floor_plan, parse_vision_to_room_config
from pydantic import BaseModel
import uuid

router = APIRouter(prefix="/api/planimetry", tags=["planimetry"])


class InterpretationResponse(BaseModel):
    """Response for planimetry interpretation."""
    upload_id: str
    filename: str
    ai_interpretation: dict
    confidence_score: float
    extracted_data: dict


class CorrectionRequest(BaseModel):
    """Request to save user corrections."""
    upload_id: str
    corrections: dict  # User's manual corrections


@router.post("/upload", response_model=InterpretationResponse)
async def upload_planimetry(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload and interpret a floor plan image.

    Args:
        file: Uploaded image file (PNG, JPG, PDF)
        db: Database session

    Returns:
        InterpretationResponse with AI analysis
    """
    # Validate file type
    allowed_extensions = {'png', 'jpg', 'jpeg', 'pdf'}
    ext = file.filename.split('.')[-1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"File type .{ext} not allowed. Use PNG, JPG, or PDF."
        )

    # Save file
    upload_id, file_path = await save_uploaded_file(file)

    # Analyze with vision model
    try:
        vision_analysis = await analyze_floor_plan(file_path)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Vision analysis failed: {str(e)}"
        )

    # Parse to room config format
    extracted_data = parse_vision_to_room_config(vision_analysis)

    # Store in database
    upload_record = PlanimetryUpload(
        upload_id=upload_id,
        filename=file.filename,
        file_path=file_path,
        ai_interpretation=vision_analysis,
        confidence_score=vision_analysis.get("overall_confidence", 0.0),
        extracted_data=extracted_data
    )

    db.add(upload_record)
    db.commit()
    db.refresh(upload_record)

    return InterpretationResponse(
        upload_id=upload_id,
        filename=file.filename,
        ai_interpretation=vision_analysis,
        confidence_score=vision_analysis.get("overall_confidence", 0.0),
        extracted_data=extracted_data or {}
    )


@router.post("/corrections")
async def save_corrections(
    request: CorrectionRequest,
    db: Session = Depends(get_db)
):
    """
    Save user corrections to AI interpretation.

    Args:
        request: Correction request with upload_id and corrections
        db: Database session

    Returns:
        Success message
    """
    # Find upload record
    upload = db.query(PlanimetryUpload).filter(
        PlanimetryUpload.upload_id == request.upload_id
    ).first()

    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found")

    # Update with corrections
    upload.user_corrections = request.corrections
    upload.is_verified = 1

    # Merge corrections into extracted data
    merged_data = {**upload.extracted_data, **request.corrections}

    # Create RoomConfiguration
    config_id = str(uuid.uuid4())
    room_config = RoomConfiguration(
        config_id=config_id,
        planimetry_upload_id=request.upload_id,
        **merged_data
    )

    db.add(room_config)
    db.commit()

    return {
        "message": "Corrections saved successfully",
        "config_id": config_id,
        "verified": True
    }


@router.get("/{upload_id}")
async def get_interpretation(
    upload_id: str,
    db: Session = Depends(get_db)
):
    """Get interpretation for an uploaded planimetry."""
    upload = db.query(PlanimetryUpload).filter(
        PlanimetryUpload.upload_id == upload_id
    ).first()

    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found")

    return {
        "upload_id": upload.upload_id,
        "filename": upload.filename,
        "ai_interpretation": upload.ai_interpretation,
        "confidence_score": upload.confidence_score,
        "extracted_data": upload.extracted_data,
        "user_corrections": upload.user_corrections,
        "is_verified": upload.is_verified
    }
```

#### 3.3 Update main.py

```python
# Add to main.py
from api.planimetry import router as planimetry_router

app.include_router(planimetry_router)
```

### 4. Frontend Components

#### 4.1 Image Upload Component (src/components/PlanimetryUpload.tsx)

```typescript
import { useState } from 'react';

interface UploadResponse {
  upload_id: string;
  filename: string;
  ai_interpretation: any;
  confidence_score: number;
  extracted_data: any;
}

interface Props {
  onInterpretationComplete: (data: any) => void;
}

export function PlanimetryUpload({ onInterpretationComplete }: Props) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload PNG, JPG, or PDF.');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10MB.');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      // Upload file
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_URL}/api/planimetry/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data: UploadResponse = await response.json();

      // Pass to parent
      onInterpretationComplete(data);
    } catch (err) {
      setError(`Upload failed: ${err}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginBottom: '20px' }}>
      <h3>Upload Floor Plan</h3>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragActive ? '#007bff' : '#ccc'}`,
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          backgroundColor: dragActive ? '#f0f8ff' : '#fafafa',
          cursor: 'pointer',
          transition: 'all 0.3s',
        }}
      >
        {uploading ? (
          <div>
            <p>Analyzing floor plan with AI...</p>
            <div style={{ marginTop: '10px' }}>⏳</div>
          </div>
        ) : (
          <>
            <p style={{ marginBottom: '10px' }}>
              Drag and drop your floor plan here, or click to browse
            </p>
            <input
              type="file"
              id="file-upload"
              accept=".png,.jpg,.jpeg,.pdf"
              onChange={handleChange}
              style={{ display: 'none' }}
            />
            <label
              htmlFor="file-upload"
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                borderRadius: '4px',
                cursor: 'pointer',
                display: 'inline-block',
              }}
            >
              Choose File
            </label>
            <p style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
              Supports: PNG, JPG, PDF (max 10MB)
            </p>
          </>
        )}
      </div>

      {error && (
        <div
          style={{
            marginTop: '10px',
            padding: '10px',
            backgroundColor: '#ffe6e6',
            border: '1px solid #ff4444',
            borderRadius: '4px',
            color: '#cc0000',
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
```

#### 4.2 Interpretation Review Component (src/components/InterpretationReview.tsx)

```typescript
import { useState } from 'react';

interface Props {
  interpretation: any;
  onConfirm: (correctedData: any) => void;
  onCancel: () => void;
}

export function InterpretationReview({ interpretation, onConfirm, onCancel }: Props) {
  const { ai_interpretation, confidence_score, extracted_data, upload_id } = interpretation;

  const [edits, setEdits] = useState({
    length: extracted_data?.length || 0,
    width: extracted_data?.width || 0,
    height: extracted_data?.height || 2.5,
    wall_material: extracted_data?.wall_material || 'unknown',
    floor_material: extracted_data?.floor_material || 'unknown',
    ceiling_material: extracted_data?.ceiling_material || 'unknown',
  });

  const handleConfirm = async () => {
    // Send corrections to backend
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

    await fetch(`${API_URL}/api/planimetry/corrections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        upload_id: upload_id,
        corrections: edits,
      }),
    });

    onConfirm(edits);
  };

  const confidenceColor = confidence_score >= 0.7 ? '#28a745' : confidence_score >= 0.4 ? '#ffc107' : '#dc3545';

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
      <h3>AI Interpretation Review</h3>

      {/* Confidence Score */}
      <div style={{ marginBottom: '20px' }}>
        <strong>Confidence Score:</strong>
        <div
          style={{
            marginTop: '5px',
            padding: '10px',
            backgroundColor: confidenceColor,
            color: 'white',
            borderRadius: '4px',
            textAlign: 'center',
            fontWeight: 'bold',
          }}
        >
          {(confidence_score * 100).toFixed(0)}%
        </div>
        {confidence_score < 0.4 && (
          <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '5px' }}>
            Low confidence. Please review and correct the extracted data carefully.
          </p>
        )}
      </div>

      {/* Editable Fields */}
      <div style={{ marginBottom: '15px' }}>
        <label>Room Length (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.length}
          onChange={(e) => setEdits({ ...edits, length: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Room Width (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.width}
          onChange={(e) => setEdits({ ...edits, width: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Room Height (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.height}
          onChange={(e) => setEdits({ ...edits, height: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      {/* Material Selects */}
      <div style={{ marginBottom: '15px' }}>
        <label>Wall Material:</label>
        <select
          value={edits.wall_material}
          onChange={(e) => setEdits({ ...edits, wall_material: e.target.value })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        >
          <option value="drywall">Drywall</option>
          <option value="concrete">Concrete</option>
          <option value="wood">Wood</option>
          <option value="brick">Brick</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Floor Material:</label>
        <select
          value={edits.floor_material}
          onChange={(e) => setEdits({ ...edits, floor_material: e.target.value })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        >
          <option value="carpet">Carpet</option>
          <option value="hardwood">Hardwood</option>
          <option value="tile">Tile</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      {/* AI Notes */}
      {ai_interpretation?.notes && (
        <div
          style={{
            marginTop: '20px',
            padding: '10px',
            backgroundColor: '#f0f0f0',
            borderRadius: '4px',
          }}
        >
          <strong>AI Notes:</strong>
          <p style={{ marginTop: '5px', fontSize: '14px' }}>{ai_interpretation.notes}</p>
        </div>
      )}

      {/* Actions */}
      <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
        <button
          onClick={handleConfirm}
          style={{
            flex: 1,
            padding: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Confirm & Continue
        </button>
        <button
          onClick={onCancel}
          style={{
            flex: 1,
            padding: '10px',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
```

#### 4.3 Update App.tsx

```typescript
// Add to src/App.tsx
import { PlanimetryUpload } from './components/PlanimetryUpload';
import { InterpretationReview } from './components/InterpretationReview';

// Add state for upload flow
const [uploadMode, setUploadMode] = useState<'form' | 'upload'>('form');
const [interpretation, setInterpretation] = useState<any>(null);

// Add toggle and upload handling
```

## Testing Phase 2

### Manual Testing

1. **Test Image Upload:**
```bash
# Prepare test floor plan images in various formats
# - Clean architectural drawing (high confidence expected)
# - Hand-drawn sketch (low confidence expected)
# - PDF floor plan
```

2. **Test Vision Interpretation:**
- Upload each image type
- Verify GPT-4V extracts dimensions correctly
- Check confidence scores align with image quality
- Verify JSON structure is valid

3. **Test Corrections:**
- Review AI interpretation
- Modify dimensions
- Change materials
- Confirm corrections save to database

4. **Test Integration with Phase 1:**
- Complete upload → review → confirm flow
- Verify corrected data populates consultation form
- Run full consultation with uploaded room data

### Unit Testing

Create `backend/tests/test_vision.py`:

```python
import pytest
from tools.vision_analysis import parse_vision_to_room_config

def test_parse_vision_to_room_config():
    vision_data = {
        "dimensions": {"length": 6.0, "width": 4.0, "height": 2.5},
        "materials": {"walls": "drywall", "floor": "carpet", "ceiling": "drywall"},
        "room_shape": "rectangular",
        "doors": [{"location": "north", "width": 0.9}],
        "windows": [],
        "furniture": [],
        "overall_confidence": 0.85
    }

    result = parse_vision_to_room_config(vision_data)

    assert result["length"] == 6.0
    assert result["wall_material"] == "drywall"
    assert len(result["doors"]) == 1
    assert result["source"] == "upload"
```

## Phase 2 Completion Checklist

- [ ] PostgreSQL schema created (PlanimetryUpload, RoomConfiguration tables)
- [ ] Upload endpoint accepts PNG/JPG/PDF files
- [ ] Files stored in `uploads/planimetries/` directory
- [ ] GPT-4V vision agent extracts room data from images
- [ ] Structured JSON output validated and stored
- [ ] Frontend upload component with drag-and-drop
- [ ] Interpretation review UI displays AI results
- [ ] Confidence score shown with visual indicator
- [ ] User can edit extracted dimensions and materials
- [ ] Corrections saved to database
- [ ] Corrected data integrates with Phase 1 consultation flow
- [ ] Error handling for invalid files and API failures

## Next Phase

**Phase 3** will implement the interactive 2D room editor using Fabric.js, allowing users to draw rooms from scratch as an alternative to uploading floor plans. See `docs/phases/phase_3.md` for details.
