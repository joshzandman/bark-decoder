import type { AcousticFeatures } from "../audio/features.ts";
import type { Breakdown } from "./types.ts";
import { pitchRatio, pitchWord, type DogSize } from "./sizeCalibration.ts";

const PITCH_TRUST = 0.45;

export function describeFeatures(features: AcousticFeatures, size: DogSize): Breakdown {
  return {
    pitch: pitchChip(features, size),
    energy: energyChip(features.loudnessDb),
    tempo: tempoChip(features),
    tone: toneChip(features),
  };
}

function pitchChip(features: AcousticFeatures, size: DogSize): string {
  if (features.pitchConfidence < PITCH_TRUST || features.pitchHz <= 0) {
    return "Rough · hard to pin a note";
  }
  const ratio = pitchRatio(features.pitchHz, size);
  const word = pitchWord(ratio);
  const hz = Math.round(features.pitchHz);
  if (word === "Typical") return `Typical for a ${size} dog · ${hz} Hz`;
  return `${word} for a ${size} dog · ${hz} Hz`;
}

function energyChip(loudnessDb: number): string {
  if (loudnessDb < -20) return "Soft";
  if (loudnessDb < -12) return "Moderate";
  return "Loud";
}

function tempoChip(features: AcousticFeatures): string {
  if (features.burstCount <= 1) {
    return features.durationMs > 500 ? "Held · one long sound" : "A single bark";
  }
  const rate = features.cadencePerSec;
  const rounded = rate >= 3 ? String(Math.round(rate)) : rate.toFixed(1);
  if (rate < 1.6) return `Slow · about ${rounded} a second`;
  if (rate < 3) return `Steady · about ${rounded} a second`;
  return `Fast · about ${rounded} a second`;
}

function toneChip(features: AcousticFeatures): string {
  if (features.harmonicity > 0.72 && features.harshness < 0.35) return "Whiny and tonal";
  if (features.harshness >= 0.58) return "Harsh";
  if (features.harmonicity >= 0.55) return "Clear";
  return "Mixed";
}
