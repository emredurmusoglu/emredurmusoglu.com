import type { MoveId, Prop } from "./moves";
import type { Plan, PlanItem } from "./plan";
import { CARDIO, COOLDOWN, DAYS, GEAR_PROP, sidesOf, WARMUP, type Drill, type ExerciseId } from "./program";

/**
 * Antrenmanın ekran ekran sırası: ısınma, ikişerli hareketler, karın, esneme.
 * İp üst üste zorladığı için kendi bölümü yok, turları setlerin arasına dağılıyor.
 */

export type WorkStep = {
  kind: "work";
  phase: "warm" | "main" | "cardio" | "core" | "cool";
  /** Hareketin kimliği; "bu hareketi atla" aynı kimlikli bütün setleri geçiyor */
  id: string;
  name: string;
  move: MoveId;
  prop?: Prop;
  cues: string[];
  muscles?: string;
  unit: "rep" | "sec";
  target: number;
  sides?: "kol" | "taraf";
  set: number;
  sets: number;
};

export type RestStep = { kind: "rest"; phase: "main" | "core"; id: string; sec: number };

export type SessionStep = WorkStep | RestStep;

export const PHASE_TITLE = {
  warm: "Isınma",
  main: "Hareketler",
  cardio: "Kondisyon",
  core: "Karın",
  cool: "Esneme",
} as const;

const REST = 45;
/** Dambılı bırakıp ipi almaya yetecek kadar */
const ROPE_SETUP = 15;
const CORE_REST = 30;

function drill(phase: "warm" | "cool") {
  return (item: Drill): WorkStep => ({
    kind: "work",
    phase,
    id: item.id,
    name: item.name,
    move: item.move,
    cues: item.cues,
    unit: "sec",
    target: item.sec,
    sides: item.sides,
    set: 1,
    sets: 1,
  });
}

function work(phase: "main" | "core", item: PlanItem, set: number): WorkStep {
  return {
    kind: "work",
    phase,
    id: item.id,
    name: item.variant.name,
    move: item.variant.move,
    prop: GEAR_PROP[item.variant.gear],
    cues: item.variant.cues,
    muscles: item.exercise.muscles,
    unit: item.exercise.unit,
    target: item.target,
    sides: sidesOf(item.exercise, item.variant),
    set,
    sets: item.sets,
  };
}

export function buildSteps(plan: Pick<Plan, "day" | "items" | "cardio">): SessionStep[] {
  const steps: SessionStep[] = WARMUP.map(drill("warm"));
  const find = (id: ExerciseId): PlanItem => plan.items.find((item) => item.id === id)!;
  const { pairs, core } = DAYS[plan.day];

  const rounds = pairs.flatMap((pair) => {
    const items = pair.map(find);
    return Array.from({ length: Math.max(...items.map((item) => item.sets)) }, (_, index) => ({
      items: items.filter((item) => index < item.sets),
      set: index + 1,
      last: index + 1 === Math.max(...items.map((item) => item.sets)),
    }));
  });
  const { cardio } = plan;
  // İp turlarının hangi setlerden sonra geleceği: araya eşit aralıkla yayılıyor
  const slots = cardio
    ? Array.from({ length: cardio.rounds }, (_, turn) =>
        Math.floor(((turn + 0.5) * rounds.length) / cardio.rounds),
      )
    : [];

  rounds.forEach(({ items, set, last }, index) => {
    for (const item of items) steps.push(work("main", item, set));
    const turn = slots.indexOf(index);
    if (cardio && turn >= 0) {
      steps.push({ kind: "rest", phase: "main", id: `rope-${index}`, sec: ROPE_SETUP });
      steps.push({
        kind: "work",
        phase: "cardio",
        id: "cardio",
        name: CARDIO[cardio.id].name,
        move: CARDIO[cardio.id].move,
        cues: CARDIO[cardio.id].cues,
        unit: "sec",
        target: cardio.work,
        set: turn + 1,
        sets: cardio.rounds,
      });
      steps.push({ kind: "rest", phase: "main", id: `rest-${index}`, sec: cardio.rest });
    } else {
      steps.push({ kind: "rest", phase: "main", id: `rest-${index}`, sec: last ? REST + 15 : REST });
    }
  });

  const coreItems = core.map(find);
  const coreRounds = Math.max(...coreItems.map((item) => item.sets));
  for (let set = 1; set <= coreRounds; set++) {
    if (set > 1) steps.push({ kind: "rest", phase: "core", id: `core-${set}`, sec: CORE_REST });
    for (const item of coreItems) if (set <= item.sets) steps.push(work("core", item, set));
  }

  steps.push(...COOLDOWN.map(drill("cool")));
  return steps;
}

/** Süreli işlerden önceki hazırlık: yere yatmaya, ipi almaya vakit olsun */
export function prepSeconds(step: WorkStep, afterRest: boolean): number {
  if (step.unit !== "sec") return 0;
  return afterRest ? 3 : 8;
}

export const SWITCH_SECONDS = 5;

export function estimateMinutes(steps: SessionStep[]): number {
  let seconds = 0;
  steps.forEach((step, index) => {
    if (step.kind === "rest") seconds += step.sec;
    else {
      const once = step.unit === "sec" ? step.target : step.target * 4;
      seconds += once * (step.sides ? 2 : 1) + (step.sides && step.unit === "sec" ? SWITCH_SECONDS : 0);
      seconds += step.unit === "sec" ? prepSeconds(step, steps[index - 1]?.kind === "rest") : 8;
    }
  });
  return Math.round(seconds / 60);
}

/**
 * Sıradaki ekran. Atlanan hareketlerin setleri geçiliyor; ikisi de atlanmış
 * bir çiftin arasında üst üste dinlenme kalmasın.
 */
export function nextIndex(steps: SessionStep[], from: number, skipped: string[]): number {
  let index = from + 1;
  let rest = -1;
  while (index < steps.length) {
    const step = steps[index];
    if (step.kind === "rest") rest = index;
    else if (!skipped.includes(step.id)) break;
    index += 1;
  }
  if (index >= steps.length) return steps.length;
  // Aradaki son dinlenmeyi ver, ama zaten dinlenmeden geliyorsak verme
  return rest >= 0 && steps[from]?.kind !== "rest" ? rest : index;
}

export function previousIndex(steps: SessionStep[], from: number, skipped: string[]): number {
  for (let index = from - 1; index >= 0; index--) {
    const step = steps[index];
    if (step.kind === "work" && !skipped.includes(step.id)) return index;
  }
  return from;
}

/** Dinlenmede gösterilecek hareket */
export function upcomingWork(steps: SessionStep[], from: number, skipped: string[]): WorkStep | null {
  for (let index = from + 1; index < steps.length; index++) {
    const step = steps[index];
    if (step.kind === "work" && !skipped.includes(step.id)) return step;
  }
  return null;
}
