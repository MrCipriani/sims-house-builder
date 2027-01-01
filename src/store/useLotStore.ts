import { create } from 'zustand';
import {
  BuildToolMode,
  CameraPreset,
  FloorLevel,
  LOT_SIZE,
  LightingPreset,
  LotState,
  Opening,
  OpeningConfig,
  OpeningType,
  PlacedItem,
  PoolConfig,
  PoolZone,
  RoofConfig,
  RoofElement,
  SelectedEntity,
  SelectedEntityType,
  StairConfig,
  StairElement,
  TerrainBrushConfig,
  WallKind,
  WallSegment,
  WallSide,
  WallVisibilityMode,
} from '../types/lot';
import { floorTileKey } from '../engine/grid';
import { detectRoomAt } from '../engine/roomDetect';
import {
  cloneLot,
  createEmptyLot,
  deserializeLot,
  serializeLot,
} from '../engine/serialization';
import {
  applyTerrainPaint,
  applyTerrainSculpt,
  buildProtectedVertexMask,
  createDefaultTerrain,
} from '../engine/terrainMath';
import { canPlaceOpeningOnWall, clampOpeningOffset, getWallLength } from '../engine/wallSplit';

export const MAX_HISTORY_STEPS = 60;
export const AUTOSAVE_STORAGE_KEY = 'sims-house-builder:autosave:v1';

