import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {IS_FAST_RENDER} from '../config/renderMode';

export interface StoryPaletteConfig {
  enabled: boolean;
  primary?: string;
  accent?: string;
  shadow?: string;
}

export const StoryPaletteContext = createContext<StoryPaletteConfig>({
  enabled: false,
});

export const StoryPaletteProvider: React.FC<{
  value: StoryPaletteConfig;
  children: React.ReactNode;
}> = ({value, children}) => (
  <StoryPaletteContext.Provider value={value}>{children}</StoryPaletteContext.Provider>
);

export type SurfaceKind =
  | 'grass'
  | 'asphalt'
  | 'concrete'
  | 'brick'
  | 'stucco'
  | 'wood'
  | 'roof'
  | 'foliage'
  | 'bark'
  | 'metal'
  | 'studs'
  | 'fabric';

interface TexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const baseCache = new Map<
  SurfaceKind,
  {
    colorCanvas: HTMLCanvasElement;
    bumpCanvas: HTMLCanvasElement;
    normalCanvas: HTMLCanvasElement;
    roughnessCanvas: HTMLCanvasElement;
  }
>();

const painterlyCache = new Map<
  SurfaceKind,
  {
    colorCanvas: HTMLCanvasElement;
    bumpCanvas: HTMLCanvasElement;
    normalCanvas: HTMLCanvasElement;
    roughnessCanvas: HTMLCanvasElement;
  }
>();

