import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { LOT_HALF, LOT_SIZE } from '../types/lot';
import { isPointInPool } from '../engine/poolMath';
import {
  createTerrainSplatCanvas,
  updateTerrainSplatCanvas,
} from '../textures/proceduralTextures';

const OUTER_EXTENT = 135;

/** Predefined charming neighborhood trees placed safely outside the 32x32 lot */
const NEIGHBOR_TREES: Array<{
  x: number;
  z: number;
  scale: number;
  tint: string;
  kind: 'round' | 'pine';
}> = [
  { x: -24, z: -22, scale: 1.25, tint: '#4e8f44', kind: 'round' },
  { x: -29, z: -12, scale: 1.05, tint: '#5a9e48', kind: 'round' },
  { x: -25, z: -2, scale: 1.35, tint: '#3f7d41', kind: 'pine' },
  { x: -28, z: 9, scale: 0.95, tint: '#63a64b', kind: 'round' },
  { x: -23, z: 16, scale: 1.15, tint: '#4b8a42', kind: 'round' },
  { x: 24, z: -20, scale: 1.3, tint: '#549445', kind: 'round' },
  { x: 30, z: -9, scale: 1.1, tint: '#3e7a40', kind: 'pine' },
  { x: 26, z: 2, scale: 1.2, tint: '#62a34c', kind: 'round' },
  { x: 29, z: 12, scale: 1.0, tint: '#4f8f43', kind: 'round' },
  { x: 23, z: 16, scale: 1.12, tint: '#589b49', kind: 'round' },
  { x: -16, z: -26, scale: 1.35, tint: '#3c783d', kind: 'pine' },
  { x: -5, z: -28, scale: 1.18, tint: '#569747', kind: 'round' },
  { x: 6, z: -27, scale: 1.28, tint: '#4b8842', kind: 'round' },
  { x: 17, z: -29, scale: 1.4, tint: '#3a753c', kind: 'pine' },
  { x: -38, z: -30, scale: 1.5, tint: '#488244', kind: 'pine' },
  { x: 37, z: -28, scale: 1.45, tint: '#4c8844', kind: 'round' },
  { x: -36, z: 28, scale: 1.2, tint: '#5a9949', kind: 'round' },
  { x: 35, z: 29, scale: 1.35, tint: '#437f40', kind: 'pine' },
  { x: -12, z: 32, scale: 1.08, tint: '#589847', kind: 'round' },
  { x: 14, z: 33, scale: 1.15, tint: '#4c8c42', kind: 'round' },
];

/** Subtle distant neighboring cottages for Willow Creek charm */
const NEIGHBOR_HOUSES: Array<{
  x: number;
  z: number;
  rotY: number;
  w: number;
  d: number;
  h: number;
  wallColor: string;
  roofColor: string;
}> = [
  {
    x: -38,
    z: -4,
    rotY: Math.PI / 2,
    w: 11,
    d: 9,
    h: 4.2,
    wallColor: '#e8e0d2',
    roofColor: '#6d625a',
  },
  {
    x: 39,
    z: -2,
    rotY: -Math.PI / 2,
    w: 12,
    d: 8.5,
    h: 4.5,
    wallColor: '#d9e0dc',
    roofColor: '#565c63',
  },
  {
    x: -14,
    z: -46,
    rotY: 0,
    w: 12,
    d: 8.5,
    h: 4.4,
    wallColor: '#f0e5d5',
    roofColor: '#7d5748',
  },
  {
    x: 16,
    z: -48,
    rotY: 0,
    w: 10.5,
    d: 8.5,
    h: 4.2,
    wallColor: '#dde2e8',
    roofColor: '#545b66',
  },
];

const StylizedTree: React.FC<{
  x: number;
  z: number;
  scale: number;
  tint: string;
  kind: 'round' | 'pine';
}> = React.memo(({ x, z, scale, tint, kind }) => {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.2, 7]} />
        <meshStandardMaterial color="#6e5038" roughness={0.92} />
      </mesh>
      {kind === 'round' ? (
        <>
          <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1.65, 1]} />
            <meshStandardMaterial color={tint} roughness={0.86} />
          </mesh>
          <mesh position={[0.75, 2.55, 0.4]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1.05, 1]} />
            <meshStandardMaterial color={tint} roughness={0.88} />
          </mesh>
          <mesh position={[-0.7, 2.65, -0.35]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.95, 1]} />
            <meshStandardMaterial color={tint} roughness={0.88} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
            <coneGeometry args={[1.85, 2.6, 8]} />
            <meshStandardMaterial color={tint} roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.7, 0]} castShadow receiveShadow>
            <coneGeometry args={[1.4, 2.3, 8]} />
            <meshStandardMaterial color={tint} roughness={0.86} />
          </mesh>
          <mesh position={[0, 4.9, 0]} castShadow receiveShadow>
            <coneGeometry args={[0.9, 1.8, 8]} />
            <meshStandardMaterial color={tint} roughness={0.85} />
          </mesh>
        </>
      )}
    </group>
  );
});
StylizedTree.displayName = 'StylizedTree';

