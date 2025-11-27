"""FastAPI main application."""
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from api.consultation import consultation_websocket
from api.planimetry import router as planimetry_router
from api.room import router as room_router
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Create app
app = FastAPI(
    title="Home Theater AI Consultant API",
    description="Multi-agent system for home theater recommendations",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "online",
        "service": "Home Theater AI Consultant",
        "version": "1.0.0"
    }


@app.get("/health")
async def health():
    """Health check with dependencies."""
    # TODO: Check Qdrant, PostgreSQL, Redis connectivity
    return {"status": "healthy"}


@app.websocket("/ws/consultation")
async def websocket_consultation(websocket: WebSocket):
    """WebSocket endpoint for home theater consultation."""
    await consultation_websocket(websocket)


# Include planimetry router
app.include_router(planimetry_router)

# Include room router
app.include_router(room_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
