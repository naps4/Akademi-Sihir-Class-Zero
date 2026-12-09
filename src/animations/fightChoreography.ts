import {Easing, interpolate, random} from 'remotion';
import {type StickmanPose} from '../components/StickmanRig';
import {
  clamp,
  computeLockedGaitFoot,
  lerp,
  lerpVec2,
  type Vec2,
} from '../utils/ik';

export const FLOOR_Y = 820;
export const HIT1_RAW_FRAME = 147;
export const HIT2_RAW_FRAME = 207;
export const HIT_STOP_FRAMES = 3;

export type FightTiming = {
  readonly rawFrame: number;
  readonly poseFrame: number;
  readonly isHitStop: boolean;
  readonly hit1Elapsed: number;
  readonly hit2Elapsed: number;
  readonly shakeX: number;
  readonly shakeY: number;
};

export const getFightTiming = (rawFrame: number): FightTiming => {
  let poseFrame = rawFrame;
  let isHitStop = false;

  if (rawFrame >= HIT1_RAW_FRAME && rawFrame < HIT1_RAW_FRAME + HIT_STOP_FRAMES) {
    poseFrame = HIT1_RAW_FRAME;
    isHitStop = true;
  } else if (
    rawFrame >= HIT1_RAW_FRAME + HIT_STOP_FRAMES &&
    rawFrame < HIT2_RAW_FRAME
  ) {
    poseFrame = rawFrame - HIT_STOP_FRAMES;
  } else if (
    rawFrame >= HIT2_RAW_FRAME &&
    rawFrame < HIT2_RAW_FRAME + HIT_STOP_FRAMES
  ) {
    poseFrame = HIT2_RAW_FRAME - HIT_STOP_FRAMES;
    isHitStop = true;
  } else if (rawFrame >= HIT2_RAW_FRAME + HIT_STOP_FRAMES) {
    poseFrame = rawFrame - HIT_STOP_FRAMES * 2;
  }

  const hit1Elapsed = rawFrame - HIT1_RAW_FRAME;
  const hit2Elapsed = rawFrame - HIT2_RAW_FRAME;

  // Screen shake on Hit 1 (medium-heavy) and Hit 2 (massive shatter)
  let shakeAmp = 0;
  if (hit1Elapsed >= 0 && hit1Elapsed < 20) {
    shakeAmp += (1 - hit1Elapsed / 20) * 18;
  }
  if (hit2Elapsed >= 0 && hit2Elapsed < 28) {
    shakeAmp += (1 - hit2Elapsed / 28) * 32;
  }

  const shakeX =
    shakeAmp > 0 ? (random(`shake-x-${rawFrame}`) - 0.5) * 2 * shakeAmp : 0;
  const shakeY =
    shakeAmp > 0 ? (random(`shake-y-${rawFrame}`) - 0.5) * 2 * shakeAmp : 0;

  return {
    rawFrame,
    poseFrame,
    isHitStop,
    hit1Elapsed,
    hit2Elapsed,
    shakeX,
    shakeY,
  };
};

export const RUN_CYCLE_DISTANCE = 275;
export const RUN_CYCLE_FRAMES = 36;
const RUN_STANCE_FRACTION = 0.38;
const RUN_SWING_FRACTION = 1 - RUN_STANCE_FRACTION;
const RUN_FOOT_LAND_X = 52;

const computeRunLeg = (
  hipX: number,
  uRaw: number,
): {
  readonly footTarget: Vec2;
} => {
  const u = ((uRaw % 1) + 1) % 1;

  if (u < RUN_STANCE_FRACTION) {
    // Stance: foot remains stationary on the ground while hip moves forward
    const offsetX = RUN_FOOT_LAND_X - u * RUN_CYCLE_DISTANCE;
    return {
      footTarget: {
        x: hipX + offsetX,
        y: FLOOR_Y,
      },
    };
  }

  // Swing: C1-continuous cubic Hermite matching exact stance velocity at toe-off and touchdown
  const s = (u - RUN_STANCE_FRACTION) / RUN_SWING_FRACTION;
  const s2 = s * s;
  const s3 = s2 * s;
  const toeOffX = RUN_FOOT_LAND_X - RUN_STANCE_FRACTION * RUN_CYCLE_DISTANCE;
  const endpointSlope = -RUN_SWING_FRACTION * RUN_CYCLE_DISTANCE;

  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;

  const offsetX =
    h00 * toeOffX +
    h10 * endpointSlope +
    h01 * RUN_FOOT_LAND_X +
    h11 * endpointSlope;

  // Smooth bell curve so vertical velocity is 0 at lift-off and touchdown (no snap)
  const sinS = Math.sin(s * Math.PI);
  const liftY = 48 * sinS * sinS;

  return {
    footTarget: {
      x: hipX + offsetX,
      y: FLOOR_Y - liftY,
    },
  };
};

const computeBentArmHand = (
  shoulder: Vec2,
  upperArmAngleDeg: number,
  upperArmLen = 50,
  forearmLen = 48,
): Vec2 => {
  const rad = (upperArmAngleDeg * Math.PI) / 180;
  const elbow: Vec2 = {
    x: shoulder.x + Math.sin(rad) * upperArmLen,
    y: shoulder.y + Math.cos(rad) * upperArmLen,
  };
  // Forearm bent ~90 degrees forward/upward from upper arm
  return {
    x: elbow.x + Math.cos(rad) * forearmLen,
    y: elbow.y - Math.sin(rad) * forearmLen,
  };
};

