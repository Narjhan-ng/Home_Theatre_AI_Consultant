import { useEffect, useRef, useState } from 'react';
import { Canvas, Line, Rect, Group, Path, TEvent } from 'fabric';
import { useRoomStore } from '../../store/roomStore';

interface Props {
  width: number;
  height: number;
}

export function RoomCanvas({ width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const { dimensions, walls, doors, windows, furniture, addWall, addDoor, addWindow } = useRoomStore();

  const [tool, setTool] = useState<'select' | 'wall' | 'door' | 'window' | 'furniture'>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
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
    canvas.getObjects('line').forEach((obj) => {
      if ((obj as any).objectType === 'wall') {
        canvas.remove(obj);
      }
    });

    // Render walls
    walls.forEach((wall) => {
      const line = new Line([wall.x1, wall.y1, wall.x2, wall.y2], {
        stroke: '#333',
        strokeWidth: wall.thickness || 10,
        selectable: false,
        evented: false,
      });
      (line as any).objectType = 'wall';
      (line as any).wallId = wall.id;
      canvas.add(line);
    });

    canvas.renderAll();
  }, [walls]);

  // Render doors from store
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    // Clear existing doors
    canvas.getObjects('group').forEach((obj) => {
      if ((obj as any).objectType === 'door') {
        canvas.remove(obj);
      }
    });

    // Render doors
    doors.forEach((door) => {
      const doorWidth = door.width;
      const doorHeight = 10;

      // Door rectangle
      const rect = new Rect({
        width: doorWidth,
        height: doorHeight,
        fill: '#8B4513',
        stroke: '#654321',
        strokeWidth: 2,
      });

      // Door arc (swing)
      const arc = new Path(`M 0 0 Q ${doorWidth} 0 ${doorWidth} ${doorWidth}`, {
        fill: 'transparent',
        stroke: '#8B4513',
        strokeWidth: 1,
        strokeDashArray: [5, 5],
      });

      const group = new Group([rect, arc], {
        left: door.x,
        top: door.y,
        angle: door.angle,
        selectable: true,
      });

      (group as any).objectType = 'door';
      (group as any).doorId = door.id;
      canvas.add(group);
    });

    canvas.renderAll();
  }, [doors]);

  // Render windows from store
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    // Clear existing windows
    canvas.getObjects('rect').forEach((obj) => {
      if ((obj as any).objectType === 'window') {
        canvas.remove(obj);
      }
    });

    // Render windows
    windows.forEach((window) => {
      const rect = new Rect({
        left: window.x,
        top: window.y,
        width: window.width,
        height: 8,
        fill: '#87CEEB',
        stroke: '#4682B4',
        strokeWidth: 2,
        angle: window.angle,
        selectable: true,
      });

      (rect as any).objectType = 'window';
      (rect as any).windowId = window.id;
      canvas.add(rect);
    });

    canvas.renderAll();
  }, [windows]);

  // Render furniture from store
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    // Clear existing furniture
    canvas.getObjects('rect').forEach((obj) => {
      if ((obj as any).objectType === 'furniture') {
        canvas.remove(obj);
      }
    });

    // Render furniture
    furniture.forEach((item) => {
      const rect = new Rect({
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
        fill: '#D2691E',
        stroke: '#8B4513',
        strokeWidth: 2,
        angle: item.rotation,
        selectable: true,
      });
      (rect as any).objectType = 'furniture';
      (rect as any).furnitureId = item.id;
      canvas.add(rect);
    });

    canvas.renderAll();
  }, [furniture]);

  const addGrid = (canvas: Canvas, gridSize: number) => {
    const grid = gridSize;

    for (let i = 0; i < width / grid; i++) {
      canvas.add(
        new Line([i * grid, 0, i * grid, height], {
          stroke: '#eeeeee',
          strokeWidth: 1,
          selectable: false,
          evented: false,
        })
      );
    }

    for (let i = 0; i < height / grid; i++) {
      canvas.add(
        new Line([0, i * grid, width, i * grid], {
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

  const handleMouseDown = (e: TEvent) => {
    const evt = e.e as PointerEvent;
    if (!fabricRef.current) return;

    const pointer = fabricRef.current.getPointer(evt);
    const snappedX = snapToGrid(pointer.x, dimensions.scale);
    const snappedY = snapToGrid(pointer.y, dimensions.scale);

    if (tool === 'wall') {
      setDrawStart({ x: snappedX, y: snappedY });
      setIsDrawing(true);
    } else if (tool === 'door') {
      // Add door at clicked position
      addDoor({
        id: `door-${Date.now()}`,
        x: snappedX,
        y: snappedY,
        width: 80, // 80 pixels default
        wall_id: null,
        angle: 0,
      });
    } else if (tool === 'window') {
      // Add window at clicked position
      addWindow({
        id: `window-${Date.now()}`,
        x: snappedX,
        y: snappedY,
        width: 100, // 100 pixels default
        wall_id: null,
        angle: 0,
      });
    }
  };

  const handleMouseMove = (e: TEvent) => {
    if (!isDrawing || !drawStart || !fabricRef.current) return;

    const evt = e.e as PointerEvent;
    const pointer = fabricRef.current.getPointer(evt);
    const snappedX = snapToGrid(pointer.x, dimensions.scale);
    const snappedY = snapToGrid(pointer.y, dimensions.scale);

    // Preview line
    const existingPreview = fabricRef.current.getObjects().find((obj) => (obj as any).isPreview);
    if (existingPreview) fabricRef.current.remove(existingPreview);

    const previewLine = new Line([drawStart.x, drawStart.y, snappedX, snappedY], {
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

  const handleMouseUp = (e: TEvent) => {
    if (!isDrawing || !drawStart || !fabricRef.current) return;

    const evt = e.e as PointerEvent;
    const pointer = fabricRef.current.getPointer(evt);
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
          onClick={() => setTool('window')}
          style={{
            padding: '8px 16px',
            backgroundColor: tool === 'window' ? '#007bff' : '#f0f0f0',
            color: tool === 'window' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Add Window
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
        {tool === 'door' && 'Click on canvas to add a door.'}
        {tool === 'window' && 'Click on canvas to add a window.'}
        {tool === 'select' && 'Click and drag objects to move them.'}
        {tool === 'furniture' && 'Use the furniture library panel to add items.'}
      </div>
    </div>
  );
}
