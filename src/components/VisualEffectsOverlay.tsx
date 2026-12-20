import React from 'react';
import {AbsoluteFill, spring, useVideoConfig} from 'remotion';

export type ColorGrade =
  | 'warm'
  | 'warm_amber'
  | 'cold_night'
  | 'alarm_red'
  | 'sepia'
  | 'bw_memory'
  | 'teal'
  | 'neutral';

export type InsertCardType =
  | 'phone_chat'
  | 'newspaper'
  | 'note'
  | 'clock'
  | 'sign'
  | 'polaroid';

export interface InsertCardSpec {
  type: InsertCardType;
  title: string;
  body: string;
  accentColor?: string;
}

export interface BeatLightingSpec {
  grade?: ColorGrade;
  rimColor?: string;
  flash?: boolean;
  speedLines?: boolean;
}

interface VisualEffectsOverlayProps {
  lighting?: BeatLightingSpec;
  insertCard?: InsertCardSpec;
  beatLocalFrame: number;
  beatDuration: number;
}

const GRADE_STYLES: Record<ColorGrade, {tint: string; vignette: number; backdropFilter?: string}> = {
  warm: {tint: 'rgba(255, 200, 120, 0.08)', vignette: 0.22},
  warm_amber: {tint: 'rgba(249, 115, 22, 0.14)', vignette: 0.28},
  cold_night: {tint: 'rgba(30, 58, 138, 0.22)', vignette: 0.4},
  alarm_red: {tint: 'rgba(220, 38, 38, 0.22)', vignette: 0.45},
  sepia: {tint: 'rgba(146, 64, 14, 0.24)', vignette: 0.42, backdropFilter: 'sepia(0.55)'},
  bw_memory: {tint: 'rgba(15, 23, 42, 0.16)', vignette: 0.45, backdropFilter: 'grayscale(0.95) contrast(1.1)'},
  teal: {tint: 'rgba(13, 148, 136, 0.18)', vignette: 0.36},
  neutral: {tint: 'transparent', vignette: 0.18},
};

