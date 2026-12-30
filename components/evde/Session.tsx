"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState } from "react";

import { Figure } from "@/components/evde/Figure";
import {
  BackIcon,
  CloseIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  SoundIcon,
  SoundOffIcon,
} from "@/components/evde/icons";
import { MoveSheet } from "@/components/evde/MoveSheet";
import { formatKg, type Plan } from "@/lib/evde/plan";
import { beep, hush, speak } from "@/lib/evde/speech";
import {
  buildSteps,
  nextIndex,
  PHASE_TITLE,
  prepSeconds,
  previousIndex,
  SWITCH_SECONDS,
  upcomingWork,
  type SessionStep,
  type WorkStep,
} from "@/lib/evde/steps";
import { setUnfinished, updateSettings, useSettings, type Unfinished } from "@/lib/evde/store";

/**
 * Bir ekranın içindeki aşamalar: tekrarlı harekette tek aşama var (manual),
 * süreli harekette hazırlık → çalış → (taraf değiştir → ikinci taraf).
 */
type Stage = "manual" | "prep" | "work" | "switch" | "work2" | "rest";

type State = {
  index: number;
  stage: Stage;
  /** Süreli aşamanın toplamı, ms; tekrarlı harekette 0 */
  total: number;
  /** Bitiş anı; durakladıysa kalan süre `left`te */
  endsAt: number;
  left: number;
  paused: boolean;
  skipped: string[];
  done: number[];
};

type Action =
  | { type: "tick"; now: number }
  | { type: "next"; now: number }
  | { type: "go"; now: number }
  | { type: "back"; now: number }
  | { type: "skip"; now: number }
  | { type: "pause"; now: number }
  | { type: "extend"; now: number };

function timed(state: State, stage: Stage, seconds: number, now: number): State {
  const total = seconds * 1000;
  return { ...state, stage, total, left: total, endsAt: now + total };
}

function enter(steps: SessionStep[], state: State, index: number, now: number): State {
  const step = steps[index];
  const base = { ...state, index, paused: false };
  if (!step) return { ...base, stage: "manual", total: 0, left: 0 };
  if (step.kind === "rest") return timed(base, "rest", step.sec, now);
  if (step.unit === "rep") return { ...base, stage: "manual", total: 0, left: 0 };
  return timed(base, "prep", prepSeconds(step, steps[state.index]?.kind === "rest" && index > state.index), now);
}

function advance(steps: SessionStep[], state: State, completed: boolean, now: number): State {
  const done = completed ? [...new Set([...state.done, state.index])] : state.done;
  const next = { ...state, done };
  return enter(steps, next, nextIndex(steps, state.index, state.skipped), now);
}

function reducer(steps: SessionStep[], state: State, action: Action): State {
  const step = steps[state.index];
  if (!step) return state;
  const { now } = action;

  switch (action.type) {
    case "tick": {
      if (state.paused || state.stage === "manual") return state;
      const left = Math.max(0, state.endsAt - now);
      if (left > 0) return { ...state, left };
      if (step.kind === "rest") return advance(steps, state, false, now);
      if (state.stage === "prep") return timed(state, "work", step.target, now);
      if (state.stage === "work" && step.sides) return timed(state, "switch", SWITCH_SECONDS, now);
      if (state.stage === "switch") return timed(state, "work2", step.target, now);
      return advance(steps, state, true, now);
    }
    case "go":
      if (state.paused) return { ...state, paused: false, endsAt: now + state.left };
      if (step.kind === "work" && state.stage === "prep") return timed(state, "work", step.target, now);
      if (step.kind === "work" && state.stage === "switch") return timed(state, "work2", step.target, now);
      return advance(steps, state, step.kind === "work", now);
    case "next": {
      // Süreli hareketin yarısından fazlası yapıldıysa set yapılmış sayılıyor
      const half = state.left <= state.total / 2;
      const completed =
        step.kind === "work" &&
        (state.stage === "manual" ||
          (step.sides ? state.stage === "work2" : state.stage === "work") && half);
      return advance(steps, state, completed, now);
    }
    case "skip": {
      if (step.kind === "rest") return advance(steps, state, false, now);
      const skipped = [...new Set([...state.skipped, step.id])];
      return enter(steps, { ...state, skipped }, nextIndex(steps, state.index, skipped), now);
    }
    case "back":
      return enter(steps, state, previousIndex(steps, state.index, state.skipped), now);
    case "pause":
      if (state.paused || state.stage === "manual") return state;
      return { ...state, paused: true, left: Math.max(0, state.endsAt - now) };
    case "extend": {
      const left = (state.paused ? state.left : state.endsAt - now) + 15_000;
      return { ...state, total: Math.max(state.total, left), left, endsAt: now + left };
    }
  }
}

