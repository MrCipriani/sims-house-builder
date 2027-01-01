import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { LOT_HALF, POOL_DEPTH, PoolZone } from '../types/lot';
import {
  getPoolExposedEdges,
  getPoolTileMap,
  PoolExposedEdge,
} from '../engine/poolMath';
import {
  getCausticTexture,
  getFinishMaterial,
} from '../textures/proceduralTextures';
import {
  DELETE_HIGHLIGHT_COLOR,
  isEntityMatch,
  SELECT_HIGHLIGHT_COLOR,
  useSceneHover,
} from './sceneHelpers';

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vWorldXZ;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 1.45 + uTime * 1.8) * 0.022;
    float w2 = cos(wp.z * 1.75 - uTime * 1.35) * 0.018;
    float w3 = sin((wp.x + wp.z) * 2.4 + uTime * 2.2) * 0.008;
    wp.y += w1 + w2 + w3;

    // Approximate surface normal from wave derivatives
    float dx = cos(wp.x * 1.45 + uTime * 1.8) * 1.45 * 0.022
             + cos((wp.x + wp.z) * 2.4 + uTime * 2.2) * 2.4 * 0.008;
    float dz = -sin(wp.z * 1.75 - uTime * 1.35) * 1.75 * 0.018
             + cos((wp.x + wp.z) * 2.4 + uTime * 2.2) * 2.4 * 0.008;
    vNormalDir = normalize(vec3(-dx, 1.0, -dz));

    vWorldXZ = wp.xz;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uCausticTex;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyColor;
  uniform float uIsNight;

  varying vec2 vWorldXZ;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndv = clamp(dot(vNormalDir, viewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.0);

    // Dual scrolling caustic layers
    vec2 uv1 = vWorldXZ * 0.24 + vec2(uTime * 0.032, uTime * 0.024);
    vec2 uv2 = vWorldXZ * 0.31 - vec2(uTime * 0.026, -uTime * 0.02);
    float c1 = texture2D(uCausticTex, uv1).r;
    float c2 = texture2D(uCausticTex, uv2).r;
    float caustics = pow(c1 * c2 * 2.2, 1.5);

    // Crisp sun specular sparkle
    vec3 lightDir = normalize(vec3(0.45, 0.8, 0.4));
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(vNormalDir, halfVec), 0.0), 96.0);

    vec3 baseCol = mix(uDeepColor, uShallowColor, 0.45 + 0.15 * sin(uTime + vWorldXZ.x));
    baseCol += vec3(0.45, 0.92, 1.0) * caustics * (uIsNight > 0.5 ? 0.25 : 0.48);

    vec3 reflectedSky = mix(uSkyColor, vec3(0.18, 0.42, 0.62), uIsNight * 0.7);
    vec3 col = mix(baseCol, reflectedSky, fresnel * 0.62);
    col += vec3(1.0, 0.99, 0.95) * spec * (uIsNight > 0.5 ? 0.3 : 0.85);

    float alpha = mix(0.68, 0.9, fresnel);
    gl_FragColor = vec4(col, alpha);
  }
