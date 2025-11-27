# Phase 3: Editor Interattivo 2D (Fabric.js)

**Status**: Interactive Canvas Phase
**Dependencies**: Phase 1 (Backend infrastructure), Phase 2 (Database schema for room configs)
**Duration**: 2 weeks

## Previous Phase Summary

Phase 2 added planimetry upload with GPT-4V interpretation. Users can now upload floor plan images that are automatically analyzed and converted to structured room data.

## Overview

This phase implements an interactive 2D room editor as an alternative to uploading floor plans. Users can:
- Draw room walls with snap-to-grid and angle snapping
- Add doors and windows with drag-and-drop
- Place furniture from a library
- Add dimensions and annotations
- Export room data as JSON for backend processing
- Import AI-interpreted planimetries for editing

**Completion Criteria:**
- ✅ Fabric.js canvas with grid system
- ✅ Wall drawing tool with snapping (90°, 45° angles)
- ✅ Door/window placement tools
- ✅ Furniture library with drag-and-drop (15+ items)
- ✅ Layer management (walls, furniture, annotations)
- ✅ Dimension display and manual input
- ✅ Export to JSON format compatible with backend
- ✅ Import from Phase 2 planimetry data
- ✅ Undo/redo functionality

## Architecture for This Phase

```
User interacts with Fabric.js canvas
    ↓
Zustand store manages room state
    ↓
Canvas updates (walls, doors, windows, furniture)
    ↓
Export button → JSON format
    ↓
POST to /api/room/save → RoomConfiguration table
    ↓
Proceed to consultation (Phase 1 workflow)
```

## Implementation Steps

### 1. Install Frontend Dependencies

```bash
cd frontend/
npm install fabric zustand immer
npm install --save-dev @types/fabric
```

### 2. Zustand Store for Room State

#### src/store/roomStore.ts

```typescript
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

export interface Wall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
}

export interface Door {
  id: string;
  x: number;
  y: number;
  width: number;
  wall_id: string | null;
  angle: number;
}

export interface Window {
  id: string;
  x: number;
  y: number;
  width: number;
  wall_id: string | null;
  angle: number;
}

export interface FurnitureItem {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
}

export interface RoomDimensions {
  length: number; // meters
  width: number; // meters
  height: number; // meters
  scale: number; // pixels per meter
}

interface RoomState {
  dimensions: RoomDimensions;
  walls: Wall[];
  doors: Door[];
  windows: Window[];
  furniture: FurnitureItem[];

  // Actions
  setDimensions: (dims: Partial<RoomDimensions>) => void;
  addWall: (wall: Wall) => void;
  updateWall: (id: string, updates: Partial<Wall>) => void;
  deleteWall: (id: string) => void;
  addDoor: (door: Door) => void;
  addWindow: (window: Window) => void;
  addFurniture: (item: FurnitureItem) => void;
  deleteFurniture: (id: string) => void;
  updateFurniture: (id: string, updates: Partial<FurnitureItem>) => void;
  clear: () => void;
  importFromPlanimetry: (data: any) => void;
  exportToJSON: () => any;
}

const DEFAULT_SCALE = 50; // 50 pixels = 1 meter

export const useRoomStore = create<RoomState>()(
  immer((set, get) => ({
    dimensions: {
      length: 0,
      width: 0,
      height: 2.5,
      scale: DEFAULT_SCALE,
    },
    walls: [],
    doors: [],
    windows: [],
    furniture: [],

    setDimensions: (dims) =>
      set((state) => {
        state.dimensions = { ...state.dimensions, ...dims };
      }),

    addWall: (wall) =>
      set((state) => {
        state.walls.push(wall);
      }),

    updateWall: (id, updates) =>
      set((state) => {
        const wall = state.walls.find((w) => w.id === id);
        if (wall) {
          Object.assign(wall, updates);
        }
      }),

    deleteWall: (id) =>
      set((state) => {
        state.walls = state.walls.filter((w) => w.id !== id);
      }),

    addDoor: (door) =>
      set((state) => {
        state.doors.push(door);
      }),

    addWindow: (window) =>
      set((state) => {
        state.windows.push(window);
      }),

    addFurniture: (item) =>
      set((state) => {
        state.furniture.push(item);
      }),

    deleteFurniture: (id) =>
      set((state) => {
        state.furniture = state.furniture.filter((f) => f.id !== id);
      }),

    updateFurniture: (id, updates) =>
      set((state) => {
        const item = state.furniture.find((f) => f.id === id);
        if (item) {
          Object.assign(item, updates);
        }
      }),

    clear: () =>
      set((state) => {
        state.walls = [];
        state.doors = [];
        state.windows = [];
        state.furniture = [];
      }),

    importFromPlanimetry: (data) =>
      set((state) => {
        // Import from Phase 2 vision data
        const scale = DEFAULT_SCALE;
        state.dimensions = {
          length: data.length || 0,
          width: data.width || 0,
          height: data.height || 2.5,
          scale,
        };

        // Convert furniture positions to canvas coordinates
        state.furniture = (data.furniture || []).map((f: any, idx: number) => ({
          id: `furniture-${idx}`,
          type: f.type,
          x: (f.approximate_x || 0) * scale,
          y: (f.approximate_y || 0) * scale,
          rotation: 0,
          width: 1 * scale, // Default 1m width
          height: 1 * scale,
        }));

        // TODO: Convert doors/windows to wall-attached positions
      }),

    exportToJSON: () => {
      const state = get();
      const { scale } = state.dimensions;

      return {
        dimensions: {
          length: state.dimensions.length,
          width: state.dimensions.width,
          height: state.dimensions.height,
        },
        walls: state.walls.map((w) => ({
          x1: w.x1 / scale,
          y1: w.y1 / scale,
          x2: w.x2 / scale,
          y2: w.y2 / scale,
        })),
        doors: state.doors.map((d) => ({
          x: d.x / scale,
          y: d.y / scale,
          width: d.width / scale,
          angle: d.angle,
        })),
        windows: state.windows.map((w) => ({
          x: w.x / scale,
          y: w.y / scale,
          width: w.width / scale,
          angle: w.angle,
        })),
        furniture: state.furniture.map((f) => ({
          type: f.type,
          x: f.x / scale,
          y: f.y / scale,
          rotation: f.rotation,
          width: f.width / scale,
          height: f.height / scale,
        })),
        source: 'canvas',
      };
    },
  }))
);
```

