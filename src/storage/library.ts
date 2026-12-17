import type { AcousticFeatures } from "../audio/features.ts";
import { applyFeedback, emptyCalibration, resizeCalibration, shouldLearnFromFeedback, type DogCalibration } from "../classify/feedback.ts";
import type { DogSize } from "../classify/sizeCalibration.ts";
import type { BarkMood, Breakdown, ClassificationResult } from "../classify/types.ts";

export interface Dog {
  id: string;
  name: string;
  breed: string;
  size: DogSize;
  photoId: string | null;
  createdAt: number;
  calibration: DogCalibration;
}

export interface ScanFeedback {
  kind: "spot-on" | "correction";
  mood?: BarkMood;
}

export interface Scan {
  id: string;
  dogId: string;
  timestamp: number;
  mood: BarkMood;
  confidence: number;
  title: string;
  line: string;
  reason: string;
  breakdown: Breakdown;
  features: AcousticFeatures;
  demo: boolean;
  audioId: string | null;
  feedback: ScanFeedback | null;
}

export interface LibraryState {
  version: 1;
  activeDogId: string | null;
  dogs: Dog[];
  scans: Scan[];
}

export interface DogDraft {
  id?: string;
  name: string;
  breed: string;
  size: DogSize;
  photoId: string | null;
}

export interface StoredScan {
  result: ClassificationResult;
  features: AcousticFeatures;
  demo: boolean;
  audioId: string | null;
}

const MAX_SCANS = 40;

export function emptyLibrary(): LibraryState {
  return { version: 1, activeDogId: null, dogs: [], scans: [] };
}

export function createDog(draft: DogDraft): Dog {
  const size = draft.size;
  return {
    id: draft.id ?? crypto.randomUUID(),
    name: draft.name.trim() || "My dog",
    breed: draft.breed.trim(),
    size,
    photoId: draft.photoId,
    createdAt: Date.now(),
    calibration: emptyCalibration(size),
  };
}

export function upsertDog(state: LibraryState, dog: Dog): LibraryState {
  const existing = state.dogs.some((item) => item.id === dog.id);
  const dogs = existing ? state.dogs.map((item) => (item.id === dog.id ? dog : item)) : [dog, ...state.dogs];
  return { ...state, dogs, activeDogId: dog.id };
}

export function removeDog(state: LibraryState, dogId: string): { state: LibraryState; blobIds: string[] } {
  const dog = state.dogs.find((item) => item.id === dogId);
  const removed = state.scans.filter((scan) => scan.dogId === dogId);
  const blobIds = [
    ...(dog?.photoId ? [dog.photoId] : []),
    ...removed.map((scan) => scan.audioId).filter((id): id is string => Boolean(id)),
  ];
  const dogs = state.dogs.filter((item) => item.id !== dogId);
  const activeDogId = state.activeDogId === dogId ? (dogs[0]?.id ?? null) : state.activeDogId;
  return {
    state: {
      ...state,
      dogs,
      activeDogId,
      scans: state.scans.filter((scan) => scan.dogId !== dogId),
    },
    blobIds,
  };
}

export function withActiveDog(state: LibraryState): { state: LibraryState; dog: Dog } {
  const current = state.dogs.find((dog) => dog.id === state.activeDogId) ?? state.dogs[0];
  if (current) return { state: { ...state, activeDogId: current.id }, dog: current };
  const dog = createDog({ name: "My dog", breed: "", size: "medium", photoId: null });
  return { state: upsertDog(state, dog), dog };
}

export function addScan(
  state: LibraryState,
  dogId: string,
  stored: StoredScan,
): { state: LibraryState; removedAudioIds: string[] } {
  const scan: Scan = {
    id: crypto.randomUUID(),
    dogId,
    timestamp: Date.now(),
    mood: stored.result.mood,
    confidence: stored.result.confidence,
    title: stored.result.title,
    line: stored.result.line,
    reason: stored.result.reason,
    breakdown: stored.result.breakdown,
    features: stored.features,
    demo: stored.demo,
    audioId: stored.audioId,
    feedback: null,
  };
  const mine = [scan, ...state.scans.filter((item) => item.dogId === dogId)];
  const dropped = mine.slice(MAX_SCANS);
  const kept = mine.slice(0, MAX_SCANS);
  const others = state.scans.filter((item) => item.dogId !== dogId);
  return {
    state: { ...state, scans: [...kept, ...others] },
    removedAudioIds: dropped.map((item) => item.audioId).filter((id): id is string => Boolean(id)),
  };
}

export function giveFeedback(state: LibraryState, scanId: string, choice: BarkMood | "spot-on"): LibraryState {
  const scan = state.scans.find((item) => item.id === scanId);
  if (!scan || scan.feedback) return state;
  const actual = choice === "spot-on" ? scan.mood : choice;
  const feedback: ScanFeedback =
    choice === "spot-on" || actual === scan.mood ? { kind: "spot-on" } : { kind: "correction", mood: actual };
  const dogs = shouldLearnFromFeedback(scan.demo)
    ? state.dogs.map((dog) =>
        dog.id === scan.dogId
          ? { ...dog, calibration: applyFeedback(dog.calibration, scan.features, scan.mood, actual) }
          : dog,
      )
    : state.dogs;
  return {
    ...state,
    dogs,
    scans: state.scans.map((item) => (item.id === scanId ? { ...item, feedback } : item)),
  };
}

export function changeDogSize(dog: Dog, size: DogSize): Dog {
  if (dog.size === size) return dog;
  return { ...dog, size, calibration: resizeCalibration(dog.calibration, size) };
}
