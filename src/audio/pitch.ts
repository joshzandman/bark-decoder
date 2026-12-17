export interface PitchEstimate {
  hz: number;
  /** 0–1. A pure tone is near 1. Noise stays low. */
  confidence: number;
}

/**
 * YIN fundamental-frequency estimate.
 * Returns hz 0 when the clip is too short or too noisy to trust.
 */
export function estimatePitch(samples: Float32Array, sampleRate: number): PitchEstimate {
  const windowSize = Math.min(samples.length, Math.max(512, Math.floor(sampleRate * 0.06)));
  if (samples.length <= windowSize + 8) return yin(samples, sampleRate);

  const hop = Math.max(1, Math.floor(windowSize / 2));
  let best: PitchEstimate = { hz: 0, confidence: 0 };
  let weightedHz = 0;
  let weight = 0;
  for (let start = 0; start + windowSize <= samples.length; start += hop) {
    const estimate = yin(samples.subarray(start, start + windowSize), sampleRate);
    if (estimate.confidence > best.confidence) best = estimate;
    if (estimate.confidence >= 0.45 && estimate.hz > 0) {
      weightedHz += estimate.hz * estimate.confidence;
      weight += estimate.confidence;
    }
  }
  if (weight === 0) return best;
  return { hz: weightedHz / weight, confidence: best.confidence };
}

function yin(samples: Float32Array, sampleRate: number): PitchEstimate {
  const minHz = 80;
  const maxHz = 2000;
  const threshold = 0.18;
  const maxLag = Math.min(Math.floor(sampleRate / minHz), Math.floor(samples.length / 2) - 1);
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  if (maxLag <= minLag + 2 || samples.length < minLag * 4) {
    return { hz: 0, confidence: 0 };
  }

  const window = samples;
  const usableLag = Math.min(maxLag, Math.floor(window.length / 2) - 1);
  if (usableLag <= minLag + 2) return { hz: 0, confidence: 0 };

  const diff = new Float32Array(usableLag + 1);
  for (let lag = 1; lag <= usableLag; lag++) {
    let sum = 0;
    const length = window.length - lag;
    for (let i = 0; i < length; i++) {
      const delta = window[i] - window[i + lag];
      sum += delta * delta;
    }
    diff[lag] = sum;
  }

  const cmnd = new Float32Array(usableLag + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= usableLag; lag++) {
    running += diff[lag];
    cmnd[lag] = (diff[lag] * lag) / (running || 1);
  }

  let lag = -1;
  for (let i = minLag; i <= usableLag; i++) {
    if (cmnd[i] < threshold) {
      while (i + 1 <= usableLag && cmnd[i + 1] < cmnd[i]) i++;
      lag = i;
      break;
    }
  }
  if (lag < 0) {
    let best = minLag;
    for (let i = minLag + 1; i <= usableLag; i++) {
      if (cmnd[i] < cmnd[best]) best = i;
    }
    if (cmnd[best] > 0.5) return { hz: 0, confidence: 0 };
    lag = best;
  }

  const prev = cmnd[Math.max(0, lag - 1)];
  const next = cmnd[Math.min(usableLag, lag + 1)];
  const denom = prev + next - 2 * cmnd[lag];
  const shift = denom === 0 ? 0 : (prev - next) / (2 * denom);
  const refined = lag + shift;
  if (refined <= 0) return { hz: 0, confidence: 0 };
  return {
    hz: sampleRate / refined,
    confidence: clamp01(1 - cmnd[lag]),
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
