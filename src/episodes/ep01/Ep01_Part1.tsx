import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  createCombatIdlePose,
  createDuckDodgePose,
  createHorizontalCastPose,
  createKneelHoldCardPose,
  createParryPose,
  createRecoilPose,
} from '../../animations/fightChoreography';
import {MagicAcademyStage} from '../../components/MagicAcademyStage';
import {
  Sprite_Leon_Gasp,
  Sprite_Nadia_Shock,
} from '../../assets/ep01/CharacterSprites';
import {
  CU_Badge_0,
  CU_Badge_1,
  CU_Boot_Card,
  CU_Raka_SmokeHand,
} from '../../assets/ep01/CloseUpInserts';
import {CharacterCutout} from '../../components/CharacterCutout';
import {ShatterBurst, SpeedLines} from '../../components/EffectsLayer';
import {MagicCircle} from '../../components/MagicCircle';
import {
  computeStickmanJoints,
  StickmanRig,
  type StickmanCharacter,
  type StickmanExpression,
  type StickmanPose,
} from '../../components/StickmanRig';
import {SubtitleOverlay} from '../../components/SubtitleOverlay';
import {clamp, lerp, lerpVec2, type Vec2} from '../../utils/ik';
import {
  EP01_PART1_META,
  getSceneBeatAtFrame,
  type DiagonalCutInCue,
  type LeonHead,
  type LeonPose,
  type NadiaHead,
  type NadiaPose,
  type RakaHead,
  type RakaPose,
  type SceneBeat,
} from './part1Script';

// Unified puppet scale calibrated for 1:1 Unified Camera Container & y=1480 marble floor
const PUPPET_SCALE = 1.45;
const STAGE_FLOOR_Y = 1480;
const BEAM_STAGE_Y = 1205;

const HEAD_TO_EXPRESSION: Record<
  RakaHead | LeonHead | NadiaHead,
  StickmanExpression
> = {
  'head_calm.png': 'calm',
  'head_angry.png': 'angry',
  'head_glare.png': 'glare',
  'head_smirk.png': 'smirk',
  'head_shock.png': 'shock',
  'head_panic.png': 'panic',
};

const FLUID_ACTION_EASE = Easing.bezier(0.22, 1, 0.36, 1);

const stageToLocal = (stagePt: Vec2, anchorStage: Vec2): Vec2 => ({
  x: (stagePt.x - anchorStage.x) / PUPPET_SCALE,
  y: (stagePt.y - anchorStage.y) / PUPPET_SCALE,
});

const localToStage = (localPt: Vec2, anchorStage: Vec2): Vec2 => ({
  x: anchorStage.x + localPt.x * PUPPET_SCALE,
  y: anchorStage.y + localPt.y * PUPPET_SCALE,
});

const interpolatePose = (a: StickmanPose, b: StickmanPose, t: number): StickmanPose => ({
  hip: lerpVec2(a.hip, b.hip, t),
  torsoAngle: lerp(a.torsoAngle, b.torsoAngle, t),
  headTilt: lerp(a.headTilt ?? 0, b.headTilt ?? 0, t),
  leftHandTarget: lerpVec2(a.leftHandTarget, b.leftHandTarget, t),
  rightHandTarget: lerpVec2(a.rightHandTarget, b.rightHandTarget, t),
  leftFootTarget: lerpVec2(a.leftFootTarget, b.leftFootTarget, t),
  rightFootTarget: lerpVec2(a.rightFootTarget, b.rightFootTarget, t),
});

/**
 * Natural sinusoidal alternating 2-foot walk cycle (`walk_footlocked`) from x=-100 -> x=220
 * with pelvis bobbing (±10px stage), front foot planted at y=1480, rear foot lifted (y-28px stage),
 * counter-swinging arms, and smooth 8-frame settle into `idle_grounded` at Frame 2460..2468.
 */
const buildRakaPose = ({
  poseKey,
  facing,
  globalFrame,
  anticipation01 = 0,
  parryThrust01 = 1,
  recoilImpulse = 0,
  pointSnap01 = 1,
  hitPointTarget,
  anchorStage,
}: {
  readonly poseKey: RakaPose;
  readonly facing: 1 | -1;
  readonly globalFrame: number;
  readonly anticipation01?: number;
  readonly parryThrust01?: number;
  readonly recoilImpulse?: number;
  readonly pointSnap01?: number;
  readonly hitPointTarget?: Vec2;
  readonly anchorStage: Vec2;
}): {
  readonly pose: StickmanPose;
  readonly footLock: {left: boolean; right: boolean; leftPlantX: number; rightPlantX: number};
  readonly anchorX: number;
} => {
  const idle = createCombatIdlePose({
    hipX: 0,
    floorY: 0,
    facing,
    leanDeg: 6,
    guardHigh: false,
  });

  if (poseKey === 'walk_footlocked') {
    const walkStart = 2160;
    const walkStop = 2460;
    const settleFrames = 8;
    const walkT = clamp((globalFrame - walkStart) / (walkStop - walkStart), 0, 1);
    const currStageX = lerp(-80, anchorStage.x, Easing.out(Easing.quad)(walkT));

    const stridePhase = (globalFrame - walkStart) * 0.14;
    const sinStep = Math.sin(stridePhase);
    // Lift height scaled so stage displacement reaches ~28-34px cleanly
    const liftAmp = 14;
    const leftLift = Math.max(0, sinStep) * liftAmp;
    const rightLift = Math.max(0, -sinStep) * liftAmp;
    const leftStrideX = Math.sin(stridePhase) * 24;
    const rightStrideX = -Math.sin(stridePhase) * 24;

    // Pelvis bobbing (~±10px stage => ±4 local units)
    const pelvisBobY = -Math.abs(Math.cos(stridePhase)) * 4.2;

    // Opposite-phase arm swing
    const armSwingL = -Math.sin(stridePhase) * 22;
    const armSwingR = Math.sin(stridePhase) * 22;

    const walkPose: StickmanPose = {
      hip: {x: 0, y: -94 + pelvisBobY},
      torsoAngle: facing * 8,
      headTilt: -facing * 4,
      leftHandTarget: {x: facing * (8 + armSwingL), y: -124 + Math.abs(sinStep) * 3},
      rightHandTarget: {x: facing * (8 + armSwingR), y: -122 + Math.abs(-sinStep) * 3},
      leftFootTarget: {x: facing * leftStrideX, y: -leftLift},
      rightFootTarget: {x: facing * rightStrideX, y: -rightLift},
    };

    const settleT =
      globalFrame >= walkStop
        ? clamp((globalFrame - walkStop) / settleFrames, 0, 1)
        : 0;
    const blendedPose = interpolatePose(walkPose, idle.pose, settleT);

    return {
      anchorX: currStageX,
      pose: blendedPose,
      footLock:
        settleT >= 0.99
          ? idle.footLock
          : {
              left: leftLift < 0.8,
              right: rightLift < 0.8,
              leftPlantX: blendedPose.leftFootTarget.x,
              rightPlantX: blendedPose.rightFootTarget.x,
            },
    };
  }

  if (poseKey === 'evade_low_dash') {
    const dodge = createDuckDodgePose({hipX: 0, floorY: 0, facing, duck01: 1});
    return {anchorX: anchorStage.x, pose: dodge.pose, footLock: dodge.footLock};
  }

  if (poseKey === 'parry_palm_block') {
    const base = createParryPose({
      hipX: 0,
      floorY: 0,
      facing,
      block01: 0.92,
      targetYOffset: (BEAM_STAGE_Y - STAGE_FLOOR_Y) / PUPPET_SCALE,
    });
    const exactLocal = hitPointTarget
      ? stageToLocal(hitPointTarget, anchorStage)
      : {x: facing * 97.9, y: (BEAM_STAGE_Y - STAGE_FLOOR_Y) / PUPPET_SCALE};

    // Phase 1 Wind-up (draws stance down & coils right shoulder slightly back) -> Phase 2 Thrust -> Phase 4 Recoil
    const windupHand = {
      x: lerp(facing * 20, facing * 8, anticipation01),
      y: lerp(-165, -148, anticipation01),
    };
    const thrustLocal = lerpVec2(windupHand, exactLocal, clamp(parryThrust01, 0, 1.06));
    const rightHandTarget = {
      x: thrustLocal.x - facing * recoilImpulse * 6,
      y: thrustLocal.y - recoilImpulse * 2,
    };

    return {
      anchorX: anchorStage.x - facing * recoilImpulse * 8,
      pose: {
        ...base.pose,
        hip: {
          x: base.pose.hip.x - facing * recoilImpulse * 4,
          y: base.pose.hip.y + anticipation01 * 6 + recoilImpulse * 3,
        },
        torsoAngle: facing * lerp(4, 14, parryThrust01) - facing * anticipation01 * 8 - facing * recoilImpulse * 7,
        headTilt: -facing * 7 + facing * recoilImpulse * 4,
        leftHandTarget: {
          x: facing * (12 - recoilImpulse * 4),
          y: -132 + anticipation01 * 4,
        },
        rightHandTarget,
      },
      footLock: base.footLock,
    };
  }

  if (poseKey === 'point_challenge') {
    const extendedRight = lerpVec2(
      idle.pose.rightHandTarget,
      {x: facing * 74, y: -176},
      pointSnap01,
    );
    return {
      anchorX: anchorStage.x,
      pose: {
        ...idle.pose,
        torsoAngle: lerp(4, facing * 12, pointSnap01),
        headTilt: -facing * 6,
        leftHandTarget: {x: -facing * 18, y: -126},
        rightHandTarget: extendedRight,
      },
      footLock: idle.footLock,
    };
  }

  return {anchorX: anchorStage.x, pose: idle.pose, footLock: idle.footLock};
};

