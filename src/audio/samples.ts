/** A fresh buffer-backed array. The explicit constructor type avoids the ArrayBufferLike mismatch. */
export function copySamples(input: Float32Array) {
  const copy = new Float32Array(input.length);
  copy.set(input);
  return copy;
}
