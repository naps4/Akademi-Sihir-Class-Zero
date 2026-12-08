import React from 'react';
import {degToRad, solveTwoBoneIK, type Vec2} from '../utils/ik';

export type StickmanPose = {
  readonly hip: Vec2;
  /** Torso lean angle in degrees (0 = upright, positive = lean right, negative = lean left) */
  readonly torsoAngle: number;
  /** Additional head tilt in degrees relative to torso */
  readonly headTilt?: number;
  readonly leftHandTarget: Vec2;
  readonly rightHandTarget: Vec2;
  readonly leftFootTarget: Vec2;
  readonly rightFootTarget: Vec2;
  readonly leftArmBend?: 1 | -1;
  readonly rightArmBend?: 1 | -1;
  readonly leftLegBend?: 1 | -1;
  readonly rightLegBend?: 1 | -1;
};

export type StickmanProportions = {
  readonly torsoLength?: number;
  readonly neckLength?: number;
  readonly headRadius?: number;
  readonly upperArm?: number;
  readonly forearm?: number;
  readonly thigh?: number;
  readonly shin?: number;
};

export type StickmanAppearance = {
  readonly strokeColor: string;
  readonly strokeWidth: number;
  readonly headFill?: string;
  readonly auraColor?: string;
  readonly auraIntensity?: number;
  readonly chestBadge?: string;
  readonly badgeFill?: string;
  readonly badgeTextColor?: string;
  readonly badgeBorderColor?: string;
  readonly fistHighlightColor?: string;
};

export type StickmanRigProps = {
  readonly id: string;
  readonly pose: StickmanPose;
  readonly appearance: StickmanAppearance;
  readonly proportions?: StickmanProportions;
  readonly opacity?: number;
  readonly motionBlurX?: number;
  readonly showBadge?: boolean;
};

const DEFAULT_PROPORTIONS: Required<StickmanProportions> = {
  torsoLength: 92,
  neckLength: 14,
  headRadius: 24,
  upperArm: 50,
  forearm: 48,
  thigh: 58,
  shin: 56,
};

