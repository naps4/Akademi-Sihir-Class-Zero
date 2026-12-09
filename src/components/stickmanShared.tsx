import React from 'react';
import {
  clamp,
  degToRad,
  enforceFootLock,
  lerp,
  lerpVec2,
  solveTwoBoneIK,
  type TwoBoneIKResult,
  type Vec2,
} from '../utils/ik';

export type StickmanCharacter = 'raka' | 'leon' | 'nadia';

export type StickmanExpression =
  | 'calm'
  | 'smirk'
  | 'angry'
  | 'glare'
  | 'shock'
  | 'panic';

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
  readonly poseSampler?: (lagFrames: number) => StickmanPose;
  readonly character?: StickmanCharacter;
  readonly headExpression?: StickmanExpression;
  readonly appearance?: Partial<StickmanAppearance>;
  readonly proportions?: StickmanProportions;
  readonly opacity?: number;
  readonly motionBlurX?: number;
  readonly showBadge?: boolean;
  /** Direction character faces (+1 = right, -1 = left) */
  readonly facing?: 1 | -1;
  readonly wandHand?: 'left' | 'right';
  readonly wandAngleDeg?: number;
  readonly showWand?: boolean;
  readonly animFrame?: number;
  readonly velocityX?: number;
  readonly kineticIntensity?: number;
  readonly floorY?: number;
  readonly footLock?: {
    readonly left?: boolean;
    readonly right?: boolean;
    readonly leftPlantX?: number;
    readonly rightPlantX?: number;
  };
  readonly anticipationAmount?: number;
  readonly squashY?: number;
  readonly disableVelocityStretch?: boolean;
};

export const CHARACTER_PRESETS: Record<StickmanCharacter, StickmanAppearance> = {
  raka: {
    strokeColor: '#09090b',
    strokeWidth: 13,
    headFill: '#09090b',
    chestBadge: '0',
    badgeFill: '#ca8a04',
    badgeBorderColor: '#fef08a',
    badgeTextColor: '#451a03',
  },
  leon: {
    strokeColor: '#09090b',
    strokeWidth: 12,
    headFill: '#09090b',
    auraColor: '#00D4FF',
    auraIntensity: 1.05,
    chestBadge: '1',
    badgeFill: '#ca8a04',
    badgeBorderColor: '#fef08a',
    badgeTextColor: '#451a03',
    fistHighlightColor: '#09090b',
  },
  nadia: {
    strokeColor: '#0A0A0A',
    strokeWidth: 11,
    headFill: '#0A0A0A',
    chestBadge: '42',
    badgeFill: '#ca8a04',
    badgeBorderColor: '#fef08a',
    badgeTextColor: '#451a03',
  },
};

export const FALLBACK_APPEARANCE: StickmanAppearance = {
  strokeColor: '#050507',
  strokeWidth: 12,
};

export const DEFAULT_PROPORTIONS: Required<StickmanProportions> = {
  torsoLength: 92,
  neckLength: 11,
  headRadius: 23,
  upperArm: 50,
  forearm: 48,
  thigh: 58,
  shin: 56,
};

export type CharacterBodyProfile = {
  readonly shoulderHalfW: number;
  readonly chestHalfW: number;
  readonly waistHalfW: number;
  readonly hipHalfW: number;
  readonly armShoulderW: number;
  readonly armUpperW: number;
  readonly armElbowW: number;
  readonly armForearmW: number;
  readonly armWristW: number;
  readonly legThighW: number;
  readonly legMidThighW: number;
  readonly legKneeW: number;
  readonly legCalfW: number;
  readonly legAnkleW: number;
};

export const CHARACTER_BODY_PROFILES: Record<StickmanCharacter | 'default', CharacterBodyProfile> = {
  raka: {
    shoulderHalfW: 23.5,
    chestHalfW: 20.0,
    waistHalfW: 13.0,
    hipHalfW: 14.8,
    armShoulderW: 17.5,
    armUpperW: 16.0,
    armElbowW: 13.2,
    armForearmW: 13.0,
    armWristW: 9.8,
    legThighW: 19.5,
    legMidThighW: 18.0,
    legKneeW: 13.8,
    legCalfW: 13.5,
    legAnkleW: 9.8,
  },
  leon: {
    shoulderHalfW: 22.5,
    chestHalfW: 19.0,
    waistHalfW: 12.2,
    hipHalfW: 14.2,
    armShoulderW: 17.0,
    armUpperW: 15.5,
    armElbowW: 12.8,
    armForearmW: 12.6,
    armWristW: 9.5,
    legThighW: 19.0,
    legMidThighW: 17.5,
    legKneeW: 13.2,
    legCalfW: 13.0,
    legAnkleW: 9.5,
  },
  nadia: {
    shoulderHalfW: 18.5,
    chestHalfW: 15.8,
    waistHalfW: 10.8,
    hipHalfW: 13.5,
    armShoulderW: 14.5,
    armUpperW: 13.2,
    armElbowW: 11.2,
    armForearmW: 11.0,
    armWristW: 8.6,
    legThighW: 16.5,
    legMidThighW: 15.0,
    legKneeW: 11.8,
    legCalfW: 11.6,
    legAnkleW: 8.6,
  },
  default: {
    shoulderHalfW: 21.5,
    chestHalfW: 18.0,
    waistHalfW: 12.2,
    hipHalfW: 14.0,
    armShoulderW: 16.5,
    armUpperW: 15.0,
    armElbowW: 12.5,
    armForearmW: 12.2,
    armWristW: 9.2,
    legThighW: 18.5,
    legMidThighW: 17.0,
    legKneeW: 13.0,
    legCalfW: 12.8,
    legAnkleW: 9.2,
  },
};

export type SolvedStickmanJoints = {
  readonly hip: Vec2;
  readonly shoulder: Vec2;
  readonly shoulderLeft: Vec2;
  readonly shoulderRight: Vec2;
  readonly hipLeft: Vec2;
  readonly hipRight: Vec2;
  readonly neckTop: Vec2;
  readonly headCenter: Vec2;
  readonly chestPos: Vec2;
  readonly leftArm: TwoBoneIKResult;
  readonly rightArm: TwoBoneIKResult;
  readonly leftLeg: TwoBoneIKResult;
  readonly rightLeg: TwoBoneIKResult;
  readonly wandTip: Vec2;
  readonly wandAngleDeg: number;
};

export const WAND_CRYSTAL_LEN = 64;

const toCanonical = (pt: Vec2, originX: number, facing: 1 | -1): Vec2 => ({
  x: (pt.x - originX) * facing,
  y: pt.y,
});

const toWorld = (pt: Vec2, originX: number, facing: 1 | -1): Vec2 => ({
  x: originX + pt.x * facing,
  y: pt.y,
});

const ikToWorld = (
  ik: TwoBoneIKResult,
  originX: number,
  facing: 1 | -1,
): TwoBoneIKResult => ({
  joint: toWorld(ik.joint, originX, facing),
  end: toWorld(ik.end, originX, facing),
});