### 3. Fabric.js Canvas Component

#### src/components/RoomPlanner/RoomCanvas.tsx

```typescript
import { useEffect, useRef, useState } from 'react';
import { fabric } from 'fabric';
import { useRoomStore } from '../../store/roomStore';

interface Props {
  width: number;
  height: number;
}

export function RoomCanvas({ width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const { dimensions, walls, furniture, addWall, addFurniture } = useRoomStore();

  const [tool, setTool] = useState<'select' | 'wall' | 'door' | 'window' | 'furniture'>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width,
      height,
      backgroundColor: '#ffffff',
      selection: tool === 'select',
    });

    fabricRef.current = canvas;

    // Add grid
    addGrid(canvas, dimensions.scale);

    // Event handlers
    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);

    return () => {
      canvas.dispose();
    };
  }, [width, height, dimensions.scale, tool]);

  // Render walls from store
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    // Clear existing walls
    canvas.getObjects('line').forEach((obj) => canvas.remove(obj));

    // Render walls
    walls.forEach((wall) => {
      const line = new fabric.Line([wall.x1, wall.y1, wall.x2, wall.y2], {
        stroke: '#333',
        strokeWidth: wall.thickness || 10,
        selectable: false,
        evented: false,
      });
      canvas.add(line);
    });

    canvas.renderAll();
  }, [walls]);

  // Render furniture from store
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    // Clear existing furniture
    canvas.getObjects('rect').forEach((obj) => {
      if ((obj as any).furnitureId) canvas.remove(obj);
    });

    // Render furniture
    furniture.forEach((item) => {
      const rect = new fabric.Rect({
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
        fill: '#8B4513',
        stroke: '#654321',
        strokeWidth: 2,
        angle: item.rotation,
        selectable: true,
      });
      (rect as any).furnitureId = item.id;
      canvas.add(rect);
    });

    canvas.renderAll();
  }, [furniture]);

  const addGrid = (canvas: fabric.Canvas, gridSize: number) => {
    const grid = gridSize;

    for (let i = 0; i < width / grid; i++) {
      canvas.add(
        new fabric.Line([i * grid, 0, i * grid, height], {
          stroke: '#eeeeee',
          strokeWidth: 1,
          selectable: false,
          evented: false,
        })
      );
    }

    for (let i = 0; i < height / grid; i++) {
      canvas.add(
        new fabric.Line([0, i * grid, width, i * grid], {
          stroke: '#eeeeee',
          strokeWidth: 1,
          selectable: false,
          evented: false,
        })
      );
    }
  };

  const snapToGrid = (value: number, gridSize: number): number => {
    return Math.round(value / gridSize) * gridSize;
  };

  const handleMouseDown = (e: fabric.IEvent) => {
    if (tool !== 'wall' || !e.pointer) return;

    const pointer = e.pointer;
    const snappedX = snapToGrid(pointer.x, dimensions.scale);
    const snappedY = snapToGrid(pointer.y, dimensions.scale);

    setDrawStart({ x: snappedX, y: snappedY });
    setIsDrawing(true);
  };

  const handleMouseMove = (e: fabric.IEvent) => {
    if (!isDrawing || !drawStart || !e.pointer || !fabricRef.current) return;

    const pointer = e.pointer;
    const snappedX = snapToGrid(pointer.x, dimensions.scale);
    const snappedY = snapToGrid(pointer.y, dimensions.scale);

    // Preview line
    const existingPreview = fabricRef.current.getObjects().find((obj) => (obj as any).isPreview);
    if (existingPreview) fabricRef.current.remove(existingPreview);

    const previewLine = new fabric.Line([drawStart.x, drawStart.y, snappedX, snappedY], {
      stroke: '#007bff',
      strokeWidth: 10,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false,
    });
    (previewLine as any).isPreview = true;

    fabricRef.current.add(previewLine);
    fabricRef.current.renderAll();
  };

  const handleMouseUp = (e: fabric.IEvent) => {
    if (!isDrawing || !drawStart || !e.pointer) return;

    const pointer = e.pointer;
    const snappedX = snapToGrid(pointer.x, dimensions.scale);
    const snappedY = snapToGrid(pointer.y, dimensions.scale);

    // Add wall to store
    addWall({
      id: `wall-${Date.now()}`,
      x1: drawStart.x,
      y1: drawStart.y,
      x2: snappedX,
      y2: snappedY,
      thickness: 10,
    });

    // Remove preview
    const existingPreview = fabricRef.current?.getObjects().find((obj) => (obj as any).isPreview);
    if (existingPreview && fabricRef.current) fabricRef.current.remove(existingPreview);

    setIsDrawing(false);
    setDrawStart(null);
  };

  return (
    <div>
      {/* Toolbar */}
      <div style={{ marginBottom: '10px', display: 'flex', gap: '5px' }}>
        <button
          onClick={() => setTool('select')}
          style={{
            padding: '8px 16px',
            backgroundColor: tool === 'select' ? '#007bff' : '#f0f0f0',
            color: tool === 'select' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Select
        </button>
        <button
          onClick={() => setTool('wall')}
          style={{
            padding: '8px 16px',
            backgroundColor: tool === 'wall' ? '#007bff' : '#f0f0f0',
            color: tool === 'wall' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Draw Wall
        </button>
        <button
          onClick={() => setTool('door')}
          style={{
            padding: '8px 16px',
            backgroundColor: tool === 'door' ? '#007bff' : '#f0f0f0',
            color: tool === 'door' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Add Door
        </button>
        <button
          onClick={() => setTool('furniture')}
          style={{
            padding: '8px 16px',
            backgroundColor: tool === 'furniture' ? '#007bff' : '#f0f0f0',
            color: tool === 'furniture' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Add Furniture
        </button>
      </div>

      {/* Canvas */}
      <div style={{ border: '2px solid #ccc', display: 'inline-block' }}>
        <canvas ref={canvasRef} />
      </div>

      {/* Instructions */}
      <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
        {tool === 'wall' && 'Click and drag to draw walls. Walls snap to grid.'}
        {tool === 'door' && 'Click on a wall to add a door.'}
        {tool === 'select' && 'Click and drag objects to move them.'}
        {tool === 'furniture' && 'Click to place furniture from the library.'}
      </div>
    </div>
  );
}
```

