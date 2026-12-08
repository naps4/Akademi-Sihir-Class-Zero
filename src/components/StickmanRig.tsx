import React from 'react';
import {random} from 'remotion';
import {
  clamp,
  degToRad,
  enforceFootLock,
  lerp,
  lerpVec2,
  solveTwoBoneIK,
  type Vec2,
} from '../utils/ik';

export type StickmanCharacter = 'raka' | 'leon' | 'nadia';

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
  /**
   * Optional pose sampler by frame lag (e.g., 0, 1, 2, 4, 6 frames behind)
   * enabling automatic velocity squash/stretch and chained overlapping action.
   */
  readonly poseSampler?: (lagFrames: number) => StickmanPose;
  /** Optional character preset rendering Alan Becker athletic rig & physics SVG accessories */
  readonly character?: StickmanCharacter;
  /** Appearance styling (optional when `character` is provided) */
  readonly appearance?: Partial<StickmanAppearance>;
  readonly proportions?: StickmanProportions;
  readonly opacity?: number;
  readonly motionBlurX?: number;
  readonly showBadge?: boolean;
  /** Direction character faces (+1 = right, -1 = left) */
  readonly facing?: 1 | -1;
  /** Which hand holds Leon's wand when `character === 'leon'` */
  readonly wandHand?: 'left' | 'right';
  /** Explicit wand angle override in degrees */
  readonly wandAngleDeg?: number;
  /** Whether to render Leon's wand (defaults to true for `character === 'leon'`) */
  readonly showWand?: boolean;
  /** Animation frame driving physics flutter; freezes cleanly in hit-stop */
  readonly animFrame?: number;
  /** Horizontal velocity hint (if poseSampler is not passed) */
  readonly velocityX?: number;
  /** Kinetic speed factor (0..1) for Raka's white kinetic wind sparks */
  readonly kineticIntensity?: number;
  /** Optional marble floor Y coordinate to clamp & lock planted feet */
  readonly floorY?: number;
  /** Pin planted foot targets cleanly onto floorY (foot-locking) */
  readonly footLock?: {
    readonly left?: boolean;
    readonly right?: boolean;
    readonly leftPlantX?: number;
    readonly rightPlantX?: number;
  };
  /** Anticipation intensity (0..1) triggering automatic squash (scaleX 1.15, scaleY 0.82) */
  readonly anticipationAmount?: number;
  /** Optional manual vertical squash override */
  readonly squashY?: number;
  /** Disable automatic velocity stretch (e.g. during exact impact contact frame) */
  readonly disableVelocityStretch?: boolean;
};

const CHARACTER_PRESETS: Record<StickmanCharacter, StickmanAppearance> = {
  raka: {
    strokeColor: '#111111',
    strokeWidth: 11,
    headFill: '#111111',
    chestBadge: '0',
    badgeFill: '#111111',
    badgeBorderColor: '#eab308',
    badgeTextColor: '#fde047',
  },
  leon: {
    strokeColor: '#0f172a',
    strokeWidth: 10,
    headFill: '#0f172a',
    auraColor: '#00D4FF',
    auraIntensity: 1.15,
    chestBadge: '1',
    badgeFill: '#ca8a04',
    badgeBorderColor: '#fef08a',
    badgeTextColor: '#ffffff',
    fistHighlightColor: '#7dd3fc',
  },
  nadia: {
    strokeColor: '#1e293b',
    strokeWidth: 8.8,
    headFill: '#1e293b',
    auraColor: '#2dd4bf',
    auraIntensity: 0.45,
    chestBadge: '42',
    badgeFill: '#134e4a',
    badgeBorderColor: '#99f6e4',
    badgeTextColor: '#ccfbf1',
  },
};

const FALLBACK_APPEARANCE: StickmanAppearance = {
  strokeColor: '#050507',
  strokeWidth: 12,
};

const DEFAULT_PROPORTIONS: Required<StickmanProportions> = {
  torsoLength: 94,
  neckLength: 14,
  headRadius: 22,
  upperArm: 50,
  forearm: 48,
  thigh: 58,
  shin: 56,
};

/**
 * Builds a fluid Quadratic Bezier SVG path for a 2-bone limb (root -> joint -> end)
 * with momentum drag curvature and smooth rounded joint transition (no straight <line>).
 */
