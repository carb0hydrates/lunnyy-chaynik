import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {useCurrentFrame} from 'remotion';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {FAST_PROP_SEGMENTS, IS_FAST_RENDER} from '../config/renderMode';

export type ModularPropType =
  | 'containment_pod'
  | 'glowing_portal'
  | 'floating_monolith'
  | 'laser_grid'
  | 'golden_altar'
  | 'holo_terminal'
  | 'ritual_circle'
  | 'crystal_cluster'
  | 'street_lamp'
  | 'neon_sign'
  | 'trophy_pedestal'
  | 'vending_machine'
  | 'security_desk'
  | 'party_arch'
  | 'park_bench'
  | 'potted_plant'
  | 'cafe_table'
  | 'bulletin_board'
  | 'locker_bank'
  | 'trash_bin'
  | 'easel_canvas'
  | 'sticky_note'
  | 'newspaper'
  | 'framed_portrait'
  | 'sign_plaque'
  | 'giant_lock';

export interface ModularPropSpec {
  id?: string;
  type: ModularPropType;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  insertText?: string[];
}

export const VALID_MODULAR_PROPS: ModularPropType[] = [
  'containment_pod',
  'glowing_portal',
  'floating_monolith',
  'laser_grid',
  'golden_altar',
  'holo_terminal',
  'ritual_circle',
  'crystal_cluster',
  'street_lamp',
  'neon_sign',
  'trophy_pedestal',
  'vending_machine',
  'security_desk',
  'party_arch',
  'park_bench',
  'potted_plant',
  'cafe_table',
  'bulletin_board',
  'locker_bank',
  'trash_bin',
  'easel_canvas',
  'sticky_note',
  'newspaper',
  'framed_portrait',
  'sign_plaque',
  'giant_lock',
];

type ReadableCanvasType =
  | 'easel_canvas'
  | 'sticky_note'
  | 'newspaper'
  | 'framed_portrait'
  | 'sign_plaque'
  | 'giant_lock'
  | 'bulletin_board';

const readableTextureCache = new Map<string, THREE.CanvasTexture>();

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const result: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      result.push(current);
      if (result.length >= maxLines) return result;
      current = words[i];
    }
  }
  if (result.length < maxLines) {
    result.push(current);
  }
  return result;
}

