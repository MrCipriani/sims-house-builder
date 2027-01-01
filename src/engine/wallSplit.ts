import {
  FENCE_HEIGHT,
  Opening,
  WALL_HEIGHT,
  WallSegment,
} from '../types/lot';

export interface WallRect {
  /** Start distance along wall from (x1, z1) in [0, wallLength] */
  u0: number;
  /** End distance along wall from (x1, z1) in [0, wallLength] */
  u1: number;
  /** Bottom elevation in [0, wallHeight] */
  v0: number;
  /** Top elevation in [0, wallHeight] */
  v1: number;
  /** Center along wall = (u0 + u1) / 2 */
  centerU: number;
  /** Center elevation = (v0 + v1) / 2 */
  centerV: number;
  /** Width = u1 - u0 */
  width: number;
  /** Height = v1 - v0 */
  height: number;
  role: 'full' | 'jamb' | 'header' | 'sill';
}

export interface WallGeometryInfo {
  length: number;
  /** Direction angle in grid XZ plane: atan2(dz, dx) */
  dirAngle: number;
  /** Three.js Y-axis rotation so local +X follows (x1,z1)->(x2,z2) and local +Z points along `front` */
  meshRotationY: number;
  tangent: { x: number; z: number };
  frontNormal: { x: number; z: number };
  backNormal: { x: number; z: number };
}

const EPS = 1e-4;

export function getWallLength(
  wall: Pick<WallSegment, 'x1' | 'z1' | 'x2' | 'z2'>
): number {
  return Math.hypot(wall.x2 - wall.x1, wall.z2 - wall.z1);
}

export function getWallHeight(wall: Pick<WallSegment, 'kind' | 'height'>): number {
  if (typeof wall.height === 'number' && wall.height > 0) {
    return wall.height;
  }
  return wall.kind === 'fence' ? FENCE_HEIGHT : WALL_HEIGHT;
}

export function getWallGeometryInfo(
  wall: Pick<WallSegment, 'x1' | 'z1' | 'x2' | 'z2'>
): WallGeometryInfo {
  const dx = wall.x2 - wall.x1;
  const dz = wall.z2 - wall.z1;
  const length = Math.hypot(dx, dz);
  if (length < EPS) {
    return {
      length: 0,
      dirAngle: 0,
      meshRotationY: 0,
      tangent: { x: 1, z: 0 },
      frontNormal: { x: 0, z: 1 },
      backNormal: { x: 0, z: -1 },
    };
  }
  const tx = dx / length;
  const tz = dz / length;
  const dirAngle = Math.atan2(dz, dx);
  return {
    length,
    dirAngle,
    meshRotationY: -dirAngle,
    tangent: { x: tx, z: tz },
    frontNormal: { x: -tz, z: tx },
    backNormal: { x: tz, z: -tx },
  };
}

/**
 * Clamps an opening's center offset along a wall so it stays inside the wall ends.
 */
export function clampOpeningOffset(
  wallLength: number,
  openingWidth: number,
  desiredOffset: number,
  edgeMargin = 0.08
): number {
  const halfW = openingWidth / 2;
  const minOffset = Math.min(wallLength / 2, halfW + edgeMargin);
  const maxOffset = Math.max(wallLength / 2, wallLength - halfW - edgeMargin);
  return Math.max(minOffset, Math.min(maxOffset, desiredOffset));
}

/**
 * Checks whether a new opening of `width` at `offsetAlongWall` fits cleanly on `wall`
 * without extending past wall ends or overlapping existing openings on the same wall.
 */
export function canPlaceOpeningOnWall(
  wall: WallSegment,
  existingOpenings: Opening[],
  offsetAlongWall: number,
  width: number,
  edgeMargin = 0.08,
  ignoreOpeningId?: string
): boolean {
  if (wall.kind === 'fence') return false;
  const len = getWallLength(wall);
  const halfW = width / 2;
  const u0 = offsetAlongWall - halfW;
  const u1 = offsetAlongWall + halfW;

  if (u0 < edgeMargin - EPS || u1 > len - edgeMargin + EPS) {
    return false;
  }

  for (const op of existingOpenings) {
    if (op.wallId !== wall.id || op.id === ignoreOpeningId) continue;
    const ou0 = op.offsetAlongWall - op.width / 2;
    const ou1 = op.offsetAlongWall + op.width / 2;
    if (u0 < ou1 + 0.04 && u1 > ou0 - 0.04) {
      return false;
    }
  }

  return true;
}