let idCounter = 1;
function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${idCounter++}_${rand}`;
}

export function loadAutosavedLot(): LotState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeLot(raw);
  } catch {
    return null;
  }
}

export function clearAutosavedLot(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleAutosave(lot: LotState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(AUTOSAVE_STORAGE_KEY, serializeLot(lot));
    } catch {
      // ignore quota/private-mode errors
    }
  }, 450);
}

export interface AddWallParams {
  floor?: FloorLevel;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  kind?: WallKind;
  frontFinishId?: string;
  backFinishId?: string;
  frontCustomColor?: string;
  backCustomColor?: string;
  height?: number;
}

export interface AddRoomParams {
  floor?: FloorLevel;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  wallFrontFinishId?: string;
  wallBackFinishId?: string;
  floorFinishId?: string;
  floorCustomColor?: string;
}

export interface AddOpeningParams {
  wallId: string;
  type: OpeningType;
  offsetAlongWall: number;
  width: number;
  height: number;
  sillHeight: number;
  swatchId?: string;
  customColor?: string;
}

export interface LotStoreState {
  // Core lot data & 60-step undo/redo history
  lot: LotState;
  past: LotState[];
  future: LotState[];
  canUndo: boolean;
  canRedo: boolean;

  // UI & Build/Buy mode state
  activeTab: 'build' | 'buy';
  activeTool: BuildToolMode;
  activeFloor: FloorLevel;
  wallVisibility: WallVisibilityMode;
  lightingPreset: LightingPreset;
  cameraPreset: CameraPreset;
  cameraActionTick: number;
  showGrid: boolean;
  freeMove: boolean;
  placementRotation: number;
  selectedCatalogId: string | null;
  selectedFinishId: string;
  selectedSwatchId: string;
  selectedCustomColor: string | null;
  selectedEntity: SelectedEntity | null;
  terrainBrush: TerrainBrushConfig;
  terrainPaintId: number;
  roofConfig: RoofConfig;
  poolConfig: PoolConfig;
  openingConfig: OpeningConfig;
  stairConfig: StairConfig;
  screenshotTrigger: number;

  // History actions
  undo: () => void;
  redo: () => void;
  pushHistorySnapshot: () => void;

  // Lot CRUD actions
  addWall: (params: AddWallParams) => string | null;
  addRoom: (params: AddRoomParams) => { wallIds: string[]; tilesAdded: number };
  updateWallFinish: (
    wallId: string,
    side: WallSide | 'both',
    finishId: string,
    customColor?: string
  ) => void;
  paintRoomWalls: (
    floor: FloorLevel,
    clickGx: number,
    clickGz: number,
    finishId: string,
    customColor?: string
  ) => boolean;
  paintRoomFloor: (
    floor: FloorLevel,
    clickGx: number,
    clickGz: number,
    finishId: string,
    customColor?: string
  ) => boolean;
  setFloorTile: (
    floor: FloorLevel,
    gx: number,
    gz: number,
    finishId: string | null,
    customColor?: string
  ) => void;
  setFloorTilesBatch: (
    tiles: Array<{ floor: FloorLevel; gx: number; gz: number }>,
    finishId: string | null,
    customColor?: string
  ) => void;
  addOpening: (params: AddOpeningParams) => string | null;
  updateOpening: (
    openingId: string,
    patch: Partial<Omit<Opening, 'id' | 'wallId'>>
  ) => void;
  addRoof: (params: Omit<RoofElement, 'id'>) => string;
  updateRoof: (
    roofId: string,
    patch: Partial<Omit<RoofElement, 'id'>>
  ) => void;
  addStair: (params: Omit<StairElement, 'id'>) => string;
  updateStair: (
    stairId: string,
    patch: Partial<Omit<StairElement, 'id'>>
  ) => void;
  addPool: (params: Omit<PoolZone, 'id'>) => string;
  updatePoolStyle: (
    poolId: string,
    patch: Partial<
      Pick<PoolZone, 'wallTileId' | 'floorTileId' | 'copingId' | 'waterTint'>
    >
  ) => void;
  sculptTerrain: (
    centerGx: number,
    centerGz: number,
    brushOverride?: Partial<TerrainBrushConfig>,
    recordHistory?: boolean
  ) => void;
  paintTerrain: (
    centerGx: number,
    centerGz: number,
    radius?: number,
    paintId?: number,
    recordHistory?: boolean
  ) => void;
  resetTerrain: () => void;
  placeItem: (params: Omit<PlacedItem, 'id'>) => string;
  moveItem: (
    itemId: string,
    patch: Partial<
      Pick<
        PlacedItem,
        'floor' | 'x' | 'y' | 'z' | 'rotation' | 'wallId' | 'wallSide' | 'hostItemId'
      >
    >
  ) => void;
  updateItemSwatch: (
    itemId: string,
    swatchId: string,
    customColor?: string
  ) => void;
  toggleItemLight: (itemId: string, forceState?: boolean) => void;
  deleteEntity: (type: SelectedEntityType, id: string) => void;
  eyedropperPick: (target: {
    type: SelectedEntityType;
    id: string;
    wallSide?: WallSide;
  }) => void;
  loadLot: (lot: LotState, clearHistory?: boolean) => void;
  setLotName: (name: string) => void;
  setFoundationHeight: (height: number) => void;

  // UI state setters
  setActiveTab: (tab: 'build' | 'buy') => void;
  setActiveTool: (tool: BuildToolMode) => void;
  setActiveFloor: (floor: FloorLevel) => void;
  setWallVisibility: (mode: WallVisibilityMode) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  triggerCameraAction: () => void;
  setShowGrid: (show: boolean) => void;
  toggleGrid: () => void;
  setFreeMove: (enabled: boolean) => void;
  toggleFreeMove: () => void;
  setPlacementRotation: (rad: number) => void;
  rotatePlacement: (deltaRad?: number) => void;
  setSelectedCatalogId: (id: string | null) => void;
  setSelectedFinishId: (id: string) => void;
  setSelectedSwatchId: (id: string) => void;
  setSelectedCustomColor: (color: string | null) => void;
  setSelectedEntity: (entity: SelectedEntity | null) => void;
  setTerrainBrush: (patch: Partial<TerrainBrushConfig>) => void;
  setTerrainPaintId: (id: number) => void;
  setRoofConfig: (patch: Partial<RoofConfig>) => void;
  setPoolConfig: (patch: Partial<PoolConfig>) => void;
  setOpeningConfig: (patch: Partial<OpeningConfig>) => void;
  setStairConfig: (patch: Partial<StairConfig>) => void;
  triggerScreenshot: () => void;
}

function wallsMatch(a: WallSegment, b: Pick<WallSegment, 'floor' | 'x1' | 'z1' | 'x2' | 'z2'>): boolean {
  if (a.floor !== b.floor) return false;
  const eps = 1e-4;
  const sameDir =
    Math.abs(a.x1 - b.x1) < eps &&
    Math.abs(a.z1 - b.z1) < eps &&
    Math.abs(a.x2 - b.x2) < eps &&
    Math.abs(a.z2 - b.z2) < eps;
  const revDir =
    Math.abs(a.x1 - b.x2) < eps &&
    Math.abs(a.z1 - b.z2) < eps &&
    Math.abs(a.x2 - b.x1) < eps &&
    Math.abs(a.z2 - b.z1) < eps;
  return sameDir || revDir;
}

export const useLotStore = create<LotStoreState>((set, get) => {
  const commitLot = (
    updater: (lot: LotState) => LotState,
    recordHistory = true
  ) => {
    set((state) => {
      const nextLot = updater(state.lot);
      if (nextLot === state.lot) return state;

      scheduleAutosave(nextLot);

      if (!recordHistory) {
        return { lot: nextLot };
      }

      const nextPast = [...state.past, cloneLot(state.lot)];
      if (nextPast.length > MAX_HISTORY_STEPS) {
        nextPast.splice(0, nextPast.length - MAX_HISTORY_STEPS);
      }

      return {
        lot: nextLot,
        past: nextPast,
        future: [],
        canUndo: nextPast.length > 0,
        canRedo: false,
      };
    });
  };

  return {
    lot: createEmptyLot('Willow Creek Lot'),
    past: [],
    future: [],
    canUndo: false,
    canRedo: false,

    activeTab: 'build',
    activeTool: 'select',
    activeFloor: 0,
    wallVisibility: 'cutaway',
    lightingPreset: 'afternoon',
    cameraPreset: 'isometric',
    cameraActionTick: 0,
    showGrid: true,
    freeMove: false,
    placementRotation: 0,
    selectedCatalogId: null,
    selectedFinishId: 'wall_plaster_warm',
    selectedSwatchId: 'default',
    selectedCustomColor: null,
    selectedEntity: null,
    terrainBrush: {
      mode: 'raise',
      radius: 3.0,
      strength: 0.35,
      targetHeight: 0,
    },
    terrainPaintId: 1,
    roofConfig: {
      style: 'gabled',
      pitch: 30,
      overhang: 0.35,
      materialId: 'roof_shingles_charcoal',
    },
    poolConfig: {
      wallTileId: 'pool_wall_azure_mosaic',
      floorTileId: 'pool_floor_aqua_tile',
      copingId: 'coping_travertine',
    },
    openingConfig: {
      type: 'door',
      width: 1.0,
      height: 2.2,
      sillHeight: 0,
      swatchId: 'oak',
    },
    stairConfig: {
      style: 'straight',
      width: 1,
      swatchId: 'oak',
    },
    screenshotTrigger: 0,

    undo: () => {
      set((state) => {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        const nextPast = state.past.slice(0, -1);
        const nextFuture = [cloneLot(state.lot), ...state.future].slice(
          0,
          MAX_HISTORY_STEPS
        );
        scheduleAutosave(previous);
        return {
          lot: cloneLot(previous),
          past: nextPast,
          future: nextFuture,
          canUndo: nextPast.length > 0,
          canRedo: nextFuture.length > 0,
          selectedEntity: null,
        };
      });
    },

    redo: () => {
      set((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        const nextFuture = state.future.slice(1);
        const nextPast = [...state.past, cloneLot(state.lot)].slice(
          -MAX_HISTORY_STEPS
        );
        scheduleAutosave(next);
        return {
          lot: cloneLot(next),
          past: nextPast,
          future: nextFuture,
          canUndo: nextPast.length > 0,
          canRedo: nextFuture.length > 0,
          selectedEntity: null,
        };
      });
    },

    pushHistorySnapshot: () => {
      set((state) => {
        const nextPast = [...state.past, cloneLot(state.lot)];
        if (nextPast.length > MAX_HISTORY_STEPS) {
          nextPast.splice(0, nextPast.length - MAX_HISTORY_STEPS);
        }
        return {
          past: nextPast,
          future: [],
          canUndo: nextPast.length > 0,
          canRedo: false,
        };
      });
    },

    addWall: (params) => {
      const state = get();
      const floor = params.floor ?? state.activeFloor;
      const len = Math.hypot(params.x2 - params.x1, params.z2 - params.z1);
      if (len < 0.25) return null;

      const candidate = {
        floor,
        x1: params.x1,
        z1: params.z1,
        x2: params.x2,
        z2: params.z2,
      };
      const existing = state.lot.walls.find((w) => wallsMatch(w, candidate));
      if (existing) return existing.id;

      const id = makeId(params.kind === 'fence' ? 'fence' : 'wall');
      const seg: WallSegment = {
        id,
        floor,
        x1: params.x1,
        z1: params.z1,
        x2: params.x2,
        z2: params.z2,
        kind: params.kind ?? 'wall',
        frontFinishId:
          params.frontFinishId ??
          (params.kind === 'fence' ? 'fence_white_picket' : 'wall_plaster_warm'),
        backFinishId:
          params.backFinishId ??
          (params.kind === 'fence' ? 'fence_white_picket' : 'wall_siding_white'),
        ...(params.frontCustomColor ? { frontCustomColor: params.frontCustomColor } : {}),
        ...(params.backCustomColor ? { backCustomColor: params.backCustomColor } : {}),
        ...(params.height ? { height: params.height } : {}),
      };

      commitLot((lot) => ({
        ...lot,
        walls: [...lot.walls, seg],
      }));
      return id;
    },

    addRoom: (params) => {
      const state = get();
      const floor = params.floor ?? state.activeFloor;
      const minX = Math.max(0, Math.min(LOT_SIZE, Math.round(Math.min(params.x1, params.x2))));
      const maxX = Math.max(0, Math.min(LOT_SIZE, Math.round(Math.max(params.x1, params.x2))));
      const minZ = Math.max(0, Math.min(LOT_SIZE, Math.round(Math.min(params.z1, params.z2))));
      const maxZ = Math.max(0, Math.min(LOT_SIZE, Math.round(Math.max(params.z1, params.z2))));

      if (maxX - minX < 1 || maxZ - minZ < 1) {
        return { wallIds: [], tilesAdded: 0 };
      }

      const frontFinish = params.wallFrontFinishId ?? 'wall_plaster_warm';
      const backFinish = params.wallBackFinishId ?? 'wall_siding_white';
      const floorFinish = params.floorFinishId ?? 'floor_oak_plank';

      // Clockwise perimeter ensures every wall's `front` normal points INWARD
      const perimeter: Array<[number, number, number, number]> = [
        [minX, minZ, maxX, minZ], // north
        [maxX, minZ, maxX, maxZ], // east
        [maxX, maxZ, minX, maxZ], // south
        [minX, maxZ, minX, minZ], // west
      ];

      const wallIds: string[] = [];
      let tilesAdded = 0;

      commitLot((lot) => {
        const nextWalls = [...lot.walls];
        for (const [x1, z1, x2, z2] of perimeter) {
          const dup = nextWalls.find((w) =>
            wallsMatch(w, { floor, x1, z1, x2, z2 })
          );
          if (dup) {
            wallIds.push(dup.id);
          } else {
            const id = makeId('wall');
            wallIds.push(id);
            nextWalls.push({
              id,
              floor,
              x1,
              z1,
              x2,
              z2,
              kind: 'wall',
              frontFinishId: frontFinish,
              backFinishId: backFinish,
            });
          }
        }

        const nextFloors = { ...lot.floors };
        for (let gz = minZ; gz < maxZ; gz++) {
          for (let gx = minX; gx < maxX; gx++) {
            const key = floorTileKey(floor, gx, gz);
            nextFloors[key] = {
              finishId: floorFinish,
              ...(params.floorCustomColor
                ? { customColor: params.floorCustomColor }
                : {}),
            };
            tilesAdded++;
          }
        }

        return {
          ...lot,
          walls: nextWalls,
          floors: nextFloors,
        };
      });

      return { wallIds, tilesAdded };
    },

    updateWallFinish: (wallId, side, finishId, customColor) => {
      commitLot((lot) => {
        const idx = lot.walls.findIndex((w) => w.id === wallId);
        if (idx === -1) return lot;
        const nextWalls = lot.walls.slice();
        const w = { ...nextWalls[idx] };
        if (side === 'front' || side === 'both') {
          w.frontFinishId = finishId;
          if (customColor) w.frontCustomColor = customColor;
          else delete w.frontCustomColor;
        }
        if (side === 'back' || side === 'both') {
          w.backFinishId = finishId;
          if (customColor) w.backCustomColor = customColor;
          else delete w.backCustomColor;
        }
        nextWalls[idx] = w;
        return { ...lot, walls: nextWalls };
      });
    },

    paintRoomWalls: (floor, clickGx, clickGz, finishId, customColor) => {
      const room = detectRoomAt(floor, clickGx, clickGz, get().lot.walls);
      if (!room || room.wallFaces.length === 0) return false;

      const faceMap = new Map<string, Set<WallSide>>();
      for (const face of room.wallFaces) {
        if (!faceMap.has(face.wallId)) faceMap.set(face.wallId, new Set());
        faceMap.get(face.wallId)!.add(face.side);
      }

      commitLot((lot) => ({
        ...lot,
        walls: lot.walls.map((w) => {
          const sides = faceMap.get(w.id);
          if (!sides) return w;
          const next = { ...w };
          if (sides.has('front')) {
            next.frontFinishId = finishId;
            if (customColor) next.frontCustomColor = customColor;
            else delete next.frontCustomColor;
          }
          if (sides.has('back')) {
            next.backFinishId = finishId;
            if (customColor) next.backCustomColor = customColor;
            else delete next.backCustomColor;
          }
          return next;
        }),
      }));

      return true;
    },

    paintRoomFloor: (floor, clickGx, clickGz, finishId, customColor) => {
      const room = detectRoomAt(floor, clickGx, clickGz, get().lot.walls);
      if (!room || room.tiles.length === 0) return false;

      commitLot((lot) => {
        const nextFloors = { ...lot.floors };
        for (const { gx, gz } of room.tiles) {
          nextFloors[floorTileKey(floor, gx, gz)] = {
            finishId,
            ...(customColor ? { customColor } : {}),
          };
        }
        return { ...lot, floors: nextFloors };
      });

      return true;
    },

    setFloorTile: (floor, gx, gz, finishId, customColor) => {
      const ix = Math.floor(gx);
      const iz = Math.floor(gz);
      if (ix < 0 || ix >= LOT_SIZE || iz < 0 || iz >= LOT_SIZE) return;
      const key = floorTileKey(floor, ix, iz);

      commitLot((lot) => {
        const nextFloors = { ...lot.floors };
        if (finishId === null) {
          if (!(key in nextFloors)) return lot;
          delete nextFloors[key];
        } else {
          nextFloors[key] = {
            finishId,
            ...(customColor ? { customColor } : {}),
          };
        }
        return { ...lot, floors: nextFloors };
      });
    },

    setFloorTilesBatch: (tiles, finishId, customColor) => {
      if (tiles.length === 0) return;
      commitLot((lot) => {
        const nextFloors = { ...lot.floors };
        for (const { floor, gx, gz } of tiles) {
          const ix = Math.floor(gx);
          const iz = Math.floor(gz);
          if (ix < 0 || ix >= LOT_SIZE || iz < 0 || iz >= LOT_SIZE) continue;
          const key = floorTileKey(floor, ix, iz);
          if (finishId === null) {
            delete nextFloors[key];
          } else {
            nextFloors[key] = {
              finishId,
              ...(customColor ? { customColor } : {}),
            };
          }
        }
        return { ...lot, floors: nextFloors };
      });
    },

    addOpening: (params) => {
      const lot = get().lot;
      const wall = lot.walls.find((w) => w.id === params.wallId);
      if (!wall || wall.kind === 'fence') return null;

      const wallLen = getWallLength(wall);
      const clampedOffset = clampOpeningOffset(
        wallLen,
        params.width,
        params.offsetAlongWall
      );

      if (
        !canPlaceOpeningOnWall(
          wall,
          lot.openings,
          clampedOffset,
          params.width
        )
      ) {
        return null;
      }

      const id = makeId('opening');
      const opening: Opening = {
        id,
        wallId: params.wallId,
        type: params.type,
        offsetAlongWall: clampedOffset,
        width: params.width,
        height: params.height,
        sillHeight: params.sillHeight,
        swatchId: params.swatchId ?? 'white',
        ...(params.customColor ? { customColor: params.customColor } : {}),
      };

      commitLot((cur) => ({
        ...cur,
        openings: [...cur.openings, opening],
      }));
      return id;
    },

    updateOpening: (openingId, patch) => {
      commitLot((lot) => {
        const idx = lot.openings.findIndex((o) => o.id === openingId);
        if (idx === -1) return lot;
        const next = lot.openings.slice();
        next[idx] = { ...next[idx], ...patch };
        return { ...lot, openings: next };
      });
    },

    addRoof: (params) => {
      const id = makeId('roof');
      const roof: RoofElement = { ...params, id };
      commitLot((lot) => ({
        ...lot,
        roofs: [...lot.roofs, roof],
      }));
      return id;
    },

    updateRoof: (roofId, patch) => {
      commitLot((lot) => {
        const idx = lot.roofs.findIndex((r) => r.id === roofId);
        if (idx === -1) return lot;
        const next = lot.roofs.slice();
        next[idx] = { ...next[idx], ...patch };
        return { ...lot, roofs: next };
      });
    },

    addStair: (params) => {
      const id = makeId('stair');
      const stair: StairElement = { ...params, id };
      commitLot((lot) => ({
        ...lot,
        stairs: [...lot.stairs, stair],
      }));
      return id;
    },

    updateStair: (stairId, patch) => {
      commitLot((lot) => {
        const idx = lot.stairs.findIndex((s) => s.id === stairId);
        if (idx === -1) return lot;
        const next = lot.stairs.slice();
        next[idx] = { ...next[idx], ...patch };
        return { ...lot, stairs: next };
      });
    },

    addPool: (params) => {
      const id = makeId('pool');
      const x = Math.max(0, Math.min(LOT_SIZE - 1, Math.floor(params.x)));
      const z = Math.max(0, Math.min(LOT_SIZE - 1, Math.floor(params.z)));
      const width = Math.max(1, Math.min(LOT_SIZE - x, Math.round(params.width)));
      const depth = Math.max(1, Math.min(LOT_SIZE - z, Math.round(params.depth)));

      const pool: PoolZone = {
        ...params,
        id,
        x,
        z,
        width,
        depth,
      };

      commitLot((lot) => {
        const nextFloors = { ...lot.floors };
        for (let gz = z; gz < z + depth; gz++) {
          for (let gx = x; gx < x + width; gx++) {
            delete nextFloors[floorTileKey(0, gx, gz)];
          }
        }
        return {
          ...lot,
          floors: nextFloors,
          pools: [...lot.pools, pool],
        };
      });

      return id;
    },

    updatePoolStyle: (poolId, patch) => {
      commitLot((lot) => {
        const idx = lot.pools.findIndex((p) => p.id === poolId);
        if (idx === -1) return lot;
        const next = lot.pools.slice();
        next[idx] = { ...next[idx], ...patch };
        return { ...lot, pools: next };
      });
    },

    sculptTerrain: (centerGx, centerGz, brushOverride, recordHistory = true) => {
      const brush: TerrainBrushConfig = {
        ...get().terrainBrush,
        ...brushOverride,
      };
      commitLot((lot) => {
        const protectedMask = buildProtectedVertexMask(
          lot,
          lot.terrain.resolution
        );
        const nextTerrain = applyTerrainSculpt(
          lot.terrain,
          centerGx,
          centerGz,
          brush,
          protectedMask
        );
        return { ...lot, terrain: nextTerrain };
      }, recordHistory);
    },

    paintTerrain: (
      centerGx,
      centerGz,
      radius,
      paintId,
      recordHistory = true
    ) => {
      const state = get();
      const effectiveRadius = radius ?? state.terrainBrush.radius;
      const effectivePaint = paintId ?? state.terrainPaintId;
      commitLot((lot) => ({
        ...lot,
        terrain: applyTerrainPaint(
          lot.terrain,
          centerGx,
          centerGz,
          effectiveRadius,
          effectivePaint
        ),
      }), recordHistory);
    },

    resetTerrain: () => {
      commitLot((lot) => ({
        ...lot,
        terrain: createDefaultTerrain(),
      }));
    },

    placeItem: (params) => {
      const id = makeId('item');
      const item: PlacedItem = { ...params, id };
      commitLot((lot) => ({
        ...lot,
        items: [...lot.items, item],
      }));
      return id;
    },

    moveItem: (itemId, patch) => {
      commitLot((lot) => {
        const idx = lot.items.findIndex((i) => i.id === itemId);
        if (idx === -1) return lot;
        const next = lot.items.slice();
        next[idx] = { ...next[idx], ...patch };
        return { ...lot, items: next };
      });
    },

    updateItemSwatch: (itemId, swatchId, customColor) => {
      commitLot((lot) => {
        const idx = lot.items.findIndex((i) => i.id === itemId);
        if (idx === -1) return lot;
        const next = lot.items.slice();
        const item = { ...next[idx], swatchId };
        if (customColor) item.customColor = customColor;
        else delete item.customColor;
        next[idx] = item;
        return { ...lot, items: next };
      });
    },

    toggleItemLight: (itemId, forceState) => {
      commitLot((lot) => {
        const idx = lot.items.findIndex((i) => i.id === itemId);
        if (idx === -1) return lot;
        const next = lot.items.slice();
        const current = next[idx].lightOn ?? true;
        next[idx] = {
          ...next[idx],
          lightOn: forceState !== undefined ? forceState : !current,
        };
        return { ...lot, items: next };
      });
    },

    deleteEntity: (type, id) => {
      commitLot((lot) => {
        switch (type) {
          case 'wall': {
            if (!lot.walls.some((w) => w.id === id)) return lot;
            return {
              ...lot,
              walls: lot.walls.filter((w) => w.id !== id),
              openings: lot.openings.filter((o) => o.wallId !== id),
              items: lot.items.filter((i) => i.wallId !== id),
            };
          }
          case 'opening': {
            if (!lot.openings.some((o) => o.id === id)) return lot;
            return {
              ...lot,
              openings: lot.openings.filter((o) => o.id !== id),
            };
          }
          case 'floor': {
            if (!(id in lot.floors)) return lot;
            const nextFloors = { ...lot.floors };
            delete nextFloors[id];
            return { ...lot, floors: nextFloors };
          }
          case 'roof': {
            if (!lot.roofs.some((r) => r.id === id)) return lot;
            return { ...lot, roofs: lot.roofs.filter((r) => r.id !== id) };
          }
          case 'stair': {
            if (!lot.stairs.some((s) => s.id === id)) return lot;
            return { ...lot, stairs: lot.stairs.filter((s) => s.id !== id) };
          }
          case 'pool': {
            if (!lot.pools.some((p) => p.id === id)) return lot;
            return { ...lot, pools: lot.pools.filter((p) => p.id !== id) };
          }
          case 'item': {
            if (!lot.items.some((i) => i.id === id)) return lot;
            return {
              ...lot,
              items: lot.items
                .filter((i) => i.id !== id)
                .map((i) =>
                  i.hostItemId === id
                    ? { ...i, hostItemId: undefined, y: 0 }
                    : i
                ),
            };
          }
          default:
            return lot;
        }
      });

      const selected = get().selectedEntity;
      if (selected && selected.type === type && selected.id === id) {
        set({ selectedEntity: null });
      }
    },

    eyedropperPick: ({ type, id, wallSide }) => {
      const lot = get().lot;
      switch (type) {
        case 'wall': {
          const w = lot.walls.find((x) => x.id === id);
          if (!w) return;
          const finishId =
            wallSide === 'back' ? w.backFinishId : w.frontFinishId;
          const customColor =
            wallSide === 'back' ? w.backCustomColor : w.frontCustomColor;
          set({
            activeTab: 'build',
            activeTool: w.kind === 'fence' ? 'fence' : 'wall_paint',
            selectedFinishId: finishId,
            selectedCustomColor: customColor ?? null,
          });
          break;
        }
        case 'floor': {
          const tile = lot.floors[id];
          if (!tile) return;
          set({
            activeTab: 'build',
            activeTool: 'floor',
            selectedFinishId: tile.finishId,
            selectedCustomColor: tile.customColor ?? null,
          });
          break;
        }
        case 'opening': {
          const op = lot.openings.find((x) => x.id === id);
          if (!op) return;
          const isDoor =
            op.type === 'door' ||
            op.type === 'double_door' ||
            op.type === 'archway';
          set({
            activeTab: 'build',
            activeTool: isDoor ? 'door' : 'window',
            openingConfig: {
              type: op.type,
              width: op.width,
              height: op.height,
              sillHeight: op.sillHeight,
              swatchId: op.swatchId,
            },
            selectedSwatchId: op.swatchId,
            selectedCustomColor: op.customColor ?? null,
          });
          break;
        }
        case 'roof': {
          const r = lot.roofs.find((x) => x.id === id);
          if (!r) return;
          set({
            activeTab: 'build',
            activeTool: 'roof',
            roofConfig: {
              style: r.style,
              pitch: r.pitch,
              overhang: r.overhang,
              materialId: r.materialId,
            },
            selectedCustomColor: r.customColor ?? null,
          });
          break;
        }
        case 'stair': {
          const s = lot.stairs.find((x) => x.id === id);
          if (!s) return;
          set({
            activeTab: 'build',
            activeTool: 'stair',
            stairConfig: {
              style: s.style,
              width: s.width,
              swatchId: s.swatchId,
            },
            selectedSwatchId: s.swatchId,
            selectedCustomColor: s.customColor ?? null,
          });
          break;
        }
        case 'pool': {
          const p = lot.pools.find((x) => x.id === id);
          if (!p) return;
          set({
            activeTab: 'build',
            activeTool: 'pool',
            poolConfig: {
              wallTileId: p.wallTileId,
              floorTileId: p.floorTileId,
              copingId: p.copingId,
              waterTint: p.waterTint,
            },
          });
          break;
        }
        case 'item': {
          const item = lot.items.find((x) => x.id === id);
          if (!item) return;
          set({
            activeTab: 'buy',
            activeTool: 'buy',
            selectedCatalogId: item.catalogId,
            selectedSwatchId: item.swatchId,
            selectedCustomColor: item.customColor ?? null,
            placementRotation: item.rotation,
          });
          break;
        }
      }
    },

    loadLot: (nextLot, clearHistory = false) => {
      const cloned = cloneLot(nextLot);
      scheduleAutosave(cloned);
      if (clearHistory) {
        set({
          lot: cloned,
          past: [],
          future: [],
          canUndo: false,
          canRedo: false,
          selectedEntity: null,
        });
      } else {
        commitLot(() => cloned, true);
        set({ selectedEntity: null });
      }
    },

    setLotName: (name) => {
      commitLot((lot) => ({ ...lot, name }));
    },

    setFoundationHeight: (height) => {
      const clamped = Math.max(0, Math.min(1.2, height));
      commitLot((lot) => ({ ...lot, foundationHeight: clamped }));
    },

    setActiveTab: (activeTab) => set({ activeTab }),
    setActiveTool: (activeTool) => set({ activeTool }),
    setActiveFloor: (activeFloor) => set({ activeFloor }),
    setWallVisibility: (wallVisibility) => set({ wallVisibility }),
    setLightingPreset: (lightingPreset) => set({ lightingPreset }),
    setCameraPreset: (cameraPreset) =>
      set((s) => ({
        cameraPreset,
        cameraActionTick: s.cameraActionTick + 1,
      })),
    triggerCameraAction: () =>
      set((s) => ({ cameraActionTick: s.cameraActionTick + 1 })),
    setShowGrid: (showGrid) => set({ showGrid }),
    toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
    setFreeMove: (freeMove) => set({ freeMove }),
    toggleFreeMove: () => set((s) => ({ freeMove: !s.freeMove })),
    setPlacementRotation: (placementRotation) => set({ placementRotation }),
    rotatePlacement: (deltaRad = Math.PI / 2) =>
      set((s) => ({
        placementRotation: (s.placementRotation + deltaRad) % (Math.PI * 2),
      })),
    setSelectedCatalogId: (selectedCatalogId) => set({ selectedCatalogId }),
    setSelectedFinishId: (selectedFinishId) => set({ selectedFinishId }),
    setSelectedSwatchId: (selectedSwatchId) => set({ selectedSwatchId }),
    setSelectedCustomColor: (selectedCustomColor) =>
      set({ selectedCustomColor }),
    setSelectedEntity: (selectedEntity) => set({ selectedEntity }),
    setTerrainBrush: (patch) =>
      set((s) => ({ terrainBrush: { ...s.terrainBrush, ...patch } })),
    setTerrainPaintId: (terrainPaintId) => set({ terrainPaintId }),
    setRoofConfig: (patch) =>
      set((s) => ({ roofConfig: { ...s.roofConfig, ...patch } })),
    setPoolConfig: (patch) =>
      set((s) => ({ poolConfig: { ...s.poolConfig, ...patch } })),
    setOpeningConfig: (patch) =>
      set((s) => ({ openingConfig: { ...s.openingConfig, ...patch } })),
    setStairConfig: (patch) =>
      set((s) => ({ stairConfig: { ...s.stairConfig, ...patch } })),
    triggerScreenshot: () =>
      set((s) => ({ screenshotTrigger: s.screenshotTrigger + 1 })),
  };
});
