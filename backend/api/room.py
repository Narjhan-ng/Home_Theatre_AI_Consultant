"""Room configuration endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, RoomConfiguration
from pydantic import BaseModel
import uuid
from typing import List, Dict, Any

router = APIRouter(prefix="/api/room", tags=["room"])


class RoomDimensions(BaseModel):
    """Room dimensions model."""
    length: float
    width: float
    height: float


class WallData(BaseModel):
    """Wall data model."""
    x1: float
    y1: float
    x2: float
    y2: float


class DoorData(BaseModel):
    """Door data model."""
    x: float
    y: float
    width: float
    angle: float


class WindowData(BaseModel):
    """Window data model."""
    x: float
    y: float
    width: float
    angle: float


class FurnitureData(BaseModel):
    """Furniture item data model."""
    type: str
    x: float
    y: float
    rotation: float
    width: float
    height: float


class RoomSaveRequest(BaseModel):
    """Request to save manually drawn room."""
    dimensions: RoomDimensions
    walls: List[WallData]
    doors: List[DoorData]
    windows: List[WindowData]
    furniture: List[FurnitureData]
    source: str = "canvas"


@router.post("/save")
async def save_room(
    request: RoomSaveRequest,
    db: Session = Depends(get_db)
):
    """Save room configuration from canvas editor."""
    config_id = str(uuid.uuid4())

    # Convert Pydantic models to dicts
    doors_data = [door.model_dump() for door in request.doors]
    windows_data = [window.model_dump() for window in request.windows]
    furniture_data = [item.model_dump() for item in request.furniture]

    room_config = RoomConfiguration(
        config_id=config_id,
        length=request.dimensions.length,
        width=request.dimensions.width,
        height=request.dimensions.height,
        wall_material="unknown",  # Will be set in consultation
        floor_material="unknown",
        ceiling_material="unknown",
        doors=doors_data,
        windows=windows_data,
        furniture=furniture_data,
        room_shape="custom",  # Drawn by user
        source=request.source
    )

    db.add(room_config)
    db.commit()

    return {
        "message": "Room saved successfully",
        "config_id": config_id
    }


@router.get("/config/{config_id}")
async def get_room_config(
    config_id: str,
    db: Session = Depends(get_db)
):
    """Get room configuration by ID."""
    room_config = db.query(RoomConfiguration).filter(
        RoomConfiguration.config_id == config_id
    ).first()

    if not room_config:
        raise HTTPException(status_code=404, detail="Room configuration not found")

    return {
        "config_id": room_config.config_id,
        "dimensions": {
            "length": room_config.length,
            "width": room_config.width,
            "height": room_config.height,
        },
        "walls": [],  # Walls are not stored separately for now
        "doors": room_config.doors,
        "windows": room_config.windows,
        "furniture": room_config.furniture,
        "materials": {
            "wall": room_config.wall_material,
            "floor": room_config.floor_material,
            "ceiling": room_config.ceiling_material,
        },
        "room_shape": room_config.room_shape,
        "source": room_config.source,
        "created_at": room_config.created_at.isoformat() if room_config.created_at else None,
    }
