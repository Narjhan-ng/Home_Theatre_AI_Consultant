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
