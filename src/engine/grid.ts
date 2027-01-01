import {
  CatalogItemDef,
  FloorLevel,
  FloorTile,
  LOT_HALF,
  LOT_SIZE,
  PlacedItem,
  PoolZone,
  WALL_HEIGHT,
  WALL_THICKNESS,
  WallSegment,
  WallSide,
} from '../types/lot';
import { isPointInPool } from './poolMath';

export function gridToWorldX(gx: number): number {
  return gx - LOT_HALF;
}

export function gridToWorldZ(gz: number): number {
  return gz - LOT_HALF;
}

export function worldToGridX(wx: number): number {
  return wx + LOT_HALF;
}

export function worldToGridZ(wz: number): number {
  return wz + LOT_HALF;
}

export function floorToWorldY(
  floor: FloorLevel,
  foundationHeight = 0,
  localY = 0
): number {
  return foundationHeight + floor * WALL_HEIGHT + localY;
}

export function gridToWorld(
  gx: number,
  gz: number,
  floor: FloorLevel = 0,
  foundationHeight = 0,
  localY = 0
): [number, number, number] {
  return [
    gridToWorldX(gx),
    floorToWorldY(floor, foundationHeight, localY),
    gridToWorldZ(gz),
  ];
}

export function worldToGrid(wx: number, wz: number): { x: number; z: number } {
  return { x: worldToGridX(wx), z: worldToGridZ(wz) };
}

export function floorTileKey(floor: FloorLevel, gx: number, gz: number): string {
  return `${floor}:${gx}:${gz}`;
}

export function parseFloorTileKey(
  key: string
): { floor: FloorLevel; gx: number; gz: number } | null {
  const parts = key.split(':');
  if (parts.length !== 3) return null;
  const floor = Number(parts[0]);
  const gx = Number(parts[1]);
  const gz = Number(parts[2]);
  if (
    !Number.isInteger(floor) ||
    floor < 0 ||
    floor > 2 ||
    !Number.isInteger(gx) ||
    !Number.isInteger(gz)
  ) {
    return null;
  }
  return { floor: floor as FloorLevel, gx, gz };
}

export function clampToLot(value: number, margin = 0): number {
  return Math.max(margin, Math.min(LOT_SIZE - margin, value));
}

export function isInsideLot(gx: number, gz: number): boolean {
  return gx >= 0 && gx <= LOT_SIZE && gz >= 0 && gz <= LOT_SIZE;
}

/**
 * Snaps grid coordinates to increments of `step` (1 = full tile, 0.5 = half tile, 0 = free-move).
 */
export function snapToGrid(
  gx: number,
  gz: number,
  step = 1
): { x: number; z: number } {
  if (step <= 0) {
    return { x: clampToLot(gx), z: clampToLot(gz) };
  }
  return {
    x: clampToLot(Math.round(gx / step) * step),
    z: clampToLot(Math.round(gz / step) * step),
  };
}

export function getRotatedFootprint(
  footprint: { w: number; d: number },
  rotation: number
): { w: number; d: number } {
  const quarterTurns = Math.abs(Math.round(rotation / (Math.PI / 2))) % 2;
  if (quarterTurns === 1) {
    return { w: footprint.d, d: footprint.w };
  }
  return { w: footprint.w, d: footprint.d };
}

export function getItemBounds(
  x: number,
  z: number,
  footprint: { w: number; d: number },
  rotation: number
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const { w, d } = getRotatedFootprint(footprint, rotation);
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  };
}

/**
 * Snaps an item center to half-tile increments (or free-move) while keeping its footprint inside the lot.
 */
export function snapItemPosition(
  gx: number,
  gz: number,
  footprint: { w: number; d: number },
  rotation: number,
  freeMove: boolean
): { x: number; z: number } {
  const { w, d } = getRotatedFootprint(footprint, rotation);
  const halfW = Math.min(w / 2, LOT_HALF);
  const halfD = Math.min(d / 2, LOT_HALF);

  let sx = gx;
  let sz = gz;
  if (!freeMove) {
    sx = Math.round(gx * 2) / 2;
    sz = Math.round(gz * 2) / 2;
  }

  return {
    x: Math.max(halfW, Math.min(LOT_SIZE - halfW, sx)),
    z: Math.max(halfD, Math.min(LOT_SIZE - halfD, sz)),
  };
}