export const computeRunPose = (
  hipX: number,
  cycleProgress: number,
  leanDeg = 16,
): StickmanPose => {
  const u = ((cycleProgress % 1) + 1) % 1;

  // Hip bobs down/up twice per full cycle (lowest at each mid-stance, highest at flight)
  const bob = Math.cos((u - RUN_STANCE_FRACTION * 0.5) * Math.PI * 4) * 5;
  const hip: Vec2 = {x: hipX, y: FLOOR_Y - 93 + bob};

  const leftLeg = computeRunLeg(hipX, u);
  const rightLeg = computeRunLeg(hipX, u + 0.5);

  const torsoRad = (leanDeg * Math.PI) / 180;
  const shoulder: Vec2 = {
    x: hip.x + Math.sin(torsoRad) * 92,
    y: hip.y - Math.cos(torsoRad) * 92,
  };

  // Arms swing opposite to legs with ~90 degree elbow bend
  // u = 0: left leg forward, so right arm swings forward and left arm swings back
  const armWave = Math.cos(u * Math.PI * 2);
  const rightArmAngle = -6 + 38 * armWave;
  const leftArmAngle = -6 - 38 * armWave;

  return {
    hip,
    torsoAngle: leanDeg,
    headTilt: -leanDeg * 0.35,
    leftHandTarget: computeBentArmHand(shoulder, leftArmAngle),
    rightHandTarget: computeBentArmHand(shoulder, rightArmAngle),
    leftFootTarget: leftLeg.footTarget,
    rightFootTarget: rightLeg.footTarget,
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };
};

const lerpPose = (a: StickmanPose, b: StickmanPose, t: number): StickmanPose => {
  const k = clamp(t, 0, 1);
  return {
    hip: lerpVec2(a.hip, b.hip, k),
    torsoAngle: lerp(a.torsoAngle, b.torsoAngle, k),
    headTilt: lerp(a.headTilt ?? 0, b.headTilt ?? 0, k),
    leftHandTarget: lerpVec2(a.leftHandTarget, b.leftHandTarget, k),
    rightHandTarget: lerpVec2(a.rightHandTarget, b.rightHandTarget, k),
    leftFootTarget: lerpVec2(a.leftFootTarget, b.leftFootTarget, k),
    rightFootTarget: lerpVec2(a.rightFootTarget, b.rightFootTarget, k),
    leftArmBend: b.leftArmBend ?? a.leftArmBend,
    rightArmBend: b.rightArmBend ?? a.rightArmBend,
    leftLegBend: b.leftLegBend ?? a.leftLegBend,
    rightLegBend: b.rightLegBend ?? a.rightLegBend,
  };
};