const buildLeonPose = ({
  poseKey,
  facing,
  anticipation01 = 0,
  snap01 = 1,
  recoil01 = 0.72,
}: {
  readonly poseKey: LeonPose;
  readonly facing: 1 | -1;
  readonly anticipation01?: number;
  readonly snap01?: number;
  readonly recoil01?: number;
}): {
  readonly pose: StickmanPose;
  readonly footLock: {left: boolean; right: boolean; leftPlantX: number; rightPlantX: number};
  readonly wandAngleDeg?: number;
} => {
  const beamLocalY = (BEAM_STAGE_Y - STAGE_FLOOR_Y) / PUPPET_SCALE;

  if (poseKey === 'cast_magic_snap') {
    const windup = createHorizontalCastPose({
      hipX: 0,
      floorY: 0,
      facing,
      cast01: 0,
      targetYOffset: beamLocalY,
    }).pose;
    const cast = createHorizontalCastPose({
      hipX: 0,
      floorY: 0,
      facing,
      cast01: snap01,
      targetYOffset: beamLocalY,
    }).pose;

    const useSnap = anticipation01 <= 0.01;
    const t = useSnap ? snap01 : anticipation01;
    const fromPose = useSnap ? windup : createCombatIdlePose({hipX: 0, floorY: 0, facing}).pose;
    const toPose = useSnap ? cast : windup;

    // Wand locks cleanly horizontal (180 deg when facing left, 0 deg when facing right) on thrust
    const targetHorizDeg = facing === 1 ? 0 : 180;
    const windupDeg = facing === 1 ? -22 : 202;
    const wandAngleDeg = useSnap
      ? lerp(windupDeg, targetHorizDeg, clamp(snap01, 0, 1))
      : lerp(facing === 1 ? 14 : 166, windupDeg, anticipation01);

    return {
      pose: interpolatePose(fromPose, toPose, t),
      footLock: {left: true, right: true, leftPlantX: facing * 34, rightPlantX: -facing * 38},
      wandAngleDeg,
    };
  }

  if (poseKey === 'recoil_step') {
    const rec = createRecoilPose({
      hipX: 0,
      floorY: 0,
      facing,
      recoil01: clamp(recoil01, 0, 1.05),
    });
    return {
      pose: {
        ...rec.pose,
        // Rear arm stays neatly forward-balanced instead of poking behind back hip
        leftHandTarget: {x: facing * 18, y: -120},
      },
      footLock: rec.footLock,
      wandAngleDeg: facing === 1 ? -16 : 196,
    };
  }

  const idle = createCombatIdlePose({
    hipX: 0,
    floorY: 0,
    facing,
    leanDeg: 4,
    guardHigh: false,
  });
  return {
    pose: {
      ...idle.pose,
      leftHandTarget: {x: facing * 14, y: -120},
      rightHandTarget: {x: facing * 42, y: -136},
    },
    footLock: idle.footLock,
    wandAngleDeg: facing === 1 ? 14 : 166,
  };
};

const buildNadiaPose = ({
  poseKey,
  facing,
  frame,
  holdCard,
}: {
  readonly poseKey: NadiaPose;
  readonly facing: 1 | -1;
  readonly frame: number;
  readonly holdCard: boolean;
}): {
  readonly pose: StickmanPose;
  readonly footLock: {left: boolean; right: boolean; leftPlantX: number; rightPlantX: number};
} => {
  const tremble = Math.sin(frame * 0.24) * 1.2;
  if (holdCard) {
    return createKneelHoldCardPose({
      hipX: 0,
      floorY: 0,
      facing,
      trembleY: tremble * 0.6,
    });
  }
  if (poseKey === 'kneel_plead') {
    return {
      pose: {
        hip: {x: 0, y: -54 + tremble},
        torsoAngle: facing * 18,
        headTilt: facing * 10,
        leftHandTarget: {x: facing * 46, y: -18 + tremble},
        rightHandTarget: {x: facing * 52, y: -14 - tremble * 0.5},
        leftFootTarget: {x: -facing * 42, y: 0},
        rightFootTarget: {x: -facing * 24, y: 0},
      },
      footLock: {left: true, right: true, leftPlantX: -facing * 42, rightPlantX: -facing * 24},
    };
  }

  return createKneelHoldCardPose({
    hipX: 0,
    floorY: 0,
    facing,
    trembleY: tremble * 0.6,
  });
};

