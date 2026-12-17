import { resample } from "./wav.ts";

type AudioContextConstructor = typeof AudioContext;

interface WebkitWindow {
  webkitAudioContext?: AudioContextConstructor;
}

let shared: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!shared) {
    const BrowserContext = window.AudioContext || (window as unknown as WebkitWindow).webkitAudioContext;
    if (!BrowserContext) throw new Error("Web Audio is not available in this browser.");
    shared = new BrowserContext();
  }
  return shared;
}

/** Call from the same tap that starts listening. iOS Safari stays silent until then. */
export async function unlockAudio(): Promise<AudioContext> {
  const context = getAudioContext();
  if (context.state !== "running") await context.resume();
  return context;
}

export async function playSamples(
  samples: Float32Array,
  sampleRate: number,
  analyser?: AnalyserNode | null,
): Promise<void> {
  const context = await unlockAudio();
  const audio = resample(samples, sampleRate, context.sampleRate);
  const buffer = context.createBuffer(1, audio.length, context.sampleRate);
  const channel = new Float32Array(audio.length);
  channel.set(audio);
  buffer.copyToChannel(channel, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  if (analyser) source.connect(analyser);
  source.connect(context.destination);
  await new Promise<void>((resolve) => {
    source.onended = () => resolve();
    source.start();
  });
}
