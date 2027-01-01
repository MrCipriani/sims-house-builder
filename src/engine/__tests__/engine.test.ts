import { beforeEach, describe, expect, it } from 'vitest';
import {
  LOT_SIZE,
  Opening,
  PoolZone,
  WALL_HEIGHT,
  WallSegment,
} from '../../types/lot';
import {
  floorTileKey,
  gridToWorld,
  validateItemPlacement,
  worldToGrid,
} from '../grid';
import {
  getPoolExposedEdges,
  getPoolTileSet,
  isPointInPool,
} from '../poolMath';
import { detectAllRooms, detectRoomAt } from '../roomDetect';
import {
  createEmptyLot,
  deserializeLot,
  serializeLot,
} from '../serialization';
import {
  applyTerrainPaint,
  applyTerrainSculpt,
  buildProtectedVertexMask,
  createDefaultTerrain,
  getStairCutoutTiles,
  sampleTerrainHeight,
} from '../terrainMath';
import { splitWallWithOpenings } from '../wallSplit';
import { useLotStore } from '../../store/useLotStore';

function makeWall(
  id: string,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  floor: 0 | 1 | 2 = 0
): WallSegment {
  return {
    id,
    floor,
    x1,
    z1,
    x2,
    z2,
    kind: 'wall',
    frontFinishId: 'wall_plaster_warm',
    backFinishId: 'wall_siding_white',
  };
}

function rectsOverlap(
  a: { u0: number; u1: number; v0: number; v1: number },
  b: { u0: number; u1: number; v0: number; v1: number }
): boolean {
  const eps = 1e-5;
  return (
    a.u0 + eps < b.u1 &&
    a.u1 - eps > b.u0 &&
    a.v0 + eps < b.v1 &&
    a.v1 - eps > b.v0
  );
}

describe('Wall Splitting (wallSplit.ts)', () => {
  it('returns a single full rect when wall has no openings', () => {
    const wall = makeWall('w1', 0, 0, 6, 0);
    const rects = splitWallWithOpenings(wall, []);
    expect(rects).toHaveLength(1);
    expect(rects[0].width).toBeCloseTo(6);
    expect(rects[0].height).toBeCloseTo(WALL_HEIGHT);
    expect(rects[0].role).toBe('full');
  });

  it('splits a wall with a single door into left jamb, header, and right jamb with zero overlap', () => {
    const wall = makeWall('w1', 0, 0, 6, 0);
    const door: Opening = {
      id: 'd1',
      wallId: 'w1',
      type: 'door',
      offsetAlongWall: 3,
      width: 1.0,
      height: 2.2,
      sillHeight: 0,
      swatchId: 'oak',
    };

    const rects = splitWallWithOpenings(wall, [door]);
    // Left jamb [0..2.5]x[0..3], Header [2.5..3.5]x[2.2..3], Right jamb [3.5..6]x[0..3]
    expect(rects).toHaveLength(3);
    const totalArea = rects.reduce((acc, r) => acc + r.width * r.height, 0);
    const expectedArea = 6 * WALL_HEIGHT - 1.0 * 2.2;
    expect(totalArea).toBeCloseTo(expectedArea, 5);

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
  });

  it('splits a wall with multiple openings (door + two windows) cleanly', () => {
    const wall = makeWall('w2', 0, 0, 10, 0);
    const openings: Opening[] = [
      {
        id: 'win1',
        wallId: 'w2',
        type: 'window_casement',
        offsetAlongWall: 2.0,
        width: 1.4,
        height: 1.2,
        sillHeight: 0.9,
        swatchId: 'white',
      },
      {
        id: 'door1',
        wallId: 'w2',
        type: 'door',
        offsetAlongWall: 5.0,
        width: 1.0,
        height: 2.2,
        sillHeight: 0,
        swatchId: 'oak',
      },
      {
        id: 'win2',
        wallId: 'w2',
        type: 'window_full',
        offsetAlongWall: 8.0,
        width: 1.6,
        height: 1.8,
        sillHeight: 0.5,
        swatchId: 'black',
      },
    ];

    const rects = splitWallWithOpenings(wall, openings);
    // 4 jambs + 2 sills + 3 headers = 9 rects
    expect(rects).toHaveLength(9);

    const expectedArea =
      10 * WALL_HEIGHT - (1.4 * 1.2 + 1.0 * 2.2 + 1.6 * 1.8);
    const totalArea = rects.reduce((acc, r) => acc + r.width * r.height, 0);
    expect(totalArea).toBeCloseTo(expectedArea, 5);

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
  });
});

