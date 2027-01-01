import {
  FloorLevel,
  FloorTile,
  LOT_SCHEMA_VERSION,
  LOT_SIZE,
  LotPreset,
  LotState,
  Opening,
  OpeningType,
  PlacedItem,
  PoolZone,
  RoofElement,
  SPLAT_RES,
  StairElement,
  TERRAIN_RES,
  TerrainState,
  WallKind,
  WallSegment,
  WallSide,
} from '../types/lot';
import { floorTileKey } from '../engine/grid';
import { createEmptyLot } from '../engine/serialization';
import { createDefaultTerrain } from '../engine/terrainMath';

class LotBuilder {
  walls: WallSegment[] = [];
  openings: Opening[] = [];
  floors: FloorTile = {};
  roofs: RoofElement[] = [];
  stairs: StairElement[] = [];
  pools: PoolZone[] = [];
  terrain: TerrainState = createDefaultTerrain();
  items: PlacedItem[] = [];

  private wallSeq = 1;
  private openSeq = 1;
  private roofSeq = 1;
  private stairSeq = 1;
  private poolSeq = 1;
  private itemSeq = 1;

  constructor(
    private prefix: string,
    private name: string,
    private foundationHeight: number
  ) {}

  wall(
    floor: FloorLevel,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    frontFinishId: string,
    backFinishId: string,
    kind: WallKind = 'wall',
    customId?: string
  ): string {
    const id = customId ?? `${this.prefix}_w_${this.wallSeq++}`;
    this.walls.push({
      id,
      floor,
      x1,
      z1,
      x2,
      z2,
      kind,
      frontFinishId,
      backFinishId,
    });
    return id;
  }

  /** Clockwise perimeter ensures every wall's `front` normal points INWARD */
  rectWalls(
    floor: FloorLevel,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    frontFinishId: string,
    backFinishId: string,
    kind: WallKind = 'wall'
  ) {
    return {
      north: this.wall(floor, x1, z1, x2, z1, frontFinishId, backFinishId, kind),
      east: this.wall(floor, x2, z1, x2, z2, frontFinishId, backFinishId, kind),
      south: this.wall(floor, x2, z2, x1, z2, frontFinishId, backFinishId, kind),
      west: this.wall(floor, x1, z2, x1, z1, frontFinishId, backFinishId, kind),
    };
  }

  fillFloor(floor: FloorLevel, x1: number, z1: number, x2: number, z2: number, finishId: string) {
    for (let gz = z1; gz < z2; gz++) {
      for (let gx = x1; gx < x2; gx++) {
        this.floors[floorTileKey(floor, gx, gz)] = { finishId };
      }
    }
  }

  opening(
    wallId: string,
    type: OpeningType,
    offsetAlongWall: number,
    width: number,
    height: number,
    sillHeight: number,
    swatchId = 'white'
  ) {
    this.openings.push({
      id: `${this.prefix}_o_${this.openSeq++}`,
      wallId,
      type,
      offsetAlongWall,
      width,
      height,
      sillHeight,
      swatchId,
    });
  }

  roof(
    floor: FloorLevel,
    x: number,
    z: number,
    width: number,
    depth: number,
    style: RoofElement['style'],
    pitch: number,
    overhang: number,
    materialId: string,
    rotation = 0
  ) {
    this.roofs.push({
      id: `${this.prefix}_r_${this.roofSeq++}`,
      floor,
      x,
      z,
      width,
      depth,
      style,
      pitch,
      overhang,
      rotation,
      materialId,
    });
  }

  stair(
    floor: FloorLevel,
    x: number,
    z: number,
    rotation: number,
    style: StairElement['style'],
    width: number,
    swatchId: string
  ) {
    this.stairs.push({
      id: `${this.prefix}_s_${this.stairSeq++}`,
      floor,
      x,
      z,
      rotation,
      style,
      width,
      swatchId,
    });
  }

  pool(
    x: number,
    z: number,
    width: number,
    depth: number,
    wallTileId: string,
    floorTileId: string,
    copingId: string,
    waterTint?: string
  ) {
    this.pools.push({
      id: `${this.prefix}_p_${this.poolSeq++}`,
      x,
      z,
      width,
      depth,
      wallTileId,
      floorTileId,
      copingId,
      ...(waterTint ? { waterTint } : {}),
    });
  }

  item(
    catalogId: string,
    floor: FloorLevel,
    x: number,
    y: number,
    z: number,
    rotation: number,
    swatchId: string,
    extra?: { wallId?: string; wallSide?: WallSide; hostItemId?: string; lightOn?: boolean }
  ): string {
    const id = `${this.prefix}_i_${this.itemSeq++}`;
    this.items.push({
      id,
      catalogId,
      floor,
      x,
      y,
      z,
      rotation,
      swatchId,
      ...extra,
    });
    return id;
  }

