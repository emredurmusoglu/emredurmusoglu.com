"use client";

import { useSyncExternalStore } from "react";

import type { Plan } from "./plan";
import { getExercise, KG_OPTIONS, type CardioId } from "./program";
import type { Workout } from "./workout";

/**
 * Telefonda duran şeyler: ayarlar, yarım kalan antrenman ve sunucuya henüz
 * gitmemiş kayıt. Yapılan antrenmanların kendisi veritabanında.
 */

export type Settings = {
  /** null: hiç seçilmedi, son antrenmandaki dambıllar kullanılıyor */
  weights: number[] | null;
  cardio: CardioId | null;
  /** Sesli komut (mikrofon) */
  voice: boolean;
  /** Sesli anlatım ve geri sayım */
  sound: boolean;
};

export type Unfinished = {
  key: string;
  plan: Plan;
  weights: number[];
  startedAt: string;
  seconds: number;
  index: number;
  skipped: string[];
  done: number[];
  savedAt: number;
};

export type Pending = { key: string; workout: Workout };

const DEFAULTS: Settings = { weights: null, cardio: "rope", voice: true, sound: true };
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
  const saved = value as Partial<Settings>;
  return {
    weights: Array.isArray(saved.weights)
      ? KG_OPTIONS.filter((option) => saved.weights!.includes(option))
      : null,
    cardio: saved.cardio === "shadow" || saved.cardio === null ? saved.cardio : "rope",
    voice: saved.voice !== false,
    sound: saved.sound !== false,
  };
};

/** Üç saatten eski yarım antrenmana dönmenin anlamı yok */
const parseUnfinished = (value: unknown): Unfinished | null => {
  const saved = value as Unfinished | null;
  if (!saved?.key || !saved.plan || Date.now() - saved.savedAt > 3 * 3_600_000) return null;
  // Program değiştiyse eski hareketlerle devam edilemez
  const current = saved.plan.items.every((item) =>
    getExercise(item.id).variants.some(({ v }) => v === item.v),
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
