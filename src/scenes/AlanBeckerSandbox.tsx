import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  computeDynamicCamera,
  createAnticipationPose,
  createCombatIdlePose,
  createDashPose,
  createDuckDodgePose,
  createParryPose,
  createRecoilPose,
  evaluatePoseToPoseSnap,
  SNAPPY_TIMING,
  type ActionPoseResult,
  type FootLockResult,
} from '../animations/fightChoreography';
import {CharacterCutout} from '../components/CharacterCutout';
import {ShatterBurst, SpeedLines} from '../components/EffectsLayer';
import {
  getAcademyFloorY,
  MagicAcademyStage,
} from '../components/MagicAcademyStage';
import {MagicCircle} from '../components/MagicCircle';
import {
  computeStickmanJoints,
  StickmanRig,
  type StickmanExpression,
  type StickmanPose,
} from '../components/StickmanRig';
import {clamp, lerp, lerpVec2} from '../utils/ik';

const HIT_FRAME = 480;
const HIT_STOP_END = HIT_FRAME + SNAPPY_TIMING.hitStopFrames; // 484 (4 full hit-stop frames: 480..483)
const BW_IMPACT_END = HIT_STOP_END + SNAPPY_TIMING.bwImpactFrames; // 486 (2 B&W frames: 484..485)

const getSandboxTiming = (rawFrame: number) => {
  let poseFrame = rawFrame;
  let isHitStop = false;

  if (rawFrame >= 360 && rawFrame < 450) {
    // 0.2x slow-motion during epic close-range clash
    poseFrame = 360 + (rawFrame - 360) * 0.2;
  } else if (rawFrame >= 450 && rawFrame < HIT_FRAME) {
    // Accelerate into exact HIT_FRAME
    poseFrame = 378 + (rawFrame - 450) * (102 / 30);
  } else if (rawFrame >= HIT_FRAME && rawFrame < HIT_STOP_END) {
    // 4 full frames frozen Hit-Stop before 2-frame B&W Impact Frame explodes
    poseFrame = HIT_FRAME;
    isHitStop = true;
  } else if (rawFrame >= HIT_STOP_END) {
    poseFrame = HIT_FRAME + (rawFrame - HIT_STOP_END);
  }

  return {
    rawFrame,
    poseFrame,
    isHitStop,
    // 2-frame B&W impact right AFTER the 4-frame Hit-Stop (484, 485)
    isBWImpact: rawFrame >= HIT_STOP_END && rawFrame < BW_IMPACT_END,
    shatterElapsed: rawFrame - HIT_STOP_END,
  };
};

type ActorSandboxState = {
  readonly pose: StickmanPose;
  readonly footLock: FootLockResult;
  readonly facing: 1 | -1;
  readonly anticipationAmount: number;
  readonly isSmearActive: boolean;
  readonly headExpression: StickmanExpression;
  readonly wandAngleDeg?: number;
};

