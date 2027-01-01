import {
  FloorLevel,
  FloorTile,
  LOT_SCHEMA_VERSION,
  LOT_SIZE,
  LotState,
  Opening,
  OpeningType,
  PlacedItem,
  PoolZone,
  RoofElement,
  RoofStyle,
  SPLAT_RES,
  StairElement,
  StairStyle,
  TERRAIN_RES,
  TerrainState,
  WallKind,
  WallSegment,
} from '../types/lot';
import { createDefaultTerrain } from './terrainMath';

const VALID_OPENING_TYPES = new Set<OpeningType>([
  'door',
  'double_door',
  'archway',
  'window_casement',
  'window_full',
  'window_bay',
  'window_round',
]);

const VALID_ROOF_STYLES = new Set<RoofStyle>([
  'gabled',
  'hipped',
  'shed',
  'flat',
]);

const VALID_STAIR_STYLES = new Set<StairStyle>(['straight', 'l_shaped']);

export function createEmptyLot(name = 'New Lot'): LotState {
  return {
    version: LOT_SCHEMA_VERSION,
    name,
    foundationHeight: 0.35,
    walls: [],
    openings: [],
    floors: {},
    roofs: [],
    stairs: [],
    pools: [],
    terrain: createDefaultTerrain(),
    items: [],
  };
}

export function cloneLot(lot: LotState): LotState {
  return {
    version: lot.version,
    name: lot.name,
    foundationHeight: lot.foundationHeight,
    walls: lot.walls.map((w) => ({ ...w })),
    openings: lot.openings.map((o) => ({ ...o })),
    floors: Object.fromEntries(
      Object.entries(lot.floors).map(([k, v]) => [k, { ...v }])
    ),
    roofs: lot.roofs.map((r) => ({ ...r })),
    stairs: lot.stairs.map((s) => ({ ...s })),
    pools: lot.pools.map((p) => ({ ...p })),
    terrain: {
      resolution: lot.terrain.resolution,
      heights: lot.terrain.heights.slice(),
      splatRes: lot.terrain.splatRes,
      splatPalette: lot.terrain.splatPalette.slice(),
    },
    items: lot.items.map((i) => ({ ...i })),
  };
}

export function serializeLot(lot: LotState): string {
  return JSON.stringify(lot, null, 2);
}

function asFloor(val: unknown): FloorLevel {
  if (val === 0 || val === 1 || val === 2) return val;
  return 0;
}

function asFiniteNumber(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function asString(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.length > 0 ? val : fallback;
}

function sanitizeTerrain(raw: unknown): TerrainState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultTerrain();
  }
  const obj = raw as Record<string, unknown>;
  const expectedHeights = TERRAIN_RES * TERRAIN_RES;
  const expectedSplat = SPLAT_RES * SPLAT_RES;

  const heights =
    Array.isArray(obj.heights) && obj.heights.length === expectedHeights
      ? obj.heights.map((n) => (typeof n === 'number' && Number.isFinite(n) ? n : 0))
      : new Array<number>(expectedHeights).fill(0);

  const splatPalette =
    Array.isArray(obj.splatPalette) && obj.splatPalette.length === expectedSplat
      ? obj.splatPalette.map((n) =>
          typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0
        )
      : new Array<number>(expectedSplat).fill(0);

  return {
    resolution: TERRAIN_RES,
    heights,
    splatRes: SPLAT_RES,
    splatPalette,
  };
}

/**
 * Parses and validates a serialized JSON string or plain object into a safe LotState.
 * Throws an Error if the JSON cannot be parsed or is not an object.
 */
