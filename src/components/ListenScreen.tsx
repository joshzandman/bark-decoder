import { useEffect, useRef, useState } from "react";
import { micProblem, startListening, type ListenHandle, type MicProblem } from "../audio/capture.ts";
import { playSamples, unlockAudio } from "../audio/context.ts";
import { speakLine, unlockSpeech, warmLine } from "../audio/speak.ts";
import { extractFeatures } from "../audio/features.ts";
import { DEMO_BARKS, synthesizeDemo, type DemoBark } from "../audio/synthesize.ts";
import { createClassifier } from "../classify/createClassifier.ts";
import { emptyCalibration } from "../classify/feedback.ts";
import type { BarkMood } from "../classify/types.ts";
import type { LibraryApi } from "../hooks/useLibrary.ts";
import { getBlob } from "../storage/db.ts";
import { MicError } from "./MicError.tsx";
import { ResultCard } from "./ResultCard.tsx";
import { Waveform } from "./Waveform.tsx";

const classifier = createClassifier("heuristic");

export function ListenScreen({ library }: { library: LibraryApi }) {
  const [phase, setPhase] = useState<"idle" | "listening" | "error">("idle");
  const [problem, setProblem] = useState<MicProblem>("unknown");
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [live, setLive] = useState(false);
  const [scanId, setScanId] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [status, setStatus] = useState("Tap to listen");
  const [busy, setBusy] = useState(false);
  const handleRef = useRef<ListenHandle | null>(null);
  const clipRef = useRef<{ samples: Float32Array; sampleRate: number } | null>(null);

  useEffect(() => () => handleRef.current?.stop(), []);

  const scan = library.scans.find((item) => item.id === scanId) ?? null;
  const dogName = library.activeDog?.name ?? "My dog";
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scanId) return;
    resultRef.current?.scrollIntoView({ block: "start" });
  }, [scanId]);

  async function storeClip(samples: Float32Array, sampleRate: number, demo: boolean): Promise<string> {
    const features = extractFeatures(samples, sampleRate);
    const calibration = library.activeDog?.calibration ?? emptyCalibration("medium");
    const result = classifier.classify(features, calibration);
    warmLine(result.line);
    clipRef.current = { samples, sampleRate };
    const saved = await library.record({ features, result, demo, samples, sampleRate });
    setScanId(saved.id);
    setStatus(result.title);
    return result.line;
  }

  function stopMic(): void {
    handleRef.current?.stop();
    handleRef.current = null;
    setLive(false);
  }

  async function toggleListen(): Promise<void> {
    if (phase === "listening") {
      stopMic();
      setPhase("idle");
      setStatus("Tap to listen");
      return;
    }
    setScanId(null);
    setDemoOpen(false);
    unlockSpeech();
    try {
      const handle = await startListening((samples, sampleRate) => {
        stopMic();
        setPhase("idle");
        setStatus("Reading that bark…");
        setBusy(true);
        void storeClip(samples, sampleRate, false)
          .then((line) => speakLine(line))
          .catch(() => {
            setProblem("unknown");
            setPhase("error");
          })
          .finally(() => setBusy(false));
      });
      handleRef.current = handle;
      setAnalyser(handle.analyser);
      setPhase("listening");
      setLive(true);
      setStatus("Listening for a bark…");
    } catch (error) {
      stopMic();
      setProblem(micProblem(error));
      setPhase("error");
    }
  }

  async function playDemo(id: DemoBark["id"]): Promise<void> {
    setDemoOpen(false);
    unlockSpeech();
    stopMic();
    setPhase("idle");
    setBusy(true);
    setStatus("Playing a demo bark…");
    try {
      const context = await unlockAudio();
      const samples = synthesizeDemo(id, context.sampleRate);
      const node = context.createAnalyser();
      node.fftSize = 2048;
      setAnalyser(node);
      setLive(true);
      const playback = playSamples(samples, context.sampleRate, node);
      const line = await storeClip(samples, context.sampleRate, true);
      await playback;
      speakLine(line);
    } catch {
      setProblem("unknown");
      setPhase("error");
    } finally {
      setLive(false);
      setBusy(false);
    }
  }

  async function replay(): Promise<void> {
    const clip = clipRef.current;
    if (clip) {
      await playSamples(clip.samples, clip.sampleRate, analyser);
      return;
    }
    if (!scan?.audioId) return;
    const blob = await getBlob(scan.audioId);
    if (!blob) return;
    await unlockAudio();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  }

  function respond(choice: BarkMood | "spot-on"): void {
    if (scan) library.respond(scan.id, choice);
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[2rem] leading-none text-ink">Bark Decoder</h1>
          <p className="mt-2 text-sm text-ink-soft">Translated into English, by a very sincere dog.</p>
        </div>
        <p className="max-w-28 rounded-full bg-surface px-3 py-2 text-right text-sm font-semibold leading-tight text-ink shadow-[0_6px_16px_rgba(44,33,24,0.05)]">
          {dogName}
        </p>
      </header>

      {phase === "error" ? (
        <MicError
          problem={problem}
          onRetry={() => {
            setPhase("idle");
            setStatus("Tap to listen");
          }}
        />
      ) : (
        <div className="flex flex-col items-center">
          <button
            type="button"
            className={`relative grid place-items-center rounded-full bg-terracotta text-white shadow-[0_16px_40px_rgba(224,122,61,0.35)] disabled:opacity-60 ${
              scan ? "size-24" : "size-40"
            } ${phase === "listening" ? "listen-live" : ""}`}
            aria-pressed={phase === "listening"}
            disabled={busy}
            onClick={() => void toggleListen()}
          >
            <span className={`font-display ${scan ? "text-2xl" : "text-3xl"}`}>{phase === "listening" ? "Stop" : "Listen"}</span>
          </button>
          <p className="mt-4 text-center text-base text-ink" role="status">
            {status}
          </p>
        </div>
      )}

      <Waveform analyser={analyser} live={live} />

      <button
        type="button"
        className="min-h-11 self-center rounded-full px-4 text-sm font-semibold text-terracotta-deep"
        onClick={() => setDemoOpen(true)}
      >
        Try a demo bark
      </button>

      {scan && (
        <div ref={resultRef}>
          <ResultCard scan={scan} onReplay={() => void replay()} onFeedback={respond} />
        </div>
      )}

      {demoOpen && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-title"
            className="w-full max-w-[480px] rounded-[28px] bg-surface p-5"
          >
            <h2 id="demo-title" className="font-display text-2xl">
              Try a demo bark
            </h2>
            <p className="mt-1 text-sm text-ink-soft">Same screen as a real bark. Your dog can stay asleep.</p>
            <div className="mt-4 grid gap-2">
              {DEMO_BARKS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  className="min-h-14 rounded-2xl bg-paper px-4 text-left"
                  onClick={() => void playDemo(demo.id)}
                >
                  <span className="block text-base font-semibold text-ink">{demo.title}</span>
                  <span className="block text-sm text-ink-soft">{demo.detail}</span>
                </button>
              ))}
            </div>
            <button type="button" className="mt-3 min-h-11 w-full text-sm font-semibold text-ink-soft" onClick={() => setDemoOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
