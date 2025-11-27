import { useState } from 'react';

interface UploadResponse {
  upload_id: string;
  filename: string;
  ai_interpretation: any;
  confidence_score: number;
  extracted_data: any;
}

interface Props {
  onInterpretationComplete: (data: any) => void;
}

export function PlanimetryUpload({ onInterpretationComplete }: Props) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload PNG, JPG, or PDF.');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10MB.');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      // Upload file
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_URL}/api/planimetry/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data: UploadResponse = await response.json();

      // Pass to parent
      onInterpretationComplete(data);
    } catch (err) {
      setError(`Upload failed: ${err}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginBottom: '20px' }}>
      <h3>Upload Floor Plan</h3>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragActive ? '#007bff' : '#ccc'}`,
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          backgroundColor: dragActive ? '#f0f8ff' : '#fafafa',
          cursor: 'pointer',
          transition: 'all 0.3s',
        }}
      >
        {uploading ? (
          <div>
            <p>Analyzing floor plan with AI...</p>
            <div style={{ marginTop: '10px' }}>⏳</div>
          </div>
        ) : (
          <>
            <p style={{ marginBottom: '10px' }}>
              Drag and drop your floor plan here, or click to browse
            </p>
            <input
              type="file"
              id="file-upload"
              accept=".png,.jpg,.jpeg,.pdf"
              onChange={handleChange}
              style={{ display: 'none' }}
            />
            <label
              htmlFor="file-upload"
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                borderRadius: '4px',
                cursor: 'pointer',
                display: 'inline-block',
              }}
            >
              Choose File
            </label>
            <p style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
              Supports: PNG, JPG, PDF (max 10MB)
            </p>
          </>
        )}
      </div>

      {error && (
        <div
          style={{
            marginTop: '10px',
            padding: '10px',
            backgroundColor: '#ffe6e6',
            border: '1px solid #ff4444',
            borderRadius: '4px',
            color: '#cc0000',
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
