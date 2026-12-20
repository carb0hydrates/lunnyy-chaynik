import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import storyboardData from '../data/dynamic-storyboard.json';
import cuesData from '../data/dynamic-cues.json';
import {
  BakeryInterior,
  DanielBedroom,
  IndoorLoungeCorner,
  MansionInterior,
  MansionNeighborhood,
  MayorsVault,
  RobloxTown,
  SchoolBasement,
  SchoolClassroom,
  SchoolExterior,
  SchoolHallway,
  SecretSleepBunker,
  ShadowForest,
  VIPLounge,
  SCENE_VARIANTS,
  resolveSceneVariant,
  type BaseLocationId,
  type SceneMood,
  type TownMood,
} from '../locations';
import {type SkyMode} from '../components/RobloxSkybox';
import {
  RobloxSeedCharacter,
  type HeldPropType,
  type RobloxSeedCharacterProps,
} from '../components/RobloxSeedCharacter';
import {ModularSceneProps, type ModularPropSpec} from '../components/ModularSceneProps';
import {
  StoryPaletteProvider,
  type StoryPaletteConfig,
} from '../materials/robloxMaterials';
import {FloatingHeadNumber} from '../components/FloatingHeadNumber';
import {ShortsHUD, type CaptionCue, type CaptionStyle} from '../components/ShortsHUD';
import {IS_FAST_RENDER} from '../config/renderMode';
import {
  CHARACTER_PRESETS,
  FACE_EMOTIONS,
  HAIRSTYLES,
  OUTFITS,
  createCharacterFromSeed,
  getCharacterPreset,
  type FaceId,
  type HairId,
  type OutfitId,
} from '../assets/catalog';
import {evaluateWalkPath, type PoseKeyframeSpec, type PoseName} from '../animation/poses';
import {
  CinematicCamera,
  ROOM_CAMERA_BOUNDS,
  applyCameraBreathing,
  clampCameraShot,
  interpolateShot,
  limitCameraDriftSpeed,
  stabilizeCameraPitch,
  type CameraShot,
  type RoomCameraId,
} from '../camera/shotSystem';

const HOLD_END_FRAMES = 15;
const rawDuration = Number(cuesData?.durationInFrames);
export const DYNAMIC_STORY_DURATION =
  (Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 540) +
  HOLD_END_FRAMES;
const rawFps = Number(cuesData?.fps);
export const DYNAMIC_STORY_FPS =
  Number.isFinite(rawFps) && rawFps > 0 ? Math.round(rawFps) : 24;

const CAPTIONS = (Array.isArray(cuesData?.captions) ? cuesData.captions : []) as CaptionCue[];
const TIMINGS = Array.isArray(cuesData?.beatTimings) ? cuesData.beatTimings : [];

function toSkyMode(mood: string, fallback: SkyMode = 'day'): SkyMode {
  switch (mood) {
    case 'night':
      return 'night';
    case 'sunset':
    case 'golden_hour':
      return 'sunset';
    case 'alert':
    case 'stormy':
      return 'alert';
    case 'morning':
    case 'day':
      return 'day';
    default:
      return fallback;
  }
}

function toTownMood(mood: string): TownMood {
  switch (mood) {
    case 'night':
      return 'night';
    case 'sunset':
    case 'golden_hour':
      return 'golden';
    case 'alert':
    case 'stormy':
      return 'alert';
    default:
      return 'day';
  }
}

const VALID_POSES = new Set<PoseName>([
  'idle',
  'walk',
  'run',
  'talk',
  'wave',
  'shocked',
  'point',
  'sit',
  'think',
  'scared',
  'laugh',
  'angry',
  'sad',
  'nod',
  'crossedArms',
  'paint',
  'holdUp',
  'reach',
  'crouch',
  'peek',
]);

const VALID_HELD_PROPS = new Set<HeldPropType>([
  'brush',
  'corkboard',
  'note',
  'key',
  'flashlight',
  'lock',
]);

const MIN_EYELINE_ANGLE_RAD = 0.36; // ~20.6 deg (>= 18 deg guarantee away from lens)

function sanitizeHeldProp(prop: unknown): HeldPropType | null {
  return typeof prop === 'string' && VALID_HELD_PROPS.has(prop as HeldPropType)
    ? (prop as HeldPropType)
    : null;
}

