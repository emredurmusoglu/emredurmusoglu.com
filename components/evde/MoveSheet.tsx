"use client";

import { useEffect, useRef } from "react";

import { Figure, FigureStill } from "@/components/evde/Figure";
import { CloseIcon } from "@/components/evde/icons";
import type { MoveId, Prop } from "@/lib/evde/moves";

export type MoveInfo = {
  name: string;
  move: MoveId;
  prop?: Prop;
  cues: string[];
  muscles?: string;
  detail?: string;
};

/** Hareketin nasıl yapıldığı: oynayan figür, başlangıç ve bitiş pozu, iki ipucu */
export function MoveSheet({ info, onClose }: { info: MoveInfo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      aria-label={info.name}
      className="evde-sheet-in fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white text-neutral-900 outline-none backdrop:bg-black/50"
    >
      <div className="relative overflow-hidden bg-evde pt-6 text-white">
        <Figure move={info.move} prop={info.prop} className="mx-auto flex h-64 max-w-sm flex-col pb-3" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/25 text-white"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="space-y-5 px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <div>
          <h2 className="text-xl font-semibold">{info.name}</h2>
          <p className="mt-1 text-sm text-neutral-500">
            {[info.muscles, info.detail].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {([0, 1] as const).map((at) => (
            <figure key={at} className="overflow-hidden rounded-2xl bg-evde">
              <FigureStill move={info.move} at={at} prop={info.prop} className="aspect-[5/4] w-full" />
              <figcaption className="bg-evde-deep py-1.5 text-center text-xs text-white/85">
                {at === 0 ? "Başlangıç" : "Bitiş"}
              </figcaption>
            </figure>
          ))}
        </div>

        <ul className="space-y-2 text-[15px] leading-relaxed text-neutral-700">
          {info.cues.map((cue) => (
            <li key={cue}>{cue}</li>
          ))}
          <li className="text-neutral-500">Ağrı yapan olursa zorlama, hareketi atla.</li>
        </ul>
      </div>
    </dialog>
  );
}
