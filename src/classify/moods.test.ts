import { describe, expect, it } from "vitest";
import { voiceFile } from "../audio/voiceClips.ts";
import { BARK_MOODS } from "./types.ts";
import { MOOD_COPY, translationFor } from "./moods.ts";

describe("translation lines", () => {
  it("keeps every mood inside its own pool", () => {
    for (const mood of BARK_MOODS) {
      const line = translationFor(mood, { pitchHz: 440, cadencePerSec: 2, durationMs: 800 });
      expect(MOOD_COPY[mood].lines).toContain(line);
    }
  });

  it("says the same line for the same bark", () => {
    const features = { pitchHz: 610, cadencePerSec: 0, durationMs: 1140 };
    expect(translationFor("lonely", features)).toBe(translationFor("lonely", features));
  });

  it("has a recording for every line", () => {
    for (const mood of BARK_MOODS) {
      MOOD_COPY[mood].lines.forEach((line, index) => {
        expect(voiceFile(line)).toBe(`${mood}-${index}.mp3`);
      });
    }
  });

  it("can say a different line when the bark changes", () => {
    const first = translationFor("alert", { pitchHz: 200, cadencePerSec: 4, durationMs: 900 });
    const lines = new Set([first]);
    for (let pitch = 220; pitch < 900; pitch += 17) {
      lines.add(translationFor("alert", { pitchHz: pitch, cadencePerSec: 4, durationMs: 900 }));
    }
    expect(lines.size).toBeGreaterThan(1);
  });
});