/** Fast deterministic hash noise (0..1) */
function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Smooth tileable value noise (wraps cleanly at `period`) */
function tileNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2d(x0, y0, seed);
  const b = hash2d(x1, y0, seed);
  const c = hash2d(x0, y1, seed);
  const d = hash2d(x1, y1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbmTile(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    val += amp * tileNoise(u * freq, v * freq, freq, seed + o * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return val / norm;
}

function generateSurfaceCanvases(kind: SurfaceKind): {
  colorCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
} {
  const cached = baseCache.get(kind);
  if (cached) return cached;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = size;
  roughnessCanvas.height = size;
  const rCtx = roughnessCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const cd = cImg.data;
  const bd = bImg.data;
  const nd = nImg.data;
  const rd = rImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Neutral white-centered brightness multiplier (around 0.80..1.05) so Three.js `color` tints cleanly
      let lum = 0.92;
      let tintR = 1.0;
      let tintG = 1.0;
      let tintB = 1.0;
      let bump = 0.5;

      switch (kind) {
        case 'grass': {
          const macro = fbmTile(u, v, 4, 3, 11);
          const fine = hash2d(x, y, 17);
          const blade = tileNoise(u * 24, v * 12, 24, 23);
          lum = 0.86 + (macro - 0.5) * 0.14 + (blade - 0.5) * 0.06 + (fine - 0.5) * 0.025;
          tintG = 1.02;
          tintR = 0.96 + macro * 0.05;
          bump = 0.35 + blade * 0.35 + macro * 0.2;
          break;
        }
        case 'asphalt': {
          const macro = fbmTile(u, v, 6, 3, 31);
          const grit = hash2d(x, y, 37);
          const pebble = tileNoise(u * 24, v * 24, 24, 41);
          lum = 0.80 + (macro - 0.5) * 0.10 + (grit - 0.5) * 0.07 + (pebble - 0.5) * 0.05;
          bump = 0.35 + grit * 0.25 + pebble * 0.25;
          break;
        }
        case 'concrete': {
          const macro = fbmTile(u, v, 5, 3, 53);
          const grain = hash2d(x, y, 59);
          const seamX = x % 128 < 2 || x % 128 > 126;
          const seamY = y % 128 < 2 || y % 128 > 126;
          const isSeam = seamX || seamY;
          lum = isSeam ? 0.78 : 0.92 + (macro - 0.5) * 0.08 + (grain - 0.5) * 0.025;
          bump = isSeam ? 0.2 : 0.55 + (macro - 0.5) * 0.15;
          break;
        }
        case 'brick': {
          const rows = 8;
          const cols = 4;
          const row = Math.floor(v * rows);
          const rowV = (v * rows) % 1;
          const stagger = (row % 2) * 0.5;
          const col = Math.floor((u * cols + stagger) % cols);
          const colU = (u * cols + stagger) % 1;
          const mortar = rowV < 0.08 || colU < 0.045;
          const brickVar = hash2d(col, row, 71);
          const grain = fbmTile(u, v, 12, 2, 73);
          if (mortar) {
            lum = 0.80 + (grain - 0.5) * 0.04;
            bump = 0.18;
          } else {
            lum = 0.88 + (brickVar - 0.5) * 0.12 + (grain - 0.5) * 0.06;
            bump = 0.68 + (grain - 0.5) * 0.18;
          }
          break;
        }
        case 'stucco': {
          const macro = fbmTile(u, v, 6, 3, 83);
          const fine = hash2d(x, y, 89);
          lum = 0.92 + (macro - 0.5) * 0.08 + (fine - 0.5) * 0.025;
          bump = 0.45 + macro * 0.25 + fine * 0.08;
          break;
        }
        case 'wood': {
          const planks = 6;
          const pRow = Math.floor(v * planks);
          const pLocalV = (v * planks) % 1;
          const seam = pLocalV < 0.04;
          const grain = fbmTile(u * 1, v * 4, 8, 3, 97 + pRow * 7);
          const plankTint = hash2d(pRow, 1, 101);
          lum = seam ? 0.65 : 0.86 + (plankTint - 0.5) * 0.09 + (grain - 0.5) * 0.10;
          bump = seam ? 0.15 : 0.48 + grain * 0.32;
          break;
        }
        case 'roof': {
          const rows = 10;
          const cols = 8;
          const row = Math.floor(v * rows);
          const rv = (v * rows) % 1;
          const stag = (row % 2) * 0.5;
          const col = Math.floor((u * cols + stag) % cols);
          const cu = (u * cols + stag) % 1;
          const gap = rv < 0.07 || cu < 0.04;
          const shade = hash2d(col, row, 113);
          lum = gap ? 0.68 : 0.84 + (shade - 0.5) * 0.10 + rv * 0.08;
          bump = gap ? 0.18 : 0.40 + rv * 0.42;
          break;
        }
        case 'foliage': {
          const clusters = fbmTile(u, v, 8, 3, 131);
          const leaf = tileNoise(u * 20, v * 20, 20, 137);
          lum = 0.82 + (clusters - 0.5) * 0.18 + (leaf - 0.5) * 0.10;
          tintG = 1.03;
          bump = 0.30 + clusters * 0.38 + leaf * 0.22;
          break;
        }
        case 'bark': {
          const ridges = fbmTile(u * 3, v * 0.5, 8, 3, 149);
          const fine = hash2d(x, y, 151);
          lum = 0.78 + (ridges - 0.5) * 0.22 + (fine - 0.5) * 0.04;
          bump = ridges * 0.72 + fine * 0.12;
          break;
        }
        case 'metal': {
          const streak = fbmTile(u * 0.5, v * 4, 10, 2, 163);
          lum = 0.90 + (streak - 0.5) * 0.08;
          bump = 0.48 + (streak - 0.5) * 0.18;
          break;
        }
        case 'fabric': {
          const weaveX = Math.sin(u * Math.PI * 64) * 0.5 + 0.5;
          const weaveY = Math.sin(v * Math.PI * 64) * 0.5 + 0.5;
          const macro = fbmTile(u, v, 5, 2, 191);
          lum = 0.88 + (macro - 0.5) * 0.07 + (weaveX * weaveY - 0.25) * 0.05;
          bump = 0.4 + weaveX * weaveY * 0.35;
          break;
        }
        case 'studs': {
          const cells = 4;
          const cx = ((u * cells) % 1) - 0.5;
          const cy = ((v * cells) % 1) - 0.5;
          const dist = Math.sqrt(cx * cx + cy * cy);
          const onStud = dist < 0.28;
          const onRim = dist >= 0.24 && dist < 0.31;
          lum = onRim ? 0.88 : onStud ? 1.02 : 0.95;
          bump = onStud ? 0.88 : onRim ? 0.38 : 0.48;
          break;
        }
      }

      const r = Math.max(0, Math.min(255, Math.round(lum * tintR * 255)));
      const g = Math.max(0, Math.min(255, Math.round(lum * tintG * 255)));
      const b = Math.max(0, Math.min(255, Math.round(lum * tintB * 255)));
      cd[idx] = r;
      cd[idx + 1] = g;
      cd[idx + 2] = b;
      cd[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.round(bump * 255)));
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;

      // Micro-roughness variation centered near 0.88..1.0 so material.roughness scales cleanly
      const roughVal = Math.max(0, Math.min(255, Math.round((0.86 + (1 - bump) * 0.14) * 255)));
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;
    }
  }

  // Sobel gradient from bump heights -> tangent-space normalMap
  const strength = 2.0;
  const sampleH = (sx: number, sy: number) => {
    const wx = ((sx % size) + size) % size;
    const wy = ((sy % size) + size) % size;
    return bd[(wy * size + wx) * 4] / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx =
        sampleH(x + 1, y - 1) +
        2 * sampleH(x + 1, y) +
        sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x - 1, y) + sampleH(x - 1, y + 1));
      const dy =
        sampleH(x - 1, y + 1) +
        2 * sampleH(x, y + 1) +
        sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x, y - 1) + sampleH(x + 1, y - 1));
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nd[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const pair = {colorCanvas, bumpCanvas, normalCanvas, roughnessCanvas};
  baseCache.set(kind, pair);
  return pair;
}

