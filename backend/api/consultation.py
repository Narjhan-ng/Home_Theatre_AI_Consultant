"""WebSocket endpoint for real-time consultation."""
from fastapi import WebSocket, WebSocketDisconnect
from agents.orchestrator import create_orchestrator
from models.schemas import ConsultationRequest
import json
import uuid


async def consultation_websocket(websocket: WebSocket):
    """Handle WebSocket consultation requests."""
    await websocket.accept()
    session_id = str(uuid.uuid4())

    try:
        # Receive consultation request
        data = await websocket.receive_text()
        request = ConsultationRequest.parse_raw(data)

        # Create orchestrator
        orchestrator = create_orchestrator()

        # Build query from request
        query = f"""
I need help designing a home theater with the following specifications:

Room Dimensions:
- Length: {request.room_length}m
- Width: {request.room_width}m
- Height: {request.room_height}m

Materials:
- Walls: {request.wall_material}
- Floor: {request.floor_material}
- Ceiling: {request.ceiling_material}

Budget: ${request.budget}
Priority: {request.priority}
{"Screen size: " + str(request.screen_size_inches) + " inches" if request.screen_size_inches else ""}

Please provide a comprehensive recommendation including:
1. Acoustic analysis
2. Budget allocation
3. Specific product recommendations
4. Installation plan
"""

        # Stream agent execution
        step_index = 0
        async for step in orchestrator.a_stream_invoke(query):
            # Send progress update
            await websocket.send_json({
                "session_id": session_id,
                "agent": step.agent_name if hasattr(step, 'agent_name') else "orchestrator",
                "step": step_index,
                "content": step.text if hasattr(step, 'text') else str(step),
                "status": "in_progress"
            })
            step_index += 1

        # Send completion
        await websocket.send_json({
            "session_id": session_id,
            "agent": "orchestrator",
            "step": step_index,
            "content": "Consultation complete!",
            "status": "completed"
        })

    except WebSocketDisconnect:
        print(f"Client disconnected: {session_id}")
    except Exception as e:
        await websocket.send_json({
            "session_id": session_id,
            "error": str(e),
            "status": "error"
        })
