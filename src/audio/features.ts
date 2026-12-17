import { detectBursts } from "./bursts.ts";
import { estimatePitch } from "./pitch.ts";

export interface AcousticFeatures {
  pitchHz: number;
  pitchConfidence: number;
  pitchRangeHz: number;
  cadencePerSec: number;
  burstCount: number;
  meanBurstMs: number;
  durationMs: number;
  loudnessDb: number;
  /** 0–1. High means a clear tone. */
  harmonicity: number;
  /** 0–1. High means noisy and bright. */
  harshness: number;
}

const PITCH_TRUST = 0.45;

/** Measure one phrase. Burst times come from the energy envelope inside the clip. */
export function extractFeatures(samples: Float32Array, sampleRate: number): AcousticFeatures {
  const bursts = detectBursts(samples, sampleRate);
  const regions = bursts.length > 0 ? bursts : [{ start: 0, end: samples.length }];

  const pitches: { hz: number; confidence: number; weight: number }[] = [];
  let harmonicSum = 0;
  let harshSum = 0;
  let weightSum = 0;
  let activeEnergy = 0;
  let activeCount = 0;
  let burstMs = 0;

  for (const burst of regions) {
    const slice = samples.subarray(burst.start, burst.end);
    const weight = Math.max(1, slice.length);
    const pitch = estimatePitch(slice, sampleRate);
    pitches.push({ hz: pitch.hz, confidence: pitch.confidence, weight });
    harmonicSum += pitch.confidence * weight;
    harshSum += harshnessOf(slice) * weight;
    weightSum += weight;
    for (let index = 0; index < slice.length; index++) activeEnergy += slice[index] * slice[index];
    activeCount += slice.length;
    burstMs += ((burst.end - burst.start) / sampleRate) * 1000;
  }

  const trusted = pitches.filter((pitch) => pitch.confidence >= PITCH_TRUST && pitch.hz > 0);
  let pitchHz = 0;
  let pitchRangeHz = 0;
  if (trusted.length > 0) {
    let weighted = 0;
    let weights = 0;
    let min = Infinity;
    let max = 0;
    for (const pitch of trusted) {
      weighted += pitch.hz * pitch.weight;
      weights += pitch.weight;
      min = Math.min(min, pitch.hz);
      max = Math.max(max, pitch.hz);
    }
    pitchHz = weighted / weights;
    pitchRangeHz = trusted.length > 1 ? max - min : 0;
  }

  const rms = Math.sqrt(activeEnergy / Math.max(1, activeCount));
  const first = regions[0];
  const last = regions[regions.length - 1];
  const spanSeconds = regions.length > 1 ? (last.start - first.start) / sampleRate : 0;

  return {
    pitchHz,
    pitchConfidence: weightSum === 0 ? 0 : harmonicSum / weightSum,
    pitchRangeHz,
    cadencePerSec: spanSeconds > 0 ? (regions.length - 1) / spanSeconds : 0,
    burstCount: bursts.length,
    meanBurstMs: bursts.length > 0 ? burstMs / bursts.length : (samples.length / sampleRate) * 1000,
    durationMs: bursts.length > 0 ? ((last.end - first.start) / sampleRate) * 1000 : (samples.length / sampleRate) * 1000,
    loudnessDb: 20 * Math.log10(Math.max(rms, 1e-8)),
    harmonicity: weightSum === 0 ? 0 : harmonicSum / weightSum,
    harshness: weightSum === 0 ? 0 : harshSum / weightSum,
  };
}

function harshnessOf(samples: Float32Array): number {
  if (samples.length < 32) return 0;
  const flatness = spectralFlatness(samples);
  const zcr = zeroCrossingRate(samples);
  return clamp01(0.72 * flatness + 0.28 * clamp01(zcr / 0.45));
}

function spectralFlatness(samples: Float32Array): number {
  const size = 256;
  const frame = new Float32Array(size);
  const start = Math.max(0, Math.floor((samples.length - size) / 2));
  for (let index = 0; index < size; index++) {
    const sample = samples[Math.min(samples.length - 1, start + index)] ?? 0;
    const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (size - 1));
    frame[index] = sample * window;
  }

  const bins = size / 2 - 1;
  let logSum = 0;
  let sum = 0;
  for (let bin = 1; bin < size / 2; bin++) {
    let real = 0;
    let imag = 0;
    for (let time = 0; time < size; time++) {
      const angle = (2 * Math.PI * bin * time) / size;
      real += frame[time] * Math.cos(angle);
      imag -= frame[time] * Math.sin(angle);
    }
    const magnitude = Math.hypot(real, imag) + 1e-12;
    logSum += Math.log(magnitude);
    sum += magnitude;
  }
  const geometric = Math.exp(logSum / bins);
  const arithmetic = sum / bins;
  return clamp01(geometric / arithmetic);
}

function zeroCrossingRate(samples: Float32Array): number {
  let crosses = 0;
  for (let index = 1; index < samples.length; index++) {
    const previous = samples[index - 1];
    const current = samples[index];
    if ((current >= 0 && previous < 0) || (current < 0 && previous >= 0)) crosses += 1;
  }
  return crosses / Math.max(1, samples.length - 1);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
