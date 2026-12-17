import { useState } from "react";
import { unlockAudio } from "../audio/context.ts";
import { speakLine } from "../audio/speak.ts";
import { MOOD_COPY } from "../classify/moods.ts";
import type { LibraryApi } from "../hooks/useLibrary.ts";
import { getBlob } from "../storage/db.ts";
import type { Scan } from "../storage/library.ts";

export function LogScreen({ library }: { library: LibraryApi }) {
  const dog = library.activeDog;
  const scans = library.scans
    .filter((scan) => (dog ? scan.dogId === dog.id : true))
    .sort((a, b) => b.timestamp - a.timestamp);
  const [playingId, setPlayingId] = useState<string | null>(null);

  async function play(scan: Scan): Promise<void> {
    if (!scan.audioId) return;
    setPlayingId(scan.id);
    try {
      const blob = await getBlob(scan.audioId);
      if (!blob) return;
      await unlockAudio();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      await new Promise<void>((resolve) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        void audio.play().catch(() => resolve());
      });
    } finally {
      setPlayingId(null);
    }
  }

  return (
    <div>
      <header>
        <h1 className="font-display text-[2rem] leading-none">Log</h1>
        <p className="mt-2 text-sm text-ink-soft">{dog ? `${dog.name}'s barks, newest first.` : "Barks show up here."}</p>
      </header>
      {dog && library.dogs.length > 1 && (
        <label className="mt-4 block text-sm font-semibold">
          Dog
          <select
            className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-surface px-3 font-normal"
            value={dog.id}
            onChange={(event) => library.selectDog(event.target.value)}
          >
            {library.dogs.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {scans.length === 0 ? (
        <p className="mt-8 rounded-[28px] bg-surface px-5 py-6 text-sm leading-6 text-ink-soft">
          No barks yet. Listen once, or try a demo bark. Each guess lands here with the clip.
        </p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {scans.map((scan) => {
            const when = new Intl.DateTimeFormat(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }).format(scan.timestamp);
            const correction = scan.feedback?.kind === "correction" ? scan.feedback.mood : null;
            return (
              <li key={scan.id} className="rounded-[24px] bg-surface px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{scan.title}</p>
                    <p className="mt-1 text-sm leading-5 text-ink">{scan.line}</p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {when} · {Math.round(scan.confidence * 100)}%
                      {scan.demo ? " · Demo" : ""}
                    </p>
                    {correction && (
                      <p className="mt-1 text-sm text-ink">You said {MOOD_COPY[correction].title}.</p>
                    )}
                    {scan.feedback?.kind === "spot-on" && <p className="mt-1 text-sm text-sage">Marked spot on.</p>}
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      type="button"
                      className="min-h-11 rounded-full bg-paper px-4 text-sm font-semibold"
                      onClick={() => void play(scan)}
                      disabled={!scan.audioId || playingId === scan.id}
                    >
                      {playingId === scan.id ? "Playing" : "Play"}
                    </button>
                    <button
                      type="button"
                      className="min-h-11 rounded-full bg-terracotta px-4 text-sm font-semibold text-white"
                      onClick={() => speakLine(scan.line)}
                    >
                      Say it
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