export type SessionResult = { done: number[]; seconds: number; plan: Plan };

const targetText = (step: WorkStep) =>
  `${step.target} ${step.unit === "sec" ? "saniye" : "tekrar"}`;

export function Session({
  sessionKey,
  startedAt,
  plan,
  kg,
  resume,
  onFinish,
  onQuit,
}: {
  sessionKey: string;
  startedAt: string;
  plan: Plan;
  kg: number;
  resume: Unfinished | null;
  onFinish: (result: SessionResult) => void;
  onQuit: () => void;
}) {
  const settings = useSettings();
  const steps = useMemo(() => buildSteps(plan), [plan]);
  const [state, dispatch] = useReducer(
    (current: State, action: Action) => reducer(steps, current, action),
    null,
    (): State =>
      enter(
        steps,
        {
          index: -1,
          stage: "manual",
          total: 0,
          endsAt: 0,
          left: 0,
          paused: false,
          skipped: resume?.skipped ?? [],
          done: resume?.done ?? [],
        },
        resume?.index ?? 0,
        Date.now(),
      ),
  );
  const [info, setInfo] = useState(false);
  const [asking, setAsking] = useState(false);
  const seconds = useRef(resume?.seconds ?? 0);

  const step = steps[state.index] as SessionStep | undefined;
  const upcoming = upcomingWork(steps, state.index, state.skipped);
  const shown = step?.kind === "work" ? step : upcoming;
  const secondsLeft = Math.ceil(state.left / 1000);
  const blocked = info || asking;

  /* Saat */
  useEffect(() => {
    if (blocked) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      // Uygulama arka plandayken geçen süre antrenmandan sayılmasın
      seconds.current += Math.min(1000, now - last) / 1000;
      last = now;
      dispatch({ type: "tick", now });
    }, 200);
    return () => clearInterval(timer);
  }, [blocked]);

  const send = useCallback((type: Action["type"]) => dispatch({ type, now: Date.now() }), []);

  const openInfo = () => {
    send("pause");
    setInfo(true);
  };
  const askToFinish = () => {
    send("pause");
    setAsking(true);
  };
  const finish = (done: number[]) => {
    hush();
    onFinish({ done, seconds: Math.round(seconds.current), plan });
  };
  const finishAtEnd = useEffectEvent(() => finish(state.done));

  /* Bitti */
  const over = !step;
  useEffect(() => {
    if (over) finishAtEnd();
  }, [over]);

  /* Yarım kalırsa kaldığı yerden devam edebilsin */
  useEffect(() => {
    if (over) return;
    setUnfinished({
      key: sessionKey,
      plan,
      kg,
      startedAt,
      seconds: Math.round(seconds.current),
      index: state.index,
      skipped: state.skipped,
      done: state.done,
      savedAt: Date.now(),
    });
  }, [over, sessionKey, plan, kg, startedAt, state.index, state.skipped, state.done]);

  /* Sesli anlatım */
  const announce = useEffectEvent(() => {
    if (!settings.sound || !step) return;
    if (state.stage === "rest") {
      speak(upcoming ? `Dinlen. Sırada ${upcoming.name}.` : "Dinlen.");
      return;
    }
    if (step.kind !== "work") return;
    if (state.stage === "manual") {
      const kg = plan.items.find((item) => item.id === step.id)?.kg;
      const parts = [
        step.name,
        `${targetText(step)}${step.sides ? `, her ${step.sides}` : ""}`,
        kg ? `${kg.toLocaleString("tr-TR")} kilo` : null,
        step.set === 1 ? step.cues[0] : null,
      ];
      speak(`${parts.filter(Boolean).join(". ")}`);
    } else if (state.stage === "prep") {
      const long = state.total > 5000;
      if (long) {
        speak(`${step.name}, ${targetText(step)}${step.sides ? `, her ${step.sides}` : ""}. Hazırlan.`);
      }
    } else if (state.stage === "switch") {
      beep("end");
      speak("Taraf değiştir.");
    } else {
      hush();
      beep("start");
    }
  });
  useEffect(() => {
    announce();
  }, [state.index, state.stage]);

  /* Son üç saniye */
  const countdown = useEffectEvent((left: number) => {
    if (!settings.sound || state.paused || state.stage === "manual") return;
    if (left >= 1 && left <= 3) beep("tick");
  });
  useEffect(() => {
    countdown(secondsLeft);
  }, [secondsLeft]);

  if (!step || !shown) return null;

  const resting = step.kind === "rest";
  const item = plan.items.find((candidate) => candidate.id === shown.id);
  const second = state.stage === "work2" || state.stage === "switch";

  const primary = state.paused
    ? "Devam et"
    : resting
      ? "Geç"
      : state.stage === "manual"
        ? "Sonraki"
        : state.stage === "prep" || state.stage === "switch"
          ? "Hemen başla"
          : "Sonraki";

  const stageWord = resting
    ? "Dinlen"
    : state.stage === "prep"
      ? "Hazırlan"
      : state.stage === "switch"
        ? "Taraf değiştir"
        : state.stage === "work2"
          ? "İkinci taraf"
          : step.kind === "work" && step.sides && state.stage === "work"
            ? "İlk taraf"
            : null;

  return (
    <div
      className={`flex h-dvh flex-col text-white transition-colors duration-500 ${resting ? "bg-evde-rest" : "bg-evde"}`}
    >
      {/* iOS saatin altındaki ince bandı soluklaştırıyor: ilk satır 24px aşağıda */}
      <header className="mx-auto w-full max-w-xl px-4 pt-[calc(env(safe-area-inset-top)+24px)]">
        <Progress steps={steps} index={state.index} />
        <div className="mt-2 flex items-center justify-between">
          <button type="button" onClick={askToFinish} aria-label="Antrenmanı bitir" className="-ml-2.5 grid h-11 w-11 place-items-center rounded-full">
            <CloseIcon />
          </button>
          <p className="text-sm text-white/85">
            {PHASE_TITLE[shown.phase]}
            {shown.sets > 1 ? ` · ${shown.phase === "main" ? "Set" : "Tur"} ${shown.set}/${shown.sets}` : ""}
          </p>
          <div className="-mr-2.5 flex">
            <button
              type="button"
              onClick={() => {
                if (settings.sound) hush();
                updateSettings({ sound: !settings.sound });
              }}
              aria-pressed={settings.sound}
              aria-label="Sesli anlatım"
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              {settings.sound ? <SoundIcon /> : <SoundOffIcon />}
            </button>
          </div>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden pt-4">
        <Figure
          key={shown.move}
          move={shown.move}
          prop={shown.prop}
          mirrored={second}
          playing={!state.paused}
          matClassName={resting ? "fill-evde-rest-mat" : "fill-evde-mat"}
          className={`relative mx-auto flex h-full max-w-xl flex-col px-2 pb-2 ${resting ? "opacity-80" : ""}`}
        />
      </div>

      <div className="mx-auto w-full max-w-xl px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {resting ? <p className="text-sm text-white/75">Sırada</p> : null}
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight">{shown.name}</h1>
          </div>
          <button type="button" onClick={openInfo} aria-label={`${shown.name} nasıl yapılır`} className="-mr-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-full">
            <InfoIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="mt-1 flex min-h-[76px] items-end justify-between gap-4">
          <p className="flex items-baseline gap-2.5">
            <span className="font-mono text-[68px] leading-none font-medium tracking-tighter tabular-nums">
              {state.stage === "manual" ? shown.target : secondsLeft}
            </span>
            <span className="text-lg text-white/85">
              {state.stage === "manual"
                ? `tekrar${shown.sides ? `, her ${shown.sides}` : ""}`
                : (stageWord ?? "saniye")}
            </span>
          </p>

          {item && item.kg !== null ? (
            <p className="mb-1 rounded-full bg-black/20 px-4 py-2.5 font-mono text-[15px] tabular-nums">
              {formatKg(item.kg)}
            </p>
          ) : resting ? (
            <button type="button" onClick={() => send("extend")} className="h-11 rounded-full bg-black/20 px-4 text-[15px]">
              +15 sn
            </button>
          ) : null}
        </div>

        <p className="mt-2 min-h-12 text-[15px] leading-6 text-white/85">
          {resting
            ? `${targetText(shown)}${shown.sides ? `, her ${shown.sides}` : ""}`
            : shown.cues[(shown.set - 1) % shown.cues.length]}
        </p>

        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => send("back")} aria-label="Önceki" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/20">
            <BackIcon className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => send(primary === "Sonraki" || primary === "Geç" ? "next" : "go")}
            className="h-14 flex-1 rounded-2xl bg-white text-lg font-semibold text-evde-deep active:bg-white/85"
          >
            {primary}
          </button>
          {state.stage === "manual" ? (
            <button type="button" onClick={() => send("skip")} className="h-14 shrink-0 rounded-2xl bg-black/20 px-4 text-[15px]">
              Atla
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send(state.paused ? "go" : "pause")}
              aria-label={state.paused ? "Devam et" : "Duraklat"}
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/20"
            >
              {state.paused ? <PlayIcon className="h-6 w-6" /> : <PauseIcon className="h-6 w-6" />}
            </button>
          )}
        </div>
      </div>

      {info ? (
        <MoveSheet
          info={{
            name: shown.name,
            move: shown.move,
            prop: shown.prop,
            cues: shown.cues,
            muscles: shown.muscles,
            detail: `${targetText(shown)}${shown.sides ? `, her ${shown.sides}` : ""}`,
          }}
          onClose={() => {
            setInfo(false);
            if (state.paused) send("go");
          }}
        />
      ) : null}

      {asking ? (
        <div className="fixed inset-0 z-20 flex items-end bg-black/50" role="dialog" aria-modal="true" aria-label="Antrenmanı bitir">
          <div className="evde-sheet-in mx-auto w-full max-w-xl space-y-2.5 rounded-t-3xl bg-white px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+20px)] text-neutral-900">
            <p className="pb-2 text-lg font-semibold">Burada bitirelim mi?</p>
            <button
              type="button"
              autoFocus
              onClick={() => {
                setAsking(false);
                if (state.paused) send("go");
              }}
              className="h-13 w-full rounded-2xl bg-evde font-medium text-white"
            >
              Devam et
            </button>
            {state.done.some((index) => ["main", "core"].includes(steps[index]?.phase)) ? (
              <button type="button" onClick={() => finish(state.done)} className="h-13 w-full rounded-2xl bg-neutral-100 font-medium">
                Yaptığım kadarını kaydet
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                hush();
                onQuit();
              }}
              className="h-13 w-full rounded-2xl font-medium text-red-600"
            >
              Kaydetmeden çık
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Dört bölümün ilerlemesi, her bölümün boyu ekran sayısı kadar */
function Progress({ steps, index }: { steps: SessionStep[]; index: number }) {
  const phases = (["warm", "main", "core", "cool"] as const)
    .map((phase) => {
      const indexes = steps.flatMap((step, i) => ((step.phase === "cardio" ? "main" : step.phase) === phase ? [i] : []));
      return { phase, count: indexes.length, passed: indexes.filter((i) => i < index).length };
    })
    .filter(({ count }) => count > 0);
  return (
    <div className="flex gap-1" aria-hidden="true">
      {phases.map(({ phase, count, passed }) => (
        <div key={phase} className="h-1 overflow-hidden rounded-full bg-white/25" style={{ flex: Math.max(count, 3) }}>
          <div className="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${(passed / count) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}
