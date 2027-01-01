import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import {
  LOT_HALF,
  LOT_SIZE,
  PlacedItem,
  WALL_HEIGHT,
  WALL_THICKNESS,
} from '../types/lot';
import {
  CatalogLookupMap,
  clampToLot,
  floorToWorldY,
  snapToGrid,
  validateItemPlacement,
} from '../engine/grid';
import { sampleTerrainHeight } from '../engine/terrainMath';
import {
  canPlaceOpeningOnWall,
  clampOpeningOffset,
  getWallGeometryInfo,
  getWallLength,
} from '../engine/wallSplit';
import { CATALOG_ITEMS, getCatalogItem } from '../data/catalog';
import { getFinishById } from '../data/finishes';
import { FurnitureMesh } from '../catalog/FurnitureMesh';
import { buildRoofGeometries } from './RoofSystem';
import { StairGeometryMesh } from './StairSystem';
import {
  INVALID_GHOST_COLOR,
  useSceneHover,
  VALID_GHOST_COLOR,
} from './sceneHelpers';

const GridOverlay: React.FC<{ y: number }> = React.memo(({ y }) => {
  const { minorGeo, majorGeo } = useMemo(() => {
    const minorVerts: number[] = [];
    const majorVerts: number[] = [];
    for (let i = 0; i <= LOT_SIZE; i++) {
      const p = i - LOT_HALF;
      const target = i % 4 === 0 ? majorVerts : minorVerts;
      // Line along Z
      target.push(p, 0, -LOT_HALF, p, 0, LOT_HALF);
      // Line along X
      target.push(-LOT_HALF, 0, p, LOT_HALF, 0, p);
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(minorVerts, 3));
    const Mg = new THREE.BufferGeometry();
    Mg.setAttribute('position', new THREE.Float32BufferAttribute(majorVerts, 3));
    return { minorGeo: mg, majorGeo: Mg };
  }, []);

  useEffect(() => {
    return () => {
      minorGeo.dispose();
      majorGeo.dispose();
    };
  }, [minorGeo, majorGeo]);

  return (
    <group position={[0, y, 0]} name="grid-overlay">
      <lineSegments geometry={minorGeo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.18} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={majorGeo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.34} depthWrite={false} />
      </lineSegments>
    </group>
  );
});
GridOverlay.displayName = 'GridOverlay';

interface OpeningHoverState {
  wallId: string;
  x: number;
  z: number;
  rotY: number;
  offsetAlongWall: number;
  valid: boolean;
}