export const TerrainSystem: React.FC = () => {
  const terrain = useLotStore((s) => s.lot.terrain);
  const pools = useLotStore((s) => s.lot.pools);
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const isNight = lightingPreset === 'night' || lightingPreset === 'sunset';

  const splatCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splatTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Create and maintain dynamic terrain splat canvas texture
  const splatTexture = useMemo(() => {
    const canvas = createTerrainSplatCanvas(terrain);
    splatCanvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    splatTextureRef.current = tex;
    return tex;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (splatCanvasRef.current && splatTextureRef.current) {
      updateTerrainSplatCanvas(splatCanvasRef.current, terrain);
      splatTextureRef.current.needsUpdate = true;
    }
  }, [terrain.splatPalette, terrain.splatRes, terrain]);

  useEffect(() => {
    return () => {
      splatTextureRef.current?.dispose();
    };
  }, []);

  // Build 65x65 terrain BufferGeometry with pool cutout (removes triangles inside PoolZones)
  const terrainGeometry = useMemo(() => {
    const res = terrain.resolution;
    const step = LOT_SIZE / (res - 1);
    const numVerts = res * res;

    const positions = new Float32Array(numVerts * 3);
    const uvs = new Float32Array(numVerts * 2);

    for (let iz = 0; iz < res; iz++) {
      const gz = iz * step;
      const wz = gz - LOT_HALF;
      for (let ix = 0; ix < res; ix++) {
        const gx = ix * step;
        const wx = gx - LOT_HALF;
        const idx = iz * res + ix;
        const h = terrain.heights[idx] ?? 0;

        positions[idx * 3] = wx;
        positions[idx * 3 + 1] = h;
        positions[idx * 3 + 2] = wz;

        uvs[idx * 2] = ix / (res - 1);
        // Flip V so CanvasTexture top-left (iz=0) maps to gz=0 (-LOT_HALF)
        uvs[idx * 2 + 1] = 1 - iz / (res - 1);
      }
    }

    const indices: number[] = [];
    for (let iz = 0; iz < res - 1; iz++) {
      const gzCenter = (iz + 0.5) * step;
      for (let ix = 0; ix < res - 1; ix++) {
        const gxCenter = (ix + 0.5) * step;

        // Critical pool cutout: skip cells inside any PoolZone to prevent z-fighting
        if (pools.length > 0 && isPointInPool(gxCenter, gzCenter, pools)) {
          continue;
        }

        const a = iz * res + ix;
        const b = a + 1;
        const c = (iz + 1) * res + ix;
        const d = c + 1;

        // Counter-clockwise winding when viewed from +Y so normals point UP
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [terrain.resolution, terrain.heights, pools]);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
    };
  }, [terrainGeometry]);

  // Dashed road center line positions
  const roadDashes = useMemo(() => {
    const dashes: number[] = [];
    for (let x = -OUTER_EXTENT + 4; x < OUTER_EXTENT - 4; x += 6) {
      dashes.push(x);
    }
    return dashes;
  }, []);

  // Gentle rolling meadow perimeter skirts (4 quads forming a frame around [-16, 16])
  const stripDepth = OUTER_EXTENT - LOT_HALF;
  const sideCenter = LOT_HALF + stripDepth / 2;

  return (
    <group name="terrain-system">
      {/* Main editable 32x32 lot terrain mesh */}
      <mesh
        name="lot-terrain-mesh"
        geometry={terrainGeometry}
        receiveShadow
      >
        <meshStandardMaterial
          map={splatTexture}
          roughness={0.95}
          metalness={0.0}
        />
      </mesh>

      {/* Subtle decorative wooden lot boundary trim corners */}
      <mesh position={[0, -0.04, -LOT_HALF - 0.08]} receiveShadow>
        <boxGeometry args={[LOT_SIZE + 0.3, 0.08, 0.16]} />
        <meshStandardMaterial color="#8fa67b" roughness={0.92} />
      </mesh>
      <mesh position={[-LOT_HALF - 0.08, -0.04, 0]} receiveShadow>
        <boxGeometry args={[0.16, 0.08, LOT_SIZE + 0.3]} />
        <meshStandardMaterial color="#8fa67b" roughness={0.92} />
      </mesh>
      <mesh position={[LOT_HALF + 0.08, -0.04, 0]} receiveShadow>
        <boxGeometry args={[0.16, 0.08, LOT_SIZE + 0.3]} />
        <meshStandardMaterial color="#8fa67b" roughness={0.92} />
      </mesh>

      {/* Outer Sims Neighborhood meadow skirt (4 non-overlapping strips around the lot) */}
      <group name="neighborhood-surround">
        {/* North */}
        <mesh
          position={[0, -0.02, -sideCenter]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[OUTER_EXTENT * 2, stripDepth]} />
          <meshStandardMaterial color="#679e4b" roughness={0.97} />
        </mesh>
        {/* South */}
        <mesh
          position={[0, -0.02, sideCenter]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[OUTER_EXTENT * 2, stripDepth]} />
          <meshStandardMaterial color="#679e4b" roughness={0.97} />
        </mesh>
        {/* West */}
        <mesh
          position={[-sideCenter, -0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[stripDepth, LOT_SIZE]} />
          <meshStandardMaterial color="#679e4b" roughness={0.97} />
        </mesh>
        {/* East */}
        <mesh
          position={[sideCenter, -0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[stripDepth, LOT_SIZE]} />
          <meshStandardMaterial color="#679e4b" roughness={0.97} />
        </mesh>

        {/* Front curb & concrete sidewalk along +Z */}
        <mesh position={[0, 0.04, LOT_HALF + 1.1]} receiveShadow>
          <boxGeometry args={[OUTER_EXTENT * 2, 0.12, 2.2]} />
          <meshStandardMaterial color="#d2cfc8" roughness={0.9} />
        </mesh>
        {/* Sidewalk expansion joints */}
        <mesh position={[0, 0.095, LOT_HALF + 2.28]} receiveShadow>
          <boxGeometry args={[OUTER_EXTENT * 2, 0.04, 0.18]} />
          <meshStandardMaterial color="#b4b0a8" roughness={0.92} />
        </mesh>

        {/* Neighborhood asphalt road */}
        <mesh position={[0, -0.01, LOT_HALF + 5.9]} receiveShadow>
          <boxGeometry args={[OUTER_EXTENT * 2, 0.05, 7.0]} />
          <meshStandardMaterial color="#464b52" roughness={0.94} />
        </mesh>
        {/* Far curb & sidewalk */}
        <mesh position={[0, 0.04, LOT_HALF + 10.4]} receiveShadow>
          <boxGeometry args={[OUTER_EXTENT * 2, 0.12, 2.0]} />
          <meshStandardMaterial color="#cfccc5" roughness={0.9} />
        </mesh>
        {/* Dashed road center stripes */}
        {roadDashes.map((dx) => (
          <mesh
            key={dx}
            position={[dx, 0.02, LOT_HALF + 5.9]}
            receiveShadow
          >
            <boxGeometry args={[2.6, 0.01, 0.14]} />
            <meshStandardMaterial color="#e8dfb3" roughness={0.85} />
          </mesh>
        ))}

        {/* Charming vintage streetlamps along sidewalk */}
        {[-18, 0, 18].map((lx) => (
          <group key={lx} position={[lx, 0, LOT_HALF + 1.9]}>
            <mesh position={[0, 1.8, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.09, 3.6, 8]} />
              <meshStandardMaterial
                color="#2e353d"
                roughness={0.5}
                metalness={0.65}
              />
            </mesh>
            <mesh position={[0, 3.7, 0]}>
              <sphereGeometry args={[0.24, 12, 10]} />
              <meshStandardMaterial
                color={isNight ? '#ffe6a3' : '#f4f6f8'}
                emissive={isNight ? '#ffca6b' : '#000000'}
                emissiveIntensity={isNight ? 1.8 : 0}
                roughness={0.3}
              />
            </mesh>
            {isNight && (
              <pointLight
                position={[0, 3.55, 0]}
                color="#ffd380"
                intensity={6}
                distance={14}
                decay={2}
              />
            )}
          </group>
        ))}

        {/* Neighborhood trees */}
        {NEIGHBOR_TREES.map((t, i) => (
          <StylizedTree key={i} {...t} />
        ))}

        {/* Subtle distant neighboring houses */}
        {NEIGHBOR_HOUSES.map((h, i) => (
          <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.rotY, 0]}>
            <mesh position={[0, h.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[h.w, h.h, h.d]} />
              <meshStandardMaterial color={h.wallColor} roughness={0.9} />
            </mesh>
            <mesh
              position={[0, h.h + 1.4, 0]}
              rotation={[0, Math.PI / 4, 0]}
              castShadow
              receiveShadow
            >
              <coneGeometry args={[Math.max(h.w, h.d) * 0.78, 3.0, 4]} />
              <meshStandardMaterial color={h.roofColor} roughness={0.85} />
            </mesh>
            {/* Glowing neighbor windows at night */}
            {[-2.8, 2.8].map((wx) => (
              <mesh key={wx} position={[wx, h.h * 0.52, h.d / 2 + 0.04]}>
                <planeGeometry args={[1.6, 1.5]} />
                <meshStandardMaterial
                  color={isNight ? '#ffdf9e' : '#7ea2bf'}
                  emissive={isNight ? '#ffb95e' : '#000000'}
                  emissiveIntensity={isNight ? 1.0 : 0}
                  roughness={0.25}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};
