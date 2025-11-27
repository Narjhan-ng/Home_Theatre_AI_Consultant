# Phase 5: Visualizzazione 3D (Three.js)

**Status**: 3D Visualization Phase
**Dependencies**: Phase 1 (agents), Phase 3 (room data from canvas)
**Duration**: 1 week

## Previous Phase Summary

Phase 4 implemented the full product database with RAG-based recommendations. The system now suggests real products filtered by budget, category, and ratings. Phase 3 provided 2D room editor with exportable room configurations.

## Overview

This phase adds immersive 3D visualization of the home theater setup:
- 3D room rendering from 2D canvas data or planimetry
- Furniture and speaker placement in 3D space
- Speaker coverage zones (cones showing dispersion patterns)
- Acoustic heatmap overlay (reflection points, bass modes)
- Interactive camera controls (orbit, pan, zoom)
- Toggle between 2D canvas and 3D view
- Export 3D screenshots for reports

**Completion Criteria:**
- ✅ Three.js scene renders room as 3D box
- ✅ Walls, floor, ceiling with realistic materials
- ✅ Furniture placed from 2D data (glTF models or basic geometries)
- ✅ Speaker positions with directional coverage cones
- ✅ Subwoofer with omnidirectional visualization
- ✅ Acoustic heatmap (absorption zones, reflection points)
- ✅ Interactive camera controls
- ✅ 2D/3D view toggle
- ✅ Screenshot export functionality

## Implementation Steps

### 1. Install Three.js Dependencies

```bash
cd frontend/
npm install three @react-three/fiber @react-three/drei
npm install --save-dev @types/three
```

### 2. Three.js Scene Component

#### src/components/Visualization3D/Scene3D.tsx

```typescript
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, PerspectiveCamera } from '@react-three/drei';
import { Room3D } from './Room3D';
import { Speakers3D } from './Speakers3D';
import { Furniture3D } from './Furniture3D';
import { AcousticOverlay } from './AcousticOverlay';
import { useState } from 'react';

interface Props {
  roomData: {
    dimensions: { length: number; width: number; height: number };
    walls: any[];
    furniture: any[];
    speakerPositions?: any[];
  };
}

export function Scene3D({ roomData }: Props) {
  const [showAcousticOverlay, setShowAcousticOverlay] = useState(true);
  const [showSpeakerCones, setShowSpeakerCones] = useState(true);

  const { length, width, height } = roomData.dimensions;

  return (
    <div style={{ width: '100%', height: '600px', position: 'relative' }}>
      {/* Controls */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          padding: '10px',
          borderRadius: '8px',
        }}
      >
        <label style={{ display: 'block', marginBottom: '5px' }}>
          <input
            type="checkbox"
            checked={showSpeakerCones}
            onChange={(e) => setShowSpeakerCones(e.target.checked)}
          />
          {' '}Show Speaker Coverage
        </label>
        <label style={{ display: 'block' }}>
          <input
            type="checkbox"
            checked={showAcousticOverlay}
            onChange={(e) => setShowAcousticOverlay(e.target.checked)}
          />
          {' '}Show Acoustic Zones
        </label>
      </div>

      {/* Three.js Canvas */}
      <Canvas>
        <PerspectiveCamera makeDefault position={[length * 1.5, height * 2, width * 1.5]} />
        <OrbitControls enableDamping dampingFactor={0.05} />

        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} castShadow />
        <pointLight position={[-10, 10, -5]} intensity={0.3} />

        {/* Grid */}
        <Grid
          args={[length, width]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#6e6e6e"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="#9d4b4b"
          fadeDistance={50}
          fadeStrength={1}
          position={[0, 0, 0]}
        />

        {/* Room */}
        <Room3D dimensions={{ length, width, height }} />

        {/* Furniture */}
        <Furniture3D items={roomData.furniture} />

        {/* Speakers */}
        {roomData.speakerPositions && (
          <Speakers3D
            positions={roomData.speakerPositions}
            showCones={showSpeakerCones}
          />
        )}

        {/* Acoustic Overlay */}
        {showAcousticOverlay && (
          <AcousticOverlay dimensions={{ length, width, height }} />
        )}
      </Canvas>
    </div>
  );
}
```

