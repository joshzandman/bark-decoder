import type { BarkMood } from "./types.ts";

export interface MoodCopy {
  title: string;
  line: string;
  reason: string;
}

export const MOOD_COPY: Record<BarkMood, MoodCopy> = {
  alert: {
    title: "Alert / Territorial",
    line: "Someone's at the door or in the yard.",
    reason: "Short, loud, and steady.",
  },
  playful: {
    title: "Playful / Excited",
    line: "Let's play!",
    reason: "The pitch jumps around like a play bow.",
  },
  attention: {
    title: "Seeking Attention / Begging",
    line: "Hey, look at me / food / go outside.",
    reason: "A couple of clear barks, then a pause.",
  },
  anxious: {
    title: "Anxious / Stressed",
    line: "I'm uneasy or overwhelmed.",
    reason: "High, harsh, and rushed.",
  },
  lonely: {
    title: "Lonely / Whining",
    line: "I miss you / need comfort.",
    reason: "Soft and tonal, held out like a whine.",
  },
};
