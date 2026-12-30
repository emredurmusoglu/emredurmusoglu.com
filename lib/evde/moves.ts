import { along, SEG, type Limb, type Point, type Pose, type View } from "./rig";

export type Muscle =
  | "upperArm"
  | "foreArm"
  | "shoulder"
  | "chest"
  | "back"
  | "abs"
  | "side"
  | "legs";

export type Prop = "dumbbell" | "bag" | "bottle";

export type Frame = {
  pose: Pose;
  /** Bir sonraki kareye geçiş süresi */
  ms: number;
  /** Bu geçişte ne yapılıyor; figürün altında yazıyor */
  label?: string;
};

export type Move = {
  view: View;
  frames: Frame[];
  muscles: Muscle[];
  linear?: boolean;
  /** Ağırlık hangi elde ve hangi yönde: end = ucundan, perp = ön kola dik, h = yatay */
  hold?: { hands: "N" | "F" | "both"; axis: "end" | "perp" | "h" };
  /** Sandalye ya da kapı pervazı */
  scenery?: { kind: "chair"; x: number; y: number } | { kind: "door"; x: number };
  /** Hareketsiz gösterilecek iki kare: başlangıç ve bitiş */
  still: [number, number];
};

const DOWN: Limb = { a: [90, 88] };
const LEG: Limb = { a: [89, 91] };

function stand(over: Partial<Pose> = {}): Pose {
  return {
    hip: [120, 111],
    torso: -90,
    armN: DOWN,
    armF: DOWN,
    legN: LEG,
    legF: LEG,
    ...over,
  };
}

/** Önden bakış: F soldaki, N sağdaki uzuv */
function standFront(over: Partial<Pose> = {}): Pose {
  return {
    hip: [120, 111],
    torso: -90,
    armN: { a: [80, 84] },
    armF: { a: [100, 96] },
    legN: { a: [84, 88] },
    legF: { a: [96, 92] },
    ...over,
  };
}

/** Omuzdan ayak bileğine düz bir vücut: şınav ve plank */
function plank(shoulder: Point, ankle: Point, over: Partial<Pose>): Pose {
  const torso =
    (Math.atan2(shoulder[1] - ankle[1], shoulder[0] - ankle[0]) * 180) / Math.PI;
  return {
    hip: along(shoulder, torso + 180, SEG.torso),
    torso,
    armN: DOWN,
    armF: DOWN,
    legN: { t: ankle, b: -1 },
    legF: { t: ankle, b: -1 },
    footN: 78,
    footF: 78,
    ...over,
  };
}

function pushup({
  hand,
  ankle,
  up,
  down,
  downMs = 1500,
  scenery,
}: {
  hand: Point;
  ankle: Point;
  up: Point;
  down: Point;
  downMs?: number;
  scenery?: Move["scenery"];
}): Move {
  const arm: Limb = { t: hand, b: 1 };
  const far: Limb = { t: [hand[0] + 3, hand[1]], b: 1 };
  const top = plank(up, ankle, { armN: arm, armF: far, hot: 0.25 });
  const bottom = plank(down, ankle, { armN: arm, armF: far, hot: 1 });
  return {
    view: "side",
    muscles: ["chest", "upperArm"],
    scenery,
    still: [0, 1],
    frames: [
      { pose: top, ms: downMs, label: "Yavaşça in" },
      { pose: bottom, ms: 250, label: "Göğsün yere yakın" },
      { pose: bottom, ms: 900, label: "İt" },
      { pose: top, ms: 350, label: "Karnın sıkı" },
    ],
  };
}

function curl(axis: "end" | "perp", alternate: boolean): Move {
  const low: Limb = { a: [88, 82] };
  const high: Limb = { a: [80, -52] };
  if (!alternate) {
    const start = stand({ armN: low, armF: low, hot: 0.15 });
    const end = stand({ armN: high, armF: high, hot: 1 });
    return {
      view: "side",
      muscles: ["upperArm"],
      hold: { hands: "both", axis },
      still: [0, 1],
      frames: [
        { pose: start, ms: 900, label: "Kaldır" },
        { pose: end, ms: 350, label: "Tepede sık" },
        { pose: end, ms: 2400, label: "3 saniyede indir" },
        { pose: start, ms: 250, label: "3 saniyede indir" },
      ],
    };
  }
  const start = stand({ armN: low, armF: low, hot: 0.15 });
  return {
    view: "side",
    muscles: ["upperArm", "foreArm"],
    hold: { hands: "both", axis },
    still: [0, 1],
    frames: [
      { pose: start, ms: 900, label: "Baş parmak yukarıda, kaldır" },
      { pose: stand({ armN: high, armF: low, hot: 1 }), ms: 1500, label: "Yavaşça indir" },
      { pose: start, ms: 900, label: "Diğer kol" },
      { pose: stand({ armN: low, armF: high, hot: 1 }), ms: 1500, label: "Yavaşça indir" },
    ],
  };
}

