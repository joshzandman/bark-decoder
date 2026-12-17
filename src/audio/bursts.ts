export interface Burst {
  start: number;
  end: number;
}

export interface BurstOptions {
  /** Absolute RMS floor. Live capture uses a higher gate than clean demo clips. */
  minRms?: number;
}

/** Split a phrase into bark bursts from its energy envelope. */
export function detectBursts(
  samples: Float32Array,
  sampleRate: number,
  options: BurstOptions = {},
): Burst[] {
  const minRms = options.minRms ?? 0.02;
  const frame = Math.max(1, Math.round(sampleRate * 0.02));
  const rms: number[] = [];
  for (let index = 0; index + frame <= samples.length; index += frame) {
    rms.push(frameRms(samples, index, frame));
  }
  if (rms.length === 0) return [];

  const sorted = [...rms].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.2)] ?? 0;
  const peak = sorted[sorted.length - 1] ?? 0;
  let threshold = Math.max(minRms, floor * 2.4);
  if (threshold > peak * 0.55) threshold = Math.max(minRms, peak * 0.35);
  if (peak < threshold) return [];

  const hangFrames = 3;
  const minFrames = 2;
  const bursts: Burst[] = [];
  let active = false;
  let startFrame = 0;
  let quiet = 0;
  let lastLoud = 0;

  for (let index = 0; index < rms.length; index++) {
    if (rms[index] >= threshold) {
      if (!active) {
        active = true;
        startFrame = index;
      }
      quiet = 0;
      lastLoud = index;
    } else if (active) {
      quiet += 1;
      if (quiet >= hangFrames) {
        pushBurst(bursts, startFrame, lastLoud, frame, minFrames, samples.length);
        active = false;
      }
    }
  }
  if (active) pushBurst(bursts, startFrame, lastLoud, frame, minFrames, samples.length);
  return bursts;
}

function pushBurst(
  bursts: Burst[],
  startFrame: number,
  endFrame: number,
  frame: number,
  minFrames: number,
  sampleCount: number,
): void {
  if (endFrame - startFrame + 1 < minFrames) return;
  bursts.push({
    start: Math.min(sampleCount, startFrame * frame),
    end: Math.min(sampleCount, (endFrame + 1) * frame),
  });
}

export function frameRms(samples: Float32Array, start: number, length: number): number {
  let sum = 0;
  const end = Math.min(samples.length, start + length);
  const count = Math.max(1, end - start);
  for (let index = start; index < end; index++) sum += samples[index] * samples[index];
  return Math.sqrt(sum / count);
}
