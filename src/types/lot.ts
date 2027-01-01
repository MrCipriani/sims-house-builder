/**
 * Canonical Shared TypeScript Contract for Sims House Builder 3D.
 *
 * COORDINATE CONVENTION (Single Source of Truth):
 * - Grid space:
 *   - Lot spans [0, LOT_SIZE] on X and Z (LOT_SIZE = 32 tiles, 1 tile = 1 meter).
 *   - Tile (gx, gz) with integers 0 <= gx < 32, 0 <= gz < 32 covers [gx, gx + 1] x [gz, gz + 1].
 *   - Wall endpoints (x1, z1) -> (x2, z2) lie in grid space [0, 32] (typically integer vertices).
 *   - Placed items (x, z) are stored in continuous grid space [0, 32]; `y` is vertical offset above the floor base.
 *   - Roofs and Pools use (x, z) as their min-corner in grid space with (width, depth) extents.
 * - World space (Three.js right-handed Y-up):
 *   - worldX = gx - LOT_HALF  (maps 0..32 -> -16..+16)
 *   - worldZ = gz - LOT_HALF  (maps 0..32 -> -16..+16)
 *   - worldY = foundationHeight + floor * WALL_HEIGHT + localY
 * - Wall front/back convention:
 *   - Looking from (x1, z1) toward (x2, z2) with unit tangent T = (dx/L, dz/L):
 *   - `front` normal is N_front = (-dz/L, dx/L) (matches Three.js mesh local +Z when rotY = -atan2(dz, dx)).
 *   - `back` normal is N_back = (dz/L, -dx/L) (matches Three.js mesh local -Z).
 */

export const LOT_SIZE = 32;
export const LOT_HALF = LOT_SIZE / 2;
export const WALL_HEIGHT = 3.0;
export const WALL_THICKNESS = 0.18;
export const FENCE_HEIGHT = 1.1;
export const FENCE_THICKNESS = 0.1;
export const MAX_FLOORS = 3;
export const TERRAIN_RES = 65;
export const SPLAT_RES = 64;
export const POOL_DEPTH = 1.8;
export const LOT_SCHEMA_VERSION = 1;

export type FloorLevel = 0 | 1 | 2;
export type WallVisibilityMode = 'up' | 'cutaway' | 'down';
export type LightingPreset = 'morning' | 'afternoon' | 'sunset' | 'night';
export type CameraPreset = 'isometric' | 'topdown' | 'curb';

export type BuildToolMode =
  | 'select'
  | 'wall'
  | 'room'
  | 'fence'
  | 'door'
  | 'window'
  | 'floor'
  | 'wall_paint'
  | 'room_paint'
  | 'roof'
  | 'stair'
  | 'pool'
  | 'terrain_sculpt'
  | 'terrain_paint'
  | 'buy'
  | 'eyedropper'
  | 'sledgehammer';

export type WallSide = 'front' | 'back';
export type WallKind = 'wall' | 'fence';

export interface WallSegment {
  id: string;
  floor: FloorLevel;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  kind: WallKind;
  frontFinishId: string;
  frontCustomColor?: string;
  backFinishId: string;
  backCustomColor?: string;
  /** Optional custom height; defaults to WALL_HEIGHT for walls, FENCE_HEIGHT for fences */
  height?: number;
}

export type OpeningType =
  | 'door'
  | 'double_door'
  | 'archway'
  | 'window_casement'
  | 'window_full'
  | 'window_bay'
  | 'window_round';

export interface Opening {
  id: string;
  wallId: string;
  type: OpeningType;
  /** Distance along the wall from (x1, z1) to the center of the opening */
  offsetAlongWall: number;
  width: number;
  height: number;
  sillHeight: number;
  swatchId: string;
  customColor?: string;
}

export interface FloorTileValue {
  finishId: string;
  customColor?: string;
}

/** Keyed by `${floor}:${gx}:${gz}` */
export type FloorTile = Record<string, FloorTileValue>;
export type FloorTileMap = FloorTile;

export type RoofStyle = 'gabled' | 'hipped' | 'shed' | 'flat';

export interface RoofElement {
  id: string;
  floor: FloorLevel;
  x: number;
  z: number;
  width: number;
  depth: number;
  style: RoofStyle;
  /** Roof pitch in degrees (e.g. 15..55; 0 for flat) */
  pitch: number;
  /** Eave overhang in grid units (e.g. 0..0.6) */
  overhang: number;
  /** Rotation in radians (typically multiples of Math.PI / 2) */
  rotation: number;
  materialId: string;
  customColor?: string;
}

export type StairStyle = 'straight' | 'l_shaped';

export interface StairElement {
  id: string;
  floor: FloorLevel;
  x: number;
  z: number;
  /** Rotation in radians (multiples of Math.PI / 2) */
  rotation: number;
  style: StairStyle;
  /** Width in grid tiles (1 or 2) */
  width: number;
  swatchId: string;
  customColor?: string;
}

export interface PoolZone {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallTileId: string;
  floorTileId: string;
  copingId: string;
  waterTint?: string;
}