/**
 * Exact jacket/pelvis socket anchors in canonical right-facing (+X forward) coordinates
 * so arms connect directly to left/right suit shoulders and legs attach cleanly at jacket hem.
 */
const computeCanonicalSockets = (
  hipY: number,
  shoulderCanon: Vec2,
  canonTorsoAngleDeg: number,
  profile: CharacterBodyProfile,
) => {
  const rad = degToRad(canonTorsoAngleDeg);
  const rx = Math.cos(rad);
  const ry = Math.sin(rad);
  const armInset = Math.max(8, profile.shoulderHalfW * 0.56);
  const hipInset = Math.max(5, profile.hipHalfW * 0.44);

  return {
    shoulderLeft: {
      x: shoulderCanon.x + rx * armInset,
      y: shoulderCanon.y + ry * armInset + 4,
    },
    shoulderRight: {
      x: shoulderCanon.x - rx * (armInset * 0.85),
      y: shoulderCanon.y - ry * (armInset * 0.85) + 4,
    },
    hipLeft: {
      x: rx * hipInset,
      y: hipY + ry * hipInset,
    },
    hipRight: {
      x: -rx * hipInset,
      y: hipY - ry * hipInset,
    },
  };
};

/**
 * Computes exact world-space StickmanRig joint coordinates in canonical right-facing (+X)
 * space and projects cleanly via scale(facing, 1), keeping all sockets and IK locks unified.
 */
export const computeStickmanJoints = ({
  pose,
  proportions,
  character,
  facing = 1,
  floorY,
  footLock,
  animFrame = 0,
  disableBreathing = false,
  wandHand = 'right',
  wandAngleDeg,
}: {
  readonly pose: StickmanPose;
  readonly proportions?: StickmanProportions;
  readonly character?: StickmanCharacter;
  readonly facing?: 1 | -1;
  readonly floorY?: number;
  readonly footLock?: StickmanRigProps['footLock'];
  readonly animFrame?: number;
  readonly disableBreathing?: boolean;
  readonly wandHand?: 'left' | 'right';
  readonly wandAngleDeg?: number;
}): SolvedStickmanJoints => {
  const p = {...DEFAULT_PROPORTIONS, ...proportions};
  const profile = CHARACTER_BODY_PROFILES[character ?? 'default'];

  const breathWave = Math.sin(animFrame * 0.08);
  const breathWave2 = Math.sin(animFrame * 0.08 - 0.7);
  const kneeMicroBounce = disableBreathing ? 0 : breathWave * 1.9;
  const chestBreathRise = disableBreathing ? 0 : -breathWave2 * 1.8;

  const lockResult =
    floorY !== undefined
      ? enforceFootLock(
          {x: pose.hip.x, y: pose.hip.y + kneeMicroBounce},
          pose.leftFootTarget,
          pose.rightFootTarget,
          {
            floorY,
            leftLocked: footLock?.left,
            rightLocked: footLock?.right,
            leftPlantX: footLock?.leftPlantX,
            rightPlantX: footLock?.rightPlantX,
            maxLegReach: (p.thigh + p.shin) * 0.98,
          },
        )
      : {
          hip: {x: pose.hip.x, y: pose.hip.y + kneeMicroBounce},
          leftFoot: pose.leftFootTarget,
          rightFoot: pose.rightFootTarget,
        };

  const originX = lockResult.hip.x;
  const hipDeltaY = lockResult.hip.y - pose.hip.y;
  const canonTorsoAngle = pose.torsoAngle * facing;
  const canonHeadAngle = (pose.torsoAngle + (pose.headTilt ?? 0)) * facing;
  const torsoRad = degToRad(canonTorsoAngle);
  const headRad = degToRad(canonHeadAngle);

  const shoulderCanon: Vec2 = {
    x: Math.sin(torsoRad) * p.torsoLength,
    y: lockResult.hip.y - Math.cos(torsoRad) * p.torsoLength + chestBreathRise,
  };
  const neckTopCanon: Vec2 = {
    x: shoulderCanon.x + Math.sin(headRad) * p.neckLength,
    y: shoulderCanon.y - Math.cos(headRad) * p.neckLength,
  };
  const headCenterCanon: Vec2 = {
    x: neckTopCanon.x + Math.sin(headRad) * p.headRadius,
    y: neckTopCanon.y - Math.cos(headRad) * p.headRadius,
  };
  const chestPosCanon: Vec2 = {
    x: Math.sin(torsoRad) * (p.torsoLength * 0.62),
    y: lockResult.hip.y - Math.cos(torsoRad) * (p.torsoLength * 0.62),
  };

  const {shoulderLeft, shoulderRight, hipLeft, hipRight} = computeCanonicalSockets(
    lockResult.hip.y,
    shoulderCanon,
    canonTorsoAngle,
    profile,
  );

  const leftArmCanon = solveTwoBoneIK(
    shoulderLeft,
    toCanonical(
      {x: pose.leftHandTarget.x, y: pose.leftHandTarget.y + hipDeltaY + chestBreathRise * 0.85},
      originX,
      facing,
    ),
    p.upperArm,
    p.forearm,
    1,
    {limbType: 'arm', facing: 1},
  );
  const rightArmCanon = solveTwoBoneIK(
    shoulderRight,
    toCanonical(
      {x: pose.rightHandTarget.x, y: pose.rightHandTarget.y + hipDeltaY + chestBreathRise * 0.45},
      originX,
      facing,
    ),
    p.upperArm,
    p.forearm,
    1,
    {limbType: 'arm', facing: 1},
  );
  const leftLegCanon = solveTwoBoneIK(
    hipLeft,
    toCanonical(lockResult.leftFoot, originX, facing),
    p.thigh,
    p.shin,
    -1,
    {limbType: 'leg', facing: 1},
  );
  const rightLegCanon = solveTwoBoneIK(
    hipRight,
    toCanonical(lockResult.rightFoot, originX, facing),
    p.thigh,
    p.shin,
    -1,
    {limbType: 'leg', facing: 1},
  );

  const activeWandArmCanon = wandHand === 'left' ? leftArmCanon : rightArmCanon;
  const canonWandAngle =
    wandAngleDeg !== undefined
      ? facing === 1
        ? wandAngleDeg
        : 180 - wandAngleDeg
      : (Math.atan2(
          activeWandArmCanon.end.y - activeWandArmCanon.joint.y,
          activeWandArmCanon.end.x - activeWandArmCanon.joint.x,
        ) *
          180) /
        Math.PI;
  const wandRad = degToRad(canonWandAngle);
  const wandTipCanon: Vec2 = {
    x: activeWandArmCanon.end.x + Math.cos(wandRad) * WAND_CRYSTAL_LEN,
    y: activeWandArmCanon.end.y + Math.sin(wandRad) * WAND_CRYSTAL_LEN,
  };

  return {
    hip: lockResult.hip,
    shoulder: toWorld(shoulderCanon, originX, facing),
    shoulderLeft: toWorld(shoulderLeft, originX, facing),
    shoulderRight: toWorld(shoulderRight, originX, facing),
    hipLeft: toWorld(hipLeft, originX, facing),
    hipRight: toWorld(hipRight, originX, facing),
    neckTop: toWorld(neckTopCanon, originX, facing),
    headCenter: toWorld(headCenterCanon, originX, facing),
    chestPos: toWorld(chestPosCanon, originX, facing),
    leftArm: ikToWorld(leftArmCanon, originX, facing),
    rightArm: ikToWorld(rightArmCanon, originX, facing),
    leftLeg: ikToWorld(leftLegCanon, originX, facing),
    rightLeg: ikToWorld(rightLegCanon, originX, facing),
    wandTip: toWorld(wandTipCanon, originX, facing),
    wandAngleDeg: facing === 1 ? canonWandAngle : 180 - canonWandAngle,
  };
};