describe('Room Detection (roomDetect.ts)', () => {
  it('detects a 4-wall enclosed room and its inward wall faces, while outside returns null', () => {
    // Clockwise 4x3 room from (10, 10) to (14, 13)
    const walls = [
      makeWall('n', 10, 10, 14, 10),
      makeWall('e', 14, 10, 14, 13),
      makeWall('s', 14, 13, 10, 13),
      makeWall('w', 10, 13, 10, 10),
    ];

    const room = detectRoomAt(0, 11.5, 11.5, walls);
    expect(room).not.toBeNull();
    expect(room!.tiles).toHaveLength(12);
    expect(room!.wallFaces).toHaveLength(4);
    for (const face of room!.wallFaces) {
      expect(face.side).toBe('front');
    }

    const outside = detectRoomAt(0, 2.5, 2.5, walls);
    expect(outside).toBeNull();
  });

  it('handles multi-room split via an interior partition wall', () => {
    // Outer shell: (6, 6) to (14, 10) = 8x4 = 32 tiles, split at x=10 into two 4x4 rooms
    const walls = [
      makeWall('n', 6, 6, 14, 6),
      makeWall('e', 14, 6, 14, 10),
      makeWall('s', 14, 10, 6, 10),
      makeWall('w', 6, 10, 6, 6),
      makeWall('part', 10, 6, 10, 10),
    ];

    const leftRoom = detectRoomAt(0, 8.2, 8.2, walls);
    const rightRoom = detectRoomAt(0, 12.2, 8.2, walls);

    expect(leftRoom).not.toBeNull();
    expect(rightRoom).not.toBeNull();
    expect(leftRoom!.tiles).toHaveLength(16);
    expect(rightRoom!.tiles).toHaveLength(16);

    // Partition wall (10,6)->(10,10) has front normal (-1, 0) pointing WEST into leftRoom,
    // and back normal (+1, 0) pointing EAST into rightRoom
    expect(leftRoom!.wallFaces).toContainEqual({ wallId: 'part', side: 'front' });
    expect(rightRoom!.wallFaces).toContainEqual({ wallId: 'part', side: 'back' });

    const allRooms = detectAllRooms(0, walls);
    expect(allRooms).toHaveLength(2);
  });
});

describe('Composite Pool Math (poolMath.ts)', () => {
  it('merges an L-shaped composite pool with zero internal divider edges', () => {
    // Pool A: [10..14) x [10..12) (4x2 = 8 tiles)
    // Pool B: [10..12) x [10..14) (2x4 = 8 tiles, overlaps 2x2 -> total 12 unique tiles)
    const pools: PoolZone[] = [
      {
        id: 'p1',
        x: 10,
        z: 10,
        width: 4,
        depth: 2,
        wallTileId: 'pool_wall_azure_mosaic',
        floorTileId: 'pool_floor_aqua_tile',
        copingId: 'coping_travertine',
      },
      {
        id: 'p2',
        x: 10,
        z: 10,
        width: 2,
        depth: 4,
        wallTileId: 'pool_wall_azure_mosaic',
        floorTileId: 'pool_floor_aqua_tile',
        copingId: 'coping_travertine',
      },
    ];

    const tiles = getPoolTileSet(pools);
    expect(tiles.size).toBe(12);

    // Point-in-pool checks
    expect(isPointInPool(11.5, 11.5, pools)).toBe(true); // overlap corner
    expect(isPointInPool(13.5, 11.5, pools)).toBe(true); // east wing
    expect(isPointInPool(11.5, 13.5, pools)).toBe(true); // south wing
    expect(isPointInPool(13.5, 13.5, pools)).toBe(false); // concave notch outside L

    // Perimeter of L-shape (4 + 4 + 2 + 2 + 2 + 2 = 16 unit edges)
    const edges = getPoolExposedEdges(pools);
    expect(edges).toHaveLength(16);

    // Verify no edge points into another pool tile (zero interior divider edges)
    for (const edge of edges) {
      const neighborGx = edge.gx + edge.nx;
      const neighborGz = edge.gz + edge.nz;
      expect(tiles.has(`${neighborGx}:${neighborGz}`)).toBe(false);
    }
  });
});

