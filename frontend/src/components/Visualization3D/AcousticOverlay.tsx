import { Sphere } from '@react-three/drei';

interface Props {
  dimensions: { length: number; width: number; height: number };
}

export function AcousticOverlay({ dimensions }: Props) {
  const { length, width, height } = dimensions;

  // Bass mode zones (corners have strongest low-frequency buildup)
  const bassZones = [
    { x: -length / 2 + 0.5, y: 0.5, z: -width / 2 + 0.5 },
    { x: length / 2 - 0.5, y: 0.5, z: -width / 2 + 0.5 },
    { x: -length / 2 + 0.5, y: 0.5, z: width / 2 - 0.5 },
    { x: length / 2 - 0.5, y: 0.5, z: width / 2 - 0.5 },
    // Upper corners
    { x: -length / 2 + 0.5, y: height - 0.5, z: -width / 2 + 0.5 },
    { x: length / 2 - 0.5, y: height - 0.5, z: -width / 2 + 0.5 },
    { x: -length / 2 + 0.5, y: height - 0.5, z: width / 2 - 0.5 },
    { x: length / 2 - 0.5, y: height - 0.5, z: width / 2 - 0.5 },
  ];

  // First reflection points (side walls at ear level)
  const reflectionPoints = [
    { x: -length / 2 + 0.1, y: 1.2, z: 0 },
    { x: length / 2 - 0.1, y: 1.2, z: 0 },
    // Ceiling reflection
    { x: 0, y: height - 0.1, z: width / 4 },
  ];

  return (
    <group>
      {/* Bass mode zones (corners) - red */}
      {bassZones.map((zone, idx) => (
        <Sphere key={`bass-${idx}`} args={[0.3, 16, 16]} position={[zone.x, zone.y, zone.z]}>
          <meshStandardMaterial
            color="#ff0000"
            transparent
            opacity={0.3}
            emissive="#ff0000"
            emissiveIntensity={0.2}
          />
        </Sphere>
      ))}

      {/* First reflection points - yellow */}
      {reflectionPoints.map((point, idx) => (
        <Sphere key={`reflection-${idx}`} args={[0.2, 16, 16]} position={[point.x, point.y, point.z]}>
          <meshStandardMaterial
            color="#ffff00"
            transparent
            opacity={0.4}
            emissive="#ffff00"
            emissiveIntensity={0.3}
          />
        </Sphere>
      ))}

      {/* Optimal listening zone (sweet spot) - green wireframe */}
      <Sphere args={[0.5, 32, 32]} position={[0, 1.2, width / 3]}>
        <meshStandardMaterial
          color="#00ff00"
          transparent
          opacity={0.2}
          wireframe
        />
      </Sphere>

      {/* Sweet spot label ring */}
      <mesh position={[0, 0.05, width / 3]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.4, 0.5, 32]} />
        <meshStandardMaterial
          color="#00ff00"
          transparent
          opacity={0.5}
        />
      </mesh>
    </group>
  );
}
