import React from 'react';
import { BuilderProps, FourLegs, useMat } from './types';

export function buildPlantsOutdoorPool(p: BuilderProps): React.ReactNode | null {
  const m = useMat(p);
  const cast = !p.isGhost;
  const recv = !p.isGhost;
  const glow = p.lightActive && !p.isGhost;

  switch (p.item.catalogId) {
    // =======================================================================
    // PLANTS & LANDSCAPING (11)
    // =======================================================================
    case 'plant_monstera':
      return (
        <group>
          {/* Tapered ceramic pot */}
          <mesh position={[0, 0.2, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.2, 0.14, 0.4, 18]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Soil disc */}
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.03, 16]} />
            {m({ color: '#473425', roughness: 0.96 })}
          </mesh>
          {/* Broad layered tropical leaves */}
          {[
            [0.0, 0.72, 0.16, 0.55, 0, 0, p.secondary],
            [-0.18, 0.68, -0.06, 0.3, 1.4, 0.4, p.accent],
            [0.18, 0.76, 0.02, 0.2, -1.5, -0.35, p.secondary],
            [0.04, 0.92, -0.14, -0.45, 0.2, 0.1, p.secondary],
            [-0.12, 0.88, 0.14, 0.38, 0.6, 0.2, p.accent],
            [0.14, 0.96, -0.04, -0.25, -0.7, -0.2, p.secondary],
          ].map(([x, y, z, rx, ry, rz, col], i) => (
            <group key={i} position={[x as number, y as number, z as number]} rotation={[rx as number, ry as number, rz as number]}>
              <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[0.008, 0.012, 0.34, 6]} />
                {m({ color: '#33613c', roughness: 0.8 })}
              </mesh>
              <mesh scale={[1, 0.18, 1.25]} castShadow={cast}>
                <sphereGeometry args={[0.19, 12, 10]} />
                {m({ color: col as string, roughness: 0.68 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'plant_fiddle_leaf':
      return (
        <group>
          <mesh position={[0, 0.24, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.22, 0.16, 0.48, 20]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.47, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 18]} />
            {m({ color: '#473425', roughness: 0.96 })}
          </mesh>
          {/* Trunk & branches */}
          <mesh position={[0, 0.95, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.025, 0.042, 1.0, 10]} />
            {m({ color: p.accent, roughness: 0.85 })}
          </mesh>
          {/* Lush clustered canopy */}
          {[
            [0, 1.52, 0, 0.28],
            [-0.18, 1.38, 0.12, 0.21],
            [0.2, 1.42, -0.08, 0.22],
            [0.08, 1.66, 0.12, 0.2],
            [-0.12, 1.28, -0.14, 0.18],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow={cast}>
              <dodecahedronGeometry args={[r, 1]} />
              {m({ color: p.secondary, roughness: 0.72 })}
            </mesh>
          ))}
        </group>
      );

    case 'plant_snake':
      return (
        <group>
          {/* Mid-century wood stand legs */}
          <FourLegs p={p} w={0.28} d={0.28} h={0.22} rTop={0.014} rBot={0.012} color={p.accent} inset={0.04} />
          <mesh position={[0, 0.3, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.145, 0.14, 0.26, 18]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Tall sword-shaped blades */}
          {[
            [0, 0.62, 0, 0.05, 0],
            [-0.06, 0.58, 0.04, -0.12, 0.15],
            [0.06, 0.6, -0.03, 0.1, -0.14],
            [-0.04, 0.54, -0.05, -0.08, -0.08],
            [0.05, 0.52, 0.06, 0.14, 0.1],
          ].map(([x, y, z, rx, rz], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[rx, i * 0.6, rz]} scale={[0.9, 1, 0.22]} castShadow={cast}>
              <coneGeometry args={[0.052, 0.44 + (i % 2) * 0.08, 6]} />
              {m({ color: p.secondary, roughness: 0.65 })}
            </mesh>
          ))}
        </group>
      );

    case 'plant_hanging_ivy':
      return (
        <group>
          {/* Wall mount hook */}
          <mesh position={[0, 0.24, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
            {m({ color: '#33363a', roughness: 0.5 })}
          </mesh>
          {/* Pot */}
          <mesh position={[0, 0.1, 0.14]} castShadow={cast}>
            <cylinderGeometry args={[0.12, 0.085, 0.16, 16]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Foliage crown */}
          <mesh position={[0, 0.2, 0.14]} castShadow={cast}>
            <sphereGeometry args={[0.13, 12, 10]} />
            {m({ color: p.secondary, roughness: 0.8 })}
          </mesh>
          {/* Trailing ivy vines */}
          {[-0.08, -0.02, 0.05, 0.09].map((x, i) => (
            <mesh key={i} position={[x, -0.06 - (i % 2) * 0.08, 0.18 + (i % 2) * 0.02]} castShadow={cast}>
              <boxGeometry args={[0.055, 0.36 + (i % 2) * 0.16, 0.04]} />
              {m({ color: p.secondary, roughness: 0.8 })}
            </mesh>
          ))}
        </group>
      );

    case 'tree_oak':
      return (
        <group>
          {/* Sturdy flared trunk */}
          <mesh position={[0, 1.35, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.22, 0.36, 2.7, 12]} />
            {m({ color: p.secondary, roughness: 0.92 })}
          </mesh>
          {/* Layered rounded stylized oak crown */}
          {[
            [0, 3.35, 0, 1.38, p.primary],
            [-0.85, 2.95, 0.55, 0.92, p.accent],
            [0.92, 3.05, -0.45, 0.96, p.primary],
            [0.35, 4.15, 0.25, 0.9, p.accent],
            [-0.45, 3.85, -0.6, 0.84, p.primary],
            [0.45, 2.85, 0.72, 0.76, p.primary],
          ].map(([x, y, z, r, col], i) => (
            <mesh key={i} position={[x as number, y as number, z as number]} castShadow={cast} receiveShadow={recv}>
              <icosahedronGeometry args={[r as number, 1]} />
              {m({ color: col as string, roughness: 0.88 })}
            </mesh>
          ))}
        </group>
      );

    case 'tree_pine':
      return (
        <group>
          <mesh position={[0, 0.85, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.14, 0.22, 1.7, 10]} />
            {m({ color: p.secondary, roughness: 0.92 })}
          </mesh>
          {/* 4 stacked conifer tiers */}
          {[
            [1.65, 1.32, 1.5, p.primary],
            [2.65, 1.08, 1.45, p.accent],
            [3.58, 0.82, 1.35, p.primary],
            [4.42, 0.54, 1.2, p.accent],
          ].map(([y, r, h, col], i) => (
            <mesh key={i} position={[0, y as number, 0]} castShadow={cast} receiveShadow={recv}>
              <coneGeometry args={[r as number, h as number, 9]} />
              {m({ color: col as string, roughness: 0.88 })}
            </mesh>
          ))}
        </group>
      );

    case 'tree_palm':
      return (
        <group>
          {/* Slightly curved segmented trunk */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <mesh
              key={i}
              position={[Math.sin(i * 0.22) * 0.16, 0.35 + i * 0.56, 0]}
              rotation={[0, 0, -0.06]}
              castShadow={cast}
            >
              <cylinderGeometry args={[0.16 - i * 0.01, 0.2 - i * 0.012, 0.62, 10]} />
              {m({ color: p.secondary, roughness: 0.9 })}
            </mesh>
          ))}
          {/* Radiating palm fronds */}
          <group position={[0.16, 4.15, 0]}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const ang = (i / 8) * Math.PI * 2;
              return (
                <group key={i} rotation={[0, ang, 0]}>
                  <mesh position={[0.88, -0.15, 0]} rotation={[0, 0, -0.42]} scale={[1.8, 0.14, 0.48]} castShadow={cast}>
                    <sphereGeometry args={[0.52, 10, 8]} />
                    {m({ color: i % 2 === 0 ? p.primary : p.accent, roughness: 0.8 })}
                  </mesh>
                </group>
              );
            })}
            {/* Coconuts cluster */}
            {[-0.1, 0.1, 0].map((x, i) => (
              <mesh key={i} position={[x, -0.18, i === 2 ? 0.1 : -0.06]}>
                <sphereGeometry args={[0.095, 10, 10]} />
                {m({ color: '#6b492e', roughness: 0.85 })}
              </mesh>
            ))}
          </group>
        </group>
      );

    case 'land_hedge':
      return (
        <group>
          <mesh position={[0, 0.52, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.96, 1.0, 0.66]} />
            {m({ color: p.primary, roughness: 0.92 })}
          </mesh>
          {/* Soft rounded top crown */}
          {[-0.62, 0, 0.62].map((x, i) => (
            <mesh key={i} position={[x, 0.96, 0]} scale={[1.1, 0.35, 0.9]} castShadow={cast}>
              <sphereGeometry args={[0.36, 12, 10]} />
              {m({ color: p.secondary, roughness: 0.92 })}
            </mesh>
          ))}
        </group>
      );

    case 'land_hydrangea':
      return (
        <group>
          <mesh position={[0, 0.34, 0]} scale={[1.15, 0.82, 1.1]} castShadow={cast} receiveShadow={recv}>
            <icosahedronGeometry args={[0.42, 1]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
          {[
            [0.22, 0.54, 0.2, p.secondary],
            [-0.24, 0.5, 0.16, p.accent],
            [0.05, 0.68, -0.08, p.secondary],
            [-0.12, 0.56, -0.22, p.accent],
            [0.25, 0.44, -0.18, p.secondary],
          ].map(([x, y, z, col], i) => (
            <mesh key={i} position={[x as number, y as number, z as number]} castShadow={cast}>
              <sphereGeometry args={[0.16, 12, 10]} />
              {m({ color: col as string, roughness: 0.85 })}
            </mesh>
          ))}
        </group>
      );

    case 'land_flower_bed':
      return (
        <group>
          {/* Mulch mound */}
          <mesh position={[0, 0.05, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.76, 0.1, 0.76]} />
            {m({ color: p.primary, roughness: 0.98 })}
          </mesh>
          {/* Leafy tufts & colorful blooms */}
          {[-0.65, -0.32, 0, 0.32, 0.65].map((x, i) => (
            <group key={i} position={[x, 0.14, (i % 2 === 0 ? 1 : -1) * 0.12]}>
              <mesh castShadow={cast}>
                <dodecahedronGeometry args={[0.16, 0]} />
                {m({ color: p.secondary, roughness: 0.88 })}
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <sphereGeometry args={[0.072, 10, 10]} />
                {m({ color: i % 2 === 0 ? p.accent : '#f5d76e', roughness: 0.78 })}
              </mesh>
              <mesh position={[0.09, 0.1, 0.08]}>
                <sphereGeometry args={[0.058, 8, 8]} />
                {m({ color: i % 2 === 0 ? '#f5efe6' : p.accent, roughness: 0.78 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'land_boulders':
      return (
        <group>
          <mesh position={[-0.22, 0.24, 0.04]} scale={[1.25, 0.82, 1.0]} castShadow={cast} receiveShadow={recv}>
            <dodecahedronGeometry args={[0.34, 1]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
          <mesh position={[0.3, 0.16, -0.14]} scale={[1.1, 0.72, 0.95]} castShadow={cast} receiveShadow={recv}>
            <dodecahedronGeometry args={[0.26, 0]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          <mesh position={[0.18, 0.11, 0.24]} scale={[1.0, 0.6, 0.85]} castShadow={cast} receiveShadow={recv}>
            <dodecahedronGeometry args={[0.18, 0]} />
            {m({ color: p.primary, roughness: 0.9 })}
          </mesh>
        </group>
      );

    // =======================================================================
    // OUTDOOR & PATIO (9)
    // =======================================================================
    case 'out_patio_lounge':
      return (
        <group>
          <FourLegs p={p} w={0.72} d={0.74} h={0.28} rTop={0.028} rBot={0.024} color={p.primary} inset={0.05} />
          <mesh position={[0, 0.28, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.78, 0.06, 0.78]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.36, 0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.72, 0.12, 0.7]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 0.6, -0.28]} rotation={[-0.22, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.72, 0.42, 0.13]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          {[-0.38, 0.38].map((x, i) => (
            <mesh key={i} position={[x, 0.5, 0]} castShadow={cast}>
              <boxGeometry args={[0.06, 0.06, 0.78]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
        </group>
      );

    case 'out_patio_dining':
      return (
        <group>
          {/* Central outdoor table */}
          <FourLegs p={p} w={1.36} d={0.96} h={0.72} rTop={0.032} rBot={0.026} color={p.primary} inset={0.06} />
          <mesh position={[0, 0.74, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.48, 0.05, 1.08]} />
            {m({ color: p.primary })}
          </mesh>
          {/* 4 surrounding patio chairs */}
          {[
            [-0.4, -0.82, 0],
            [0.4, -0.82, 0],
            [-0.4, 0.82, Math.PI],
            [0.4, 0.82, Math.PI],
          ].map(([x, z, ry], i) => (
            <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
              <FourLegs p={p} w={0.44} d={0.44} h={0.42} rTop={0.02} rBot={0.016} color={p.primary} inset={0.04} />
              <mesh position={[0, 0.44, 0]} castShadow={cast}>
                <boxGeometry args={[0.46, 0.06, 0.46]} />
                {m({ color: p.secondary, roughness: 0.9 })}
              </mesh>
              <mesh position={[0, 0.68, -0.2]} castShadow={cast}>
                <boxGeometry args={[0.46, 0.42, 0.06]} />
                {m({ color: p.primary })}
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'out_pergola':
      return (
        <group>
          {/* 4 thick timber posts */}
          {[
            [-1.68, 1.35, -1.48],
            [1.68, 1.35, -1.48],
            [-1.68, 1.35, 1.48],
            [1.68, 1.35, 1.48],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.16, 2.7, 0.16]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
          {/* Outer support beams */}
          {[-1.48, 1.48].map((z, i) => (
            <mesh key={i} position={[0, 2.66, z]} castShadow={cast}>
              <boxGeometry args={[3.62, 0.18, 0.12]} />
              {m({ color: p.secondary })}
            </mesh>
          ))}
          {/* Cross overhead louvers */}
          {[-1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4].map((x, i) => (
            <mesh key={i} position={[x, 2.8, 0]} castShadow={cast}>
              <boxGeometry args={[0.08, 0.12, 3.24]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
        </group>
      );

    case 'out_bbq_grill':
      return (
        <group>
          {/* Lower cart */}
          <mesh position={[0, 0.42, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.78, 0.78, 0.56]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Side prep tables */}
          {[-0.54, 0.54].map((x, i) => (
            <mesh key={i} position={[x, 0.78, 0]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.32, 0.04, 0.52]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
          {/* Domed grill hood */}
          <mesh position={[0, 0.96, 0]} scale={[1, 0.7, 0.74]} castShadow={cast}>
            <cylinderGeometry args={[0.38, 0.4, 0.78, 16, 1, false, 0, Math.PI]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.96, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.72, 1, 0.75]} castShadow={cast}>
            <cylinderGeometry args={[0.38, 0.38, 0.78, 16]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Handle bar & dial knobs */}
          <mesh position={[0, 0.98, 0.32]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.62, 8]} />
            {m({ color: p.secondary, metalness: 0.75, roughness: 0.28 })}
          </mesh>
          {[-0.24, -0.08, 0.08, 0.24].map((x, i) => (
            <mesh key={i} position={[x, 0.7, 0.295]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.03, 10]} />
              {m({ color: p.secondary })}
            </mesh>
          ))}
          {/* Caster wheels */}
          {[-0.32, 0.32].map((x) =>
            [-0.22, 0.22].map((z) => (
              <mesh key={`${x}-${z}`} position={[x, 0.04, z]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.03, 10]} />
                {m({ color: '#1e2024', roughness: 0.7 })}
              </mesh>
            ))
          )}
        </group>
      );

    case 'out_firepit':
      return (
        <group>
          {/* Thick stone fire ring */}
          <mesh position={[0, 0.22, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.58, 0.62, 0.44, 24]} />
            {m({ color: p.primary, roughness: 0.85 })}
          </mesh>
          {/* Inner ember bed */}
          <mesh position={[0, 0.43, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 0.06, 20]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          {/* Crossed campfire logs */}
          {[0.4, -0.5, 1.3].map((ry, i) => (
            <mesh key={i} position={[0, 0.48, 0]} rotation={[0.1, ry, Math.PI / 2]} castShadow={cast}>
              <cylinderGeometry args={[0.045, 0.05, 0.56, 8]} />
              {m({ color: '#473020', roughness: 0.92 })}
            </mesh>
          ))}
          {/* Warm flame cones */}
          <mesh position={[0, 0.6, 0]}>
            <coneGeometry args={[0.18, 0.36, 8]} />
            {m({
              color: glow ? p.accent : '#634330',
              emissive: glow ? '#ff7d1f' : '#000000',
              emissiveIntensity: glow ? 2.2 : 0,
            })}
          </mesh>
          <mesh position={[0.08, 0.56, 0.06]}>
            <coneGeometry args={[0.1, 0.24, 7]} />
            {m({
              color: glow ? '#ffc44d' : '#573c2d',
              emissive: glow ? '#ffa826' : '#000000',
              emissiveIntensity: glow ? 2.0 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 0.78, 0]}
              color={p.lightColor}
              intensity={p.lightIntensity * 2.1}
              distance={9}
              decay={2}
            />
          )}
        </group>
      );

    case 'out_planter_box':
      return (
        <group>
          <mesh position={[0, 0.32, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.38, 0.64, 0.52]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.61, 0]}>
            <boxGeometry args={[1.28, 0.08, 0.42]} />
            {m({ color: p.accent, roughness: 0.98 })}
          </mesh>
          {[-0.4, 0, 0.4].map((x, i) => (
            <mesh key={i} position={[x, 0.72, 0]} castShadow={cast}>
              <dodecahedronGeometry args={[0.18, 0]} />
              {m({ color: p.secondary, roughness: 0.85 })}
            </mesh>
          ))}
        </group>
      );

    case 'out_stepping_stones':
      return (
        <group>
          {[
            [-0.1, -0.82, 0.34, 0.3],
            [0.14, -0.26, 0.38, -0.2],
            [-0.08, 0.28, 0.35, 0.15],
            [0.1, 0.82, 0.36, -0.1],
          ].map(([x, z, r, ry], i) => (
            <mesh key={i} position={[x, 0.03, z]} rotation={[0, ry, 0]} scale={[1.15, 1, 0.9]} receiveShadow={recv}>
              <cylinderGeometry args={[r, r + 0.02, 0.06, 7]} />
              {m({ color: i % 2 === 0 ? p.primary : p.secondary, roughness: 0.88 })}
            </mesh>
          ))}
        </group>
      );

    case 'out_fountain':
      return (
        <group>
          {/* Wide lower basin rim */}
          <mesh position={[0, 0.22, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.68, 0.58, 0.44, 24]} />
            {m({ color: p.primary, roughness: 0.76 })}
          </mesh>
          {/* Lower pool water surface */}
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.6, 0.6, 0.08, 22]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.82, roughness: 0.08 })}
          </mesh>
          {/* Pedestal column */}
          <mesh position={[0, 0.66, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.12, 0.18, 0.56, 16]} />
            {m({ color: p.primary, roughness: 0.76 })}
          </mesh>
          {/* Upper tier bowl */}
          <mesh position={[0, 0.94, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.36, 0.14, 0.16, 20]} />
            {m({ color: p.primary, roughness: 0.76 })}
          </mesh>
          <mesh position={[0, 1.01, 0]}>
            <cylinderGeometry args={[0.31, 0.31, 0.03, 18]} />
            {m({ color: p.secondary, transparent: true, opacity: 0.85, roughness: 0.08 })}
          </mesh>
          {/* Finial spire & water plume */}
          <mesh position={[0, 1.16, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.04, 0.08, 0.28, 12]} />
            {m({ color: p.primary, roughness: 0.76 })}
          </mesh>
          <mesh position={[0, 1.36, 0]}>
            <sphereGeometry args={[0.06, 10, 10]} />
            {m({ color: '#c4f1ff', transparent: true, opacity: 0.72, roughness: 0.06 })}
          </mesh>
        </group>
      );

    case 'out_mailbox':
      return (
        <group>
          {/* Timber post */}
          <mesh position={[0, 0.56, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.1, 1.12, 0.1]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Cross arm */}
          <mesh position={[0, 0.98, 0.08]} castShadow={cast}>
            <boxGeometry args={[0.1, 0.08, 0.36]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Rounded mailbox box */}
          <mesh position={[0, 1.1, 0.08]} castShadow={cast}>
            <boxGeometry args={[0.22, 0.18, 0.44]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 1.19, 0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.11, 0.11, 0.44, 14]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Little red flag */}
          <mesh position={[0.125, 1.18, 0.14]}>
            <boxGeometry args={[0.015, 0.14, 0.06]} />
            {m({ color: p.accent })}
          </mesh>
        </group>
      );

    // =======================================================================
    // POOL ACCESSORIES (5)
    // =======================================================================
    case 'pool_ladder':
      return (
        <group>
          {/* Twin curved stainless handrails */}
          {[-0.24, 0.24].map((x, i) => (
            <group key={i} position={[x, 0, 0]}>
              <mesh position={[0, 0.5, 0.08]} rotation={[0, Math.PI / 2, 0]} castShadow={cast}>
                <torusGeometry args={[0.2, 0.022, 10, 20, Math.PI]} />
                {m({ color: p.primary, metalness: 0.9, roughness: 0.16 })}
              </mesh>
              <mesh position={[0, -0.35, 0.28]} castShadow={cast}>
                <cylinderGeometry args={[0.022, 0.022, 1.7, 10]} />
                {m({ color: p.primary, metalness: 0.9, roughness: 0.16 })}
              </mesh>
              <mesh position={[0, 0.25, -0.12]} castShadow={cast}>
                <cylinderGeometry args={[0.022, 0.022, 0.5, 10]} />
                {m({ color: p.primary, metalness: 0.9, roughness: 0.16 })}
              </mesh>
            </group>
          ))}
          {/* Submerged anti-slip steps */}
          {[-0.25, -0.58, -0.92].map((y, i) => (
            <mesh key={i} position={[0, y, 0.28]} castShadow={cast}>
              <boxGeometry args={[0.48, 0.032, 0.12]} />
              {m({ color: p.secondary, roughness: 0.6 })}
            </mesh>
          ))}
        </group>
      );

    case 'pool_diving_board':
      return (
        <group>
          {/* Pedestal support base on deck */}
          <mesh position={[0, 0.18, -0.52]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.42, 0.36, 0.62]} />
            {m({ color: p.secondary })}
          </mesh>
          {/* Fulcrum spring cylinder */}
          <mesh position={[0, 0.38, -0.22]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.44, 14]} />
            {m({ color: p.secondary, metalness: 0.7, roughness: 0.3 })}
          </mesh>
          {/* Cantilevered textured diving board extending over water (+Z) */}
          <mesh position={[0, 0.45, 0.14]} rotation={[-0.04, 0, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.52, 0.065, 1.82]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Grip stripe */}
          <mesh position={[0, 0.486, 0.72]} rotation={[-0.04, 0, 0]}>
            <boxGeometry args={[0.46, 0.01, 0.48]} />
            {m({ color: p.secondary })}
          </mesh>
        </group>
      );

    case 'pool_sun_lounger':
      return (
        <group>
          <FourLegs p={p} w={0.68} d={1.76} h={0.26} rTop={0.025} rBot={0.022} color={p.primary} inset={0.08} />
          {/* Slatted wood chaise frame */}
          <mesh position={[0, 0.28, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.74, 0.055, 1.92]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Flat leg cushion */}
          <mesh position={[0, 0.34, 0.32]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.68, 0.08, 1.24]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          {/* Reclined backrest */}
          <mesh position={[0, 0.56, -0.58]} rotation={[-0.62, 0, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[0.68, 0.08, 0.68]} />
            {m({ color: p.secondary, roughness: 0.9 })}
          </mesh>
          {/* Head bolster pillow */}
          <mesh position={[0, 0.72, -0.74]} rotation={[0, 0, Math.PI / 2]} castShadow={cast}>
            <cylinderGeometry args={[0.075, 0.075, 0.46, 12]} />
            {m({ color: p.accent, roughness: 0.9 })}
          </mesh>
        </group>
      );

    case 'pool_umbrella_table':
      return (
        <group>
          {/* Base weight */}
          <mesh position={[0, 0.04, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.28, 0.32, 0.08, 18]} />
            {m({ color: '#383c42', roughness: 0.7 })}
          </mesh>
          {/* Side resort table */}
          <mesh position={[0, 0.58, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.48, 0.46, 0.05, 22]} />
            {m({ color: p.accent })}
          </mesh>
          {/* Center pole */}
          <mesh position={[0, 1.22, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.028, 0.032, 2.36, 10]} />
            {m({ color: p.accent })}
          </mesh>
          {/* Striped octagonal canopy */}
          <mesh position={[0, 2.24, 0]} castShadow={cast} receiveShadow={recv}>
            <coneGeometry args={[1.18, 0.42, 8]} />
            {m({ color: p.primary, roughness: 0.86 })}
          </mesh>
          <mesh position={[0, 2.22, 0]}>
            <coneGeometry args={[1.2, 0.38, 8, 1, true]} />
            {m({ color: p.secondary, roughness: 0.86, side: 2 })}
          </mesh>
        </group>
      );

    case 'pool_underwater_light':
      return (
        <group>
          {/* Chrome bezel ring */}
          <mesh position={[0, -0.35, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.045, 20]} />
            {m({ color: p.primary, metalness: 0.88, roughness: 0.18 })}
          </mesh>
          {/* Glowing underwater LED lens */}
          <mesh position={[0, -0.35, 0.068]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.098, 0.098, 0.02, 20]} />
            {m({
              color: p.secondary,
              emissive: glow ? p.secondary : '#000000',
              emissiveIntensity: glow ? 2.4 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, -0.35, 0.4]}
              color={p.secondary}
              intensity={p.lightIntensity * 2.2}
              distance={8.5}
              decay={2}
            />
          )}
        </group>
      );

    default:
      return null;
  }
}
