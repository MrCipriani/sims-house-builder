import { FloorLevel, LOT_SIZE, WallSegment, WallSide } from '../types/lot';
import { getWallGeometryInfo } from './wallSplit';

export interface RoomWallFace {
  wallId: string;
  side: WallSide;
}

export interface DetectedRoom {
  floor: FloorLevel;
  tiles: Array<{ gx: number; gz: number }>;
  wallFaces: RoomWallFace[];
  bounds: { minGx: number; maxGx: number; minGz: number; maxGz: number };
}

interface WallBarrierData {
  /** Horizontal unit barriers: key `${gx}:${gz}` blocks between (gx, gz-1) and (gx, gz) */
  horiz: Set<string>;
  /** Vertical unit barriers: key `${gx}:${gz}` blocks between (gx-1, gz) and (gx, gz) */
  vert: Set<string>;
  /** Non-axis-aligned walls checked via segment intersection */
  diagonals: WallSegment[];
  floorWalls: WallSegment[];
}

const EPS = 1e-5;

function buildBarriers(
  floor: FloorLevel,
  walls: WallSegment[],
  includeFences = false
): WallBarrierData {
  const horiz = new Set<string>();
  const vert = new Set<string>();
  const diagonals: WallSegment[] = [];
  const floorWalls: WallSegment[] = [];

  for (const w of walls) {
    if (w.floor !== floor) continue;
    if (!includeFences && w.kind !== 'wall') continue;

    const dx = w.x2 - w.x1;
    const dz = w.z2 - w.z1;
    if (Math.hypot(dx, dz) < EPS) continue;

    floorWalls.push(w);

    if (Math.abs(dz) < EPS && Math.abs(w.z1 - Math.round(w.z1)) < EPS) {
      const gz = Math.round(w.z1);
      const minX = Math.floor(Math.min(w.x1, w.x2) + EPS);
      const maxX = Math.ceil(Math.max(w.x1, w.x2) - EPS);
      for (let gx = minX; gx < maxX; gx++) {
        horiz.add(`${gx}:${gz}`);
      }
    } else if (Math.abs(dx) < EPS && Math.abs(w.x1 - Math.round(w.x1)) < EPS) {
      const gx = Math.round(w.x1);
      const minZ = Math.floor(Math.min(w.z1, w.z2) + EPS);
      const maxZ = Math.ceil(Math.max(w.z1, w.z2) - EPS);
      for (let gz = minZ; gz < maxZ; gz++) {
        vert.add(`${gx}:${gz}`);
      }
    } else {
      diagonals.push(w);
    }
  }

  return { horiz, vert, diagonals, floorWalls };
}

function segmentsIntersect(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): boolean {
  const cross = (ux: number, uz: number, vx: number, vz: number) =>
    ux * vz - uz * vx;
  const rX = bx - ax;
  const rZ = bz - az;
  const sX = dx - cx;
  const sZ = dz - cz;

  const denom = cross(rX, rZ, sX, sZ);
  if (Math.abs(denom) < 1e-8) return false;

  const qpX = cx - ax;
  const qpZ = cz - az;
  const t = cross(qpX, qpZ, sX, sZ) / denom;
  const u = cross(qpX, qpZ, rX, rZ) / denom;

  return t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS;
}

function isStepBlocked(
  gx: number,
  gz: number,
  nx: number,
  nz: number,
  barriers: WallBarrierData
): boolean {
  if (nx === gx + 1 && nz === gz) {
    if (barriers.vert.has(`${gx + 1}:${gz}`)) return true;
  } else if (nx === gx - 1 && nz === gz) {
    if (barriers.vert.has(`${gx}:${gz}`)) return true;
  } else if (nx === gx && nz === gz + 1) {
    if (barriers.horiz.has(`${gx}:${gz + 1}`)) return true;
  } else if (nx === gx && nz === gz - 1) {
    if (barriers.horiz.has(`${gx}:${gz}`)) return true;
  }

  if (barriers.diagonals.length > 0) {
    const ax = gx + 0.5;
    const az = gz + 0.5;
    const bx = nx + 0.5;
    const bz = nz + 0.5;
    for (const d of barriers.diagonals) {
      if (segmentsIntersect(ax, az, bx, bz, d.x1, d.z1, d.x2, d.z2)) {
        return true;
      }
    }
  }

  return false;
}

function findBorderingWallFaces(
  tileSet: Set<string>,
  floorWalls: WallSegment[]
): RoomWallFace[] {
  const faces: RoomWallFace[] = [];
  const seen = new Set<string>();

  for (const wall of floorWalls) {
    const info = getWallGeometryInfo(wall);
    if (info.length < EPS) continue;

    const samples = Math.max(1, Math.ceil(info.length));
    let touchesFront = false;
    let touchesBack = false;

    for (let i = 0; i < samples; i++) {
      const t = (i + 0.5) / samples;
      const mx = wall.x1 + (wall.x2 - wall.x1) * t;
      const mz = wall.z1 + (wall.z2 - wall.z1) * t;

      const fx = Math.floor(mx + info.frontNormal.x * 0.25);
      const fz = Math.floor(mz + info.frontNormal.z * 0.25);
      if (tileSet.has(`${fx}:${fz}`)) {
        touchesFront = true;
      }

      const bx = Math.floor(mx + info.backNormal.x * 0.25);
      const bz = Math.floor(mz + info.backNormal.z * 0.25);
      if (tileSet.has(`${bx}:${bz}`)) {
        touchesBack = true;
      }

      if (touchesFront && touchesBack) break;
    }

    if (touchesFront) {
      const key = `${wall.id}:front`;
      if (!seen.has(key)) {
        seen.add(key);
        faces.push({ wallId: wall.id, side: 'front' });
      }
    }
    if (touchesBack) {
      const key = `${wall.id}:back`;
      if (!seen.has(key)) {
        seen.add(key);
        faces.push({ wallId: wall.id, side: 'back' });
      }
    }
  }

  return faces;
}

