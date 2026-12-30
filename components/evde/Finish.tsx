"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { FigureStill } from "@/components/evde/Figure";
import { CheckIcon } from "@/components/evde/icons";
import { VoiceLine } from "@/components/evde/Session";
import type { Command } from "@/lib/evde/commands";
import { planNext, type PlanInput } from "@/lib/evde/plan";
import { CARDIO, GEAR_PROP, getExercise, type CardioId } from "@/lib/evde/program";
import { speak } from "@/lib/evde/speech";
import { useSettings } from "@/lib/evde/store";
import type { VoiceState } from "@/lib/evde/voice";
import { exerciseName, type Feedback, type Overall, type Workout } from "@/lib/evde/workout";

export type SaveStatus = "saving" | "saved" | "failed";

const ANSWERS: { value: Overall; title: string; detail: string }[] = [
  { value: "easy", title: "Az geldi", detail: "Daha fazlasını yapardım" },
  { value: "good", title: "İyiydi", detail: "Tam kararında" },
  { value: "hard", title: "Zorladı", detail: "Bazıları ağır geldi" },
];

/** Antrenman sonu: nasıl geçti, hangileri, bir dahaki sefere ne değişecek */
export function Finish({
  workout,
  planInput,
  status,
  voiceState,
  registerCommands,
  onFeedback,
  onRetry,
  onClose,
}: {
  workout: Workout;
  /** Bir sonraki antrenmanı hesaplamak için; geçmişte bu antrenman yok */
  planInput: Omit<PlanInput, "forceDay">;
  status: SaveStatus;
  voiceState: VoiceState;
  registerCommands: (handler: ((command: Command) => void) | null) => void;
  onFeedback: (feedback: Feedback) => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const settings = useSettings();
  const [overall, setOverall] = useState<Overall | null>(null);
  const [marked, setMarked] = useState<string[]>([]);
  const [answered, setAnswered] = useState(false);

  const choose = (value: Overall) => {
    setOverall(value);
    if (value === "good") {
      setAnswered(true);
      onFeedback({ overall: value, marked: [] });
      if (settings.sound) speak("Süper, eline sağlık.");
    } else if (settings.sound) {
      speak(value === "easy" ? "Hangileri az geldi?" : "Hangileri zorladı?");
    }
  };

  const ask = useEffectEvent(() => {
    if (settings.sound) speak("Bitti, eline sağlık. Nasıl geçti?");
  });
  useEffect(() => ask(), []);

  const run = useEffectEvent((command: Command) => {
    if (overall === null && (command === "easy" || command === "good" || command === "hard")) {
      choose(command);
    }
  });
  useEffect(() => {
    registerCommands((command) => run(command));
    return () => registerCommands(null);
  }, [registerCommands]);

  const choices = [
    ...workout.items
      .filter((item) => item.done > 0)
      .map((item) => {
        const exercise = getExercise(item.id);
        const variant = exercise.variants.find(({ v }) => v === item.v)!;
        return {
          id: item.id as string,
          name: exerciseName(item),
          detail: `${item.done} × ${item.target} ${exercise.unit === "sec" ? "sn" : "tekrar"}`,
          move: variant.move,
          prop: GEAR_PROP[variant.gear],
        };
      }),
    ...(workout.cardio && workout.cardio.done > 0
      ? [
          {
            id: "cardio",
            name: CARDIO[workout.cardio.id as CardioId].name,
            detail: `${workout.cardio.done} × ${workout.cardio.work} sn`,
            move: CARDIO[workout.cardio.id].move,
            prop: undefined,
          },
        ]
      : []),
  ];

  const sets = workout.items.reduce((sum, item) => sum + item.done, 0);
  const minutes = Math.max(1, Math.round(workout.seconds / 60));

  return (
    <div className="flex min-h-dvh flex-col bg-evde text-white">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-[calc(env(safe-area-inset-top)+32px)] pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <p className="text-sm text-white/80">
          {minutes} dakika · {sets} set
          {status === "saved" ? " · kaydedildi" : status === "saving" ? " · kaydediliyor…" : ""}
        </p>

        {status === "failed" ? (
          <div role="alert" className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-black/25 px-4 py-3 text-[15px]">
            <span>Kaydedilemedi, telefonda duruyor.</span>
            <button type="button" onClick={onRetry} className="h-11 shrink-0 font-semibold underline underline-offset-4">
              Tekrar dene
            </button>
          </div>
        ) : null}

        {overall === null ? (
          <>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight">Nasıl geçti?</h1>
            <div className="mt-8 space-y-3">
              {ANSWERS.map((answer) => (
                <button
                  key={answer.value}
                  type="button"
                  onClick={() => choose(answer.value)}
                  className="block w-full rounded-2xl bg-white px-5 py-5 text-left text-evde-deep active:bg-white/85"
                >
                  <span className="block text-xl font-semibold">{answer.title}</span>
                  <span className="mt-0.5 block text-[15px] text-neutral-600">{answer.detail}</span>
                </button>
              ))}
            </div>
            <div className="mt-auto pt-6">
              <VoiceLine
                state={settings.voice ? voiceState : "off"}
                heard={null}
                hint="“İyiydi”, “az geldi” ya da “zorladı” diyebilirsin"
              />
            </div>
          </>
        ) : !answered ? (
          <>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">
              {overall === "easy" ? "Hangileri az geldi?" : "Hangileri zorladı?"}
            </h1>
            <ul className="mt-6 space-y-2">
              {choices.map((choice) => {
                const active = marked.includes(choice.id);
                return (
                  <li key={choice.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setMarked((ids) =>
                          ids.includes(choice.id) ? ids.filter((id) => id !== choice.id) : [...ids, choice.id],
                        )
                      }
                      className={`flex w-full items-center gap-3 rounded-2xl p-2 pr-4 text-left transition ${active ? "bg-white text-evde-deep" : "bg-black/20"}`}
                    >
                      <FigureStill move={choice.move} prop={choice.prop} className="h-14 w-[67px] shrink-0 rounded-xl bg-evde" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{choice.name}</span>
                        <span className={`block text-sm ${active ? "text-neutral-600" : "text-white/75"}`}>{choice.detail}</span>
                      </span>
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${active ? "bg-evde text-white" : "ring-2 ring-white/40"}`}>
                        {active ? <CheckIcon className="h-4 w-4" /> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto flex gap-3 pt-6">
              <button
                type="button"
                onClick={() => {
                  setOverall(null);
                  setMarked([]);
                }}
                className="h-14 rounded-2xl bg-black/20 px-5"
              >
                Geri
              </button>
              <button
                type="button"
                disabled={!marked.length}
                onClick={() => {
                  setAnswered(true);
                  onFeedback({ overall, marked });
                }}
                className="h-14 flex-1 rounded-2xl bg-white text-lg font-semibold text-evde-deep disabled:opacity-45"
              >
                {marked.length ? "Tamam" : "En az birini seç"}
              </button>
            </div>
          </>
        ) : (
          <Changes workout={{ ...workout, feedback: { overall, marked } }} planInput={planInput} onClose={onClose} />
        )}
      </div>
    </div>
  );
}

function Changes({
  workout,
  planInput,
  onClose,
}: {
  workout: Workout;
  planInput: Omit<PlanInput, "forceDay">;
  onClose: () => void;
}) {
  const next = planNext({
    ...planInput,
    history: [{ day: planInput.today, workout }, ...planInput.history],
    forceDay: workout.day,
  });
  const changes = [
    ...next.items
      .filter((item) => item.direction || item.tip)
      .map((item) => ({
        id: item.id as string,
        name: item.direction && item.change === item.variant.name ? item.exercise.muscles : item.variant.name,
        text: item.change ?? item.tip!,
        tip: item.change ? item.tip : null,
        up: item.direction !== "down",
      })),
    ...(next.cardio?.change
      ? [{ id: "cardio", name: CARDIO[next.cardio.id].name, text: next.cardio.change, tip: null, up: next.cardio.direction === "up" }]
      : []),
  ];

  return (
    <>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Eline sağlık</h1>
      {changes.length ? (
        <>
          <p className="mt-6 text-[15px] text-white/85">Bir dahaki sefere şunları değiştirdim:</p>
          <ul className="mt-3 divide-y divide-white/15 rounded-2xl bg-black/20 px-4">
            {changes.map((change) => (
              <li key={change.id} className="py-3.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{change.name}</span>
                  <span className="shrink-0 text-right text-[15px]">
                    {change.text}
                    <span className="sr-only">{change.up ? " (arttı)" : " (azaldı)"}</span>
                  </span>
                </div>
                {change.tip ? <p className="mt-1 text-sm text-white/75">{change.tip}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-6 text-[17px] leading-relaxed text-white/90">
          Bir dahaki sefere aynı hedeflerle devam. Bunları bir kez daha rahat yaparsan biraz artıracağım.
        </p>
      )}
      <div className="mt-auto space-y-3 pt-8">
        <button type="button" onClick={onClose} className="h-14 w-full rounded-2xl bg-white text-lg font-semibold text-evde-deep">
          Kapat
        </button>
        <a href="/kickboks" className="block py-2 text-center text-[15px] text-white/85 underline underline-offset-4">
          Takvimde gör
        </a>
      </div>
    </>
  );
}