describe('Terrain Sculpting, Painting & Stair Cutouts (terrainMath.ts)', () => {
  it('raises, lowers, flattens terrain and respects protected room/pool footprints', () => {
    let terrain = createDefaultTerrain();
    const lot = createEmptyLot('Terrain Test');
    lot.floors[floorTileKey(0, 10, 10)] = { finishId: 'floor_oak_plank' };
    const mask = buildProtectedVertexMask(lot);

    // Raise hill at (20, 20)
    terrain = applyTerrainSculpt(
      terrain,
      20,
      20,
      { mode: 'raise', radius: 4, strength: 1.2, targetHeight: 0 },
      mask
    );
    const hillHeight = sampleTerrainHeight(terrain, 20, 20);
    expect(hillHeight).toBeGreaterThan(1.0);

    // Lower partially
    terrain = applyTerrainSculpt(
      terrain,
      20,
      20,
      { mode: 'lower', radius: 4, strength: 0.4, targetHeight: 0 },
      mask
    );
    const lowered = sampleTerrainHeight(terrain, 20, 20);
    expect(lowered).toBeLessThan(hillHeight);
    expect(lowered).toBeGreaterThan(0.5);

    // Flatten back toward 0.25
    for (let i = 0; i < 6; i++) {
      terrain = applyTerrainSculpt(
        terrain,
        20,
        20,
        { mode: 'flatten', radius: 4, strength: 0.8, targetHeight: 0.25 },
        mask
      );
    }
    expect(sampleTerrainHeight(terrain, 20, 20)).toBeCloseTo(0.25, 2);

    // Try raising directly on protected floor tile (10.5, 10.5) -> must stay 0
    terrain = applyTerrainSculpt(
      terrain,
      10.5,
      10.5,
      { mode: 'raise', radius: 2, strength: 1.5, targetHeight: 0 },
      mask
    );
    expect(sampleTerrainHeight(terrain, 10.5, 10.5)).toBe(0);
  });

  it('paints splat palette cells within brush radius', () => {
    const initial = createDefaultTerrain();
    const painted = applyTerrainPaint(initial, 16, 16, 2.5, 4);
    const centerIdx = 32 * painted.splatRes + 32;
    expect(painted.splatPalette[centerIdx]).toBe(4);
    expect(painted.splatPalette[0]).toBe(0);
  });

  it('computes stair ceiling cutout tiles on upper floor', () => {
    const cutouts = getStairCutoutTiles(
      [
        {
          id: 'st1',
          floor: 0,
          x: 10,
          z: 10,
          rotation: 0,
          style: 'straight',
          width: 1,
          swatchId: 'oak',
        },
      ],
      1
    );
    expect(cutouts.size).toBe(3);
    expect(cutouts.has('1:10:10')).toBe(true);
    expect(cutouts.has('1:10:11')).toBe(true);
    expect(cutouts.has('1:10:12')).toBe(true);
  });
});

describe('Grid Coordinate Transforms & Surface Stacking (grid.ts)', () => {
  it('converts between grid [0..32] and world [-16..+16] losslessly', () => {
    const [wx, wy, wz] = gridToWorld(16, 16, 1, 0.4, 0.5);
    expect(wx).toBe(0);
    expect(wz).toBe(0);
    expect(wy).toBeCloseTo(0.4 + WALL_HEIGHT + 0.5);

    const back = worldToGrid(wx, wz);
    expect(back.x).toBe(LOT_SIZE / 2);
    expect(back.z).toBe(LOT_SIZE / 2);
  });

  it('stacks a surface item on top of a surface host table', () => {
    const catalogLookup = {
      table_dining: {
        footprint: { w: 2, d: 1 },
        placement: 'floor' as const,
        height: 0.78,
        isSurfaceHost: true,
        surfaceHeight: 0.78,
      },
      lamp_table: {
        footprint: { w: 0.5, d: 0.5 },
        placement: 'surface' as const,
        height: 0.45,
      },
    };

    const result = validateItemPlacement({
      def: catalogLookup.lamp_table,
      gx: 12,
      gz: 12,
      floor: 0,
      rotation: 0,
      freeMove: false,
      items: [
        {
          id: 'tbl1',
          catalogId: 'table_dining',
          floor: 0,
          x: 12,
          y: 0,
          z: 12,
          rotation: 0,
          swatchId: 'oak',
        },
      ],
      walls: [],
      floors: {},
      pools: [],
      catalogLookup,
    });

    expect(result.valid).toBe(true);
    expect(result.hostItemId).toBe('tbl1');
    expect(result.y).toBeCloseTo(0.78);
  });
});

