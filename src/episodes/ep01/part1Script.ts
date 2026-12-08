export type SpeakerName = 'RAKA (VO)' | 'RAKA' | 'LEON' | 'NADIA';

export type DialogueCue = {
  readonly id: string;
  readonly speaker: SpeakerName;
  readonly isVO?: boolean;
  readonly toneNote?: string;
  readonly text: string;
  /** Start frame relative to scene start */
  readonly startFrame: number;
  readonly durationInFrames: number;
};

export type AudioCueNote = {
  /** Global frame (0..5399) at 60fps */
  readonly frame: number;
  readonly timestamp: string;
  readonly type: 'VO' | 'SFX' | 'BGM';
  readonly label: string;
};

export type SceneScript = {
  readonly id: string;
  readonly title: string;
  readonly timestamp: string;
  readonly startFrame: number;
  readonly durationInFrames: number;
  readonly dialogues: readonly DialogueCue[];
  readonly audioCues: readonly AudioCueNote[];
};

export const EP01_PART1_FPS = 60;
export const EP01_PART1_DURATION_FRAMES = 5400; // 90 seconds @ 60fps

export const EP01_PART1_SCENES: readonly SceneScript[] = [
  {
    id: 'scene-1',
    title: 'Scene 1: Hook & Dunia Kasta',
    timestamp: '00:00 – 00:10',
    startFrame: 0,
    durationInFrames: 600,
    dialogues: [
      {
        id: 's1-raka-vo',
        speaker: 'RAKA (VO)',
        isVO: true,
        toneNote: 'Datar, dingin',
        text: 'Di Akademi Astra, bakat sihir adalah segalanya. Satu angka di dada lu yang nentuin... lu dianggap manusia terhormat, atau cuma sampah yang boleh diinjak.',
        startFrame: 20,
        durationInFrames: 550,
      },
    ],
    audioCues: [
      {frame: 0, timestamp: '00:00', type: 'BGM', label: 'Bass rendah (low drone) & denting piano misterius masuk'},
      {frame: 20, timestamp: '00:00.3', type: 'VO', label: 'RAKA VO: "Di Akademi Astra, bakat sihir adalah segalanya..."'},
      {frame: 320, timestamp: '00:05.3', type: 'SFX', label: 'Gema langkah sepatu berat di lantai marmer'},
      {frame: 390, timestamp: '00:06.5', type: 'SFX', label: 'Suara kartu ujian terinjak (krek)'},
    ],
  },
  {
    id: 'scene-2',
    title: 'Scene 2: Intimidasi & Tekanan',
    timestamp: '00:10 – 00:24',
    startFrame: 600,
    durationInFrames: 840,
    dialogues: [
      {
        id: 's2-nadia',
        speaker: 'NADIA',
        toneNote: 'Panik, memohon',
        text: 'Leon, tolong angkat kakimu... besok aku harus ikut ujian kenaikan kelas!',
        startFrame: 25,
        durationInFrames: 335,
      },
      {
        id: 's2-leon',
        speaker: 'LEON',
        toneNote: 'Sinis, meremehkan',
        text: 'Ujian kenaikan kelas? Peringkat 42 kayak lu masih bela-belain si lencana Nol itu? Sadar diri dikit lah, lu cuma buang-buang waktu.',
        startFrame: 375,
        durationInFrames: 445,
      },
    ],
    audioCues: [
      {frame: 600, timestamp: '00:10', type: 'SFX', label: 'Bisik-bisik kerumunan murid & tawa kecil dua pengikut'},
      {frame: 625, timestamp: '00:10.4', type: 'VO', label: 'NADIA: "Leon, tolong angkat kakimu..."'},
      {frame: 780, timestamp: '00:13', type: 'SFX', label: 'Dengung listrik halus dari kristal biru tongkat Leon'},
      {frame: 975, timestamp: '00:16.25', type: 'VO', label: 'LEON: "Ujian kenaikan kelas? Peringkat 42 kayak lu..."'},
    ],
  },
  {
    id: 'scene-3',
    title: 'Scene 3: Teguran & Ancaman',
    timestamp: '00:24 – 00:36',
    startFrame: 1440,
    durationInFrames: 720,
    dialogues: [
      {
        id: 's3-nadia',
        speaker: 'NADIA',
        toneNote: 'Tegas tapi gemetar',
        text: 'Raka nggak selemah yang kamu kira! Dia berhak ada di sini sama kayak kita!',
        startFrame: 25,
        durationInFrames: 335,
      },
      {
        id: 's3-leon',
        speaker: 'LEON',
        toneNote: 'Terkekeh dingin',
        text: 'Oh ya? Terus di mana jagoan tanpa mana lu itu sekarang? Sembunyi?',
        startFrame: 375,
        durationInFrames: 325,
      },
    ],
    audioCues: [
      {frame: 1465, timestamp: '00:24.4', type: 'VO', label: 'NADIA: "Raka nggak selemah yang kamu kira!"'},
      {frame: 1790, timestamp: '00:29.8', type: 'SFX', label: 'Percikan listrik statis (zap!) di ujung tongkat Leon'},
      {frame: 1815, timestamp: '00:30.25', type: 'VO', label: 'LEON: "Oh ya? Terus di mana jagoan tanpa mana lu..."'},
      {frame: 1920, timestamp: '00:32', type: 'SFX', label: 'Gumaman murid sekitar makin ramai'},
    ],
  },
  {
    id: 'scene-4',
    title: 'Scene 4: Kemunculan Raka',
    timestamp: '00:36 – 00:50',
    startFrame: 2160,
    durationInFrames: 840,
    dialogues: [
      {
        id: 's4-raka-1',
        speaker: 'RAKA',
        toneNote: 'Dingin, tenang',
        text: 'Gue di sini, Leon.',
        startFrame: 120,
        durationInFrames: 165,
      },
      {
        id: 's4-leon',
        speaker: 'LEON',
        toneNote: 'Menyeringai',
        text: 'Akhirnya nongol juga lu. Mau kartu dia balik? Sujud dan cium sepatu gue dulu di depan semua orang.',
        startFrame: 300,
        durationInFrames: 350,
      },
      {
        id: 's4-raka-2',
        speaker: 'RAKA',
        toneNote: 'Singkat, menohok',
        text: 'Angkat kaki lu.',
        startFrame: 665,
        durationInFrames: 155,
      },
    ],
    audioCues: [
      {frame: 2160, timestamp: '00:36', type: 'SFX', label: 'Langkah kaki sepatu usang Raka melangkah mantap'},
      {frame: 2280, timestamp: '00:38', type: 'VO', label: 'RAKA: "Gue di sini, Leon."'},
      {frame: 2460, timestamp: '00:41', type: 'VO', label: 'LEON: "Akhirnya nongol juga lu..."'},
      {frame: 2800, timestamp: '00:46.7', type: 'SFX', label: 'Suasana koridor langsung hening total (silence drop)'},
      {frame: 2825, timestamp: '00:47.1', type: 'VO', label: 'RAKA: "Angkat kaki lu."'},
    ],
  },
  {
    id: 'scene-5',
    title: 'Scene 5: Tembakan & Slow-Motion',
    timestamp: '00:50 – 01:05',
    startFrame: 3000,
    durationInFrames: 900,
    dialogues: [
      {
        id: 's5-leon',
        speaker: 'LEON',
        toneNote: 'Membentak murka',
        text: 'Nggak tahu diri lu! Minggir!',
        startFrame: 25,
        durationInFrames: 245,
      },
      {
        id: 's5-nadia',
        speaker: 'NADIA',
        toneNote: 'Berteriak panik',
        text: 'Raka, menghindar!',
        startFrame: 285,
        durationInFrames: 205,
      },
    ],
    audioCues: [
      {frame: 3020, timestamp: '00:50.3', type: 'SFX', label: 'Desing lingkaran sihir (shing!)'},
      {frame: 3025, timestamp: '00:50.4', type: 'VO', label: 'LEON: "Nggak tahu diri lu! Minggir!"'},
      {frame: 3200, timestamp: '00:53.3', type: 'SFX', label: 'Ledakan tembakan sihir (BLAM!)'},
      {frame: 3285, timestamp: '00:54.75', type: 'VO', label: 'NADIA: "Raka, menghindar!"'},
      {frame: 3480, timestamp: '00:58', type: 'SFX', label: 'Bass drop / whoosh berat melambat saat slow-mo 0.2x + detak jantung'},
    ],
  },
  {
    id: 'scene-6',
    title: 'Scene 6: Tangan Kosong Tanpa Mana',
    timestamp: '01:05 – 01:18',
    startFrame: 3900,
    durationInFrames: 780,
    dialogues: [
      {
        id: 's6-leon',
        speaker: 'LEON',
        toneNote: 'Kaget, gugup',
        text: 'Hah?! Dia nahan itu... pakai tangan kosong?! Tanpa pelindung mana?!',
        startFrame: 95,
        durationInFrames: 425,
      },
      {
        id: 's6-nadia',
        speaker: 'NADIA',
        toneNote: 'Berbisik lega & kagum',
        text: 'Raka...',
        startFrame: 545,
        durationInFrames: 210,
      },
    ],
    audioCues: [
      {frame: 3900, timestamp: '01:05', type: 'SFX', label: 'Dentuman benturan berat (THUD!) + energi pecah seperti kaca (shatter)'},
      {frame: 3995, timestamp: '01:06.6', type: 'VO', label: 'LEON: "Hah?! Dia nahan itu... pakai tangan kosong?!"'},
      {frame: 4030, timestamp: '01:07.2', type: 'SFX', label: 'Desis asap panas dari telapak tangan Raka'},
      {frame: 4445, timestamp: '01:14.1', type: 'VO', label: 'NADIA: "Raka..."'},
    ],
  },
  {
    id: 'scene-7',
    title: 'Scene 7: Cliffhanger Tantangan Duel',
    timestamp: '01:18 – 01:30',
    startFrame: 4680,
    durationInFrames: 720,
    dialogues: [
      {
        id: 's7-raka',
        speaker: 'RAKA',
        toneNote: 'Tegas, menantang',
        text: 'Aturan Pasal 7: Duel Peringkat Resmi. Gue tantang lu di arena sekarang... atau lu cuma pengecut di balik angka satu, Leon?',
        startFrame: 25,
        durationInFrames: 550,
      },
    ],
    audioCues: [
      {frame: 4680, timestamp: '01:18', type: 'SFX', label: 'Detak jantung berat (lub-dub)'},
      {frame: 4705, timestamp: '01:18.4', type: 'VO', label: 'RAKA: "Aturan Pasal 7: Duel Peringkat Resmi..."'},
      {frame: 5280, timestamp: '01:28', type: 'SFX', label: 'Efek tebasan logam saat judul episode muncul'},
      {frame: 5370, timestamp: '01:29.5', type: 'BGM', label: 'Berhenti mendadak (hard cut)'},
    ],
  },
];

export type ActiveDialogue = {
  readonly cue: DialogueCue;
  readonly localFrame: number;
};

export const getActiveDialogueAtFrame = (
  globalFrame: number,
): ActiveDialogue | null => {
  for (const scene of EP01_PART1_SCENES) {
    const sceneLocal = globalFrame - scene.startFrame;
    if (sceneLocal < 0 || sceneLocal >= scene.durationInFrames) {
      continue;
    }
    for (const cue of scene.dialogues) {
      const cueLocal = sceneLocal - cue.startFrame;
      if (cueLocal >= 0 && cueLocal < cue.durationInFrames) {
        return {cue, localFrame: cueLocal};
      }
    }
  }
  return null;
};