const getActorWorldScale = (char: StickmanCharacter) => {
  return char === 'nadia'
    ? {torsoLength: 88, upperArm: 48, forearm: 46, thigh: 52, shin: 50}
    : undefined;
};

/**
 * Diagonal Flash Cut-In Banner (~38% height, -6deg slant, crisp thin gold/neon border)
 * positioned cleanly in upper-middle screen while keeping the live daylight corridor & puppets visible below.
 */
const DiagonalCutInBanner: React.FC<{
  readonly cue: DiagonalCutInCue;
  readonly globalFrame: number;
}> = ({cue, globalFrame}) => {
  const {fps, width, height} = useVideoConfig();
  const local = globalFrame - cue.startFrame;
  const dur = cue.endFrame - cue.startFrame;

  const enterT = spring({
    frame: Math.max(0, local),
    fps,
    config: {damping: 14, stiffness: 260, mass: 0.6},
  });
  const exitT =
    local > dur - 8
      ? spring({
          frame: Math.max(0, local - (dur - 8)),
          fps,
          config: {damping: 16, stiffness: 280, mass: 0.55},
        })
      : 0;
  const slideX = lerp(-width * 1.08, 0, enterT) + lerp(0, width * 1.08, exitT);
  const zoomScale = lerp(1.03, 1.12, clamp(local / Math.max(1, dur), 0, 1));

  const renderInnerAsset = () => {
    switch (cue.assetKey) {
      case 'public/karakter/leon_badge_1.jpg':
        return (
          <div style={{position: 'relative', width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
            <CharacterCutout character="Leon" cropArea="face" width={width * 0.78} height={height * 0.36} fit="contain" />
            <div style={{position: 'absolute', right: width * 0.14, bottom: 32}}>
              <CU_Badge_1 width={220} height={255} />
            </div>
          </div>
        );
      case 'public/karakter/boot_crush_card.jpg':
        return (
          <Sequence from={cue.startFrame} layout="none">
            <CU_Boot_Card width={width * 0.94} height={height * 0.36} stompFrame={42} />
          </Sequence>
        );
      case 'public/karakter/nadia_defiant_cu.jpg':
        return (
          <CharacterCutout character="Nadia" cropArea="face" width={width * 0.84} height={height * 0.36} fit="contain" />
        );
      case 'public/karakter/raka_badge_0_cu.jpg':
        return (
          <div style={{position: 'relative', width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
            <CharacterCutout character="Raka" cropArea="face" width={width * 0.82} height={height * 0.36} fit="contain" />
            <div style={{position: 'absolute', right: width * 0.14, bottom: 26}}>
              <CU_Badge_0 width={200} height={235} />
            </div>
          </div>
        );
      case 'public/karakter/nadia_panic_cutin.jpg':
        return (
          <Sequence from={cue.startFrame} layout="none">
            <Sprite_Nadia_Shock cropArea="face" width={width * 0.82} triggerFrame={0} />
          </Sequence>
        );
      case 'public/karakter/raka_smoke_hand.jpg':
        return (
          <Sequence from={cue.startFrame} layout="none">
            <CU_Raka_SmokeHand width={480} height={580} />
          </Sequence>
        );
      case 'public/karakter/leon_gasp_cu.jpg':
        return (
          <Sequence from={cue.startFrame} layout="none">
            <Sprite_Leon_Gasp cropArea="face" width={width * 0.82} triggerFrame={0} />
          </Sequence>
        );
      default:
        return (
          <CharacterCutout character="Nadia" cropArea="face" width={width * 0.8} height={height * 0.36} fit="contain" />
        );
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: -60,
        right: -60,
        top: height * 0.12,
        height: height * 0.38,
        transform: `translateX(${slideX}px) rotate(-6deg)`,
        borderTop: `5px solid ${cue.accentColor}`,
        borderBottom: `5px solid ${cue.accentColor}`,
        boxShadow: `0 12px 42px rgba(15, 23, 42, 0.35), 0 0 24px ${cue.accentColor}`,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 25,
      }}
    >
      {/* Upright gradient canvas inside clipped -6deg frame so CharacterCutout multiply blends straight into background */}
      <div
        style={{
          position: 'absolute',
          inset: -60,
          background:
            cue.speaker === 'LEON'
              ? 'linear-gradient(105deg, #f8fafc 0%, #e0f2fe 45%, #7dd3fc 100%)'
              : cue.speaker === 'NADIA'
                ? 'linear-gradient(105deg, #ffffff 0%, #fef3c7 50%, #fde68a 100%)'
                : 'linear-gradient(105deg, #f8fafc 0%, #fef9c3 65%, #fde047 100%)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          rotate: '6deg',
          scale: `${zoomScale}`,
        }}
      >
        <svg
          width={width + 240}
          height={height * 0.5}
          viewBox={`0 0 ${width + 240} ${height * 0.5}`}
          style={{position: 'absolute', inset: 0, opacity: 0.28}}
        >
          <SpeedLines
            frame={globalFrame}
            intensity={0.75}
            focus={{x: (width + 240) * 0.5, y: height * 0.25}}
            width={width + 240}
            height={height * 0.5}
          />
        </svg>
        {renderInnerAsset()}
      </div>
    </div>
  );
};

const CorridorPuppetLayer: React.FC<{
  readonly beat: SceneBeat;
  readonly globalFrame: number;
  readonly isReflection?: boolean;
}> = ({
  beat,
  globalFrame,
  isReflection = false,
}) => {
  const {width, height, fps} = useVideoConfig();
  const local = globalFrame - beat.startFrame;
  const vfx = beat.vfxTriggers;

  const slowStart = vfx?.slowMoRange?.[0] ?? -1;
  const slowEnd = vfx?.slowMoRange?.[1] ?? -1;
  const slowFactor = vfx?.slowMoFactor ?? 0.15;
  const isSlowMo = slowStart >= 0 && globalFrame >= slowStart && globalFrame < slowEnd;

  const hitStopStart = vfx?.hitStopRange?.[0] ?? -1;
  const hitStopEnd = vfx?.hitStopRange?.[1] ?? -1;
  const impactStart = vfx?.impactFrameRange?.[0] ?? -1;
  const impactEnd = vfx?.impactFrameRange?.[1] ?? -1;

  const isHitStop =
    hitStopStart >= 0 && globalFrame >= hitStopStart && globalFrame < hitStopEnd;
  const isBWImpact =
    impactStart >= 0 && globalFrame >= impactStart && globalFrame < impactEnd;
  const invertBW = isBWImpact && (globalFrame - impactStart) % 2 === 1;

  let animFrame = globalFrame;
  if (isSlowMo) {
    animFrame = slowStart + (globalFrame - slowStart) * slowFactor;
  } else if (isHitStop || isBWImpact) {
    animFrame = hitStopStart;
  }

  const rakaState = beat.characterStates.raka;
  const leonState = beat.characterStates.leon;
  const nadiaState = beat.characterStates.nadia;

  // 4-Phase Leon cast motion: Phase 1 Wind-up (8f: 3000..3008) -> Phase 2 Thrust (4f + spring: 3008..3012+)
  const leonAnticFrames = vfx?.anticipationFrames ?? 8;
  const leonSnapFrames = vfx?.actionSnapFrames ?? 4;
  const isLeonCastBeat = leonState?.pose === 'cast_magic_snap';
  const leonAntic01 =
    isLeonCastBeat && local < leonAnticFrames
      ? FLUID_ACTION_EASE(clamp(local / Math.max(1, leonAnticFrames), 0, 1))
      : beat.id === 'scene_03_teguran' && local >= 360 && local < 380
        ? Math.sin(((local - 360) / 20) * Math.PI) * 0.75
        : 0;
  const leonCastSpring = isLeonCastBeat
    ? spring({
        frame: Math.max(0, local - leonAnticFrames),
        fps,
        config: {damping: 14, stiffness: 260, mass: 0.7},
      })
    : 1;
  const leonCastThrustCurve = isLeonCastBeat
    ? FLUID_ACTION_EASE(
        clamp((local - leonAnticFrames) / Math.max(1, leonSnapFrames), 0, 1),
      )
    : 1;
  const leonCastSnap01 = isLeonCastBeat
    ? local < leonAnticFrames
      ? 0
      : leonCastThrustCurve * 0.65 + leonCastSpring * 0.35
    : 1;
  const isWeaponSmear =
    isLeonCastBeat && local >= leonAnticFrames && local < leonAnticFrames + 3;

  // 4-Phase Raka parry intercept:
  // Phase 1 Wind-up (3888..3896), Phase 2 Thrust/Intercept (3896..3900),
  // Phase 3 Hit-Stop (3900..3904) + B&W Impact (3904..3906), Phase 4 Recoil (3906..3918+)
  const rakaWindup01 =
    beat.id === 'scene_05_tembakan_slowmo'
      ? globalFrame < 3888
        ? FLUID_ACTION_EASE(clamp((globalFrame - 3040) / 848, 0, 1)) * 0.45
        : globalFrame < 3896
          ? 0.45 + FLUID_ACTION_EASE(clamp((globalFrame - 3888) / 8, 0, 1)) * 0.55
          : 1 - clamp((globalFrame - 3896) / 4, 0, 1)
      : 0;
  const rakaThrustCurve =
    beat.id === 'scene_05_tembakan_slowmo'
      ? globalFrame < 3896
        ? 0.14 * clamp((globalFrame - 3040) / 848, 0, 1)
        : 0.14 +
          0.86 * FLUID_ACTION_EASE(clamp((globalFrame - 3896) / 4, 0, 1))
      : 1;
  const rakaThrustSpring =
    beat.id === 'scene_05_tembakan_slowmo' && globalFrame >= 3896
      ? spring({
          frame: globalFrame - 3896,
          fps,
          config: {damping: 15, stiffness: 280, mass: 0.65},
        })
      : 1;
  const parryThrust01 =
    beat.id === 'scene_05_tembakan_slowmo'
      ? globalFrame < 3896
        ? rakaThrustCurve
        : clamp(rakaThrustCurve * 0.65 + rakaThrustSpring * 0.35, 0, 1.05)
      : 1;
  const isParrySmear =
    beat.id === 'scene_05_tembakan_slowmo' &&
    globalFrame >= 3897 &&
    globalFrame < 3900;

  // Phase 4 Recoil impulse over 12 frames (3906..3918) using damped spring
  const phase4Elapsed = globalFrame - 3906;
  const recoilPushSpring =
    beat.id === 'scene_06_tangan_kosong' && phase4Elapsed >= 0
      ? spring({
          frame: phase4Elapsed,
          fps,
          config: {damping: 12, stiffness: 210, mass: 0.85},
        })
      : beat.id === 'scene_06_tangan_kosong'
        ? 0
        : 1;
  const rakaRecoilImpulse =
    beat.id === 'scene_06_tangan_kosong' && phase4Elapsed >= 0
      ? Math.sin(clamp(phase4Elapsed / 12, 0, 1) * Math.PI) * 0.85
      : 0;
  const leonRecoil01 =
    beat.id === 'scene_06_tangan_kosong'
      ? lerp(0.15, 0.78, clamp(recoilPushSpring, 0, 1.08))
      : 0.72;

  const pointSnap01 =
    rakaState?.pose === 'point_challenge'
      ? FLUID_ACTION_EASE(
          clamp((globalFrame - 4680) / Math.max(1, vfx?.actionSnapFrames ?? 4), 0, 1),
        )
      : 1;
  const isPointSmear =
    rakaState?.pose === 'point_challenge' &&
    globalFrame >= 4680 &&
    globalFrame < 4682;

  const rakaAnchor = rakaState ? {x: rakaState.x, y: rakaState.y} : {x: 280, y: STAGE_FLOOR_Y};
  const leonAnchor = leonState ? {x: leonState.x, y: leonState.y} : {x: 800, y: STAGE_FLOOR_Y};
  const nadiaAnchor = nadiaState ? {x: nadiaState.x, y: nadiaState.y} : {x: 155, y: STAGE_FLOOR_Y};

  const rakaFacing: 1 | -1 = rakaState?.facing === 'left' ? -1 : 1;
  const leonFacing: 1 | -1 = leonState?.facing === 'right' ? 1 : -1;
  const nadiaFacing: 1 | -1 = nadiaState?.facing === 'left' ? -1 : 1;

  const isNadiaHoldingCard =
    beat.id !== 'scene_01_hook' &&
    beat.id !== 'scene_02_intimidasi' &&
    beat.id !== 'scene_03_teguran';

  const rakaRigData = rakaState
    ? buildRakaPose({
        poseKey: rakaState.pose,
        facing: rakaFacing,
        globalFrame,
        anticipation01: rakaWindup01,
        parryThrust01,
        recoilImpulse: rakaRecoilImpulse,
        pointSnap01,
        hitPointTarget: vfx?.hitPointTarget,
        anchorStage: rakaAnchor,
      })
    : null;

  const leonRigData = leonState
    ? buildLeonPose({
        poseKey: leonState.pose,
        facing: leonFacing,
        anticipation01: leonAntic01,
        snap01: leonCastSnap01,
        recoil01: leonRecoil01,
      })
    : null;

  const nadiaRigData = nadiaState
    ? buildNadiaPose({
        poseKey: nadiaState.pose,
        facing: nadiaFacing,
        frame: animFrame,
        holdCard: isNadiaHoldingCard,
      })
    : null;

  const leonJoints = leonRigData
    ? computeStickmanJoints({
        pose: leonRigData.pose,
        character: 'leon',
        facing: leonFacing,
        floorY: 0,
        footLock: leonRigData.footLock,
        wandAngleDeg: leonRigData.wandAngleDeg,
        animFrame: 0,
        disableBreathing: true,
      })
    : null;
  const leonWandTipStage = leonJoints
    ? localToStage(leonJoints.wandTip, leonAnchor)
    : {x: leonAnchor.x - 188, y: BEAM_STAGE_Y};

  const nadiaJoints = nadiaRigData
    ? computeStickmanJoints({
        pose: nadiaRigData.pose,
        character: 'nadia',
        proportions: getActorWorldScale('nadia'),
        facing: nadiaFacing,
        floorY: 0,
        footLock: nadiaRigData.footLock,
        animFrame: 0,
        disableBreathing: true,
      })
    : null;
  const nadiaHeldCardCenterStage =
    nadiaJoints && isNadiaHoldingCard
      ? localToStage(
          lerpVec2(nadiaJoints.leftArm.end, nadiaJoints.rightArm.end, 0.5),
          nadiaAnchor,
        )
      : null;

  const hitPointStage = vfx?.hitPointTarget ?? {x: 422, y: BEAM_STAGE_Y};

  const mcFrame = vfx?.magicCircleFrame;
  const magicCircleScale =
    mcFrame !== undefined && globalFrame >= mcFrame && globalFrame < 3120
      ? clamp((globalFrame - mcFrame) / 5, 0, 1.15)
      : 0;

  // Projectile flight: fast launch (3014..3019), then 0.15x slow-mo (3084..3900), locked on hitPointTarget during 4f Hit-Stop (3900..3904)
  const projLaunch = vfx?.projectileLaunchFrame;
  let projectileStagePos: Vec2 | null = null;
  if (isHitStop) {
    projectileStagePos = hitPointStage;
  } else if (projLaunch !== undefined && globalFrame >= projLaunch && globalFrame < 3900) {
    const tFlight =
      globalFrame < 3084
        ? interpolate(globalFrame, [projLaunch, 3019, 3084], [0, 0.36, 0.52], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : interpolate(globalFrame, [3084, 3900], [0.52, 1.0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
    projectileStagePos = lerpVec2(leonWandTipStage, hitPointStage, tFlight);
  }

  const impactEndFrame = impactEnd >= 0 ? impactEnd : 3906;
  const shatterElapsed = globalFrame >= impactEndFrame ? globalFrame - impactEndFrame : -1;
  const shockwaveElapsed = globalFrame >= impactEndFrame ? globalFrame - impactEndFrame : -1;

  return (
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
      <g>
        {/* Ground contact shadows & exam card locked strictly to marble floor (y >= STAGE_FLOOR_Y) or Nadia's hands */}
        {!isReflection ? (
          <>
            {isBWImpact ? (
              <polygon
                points={`${hitPointStage.x},${hitPointStage.y - 380} ${hitPointStage.x + 62},${hitPointStage.y - 60} ${hitPointStage.x + 480},${hitPointStage.y} ${hitPointStage.x + 62},${hitPointStage.y + 60} ${hitPointStage.x},${hitPointStage.y + 380} ${hitPointStage.x - 62},${hitPointStage.y + 60} ${hitPointStage.x - 360},${hitPointStage.y} ${hitPointStage.x - 62},${hitPointStage.y - 60}`}
                fill={invertBW ? '#050507' : '#ffffff'}
                opacity={0.42}
              />
            ) : null}
            {rakaState?.visible && rakaRigData ? (
              <ellipse
                cx={rakaRigData.anchorX}
                cy={STAGE_FLOOR_Y + 4}
                rx={44}
                ry={9}
                fill="#020617"
                opacity={0.42}
              />
            ) : null}
            {nadiaState?.visible ? (
              <>
                <ellipse
                  cx={nadiaAnchor.x}
                  cy={STAGE_FLOOR_Y + 4}
                  rx={42}
                  ry={9}
                  fill="#020617"
                  opacity={0.4}
                />
                {!isNadiaHoldingCard ? (
                  /* Dropped exam card resting completely flat ON the marble floor surface (y = STAGE_FLOOR_Y + 6..22) */
                  <polygon
                    points={`${nadiaAnchor.x + 115},${STAGE_FLOOR_Y + 8} ${nadiaAnchor.x + 170},${STAGE_FLOOR_Y + 4} ${nadiaAnchor.x + 186},${STAGE_FLOOR_Y + 20} ${nadiaAnchor.x + 130},${STAGE_FLOOR_Y + 24}`}
                    fill="#f8fafc"
                    stroke="#64748b"
                    strokeWidth={2}
                  />
                ) : null}
              </>
            ) : null}
            {leonState?.visible ? (
              <ellipse
                cx={leonAnchor.x}
                cy={STAGE_FLOOR_Y + 4}
                rx={44}
                ry={9}
                fill="#0284c7"
                opacity={0.32}
              />
            ) : null}
          </>
        ) : null}

        {/* Nadia ALWAYS present from Scene 2..7 (holding card in hands in Scene 4..7) */}
        {nadiaState?.visible && nadiaRigData ? (
          <g transform={`translate(${nadiaAnchor.x}, ${nadiaAnchor.y}) scale(${PUPPET_SCALE})`}>
            <StickmanRig
              id={isReflection ? `${beat.id}-nadia-r` : `${beat.id}-nadia`}
              character="nadia"
              headExpression={HEAD_TO_EXPRESSION[nadiaState.head]}
              facing={nadiaFacing}
              pose={nadiaRigData.pose}
              proportions={getActorWorldScale('nadia')}
              floorY={0}
              footLock={nadiaRigData.footLock}
              animFrame={animFrame}
              disableVelocityStretch={isHitStop}
              appearance={
                isBWImpact && !isReflection
                  ? {
                      strokeColor: invertBW ? '#050507' : '#ffffff',
                      headFill: invertBW ? '#050507' : '#ffffff',
                    }
                  : undefined
              }
            />
          </g>
        ) : null}

        {/* Held white exam card gripped in Nadia's hands (Scene 4..7) */}
        {!isReflection && nadiaHeldCardCenterStage && !isBWImpact ? (
          <g transform={`translate(${nadiaHeldCardCenterStage.x.toFixed(1)}, ${nadiaHeldCardCenterStage.y.toFixed(1)}) rotate(-14)`}>
            <rect
              x={-16}
              y={-11}
              width={32}
              height={22}
              rx={2}
              fill="#f8fafc"
              stroke="#475569"
              strokeWidth={1.8}
            />
            <line x1={-10} y1={-4} x2={8} y2={-4} stroke="#94a3b8" strokeWidth={1.6} />
            <line x1={-10} y1={2} x2={4} y2={2} stroke="#eab308" strokeWidth={1.8} />
          </g>
        ) : null}

        {/* Leon puppet */}
        {leonState?.visible && leonRigData ? (
          <g transform={`translate(${leonAnchor.x}, ${leonAnchor.y}) scale(${PUPPET_SCALE})`}>
            <StickmanRig
              id={isReflection ? `${beat.id}-leon-r` : `${beat.id}-leon`}
              character="leon"
              headExpression={HEAD_TO_EXPRESSION[leonState.head]}
              facing={leonFacing}
              wandHand="right"
              wandAngleDeg={leonRigData.wandAngleDeg}
              pose={leonRigData.pose}
              floorY={0}
              footLock={leonRigData.footLock}
              anticipationAmount={leonAntic01}
              animFrame={animFrame}
              disableVelocityStretch={isHitStop}
              appearance={
                isBWImpact && !isReflection
                  ? {
                      strokeColor: invertBW ? '#050507' : '#ffffff',
                      headFill: invertBW ? '#050507' : '#ffffff',
                      auraColor: undefined,
                    }
                  : {
                      auraIntensity: beat.id === 'scene_03_teguran' ? 1.3 : 1.05,
                    }
              }
            />
          </g>
        ) : null}

        {/* Raka puppet */}
        {rakaState?.visible && rakaRigData ? (
          <g transform={`translate(${rakaRigData.anchorX}, ${rakaAnchor.y}) scale(${PUPPET_SCALE})`}>
            <StickmanRig
              id={isReflection ? `${beat.id}-raka-r` : `${beat.id}-raka`}
              character="raka"
              headExpression={HEAD_TO_EXPRESSION[rakaState.head]}
              facing={rakaFacing}
              pose={rakaRigData.pose}
              floorY={0}
              footLock={rakaRigData.footLock}
              animFrame={animFrame}
              kineticIntensity={isPointSmear ? 0.9 : 0}
              disableVelocityStretch={isHitStop || beat.id === 'scene_05_tembakan_slowmo'}
              appearance={
                isBWImpact && !isReflection
                  ? {
                      strokeColor: invertBW ? '#050507' : '#ffffff',
                      headFill: invertBW ? '#050507' : '#ffffff',
                    }
                  : undefined
              }
            />
          </g>
        ) : null}

        {/* World VFX overlay */}
        {!isReflection ? (
          <>
            {magicCircleScale > 0.02 ? (
              <MagicCircle
                center={leonWandTipStage}
                radius={88}
                scale={magicCircleScale}
                opacity={clamp(1 - (globalFrame - 3090) / 30, 0.25, 0.96)}
                rotationDeg={animFrame * 8.5}
                chargeIntensity={1.4}
                damageStage={0}
                color="#00D4FF"
              />
            ) : null}

            {/* 3f Smear on Leon's horizontal cast thrust (3008..3011) */}
            {isWeaponSmear ? (
              <path
                d={`M ${leonAnchor.x - 40} ${BEAM_STAGE_Y - 120} Q ${leonWandTipStage.x - 60} ${BEAM_STAGE_Y} ${leonAnchor.x - 50} ${BEAM_STAGE_Y + 95} Q ${leonWandTipStage.x} ${BEAM_STAGE_Y} ${leonAnchor.x - 40} ${BEAM_STAGE_Y - 120}`}
                fill="#00D4FF"
                opacity={0.85}
              />
            ) : null}

            {/* 3f Smear on Raka's palm intercept thrust (3897..3900) */}
            {isParrySmear ? (
              <path
                d={`M ${rakaAnchor.x + 12} ${BEAM_STAGE_Y - 45} Q ${rakaAnchor.x + 88} ${BEAM_STAGE_Y - 22} ${hitPointStage.x + 12} ${hitPointStage.y} Q ${rakaAnchor.x + 70} ${BEAM_STAGE_Y + 18} ${rakaAnchor.x + 12} ${BEAM_STAGE_Y - 45}`}
                fill="#f8fafc"
                opacity={0.88}
              />
            ) : null}

            {/* 2f Smear on Raka's Scene 7 point challenge snap (4680..4683) */}
            {isPointSmear ? (
              <path
                d={`M ${rakaAnchor.x + 15} ${BEAM_STAGE_Y - 80} Q ${rakaAnchor.x + 150} ${BEAM_STAGE_Y - 45} ${rakaAnchor.x + 35} ${BEAM_STAGE_Y + 35} Q ${rakaAnchor.x + 110} ${BEAM_STAGE_Y - 25} ${rakaAnchor.x + 15} ${BEAM_STAGE_Y - 80}`}
                fill="#ffffff"
                opacity={0.92}
              />
            ) : null}

            {/* Scene 3 electric wand zap at frame 1820 */}
            {beat.id === 'scene_03_teguran' &&
            globalFrame >= 1815 &&
            globalFrame < 1860 ? (
              <path
                d={`M ${leonWandTipStage.x} ${leonWandTipStage.y} L ${leonWandTipStage.x - 32} ${leonWandTipStage.y - 20} L ${leonWandTipStage.x - 14} ${leonWandTipStage.y - 40} L ${leonWandTipStage.x - 48} ${leonWandTipStage.y - 58}`}
                stroke="#00D4FF"
                strokeWidth={4}
                fill="none"
                strokeLinecap="round"
              />
            ) : null}

            {/* Straight horizontal blue plasma projectile aligned dead level with BEAM_STAGE_Y */}
            {projectileStagePos ? (
              <g transform={`translate(${projectileStagePos.x}, ${projectileStagePos.y})`}>
                {isSlowMo ? (
                  <>
                    <ellipse cx={-8} cy={-2} rx={62} ry={24} fill="#ef4444" opacity={0.32} />
                    <ellipse cx={8} cy={2} rx={62} ry={24} fill="#22d3ee" opacity={0.38} />
                  </>
                ) : null}
                <ellipse rx={56} ry={22} fill="#00D4FF" opacity={0.62} />
                <ellipse rx={34} ry={13} fill="#bae6fd" opacity={0.94} />
                <ellipse rx={16} ry={7} fill="#ffffff" />
              </g>
            ) : null}

            {/* Slow-drifting floating blue mana particles during 0.15x slow-mo */}
            {isSlowMo ? (
              <g>
                {Array.from({length: 18}).map((_, i) => {
                  const seedX = random(`slo-px-${i}`) * 1080;
                  const seedY = 920 + random(`slo-py-${i}`) * 520;
                  const drift = (globalFrame - slowStart) * slowFactor * 1.4;
                  const px = seedX + Math.sin(drift * 0.08 + i) * 16;
                  const py = seedY - drift * (0.4 + random(`slo-sp-${i}`) * 0.6);
                  const r = 3 + random(`slo-r-${i}`) * 5;
                  return (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r={r}
                      fill={i % 3 === 0 ? '#ffffff' : '#00D4FF'}
                      opacity={0.78}
                    />
                  );
                })}
              </g>
            ) : null}

            {/* Expanding Shockwave Ring & ShatterBurst centered on hitPointTarget */}
            {shockwaveElapsed >= 0 && shockwaveElapsed < 26 ? (
              <ellipse
                cx={hitPointStage.x}
                cy={hitPointStage.y}
                rx={42 + shockwaveElapsed * 24}
                ry={58 + shockwaveElapsed * 30}
                fill="none"
                stroke="#ffffff"
                strokeWidth={Math.max(2, 14 - shockwaveElapsed * 0.5)}
                opacity={clamp(1 - shockwaveElapsed / 26, 0, 1)}
              />
            ) : null}
            {shatterElapsed >= 0 ? (
              <ShatterBurst
                id="ep01-impact-shatter"
                origin={hitPointStage}
                elapsedFrames={shatterElapsed}
                particleCount={60}
                spreadScale={1.95}
                floorY={STAGE_FLOOR_Y}
              />
            ) : null}
          </>
        ) : null}
      </g>
    </svg>
  );
};

// ============================================================================
// MAIN COMPOSITION: Ep01Part1 (also exported as Ep01_Part1 for Root.tsx)
// 100% Unified Daylight Astra Academy Marble Corridor + Diagonal Flash Cut-Ins
// ============================================================================
export const Ep01Part1: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const beat = getSceneBeatAtFrame(frame);
  const local = clamp(frame - beat.startFrame, 0, beat.endFrame - beat.startFrame);
  const dur = Math.max(1, beat.endFrame - beat.startFrame);
  const progress = local / dur;

  // Compute scene camera zoom, focus, pan & impact shake
  let camScale = lerp(
    beat.camera.scaleStart,
    beat.camera.scaleEnd,
    Easing.inOut(Easing.cubic)(progress),
  );
  let panX = beat.camera.panX ? lerp(beat.camera.panX[0], beat.camera.panX[1], progress) : 0;
  const panY = beat.camera.panY ? lerp(beat.camera.panY[0], beat.camera.panY[1], progress) : 0;

  // Transition 1: Smooth 8-frame Camera Whip-Pan blur / slide on entry
  let whipBlurX = 0;
  if (beat.transitionIn === 'whip_pan' && local < 8) {
    const wt = 1 - Easing.out(Easing.cubic)(local / 8);
    panX += wt * 140;
    whipBlurX = wt * 14;
  }

  // Epic 0.15x Slow-Motion Unified Camera Push-In (Frame 3084..3900): scale 1.02 -> 1.38 wrapping BOTH stage & puppets
  const slowStart = beat.vfxTriggers?.slowMoRange?.[0] ?? -1;
  const slowEnd = beat.vfxTriggers?.slowMoRange?.[1] ?? -1;
  const isSlowMo = slowStart >= 0 && frame >= slowStart && frame < slowEnd;
  let camFocusStage: Vec2 = {x: width / 2 + panX * 0.4, y: STAGE_FLOOR_Y - 220 + panY * 0.4};
  if (beat.id === 'scene_05_tembakan_slowmo') {
    const pushT = isSlowMo
      ? Easing.inOut(Easing.cubic)(clamp((frame - slowStart) / (slowEnd - slowStart), 0, 1))
      : 0;
    camScale = isSlowMo ? lerp(1.02, 1.38, pushT) : 1.02;
    camFocusStage = {
      x: lerp(width / 2, 460, pushT),
      y: lerp(STAGE_FLOOR_Y - 220, 1280, pushT),
    };
  } else if (beat.id === 'scene_06_tangan_kosong' && frame < 3938) {
    // Keep climax zoom locked briefly around impact point before easing back out smoothly
    camScale = interpolate(frame, [3900, 3908, 3938], [1.38, 1.32, 1.06], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    camFocusStage = {
      x: lerp(460, width / 2, clamp((frame - 3906) / 32, 0, 1)),
      y: lerp(1280, STAGE_FLOOR_Y - 220, clamp((frame - 3906) / 32, 0, 1)),
    };
  }

  // Impact & Shake states
  const impactStart = beat.vfxTriggers?.impactFrameRange?.[0] ?? -1;
  const impactEnd = beat.vfxTriggers?.impactFrameRange?.[1] ?? -1;
  const isBWImpact = impactStart >= 0 && frame >= impactStart && frame < impactEnd;
  const invertBW = isBWImpact && (frame - impactStart) % 2 === 1;

  let shakeX = 0;
  let shakeY = 0;
  if (
    beat.camera.shakeStartFrame !== undefined &&
    beat.camera.shakeDuration &&
    beat.camera.shakeIntensity
  ) {
    const sEl = frame - beat.camera.shakeStartFrame;
    if (sEl >= 0 && sEl < beat.camera.shakeDuration) {
      const env = Math.exp(-sEl * 0.1);
      shakeX = (random(`ep1-sx-${frame}`) - 0.5) * 2 * beat.camera.shakeIntensity * env;
      shakeY = (random(`ep1-sy-${frame}`) - 0.5) * 2 * beat.camera.shakeIntensity * env;
    }
  }

  // Single Unified Camera Transform applied to ONE container wrapping MagicAcademyStage + all puppets/props
  const hasShake = Math.abs(shakeX) > 0.1 || Math.abs(shakeY) > 0.1;
  const safeCamScale = Math.max(hasShake ? 1.05 : 1.0, camScale);
  const screenFocusAnchorY = height * 0.62;
  const rawTx = width / 2 - camFocusStage.x * safeCamScale;
  const rawTy = screenFocusAnchorY - camFocusStage.y * safeCamScale;
  const clampedTx = clamp(rawTx, width - width * safeCamScale, 0);
  const clampedTy = clamp(rawTy, height - height * safeCamScale, 0);
  const unifiedCameraTransform = `translate(${(clampedTx + shakeX).toFixed(2)}px, ${(clampedTy + shakeY).toFixed(2)}px) scale(${safeCamScale.toFixed(4)})`;

  // Active diagonal cut-ins for current beat (upper-middle band over live corridor stage)
  const activeCutIn = beat.cutIns?.find(
    (c) => frame >= c.startFrame && frame < c.endFrame,
  );

  // Scene 7 Split-Screen Eyes (5040..5400) & Title Typography Slam (5280..5400)
  const isScene7Split = beat.visualMode === 'split_screen' && frame >= 5040;
  const splitSpring = isScene7Split
    ? spring({
        frame: frame - 5040,
        fps,
        config: {damping: 14, stiffness: 230, mass: 0.68},
      })
    : 0;
  const titleFrame = beat.vfxTriggers?.showTitleOverlayFrame ?? 5280;
  const showTitle = isScene7Split && frame >= titleFrame;
  const titleSpring = showTitle
    ? spring({
        frame: Math.max(0, frame - titleFrame),
        fps,
        config: {damping: 12, stiffness: 260, mass: 0.6},
      })
    : 0;
  const titleScale = lerp(1.6, 1, titleSpring);

  // Fast 7-frame Slash Wipe transition overlay between scenes
  const showSlashWipe = beat.transitionIn === 'slash_wipe' && local < 7;
  const slashProg = clamp(local / 7, 0, 1);

  // TODO AUDIO [${beat.id}]: VO=${beat.audioNotes.vo} | SFX=${beat.audioNotes.sfx} | BGM=${beat.audioNotes.bgm}

  return (
    <AbsoluteFill
      data-episode={EP01_PART1_META.episodeId}
      data-theme={EP01_PART1_META.theme}
      data-visual-mode={beat.visualMode}
      style={{
        backgroundColor: isBWImpact ? (invertBW ? '#ffffff' : '#050507') : '#0B0E17',
        overflow: 'hidden',
      }}
    >
      {/* SINGLE UNIFIED CAMERA CONTAINER wrapping MagicAcademyStage + all characters/props together */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          transformOrigin: '0 0',
          transform: unifiedCameraTransform,
          filter: [
            whipBlurX > 0.4 ? `blur(${whipBlurX.toFixed(1)}px)` : '',
            isSlowMo ? 'contrast(1.18) saturate(1.14)' : '',
          ]
            .filter(Boolean)
            .join(' ') || undefined,
        }}
      >
        {isBWImpact ? (
          <AbsoluteFill style={{backgroundColor: invertBW ? '#ffffff' : '#050507'}}>
            <CorridorPuppetLayer beat={beat} globalFrame={frame} />
          </AbsoluteFill>
        ) : (
          <MagicAcademyStage
            cameraPanX={panX * 0.35}
            floorYOverride={STAGE_FLOOR_Y}
            showCrowd
            reflectionContent={
              <CorridorPuppetLayer beat={beat} globalFrame={frame} isReflection />
            }
          >
            {/* Primary Live Puppet Plane (locked 1:1 to MagicAcademyStage floor) */}
            <CorridorPuppetLayer beat={beat} globalFrame={frame} />
          </MagicAcademyStage>
        )}
      </div>

      {/* Epic 0.15x Slow-Motion Speed Lines & Heavy Vignette */}
      {isSlowMo ? (
        <>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none'}}
          >
            <SpeedLines
              frame={Math.round(frame * 0.2)}
              intensity={0.95}
              focus={{x: width * 0.48, y: height * 0.58}}
              width={width}
              height={height}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 46% 58%, rgba(0,212,255,0) 24%, rgba(15,23,42,0.52) 68%, rgba(2,6,23,0.88) 100%)',
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}

      {/* Upper-Middle Diagonal Flash Cut-In (never obscures puppets standing below!) */}
      {activeCutIn ? (
        <DiagonalCutInBanner cue={activeCutIn} globalFrame={frame} />
      ) : null}

      {/* Scene 7 Vertical Diagonal Split-Screen Eyes & Title Slam */}
      {isScene7Split ? (
        <AbsoluteFill style={{pointerEvents: 'none', zIndex: 30}}>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.35 * splitSpring,
              transform: 'rotate(90deg)',
            }}
          >
            <SpeedLines
              frame={frame}
              intensity={0.95}
              focus={{x: width / 2, y: height / 2}}
              width={width}
              height={height}
            />
          </svg>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: 'polygon(0% 0%, 100% 0%, 100% 42%, 0% 56%)',
              background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
              transform: `translateX(${lerp(-width, 0, splitSpring)}px)`,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
              paddingTop: 110,
            }}
          >
            <CharacterCutout character="Leon" cropArea="eyes" width={width * 1.12} height={640} fit="cover" />
          </div>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: 'polygon(0% 58%, 100% 44%, 100% 100%, 0% 100%)',
              background: 'linear-gradient(135deg, #f8fafc 0%, #fef08a 100%)',
              transform: `translateX(${lerp(width, 0, splitSpring)}px)`,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              paddingBottom: 290,
            }}
          >
            <CharacterCutout character="Raka" cropArea="eyes" width={width * 1.12} height={640} fit="cover" />
          </div>

          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0}}>
            <line x1={0} y1={height * 0.57} x2={width} y2={height * 0.43} stroke="#ffffff" strokeWidth={12} />
            <line x1={0} y1={height * 0.57} x2={width} y2={height * 0.43} stroke="#eab308" strokeWidth={4} />
          </svg>

          {showTitle ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                paddingBottom: 120,
                transform: `scale(${titleScale})`,
                opacity: clamp((frame - titleFrame) / 5, 0, 1),
              }}
            >
              <div
                style={{
                  backgroundColor: 'rgba(5, 5, 7, 0.94)',
                  borderTop: '5px solid #eab308',
                  borderBottom: '5px solid #eab308',
                  padding: '26px 40px',
                  textAlign: 'center',
                  boxShadow: '0 16px 48px rgba(0, 0, 0, 0.9)',
                }}
              >
                <div
                  style={{
                    color: '#fde047',
                    fontFamily: 'Arial Black, Impact, sans-serif',
                    fontSize: 48,
                    letterSpacing: 5,
                    lineHeight: 1.08,
                  }}
                >
                  AKADEMI SIHIR: CLASS ZERO
                </div>
                <div
                  style={{
                    color: '#ffffff',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: 30,
                    fontWeight: 900,
                    letterSpacing: 4,
                    marginTop: 10,
                  }}
                >
                  LENCANA NOL
                </div>
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      ) : null}

      {/* Fast 6-8 Frame Diagonal Slash Wipe Transition */}
      {showSlashWipe ? (
        <div
          style={{
            position: 'absolute',
            left: -200,
            right: -200,
            top: -120,
            bottom: -120,
            background:
              'linear-gradient(90deg, rgba(254,240,138,0) 0%, rgba(254,240,138,0.85) 50%, rgba(255,255,255,0) 100%)',
            transform: `translateX(${lerp(-width * 1.4, width * 1.4, Easing.out(Easing.exp)(slashProg))}px) skewX(-18deg)`,
            pointerEvents: 'none',
            zIndex: 40,
          }}
        />
      ) : null}

      <SubtitleOverlay safeBottomPx={110} />
    </AbsoluteFill>
  );
};

export const Ep01_Part1 = Ep01Part1;
