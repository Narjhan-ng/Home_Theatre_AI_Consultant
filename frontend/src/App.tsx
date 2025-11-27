import { useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { PlanimetryUpload } from './components/PlanimetryUpload';
import { InterpretationReview } from './components/InterpretationReview';
import { RoomPlanner } from './components/RoomPlanner/RoomPlanner';
import { ConsultationProgress } from './components/ConsultationProgress';
import { Consultation3DView } from './components/Consultation3DView';
import { BudgetBreakdown } from './components/BudgetBreakdown';
import { PDFExport } from './components/PDFExport';

interface ConsultationForm {
  room_length: number;
  room_width: number;
  room_height: number;
  budget: number;
  wall_material: string;
  floor_material: string;
  ceiling_material: string;
  priority: string;
}

type Step = 'input_method' | 'upload' | 'review' | 'draw' | 'consultation' | 'results';

function App() {
  const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/consultation';
  const { messages, isConnected, connect, sendMessage, disconnect, clearMessages } = useWebSocket(WS_URL);

  const [step, setStep] = useState<Step>('input_method');
  const [inputMode, setInputMode] = useState<'form' | 'upload' | 'canvas'>('form');
  const [interpretation, setInterpretation] = useState<any>(null);
  const [consultationResult, setConsultationResult] = useState<any>(null);

  const [formData, setFormData] = useState<ConsultationForm>({
    room_length: 6,
    room_width: 4,
    room_height: 2.5,
    budget: 3000,
    wall_material: 'drywall',
    floor_material: 'carpet',
    ceiling_material: 'drywall',
    priority: 'balanced',
  });

  // Handle form submission and start consultation
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('consultation');
    startConsultation(formData);
  };

  // Handle planimetry upload completion
  const handleInterpretationComplete = (data: any) => {
    setInterpretation(data);
    setStep('review');
  };

  // Handle interpretation confirmation
  const handleInterpretationConfirm = (correctedData: any) => {
    const roomConfig = {
      room_length: correctedData.length,
      room_width: correctedData.width,
      room_height: correctedData.height,
      budget: formData.budget,
      wall_material: correctedData.wall_material || 'drywall',
      floor_material: correctedData.floor_material || 'carpet',
      ceiling_material: correctedData.ceiling_material || 'drywall',
      priority: formData.priority,
    };
    setFormData(roomConfig);
    setStep('consultation');
    startConsultation(roomConfig);
  };

  const handleInterpretationCancel = () => {
    setInterpretation(null);
    setStep('upload');
  };

  // Start multi-agent consultation
  const startConsultation = (roomConfig: ConsultationForm) => {
    clearMessages();
    connect();
    setTimeout(() => {
      sendMessage(roomConfig);
    }, 500);
  };

  // Parse consultation result from messages
  const parseConsultationResult = () => {
    if (messages.length === 0) return null;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.status === 'completed') {
      // Extract structured data from messages
      return {
        room_analysis: messages.find((m) => m.agent.includes('Room'))?.content || {},
        budget_allocation: {
          total_budget: formData.budget,
          breakdown: {
            speakers: formData.budget * 0.4,
            amplifier: formData.budget * 0.25,
            screen: formData.budget * 0.2,
            acoustic_treatment: formData.budget * 0.1,
            cables_accessories: formData.budget * 0.05,
          },
        },
        products: [],
        installation_plan: messages.find((m) => m.agent.includes('Installation'))?.content || {},
        full_text: messages.map((m) => `${m.agent} (Step ${m.step}):\n${m.content}`).join('\n\n'),
      };
    }
    return null;
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1>Home Theater AI Consultant</h1>

      {/* Step 1: Choose Input Method */}
      {step === 'input_method' && (
        <div>
          <h2>How would you like to provide your room information?</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginTop: '20px' }}>
            <button
              onClick={() => {
                setInputMode('form');
                setStep('consultation');
              }}
              style={{
                padding: '40px 20px',
                fontSize: '18px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Manual Input
            </button>
            <button
              onClick={() => {
                setInputMode('upload');
                setStep('upload');
              }}
              style={{
                padding: '40px 20px',
                fontSize: '18px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Upload Floor Plan
            </button>
            <button
              onClick={() => {
                setInputMode('canvas');
                setStep('draw');
              }}
              style={{
                padding: '40px 20px',
                fontSize: '18px',
                backgroundColor: '#ffc107',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              2D Room Editor
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Upload Planimetry */}
      {step === 'upload' && (
        <div>
          <button onClick={() => setStep('input_method')} style={{ marginBottom: '15px' }}>
            ← Back
          </button>
          <PlanimetryUpload onInterpretationComplete={handleInterpretationComplete} />
        </div>
      )}

      {/* Step 3: Review Interpretation */}
      {step === 'review' && interpretation && (
        <div>
          <button onClick={() => setStep('upload')} style={{ marginBottom: '15px' }}>
            ← Back
          </button>
          <InterpretationReview
            interpretation={interpretation}
            onConfirm={handleInterpretationConfirm}
            onCancel={handleInterpretationCancel}
          />
        </div>
      )}

      {/* Step 4: Draw Room */}
      {step === 'draw' && (
        <div>
          <button onClick={() => setStep('input_method')} style={{ marginBottom: '15px' }}>
            ← Back
          </button>
          <RoomPlanner />
          <button
            onClick={() => {
              setStep('consultation');
              startConsultation(formData);
            }}
            style={{
              marginTop: '20px',
              padding: '12px 24px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Start Consultation →
          </button>
        </div>
      )}

      {/* Step 5: Consultation Form & Progress */}
      {step === 'consultation' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Form Panel */}
          <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
            <h2>Room Specifications</h2>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label>Room Length (m):</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.room_length}
                  onChange={(e) => setFormData({ ...formData, room_length: parseFloat(e.target.value) })}
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Room Width (m):</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.room_width}
                  onChange={(e) => setFormData({ ...formData, room_width: parseFloat(e.target.value) })}
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Room Height (m):</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.room_height}
                  onChange={(e) => setFormData({ ...formData, room_height: parseFloat(e.target.value) })}
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Budget (USD):</label>
                <input
                  type="number"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) })}
                  style={{ width: '100%', padding: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label>Priority:</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  style={{ width: '100%', padding: '8px' }}
                >
                  <option value="balanced">Balanced</option>
                  <option value="sound_quality">Sound Quality</option>
                  <option value="video_quality">Video Quality</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isConnected}
                style={{
                  padding: '10px 20px',
                  width: '100%',
                  backgroundColor: isConnected ? '#ccc' : '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: isConnected ? 'not-allowed' : 'pointer',
                  fontWeight: 'bold',
                }}
              >
                {isConnected ? 'Consulting...' : 'Get Recommendation'}
              </button>
            </form>
            {parseConsultationResult() && (
              <button
                onClick={() => {
                  setConsultationResult(parseConsultationResult());
                  setStep('results');
                }}
                style={{
                  marginTop: '15px',
                  padding: '12px 24px',
                  width: '100%',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                }}
              >
                View Results →
              </button>
            )}
          </div>

          {/* Progress Panel */}
          <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
            <h2>AI Consultation Progress</h2>
            <ConsultationProgress messages={messages} />
          </div>
        </div>
      )}

      {/* Step 6: Results */}
      {step === 'results' && consultationResult && (
        <div>
          <h2>Your Home Theater Recommendation</h2>

          {/* Budget Breakdown */}
          <div style={{ marginBottom: '30px' }}>
            <BudgetBreakdown allocation={consultationResult.budget_allocation} />
          </div>

          {/* 3D Visualization */}
          <div style={{ marginTop: '30px', border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
            <h3>Room Visualization</h3>
            <Consultation3DView consultationResult={consultationResult} />
          </div>

          {/* Export Options */}
          <div style={{ marginTop: '30px', display: 'flex', gap: '15px', justifyContent: 'center' }}>
            <PDFExport data={consultationResult} roomData={formData} />
            <button
              onClick={() => {
                setStep('input_method');
                setConsultationResult(null);
                clearMessages();
                disconnect();
              }}
              style={{
                padding: '12px 24px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              Start New Consultation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
