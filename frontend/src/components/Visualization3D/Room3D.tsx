import { Box } from '@react-three/drei';
import * as THREE from 'three';
import { useMemo } from 'react';

interface Props {
  dimensions: { length: number; width: number; height: number };
}

export function Room3D({ dimensions }: Props) {
  const { length, width, height } = dimensions;

  const materials = useMemo(() => ({
    wall: new THREE.MeshStandardMaterial({
      color: '#d4d4d4',
      side: THREE.BackSide,
      roughness: 0.8,
      metalness: 0.1,
    }),
    floor: new THREE.MeshStandardMaterial({
      color: '#8B7355',
      roughness: 0.9,
      metalness: 0,
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: '#f5f5f5',
      roughness: 0.7,
      metalness: 0,
    }),
  }), []);

  return (
    <group>
      {/* Floor */}
      <Box
        args={[length, 0.1, width]}
        position={[0, -0.05, 0]}
        material={materials.floor}
        receiveShadow
      />

      {/* Ceiling */}
      <Box
        args={[length, 0.1, width]}
        position={[0, height + 0.05, 0]}
        material={materials.ceiling}
      />

      {/* Walls - render as box with inside visible */}
      <Box
        args={[length, height, width]}
        position={[0, height / 2, 0]}
        material={materials.wall}
      />
    </group>
  );
}
