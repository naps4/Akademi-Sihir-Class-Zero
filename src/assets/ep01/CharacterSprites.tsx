import React from 'react';
import {Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CharacterCutout, type CropArea} from '../../components/CharacterCutout';

export type SpriteBaseProps = {
  readonly width?: number;
  readonly height?: number;
  readonly flipX?: boolean;
  readonly style?: React.CSSProperties;
};

/**
 * Raka standing calmly with subtle frame-driven idle breathing.
 */
export const Sprite_Raka_Calm: React.FC<SpriteBaseProps> = ({
  width = 420,
  height,
  flipX = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const breatheY = Math.sin(frame * 0.08) * 3;
  const breatheScale = 1 + Math.sin(frame * 0.08) * 0.008;

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        translate: `0px ${breatheY}px`,
        scale: `${breatheScale}`,
        transformOrigin: 'bottom center',
        ...style,
      }}
    >
      <CharacterCutout
        character="Raka"
        cropArea="full"
        width={width}
        height={height}
        flipX={flipX}
      />
    </div>
  );
};

export type RaiseHandProps = SpriteBaseProps & {
  /** Frame when Raka starts raising his right arm */
  readonly raiseStartFrame?: number;
  /** Target rotation angle in degrees (clockwise raises right arm outward/up) */
  readonly targetAngleDeg?: number;
};

/**
 * Raka raising his right arm by masking the resting right arm from Raka.jpg
 * and rotating a cropped arm layer from the right shoulder pivot.
 */
export const Sprite_Raka_RaiseHand: React.FC<RaiseHandProps> = ({
  width = 420,
  height,
  flipX = false,
  raiseStartFrame = 8,
  targetAngleDeg = 132,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Raka full crop aspect = (0.23 * 2720) / (0.91 * 1530) = 625.6 / 1392.3
  const resolvedHeight = height ?? Math.round((width * 1392.3) / 625.6);

  const raiseProgress = spring({
    frame: Math.max(0, frame - raiseStartFrame),
    fps,
    config: {damping: 14, stiffness: 130, mass: 0.9},
  });

  const armRotation = interpolate(raiseProgress, [0, 1], [0, targetAngleDeg], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'relative',
        width,
        height: resolvedHeight,
        transform: flipX ? 'scaleX(-1)' : undefined,
        ...style,
      }}
    >
      {/* Body layer with resting right-arm region masked out */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          mixBlendMode: 'multiply',
        }}
      >
        <CharacterCutout
          character="Raka"
          cropArea="full"
          width={width}
          height={resolvedHeight}
        />
        {/* Pure white patch becomes transparent under multiply, cleanly hiding the resting arm */}
        <svg
          width={width}
          height={resolvedHeight}
          viewBox="0 0 100 222"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          <polygon points="3,56 32,53 26,136 1,136" fill="#ffffff" />
        </svg>
      </div>

      {/* Cropped right arm pivoted at Raka's right shoulder */}
      <div
        style={{
          position: 'absolute',
          left: '3.5%',
          top: '24%',
          width: '31%',
          height: '35%',
          transformOrigin: '78% 12%',
          rotate: `${armRotation}deg`,
          mixBlendMode: 'multiply',
        }}
      >
        <CharacterCutout
          character="Raka"
          cropArea="hand"
          customCrop={{x: 0.16, y: 0.275, w: 0.072, h: 0.32}}
          style={{width: '100%', height: '100%'}}
        />
      </div>
    </div>
  );
};

export type ExpressionSpriteProps = SpriteBaseProps & {
  readonly cropArea?: CropArea;
};

/**
 * Leon smirking confidently (uses Leon.jpg, default face portrait or full pose).
 */
export const Sprite_Leon_Smirk: React.FC<ExpressionSpriteProps> = ({
  width = 480,
  height,
  flipX = false,
  cropArea = 'face',
  style,
}) => {
  const frame = useCurrentFrame();
  const hoverY = Math.sin(frame * 0.06) * 2;

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        translate: `0px ${hoverY}px`,
        ...style,
      }}
    >
      <CharacterCutout
        character="Leon"
        cropArea={cropArea}
        width={width}
        height={height}
        flipX={flipX}
      />
    </div>
  );
};

export type LeonCastProps = SpriteBaseProps & {
  /** Glow intensity multiplier */
  readonly glowIntensity?: number;
};

/**
 * Leon casting magic with an animated glowing cyan orb, rotating rune ring,
 * and sparkling particles on his wand tip.
 */
