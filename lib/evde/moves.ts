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

export type Prop = "dumbbell";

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

/** Aynı hareketin yavaş ya da beklemeli hali: bazı karelerin süresi ve yazısı değişiyor */
const tempo = (move: Move, changes: Record<number, Partial<Frame>>): Move => ({
  ...move,
  frames: move.frames.map((frame, index) => ({ ...frame, ...changes[index] })),
});

const BASE = {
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

/* ---------------------------------------------------------------- karın */

const flatArms: Limb = { t: [128, 179], b: 1 };
const legsUp: Limb = { a: [-90, -88] };

const legLower = (down: Limb, foot: number, up: Limb, downMs: number): Move => {
  const top = lying({ armN: flatArms, armF: flatArms, legN: up, legF: up, footN: -60, footF: -60, hot: 0.35 });
  const low = lying({ armN: flatArms, armF: flatArms, legN: down, legF: down, footN: foot, footF: foot, hot: 1 });
  return {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: top, ms: downMs, label: downMs > 3000 ? "5 saniyede indir" : "Yavaşça indir" },
      { pose: low, ms: 500, label: "Belin yere yapışık" },
      { pose: low, ms: 1100, label: "Kaldır" },
      { pose: top, ms: 200, label: "Kaldır" },
    ],
  };
};

const bentKnees: Limb = { t: [181, 177], b: -1 };
const crunchPose = (up: boolean, high: boolean): Pose => {
  const turn = up ? 24 : 0;
  const arm: Limb = high ? { a: [-90, -90] } : { a: [-20 + turn, -115 + turn] };
  return lying({
    torso: 180 + turn,
    bend: up ? -3 : 0,
    head: 184 + turn * 1.3,
    armN: arm,
    armF: arm,
    legN: bentKnees,
    legF: bentKnees,
    footN: 0,
    footF: 0,
    hot: up ? 1 : 0.25,
  });
};
const crunch = (high: boolean): Move => ({
  view: "side",
  muscles: ["abs"],
  hold: { hands: "N", axis: "perp" },
  still: [0, 1],
  frames: [
    { pose: crunchPose(false, high), ms: 1000, label: high ? "Ağırlığı tavana it" : "Omuzlarını yerden kaldır" },
    { pose: crunchPose(true, high), ms: 700, label: "Tepede sık, nefes ver" },
    { pose: crunchPose(true, high), ms: 1900, label: "Yavaşça indir" },
    { pose: crunchPose(false, high), ms: 200, label: "Yavaşça indir" },
  ],
});

const elbowPlank = (shoulder: Point, ankle: Point, upper: number, hot: number): Pose =>
  plank(shoulder, ankle, { armN: { a: [upper, 0] }, armF: { a: [upper, 0] }, hot });

const cycle = (hold: number, label: string): Move => {
  const inLeg: Limb = { a: [-122, 12] };
  const outLeg: Limb = { a: [-15, -10] };
  const hands: Limb = { t: [76, 146], b: 1 };
  const pose = (near: boolean): Pose =>
    lying({
      torso: 205,
      bend: -3,
      head: 216,
      armN: hands,
      armF: hands,
      legN: near ? inLeg : outLeg,
      legF: near ? outLeg : inLeg,
      footN: near ? -40 : -30,
      footF: near ? -30 : -40,
      hot: 1,
    });
  return {
    view: "side",
    muscles: ["abs", "side"],
    still: [0, 2],
    frames: [
      { pose: pose(true), ms: hold, label },
      { pose: pose(true), ms: 1000, label: "Yavaşça diğer tarafa dön" },
      { pose: pose(false), ms: hold, label },
      { pose: pose(false), ms: 1000, label: "Yavaşça diğer tarafa dön" },
    ],
  };
};

const twist = (feetUp: boolean): Move => {
  const shin = feetUp ? 0.42 : 0.78;
  const seat = (hand: Point, hot: number): Pose =>
    standFront({
      hip: [120, 170],
      torsoScale: 0.9,
      armN: { t: hand, b: 1 },
      armF: { t: hand, b: -1 },
      legN: { a: [-48, 78], s: [0.6, shin] },
      legF: { a: [228, 102], s: [0.6, shin] },
      hot,
    });
  return {
    view: "front",
    muscles: ["side", "abs"],
    hold: { hands: "N", axis: "h" },
    still: [0, 2],
    frames: [
      { pose: seat([147, 147], 1), ms: 450, label: "Omuzlarınla dön" },
      { pose: seat([147, 147], 1), ms: 1300, label: "Yavaşça diğer tarafa" },
      { pose: seat([93, 147], 1), ms: 450, label: "Omuzlarınla dön" },
      { pose: seat([93, 147], 1), ms: 1300, label: "Yavaşça diğer tarafa" },
    ],
  };
};

