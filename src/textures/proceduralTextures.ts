import * as THREE from 'three';
import { FinishDef, TERRAIN_PAINTS, TerrainState } from '../types/lot';
import { getFinishById } from '../data/finishes';

// Caches keyed strictly by parameter tuple so GPU textures/materials are reused
const textureCache = new Map<string, THREE.CanvasTexture>();
const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const artworkCache = new Map<string, THREE.CanvasTexture>();
let cachedCausticTexture: THREE.CanvasTexture | null = null;

// Deterministic PRNG for repeatable, crisp procedural textures
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [200, 200, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a < 1 ? `rgba(${cr},${cg},${cb},${a})` : `rgb(${cr},${cg},${cb})`;
}

function tintHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbStr(r * factor, g * factor, b * factor);
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbStr(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function addSubtleGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  amount = 10,
  step = 4
): void {
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const v = (rand() - 0.5) * amount;
      ctx.fillStyle =
        v >= 0
          ? `rgba(255,255,255,${(v / 255).toFixed(3)})`
          : `rgba(0,0,0,${(-v / 255).toFixed(3)})`;
      ctx.fillRect(x, y, step, step);
    }
  }
}

function renderFinishPattern(
  finish: FinishDef,
  primary: string,
  secondary: string
): HTMLCanvasElement {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);
  const rand = mulberry32(hashString(`${finish.id}:${primary}:${secondary}`));

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, size, size);

  switch (finish.pattern) {
    case 'solid': {
      addSubtleGrain(ctx, size, rand, 12, 4);
      // Soft roller brush feel
      for (let i = 0; i < 40; i++) {
        const y = rand() * size;
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.018)';
        ctx.fillRect(0, y, size, 12 + rand() * 24);
      }
      break;
    }

    case 'stucco': {
      addSubtleGrain(ctx, size, rand, 18, 4);
      for (let i = 0; i < 280; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const rx = 8 + rand() * 28;
        const ry = 5 + rand() * 18;
        ctx.fillStyle = rand() > 0.5 ? mixHex(primary, '#ffffff', 0.14) : mixHex(primary, secondary, 0.4);
        ctx.globalAlpha = 0.08 + rand() * 0.08;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'planks': {
      const vertical = finish.id.includes('slat') || finish.id.includes('cedar_slat');
      const plankCount = vertical ? 16 : 8;
      const plankSize = size / plankCount;

      for (let i = 0; i < plankCount; i++) {
        const tone = 0.9 + (rand() - 0.5) * 0.16;
        const boardColor = mixHex(primary, tintHex(primary, tone), 0.85);
        ctx.fillStyle = boardColor;
        if (vertical) {
          ctx.fillRect(i * plankSize, 0, plankSize, size);
        } else {
          ctx.fillRect(0, i * plankSize, size, plankSize);
        }

        // Wood grain streaks
        const grainCount = vertical ? 10 : 14;
        for (let g = 0; g < grainCount; g++) {
          ctx.strokeStyle =
            rand() > 0.35
              ? mixHex(boardColor, secondary, 0.28)
              : mixHex(boardColor, '#fff4e0', 0.14);
          ctx.globalAlpha = 0.22 + rand() * 0.25;
          ctx.lineWidth = 1 + rand() * 2;
          ctx.beginPath();
          if (vertical) {
            const gx = i * plankSize + rand() * plankSize;
            ctx.moveTo(gx, 0);
            ctx.bezierCurveTo(
              gx + (rand() - 0.5) * 4,
              size * 0.33,
              gx + (rand() - 0.5) * 4,
              size * 0.66,
              gx,
              size
            );
          } else {
            const gy = i * plankSize + rand() * plankSize;
            ctx.moveTo(0, gy);
            ctx.bezierCurveTo(
              size * 0.33,
              gy + (rand() - 0.5) * 4,
              size * 0.66,
              gy + (rand() - 0.5) * 4,
              size,
              gy
            );
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // End joints for horizontal flooring planks
        if (!vertical) {
          const jointX = ((i * 197 + 64) % (size - 80)) + 40;
          ctx.fillStyle = mixHex(secondary, '#1a120a', 0.35);
          ctx.fillRect(jointX, i * plankSize, 2.5, plankSize);
        }

        // Seam groove
        ctx.fillStyle = vertical ? secondary : mixHex(secondary, '#1a120a', 0.35);
        if (vertical) {
          ctx.fillRect(i * plankSize, 0, Math.max(2, plankSize * 0.14), size);
        } else {
          ctx.fillRect(0, i * plankSize, size, 2.5);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(0, i * plankSize + 2.5, size, 2);
        }
      }
      break;
    }

    case 'herringbone': {
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, size, size);
      const cell = 64;
      const w = cell * 2;
      const h = cell * 0.5;
      for (let gy = -2; gy < size / cell + 3; gy++) {
        for (let gx = -2; gx < size / cell + 3; gx++) {
          const cx = gx * cell;
          const cy = gy * cell;
          const tone = 0.88 + rand() * 0.24;
          const c = tintHex(primary, tone);
          const odd = (gx + gy) % 2 === 0;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(odd ? Math.PI / 4 : -Math.PI / 4);
          ctx.fillStyle = c;
          ctx.fillRect(-w * 0.5 + 1.5, -h * 0.5 + 1.5, w - 3, h - 3);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-w * 0.5 + 2.5, -h * 0.5 + 2.5, w - 5, h - 5);
          ctx.restore();
        }
      }
      addSubtleGrain(ctx, size, rand, 10, 4);
      break;
    }

    case 'tiles': {
      const isChecker = finish.id === 'floor_checkerboard';
      const grid = isChecker ? 4 : finish.category.startsWith('pool') ? 8 : 4;
      const tile = size / grid;
      ctx.fillStyle = isChecker ? '#b8b4ad' : mixHex(primary, secondary, 0.5);
      ctx.fillRect(0, 0, size, size);

      for (let y = 0; y < grid; y++) {
        for (let x = 0; x < grid; x++) {
          let fill: string;
          if (isChecker) {
            fill = (x + y) % 2 === 0 ? primary : secondary;
          } else {
            const v = (rand() - 0.5) * 0.1;
            fill = tintHex(primary, 1 + v);
          }
          ctx.fillStyle = fill;
          const gap = isChecker ? 3 : 4;
          ctx.fillRect(x * tile + gap, y * tile + gap, tile - gap * 2, tile - gap * 2);

          // Gloss bevel highlight
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(x * tile + gap, y * tile + gap, tile - gap * 2, 3);
          ctx.fillRect(x * tile + gap, y * tile + gap, 3, tile - gap * 2);
        }
      }
      addSubtleGrain(ctx, size, rand, 8, 4);
      break;
    }

    case 'subway_tile': {
      const rows = 8;
      const cols = 4;
      const rh = size / rows;
      const cw = size / cols;
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, size, size);

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw / 2);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * rh;
          ctx.fillStyle = tintHex(primary, 0.96 + rand() * 0.06);
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(x + 3, y + 3, cw - 6, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.06)';
          ctx.fillRect(x + 3, y + rh - 7, cw - 6, 4);
        }
      }
      break;
    }

    case 'brick': {
      const rows = 12;
      const cols = 6;
      const rh = size / rows;
      const cw = size / cols;
      ctx.fillStyle = secondary; // mortar
      ctx.fillRect(0, 0, size, size);

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * rh;
          const tone = 0.84 + rand() * 0.28;
          ctx.fillStyle = tintHex(primary, tone);
          ctx.fillRect(x + 4, y + 4, cw - 8, rh - 8);
          // subtle weathered speckles
          for (let s = 0; s < 6; s++) {
            ctx.fillStyle =
              rand() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
            ctx.fillRect(
              x + 5 + rand() * (cw - 14),
              y + 5 + rand() * (rh - 14),
              4 + rand() * 8,
              2 + rand() * 4
            );
          }
        }
      }
      addSubtleGrain(ctx, size, rand, 12, 4);
      break;
    }

    case 'siding': {
      const isWainscot = finish.id === 'wall_wainscoting';
      const isPicket = finish.id === 'fence_white_picket';
      if (isPicket) {
        const slats = 10;
        const sw = size / slats;
        ctx.fillStyle = secondary;
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < slats; i++) {
          ctx.fillStyle = tintHex(primary, 0.96 + rand() * 0.05);
          ctx.fillRect(i * sw + 4, 0, sw - 8, size);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(i * sw + 4, 0, 4, size);
        }
      } else if (isWainscot) {
        // Upper plaster + lower paneled wainscoting
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, size, size);
        const railY = size * 0.62;
        ctx.fillStyle = tintHex(primary, 0.96);
        ctx.fillRect(0, railY, size, size - railY);
        // Chair rail
        ctx.fillStyle = secondary;
        ctx.fillRect(0, railY - 8, size, 12);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(0, railY - 12, size, 5);
        ctx.globalAlpha = 1;
        // Panels
        for (let i = 0; i < 4; i++) {
          const px = i * 128 + 18;
          ctx.strokeStyle = secondary;
          ctx.lineWidth = 5;
          ctx.strokeRect(px, railY + 28, 92, 120);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 5, railY + 33, 82, 110);
        }
        // Baseboard
        ctx.fillStyle = secondary;
        ctx.fillRect(0, size - 26, size, 26);
      } else {
        const planks = 10;
        const ph = size / planks;
        for (let i = 0; i < planks; i++) {
          const y = i * ph;
          const grad = ctx.createLinearGradient(0, y, 0, y + ph);
          grad.addColorStop(0, mixHex(primary, '#ffffff', 0.1));
          grad.addColorStop(0.82, primary);
          grad.addColorStop(1, mixHex(primary, secondary, 0.85));
          ctx.fillStyle = grad;
          ctx.fillRect(0, y, size, ph);
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ctx.fillRect(0, y + ph - 3, size, 3);
        }
      }
      addSubtleGrain(ctx, size, rand, 6, 4);
      break;
    }

    case 'stone': {
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, size, size);
      const rows = finish.id === 'floor_flagstone' ? 4 : 8;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        let x = 0;
        while (x < size) {
          const w = 64 + rand() * 92;
          const drawW = Math.min(w, size - x);
          const tone = 0.82 + rand() * 0.34;
          const col = mixHex(primary, tintHex(primary, tone), 0.9);
          ctx.fillStyle = col;
          ctx.fillRect(x + 4, r * rh + 4, drawW - 8, rh - 8);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 4, r * rh + 4, drawW - 8, 5);
          ctx.fillStyle = 'rgba(0,0,0,0.1)';
          ctx.fillRect(x + 4, (r + 1) * rh - 9, drawW - 8, 5);
          x += w;
        }
      }
      addSubtleGrain(ctx, size, rand, 18, 4);
      break;
    }

    case 'marble': {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, size, size);
      // Soft mineral clouds
      for (let i = 0; i < 24; i++) {
        const g = ctx.createRadialGradient(
          rand() * size,
          rand() * size,
          8,
          rand() * size,
          rand() * size,
          90 + rand() * 140
        );
        g.addColorStop(0, mixHex(primary, secondary, 0.25));
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
      // Veining
      for (let v = 0; v < 14; v++) {
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 1 + rand() * 3.2;
        ctx.globalAlpha = 0.2 + rand() * 0.35;
        ctx.beginPath();
        let vx = rand() * size;
        let vy = rand() * size;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 8; s++) {
          vx += (rand() - 0.15) * 90;
          vy += (rand() - 0.45) * 80;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Subtle tile seams
      ctx.strokeStyle = mixHex(primary, secondary, 0.35);
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, size - 2, size - 2);
      ctx.beginPath();
      ctx.moveTo(size / 2, 0);
      ctx.lineTo(size / 2, size);
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size, size / 2);
      ctx.stroke();
      break;
    }

    case 'carpet': {
      addSubtleGrain(ctx, size, rand, 28, 3);
      for (let y = 0; y < size; y += 6) {
        ctx.fillStyle =
          y % 12 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(0, y, size, 3);
      }
      for (let x = 0; x < size; x += 6) {
        ctx.fillStyle =
          x % 12 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(x, 0, 3, size);
      }
      break;
    }

    case 'wallpaper_stripe': {
      const stripes = 8;
      const sw = size / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? primary : secondary;
        ctx.fillRect(i * sw, 0, sw, size);
        // Fine pinstripe border
        ctx.fillStyle = mixHex(primary, secondary, 0.5);
        ctx.fillRect(i * sw + 4, 0, 2, size);
      }
      addSubtleGrain(ctx, size, rand, 6, 4);
      break;
    }

    case 'wallpaper_damask': {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = secondary;
      ctx.strokeStyle = secondary;
      const step = 128;
      for (let y = 0; y <= size; y += step) {
        for (let x = 0; x <= size; x += step) {
          const ox = (y / step) % 2 === 0 ? 0 : step / 2;
          const cx = x + ox;
          const cy = y;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 38);
          ctx.quadraticCurveTo(cx + 34, cy - 12, cx + 18, cy + 16);
          ctx.quadraticCurveTo(cx, cy + 40, cx - 18, cy + 16);
          ctx.quadraticCurveTo(cx - 34, cy - 12, cx, cy - 38);
          ctx.fill();

          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(cx, cy, 46, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'shingles': {
      const rows = 10;
      const cols = 8;
      const rh = size / rows;
      const cw = size / cols;
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, size, size);

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * rh;
          ctx.fillStyle = tintHex(primary, 0.86 + rand() * 0.28);
          ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
          // Overlapping bottom shadow
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x + 1, y + rh - 6, cw - 2, 6);
        }
      }
      addSubtleGrain(ctx, size, rand, 14, 4);
      break;
    }

    case 'standing_seam': {
      const ribs = 8;
      const rw = size / ribs;
      for (let i = 0; i < ribs; i++) {
        const x = i * rw;
        const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
        grad.addColorStop(0, mixHex(primary, '#ffffff', 0.14));
        grad.addColorStop(0.5, primary);
        grad.addColorStop(1, mixHex(primary, secondary, 0.4));
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, rw, size);
        // Raised seam
        ctx.fillStyle = secondary;
        ctx.fillRect(x, 0, 6, size);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 6, 0, 3, size);
      }
      break;
    }

    case 'terracotta': {
      if (finish.category === 'roof') {
        const cols = 10;
        const cw = size / cols;
        const rows = 8;
        const rh = size / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * cw;
            const y = r * rh;
            const grad = ctx.createLinearGradient(x, y, x + cw, y);
            grad.addColorStop(0, mixHex(secondary, '#2a120a', 0.2));
            grad.addColorStop(0.45, tintHex(primary, 1.08 + (rand() - 0.5) * 0.14));
            grad.addColorStop(1, secondary);
            ctx.fillStyle = grad;
            ctx.fillRect(x, y, cw, rh);
            ctx.fillStyle = 'rgba(0,0,0,0.24)';
            ctx.fillRect(x, y + rh - 6, cw, 6);
          }
        }
      } else {
        const grid = 4;
        const t = size / grid;
        ctx.fillStyle = '#d3c5b2';
        ctx.fillRect(0, 0, size, size);
        for (let y = 0; y < grid; y++) {
          for (let x = 0; x < grid; x++) {
            ctx.fillStyle = tintHex(primary, 0.9 + rand() * 0.2);
            ctx.fillRect(x * t + 6, y * t + 6, t - 12, t - 12);
          }
        }
        addSubtleGrain(ctx, size, rand, 18, 4);
      }
      break;
    }

    case 'mosaic': {
      const grid = 16;
      const t = size / grid;
      ctx.fillStyle = '#e8f0f2';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < grid; y++) {
        for (let x = 0; x < grid; x++) {
          const blend = rand();
          const base =
            blend < 0.28
              ? secondary
              : blend < 0.42
              ? mixHex(primary, secondary, 0.5)
              : tintHex(primary, 0.88 + rand() * 0.24);
          ctx.fillStyle = base;
          ctx.fillRect(x * t + 2, y * t + 2, t - 4, t - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x * t + 2, y * t + 2, t - 4, 3);
        }
      }
      break;
    }

    case 'concrete': {
      addSubtleGrain(ctx, size, rand, 16, 4);
      if (finish.id === 'floor_terrazzo') {
        const chipColors = [
          secondary,
          '#c9a27e',
          '#7b8a84',
          '#3a3f44',
          '#f2ede4',
          '#b86d52',
        ];
        for (let i = 0; i < 240; i++) {
          const cx = rand() * size;
          const cy = rand() * size;
          const r = 4 + rand() * 14;
          ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(0) * r, cy + Math.sin(0) * r);
          const pts = 4 + Math.floor(rand() * 3);
          for (let p = 1; p < pts; p++) {
            const ang = (p / pts) * Math.PI * 2 + (rand() - 0.5) * 0.4;
            const pr = r * (0.65 + rand() * 0.5);
            ctx.lineTo(cx + Math.cos(ang) * pr, cy + Math.sin(ang) * pr);
          }
          ctx.closePath();
          ctx.fill();
        }
      } else {
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle =
            rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
          ctx.beginPath();
          ctx.arc(rand() * size, rand() * size, 24 + rand() * 70, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle architectural panel seams
        ctx.strokeStyle = 'rgba(0,0,0,0.09)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, size - 2, size - 2);
      }
      break;
    }
  }

  return canvas;
}

