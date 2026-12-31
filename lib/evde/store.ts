"use client";

import { useSyncExternalStore } from "react";

import type { Plan } from "./plan";
import { dayExercises, DAYS, getExercise, MOUNTS, type CardioId, type DayId } from "./program";
import type { Workout } from "./workout";

/**
 * Telefonda duran şeyler: ayarlar, yarım kalan antrenman ve sunucuya henüz
 * gitmemiş kayıt. Yapılan antrenmanların kendisi veritabanında.
 */

export type Settings = {
  /** Dambıllarda takılı ağırlık, her biri için kg; her günün kendi ağırlığı var */
  kg: Record<DayId, number>;
  cardio: CardioId | null;
  /** Sesli anlatım ve geri sayım */
  sound: boolean;
};

export type Unfinished = {
  key: string;
  plan: Plan;
  kg: number;
  startedAt: string;
  seconds: number;
  index: number;
  skipped: string[];
  done: number[];
  savedAt: number;
};

export type Pending = { key: string; workout: Workout };

const DEFAULTS: Settings = { kg: { A: DAYS.A.kg, B: DAYS.B.kg }, cardio: "rope", sound: true };
const KEYS = { settings: "evde:ayarlar", unfinished: "evde:yarim", pending: "evde:bekleyen" };

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, parse: (value: unknown) => T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;
  let value: unknown = null;
  try {
    value = raw ? JSON.parse(raw) : null;
  } catch {}
  const parsed = parse(value);
  cache.set(key, { raw, value: parsed });
  return parsed;
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const parseSettings = (value: unknown): Settings => {
  if (typeof value !== "object" || value === null) return DEFAULTS;
  const saved = value as Partial<Omit<Settings, "kg">> & { kg?: unknown };
  // Eskiden iki güne tek ağırlık tutuluyordu: o seçim sırt gününde kalıyor
  const byDay = (typeof saved.kg === "object" && saved.kg !== null ? saved.kg : { A: saved.kg }) as Partial<
    Record<DayId, unknown>
  >;
  const kgOf = (day: DayId) => MOUNTS.find((mount) => mount.kg === byDay[day])?.kg ?? DAYS[day].kg;
  return {
    kg: { A: kgOf("A"), B: kgOf("B") },
    cardio: saved.cardio === "shadow" || saved.cardio === null ? saved.cardio : "rope",
    sound: saved.sound !== false,
  };
};

/** Üç saatten eski yarım antrenmana dönmenin anlamı yok */
const parseUnfinished = (value: unknown): Unfinished | null => {
  const saved = value as Unfinished | null;
  if (!saved?.key || !saved.plan || !saved.kg || Date.now() - saved.savedAt > 3 * 3_600_000) return null;
  // Program değiştiyse eski hareketlerle devam edilemez
  const current = dayExercises(saved.plan.day).every((id) =>
    saved.plan.items.some(
      (item) => item.id === id && getExercise(id).variants.some(({ v }) => v === item.v),
    ),
  );
  return current ? saved : null;
};

const parsePending = (value: unknown): Pending | null => {
  const saved = value as Pending | null;
  return saved?.key && saved.workout ? saved : null;
};

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => read(KEYS.settings, parseSettings), () => DEFAULTS);
}

export function updateSettings(patch: Partial<Settings>) {
  write(KEYS.settings, { ...read(KEYS.settings, parseSettings), ...patch });
}

export function useUnfinished(): Unfinished | null {
  return useSyncExternalStore(
    subscribe,
    () => read(KEYS.unfinished, parseUnfinished),
    () => null,
  );
}

export function setUnfinished(value: Unfinished | null) {
  write(KEYS.unfinished, value);
}

export function getPending(): Pending | null {
  return read(KEYS.pending, parsePending);
}

export function setPending(value: Pending | null) {
  write(KEYS.pending, value);
}