const hollow = (over: Partial<Pose>): Move => {
  const pose = (lift: number, hot: number) =>
    lying({ torso: 194 + lift, bend: -2, head: 202 + lift, footN: -20, footF: -20, ...over, hot });
  return {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: pose(0, 0.8), ms: 1600, label: "Belini yere bastır" },
      { pose: pose(2, 1), ms: 1600, label: "Kısa kısa nefes al" },
    ],
  };
};

const hipLift = (up: boolean): Pose =>
  lying({
    ...(up ? { hip: [127, 158] as Point, torso: 164, head: 184 } : {}),
    armN: flatArms,
    armF: flatArms,
    legN: up ? { a: [-93, -91] } : legsUp,
    legF: up ? { a: [-93, -91] } : legsUp,
    footN: -60,
    footF: -60,
    hot: up ? 1 : 0.3,
  });

/* ----------------------------------------------- aynı ağırlıkla daha zoru */

const curlLow: Limb = { a: [88, 82] };
const curlHalf: Limb = { a: [86, -4] };
const curlHigh: Limb = { a: [80, -52] };
const curlAt = (arm: Limb, hot: number) => stand({ armN: arm, armF: arm, hot });

const rowBoth = (arm: Limb, hot: number): Pose =>
  rowPose({ torso: -24, head: -16, armN: arm, armF: arm, hot });

const upN: Limb = { a: [-76, -94] };
const upF: Limb = { a: [256, -86] };
const pressAlt = (n: Limb, f: Limb, hot: number) => standFront({ armN: n, armF: f, hot });