interface ClampedOpening {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

/**
 * Computes exact, guaranteed non-overlapping solid wall sub-rectangles (jambs, headers, sills)
 * for a wall segment and its openings. Works for 0, 1, or many openings (doors & windows),
 * including clipped or even partially overlapping opening spans, with zero z-fighting.
 */
export function splitWallWithOpenings(
  wall: WallSegment,
  openings: Opening[],
  effectiveWallHeight?: number
): WallRect[] {
  const wallLen = getWallLength(wall);
  const wallH = effectiveWallHeight ?? getWallHeight(wall);

  if (wallLen <= EPS || wallH <= EPS) {
    return [];
  }

  const clamped: ClampedOpening[] = [];
  for (const op of openings) {
    if (op.wallId !== wall.id) continue;
    const u0 = Math.max(0, Math.min(wallLen, op.offsetAlongWall - op.width / 2));
    const u1 = Math.max(0, Math.min(wallLen, op.offsetAlongWall + op.width / 2));
    const v0 = Math.max(0, Math.min(wallH, op.sillHeight));
    const v1 = Math.max(0, Math.min(wallH, op.sillHeight + op.height));
    if (u1 - u0 > EPS && v1 - v0 > EPS) {
      clamped.push({ u0, u1, v0, v1 });
    }
  }

  if (clamped.length === 0) {
    return [
      makeWallRect(0, wallLen, 0, wallH, 'full'),
    ];
  }

  // Collect all unique U breakpoints in [0, wallLen]
  const rawU: number[] = [0, wallLen];
  for (const op of clamped) {
    rawU.push(op.u0, op.u1);
  }
  rawU.sort((a, b) => a - b);

  const uCoords: number[] = [];
  for (const u of rawU) {
    if (uCoords.length === 0 || u - uCoords[uCoords.length - 1] > EPS) {
      uCoords.push(u);
    }
  }

  const rects: WallRect[] = [];

  for (let i = 0; i < uCoords.length - 1; i++) {
    const ua = uCoords[i];
    const ub = uCoords[i + 1];
    if (ub - ua <= EPS) continue;
    const midU = (ua + ub) / 2;

    // Gather vertical holes covering this U strip
    const holes: Array<[number, number]> = [];
    for (const op of clamped) {
      if (op.u0 <= midU && op.u1 >= midU) {
        holes.push([op.v0, op.v1]);
      }
    }

    if (holes.length === 0) {
      rects.push(makeWallRect(ua, ub, 0, wallH, 'jamb'));
      continue;
    }

    // Merge overlapping vertical hole intervals
    holes.sort((a, b) => a[0] - b[0]);
    const mergedHoles: Array<[number, number]> = [];
    for (const [hv0, hv1] of holes) {
      if (
        mergedHoles.length === 0 ||
        hv0 > mergedHoles[mergedHoles.length - 1][1] + EPS
      ) {
        mergedHoles.push([hv0, hv1]);
      } else {
        mergedHoles[mergedHoles.length - 1][1] = Math.max(
          mergedHoles[mergedHoles.length - 1][1],
          hv1
        );
      }
    }

    // Emit solid vertical segments between holes
    let cursorV = 0;
    for (const [hv0, hv1] of mergedHoles) {
      if (hv0 - cursorV > EPS) {
        const role: WallRect['role'] = cursorV <= EPS ? 'sill' : 'header';
        rects.push(makeWallRect(ua, ub, cursorV, hv0, role));
      }
      cursorV = Math.max(cursorV, hv1);
    }
    if (wallH - cursorV > EPS) {
      rects.push(makeWallRect(ua, ub, cursorV, wallH, 'header'));
    }
  }

  return rects;
}

function makeWallRect(
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  role: WallRect['role']
): WallRect {
  return {
    u0,
    u1,
    v0,
    v1,
    centerU: (u0 + u1) / 2,
    centerV: (v0 + v1) / 2,
    width: u1 - u0,
    height: v1 - v0,
    role,
  };
}
