import { useEffect, useRef, useState } from "react";
import type { AcousticFeatures } from "../audio/features.ts";
import { encodeWav } from "../audio/wav.ts";
import type { DogSize } from "../classify/sizeCalibration.ts";
import type { BarkMood, ClassificationResult } from "../classify/types.ts";
import { deleteBlob, putBlob } from "../storage/db.ts";
import {
  addScan,
  changeDogSize,
  createDog,
  emptyLibrary,
  giveFeedback,
  removeDog,
  upsertDog,
  withActiveDog,
  type Dog,
  type LibraryState,
  type Scan,
} from "../storage/library.ts";

const STORAGE_KEY = "bark-decoder";

export interface DogInput {
  id?: string;
  name: string;
  breed: string;
  size: DogSize;
  photoBlob: Blob | null;
}

export interface RecordInput {
  features: AcousticFeatures;
  result: ClassificationResult;
  demo: boolean;
  samples: Float32Array;
  sampleRate: number;
}

export function useLibrary() {
  const [state, setState] = useState<LibraryState>(() => readLibrary());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const activeDog = state.dogs.find((dog) => dog.id === state.activeDogId) ?? null;

  async function saveDog(input: DogInput): Promise<void> {
    const existing = input.id ? stateRef.current.dogs.find((dog) => dog.id === input.id) : undefined;
    let photoId = existing?.photoId ?? null;
    if (input.photoBlob) {
      photoId = photoId ?? crypto.randomUUID();
      await putBlob(photoId, input.photoBlob);
    }
    if (existing) {
      const next = changeDogSize(
        { ...existing, name: input.name.trim() || existing.name, breed: input.breed.trim(), photoId },
        input.size,
      );
      setState((current) => upsertDog(current, next));
      return;
    }
    const dog = createDog({ name: input.name, breed: input.breed, size: input.size, photoId });
    setState((current) => upsertDog(current, dog));
  }

  async function deleteDog(id: string): Promise<void> {
    const removed = removeDog(stateRef.current, id);
    await Promise.all(removed.blobIds.map((blobId) => deleteBlob(blobId)));
    setState(removed.state);
  }

  async function record(input: RecordInput): Promise<Scan> {
    const audioId = crypto.randomUUID();
    await putBlob(audioId, encodeWav(input.samples, input.sampleRate));
    const ensured = withActiveDog(stateRef.current);
    const added = addScan(ensured.state, ensured.dog.id, {
      result: input.result,
      features: input.features,
      demo: input.demo,
      audioId,
    });
    const created = added.state.scans.find((scan) => scan.audioId === audioId);
    if (!created) throw new Error("Scan was not saved.");
    stateRef.current = added.state;
    setState(added.state);
    await Promise.all(added.removedAudioIds.map((idToDrop) => deleteBlob(idToDrop)));
    return created;
  }

  function respond(scanId: string, choice: BarkMood | "spot-on"): void {
    setState((current) => giveFeedback(current, scanId, choice));
  }

  function selectDog(id: string): void {
    setState((current) => ({ ...current, activeDogId: id }));
  }

  return {
    dogs: state.dogs,
    scans: state.scans,
    activeDog,
    saveDog,
    deleteDog,
    record,
    respond,
    selectDog,
  };
}

export type LibraryApi = ReturnType<typeof useLibrary>;

function readLibrary(): LibraryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyLibrary();
    const parsed = JSON.parse(raw) as LibraryState;
    if (parsed.version !== 1 || !Array.isArray(parsed.dogs) || !Array.isArray(parsed.scans)) return emptyLibrary();
    return parsed;
  } catch {
    return emptyLibrary();
  }
}

export type { Dog, Scan };
