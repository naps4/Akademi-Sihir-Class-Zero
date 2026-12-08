import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type AcademyCorridorBgProps = {
  /** Optional horizontal camera pan offset (px) to drive extra parallax depth */
  readonly cameraPanX?: number;
  /** Multiplier for crowd drift speed */
  readonly crowdSpeedMultiplier?: number;
  /** Optional children rendered on top of the corridor & crowd backdrop */
  readonly children?: React.ReactNode;
};

type PillarSpec = {
  readonly xFrac: number;
  readonly widthFrac: number;
  readonly topFrac: number;
  readonly bottomFrac: number;
  readonly parallaxFactor: number;
  readonly opacity: number;
};

/**
 * Luxury marble corridor of Astra Academy with gold pillars, dramatic arched window
 * light shafts (responsive for both 1080x1920 and 1920x1080), and two parallax
 * silhouette crowd layers built from public/karakter/Npc lainnya.jpg.
 */
export const AcademyCorridorBg: React.FC<AcademyCorridorBgProps> = ({
  cameraPanX = 0,
  crowdSpeedMultiplier = 1,
  children,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;

  const horizonY = Math.round(height * (isPortrait ? 0.69 : 0.71));
  const npcSrc = staticFile('karakter/Npc lainnya.jpg');

  // Responsive window layout
  const windowCount = isPortrait ? 2 : 3;
  const windowWidth = isPortrait ? width * 0.3 : width * 0.2;
  const windowHeight = isPortrait ? height * 0.44 : height * 0.5;
  const windowGap = isPortrait ? width * 0.09 : width * 0.08;
  const totalWindowsSpan =
    windowCount * windowWidth + (windowCount - 1) * windowGap;
  const firstWindowX = (width - totalWindowsSpan) / 2;
  const windowTopY = height * 0.08;

  // Gold pillars flanking foreground & midground
  const pillars: readonly PillarSpec[] = isPortrait
    ? [
        {xFrac: 0.03, widthFrac: 0.095, topFrac: 0.0, bottomFrac: 0.86, parallaxFactor: 0.75, opacity: 1},
        {xFrac: 0.875, widthFrac: 0.095, topFrac: 0.0, bottomFrac: 0.86, parallaxFactor: 0.75, opacity: 1},
        {xFrac: 0.21, widthFrac: 0.055, topFrac: 0.05, bottomFrac: 0.74, parallaxFactor: 0.35, opacity: 0.88},
        {xFrac: 0.735, widthFrac: 0.055, topFrac: 0.05, bottomFrac: 0.74, parallaxFactor: 0.35, opacity: 0.88},
      ]
    : [
        {xFrac: 0.03, widthFrac: 0.075, topFrac: 0.0, bottomFrac: 0.88, parallaxFactor: 0.8, opacity: 1},
        {xFrac: 0.895, widthFrac: 0.075, topFrac: 0.0, bottomFrac: 0.88, parallaxFactor: 0.8, opacity: 1},
        {xFrac: 0.19, widthFrac: 0.048, topFrac: 0.04, bottomFrac: 0.75, parallaxFactor: 0.4, opacity: 0.9},
        {xFrac: 0.762, widthFrac: 0.048, topFrac: 0.04, bottomFrac: 0.75, parallaxFactor: 0.4, opacity: 0.9},
      ];

  // Parallax offsets for the two NPC silhouette crowd layers (different speeds)
  const farCrowdShift =
    -((frame * 0.45 * crowdSpeedMultiplier) % (width * 0.45)) + cameraPanX * 0.2;
  const nearCrowdShift =
    ((frame * 1.1 * crowdSpeedMultiplier) % (width * 0.5)) -
    width * 0.35 +
    cameraPanX * 0.5;

  const farCrowdHeight = isPortrait ? height * 0.27 : height * 0.36;
  const farCrowdWidth = farCrowdHeight * (2720 / 1530);

  const nearCrowdHeight = isPortrait ? height * 0.35 : height * 0.47;
  const nearCrowdWidth = nearCrowdHeight * (2720 / 1530);

  return (
    <AbsoluteFill style={{backgroundColor: '#f5efe4', overflow: 'hidden'}}>
      {/* Architectural marble corridor, gold pillars, and dramatic window light */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <defs>
          {/* SVG filter: keys out white JPG background and forces pure black (brightness 0) silhouette */}
          <filter id="npc-silhouette-filter" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0
                0 0 0 0 0
                0 0 0 0 0
                -2.6 -2.6 -2.6 7.3 0"
            />
          </filter>

          <linearGradient id="corridor-wall-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#efe6d5" />
            <stop offset="55%" stopColor="#f8f3ea" />
            <stop offset="100%" stopColor="#dfd1ba" />
          </linearGradient>

          <linearGradient id="corridor-floor-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e5d9c4" />
            <stop offset="45%" stopColor="#d3c2a6" />
            <stop offset="100%" stopColor="#b8a282" />
          </linearGradient>

          <linearGradient id="gold-pillar-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#854d0e" />
            <stop offset="22%" stopColor="#fde047" />
            <stop offset="48%" stopColor="#fef9c3" />
            <stop offset="76%" stopColor="#ca8a04" />
            <stop offset="100%" stopColor="#713f12" />
          </linearGradient>

          <linearGradient id="marble-pillar-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d6cbb8" />
            <stop offset="30%" stopColor="#faf6ee" />
            <stop offset="68%" stopColor="#ede4d3" />
            <stop offset="100%" stopColor="#c4b59c" />
          </linearGradient>

          <linearGradient id="window-glass-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>

          <linearGradient id="sunbeam-grad" x1="0%" y1="0%" x2="35%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity={0.52} />
            <stop offset="65%" stopColor="#fef08a" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Background marble wall */}
        <rect x={0} y={0} width={width} height={horizonY} fill="url(#corridor-wall-grad)" />

        {/* Subtle marble veins on upper wall */}
        {Array.from({length: 6}).map((_, i) => {
          const y1 = height * (0.1 + random(`vein-y1-${i}`) * 0.45);
          const y2 = y1 + (random(`vein-dy-${i}`) - 0.5) * 90;
          return (
            <path
              key={i}
              d={`M 0 ${y1} Q ${width * 0.5} ${(y1 + y2) / 2 + 25} ${width} ${y2}`}
              fill="none"
              stroke="#cbbba0"
              strokeWidth={1.5}
              opacity={0.35}
            />
          );
        })}

        {/* Grand arched windows */}
        {Array.from({length: windowCount}).map((_, i) => {
          const wx = firstWindowX + i * (windowWidth + windowGap) + cameraPanX * 0.12;
          const archR = windowWidth / 2;
          const rectTop = windowTopY + archR;
          const rectBottom = windowTopY + windowHeight;
          const windowPath = `M ${wx} ${rectBottom} L ${wx} ${rectTop} A ${archR} ${archR} 0 0 1 ${wx + windowWidth} ${rectTop} L ${wx + windowWidth} ${rectBottom} Z`;

          return (
            <g key={i}>
              {/* Outer gold frame */}
              <path
                d={windowPath}
                fill="url(#window-glass-grad)"
                stroke="url(#gold-pillar-grad)"
                strokeWidth={isPortrait ? 8 : 10}
              />
              {/* Mullion crossbars */}
              <line
                x1={wx + windowWidth / 2}
                y1={windowTopY + 8}
                x2={wx + windowWidth / 2}
                y2={rectBottom}
                stroke="#b48a3e"
                strokeWidth={4}
              />
              <line
                x1={wx}
                y1={windowTopY + windowHeight * 0.42}
                x2={wx + windowWidth}
                y2={windowTopY + windowHeight * 0.42}
                stroke="#b48a3e"
                strokeWidth={4}
              />
              <line
                x1={wx}
                y1={windowTopY + windowHeight * 0.72}
                x2={wx + windowWidth}
                y2={windowTopY + windowHeight * 0.72}
                stroke="#b48a3e"
                strokeWidth={4}
              />

              {/* Dramatic diagonal sunbeam shaft */}
              <polygon
                points={`${wx},${rectTop} ${wx + windowWidth},${rectBottom} ${wx + windowWidth * 1.55},${height} ${wx + windowWidth * 0.25},${height}`}
                fill="url(#sunbeam-grad)"
              />
            </g>
          );
        })}

        {/* Wainscoting / gold dado rail along far wall */}
        <rect
          x={0}
          y={horizonY - 22}
          width={width}
          height={22}
          fill="url(#gold-pillar-grad)"
          opacity={0.75}
        />

        {/* Polished marble floor */}
        <rect
          x={0}
          y={horizonY}
          width={width}
          height={height - horizonY}
          fill="url(#corridor-floor-grad)"
        />
        <line
          x1={0}
          y1={horizonY}
          x2={width}
          y2={horizonY}
          stroke="#9a825b"
          strokeWidth={4}
        />

        {/* Perspective marble tile grid */}
        {[-0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2, 1.5].map((f, idx) => {
          const topX = width * (0.5 + (f - 0.5) * 0.62) + cameraPanX * 0.15;
          const botX = width * (0.5 + (f - 0.5) * 1.45) + cameraPanX * 0.7;
          return (
            <line
              key={idx}
              x1={topX}
              y1={horizonY}
              x2={botX}
              y2={height}
              stroke="#b49d7a"
              strokeWidth={2}
              opacity={0.45}
            />
          );
        })}
        {[0.18, 0.42, 0.7].map((fy, idx) => {
          const y = horizonY + (height - horizonY) * fy;
          return (
            <line
              key={idx}
              x1={0}
              y1={y}
              x2={width}
              y2={y}
              stroke="#b49d7a"
              strokeWidth={1.8}
              opacity={0.35}
            />
          );
        })}

        {/* Soft window light reflections on marble floor */}
        {Array.from({length: windowCount}).map((_, i) => {
          const wx = firstWindowX + i * (windowWidth + windowGap) + cameraPanX * 0.12;
          return (
            <polygon
              key={i}
              points={`${wx + 10},${horizonY + 4} ${wx + windowWidth - 10},${horizonY + 4} ${wx + windowWidth * 1.25},${height} ${wx + windowWidth * 0.15},${height}`}
              fill="#fef9c3"
              opacity={0.18}
            />
          );
        })}
      </svg>

      {/* LAYER 1: Far student crowd silhouettes (slower parallax, softer blur) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: horizonY - farCrowdHeight * 0.88,
          height: farCrowdHeight,
          overflow: 'hidden',
          pointerEvents: 'none',
          opacity: 0.34,
          filter: 'url(#npc-silhouette-filter) brightness(0) blur(4px)',
        }}
      >
        <Img
          src={npcSrc}
          style={{
            position: 'absolute',
            left: farCrowdShift,
            top: 0,
            width: farCrowdWidth,
            height: farCrowdHeight,
            maxWidth: 'none',
          }}
        />
        <Img
          src={npcSrc}
          style={{
            position: 'absolute',
            left: farCrowdShift + farCrowdWidth * 0.88,
            top: 0,
            width: farCrowdWidth,
            height: farCrowdHeight,
            maxWidth: 'none',
            transform: 'scaleX(-1)',
          }}
        />
      </div>

      {/* Midground & foreground ornate gold pillars */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {pillars.map((p, idx) => {
          const px = p.xFrac * width + cameraPanX * p.parallaxFactor;
          const pw = p.widthFrac * width;
          const pyTop = p.topFrac * height;
          const pyBot = p.bottomFrac * height;
          const ph = pyBot - pyTop;

          return (
            <g key={idx} opacity={p.opacity}>
              {/* Pillar shaft */}
              <rect
                x={px}
                y={pyTop}
                width={pw}
                height={ph}
                fill="url(#marble-pillar-grad)"
                stroke="#b09c7b"
                strokeWidth={2}
              />
              {/* Vertical fluting grooves */}
              {[0.25, 0.5, 0.75].map((gFrac, gi) => (
                <line
                  key={gi}
                  x1={px + pw * gFrac}
                  y1={pyTop + 26}
                  x2={px + pw * gFrac}
                  y2={pyBot - 28}
                  stroke="#d5c6ad"
                  strokeWidth={2}
                />
              ))}
              {/* Gold capital & base trim */}
              <rect
                x={px - pw * 0.14}
                y={pyTop}
                width={pw * 1.28}
                height={26}
                rx={4}
                fill="url(#gold-pillar-grad)"
              />
              <rect
                x={px - pw * 0.1}
                y={pyTop + 26}
                width={pw * 1.2}
                height={10}
                fill="url(#gold-pillar-grad)"
              />
              <rect
                x={px - pw * 0.14}
                y={pyBot - 28}
                width={pw * 1.28}
                height={28}
                rx={4}
                fill="url(#gold-pillar-grad)"
              />
              {/* Gold academy crest band at mid-height */}
              <rect
                x={px - 2}
                y={pyTop + ph * 0.46}
                width={pw + 4}
                height={14}
                fill="url(#gold-pillar-grad)"
              />
            </g>
          );
        })}
      </svg>

      {/* LAYER 2: Nearer student crowd silhouettes (faster parallax, shallower blur) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: horizonY - nearCrowdHeight * 0.78,
          height: nearCrowdHeight,
          overflow: 'hidden',
          pointerEvents: 'none',
          opacity: 0.54,
          filter: 'url(#npc-silhouette-filter) brightness(0) blur(2px)',
        }}
      >
        <Img
          src={npcSrc}
          style={{
            position: 'absolute',
            left: nearCrowdShift,
            top: 0,
            width: nearCrowdWidth,
            height: nearCrowdHeight,
            maxWidth: 'none',
          }}
        />
        <Img
          src={npcSrc}
          style={{
            position: 'absolute',
            left: nearCrowdShift + nearCrowdWidth * 0.9,
            top: 0,
            width: nearCrowdWidth,
            height: nearCrowdHeight,
            maxWidth: 'none',
            transform: 'scaleX(-1)',
          }}
        />
      </div>

      {/* Sunlit floating dust motes */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {Array.from({length: 18}).map((_, i) => {
          const x = random(`bg-mote-x-${i}`) * width + Math.sin(frame * 0.02 + i) * 18;
          const y = random(`bg-mote-y-${i}`) * height * 0.78 + Math.cos(frame * 0.025 + i) * 12;
          const r = 1.5 + random(`bg-mote-r-${i}`) * 3;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={r}
              fill="#fef9c3"
              opacity={0.45 + Math.sin(frame * 0.06 + i) * 0.2}
            />
          );
        })}
      </svg>

      {children}
    </AbsoluteFill>
  );
};