const renderInsertCard = (card: InsertCardSpec) => {
  const accent = card.accentColor || '#facc15';

  switch (card.type) {
    case 'phone_chat':
      return (
        <div
          style={{
            width: 580,
            background: '#0f172a',
            border: '8px solid #334155',
            borderRadius: 42,
            padding: '26px 28px',
            boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
            color: '#f8fafc',
            fontFamily: '"Inter", "Segoe UI", sans-serif',
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1e293b', paddingBottom: 14, marginBottom: 18}}>
            <span style={{fontSize: 28, fontWeight: 800, color: accent}}>{card.title}</span>
            <span style={{fontSize: 22, color: '#94a3b8', fontWeight: 700}}>NOW</span>
          </div>
          <div
            style={{
              background: '#1e293b',
              borderLeft: `6px solid ${accent}`,
              borderRadius: 18,
              padding: '20px 24px',
              fontSize: 34,
              fontWeight: 700,
              lineHeight: 1.25,
            }}
          >
            {card.body}
          </div>
        </div>
      );

    case 'newspaper':
      return (
        <div
          style={{
            width: 640,
            background: '#f5f0e1',
            border: '6px solid #1c1917',
            borderRadius: 10,
            padding: '24px 32px',
            boxShadow: '0 24px 55px rgba(0,0,0,0.7)',
            color: '#1c1917',
            fontFamily: 'Georgia, "Times New Roman", serif',
            transform: 'rotate(-1.5deg)',
          }}
        >
          <div style={{borderBottom: '4px double #1c1917', paddingBottom: 10, marginBottom: 14, textAlign: 'center', fontSize: 28, fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase'}}>
            {card.title}
          </div>
          <div style={{fontSize: 42, fontWeight: 900, lineHeight: 1.15, textAlign: 'center'}}>
            {card.body}
          </div>
        </div>
      );

    case 'clock':
      return (
        <div
          style={{
            width: 520,
            background: '#09090b',
            border: '10px solid #27272a',
            borderRadius: 28,
            padding: '28px 36px',
            boxShadow: `0 0 45px ${accent}55, 0 24px 60px rgba(0,0,0,0.8)`,
            textAlign: 'center',
            fontFamily: '"Courier New", monospace',
          }}
        >
          <div style={{fontSize: 24, fontWeight: 700, color: '#a1a1aa', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8}}>
            {card.title}
          </div>
          <div style={{fontSize: 72, fontWeight: 900, color: accent, textShadow: `0 0 24px ${accent}`, letterSpacing: '0.06em'}}>
            {card.body}
          </div>
        </div>
      );

    case 'polaroid':
      return (
        <div
          style={{
            width: 560,
            background: '#fafafa',
            borderRadius: 6,
            padding: '22px 22px 34px 22px',
            boxShadow: '0 26px 60px rgba(0,0,0,0.78)',
            transform: 'rotate(2deg)',
            fontFamily: '"Inter", sans-serif',
          }}
        >
          <div
            style={{
              background: 'radial-gradient(circle, #1e293b 0%, #020617 100%)',
              borderRadius: 4,
              padding: '38px 24px',
              textAlign: 'center',
              color: '#f8fafc',
              fontSize: 38,
              fontWeight: 900,
              border: `3px solid ${accent}`,
            }}
          >
            {card.body}
          </div>
          <div style={{marginTop: 18, textAlign: 'center', fontSize: 28, fontWeight: 800, color: '#18181b'}}>
            {card.title}
          </div>
        </div>
      );

    case 'sign':
      return (
        <div
          style={{
            width: 620,
            background: '#1e293b',
            border: `8px solid ${accent}`,
            borderRadius: 16,
            padding: '24px 32px',
            boxShadow: '0 24px 55px rgba(0,0,0,0.75)',
            textAlign: 'center',
            color: '#f8fafc',
            fontFamily: '"Inter", "Arial Black", sans-serif',
          }}
        >
          <div style={{fontSize: 26, fontWeight: 900, color: accent, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10}}>
            {card.title}
          </div>
          <div style={{fontSize: 40, fontWeight: 900, lineHeight: 1.18}}>
            {card.body}
          </div>
        </div>
      );

    case 'note':
    default:
      return (
        <div
          style={{
            width: 580,
            background: '#fef08a',
            border: '4px solid #ca8a04',
            borderRadius: 8,
            padding: '26px 32px',
            boxShadow: '0 22px 50px rgba(0,0,0,0.65)',
            color: '#1c1917',
            fontFamily: '"Inter", "Segoe UI", sans-serif',
            transform: 'rotate(-2deg)',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: '#dc2626',
              border: '3px solid #7f1d1d',
              position: 'absolute',
              top: -12,
              left: '50%',
              transform: 'translateX(-50%)',
            }}
          />
          <div style={{fontSize: 26, fontWeight: 900, textTransform: 'uppercase', color: '#854d0e', marginBottom: 10}}>
            {card.title}
          </div>
          <div style={{fontSize: 38, fontWeight: 800, lineHeight: 1.22}}>
            {card.body}
          </div>
        </div>
      );
  }
};

export const VisualEffectsOverlay: React.FC<VisualEffectsOverlayProps> = ({
  lighting,
  insertCard,
  beatLocalFrame,
  beatDuration,
}) => {
  const {fps} = useVideoConfig();

  if (!lighting && !insertCard) {
    return null;
  }

  const gradeKey: ColorGrade = lighting?.grade ?? 'neutral';
  const gradeStyle = GRADE_STYLES[gradeKey] ?? GRADE_STYLES.neutral;
  const progress = Math.max(0, Math.min(1, beatLocalFrame / Math.max(1, beatDuration)));

  // 3-frame white flash on major reveals / impacts
  const flashOpacity =
    lighting?.flash && beatLocalFrame >= 0 && beatLocalFrame < 4
      ? [0.92, 0.6, 0.25, 0.08][beatLocalFrame] ?? 0
      : 0;

  // Insert card visible during middle of beat (0.14..0.88) in upper-center safe zone
  const showCard = Boolean(insertCard && progress >= 0.14 && progress <= 0.88);
  const cardLocalFrame = Math.max(0, beatLocalFrame - Math.round(beatDuration * 0.14));
  const cardScale = showCard
    ? spring({
        frame: cardLocalFrame,
        fps,
        config: {damping: 14, stiffness: 220, mass: 0.55},
        from: 0.78,
        to: 1.0,
      })
    : 1;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* Color grade tint */}
      {(gradeStyle.tint !== 'transparent' || gradeStyle.backdropFilter) && (
        <AbsoluteFill
          style={{
            backgroundColor: gradeStyle.tint,
            mixBlendMode: 'multiply',
            backdropFilter: gradeStyle.backdropFilter,
          }}
        />
      )}

      {/* Cinematic vignette */}
      {gradeStyle.vignette > 0 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, transparent 48%, rgba(0, 0, 0, ${gradeStyle.vignette}) 100%)`,
          }}
        />
      )}

      {/* Anime radial speed lines */}
      {lighting?.speedLines && (
        <AbsoluteFill style={{opacity: 0.35}}>
          <svg width="1080" height="1920" viewBox="0 0 1080 1920">
            {Array.from({length: 24}).map((_, i) => {
              const angle = ((i / 24) * Math.PI * 2) + (beatLocalFrame % 2) * 0.04;
              const cx = 540;
              const cy = 860;
              const r1 = 440 + (i % 3) * 55;
              const r2 = 1250;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(angle) * r1}
                  y1={cy + Math.sin(angle) * r1}
                  x2={cx + Math.cos(angle) * r2}
                  y2={cy + Math.sin(angle) * r2}
                  stroke="#ffffff"
                  strokeWidth={i % 2 === 0 ? 5 : 2.5}
                />
              );
            })}
          </svg>
        </AbsoluteFill>
      )}

      {/* Readable 2D In-World Insert Card */}
      {showCard && insertCard && (
        <div
          style={{
            position: 'absolute',
            top: '14%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            transform: `scale(${cardScale})`,
          }}
        >
          {renderInsertCard(insertCard)}
        </div>
      )}

      {/* 3-frame white flash cut */}
      {flashOpacity > 0 && (
        <AbsoluteFill style={{backgroundColor: `rgba(255, 255, 255, ${flashOpacity})`}} />
      )}
    </AbsoluteFill>
  );
};