export function deserializeLot(raw: string | unknown): LotState {
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Invalid lot JSON: failed to parse');
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid lot data: expected a JSON object');
  }

  const obj = parsed as Record<string, unknown>;

  const walls: WallSegment[] = [];
  const wallIds = new Set<string>();
  if (Array.isArray(obj.walls)) {
    for (let i = 0; i < obj.walls.length; i++) {
      const w = obj.walls[i] as Record<string, unknown>;
      if (!w || typeof w !== 'object') continue;
      const id = asString(w.id, `wall_${i}`);
      const kind: WallKind = w.kind === 'fence' ? 'fence' : 'wall';
      const seg: WallSegment = {
        id,
        floor: asFloor(w.floor),
        x1: asFiniteNumber(w.x1, 0),
        z1: asFiniteNumber(w.z1, 0),
        x2: asFiniteNumber(w.x2, 0),
        z2: asFiniteNumber(w.z2, 0),
        kind,
        frontFinishId: asString(w.frontFinishId, 'wall_plaster_warm'),
        backFinishId: asString(w.backFinishId, 'wall_siding_white'),
      };
      if (typeof w.frontCustomColor === 'string') seg.frontCustomColor = w.frontCustomColor;
      if (typeof w.backCustomColor === 'string') seg.backCustomColor = w.backCustomColor;
      if (typeof w.height === 'number' && Number.isFinite(w.height) && w.height > 0) {
        seg.height = w.height;
      }
      walls.push(seg);
      wallIds.add(id);
    }
  }

  const openings: Opening[] = [];
  if (Array.isArray(obj.openings)) {
    for (let i = 0; i < obj.openings.length; i++) {
      const o = obj.openings[i] as Record<string, unknown>;
      if (!o || typeof o !== 'object') continue;
      const wallId = asString(o.wallId, '');
      if (!wallIds.has(wallId)) continue;
      const type: OpeningType = VALID_OPENING_TYPES.has(o.type as OpeningType)
        ? (o.type as OpeningType)
        : 'door';
      const opening: Opening = {
        id: asString(o.id, `opening_${i}`),
        wallId,
        type,
        offsetAlongWall: asFiniteNumber(o.offsetAlongWall, 1),
        width: Math.max(0.4, asFiniteNumber(o.width, 1.0)),
        height: Math.max(0.4, asFiniteNumber(o.height, 2.2)),
        sillHeight: Math.max(0, asFiniteNumber(o.sillHeight, 0)),
        swatchId: asString(o.swatchId, 'white'),
      };
      if (typeof o.customColor === 'string') opening.customColor = o.customColor;
      openings.push(opening);
    }
  }

  const floors: FloorTile = {};
  if (obj.floors && typeof obj.floors === 'object' && !Array.isArray(obj.floors)) {
    for (const [key, val] of Object.entries(obj.floors as Record<string, unknown>)) {
      if (!/^[012]:\d+:\d+$/.test(key)) continue;
      if (!val || typeof val !== 'object') continue;
      const fv = val as Record<string, unknown>;
      floors[key] = {
        finishId: asString(fv.finishId, 'floor_oak_plank'),
        ...(typeof fv.customColor === 'string' ? { customColor: fv.customColor } : {}),
      };
    }
  }

  const roofs: RoofElement[] = [];
  if (Array.isArray(obj.roofs)) {
    for (let i = 0; i < obj.roofs.length; i++) {
      const r = obj.roofs[i] as Record<string, unknown>;
      if (!r || typeof r !== 'object') continue;
      const style: RoofStyle = VALID_ROOF_STYLES.has(r.style as RoofStyle)
        ? (r.style as RoofStyle)
        : 'gabled';
      roofs.push({
        id: asString(r.id, `roof_${i}`),
        floor: asFloor(r.floor),
        x: asFiniteNumber(r.x, 0),
        z: asFiniteNumber(r.z, 0),
        width: Math.max(1, asFiniteNumber(r.width, 4)),
        depth: Math.max(1, asFiniteNumber(r.depth, 4)),
        style,
        pitch: Math.max(0, Math.min(60, asFiniteNumber(r.pitch, 30))),
        overhang: Math.max(0, Math.min(1, asFiniteNumber(r.overhang, 0.35))),
        rotation: asFiniteNumber(r.rotation, 0),
        materialId: asString(r.materialId, 'roof_shingles_charcoal'),
        ...(typeof r.customColor === 'string' ? { customColor: r.customColor } : {}),
      });
    }
  }

  const stairs: StairElement[] = [];
  if (Array.isArray(obj.stairs)) {
    for (let i = 0; i < obj.stairs.length; i++) {
      const s = obj.stairs[i] as Record<string, unknown>;
      if (!s || typeof s !== 'object') continue;
      const style: StairStyle = VALID_STAIR_STYLES.has(s.style as StairStyle)
        ? (s.style as StairStyle)
        : 'straight';
      stairs.push({
        id: asString(s.id, `stair_${i}`),
        floor: asFloor(s.floor),
        x: asFiniteNumber(s.x, 0),
        z: asFiniteNumber(s.z, 0),
        rotation: asFiniteNumber(s.rotation, 0),
        style,
        width: Math.max(1, Math.min(2, Math.round(asFiniteNumber(s.width, 1)))),
        swatchId: asString(s.swatchId, 'oak'),
        ...(typeof s.customColor === 'string' ? { customColor: s.customColor } : {}),
      });
    }
  }

  const pools: PoolZone[] = [];
  if (Array.isArray(obj.pools)) {
    for (let i = 0; i < obj.pools.length; i++) {
      const p = obj.pools[i] as Record<string, unknown>;
      if (!p || typeof p !== 'object') continue;
      const x = Math.max(0, Math.min(LOT_SIZE - 1, Math.floor(asFiniteNumber(p.x, 0))));
      const z = Math.max(0, Math.min(LOT_SIZE - 1, Math.floor(asFiniteNumber(p.z, 0))));
      const width = Math.max(1, Math.min(LOT_SIZE - x, Math.round(asFiniteNumber(p.width, 3))));
      const depth = Math.max(1, Math.min(LOT_SIZE - z, Math.round(asFiniteNumber(p.depth, 3))));
      pools.push({
        id: asString(p.id, `pool_${i}`),
        x,
        z,
        width,
        depth,
        wallTileId: asString(p.wallTileId, 'pool_wall_azure_mosaic'),
        floorTileId: asString(p.floorTileId, 'pool_floor_aqua_tile'),
        copingId: asString(p.copingId, 'coping_travertine'),
        ...(typeof p.waterTint === 'string' ? { waterTint: p.waterTint } : {}),
      });
    }
  }

  const items: PlacedItem[] = [];
  if (Array.isArray(obj.items)) {
    for (let i = 0; i < obj.items.length; i++) {
      const it = obj.items[i] as Record<string, unknown>;
      if (!it || typeof it !== 'object') continue;
      const placed: PlacedItem = {
        id: asString(it.id, `item_${i}`),
        catalogId: asString(it.catalogId, 'sofa_modern'),
        floor: asFloor(it.floor),
        x: asFiniteNumber(it.x, 16),
        y: asFiniteNumber(it.y, 0),
        z: asFiniteNumber(it.z, 16),
        rotation: asFiniteNumber(it.rotation, 0),
        swatchId: asString(it.swatchId, 'default'),
      };
      if (typeof it.customColor === 'string') placed.customColor = it.customColor;
      if (typeof it.wallId === 'string') placed.wallId = it.wallId;
      if (it.wallSide === 'front' || it.wallSide === 'back') placed.wallSide = it.wallSide;
      if (typeof it.hostItemId === 'string') placed.hostItemId = it.hostItemId;
      if (typeof it.lightOn === 'boolean') placed.lightOn = it.lightOn;
      items.push(placed);
    }
  }

  return {
    version: asFiniteNumber(obj.version, LOT_SCHEMA_VERSION),
    name: asString(obj.name, 'Imported Lot'),
    foundationHeight: Math.max(
      0,
      Math.min(1.2, asFiniteNumber(obj.foundationHeight, 0.35))
    ),
    walls,
    openings,
    floors,
    roofs,
    stairs,
    pools,
    terrain: sanitizeTerrain(obj.terrain),
    items,
  };
}