export type CatalogLookupMap = Record<
  string,
  Pick<
    CatalogItemDef,
    'footprint' | 'placement' | 'isSurfaceHost' | 'surfaceHeight' | 'height'
  >
>;

/**
 * Finds the highest surface host item directly beneath (x, z) on the given floor.
 */
export function findSurfaceHost(
  x: number,
  z: number,
  floor: FloorLevel,
  items: PlacedItem[],
  catalogLookup: CatalogLookupMap,
  ignoreItemId?: string
): { host: PlacedItem; y: number } | null {
  let best: { host: PlacedItem; y: number } | null = null;

  for (const item of items) {
    if (item.floor !== floor || item.id === ignoreItemId) continue;
    const def = catalogLookup[item.catalogId];
    if (!def?.isSurfaceHost || def.surfaceHeight === undefined) continue;

    const bounds = getItemBounds(item.x, item.z, def.footprint, item.rotation);
    const pad = 0.05;
    if (
      x >= bounds.minX - pad &&
      x <= bounds.maxX + pad &&
      z >= bounds.minZ - pad &&
      z <= bounds.maxZ + pad
    ) {
      const surfaceY = item.y + def.surfaceHeight;
      if (!best || surfaceY > best.y) {
        best = { host: item, y: surfaceY };
      }
    }
  }

  return best;
}

export interface WallSnapResult {
  wall: WallSegment;
  side: WallSide;
  x: number;
  z: number;
  rotation: number;
  offsetAlongWall: number;
  distance: number;
}

/**
 * Snaps a grid point (gx, gz) to the nearest wall face on `floor` within `maxDist`.
 * Returns the snapped world-grid point offset to the wall surface and outward-facing rotation.
 */
export function snapToNearestWall(
  gx: number,
  gz: number,
  floor: FloorLevel,
  walls: WallSegment[],
  maxDist = 0.85,
  itemWidth = 0.6
): WallSnapResult | null {
  let best: WallSnapResult | null = null;

  for (const wall of walls) {
    if (wall.floor !== floor || wall.kind !== 'wall') continue;
    const dx = wall.x2 - wall.x1;
    const dz = wall.z2 - wall.z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) continue;

    const tx = dx / len;
    const tz = dz / len;
    // Front normal matches Three.js local +Z when rotY = -atan2(dz, dx)
    const fnx = -tz;
    const fnz = tx;

    const px = gx - wall.x1;
    const pz = gz - wall.z1;
    const rawProj = px * tx + pz * tz;
    const endMargin = Math.min(itemWidth / 2 + 0.05, len / 2);
    if (rawProj < -maxDist || rawProj > len + maxDist) continue;

    const clampedProj = Math.max(endMargin, Math.min(len - endMargin, rawProj));
    const closestX = wall.x1 + tx * clampedProj;
    const closestZ = wall.z1 + tz * clampedProj;

    const dist = Math.hypot(gx - closestX, gz - closestZ);
    if (dist > maxDist) continue;

    const signedSide = (gx - closestX) * fnx + (gz - closestZ) * fnz;
    const side: WallSide = signedSide >= 0 ? 'front' : 'back';
    const nx = side === 'front' ? fnx : -fnx;
    const nz = side === 'front' ? fnz : -fnz;

    const offsetFromCenter = WALL_THICKNESS / 2 + 0.02;
    const snappedX = closestX + nx * offsetFromCenter;
    const snappedZ = closestZ + nz * offsetFromCenter;
    const rotation = Math.atan2(nx, nz);

    if (!best || dist < best.distance) {
      best = {
        wall,
        side,
        x: snappedX,
        z: snappedZ,
        rotation,
        offsetAlongWall: clampedProj,
        distance: dist,
      };
    }
  }

  return best;
}

export interface PlacementValidationResult {
  valid: boolean;
  reason?: string;
  x: number;
  y: number;
  z: number;
  rotation: number;
  hostItemId?: string;
  wallId?: string;
  wallSide?: WallSide;
}

export interface ValidatePlacementParams {
  def: Pick<
    CatalogItemDef,
    'footprint' | 'placement' | 'height' | 'isSurfaceHost' | 'surfaceHeight'
  >;
  gx: number;
  gz: number;
  floor: FloorLevel;
  rotation: number;
  freeMove: boolean;
  items: PlacedItem[];
  walls: WallSegment[];
  floors: FloorTile;
  pools: PoolZone[];
  catalogLookup: CatalogLookupMap;
  ignoreItemId?: string;
}

