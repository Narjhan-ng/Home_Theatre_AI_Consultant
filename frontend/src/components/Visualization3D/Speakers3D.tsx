import { Cone, Sphere } from '@react-three/drei';
import * as THREE from 'three';

export interface SpeakerPosition {
  x: number;
  y: number;
  z: number;
  type: 'front_left' | 'front_right' | 'center' | 'surround_left' | 'surround_right' | 'subwoofer' | 'rear_left' | 'rear_right';
  angle?: number;
  elevation?: number;
}

interface Props {
  positions: SpeakerPosition[];
  showCones: boolean;
}

const SPEAKER_COLORS: Record<string, string> = {
  front_left: '#ff6b6b',
  front_right: '#ff6b6b',
  center: '#4ecdc4',
  surround_left: '#ffe66d',
  surround_right: '#ffe66d',
  rear_left: '#a29bfe',
  rear_right: '#a29bfe',
  subwoofer: '#a8e6cf',
};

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
  const color = SPEAKER_COLORS[position.type] || '#95a5a6';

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

      {/* Coverage cone for directional speakers */}
      {showCone && !isSubwoofer && (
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