  /** Paint a rectangle in grid coordinates [x1..x2, z1..z2] onto the splatPalette */
  paintRect(x1: number, z1: number, x2: number, z2: number, paintId: number) {
    const sx1 = Math.max(0, Math.floor((x1 / LOT_SIZE) * SPLAT_RES));
    const sx2 = Math.min(SPLAT_RES - 1, Math.ceil((x2 / LOT_SIZE) * SPLAT_RES));
    const sz1 = Math.max(0, Math.floor((z1 / LOT_SIZE) * SPLAT_RES));
    const sz2 = Math.min(SPLAT_RES - 1, Math.ceil((z2 / LOT_SIZE) * SPLAT_RES));
    for (let sz = sz1; sz <= sz2; sz++) {
      for (let sx = sx1; sx <= sx2; sx++) {
        this.terrain.splatPalette[sz * SPLAT_RES + sx] = paintId;
      }
    }
  }

  paintCircle(cx: number, cz: number, radius: number, paintId: number) {
    for (let sz = 0; sz < SPLAT_RES; sz++) {
      const gz = (sz / (SPLAT_RES - 1)) * LOT_SIZE;
      for (let sx = 0; sx < SPLAT_RES; sx++) {
        const gx = (sx / (SPLAT_RES - 1)) * LOT_SIZE;
        if (Math.hypot(gx - cx, gz - cz) <= radius) {
          this.terrain.splatPalette[sz * SPLAT_RES + sx] = paintId;
        }
      }
    }
  }

  sculptMound(cx: number, cz: number, radius: number, peakHeight: number) {
    for (let iz = 0; iz < TERRAIN_RES; iz++) {
      const gz = (iz / (TERRAIN_RES - 1)) * LOT_SIZE;
      for (let ix = 0; ix < TERRAIN_RES; ix++) {
        const gx = (ix / (TERRAIN_RES - 1)) * LOT_SIZE;
        const d = Math.hypot(gx - cx, gz - cz);
        if (d < radius) {
          const t = 1 - d / radius;
          const smooth = t * t * (3 - 2 * t);
          this.terrain.heights[iz * TERRAIN_RES + ix] += peakHeight * smooth;
        }
      }
    }
  }

  build(): LotState {
    return {
      version: LOT_SCHEMA_VERSION,
      name: this.name,
      foundationHeight: this.foundationHeight,
      walls: this.walls,
      openings: this.openings,
      floors: this.floors,
      roofs: this.roofs,
      stairs: this.stairs,
      pools: this.pools,
      terrain: this.terrain,
      items: this.items,
    };
  }
}

