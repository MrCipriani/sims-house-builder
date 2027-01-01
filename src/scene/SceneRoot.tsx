import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { SelectedEntity } from '../types/lot';
import { SceneHoverContext } from './sceneHelpers';
import { LightingRig } from './LightingRig';
import { CameraRig } from './CameraRig';
import { TerrainSystem } from './TerrainSystem';
import { PoolSystem } from './PoolSystem';
import { FloorSystem } from './FloorSystem';
import { WallSystem } from './WallSystem';
import { StairSystem } from './StairSystem';
import { RoofSystem } from './RoofSystem';
import { ItemLayer } from './ItemLayer';
import { InteractionLayer } from './InteractionLayer';

const ScreenshotHandler: React.FC = () => {
  const screenshotTrigger = useLotStore((s) => s.screenshotTrigger);
  const lotName = useLotStore((s) => s.lot.name);
  const { gl, scene, camera } = useThree();
  const prevTriggerRef = useRef(screenshotTrigger);

  useEffect(() => {
    if (screenshotTrigger === prevTriggerRef.current) return;
    prevTriggerRef.current = screenshotTrigger;

    try {
      gl.render(scene, camera);
      const dataUrl = gl.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      const safeName = (lotName || 'sims-house')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.download = `${safeName || 'sims-house'}-${Date.now()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to capture screenshot:', err);
    }
  }, [screenshotTrigger, gl, scene, camera, lotName]);

  return null;
};

export const SceneRoot: React.FC = () => {
  const [hoveredEntity, setHoveredEntity] = useState<SelectedEntity | null>(null);
  const [isToolDragging, setIsToolDragging] = useState(false);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);

  return (
    <SceneHoverContext.Provider
      value={{
        hoveredEntity,
        setHoveredEntity,
        isToolDragging,
        setIsToolDragging,
        draggingItemId,
        setDraggingItemId,
      }}
    >
      <div
        className="w-full h-full relative select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <Canvas
          shadows="soft"
          dpr={[1, 2]}
          camera={{ position: [22, 20, 22], fov: 42, near: 0.1, far: 300 }}
          gl={{
            preserveDrawingBuffer: true,
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
        >
          <LightingRig />
          <CameraRig />
          <ScreenshotHandler />
          <TerrainSystem />
          <PoolSystem />
          <FloorSystem />
          <WallSystem />
          <StairSystem />
          <RoofSystem />
          <ItemLayer />
          <InteractionLayer />
        </Canvas>
      </div>
    </SceneHoverContext.Provider>
  );
};

export default SceneRoot;
