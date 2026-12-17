import { getAudioContext } from "./context.ts";
import { voiceFile } from "./voiceClips.ts";

let active: AudioBufferSourceNode | null = null;
let spoken: SpeechSynthesisUtterance | null = null;
let request = 0;
const cache = new Map<string, Promise<AudioBuffer>>();

/**
 * The bark already owns the speakers through Web Audio, and iPhone Safari
 * then refuses to play speechSynthesis. These lines are recordings of one
 * eager cartoon dog, played on that same audio context.
 */
export function unlockSpeech(): void {
  try {
    const context = getAudioContext();
    if (context.state !== "running") void context.resume();
  } catch {
    // Hearing the line still works from Hear it once audio exists.
  }
}

export function warmLine(text: string): void {
  const file = voiceFile(text);
  if (!file) return;
  try {
    void load(getAudioContext(), file);
  } catch {
    // speakLine will try again from the tap.
  }
}

export function speakLine(text: string): void {
  const file = voiceFile(text.trim());
  if (!file) {
    speakFallback(text);
    return;
  }
  let context: AudioContext;
  try {
    context = getAudioContext();
  } catch {
    return;
  }
  void context.resume();
  void start(context, file);
}

function speakFallback(text: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis || text.trim() === "") return;
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.pitch = 1.4;
  utterance.rate = 1.05;
  utterance.onend = () => {
    if (spoken === utterance) spoken = null;
  };
  spoken = utterance;
  const say = () => synth.speak(utterance);
  try {
    if (synth.speaking || synth.pending) {
      synth.cancel();
      window.setTimeout(say, 60);
    } else {
      say();
    }
  } catch {
    // The written line still stands.
  }
}

async function start(context: AudioContext, file: string): Promise<void> {
  const mine = ++request;
  try {
    const buffer = await load(context, file);
    if (mine !== request) return;
    if (context.state !== "running") await context.resume();
    if (mine !== request) return;
    stopActive();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      if (active === source) active = null;
    };
    active = source;
    source.start();
  } catch {
    // The written line still stands if this clip cannot play.
  }
}

function stopActive(): void {
  if (!active) return;
  try {
    active.stop();
  } catch {
    // The clip had already finished.
  }
  active = null;
}

function load(context: AudioContext, file: string): Promise<AudioBuffer> {
  const cached = cache.get(file);
  if (cached) return cached;
  const url = `${import.meta.env.BASE_URL}voice/${file}`;
  const pending = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Voice clip ${file} was not available.`);
      return response.arrayBuffer();
    })
    .then((bytes) => context.decodeAudioData(bytes.slice(0)));
  cache.set(file, pending);
  pending.catch(() => cache.delete(file));
  return pending;
}
