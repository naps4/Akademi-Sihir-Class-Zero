import React from 'react';
import {type Vec2} from '../utils/ik';

export type MagicCircleProps = {
  readonly center: Vec2;
  readonly radius: number;
  /** 0 to 1 appearance scale */
  readonly scale: number;
  /** Overall opacity 0 to 1 */
  readonly opacity: number;
  /** Rotation angle in degrees driven by frame */
  readonly rotationDeg: number;
  /** Energy charge intensity (0 to 1.5) */
  readonly chargeIntensity: number;
  /** 0 = intact, 1 = cracked after first punch, 2 = shattered */
  readonly damageStage: number;
  /** Impact recoil compression along X (0 = normal, >0 = pushed inward) */
  readonly squashX?: number;
  readonly color?: string;
};

const RUNE_COUNT = 12;

export const MagicCircle: React.FC<MagicCircleProps> = ({
  center,
  radius,
  scale,
  opacity,
  rotationDeg,
  chargeIntensity,
  damageStage,
  squashX = 0,
  color = '#38bdf8',
}) => {
  if (opacity <= 0.01 || scale <= 0.01) {
    return null;
  }

  // Perspective foreshortening: facing Raka along the X axis
  const perspectiveX = Math.max(0.25, 0.56 - squashX * 0.14);
  const innerSpin = -rotationDeg * 1.45;
  const glowStd = 6 + chargeIntensity * 10;

  // Hexagram vertices on radius * 0.78
  const hexR = radius * 0.78;
  const tri1Points = [0, 120, 240]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return `${Math.cos(rad) * hexR},${Math.sin(rad) * hexR}`;
    })
    .join(' ');
  const tri2Points = [60, 180, 300]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return `${Math.cos(rad) * hexR},${Math.sin(rad) * hexR}`;
    })
    .join(' ');

  return (
    <g
      transform={`translate(${center.x}, ${center.y}) scale(${perspectiveX * scale}, ${scale})`}
      opacity={opacity}
      filter="url(#magic-circle-glow)"
    >
      <defs>
        <filter
          id="magic-circle-glow"
          x="-80%"
          y="-80%"
          width="260%"
          height="260%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation={glowStd}
            floodColor={color}
            floodOpacity="0.95"
          />
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation={glowStd * 2.2}
            floodColor="#0284c7"
            floodOpacity="0.7"
          />
        </filter>
        <radialGradient id="magic-core-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.65 * chargeIntensity} />
          <stop offset="45%" stopColor={color} stopOpacity={0.35 * chargeIntensity} />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Luminous energy disc */}
      <circle cx={0} cy={0} r={radius * 0.96} fill="url(#magic-core-grad)" />

      {/* Outer rotating ring + rune ticks */}
      <g transform={`rotate(${rotationDeg})`}>
        <circle
          cx={0}
          cy={0}
          r={radius}
          fill="none"
          stroke="#bae6fd"
          strokeWidth={4}
        />
        <circle
          cx={0}
          cy={0}
          r={radius * 0.9}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray="14 10"
        />
        <circle
          cx={0}
          cy={0}
          r={radius * 0.82}
          fill="none"
          stroke="#e0f2fe"
          strokeWidth={2}
        />

        {Array.from({length: RUNE_COUNT}).map((_, i) => {
          const angle = (i * 360) / RUNE_COUNT;
          return (
            <g key={i} transform={`rotate(${angle})`}>
              <line
                x1={0}
                y1={-radius * 0.98}
                x2={0}
                y2={-radius * 0.84}
                stroke="#e0f2fe"
                strokeWidth={2.5}
              />
              <polygon
                points={`0,${-radius * 0.95} 5,${-radius * 0.89} 0,${-radius * 0.83} -5,${-radius * 0.89}`}
                fill="#7dd3fc"
              />
            </g>
          );
        })}
      </g>

      {/* Counter-rotating hexagram & inner sigil */}
      <g transform={`rotate(${innerSpin})`}>
        <polygon
          points={tri1Points}
          fill="none"
          stroke="#7dd3fc"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <polygon
          points={tri2Points}
          fill="none"
          stroke="#bae6fd"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <circle
          cx={0}
          cy={0}
          r={radius * 0.44}
          fill="none"
          stroke="#e0f2fe"
          strokeWidth={3}
        />
        <circle
          cx={0}
          cy={0}
          r={radius * 0.24}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray="6 6"
        />
      </g>

      {/* Bright charge core */}
      <circle
        cx={0}
        cy={0}
        r={radius * (0.1 + chargeIntensity * 0.06)}
        fill="#f0f9ff"
        opacity={0.75}
      />

      {/* Fracture cracks when damaged by Raka's first punch */}
      {damageStage >= 1 ? (
        <g stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" fill="none">
          <polyline points="0,0 -34,-42 -82,-58 -118,-90" />
          <polyline points="0,0 28,-54 74,-82 105,-118" />
          <polyline points="0,0 -48,26 -95,52 -130,44" />
          <polyline points="0,0 38,34 86,62 118,98" />
          <polyline points="-34,-42 -22,-84" strokeWidth={2.5} stroke="#bae6fd" />
          <polyline points="28,-54 68,-34" strokeWidth={2.5} stroke="#bae6fd" />
          <polyline points="-48,26 -36,78" strokeWidth={2.5} stroke="#bae6fd" />
        </g>
      ) : null}
    </g>
  );
};
