import { createContext, useContext } from 'react';
import {
  FloorLevel,
  LOT_HALF,
  SelectedEntity,
  WallSegment,
  WallVisibilityMode,
} from '../types/lot';

export interface SceneHoverContextValue {
  hoveredEntity: SelectedEntity | null;
  setHoveredEntity: (entity: SelectedEntity | null) => void;
  /** True when the user is actively dragging a tool stroke so CameraRig disables orbit temporarily */
  isToolDragging: boolean;
  setIsToolDragging: (dragging: boolean) => void;
  /** Item ID currently being dragged in Select mode */
  draggingItemId: string | null;
  setDraggingItemId: (id: string | null) => void;
}

export const SceneHoverContext = createContext<SceneHoverContextValue>({
  hoveredEntity: null,
  setHoveredEntity: () => {},
  isToolDragging: false,
  setIsToolDragging: () => {},
  draggingItemId: null,
  setDraggingItemId: () => {},
});

export function useSceneHover(): SceneHoverContextValue {
  return useContext(SceneHoverContext);
}

/** Colors used for openings (doors/windows/stairs) by swatchId */
export const OPENING_SWATCH_COLORS: Record<
  string,
  { primary: string; secondary: string; metal: string }
> = {
  white: { primary: '#f4f2ee', secondary: '#e2dfd8', metal: '#c9a653' },
  oak: { primary: '#a87c4f', secondary: '#8a623a', metal: '#c9a653' },
  walnut: { primary: '#5c3f2a', secondary: '#452f1f', metal: '#b89b52' },
  charcoal: { primary: '#343a40', secondary: '#262b30', metal: '#c0c5ce' },
  sage: { primary: '#7c9480', secondary: '#627866', metal: '#c9a653' },
  navy: { primary: '#2d445c', secondary: '#213347', metal: '#d1b366' },
  terracotta: { primary: '#b56345', secondary: '#964e34', metal: '#c9a653' },
  cream: { primary: '#ede4d3', secondary: '#d8ccb7', metal: '#b89b52' },
  black: { primary: '#222426', secondary: '#18191b', metal: '#d4b86a' },
  default: { primary: '#a87c4f', secondary: '#8a623a', metal: '#c9a653' },
};

export function getOpeningColors(swatchId: string, customColor?: string) {
  const base = OPENING_SWATCH_COLORS[swatchId] ?? OPENING_SWATCH_COLORS.oak;
  if (customColor) {
    return { primary: customColor, secondary: customColor, metal: base.metal };
  }
  return base;
}

export function isEntityMatch(
  a: SelectedEntity | null,
  type: SelectedEntity['type'],
  id: string
): boolean {
  return a !== null && a.type === type && a.id === id;
}

export const SELECT_HIGHLIGHT_COLOR = '#22c55e';
export const DELETE_HIGHLIGHT_COLOR = '#ef4444';
export const VALID_GHOST_COLOR = '#2dd4bf';
export const INVALID_GHOST_COLOR = '#f43f5e';

/**
 * Computes the length-weighted centroid (in grid coordinates) of solid walls on `floor`.
 * Shared between WallSystem and ItemLayer so cutaway logic matches 1:1.
 */
export function computeFloorCentroid(
  walls: WallSegment[],
  floor: FloorLevel
): { x: number; z: number } {
  const floorWalls = walls.filter((w) => w.floor === floor && w.kind === 'wall');
  if (floorWalls.length === 0) return { x: 16, z: 16 };
  let sx = 0;
  let sz = 0;
  let total = 0;
  for (const w of floorWalls) {
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
    sx += ((w.x1 + w.x2) / 2) * len;
    sz += ((w.z1 + w.z2) / 2) * len;
    total += len;
  }
  return total > 0 ? { x: sx / total, z: sz / total } : { x: 16, z: 16 };
}

/**
 * Returns true if `wall` (assumed to be on `activeFloor` and `kind === 'wall'`)
 * should drop down in the given `wallVisibility` mode relative to camera world XZ.
 */
export function isWallCutaway(
  wall: WallSegment,
  floorCentroid: { x: number; z: number },
  camWorldX: number,
  camWorldZ: number,
  wallVisibility: WallVisibilityMode
): boolean {
  if (wall.kind === 'fence') return false;
  if (wallVisibility === 'down') return true;
  if (wallVisibility === 'up') return false;

  const midX = (wall.x1 + wall.x2) / 2 - LOT_HALF;
  const midZ = (wall.z1 + wall.z2) / 2 - LOT_HALF;
  const cx = floorCentroid.x - LOT_HALF;
  const cz = floorCentroid.z - LOT_HALF;

  const toWallX = midX - cx;
  const toWallZ = midZ - cz;
  const toCamX = camWorldX - cx;
  const toCamZ = camWorldZ - cz;
  const camLen = Math.hypot(toCamX, toCamZ) || 1;

  return (toWallX * toCamX + toWallZ * toCamZ) / camLen > 0.35;
}
