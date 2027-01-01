import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { LightingPreset } from '../types/lot';

interface LightingConfig {
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  fillPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  sunDiscColor: string;
  nightFactor: number;
  exposure: number;
  cloudOpacity: number;
}

const LIGHTING_PRESETS: Record<LightingPreset, LightingConfig> = {
  morning: {
    sunPos: [30, 26, 20],
    sunColor: '#fff1d9',
    sunIntensity: 2.0,
    fillPos: [-22, 16, -18],
    fillColor: '#c4e0ff',
    fillIntensity: 0.45,
    hemiSky: '#a8d8ff',
    hemiGround: '#88ab6e',
    hemiIntensity: 0.9,
    ambientIntensity: 0.22,
    fogColor: '#dceeff',
    fogNear: 56,
    fogFar: 170,
    skyZenith: '#4c94e0',
    skyMid: '#98ccff',
    skyHorizon: '#ffecd2',
    sunDiscColor: '#fff6d6',
    nightFactor: 0.0,
    exposure: 1.02,
    cloudOpacity: 0.45,
  },
  afternoon: {
    sunPos: [22, 36, 24],
    sunColor: '#fffaf0',
    sunIntensity: 2.45,
    fillPos: [-24, 18, -16],
    fillColor: '#b8dcff',
    fillIntensity: 0.5,
    hemiSky: '#8fd0ff',
    hemiGround: '#7ca85b',
    hemiIntensity: 0.95,
    ambientIntensity: 0.24,
    fogColor: '#d4ebff',
    fogNear: 62,
    fogFar: 185,
    skyZenith: '#2b7fd9',
    skyMid: '#7bc1fa',
    skyHorizon: '#e8f5ff',
    sunDiscColor: '#ffffff',
    nightFactor: 0.0,
    exposure: 1.06,
    cloudOpacity: 0.52,
  },
  sunset: {
    sunPos: [-36, 11, 20],
    sunColor: '#ff9657',
    sunIntensity: 2.1,
    fillPos: [24, 14, -18],
    fillColor: '#7a75b8',
    fillIntensity: 0.5,
    hemiSky: '#ff9e82',
    hemiGround: '#614a48',
    hemiIntensity: 0.72,
    ambientIntensity: 0.2,
    fogColor: '#f2b191',
    fogNear: 48,
    fogFar: 155,
    skyZenith: '#333b7a',
    skyMid: '#b05b78',
    skyHorizon: '#ffbd80',
    sunDiscColor: '#ffd27d',
    nightFactor: 0.22,
    exposure: 0.98,
    cloudOpacity: 0.58,
  },
  night: {
    sunPos: [-20, 30, -24],
    sunColor: '#9dbdff',
    sunIntensity: 0.95,
    fillPos: [18, 12, 22],
    fillColor: '#4e6396',
    fillIntensity: 0.3,
    hemiSky: '#2e4170',
    hemiGround: '#1a2433',
    hemiIntensity: 0.48,
    ambientIntensity: 0.16,
    fogColor: '#162136',
    fogNear: 46,
    fogFar: 155,
    skyZenith: '#0a1224',
    skyMid: '#132240',
    skyHorizon: '#283d63',
    sunDiscColor: '#dce8ff',
    nightFactor: 1.0,
    exposure: 0.94,
    cloudOpacity: 0.15,
  },
};

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uNightFactor;
  uniform float uCloudOpacity;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth vertical sky gradient
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uZenith, smoothstep(0.22, 0.92, h));

    // Subtle below-horizon blend matching horizon fog
    if (dir.y < 0.0) {
      col = mix(uHorizon, uZenith * 0.65, clamp(-dir.y * 2.0, 0.0, 1.0));
    }

    // Soft clouds in upper hemisphere
    if (dir.y > 0.02 && uCloudOpacity > 0.01) {
      vec2 cloudUV = dir.xz / (dir.y + 0.22) * 1.45 + vec2(uTime * 0.008, uTime * 0.003);
      float c = fbm(cloudUV);
      float mask = smoothstep(0.49, 0.78, c) * smoothstep(0.02, 0.22, dir.y);
      vec3 cloudCol = mix(uHorizon, vec3(1.0, 0.99, 0.97), 0.72);
      col = mix(col, cloudCol, mask * uCloudOpacity);
    }

    // Sun / Moon disc & glow halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float disc = smoothstep(0.9982, 0.9994, sunDot);
    float halo = pow(sunDot, 22.0) * 0.45 + pow(sunDot, 5.0) * 0.14 * (1.0 - uNightFactor * 0.6);
    col += uSunColor * halo * smoothstep(-0.08, 0.15, dir.y);
    col = mix(col, uSunColor * 1.35, disc * smoothstep(-0.02, 0.08, dir.y));

    // Procedural twinkling stars at night
    if (uNightFactor > 0.05 && dir.y > 0.04) {
      vec2 starGrid = floor(dir.xz / max(0.18, dir.y) * 110.0);
      float rnd = hash(starGrid);
      if (rnd > 0.992) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 120.0);
        float starBright = smoothstep(0.992, 0.999, rnd) * twinkle * smoothstep(0.04, 0.35, dir.y);
        col += vec3(0.92, 0.95, 1.0) * starBright * uNightFactor * 1.35;
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const LightingRig: React.FC = () => {
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const { gl, scene } = useThree();

  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const fogRef = useRef<THREE.Fog | null>(null);

  const initial = LIGHTING_PRESETS[lightingPreset];

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(initial.skyZenith) },
      uMid: { value: new THREE.Color(initial.skyMid) },
      uHorizon: { value: new THREE.Color(initial.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...initial.sunPos).normalize() },
      uSunColor: { value: new THREE.Color(initial.sunDiscColor) },
      uNightFactor: { value: initial.nightFactor },
      uCloudOpacity: { value: initial.cloudOpacity },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Reusable color/vector temporaries for zero-allocation useFrame
  const tmp = useMemo(
    () => ({
      sunPos: new THREE.Vector3(),
      fillPos: new THREE.Vector3(),
      color: new THREE.Color(),
      sunDir: new THREE.Vector3(),
    }),
    []
  );

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const alpha = 1 - Math.exp(-3.2 * dt);
    const target = LIGHTING_PRESETS[lightingPreset];

    skyUniforms.uTime.value = clock.getElapsedTime();
    skyUniforms.uZenith.value.lerp(tmp.color.set(target.skyZenith), alpha);
    skyUniforms.uMid.value.lerp(tmp.color.set(target.skyMid), alpha);
    skyUniforms.uHorizon.value.lerp(tmp.color.set(target.skyHorizon), alpha);
    skyUniforms.uSunColor.value.lerp(tmp.color.set(target.sunDiscColor), alpha);
    skyUniforms.uNightFactor.value = THREE.MathUtils.lerp(
      skyUniforms.uNightFactor.value,
      target.nightFactor,
      alpha
    );
    skyUniforms.uCloudOpacity.value = THREE.MathUtils.lerp(
      skyUniforms.uCloudOpacity.value,
      target.cloudOpacity,
      alpha
    );

    tmp.sunDir.set(...target.sunPos).normalize();
    skyUniforms.uSunDir.value.lerp(tmp.sunDir, alpha).normalize();

    if (sunLightRef.current) {
      tmp.sunPos.set(...target.sunPos);
      sunLightRef.current.position.lerp(tmp.sunPos, alpha);
      sunLightRef.current.color.lerp(tmp.color.set(target.sunColor), alpha);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        target.sunIntensity,
        alpha
      );
    }

    if (fillLightRef.current) {
      tmp.fillPos.set(...target.fillPos);
      fillLightRef.current.position.lerp(tmp.fillPos, alpha);
      fillLightRef.current.color.lerp(tmp.color.set(target.fillColor), alpha);
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        target.fillIntensity,
        alpha
      );
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(tmp.color.set(target.hemiSky), alpha);
      hemiLightRef.current.groundColor.lerp(
        tmp.color.set(target.hemiGround),
        alpha
      );
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        target.hemiIntensity,
        alpha
      );
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        target.ambientIntensity,
        alpha
      );
    }

    if (fogRef.current) {
      fogRef.current.color.lerp(tmp.color.set(target.fogColor), alpha);
      fogRef.current.near = THREE.MathUtils.lerp(
        fogRef.current.near,
        target.fogNear,
        alpha
      );
      fogRef.current.far = THREE.MathUtils.lerp(
        fogRef.current.far,
        target.fogFar,
        alpha
      );
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(fogRef.current.color);
      } else {
        scene.background = fogRef.current.color.clone();
      }
    }

    gl.toneMappingExposure = THREE.MathUtils.lerp(
      gl.toneMappingExposure,
      target.exposure,
      alpha
    );
  });

  return (
    <group name="lighting-rig">
      <fog
        ref={fogRef}
        attach="fog"
        args={[initial.fogColor, initial.fogNear, initial.fogFar]}
      />

      {/* Stylized Sky Dome */}
      <mesh name="sky-dome" scale={[1, 1, 1]}>
        <sphereGeometry args={[180, 32, 24]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          uniforms={skyUniforms}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
        />
      </mesh>

      {/* Primary Sun / Moon directional light with soft 2048x2048 shadows */}
      <directionalLight
        ref={sunLightRef}
        position={initial.sunPos}
        color={initial.sunColor}
        intensity={initial.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={2}
        shadow-camera-far={105}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={2.4}
      />

      {/* Subtle cool/warm fill bounce opposite the sun */}
      <directionalLight
        ref={fillLightRef}
        position={initial.fillPos}
        color={initial.fillColor}
        intensity={initial.fillIntensity}
      />

      {/* Sky / Ground hemisphere bounce */}
      <hemisphereLight
        ref={hemiLightRef}
        args={[initial.hemiSky, initial.hemiGround, initial.hemiIntensity]}
      />

      {/* Minimal ambient floor so deep corners never crush pure black */}
      <ambientLight ref={ambientLightRef} intensity={initial.ambientIntensity} />
    </group>
  );
};
