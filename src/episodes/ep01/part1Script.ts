export type VisualMode =
  | 'puppet_wide'
  | 'diagonal_cutin'
  | 'split_screen';

export type RakaHead = 'head_calm.png' | 'head_angry.png' | 'head_glare.png';
export type RakaPose =
  | 'idle_grounded'
  | 'walk_footlocked'
  | 'evade_low_dash'
  | 'parry_palm_block'
  | 'point_challenge';

export type LeonHead = 'head_smirk.png' | 'head_angry.png' | 'head_shock.png';
export type LeonPose = 'idle_grounded' | 'cast_magic_snap' | 'recoil_step';

export type NadiaHead = 'head_calm.png' | 'head_panic.png';
export type NadiaPose = 'kneel_plead' | 'alert_look';

export interface CharacterStates {
  raka?: {
    visible: boolean;
    head: RakaHead;
    pose: RakaPose;
    x: number;
    y: number;
    facing: 'left' | 'right';
    footLocked: boolean;
  };
  leon?: {
    visible: boolean;
    head: LeonHead;
    pose: LeonPose;
    x: number;
    y: number;
    facing: 'left' | 'right';
    footLocked: boolean;
  };
  nadia?: {
    visible: boolean;
    head: NadiaHead;
    pose: NadiaPose;
    x: number;
    y: number;
    facing: 'left' | 'right';
    footLocked: boolean;
  };
}

export interface DialogLine {
  speaker: 'RAKA_VO' | 'RAKA' | 'LEON' | 'NADIA';
  text: string;
  startFrame: number;
  endFrame: number;
}

export interface DiagonalCutInCue {
  id: string;
  speaker: 'LEON' | 'NADIA' | 'RAKA' | 'SYSTEM';
  assetKey: string;
  startFrame: number;
  endFrame: number;
  accentColor: string;
}

export interface SceneBeat {
  id: string;
  title: string;
  startFrame: number;
  endFrame: number;
  visualMode: VisualMode;
  transitionIn?: 'whip_pan' | 'slash_wipe' | 'smooth_zoom';
  camera: {
    scaleStart: number;
    scaleEnd: number;
    panX?: [number, number];
    panY?: [number, number];
    shakeIntensity?: number;
    shakeStartFrame?: number;
    shakeDuration?: number;
  };
  manhwaAssets?: string[];
  cutIns?: DiagonalCutInCue[];
  characterStates: CharacterStates;
  vfxTriggers?: {
    anticipationFrames?: number;
    actionSnapFrames?: number;
    magicCircleFrame?: number;
    projectileLaunchFrame?: number;
    slowMoRange?: [number, number];
    slowMoFactor?: number;
    hitPointTarget?: {x: number; y: number};
    hitStopRange?: [number, number];
    impactFrameRange?: [number, number];
    showTitleOverlayFrame?: number;
  };
  dialogs: DialogLine[];
  audioNotes: {
    vo: string;
    sfx: string;
    bgm: string;
  };
}

export const EP01_PART1_META = {
  episodeId: 'ep01_part1',
  title: 'Akademi Sihir: Class Zero — Lencana Nol',
  theme: 'academy_corridor_dark',
  fps: 60,
  durationInFrames: 5400, // 90 seconds
  width: 1080,
  height: 1920,
} as const;

