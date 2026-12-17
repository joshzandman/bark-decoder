import { describe, expect, it } from "vitest";
import { pitchRatio, pitchWord } from "./sizeCalibration.ts";

describe("size calibration", () => {
  it("treats 700 Hz as typical for a small dog and high for a large dog", () => {
    const small = pitchRatio(700, "small");
    const large = pitchRatio(700, "large");
    expect(small).toBeCloseTo(1, 5);
    expect(large).toBeGreaterThan(small);
    expect(pitchWord(small)).toBe("Typical");
    expect(pitchWord(large)).toBe("High");
  });
});