const RoofGhostPreview: React.FC<{
  x: number;
  z: number;
  width: number;
  depth: number;
  y: number;
}> = ({ x, z, width, depth, y }) => {
  const roofConfig = useLotStore((s) => s.roofConfig);
  const { surfaceGeo, gableGeo, fasciaGeo } = useMemo(
    () =>
      buildRoofGeometries({
        width,
        depth,
        style: roofConfig.style,
        pitch: roofConfig.pitch,
        overhang: roofConfig.overhang,
      }),
    [width, depth, roofConfig.style, roofConfig.pitch, roofConfig.overhang]
  );

  useEffect(() => {
    return () => {
      surfaceGeo.dispose();
      gableGeo.dispose();
      fasciaGeo.dispose();
    };
  }, [surfaceGeo, gableGeo, fasciaGeo]);

  return (
    <group position={[x + width / 2 - LOT_HALF, y, z + depth / 2 - LOT_HALF]}>
      <mesh geometry={surfaceGeo}>
        <meshBasicMaterial
          color={VALID_GHOST_COLOR}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {gableGeo.attributes.position.count > 0 && (
        <mesh geometry={gableGeo}>
          <meshBasicMaterial
            color={VALID_GHOST_COLOR}
            transparent
            opacity={0.32}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <mesh geometry={fasciaGeo}>
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.28}
          wireframe
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

export const InteractionLayer: React.FC = () => {
  const lot = useLotStore((s) => s.lot);
  const activeTool = useLotStore((s) => s.activeTool);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const showGrid = useLotStore((s) => s.showGrid);
  const freeMove = useLotStore((s) => s.freeMove);
  const placementRotation = useLotStore((s) => s.placementRotation);
  const selectedCatalogId = useLotStore((s) => s.selectedCatalogId);
  const selectedFinishId = useLotStore((s) => s.selectedFinishId);
  const selectedSwatchId = useLotStore((s) => s.selectedSwatchId);
  const selectedCustomColor = useLotStore((s) => s.selectedCustomColor);
  const selectedEntity = useLotStore((s) => s.selectedEntity);
  const terrainBrush = useLotStore((s) => s.terrainBrush);
  const terrainPaintId = useLotStore((s) => s.terrainPaintId);
  const roofConfig = useLotStore((s) => s.roofConfig);
  const poolConfig = useLotStore((s) => s.poolConfig);
  const openingConfig = useLotStore((s) => s.openingConfig);
  const stairConfig = useLotStore((s) => s.stairConfig);

  const addWall = useLotStore((s) => s.addWall);
  const addRoom = useLotStore((s) => s.addRoom);
  const addOpening = useLotStore((s) => s.addOpening);
  const addRoof = useLotStore((s) => s.addRoof);
  const addPool = useLotStore((s) => s.addPool);
  const addStair = useLotStore((s) => s.addStair);
  const setFloorTile = useLotStore((s) => s.setFloorTile);
  const paintRoomFloor = useLotStore((s) => s.paintRoomFloor);
  const paintRoomWalls = useLotStore((s) => s.paintRoomWalls);
  const sculptTerrain = useLotStore((s) => s.sculptTerrain);
  const paintTerrain = useLotStore((s) => s.paintTerrain);
  const placeItem = useLotStore((s) => s.placeItem);
  const moveItem = useLotStore((s) => s.moveItem);
  const pushHistorySnapshot = useLotStore((s) => s.pushHistorySnapshot);
  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);

  const { setIsToolDragging, draggingItemId, setDraggingItemId } = useSceneHover();

  const [cursorGrid, setCursorGrid] = useState<{ x: number; z: number } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; z: number } | null>(null);
  const [wallHeightOffset, setWallHeightOffset] = useState(0);
  const [altHeld, setAltHeld] = useState(false);

  const isStrokeActiveRef = useRef(false);
  const lastPaintedTileRef = useRef<string | null>(null);

  const floorBaseY = floorToWorldY(activeFloor, lot.foundationHeight);

  // Build catalog lookup map for placement validation
  const catalogLookup = useMemo<CatalogLookupMap>(() => {
    const map: CatalogLookupMap = {};
    for (const item of CATALOG_ITEMS) {
      map[item.id] = item;
    }
    return map;
  }, []);

  // Reset transient drag/offset states when tool changes
  useEffect(() => {
    setDragStart(null);
    setDraggingItemId(null);
    setIsToolDragging(false);
    isStrokeActiveRef.current = false;
    lastPaintedTileRef.current = null;
  }, [activeTool, activeFloor, setIsToolDragging, setDraggingItemId]);

  // Wall height adjust ([ / ]) & Alt free-move tracking (global shortcuts live in App.tsx)
  useEffect(() => {
    const isEditable = (t: EventTarget | null) => {
      if (!(t instanceof HTMLElement)) return false;
      const tag = t.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true);
      if (isEditable(e.target)) return;

      if (e.key === '[') {
        setWallHeightOffset((v) => Math.max(-1.0, +(v - 0.1).toFixed(2)));
      } else if (e.key === ']') {
        setWallHeightOffset((v) => Math.min(1.0, +(v + 0.1).toFixed(2)));
      } else if (e.key === 'Escape') {
        setDragStart(null);
        setDraggingItemId(null);
        setIsToolDragging(false);
        isStrokeActiveRef.current = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setIsToolDragging, setDraggingItemId]);

  const toGridCoords = (pt: THREE.Vector3) => ({
    x: clampToLot(pt.x + LOT_HALF),
    z: clampToLot(pt.z + LOT_HALF),
  });

  // Compute nearest wall snap for door/window placement ghost
  const openingHover = useMemo<OpeningHoverState | null>(() => {
    if ((activeTool !== 'door' && activeTool !== 'window') || !cursorGrid) {
      return null;
    }
    let best: OpeningHoverState | null = null;
    let bestDist = 1.2;

    for (const wall of lot.walls) {
      if (wall.floor !== activeFloor || wall.kind !== 'wall') continue;
      const len = getWallLength(wall);
      if (len < openingConfig.width + 0.16) continue;

      const info = getWallGeometryInfo(wall);
      const px = cursorGrid.x - wall.x1;
      const pz = cursorGrid.z - wall.z1;
      const proj = px * info.tangent.x + pz * info.tangent.z;
      if (proj < -0.5 || proj > len + 0.5) continue;

      const clamped = clampOpeningOffset(len, openingConfig.width, proj);
      const cx = wall.x1 + info.tangent.x * clamped;
      const cz = wall.z1 + info.tangent.z * clamped;
      const dist = Math.hypot(cursorGrid.x - cx, cursorGrid.z - cz);

      if (dist < bestDist) {
        bestDist = dist;
        const valid = canPlaceOpeningOnWall(
          wall,
          lot.openings,
          clamped,
          openingConfig.width
        );
        best = {
          wallId: wall.id,
          x: cx,
          z: cz,
          rotY: info.meshRotationY,
          offsetAlongWall: clamped,
          valid,
        };
      }
    }
    return best;
  }, [activeTool, cursorGrid, lot.walls, lot.openings, activeFloor, openingConfig.width]);

  // Compute dragged item validation when moving a selected item in Select mode
  const draggedItem = useMemo(
    () => (draggingItemId ? lot.items.find((i) => i.id === draggingItemId) ?? null : null),
    [draggingItemId, lot.items]
  );

  const dragItemValidation = useMemo(() => {
    if (!draggedItem || !cursorGrid) return null;
    const def = getCatalogItem(draggedItem.catalogId);
    if (!def) return null;

    const res = validateItemPlacement({
      def,
      gx: cursorGrid.x,
      gz: cursorGrid.z,
      floor: draggedItem.floor,
      rotation: draggedItem.rotation,
      freeMove: freeMove || altHeld,
      items: lot.items,
      walls: lot.walls,
      floors: lot.floors,
      pools: lot.pools,
      catalogLookup,
      ignoreItemId: draggedItem.id,
    });
    if (def.placement === 'wall') {
      res.y = draggedItem.y;
    }
    return { def, ...res };
  }, [draggedItem, cursorGrid, freeMove, altHeld, lot.items, lot.walls, lot.floors, lot.pools, catalogLookup]);

  // Compute Buy Mode ghost validation
  const buyValidation = useMemo(() => {
    if (activeTool !== 'buy' || !selectedCatalogId || !cursorGrid) return null;
    const def = getCatalogItem(selectedCatalogId);
    if (!def) return null;

    const res = validateItemPlacement({
      def,
      gx: cursorGrid.x,
      gz: cursorGrid.z,
      floor: activeFloor,
      rotation: placementRotation,
      freeMove: freeMove || altHeld,
      items: lot.items,
      walls: lot.walls,
      floors: lot.floors,
      pools: lot.pools,
      catalogLookup,
    });

    if (def.placement === 'wall') {
      res.y = Math.max(0.3, Math.min(WALL_HEIGHT - 0.3, res.y + wallHeightOffset));
    }

    return { def, ...res };
  }, [
    activeTool,
    selectedCatalogId,
    cursorGrid,
    activeFloor,
    placementRotation,
    freeMove,
    altHeld,
    lot.items,
    lot.walls,
    lot.floors,
    lot.pools,
    catalogLookup,
    wallHeightOffset,
  ]);

  const applyFloorOrRoomPaint = (gx: number, gz: number, shiftKey: boolean) => {
    if (activeTool === 'room_paint') {
      const def = getFinishById(selectedFinishId);
      if (def?.category === 'floor') {
        paintRoomFloor(activeFloor, gx, gz, selectedFinishId, selectedCustomColor ?? undefined);
      } else {
        paintRoomWalls(activeFloor, gx, gz, selectedFinishId, selectedCustomColor ?? undefined);
      }
      return;
    }

    if (shiftKey) {
      paintRoomFloor(activeFloor, gx, gz, selectedFinishId, selectedCustomColor ?? undefined);
      return;
    }

    const tx = Math.floor(gx);
    const tz = Math.floor(gz);
    const key = `${tx}:${tz}`;
    if (lastPaintedTileRef.current === key) return;
    lastPaintedTileRef.current = key;
    setFloorTile(activeFloor, tx, tz, selectedFinishId, selectedCustomColor ?? undefined);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const g = toGridCoords(e.point);
    setCursorGrid(g);

    if (!isStrokeActiveRef.current) return;

    if (activeTool === 'terrain_sculpt') {
      sculptTerrain(g.x, g.z, terrainBrush, false);
    } else if (activeTool === 'terrain_paint') {
      paintTerrain(g.x, g.z, terrainBrush.radius, terrainPaintId, false);
    } else if (activeTool === 'floor') {
      applyFloorOrRoomPaint(g.x, g.z, e.shiftKey);
    }
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    const g = toGridCoords(e.point);
    setCursorGrid(g);

    if (
      activeTool === 'wall' ||
      activeTool === 'fence' ||
      activeTool === 'room' ||
      activeTool === 'roof' ||
      activeTool === 'pool'
    ) {
      e.stopPropagation();
      const snapped = snapToGrid(g.x, g.z, 1);
      setDragStart(snapped);
      setIsToolDragging(true);
      return;
    }

    if (activeTool === 'terrain_sculpt') {
      e.stopPropagation();
      pushHistorySnapshot();
      isStrokeActiveRef.current = true;
      setIsToolDragging(true);
      sculptTerrain(g.x, g.z, terrainBrush, false);
      return;
    }

    if (activeTool === 'terrain_paint') {
      e.stopPropagation();
      pushHistorySnapshot();
      isStrokeActiveRef.current = true;
      setIsToolDragging(true);
      paintTerrain(g.x, g.z, terrainBrush.radius, terrainPaintId, false);
      return;
    }

    if (activeTool === 'floor') {
      e.stopPropagation();
      isStrokeActiveRef.current = true;
      lastPaintedTileRef.current = null;
      setIsToolDragging(true);
      applyFloorOrRoomPaint(g.x, g.z, e.shiftKey);
      return;
    }

    if (activeTool === 'room_paint') {
      e.stopPropagation();
      applyFloorOrRoomPaint(g.x, g.z, false);
      return;
    }

    if ((activeTool === 'door' || activeTool === 'window') && openingHover?.valid) {
      e.stopPropagation();
      addOpening({
        wallId: openingHover.wallId,
        type: openingConfig.type,
        offsetAlongWall: openingHover.offsetAlongWall,
        width: openingConfig.width,
        height: openingConfig.height,
        sillHeight: openingConfig.sillHeight,
        swatchId: openingConfig.swatchId || selectedSwatchId,
        customColor: selectedCustomColor ?? undefined,
      });
      return;
    }

    if (activeTool === 'stair') {
      e.stopPropagation();
      const snapped = snapToGrid(g.x, g.z, 1);
      addStair({
        floor: activeFloor,
        x: snapped.x,
        z: snapped.z,
        rotation: placementRotation,
        style: stairConfig.style,
        width: stairConfig.width,
        swatchId: stairConfig.swatchId || selectedSwatchId,
        customColor: selectedCustomColor ?? undefined,
      });
      return;
    }

    if (activeTool === 'buy' && buyValidation?.valid && selectedCatalogId) {
      e.stopPropagation();
      placeItem({
        catalogId: selectedCatalogId,
        floor: activeFloor,
        x: buyValidation.x,
        y: buyValidation.y,
        z: buyValidation.z,
        rotation: buyValidation.rotation,
        swatchId:
          selectedSwatchId === 'default'
            ? buyValidation.def.swatches[0]?.id ?? 'default'
            : selectedSwatchId,
        customColor: selectedCustomColor ?? undefined,
        wallId: buyValidation.wallId,
        wallSide: buyValidation.wallSide,
        hostItemId: buyValidation.hostItemId,
        lightOn: buyValidation.def.isLight ? true : undefined,
      });
      return;
    }

    if (activeTool === 'select') {
      setSelectedEntity(null);
    }
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    const g = toGridCoords(e.point);
    const snapped = snapToGrid(g.x, g.z, 1);

    if (dragStart) {
      if (activeTool === 'wall' || activeTool === 'fence') {
        if (Math.hypot(snapped.x - dragStart.x, snapped.z - dragStart.z) >= 0.5) {
          addWall({
            floor: activeFloor,
            x1: dragStart.x,
            z1: dragStart.z,
            x2: snapped.x,
            z2: snapped.z,
            kind: activeTool === 'fence' ? 'fence' : 'wall',
            frontFinishId:
              activeTool === 'fence' ? selectedFinishId || 'fence_white_picket' : undefined,
            backFinishId:
              activeTool === 'fence' ? selectedFinishId || 'fence_white_picket' : undefined,
          });
        }
      } else if (activeTool === 'room') {
        addRoom({
          floor: activeFloor,
          x1: dragStart.x,
          z1: dragStart.z,
          x2: snapped.x,
          z2: snapped.z,
        });
      } else if (activeTool === 'roof') {
        const minX = Math.min(dragStart.x, snapped.x);
        const minZ = Math.min(dragStart.z, snapped.z);
        const w = Math.max(1, Math.abs(snapped.x - dragStart.x));
        const d = Math.max(1, Math.abs(snapped.z - dragStart.z));
        if (w >= 1 && d >= 1) {
          addRoof({
            floor: activeFloor,
            x: minX,
            z: minZ,
            width: w,
            depth: d,
            style: roofConfig.style,
            pitch: roofConfig.pitch,
            overhang: roofConfig.overhang,
            rotation: 0,
            materialId: roofConfig.materialId,
            customColor: selectedCustomColor ?? undefined,
          });
        }
      } else if (activeTool === 'pool') {
        const minX = Math.min(dragStart.x, snapped.x);
        const minZ = Math.min(dragStart.z, snapped.z);
        const w = Math.max(1, Math.abs(snapped.x - dragStart.x));
        const d = Math.max(1, Math.abs(snapped.z - dragStart.z));
        if (w >= 1 && d >= 1) {
          addPool({
            x: minX,
            z: minZ,
            width: w,
            depth: d,
            wallTileId: poolConfig.wallTileId,
            floorTileId: poolConfig.floorTileId,
            copingId: poolConfig.copingId,
            waterTint: poolConfig.waterTint,
          });
        }
      }
      setDragStart(null);
    }

    if (draggingItemId && dragItemValidation?.valid) {
      moveItem(draggingItemId, {
        x: dragItemValidation.x,
        y: dragItemValidation.y,
        z: dragItemValidation.z,
        rotation: dragItemValidation.rotation,
        wallId: dragItemValidation.wallId,
        wallSide: dragItemValidation.wallSide,
        hostItemId: dragItemValidation.hostItemId,
      });
    }
    if (draggingItemId) {
      setDraggingItemId(null);
    }

    if (isStrokeActiveRef.current) {
      isStrokeActiveRef.current = false;
      lastPaintedTileRef.current = null;
    }

    setIsToolDragging(false);
  };

  // Determine whether the invisible ground capture plane should intercept clicks
  const planeActive =
    draggingItemId !== null ||
    (activeTool !== 'select' && activeTool !== 'sledgehammer' && activeTool !== 'eyedropper');

  // Compute drag rectangle / line previews
  const snappedCursor = cursorGrid ? snapToGrid(cursorGrid.x, cursorGrid.z, 1) : null;

  const dragRect =
    dragStart && snappedCursor
      ? {
          minX: Math.min(dragStart.x, snappedCursor.x),
          minZ: Math.min(dragStart.z, snappedCursor.z),
          w: Math.max(1, Math.abs(snappedCursor.x - dragStart.x)),
          d: Math.max(1, Math.abs(snappedCursor.z - dragStart.z)),
        }
      : null;

  const wallPreview =
    dragStart && snappedCursor && (activeTool === 'wall' || activeTool === 'fence')
      ? (() => {
          const dx = snappedCursor.x - dragStart.x;
          const dz = snappedCursor.z - dragStart.z;
          const len = Math.hypot(dx, dz);
          if (len < 0.25) return null;
          return {
            x: dragStart.x - LOT_HALF,
            z: dragStart.z - LOT_HALF,
            len,
            rotY: -Math.atan2(dz, dx),
            h: activeTool === 'fence' ? 1.1 : WALL_HEIGHT,
          };
        })()
      : null;

  // Terrain brush ring Y hugging actual sculpted ground height
  const brushY =
    cursorGrid && (activeTool === 'terrain_sculpt' || activeTool === 'terrain_paint')
      ? sampleTerrainHeight(lot.terrain, cursorGrid.x, cursorGrid.z) + 0.06
      : 0.06;

  // Ghost PlacedItem for Buy Mode FurnitureMesh preview
  const buyGhostItem: PlacedItem | null =
    buyValidation && selectedCatalogId
      ? {
          id: '__ghost__',
          catalogId: selectedCatalogId,
          floor: activeFloor,
          x: buyValidation.x,
          y: buyValidation.y,
          z: buyValidation.z,
          rotation: buyValidation.rotation,
          swatchId:
            selectedSwatchId === 'default'
              ? buyValidation.def.swatches[0]?.id ?? 'default'
              : selectedSwatchId,
          customColor: selectedCustomColor ?? undefined,
          wallId: buyValidation.wallId,
          wallSide: buyValidation.wallSide,
          hostItemId: buyValidation.hostItemId,
          lightOn: buyValidation.def.isLight ? true : undefined,
        }
      : null;

  return (
    <group name="interaction-layer">
      {/* Crisp toggleable lot grid */}
      {showGrid && <GridOverlay y={floorBaseY + 0.025} />}

      {/* Ground / floor raycast plane for build & buy tools */}
      <mesh
        position={[0, floorBaseY + 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handlePointerMove}
        onPointerDown={planeActive ? handlePointerDown : undefined}
        onPointerUp={planeActive ? handlePointerUp : undefined}
        onPointerLeave={() => {
          setCursorGrid(null);
          if (isStrokeActiveRef.current) {
            isStrokeActiveRef.current = false;
            setIsToolDragging(false);
          }
        }}
      >
        <planeGeometry args={[LOT_SIZE, LOT_SIZE]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* Wall / Fence ghost preview */}
      {wallPreview && (
        <group
          position={[wallPreview.x, floorBaseY, wallPreview.z]}
          rotation={[0, wallPreview.rotY, 0]}
        >
          <mesh position={[wallPreview.len / 2, wallPreview.h / 2, 0]}>
            <boxGeometry
              args={[wallPreview.len, wallPreview.h, activeTool === 'fence' ? 0.1 : WALL_THICKNESS]}
            />
            <meshBasicMaterial
              color={VALID_GHOST_COLOR}
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Snapped vertex cursor dot for wall/fence/room/pool/roof */}
      {snappedCursor &&
        (activeTool === 'wall' ||
          activeTool === 'fence' ||
          activeTool === 'room' ||
          activeTool === 'roof' ||
          activeTool === 'pool') && (
          <mesh
            position={[
              snappedCursor.x - LOT_HALF,
              floorBaseY + 0.05,
              snappedCursor.z - LOT_HALF,
            ]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[0.18, 16]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.85} depthWrite={false} />
          </mesh>
        )}

      {/* Room ghost preview (4 translucent walls + floor footprint) */}
      {activeTool === 'room' && dragRect && (
        <group position={[0, floorBaseY, 0]}>
          <mesh
            position={[
              dragRect.minX + dragRect.w / 2 - LOT_HALF,
              0.04,
              dragRect.minZ + dragRect.d / 2 - LOT_HALF,
            ]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[dragRect.w, dragRect.d]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.28} depthWrite={false} />
          </mesh>
          {/* North & South walls */}
          <mesh position={[dragRect.minX + dragRect.w / 2 - LOT_HALF, WALL_HEIGHT / 2, dragRect.minZ - LOT_HALF]}>
            <boxGeometry args={[dragRect.w, WALL_HEIGHT, WALL_THICKNESS]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh position={[dragRect.minX + dragRect.w / 2 - LOT_HALF, WALL_HEIGHT / 2, dragRect.minZ + dragRect.d - LOT_HALF]}>
            <boxGeometry args={[dragRect.w, WALL_HEIGHT, WALL_THICKNESS]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.35} depthWrite={false} />
          </mesh>
          {/* West & East walls */}
          <mesh position={[dragRect.minX - LOT_HALF, WALL_HEIGHT / 2, dragRect.minZ + dragRect.d / 2 - LOT_HALF]}>
            <boxGeometry args={[WALL_THICKNESS, WALL_HEIGHT, dragRect.d]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh position={[dragRect.minX + dragRect.w - LOT_HALF, WALL_HEIGHT / 2, dragRect.minZ + dragRect.d / 2 - LOT_HALF]}>
            <boxGeometry args={[WALL_THICKNESS, WALL_HEIGHT, dragRect.d]} />
            <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.35} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Roof drag ghost preview */}
      {activeTool === 'roof' && dragRect && (
        <RoofGhostPreview
          x={dragRect.minX}
          z={dragRect.minZ}
          width={dragRect.w}
          depth={dragRect.d}
          y={floorBaseY + WALL_HEIGHT}
        />
      )}

      {/* Pool drag ghost preview */}
      {activeTool === 'pool' && dragRect && (
        <mesh
          position={[
            dragRect.minX + dragRect.w / 2 - LOT_HALF,
            0.08,
            dragRect.minZ + dragRect.d / 2 - LOT_HALF,
          ]}
        >
          <boxGeometry args={[dragRect.w, 0.14, dragRect.d]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.48} depthWrite={false} />
        </mesh>
      )}

      {/* Floor single-tile hover cursor */}
      {activeTool === 'floor' && cursorGrid && (
        <mesh
          position={[
            Math.floor(cursorGrid.x) - LOT_HALF + 0.5,
            floorBaseY + 0.045,
            Math.floor(cursorGrid.z) - LOT_HALF + 0.5,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial color={VALID_GHOST_COLOR} transparent opacity={0.38} depthWrite={false} />
        </mesh>
      )}

      {/* Door / Window wall-snapped ghost preview */}
      {openingHover && (
        <group
          position={[openingHover.x - LOT_HALF, floorBaseY, openingHover.z - LOT_HALF]}
          rotation={[0, openingHover.rotY, 0]}
        >
          <mesh position={[0, openingConfig.sillHeight + openingConfig.height / 2, 0]}>
            <boxGeometry
              args={[openingConfig.width, openingConfig.height, WALL_THICKNESS + 0.08]}
            />
            <meshBasicMaterial
              color={openingHover.valid ? VALID_GHOST_COLOR : INVALID_GHOST_COLOR}
              transparent
              opacity={0.58}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Stair placement ghost preview */}
      {activeTool === 'stair' && snappedCursor && (
        <group
          position={[
            snappedCursor.x - LOT_HALF,
            floorBaseY,
            snappedCursor.z - LOT_HALF,
          ]}
          rotation={[0, placementRotation, 0]}
        >
          <StairGeometryMesh stair={stairConfig} isGhost />
        </group>
      )}

      {/* Terrain sculpt / paint brush ring cursor */}
      {(activeTool === 'terrain_sculpt' || activeTool === 'terrain_paint') && cursorGrid && (
        <mesh
          position={[cursorGrid.x - LOT_HALF, brushY, cursorGrid.z - LOT_HALF]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              Math.max(0.25, terrainBrush.radius - 0.14),
              terrainBrush.radius,
              40,
            ]}
          />
          <meshBasicMaterial
            color={activeTool === 'terrain_sculpt' ? '#38bdf8' : '#f59e0b'}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Dragged item live preview in Select mode */}
      {draggedItem && dragItemValidation && (
        <group
          position={[
            dragItemValidation.x - LOT_HALF,
            floorToWorldY(draggedItem.floor, lot.foundationHeight, dragItemValidation.y),
            dragItemValidation.z - LOT_HALF,
          ]}
          rotation={[0, dragItemValidation.rotation, 0]}
        >
          <FurnitureMesh
            item={{
              ...draggedItem,
              x: dragItemValidation.x,
              y: dragItemValidation.y,
              z: dragItemValidation.z,
              rotation: dragItemValidation.rotation,
            }}
            isGhost
            ghostValid={dragItemValidation.valid}
          />
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[
                Math.max(dragItemValidation.def.footprint.w, dragItemValidation.def.footprint.d) * 0.5,
                Math.max(dragItemValidation.def.footprint.w, dragItemValidation.def.footprint.d) * 0.5 + 0.08,
                28,
              ]}
            />
            <meshBasicMaterial
              color={dragItemValidation.valid ? VALID_GHOST_COLOR : INVALID_GHOST_COLOR}
              transparent
              opacity={0.85}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Buy Mode 3D FurnitureMesh ghost preview */}
      {buyGhostItem && buyValidation && (
        <group
          position={[
            buyValidation.x - LOT_HALF,
            floorToWorldY(activeFloor, lot.foundationHeight, buyValidation.y),
            buyValidation.z - LOT_HALF,
          ]}
          rotation={[0, buyValidation.rotation, 0]}
        >
          <FurnitureMesh
            item={buyGhostItem}
            isGhost
            ghostValid={buyValidation.valid}
          />
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[
                Math.max(buyValidation.def.footprint.w, buyValidation.def.footprint.d) * 0.5,
                Math.max(buyValidation.def.footprint.w, buyValidation.def.footprint.d) * 0.5 + 0.08,
                28,
              ]}
            />
            <meshBasicMaterial
              color={buyValidation.valid ? VALID_GHOST_COLOR : INVALID_GHOST_COLOR}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
