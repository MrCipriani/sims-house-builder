import React from 'react';
import { getArtworkTexture } from '../../textures/proceduralTextures';
import { BuilderProps, useMat } from './types';

function renderFramedArtwork(
  p: BuilderProps,
  w: number,
  h: number,
  panels: 1 | 2 | 3 = 1
): React.ReactNode {
  const m = useMat(p);
  const cast = !p.isGhost;
  const tex = !p.isGhost ? getArtworkTexture(p.item.catalogId) : null;
  const gap = 0.06;
  const panelW = (w - gap * (panels - 1)) / panels;
  const frameT = 0.032;
  const depth = 0.04;

  return (
    <group>
      {Array.from({ length: panels }).map((_, i) => {
        const px = -w / 2 + panelW / 2 + i * (panelW + gap);
        return (
          <group key={i} position={[px, 0, depth / 2]}>
            {/* Backing / frame box */}
            <mesh castShadow={cast}>
              <boxGeometry args={[panelW, h, depth]} />
              {m({ color: p.primary, roughness: 0.48 })}
            </mesh>
            {/* White mat border */}
            <mesh position={[0, 0, depth / 2 + 0.002]}>
              <planeGeometry args={[panelW - frameT * 2, h - frameT * 2]} />
              {m({ color: p.secondary, roughness: 0.85 })}
            </mesh>
            {/* Artwork canvas plane */}
            <mesh position={[0, 0, depth / 2 + 0.005]}>
              <planeGeometry args={[panelW - frameT * 3.4, h - frameT * 3.4]} />
              {p.isGhost || !tex ? (
                <meshStandardMaterial
                  color={p.isGhost ? p.ghostColor : p.accent}
                  transparent={p.isGhost}
                  opacity={p.isGhost ? 0.48 : 1}
                  roughness={0.78}
                />
              ) : (
                <meshStandardMaterial map={tex} roughness={0.68} />
              )}
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function buildLightingDecorElec(p: BuilderProps): React.ReactNode | null {
  const m = useMat(p);
  const cast = !p.isGhost;
  const recv = !p.isGhost;
  const glow = p.lightActive && !p.isGhost;

  switch (p.item.catalogId) {
    // =======================================================================
    // LIGHTING (7)
    // =======================================================================
    case 'light_table_lamp':
      return (
        <group>
          {/* Brass base foot */}
          <mesh position={[0, 0.015, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.09, 0.1, 0.03, 18]} />
            {m({ color: p.accent, metalness: 0.8, roughness: 0.25 })}
          </mesh>
          {/* Ceramic urn base */}
          <mesh position={[0, 0.14, 0]} castShadow={cast} receiveShadow={recv}>
            <sphereGeometry args={[0.095, 18, 14]} />
            {m({ color: p.primary, roughness: 0.42 })}
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.03, 0.045, 0.09, 12]} />
            {m({ color: p.accent, metalness: 0.8, roughness: 0.25 })}
          </mesh>
          {/* Drum linen shade */}
          <mesh position={[0, 0.39, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.125, 0.155, 0.22, 20, 1, false]} />
            {m({
              color: p.secondary,
              roughness: 0.88,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.15 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 0.38, 0]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.4}
              distance={6.5}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_arc_floor':
      return (
        <group>
          {/* Heavy marble cylinder base */}
          <mesh position={[0, 0.04, -0.14]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.2, 0.21, 0.08, 22]} />
            {m({ color: p.secondary, roughness: 0.28 })}
          </mesh>
          {/* Tall vertical stem */}
          <mesh position={[0, 0.96, -0.14]} castShadow={cast}>
            <cylinderGeometry args={[0.018, 0.022, 1.82, 10]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.22 })}
          </mesh>
          {/* Sweeping horizontal arc arm */}
          <mesh position={[0, 1.84, 0.18]} rotation={[0, Math.PI / 2, 0]} castShadow={cast}>
            <torusGeometry args={[0.32, 0.016, 8, 20, Math.PI]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.22 })}
          </mesh>
          {/* Dome shade */}
          <mesh position={[0, 1.72, 0.5]} scale={[1, 0.72, 1]} castShadow={cast}>
            <sphereGeometry args={[0.18, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            {m({ color: p.primary, metalness: 0.8, roughness: 0.24, side: 2 })}
          </mesh>
          {/* Glowing bulb underneath */}
          <mesh position={[0, 1.66, 0.5]}>
            <sphereGeometry args={[0.065, 14, 14]} />
            {m({
              color: glow ? p.lightColor : p.accent,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.8 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 1.56, 0.5]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.8}
              distance={8.5}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_pendant_chandelier':
      // Ceiling-mounted hanging fixture extending down from y=0
      return (
        <group>
          {/* Ceiling canopy */}
          <mesh position={[0, -0.02, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 18]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          {/* Downrod */}
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.56, 8]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          {/* Crossbar arms */}
          <mesh position={[0, -0.56, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 0.72, 8]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          <mesh position={[0, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.72, 8]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          {/* 5 opal glass globes */}
          {[
            [0.36, -0.56, 0],
            [-0.36, -0.56, 0],
            [0, -0.56, 0.36],
            [0, -0.56, -0.36],
            [0, -0.66, 0],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[0.088, 16, 14]} />
              {m({
                color: p.secondary,
                roughness: 0.2,
                emissive: glow ? p.lightColor : '#000000',
                emissiveIntensity: glow ? 1.7 : 0,
              })}
            </mesh>
          ))}
          {glow && (
            <pointLight
              position={[0, -0.72, 0]}
              color={p.lightColor}
              intensity={p.lightIntensity * 2.1}
              distance={10}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_recessed_ceiling':
      return (
        <group>
          <mesh position={[0, -0.012, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.024, 18]} />
            {m({ color: p.primary, roughness: 0.4 })}
          </mesh>
          <mesh position={[0, -0.026, 0]}>
            <cylinderGeometry args={[0.088, 0.088, 0.012, 18]} />
            {m({
              color: p.secondary,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.85 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, -0.25, 0]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.4}
              distance={8}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_wall_sconce':
      return (
        <group>
          <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.036, 16]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          <mesh position={[0, 0.06, 0.15]}>
            <sphereGeometry args={[0.085, 16, 14]} />
            {m({
              color: p.secondary,
              roughness: 0.18,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.65 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 0.06, 0.28]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.2}
              distance={5.5}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_porch_lantern':
      return (
        <group>
          {/* Wall backplate */}
          <mesh position={[0, 0.04, 0.018]} castShadow={cast}>
            <boxGeometry args={[0.14, 0.24, 0.036]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.35 })}
          </mesh>
          {/* Bracket arm */}
          <mesh position={[0, 0.1, 0.11]}>
            <boxGeometry args={[0.03, 0.03, 0.18]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.35 })}
          </mesh>
          {/* Lantern cap */}
          <mesh position={[0, 0.12, 0.18]} castShadow={cast}>
            <coneGeometry args={[0.12, 0.08, 4]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.35 })}
          </mesh>
          {/* Glass lantern core */}
          <mesh position={[0, -0.02, 0.18]}>
            <boxGeometry args={[0.14, 0.2, 0.14]} />
            {m({
              color: p.secondary,
              transparent: true,
              opacity: 0.72,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.7 : 0,
            })}
          </mesh>
          {/* Bottom base */}
          <mesh position={[0, -0.13, 0.18]}>
            <boxGeometry args={[0.16, 0.03, 0.16]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.35 })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, -0.02, 0.32]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.6}
              distance={7}
              decay={2}
            />
          )}
        </group>
      );

    case 'light_garden_bollard':
      return (
        <group>
          <mesh position={[0, 0.3, 0]} castShadow={cast} receiveShadow={recv}>
            <cylinderGeometry args={[0.068, 0.075, 0.6, 14]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.38 })}
          </mesh>
          {/* Glowing lens band */}
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.1, 14]} />
            {m({
              color: p.secondary,
              emissive: glow ? p.lightColor : '#000000',
              emissiveIntensity: glow ? 1.85 : 0,
            })}
          </mesh>
          {/* Cap */}
          <mesh position={[0, 0.69, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.08, 0.082, 0.05, 14]} />
            {m({ color: p.primary, metalness: 0.65, roughness: 0.38 })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 0.68, 0]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.3}
              distance={5.5}
              decay={2}
            />
          )}
        </group>
      );

    // =======================================================================
    // FRAMED ARTWORKS (8)
    // =======================================================================
    case 'art_abstract_geo':
      return renderFramedArtwork(p, 1.05, 0.78, 1);
    case 'art_coastal_horizon':
      return renderFramedArtwork(p, 1.2, 0.72, 1);
    case 'art_botanical_monstera':
      return renderFramedArtwork(p, 0.68, 0.92, 1);
    case 'art_bauhaus_grid':
      return renderFramedArtwork(p, 0.78, 0.96, 1);
    case 'art_minimal_line':
      return renderFramedArtwork(p, 0.62, 0.84, 1);
    case 'art_sunset_diptych':
      return renderFramedArtwork(p, 1.35, 0.78, 2);
    case 'art_gallery_triptych':
      return renderFramedArtwork(p, 1.68, 0.72, 3);
    case 'art_pop_poster':
      return renderFramedArtwork(p, 0.65, 0.92, 1);

    // =======================================================================
    // DECOR (11 more)
    // =======================================================================
    case 'mirror_ornate_gold':
      return (
        <group>
          {/* Rectangular lower frame */}
          <mesh position={[0, -0.18, 0.025]} castShadow={cast}>
            <boxGeometry args={[0.8, 0.78, 0.045]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          {/* Arch crown frame */}
          <mesh position={[0, 0.21, 0.025]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.4, 0.4, 0.045, 24]} />
            {m({ color: p.primary, metalness: 0.82, roughness: 0.24 })}
          </mesh>
          {/* Mirror glass */}
          <mesh position={[0, -0.18, 0.05]}>
            <planeGeometry args={[0.7, 0.7]} />
            {m({ color: p.secondary, metalness: 0.92, roughness: 0.06 })}
          </mesh>
          <mesh position={[0, 0.17, 0.051]} rotation={[0, 0, 0]}>
            <circleGeometry args={[0.35, 24, 0, Math.PI]} />
            {m({ color: p.secondary, metalness: 0.92, roughness: 0.06 })}
          </mesh>
          {/* Ornate crest */}
          <mesh position={[0, 0.62, 0.03]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            {m({ color: p.primary, metalness: 0.85, roughness: 0.22 })}
          </mesh>
        </group>
      );

    case 'mirror_round_minimal':
      return (
        <group>
          <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.38, 0.38, 0.042, 32]} />
            {m({ color: p.primary, roughness: 0.35 })}
          </mesh>
          <mesh position={[0, 0, 0.048]}>
            <circleGeometry args={[0.345, 32]} />
            {m({ color: p.secondary, metalness: 0.92, roughness: 0.05 })}
          </mesh>
        </group>
      );

    case 'shelf_floating_ceramics':
      return (
        <group>
          {/* Floating wood shelf plank */}
          <mesh position={[0, -0.08, 0.11]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.08, 0.045, 0.22]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Ceramic vase */}
          <mesh position={[-0.32, 0.04, 0.11]} castShadow={cast}>
            <cylinderGeometry args={[0.04, 0.065, 0.2, 14]} />
            {m({ color: p.secondary, roughness: 0.5 })}
          </mesh>
          {/* Small round pot */}
          <mesh position={[0.04, 0.0, 0.11]} castShadow={cast}>
            <sphereGeometry args={[0.065, 14, 12]} />
            {m({ color: p.accent, roughness: 0.55 })}
          </mesh>
          {/* Leaning books */}
          <mesh position={[0.32, 0.03, 0.11]} castShadow={cast}>
            <boxGeometry args={[0.05, 0.18, 0.14]} />
            {m({ color: '#4f6d7a', roughness: 0.78 })}
          </mesh>
          <mesh position={[0.38, 0.02, 0.11]} rotation={[0, 0, -0.18]} castShadow={cast}>
            <boxGeometry args={[0.045, 0.16, 0.14]} />
            {m({ color: p.secondary, roughness: 0.78 })}
          </mesh>
        </group>
      );

    case 'rug_woven_rect':
      return (
        <group>
          <mesh position={[0, 0.012, 0]} receiveShadow={recv}>
            <boxGeometry args={[2.58, 0.024, 1.72]} />
            {m({ color: p.primary, roughness: 0.96 })}
          </mesh>
          {/* Inner woven border frame */}
          <mesh position={[0, 0.025, 0]} receiveShadow={recv}>
            <boxGeometry args={[2.24, 0.005, 1.38]} />
            {m({ color: p.secondary, roughness: 0.96 })}
          </mesh>
          <mesh position={[0, 0.027, 0]} receiveShadow={recv}>
            <boxGeometry args={[2.02, 0.005, 1.16]} />
            {m({ color: p.primary, roughness: 0.96 })}
          </mesh>
          {/* Geometric center diamond */}
          <mesh position={[0, 0.029, 0]} rotation={[0, Math.PI / 4, 0]} receiveShadow={recv}>
            <boxGeometry args={[0.56, 0.005, 0.56]} />
            {m({ color: p.accent, roughness: 0.96 })}
          </mesh>
        </group>
      );

    case 'rug_braided_round':
      return (
        <group>
          <mesh position={[0, 0.012, 0]} receiveShadow={recv}>
            <cylinderGeometry args={[0.92, 0.92, 0.024, 32]} />
            {m({ color: p.primary, roughness: 0.98 })}
          </mesh>
          <mesh position={[0, 0.025, 0]} receiveShadow={recv}>
            <cylinderGeometry args={[0.72, 0.72, 0.004, 32]} />
            {m({ color: p.secondary, roughness: 0.98 })}
          </mesh>
          <mesh position={[0, 0.027, 0]} receiveShadow={recv}>
            <cylinderGeometry args={[0.48, 0.48, 0.004, 32]} />
            {m({ color: p.accent, roughness: 0.98 })}
          </mesh>
        </group>
      );

    case 'fireplace_modern':
      return (
        <group>
          {/* Hearth base slab */}
          <mesh position={[0, 0.05, 0.04]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.56, 0.1, 0.52]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Surround pillars */}
          {[-0.58, 0.58].map((x, i) => (
            <mesh key={i} position={[x, 0.62, 0]} castShadow={cast} receiveShadow={recv}>
              <boxGeometry args={[0.38, 1.04, 0.44]} />
              {m({ color: p.primary })}
            </mesh>
          ))}
          {/* Upper mantle header */}
          <mesh position={[0, 1.02, 0]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.56, 0.24, 0.44]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Mantle ledge */}
          <mesh position={[0, 1.18, 0.02]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.64, 0.08, 0.5]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Dark firebox */}
          <mesh position={[0, 0.48, -0.02]}>
            <boxGeometry args={[0.8, 0.78, 0.36]} />
            {m({ color: p.secondary, roughness: 0.85 })}
          </mesh>
          {/* Glowing logs & flame */}
          <mesh position={[0, 0.16, 0.02]} rotation={[0, 0.2, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.045, 0.48, 8]} />
            {m({ color: '#422c1d', roughness: 0.9 })}
          </mesh>
          <mesh position={[0, 0.28, 0.02]}>
            <coneGeometry args={[0.14, 0.26, 8]} />
            {m({
              color: glow ? p.accent : '#694734',
              emissive: glow ? '#ff7a1f' : '#000000',
              emissiveIntensity: glow ? 2.0 : 0,
            })}
          </mesh>
          <mesh position={[-0.12, 0.24, 0.02]}>
            <coneGeometry args={[0.08, 0.18, 7]} />
            {m({
              color: glow ? '#ffc44d' : '#573c2d',
              emissive: glow ? '#ffa826' : '#000000',
              emissiveIntensity: glow ? 1.8 : 0,
            })}
          </mesh>
          {glow && (
            <pointLight
              position={[0, 0.38, 0.22]}
              color={p.lightColor}
              intensity={p.lightIntensity * 1.6}
              distance={7}
              decay={2}
            />
          )}
        </group>
      );

    case 'curtains_floor_drapery':
      return (
        <group>
          {/* Curtain rod */}
          <mesh position={[0, 1.24, 0.11]} rotation={[0, 0, Math.PI / 2]} castShadow={cast}>
            <cylinderGeometry args={[0.018, 0.018, 2.05, 10]} />
            {m({ color: p.secondary, metalness: 0.8, roughness: 0.26 })}
          </mesh>
          {/* Left & right pleated drape panels */}
          {[-0.74, 0.74].map((x, s) => (
            <group key={s} position={[x, 0, 0.09]}>
              {[-0.14, -0.05, 0.05, 0.14].map((px, i) => (
                <mesh key={i} position={[px, -0.02, i % 2 === 0 ? 0.02 : -0.01]} castShadow={cast} receiveShadow={recv}>
                  <cylinderGeometry args={[0.068, 0.082, 2.5, 10]} />
                  {m({ color: p.primary, roughness: 0.92 })}
                </mesh>
              ))}
            </group>
          ))}
        </group>
      );

    case 'decor_abstract_sculpture':
      return (
        <group>
          <mesh position={[0, 0.02, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.08, 0.09, 0.04, 16]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.14, 0]} rotation={[0.4, 0.6, 0]} castShadow={cast}>
            <torusKnotGeometry args={[0.075, 0.024, 48, 8, 2, 3]} />
            {m({ color: p.primary })}
          </mesh>
        </group>
      );

    case 'decor_books_candles':
      return (
        <group>
          <mesh position={[-0.02, 0.02, 0]} castShadow={cast}>
            <boxGeometry args={[0.26, 0.04, 0.2]} />
            {m({ color: p.primary, roughness: 0.82 })}
          </mesh>
          <mesh position={[-0.02, 0.056, 0]} rotation={[0, 0.1, 0]} castShadow={cast}>
            <boxGeometry args={[0.22, 0.032, 0.17]} />
            {m({ color: p.secondary, roughness: 0.82 })}
          </mesh>
          {/* Tapered candles */}
          <mesh position={[0.04, 0.11, -0.02]} castShadow={cast}>
            <cylinderGeometry args={[0.028, 0.028, 0.09, 12]} />
            {m({ color: p.accent, roughness: 0.7 })}
          </mesh>
          <mesh position={[-0.04, 0.1, 0.02]} castShadow={cast}>
            <cylinderGeometry args={[0.022, 0.022, 0.065, 12]} />
            {m({ color: p.accent, roughness: 0.7 })}
          </mesh>
        </group>
      );

    case 'decor_fruit_bowl':
      return (
        <group>
          {/* Ceramic bowl */}
          <mesh position={[0, 0.05, 0]} scale={[1, 0.55, 1]} castShadow={cast}>
            <sphereGeometry args={[0.15, 20, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} />
            {m({ color: p.primary, roughness: 0.35, side: 2 })}
          </mesh>
          {/* Fruits */}
          {[
            [0.05, 0.08, 0.02, p.secondary],
            [-0.05, 0.08, 0.04, p.accent],
            [0.0, 0.08, -0.05, p.secondary],
            [0.02, 0.125, 0.01, p.accent],
          ].map(([x, y, z, col], i) => (
            <mesh key={i} position={[x as number, y as number, z as number]} castShadow={cast}>
              <sphereGeometry args={[0.042, 12, 10]} />
              {m({ color: col as string, roughness: 0.5 })}
            </mesh>
          ))}
        </group>
      );

    case 'decor_ceramic_vase':
      return (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow={cast}>
            <sphereGeometry args={[0.09, 16, 14]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.21, 0]} castShadow={cast}>
            <cylinderGeometry args={[0.036, 0.052, 0.12, 14]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Foliage stems & blooms */}
          {[
            [-0.06, 0.32, 0.02, 0.22],
            [0.05, 0.34, -0.02, -0.2],
            [0, 0.36, 0.04, 0.08],
          ].map(([x, y, z, rz], i) => (
            <group key={i} position={[x, y, z]} rotation={[0.1, 0, rz]}>
              <mesh>
                <cylinderGeometry args={[0.006, 0.008, 0.2, 6]} />
                {m({ color: p.secondary, roughness: 0.85 })}
              </mesh>
              <mesh position={[0, 0.1, 0]}>
                <sphereGeometry args={[0.032, 10, 10]} />
                {m({ color: p.accent, roughness: 0.78 })}
              </mesh>
            </group>
          ))}
        </group>
      );

    // =======================================================================
    // ELECTRONICS & HOBBY (5)
    // =======================================================================
    case 'elec_tv_wall':
      return (
        <group>
          {/* Slim wall bezel */}
          <mesh position={[0, 0, 0.032]} castShadow={cast}>
            <boxGeometry args={[1.54, 0.88, 0.052]} />
            {m({ color: p.primary, roughness: 0.35 })}
          </mesh>
          {/* Screen glass */}
          <mesh position={[0, 0, 0.061]}>
            <planeGeometry args={[1.46, 0.8]} />
            {m({
              color: p.secondary,
              roughness: 0.12,
              metalness: 0.3,
              emissive: p.isGhost ? '#000000' : p.accent,
              emissiveIntensity: p.isGhost ? 0 : 0.24,
            })}
          </mesh>
          {/* Stylized subtle screen reflection bar */}
          <mesh position={[-0.25, 0.12, 0.062]} rotation={[0, 0, 0.45]}>
            <planeGeometry args={[0.55, 0.08]} />
            {m({ color: '#ffffff', transparent: true, opacity: 0.12 })}
          </mesh>
        </group>
      );

    case 'elec_desk_computer':
      return (
        <group>
          {/* Ultrawide Monitor stand */}
          <mesh position={[-0.12, 0.015, -0.06]} castShadow={cast}>
            <boxGeometry args={[0.18, 0.02, 0.14]} />
            {m({ color: p.primary, metalness: 0.75, roughness: 0.26 })}
          </mesh>
          <mesh position={[-0.12, 0.13, -0.09]} castShadow={cast}>
            <boxGeometry args={[0.04, 0.24, 0.025]} />
            {m({ color: p.primary, metalness: 0.75, roughness: 0.26 })}
          </mesh>
          <mesh position={[-0.12, 0.28, -0.07]} castShadow={cast}>
            <boxGeometry args={[0.58, 0.34, 0.028]} />
            {m({ color: p.primary, metalness: 0.7, roughness: 0.28 })}
          </mesh>
          <mesh position={[-0.12, 0.28, -0.054]}>
            <planeGeometry args={[0.54, 0.3]} />
            {m({
              color: p.secondary,
              emissive: p.isGhost ? '#000000' : p.accent,
              emissiveIntensity: p.isGhost ? 0 : 0.4,
            })}
          </mesh>
          {/* Wireless keyboard */}
          <mesh position={[-0.12, 0.012, 0.09]} castShadow={cast}>
            <boxGeometry args={[0.36, 0.016, 0.12]} />
            {m({ color: p.primary, roughness: 0.4 })}
          </mesh>
          {/* Laptop beside it */}
          <mesh position={[0.32, 0.01, 0.04]} rotation={[0, -0.25, 0]} castShadow={cast}>
            <boxGeometry args={[0.26, 0.014, 0.18]} />
            {m({ color: p.primary, metalness: 0.75, roughness: 0.28 })}
          </mesh>
          <mesh position={[0.34, 0.09, -0.04]} rotation={[-0.22, -0.25, 0]} castShadow={cast}>
            <boxGeometry args={[0.26, 0.17, 0.012]} />
            {m({ color: p.primary, metalness: 0.75, roughness: 0.28 })}
          </mesh>
        </group>
      );

    case 'hobby_artist_easel':
      return (
        <group>
          {/* Tripod A-frame wood legs */}
          <mesh position={[-0.22, 0.8, 0.08]} rotation={[-0.12, 0, -0.14]} castShadow={cast}>
            <boxGeometry args={[0.04, 1.65, 0.04]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0.22, 0.8, 0.08]} rotation={[-0.12, 0, 0.14]} castShadow={cast}>
            <boxGeometry args={[0.04, 1.65, 0.04]} />
            {m({ color: p.primary })}
          </mesh>
          <mesh position={[0, 0.76, -0.28]} rotation={[0.32, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.04, 1.62, 0.04]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Paint shelf ledge */}
          <mesh position={[0, 0.84, 0.18]} castShadow={cast}>
            <boxGeometry args={[0.64, 0.04, 0.1]} />
            {m({ color: p.primary })}
          </mesh>
          {/* Canvas painting resting on easel */}
          <mesh position={[0, 1.18, 0.11]} rotation={[-0.12, 0, 0]} castShadow={cast}>
            <boxGeometry args={[0.62, 0.68, 0.032]} />
            {m({ color: p.secondary, roughness: 0.82 })}
          </mesh>
          {/* Abstract paint strokes on canvas */}
          <mesh position={[-0.08, 1.24, 0.13]} rotation={[-0.12, 0, 0]}>
            <circleGeometry args={[0.14, 16]} />
            {m({ color: p.accent, roughness: 0.72 })}
          </mesh>
          <mesh position={[0.1, 1.08, 0.12]} rotation={[-0.12, 0, 0.2]}>
            <planeGeometry args={[0.26, 0.18]} />
            {m({ color: '#4f7a68', roughness: 0.72 })}
          </mesh>
        </group>
      );

    case 'hobby_grand_piano':
      return (
        <group>
          {/* 3 turned piano legs */}
          {[
            [-0.58, 0.36, 0.56],
            [0.58, 0.36, 0.56],
            [-0.24, 0.36, -0.62],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow={cast}>
              <cylinderGeometry args={[0.055, 0.035, 0.72, 12]} />
              {m({ color: p.primary, roughness: 0.18 })}
            </mesh>
          ))}
          {/* Curved grand piano body */}
          <mesh position={[0, 0.76, -0.05]} castShadow={cast} receiveShadow={recv}>
            <boxGeometry args={[1.44, 0.22, 1.3]} />
            {m({ color: p.primary, roughness: 0.15 })}
          </mesh>
          <mesh position={[0, 0.76, -0.68]} scale={[1, 1, 0.6]} castShadow={cast}>
            <cylinderGeometry args={[0.72, 0.72, 0.22, 24]} />
            {m({ color: p.primary, roughness: 0.15 })}
          </mesh>
          {/* Propped open lid */}
          <mesh position={[-0.28, 1.12, -0.05]} rotation={[0, 0, 0.52]} castShadow={cast}>
            <boxGeometry args={[1.38, 0.04, 1.24]} />
            {m({ color: p.primary, roughness: 0.14 })}
          </mesh>
          {/* Keyboard bed */}
          <mesh position={[0, 0.72, 0.62]} castShadow={cast}>
            <boxGeometry args={[1.38, 0.1, 0.34]} />
            {m({ color: p.primary, roughness: 0.18 })}
          </mesh>
          {/* White & black keys */}
          <mesh position={[0, 0.78, 0.64]}>
            <boxGeometry args={[1.26, 0.03, 0.2]} />
            {m({ color: p.secondary, roughness: 0.2 })}
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} position={[-0.5 + i * 0.09, 0.805, 0.59]}>
              <boxGeometry args={[0.04, 0.025, 0.1]} />
              {m({ color: '#1b1d20', roughness: 0.3 })}
            </mesh>
          ))}
          {/* Brass pedal lyre */}
          <mesh position={[0, 0.28, 0.38]}>
            <boxGeometry args={[0.26, 0.42, 0.06]} />
            {m({ color: p.accent, metalness: 0.82, roughness: 0.24 })}
          </mesh>
        </group>
      );

    case 'hobby_acoustic_guitar':
      return (
        <group>
          {/* Wire stand */}
          <mesh position={[0, 0.04, 0]} castShadow={cast}>
            <boxGeometry args={[0.32, 0.03, 0.32]} />
            {m({ color: '#24272a', roughness: 0.5 })}
          </mesh>
          <mesh position={[0, 0.24, -0.1]} rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.48, 8]} />
            {m({ color: '#24272a', roughness: 0.5 })}
          </mesh>
          {/* Acoustic body (two overlapping circles) */}
          <group rotation={[-0.18, 0, 0]} position={[0, 0.04, 0.04]}>
            <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
              <cylinderGeometry args={[0.19, 0.19, 0.1, 20]} />
              {m({ color: p.primary })}
            </mesh>
            <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={cast}>
              <cylinderGeometry args={[0.145, 0.145, 0.1, 20]} />
              {m({ color: p.primary })}
            </mesh>
            {/* Sound hole */}
            <mesh position={[0, 0.42, 0.053]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.01, 16]} />
              {m({ color: p.accent, roughness: 0.8 })}
            </mesh>
            {/* Neck & headstock */}
            <mesh position={[0, 0.78, 0.02]} castShadow={cast}>
              <boxGeometry args={[0.055, 0.52, 0.03]} />
              {m({ color: p.secondary })}
            </mesh>
            <mesh position={[0, 1.08, 0.02]} castShadow={cast}>
              <boxGeometry args={[0.085, 0.13, 0.028]} />
              {m({ color: p.secondary })}
            </mesh>
          </group>
        </group>
      );

    default:
      return null;
  }
}