/**
 * Flood-fills from grid point (clickGx, clickGz) on `floor`.
 * Returns the enclosed room's tiles and bordering interior wall faces,
 * or `null` if the clicked region is open to the outside of the lot.
 */
export function detectRoomAt(
  floor: FloorLevel,
  clickGx: number,
  clickGz: number,
  walls: WallSegment[],
  includeFences = false
): DetectedRoom | null {
  const startGx = Math.floor(clickGx);
  const startGz = Math.floor(clickGz);
  if (
    startGx < 0 ||
    startGx >= LOT_SIZE ||
    startGz < 0 ||
    startGz >= LOT_SIZE
  ) {
    return null;
  }

  const barriers = buildBarriers(floor, walls, includeFences);
  if (barriers.floorWalls.length === 0) {
    return null;
  }

  return floodRoomFromTile(floor, startGx, startGz, barriers);
}

function floodRoomFromTile(
  floor: FloorLevel,
  startGx: number,
  startGz: number,
  barriers: WallBarrierData
): DetectedRoom | null {
  const visited = new Set<string>();
  const tiles: Array<{ gx: number; gz: number }> = [];
  const queue: Array<[number, number]> = [[startGx, startGz]];
  visited.add(`${startGx}:${startGz}`);

  let minGx = startGx;
  let maxGx = startGx;
  let minGz = startGz;
  let maxGz = startGz;

  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const [gx, gz] = queue[head++];
    tiles.push({ gx, gz });
    if (gx < minGx) minGx = gx;
    if (gx > maxGx) maxGx = gx;
    if (gz < minGz) minGz = gz;
    if (gz > maxGz) maxGz = gz;

    for (const [dx, dz] of dirs) {
      const nx = gx + dx;
      const nz = gz + dz;

      if (isStepBlocked(gx, gz, nx, nz, barriers)) {
        continue;
      }

      // Escaped outside the lot boundary without hitting a wall -> not enclosed
      if (nx < 0 || nx >= LOT_SIZE || nz < 0 || nz >= LOT_SIZE) {
        return null;
      }

      const key = `${nx}:${nz}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push([nx, nz]);
      }
    }
  }

  const wallFaces = findBorderingWallFaces(visited, barriers.floorWalls);

  return {
    floor,
    tiles,
    wallFaces,
    bounds: { minGx, maxGx, minGz, maxGz },
  };
}

/**
 * Finds all distinct enclosed rooms on `floor`.
 */
export function detectAllRooms(
  floor: FloorLevel,
  walls: WallSegment[],
  includeFences = false
): DetectedRoom[] {
  const barriers = buildBarriers(floor, walls, includeFences);
  if (barriers.floorWalls.length === 0) return [];

  const globalChecked = new Set<string>();
  const rooms: DetectedRoom[] = [];

  for (let gz = 0; gz < LOT_SIZE; gz++) {
    for (let gx = 0; gx < LOT_SIZE; gx++) {
      const key = `${gx}:${gz}`;
      if (globalChecked.has(key)) continue;

      const visited = new Set<string>([key]);
      const queue: Array<[number, number]> = [[gx, gz]];
      let escaped = false;
      let head = 0;

      while (head < queue.length) {
        const [cx, cz] = queue[head++];
        const dirs: Array<[number, number]> = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dz] of dirs) {
          const nx = cx + dx;
          const nz = cz + dz;
          if (isStepBlocked(cx, cz, nx, nz, barriers)) continue;
          if (nx < 0 || nx >= LOT_SIZE || nz < 0 || nz >= LOT_SIZE) {
            escaped = true;
            continue;
          }
          const nk = `${nx}:${nz}`;
          if (!visited.has(nk)) {
            visited.add(nk);
            queue.push([nx, nz]);
          }
        }
      }

      for (const vk of visited) {
        globalChecked.add(vk);
      }

      if (!escaped) {
        const tiles: Array<{ gx: number; gz: number }> = [];
        let minGx = LOT_SIZE;
        let maxGx = -1;
        let minGz = LOT_SIZE;
        let maxGz = -1;
        for (const [tx, tz] of queue) {
          tiles.push({ gx: tx, gz: tz });
          if (tx < minGx) minGx = tx;
          if (tx > maxGx) maxGx = tx;
          if (tz < minGz) minGz = tz;
          if (tz > maxGz) maxGz = tz;
        }
        rooms.push({
          floor,
          tiles,
          wallFaces: findBorderingWallFaces(visited, barriers.floorWalls),
          bounds: { minGx, maxGx, minGz, maxGz },
        });
      }
    }
  }

  return rooms;
}
