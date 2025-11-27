import { useRoomStore } from '../../store/roomStore';

const FURNITURE_TYPES = [
  { type: 'sofa', label: 'Sofa', width: 2, height: 0.8, icon: '🛋️' },
  { type: 'tv_stand', label: 'TV Stand', width: 1.5, height: 0.4, icon: '📺' },
  { type: 'table', label: 'Coffee Table', width: 1.2, height: 0.8, icon: '🪑' },
  { type: 'chair', label: 'Chair', width: 0.5, height: 0.5, icon: '🪑' },
  { type: 'armchair', label: 'Armchair', width: 0.9, height: 0.9, icon: '🛋️' },
  { type: 'speaker_front_left', label: 'Speaker FL', width: 0.3, height: 0.3, icon: '🔊' },
  { type: 'speaker_front_right', label: 'Speaker FR', width: 0.3, height: 0.3, icon: '🔊' },
  { type: 'speaker_center', label: 'Center Speaker', width: 0.4, height: 0.2, icon: '🔊' },
  { type: 'speaker_surround_left', label: 'Surround L', width: 0.25, height: 0.25, icon: '🔊' },
  { type: 'speaker_surround_right', label: 'Surround R', width: 0.25, height: 0.25, icon: '🔊' },
  { type: 'subwoofer', label: 'Subwoofer', width: 0.4, height: 0.4, icon: '🔉' },
  { type: 'plant', label: 'Plant', width: 0.3, height: 0.3, icon: '🪴' },
  { type: 'bookshelf', label: 'Bookshelf', width: 0.4, height: 2.0, icon: '📚' },
  { type: 'lamp', label: 'Floor Lamp', width: 0.3, height: 0.3, icon: '💡' },
  { type: 'rug', label: 'Rug', width: 2.0, height: 3.0, icon: '🟫' },
  { type: 'console', label: 'Console', width: 0.4, height: 0.15, icon: '🎮' },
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
    <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
      <h3 style={{ marginTop: 0, marginBottom: '15px', fontSize: '18px' }}>Furniture Library</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
        {FURNITURE_TYPES.map((item) => (
          <button
            key={item.type}
            onClick={() => handleAddFurniture(item)}
            style={{
              padding: '10px',
              backgroundColor: '#ffffff',
              border: '1px solid #dee2e6',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '5px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#e9ecef';
              e.currentTarget.style.borderColor = '#007bff';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#ffffff';
              e.currentTarget.style.borderColor = '#dee2e6';
            }}
          >
            <span style={{ fontSize: '24px' }}>{item.icon}</span>
            <span style={{ fontSize: '11px', textAlign: 'center' }}>{item.label}</span>
            <span style={{ fontSize: '9px', color: '#6c757d' }}>
              {item.width}m × {item.height}m
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