// ============================================================================
// PRESET 1: Modern Glass Villa with Pool (DEFAULT LOT)
// ============================================================================
function buildModernVilla(): LotState {
  const b = new LotBuilder('villa', 'Modern Glass Villa with Pool', 0.45);

  // Terrain palette: lush lawn base, cobblestone driveway, mulch beds
  b.paintRect(0, 0, 32, 32, 1); // lush_grass
  b.paintRect(24, 18, 30, 32, 4); // cobblestone driveway
  b.paintRect(23, 18, 24, 32, 5); // gravel edge
  b.paintRect(1, 2, 31, 5, 0); // natural meadow behind house
  b.paintCircle(4.5, 19.5, 2.5, 6); // mulch tree bed
  b.paintCircle(27.5, 7.5, 2.6, 6); // mulch tree bed
  b.paintCircle(4.5, 8.5, 2.2, 6);
  b.paintCircle(22.5, 27.5, 2.2, 6);

  // Subtle decorative hills at rear corners (safe from house/pool footprints)
  b.sculptMound(3, 3, 5.5, 0.85);
  b.sculptMound(29, 3, 5.0, 0.7);

  // ---- 1F ARCHITECTURE ----
  // Main house shell: x: 7..21, z: 6..17 (clockwise so front normal faces INWARD)
  const wN = b.wall(0, 7, 6, 21, 6, 'wall_plaster_warm', 'wall_siding_white');
  const wE = b.wall(0, 21, 6, 21, 17, 'wall_plaster_warm', 'wall_wood_slats');
  const wS = b.wall(0, 21, 17, 7, 17, 'wall_plaster_warm', 'wall_siding_white');
  const wW = b.wall(0, 7, 17, 7, 6, 'wall_plaster_warm', 'wall_stacked_stone');

  // Interior divider separating Living (7..14) and Kitchen/Dining (14..21)
  const wDiv = b.wall(0, 14, 6, 14, 11, 'wall_plaster_warm', 'wall_wood_slats');
  b.opening(wDiv, 'archway', 3.2, 1.8, 2.4, 0, 'oak');

  // 1F Floor tiles
  b.fillFloor(0, 7, 6, 14, 17, 'floor_white_oak_plank');
  b.fillFloor(0, 14, 6, 21, 17, 'floor_terrazzo');

  // Exterior cedar pool deck & side BBQ flagstone patio
  b.fillFloor(0, 6, 17, 23, 21, 'floor_cedar_deck');
  b.fillFloor(0, 21, 10, 27, 17, 'floor_flagstone');

  // 1F Doors & Full-Height Glass Windows
  // wS runs (21,17) -> (7,17), length 14m (offset 0 = x=21, offset 14 = x=7)
  b.opening(wS, 'double_door', 3.5, 2.0, 2.25, 0, 'charcoal'); // dining patio doors at x=17.5
  b.opening(wS, 'double_door', 9.2, 2.0, 2.25, 0, 'charcoal'); // living patio doors at x=11.8
  b.opening(wS, 'window_full', 6.4, 2.2, 2.35, 0.12, 'black'); // center glazing at x=14.6
  b.opening(wS, 'window_full', 12.1, 1.8, 2.35, 0.12, 'black'); // west glazing at x=8.9

  // wN runs (7,6) -> (21,6), length 14m (offset 0 = x=7)
  b.opening(wN, 'window_full', 2.4, 2.2, 2.3, 0.15, 'black');
  b.opening(wN, 'window_casement', 9.6, 1.6, 1.15, 1.05, 'black'); // kitchen backsplash window

  // wW runs (7,17) -> (7,6), length 11m (offset 0 = z=17)
  b.opening(wW, 'window_full', 2.2, 2.0, 2.35, 0.12, 'black');
  b.opening(wW, 'window_full', 8.8, 1.8, 2.35, 0.12, 'black');

  // wE runs (21,6) -> (21,17), length 11m (offset 0 = z=6)
  b.opening(wE, 'double_door', 8.2, 1.8, 2.25, 0, 'charcoal'); // door to BBQ pergola patio

  // ---- 1F LIVING ROOM (x: 7..14, z: 6..17) ----
  b.item('rug_woven_rect', 0, 10.6, 0, 12.7, 0, 'cream_geo');
  b.item('sofa_sectional', 0, 10.8, 0, 13.7, Math.PI, 'cream');
  const coffeeId = b.item('table_coffee_glass', 0, 10.5, 0, 12.1, 0, 'brass');
  b.item('decor_books_candles', 0, 10.25, 0.42, 12.1, 0.25, 'neutral', { hostItemId: coffeeId });
  b.item('decor_ceramic_vase', 0, 10.8, 0.42, 12.05, 0, 'ivory', { hostItemId: coffeeId });
  b.item('armchair_accent', 0, 12.75, 0, 11.9, -Math.PI / 2 - 0.3, 'emerald');
  b.item('ottoman_velvet', 0, 12.0, 0, 11.2, 0, 'ochre');
  b.item('fireplace_modern', 0, 7.36, 0, 11.5, Math.PI / 2, 'marble', { lightOn: true });
  b.item('storage_media_console', 0, 7.45, 0, 14.3, Math.PI / 2, 'walnut');
  b.item('elec_tv_wall', 0, 7.13, 1.78, 11.5, Math.PI / 2, 'black', { wallId: wW, wallSide: 'front' });
  b.item('art_gallery_triptych', 0, 10.8, 1.65, 6.13, 0, 'oak', { wallId: wN, wallSide: 'front' });
  b.item('art_coastal_horizon', 0, 13.87, 1.6, 8.2, -Math.PI / 2, 'white_oak', { wallId: wDiv, wallSide: 'front' });
  b.item('light_arc_floor', 0, 8.3, 0, 13.9, Math.PI / 4, 'brass', { lightOn: true });
  b.item('plant_monstera', 0, 7.8, 0, 15.8, 0.4, 'ceramic_white');
  b.item('plant_fiddle_leaf', 0, 7.8, 0, 7.0, 0, 'basket');
  b.item('light_recessed_ceiling', 0, 10.5, 2.9, 10.5, 0, 'white', { lightOn: true });
  b.item('light_recessed_ceiling', 0, 10.5, 2.9, 14.5, 0, 'white', { lightOn: true });
  b.item('curtains_floor_drapery', 0, 8.9, 1.35, 16.86, Math.PI, 'linen', { wallId: wS, wallSide: 'front' });

  // ---- 1F KITCHEN & DINING (x: 14..21, z: 6..17) ----
  // L-shaped kitchen cabinetry along North (z=6.35) & East (x=20.65)
  b.item('kitchen_cabinet_base', 0, 15.6, 0, 6.38, 0, 'sage_oak');
  b.item('kitchen_sink_counter', 0, 16.6, 0, 6.38, 0, 'sage_brass');
  b.item('kitchen_cabinet_base', 0, 17.6, 0, 6.38, 0, 'sage_oak');
  b.item('kitchen_stove', 0, 18.6, 0, 6.38, 0, 'black_brass');
  b.item('kitchen_cabinet_corner', 0, 20.38, 0, 6.55, 0, 'sage_oak');
  b.item('kitchen_fridge', 0, 20.52, 0, 8.0, -Math.PI / 2, 'stainless');
  b.item('kitchen_cabinet_base', 0, 20.58, 0, 9.2, -Math.PI / 2, 'sage_oak');
  // Upper wall cabinets
  b.item('kitchen_cabinet_wall', 0, 15.6, 1.9, 6.26, 0, 'sage', { wallId: wN, wallSide: 'front' });
  b.item('kitchen_cabinet_wall', 0, 17.6, 1.9, 6.26, 0, 'sage', { wallId: wN, wallSide: 'front' });
  b.item('kitchen_cabinet_wall', 0, 19.6, 1.9, 6.26, 0, 'sage', { wallId: wN, wallSide: 'front' });

  // Waterfall Island + 3 Bar Stools + Fruit Bowl
  const islandId = b.item('kitchen_island', 0, 17.2, 0, 9.2, 0, 'oak_marble');
  b.item('decor_fruit_bowl', 0, 17.2, 0.92, 9.2, 0, 'citrus', { hostItemId: islandId });
  b.item('stool_bar', 0, 16.4, 0, 10.0, Math.PI, 'saddle');
  b.item('stool_bar', 0, 17.2, 0, 10.0, Math.PI, 'saddle');
  b.item('stool_bar', 0, 18.0, 0, 10.0, Math.PI, 'saddle');

  // Dining zone
  b.item('rug_woven_rect', 0, 17.4, 0, 13.8, 0, 'sage');
  const diningId = b.item('table_dining_rect', 0, 17.4, 0, 13.8, 0, 'oak');
  b.item('decor_ceramic_vase', 0, 17.4, 0.76, 13.8, 0, 'ivory', { hostItemId: diningId });
  b.item('chair_dining', 0, 16.7, 0, 13.05, 0, 'oak');
  b.item('chair_dining', 0, 17.4, 0, 13.05, 0, 'oak');
  b.item('chair_dining', 0, 18.1, 0, 13.05, 0, 'oak');
  b.item('chair_dining', 0, 16.7, 0, 14.55, Math.PI, 'oak');
  b.item('chair_dining', 0, 17.4, 0, 14.55, Math.PI, 'oak');
  b.item('chair_dining', 0, 18.1, 0, 14.55, Math.PI, 'oak');
  b.item('light_pendant_chandelier', 0, 17.4, 2.25, 13.8, 0, 'brass', { lightOn: true });
  b.item('light_pendant_chandelier', 0, 17.2, 2.25, 9.2, 0, 'brass', { lightOn: true });
  b.item('art_abstract_geo', 0, 20.87, 1.6, 12.2, -Math.PI / 2, 'oak', { wallId: wE, wallSide: 'front' });
  b.item('plant_snake', 0, 20.3, 0, 16.2, 0, 'white_stand');

  // Porch lanterns along exterior facade
  b.item('light_porch_lantern', 0, 13.1, 1.9, 17.16, 0, 'black', { wallId: wS, wallSide: 'back', lightOn: true });
  b.item('light_porch_lantern', 0, 19.3, 1.9, 17.16, 0, 'black', { wallId: wS, wallSide: 'back', lightOn: true });

  // Straight staircase rising along interior divider x=13, z=7..10
  b.stair(0, 12.5, 7, 0, 'straight', 1, 'oak');

  // ---- 2F MASTER SUITE, EN-SUITE BATH & BALCONY ----
  const w2N = b.wall(1, 7, 6, 21, 6, 'wall_plaster_warm', 'wall_siding_white');
  const w2E = b.wall(1, 21, 6, 21, 14, 'wall_subway_tile', 'wall_wood_slats');
  const w2S = b.wall(1, 21, 14, 7, 14, 'wall_plaster_warm', 'wall_siding_white');
  const w2W = b.wall(1, 7, 14, 7, 6, 'wall_plaster_warm', 'wall_stacked_stone');
  const w2Bath = b.wall(1, 16, 6, 16, 14, 'wall_plaster_warm', 'wall_subway_tile');
  b.opening(w2Bath, 'door', 5.2, 0.95, 2.2, 0, 'oak');

  // 2F Balcony glass railings
  b.wall(1, 21, 14, 21, 17, 'fence_glass_aluminum', 'fence_glass_aluminum', 'fence');
  b.wall(1, 21, 17, 7, 17, 'fence_glass_aluminum', 'fence_glass_aluminum', 'fence');
  b.wall(1, 7, 17, 7, 14, 'fence_glass_aluminum', 'fence_glass_aluminum', 'fence');

  // 2F Floor tiles
  b.fillFloor(1, 7, 6, 16, 14, 'floor_oak_plank');
  b.fillFloor(1, 16, 6, 21, 14, 'floor_white_marble');
  b.fillFloor(1, 7, 14, 21, 17, 'floor_cedar_deck');

  // 2F Openings
  // w2S runs (21,14) -> (7,14), len 14m (offset 0 = x=21)
  b.opening(w2S, 'double_door', 8.5, 2.0, 2.25, 0, 'black'); // master onto balcony at x=12.5
  b.opening(w2S, 'window_full', 11.8, 2.2, 2.3, 0.12, 'black');
  b.opening(w2S, 'window_casement', 2.4, 1.4, 1.1, 1.1, 'black'); // bathroom window
  // w2N runs (7,6) -> (21,6)
  b.opening(w2N, 'window_full', 3.4, 2.0, 2.25, 0.15, 'black');
  b.opening(w2N, 'window_round', 11.5, 1.1, 1.1, 1.25, 'black'); // round bath accent window
  // w2W runs (7,14) -> (7,6)
  b.opening(w2W, 'window_casement', 4.0, 1.8, 1.3, 0.85, 'black');

  // 2F Master Bedroom furnishings
  b.item('rug_woven_rect', 1, 10.6, 0, 9.2, 0, 'cream_geo');
  b.item('bed_king_platform', 1, 10.6, 0, 8.2, 0, 'oak_linen');
  const nsL = b.item('storage_nightstand', 1, 9.15, 0, 7.35, 0, 'oak');
  const nsR = b.item('storage_nightstand', 1, 12.05, 0, 7.35, 0, 'oak');
  b.item('light_table_lamp', 1, 9.15, 0.56, 7.35, 0, 'cream', { hostItemId: nsL, lightOn: true });
  b.item('light_table_lamp', 1, 12.05, 0.56, 7.35, 0, 'cream', { hostItemId: nsR, lightOn: true });
  const dresserId = b.item('storage_dresser', 1, 15.65, 0, 8.8, -Math.PI / 2, 'oak');
  b.item('decor_abstract_sculpture', 1, 15.65, 0.84, 8.55, 0, 'ivory', { hostItemId: dresserId });
  b.item('decor_books_candles', 1, 15.65, 0.84, 9.15, 0.3, 'botanical', { hostItemId: dresserId });
  b.item('armchair_accent', 1, 8.1, 0, 12.2, Math.PI / 3, 'terracotta');
  b.item('art_sunset_diptych', 1, 10.6, 1.75, 6.13, 0, 'oak', { wallId: w2N, wallSide: 'front' });
  b.item('art_botanical_monstera', 1, 7.13, 1.65, 11.4, Math.PI / 2, 'oak', { wallId: w2W, wallSide: 'front' });
  b.item('light_pendant_chandelier', 1, 10.6, 2.28, 9.2, 0, 'brass', { lightOn: true });
  b.item('plant_monstera', 1, 14.9, 0, 12.8, 0.2, 'terracotta');

  // 2F En-Suite Bathroom
  b.item('bath_soaking_tub', 1, 18.8, 0, 7.3, 0, 'white_brass');
  b.item('bath_walkin_shower', 1, 20.3, 0, 10.0, -Math.PI / 2, 'black_grid');
  b.item('bath_vanity_sink', 1, 16.55, 0, 8.0, Math.PI / 2, 'oak_marble');
  b.item('mirror_round_minimal', 1, 16.13, 1.48, 8.0, Math.PI / 2, 'brass', { wallId: w2Bath, wallSide: 'back' });
  b.item('bath_toilet', 1, 19.8, 0, 12.8, -Math.PI / 2, 'white_brass');
  b.item('bath_towel_rack', 1, 20.87, 1.35, 11.5, -Math.PI / 2, 'brass', { wallId: w2E, wallSide: 'front' });
  b.item('plant_snake', 1, 17.0, 0, 13.1, 0, 'cream');

  // 2F Balcony seating
  b.item('out_patio_lounge', 1, 9.4, 0, 15.6, Math.PI, 'cream');
  b.item('table_end_side', 1, 10.5, 0, 15.6, 0, 'travertine');
  b.item('out_patio_lounge', 1, 11.6, 0, 15.6, Math.PI, 'cream');
  b.item('out_planter_box', 1, 18.6, 0, 16.3, 0, 'cedar');

  // ---- MODERN ROOFS ----
  b.roof(1, 7, 6, 14, 8, 'flat', 0, 0.6, 'roof_flat_white');
  b.roof(1, 7, 14, 14, 3.2, 'shed', 8, 0.4, 'roof_metal_black', Math.PI);

  // ---- COMPOSITE L-SHAPED RECESSED POOL ----
  b.pool(8, 19, 10, 5, 'pool_wall_azure_mosaic', 'pool_floor_aqua_tile', 'coping_travertine', '#2dd4bf');
  b.pool(14, 24, 6, 4, 'pool_wall_azure_mosaic', 'pool_floor_aqua_tile', 'coping_travertine', '#2dd4bf');

  // Pool Accessories
  b.item('pool_ladder', 0, 8.2, 0, 21.5, Math.PI / 2, 'chrome');
  b.item('pool_diving_board', 0, 16.8, 0, 27.6, Math.PI, 'white_blue');
  b.item('pool_underwater_light', 0, 11.0, -0.7, 19.2, 0, 'cyan', { lightOn: true });
  b.item('pool_underwater_light', 0, 15.5, -0.7, 19.2, 0, 'cyan', { lightOn: true });
  b.item('pool_underwater_light', 0, 19.8, -0.7, 25.8, -Math.PI / 2, 'emerald', { lightOn: true });

  // Poolside loungers & umbrella
  b.item('pool_sun_lounger', 0, 8.9, 0, 25.5, Math.PI, 'teak_cream');
  b.item('pool_sun_lounger', 0, 10.3, 0, 25.5, Math.PI, 'teak_cream');
  b.item('pool_sun_lounger', 0, 11.7, 0, 25.5, Math.PI, 'white_aqua');
  b.item('pool_umbrella_table', 0, 20.6, 0, 21.2, 0, 'white_stripe');

  // ---- OUTDOOR BBQ / PERGOLA PATIO & FIREPIT ----
  b.item('out_pergola', 0, 24.0, 0, 13.5, 0, 'cedar');
  b.item('out_patio_dining', 0, 24.0, 0, 13.8, 0, 'teak');
  b.item('out_bbq_grill', 0, 22.8, 0, 11.2, 0, 'stainless');

  b.item('out_firepit', 0, 4.6, 0, 24.8, 0, 'limestone', { lightOn: true });
  b.item('out_patio_lounge', 0, 3.2, 0, 24.8, Math.PI / 2, 'navy');
  b.item('out_patio_lounge', 0, 6.0, 0, 24.8, -Math.PI / 2, 'navy');

  // ---- LANDSCAPING & CURB APPEAL ----
  b.item('tree_palm', 0, 4.5, 0, 19.5, 0.3, 'tropical');
  b.item('tree_palm', 0, 22.4, 0, 26.8, 1.4, 'tropical');
  b.item('tree_palm', 0, 21.5, 0, 19.2, 2.2, 'coastal');
  b.item('tree_oak', 0, 27.5, 0, 7.5, 0.8, 'summer');
  b.item('tree_oak', 0, 4.2, 0, 8.2, 1.9, 'spring');
  b.item('tree_pine', 0, 28.5, 0, 3.5, 0.5, 'evergreen');
  b.item('tree_pine', 0, 3.0, 0, 3.5, 1.2, 'spruce');

  // Hedges framing driveway & property
  b.item('land_hedge', 0, 2.8, 0, 13.5, Math.PI / 2, 'classic');
  b.item('land_hedge', 0, 2.8, 0, 16.0, Math.PI / 2, 'classic');
  b.item('land_hedge', 0, 23.2, 0, 21.5, Math.PI / 2, 'classic');
  b.item('land_hedge', 0, 23.2, 0, 24.0, Math.PI / 2, 'classic');
  b.item('land_hydrangea', 0, 22.5, 0, 18.0, 0, 'blue');
  b.item('land_hydrangea', 0, 5.8, 0, 17.5, 0.6, 'white');
  b.item('land_flower_bed', 0, 5.5, 0, 28.8, 0, 'mixed');
  b.item('land_flower_bed', 0, 20.5, 0, 29.0, 0, 'white');
  b.item('land_boulders', 0, 5.0, 0, 11.2, 0.5, 'granite');

  // Stepping stone path from driveway to pool deck
  b.item('out_stepping_stones', 0, 25.0, 0, 29.0, Math.PI / 2, 'travertine');
  b.item('light_garden_bollard', 0, 23.8, 0, 29.6, 0, 'charcoal', { lightOn: true });
  b.item('light_garden_bollard', 0, 23.8, 0, 26.2, 0, 'charcoal', { lightOn: true });
  b.item('light_garden_bollard', 0, 7.2, 0, 24.4, 0, 'charcoal', { lightOn: true });
  b.item('out_mailbox', 0, 29.6, 0, 30.2, 0, 'black');

  return b.build();
}