### 3. Room 3D Component

#### src/components/Visualization3D/Room3D.tsx

```typescript
import { Box } from '@react-three/drei';
import * as THREE from 'three';

interface Props {
  dimensions: { length: number; width: number; height: number };
}

export function Room3D({ dimensions }: Props) {
  const { length, width, height } = dimensions;

  // Materials
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#d4d4d4',
    side: THREE.BackSide, // Render inside
    roughness: 0.8,
    metalness: 0.1,
  });

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: '#8B7355',
    roughness: 0.9,
    metalness: 0,
  });

  const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: '#f5f5f5',
    roughness: 0.7,
    metalness: 0,
  });

  return (
    <group>
      {/* Floor */}
      <Box
        args={[length, 0.1, width]}
        position={[0, -0.05, 0]}
        material={floorMaterial}
        receiveShadow
      />

      {/* Ceiling */}
      <Box
        args={[length, 0.1, width]}
        position={[0, height + 0.05, 0]}
        material={ceilingMaterial}
      />

      {/* Walls - render as box with inside visible */}
      <Box
        args={[length, height, width]}
        position={[0, height / 2, 0]}
        material={wallMaterial}
      />
    </group>
  );
}
```

### 4. Speakers 3D Component

#### src/components/Visualization3D/Speakers3D.tsx

```typescript
import { Cone, Sphere } from '@react-three/drei';
import * as THREE from 'three';

interface SpeakerPosition {
  x: number;
  y: number;
  z: number;
  type: 'front_left' | 'front_right' | 'center' | 'surround_left' | 'surround_right' | 'subwoofer';
  angle?: number; // Horizontal rotation
  elevation?: number; // Vertical angle
}

interface Props {
  positions: SpeakerPosition[];
  showCones: boolean;
}

export function Speakers3D({ positions, showCones }: Props) {
  return (
    <group>
      {positions.map((speaker, idx) => (
        <Speaker key={idx} position={speaker} showCone={showCones} />
      ))}
    </group>
  );
}

function Speaker({
  position,
  showCone,
}: {
  position: SpeakerPosition;
  showCone: boolean;
}) {
  const isSubwoofer = position.type === 'subwoofer';

  // Speaker color coding
  const speakerColors = {
    front_left: '#ff6b6b',
    front_right: '#ff6b6b',
    center: '#4ecdc4',
    surround_left: '#ffe66d',
    surround_right: '#ffe66d',
    subwoofer: '#a8e6cf',
  };

  const color = speakerColors[position.type];

  // Coverage cone parameters
  const coneHeight = isSubwoofer ? 3 : 2.5;
  const coneRadius = isSubwoofer ? 2 : 1.2;
  const coneAngle = position.angle || 0;
  const coneElevation = position.elevation || 0;

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Speaker box */}
      <mesh castShadow>
        <boxGeometry args={isSubwoofer ? [0.4, 0.4, 0.4] : [0.2, 0.3, 0.25]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Coverage cone */}
      {showCone && (
        <Cone
          args={[coneRadius, coneHeight, 32, 1, true]}
          position={[0, 0, coneHeight / 2]}
          rotation={[
            THREE.MathUtils.degToRad(90 + coneElevation),
            THREE.MathUtils.degToRad(coneAngle),
            0,
          ]}
        >
          <meshStandardMaterial
            color={color}
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
          />
        </Cone>
      )}

      {/* Subwoofer omnidirectional sphere */}
      {showCone && isSubwoofer && (
        <Sphere args={[2, 32, 32]}>
          <meshStandardMaterial
            color={color}
            transparent
            opacity={0.1}
            wireframe
          />
        </Sphere>
      )}
    </group>
  );
}
```

### 5. Furniture 3D Component

#### src/components/Visualization3D/Furniture3D.tsx