export const EP01_PART1_SCRIPT: SceneBeat[] = [
  {
    id: 'scene_01_hook',
    title: 'Hook & Dunia Kasta',
    startFrame: 0,
    endFrame: 600,
    visualMode: 'diagonal_cutin',
    transitionIn: 'smooth_zoom',
    camera: {
      scaleStart: 1.04,
      scaleEnd: 1.0,
      panY: [-40, 20],
    },
    manhwaAssets: [
      'public/karakter/leon_badge_1.jpg',
      'public/karakter/boot_crush_card.jpg',
    ],
    cutIns: [
      {
        id: 'cutin-s1-badge1',
        speaker: 'LEON',
        assetKey: 'public/karakter/leon_badge_1.jpg',
        startFrame: 0,
        endFrame: 310,
        accentColor: '#eab308',
      },
      {
        id: 'cutin-s1-boot',
        speaker: 'SYSTEM',
        assetKey: 'public/karakter/boot_crush_card.jpg',
        startFrame: 390,
        endFrame: 590,
        accentColor: '#94a3b8',
      },
    ],
    characterStates: {
      nadia: {
        visible: true,
        head: 'head_panic.png',
        pose: 'kneel_plead',
        x: 500,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_smirk.png',
        pose: 'idle_grounded',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    dialogs: [
      {
        speaker: 'RAKA_VO',
        text: 'Di Akademi Astra, bakat sihir adalah segalanya. Satu angka di dada lu yang nentuin... lu dianggap manusia terhormat, atau cuma sampah yang boleh diinjak.',
        startFrame: 30,
        endFrame: 552,
      },
    ],
    audioNotes: {
      vo: 'Raka VO dingin & datar (00:00.5 - 00:09.2)',
      sfx: 'Gema langkah sepatu di marmer (Frame 425), kartu ujian tertekuk krek (Frame 432)',
      bgm: 'Bass rendah (low drone) + denting piano misterius masuk',
    },
  },
  {
    id: 'scene_02_intimidasi',
    title: 'Intimidasi & Tekanan',
    startFrame: 600,
    endFrame: 1440,
    visualMode: 'puppet_wide',
    transitionIn: 'whip_pan',
    camera: {
      scaleStart: 1.0,
      scaleEnd: 1.05,
      panX: [-16, 10],
    },
    characterStates: {
      nadia: {
        visible: true,
        head: 'head_panic.png',
        pose: 'kneel_plead',
        x: 500,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_smirk.png',
        pose: 'idle_grounded',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    dialogs: [
      {
        speaker: 'NADIA',
        text: 'Leon, tolong angkat kakimu... besok aku harus ikut ujian kenaikan kelas!',
        startFrame: 630,
        endFrame: 930,
      },
      {
        speaker: 'LEON',
        text: 'Ujian kenaikan kelas? Peringkat 42 kayak lu masih bela-belain si lencana Nol itu? Sadar diri dikit lah, lu cuma buang-buang waktu.',
        startFrame: 960,
        endFrame: 1410,
      },
    ],
    audioNotes: {
      vo: 'Nadia panik memohon (00:10.5 - 00:15.5), Leon sinis meremehkan (00:16.0 - 00:23.5)',
      sfx: 'Bisik-bisik kerumunan murid, dengung kristal biru tongkat Leon',
      bgm: 'Drone tegang berlanjut konstan',
    },
  },
  {
    id: 'scene_03_teguran',
    title: 'Teguran & Ancaman',
    startFrame: 1440,
    endFrame: 2160,
    visualMode: 'diagonal_cutin',
    transitionIn: 'slash_wipe',
    camera: {
      scaleStart: 1.04,
      scaleEnd: 1.1,
      panX: [10, 26],
    },
    manhwaAssets: ['public/karakter/nadia_defiant_cu.jpg'],
    cutIns: [
      {
        id: 'cutin-s3-nadia',
        speaker: 'NADIA',
        assetKey: 'public/karakter/nadia_defiant_cu.jpg',
        startFrame: 1455,
        endFrame: 1795,
        accentColor: '#10b981',
      },
    ],
    characterStates: {
      nadia: {
        visible: true,
        head: 'head_panic.png',
        pose: 'kneel_plead',
        x: 500,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_angry.png',
        pose: 'idle_grounded',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    vfxTriggers: {
      anticipationFrames: 6,
    },
    dialogs: [
      {
        speaker: 'NADIA',
        text: 'Raka nggak selemah yang kamu kira! Dia berhak ada di sini sama kayak kita!',
        startFrame: 1470,
        endFrame: 1770,
      },
      {
        speaker: 'LEON',
        text: 'Oh ya? Terus di mana jagoan tanpa mana lu itu sekarang? Sembunyi?',
        startFrame: 1812,
        endFrame: 2130,
      },
    ],
    audioNotes: {
      vo: 'Nadia tegas tapi gemetar (00:24.5 - 00:29.5), Leon terkekeh dingin (00:30.2 - 00:35.5)',
      sfx: 'Percikan listrik statis zap! di ujung tongkat (Frame 1820)',
      bgm: 'Ketegangan naik tipis',
    },
  },
  {
    id: 'scene_04_kemunculan_raka',
    title: 'Kemunculan Raka',
    startFrame: 2160,
    endFrame: 3000,
    visualMode: 'puppet_wide',
    transitionIn: 'whip_pan',
    camera: {
      scaleStart: 1.0,
      scaleEnd: 1.06,
      panX: [-36, 0],
    },
    manhwaAssets: ['public/karakter/raka_badge_0_cu.jpg'],
    cutIns: [
      {
        id: 'cutin-s4-raka-badge0',
        speaker: 'RAKA',
        assetKey: 'public/karakter/raka_badge_0_cu.jpg',
        startFrame: 2835,
        endFrame: 2980,
        accentColor: '#eab308',
      },
    ],
    characterStates: {
      raka: {
        visible: true,
        head: 'head_calm.png',
        pose: 'walk_footlocked', // Masuk dari x=-80 -> berhenti x=280 (-260 dari tengah) (Frame 2460), transisi 8f ke idle_grounded
        x: 280,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      nadia: {
        visible: true,
        head: 'head_calm.png',
        pose: 'kneel_plead',
        x: 155,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_smirk.png',
        pose: 'idle_grounded',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    dialogs: [
      {
        speaker: 'RAKA',
        text: 'Gue di sini, Leon.',
        startFrame: 2250,
        endFrame: 2370,
      },
      {
        speaker: 'LEON',
        text: 'Akhirnya nongol juga lu. Mau kartu dia balik? Sujud dan cium sepatu gue dulu di depan semua orang.',
        startFrame: 2400,
        endFrame: 2790,
      },
      {
        speaker: 'RAKA',
        text: 'Angkat kaki lu.',
        startFrame: 2850,
        endFrame: 2970,
      },
    ],
    audioNotes: {
      vo: 'Raka dingin (00:37.5), Leon menyeringai (00:40.0 - 00:46.5), Raka menohok (00:47.5 - 00:49.5)',
      sfx: 'Langkah kaki Raka mantap berhenti (Frame 2460), koridor hening total (silence drop)',
      bgm: 'Drop hening sesaat sebelum ketegangan puncak',
    },
  },
  {
    id: 'scene_05_tembakan_slowmo',
    title: 'Tembakan & Epic Slow-Motion',
    startFrame: 3000,
    endFrame: 3900,
    visualMode: 'puppet_wide',
    transitionIn: 'slash_wipe',
    camera: {
      scaleStart: 1.02,
      scaleEnd: 1.38, // Epic unified camera push-in saat slow-motion 0.15x (3084..3900)
    },
    manhwaAssets: ['public/karakter/nadia_panic_cutin.jpg'],
    cutIns: [
      {
        id: 'cutin-s5-nadia-panic',
        speaker: 'NADIA',
        assetKey: 'public/karakter/nadia_panic_cutin.jpg',
        startFrame: 3019,
        endFrame: 3079,
        accentColor: '#ef4444',
      },
    ],
    characterStates: {
      raka: {
        visible: true,
        head: 'head_calm.png',
        pose: 'parry_palm_block',
        x: 280,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      nadia: {
        visible: true,
        head: 'head_panic.png',
        pose: 'alert_look',
        x: 155,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_angry.png',
        pose: 'cast_magic_snap',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    vfxTriggers: {
      anticipationFrames: 8, // Frame 3000-3008 (Wind-up Easing.bezier(0.22, 1, 0.36, 1))
      actionSnapFrames: 4, // Frame 3008-3012 (Thrust + spring settle)
      magicCircleFrame: 3010, // Terbentuk mulus saat thrust (3010-3014)
      projectileLaunchFrame: 3014, // Melesat 5 frame lalu masuk epic slow-mo 0.15x
      slowMoRange: [3084, 3900],
      slowMoFactor: 0.15,
      hitPointTarget: {x: 422, y: 1205}, // Koordinat horizontal sejajar bahu & telapak tangan kanan Raka terjulur penuh ke depan (berdiri di x=280)
    },
    dialogs: [
      {
        speaker: 'LEON',
        text: 'Nggak tahu diri lu! Minggir!',
        startFrame: 3012,
        endFrame: 3132,
      },
      {
        speaker: 'NADIA',
        text: 'Raka, menghindar!',
        startFrame: 3180,
        endFrame: 3288,
      },
    ],
    audioNotes: {
      vo: 'Leon membentak murka (00:50.2 - 00:52.2), Nadia berteriak panik (00:53.0 - 00:54.8)',
      sfx: 'Desing lingkaran sihir shing!, ledakan tembakan BLAM!, bass drop berat + detak jantung lub-dub saat slow-mo 0.15x',
      bgm: 'Sub-bass melambat mengikuti slow-motion 0.15x',
    },
  },
  {
    id: 'scene_06_tangan_kosong',
    title: 'Tangan Kosong Tanpa Mana',
    startFrame: 3900,
    endFrame: 4680,
    visualMode: 'diagonal_cutin',
    transitionIn: 'slash_wipe',
    camera: {
      scaleStart: 1.38,
      scaleEnd: 1.06,
      shakeIntensity: 24,
      shakeStartFrame: 3906,
      shakeDuration: 32,
    },
    manhwaAssets: ['public/karakter/raka_smoke_hand.jpg'],
    cutIns: [
      {
        id: 'cutin-s6-smoke-hand',
        speaker: 'RAKA',
        assetKey: 'public/karakter/raka_smoke_hand.jpg',
        startFrame: 3912,
        endFrame: 4050,
        accentColor: '#00D4FF',
      },
      {
        id: 'cutin-s6-leon-shock',
        speaker: 'LEON',
        assetKey: 'public/karakter/leon_gasp_cu.jpg',
        startFrame: 4060,
        endFrame: 4410,
        accentColor: '#00D4FF',
      },
      {
        id: 'cutin-s6-nadia-awe',
        speaker: 'NADIA',
        assetKey: 'public/karakter/nadia_awe_cu.jpg',
        startFrame: 4460,
        endFrame: 4650,
        accentColor: '#10b981',
      },
    ],
    characterStates: {
      raka: {
        visible: true,
        head: 'head_calm.png',
        pose: 'parry_palm_block',
        x: 280,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      nadia: {
        visible: true,
        head: 'head_calm.png',
        pose: 'alert_look',
        x: 155,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_shock.png',
        pose: 'recoil_step',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    vfxTriggers: {
      hitPointTarget: {x: 422, y: 1205},
      hitStopRange: [3900, 3904], // 4 frame Hit-Stop
      impactFrameRange: [3904, 3906], // 2 frame Impact Frame B&W inverted silhouette
    },
    dialogs: [
      {
        speaker: 'LEON',
        text: 'Hah?! Dia nahan itu... pakai tangan kosong?! Tanpa pelindung mana?!',
        startFrame: 4050,
        endFrame: 4410,
      },
      {
        speaker: 'NADIA',
        text: 'Raka...',
        startFrame: 4500,
        endFrame: 4620,
      },
    ],
    audioNotes: {
      vo: 'Leon kaget gugup (01:07.5 - 01:13.5), Nadia berbisik kagum (01:15.0 - 01:17.0)',
      sfx: 'Dentuman benturan berat THUD! (Frame 3900), energi pecah seperti kaca, desis asap panas',
      bgm: 'Musik tegang kembali masuk dengan ritme perkusi cepat',
    },
  },
  {
    id: 'scene_07_cliffhanger_duel',
    title: 'Cliffhanger Tantangan Duel Pasal 7',
    startFrame: 4680,
    endFrame: 5400,
    visualMode: 'split_screen',
    transitionIn: 'slash_wipe',
    camera: {
      scaleStart: 1.04,
      scaleEnd: 1.12,
    },
    manhwaAssets: [
      'public/karakter/split_eyes_leon_angry.jpg',
      'public/karakter/split_eyes_raka_sharp.jpg',
    ],
    characterStates: {
      raka: {
        visible: true,
        head: 'head_glare.png',
        pose: 'point_challenge',
        x: 280,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      nadia: {
        visible: true,
        head: 'head_calm.png',
        pose: 'alert_look',
        x: 155,
        y: 1480,
        facing: 'right',
        footLocked: true,
      },
      leon: {
        visible: true,
        head: 'head_angry.png',
        pose: 'recoil_step',
        x: 800,
        y: 1480,
        facing: 'left',
        footLocked: true,
      },
    },
    vfxTriggers: {
      actionSnapFrames: 3, // Snap menunjuk ke arah Arena Duel (Frame 4680-4683)
      showTitleOverlayFrame: 5280, // Detik 01:28
    },
    dialogs: [
      {
        speaker: 'RAKA',
        text: 'Aturan Pasal 7: Duel Peringkat Resmi. Gue tantang lu di arena sekarang... atau lu cuma pengecut di balik angka satu, Leon?',
        startFrame: 4710,
        endFrame: 5250,
      },
    ],
    audioNotes: {
      vo: 'Raka tegas menantang (01:18.5 - 01:27.5)',
      sfx: 'Detak jantung meningkat, efek tebasan logam tajam saat judul episode muncul (Frame 5280)',
      bgm: 'Berhenti mendadak (hard cut di Frame 5280)',
    },
  },
];

export type ActiveDialog = {
  readonly cue: DialogLine;
  readonly localFrame: number;
  readonly durationInFrames: number;
};

export const getActiveDialogAtFrame = (
  globalFrame: number,
): ActiveDialog | null => {
  for (const scene of EP01_PART1_SCRIPT) {
    if (globalFrame < scene.startFrame || globalFrame >= scene.endFrame) {
      continue;
    }
    for (const cue of scene.dialogs) {
      if (globalFrame >= cue.startFrame && globalFrame < cue.endFrame) {
        return {
          cue,
          localFrame: globalFrame - cue.startFrame,
          durationInFrames: cue.endFrame - cue.startFrame,
        };
      }
    }
  }
  return null;
};

export const getSceneBeatAtFrame = (globalFrame: number): SceneBeat => {
  for (const scene of EP01_PART1_SCRIPT) {
    if (globalFrame >= scene.startFrame && globalFrame < scene.endFrame) {
      return scene;
    }
  }
  return EP01_PART1_SCRIPT[EP01_PART1_SCRIPT.length - 1];
};
