import React from 'react';
import { BuilderProps, FourLegs, useMat } from './types';

export function buildSeatingTablesBeds(p: BuilderProps): React.ReactNode | null {
  const m = useMat(p);
  const cast = !p.isGhost;
  const recv = !p.isGhost;

  switch (p.item.catalogId) {
    // =======================================================================
    // SEATING (7)
    // =======================================================================
    case 'sofa_sectional':
      return (
        <group>
          {/* Main legs */}
          <FourLegs p={p} w={2.72} d={0.9} h={0.12} color={p.secondary} inset={0.1} />
          <FourLegs p={p} w={0.92} d={0.85} h={0.12} color={p.secondary} inset={0.1} />
          {/* Main base frame (shifts back to align nicely in footprint) */}
          <mesh position={[0, 0.2, -0.44]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.76, 0.18, 0.92]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Chaise base on +X side */}
          <mesh position={[0.92, 0.2, 0.44]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.92, 0.18, 0.88]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Seat cushions */}
          {[-0.88, 0, 0.88].map((x, i) => (
            <mesh key={i} position={[x, 0.36, -0.4]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.85, 0.16, 0.8]} />
              {m({ color: p.primary, roughness: 0.92 })}
            </mesh>
          ))}
          {/* Chaise cushion */}
          <mesh position={[0.92, 0.36, 0.42]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.88, 0.16, 0.92]} />
            {m({ color: p.primary, roughness: 0.92 })}
          </mesh>
          {/* Backrest shell */}
          <mesh position={[0, 0.56, -0.82]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.76, 0.56, 0.18]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Back cushions */}
          {[-0.88, 0, 0.88].map((x, i) => (
            <mesh key={i} position={[x, 0.62, -0.66]} rotation={[-0.12, 0, 0]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.82, 0.42, 0.18]} />
              {m({ color: p.primary, roughness: 0.94 })}
            </mesh>
          ))}
          {/* Armrests */}
          <mesh position={[-1.3, 0.46, -0.42]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.18, 0.36, 0.88]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[1.3, 0.46, -0.42]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.18, 0.36, 0.88]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Throw pillows */}
          <mesh position={[-1.02, 0.58, -0.48]} rotation={[-0.15, 0.35, 0.12]} castShadow={cast}>
            <boxGeometry args={[0.34, 0.34, 0.11]} />
            {m({ color: p.accent, roughness: 0.92 })}
          </mesh>
          <mesh position={[1.02, 0.58, -0.48]} rotation={[-0.15, -0.35, -0.12]} castShadow={cast}>
            <boxGeometry args={[0.34, 0.34, 0.11]} />
            {m({ color: p.accent, roughness: 0.92 })}
          </mesh>
        </group>
      );

    case 'sofa_midcentury':
      return (
        <group>
          <FourLegs p={p} w={1.96} d={0.78} h={0.18} color={p.secondary} inset={0.12} />
          {/* Wooden plinth rail */}
          <mesh position={[0, 0.2, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.02, 0.06, 0.84]} />
            {m({ color: p.secondary, roughness: 0.5 })}
          </mesh>
          {/* Seat cushions */}
          {[-0.46, 0.46].map((x, i) => (
            <mesh key={i} position={[x, 0.32, 0.04]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.9, 0.18, 0.72]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
          {/* Tufted backrest */}
          <mesh position={[0, 0.58, -0.3]} rotation={[-0.12, 0, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.92, 0.46, 0.2]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Button tuft dimples */}
          {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
            <mesh key={i} position={[x, 0.6, -0.19]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              {m({ color: p.secondary, roughness: 0.8 })}
            </mesh>
          ))}
          {/* Sleek armrests */}
          <mesh position={[-0.96, 0.44, -0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.14, 0.36, 0.78]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0.96, 0.44, -0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.14, 0.36, 0.78]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Accent bolster pillow */}
          <mesh position={[-0.72, 0.48, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.08, 0.08, 0.42, 12]} />
            {m({ color: p.accent, roughness: 0.9 })}
          </mesh>
        </group>
      );

    case 'armchair_accent':
      return (
        <group>
          <FourLegs p={p} w={0.7} d={0.7} h={0.22} color={p.secondary} inset={0.08} />
          <mesh position={[0, 0.3, 0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.74, 0.16, 0.72]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.58, -0.26]} rotation={[-0.18, 0, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.72, 0.5, 0.16]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[-0.36, 0.46, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.12, 0.28, 0.68]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0.36, 0.46, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.12, 0.28, 0.68]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Lumbar pillow */}
          <mesh position={[0, 0.46, -0.09]} rotation={[-0.2, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.42, 0.22, 0.1]} />
            {m({ color: p.accent, roughness: 0.9 })}
          </mesh>
        </group>
      );

    case 'ottoman_velvet':
      return (
        <group>
          {/* Gold base ring */}
          <mesh position={[0, 0.04, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.34, 0.34, 0.08, 24]} />
            {m({ color: p.secondary, metalness: 0.75, roughness: 0.28 })}
          </mesh>
          {/* Plush drum body */}
          <mesh position={[0, 0.24, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.36, 0.35, 0.32, 24]} />
            {m({ color: p.primary, roughness: 0.85 })}
          </mesh>
          {/* Tufted rounded top */}
          <mesh position={[0, 0.4, 0]} scale={[1, 0.22, 1]} castShadow={cast} receiveShadow={recv}>
            <sphereGeometry args={[0.35, 24, 12]} />
            {m({ color: p.primary, roughness: 0.85 })}
          </mesh>
          <mesh position={[0, 0.47, 0]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            {m({ color: p.secondary, metalness: 0.6, roughness: 0.3 })}
          </mesh>
        </group>
      );

    case 'chair_dining':
      return (
        <group>
          <FourLegs p={p} w={0.46} d={0.46} h={0.43} rTop={0.02} rBot={0.014} color={p.primary} inset={0.04} />
          {/* Woven seat pad */}
          <mesh position={[0, 0.44, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.46, 0.045, 0.46]} />
            {m({ color: p.secondary, roughness: 0.88 })}
          </mesh>
          {/* Curved wishbone back posts */}
          <mesh position={[-0.2, 0.63, -0.2]} rotation={[-0.12, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.016, 0.018, 0.4, 8]} />
            {m({ color: p.primary, roughness: 0.55 })}
          </mesh>
          <mesh position={[0.2, 0.63, -0.2]} rotation={[-0.12, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.016, 0.018, 0.4, 8]} />
            {m({ color: p.primary, roughness: 0.55 })}
          </mesh>
          {/* Top curved rail */}
          <mesh position={[0, 0.8, -0.18]} rotation={[Math.PI / 2, 0, Math.PI]} castShadow={cast}>
            <torusGeometry args={[0.23, 0.02, 8, 18, Math.PI]} />
            {m({ color: p.primary, roughness: 0.55 })}
          </mesh>
          {/* Center wishbone slat */}
          <mesh position={[0, 0.63, -0.22]} rotation={[-0.12, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.045, 0.34, 0.02]} />
            {m({ color: p.primary, roughness: 0.55 })}
          </mesh>
        </group>
      );

    case 'stool_bar':
      return (
        <group>
          <FourLegs p={p} w={0.38} d={0.38} h={0.68} rTop={0.016} rBot={0.012} color={p.secondary} inset={0.03} />
          {/* Footrest ring */}
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
            <torusGeometry args={[0.19, 0.012, 8, 20]} />
            {m({ color: p.secondary, metalness: 0.55, roughness: 0.35 })}
          </mesh>
          {/* Cushioned round seat */}
          <mesh position={[0, 0.7, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.19, 0.18, 0.065, 20]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Low backrest rim */}
          <mesh position={[0, 0.8, -0.16]} rotation={[0, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.3, 0.09, 0.05]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'chair_office':
      return (
        <group>
          {/* 5-star caster base */}
          <mesh position={[0, 0.22, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.032, 0.032, 0.34, 12]} />
            {m({ color: p.secondary, metalness: 0.75, roughness: 0.25 })}
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => {
            const ang = (i / 5) * Math.PI * 2;
            return (
              <group key={i} rotation={[0, ang, 0]}>
                <mesh position={[0.15, 0.07, 0]} rotation={[0, 0, 0.12]} castShadow={cast}>
                  <boxGeometry args={[0.3, 0.025, 0.032]} />
                  {m({ color: p.secondary, metalness: 0.75, roughness: 0.25 })}
                </mesh>
                <mesh position={[0.28, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.03, 0.03, 0.024, 10]} />
                  {m({ color: '#222428', roughness: 0.6 })}
                </mesh>
              </group>
            );
          })}
          {/* Seat cushion */}
          <mesh position={[0, 0.44, 0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.5, 0.08, 0.48]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Ergonomic backrest */}
          <mesh position={[0, 0.76, -0.22]} rotation={[-0.1, 0, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.46, 0.56, 0.07]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Headrest */}
          <mesh position={[0, 1.07, -0.24]} castShadow={cast}>
            <boxGeometry args={[0.26, 0.12, 0.06]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Armrests */}
          {[-0.27, 0.27].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.54, -0.02]} castShadow={cast}>
                <boxGeometry args={[0.03, 0.2, 0.04]} />
                {m({ color: p.secondary, metalness: 0.6, roughness: 0.3 })}
              </mesh>
              <mesh position={[x, 0.64, 0.02]} castShadow={cast}>
                <boxGeometry args={[0.065, 0.028, 0.28]} />
                {m({ color: '#25282c', roughness: 0.5 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    // =======================================================================
    // TABLES (6)
    // =======================================================================
    case 'table_coffee_glass':
      return (
        <group>
          <FourLegs p={p} w={1.18} d={0.64} h={0.39} rTop={0.018} rBot={0.016} color={p.primary} inset={0.05} />
          {/* Metal perimeter frame */}
          <mesh position={[0, 0.39, -0.29]} castShadow={cast}>
            <boxGeometry args={[1.18, 0.028, 0.028]} />
            {m({ color: p.primary, metalness: 0.78, roughness: 0.24 })}
          </mesh>
          <mesh position={[0, 0.39, 0.29]} castShadow={cast}>
            <boxGeometry args={[1.18, 0.028, 0.028]} />
            {m({ color: p.primary, metalness: 0.78, roughness: 0.24 })}
          </mesh>
          <mesh position={[-0.58, 0.39, 0]} castShadow={cast}>
            <boxGeometry args={[0.028, 0.028, 0.6]} />
            {m({ color: p.primary, metalness: 0.78, roughness: 0.24 })}
          </mesh>
          <mesh position={[0.58, 0.39, 0]} castShadow={cast}>
            <boxGeometry args={[0.028, 0.028, 0.6]} />
            {m({ color: p.primary, metalness: 0.78, roughness: 0.24 })}
          </mesh>
          {/* Tempered glass top */}
          <mesh position={[0, 0.408, 0]} receiveShadow={recv}>
            <boxGeometry args={[1.18, 0.022, 0.62]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.1 })}
          </mesh>
          {/* Lower shelf */}
          <mesh position={[0, 0.14, 0]} receiveShadow={recv}>
            <boxGeometry args={[1.1, 0.018, 0.54]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.35, roughness: 0.1 })}
          </mesh>
        </group>
      );

    case 'table_coffee_wood':
      return (
        <group>
          <FourLegs p={p} w={1.16} d={0.62} h={0.36} rTop={0.03} rBot={0.02} color={p.secondary} inset={0.08} />
          {/* Lower slatted shelf */}
          <mesh position={[0, 0.15, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.08, 0.028, 0.52]} />
            {m({ color: p.secondary, roughness: 0.6 })}
          </mesh>
          {/* Thick wood tabletop */}
          <mesh position={[0, 0.39, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.26, 0.06, 0.72]} />
            {m({ color: p.primary, roughness: 0.55 })}
          </mesh>
        </group>
      );

    case 'table_dining_rect':
      return (
        <group>
          <FourLegs p={p} w={1.82} d={0.86} h={0.7} rTop={0.038} rBot={0.025} color={p.secondary} inset={0.08} />
          {/* Apron rails */}
          <mesh position={[0, 0.68, 0]} castShadow={cast}>
            <boxGeometry args={[1.76, 0.07, 0.78]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Tabletop */}
          <mesh position={[0, 0.735, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.98, 0.05, 0.98]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'table_dining_round':
      return (
        <group>
          {/* Weighted pedestal base */}
          <mesh position={[0, 0.03, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.36, 0.4, 0.06, 24]} />
            {m({ color: p.secondary, roughness: 0.4 })}
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.07, 0.11, 0.68, 16]} />
            {m({ color: p.secondary, roughness: 0.4 })}
          </mesh>
          {/* Round tabletop */}
          <mesh position={[0, 0.735, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.62, 0.6, 0.05, 28]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'table_end_side':
      return (
        <group>
          <FourLegs p={p} w={0.38} d={0.38} h={0.51} rTop={0.018} rBot={0.012} color={p.secondary} inset={0.04} />
          <mesh position={[0, 0.535, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.26, 0.25, 0.045, 24]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'desk_study':
      return (
        <group>
          {/* Sleek trestle legs */}
          <FourLegs p={p} w={1.36} d={0.58} h={0.69} rTop={0.022} rBot={0.015} color={p.secondary} inset={0.06} />
          {/* Drawer unit on right */}
          <mesh position={[0.42, 0.65, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.48, 0.12, 0.64]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Left slim drawer */}
          <mesh position={[-0.25, 0.66, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.8, 0.08, 0.62]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Pull knobs */}
          <mesh position={[0.42, 0.65, 0.33]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            {m({ color: '#c8a65a', metalness: 0.8, roughness: 0.25 })}
          </mesh>
          {/* Desk surface */}
          <mesh position={[0, 0.725, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.48, 0.048, 0.7]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    // =======================================================================
    // BEDS (3)
    // =======================================================================
    case 'bed_king_platform':
      return (
        <group>
          {/* Low platform frame */}
          <mesh position={[0, 0.16, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.08, 0.22, 2.22]} />
            {m({ color: p.primary, roughness: 0.56 })}
          </mesh>
          {/* Short wood feet */}
          <FourLegs p={p} w={1.9} d={2.0} h={0.08} rTop={0.04} rBot={0.03} color={p.primary} inset={0.08} />
          {/* Tall wood headboard */}
          <mesh position={[0, 0.62, -1.04]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.12, 0.88, 0.1]} />
            {m({ color: p.primary, roughness: 0.54 })}
          </mesh>
          {/* Mattress */}
          <mesh position={[0, 0.38, 0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.92, 0.24, 2.02]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          {/* Folded duvet cover */}
          <mesh position={[0, 0.44, 0.34]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.96, 0.2, 1.38]} />
            {m({ color: p.secondary, roughness: 0.94 })}
          </mesh>
          {/* Accent throw blanket at foot */}
          <mesh position={[0, 0.47, 0.74]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[2.0, 0.18, 0.52]} />
            {m({ color: p.accent, roughness: 0.92 })}
          </mesh>
          {/* Four plush pillows */}
          {[-0.46, 0.46].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.58, -0.78]} rotation={[-0.25, 0, 0]} castShadow={cast}>
                <boxGeometry args={[0.72, 0.16, 0.42]} />
                {m({ color: '#f7f5f0', roughness: 0.92 })}
              </mesh>
              <mesh position={[x, 0.57, -0.54]} rotation={[-0.35, 0, 0]} castShadow={cast}>
                <boxGeometry args={[0.42, 0.16, 0.28]} />
                {m({ color: p.accent, roughness: 0.92 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'bed_queen_upholstered':
      return (
        <group>
          <FourLegs p={p} w={1.6} d={2.0} h={0.12} rTop={0.03} rBot={0.02} color="#614029" inset={0.08} />
          {/* Upholstered bed frame */}
          <mesh position={[0, 0.22, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.72, 0.24, 2.14]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
          {/* Curved tall tufted headboard */}
          <mesh position={[0, 0.74, -1.0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.76, 0.96, 0.14]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 1.22, -1.0]} scale={[1, 0.18, 0.6]} castShadow={cast}>
            <cylinderGeometry args={[0.88, 0.88, 0.2, 24]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
          {/* Mattress & quilt */}
          <mesh position={[0, 0.44, 0.04]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.6, 0.24, 1.98]} />
            {m({ color: p.secondary, roughness: 0.92 })}
          </mesh>
          <mesh position={[0, 0.49, 0.36]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.64, 0.2, 1.32]} />
            {m({ color: p.accent, roughness: 0.94 })}
          </mesh>
          {/* Pillows */}
          {[-0.38, 0.38].map((x, i) => (
            <mesh key={i} position={[x, 0.62, -0.72]} rotation={[-0.22, 0, 0]} castShadow={cast}>
              <boxGeometry args={[0.62, 0.18, 0.4]} />
              {m({ color: p.secondary, roughness: 0.92 })}
            </mesh>
          ))}
        </group>
      );

    case 'bed_kids_twin':
      return (
        <group>
          {/* Bed posts */}
          <FourLegs p={p} w={1.06} d={1.96} h={0.76} rTop={0.032} rBot={0.032} color={p.primary} inset={0.03} />
          {/* Headboard & footboard */}
          <mesh position={[0, 0.72, -0.95]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.08, 0.48, 0.06]} />
            {m({ color: p.primary, roughness: 0.65 })}
          </mesh>
          <mesh position={[0, 0.56, 0.95]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.08, 0.3, 0.06]} />
            {m({ color: p.primary, roughness: 0.65 })}
          </mesh>
          {/* Frame box */}
          <mesh position={[0, 0.28, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.08, 0.18, 1.92]} />
            {m({ color: p.primary, roughness: 0.65 })}
          </mesh>
          {/* Mattress & colorful blanket */}
          <mesh position={[0, 0.44, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.0, 0.18, 1.84]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 0.48, 0.26]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.02, 0.16, 1.24]} />
            {m({ color: p.accent, roughness: 0.9 })}
          </mesh>
          {/* Single cozy pillow */}
          <mesh position={[0, 0.58, -0.68]} rotation={[-0.2, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.66, 0.14, 0.36]} />
            {m({ color: '#f7f5f0', roughness: 0.92 })}
          </mesh>
        </group>
      );

    default:
      return null;
  }
}
