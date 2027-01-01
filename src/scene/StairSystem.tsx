import React from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { useLotStore } from '../store/useLotStore';
import { LOT_HALF, StairElement, WALL_HEIGHT } from '../types/lot';
import { floorToWorldY } from '../engine/grid';
import {
  DELETE_HIGHLIGHT_COLOR,
  getOpeningColors,
  isEntityMatch,
  SELECT_HIGHLIGHT_COLOR,
  useSceneHover,
} from './sceneHelpers';

export const StairGeometryMesh: React.FC<{
  stair: Pick<StairElement, 'style' | 'width' | 'swatchId' | 'customColor'>;
  isSelected?: boolean;
  isDelHover?: boolean;
  isGhost?: boolean;
}> = ({ stair, isSelected = false, isDelHover = false, isGhost = false }) => {
  const colors = getOpeningColors(stair.swatchId, stair.customColor);
  const treadCol = isDelHover
    ? DELETE_HIGHLIGHT_COLOR
    : isSelected
      ? SELECT_HIGHLIGHT_COLOR
      : colors.primary;
  const railCol = isDelHover
    ? DELETE_HIGHLIGHT_COLOR
    : isSelected
      ? '#bbf7d0'
      : colors.secondary;

  const w = Math.max(1, Math.round(stair.width));
  const opacity = isGhost ? 0.55 : 1;
  const transparent = isGhost;

  if (stair.style === 'l_shaped') {
    const halfRise = WALL_HEIGHT * 0.5;
    const stepsPerRun = 7;
    const stepH = halfRise / stepsPerRun;
    const runLen = w; // Each run spans `w` tiles into a (w+1) x (w+1) corner landing
    const stepD = runLen / stepsPerRun;

    const firstSteps = [];
    for (let i = 0; i < stepsPerRun; i++) {
      firstSteps.push({
        y: (i + 0.5) * stepH,
        z: i * stepD + stepD / 2,
        h: (i + 1) * stepH,
      });
    }

    const secondSteps = [];
    for (let i = 0; i < stepsPerRun; i++) {
      secondSteps.push({
        x: w + i * stepD + stepD / 2,
        y: halfRise + (i + 0.5) * stepH,
        z: w + w / 2,
      });
    }

    return (
      <group>
        {/* Lower run along +Z */}
        {firstSteps.map((s, i) => (
          <mesh key={`f_${i}`} position={[w / 2, s.h / 2, s.z]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.04, s.h, stepD + 0.02]} />
            <meshStandardMaterial
              color={treadCol}
              roughness={0.58}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        ))}

        {/* Square corner landing */}
        <mesh position={[w / 2, halfRise - 0.1, w + 0.5]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.2, 1.0]} />
          <meshStandardMaterial
            color={treadCol}
            roughness={0.55}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>

        {/* Upper run turning +X */}
        {secondSteps.map((s, i) => (
          <mesh key={`s_${i}`} position={[s.x, s.y, s.z - 0.5]} castShadow receiveShadow>
            <boxGeometry args={[stepD + 0.02, stepH * 0.9, w - 0.04]} />
            <meshStandardMaterial
              color={treadCol}
              roughness={0.58}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        ))}

        {/* Landing support posts */}
        <mesh position={[0.1, halfRise / 2, w + 0.9]} castShadow>
          <boxGeometry args={[0.12, halfRise, 0.12]} />
          <meshStandardMaterial
            color={railCol}
            roughness={0.55}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>
        <mesh position={[w - 0.1, halfRise / 2, w + 0.9]} castShadow>
          <boxGeometry args={[0.12, halfRise, 0.12]} />
          <meshStandardMaterial
            color={railCol}
            roughness={0.55}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>

        {/* Simple outer handrails */}
        <mesh position={[0.06, halfRise * 0.5 + 0.85, runLen * 0.5]} rotation={[Math.atan2(halfRise, runLen), 0, 0]} castShadow>
          <boxGeometry args={[0.06, 0.06, Math.hypot(runLen, halfRise) + 0.1]} />
          <meshStandardMaterial
            color={railCol}
            roughness={0.45}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>
        <mesh position={[w + runLen * 0.5, halfRise * 1.5 + 0.85, w + 0.06]} rotation={[0, 0, Math.atan2(halfRise, runLen)]} castShadow>
          <boxGeometry args={[Math.hypot(runLen, halfRise) + 0.1, 0.06, 0.06]} />
          <meshStandardMaterial
            color={railCol}
            roughness={0.45}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>
      </group>
    );
  }

  // Straight stair: width w tiles x length 3 tiles along local +Z
  const numSteps = 13;
  const totalLen = 3.0;
  const stepH = WALL_HEIGHT / numSteps;
  const stepD = totalLen / numSteps;
  const slopeAngle = Math.atan2(WALL_HEIGHT, totalLen);
  const slopeLen = Math.hypot(totalLen, WALL_HEIGHT);

  const steps = [];
  for (let i = 0; i < numSteps; i++) {
    steps.push({
      y: (i + 0.5) * stepH,
      z: (i + 0.5) * stepD,
      riserH: (i + 1) * stepH,
    });
  }

  const railOffsets = [0.05, w - 0.05];

  return (
    <group>
      {/* Solid stepped riser mass + slightly overhanging treads */}
      {steps.map((s, i) => (
        <group key={i}>
          <mesh position={[w / 2, s.riserH / 2, s.z]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.08, s.riserH, stepD]} />
            <meshStandardMaterial
              color={railCol}
              roughness={0.68}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[w / 2, s.riserH - 0.025, s.z - 0.015]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.02, 0.05, stepD + 0.04]} />
            <meshStandardMaterial
              color={treadCol}
              roughness={0.52}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>
      ))}

      {/* Side stringers, handrails, newel posts, and balusters */}
      {railOffsets.map((rx, idx) => (
        <group key={idx} position={[rx, 0, 0]}>
          {/* Stringer beam */}
          <mesh
            position={[0, WALL_HEIGHT / 2 - 0.08, totalLen / 2]}
            rotation={[-slopeAngle, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.18, slopeLen + 0.12]} />
            <meshStandardMaterial
              color={railCol}
              roughness={0.55}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>

          {/* Top handrail */}
          <mesh
            position={[0, WALL_HEIGHT / 2 + 0.88, totalLen / 2]}
            rotation={[-slopeAngle, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.065, 0.055, slopeLen + 0.15]} />
            <meshStandardMaterial
              color={treadCol}
              roughness={0.42}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>

          {/* Bottom & top newel posts */}
          <mesh position={[0, 0.52, 0.06]} castShadow>
            <boxGeometry args={[0.095, 1.04, 0.095]} />
            <meshStandardMaterial
              color={railCol}
              roughness={0.48}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, WALL_HEIGHT + 0.45, totalLen - 0.06]} castShadow>
            <boxGeometry args={[0.095, 1.04, 0.095]} />
            <meshStandardMaterial
              color={railCol}
              roughness={0.48}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>

          {/* Balusters */}
          {[0.18, 0.34, 0.5, 0.66, 0.82].map((t, bi) => (
            <mesh
              key={bi}
              position={[0, t * WALL_HEIGHT + 0.44, t * totalLen]}
              castShadow
            >
              <cylinderGeometry args={[0.018, 0.018, 0.88, 6]} />
              <meshStandardMaterial
                color={railCol}
                roughness={0.45}
                transparent={transparent}
                opacity={opacity}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

export const StairSystem: React.FC = () => {
  const stairs = useLotStore((s) => s.lot.stairs);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);

  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);
  const { hoveredEntity, setHoveredEntity } = useSceneHover();

  const visibleStairs = stairs.filter((s) => s.floor <= activeFloor);
  if (visibleStairs.length === 0) return null;

  const canInteract =
    activeTool === 'select' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer';

  return (
    <group name="stair-system">
      {visibleStairs.map((stair) => {
        const y = floorToWorldY(stair.floor, foundationHeight);
        const isSelected = isEntityMatch(selectedEntity, 'stair', stair.id);
        const isDelHover =
          activeTool === 'sledgehammer' &&
          isEntityMatch(hoveredEntity, 'stair', stair.id);

        return (
          <group
            key={stair.id}
            position={[stair.x - LOT_HALF, y, stair.z - LOT_HALF]}
            rotation={[0, stair.rotation, 0]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!canInteract) return;
              e.stopPropagation();
              if (activeTool === 'sledgehammer') {
                deleteEntity('stair', stair.id);
              } else if (activeTool === 'eyedropper') {
                eyedropperPick({ type: 'stair', id: stair.id });
              } else {
                setSelectedEntity({ type: 'stair', id: stair.id });
              }
            }}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!canInteract) return;
              e.stopPropagation();
              setHoveredEntity({ type: 'stair', id: stair.id });
            }}
            onPointerOut={() => {
              if (isEntityMatch(hoveredEntity, 'stair', stair.id)) {
                setHoveredEntity(null);
              }
            }}
          >
            <StairGeometryMesh
              stair={stair}
              isSelected={isSelected}
              isDelHover={isDelHover}
            />
          </group>
        );
      })}
    </group>
  );
};
