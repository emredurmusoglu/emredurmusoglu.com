"use client";

import { useEffect, useRef, useState } from "react";

import { getMove, type Move, type MoveId, type Muscle, type Prop } from "@/lib/evde/moves";
import {
  along,
  capsule,
  GROUND,
  mixPose,
  solve,
  type Point,
  type Pose,
  type Solved,
} from "@/lib/evde/rig";

const SKIN = "#e0ab83";
const SKIN_FAR = "#b98560";
const SHIRT = "#f4f6f5";
const SHORTS = "#2f6bd8";
const SHORTS_FAR = "#234f9f";
const SHOE = "#fafafa";
const SHOE_FAR = "#c3ccc8";
const HAIR = "#2a1d17";
const HOT = "#ff4632";
const IRON = "#0c1512";
const STEEL = "#aab6b1";

const smooth = (k: number) => k * k * (3 - 2 * k);

/** Hareketin `time` anındaki pozu ve o an yazılacak ipucu */
function poseAt(move: Move, time: number): { pose: Pose; label?: string } {
  const total = move.frames.reduce((sum, frame) => sum + frame.ms, 0);
  let rest = total ? time % total : 0;
  for (let i = 0; i < move.frames.length; i++) {
    const frame = move.frames[i];
    if (rest < frame.ms) {
      const next = move.frames[(i + 1) % move.frames.length];
      const k = rest / frame.ms;
      return {
        pose: mixPose(frame.pose, next.pose, move.linear ? k : smooth(k)),
        label: frame.label,
      };
    }
    rest -= frame.ms;
  }
  return { pose: move.frames[0].pose, label: move.frames[0].label };
}

function Limb({
  limb,
  widths,
  colors,
}: {
  limb: { root: Point; joint: Point; end: Point };
  widths: [number, number, number];
  colors: [string, string];
}) {
  return (
    <>
      <path d={capsule(limb.joint, limb.end, widths[1], widths[2])} fill={colors[1]} />
      <path d={capsule(limb.root, limb.joint, widths[0], widths[1])} fill={colors[0]} />
    </>
  );
}

function Leg({ leg, foot, far }: { leg: Solved["legN"]; foot: number; far: boolean }) {
  const hem: Point = [
    leg.root[0] + (leg.joint[0] - leg.root[0]) * 0.62,
    leg.root[1] + (leg.joint[1] - leg.root[1]) * 0.62,
  ];
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <>
      <path
        d={capsule(leg.end, along(leg.end, foot, 10), 4.6, 3.4)}
        fill={far ? SHOE_FAR : SHOE}
      />
      <Limb limb={leg} widths={[9, 6.4, 4.2]} colors={[skin, skin]} />
      <path d={capsule(leg.root, hem, 9.8, 8.6)} fill={far ? SHORTS_FAR : SHORTS} />
    </>
  );
}

function Arm({ arm, far }: { arm: Solved["armN"]; far: boolean }) {
  const sleeve: Point = [
    arm.root[0] + (arm.joint[0] - arm.root[0]) * 0.42,
    arm.root[1] + (arm.joint[1] - arm.root[1]) * 0.42,
  ];
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <>
      <Limb limb={arm} widths={[6.4, 5, 3.6]} colors={[skin, skin]} />
      <circle cx={arm.end[0]} cy={arm.end[1]} r={4.4} fill={skin} />
      <path d={capsule(arm.root, sleeve, 7.2, 6.6)} fill={far ? "#cfd8d4" : SHIRT} />
    </>
  );
}

function Weight({
  prop,
  axis,
  hand,
  lower,
}: {
  prop: Prop;
  axis: "end" | "perp" | "h";
  hand: Point;
  lower: number;
}) {
  const at = `translate(${hand[0].toFixed(2)} ${hand[1].toFixed(2)})`;
  if (prop === "bag") {
    return (
      <g transform={at}>
        <path d="M-5 6C-5 -3 5 -3 5 6" fill="none" stroke={IRON} strokeWidth="2.4" />
        <rect x="-11" y="5" width="22" height="25" rx="6" fill="#d98324" />
        <rect x="-7" y="16" width="14" height="10" rx="2.5" fill="#b66a17" />
      </g>
    );
  }
  if (axis === "end") {
    return prop === "bottle" ? (
      <g transform={at}>
        <circle r="6" fill="#8fd0ef" />
        <circle r="2.6" fill="#2b86b8" />
      </g>
    ) : (
      <g transform={at}>
        <circle r="8.4" fill={IRON} stroke={STEEL} strokeWidth="1" />
        <circle r="2.8" fill={STEEL} />
      </g>
    );
  }
  const angle = axis === "h" ? 0 : lower + 90;
  if (prop === "bottle") {
    return (
      <g transform={`${at} rotate(${angle.toFixed(1)})`}>
        <rect x="-11" y="-4.4" width="19" height="8.8" rx="3" fill="#8fd0ef" />
        <rect x="8" y="-2.2" width="4.5" height="4.4" rx="1" fill="#2b86b8" />
      </g>
    );
  }
  return (
    <g transform={`${at} rotate(${angle.toFixed(1)})`}>
      <rect x="-9" y="-1.6" width="18" height="3.2" fill={STEEL} />
      <rect x="-14.5" y="-6.5" width="7" height="13" rx="2" fill={IRON} stroke={STEEL} strokeWidth="0.8" />
      <rect x="7.5" y="-6.5" width="7" height="13" rx="2" fill={IRON} stroke={STEEL} strokeWidth="0.8" />
    </g>
  );
}

