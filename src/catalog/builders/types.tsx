import React from 'react';
import { PlacedItem } from '../../types/lot';

export interface BuilderProps {
  item: PlacedItem;
  primary: string;
  secondary: string;
  accent: string;
  roughness: number;
  metalness: number;
  isGhost: boolean;
  ghostColor: string;
  lightActive: boolean;
  lightColor: string;
  lightIntensity: number;
}

export interface MatOpts {
  color: string;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  transparent?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  side?: 0 | 1 | 2;
}

/**
 * Helper to create meshStandardMaterial props that gracefully switch into
 * translucent green/red ghost material when placing an item.
 */
export function useMat(p: BuilderProps) {
  return (opts: MatOpts) => {
    if (p.isGhost) {
      return (
        <meshStandardMaterial
          color={p.ghostColor}
          transparent
          opacity={0.48}
          roughness={0.5}
          metalness={0}
          depthWrite={false}
        />
      );
    }
    return (
      <meshStandardMaterial
        color={opts.color}
        roughness={opts.roughness ?? p.roughness}
        metalness={opts.metalness ?? p.metalness}
        transparent={opts.transparent}
        opacity={opts.opacity}
        emissive={opts.emissive}
        emissiveIntensity={opts.emissiveIntensity}
        side={opts.side}
      />
    );
  };
}

/**
 * Standard 4 tapered legs helper for tables, chairs, sofas, nightstands.
 */
export const FourLegs: React.FC<{
  p: BuilderProps;
  w: number;
  d: number;
  h: number;
  rTop?: number;
  rBot?: number;
  color: string;
  inset?: number;
}> = ({ p, w, d, h, rTop = 0.025, rBot = 0.018, color, inset = 0.06 }) => {
  const m = useMat(p);
  const hx = w / 2 - inset;
  const hz = d / 2 - inset;
  const positions: Array<[number, number, number]> = [
    [-hx, h / 2, -hz],
    [hx, h / 2, -hz],
    [-hx, h / 2, hz],
    [hx, h / 2, hz],
  ];
  return (
    <group>
      {positions.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow={!p.isGhost} receiveShadow={!p.isGhost}>
          <cylinderGeometry args={[rTop, rBot, h, 8]} />
          {m({ color, roughness: 0.55 })}
        </mesh>
      ))}
    </group>
  );
};
