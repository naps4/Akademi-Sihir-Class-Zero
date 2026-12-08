import React from 'react';
import {random} from 'remotion';
import {clamp, type Vec2} from '../utils/ik';

export type SpeedLinesProps = {
  /** Frame counter driving deterministic streak animation */
  readonly frame: number;
  /** 0 to 1 intensity of speed lines */
  readonly intensity: number;
  /** Focus point (typically near Raka's torso/fist) */
  readonly focus: Vec2;
  /** Screen width */
  readonly width: number;
  /** Screen height */
  readonly height: number;
};

const SPEED_LINE_COUNT = 26;

export const SpeedLines: React.FC<SpeedLinesProps> = ({
  frame,
  intensity,
  focus,
  width,
  height,
}) => {
  if (intensity <= 0.02) {
    return null;
  }

  // Bucket every 2 frames so lines whip briskly at 60fps without noisy flicker
  const bucket = Math.floor(frame / 2);

  return (
    <g opacity={clamp(intensity, 0, 1)}>
      {Array.from({length: SPEED_LINE_COUNT}).map((_, i) => {
        const yNorm = random(`sl-y-${i}-${bucket % 7}`);
        const ySpread = (yNorm - 0.5) * height * 0.72;
        const y = clamp(focus.y + ySpread, 80, height - 100);

        const len = 140 + random(`sl-len-${i}-${bucket}`) * 340 * intensity;
        const offsetX =
          (random(`sl-x-${i}-${bucket}`) - 0.35) * width * 0.75;
        const xEnd = focus.x - 30 + offsetX;
        const xStart = xEnd - len;
        const thickness = 1.5 + random(`sl-w-${i}`) * 3.5;
        const alpha = (0.22 + random(`sl-a-${i}-${bucket}`) * 0.48) * intensity;

        return (
          <line
            key={i}
            x1={xStart}
            y1={y}
            x2={xEnd}
            y2={y}
            stroke="#0f172a"
            strokeWidth={thickness}
            strokeLinecap="round"
            opacity={alpha}
          />
        );
      })}
    </g>
  );
};

export type ShatterBurstProps = {
  readonly id: string;
  readonly origin: Vec2;
  /** Frames elapsed since the hit occurred (< 0 means not yet triggered) */
  readonly elapsedFrames: number;
  readonly particleCount?: number;
  readonly spreadScale?: number;
  readonly floorY?: number;
};

export const ShatterBurst: React.FC<ShatterBurstProps> = ({
  id,
  origin,
  elapsedFrames,
  particleCount = 34,
  spreadScale = 1,
  floorY = 820,
}) => {
  if (elapsedFrames < 0 || elapsedFrames > 95) {
    return null;
  }

  const tSec = elapsedFrames / 60;
  const shockRadius = elapsedFrames * 28 * spreadScale;
  const shockOpacity = clamp(1 - elapsedFrames / 16, 0, 0.9);
  const flashOpacity =
    elapsedFrames < 4 ? clamp(1 - elapsedFrames / 4, 0, 1) : 0;

  return (
    <g>
      {/* Brief impact flash star */}
      {flashOpacity > 0.01 ? (
        <g
          transform={`translate(${origin.x}, ${origin.y})`}
          opacity={flashOpacity}
        >
          <circle cx={0} cy={0} r={55 * spreadScale} fill="#e0f2fe" />
          <polygon
            points={`0,${-130 * spreadScale} ${18 * spreadScale},${-18 * spreadScale} ${130 * spreadScale},0 ${18 * spreadScale},${18 * spreadScale} 0,${130 * spreadScale} ${-18 * spreadScale},${18 * spreadScale} ${-130 * spreadScale},0 ${-18 * spreadScale},${-18 * spreadScale}`}
            fill="#ffffff"
          />
        </g>
      ) : null}

      {/* Expanding blue shockwave ring */}
      {shockOpacity > 0.01 ? (
        <ellipse
          cx={origin.x}
          cy={origin.y}
          rx={shockRadius * 0.72}
          ry={shockRadius}
          fill="none"
          stroke="#7dd3fc"
          strokeWidth={Math.max(2, 10 - elapsedFrames * 0.55)}
          opacity={shockOpacity}
        />
      ) : null}

      {/* Deterministic blue crystal/rune shards */}
      {Array.from({length: particleCount}).map((_, i) => {
        const seedBase = `${id}-p-${i}`;
        // Bias angles outward mostly forward/up/down, some bouncing back
        const angle =
          (random(`${seedBase}-ang`) - 0.5) * Math.PI * 1.85 +
          (random(`${seedBase}-side`) > 0.28 ? 0 : Math.PI);
        const speed =
          (380 + random(`${seedBase}-spd`) * 920) * spreadScale;
        const drag = 1 - Math.min(0.65, tSec * 0.55);
        const vx = Math.cos(angle) * speed * drag;
        const vy = Math.sin(angle) * speed * drag - 90 * spreadScale;
        const gravity = 820;

        const rawX = origin.x + vx * tSec;
        const rawY = origin.y + vy * tSec + 0.5 * gravity * tSec * tSec;
        const y = Math.min(floorY + 8, rawY);
        const settled = rawY >= floorY + 8;

        const size = (7 + random(`${seedBase}-sz`) * 16) * spreadScale;
        const rotSpeed = (random(`${seedBase}-rot`) - 0.5) * 720;
        const rot = settled
          ? random(`${seedBase}-rot0`) * 180
          : random(`${seedBase}-rot0`) * 360 + rotSpeed * tSec;

        const life = clamp(1 - elapsedFrames / 82, 0, 1);
        if (life <= 0.01) {
          return null;
        }

        const colorPick = random(`${seedBase}-col`);
        const fill =
          colorPick > 0.65
            ? '#e0f2fe'
            : colorPick > 0.3
              ? '#38bdf8'
              : '#0284c7';

        const shardType = random(`${seedBase}-shape`);
        const points =
          shardType > 0.5
            ? `0,${-size} ${size * 0.45},0 0,${size * 0.85} ${-size * 0.45},0`
            : `0,${-size * 0.9} ${size * 0.7},${size * 0.5} ${-size * 0.55},${size * 0.65}`;

        return (
          <polygon
            key={i}
            points={points}
            fill={fill}
            stroke="#bae6fd"
            strokeWidth={1}
            opacity={life * 0.95}
            transform={`translate(${rawX}, ${y}) rotate(${rot})`}
          />
        );
      })}
    </g>
  );
};
