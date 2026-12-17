import { describe, expect, it } from "vitest";
import { extractFeatures } from "./features.ts";

const RATE = 16000;

describe("extractFeatures", () => {
  it("measures a 440 Hz sine", () => {
    const features = extractFeatures(sine(440, 0.5, 0.4), RATE);
    expect(features.pitchHz).toBeGreaterThan(430);
    expect(features.pitchHz).toBeLessThan(450);
    expect(features.harmonicity).toBeGreaterThan(0.8);
    expect(features.harshness).toBeLessThan(0.35);
  });

  it("hears noise as harsher and less tonal than a sine", () => {
    const tone = extractFeatures(sine(440, 0.4, 0.4), RATE);
    const noise = extractFeatures(whiteNoise(0.4, 0.4, 7), RATE);
    expect(tone.harmonicity).toBeGreaterThan(noise.harmonicity);
    expect(noise.harshness).toBeGreaterThan(tone.harshness);
  });

  it("reads two bursts 250 ms apart as about 4 a second", () => {
    const features = extractFeatures(twoBursts(), RATE);
    expect(features.burstCount).toBe(2);
    expect(features.cadencePerSec).toBeGreaterThan(3.4);
    expect(features.cadencePerSec).toBeLessThan(4.6);
  });

  it("ranks a loud clip above a quiet one", () => {
    const loud = extractFeatures(sine(300, 0.3, 0.6), RATE);
    const quiet = extractFeatures(sine(300, 0.3, 0.08), RATE);
    expect(loud.loudnessDb).toBeGreaterThan(quiet.loudnessDb);
  });
});

function sine(freq: number, seconds: number, amplitude: number): Float32Array {
  const length = Math.floor(RATE * seconds);
  const buffer = new Float32Array(length);
  for (let index = 0; index < length; index++) {
    buffer[index] = Math.sin((2 * Math.PI * freq * index) / RATE) * amplitude;
  }
  return buffer;
}

function whiteNoise(seconds: number, amplitude: number, seed: number): Float32Array {
  let state = seed >>> 0;
  const length = Math.floor(RATE * seconds);
  const buffer = new Float32Array(length);
  for (let index = 0; index < length; index++) {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const random = ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    buffer[index] = (random * 2 - 1) * amplitude;
  }
  return buffer;
}

function twoBursts(): Float32Array {
  const buffer = new Float32Array(Math.floor(RATE * 0.7));
  writeBurst(buffer, 0.05, 0.08);
  writeBurst(buffer, 0.3, 0.08);
  return buffer;
}

function writeBurst(buffer: Float32Array, startSec: number, lengthSec: number): void {
  const start = Math.floor(RATE * startSec);
  const length = Math.floor(RATE * lengthSec);
  for (let index = 0; index < length; index++) {
    buffer[start + index] = Math.sin((2 * Math.PI * 500 * index) / RATE) * 0.5;
  }
}
