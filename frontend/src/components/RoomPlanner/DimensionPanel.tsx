import { useState } from 'react';
import { useRoomStore } from '../../store/roomStore';

export function DimensionPanel() {
  const { dimensions, setDimensions, exportToJSON, clear } = useRoomStore();
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const handleExport = async () => {
    const data = exportToJSON();
    console.log('Exported room data:', data);

    setIsSaving(true);
    setSaveMessage('');

    try {
      // Send to backend
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${API_URL}/api/room/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to save room configuration');
      }

      const result = await response.json();
      console.log('Saved config ID:', result.config_id);

      setSaveMessage(`✓ Room saved! Config ID: ${result.config_id}`);
    } catch (error) {
      console.error('Error saving room:', error);
      setSaveMessage(`✗ Error: ${error instanceof Error ? error.message : 'Failed to save'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to clear the entire room? This cannot be undone.')) {
      clear();
      setSaveMessage('');
    }
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
      <h3 style={{ marginTop: 0, marginBottom: '15px', fontSize: '18px' }}>Room Dimensions</h3>

      <div style={{ marginBottom: '10px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold' }}>
          Length (m):
        </label>
        <input
          type="number"
          step="0.1"
          min="0"
          value={dimensions.length}
          onChange={(e) => setDimensions({ length: parseFloat(e.target.value) || 0 })}
          style={{ width: '100%', padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold' }}>
          Width (m):
        </label>
        <input
          type="number"
          step="0.1"
          min="0"
          value={dimensions.width}
          onChange={(e) => setDimensions({ width: parseFloat(e.target.value) || 0 })}
          style={{ width: '100%', padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold' }}>
          Height (m):
        </label>
        <input
          type="number"
          step="0.1"
          min="0"
          value={dimensions.height}
          onChange={(e) => setDimensions({ height: parseFloat(e.target.value) || 0 })}
          style={{ width: '100%', padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold' }}>
          Scale (px/m):
        </label>
        <input
          type="number"
          step="5"
          min="10"
          value={dimensions.scale}
          onChange={(e) => setDimensions({ scale: parseFloat(e.target.value) || 50 })}
          style={{ width: '100%', padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <small style={{ fontSize: '11px', color: '#6c757d' }}>
          Higher values = larger grid spacing
        </small>
      </div>

      <button
        onClick={handleExport}
        disabled={isSaving}
        style={{
          width: '100%',
          padding: '12px',
          backgroundColor: isSaving ? '#6c757d' : '#28a745',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: isSaving ? 'not-allowed' : 'pointer',
          marginTop: '10px',
          fontSize: '14px',
          fontWeight: 'bold',
        }}
      >
        {isSaving ? 'Saving...' : 'Save & Continue to Consultation'}
      </button>

      <button
        onClick={handleClear}
        disabled={isSaving}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: '#ffffff',
          color: '#dc3545',
          border: '1px solid #dc3545',
          borderRadius: '4px',
          cursor: 'pointer',
          marginTop: '10px',
          fontSize: '13px',
        }}
      >
        Clear Room
      </button>

      {saveMessage && (
        <div
          style={{
            marginTop: '10px',
            padding: '10px',
            borderRadius: '4px',
            fontSize: '13px',
            backgroundColor: saveMessage.startsWith('✓') ? '#d4edda' : '#f8d7da',
            color: saveMessage.startsWith('✓') ? '#155724' : '#721c24',
            border: `1px solid ${saveMessage.startsWith('✓') ? '#c3e6cb' : '#f5c6cb'}`,
          }}
        >
          {saveMessage}
        </div>
      )}
    </div>
  );
}
