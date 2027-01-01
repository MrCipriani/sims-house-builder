import React, { useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import {
  FENCE_THICKNESS,
  LOT_HALF,
  Opening,
  WALL_HEIGHT,
  WALL_THICKNESS,
  WallSegment,
  WallSide,
} from '../types/lot';
import { floorToWorldY } from '../engine/grid';
import {
  getWallGeometryInfo,
  getWallHeight,
  splitWallWithOpenings,
  WallRect,
} from '../engine/wallSplit';
import { getFinishMaterial } from '../textures/proceduralTextures';
import {
  computeFloorCentroid,
  DELETE_HIGHLIGHT_COLOR,
  getOpeningColors,
  isEntityMatch,
  isWallCutaway,
  SELECT_HIGHLIGHT_COLOR,
  useSceneHover,
} from './sceneHelpers';

const CUTAWAY_HEIGHT = 0.45;
const DOWN_HEIGHT = 0.28;

/** Builds a BoxGeometry with UV coordinates on +Z (front) and -Z (back) scaled to (u0..u1, v0..v1) in meters */
function createWallRectGeometry(
  rect: WallRect,
  thickness: number
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(rect.width, rect.height, thickness);
  const uv = geo.attributes.uv;
  if (uv) {
    // Three.js BoxGeometry face order: +X(0-3), -X(4-7), +Y(8-11), -Y(12-15), +Z(16-19), -Z(20-23)
    const u0 = rect.u0;
    const u1 = rect.u1;
    const v0 = rect.v0;
    const v1 = rect.v1;

    // +Z (front): vertex order TL(0,1), TR(1,1), BL(0,0), BR(1,0)
    uv.setXY(16, u0, v1);
    uv.setXY(17, u1, v1);
    uv.setXY(18, u0, v0);
    uv.setXY(19, u1, v0);

    // -Z (back): mirrored horizontally for consistent exterior tiling
    uv.setXY(20, u1, v1);
    uv.setXY(21, u0, v1);
    uv.setXY(22, u1, v0);
    uv.setXY(23, u0, v0);

    uv.needsUpdate = true;
  }
  return geo;
}

const OpeningMesh: React.FC<{
  opening: Opening;
  isNight: boolean;
  isSelected: boolean;
  isDelHover: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
}> = React.memo(
  ({ opening, isNight, isSelected, isDelHover, onClick, onPointerOver, onPointerOut }) => {
    const colors = getOpeningColors(opening.swatchId, opening.customColor);
    const frameCol = isDelHover
      ? DELETE_HIGHLIGHT_COLOR
      : isSelected
        ? SELECT_HIGHLIGHT_COLOR
        : colors.primary;
    const slabCol = isDelHover
      ? DELETE_HIGHLIGHT_COLOR
      : isSelected
        ? '#86efac'
        : colors.secondary;
    const metalCol = colors.metal;

    const w = opening.width;
    const h = opening.height;
    const frameThick = 0.065;
    const frameDepth = WALL_THICKNESS + 0.055;
    const centerY = opening.sillHeight + h / 2;

    const glassProps = {
      color: isNight ? '#ffe1a8' : '#b8e0f5',
      emissive: isNight ? '#ffba63' : '#4f8cb8',
      emissiveIntensity: isNight ? 0.85 : 0.08,
      transparent: true,
      opacity: isNight ? 0.78 : 0.42,
      roughness: 0.12,
      metalness: 0.25,
    };

    const renderContent = () => {
      if (opening.type === 'archway') {
        return (
          <group>
            {/* Left & Right trim jambs + top header soffit */}
            <mesh position={[-w / 2 + frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.62} />
            </mesh>
            <mesh position={[w / 2 - frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.62} />
            </mesh>
            <mesh position={[0, h / 2 - frameThick / 2, 0]} castShadow>
              <boxGeometry args={[w + 0.06, frameThick * 1.3, frameDepth + 0.02]} />
              <meshStandardMaterial color={frameCol} roughness={0.62} />
            </mesh>
            {/* Subtle decorative arch corner spandrels */}
            <mesh position={[-w / 2 + 0.15, h / 2 - 0.15, 0]}>
              <boxGeometry args={[0.18, 0.18, WALL_THICKNESS + 0.01]} />
              <meshStandardMaterial color={frameCol} roughness={0.65} />
            </mesh>
            <mesh position={[w / 2 - 0.15, h / 2 - 0.15, 0]}>
              <boxGeometry args={[0.18, 0.18, WALL_THICKNESS + 0.01]} />
              <meshStandardMaterial color={frameCol} roughness={0.65} />
            </mesh>
          </group>
        );
      }

      if (opening.type === 'door') {
        const innerW = w - frameThick * 2;
        const innerH = h - frameThick;
        return (
          <group>
            {/* Outer casing frame */}
            <mesh position={[-w / 2 + frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            <mesh position={[w / 2 - frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            <mesh position={[0, h / 2 - frameThick / 2, 0]} castShadow>
              <boxGeometry args={[w + 0.08, frameThick * 1.15, frameDepth + 0.02]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            {/* Threshold */}
            <mesh position={[0, -h / 2 + 0.018, 0]}>
              <boxGeometry args={[w, 0.036, frameDepth + 0.02]} />
              <meshStandardMaterial color="#8f897e" roughness={0.75} />
            </mesh>
            {/* Solid paneled door leaf */}
            <mesh position={[0, -frameThick / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[innerW, innerH, 0.055]} />
              <meshStandardMaterial color={slabCol} roughness={0.55} />
            </mesh>
            {/* Raised decorative panels on both sides */}
            {[0.24, -0.26].map((py, i) => (
              <mesh key={i} position={[0, py * innerH, 0]}>
                <boxGeometry args={[innerW * 0.68, innerH * 0.34, 0.078]} />
                <meshStandardMaterial color={frameCol} roughness={0.52} />
              </mesh>
            ))}
            {/* Brass knobs on both sides */}
            {[-0.06, 0.06].map((kz, i) => (
              <mesh key={i} position={[innerW * 0.34, -0.04, kz]}>
                <sphereGeometry args={[0.032, 10, 10]} />
                <meshStandardMaterial
                  color={metalCol}
                  roughness={0.25}
                  metalness={0.85}
                />
              </mesh>
            ))}
          </group>
        );
      }

      if (opening.type === 'double_door') {
        const innerW = w - frameThick * 2;
        const innerH = h - frameThick;
        const leafW = innerW / 2 - 0.01;
        return (
          <group>
            {/* Outer casing */}
            <mesh position={[-w / 2 + frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            <mesh position={[w / 2 - frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, h, frameDepth]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            <mesh position={[0, h / 2 - frameThick / 2, 0]} castShadow>
              <boxGeometry args={[w + 0.08, frameThick * 1.15, frameDepth + 0.02]} />
              <meshStandardMaterial color={frameCol} roughness={0.6} />
            </mesh>
            {/* Twin French door leaves */}
            {[-1, 1].map((side) => (
              <group key={side} position={[side * (leafW / 2 + 0.008), -frameThick / 2, 0]}>
                {/* Stile/rail perimeter */}
                <mesh position={[0, -innerH * 0.34, 0]} castShadow>
                  <boxGeometry args={[leafW, innerH * 0.32, 0.055]} />
                  <meshStandardMaterial color={frameCol} roughness={0.55} />
                </mesh>
                <mesh position={[-leafW / 2 + 0.045, innerH * 0.14, 0]}>
                  <boxGeometry args={[0.09, innerH * 0.72, 0.055]} />
                  <meshStandardMaterial color={frameCol} roughness={0.55} />
                </mesh>
                <mesh position={[leafW / 2 - 0.045, innerH * 0.14, 0]}>
                  <boxGeometry args={[0.09, innerH * 0.72, 0.055]} />
                  <meshStandardMaterial color={frameCol} roughness={0.55} />
                </mesh>
                <mesh position={[0, innerH / 2 - 0.045, 0]}>
                  <boxGeometry args={[leafW, 0.09, 0.055]} />
                  <meshStandardMaterial color={frameCol} roughness={0.55} />
                </mesh>
                {/* Glass pane */}
                <mesh position={[0, innerH * 0.14, 0]}>
                  <boxGeometry args={[leafW - 0.16, innerH * 0.62, 0.02]} />
                  <meshStandardMaterial {...glassProps} />
                </mesh>
                {/* Muntin cross */}
                <mesh position={[0, innerH * 0.14, 0]}>
                  <boxGeometry args={[leafW - 0.14, 0.025, 0.032]} />
                  <meshStandardMaterial color={frameCol} roughness={0.55} />
                </mesh>
                {/* Door handle */}
                {[-0.055, 0.055].map((kz, i) => (
                  <mesh key={i} position={[-side * (leafW * 0.38), -0.05, kz]}>
                    <sphereGeometry args={[0.026, 8, 8]} />
                    <meshStandardMaterial
                      color={metalCol}
                      roughness={0.25}
                      metalness={0.85}
                    />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        );
      }

      if (opening.type === 'window_round') {
        const radius = Math.min(w, h) / 2;
        return (
          <group>
            {/* Outer round frame ring */}
            <mesh>
              <torusGeometry args={[radius - 0.045, 0.055, 10, 28]} />
              <meshStandardMaterial color={frameCol} roughness={0.55} />
            </mesh>
            {/* Glass disc */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[radius - 0.05, radius - 0.05, 0.025, 24]} />
              <meshStandardMaterial {...glassProps} />
            </mesh>
            {/* Cross muntins */}
            <mesh>
              <boxGeometry args={[radius * 1.9, 0.032, 0.045]} />
              <meshStandardMaterial color={frameCol} roughness={0.55} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.032, radius * 1.9, 0.045]} />
              <meshStandardMaterial color={frameCol} roughness={0.55} />
            </mesh>
          </group>
        );
      }

      if (opening.type === 'window_bay') {
        const proj = 0.42;
        return (
          <group>
            {/* Bay floor seat & roof cap */}
            <mesh position={[0, -h / 2 - 0.03, proj / 2]} castShadow receiveShadow>
              <boxGeometry args={[w + 0.14, 0.1, proj + WALL_THICKNESS + 0.08]} />
              <meshStandardMaterial color={frameCol} roughness={0.62} />
            </mesh>
            <mesh position={[0, h / 2 + 0.04, proj / 2]} castShadow>
              <boxGeometry args={[w + 0.2, 0.12, proj + WALL_THICKNESS + 0.14]} />
              <meshStandardMaterial color={frameCol} roughness={0.62} />
            </mesh>
            {/* Front glass panel */}
            <mesh position={[0, 0, proj + 0.05]}>
              <boxGeometry args={[w * 0.62, h - 0.1, 0.025]} />
              <meshStandardMaterial {...glassProps} />
            </mesh>
            {/* Corner vertical posts */}
            {[-1, 1].map((side) => (
              <group key={side}>
                <mesh position={[side * w * 0.31, 0, proj + 0.05]} castShadow>
                  <boxGeometry args={[0.065, h + 0.02, 0.065]} />
                  <meshStandardMaterial color={frameCol} roughness={0.58} />
                </mesh>
                <mesh position={[side * w * 0.5, 0, 0]} castShadow>
                  <boxGeometry args={[0.065, h + 0.02, WALL_THICKNESS + 0.05]} />
                  <meshStandardMaterial color={frameCol} roughness={0.58} />
                </mesh>
                {/* Angled side glass */}
                <mesh
                  position={[side * w * 0.4, 0, proj * 0.52]}
                  rotation={[0, -side * 0.65, 0]}
                >
                  <boxGeometry args={[w * 0.3, h - 0.1, 0.025]} />
                  <meshStandardMaterial {...glassProps} />
                </mesh>
              </group>
            ))}
          </group>
        );
      }

      // Standard casement & full-height windows
      const isFull = opening.type === 'window_full';
      return (
        <group>
          {/* Outer frame */}
          <mesh position={[-w / 2 + frameThick / 2, 0, 0]} castShadow>
            <boxGeometry args={[frameThick, h, frameDepth]} />
            <meshStandardMaterial color={frameCol} roughness={0.56} />
          </mesh>
          <mesh position={[w / 2 - frameThick / 2, 0, 0]} castShadow>
            <boxGeometry args={[frameThick, h, frameDepth]} />
            <meshStandardMaterial color={frameCol} roughness={0.56} />
          </mesh>
          <mesh position={[0, h / 2 - frameThick / 2, 0]} castShadow>
            <boxGeometry args={[w + 0.08, frameThick, frameDepth + 0.01]} />
            <meshStandardMaterial color={frameCol} roughness={0.56} />
          </mesh>
          {/* Bottom sill (deeper overhang for casement) */}
          <mesh position={[0, -h / 2 + frameThick / 2, 0]} castShadow>
            <boxGeometry
              args={[w + (isFull ? 0.06 : 0.14), frameThick * (isFull ? 1.0 : 1.25), frameDepth + (isFull ? 0.02 : 0.1)]}
            />
            <meshStandardMaterial color={frameCol} roughness={0.55} />
          </mesh>
          {/* Glass pane */}
          <mesh>
            <boxGeometry args={[w - frameThick * 1.6, h - frameThick * 1.6, 0.022]} />
            <meshStandardMaterial {...glassProps} />
          </mesh>
          {/* Center vertical muntin */}
          <mesh>
            <boxGeometry args={[0.032, h - frameThick, 0.04]} />
            <meshStandardMaterial color={frameCol} roughness={0.56} />
          </mesh>
          {/* Horizontal muntin bar */}
          {!isFull && (
            <mesh position={[0, h * 0.06, 0]}>
              <boxGeometry args={[w - frameThick, 0.028, 0.04]} />
              <meshStandardMaterial color={frameCol} roughness={0.56} />
            </mesh>
          )}
        </group>
      );
    };

    return (
      <group
        position={[opening.offsetAlongWall, centerY, 0]}
        onClick={onClick}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
      >
        {renderContent()}
      </group>
    );
  }
);
OpeningMesh.displayName = 'OpeningMesh';

const FenceSegmentMesh: React.FC<{
  wall: WallSegment;
  isSelected: boolean;
  isDelHover: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
}> = React.memo(({ wall, isSelected, isDelHover, onClick, onPointerOver, onPointerOut }) => {
  const info = getWallGeometryInfo(wall);
  const h = getWallHeight(wall);
  const mat = getFinishMaterial(wall.frontFinishId, wall.frontCustomColor, 1, 1);

  const color = isDelHover
    ? DELETE_HIGHLIGHT_COLOR
    : isSelected
      ? SELECT_HIGHLIGHT_COLOR
      : mat.color;

  const isIron = wall.frontFinishId.includes('iron');
  const isGlass = wall.frontFinishId.includes('glass');
  const isModern = wall.frontFinishId.includes('modern') || wall.frontFinishId.includes('slat');

  const postCount = Math.max(2, Math.round(info.length) + 1);
  const posts = [];
  for (let i = 0; i < postCount; i++) {
    posts.push((i / (postCount - 1)) * info.length);
  }

  const picketSpacing = isIron ? 0.16 : 0.2;
  const picketCount = Math.max(2, Math.floor(info.length / picketSpacing));
  const pickets = [];
  for (let i = 1; i < picketCount; i++) {
    pickets.push((i / picketCount) * info.length);
  }

  return (
    <group
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Posts with subtle cap */}
      {posts.map((u, idx) => (
        <group key={idx} position={[u, 0, 0]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.11, h + 0.06, 0.11]} />
            <meshStandardMaterial
              color={color}
              roughness={isIron ? 0.38 : mat.roughness}
              metalness={isIron ? 0.78 : 0.05}
            />
          </mesh>
          <mesh position={[0, h + 0.055, 0]} castShadow>
            <boxGeometry args={[0.14, 0.04, 0.14]} />
            <meshStandardMaterial
              color={color}
              roughness={isIron ? 0.35 : 0.55}
              metalness={isIron ? 0.8 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Top & bottom rails */}
      <mesh position={[info.length / 2, h - 0.1, 0]} castShadow>
        <boxGeometry args={[info.length, 0.055, FENCE_THICKNESS * 0.7]} />
        <meshStandardMaterial
          color={color}
          roughness={isIron ? 0.35 : mat.roughness}
          metalness={isIron ? 0.78 : 0}
        />
      </mesh>
      <mesh position={[info.length / 2, 0.16, 0]} castShadow>
        <boxGeometry args={[info.length, 0.055, FENCE_THICKNESS * 0.7]} />
        <meshStandardMaterial
          color={color}
          roughness={isIron ? 0.35 : mat.roughness}
          metalness={isIron ? 0.78 : 0}
        />
      </mesh>

      {isGlass ? (
        <mesh position={[info.length / 2, h * 0.52, 0]}>
          <boxGeometry args={[Math.max(0.1, info.length - 0.12), h * 0.72, 0.025]} />
          <meshStandardMaterial
            color="#c2e8f7"
            transparent
            opacity={0.45}
            roughness={0.08}
            metalness={0.2}
          />
        </mesh>
      ) : isModern ? (
        /* Horizontal modern slats */
        [0.34, 0.54, 0.74, 0.92].map((frac, idx) => (
          <mesh key={idx} position={[info.length / 2, h * frac, 0]} castShadow>
            <boxGeometry args={[info.length, 0.1, 0.038]} />
            <meshStandardMaterial
              map={mat.map}
              color={color}
              roughness={mat.roughness}
            />
          </mesh>
        ))
      ) : (
        /* Vertical pickets / wrought iron balusters */
        pickets.map((u, idx) => (
          <mesh key={idx} position={[u, h * 0.5, 0]} castShadow>
            <boxGeometry
              args={[
                isIron ? 0.025 : 0.08,
                h * (isIron ? 0.85 : 0.88),
                isIron ? 0.025 : 0.03,
              ]}
            />
            <meshStandardMaterial
              color={color}
              roughness={isIron ? 0.35 : mat.roughness}
              metalness={isIron ? 0.8 : 0}
            />
          </mesh>
        ))
      )}
    </group>
  );
});
FenceSegmentMesh.displayName = 'FenceSegmentMesh';

const WallSegmentGroup: React.FC<{
  wall: WallSegment;
  openings: Opening[];
  foundationHeight: number;
  floorCentroid: { x: number; z: number };
  isActiveFloor: boolean;
  wallVisibility: 'up' | 'cutaway' | 'down';
  isNight: boolean;
  activeTool: string;
  isSelected: boolean;
  isDelHover: boolean;
  hoveredEntity: ReturnType<typeof useSceneHover>['hoveredEntity'];
  selectedEntity: ReturnType<typeof useLotStore.getState>['selectedEntity'];
  setHoveredEntity: ReturnType<typeof useSceneHover>['setHoveredEntity'];
  onWallClick: (wall: WallSegment, side: WallSide, e: ThreeEvent<MouseEvent>) => void;
  onOpeningClick: (opening: Opening, e: ThreeEvent<MouseEvent>) => void;
}> = ({
  wall,
  openings,
  foundationHeight,
  floorCentroid,
  isActiveFloor,
  wallVisibility,
  isNight,
  activeTool,
  isSelected,
  isDelHover,
  hoveredEntity,
  selectedEntity,
  setHoveredEntity,
  onWallClick,
  onOpeningClick,
}) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const fullGroupRef = useRef<THREE.Group | null>(null);
  const lowTrimRef = useRef<THREE.Mesh | null>(null);
  const cutawayScaleRef = useRef(1);

  const info = useMemo(() => getWallGeometryInfo(wall), [wall]);
  const fullHeight = getWallHeight(wall);
  const baseY = floorToWorldY(wall.floor, foundationHeight);

  const rects = useMemo(
    () =>
      wall.kind === 'fence'
        ? []
        : splitWallWithOpenings(wall, openings, fullHeight),
    [wall, openings, fullHeight]
  );

  // Build geometries for each solid wall sub-rectangle
  const rectGeometries = useMemo(
    () => rects.map((r) => createWallRectGeometry(r, WALL_THICKNESS)),
    [rects]
  );

  // Dispose geometries cleanly on change
  React.useEffect(() => {
    return () => {
      rectGeometries.forEach((g) => g.dispose());
    };
  }, [rectGeometries]);

  const frontMat = useMemo(() => {
    const base = getFinishMaterial(wall.frontFinishId, wall.frontCustomColor, 1, 1);
    const m = base.clone();
    m.color = new THREE.Color(
      isDelHover
        ? DELETE_HIGHLIGHT_COLOR
        : isSelected
          ? SELECT_HIGHLIGHT_COLOR
          : base.color
    );
    return m;
  }, [wall.frontFinishId, wall.frontCustomColor, isDelHover, isSelected]);

  const backMat = useMemo(() => {
    const base = getFinishMaterial(wall.backFinishId, wall.backCustomColor, 1, 1);
    const m = base.clone();
    m.color = new THREE.Color(
      isDelHover
        ? DELETE_HIGHLIGHT_COLOR
        : isSelected
          ? SELECT_HIGHLIGHT_COLOR
          : base.color
    );
    return m;
  }, [wall.backFinishId, wall.backCustomColor, isDelHover, isSelected]);

  const capMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: isDelHover
          ? DELETE_HIGHLIGHT_COLOR
          : isSelected
            ? SELECT_HIGHLIGHT_COLOR
            : '#e8e4dc',
        roughness: 0.78,
      }),
    [isDelHover, isSelected]
  );

  // BoxGeometry 6 material slots: [+X, -X, +Y, -Y, +Z (front), -Z (back)]
  const boxMaterials = useMemo(
    () => [capMat, capMat, capMat, capMat, frontMat, backMat],
    [capMat, frontMat, backMat]
  );

  React.useEffect(() => {
    return () => {
      frontMat.dispose();
      backMat.dispose();
      capMat.dispose();
    };
  }, [frontMat, backMat, capMat]);

  // Smooth Sims 4 cutaway evaluation every frame
  useFrame((_, rawDelta) => {
    if (wall.kind === 'fence') return;
    let targetFrac = 1.0;

    if (isActiveFloor) {
      if (wallVisibility === 'down') {
        targetFrac = DOWN_HEIGHT / fullHeight;
      } else if (
        isWallCutaway(wall, floorCentroid, camera.position.x, camera.position.z, wallVisibility)
      ) {
        targetFrac = CUTAWAY_HEIGHT / fullHeight;
      }
    }

    const dt = Math.min(rawDelta, 0.05);
    const alpha = 1 - Math.exp(-12 * dt);
    const prev = cutawayScaleRef.current;
    const next = THREE.MathUtils.lerp(prev, targetFrac, alpha);
    cutawayScaleRef.current = Math.abs(next - targetFrac) < 0.004 ? targetFrac : next;

    if (fullGroupRef.current) {
      const showFull = cutawayScaleRef.current > 0.32;
      fullGroupRef.current.scale.y = cutawayScaleRef.current;
      fullGroupRef.current.visible = showFull;
    }
    if (lowTrimRef.current) {
      lowTrimRef.current.visible = cutawayScaleRef.current <= 0.35;
    }
  });

  if (info.length < 0.05) return null;

  const canInteractWall =
    activeTool === 'select' ||
    activeTool === 'wall_paint' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer';

  const getHitSide = (e: ThreeEvent<MouseEvent>): WallSide => {
    const n = e.face?.normal;
    if (n && n.z < -0.5) return 'back';
    return 'front';
  };

  return (
    <group
      ref={groupRef}
      position={[wall.x1 - LOT_HALF, baseY, wall.z1 - LOT_HALF]}
      rotation={[0, info.meshRotationY, 0]}
    >
      {wall.kind === 'fence' ? (
        <FenceSegmentMesh
          wall={wall}
          isSelected={isSelected}
          isDelHover={isDelHover}
          onClick={(e) => {
            if (!canInteractWall) return;
            e.stopPropagation();
            onWallClick(wall, 'front', e);
          }}
          onPointerOver={(e) => {
            if (!canInteractWall) return;
            e.stopPropagation();
            setHoveredEntity({ type: 'wall', id: wall.id });
          }}
          onPointerOut={() => {
            if (isEntityMatch(hoveredEntity, 'wall', wall.id)) {
              setHoveredEntity(null);
            }
          }}
        />
      ) : (
        <>
          {/* Full / Cutaway scaled solid wall sub-rectangles + openings */}
          <group ref={fullGroupRef}>
            {rects.map((rect, i) => (
              <mesh
                key={i}
                geometry={rectGeometries[i]}
                material={boxMaterials}
                position={[rect.centerU, rect.centerV, 0]}
                castShadow
                receiveShadow
                onClick={(e) => {
                  if (!canInteractWall) return;
                  e.stopPropagation();
                  onWallClick(wall, getHitSide(e), e);
                }}
                onPointerOver={(e) => {
                  if (!canInteractWall) return;
                  e.stopPropagation();
                  setHoveredEntity({ type: 'wall', id: wall.id });
                }}
                onPointerOut={() => {
                  if (isEntityMatch(hoveredEntity, 'wall', wall.id)) {
                    setHoveredEntity(null);
                  }
                }}
              />
            ))}

            {/* Doors, double doors, archways, and windows placed inside exact cutouts */}
            {openings.map((op) => {
              const opSelected = isEntityMatch(selectedEntity, 'opening', op.id);
              const opDelHover =
                activeTool === 'sledgehammer' &&
                isEntityMatch(hoveredEntity, 'opening', op.id);

              return (
                <OpeningMesh
                  key={op.id}
                  opening={op}
                  isNight={isNight}
                  isSelected={opSelected}
                  isDelHover={opDelHover}
                  onClick={(e) => {
                    if (!canInteractWall) return;
                    e.stopPropagation();
                    onOpeningClick(op, e);
                  }}
                  onPointerOver={(e) => {
                    if (!canInteractWall) return;
                    e.stopPropagation();
                    setHoveredEntity({ type: 'opening', id: op.id });
                  }}
                  onPointerOut={() => {
                    if (isEntityMatch(hoveredEntity, 'opening', op.id)) {
                      setHoveredEntity(null);
                    }
                  }}
                />
              );
            })}
          </group>

          {/* Crisp low outline trim when dropped in cutaway or down mode */}
          <mesh
            ref={lowTrimRef}
            position={[info.length / 2, DOWN_HEIGHT / 2, 0]}
            visible={false}
            receiveShadow
            onClick={(e) => {
              if (!canInteractWall) return;
              e.stopPropagation();
              onWallClick(wall, getHitSide(e), e);
            }}
          >
            <boxGeometry args={[info.length + WALL_THICKNESS * 0.6, DOWN_HEIGHT, WALL_THICKNESS + 0.01]} />
            <meshStandardMaterial
              color={
                isDelHover
                  ? DELETE_HIGHLIGHT_COLOR
                  : isSelected
                    ? SELECT_HIGHLIGHT_COLOR
                    : '#d6d1c8'
              }
              roughness={0.82}
            />
          </mesh>
        </>
      )}
    </group>
  );
};

export const WallSystem: React.FC = () => {
  const walls = useLotStore((s) => s.lot.walls);
  const openings = useLotStore((s) => s.lot.openings);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const wallVisibility = useLotStore((s) => s.wallVisibility);
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);
  const selectedFinishId = useLotStore((s) => s.selectedFinishId);
  const selectedCustomColor = useLotStore((s) => s.selectedCustomColor);

  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const updateWallFinish = useLotStore((s) => s.updateWallFinish);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);

  const { hoveredEntity, setHoveredEntity } = useSceneHover();
  const isNight = lightingPreset === 'night' || lightingPreset === 'sunset';

  const visibleWalls = useMemo(
    () => walls.filter((w) => w.floor <= activeFloor),
    [walls, activeFloor]
  );

  // Map wallId -> Opening[]
  const openingsByWall = useMemo(() => {
    const map = new Map<string, Opening[]>();
    for (const op of openings) {
      let arr = map.get(op.wallId);
      if (!arr) {
        arr = [];
        map.set(op.wallId, arr);
      }
      arr.push(op);
    }
    return map;
  }, [openings]);

  // Compute centroid of solid walls on activeFloor for smart Sims 4 cutaway
  const floorCentroid = useMemo(
    () => computeFloorCentroid(visibleWalls, activeFloor),
    [visibleWalls, activeFloor]
  );

  const handleWallClick = (
    wall: WallSegment,
    side: WallSide,
    _e: ThreeEvent<MouseEvent>
  ) => {
    if (activeTool === 'sledgehammer') {
      deleteEntity('wall', wall.id);
    } else if (activeTool === 'eyedropper') {
      eyedropperPick({ type: 'wall', id: wall.id, wallSide: side });
    } else if (activeTool === 'wall_paint') {
      updateWallFinish(
        wall.id,
        wall.kind === 'fence' ? 'both' : side,
        selectedFinishId,
        selectedCustomColor ?? undefined
      );
    } else {
      setSelectedEntity({ type: 'wall', id: wall.id });
    }
  };

  const handleOpeningClick = (opening: Opening, _e: ThreeEvent<MouseEvent>) => {
    if (activeTool === 'sledgehammer') {
      deleteEntity('opening', opening.id);
    } else if (activeTool === 'eyedropper') {
      eyedropperPick({ type: 'opening', id: opening.id });
    } else {
      setSelectedEntity({ type: 'opening', id: opening.id });
    }
  };

  return (
    <group name="wall-system">
      {visibleWalls.map((wall) => (
        <WallSegmentGroup
          key={wall.id}
          wall={wall}
          openings={openingsByWall.get(wall.id) ?? []}
          foundationHeight={foundationHeight}
          floorCentroid={floorCentroid}
          isActiveFloor={wall.floor === activeFloor}
          wallVisibility={wallVisibility}
          isNight={isNight}
          activeTool={activeTool}
          isSelected={isEntityMatch(selectedEntity, 'wall', wall.id)}
          isDelHover={
            activeTool === 'sledgehammer' &&
            isEntityMatch(hoveredEntity, 'wall', wall.id)
          }
          hoveredEntity={hoveredEntity}
          selectedEntity={selectedEntity}
          setHoveredEntity={setHoveredEntity}
          onWallClick={handleWallClick}
          onOpeningClick={handleOpeningClick}
        />
      ))}
    </group>
  );
};
