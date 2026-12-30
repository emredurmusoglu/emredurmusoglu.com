import {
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
 * - Kolay geldi: iki adım yukarı (12 → 14 tekrar, sınır dolunca ağırlık/çeşit)
 * - Zorladı: iki adım aşağı
 * - İyiydi: aynı hedef iki kez rahat yapılınca bir adım yukarı. Bir antrenmanda
 *   en fazla üç hareket artıyor; kondisyon başka artış varsa bekliyor.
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

/** Vücut ağırlığıyla yapılan çeşitler, kolaydan zora */
function ladder(exercise: Exercise): Variant[] {
  return exercise.variants.filter((variant) => variant.gear !== "dumbbell");
}

export function raise(
  exercise: Exercise,
  item: Pick<WorkoutItem, "v" | "kg" | "target">,
  steps: number,
  weights: number[],
): Step {
  const variant = variantOf(exercise, item.v)!;
  const target = item.target + steps * exercise.step;
  if (target <= variant.hi) return { v: item.v, kg: item.kg, target, tip: null };

  if (variant.gear === "dumbbell" && item.kg !== null) {
    const kg = item.kg;
    // Büyük bir sıçrama yapmaktansa tekrarı biraz daha artırıyoruz
    const heavier = weights.find((w) => w > kg && w <= Math.max(kg * 1.5, kg + 2));
    if (heavier) return { v: item.v, kg: heavier, target: variant.lo, tip: null };
    return {
      v: item.v,
      kg,
      target: Math.min(target, variant.hi + 3 * exercise.step),
      tip: "Bu dambıl hafif kalmaya başladı",
    };
  }
  const steps_ = ladder(exercise);
  const harder = steps_[steps_.indexOf(variant) + 1];
  if (variant.gear === "body" && harder) {
    return { v: harder.v, kg: null, target: harder.lo, tip: null };
  }
  return { v: item.v, kg: null, target: Math.min(target, variant.hi + 3 * exercise.step), tip: null };
}

export function lower(
  exercise: Exercise,
  item: Pick<WorkoutItem, "v" | "kg" | "target">,
  steps: number,
  weights: number[],
): Step {
  const variant = variantOf(exercise, item.v)!;
  const target = item.target - steps * exercise.step;
  if (target >= variant.lo) return { v: item.v, kg: item.kg, target, tip: null };

  const middle = (of: Variant) =>
    of.lo + Math.floor((of.hi - of.lo) / 2 / exercise.step) * exercise.step;

  if (variant.gear === "dumbbell" && item.kg !== null) {
    const kg = item.kg;
    const lighter = weights.filter((w) => w < kg).at(-1);
    if (lighter) return { v: item.v, kg: lighter, target: variant.lo, tip: null };
  } else {
    const steps_ = ladder(exercise);
    const easier = steps_[steps_.indexOf(variant) - 1];
    if (easier) return { v: easier.v, kg: null, target: middle(easier), tip: null };
  }
  // Daha hafifi yok: hedef alt sınırın biraz altına iniyor
  const floor = exercise.unit === "sec" ? 10 : Math.max(4, variant.lo - 4);
  return { v: item.v, kg: item.kg, target: Math.max(floor, target), tip: null };
}

/** İlk antrenman ya da dambıllar değişince: nereden başlanacak */
function starting(exercise: Exercise, weights: number[]): Step {
  const dumbbell = exercise.variants.find((variant) => variant.gear === "dumbbell");
  if (dumbbell) {
    const target = dumbbell.start ?? dumbbell.lo;
    // Kilolar seçilmemişse hareket yine dambıllı, ağırlığı o an kendisi seçiyor
    if (!weights.length) return { v: dumbbell.v, kg: null, target, tip: null };
    const wanted = exercise.startKg ?? weights[0];
    const kg = weights.filter((w) => w <= wanted).at(-1) ?? weights[0];
    // Eldeki en hafif dambıl bile bu harekete ağırsa daha az tekrarla başla
    if (kg > wanted * 1.6) {
      const fewer = exercise.unit === "sec" ? 15 : Math.max(5, target - 5);
      return { v: dumbbell.v, kg, target: fewer, tip: "Bu harekete ağır gelebilir, zorlanırsan bırak" };
    }
    return { v: dumbbell.v, kg, target, tip: null };
  }
  const options = ladder(exercise);
  const first = options.find((variant) => variant.v === exercise.first) ?? options[0];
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
  if (before.v !== after.v) return variantOf(exercise, after.v)?.name ?? null;
  if (before.kg !== after.kg && before.kg !== null && after.kg !== null) {
    return `${formatKg(before.kg)} → ${formatKg(after.kg)}`;
  }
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
    exercise.variants.findIndex((variant) => variant.v === x.v),
    x.kg ?? 0,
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
  /** Eldeki dambıllar, küçükten büyüğe */
  weights: number[];
  cardio: CardioId | null;
  /** Kullanıcı günü elle seçtiyse */
  forceDay?: DayId;
};

export function planNext(input: PlanInput): Plan {
  const { history, activity, today, weights, forceDay } = input;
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

  /* Uzun aradan (ya da baştan) beri kaç antrenman: ilk üçü 2 set */
  let run = 0;
  if (ease !== 3) {
    for (let i = 0; i < history.length; i++) {
      run += 1;
      const older = history[i + 1];
      if (older && daysBetween(older.day, history[i].day) > 28) break;
    }
  }
  const settling = run < 3;
  if (!last) reasons.push("İlk üç antrenman 2 set; kaldırabildiğin ağırlığı birlikte bulacağız.");

  let raised = 0;

  const items = DAYS[day].pairs.flat().map((id: ExerciseId): PlanItem => {
    const exercise = getExercise(id);
    const usesDumbbell = (item: WorkoutItem) => item.kg !== null;
    const start = starting(exercise, weights);
    const records = history
      .map(({ workout }) => ({
        workout,
        item: workout.items.find((item) => item.id === id),
      }))
      .filter(
        (record): record is { workout: Workout; item: WorkoutItem } =>
          record.item !== undefined &&
          record.item.done > 0 &&
          usesDumbbell(record.item) === (start.kg !== null) &&
          variantOf(exercise, record.item.v) !== undefined,
      );
    const previous = records[0]?.item;

    let next = start;
    if (previous) {
      // Dambıllar değiştiyse eldekilerin en yakın hafifinden devam
      const kg =
        previous.kg === null || weights.includes(previous.kg)
          ? previous.kg
          : (weights.filter((w) => w <= previous.kg!).at(-1) ?? weights[0]);
      const base = { v: previous.v, kg, target: previous.target };
      const level = levelOf(records[0].workout, id);
      next = { ...base, tip: null };

      if (level === "hard") next = lower(exercise, base, 2, weights);
      else if (ease === 0 && level === "easy") {
        next = raise(exercise, base, 2, weights);
        raised += 1;
      } else if (ease === 0 && previous.done >= previous.sets) {
        const second = records[1];
        const steady =
          second &&
          second.item.v === previous.v &&
          second.item.kg === previous.kg &&
          second.item.target === previous.target &&
          second.item.done >= second.item.sets &&
          levelOf(second.workout, id) !== "hard";
        if (steady && raised < 3) {
          next = raise(exercise, base, 1, weights);
          raised += 1;
        }
      }

      if (ease === 2) {
        const variant = variantOf(exercise, next.v)!;
        next = { ...next, target: Math.min(next.target, Math.max(variant.lo, next.target - 2 * exercise.step)) };
      }
      if (ease === 3) {
        const variant = variantOf(exercise, next.v)!;
        const lighter = next.kg === null ? null : (weights.filter((w) => w < next.kg!).at(-1) ?? next.kg);
        next = { ...next, kg: lighter, target: Math.min(next.target, variant.lo) };
      }
    }

    const sets = settling || ease === 3 ? 2 : ease === 2 ? Math.max(2, exercise.sets - 1) : exercise.sets;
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
    let work = previous?.work ?? 30;
    let rest = previous?.rest ?? 45;
    if (previous) {
      const level = levelOf(records[0].workout, "cardio");
      const second = records[1]?.workout;
      const steady =
        previous.done >= previous.rounds &&
        second?.cardio?.work === previous.work &&
        second.cardio.rest === previous.rest &&
        second.cardio.done >= second.cardio.rounds &&
        levelOf(second, "cardio") !== "hard";
      if (level === "hard") work = Math.max(20, work - 5);
      else if (ease === 0 && (level === "easy" || (steady && raised === 0))) {
        // Önce tur uzuyor; bir dakikaya gelince dinlenme kısalıyor
        if (work < 60) work += 5;
        else rest = Math.max(30, rest - 5);
      }
      if (ease === 2) work = Math.max(20, work - 5);
      if (ease === 3) [work, rest] = [Math.min(30, work), 45];
    }
    const rounds = settling ? 4 : 6;
    cardio = {
      id: input.cardio,
      work,
      rest,
      rounds,
      done: 0,
      change:
        previous && previous.work !== work
          ? `${previous.work} → ${work} sn`
          : previous && previous.rest !== rest
            ? `dinlenme ${previous.rest} → ${rest} sn`
            : null,
      direction: !previous
        ? null
        : work !== previous.work
          ? work > previous.work
            ? "up"
            : "down"
          : rest !== previous.rest
            ? rest < previous.rest
              ? "up"
              : "down"
            : null,
    };
  }

  const minutes = estimateMinutes(buildSteps({ day, items, cardio }));
  return { day, reasons, ease, items, cardio, minutes };
}
