import {
  dayExercises,
  DAYS,
  getExercise,
  type CardioId,
  type DayId,
  type Exercise,
  type ExerciseId,
  type Variant,
} from "./program";
import { buildSteps, estimateMinutes } from "./steps";
import type { Workout, WorkoutCardio, WorkoutItem } from "./workout";

/**
 * Bir sonraki antrenmanı geçmişten hesaplayan kurallar. Ayrı bir "seviye"
 * saklanmıyor: her hareketin yenisi, son yapılışından ve o günkü cevaptan
 * çıkıyor. Kurallar:
 *
 * - Kolay geldi: iki adım yukarı (12 → 14 tekrar). Sınır dolunca aynı ağırlıkla daha
 *   zor çeşit; plaka eklemek hiç önerilmiyor
 * - Zorladı: işaretlenenler iki adım, ötekiler bir adım aşağı
 * - İyiydi: aynı hedef iki kez rahat yapılınca bir adım yukarı. Bir antrenmanda
 *   en fazla üç hareket artıyor.
 * - Karın ve ip kendiliğinden hiç artmıyor, sadece "az geldi" diye işaretlenince.
 * - Ara verilince: 1 haftaya kadar aynen, 2 haftaya kadar artış yok, 4 haftaya
 *   kadar bir set eksik ve biraz hafif, daha uzunsa baştaki düzen.
 */

export type Ease = 0 | 1 | 2 | 3;

export type PlanItem = WorkoutItem & {
  exercise: Exercise;
  variant: Variant;
  /** Geçen sefere göre ne değişti: "10 → 12 tekrar" */
  change: string | null;
  direction: "up" | "down" | null;
  /** Dambıl hafif ya da ağır kalınca uyarı */
  tip: string | null;
};

export type Plan = {
  day: DayId;
  /** Bu gün neden seçildi, arada ne oldu */
  reasons: string[];
  ease: Ease;
  items: PlanItem[];
  cardio: (WorkoutCardio & { change: string | null; direction: "up" | "down" | null }) | null;
  minutes: number;
};

const DAY_MS = 86_400_000;

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  );
}

type Step = { v: string; kg: number | null; target: number; tip: string | null };

function variantOf(exercise: Exercise, v: string): Variant | undefined {
  return exercise.variants.find((variant) => variant.v === v);
}

export function raise(
  exercise: Exercise,
  item: Pick<WorkoutItem, "v" | "kg" | "target">,
  steps: number,
): Step {
  const variant = variantOf(exercise, item.v)!;
  const target = item.target + steps * exercise.step;
  if (target <= variant.hi) return { v: item.v, kg: item.kg, target, tip: null };

  const harder = exercise.variants[exercise.variants.indexOf(variant) + 1];
  if (harder) return { v: harder.v, kg: item.kg, target: harder.lo, tip: null };
  // En zor çeşitte de dolduysa tekrar bir süre daha artıyor
  const cap = variant.hi + (exercise.unit === "sec" ? 2 : 6) * exercise.step;
  return { v: item.v, kg: item.kg, target: Math.min(target, cap), tip: null };
}

export function lower(
  exercise: Exercise,
  item: Pick<WorkoutItem, "v" | "kg" | "target">,
  steps: number,
): Step {
  const variant = variantOf(exercise, item.v)!;
  const target = item.target - steps * exercise.step;
  if (target >= variant.lo) return { v: item.v, kg: item.kg, target, tip: null };

  const easier = exercise.variants[exercise.variants.indexOf(variant) - 1];
  if (easier) {
    const middle =
      easier.lo + Math.floor((easier.hi - easier.lo) / 2 / exercise.step) * exercise.step;
    return { v: easier.v, kg: item.kg, target: middle, tip: null };
  }
  // Daha kolayı yok: hedef alt sınırın altına iniyor, ama hiç artmıyor
  const floor = Math.min(item.target, exercise.unit === "sec" ? 10 : 5);
  return {
    v: item.v,
    kg: item.kg,
    target: Math.max(floor, target),
    tip:
      variant.gear === "dumbbell" && target <= floor
        ? "Hâlâ zorluyorsa bu harekette plaka eksilt"
        : null,
  };
}