function generatePainterlyCanvases(kind: SurfaceKind): {
  colorCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
} {
  const cached = painterlyCache.get(kind);
  if (cached) return cached;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = size;
  roughnessCanvas.height = size;
  const rCtx = roughnessCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  // Kind-specific seed and brush orientation
  const kindSeeds: Record<SurfaceKind, number> = {
    grass: 211,
    asphalt: 223,
    concrete: 227,
    brick: 229,
    stucco: 233,
    wood: 239,
    roof: 241,
    foliage: 251,
    bark: 257,
    metal: 263,
    studs: 269,
    fabric: 271,
  };
  const seed = kindSeeds[kind];

  // Base smooth painterly wash (neutral white-centered so material color tints cleanly)
  const baseImg = cCtx.createImageData(size, size);
  const bdBase = baseImg.data;
  const bumpBaseImg = bCtx.createImageData(size, size);
  const bpBase = bumpBaseImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Gentle vertical cavity shading
    const edgeV = Math.min(v, 1 - v);
    const cavityV = 0.96 + 0.04 * Math.min(1, edgeV * 6);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const edgeU = Math.min(u, 1 - u);
      const cavity = cavityV * (0.97 + 0.03 * Math.min(1, edgeU * 6));

      const macro = fbmTile(u, v, 3, 2, seed);
      const warmCool = (macro - 0.5) * 22;
      let lum = (0.91 + (macro - 0.5) * 0.09) * cavity;
      let bump = 0.5 + (macro - 0.5) * 0.14;

      if (kind === 'concrete') {
        const seam = x % 128 < 2 || y % 128 < 2;
        if (seam) {
          lum *= 0.87;
          bump = 0.3;
        }
      } else if (kind === 'asphalt') {
        lum *= 0.94;
      } else if (kind === 'wood') {
        const pLocalV = (v * 6) % 1;
        if (pLocalV < 0.035) {
          lum *= 0.78;
          bump = 0.25;
        }
      } else if (kind === 'brick') {
        const row = Math.floor(v * 8);
        const rowV = (v * 8) % 1;
        const colU = (u * 4 + (row % 2) * 0.5) % 1;
        if (rowV < 0.07 || colU < 0.04) {
          lum *= 0.86;
          bump = 0.28;
        }
      } else if (kind === 'roof') {
        const row = Math.floor(v * 10);
        const rv = (v * 10) % 1;
        const cu = (u * 8 + (row % 2) * 0.5) % 1;
        if (rv < 0.06 || cu < 0.035) {
          lum *= 0.8;
          bump = 0.28;
        } else {
          lum *= 0.95 + rv * 0.07;
        }
      } else if (kind === 'studs') {
        const cx = ((u * 4) % 1) - 0.5;
        const cy = ((v * 4) % 1) - 0.5;
        const dist = Math.sqrt(cx * cx + cy * cy);
        if (dist >= 0.24 && dist < 0.31) {
          lum *= 0.9;
          bump = 0.36;
        } else if (dist < 0.24) {
          lum *= 1.03;
          bump = 0.82;
        }
      }

      bdBase[idx] = Math.max(0, Math.min(255, Math.round(lum * 255 + warmCool * 0.6)));
      bdBase[idx + 1] = Math.max(0, Math.min(255, Math.round(lum * 255 + warmCool * 0.15)));
      bdBase[idx + 2] = Math.max(0, Math.min(255, Math.round(lum * 255 - warmCool * 0.65)));
      bdBase[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.round(bump * 255)));
      bpBase[idx] = bv;
      bpBase[idx + 1] = bv;
      bpBase[idx + 2] = bv;
      bpBase[idx + 3] = 255;
    }
  }
  cCtx.putImageData(baseImg, 0, 0);
  bCtx.putImageData(bumpBaseImg, 0, 0);

  // Layered oriented soft-edged painterly brushstroke dabs (seamless wrap across edges)
  const dabCount =
    kind === 'foliage' || kind === 'grass' ? 140 : kind === 'concrete' || kind === 'asphalt' ? 96 : 112;

  const drawWrappedDab = (
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    rx: number,
    ry: number,
    angle: number,
    fillStyle: string,
    alpha: number,
  ) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillStyle;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = dx + ox * size;
        const py = dy + oy * size;
        if (px + rx < -ry || px - rx > size + ry || py + ry < -rx || py - ry > size + rx) {
          continue;
        }
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  for (let i = 0; i < dabCount; i++) {
    const r0 = hash2d(i, 1, seed);
    const r1 = hash2d(i, 2, seed);
    const r2 = hash2d(i, 3, seed);
    const r3 = hash2d(i, 4, seed);
    const r4 = hash2d(i, 5, seed);

    const dx = r0 * size;
    const dy = r1 * size;

    let rx = 18 + r2 * 22;
    let ry = 5 + r3 * 8;
    let baseAngle = (r4 - 0.5) * 0.5;

    if (kind === 'wood' || kind === 'brick' || kind === 'roof') {
      rx = 22 + r2 * 26;
      ry = 4 + r3 * 6;
      baseAngle = (r4 - 0.5) * 0.12;
    } else if (kind === 'bark' || kind === 'metal') {
      rx = 20 + r2 * 24;
      ry = 4 + r3 * 6;
      baseAngle = Math.PI * 0.5 + (r4 - 0.5) * 0.16;
    } else if (kind === 'grass' || kind === 'foliage') {
      rx = 12 + r2 * 16;
      ry = 6 + r3 * 9;
      baseAngle = (r4 - 0.5) * 1.4;
    } else if (kind === 'asphalt' || kind === 'concrete') {
      rx = 20 + r2 * 26;
      ry = 8 + r3 * 12;
      baseAngle = (r4 - 0.5) * 0.8;
    }

    // Subtle warm/cool painterly tonal shift
    const isWarm = r4 > 0.48;
    const vBase = isWarm ? 236 + Math.round(r2 * 18) : 206 + Math.round(r2 * 20);
    const rCol = Math.min(255, vBase + (isWarm ? 8 : -5));
    const gCol = Math.min(255, vBase + (isWarm ? 2 : -1));
    const bCol = Math.min(255, vBase + (isWarm ? -6 : 9));
    const dabAlpha = kind === 'studs' ? 0.12 : 0.18 + r3 * 0.14;

    drawWrappedDab(
      cCtx,
      dx,
      dy,
      rx,
      ry,
      baseAngle,
      `rgb(${rCol},${gCol},${bCol})`,
      dabAlpha,
    );

    const bVal = isWarm ? 148 + Math.round(r3 * 22) : 108 + Math.round(r3 * 20);
    drawWrappedDab(
      bCtx,
      dx,
      dy,
      rx * 0.9,
      ry * 0.85,
      baseAngle,
      `rgb(${bVal},${bVal},${bVal})`,
      0.16,
    );
  }
  cCtx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  // Read back bump for Sobel normal map and matte painterly roughness map
  const bd = bCtx.getImageData(0, 0, size, size).data;
  const nd = nImg.data;
  const rd = rImg.data;
  const strength = 1.15;
  const sampleH = (sx: number, sy: number) => {
    const wx = ((sx % size) + size) % size;
    const wy = ((sy % size) + size) % size;
    return bd[(wy * size + wx) * 4] / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx =
        sampleH(x + 1, y - 1) +
        2 * sampleH(x + 1, y) +
        sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x - 1, y) + sampleH(x - 1, y + 1));
      const dy =
        sampleH(x - 1, y + 1) +
        2 * sampleH(x, y + 1) +
        sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x, y - 1) + sampleH(x + 1, y - 1));
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nd[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;

      const h = bd[idx] / 255;
      const roughVal = Math.max(0, Math.min(255, Math.round((0.91 + (1 - h) * 0.08) * 255)));
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const pair = {colorCanvas, bumpCanvas, normalCanvas, roughnessCanvas};
  painterlyCache.set(kind, pair);
  return pair;
}