export function getFinishTexture(
  finishId: string,
  customColor?: string,
  repeatX?: number,
  repeatY?: number
): THREE.CanvasTexture {
  const finish = getFinishById(finishId);
  const rx = repeatX ?? finish.repeat ?? 1;
  const ry = repeatY ?? finish.repeat ?? 1;
  const effectiveColor = customColor || finish.color;
  const key = `${finish.id}|${effectiveColor}|${rx.toFixed(2)}|${ry.toFixed(2)}`;

  const existing = textureCache.get(key);
  if (existing) return existing;

  const secondary = customColor
    ? mixHex(customColor, finish.secondaryColor ?? '#888888', 0.45)
    : finish.secondaryColor ?? tintHex(finish.color, 0.85);

  const canvas = renderFinishPattern(finish, effectiveColor, secondary);
  const tex = configureTexture(canvas, rx, ry);
  textureCache.set(key, tex);
  return tex;
}

export function getFinishMaterial(
  finishId: string,
  customColor?: string,
  repeatX?: number,
  repeatY?: number
): THREE.MeshStandardMaterial {
  const finish = getFinishById(finishId);
  const rx = repeatX ?? finish.repeat ?? 1;
  const ry = repeatY ?? finish.repeat ?? 1;
  const effectiveColor = customColor || finish.color;
  const key = `${finish.id}|${effectiveColor}|${rx.toFixed(2)}|${ry.toFixed(2)}`;

  const existing = materialCache.get(key);
  if (existing) return existing;

  const map = getFinishTexture(finishId, customColor, rx, ry);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: finish.roughness,
    metalness: finish.metalness ?? 0.02,
    side: THREE.FrontSide,
  });
  materialCache.set(key, mat);
  return mat;
}