export function createReadableCanvasTexture(
  type: ReadableCanvasType,
  lines: string[],
  accentColor = '#38bdf8',
): THREE.CanvasTexture {
  const cleanLines = lines.map((l) => String(l ?? '').trim()).filter(Boolean);
  const key = `${type}|${accentColor}|${cleanLines.join('\n')}`;
  const cached = readableTextureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const accent = /^#[0-9a-fA-F]{3,8}$/.test(accentColor) ? accentColor : '#38bdf8';

  if (type === 'sticky_note') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(1, '#fde68a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle paper rule lines & top adhesive strip
    ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
    ctx.fillRect(0, 0, size, 64);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.18)';
    ctx.lineWidth = 2;
    for (let y = 136; y < size - 40; y += 64) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(size - 40, y);
      ctx.stroke();
    }

    // Corner curl hint
    ctx.fillStyle = 'rgba(120, 53, 15, 0.12)';
    ctx.beginPath();
    ctx.moveTo(size - 56, size);
    ctx.lineTo(size, size - 56);
    ctx.lineTo(size, size);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(146, 64, 14, 0.32)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);

    const displayLines = cleanLines.length > 0 ? cleanLines : ['NOTE'];
    const headline = displayLines[0];
    ctx.fillStyle = '#1f2937';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 62px system-ui, -apple-system, sans-serif';
    const headWrapped = wrapCanvasText(ctx, headline.toUpperCase(), size - 84, 3);
    const bodyLines = displayLines.slice(1);
    const totalHeight = headWrapped.length * 64 + bodyLines.length * 46;
    let cy = size * 0.52 - totalHeight * 0.5 + 24;
    for (const ln of headWrapped) {
      ctx.fillText(ln, size * 0.5, cy);
      cy += 64;
    }
    ctx.font = '600 34px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#374151';
    for (const raw of bodyLines.slice(0, 3)) {
      for (const ln of wrapCanvasText(ctx, raw, size - 88, 2)) {
        ctx.fillText(ln, size * 0.5, cy);
        cy += 44;
      }
    }
  } else if (type === 'newspaper') {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, size, size);

    // Outer frame & masthead
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.fillStyle = '#111827';
    ctx.fillRect(30, 34, size - 60, 62);
    ctx.fillStyle = '#f9fafb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('DAILY CHRONICLE', size * 0.5, 65);

    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, 112);
    ctx.lineTo(size - 30, 112);
    ctx.stroke();

    const displayLines = cleanLines.length > 0 ? cleanLines : ['BREAKING NEWS'];
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 58px Georgia, serif';
    const headWrapped = wrapCanvasText(ctx, displayLines[0].toUpperCase(), size - 72, 3);
    let cy = 158;
    for (const ln of headWrapped) {
      ctx.fillText(ln, size * 0.5, cy);
      cy += 54;
    }

    // Accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(48, cy - 12, size - 96, 8);
    cy += 24;

    // Two-column simulated copy lines + subheadline
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#374151';
    for (const extra of displayLines.slice(1, 3)) {
      for (const ln of wrapCanvasText(ctx, extra, size - 96, 2)) {
        ctx.fillText(ln, 48, cy);
        cy += 34;
      }
    }

    ctx.fillStyle = 'rgba(31, 41, 55, 0.24)';
    const colW = (size - 120) * 0.5;
    for (let y = Math.max(cy + 14, 326); y < size - 48; y += 18) {
      ctx.fillRect(48, y, colW - 8, 8);
      ctx.fillRect(48 + colW + 16, y, colW - 8, 8);
    }
  } else if (type === 'easel_canvas') {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#faf6ee');
    bg.addColorStop(1, '#ede5d5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Painterly subtle horizon & swatch bands
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(28, 28, size - 56, 210);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(28, 290);
    ctx.quadraticCurveTo(160, 210, 290, 270);
    ctx.quadraticCurveTo(400, 315, size - 28, 240);
    ctx.lineTo(size - 28, size - 28);
    ctx.lineTo(28, size - 28);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, size - 40, size - 40);

    const displayLines = cleanLines.length > 0 ? cleanLines : ['STUDY'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 54px Georgia, serif';
    const headWrapped = wrapCanvasText(ctx, displayLines[0], size - 96, 3);
    let cy = 225 - (headWrapped.length - 1) * 32;
    for (const ln of headWrapped) {
      ctx.fillText(ln, size * 0.5, cy);
      cy += 64;
    }
    if (displayLines.length > 1) {
      ctx.font = '600 30px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#334155';
      for (const extra of displayLines.slice(1, 3)) {
        for (const ln of wrapCanvasText(ctx, extra, size - 104, 2)) {
          ctx.fillText(ln, size * 0.5, cy + 18);
          cy += 38;
        }
      }
    }
  } else if (type === 'framed_portrait') {
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.4, 40, size * 0.5, size * 0.5, size * 0.65);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Gilded mat border
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, size - 48, size - 48);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, size - 84, size - 84);

    // Stylized silhouette bust
    ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(size * 0.5, 196, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.5, 360, 128, Math.PI, 0);
    ctx.fill();

    // Nameplate bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(58, 378, size - 116, 78);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 378, size - 116, 78);

    const displayLines = cleanLines.length > 0 ? cleanLines : ['PORTRAIT'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px Georgia, serif';
    const plate = wrapCanvasText(ctx, displayLines[0].toUpperCase(), size - 148, 2);
    if (plate.length === 1) {
      ctx.fillText(plate[0], size * 0.5, 417);
    } else {
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText(plate[0], size * 0.5, 403);
      ctx.fillText(plate[1], size * 0.5, 433);
    }
  } else if (type === 'sign_plaque') {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.strokeRect(22, 22, size - 44, size - 44);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, size - 84, size - 84);

    // Corner rivets
    ctx.fillStyle = '#cbd5e1';
    const rivets = [
      [56, 56],
      [size - 56, 56],
      [56, size - 56],
      [size - 56, size - 56],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    const displayLines = cleanLines.length > 0 ? cleanLines : ['NOTICE'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 58px system-ui, -apple-system, sans-serif';
    const headWrapped = wrapCanvasText(ctx, displayLines[0].toUpperCase(), size - 116, 3);
    const bodyLines = displayLines.slice(1, 3);
    let cy = size * 0.48 - (headWrapped.length - 1) * 34 - bodyLines.length * 16;
    for (const ln of headWrapped) {
      ctx.fillText(ln, size * 0.5, cy);
      cy += 68;
    }
    ctx.fillStyle = accent;
    ctx.fillRect(108, cy - 16, size - 216, 6);
    cy += 22;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    for (const raw of bodyLines) {
      for (const ln of wrapCanvasText(ctx, raw, size - 120, 2)) {
        ctx.fillText(ln, size * 0.5, cy);
        cy += 40;
      }
    }
  } else if (type === 'giant_lock') {
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle warning top/bottom bands
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, size, 40);
    ctx.fillRect(0, size - 40, size, 40);

    // Keyhole emblem in upper center
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(size * 0.5, 190, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.5 - 30, 224);
    ctx.lineTo(size * 0.5 + 30, 224);
    ctx.lineTo(size * 0.5 + 48, 324);
    ctx.lineTo(size * 0.5 - 48, 324);
    ctx.closePath();
    ctx.fill();

    // Label below keyhole
    const displayLines = cleanLines.length > 0 ? cleanLines : ['LOCKED'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
    const wrapped = wrapCanvasText(ctx, displayLines[0].toUpperCase(), size - 72, 2);
    let cy = wrapped.length > 1 ? 378 : 402;
    for (const ln of wrapped) {
      ctx.fillText(ln, size * 0.5, cy);
      cy += 54;
    }
  } else {
    // bulletin_board cork background
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#c27834');
    bg.addColorStop(1, '#9a5b24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(69, 26, 3, 0.16)';
    for (let i = 0; i < 160; i++) {
      const px = ((i * 73) % (size - 16)) + 8;
      const py = ((i * 137) % (size - 16)) + 8;
      ctx.fillRect(px, py, 6, 4);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = IS_FAST_RENDER ? 1 : 4;
  if (IS_FAST_RENDER) {
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
  }
  texture.needsUpdate = true;
  readableTextureCache.set(key, texture);
  return texture;
}

const roundedBoxCache = new Map<string, RoundedBoxGeometry>();

function getCachedRoundedBox(
  w: number,
  h: number,
  d: number,
  radius: number,
): RoundedBoxGeometry {
  const seg = FAST_PROP_SEGMENTS;
  const key = `${w}x${h}x${d}:${seg}:${radius}`;
  let geo = roundedBoxCache.get(key);
  if (!geo) {
    geo = new RoundedBoxGeometry(w, h, d, seg, radius);
    roundedBoxCache.set(key, geo);
  }
  return geo;
}

const SingleModularProp: React.FC<{spec: ModularPropSpec; idx: number}> = ({spec, idx}) => {
  const frame = useCurrentFrame();
  const hover = Math.sin(frame * 0.06 + idx) * 0.22;
  const spin = frame * 0.025 + idx;
  const col = spec.color || '#38bdf8';
  const sc = typeof spec.scale === 'number' && Number.isFinite(spec.scale) ? spec.scale : 1;

  const monolithGeo = getCachedRoundedBox(1.1, 3.2, 0.7, 0.12);
  const altarGeo = getCachedRoundedBox(1.8, 1.1, 1.4, 0.1);
  const terminalGeo = getCachedRoundedBox(1.4, 1.2, 0.8, 0.08);

  // Shared rounded geometries for architectural & street/interior props
  const lampBaseGeo = getCachedRoundedBox(0.65, 0.35, 0.65, 0.07);
  const lampArmGeo = getCachedRoundedBox(0.85, 0.14, 0.16, 0.04);
  const lampHeadGeo = getCachedRoundedBox(0.55, 0.24, 0.42, 0.06);

  const signBackGeo = getCachedRoundedBox(2.6, 1.15, 0.18, 0.06);
  const signBarHGeo = getCachedRoundedBox(2.35, 0.1, 0.12, 0.03);
  const signBarVGeo = getCachedRoundedBox(0.1, 0.9, 0.12, 0.03);

  const pedBaseGeo = getCachedRoundedBox(1.5, 0.35, 1.5, 0.08);
  const pedColGeo = getCachedRoundedBox(1.0, 1.1, 1.0, 0.08);
  const pedTrimGeo = getCachedRoundedBox(1.15, 0.14, 1.15, 0.04);

  const vendBodyGeo = getCachedRoundedBox(1.55, 2.7, 1.05, 0.1);
  const vendGlassGeo = getCachedRoundedBox(1.15, 1.35, 0.12, 0.04);
  const vendChuteGeo = getCachedRoundedBox(0.95, 0.38, 0.14, 0.04);

  const deskMainGeo = getCachedRoundedBox(2.9, 1.1, 1.05, 0.08);
  const deskTopGeo = getCachedRoundedBox(3.05, 0.12, 1.18, 0.04);
  const deskMonitorGeo = getCachedRoundedBox(0.75, 0.5, 0.08, 0.02);

  const archBaseGeo = getCachedRoundedBox(0.65, 0.45, 0.65, 0.08);

  // Realistic everyday props
  const benchSeatGeo = getCachedRoundedBox(2.2, 0.14, 0.65, 0.04);
  const benchBackGeo = getCachedRoundedBox(2.2, 0.52, 0.12, 0.04);
  const benchLegGeo = getCachedRoundedBox(0.14, 0.55, 0.58, 0.03);
  const plantPotGeo = getCachedRoundedBox(0.75, 0.68, 0.75, 0.08);
  const tableTopGeo = getCachedRoundedBox(1.35, 0.1, 1.35, 0.04);
  const boardFrameGeo = getCachedRoundedBox(2.3, 1.45, 0.16, 0.05);
  const lockerBodyGeo = getCachedRoundedBox(1.85, 2.75, 0.75, 0.06);
  const trashBodyGeo = getCachedRoundedBox(0.78, 1.15, 0.78, 0.08);

  // Readable in-world storytelling props
  const easelFrameGeo = getCachedRoundedBox(1.9, 1.65, 0.14, 0.04);
  const portraitFrameGeo = getCachedRoundedBox(1.75, 2.05, 0.18, 0.05);
  const plaqueBackGeo = getCachedRoundedBox(2.1, 1.25, 0.16, 0.05);
  const lockBodyGeo = getCachedRoundedBox(1.55, 1.65, 0.65, 0.14);
  const newspaperStandGeo = getCachedRoundedBox(1.45, 0.12, 1.15, 0.03);

  const insertLines = Array.isArray(spec.insertText) ? spec.insertText : [];
  const readableKey = insertLines.join('\n');

  const readableTex = useMemo(() => {
    if (
      spec.type === 'easel_canvas' ||
      spec.type === 'sticky_note' ||
      spec.type === 'newspaper' ||
      spec.type === 'framed_portrait' ||
      spec.type === 'sign_plaque' ||
      spec.type === 'giant_lock' ||
      spec.type === 'bulletin_board'
    ) {
      return createReadableCanvasTexture(spec.type, insertLines, col);
    }
    return null;
  }, [spec.type, readableKey, col]);

  const bulletinNotes = useMemo(() => {
    if (spec.type !== 'bulletin_board' || insertLines.length === 0) return [];
    const positions: Array<[number, number, number]> = [
      [-0.62, 0.22, -0.06],
      [0.02, -0.14, 0.04],
      [0.64, 0.18, -0.08],
      [-0.36, -0.34, 0.05],
    ];
    return insertLines.slice(0, 4).map((text, i) => ({
      text,
      pos: positions[i],
      tex: createReadableCanvasTexture('sticky_note', [text], col),
    }));
  }, [spec.type, readableKey, col]);

  return (
    <group position={spec.position} rotation={spec.rotation ?? [0, 0, 0]} scale={sc}>
      {spec.type === 'containment_pod' && (
        <group>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.9, 1.0, 0.6, 16]} />
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.78, 0.78, 3.2, 16]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={0.85}
              transparent
              opacity={0.45}
            />
          </mesh>
          <mesh position={[0, 3.9, 0]} castShadow>
            <cylinderGeometry args={[0.95, 0.9, 0.4, 16]} />
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.75} />
          </mesh>
        </group>
      )}

      {spec.type === 'glowing_portal' && (
        <group position={[0, 2.4, 0]}>
          <mesh>
            <torusGeometry args={[1.9, 0.18, 12, 32]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.7} />
          </mesh>
          <mesh rotation={[0, 0, spin]}>
            <torusGeometry args={[1.55, 0.08, 10, 28]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'floating_monolith' && (
        <group position={[0, 2.3 + hover, 0]} rotation={[0, spin * 0.4, 0]}>
          <mesh geometry={monolithGeo} castShadow>
            <meshStandardMaterial color="#1e1b4b" roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.37]}>
            <octahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'laser_grid' && (
        <group>
          {[-1.5, 1.5].map((x) => (
            <mesh key={x} position={[x, 1.6, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 3.2, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.8} />
            </mesh>
          ))}
          {[0.8, 1.6, 2.4].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI * 0.5]}>
              <cylinderGeometry args={[0.035, 0.035, 3.0, 8]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'golden_altar' && (
        <group>
          <mesh geometry={altarGeo} position={[0, 0.55, 0]} castShadow>
            <meshStandardMaterial color="#eab308" roughness={0.28} metalness={0.78} />
          </mesh>
          <mesh position={[0, 1.55 + hover * 0.5, 0]} rotation={[0, spin, 0]}>
            <octahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={2.3}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'holo_terminal' && (
        <group>
          <mesh geometry={terminalGeo} position={[0, 0.6, 0]} castShadow>
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[0, 1.6, 0]} rotation={[-0.25, 0, 0]}>
            <planeGeometry args={[1.3, 0.8]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={1.9}
              transparent
              opacity={0.75}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'ritual_circle' && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI * 0.5, 0, spin * 0.3]}>
          <ringGeometry args={[1.6, 1.85, 32]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      )}

      {spec.type === 'crystal_cluster' && (
        <group>
          <mesh position={[0, 1.1, 0]} castShadow>
            <coneGeometry args={[0.42, 2.2, 6]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.6} roughness={0.18} />
          </mesh>
          <mesh position={[-0.45, 0.75, 0.2]} rotation={[0.2, 0, 0.35]} castShadow>
            <coneGeometry args={[0.28, 1.5, 6]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.4} roughness={0.18} />
          </mesh>
        </group>
      )}

      {spec.type === 'street_lamp' && (
        <group>
          <mesh geometry={lampBaseGeo} position={[0, 0.175, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="concrete" color="#334155" roughness={0.75} metalness={0.25} />
          </mesh>
          <mesh position={[0, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, 3.6, 12]} />
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.42} metalness={0.72} />
          </mesh>
          <mesh geometry={lampArmGeo} position={[0.36, 3.85, 0]} castShadow>
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.42} metalness={0.72} />
          </mesh>
          <mesh geometry={lampHeadGeo} position={[0.72, 3.74, 0]} castShadow>
            <NoiseMaterial kind="metal" color="#0f172a" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0.72, 3.58, 0]}>
            <sphereGeometry args={[0.18, 12, 12]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'neon_sign' && (
        <group position={[0, 2.3, 0]}>
          <mesh geometry={signBackGeo} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color="#0f172a" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh geometry={signBarHGeo} position={[0, 0.46, 0.08]}>
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          <mesh geometry={signBarHGeo} position={[0, -0.46, 0.08]}>
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          <mesh geometry={signBarVGeo} position={[-1.12, 0, 0.08]}>
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          <mesh geometry={signBarVGeo} position={[1.12, 0, 0.08]}>
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.1]} rotation={[0, 0, spin * 0.5]}>
            <octahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.8} toneMapped={false} />
          </mesh>
          {[-0.8, 0.8].map((px) => (
            <mesh key={px} position={[px, -1.4, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 1.8, 10]} />
              <NoiseMaterial kind="metal" color="#1e293b" roughness={0.45} metalness={0.7} />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'trophy_pedestal' && (
        <group>
          <mesh geometry={pedBaseGeo} position={[0, 0.175, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="stucco" color="#e2e8f0" roughness={0.35} metalness={0.08} />
          </mesh>
          <mesh geometry={pedColGeo} position={[0, 0.9, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="stucco" color="#cbd5e1" roughness={0.38} metalness={0.08} />
          </mesh>
          <mesh geometry={pedTrimGeo} position={[0, 1.48, 0]} castShadow>
            <meshStandardMaterial color="#eab308" roughness={0.28} metalness={0.82} />
          </mesh>
          <group position={[0, 2.02 + hover * 0.45, 0]} rotation={[0, spin, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.24, 0.2, 14]} />
              <meshStandardMaterial color="#facc15" roughness={0.24} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.08, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.18, 0.44, 16]} />
              <meshStandardMaterial color="#fde047" roughness={0.22} metalness={0.86} />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <octahedronGeometry args={[0.16, 0]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          </group>
        </group>
      )}

      {spec.type === 'vending_machine' && (
        <group>
          <mesh geometry={vendBodyGeo} position={[0, 1.35, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.4} metalness={0.62} />
          </mesh>
          <mesh geometry={vendGlassGeo} position={[-0.1, 1.65, 0.5]}>
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={1.2}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>
          {[-0.25, 0.0, 0.25].map((sy, i) => (
            <mesh key={i} position={[-0.1, 1.65 + sy * 1.4, 0.56]}>
              <boxGeometry args={[0.92, 0.08, 0.04]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </mesh>
          ))}
          <mesh geometry={vendChuteGeo} position={[-0.1, 0.52, 0.5]}>
            <meshStandardMaterial color="#090d16" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0.58, 1.55, 0.53]}>
            <boxGeometry args={[0.16, 0.42, 0.04]} />
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}

      {spec.type === 'security_desk' && (
        <group>
          <mesh geometry={deskMainGeo} position={[0, 0.55, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color="#334155" roughness={0.68} metalness={0.18} />
          </mesh>
          <mesh geometry={deskTopGeo} position={[0, 1.14, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="stucco" color="#0f172a" roughness={0.35} metalness={0.25} />
          </mesh>
          {[-0.55, 0.55].map((mx, i) => (
            <group key={i} position={[mx, 1.5, -0.15]} rotation={[0, i === 0 ? 0.16 : -0.16, 0]}>
              <mesh geometry={deskMonitorGeo} castShadow>
                <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.65} />
              </mesh>
              <mesh position={[0, 0, 0.045]}>
                <planeGeometry args={[0.64, 0.38]} />
                <meshStandardMaterial
                  color={col}
                  emissive={col}
                  emissiveIntensity={1.8}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          <mesh position={[1.25, 1.28, 0.35]}>
            <cylinderGeometry args={[0.09, 0.11, 0.16, 12]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
        </group>
      )}

      {spec.type === 'party_arch' && (
        <group>
          {[-1.75, 1.75].map((bx) => (
            <mesh key={bx} geometry={archBaseGeo} position={[bx, 0.225, 0]} castShadow receiveShadow>
              <NoiseMaterial kind="studs" color="#f8fafc" roughness={0.42} metalness={0.05} />
            </mesh>
          ))}
          <mesh position={[0, 1.85, 0]} castShadow>
            <torusGeometry args={[1.75, 0.16, 12, 32, Math.PI]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.35} roughness={0.3} />
          </mesh>
          {[0.25, 0.75, 1.25, 1.57, 1.9, 2.4, 2.89].map((angle, i) => {
            const x = Math.cos(angle) * 1.75;
            const y = 1.85 + Math.sin(angle) * 1.75;
            const palette = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7'];
            const bCol = palette[i % palette.length];
            return (
              <mesh key={i} position={[x, y, 0]} castShadow>
                <sphereGeometry args={[0.24, 12, 12]} />
                <meshStandardMaterial color={bCol} roughness={0.25} metalness={0.1} />
              </mesh>
            );
          })}
        </group>
      )}

      {spec.type === 'park_bench' && (
        <group>
          <mesh geometry={benchSeatGeo} position={[0, 0.56, 0.04]} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color={col || '#92400e'} roughness={0.78} metalness={0.05} />
          </mesh>
          <mesh geometry={benchBackGeo} position={[0, 0.96, -0.24]} rotation={[-0.14, 0, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color={col || '#92400e'} roughness={0.78} metalness={0.05} />
          </mesh>
          {[-0.85, 0.85].map((lx) => (
            <mesh key={lx} geometry={benchLegGeo} position={[lx, 0.275, 0]} castShadow receiveShadow>
              <NoiseMaterial kind="metal" color="#1e293b" roughness={0.5} metalness={0.65} />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'potted_plant' && (
        <group>
          <mesh geometry={plantPotGeo} position={[0, 0.34, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="stucco" color="#b45309" roughness={0.72} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.95, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.65, 10]} />
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.85} metalness={0.02} />
          </mesh>
          <mesh position={[0, 1.48, 0]} castShadow>
            <sphereGeometry args={[0.56, 14, 14]} />
            <NoiseMaterial kind="foliage" color={col || '#15803d'} roughness={0.84} metalness={0.02} />
          </mesh>
          <mesh position={[-0.28, 1.32, 0.18]} castShadow>
            <sphereGeometry args={[0.34, 12, 12]} />
            <NoiseMaterial kind="foliage" color="#16a34a" roughness={0.84} metalness={0.02} />
          </mesh>
        </group>
      )}

      {spec.type === 'cafe_table' && (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.45, 0.5, 0.16, 14]} />
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.09, 0.95, 12]} />
            <NoiseMaterial kind="metal" color="#334155" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh geometry={tableTopGeo} position={[0, 1.12, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color={col || '#d97706'} roughness={0.55} metalness={0.06} />
          </mesh>
        </group>
      )}

      {spec.type === 'bulletin_board' && (
        <group position={[0, 1.9, 0]}>
          <mesh geometry={boardFrameGeo} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.72} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[2.05, 1.2, 0.06]} />
            {readableTex ? (
              <meshLambertMaterial
                map={readableTex}
                emissive="#ffffff"
                emissiveMap={readableTex}
                emissiveIntensity={0.28}
              />
            ) : (
              <NoiseMaterial kind="stucco" color="#d97706" roughness={0.88} metalness={0.02} />
            )}
          </mesh>
          {bulletinNotes.length > 0 ? (
            <group>
              {bulletinNotes.map((note, i) => (
                <group key={i} position={[note.pos[0], note.pos[1], 0.1]} rotation={[0, 0, note.pos[2]]}>
                  <mesh>
                    <planeGeometry args={[0.48, 0.48]} />
                    <meshLambertMaterial
                      map={note.tex}
                      emissive="#ffffff"
                      emissiveMap={note.tex}
                      emissiveIntensity={0.28}
                    />
                  </mesh>
                  <mesh position={[0, 0.19, 0.025]}>
                    <sphereGeometry args={[0.032, 8, 8]} />
                    <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.2} />
                  </mesh>
                </group>
              ))}
              {bulletinNotes.slice(0, -1).map((note, i) => {
                const next = bulletinNotes[i + 1];
                const x1 = note.pos[0];
                const y1 = note.pos[1] + 0.19;
                const x2 = next.pos[0];
                const y2 = next.pos[1] + 0.19;
                const mx = (x1 + x2) * 0.5;
                const my = (y1 + y2) * 0.5;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.sqrt(dx * dx + dy * dy);
                const ang = Math.atan2(dy, dx);
                return (
                  <mesh key={`str-${i}`} position={[mx, my, 0.12]} rotation={[0, 0, ang]}>
                    <boxGeometry args={[len, 0.018, 0.012]} />
                    <meshStandardMaterial color="#dc2626" roughness={0.65} />
                  </mesh>
                );
              })}
            </group>
          ) : (
            [-0.6, 0, 0.6].map((px, i) => (
              <mesh key={px} position={[px, i === 1 ? -0.15 : 0.2, 0.1]}>
                <boxGeometry args={[0.42, 0.52, 0.02]} />
                <meshStandardMaterial color={i === 0 ? '#fef3c7' : i === 1 ? col || '#dbeafe' : '#fee2e2'} roughness={0.8} />
              </mesh>
            ))
          )}
          {[-0.85, 0.85].map((px) => (
            <mesh key={px} position={[px, -1.15, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 1.5, 10]} />
              <NoiseMaterial kind="metal" color="#334155" roughness={0.45} metalness={0.65} />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'locker_bank' && (
        <group>
          <mesh geometry={lockerBodyGeo} position={[0, 1.375, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color={col || '#475569'} roughness={0.5} metalness={0.45} />
          </mesh>
          {[-0.6, 0, 0.6].map((lx) => (
            <mesh key={lx} position={[lx, 1.4, 0.39]}>
              <boxGeometry args={[0.04, 0.38, 0.03]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'trash_bin' && (
        <group>
          <mesh geometry={trashBodyGeo} position={[0, 0.575, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color={col || '#334155'} roughness={0.55} metalness={0.55} />
          </mesh>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.46, 0.14, 14]} />
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.45} metalness={0.65} />
          </mesh>
        </group>
      )}

      {spec.type === 'easel_canvas' && (
        <group>
          <mesh position={[-0.65, 1.25, -0.05]} rotation={[0.08, 0, 0.12]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 2.55, 8]} />
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.8} metalness={0.04} />
          </mesh>
          <mesh position={[0.65, 1.25, -0.05]} rotation={[0.08, 0, -0.12]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 2.55, 8]} />
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.8} metalness={0.04} />
          </mesh>
          <mesh position={[0, 1.2, -0.62]} rotation={[-0.36, 0, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 2.55, 8]} />
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.8} metalness={0.04} />
          </mesh>
          <mesh position={[0, 1.18, 0.1]} castShadow>
            <boxGeometry args={[1.95, 0.09, 0.16]} />
            <NoiseMaterial kind="wood" color="#92400e" roughness={0.78} metalness={0.04} />
          </mesh>
          <group position={[0, 2.02, 0.04]} rotation={[-0.1, 0, 0]}>
            <mesh geometry={easelFrameGeo} castShadow receiveShadow>
              <NoiseMaterial kind="wood" color="#78350f" roughness={0.76} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[1.66, 1.42]} />
              <meshLambertMaterial
                map={readableTex ?? undefined}
                color="#ffffff"
                emissive="#ffffff"
                emissiveMap={readableTex ?? undefined}
                emissiveIntensity={0.28}
              />
            </mesh>
          </group>
        </group>
      )}

      {spec.type === 'sticky_note' && (
        <group position={[0, 1.5, 0]} rotation={[-0.08, 0, -0.04]}>
          <mesh castShadow>
            <boxGeometry args={[1.18, 1.18, 0.04]} />
            <meshStandardMaterial color="#fde68a" roughness={0.88} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[1.14, 1.14]} />
            <meshLambertMaterial
              map={readableTex ?? undefined}
              color="#ffffff"
              emissive="#ffffff"
              emissiveMap={readableTex ?? undefined}
              emissiveIntensity={0.28}
            />
          </mesh>
          <mesh position={[0, 0.48, 0.05]}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color={col || '#dc2626'} roughness={0.35} metalness={0.22} />
          </mesh>
        </group>
      )}

      {spec.type === 'newspaper' && (
        <group>
          <mesh position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.04, 10]} />
            <NoiseMaterial kind="wood" color="#78350f" roughness={0.78} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.44, 0.12, 12]} />
            <NoiseMaterial kind="metal" color="#334155" roughness={0.5} metalness={0.6} />
          </mesh>
          <group position={[0, 1.12, 0.02]} rotation={[-0.55, 0, 0]}>
            <mesh geometry={newspaperStandGeo} castShadow receiveShadow>
              <NoiseMaterial kind="wood" color="#92400e" roughness={0.76} metalness={0.04} />
            </mesh>
            <mesh position={[0, 0.075, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
              <planeGeometry args={[1.32, 1.06]} />
              <meshLambertMaterial
                map={readableTex ?? undefined}
                color="#ffffff"
                emissive="#ffffff"
                emissiveMap={readableTex ?? undefined}
                emissiveIntensity={0.28}
              />
            </mesh>
          </group>
        </group>
      )}

      {spec.type === 'framed_portrait' && (
        <group position={[0, 2.0, 0]}>
          <mesh geometry={portraitFrameGeo} castShadow receiveShadow>
            <NoiseMaterial kind="wood" color="#713f12" roughness={0.58} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <planeGeometry args={[1.48, 1.76]} />
            <meshLambertMaterial
              map={readableTex ?? undefined}
              color="#ffffff"
              emissive="#ffffff"
              emissiveMap={readableTex ?? undefined}
              emissiveIntensity={0.28}
            />
          </mesh>
        </group>
      )}

      {spec.type === 'sign_plaque' && (
        <group position={[0, 1.85, 0]}>
          <mesh geometry={plaqueBackGeo} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color="#1e293b" roughness={0.48} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0, 0.09]}>
            <planeGeometry args={[1.92, 1.08]} />
            <meshLambertMaterial
              map={readableTex ?? undefined}
              color="#ffffff"
              emissive="#ffffff"
              emissiveMap={readableTex ?? undefined}
              emissiveIntensity={0.28}
            />
          </mesh>
          {[-0.78, 0.78].map((px) => (
            <mesh key={px} position={[px, -1.15, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 1.35, 10]} />
              <NoiseMaterial kind="metal" color="#334155" roughness={0.45} metalness={0.65} />
            </mesh>
          ))}
        </group>
      )}

      {spec.type === 'giant_lock' && (
        <group>
          <mesh position={[0, 2.05, 0]} castShadow>
            <torusGeometry args={[0.52, 0.14, 12, 24, Math.PI]} />
            <NoiseMaterial kind="metal" color="#94a3b8" roughness={0.34} metalness={0.78} />
          </mesh>
          {[-0.52, 0.52].map((sx) => (
            <mesh key={sx} position={[sx, 1.82, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.5, 12]} />
              <NoiseMaterial kind="metal" color="#94a3b8" roughness={0.34} metalness={0.78} />
            </mesh>
          ))}
          <mesh geometry={lockBodyGeo} position={[0, 0.85, 0]} castShadow receiveShadow>
            <NoiseMaterial kind="metal" color="#334155" roughness={0.42} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.85, 0.34]}>
            <planeGeometry args={[1.34, 1.44]} />
            <meshLambertMaterial
              map={readableTex ?? undefined}
              color="#ffffff"
              emissive="#ffffff"
              emissiveMap={readableTex ?? undefined}
              emissiveIntensity={0.28}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const ModularSceneProps: React.FC<{props?: ModularPropSpec[]}> = ({props}) => {
  if (!Array.isArray(props) || props.length === 0) return null;
  return (
    <group>
      {props.map((spec, idx) => (
        <SingleModularProp key={spec.id ?? `${spec.type}-${idx}`} spec={spec} idx={idx} />
      ))}
    </group>
  );
};
