# Phase 2 Setup Instructions

## Overview
Phase 2 implementation has been completed. The following features are now available:
- Image upload endpoint for floor plans (PNG/JPG/PDF)
- GPT-4V vision agent for automatic floor plan interpretation
- PostgreSQL database for storing interpretations and room configurations
- Frontend components for upload and AI review
- User correction workflow with confidence scoring

## Installation Steps

### 1. Backend Setup

```bash
cd backend

# Activate virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY and POSTGRES_URL
```

### 2. Database Initialization

Make sure PostgreSQL is running (via docker-compose or locally):

```bash
# Start PostgreSQL with docker-compose
docker-compose up -d postgres

# Initialize database tables
python init_db.py
```

This will create two tables:
- `planimetry_uploads` - Stores uploaded images and AI interpretations
- `room_configurations` - Stores finalized room configurations

### 3. Start Backend Server

```bash
# From backend directory
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at http://localhost:8000

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
# Create .env file with:
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws/consultation

# Start development server
npm run dev
```

The frontend will be available at http://localhost:5173

## Testing the Upload Flow

1. **Navigate to the app** - Open http://localhost:5173
2. **Click "Upload Floor Plan"** tab
3. **Drag and drop or select a floor plan image** (PNG, JPG, or PDF)
4. **Wait for AI analysis** - GPT-4V will process the image
5. **Review AI interpretation**:
   - Check confidence score (green = high, yellow = medium, red = low)
   - Review extracted dimensions and materials
   - Read AI notes for assumptions made
6. **Correct any errors** - Manually adjust dimensions or materials
7. **Confirm & Continue** - Data populates the consultation form
8. **Run consultation** - Click "Get Recommendation" to start the multi-agent consultation

## API Endpoints

### POST /api/planimetry/upload
Upload and interpret a floor plan image

**Request:**
- Multipart form data with `file` field
- Accepts: PNG, JPG, PDF (max 10MB)

**Response:**
```json
{
  "upload_id": "uuid",
  "filename": "floor_plan.jpg",
  "ai_interpretation": { ... },
  "confidence_score": 0.85,
  "extracted_data": {
    "length": 6.0,
    "width": 4.0,
    "height": 2.5,
    "wall_material": "drywall",
    "floor_material": "carpet",
    ...
  }
}
```

### POST /api/planimetry/corrections
Save user corrections

**Request:**
```json
{
  "upload_id": "uuid",
  "corrections": {
    "length": 6.5,
    "width": 4.2,
    ...
  }
}
```

### GET /api/planimetry/{upload_id}
Retrieve interpretation by ID

## File Structure

### Backend
- `backend/database.py` - SQLAlchemy models and database setup
- `backend/init_db.py` - Database initialization script
- `backend/tools/vision_analysis.py` - GPT-4V floor plan analysis
- `backend/api/storage.py` - File upload handling
- `backend/api/planimetry.py` - Upload and correction endpoints
- `backend/uploads/planimetries/` - Directory for uploaded images

### Frontend
- `frontend/src/components/PlanimetryUpload.tsx` - Upload UI with drag-and-drop
- `frontend/src/components/InterpretationReview.tsx` - AI review and correction UI
- `frontend/src/App.tsx` - Updated with upload workflow integration

## Next Steps

Once Phase 2 is tested and working:

1. **Phase 3**: Implement interactive 2D room editor with Fabric.js
2. **Phase 4**: Add product database and RAG system
3. **Phase 5**: Build 3D visualization with Three.js

## Troubleshooting

### Database Connection Error
- Ensure PostgreSQL is running
- Check `POSTGRES_URL` in .env file
- Verify database credentials

### OpenAI API Error
- Check `OPENAI_API_KEY` in .env file
- Ensure you have GPT-4V access
- Check API usage limits

### File Upload Error
- Ensure `uploads/planimetries/` directory exists
- Check file size (max 10MB)
- Verify file type (PNG, JPG, PDF only)

### Frontend CORS Error
- Ensure backend is running on port 8000
- Check CORS middleware configuration in main.py
- Verify `VITE_API_URL` environment variable

## DataPizza AI Framework Usage

This phase demonstrates key DataPizza AI features:

1. **Vision Agents**: Using GPT-4V with MediaBlock for image analysis
2. **Structured Output**: Parsing vision model responses into structured data
3. **Tool Creation**: Building custom vision analysis tools
4. **Client Integration**: Using OpenAIClient for async vision requests

Example usage:
```python
from datapizza.clients.openai import OpenAIClient
from datapizza.type import Media, MediaBlock, TextBlock

client = OpenAIClient(api_key=API_KEY, model="gpt-4o")
media = Media(media_type="image", source_type="path", source="floor_plan.jpg")

response = await client.a_invoke(
    input=[
        TextBlock(content="Analyze this floor plan..."),
        MediaBlock(media=media)
    ]
)
```