function Scenery({ scenery }: { scenery: NonNullable<Move["scenery"]> }) {
  if (scenery.kind === "door") {
    return (
      <rect x={scenery.x - 6} y="14" width="8" height={GROUND - 14} rx="1.5" fill="#fff" opacity="0.22" />
    );
  }
  const { x, y } = scenery;
  return (
    <g fill="#fff" opacity="0.26">
      <rect x={x} y={y} width="42" height="5" rx="2" />
      <rect x={x + 3} y={y + 5} width="4" height={GROUND - y - 5} />
      <rect x={x + 35} y={y + 5} width="4" height={GROUND - y - 5} />
    </g>
  );
}

function Torso({ body, view }: { body: Solved; view: Move["view"] }) {
  if (view === "side") {
    return (
      <>
        <path d={capsule(body.hip, body.waist, 9.6, 9.4)} fill={SHIRT} />
        <path d={capsule(body.waist, body.chest, 9.4, 10.8)} fill={SHIRT} />
        <circle cx={body.hip[0]} cy={body.hip[1]} r="9.7" fill={SHORTS} />
      </>
    );
  }
  const across = (center: Point, half: number): [Point, Point] => [
    along(center, body.front, -half),
    along(center, body.front, half),
  ];
  const [s1, s2] = across(body.chest, 13.5);
  const [w1, w2] = across(body.waist, 10.5);
  const [h1, h2] = across(body.hip, 10.5);
  const list = [s1, s2, w2, h2, h1, w1].map((p) => p.map((n) => n.toFixed(2)).join(" "));
  return (
    <>
      <path
        d={`M${list.join("L")}Z`}
        fill={SHIRT}
        stroke={SHIRT}
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d={capsule(along(body.hip, body.front, -7), along(body.hip, body.front, 7), 8.6, 8.6)}
        fill={SHORTS}
      />
    </>
  );
}

/** Çalışan kaslar: kasıldıkça yanan kırmızı bölgeler */
function Heat({ body, view, muscles }: { body: Solved; view: Move["view"]; muscles: Muscle[] }) {
  const has = (muscle: Muscle) => muscles.includes(muscle);
  const arms = [body.armN, ...(view === "front" ? [body.armF] : [])];
  const spot = (center: Point, rx: number, ry: number, key: string) => (
    <ellipse
      key={key}
      cx={center[0].toFixed(2)}
      cy={center[1].toFixed(2)}
      rx={rx}
      ry={ry}
      transform={`rotate(${(body.torso + 90).toFixed(1)} ${center[0].toFixed(2)} ${center[1].toFixed(2)})`}
    />
  );
  const mid = (a: Point, b: Point, k: number): Point => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
  ];
  const side = view === "side";
  const upper = mid(body.waist, body.chest, 0.6);
  const lower = mid(body.hip, body.waist, 0.75);

  return (
    <g fill={HOT} opacity={(0.12 + body.hot * 0.78).toFixed(2)}>
      {arms.map((arm, index) => (
        <g key={index}>
          {has("upperArm") ? (
            <path d={capsule(mid(arm.root, arm.joint, 0.4), mid(arm.root, arm.joint, 0.85), 4.6, 3.8)} />
          ) : null}
          {has("foreArm") ? (
            <path d={capsule(mid(arm.joint, arm.end, 0.15), mid(arm.joint, arm.end, 0.7), 3.8, 3)} />
          ) : null}
          {has("shoulder") ? (
            <circle cx={arm.root[0]} cy={arm.root[1]} r="5.6" />
          ) : null}
        </g>
      ))}
      {has("chest") && side ? spot(along(upper, body.front, 5), 4.4, 9, "chest") : null}
      {has("back")
        ? side
          ? spot(along(upper, body.front, -4.5), 4.6, 12, "back")
          : spot(along(body.chest, body.torso, 2), 11, 4, "back")
        : null}
      {has("abs") ? spot(along(lower, body.front, 4.5), 4, 10, "abs") : null}
      {has("side")
        ? side
          ? spot(body.waist, 6, 11, "side")
          : [-9, 9].map((offset) => spot(along(lower, body.front, offset), 3.6, 9, `side${offset}`))
        : null}
    </g>
  );
}