export interface TerrainPaintDef {
  id: number;
  key: string;
  name: string;
  color: string;
}

export const TERRAIN_PAINTS: readonly TerrainPaintDef[] = [
  { id: 0, key: 'grass', name: 'Meadow Grass', color: '#6ba84f' },
  { id: 1, key: 'lush_grass', name: 'Lush Lawn', color: '#4f9642' },
  { id: 2, key: 'dirt', name: 'Garden Soil', color: '#8b684c' },
  { id: 3, key: 'sand', name: 'Warm Sand', color: '#d9c59a' },
  { id: 4, key: 'stone', name: 'Cobblestone', color: '#949aa3' },
  { id: 5, key: 'gravel', name: 'Pea Gravel', color: '#b4afa4' },
  { id: 6, key: 'mulch', name: 'Bark Mulch', color: '#6b4732' },
  { id: 7, key: 'clover', name: 'Wild Clover', color: '#7bb55c' },
] as const;

export interface TerrainState {
  resolution: number;
  /** Row-major (iz * resolution + ix), length = resolution * resolution */
  heights: number[];
  splatRes: number;
  /** Row-major (iz * splatRes + ix), values index into TERRAIN_PAINTS */
  splatPalette: number[];
}

export interface PlacedItem {
  id: string;
  catalogId: string;
  floor: FloorLevel;
  x: number;
  y: number;
  z: number;
  rotation: number;
  swatchId: string;
  customColor?: string;
  wallId?: string;
  wallSide?: WallSide;
  hostItemId?: string;
  lightOn?: boolean;
}

export type ItemPlacement =
  | 'floor'
  | 'wall'
  | 'surface'
  | 'ceiling'
  | 'outdoor'
  | 'pool_edge';

export type ItemCategory =
  | 'seating'
  | 'tables'
  | 'beds'
  | 'kitchen'
  | 'bathroom'
  | 'storage'
  | 'lighting'
  | 'decor'
  | 'electronics'
  | 'plants'
  | 'outdoor'
  | 'pool';

export type RoomTag =
  | 'living'
  | 'kitchen'
  | 'dining'
  | 'bedroom'
  | 'bathroom'
  | 'study'
  | 'outdoor'
  | 'kids';

export interface ItemSwatch {
  id: string;
  name: string;
  primary: string;
  secondary?: string;
  accent?: string;
  roughness?: number;
  metalness?: number;
}

export interface CatalogItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rooms: RoomTag[];
  placement: ItemPlacement;
  footprint: { w: number; d: number };
  height: number;
  isSurfaceHost?: boolean;
  surfaceHeight?: number;
  isLight?: boolean;
  lightColor?: string;
  lightIntensity?: number;
  swatches: ItemSwatch[];
  price: number;
  tags: string[];
}

export type FinishCategory =
  | 'wall'
  | 'floor'
  | 'roof'
  | 'pool_wall'
  | 'pool_floor'
  | 'coping'
  | 'fence';

export type FinishPattern =
  | 'solid'
  | 'planks'
  | 'herringbone'
  | 'tiles'
  | 'subway_tile'
  | 'brick'
  | 'siding'
  | 'stucco'
  | 'stone'
  | 'marble'
  | 'carpet'
  | 'wallpaper_stripe'
  | 'wallpaper_damask'
  | 'shingles'
  | 'standing_seam'
  | 'terracotta'
  | 'mosaic'
  | 'concrete';

export interface FinishDef {
  id: string;
  name: string;
  category: FinishCategory;
  color: string;
  secondaryColor?: string;
  roughness: number;
  metalness?: number;
  pattern: FinishPattern;
  repeat?: number;
  price: number;
}

export interface LotState {
  version: number;
  name: string;
  foundationHeight: number;
  walls: WallSegment[];
  openings: Opening[];
  floors: FloorTile;
  roofs: RoofElement[];
  stairs: StairElement[];
  pools: PoolZone[];
  terrain: TerrainState;
  items: PlacedItem[];
}

export interface LotPreset {
  id: string;
  name: string;
  description: string;
  thumbnailColor: string;
  lot: LotState;
}

export type SelectedEntityType =
  | 'wall'
  | 'opening'
  | 'floor'
  | 'roof'
  | 'stair'
  | 'pool'
  | 'item';

export interface SelectedEntity {
  type: SelectedEntityType;
  id: string;
}

export type TerrainBrushMode = 'raise' | 'lower' | 'smooth' | 'flatten';

export interface TerrainBrushConfig {
  mode: TerrainBrushMode;
  radius: number;
  strength: number;
  targetHeight: number;
}

export interface RoofConfig {
  style: RoofStyle;
  pitch: number;
  overhang: number;
  materialId: string;
}

export interface PoolConfig {
  wallTileId: string;
  floorTileId: string;
  copingId: string;
  waterTint?: string;
}

export interface OpeningConfig {
  type: OpeningType;
  width: number;
  height: number;
  sillHeight: number;
  swatchId: string;
}

export interface StairConfig {
  style: StairStyle;
  width: number;
  swatchId: string;
}
