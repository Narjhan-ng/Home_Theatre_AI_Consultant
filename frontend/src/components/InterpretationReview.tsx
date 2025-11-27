import { useState } from 'react';

interface Props {
  interpretation: any;
  onConfirm: (correctedData: any) => void;
  onCancel: () => void;
}

export function InterpretationReview({ interpretation, onConfirm, onCancel }: Props) {
  const { ai_interpretation, confidence_score, extracted_data, upload_id } = interpretation;

  const [edits, setEdits] = useState({
    length: extracted_data?.length || 0,
    width: extracted_data?.width || 0,
    height: extracted_data?.height || 2.5,
    wall_material: extracted_data?.wall_material || 'unknown',
    floor_material: extracted_data?.floor_material || 'unknown',
    ceiling_material: extracted_data?.ceiling_material || 'unknown',
  });

  const handleConfirm = async () => {
    // Send corrections to backend
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

    await fetch(`${API_URL}/api/planimetry/corrections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        upload_id: upload_id,
        corrections: edits,
      }),
    });

    onConfirm(edits);
  };

  const confidenceColor = confidence_score >= 0.7 ? '#28a745' : confidence_score >= 0.4 ? '#ffc107' : '#dc3545';

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
      <h3>AI Interpretation Review</h3>

      {/* Confidence Score */}
      <div style={{ marginBottom: '20px' }}>
        <strong>Confidence Score:</strong>
        <div
          style={{
            marginTop: '5px',
            padding: '10px',
            backgroundColor: confidenceColor,
            color: 'white',
            borderRadius: '4px',
            textAlign: 'center',
            fontWeight: 'bold',
          }}
        >
          {(confidence_score * 100).toFixed(0)}%
        </div>
        {confidence_score < 0.4 && (
          <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '5px' }}>
            Low confidence. Please review and correct the extracted data carefully.
          </p>
        )}
      </div>

      {/* Editable Fields */}
      <div style={{ marginBottom: '15px' }}>
        <label>Room Length (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.length}
          onChange={(e) => setEdits({ ...edits, length: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Room Width (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.width}
          onChange={(e) => setEdits({ ...edits, width: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Room Height (m):</label>
        <input
          type="number"
          step="0.1"
          value={edits.height}
          onChange={(e) => setEdits({ ...edits, height: parseFloat(e.target.value) })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        />
      </div>

      {/* Material Selects */}
      <div style={{ marginBottom: '15px' }}>
        <label>Wall Material:</label>
        <select
          value={edits.wall_material}
          onChange={(e) => setEdits({ ...edits, wall_material: e.target.value })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        >
          <option value="drywall">Drywall</option>
          <option value="concrete">Concrete</option>
          <option value="wood">Wood</option>
          <option value="brick">Brick</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Floor Material:</label>
        <select
          value={edits.floor_material}
          onChange={(e) => setEdits({ ...edits, floor_material: e.target.value })}
          style={{ width: '100%', padding: '8px', marginTop: '5px' }}
        >
          <option value="carpet">Carpet</option>
          <option value="hardwood">Hardwood</option>
          <option value="tile">Tile</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      {/* AI Notes */}
      {ai_interpretation?.notes && (
        <div
          style={{
            marginTop: '20px',
            padding: '10px',
            backgroundColor: '#f0f0f0',
            borderRadius: '4px',
          }}
        >
          <strong>AI Notes:</strong>
          <p style={{ marginTop: '5px', fontSize: '14px' }}>{ai_interpretation.notes}</p>
        </div>
      )}

      {/* Actions */}
      <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
        <button
          onClick={handleConfirm}
          style={{
            flex: 1,
            padding: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Confirm & Continue
        </button>
        <button
          onClick={onCancel}
          style={{
            flex: 1,
            padding: '10px',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
