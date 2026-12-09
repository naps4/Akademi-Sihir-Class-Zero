import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type MagicAcademyStageProps = {
  /** Horizontal camera offset (px) to drive 3-layer parallax depth */
  readonly cameraPanX?: number;
  /** Vertical camera offset (px) */
  readonly cameraPanY?: number;
  /** Optional explicit floor Y coordinate (e.g. 1480 for Ep01_Part1 portrait) */
  readonly floorYOverride?: number;
  /** Optional dimmed & blurred background NPC student crowd silhouettes */
  readonly showCrowd?: boolean;
  /** Main characters & effects rendered on the battle plane */
  readonly children?: React.ReactNode;
  /**
   * Optional duplicate of the battle plane rendered automatically as a
   * dark-marble floor reflection (scaleY(-1), opacity 0.15, blur(2px)).
   */
  readonly reflectionContent?: React.ReactNode;
};

export const getAcademyFloorY = (height: number): number => {
  return Math.round(height * 0.72);
};

/**
 * 3-Layer Parallax Alan Becker-style Gothic Magic Academy stage (Astra Academy),
 * responsive for both 1080x1920 (9:16) and 1920x1080 (16:9).
 */
export const MagicAcademyStage: React.FC<MagicAcademyStageProps> = ({
  cameraPanX = 0,
  cameraPanY = 0,
  floorYOverride,
  showCrowd = false,
  children,
  reflectionContent,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;
  const floorY = floorYOverride ?? getAcademyFloorY(height);

  // Layer parallax factors
  const farX = cameraPanX * 0.12;
  const midX = cameraPanX * 0.42;
  const foreX = cameraPanX * 0.85;

  const slowRuneSpin = frame * 0.08;

  // Responsive gothic arched windows in midground (bright backlight for high-contrast black silhouette)
  const windowCount = isPortrait ? 2 : 3;
  const winW = isPortrait ? width * 0.34 : width * 0.21;
  const winH = isPortrait ? height * 0.45 : height * 0.52;
  const winGap = isPortrait ? width * 0.08 : width * 0.07;
  const totalWinW = windowCount * winW + (windowCount - 1) * winGap;
  const winStartX = (width - totalWinW) / 2;
  const winTopY = height * 0.1;

  // Flanking gold-accented marble pillars kept clear of the center combat lane
  const pillarPositions = isPortrait
    ? [width * 0.02, width * 0.89]
    : [width * 0.04, width * 0.17, width * 0.77, width * 0.9];
  const pillarW = isPortrait ? width * 0.09 : width * 0.058;

  // Gothic tower silhouettes for Far Background
  const towers = [
    {x: width * 0.06, w: width * 0.12, h: height * 0.46},
    {x: width * 0.22, w: width * 0.09, h: height * 0.36},
    {x: width * 0.46, w: width * 0.14, h: height * 0.5},
    {x: width * 0.68, w: width * 0.1, h: height * 0.38},
    {x: width * 0.82, w: width * 0.13, h: height * 0.47},
  ];

  // Waving black-gold academy banners on flanking pillars
  const bannerSway1 = Math.sin(frame * 0.05) * 14;
  const bannerSway2 = Math.sin(frame * 0.05 + 1.4) * 14;

  return (
    <AbsoluteFill style={{backgroundColor: '#0B0E17', overflow: 'hidden'}}>
      {/* ================================================================
          LAYER 1: FAR BACKGROUND (Mystical night sky, blurred towers, giant rune ring)
         ================================================================ */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <defs>
          <linearGradient id="ab-sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0B0E17" />
            <stop offset="52%" stopColor="#131A2D" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>

          <filter id="ab-npc-silhouette" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.03
                0 0 0 0 0.05
                0 0 0 0 0.09
                -2.6 -2.6 -2.6 7.3 0
              "
            />
          </filter>

          <radialGradient id="ab-arena-backlight" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="#dbeafe" stopOpacity={0.55} />
            <stop offset="45%" stopColor="#93c5fd" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#242E49" stopOpacity={0} />
          </radialGradient>

          <linearGradient id="ab-godray-grad" x1="0%" y1="0%" x2="30%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity={0.48} />
            <stop offset="55%" stopColor="#bae6fd" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#242E49" stopOpacity={0} />
          </linearGradient>

          <linearGradient id="ab-pillar-marble" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="35%" stopColor="#475569" />
            <stop offset="72%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          <linearGradient id="ab-gold-trim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#854d0e" />
            <stop offset="35%" stopColor="#fde047" />
            <stop offset="70%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#713f12" />
          </linearGradient>

          <linearGradient id="ab-floor-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#13192b" />
            <stop offset="45%" stopColor="#0c101c" />
            <stop offset="100%" stopColor="#06080f" />
          </linearGradient>

          <filter id="ab-tower-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* Night/twilight sky */}
        <rect x={0} y={0} width={width} height={floorY} fill="url(#ab-sky-grad)" />

        {/* Subtle twinkling distant stars */}
        {Array.from({length: 28}).map((_, i) => {
          const sx = random(`ab-star-x-${i}`) * width + farX * 0.4;
          const sy = random(`ab-star-y-${i}`) * floorY * 0.72;
          const sr = 1 + random(`ab-star-r-${i}`) * 2;
          const alpha = 0.25 + Math.sin(frame * 0.04 + i) * 0.2;
          return <circle key={i} cx={sx} cy={sy} r={sr} fill="#e2e8f0" opacity={alpha} />;
        })}

        {/* Giant slowly-rotating transparent arcane rune ring in far sky */}
        <g
          transform={`translate(${width / 2 + farX}, ${floorY * 0.42}) rotate(${slowRuneSpin})`}
          opacity={0.14}
        >
          <circle
            cx={0}
            cy={0}
            r={Math.min(width, height) * 0.46}
            fill="none"
            stroke="#93c5fd"
            strokeWidth={3}
          />
          <circle
            cx={0}
            cy={0}
            r={Math.min(width, height) * 0.41}
            fill="none"
            stroke="#fde047"
            strokeWidth={2}
            strokeDasharray="18 14"
          />
          {Array.from({length: 12}).map((_, i) => {
            const ang = (i * 360) / 12;
            const rOuter = Math.min(width, height) * 0.46;
            const rInner = Math.min(width, height) * 0.41;
            return (
              <line
                key={i}
                x1={0}
                y1={-rOuter}
                x2={0}
                y2={-rInner}
                stroke="#bae6fd"
                strokeWidth={2.5}
                transform={`rotate(${ang})`}
              />
            );
          })}
        </g>

        {/* Blurred gothic castle tower silhouettes */}
        <g filter="url(#ab-tower-blur)" transform={`translate(${farX}, ${cameraPanY * 0.1})`}>
          {towers.map((t, i) => {
            const baseY = floorY;
            const topY = baseY - t.h;
            return (
              <g key={i}>
                <rect x={t.x} y={topY + 60} width={t.w} height={t.h - 60} fill="#0b0f1b" />
                <polygon
                  points={`${t.x - 8},${topY + 64} ${t.x + t.w / 2},${topY} ${t.x + t.w + 8},${topY + 64}`}
                  fill="#0b0f1b"
                />
                <circle
                  cx={t.x + t.w / 2}
                  cy={topY + 120}
                  r={4}
                  fill="#fde047"
                  opacity={0.45}
                />
              </g>
            );
          })}
        </g>

        {/* ================================================================
            LAYER 2: MIDGROUND (Bright arched windows, god-rays, gold pillars & banners)
           ================================================================ */}
        <g transform={`translate(${midX}, ${cameraPanY * 0.35})`}>
          {/* Luminous atmospheric wash behind combat plane so black Raka silhouette pops cleanly */}
          <ellipse
            cx={width / 2}
            cy={floorY * 0.65}
            rx={width * 0.48}
            ry={floorY * 0.48}
            fill="url(#ab-arena-backlight)"
          />

          {/* High arched windows + diagonal volumetric god-rays */}
          {Array.from({length: windowCount}).map((_, i) => {
            const wx = winStartX + i * (winW + winGap);
            const archR = winW / 2;
            const archY = winTopY + archR;
            const botY = winTopY + winH;
            const path = `M ${wx} ${botY} L ${wx} ${archY} A ${archR} ${archR} 0 0 1 ${wx + winW} ${archY} L ${wx + winW} ${botY} Z`;

            return (
              <g key={i}>
                <path
                  d={path}
                  fill="#cbd5e1"
                  fillOpacity={0.32}
                  stroke="url(#ab-gold-trim)"
                  strokeWidth={6}
                />
                <line
                  x1={wx + winW / 2}
                  y1={winTopY + 6}
                  x2={wx + winW / 2}
                  y2={botY}
                  stroke="#94a3b8"
                  strokeWidth={3}
                  opacity={0.45}
                />
                <line
                  x1={wx}
                  y1={winTopY + winH * 0.48}
                  x2={wx + winW}
                  y2={winTopY + winH * 0.48}
                  stroke="#94a3b8"
                  strokeWidth={3}
                  opacity={0.45}
                />
                {/* Diagonal volumetric god-ray shaft */}
                <polygon
                  points={`${wx},${archY} ${wx + winW},${botY} ${wx + winW * 1.45},${floorY + 120} ${wx - winW * 0.1},${floorY + 120}`}
                  fill="url(#ab-godray-grad)"
                />
              </g>
            );
          })}

          {/* Flanking marble pillars with gold trim */}
          {pillarPositions.map((px, i) => (
            <g key={i}>
              <rect
                x={px}
                y={0}
                width={pillarW}
                height={floorY}
                fill="url(#ab-pillar-marble)"
                stroke="#0f172a"
                strokeWidth={2}
              />
              <rect
                x={px - 6}
                y={floorY - 26}
                width={pillarW + 12}
                height={26}
                rx={3}
                fill="url(#ab-gold-trim)"
              />
              <rect
                x={px - 4}
                y={height * 0.08}
                width={pillarW + 8}
                height={12}
                fill="url(#ab-gold-trim)"
              />
            </g>
          ))}

          {/* Slowly waving Astra Academy black-and-gold banners */}
          {[
            {x: pillarPositions[0] + pillarW * 0.5, sway: bannerSway1},
            {
              x: pillarPositions[pillarPositions.length - 1] + pillarW * 0.5,
              sway: bannerSway2,
            },
          ].map((b, idx) => {
            const bw = isPortrait ? 56 : 64;
            const bh = isPortrait ? 260 : 210;
            const topY = height * 0.1;
            return (
              <g key={idx}>
                <line
                  x1={b.x - bw * 0.6}
                  y1={topY}
                  x2={b.x + bw * 0.6}
                  y2={topY}
                  stroke="#eab308"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${b.x - bw / 2} ${topY} Q ${b.x - bw / 2 + b.sway * 0.6} ${topY + bh * 0.5} ${b.x - bw / 2 + b.sway} ${topY + bh * 0.82} L ${b.x + b.sway} ${topY + bh} L ${b.x + bw / 2 + b.sway} ${topY + bh * 0.82} Q ${b.x + bw / 2 + b.sway * 0.6} ${topY + bh * 0.5} ${b.x + bw / 2} ${topY} Z`}
                  fill="#09090b"
                  stroke="#eab308"
                  strokeWidth={3}
                />
                <polygon
                  points={`${b.x + b.sway * 0.45},${topY + bh * 0.28} ${b.x + 12 + b.sway * 0.45},${topY + bh * 0.42} ${b.x + b.sway * 0.45},${topY + bh * 0.56} ${b.x - 12 + b.sway * 0.45},${topY + bh * 0.42}`}
                  fill="#eab308"
                  opacity={0.85}
                />
              </g>
            );
          })}
        </g>

        {/* ================================================================
            LAYER 3: FOREGROUND FLOOR (Reflective dark marble + gold arena ring)
           ================================================================ */}
        <g>
          <rect
            x={0}
            y={floorY}
            width={width}
            height={height - floorY}
            fill="url(#ab-floor-grad)"
          />
          <line
            x1={0}
            y1={floorY}
            x2={width}
            y2={floorY}
            stroke="#475569"
            strokeWidth={3}
          />

          {/* Perspective marble floor lines */}
          {[-0.5, -0.2, 0.1, 0.4, 0.6, 0.9, 1.2, 1.5].map((f, idx) => {
            const topX = width * (0.5 + (f - 0.5) * 0.6) + midX;
            const botX = width * (0.5 + (f - 0.5) * 1.45) + foreX;
            return (
              <line
                key={idx}
                x1={topX}
                y1={floorY}
                x2={botX}
                y2={height}
                stroke="#334155"
                strokeWidth={2}
                opacity={0.45}
              />
            );
          })}
          {[0.2, 0.46, 0.76].map((fy, idx) => {
            const y = floorY + (height - floorY) * fy;
            return (
              <line
                key={idx}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke="#334155"
                strokeWidth={1.8}
                opacity={0.38}
              />
            );
          })}

          {/* Dim gold duel arena circle engraved in perspective */}
          <g transform={`translate(${width / 2 + foreX * 0.6}, ${floorY + (height - floorY) * 0.36})`} opacity={0.34}>
            <ellipse
              cx={0}
              cy={0}
              rx={isPortrait ? 410 : 620}
              ry={isPortrait ? 76 : 86}
              fill="none"
              stroke="#eab308"
              strokeWidth={3}
            />
            <ellipse
              cx={0}
              cy={0}
              rx={isPortrait ? 375 : 570}
              ry={isPortrait ? 66 : 75}
              fill="none"
              stroke="#fde047"
              strokeWidth={1.5}
              strokeDasharray="16 12"
            />
          </g>
        </g>
      </svg>

      {/* Optional background NPC crowd silhouettes (scaled 0.65x of main fighters, blurred & low opacity) */}
      {showCrowd ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: floorY,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          {(() => {
            const npcSrc = staticFile('karakter/Npc lainnya.jpg');
            const crowdH = isPortrait ? 235 : 195;
            const crowdW = Math.round(crowdH * (2720 / 1530));
            return (
              <>
                <Img
                  src={npcSrc}
                  style={{
                    position: 'absolute',
                    left: Math.round(width * 0.03 + midX * 0.65),
                    top: floorY - crowdH + 8,
                    width: crowdW,
                    height: crowdH,
                    objectFit: 'cover',
                    opacity: 0.22,
                    filter: 'url(#ab-npc-silhouette) blur(3px)',
                    mixBlendMode: 'normal',
                  }}
                />
                <Img
                  src={npcSrc}
                  style={{
                    position: 'absolute',
                    right: Math.round(width * 0.03 - midX * 0.65),
                    top: floorY - crowdH + 10,
                    width: crowdW,
                    height: crowdH,
                    objectFit: 'cover',
                    opacity: 0.22,
                    transform: 'scaleX(-1)',
                    filter: 'url(#ab-npc-silhouette) blur(3px)',
                    mixBlendMode: 'normal',
                  }}
                />
              </>
            );
          })()}
        </div>
      ) : null}

      {/* Inverted character reflection clipped cleanly inside the glossy floor */}
      {reflectionContent ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: floorY,
            bottom: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: -floorY,
              width,
              height,
              transformOrigin: `0px ${floorY}px`,
              transform: 'scaleY(-1)',
              opacity: 0.15,
              filter: 'blur(2px)',
            }}
          >
            {reflectionContent}
          </div>
        </div>
      ) : null}

      {/* Subtle bright horizon glow strip to ground the duelists */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: floorY - 36,
          height: 36,
          background:
            'linear-gradient(180deg, rgba(186,230,253,0) 0%, rgba(186,230,253,0.12) 100%)',
          pointerEvents: 'none',
        }}
      />

      {children}
    </AbsoluteFill>
  );
};