const getRakaSandboxState = (
  pf: number,
  floorY: number,
): ActorSandboxState => {
  const idleStart = createCombatIdlePose({
    hipX: 90,
    floorY,
    facing: 1,
    leanDeg: 8,
    guardHigh: true,
  });

  // 0..180: Grounded combat stance on left side of Wide Arena
  if (pf < 180) {
    return {
      ...idleStart,
      facing: 1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: 'calm',
    };
  }

  // 180..189: 6f Anticipation -> 3f Expo Action Snap Low-Duck Dodge Dash under Shot #1
  const antic1 = createAnticipationPose({
    hipX: 90,
    floorY,
    facing: 1,
    charge01: 1,
  });
  const dodgePeak = createDuckDodgePose({
    hipX: 214,
    floorY,
    facing: 1,
    duck01: 1,
  });
  const dash1Hold = createCombatIdlePose({
    hipX: 222,
    floorY,
    facing: 1,
    leanDeg: 14,
    guardHigh: true,
  });

  if (pf < 189) {
    const snap1 = evaluatePoseToPoseSnap({
      frame: pf,
      startFrame: 180,
      anticFrames: SNAPPY_TIMING.anticipationFrames,
      snapFrames: SNAPPY_TIMING.actionSnapFrames,
      restPose: idleStart,
      anticPose: antic1,
      climaxPose: dodgePeak,
    });
    return {...snap1, facing: 1, headExpression: 'glare'};
  }

  if (pf < 280) {
    const settleT = Easing.out(Easing.cubic)(clamp((pf - 189) / 8, 0, 1));
    return {
      pose: {
        hip: lerpVec2(dodgePeak.pose.hip, dash1Hold.pose.hip, settleT),
        torsoAngle: lerp(
          dodgePeak.pose.torsoAngle,
          dash1Hold.pose.torsoAngle,
          settleT,
        ),
        headTilt: lerp(
          dodgePeak.pose.headTilt ?? 0,
          dash1Hold.pose.headTilt ?? 0,
          settleT,
        ),
        leftHandTarget: lerpVec2(
          dodgePeak.pose.leftHandTarget,
          dash1Hold.pose.leftHandTarget,
          settleT,
        ),
        rightHandTarget: lerpVec2(
          dodgePeak.pose.rightHandTarget,
          dash1Hold.pose.rightHandTarget,
          settleT,
        ),
        leftFootTarget: dash1Hold.pose.leftFootTarget,
        rightFootTarget: dash1Hold.pose.rightFootTarget,
        leftArmBend: dash1Hold.pose.leftArmBend,
        rightArmBend: dash1Hold.pose.rightArmBend,
        leftLegBend: dash1Hold.pose.leftLegBend,
        rightLegBend: dash1Hold.pose.rightLegBend,
      },
      footLock: dash1Hold.footLock,
      facing: 1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: 'glare',
    };
  }

  // 280..289: 6f Anticipation -> 3f Blitz Dash #2 closing into clash range
  const antic2 = createAnticipationPose({
    hipX: 222,
    floorY,
    facing: 1,
    charge01: 1,
  });
  const dash2Peak = createDashPose({
    hipX: 306,
    floorY,
    facing: 1,
    intensity01: 1,
    leanDeg: 40,
  });
  const dash2Hold = createCombatIdlePose({
    hipX: 312,
    floorY,
    facing: 1,
    leanDeg: 14,
    guardHigh: true,
  });

  if (pf < 289) {
    const snap2 = evaluatePoseToPoseSnap({
      frame: pf,
      startFrame: 280,
      anticFrames: SNAPPY_TIMING.anticipationFrames,
      snapFrames: SNAPPY_TIMING.actionSnapFrames,
      restPose: dash1Hold,
      anticPose: antic2,
      climaxPose: dash2Peak,
    });
    return {...snap2, facing: 1, headExpression: 'glare'};
  }

  if (pf < 360) {
    const settleT = Easing.out(Easing.cubic)(clamp((pf - 289) / 5, 0, 1));
    return {
      pose: {
        hip: lerpVec2(dash2Peak.pose.hip, dash2Hold.pose.hip, settleT),
        torsoAngle: lerp(
          dash2Peak.pose.torsoAngle,
          dash2Hold.pose.torsoAngle,
          settleT,
        ),
        headTilt: lerp(
          dash2Peak.pose.headTilt ?? 0,
          dash2Hold.pose.headTilt ?? 0,
          settleT,
        ),
        leftHandTarget: lerpVec2(
          dash2Peak.pose.leftHandTarget,
          dash2Hold.pose.leftHandTarget,
          settleT,
        ),
        rightHandTarget: lerpVec2(
          dash2Peak.pose.rightHandTarget,
          dash2Hold.pose.rightHandTarget,
          settleT,
        ),
        leftFootTarget: dash2Hold.pose.leftFootTarget,
        rightFootTarget: dash2Hold.pose.rightFootTarget,
        leftArmBend: dash2Hold.pose.leftArmBend,
        rightArmBend: dash2Hold.pose.rightArmBend,
        leftLegBend: dash2Hold.pose.leftLegBend,
        rightLegBend: dash2Hold.pose.rightLegBend,
      },
      footLock: dash2Hold.footLock,
      facing: 1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: 'glare',
    };
  }

  // 360..480: Slow-Mo Coil -> max 3f Action Snap (477..480) driving right fist to block Shot #2
  const punchCoil = createAnticipationPose({
    hipX: 312,
    floorY,
    facing: 1,
    charge01: 0.96,
  });
  const punchImpact: ActionPoseResult = {
    pose: {
      hip: {x: 326, y: floorY - 84},
      torsoAngle: 34,
      headTilt: -16,
      leftHandTarget: {x: 304, y: floorY - 122},
      rightHandTarget: {x: 398, y: floorY - 126},
      leftFootTarget: {x: 364, y: floorY},
      rightFootTarget: {x: 268, y: floorY},
      leftArmBend: -1,
      rightArmBend: 1,
      leftLegBend: -1,
      rightLegBend: -1,
    },
    footLock: {
      left: true,
      right: true,
      leftPlantX: 364,
      rightPlantX: 268,
    },
  };

  if (pf < 477) {
    const coilT = Easing.out(Easing.cubic)(clamp((pf - 360) / 36, 0, 1));
    return {
      pose: {
        hip: lerpVec2(dash2Hold.pose.hip, punchCoil.pose.hip, coilT),
        torsoAngle: lerp(
          dash2Hold.pose.torsoAngle,
          punchCoil.pose.torsoAngle,
          coilT,
        ),
        headTilt: lerp(
          dash2Hold.pose.headTilt ?? 0,
          punchCoil.pose.headTilt ?? 0,
          coilT,
        ),
        leftHandTarget: lerpVec2(
          dash2Hold.pose.leftHandTarget,
          punchCoil.pose.leftHandTarget,
          coilT,
        ),
        rightHandTarget: lerpVec2(
          dash2Hold.pose.rightHandTarget,
          punchCoil.pose.rightHandTarget,
          coilT,
        ),
        leftFootTarget: punchCoil.pose.leftFootTarget,
        rightFootTarget: punchCoil.pose.rightFootTarget,
        leftArmBend: punchCoil.pose.leftArmBend,
        rightArmBend: punchCoil.pose.rightArmBend,
        leftLegBend: punchCoil.pose.leftLegBend,
        rightLegBend: punchCoil.pose.rightLegBend,
      },
      footLock: punchCoil.footLock,
      facing: 1,
      anticipationAmount: coilT,
      isSmearActive: false,
      headExpression: 'glare',
    };
  }

  // Max 3-frame Action Snap (477..480) via Easing.out(Easing.exp)
  if (pf <= HIT_FRAME) {
    const snapT = Easing.out(Easing.exp)(
      clamp((pf - 477) / SNAPPY_TIMING.actionSnapFrames, 0, 1),
    );
    return {
      pose: {
        hip: lerpVec2(punchCoil.pose.hip, punchImpact.pose.hip, snapT),
        torsoAngle: lerp(
          punchCoil.pose.torsoAngle,
          punchImpact.pose.torsoAngle,
          snapT,
        ),
        headTilt: lerp(
          punchCoil.pose.headTilt ?? 0,
          punchImpact.pose.headTilt ?? 0,
          snapT,
        ),
        leftHandTarget: lerpVec2(
          punchCoil.pose.leftHandTarget,
          punchImpact.pose.leftHandTarget,
          snapT,
        ),
        rightHandTarget: lerpVec2(
          punchCoil.pose.rightHandTarget,
          punchImpact.pose.rightHandTarget,
          snapT,
        ),
        leftFootTarget: lerpVec2(
          punchCoil.pose.leftFootTarget,
          punchImpact.pose.leftFootTarget,
          snapT,
        ),
        rightFootTarget: lerpVec2(
          punchCoil.pose.rightFootTarget,
          punchImpact.pose.rightFootTarget,
          snapT,
        ),
        leftArmBend: punchImpact.pose.leftArmBend,
        rightArmBend: punchImpact.pose.rightArmBend,
        leftLegBend: punchImpact.pose.leftLegBend,
        rightLegBend: punchImpact.pose.rightLegBend,
      },
      footLock: {
        left: true,
        right: true,
        leftPlantX: lerp(punchCoil.footLock.leftPlantX, 364, snapT),
        rightPlantX: lerp(punchCoil.footLock.rightPlantX, 268, snapT),
      },
      facing: 1,
      anticipationAmount: 0,
      isSmearActive: pf >= 477 && pf < 480,
      headExpression: 'angry',
    };
  }

  // Post Hit-Stop Hold & Settle
  const finishHold = createParryPose({
    hipX: 328,
    floorY,
    facing: 1,
    block01: 0.42,
  });
  const recT = Easing.out(Easing.cubic)(clamp((pf - HIT_FRAME) / 14, 0, 1));
  return {
    pose: {
      hip: lerpVec2(punchImpact.pose.hip, finishHold.pose.hip, recT),
      torsoAngle: lerp(
        punchImpact.pose.torsoAngle,
        finishHold.pose.torsoAngle,
        recT,
      ),
      headTilt: lerp(
        punchImpact.pose.headTilt ?? 0,
        finishHold.pose.headTilt ?? 0,
        recT,
      ),
      leftHandTarget: lerpVec2(
        punchImpact.pose.leftHandTarget,
        finishHold.pose.leftHandTarget,
        recT,
      ),
      rightHandTarget: lerpVec2(
        punchImpact.pose.rightHandTarget,
        finishHold.pose.rightHandTarget,
        recT,
      ),
      leftFootTarget: finishHold.pose.leftFootTarget,
      rightFootTarget: finishHold.pose.rightFootTarget,
      leftArmBend: finishHold.pose.leftArmBend,
      rightArmBend: finishHold.pose.rightArmBend,
      leftLegBend: finishHold.pose.leftLegBend,
      rightLegBend: finishHold.pose.rightLegBend,
    },
    footLock: finishHold.footLock,
    facing: 1,
    anticipationAmount: 0,
    isSmearActive: false,
    headExpression: 'glare',
  };
};