const TABLE_LEG: Limb = { a: [-88, 4] };
const lying = (over: Partial<Pose>): Pose => ({
  hip: [130, 170],
  torso: 180,
  head: 184,
  armN: { a: [-90, -90] },
  armF: { a: [-90, -90] },
  legN: TABLE_LEG,
  legF: TABLE_LEG,
  footN: -60,
  footF: -60,
  ...over,
});

const all4 = (over: Partial<Pose>): Pose => ({
  hip: [90, 141],
  torso: -13,
  armN: { t: [133, 178], b: 1 },
  armF: { t: [136, 178], b: 1 },
  legN: { a: [90, 178] },
  legF: { a: [88, 178] },
  footN: 180,
  footF: 180,
  ...over,
});

const guardN: Limb = { a: [72, -62] };
const guardF: Limb = { a: [58, -68] };
const boxing = (over: Partial<Pose>): Pose => ({
  hip: [116, 114],
  torso: -86,
  armN: guardN,
  armF: guardF,
  legN: { t: [98, 177], b: -1 },
  legF: { t: [136, 177], b: -1 },
  ...over,
});

const rowPose = (over: Partial<Pose>): Pose => ({
  hip: [82, 117],
  torso: -14,
  head: -8,
  armN: { a: [90, 90] },
  armF: { t: [138, 141], b: 1 },
  legN: { t: [72, 177], b: -1 },
  legF: { t: [92, 177], b: -1 },
  ...over,
});

const jump = (rope: number, lift: number): Pose =>
  standFront({
    hip: [120, 113 - lift],
    armN: { a: [68, 20] },
    armF: { a: [112, 160] },
    legN: { a: [82, 94] },
    legF: { a: [98, 86] },
    rope,
    hot: 0.6,
  });

const bentFly = (over: Partial<Pose>): Pose =>
  standFront({
    hip: [120, 114],
    torsoScale: 0.42,
    head: 90,
    legN: { t: [130, 177], b: -1 },
    legF: { t: [110, 177], b: 1 },
    ...over,
  });

const sideTop = { armN: { a: [90, 4] } as Limb, armF: { a: [-90, -90] } as Limb };

