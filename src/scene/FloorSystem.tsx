import React, { useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { useLotStore } from '../store/useLotStore';
import {
  FloorLevel,
  LOT_HALF,
} from '../types/lot';
import { floorToWorldY, parseFloorTileKey } from '../engine/grid';
import { getStairCutoutTiles } from '../engine/terrainMath';
import { getFinishMaterial } from '../textures/proceduralTextures';
import {
  DELETE_HIGHLIGHT_COLOR,
  isEntityMatch,
  SELECT_HIGHLIGHT_COLOR,
  useSceneHover,
} from './sceneHelpers';

const SLAB_THICKNESS = 0.08;

interface TileEntry {
  key: string;
  floor: FloorLevel;
  gx: number;
  gz: number;
  finishId: string;
  customColor?: string;
}

interface FoundationEdge {
  key: string;
  x: number;
  z: number;
  isHoriz: boolean;
}

export const FloorSystem: React.FC = () => {
  const floors = useLotStore((s) => s.lot.floors);
  const stairs = useLotStore((s) => s.lot.stairs);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);
  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);

  const { hoveredEntity, setHoveredEntity } = useSceneHover();

  // Compute stairwells to cut out from upper floors
  const cutoutSet = useMemo(() => {
    const merged = new Set<string>();
    for (let f = 1; f <= 2; f++) {
      const floorCutouts = getStairCutoutTiles(stairs, f as FloorLevel);
      floorCutouts.forEach((k) => merged.add(k));
    }
    return merged;
  }, [stairs]);

  // Visible floor tiles & foundation exposed perimeter edges
  const { visibleTiles, foundationEdges } = useMemo(() => {
    const tiles: TileEntry[] = [];
    const groundTileSet = new Set<string>();

    for (const [key, value] of Object.entries(floors)) {
      const parsed = parseFloorTileKey(key);
      if (!parsed) continue;
      if (parsed.floor === 0) {
        groundTileSet.add(`${parsed.gx}:${parsed.gz}`);
      }
      if (parsed.floor > activeFloor) continue;
      if (parsed.floor > 0 && cutoutSet.has(key)) continue;

      tiles.push({
        key,
        floor: parsed.floor,
        gx: parsed.gx,
        gz: parsed.gz,
        finishId: value.finishId,
        customColor: value.customColor,
      });
    }

    const edges: FoundationEdge[] = [];
    if (foundationHeight > 0.02) {
      for (const gKey of groundTileSet) {
        const [gxStr, gzStr] = gKey.split(':');
        const gx = Number(gxStr);
        const gz = Number(gzStr);

        if (!groundTileSet.has(`${gx}:${gz - 1}`)) {
          edges.push({ key: `fn_${gx}_${gz}`, x: gx + 0.5, z: gz, isHoriz: true });
        }
        if (!groundTileSet.has(`${gx}:${gz + 1}`)) {
          edges.push({ key: `fs_${gx}_${gz}`, x: gx + 0.5, z: gz + 1, isHoriz: true });
        }
        if (!groundTileSet.has(`${gx - 1}:${gz}`)) {
          edges.push({ key: `fw_${gx}_${gz}`, x: gx, z: gz + 0.5, isHoriz: false });
        }
        if (!groundTileSet.has(`${gx + 1}:${gz}`)) {
          edges.push({ key: `fe_${gx}_${gz}`, x: gx + 1, z: gz + 0.5, isHoriz: false });
        }
      }
    }

    return { visibleTiles: tiles, foundationEdges: edges };
  }, [floors, activeFloor, cutoutSet, foundationHeight]);

  // Cache base material lookups by finishId + customColor to keep 60fps
  const matCache = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getFinishMaterial>>();
    for (const tile of visibleTiles) {
      const mk = `${tile.finishId}__${tile.customColor ?? ''}`;
      if (!map.has(mk)) {
        map.set(mk, getFinishMaterial(tile.finishId, tile.customColor, 1, 1));
      }
    }
    return map;
  }, [visibleTiles]);

  const canInteractFloor =
    activeTool === 'select' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer';

  const handleTileClick = (key: string, e: ThreeEvent<MouseEvent>) => {
    if (!canInteractFloor) return;
    e.stopPropagation();
    if (activeTool === 'sledgehammer') {
      deleteEntity('floor', key);
    } else if (activeTool === 'eyedropper') {
      eyedropperPick({ type: 'floor', id: key });
    } else {
      setSelectedEntity({ type: 'floor', id: key });
    }
  };

  const handleTileOver = (key: string, e: ThreeEvent<PointerEvent>) => {
    if (!canInteractFloor) return;
    e.stopPropagation();
    setHoveredEntity({ type: 'floor', id: key });
  };

  const handleTileOut = (key: string) => {
    if (isEntityMatch(hoveredEntity, 'floor', key)) {
      setHoveredEntity(null);
    }
  };

  return (
    <group name="floor-system">
      {/* Floor tiles */}
      {visibleTiles.map((tile) => {
        const mk = `${tile.finishId}__${tile.customColor ?? ''}`;
        const mat = matCache.get(mk) ?? getFinishMaterial(tile.finishId, tile.customColor, 1, 1);
        const topY =
          floorToWorldY(tile.floor, foundationHeight) +
          (tile.floor === 0 && foundationHeight < 0.02 ? 0.015 : 0.0);
        const isSelected = isEntityMatch(selectedEntity, 'floor', tile.key);
        const isDelHover =
          activeTool === 'sledgehammer' &&
          isEntityMatch(hoveredEntity, 'floor', tile.key);

        const slabH = tile.floor === 0 && foundationHeight < 0.02 ? 0.03 : SLAB_THICKNESS;

        return (
          <mesh
            key={tile.key}
            position={[
              tile.gx - LOT_HALF + 0.5,
              topY - slabH / 2,
              tile.gz - LOT_HALF + 0.5,
            ]}
            receiveShadow
            castShadow={tile.floor > 0}
            onClick={(e) => handleTileClick(tile.key, e)}
            onPointerOver={(e) => handleTileOver(tile.key, e)}
            onPointerOut={() => handleTileOut(tile.key)}
          >
            <boxGeometry args={[1.001, slabH, 1.001]} />
            <meshStandardMaterial
              map={mat.map}
              color={
                isDelHover
                  ? DELETE_HIGHLIGHT_COLOR
                  : isSelected
                    ? SELECT_HIGHLIGHT_COLOR
                    : mat.color
              }
              roughness={mat.roughness}
              metalness={mat.metalness ?? 0}
            />
          </mesh>
        );
      })}

      {/* Raised foundation plinth walls beneath 1F */}
      {foundationHeight > 0.02 && foundationEdges.length > 0 && (
        <group name="foundation-plinth">
          {foundationEdges.map((edge) => (
            <group key={edge.key}>
              <mesh
                position={[
                  edge.x - LOT_HALF,
                  foundationHeight / 2 - 0.02,
                  edge.z - LOT_HALF,
                ]}
                castShadow
                receiveShadow
              >
                <boxGeometry
                  args={
                    edge.isHoriz
                      ? [1.04, foundationHeight + 0.04, 0.14]
                      : [0.14, foundationHeight + 0.04, 1.04]
                  }
                />
                <meshStandardMaterial color="#b2ada3" roughness={0.92} />
              </mesh>
              {/* Crisp stone trim cap at top of foundation */}
              <mesh
                position={[
                  edge.x - LOT_HALF,
                  foundationHeight - 0.025,
                  edge.z - LOT_HALF,
                ]}
                receiveShadow
              >
                <boxGeometry
                  args={
                    edge.isHoriz
                      ? [1.08, 0.055, 0.19]
                      : [0.19, 0.055, 1.08]
                  }
                />
                <meshStandardMaterial color="#d4cfc4" roughness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
};
