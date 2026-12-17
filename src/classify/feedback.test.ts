import { describe, expect, it } from "vitest";
import type { AcousticFeatures } from "../audio/features.ts";
import {
  applyFeedback,
  emptyCalibration,
  shouldLearnFromFeedback,
  toVector,
  vectorDistance,
  type CalVector,
} from "./feedback.ts";
import { HeuristicBarkClassifier } from "./heuristicClassifier.ts";

const classifier = new HeuristicBarkClassifier();

describe("feedback calibration", () => {
  it("pulls a centroid toward the clip on Spot on", () => {
    const features = clip();
    const vector = toVector(features, "medium");
    const far: CalVector = { ...vector, pitchRatio: vector.pitchRatio + 1.2, harshness: clamp01(vector.harshness - 0.4) };
    const calibration = emptyCalibration("medium");
    calibration.centroids.alert = { mean: far, count: 2 };
    const next = applyFeedback(calibration, features, "alert", "alert");
    const centroid = next.centroids.alert;
    expect(centroid).toBeDefined();
    expect(vectorDistance(vector, centroid!.mean)).toBeLessThan(vectorDistance(vector, far));
  });

  it("raises the corrected mood on a later guess", () => {
    const features = clip();
    const before = classifier.classify(features, emptyCalibration("medium"));
    const corrected = applyFeedback(emptyCalibration("medium"), features, before.mood, "anxious");
    const after = classifier.classify(features, corrected);
    expect(after.scores.anxious).toBeGreaterThan(before.scores.anxious);
  });

  it("does not learn from demo clips", () => {
    expect(shouldLearnFromFeedback(true)).toBe(false);
    expect(shouldLearnFromFeedback(false)).toBe(true);
  });
});

function clip(): AcousticFeatures {
  return {
    pitchHz: 480,
    pitchConfidence: 0.8,
    pitchRangeHz: 20,
    cadencePerSec: 4,
    burstCount: 5,
    meanBurstMs: 90,
    durationMs: 1100,
    loudnessDb: -12,
    harmonicity: 0.25,
    harshness: 0.78,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
