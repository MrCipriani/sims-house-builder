import {
  FloorLevel,
  LOT_SIZE,
  LotState,
  SPLAT_RES,
  StairElement,
  TERRAIN_RES,
  TerrainBrushConfig,
  TerrainState,
} from '../types/lot';
import { floorTileKey, parseFloorTileKey } from './grid';
import { getPoolTileSet } from './poolMath';

export const TERRAIN_MIN_HEIGHT = -3.0;
export const TERRAIN_MAX_HEIGHT = 5.0;

export function createDefaultTerrain(): TerrainState {
  return {
    resolution: TERRAIN_RES,
    heights: new Array<number>(TERRAIN_RES * TERRAIN_RES).fill(0),
    splatRes: SPLAT_RES,
    splatPalette: new Array<number>(SPLAT_RES * SPLAT_RES).fill(0),
  };
}

/**
 * Bilinearly samples terrain elevation at grid coordinates (gx, gz) in [0, LOT_SIZE].
 */
export function sampleTerrainHeight(
  terrain: TerrainState,
  gx: number,
  gz: number
): number {
  const res = terrain.resolution;
  if (res < 2 || terrain.heights.length < res * res) return 0;

  const clampedX = Math.max(0, Math.min(LOT_SIZE, gx));
  const clampedZ = Math.max(0, Math.min(LOT_SIZE, gz));

  const fx = (clampedX / LOT_SIZE) * (res - 1);
  const fz = (clampedZ / LOT_SIZE) * (res - 1);

  const x0 = Math.min(res - 2, Math.floor(fx));
  const z0 = Math.min(res - 2, Math.floor(fz));
  const x1 = x0 + 1;
  const z1 = z0 + 1;

  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = terrain.heights[z0 * res + x0];
  const h10 = terrain.heights[z0 * res + x1];
  const h01 = terrain.heights[z1 * res + x0];
  const h11 = terrain.heights[z1 * res + x1];

  const top = h00 + (h10 - h00) * tx;
  const bottom = h01 + (h11 - h01) * tx;
  return top + (bottom - top) * tz;
}

/**
 * Builds a vertex mask (1 = protected, 0 = editable) covering ground-floor building tiles,
 * ground-floor walls, and pool zones so terrain sculpting preserves flat footprints.
 */
export function buildProtectedVertexMask(
  lot: Pick<LotState, 'floors' | 'pools' | 'walls'>,
  resolution = TERRAIN_RES
): Uint8Array {
  const mask = new Uint8Array(resolution * resolution);
  const step = LOT_SIZE / (resolution - 1);
  const poolTiles = getPoolTileSet(lot.pools);

  // Collect protected ground tiles from floor 0 tiles and pools
  const protectedTiles = new Set<string>(poolTiles);
  for (const key of Object.keys(lot.floors)) {
    const parsed = parseFloorTileKey(key);
    if (parsed && parsed.floor === 0) {
      protectedTiles.add(`${parsed.gx}:${parsed.gz}`);
    }
  }

  const groundWalls = lot.walls.filter((w) => w.floor === 0 && w.kind === 'wall');

  for (let iz = 0; iz < resolution; iz++) {
    const gz = iz * step;
    for (let ix = 0; ix < resolution; ix++) {
      const gx = ix * step;
      const idx = iz * resolution + ix;

      // Check surrounding tiles within 0.5 tile buffer
      const minTx = Math.floor(gx - 0.5);
      const maxTx = Math.floor(gx + 0.5);
      const minTz = Math.floor(gz - 0.5);
      const maxTz = Math.floor(gz + 0.5);

      let hit = false;
      for (let tz = minTz; tz <= maxTz && !hit; tz++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (protectedTiles.has(`${tx}:${tz}`)) {
            hit = true;
            break;
          }
        }
      }

      if (!hit && groundWalls.length > 0) {
        for (const w of groundWalls) {
          if (pointToSegmentDist(gx, gz, w.x1, w.z1, w.x2, w.z2) <= 0.55) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        mask[idx] = 1;
      }
    }
  }

  return mask;
}