/** İlk antrenman ya da takılı ağırlık artınca: nereden başlanacak */
function starting(exercise: Exercise, kg: number): Step {
  const dumbbell = exercise.variants.find((variant) => variant.gear === "dumbbell");
  if (dumbbell) {
    const target = dumbbell.start ?? dumbbell.lo;
    // Küçük kaslara ağır kaçan harekette (yana açış gibi) daha az tekrar
    if (kg > (exercise.startKg ?? kg) * 1.6) {
      return {
        v: dumbbell.v,
        kg,
        target: exercise.unit === "sec" ? target - 10 : Math.max(6, target - 4),
        tip: "Bu harekete biraz ağır, az tekrarla başla",
      };
    }
    return { v: dumbbell.v, kg, target, tip: null };
  }
  const first = variantOf(exercise, exercise.first ?? "") ?? exercise.variants[0];
  return { v: first.v, kg: null, target: first.start ?? first.lo, tip: null };
}

export function levelOf(workout: Workout, id: string): "easy" | "good" | "hard" | null {
  if (!workout.feedback) return null;
  return workout.feedback.marked.includes(id) ? workout.feedback.overall : "good";
}

const unitWord = (exercise: Exercise) => (exercise.unit === "sec" ? "sn" : "tekrar");
export const formatKg = (kg: number) => `${kg.toLocaleString("tr-TR")} kg`;

export function describeChange(
  exercise: Exercise,
  before: Pick<WorkoutItem, "v" | "kg" | "target">,
  after: Pick<WorkoutItem, "v" | "kg" | "target">,
): string | null {
  if (before.kg !== after.kg && before.kg !== null && after.kg !== null) {
    return `${formatKg(before.kg)} → ${formatKg(after.kg)}`;
  }
  if (before.v !== after.v) return variantOf(exercise, after.v)?.name ?? null;
  if (before.target !== after.target) {
    return `${before.target} → ${after.target} ${unitWord(exercise)}`;
  }
  return null;
}

function directionOf(
  exercise: Exercise,
  before: Pick<WorkoutItem, "v" | "kg" | "target">,
  after: Pick<WorkoutItem, "v" | "kg" | "target">,
): "up" | "down" | null {
  const rank = (x: Pick<WorkoutItem, "v" | "kg" | "target">) => [
    x.kg ?? 0,
    exercise.variants.findIndex((variant) => variant.v === x.v),
    x.target,
  ];
  const [a, b] = [rank(before), rank(after)];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return b[i] > a[i] ? "up" : "down";
  }
  return null;
}

export type Activity = {
  /** Yapılan kickboks dersi ve antrenmanların günleri, "YYYY-MM-DD" */
  days: string[];
};

export type PlanInput = {
  /** En yeni başta */
  history: { day: string; workout: Workout }[];
  activity: Activity;
  today: string;
  /** Dambıllarda takılı ağırlık, her gün için ayrı */
  kg: Record<DayId, number>;
  cardio: CardioId | null;
  /** Kullanıcı günü elle seçtiyse */
  forceDay?: DayId;
};

/**
 * İpin basamakları: önce tur uzuyor, sonra tur ekleniyor, en son dinlenme
 * kısalıyor. Her "az geldi" bir basamak yukarı, her "zorladı" bir basamak aşağı.
 */
const CARDIO_LADDER = [
  ...[20, 25, 30, 35, 40, 45].map((work) => ({ work, rest: 45, rounds: 4 })),
  ...[5, 6].map((rounds) => ({ work: 45, rest: 45, rounds })),
  ...[40, 35, 30].map((rest) => ({ work: 45, rest, rounds: 6 })),
];
const CARDIO_START = 2;

