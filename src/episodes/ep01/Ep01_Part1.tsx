import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  Sequence,
  Series,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {AcademyCorridorBg} from '../../assets/ep01/AcademyCorridorBg';
import {
  Sprite_Leon_Gasp,
  Sprite_Nadia_Shock,
} from '../../assets/ep01/CharacterSprites';
import {
  CU_Badge_0,
  CU_Badge_1,
  CU_Boot_Card,
  CU_Eyes_SplitScreen,
  CU_Raka_SmokeHand,
} from '../../assets/ep01/CloseUpInserts';
import {CharacterCutout} from '../../components/CharacterCutout';
import {ShatterBurst, SpeedLines} from '../../components/EffectsLayer';
import {MagicCircle} from '../../components/MagicCircle';
import {StickmanRig, type StickmanPose} from '../../components/StickmanRig';
import {SubtitleOverlay} from '../../components/SubtitleOverlay';
import {lerp} from '../../utils/ik';
import {EP01_PART1_SCENES} from './part1Script';

/**
 * Maps 450x800 StickmanRig world space responsively onto both 1080x1920 (9:16)
 * and 1920x1080 (16:9) without floating or clipping.
 */
const getStageTransform = (width: number, height: number) => {
  const isPortrait = height > width;
  if (isPortrait) {
    const scale = width / 450;
    return {
      isPortrait: true,
      scale,
      offsetX: 0,
      offsetY: 0,
      transform: `scale(${scale})`,
    };
  }
  const scale = (height / 1080) * 1.65;
  const offsetX = (width - 450 * scale) / 2;
  const offsetY = -195 * (height / 1080);
  return {
    isPortrait: false,
    scale,
    offsetX,
    offsetY,
    transform: `translate(${offsetX}, ${offsetY}) scale(${scale})`,
  };
};

