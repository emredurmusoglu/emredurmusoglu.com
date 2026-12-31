import {
  CARDIO,
  dayExercises,
  EXERCISES,
  getExercise,
  KG_OPTIONS,
  RETIRED_EXERCISES,
  RETIRED_VARIANTS,
  type CardioId,
  type DayId,
  type ExerciseId,
} from "./program";

/** Yapılan bir antrenmanın kaydı; kickbox_lessons.workout sütununda duruyor. */

export type WorkoutItem = {
  id: ExerciseId;
  /** Çeşit: db, bag, full… */
  v: string;
  /** Vücut ağırlığında ve dambıl kilosu seçilmediyse null */
  kg: number | null;
  target: number;
  sets: number;
  done: number;
};

export type WorkoutCardio = {
  id: CardioId;
  work: number;
  rest: number;
  rounds: number;
  done: number;
};

export type Overall = "easy" | "good" | "hard";

export type Feedback = {
  overall: Overall;
  /** Kolay gelen ya da zorlayan hareketler; kondisyon için "cardio" */
  marked: string[];
};

export type Workout = {
  day: DayId;
  startedAt: string;
  seconds: number;
  /** O günkü dambıllar, kg. Boşsa dambılsız çalışılmış. */
  weights: number[];
  items: WorkoutItem[];
  cardio: WorkoutCardio | null;
  feedback: Feedback | null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function whole(value: unknown, min: number, max: number): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null;
}

/**
 * Sayfa şifresiz olduğu için tarayıcıdan gelen kayda güvenilmiyor: tanınmayan
 * hareket, çeşit ya da akla sığmayan sayı varsa kayıt hiç kabul edilmiyor.
 */
export function parseWorkout(input: unknown, now: Date): Workout | null {
  if (!isObject(input)) return null;
  const { day, startedAt, weights, items, cardio, feedback } = input;
  if (day !== "A" && day !== "B") return null;

  const seconds = whole(input.seconds, 0, 4 * 3600);
  if (seconds === null || typeof startedAt !== "string") return null;
  const start = new Date(startedAt).getTime();
  // Kayıt çekmeyen bir yerde bitmişse birkaç gün sonra da gelebilir
  if (Number.isNaN(start) || start > now.getTime() + 5 * 60_000) return null;
  if (now.getTime() - start > 14 * 86_400_000) return null;

  if (!Array.isArray(weights) || !Array.isArray(items)) return null;
  const allowed = dayExercises(day);
  const parsed: WorkoutItem[] = [];
  for (const item of items) {
    if (!isObject(item)) return null;
    if (RETIRED_EXERCISES.some((retired) => retired === item.id)) continue;
    const id = allowed.find((candidate) => candidate === item.id);
    if (!id || parsed.some((other) => other.id === id)) return null;
    const variant = getExercise(id).variants.find((candidate) => candidate.v === item.v);
    const v = variant?.v ?? RETIRED_VARIANTS.find((retired) => retired === item.v);
    const target = whole(item.target, 1, 180);
    const sets = whole(item.sets, 1, 5);
    const done = whole(item.done, 0, 5);
    if (!v || target === null || sets === null || done === null) return null;
    const kg = KG_OPTIONS.find((option) => option === item.kg) ?? null;
    // Dambılın kilosu henüz seçilmemiş olabilir; kilosu olan ise mutlaka dambıldır
    if (kg !== null && variant?.gear !== "dumbbell") return null;
    parsed.push({ id, v, kg, target, sets, done: Math.min(done, sets) });
  }

  let parsedCardio: WorkoutCardio | null = null;
  if (isObject(cardio)) {
    if (cardio.id !== "rope" && cardio.id !== "shadow") return null;
    const work = whole(cardio.work, 10, 120);
    const rest = whole(cardio.rest, 10, 120);
    const rounds = whole(cardio.rounds, 1, 12);
    const done = whole(cardio.done, 0, 12);
    if (work === null || rest === null || rounds === null || done === null) return null;
    parsedCardio = { id: cardio.id, work, rest, rounds, done: Math.min(done, rounds) };
  }

  let parsedFeedback: Feedback | null = null;
  if (isObject(feedback)) {
    const { overall, marked } = feedback;
    if (overall !== "easy" && overall !== "good" && overall !== "hard") return null;
    const known = [...parsed.map((item) => item.id as string), "cardio"];
    parsedFeedback = {
      overall,
      marked:
        overall === "good" || !Array.isArray(marked)
          ? []
          : known.filter((id) => marked.includes(id)),
    };
  }

  return {
    day,
    startedAt: new Date(start).toISOString(),
    seconds,
    weights: KG_OPTIONS.filter((option) => weights.includes(option)),
    items: parsed,
    cardio: parsedCardio,
    feedback: parsedFeedback,
  };
}

export const WORKOUT_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function exerciseName(item: Pick<WorkoutItem, "id" | "v">): string {
  const exercise = EXERCISES[item.id];
  const variant = getExercise(exercise.id as ExerciseId).variants.find(({ v }) => v === item.v);
  return variant?.name ?? exercise.id;
}

export function cardioName(id: CardioId): string {
  return CARDIO[id].name;
}