// ============================================================================
// PRESET 2: Cozy Suburban Cottage with Garden
// ============================================================================
function buildSuburbanCottage(): LotState {
  const b = new LotBuilder('cottage', 'Cozy Suburban Cottage with Garden', 0.35);

  // Terrain paint: warm meadow, clover accents, cobblestone & gravel garden path, mulch beds
  b.paintRect(0, 0, 32, 32, 0); // grass
  b.paintRect(14, 18, 17, 32, 5); // gravel garden walkway
  b.paintCircle(15.5, 24.5, 3.0, 4); // cobblestone fountain plaza
  b.paintCircle(6.5, 11.0, 2.8, 6);
  b.paintCircle(25.5, 10.5, 2.8, 6);
  b.paintCircle(8.0, 23.5, 2.4, 6);
  b.paintCircle(23.5, 22.0, 2.4, 6);
  b.paintRect(2, 2, 10, 7, 7); // clover meadow
  b.paintRect(22, 2, 30, 7, 7);

  // Gentle backyard rolling hills
  b.sculptMound(4.5, 4.0, 6.2, 1.35);
  b.sculptMound(27.0, 4.5, 5.8, 1.15);
  b.sculptMound(16.0, 2.5, 5.2, 0.75);

  // ---- 1F COTTAGE SHELL (x: 9..21, z: 9..17) ----
  const wN = b.wall(0, 9, 9, 21, 9, 'wall_plaster_warm', 'wall_siding_white');
  const wE = b.wall(0, 21, 9, 21, 17, 'wall_plaster_warm', 'wall_exposed_brick');
  const wS = b.wall(0, 21, 17, 9, 17, 'wall_plaster_warm', 'wall_siding_white');
  const wW = b.wall(0, 9, 17, 9, 9, 'wall_plaster_warm', 'wall_exposed_brick');

  b.fillFloor(0, 9, 9, 16, 17, 'floor_oak_plank');
  b.fillFloor(0, 16, 9, 21, 17, 'floor_checkerboard');

  // Front Porch
  b.fillFloor(0, 12, 17, 19, 19, 'floor_cedar_deck');
  b.wall(0, 12, 17, 12, 19, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 19, 17, 19, 19, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 12, 19, 14, 19, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 17, 19, 19, 19, 'fence_white_picket', 'fence_white_picket', 'fence');

  // Openings
  // wS runs (21,17) -> (9,17), len 12m (offset 0 = x=21)
  b.opening(wS, 'door', 5.5, 1.0, 2.2, 0, 'sage'); // front door at x=15.5
  b.opening(wS, 'window_bay', 8.9, 2.0, 1.4, 0.78, 'white'); // cozy bay window at x=12.1
  b.opening(wS, 'window_casement', 2.4, 1.3, 1.25, 0.9, 'white');
  // wN runs (9,9) -> (21,9)
  b.opening(wN, 'window_casement', 3.0, 1.4, 1.25, 0.9, 'white');
  b.opening(wN, 'window_casement', 9.2, 1.4, 1.1, 1.05, 'white');
  // wW / wE
  b.opening(wW, 'window_casement', 4.0, 1.4, 1.25, 0.9, 'white');
  b.opening(wE, 'window_casement', 4.0, 1.4, 1.25, 0.9, 'white');

  // 1F Cozy Living Room
  b.item('rug_braided_round', 0, 12.2, 0, 13.0, 0, 'jute');
  b.item('sofa_midcentury', 0, 12.2, 0, 14.3, Math.PI, 'teal');
  const cofId = b.item('table_coffee_wood', 0, 12.2, 0, 12.9, 0, 'oak');
  b.item('decor_books_candles', 0, 12.2, 0.42, 12.9, 0.2, 'botanical', { hostItemId: cofId });
  b.item('fireplace_modern', 0, 9.35, 0, 12.6, Math.PI / 2, 'brick', { lightOn: true });
  b.item('storage_bookshelf', 0, 9.35, 0, 10.6, Math.PI / 2, 'oak');
  b.item('hobby_acoustic_guitar', 0, 10.2, 0, 15.8, 0.6, 'spruce');
  b.item('hobby_artist_easel', 0, 13.6, 0, 10.2, -0.4, 'oak');
  b.item('light_arc_floor', 0, 10.5, 0, 14.7, 0.4, 'brass', { lightOn: true });
  b.item('art_coastal_horizon', 0, 12.2, 1.65, 9.13, 0, 'white_oak', { wallId: wN, wallSide: 'front' });
  b.item('curtains_floor_drapery', 0, 12.1, 1.35, 16.86, Math.PI, 'sage', { wallId: wS, wallSide: 'front' });

  // 1F Country Kitchen & Bistro Dining
  b.item('kitchen_cabinet_base', 0, 17.5, 0, 9.38, 0, 'white_marble');
  b.item('kitchen_sink_counter', 0, 18.5, 0, 9.38, 0, 'white_brass');
  b.item('kitchen_stove', 0, 19.5, 0, 9.38, 0, 'cream_brass');
  b.item('kitchen_fridge', 0, 20.52, 0, 10.8, -Math.PI / 2, 'mint_retro');
  b.item('kitchen_cabinet_wall', 0, 17.5, 1.9, 9.26, 0, 'white', { wallId: wN, wallSide: 'front' });
  b.item('kitchen_cabinet_wall', 0, 19.5, 1.9, 9.26, 0, 'white', { wallId: wN, wallSide: 'front' });
  const roundTbl = b.item('table_dining_round', 0, 18.6, 0, 13.8, 0, 'oak');
  b.item('decor_fruit_bowl', 0, 18.6, 0.76, 13.8, 0, 'orchard', { hostItemId: roundTbl });
  b.item('chair_dining', 0, 17.6, 0, 13.8, Math.PI / 2, 'sage');
  b.item('chair_dining', 0, 19.6, 0, 13.8, -Math.PI / 2, 'sage');
  b.item('chair_dining', 0, 18.6, 0, 12.8, 0, 'sage');
  b.item('chair_dining', 0, 18.6, 0, 14.8, Math.PI, 'sage');
  b.item('light_pendant_chandelier', 0, 18.6, 2.25, 13.8, 0, 'copper', { lightOn: true });

  // Porch lanterns
  b.item('light_porch_lantern', 0, 14.3, 1.85, 17.16, 0, 'bronze', { wallId: wS, wallSide: 'back', lightOn: true });
  b.item('light_porch_lantern', 0, 16.7, 1.85, 17.16, 0, 'bronze', { wallId: wS, wallSide: 'back', lightOn: true });
  b.item('plant_monstera', 0, 12.8, 0, 18.2, 0, 'terracotta');
  b.item('plant_fiddle_leaf', 0, 18.2, 0, 18.2, 0, 'terracotta');

  // Staircase to 2F
  b.stair(0, 15.0, 10, 0, 'straight', 1, 'oak');

  // ---- 2F BEDROOM & STUDY ----
  const w2N = b.wall(1, 9, 9, 21, 9, 'wall_wallpaper_stripe', 'wall_siding_white');
  b.wall(1, 21, 9, 21, 17, 'wall_wallpaper_stripe', 'wall_siding_white');
  const w2S = b.wall(1, 21, 17, 9, 17, 'wall_wallpaper_stripe', 'wall_siding_white');
  b.wall(1, 9, 17, 9, 9, 'wall_wallpaper_stripe', 'wall_siding_white');
  b.fillFloor(1, 9, 9, 21, 17, 'floor_white_oak_plank');

  b.opening(w2S, 'window_casement', 3.0, 1.5, 1.25, 0.9, 'white');
  b.opening(w2S, 'window_casement', 9.0, 1.5, 1.25, 0.9, 'white');
  b.opening(w2N, 'window_casement', 6.0, 1.4, 1.25, 0.9, 'white');

  b.item('rug_woven_rect', 1, 12.0, 0, 12.4, 0, 'sage');
  b.item('bed_queen_upholstered', 1, 12.0, 0, 10.6, 0, 'oatmeal');
  const cns = b.item('storage_nightstand', 1, 10.7, 0, 9.6, 0, 'white');
  b.item('light_table_lamp', 1, 10.7, 0.56, 9.6, 0, 'sage', { hostItemId: cns, lightOn: true });
  b.item('storage_wardrobe', 1, 9.45, 0, 15.0, Math.PI / 2, 'sage');
  b.item('storage_dresser', 1, 12.0, 0, 16.55, Math.PI, 'white');
  const deskId = b.item('desk_study', 1, 19.2, 0, 10.2, 0, 'oak_white');
  b.item('elec_desk_computer', 1, 19.2, 0.75, 10.15, 0, 'silver', { hostItemId: deskId });
  b.item('chair_office', 1, 19.2, 0, 11.0, Math.PI, 'chalk');
  b.item('art_bauhaus_grid', 1, 19.2, 1.75, 9.13, 0, 'oak', { wallId: w2N, wallSide: 'front' });
  b.item('plant_hanging_ivy', 1, 10.2, 2.0, 9.13, 0, 'terracotta', { wallId: w2N, wallSide: 'front' });
  b.item('light_pendant_chandelier', 1, 12.0, 2.28, 12.0, 0, 'brass', { lightOn: true });

  // ---- GABLED COTTAGE ROOFS ----
  b.roof(1, 9, 9, 12, 8, 'gabled', 34, 0.5, 'roof_shingles_charcoal');
  b.roof(0, 12, 17, 7, 2.2, 'shed', 16, 0.35, 'roof_shingles_charcoal', Math.PI);

  // ---- WHITE PICKET FENCE FRONT YARD ----
  b.wall(0, 4, 28, 14, 28, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 17, 28, 28, 28, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 4, 28, 4, 15, 'fence_white_picket', 'fence_white_picket', 'fence');
  b.wall(0, 28, 28, 28, 15, 'fence_white_picket', 'fence_white_picket', 'fence');

  // ---- GARDEN, FOUNTAIN & TREES ----
  b.item('out_fountain', 0, 15.5, 0, 24.5, 0, 'limestone');
  b.item('out_stepping_stones', 0, 15.5, 0, 20.5, 0, 'flagstone');
  b.item('out_stepping_stones', 0, 15.5, 0, 28.2, 0, 'flagstone');
  b.item('tree_oak', 0, 6.5, 0, 11.0, 0.2, 'summer');
  b.item('tree_oak', 0, 25.5, 0, 10.5, 1.3, 'autumn');
  b.item('tree_pine', 0, 4.5, 0, 4.5, 0.5, 'evergreen');
  b.item('tree_pine', 0, 27.0, 0, 4.5, 1.1, 'cedar');
  b.item('land_hydrangea', 0, 10.6, 0, 18.2, 0, 'blue');
  b.item('land_hydrangea', 0, 20.4, 0, 18.2, 0, 'pink');
  b.item('land_hydrangea', 0, 12.6, 0, 27.0, 0.4, 'lavender');
  b.item('land_hydrangea', 0, 18.4, 0, 27.0, 0.8, 'blue');
  b.item('land_flower_bed', 0, 8.0, 0, 23.5, 0, 'mixed');
  b.item('land_flower_bed', 0, 23.5, 0, 22.0, 0, 'sunny');
  b.item('land_flower_bed', 0, 10.2, 0, 27.0, 0, 'mixed');
  b.item('land_boulders', 0, 24.2, 0, 6.2, 0.4, 'mossy');
  b.item('out_planter_box', 0, 23.6, 0, 15.2, 0, 'cedar');
  b.item('light_garden_bollard', 0, 14.2, 0, 27.4, 0, 'bronze', { lightOn: true });
  b.item('light_garden_bollard', 0, 16.8, 0, 27.4, 0, 'bronze', { lightOn: true });
  b.item('out_mailbox', 0, 18.8, 0, 29.4, 0, 'white');

  return b.build();
}

