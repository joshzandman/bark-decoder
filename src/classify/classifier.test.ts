import { describe, expect, it } from "vitest";
import { extractFeatures, type AcousticFeatures } from "../audio/features.ts";
import { DEMO_BARKS, synthesizeDemo } from "../audio/synthesize.ts";
import { confidenceFromScores, HeuristicBarkClassifier } from "./heuristicClassifier.ts";
import { emptyCalibration } from "./feedback.ts";
const RATE = 16000;
const classifier = new HeuristicBarkClassifier();

describe("heuristic classifier", () => {
  it("labels each demo bark", () => {
    for (const demo of DEMO_BARKS) {
      const features = extractFeatures(synthesizeDemo(demo.id, RATE), RATE);
      const result = classifier.classify(features, emptyCalibration("medium"));
      expect(result.mood, `${demo.id} ${JSON.stringify({ features, scores: result.scores })}`).toBe(demo.expected);
    }
  });

  it("labels a high, harsh, fast bark as anxious", () => {
    const result = classifier.classify(anxiousFeatures(), emptyCalibration("medium"));
    expect(result.mood, JSON.stringify(result.scores)).toBe("anxious");
  });

  it("keeps a near-tie under 70% confidence", () => {
    const confidence = confidenceFromScores({
      alert: 0.7,
      playful: 0.66,
      attention: 0.2,
      anxious: 0.2,
      lonely: 0.1,
    });
    expect(confidence).toBeLessThan(0.7);
    expect(confidence).toBeGreaterThanOrEqual(0.55);
  });
});

function anxiousFeatures(): AcousticFeatures {
  return {
    pitchHz: 980,
    pitchConfidence: 0.72,
    pitchRangeHz: 40,
    cadencePerSec: 5.5,
    burstCount: 6,
    meanBurstMs: 60,
    durationMs: 1100,
    loudnessDb: -11,
    harmonicity: 0.2,
    harshness: 0.84,
  };
}
