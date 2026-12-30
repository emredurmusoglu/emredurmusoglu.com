"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Finish, type SaveStatus } from "@/components/evde/Finish";
import { Home } from "@/components/evde/Home";
import { Session, type SessionResult } from "@/components/evde/Session";
import { saveWorkout } from "@/lib/actions/evde";
import type { Command } from "@/lib/evde/commands";
import type { HomeRecord } from "@/lib/evde/dal";
import { planNext, type Plan } from "@/lib/evde/plan";
import type { DayId } from "@/lib/evde/program";
import { onSpeaking, unlockAudio } from "@/lib/evde/speech";
import { buildSteps } from "@/lib/evde/steps";
import {
  getPending,
  setPending,
  setUnfinished,
  useSettings,
  useUnfinished,
  type Unfinished,
} from "@/lib/evde/store";
import { VoiceListener, type VoiceState } from "@/lib/evde/voice";
import type { Feedback, Workout } from "@/lib/evde/workout";

type Active = {
  key: string;
  startedAt: string;
  plan: Plan;
  weights: number[];
  resume: Unfinished | null;
};

type Screen =
  | { name: "home" }
  | { name: "session"; active: Active }
  | { name: "finish"; active: Active; workout: Workout };

const NO_WEIGHTS: number[] = [];

/** Bağlantı yoksa kayıt telefonda bekliyor, uygulama açılınca tekrar deneniyor */
async function push(key: string, workout: Workout): Promise<boolean> {
  setPending({ key, workout });
  try {
    const result = await saveWorkout(key, workout);
    // Kabul edilmeyen kaydı tekrar tekrar göndermenin anlamı yok
    const latest = getPending();
    if (latest?.key === key && latest.workout === workout) setPending(null);
    return result.ok;
  } catch {
    return false;
  }
}

