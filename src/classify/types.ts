import type { AcousticFeatures } from "../audio/features.ts";
import type { DogCalibration } from "./feedback.ts";

export type BarkMood = "alert" | "playful" | "attention" | "anxious" | "lonely";

export const BARK_MOODS: BarkMood[] = ["alert", "playful", "attention", "anxious", "lonely"];

export interface Breakdown {
  pitch: string;
  energy: string;
  tempo: string;
  tone: string;
}

export interface ClassificationResult {
  mood: BarkMood;
  confidence: number;
  scores: Record<BarkMood, number>;
  title: string;
  line: string;
  reason: string;
  breakdown: Breakdown;
  runnerUp: BarkMood | null;
}

/**
 * Swap point for v2. The UI talks only to this interface.
 * `heuristic` is the v1 acoustic guesser. `onnx` is reserved for an
 * in-browser ONNX Runtime Web or TF.js model.
 */
export interface BarkClassifier {
  classify(features: AcousticFeatures, calibration: DogCalibration): ClassificationResult;
}