const evalQuadBezier = (p0: Vec2, ctrl: Vec2, p2: Vec2, t: number): Vec2 => {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * ctrl.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * ctrl.y + t * t * p2.y,
  };
};

const evalQuadBezierTangent = (p0: Vec2, ctrl: Vec2, p2: Vec2, t: number): Vec2 => {
  const dx = 2 * (1 - t) * (ctrl.x - p0.x) + 2 * t * (p2.x - ctrl.x);
  const dy = 2 * (1 - t) * (ctrl.y - p0.y) + 2 * t * (p2.y - ctrl.y);
  const len = Math.hypot(dx, dy);
  if (len > 0.001) {
    return {x: dx / len, y: dy / len};
  }
  const fdx = p2.x - p0.x;
  const fdy = p2.y - p0.y;
  const flen = Math.max(0.001, Math.hypot(fdx, fdy));
  return {x: fdx / flen, y: fdy / flen};
};

const evalCubicBezier = (p0: Vec2, c1: Vec2, c2: Vec2, p3: Vec2, t: number): Vec2 => {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p3.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p3.y,
  };
};

const evalCubicBezierTangent = (p0: Vec2, c1: Vec2, c2: Vec2, p3: Vec2, t: number): Vec2 => {
  const mt = 1 - t;
  const dx =
    3 * mt * mt * (c1.x - p0.x) +
    6 * mt * t * (c2.x - c1.x) +
    3 * t * t * (p3.x - c2.x);
  const dy =
    3 * mt * mt * (c1.y - p0.y) +
    6 * mt * t * (c2.y - c1.y) +
    3 * t * t * (p3.y - c2.y);
  const len = Math.hypot(dx, dy);
  if (len > 0.001) {
    return {x: dx / len, y: dy / len};
  }
  const fdx = p3.x - p0.x;
  const fdy = p3.y - p0.y;
  const flen = Math.max(0.001, Math.hypot(fdx, fdy));
  return {x: fdx / flen, y: fdy / flen};
};

const buildTaperedSegmentPath = (
  p0: Vec2,
  ctrl: Vec2,
  p2: Vec2,
  wStart: number,
  wMid: number,
  wEnd: number,
  tFrom = 0,
  tTo = 1,
): string => {
  const steps = 6;
  const leftPts: Vec2[] = [];
  const rightPts: Vec2[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = lerp(tFrom, tTo, u);
    const pt = evalQuadBezier(p0, ctrl, p2, t);
    const tan = evalQuadBezierTangent(p0, ctrl, p2, t);
    const nx = -tan.y;
    const ny = tan.x;
    const halfW =
      (u < 0.5
        ? lerp(wStart, wMid, u * 2)
        : lerp(wMid, wEnd, (u - 0.5) * 2)) * 0.5;
    leftPts.push({x: pt.x + nx * halfW, y: pt.y + ny * halfW});
    rightPts.push({x: pt.x - nx * halfW, y: pt.y - ny * halfW});
  }

  const rStart = Math.max(1, lerp(wStart, wMid, tFrom * 2) * 0.5);
  const rEnd = Math.max(1, lerp(wMid, wEnd, Math.max(0, (tTo - 0.5) * 2)) * 0.5);

  const startLeft = leftPts[0];
  const endRight = rightPts[rightPts.length - 1];
  const segments: string[] = [`M ${startLeft.x.toFixed(2)} ${startLeft.y.toFixed(2)}`];

  for (let i = 1; i < leftPts.length; i++) {
    segments.push(`L ${leftPts[i].x.toFixed(2)} ${leftPts[i].y.toFixed(2)}`);
  }
  segments.push(
    `A ${rEnd.toFixed(2)} ${rEnd.toFixed(2)} 0 0 0 ${endRight.x.toFixed(2)} ${endRight.y.toFixed(2)}`,
  );
  for (let i = rightPts.length - 2; i >= 0; i--) {
    segments.push(`L ${rightPts[i].x.toFixed(2)} ${rightPts[i].y.toFixed(2)}`);
  }
  segments.push(
    `A ${rStart.toFixed(2)} ${rStart.toFixed(2)} 0 0 0 ${startLeft.x.toFixed(2)} ${startLeft.y.toFixed(2)} Z`,
  );
  return segments.join(' ');
};

const getLimbCurveControls = (root: Vec2, joint: Vec2, end: Vec2, drag: Vec2) => ({
  upperCtrl: {
    x: (root.x + joint.x) * 0.5 + drag.x * 0.25,
    y: (root.y + joint.y) * 0.5 + drag.y * 0.25,
  },
  lowerCtrl: {
    x: (joint.x + end.x) * 0.5 + drag.x * 0.42,
    y: (joint.y + end.y) * 0.5 + drag.y * 0.42,
  },
});

export type TorsoStation = {
  readonly center: Vec2;
  readonly rightNorm: Vec2;
  readonly left: Vec2;
  readonly right: Vec2;
  readonly halfW: number;
};

