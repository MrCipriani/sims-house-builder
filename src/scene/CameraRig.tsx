import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useLotStore } from '../store/useLotStore';
import { CameraPreset, LOT_HALF } from '../types/lot';
import { useSceneHover } from './sceneHelpers';

const PRESET_VIEWS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  isometric: {
    position: [22, 20, 22],
    target: [0, 1.2, 0],
  },
  topdown: {
    position: [0.01, 44, 2.5],
    target: [0, 0, 0],
  },
  curb: {
    position: [10, 5.2, 27],
    target: [0, 2.4, -1],
  },
};

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    el.isContentEditable
  );
}

export const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const cameraPreset = useLotStore((s) => s.cameraPreset);
  const cameraActionTick = useLotStore((s) => s.cameraActionTick);
  const { isToolDragging } = useSceneHover();

  const keysRef = useRef<Set<string>>(new Set());
  const transitionRef = useRef<{
    active: boolean;
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
  }>({
    active: false,
    goalPos: new THREE.Vector3(22, 20, 22),
    goalTarget: new THREE.Vector3(0, 1.2, 0),
  });

  // Reusable math temporaries
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const moveVec = useRef(new THREE.Vector3());
  const offsetVec = useRef(new THREE.Vector3());
  const upVec = useRef(new THREE.Vector3(0, 1, 0));

  const lastTickRef = useRef(cameraActionTick);

  // Smooth transition when camera preset or cameraActionTick changes
  useEffect(() => {
    if (cameraActionTick === lastTickRef.current) return;
    lastTickRef.current = cameraActionTick;

    const view = PRESET_VIEWS[cameraPreset] ?? PRESET_VIEWS.isometric;
    transitionRef.current.goalPos.set(...view.position);
    transitionRef.current.goalTarget.set(...view.target);
    transitionRef.current.active = true;
  }, [cameraPreset, cameraActionTick]);

  // Keyboard panning (WASD + Arrows) & Q/E 45-degree snap-rotate
  useEffect(() => {
    const snapRotate = (angleRad: number) => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      const baseTarget = transitionRef.current.active
        ? transitionRef.current.goalTarget
        : ctrl.target;
      const basePos = transitionRef.current.active
        ? transitionRef.current.goalPos
        : camera.position;

      offsetVec.current.copy(basePos).sub(baseTarget);
      offsetVec.current.applyAxisAngle(upVec.current, angleRad);
      transitionRef.current.goalTarget.copy(baseTarget);
      transitionRef.current.goalPos.copy(baseTarget).add(offsetVec.current);
      transitionRef.current.active = true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      const key = e.key.toLowerCase();

      if (key === 'q' && !e.repeat) {
        // Avoid conflicting with App.tsx's E=Eyedropper shortcut; Shift+Q rotates opposite way
        snapRotate(e.shiftKey ? -Math.PI / 4 : Math.PI / 4);
        return;
      }

      if (
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd' ||
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright'
      ) {
        keysRef.current.add(key);
        transitionRef.current.active = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [camera]);

  // Cancel preset lerp when user manually drags/zooms
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      transitionRef.current.active = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    // 1) Smooth preset / snap-rotate transition
    if (transitionRef.current.active) {
      const alpha = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(transitionRef.current.goalPos, alpha);
      ctrl.target.lerp(transitionRef.current.goalTarget, alpha);

      if (
        camera.position.distanceTo(transitionRef.current.goalPos) < 0.04 &&
        ctrl.target.distanceTo(transitionRef.current.goalTarget) < 0.04
      ) {
        camera.position.copy(transitionRef.current.goalPos);
        ctrl.target.copy(transitionRef.current.goalTarget);
        transitionRef.current.active = false;
      }
      ctrl.update();
    }

    // 2) Smooth keyboard pan relative to camera yaw
    const keys = keysRef.current;
    if (keys.size > 0) {
      let forwardInput = 0;
      let rightInput = 0;
      if (keys.has('w') || keys.has('arrowup')) forwardInput += 1;
      if (keys.has('s') || keys.has('arrowdown')) forwardInput -= 1;
      if (keys.has('d') || keys.has('arrowright')) rightInput += 1;
      if (keys.has('a') || keys.has('arrowleft')) rightInput -= 1;

      if (forwardInput !== 0 || rightInput !== 0) {
        camera.getWorldDirection(forwardVec.current);
        forwardVec.current.y = 0;
        if (forwardVec.current.lengthSq() > 1e-6) {
          forwardVec.current.normalize();
        } else {
          forwardVec.current.set(0, 0, -1);
        }
        rightVec.current
          .crossVectors(forwardVec.current, upVec.current)
          .normalize();

        moveVec.current
          .set(0, 0, 0)
          .addScaledVector(forwardVec.current, forwardInput)
          .addScaledVector(rightVec.current, rightInput)
          .normalize();

        const dist = camera.position.distanceTo(ctrl.target);
        const speed = Math.max(8, Math.min(28, dist * 0.65)) * dt;
        moveVec.current.multiplyScalar(speed);

        const nextTargetX = THREE.MathUtils.clamp(
          ctrl.target.x + moveVec.current.x,
          -LOT_HALF - 4,
          LOT_HALF + 4
        );
        const nextTargetZ = THREE.MathUtils.clamp(
          ctrl.target.z + moveVec.current.z,
          -LOT_HALF - 4,
          LOT_HALF + 4
        );
        const dx = nextTargetX - ctrl.target.x;
        const dz = nextTargetZ - ctrl.target.z;

        ctrl.target.x += dx;
        ctrl.target.z += dz;
        camera.position.x += dx;
        camera.position.z += dz;
        ctrl.update();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isToolDragging}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minPolarAngle={0.08}
      minDistance={6}
      maxDistance={68}
      target={[0, 1.2, 0]}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
    />
  );
};
