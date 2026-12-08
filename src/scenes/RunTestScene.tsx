import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  computeRunPose,
  FLOOR_Y,
  RUN_CYCLE_DISTANCE,
  RUN_CYCLE_FRAMES,
} from '../animations/fightChoreography';
import {StickmanRig} from '../components/StickmanRig';

export type RunTestProps = {
  readonly rakaColor: string;
  readonly backgroundColor: string;
  readonly zoom: number;
};

const TICK_SPACING = RUN_CYCLE_DISTANCE / 2; // 1 tick per half-cycle (1 step)

export const RunTestScene: React.FC<RunTestProps> = ({
  rakaColor,
  backgroundColor,
  zoom,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const cycleProgress = frame / RUN_CYCLE_FRAMES;
  const pose = computeRunPose(960, cycleProgress, 16);

  // Scroll ground markers backward at exact running speed (RUN_CYCLE_DISTANCE per RUN_CYCLE_FRAMES)
  // so planted foot locks onto the ground ticks with zero slip
  const distanceScrolled = cycleProgress * RUN_CYCLE_DISTANCE;
  const scrollOffset = distanceScrolled % TICK_SPACING;

  const focusX = 960;
  const focusY = 735;
  const camTranslateX = width / 2 - focusX * zoom;
  const camTranslateY = height / 2 - focusY * zoom;

  const tickCount = Math.ceil((width + TICK_SPACING * 4) / TICK_SPACING);

  return (
    <AbsoluteFill style={{backgroundColor, overflow: 'hidden'}}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{display: 'block'}}
      >
        <rect x={0} y={0} width={width} height={height} fill={backgroundColor} />

        <g
          transform={`translate(${camTranslateX}, ${camTranslateY}) scale(${zoom})`}
        >
          {/* Ground plane */}
          <rect
            x={-400}
            y={FLOOR_Y}
            width={width + 800}
            height={500}
            fill="#cbd5e1"
          />

          {/* Main ground line */}
          <line
            x1={-400}
            y1={FLOOR_Y}
            x2={width + 400}
            y2={FLOOR_Y}
            stroke="#1e293b"
            strokeWidth={4}
          />

          {/* Scrolling ground markers to verify zero foot slip */}
          {Array.from({length: tickCount}).map((_, i) => {
            const x = i * TICK_SPACING - scrollOffset - TICK_SPACING;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1={FLOOR_Y}
                  x2={x}
                  y2={FLOOR_Y + 26}
                  stroke="#334155"
                  strokeWidth={3}
                />
                <line
                  x1={x}
                  y1={FLOOR_Y}
                  x2={x - 90}
                  y2={FLOOR_Y + 140}
                  stroke="#64748b"
                  strokeWidth={1.5}
                  opacity={0.35}
                />
              </g>
            );
          })}

          {/* Ground contact shadow */}
          <ellipse
            cx={pose.hip.x}
            cy={FLOOR_Y + 4}
            rx={56}
            ry={10}
            fill="#0f172a"
            opacity={0.22}
          />

          {/* Raka using the shared StickmanRig */}
          <StickmanRig
            id="raka-run-test"
            pose={pose}
            appearance={{
              strokeColor: rakaColor,
              strokeWidth: 14,
              chestBadge: '0',
              badgeFill: '#050507',
              badgeBorderColor: '#f8fafc',
              badgeTextColor: '#ffffff',
            }}
          />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