// ============================================================================
// SCENE 1 (00:00 - 00:10 | Frames 0..599): Hook & Dunia Kasta
// ============================================================================
const Scene1_HookKasta: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;

  // TODO AUDIO: [BGM: Bass rendah (low drone) & denting piano misterius masuk & 00:00 (frame 0)]
  // TODO AUDIO: [VO RAKA: "Di Akademi Astra, bakat sihir adalah segalanya..." & 00:00.3 (frame 20)]
  // TODO AUDIO: [SFX: Gema langkah sepatu berat di lantai marmer & 00:05.3 (frame 320)]
  // TODO AUDIO: [SFX: Suara kartu ujian terinjak (krek) & 00:06.5 (frame 390)]

  const pushScale = interpolate(frame, [0, 195], [1.0, 1.15], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const flareX = interpolate(frame, [20, 150], [-420, width + 420], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  // 190..320: Slow pan showcase of Astra Academy corridor
  const corridorPanX = interpolate(frame, [190, 320], [-95, 95], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 315..345: Whip pan down to black shoe stomping white exam card
  const corridorWhipY = interpolate(frame, [315, 342], [0, -height], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const bootWhipY = interpolate(frame, [322, 348], [height, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const whipBlur =
    frame >= 318 && frame <= 346
      ? Math.sin(((frame - 318) / 28) * Math.PI) * 15
      : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0b1120',
        overflow: 'hidden',
        filter: whipBlur > 0.5 ? `blur(${whipBlur.toFixed(1)}px)` : undefined,
      }}
    >
      {/* Part 1A (0..195): Extreme Close-Up Lencana Emas 1 + Lens Flare */}
      {frame < 195 ? (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            scale: `${pushScale}`,
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0}}
          >
            <defs>
              <linearGradient id="s1-suit" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="55%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
            </defs>
            <rect width={width} height={height} fill="url(#s1-suit)" />
            <line
              x1={width * 0.14}
              y1={0}
              x2={width * 0.36}
              y2={height}
              stroke="#eab308"
              strokeWidth={14}
              opacity={0.75}
            />
            <line
              x1={width * 0.165}
              y1={0}
              x2={width * 0.385}
              y2={height}
              stroke="#fef08a"
              strokeWidth={3}
              opacity={0.6}
            />
          </svg>

          <CU_Badge_1
            width={isPortrait ? 520 : 480}
            height={isPortrait ? 600 : 560}
          />

          <div
            style={{
              position: 'absolute',
              left: flareX,
              top: 0,
              width: 340,
              height: '100%',
              background:
                'linear-gradient(90deg, rgba(254,249,195,0) 0%, rgba(254,249,195,0.5) 50%, rgba(255,255,255,0) 100%)',
              transform: 'skewX(-22deg)',
              pointerEvents: 'none',
            }}
          />
        </AbsoluteFill>
      ) : null}

      {/* Part 1B (190..345): Slow pan across Astra Academy marble corridor */}
      {frame >= 190 && frame < 346 ? (
        <AbsoluteFill
          style={{
            translate: `0px ${corridorWhipY}px`,
            opacity: interpolate(frame, [190, 204], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <AcademyCorridorBg cameraPanX={corridorPanX} crowdSpeedMultiplier={0.7} />
        </AbsoluteFill>
      ) : null}

      {/* Part 1C (322..599): Whip pan down to Black Boot Stomping White Exam Card */}
      {frame >= 322 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#e7dfd0',
            justifyContent: 'center',
            alignItems: 'center',
            translate: `0px ${bootWhipY}px`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, #dfd4c2 0%, #efe7d9 45%, #cbbba2 100%)',
            }}
          />
          <Sequence from={322} layout="none">
            <CU_Boot_Card
              width={isPortrait ? 1080 : 1260}
              height={isPortrait ? 690 : 805}
              stompFrame={68}
            />
          </Sequence>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 2 (00:10 - 00:24 | Frames 600..1439): Intimidasi & Tekanan (StickmanRig)
// ============================================================================
const Scene2_IntimidasiTekanan: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const stage = getStageTransform(width, height);

  // TODO AUDIO: [SFX: Bisik-bisik kerumunan murid & tawa kecil dua pengikut & 00:10 (frame 600)]
  // TODO AUDIO: [VO NADIA: "Leon, tolong angkat kakimu..." & 00:10.4 (frame 625)]
  // TODO AUDIO: [SFX: Dengung listrik halus kristal biru tongkat Leon & 00:13 (frame 780)]
  // TODO AUDIO: [VO LEON: "Ujian kenaikan kelas? Peringkat 42 kayak lu..." & 00:16.25 (frame 975)]

  const panX = interpolate(frame, [0, 840], [-30, 30], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const camZoom = interpolate(frame, [0, 840], [1.02, 1.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Nadia kneeling low in foreground-left
  const nadiaTremble = Math.sin(frame * 0.24) * 1.6;
  const nadiaFloorY = 696;
  const nadiaPose: StickmanPose = {
    hip: {x: 122 + panX * 0.14, y: 634 + nadiaTremble},
    torsoAngle: 18,
    headTilt: 10,
    leftHandTarget: {x: 184 + panX * 0.14, y: 676 + nadiaTremble},
    rightHandTarget: {x: 192 + panX * 0.14, y: 682 - nadiaTremble * 0.5},
    leftFootTarget: {x: 68 + panX * 0.14, y: nadiaFloorY},
    rightFootTarget: {x: 84 + panX * 0.14, y: nadiaFloorY - 4},
    leftArmBend: 1,
    rightArmBend: 1,
    leftLegBend: -1,
    rightLegBend: -1,
  };

  // Leon standing arrogantly spinning his blue crystal wand slightly
  const wandSpinAngle = 150 + Math.sin(frame * 0.12) * 28;
  const leonSway = Math.sin(frame * 0.08) * 1.6;
  const leonFloorY = 612;
  const leonPose: StickmanPose = {
    hip: {x: 310 + panX * 0.08, y: 508 + leonSway},
    torsoAngle: -5,
    headTilt: 8,
    leftHandTarget: {x: 332 + panX * 0.08, y: 498 + leonSway},
    rightHandTarget: {
      x: 244 + panX * 0.08 + Math.cos(frame * 0.12) * 5,
      y: 500 + leonSway + Math.sin(frame * 0.12) * 5,
    },
    leftFootTarget: {x: 282 + panX * 0.08, y: leonFloorY},
    rightFootTarget: {x: 340 + panX * 0.08, y: leonFloorY},
    leftArmBend: 1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  // Two silhouette followers chuckling behind Leon
  const chuckle1 = Math.sin(frame * 0.36) * 2.5;
  const chuckle2 = Math.cos(frame * 0.33) * 2.5;
  const lackey1Pose: StickmanPose = {
    hip: {x: 238 + panX * 0.05, y: 496 + chuckle1},
    torsoAngle: -4,
    headTilt: chuckle1 * 1.4,
    leftHandTarget: {x: 220 + panX * 0.05, y: 486},
    rightHandTarget: {x: 256 + panX * 0.05, y: 492},
    leftFootTarget: {x: 218 + panX * 0.05, y: 595},
    rightFootTarget: {x: 258 + panX * 0.05, y: 595},
  };
  const lackey2Pose: StickmanPose = {
    hip: {x: 378 + panX * 0.05, y: 498 + chuckle2},
    torsoAngle: -6,
    headTilt: chuckle2 * 1.4,
    leftHandTarget: {x: 356 + panX * 0.05, y: 486},
    rightHandTarget: {x: 392 + panX * 0.05, y: 492},
    leftFootTarget: {x: 358 + panX * 0.05, y: 597},
    rightFootTarget: {x: 398 + panX * 0.05, y: 597},
  };

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, scale: `${camZoom}`}}>
        <AcademyCorridorBg cameraPanX={panX} crowdSpeedMultiplier={0.55}>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <g transform={stage.transform}>
              {/* Ground shadows */}
              <ellipse
                cx={leonPose.hip.x}
                cy={leonFloorY + 2}
                rx={36}
                ry={6}
                fill="#0284c7"
                opacity={0.28}
              />
              <ellipse
                cx={nadiaPose.hip.x}
                cy={nadiaFloorY + 4}
                rx={42}
                ry={7}
                fill="#0f172a"
                opacity={0.28}
              />

              {/* Two silhouette followers laughing lightly */}
              <StickmanRig
                id="ep1-s2-lackey-1"
                pose={lackey1Pose}
                opacity={0.62}
                appearance={{strokeColor: '#1e293b', strokeWidth: 9}}
              />
              <StickmanRig
                id="ep1-s2-lackey-2"
                pose={lackey2Pose}
                opacity={0.62}
                appearance={{strokeColor: '#1e293b', strokeWidth: 9}}
              />

              {/* White exam card on floor */}
              <polygon
                points={`${190 + panX * 0.14},692 ${220 + panX * 0.14},688 ${228 + panX * 0.14},698 ${198 + panX * 0.14},702`}
                fill="#f8fafc"
                stroke="#64748b"
                strokeWidth={1.2}
              />

              {/* Leon stickman with aura & crystal wand */}
              <StickmanRig
                id="ep1-s2-leon"
                character="leon"
                facing={-1}
                wandHand="right"
                wandAngleDeg={wandSpinAngle}
                pose={leonPose}
                appearance={{auraIntensity: 1.05}}
              />

              {/* Wand tip glowing mana particles */}
              {Array.from({length: 8}).map((_, i) => {
                const cyc = ((frame + i * 6) % 36) / 36;
                const px = 190 + panX * 0.08 + (random(`s2-wpx-${i}`) - 0.5) * 24;
                const py = 524 - cyc * 40;
                return (
                  <circle
                    key={i}
                    cx={px}
                    cy={py}
                    r={(1.5 + random(`s2-wr-${i}`) * 2) * (1 - cyc)}
                    fill="#7dd3fc"
                    opacity={(1 - cyc) * 0.9}
                  />
                );
              })}

              {/* Nadia kneeling foreground */}
              <StickmanRig
                id="ep1-s2-nadia"
                character="nadia"
                facing={1}
                pose={nadiaPose}
                proportions={{
                  torsoLength: 88,
                  upperArm: 48,
                  forearm: 46,
                  thigh: 52,
                  shin: 50,
                }}
              />
            </g>
          </svg>
        </AcademyCorridorBg>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 3 (00:24 - 00:36 | Frames 1440..2159): Teguran & Ancaman (Manhwa Close-Up)
// ============================================================================
const Scene3_TeguranAncaman: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isPortrait = height > width;

  // TODO AUDIO: [VO NADIA: "Raka nggak selemah yang kamu kira!" & 00:24.4 (frame 1465)]
  // TODO AUDIO: [SFX: Percikan listrik statis (zap!) di ujung tongkat Leon & 00:29.8 (frame 1790)]
  // TODO AUDIO: [VO LEON: "Oh ya? Terus di mana jagoan tanpa mana lu..." & 00:30.25 (frame 1815)]
  // TODO AUDIO: [SFX: Gumaman murid sekitar makin ramai & 00:32 (frame 1920)]

  // 0..365: CU_Nadia_Defiant slow zoom-in with floating dust motes
  if (frame < 365) {
    const nadiaZoom = interpolate(frame, [0, 365], [1.0, 1.14], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    });
    const tremble = Math.sin(frame * 0.4) * 1.5;

    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AcademyCorridorBg crowdSpeedMultiplier={0.35}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              paddingBottom: isPortrait ? 180 : 60,
              scale: `${nadiaZoom}`,
              translate: `${tremble}px 0px`,
            }}
          >
            <CharacterCutout
              character="Nadia"
              cropArea="face"
              width={isPortrait ? 780 : 620}
            />
          </div>

          {/* Floating light dust motes */}
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            {Array.from({length: 14}).map((_, i) => {
              const mx = random(`s3-mx-${i}`) * width + Math.sin(frame * 0.03 + i) * 22;
              const my = random(`s3-my-${i}`) * height * 0.75 - ((frame * 0.6) % 120);
              const mr = 2 + random(`s3-mr-${i}`) * 4;
              return (
                <circle
                  key={i}
                  cx={mx}
                  cy={my}
                  r={mr}
                  fill="#fef9c3"
                  opacity={0.55}
                />
              );
            })}
          </svg>
        </AcademyCorridorBg>
      </AbsoluteFill>
    );
  }

  // 365..720: Sprite_Leon_Annoyed leaning in with blue static sparks
  const leanIn = interpolate(frame, [365, 420], [1.02, 1.15], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const zapFlicker = Math.floor(frame / 3) % 4 === 0 ? 1 : 0.35;

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AcademyCorridorBg crowdSpeedMultiplier={0.5}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            paddingBottom: isPortrait ? 160 : 50,
            scale: `${leanIn}`,
          }}
        >
          <CharacterCutout
            character="Leon"
            cropArea="face"
            width={isPortrait ? 800 : 640}
          />
        </div>

        {/* Small static lightning arcs near corner */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: zapFlicker}}
        >
          <polyline
            points={`${width * 0.12},${height * 0.56} ${width * 0.18},${height * 0.52} ${width * 0.15},${height * 0.48} ${width * 0.24},${height * 0.44}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={`${width * 0.85},${height * 0.48} ${width * 0.78},${height * 0.44} ${width * 0.82},${height * 0.4} ${width * 0.74},${height * 0.36}`}
            fill="none"
            stroke="#7dd3fc"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </AcademyCorridorBg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 4 (00:36 - 00:50 | Frames 2160..2999): Kemunculan Raka
// ============================================================================
const Scene4_KemunculanRaka: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const stage = getStageTransform(width, height);
  const isPortrait = height > width;

  // TODO AUDIO: [SFX: Langkah kaki sepatu usang Raka melangkah mantap & 00:36 (frame 2160)]
  // TODO AUDIO: [VO RAKA: "Gue di sini, Leon." & 00:38 (frame 2280)]
  // TODO AUDIO: [VO LEON: "Akhirnya nongol juga lu..." & 00:41 (frame 2460)]
  // TODO AUDIO: [SFX: Suasana koridor langsung hening total (silence drop) & 00:46.7 (frame 2800)]
  // TODO AUDIO: [VO RAKA: "Angkat kaki lu." & 00:47.1 (frame 2825)]

  const rimPulse = 0.55 + Math.sin(frame * 0.14) * 0.3;

  // 0..105: Close-up worn shoes stepping in on marble floor, then tilt up to CU_Badge_0 (95..220)
  if (frame < 215) {
    const stepProgress = interpolate(frame, [0, 85], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const tiltUpOffset = interpolate(frame, [85, 130], [0, -height], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const badgeTiltIn = interpolate(frame, [95, 140], [height, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    return (
      <AbsoluteFill style={{backgroundColor: '#09090b', overflow: 'hidden'}}>
        {/* Worn shoes stepping firmly */}
        {frame < 135 ? (
          <AbsoluteFill
            style={{
              backgroundColor: '#dfd4c2',
              translate: `0px ${tiltUpOffset}px`,
            }}
          >
            <svg
              width={width}
              height={height}
              viewBox="0 0 1080 1920"
              preserveAspectRatio="xMidYMid slice"
              style={{display: 'block'}}
            >
              <rect width="1080" height="1920" fill="#d3c2a6" />
              <line x1="0" y1="1120" x2="1080" y2="1120" stroke="#9a825b" strokeWidth="5" />
              {/* Back leg shoe */}
              <g transform={`translate(${lerp(-140, 290, stepProgress)}, 1160)`}>
                <path d="M 40 -260 L 160 -260 L 170 40 L 30 40 Z" fill="#18181b" />
                <path
                  d="M 20 35 L 180 35 L 270 110 C 282 126 270 144 235 145 L 15 145 Z"
                  fill="#27272a"
                  stroke="#09090b"
                  strokeWidth="4"
                />
              </g>
              {/* Lead worn shoe planting */}
              <g
                transform={`translate(${lerp(240, 560, stepProgress)}, ${1230 - Math.sin(stepProgress * Math.PI) * 55})`}
              >
                <path d="M 40 -280 L 165 -280 L 175 40 L 30 40 Z" fill="#111827" />
                <path
                  d="M 20 35 L 185 35 L 280 112 C 292 128 280 146 245 146 L 15 146 Z"
                  fill="#1f2937"
                  stroke="#09090b"
                  strokeWidth="4"
                />
                {/* Scuff marks on worn shoe */}
                <line x1="185" y1="96" x2="225" y2="112" stroke="#64748b" strokeWidth="3" />
              </g>
            </svg>
          </AbsoluteFill>
        ) : null}

        {/* Dull Bronze Badge 0 tilt-up */}
        {frame >= 95 ? (
          <AbsoluteFill
            style={{
              backgroundColor: '#09090b',
              justifyContent: 'center',
              alignItems: 'center',
              translate: `0px ${badgeTiltIn}px`,
            }}
          >
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              style={{position: 'absolute', inset: 0}}
            >
              <rect width={width} height={height} fill="#111827" />
              <line
                x1={width * 0.18}
                y1={0}
                x2={width * 0.36}
                y2={height}
                stroke="#785c3a"
                strokeWidth={10}
                opacity={0.5}
              />
            </svg>
            <CU_Badge_0
              width={isPortrait ? 520 : 460}
              height={isPortrait ? 600 : 540}
            />
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>
    );
  }

  // 215..645: StickmanRig mode — crowd parts & Raka confronts Leon in corridor
  if (frame < 645) {
    const walkT = interpolate(frame, [215, 295], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const rakaX = lerp(90, 155, walkT);
    const walkCycle = walkT * Math.PI * 2.5;
    const walkAmp = 1 - Math.pow(walkT, 3);
    const stepSwing = Math.sin(walkCycle) * 24 * walkAmp;
    const crowdPart = interpolate(frame, [215, 310], [0, 150], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    });

    const rakaPose: StickmanPose = {
      hip: {x: rakaX, y: 534 - Math.abs(Math.sin(walkCycle)) * 4 * walkAmp},
      torsoAngle: 4,
      headTilt: -2,
      leftHandTarget: {x: rakaX + 18 - stepSwing * 0.7, y: 492},
      rightHandTarget: {x: rakaX + 20 + stepSwing * 0.7, y: 492},
      leftFootTarget: {x: rakaX + stepSwing + 18, y: 635},
      rightFootTarget: {x: rakaX - stepSwing - 18, y: 635},
      leftArmBend: 1,
      rightArmBend: 1,
      leftLegBend: -1,
      rightLegBend: -1,
    };

    const leonPose: StickmanPose = {
      hip: {x: 325, y: 530},
      torsoAngle: -6,
      headTilt: 6,
      leftHandTarget: {x: 345, y: 518},
      rightHandTarget: {x: 262, y: 522},
      leftFootTarget: {x: 295, y: 635},
      rightFootTarget: {x: 356, y: 635},
      leftArmBend: 1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    };

    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AcademyCorridorBg
          cameraPanX={crowdPart * 0.45}
          crowdSpeedMultiplier={frame < 330 ? 1.4 : 0.08}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0}}
          >
            <g transform={stage.transform}>
              <ellipse cx={rakaPose.hip.x} cy={637} rx={34} ry={6} fill="#0f172a" opacity={0.28} />
              <ellipse cx={leonPose.hip.x} cy={637} rx={34} ry={6} fill="#0284c7" opacity={0.28} />

              <g style={{filter: `drop-shadow(-6px 0px 10px rgba(56, 189, 248, ${rimPulse}))`}}>
                <StickmanRig
                  id="ep1-s4-raka"
                  character="raka"
                  facing={1}
                  pose={rakaPose}
                />
              </g>

              <StickmanRig
                id="ep1-s4-leon"
                character="leon"
                facing={-1}
                wandHand="right"
                wandAngleDeg={155}
                pose={leonPose}
              />
            </g>
          </svg>
        </AcademyCorridorBg>
      </AbsoluteFill>
    );
  }

  // 645..840: Hard cut to Manhwa Close-Up Raka ("Angkat kaki lu.") with blue rim light
  const faceZoom = interpolate(frame, [645, 840], [1.04, 1.15], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AcademyCorridorBg crowdSpeedMultiplier={0.05}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            paddingBottom: isPortrait ? 140 : 40,
            scale: `${faceZoom}`,
            filter: `drop-shadow(-10px 0px 16px rgba(56, 189, 248, ${rimPulse}))`,
          }}
        >
          <CharacterCutout
            character="Raka"
            cropArea="face"
            width={isPortrait ? 780 : 620}
          />
        </div>
      </AcademyCorridorBg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 5 (00:50 - 01:05 | Frames 3000..3899): Tembakan & Slow-Motion
// ============================================================================
const Scene5_TembakanSlowMo: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const stage = getStageTransform(width, height);
  const isPortrait = height > width;

  // TODO AUDIO: [SFX: Desing lingkaran sihir (shing!) & 00:50.3 (frame 3020)]
  // TODO AUDIO: [VO LEON: "Nggak tahu diri lu! Minggir!" & 00:50.4 (frame 3025)]
  // TODO AUDIO: [SFX: Ledakan tembakan sihir (BLAM!) & 00:53.3 (frame 3200)]
  // TODO AUDIO: [VO NADIA: "Raka, menghindar!" & 00:54.75 (frame 3285)]
  // TODO AUDIO: [SFX: Bass drop / whoosh berat melambat saat slow-mo 0.2x + detak jantung & 00:58 (frame 3480)]

  // Cut 5A (0..275): StickmanRig Leon casts MagicCircle & blasts blue energy projectile
  if (frame < 275) {
    const circleScale = interpolate(frame, [15, 70], [0, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.back(1.3)),
    });
    const thrust = interpolate(frame, [120, 200], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const fireProgress = interpolate(frame, [195, 275], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    });
    const projX = interpolate(fireProgress, [0, 1], [150, -100]);
    const projY = interpolate(fireProgress, [0, 1], [440, 480]);

    const leonCastPose: StickmanPose = {
      hip: {x: lerp(330, 298, thrust), y: 530},
      torsoAngle: lerp(8, -24, thrust),
      headTilt: lerp(-4, 12, thrust),
      leftHandTarget: {x: 324, y: 470},
      rightHandTarget: {
        x: lerp(362, 208, thrust),
        y: lerp(420, 445, thrust),
      },
      leftFootTarget: {x: 268 - thrust * 18, y: 635},
      rightFootTarget: {x: 360, y: 635},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    };

    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AcademyCorridorBg
          cameraPanX={-30 + fireProgress * -50}
          crowdSpeedMultiplier={0.4}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <g transform={stage.transform}>
              <ellipse cx={leonCastPose.hip.x} cy={637} rx={38} ry={7} fill="#0284c7" opacity={0.3} />
              <StickmanRig
                id="ep1-s5-leon-cast"
                character="leon"
                facing={-1}
                wandHand="right"
                wandAngleDeg={lerp(-140, -172, thrust)}
                pose={leonCastPose}
                appearance={{auraIntensity: 1.45}}
              />
              <MagicCircle
                center={{x: 150, y: 440}}
                radius={76}
                scale={circleScale}
                opacity={0.96}
                rotationDeg={frame * 7.5}
                chargeIntensity={1.35}
                damageStage={0}
              />
              {frame >= 190 ? (
                <g transform={`translate(${projX}, ${projY})`}>
                  <ellipse rx={55} ry={22} fill="#38bdf8" opacity={0.45} />
                  <ellipse rx={34} ry={12} fill="#bae6fd" opacity={0.85} />
                  <ellipse rx={18} ry={7} fill="#ffffff" />
                </g>
              ) : null}
            </g>
          </svg>
        </AcademyCorridorBg>
      </AbsoluteFill>
    );
  }

  // Cut 5B (275..480): Manhwa Close-Up Nadia panic face ("Raka, menghindar!")
  if (frame < 480) {
    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AcademyCorridorBg crowdSpeedMultiplier={0.2}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              paddingBottom: isPortrait ? 150 : 50,
            }}
          >
            <Sequence from={275} layout="none">
              <Sprite_Nadia_Shock
                cropArea="face"
                width={isPortrait ? 780 : 620}
                triggerFrame={0}
              />
            </Sequence>
          </div>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(15,23,42,0.52) 100%)',
              pointerEvents: 'none',
            }}
          />
        </AcademyCorridorBg>
      </AbsoluteFill>
    );
  }

  // Cut 5C (480..900 | 00:58 - 01:05): 0.2x Slow-Motion projectile + Raka StickmanRig raising hand + heartbeat
  const localSlow = frame - 480; // 0..420 (7 seconds)
  const raiseSpring = spring({
    frame: Math.max(0, localSlow - 14),
    fps,
    config: {damping: 16, stiffness: 110, mass: 0.9},
  });

  // 0..75: Fast streak; 75..420 (00:58..01:05): 0.2x slow-motion creep
  const fastPart = interpolate(localSlow, [0, 75], [0, 0.72], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const slowMoPart = interpolate(localSlow, [75, 420], [0, 0.24], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const orbT = localSlow < 75 ? fastPart : 0.72 + slowMoPart;
  const orbX = interpolate(orbT, [0, 1], [-45, 178]);
  const orbY = interpolate(orbT, [0, 1], [310, 430]);

  // Subtle lub-dub heartbeat camera zoom pulse during 0.2x slow-mo
  const beatCycle = (localSlow % 60) / 60;
  const heartbeatPulse =
    localSlow >= 75
      ? (Math.exp(-Math.pow((beatCycle - 0.12) * 14, 2)) * 0.035 +
          Math.exp(-Math.pow((beatCycle - 0.28) * 14, 2)) * 0.022)
      : 0;
  const slowMoZoom =
    interpolate(localSlow, [0, 420], [1.02, 1.3], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }) + heartbeatPulse;

  const speedLineIntensity = localSlow < 75 ? 0.95 : 0.22;

  const rakaBlockPose: StickmanPose = {
    hip: {x: 278, y: 530},
    torsoAngle: -6,
    headTilt: 4,
    leftHandTarget: {x: 298, y: 505},
    rightHandTarget: {
      x: lerp(266, 200, raiseSpring),
      y: lerp(516, 434, raiseSpring),
    },
    leftFootTarget: {x: 245, y: 635},
    rightFootTarget: {x: 312, y: 635},
    leftArmBend: -1,
    rightArmBend: -1,
    leftLegBend: 1,
    rightLegBend: 1,
  };

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, scale: `${slowMoZoom}`}}>
        <AcademyCorridorBg crowdSpeedMultiplier={localSlow < 75 ? 1.0 : 0.2}>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <SpeedLines
              frame={localSlow < 75 ? localSlow : Math.floor(localSlow * 0.2)}
              intensity={speedLineIntensity}
              focus={{
                x: stage.offsetX + orbX * stage.scale,
                y: stage.offsetY + orbY * stage.scale,
              }}
              width={width}
              height={height}
            />

            <g transform={stage.transform}>
              <ellipse cx={rakaBlockPose.hip.x} cy={637} rx={34} ry={6} fill="#0f172a" opacity={0.28} />
              <StickmanRig
                id="ep1-s5-raka-raise"
                character="raka"
                facing={-1}
                pose={rakaBlockPose}
              />

              <defs>
                <radialGradient id="s5-orb" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="35%" stopColor="#bae6fd" />
                  <stop offset="70%" stopColor="#0ea5e9" stopOpacity={0.75} />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                </radialGradient>
              </defs>
              <g transform={`translate(${orbX}, ${orbY})`}>
                <circle r={50} fill="url(#s5-orb)" />
                <circle r={22} fill="#e0f2fe" opacity={0.9} />
                <circle r={12} fill="#ffffff" />
              </g>
            </g>
          </svg>
        </AcademyCorridorBg>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 6 (01:05 - 01:18 | Frames 3900..4679): Tangan Kosong Tanpa Mana
// ============================================================================
const Scene6_TanganKosong: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const stage = getStageTransform(width, height);
  const isPortrait = height > width;

  // TODO AUDIO: [SFX: Dentuman benturan berat (THUD!) + energi pecah seperti kaca (shatter) & 01:05 (frame 3900)]
  // TODO AUDIO: [VO LEON: "Hah?! Dia nahan itu... pakai tangan kosong?!" & 01:06.6 (frame 3995)]
  // TODO AUDIO: [SFX: Desis asap panas dari telapak tangan Raka & 01:07.2 (frame 4030)]
  // TODO AUDIO: [VO NADIA: "Raka..." & 01:14.1 (frame 4445)]

  // 3-frame high-contrast B&W Impact Frame (0, 1, 2)
  if (frame < 3) {
    const invert = frame === 1;
    const impactPose: StickmanPose = {
      hip: {x: 270, y: 530},
      torsoAngle: -8,
      headTilt: 4,
      leftHandTarget: {x: 295, y: 505},
      rightHandTarget: {x: 185, y: 432},
      leftFootTarget: {x: 235, y: 635},
      rightFootTarget: {x: 310, y: 635},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    };

    return (
      <AbsoluteFill style={{backgroundColor: invert ? '#ffffff' : '#050507'}}>
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{position: 'absolute', inset: 0}}
        >
          <polygon
            points={`${width * 0.44},${height * 0.14} ${width * 0.5},${height * 0.44} ${width * 0.94},${height * 0.52} ${width * 0.5},${height * 0.58} ${width * 0.44},${height * 0.88} ${width * 0.36},${height * 0.58} ${width * 0.04},${height * 0.52} ${width * 0.36},${height * 0.44}`}
            fill={invert ? '#050507' : '#ffffff'}
          />
          <g transform={stage.transform}>
            <StickmanRig
              id="ep1-s6-impact"
              character="raka"
              facing={-1}
              pose={impactPose}
              appearance={{
                strokeColor: invert ? '#050507' : '#ffffff',
                headFill: invert ? '#050507' : '#ffffff',
                badgeFill: invert ? '#050507' : '#ffffff',
                badgeTextColor: invert ? '#ffffff' : '#050507',
                badgeBorderColor: invert ? '#ffffff' : '#050507',
              }}
            />
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  const shakeDecay = frame < 42 ? 1 - (frame - 3) / 39 : 0;
  const shakeX = (random(`s6-sx-${frame}`) - 0.5) * 48 * shakeDecay;
  const shakeY = (random(`s6-sy-${frame}`) - 0.5) * 48 * shakeDecay;

  // 3..315: Heavy camera shake + blue shatter particles + CU_Raka_SmokeHand (Raka.jpg hand)
  if (frame < 315) {
    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            translate: `${shakeX}px ${shakeY}px`,
          }}
        >
          <AcademyCorridorBg crowdSpeedMultiplier={0.2}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                paddingBottom: isPortrait ? 140 : 40,
              }}
            >
              <CU_Raka_SmokeHand
                width={isPortrait ? 640 : 520}
                height={isPortrait ? 820 : 660}
              />
            </div>

            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
            >
              <ShatterBurst
                id="s6-shatter"
                origin={{x: width / 2, y: height * 0.43}}
                elapsedFrames={frame - 3}
                particleCount={56}
                spreadScale={1.5}
                floorY={height * 0.76}
              />
            </svg>
          </AcademyCorridorBg>
        </div>
      </AbsoluteFill>
    );
  }

  // 315..410: Leon StickmanRig stumbles back half a step in shock
  if (frame < 410) {
    const recoilT = interpolate(frame, [315, 365], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const leonRecoilPose: StickmanPose = {
      hip: {x: lerp(225, 275, recoilT), y: 532 + Math.sin(recoilT * Math.PI) * 8},
      torsoAngle: lerp(4, 15, recoilT),
      headTilt: -8,
      leftHandTarget: {x: lerp(180, 222, recoilT), y: 455},
      rightHandTarget: {x: lerp(200, 242, recoilT), y: 482},
      leftFootTarget: {x: lerp(195, 234, recoilT), y: 635},
      rightFootTarget: {x: lerp(255, 314, recoilT), y: 635},
      leftArmBend: -1,
      rightArmBend: -1,
      leftLegBend: 1,
      rightLegBend: 1,
    };

    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AcademyCorridorBg crowdSpeedMultiplier={0.15}>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{position: 'absolute', inset: 0}}
          >
            <g transform={stage.transform}>
              <ellipse cx={leonRecoilPose.hip.x} cy={637} rx={36} ry={6} fill="#0284c7" opacity={0.28} />
              <StickmanRig
                id="ep1-s6-leon-recoil"
                character="leon"
                facing={-1}
                wandHand="right"
                wandAngleDeg={128}
                pose={leonRecoilPose}
                appearance={{auraIntensity: 0.75}}
              />
            </g>
          </svg>
        </AcademyCorridorBg>
      </AbsoluteFill>
    );
  }

  // 410..540: Sprite_Leon_Gasp (Leon.jpg face), then 540..780: Nadia amazed/relieved face
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AcademyCorridorBg crowdSpeedMultiplier={0.15}>
        {frame < 540 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              paddingBottom: isPortrait ? 160 : 50,
            }}
          >
            <Sequence from={410} layout="none">
              <Sprite_Leon_Gasp
                cropArea="face"
                width={isPortrait ? 780 : 620}
                triggerFrame={0}
              />
            </Sequence>
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              paddingBottom: isPortrait ? 160 : 50,
            }}
          >
            <Sequence from={540} layout="none">
              <Sprite_Nadia_Shock
                cropArea="face"
                width={isPortrait ? 740 : 600}
                triggerFrame={0}
              />
            </Sequence>
          </div>
        )}
      </AcademyCorridorBg>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 7 (01:18 - 01:30 | Frames 4680..5399): Cliffhanger Tantangan Duel
// ============================================================================
const Scene7_CliffhangerDuel: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const stage = getStageTransform(width, height);
  const isPortrait = height > width;

  // TODO AUDIO: [SFX: Detak jantung berat (lub-dub) & 01:18 (frame 4680)]
  // TODO AUDIO: [VO RAKA: "Aturan Pasal 7: Duel Peringkat Resmi..." & 01:18.4 (frame 4705)]
  // TODO AUDIO: [SFX: Efek tebasan logam saat judul episode muncul & 01:28 (frame 5280)]
  // TODO AUDIO: [BGM: Berhenti mendadak (hard cut) & 01:29.5 (frame 5370)]

  // Part 7A (0..290): Sprite_Raka_Point (StickmanRig medium shot pointing toward the Duel Arena)
  if (frame < 290) {
    const pointSpring = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: {damping: 14, stiffness: 150, mass: 0.8},
    });
    const zoomPush = interpolate(frame, [0, 290], [1.04, 1.14], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const rakaPointPose: StickmanPose = {
      hip: {x: 195, y: 530},
      torsoAngle: 8,
      headTilt: -4,
      leftHandTarget: {x: 175, y: 515},
      rightHandTarget: {
        x: lerp(218, 304, pointSpring),
        y: lerp(505, 444, pointSpring),
      },
      leftFootTarget: {x: 158, y: 635},
      rightFootTarget: {x: 235, y: 635},
      leftArmBend: 1,
      rightArmBend: 1,
      leftLegBend: -1,
      rightLegBend: -1,
    };

    return (
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <div style={{position: 'absolute', inset: 0, scale: `${zoomPush}`}}>
          <AcademyCorridorBg crowdSpeedMultiplier={0.1}>
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              style={{position: 'absolute', inset: 0}}
            >
              <g transform={stage.transform}>
                <ellipse cx={rakaPointPose.hip.x} cy={637} rx={34} ry={6} fill="#0f172a" opacity={0.28} />
                <StickmanRig
                  id="ep1-s7-raka-point"
                  character="raka"
                  facing={1}
                  pose={rakaPointPose}
                />
              </g>
            </svg>
          </AcademyCorridorBg>
        </div>
      </AbsoluteFill>
    );
  }

  // Part 7B (290..720): Diagonal Split-Screen Eyes + Vertical Speed Lines + Title at 01:28 (local 600)
  const slamSpring = spring({
    frame: frame - 290,
    fps,
    config: {damping: 14, stiffness: 220, mass: 0.7},
  });
  const splitScale = interpolate(slamSpring, [0, 1], [1.2, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Episode title slam at 01:28 (local frame 600 = global frame 5280)
  const titleFrame = 600;
  const showTitle = frame >= titleFrame;
  const titleProgress = spring({
    frame: Math.max(0, frame - titleFrame),
    fps,
    config: {damping: 12, stiffness: 260, mass: 0.6},
  });
  const titleScale = interpolate(titleProgress, [0, 1], [1.65, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: '#050507', overflow: 'hidden'}}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.35,
          transform: 'rotate(90deg)',
          pointerEvents: 'none',
        }}
      >
        <SpeedLines
          frame={frame}
          intensity={0.92}
          focus={{x: width / 2, y: height / 2}}
          width={width}
          height={height}
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          paddingBottom: isPortrait ? 140 : 40,
          scale: `${splitScale}`,
        }}
      >
        <CU_Eyes_SplitScreen
          width={isPortrait ? 1080 : 1480}
          height={isPortrait ? 760 : 720}
        />
      </div>

      {/* Title typography at 01:28 (global frame 5280) */}
      {showTitle ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            paddingBottom: isPortrait ? 140 : 40,
            pointerEvents: 'none',
            scale: `${titleScale}`,
            opacity: interpolate(frame - titleFrame, [0, 5], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(5, 5, 7, 0.94)',
              borderTop: '4px solid #eab308',
              borderBottom: '4px solid #eab308',
              padding: isPortrait ? '24px 44px' : '28px 72px',
              textAlign: 'center',
              boxShadow: '0 14px 48px rgba(0,0,0,0.88)',
            }}
          >
            <div
              style={{
                color: '#fde047',
                fontFamily: 'Arial Black, Impact, sans-serif',
                fontSize: isPortrait ? 52 : 64,
                letterSpacing: 6,
                lineHeight: 1.05,
              }}
            >
              AKADEMI SIHIR: CLASS ZERO
            </div>
            <div
              style={{
                color: '#ffffff',
                fontFamily: 'Arial, sans-serif',
                fontSize: isPortrait ? 28 : 34,
                fontWeight: 800,
                letterSpacing: 3,
                marginTop: 10,
              }}
            >
              EPISODE 1 — UJIAN TANPA MANA
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ============================================================================
// MAIN COMPOSITION: Ep01_Part1 (90s / 5400 frames @ 60fps, adaptive 9:16 & 16:9)
// ============================================================================
export const Ep01_Part1: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#050507'}}>
      <Series>
        <Series.Sequence
          name="Scene 1: Hook & Dunia Kasta"
          durationInFrames={EP01_PART1_SCENES[0].durationInFrames}
        >
          <Scene1_HookKasta />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 2: Intimidasi & Tekanan"
          durationInFrames={EP01_PART1_SCENES[1].durationInFrames}
        >
          <Scene2_IntimidasiTekanan />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 3: Teguran & Ancaman"
          durationInFrames={EP01_PART1_SCENES[2].durationInFrames}
        >
          <Scene3_TeguranAncaman />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 4: Kemunculan Raka"
          durationInFrames={EP01_PART1_SCENES[3].durationInFrames}
        >
          <Scene4_KemunculanRaka />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 5: Tembakan & Slow-Motion"
          durationInFrames={EP01_PART1_SCENES[4].durationInFrames}
        >
          <Scene5_TembakanSlowMo />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 6: Tangan Kosong Tanpa Mana"
          durationInFrames={EP01_PART1_SCENES[5].durationInFrames}
        >
          <Scene6_TanganKosong />
        </Series.Sequence>

        <Series.Sequence
          name="Scene 7: Cliffhanger Tantangan Duel"
          durationInFrames={EP01_PART1_SCENES[6].durationInFrames}
        >
          <Scene7_CliffhangerDuel />
        </Series.Sequence>
      </Series>

      <SubtitleOverlay safeBottomPx={390} />
    </AbsoluteFill>
  );
};
