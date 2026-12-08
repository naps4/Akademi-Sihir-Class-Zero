import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  computeDynamicCamera,
  createAnticipationPose,
  createDashPose,
  createParryPose,
  createRecoilPose,
  createWalkCyclePose,
  type FootLockResult,
} from '../animations/fightChoreography';
import {CharacterCutout} from '../components/CharacterCutout';
import {ShatterBurst, SpeedLines} from '../components/EffectsLayer';
import {
  getAcademyFloorY,
  MagicAcademyStage,
} from '../components/MagicAcademyStage';
import {MagicCircle} from '../components/MagicCircle';
import {StickmanRig, type StickmanPose} from '../components/StickmanRig';
import {clamp, lerp, lerpVec2, type Vec2} from '../utils/ik';

const HIT_FRAME = 480;
const HIT_STOP_FRAMES = 4;
const FLUID_SPRING = {damping: 12, stiffness: 180, mass: 0.8};

/**
 * Unclamped pose interpolation so Remotion spring() overshoot & settle
 * carry organically into torso, arms, and hip motion.
 */
const lerpPoseSpring = (
  a: StickmanPose,
  b: StickmanPose,
  s: number,
): StickmanPose => {
  return {
    hip: lerpVec2(a.hip, b.hip, s),
    torsoAngle: lerp(a.torsoAngle, b.torsoAngle, s),
    headTilt: lerp(a.headTilt ?? 0, b.headTilt ?? 0, s),
    leftHandTarget: lerpVec2(a.leftHandTarget, b.leftHandTarget, s),
    rightHandTarget: lerpVec2(a.rightHandTarget, b.rightHandTarget, s),
    leftFootTarget: lerpVec2(a.leftFootTarget, b.leftFootTarget, s),
    rightFootTarget: lerpVec2(a.rightFootTarget, b.rightFootTarget, s),
    leftArmBend: b.leftArmBend ?? a.leftArmBend,
    rightArmBend: b.rightArmBend ?? a.rightArmBend,
    leftLegBend: b.leftLegBend ?? a.leftLegBend,
    rightLegBend: b.rightLegBend ?? a.rightLegBend,
  };
};

const springBeat = (
  pf: number,
  startFrame: number,
  fps: number,
  config = FLUID_SPRING,
): number => {
  if (pf <= startFrame) {
    return 0;
  }
  return spring({
    frame: pf - startFrame,
    fps,
    config,
  });
};

const getSandboxTiming = (rawFrame: number) => {
  let poseFrame = rawFrame;
  let isHitStop = false;

  if (rawFrame >= 360 && rawFrame < 450) {
    poseFrame = 360 + (rawFrame - 360) * 0.2;
  } else if (rawFrame >= 450 && rawFrame < HIT_FRAME) {
    poseFrame = 378 + (rawFrame - 450) * (102 / 30);
  } else if (rawFrame >= HIT_FRAME && rawFrame < HIT_FRAME + HIT_STOP_FRAMES) {
    poseFrame = HIT_FRAME;
    isHitStop = true;
  } else if (rawFrame >= HIT_FRAME + HIT_STOP_FRAMES) {
    poseFrame = HIT_FRAME + (rawFrame - (HIT_FRAME + HIT_STOP_FRAMES));
  }

  return {
    rawFrame,
    poseFrame,
    isHitStop,
    isBWImpact: rawFrame === HIT_FRAME || rawFrame === HIT_FRAME + 1,
    impactElapsed: rawFrame - HIT_FRAME,
  };
};