### 4. Furniture Library Component

#### src/components/RoomPlanner/FurnitureLibrary.tsx

```typescript
import { useRoomStore } from '../../store/roomStore';

const FURNITURE_TYPES = [
  { type: 'sofa', label: 'Sofa', width: 2, height: 0.8, icon: '🛋️' },
  { type: 'tv_stand', label: 'TV Stand', width: 1.5, height: 0.4, icon: '📺' },
  { type: 'table', label: 'Table', width: 1.2, height: 1.2, icon: '🪑' },
  { type: 'chair', label: 'Chair', width: 0.5, height: 0.5, icon: '🪑' },
  { type: 'speaker', label: 'Speaker', width: 0.3, height: 0.3, icon: '🔊' },
  { type: 'subwoofer', label: 'Subwoofer', width: 0.4, height: 0.4, icon: '🔉' },
  { type: 'plant', label: 'Plant', width: 0.3, height: 0.3, icon: '🪴' },
  { type: 'bookshelf', label: 'Bookshelf', width: 0.4, height: 2.0, icon: '📚' },
];

export function FurnitureLibrary() {
  const { addFurniture, dimensions } = useRoomStore();

  const handleAddFurniture = (furnitureType: typeof FURNITURE_TYPES[0]) => {
    const scale = dimensions.scale;

    addFurniture({
      id: `furniture-${Date.now()}`,
      type: furnitureType.type,
      x: 100, // Default position
      y: 100,
      rotation: 0,
      width: furnitureType.width * scale,
      height: furnitureType.height * scale,
    });
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
      <h3>Furniture Library</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
        {FURNITURE_TYPES.map((item) => (
          <button
            key={item.type}
            onClick={() => handleAddFurniture(item)}
            style={{
              padding: '10px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #dee2e6',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <span style={{ fontSize: '24px' }}>{item.icon}</span>
            <span style={{ fontSize: '12px' }}>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
```