export const MOVES = {
  ...BASE,

  "leg-lower-bent": legLower({ a: [-38, 48] }, 0, TABLE_LEG, 1900),
  "leg-lower": legLower({ a: [-13, -11] }, -60, legsUp, 2400),
  "leg-lower-slow": legLower({ a: [-13, -11] }, -60, legsUp, 5000),
  crunch: crunch(false),
  "crunch-high": crunch(true),
  plank: {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: elbowPlank([165, 153], [55, 171], 90, 0.8), ms: 1700, label: "Kalçanı sık, belin düz" },
      { pose: elbowPlank([165, 152.4], [55, 171], 90, 1), ms: 1700, label: "Dirseklerini ayaklarına doğru çek" },
    ],
  },
  "plank-saw": {
    view: "side",
    muscles: ["abs", "shoulder"],
    still: [0, 1],
    frames: [
      { pose: elbowPlank([158, 154.2], [49, 171], 74, 0.8), ms: 1400, label: "Öne kay" },
      { pose: elbowPlank([172, 154.2], [62, 171], 106, 1), ms: 1400, label: "Geri kay, belin çökmesin" },
    ],
  },
  "plank-long": {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: elbowPlank([156, 158], [46, 171], 52, 0.9), ms: 1700, label: "Dirseklerin omzundan önde" },
      { pose: elbowPlank([156, 157.4], [46, 171], 52, 1), ms: 1700, label: "Belin çökerse bırak" },
    ],
  },
  bicycle: cycle(350, "Omzunu dizine götür"),
  "bicycle-hold": cycle(1800, "İkiye kadar bekle"),
  twist: twist(false),
  "twist-up": twist(true),
  "hollow-tuck": hollow({ armN: { a: [-18, -14] }, armF: { a: [-18, -14] }, legN: { a: [-112, 4] }, legF: { a: [-112, 4] } }),
  hollow: hollow({ armN: { a: [206, 204] }, armF: { a: [206, 204] }, legN: { a: [-16, -14] }, legF: { a: [-16, -14] } }),
  "hip-lift": {
    view: "side",
    muscles: ["abs"],
    still: [0, 1],
    frames: [
      { pose: hipLift(false), ms: 800, label: "Ayaklarını tavana it" },
      { pose: hipLift(true), ms: 400, label: "Kalçan havada" },
      { pose: hipLift(true), ms: 1700, label: "Yavaşça indir" },
      { pose: hipLift(false), ms: 250, label: "Yavaşça indir" },
    ],
  },
  "deadbug-hold": tempo(BASE.deadbug, {
    1: { ms: 3200, label: "Üçe kadar bekle" },
    3: { ms: 3200, label: "Üçe kadar bekle" },
  }),
  "side-plank-dip": tempo(
    { ...BASE["side-plank"], frames: [BASE["side-plank"].frames[0], BASE["side-plank"].frames[1], BASE["side-plank"].frames[1]] },
    { 0: { ms: 900 }, 1: { ms: 300, label: "Tepede sık" }, 2: { ms: 1300, label: "Yere değmeden indir" } },
  ),

  "row-hold": tempo(BASE.row, { 1: { ms: 2100, label: "İkiye kadar bekle" } }),
  "row-both": {
    view: "side",
    muscles: ["back"],
    hold: { hands: "both", axis: "h" },
    still: [0, 1],
    frames: [
      { pose: rowBoth({ a: [90, 90] }, 0.15), ms: 900, label: "İki dirseği kalçana çek" },
      { pose: rowBoth({ a: [190, 92] }, 1), ms: 450, label: "Kürek kemiklerini sık" },
      { pose: rowBoth({ a: [190, 92] }, 1), ms: 1900, label: "Belin düz, yavaşça indir" },
      { pose: rowBoth({ a: [90, 90] }, 0.15), ms: 250, label: "Belin düz, yavaşça indir" },
    ],
  },
  "curl-hold": {
    ...BASE.curl,
    frames: [
      { pose: curlAt(curlLow, 0.15), ms: 700, label: "Yarıya kadar kaldır" },
      { pose: curlAt(curlHalf, 0.9), ms: 2000, label: "Yarıda ikiye kadar bekle" },
      { pose: curlAt(curlHalf, 0.9), ms: 600, label: "Tepeye çıkar" },
      { pose: curlAt(curlHigh, 1), ms: 2400, label: "3 saniyede indir" },
      { pose: curlAt(curlLow, 0.15), ms: 200, label: "3 saniyede indir" },
    ],
    still: [0, 1],
  },
  "curl-half": {
    ...BASE.curl,
    frames: [
      { pose: curlAt(curlLow, 0.15), ms: 900, label: "Tepeye kadar kaldır" },
      { pose: curlAt(curlHigh, 1), ms: 1000, label: "Yarıya indir" },
      { pose: curlAt(curlHalf, 0.9), ms: 800, label: "Tekrar tepeye" },
      { pose: curlAt(curlHigh, 1), ms: 2200, label: "Şimdi sonuna kadar indir" },
      { pose: curlAt(curlLow, 0.15), ms: 250, label: "Şimdi sonuna kadar indir" },
    ],
    still: [0, 2],
  },
  "hammer-slow": tempo(BASE.hammer, {
    1: { ms: 3400, label: "4 saniyede indir" },
    3: { ms: 3400, label: "4 saniyede indir" },
  }),
  "reverse-fly-hold": tempo(BASE["reverse-fly"], { 1: { ms: 2100, label: "İkiye kadar bekle" } }),
  "suitcase-march": {
    view: "front",
    muscles: ["side", "abs"],
    hold: { hands: "N", axis: "end" },
    still: [0, 1],
    frames: [
      { pose: standFront({ armN: { a: [82, 88] }, hot: 0.7 }), ms: 900, label: "Dizini kalçana kadar çek" },
      { pose: standFront({ armN: { a: [82, 88] }, legF: { a: [110, 90], s: [0.3, 0.95] }, hot: 1 }), ms: 900, label: "Ağırlığa doğru eğilme" },
      { pose: standFront({ armN: { a: [82, 88] }, hot: 0.7 }), ms: 900, label: "Diğer diz" },
      { pose: standFront({ armN: { a: [82, 88] }, legN: { a: [70, 90], s: [0.3, 0.95] }, hot: 1 }), ms: 900, label: "Ağırlığa doğru eğilme" },
    ],
  },
  "press-slow": tempo(BASE.press, { 2: { ms: 4000, label: "4 saniyede indir" } }),
  "press-alt": {
    ...BASE.press,
    frames: [
      { pose: pressAlt(upN, upF, 0.8), ms: 1500, label: "Tek kolu indir, diğeri yukarıda" },
      { pose: pressAlt({ a: [42, -88] }, upF, 1), ms: 1100, label: "Yukarı it" },
      { pose: pressAlt(upN, upF, 0.8), ms: 1500, label: "Diğer kol" },
      { pose: pressAlt(upN, { a: [138, -92] }, 1), ms: 1100, label: "Yukarı it" },
    ],
  },
  "triceps-hold": tempo(BASE.triceps, { 3: { ms: 2100, label: "Altta ikiye kadar bekle" } }),
  "lateral-hold": tempo(BASE.lateral, { 1: { ms: 2100, label: "Tepede ikiye kadar bekle" } }),
} satisfies Record<string, Move>;

export type MoveId = keyof typeof MOVES;

export function getMove(id: MoveId): Move {
  return MOVES[id];
}