const getLeonSandboxState = (
  pf: number,
  floorY: number,
): ActorSandboxState => {
  const idleStart = createCombatIdlePose({
    hipX: 452,
    floorY,
    facing: -1,
    leanDeg: 6,
    guardHigh: false,
  });

  if (pf < 138) {
    return {
      ...idleStart,
      facing: -1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: 'smirk',
    };
  }

  // Shot #1: 6f Anticipation (138..144) -> Hold (144..179) -> 3f Snap (179..182)
  // Lean forward 12 deg, rear left hand balanced behind, right hand aims crystal wand horizontally left
  const windupPose1: ActionPoseResult = {
    pose: {
      hip: {x: 460, y: floorY - 88},
      torsoAngle: 10,
      headTilt: -8,
      leftHandTarget: {x: 502, y: floorY - 126},
      rightHandTarget: {x: 436, y: floorY - 134},
      leftFootTarget: {x: 416, y: floorY},
      rightFootTarget: {x: 492, y: floorY},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    },
    footLock: {left: true, right: true, leftPlantX: 416, rightPlantX: 492},
  };
  const snapBlast1: ActionPoseResult = {
    pose: {
      hip: {x: 448, y: floorY - 94},
      torsoAngle: -12,
      headTilt: 8,
      leftHandTarget: {x: 494, y: floorY - 118},
      rightHandTarget: {x: 392, y: floorY - 110},
      leftFootTarget: {x: 414, y: floorY},
      rightFootTarget: {x: 492, y: floorY},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    },
    footLock: {left: true, right: true, leftPlantX: 414, rightPlantX: 492},
  };

  if (pf < 179) {
    const drawT = Easing.out(Easing.quad)(
      clamp((pf - 138) / SNAPPY_TIMING.anticipationFrames, 0, 1),
    );
    return {
      pose: {
        hip: lerpVec2(idleStart.pose.hip, windupPose1.pose.hip, drawT),
        torsoAngle: lerp(
          idleStart.pose.torsoAngle,
          windupPose1.pose.torsoAngle,
          drawT,
        ),
        headTilt: lerp(
          idleStart.pose.headTilt ?? 0,
          windupPose1.pose.headTilt ?? 0,
          drawT,
        ),
        leftHandTarget: lerpVec2(
          idleStart.pose.leftHandTarget,
          windupPose1.pose.leftHandTarget,
          drawT,
        ),
        rightHandTarget: lerpVec2(
          idleStart.pose.rightHandTarget,
          windupPose1.pose.rightHandTarget,
          drawT,
        ),
        leftFootTarget: windupPose1.pose.leftFootTarget,
        rightFootTarget: windupPose1.pose.rightFootTarget,
        leftArmBend: windupPose1.pose.leftArmBend,
        rightArmBend: windupPose1.pose.rightArmBend,
        leftLegBend: windupPose1.pose.leftLegBend,
        rightLegBend: windupPose1.pose.rightLegBend,
      },
      footLock: windupPose1.footLock,
      facing: -1,
      anticipationAmount: drawT * 0.85,
      isSmearActive: false,
      headExpression: 'angry',
    };
  }

  // Max 3-frame Action Snap (179..182)
  if (pf < 182) {
    const snapT = Easing.out(Easing.exp)(
      clamp((pf - 179) / SNAPPY_TIMING.actionSnapFrames, 0, 1),
    );
    return {
      pose: {
        hip: lerpVec2(windupPose1.pose.hip, snapBlast1.pose.hip, snapT),
        torsoAngle: lerp(
          windupPose1.pose.torsoAngle,
          snapBlast1.pose.torsoAngle,
          snapT,
        ),
        headTilt: lerp(
          windupPose1.pose.headTilt ?? 0,
          snapBlast1.pose.headTilt ?? 0,
          snapT,
        ),
        leftHandTarget: lerpVec2(
          windupPose1.pose.leftHandTarget,
          snapBlast1.pose.leftHandTarget,
          snapT,
        ),
        rightHandTarget: lerpVec2(
          windupPose1.pose.rightHandTarget,
          snapBlast1.pose.rightHandTarget,
          snapT,
        ),
        leftFootTarget: snapBlast1.pose.leftFootTarget,
        rightFootTarget: snapBlast1.pose.rightFootTarget,
        leftArmBend: snapBlast1.pose.leftArmBend,
        rightArmBend: snapBlast1.pose.rightArmBend,
        leftLegBend: snapBlast1.pose.leftLegBend,
        rightLegBend: snapBlast1.pose.rightLegBend,
      },
      footLock: snapBlast1.footLock,
      facing: -1,
      anticipationAmount: 0,
      isSmearActive: pf < 181,
      headExpression: 'angry',
    };
  }

  // Shot #1 recoil & hold (182..250)
  if (pf < 250) {
    const rec = Easing.out(Easing.cubic)(clamp((pf - 182) / 6, 0, 1));
    const settle = Easing.out(Easing.quad)(clamp((pf - 188) / 14, 0, 1));
    const recoilPush = rec * 12 - settle * 4;
    return {
      pose: {
        ...snapBlast1.pose,
        hip: {
          x: snapBlast1.pose.hip.x + recoilPush,
          y: snapBlast1.pose.hip.y + rec * 3,
        },
        torsoAngle: snapBlast1.pose.torsoAngle + rec * 7 - settle * 3,
        rightHandTarget: {
          x: snapBlast1.pose.rightHandTarget.x + recoilPush * 0.7,
          y: snapBlast1.pose.rightHandTarget.y - rec * 4,
        },
      },
      footLock: snapBlast1.footLock,
      facing: -1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: 'angry',
    };
  }

  // Shot #2 (Point-blank into Slow-Mo): 6f Anticipation (250..256) -> 3f Snap (350..353)
  const braceHold: ActionPoseResult = {
    pose: {
      hip: {x: 496, y: floorY - 94},
      torsoAngle: -12,
      headTilt: 8,
      leftHandTarget: {x: 540, y: floorY - 116},
      rightHandTarget: {x: 446, y: floorY - 112},
      leftFootTarget: {x: 460, y: floorY},
      rightFootTarget: {x: 536, y: floorY},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    },
    footLock: {left: true, right: true, leftPlantX: 460, rightPlantX: 536},
  };

  if (pf < 350) {
    const draw2 = Easing.out(Easing.quad)(
      clamp((pf - 250) / SNAPPY_TIMING.anticipationFrames, 0, 1),
    );
    return {
      pose: {
        hip: lerpVec2(braceHold.pose.hip, windupPose1.pose.hip, draw2),
        torsoAngle: lerp(
          braceHold.pose.torsoAngle,
          windupPose1.pose.torsoAngle,
          draw2,
        ),
        headTilt: lerp(
          braceHold.pose.headTilt ?? 0,
          windupPose1.pose.headTilt ?? 0,
          draw2,
        ),
        leftHandTarget: lerpVec2(
          braceHold.pose.leftHandTarget,
          windupPose1.pose.leftHandTarget,
          draw2,
        ),
        rightHandTarget: lerpVec2(
          braceHold.pose.rightHandTarget,
          windupPose1.pose.rightHandTarget,
          draw2,
        ),
        leftFootTarget: braceHold.pose.leftFootTarget,
        rightFootTarget: braceHold.pose.rightFootTarget,
        leftArmBend: windupPose1.pose.leftArmBend,
        rightArmBend: windupPose1.pose.rightArmBend,
        leftLegBend: braceHold.pose.leftLegBend,
        rightLegBend: braceHold.pose.rightLegBend,
      },
      footLock: braceHold.footLock,
      facing: -1,
      anticipationAmount: draw2 * 0.85,
      isSmearActive: false,
      headExpression: 'angry',
    };
  }

  // Max 3-frame Action Snap (350..353)
  if (pf < 353) {
    const snap2 = Easing.out(Easing.exp)(
      clamp((pf - 350) / SNAPPY_TIMING.actionSnapFrames, 0, 1),
    );
    return {
      pose: {
        hip: lerpVec2(windupPose1.pose.hip, braceHold.pose.hip, snap2),
        torsoAngle: lerp(
          windupPose1.pose.torsoAngle,
          braceHold.pose.torsoAngle,
          snap2,
        ),
        headTilt: lerp(
          windupPose1.pose.headTilt ?? 0,
          braceHold.pose.headTilt ?? 0,
          snap2,
        ),
        leftHandTarget: lerpVec2(
          windupPose1.pose.leftHandTarget,
          braceHold.pose.leftHandTarget,
          snap2,
        ),
        rightHandTarget: lerpVec2(
          windupPose1.pose.rightHandTarget,
          braceHold.pose.rightHandTarget,
          snap2,
        ),
        leftFootTarget: braceHold.pose.leftFootTarget,
        rightFootTarget: braceHold.pose.rightFootTarget,
        leftArmBend: braceHold.pose.leftArmBend,
        rightArmBend: braceHold.pose.rightArmBend,
        leftLegBend: braceHold.pose.leftLegBend,
        rightLegBend: braceHold.pose.rightLegBend,
      },
      footLock: braceHold.footLock,
      facing: -1,
      anticipationAmount: 0,
      isSmearActive: pf < 352,
      headExpression: 'angry',
    };
  }

  if (pf <= HIT_FRAME) {
    const rec2 = Easing.out(Easing.cubic)(clamp((pf - 353) / 7, 0, 1));
    return {
      pose: {
        ...braceHold.pose,
        hip: {x: braceHold.pose.hip.x + rec2 * 8, y: braceHold.pose.hip.y},
      },
      footLock: braceHold.footLock,
      facing: -1,
      anticipationAmount: 0,
      isSmearActive: false,
      headExpression: pf >= 450 ? 'shock' : 'angry',
    };
  }

  // Post-impact knockback recoil (shocked expression)
  const kb = Easing.out(Easing.cubic)(clamp((pf - HIT_FRAME) / 14, 0, 1));
  const recoil = createRecoilPose({
    hipX: lerp(492, 540, kb),
    floorY,
    facing: -1,
    recoil01: clamp(Math.sin(kb * Math.PI * 0.72) * 1.15, 0.25, 1),
  });
  return {
    pose: recoil.pose,
    footLock: recoil.footLock,
    facing: -1,
    anticipationAmount: 0,
    isSmearActive: false,
    headExpression: 'shock',
  };
};