/**
 * Validates item placement, resolving surface stacking and wall-face snapping automatically.
 */
export function validateItemPlacement(
  params: ValidatePlacementParams
): PlacementValidationResult {
  const {
    def,
    gx,
    gz,
    floor,
    rotation,
    freeMove,
    items,
    walls,
    floors,
    pools,
    catalogLookup,
    ignoreItemId,
  } = params;

  if (def.placement === 'wall') {
    const snap = snapToNearestWall(gx, gz, floor, walls, 1.0, def.footprint.w);
    if (!snap) {
      return {
        valid: false,
        reason: 'Must be placed on a wall',
        x: gx,
        y: 1.45,
        z: gz,
        rotation,
      };
    }
    return {
      valid: true,
      x: snap.x,
      y: 1.45,
      z: snap.z,
      rotation: snap.rotation,
      wallId: snap.wall.id,
      wallSide: snap.side,
    };
  }

  const snapped = snapItemPosition(gx, gz, def.footprint, rotation, freeMove);

  if (def.placement === 'ceiling') {
    const y = Math.max(0.5, WALL_HEIGHT - def.height);
    return {
      valid: true,
      x: snapped.x,
      y,
      z: snapped.z,
      rotation,
    };
  }

  // Check surface stacking for 'surface' items (and allow floor placement fallback if freeMove)
  let y = 0;
  let hostItemId: string | undefined;

  if (def.placement === 'surface') {
    const host = findSurfaceHost(
      snapped.x,
      snapped.z,
      floor,
      items,
      catalogLookup,
      ignoreItemId
    );
    if (host) {
      y = host.y;
      hostItemId = host.host.id;
    } else if (!freeMove) {
      // Allow placing on the floor too if user wants, or snap onto surface when hovering a table/counter.
      y = 0;
    }
  }

  // Upper floor requires a floor tile beneath center unless freeMove
  if (floor > 0 && !freeMove) {
    const tileKey = floorTileKey(
      floor,
      Math.floor(snapped.x),
      Math.floor(snapped.z)
    );
    if (!floors[tileKey]) {
      return {
        valid: false,
        reason: 'Upper floors require floor tiles underneath',
        x: snapped.x,
        y,
        z: snapped.z,
        rotation,
        hostItemId,
      };
    }
  }

  // Pool overlap check on ground floor
  if (floor === 0 && !freeMove && def.placement !== 'pool_edge') {
    if (isPointInPool(snapped.x, snapped.z, pools)) {
      return {
        valid: false,
        reason: 'Cannot place furniture inside a pool',
        x: snapped.x,
        y,
        z: snapped.z,
        rotation,
        hostItemId,
      };
    }
  }

  // Overlap check against sibling items (skipped in freeMove or if stacked on a host)
  if (!freeMove) {
    const bounds = getItemBounds(snapped.x, snapped.z, def.footprint, rotation);
    const eps = 0.06;
    for (const other of items) {
      if (other.floor !== floor || other.id === ignoreItemId) continue;
      if (hostItemId && other.id === hostItemId) continue;
      if (other.hostItemId && other.hostItemId !== hostItemId) continue;
      if (!hostItemId && other.hostItemId) continue;

      const otherDef = catalogLookup[other.catalogId];
      if (!otherDef) continue;
      if (otherDef.placement === 'wall' || otherDef.placement === 'ceiling') continue;

      const ob = getItemBounds(other.x, other.z, otherDef.footprint, other.rotation);
      const overlaps =
        bounds.minX + eps < ob.maxX &&
        bounds.maxX - eps > ob.minX &&
        bounds.minZ + eps < ob.maxZ &&
        bounds.maxZ - eps > ob.minZ;
      if (overlaps) {
        return {
          valid: false,
          reason: 'Overlaps another object',
          x: snapped.x,
          y,
          z: snapped.z,
          rotation,
          hostItemId,
        };
      }
    }
  }

  return {
    valid: true,
    x: snapped.x,
    y,
    z: snapped.z,
    rotation,
    hostItemId,
  };
}