const repeatCache = new Map<string, TexturePair>();

export function getSurfaceTextures(
  kind: SurfaceKind,
  repeat: [number, number] = [1, 1],
  painterly = false,
): TexturePair {
  const key = `${painterly ? 'p:' : ''}${kind}:${repeat[0]}x${repeat[1]}`;
  const cached = repeatCache.get(key);
  if (cached) return cached;

  const {colorCanvas, bumpCanvas, normalCanvas, roughnessCanvas} = painterly
    ? generatePainterlyCanvases(kind)
    : generateSurfaceCanvases(kind);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = IS_FAST_RENDER ? 1 : 4;
  if (IS_FAST_RENDER) {
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
  }
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat[0], repeat[1]);
  bumpMap.anisotropy = IS_FAST_RENDER ? 1 : 4;
  if (IS_FAST_RENDER) {
    bumpMap.generateMipmaps = false;
    bumpMap.minFilter = THREE.LinearFilter;
  }
  bumpMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat[0], repeat[1]);
  normalMap.anisotropy = IS_FAST_RENDER ? 1 : 4;
  if (IS_FAST_RENDER) {
    normalMap.generateMipmaps = false;
    normalMap.minFilter = THREE.LinearFilter;
  }
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughnessCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);
  roughnessMap.anisotropy = IS_FAST_RENDER ? 1 : 4;
  if (IS_FAST_RENDER) {
    roughnessMap.generateMipmaps = false;
    roughnessMap.minFilter = THREE.LinearFilter;
  }
  roughnessMap.needsUpdate = true;

  const pair = {map, bumpMap, normalMap, roughnessMap};
  repeatCache.set(key, pair);
  return pair;
}

