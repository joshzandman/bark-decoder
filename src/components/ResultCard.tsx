import { useState } from "react";
import { speakLine } from "../audio/speak.ts";
import { MOOD_COPY } from "../classify/moods.ts";
import { BARK_MOODS, type BarkMood } from "../classify/types.ts";
import type { Scan } from "../storage/library.ts";

export function ResultCard({
  scan,
  onReplay,
  onFeedback,
}: {
  scan: Scan;
  onReplay: () => void;
  onFeedback: (choice: BarkMood | "spot-on") => void;
}) {
  const [open, setOpen] = useState(false);
  const percent = Math.round(scan.confidence * 100);
  const chips = [
    ["Pitch", scan.breakdown.pitch],
    ["Energy", scan.breakdown.energy],
    ["Tempo", scan.breakdown.tempo],
    ["Tone", scan.breakdown.tone],
  ] as const;

  return (
    <article className="rounded-[28px] bg-surface px-5 py-5 shadow-[0_16px_40px_rgba(44,33,24,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-terracotta uppercase">They said</p>
          <p className="mt-1 text-sm font-semibold text-ink-soft">{scan.title}</p>
        </div>
        <p className="rounded-full bg-paper-deep px-3 py-1 text-sm font-semibold text-ink">{percent}%</p>
      </div>
      <h2 className="mt-3 font-display text-[1.65rem] leading-tight text-ink">{scan.line}</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{scan.reason}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        {chips.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-paper px-3 py-2">
            <dt className="text-[11px] font-semibold tracking-wide text-ink-soft uppercase">{label}</dt>
            <dd className="mt-0.5 text-sm leading-5 text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="min-h-11 rounded-full border border-line bg-white text-sm font-semibold text-ink"
          onClick={onReplay}
        >
          Replay clip
        </button>
        <button
          type="button"
          className="min-h-11 rounded-full bg-terracotta text-sm font-semibold text-white"
          onClick={() => speakLine(scan.line)}
        >
          Hear it
        </button>
      </div>
      {scan.feedback ? (
        <p className="mt-3 text-center text-sm text-sage">
          {scan.demo
            ? "Noted. Demo barks don't change this dog's calibration."
            : scan.feedback.kind === "spot-on"
              ? "Spot on. I'll weigh that in next time."
              : `Saved as ${MOOD_COPY[scan.feedback.mood ?? scan.mood].title}. I'll weigh that in next time.`}
        </p>
      ) : (
        <div className="mt-3 grid gap-2">
          <button
            type="button"
            className="min-h-11 rounded-full bg-ink text-sm font-semibold text-paper"
            onClick={() => onFeedback("spot-on")}
          >
            Spot on
          </button>
          <button
            type="button"
            className="min-h-11 rounded-full text-sm font-semibold text-ink-soft"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            Actually it was…
          </button>
          {open && (
            <div className="grid gap-2">
              {BARK_MOODS.filter((mood) => mood !== scan.mood).map((mood) => (
                <button
                  key={mood}
                  type="button"
                  className="min-h-11 rounded-2xl bg-paper px-3 text-sm font-semibold text-ink"
                  onClick={() => onFeedback(mood)}
                >
                  {MOOD_COPY[mood].title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <p className="mt-4 text-center text-xs leading-5 text-ink-soft">
        A playful guess from the sound. Not a vet.
        {scan.demo ? " Demo bark." : ""}
      </p>
    </article>
  );
}