export function EvdeApp({
  history,
  boxingDays,
  today,
}: {
  history: HomeRecord[];
  boxingDays: string[];
  /** Sunucudan: telefonun saat dilimi günü kaydırmasın */
  today: string;
}) {
  const router = useRouter();
  const settings = useSettings();
  const unfinished = useUnfinished();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [forceDay, setForceDay] = useState<DayId | undefined>();
  const [status, setStatus] = useState<SaveStatus>("saving");
  const [voiceState, setVoiceState] = useState<VoiceState>("off");

  const weights = settings.weights ?? history[0]?.workout.weights ?? NO_WEIGHTS;
  const planInput = useMemo(
    () => ({
      history,
      activity: { days: boxingDays },
      today,
      weights,
      cardio: settings.cardio,
    }),
    [history, boxingDays, today, weights, settings.cardio],
  );
  const suggested = useMemo(() => planNext(planInput), [planInput]);
  const plan = useMemo(
    () => (forceDay && forceDay !== suggested.day ? planNext({ ...planInput, forceDay }) : suggested),
    [planInput, forceDay, suggested],
  );

  /* ------------------------------------------------------------ mikrofon */
  const handler = useRef<((command: Command) => void) | null>(null);
  const listener = useRef<VoiceListener | null>(null);
  const registerCommands = useCallback((next: ((command: Command) => void) | null) => {
    handler.current = next;
  }, []);

  const startVoice = () => {
    listener.current ??= new VoiceListener(setVoiceState, (command) => handler.current?.(command));
    void listener.current.start();
  };

  const live = screen.name !== "home";
  useEffect(() => {
    if (!live) return;
    if (settings.voice) startVoice();
    else listener.current?.stop();
  }, [live, settings.voice]);

  useEffect(() => {
    if (!live) return;
    onSpeaking((talking) => listener.current?.setMuted(talking));

    /* Ekran antrenman boyunca kararmasın */
    let lock: WakeLockSentinel | null = null;
    const keepAwake = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {}
    };
    void keepAwake();
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void keepAwake();
      void listener.current?.wake();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
      onSpeaking(null);
      listener.current?.stop();
    };
  }, [live]);

  /* ------------------------------------------------------------ kayıt */
  useEffect(() => {
    // Geçen sefer gönderilemeyen kayıt
    const pending = getPending();
    if (pending) void push(pending.key, pending.workout).then((ok) => ok && router.refresh());
  }, [router]);

  useEffect(() => {
    // Ana ekran uygulaması günlerce açık kalabiliyor; dönünce gün tazelensin
    if (live) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [live, router]);

  const save = async (key: string, workout: Workout) => {
    setStatus("saving");
    setStatus((await push(key, workout)) ? "saved" : "failed");
  };

  const start = (resume: boolean) => {
    unlockAudio();
    // iOS mikrofonu ve sesi en güvenilir dokunuşun içinden açıyor
    if (settings.voice) startVoice();
    window.scrollTo(0, 0);
    const active: Active =
      resume && unfinished
        ? {
            key: unfinished.key,
            startedAt: unfinished.startedAt,
            plan: unfinished.plan,
            weights: unfinished.weights,
            resume: unfinished,
          }
        : {
            key: crypto.randomUUID(),
            startedAt: new Date().toISOString(),
            plan,
            weights,
            resume: null,
          };
    setScreen({ name: "session", active });
  };

  const goHome = () => {
    setUnfinished(null);
    setForceDay(undefined);
    setScreen({ name: "home" });
    window.scrollTo(0, 0);
    router.refresh();
  };

  const finish = (active: Active, result: SessionResult) => {
    const steps = buildSteps(result.plan);
    const count = (id: string) =>
      result.done.filter((index) => {
        const step = steps[index];
        return step?.kind === "work" && step.phase !== "warm" && step.phase !== "cool" && step.id === id;
      }).length;
    const { cardio } = result.plan;
    const workout: Workout = {
      day: result.plan.day,
      startedAt: active.startedAt,
      seconds: Math.min(result.seconds, 4 * 3600),
      weights: active.weights,
      items: result.plan.items.map((item) => ({
        id: item.id,
        v: item.v,
        kg: item.kg,
        target: item.target,
        sets: item.sets,
        done: Math.min(item.sets, count(item.id)),
      })),
      cardio: cardio
        ? { id: cardio.id, work: cardio.work, rest: cardio.rest, rounds: cardio.rounds, done: count("cardio") }
        : null,
      feedback: null,
    };
    // Hiç hareket yapılmadan sona gelindiyse kaydedilecek bir şey yok
    if (!workout.items.some((item) => item.done > 0)) {
      goHome();
      return;
    }
    setUnfinished(null);
    setScreen({ name: "finish", active, workout });
    void save(active.key, workout);
  };

  if (screen.name === "session") {
    const { active } = screen;
    return (
      <Session
        key={active.key}
        sessionKey={active.key}
        startedAt={active.startedAt}
        plan={active.plan}
        weights={active.weights}
        resume={active.resume}
        voiceState={voiceState}
        registerCommands={registerCommands}
        onFinish={(result) => finish(active, result)}
        onQuit={goHome}
      />
    );
  }

  if (screen.name === "finish") {
    const { active, workout } = screen;
    return (
      <Finish
        workout={workout}
        planInput={{ ...planInput, history: history.filter((record) => record.key !== active.key) }}
        status={status}
        voiceState={voiceState}
        registerCommands={registerCommands}
        onFeedback={(feedback: Feedback) => {
          const answered = { ...workout, feedback };
          setScreen({ name: "finish", active, workout: answered });
          void save(active.key, answered);
        }}
        onRetry={() => void save(active.key, workout)}
        onClose={goHome}
      />
    );
  }

  return (
    <Home
      plan={plan}
      suggested={suggested.day}
      weights={weights}
      history={history}
      today={today}
      onDay={setForceDay}
      onStart={start}
    />
  );
}
