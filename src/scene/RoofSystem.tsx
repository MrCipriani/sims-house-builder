import React, { useEffect, useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { LOT_HALF, RoofElement, WALL_HEIGHT } from '../types/lot';
import { floorToWorldY } from '../engine/grid';
import { getFinishMaterial } from '../textures/proceduralTextures';
import {
  DELETE_HIGHLIGHT_COLOR,
  isEntityMatch,
  SELECT_HIGHLIGHT_COLOR,
  useSceneHover,
} from './sceneHelpers';

function pushTri(
  positions: number[],
  uvs: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  uvScale = 0.65
) {
  positions.push(...a, ...b, ...c);
  // Compute planar UVs along dominant slope direction
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  const nx = Math.abs(aby * acz - abz * acy);
  const ny = Math.abs(abz * acx - abx * acz);
  const nz = Math.abs(abx * acy - aby * acx);

  const project = (p: [number, number, number]): [number, number] => {
    if (ny >= nx && ny >= nz) return [p[0] * uvScale, p[2] * uvScale];
    if (nx >= nz) return [p[2] * uvScale, p[1] * uvScale];
    return [p[0] * uvScale, p[1] * uvScale];
  };
  uvs.push(...project(a), ...project(b), ...project(c));
}

function pushQuad(
  positions: number[],
  uvs: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
  uvScale = 0.65
) {
  pushTri(positions, uvs, a, b, c, uvScale);
  pushTri(positions, uvs, a, c, d, uvScale);
}

/**
 * Builds watertight custom BufferGeometry for gabled, hipped, shed, and flat roofs,
 * returning separate roof-shingle geometry and gable/trim infill geometry.
 */
export function buildRoofGeometries(roof: Pick<RoofElement, 'width' | 'depth' | 'style' | 'pitch' | 'overhang'>): {
  surfaceGeo: THREE.BufferGeometry;
  gableGeo: THREE.BufferGeometry;
  fasciaGeo: THREE.BufferGeometry;
} {
  const hw = roof.width / 2;
  const hd = roof.depth / 2;
  const ov = Math.max(0, roof.overhang);
  const ohw = hw + ov;
  const ohd = hd + ov;
  const slope = Math.tan(THREE.MathUtils.degToRad(Math.max(0, Math.min(60, roof.pitch))));
  const thick = 0.14;

  const sPos: number[] = [];
  const sUv: number[] = [];
  const gPos: number[] = [];
  const gUv: number[] = [];
  const fPos: number[] = [];
  const fUv: number[] = [];

  if (roof.style === 'flat' || roof.pitch <= 1) {
    const h = 0.24;
    // Top flat deck
    pushQuad(sPos, sUv, [-ohw, h, -ohd], [-ohw, h, ohd], [ohw, h, ohd], [ohw, h, -ohd], 0.5);
    // Under soffit
    pushQuad(fPos, fUv, [-ohw, 0, ohd], [-ohw, 0, -ohd], [ohw, 0, -ohd], [ohw, 0, ohd], 0.5);
    // Parapet fascia edges
    pushQuad(fPos, fUv, [-ohw, 0, ohd], [ohw, 0, ohd], [ohw, h + 0.16, ohd], [-ohw, h + 0.16, ohd], 0.5);
    pushQuad(fPos, fUv, [ohw, 0, -ohd], [-ohw, 0, -ohd], [-ohw, h + 0.16, -ohd], [ohw, h + 0.16, -ohd], 0.5);
    pushQuad(fPos, fUv, [-ohw, 0, -ohd], [-ohw, 0, ohd], [-ohw, h + 0.16, ohd], [-ohw, h + 0.16, -ohd], 0.5);
    pushQuad(fPos, fUv, [ohw, 0, ohd], [ohw, 0, -ohd], [ohw, h + 0.16, -ohd], [ohw, h + 0.16, ohd], 0.5);
    // Coping top lip
    pushQuad(fPos, fUv, [-ohw, h + 0.16, ohd], [ohw, h + 0.16, ohd], [ohw, h + 0.16, ohd - 0.18], [-ohw, h + 0.16, ohd - 0.18], 0.5);
    pushQuad(fPos, fUv, [ohw, h + 0.16, -ohd], [-ohw, h + 0.16, -ohd], [-ohw, h + 0.16, -ohd + 0.18], [ohw, h + 0.16, -ohd + 0.18], 0.5);
    pushQuad(fPos, fUv, [-ohw, h + 0.16, -ohd], [-ohw, h + 0.16, ohd], [-ohw + 0.18, h + 0.16, ohd], [-ohw + 0.18, h + 0.16, -ohd], 0.5);
    pushQuad(fPos, fUv, [ohw, h + 0.16, ohd], [ohw, h + 0.16, -ohd], [ohw - 0.18, h + 0.16, -ohd], [ohw - 0.18, h + 0.16, ohd], 0.5);
  } else if (roof.style === 'gabled') {
    const ridgeH = hd * slope;
    const eaveY = -ov * slope;

    // Front (+Z) slope top
    pushQuad(
      sPos, sUv,
      [-ohw, eaveY + thick, ohd],
      [ohw, eaveY + thick, ohd],
      [ohw, ridgeH + thick, 0],
      [-ohw, ridgeH + thick, 0]
    );
    // Back (-Z) slope top
    pushQuad(
      sPos, sUv,
      [ohw, eaveY + thick, -ohd],
      [-ohw, eaveY + thick, -ohd],
      [-ohw, ridgeH + thick, 0],
      [ohw, ridgeH + thick, 0]
    );
    // Front & back under-soffits
    pushQuad(
      fPos, fUv,
      [ohw, eaveY, ohd],
      [-ohw, eaveY, ohd],
      [-ohw, ridgeH, 0],
      [ohw, ridgeH, 0]
    );
    pushQuad(
      fPos, fUv,
      [-ohw, eaveY, -ohd],
      [ohw, eaveY, -ohd],
      [ohw, ridgeH, 0],
      [-ohw, ridgeH, 0]
    );
    // Eave fascia strips
    pushQuad(fPos, fUv, [-ohw, eaveY, ohd], [ohw, eaveY, ohd], [ohw, eaveY + thick, ohd], [-ohw, eaveY + thick, ohd]);
    pushQuad(fPos, fUv, [ohw, eaveY, -ohd], [-ohw, eaveY, -ohd], [-ohw, eaveY + thick, -ohd], [ohw, eaveY + thick, -ohd]);
    // Gable rake bargeboards
    pushQuad(fPos, fUv, [-ohw, eaveY, ohd], [-ohw, ridgeH, 0], [-ohw, ridgeH + thick, 0], [-ohw, eaveY + thick, ohd]);
    pushQuad(fPos, fUv, [-ohw, ridgeH, 0], [-ohw, eaveY, -ohd], [-ohw, eaveY + thick, -ohd], [-ohw, ridgeH + thick, 0]);
    pushQuad(fPos, fUv, [ohw, ridgeH, 0], [ohw, eaveY, ohd], [ohw, eaveY + thick, ohd], [ohw, ridgeH + thick, 0]);
    pushQuad(fPos, fUv, [ohw, eaveY, -ohd], [ohw, ridgeH, 0], [ohw, ridgeH + thick, 0], [ohw, eaveY + thick, -ohd]);

    // Triangular gable infill walls (flush with building footprint hw, hd)
    pushTri(gPos, gUv, [-hw, 0, hd], [-hw, 0, -hd], [-hw, ridgeH, 0], 0.5);
    pushTri(gPos, gUv, [hw, 0, -hd], [hw, 0, hd], [hw, ridgeH, 0], 0.5);
  } else if (roof.style === 'hipped') {
    const ridgeHalf = Math.max(0, ohw - ohd);
    const peakH = ohd * slope;
    const eaveY = -ov * slope;

    const fl: [number, number, number] = [-ohw, eaveY + thick, ohd];
    const fr: [number, number, number] = [ohw, eaveY + thick, ohd];
    const bl: [number, number, number] = [-ohw, eaveY + thick, -ohd];
    const br: [number, number, number] = [ohw, eaveY + thick, -ohd];
    const rl: [number, number, number] = [-ridgeHalf, peakH + thick, 0];
    const rr: [number, number, number] = [ridgeHalf, peakH + thick, 0];

    // If depth > width, ridge runs along Z instead
    if (ohd > ohw) {
      const rHalfZ = ohd - ohw;
      const pkH = ohw * slope;
      const rf: [number, number, number] = [0, pkH + thick, rHalfZ];
      const rb: [number, number, number] = [0, pkH + thick, -rHalfZ];

      pushQuad(sPos, sUv, bl, fl, rf, rb);
      pushQuad(sPos, sUv, fr, br, rb, rf);
      pushTri(sPos, sUv, fl, fr, rf);
      pushTri(sPos, sUv, br, bl, rb);
    } else if (ridgeHalf < 0.05) {
      const apex: [number, number, number] = [0, peakH + thick, 0];
      pushTri(sPos, sUv, fl, fr, apex);
      pushTri(sPos, sUv, fr, br, apex);
      pushTri(sPos, sUv, br, bl, apex);
      pushTri(sPos, sUv, bl, fl, apex);
    } else {
      pushQuad(sPos, sUv, fl, fr, rr, rl);
      pushQuad(sPos, sUv, br, bl, rl, rr);
      pushTri(sPos, sUv, bl, fl, rl);
      pushTri(sPos, sUv, fr, br, rr);
    }

    // Bottom flat soffit closing underside
    pushQuad(
      fPos, fUv,
      [-ohw, eaveY, -ohd],
      [-ohw, eaveY, ohd],
      [ohw, eaveY, ohd],
      [ohw, eaveY, -ohd]
    );
    // Fascia skirt around all 4 eaves
    pushQuad(fPos, fUv, [-ohw, eaveY, ohd], [ohw, eaveY, ohd], fr, fl);
    pushQuad(fPos, fUv, [ohw, eaveY, -ohd], [-ohw, eaveY, -ohd], bl, br);
    pushQuad(fPos, fUv, [-ohw, eaveY, -ohd], [-ohw, eaveY, ohd], fl, bl);
    pushQuad(fPos, fUv, [ohw, eaveY, ohd], [ohw, eaveY, -ohd], br, fr);
  } else if (roof.style === 'shed') {
    const highH = roof.depth * slope;
    const lowY = -ov * slope;
    const highY = highH + ov * slope;

    // Single sloped plane rising toward -Z
    pushQuad(
      sPos, sUv,
      [-ohw, lowY + thick, ohd],
      [ohw, lowY + thick, ohd],
      [ohw, highY + thick, -ohd],
      [-ohw, highY + thick, -ohd]
    );
    // Under soffit
    pushQuad(
      fPos, fUv,
      [ohw, lowY, ohd],
      [-ohw, lowY, ohd],
      [-ohw, highY, -ohd],
      [ohw, highY, -ohd]
    );
    // Fascia edges
    pushQuad(fPos, fUv, [-ohw, lowY, ohd], [ohw, lowY, ohd], [ohw, lowY + thick, ohd], [-ohw, lowY + thick, ohd]);
    pushQuad(fPos, fUv, [ohw, highY, -ohd], [-ohw, highY, -ohd], [-ohw, highY + thick, -ohd], [ohw, highY + thick, -ohd]);
    pushQuad(fPos, fUv, [-ohw, lowY, ohd], [-ohw, highY, -ohd], [-ohw, highY + thick, -ohd], [-ohw, lowY + thick, ohd]);
    pushQuad(fPos, fUv, [ohw, highY, -ohd], [ohw, lowY, ohd], [ohw, lowY + thick, ohd], [ohw, highY + thick, -ohd]);

    // Triangular side infill & high back wall infill
    pushTri(gPos, gUv, [-hw, 0, hd], [-hw, 0, -hd], [-hw, highH, -hd], 0.5);
    pushTri(gPos, gUv, [hw, 0, -hd], [hw, 0, hd], [hw, highH, -hd], 0.5);
    pushQuad(gPos, gUv, [hw, 0, -hd], [-hw, 0, -hd], [-hw, highH, -hd], [hw, highH, -hd], 0.5);
  }

  const makeGeo = (pos: number[], uv: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };

  return {
    surfaceGeo: makeGeo(sPos, sUv),
    gableGeo: makeGeo(gPos, gUv),
    fasciaGeo: makeGeo(fPos, fUv),
  };
}

const RoofMesh: React.FC<{
  roof: RoofElement;
  foundationHeight: number;
  isSelected: boolean;
  isDelHover: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
}> = ({ roof, foundationHeight, isSelected, isDelHover, onClick, onPointerOver, onPointerOut }) => {
  const { surfaceGeo, gableGeo, fasciaGeo } = useMemo(
    () => buildRoofGeometries(roof),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roof.width, roof.depth, roof.style, roof.pitch, roof.overhang]
  );

  useEffect(() => {
    return () => {
      surfaceGeo.dispose();
      gableGeo.dispose();
      fasciaGeo.dispose();
    };
  }, [surfaceGeo, gableGeo, fasciaGeo]);

  const roofMat = getFinishMaterial(roof.materialId, roof.customColor, 1, 1);

  const cx = roof.x + roof.width / 2 - LOT_HALF;
  const cz = roof.z + roof.depth / 2 - LOT_HALF;
  const y = floorToWorldY(roof.floor, foundationHeight, WALL_HEIGHT);

  const surfaceColor = isDelHover
    ? DELETE_HIGHLIGHT_COLOR
    : isSelected
      ? SELECT_HIGHLIGHT_COLOR
      : roofMat.color;

  return (
    <group
      position={[cx, y, cz]}
      rotation={[0, roof.rotation, 0]}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <mesh geometry={surfaceGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofMat.map}
          color={surfaceColor}
          roughness={roofMat.roughness}
          metalness={roofMat.metalness ?? 0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
      {gableGeo.attributes.position.count > 0 && (
        <mesh geometry={gableGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={isDelHover ? DELETE_HIGHLIGHT_COLOR : '#ede8df'}
            roughness={0.86}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      <mesh geometry={fasciaGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={isDelHover ? DELETE_HIGHLIGHT_COLOR : '#f2efe9'}
          roughness={0.72}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export const RoofSystem: React.FC = () => {
  const roofs = useLotStore((s) => s.lot.roofs);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const wallVisibility = useLotStore((s) => s.wallVisibility);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);

  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);
  const { hoveredEntity, setHoveredEntity } = useSceneHover();

  const visibleRoofs = useMemo(() => {
    if (wallVisibility === 'up' || activeTool === 'roof') {
      return roofs.filter((r) => r.floor <= activeFloor);
    }
    // In cutaway/down mode, hide roofs on or above the active floor so interiors are fully open
    return roofs.filter((r) => r.floor < activeFloor);
  }, [roofs, wallVisibility, activeFloor, activeTool]);

  if (visibleRoofs.length === 0) return null;

  const canInteract =
    activeTool === 'select' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer';

  return (
    <group name="roof-system">
      {visibleRoofs.map((roof) => (
        <RoofMesh
          key={roof.id}
          roof={roof}
          foundationHeight={foundationHeight}
          isSelected={isEntityMatch(selectedEntity, 'roof', roof.id)}
          isDelHover={
            activeTool === 'sledgehammer' &&
            isEntityMatch(hoveredEntity, 'roof', roof.id)
          }
          onClick={(e) => {
            if (!canInteract) return;
            e.stopPropagation();
            if (activeTool === 'sledgehammer') {
              deleteEntity('roof', roof.id);
            } else if (activeTool === 'eyedropper') {
              eyedropperPick({ type: 'roof', id: roof.id });
            } else {
              setSelectedEntity({ type: 'roof', id: roof.id });
            }
          }}
          onPointerOver={(e) => {
            if (!canInteract) return;
            e.stopPropagation();
            setHoveredEntity({ type: 'roof', id: roof.id });
          }}
          onPointerOut={() => {
            if (isEntityMatch(hoveredEntity, 'roof', roof.id)) {
              setHoveredEntity(null);
            }
          }}
        />
      ))}
    </group>
  );
};
