import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  getActiveDialogAtFrame,
  type DialogLine,
} from '../episodes/ep01/part1Script';

const SPEAKER_STYLES: Record<
  DialogLine['speaker'],
  {
    readonly badgeBg: string;
    readonly badgeText: string;
    readonly textColor: string;
    readonly label: string;
  }
> = {
  RAKA_VO: {
    badgeBg: '#0f172a',
    badgeText: '#fde047',
    textColor: '#fef08a',
    label: 'RAKA (VO)',
  },
  RAKA: {
    badgeBg: '#09090b',
    badgeText: '#ffffff',
    textColor: '#ffffff',
    label: 'RAKA',
  },
  LEON: {
    badgeBg: '#0369a1',
    badgeText: '#e0f2fe',
    textColor: '#ffffff',
    label: 'LEON',
  },
  NADIA: {
    badgeBg: '#166534',
    badgeText: '#dcfce7',
    textColor: '#ffffff',
    label: 'NADIA',
  },
};

export type SubtitleOverlayProps = {
  /** Safe Zone bottom offset in portrait 9:16 (defaults to 110px near lower marble floor) */
  readonly safeBottomPx?: number;
};

/**
 * Displays anime-style dialogue subtitles at the lower marble floor safe area
 * (centered horizontally), with speaker badge and crisp dark translucent box.
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  safeBottomPx = 110,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;

  const active = getActiveDialogAtFrame(frame);
  if (!active) {
    return null;
  }

  const {cue, localFrame, durationInFrames} = active;
  const palette = SPEAKER_STYLES[cue.speaker];
  const isVO = cue.speaker === 'RAKA_VO';

  const fadeIn = interpolate(localFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, durationInFrames - 8), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
  const opacity = Math.min(fadeIn, fadeOut);
  const popY = interpolate(localFrame, [0, 8], [10, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: isPortrait ? safeBottomPx : 65,
        width: '86%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        pointerEvents: 'none',
        opacity,
        transform: `translate(-50%, ${popY}px)`,
        zIndex: 50,
      }}
    >
      {/* Speaker label pill centered right above dialogue */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: '5px 18px',
          marginBottom: 8,
          borderRadius: 8,
          backgroundColor: palette.badgeBg,
          border: isVO ? '2.5px solid #eab308' : '2.5px solid #09090b',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.55)',
        }}
      >
        {isVO ? (
          <span
            style={{
              backgroundColor: '#eab308',
              color: '#09090b',
              fontFamily: 'Arial Black, Impact, sans-serif',
              fontSize: 17,
              padding: '2px 7px',
              borderRadius: 4,
              letterSpacing: 1,
            }}
          >
            NARASI
          </span>
        ) : null}
        <span
          style={{
            color: palette.badgeText,
            fontFamily: 'Arial Black, Impact, sans-serif',
            fontSize: isPortrait ? 23 : 24,
            letterSpacing: 1.5,
            lineHeight: 1,
          }}
        >
          {palette.label}
        </span>
      </div>

      {/* Anime dialogue / VO text inside dark translucent rounded box */}
      <div
        style={{
          textAlign: 'center',
          color: palette.textColor,
          fontFamily: isVO
            ? 'Georgia, Times New Roman, serif'
            : 'Arial, Helvetica, sans-serif',
          fontStyle: isVO ? 'italic' : 'normal',
          fontSize: isPortrait ? 37 : 40,
          fontWeight: 900,
          lineHeight: 1.26,
          padding: '10px 18px',
          borderRadius: 10,
          backgroundColor: 'rgba(10, 15, 28, 0.75)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          boxShadow: '0 6px 20px rgba(0, 0, 0, 0.6)',
          WebkitTextStroke: '2px #09090b',
          paintOrder: 'stroke fill',
          textShadow:
            '-2px -2px 0 #09090b, 2px -2px 0 #09090b, -2px 2px 0 #09090b, 2px 2px 0 #09090b',
        }}
      >
        {isVO ? `"${cue.text}"` : cue.text}
      </div>
    </div>
  );
};
