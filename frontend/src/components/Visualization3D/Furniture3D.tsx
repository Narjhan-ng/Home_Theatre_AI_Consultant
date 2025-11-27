import { Box, Cylinder } from '@react-three/drei';

export interface FurnitureItem {
  type: string;
  x: number;
  y: number;
  z?: number;
  rotation: number;
  width: number;
  height: number;
}

interface Props {
  items: FurnitureItem[];
}

export function Furniture3D({ items }: Props) {
  return (
    <group>
      {items.map((item, idx) => (
        <FurniturePiece key={idx} item={item} />
      ))}
    </group>
  );
}

function FurniturePiece({ item }: { item: FurnitureItem }) {
  const position3D: [number, number, number] = [
    item.x,
    0.4,
    item.z ?? item.y,
  ];

  switch (item.type) {
    case 'sofa':
      return (
        <group position={position3D} rotation={[0, item.rotation, 0]}>
          {/* Seat */}
          <Box args={[item.width, 0.4, 0.8]} position={[0, 0, 0]}>
            <meshStandardMaterial color="#8B4513" />
          </Box>
          {/* Back */}
          <Box args={[item.width, 0.5, 0.15]} position={[0, 0.35, -0.35]}>
            <meshStandardMaterial color="#6B3410" />
          </Box>
          {/* Armrests */}
          <Box args={[0.15, 0.3, 0.8]} position={[-item.width / 2 + 0.075, 0.15, 0]}>
            <meshStandardMaterial color="#6B3410" />
          </Box>
          <Box args={[0.15, 0.3, 0.8]} position={[item.width / 2 - 0.075, 0.15, 0]}>
            <meshStandardMaterial color="#6B3410" />
          </Box>
        </group>
      );

    case 'tv_stand':
      return (
        <group position={position3D} rotation={[0, item.rotation, 0]}>
          {/* Cabinet */}
          <Box args={[item.width, 0.5, 0.4]} position={[0, 0, 0]}>
            <meshStandardMaterial color="#2C3E50" />
          </Box>
          {/* TV placeholder */}
          <Box args={[item.width * 0.9, 0.6, 0.05]} position={[0, 0.55, 0]}>
            <meshStandardMaterial color="#1a1a1a" />
          </Box>
        </group>
      );

    case 'table':
      return (
        <group position={position3D} rotation={[0, item.rotation, 0]}>
          {/* Tabletop */}
          <Box args={[item.width, 0.05, item.height]} position={[0, 0.4, 0]}>
            <meshStandardMaterial color="#A0522D" />
          </Box>
          {/* Table legs */}
          {[
            [-item.width / 2.5, 0, -item.height / 2.5],
            [item.width / 2.5, 0, -item.height / 2.5],
            [-item.width / 2.5, 0, item.height / 2.5],
            [item.width / 2.5, 0, item.height / 2.5],
          ].map((pos, i) => (
            <Cylinder key={i} args={[0.05, 0.05, 0.7]} position={pos as [number, number, number]}>
              <meshStandardMaterial color="#654321" />
            </Cylinder>
          ))}
        </group>
      );

    case 'chair':
      return (
        <group position={position3D} rotation={[0, item.rotation, 0]}>
          {/* Seat */}
          <Box args={[0.5, 0.08, 0.5]} position={[0, 0.4, 0]}>
            <meshStandardMaterial color="#6C5B7B" />
          </Box>
          {/* Back */}
          <Box args={[0.5, 0.5, 0.08]} position={[0, 0.65, -0.21]}>
            <meshStandardMaterial color="#6C5B7B" />
          </Box>
          {/* Legs */}
          {[
            [-0.2, 0, -0.2],
            [0.2, 0, -0.2],
            [-0.2, 0, 0.2],
            [0.2, 0, 0.2],
          ].map((pos, i) => (
            <Cylinder key={i} args={[0.03, 0.03, 0.4]} position={pos as [number, number, number]}>
              <meshStandardMaterial color="#4a3f55" />
            </Cylinder>
          ))}
        </group>
      );

    case 'bookshelf':
      return (
        <Box args={[item.width, 1.8, 0.3]} position={position3D} rotation={[0, item.rotation, 0]}>
          <meshStandardMaterial color="#5D4E37" />
        </Box>
      );

    default:
      return (
        <Box args={[item.width, 0.5, item.height]} position={position3D} rotation={[0, item.rotation, 0]}>
          <meshStandardMaterial color="#95a5a6" />
        </Box>
      );
  }
}