const sampleCanonicalTorso = (
  hipY: number,
  c1: Vec2,
  c2: Vec2,
  shoulder: Vec2,
  profile: CharacterBodyProfile,
): {
  readonly outerPath: string;
  readonly stations: readonly TorsoStation[];
} => {
  const hipPt: Vec2 = {x: 0, y: hipY};
  const specs: Array<{t: number; halfW: number; extendTan?: number}> = [
    {t: 0.0, halfW: profile.hipHalfW * 1.04, extendTan: -7},
    {t: 0.14, halfW: profile.hipHalfW * 0.96},
    {t: 0.36, halfW: profile.waistHalfW},
    {t: 0.65, halfW: profile.chestHalfW},
    {t: 0.92, halfW: profile.shoulderHalfW},
    {t: 1.0, halfW: profile.shoulderHalfW * 0.44, extendTan: 4},
  ];

  const stations: TorsoStation[] = specs.map(({t, halfW, extendTan}) => {
    const pt = evalCubicBezier(hipPt, c1, c2, shoulder, t);
    const tan = evalCubicBezierTangent(hipPt, c1, c2, shoulder, t);
    const rx = -tan.y;
    const ry = tan.x;
    const center = extendTan
      ? {x: pt.x + tan.x * extendTan, y: pt.y + tan.y * extendTan}
      : pt;
    return {
      center,
      rightNorm: {x: rx, y: ry},
      halfW,
      left: {x: center.x - rx * halfW, y: center.y - ry * halfW},
      right: {x: center.x + rx * halfW, y: center.y + ry * halfW},
    };
  });

  const leftPts = stations.map((s) => s.left);
  const rightPts = [...stations].reverse().map((s) => s.right);
  const collarTop = stations[stations.length - 1];
  const hemCenter = stations[0].center;
  const shoulderCenter = stations[stations.length - 2].center;

  const dParts: string[] = [
    `M ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`,
    `L ${leftPts[1].x.toFixed(2)} ${leftPts[1].y.toFixed(2)}`,
    `Q ${leftPts[2].x.toFixed(2)} ${leftPts[2].y.toFixed(2)} ${leftPts[3].x.toFixed(2)} ${leftPts[3].y.toFixed(2)}`,
    `Q ${(leftPts[4].x - stations[4].rightNorm.x * 2).toFixed(2)} ${leftPts[4].y.toFixed(2)} ${leftPts[5].x.toFixed(2)} ${leftPts[5].y.toFixed(2)}`,
    `Q ${shoulderCenter.x.toFixed(2)} ${(collarTop.center.y - 3).toFixed(2)} ${rightPts[0].x.toFixed(2)} ${rightPts[0].y.toFixed(2)}`,
    `Q ${(rightPts[1].x + stations[4].rightNorm.x * 2).toFixed(2)} ${rightPts[1].y.toFixed(2)} ${rightPts[2].x.toFixed(2)} ${rightPts[2].y.toFixed(2)}`,
    `Q ${rightPts[3].x.toFixed(2)} ${rightPts[3].y.toFixed(2)} ${rightPts[4].x.toFixed(2)} ${rightPts[4].y.toFixed(2)}`,
    `L ${rightPts[5].x.toFixed(2)} ${rightPts[5].y.toFixed(2)}`,
    `Q ${hemCenter.x.toFixed(2)} ${(hemCenter.y + 3).toFixed(2)} ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)} Z`,
  ];

  return {outerPath: dParts.join(' '), stations};
};

export type LimbStyle = {
  readonly isSilhouette: boolean;
  readonly silhouetteColor: string;
  readonly upperFill: string;
  readonly lowerFill: string;
  readonly outlineStroke: string;
  readonly rimGlowColor?: string;
  readonly variant: 'raka-arm' | 'leon-arm' | 'nadia-arm' | 'leg' | 'nadia-leg' | 'plain';
};

