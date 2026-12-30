"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt } from "drizzle-orm";

import { db } from "@/lib/db";
import { kickboxLessons } from "@/lib/db/schema";
import { DAYS } from "@/lib/evde/program";
import { parseWorkout, WORKOUT_KEY } from "@/lib/evde/workout";

/*
 * Kickboks sayfası gibi bilerek şifresiz. Kayıtlar kickboks tablosuna "home"
 * türüyle giriyor, takvimde ve haftalık grafikte bu sayede görünüyor. Bir günü
 * geçen kayıt artık değişmiyor ve silinmiyor.
 */

const EDITABLE_MS = 86_400_000;

export type SaveResult = { ok: true } | { ok: false; error: string };

/**
 * Antrenman biter bitmez bir kez, "nasıl geçti" cevaplanınca bir kez daha
 * çağrılıyor. Anahtar aynı olduğu için ikincisi yeni satır açmıyor.
 */
export async function saveWorkout(key: string, input: unknown): Promise<SaveResult> {
  const now = new Date();
  const workout = parseWorkout(input, now);
  if (typeof key !== "string" || !WORKOUT_KEY.test(key) || !workout) {
    return { ok: false, error: "Kayıt okunamadı." };
  }

  const startsAt = new Date(workout.startedAt);
  const minutes = Math.max(1, Math.round(workout.seconds / 60));
  const note = `${DAYS[workout.day].title} · ${minutes} dk`;

  await db
    .insert(kickboxLessons)
    .values({
      kind: "home",
      startsAt,
      doneAt: now,
      note,
      workoutKey: key,
      workout,
    })
    .onConflictDoUpdate({
      target: kickboxLessons.workoutKey,
      set: { workout, note },
      setWhere: gt(kickboxLessons.createdAt, new Date(now.getTime() - EDITABLE_MS)),
    });

  revalidatePath("/evde");
  revalidatePath("/kickboks");
  return { ok: true };
}

export async function deleteWorkout(key: string): Promise<void> {
  if (typeof key !== "string" || !WORKOUT_KEY.test(key)) return;
  await db
    .delete(kickboxLessons)
    .where(
      and(
        eq(kickboxLessons.workoutKey, key),
        eq(kickboxLessons.kind, "home"),
        gt(kickboxLessons.createdAt, new Date(Date.now() - EDITABLE_MS)),
      ),
    );

  revalidatePath("/evde");
  revalidatePath("/kickboks");
}