export const StickmanRig: React.FC<StickmanRigProps> = ({
  id,
  pose,
  appearance,
  proportions,
  opacity = 1,
  motionBlurX = 0,
  showBadge = true,
}) => {
  const p = {...DEFAULT_PROPORTIONS, ...proportions};

  const torsoRad = degToRad(pose.torsoAngle);
  const headRad = degToRad(pose.torsoAngle + (pose.headTilt ?? 0));

  const shoulder: Vec2 = {
    x: pose.hip.x + Math.sin(torsoRad) * p.torsoLength,
    y: pose.hip.y - Math.cos(torsoRad) * p.torsoLength,
  };

  const neckTop: Vec2 = {
    x: shoulder.x + Math.sin(headRad) * p.neckLength,
    y: shoulder.y - Math.cos(headRad) * p.neckLength,
  };

  const headCenter: Vec2 = {
    x: neckTop.x + Math.sin(headRad) * p.headRadius,
    y: neckTop.y - Math.cos(headRad) * p.headRadius,
  };

  // Solve 2-bone IK for all 4 limbs
  const leftArm = solveTwoBoneIK(
    shoulder,
    pose.leftHandTarget,
    p.upperArm,
    p.forearm,
    pose.leftArmBend ?? -1,
  );
  const rightArm = solveTwoBoneIK(
    shoulder,
    pose.rightHandTarget,
    p.upperArm,
    p.forearm,
    pose.rightArmBend ?? -1,
  );
  const leftLeg = solveTwoBoneIK(
    pose.hip,
    pose.leftFootTarget,
    p.thigh,
    p.shin,
    pose.leftLegBend ?? 1,
  );
  const rightLeg = solveTwoBoneIK(
    pose.hip,
    pose.rightFootTarget,
    p.thigh,
    p.shin,
    pose.rightLegBend ?? 1,
  );

  // Chest badge position (~62% along torso from hip to shoulder)
  const chestPos: Vec2 = {
    x: pose.hip.x + Math.sin(torsoRad) * (p.torsoLength * 0.62),
    y: pose.hip.y - Math.cos(torsoRad) * (p.torsoLength * 0.62),
  };

  const hasAura = Boolean(appearance.auraColor);
  const hasBlur = motionBlurX > 0.2;
  const filterId = `stickman-fx-${id}`;

  const auraSpread = (appearance.auraIntensity ?? 1) * 9;

  return (
    <g opacity={opacity} filter={hasAura || hasBlur ? `url(#${filterId})` : undefined}>
      {(hasAura || hasBlur) && (
        <defs>
          <filter
            id={filterId}
            x="-60%"
            y="-60%"
            width="220%"
            height="220%"
            colorInterpolationFilters="sRGB"
          >
            {hasAura && appearance.auraColor ? (
              <>
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation={auraSpread}
                  floodColor={appearance.auraColor}
                  floodOpacity="0.95"
                />
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation={auraSpread * 2.1}
                  floodColor={appearance.auraColor}
                  floodOpacity="0.55"
                />
              </>
            ) : null}
            {hasBlur ? (
              <feGaussianBlur stdDeviation={`${motionBlurX.toFixed(2)} 0`} />
            ) : null}
          </filter>
        </defs>
      )}

      {/* Optional inner aura silhouette layer for bright energy look */}
      {hasAura && appearance.auraColor ? (
        <g
          stroke={appearance.auraColor}
          strokeWidth={appearance.strokeWidth + 8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.32 * (appearance.auraIntensity ?? 1)}
        >
          <polyline
            points={`${pose.hip.x},${pose.hip.y} ${leftLeg.joint.x},${leftLeg.joint.y} ${leftLeg.end.x},${leftLeg.end.y}`}
          />
          <polyline
            points={`${pose.hip.x},${pose.hip.y} ${rightLeg.joint.x},${rightLeg.joint.y} ${rightLeg.end.x},${rightLeg.end.y}`}
          />
          <polyline
            points={`${shoulder.x},${shoulder.y} ${leftArm.joint.x},${leftArm.joint.y} ${leftArm.end.x},${leftArm.end.y}`}
          />
          <polyline
            points={`${shoulder.x},${shoulder.y} ${rightArm.joint.x},${rightArm.joint.y} ${rightArm.end.x},${rightArm.end.y}`}
          />
          <line x1={pose.hip.x} y1={pose.hip.y} x2={neckTop.x} y2={neckTop.y} />
          <circle
            cx={headCenter.x}
            cy={headCenter.y}
            r={p.headRadius + 2}
            fill={appearance.auraColor}
            stroke="none"
          />
        </g>
      ) : null}

      {/* Back limbs (left arm & left leg) */}
      <g
        stroke={appearance.strokeColor}
        strokeWidth={appearance.strokeWidth * 0.94}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <polyline
          points={`${pose.hip.x},${pose.hip.y} ${leftLeg.joint.x},${leftLeg.joint.y} ${leftLeg.end.x},${leftLeg.end.y}`}
        />
        <polyline
          points={`${shoulder.x},${shoulder.y} ${leftArm.joint.x},${leftArm.joint.y} ${leftArm.end.x},${leftArm.end.y}`}
        />
      </g>

      {/* Torso, neck, and head */}
      <g
        stroke={appearance.strokeColor}
        strokeWidth={appearance.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <line x1={pose.hip.x} y1={pose.hip.y} x2={neckTop.x} y2={neckTop.y} />
        <circle
          cx={headCenter.x}
          cy={headCenter.y}
          r={p.headRadius}
          fill={appearance.headFill ?? appearance.strokeColor}
          stroke={hasAura && appearance.auraColor ? appearance.auraColor : appearance.strokeColor}
          strokeWidth={hasAura ? 3 : 2}
        />
      </g>

      {/* Front limbs (right leg & right arm) */}
      <g
        stroke={appearance.strokeColor}
        strokeWidth={appearance.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <polyline
          points={`${pose.hip.x},${pose.hip.y} ${rightLeg.joint.x},${rightLeg.joint.y} ${rightLeg.end.x},${rightLeg.end.y}`}
        />
        <polyline
          points={`${shoulder.x},${shoulder.y} ${rightArm.joint.x},${rightArm.joint.y} ${rightArm.end.x},${rightArm.end.y}`}
        />
      </g>

      {/* Solid fists */}
      <circle
        cx={leftArm.end.x}
        cy={leftArm.end.y}
        r={appearance.strokeWidth * 0.62}
        fill={appearance.fistHighlightColor ?? appearance.strokeColor}
      />
      <circle
        cx={rightArm.end.x}
        cy={rightArm.end.y}
        r={appearance.strokeWidth * 0.68}
        fill={appearance.fistHighlightColor ?? appearance.strokeColor}
      />

      {/* Chest badge (e.g., "0" for Raka) */}
      {showBadge && appearance.chestBadge ? (
        <g
          transform={`translate(${chestPos.x}, ${chestPos.y}) rotate(${pose.torsoAngle})`}
        >
          <circle
            cx={0}
            cy={0}
            r={15}
            fill={appearance.badgeFill ?? '#050507'}
            stroke={appearance.badgeBorderColor ?? '#f8fafc'}
            strokeWidth={2.5}
          />
          <text
            x={0}
            y={6}
            textAnchor="middle"
            fill={appearance.badgeTextColor ?? '#ffffff'}
            fontSize={19}
            fontWeight={900}
            fontFamily="Arial Black, Impact, sans-serif"
          >
            {appearance.chestBadge}
          </text>
        </g>
      ) : null}
    </g>
  );
};
