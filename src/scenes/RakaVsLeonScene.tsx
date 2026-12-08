import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  FLOOR_Y,
  getCameraState,
  getFightTiming,
  getLeonPose,
  getMagicCircleState,
  getRakaPose,
} from '../animations/fightChoreography';
import {ShatterBurst, SpeedLines} from '../components/EffectsLayer';
import {MagicCircle} from '../components/MagicCircle';
import {StickmanRig} from '../components/StickmanRig';

export type RakaVsLeonProps = {
  readonly rakaColor: string;
  readonly leonColor: string;
  readonly leonAuraColor: string;
  readonly magicCircleColor: string;
  readonly backgroundColor: string;
};

const DUST_COUNT = 16;

export const RakaVsLeonScene: React.FC<RakaVsLeonProps> = ({
  rakaColor,
  leonColor,
  leonAuraColor,
  magicCircleColor,
  backgroundColor,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const timing = getFightTiming(frame);
  const raka = getRakaPose(timing.poseFrame);
  const rakaTrail1 = getRakaPose(timing.poseFrame - 2.5);
  const rakaTrail2 = getRakaPose(timing.poseFrame - 5);

  const leonPose = getLeonPose(timing.poseFrame);
  const magic = getMagicCircleState(timing.rawFrame, timing.poseFrame);
  const camera = getCameraState(timing.rawFrame, timing);

  const showTrail = !timing.isHitStop && raka.speedFactor > 0.35;
  const rakaMotionBlurX = timing.isHitStop ? 0 : raka.speedFactor * 4.5;

  // Camera transform anchored on dynamic focal point
  const camTranslateX = width / 2 - camera.focusX * camera.zoom;
  const camTranslateY = height / 2 - camera.focusY * camera.zoom;

  const hitFlashOpacity =
    timing.hit1Elapsed >= 0 && timing.hit1Elapsed < 3
      ? 0.28
      : timing.hit2Elapsed >= 0 && timing.hit2Elapsed < 3
        ? 0.42
        : 0;

  return (
    <AbsoluteFill style={{backgroundColor, overflow: 'hidden'}}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{display: 'block'}}
      >
        <defs>
          <linearGradient id="arena-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="68%" stopColor={backgroundColor} />
            <stop offset="100%" stopColor="#dbe4f0" />
          </linearGradient>
          <linearGradient id="arena-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <radialGradient id="impact-vignette" cx="50%" cy="50%" r="65%">
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.45" />
          </radialGradient>
        </defs>

        {/* Static atmospheric sky */}
        <rect x={0} y={0} width={width} height={height} fill="url(#arena-sky)" />

        {/* Camera-tracked world */}
        <g
          transform={`translate(${camTranslateX}, ${camTranslateY}) scale(${camera.zoom})`}
        >
          {/* Distant horizon silhouettes & ground plane */}
          <rect
            x={-400}
            y={FLOOR_Y}
            width={width + 1200}
            height={500}
            fill="url(#arena-floor)"
          />
          <line
            x1={-400}
            y1={FLOOR_Y}
            x2={width + 800}
            y2={FLOOR_Y}
            stroke="#334155"
            strokeWidth={4}
          />

          {/* Perspective floor guide lines for speed reference */}
          {[-200, 150, 500, 850, 1200, 1550, 1900].map((gx, idx) => (
            <line
              key={idx}
              x1={gx}
              y1={FLOOR_Y}
              x2={gx - 180}
              y2={FLOOR_Y + 280}
              stroke="#64748b"
              strokeWidth={2}
              opacity={0.28}
            />
          ))}

          {/* Deterministic floating arena dust */}
          {Array.from({length: DUST_COUNT}).map((_, i) => {
            const baseX = 180 + random(`dust-x-${i}`) * 1560;
            const baseY = 380 + random(`dust-y-${i}`) * 410;
            const driftX = Math.sin(frame * 0.03 + i) * 14;
            const driftY = Math.cos(frame * 0.025 + i * 2) * 8;
            const r = 1.5 + random(`dust-r-${i}`) * 2.5;
            return (
              <circle
                key={i}
                cx={baseX + driftX}
                cy={baseY + driftY}
                r={r}
                fill="#64748b"
                opacity={0.35}
              />
            );
          })}

          {/* Ground contact shadows */}
          <ellipse
            cx={raka.pose.hip.x}
            cy={FLOOR_Y + 4}
            rx={56}
            ry={10}
            fill="#0f172a"
            opacity={0.22}
          />
          <ellipse
            cx={leonPose.hip.x}
            cy={FLOOR_Y + 4}
            rx={58}
            ry={10}
            fill="#0284c7"
            opacity={0.28}
          />

          {/* Speed lines behind Raka during fast dash & punches */}
          <SpeedLines
            frame={timing.poseFrame}
            intensity={timing.isHitStop ? 0.95 : raka.speedFactor}
            focus={{x: raka.pose.hip.x + 20, y: raka.pose.hip.y - 45}}
            width={width}
            height={height}
          />

          {/* Leon (bright blue aura, using shared StickmanRig) */}
          <StickmanRig
            id="leon"
            pose={leonPose}
            appearance={{
              strokeColor: leonColor,
              strokeWidth: 11,
              auraColor: leonAuraColor,
              auraIntensity: magic.damageStage === 2 ? 0.65 : 1.15,
              fistHighlightColor: '#7dd3fc',
            }}
          />

          {/* Leon's glowing magic circle */}
          <MagicCircle
            center={magic.center}
            radius={158}
            scale={magic.scale}
            opacity={magic.opacity}
            rotationDeg={magic.rotationDeg}
            chargeIntensity={magic.chargeIntensity}
            damageStage={magic.damageStage}
            squashX={magic.squashX}
            color={magicCircleColor}
          />

          {/* Raka motion-blur afterimage trails (pure dark silhouettes, NO aura) */}
          {showTrail ? (
            <>
              <StickmanRig
                id="raka-trail-2"
                pose={rakaTrail2.pose}
                opacity={0.11 * raka.speedFactor}
                motionBlurX={raka.speedFactor * 9}
                showBadge={false}
                appearance={{
                  strokeColor: rakaColor,
                  strokeWidth: 14,
                }}
              />
              <StickmanRig
                id="raka-trail-1"
                pose={rakaTrail1.pose}
                opacity={0.22 * raka.speedFactor}
                motionBlurX={raka.speedFactor * 6}
                showBadge={false}
                appearance={{
                  strokeColor: rakaColor,
                  strokeWidth: 14,
                }}
              />
            </>
          ) : null}

          {/* Raka (pitch-black thick strokes, NO aura, "0" chest badge, shared StickmanRig) */}
          <StickmanRig
            id="raka"
            pose={raka.pose}
            motionBlurX={rakaMotionBlurX}
            appearance={{
              strokeColor: rakaColor,
              strokeWidth: 14,
              chestBadge: '0',
              badgeFill: '#050507',
              badgeBorderColor: '#f8fafc',
              badgeTextColor: '#ffffff',
            }}
          />

          {/* Hit 1 & Hit 2 shockwaves and blue crystal shatter particles */}
          <ShatterBurst
            id="hit-1"
            origin={{x: 1246, y: 655}}
            elapsedFrames={timing.hit1Elapsed}
            particleCount={24}
            spreadScale={0.85}
            floorY={FLOOR_Y}
          />
          <ShatterBurst
            id="hit-2"
            origin={{x: 1265, y: 655}}
            elapsedFrames={timing.hit2Elapsed}
            particleCount={48}
            spreadScale={1.35}
            floorY={FLOOR_Y}
          />
        </g>

        {/* Brief impact frame flash during hit-stop */}
        {hitFlashOpacity > 0 ? (
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill="url(#impact-vignette)"
            opacity={hitFlashOpacity}
          />
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};