function wrapAngleRad(a: number): number {
  const twoPi = Math.PI * 2;
  let r = ((a + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (r < -Math.PI) r += twoPi;
  return r;
}

function pointToSegmentDistXZ(
  p: [number, number, number],
  a: [number, number, number],
  b: [number, number, number],
): {u: number; dist: number; perpX: number; perpZ: number} {
  const vx = b[0] - a[0];
  const vz = b[2] - a[2];
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) {
    return {u: 0, dist: Math.hypot(p[0] - a[0], p[2] - a[2]), perpX: 1, perpZ: 0};
  }
  const u = ((p[0] - a[0]) * vx + (p[2] - a[2]) * vz) / lenSq;
  const cx = a[0] + u * vx;
  const cz = a[2] + u * vz;
  const dx = p[0] - cx;
  const dz = p[2] - cz;
  const dist = Math.hypot(dx, dz);
  if (dist > 1e-4) {
    return {u, dist, perpX: dx / dist, perpZ: dz / dist};
  }
  const invLen = 1 / Math.sqrt(lenSq);
  return {u, dist: 0, perpX: -vz * invLen, perpZ: vx * invLen};
}

const ASSERTIVE_POSES = new Set<PoseName>(['point', 'angry', 'holdUp', 'paint', 'talk']);

const REACTIVE_PAIR_POSE: Partial<Record<PoseName, PoseName>> = {
  idle: 'think',
  talk: 'point',
  think: 'shocked',
  point: 'holdUp',
  angry: 'point',
  scared: 'shocked',
};

const DEFAULT_CAMERA_SHOT: CameraShot = {
  pos: [0.8, 4.2, 7.6],
  lookAt: [0, 2.0, -2.0],
  fov: 54,
};

function sanitizeVec3(
  v: unknown,
  fallback: [number, number, number],
): [number, number, number] {
  if (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    return [v[0], v[1], v[2]];
  }
  return fallback;
}

function sanitizeCameraShot(shot: unknown, fallback: CameraShot): CameraShot {
  if (!shot || typeof shot !== 'object') return fallback;
  const s = shot as Partial<CameraShot>;
  return {
    pos: sanitizeVec3(s.pos, fallback.pos),
    lookAt: sanitizeVec3(s.lookAt, fallback.lookAt),
    fov:
      typeof s.fov === 'number' && Number.isFinite(s.fov) && s.fov > 10 && s.fov < 120
        ? s.fov
        : fallback.fov,
  };
}

function sanitizePose(pose: unknown): PoseName {
  return typeof pose === 'string' && VALID_POSES.has(pose as PoseName)
    ? (pose as PoseName)
    : 'idle';
}

function sanitizeFace(face: unknown): FaceId {
  return typeof face === 'string' && face in FACE_EMOTIONS
    ? (face as FaceId)
    : 'neutral';
}

function sanitizeOutfit(outfit: unknown): OutfitId {
  return typeof outfit === 'string' && outfit in OUTFITS
    ? (outfit as OutfitId)
    : 'Street_Hoodie_Green';
}

function sanitizeHair(hair: unknown): HairId {
  return typeof hair === 'string' && hair in HAIRSTYLES
    ? (hair as HairId)
    : 'Bacon_Brown';
}

interface CharacterDef {
  id: string;
  name: string;
  presetId?: string;
  outfit?: OutfitId;
  hair?: HairId | null;
  hatPath?: string | null;
  skinColor?: string;
  heightScale?: number;
  emissiveEyes?: string;
  wearingShades?: boolean;
  outfitTrim?: RobloxSeedCharacterProps['outfitTrim'];
  details?: RobloxSeedCharacterProps['details'];
  accentColor?: string;
}

interface ActorBeatState {
  pos: [number, number, number];
  rotY: number;
  pose: PoseName;
  face?: FaceId;
  faceEnd?: FaceId;
  moveFrom?: [number, number, number];
  moveTo?: [number, number, number];
  headNumber?: string | number;
  headNumberColor?: string;
  heldProp?: HeldPropType | null;
  eyelineTarget?: string | null;
}

interface ActorOverrideSpec {
  pose?: PoseName;
  heldProp?: HeldPropType | null;
  eyelineTarget?: string | null;
}

interface SubShotSpec {
  atProgress: number;
  start: CameraShot;
  end: CameraShot;
  shake?: number;
  focusTarget?: string;
  eyelineTarget?: string;
  cameraPreset?: string;
  actorOverrides?: Record<string, ActorOverrideSpec>;
}

interface BeatSpec {
  id: string;
  location: string;
  mood?: SceneMood | 'alert';
  speaker?: string;
  camera: {
    start: CameraShot;
    end: CameraShot;
  };
  subShots?: SubShotSpec[];
  props?: ModularPropSpec[];
  sceneProps?: ModularPropSpec[];
  actors: Record<string, ActorBeatState>;
}

const STORYBOARD = storyboardData as unknown as {
  title: string;
  description?: string;
  genre?: string;
  timeOfDay?: 'auto' | SceneMood | 'alert';
  captionStyle?: CaptionStyle;
  bgSeedBase?: number;
  storyPalette?: Omit<StoryPaletteConfig, 'enabled'>;
  heroProps?: ModularPropSpec[];
  sceneProps?: ModularPropSpec[];
  characters: CharacterDef[];
  beats: BeatSpec[];
};

const BG_SLOTS_BY_LOCATION: Record<
  string,
  Array<{pos: [number, number, number]; rotY: number; pose: PoseName; face: FaceId}>
> = {
  RobloxTown: [
    {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.4, 0.02, -2.2], rotY: -0.6, pose: 'talk', face: 'happy'},
    {pos: [-4.6, 0.18, -6.4], rotY: 0.3, pose: 'idle', face: 'closedSmile'},
    {pos: [5.2, 0.18, -6.2], rotY: -0.3, pose: 'wave', face: 'happy'},
  ],
  SchoolExterior: [
    {pos: [-6.5, 0.02, -1.5], rotY: 0.5, pose: 'talk', face: 'happy'},
    {pos: [6.5, 0.02, -1.2], rotY: -0.5, pose: 'crossedArms', face: 'hmph'},
    {pos: [-4.5, 0.02, -5.0], rotY: 0.2, pose: 'idle', face: 'neutral'},
    {pos: [4.8, 0.02, -5.0], rotY: -0.2, pose: 'wave', face: 'closedSmile'},
  ],
  SchoolHallway: [
    {pos: [-2.8, 0, -10.5], rotY: 0.4, pose: 'talk', face: 'neutral'},
    {pos: [2.8, 0, -11.5], rotY: -0.4, pose: 'crossedArms', face: 'hmph'},
    {pos: [-2.6, 0, -16.5], rotY: 0.2, pose: 'idle', face: 'happy'},
    {pos: [2.4, 0, -17.5], rotY: -0.2, pose: 'wave', face: 'closedSmile'},
  ],
  SchoolClassroom: [
    {pos: [-5.8, 0, 2.2], rotY: 0.2, pose: 'sit', face: 'neutral'},
    {pos: [5.8, 0, 2.2], rotY: -0.2, pose: 'sit', face: 'ohMy'},
    {pos: [-5.8, 0, 5.8], rotY: 0.1, pose: 'sit', face: 'happy'},
    {pos: [5.8, 0, 5.8], rotY: -0.1, pose: 'sit', face: 'closedSmile'},
  ],
  DanielBedroom: [
    {pos: [-4.6, 0, -5.8], rotY: 0.4, pose: 'crossedArms', face: 'neutral'},
    {pos: [4.6, 0, -5.8], rotY: -0.5, pose: 'idle', face: 'hmph'},
    {pos: [4.2, 0, 1.8], rotY: -2.2, pose: 'shocked', face: 'ohMy'},
  ],
  MansionInterior: [
    {pos: [-6.5, 0, -4.5], rotY: 0.6, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.5, 0, -4.5], rotY: -0.6, pose: 'idle', face: 'hmph'},
    {pos: [-6.8, 0, 2.0], rotY: 1.1, pose: 'talk', face: 'happy'},
    {pos: [6.8, 0, 2.0], rotY: -1.1, pose: 'wave', face: 'closedSmile'},
  ],
  VIPLounge: [
    {pos: [-6.5, 0, -3.5], rotY: 0.6, pose: 'wave', face: 'happy'},
    {pos: [6.5, 0, -3.5], rotY: -0.6, pose: 'laugh', face: 'bigSmile'},
    {pos: [-6.2, 0, 2.4], rotY: 1.0, pose: 'crossedArms', face: 'smug'},
    {pos: [6.2, 0, 2.4], rotY: -1.0, pose: 'idle', face: 'closedSmile'},
  ],
  MayorsVault: [
    {pos: [-6.4, 0, -3.5], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.4, 0, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'hmph'},
    {pos: [-6.2, 0, 2.8], rotY: 0.9, pose: 'shocked', face: 'woah'},
  ],
  CelestialSanctuary: [
    {pos: [-6.4, 0.05, -2.5], rotY: 0.5, pose: 'crossedArms', face: 'calmSmile'},
    {pos: [6.4, 0.05, -2.5], rotY: -0.5, pose: 'idle', face: 'neutral'},
    {pos: [-5.0, 0.05, -6.2], rotY: 0.3, pose: 'think', face: 'hmph'},
    {pos: [5.0, 0.05, -6.2], rotY: -0.3, pose: 'wave', face: 'happy'},
  ],
  CrystalAbyss: [
    {pos: [-6.6, 0.02, -3.5], rotY: 0.5, pose: 'crossedArms', face: 'scared'},
    {pos: [6.6, 0.02, -3.5], rotY: -0.5, pose: 'idle', face: 'ohMy'},
    {pos: [-5.8, 0.02, 3.2], rotY: 0.9, pose: 'shocked', face: 'woah'},
  ],
  SCPContainmentLab: [
    {pos: [-6.4, 0.02, -3.2], rotY: 0.6, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.4, 0.02, -3.2], rotY: -0.6, pose: 'talk', face: 'hmph'},
    {pos: [-6.0, 0.02, 3.0], rotY: 1.0, pose: 'shocked', face: 'ohMy'},
  ],
  CyberNeonArena: [
    {pos: [-6.5, 0.02, -2.6], rotY: 0.6, pose: 'crossedArms', face: 'smug'},
    {pos: [6.5, 0.02, -2.6], rotY: -0.6, pose: 'talk', face: 'neutral'},
    {pos: [-5.6, 0.02, 3.2], rotY: 0.9, pose: 'wave', face: 'happy'},
  ],
  ShadowForest: [
    {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'scared', face: 'ohMy'},
    {pos: [6.4, 0.02, -2.0], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [-5.2, 0.02, 3.4], rotY: 0.8, pose: 'think', face: 'confused'},
  ],
  SchoolBasement: [
    {pos: [-6.2, 0.02, -3.5], rotY: 0.5, pose: 'scared', face: 'ohMy'},
    {pos: [6.2, 0.02, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [-5.8, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'hmph'},
  ],
  BakeryInterior: [
    {pos: [-5.6, 0.02, -2.5], rotY: 0.4, pose: 'talk', face: 'happy'},
    {pos: [5.6, 0.02, -2.5], rotY: -0.4, pose: 'crossedArms', face: 'closedSmile'},
    {pos: [-5.4, 0.02, 4.5], rotY: 0.8, pose: 'wave', face: 'bigSmile'},
  ],
  MansionNeighborhood: [
    {pos: [-6.4, 0.02, -1.8], rotY: 0.5, pose: 'crossedArms', face: 'smug'},
    {pos: [6.4, 0.02, -1.8], rotY: -0.5, pose: 'talk', face: 'happy'},
    {pos: [-5.2, 0.02, 3.8], rotY: 0.8, pose: 'wave', face: 'closedSmile'},
  ],
  SecretAuraFarm: [
    {pos: [-6.4, 0.02, -3.2], rotY: 0.5, pose: 'think', face: 'woah'},
    {pos: [6.4, 0.02, -3.2], rotY: -0.5, pose: 'crossedArms', face: 'smug'},
    {pos: [-6.0, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'neutral'},
  ],
  SecretSleepBunker: [
    {pos: [-6.4, 0.02, -3.2], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.4, 0.02, -3.2], rotY: -0.5, pose: 'idle', face: 'hmph'},
    {pos: [-6.0, 0.02, 2.8], rotY: 0.9, pose: 'wave', face: 'happy'},
  ],
  IndoorLoungeCorner: [
    {pos: [-6.0, 0.02, -3.5], rotY: 0.5, pose: 'talk', face: 'happy'},
    {pos: [6.0, 0.02, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'closedSmile'},
    {pos: [-5.6, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'neutral'},
  ],
  SinTowerStreet: [
    {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [6.4, 0.02, -2.2], rotY: -0.6, pose: 'talk', face: 'happy'},
    {pos: [-5.0, 0.02, -5.8], rotY: 0.3, pose: 'idle', face: 'hmph'},
  ],
  InvertedAbyssBasement: [
    {pos: [-6.0, 0.02, -3.2], rotY: 0.5, pose: 'scared', face: 'ohMy'},
    {pos: [6.0, 0.02, -3.2], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
    {pos: [-5.6, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'hmph'},
  ],
};

const SEED_BASE =
  typeof STORYBOARD?.bgSeedBase === 'number' && Number.isFinite(STORYBOARD.bgSeedBase)
    ? STORYBOARD.bgSeedBase
    : 7001;

const BG_PEERS = [
  createCharacterFromSeed(SEED_BASE),
  createCharacterFromSeed(SEED_BASE + 1),
  createCharacterFromSeed(SEED_BASE + 2),
  createCharacterFromSeed(SEED_BASE + 3),
  createCharacterFromSeed(SEED_BASE + 4),
];

const INTERIOR_BOUNDS_KEYS: Partial<Record<BaseLocationId, RoomCameraId>> = {
  SchoolHallway: 'SchoolHallway',
  SchoolClassroom: 'SchoolClassroom',
  DanielBedroom: 'DanielBedroom',
  MansionInterior: 'MansionInterior',
  VIPLounge: 'VIPLounge',
  MayorsVault: 'MayorsVault',
  SchoolBasement: 'SchoolBasement',
  BakeryInterior: 'BakeryInterior',
  SecretSleepBunker: 'SecretSleepBunker',
  IndoorLoungeCorner: 'IndoorLoungeCorner',
};

/**
 * Enables single-pass frame rendering inside DynamicStoryShort so
 * CinematicCamera, RobloxSkybox, and RobloxSeedCharacter skip redundant
 * intermediate gl.render() calls on CPU SwiftShader.
 */
const DeferRenderFlag: React.FC = () => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    scene.userData.__deferRender = true;
    return () => {
      delete scene.userData.__deferRender;
    };
  }, [scene]);
  return null;
};

const SinglePassFrameRenderer: React.FC<{frame: number}> = ({frame}) => {
  const {gl, scene, camera} = useThree();
  useLayoutEffect(() => {
    const renderFn = scene.userData.__renderPostProcessing as (() => void) | undefined;
    if (renderFn) {
      renderFn();
    } else {
      gl.render(scene, camera);
    }
  }, [gl, scene, camera, frame]);
  return null;
};

export const DynamicStoryShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const beats = Array.isArray(STORYBOARD?.beats) ? STORYBOARD.beats : [];
  const characters = Array.isArray(STORYBOARD?.characters) ? STORYBOARD.characters : [];

  // Build smooth pose timelines per character across all beats
  const poseTimelines = useMemo(() => {
    const map: Record<string, PoseKeyframeSpec[]> = {};
    for (const char of characters) {
      if (!char?.id) continue;
      const keyframes: PoseKeyframeSpec[] = [];
      beats.forEach((b, idx) => {
        const actor = b?.actors?.[char.id];
        if (!actor) return;
        const rawStart = TIMINGS[idx]?.startFrame;
        const startFrame =
          typeof rawStart === 'number' && Number.isFinite(rawStart) ? rawStart : idx * 90;
        keyframes.push({
          atFrame: idx === 0 ? 0 : startFrame,
          pose: sanitizePose(actor.pose),
          blendFrames: idx === 0 ? 0 : 12,
        });
      });
      map[char.id] = keyframes.length > 0 ? keyframes : [{atFrame: 0, pose: 'idle', blendFrames: 0}];
    }
    return map;
  }, [beats, characters]);

  const captionStyle: CaptionStyle = STORYBOARD?.captionStyle ?? 'classic_pop';

  if (beats.length === 0) {
    return (
      <AbsoluteFill style={{backgroundColor: '#000000'}}>
        <Audio src={staticFile('audio/dynamic-story.wav')} />
        <ShortsHUD captions={CAPTIONS} captionStyle={captionStyle} />
      </AbsoluteFill>
    );
  }

  // Determine active beat index from audio beatTimings
  let beatIdx = 0;
  for (let i = 0; i < TIMINGS.length; i++) {
    const t = TIMINGS[i];
    if (t && typeof t.startFrame === 'number' && Number.isFinite(t.startFrame) && frame >= t.startFrame) {
      beatIdx = i;
    }
  }
  const safeBeatIdx = Math.max(0, Math.min(beatIdx, beats.length - 1));
  const beat = beats[safeBeatIdx] ?? beats[0];
  const timing = TIMINGS[safeBeatIdx];
  const startFrame =
    timing && typeof timing.startFrame === 'number' && Number.isFinite(timing.startFrame)
      ? timing.startFrame
      : safeBeatIdx * 90;
  const endFrame =
    timing && typeof timing.endFrame === 'number' && Number.isFinite(timing.endFrame)
      ? timing.endFrame
      : startFrame + 90;
  const beatDuration = Math.max(1, endFrame - startFrame);
  const progress = Math.max(0, Math.min(1, (frame - startFrame) / beatDuration));

  // Smoothly interpolate camera (with optional mid-beat sub-shots) & clamp interior rooms
  let cam: CameraShot;
  let activeSubShot: SubShotSpec | null = null;
  if (Array.isArray(beat.subShots) && beat.subShots.length > 0) {
    let activeIdx = 0;
    for (let i = 0; i < beat.subShots.length; i++) {
      if (progress >= (beat.subShots[i]?.atProgress ?? 0)) {
        activeIdx = i;
      }
    }
    const activeSub = beat.subShots[activeIdx];
    activeSubShot = activeSub;
    const nextStart =
      activeIdx + 1 < beat.subShots.length
        ? (beat.subShots[activeIdx + 1]?.atProgress ?? 1)
        : 1;
    const subSpan = Math.max(0.05, nextStart - (activeSub.atProgress ?? 0));
    const subProgress = Math.max(0, Math.min(1, (progress - (activeSub.atProgress ?? 0)) / subSpan));
    const subStart = sanitizeCameraShot(activeSub.start, DEFAULT_CAMERA_SHOT);
    const rawSubEnd = sanitizeCameraShot(activeSub.end, subStart);
    const subDurSec = (beatDuration * subSpan) / DYNAMIC_STORY_FPS;
    const subEnd = limitCameraDriftSpeed(subStart, rawSubEnd, subDurSec, 0.9);
    cam = interpolateShot(subStart, subEnd, subProgress, {easing: 'smootherstep', damping: 0.25});
    if (typeof activeSub.shake === 'number' && activeSub.shake > 0) {
      const amp = activeSub.shake * 0.55;
      cam = {
        ...cam,
        pos: [
          cam.pos[0] + Math.sin(frame * 1.9) * amp,
          cam.pos[1] + Math.cos(frame * 2.3) * amp * 0.7,
          cam.pos[2],
        ],
      };
    }
  } else {
    const camStart = sanitizeCameraShot(beat.camera?.start, DEFAULT_CAMERA_SHOT);
    const rawCamEnd = sanitizeCameraShot(beat.camera?.end, camStart);
    const beatDurSec = beatDuration / DYNAMIC_STORY_FPS;
    const camEnd = limitCameraDriftSpeed(camStart, rawCamEnd, beatDurSec, 0.9);
    cam = interpolateShot(camStart, camEnd, progress, {
      easing: 'smootherstep',
      damping: 0.25,
    });
  }
  const isInThisTown = STORYBOARD?.genre === 'in_this_town';
  const variant = SCENE_VARIANTS[beat.location] ?? resolveSceneVariant(beat.location);
  const location: BaseLocationId = variant.baseLocation;
  const boundsKey = INTERIOR_BOUNDS_KEYS[location];
  cam = stabilizeCameraPitch(cam, 4.5, -4.5);
  cam = applyCameraBreathing(cam, frame, DYNAMIC_STORY_FPS, 0.02);
  if (boundsKey) {
    cam = clampCameraShot(cam, {...ROOM_CAMERA_BOUNDS[boundsKey], margin: 0.45});
  }

  // Shot-constant reference camera midpoint so sightline clearance & prop visibility
  // NEVER toggle mid-shot (eliminates 1-frame teleports, vanishes, and micro-cut strobes).
  const shotRefStart = activeSubShot
    ? sanitizeCameraShot(activeSubShot.start, cam)
    : sanitizeCameraShot(beat.camera?.start, cam);
  const shotRefEnd = activeSubShot
    ? sanitizeCameraShot(activeSubShot.end, shotRefStart)
    : sanitizeCameraShot(beat.camera?.end, shotRefStart);
  const shotRefPos: [number, number, number] = [
    (shotRefStart.pos[0] + shotRefEnd.pos[0]) * 0.5,
    (shotRefStart.pos[1] + shotRefEnd.pos[1]) * 0.5,
    (shotRefStart.pos[2] + shotRefEnd.pos[2]) * 0.5,
  ];
  const shotRefLookAt: [number, number, number] = [
    (shotRefStart.lookAt[0] + shotRefEnd.lookAt[0]) * 0.5,
    (shotRefStart.lookAt[1] + shotRefEnd.lookAt[1]) * 0.5,
    (shotRefStart.lookAt[2] + shotRefEnd.lookAt[2]) * 0.5,
  ];

  const rawBgSlots = BG_SLOTS_BY_LOCATION[location] ?? BG_SLOTS_BY_LOCATION.RobloxTown;
  const bgSlots = IS_FAST_RENDER ? rawBgSlots.slice(0, 2) : rawBgSlots;
  const storyboardTimeOfDay = STORYBOARD?.timeOfDay;
  const mood: string =
    storyboardTimeOfDay && storyboardTimeOfDay !== 'auto'
      ? storyboardTimeOfDay
      : beat.mood ?? variant.mood;
  const skyMode = toSkyMode(mood);
  const isAlert = mood === 'alert' || mood === 'stormy';
  const beatProps = beat.props ?? beat.sceneProps ?? STORYBOARD?.sceneProps ?? [];
  const rawMergedProps: ModularPropSpec[] = isInThisTown
    ? [
        ...variant.defaultProps.filter((p) => p.type !== 'party_arch'),
        ...(STORYBOARD?.heroProps ?? []),
        ...beatProps,
      ]
    : [...variant.defaultProps, ...beatProps];
  const mergedProps: ModularPropSpec[] = isInThisTown
    ? rawMergedProps.filter((p) => {
        if (p.id && activeSubShot?.focusTarget === p.id) return true;
        const pos = sanitizeVec3(p.position, [0, 0, 0]);
        const los = pointToSegmentDistXZ(pos, shotRefPos, shotRefLookAt);
        return !(los.u > 0.05 && los.u < 0.92 && los.dist < 1.25);
      })
    : rawMergedProps;
  const isMacroInsert = isInThisTown && activeSubShot?.cameraPreset === 'macroPropInsert';
  const subStartFrame = Array.isArray(beat.subShots) && activeSubShot
    ? Math.round(startFrame + beatDuration * (activeSubShot.atProgress ?? 0))
    : startFrame;
  const subEndFrame = Array.isArray(beat.subShots) && activeSubShot
    ? Math.round(startFrame + beatDuration * ((() => {
        const idx = beat.subShots.indexOf(activeSubShot);
        return idx >= 0 && idx + 1 < beat.subShots.length ? (beat.subShots[idx + 1]?.atProgress ?? 1) : 1;
      })()))
    : endFrame;

  const paletteValue: StoryPaletteConfig =
    isInThisTown && STORYBOARD?.storyPalette
      ? {enabled: true, ...STORYBOARD.storyPalette}
      : {enabled: false};

  return (
    <AbsoluteFill style={{backgroundColor: '#000000'}}>
      <Audio src={staticFile('audio/dynamic-story.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        dpr={IS_FAST_RENDER ? 0.75 : 1}
        shadows={false}
        gl={{antialias: false, powerPreference: 'high-performance'}}
      >
        <StoryPaletteProvider value={paletteValue}>
        <DeferRenderFlag />
        <CinematicCamera {...cam} />

        {/* === ACTIVE 3D LOCATION === */}
        {location === 'RobloxTown' && <RobloxTown mood={toTownMood(mood)} hideSigns />}
        {location === 'SchoolExterior' && <SchoolExterior mood={skyMode === 'sunset' ? 'sunset' : 'day'} />}
        {location === 'SchoolHallway' && <SchoolHallway tense={isAlert || skyMode === 'night'} />}
        {location === 'SchoolClassroom' && <SchoolClassroom dimmed={skyMode === 'night' || isAlert} />}
        {location === 'DanielBedroom' && <DanielBedroom clockTime="12:04" phoneLit windowTownLightsOn={skyMode !== 'night'} />}
        {location === 'MansionInterior' && <MansionInterior lightsOn={mood !== 'stormy'} showNoteOnTable />}
        {location === 'VIPLounge' && <VIPLounge alertLights={isAlert} />}
        {location === 'MayorsVault' && <MayorsVault alertLights={isAlert} />}
        {location === 'SchoolBasement' && <SchoolBasement uvFloodlights={isAlert} />}
        {location === 'BakeryInterior' && <BakeryInterior />}
        {location === 'MansionNeighborhood' && <MansionNeighborhood gateOpen mansionLightsOn={skyMode !== 'day'} />}
        {location === 'SecretSleepBunker' && <SecretSleepBunker alertLights={isAlert} />}
        {location === 'ShadowForest' && <ShadowForest mood={toSkyMode(mood, 'night')} runeColor={variant.accentColor} />}
        {location === 'IndoorLoungeCorner' && <IndoorLoungeCorner alertLights={isAlert} />}

        {/* === AI MODULAR SCENE PROPS === */}
        <ModularSceneProps props={mergedProps} />

        {/* === SEEDED BACKGROUND CHARACTERS (3-5 per scene) === */}
        {bgSlots.map((slot, idx) => {
          if (isInThisTown) {
            const los = pointToSegmentDistXZ(slot.pos, shotRefPos, shotRefLookAt);
            const clearDist = isMacroInsert ? 1.5 : 1.35;
            if (los.u > 0.02 && los.u < 0.98 && los.dist < clearDist) return null;
          }
          const peer = BG_PEERS[idx % BG_PEERS.length];
          const bgHeight = 0.94 + ((idx * 3) % 5) * 0.025;
          return (
            <RobloxSeedCharacter
              key={`bg-${location}-${idx}`}
              {...peer}
              heightScale={bgHeight}
              poses={[{atFrame: 0, pose: slot.pose, blendFrames: 0}]}
              face={slot.face}
              phaseOffset={idx * 1.73 + 0.5}
              position={slot.pos}
              rotation={[0, slot.rotY, 0]}
              rimLight
            />
          );
        })}

        {/* === MAIN CAST === */}
        {characters.map((char, charIdx) => {
          if (!char?.id) return null;
          const actor = beat.actors?.[char.id];
          if (!actor) return null;
          const basePos = sanitizeVec3(actor.pos, [0, 0, 0]);
          const baseRotY =
            typeof actor.rotY === 'number' && Number.isFinite(actor.rotY) ? actor.rotY : 0;
          let safePos = basePos;
          let safeRotY = baseRotY;
          if (actor.moveFrom && actor.moveTo) {
            const fromPos = sanitizeVec3(actor.moveFrom, basePos);
            const toPos = sanitizeVec3(actor.moveTo, basePos);
            const walk = evaluateWalkPath(fromPos, toPos, progress, {
              movePose: actor.pose === 'run' ? 'run' : 'walk',
              endRotY: baseRotY,
              fallbackRotY: baseRotY,
            });
            safePos = walk.position;
            safeRotY = walk.rotY;
          }
          const preset = char.presetId
            ? (CHARACTER_PRESETS[char.presetId] ?? getCharacterPreset(char.presetId))
            : undefined;
          const resolvedOutfit = char.outfit
            ? sanitizeOutfit(char.outfit)
            : preset
              ? preset.outfit
              : 'Street_Hoodie_Green';
          const resolvedHair =
            char.hair !== undefined
              ? char.hair === null
                ? null
                : sanitizeHair(char.hair)
              : (preset?.hair ?? 'Bacon_Brown');
          const resolvedHat =
            char.hatPath !== undefined ? char.hatPath : (preset?.hatPath ?? null);
          const resolvedSkin = char.skinColor ?? preset?.skinColor ?? '#F5DEC9';
          const resolvedFace = sanitizeFace(actor.face ?? preset?.face);
          const charHeightMult = char.heightScale ?? 1.0;

          let headRotOffset: [number, number, number] | undefined;
          let eyelineYawOffset: number | undefined;
          let heldProp: HeldPropType | null = null;
          let activePoses = poseTimelines[char.id];
          let bodyLean: number | undefined;
          let expressions: Array<{atFrame: number; face: FaceId}> | undefined;
          if (isInThisTown) {
            const los = pointToSegmentDistXZ(safePos, shotRefPos, shotRefLookAt);
            if (isMacroInsert) {
              if (los.u > 0.02 && los.u < 0.98 && los.dist < 1.5) return null;
            } else if (char.id !== activeSubShot?.focusTarget && los.u > 0.04 && los.u < 0.96 && los.dist < 1.35) {
              const stepDist = Math.max(1.9, 2.2 - los.dist);
              const steppedX = safePos[0] + los.perpX * stepDist;
              const steppedZ = safePos[2] + los.perpZ * stepDist;
              if (boundsKey) {
                const rb = ROOM_CAMERA_BOUNDS[boundsKey];
                safePos = [
                  Math.max(rb.minX + 0.6, Math.min(rb.maxX - 0.6, steppedX)),
                  basePos[1],
                  Math.max(rb.minZ + 0.6, Math.min(rb.maxZ - 0.6, steppedZ)),
                ];
              } else {
                safePos = [steppedX, basePos[1], steppedZ];
              }
            }
          }

          if (isInThisTown) {
            const actorOverride = activeSubShot?.actorOverrides?.[char.id];
            const isSpeaking = beat.speaker === char.id;
            const speakerActor = beat.speaker && beat.speaker !== 'narrator' ? beat.actors?.[beat.speaker] : undefined;
            const speakerAssertive = speakerActor ? ASSERTIVE_POSES.has(sanitizePose(speakerActor.pose)) : false;

            let effectivePose = actorOverride?.pose
              ? sanitizePose(actorOverride.pose)
              : sanitizePose(actor.pose);
            if (!isSpeaking && effectivePose === 'idle' && speakerAssertive) {
              effectivePose = beat.scene === 'climax' || beat.scene === 'twist' ? 'shocked' : 'think';
            }

            const rawHeldProp =
              actorOverride?.heldProp !== undefined ? actorOverride.heldProp : actor.heldProp;
            heldProp = sanitizeHeldProp(rawHeldProp);

            const targetKey =
              actorOverride?.eyelineTarget ??
              actor.eyelineTarget ??
              activeSubShot?.eyelineTarget ??
              (beat.speaker && beat.speaker !== char.id ? beat.speaker : null);

            // Face-to-face partner body turning when stationary, clamped to front hemisphere (<= 45 deg from camera)
            if (!(actor.moveFrom && actor.moveTo) && targetKey && targetKey !== char.id && beat.actors?.[targetKey]) {
              const partnerPos = sanitizeVec3(beat.actors[targetKey].pos, basePos);
              const partnerYaw = Math.atan2(partnerPos[0] - safePos[0], partnerPos[2] - safePos[2]);
              safeRotY = safeRotY + wrapAngleRad(partnerYaw - safeRotY) * 0.6;
            }
            const refCamYaw = Math.atan2(shotRefPos[0] - safePos[0], shotRefPos[2] - safePos[2]);
            const deltaFromCam = wrapAngleRad(safeRotY - refCamYaw);
            const MAX_FRONT_TURN_RAD = 0.52; // ~30 deg — keep torso & face clearly visible to camera
            if (Math.abs(deltaFromCam) > MAX_FRONT_TURN_RAD) {
              safeRotY = refCamYaw + (deltaFromCam >= 0 ? MAX_FRONT_TURN_RAD : -MAX_FRONT_TURN_RAD);
            }

            // Intra-shot 2-keyframe pose progression inside each sub-shot
            const peakPose = REACTIVE_PAIR_POSE[effectivePose];
            if (peakPose && subEndFrame - subStartFrame >= 16) {
              const midFrame = Math.round(subStartFrame + (subEndFrame - subStartFrame) * 0.45);
              activePoses = [
                {atFrame: subStartFrame, pose: effectivePose, blendFrames: 0},
                {atFrame: midFrame, pose: peakPose, blendFrames: 8},
              ];
            } else if (actorOverride?.pose || effectivePose !== sanitizePose(actor.pose)) {
              activePoses = [{atFrame: 0, pose: effectivePose, blendFrames: 0}];
            }

            let desiredOffset: number;
            if (targetKey === 'offscreen_left') {
              desiredOffset = 0.42;
            } else if (targetKey === 'offscreen_right') {
              desiredOffset = -0.42;
            } else if (targetKey === 'prop') {
              const focusProp =
                (activeSubShot?.focusTarget
                  ? mergedProps.find((p) => p.id === activeSubShot?.focusTarget)
                  : undefined) ?? mergedProps[0];
              if (focusProp?.position) {
                const propPos = sanitizeVec3(focusProp.position, [0, 0, -2]);
                const propYaw = Math.atan2(propPos[0] - safePos[0], propPos[2] - safePos[2]);
                desiredOffset = wrapAngleRad(propYaw - safeRotY);
              } else {
                desiredOffset = charIdx % 2 === 0 ? 0.38 : -0.38;
              }
            } else if (targetKey && targetKey !== char.id && beat.actors?.[targetKey]) {
              const otherPos = sanitizeVec3(beat.actors[targetKey].pos, cam.pos);
              const otherYaw = Math.atan2(otherPos[0] - safePos[0], otherPos[2] - safePos[2]);
              desiredOffset = wrapAngleRad(otherYaw - safeRotY);
            } else {
              desiredOffset = charIdx % 2 === 0 ? 0.38 : -0.38;
            }

            // Clamp neck turn and combined head yaw relative to camera so faces never turn sideways/hidden
            desiredOffset = Math.max(-0.35, Math.min(0.35, desiredOffset));
            const camYaw = Math.atan2(cam.pos[0] - safePos[0], cam.pos[2] - safePos[2]);
            let angleToCam = wrapAngleRad(safeRotY + desiredOffset - camYaw);
            const MAX_TOTAL_HEAD_YAW_RAD = 0.62; // ~35.5 deg total combined head angle from camera
            if (Math.abs(angleToCam) > MAX_TOTAL_HEAD_YAW_RAD) {
              const clampedAngle = angleToCam >= 0 ? MAX_TOTAL_HEAD_YAW_RAD : -MAX_TOTAL_HEAD_YAW_RAD;
              desiredOffset = Math.max(-0.35, Math.min(0.35, wrapAngleRad(camYaw + clampedAngle - safeRotY)));
              angleToCam = wrapAngleRad(safeRotY + desiredOffset - camYaw);
            }
            if (Math.abs(angleToCam) < MIN_EYELINE_ANGLE_RAD) {
              const pushSign = angleToCam >= 0 ? 1 : -1;
              const needed = MIN_EYELINE_ANGLE_RAD - Math.abs(angleToCam);
              let adjusted = desiredOffset + pushSign * needed;
              if (adjusted > 0.35 || adjusted < -0.35 || Math.abs(wrapAngleRad(safeRotY + adjusted - camYaw)) > MAX_TOTAL_HEAD_YAW_RAD) {
                adjusted = Math.max(-0.35, Math.min(0.35, desiredOffset - pushSign * (MIN_EYELINE_ANGLE_RAD + Math.abs(angleToCam))));
              }
              desiredOffset = Math.max(-0.35, Math.min(0.35, adjusted));
            }
            eyelineYawOffset = desiredOffset;
            headRotOffset = [0, 0, 0];

            if (effectivePose === 'angry' || effectivePose === 'point' || effectivePose === 'reach' || (isSpeaking && ASSERTIVE_POSES.has(effectivePose))) {
              bodyLean = 0.03;
            } else if (effectivePose === 'scared' || effectivePose === 'shocked') {
              bodyLean = -0.03;
            }
            if (actor.faceEnd) {
              expressions = [
                {atFrame: startFrame, face: resolvedFace},
                {atFrame: Math.round(startFrame + beatDuration * 0.52), face: sanitizeFace(actor.faceEnd)},
              ];
            }
          }

          return (
            <React.Fragment key={char.id}>
              <RobloxSeedCharacter
                outfit={resolvedOutfit}
                hair={resolvedHair}
                hatPath={resolvedHat}
                skinColor={resolvedSkin}
                archetype="human"
                heightScale={charHeightMult}
                emissiveEyes={char.emissiveEyes}
                wearingShades={char.wearingShades ?? false}
                outfitTrim={char.outfitTrim ?? preset?.outfitTrim}
                details={char.details ?? preset?.details}
                accentColor={char.accentColor ?? preset?.accentColor}
                poses={activePoses}
                face={resolvedFace}
                expressions={expressions}
                headRotOffset={headRotOffset}
                eyelineYawOffset={eyelineYawOffset}
                heldProp={heldProp}
                bodyLean={bodyLean}
                phaseOffset={isInThisTown ? charIdx * 1.37 : undefined}
                position={safePos}
                rotation={[0, safeRotY, 0]}
                rimLight
              />
              {actor.headNumber !== undefined && actor.headNumber !== null && String(actor.headNumber).trim() !== '' && (
                <FloatingHeadNumber
                  value={actor.headNumber}
                  color={actor.headNumberColor ?? '#facc15'}
                  position={[safePos[0], safePos[1] + 3.45 * charHeightMult, safePos[2]]}
                />
              )}
            </React.Fragment>
          );
        })}
        </StoryPaletteProvider>
        <SinglePassFrameRenderer frame={frame} />
      </ThreeCanvas>

      <ShortsHUD captions={CAPTIONS} captionStyle={captionStyle} />
    </AbsoluteFill>
  );
};
