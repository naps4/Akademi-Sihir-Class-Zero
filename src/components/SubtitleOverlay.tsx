import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  getActiveDialogueAtFrame,
  type SpeakerName,
} from '../episodes/ep01/part1Script';

const SPEAKER_STYLES: Record<
  SpeakerName,
  {
    readonly badgeBg: string;
    readonly badgeText: string;
    readonly textColor: string;
  }
> = {
  'RAKA (VO)': {
    badgeBg: '#0f172a',
    badgeText: '#fde047',
    textColor: '#fef08a',
  },
  RAKA: {
    badgeBg: '#09090b',
    badgeText: '#ffffff',
    textColor: '#ffffff',
  },
  LEON: {
    badgeBg: '#0369a1',
    badgeText: '#e0f2fe',
    textColor: '#ffffff',
  },
  NADIA: {
    badgeBg: '#166534',
    badgeText: '#dcfce7',
    textColor: '#ffffff',
  },
};

export type SubtitleOverlayProps = {
  /** Safe Zone bottom offset in portrait 9:16 (defaults to 390px) */
  readonly safeBottomPx?: number;
};

/**
 * Displays anime-style dialogue subtitles inside the TikTok/Shorts Safe Zone (9:16)
 * or cinema bottom safe area (16:9), with a distinct visual treatment for Voice Over (VO).
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  safeBottomPx = 390,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;

  const active = getActiveDialogueAtFrame(frame);
  if (!active) {
    return null;
  }

  const {cue, localFrame} = active;
  const palette = SPEAKER_STYLES[cue.speaker];
  const isVO = Boolean(cue.isVO);

  const fadeIn = interpolate(localFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, cue.durationInFrames - 8), cue.durationInFrames],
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
        left: isPortrait ? 64 : 220,
        right: isPortrait ? 168 : 220,
        bottom: isPortrait ? safeBottomPx : 64,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        opacity,
        translate: `0px ${popY}px`,
        zIndex: 50,
      }}
    >
      {/* Speaker label pill with VO indicator when Voice Over */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '6px 20px',
          marginBottom: 12,
          borderRadius: 6,
          backgroundColor: palette.badgeBg,
          border: isVO ? '3px solid #eab308' : '3px solid #09090b',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.55)',
        }}
      >
        {isVO ? (
          <span
            style={{
              backgroundColor: '#eab308',
              color: '#09090b',
              fontFamily: 'Arial Black, Impact, sans-serif',
              fontSize: 18,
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
            fontSize: isPortrait ? 25 : 26,
            letterSpacing: 1.5,
            lineHeight: 1,
          }}
        >
          {cue.speaker}
        </span>
      </div>

      {/* Anime dialogue / VO text with thick black outline */}
      <div
        style={{
          textAlign: 'center',
          color: palette.textColor,
          fontFamily: isVO
            ? 'Georgia, Times New Roman, serif'
            : 'Arial, Helvetica, sans-serif',
          fontStyle: isVO ? 'italic' : 'normal',
          fontSize: isPortrait ? 40 : 44,
          fontWeight: 900,
          lineHeight: 1.28,
          padding: isVO ? '10px 24px' : undefined,
          borderRadius: isVO ? 10 : undefined,
          backgroundColor: isVO ? 'rgba(9, 9, 11, 0.55)' : undefined,
          WebkitTextStroke: '2.5px #09090b',
          paintOrder: 'stroke fill',
          textShadow:
            '-3px -3px 0 #09090b, 3px -3px 0 #09090b, -3px 3px 0 #09090b, 3px 3px 0 #09090b, 0 5px 14px rgba(0, 0, 0, 0.85)',
        }}
      >
        {isVO ? `"${cue.text}"` : cue.text}
      </div>
    </div>
  );
};
