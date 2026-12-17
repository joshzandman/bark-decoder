import { detectBursts } from "./bursts.ts";
import { copySamples } from "./samples.ts";

/**
 * Turns a live microphone stream into one phrase.
 * A phrase ends after ~700ms of quiet, or once it has run for ~3 seconds.
 */
export class PhraseAssembler {
  private buffer = new Float32Array(0);
  private readonly sampleRate: number;

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
  }

  push(chunk: Float32Array): Float32Array | null {
    this.buffer = concat(this.buffer, chunk);
    const max = Math.floor(this.sampleRate * 4);
    if (this.buffer.length > max) this.buffer = copySamples(this.buffer.subarray(this.buffer.length - max));

    const bursts = detectBursts(this.buffer, this.sampleRate, { minRms: 0.045 });
    if (bursts.length === 0) return null;

    const first = bursts[0];
    const last = bursts[bursts.length - 1];
    const silence = this.buffer.length - last.end;
    const span = last.end - first.start;
    const ready = silence > this.sampleRate * 0.7 || span > this.sampleRate * 3;
    if (!ready) return null;

    const from = Math.max(0, first.start - Math.floor(this.sampleRate * 0.08));
    const to = Math.min(this.buffer.length, last.end + Math.floor(this.sampleRate * 0.12));
    const slice = copySamples(this.buffer.subarray(from, to));
    this.buffer = copySamples(this.buffer.subarray(to));
    return slice;
  }
}

function concat(left: Float32Array, right: Float32Array) {
  const next = new Float32Array(left.length + right.length);
  next.set(left, 0);
  next.set(right, left.length);
  return next;
}