// ============================================================================
// PRESET 3: Empty Meadow Lot
// ============================================================================
function buildEmptyMeadowLot(): LotState {
  const lot = createEmptyLot('Empty Meadow Lot');
  lot.foundationHeight = 0.35;
  // Soft meadow grass & clover patches
  for (let sz = 0; sz < SPLAT_RES; sz++) {
    for (let sx = 0; sx < SPLAT_RES; sx++) {
      const wave = Math.sin(sx * 0.25) * Math.cos(sz * 0.22);
      if (wave > 0.52) lot.terrain.splatPalette[sz * SPLAT_RES + sx] = 7; // clover
      else if (wave < -0.58) lot.terrain.splatPalette[sz * SPLAT_RES + sx] = 1; // lush_grass
    }
  }
  return lot;
}

export const LOT_PRESETS: LotPreset[] = [
  {
    id: 'modern_villa',
    name: 'Modern Glass Villa with Pool',
    description: '2-story furnished glass villa with L-shaped recessed pool, pergola patio, balcony & landscaped yard.',
    thumbnailColor: '#38bdf8',
    lot: buildModernVilla(),
  },
  {
    id: 'suburban_cottage',
    name: 'Cozy Suburban Cottage with Garden',
    description: 'Charming gabled cottage with picket fence, front porch, fountain plaza, flower beds & rolling hills.',
    thumbnailColor: '#4ade80',
    lot: buildSuburbanCottage(),
  },
  {
    id: 'empty_lot',
    name: 'Empty Meadow Lot',
    description: 'Clean 32×32 blank-canvas meadow ready for your custom architectural build.',
    thumbnailColor: '#86efac',
    lot: buildEmptyMeadowLot(),
  },
];