export interface NoiseMaterialProps {
  kind: SurfaceKind;
  color?: string;
  repeat?: [number, number];
  roughness?: number;
  metalness?: number;
  bumpScale?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

/** Drop-in textured + noisy PBR material for Roblox Three.js environments */
export const NoiseMaterial: React.FC<NoiseMaterialProps> = ({
  kind,
  color = '#ffffff',
  repeat = [1, 1],
  roughness = 0.85,
  metalness = 0.04,
  bumpScale = 0.08,
  emissive,
  emissiveIntensity = 0,
}) => {
  const palette = useContext(StoryPaletteContext);
  const painterly = Boolean(palette.enabled);

  const {map, bumpMap, normalMap, roughnessMap} = useMemo(
    () => getSurfaceTextures(kind, repeat, painterly),
    [kind, repeat[0], repeat[1], painterly],
  );
  const normalScale = useMemo(
    () => new THREE.Vector2(painterly ? 0.28 : 0.45, painterly ? 0.28 : 0.45),
    [painterly],
  );

  const harmonizedColor = useMemo(() => {
    if (!painterly) return color;
    const base = new THREE.Color(color);
    const lum = base.r * 0.299 + base.g * 0.587 + base.b * 0.114;
    if (lum < 0.42 && palette.shadow) {
      base.lerp(new THREE.Color(palette.shadow), 0.26);
    } else if (palette.primary) {
      base.lerp(new THREE.Color(palette.primary), 0.22);
    }
    // Pure material color balance (no VFX/filters): restore saturation lost in RGB lerp
    // and widen light-vs-shadow separation around mid-lightness to match reference richness.
    const hsl = {h: 0, s: 0, l: 0};
    base.getHSL(hsl);
    const liftedSat = Math.min(0.88, Math.max(0, hsl.s + (hsl.s > 0.04 ? 0.14 : 0)));
    const contrastL = Math.min(0.96, Math.max(0.04, 0.48 + (hsl.l - 0.48) * 1.24));
    base.setHSL(hsl.h, liftedSat, contrastL);
    return `#${base.getHexString()}`;
  }, [color, painterly, palette.primary, palette.shadow]);

  const effectiveRoughness = painterly
    ? Math.max(roughness, kind === 'metal' ? 0.52 : 0.82)
    : roughness;
  const effectiveBumpScale = painterly ? bumpScale * 0.6 : bumpScale;

  if (IS_FAST_RENDER) {
    if ((metalness ?? 0) < 0.35) {
      return (
        <meshLambertMaterial
          color={harmonizedColor}
          map={map}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      );
    }
    return (
      <meshStandardMaterial
        color={harmonizedColor}
        map={map}
        roughness={effectiveRoughness}
        metalness={metalness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  return (
    <meshStandardMaterial
      color={harmonizedColor}
      map={map}
      bumpMap={bumpMap}
      bumpScale={effectiveBumpScale}
      normalMap={normalMap}
      normalScale={normalScale}
      roughnessMap={roughnessMap}
      roughness={effectiveRoughness}
      metalness={metalness}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
    />
  );
};