const getRakaSandboxState = (
  pf: number,
  floorY: number,
  fps: number,
): {
  readonly pose: StickmanPose;
  readonly footLock: FootLockResult;
  readonly facing: 1 | -1;
  readonly anticipationAmount: number;
  readonly squashY: number;
} => {
  // 0..42: Foot-locked walk-in (x: 68 -> 122) with spring settle
  if (pf < 42) {
    const s = spring({
      frame: pf,
      fps,
      durationInFrames: 42,
      config: {damping: 14, stiffness: 130, mass: 0.9},
    });
    const hipX = lerp(68, 122, s);
    const walk = createWalkCyclePose({
      hipX,
      distanceTraveled: hipX - 68,
      floorY,
      facing: 1,
      cycleDistance: 120,
      stepHeight: 16,
      leanDeg: 8,
    });
    return {
      ...walk,
      facing: 1,
      anticipationAmount: 0,
      squashY: 1,
    };
  }

  // 42..152: Spring-driven duck & parry against Leon's projectile barrage
  if (pf < 152) {
    const idlePose = createParryPose({
      hipX: 122,
      floorY,
      facing: 1,
      block01: 0.15,
    });
    const duckPose = createAnticipationPose({
      hipX: 122,
      floorY,
      facing: 1,
      charge01: 0.85,
    });
    const parryPose = createParryPose({
      hipX: 122,
      floorY,
      facing: 1,
      block01: 1,
      targetYOffset: -120,
    });

    if (pf < 102) {
      const duckIn = springBeat(pf, 54, fps);
      const duckOut = springBeat(pf, 74, fps);
      const duckAmt = duckIn - duckOut;
      return {
        pose: lerpPoseSpring(idlePose.pose, duckPose.pose, duckAmt),
        footLock: idlePose.footLock,
        facing: 1,
        anticipationAmount: clamp(duckAmt * 0.7, 0, 1),
        squashY: 1,
      };
    }

    const parryIn = springBeat(pf, 108, fps);
    const parryOut = springBeat(pf, 134, fps);
    const parryAmt = parryIn - parryOut;
    return {
      pose: lerpPoseSpring(idlePose.pose, parryPose.pose, parryAmt),
      footLock: parryPose.footLock,
      facing: 1,
      anticipationAmount: 0,
      squashY: 1,
    };
  }

  // 152..180: Spring anticipation coil before Dash #1 (scaleX 1.15, scaleY 0.82)
  const readyPose = createParryPose({
    hipX: 122,
    floorY,
    facing: 1,
    block01: 0.15,
  });
  const coilPose = createAnticipationPose({
    hipX: 122,
    floorY,
    facing: 1,
    charge01: 1,
  });
  if (pf < 180) {
    const s = springBeat(pf, 152, fps, {damping: 11, stiffness: 190, mass: 0.75});
    return {
      pose: lerpPoseSpring(readyPose.pose, coilPose.pose, s),
      footLock: coilPose.footLock,
      facing: 1,
      anticipationAmount: clamp(s, 0, 1),
      squashY: 1,
    };
  }

  // 180..248: Spring Dash #1 (122 -> 330) with natural overshoot & settle
  const dash1EndPose = createDashPose({
    hipX: 330,
    hipYOffset: 0,
    floorY,
    facing: 1,
    intensity01: 0.75,
  });
  if (pf < 248) {
    const s = springBeat(pf, 180, fps, {damping: 12, stiffness: 180, mass: 0.8});
    const liftArc = -Math.sin(clamp(s, 0, 1) * Math.PI) * 24;
    const pose = lerpPoseSpring(coilPose.pose, dash1EndPose.pose, s);
    return {
      pose: {
        ...pose,
        hip: {x: pose.hip.x, y: pose.hip.y + liftArc},
      },
      footLock: dash1EndPose.footLock,
      facing: 1,
      anticipationAmount: 0,
      squashY: pf > 236 ? 0.92 : 1,
    };
  }

  // 248..304: Spring Vault Leap back to 188
  const vaultPeakPose: StickmanPose = {
    hip: {x: 256, y: floorY - 210},
    torsoAngle: -28,
    headTilt: 14,
    leftHandTarget: {x: 214, y: floorY - 246},
    rightHandTarget: {x: 292, y: floorY - 256},
    leftFootTarget: {x: 220, y: floorY - 128},
    rightFootTarget: {x: 288, y: floorY - 118},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };
  const vaultLandAntic = createAnticipationPose({
    hipX: 188,
    floorY,
    facing: 1,
    charge01: 1,
  });
  if (pf < 304) {
    if (pf < 276) {
      const s = springBeat(pf, 248, fps, {damping: 11, stiffness: 195, mass: 0.75});
      return {
        pose: lerpPoseSpring(dash1EndPose.pose, vaultPeakPose, s),
        footLock: {left: false, right: false, leftPlantX: 220, rightPlantX: 288},
        facing: 1,
        anticipationAmount: 0,
        squashY: 1,
      };
    }
    const s = springBeat(pf, 276, fps, {damping: 12, stiffness: 185, mass: 0.8});
    return {
      pose: lerpPoseSpring(vaultPeakPose, vaultLandAntic.pose, s),
      footLock: vaultLandAntic.footLock,
      facing: 1,
      anticipationAmount: clamp(s, 0, 1),
      squashY: 1,
    };
  }

  // 304..318: Landing squash hold before Blitz Dash
  if (pf < 318) {
    return {
      pose: vaultLandAntic.pose,
      footLock: vaultLandAntic.footLock,
      facing: 1,
      anticipationAmount: 1,
      squashY: 1,
    };
  }

  // 318..360: Explosive Spring Blitz (188 -> 306)
  const blitzPose = createDashPose({
    hipX: 306,
    floorY,
    facing: 1,
    intensity01: 1,
    leanDeg: 44,
  });
  if (pf < 360) {
    const s = springBeat(pf, 318, fps, {damping: 12, stiffness: 185, mass: 0.78});
    return {
      pose: lerpPoseSpring(vaultLandAntic.pose, blitzPose.pose, s),
      footLock: blitzPose.footLock,
      facing: 1,
      anticipationAmount: 0,
      squashY: 1,
    };
  }

  // 360..480: Slow-mo anticipation coil -> explosive spring punch into Magic Core
  const punchCoil = createAnticipationPose({
    hipX: 320,
    floorY,
    facing: 1,
    charge01: 0.92,
  });
  // Weight shift forward into punch impact (rear fist power, front arm tucked guard)
  const impactPose: StickmanPose = {
    hip: {x: 344, y: floorY - 86},
    torsoAngle: 48,
    headTilt: -24,
    leftHandTarget: {x: 322, y: floorY - 120},
    rightHandTarget: {x: 412, y: floorY - 106},
    leftFootTarget: {x: 382, y: floorY},
    rightFootTarget: {x: 278, y: floorY},
    leftArmBend: -1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  if (pf < 395) {
    const s = springBeat(pf, 360, fps, {damping: 13, stiffness: 165, mass: 0.85});
    return {
      pose: lerpPoseSpring(blitzPose.pose, punchCoil.pose, s),
      footLock: punchCoil.footLock,
      facing: 1,
      anticipationAmount: clamp(s * 0.9, 0, 1),
      squashY: 1,
    };
  }

  if (pf <= HIT_FRAME) {
    const s = spring({
      frame: Math.max(0, pf - 395),
      fps,
      durationInFrames: HIT_FRAME - 395,
      config: {damping: 11, stiffness: 200, mass: 0.72},
    });
    return {
      pose: lerpPoseSpring(punchCoil.pose, impactPose, s),
      footLock: {
        left: true,
        right: true,
        leftPlantX: lerp(punchCoil.footLock.leftPlantX, 382, clamp(s, 0, 1)),
        rightPlantX: lerp(punchCoil.footLock.rightPlantX, 278, clamp(s, 0, 1)),
      },
      facing: 1,
      anticipationAmount: 0,
      squashY: 1,
    };
  }

  // 484..600: Spring follow-through into grounded parry/combat stance
  const sRec = springBeat(pf, HIT_FRAME, fps, {
    damping: 12,
    stiffness: 150,
    mass: 0.9,
  });
  const postParry = createParryPose({
    hipX: 344,
    floorY,
    facing: 1,
    block01: 0.35,
  });
  return {
    pose: lerpPoseSpring(impactPose, postParry.pose, sRec),
    footLock: {
      left: true,
      right: true,
      leftPlantX: lerp(382, postParry.footLock.leftPlantX, clamp(sRec, 0, 1)),
      rightPlantX: lerp(278, postParry.footLock.rightPlantX, clamp(sRec, 0, 1)),
    },
    facing: 1,
    anticipationAmount: 0,
    squashY: 1,
  };
};

const getLeonSandboxState = (
  pf: number,
  floorY: number,
  fps: number,
): {
  readonly pose: StickmanPose;
  readonly footLock: FootLockResult;
  readonly wandAngleDeg: number;
} => {
  const castReady: StickmanPose = {
    hip: {x: 432, y: floorY - 98},
    torsoAngle: -10,
    headTilt: 6,
    leftHandTarget: {x: 452, y: floorY - 122},
    rightHandTarget: {x: 368, y: floorY - 142},
    leftFootTarget: {x: 400, y: floorY},
    rightFootTarget: {x: 465, y: floorY},
    leftArmBend: 1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  // Asymmetric Leon casting pose: left arm cocked in guard, right arm whipping wand forward
  if (pf < 180) {
    const thrust = Math.sin(pf * 0.22) * 14;
    const guardBob = Math.sin((pf - 3.5) * 0.22) * 5;
    return {
      pose: {
        ...castReady,
        hip: {x: 432 - Math.max(0, thrust) * 0.4, y: floorY - 98},
        rightHandTarget: {
          x: 364 - Math.max(0, thrust),
          y: floorY - 144 + thrust * 0.35,
        },
        leftHandTarget: {
          x: 454 + guardBob * 0.4,
          y: floorY - 118 - guardBob,
        },
      },
      footLock: {left: true, right: true, leftPlantX: 400, rightPlantX: 465},
      wandAngleDeg: 175 - thrust * 0.8,
    };
  }

  if (pf <= HIT_FRAME) {
    const brace = springBeat(pf, 355, fps, {damping: 14, stiffness: 160, mass: 0.85});
    return {
      pose: {
        ...castReady,
        hip: {x: 436, y: floorY - 96},
        torsoAngle: -14,
        rightHandTarget: {x: 376, y: floorY - 132 + brace * 8},
        leftHandTarget: {x: 382, y: floorY - 114},
      },
      footLock: {left: true, right: true, leftPlantX: 400, rightPlantX: 465},
      wandAngleDeg: 178,
    };
  }

  // Spring-driven recoil skid on marble floor with overshoot & settle
  const kb = springBeat(pf, HIT_FRAME, fps, FLUID_SPRING);
  const recoil = createRecoilPose({
    hipX: lerp(436, 484, kb),
    floorY,
    facing: -1,
    recoil01: clamp(Math.sin(clamp(kb, 0, 1) * Math.PI * 0.78), 0, 1.2),
  });
  return {
    pose: recoil.pose,
    footLock: recoil.footLock,
    wandAngleDeg: lerp(178, 125, kb),
  };
};

/**
 * Alan Becker-style 10-second (600 frames @ 60fps) combat sandbox using
 * fluid Bezier limbs, Remotion spring() physics, velocity squash/stretch,
 * and chained 2-6 frame overlapping action.
 */
export const AlanBeckerSandbox: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const floorY = getAcademyFloorY(height);
  const scale = width / 540;
  const worldFloorY = floorY / scale;

  const timing = getSandboxTiming(frame);
  const pf = timing.poseFrame;

  const raka = getRakaSandboxState(pf, worldFloorY, fps);
  const rakaPrev = getRakaSandboxState(Math.max(0, pf - 1), worldFloorY, fps);
  const leon = getLeonSandboxState(pf, worldFloorY, fps);

  const rakaVelX = raka.pose.hip.x - rakaPrev.pose.hip.x;

  // Geometric rune 5-frame assembly at frames 18..23
  const runeScale = spring({
    frame: Math.max(0, pf - 18),
    fps,
    config: {damping: 12, stiffness: 280, mass: 0.6},
  });
  const counterCoreScale =
    pf >= 355 && pf < HIT_FRAME
      ? spring({
          frame: Math.max(0, pf - 355),
          fps,
          config: {damping: 12, stiffness: 220, mass: 0.7},
        })
      : 0;

  // Dynamic camera tracking following Raka & blending toward clash midpoint
  const baseZoom = interpolate(
    frame,
    [0, 180, 360, 460, 480, 560],
    [1.0, 1.05, 1.09, 1.44, 1.38, 1.12],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const midBlend = interpolate(
    frame,
    [0, 200, 360, 480],
    [0.55, 0.3, 0.45, 0.65],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  const cam = computeDynamicCamera({
    frame,
    focusPoint: {x: raka.pose.hip.x, y: raka.pose.hip.y - 36},
    secondaryPoint: {x: leon.pose.hip.x, y: leon.pose.hip.y - 36},
    midBlend,
    lookAheadX: rakaVelX * 2.4,
    baseZoom,
    beatZoomFrame: HIT_FRAME,
    beatZoomBoost: 0.08,
    shakeStartFrame: HIT_FRAME,
    shakePeakAmp: 22,
    handheldAmp: 1.6,
  });

  const stagePanX = (270 - cam.focusX) * scale;
  const stagePanY = (worldFloorY - 135 - cam.focusY) * scale;

  const shotFrames = [34, 62, 90, 118, 146, 248];
  const windRingTriggers = [
    {frame: 182, x: 122},
    {frame: 252, x: 330},
    {frame: 318, x: 188},
  ];

  const isDashing =
    !timing.isHitStop &&
    ((frame >= 180 && frame <= 360) || (frame >= 450 && frame < HIT_FRAME));

  // 1-second diagonal flash cut-in from public/karakter/Raka.jpg (frames 390..450)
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

  // Supports negative lag (-3) for Head Lead look-ahead; locks cleanly during Hit-Stop
  const sampleFrame = (lag: number) =>
    timing.isHitStop ? pf : clamp(pf - lag, 0, 600);
  const rakaSampler = (lag: number) =>
    getRakaSandboxState(sampleFrame(lag), worldFloorY, fps).pose;
  const leonSampler = (lag: number) =>
    getLeonSandboxState(sampleFrame(lag), worldFloorY, fps).pose;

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
        transform={`translate(${width / 2}, ${height / 2}) scale(${cam.zoom}) translate(${-cam.focusX * scale}, ${-cam.focusY * scale}) scale(${scale})`}
      >
        {/* 4–5 afterimage trails during high-speed dash */}
        {!isReflection && isDashing
          ? [2, 4, 6, 8, 10].map((lag, idx) => {
              const pastPf = Math.max(0, pf - lag);
              const past = getRakaSandboxState(pastPf, worldFloorY, fps);
              return (
                <StickmanRig
                  key={lag}
                  id={`ab-raka-trail-${lag}`}
                  character="raka"
                  facing={past.facing}
                  pose={past.pose}
                  poseSampler={(subLag) =>
                    getRakaSandboxState(
                      Math.max(0, pastPf - subLag),
                      worldFloorY,
                      fps,
                    ).pose
                  }
                  floorY={worldFloorY}
                  footLock={past.footLock}
                  opacity={0.3 - idx * 0.052}
                  showBadge={false}
                  animFrame={pastPf}
                />
              );
            })
          : null}

        {/* Leon stickman with chained overlapping action & foot-locking */}
        <StickmanRig
          id={isReflection ? 'ab-leon-refl' : 'ab-leon'}
          character="leon"
          facing={-1}
          wandHand="right"
          wandAngleDeg={leon.wandAngleDeg}
          pose={leon.pose}
          poseSampler={leonSampler}
          floorY={worldFloorY}
          footLock={leon.footLock}
          animFrame={pf}
          disableVelocityStretch={timing.isHitStop}
          appearance={
            timing.isBWImpact && !isReflection
              ? {
                  strokeColor: frame === HIT_FRAME ? '#ffffff' : '#000000',
                  headFill: frame === HIT_FRAME ? '#ffffff' : '#000000',
                  auraColor: undefined,
                }
              : undefined
          }
        />

        {/* Raka stickman with Bezier curves, spring() motion, squash/stretch & overlapping action */}
        <StickmanRig
          id={isReflection ? 'ab-raka-refl' : 'ab-raka'}
          character="raka"
          facing={raka.facing}
          pose={raka.pose}
          poseSampler={rakaSampler}
          floorY={worldFloorY}
          footLock={raka.footLock}
          anticipationAmount={raka.anticipationAmount}
          squashY={raka.squashY}
          animFrame={pf}
          kineticIntensity={isDashing ? 0.95 : 0}
          disableVelocityStretch={timing.isHitStop || (pf >= 476 && pf <= 486)}
          appearance={
            timing.isBWImpact && !isReflection
              ? {
                  strokeColor: frame === HIT_FRAME ? '#ffffff' : '#000000',
                  headFill: frame === HIT_FRAME ? '#ffffff' : '#000000',
                  badgeFill: frame === HIT_FRAME ? '#ffffff' : '#000000',
                  badgeTextColor: frame === HIT_FRAME ? '#000000' : '#ffffff',
                }
              : undefined
          }
        />

        {!isReflection ? (
          <>
            {pf >= 18 && pf < 260 ? (
              <MagicCircle
                center={{x: 344, y: worldFloorY - 142}}
                radius={62}
                scale={clamp(runeScale, 0, 1.15)}
                opacity={pf < 240 ? 0.95 : clamp(1 - (pf - 240) / 20, 0, 1)}
                rotationDeg={pf * 6.5}
                chargeIntensity={1.25}
                damageStage={0}
                color="#00D4FF"
              />
            ) : null}

            {counterCoreScale > 0 && pf < HIT_FRAME ? (
              <MagicCircle
                center={{x: 396, y: worldFloorY - 110}}
                radius={66}
                scale={clamp(counterCoreScale, 0, 1.25)}
                opacity={0.95}
                rotationDeg={pf * 9}
                chargeIntensity={1.45}
                damageStage={0}
                color="#00D4FF"
              />
            ) : null}

            {shotFrames.map((sf, i) => {
              const el = pf - sf;
              if (el < 0 || el > 38) {
                return null;
              }
              const t = el / 38;
              const start: Vec2 = {x: 344, y: worldFloorY - 142};
              const end: Vec2 =
                i === 5
                  ? {x: 160, y: worldFloorY - 56}
                  : {x: -30, y: worldFloorY - 118 + ((i % 3) - 1) * 26};
              const px = lerp(start.x, end.x, t);
              const py = lerp(start.y, end.y, t);
              return (
                <g key={i} transform={`translate(${px}, ${py})`}>
                  <ellipse rx={36} ry={12} fill="#00D4FF" opacity={0.45} />
                  <ellipse rx={22} ry={7} fill="#bae6fd" opacity={0.9} />
                  <ellipse rx={11} ry={4} fill="#ffffff" />
                </g>
              );
            })}

            {windRingTriggers.map((wr, idx) => {
              const el = pf - wr.frame;
              if (el < 0 || el > 26) {
                return null;
              }
              const prog = el / 26;
              return (
                <ellipse
                  key={idx}
                  cx={wr.x}
                  cy={worldFloorY - 8}
                  rx={16 + prog * 68}
                  ry={6 + prog * 18}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={Math.max(1, 5 * (1 - prog))}
                  opacity={(1 - prog) * 0.9}
                />
              );
            })}

            {/* Expressive 2-frame white + gold motion smear arcs on peak parry, dash, and punch */}
            {pf >= 122 && pf < 125 ? (
              <g>
                <path
                  d={`M 146 ${worldFloorY - 166} Q 222 ${worldFloorY - 118} 162 ${worldFloorY - 68} Q 198 ${worldFloorY - 118} 146 ${worldFloorY - 166}`}
                  fill="#ffffff"
                  opacity={0.9}
                />
                <path
                  d={`M 140 ${worldFloorY - 158} Q 208 ${worldFloorY - 116} 154 ${worldFloorY - 76} Q 186 ${worldFloorY - 116} 140 ${worldFloorY - 158}`}
                  fill="#fde047"
                  opacity={0.75}
                />
              </g>
            ) : null}

            {pf >= 202 && pf < 205 ? (
              <g>
                <path
                  d={`M 218 ${worldFloorY - 148} Q 324 ${worldFloorY - 102} 234 ${worldFloorY - 46} Q 294 ${worldFloorY - 102} 218 ${worldFloorY - 148}`}
                  fill="#ffffff"
                  opacity={0.88}
                />
                <path
                  d={`M 206 ${worldFloorY - 140} Q 304 ${worldFloorY - 100} 222 ${worldFloorY - 54} Q 278 ${worldFloorY - 100} 206 ${worldFloorY - 140}`}
                  fill="#fde047"
                  opacity={0.72}
                />
              </g>
            ) : null}

            {frame === HIT_FRAME - 1 || frame === HIT_FRAME + 2 ? (
              <g>
                <path
                  d={`M 342 ${worldFloorY - 178} Q 452 ${worldFloorY - 108} 358 ${worldFloorY - 38} Q 422 ${worldFloorY - 108} 342 ${worldFloorY - 178}`}
                  fill="#ffffff"
                  opacity={0.94}
                />
                <path
                  d={`M 332 ${worldFloorY - 166} Q 432 ${worldFloorY - 106} 348 ${worldFloorY - 48} Q 402 ${worldFloorY - 106} 332 ${worldFloorY - 166}`}
                  fill="#fde047"
                  opacity={0.82}
                />
              </g>
            ) : null}

            {isDashing ? (
              <SpeedLines
                frame={pf}
                intensity={frame >= 360 && frame < 450 ? 0.35 : 0.85}
                focus={{x: raka.pose.hip.x, y: raka.pose.hip.y - 40}}
                width={540}
                height={960}
              />
            ) : null}

            <ShatterBurst
              id="ab-impact-shatter"
              origin={{x: 404, y: worldFloorY - 106}}
              elapsedFrames={timing.impactElapsed}
              particleCount={64}
              spreadScale={1.05}
              floorY={worldFloorY}
            />
          </>
        ) : null}
      </g>
    </svg>
  );

  return (
    <AbsoluteFill style={{backgroundColor: '#0B0E17', overflow: 'hidden'}}>
      {timing.isBWImpact ? (
        <AbsoluteFill
          style={{
            backgroundColor: frame === HIT_FRAME ? '#000000' : '#ffffff',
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
              fill={frame === HIT_FRAME ? '#ffffff' : '#000000'}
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
