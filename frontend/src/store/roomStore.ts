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
  updateDoor: (id: string, updates: Partial<Door>) => void;
  deleteDoor: (id: string) => void;
  addWindow: (window: Window) => void;
  updateWindow: (id: string, updates: Partial<Window>) => void;
  deleteWindow: (id: string) => void;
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

    updateDoor: (id, updates) =>
      set((state) => {
        const door = state.doors.find((d) => d.id === id);
        if (door) {
          Object.assign(door, updates);
        }
      }),

    deleteDoor: (id) =>
      set((state) => {
        state.doors = state.doors.filter((d) => d.id !== id);
      }),

    addWindow: (window) =>
      set((state) => {
        state.windows.push(window);
      }),

    updateWindow: (id, updates) =>
      set((state) => {
        const window = state.windows.find((w) => w.id === id);
        if (window) {
          Object.assign(window, updates);
        }
      }),

    deleteWindow: (id) =>
      set((state) => {
        state.windows = state.windows.filter((w) => w.id !== id);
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