export const MOVES = {
  march: {
    view: "side",
    muscles: ["legs"],
    still: [0, 1],
    frames: [
      { pose: stand({ armN: { a: [95, 40] }, armF: { a: [85, 30] } }), ms: 380, label: "Sakin adımla" },
      {
        pose: stand({
          legN: { a: [38, 100] },
          footN: 10,
          armN: { a: [122, 40] },
          armF: { a: [58, -20] },
          hot: 0.6,
        }),
        ms: 380,
        label: "Sakin adımla",
      },
      { pose: stand({ armN: { a: [85, 30] }, armF: { a: [95, 40] } }), ms: 380, label: "Sakin adımla" },
      {
        pose: stand({
          legF: { a: [38, 100] },
          footF: 10,
          armN: { a: [58, -20] },
          armF: { a: [122, 40] },
          hot: 0.6,
        }),
        ms: 380,
        label: "Sakin adımla",
      },
    ],
  },
  "arm-circles": {
    view: "side",
    muscles: ["shoulder"],
    linear: true,
    still: [0, 2],
    frames: [90, 0, -90, -180, -270].map((angle, index) => ({
      pose: stand({
        armN: { a: [angle, angle] },
        armF: { a: [angle, angle] },
        hot: 0.7,
      }),
      ms: index === 4 ? 0 : 650,
      label: "Büyük daireler çiz",
    })),
  },
  "cat-cow": {
    view: "side",
    muscles: ["back"],
    still: [0, 1],
    frames: [
      { pose: all4({ bend: 8, head: -50, hot: 0.4 }), ms: 1800, label: "Nefes ver, sırtını yuvarla" },
      { pose: all4({ bend: -8, head: 48, hot: 1 }), ms: 1800, label: "Nefes al, belini çukurlaştır" },
    ],
  },
  row: {
    view: "side",
    muscles: ["back"],
    hold: { hands: "N", axis: "h" },
    scenery: { kind: "chair", x: 124, y: 145 },
    still: [0, 1],
    frames: [
      { pose: rowPose({ hot: 0.15 }), ms: 900, label: "Dirseği kalçana çek" },
      { pose: rowPose({ armN: { a: [194, 92] }, hot: 1 }), ms: 450, label: "Kürek kemiğini sık" },
      { pose: rowPose({ armN: { a: [194, 92] }, hot: 1 }), ms: 1800, label: "Yavaşça indir" },
      { pose: rowPose({ hot: 0.15 }), ms: 250, label: "Yavaşça indir" },
    ],
  },
  "side-plank": {
    view: "side",
    muscles: ["side"],
    still: [0, 1],
    frames: [
      {
        pose: { ...plank([172, 156], [63, 174], sideTop), hip: [129, 171], torso: -19, footN: -70, footF: -70, hot: 0.2 },
        ms: 900,
        label: "Kalçanı kaldır",
      },
      { pose: plank([172, 154], [63, 174], { ...sideTop, footN: -70, footF: -70, hot: 1 }), ms: 3200, label: "Düz çizgide kal, nefes al" },
      { pose: plank([172, 153.5], [63, 174], { ...sideTop, footN: -70, footF: -70, hot: 0.9 }), ms: 900, label: "Düz çizgide kal, nefes al" },
    ],
  },
  "side-plank-knee": {
    view: "side",
    muscles: ["side"],
    still: [0, 1],
    frames: [
      {
        pose: {
          ...plank([168, 156], [60, 176], sideTop),
          hip: [125, 172],
          torso: -20,
          legN: { a: [172, 200], s: [1, 0.55] },
          legF: { a: [172, 200], s: [1, 0.55] },
          footN: 200,
          footF: 200,
          hot: 0.2,
        },
        ms: 900,
        label: "Kalçanı kaldır",
      },
      {
        pose: {
          ...plank([168, 154], [60, 176], sideTop),
          hip: [126, 165],
          torso: -15,
          legN: { a: [162, 196], s: [1, 0.55] },
          legF: { a: [162, 196], s: [1, 0.55] },
          footN: 196,
          footF: 196,
          hot: 1,
        },
        ms: 3600,
        label: "Dizden omuza düz çizgi",
      },
    ],
  },
  curl: curl("end", false),
  hammer: curl("perp", true),
  "reverse-fly": {
    view: "front",
    muscles: ["shoulder", "back"],
    hold: { hands: "both", axis: "end" },
    still: [0, 1],
    frames: [
      { pose: bentFly({ armN: { a: [94, 96] }, armF: { a: [86, 84] }, hot: 0.15 }), ms: 1000, label: "Yana aç" },
      { pose: bentFly({ armN: { a: [6, 12] }, armF: { a: [174, 168] }, hot: 1 }), ms: 500, label: "Kürek kemiklerini yaklaştır" },
      { pose: bentFly({ armN: { a: [6, 12] }, armF: { a: [174, 168] }, hot: 1 }), ms: 1800, label: "Yavaşça indir" },
      { pose: bentFly({ armN: { a: [94, 96] }, armF: { a: [86, 84] }, hot: 0.15 }), ms: 250, label: "Yavaşça indir" },
    ],
  },
  suitcase: {
    view: "front",
    muscles: ["side", "foreArm"],
    hold: { hands: "N", axis: "end" },
    still: [0, 1],
    frames: [
      { pose: standFront({ armN: { a: [82, 88] }, hot: 0.8 }), ms: 600, label: "Ağırlığa doğru eğilme" },
      { pose: standFront({ armN: { a: [82, 88] }, legF: { a: [100, 84], s: [0.72, 1] }, hot: 1 }), ms: 600, label: "Ağırlığa doğru eğilme" },
      { pose: standFront({ armN: { a: [82, 88] }, hot: 0.8 }), ms: 600, label: "Küçük, sakin adımlar" },
      { pose: standFront({ armN: { a: [82, 88] }, legN: { a: [80, 96], s: [0.72, 1] }, hot: 1 }), ms: 600, label: "Küçük, sakin adımlar" },
    ],
  },
  pushup: pushup({ hand: [165, 178], ankle: [60, 171], up: [165, 133], down: [170, 161] }),
  "pushup-slow": pushup({
    hand: [165, 178],
    ankle: [60, 171],
    up: [165, 133],
    down: [170, 161],
    downMs: 3000,
  }),
  "pushup-incline": pushup({
    hand: [158, 147],
    ankle: [70, 172],
    up: [157, 102],
    down: [167, 119],
    scenery: { kind: "chair", x: 144, y: 151 },
  }),
  "pushup-decline": pushup({
    hand: [172, 178],
    ankle: [62, 138],
    up: [172, 133],
    down: [171, 161],
    scenery: { kind: "chair", x: 38, y: 148 },
  }),
  "pushup-knee": (() => {
    const move = pushup({ hand: [160, 178], ankle: [82, 174], up: [152, 133], down: [159, 161] });
    // Dizler yerde: uyluk gövdenin devamı, kaval kemiği geriye kalkık
    const knees = (pose: Pose): Pose => {
      const thigh = pose.torso + 180;
      return { ...pose, legN: { a: [thigh, 205] }, legF: { a: [thigh, 205] }, footN: 215, footF: 215 };
    };
    return { ...move, frames: move.frames.map((frame) => ({ ...frame, pose: knees(frame.pose) })) };
  })(),
  deadbug: {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: lying({ hot: 0.4 }), ms: 1500, label: "Çapraz kol ve bacağı uzat" },
      { pose: lying({ armN: { a: [-166, -168] }, legF: { a: [-14, -8] }, hot: 1 }), ms: 1200, label: "Belin yere yapışık" },
      { pose: lying({ hot: 0.4 }), ms: 1500, label: "Diğer taraf" },
      { pose: lying({ armF: { a: [-166, -168] }, legN: { a: [-14, -8] }, hot: 1 }), ms: 1200, label: "Belin yere yapışık" },
    ],
  },
  press: {
    view: "front",
    muscles: ["shoulder", "upperArm"],
    hold: { hands: "both", axis: "h" },
    still: [0, 1],
    frames: [
      { pose: standFront({ armN: { a: [42, -88] }, armF: { a: [138, -92] }, hot: 0.3 }), ms: 1000, label: "Yukarı it" },
      { pose: standFront({ armN: { a: [-76, -94] }, armF: { a: [256, -86] }, hot: 1 }), ms: 300, label: "Belini kavislendirme" },
      { pose: standFront({ armN: { a: [-76, -94] }, armF: { a: [256, -86] }, hot: 1 }), ms: 1700, label: "Yavaşça indir" },
      { pose: standFront({ armN: { a: [42, -88] }, armF: { a: [138, -92] }, hot: 0.3 }), ms: 250, label: "Yavaşça indir" },
    ],
  },
  pike: {
    view: "side",
    muscles: ["shoulder", "upperArm"],
    still: [0, 1],
    frames: (() => {
      const legs = { t: [80, 174] as Point, b: -1 as const };
      const arm: Limb = { t: [166, 178], b: 1 };
      const top: Pose = { hip: [108, 112], torso: 44, head: 62, armN: arm, armF: arm, legN: legs, legF: legs, footN: 60, footF: 60, hot: 0.3 };
      const low: Pose = { ...top, hip: [112, 118], torso: 57, head: 64, hot: 1 };
      return [
        { pose: top, ms: 1600, label: "Başını ellerinin önüne indir" },
        { pose: low, ms: 250, label: "Kalça hep yukarıda" },
        { pose: low, ms: 1000, label: "İt" },
        { pose: top, ms: 300, label: "Kalça hep yukarıda" },
      ];
    })(),
  },
  triceps: {
    view: "side",
    muscles: ["upperArm"],
    hold: { hands: "both", axis: "perp" },
    still: [0, 1],
    frames: [
      { pose: stand({ armN: { a: [-84, -222] }, armF: { a: [-80, -220] }, hot: 0.3 }), ms: 1000, label: "Dirsek sabit, yukarı uzat" },
      { pose: stand({ armN: { a: [-86, -92] }, armF: { a: [-82, -90] }, hot: 1 }), ms: 300, label: "Kolun düz" },
      { pose: stand({ armN: { a: [-86, -92] }, armF: { a: [-82, -90] }, hot: 1 }), ms: 1800, label: "Başının arkasına yavaşça indir" },
      { pose: stand({ armN: { a: [-84, -222] }, armF: { a: [-80, -220] }, hot: 0.3 }), ms: 250, label: "Başının arkasına yavaşça indir" },
    ],
  },
  lateral: {
    view: "front",
    muscles: ["shoulder"],
    hold: { hands: "both", axis: "end" },
    still: [0, 1],
    frames: [
      { pose: standFront({ hot: 0.15 }), ms: 1000, label: "Omuz hizasına kadar aç" },
      { pose: standFront({ armN: { a: [2, 8] }, armF: { a: [178, 172] }, hot: 1 }), ms: 350, label: "Omuzlarını kulağına çekme" },
      { pose: standFront({ armN: { a: [2, 8] }, armF: { a: [178, 172] }, hot: 1 }), ms: 2000, label: "Yavaşça indir" },
      { pose: standFront({ hot: 0.15 }), ms: 250, label: "Yavaşça indir" },
    ],
  },
  "reverse-crunch": {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: (() => {
      const arms: Limb = { t: [128, 179], b: 1 };
      const start = lying({ armN: arms, armF: arms, legN: { a: [-72, 24] }, legF: { a: [-72, 24] }, footN: -40, footF: -40, hot: 0.25 });
      const end = lying({ hip: [126, 160], torso: 167, head: 184, armN: arms, armF: arms, legN: { a: [-128, -20] }, legF: { a: [-128, -20] }, footN: -70, footF: -70, hot: 1 });
      return [
        { pose: start, ms: 1000, label: "Dizleri göğsüne çek, kalçayı kaldır" },
        { pose: end, ms: 350, label: "Karnını sık" },
        { pose: end, ms: 1900, label: "Savurmadan indir" },
        { pose: start, ms: 250, label: "Savurmadan indir" },
      ];
    })(),
  },
  rope: {
    view: "front",
    muscles: ["legs"],
    linear: true,
    still: [0, 2],
    frames: [
      { pose: jump(0, 0), ms: 190, label: "Küçük ve yumuşak zıpla" },
      { pose: jump(90, 0), ms: 170, label: "Küçük ve yumuşak zıpla" },
      { pose: jump(180, 9), ms: 170, label: "Küçük ve yumuşak zıpla" },
      { pose: jump(270, 0), ms: 190, label: "Küçük ve yumuşak zıpla" },
      { pose: jump(360, 0), ms: 0, label: "Küçük ve yumuşak zıpla" },
    ],
  },
  shadow: {
    view: "side",
    muscles: ["shoulder"],
    still: [0, 1],
    frames: [
      { pose: boxing({ hot: 0.3 }), ms: 220, label: "Hafif tempo, gardın yüksek" },
      { pose: boxing({ hip: [120, 115], armF: { a: [-4, -4] }, hot: 1 }), ms: 300, label: "Sol" },
      { pose: boxing({ hot: 0.3 }), ms: 240, label: "Hafif tempo, gardın yüksek" },
      { pose: boxing({ hip: [122, 115], torso: -80, armN: { a: [-2, -4] }, hot: 1 }), ms: 320, label: "Sağ" },
      { pose: boxing({ hot: 0.3 }), ms: 700, label: "Hafif tempo, gardın yüksek" },
    ],
  },
  "chest-stretch": {
    view: "side",
    muscles: ["chest"],
    scenery: { kind: "door", x: 90 },
    still: [0, 1],
    frames: [
      { pose: stand({ hip: [116, 111], armN: { t: [97, 46], b: -1 }, legN: { t: [112, 177], b: -1 }, legF: { t: [128, 177], b: -1 }, hot: 0.3 }), ms: 1600, label: "Göğsünü öne ver" },
      { pose: stand({ hip: [124, 112], torso: -86, armN: { t: [97, 46], b: -1 }, legN: { t: [112, 177], b: -1 }, legF: { t: [138, 177], b: -1 }, hot: 1 }), ms: 3600, label: "Omuz aşağıda, nefes al" },
      { pose: stand({ hip: [123, 112], torso: -87, armN: { t: [97, 46], b: -1 }, legN: { t: [112, 177], b: -1 }, legF: { t: [138, 177], b: -1 }, hot: 0.9 }), ms: 1200, label: "Omuz aşağıda, nefes al" },
    ],
  },
  child: {
    view: "side",
    muscles: ["back"],
    still: [0, 1],
    frames: (() => {
      const leg: Limb = { t: [74, 177], b: -1 };
      const up: Pose = { hip: [84, 156], torso: -52, armN: { a: [50, 40] }, armF: { a: [46, 36] }, legN: leg, legF: leg, footN: 180, footF: 180, hot: 0.2 };
      const low: Pose = { ...up, hip: [82, 157], torso: 12, bend: -6, head: 14, armN: { a: [10, 14] }, armF: { a: [8, 12] }, hot: 0.8 };
      return [
        { pose: up, ms: 1800, label: "Topuklarına otur, öne uzan" },
        { pose: low, ms: 4200, label: "Bırak, derin nefes al" },
        { pose: { ...low, hot: 0.6 }, ms: 1800, label: "Bırak, derin nefes al" },
      ];
    })(),
  },
} satisfies Record<string, Move>;

export type MoveId = keyof typeof MOVES;

export function getMove(id: MoveId): Move {
  return MOVES[id];
}
