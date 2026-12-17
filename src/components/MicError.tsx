import type { MicProblem } from "../audio/capture.ts";

const COPY: Record<MicProblem, { title: string; body: string }> = {
  denied: {
    title: "Microphone is blocked",
    body: "On iPhone, open Settings, then Safari, then Microphone, and choose Allow. On Android or a computer, allow the microphone from the lock icon in the address bar. Then tap Listen again.",
  },
  missing: {
    title: "No microphone found",
    body: "This device didn't offer a microphone. Try a demo bark, or switch to a phone or computer that has one.",
  },
  insecure: {
    title: "Listening needs a secure page",
    body: "Browsers only share the microphone over HTTPS. Open the hosted Bark Decoder site, or run the local dev server.",
  },
  unknown: {
    title: "The microphone didn't start",
    body: "Something stopped the recording before a bark arrived. Tap Listen to try again, or play a demo bark.",
  },
};

export function MicError({ problem, onRetry }: { problem: MicProblem; onRetry: () => void }) {
  const copy = COPY[problem];
  return (
    <section className="rounded-[28px] bg-surface px-5 py-6 text-center shadow-[0_10px_30px_rgba(44,33,24,0.06)]">
      <h2 className="font-display text-2xl text-ink">{copy.title}</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{copy.body}</p>
      <button
        type="button"
        className="mt-5 min-h-11 rounded-full bg-terracotta px-5 text-sm font-semibold text-white"
        onClick={onRetry}
      >
        Try again
      </button>
    </section>
  );
}
