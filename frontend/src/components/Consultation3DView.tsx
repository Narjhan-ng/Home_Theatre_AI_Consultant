import { useState, useMemo } from 'react';
import { Scene3D, SpeakerPosition, FurnitureItem } from './Visualization3D';
import { useRoomStore } from '../store/roomStore';

interface ConsultationResult {
  installation_plan?: {
    speaker_positions?: Array<{
      type: string;
      x?: number;
      y?: number;
      angle?: number;
    }>;
  };
}

interface Props {
  consultationResult?: ConsultationResult;
  children?: React.ReactNode; // 2D canvas component
}

export function Consultation3DView({ consultationResult, children }: Props) {
  const { dimensions, furniture } = useRoomStore();
  const [view, setView] = useState<'2d' | '3d'>('2d');

  // Transform room store data to 3D format
  const roomData = useMemo(() => {
    const scale = dimensions.scale || 50;

    // Convert furniture from canvas coordinates to meters
    const furniture3D: FurnitureItem[] = furniture.map((f) => ({
      type: f.type,
      x: f.x / scale - dimensions.length / 2, // Center origin
      y: 0,
      z: f.y / scale - dimensions.width / 2,
      rotation: f.rotation,
      width: f.width / scale,
      height: f.height / scale,
    }));

    // Parse speaker positions from consultation result
    const speakerPositions: SpeakerPosition[] = (
      consultationResult?.installation_plan?.speaker_positions || []
    ).map((sp) => ({
      x: (sp.x || 0) - dimensions.length / 2,
      y: 1.2, // Ear level height
      z: (sp.y || 0) - dimensions.width / 2,
      type: sp.type as SpeakerPosition['type'],
      angle: sp.angle || 0,
    }));

    return {
      dimensions: {
        length: dimensions.length || 6,
        width: dimensions.width || 4,
        height: dimensions.height || 2.5,
      },
      furniture: furniture3D,
      speakerPositions,
    };
  }, [dimensions, furniture, consultationResult]);

  const handleScreenshot = (dataUrl: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `home-theater-3d-${Date.now()}.png`;
    link.click();
  };

  return (
    <div>
      {/* View Toggle */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setView('2d')}
          style={{
            padding: '10px 24px',
            backgroundColor: view === '2d' ? '#007bff' : '#f0f0f0',
            color: view === '2d' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: view === '2d' ? 'bold' : 'normal',
            transition: 'all 0.2s ease',
          }}
        >
          2D Editor
        </button>
        <button
          onClick={() => setView('3d')}
          style={{
            padding: '10px 24px',
            backgroundColor: view === '3d' ? '#007bff' : '#f0f0f0',
            color: view === '3d' ? 'white' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: view === '3d' ? 'bold' : 'normal',
            transition: 'all 0.2s ease',
          }}
        >
          3D Visualization
        </button>
      </div>

      {/* Render View */}
      {view === '3d' ? (
        <div style={{ borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.15)' }}>
          <Scene3D roomData={roomData} onScreenshot={handleScreenshot} />
        </div>
      ) : (
        <div>
          {children || (
            <div
              style={{
                padding: '40px',
                border: '2px dashed #ccc',
                borderRadius: '8px',
                textAlign: 'center',
                color: '#666',
              }}
            >
              2D Canvas View (Phase 3)
            </div>
          )}
        </div>
      )}

      {/* Room Info */}
      <div
        style={{
          marginTop: '16px',
          padding: '12px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          fontSize: '14px',
        }}
      >
        <strong>Room:</strong> {roomData.dimensions.length.toFixed(1)}m x{' '}
        {roomData.dimensions.width.toFixed(1)}m x {roomData.dimensions.height.toFixed(1)}m
        {' | '}
        <strong>Furniture:</strong> {roomData.furniture.length} items
        {roomData.speakerPositions.length > 0 && (
          <>
            {' | '}
            <strong>Speakers:</strong> {roomData.speakerPositions.length}
          </>
        )}
      </div>
    </div>
  );
}