`;

const COPING_HEIGHT = 0.07;
const COPING_WIDTH = 0.26;
const WATER_SURFACE_Y = -0.14;

export const PoolSystem: React.FC = () => {
  const pools = useLotStore((s) => s.lot.pools);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedEntity = useLotStore((s) => s.selectedEntity);
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);
  const updatePoolStyle = useLotStore((s) => s.updatePoolStyle);
  const poolConfig = useLotStore((s) => s.poolConfig);

  const { hoveredEntity, setHoveredEntity } = useSceneHover();
  const isNight = lightingPreset === 'night';

  const poolMap = useMemo(() => {
    const m = new Map<string, PoolZone>();
    for (const p of pools) m.set(p.id, p);
    return m;
  }, [pools]);

  const tileEntries = useMemo(
    () => Array.from(getPoolTileMap(pools).values()),
    [pools]
  );
  const exposedEdges = useMemo(() => getPoolExposedEdges(pools), [pools]);

  const causticTexture = useMemo(() => {
    const tex = getCausticTexture();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, []);

  const waterMaterialsRef = useRef<Map<string, THREE.ShaderMaterial>>(new Map());

  const getWaterMaterial = (pool: PoolZone) => {
    let mat = waterMaterialsRef.current.get(pool.id);
    if (!mat) {
      const tint = new THREE.Color(pool.waterTint || '#26b6d4');
      const deep = tint.clone().multiplyScalar(0.55);
      mat = new THREE.ShaderMaterial({
        vertexShader: WATER_VERTEX_SHADER,
        fragmentShader: WATER_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uCausticTex: { value: causticTexture },
          uShallowColor: { value: tint },
          uDeepColor: { value: deep },
          uSkyColor: { value: new THREE.Color('#c9ecff') },
          uIsNight: { value: 0 },
        },
      });
      waterMaterialsRef.current.set(pool.id, mat);
    } else {
      const tint = new THREE.Color(pool.waterTint || '#26b6d4');
      mat.uniforms.uShallowColor.value.copy(tint);
      mat.uniforms.uDeepColor.value.copy(tint).multiplyScalar(0.55);
    }
    return mat;
  };

  useEffect(() => {
    const mats = waterMaterialsRef.current;
    return () => {
      mats.forEach((m) => m.dispose());
      mats.clear();
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const skyCol =
      lightingPreset === 'night'
        ? '#2a426e'
        : lightingPreset === 'sunset'
          ? '#ffba91'
          : '#c9ecff';
    const nightVal = lightingPreset === 'night' ? 1 : lightingPreset === 'sunset' ? 0.35 : 0;

    waterMaterialsRef.current.forEach((mat) => {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uSkyColor.value.set(skyCol);
      mat.uniforms.uIsNight.value = nightVal;
    });
  });

  if (pools.length === 0) return null;

  const canInteractPool =
    activeTool === 'select' ||
    activeTool === 'eyedropper' ||
    activeTool === 'sledgehammer' ||
    activeTool === 'pool';

  const handleClick = (poolId: string, e: ThreeEvent<MouseEvent>) => {
    if (!canInteractPool) return;
    e.stopPropagation();
    if (activeTool === 'sledgehammer') {
      deleteEntity('pool', poolId);
    } else if (activeTool === 'eyedropper') {
      eyedropperPick({ type: 'pool', id: poolId });
    } else if (activeTool === 'pool') {
      updatePoolStyle(poolId, {
        wallTileId: poolConfig.wallTileId,
        floorTileId: poolConfig.floorTileId,
        copingId: poolConfig.copingId,
        waterTint: poolConfig.waterTint,
      });
    } else {
      setSelectedEntity({ type: 'pool', id: poolId });
    }
  };

  const handleOver = (poolId: string, e: ThreeEvent<PointerEvent>) => {
    if (!canInteractPool) return;
    e.stopPropagation();
    setHoveredEntity({ type: 'pool', id: poolId });
  };

  const handleOut = (poolId: string) => {
    if (isEntityMatch(hoveredEntity, 'pool', poolId)) {
      setHoveredEntity(null);
    }
  };

  return (
    <group name="pool-system">
      {/* Recessed pool floors (one tile slab per unique tile in the union) */}
      {tileEntries.map(({ gx, gz, pool }) => {
        const floorMat = getFinishMaterial(pool.floorTileId, undefined, 1, 1);
        const waterMat = getWaterMaterial(pool);
        const isSelected = isEntityMatch(selectedEntity, 'pool', pool.id);
        const isDelHover =
          activeTool === 'sledgehammer' &&
          isEntityMatch(hoveredEntity, 'pool', pool.id);

        return (
          <group
            key={`tile_${gx}_${gz}`}
            position={[gx - LOT_HALF + 0.5, 0, gz - LOT_HALF + 0.5]}
            onClick={(e) => handleClick(pool.id, e)}
            onPointerOver={(e) => handleOver(pool.id, e)}
            onPointerOut={() => handleOut(pool.id)}
          >
            {/* Floor slab at -POOL_DEPTH */}
            <mesh
              position={[0, -POOL_DEPTH - 0.04, 0]}
              receiveShadow
            >
              <boxGeometry args={[1.002, 0.08, 1.002]} />
              <meshStandardMaterial
                map={floorMat.map}
                color={
                  isDelHover
                    ? DELETE_HIGHLIGHT_COLOR
                    : isSelected
                      ? '#a7f3d0'
                      : floorMat.color
                }
                roughness={floorMat.roughness}
              />
            </mesh>

            {/* Translucent animated GLSL water surface */}
            <mesh
              position={[0, WATER_SURFACE_Y, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={waterMat}
            >
              <planeGeometry args={[1.004, 1.004, 4, 4]} />
            </mesh>

            {/* Subtle night underwater pool glow */}
            {isNight && (gx + gz) % 4 === 0 && (
              <pointLight
                position={[0, -0.75, 0]}
                color="#4de2ff"
                intensity={3.5}
                distance={7}
                decay={2}
              />
            )}
          </group>
        );
      })}

      {/* Outer exposed perimeter walls + raised beveled coping */}
      {exposedEdges.map((edge: PoolExposedEdge, idx: number) => {
        const pool = poolMap.get(edge.poolId);
        if (!pool) return null;

        const wallMat = getFinishMaterial(pool.wallTileId, undefined, 1, POOL_DEPTH);
        const copingMat = getFinishMaterial(pool.copingId, undefined, 1, 0.4);
        const isDelHover =
          activeTool === 'sledgehammer' &&
          isEntityMatch(hoveredEntity, 'pool', pool.id);
        const isSelected = isEntityMatch(selectedEntity, 'pool', pool.id);

        const midX = (edge.x1 + edge.x2) / 2 - LOT_HALF;
        const midZ = (edge.z1 + edge.z2) / 2 - LOT_HALF;
        const isHoriz = edge.dir === 'north' || edge.dir === 'south';
        const wallThick = 0.09;
        const wallHeight = POOL_DEPTH + 0.03;

        // Push wall slightly outward so inner face aligns cleanly with tile boundary
        const wx = midX + edge.nx * (wallThick / 2);
        const wz = midZ + edge.nz * (wallThick / 2);

        // Coping overhangs slightly into the pool and sits nicely on ground rim
        const copingShift = edge.nx !== 0 ? edge.nx * (COPING_WIDTH / 2 - 0.05) : 0;
        const copingShiftZ = edge.nz !== 0 ? edge.nz * (COPING_WIDTH / 2 - 0.05) : 0;

        const wallColor = isDelHover
          ? DELETE_HIGHLIGHT_COLOR
          : isSelected
            ? SELECT_HIGHLIGHT_COLOR
            : wallMat.color;

        const copingColor = isDelHover
          ? DELETE_HIGHLIGHT_COLOR
          : isSelected
            ? '#bbf7d0'
            : copingMat.color;

        return (
          <group
            key={`edge_${edge.gx}_${edge.gz}_${edge.dir}_${idx}`}
            onClick={(e) => handleClick(pool.id, e)}
            onPointerOver={(e) => handleOver(pool.id, e)}
            onPointerOut={() => handleOut(pool.id)}
          >
            {/* Outer perimeter vertical pool wall */}
            <mesh
              position={[wx, -POOL_DEPTH / 2 + 0.015, wz]}
              receiveShadow
              castShadow
            >
              <boxGeometry
                args={
                  isHoriz
                    ? [1.0 + wallThick * 2, wallHeight, wallThick]
                    : [wallThick, wallHeight, 1.0 + wallThick * 2]
                }
              />
              <meshStandardMaterial
                map={wallMat.map}
                color={wallColor}
                roughness={wallMat.roughness}
              />
            </mesh>

            {/* Raised beveled coping rim */}
            <mesh
              position={[
                midX + copingShift,
                COPING_HEIGHT / 2,
                midZ + copingShiftZ,
              ]}
              receiveShadow
              castShadow
            >
              <boxGeometry
                args={
                  isHoriz
                    ? [1.0 + COPING_WIDTH * 1.4, COPING_HEIGHT, COPING_WIDTH]
                    : [COPING_WIDTH, COPING_HEIGHT, 1.0 + COPING_WIDTH * 1.4]
                }
              />
              <meshStandardMaterial
                map={copingMat.map}
                color={copingColor}
                roughness={copingMat.roughness}
              />
            </mesh>

            {/* Subtle top bevel highlight strip */}
            <mesh
              position={[
                midX + copingShift,
                COPING_HEIGHT + 0.008,
                midZ + copingShiftZ,
              ]}
              receiveShadow
            >
              <boxGeometry
                args={
                  isHoriz
                    ? [1.0 + COPING_WIDTH * 1.3, 0.016, COPING_WIDTH - 0.05]
                    : [COPING_WIDTH - 0.05, 0.016, 1.0 + COPING_WIDTH * 1.3]
                }
              />
              <meshStandardMaterial
                color={isDelHover ? DELETE_HIGHLIGHT_COLOR : copingColor}
                roughness={Math.max(0.3, copingMat.roughness - 0.12)}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
