import React, { useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { PlacedItem } from '../types/lot';
import { getCatalogItem } from '../data/catalog';
import { BuilderProps } from './builders/types';
import { buildSeatingTablesBeds } from './builders/seatingTablesBeds';
import { buildKitchenBathStorage } from './builders/kitchenBathStorage';
import { buildLightingDecorElec } from './builders/lightingDecorElec';
import { buildPlantsOutdoorPool } from './builders/plantsOutdoorPool';

export interface FurnitureMeshProps {
  item: PlacedItem;
  isSelected?: boolean;
  isHovered?: boolean;
  isGhost?: boolean;
  ghostValid?: boolean;
  isNight?: boolean;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

export const FurnitureMesh: React.FC<FurnitureMeshProps> = ({
  item,
  isSelected = false,
  isHovered = false,
  isGhost = false,
  ghostValid = true,
  isNight = false,
  onClick,
  onPointerOver,
  onPointerOut,
}) => {
  const def = getCatalogItem(item.catalogId);

  const builderProps: BuilderProps = useMemo(() => {
    const swatch =
      def?.swatches.find((s) => s.id === item.swatchId) ?? def?.swatches[0];
    const primary = item.customColor || swatch?.primary || '#c8b8a2';
    const secondary = swatch?.secondary || '#8f7d6a';
    const accent = swatch?.accent || '#c8a65a';
    const roughness = swatch?.roughness ?? 0.65;
    const metalness = swatch?.metalness ?? 0.04;
    const ghostColor = ghostValid ? '#22c55e' : '#ef4444';
    const isLight = Boolean(def?.isLight);
    // Warm glow when turned on at night, or explicitly switched on
    const lightActive =
      isLight &&
      item.lightOn !== false &&
      (isNight || item.lightOn === true);

    return {
      item,
      primary,
      secondary,
      accent,
      roughness,
      metalness,
      isGhost,
      ghostColor,
      lightActive,
      lightColor: def?.lightColor ?? '#ffdca8',
      lightIntensity: def?.lightIntensity ?? 1.8,
    };
  }, [def, item, isGhost, ghostValid, isNight]);

  const content =
    buildSeatingTablesBeds(builderProps) ??
    buildKitchenBathStorage(builderProps) ??
    buildLightingDecorElec(builderProps) ??
    buildPlantsOutdoorPool(builderProps) ?? (
      // Safe fallback for any unrecognized catalog ID
      <group>
        <mesh position={[0, (def?.height ?? 0.6) / 2, 0]} castShadow={!isGhost}>
          <boxGeometry
            args={[
              def?.footprint.w ?? 0.6,
              def?.height ?? 0.6,
              def?.footprint.d ?? 0.6,
            ]}
          />
          <meshStandardMaterial
            color={isGhost ? builderProps.ghostColor : builderProps.primary}
            transparent={isGhost}
            opacity={isGhost ? 0.48 : 1}
            roughness={0.6}
          />
        </mesh>
      </group>
    );

  const fw = def?.footprint.w ?? 0.8;
  const fd = def?.footprint.d ?? 0.8;
  const ringRadius = Math.max(fw, fd) * 0.56 + 0.08;
  const showBaseRing = !isGhost && (isSelected || isHovered) && def?.placement !== 'wall' && def?.placement !== 'ceiling';

  return (
    <group
      name={`furniture-${item.catalogId}`}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {content}

      {showBaseRing && (
        <mesh
          position={[0, 0.018, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={4}
        >
          <ringGeometry args={[ringRadius - 0.04, ringRadius + 0.025, 36]} />
          <meshBasicMaterial
            color={isSelected ? '#38bdf8' : '#fef08a'}
            transparent
            opacity={isSelected ? 0.88 : 0.65}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

export default FurnitureMesh;