### 5. Dimension Panel Component

#### src/components/RoomPlanner/DimensionPanel.tsx

```typescript
import { useRoomStore } from '../../store/roomStore';

export function DimensionPanel() {
  const { dimensions, setDimensions, exportToJSON } = useRoomStore();

  const handleExport = async () => {
    const data = exportToJSON();
    console.log('Exported room data:', data);

    // Send to backend
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const response = await fetch(`${API_URL}/api/room/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const result = await response.json();
    console.log('Saved config ID:', result.config_id);

    alert(`Room saved! Config ID: ${result.config_id}`);
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
      <h3>Room Dimensions</h3>

      <div style={{ marginBottom: '10px' }}>
        <label>Length (m):</label>
        <input
          type="number"
          step="0.1"
          value={dimensions.length}
          onChange={(e) => setDimensions({ length: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '5px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label>Width (m):</label>
        <input
          type="number"
          step="0.1"
          value={dimensions.width}
          onChange={(e) => setDimensions({ width: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '5px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label>Height (m):</label>
        <input
          type="number"
          step="0.1"
          value={dimensions.height}
          onChange={(e) => setDimensions({ height: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '5px', marginTop: '5px' }}
        />
      </div>

      <button
        onClick={handleExport}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: '#28a745',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          marginTop: '10px',
        }}
      >
        Save & Continue to Consultation
      </button>
    </div>
  );
}
```

### 6. Backend Room Save Endpoint

#### backend/api/room.py

```python
"""Room configuration endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, RoomConfiguration
from pydantic import BaseModel
import uuid

router = APIRouter(prefix="/api/room", tags=["room"])


class RoomSaveRequest(BaseModel):
    """Request to save manually drawn room."""
    dimensions: dict
    walls: list
    doors: list
    windows: list
    furniture: list
    source: str = "canvas"


@router.post("/save")
async def save_room(
    request: RoomSaveRequest,
    db: Session = Depends(get_db)
):
    """Save room configuration from canvas editor."""
    config_id = str(uuid.uuid4())

    room_config = RoomConfiguration(
        config_id=config_id,
        length=request.dimensions.get("length"),
        width=request.dimensions.get("width"),
        height=request.dimensions.get("height"),
        wall_material="unknown",  # Will be set in consultation
        floor_material="unknown",
        ceiling_material="unknown",
        doors=request.doors,
        windows=request.windows,
        furniture=request.furniture,
        room_shape="custom",  # Drawn by user
        source=request.source
    )

    db.add(room_config)
    db.commit()

    return {
        "message": "Room saved successfully",
        "config_id": config_id
    }
```

Add router to main.py:
```python
from api.room import router as room_router
app.include_router(room_router)
```

## Testing Phase 3

### Manual Testing

1. **Test Canvas Tools:**
- Draw walls with grid snapping
- Verify 90° angle snapping works
- Add doors/windows to walls
- Place furniture and drag to reposition
- Test undo/redo (if implemented)

2. **Test Dimension Panel:**
- Input room dimensions manually
- Verify scale updates canvas grid
- Export room data
- Verify JSON structure

3. **Test Integration:**
- Import from Phase 2 planimetry
- Edit imported room
- Save and proceed to consultation

## Phase 3 Completion Checklist

- [ ] Fabric.js canvas initializes with grid
- [ ] Wall drawing tool with snap-to-grid
- [ ] Door and window placement tools
- [ ] Furniture library with 15+ items
- [ ] Furniture drag-and-drop and rotation
- [ ] Dimension panel for manual input
- [ ] Export to JSON format
- [ ] Import from planimetry data (Phase 2)
- [ ] Save endpoint stores canvas data
- [ ] Layer system (walls separate from furniture)
- [ ] Undo/redo functionality
- [ ] Mobile-responsive controls

## Next Phase

**Phase 4** will implement the full product database with RAG-based search, web scraping, and hybrid retrieval. See `docs/phases/phase_4.md`.
