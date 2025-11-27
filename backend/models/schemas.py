"""Pydantic schemas for API requests/responses."""
from pydantic import BaseModel, Field
from typing import Optional, List


class ConsultationRequest(BaseModel):
    """Request for home theater consultation."""
    room_length: float = Field(..., description="Room length in meters")
    room_width: float = Field(..., description="Room width in meters")
    room_height: float = Field(..., description="Room height in meters")
    budget: float = Field(..., description="Total budget in USD")

    # Optional
    wall_material: str = Field(default="drywall", description="Wall material")
    floor_material: str = Field(default="carpet", description="Floor material")
    ceiling_material: str = Field(default="drywall", description="Ceiling material")
    priority: str = Field(default="balanced", description="Priority: sound_quality, video_quality, balanced")
    screen_size_inches: Optional[int] = Field(default=None, description="Screen size in inches")


class AgentMessage(BaseModel):
    """WebSocket message for agent progress."""
    agent: str = Field(..., description="Agent name")
    step: int = Field(..., description="Step index")
    content: str = Field(..., description="Message content")
    status: str = Field(..., description="Status: in_progress, completed")


class ConsultationResponse(BaseModel):
    """Final consultation response."""
    session_id: str
    recommendation: str
    room_analysis: dict
    budget_allocation: dict
    products: List[dict]
    installation_plan: dict
