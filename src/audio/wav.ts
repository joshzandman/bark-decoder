/** 16-bit mono WAV. Clips longer than 2.5s are trimmed. Higher rates are stored at 16 kHz. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const capped = samples.length > sampleRate * 2.5 ? samples.subarray(0, Math.floor(sampleRate * 2.5)) : samples;
  const storedRate = sampleRate > 16000 ? 16000 : sampleRate;
  const audio = storedRate === sampleRate ? capped : resample(capped, sampleRate, storedRate);
  const dataSize = audio.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  write(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  write(view, 8, "WAVE");
  write(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, storedRate, true);
  view.setUint32(28, storedRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(view, 36, "data");
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let index = 0; index < audio.length; index++) {
    const sample = Math.max(-1, Math.min(1, audio[index]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function resample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input;
  const length = Math.max(1, Math.round((input.length * toRate) / fromRate));
  const output = new Float32Array(length);
  for (let index = 0; index < length; index++) {
    const position = (index * fromRate) / toRate;
    const left = Math.floor(position);
    const right = Math.min(input.length - 1, left + 1);
    const mix = position - left;
    output[index] = input[left] * (1 - mix) + input[right] * mix;
  }
  return output;
}

function write(view: DataView, offset: number, value: string): void {
  for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index));
}
