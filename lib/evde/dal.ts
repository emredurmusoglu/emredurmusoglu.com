import "server-only";

import { and, desc, eq, gte, isNotNull, ne } from "drizzle-orm";

import { dayKey } from "@/lib/date";
import { db } from "@/lib/db";
import { kickboxLessons } from "@/lib/db/schema";
import type { Workout } from "@/lib/evde/workout";

export type HomeRecord = {
  key: string;
  /** Yapıldığı gün, "YYYY-MM-DD" */
  day: string;
  workout: Workout;
};

/** Evde antrenmanlar, en yeni başta */
export async function listHomeWorkouts(): Promise<HomeRecord[]> {
  const rows = await db
    .select({
      key: kickboxLessons.workoutKey,
      startsAt: kickboxLessons.startsAt,
      workout: kickboxLessons.workout,
    })
    .from(kickboxLessons)
    .where(and(eq(kickboxLessons.kind, "home"), isNotNull(kickboxLessons.doneAt)))
    .orderBy(desc(kickboxLessons.startsAt))
    .limit(60);

  return rows.flatMap(({ key, startsAt, workout }) =>
    key && workout ? [{ key, day: dayKey(startsAt), workout }] : [],
  );
}

/** Son iki ayda yapılan kickboks dersi ve antrenmanların günleri */
export async function listBoxingDays(now: Date): Promise<string[]> {
  const rows = await db
    .select({ startsAt: kickboxLessons.startsAt })
    .from(kickboxLessons)
    .where(
      and(
        ne(kickboxLessons.kind, "home"),
        isNotNull(kickboxLessons.doneAt),
        gte(kickboxLessons.startsAt, new Date(now.getTime() - 60 * 86_400_000)),
      ),
    );
  return [...new Set(rows.map((row) => dayKey(row.startsAt)))];
}
