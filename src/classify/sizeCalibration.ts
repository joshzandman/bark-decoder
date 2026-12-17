export type DogSize = "small" | "medium" | "large";

export const DOG_SIZES: DogSize[] = ["small", "medium", "large"];

/** Expected bark fundamental, in Hz, used only to judge "high for this dog". */
export const PITCH_BASELINE: Record<DogSize, number> = {
  small: 700,
  medium: 400,
  large: 220,
};

export type PitchWord = "Low" | "Typical" | "High";

export function pitchRatio(pitchHz: number, size: DogSize): number {
  return pitchHz / PITCH_BASELINE[size];
}

export function pitchWord(ratio: number): PitchWord {
  if (ratio < 0.75) return "Low";
  if (ratio > 1.35) return "High";
  return "Typical";
}

export function sizeLabel(size: DogSize): string {
  if (size === "small") return "Small";
  if (size === "large") return "Large";
  return "Medium";
}