// =========================================================================
// PROCEDURAL ARTWORKS (512×512 high-resolution paintings)
// =========================================================================

function renderArtworkCanvas(catalogId: string): HTMLCanvasElement {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);

  switch (catalogId) {
    case 'art_abstract_geo': {
      ctx.fillStyle = '#f4eee2';
      ctx.fillRect(0, 0, size, size);
      // Warm terracotta arch
      ctx.fillStyle = '#c86a4b';
      ctx.beginPath();
      ctx.arc(190, 310, 145, Math.PI, 0);
      ctx.lineTo(335, 470);
      ctx.lineTo(45, 470);
      ctx.closePath();
      ctx.fill();
      // Deep navy sun & block
      ctx.fillStyle = '#253c59';
      ctx.fillRect(280, 72, 180, 210);
      ctx.fillStyle = '#e0a938';
      ctx.beginPath();
      ctx.arc(340, 240, 74, 0, Math.PI * 2);
      ctx.fill();
      // Cream cutout circle
      ctx.fillStyle = '#f4eee2';
      ctx.beginPath();
      ctx.arc(190, 300, 56, 0, Math.PI * 2);
      ctx.fill();
      // Sage diagonal accent
      ctx.fillStyle = '#6f8f7a';
      ctx.beginPath();
      ctx.moveTo(45, 80);
      ctx.lineTo(240, 80);
      ctx.lineTo(145, 220);
      ctx.closePath();
      ctx.fill();
      // Bold line detail
      ctx.strokeStyle = '#1f2328';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(60, 440);
      ctx.lineTo(460, 440);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(285, 360, 42, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'art_coastal_horizon': {
      // Soft dawn sky
      const sky = ctx.createLinearGradient(0, 0, 0, size * 0.56);
      sky.addColorStop(0, '#7eb2c9');
      sky.addColorStop(0.65, '#d5e6ed');
      sky.addColorStop(1, '#f7e5cf');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, size, size * 0.56);
      // Glowing sun
      ctx.fillStyle = 'rgba(255, 248, 228, 0.9)';
      ctx.beginPath();
      ctx.arc(320, 200, 44, 0, Math.PI * 2);
      ctx.fill();
      // Distant sea
      const sea = ctx.createLinearGradient(0, size * 0.54, 0, size * 0.82);
      sea.addColorStop(0, '#2a6c8a');
      sea.addColorStop(0.55, '#4c99b0');
      sea.addColorStop(1, '#a9d7db');
      ctx.fillStyle = sea;
      ctx.fillRect(0, size * 0.54, size, size * 0.28);
      // Shimmer reflections
      ctx.fillStyle = 'rgba(255,248,225,0.45)';
      for (let i = 0; i < 12; i++) {
        const y = 285 + i * 10;
        const w = 90 - i * 4 + (i % 3) * 14;
        ctx.fillRect(320 - w / 2, y, w, 3);
      }
      // Sandy beach shore
      const sand = ctx.createLinearGradient(0, size * 0.8, 0, size);
      sand.addColorStop(0, '#e3d3b8');
      sand.addColorStop(1, '#ccb591');
      ctx.fillStyle = sand;
      ctx.fillRect(0, size * 0.8, size, size * 0.2);
      // Foam wave curve
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 408);
      ctx.bezierCurveTo(160, 392, 340, 425, size, 400);
      ctx.stroke();
      // Seabirds
      ctx.strokeStyle = '#3b5869';
      ctx.lineWidth = 2.5;
      for (const [bx, by] of [
        [120, 120],
        [152, 108],
        [176, 134],
      ]) {
        ctx.beginPath();
        ctx.moveTo(bx - 12, by);
        ctx.quadraticCurveTo(bx - 5, by - 8, bx, by);
        ctx.quadraticCurveTo(bx + 5, by - 8, bx + 12, by);
        ctx.stroke();
      }
      break;
    }

    case 'art_botanical_monstera': {
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(0, 0, size, size);
      // Soft beige halo shape
      ctx.fillStyle = '#e7dcc8';
      ctx.beginPath();
      ctx.arc(256, 250, 165, 0, Math.PI * 2);
      ctx.fill();
      // Stem
      ctx.strokeStyle = '#2d583d';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(256, 480);
      ctx.quadraticCurveTo(250, 340, 260, 200);
      ctx.stroke();
      // Main monstera leaf body
      ctx.fillStyle = '#356b49';
      ctx.beginPath();
      ctx.moveTo(256, 92);
      ctx.bezierCurveTo(385, 130, 420, 260, 340, 360);
      ctx.bezierCurveTo(295, 392, 266, 370, 256, 355);
      ctx.bezierCurveTo(246, 370, 217, 392, 172, 360);
      ctx.bezierCurveTo(92, 260, 127, 130, 256, 92);
      ctx.fill();
      // Fenestration cutouts
      ctx.fillStyle = '#e7dcc8';
      for (const [cx, cy, rw, rh, rot] of [
        [170, 195, 42, 12, -0.4],
        [162, 252, 46, 13, -0.2],
        [182, 308, 38, 12, 0.1],
        [342, 195, 42, 12, 0.4],
        [350, 252, 46, 13, 0.2],
        [330, 308, 38, 12, -0.1],
      ]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Midrib & veins
      ctx.strokeStyle = '#6da37b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(256, 118);
      ctx.lineTo(256, 350);
      ctx.stroke();
      for (let vy = 165; vy <= 310; vy += 45) {
        ctx.beginPath();
        ctx.moveTo(256, vy);
        ctx.lineTo(205, vy - 18);
        ctx.moveTo(256, vy);
        ctx.lineTo(307, vy - 18);
        ctx.stroke();
      }
      break;
    }

    case 'art_bauhaus_grid': {
      ctx.fillStyle = '#f4eee2';
      ctx.fillRect(0, 0, size, size);
      const cell = size / 4;
      // Bold Bauhaus cells
      ctx.fillStyle = '#c94032';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cell * 2, 0);
      ctx.lineTo(0, cell * 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#245896';
      ctx.beginPath();
      ctx.arc(cell * 3, cell, cell, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e6b22e';
      ctx.fillRect(cell * 2, cell * 2, cell * 2, cell * 2);

      ctx.fillStyle = '#222427';
      ctx.beginPath();
      ctx.moveTo(cell, cell);
      ctx.arc(cell, cell * 2, cell, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c94032';
      ctx.beginPath();
      ctx.arc(cell * 3, cell * 3, cell * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f4eee2';
      ctx.fillRect(0, cell * 3, cell * 2, cell);
      ctx.fillStyle = '#222427';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(18 + i * 38, cell * 3 + 24, 16, 80);
      }
      // Grid lines
      ctx.strokeStyle = '#222427';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cell * 2, 0);
      ctx.lineTo(cell * 2, size);
      ctx.moveTo(0, cell * 2);
      ctx.lineTo(size, cell * 2);
      ctx.stroke();
      break;
    }

    case 'art_minimal_line': {
      ctx.fillStyle = '#f6f1e8';
      ctx.fillRect(0, 0, size, size);
      // Soft blush & sage organic blobs
      ctx.fillStyle = '#e0b8b0';
      ctx.beginPath();
      ctx.ellipse(210, 230, 120, 150, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cad4c5';
      ctx.beginPath();
      ctx.ellipse(325, 320, 105, 90, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Expressive continuous line portrait
      ctx.strokeStyle = '#27231f';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(190, 420);
      ctx.bezierCurveTo(140, 320, 130, 155, 256, 120);
      ctx.bezierCurveTo(360, 95, 390, 220, 340, 310);
      ctx.bezierCurveTo(300, 380, 250, 395, 240, 320);
      ctx.bezierCurveTo(232, 260, 290, 245, 285, 195);
      ctx.stroke();
      // Closed eye curve & lips
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(185, 222);
      ctx.quadraticCurveTo(212, 240, 238, 220);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(286, 212);
      ctx.quadraticCurveTo(312, 228, 332, 210);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(240, 312);
      ctx.quadraticCurveTo(265, 330, 292, 310);
      ctx.stroke();
      break;
    }

    case 'art_sunset_diptych': {
      // Warm desert sky
      const sky = ctx.createLinearGradient(0, 0, 0, size * 0.6);
      sky.addColorStop(0, '#c86048');
      sky.addColorStop(0.55, '#eb9f67');
      sky.addColorStop(1, '#f7d8aa');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, size, size);
      // Giant sun
      ctx.fillStyle = '#fff0cc';
      ctx.beginPath();
      ctx.arc(256, 220, 92, 0, Math.PI * 2);
      ctx.fill();
      // Layered desert hills
      ctx.fillStyle = '#d17852';
      ctx.beginPath();
      ctx.moveTo(0, 300);
      ctx.bezierCurveTo(150, 250, 330, 340, size, 280);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#9c4c38';
      ctx.beginPath();
      ctx.moveTo(0, 365);
      ctx.bezierCurveTo(180, 410, 310, 320, size, 370);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#4e2d29';
      ctx.beginPath();
      ctx.moveTo(0, 430);
      ctx.bezierCurveTo(200, 405, 360, 455, size, 420);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();
      // Diptych center split bar
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(size / 2 - 8, 0, 16, size);
      break;
    }

    case 'art_gallery_triptych': {
      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(0, 0, size, size);
      const pw = size / 3;
      const palettes = [
        ['#4f7868', '#c8a86a', '#e8dfd0'],
        ['#2f4c69', '#d17c58', '#f0e7d8'],
        ['#7a8d7a', '#354957', '#e6c57a'],
      ];
      for (let i = 0; i < 3; i++) {
        const px = i * pw + 12;
        const w = pw - 24;
        ctx.fillStyle = palettes[i][2];
        ctx.fillRect(px, 24, w, size - 48);
        ctx.fillStyle = palettes[i][0];
        ctx.beginPath();
        ctx.arc(px + w / 2, 195 + i * 24, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palettes[i][1];
        ctx.beginPath();
        ctx.arc(px + w / 2, 375 - i * 18, 44, Math.PI, 0);
        ctx.lineTo(px + w / 2 + 44, 460);
        ctx.lineTo(px + w / 2 - 44, 460);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'art_pop_poster': {
      ctx.fillStyle = '#f5e8d0';
      ctx.fillRect(0, 0, size, size);
      // Bold retro rainbow arcs
      const bands = ['#e04c38', '#f09f32', '#3c8f78', '#2a5894'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(256, 330, 210 - i * 38, Math.PI, 0);
        ctx.fill();
      });
      // Sun disc
      ctx.fillStyle = '#f5e8d0';
      ctx.beginPath();
      ctx.arc(256, 330, 58, 0, Math.PI * 2);
      ctx.fill();
      // Checker lower strip
      ctx.fillStyle = '#222428';
      ctx.fillRect(42, 340, size - 84, 128);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f5e8d0' : '#e04c38';
        ctx.beginPath();
        ctx.arc(92 + i * 66, 404, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default: {
      // Painterly fallback
      const g = ctx.createLinearGradient(0, 0, size, size);
      g.addColorStop(0, '#e8dfd1');
      g.addColorStop(1, '#c5d4d8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#5c7c8a';
      ctx.beginPath();
      ctx.arc(256, 256, 120, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Subtle canvas linen texture overlay
  const rand = mulberry32(hashString(catalogId));
  addSubtleGrain(ctx, size, rand, 10, 4);
  return canvas;
}

export function getArtworkTexture(catalogId: string): THREE.CanvasTexture {
  const existing = artworkCache.get(catalogId);
  if (existing) return existing;
  const canvas = renderArtworkCanvas(catalogId);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  artworkCache.set(catalogId, tex);
  return tex;
}

// =========================================================================
// TILEABLE POOL WATER CAUSTICS TEXTURE
// =========================================================================

export function getCausticTexture(): THREE.CanvasTexture {
  if (cachedCausticTexture) return cachedCausticTexture;

  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Seamless periodic Voronoi distance edge shimmer
  const pts: Array<[number, number]> = [];
  const rand = mulberry32(42077);
  for (let i = 0; i < 24; i++) {
    pts.push([rand(), rand()]);
  }

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      let d1 = 999;
      let d2 = 999;
      for (const [px, py] of pts) {
        let dx = Math.abs(nx - px);
        let dy = Math.abs(ny - py);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const edge = Math.max(0, 1 - (d2 - d1) * 14);
      const glow = Math.pow(edge, 2.2);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(70 + glow * 185);
      data[idx + 1] = Math.round(190 + glow * 65);
      data[idx + 2] = Math.round(220 + glow * 35);
      data[idx + 3] = Math.round(75 + glow * 165);
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = configureTexture(canvas, 2, 2);
  cachedCausticTexture = tex;
  return tex;
}

// =========================================================================
// SMOOTH BLENDED TERRAIN SPLAT CANVAS
// =========================================================================

export function updateTerrainSplatCanvas(
  canvas: HTMLCanvasElement,
  terrain: TerrainState
): void;
export function updateTerrainSplatCanvas(
  canvas: HTMLCanvasElement,
  splatPalette: number[],
  splatRes: number
): void;
export function updateTerrainSplatCanvas(
  canvas: HTMLCanvasElement,
  splatOrTerrain: number[] | TerrainState,
  splatResArg?: number
): void {
  const splatPalette = Array.isArray(splatOrTerrain)
    ? splatOrTerrain
    : splatOrTerrain.splatPalette;
  const splatRes = Array.isArray(splatOrTerrain)
    ? splatResArg ?? (Math.round(Math.sqrt(splatPalette.length)) || 64)
    : splatOrTerrain.splatRes;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.createImageData(w, h);
  const out = imgData.data;

  const paintRgb = TERRAIN_PAINTS.map((p) => hexToRgb(p.color));

  for (let py = 0; py < h; py++) {
    const gz = (py / (h - 1)) * (splatRes - 1);
    const z0 = Math.floor(gz);
    const z1 = Math.min(splatRes - 1, z0 + 1);
    const tz = gz - z0;

    for (let px = 0; px < w; px++) {
      const gx = (px / (w - 1)) * (splatRes - 1);
      const x0 = Math.floor(gx);
      const x1 = Math.min(splatRes - 1, x0 + 1);
      const tx = gx - x0;

      const c00 = paintRgb[splatPalette[z0 * splatRes + x0] ?? 0] ?? paintRgb[0];
      const c10 = paintRgb[splatPalette[z0 * splatRes + x1] ?? 0] ?? paintRgb[0];
      const c01 = paintRgb[splatPalette[z1 * splatRes + x0] ?? 0] ?? paintRgb[0];
      const c11 = paintRgb[splatPalette[z1 * splatRes + x1] ?? 0] ?? paintRgb[0];

      const w00 = (1 - tx) * (1 - tz);
      const w10 = tx * (1 - tz);
      const w01 = (1 - tx) * tz;
      const w11 = tx * tz;

      // Subtle organic grain hash so grass/dirt/stone feel rich
      const n =
        Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
      const grain = (n - Math.floor(n) - 0.5) * 14;
      const wave = Math.sin(px * 0.11 + py * 0.08) * 4;

      const idx = (py * w + px) * 4;
      out[idx] = Math.max(
        0,
        Math.min(255, Math.round(c00[0] * w00 + c10[0] * w10 + c01[0] * w01 + c11[0] * w11 + grain + wave))
      );
      out[idx + 1] = Math.max(
        0,
        Math.min(255, Math.round(c00[1] * w00 + c10[1] * w10 + c01[1] * w01 + c11[1] * w11 + grain + wave))
      );
      out[idx + 2] = Math.max(
        0,
        Math.min(255, Math.round(c00[2] * w00 + c10[2] * w10 + c01[2] * w01 + c11[2] * w11 + grain + wave * 0.7))
      );
      out[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function createTerrainSplatCanvas(
  terrain: TerrainState
): HTMLCanvasElement;
export function createTerrainSplatCanvas(
  splatPalette: number[],
  splatRes: number
): HTMLCanvasElement;
export function createTerrainSplatCanvas(
  splatOrTerrain: number[] | TerrainState,
  splatResArg?: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  if (Array.isArray(splatOrTerrain)) {
    updateTerrainSplatCanvas(
      canvas,
      splatOrTerrain,
      splatResArg ?? (Math.round(Math.sqrt(splatOrTerrain.length)) || 64)
    );
  } else {
    updateTerrainSplatCanvas(canvas, splatOrTerrain);
  }
  return canvas;
}