/**
 * Alan Becker-style 10s (600f @ 60fps) combat sandbox with calibrated snappy timings
 * and 100% IK-computed exact hit-point trajectory locking.
 */
export const AlanBeckerSandbox: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const floorY = getAcademyFloorY(height);
  const scale = Math.min(width / 540, height / 960);
  const worldFloorY = floorY / scale;

  const timing = getSandboxTiming(frame);
  const pf = timing.poseFrame;

  const raka = getRakaSandboxState(pf, worldFloorY);
  const rakaPrev = getRakaSandboxState(Math.max(0, pf - 1), worldFloorY);
  const leon = getLeonSandboxState(pf, worldFloorY);

  // EXACT KINEMATIC COORDINATE LOCK:
  // 1) Raka's exact right palm/fist coordinate at impact (torso + shoulder + 2-bone IK)
  const rakaHitState = getRakaSandboxState(HIT_FRAME, worldFloorY);
  const rakaHitJoints = computeStickmanJoints({
    pose: rakaHitState.pose,
    character: 'raka',
    facing: rakaHitState.facing,
    floorY: worldFloorY,
    footLock: rakaHitState.footLock,
    animFrame: HIT_FRAME,
    disableBreathing: true,
  });
  const exactHitPoint = rakaHitJoints.rightArm.end;

  // Live palm coordinate for post-impact rising smoke clinging to Raka's hand
  const rakaLiveJoints = computeStickmanJoints({
    pose: raka.pose,
    character: 'raka',
    facing: raka.facing,
    floorY: worldFloorY,
    footLock: raka.footLock,
    animFrame: pf,
    disableBreathing: timing.isHitStop || pf >= HIT_FRAME,
  });
  const liveSmokeOrigin = rakaLiveJoints.rightArm.end;

  // 2) Leon's exact PNG wand crystal tip coordinates at Shot #1 (182) and Shot #2 (353)
  const leonShot1State = getLeonSandboxState(182, worldFloorY);
  const leonWandTip1 = computeStickmanJoints({
    pose: leonShot1State.pose,
    character: 'leon',
    facing: -1,
    floorY: worldFloorY,
    footLock: leonShot1State.footLock,
    animFrame: 182,
    wandHand: 'right',
    disableBreathing: true,
  }).wandTip;

  const leonShot2State = getLeonSandboxState(353, worldFloorY);
  const leonWandTip2 = computeStickmanJoints({
    pose: leonShot2State.pose,
    character: 'leon',
    facing: -1,
    floorY: worldFloorY,
    footLock: leonShot2State.footLock,
    animFrame: 353,
    wandHand: 'right',
    disableBreathing: true,
  }).wandTip;

  // Shot #1 flies at head/chest height (passing clean over Raka's low-duck dash!)
  const shot1Target = {x: 78, y: worldFloorY - 146};

  const rakaVelX = raka.pose.hip.x - rakaPrev.pose.hip.x;

  // Magic circles: Shot #1 (144..205) & Shot #2 / Counter Core (254..484)
  const rune1Scale =
    pf >= 144 && pf < 205
      ? spring({
          frame: Math.max(0, pf - 144),
          fps,
          config: {damping: 12, stiffness: 320, mass: 0.5},
        })
      : 0;
  const rune2Scale =
    pf >= 254 && pf < HIT_FRAME
      ? spring({
          frame: Math.max(0, pf - 254),
          fps,
          config: {damping: 12, stiffness: 300, mass: 0.55},
        })
      : 0;

  // Shot #1 Projectile Timing:
  // Charge 2 frames at leonWandTip1 (182..184), then travel 5 frames (184..189)
  const shot1Charge = pf >= 182 && pf < 184;
  const shot1Travel = pf >= 184 && pf <= 192;
  const shot1T = clamp((pf - 184) / SNAPPY_TIMING.projectileTravelFrames, 0, 1.3);

  // Shot #2 Projectile Timing (feeds into 0.2x slow-mo clash & freezes 4f on exactHitPoint during Hit-Stop)
  const shot2Charge = pf >= 353 && pf < 355;
  const shot2Travel = pf >= 355 && pf <= HIT_FRAME;
  const shot2T = clamp((pf - 355) / (HIT_FRAME - 355), 0, 1);

  // Wide Arena Action Framing: Wide Shot (0.65) -> follow evade/dash (0.70) -> Climax Zoom In (1.05)
  const baseZoom = interpolate(
    frame,
    [0, 175, 290, 360, 456, HIT_STOP_END, 515, 599],
    [0.65, 0.65, 0.68, 0.72, 0.9, 1.05, 0.92, 0.76],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const midBlend = interpolate(
    frame,
    [0, 180, 320, 480],
    [0.5, 0.48, 0.5, 0.62],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  const computeKick = (trigger: number) => {
    const el = frame - trigger;
    if (el < 0 || el > 14) {
      return {x: 0, y: 0, zoom: 0};
    }
    const env = Math.exp(-el * 0.24);
    return {
      x: (random(`kick-x-${frame}-${trigger}`) - 0.5) * 18 * env - 6 * env,
      y: (random(`kick-y-${frame}-${trigger}`) - 0.5) * 14 * env,
      zoom: 0.055 * env,
    };
  };
  const kick1 = computeKick(182);
  const kick2 = computeKick(353);

  const cam = computeDynamicCamera({
    frame,
    focusPoint: {x: raka.pose.hip.x, y: raka.pose.hip.y - 36},
    secondaryPoint: {x: leon.pose.hip.x, y: leon.pose.hip.y - 36},
    midBlend,
    lookAheadX: rakaVelX * 1.8 + kick1.x + kick2.x,
    baseZoom: baseZoom + kick1.zoom + kick2.zoom,
    beatZoomFrame: HIT_STOP_END,
    beatZoomBoost: 0.09,
    shakeStartFrame: HIT_STOP_END,
    shakePeakAmp: 26,
    handheldAmp: 1.4,
  });

  const stagePanX = (270 - cam.focusX) * scale;
  const stagePanY = cam.shakeY * 0.6;

  const rimFlash1 =
    frame >= 182 && frame < 189 ? Math.max(0, 1 - (frame - 182) / 7) * 0.52 : 0;
  const rimFlash2 =
    frame >= 353 && frame < 360 ? Math.max(0, 1 - (frame - 353) / 7) * 0.58 : 0;
  const blueRimFlashOpacity = Math.max(rimFlash1, rimFlash2);

  const isRakaDash =
    !timing.isHitStop &&
    ((pf >= 186 && pf < 194) ||
      (pf >= 286 && pf < 294) ||
      (pf >= 477 && pf < HIT_FRAME));

  const windRingTriggers = [
    {frame: 186, x: 90},
    {frame: 286, x: 222},
  ];

  // 1-second diagonal flash cut-in from public/karakter/Raka.jpg (390..450)
  const showCutIn = frame >= 390 && frame <= 450;
  const cutInLocal = frame - 390;
  const cutInEnter = spring({
    frame: cutInLocal,
    fps,
    config: {damping: 13, stiffness: 220, mass: 0.7},
  });
  const cutInExit =
    cutInLocal > 50
      ? spring({
          frame: cutInLocal - 50,
          fps,
          config: {damping: 14, stiffness: 240, mass: 0.6},
        })
      : 0;
  const cutInSlide = lerp(-1080, 0, cutInEnter) + lerp(0, 1080, cutInExit);
  const cutInZoom = interpolate(cutInLocal, [0, 60], [1.04, 1.18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sampleFrame = (lag: number) =>
    timing.isHitStop ? pf : clamp(pf - lag, 0, 600);
  const rakaSampler = (lag: number) =>
    getRakaSandboxState(sampleFrame(lag), worldFloorY).pose;
  const leonSampler = (lag: number) =>
    getLeonSandboxState(sampleFrame(lag), worldFloorY).pose;

  const renderFighters = (isReflection: boolean) => (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <g
        transform={`translate(${width / 2}, ${floorY}) scale(${cam.zoom}) translate(${-cam.focusX * scale}, ${(-worldFloorY + cam.shakeY * 0.35) * scale}) scale(${scale})`}
      >
        {/* 4–5 afterimage trails strictly during Raka's 3-frame lightning dashes */}
        {!isReflection && isRakaDash
          ? [1.2, 2.4, 3.6, 4.8, 6.0].map((lag, idx) => {
              const pastPf = Math.max(0, pf - lag);
              const past = getRakaSandboxState(pastPf, worldFloorY);
              return (
                <StickmanRig
                  key={lag}
                  id={`ab-raka-trail-${idx}`}
                  character="raka"
                  headExpression={past.headExpression}
                  facing={past.facing}
                  pose={past.pose}
                  floorY={worldFloorY}
                  footLock={past.footLock}
                  opacity={0.32 - idx * 0.054}
                  showBadge={false}
                  animFrame={pastPf}
                />
              );
            })
          : null}

        {/* Leon stickman */}
        <StickmanRig
          id={isReflection ? 'ab-leon-refl' : 'ab-leon'}
          character="leon"
          headExpression={leon.headExpression}
          facing={-1}
          wandHand="right"
          wandAngleDeg={leon.wandAngleDeg}
          pose={leon.pose}
          poseSampler={leonSampler}
          floorY={worldFloorY}
          footLock={leon.footLock}
          anticipationAmount={leon.anticipationAmount}
          animFrame={pf}
          disableVelocityStretch={timing.isHitStop}
          appearance={
            timing.isBWImpact && !isReflection
              ? {
                  strokeColor: frame === HIT_STOP_END ? '#ffffff' : '#000000',
                  headFill: frame === HIT_STOP_END ? '#ffffff' : '#000000',
                  auraColor: undefined,
                }
              : undefined
          }
        />

        {/* Raka stickman */}
        <StickmanRig
          id={isReflection ? 'ab-raka-refl' : 'ab-raka'}
          character="raka"
          headExpression={raka.headExpression}
          facing={raka.facing}
          pose={raka.pose}
          poseSampler={rakaSampler}
          floorY={worldFloorY}
          footLock={raka.footLock}
          anticipationAmount={raka.anticipationAmount}
          animFrame={pf}
          kineticIntensity={isRakaDash ? 0.95 : 0}
          disableVelocityStretch={timing.isHitStop || (pf >= 477 && pf <= 486)}
          appearance={
            timing.isBWImpact && !isReflection
              ? {
                  strokeColor: frame === HIT_STOP_END ? '#ffffff' : '#000000',
                  headFill: frame === HIT_STOP_END ? '#ffffff' : '#000000',
                  badgeFill: frame === HIT_STOP_END ? '#ffffff' : '#000000',
                  badgeTextColor: frame === HIT_STOP_END ? '#000000' : '#ffffff',
                }
              : undefined
          }
        />

        {!isReflection ? (
          <>
            {/* Magic circles locked to exact Leon wand tip */}
            {rune1Scale > 0.02 && pf < 205 ? (
              <MagicCircle
                center={leonWandTip1}
                radius={54}
                scale={clamp(rune1Scale, 0, 1.1)}
                opacity={pf < 188 ? 0.96 : clamp(1 - (pf - 188) / 17, 0, 1)}
                rotationDeg={pf * 8.5}
                chargeIntensity={1.35}
                damageStage={0}
                color="#00D4FF"
              />
            ) : null}

            {rune2Scale > 0.02 && pf < HIT_FRAME ? (
              <MagicCircle
                center={leonWandTip2}
                radius={58}
                scale={clamp(rune2Scale, 0, 1.2)}
                opacity={0.96}
                rotationDeg={pf * 9.5}
                chargeIntensity={1.45}
                damageStage={0}
                color="#00D4FF"
              />
            ) : null}

            {/* Wand-tip Shockwave Rings at exact leonWandTip1 & leonWandTip2 */}
            {[
              {start: 182, origin: leonWandTip1},
              {start: 353, origin: leonWandTip2},
            ].map((sw, idx) => {
              const el = pf - sw.start;
              if (el < 0 || el > 20) {
                return null;
              }
              const prog = el / 20;
              return (
                <ellipse
                  key={idx}
                  cx={sw.origin.x}
                  cy={sw.origin.y}
                  rx={12 + prog * 64}
                  ry={22 + prog * 105}
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth={Math.max(1.5, 7 * (1 - prog))}
                  opacity={(1 - prog) * 0.92}
                />
              );
            })}

            {/* Shot #1: 2f charge at leonWandTip1, then 5f travel toward shot1Target */}
            {shot1Charge ? (
              <g transform={`translate(${leonWandTip1.x}, ${leonWandTip1.y})`}>
                <circle r={22} fill="#00D4FF" opacity={0.65} />
                <circle r={12} fill="#ffffff" />
              </g>
            ) : null}
            {shot1Travel ? (
              <g
                transform={`translate(${lerp(leonWandTip1.x, shot1Target.x, shot1T)}, ${lerp(leonWandTip1.y, shot1Target.y, shot1T)})`}
              >
                <ellipse rx={44} ry={14} fill="#00D4FF" opacity={0.5} />
                <ellipse rx={26} ry={8} fill="#bae6fd" opacity={0.9} />
                <ellipse rx={13} ry={4.5} fill="#ffffff" />
              </g>
            ) : null}

            {/* Shot #2: 2f charge at leonWandTip2, then travels 100% into exactHitPoint (Raka's palm!) */}
            {shot2Charge ? (
              <g transform={`translate(${leonWandTip2.x}, ${leonWandTip2.y})`}>
                <circle r={26} fill="#00D4FF" opacity={0.7} />
                <circle r={14} fill="#ffffff" />
              </g>
            ) : null}
            {shot2Travel ? (
              <g
                transform={`translate(${lerp(leonWandTip2.x, exactHitPoint.x, shot2T)}, ${lerp(leonWandTip2.y, exactHitPoint.y, shot2T)})`}
              >
                <ellipse rx={36} ry={18} fill="#00D4FF" opacity={0.48} />
                <ellipse rx={22} ry={11} fill="#bae6fd" opacity={0.92} />
                <ellipse rx={11} ry={5.5} fill="#ffffff" />
              </g>
            ) : null}

            {/* Sonic wind rings at dash push-off points */}
            {windRingTriggers.map((wr, idx) => {
              const el = pf - wr.frame;
              if (el < 0 || el > 22) {
                return null;
              }
              const prog = el / 22;
              return (
                <ellipse
                  key={idx}
                  cx={wr.x}
                  cy={worldFloorY - 6}
                  rx={16 + prog * 66}
                  ry={5 + prog * 16}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={Math.max(1, 5 * (1 - prog))}
                  opacity={(1 - prog) * 0.92}
                />
              );
            })}

            {/* 2-Frame Smear Crescent on Leon's Wand Snap */}
            {leon.isSmearActive ? (
              <g>
                <path
                  d={`M ${leon.pose.hip.x - 20} ${worldFloorY - 184} Q ${leon.pose.hip.x - 104} ${worldFloorY - 134} ${leon.pose.hip.x - 32} ${worldFloorY - 82} Q ${leon.pose.hip.x - 82} ${worldFloorY - 134} ${leon.pose.hip.x - 20} ${worldFloorY - 184}`}
                  fill="#ffffff"
                  opacity={0.9}
                />
                <path
                  d={`M ${leon.pose.hip.x - 12} ${worldFloorY - 174} Q ${leon.pose.hip.x - 86} ${worldFloorY - 132} ${leon.pose.hip.x - 24} ${worldFloorY - 90} Q ${leon.pose.hip.x - 66} ${worldFloorY - 132} ${leon.pose.hip.x - 12} ${worldFloorY - 174}`}
                  fill="#00D4FF"
                  opacity={0.78}
                />
              </g>
            ) : null}

            {/* 2-Frame Smear Crescent on Raka's Dash & Punch Snap */}
            {raka.isSmearActive ? (
              <g>
                <path
                  d={
                    pf >= 475
                      ? `M ${exactHitPoint.x - 64} ${exactHitPoint.y - 68} Q ${exactHitPoint.x + 38} ${exactHitPoint.y} ${exactHitPoint.x - 50} ${exactHitPoint.y + 68} Q ${exactHitPoint.x + 12} ${exactHitPoint.y} ${exactHitPoint.x - 64} ${exactHitPoint.y - 68}`
                      : `M ${raka.pose.hip.x - 75} ${worldFloorY - 146} Q ${raka.pose.hip.x + 25} ${worldFloorY - 102} ${raka.pose.hip.x - 58} ${worldFloorY - 46} Q ${raka.pose.hip.x - 4} ${worldFloorY - 102} ${raka.pose.hip.x - 75} ${worldFloorY - 146}`
                  }
                  fill="#ffffff"
                  opacity={0.92}
                />
                <path
                  d={
                    pf >= 475
                      ? `M ${exactHitPoint.x - 74} ${exactHitPoint.y - 56} Q ${exactHitPoint.x + 18} ${exactHitPoint.y} ${exactHitPoint.x - 60} ${exactHitPoint.y + 56} Q ${exactHitPoint.x - 6} ${exactHitPoint.y} ${exactHitPoint.x - 74} ${exactHitPoint.y - 56}`
                      : `M ${raka.pose.hip.x - 84} ${worldFloorY - 138} Q ${raka.pose.hip.x + 8} ${worldFloorY - 100} ${raka.pose.hip.x - 68} ${worldFloorY - 54} Q ${raka.pose.hip.x - 20} ${worldFloorY - 100} ${raka.pose.hip.x - 84} ${worldFloorY - 138}`
                  }
                  fill="#fde047"
                  opacity={0.82}
                />
              </g>
            ) : null}

            {isRakaDash ? (
              <SpeedLines
                frame={pf}
                intensity={0.88}
                focus={{x: raka.pose.hip.x, y: raka.pose.hip.y - 40}}
                width={540}
                height={960}
              />
            ) : null}

            {/* Shockwave Ring & Blue Shatter Particles locked 100% to exactHitPoint (Raka's palm!) */}
            {timing.shatterElapsed >= 0 && timing.shatterElapsed < 22 ? (
              <ellipse
                cx={exactHitPoint.x}
                cy={exactHitPoint.y}
                rx={18 + timing.shatterElapsed * 8}
                ry={24 + timing.shatterElapsed * 12}
                fill="none"
                stroke="#ffffff"
                strokeWidth={Math.max(1.5, 6 - timing.shatterElapsed * 0.25)}
                opacity={clamp(1 - timing.shatterElapsed / 22, 0, 1)}
              />
            ) : null}

            <ShatterBurst
              id="ab-impact-shatter"
              origin={exactHitPoint}
              elapsedFrames={timing.shatterElapsed}
              particleCount={64}
              spreadScale={1.08}
              floorY={worldFloorY}
            />

            {/* Rising white smoke locked 100% to Raka's right palm after blocking */}
            {timing.shatterElapsed >= 2 && timing.shatterElapsed < 96
              ? Array.from({length: 9}).map((_, i) => {
                  const t = clamp(
                    (timing.shatterElapsed - i * 3) / 72,
                    0,
                    1,
                  );
                  if (t <= 0 || t >= 1) {
                    return null;
                  }
                  const sx =
                    liveSmokeOrigin.x +
                    Math.sin(t * Math.PI * 2 + i) * 7 +
                    (random(`ab-smk-x-${i}`) - 0.5) * 10;
                  const sy = liveSmokeOrigin.y - t * 52;
                  const sr = (4 + random(`ab-smk-r-${i}`) * 5) * (0.7 + t);
                  return (
                    <circle
                      key={i}
                      cx={sx}
                      cy={sy}
                      r={sr}
                      fill="#ffffff"
                      opacity={Math.sin(t * Math.PI) * 0.62}
                    />
                  );
                })
              : null}
          </>
        ) : null}
      </g>
    </svg>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0B0E17',
        overflow: 'hidden',
        translate: '280.8px 0px'
      }}
    >
      {timing.isBWImpact ? (
        <AbsoluteFill
          style={{
            backgroundColor: frame === HIT_STOP_END ? '#000000' : '#ffffff',
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0}}
          >
            <polygon
              points={`${width * 0.72},${height * 0.14} ${width * 0.78},${height * 0.48} ${width * 0.99},${height * 0.56} ${width * 0.78},${height * 0.64} ${width * 0.72},${height * 0.94} ${width * 0.64},${height * 0.64} ${width * 0.08},${height * 0.56} ${width * 0.64},${height * 0.48}`}
              fill={frame === HIT_STOP_END ? '#ffffff' : '#000000'}
              opacity={0.28}
            />
          </svg>
          {renderFighters(false)}
        </AbsoluteFill>
      ) : (
        <MagicAcademyStage
          cameraPanX={stagePanX}
          cameraPanY={stagePanY}
          reflectionContent={renderFighters(true)}
        >
          {renderFighters(false)}
        </MagicAcademyStage>
      )}

      {blueRimFlashOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 65% 55%, rgba(186,230,253,0.22) 0%, rgba(0,212,255,0.58) 70%, rgba(2,132,199,0.85) 100%)',
            opacity: blueRimFlashOpacity,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {showCutIn ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: height * 0.24,
            height: height * 0.34,
            translate: `${cutInSlide}px 0px`,
            clipPath: 'polygon(0% 14%, 100% 0%, 100% 86%, 0% 100%)',
            background:
              'linear-gradient(105deg, #f8fafc 0%, #e2e8f0 48%, #fef08a 100%)',
            borderTop: '8px solid #ffffff',
            borderBottom: '8px solid #eab308',
            overflow: 'hidden',
            boxShadow: '0 0 60px rgba(254, 240, 138, 0.75)',
            pointerEvents: 'none',
          }}
        >
          <svg
            width={width}
            height={height * 0.34}
            viewBox={`0 0 ${width} ${height * 0.34}`}
            style={{position: 'absolute', inset: 0, opacity: 0.45}}
          >
            <SpeedLines
              frame={cutInLocal}
              intensity={0.9}
              focus={{x: width * 0.5, y: height * 0.17}}
              width={width}
              height={height * 0.34}
            />
          </svg>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              scale: `${cutInZoom}`,
            }}
          >
            <CharacterCutout
              character="Raka"
              cropArea="face"
              width={width * 0.86}
              height={height * 0.34}
              fit="cover"
            />
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
