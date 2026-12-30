import type { MoveId, Prop } from "./moves";
import type { Plan, PlanItem } from "./plan";
import { CARDIO, COOLDOWN, DAYS, GEAR_PROP, WARMUP, type Drill, type ExerciseId } from "./program";

/** Antrenmanın ekran ekran sırası: ısınma, ikişerli hareketler, kondisyon, esneme. */

export type WorkStep = {
  kind: "work";
  phase: "warm" | "main" | "cardio" | "cool";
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

export type RestStep = { kind: "rest"; phase: "main" | "cardio"; id: string; sec: number };

export type SessionStep = WorkStep | RestStep;

export const PHASE_TITLE = {
  warm: "Isınma",
  main: "Hareketler",
  cardio: "Kondisyon",
  cool: "Esneme",
} as const;

const REST = 45;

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

export function buildSteps(plan: Pick<Plan, "day" | "items" | "cardio">): SessionStep[] {
  const steps: SessionStep[] = WARMUP.map(drill("warm"));
  const find = (id: ExerciseId): PlanItem => plan.items.find((item) => item.id === id)!;

  DAYS[plan.day].pairs.forEach((pair, pairIndex) => {
    const items = pair.map(find);
    const rounds = Math.max(...items.map((item) => item.sets));
    for (let set = 1; set <= rounds; set++) {
      if (pairIndex > 0 || set > 1) {
        steps.push({ kind: "rest", phase: "main", id: `rest-${pairIndex}-${set}`, sec: set === 1 ? REST + 15 : REST });
      }
      for (const item of items) {
        if (set > item.sets) continue;
        steps.push({
          kind: "work",
          phase: "main",
          id: item.id,
          name: item.variant.name,
          move: item.variant.move,
          prop: GEAR_PROP[item.variant.gear],
          cues: item.variant.cues,
          muscles: item.exercise.muscles,
          unit: item.exercise.unit,
          target: item.target,
          sides: item.exercise.sides,
          set,
          sets: item.sets,
        });
      }
    }
  });

  if (plan.cardio) {
    const { id, rounds, work, rest } = plan.cardio;
    for (let round = 1; round <= rounds; round++) {
      steps.push({ kind: "rest", phase: "cardio", id: `cardio-rest-${round}`, sec: round === 1 ? 60 : rest });
      steps.push({
        kind: "work",
        phase: "cardio",
        id: "cardio",
        name: CARDIO[id].name,
        move: CARDIO[id].move,
        cues: CARDIO[id].cues,
        unit: "sec",
        target: work,
        set: round,
        sets: rounds,
      });
    }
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
