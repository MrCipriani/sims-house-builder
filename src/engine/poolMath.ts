import { LOT_SIZE, PoolZone } from '../types/lot';

export type PoolEdgeDir = 'north' | 'south' | 'east' | 'west';

export interface PoolTileEntry {
  gx: number;
  gz: number;
  pool: PoolZone;
}

export interface PoolExposedEdge {
  /** Pool tile coordinate inside the pool owning this outer edge */
  gx: number;
  gz: number;
  /** Direction facing OUT of the pool */
  dir: PoolEdgeDir;
  /** Edge endpoints in grid coordinates */
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  /** Outward normal pointing into the surrounding ground */
  nx: number;
  nz: number;
  /** Owning pool zone ID for wall/coping finish lookup */
  poolId: string;
}

export function poolTileKey(gx: number, gz: number): string {
  return `${gx}:${gz}`;
}

/**
 * Returns true if continuous grid point (gx, gz) lies inside any PoolZone.
 * Uses half-open bounds [x, x + width) x [z, z + depth).
 */
export function isPointInPool(
  gx: number,
  gz: number,
  pools: PoolZone[]
): boolean {
  for (const p of pools) {
    if (
      gx >= p.x &&
      gx < p.x + p.width &&
      gz >= p.z &&
      gz < p.z + p.depth
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Builds a deduplicated map of all integer grid tiles occupied by the union of all PoolZones.
 */
export function getPoolTileMap(pools: PoolZone[]): Map<string, PoolTileEntry> {
  const map = new Map<string, PoolTileEntry>();
  for (const pool of pools) {
    const startX = Math.max(0, Math.floor(pool.x));
    const endX = Math.min(LOT_SIZE, Math.ceil(pool.x + pool.width));
    const startZ = Math.max(0, Math.floor(pool.z));
    const endZ = Math.min(LOT_SIZE, Math.ceil(pool.z + pool.depth));

    for (let gz = startZ; gz < endZ; gz++) {
      for (let gx = startX; gx < endX; gx++) {
        map.set(poolTileKey(gx, gz), { gx, gz, pool });
      }
    }
  }
  return map;
}

/**
 * Returns a Set of `${gx}:${gz}` keys for every grid tile belonging to any pool.
 */
export function getPoolTileSet(pools: PoolZone[]): Set<string> {
  return new Set(getPoolTileMap(pools).keys());
}

/**
 * Returns only the outer exposed perimeter edges of the union of all PoolZones.
 * Adjacent or overlapping PoolZones merge seamlessly with ZERO internal divider edges.
 */
export function getPoolExposedEdges(pools: PoolZone[]): PoolExposedEdge[] {
  const tileMap = getPoolTileMap(pools);
  const edges: PoolExposedEdge[] = [];

  for (const { gx, gz, pool } of tileMap.values()) {
    // North edge (gz - 1)
    if (!tileMap.has(poolTileKey(gx, gz - 1))) {
      edges.push({
        gx,
        gz,
        dir: 'north',
        x1: gx,
        z1: gz,
        x2: gx + 1,
        z2: gz,
        nx: 0,
        nz: -1,
        poolId: pool.id,
      });
    }
    // South edge (gz + 1)
    if (!tileMap.has(poolTileKey(gx, gz + 1))) {
      edges.push({
        gx,
        gz,
        dir: 'south',
        x1: gx + 1,
        z1: gz + 1,
        x2: gx,
        z2: gz + 1,
        nx: 0,
        nz: 1,
        poolId: pool.id,
      });
    }
    // West edge (gx - 1)
    if (!tileMap.has(poolTileKey(gx - 1, gz))) {
      edges.push({
        gx,
        gz,
        dir: 'west',
        x1: gx,
        z1: gz + 1,
        x2: gx,
        z2: gz,
        nx: -1,
        nz: 0,
        poolId: pool.id,
      });
    }
    // East edge (gx + 1)
    if (!tileMap.has(poolTileKey(gx + 1, gz))) {
      edges.push({
        gx,
        gz,
        dir: 'east',
        x1: gx + 1,
        z1: gz,
        x2: gx + 1,
        z2: gz + 1,
        nx: 1,
        nz: 0,
        poolId: pool.id,
      });
    }
  }

  return edges;
}
