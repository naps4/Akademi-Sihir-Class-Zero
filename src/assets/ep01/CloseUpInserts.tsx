import React from 'react';
import {Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CharacterCutout} from '../../components/CharacterCutout';

export type InsertProps = {
  readonly width?: number;
  readonly height?: number;
  readonly style?: React.CSSProperties;
};

/**
 * Gold shield badge "1" (Leon's rank emblem) with animated sweeping light gleam.
 */
export const CU_Badge_1: React.FC<InsertProps> = ({
  width = 360,
  height = 420,
  style,
}) => {
  const frame = useCurrentFrame();
  const gleamOffset = interpolate((frame % 75) / 75, [0, 0.55, 1], [-180, 320, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const sparkleScale = 0.7 + Math.sin(frame * 0.16) * 0.3;

  return (
    <div style={{position: 'relative', width, height, ...style}}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 240 280"
        style={{display: 'block', overflow: 'visible'}}
      >
        <defs>
          <linearGradient id="gold-shield-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="38%" stopColor="#eab308" />
            <stop offset="72%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>
          <linearGradient id="gold-rim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#ca8a04" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="badge1-gleam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
            <stop offset="50%" stopColor="#ffffff" stopOpacity={0.85} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </linearGradient>
          <clipPath id="badge1-clip">
            <path d="M 32 32 L 120 14 L 208 32 L 208 148 C 208 205 162 246 120 266 C 78 246 32 205 32 148 Z" />
          </clipPath>
          <filter id="gold-drop-shadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#713f12" floodOpacity="0.45" />
          </filter>
        </defs>

        <g filter="url(#gold-drop-shadow)">
          {/* Outer shield */}
          <path
            d="M 32 32 L 120 14 L 208 32 L 208 148 C 208 205 162 246 120 266 C 78 246 32 205 32 148 Z"
            fill="url(#gold-shield-bg)"
            stroke="url(#gold-rim)"
            strokeWidth={7}
          />
          {/* Inner bevel border */}
          <path
            d="M 48 46 L 120 30 L 192 46 L 192 144 C 192 192 154 228 120 246 C 86 228 48 192 48 144 Z"
            fill="none"
            stroke="#fef9c3"
            strokeWidth={2.5}
            opacity={0.75}
          />

          {/* Decorative laurel arcs */}
          <path
            d="M 74 178 C 86 202 102 214 120 222 C 138 214 154 202 166 178"
            fill="none"
            stroke="#fef08a"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray="6 6"
          />

          {/* Embossed Rank "1" */}
          <text
            x="120"
            y="168"
            textAnchor="middle"
            fontFamily="Georgia, Times New Roman, serif"
            fontSize="118"
            fontWeight="bold"
            fill="#451a03"
            opacity={0.35}
            transform="translate(2, 4)"
          >
            1
          </text>
          <text
            x="120"
            y="168"
            textAnchor="middle"
            fontFamily="Georgia, Times New Roman, serif"
            fontSize="118"
            fontWeight="bold"
            fill="#fef9c3"
            stroke="#854d0e"
            strokeWidth={3}
          >
            1
          </text>

          {/* Animated sweeping specular gleam */}
          <g clipPath="url(#badge1-clip)">
            <rect
              x={gleamOffset}
              y={-40}
              width={64}
              height={360}
              fill="url(#badge1-gleam)"
              transform="rotate(24 120 140)"
            />
          </g>
        </g>

        {/* Star glint on top-right rim */}
        <g transform={`translate(192, 42) scale(${sparkleScale})`}>
          <polygon
            points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5"
            fill="#ffffff"
          />
        </g>
      </svg>
    </div>
  );
};

/**
 * Dull tarnished bronze shield badge "0" (Raka's Class Zero emblem).
 */
export const CU_Badge_0: React.FC<InsertProps> = ({
  width = 360,
  height = 420,
  style,
}) => {
  return (
    <div style={{position: 'relative', width, height, ...style}}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 240 280"
        style={{display: 'block', overflow: 'visible'}}
      >
        <defs>
          <linearGradient id="bronze-shield-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c6244" />
            <stop offset="50%" stopColor="#56412b" />
            <stop offset="100%" stopColor="#352719" />
          </linearGradient>
          <filter id="bronze-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#1c1917" floodOpacity="0.45" />
          </filter>
        </defs>

        <g filter="url(#bronze-shadow)">
          <path
            d="M 34 34 L 120 16 L 206 34 L 206 146 C 206 202 162 244 120 264 C 78 244 34 202 34 146 Z"
            fill="url(#bronze-shield-bg)"
            stroke="#291f14"
            strokeWidth={7}
          />
          <path
            d="M 50 48 L 120 32 L 190 48 L 190 142 C 190 188 152 224 120 242 C 88 224 50 188 50 142 Z"
            fill="none"
            stroke="#8c7254"
            strokeWidth={2}
            opacity={0.55}
          />

          {/* Matte "0" */}
          <text
            x="120"
            y="168"
            textAnchor="middle"
            fontFamily="Georgia, Times New Roman, serif"
            fontSize="118"
            fontWeight="bold"
            fill="#1c140c"
            opacity={0.45}
            transform="translate(2, 3)"
          >
            0
          </text>
          <text
            x="120"
            y="168"
            textAnchor="middle"
            fontFamily="Georgia, Times New Roman, serif"
            fontSize="118"
            fontWeight="bold"
            fill="#9b8060"
            stroke="#2b2015"
            strokeWidth={3}
          >
            0
          </text>

          {/* Subtle tarnish & battle scratch marks */}
          <line x1="68" y1="74" x2="94" y2="96" stroke="#291f14" strokeWidth={2} opacity={0.45} />
          <line x1="154" y1="184" x2="176" y2="202" stroke="#291f14" strokeWidth={2} opacity={0.4} />
          <line x1="64" y1="168" x2="82" y2="162" stroke="#a88e6e" strokeWidth={1.2} opacity={0.35} />
        </g>
      </svg>
    </div>
  );
};

export type BootCardProps = InsertProps & {
  /** Frame when the boot slams down onto the white exam card */
  readonly stompFrame?: number;
};

/**
 * Close-up of a black academy boot stomping onto a white exam card on the floor until it bends.
 */
export const CU_Boot_Card: React.FC<BootCardProps> = ({
  width = 720,
  height = 460,
  stompFrame = 14,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const descent = interpolate(frame, [0, stompFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const impactSpring = spring({
    frame: Math.max(0, frame - stompFrame),
    fps,
    config: {damping: 12, stiffness: 190, mass: 0.8},
  });

  // Boot Y position: drops from above (-180px) down to floor contact (0px)
  const bootY = interpolate(descent, [0, 1], [-185, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bootPress = frame >= stompFrame ? impactSpring * 6 : 0;

  // Bend amount of the white exam card (0 = flat, 1 = curved/crushed under boot)
  const bend = frame >= stompFrame ? Math.min(1, impactSpring) : 0;
  const shakeY =
    frame >= stompFrame && frame < stompFrame + 10
      ? (random(`boot-shake-${frame}`) - 0.5) * 8 * (1 - (frame - stompFrame) / 10)
      : 0;

  // Card contour curls upward at edges and dips under the sole
  const leftCurlY = 342 - bend * 38;
  const rightCurlY = 342 - bend * 34;
  const midDipY = 348 + bend * 8;
  const bottomLeftY = 368 - bend * 32;
  const bottomRightY = 368 - bend * 28;
  const bottomMidY = 374 + bend * 8;

  const cardPath = `M 160 ${leftCurlY} Q 360 ${midDipY} 565 ${rightCurlY} L 595 ${bottomRightY} Q 365 ${bottomMidY} 135 ${bottomLeftY} Z`;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', ...style}}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 720 460"
        style={{display: 'block'}}
      >
        <defs>
          <linearGradient id="floor-marble" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e7dfd0" />
            <stop offset="100%" stopColor="#cbbca4" />
          </linearGradient>
          <linearGradient id="boot-leather" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#27272a" />
            <stop offset="55%" stopColor="#09090b" />
            <stop offset="100%" stopColor="#18181b" />
          </linearGradient>
        </defs>

        <g transform={`translate(0, ${shakeY})`}>
          {/* Marble floor slab */}
          <rect x={0} y={295} width={720} height={165} fill="url(#floor-marble)" />
          <line x1={0} y1={295} x2={720} y2={295} stroke="#a89880" strokeWidth={3} />

          {/* Contact shadow under card & boot */}
          <ellipse
            cx={365}
            cy={374}
            rx={interpolate(descent, [0, 1], [110, 210])}
            ry={14}
            fill="#1e293b"
            opacity={0.18 + descent * 0.24}
          />

          {/* White exam card on floor, bending when stomped */}
          <path
            d={cardPath}
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {/* Card text/emblem lines */}
          <g opacity={0.8}>
            <line
              x1={185}
              y1={leftCurlY + 12}
              x2={275}
              y2={midDipY + 12}
              stroke="#64748b"
              strokeWidth={3}
            />
            <line
              x1={440}
              y1={midDipY + 12}
              x2={540}
              y2={rightCurlY + 10}
              stroke="#94a3b8"
              strokeWidth={2}
            />
          </g>

          {/* Crease marks appearing when card bends */}
          {bend > 0.1 ? (
            <g stroke="#cbd5e1" strokeWidth={2} opacity={bend}>
              <line x1={260} y1={midDipY - 2} x2={245} y2={bottomMidY - 2} />
              <line x1={455} y1={midDipY - 2} x2={470} y2={bottomMidY - 2} />
            </g>
          ) : null}

          {/* Impact dust puffs */}
          {frame >= stompFrame && frame < stompFrame + 22
            ? Array.from({length: 8}).map((_, i) => {
                const t = (frame - stompFrame) / 22;
                const dir = i < 4 ? -1 : 1;
                const px = 360 + dir * (40 + random(`dust-px-${i}`) * 150) * t;
                const py = 356 - Math.sin(t * Math.PI) * (16 + random(`dust-py-${i}`) * 24);
                const r = (8 + random(`dust-r-${i}`) * 14) * (1 - t * 0.4);
                return (
                  <circle
                    key={i}
                    cx={px}
                    cy={py}
                    r={r}
                    fill="#f1f5f9"
                    opacity={(1 - t) * 0.7}
                  />
                );
              })
            : null}

          {/* Black academy boot descending and pressing onto card */}
          <g transform={`translate(0, ${bootY + bootPress})`}>
            {/* Trouser cuff */}
            <path
              d="M 275 18 L 405 18 L 415 165 L 265 165 Z"
              fill="#111827"
              stroke="#030712"
              strokeWidth={3}
            />
            {/* Black leather boot */}
            <path
              d="M 270 155 L 408 155 L 424 242 C 446 266 508 278 525 304 C 534 318 526 336 502 338 L 258 338 L 258 292 Z"
              fill="url(#boot-leather)"
              stroke="#030712"
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            {/* Thick boot sole & heel */}
            <path
              d="M 254 334 L 512 334 L 508 352 L 352 352 L 344 344 L 320 344 L 312 354 L 254 354 Z"
              fill="#09090b"
              stroke="#27272a"
              strokeWidth={2}
            />
            {/* Specular leather highlight */}
            <path
              d="M 380 205 C 405 245 452 272 488 294"
              fill="none"
              stroke="#52525b"
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.55}
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

/**
 * Close-up of Raka's clenched hand turning red with rising white smoke particles.
 */
export const CU_Raka_SmokeHand: React.FC<InsertProps> = ({
  width = 360,
  height = 460,
  style,
}) => {
  const frame = useCurrentFrame();
  const flushPulse = 0.42 + Math.sin(frame * 0.18) * 0.14;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Base cropped fist from Raka.jpg */}
      <CharacterCutout
        character="Raka"
        cropArea="hand"
        width={width}
        height={height}
      />

      {/* Reddish flush heat overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 56%, rgba(239, 68, 68, 0.72) 0%, rgba(220, 38, 38, 0.35) 36%, rgba(239, 68, 68, 0) 68%)',
          mixBlendMode: 'color',
          opacity: flushPulse + 0.35,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 56%, rgba(248, 113, 113, 0.4) 0%, rgba(239, 68, 68, 0) 60%)',
          opacity: flushPulse,
          pointerEvents: 'none',
        }}
      />

      {/* Rising white smoke particles */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <filter id="smoke-soft-blur" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <g filter="url(#smoke-soft-blur)">
          {Array.from({length: 14}).map((_, i) => {
            const period = 56;
            const t = ((frame + i * 7) % period) / period;
            const startX = width * (0.34 + random(`smoke-x-${i}`) * 0.32);
            const startY = height * 0.62;
            const driftX = Math.sin(t * Math.PI * 2 + i) * 20;
            const y = startY - t * height * 0.54;
            const r = (10 + random(`smoke-r-${i}`) * 16) * (0.65 + t * 0.9);
            const alpha = Math.sin(t * Math.PI) * 0.68;

            return (
              <circle
                key={i}
                cx={startX + driftX}
                cy={y}
                r={r}
                fill="#ffffff"
                opacity={alpha}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
};

/**
 * Angry close-up of Leon's eyes (top half of split screen or standalone).
 */
export const CU_Eyes_Leon_Angry: React.FC<InsertProps> = ({
  width = 1080,
  height = 280,
  style,
}) => {
  const frame = useCurrentFrame();
  const trembleX = (random(`leon-eyes-x-${Math.floor(frame / 2)}`) - 0.5) * 4;
  const trembleY = (random(`leon-eyes-y-${Math.floor(frame / 2)}`) - 0.5) * 3;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        backgroundColor: '#e0f2fe',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -8,
          translate: `${trembleX}px ${trembleY}px`,
        }}
      >
        <CharacterCutout
          character="Leon"
          cropArea="eyes"
          width={width + 16}
          height={height + 16}
          fit="cover"
        />
      </div>
      {/* Dramatic cool-blue edge vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(14,165,233,0.35) 0%, rgba(14,165,233,0) 24%, rgba(14,165,233,0) 76%, rgba(14,165,233,0.35) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

/**
 * Sharp close-up of Raka's eyes (bottom half of split screen or standalone).
 */
export const CU_Eyes_Raka_Sharp: React.FC<InsertProps> = ({
  width = 1080,
  height = 280,
  style,
}) => {
  const frame = useCurrentFrame();
  const zoomPulse = 1.02 + Math.sin(frame * 0.14) * 0.01;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        backgroundColor: '#f1f5f9',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          scale: `${zoomPulse}`,
        }}
      >
        <CharacterCutout
          character="Raka"
          cropArea="eyes"
          width={width}
          height={height}
          fit="cover"
        />
      </div>
      {/* High-contrast dark side vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(15,23,42,0.42) 0%, rgba(15,23,42,0) 24%, rgba(15,23,42,0) 76%, rgba(15,23,42,0.42) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

/**
 * Anime eye-clash split screen: CU_Eyes_Leon_Angry on top, CU_Eyes_Raka_Sharp on bottom,
 * separated by a bold divider and animated tension lines.
 */
export const CU_Eyes_SplitScreen: React.FC<InsertProps> = ({
  width = 1080,
  height = 560,
  style,
}) => {
  const frame = useCurrentFrame();
  const halfHeight = Math.round(height / 2);
  const bucket = Math.floor(frame / 2);

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        borderTop: '6px solid #09090b',
        borderBottom: '6px solid #09090b',
        ...style,
      }}
    >
      {/* Top: Leon angry eyes */}
      <CU_Eyes_Leon_Angry width={width} height={halfHeight} />

      {/* Bottom: Raka sharp eyes */}
      <CU_Eyes_Raka_Sharp width={width} height={height - halfHeight} />

      {/* Tension speed lines & center clash bar */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {Array.from({length: 20}).map((_, i) => {
          const y = random(`tension-y-${i}-${bucket % 5}`) * height;
          const len = 110 + random(`tension-l-${i}-${bucket}`) * 260;
          const fromLeft = i % 2 === 0;
          const x1 = fromLeft ? 0 : width;
          const x2 = fromLeft ? len : width - len;
          return (
            <line
              key={i}
              x1={x1}
              y1={y}
              x2={x2}
              y2={y}
              stroke="#0f172a"
              strokeWidth={1.5 + random(`tension-w-${i}`) * 2.5}
              opacity={0.45}
            />
          );
        })}

        {/* Bold diagonal clash divider */}
        <polygon
          points={`0,${halfHeight - 10} ${width},${halfHeight - 2} ${width},${halfHeight + 10} 0,${halfHeight + 2}`}
          fill="#09090b"
        />
        <line
          x1={0}
          y1={halfHeight}
          x2={width}
          y2={halfHeight}
          stroke="#ffffff"
          strokeWidth={2.5}
          opacity={0.85}
        />
      </svg>
    </div>
  );
};