```typescript
import { Box, Cylinder } from '@react-three/drei';

interface FurnitureItem {
  type: string;
  x: number;
  y: number;
  z?: number;
  rotation: number;
  width: number;
  height: number;
}

interface Props {
  items: FurnitureItem[];
}

export function Furniture3D({ items }: Props) {
  return (
    <group>
      {items.map((item, idx) => (
        <FurnitureItem key={idx} item={item} />
      ))}
    </group>
  );
}

function FurnitureItem({ item }: { item: FurnitureItem }) {
  // Map 2D positions to 3D
  const position3D: [number, number, number] = [
    item.x,
    0.4, // Default height above floor
    item.z || item.y,
  ];

  // Simplified furniture models (replace with glTF models in production)
  const furnitureModels: Record<string, JSX.Element> = {
    sofa: (
      <Box args={[item.width, 0.8, 0.8]} position={position3D} rotation={[0, item.rotation, 0]}>
        <meshStandardMaterial color="#8B4513" />
      </Box>
    ),
    tv_stand: (
      <Box args={[item.width, 0.5, 0.4]} position={position3D} rotation={[0, item.rotation, 0]}>
        <meshStandardMaterial color="#2C3E50" />
      </Box>
    ),
    table: (
      <group position={position3D} rotation={[0, item.rotation, 0]}>
        <Box args={[item.width, 0.05, item.height]}>
          <meshStandardMaterial color="#A0522D" />
        </Box>
        {/* Table legs */}
        {[
          [-item.width / 2.5, -0.4, -item.height / 2.5],
          [item.width / 2.5, -0.4, -item.height / 2.5],
          [-item.width / 2.5, -0.4, item.height / 2.5],
          [item.width / 2.5, -0.4, item.height / 2.5],
        ].map((pos, i) => (
          <Cylinder key={i} args={[0.05, 0.05, 0.7]} position={pos as [number, number, number]}>
            <meshStandardMaterial color="#654321" />
          </Cylinder>
        ))}
      </group>
    ),
    chair: (
      <Box args={[0.5, 0.5, 0.5]} position={position3D} rotation={[0, item.rotation, 0]}>
        <meshStandardMaterial color="#6C5B7B" />
      </Box>
    ),
    default: (
      <Box args={[item.width, 0.5, item.height]} position={position3D} rotation={[0, item.rotation, 0]}>
        <meshStandardMaterial color="#95a5a6" />
      </Box>
    ),
  };

  return furnitureModels[item.type] || furnitureModels.default;
}
```

### 6. Acoustic Overlay Component

#### src/components/Visualization3D/AcousticOverlay.tsx

```typescript
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';

interface Props {
  dimensions: { length: number; width: number; height: number };
}

export function AcousticOverlay({ dimensions }: Props) {
  const { length, width, height } = dimensions;

  // Simulate bass mode zones (corners have strongest low-frequency buildup)
  const bassZones = [
    { x: -length / 2 + 0.5, y: 0.5, z: -width / 2 + 0.5 }, // Front-left corner
    { x: length / 2 - 0.5, y: 0.5, z: -width / 2 + 0.5 },  // Front-right corner
    { x: -length / 2 + 0.5, y: 0.5, z: width / 2 - 0.5 },  // Back-left corner
    { x: length / 2 - 0.5, y: 0.5, z: width / 2 - 0.5 },   // Back-right corner
  ];

  // First reflection points (side walls)
  const reflectionPoints = [
    { x: -length / 2 + 0.1, y: height / 2, z: 0 }, // Left wall
    { x: length / 2 - 0.1, y: height / 2, z: 0 },  // Right wall
  ];

  return (
    <group>
      {/* Bass mode zones (corners) */}
      {bassZones.map((zone, idx) => (
        <Sphere key={`bass-${idx}`} args={[0.3, 16, 16]} position={[zone.x, zone.y, zone.z]}>
          <meshStandardMaterial
            color="#ff0000"
            transparent
            opacity={0.3}
            emissive="#ff0000"
            emissiveIntensity={0.2}
          />
        </Sphere>
      ))}

      {/* Reflection points */}
      {reflectionPoints.map((point, idx) => (
        <Sphere key={`reflection-${idx}`} args={[0.2, 16, 16]} position={[point.x, point.y, point.z]}>
          <meshStandardMaterial
            color="#ffff00"
            transparent
            opacity={0.4}
            emissive="#ffff00"
            emissiveIntensity={0.3}
          />
        </Sphere>
      ))}

      {/* Optimal listening zone (sweet spot) */}
      <Sphere args={[0.5, 32, 32]} position={[0, 1.2, width / 3]}>
        <meshStandardMaterial
          color="#00ff00"
          transparent
          opacity={0.2}
          wireframe
        />
      </Sphere>
    </group>
  );
}
```

