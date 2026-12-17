import type { BarkMood } from "../classify/types.ts";

export interface DemoBark {
  id: "doorbell" | "play" | "feed" | "whine";
  title: string;
  detail: string;
  expected: BarkMood;
}

export const DEMO_BARKS: DemoBark[] = [
  {
    id: "doorbell",
    title: "Doorbell",
    detail: "Fast, harsh, steady",
    expected: "alert",
  },
  {
    id: "play",
    title: "Play bow",
    detail: "Bouncy pitch, clearer tone",
    expected: "playful",
  },
  {
    id: "feed",
    title: "Feed me",
    detail: "Two clear barks, then a wait",
    expected: "attention",
  },
  {
    id: "whine",
    title: "Whine",
    detail: "Soft, long, and tonal",
    expected: "lonely",
  },
];

export function synthesizeDemo(id: DemoBark["id"], sampleRate: number): Float32Array {
  if (id === "doorbell") return synthDoorbell(sampleRate);
  if (id === "play") return synthPlay(sampleRate);
  if (id === "feed") return synthFeed(sampleRate);
  return synthWhine(sampleRate);
}

function synthDoorbell(sampleRate: number): Float32Array {
  const rng = mulberry32(0xdec0de);
  const buffer = makeBuffer(sampleRate, 1.45);
  for (let index = 0; index < 5; index++) {
    const start = seconds(sampleRate, 0.06 + index * 0.25);
    const length = seconds(sampleRate, 0.09);
    addNoise(buffer, start, length, 0.62, rng);
    addTone(buffer, start, length, 480, 0.12, sampleRate);
  }
  return buffer;
}

function synthPlay(sampleRate: number): Float32Array {
  const rng = mulberry32(0x51a7);
  const buffer = makeBuffer(sampleRate, 1.7);
  const onsets = [0.05, 0.38, 0.86, 1.22];
  const freqs = [500, 660, 830, 990];
  for (let index = 0; index < onsets.length; index++) {
    const start = seconds(sampleRate, onsets[index]);
    const length = seconds(sampleRate, 0.16);
    addTone(buffer, start, length, freqs[index], 0.4, sampleRate, freqs[index] * 1.15);
    addNoise(buffer, start, length, 0.035, rng);
  }
  return buffer;
}

function synthFeed(sampleRate: number): Float32Array {
  const rng = mulberry32(0xf00d);
  const buffer = makeBuffer(sampleRate, 1.5);
  for (const onset of [0.08, 1.02]) {
    const start = seconds(sampleRate, onset);
    const length = seconds(sampleRate, 0.22);
    addTone(buffer, start, length, 420, 0.3, sampleRate);
    addNoise(buffer, start, length, 0.03, rng);
  }
  return buffer;
}

function synthWhine(sampleRate: number): Float32Array {
  const buffer = makeBuffer(sampleRate, 1.45);
  const start = seconds(sampleRate, 0.06);
  const length = seconds(sampleRate, 1.2);
  for (let index = 0; index < length; index++) {
    const time = index / sampleRate;
    const glide = 640 - (140 * index) / length;
    const vibrato = Math.sin(2 * Math.PI * 5 * time) * 14;
    const envelope = edgeEnvelope(index, length, seconds(sampleRate, 0.04), seconds(sampleRate, 0.12));
    buffer[start + index] += Math.sin(2 * Math.PI * (glide + vibrato) * time) * 0.11 * envelope;
  }
  return buffer;
}

function addTone(
  buffer: Float32Array,
  start: number,
  length: number,
  freq: number,
  amplitude: number,
  sampleRate: number,
  endFreq = freq,
): void {
  for (let index = 0; index < length && start + index < buffer.length; index++) {
    const progress = index / length;
    const hz = freq + (endFreq - freq) * progress;
    const envelope = edgeEnvelope(index, length, Math.floor(sampleRate * 0.008), Math.floor(sampleRate * 0.02));
    buffer[start + index] += Math.sin((2 * Math.PI * hz * index) / sampleRate) * amplitude * envelope;
  }
}

function addNoise(
  buffer: Float32Array,
  start: number,
  length: number,
  amplitude: number,
  rng: () => number,
): void {
  for (let index = 0; index < length && start + index < buffer.length; index++) {
    const envelope = edgeEnvelope(index, length, 40, 80);
    buffer[start + index] += (rng() * 2 - 1) * amplitude * envelope;
  }
}

function edgeEnvelope(index: number, length: number, attack: number, release: number): number {
  const attackLength = Math.max(1, Math.min(attack, Math.floor(length / 3)));
  const releaseLength = Math.max(1, Math.min(release, Math.floor(length / 3)));
  if (index < attackLength) return index / attackLength;
  if (index > length - releaseLength) return Math.max(0, (length - index) / releaseLength);
  return 1;
}

function makeBuffer(sampleRate: number, secondsLong: number): Float32Array {
  return new Float32Array(Math.floor(sampleRate * secondsLong));
}

function seconds(sampleRate: number, value: number): number {
  return Math.floor(sampleRate * value);
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
