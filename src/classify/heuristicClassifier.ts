import type { AcousticFeatures } from "../audio/features.ts";
import { describeFeatures } from "./breakdown.ts";
import { centroidSimilarity, toVector, type DogCalibration } from "./feedback.ts";
import { MOOD_COPY, translationFor } from "./moods.ts";
import { pitchRatio } from "./sizeCalibration.ts";
import {
  BARK_MOODS,
  type BarkClassifier,
  type BarkMood,
  type ClassificationResult,
} from "./types.ts";

const PITCH_TRUST = 0.45;
const RULE_WEIGHT = 0.72;
const MEMORY_WEIGHT = 0.28;

/**
 * v1 guesser. Scores are hand-tuned acoustic clues, then blended with any
 * per-dog centroids learned from "Spot on" / "Actually it was…".
 */
export class HeuristicBarkClassifier implements BarkClassifier {
  classify(features: AcousticFeatures, calibration: DogCalibration): ClassificationResult {
    const view = scoredView(features, calibration.size);
    const rules = ruleScores(view);
    const scores = blendMemory(rules, features, calibration);
    const ranked = [...BARK_MOODS].sort((a, b) => scores[b] - scores[a]);
    const mood = ranked[0];
    const runnerUp = ranked[1];
    const confidence = confidenceFromScores(scores);
    const copy = MOOD_COPY[mood];
    const close = confidence < 0.7;
    return {
      mood,
      confidence,
      scores,
      title: copy.title,
      line: translationFor(mood, features),
      reason: close ? `${copy.reason} Could also be ${MOOD_COPY[runnerUp].title}.` : copy.reason,
      breakdown: describeFeatures(features, calibration.size),
      runnerUp: close ? runnerUp : null,
    };
  }
}

interface ScoredView {
  pitchRatio: number;
  cadence: number;
  bursts: number;
  meanBurstMs: number;
  durationMs: number;
  loudnessDb: number;
  harmonicity: number;
  harshness: number;
  pitchRangeHz: number;
}

function scoredView(features: AcousticFeatures, size: DogCalibration["size"]): ScoredView {
  const trusted = features.pitchConfidence >= PITCH_TRUST && features.pitchHz > 0;
  return {
    pitchRatio: trusted ? pitchRatio(features.pitchHz, size) : 1,
    cadence: features.cadencePerSec,
    bursts: features.burstCount,
    meanBurstMs: features.meanBurstMs,
    durationMs: features.durationMs,
    loudnessDb: features.loudnessDb,
    harmonicity: features.harmonicity,
    harshness: features.harshness,
    pitchRangeHz: trusted ? features.pitchRangeHz : 0,
  };
}

export function ruleScores(view: ScoredView): Record<BarkMood, number> {
  const many = view.bursts >= 3 ? 1 : view.bursts / 3;
  const few = view.bursts <= 2 ? 1 : view.bursts === 3 ? 0.35 : 0;
  const pitchFit = bell(view.pitchRatio, 1.05, 0.5);
  const alertBody =
    0.3 * ramp(view.cadence, 2.2, 5) * many +
    0.24 * ramp(view.harshness, 0.45, 0.85) +
    0.18 * ramp(view.loudnessDb, -28, -8) +
    0.16 * (1 - ramp(view.meanBurstMs, 80, 280)) +
    0.12 * (1 - ramp(view.harmonicity, 0.35, 0.8));

  return {
    alert: alertBody * (0.4 + 0.6 * pitchFit),
    playful:
      0.3 * ramp(view.pitchRangeHz, 80, 350) +
      0.2 * ramp(view.pitchRatio, 1.1, 1.9) +
      0.16 * ramp(view.harmonicity, 0.4, 0.8) +
      0.16 * bell(view.cadence, 2.6, 1.6) * (view.bursts >= 3 ? 1 : 0.35) +
      0.18 * (1 - ramp(view.harshness, 0.3, 0.75)),
    attention:
      (0.34 * few +
        0.22 * (1 - ramp(view.cadence, 0.8, 2.8)) +
        0.16 * bell(view.pitchRatio, 1, 0.45) +
        0.14 * (1 - ramp(view.harshness, 0.28, 0.7)) +
        0.14 * bell(view.meanBurstMs, 210, 130)) *
      (view.bursts <= 1 && view.durationMs > 600 ? 0.45 : 1),
    anxious:
      0.3 * ramp(view.pitchRatio, 1.4, 2.3) +
      0.28 * ramp(view.harshness, 0.5, 0.9) +
      0.22 * ramp(view.cadence, 3.2, 7) * many +
      0.1 * ramp(view.loudnessDb, -24, -8) +
      0.1 * (1 - ramp(view.harmonicity, 0.35, 0.85)),
    lonely:
      0.3 * ramp(view.harmonicity, 0.55, 0.92) +
      0.24 * (1 - ramp(view.harshness, 0.12, 0.5)) +
      0.22 * ramp(view.durationMs, 450, 1100) * (view.bursts <= 2 ? 1 : 0.25) +
      0.14 * (1 - ramp(view.loudnessDb, -34, -16)) +
      0.1 * (1 - ramp(view.cadence, 0.4, 2.4)),
  };
}

function blendMemory(
  rules: Record<BarkMood, number>,
  features: AcousticFeatures,
  calibration: DogCalibration,
): Record<BarkMood, number> {
  const vector = toVector(features, calibration.size);
  const scores = { ...rules };
  for (const mood of BARK_MOODS) {
    const centroid = calibration.centroids[mood];
    if (!centroid || centroid.count < 1) continue;
    const memory = centroidSimilarity(vector, centroid.mean);
    scores[mood] = RULE_WEIGHT * rules[mood] + MEMORY_WEIGHT * memory;
  }
  return scores;
}

/** Close calls sit near 55%. A wide gap tops out at 90%. */
export function confidenceFromScores(scores: Record<BarkMood, number>): number {
  const ranked = Object.values(scores).sort((a, b) => b - a);
  const margin = (ranked[0] ?? 0) - (ranked[1] ?? 0);
  return Math.min(0.9, 0.55 + Math.min(margin / 0.5, 1) * 0.35);
}

function ramp(value: number, low: number, high: number): number {
  if (high === low) return value >= high ? 1 : 0;
  return clamp01((value - low) / (high - low));
}

function bell(value: number, center: number, width: number): number {
  const delta = (value - center) / width;
  return Math.exp(-delta * delta);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
