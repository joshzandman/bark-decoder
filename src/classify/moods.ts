import type { BarkMood } from "./types.ts";

export interface MoodCopy {
  title: string;
  lines: readonly string[];
  reason: string;
}

export const MOOD_COPY: Record<BarkMood, MoodCopy> = {
  alert: {
    title: "Alert / Territorial",
    lines: [
      "Somebody is on my property and I already filed the complaint.",
      "Doorbell. I don't make the rules. I am the rules.",
      "I heard a crime. It might have been a leaf, but I responded professionally.",
      "Everyone stay calm. I will be loud enough for all of us.",
    ],
    reason: "Short, loud, and steady.",
  },
  playful: {
    title: "Playful / Excited",
    lines: [
      "I invented a game. The rule is that you chase me.",
      "Ball. Or a sock. I am flexible. You are slow.",
      "My zoomies called a meeting and you are the agenda.",
      "I have a toy. You have legs. Let's combine them.",
    ],
    reason: "The pitch jumps around like a play bow.",
  },
  attention: {
    title: "Seeking Attention / Begging",
    lines: [
      "You have hands. I have noticed. The treat jar has also noticed.",
      "This is my hourly reminder that I exist, and that dinner exists.",
      "I sat down. That was my entire argument, and it is airtight.",
      "Eye contact has been established. Snacks are the logical next step.",
    ],
    reason: "A couple of clear barks, then a pause.",
  },
  anxious: {
    title: "Anxious / Stressed",
    lines: [
      "I am fine. I am also monitoring the apocalypse.",
      "Everything is happening and I would like fewer things to happen.",
      "The vacuum and I are not in talks.",
      "I have identified a threat. It is the room. The room is suspicious.",
    ],
    reason: "High, harsh, and rushed.",
  },
  lonely: {
    title: "Lonely / Whining",
    lines: [
      "You left, so I started a ballad. It has too many verses.",
      "I saved you a spot. It is the whole couch, plus my feelings.",
      "Come back. I counted the minutes. There were too many.",
      "The house is quieter without you, and I am taking that personally.",
    ],
    reason: "Soft and tonal, held out like a whine.",
  },
};

/** Same bark, same sentence. A different pitch or length can land on another line in the pool. */
export function translationFor(
  mood: BarkMood,
  features: { pitchHz: number; cadencePerSec: number; durationMs: number },
): string {
  const lines = MOOD_COPY[mood].lines;
  const index = Math.abs(lineHash(features)) % lines.length;
  return lines[index];
}

function lineHash(features: { pitchHz: number; cadencePerSec: number; durationMs: number }): number {
  const raw =
    Math.round(features.pitchHz) * 13 +
    Math.round(features.cadencePerSec * 10) * 17 +
    Math.round(features.durationMs);
  let hash = raw | 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return hash ^ (hash >>> 16);
}