const renderCanonicalArm = (
  root: Vec2,
  ik: TwoBoneIKResult,
  drag: Vec2,
  p: CharacterBodyProfile,
  style: LimbStyle,
) => {
  const {upperCtrl, lowerCtrl} = getLimbCurveControls(root, ik.joint, ik.end, drag);
  const fullArmPath = `M ${root.x.toFixed(2)} ${root.y.toFixed(2)} Q ${upperCtrl.x.toFixed(2)} ${upperCtrl.y.toFixed(2)} ${ik.joint.x.toFixed(2)} ${ik.joint.y.toFixed(2)} Q ${lowerCtrl.x.toFixed(2)} ${lowerCtrl.y.toFixed(2)} ${ik.end.x.toFixed(2)} ${ik.end.y.toFixed(2)}`;
  const baseW = p.armUpperW * 0.92;

  if (style.isSilhouette) {
    return (
      <path
        d={fullArmPath}
        fill="none"
        stroke={style.silhouetteColor}
        strokeWidth={baseW}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }

  const isRaka = style.variant === 'raka-arm';
  const bandStartT = 0.42;
  const bandStart = evalQuadBezier(ik.joint, lowerCtrl, ik.end, bandStartT);
  const bandCtrl = lerpVec2(lowerCtrl, ik.end, bandStartT);
  const bandCurvePath = `M ${bandStart.x.toFixed(2)} ${bandStart.y.toFixed(2)} Q ${bandCtrl.x.toFixed(2)} ${bandCtrl.y.toFixed(2)} ${ik.end.x.toFixed(2)} ${ik.end.y.toFixed(2)}`;

  const bandageSeams = isRaka
    ? [0.58, 0.74, 0.9].map((t, idx) => {
        const pt = evalQuadBezier(ik.joint, lowerCtrl, ik.end, t);
        const tan = evalQuadBezierTangent(ik.joint, lowerCtrl, ik.end, t);
        const nx = -tan.y;
        const ny = tan.x;
        const r = p.armForearmW * 0.44;
        return (
          <line
            key={idx}
            x1={pt.x - nx * r - tan.x * 1.4}
            y1={pt.y - ny * r - tan.y * 1.4}
            x2={pt.x + nx * r + tan.x * 1.4}
            y2={pt.y + ny * r + tan.y * 1.4}
            stroke="#475569"
            strokeWidth={1.15}
            strokeLinecap="round"
          />
        );
      })
    : null;

  const endTan = evalQuadBezierTangent(ik.joint, lowerCtrl, ik.end, 1);
  const handGripAngle = (Math.atan2(endTan.y, endTan.x) * 180) / Math.PI;
  const cuffPt = evalQuadBezier(ik.joint, lowerCtrl, ik.end, 0.86);
  const cuffTan = evalQuadBezierTangent(ik.joint, lowerCtrl, ik.end, 0.86);
  const cuffNx = -cuffTan.y;
  const cuffNy = cuffTan.x;
  const cuffHalf = p.armForearmW * 0.46;

  return (
    <g>
      {style.rimGlowColor ? (
        <path
          d={fullArmPath}
          fill="none"
          stroke={style.rimGlowColor}
          strokeWidth={baseW + 4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.34}
        />
      ) : null}

      <path
        d={fullArmPath}
        fill="none"
        stroke={style.outlineStroke}
        strokeWidth={baseW + 2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d={fullArmPath}
        fill="none"
        stroke={style.upperFill}
        strokeWidth={baseW}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {isRaka ? (
        <g>
          <path
            d={bandCurvePath}
            fill="none"
            stroke="#1e293b"
            strokeWidth={p.armForearmW * 0.94 + 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={bandCurvePath}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={p.armForearmW * 0.92}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {bandageSeams}
          <g transform={`translate(${ik.end.x.toFixed(2)}, ${ik.end.y.toFixed(2)}) rotate(${handGripAngle.toFixed(2)})`}>
            <path
              d="M -2 -4.8 L 6.5 -3.6 Q 9.5 0 6.5 3.6 L -2 4.8 Z"
              fill="#f1f5f9"
              stroke="#1e293b"
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
          </g>
        </g>
      ) : style.variant !== 'plain' ? (
        <line
          x1={cuffPt.x - cuffNx * cuffHalf}
          y1={cuffPt.y - cuffNy * cuffHalf}
          x2={cuffPt.x + cuffNx * cuffHalf}
          y2={cuffPt.y + cuffNy * cuffHalf}
          stroke={style.variant === 'nadia-arm' ? '#e2e8f0' : '#eab308'}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
};

const renderCanonicalLeg = (
  root: Vec2,
  ik: TwoBoneIKResult,
  drag: Vec2,
  p: CharacterBodyProfile,
  style: LimbStyle,
) => {
  const {upperCtrl, lowerCtrl} = getLimbCurveControls(root, ik.joint, ik.end, drag);
  const thighPath = buildTaperedSegmentPath(
    root,
    upperCtrl,
    ik.joint,
    p.legThighW,
    p.legMidThighW,
    p.legKneeW,
  );
  const shinPath = buildTaperedSegmentPath(
    ik.joint,
    lowerCtrl,
    ik.end,
    p.legKneeW,
    p.legCalfW,
    p.legAnkleW,
  );

  // Flat shoe resting cleanly on marble floor line (bottom edge right at ik.end.y, pointing canonical +X)
  const shoePath = `M ${(ik.end.x - 6).toFixed(2)} ${(ik.end.y - 6.5).toFixed(2)} Q ${(ik.end.x + 2).toFixed(2)} ${(ik.end.y - 7.5).toFixed(2)} ${(ik.end.x + 14.5).toFixed(2)} ${(ik.end.y - 3.0).toFixed(2)} Q ${(ik.end.x + 16).toFixed(2)} ${ik.end.y.toFixed(2)} ${(ik.end.x + 10).toFixed(2)} ${ik.end.y.toFixed(2)} L ${(ik.end.x - 6).toFixed(2)} ${ik.end.y.toFixed(2)} Q ${(ik.end.x - 8.5).toFixed(2)} ${(ik.end.y - 3).toFixed(2)} ${(ik.end.x - 6).toFixed(2)} ${(ik.end.y - 6.5).toFixed(2)} Z`;

  if (style.isSilhouette) {
    return (
      <g fill={style.silhouetteColor} stroke="none">
        <path d={thighPath} />
        <circle cx={ik.joint.x} cy={ik.joint.y} r={p.legKneeW * 0.5} />
        <path d={shinPath} />
        <path d={shoePath} />
      </g>
    );
  }

  const isNadiaLeg = style.variant === 'nadia-leg';
  const legFill = isNadiaLeg ? '#0A0A0A' : style.upperFill;
  const shoeFill = isNadiaLeg ? '#0A0A0A' : '#0d0f14';

  return (
    <g>
      {style.rimGlowColor ? (
        <g fill="none" stroke={style.rimGlowColor} strokeWidth={3} opacity={0.34}>
          <path d={thighPath} />
          <circle cx={ik.joint.x} cy={ik.joint.y} r={p.legKneeW * 0.5} />
          <path d={shinPath} />
        </g>
      ) : null}

      <g
        fill={style.outlineStroke}
        stroke={style.outlineStroke}
        strokeWidth={2.5}
        strokeLinejoin="round"
      >
        <path d={thighPath} />
        <circle cx={ik.joint.x} cy={ik.joint.y} r={p.legKneeW * 0.5} />
        <path d={shinPath} />
      </g>

      <path d={thighPath} fill={legFill} />
      <circle cx={ik.joint.x} cy={ik.joint.y} r={p.legKneeW * 0.5} fill={legFill} />
      <path d={shinPath} fill={isNadiaLeg ? '#0A0A0A' : style.lowerFill} />
      <path
        d={shoePath}
        fill={shoeFill}
        stroke={style.rimGlowColor ?? (isNadiaLeg ? '#262626' : '#475569')}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
    </g>
  );
};

export type RigRenderContext = {
  readonly id: string;
  readonly animFrame: number;
  readonly facing: 1 | -1;
  readonly p: Required<StickmanProportions>;
  readonly bodyProfile: CharacterBodyProfile;
  readonly resolvedAppearance: StickmanAppearance;
  readonly resolvedExpression: StickmanExpression;
  readonly isBWImpactSilhouette: boolean;
  readonly silhouetteColor: string;
  readonly originX: number;
  readonly hipY: number;
  readonly canonTorsoAngle: number;
  readonly canonHeadAngle: number;
  readonly shoulderCanon: Vec2;
  readonly headCenterCanon: Vec2;
  readonly chestPosCanon: Vec2;
  readonly neckVLeft: Vec2;
  readonly neckVRight: Vec2;
  readonly chestVTip: Vec2;
  readonly chestMidPt: Vec2;
  readonly hemFrontPt: Vec2;
  readonly tsCollar: TorsoStation;
  readonly tsShoulder: TorsoStation;
  readonly tsChest: TorsoStation;
  readonly tsHip: TorsoStation;
  readonly leftLegCanon: TwoBoneIKResult;
  readonly rightLegCanon: TwoBoneIKResult;
  readonly activeWandArmCanon: TwoBoneIKResult;
  readonly resolvedWandAngleCanon: number;
  readonly canonTrailDir: number;
  readonly sparkStrength: number;
};

export type StickmanRigFrameProps = StickmanRigProps & {
  readonly defaultCharacter?: StickmanCharacter;
  readonly renderHeadDetails?: (ctx: RigRenderContext) => React.ReactNode;
  readonly renderTorsoDetails?: (ctx: RigRenderContext) => React.ReactNode;
  readonly renderSkirtOrHipOverlay?: (ctx: RigRenderContext) => React.ReactNode;
  readonly renderForegroundEffects?: (ctx: RigRenderContext) => React.ReactNode;
};

/**
 * Shared physics, Two-Bone IK, Bezier spline body & aura shell used by RakaRig, LeonRig,
 * NadiaRig, and fallback StickmanRig so motion physics remain 100% consistent without duplication.
 */
export const StickmanRigFrame: React.FC<StickmanRigFrameProps> = ({
  id,
  pose,
  poseSampler,
  character: characterProp,
  defaultCharacter,
  headExpression,
  appearance,
  proportions,
  opacity = 1,
  motionBlurX = 0,
  showBadge = true,
  facing = 1,
  wandHand = 'right',
  wandAngleDeg,
  animFrame = 0,
  velocityX = 0,
  kineticIntensity = 0,
  floorY,
  footLock,
  anticipationAmount = 0,
  squashY = 1,
  disableVelocityStretch = false,
  renderHeadDetails,
  renderTorsoDetails,
  renderSkirtOrHipOverlay,
  renderForegroundEffects,
}) => {
  const character = characterProp ?? defaultCharacter;
  const baseAppearance = character ? CHARACTER_PRESETS[character] : FALLBACK_APPEARANCE;
  const resolvedAppearance: StickmanAppearance = {...baseAppearance, ...appearance};
  const p = {...DEFAULT_PROPORTIONS, ...proportions};
  const bodyProfile = CHARACTER_BODY_PROFILES[character ?? 'default'];

  const poseLead = poseSampler ? poseSampler(-3) : pose;
  const pose0 = poseSampler ? poseSampler(0) : pose;
  const pose1 = poseSampler ? poseSampler(1) : pose0;
  const pose2 = poseSampler ? poseSampler(2) : pose0;
  const pose3_5 = poseSampler ? poseSampler(3.5) : pose0;
  const pose4 = poseSampler ? poseSampler(4) : pose0;
  const pose6 = poseSampler ? poseSampler(6) : pose0;
  const pose9 = poseSampler ? poseSampler(9) : pose6;

  const rawVelX = poseSampler ? pose0.hip.x - pose1.hip.x : velocityX;
  const rawVelY = poseSampler ? pose0.hip.y - pose1.hip.y : 0;
  const speedMag = Math.hypot(rawVelX, rawVelY);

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
            maxLegReach: (p.thigh + p.shin) * 0.98,
          },
        )
      : {
          hip: {x: pose0.hip.x, y: pose0.hip.y + kneeMicroBounce},
          leftFoot: pose0.leftFootTarget,
          rightFoot: pose0.rightFootTarget,
        };

  const hipDeltaY = lockResult.hip.y - pose0.hip.y;
  const followLagBlend = disableVelocityStretch ? 0 : clamp(speedMag / 22, 0.08, 0.42);
  const leftHandLag =
    poseSampler && !disableVelocityStretch
      ? lerpVec2(pose0.leftHandTarget, pose3_5.leftHandTarget, 0.48)
      : pose0.leftHandTarget;
  const rightHandFollow =
    poseSampler && !disableVelocityStretch
      ? {
          x: pose0.rightHandTarget.x + (pose0.rightHandTarget.x - pose9.rightHandTarget.x) * 0.14,
          y: pose0.rightHandTarget.y + (pose0.rightHandTarget.y - pose9.rightHandTarget.y) * 0.1,
        }
      : pose0.rightHandTarget;
  const rightHandLag = lerpVec2(rightHandFollow, pose6.rightHandTarget, followLagBlend * 0.45);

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
    leftHandTarget: {x: leftHandLag.x, y: leftHandLag.y + hipDeltaY + chestBreathRise * 0.85},
    rightHandTarget: {x: rightHandLag.x, y: rightHandLag.y + hipDeltaY + chestBreathRise * 0.45},
  };

  const originX = resolvedPose.hip.x;
  const hipY = resolvedPose.hip.y;
  const canonTorsoAngle = lerp(pose0.torsoAngle, pose2.torsoAngle, 0.35) * facing;
  const torsoRad = degToRad(canonTorsoAngle);
  const headBaseAngle = (pose0.torsoAngle + (pose0.headTilt ?? 0)) * facing;
  const headLeadAngle = (poseLead.torsoAngle + (poseLead.headTilt ?? 0)) * facing;
  const canonHeadAngle = lerp(headBaseAngle, headLeadAngle, 0.72) + breathWave * 1.1;
  const headRad = degToRad(canonHeadAngle);

  const shoulderCanon: Vec2 = {
    x: Math.sin(torsoRad) * p.torsoLength,
    y: hipY - Math.cos(torsoRad) * p.torsoLength + chestBreathRise,
  };
  const neckTopCanon: Vec2 = {
    x: shoulderCanon.x + Math.sin(headRad) * p.neckLength,
    y: shoulderCanon.y - Math.cos(headRad) * p.neckLength,
  };
  const headCenterCanon: Vec2 = {
    x: neckTopCanon.x + Math.sin(headRad) * p.headRadius,
    y: neckTopCanon.y - Math.cos(headRad) * p.headRadius,
  };

  const bodyDragCanon: Vec2 = {
    x: clamp((pose4.hip.x - pose0.hip.x) * 0.4 * facing, -16, 16),
    y: clamp((pose4.hip.y - pose0.hip.y) * 0.32, -12, 12),
  };
  const spineNormX = Math.cos(torsoRad);
  const spineNormY = Math.sin(torsoRad);
  const cBow = clamp(Math.abs(canonTorsoAngle) * 0.32 + speedMag * 0.5, 4, 17);
  const sTorque = clamp((pose0.torsoAngle - pose2.torsoAngle) * facing * 0.85, -14, 14);

  const spineCtrl1: Vec2 = {
    x: lerp(0, shoulderCanon.x, 0.34) - spineNormX * (cBow * 0.65 + sTorque * 0.8) + bodyDragCanon.x * 0.4,
    y: lerp(hipY, shoulderCanon.y, 0.34) - spineNormY * (cBow * 0.5 + sTorque * 0.6) + bodyDragCanon.y * 0.3,
  };
  const spineCtrl2: Vec2 = {
    x: lerp(0, shoulderCanon.x, 0.72) - spineNormX * (cBow * 0.3 - sTorque * 0.95) + bodyDragCanon.x * 0.55,
    y: lerp(hipY, shoulderCanon.y, 0.72) - spineNormY * (cBow * 0.25 - sTorque * 0.8) + bodyDragCanon.y * 0.4,
  };

  const {shoulderLeft, shoulderRight, hipLeft, hipRight} = computeCanonicalSockets(
    hipY,
    shoulderCanon,
    canonTorsoAngle,
    bodyProfile,
  );

  const leftArmCanon = solveTwoBoneIK(
    shoulderLeft,
    toCanonical(resolvedPose.leftHandTarget, originX, facing),
    p.upperArm,
    p.forearm,
    1,
    {limbType: 'arm', facing: 1},
  );
  const rightArmCanon = solveTwoBoneIK(
    shoulderRight,
    toCanonical(resolvedPose.rightHandTarget, originX, facing),
    p.upperArm,
    p.forearm,
    1,
    {limbType: 'arm', facing: 1},
  );
  const leftLegCanon = solveTwoBoneIK(
    hipLeft,
    toCanonical(resolvedPose.leftFootTarget, originX, facing),
    p.thigh,
    p.shin,
    -1,
    {limbType: 'leg', facing: 1},
  );
  const rightLegCanon = solveTwoBoneIK(
    hipRight,
    toCanonical(resolvedPose.rightFootTarget, originX, facing),
    p.thigh,
    p.shin,
    -1,
    {limbType: 'leg', facing: 1},
  );

  const limbDragCanon: Vec2 = {
    x: clamp((pose4.hip.x - pose0.hip.x) * 0.32 * facing, -12, 12),
    y: clamp((pose4.hip.y - pose0.hip.y) * 0.32, -10, 10),
  };
  const handArmDragCanon: Vec2 = {
    x: clamp((pose6.rightHandTarget.x - pose0.rightHandTarget.x) * 0.22 * facing, -12, 12),
    y: clamp((pose6.rightHandTarget.y - pose0.rightHandTarget.y) * 0.22, -12, 12),
  };

  const torsoGeom = sampleCanonicalTorso(
    hipY,
    spineCtrl1,
    spineCtrl2,
    shoulderCanon,
    bodyProfile,
  );
  const tsHem = torsoGeom.stations[0];
  const tsHip = torsoGeom.stations[1];
  const tsWaist = torsoGeom.stations[2];
  const tsChest = torsoGeom.stations[3];
  const tsShoulder = torsoGeom.stations[4];
  const tsCollar = torsoGeom.stations[5];

  const neckPath = buildTaperedSegmentPath(
    tsCollar.center,
    lerpVec2(tsCollar.center, neckTopCanon, 0.5),
    neckTopCanon,
    12,
    11,
    10.5,
  );

  const chestPosCanon: Vec2 = {
    x: tsChest.center.x - tsChest.rightNorm.x * (bodyProfile.chestHalfW * 0.32),
    y: tsChest.center.y - tsChest.rightNorm.y * (bodyProfile.chestHalfW * 0.32),
  };

  const frontBias = 2.4;
  const neckVLeft: Vec2 = {
    x: tsCollar.center.x + tsCollar.rightNorm.x * (frontBias - 5.8),
    y: tsCollar.center.y + tsCollar.rightNorm.y * (frontBias - 5.8) + 1,
  };
  const neckVRight: Vec2 = {
    x: tsCollar.center.x + tsCollar.rightNorm.x * (frontBias + 5.8),
    y: tsCollar.center.y + tsCollar.rightNorm.y * (frontBias + 5.8) + 1,
  };
  const chestVTip: Vec2 = {
    x: tsWaist.center.x + tsWaist.rightNorm.x * frontBias,
    y: tsWaist.center.y + tsWaist.rightNorm.y * frontBias - 3,
  };
  const chestMidPt: Vec2 = {
    x: tsChest.center.x + tsChest.rightNorm.x * frontBias,
    y: tsChest.center.y + tsChest.rightNorm.y * frontBias,
  };
  const hemFrontPt: Vec2 = {
    x: tsHem.center.x + tsHem.rightNorm.x * (frontBias * 0.8),
    y: tsHem.center.y + tsHem.rightNorm.y * (frontBias * 0.8),
  };

  const isBWImpactSilhouette = Boolean(
    appearance?.strokeColor &&
      (appearance.strokeColor === '#ffffff' ||
        appearance.strokeColor === '#000000' ||
        appearance.strokeColor === '#050507'),
  );
  const silhouetteColor = resolvedAppearance.strokeColor;
  const isNadia = character === 'nadia';
  const uniformFill = isBWImpactSilhouette
    ? silhouetteColor
    : isNadia
      ? '#0A0A0A'
      : character
        ? '#111319'
        : resolvedAppearance.strokeColor;
  const backLimbFill = isBWImpactSilhouette
    ? silhouetteColor
    : isNadia
      ? '#0A0A0A'
      : character
        ? '#090a0f'
        : resolvedAppearance.strokeColor;
  const frontLimbFill = isBWImpactSilhouette
    ? silhouetteColor
    : isNadia
      ? '#0A0A0A'
      : character
        ? '#14161e'
        : resolvedAppearance.strokeColor;
  const outlineStroke = isBWImpactSilhouette ? 'none' : isNadia ? '#262626' : '#334155';

  const hasAura = Boolean(resolvedAppearance.auraColor);
  const hasBlur = motionBlurX > 0.2;
  const filterId = `stickman-fx-${id}`;
  const auraSpread = (resolvedAppearance.auraIntensity ?? 1) * 7.5;
  const rimColor = !isBWImpactSilhouette && hasAura && resolvedAppearance.auraColor ? resolvedAppearance.auraColor : undefined;

  const armVariant: LimbStyle['variant'] =
    character === 'raka' ? 'raka-arm' : character === 'leon' ? 'leon-arm' : character === 'nadia' ? 'nadia-arm' : 'plain';
  const leftLegStyle: LimbStyle = {
    isSilhouette: isBWImpactSilhouette,
    silhouetteColor,
    upperFill: backLimbFill,
    lowerFill: backLimbFill,
    outlineStroke,
    rimGlowColor: rimColor,
    variant: isNadia ? 'nadia-leg' : 'leg',
  };
  const rightLegStyle: LimbStyle = {...leftLegStyle, upperFill: frontLimbFill, lowerFill: frontLimbFill};
  const leftArmStyle: LimbStyle = {
    isSilhouette: isBWImpactSilhouette,
    silhouetteColor,
    upperFill: backLimbFill,
    lowerFill: backLimbFill,
    outlineStroke,
    rimGlowColor: rimColor,
    variant: armVariant,
  };
  const rightArmStyle: LimbStyle = {...leftArmStyle, upperFill: frontLimbFill, lowerFill: frontLimbFill};

  const activeWandArmCanon = wandHand === 'left' ? leftArmCanon : rightArmCanon;
  const wandDragDelta = disableVelocityStretch ? 0 : (pose6.hip.x - pose0.hip.x) * facing * 0.6;
  const resolvedWandAngleCanon =
    (wandAngleDeg !== undefined
      ? facing === 1
        ? wandAngleDeg
        : 180 - wandAngleDeg
      : (Math.atan2(
          activeWandArmCanon.end.y - activeWandArmCanon.joint.y,
          activeWandArmCanon.end.x - activeWandArmCanon.joint.x,
        ) *
          180) /
        Math.PI) + clamp(wandDragDelta, -16, 16);

  const residualVelX = (pose0.hip.x - pose9.hip.x) * 0.14;
  const combinedVelX = Math.abs(rawVelX) > 0.5 ? rawVelX : residualVelX;
  const canonTrailDir = Math.abs(combinedVelX) > 0.8 ? -Math.sign(combinedVelX) * facing : -1;
  const sparkStrength = Math.max(kineticIntensity, Math.min(1, speedMag / 14));

  const anticT = clamp(anticipationAmount, 0, 1);
  const squashAnchorY = floorY ?? Math.max(leftLegCanon.end.y, rightLegCanon.end.y);
  const effectiveSquashY = anticT > 0.01 ? lerp(1, 0.82, anticT) * squashY : squashY;
  const effectiveSquashX =
    anticT > 0.01
      ? lerp(1, 1.15, anticT) * (squashY !== 1 ? 1 / Math.max(0.75, squashY) : 1)
      : squashY !== 1
        ? 1 / Math.max(0.75, squashY)
        : 1;

  const dashStretchT = disableVelocityStretch ? 0 : clamp((speedMag - 5) / 11, 0, 1);
  const dashMajorScale = lerp(1, 1.22, dashStretchT);
  const dashMinorScale = lerp(1, 0.87, dashStretchT);
  const motionDeg = speedMag > 0.5 ? (Math.atan2(rawVelY, rawVelX) * 180) / Math.PI : 0;
  const bodyCenter: Vec2 = {x: originX, y: hipY - p.torsoLength * 0.4};

  const parts: string[] = [];
  if (effectiveSquashX !== 1 || effectiveSquashY !== 1) {
    parts.push(
      `translate(${originX.toFixed(2)}, ${squashAnchorY.toFixed(2)}) scale(${effectiveSquashX.toFixed(3)}, ${effectiveSquashY.toFixed(3)}) translate(${(-originX).toFixed(2)}, ${(-squashAnchorY).toFixed(2)})`,
    );
  }
  if (dashStretchT > 0.02) {
    parts.push(
      `translate(${bodyCenter.x.toFixed(2)}, ${bodyCenter.y.toFixed(2)}) rotate(${motionDeg.toFixed(2)}) scale(${dashMajorScale.toFixed(3)}, ${dashMinorScale.toFixed(3)}) rotate(${(-motionDeg).toFixed(2)}) translate(${(-bodyCenter.x).toFixed(2)}, ${(-bodyCenter.y).toFixed(2)})`,
    );
  }
  const physicsTransform = parts.length > 0 ? parts.join(' ') : undefined;
  const resolvedExpression: StickmanExpression =
    headExpression ?? (character === 'leon' ? 'angry' : character === 'raka' ? 'glare' : 'calm');

  const ctx: RigRenderContext = {
    id,
    animFrame,
    facing,
    p,
    bodyProfile,
    resolvedAppearance,
    resolvedExpression,
    isBWImpactSilhouette,
    silhouetteColor,
    originX,
    hipY,
    canonTorsoAngle,
    canonHeadAngle,
    shoulderCanon,
    headCenterCanon,
    chestPosCanon,
    neckVLeft,
    neckVRight,
    chestVTip,
    chestMidPt,
    hemFrontPt,
    tsCollar,
    tsShoulder,
    tsChest,
    tsHip,
    leftLegCanon,
    rightLegCanon,
    activeWandArmCanon,
    resolvedWandAngleCanon,
    canonTrailDir,
    sparkStrength,
  };

  return (
    <g
      opacity={opacity}
      transform={physicsTransform}
      filter={hasAura || hasBlur ? `url(#${filterId})` : undefined}
    >
      {(hasAura || hasBlur) && (
        <defs>
          <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
            {hasAura && resolvedAppearance.auraColor ? (
              <>
                <feDropShadow dx="0" dy="0" stdDeviation={auraSpread} floodColor={resolvedAppearance.auraColor} floodOpacity="0.92" />
                <feDropShadow dx="0" dy="0" stdDeviation={auraSpread * 1.9} floodColor={resolvedAppearance.auraColor} floodOpacity="0.45" />
              </>
            ) : null}
            {hasBlur ? <feGaussianBlur stdDeviation={`${motionBlurX.toFixed(2)} 0`} /> : null}
          </filter>
        </defs>
      )}

      {/* Unified scaleX(facing) wraps the ENTIRE bone & suit hierarchy cleanly */}
      <g transform={`translate(${originX.toFixed(2)}, 0) scale(${facing}, 1)`}>
        {hasAura && resolvedAppearance.auraColor && !isBWImpactSilhouette ? (
          <g opacity={0.28 * (resolvedAppearance.auraIntensity ?? 1)}>
            <path d={torsoGeom.outerPath} fill={resolvedAppearance.auraColor} stroke={resolvedAppearance.auraColor} strokeWidth={6} />
            <circle cx={headCenterCanon.x} cy={headCenterCanon.y} r={p.headRadius + 2.5} fill={resolvedAppearance.auraColor} />
          </g>
        ) : null}

        {renderCanonicalLeg(hipLeft, leftLegCanon, limbDragCanon, bodyProfile, leftLegStyle)}
        {renderCanonicalArm(shoulderLeft, leftArmCanon, handArmDragCanon, bodyProfile, leftArmStyle)}

        <path d={neckPath} fill={isBWImpactSilhouette ? silhouetteColor : isNadia ? '#0A0A0A' : '#09090b'} />

        <g>
          <path
            d={torsoGeom.outerPath}
            fill={uniformFill}
            stroke={isBWImpactSilhouette ? 'none' : rimColor ?? (isNadia ? '#262626' : '#334155')}
            strokeWidth={rimColor ? 2.0 : 1.5}
            strokeLinejoin="round"
          />
          {!isBWImpactSilhouette && renderTorsoDetails ? renderTorsoDetails(ctx) : null}
        </g>

        <circle
          cx={headCenterCanon.x}
          cy={headCenterCanon.y}
          r={p.headRadius}
          fill={isBWImpactSilhouette ? silhouetteColor : resolvedAppearance.headFill ?? '#09090b'}
          stroke={isBWImpactSilhouette ? 'none' : hasAura && resolvedAppearance.auraColor ? resolvedAppearance.auraColor : isNadia ? '#262626' : '#334155'}
          strokeWidth={hasAura ? 2.4 : 1.6}
        />
        {renderHeadDetails ? renderHeadDetails(ctx) : null}

        {renderCanonicalLeg(hipRight, rightLegCanon, limbDragCanon, bodyProfile, rightLegStyle)}

        {renderSkirtOrHipOverlay ? renderSkirtOrHipOverlay(ctx) : null}

        {showBadge && resolvedAppearance.chestBadge && !isBWImpactSilhouette ? (
          <g transform={`translate(${chestPosCanon.x.toFixed(2)}, ${chestPosCanon.y.toFixed(2)}) rotate(${canonTorsoAngle.toFixed(2)}) scale(${0.66 * facing}, 0.66)`}>
            <path
              d="M -10 -12 L 0 -15 L 10 -12 L 10 2 C 10 8 5 13 0 15 C -5 13 -10 8 -10 2 Z"
              fill={resolvedAppearance.badgeFill ?? '#ca8a04'}
              stroke={resolvedAppearance.badgeBorderColor ?? '#fef08a'}
              strokeWidth={2}
            />
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fill={resolvedAppearance.badgeTextColor ?? '#451a03'}
              fontSize={resolvedAppearance.chestBadge.length > 1 ? 10 : 14}
              fontWeight={900}
              fontFamily="Arial Black, Impact, sans-serif"
            >
              {resolvedAppearance.chestBadge}
            </text>
          </g>
        ) : null}

        {renderCanonicalArm(shoulderRight, rightArmCanon, handArmDragCanon, bodyProfile, rightArmStyle)}

        {renderForegroundEffects ? renderForegroundEffects(ctx) : null}
      </g>
    </g>
  );
};