export const getRakaPose = (poseFrame: number): {
  readonly pose: StickmanPose;
  readonly speedFactor: number;
} => {
  const f = clamp(poseFrame, 0, 300);

  // Ready crouch pose (0..25)
  const crouchPose: StickmanPose = {
    hip: {x: 220, y: FLOOR_Y - 84},
    torsoAngle: 28,
    headTilt: -14,
    leftHandTarget: {x: 285, y: FLOOR_Y - 142},
    rightHandTarget: {x: 255, y: FLOOR_Y - 122},
    leftFootTarget: {x: 255, y: FLOOR_Y},
    rightFootTarget: {x: 175, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  // Sprint phase (25..124)
  if (f < 25) {
    const breathe = Math.sin(f * 0.14) * 2.5;
    return {
      pose: {
        ...crouchPose,
        hip: {x: crouchPose.hip.x, y: crouchPose.hip.y + breathe},
      },
      speedFactor: 0,
    };
  }

  const brakePose: StickmanPose = {
    hip: {x: 1005, y: FLOOR_Y - 88},
    torsoAngle: 12,
    headTilt: -6,
    leftHandTarget: {x: 1045, y: FLOOR_Y - 148},
    rightHandTarget: {x: 1030, y: FLOOR_Y - 135},
    leftFootTarget: {x: 1060, y: FLOOR_Y},
    rightFootTarget: {x: 960, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  if (f < 124) {
    const tRun = (f - 25) / (124 - 25);
    const easedRun = Easing.bezier(0.32, 0.04, 0.52, 1)(tRun);
    const hipX = lerp(220, 1005, easedRun);
    const cycleProgress = (hipX - 220) / RUN_CYCLE_DISTANCE;
    const brakeT = Easing.inOut(Easing.quad)(clamp((f - 110) / 14, 0, 1));
    const lean = lerp(lerp(13, 18, clamp(tRun * 1.4, 0, 1)), 12, brakeT);
    const runPose = computeRunPose(hipX, cycleProgress, lean);

    // Smooth blend out of starting crouch in first 10 frames, then gradual brake into planted stance
    const startBlend = clamp((f - 25) / 10, 0, 1);
    const afterStart =
      startBlend < 1 ? lerpPose(crouchPose, runPose, startBlend) : runPose;
    const finalRunPose =
      brakeT > 0 ? lerpPose(afterStart, brakePose, brakeT) : afterStart;

    const runSpeed = clamp(0.35 + tRun * 0.65, 0, 1);
    return {
      pose: finalRunPose,
      speedFactor: lerp(runSpeed, 0.35, brakeT),
    };
  }

  // Wind-up into Hit 1 (124..147)
  const hit1WindupPose: StickmanPose = {
    hip: {x: 1035, y: FLOOR_Y - 88},
    torsoAngle: 20,
    headTilt: -10,
    leftHandTarget: {x: 1015, y: FLOOR_Y - 155},
    rightHandTarget: {x: 1095, y: FLOOR_Y - 150},
    leftFootTarget: {x: 1085, y: FLOOR_Y},
    rightFootTarget: {x: 980, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  // Hit 1 impact: Left straight into magic circle center (1246, 655)
  const hit1ImpactPose: StickmanPose = {
    hip: {x: 1090, y: FLOOR_Y - 86},
    torsoAngle: 44,
    headTilt: -26,
    leftHandTarget: {x: 1246, y: 655},
    rightHandTarget: {x: 1110, y: FLOOR_Y - 125},
    leftFootTarget: {x: 1148, y: FLOOR_Y},
    rightFootTarget: {x: 1015, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  if (f < 134) {
    const t = Easing.inOut(Easing.quad)((f - 124) / 10);
    return {
      pose: lerpPose(brakePose, hit1WindupPose, t),
      speedFactor: lerp(0.35, 0.75, t),
    };
  }

  if (f <= 147) {
    const t = Easing.in(Easing.cubic)((f - 134) / 13);
    return {
      pose: lerpPose(hit1WindupPose, hit1ImpactPose, t),
      speedFactor: 1,
    };
  }

  // Step-in & chamber for Hit 2 (147..186)
  const chamberHit2Pose: StickmanPose = {
    hip: {x: 1112, y: FLOOR_Y - 86},
    torsoAngle: 14,
    headTilt: -8,
    leftHandTarget: {x: 1185, y: FLOOR_Y - 155},
    rightHandTarget: {x: 1072, y: FLOOR_Y - 148},
    leftFootTarget: {x: 1176, y: FLOOR_Y},
    rightFootTarget: {x: 1052, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  if (f < 184) {
    const t = Easing.bezier(0.25, 0.8, 0.35, 1)((f - 147) / 37);
    return {
      pose: lerpPose(hit1ImpactPose, chamberHit2Pose, t),
      speedFactor: clamp(1 - (f - 147) / 18, 0.15, 0.8),
    };
  }

  // Hit 2 impact: Devastating full-extension right cross through magic circle!
  const hit2ImpactPose: StickmanPose = {
    hip: {x: 1135, y: FLOOR_Y - 88},
    torsoAngle: 48,
    headTilt: -28,
    leftHandTarget: {x: 1142, y: FLOOR_Y - 135},
    rightHandTarget: {x: 1292, y: 655},
    leftFootTarget: {x: 1205, y: FLOOR_Y},
    rightFootTarget: {x: 1055, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  if (f <= 204) {
    const t = Easing.in(Easing.cubic)((f - 184) / 20);
    return {
      pose: lerpPose(chamberHit2Pose, hit2ImpactPose, t),
      speedFactor: 1,
    };
  }

  // Follow-through & recovery combat stance (204..294)
  const recoveryPose: StickmanPose = {
    hip: {x: 1178, y: FLOOR_Y - 96},
    torsoAngle: 18,
    headTilt: -10,
    leftHandTarget: {x: 1245, y: FLOOR_Y - 165},
    rightHandTarget: {x: 1218, y: FLOOR_Y - 145},
    leftFootTarget: {x: 1236, y: FLOOR_Y},
    rightFootTarget: {x: 1122, y: FLOOR_Y},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  const tRec = Easing.out(Easing.cubic)(clamp((f - 204) / 38, 0, 1));
  const basePose = lerpPose(hit2ImpactPose, recoveryPose, tRec);
  const settleBreathe = f > 242 ? Math.sin((f - 242) * 0.12) * 2 : 0;

  return {
    pose: {
      ...basePose,
      hip: {x: basePose.hip.x, y: basePose.hip.y + settleBreathe},
    },
    speedFactor: clamp(1 - (f - 204) / 22, 0, 1),
  };
};

export const getLeonPose = (poseFrame: number): StickmanPose => {
  const f = clamp(poseFrame, 0, 300);

  const idleStart: StickmanPose = {
    hip: {x: 1485, y: FLOOR_Y - 102},
    torsoAngle: -6,
    headTilt: 4,
    leftHandTarget: {x: 1435, y: FLOOR_Y - 125},
    rightHandTarget: {x: 1455, y: FLOOR_Y - 115},
    leftFootTarget: {x: 1445, y: FLOOR_Y},
    rightFootTarget: {x: 1525, y: FLOOR_Y},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  const castPose: StickmanPose = {
    hip: {x: 1480, y: FLOOR_Y - 100},
    torsoAngle: -14,
    headTilt: 8,
    leftHandTarget: {x: 1372, y: 642},
    rightHandTarget: {x: 1390, y: 672},
    leftFootTarget: {x: 1432, y: FLOOR_Y},
    rightFootTarget: {x: 1528, y: FLOOR_Y},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  if (f < 36) {
    const t = Easing.bezier(0.22, 1, 0.36, 1)(f / 36);
    return lerpPose(idleStart, castPose, t);
  }

  // Casting & charging magic circle (36..147)
  if (f <= 147) {
    const pulse = Math.sin(f * 0.16) * 3;
    const thrust = f > 122 ? Easing.out(Easing.quad)((f - 122) / 25) * 18 : 0;
    return {
      ...castPose,
      hip: {x: castPose.hip.x - thrust * 0.4, y: castPose.hip.y + pulse * 0.5},
      leftHandTarget: {
        x: castPose.leftHandTarget.x - thrust,
        y: castPose.leftHandTarget.y + pulse,
      },
      rightHandTarget: {
        x: castPose.rightHandTarget.x - thrust,
        y: castPose.rightHandTarget.y - pulse,
      },
    };
  }

  // Recoil from Hit 1 & brace (147..204)
  const hit1RecoilPose: StickmanPose = {
    hip: {x: 1515, y: FLOOR_Y - 96},
    torsoAngle: 6,
    headTilt: -4,
    leftHandTarget: {x: 1412, y: 650},
    rightHandTarget: {x: 1425, y: 682},
    leftFootTarget: {x: 1460, y: FLOOR_Y},
    rightFootTarget: {x: 1568, y: FLOOR_Y},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  if (f < 172) {
    const t = Easing.out(Easing.cubic)((f - 147) / 25);
    return lerpPose(castPose, hit1RecoilPose, t);
  }

  if (f <= 204) {
    const t = Easing.inOut(Easing.quad)((f - 172) / 32);
    return lerpPose(hit1RecoilPose, {
      ...castPose,
      hip: {x: 1502, y: FLOOR_Y - 98},
      leftHandTarget: {x: 1392, y: 645},
      rightHandTarget: {x: 1410, y: 675},
      leftFootTarget: {x: 1450, y: FLOOR_Y},
      rightFootTarget: {x: 1552, y: FLOOR_Y},
    }, t);
  }

  // Knocked back by shattering Hit 2! (204..294)
  const knockbackPeak: StickmanPose = {
    hip: {x: 1615, y: FLOOR_Y - 90},
    torsoAngle: 22,
    headTilt: -10,
    leftHandTarget: {x: 1515, y: 655},
    rightHandTarget: {x: 1545, y: 695},
    leftFootTarget: {x: 1560, y: FLOOR_Y - 12},
    rightFootTarget: {x: 1665, y: FLOOR_Y},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  const landGuard: StickmanPose = {
    hip: {x: 1645, y: FLOOR_Y - 94},
    torsoAngle: -8,
    headTilt: 4,
    leftHandTarget: {x: 1575, y: 678},
    rightHandTarget: {x: 1615, y: 705},
    leftFootTarget: {x: 1588, y: FLOOR_Y},
    rightFootTarget: {x: 1698, y: FLOOR_Y},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  if (f < 232) {
    const t = Easing.out(Easing.cubic)((f - 204) / 28);
    return lerpPose(hit1RecoilPose, knockbackPeak, t);
  }

  const tLand = Easing.out(Easing.quad)(clamp((f - 232) / 30, 0, 1));
  return lerpPose(knockbackPeak, landGuard, tLand);
};

export const getMagicCircleState = (
  rawFrame: number,
  poseFrame: number,
): {
  readonly center: Vec2;
  readonly scale: number;
  readonly opacity: number;
  readonly rotationDeg: number;
  readonly chargeIntensity: number;
  readonly damageStage: number;
  readonly squashX: number;
} => {
  const center: Vec2 = {x: 1246, y: 655};

  // Blooms into existence f 10..42
  const scale = interpolate(rawFrame, [10, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.4)),
  });

  const damageStage =
    rawFrame >= HIT2_RAW_FRAME ? 2 : rawFrame >= HIT1_RAW_FRAME ? 1 : 0;

  // Disappears on shatter (Hit 2)
  const opacity =
    rawFrame < 10
      ? 0
      : rawFrame >= HIT2_RAW_FRAME
        ? 0
        : rawFrame >= HIT1_RAW_FRAME
          ? 0.92 - Math.sin((rawFrame - HIT1_RAW_FRAME) * 0.8) * 0.14
          : interpolate(rawFrame, [10, 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });

  const rotationDeg = poseFrame * 2.6;
  const chargeIntensity =
    rawFrame < 36
      ? interpolate(rawFrame, [10, 36], [0.2, 0.7], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(poseFrame, [36, 147], [0.7, 1.35], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  let squashX = 0;
  if (rawFrame >= HIT1_RAW_FRAME && rawFrame < HIT1_RAW_FRAME + 14) {
    squashX = Math.sin(((rawFrame - HIT1_RAW_FRAME) / 14) * Math.PI) * 1.1;
  }

  return {
    center,
    scale,
    opacity,
    rotationDeg,
    chargeIntensity,
    damageStage,
    squashX,
  };
};

export const getCameraState = (
  rawFrame: number,
  timing: FightTiming,
): {
  readonly zoom: number;
  readonly focusX: number;
  readonly focusY: number;
} => {
  // Dynamic anime camera: starts wide, tracks Raka in, tightens at the clash, eases slightly out
  const zoom = interpolate(
    rawFrame,
    [0, 45, 130, 147, 207, 260],
    [1.0, 1.04, 1.14, 1.18, 1.24, 1.1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    },
  );

  const focusX = interpolate(
    rawFrame,
    [0, 45, 130, 150, 210, 270],
    [960, 960, 1140, 1210, 1270, 1320],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    },
  );

  const focusY = interpolate(
    rawFrame,
    [0, 147, 207, 270],
    [610, 650, 660, 645],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  return {
    zoom,
    focusX: focusX + timing.shakeX,
    focusY: focusY + timing.shakeY,
  };
};

// ============================================================================
// REUSABLE ACTION PRESETS & DYNAMIC CAMERA (Ref: stick-motion, stickman-video-skill, stickman-animation-studio)
// ============================================================================

export type FootLockResult = {
  readonly left: boolean;
  readonly right: boolean;
  readonly leftPlantX: number;
  readonly rightPlantX: number;
};

export type ActionPoseResult = {
  readonly pose: StickmanPose;
  readonly footLock: FootLockResult;
};

/**
 * Steady grounded walk cycle with algebraic foot-locking (duty = 0.60).
 * Stance foot remains pinned in world space while hip advances.
 */
export const createWalkCyclePose = ({
  hipX,
  distanceTraveled,
  floorY,
  facing = 1,
  cycleDistance = 176,
  stepHeight = 20,
  leanDeg = 6,
}: {
  readonly hipX: number;
  readonly distanceTraveled: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly cycleDistance?: number;
  readonly stepHeight?: number;
  readonly leanDeg?: number;
}): ActionPoseResult => {
  const phase = distanceTraveled / cycleDistance;
  const duty = 0.6;
  const left = computeLockedGaitFoot(
    hipX,
    phase,
    cycleDistance,
    duty,
    stepHeight,
    floorY,
    facing,
    34,
  );
  const right = computeLockedGaitFoot(
    hipX,
    phase + 0.5,
    cycleDistance,
    duty,
    stepHeight,
    floorY,
    facing,
    34,
  );

  const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 4;
  const hip: Vec2 = {x: hipX, y: floorY - 102 - bob};

  // Counter-swinging arms with subtle elbow bend
  const swing = Math.cos(phase * Math.PI * 2) * 26;
  const leftHandTarget: Vec2 = {
    x: hip.x - facing * swing + facing * 10,
    y: hip.y - 46 + Math.abs(swing) * 0.2,
  };
  const rightHandTarget: Vec2 = {
    x: hip.x + facing * swing + facing * 10,
    y: hip.y - 46 + Math.abs(swing) * 0.2,
  };

  return {
    pose: {
      hip,
      torsoAngle: facing * leanDeg,
      headTilt: -facing * leanDeg * 0.45,
      leftHandTarget,
      rightHandTarget,
      leftFootTarget: left.foot,
      rightFootTarget: right.foot,
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: left.isStance,
      right: right.isStance,
      leftPlantX: left.foot.x,
      rightPlantX: right.foot.x,
    },
  };
};

/**
 * Anticipation crouch before a dash/strike/jump.
 * Guards hipDrop (< 0.28 * legLength) & widens stance per stick-motion anatomy rules
 * so knees never collapse unnaturally, with both feet firmly locked to floorY.
 */
export const createAnticipationPose = ({
  hipX,
  floorY,
  facing = 1,
  charge01,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly charge01: number;
}): ActionPoseResult => {
  const c = clamp(charge01, 0, 1);
  const hipDrop = 26 * c;
  // Weight shifts back over rear foot before launching forward
  const hip: Vec2 = {x: hipX - facing * 16 * c, y: floorY - 98 + hipDrop};
  const frontFootX = hipX + facing * (34 + 14 * c);
  const backFootX = hipX - facing * (36 + 18 * c);

  return {
    pose: {
      hip,
      torsoAngle: facing * lerp(10, 32, c),
      headTilt: -facing * lerp(4, 22, c),
      // Asymmetric arms: front guard arm held high; rear power arm cocked deep back
      leftHandTarget: {
        x: hip.x + facing * lerp(30, 42, c),
        y: hip.y - lerp(58, 46, c),
      },
      rightHandTarget: {
        x: hip.x - facing * lerp(12, 44, c),
        y: hip.y - lerp(44, 22, c),
      },
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing === 1 ? -1 : 1,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

/**
 * High-speed dash pose with strong forward line-of-action, head lag, and trailing limbs.
 */
export const createDashPose = ({
  hipX,
  hipYOffset = 0,
  floorY,
  facing = 1,
  intensity01 = 1,
  leanDeg = 42,
}: {
  readonly hipX: number;
  readonly hipYOffset?: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly intensity01?: number;
  readonly leanDeg?: number;
}): ActionPoseResult => {
  const k = clamp(intensity01, 0, 1);
  const hip: Vec2 = {x: hipX, y: floorY - 80 + hipYOffset};
  const torsoAngle = facing * lerp(24, leanDeg, k);

  return {
    pose: {
      hip,
      torsoAngle,
      headTilt: -facing * lerp(12, 24, k),
      leftHandTarget: {
        x: hip.x - facing * 42,
        y: hip.y - 36,
      },
      rightHandTarget: {
        x: hip.x + facing * 46,
        y: hip.y - 48,
      },
      leftFootTarget: {
        x: hip.x - facing * 50,
        y: Math.min(floorY, hip.y + 62),
      },
      rightFootTarget: {
        x: hip.x + facing * 44,
        y: Math.min(floorY, hip.y + 68),
      },
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: false,
      right: false,
      leftPlantX: hip.x - facing * 50,
      rightPlantX: hip.x + facing * 44,
    },
  };
};

/**
 * Wide planted parry / bare-hand block stance (both feet locked to floorY).
 */
export const createParryPose = ({
  hipX,
  floorY,
  facing = 1,
  block01 = 1,
  targetYOffset = -132,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly block01?: number;
  readonly targetYOffset?: number;
}): ActionPoseResult => {
  const b = clamp(block01, 0, 1);
  // Weight shifts forward onto lead foot to brace against incoming force
  const hip: Vec2 = {x: hipX + facing * 12 * b, y: floorY - 88};
  const frontFootX = hipX + facing * 46;
  const backFootX = hipX - facing * 52;

  return {
    pose: {
      hip,
      torsoAngle: facing * lerp(10, 18, b),
      headTilt: -facing * lerp(6, 12, b),
      // Asymmetric arms: rear hand tight guard at chest, front hand extends out horizontally to palm-parry
      leftHandTarget: {
        x: hip.x - facing * 14,
        y: hip.y - 36,
      },
      rightHandTarget: {
        x: hip.x + facing * lerp(32, 72, b),
        y: lerp(hip.y - 48, floorY + targetYOffset, b),
      },
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing === 1 ? -1 : 1,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

/**
 * Knockback / skid recoil pose with feet grounded on floorY.
 */
export const createRecoilPose = ({
  hipX,
  floorY,
  facing = -1,
  recoil01,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly recoil01: number;
}): ActionPoseResult => {
  const r = clamp(recoil01, 0, 1);
  const hip: Vec2 = {x: hipX, y: floorY - 92 + Math.sin(r * Math.PI) * 6};
  const frontFootX = hipX + facing * 36;
  const backFootX = hipX - facing * 32;

  return {
    pose: {
      hip,
      torsoAngle: -facing * lerp(4, 22, r),
      headTilt: facing * lerp(2, 10, r),
      leftHandTarget: {
        x: hip.x + facing * 44,
        y: hip.y - 74,
      },
      rightHandTarget: {
        x: hip.x + facing * 28,
        y: hip.y - 52,
      },
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

export type DynamicCameraState = {
  readonly focusX: number;
  readonly focusY: number;
  readonly zoom: number;
  readonly shakeX: number;
  readonly shakeY: number;
};

/**
 * Dynamic camera tracker combining:
 * - look-ahead follow (stickman-video-skill)
 * - two-actor midpoint blending & subtle handheld drift (stickman-animation-studio)
 * - beat zoom punch & exponentially damped shake
 */
export const computeDynamicCamera = ({
  frame,
  focusPoint,
  secondaryPoint,
  midBlend = 0.35,
  lookAheadX = 0,
  baseZoom = 1,
  beatZoomFrame,
  beatZoomBoost = 0,
  shakeStartFrame,
  shakePeakAmp = 0,
  handheldAmp = 2.2,
}: {
  readonly frame: number;
  readonly focusPoint: Vec2;
  readonly secondaryPoint?: Vec2;
  readonly midBlend?: number;
  readonly lookAheadX?: number;
  readonly baseZoom?: number;
  readonly beatZoomFrame?: number;
  readonly beatZoomBoost?: number;
  readonly shakeStartFrame?: number;
  readonly shakePeakAmp?: number;
  readonly handheldAmp?: number;
}): DynamicCameraState => {
  let targetX = focusPoint.x + lookAheadX;
  let targetY = focusPoint.y;

  if (secondaryPoint) {
    const midX = (focusPoint.x + secondaryPoint.x) * 0.5;
    const midY = (focusPoint.y + secondaryPoint.y) * 0.5;
    targetX = lerp(targetX, midX, midBlend);
    targetY = lerp(targetY, midY, midBlend);
  }

  // Subtle alive handheld drift (stickman-animation-studio)
  const driftX =
    (Math.sin(frame / 23) * 0.65 + Math.sin(frame / 11) * 0.35) * handheldAmp;
  const driftY = Math.cos(frame / 29) * handheldAmp * 0.7;

  // Beat zoom punch eased over 6 frames
  let zoom = baseZoom;
  if (beatZoomFrame !== undefined && frame >= beatZoomFrame && beatZoomBoost > 0) {
    const tZoom = Easing.out(Easing.cubic)(clamp((frame - beatZoomFrame) / 6, 0, 1));
    zoom *= 1 + beatZoomBoost * tZoom;
  }

  // Exponentially damped seeded impact shake
  let shakeX = 0;
  let shakeY = 0;
  if (
    shakeStartFrame !== undefined &&
    frame >= shakeStartFrame &&
    shakePeakAmp > 0
  ) {
    const elapsed = frame - shakeStartFrame;
    if (elapsed < 72) {
      const amp = shakePeakAmp * Math.exp(-elapsed * 0.085);
      shakeX = (random(`dyn-cam-sx-${frame}`) - 0.5) * 2 * amp;
      shakeY = (random(`dyn-cam-sy-${frame}`) - 0.5) * 2 * amp;
    }
  }

  return {
    focusX: targetX + driftX + shakeX,
    focusY: targetY + driftY + shakeY,
    zoom,
    shakeX,
    shakeY,
  };
};

/**
 * Weighted, asymmetric grounded combat idle stance:
 * Lead foot planted forward, rear support foot planted behind, 100% locked to floorY.
 */
export const createCombatIdlePose = ({
  hipX,
  floorY,
  facing = 1,
  leanDeg = 8,
  guardHigh = true,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly leanDeg?: number;
  readonly guardHigh?: boolean;
}): ActionPoseResult => {
  const leadFootX = hipX + facing * 34;
  const rearFootX = hipX - facing * 40;
  const hip: Vec2 = {x: hipX, y: floorY - 96};

  return {
    pose: {
      hip,
      torsoAngle: facing * leanDeg,
      headTilt: -facing * leanDeg * 0.45,
      leftHandTarget: {
        x: hip.x + facing * (guardHigh ? 34 : 22),
        y: hip.y - (guardHigh ? 56 : 42),
      },
      rightHandTarget: {
        x: hip.x - facing * (guardHigh ? 10 : 28),
        y: hip.y - (guardHigh ? 38 : 48),
      },
      leftFootTarget: {x: leadFootX, y: floorY},
      rightFootTarget: {x: rearFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing === 1 ? -1 : 1,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: leadFootX,
      rightPlantX: rearFootX,
    },
  };
};

/**
 * Low-duck / sidestep evasion dash pose:
 * Front knee bends sharply forward, torso dips low under incoming magic beam,
 * both bandage-wrapped forearms pull into tight protective boxing guard near chin.
 */
export const createDuckDodgePose = ({
  hipX,
  floorY,
  facing = 1,
  duck01 = 1,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly duck01?: number;
}): ActionPoseResult => {
  const d = clamp(duck01, 0, 1);
  const hip: Vec2 = {x: hipX, y: floorY - lerp(92, 68, d)};
  const frontFootX = hipX + facing * lerp(36, 48, d);
  const backFootX = hipX - facing * lerp(40, 56, d);

  return {
    pose: {
      hip,
      torsoAngle: facing * lerp(14, 42, d),
      headTilt: -facing * lerp(6, 18, d),
      leftHandTarget: {
        x: hip.x + facing * 34,
        y: hip.y - 42,
      },
      rightHandTarget: {
        x: hip.x + facing * 24,
        y: hip.y - 34,
      },
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

/**
 * Horizontal straight-aim magic cast pose (Leon):
 * Wand hand aims level horizontally at targetYOffset (shoulder/chest level)
 * while rear balance hand tucks neatly forward-down without poking past back silhouette.
 */
export const createHorizontalCastPose = ({
  hipX,
  floorY,
  facing = -1,
  cast01 = 1,
  targetYOffset = -190,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly cast01?: number;
  readonly targetYOffset?: number;
}): ActionPoseResult => {
  const c = clamp(cast01, 0, 1.05);
  const hip: Vec2 = {x: hipX, y: floorY - lerp(90, 94, clamp(c, 0, 1))};
  const frontFootX = hipX + facing * 34;
  const backFootX = hipX - facing * 38;

  return {
    pose: {
      hip,
      torsoAngle: facing * lerp(-10, 10, clamp(c, 0, 1)),
      headTilt: -facing * lerp(-8, 6, clamp(c, 0, 1)),
      leftHandTarget: {
        x: hip.x + facing * lerp(8, 22, clamp(c, 0, 1)),
        y: hip.y - lerp(34, 42, clamp(c, 0, 1)),
      },
      rightHandTarget: {
        x: hip.x + facing * lerp(-14, 66, c),
        y: lerp(hip.y - 46, floorY + targetYOffset, clamp(c, 0, 1)),
      },
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

/**
 * Grounded kneeling pose with both hands naturally holding a fallen exam card.
 */
export const createKneelHoldCardPose = ({
  hipX,
  floorY,
  facing = 1,
  trembleY = 0,
}: {
  readonly hipX: number;
  readonly floorY: number;
  readonly facing?: 1 | -1;
  readonly trembleY?: number;
}): ActionPoseResult => {
  const frontFootX = hipX - facing * 42;
  const backFootX = hipX - facing * 26;
  const hip: Vec2 = {x: hipX, y: floorY - 56 + trembleY};

  return {
    pose: {
      hip,
      torsoAngle: facing * 14,
      headTilt: facing * 8,
      leftHandTarget: {x: hip.x + facing * 34, y: floorY - 84 + trembleY * 0.6},
      rightHandTarget: {x: hip.x + facing * 40, y: floorY - 80 + trembleY * 0.6},
      leftFootTarget: {x: frontFootX, y: floorY},
      rightFootTarget: {x: backFootX, y: floorY},
      leftArmBend: facing,
      rightArmBend: facing,
      leftLegBend: facing === 1 ? -1 : 1,
      rightLegBend: facing === 1 ? -1 : 1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: frontFootX,
      rightPlantX: backFootX,
    },
  };
};

export const SNAPPY_TIMING = {
  anticipationFrames: 6,
  actionSnapFrames: 3,
  projectileChargeFrames: 2,
  projectileTravelFrames: 5,
  hitStopFrames: 4,
  bwImpactFrames: 2,
} as const;

export type PoseToPoseSnapResult = {
  readonly pose: StickmanPose;
  readonly footLock: FootLockResult;
  readonly anticipationAmount: number;
  readonly isSmearActive: boolean;
  readonly phase: 'anticipation' | 'snap' | 'hold';
};

/**
 * Calibrated 60fps Snappy 3-Phase Pose-to-Pose Snapping evaluator:
 * 1) Anticipation (6 frames): compress & wind up into anticPose
 * 2) Action Snap (max 3 frames): explosive Easing.out(Easing.exp) snap to climaxPose + 2-frame smear
 * 3) Hold & Settle (10-15+ frames): hold crisp climax silhouette with subtle micro-settle
 */
export const evaluatePoseToPoseSnap = ({
  frame,
  startFrame,
  anticFrames = SNAPPY_TIMING.anticipationFrames,
  snapFrames = SNAPPY_TIMING.actionSnapFrames,
  restPose,
  anticPose,
  climaxPose,
}: {
  readonly frame: number;
  readonly startFrame: number;
  readonly anticFrames?: number;
  readonly snapFrames?: number;
  readonly restPose: ActionPoseResult;
  readonly anticPose: ActionPoseResult;
  readonly climaxPose: ActionPoseResult;
}): PoseToPoseSnapResult => {
  const effectiveSnap = Math.min(SNAPPY_TIMING.actionSnapFrames, snapFrames);
  const local = Math.max(0, frame - startFrame);

  // Phase 1: Anticipation (6-8 frames)
  if (local < anticFrames) {
    const t = Easing.inOut(Easing.quad)(clamp(local / anticFrames, 0, 1));
    return {
      pose: {
        hip: lerpVec2(restPose.pose.hip, anticPose.pose.hip, t),
        torsoAngle: lerp(restPose.pose.torsoAngle, anticPose.pose.torsoAngle, t),
        headTilt: lerp(
          restPose.pose.headTilt ?? 0,
          anticPose.pose.headTilt ?? 0,
          t,
        ),
        leftHandTarget: lerpVec2(
          restPose.pose.leftHandTarget,
          anticPose.pose.leftHandTarget,
          t,
        ),
        rightHandTarget: lerpVec2(
          restPose.pose.rightHandTarget,
          anticPose.pose.rightHandTarget,
          t,
        ),
        leftFootTarget: lerpVec2(
          restPose.pose.leftFootTarget,
          anticPose.pose.leftFootTarget,
          t,
        ),
        rightFootTarget: lerpVec2(
          restPose.pose.rightFootTarget,
          anticPose.pose.rightFootTarget,
          t,
        ),
        leftArmBend: anticPose.pose.leftArmBend,
        rightArmBend: anticPose.pose.rightArmBend,
        leftLegBend: anticPose.pose.leftLegBend,
        rightLegBend: anticPose.pose.rightLegBend,
      },
      footLock: {
        left: anticPose.footLock.left,
        right: anticPose.footLock.right,
        leftPlantX: lerp(
          restPose.footLock.leftPlantX,
          anticPose.footLock.leftPlantX,
          t,
        ),
        rightPlantX: lerp(
          restPose.footLock.rightPlantX,
          anticPose.footLock.rightPlantX,
          t,
        ),
      },
      anticipationAmount: t,
      isSmearActive: false,
      phase: 'anticipation',
    };
  }

  // Phase 2: Action Snap (max 3 frames with Easing.out(Easing.exp))
  const snapLocal = local - anticFrames;
  if (snapLocal < effectiveSnap) {
    const t = Easing.out(Easing.exp)(clamp(snapLocal / effectiveSnap, 0, 1));
    return {
      pose: {
        hip: lerpVec2(anticPose.pose.hip, climaxPose.pose.hip, t),
        torsoAngle: lerp(
          anticPose.pose.torsoAngle,
          climaxPose.pose.torsoAngle,
          t,
        ),
        headTilt: lerp(
          anticPose.pose.headTilt ?? 0,
          climaxPose.pose.headTilt ?? 0,
          t,
        ),
        leftHandTarget: lerpVec2(
          anticPose.pose.leftHandTarget,
          climaxPose.pose.leftHandTarget,
          t,
        ),
        rightHandTarget: lerpVec2(
          anticPose.pose.rightHandTarget,
          climaxPose.pose.rightHandTarget,
          t,
        ),
        leftFootTarget: lerpVec2(
          anticPose.pose.leftFootTarget,
          climaxPose.pose.leftFootTarget,
          t,
        ),
        rightFootTarget: lerpVec2(
          anticPose.pose.rightFootTarget,
          climaxPose.pose.rightFootTarget,
          t,
        ),
        leftArmBend: climaxPose.pose.leftArmBend,
        rightArmBend: climaxPose.pose.rightArmBend,
        leftLegBend: climaxPose.pose.leftLegBend,
        rightLegBend: climaxPose.pose.rightLegBend,
      },
      footLock: {
        left: climaxPose.footLock.left,
        right: climaxPose.footLock.right,
        leftPlantX: lerp(
          anticPose.footLock.leftPlantX,
          climaxPose.footLock.leftPlantX,
          t,
        ),
        rightPlantX: lerp(
          anticPose.footLock.rightPlantX,
          climaxPose.footLock.rightPlantX,
          t,
        ),
      },
      anticipationAmount: 0,
      isSmearActive: snapLocal < 2,
      phase: 'snap',
    };
  }

  // Phase 3: Hold & Settle (10-15+ frames) with tiny 3-frame micro-settle
  const holdLocal = snapLocal - effectiveSnap;
  const settle =
    holdLocal < 4
      ? Math.sin((holdLocal / 4) * Math.PI) * 2.2
      : 0;

  return {
    pose: {
      ...climaxPose.pose,
      hip: {
        x: climaxPose.pose.hip.x + settle * 0.6,
        y: climaxPose.pose.hip.y + settle * 0.4,
      },
    },
    footLock: climaxPose.footLock,
    anticipationAmount: 0,
    isSmearActive: false,
    phase: 'hold',
  };
};
