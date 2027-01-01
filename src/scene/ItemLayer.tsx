import React, { useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import {
  FloorLevel,
  LOT_HALF,
  PlacedItem,
  WallSegment,
  WallVisibilityMode,
} from '../types/lot';
import { floorToWorldY } from '../engine/grid';
import { getCatalogItem } from '../data/catalog';
import { FurnitureMesh } from '../catalog/FurnitureMesh';
import {
  computeFloorCentroid,
  DELETE_HIGHLIGHT_COLOR,
  isEntityMatch,
  isWallCutaway,
  useSceneHover,
} from './sceneHelpers';

interface ItemGroupProps {
  item: PlacedItem;
  hostWall: WallSegment | null;
  floorCentroid: { x: number; z: number };
  activeFloor: FloorLevel;
  wallVisibility: WallVisibilityMode;
  worldX: number;
  worldY: number;
  worldZ: number;
  isSelected: boolean;
  isHovered: boolean;
  isDelHover: boolean;
  isNight: boolean;
  canInteract: boolean;
  onPointerDown: (item: PlacedItem, e: ThreeEvent<PointerEvent>) => void;
  onDoubleClick: (item: PlacedItem, e: ThreeEvent<MouseEvent>) => void;
  onClick: (item: PlacedItem, e: ThreeEvent<MouseEvent>) => void;
  onPointerOver: (item: PlacedItem, e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: (item: PlacedItem) => void;
}

const ItemNode: React.FC<ItemGroupProps> = React.memo(
  ({
    item,
    hostWall,
    floorCentroid,
    activeFloor,
    wallVisibility,
    worldX,
    worldY,
    worldZ,
    isSelected,
    isHovered,
    isDelHover,
    isNight,
    onPointerDown,
    onDoubleClick,
    onClick,
    onPointerOver,
    onPointerOut,
  }) => {
    const groupRef = useRef<THREE.Group | null>(null);
    const { camera } = useThree();
    const def = getCatalogItem(item.catalogId);
    const fw = def?.footprint.w ?? 0.8;
    const fd = def?.footprint.d ?? 0.8;
    const fh = def?.height ?? 0.9;

    // Hide wall-mounted items (curtains, art, sconces, mirrors, TVs) whenever their host wall drops
    useFrame(() => {
      if (!groupRef.current) return;
      if (hostWall && hostWall.floor === activeFloor) {
        const dropped = isWallCutaway(
          hostWall,
          floorCentroid,
          camera.position.x,
          camera.position.z,
          wallVisibility
        );
        groupRef.current.visible = !dropped;
      } else if (!groupRef.current.visible) {
        groupRef.current.visible = true;
      }
    });

    return (
      <group
        ref={groupRef}
        position={[worldX, worldY, worldZ]}
        rotation={[0, item.rotation, 0]}
        onPointerDown={(e) => onPointerDown(item, e)}
        onDoubleClick={(e) => onDoubleClick(item, e)}
      >
        <FurnitureMesh
          item={item}
          isSelected={isSelected}
          isHovered={isHovered}
          isNight={isNight}
          onClick={(e: ThreeEvent<MouseEvent>) => onClick(item, e)}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => onPointerOver(item, e)}
          onPointerOut={() => onPointerOut(item)}
        />

        {/* Clear red highlight box when hovered in sledgehammer mode */}
        {isDelHover && (
          <mesh position={[0, fh / 2, 0]}>
            <boxGeometry args={[fw + 0.12, fh + 0.08, fd + 0.12]} />
            <meshBasicMaterial
              color={DELETE_HIGHLIGHT_COLOR}
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    );
  }
);
ItemNode.displayName = 'ItemNode';

export const ItemLayer: React.FC = () => {
  const items = useLotStore((s) => s.lot.items);
  const walls = useLotStore((s) => s.lot.walls);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const wallVisibility = useLotStore((s) => s.wallVisibility);
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);

  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);
  const toggleItemLight = useLotStore((s) => s.toggleItemLight);
  const {
    hoveredEntity,
    setHoveredEntity,
    draggingItemId,
    setDraggingItemId,
    setIsToolDragging,
  } = useSceneHover();

  const isNight = lightingPreset === 'night' || lightingPreset === 'sunset';

  const visibleItems = useMemo(
    () => items.filter((item) => item.floor <= activeFloor),
    [items, activeFloor]
  );

  const wallMap = useMemo(() => {
    const map = new Map<string, WallSegment>();
    for (const w of walls) {
      map.set(w.id, w);
    }
    return map;
  }, [walls]);

  const floorCentroid = useMemo(
    () => computeFloorCentroid(walls, activeFloor),
    [walls, activeFloor]
  );

  if (visibleItems.length === 0) return null;

  const canInteract =
    activeTool === 'select' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer';

  const handleClick = (item: PlacedItem, e: ThreeEvent<MouseEvent>) => {
    if (!canInteract) return;
    e.stopPropagation();

    if (activeTool === 'sledgehammer') {
      deleteEntity('item', item.id);
      return;
    }
    if (activeTool === 'eyedropper') {
      eyedropperPick({ type: 'item', id: item.id });
      return;
    }

    setSelectedEntity({ type: 'item', id: item.id });
  };

  const handleDoubleClick = (item: PlacedItem, e: ThreeEvent<MouseEvent>) => {
    if (activeTool !== 'select') return;
    const def = getCatalogItem(item.catalogId);
    if (def?.isLight) {
      e.stopPropagation();
      toggleItemLight(item.id);
    }
  };

  const handlePointerDown = (item: PlacedItem, e: ThreeEvent<PointerEvent>) => {
    if (activeTool !== 'select' || e.button !== 0) return;
    if (isEntityMatch(selectedEntity, 'item', item.id)) {
      e.stopPropagation();
      setDraggingItemId(item.id);
      setIsToolDragging(true);
    }
  };

  const handlePointerOver = (item: PlacedItem, e: ThreeEvent<PointerEvent>) => {
    if (!canInteract) return;
    e.stopPropagation();
    setHoveredEntity({ type: 'item', id: item.id });
  };

  const handlePointerOut = (item: PlacedItem) => {
    if (isEntityMatch(hoveredEntity, 'item', item.id)) {
      setHoveredEntity(null);
    }
  };

  return (
    <group name="item-layer">
      {visibleItems.map((item) => {
        if (draggingItemId === item.id) return null;
        const hostWall = item.wallId ? wallMap.get(item.wallId) ?? null : null;
        const isSelected = isEntityMatch(selectedEntity, 'item', item.id);
        const isHovered = isEntityMatch(hoveredEntity, 'item', item.id);
        const isDelHover = activeTool === 'sledgehammer' && isHovered;

        return (
          <ItemNode
            key={item.id}
            item={item}
            hostWall={hostWall}
            floorCentroid={floorCentroid}
            activeFloor={activeFloor}
            wallVisibility={wallVisibility}
            worldX={item.x - LOT_HALF}
            worldY={floorToWorldY(item.floor, foundationHeight, item.y)}
            worldZ={item.z - LOT_HALF}
            isSelected={isSelected}
            isHovered={isHovered}
            isDelHover={isDelHover}
            isNight={isNight}
            canInteract={canInteract}
            onPointerDown={handlePointerDown}
            onDoubleClick={handleDoubleClick}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          />
        );
      })}
    </group>
  );
};
