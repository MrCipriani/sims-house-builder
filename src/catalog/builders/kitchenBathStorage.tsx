import React from 'react';
import { BuilderProps, FourLegs, useMat } from './types';

export function buildKitchenBathStorage(p: BuilderProps): React.ReactNode | null {
  const m = useMat(p);
  const cast = !p.isGhost;
  const recv = !p.isGhost;

  switch (p.item.catalogId) {
    // =======================================================================
    // KITCHEN (7)
    // =======================================================================
    case 'kitchen_cabinet_base':
      return (
        <group>
          {/* Toe kick plinth */}
          <mesh position={[0, 0.05, -0.04]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.98, 0.1, 0.54]} />
            {m({ color: '#2b2d30', roughness: 0.7 })}
          </mesh>
          {/* Main cabinet body */}
          <mesh position={[0, 0.48, -0.01]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.99, 0.76, 0.6]} />
            {m({ color: p.primary, roughness: 0.5 })}
          </mesh>
          {/* Shaker door fronts */}
          {[-0.24, 0.24].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.42, 0.295]} castShadow={cast}>
                <boxGeometry args={[0.44, 0.52, 0.025]} />
                {m({ color: p.primary, roughness: 0.46 })}
              </mesh>
              <mesh position={[x + (i === 0 ? 0.16 : -0.16), 0.56, 0.32]}>
                <cylinderGeometry args={[0.01, 0.01, 0.12, 8]} />
                {m({ color: p.accent, metalness: 0.8, roughness: 0.25 })}
              </mesh>
            </group>
          ))}
          {/* Top drawer */}
          <mesh position={[0, 0.78, 0.295]} castShadow={cast}>
            <boxGeometry args={[0.92, 0.14, 0.025]} />
            {m({ color: p.primary, roughness: 0.46 })}
          </mesh>
          <mesh position={[0, 0.78, 0.32]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.16, 8]} />
            {m({ color: p.accent, metalness: 0.8, roughness: 0.25 })}
          </mesh>
          {/* Countertop slab */}
          <mesh position={[0, 0.89, 0.01]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.0, 0.06, 0.65]} />
            {m({ color: p.secondary, roughness: 0.26 })}
          </mesh>
        </group>
      );

    case 'kitchen_cabinet_corner':
      return (
        <group>
          <mesh position={[0, 0.05, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.94, 0.1, 0.94]} />
            {m({ color: '#2b2d30', roughness: 0.7 })}
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.98, 0.76, 0.98]} />
            {m({ color: p.primary, roughness: 0.5 })}
          </mesh>
          <mesh position={[0, 0.48, 0.495]} castShadow={cast}>
            <boxGeometry args={[0.56, 0.64, 0.025]} />
            {m({ color: p.primary, roughness: 0.46 })}
          </mesh>
          <mesh position={[0.495, 0.48, 0]} castShadow={cast}>
            <boxGeometry args={[0.025, 0.64, 0.56]} />
            {m({ color: p.primary, roughness: 0.46 })}
          </mesh>
          <mesh position={[0, 0.89, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.0, 0.06, 1.0]} />
            {m({ color: p.secondary, roughness: 0.26 })}
          </mesh>
        </group>
      );

    case 'kitchen_cabinet_wall':
      // Wall-mounted: back at local z = 0, protrudes toward +Z
      return (
        <group>
          <mesh position={[0, 0, 0.17]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.99, 0.76, 0.34]} />
            {m({ color: p.primary, roughness: 0.48 })}
          </mesh>
          {/* Crown molding top */}
          <mesh position={[0, 0.39, 0.18]} castShadow={cast}>
            <boxGeometry args={[1.02, 0.04, 0.37]} />
            {m({ color: p.primary, roughness: 0.46 })}
          </mesh>
          {/* Double doors */}
          {[-0.24, 0.24].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0, 0.35]}>
                <boxGeometry args={[0.45, 0.68, 0.025]} />
                {m({ color: p.primary, roughness: 0.46 })}
              </mesh>
              <mesh position={[x + (i === 0 ? 0.16 : -0.16), -0.22, 0.375]}>
                <cylinderGeometry args={[0.01, 0.01, 0.11, 8]} />
                {m({ color: p.secondary, metalness: 0.8, roughness: 0.24 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'kitchen_island':
      return (
        <group>
          {/* Island base cabinet */}
          <mesh position={[0, 0.44, -0.06]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.04, 0.84, 0.76]} />
            {m({ color: p.primary, roughness: 0.5 })}
          </mesh>
          {/* Decorative paneling slats on back */}
          {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
            <mesh key={i} position={[x, 0.44, -0.445]}>
              <boxGeometry args={[0.36, 0.72, 0.02]} />
              {m({ color: p.primary, roughness: 0.48 })}
            </mesh>
          ))}
          {/* Waterfall marble countertop */}
          <mesh position={[0, 0.89, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.2, 0.06, 1.04]} />
            {m({ color: p.secondary, roughness: 0.22 })}
          </mesh>
          {/* Waterfall side legs */}
          {[-1.07, 1.07].map((x, i) => (
            <mesh key={i} position={[x, 0.45, 0]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.06, 0.9, 1.04]} />
              {m({ color: p.secondary, roughness: 0.22 })}
            </mesh>
          ))}
          {/* Brass drawer pulls on front */}
          {[-0.55, 0.55].map((x, i) => (
            <mesh key={i} position={[x, 0.72, 0.34]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 0.24, 8]} />
              {m({ color: p.accent, metalness: 0.82, roughness: 0.24 })}
            </mesh>
          ))}
        </group>
      );

    case 'kitchen_fridge':
      return (
        <group>
          {/* Main cabinet body */}
          <mesh position={[0, 0.96, -0.03]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.9, 1.9, 0.72]} />
            {m({ color: p.secondary, roughness: 0.36 })}
          </mesh>
          {/* Top French doors */}
          {[-0.22, 0.22].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 1.28, 0.35]} castShadow={cast} receiveShadow={recv}>
                <boxGeometry args={[0.42, 1.2, 0.05]} />
                {m({ color: p.primary })}
              </mesh>
              {/* Long vertical door handle */}
              <mesh position={[x + (i === 0 ? 0.16 : -0.16), 1.25, 0.4]} castShadow={cast}>
                <cylinderGeometry args={[0.014, 0.014, 0.52, 10]} />
                {m({ color: p.secondary, metalness: 0.85, roughness: 0.22 })}
              </mesh>
            </group>
          ))}
          {/* Water dispenser recess on left door */}
          <mesh position={[-0.24, 1.22, 0.378]}>
            <boxGeometry args={[0.16, 0.22, 0.015]} />
            {m({ color: '#1e2124', roughness: 0.4 })}
          </mesh>
          {/* Lower freezer drawer */}
          <mesh position={[0, 0.34, 0.35]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.86, 0.62, 0.05]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.56, 0.4]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, 0.48, 10]} />
            {m({ color: p.secondary, metalness: 0.85, roughness: 0.22 })}
          </mesh>
        </group>
      );

    case 'kitchen_stove':
      return (
        <group>
          {/* Range chassis */}
          <mesh position={[0, 0.45, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.88, 0.88, 0.66]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Back control splash guard */}
          <mesh position={[0, 0.96, -0.3]} castShadow={cast}>
            <boxGeometry args={[0.88, 0.16, 0.06]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Dark oven window glass */}
          <mesh position={[0, 0.42, 0.335]}>
            <boxGeometry args={[0.64, 0.38, 0.02]} />
            {m({ color: '#1d2126', roughness: 0.15, metalness: 0.4 })}
          </mesh>
          {/* Oven bar handle */}
          <mesh position={[0, 0.66, 0.37]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, 0.7, 10]} />
            {m({ color: p.accent, metalness: 0.85, roughness: 0.22 })}
          </mesh>
          {/* Control knobs row */}
          {[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
            <mesh key={i} position={[x, 0.8, 0.345]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.03, 12]} />
              {m({ color: p.accent, metalness: 0.82, roughness: 0.24 })}
            </mesh>
          ))}
          {/* 4 cast-iron burners on cooktop */}
          {[
            [-0.22, -0.14],
            [0.22, -0.14],
            [-0.22, 0.14],
            [0.22, 0.14],
          ].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.905, z]} castShadow={cast}>
              <cylinderGeometry args={[0.11, 0.115, 0.028, 16]} />
              {m({ color: p.secondary, roughness: 0.68 })}
            </mesh>
          ))}
        </group>
      );

    case 'kitchen_sink_counter':
      return (
        <group>
          <mesh position={[0, 0.05, -0.04]} castShadow={cast}>
            <boxGeometry args={[0.98, 0.1, 0.54]} />
            {m({ color: '#2b2d30', roughness: 0.7 })}
          </mesh>
          <mesh position={[0, 0.48, -0.01]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.99, 0.76, 0.6]} />
            {m({ color: p.primary, roughness: 0.5 })}
          </mesh>
          {/* Apron farmhouse sink front */}
          <mesh position={[0, 0.76, 0.21]} castShadow={cast}>
            <boxGeometry args={[0.72, 0.24, 0.22]} />
            {m({ color: '#f6f5f2', roughness: 0.18 })}
          </mesh>
          {/* Dark recessed sink basin */}
          <mesh position={[0, 0.885, 0.04]}>
            <boxGeometry args={[0.62, 0.05, 0.42]} />
            {m({ color: '#cfd4d8', roughness: 0.28 })}
          </mesh>
          {/* Countertop slab */}
          <mesh position={[0, 0.89, 0.01]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.0, 0.055, 0.65]} />
            {m({ color: p.secondary, roughness: 0.24 })}
          </mesh>
          {/* Gooseneck faucet */}
          <mesh position={[0, 1.02, -0.2]} castShadow={cast}>
            <cylinderGeometry args={[0.014, 0.018, 0.26, 10]} />
            {m({ color: p.accent, metalness: 0.85, roughness: 0.2 })}
          </mesh>
          <mesh position={[0, 1.15, -0.11]} rotation={[0, Math.PI / 2, 0]} castShadow={cast}>
            <torusGeometry args={[0.09, 0.013, 8, 16, Math.PI]} />
            {m({ color: p.accent, metalness: 0.85, roughness: 0.2 })}
          </mesh>
          {/* Double doors below */}
          {[-0.24, 0.24].map((x, i) => (
            <mesh key={i} position={[x, 0.36, 0.295]}>
              <boxGeometry args={[0.44, 0.48, 0.025]} />
              {m({ color: p.primary, roughness: 0.46 })}
            </mesh>
          ))}
        </group>
      );

    // =======================================================================
    // BATHROOM (5)
    // =======================================================================
    case 'bath_soaking_tub':
      return (
        <group>
          {/* Sculpted oval outer tub shell */}
          <mesh position={[0, 0.3, 0]} scale={[1.0, 1.0, 0.52]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.84, 0.72, 0.58, 32]} />
            {m({ color: p.primary, roughness: 0.16 })}
          </mesh>
          {/* Inner glossy basin surface / water */}
          <mesh position={[0, 0.51, 0]} scale={[1.0, 1.0, 0.48]}>
            <cylinderGeometry args={[0.74, 0.68, 0.18, 28]} />
            {m({ color: p.accent, roughness: 0.08, transparent: true, opacity: 0.82 })}
          </mesh>
          {/* Rim bevel */}
          <mesh position={[0, 0.59, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.5, 1.0]} castShadow={cast}>
            <torusGeometry args={[0.79, 0.045, 12, 32]} />
            {m({ color: p.primary, roughness: 0.16 })}
          </mesh>
          {/* Floor-mounted gooseneck tub filler */}
          <mesh position={[0, 0.46, -0.46]} castShadow={cast}>
            <cylinderGeometry args={[0.02, 0.028, 0.92, 10]} />
            {m({ color: p.secondary, metalness: 0.85, roughness: 0.22 })}
          </mesh>
          <mesh position={[0, 0.92, -0.36]} rotation={[0, Math.PI / 2, 0]} castShadow={cast}>
            <torusGeometry args={[0.1, 0.016, 8, 16, Math.PI]} />
            {m({ color: p.secondary, metalness: 0.85, roughness: 0.22 })}
          </mesh>
        </group>
      );

    case 'bath_walkin_shower':
      return (
        <group>
          {/* Stone shower pan base */}
          <mesh position={[0, 0.04, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.14, 0.08, 1.14]} />
            {m({ color: p.accent, roughness: 0.52 })}
          </mesh>
          {/* Corner floor drain */}
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[0.16, 0.01, 0.16]} />
            {m({ color: p.primary, metalness: 0.75, roughness: 0.3 })}
          </mesh>
          {/* Back corner metal posts */}
          <mesh position={[-0.55, 1.08, -0.55]} castShadow={cast}>
            <boxGeometry args={[0.04, 2.08, 0.04]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          <mesh position={[0.55, 1.08, 0.55]} castShadow={cast}>
            <boxGeometry args={[0.04, 2.08, 0.04]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          <mesh position={[0.55, 1.08, -0.55]} castShadow={cast}>
            <boxGeometry args={[0.04, 2.08, 0.04]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          {/* Glass walls */}
          <mesh position={[0.55, 1.08, 0]}>
            <boxGeometry args={[0.02, 2.04, 1.1]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.15 })}
          </mesh>
          <mesh position={[0, 1.08, 0.55]}>
            <boxGeometry args={[1.1, 2.04, 0.02]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.15 })}
          </mesh>
          {/* Top metal header frame */}
          <mesh position={[0.55, 2.1, 0]}>
            <boxGeometry args={[0.045, 0.045, 1.14]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          <mesh position={[0, 2.1, 0.55]}>
            <boxGeometry args={[1.14, 0.045, 0.045]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          {/* Rainfall showerhead & pipe */}
          <mesh position={[-0.45, 1.98, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.4, 8]} />
            {m({ color: p.primary, metalness: 0.85, roughness: 0.2 })}
          </mesh>
          <mesh position={[-0.25, 1.95, 0]}>
            <cylinderGeometry args={[0.13, 0.14, 0.028, 20]} />
            {m({ color: p.primary, metalness: 0.85, roughness: 0.2 })}
          </mesh>
        </group>
      );

    case 'bath_vanity_sink':
      return (
        <group>
          <FourLegs p={p} w={0.9} d={0.46} h={0.18} rTop={0.025} rBot={0.018} color={p.primary} inset={0.05} />
          {/* Cabinet body */}
          <mesh position={[0, 0.5, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.96, 0.64, 0.52]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Drawer panels */}
          {[-0.23, 0.23].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.5, 0.265]}>
                <boxGeometry args={[0.42, 0.54, 0.025]} />
                {m({ color: p.primary })}
              </mesh>
              <mesh position={[x + (i === 0 ? 0.14 : -0.14), 0.64, 0.29]}>
                <sphereGeometry args={[0.018, 8, 8]} />
                {m({ color: p.accent, metalness: 0.82, roughness: 0.24 })}
              </mesh>
            </group>
          ))}
          {/* Marble vanity top */}
          <mesh position={[0, 0.84, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.0, 0.05, 0.56]} />
            {m({ color: p.secondary, roughness: 0.2 })}
          </mesh>
          {/* Vessel basin */}
          <mesh position={[0, 0.91, 0.02]} castShadow={cast}>
            <cylinderGeometry args={[0.21, 0.17, 0.11, 20]} />
            {m({ color: '#f6f5f2', roughness: 0.15 })}
          </mesh>
          {/* Faucet */}
          <mesh position={[0, 0.98, -0.18]} castShadow={cast}>
            <cylinderGeometry args={[0.014, 0.018, 0.24, 10]} />
            {m({ color: p.accent, metalness: 0.85, roughness: 0.2 })}
          </mesh>
          <mesh position={[0, 1.08, -0.11]} rotation={[0.6, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.14, 8]} />
            {m({ color: p.accent, metalness: 0.85, roughness: 0.2 })}
          </mesh>
        </group>
      );

    case 'bath_toilet':
      return (
        <group>
          {/* Pedestal foot */}
          <mesh position={[0, 0.18, 0.06]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.14, 0.18, 0.36, 18]} />
            {m({ color: p.primary, roughness: 0.16 })}
          </mesh>
          {/* Sculpted bowl */}
          <mesh position={[0, 0.36, 0.1]} scale={[0.92, 0.65, 1.2]} castShadow={cast} receiveShadow={recv}>
            <sphereGeometry args={[0.21, 20, 14]} />
            {m({ color: p.primary, roughness: 0.16 })}
          </mesh>
          {/* Seat lid */}
          <mesh position={[0, 0.44, 0.1]} scale={[0.95, 1, 1.22]} castShadow={cast}>
            <cylinderGeometry args={[0.19, 0.19, 0.035, 20]} />
            {m({ color: p.primary, roughness: 0.2 })}
          </mesh>
          {/* Rear cistern tank */}
          <mesh position={[0, 0.54, -0.2]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.38, 0.44, 0.2]} />
            {m({ color: p.primary, roughness: 0.16 })}
          </mesh>
          {/* Flush button */}
          <mesh position={[0, 0.77, -0.2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.02, 12]} />
            {m({ color: p.secondary, metalness: 0.85, roughness: 0.2 })}
          </mesh>
        </group>
      );

    case 'bath_towel_rack':
      // Wall-mounted: back at local z = 0
      return (
        <group>
          {/* Left & right vertical rails */}
          {[-0.27, 0.27].map((x, i) => (
            <mesh key={i} position={[x, 0, 0.08]} castShadow={cast}>
              <cylinderGeometry args={[0.016, 0.016, 0.88, 10]} />
              {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
            </mesh>
          ))}
          {/* Horizontal heated bars */}
          {[-0.32, -0.16, 0, 0.16, 0.32].map((y, i) => (
            <mesh key={i} position={[0, y, 0.08]} rotation={[0, 0, Math.PI / 2]} castShadow={cast}>
              <cylinderGeometry args={[0.012, 0.012, 0.54, 10]} />
              {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
            </mesh>
          ))}
          {/* Draped plush towel */}
          <mesh position={[0, 0.04, 0.105]} castShadow={cast}>
            <boxGeometry args={[0.38, 0.38, 0.05]} />
            {m({ color: p.secondary, roughness: 0.94 })}
          </mesh>
        </group>
      );

    // =======================================================================
    // STORAGE (5)
    // =======================================================================
    case 'storage_bookshelf': {
      const bookColors = [p.accent, '#c9785a', '#4f7a68', '#d4a654', '#e3d8c8', '#3c546e'];
      return (
        <group>
          {/* Side vertical panels */}
          {[-0.47, 0.47].map((x, i) => (
            <mesh key={i} position={[x, 1.04, 0]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.045, 2.08, 0.36]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
          {/* Back panel */}
          <mesh position={[0, 1.04, -0.16]} receiveShadow={recv}>
            <boxGeometry args={[0.92, 2.04, 0.025]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* 6 shelves + colorful books */}
          {[0.08, 0.46, 0.84, 1.22, 1.6, 2.04].map((y, s) => (
            <group key={s}>
              <mesh position={[0, y, 0]} castShadow={cast} receiveShadow={recv}>
                <boxGeometry args={[0.94, 0.036, 0.35]} />
                {m({ color: p.primary })}
              </mesh>
              {s < 5 && (
                <group>
                  {[0, 1, 2, 3, 4].map((b) => {
                    const bx = -0.34 + b * 0.12 + (s % 2) * 0.08;
                    const bh = 0.22 + ((b + s) % 3) * 0.045;
                    return (
                      <mesh key={b} position={[bx, y + bh / 2 + 0.018, 0.02]} castShadow={cast}>
                        <boxGeometry args={[0.065, bh, 0.22]} />
                        {m({ color: bookColors[(b + s * 2) % bookColors.length], roughness: 0.78 })}
                      </mesh>
                    );
                  })}
                </group>
              )}
            </group>
          ))}
        </group>
      );
    }

    case 'storage_media_console':
      return (
        <group>
          <FourLegs p={p} w={1.74} d={0.34} h={0.18} rTop={0.022} rBot={0.015} color={p.accent} inset={0.06} />
          {/* Main credenza body */}
          <mesh position={[0, 0.37, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.88, 0.38, 0.44]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Side cabinet doors */}
          {[-0.6, 0.6].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.37, 0.225]}>
                <boxGeometry args={[0.62, 0.32, 0.02]} />
                {m({ color: p.secondary })}
              </mesh>
              <mesh position={[x + (i === 0 ? 0.2 : -0.2), 0.37, 0.25]}>
                <sphereGeometry args={[0.018, 8, 8]} />
                {m({ color: p.accent, metalness: 0.85, roughness: 0.24 })}
              </mesh>
            </group>
          ))}
          {/* Center open shelf */}
          <mesh position={[0, 0.37, 0.2]}>
            <boxGeometry args={[0.52, 0.28, 0.06]} />
            {m({ color: '#24272b', roughness: 0.7 })}
          </mesh>
          <mesh position={[0, 0.37, 0.215]}>
            <boxGeometry args={[0.52, 0.025, 0.08]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'storage_nightstand':
      return (
        <group>
          <FourLegs p={p} w={0.44} d={0.34} h={0.18} rTop={0.02} rBot={0.013} color={p.primary} inset={0.04} />
          <mesh position={[0, 0.37, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.52, 0.38, 0.42]} />
            {m({ color: p.primary })}
          </mesh>
          {[0.28, 0.46].map((y, i) => (
            <group key={i}>
              <mesh position={[0, y, 0.215]}>
                <boxGeometry args={[0.45, 0.145, 0.02]} />
                {m({ color: p.primary })}
              </mesh>
              <mesh position={[0, y, 0.238]}>
                <sphereGeometry args={[0.016, 8, 8]} />
                {m({ color: p.secondary, metalness: 0.82, roughness: 0.24 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'storage_dresser':
      return (
        <group>
          <FourLegs p={p} w={1.36} d={0.38} h={0.16} rTop={0.025} rBot={0.018} color={p.primary} inset={0.06} />
          <mesh position={[0, 0.5, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.48, 0.68, 0.48]} />
            {m({ color: p.primary })}
          </mesh>
          {/* 3 rows × 2 columns drawers */}
          {[-0.36, 0.36].map((x, c) =>
            [0.29, 0.5, 0.71].map((y, r) => (
              <group key={`${c}-${r}`}>
                <mesh position={[x, y, 0.245]}>
                  <boxGeometry args={[0.66, 0.18, 0.022]} />
                  {m({ color: p.primary })}
                </mesh>
                <mesh position={[x, y, 0.27]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
                  {m({ color: p.secondary, metalness: 0.82, roughness: 0.24 })}
                </mesh>
              </group>
            ))
          )}
        </group>
      );

    case 'storage_wardrobe':
      return (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow={cast}>
            <boxGeometry args={[1.22, 0.16, 0.56]} />
            {m({ color: p.secondary })}
          </mesh>
          <mesh position={[0, 1.12, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.24, 1.94, 0.58]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Crown molding */}
          <mesh position={[0, 2.11, 0.01]} castShadow={cast}>
            <boxGeometry args={[1.3, 0.08, 0.62]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Double paneled doors */}
          {[-0.3, 0.3].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 1.12, 0.298]}>
                <boxGeometry args={[0.56, 1.78, 0.028]} />
                {m({ color: p.primary })}
              </mesh>
              <mesh position={[x + (i === 0 ? 0.2 : -0.2), 1.08, 0.33]}>
                <cylinderGeometry args={[0.012, 0.012, 0.28, 8]} />
                {m({ color: p.accent, metalness: 0.85, roughness: 0.24 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    default:
      return null;
  }
}
