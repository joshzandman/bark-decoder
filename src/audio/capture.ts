import { PhraseAssembler } from "./phraseAssembler.ts";
import { unlockAudio } from "./context.ts";

export type MicProblem = "denied" | "missing" | "insecure" | "unknown";

export interface ListenHandle {
  analyser: AnalyserNode;
  stop: () => void;
}

export function micProblem(error: unknown): MicProblem {
  if (typeof window !== "undefined" && window.isSecureContext === false) return "insecure";
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") return "denied";
    if (
      error.name === "NotFoundError" ||
      error.name === "DevicesNotFoundError" ||
      error.name === "NotReadableError"
    ) {
      return "missing";
    }
  }
  return "unknown";
}

export async function startListening(onPhrase: (samples: Float32Array, sampleRate: number) => void): Promise<ListenHandle> {
  if (!window.isSecureContext) {
    throw new DOMException("Microphone needs a secure page.", "SecurityError");
  }
  const context = await unlockAudio();
  const stream = await openMic();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.75;
  source.connect(analyser);

  const assembler = new PhraseAssembler(context.sampleRate);
  let closed = false;
  let emitted = false;
  const detach = await attachPcm(context, source, (pcm) => {
    if (closed || emitted) return;
    const phrase = assembler.push(pcm);
    if (!phrase) return;
    emitted = true;
    queueMicrotask(() => onPhrase(phrase, context.sampleRate));
  });

  return {
    analyser,
    stop: () => {
      if (closed) return;
      closed = true;
      detach();
      source.disconnect();
      for (const track of stream.getTracks()) track.stop();
    },
  };
}

async function openMic(): Promise<MediaStream> {
  const devices = navigator.mediaDevices;
  if (!devices?.getUserMedia) throw new DOMException("No microphone API", "NotFoundError");
  try {
    return await devices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    if (
      error instanceof DOMException &&
      (error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError")
    ) {
      return devices.getUserMedia({ audio: true });
    }
    throw error;
  }
}

async function attachPcm(
  context: AudioContext,
  source: MediaStreamAudioSourceNode,
  onPcm: (pcm: Float32Array) => void,
): Promise<() => void> {
  const mute = context.createGain();
  mute.gain.value = 0;
  mute.connect(context.destination);

  try {
    await context.audioWorklet.addModule(`${import.meta.env.BASE_URL}bark-processor.js`);
    const node = new AudioWorkletNode(context, "bark-processor");
    node.port.onmessage = (event: MessageEvent<Float32Array>) => {
      onPcm(event.data);
    };
    source.connect(node);
    node.connect(mute);
    return () => {
      node.disconnect();
      mute.disconnect();
    };
  } catch {
    const processor = context.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = (event) => {
      onPcm(new Float32Array(event.inputBuffer.getChannelData(0)));
    };
    source.connect(processor);
    processor.connect(mute);
    return () => {
      processor.disconnect();
      mute.disconnect();
    };
  }
}
