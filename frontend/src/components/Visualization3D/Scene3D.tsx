import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, PerspectiveCamera } from '@react-three/drei';
import { Room3D } from './Room3D';
import { Speakers3D, SpeakerPosition } from './Speakers3D';
import { Furniture3D, FurnitureItem } from './Furniture3D';
import { AcousticOverlay } from './AcousticOverlay';
import { useState, useRef, useCallback } from 'react';

interface Props {
  roomData: {
    dimensions: { length: number; width: number; height: number };
    furniture: FurnitureItem[];
    speakerPositions?: SpeakerPosition[];
  };
  onScreenshot?: (dataUrl: string) => void;
}

export function Scene3D({ roomData, onScreenshot }: Props) {
  const [showAcousticOverlay, setShowAcousticOverlay] = useState(true);
  const [showSpeakerCones, setShowSpeakerCones] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { length, width, height } = roomData.dimensions;

  const handleScreenshot = useCallback(() => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      if (onScreenshot) {
        onScreenshot(dataUrl);
      } else {
        // Download directly
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'home-theater-3d.png';
        link.click();
      }
    }
  }, [onScreenshot]);

  return (
    <div style={{ width: '100%', height: '600px', position: 'relative' }}>
      {/* Controls Panel */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '12px',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          minWidth: '180px',
        }}
      >
        <div style={{ fontWeight: 'bold', marginBottom: '10px', fontSize: '14px' }}>
          Visualization Options
        </div>
        <label style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showSpeakerCones}
            onChange={(e) => setShowSpeakerCones(e.target.checked)}
            style={{ marginRight: '8px' }}
          />
          <span style={{ fontSize: '13px' }}>Speaker Coverage</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', marginBottom: '12px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showAcousticOverlay}
            onChange={(e) => setShowAcousticOverlay(e.target.checked)}
            style={{ marginRight: '8px' }}
          />
          <span style={{ fontSize: '13px' }}>Acoustic Zones</span>
        </label>
        <button
          onClick={handleScreenshot}
          style={{
            width: '100%',
            padding: '8px 12px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Export Screenshot
        </button>
      </div>

      {/* Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '10px',
          borderRadius: '8px',
          fontSize: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Legend</div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ width: 12, height: 12, backgroundColor: '#ff0000', borderRadius: '50%', marginRight: 6, opacity: 0.6 }} />
          Bass buildup zones
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ width: 12, height: 12, backgroundColor: '#ffff00', borderRadius: '50%', marginRight: 6, opacity: 0.6 }} />
          Reflection points
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ width: 12, height: 12, backgroundColor: '#00ff00', borderRadius: '50%', marginRight: 6, opacity: 0.6 }} />
          Sweet spot
        </div>
      </div>

      {/* Three.js Canvas */}
      <Canvas
        ref={canvasRef}
        gl={{ preserveDrawingBuffer: true }}
        shadows
      >
        <PerspectiveCamera
          makeDefault
          position={[length * 1.5, height * 2, width * 1.5]}
          fov={50}
        />
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={Math.max(length, width) * 3}
        />

        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={0.8}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[-10, 10, -5]} intensity={0.3} />

        {/* Grid helper */}
        <Grid
          args={[length * 2, width * 2]}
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
        {roomData.speakerPositions && roomData.speakerPositions.length > 0 && (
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