export const Sprite_Leon_Cast: React.FC<LeonCastProps> = ({
  width = 520,
  height,
  flipX = false,
  glowIntensity = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  // Leon full crop aspect = (0.295 * 2720) / (0.91 * 1530) = 802.4 / 1392.3
  const resolvedHeight = height ?? Math.round((width * 1392.3) / 802.4);

  const pulse = (0.85 + Math.sin(frame * 0.2) * 0.15) * glowIntensity;
  const runeSpin = frame * 3.2;

  // Wand crystal tip inside Leon 'full' crop box (x: 0.085..0.38, y: 0.06..0.97)
  const tipX = width * 0.136;
  const tipY = resolvedHeight * 0.626;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height: resolvedHeight,
        transform: flipX ? 'scaleX(-1)' : undefined,
        ...style,
      }}
    >
      <CharacterCutout
        character="Leon"
        cropArea="full"
        width={width}
        height={resolvedHeight}
      />

      {/* Luminous wand-tip magic effect (normal/screen blend so light radiates cleanly) */}
      <svg
        width={width}
        height={resolvedHeight}
        viewBox={`0 0 ${width} ${resolvedHeight}`}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        <defs>
          <radialGradient id="leon-wand-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95 * pulse} />
            <stop offset="30%" stopColor="#7dd3fc" stopOpacity={0.85 * pulse} />
            <stop offset="65%" stopColor="#0ea5e9" stopOpacity={0.45 * pulse} />
            <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* Outer glow halo */}
        <circle
          cx={tipX}
          cy={tipY}
          r={width * 0.15 * pulse}
          fill="url(#leon-wand-glow)"
        />

        {/* Rotating arcane ring */}
        <g transform={`translate(${tipX}, ${tipY}) rotate(${runeSpin})`}>
          <circle
            cx={0}
            cy={0}
            r={width * 0.078}
            fill="none"
            stroke="#bae6fd"
            strokeWidth={2.5}
            strokeDasharray="10 6"
            opacity={0.9}
          />
          <polygon
            points={`0,${-width * 0.09} ${width * 0.015},${-width * 0.015} ${width * 0.09},0 ${width * 0.015},${width * 0.015} 0,${width * 0.09} ${-width * 0.015},${width * 0.015} ${-width * 0.09},0 ${-width * 0.015},${-width * 0.015}`}
            fill="#e0f2fe"
            opacity={0.85 * pulse}
          />
        </g>

        {/* Rising deterministic blue mana sparks */}
        {Array.from({length: 8}).map((_, i) => {
          const cycle = (frame + i * 9) % 42;
          const t = cycle / 42;
          const xOff = (random(`leon-spark-x-${i}`) - 0.5) * width * 0.12;
          const yOff = -t * width * 0.22;
          const r = (1.8 + random(`leon-spark-r-${i}`) * 3.2) * (1 - t);
          return (
            <circle
              key={i}
              cx={tipX + xOff}
              cy={tipY + yOff}
              r={r}
              fill="#e0f2fe"
              opacity={(1 - t) * 0.9}
            />
          );
        })}
      </svg>
    </div>
  );
};

export type ShockSpriteProps = ExpressionSpriteProps & {
  /** Frame when the shock/gasp reaction triggers */
  readonly triggerFrame?: number;
};

/**
 * Leon gasping in disbelief with sudden micro-jolt and anime shock lines.
 */
export const Sprite_Leon_Gasp: React.FC<ShockSpriteProps> = ({
  width = 480,
  height,
  flipX = false,
  cropArea = 'face',
  triggerFrame = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - triggerFrame);
  const decay = elapsed < 16 ? 1 - elapsed / 16 : 0;
  const joltX = (random(`leon-gasp-x-${frame}`) - 0.5) * 14 * decay;
  const joltY = (random(`leon-gasp-y-${frame}`) - 0.5) * 10 * decay;
  const popScale = interpolate(elapsed, [0, 4, 14], [1, 1.07, 1.02], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        translate: `${joltX}px ${joltY}px`,
        scale: `${popScale}`,
        ...style,
      }}
    >
      <CharacterCutout
        character="Leon"
        cropArea={cropArea}
        width={width}
        height={height}
        flipX={flipX}
      />
      {/* Anime shock emphasis ticks */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 200 200"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.4 + decay * 0.6,
        }}
      >
        <line x1="18" y1="28" x2="36" y2="42" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="12" y1="52" x2="30" y2="56" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
        <line x1="182" y1="28" x2="164" y2="42" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};

/**
 * Nadia kneeling / framed low at the bottom edge of the scene.
 */
export const Sprite_Nadia_Kneel: React.FC<SpriteBaseProps> = ({
  width = 460,
  height,
  flipX = false,
  style,
}) => {
  const frame = useCurrentFrame();
  // Subtle anxious trembling breath while kneeling low
  const swayY = Math.sin(frame * 0.11) * 2.5;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          translate: `0px ${width * 0.28 + swayY}px`,
          transformOrigin: 'bottom center',
        }}
      >
        {/* Low-angle floor shadow beneath kneeling Nadia */}
        <div
          style={{
            position: 'absolute',
            left: '16%',
            bottom: '26%',
            width: '68%',
            height: 22,
            borderRadius: '50%',
            backgroundColor: 'rgba(15, 23, 42, 0.28)',
            filter: 'blur(6px)',
          }}
        />
        <CharacterCutout
          character="Nadia"
          cropArea="full"
          width={width}
          height={height}
          flipX={flipX}
        />
      </div>
    </div>
  );
};

/**
 * Nadia in shock reaction with rapid tremble and shock-lines overlay.
 */
export const Sprite_Nadia_Shock: React.FC<ShockSpriteProps> = ({
  width = 460,
  height,
  flipX = false,
  cropArea = 'face',
  triggerFrame = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - triggerFrame);
  const decay = elapsed < 24 ? 1 - elapsed / 24 : 0.15;
  const shakeX = (random(`nadia-shock-x-${Math.floor(frame / 2)}`) - 0.5) * 12 * decay;
  const shakeY = (random(`nadia-shock-y-${Math.floor(frame / 2)}`) - 0.5) * 8 * decay;

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        translate: `${shakeX}px ${shakeY}px`,
        ...style,
      }}
    >
      <CharacterCutout
        character="Nadia"
        cropArea={cropArea}
        width={width}
        height={height}
        flipX={flipX}
      />
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 200 200"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.75,
        }}
      >
        {/* Vertical anime dread/shock shading lines near top */}
        {[24, 34, 44, 156, 166, 176].map((x, idx) => (
          <line
            key={idx}
            x1={x}
            y1={12}
            x2={x}
            y2={48 + (idx % 2) * 14}
            stroke="#1e293b"
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.55}
          />
        ))}
      </svg>
    </div>
  );
};