function Rope({ body, front }: { body: Solved; front: boolean }) {
  const turn = ((body.rope ?? 0) * Math.PI) / 180;
  // İlk yarı turda ip önden aşağı iniyor, ikincide arkadan yukarı çıkıyor
  if (Math.sin(turn) >= 0 !== front) return null;
  const [l, r] = [body.armF.end, body.armN.end];
  const reach = -Math.cos(turn);
  const y = l[1] + reach * 118;
  return (
    <path
      d={`M${l[0]} ${l[1]}C${l[0] - 16} ${y} ${r[0] + 16} ${y} ${r[0]} ${r[1]}`}
      fill="none"
      stroke="#ffd34d"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  );
}

function Head({ body, view }: { body: Solved; view: Move["view"] }) {
  const [x, y] = body.head;
  // Öne eğilmiş, bize bakan biri: başın tepesi görünüyor, boyun görünmüyor
  if (body.bentOver) {
    return (
      <g transform={`translate(${x.toFixed(2)} ${(y - 7).toFixed(2)})`}>
        <ellipse rx="9.4" ry="10.6" fill={SKIN} />
        <path d="M-9.8 3C-12 -15 12 -15 9.8 3C5 6.4 -5 6.4 -9.8 3Z" fill={HAIR} />
      </g>
    );
  }
  const tilt = Math.atan2(y - body.chest[1], x - body.chest[0]) * (180 / Math.PI) + 90;
  return (
    <>
      <path d={capsule(body.chest, body.head, 5, 4.6)} fill={SKIN} />
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tilt.toFixed(1)})`}>
        <ellipse rx={view === "side" ? 9.6 : 9} ry="10.8" fill={SKIN} />
        {view === "side" ? (
          <path d="M8.6 -4.6C6 -12.4 -4 -13.4 -8.6 -7.6C-11.4 -3.6 -10.6 2.4 -8 5C-6 4 -5.4 0 -4.4 -2.6C0 -2.4 5 -2.6 8.6 -4.6Z" fill={HAIR} />
        ) : (
          <path d="M-9.4 -1C-11 -13.6 11 -13.6 9.4 -1C6.6 -5.8 -6.6 -5.8 -9.4 -1Z" fill={HAIR} />
        )}
      </g>
    </>
  );
}

export function FigureFrame({ move, pose, prop }: { move: Move; pose: Pose; prop?: Prop }) {
  const body = solve(pose, move.view);
  const weight = (side: "N" | "F") => {
    if (!prop || !move.hold) return null;
    // Çanta tek: iki elle tutulsa da yakın elde çiziliyor
    const only = prop === "bag" && move.hold.hands === "both" ? "N" : move.hold.hands;
    if (only !== "both" && only !== side) return null;
    const arm = side === "N" ? body.armN : body.armF;
    return <Weight prop={prop} axis={move.hold.axis} hand={arm.end} lower={arm.lower} />;
  };
  const front = move.view === "front";

  return (
    <>
      <ellipse cx={(body.hip[0] + body.chest[0]) / 2} cy={GROUND + 1} rx={front ? 34 : 52} ry="3.4" fill="#000" opacity="0.22" />
      {move.scenery ? <Scenery scenery={move.scenery} /> : null}
      {body.rope !== undefined ? <Rope body={body} front={false} /> : null}
      {front ? (
        <>
          <Leg leg={body.legF} foot={body.footF} far={false} />
          <Leg leg={body.legN} foot={body.footN} far={false} />
          <Torso body={body} view="front" />
          <Arm arm={body.armF} far={false} />
          <Arm arm={body.armN} far={false} />
          <Heat body={body} view="front" muscles={move.muscles} />
          <Head body={body} view="front" />
          {weight("F")}
          {weight("N")}
        </>
      ) : (
        <>
          {weight("F")}
          <Arm arm={body.armF} far />
          <Leg leg={body.legF} foot={body.footF} far />
          <Head body={body} view="side" />
          <Torso body={body} view="side" />
          <Leg leg={body.legN} foot={body.footN} far={false} />
          {weight("N")}
          <Arm arm={body.armN} far={false} />
          <Heat body={body} view="side" muscles={move.muscles} />
        </>
      )}
      {body.rope !== undefined ? <Rope body={body} front /> : null}
    </>
  );
}

const boxes = new Map<MoveId, string>();

/**
 * Hareketin bütün karelerini içine alan çerçeve: yatarak yapılanlar koca bir
 * boşluğun dibinde küçücük kalmasın.
 */
function viewBox(id: MoveId): string {
  const known = boxes.get(id);
  if (known) return known;
  const move = getMove(id);
  const points = move.frames.flatMap(({ pose }) => {
    const body = solve(pose, move.view);
    return [
      body.hip,
      body.chest,
      along(body.head, -90, 6),
      ...[body.armN, body.armF, body.legN, body.legF].flatMap((limb) => [limb.joint, limb.end]),
    ];
  });
  if (move.scenery?.kind === "chair") {
    points.push([move.scenery.x, move.scenery.y], [move.scenery.x + 42, move.scenery.y]);
  }
  if (move.frames.some(({ pose }) => pose.rope !== undefined)) points.push([120, 10]);
  const xs = points.map(([x]) => x);
  const top = Math.min(...points.map(([, y]) => y)) - 16;
  const bottom = GROUND + 12;
  const center = (Math.min(...xs) + Math.max(...xs)) / 2;
  const width = Math.max(Math.max(...xs) - Math.min(...xs) + 36, 140);
  const height = Math.max(bottom - top, 104);
  const box = [center - width / 2, bottom - height, width, height].map((n) => n.toFixed(1)).join(" ");
  boxes.set(id, box);
  return box;
}

/** Zemin: çerçevenin dışına da taşıyor, sahneyi boydan boya kaplıyor */
function Mat({ className }: { className: string }) {
  return <rect x="-1500" y={GROUND - 9} width="3000" height="900" className={className} />;
}

/** Tek kare: listedeki küçük resimler ve başlangıç/bitiş pozları */
export function FigureStill({
  move: id,
  at = 1,
  prop,
  className,
}: {
  move: MoveId;
  /** 0 başlangıç, 1 bitiş */
  at?: 0 | 1;
  prop?: Prop;
  className?: string;
}) {
  const move = getMove(id);
  return (
    <svg viewBox={viewBox(id)} className={className} aria-hidden="true">
      <Mat className="fill-evde-mat" />
      <FigureFrame move={move} pose={move.frames[move.still[at]].pose} prop={prop} />
    </svg>
  );
}

/**
 * Hareketi döngüde oynatır. Cihazda "hareketi azalt" açıksa kareler
 * akmıyor, başlangıç ve bitiş pozu sırayla gösteriliyor.
 */
export function Figure({
  move: id,
  prop,
  playing = true,
  mirrored = false,
  showLabel = true,
  matClassName = "fill-evde-mat",
  className,
}: {
  move: MoveId;
  prop?: Prop;
  playing?: boolean;
  /** İkinci taraf: figür aynalanıyor */
  mirrored?: boolean;
  showLabel?: boolean;
  matClassName?: string;
  className?: string;
}) {
  const move = getMove(id);
  const [time, setTime] = useState(0);
  const clock = useRef(0);

  useEffect(() => {
    clock.current = 0;
  }, [id]);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const starts = move.frames.map((_, index) =>
        move.frames.slice(0, index).reduce((sum, frame) => sum + frame.ms, 0),
      );
      let at = 0;
      const timer = setInterval(() => {
        at = 1 - at;
        setTime(starts[move.still[at]]);
      }, 1800);
      return () => clearInterval(timer);
    }
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      clock.current += Math.min(100, now - last);
      last = now;
      setTime(clock.current);
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [move, playing]);

  const { pose, label } = poseAt(move, time);

  return (
    <div className={className}>
      <svg
        viewBox={viewBox(id)}
        preserveAspectRatio="xMidYMax meet"
        className="block h-full min-h-0 w-full flex-1 overflow-visible"
        style={mirrored ? { transform: "scaleX(-1)" } : undefined}
        aria-hidden="true"
      >
        <Mat className={matClassName} />
        <FigureFrame move={move} pose={pose} prop={prop} />
      </svg>
      {showLabel ? (
        <p className="relative h-6 shrink-0 text-center text-[15px] text-white/90">{label}</p>
      ) : null}
    </div>
  );
}
