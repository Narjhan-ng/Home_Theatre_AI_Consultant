interface Message {
  agent: string;
  step: number;
  content: string;
  status: 'in_progress' | 'completed' | 'error';
  error?: string;
}

interface Props {
  messages: Message[];
}

export function ConsultationProgress({ messages }: Props) {
  if (messages.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
        <p>Waiting to start consultation...</p>
        <p style={{ fontSize: '14px', marginTop: '10px' }}>
          Submit your room specifications to begin AI analysis
        </p>
      </div>
    );
  }

  const isCompleted = messages.some((m) => m.status === 'completed');
  const hasError = messages.some((m) => m.status === 'error');

  return (
    <div>
      {/* Status Header */}
      <div
        style={{
          padding: '12px',
          backgroundColor: hasError ? '#ffe6e6' : isCompleted ? '#d4edda' : '#cce5ff',
          borderRadius: '4px',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: hasError ? '#dc3545' : isCompleted ? '#28a745' : '#007bff',
            animation: !isCompleted && !hasError ? 'pulse 1.5s infinite' : 'none',
          }}
        />
        <strong>
          {hasError ? 'Error Occurred' : isCompleted ? 'Consultation Complete' : 'Consultation In Progress...'}
        </strong>
      </div>

      {/* Message List */}
      <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              marginBottom: '12px',
              padding: '12px',
              backgroundColor: msg.status === 'error' ? '#ffe6e6' : '#f8f9fa',
              borderRadius: '4px',
              borderLeft: `4px solid ${
                msg.status === 'completed' ? '#28a745' : msg.status === 'error' ? '#dc3545' : '#007bff'
              }`,
              transition: 'all 0.3s ease',
            }}
          >
            {/* Agent Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <div style={{ fontWeight: 'bold', color: '#333', fontSize: '14px' }}>
                {msg.agent}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#666',
                  backgroundColor: '#fff',
                  padding: '4px 8px',
                  borderRadius: '12px',
                }}
              >
                Step {msg.step}
              </div>
            </div>

            {/* Content */}
            <div
              style={{
                whiteSpace: 'pre-wrap',
                fontSize: '13px',
                lineHeight: '1.5',
                color: '#555',
              }}
            >
              {msg.error || msg.content}
            </div>

            {/* Status Indicator */}
            <div
              style={{
                marginTop: '8px',
                fontSize: '12px',
                color: msg.status === 'completed' ? '#28a745' : msg.status === 'error' ? '#dc3545' : '#007bff',
                fontWeight: 'bold',
              }}
            >
              {msg.status === 'completed' && '✓ Completed'}
              {msg.status === 'error' && '✗ Error'}
              {msg.status === 'in_progress' && '⟳ Processing...'}
            </div>
          </div>
        ))}
      </div>

      {/* Add pulse animation */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
    </div>
  );
}
