import type { AcousticFeatures } from "../audio/features.ts";
import type { BarkMood } from "./types.ts";
import { pitchRatio, type DogSize } from "./sizeCalibration.ts";

/** Feature snapshot the per-dog memory compares. Pitch is already size-adjusted. */
export interface CalVector {
  pitchRatio: number;
  cadencePerSec: number;
  burstCount: number;
  meanBurstMs: number;
  durationMs: number;
  loudnessDb: number;
  harmonicity: number;
  harshness: number;
  pitchRangeHz: number;
}

export interface MoodCentroid {
  mean: CalVector;
  count: number;
}

export interface DogCalibration {
  size: DogSize;
  centroids: Partial<Record<BarkMood, MoodCentroid>>;
}

const PITCH_TRUST = 0.45;
const ALPHA = 0.35;

const SCALE: CalVector = {
  pitchRatio: 0.8,
  cadencePerSec: 3,
  burstCount: 4,
  meanBurstMs: 250,
  durationMs: 800,
  loudnessDb: 12,
  harmonicity: 0.35,
  harshness: 0.35,
  pitchRangeHz: 250,
};

export function emptyCalibration(size: DogSize): DogCalibration {
  return { size, centroids: {} };
}

export function toVector(features: AcousticFeatures, size: DogSize): CalVector {
  const trusted = features.pitchConfidence >= PITCH_TRUST && features.pitchHz > 0;
  return {
    pitchRatio: trusted ? pitchRatio(features.pitchHz, size) : 1,
    cadencePerSec: features.cadencePerSec,
    burstCount: features.burstCount,
    meanBurstMs: features.meanBurstMs,
    durationMs: features.durationMs,
    loudnessDb: features.loudnessDb,
    harmonicity: features.harmonicity,
    harshness: features.harshness,
    pitchRangeHz: trusted ? features.pitchRangeHz : 0,
  };
}

/** 0–1. 1 means the clip sits on the learned centroid. */
export function centroidSimilarity(vector: CalVector, centroid: CalVector): number {
  return Math.exp(-vectorDistance(vector, centroid));
}

export function vectorDistance(a: CalVector, b: CalVector): number {
  const keys = Object.keys(SCALE) as (keyof CalVector)[];
  let sum = 0;
  for (const key of keys) {
    const delta = (a[key] - b[key]) / SCALE[key];
    sum += delta * delta;
  }
  return Math.sqrt(sum / keys.length);
}

/**
 * "Spot on" passes the predicted mood as actual.
 * A correction moves the corrected mood toward the clip and nudges the
 * wrong mood away when it already has a centroid.
 */
export function applyFeedback(
  calibration: DogCalibration,
  features: AcousticFeatures,
  predicted: BarkMood,
  actual: BarkMood,
): DogCalibration {
  const vector = toVector(features, calibration.size);
  const centroids: DogCalibration["centroids"] = { ...calibration.centroids };
  centroids[actual] = nudge(centroids[actual], vector, true);
  if (predicted !== actual && centroids[predicted]) {
    centroids[predicted] = nudge(centroids[predicted], vector, false);
  }
  return { size: calibration.size, centroids };
}

export function shouldLearnFromFeedback(demo: boolean): boolean {
  return !demo;
}

export function resizeCalibration(calibration: DogCalibration, size: DogSize): DogCalibration {
  if (calibration.size === size) return calibration;
  const factor = pitchBaselineFactor(calibration.size, size);
  const centroids: DogCalibration["centroids"] = {};
  for (const [mood, centroid] of Object.entries(calibration.centroids) as [BarkMood, MoodCentroid][]) {
    centroids[mood] = {
      count: centroid.count,
      mean: { ...centroid.mean, pitchRatio: centroid.mean.pitchRatio * factor },
    };
  }
  return { size, centroids };
}

function pitchBaselineFactor(from: DogSize, to: DogSize): number {
  const baselines = { small: 700, medium: 400, large: 220 };
  return baselines[from] / baselines[to];
}

function nudge(current: MoodCentroid | undefined, target: CalVector, toward: boolean): MoodCentroid {
  if (!current) return { mean: { ...target }, count: 1 };
  const amount = toward ? ALPHA : -ALPHA * 0.5;
  return {
    mean: lerp(current.mean, target, amount),
    count: current.count + 1,
  };
}

function lerp(from: CalVector, to: CalVector, amount: number): CalVector {
  const next = { ...from };
  for (const key of Object.keys(from) as (keyof CalVector)[]) {
    next[key] = from[key] + (to[key] - from[key]) * amount;
  }
  return next;
}
