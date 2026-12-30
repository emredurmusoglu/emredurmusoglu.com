/**
 * Hareket animasyonlarının iskeleti. Her poz birkaç açı ve nokta; aradaki
 * kareler bunların arasında hesaplanıyor. Kol ve bacak iki türlü verilebiliyor:
 *
 * - `a`: üst ve alt parçanın açısı (curl gibi, dirseğin yerinde kaldığı işler)
 * - `t`: elin/ayağın duracağı nokta (şınav gibi, elin yerden kalkmadığı işler);
 *   dirsek ve diz ters kinematikle bulunuyor, uzuvlar hiç uzayıp kısalmıyor.
 *
 * Açılar derece: 0 sağ, 90 aşağı, -90 yukarı. Zemin y = GROUND.
 */

export const GROUND = 182;

export type Point = [x: number, y: number];

export type Limb =
  | { a: [upper: number, lower: number]; s?: [number, number] }
  | { t: Point; b: 1 | -1; s?: [number, number] };

export type Pose = {
  hip: Point;
  /** Kalçadan omuza doğru açı; ayakta -90 */
  torso: number;
  /** Gövde boyu çarpanı: öne eğilmiş biri önden bakınca kısa görünüyor */
  torsoScale?: number;
  /** Belin ortasının öne (+) ya da arkaya (-) kavisi */
  bend?: number;
  /** Boyundan başa doğru açı; verilmezse gövdeyle aynı */
  head?: number;
  armN: Limb;
  armF: Limb;
  legN: Limb;
  legF: Limb;
  footN?: number;
  footF?: number;
  /** Çalışan kasın ne kadar yandığı, 0–1 */
  hot?: number;
  /** İp atlamada ipin turu, derece (0 tepede, 180 ayak altında) */
  rope?: number;
};

export const SEG = {
  torso: 44,
  upperArm: 24,
  foreArm: 23,
  thigh: 34,
  shin: 33,
  foot: 11,
  head: 19,
};

const RAD = Math.PI / 180;

export function along(from: Point, angle: number, length: number): Point {
  return [
    from[0] + Math.cos(angle * RAD) * length,
    from[1] + Math.sin(angle * RAD) * length,
  ];
}

function solveLimb(root: Point, limb: Limb, l1: number, l2: number) {
  const [s1, s2] = limb.s ?? [1, 1];
  const a = l1 * s1;
  const b = l2 * s2;
  if ("a" in limb) {
    const joint = along(root, limb.a[0], a);
    return { root, joint, end: along(joint, limb.a[1], b), lower: limb.a[1] };
  }
  const dx = limb.t[0] - root[0];
  const dy = limb.t[1] - root[1];
  const base = Math.atan2(dy, dx) / RAD;
  const d = Math.min(
    a + b - 0.05,
    Math.max(Math.abs(a - b) + 0.05, Math.hypot(dx, dy)),
  );
  const inner = Math.acos((a * a + d * d - b * b) / (2 * a * d)) / RAD;
  const joint = along(root, base + limb.b * inner, a);
  const end = along(root, base, d);
  return {
    root,
    joint,
    end,
    lower: Math.atan2(end[1] - joint[1], end[0] - joint[0]) / RAD,
  };
}

export type View = "side" | "front";

export function solve(pose: Pose, view: View) {
  const length = SEG.torso * (pose.torsoScale ?? 1);
  const chest = along(pose.hip, pose.torso, length);
  const front = pose.torso + 90;
  const middle = along(pose.hip, pose.torso, length / 2);
  const waist = along(middle, front, pose.bend ?? 0);
  const shoulderHalf = view === "front" ? 15 : 0;
  const hipHalf = view === "front" ? 7.5 : 0;

  return {
    hip: pose.hip,
    waist,
    chest,
    front,
    torso: pose.torso,
    head: along(chest, pose.head ?? pose.torso, SEG.head),
    armN: solveLimb(along(chest, front, shoulderHalf), pose.armN, SEG.upperArm, SEG.foreArm),
    armF: solveLimb(along(chest, front, -shoulderHalf), pose.armF, SEG.upperArm, SEG.foreArm),
    legN: solveLimb(along(pose.hip, front, hipHalf), pose.legN, SEG.thigh, SEG.shin),
    legF: solveLimb(along(pose.hip, front, -hipHalf), pose.legF, SEG.thigh, SEG.shin),
    footN: pose.footN ?? (view === "front" ? 62 : 0),
    footF: pose.footF ?? (view === "front" ? 118 : 0),
    hot: pose.hot ?? 0,
    rope: pose.rope,
    bentOver: (pose.torsoScale ?? 1) < 0.6,
  };
}

export type Solved = ReturnType<typeof solve>;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPoint = (a: Point, b: Point, k: number): Point => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
];

function mixLimb(a: Limb, b: Limb, k: number): Limb {
  const s: [number, number] | undefined =
    a.s || b.s ? mixPoint(a.s ?? [1, 1], b.s ?? [1, 1], k) : undefined;
  if ("a" in a && "a" in b) return { a: mixPoint(a.a, b.a, k), s };
  if ("t" in a && "t" in b) return { t: mixPoint(a.t, b.t, k), b: a.b, s };
  return k < 0.5 ? a : b;
}

export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const optional = (x: number | undefined, y: number | undefined, fallback: number) =>
    x === undefined && y === undefined
      ? undefined
      : mix(x ?? fallback, y ?? fallback, k);
  return {
    hip: mixPoint(a.hip, b.hip, k),
    torso: mix(a.torso, b.torso, k),
    torsoScale: optional(a.torsoScale, b.torsoScale, 1),
    bend: optional(a.bend, b.bend, 0),
    head: mix(a.head ?? a.torso, b.head ?? b.torso, k),
    armN: mixLimb(a.armN, b.armN, k),
    armF: mixLimb(a.armF, b.armF, k),
    legN: mixLimb(a.legN, b.legN, k),
    legF: mixLimb(a.legF, b.legF, k),
    footN: optional(a.footN, b.footN, 0),
    footF: optional(a.footF, b.footF, 0),
    hot: mix(a.hot ?? 0, b.hot ?? 0, k),
    rope: optional(a.rope, b.rope, 0),
  };
}

/** İki farklı kalınlıkta daireyi saran biçim: kol ve bacak parçaları */
export function capsule(p: Point, q: Point, r1: number, r2: number): string {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const f = (n: number) => n.toFixed(2);
  if (d <= Math.abs(r1 - r2) + 0.01) {
    const [c, r] = r1 > r2 ? [p, r1] : [q, r2];
    return `M${f(c[0] - r)} ${f(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  }
  const base = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const spread = Math.acos((r1 - r2) / d);
  const on = (c: Point, r: number, angle: number): Point => [
    c[0] + Math.cos(angle) * r,
    c[1] + Math.sin(angle) * r,
  ];
  const a = on(p, r1, base + spread);
  const b = on(p, r1, base - spread);
  const c = on(q, r2, base - spread);
  const e = on(q, r2, base + spread);
  return [
    `M${f(a[0])} ${f(a[1])}`,
    `A${r1} ${r1} 0 ${spread < Math.PI / 2 ? 1 : 0} 1 ${f(b[0])} ${f(b[1])}`,
    `L${f(c[0])} ${f(c[1])}`,
    `A${r2} ${r2} 0 ${spread > Math.PI / 2 ? 1 : 0} 1 ${f(e[0])} ${f(e[1])}`,
    "Z",
  ].join("");
}