describe('Zustand Store Undo/Redo & JSON Serialization', () => {
  beforeEach(() => {
    useLotStore.getState().loadLot(createEmptyLot('Test Lot'), true);
  });

  it('supports undo and redo across room, opening, pool, and item edits', () => {
    const store = useLotStore.getState();

    // 1. Add a 4x4 room
    const { wallIds } = store.addRoom({ x1: 8, z1: 8, x2: 12, z2: 12 });
    expect(wallIds).toHaveLength(4);
    expect(useLotStore.getState().lot.walls).toHaveLength(4);
    expect(Object.keys(useLotStore.getState().lot.floors)).toHaveLength(16);
    expect(useLotStore.getState().canUndo).toBe(true);

    // 2. Add a door on the first wall
    const doorId = useLotStore.getState().addOpening({
      wallId: wallIds[0],
      type: 'door',
      offsetAlongWall: 2,
      width: 1,
      height: 2.2,
      sillHeight: 0,
    });
    expect(doorId).not.toBeNull();
    expect(useLotStore.getState().lot.openings).toHaveLength(1);

    // 3. Place an item inside the room
    const itemId = useLotStore.getState().placeItem({
      catalogId: 'sofa_modern',
      floor: 0,
      x: 10,
      y: 0,
      z: 10,
      rotation: 0,
      swatchId: 'cream',
    });
    expect(useLotStore.getState().lot.items).toHaveLength(1);

    // 4. Undo item -> Undo opening -> Undo room
    useLotStore.getState().undo();
    expect(useLotStore.getState().lot.items).toHaveLength(0);
    expect(useLotStore.getState().canRedo).toBe(true);

    useLotStore.getState().undo();
    expect(useLotStore.getState().lot.openings).toHaveLength(0);

    useLotStore.getState().undo();
    expect(useLotStore.getState().lot.walls).toHaveLength(0);
    expect(useLotStore.getState().canUndo).toBe(false);

    // 5. Redo all 3 steps
    useLotStore.getState().redo();
    useLotStore.getState().redo();
    useLotStore.getState().redo();
    expect(useLotStore.getState().lot.walls).toHaveLength(4);
    expect(useLotStore.getState().lot.openings).toHaveLength(1);
    expect(useLotStore.getState().lot.items).toHaveLength(1);
    expect(useLotStore.getState().lot.items[0].id).toBe(itemId);
  });

  it('round-trips a populated LotState cleanly through serializeLot and deserializeLot', () => {
    const store = useLotStore.getState();
    store.setLotName('Mid-Century Retreat');
    store.setFoundationHeight(0.5);
    const { wallIds } = store.addRoom({ x1: 6, z1: 6, x2: 12, z2: 12 });
    store.addOpening({
      wallId: wallIds[0],
      type: 'window_bay',
      offsetAlongWall: 3,
      width: 1.8,
      height: 1.4,
      sillHeight: 0.7,
    });
    store.addPool({
      x: 16,
      z: 16,
      width: 4,
      depth: 3,
      wallTileId: 'pool_wall_azure_mosaic',
      floorTileId: 'pool_floor_aqua_tile',
      copingId: 'coping_travertine',
    });
    store.paintTerrain(24, 24, 2, 3);

    const original = useLotStore.getState().lot;
    const json = serializeLot(original);
    const restored = deserializeLot(json);

    expect(restored.name).toBe('Mid-Century Retreat');
    expect(restored.foundationHeight).toBe(0.5);
    expect(restored.walls).toHaveLength(4);
    expect(restored.openings).toHaveLength(1);
    expect(restored.pools).toHaveLength(1);
    expect(Object.keys(restored.floors)).toHaveLength(36);
    expect(restored.terrain.splatPalette).toEqual(original.terrain.splatPalette);
    expect(restored.terrain.heights).toEqual(original.terrain.heights);
  });
});