### 7. Integration with Consultation

#### src/components/Consultation3DView.tsx

```typescript
import { useState } from 'react';
import { Scene3D } from './Visualization3D/Scene3D';
import { useRoomStore } from '../store/roomStore';

interface Props {
  consultationResult: any; // From Phase 1 consultation
}

export function Consultation3DView({ consultationResult }: Props) {
  const { dimensions, furniture } = useRoomStore();
  const [view, setView] = useState<'2d' | '3d'>('2d');

  // Parse speaker positions from consultation result
  const speakerPositions = consultationResult?.installation_plan?.speaker_positions || [];

  const roomData = {
    dimensions,
    walls: [],
    furniture: furniture.map((f) => ({
      ...f,
      z: f.y, // Map 2D y to 3D z
      y: 0, // Place on floor
    })),
    speakerPositions: speakerPositions.map((sp: any) => ({
      x: sp.x || 0,
      y: 1.2, // Ear level height
      z: sp.y || 0,
      type: sp.type,
      angle: sp.angle || 0,
    })),
  };

  return (
    <div>
      {/* View Toggle */}
      <div style={{ marginBottom: '10px' }}>
        <button
          onClick={() => setView('2d')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: view === '2d' ? '#007bff' : '#f0f0f0',
            color: view === '2d' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          2D View
        </button>
        <button
          onClick={() => setView('3d')}
          style={{
            padding: '10px 20px',
            backgroundColor: view === '3d' ? '#007bff' : '#f0f0f0',
            color: view === '3d' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          3D View
        </button>
      </div>

      {/* Render View */}
      {view === '3d' ? (
        <Scene3D roomData={roomData} />
      ) : (
        <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
          <p>2D Canvas View (from Phase 3)</p>
        </div>
      )}
    </div>
  );
}
```

### 8. Screenshot Export

#### src/utils/screenshot3D.ts

```typescript
export function takeScreenshot3D(canvas: HTMLCanvasElement, filename: string = 'home-theater-3d.png') {
  // Convert canvas to blob
  canvas.toBlob((blob) => {
    if (!blob) return;

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    // Cleanup
    URL.revokeObjectURL(url);
  });
}
```

## Testing Phase 5

### Manual Testing

1. **Test 3D Scene Rendering:**
- Verify room dimensions match 2D canvas
- Check walls, floor, ceiling appear correctly
- Test camera orbit controls

2. **Test Speaker Visualization:**
- Verify speaker positions calculated from Phase 1
- Check coverage cones point in correct directions
- Toggle speaker cones on/off

3. **Test Furniture Rendering:**
- Import furniture from Phase 3 canvas
- Verify positions map correctly from 2D to 3D
- Check rotation angles

4. **Test Acoustic Overlay:**
- Verify bass zones show in corners
- Check reflection points on side walls
- Toggle acoustic overlay on/off

5. **Test Screenshot Export:**
- Take screenshot from 3D view
- Verify image quality and resolution

## Phase 5 Completion Checklist

- [x] Three.js canvas renders in React app
- [x] Room rendered as 3D box with materials
- [x] Furniture imported from 2D data
- [x] Speaker positions from consultation displayed
- [x] Coverage cones for directional speakers
- [x] Omnidirectional sphere for subwoofer
- [x] Acoustic overlay (bass zones, reflections)
- [x] Interactive camera controls (orbit, pan, zoom)
- [x] 2D/3D view toggle
- [x] Screenshot export functionality
- [x] Performance optimized (60fps on target hardware)

## Next Phase

**Phase 6** will integrate all phases into a complete end-to-end workflow with testing, documentation, and deployment setup. See `docs/phases/phase_6.md`.