const buildBezierLimbPath = (
  root: Vec2,
  joint: Vec2,
  end: Vec2,
  drag: Vec2,
): string => {
  const preJoint = lerpVec2(root, joint, 0.84);
  const postJoint = lerpVec2(joint, end, 0.16);

  const upperMid: Vec2 = {
    x: (root.x + preJoint.x) * 0.5 + drag.x * 0.28,
    y: (root.y + preJoint.y) * 0.5 + drag.y * 0.28,
  };
  const lowerMid: Vec2 = {
    x: (postJoint.x + end.x) * 0.5 + drag.x * 0.48,
    y: (postJoint.y + end.y) * 0.5 + drag.y * 0.48,
  };

  return `M ${root.x.toFixed(2)} ${root.y.toFixed(2)} Q ${upperMid.x.toFixed(2)} ${upperMid.y.toFixed(2)} ${preJoint.x.toFixed(2)} ${preJoint.y.toFixed(2)} Q ${joint.x.toFixed(2)} ${joint.y.toFixed(2)} ${postJoint.x.toFixed(2)} ${postJoint.y.toFixed(2)} Q ${lowerMid.x.toFixed(2)} ${lowerMid.y.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
};

const renderCharacterHeadAccessory = (
  character: StickmanCharacter,
  headRadius: number,
  headCenter: Vec2,
  headAngleDeg: number,
  facing: 1 | -1,
) => {
  const s = headRadius / 22;

  return (
    <g
      transform={`translate(${headCenter.x}, ${headCenter.y}) rotate(${headAngleDeg}) scale(${facing * s}, ${s})`}
    >
      {character === 'raka' ? (
        <g>
          <path
            d="M -23 -4 C -27 -17 -18 -32 -3 -33 C 7 -34 21 -28 25 -15 C 28 -4 23 6 18 10 L 20 -3 L 12 -11 L 9 -2 L 1 -13 L -4 -2 L -10 -11 L -15 0 Z"
            fill="#111111"
          />
          <polygon points="-13,-28 -24,-39 -3,-31" fill="#111111" />
          <polygon points="4,-31 15,-40 17,-26" fill="#111111" />
          <polygon points="18,-20 31,-22 23,-10" fill="#111111" />
          <polygon points="6,-2 15,-4 12,0" fill="#f8fafc" opacity={0.9} />
        </g>
      ) : null}

      {character === 'leon' ? (
        <g>
          <polygon points="6,-2 15,-4 12,0" fill="#00D4FF" />
          <path
            d="M -24 -2 C -26 -17 -17 -32 2 -33 C 17 -34 26 -22 25 -9 C 24 -4 19 -8 15 -12 C 7 -17 -7 -15 -16 -5 C -19 -1 -21 5 -23 9 Z"
            fill="#e2e8f0"
            stroke="#00D4FF"
            strokeWidth={1.3}
            strokeLinejoin="round"
          />
          <path
            d="M -14 -23 C -3 -29 11 -27 18 -17"
            fill="none"
            stroke="#fef9c3"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <polygon points="-22,-9 -32,-17 -18,-20" fill="#cbd5e1" />
        </g>
      ) : null}

      {character === 'nadia' ? (
        <g>
          <circle cx={4} cy={-1} r={2.8} fill="#5eead4" />
          <circle cx={15} cy={-1} r={2.6} fill="#5eead4" />
          <path
            d="M -20 -13 C -33 -15 -38 -2 -33 12 C -29 19 -22 19 -20 12 Z"
            fill="#4a3123"
          />
          <path
            d="M -24 15 C -26 -10 -20 -31 0 -32 C 18 -33 26 -15 24 14 L 18 16 L 17 -5 L 9 -11 L 3 -4 L -4 -11 L -11 -4 L -17 14 Z"
            fill="#5c3d2e"
          />
          <circle
            cx={4}
            cy={-1}
            r={6.4}
            fill="rgba(153, 246, 228, 0.16)"
            stroke="#e2e8f0"
            strokeWidth={1.6}
          />
          <circle
            cx={15.5}
            cy={-1}
            r={5.8}
            fill="rgba(153, 246, 228, 0.16)"
            stroke="#e2e8f0"
            strokeWidth={1.6}
          />
          <path d="M -6 -2 Q -4 -1.5 -2.5 -1" stroke="#e2e8f0" strokeWidth={1.5} fill="none" />
          <path d="M 11.2 -1 Q 10.8 -1 10.4 -1" stroke="#e2e8f0" strokeWidth={1.5} fill="none" />
        </g>
      ) : null}
    </g>
  );
};

export const StickmanRig: React.FC<StickmanRigProps> = ({
  id,
  pose,
  poseSampler,
  character,
  appearance,
  proportions,
  opacity = 1,
  motionBlurX = 0,
  showBadge = true,
  facing = 1,
  wandHand = 'right',
  wandAngleDeg,
  showWand,
  animFrame = 0,
  velocityX = 0,
  kineticIntensity = 0,
  floorY,
  footLock,
  anticipationAmount = 0,
  squashY = 1,
  disableVelocityStretch = false,
}) => {
  const baseAppearance = character
    ? CHARACTER_PRESETS[character]
    : FALLBACK_APPEARANCE;
  const resolvedAppearance: StickmanAppearance = {
    ...baseAppearance,
    ...appearance,
  };

  const p = {...DEFAULT_PROPORTIONS, ...proportions};

  // Overlapping Action & Head Lead chain:
  // - Head anticipates 3 frames AHEAD (poseSampler(-3)) when turning/attacking
  // - Hip / Torso leads body at frame (lag 0)
  // - Shoulders follow at frame - 2
  // - Asymmetric guard arm lags 3.5 frames; elbows & knees lag 4 frames
  // - Power wrist follow-through, wand tip & gold scarf linger 6..9 frames
  const poseLead = poseSampler ? poseSampler(-3) : pose;
  const pose0 = poseSampler ? poseSampler(0) : pose;
  const pose1 = poseSampler ? poseSampler(1) : pose0;
  const pose2 = poseSampler ? poseSampler(2) : pose0;
  const pose3_5 = poseSampler ? poseSampler(3.5) : pose0;
  const pose4 = poseSampler ? poseSampler(4) : pose0;
  const pose6 = poseSampler ? poseSampler(6) : pose0;
  const pose9 = poseSampler ? poseSampler(9) : pose6;

  // Frame-to-frame velocity: vel = pos[frame] - pos[frame - 1]
  const rawVelX = poseSampler ? pose0.hip.x - pose1.hip.x : velocityX;
  const rawVelY = poseSampler ? pose0.hip.y - pose1.hip.y : 0;
  const speedMag = Math.hypot(rawVelX, rawVelY);

  // Continuous Breathing & Micro-Bounce (anti-statue): Math.sin(frame * 0.08)
  const breathWave = Math.sin(animFrame * 0.08);
  const breathWave2 = Math.sin(animFrame * 0.08 - 0.7);
  const kneeMicroBounce = disableVelocityStretch ? 0 : breathWave * 1.9;
  const chestBreathRise = disableVelocityStretch ? 0 : -breathWave2 * 1.8;

  const lockResult =
    floorY !== undefined
      ? enforceFootLock(
          {x: pose0.hip.x, y: pose0.hip.y + kneeMicroBounce},
          pose0.leftFootTarget,
          pose0.rightFootTarget,
          {
            floorY,
            leftLocked: footLock?.left,
            rightLocked: footLock?.right,
            leftPlantX: footLock?.leftPlantX,
            rightPlantX: footLock?.rightPlantX,
            maxLegReach: p.thigh + p.shin - 2,
          },
        )
      : {
          hip: {x: pose0.hip.x, y: pose0.hip.y + kneeMicroBounce},
          leftFoot: pose0.leftFootTarget,
          rightFoot: pose0.rightFootTarget,
        };

  const hipDeltaY = lockResult.hip.y - pose0.hip.y;

  // Asymmetric limbs:
  // - Front guard arm (left) lags 3.5 frames with subtle breathing sway
  // - Rear power arm (right) tracks strike & inherits 8-10 frame follow-through momentum (pose9)
  const followLagBlend = disableVelocityStretch
    ? 0
    : clamp(speedMag / 22, 0.08, 0.42);
  const leftHandLag = poseSampler
    ? lerpVec2(pose0.leftHandTarget, pose3_5.leftHandTarget, 0.55)
    : pose0.leftHandTarget;
  const rightHandFollow = poseSampler
    ? {
        x:
          pose0.rightHandTarget.x +
          (pose0.rightHandTarget.x - pose9.rightHandTarget.x) * 0.18,
        y:
          pose0.rightHandTarget.y +
          (pose0.rightHandTarget.y - pose9.rightHandTarget.y) * 0.14,
      }
    : pose0.rightHandTarget;
  const rightHandLag = lerpVec2(
    rightHandFollow,
    pose6.rightHandTarget,
    followLagBlend * 0.55,
  );

  // Swing feet also inherit subtle overlapping arc lag when airborne
  const leftFootFinal =
    footLock?.left || !poseSampler
      ? lockResult.leftFoot
      : lerpVec2(lockResult.leftFoot, pose4.leftFootTarget, 0.25);
  const rightFootFinal =
    footLock?.right || !poseSampler
      ? lockResult.rightFoot
      : lerpVec2(lockResult.rightFoot, pose4.rightFootTarget, 0.25);

  const resolvedPose: StickmanPose = {
    ...pose0,
    hip: lockResult.hip,
    leftFootTarget: leftFootFinal,
    rightFootTarget: rightFootFinal,
    leftHandTarget: {
      x: leftHandLag.x,
      y: leftHandLag.y + hipDeltaY + chestBreathRise * 0.85,
    },
    rightHandTarget: {
      x: rightHandLag.x,
      y: rightHandLag.y + hipDeltaY + chestBreathRise * 0.45,
    },
  };

  // Shoulder follows torso with 2-frame overlap; Head LEADS 2-3 frames ahead (poseLead)
  const torsoAngle = lerp(pose0.torsoAngle, pose2.torsoAngle, 0.35);
  const torsoRad = degToRad(torsoAngle);
  const headBaseAngle = pose0.torsoAngle + (pose0.headTilt ?? 0);
  const headLeadAngle = poseLead.torsoAngle + (poseLead.headTilt ?? 0);
  const headAngleDeg =
    lerp(headBaseAngle, headLeadAngle, 0.72) + breathWave * 1.1;
  const headRad = degToRad(headAngleDeg);

  const shoulder: Vec2 = {
    x: resolvedPose.hip.x + Math.sin(torsoRad) * p.torsoLength,
    y:
      resolvedPose.hip.y -
      Math.cos(torsoRad) * p.torsoLength +
      chestBreathRise,
  };

  // Expressive "C" and "S" Line of Action curves along the spine
  const bodyDrag: Vec2 = {
    x: clamp((pose4.hip.x - pose0.hip.x) * 0.45, -18, 18),
    y: clamp((pose4.hip.y - pose0.hip.y) * 0.35, -14, 14),
  };
  const spineNormX = Math.cos(torsoRad);
  const spineNormY = Math.sin(torsoRad);
  const cBow =
    facing * clamp(Math.abs(torsoAngle) * 0.34 + speedMag * 0.55, 5, 19);
  const sTorque = clamp((pose0.torsoAngle - pose2.torsoAngle) * 0.95, -15, 15);

  const spineCtrl1: Vec2 = {
    x:
      lerp(resolvedPose.hip.x, shoulder.x, 0.34) -
      spineNormX * (cBow * 0.7 + sTorque * 0.85) +
      bodyDrag.x * 0.45,
    y:
      lerp(resolvedPose.hip.y, shoulder.y, 0.34) -
      spineNormY * (cBow * 0.55 + sTorque * 0.65) +
      bodyDrag.y * 0.3,
  };
  const spineCtrl2: Vec2 = {
    x:
      lerp(resolvedPose.hip.x, shoulder.x, 0.72) -
      spineNormX * (cBow * 0.3 - sTorque * 1.05) +
      bodyDrag.x * 0.6,
    y:
      lerp(resolvedPose.hip.y, shoulder.y, 0.72) -
      spineNormY * (cBow * 0.25 - sTorque * 0.85) +
      bodyDrag.y * 0.45,
  };

  const neckTop: Vec2 = {
    x: shoulder.x + Math.sin(headRad) * p.neckLength,
    y: shoulder.y - Math.cos(headRad) * p.neckLength,
  };

  const headCenter: Vec2 = {
    x: neckTop.x + Math.sin(headRad) * p.headRadius,
    y: neckTop.y - Math.cos(headRad) * p.headRadius,
  };

  // Solve 2-bone IK for all 4 limbs (elbows & knees inherit frame - 4 drag)
  const leftArm = solveTwoBoneIK(
    shoulder,
    resolvedPose.leftHandTarget,
    p.upperArm,
    p.forearm,
    resolvedPose.leftArmBend ?? -1,
  );
  const rightArm = solveTwoBoneIK(
    shoulder,
    resolvedPose.rightHandTarget,
    p.upperArm,
    p.forearm,
    resolvedPose.rightArmBend ?? -1,
  );
  const leftLeg = solveTwoBoneIK(
    resolvedPose.hip,
    resolvedPose.leftFootTarget,
    p.thigh,
    p.shin,
    resolvedPose.leftLegBend ?? 1,
  );
  const rightLeg = solveTwoBoneIK(
    resolvedPose.hip,
    resolvedPose.rightFootTarget,
    p.thigh,
    p.shin,
    resolvedPose.rightLegBend ?? 1,
  );

  // Overlapping elbow & knee drag offsets from frame - 4
  const limbDrag: Vec2 = {
    x: clamp((pose4.hip.x - pose0.hip.x) * 0.35, -14, 14),
    y: clamp((pose4.hip.y - pose0.hip.y) * 0.35, -12, 12),
  };
  const handArmDrag: Vec2 = {
    x: clamp((pose6.rightHandTarget.x - pose0.rightHandTarget.x) * 0.25, -14, 14),
    y: clamp((pose6.rightHandTarget.y - pose0.rightHandTarget.y) * 0.25, -14, 14),
  };

  const leftLegPath = buildBezierLimbPath(
    resolvedPose.hip,
    leftLeg.joint,
    leftLeg.end,
    limbDrag,
  );
  const rightLegPath = buildBezierLimbPath(
    resolvedPose.hip,
    rightLeg.joint,
    rightLeg.end,
    limbDrag,
  );
  const leftArmPath = buildBezierLimbPath(
    shoulder,
    leftArm.joint,
    leftArm.end,
    handArmDrag,
  );
  const rightArmPath = buildBezierLimbPath(
    shoulder,
    rightArm.joint,
    rightArm.end,
    handArmDrag,
  );
  const spinePath = `M ${resolvedPose.hip.x.toFixed(2)} ${resolvedPose.hip.y.toFixed(2)} C ${spineCtrl1.x.toFixed(2)} ${spineCtrl1.y.toFixed(2)} ${spineCtrl2.x.toFixed(2)} ${spineCtrl2.y.toFixed(2)} ${neckTop.x.toFixed(2)} ${neckTop.y.toFixed(2)}`;

  // Chest badge position
  const chestPos: Vec2 = {
    x: resolvedPose.hip.x + Math.sin(torsoRad) * (p.torsoLength * 0.62),
    y: resolvedPose.hip.y - Math.cos(torsoRad) * (p.torsoLength * 0.62),
  };

  const hasAura = Boolean(resolvedAppearance.auraColor);
  const hasBlur = motionBlurX > 0.2;
  const filterId = `stickman-fx-${id}`;
  const auraSpread = (resolvedAppearance.auraIntensity ?? 1) * 8;

  // Leon's magic wand lags 6 frames on tip angle for natural wrist follow-through
  const shouldRenderWand = showWand ?? character === 'leon';
  const activeWandArm = wandHand === 'left' ? leftArm : rightArm;
  const wandDragDelta = (pose6.hip.x - pose0.hip.x) * 0.7;
  const computedWandAngle =
    (wandAngleDeg ??
      (Math.atan2(
        activeWandArm.end.y - activeWandArm.joint.y,
        activeWandArm.end.x - activeWandArm.joint.x,
      ) *
        180) /
        Math.PI) + clamp(wandDragDelta, -18, 18);

  // Overlapping action + 8-10 frame lingering follow-through for scarf & cape
  const delayedFrame = Math.max(0, animFrame - 6);
  const residualVelX = (pose0.hip.x - pose9.hip.x) * 0.14;
  const residualHandX = (pose0.rightHandTarget.x - pose9.rightHandTarget.x) * 0.25;
  const combinedVelX = Math.abs(rawVelX) > 0.5 ? rawVelX : residualVelX + residualHandX;
  const trailDir =
    Math.abs(combinedVelX) > 0.8 ? -Math.sign(combinedVelX) : -facing;
  const speedStretch = Math.min(2.0, 1 + Math.abs(combinedVelX) * 0.055);
  const wave1 =
    Math.sin(delayedFrame * 0.22) * (6 + Math.abs(combinedVelX) * 0.42);
  const wave2 =
    Math.cos(delayedFrame * 0.26 + 1.2) * (8 + Math.abs(combinedVelX) * 0.48);
  const scarfLagX = clamp(
    (pose6.hip.x - pose0.hip.x) * 0.45 + (pose9.hip.x - pose0.hip.x) * 0.35,
    -44,
    44,
  );
  const scarfLagY = clamp(
    (pose6.hip.y - pose0.hip.y) * 0.4 + (pose9.hip.y - pose0.hip.y) * 0.25,
    -28,
    28,
  );

  const scarfLen = 60 * speedStretch;
  const scarfP1: Vec2 = {
    x: shoulder.x + trailDir * (scarfLen * 0.45) + scarfLagX * 0.5,
    y:
      shoulder.y +
      8 +
      wave1 * 0.55 -
      Math.abs(combinedVelX) * 0.25 +
      scarfLagY * 0.5,
  };
  const scarfP2: Vec2 = {
    x: shoulder.x + trailDir * scarfLen + scarfLagX,
    y: shoulder.y + 18 + wave2 - Math.abs(combinedVelX) * 0.4 + scarfLagY,
  };

  const capeLen = 46 * speedStretch;
  const capeTip: Vec2 = {
    x: shoulder.x + trailDir * capeLen + scarfLagX * 0.75,
    y:
      shoulder.y +
      42 +
      wave1 * 0.65 -
      Math.abs(combinedVelX) * 0.35 +
      scarfLagY * 0.75,
  };

  const sparkStrength = Math.max(
    kineticIntensity,
    Math.min(1, speedMag / 14),
  );

  // Automatic Squash & Stretch:
  // 1) Anticipation squash (scaleX = 1.15, scaleY = 0.82) anchored at floor
  // 2) High-velocity dash stretch (1.25x along velocity vector, 0.85x perpendicular)
  const anticT = clamp(anticipationAmount, 0, 1);
  const squashAnchorY =
    floorY ?? Math.max(leftLeg.end.y, rightLeg.end.y);
  const effectiveSquashY =
    anticT > 0.01 ? lerp(1, 0.82, anticT) * squashY : squashY;
  const effectiveSquashX =
    anticT > 0.01
      ? lerp(1, 1.15, anticT) * (squashY !== 1 ? 1 / Math.max(0.75, squashY) : 1)
      : squashY !== 1
        ? 1 / Math.max(0.75, squashY)
        : 1;

  const dashStretchT = disableVelocityStretch
    ? 0
    : clamp((speedMag - 5) / 11, 0, 1);
  const dashMajorScale = lerp(1, 1.25, dashStretchT);
  const dashMinorScale = lerp(1, 0.85, dashStretchT);
  const motionDeg =
    speedMag > 0.5 ? (Math.atan2(rawVelY, rawVelX) * 180) / Math.PI : 0;
  const bodyCenter: Vec2 = {
    x: resolvedPose.hip.x,
    y: resolvedPose.hip.y - p.torsoLength * 0.4,
  };

  const parts: string[] = [];
  if (effectiveSquashX !== 1 || effectiveSquashY !== 1) {
    parts.push(
      `translate(${resolvedPose.hip.x.toFixed(2)}, ${squashAnchorY.toFixed(2)}) scale(${effectiveSquashX.toFixed(3)}, ${effectiveSquashY.toFixed(3)}) translate(${(-resolvedPose.hip.x).toFixed(2)}, ${(-squashAnchorY).toFixed(2)})`,
    );
  }
  if (dashStretchT > 0.02) {
    parts.push(
      `translate(${bodyCenter.x.toFixed(2)}, ${bodyCenter.y.toFixed(2)}) rotate(${motionDeg.toFixed(2)}) scale(${dashMajorScale.toFixed(3)}, ${dashMinorScale.toFixed(3)}) rotate(${(-motionDeg).toFixed(2)}) translate(${(-bodyCenter.x).toFixed(2)}, ${(-bodyCenter.y).toFixed(2)})`,
    );
  }
  const physicsTransform = parts.length > 0 ? parts.join(' ') : undefined;

  return (
    <g
      opacity={opacity}
      transform={physicsTransform}
      filter={hasAura || hasBlur ? `url(#${filterId})` : undefined}
    >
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
            {hasAura && resolvedAppearance.auraColor ? (
              <>
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation={auraSpread}
                  floodColor={resolvedAppearance.auraColor}
                  floodOpacity="0.95"
                />
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation={auraSpread * 2}
                  floodColor={resolvedAppearance.auraColor}
                  floodOpacity="0.5"
                />
              </>
            ) : null}
            {hasBlur ? (
              <feGaussianBlur stdDeviation={`${motionBlurX.toFixed(2)} 0`} />
            ) : null}
          </filter>
        </defs>
      )}

      {/* Optional aura silhouette layer (Quadratic Bezier curves) */}
      {hasAura && resolvedAppearance.auraColor ? (
        <g
          stroke={resolvedAppearance.auraColor}
          strokeWidth={resolvedAppearance.strokeWidth + 6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.3 * (resolvedAppearance.auraIntensity ?? 1)}
        >
          <path d={leftLegPath} />
          <path d={rightLegPath} />
          <path d={leftArmPath} />
          <path d={rightArmPath} />
          <path d={spinePath} />
          <circle
            cx={headCenter.x}
            cy={headCenter.y}
            r={p.headRadius + 2}
            fill={resolvedAppearance.auraColor}
            stroke="none"
          />
        </g>
      ) : null}

      {/* Raka's dynamic flowing gold scarf (overlapping lag: frame - 6) */}
      {character === 'raka' ? (
        <g>
          <path
            d={`M ${shoulder.x} ${shoulder.y + 3} Q ${scarfP1.x} ${scarfP1.y} ${scarfP2.x} ${scarfP2.y}`}
            fill="none"
            stroke="#eab308"
            strokeWidth={7.5}
            strokeLinecap="round"
          />
          <path
            d={`M ${shoulder.x} ${shoulder.y + 3} Q ${scarfP1.x} ${scarfP1.y - 2} ${scarfP2.x} ${scarfP2.y - 3}`}
            fill="none"
            stroke="#fde047"
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.85}
          />
          <ellipse
            cx={shoulder.x}
            cy={shoulder.y + 2}
            rx={11}
            ry={5}
            fill="#eab308"
            stroke="#ca8a04"
            strokeWidth={1.5}
            transform={`rotate(${torsoAngle} ${shoulder.x} ${shoulder.y + 2})`}
          />
        </g>
      ) : null}

      {/* Leon's flowing short shoulder cape (overlapping lag: frame - 6) */}
      {character === 'leon' ? (
        <g>
          <path
            d={`M ${shoulder.x} ${shoulder.y - 2} Q ${shoulder.x + trailDir * capeLen * 0.55 + scarfLagX * 0.4} ${shoulder.y + 16 + wave2 * 0.4} ${capeTip.x} ${capeTip.y} Q ${shoulder.x + trailDir * 16} ${shoulder.y + 34} ${shoulder.x + trailDir * 14} ${shoulder.y + 38} Z`}
            fill="#111827"
            stroke="#eab308"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </g>
      ) : null}

      {/* Back limbs (Bezier curves) */}
      <g
        stroke={resolvedAppearance.strokeColor}
        strokeWidth={resolvedAppearance.strokeWidth * 0.92}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d={leftLegPath} />
        <path d={leftArmPath} />
      </g>

      {/* Curved spine, neck, and head */}
      <g
        stroke={resolvedAppearance.strokeColor}
        strokeWidth={resolvedAppearance.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d={spinePath} />
        <circle
          cx={headCenter.x}
          cy={headCenter.y}
          r={p.headRadius}
          fill={resolvedAppearance.headFill ?? resolvedAppearance.strokeColor}
          stroke={
            hasAura && resolvedAppearance.auraColor
              ? resolvedAppearance.auraColor
              : resolvedAppearance.strokeColor
          }
          strokeWidth={hasAura ? 2.8 : 2}
        />
      </g>

      {/* Head accessories (hair, glasses, eye glint — frame - 2 lag) */}
      {character
        ? renderCharacterHeadAccessory(
            character,
            p.headRadius,
            headCenter,
            headAngleDeg,
            facing,
          )
        : null}

      {/* Front limbs (Bezier curves) */}
      <g
        stroke={resolvedAppearance.strokeColor}
        strokeWidth={resolvedAppearance.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d={rightLegPath} />
        <path d={rightArmPath} />
      </g>

      {/* Leon's crackling electric blue lightning arcs */}
      {character === 'leon' && (resolvedAppearance.auraIntensity ?? 1) > 0.2 ? (
        <g
          fill="none"
          stroke="#00D4FF"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        >
          {Array.from({length: 3}).map((_, i) => {
            const bucket = Math.floor(animFrame / 3);
            const yOff =
              -25 +
              i * 32 +
              (random(`leon-arc-y-${id}-${i}-${bucket}`) - 0.5) * 14;
            const x1 =
              resolvedPose.hip.x +
              (random(`leon-arc-x1-${id}-${i}-${bucket}`) - 0.5) * 32;
            const x2 =
              x1 + (random(`leon-arc-x2-${id}-${i}-${bucket}`) - 0.5) * 28;
            const x3 =
              x2 + (random(`leon-arc-x3-${id}-${i}-${bucket}`) - 0.5) * 24;
            return (
              <path
                key={i}
                d={`M ${x1} ${shoulder.y + yOff} Q ${x2} ${shoulder.y + yOff - 12} ${x3} ${shoulder.y + yOff - 20}`}
              />
            );
          })}
        </g>
      ) : null}

      {/* Raka's white kinetic wind sparks (NO magic aura) */}
      {character === 'raka' && sparkStrength > 0.15 ? (
        <g
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.4}
          strokeLinecap="round"
          opacity={sparkStrength * 0.85}
        >
          {Array.from({length: 4}).map((_, i) => {
            const bucket = Math.floor(animFrame / 2);
            const wy =
              resolvedPose.hip.y -
              80 +
              i * 36 +
              (random(`raka-wy-${id}-${i}-${bucket}`) - 0.5) * 16;
            const wx1 =
              resolvedPose.hip.x +
              trailDir * (14 + random(`raka-wx-${id}-${i}-${bucket}`) * 26);
            const wx2 = wx1 + trailDir * (26 + sparkStrength * 34);
            return (
              <path
                key={i}
                d={`M ${wx1} ${wy} Q ${(wx1 + wx2) * 0.5} ${wy - 6} ${wx2} ${wy - 4}`}
              />
            );
          })}
        </g>
      ) : null}

      {/* Leon's magic crystal wand anchored to wrist (overlapping tip lag) */}
      {shouldRenderWand ? (
        <g
          transform={`translate(${activeWandArm.end.x}, ${activeWandArm.end.y}) rotate(${computedWandAngle})`}
        >
          <path
            d="M -14 0 Q 21 -2 56 0"
            stroke="#475569"
            strokeWidth={5.2}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M -12 0 Q 20 -2 52 0"
            stroke="#cbd5e1"
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx={48}
            cy={0}
            rx={4}
            ry={11}
            fill="none"
            stroke="#00D4FF"
            strokeWidth={2}
          />
          <polygon
            points="54,-7 78,0 54,7 48,0"
            fill="#bae6fd"
            stroke="#00D4FF"
            strokeWidth={1.8}
          />
          <circle cx={65} cy={0} r={6} fill="#ffffff" opacity={0.9} />
        </g>
      ) : null}

      {/* Rounded solid fists */}
      <circle
        cx={leftArm.end.x}
        cy={leftArm.end.y}
        r={resolvedAppearance.strokeWidth * 0.58}
        fill={
          resolvedAppearance.fistHighlightColor ??
          resolvedAppearance.strokeColor
        }
      />
      <circle
        cx={rightArm.end.x}
        cy={rightArm.end.y}
        r={resolvedAppearance.strokeWidth * 0.64}
        fill={
          resolvedAppearance.fistHighlightColor ??
          resolvedAppearance.strokeColor
        }
      />

      {/* Chest badge */}
      {showBadge && resolvedAppearance.chestBadge ? (
        <g
          transform={`translate(${chestPos.x}, ${chestPos.y}) rotate(${torsoAngle})`}
        >
          <circle
            cx={0}
            cy={0}
            r={12}
            fill={resolvedAppearance.badgeFill ?? '#111111'}
            stroke={resolvedAppearance.badgeBorderColor ?? '#eab308'}
            strokeWidth={2}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fill={resolvedAppearance.badgeTextColor ?? '#fde047'}
            fontSize={resolvedAppearance.chestBadge.length > 1 ? 10 : 14}
            fontWeight={900}
            fontFamily="Arial Black, Impact, sans-serif"
          >
            {resolvedAppearance.chestBadge}
          </text>
        </g>
      ) : null}
    </g>
  );
};
