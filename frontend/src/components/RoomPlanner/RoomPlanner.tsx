import { RoomCanvas } from './RoomCanvas';
import { FurnitureLibrary } from './FurnitureLibrary';
import { DimensionPanel } from './DimensionPanel';

export function RoomPlanner() {
  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '20px' }}>Room Planner - Interactive 2D Editor</h1>

      <p style={{ marginBottom: '20px', color: '#666' }}>
        Design your home theater room using the interactive canvas below. Draw walls, add doors and windows,
        and place furniture to create your ideal setup.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px' }}>
        {/* Main canvas area */}
        <div>
          <RoomCanvas width={800} height={600} />
        </div>

        {/* Right sidebar with controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <DimensionPanel />
          <FurnitureLibrary />
        </div>
      </div>

      <div style={{ marginTop: '30px', padding: '15px', backgroundColor: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107' }}>
        <h3 style={{ marginTop: 0, fontSize: '16px', color: '#856404' }}>Getting Started</h3>
        <ul style={{ marginBottom: 0, paddingLeft: '20px', color: '#856404', fontSize: '14px' }}>
          <li>Use <strong>Draw Wall</strong> tool to create room boundaries by clicking and dragging</li>
          <li>Click <strong>Add Door</strong> or <strong>Add Window</strong> and place them on the canvas</li>
          <li>Select furniture from the library on the right to add to your room</li>
          <li>Use <strong>Select</strong> tool to move and adjust objects</li>
          <li>Set room dimensions in the panel and click <strong>Save</strong> when ready</li>
        </ul>
      </div>
    </div>
  );
}
