"use client";

import { useState, useSyncExternalStore } from "react";

import { Figure, FigureStill } from "@/components/evde/Figure";
import { MoveSheet, type MoveInfo } from "@/components/evde/MoveSheet";
import { deleteWorkout } from "@/lib/actions/evde";
import { MONTHS_TR, WEEKDAYS_TR, weekdayOf } from "@/lib/date";
import type { HomeRecord } from "@/lib/evde/dal";
import { formatKg, type Plan, type PlanItem } from "@/lib/evde/plan";
import { CARDIO, DAYS, GEAR_PROP, MOUNTS, sidesOf, type CardioId, type DayId } from "@/lib/evde/program";
import { setUnfinished, updateSettings, useSettings, useUnfinished } from "@/lib/evde/store";

function dayText(day: string): string {
  const [, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS_TR[month - 1]} ${WEEKDAYS_TR[weekdayOf(day)]}`;
}

const doseText = (item: PlanItem) =>
  [
    `${item.sets} × ${item.target}${item.exercise.unit === "sec" ? " sn" : ""}`,
    sidesOf(item.exercise, item.variant) ? `her ${sidesOf(item.exercise, item.variant)}` : null,
    item.kg !== null ? formatKg(item.kg) : null,
  ]
    .filter(Boolean)
    .join(" · ");

const changeText = ({ direction, change, variant }: PlanItem) =>
  change === variant.name
    ? direction === "up"
      ? "Daha zor çeşide geçti"
      : "Daha kolay çeşide geçti"
    : `${direction === "up" ? "Arttı" : "Hafifledi"}: ${change}`;

const OVERALL = { easy: "az geldi", good: "iyiydi", hard: "zorladı" };

/** iPhone'da Safari'de açıldıysa ana ekrana eklemeyi hatırlat */
const needsInstall = () =>
  /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;
const never = () => () => {};

const card = "rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-neutral-200";

export function Home({
  plan,
  suggested,
  history,
  today,
  onDay,
  onStart,
}: {
  plan: Plan;
  suggested: DayId;
  history: HomeRecord[];
  today: string;
  onDay: (day: DayId) => void;
  onStart: (resume: boolean) => void;
}) {
  const settings = useSettings();
  const unfinished = useUnfinished();
  const install = useSyncExternalStore(never, needsInstall, () => false);
  const [info, setInfo] = useState<MoveInfo | null>(null);
  const hero = plan.items[0];
  const { core } = DAYS[plan.day];
  const kg = settings.kg[plan.day];

  const row = (item: PlanItem) => (
    <li key={item.id}>
      <button
        type="button"
        onClick={() =>
          setInfo({
            name: item.variant.name,
            move: item.variant.move,
            prop: GEAR_PROP[item.variant.gear],
            cues: item.variant.cues,
            muscles: item.exercise.muscles,
            detail: doseText(item),
          })
        }
        className="flex w-full items-center gap-3 p-2.5 text-left active:bg-neutral-50"
      >
        <FigureStill move={item.variant.move} prop={GEAR_PROP[item.variant.gear]} className="h-15 w-18 shrink-0 rounded-xl bg-evde" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{item.variant.name}</span>
          <span className="block text-sm text-neutral-600">{doseText(item)}</span>
          {item.direction || item.tip ? (
            <span className={`block text-sm ${item.direction === "down" ? "text-sky-700" : "text-emerald-700"}`}>
              {item.tip ?? changeText(item)}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );

  return (
    <div className="min-h-dvh bg-neutral-50 pb-[calc(env(safe-area-inset-bottom)+40px)] text-neutral-900">
      {/* Saat ve pil beyaz yazılıyor: sayfa kayınca altlarında hep yeşil olsun */}
      <div className="fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] bg-evde" />

      <header className="bg-evde text-white">
        <div className="mx-auto max-w-xl px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-6">
          <div className="flex items-center justify-between">
            <p className="text-lg font-semibold">Evde</p>
            <a href="/kickboks" className="-mr-3 grid h-11 place-items-center px-3 text-[15px] text-white/85">
              Takvim
            </a>
          </div>

          <Figure
            key={hero.variant.move}
            move={hero.variant.move}
            prop={GEAR_PROP[hero.variant.gear]}
            showLabel={false}
            className="-mx-5 mt-2 flex h-52 flex-col overflow-hidden"
          />

          <h1 className="mt-4 text-[32px] leading-tight font-semibold tracking-tight">{DAYS[plan.day].title}</h1>
          <p className="mt-1.5 text-[15px] text-white/85">
            Yaklaşık {plan.minutes} dakika · {plan.items.length} hareket
            {plan.cardio ? ` ve ${CARDIO[plan.cardio.id].name.toLocaleLowerCase("tr")}` : ""} · dambıllar {formatKg(kg)}
          </p>
          {plan.day === suggested
            ? plan.reasons.map((reason) => (
                <p key={reason} className="mt-2 text-[15px] leading-relaxed text-white/85">
                  {reason}
                </p>
              ))
            : null}

          {unfinished ? (
            <div className="mt-5 space-y-2.5">
              <button type="button" onClick={() => onStart(true)} className="h-14 w-full rounded-2xl bg-white text-lg font-semibold text-evde-deep active:bg-white/85">
                Kaldığın yerden devam et
              </button>
              <button type="button" onClick={() => setUnfinished(null)} className="h-11 w-full rounded-2xl bg-black/20 text-[15px]">
                Yarım kalanı sil, baştan başla
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onStart(false)} className="mt-5 h-14 w-full rounded-2xl bg-white text-lg font-semibold text-evde-deep active:bg-white/85">
              Başla
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-8 px-4 pt-6">
        {install ? (
          <p className="text-[15px] leading-relaxed text-neutral-600">
            Uygulama gibi açılsın diye Safari’de Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokun.
          </p>
        ) : null}

        <section className={`p-4 ${card}`}>
          <h2 className="font-medium">Bu antrenmanda takılı</h2>
          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Bu antrenmanda dambıllarda takılı ağırlık">
            {MOUNTS.map((mount) => (
              <button
                key={mount.kg}
                type="button"
                aria-pressed={kg === mount.kg}
                onClick={() => updateSettings({ kg: { ...settings.kg, [plan.day]: mount.kg } })}
                className={`h-11 rounded-xl text-[15px] ${kg === mount.kg ? "bg-evde text-white" : "bg-neutral-100 text-neutral-700"}`}
              >
                {formatKg(mount.kg)}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-neutral-500">
            {MOUNTS.find((mount) => mount.kg === kg)?.plates}
          </p>
        </section>

        <section>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-neutral-200/70 p-1" role="group" aria-label="Gün">
            {(["A", "B"] as const).map((day) => (
              <button
                key={day}
                type="button"
                aria-pressed={plan.day === day}
                onClick={() => onDay(day)}
                className={`min-h-11 rounded-xl px-2 text-sm transition ${plan.day === day ? "bg-white font-medium shadow-sm" : "text-neutral-600"}`}
              >
                {DAYS[day].title}
              </button>
            ))}
          </div>

          <ul className={`mt-3 divide-y divide-neutral-100 overflow-hidden ${card}`}>
            {plan.items.filter((item) => !core.includes(item.id)).map(row)}
            {plan.cardio ? (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    const cardio = CARDIO[plan.cardio!.id];
                    setInfo({ name: cardio.name, move: cardio.move, cues: cardio.cues, muscles: "Kondisyon" });
                  }}
                  className="flex w-full items-center gap-3 p-2.5 text-left active:bg-neutral-50"
                >
                  <FigureStill move={CARDIO[plan.cardio.id].move} className="h-15 w-18 shrink-0 rounded-xl bg-evde" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{CARDIO[plan.cardio.id].name}</span>
                    <span className="block text-sm text-neutral-600">
                      {plan.cardio.rounds} × {plan.cardio.work} sn · setlerin arasında
                    </span>
                  </span>
                </button>
              </li>
            ) : null}
          </ul>

          <h2 className="mt-6 px-1 font-medium">Karın</h2>
          <p className="px-1 text-sm text-neutral-500">Üçü dinlenmeden üst üste, sonra baştan</p>
          <ul className={`mt-3 divide-y divide-neutral-100 overflow-hidden ${card}`}>
            {plan.items.filter((item) => core.includes(item.id)).map(row)}
          </ul>
          <p className="mt-2.5 px-1 text-sm text-neutral-500">Başta 2 dakika ısınma, sonda esneme var.</p>
        </section>

        <section className={`divide-y divide-neutral-100 ${card}`}>
          <div className="p-4">
            <p className="font-medium">Kondisyon</p>
            <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Kondisyon">
              {([...(Object.keys(CARDIO) as CardioId[]), null] as (CardioId | null)[]).map((id) => (
                <button
                  key={id ?? "yok"}
                  type="button"
                  aria-pressed={settings.cardio === id}
                  onClick={() => updateSettings({ cardio: id })}
                  className={`h-11 rounded-xl text-[15px] ${settings.cardio === id ? "bg-evde text-white" : "bg-neutral-100 text-neutral-700"}`}
                >
                  {id ? CARDIO[id].short : "Yok"}
                </button>
              ))}
            </div>
          </div>

          <Toggle
            label="Sesli anlatım"
            detail="Sıradaki hareketi söylüyor, son saniyeleri sayıyor"
            on={settings.sound}
            onChange={(sound) => updateSettings({ sound })}
          />
        </section>

        {history.length ? (
          <section>
            <h2 className="px-1 font-medium">Evde yaptıkların</h2>
            <ul className={`mt-3 divide-y divide-neutral-100 px-4 ${card}`}>
              {history.slice(0, 8).map((record) => (
                <Past key={record.key} record={record} today={today} />
              ))}
            </ul>
          </section>
        ) : null}
      </main>

      {info ? <MoveSheet info={info} onClose={() => setInfo(null)} /> : null}
    </div>
  );
}

function Past({ record, today }: { record: HomeRecord; today: string }) {
  const [asking, setAsking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const { workout } = record;
  const sets = workout.items.reduce((sum, item) => sum + item.done, 0);

  return (
    <li className="flex min-h-16 items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[15px]">{DAYS[workout.day].title}</p>
        <p className="text-sm text-neutral-500">
          {dayText(record.day)} · {Math.max(1, Math.round(workout.seconds / 60))} dk · {sets} set
          {workout.feedback ? ` · ${OVERALL[workout.feedback.overall]}` : ""}
        </p>
      </div>
      {/* Yanlışlıkla girilen kayıt aynı gün silinebiliyor */}
      {record.day === today ? (
        <button
          type="button"
          disabled={removing}
          onClick={async () => {
            if (!asking) {
              setAsking(true);
              return;
            }
            setRemoving(true);
            await deleteWorkout(record.key).catch(() => {});
            setRemoving(false);
            setAsking(false);
          }}
          onBlur={() => setAsking(false)}
          className={`h-11 shrink-0 rounded-xl px-3 text-sm ${asking ? "bg-red-600 text-white" : "text-neutral-500"}`}
        >
          {asking ? "Silinsin mi?" : "Sil"}
        </button>
      ) : null}
    </li>
  );
}

function Toggle({
  label,
  detail,
  on,
  onChange,
}: {
  label: string;
  detail: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 p-4 text-left">
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-neutral-500">{detail}</span>
      </span>
      <span className={`flex h-8 w-13 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? "bg-evde" : "bg-neutral-300"}`}>
        <span className={`h-7 w-7 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