function pointToSegmentDist(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

/**
 * Applies a terrain sculpting brush stroke (raise, lower, smooth, flatten) immutably.
 */
export function applyTerrainSculpt(
  terrain: TerrainState,
  centerGx: number,
  centerGz: number,
  brush: TerrainBrushConfig,
  protectedMask?: Uint8Array
): TerrainState {
  const res = terrain.resolution;
  const step = LOT_SIZE / (res - 1);
  const radius = Math.max(0.5, brush.radius);
  const strength = Math.max(0.01, brush.strength);

  const src = terrain.heights;
  const next = src.slice();

  const minIx = Math.max(0, Math.floor((centerGx - radius) / step));
  const maxIx = Math.min(res - 1, Math.ceil((centerGx + radius) / step));
  const minIz = Math.max(0, Math.floor((centerGz - radius) / step));
  const maxIz = Math.min(res - 1, Math.ceil((centerGz + radius) / step));

  for (let iz = minIz; iz <= maxIz; iz++) {
    const gz = iz * step;
    for (let ix = minIx; ix <= maxIx; ix++) {
      const idx = iz * res + ix;
      if (protectedMask && protectedMask[idx] === 1) continue;

      const gx = ix * step;
      const dist = Math.hypot(gx - centerGx, gz - centerGz);
      if (dist >= radius) continue;

      const t = 1 - dist / radius;
      const falloff = t * t * (3 - 2 * t); // smoothstep

      let h = src[idx];
      switch (brush.mode) {
        case 'raise':
          h += strength * falloff;
          break;
        case 'lower':
          h -= strength * falloff;
          break;
        case 'flatten': {
          const blend = Math.min(1, strength * falloff);
          h += (brush.targetHeight - h) * blend;
          break;
        }
        case 'smooth': {
          let sum = 0;
          let count = 0;
          for (let oz = -1; oz <= 1; oz++) {
            const nz = iz + oz;
            if (nz < 0 || nz >= res) continue;
            for (let ox = -1; ox <= 1; ox++) {
              const nx = ix + ox;
              if (nx < 0 || nx >= res) continue;
              sum += src[nz * res + nx];
              count++;
            }
          }
          const avg = count > 0 ? sum / count : h;
          const blend = Math.min(1, strength * falloff);
          h += (avg - h) * blend;
          break;
        }
      }

      next[idx] = Math.max(TERRAIN_MIN_HEIGHT, Math.min(TERRAIN_MAX_HEIGHT, h));
    }
  }

  return {
    ...terrain,
    heights: next,
  };
}

/**
 * Paints ground terrain material indices onto `splatPalette` within `radius` of (centerGx, centerGz).
 */
export function applyTerrainPaint(
  terrain: TerrainState,
  centerGx: number,
  centerGz: number,
  radius: number,
  paintId: number
): TerrainState {
  const res = terrain.splatRes;
  const cellSize = LOT_SIZE / res;
  const effectiveRadius = Math.max(0.4, radius);
  const next = terrain.splatPalette.slice();

  const minIx = Math.max(0, Math.floor((centerGx - effectiveRadius) / cellSize));
  const maxIx = Math.min(res - 1, Math.ceil((centerGx + effectiveRadius) / cellSize));
  const minIz = Math.max(0, Math.floor((centerGz - effectiveRadius) / cellSize));
  const maxIz = Math.min(res - 1, Math.ceil((centerGz + effectiveRadius) / cellSize));

  for (let iz = minIz; iz <= maxIz; iz++) {
    const cz = (iz + 0.5) * cellSize;
    for (let ix = minIx; ix <= maxIx; ix++) {
      const cx = (ix + 0.5) * cellSize;
      if (Math.hypot(cx - centerGx, cz - centerGz) <= effectiveRadius) {
        next[iz * res + ix] = paintId;
      }
    }
  }

  return {
    ...terrain,
    splatPalette: next,
  };
}

/**
 * Computes the grid tiles occupied by a stair element (used for both placement and ceiling cutouts).
 * Straight stairs occupy `width x 3` tiles; L-shaped stairs occupy `(width + 1) x (width + 1)` tiles.
 */
export function getStairFootprintTiles(
  stair: Pick<StairElement, 'x' | 'z' | 'rotation' | 'style' | 'width'>
): Array<{ gx: number; gz: number }> {
  const w = Math.max(1, Math.round(stair.width));
  const localCells: Array<[number, number]> = [];

  if (stair.style === 'l_shaped') {
    const size = w + 1;
    for (let dz = 0; dz < size; dz++) {
      for (let dx = 0; dx < size; dx++) {
        localCells.push([dx, dz]);
      }
    }
  } else {
    // Straight stair: width tiles wide, 3 tiles long along local +Z
    for (let dz = 0; dz < 3; dz++) {
      for (let dx = 0; dx < w; dx++) {
        localCells.push([dx, dz]);
      }
    }
  }

  const cos = Math.round(Math.cos(stair.rotation));
  const sin = Math.round(Math.sin(stair.rotation));
  const tiles: Array<{ gx: number; gz: number }> = [];

  for (const [lx, lz] of localCells) {
    // Rotate cell center around (stair.x, stair.z)
    const cx = lx + 0.5;
    const cz = lz + 0.5;
    const rx = cx * cos + cz * sin;
    const rz = -cx * sin + cz * cos;
    const gx = Math.floor(stair.x + rx);
    const gz = Math.floor(stair.z + rz);
    if (gx >= 0 && gx < LOT_SIZE && gz >= 0 && gz < LOT_SIZE) {
      tiles.push({ gx, gz });
    }
  }

  return tiles;
}

/**
 * Returns a Set of `${upperFloor}:${gx}:${gz}` floor tile keys that must be cut out
 * on `upperFloor` to leave open stairwells for stairs rising from `upperFloor - 1`.
 */
export function getStairCutoutTiles(
  stairs: StairElement[],
  upperFloor: FloorLevel
): Set<string> {
  const cutouts = new Set<string>();
  if (upperFloor <= 0) return cutouts;

  const lowerFloor = (upperFloor - 1) as FloorLevel;
  for (const stair of stairs) {
    if (stair.floor !== lowerFloor) continue;
    for (const { gx, gz } of getStairFootprintTiles(stair)) {
      cutouts.add(floorTileKey(upperFloor, gx, gz));
    }
  }

  return cutouts;
}