export function planNext(input: PlanInput): Plan {
  const { history, activity, today, forceDay } = input;
  const reasons: string[] = [];
  const last = history[0];

  /* Hangi gün */
  let day: DayId = last ? (last.workout.day === "A" ? "B" : "A") : "A";
  const sinceBoxing = Math.min(
    ...activity.days.map((d) => daysBetween(d, today)).filter((n) => n >= 0),
    Infinity,
  );
  const twiceA = history[0]?.workout.day === "A" && history[1]?.workout.day === "A";
  if (day === "B" && sinceBoxing <= 1 && !twiceA) {
    day = "A";
    reasons.push(
      `${sinceBoxing === 0 ? "Bugün" : "Dün"} kickboks yaptın; omuzların dinlensin diye sırt günü.`,
    );
  }
  if (forceDay) day = forceDay;
  const kg = input.kg[day];

  /* Ara ne kadar uzamış */
  const gap = last ? daysBetween(last.day, today) : 0;
  let ease: Ease = gap > 28 ? 3 : gap > 14 ? 2 : gap > 7 ? 1 : 0;
  if (ease > 1 && sinceBoxing <= 7) {
    ease = (ease - 1) as Ease;
    reasons.push(`Evde ${gap} gün ara verdin ama kickboksa gittin; az hafifletildi.`);
  } else if (ease === 3) {
    reasons.push(`${gap} gün ara verdin; ilk günkü gibi hafif başlıyoruz.`);
  } else if (ease === 2) {
    reasons.push(`${gap} gün ara verdin; bir set eksik ve biraz daha hafif.`);
  } else if (ease === 1) {
    reasons.push(`${gap} gün ara verdin; kaldığın yerden, artış yok.`);
  }

  /*
   * Set sayısı bu günün kaçıncı antrenmanı olduğuna bağlı: ilk ikisi 2 set,
   * üçüncüde sadece ilk ikili 3 set, sonra hepsi. "Zorladı" bir basamak geri
   * alıyor, uzun ara baştan başlatıyor. Karın hareketlerinin seti hiç değişmiyor.
   */
  let settled = 0;
  if (ease !== 3) {
    for (let i = history.length - 1; i >= 0; i--) {
      const older = history[i + 1];
      if (older && daysBetween(older.day, history[i].day) > 28) settled = 0;
      if (history[i].workout.day !== day) continue;
      settled =
        history[i].workout.feedback?.overall === "hard"
          ? Math.max(0, settled - 1)
          : Math.min(3, settled + 1);
    }
  }
  const full = settled < 2 ? 0 : settled < 3 ? 1 : 3;
  if (!last) reasons.push("İlk antrenmanlarda hareketler 2 set; sana uyan tekrarı birlikte bulacağız.");

  let raised = 0;

  const items = dayExercises(day).map((id: ExerciseId): PlanItem => {
    const exercise = getExercise(id);
    const start = starting(exercise, kg);
    const records = history
      .map(({ workout }) => ({
        workout,
        item: workout.items.find((item) => item.id === id),
      }))
      .filter(
        (record): record is { workout: Workout; item: WorkoutItem } =>
          record.item !== undefined &&
          record.item.done > 0 &&
          (record.item.kg !== null) === (start.kg !== null) &&
          variantOf(exercise, record.item.v) !== undefined,
      );
    const previous = records[0]?.item;

    let next = start;
    if (previous) {
      const base = { v: previous.v, kg: previous.kg, target: previous.target };
      const level = levelOf(records[0].workout, id);
      next = { ...base, tip: null };

      if (start.kg !== null && previous.kg !== null && start.kg !== previous.kg) {
        // Plakalar değişti: ağırlaştıysa baştaki tekrar, hafiflediyse aynı tekrar
        next =
          start.kg > previous.kg
            ? { ...start, target: Math.min(start.target, previous.target) }
            : { ...base, kg: start.kg, tip: null };
      } else if (level === "hard") {
        next = lower(exercise, base, 2);
        // Kolay çeşit daha önce hiç yapılmadıysa onun da başından
        if (next.v !== previous.v && !records.some((record) => record.item.v === next.v)) {
          next = { ...next, target: variantOf(exercise, next.v)!.lo };
        }
      } else if (records[0].workout.feedback?.overall === "hard") {
        // Antrenman zorladı ama bu hareket işaretlenmedi: çeşit aynı, bir adım az
        const floor = Math.min(previous.target, exercise.unit === "sec" ? 10 : 5);
        next = { ...base, target: Math.max(floor, previous.target - exercise.step), tip: null };
      } else if (ease === 0 && level === "easy") {
        next = raise(exercise, base, 2);
        if (!exercise.core) raised += 1;
      } else if (ease === 0 && !exercise.core && previous.done >= previous.sets) {
        const second = records[1];
        const steady =
          second &&
          second.item.v === previous.v &&
          second.item.kg === previous.kg &&
          second.item.target === previous.target &&
          second.item.done >= second.item.sets &&
          levelOf(second.workout, id) !== "hard";
        if (steady && raised < 3) {
          next = raise(exercise, base, 1);
          raised += 1;
        }
      }

      if (ease === 2) {
        const variant = variantOf(exercise, next.v)!;
        next = { ...next, target: Math.min(next.target, Math.max(variant.lo, next.target - 2 * exercise.step)) };
      }
      if (ease === 3) {
        const variant = variantOf(exercise, next.v)!;
        // Ağırlık aynı kalıyor, yükü tekrar azaltarak hafifletiyoruz
        const light = next.kg === null ? variant.lo : Math.max(6, variant.lo - 2 * exercise.step);
        next = { ...next, target: Math.min(next.target, light) };
      }
    }

    // Karın bölümünün turu baştan belli; aradan dönünce o da azalıyor
    const pair = DAYS[day].pairs.findIndex((ids) => ids.includes(id));
    const most = exercise.sets ?? DAYS[day].coreSets;
    const sets = ease >= 2 || pair >= full ? Math.max(2, most - 1) : most;
    return {
      id,
      v: next.v,
      kg: next.kg,
      target: next.target,
      sets,
      done: 0,
      exercise,
      variant: variantOf(exercise, next.v)!,
      change: previous ? describeChange(exercise, previous, next) : null,
      direction: previous ? directionOf(exercise, previous, next) : null,
      tip: next.tip,
    };
  });

  /* Kondisyon */
  let cardio: Plan["cardio"] = null;
  if (input.cardio) {
    const records = history.filter(
      ({ workout }) => workout.cardio?.id === input.cardio && workout.cardio.done > 0,
    );
    const previous = records[0]?.workout.cardio;
    let rung = CARDIO_START;
    if (previous) {
      const at = CARDIO_LADDER.findIndex(
        (step) =>
          step.work === previous.work && step.rest === previous.rest && step.rounds === previous.rounds,
      );
      if (at >= 0) rung = at;
      const level = levelOf(records[0].workout, "cardio");
      if (level === "hard") rung -= 1;
      else if (ease === 0 && level === "easy") rung += 1;
      if (ease === 2) rung -= 1;
      if (ease === 3) rung = Math.min(rung, CARDIO_START);
      rung = Math.min(CARDIO_LADDER.length - 1, Math.max(0, rung));
    }
    const step = CARDIO_LADDER[rung];
    let change: string | null = null;
    if (previous && previous.work !== step.work) change = `${previous.work} → ${step.work} sn`;
    else if (previous && previous.rounds !== step.rounds) change = `${previous.rounds} → ${step.rounds} tur`;
    else if (previous && previous.rest !== step.rest) change = `dinlenme ${previous.rest} → ${step.rest} sn`;
    const load = (x: typeof step) => (x.work * 100 + x.rounds) * 100 - x.rest;
    cardio = {
      id: input.cardio,
      ...step,
      done: 0,
      change,
      direction: !previous || !change ? null : load(step) > load(previous) ? "up" : "down",
    };
  }

  const minutes = estimateMinutes(buildSteps({ day, items, cardio }));
  return { day, reasons, ease, items, cardio, minutes };
}
